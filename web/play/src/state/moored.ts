/** Where one's own ship is, for whoever draws it or asks for it: the same for the earth and for everywhere else. The rules are in rules/space/calling.ts. */
import { apart, type Berth, landable, leagueOf, recall, type Ship, summon, underWay, whereabouts } from '@/rules/space/calling'
import type { Where } from '@/rules/base/answers'
import { earthAt, type Stand, stepsAt } from '@/rules/space/flight'
import type { Point } from '@/rules/home/plan'
import { body, siteNamed } from '@/rules/space/planets'
import { flies, type Story } from '@/rules/story/story'
import { sails } from '@/rules/space/range'
import { note } from './game'
import { wishes } from '@/engine/base/wishes'
import { clock, dead, deed, moment, running, story } from './story'

/** Its color on every map. */
export const SHIP = '#5fc93a'
const round = (n: number, by: number) => Math.round(n * 10 ** by) / 10 ** by
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
/** The part of the town that knows where on the earth it is. */
export type Ground = { stand: () => Stand | null; over: (x: number, z: number) => [number, number]; scene: (w: Where) => Point; sides: () => [Point, Point]; north: () => number }
/** A spot of the scene as one on the earth, or nothing for as long as nobody knows where this is. */
export function berthOn(g: Ground, x: number, z: number, yaw: number): Berth | null {
  const stand = g.stand()
  if (!stand) return null
  const { lat, lon } = earthAt(stand, ...g.over(x, z))
  return { on: 'earth', site: '', lat: round(lat, 7), lon: round(lon, 7), x: 0, z: 0, yaw: round(wrap(yaw + g.north()), 3) }
}
/** And the other way around. */
export function spotOf(g: Ground, b: Berth): { x: number; z: number; yaw: number } | null {
  const stand = g.stand()
  if (!stand || b.on !== 'earth') return null
  const [e, s] = stepsAt(stand, b.lat, b.lon)
  const [i, j] = [Math.floor(e), Math.floor(s)]
  const [[a, b_], [c, d]] = g.sides()
  const [x, z] = g.scene({ e: i, s: j, x: a * (e - i) + c * (s - j), z: b_ * (e - i) + d * (s - j) })
  return { x, z, yaw: wrap(b.yaw - g.north()) }
}
/** A place on the ground of another world. */
export const berthAt = (on: string, site: string, x = 0, z = 0, yaw = 0): Berth => ({ on, site, lat: 0, lon: 0, x: round(x, 2), z: round(z, 2), yaw: round(wrap(yaw), 3) })

const lower = (name: string) => name.replace(/^The /, 'the ')
/** What a place is called. */
export function tellBerth(b: Berth): string {
  if (b.on === 'earth') return 'on Earth'
  const world = lower(body(b.on as Parameters<typeof body>[0])?.name ?? 'somewhere')
  const site = b.site && siteNamed(b.site)
  return site ? `${lower(site.name)}, ${world}` : `next to ${world}`
}
export const tellFeet = (feet: number) => (wishes().metric ? `${Math.round((feet * 0.3048) / 5) * 5} m` : `${Math.round(feet / 10) * 10} ft`)
export const tellTime = (seconds: number) => (seconds > 100 ? `${Math.round(seconds / 60)} min` : `${Math.max(1, Math.ceil(seconds))} s`)
/** How it is with the ship, for the map, the log and the strip on top. Nothing while there is none, or one sits in it. */
export type News = { at: Berth; to: Berth | null; share: number; left: number; say: string }
export function newsOf(s: Pick<Story, 'ship'>, now: number): News | null {
  if (!s.ship || s.ship.up) return null
  const w = whereabouts(s.ship, now)
  return { ...w, say: w.to ? `On its way: ${tellTime(w.left)} out, going to ${w.to.on === 'earth' ? 'Earth' : tellBerth(w.to)}` : `Parked ${w.at.on === 'earth' || !w.at.site ? '' : 'at '}${tellBerth(w.at)}` }
}
export const news = () => (flies(story()) ? newsOf(story(), moment()) : null)
/** Whether it stands at a site, or is just coming down there. */
export const standsAt = (ship: Ship | null, on: string, site: string, now: number) => !!ship && ship.at.on === on && ship.at.site === site && !underWay(ship, now)

/** Has it come. Returns how many seconds that takes, or says why not. */
export function callTo(to: Berth): number | string {
  const s = story()
  if (!flies(s)) return dead()
  if (!s.ship) return 'Your ship has not heard you. Try again in a moment'
  const now = clock()
  if (!landable(to)) return 'It can’t come down here'
  const next = summon(s, to, now)
  if (!next) {
    const from = s.ship.at
    if (s.ship.up) return 'Somebody is still sitting in it'
    const far = [to.on, from.on].find((on) => !sails(s, on))
    if (far) return 'Your ship doesn’t get that far'
    if (from.on !== to.on && [from.on, to.on].some((on) => leagueOf(on) === 'far')) return 'Too far for it with nobody at the wheel'
    return 'It does not answer. Try again in a moment'
  }
  if (!deed({ do: 'call', at: to })) return 'It does not answer. Try again in a moment'
  return story().ship!.there - now
}
/** Has it turn around. Returns where to. */
export function callOff(): string | null {
  if (!recall(story(), clock()) || !deed({ do: 'recall' })) return null
  return tellBerth(story().ship!.at)
}
/** Whether it is under way at all. */
export const coming = () => underWay(story().ship, moment())
let pressed = -Infinity
/** The button on the fob. It calls the ship, and pressed again while the note about that is still there it sends it back. to: where it can come down, or why it can't. say: what is odd about that place. */
export function pressFob(to: () => { at: Berth; say?: string } | string, beep: () => void) {
  if (!running()) return note(dead(), 'fly')
  const { ship } = story()
  const now = performance.now()
  if (underWay(ship, moment()) && now - pressed < 6000) return turnBack()
  const place = to()
  if (typeof place === 'string') return note(place, 'fly')
  const same = ship && underWay(ship, moment()) && ship.at.on === place.at.on && ship.at.site === place.at.site && Math.hypot(ship.at.x - place.at.x, ship.at.z - place.at.z) < 300 && apart(ship.at, place.at) < 0.1
  const left = same ? ship.there - moment() : callTo(place.at)
  if (typeof left === 'string') return note(left, 'fly')
  pressed = now
  beep()
  note(`Your ship is on its way: ${tellTime(left)}. ${place.say ? `${place.say}. ` : ''}Press again to send it back`, 'fly')
}
export function turnBack() {
  pressed = -Infinity
  note(callOff() ? 'Your ship turns around' : 'It is not on its way', 'fly')
}
