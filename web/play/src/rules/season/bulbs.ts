/** The lights around a roof while the season has some. */
import { inside } from '../home/house'
import type { Point } from '../home/plan'

export type Eaves = { outline: Point[]; height: (x: number, z: number) => number }
/** What is in their way: walls, from low to high. */
export type Wall = { outline: Point[]; low: number; high: number }
export type Trough = { a: Point; b: Point; /** How far it stands out from the edge. */ out: number }
/** Half as thick as one is. */
export const BULB = 0.26
const [EDGE, APART] = [0.35, 1.7]
/**
 * Where the bulbs hang: on the outside of the edges of the roof, in the middle of the board there and just touching it, or in front of the gutter where there is one.
 * None hangs where one side of a roof meets the next, nor in a wall or in another roof.
 */
export function bulbsOf(roofs: Eaves[], walls: Wall[] = [], troughs: Trough[] = []) {
  const spots: [number, number, number][] = []
  const ring: Point[] = [[0, 0], [BULB, 0], [-BULB, 0], [0, BULB], [0, -BULB]].map(([u, v]) => [u * 0.9, v * 0.9])
  const blocked = (x: number, y: number, z: number) => ring.some(([u, v]) => {
    const [p, q] = [x + u, z + v]
    return roofs.some((r) => inside(r.outline, p, q) && r.height(p, q) > y - BULB && r.height(p, q) - EDGE < y + BULB) || walls.some((w) => w.low < y + BULB && w.high > y - BULB && inside(w.outline, p, q))
  })
  for (const { outline, height } of roofs) outline.forEach(([x, z], i) => {
    const [u, v] = outline[(i + 1) % outline.length]
    const long = Math.hypot(u - x, v - z)
    if (long < 1) return
    const [nx, nz] = [(v - z) / long, -(u - x) / long]
    for (let d = 0.6; d < long && spots.length < 900; d += APART) {
      const [a, b] = [x + ((u - x) * d) / long, z + ((v - z) * d) / long]
      const y = height(a, b)
      const side = [1, -1].find((k) => !inside(outline, a + nx * 0.4 * k, b + nz * 0.4 * k))
      if (!side) continue
      const beside: Point = [a + nx * 0.4 * side, b + nz * 0.4 * side]
      // it goes on there, or something stands on it
      if (roofs.some((r) => inside(r.outline, ...beside) && r.height(...beside) > y - 0.5)) continue
      const trough = troughs.find((t) => between(t, a, b))
      const off = (trough?.out ?? 0) + BULB
      const at: [number, number, number] = [a + nx * off * side, y - (trough ? 0.27 : EDGE / 2), b + nz * off * side]
      if (blocked(...at)) continue
      if (!spots.some(([p, q, r]) => Math.abs(p - at[0]) + Math.abs(q - at[1]) + Math.abs(r - at[2]) < 0.8)) spots.push(at)
    }
  })
  return spots
}
/** Whether a spot at an edge has that trough in front of it. */
function between({ a, b }: Trough, x: number, z: number) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const [u, v] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
  const [k, off] = [(x - a[0]) * u + (z - a[1]) * v, Math.abs((x - a[0]) * v - (z - a[1]) * u)]
  return off < 0.5 && k > -0.3 && k < long + 0.3
}
