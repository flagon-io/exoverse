/** Lays a plan over an outline from the map: which way round, and where, so that as much as possible of the two overlap. */
import { inside, turned } from './house'
import type { Point } from './plan'
import { grain } from '../base/rough'
import { middle, type Road } from '../earth/tile'

/** The direction of the streets right beside a spot, in degrees, up to quarter turns: the middle one, by how much of each is near. Null without any. */
export function lie(roads: Road[], [x, z]: Point, near = 130): number | null {
  const bits: number[] = []
  for (const { line, kind } of roads) {
    if (kind === 'lane') continue
    for (let i = 0; i + 1 < line.length; i++) {
      const [[ax, az], [bx, bz]] = [line[i], line[i + 1]]
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 4)
      const turn = (((Math.atan2(bz - az, bx - ax) * 180) / Math.PI + 405) % 90) - 45
      for (let k = 0; k < n; k++) if (Math.hypot(ax + ((bx - ax) * (k + 0.5)) / n - x, az + ((bz - az) * (k + 0.5)) / n - z) < near) bits.push(turn)
    }
  }
  return bits.length < 8 ? null : bits.sort((p, q) => p - q)[bits.length >> 1]
}

/**
 * Where the plan's 0, 0 goes and how it is turned. share: how much of the two together they have in common, 1 for all.
 * lies: the direction of the streets beside it, which is a better guide than one outline when the two almost agree.
 * street: the closest spot of the street, which the front of a plan, its bottom edge, faces if it fits about as well that way.
 */
export function fit(plan: Point[], outline: Point[], lies: number | null = null, street: { x: number; z: number } | null = null): { turn: number; x: number; z: number; share: number } {
  const own = middle(plan)
  const box = (q: Point[]) => [0, 1].flatMap((k) => [Math.min(...q.map((p) => p[k])), Math.max(...q.map((p) => p[k]))])
  const share = (turn: number, x: number, z: number, step: number) => {
    const q = plan.map((p) => turned(x, z, turn, p))
    const [a, b] = [box(q), box(outline)]
    let [both, any] = [0, 0]
    for (let u = Math.min(a[0], b[0]) + step / 2; u < Math.max(a[1], b[1]); u += step)
      for (let v = Math.min(a[2], b[2]) + step / 2; v < Math.max(a[3], b[3]); v += step) {
        const [i, o] = [inside(q, u, v), inside(outline, u, v)]
        if (i || o) any++
        if (i && o) both++
      }
    return both / (any || 1)
  }
  const lain = grain(outline)
  const off = lies === null ? 99 : ((((lies - lain) % 90) + 135) % 90) - 45
  const fixed = Math.abs(off) < 6
  const start = lain + (fixed ? off : 0) - grain(plan)
  const goal = middle(outline)
  type Lay = { turn: number; x: number; z: number; share: number }
  const worth = (l: Lay) => {
    const front = turned(0, 0, l.turn, [0, 1])
    if (!street) return l.share
    const [dx, dz] = [street.x - goal[0], street.z - goal[1]]
    return l.share + (0.12 * (front[0] * dx + front[1] * dz)) / (Math.hypot(dx, dz) || 1)
  }
  /** Downhill in ever smaller steps. */
  const settle = (from: Lay, steps: [move: number, bend: number, step: number][]) => {
    let here = from
    for (const [move, bend, step] of steps)
      for (let better = true; better; ) {
        better = false
        here = { ...here, share: share(here.turn, here.x, here.z, step) }
        for (const [mx, mz, mt] of [[move, 0, 0], [-move, 0, 0], [0, move, 0], [0, -move, 0], ...(fixed ? [] : [[0, 0, bend], [0, 0, -bend]])]) {
          const [cx, cz] = turned(here.x, here.z, here.turn, own)
          const t = here.turn + mt
          const [ox, oz] = turned(0, 0, t, own) // turns around its middle
          const next = { turn: t, x: cx + mx - ox, z: cz + mz - oz, share: 0 }
          next.share = share(next.turn, next.x, next.z, step)
          if (next.share > here.share + 1e-6) [here, better] = [next, true]
        }
      }
    return here
  }
  const best = (all: Lay[]) => all.sort((p, q) => worth(q) - worth(p))
  // outlines on the map are traced by hand and a little crooked, so it starts from a few turns on either side
  const turns = [0, 90, 180, 270].flatMap((k) => (fixed ? [0] : [-4, -2, 0, 2]).map((o) => start + k + o))
  const rough = best(turns.map((turn) => {
    const [dx, dz] = turned(0, 0, turn, own)
    return settle({ turn, x: goal[0] - dx, z: goal[1] - dz, share: -1 }, [[4, 2, 2]])
  }))
  return best(rough.slice(0, 3).map((l) => settle(l, [[2, 1, 1.5], [1, 0.5, 1], [0.5, 0.25, 0.75]])))[0]
}

/** The shape of a string that is pulled around some points. */
export function around(points: Point[]): Point[] {
  const all = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (list: Point[]) => {
    const out: Point[] = []
    for (const p of list) {
      while (out.length > 1 && (out[out.length - 1][0] - out[out.length - 2][0]) * (p[1] - out[out.length - 2][1]) - (out[out.length - 1][1] - out[out.length - 2][1]) * (p[0] - out[out.length - 2][0]) <= 0) out.pop()
      out.push(p)
    }
    return out.slice(0, -1)
  }
  return [...half(all), ...half(all.reverse())]
}
/** Whether two shapes come closer to each other than some feet. */
export function close(a: Point[], b: Point[], feet = 0) {
  const walk = (q: Point[]) => q.flatMap((p, i): Point[] => {
    const to = q[(i + 1) % q.length]
    const n = Math.max(1, Math.ceil(Math.hypot(to[0] - p[0], to[1] - p[1]) / 3))
    return Array.from({ length: n }, (_, k) => [p[0] + ((to[0] - p[0]) * k) / n, p[1] + ((to[1] - p[1]) * k) / n])
  })
  const [p, q] = [walk(a), walk(b)]
  return p.some((s) => inside(b, ...s)) || q.some((s) => inside(a, ...s)) || (feet > 0 && p.some((s) => q.some((t) => Math.hypot(s[0] - t[0], s[1] - t[1]) < feet)))
}
