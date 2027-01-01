import { expect, it } from 'vitest'
import { onTheWay, outOfTheSky, SKY, WAKE } from './called'

it('takes off and lands upright, and never goes back', () => {
  for (const [feet, all] of [[120, 8], [9000, 14], [4e7, 48]]) {
    expect(onTheWay(feet, WAKE, all)).toMatchObject({ along: 0, high: 0, there: false })
    expect(onTheWay(feet, all, all)).toMatchObject({ along: 1, high: 0, there: true, left: 0 })
    let last = 0
    for (let t = 0; t < all; t += 0.25) {
      const now = onTheWay(feet, t, all)
      expect(now.along).toBeGreaterThanOrEqual(last)
      last = now.along
    }
    // over the roofs until it is nearly there
    expect(onTheWay(feet, all - 3, all).high).toBeGreaterThan(40)
  }
})
it('comes out of the sky without a jump, and slower the closer it is', () => {
  expect(outOfTheSky(0)).toMatchObject({ high: 0, back: 0, power: 0 })
  expect(outOfTheSky(SKY).high).toBeGreaterThan(4000)
  let [last, pace] = [0, 0]
  for (let t = 0.1; t < SKY; t += 0.1) {
    const { high } = outOfTheSky(t)
    expect(high).toBeGreaterThanOrEqual(last)
    expect(high - last - pace).toBeLessThan(6)
    ;[pace, last] = [high - last, high]
  }
})
