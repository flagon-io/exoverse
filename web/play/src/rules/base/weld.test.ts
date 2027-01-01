import { describe, expect, it } from 'vitest'
import { type Edge, lump, type Spot, weld } from './weld'

const box = (x: number, y: number, z: number, w: number, h: number, d: number, rank = 0, layer = 'main') => {
  const ring = (at: number): Spot[] => [[x, at, z], [x + w, at, z], [x + w, at, z + d], [x, at, z + d]]
  return lump(ring(y), ring(y + h), () => 'paint', layer, rank)!
}
const long = (edges: Edge[]) => edges.reduce((sum, { a, b }) => sum + Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), 0)
const area = (rings: Spot[][]) => rings.reduce((sum, r) => {
  const n = [0, 0, 0]
  for (let i = 1; i + 1 < r.length; i++) {
    const [a, b] = [r[i], r[i + 1]].map((p) => p.map((c, k) => c - r[0][k]))
    n[0] += a[1] * b[2] - a[2] * b[1]
    n[1] += a[2] * b[0] - a[0] * b[2]
    n[2] += a[0] * b[1] - a[1] * b[0]
  }
  return sum + Math.hypot(...n) / 2
}, 0)

describe('welding', () => {
  it('leaves a lone box as it is', () => {
    const { skins, edges } = weld([box(0, 0, 0, 4, 3, 2)])
    expect(area(skins.map((s) => s.ring))).toBeCloseTo(52)
    expect(edges).toHaveLength(12)
    expect(long(edges)).toBeCloseTo(36)
  })
  it('makes one wall of two that carry each other on', () => {
    const { skins, edges } = weld([box(0, 0, 0, 4, 3, 2), box(4, 0, 0, 5, 3, 2)])
    expect(area(skins.map((s) => s.ring))).toBeCloseTo(2 * (27 + 18 + 6))
    expect(long(edges)).toBeCloseTo(4 * (9 + 3 + 2))
  })
  it('takes a hair between two faces for none', () => {
    const { edges } = weld([box(0, 0, 0, 4, 3, 2), box(0, 3, -0.005, 4, 3, 2.01)])
    expect(long(edges)).toBeCloseTo(4 * (4 + 6 + 2), 0)
  })
  it('cuts away what runs through something else, and draws where they meet', () => {
    const { skins, edges } = weld([box(0, 0, 0, 10, 4, 1), box(4, 1, -2, 2, 2, 5)])
    // the bar sticks out two feet on either side
    expect(area(skins.map((s) => s.ring))).toBeCloseTo(2 * (40 + 10 + 4) - 2 * 4 + 2 * (4 + 2 * 8))
    expect(long(edges)).toBeCloseTo(4 * 15 + 2 * (8 + 8 + 8))
  })
  it('shows the paint of the more important one where both end in the same plane', () => {
    const a = lump<string>([[0, 0, 0], [4, 0, 0], [4, 0, 4], [0, 0, 4]], [[0, 1, 0], [4, 1, 0], [4, 1, 4], [0, 1, 4]], () => 'floor', 'main', 0)!
    const b = lump<string>([[1, 0, 1], [2, 0, 1], [2, 0, 2], [1, 0, 2]], [[1, 1, 1], [2, 1, 1], [2, 1, 2], [1, 1, 2]], () => 'wall', 'main', 1)!
    const { skins } = weld([a, b])
    expect(area(skins.filter((s) => s.paint === 'wall' && s.ring.every((p) => p[1] === 1)).map((s) => s.ring))).toBeCloseTo(1)
    expect(area(skins.filter((s) => s.paint === 'floor' && s.ring.every((p) => p[1] === 1)).map((s) => s.ring))).toBeCloseTo(15)
  })
})
