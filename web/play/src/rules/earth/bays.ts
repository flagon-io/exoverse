/**
 * The front of a place for cars: a small office with a door for people at one end, and bays with doors that roll up for everything else.
 * u: along the front from its middle, v: out of it. In feet. How it is drawn is in scene/earth/bays.ts.
 */
import { dice, doorOf, type Face, type Rough } from '../base/rough'
import { turned } from '../home/house'
import type { Trade } from './brands'
import { STYLES } from './styles'
import type { Building } from './tile'

export type Workshop = 'garage' | 'oil' | 'tires' | 'wash'
export const isWorkshop = (trade?: Trade | null): trade is Workshop => trade === 'garage' || trade === 'oil' || trade === 'tires' || trade === 'wash'
export type Bays = {
  office: { u: number; w: number }
  /** up: how far one of them stands open. */
  doors: { u: number; w: number; h: number; up: number }[]
  /** Posts that keep the cars off the wall, and tires in stacks: how many. */
  posts: [u: number, v: number][]
  stacks: { u: number; v: number; many: number }[]
}
const [WIDE, EVERY, MOST] = [11, 14, 8]
/** The narrowest front with a bay in it. */
export const LEAST = 30

/** Nothing for a front that is too narrow: that one is a shop like any other. */
export function baysOf(trade: Trade | undefined, f: Face, id: number): Bays | null {
  if (!isWorkshop(trade) || f.w < LEAST) return null
  const wide = f.w - 3
  const room = Math.max(12, Math.min(26, wide * 0.3))
  const many = Math.max(1, Math.min(MOST, Math.floor((wide - room) / EVERY)))
  const each = Math.min(18, (wide - room) / many)
  const roll = dice(id + 41)
  const k = roll() < 0.5 ? -1 : 1
  // all of it in the middle of the wall, the office at one end
  const from = -(room + each * many) / 2
  const h = Math.min(9.6, f.h - Math.min(3.4, f.h * 0.24) - 0.9)
  const ajar = trade === 'wash' ? -1 : Math.floor(roll() * many * 2)
  const doors = Array.from({ length: many }, (_, i) => ({ u: k * (from + room + (i + 0.5) * each), w: WIDE, h, up: i === ajar ? 1.3 : 0 }))
  const posts = doors.flatMap(({ u, w }): [number, number][] => [-1, 1].map((m) => [u + m * (w / 2 + 0.75), 1.8]))
  const end = k * (from + room + many * each + 1.4)
  const stacks = trade !== 'tires' ? [] : [{ u: k * (from + room - 0.4), v: 2.2, many: 4 }, ...(Math.abs(end) < f.w / 2 ? [{ u: end, v: 2.2, many: 5 }, { u: end, v: 5, many: 3 }] : [])]
  return { office: { u: k * (from + room / 2), w: room }, doors, posts, stacks }
}
/** The office alone, as a front of its own. */
export const officeOf = (f: Face, { office: { u, w } }: Bays): Face => { const [x, z] = turned(f.x, f.z, f.turn, [u, 0]); return { ...f, x, z, w: w + 3 } }
/** The bays of a building. In a street of houses a garage is a shop with a front like all the others. */
export const baysAt = (b: Building, r: Rough): Bays | null => (r.shop && STYLES[b.look ?? ''].sign === 'neon' && (!r.town || r.town.floors < 2) ? baysOf(b.trade, r.shop, b.id) : null)
/** How far from the middle of a front people go in. */
export function entryOf(f: Face, bays: Bays | null): number {
  return bays ? bays.office.u + doorOf(officeOf(f, bays)).u : doorOf(f).u
}
