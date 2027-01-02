/** Over the map, for whoever stands in a door: it goes to whatever they pick, and what it knows already is only one click away. */
import { type CSSProperties, useState } from 'react'
import type { Where } from '@/rules/base/answers'
import { sights } from '@/rules/base/known'
import { aimAt, type Dial, toGate, useAsking } from '@/game/dial'
import { call } from '@/state/live'
import { note, resume, voyaging } from '@/state/game'
import { useStory } from '@/state/story'
import { useSeats } from '@/state/seats'
import { nameOf, regionIn, useGates } from './Gates'

/** How many gates are offered. The rest of them are on the map. */
const MOST = 4
export function WhereTo() {
  const q = useAsking()
  const s = useStory()
  const { all } = useGates()
  const [busy, setBusy] = useState(false)
  const all_ = useSeats()
  if (!q) return null
  const to = (d: Dial) => <button key={d.name} className="primary" disabled={busy} onClick={() => aimAt(d)}>{d.name}</button>
  // on earth the map has every spot of it. From anywhere else one gets back to what one has seen there
  const seen = voyaging() && q.anywhere ? sights(s, null, all_).been.toSorted((a, b) => a.name.localeCompare(b.name)) : []
  const visit = async (id: string) => {
    const l = seen.find((o) => o.id === id)
    if (!l) return
    setBusy(true)
    try { aimAt({ name: l.name, reach: 'sun', to: { at: await call<Where>('POST', '/api/world', { lat: l.lat, lon: l.lon }) } }) } catch (e) { note((e as Error).message, 'goods') }
    setBusy(false)
  }
  return (
    <div className="whereto" role="group" aria-label="Where to?" style={{ '--of': q.color } as CSSProperties}>
      <p><b>Where to?</b><span>You are standing in a door. Pick a place</span></p>
      {q.known.map(to)}
      {all?.slice(0, MOST).filter((p) => !q.known.some((d) => d.gate === p.id)).map((p) => to(toGate(nameOf(p), p.id, p.at, p.turn, regionIn(p))))}
      {seen.length > 0 && <select aria-label="A sight on earth" value="" disabled={busy} onChange={(e) => void visit(e.target.value)}><option value="" disabled>A sight on earth</option>{seen.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>}
      <button onClick={resume}>Stay here</button>
    </div>
  )
}
