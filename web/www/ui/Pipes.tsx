import type { CSSProperties } from 'react'
import { BRIDGE, type Drop, FLUIDS } from '@/lib/doors'

/** Where things are, in pixels: how wide the counter is, where the bridge begins at the left and how wide a band is there, and from where to where it stands at the right, if it does. */
export type Foot = { wide: number; at: number; band: number; lands?: [number, number]; /** How high the plank is, and the room for the pipes below it. */ plank: number; gutter: number; large: boolean }
const [INK, BLACK, SHINE] = ['var(--color-ink)', '#1b1c26', '#565a70']

/**
 * The plumbing under the jars: a tube for each color, that is always there, with black fittings where it turns. The lowest one goes farthest to the
 * left, so that none crosses another on its way up. They all end in one flange, and out of that comes the bridge.
 */
export default function Pipes({ on, foot: { wide, at, band, lands, plank, gutter, large } }: { on: Drop[]; foot: Foot }) {
  // --l and --w of .counter
  const [left, all] = large ? [0.085, 0.71] : [0.02, 0.96]
  const pitch = (gutter - 8) / 6
  const thick = pitch * 0.6
  const [round, up] = [pitch * 0.95, Math.min(thick, band - 1.6)]
  const flange = (a: number, b: number) => (
    <g>
      <path d={`M${a - 5} -3H${b + 5}V${plank * 0.42}H${a - 5}Z`} fill={BLACK} stroke={INK} strokeWidth="3" />
      <path d={`M${a - 2} 0H${b + 2}`} stroke={SHINE} strokeWidth="2" />
      <path d={`M${a - 1} ${plank * 0.42}H${b + 1}V${plank + 5}H${a - 1}Z`} fill={BLACK} stroke={INK} strokeWidth="3" />
    </g>
  )
  return (
    <svg aria-hidden className="pipes pointer-events-none absolute top-0 left-0 w-full overflow-visible" height={plank + gutter} fill="none" strokeLinejoin="round">
      {[...BRIDGE.keys()].reverse().map((i) => {
        const d = BRIDGE[i]!
        const [x, y, end] = [wide * (left + (all * (i + 2.5)) / 8), plank + 4 + pitch * (5.5 - i), at + band * (i + 0.5)]
        const [falls, turns] = [`M${x} ${y - round}Q${x} ${y} ${x - round} ${y}`, `M${end + round} ${y}Q${end} ${y} ${end} ${y - round}`]
        const way = `M${x} ${plank + 3}V${y - round}Q${x} ${y} ${x - round} ${y}H${end + round}Q${end} ${y} ${end} ${y - round}V${plank}`
        /** A sleeve every now and then, never two above each other. */
        const many = Math.max(1, Math.round((x - end) / (large ? 210 : 120)))
        const sleeves = Array.from({ length: many }, (_, n) => end + (x - end) * ((n + 0.5 + (i % 3) * 0.16 - 0.16) / many))
        const s = pitch * 0.55
        return (
          <g key={d} data-on={on.includes(d) || undefined} style={{ '--of': FLUIDS[d][2], '--pale': FLUIDS[d][3] } as CSSProperties}>
            <path d={way} stroke={INK} strokeWidth={thick + 3} /><path d={way} stroke="#2b3357" strokeWidth={thick} />
            <path d={way} pathLength="1" className="wet" strokeWidth={thick} /><path d={way} className="flow" strokeWidth={thick * 0.34} />
            {/* the fittings */}
            {[falls, turns].map((c, n) => <g key={c}><path d={c} stroke={INK} strokeWidth={(n ? up : thick) + 5.5} strokeLinecap="square" /><path d={c} stroke={BLACK} strokeWidth={(n ? up : thick) + 2.5} strokeLinecap="square" /><path d={c} stroke={SHINE} strokeWidth={large ? 1.4 : 1} transform={`translate(${n ? 1 : -1} -1)`} /></g>)}
            {sleeves.map((m) => <g key={m}><rect x={m - s} y={y - thick / 2 - 1.6} width={s * 2} height={thick + 3.2} rx="1" fill={BLACK} stroke={INK} strokeWidth="1.5" /><path d={`M${m - s + 1.5} ${y - thick * 0.28}h${s * 2 - 3}`} stroke={SHINE} strokeWidth="1.2" /></g>)}
            {/* what the tap runs into */}
            <path d={`M${x - thick * 0.95} ${plank + 1}h${thick * 1.9}l${-thick * 0.35} ${pitch * 0.7}h${-thick * 1.2}z`} fill={BLACK} stroke={INK} strokeWidth="1.8" />
          </g>
        )
      })}
      {flange(at, at + band * 6)}
      {lands && flange(...lands)}
    </svg>
  )
}
