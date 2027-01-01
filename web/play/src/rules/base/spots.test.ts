import { expect, it } from 'vitest'
import { boxOf } from './spots'

it('fits an outline into a box that nothing in it falls out of', () => {
  const [x0, z0, x1, z1] = boxOf([[3, -2], [9, 4], [-1, 7]])
  expect(x0).toBeLessThan(-1)
  expect(z0).toBeLessThan(-2)
  expect(x1).toBeGreaterThan(9)
  expect(z1).toBeGreaterThan(7)
  expect(x1 - x0).toBeCloseTo(10.02)
  // around nothing there is no box that anything could be in
  expect(boxOf([])[0]).toBeGreaterThan(boxOf([])[2])
})
