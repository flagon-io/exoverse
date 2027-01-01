/** How far a ball goes: what a swing gives it, what the air takes from it, and what one says about it afterwards. In feet and seconds. */
import type { V3 } from '../space/planets'

/** Seconds from nothing to all of a swing. Whoever holds on for longer loses it again, and so on. */
export const WIND = 1.15
export const powerOf = (held: number) => { const t = (held / WIND) % 2; return t > 1 ? 2 - t : t }
/** How fast the ball is off the club: even a tap moves it. */
export const speedOf = (power: number) => 22 + 108 * Math.max(0, Math.min(1, power)) ** 1.25
/** How steep it leaves, for whoever looks up or down: straight ahead it does what an iron is made for. */
export const loftOf = (pitch: number) => Math.max(0.14, Math.min(1.2, pitch + 0.42))
export const off = (yaw: number, pitch: number, power: number): V3 => {
  const [v, a] = [speedOf(power), loftOf(pitch)]
  return [-Math.sin(yaw) * Math.cos(a) * v, Math.sin(a) * v, -Math.cos(yaw) * Math.cos(a) * v]
}
/** What air as thick as at home takes from a ball, for each foot it goes. */
const DRAG = 0.0014
/** One moment in the air. air: how thick it is, where 1 is at home. */
export function fly([x, y, z]: V3, pull: number, air: number, seconds: number): V3 {
  const k = 1 / (1 + DRAG * air * Math.hypot(x, y, z) * seconds)
  return [x * k, (y - pull * seconds) * k, z * k]
}
/** And one bounce. Null once it is not worth another one. */
export function bounce([x, y, z]: V3): V3 | null {
  const v: V3 = [x * 0.62, Math.abs(y) * 0.4, z * 0.62]
  return Math.hypot(...v) < 3.5 ? null : v
}
/** How thick the air is on what one can stand on. Whatever is not in here has the same as at home if it has a sky, and none if it has not. */
const AIR: Record<string, number> = { earth: 1, venus: 54, mars: 0.013, titan: 4.4, pluto: 0, sun: 0 }
export const airOn = (id: string, sky: boolean) => AIR[id] ?? (sky ? 1 : 0)
export const yards = (feet: number) => { const n = Math.round(feet / 3); return n >= 1760 ? `${(n / 1760).toFixed(1)} miles` : n === 1 ? '1 yard' : `${n.toLocaleString('en-US')} yards` }
