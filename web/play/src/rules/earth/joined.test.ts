import { describe, expect, it } from 'vitest'
import { joined, PIECE, ROW, STEPS } from './joined'

const hills = (u: number, v: number) => Math.sin(u * 0.9) * 60 + Math.cos(v * 0.7 + u * 0.3) * 45
const piece = (i: number, j: number, off: number) => Float32Array.from({ length: ROW * ROW }, (_, k) => hills(i * PIECE + (k % ROW) / STEPS, j * PIECE + Math.floor(k / ROW) / STEPS) + off)
const coarse = (u: number, v: number) => hills(u, v) * 0.7 - 30
/** The steepest there is along lines all over it, in feet from one known height to the next. */
const steepest = (of: Parameters<typeof joined>[2]) => {
  let most = 0
  for (let v = -5; v < 9; v += 0.37) for (const flip of [false, true]) {
    let was = NaN
    for (let u = -5; u < 9; u += 1 / STEPS) { const h = flip ? joined(v, u, of, coarse) : joined(u, v, of, coarse); if (Math.abs(h - was) > most) most = Math.abs(h - was); was = h }
  }
  return most
}
describe('the land', () => {
  const [a, b, c] = [piece(0, 0, 0), piece(1, 0, 25), piece(0, 1, -18)]
  it('is as it was measured, all but at the edge', () => expect(joined(2.3, 1.7, (i, j) => (i || j ? null : a), coarse)).toBeCloseTo(hills(2.3, 1.7), 1))
  it('is as it was measured up to the edge where nothing is known behind it', () => expect(joined(3.99, 1.7, (i, j) => (i || j ? null : a), coarse)).toBeCloseTo(hills(3.99, 1.7), 0))
  it('is what the map has where nothing is known', () => expect(joined(20, 20, () => null, coarse)).toBe(coarse(20, 20)))
  it('goes by nothing but the pieces where they are all there, as the map gets better later on', () => {
    const of = (i: number, j: number) => ((i + j) % 2 ? b : a)
    for (const [u, v] of [[3.95, 2], [4.02, 3.98], [0.01, 0.1]]) expect(joined(u, v, of, coarse)).toBe(joined(u, v, of, () => 1000))
  })
  it('has no cliff next to what is missing, nor between two surveys', () => {
    expect(steepest(() => null)).toBeLessThan(1.5)
    expect(steepest((i, j) => (i || j ? null : a))).toBeLessThan(3)
    expect(steepest((i, j) => (i === 0 && j === 0 ? a : i === 1 && j === 0 ? b : i === 0 && j === 1 ? c : null))).toBeLessThan(6)
  })
})
