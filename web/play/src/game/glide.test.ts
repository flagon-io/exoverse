import { expect, test } from 'vitest'
import { along, glide, heardAnew } from './glide'

/** Somebody who walks 6 feet a second and says so now and then, drawn sixty times a second. */
function walk(gaps: number[], turnAt = Infinity) {
  let [now, next, heard, n] = [0, 0, 0, 0]
  let to: [number, number, number, number] = [0, 0, 0, 0]
  let at = to
  const g = glide(at)
  const speeds: number[] = []
  const xs: number[] = []
  while (n < gaps.length) {
    if (now >= next) {
      heardAnew(g, at, now - heard)
      heard = now
      to = [Math.min(turnAt, now * 6), 0, 0, 0]
      next += gaps[n++]
    }
    const s = along(g, to, 1 / 60)
    at = s.at
    if (now > 1) speeds.push(s.speed), xs.push(at[0])
    now += 1 / 60
  }
  return { speeds, xs, to, at, g }
}
test('somebody who walks evenly is seen to walk evenly, though their words come in fits', () => {
  const { speeds, xs } = walk(Array.from({ length: 60 }, (_, i) => 0.1 + ((i * 7) % 5 - 2) * 0.01))
  const steps = xs.slice(1).map((x, i) => (x - xs[i]) * 60)
  expect(Math.min(...steps)).toBeGreaterThan(3)
  expect(Math.max(...steps)).toBeLessThan(9)
  expect(speeds.reduce((a, b) => a + b) / speeds.length).toBeCloseTo(6, 0)
})
test('nobody runs past where they stopped, and they come to stand right there', () => {
  const { xs, g, to } = walk(Array.from({ length: 40 }, () => 0.1), 12)
  expect(Math.max(...xs)).toBeLessThanOrEqual(12)
  expect(along(g, to, 1)).toEqual({ at: to, speed: expect.any(Number) })
  expect(along(g, to, 1).speed).toBe(0)
})
test('somebody who comes out of a door is there at once, and turns the short way around', () => {
  const g = glide([0, 0, 0, 3])
  heardAnew(g, [0, 0, 0, 3], 0.1)
  expect(along(g, [900, 0, 0, 0], 0.01).at[0]).toBe(900)
  heardAnew(g, [0, 0, 0, 3], 0.1)
  expect(along(g, [0, 0, 0, -3], 0.05).at[3]).toBeGreaterThan(3)
})
