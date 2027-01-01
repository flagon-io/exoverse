import { describe, expect, it } from 'vitest'
import type { Point } from './plan'
import { climbOf, climbs, rest } from './stairs'

const line: Point[] = [[0, 0], [0, 200]]
const hill = (k: number) => (_x: number, z: number) => z * k
const town = { town: true }
const at = (all: ReturnType<typeof climbs>, z: number) => {
  for (const s of all) for (const f of s.flights) {
    const [a, b] = [f.from[1], f.to[1]]
    if (z >= Math.min(a, b) - 1e-6 && z <= Math.max(a, b) + 1e-6) return f.low + ((f.high - f.low) * (z - a)) / (b - a)
  }
  return null
}

describe('what a walkway is', () => {
  it('goes by how steep it is, and by where', () => {
    expect([0.05, 0.15, 0.25, -0.3, 1.5].map((s) => climbOf(s, town))).toEqual(['slope', 'ramp', 'stairs', 'stairs', 'slope'])
    expect([0.05, 0.15, 0.25, 0.4].map((s) => climbOf(s, { town: false }))).toEqual(['slope', 'slope', 'slope', 'logs'])
  })
  it('listens to the map first', () => {
    expect(climbOf(0.02, { town: false, steps: true })).toBe('stairs')
    expect(climbOf(0.3, { town: true, rolls: true })).toBe('slope')
  })
  it('asks for more where the heights are from space', () => {
    expect(climbOf(0.23, { town: true, guess: true })).toBe('ramp')
    expect(climbs(hill(0.35), [[0, 0], [0, 25]], 3, { town: true, guess: true })).toEqual([])
    expect(climbs(hill(0.35), [[0, 0], [0, 25]], 3, town)).toHaveLength(1)
  })
  it('takes neither a short bump nor the edge of a terrace for stairs', () => {
    expect(climbs((_, z) => (z > 100 ? Math.min(1.5, (z - 100) * 0.3) : 0), line, 3, town)).toEqual([])
    expect(climbs((_, z) => (z > 104 ? 30 : z > 96 ? (z - 96) * 3.75 : 0), line, 3, town).filter((s) => s.climb === 'stairs' && s.to - s.from > 40)).toEqual([])
  })
})
describe('a flight of stairs', () => {
  const all = climbs(hill(0.3), line, 3, town)
  const flights = all.flatMap((s) => s.flights)
  it('goes from one end of the hill to the other without a gap or a lip', () => {
    expect(all).toHaveLength(1)
    expect(at(all, 0)).toBeCloseTo(0)
    expect(at(all, 200)).toBeCloseTo(60)
    flights.slice(1).forEach((f, i) => { expect(f.from).toEqual(flights[i].to); expect(f.low).toBeCloseTo(flights[i].high) })
  })
  it('has steps one can climb, and level landings in between', () => {
    for (const f of flights) {
      if (!f.steps) { expect(f.high).toBe(f.low); continue }
      expect((f.high - f.low) / f.steps).toBeGreaterThan(0.45)
      expect((f.high - f.low) / f.steps).toBeLessThan(0.62)
      expect(f.steps).toBeLessThan(17)
    }
    expect(flights.filter((f) => !f.steps).length).toBeGreaterThan(5)
  })
  it('lies on the ground and never in it, also on the way down and across a slope', () => {
    for (const high of [hill(0.3), hill(-0.3), (x: number, z: number) => z * 0.3 + x * 0.2, (_: number, z: number) => 30 * Math.sin(z / 70)]) {
      const s = climbs(high, line, 3, town)
      expect(s.length).toBeGreaterThan(0)
      for (let z = 8; z < 192; z += 1) { const y = at(s, z); if (y !== null) { expect(y).toBeGreaterThan(high(0, z) - 0.5); expect(y).toBeLessThan(high(0, z) + 2.6) } }
    }
  })
  it('turns where the way does', () => {
    const s = climbs((x, z) => (x + z) * 0.3, [[0, 0], [0, 50], [50, 50]], 3, town)
    expect(s[0].flights.some((f) => f.to[0] === 0 && Math.abs(f.to[1] - 50) < 1e-6)).toBe(true)
    expect(s[0].turns).toHaveLength(1)
    const [before, after] = [s[0].flights.find((f) => f.to[0] === 0 && Math.abs(f.to[1] - 50) < 1e-6)!, s[0].flights.find((f) => f.from[0] === 0 && Math.abs(f.from[1] - 50) < 1e-6)!]
    expect([before.steps, after.steps]).toEqual([0, 0])
    expect(before.high).toBeCloseTo(after.low)
  })
  it('has as many steps as the map has counted', () => {
    const s = climbs(hill(0.3), line, 3, { town: true, steps: true, tread: 200 / 100 })
    expect(s[0].flights.reduce((n, f) => n + f.steps, 0)).toBeGreaterThan(90)
    expect(s[0].flights.reduce((n, f) => n + f.steps, 0)).toBeLessThan(110)
  })
  it('leaves the rest of the way as it is, and a sidewalk altogether', () => {
    const high = (_: number, z: number) => Math.max(0, Math.min(18, (z - 60) * 0.3))
    const s = climbs(high, line, 3, town).filter((o) => o.climb === 'stairs')
    expect(s).toHaveLength(1)
    const left = rest(line, s)
    expect(left).toHaveLength(2)
    expect(left[0][0]).toEqual([0, 0])
    expect(left[1].at(-1)).toEqual([0, 200])
    expect(left[0].at(-1)).toEqual(s[0].flights[0].from)
    expect(climbs(high, line, 3, { town: true, beside: () => true })).toEqual([])
  })
})
