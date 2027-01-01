/**
 * Whoever brings something to a table: where one can sit at one, where a glass goes in front of whoever sits there, and the way to it from behind
 * the counter, around everything that stands in the room. The rooms are those of stores.ts and bars.ts, in the feet of the shop.
 */
import { type Seat, seatsOf } from '../things/bars'
import type { Point } from '../home/plan'
import type { Fixture, Store } from '../things/stores'

type Box = [x0: number, z0: number, x1: number, z1: number]
/** The way out of a counter that goes all around: a piece of its right end that folds up. From where to where, along that end. */
export const HATCH: Point = [0.25, 2.75]
/** How wide a counter is. */
const TOP = 2.1
/** From the middle of somebody to where they would bump into something. */
const ELBOWS = 0.65
const STEP = 0.4

/** What is in the way, seen from above. */
export function blocks(all: Fixture[]): Box[] {
  return all.flatMap((f): Box[] => {
    const [w, d] = [f.w / 2, f.d / 2]
    // the chairs of a shop stick out from under its table
    if (f.kind === 'table') return [[f.x - 1.5, f.z - 2.75, f.x + 1.5, f.z + 2.75]]
    if (f.kind === 'floor' || f.kind === 'darts') return []
    if (f.kind !== 'island') return [[f.x - w, f.z - d, f.x + w, f.z + d]]
    const [l, r, back, front] = [f.x - w, f.x + w, f.z - d, f.z + d]
    return [[l, back, r, back + TOP], [l, front - TOP, r, front], [l, back, l + TOP, front], [r - TOP, back, r, f.z + HATCH[0]], [r - TOP, f.z + HATCH[1], r, front], [f.x - (f.w - 7.5) / 2, f.z - 1.65, f.x + (f.w - 7.5) / 2, f.z - 0.15]]
  })
}

/** A seat at a table. spot: where a glass goes. stands: where whoever brings it can stand. high: of the table. */
export type Place = Seat & { of: Fixture; spot: Point; stands: Point[]; high: number }
/** For each kind of table and each of its seats, in the order of seatsOf(): what stands on it already is somewhere else. */
const LAID: Partial<Record<Fixture['kind'], [spot: Point, ...stands: Point[]][]>> = {
  booth: [[[-0.7, 1.25], [0, 2.7]], [[0.65, 0.25], [0, 2.7]], [[0.75, 1.3], [0, 2.7]], [[-0.6, -0.05], [0, 2.7]]],
  low: [[[-0.35, -0.8], [-2.05, -0.6], [2.05, -0.6]], [[0.35, 0.8], [2.05, 0.6], [-2.05, 0.6]]],
  high: [[[-0.5, -0.4], [0, -1.75], [0, 1.75]], [[0.45, 0.42], [0, 1.75], [0, -1.75]]],
  bench: [[[-0.28, -2], [-3.25, -0.9], [-3.25, -3.1]], [[0.28, 0.6], [3.25, 1.6], [3.25, -0.7]], [[-0.28, 1.8], [-3.25, 0.7], [-3.25, 2.9]], [[0.28, 2.6], [3.25, 3.7], [3.25, 1.5]]],
}
/** Every seat at a table, in a shop or a bar. */
export function placesOf(all: Fixture[]): Place[] {
  return all.flatMap((f): Place[] => {
    if (f.kind === 'table') return [-1, 1].map((k) => ({ x: f.x, z: f.z + k * 2, y: 1.6, face: k < 0 ? 0 : 180, at: f.kind, of: f, high: f.h, spot: [f.x - (k > 0 ? 0.25 : 0), f.z + k * 0.45], stands: [1, -1].map((e): Point => [f.x + e * 2.4, f.z + k * 1.2]) }))
    const laid = LAID[f.kind]
    if (!laid) return []
    const a = ((f.face ?? 0) * Math.PI) / 180
    const at = ([u, v]: Point): Point => [f.x + u * Math.cos(a) - v * Math.sin(a), f.z + u * Math.sin(a) + v * Math.cos(a)]
    return seatsOf([f]).map((seat, i) => { const [spot, ...stands] = laid[i]; return { ...seat, of: f, high: f.h - (f.kind === 'booth' ? 1.9 : 0), spot: at(spot), stands: stands.map(at) } })
  })
}

export type Ways = (from: Point, to: Point) => Point[] | null
/** For one room: from one spot of it to another, around whatever stands there, with as few turns as it takes, or nothing if there is no way. The first point is where it starts. */
export function waysIn(s: Pick<Store, 'w' | 'd'>, walls: Box[]): Ways {
  const [W, D] = [s.w / 2 - 0.35 - ELBOWS, s.d - ELBOWS]
  const [n, m] = [Math.ceil((2 * W) / STEP) + 1, Math.ceil((D - 0.6 - ELBOWS) / STEP) + 1]
  if (n < 2 || m < 2) return () => null
  const xOf = (i: number) => -W + (i * 2 * W) / (n - 1)
  const zOf = (j: number) => -0.6 - ELBOWS - (j * (D - 0.6 - ELBOWS)) / (m - 1)
  /** Goes by the closest spot of the grid. */
  const free = (x: number, z: number) => { const [i, j] = [Math.round((x + W) / dx), Math.round((-0.6 - ELBOWS - z) / dz)]; return i >= 0 && j >= 0 && i < n && j < m && open[j * n + i] === 1 }
  const open = new Uint8Array(n * m).fill(1)
  const [dx, dz] = [(2 * W) / (n - 1), (D - 0.6 - ELBOWS) / (m - 1)]
  for (const [a, b, c, d] of walls) for (let j = Math.max(0, Math.floor((-0.6 - ELBOWS - d - ELBOWS) / dz)); j <= Math.min(m - 1, Math.ceil((-0.6 - ELBOWS - b + ELBOWS) / dz)); j++) for (let i = Math.max(0, Math.floor((a - ELBOWS + W) / dx)); i <= Math.min(n - 1, Math.ceil((c + ELBOWS + W) / dx)); i++) if (Math.hypot(Math.max(0, a - xOf(i), xOf(i) - c), Math.max(0, b - zOf(j), zOf(j) - d)) < ELBOWS - 1e-6) open[j * n + i] = 0
  /** The closest spot of the grid that is free: whoever works right at a counter stands closer to it than anybody walks by. */
  const closest = ([x, z]: Point) => {
    let [best, far] = [-1, 1.6]
    for (let k = 0; k < open.length; k++) if (open[k]) { const q = Math.hypot(xOf(k % n) - x, zOf(Math.floor(k / n)) - z); if (q < far) [best, far] = [k, q] }
    return best
  }
  return (from, to) => {
    const [a, b] = [closest(from), closest(to)]
    if (a < 0 || b < 0) return null
    // from where it goes to back to where it starts, all around at the same pace
    const back = new Int32Array(n * m).fill(-1)
    const far = new Float32Array(n * m).fill(Infinity)
    const done = new Float32Array(n * m).fill(-1)
    far[b] = 0
    let edge = [b]
    while (edge.length && back[a] < 0) {
      const next: number[] = []
      for (const k of edge) {
        if (done[k] === far[k]) continue
        done[k] = far[k]
        const [i, j] = [k % n, Math.floor(k / n)]
        for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
          const [p, q] = [i + u, j + v]
          if ((!u && !v) || p < 0 || q < 0 || p >= n || q >= m) continue
          const o = q * n + p
          const f = far[k] + Math.hypot(u, v)
          if (!open[o] || (u && v && !(open[j * n + p] && open[q * n + i])) || f >= far[o] - 1e-4) continue
          far[o] = f
          back[o] = k
          next.push(o)
        }
      }
      edge = next
    }
    if (a !== b && back[a] < 0) return null
    const steps: Point[] = [from]
    for (let k = a; k !== b; k = back[k]) steps.push([xOf(k % n), zOf(Math.floor(k / n))])
    steps.push([xOf(b % n), zOf(Math.floor(b / n))], to)
    // straight on for as long as nothing is in the way
    const clear = ([x, z]: Point, [u, v]: Point) => { const l = Math.ceil(Math.hypot(u - x, v - z) / 0.25); for (let i = 1; i < l; i++) if (!free(x + ((u - x) * i) / l, z + ((v - z) * i) / l)) return false; return true }
    const out: Point[] = [from]
    for (let i = 0; i < steps.length - 1; ) {
      let j = steps.length - 1
      while (j > i + 1 && !clear(steps[i], steps[j])) j--
      out.push(steps[j])
      i = j
    }
    return out
  }
}
/** The shortest way to a seat, to where whoever brings something can stand there. */
export function wayTo(ways: Ways, from: Point, to: Place): Point[] | null {
  const long = (p: Point[]) => p.reduce((sum, q, i) => sum + (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0)
  return to.stands.map((q) => ways(from, q)).filter((p) => !!p).sort((p, q) => long(p) - long(q))[0] ?? null
}
/** Where whoever pours starts out from: behind the counter, on the side of the taps. */
export function behind(bar: Fixture): Point {
  if (bar.kind === 'island') return [bar.x + bar.w / 2 - 3.4, bar.z + 1.45]
  const a = ((bar.face ?? 0) * Math.PI) / 180
  return [bar.x + 2.5 * Math.sin(a), bar.z - 2.5 * Math.cos(a)]
}
