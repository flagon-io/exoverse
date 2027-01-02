import { expect, it } from 'vitest'
import { come, LANDS, OPENS, passed, SETS_OFF, sways, SWAPS } from './cabin'

it('sets off after its doors, never runs backward, and stands still once it is there', () => {
  expect(come(SETS_OFF)).toBe(0)
  let far = 0
  for (let t = 0; t < OPENS; t += 1 / 60) { expect(come(t)).toBeGreaterThanOrEqual(far - 1e-9); far = come(t) }
  expect(come(OPENS)).toBeCloseTo(come(LANDS), 6)
  expect(passed(LANDS)).toBeGreaterThan(6)
  expect(SWAPS).toBeGreaterThan(SETS_OFF)
  expect(SWAPS).toBeLessThan(LANDS)
})
it('can be felt, but never throws anybody about', () => {
  const most = { y: 0, roll: 0, pitch: 0 }
  for (let t = 0; t < OPENS; t += 1 / 120) for (const down of [true, false]) { const s = sways(t, down); for (const k of ['y', 'roll', 'pitch'] as const) most[k] = Math.max(most[k], Math.abs(s[k])) }
  expect(most.y).toBeGreaterThan(0.1)
  expect(most.y).toBeLessThan(0.3)
  expect(most.roll).toBeLessThan(0.02)
  expect(most.pitch).toBeLessThan(0.02)
  for (const n of Object.values(sways(0.2, true))) expect(n).toBeCloseTo(0, 9)
  // no jump in the picture where it starts, lands, or comes by a joint
  let last = sways(0, true)
  for (let t = 0; t < OPENS; t += 1 / 120) { const s = sways(t, true); expect(Math.abs(s.y - last.y)).toBeLessThan(0.07); last = s }
})
