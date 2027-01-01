/** Where a ship stands at a home: by its plan, and by what else is around there as soon as that is known. */
import { berth, PADS } from '../space/landing'
import { inside } from './house'
import type { Plan, Point } from './plan'

/** Behind the house, inside the fence: where it stands if there is room. */
const FIRST: Point = [24, -36]
/** How far a trunk or a bush has to be from its middle. */
const CLEAR = 13
/** zones: the rooms of the house, and its porches. foreign: whether a spot of the plan has a neighbor's house on it. */
export function shipyard(site: Plan['site'], zones: { outline: Point[] }[], foreign: (x: number, z: number) => boolean = () => false): Point {
  const taken = [...zones.map((z) => z.outline), site.house, site.shed, ...(site.more ?? []), ...site.solids.filter(([, , , high]) => high > 1).map(([, q]) => q)].filter((q) => q.length > 2)
  const plants = [...site.trees, ...site.spruces, ...site.junipers, ...site.shrubs]
  const free = (x: number, z: number) => PADS.every(([p, q]) => !taken.some((o) => inside(o, x + p, z + q)) && !foreign(x + p, z + q)) && !taken.some((o) => o.some(([u, v]) => Math.hypot(u - x, v - z) < 11)) && plants.every(([u, v, r]) => Math.hypot(u - x, v - z) > CLEAR + Math.min(r, 3))
  const { lot } = site
  const own = lot && lot.length > 2 ? (x: number, z: number) => free(x, z) && PADS.every(([p, q]) => inside(lot, x + p, z + q)) : free
  return berth(...FIRST, own, 160) ?? berth(...FIRST, free, 400) ?? FIRST
}
