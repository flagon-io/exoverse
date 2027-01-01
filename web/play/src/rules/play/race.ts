/** A race through the streets: its gates, and drivers who know the way. */
import type { Point } from '../home/plan'
import { closest, type Piece, route, somewhere } from '../earth/roads'

export type Track = { line: Point[]; /** Feet from the start to each corner. */ marks: number[]; long: number }
export function track(line: Point[]): Track {
  const tidy = line.filter((p, i) => !i || Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) > 1)
  const marks = [0]
  tidy.slice(1).forEach((p, i) => marks.push(marks[i] + Math.hypot(p[0] - tidy[i][0], p[1] - tidy[i][1])))
  return { line: tidy, marks, long: marks.at(-1)! }
}
/** A spot so many feet along, and the way on from there. */
export function along({ line, marks, long }: Track, far: number): { at: Point; way: Point } {
  const d = Math.max(0, Math.min(long, far))
  let i = 1
  while (i < marks.length - 1 && marks[i] < d) i++
  const [a, b] = [line[i - 1], line[i]]
  const l = marks[i] - marks[i - 1] || 1
  const k = (d - marks[i - 1]) / l
  return { at: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], way: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }
}
/** Gates about so far apart, the last one at the finish. */
export function gates(t: Track, apart: number): number[] {
  const n = Math.max(2, Math.round(t.long / apart))
  return Array.from({ length: n }, (_, i) => ((i + 1) / n) * t.long)
}
export type Rival = { far: number; speed: number; top: number; /** Which side of the middle it keeps to. */ off: number }
/** Drives on: flat out where it is straight, slower for the bends ahead. */
export function chase(t: Track, r: Rival, seconds: number) {
  const here = along(t, r.far).way
  let most = r.top
  for (let ahead = 8; ahead <= 128; ahead += 10) {
    const { way } = along(t, r.far + ahead)
    const bend = Math.acos(Math.max(-1, Math.min(1, here[0] * way[0] + here[1] * way[1])))
    if (bend > 0.35) most = Math.min(most, Math.sqrt((bend > 1 ? 24 : 38) ** 2 + 2 * 26 * Math.max(0, ahead - 18)))
  }
  r.speed += Math.max(-34 * seconds, Math.min(17 * seconds, most - r.speed))
  r.far = Math.min(t.long, r.far + r.speed * seconds)
}

/** Whether a way turns back on itself somewhere. */
const doubles = ({ line }: Track) =>
  line.slice(2).some((c, i) => {
    const [a, b] = [line[i], line[i + 1]]
    const [ux, uz, vx, vz] = [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]]
    return ux * vx + uz * vz < -0.75 * Math.hypot(ux, uz) * Math.hypot(vx, vz)
  })
/** A race that starts on the street next to someone: around and back where the streets allow it, or else from here to there. */
export function course(pieces: Piece[], from: Point, roll: () => number): Track | null {
  const near = closest(pieces, from)
  if (!near) return null
  // where one lives may be a dead end, so the start can be a bit further on
  const starts = [near.at, ...Array.from({ length: 5 }, () => somewhere(pieces, near.at, 60, 900, false, roll)).filter((p) => p !== null)]
  const leg = (a: Point, b: Point) => route(pieces, a, b).slice(1)
  for (const round of [true, false])
    for (const start of starts)
      for (let n = 0; n < 5; n++) {
        const stops = Array.from({ length: round ? 2 : 1 }, () => somewhere(pieces, start, 500, round ? 1500 : 2400, false, roll))
        if (stops.some((s) => !s)) continue
        const all = [start, ...(stops as Point[]), ...(round ? [start] : [])]
        const legs = all.slice(1).map((b, i) => leg(all[i], b))
        if (legs.some((l) => l.length < 2)) continue
        const t = track(legs.flat())
        if (t.long > (round ? 2600 : 1500) && t.long < 8500 && !doubles(t)) return t
      }
  return null
}
