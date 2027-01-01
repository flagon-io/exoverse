/** The party, in the corner under the map: who is in it, and how far off they are. And whoever asks one into theirs. */
import { useEffect, useState } from 'react'
import { away } from '@/rules/earth/atlas'
import { among, standing, whereabouts } from '@/rules/play/party'
import { body, type BodyId } from '@/rules/space/planets'
import { useWishes } from '@/engine/base/wishes'
import { playing, useHud } from '@/state/game'
import { useMe } from '@/state/me'
import { offOf, useParty, withParty } from '@/state/party'

export const bodyName = (id: string) => body(id as BodyId)?.name.replace('The', 'the') ?? 'something far off'

export function Fellows() {
  const { people, bids } = useParty()
  const me = useMe()
  const { metric } = useWishes()
  const { space } = useHud()
  const [, tick] = useState(0)
  const [busy, setBusy] = useState(false)
  const on = people.length > 1 || bids.length > 0
  useEffect(() => {
    if (!on) return
    const t = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [on])
  const ask = standing(bids, Date.now())[0]
  const answer = (method: 'PUT' | 'DELETE') => { setBusy(true); void withParty(method, `/bids/${ask.party}`).catch(() => {}).finally(() => setBusy(false)) }
  const game = space ? null : playing()
  const at = game?.me()
  const spots = game?.spots() ?? []
  const own = people.find((p) => p.id === me?.id)?.at?.out
  const from = at ? { at: [at.x, at.z] as [number, number] } : own ? { out: own } : null
  const others = people.length > 1 ? people.filter((p) => p.id !== me?.id) : []
  if (!ask && !others.length) return null
  return (
    <div className="fellows">
      {others.length > 0 && (
        <ul aria-label="Your party">
          {others.map((p) => {
            const [seen, off] = [spots.find((s) => s.who === p.id), space ? offOf(p.id) : undefined]
            return <li key={p.id} data-off={(!p.at && !seen && off === undefined) || undefined}><b>{p.name}</b><small>{whereabouts({ at: p.at, live: seen && [seen.x, seen.z], off }, from, (w) => game!.hood.scene(w), { body: bodyName, away: (feet) => away(feet, metric) })}</small></li>
          })}
        </ul>
      )}
      {ask && (
        <div className="calls" role="status">
          <p><b>{ask.by.name}</b> asks you into a party{among(ask)}</p>
          <p className="keyed"><kbd>/join</kbd> says yes</p>
          <div className="thumbed"><button disabled={busy} onClick={() => answer('PUT')}>Join</button><button disabled={busy} onClick={() => answer('DELETE')}>No</button></div>
        </div>
      )}
    </div>
  )
}
