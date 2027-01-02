/**
 * The shape of a town house: its walls follow the outline on the map exactly, so that a street is one front from corner to corner. Which
 * of its sides look at a street, and which are right against the next house, decides what goes on them. How it looks is in styles.ts.
 */
import { inside } from './house'
import type { Point } from './plan'
import type { Look } from '../earth/regions'
import { isBar } from '../earth/brands'
import { floorsOf, GROUND, isTown, STYLES } from '../earth/styles'
import type { Building, Part, Road } from '../earth/tile'

export type Wall = { a: Point; b: Point; /** The middle of its foot, away from the house, and along it to the right of whoever looks at it. */ x: number; z: number; out: Point; along: Point; turn: number; long: number
  /** Up to where another house is right against it. */ low: number; /** Whether one sees it from a street. */ street: boolean }
/**
 * The walls of a building that is mapped piece by piece, as far as they stand on the ground. Its outline runs on where it only bridges something, and
 * a shop would stand there by itself, like a front on a stage.
 */
export function onGround(walls: Wall[], parts: Part[]): Wall[] {
  const low = parts.filter((p) => (p.from ?? 0) < 6 && p.high > 8)
  const solid = (x: number, z: number) => low.some((p) => inside(p.outline, x, z) && !p.holes?.some((h) => inside(h, x, z)))
  const firm = walls.flatMap((w) => {
    const n = Math.max(1, Math.round(w.long / 2))
    const at = (k: number): Point => [w.x + w.along[0] * (k / n - 0.5) * w.long, w.z + w.along[1] * (k / n - 0.5) * w.long]
    const on = Array.from({ length: n }, (_, i) => { const [x, z] = at(i + 0.5); return solid(x - w.out[0] * 1.5, z - w.out[1] * 1.5) && !solid(x + w.out[0] * 1.5, z + w.out[1] * 1.5) })
    if (on.every(Boolean)) return [w]
    const swapped = (w.a[0] - w.x) * w.along[0] + (w.a[1] - w.z) * w.along[1] > 0
    const out: Wall[] = []
    for (let i = 0; i < n; i++) {
      if (!on[i]) continue
      let j = i
      while (j < n && on[j]) j++
      const [l, r, [x, z]] = [at(i), at(j), at((i + j) / 2)]
      out.push({ ...w, x, z, long: ((j - i) / n) * w.long, a: swapped ? r : l, b: swapped ? l : r })
      i = j
    }
    return out
  })
  return firm.filter((w) => w.long > 7)
}
export type Town = { look: Look | ''; floors: number; eave: number; /** To the top of the shops. */ ground: number; outline: Point[]; walls: Wall[]; /** One great room behind blank walls, as along any road with parking lots. */ box?: true; /** What it is all of, if the map knows. */ is?: string }

/** The corners that matter: a bend of a few inches is a slip of the pen. */
export function plainly(q: Point[]): Point[] {
  const out = q.filter((p, i) => { const n = q[(i + 1) % q.length]; return Math.hypot(n[0] - p[0], n[1] - p[1]) > 0.7 })
  for (let i = 0; out.length > 3 && i < out.length; ) {
    const [a, b, c] = [out[(i + out.length - 1) % out.length], out[i], out[(i + 1) % out.length]]
    const l = Math.hypot(c[0] - a[0], c[1] - a[1])
    if (l > 0.1 && Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / l < 0.5) out.splice(i, 1)
    else i++
  }
  return out.length > 2 ? out : q
}
const BOXES = new Set(['shop', 'mall', 'warehouse', 'factory', 'hangar'])
/** near: the other houses around a spot. ways: the pieces of streets around one. */
export function townOf(b: Building & { look?: Look | ''; is?: string }, near: (x: number, z: number) => Building[], ways: (x: number, z: number) => { road: Road; line: Point[] }[]): Town | null {
  if (!isTown(b)) return null
  const { floors: real, eave } = floorsOf(b)
  const box = STYLES[b.look ?? ''].lots && real < 3 && (b.trade ? !isBar(b.trade) && !['hotel', 'office'].includes(b.trade) : BOXES.has(b.is ?? ''))
  const floors = box ? 1 : real
  const outline = plainly(b.outline)
  const walls = outline.map((a, i): Wall => {
    const c = outline[(i + 1) % outline.length]
    const long = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1
    const [dx, dz] = [(c[0] - a[0]) / long, (c[1] - a[1]) / long]
    const [x, z] = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]
    const out: Point = [dz, -dx]
    const beside = [-0.35, 0, 0.35].map((k) => { const [u, v] = [x + dx * long * k + out[0] * 2, z + dz * long * k + out[1] * 2]; return Math.max(0, ...near(u, v).filter((o) => o.id !== b.id && o.kind !== 'roof' && inside(o.outline, u, v)).map((o) => (isTown(o) ? floorsOf(o).eave : 9))) }).sort((p, q) => p - q)
    const low = beside[1]
    const [u, v] = [x + out[0] * 16, z + out[1] * 16]
    const street = low < 9 && ways(u, v).some(({ road, line: [p, q] }) => {
      const [ex, ez] = [q[0] - p[0], q[1] - p[1]]
      const k = Math.max(0, Math.min(1, ((u - p[0]) * ex + (v - p[1]) * ez) / (ex * ex + ez * ez || 1)))
      return Math.hypot(u - p[0] - ex * k, v - p[1] - ez * k) < road.width / 2 + 34
    })
    return { a, b: c, x, z, out, along: [-dx, -dz], turn: (Math.atan2(-dz, -dx) * 180) / Math.PI, long, low, street }
  })
  return { look: b.look ?? '', floors, eave, ground: floors > 1 && eave > GROUND + 5 ? GROUND : eave, outline, walls, ...(box && { box }), ...(b.is && { is: b.is }) }
}
/** How far one gets straight into a house from a spot on its wall. */
export function deepAt(q: Point[], [x, z]: Point, [dx, dz]: Point): number {
  let best = Infinity
  q.forEach(([ax, az], i) => {
    const [bx, bz] = q[(i + 1) % q.length]
    const [s, t] = [(ax - x) * dz - (az - z) * dx, (bx - x) * dz - (bz - z) * dx]
    if (s > 0 === t > 0) return
    const k = s / (s - t)
    const far = (ax + (bx - ax) * k - x) * dx + (az + (bz - az) * k - z) * dz
    if (far > 0.5) best = Math.min(best, far)
  })
  return best === Infinity ? 0 : best
}
