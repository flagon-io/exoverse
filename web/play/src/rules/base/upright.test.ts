import { expect, test } from 'vitest'
import { upright } from './upright'

const across = (high: number, aspect: number) => (Math.atan(Math.tan((high * Math.PI) / 360) * aspect) * 360) / Math.PI
test('nothing changes on a screen that is wider than high', () => {
  for (const a of [1, 16 / 9, 21 / 9]) for (const v of [18, 58, 90]) expect(upright(v, a)).toBeCloseTo(v)
})
test('on a phone held upright one sees more than a tube', () => {
  expect(across(upright(58, 390 / 844), 390 / 844)).toBeGreaterThan(44)
  expect(upright(58, 390 / 844)).toBeLessThan(90)
  // and a sight still brings things closer
  expect(upright(18, 390 / 844)).toBeLessThan(30)
})
