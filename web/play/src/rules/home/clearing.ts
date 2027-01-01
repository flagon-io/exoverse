/**
 * The way to the door of a home stays free: whatever trees the map has, none of them stands on the walk or in front of the steps. Everything is in feet on the
 * plan of the home. sketch.ts asks it for each tree it is about to draw.
 */
import { inside, rect, turned } from './house'
import type { Plan, Point } from './plan'
import { edge } from './plots'
import { EDGE, type Road } from '../earth/tile'
import { exits, far, frontOf, type Kerb, onto, shapeOf, walksOf } from './walks'

const REACH = 300 // feet from the house to a street that a walk may lead to
/** How far straight out of a door, from where its steps end, nothing grows. */
const AHEAD = 14
/** Feet from the middle of a trunk to whatever it keeps off. */
export const TRUNK = 2.5

/** The edges of the sidewalks and streets around a home. ways: what the map has there, on its plan. */
export function kerbsOf({ site: { house: q } }: Plan, ways: Pick<Road, 'line' | 'width' | 'kind' | 'over' | 'aisle' | 'steps' | 'soft'>[]): Kerb[] {
  const mid = q.reduce<Point>((s, p) => [s[0] + p[0] / q.length, s[1] + p[1] / q.length], [0, 0])
  const out: Kerb[] = []
  const seen = new Set<string>()
  for (const { line, width, kind, over, aisle, steps, soft } of ways) {
    if (over || aisle || steps) continue
    const walk = kind === 'walk'
    // a path that leads up to the house is no street
    if (walk && soft) continue
    const half = width / 2 + (walk ? 0 : EDGE)
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]]
      const l = far(a, b)
      if (l < 0.5 || onto(a, b, mid).off > REACH) continue
      if (walk && [a, b].some((p) => q.some((v, k) => onto(v, q[(k + 1) % q.length], p).off < 9))) continue
      const name = [...a, ...b].map((n) => Math.round(n)).join()
      if (seen.has(name)) continue
      seen.add(name)
      const n: Point = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
      const k = ((mid[0] - a[0]) * n[0] + (mid[1] - a[1]) * n[1] < 0 ? -1 : 1) * (half - (walk ? 0.1 : EDGE - 0.05))
      out.push({ a: [a[0] + n[0] * k, a[1] + n[1] * k], b: [b[0] + n[0] * k, b[1] + n[1] * k], kind: walk ? 'walk' : 'road' })
    }
  }
  return out
}

/** Whether something with a trunk would stand in the way of whoever goes in or out: on a walk, a porch or its steps, or right ahead of the front door. */
export function inTheWay(plan: Plan, kerbs: Kerb[]): (p: Point) => boolean {
  const lines = walksOf(plan, kerbs).map(({ walk, end }) => ({ line: shapeOf(walk, end).line, half: walk.width / 2 }))
  const front = frontOf(exits(plan), [plan.house.start[0], plan.house.start[1]])
  if (front) lines.push({ line: [front.mid, [front.at[0] + front.out[0] * AHEAD, front.at[1] + front.out[1] * AHEAD]], half: Math.max(2, front.wide / 2) })
  const flat = [
    ...plan.house.outside.map(([q]) => q), ...plan.house.steps.map(([q]) => q),
    ...plan.floors.main.things.filter(([kind]) => kind === 'path').map(([, x, z, w, d, turn]) => rect(-w / 2, -d / 2, w, d).map((p) => turned(x, z, turn, p))),
  ]
  return (p) => lines.some(({ line, half }) => line.slice(1).some((b, i) => onto(line[i], b, p).off < half + TRUNK)) || flat.some((q) => inside(q, ...p) || edge(q, ...p) < TRUNK)
}
