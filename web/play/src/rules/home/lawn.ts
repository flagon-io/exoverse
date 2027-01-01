/** Where there is grass on the lot of a home that was drawn, for whatever may only lie on that. In feet, on its plan. */
import { inside } from './house'
import type { Plan, Point } from './plan'
import { onto, pretended, walksOf } from './walks'

type Way = { path: Point[]; half: number }
const known = new WeakMap<Plan, Way[]>()
const HALF = 2.5 // half of a sidewalk
/** Its walks, the drawn ones and those it has by itself, and the sidewalk in front of it. */
function ways(plan: Plan): Way[] {
  let all = known.get(plan)
  if (!all) known.set(plan, all = [
    ...walksOf(plan, pretended(plan)).map(({ walk }) => ({ path: walk.path, half: walk.width / 2 })),
    ...(plan.site.sidewalk?.length ? [{ path: plan.site.sidewalk, half: HALF }] : []),
  ])
  return all
}
/** Whether a spot is closer to a line than that. */
export const nearTo = (path: Point[], p: Point, far: number) => path.slice(1).some((b, i) => onto(path[i], b, p).off < far)
/** Whether something as wide as twice this would lie on a driveway, a walk, a bed or anything else that isn't grass. */
export function offGrass(plan: Plan, p: Point, room = 0): boolean {
  const { solids, apron, grounds } = plan.site
  if (ways(plan).some((w) => nearTo(w.path, p, w.half + room))) return true
  const hard = [...solids.filter(([kind]) => !/tree|shrub/.test(kind)).map(([, q]) => q), ...(apron ? [apron] : [])].filter((q) => q.length > 2)
  const spots: Point[] = [p, ...(room ? [0, 1, 2, 3, 4, 5, 6, 7].map((k): Point => [p[0] + Math.cos((k * Math.PI) / 4) * room, p[1] + Math.sin((k * Math.PI) / 4) * room]) : [])]
  return spots.some(([x, z]) => {
    // the lowest comes first, so what one sees there is the last. Where a yard that was drawn has nothing at all, it is paved
    const bare = !!grounds?.length && grounds.findLast(([, q]) => inside(q, x, z))?.[0] !== 'grass'
    return bare || hard.some((q) => inside(q, x, z))
  })
}
