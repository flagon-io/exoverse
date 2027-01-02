/**
 * The circles that streets end in, to turn around. The map only has a line that stops in the middle of one: how large it is, and that
 * there is one at all, is told by the sidewalk around it, by houses that stand around it or are turned to face it and keep
 * their distance, or by what the street is called. The server reads
 * the map: this is the same as internal/land/circles.go, and the tests hold the two against each other.
 */
import type { Point } from '../home/plan'

export type Circle = { at: Point; /** From its middle to the gutter. */ round: number }
type Pair = [Point, Point]
/** All there is to know to tell how streets end. houses: closed outlines, and only what is as large as one. */
export type Ends = { streets: Pair[]; walks: Pair[]; houses: Point[][]; /** Houses stand straight along their street there, unless they look at a circle. Old villages have no such order. */ even: boolean }

/** What a street with one at its end is named. */
const CALLED = /\b(circle|court|cove|cul-de-sac|cir|ct|cv)\.?$/i
const EYEFUL = 90 // feet; no sidewalk around a circle is further from the end of its street
const USUALLY = 40 // from the middle to the gutter, where nothing else is known
const FRONT = 120
const KERB = 1.6 + 5 + 2.5 // the gutter and the curb, the grass behind them, and half a sidewalk: as in tile.ts

const apart = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
const half = (v: number) => Math.floor(v + 0.5)
const tenths = ([x, z]: Point): Point => [half(x * 10) / 10, half(z * 10) / 10]
const onLine = ([a, b]: Pair, p: Point): Point => {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]]
  const k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)))
  return [a[0] + dx * k, a[1] + dz * k]
}
const off = (w: Pair, p: Point) => apart(onLine(w, p), p)
const nearest = (q: Point[], p: Point) => q.slice(1).reduce((best, b, i) => { const at = onLine([q[i], b], p); const far = apart(at, p); return far < best.far ? { at, far } : best }, { at: q[0], far: Infinity })
/** How far one goes from p in a direction until one comes to a line. */
function ahead(p: Point, d: Point, [a, b]: Pair): number | null {
  const [ex, ez] = [b[0] - a[0], b[1] - a[1]]
  const by = d[0] * ez - d[1] * ex
  if (!by) return null
  const [x, z] = [a[0] - p[0], a[1] - p[1]]
  const [t, u] = [(x * ez - z * ex) / by, (x * d[1] - z * d[0]) / by]
  return t > 0 && u >= 0 && u <= 1 ? t : null
}

/** The circle at the end of a street, if it stops there and has one. wide: how wide the street is. */
export function circleAt(ends: Ends, g: Point[], wide: number, name = ''): Circle | null {
  const [last, end] = g.slice(-2)
  const l = apart(end, last)
  if (l < 0.5) return null
  const far = EYEFUL + 30
  const near = (all: Pair[]) => all.filter(([a, b]) => Math.min(a[0], b[0]) < end[0] + far && Math.max(a[0], b[0]) > end[0] - far && Math.min(a[1], b[1]) < end[1] + far && Math.max(a[1], b[1]) > end[1] - far)
  const streets = near(ends.streets)
  // it goes on, or joins another one
  if (streets.filter((w) => off(w, end) < 3).length !== 1) return null
  // the map cuts a street into pieces: the one before this is the same street, and not another
  const touches = ([a, b]: Pair) => [a, b].some((p) => p[0] === g[0][0] && p[1] === g[0][1])
  const whole = streets.filter(touches).length === 2
  const own = (p: Point) => g.some((q) => q[0] === p[0] && q[1] === p[1])
  const houses = ends.houses.filter((q) => apart(q[0], end) < FRONT + 150)
  const walks = near(ends.walks)
  const way: Point = [(end[0] - last[0]) / l, (end[1] - last[1]) / l]
  const c = walkedAround(end, way, walks) ?? builtAround(end, way, CALLED.test(name), walks, houses, ends.even)
  if (!c || c.round < wide / 2 + 8) return null
  if (streets.some((w) => !(whole && touches(w)) && !(own(w[0]) && own(w[1])) && off(w, c.at) < c.round + 6) || houses.some((q) => nearest(q, c.at).far < c.round + 6)) return null
  return { at: tenths(c.at), round: half(c.round) }
}

/** Looks around from the end of a street, everywhere but back, and lays a circle through the sidewalk it sees. */
function walkedAround(end: Point, way: Point, walks: Pair[]): Circle | null {
  const from = Math.atan2(way[1], way[0])
  const seen: Point[] = []
  for (let k = -9; k <= 9; k++) {
    const a = from + (k * Math.PI) / 12
    const d: Point = [Math.cos(a), Math.sin(a)]
    const far = walks.reduce((least, w) => Math.min(least, ahead(end, d, w) ?? Infinity), EYEFUL)
    if (far < EYEFUL) seen.push([end[0] + d[0] * far, end[1] + d[1] * far])
  }
  const n = seen.length
  if (n < 6) return null
  // the circle that fits them best, by least squares
  const [mx, mz] = [0, 1].map((i) => seen.reduce((s, p) => s + p[i] / n, 0))
  let [uu, uv, vv, ur, vr] = [0, 0, 0, 0, 0]
  for (const [x, z] of seen) {
    const [u, v] = [x - mx, z - mz]
    const r = u * u + v * v
    uu += u * u; uv += u * v; vv += v * v; ur += u * r; vr += v * r
  }
  const by = 2 * (uu * vv - uv * uv)
  if (Math.abs(by) < 1) return null
  const at: Point = [mx + (ur * vv - vr * uv) / by, mz + (vr * uu - ur * uv) / by]
  const wide = seen.reduce((s, p) => s + apart(p, at) / n, 0)
  // where it is only drawn on one side it has to be round without a doubt
  const [most, aside] = n < 12 ? [0.06, 15] : [0.12, 30]
  if (seen.reduce((s, p) => s + Math.abs(apart(p, at) - wide) / n, 0) > wide * most || apart(at, end) > aside) return null
  return { at, round: Math.min(60, wide - KERB) }
}

/** Whether the longest wall of a house neither goes along with a direction nor straight across it. */
function turnedFrom(q: Point[], way: Point): boolean {
  let [long, askew] = [0, 0]
  for (let i = 1; i < q.length; i++) {
    const l = apart(q[i - 1], q[i])
    if (l <= long + 0.5) continue
    const [x, z] = [(q[i][0] - q[i - 1][0]) / l, (q[i][1] - q[i - 1][1]) / l]
    ;[long, askew] = [l, Math.min(Math.abs(x * way[0] + z * way[1]), Math.abs(x * way[1] - z * way[0]))]
  }
  return askew > 0.26 // 15 degrees
}
/**
 * For where nobody drew a sidewalk: no house is close, and they stand ahead and at both sides, or one is askew to the street because it
 * looks at the circle, or the street is called one.
 */
function builtAround(end: Point, way: Point, named: boolean, walks: Pair[], houses: Point[][], even: boolean): Circle | null {
  let [least, askew] = [Infinity, false]
  const sides = new Set<string>()
  for (const q of houses) {
    const { at, far } = nearest(q, end)
    least = Math.min(least, far)
    if (far > FRONT) continue
    const on = (at[0] - end[0]) * way[0] + (at[1] - end[1]) * way[1]
    const by = (at[1] - end[1]) * way[0] - (at[0] - end[0]) * way[1]
    askew ||= even && on > -far * 0.5 && far < 100 && turnedFrom(q, way)
    if (on > far * 0.7) sides.add('ahead')
    else if (on > -far * 0.5) sides.add(by < 0 ? 'left' : 'right')
  }
  const round = Math.min(USUALLY, least - 16)
  if ((!named && !askew && sides.size < 3) || round < 30) return null
  // a sidewalk that goes past there, and not around, says that there is none
  if (walks.some((w) => { const far = off(w, end); return far > 4 && far < round + 4 })) return null
  return { at: end, round }
}

/**
 * Leads a street to the edge of a ring around the middle of its circle, and gives that ring, from there and back to there: a street of
 * its own, half as far out as the gutter and as wide as that, so that it covers all of the circle. Cars go around it on their right.
 */
export function into({ at, round }: Circle, g: Point[]): { line: Point[]; ring: Point[] } | null {
  const r = round / 2
  let line: Point[] | null = null
  for (let i = 1; i < g.length && !line; i++) {
    const [a, b] = [g[i - 1], g[i]]
    if (apart(a, at) <= r) return null
    const [dx, dz, fx, fz] = [b[0] - a[0], b[1] - a[1], a[0] - at[0], a[1] - at[1]]
    const [l, m] = [dx * dx + dz * dz, fx * dx + fz * dz]
    const under = m * m - l * (fx * fx + fz * fz - r * r)
    const k = l > 0 && under >= 0 ? (-m - Math.sqrt(under)) / l : -1
    if (k >= 0 && k <= 1) line = [...g.slice(0, i), tenths([a[0] + dx * k, a[1] + dz * k])]
  }
  if (!line) {
    const p = g.at(-1)!
    const l = apart(p, at)
    line = [...g, tenths([at[0] + ((p[0] - at[0]) / l) * r, at[1] + ((p[1] - at[1]) / l) * r])]
  }
  const door = line.at(-1)!
  const SIDES = 24
  const from = Math.atan2(door[1] - at[1], door[0] - at[0])
  const ring = Array.from({ length: SIDES - 1 }, (_, k) => { const a = from - ((k + 1) * 2 * Math.PI) / SIDES; return tenths([at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r]) })
  return { line, ring: [door, ...ring, door] }
}
