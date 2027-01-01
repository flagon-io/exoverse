import { expect, test } from 'vitest'
import { dice } from '@/rules/base/rough'
import { rainfall } from './rain'

const RATE = 24000
/** How much of a sound lies above so many hertz, from 0 to 1. */
function above(sound: Float32Array, hz: number) {
  const k = 1 - Math.exp((-2 * Math.PI * hz) / RATE)
  let [low, all, high] = [0, 0, 0]
  for (const v of sound) { low += (v - low) * k; all += v * v; high += (v - low) ** 2 }
  return high / all
}
const strength = (s: Float32Array) => Math.sqrt(s.reduce((sum, v) => sum + v * v, 0) / s.length)

test('rain does not sizzle', () => {
  const roll = dice(3)
  const hiss = Float32Array.from({ length: RATE }, () => roll() * 2 - 1)
  const [open, roof] = [rainfall(RATE, false, 1, roll), rainfall(RATE, true, 1, roll)]
  expect(above(open, 3000)).toBeLessThan(above(hiss, 3000) * 0.45)
  expect(above(roof, 3000)).toBeLessThan(above(open, 3000) * 0.5)
})
test('it has drops in it, and no seam', () => {
  const s = rainfall(RATE, false, 1, dice(4))
  const loud = strength(s)
  // a peak far above the middle is a drop
  expect(s.reduce((most, v) => Math.max(most, Math.abs(v)), 0) / loud).toBeGreaterThan(4)
  expect(Math.abs(s[0] - s[s.length - 1])).toBeLessThan(loud * 2)
})
test('a drizzle is far softer than a downpour', () => {
  for (const roof of [false, true]) {
    const [little, much] = [0.15, 1].map((hard) => strength(rainfall(RATE, roof, hard, dice(5))))
    expect(little).toBeLessThan(much * 0.3)
  }
})
