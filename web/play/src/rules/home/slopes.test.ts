import { describe, expect, it } from 'vitest'
import { areaOf, offEdge, within } from '../base/cells'
import type { Point } from './plan'
import { type Cover, skeleton, slopes } from './slopes'

const shapes: Record<string, Point[]> = {
  square: [[0, 0], [20, 0], [20, 20], [0, 20]],
  long: [[0, 0], [40, 0], [40, 24], [0, 24]],
  'an L': [[0, 0], [40, 0], [40, 20], [22, 20], [22, 38], [0, 38]],
  'an L of one width': [[0, 0], [40, 0], [40, 20], [20, 20], [20, 40], [0, 40]],
  'a T': [[0, 0], [48, 0], [48, 18], [32, 18], [32, 34], [16, 34], [16, 18], [0, 18]],
  'a U': [[0, 0], [50, 0], [50, 36], [34, 36], [34, 16], [16, 16], [16, 36], [0, 36]],
  'a plus': [[14, 0], [28, 0], [28, 14], [42, 14], [42, 28], [28, 28], [28, 42], [14, 42], [14, 28], [0, 28], [0, 14], [14, 14]],
  'a cut corner': [[0, 0], [26, 0], [31, 5], [31, 20], [0, 20]],
  'a bay': [[0, 0], [40, 0], [40, 24], [26, 24], [24, 27], [18, 27], [16, 24], [0, 24]],
  'at an angle': [[0, 0], [30, 4], [36, 22], [18, 30], [-4, 20]],
  steps: [[0, 0], [30, 0], [30, 10], [27, 10], [27, 20], [24, 20], [24, 30], [0, 30]],
}
const height = (c: Cover, [x, z]: Point) => { const f = c.faces.filter(([q]) => within(q, [x, z])); return f.length === 1 ? f[0][1][0] + f[0][1][1] * x + f[0][1][2] * z : NaN }

describe.each(Object.entries(shapes))('a roof over %s', (_, q) => {
  const none = q.map(() => false)
  it('covers all of it once, and rises from every edge', () => {
    const s = skeleton(q, q.map(() => true))!
    expect(s.faces.reduce((sum, f) => sum + areaOf(f!), 0)).toBeCloseTo(areaOf(q), 2)
    const c = slopes(q, 10, 6, q.map(() => 1.3), none, false)!
    expect(c.faces).toHaveLength(q.length)
    const far = Math.max(...q.flat())
    for (let x = -4.13; x < far; x += 1.37) for (let z = -4.27; z < far; z += 1.41) {
      if (!within(q, [x, z]) || c.faces.some(([f]) => offEdge(f, [x, z]) < 0.05)) continue
      const h = height(c, [x, z])
      expect(h).toBeGreaterThan(10)
      // and never higher than the closest edge would have it
      expect(h).toBeLessThan(10 + offEdge(q, [x, z]) / 2 + 1e-3)
    }
  })
  it('has gables where it can, closed up to the roof', () => {
    const c = slopes(q, 10, 6, q.map(() => 1.3), none, true)!
    for (const end of c.ends) {
      expect(end[0][3]).toBe(10)
      expect(end.at(-1)![3]).toBe(10)
      for (const [, , low, high] of end.slice(1, -1)) expect(high).toBeGreaterThan(low)
    }
  })
  it('comes out in any place and turned', () => {
    for (const turn of [0.3, 1.1, 2.5]) {
      const r = q.map(([x, z]): Point => [x * Math.cos(turn) - z * Math.sin(turn) + 7.123, x * Math.sin(turn) + z * Math.cos(turn) - 3.77])
      expect(skeleton(r, r.map(() => true))).not.toBeNull()
    }
  })
})
it('is an ordinary gable over an ordinary house', () => {
  const c = slopes(shapes.long, 10, 6, [1, 1, 1, 1], [false, false, false, false], true)!
  expect(c.faces.map(([q]) => q)).toEqual([[[41, 12], [-1, 12], [-1, -1], [41, -1]], [[-1, 12], [41, 12], [41, 25], [-1, 25]]].map((q) => expect.arrayContaining(q)))
  expect(c.ends.map((e) => e.map((p) => p[3]))).toEqual([[10, 16, 10], [10, 16, 10]])
  expect(height(c, [20, 11.99])).toBeCloseTo(16, 1)
})
it('leans against a higher wall', () => {
  // the wall is at the back
  const c = slopes([[0, 0], [30, 0], [30, 10], [0, 10]], 9, 6, [0, 1, 1, 1], [true, false, false, false], false)!
  expect(c.faces).toHaveLength(3)
  expect(height(c, [15, 0.01])).toBeCloseTo(14, 1)
  expect(Math.min(...c.faces.flatMap(([q]) => q.map((p) => p[1])))).toBe(0)
  expect(slopes([[0, 0], [30, 0], [30, 10], [0, 10]], 9, 6, [0, 0, 1, 0], [true, true, false, true], false)!.faces).toHaveLength(1)
})
it('gives up instead of making something up', () => {
  expect(slopes([[0, 0], [10, 0], [10, 10], [0, 10]], 9, 6, [0, 0, 0, 0], [true, true, true, true], false)).toBeNull()
})
/** Whatever somebody drags together. */
it('manages nearly every outline there is', () => {
  let seed = 7
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  let failed = 0
  for (let k = 0; k < 400; k++) {
    const n = 4 + Math.floor(dice() * 12)
    const q = Array.from({ length: n }, (_, i): Point => { const a = ((i + dice() * 0.7) / n) * Math.PI * 2; const r = 8 + dice() * 25; return [Math.cos(a) * r, Math.sin(a) * r] })
    const s = skeleton(q, q.map(() => true))
    if (!s || Math.abs(s.faces.reduce((sum, f) => sum + areaOf(f!), 0) - areaOf(q)) > 0.5) failed++
  }
  expect(failed).toBeLessThan(8)
})
