/** A stretch of a list of triangles that lies close together. at and far: its middle and how far it reaches, on the ground. half: how far to each side. */
export type Square = { from: number; count: number; at: [x: number, z: number]; half: [x: number, z: number]; far: number; /** Too far away for anybody to see what is in it. */ off?: boolean; /** Something stands in front of all of it. */ behind?: boolean }

const EACH = 2500 // triangles: fewer are not worth a call of their own
const MOST = 4 // squares to a side

/**
 * Sorts level triangles, nine numbers each, into squares, so that whoever draws them can leave out what is out of sight. Those of one
 * square stay in the order they were in, and the squares go back and forth over it, so that one is next to the one before. from and count are corners.
 */
export function squared(points: Float32Array): { points: Float32Array; squares: Square[] } {
  const all = points.length / 9
  const side = Math.min(MOST, Math.ceil(Math.sqrt(all / EACH)))
  let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity]
  for (let i = 0; i < points.length; i += 3) {
    x0 = Math.min(x0, points[i])
    x1 = Math.max(x1, points[i])
    z0 = Math.min(z0, points[i + 2])
    z1 = Math.max(z1, points[i + 2])
  }
  const cell = (p: number, from: number, to: number) => Math.min(side - 1, Math.max(0, Math.floor(((p - from) / (to - from || 1)) * side)))
  const where = new Uint8Array(all)
  const next = new Uint32Array(side * side + 1)
  for (let t = 0, i = 0; t < all; t++, i += 9) {
    const [column, row] = [cell((points[i] + points[i + 3] + points[i + 6]) / 3, x0, x1), cell((points[i + 2] + points[i + 5] + points[i + 8]) / 3, z0, z1)]
    where[t] = row * side + (row % 2 ? side - 1 - column : column)
    next[where[t] + 1]++
  }
  for (let k = 1; k < next.length; k++) next[k] += next[k - 1]
  const starts = next.slice()
  const sorted = side > 1 ? new Float32Array(points.length) : points
  if (side > 1) for (let t = 0; t < all; t++) sorted.set(points.subarray(t * 9, t * 9 + 9), next[where[t]]++ * 9)
  const squares: Square[] = []
  for (let k = 0; k < side * side; k++) {
    const [from, to] = [starts[k] * 9, starts[k + 1] * 9]
    if (from === to) continue
    let [a, b, c, d] = [Infinity, -Infinity, Infinity, -Infinity]
    for (let i = from; i < to; i += 3) {
      a = Math.min(a, sorted[i])
      b = Math.max(b, sorted[i])
      c = Math.min(c, sorted[i + 2])
      d = Math.max(d, sorted[i + 2])
    }
    squares.push({ from: from / 3, count: (to - from) / 3, at: [(a + b) / 2, (c + d) / 2], half: [(b - a) / 2, (d - c) / 2], far: Math.hypot(b - a, d - c) / 2 })
  }
  return { points: sorted, squares }
}
/** What to draw of them: those one sees, and as one stretch where they follow each other. */
export function stretches(squares: Square[], seen: (s: Square) => boolean) {
  const all: { start: number; count: number }[] = []
  for (const s of squares) {
    if (s.off || s.behind || !seen(s)) continue
    const last = all[all.length - 1]
    if (last && last.start + last.count === s.from) last.count += s.count
    else all.push({ start: s.from, count: s.count })
  }
  return all
}
