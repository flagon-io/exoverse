/** What a street has besides houses: things to knock over. The same tile always has the same. */
import { inside, turned } from '../home/house'
import type { Point } from '../home/plan'
import { dice, off, type Rough } from '../base/rough'
import { around, pieces } from '../base/spots'
import { type Building, EDGE, type Road } from './tile'

export type PropKind = 'mailbox' | 'bin' | 'cone' | 'hydrant' | 'ball'
export type Prop = { kind: PropKind; x: number; z: number; turn: number; /** On which side of it there is no driveway. */ side?: 1 | -1 }
export type Fun = { props: Prop[] }
type Tile = { buildings: Building[]; roads: Road[]; beside?: Road[] }

export function funOf(seed: number, { buildings, roads, beside = [] }: Tile, built: Rough[], free: (x: number, z: number) => boolean): Fun {
  const roll = dice(seed)
  const out: Fun = { props: [] }
  const houses = around(buildings, (b) => b.outline)
  const clear = (x: number, z: number) => free(x, z) && !houses(x, z).some((b) => Math.abs(b.outline[0][0] - x) < 200 && inside(b.outline, x, z))
  const ways = [...roads, ...beside].filter((r) => r.kind !== 'walk')
  /** Whether a spot is on a street, its gutter and its curb: nothing stands there. */
  const streets = around(pieces(ways), (p) => p.line, (p) => p.road.width / 2 + EDGE + 1)
  const paved = (x: number, z: number) => streets(x, z).some(({ road, line }) => off(line, x, z) < road.width / 2 + EDGE + 0.6)
  for (const { line, width, kind } of roads) {
    if (kind !== 'street' && kind !== 'main') continue
    line.slice(1).forEach(([x, z], i) => {
      const [a, b] = line[i]
      const l = Math.hypot(x - a, z - b)
      const [dx, dz] = [(x - a) / (l || 1), (z - b) / (l || 1)]
      const at = (u: number, off: number): Point => [a + dx * u - dz * off, b + dz * u + dx * off]
      for (let u = 40 + roll() * 300; u < l; u += 260 + roll() * 500) {
        const [p, q] = at(u, (width / 2 + 3.4) * (roll() < 0.5 ? 1 : -1))
        if (clear(p, q) && !paved(p, q) && !built.some((r) => r.drive && inside(r.drive, p, q))) out.props.push({ kind: 'hydrant', x: p, z: q, turn: 0 })
      }
      // coins lay here once. Their dice still roll, or every mailbox and hydrant on earth would move
      if (l > 60) roll()
    })
  }
  built.forEach((r, i) => {
    const b = buildings[i]
    if (r.drive && b.kind === 'house') {
      const [, , [ax, az], [bx, bz]] = r.drive
      const [ox, oz] = [r.drive[2][0] - r.drive[1][0], r.drive[2][1] - r.drive[1][1]]
      const [w, l] = [Math.hypot(ax - bx, az - bz) || 1, Math.hypot(ox, oz) || 1]
      const [sx, sz] = [(ax - bx) / w, (az - bz) / w]
      const spot = (along: number, back: number): Point => [ax + sx * along - (ox / l) * back, az + sz * along - (oz / l) * back]
      const turn = (Math.atan2(-ox, oz) * 180) / Math.PI
      /** As close to the street as it may stand, or nowhere. */
      const behind = (along: number, back: number) => { for (let k = 0; k < 12; k++) { const p = spot(along, back + k); if (!paved(...p)) return p } }
      const [mx, mz] = behind(1.6, 3) ?? [NaN, NaN]
      if (mx === mx && clear(mx, mz)) out.props.push({ kind: 'mailbox', x: mx, z: mz, turn, side: turned(0, 0, -turn, [sx, sz])[0] < 0 ? -1 : 1 })
      if (roll() < 0.35)
        for (const k of [0, 1]) {
          const [x, z] = behind(6.6 + k * 2.6, 3.4) ?? [NaN, NaN]
          if (x === x && clear(x, z)) out.props.push({ kind: 'bin', x, z, turn: turn + roll() * 20 - 10 })
        }
    }
    if (roll() < 0.05 && !(roll() < 0.5 && r.wings.some((o) => inside(b.outline, o.x, o.z))) && (r.door ?? r.garage)) roll()
  })
  return out
}
