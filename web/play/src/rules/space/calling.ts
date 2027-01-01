/**
 * Where one's own ship stands. It is one thing in one place: whoever leaves it somewhere finds it there again, and whoever calls it has to
 * wait until it has flown all the way. The server counts, and internal/story/calling.go does the same sums.
 */
import { BEYOND } from './beyond'
import { reachTo } from '../things/fluids'
import { BODIES, SITES } from './planets'
import { flies, type Story } from '../story/story'
import { type Engine, engineOf } from './warp'

/** A place for it. On the earth by its degrees, so that it stays there when somebody moves house; elsewhere by the site and the feet from its middle. site: nothing on the earth, and nothing for whatever it only floats next to. */
export type Berth = { on: string; site: string; lat: number; lon: number; x: number; z: number; yaw: number }
/** at: where it stands, or where it is going. up: when somebody was last at its wheel, in seconds, or 0. from, left and there: where it comes from, when it left and when it arrives, if somebody has called it. */
export type Ship = { at: Berth; up: number; from: Berth | null; left: number; there: number }

/** How far off a place is, for a ship: from the moon to the other end of the Loop. */
export const LEAGUES = ['near', 'inner', 'outer', 'star', 'far'] as const
export type League = (typeof LEAGUES)[number]
/** Seconds on the way with nobody at the wheel, for each of the four engines. 0: it doesn't get that far, and that is the end of its range as well: see range.ts. */
export const TIMES: Record<League, readonly [number, number, number, number]> = {
  near: [40, 30, 22, 16],
  inner: [60, 45, 32, 24],
  outer: [0, 60, 42, 30],
  star: [0, 0, 75, 45],
  far: [0, 0, 0, 80],
}
/** Home it finds from anywhere, however far that is and whatever drives it. Nobody ever loses a ship. */
export const HOMEWARD = 600
/** On one and the same earth: seconds to start with, and more for each time the way doubles. How much of that is left with a better engine. */
export const OVER_LAND = { least: 8, each: 3, share: [1, 0.85, 0.7, 0.6] } as const
/** Between two places on another world. */
export const ACROSS = [20, 16, 12, 10] as const
/** Seconds after which it counts as parked, if nothing was heard from whoever flies it. */
export const ALOFT = 150
/** Seconds of the way that it spends on waking up and rising, and on coming down. */
export const [RISES, SINKS] = [3, 3]

/** As far as sunlight carries. Mercury and the sun itself are too hot for a panel that is held by tape. */
const INNER = new Set(['venus', 'mars', 'teapot'])
/** Of everything with a name. What is made up belongs to some star. */
export const LEAGUE: Record<string, League> = Object.fromEntries([...BODIES, ...BEYOND].map((b) => [b.id, reachTo(b.id) === 'beyond' ? 'far' : reachTo(b.id) === 'stars' ? 'star' : b.id === 'earth' || b.id === 'moon' || b.round?.id === 'earth' || b.round?.id === 'moon' ? 'near' : INNER.has(b.id) ? 'inner' : 'outer']))
export const leagueOf = (on: string): League => LEAGUE[on] ?? 'star'
/** What it can wait outside of, without any ground. */
export const DOCKS = BODIES.filter((b) => b.port).map((b) => b.id as string)

const RAD = Math.PI / 180
/** Kilometers between two spots on the earth. */
export function apart(a: Pick<Berth, 'lat' | 'lon'>, b: Pick<Berth, 'lat' | 'lon'>) {
  const [u, v] = [Math.sin(((b.lat - a.lat) * RAD) / 2), Math.sin(((b.lon - a.lon) * RAD) / 2)]
  const h = u * u + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * v * v
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)))
}
/** How many seconds it takes from one place to another, or 0 if that is out of its reach. */
export function lasts(a: Berth, b: Berth, engine: Engine): number {
  if (a.on !== b.on) return TIMES[LEAGUES[Math.max(LEAGUES.indexOf(leagueOf(a.on)), LEAGUES.indexOf(leagueOf(b.on)))]][engine] || (b.on === 'earth' ? HOMEWARD : 0)
  if (a.on !== 'earth') return ACROSS[engine]
  return Math.max(OVER_LAND.least, Math.round((OVER_LAND.least + OVER_LAND.each * Math.log2(1 + apart(a, b) / 2)) * OVER_LAND.share[engine]))
}
/** Whether it is on its way, by itself. */
export const underWay = (s: Ship | null, now: number): s is Ship & { from: Berth } => !!s?.from && now < s.there
/** Whether somebody is at its wheel. */
export const aloft = (s: Ship | null, now: number) => !!s?.up && now - s.up < ALOFT
/** How much of the way lies behind it after some seconds of so many: quickest halfway. */
export function along(gone: number, all: number) {
  const k = Math.max(0, Math.min(1, (gone - RISES) / Math.max(1, all - RISES - SINKS)))
  return k * k * k * (k * (6 * k - 15) + 10)
}
const cents = (n: number) => Math.floor(n * 1e6 + 0.5) / 1e6
/** The spot between two on the earth, the short way around. */
export function midway(a: Berth, b: Berth, k: number): Berth {
  let east = b.lon - a.lon
  if (east > 180) east -= 360
  if (east < -180) east += 360
  let lon = a.lon + east * k
  if (lon > 180) lon -= 360
  if (lon < -180) lon += 360
  return { ...a, lat: cents(a.lat + (b.lat - a.lat) * k), lon: cents(lon) }
}
/** Where it is at some moment. On the way from one world to another it is at neither, and share says how far along. */
export function whereabouts(s: Ship, now: number): { at: Berth; to: Berth | null; share: number; left: number } {
  if (!underWay(s, now)) return { at: s.at, to: null, share: 1, left: 0 }
  const share = along(now - s.left, s.there - s.left)
  return { at: s.from.on === 'earth' && s.at.on === 'earth' ? midway(s.from, s.at, share) : s.from, to: s.at, share, left: s.there - now }
}
/** Whether it could come down there by itself. */
export const landable = (b: Berth) => (b.on === 'earth' ? !b.site : b.site ? SITES.some((s) => s.id === b.site && s.on === b.on) || b.site.startsWith(`${b.on} `) : DOCKS.includes(b.on))

/** Somebody has got out of it, or it was started for the first time: there it stands. */
export function park(s: Story, at: Berth, now: number): Story | null {
  if (!flies(s) || underWay(s.ship, now) || (s.ship && !s.ship.up)) return null
  return { ...s, ship: { at, up: 0, from: null, left: 0, there: 0 } }
}
/** Somebody is at the wheel, and says so now and then. */
export function fly(s: Story, at: Berth, now: number): Story | null {
  if (!flies(s) || underWay(s.ship, now)) return null
  return { ...s, ship: { at, up: now, from: null, left: 0, there: 0 } }
}
/** Has it come, or go somewhere else than where it was going. */
export function summon(s: Story, to: Berth, now: number): Story | null {
  const { ship } = s
  if (!flies(s) || !ship || aloft(ship, now) || !landable(to)) return null
  const engine = engineOf(s.kit)
  let [from, all] = [ship.at, 0]
  if (underWay(ship, now)) {
    if (ship.from.on === 'earth' && ship.at.on === 'earth') all = lasts((from = whereabouts(ship, now).at), to, engine)
    else {
      // nobody turns around between two worlds without having been at one of them
      const [back, on] = [lasts(ship.from, to, engine), lasts(ship.at, to, engine)]
      const [a, b] = [back && back + now - ship.left, on && on + ship.there - now]
      const over = b && (!a || b < a)
      ;[from, all] = over ? [ship.at, b] : [ship.from, a]
    }
  } else all = lasts(from, to, engine)
  if (!all) return null
  return { ...s, ship: { at: to, up: 0, from, left: now, there: now + all } }
}
/** Has it turn around, back to where it came from, which takes as long as it has been gone. */
export function recall(s: Story, now: number): Story | null {
  const { ship } = s
  if (!underWay(ship, now)) return null
  const gone = Math.max(0, now - ship.left)
  return { ...s, ship: { at: ship.from, up: 0, from: ship.at, left: now - (ship.there - now), there: now + gone } }
}
