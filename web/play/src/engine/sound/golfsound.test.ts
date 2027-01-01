import { expect, test } from 'vitest'
import { dice } from '@/rules/base/rough'
import { GAP, heard, knock, LASTS, MOST, type Knock } from './golfsound'

const RATE = 48000
const ALL: Knock[] = ['club', 'land', 'wall']
const peak = (s: Float32Array) => s.reduce((most, v) => Math.max(most, Math.abs(v)), 0)
const energy = (s: Float32Array) => s.reduce((sum, v) => sum + v * v, 0)
/** Seconds until all but one part in a hundred of it is over. */
function length(s: Float32Array) {
  const all = energy(s)
  let sum = 0
  return s.findIndex((v) => (sum += v * v) > all * 0.99) / RATE
}
/** The share of a sound that lies above so many hertz. */
function above(s: Float32Array, hz: number) {
  const k = 1 - Math.exp((-2 * Math.PI * hz) / RATE)
  let [low, high] = [0, 0]
  for (const v of s) { low += (v - low) * k; high += (v - low) ** 2 }
  return high / energy(s)
}

test('each is short, ends in silence, and is never loud', () => {
  for (const what of ALL) for (const force of [0, 0.5, 1]) {
    const s = knock(what, RATE, force, dice(2))
    expect(s.length / RATE).toBeCloseTo(LASTS[what], 2)
    expect(length(s), what).toBeLessThan(0.1)
    expect(Math.abs(s[0])).toBeLessThan(0.01)
    expect(Math.abs(s[s.length - 1])).toBeLessThan(0.001)
    expect(peak(s), what).toBeGreaterThan(0.02)
    expect(peak(s), what).toBeLessThan(0.5)
  }
})
test('a club clicks, the ground thuds, and nothing hisses', () => {
  const [club, land, wall] = ALL.map((what) => knock(what, RATE, 0.7, dice(3)))
  expect(length(club)).toBeLessThan(0.03)
  expect(above(club, 1000)).toBeGreaterThan(above(land, 1000) * 5)
  expect(above(land, 1000)).toBeLessThan(0.05)
  for (const s of [club, land, wall]) expect(above(s, 6000)).toBeLessThan(0.2)
  expect(peak(land)).toBeLessThan(peak(club))
})
test('a ball that is stuck somewhere is heard a few times, and then never again', () => {
  const of = { last: -9, many: 0 }
  const at: number[] = []
  // fifty touches a second, for a minute: that was the noise
  for (let t = 0; t < 60; t += 0.02) if (heard(of, t, 30)) at.push(t)
  expect(at.length).toBe(MOST)
  at.slice(1).forEach((t, i) => expect(t - at[i]).toBeGreaterThanOrEqual(GAP))
  expect(heard({ last: -9, many: 0 }, 1, 2)).toBe(false)
})
