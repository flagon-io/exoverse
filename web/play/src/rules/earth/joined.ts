/**
 * The land as it was measured comes in pieces, some later than others, some never, and two that lie side by side may be from two surveys that
 * are twenty feet apart. None of that may show as a cliff: a piece is as it was measured all but at its edge, where it meets its neighbors
 * halfway, and where there is none yet the coarse land of the map runs on, moved to the edges of those that are there.
 */
/** Tiles along a side of a piece, and known heights along a side of a tile. */
export const [PIECE, STEPS] = [4, 64]
export const ROW = PIECE * STEPS + 1
/** How far in from its edge a piece begins to give way, in tiles. What stands there asks for the same pieces (`groundOf` in neighborhood.ts). */
export const SEAM = 0.15

const between = (all: Float32Array, a: number, b: number) => {
  const [m, n] = [Math.min(ROW - 2, Math.floor(a)), Math.min(ROW - 2, Math.floor(b))]
  const [p, q] = [a - m, b - n]
  const k = n * ROW + m
  return (all[k] * (1 - p) + all[k + 1] * p) * (1 - q) + (all[k + ROW] * (1 - p) + all[k + ROW + 1] * p) * q
}
const smooth = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k) }
/** How high the land is at a spot, counted in tiles. of: a piece, if it is there. coarse: what the map has, which has to be the same from piece to piece. */
export function joined(u: number, v: number, of: (i: number, j: number) => Float32Array | null, coarse: (u: number, v: number) => number): number {
  const [i, j] = [Math.floor(u / PIECE), Math.floor(v / PIECE)]
  const own = of(i, j)
  const [x, y] = [u - i * PIECE, v - j * PIECE]
  const at = (all: Float32Array, a: number, b: number) => between(all, a * STEPS, b * STEPS)
  if (own && Math.min(x, y, PIECE - x, PIECE - y) >= SEAM) return at(own, x, y)
  // at the seams each goes on level past its edge. That goes by nothing but the pieces, so what was built there stays on the ground when the map gets better
  const near: { all: Float32Array; p: number; q: number; i: number; j: number; far: number }[] = []
  let [sum, much] = [0, 0]
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
    const all = di || dj ? of(i + di, j + dj) : own
    if (!all) continue
    const [a, b] = [x - di * PIECE, y - dj * PIECE]
    const [p, q] = [Math.max(0, Math.min(PIECE, a)), Math.max(0, Math.min(PIECE, b))]
    const far = Math.hypot(a - p, b - q)
    if (far >= PIECE) continue
    near.push({ all, p, q, i: i + di, j: j + dj, far })
    const part = (t: number) => smooth((Math.min(t, PIECE - t) + SEAM) / (2 * SEAM))
    const share = part(a) * part(b)
    sum += at(all, p, q) * share
    much += share
  }
  if (much > 1 - 1e-6) return sum / much
  // the rest is the coarse land, moved by how much the pieces are off from it where they are closest
  const under = coarse(u, v)
  if (!near.length) return under
  let [beyond, weights, least] = [0, 0, Infinity]
  for (const { all, p, q, i, j, far } of near) {
    const weight = (1 - far / PIECE) ** 2 / (far + 1e-4)
    beyond += (at(all, p, q) - (far ? coarse(p + i * PIECE, q + j * PIECE) : under)) * weight
    weights += weight
    least = Math.min(least, far)
  }
  return sum + (1 - much) * (under + (beyond / weights) * smooth(1 - least / PIECE))
}
