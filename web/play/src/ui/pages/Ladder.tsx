/** The one map has steps, from the street one stands in to all there is. Up to the street they are Atlas.tsx, past it StarChart.tsx: whoever uses them should not be able to tell. */
import { setHud } from '@/state/game'
import { type Step, STEPS } from '@/scene/space/chart'

export type Rung = Step | 'street'
const NAMES: Record<Rung, string> = { street: 'Street', ball: 'Earth', sun: 'Our sun', stars: 'Stars', galaxy: 'Galaxy', many: 'Galaxies' }
/** at: where the picture is now. names: what some of them are called from here. street: whether there are streets to go back to. */
export function Ladder({ at, onPick, names, street = true }: { at: Rung | null; onPick: (to: Rung) => void; names?: Partial<Record<Rung, string>>; street?: boolean }) {
  return (
    <div className="ladder" role="group" aria-label="How far off">
      {([...(street ? ['street' as const] : []), ...STEPS]).map((s) => <button key={s} aria-pressed={s === at} onClick={() => onPick(s)}>{names?.[s] ?? NAMES[s]}</button>)}
    </div>
  )
}

/** Off the earth there is no street to look at, but a list of all the places one knows. */
export function Sides({ list }: { list: boolean }) {
  return (
    <div className="sides" role="group" aria-label="Map or list">
      <button aria-pressed={!list} onClick={() => setHud({ over: 'stars' })}>Map</button>
      <button aria-pressed={list} onClick={() => setHud({ over: 'map' })}>Places</button>
    </div>
  )
}
