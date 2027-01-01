/**
 * What is in the way about something that was drawn: worked out from its own corners, so that nobody can write down a number that isn't
 * true. Each part of it becomes one outline without dents, from its lowest corner to its highest.
 */
import type { Point } from './plan'

/** The outline around some spots, or null where they lie in a line. */
export function around(spots: Point[]): Point[] | null {
  const all = spots.toSorted((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (from: Point[]) => {
    const out: Point[] = []
    for (const p of from) {
      while (out.length > 1) {
        const [a, b] = [out[out.length - 2], out[out.length - 1]]
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 1e-6) break
        out.pop()
      }
      out.push(p)
    }
    return out.slice(0, -1)
  }
  const line = [...half(all), ...half(all.toReversed())]
  return line.length > 2 ? thinned(line) : null
}
/** Leaves out the corners that hardly are any: something round doesn't need forty. It never gets smaller than it is by more than half an inch. */
function thinned(line: Point[]): Point[] {
  const out = [...line]
  for (let i = 0; i < out.length && out.length > 4; ) {
    const [a, b, c] = [out[(i + out.length - 1) % out.length], out[i], out[(i + 1) % out.length]]
    const long = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1
    if (Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / long < 0.04) out.splice(i, 1)
    else i++
  }
  return out
}
export type Shell = { outline: Point[]; low: number; high: number }
/** The shell of one part, by its corners: x, y and z, one after the other. */
export function shell(corners: ArrayLike<number>): Shell | null {
  const spots: Point[] = []
  let [low, high] = [Infinity, -Infinity]
  for (let i = 0; i + 2 < corners.length; i += 3) {
    spots.push([corners[i], corners[i + 2]])
    low = Math.min(low, corners[i + 1])
    high = Math.max(high, corners[i + 1])
  }
  const outline = around(spots)
  return outline && { outline, low, high }
}
