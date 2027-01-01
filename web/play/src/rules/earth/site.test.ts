import { describe, expect, it } from 'vitest'
import { turned } from '../home/house'
import type { Point } from '../home/plan'
import { roomFor, siteOf } from './site'

/** A box of 60 by 30 around a spot, turned. */
const box = (turn: number, [x, z]: Point = [0, 0]): Point[] => ([[-30, -15], [30, -15], [30, 15], [-30, 15]] as Point[]).map((p) => turned(x, z, turn, p))

describe('where a model goes', () => {
  it('lies as the building does, with its front to the street', () => {
    for (const turn of [0, 25, 70, 140, 200, 305]) for (const side of [[0, 60], [60, 0], [0, -60], [-60, 0]] as Point[]) {
      const at: Point = [400, -250]
      const street = turned(...at, turn, side)
      const s = siteOf(box(turn, at), 40, street)
      expect(s.mid[0]).toBeCloseTo(at[0], 5)
      expect(s.mid[1]).toBeCloseTo(at[1], 5)
      const front = turned(...at, s.turn, [0, 60])
      expect(Math.hypot(front[0] - street[0], front[1] - street[1])).toBeLessThan(0.5)
      expect([s.wide, s.deep].map(Math.round)).toEqual(side[0] ? [30, 60] : [60, 30])
    }
  })
  it('faces some way where no street is known', () => {
    const s = siteOf(box(20), 12)
    expect([s.wide, s.deep, s.high].map(Math.round)).toEqual([60, 30, 12])
  })
  it('covers all of its middle, and keeps within reach', () => {
    for (const [w, d] of [[50, 50], [200, 60], [60, 400]]) {
      const all = roomFor(w, d)
      for (let x = -w / 2; x <= w / 2; x += 5) expect(all.some(([a, b, r]) => Math.hypot(x - a, b) < r)).toBe(true)
      for (let z = -d / 2; z <= d / 2; z += 5) expect(all.some(([a, b, r]) => Math.hypot(a, z - b) < r)).toBe(true)
      expect(Math.max(...all.map(([a, b, r]) => Math.hypot(a, b) + r))).toBeLessThan(Math.max(w, d) / 2 + Math.min(w, d) * 0.1 + 14)
    }
  })
})
