import { expect, it } from 'vitest'
import { inside } from './house'
import type { Point } from './plan'
import { around, shell } from './shell'

it('goes around all of it, and leaves out what lies within', () => {
  const box: Point[] = [[0, 0], [4, 0], [4, 2], [0, 2]]
  const line = around([...box, [1, 1], [2, 0], [3, 1.5]])!
  expect(line).toHaveLength(4)
  for (const p of box) expect(line).toContainEqual(p)
  expect(around([[0, 0], [1, 1], [2, 2]])).toBe(null)
})
it('makes a few corners out of many, and stays about as large', () => {
  const round = Array.from({ length: 200 }, (_, i): Point => [Math.cos(i * 0.0314159) * 6, Math.sin(i * 0.0314159) * 8])
  const line = around(round)!
  expect(line.length).toBeLessThan(60)
  for (const [x, z] of round) expect(inside(line, x * 0.97, z * 0.97)).toBe(true)
})
it('knows how high something begins and ends', () => {
  expect(shell([0, 1, 0, 4, 3, 0, 0, 2, 4])).toMatchObject({ low: 1, high: 3 })
})
