/** The galaxy we are in: where its middle is as seen from here, how it lies, and a likeness of its stars. The frame is that of planets.ts. */
import type { V3 } from './planets'
import { dice } from '../base/rough'

const RAD = Math.PI / 180
/** Kilometers in a light year. */
export const LIGHT_YEAR = 9.4607304725808e12
/** How far the middle is, as measured by the stars that go around it, in light years. */
export const MIDDLE = 26_670
const way = (lon: number, lat: number): V3 => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.sin(lat * RAD), -Math.cos(lat * RAD) * Math.sin(lon * RAD)]
/** From here to the middle, and what is up from the disc: by longitude and latitude along the earth's orbit. */
export const TO_MIDDLE = way(266.84, -5.61)
export const POLE = (() => {
  const p = way(180.02, 29.81)
  const k = p[0] * TO_MIDDLE[0] + p[1] * TO_MIDDLE[1] + p[2] * TO_MIDDLE[2]
  const q = p.map((v, i) => v - k * TO_MIDDLE[i])
  const l = Math.hypot(...q)
  return q.map((v) => v / l) as V3
})()
/** Kilometers from the sun. */
export const HEART: V3 = TO_MIDDLE.map((v) => v * MIDDLE * LIGHT_YEAR) as V3

/** The way that is right of the way from the middle to us, in the plane of the disc. */
const ACROSS: V3 = (() => { const [a, b] = [TO_MIDDLE.map((v) => -v), POLE]; return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] })()
/** From light years about the middle of the galaxy, as in specks(), to kilometers from the sun. */
export const kmOf = ([x, y, z]: V3): V3 => [0, 1, 2].map((i) => HEART[i] + (ACROSS[i] * z + POLE[i] * y - TO_MIDDLE[i] * x) * LIGHT_YEAR) as V3
/** And back. way: a direction, and not a spot. */
export function yearsOf(at: V3, way = false): V3 {
  const r = at.map((v, i) => (way ? v : (v - HEART[i]) / LIGHT_YEAR))
  const on = (a: V3) => r[0] * a[0] + r[1] * a[1] + r[2] * a[2]
  return [-on(TO_MIDDLE), on(POLE), on(ACROSS)]
}

/** kind 0: old and yellow, 1: young and blue, 2: a pink cloud where stars are born. */
export type Speck = { at: V3; kind: 0 | 1 | 2; big: number }
/** Light years from the middle; x points to where we are and y is up. Two great arms from the ends of a bar, and two lesser ones between them. */
export function specks(n: number, seed = 9): Speck[] {
  const roll = dice(seed)
  const bell = () => (roll() + roll() + roll() + roll() - 2) / 2
  const out: Speck[] = []
  const BAR = 27 * RAD // how far the bar points past us
  while (out.length < n) {
    const what = roll()
    if (what < 0.24) {
      // the bulge, and the bar through it
      const r = 6500 * roll() ** 1.7
      const [a, b] = [bell() * 1.3 * 2600 + (roll() < 0.55 ? (roll() * 2 - 1) * 13_000 * 0.8 : 0), bell() * 2600]
      if (Math.hypot(a, b) > 14_000) continue
      out.push({ at: [a * Math.cos(BAR) - b * Math.sin(BAR), bell() * Math.max(500, 3600 - r * 0.4), a * Math.sin(BAR) + b * Math.cos(BAR)], kind: 0, big: roll() })
    } else if (what < 0.82) {
      const arm = Math.floor(roll() * 6) % 4 // the first two get more of them
      const r = 9500 + 41_000 * roll() ** 1.25
      const g = BAR + (arm % 2) * Math.PI + (arm > 1 ? Math.PI / 2 : 0) + Math.log(r / 9500) / Math.tan(12.8 * RAD)
      const off = bell() * (1500 + r * 0.05)
      const s = roll()
      out.push({ at: [Math.cos(g) * (r + off), bell() * 420, Math.sin(g) * (r + off)], kind: Math.abs(off) < 900 && s < 0.1 ? 2 : s < 0.66 ? 1 : 0, big: roll() })
    } else {
      const [r, g] = [52_000 * Math.sqrt(roll()), roll() * Math.PI * 2]
      out.push({ at: [Math.cos(g) * r, bell() * 900, Math.sin(g) * r], kind: 0, big: roll() * 0.6 })
    }
  }
  return out
}
