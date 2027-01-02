/** What the lever under a capitol can be set to: every other capitol on the same rung, and the one above. */
import { useMemo, useState } from 'react'
import { cityOf, kindOf } from '@/rules/places/capitol'
import { setHud } from '@/state/game'
import { leverOf, pull, useLever } from '@/state/lever'
import { useSeats } from '@/state/seats'
import { Nothing } from '@/ui/Nothing'

const plain = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
export function Lever() {
  const here = leverOf()
  const set = useLever()
  const seats = useSeats()
  const [find, setFind] = useState('')
  const all = useMemo(() => {
    const rung = (r: string) => kindOf(r) === 'district' || (here !== null && (kindOf(here) === 'district' || kindOf(here) === kindOf(r)))
    // the one above comes first
    return seats.filter((s) => s.region !== here && rung(s.region)).sort((a, b) => +(kindOf(b.region) === 'district') - +(kindOf(a.region) === 'district') || a.of.localeCompare(b.of))
  }, [seats, here])
  if (!here) return <Nothing of="portal" color="#3f9dff" name="No lever here" say="There is one under every capitol." />
  const q = plain(find.trim())
  const shown = all.filter((s) => plain(`${s.of} ${cityOf(s.region, s.city)}`).includes(q))
  const to = (s: (typeof all)[number]) => { pull({ region: s.region, city: s.city }); setHud({ over: null }) }
  return (
    <div className="board levers">
      <form onSubmit={(e) => { e.preventDefault(); if (q && shown.length) to(shown[0]) }}>
        <input type="search" aria-label="State or city" placeholder="State or city" value={find} onChange={(e) => setFind(e.target.value)} autoFocus />
        <p>Basement to basement, and free. Pull it, then walk through the machine.</p>
      </form>
      <ul>
        {shown.map((s) => { const top = kindOf(s.region) === 'district'; return (
          <li key={s.region} className={top ? 'top' : undefined}>
            <button className={set?.region === s.region ? 'on' : undefined} aria-pressed={set?.region === s.region} onClick={() => to(s)}><b>{top ? cityOf(s.region, s.city) : s.of.replace(/^the /, '')}</b><small>{top ? 'The capital of the United States, and one level up' : s.city}</small></button>
          </li>
        ) })}
      </ul>
      {!shown.length && <p role="status">{seats.length ? 'There is no tooth for that on it.' : 'It is stuck. Try again in a minute.'}</p>}
    </div>
  )
}
