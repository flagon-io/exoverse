/**
 * How far a place goes. What one sees past it is painted, or stands too far apart to be walked through, so nobody gets there: on foot, in the air or in a
 * rover. A ship may look at it from further out, and comes down inside. In feet.
 */
import { beside, offEdge, within } from '../base/cells'
import type { Point } from '../home/plan'

/** How far out a ship still flies: far enough to come in over the roofs, and too close to look behind them. */
export const LOOK = 1500

/** A round one. */
export const round = (x: number, z: number, r: number, n = 40): Point[] => Array.from({ length: n }, (_, i) => [x + Math.sin((i / n) * Math.PI * 2) * r, z + Math.cos((i / n) * Math.PI * 2) * r])

/** The closest spot on the edge. */
function nearest(q: Point[], p: Point): Point {
  let [best, least]: [Point, number] = [q[0], Infinity]
  for (let i = 0; i < q.length; i++) {
    const [a, b] = [q[i], q[(i + 1) % q.length]]
    const [k, off] = beside(a, b, p)
    if (off < least) [best, least] = [[a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], off]
  }
  return best
}

/** Where whoever is so wide ends up: where they are, or the closest spot inside. It may have any shape, as long as its edge doesn't cross itself. */
export function hold(q: Point[], x: number, z: number, wide = 0): Point {
  if (within(q, [x, z]) && offEdge(q, [x, z]) >= wide) return [x, z]
  let p: Point = [x, z]
  // out of a corner it takes one step for each side of it
  for (let i = 0; i < 6; i++) {
    const inside = within(q, p)
    if (inside && offEdge(q, p) >= wide - 1e-3) break
    const [a, b] = nearest(q, p)
    let [u, v] = inside ? [p[0] - a, p[1] - b] : [a - p[0], b - p[1]]
    let d = Math.hypot(u, v)
    if (d < 1e-6) {
      // right on the line: to whichever side is in
      const n = 8
      const way = Array.from({ length: n }, (_, k): Point => [Math.sin((k / n) * Math.PI * 2), Math.cos((k / n) * Math.PI * 2)]).sort((c, e) => depth(q, [a + e[0] * 0.5, b + e[1] * 0.5]) - depth(q, [a + c[0] * 0.5, b + c[1] * 0.5]))[0]
      ;[u, v, d] = [way[0], way[1], 1]
    }
    const by = Math.max(wide, 0.02) + 1e-3
    p = [a + (u / d) * by, b + (v / d) * by]
  }
  return p
}
const depth = (q: Point[], p: Point) => (within(q, p) ? 1 : -1) * offEdge(q, p)

/** How far outside of it a spot is, and 0 for all that lies within. */
export const beyond = (q: Point[], x: number, z: number) => (within(q, [x, z]) ? 0 : offEdge(q, [x, z]))

/** What comes in from outside is led back softly: whatever is over `most` gets less by the moment. */
export function led(q: Point[], x: number, z: number, most: number, seconds: number): Point {
  const off = beyond(q, x, z)
  if (off <= most) return [x, z]
  const [a, b] = nearest(q, [x, z])
  const k = (most + (off - most) * Math.exp(-3 * seconds)) / off
  return [a + (x - a) * k, b + (z - b) * k]
}
