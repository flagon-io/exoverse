import { expect, it } from 'vitest'
import { bounce, fly, loftOf, off, powerOf, WIND, yards } from './golf'
import type { V3 } from '../space/planets'

/** How far a full swing goes over level ground until it lies still. */
function far(pull: number, air: number, power = 1) {
  let [p, v]: [V3, V3 | null] = [[0, 0, 0], off(0, 0, power)]
  for (let n = 0; v && n < 60_000; n++) {
    v = fly(v, pull, air, 1 / 60)
    p = p.map((c, i) => c + v![i] / 60) as V3
    if (p[1] <= 0) { p[1] = 0; v = bounce(v) }
  }
  return Math.hypot(p[0], p[2])
}
it('goes farther where less pulls at it, and less far where there is more air', () => {
  const [earth, moon, mars, titan] = [far(32, 1), far(32 * 0.165, 0), far(32 * 0.38, 0.013), far(32 * 0.14, 4.4)]
  expect(earth).toBeGreaterThan(240)
  expect(earth).toBeLessThan(600)
  expect(moon).toBeGreaterThan(earth * 5)
  expect(mars).toBeGreaterThan(earth * 1.8)
  expect(titan).toBeLessThan(moon / 3)
})
it('makes forty yards on the moon easy, and a tap a tap', () => {
  expect(far(32 * 0.165, 0, 0.35)).toBeGreaterThan(120)
  expect(far(32, 1, 0)).toBeLessThan(60)
})
it('grows with how long one holds it, and shrinks again', () => {
  expect([0, WIND / 2, WIND, WIND * 1.5, WIND * 2].map((t) => +powerOf(t).toFixed(2))).toEqual([0, 0.5, 1, 0.5, 0])
})
it('never goes into the ground, or straight up', () => {
  expect(loftOf(-1.5)).toBeGreaterThan(0.1)
  expect(loftOf(1.5)).toBeLessThan(1.25)
})
it('tells how far in yards, and then in miles', () => {
  expect([yards(3), yards(120), yards(6000), yards(5280 * 1.5)]).toEqual(['1 yard', '40 yards', '1.1 miles', '1.5 miles'])
})
