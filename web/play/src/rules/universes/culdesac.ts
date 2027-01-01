/**
 * The cul-de-sac: the few universes that touch ours, and the dark they float in. There are more past it, without an end, but the road
 * bends back on itself. Whoever flies out over its edge comes in again on the other side, so that one always ends up somewhere. The
 * way out of it is for later, and nobody gets there by going faster.
 */
import { BEYOND, EDGE } from '../space/beyond'
import { LIGHT_YEAR } from '../space/galaxy'
import type { BodyId, V3 } from '../space/planets'

export type Universe = { /** The world in it that one comes to. */ id: BodyId; name: string; tint: string; middle: V3; wide: number }
const TINT: Partial<Record<BodyId, string>> = { plaza: '#b46bff', exo: '#3cc8d8', candy: '#ff7ab5', draft: '#e9dfc4', offkey: '#ffb23e', checkout: '#ffb23e', onfoot: '#ffb23e', yours: '#ffb23e' }
export const UNIVERSES: Universe[] = [
  { id: 'earth', name: 'Our universe', tint: '#5a7bff', middle: [0, 0, 0], wide: EDGE },
  ...BEYOND.filter((b) => b.sky).map((b, i) => ({ id: b.id, name: b.name, tint: TINT[b.id] ?? '#ffffff', middle: b.at!, wide: EDGE * (b.works ? 0.6 : 0.8 + (i % 3) * 0.12) })),
]
/** How far out the road bends back. All of the bubbles are well within it. */
export const BEND = 2.4e11 * LIGHT_YEAR
/** This close to the world of a universe one finds the rest of the way oneself. */
const CLOSE = 50_000 * LIGHT_YEAR
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const see = (u: Universe, from: V3, way: V3) => {
  const to = u.middle.map((v, i) => v - from[i]) as V3
  const far = Math.hypot(...to)
  return { u, far, off: far ? Math.acos(Math.max(-1, Math.min(1, dot(to, way) / far / Math.hypot(...way)))) : 0 }
}
/** The universe one is inside of. */
export const inside = (from: V3) => UNIVERSES.find((u) => Math.hypot(...u.middle.map((v, i) => v - from[i])) < u.wide) ?? null
/** Which universe takes hold of a ship that goes this way: the closest one it would run into, or nearly. Nothing on the way out of one, and nothing within ours, where there is plenty to fly to. */
export function caught(from: V3, way: V3): Universe | null {
  const at = inside(from)
  if (at) {
    const { far, off } = see(at, from, way)
    return at.id !== 'earth' && far > CLOSE && off < Math.PI / 2 ? at : null
  }
  return UNIVERSES.map((u) => see(u, from, way)).filter(({ u, far, off }) => off < Math.asin(Math.min(1, u.wide / far)) * 1.2).sort((a, b) => a.far - b.far)[0]?.u ?? null
}
/** Where the road bends back: the same way on, but from the other side, and to which universe. Nothing while one is not that far out. */
export function bend(from: V3, way: V3): { at: V3; to: Universe } | null {
  if (Math.hypot(...from) < BEND || dot(from, way) <= 0) return null
  const k = (BEND * 0.98) / Math.hypot(...from)
  const at = from.map((v) => -v * k) as V3
  return { at, to: UNIVERSES.map((u) => see(u, at, way)).sort((a, b) => a.off - b.off)[0].u }
}
