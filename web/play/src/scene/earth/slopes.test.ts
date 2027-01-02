import { expect, it } from 'vitest'
import { ACROSS, landAt, landFrom, layLand, patchLand, steepness, tickLand } from './land'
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
it.each([true, false])('has the right slopes once the land has sunk or risen somewhere, also if it moved along on the way', (glide) => {
  const hill = (x: number, z: number) => Math.sin(x / 110) * 25 + Math.cos(z / 80) * 18
  const from = -CELL * (ACROSS / 2)
  layLand(from, from, hill)
  for (let n = 0; n < 900; n++) tickLand(0.016)
  const dug = (x: number, z: number) => hill(x, z) - (Math.abs(x) < 400 && Math.abs(z) < 300 ? 12 : 0)
  patchLand([-500, -400, 500, 400], dug)
  for (let n = 0; n < 20; n++) tickLand(0.016)
  patchLand([-900, -900, -600, -600], (x, z) => hill(x, z) + 5)
  for (let n = 0; n < 9; n++) tickLand(0.016)
  layLand(from + 7 * CELL, from - 3 * CELL, hill, true, glide)
  for (let n = 0; n < 900; n++) tickLand(0.016)
  const { x, y } = landFrom()
  const high = Float32Array.from({ length: ACROSS * ACROSS }, (_, k) => landAt(x + (k % ACROSS) * CELL, y + Math.floor(k / ACROSS) * CELL))
  const want = new Uint8Array(ACROSS * ACROSS)
  steepsIn(want, high, ACROSS, ACROSS, [0, 0, ACROSS - 1, ACROSS - 1], 2)
  // the last row and column are left out, as landAt never quite gets there
  expect(steepness().reduce((n, v, k) => n + +(k % ACROSS < ACROSS - 2 && k < ACROSS * (ACROSS - 2) && Math.abs(v - want[k]) > 1), 0)).toBe(0)
  expect(landAt(0, 0)).toBeCloseTo(dug(0, 0), 2)
})
