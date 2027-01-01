import { describe, expect, it } from 'vitest'
import { fenced, standing, without } from './barriers'
import { along } from '../home/house'
import type { Point } from '../home/plan'
import type { Building, Road } from './tile'
import type { Barrier } from './what'

const wall = (line: Point[], more: Partial<Barrier> = {}): Barrier => ({ kind: 'wall', of: 'stone', high: 6, wide: 1, line, ...more })
const street = (line: Point[], width = 24): Road => ({ line, width, kind: 'street' })
const house = (x: number, z: number): Building => ({ id: 1, kind: 'house', outline: [[x, z], [x + 40, z], [x + 40, z + 30], [x, z + 30]] })
const map = (barriers: Barrier[], more = {}) => ({ barriers, buildings: [], gates: [], ...more })
const long = (s: ReturnType<typeof standing>) => s.panels.reduce((n, { a, b }) => n + Math.hypot(b[0] - a[0], b[1] - a[1]), 0)
const size = (q: Point[]) => Math.abs(q.reduce((s, [x, z], i) => s + x * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * z, 0)) / 2

describe('what stands along a line of the map', () => {
  it('stands all along it where nothing is in its way, in pieces that follow the land', () => {
    const s = standing(map([wall([[0, 0], [200, 0]])]), [])
    expect(long(s)).toBeCloseTo(200)
    expect(Math.max(...s.panels.map(({ a, b }) => b[0] - a[0]))).toBeLessThan(13)
  })
  it('leaves a street and a path open, and stands beside both', () => {
    const s = standing(map([wall([[0, 0], [200, 0]])]), [street([[60, -50], [60, 50]]), { line: [[150, -50], [150, 50]], width: 6, kind: 'walk' }])
    for (const { a, b } of s.panels) for (const [x] of [a, b]) expect(Math.abs(x - 60) >= 12 && Math.abs(x - 150) >= 3).toBe(true)
    expect(long(s)).toBeGreaterThan(155)
  })
  it('moves aside where our street is wider than the real one', () => {
    const s = standing(map([wall([[0, 9], [200, 9]])]), [street([[-50, 0], [250, 0]])])
    expect(long(s)).toBeGreaterThan(190)
    for (const { a } of s.panels) expect(a[1]).toBeGreaterThan(12)
  })
  it('never goes through a house, and has a gap at its gate', () => {
    const s = standing(map([wall([[0, 10], [200, 10]])], { buildings: [house(50, 0)], gates: [{ at: [150, 10], wide: true }] }), [])
    for (const { a, b } of s.panels) { const x = (a[0] + b[0]) / 2; expect((x < 51 || x > 89) && Math.abs(x - 150) > 5).toBe(true) }
    expect(s.doorways).toHaveLength(1)
  })
  it('leaves the retaining walls of a street to the street, if the land is measured', () => {
    const it_ = map([wall([[0, 18], [200, 18]], { kind: 'retaining' })])
    const roads = [street([[-50, 0], [250, 0]])]
    expect(standing(it_, roads, undefined, true).panels).toHaveLength(0)
    expect(standing(it_, roads).panels.length).toBeGreaterThan(5)
  })
  it('opens a thick wall for a street, and loses nothing else of it', () => {
    const s = standing(map([{ kind: 'city_wall', of: 'stone', high: 20, wide: 10, outline: along([0, 0], [300, 0], 5) }]), [street([[100, -80], [100, 80]])])
    expect(s.slabs.reduce((n, q) => n + size(q.outline), 0)).toBeCloseTo((300 - 26) * 10, 0)
  })
  it('stands under the path along its top', () => {
    const s = standing(map([wall([[0, 0], [200, 0]], { kind: 'city_wall', wide: 8, high: 20 })]), [{ line: [[0, 1], [50, -1], [200, 1]], width: 6, kind: 'walk' }, street([[100, -50], [100, 50]])])
    expect(long(s)).toBeGreaterThan(160)
    expect(long(s)).toBeLessThan(177)
    expect(s.panels.filter((p) => p.ends?.[0])).toHaveLength(2)
  })
  it('is one wall where the map draws it in pieces', () => {
    const s = standing(map([wall([[0, 0], [60, 0]]), wall([[60, 0], [120, 0]])]), [])
    expect(s.panels.reduce((n, p) => n + +!!p.ends?.[0] + +!!p.ends?.[1], 0)).toBe(2)
  })
  it('takes one shape out of another', () => {
    const left = without([[0, 0], [10, 0], [10, 10], [0, 10]], [[4, -5], [6, -5], [6, 15], [4, 15]])
    expect(left.reduce((n, q) => n + size(q), 0)).toBeCloseTo(80)
    expect(without([[0, 0], [10, 0], [10, 10], [0, 10]], [[40, 0], [50, 0], [50, 10], [40, 10]])).toHaveLength(1)
  })
  it('knows where the map has fences of its own', () => {
    const by = fenced(map([wall([[0, 0], [200, 0]])]))
    expect([by(100, 40), by(100, 200)]).toEqual([true, false])
  })
})
