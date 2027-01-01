/** The ground that a thing stands on, and whether two of them share any. */
import { turned } from './house'
import type { Item } from './layout'
import type { Point } from './plan'

/** less: how much further in. */
export const outlineOf = (i: Item, less = 0): Point[] => {
  if (i.shape) return inset(i.shape.map(([a, b]): Point => [a * i.w, b * i.d]), less).map((q) => turned(i.x, i.z, i.turn, q))
  const [u, v] = [i.w / 2 - less, i.d / 2 - less]
  return ([[-u, -v], [u, -v], [u, v], [-u, v]] as Point[]).map((q) => turned(i.x, i.z, i.turn, q))
}

/** An outline with every side brought in by so much. */
function inset(q: Point[], by: number): Point[] {
  if (!by) return q
  const way = Math.sign(area(q)) * by
  const sides = q.map((a, i): [Point, Point] => { const b = q[(i + 1) % q.length]; const [u, v] = [b[0] - a[0], b[1] - a[1]]; const long = Math.hypot(u, v) || 1; return [[a[0] - (v / long) * way, a[1] + (u / long) * way], [u / long, v / long]] })
  return sides.map(([b, [u, v]], i): Point => {
    const [a, [s, t]] = sides.at(i - 1)!
    const across = s * v - t * u
    if (Math.abs(across) < 1e-6) return b
    const k = ((b[0] - a[0]) * v - (b[1] - a[1]) * u) / across
    return [a[0] + s * k, a[1] + t * k]
  })
}
const area = (q: Point[]) => q.reduce((sum, [x, z], i) => { const [u, v] = q[(i + 1) % q.length]; return sum + (x * v - u * z) / 2 }, 0)
/** How far the corner b turns the way that the outline goes around. */
const bend = ([a, b, c]: Point[], way: number) => way * ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]))
/** An outline with a corner that goes inward, in triangles; any other is one piece. */
function convex(q: Point[]): Point[][] {
  const way = Math.sign(area(q))
  const corners = (p: Point[]) => p.map((b, i): Point[] => [p.at(i - 1)!, b, p[(i + 1) % p.length]])
  if (q.length < 4 || corners(q).every((c) => bend(c, way) > -1e-9)) return [q]
  const [out, left]: [Point[][], Point[]] = [[], [...q]]
  while (left.length > 3) {
    const ear = corners(left).findIndex((c) => bend(c, way) > 1e-9 && !left.some((p) => !c.includes(p) && c.every((a, i) => bend([a, c[(i + 1) % 3], p], way) >= 0)))
    if (ear < 0) break
    out.push(corners(left)[ear])
    left.splice(ear, 1)
  }
  return [...out, left]
}
/** Whether two outlines share any ground. */
export const overlap = (a: Point[], b: Point[]) => { const others = convex(b); return convex(a).some((p) => others.some((q) => meet(p, q))) }
function meet(a: Point[], b: Point[]) {
  for (const o of [a, b])
    for (let i = 0; i < o.length; i++) {
      const [[x1, z1], [x2, z2]] = [o[i], o[(i + 1) % o.length]]
      const reach = (p: Point[]) => p.map(([x, z]) => x * (z2 - z1) - z * (x2 - x1))
      const [p, q] = [reach(a), reach(b)]
      if (Math.max(...p) <= Math.min(...q) || Math.max(...q) <= Math.min(...p)) return false
    }
  return true
}
