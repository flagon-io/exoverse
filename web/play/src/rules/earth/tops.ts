/** Two flat roofs at one height, one over the other, flicker through each other. Which of them is seen, and how far the others stay under it. In feet. */
import { beside, within } from '../base/cells'
import type { Point } from '../home/plan'
import { area, middle } from './tile'

/** How far under. Less than this flickers again from across a river. */
const UNDER = 1.2
type Flat = { outline: Point[]; /** What covers it, as far as the map says. */ cover?: string; from?: number; high: number; /** It comes to a point, so that no two of them lie in one plane. */ pointed?: boolean }

const crosses = ([a, b]: [Point, Point], [c, d]: [Point, Point]) => {
  const side = (p: Point, q: Point, r: Point) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
  return side(a, b, c) * side(a, b, d) < -1e-6 && side(c, d, a) * side(c, d, b) < -1e-6
}
/** A little smaller, so that what only stands against something isn't over it. */
const less = (q: Point[]): Point[] => { const [x, z] = middle(q); return q.map((p) => { const k = Math.max(0, 1 - 0.7 / (Math.hypot(p[0] - x, p[1] - z) || 1)); return [x + (p[0] - x) * k, z + (p[1] - z) * k] }) }
const box = (q: Point[]) => { const [xs, zs] = [q.map((p) => p[0]), q.map((p) => p[1])]; return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] }
/** Whether two outlines share any ground. */
export function overlap(a: Point[], b: Point[]): boolean {
  const [p, q] = [less(a), less(b)]
  return p.some((c) => within(q, c)) || q.some((c) => within(p, c)) || within(q, middle(p)) || p.some((c, i) => q.some((d, j) => crosses([c, p[(i + 1) % p.length]], [d, q[(j + 1) % q.length]])))
}
/** Whether b lies all over a, give or take how well somebody drew it. */
const over = (b: Point[], a: Point[]) => a.every((c) => within(b, c) || b.some((d, i) => beside(d, b[(i + 1) % b.length], c)[1] < 1))

/** How high each of them goes, so that what the map says the color of is seen. */
export function tops(all: readonly Flat[]): number[] {
  const out = all.map((p) => p.high)
  const boxes = all.map((p) => box(p.outline))
  const size = all.map((p) => Math.abs(area(p.outline)))
  const from = all.map((p) => p.from ?? 0)
  const order = all.flatMap((p, i) => (p.pointed ? [] : [i])).sort((i, j) => +!!all[j].cover - +!!all[i].cover || from[j] - from[i] || size[i] - size[j] || i - j)
  order.forEach((i, n) => {
    const on = order.slice(0, n).filter((j) => {
      const [a, b] = [boxes[i], boxes[j]]
      return all[i].cover !== all[j].cover && Math.abs(all[i].high - all[j].high) < 12 && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3] && overlap(all[i].outline, all[j].outline)
    })
    for (let again = 0; again < 6; again++) {
      const j = on.find((k) => Math.abs(out[k] - out[i]) < UNDER * 0.9)
      if (j === undefined) break
      // what lies all over it, like a lid, stands on it
      const lid = from[j] > from[i] + 2 && over(all[j].outline, all[i].outline)
      out[i] = Math.max(from[i] + 0.5, lid ? Math.min(from[j], out[j] - UNDER) : out[j] - UNDER)
    }
  })
  return out
}

/** The same for buildings that somebody drew over each other: the smaller one is on top. Each is as high as its walls go, and says by how much it is less. */
export const sunken = (all: readonly { outline: Point[]; high: number }[]) => tops(all.map(({ outline, high }, i) => ({ outline, high, cover: `${i}` }))).map((h, i) => all[i].high - h)
