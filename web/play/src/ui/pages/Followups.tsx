'use client'
import Link from 'next/link'
import { useState } from 'react'
import type { Followup, Status } from '@/rules/base/answers'
import { call, useServer } from '@/state/live'

const NAMES: Record<Status, string> = { open: 'Open', doing: 'Being done', done: 'Done' }

/** Everything that was sent in, and how far it is. */
export function Followups() {
  const { data, error } = useServer<Followup[]>('/api/followups', 'followups')
  const [wrong, setWrong] = useState('')
  const send = (work: Promise<unknown>) => work.then(() => setWrong(''), (e: Error) => setWrong(e.message))
  return (
    <main className="sheet">
      <Link href="/">Back to the house</Link>
      <h1>Follow-ups</h1>
      <p>Photos, videos and notes about what to change in the model. <Link href="/phone">Send another</Link></p>
      {(error || wrong) && <p role="alert" className="wrong">{error ?? wrong}</p>}
      {data?.length === 0 && <p>Nothing here yet.</p>}
      <ul>{data?.map((f) => <Entry key={f.id} f={f} send={send} />)}</ul>
    </main>
  )
}
function Entry({ f, send }: { f: Followup; send: (work: Promise<unknown>) => void }) {
  const [sure, setSure] = useState(false)
  const url = `/api/followups/${f.id}`
  return (
    <li>
      <div className="line">
        <b>{f.room ?? 'No room'}</b>
        <span className="tag">{f.source}, {new Date(f.created_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
      </div>
      {f.text && <p style={{ whiteSpace: 'pre-wrap', color: 'var(--ink)' }}>{f.text}</p>}
      {f.media.length > 0 && (
        <div className="shots">
          {f.media.map((m) => m.type.startsWith('video/') ? <video key={m.id} className="film" controls preload="metadata" src={`/api/media/${m.id}`} /> : (
            <a key={m.id} href={`/api/media/${m.id}`} target="_blank" rel="noreferrer">
              {/* private files from this server, already small; next/image would only copy them again */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/media/${m.id}`} alt={m.of ? `Still at ${Math.round(m.at ?? 0)} seconds` : 'Photo'} loading="lazy" />
            </a>
          ))}
        </div>
      )}
      {f.result && <p><b>Done:</b> {f.result}</p>}
      <div className="row">
        {(Object.keys(NAMES) as Status[]).map((s) => (
          <button key={s} aria-pressed={f.status === s} onClick={() => send(call('PATCH', url, { status: s }))}>{NAMES[s]}</button>
        ))}
        <button onBlur={() => setSure(false)} onClick={() => (sure ? send(call('DELETE', url)) : setSure(true))}>{sure ? 'Really?' : 'Delete'}</button>
      </div>
    </li>
  )
}
