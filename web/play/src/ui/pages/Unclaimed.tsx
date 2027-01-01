/**
 * For admins, on the card of a lot that nobody has: puts one of their drafts there. A copy of it stands on the lot, built by Exoverse, and
 * the lot stays free. The server decides (internal/world/unclaimed.go).
 */
import { useState } from 'react'
import type { Blueprint } from '@/rules/base/answers'
import { call, useServer } from '@/state/live'
import { useMe } from '@/state/me'
import { useWork } from '@/ui/door/Parts'

/** The one put there last: whoever works on a home puts it there again and again. Or the one whose address one just went to. */
export const recent = { draft: '', only: false }

export function Unclaimed({ at, there, onDone }: { at: { lat: number; lon: number }; /** The one that stands there. */ there?: string; onDone: () => void }) {
  const me = useMe()
  const { data } = useServer<Blueprint[]>('/api/blueprints', 'world')
  const { run, busy, said } = useWork()
  const mine = (data ?? []).filter((b) => b.who === me?.id && !b.craft).sort((a, b) => (b.updated ?? 0) - (a.updated ?? 0))
  const [picked, setPicked] = useState(recent.draft)
  const [only, setOnly] = useState(recent.only)
  const draft = mine.find((b) => b.id === picked)?.id ?? mine[0]?.id
  const put = (draft: string, quarters: number) => run(async () => { await call('POST', '/api/unclaimed', { at, draft, quarters, house_only: !!draft && only }); if (draft) Object.assign(recent, { draft, only }); onDone() })
  return (
    <div className="unclaimed">
      <h3>Build here as Exoverse</h3>
      {draft ? <>
        <select aria-label="Which home" value={draft} disabled={busy} onChange={(e) => setPicked(e.target.value)}>{mine.map((b) => <option key={b.id} value={b.id}>{b.name}{b.address && `, ${b.address}`}</option>)}</select>
        <label><input type="checkbox" checked={only} disabled={busy} onChange={(e) => setOnly(e.target.checked)} />Only the house, no yard</label>
        <button className="primary" disabled={busy} onClick={() => void put(draft, 0)}>{there ? 'Put this one here instead' : 'Put it here'}</button>
      </> : data && <p>Bring a home into the Editor first. Then it can stand here.</p>}
      {there && <p className="row">
        <button disabled={busy} onClick={() => void put('', 1)}>Turn it</button>
        <button disabled={busy} onClick={() => void run(async () => { await call('DELETE', `/api/unclaimed/${there}`); onDone() })}>Take it away</button>
      </p>}
      {said}
      <small>The lot stays free. Whoever claims it finds it without this house.</small>
    </div>
  )
}
