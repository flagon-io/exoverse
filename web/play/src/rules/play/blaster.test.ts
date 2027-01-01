import { expect, it } from 'vitest'
import { cold, cool, GUN, pull, spread, toBall, toBox, toPost } from './blaster'

it('fires at its own pace, gets too hot, and works again after a while', () => {
  const g = cold()
  let [shots, seconds] = [0, 0]
  for (; !g.shut && seconds < 20; seconds += 0.01) { if (pull(g)) shots++; cool(g, 0.01) }
  expect(shots).toBeGreaterThan(5)
  expect(shots).toBeLessThan(12)
  expect(pull(g)).toBe(null)
  for (let t = 0; t < GUN.shut + 0.1; t += 0.01) cool(g, 0.01)
  expect(g).toEqual(cold())
  expect(pull(g)).toBe('bolt')
})
it('never gets too hot for somebody who takes their time', () => {
  const g = cold()
  for (let i = 0; i < 60; i++) { expect(pull(g)).toBe('bolt'); for (let t = 0; t < 0.6; t += 0.02) cool(g, 0.02) }
})
it('is steadier cold, standing and aimed', () => {
  const [a, b] = [cold(), { ...cold(), heat: 0.9 }]
  expect(spread(b, 0, 0)).toBeGreaterThan(spread(a, 0, 0))
  expect(spread(a, 14, 0)).toBeGreaterThan(spread(a, 0, 0))
  expect(spread(b, 14, 1)).toBeLessThan(spread(b, 14, 0) / 2)
})
it('says how far it is to what a bolt meets first', () => {
  expect(toBox([0, 5, 0], [0, 0, -1], [-1, 0, -12], [1, 8, -10], 50)).toBeCloseTo(10)
  expect(toBox([0, 9, 0], [0, 0, -1], [-1, 0, -12], [1, 8, -10], 50)).toBe(null)
  expect(toBox([0, 5, 0], [0, 0, -1], [-1, 0, -12], [1, 8, -10], 9)).toBe(null)
  expect(toBox([0, 5, 0], [0, 0, 1], [-1, 0, -12], [1, 8, -10], 50)).toBe(null)
  expect(toBall([0, 0, 0], [0, 0, -1], [0, 0.5, -10], 1, 50)).toBeCloseTo(10 - Math.sqrt(0.75))
  expect(toBall([0, 0, 0], [0, 0, -1], [0, 1.5, -10], 1, 50)).toBe(null)
  expect(toBall([0, 0, 0], [0, 0, 1], [0, 0, -10], 1, 50)).toBe(null)
  expect(toPost([0, 2, 0], [0, 0, -1], 0, -10, 1, 0, 3, 50)).toBeCloseTo(9)
  expect(toPost([0, 5, 0], [0, 0, -1], 0, -10, 1, 0, 3, 50)).toBe(null)
  const down = Math.SQRT1_2
  expect(toPost([0, 10, 0], [0, -down, -down], 0, -8, 1.2, 0, 3, 50)).toBeCloseTo(7 / down)
})
