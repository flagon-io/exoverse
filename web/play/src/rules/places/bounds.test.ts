import { describe, expect, it } from 'vitest'
import { offEdge, within } from '../base/cells'
import type { Point } from '../home/plan'
import { hold, led, beyond, round } from './bounds'

/** Two squares with a lane between them: corners both ways. */
const SHAPE: Point[] = [[0, 0], [100, 0], [100, 40], [140, 40], [140, 0], [240, 0], [240, 100], [140, 100], [140, 60], [100, 60], [100, 100], [0, 100]]

describe('how far a place goes', () => {
  it('leaves whoever is inside where they are', () => {
    expect(hold(SHAPE, 50, 50, 1)).toEqual([50, 50])
    expect(hold(SHAPE, 120, 50, 1)).toEqual([120, 50])
  })
  it('brings everybody else in, from wherever they come', () => {
    for (const q of [SHAPE, [...SHAPE].reverse(), round(30, 40, 90)]) for (let x = -300; x <= 540; x += 7) for (let z = -300; z <= 400; z += 7) for (const wide of [0.9, 4]) {
      const p = hold(q, x, z, wide)
      expect(within(q, p)).toBe(true)
      expect(offEdge(q, p)).toBeGreaterThan(wide - 0.01)
    }
  })
  it('lets one walk along the edge', () => {
    const [x, z] = hold(SHAPE, 30, -2, 1)
    expect(x).toBeCloseTo(30)
    expect(z).toBeCloseTo(1, 1)
  })
  it('has nobody go back and forth at it', () => {
    const p = hold(SHAPE, 101, 39, 4)
    expect(Math.hypot(hold(SHAPE, ...p, 4)[0] - p[0], hold(SHAPE, ...p, 4)[1] - p[1])).toBeLessThan(0.05)
  })
  it('lets a ship out a little further, and no more', () => {
    expect(beyond(SHAPE, 50, 50)).toBe(0)
    expect(led(SHAPE, 50, -900, 1000, 0.1)).toEqual([50, -900])
    let p: Point = [50, -3000]
    for (let i = 0; i < 100; i++) p = led(SHAPE, ...p, 1000, 0.05)
    expect(beyond(SHAPE, ...p)).toBeLessThan(1001)
  })
})
