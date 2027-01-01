import { describe, expect, it } from 'vitest'
import { verdict, wander, worth } from './darts'

describe('darts', () => {
  it('counts the way a board does', () => {
    expect(worth([0, 0]).points).toBe(50)
    expect(worth([0, 0.1]).points).toBe(25)
    expect(worth([0, 0.3]).points).toBe(20)
    expect(worth([0, 0.6]).points).toBe(60)
    expect(worth([0, 0.97]).points).toBe(40)
    expect(worth([0.3, 0]).points).toBe(6)
    expect(worth([0, -0.3]).points).toBe(3)
    expect(worth([-0.3, 0]).points).toBe(11)
    expect(worth([1.1, 0]).points).toBe(0)
  })
  it('has a hand that never stands still, and gets worse', () => {
    const spread = (sway: number) => Math.max(...Array.from({ length: 400 }, (_, i) => Math.hypot(...wander(i / 10, 3, sway))))
    expect(spread(0)).toBeGreaterThan(0.3)
    expect(spread(0)).toBeLessThan(1.2)
    expect(spread(1)).toBeGreaterThan(spread(0))
  })
  it('has something to say about all of it', () => { for (const n of [0, 26, 60, 100, 180]) expect(verdict(n)).toBeTruthy() })
})
