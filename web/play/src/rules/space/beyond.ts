/**
 * What there is past the last planet: stars that are really there, as far and as large as they were measured, worlds around some of them,
 * the next great galaxy, and a few places in universes that nobody has measured at all. The frame is that of planets.ts.
 */
import { LIGHT_YEAR } from './galaxy'
import type { Body, V3 } from './planets'
import type { SightId } from './sights'
import { isShut, type WorksId } from '../universes/works'

export type FarId = SightId | WorksId | 'proxima' | 'proximab' | 'alpha' | 'barnard' | 'thursday' | 'sirius' | 'vega' | 'trappist' | 'trappiste' | 'kepler' | 'keplertwin' | 'keplerb' | 'twindunes' | 'betelgeuse' | 'diner' | 'andromeda' | 'plaza' | 'exo' | 'candy' | 'draft'
const RAD = Math.PI / 180
const AU = 149_597_870.7
const SUN = 695_700
/** The way to something in the sky: hours of right ascension and degrees of declination, turned by the lean of the earth. */
export function toward(hours: number, up: number): V3 {
  const [a, d, t] = [hours * 15 * RAD, up * RAD, 23.4393 * RAD]
  const [x, y, z] = [Math.cos(d) * Math.cos(a), Math.sin(d), -Math.cos(d) * Math.sin(a)]
  return [x, y * Math.cos(t) + z * Math.sin(t), z * Math.cos(t) - y * Math.sin(t)]
}
const far = (hours: number, up: number, years: number) => toward(hours, up).map((v) => v * years * LIGHT_YEAR) as V3
/** How far the light went that anybody ever saw. The other universes are past that. */
export const EDGE = 4.65e10 * LIGHT_YEAR
/** Where to point a telescope for each of the places in sights.ts. */
export const AIMS: Record<SightId, [hours: number, up: number]> = {
  pillars: [18.3133, -13.83], cliffs: [10.62, -58.62], ringnebula: [18.8931, 33.0292], phantom: [1.6116, 15.7836], cartwheel: [0.628, -33.7161], quintet: [22.5992, 33.96],
}
const mist = (id: SightId, name: string, say: string, years: number, across: number): Body => ({ id, name, say, radius: (across / 2) * LIGHT_YEAR, tilt: 0, day: 24, mist: true, at: far(...AIMS[id], years) })
const outside = (hours: number, up: number) => far(hours, up, 1.4e11)

const ALL: Body[] = [
  { id: 'proxima', name: 'Proxima Centauri', say: 'The closest star there is, and hardly anybody has seen it', radius: 0.154 * SUN, tilt: 10, day: 2150, star: '#ff6b3d', at: far(14.4953, -62.6795, 4.2465) },
  { id: 'proximab', name: 'Proxima b', say: 'The closest world around another star', radius: 6560, tilt: 0, day: 268.5, gravity: 1.05, round: { id: 'proxima', km: 0.0485 * AU, days: 11.186 } },
  { id: 'alpha', name: 'Alpha Centauri', say: 'Nearly the sun, and nearly next door', radius: 1.218 * SUN, tilt: 11, day: 528, star: '#ffd86b', at: far(14.6601, -60.8339, 4.344) },
  { id: 'barnard', name: 'Barnard’s Star', say: 'Small, old and in a hurry', radius: 0.187 * SUN, tilt: 5, day: 3480, star: '#ff5a36', at: far(17.9635, 4.6933, 5.963) },
  { id: 'thursday', name: 'Next Thursday', say: 'Its end has been announced for next Thursday, for four hundred years. The parties are very good', radius: 3300, tilt: 9, day: 22, gravity: 0.85, round: { id: 'barnard', km: 0.061 * AU, days: 13.6 } },
  { id: 'sirius', name: 'Sirius', say: 'The brightest one in the sky at night', radius: 1.711 * SUN, tilt: 30, day: 130, star: '#a9c8ff', at: far(6.7525, -16.7161, 8.6) },
  { id: 'vega', name: 'Vega', say: 'It turns so fast that it has gone flat', radius: 2.4 * SUN, tilt: 5, day: 16.3, star: '#bcd4ff', at: far(18.6156, 38.7837, 25.04) },
  { id: 'trappist', name: 'TRAPPIST-1', say: 'Seven worlds, closer together than any family should be', radius: 0.119 * SUN, tilt: 0, day: 79, star: '#ff4f2e', at: far(23.1083, -5.0414, 40.66) },
  { id: 'trappiste', name: 'TRAPPIST-1e', say: 'The best guess so far for somewhere to live', radius: 5861, tilt: 0, day: 146.4, gravity: 0.82, round: { id: 'trappist', km: 0.02925 * AU, days: 6.101 } },
  { id: 'kepler', name: 'Kepler-16', say: 'Two suns that waltz around each other', radius: 0.649 * SUN, tilt: 2, day: 843, star: '#ffae52', at: far(19.2716, 51.7574, 245) },
  { id: 'keplertwin', name: 'Kepler-16 B', say: 'The little one of the two', radius: 0.226 * SUN, tilt: 2, day: 843, star: '#ff5b38', round: { id: 'kepler', km: 0.2243 * AU, days: 41.079 } },
  { id: 'keplerb', name: 'Kepler-16b', say: 'A real planet with two sunsets a day', radius: 52_900, tilt: 9, day: 11, gas: 0.95, round: { id: 'kepler', km: 0.7048 * AU, days: 228.776 } },
  { id: 'twindunes', name: 'Twin Dunes', say: 'A moon of sand, two suns, and one bar with a bad reputation', radius: 2900, tilt: 4, day: 40, gravity: 0.6, round: { id: 'keplerb', km: 610_000, days: 7.4 } },
  { id: 'betelgeuse', name: 'Betelgeuse', say: 'As wide as the way of Jupiter, and due to go off any century now', radius: 764 * SUN, tilt: 0, day: 315_000, star: '#ff4a22', at: far(5.9195, 7.4071, 548) },
  { id: 'diner', name: 'The Last Stop', say: 'Time is slow here. The coffee isn’t', radius: 900, tilt: 12, day: 9, gravity: 0.8, round: { id: 'hole', km: 9.4e8, days: 1.6 } },
  { id: 'andromeda', name: 'Andromeda', say: 'A trillion suns, on their way here. They need another four billion years', radius: 4.1e8, tilt: 0, day: 24, dark: true, at: far(0.7123, 41.2692, 2.5e6) },
  // ---------- what Webb took pictures of: see sights.ts ----------
  mist('pillars', 'The Pillars of Creation', 'Towers of dust, light years high, where stars are being made', 6500, 9),
  mist('cliffs', 'The Cosmic Cliffs', 'The rim of a hollow in the Carina Nebula. The mountains are seven light years high', 7600, 16),
  mist('ringnebula', 'The Ring Nebula', 'A star let go of its outside. Ours will do that too, but not this week', 2570, 2.6),
  mist('phantom', 'The Phantom Galaxy', 'A nearly perfect spiral, seen from right above', 3.2e7, 95_000),
  mist('cartwheel', 'The Cartwheel Galaxy', 'A galaxy that another one went straight through', 5e8, 150_000),
  mist('quintet', 'Stephan’s Quintet', 'Galaxies that can’t leave each other alone', 2.9e8, 300_000),
  // ---------- outside ----------
  { id: 'plaza', name: 'Zorbo Plaza', say: 'Every universe has a mall. This is the mall of all of them', radius: 1500, tilt: 20, day: 30, gravity: 0.7, sky: '#2a0a4a', at: outside(3, 20) },
  { id: 'exo', name: 'Exo', say: 'What is left when you take away all of the universes. It has a city on it', radius: 4100, tilt: 6, day: 22, gravity: 1, sky: '#0d3a4c', at: outside(9, -35) },
  { id: 'candy', name: 'Sugarfall', say: 'Everything is candy. Everybody is candy. Do not ask about lunch', radius: 1900, tilt: 15, day: 18, gravity: 0.35, sky: '#c94f8e', at: outside(15, 40) },
  { id: 'draft', name: 'The First Draft', say: 'A universe nobody finished drawing', radius: 2400, tilt: 0, day: 24, gravity: 0.8, sky: '#d9d2bf', at: outside(21, -10) },
  // ---------- under construction: see works.ts ----------
  { id: 'offkey', name: 'Offkey', say: 'A universe for karaoke. The stage is done, and the curtain is on its way', radius: 1400, tilt: 8, day: 26, gravity: 0.9, sky: '#3a1d52', at: outside(6, 48), works: true },
  { id: 'checkout', name: 'Late Checkout', say: 'A hotel whose corridors move. The lights are on, as the electrician is still in', radius: 1400, tilt: 3, day: 24, gravity: 0.9, sky: '#1d2f4a', at: outside(18.5, 78), works: true },
  { id: 'onfoot', name: 'Earth, on Foot', say: 'Our earth, except that nobody invented the wheel', radius: 1400, tilt: 23, day: 24, gravity: 1, sky: '#24506a', at: outside(1, -45), works: true },
  { id: 'yours', name: 'Your Idea Here', say: 'Nearly empty, level, and connected to water and power', radius: 1400, tilt: 0, day: 24, gravity: 0.9, sky: '#4a4a52', at: outside(17, -60), works: true },
]
export const BEYOND = ALL.filter((b) => !b.works || !isShut(b.id))
/** How Andromeda lies: what is up from its disc. Its long side points a little east of north, and its northwest edge is the closer one. */
export const ANDROMEDA = (() => {
  const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const unit = (a: V3) => a.map((v) => v / Math.hypot(...a)) as V3
  const away = toward(0.7123, 41.2692)
  const east = unit(cross(toward(0, 90), away))
  const north = cross(away, east)
  const [turn, lean] = [37.7 * RAD, 77.5 * RAD]
  const long = north.map((v, i) => v * Math.cos(turn) + east[i] * Math.sin(turn)) as V3
  const short = north.map((v, i) => v * Math.sin(turn) - east[i] * Math.cos(turn)) as V3
  const closer = short.map((v, i) => v * Math.cos(lean) - away[i] * Math.sin(lean)) as V3
  return { up: unit(cross(closer, long)), long }
})()
