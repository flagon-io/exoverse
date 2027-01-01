/** What grows beside a house leans on it, and never through it: leaves that would be in a wall or in a roof are pushed out to where they first have room, as branches are. */
import { boxOf } from '@/rules/base/spots'
import { type House, inside, turned } from '@/rules/home/house'
import type { Rough } from '@/rules/base/rough'
import type { Point } from '@/rules/home/plan'
import type { Corner } from '@/engine/paint/solid'

type Height = (x: number, z: number) => number
/** Something nothing grows through: up to its top, and from the ground up unless it says where it begins. There is room under the edge of a roof. */
export type Bulk = { outline: Point[]; top: Height; low?: Height }
export type Aside = (p: Corner) => Corner
/** How far from the wall it stops, in feet. */
const GAP = 0.12

/** all: what could be in the way of a plant. Gives back where each of its corners goes, or nothing where there is nothing in its way. */
export function aside(all: Bulk[]): Aside | undefined {
  if (!all.length) return
  const boxes = all.map((b) => boxOf(b.outline))
  const over = (x: number, y: number, z: number) => all.filter((b, i) => x > boxes[i][0] && x < boxes[i][2] && z > boxes[i][1] && z < boxes[i][3] && inside(b.outline, x, z) && b.top(x, z) > y && !(b.low && b.low(x, z) >= y))
  return ([x, y, z]) => {
    const here = over(x, y, z)
    if (!here.length) return [x, y, z]
    let [far, best]: [number, Corner] = [Infinity, [x, y, z]]
    // out over the top, for what is only just in the slope of a roof
    const top = Math.max(...here.map((b) => b.top(x, z))) + GAP
    if (top - y < 6) [far, best] = [top - y, [x, top, z]]
    for (const { outline } of all) for (let i = 0; i < outline.length; i++) {
      const [a, b] = [outline[i], outline[(i + 1) % outline.length]]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (long < 0.01) continue
      const [u, v] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
      const k = Math.max(0, Math.min(long, (x - a[0]) * u + (z - a[1]) * v))
      for (const s of [GAP, -GAP]) {
        // around a corner it takes a step along the wall as well
        const e = k === 0 ? -GAP : k === long ? GAP : 0
        const [p, q] = [a[0] + u * (k + e) - v * s, a[1] + v * (k + e) + u * s]
        const d = Math.hypot(p - x, q - z)
        if (d < far && !over(p, y, q).length) [far, best] = [d, [p, y, q]]
      }
    }
    return best
  }
}

const ROOF = 0.4 // how thick one is
/** Those of all that a plant could reach from where it stands. */
const near = (all: Bulk[], x: number, z: number, reach: number) => all.filter(({ outline }) => {
  const [xs, zs] = [0, 1].map((k) => outline.map((p) => p[k]))
  return Math.min(...xs) < x + reach && Math.max(...xs) > x - reach && Math.min(...zs) < z + reach && Math.max(...zs) > z - reach
})
/** For what grows around a home that somebody has drawn: its walls, its rooms up to the roof over them, and the roofs. reach: how far the plant does. */
export function besideHome({ ROOFS, ZONES, BLOCKS }: Pick<House, 'ROOFS' | 'ZONES' | 'BLOCKS'>) {
  const roofed = (x: number, z: number, y: number) => Math.max(y, ...ROOFS.filter((r) => inside(r.outline, x, z)).map((r) => r.height(x, z)))
  const all: Bulk[] = [
    ...ROOFS.map((r): Bulk => ({ outline: r.outline, top: r.height, low: (x, z) => r.height(x, z) - ROOF })),
    ...ZONES.map((q): Bulk => ({ outline: q.outline, top: (x, z) => roofed(x, z, q.ceiling) })),
    ...BLOCKS.filter((b) => b.kind === 'wall' || b.kind === 'window' || b.kind === 'siding').map((b): Bulk => ({ outline: b.outline, top: () => b.high, low: () => b.low })),
  ]
  return (x: number, z: number, reach: number) => aside(near(all, x, z, reach))
}
/** And the same for a house that is only guessed from the map. over: how far its roof hangs out. */
export const bulksOf = (r: Rough, over: number): Bulk[] => r.wings.flatMap((w): Bulk[] => {
  const box = (by: number) => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as Point[]).map(([u, v]) => turned(w.x, w.z, w.turn, [u * (w.w / 2 + by), v * (w.d / 2 + by)]))
  const top: Height = (x, z) => {
    if (w.roof === 'flat') return w.eave
    const [u, v] = turned(0, 0, -w.turn, [x - w.x, z - w.z])
    const rise = (w.ridge - w.eave) / (w.d / 2)
    return w.ridge - rise * Math.max(Math.abs(v), w.roof === 'hip' ? Math.abs(u) - (w.w - w.d) / 2 : 0)
  }
  return [{ outline: box(0), top }, ...(w.roof === 'flat' ? [] : [{ outline: box(over), top, low: (x: number, z: number) => top(x, z) - ROOF }])]
})
