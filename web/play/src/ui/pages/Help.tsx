/**
 * For admins, on the card of a lot that somebody lives on: takes a copy of a home of theirs into one's own drafts, and puts a draft of one's
 * own on their land. What they had stays in their Editor. The server decides, and writes both down (internal/world/help.go).
 */
import { useEffect, useState } from 'react'
import type { Blueprint } from '@/rules/base/answers'
import { call, useServer } from '@/state/live'
import { useMe } from '@/state/me'
import { useWork } from '@/ui/door/Parts'
import { recent } from '@/ui/pages/Unclaimed'

type Theirs = { home: string; homes: { id: string; name: string; lives?: boolean; waits?: boolean }[] }

export function Help({ at, onDone }: { at: { lat: number; lon: number }; onDone: () => void }) {
  const me = useMe()
  const { data, load } = useServer<Blueprint[]>('/api/blueprints', 'world')
  const { run, busy, said } = useWork()
  const [theirs, setTheirs] = useState<Theirs | null>(null)
  const [from, setFrom] = useState('')
  const [picked, setPicked] = useState(recent.draft)
  const [sure, setSure] = useState(false)
  const [copied, setCopied] = useState('')
  const { lat, lon } = at
  useEffect(() => {
    let on = true
    void call<Theirs>('POST', '/api/help/look', { at: { lat, lon } }).then((t) => on && setTheirs(t), () => {})
    return () => void (on = false)
  }, [lat, lon])
  if (!theirs) return null // a lot that somebody keeps without living there
  const mine = (data ?? []).filter((b) => b.who === me?.id && !b.home).sort((a, b) => (b.updated ?? 0) - (a.updated ?? 0))
  const draft = mine.find((b) => b.id === picked)?.id ?? mine[0]?.id
  const one = theirs.homes.find((h) => h.id === from) ?? theirs.homes[0]
  const copy = () => run(async () => {
    const { id } = await call<{ id: string }>('POST', `/api/help/${theirs.home}/copy`, { from: one.id })
    recent.draft = id
    await load()
    setPicked(id)
    setCopied(one.name)
  })
  return (
    <div className="unclaimed">
      <h3>Help with this home</h3>
      <select aria-label="Which of their homes" value={one.id} disabled={busy} onChange={(e) => { setFrom(e.target.value); setCopied('') }}>
        {theirs.homes.map((h) => <option key={h.id} value={h.id}>{h.name}{h.lives ? (h.waits ? ', lived in, with changes that wait' : ', lived in') : ', a draft'}</option>)}
      </select>
      <button disabled={busy} onClick={() => void copy()}>Copy it into my drafts</button>
      {copied && <p role="status">{copied} is in your Editor now.</p>}
      {draft && <>
        <select aria-label="Which of my drafts" value={draft} disabled={busy} onChange={(e) => { setPicked(e.target.value); setSure(false) }}>{mine.map((b) => <option key={b.id} value={b.id}>{b.name}{b.address && `, ${b.address}`}</option>)}</select>
        {sure ? <p className="row">
          <button className="primary" disabled={busy} onClick={() => void run(async () => { await call('PUT', `/api/help/${theirs.home}`, { draft }); recent.draft = draft; onDone() })}>Yes, change it</button>
          <button disabled={busy} onClick={() => setSure(false)}>No</button>
        </p> : <button disabled={busy} onClick={() => setSure(true)}>Put this one on their land</button>}
      </>}
      {said}
      <small>{sure ? 'It changes at once, for everybody, and they aren’t asked. ' : ''}What they had stays in their Editor. Both are in the admins’ log.</small>
    </div>
  )
}
