'use client'
import Link from 'next/link'
import { type FormEvent, useEffect, useState } from 'react'
import { ROOMS } from '@/rules/home/rooms'
import { redrawn, stills, upload } from '@/engine/base/capture'
import { call } from '@/state/live'

type Pick = { file: File; url: string }

/** For a phone in the hand: point it at something, say what should change, send it. */
export function Phone() {
  const [room, setRoom] = useState('')
  const [text, setText] = useState('')
  const [files, setFiles] = useState<Pick[]>([])
  const [busy, setBusy] = useState<{ what: string; share?: number } | null>(null)
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null)
  // what got through, so that a second try carries on instead of sending everything twice
  const [started, setStarted] = useState<{ id: string; sent: File[] } | null>(null)
  useEffect(() => {
    if (!busy) return
    const stay = (e: BeforeUnloadEvent) => e.preventDefault()
    addEventListener('beforeunload', stay)
    return () => removeEventListener('beforeunload', stay)
  }, [busy])

  const add = (list: FileList | null) => {
    setSaid(null)
    if (list) setFiles((all) => [...all, ...[...list].map((file) => ({ file, url: URL.createObjectURL(file) }))])
  }
  const drop = (p: Pick) => {
    URL.revokeObjectURL(p.url)
    setFiles((all) => all.filter((o) => o !== p))
  }
  async function send(e: FormEvent) {
    e.preventDefault()
    setSaid(null)
    let now = started
    try {
      setBusy({ what: 'Sending…' })
      if (!now) now = { ...(await call<{ id: string }>('POST', '/api/followups', { text, room: room || null })), sent: [] }
      else await call('PATCH', `/api/followups/${now.id}`, { text, room: room || null })
      let skipped = 0
      for (const [i, { file }] of files.entries()) {
        if (now.sent.includes(file)) continue
        const video = file.type.startsWith('video/')
        const what = `${video ? 'Video' : 'Photo'} ${i + 1} of ${files.length}`
        setBusy({ what, share: 0 })
        const url = `/api/followups/${now.id}/media`
        const { id } = await upload(url, (!video && (await redrawn(file))) || file, (share) => setBusy({ what, share }))
        now = { ...now, sent: [...now.sent, file] }
        if (!video) continue
        try {
          for await (const { at, still } of stills(file)) {
            setBusy({ what: `Stills from video ${i + 1}, at ${Math.round(at)} s` })
            await upload(`${url}?of=${id}&at=${at.toFixed(2)}`, still)
          }
        } catch {
          skipped++ // the video itself is there
        }
      }
      files.forEach(({ url }) => URL.revokeObjectURL(url))
      setStarted(null)
      setFiles([])
      setText('')
      setSaid({ ok: true, text: `Sent. ${skipped ? 'This phone could not take stills from the video, but the video itself is there.' : 'Ready for the next one.'}` })
    } catch (e) {
      setStarted(now)
      setSaid({ ok: false, text: `${(e as Error).message}. What already got through is kept: press Send to go on.` })
    } finally {
      setBusy(null)
    }
  }
  return (
    <main className="sheet">
      <Link href="/followups">All follow-ups</Link>
      <h1>What should change?</h1>
      <p>Film a room slowly from two opposite corners, or take a photo of what is wrong in the model.</p>
      <form onSubmit={(e) => void send(e)}>
        <div className="row">
          <label className="picker">
            Take a photo
            <input type="file" accept="image/*" capture="environment" disabled={!!busy} onChange={(e) => (add(e.target.files), (e.target.value = ''))} />
          </label>
          <label className="picker">
            Record a video
            <input type="file" accept="video/*" capture="environment" disabled={!!busy} onChange={(e) => (add(e.target.files), (e.target.value = ''))} />
          </label>
        </div>
        <label className="picker">
          Choose from the library
          <input type="file" accept="image/*,video/*" multiple disabled={!!busy} onChange={(e) => (add(e.target.files), (e.target.value = ''))} />
        </label>
        {files.length > 0 && (
          <div className="shots">
            {files.map((p, i) => (
              <div key={p.url}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.file.type.startsWith('video/') ? <video src={p.url} muted playsInline preload="metadata" /> : <img src={p.url} alt={`Photo ${i + 1}`} />}
                <button type="button" disabled={!!busy} onClick={() => drop(p)}>Leave out</button>
              </div>
            ))}
          </div>
        )}
        <label>
          Where
          <select value={room} onChange={(e) => setRoom(e.target.value)}>
            <option value="">Not about one room</option>
            {ROOMS.map((r) => <option key={r}>{r}</option>)}
          </select>
        </label>
        <label>
          What to do
          <textarea rows={4} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} placeholder="The cabinets left of the door are missing" />
        </label>
        <button className="primary" disabled={!!busy || (!files.length && !text.trim())}>{busy ? busy.what : 'Send'}</button>
        {busy?.share !== undefined && <progress value={busy.share} aria-label={busy.what} />}
        {said && <p role="status" className={said.ok ? undefined : 'wrong'}>{said.text}</p>}
      </form>
    </main>
  )
}
