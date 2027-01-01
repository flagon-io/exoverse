/** Eyes for a test: what somebody would see from a spot, in a pile of triangles. It finds the gaps that one only sees by looking into every one of them. */
import type { Corner } from '@/engine/paint/solid'

export type Seen = { far: number; triangle: number; /** Whether that is the side that was meant to be seen. */ front: boolean; /** Another face in the same place, if there is one. */ twin: number }
const LEAF = 6
export function eyesFor(points: ArrayLike<number>) {
  const n = points.length / 9
  const order = Uint32Array.from({ length: n }, (_, i) => i)
  const mid = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) mid[i * 3 + a] = (points[i * 9 + a] + points[i * 9 + 3 + a] + points[i * 9 + 6 + a]) / 3
  type Box = { low: number[]; high: number[]; from: number; to: number; kids?: [Box, Box] }
  function box(from: number, to: number): Box {
    const [low, high] = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]]
    for (let i = from; i < to; i++) for (let j = 0; j < 9; j++) { const v = points[order[i] * 9 + j]; const a = j % 3; if (v < low[a]) low[a] = v; if (v > high[a]) high[a] = v }
    const b: Box = { low, high, from, to }
    if (to - from <= LEAF) return b
    const axis = [0, 1, 2].reduce((m, a) => (high[a] - low[a] > high[m] - low[m] ? a : m), 0)
    order.subarray(from, to).sort((p, q) => mid[p * 3 + axis] - mid[q * 3 + axis])
    const half = (from + to) >> 1
    b.kids = [box(from, half), box(half, to)]
    return b
  }
  const root = box(0, n)
  /** The first thing in that direction, or null. */
  return function look(at: Corner, way: Corner): Seen | null {
    let best = Infinity
    const hits: { far: number; triangle: number; front: boolean }[] = []
    const stack = [root]
    while (stack.length) {
      const b = stack.pop()!
      let [t0, t1] = [0, best + 0.02]
      for (let a = 0; a < 3; a++) {
        const [p, q] = [(b.low[a] - at[a]) / way[a], (b.high[a] - at[a]) / way[a]]
        t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q))
      }
      if (t0 > t1) continue
      if (b.kids) { stack.push(...b.kids); continue }
      for (let i = b.from; i < b.to; i++) {
        const o = order[i] * 9
        const [e1, e2] = [[0, 1, 2].map((a) => points[o + 3 + a] - points[o + a]), [0, 1, 2].map((a) => points[o + 6 + a] - points[o + a])]
        const [px, py, pz] = [way[1] * e2[2] - way[2] * e2[1], way[2] * e2[0] - way[0] * e2[2], way[0] * e2[1] - way[1] * e2[0]]
        const det = e1[0] * px + e1[1] * py + e1[2] * pz
        if (Math.abs(det) < 1e-9) continue
        const [sx, sy, sz] = [at[0] - points[o], at[1] - points[o + 1], at[2] - points[o + 2]]
        const u = (sx * px + sy * py + sz * pz) / det
        if (u < 0 || u > 1) continue
        const [qx, qy, qz] = [sy * e1[2] - sz * e1[1], sz * e1[0] - sx * e1[2], sx * e1[1] - sy * e1[0]]
        const v = (way[0] * qx + way[1] * qy + way[2] * qz) / det
        if (v < 0 || u + v > 1) continue
        const far = (e2[0] * qx + e2[1] * qy + e2[2] * qz) / det
        if (far < 1e-3 || far > best + 0.02) continue
        hits.push({ far, triangle: order[i], front: det > 0 })
        best = Math.min(best, far)
      }
    }
    if (!hits.length) return null
    hits.sort((a, b) => a.far - b.far)
    const [first, ...rest] = hits
    // two triangles of one face meet in a line; only what lies over another counts
    const flat = (t: number) => { const o = t * 9; const [a, b] = [[0, 1, 2].map((k) => points[o + 3 + k] - points[o + k]), [0, 1, 2].map((k) => points[o + 6 + k] - points[o + k])]; const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const l = Math.hypot(...c) || 1; return c.map((v) => v / l) }
    const own = flat(first.triangle)
    const twin = rest.find((h) => h.far - first.far < 0.012 && Math.abs(flat(h.triangle).reduce((s, v, k) => s + v * own[k], 0)) > 0.999)
    return { ...first, twin: twin ? twin.triangle : -1 }
  }
}
