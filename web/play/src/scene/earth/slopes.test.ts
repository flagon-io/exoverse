import { expect, it } from 'vitest'
import { ACROSS, landAt, layLand, steepness, tickLand } from './land'
import { CELL, steepsIn } from '@/rules/earth/grading'

it('has the same slopes after the land has moved along as if it had been laid there at once', () => {
  const hill = (x: number, z: number) => Math.sin(x / 90) * 30 + Math.cos(z / 70 + x / 300) * 22
  const from = -CELL * (ACROSS / 2)
  layLand(from, from, hill)
  for (const [x, z] of [[8, 0], [8, -12], [-20, 5]]) layLand(from + x * CELL, from + z * CELL, hill, true)
  for (let n = 0; n < 2000; n++) tickLand(0.016)
  const [x0, z0] = [from - 20 * CELL, from + 5 * CELL]
  expect(landAt(x0 + 40 * CELL, z0 + 9 * CELL)).toBeCloseTo(hill(x0 + 40 * CELL, z0 + 9 * CELL), 3)
  const high = Float32Array.from({ length: ACROSS * ACROSS }, (_, k) => hill(x0 + (k % ACROSS) * CELL, z0 + Math.floor(k / ACROSS) * CELL))
  const want = new Uint8Array(ACROSS * ACROSS)
  steepsIn(want, high, ACROSS, ACROSS, [0, 0, ACROSS - 1, ACROSS - 1], 2)
  expect(steepness().reduce((n, v, k) => n + +(Math.abs(v - want[k]) > 1), 0)).toBe(0)
})
