/** What time it is in the game: the real one, or an hour of today that someone would rather have. */
import { daysAt, heightOf } from '../space/planets'

export const HOURS = ['real', 'dawn', 'day', 'dusk', 'night'] as const
export type Hours = (typeof HOURS)[number]
const DAY = 86_400_000
const STEP = DAY / 288
/** The moment to show at a place: now, or the closest one from noon to noon when the sun stands the way that was asked for. */
export function moment(hours: Hours, now: number, lat: number, lon: number): number {
  if (hours === 'real') return now
  // it is asked in every picture, and is the same for a whole day and some thousand feet around
  ;[lat, lon] = [lat, lon].map((v) => Math.round(v * 100) / 100)
  const name = `${hours} ${Math.floor(now / DAY + lon / 360)} ${lat} ${lon}`
  if (last?.name !== name) last = { name, ms: sought(hours, now, lat, lon) }
  return last.ms
}
let last: { name: string; ms: number } | null = null
function sought(hours: Exclude<Hours, 'real'>, now: number, lat: number, lon: number): number {
  const high = (ms: number) => heightOf('sun', daysAt(ms), lat, lon)
  // from one midnight there to the next, by the sun
  const from = Math.floor(now / DAY + lon / 360) * DAY - (lon / 360) * DAY
  const all = Array.from({ length: 289 }, (_, i) => ({ ms: from + i * STEP, up: high(from + i * STEP) }))
  const [top, foot] = [all.reduce((a, b) => (b.up > a.up ? b : a)), all.reduce((a, b) => (b.up < a.up ? b : a))]
  if (hours === 'night') return foot.ms
  // in the middle of the afternoon, when the light comes from the side
  if (hours === 'day') return top.ms + DAY / 14
  // where the sun never crosses the horizon today, as close to it as it gets
  const want = Math.min(top.up, Math.max(foot.up, hours === 'dawn' ? 3 : 2.5))
  const half = all.filter((a) => (hours === 'dawn' ? a.ms <= top.ms : a.ms >= top.ms))
  return half.reduce((a, b) => (Math.abs(b.up - want) < Math.abs(a.up - want) ? b : a)).ms
}
/** The hour by the sun there, from 0 to 24. */
export const sunHour = (ms: number, lon: number) => ((((ms / 3_600_000 + lon / 15) % 24) + 24) % 24)
const ease = (v: number, a: number, b: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k) }
/** How many of the windows of a town are lit, by how high the sun is and the hour. */
export function windowsLit(up: number, hour: number) {
  const dark = 1 - ease(up, -7, 3)
  // most people go to bed some time after ten, and some of them are up before the sun
  const late = hour > 12 ? 1 - ease(hour, 21.8, 24.5) * 0.85 : hour < 3 ? 0.15 - ease(hour, 0, 2.5) * 0.09 : 0.06 + ease(hour, 4.8, 6.8) * 0.4
  return dark * late * 0.62
}
