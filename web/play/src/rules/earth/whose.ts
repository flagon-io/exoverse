/**
 * Which shop has which name. Every tile is read by itself, by whoever comes first, and yet two shops in sight of each other must never
 * have the same one. So the names of a trade are dealt out beforehand: every tile may only use those of its class, and there are four
 * classes, by whether its row and its column are odd. The next tile with the same names is always one further on.
 *
 * Within a tile the shops of a trade go by the hash of their number, so that nothing depends on the order the map lists them in. A point
 * on the map and a building with a shop's tags are dealt with apart, each with names of its own: a tile knows all the points of its
 * neighbors, but only some of their buildings.
 *
 * A chain of ours can be next door to itself in the real world. Only the first of those keeps it; the others are single shops.
 * The server does the same: internal/land/whose.go, and land_test.go compares the two.
 */
import { tileOf } from '../base/geo'
import { BRANDS, chainAt, isBar, LOCAL, type Trade, tradeOf } from './brands'
import { manyOf, OWN } from './names'
import type { Point } from '../home/plan'
import { lookAt } from './regions'
import { dice } from '../base/rough'
import type { Element } from './tile'

/** How far apart two shops of the same chain are at least, in feet. */
export const SIGHT = 700
/** How many shops in twenty get a name that is a joke, where there is one to be had. Only every fourth tile has any for most trades. In bars it is every other one. */
const JOKES = 6
type Spot = { lat: number; lon: number }
/** Where it is: a point, or the middle of its corners' box. */
export function spotOf(e: Element): Spot | null {
  if (e.lat !== undefined && e.lon !== undefined) return { lat: e.lat, lon: e.lon }
  const g = e.geometry
  if (!g?.length) return null
  let [s, n, w, o] = [Infinity, -Infinity, Infinity, -Infinity]
  for (const { lat, lon } of g) [s, n, w, o] = [Math.min(s, lat), Math.max(n, lat), Math.min(w, lon), Math.max(o, lon)]
  return { lat: (s + n) / 2, lon: (w + o) / 2 }
}
/** How many car dealers that are nobody's in particular have the fast ones: there are few real ones, and everybody should find one. */
const FAST = 0.3
/** tradeOf, for a restaurant that nobody knows the kitchen of what people eat around there, and for some car dealers the expensive kind. */
export function tradeAt(e: Element): Trade | null {
  const trade = tradeOf(e.tags)
  if (trade === 'dealer' && !chainAt(e.tags)) return dice(e.id)() < FAST ? 'luxury' : trade
  if (trade !== 'food' || e.tags?.cuisine || chainAt(e.tags)) return trade
  const at = spotOf(e)
  const local = at && LOCAL[lookAt(at.lat, at.lon)]
  return local ? local[Math.floor(dice(e.id)() * local.length)] : trade
}

type One = { e: Element; trade: Trade; no: number; dot: boolean; at: Point; tile: readonly number[]; hash: number }
/** The sign of everything on a piece of map that sells something: below 0 a chain of ours, from 1 on a name of its own. brandOf (brands.ts) reads it. */
export function signsOf(elements: Element[], place: (p: Spot) => Point): Map<Element, number> {
  const all: One[] = []
  for (const e of elements) {
    if (!e.tags) continue
    const trade = tradeAt(e)
    const at = trade && BRANDS[trade] ? spotOf(e) : null
    if (!trade || !at) continue
    const chain = chainAt(e.tags)
    all.push({ e, trade, no: chain?.trade === trade ? chain.no : -1, dot: e.type === 'node', at: place(at), tile: tileOf(at), hash: Math.floor(dice(e.id)() * 2 ** 31) })
  }
  all.sort((a, b) => a.hash - b.hash || a.e.id - b.e.id)
  const out = new Map<Element, number>()
  const groups = new Map<string, One[]>()
  for (const o of all) {
    const key = `${o.trade} ${o.tile} ${o.dot}`
    const g = groups.get(key)
    if (g) g.push(o)
    else groups.set(key, [o])
  }
  for (const g of groups.values()) {
    const [{ trade, tile: [x, y], dot }] = g
    const all = manyOf(trade)
    if (!all) continue
    const mine = (i: number) => ((i >> 2) & 3) === (x & 1) + 2 * (y & 1) && (i & 3) === 3 !== dot
    const slots = Array.from({ length: all }, (_, i) => i).filter(mine)
    const hand = slots.filter((i) => i < OWN[trade]!.hand.length).length
    const many = slots.length - hand
    const taken = new Set<number>()
    /** The next that is free, from some place in a row of slots on. */
    const free = (from: number, n: number, hash: number) => {
      for (let i = 0; i < n; i++) { const k = from + ((hash + i) % n); if (!taken.has(k)) { taken.add(k); return k } }
      return -1
    }
    let dealt = 0
    for (const o of g) {
      const joke = Math.floor(o.hash / 64) % 20 < (isBar(trade) ? 10 : JOKES) ? free(0, hand, o.hash) : -1
      if (joke >= 0) { out.set(o.e, 1 + slots[joke]); continue }
      // once they are all gone they come around again, with a number
      if (dealt && dealt % many === 0) for (let k = hand; k < slots.length; k++) taken.delete(k)
      out.set(o.e, 1 + slots[free(hand, many, o.hash)] + Math.floor(dealt++ / many) * all)
    }
  }
  const chains = new Map<string, One[]>()
  for (const o of all) if (o.no >= 0) {
    const key = `${o.trade} ${o.no}`
    const same = chains.get(key)
    if (same) same.push(o)
    else chains.set(key, [o])
  }
  for (const same of chains.values()) same.forEach((o, i) => {
    // the point and the building of one shop are one shop
    if (!same.slice(0, i).some((p) => { const far = Math.hypot(p.at[0] - o.at[0], p.at[1] - o.at[1]); return far < SIGHT && (p.dot === o.dot || far > 60) })) out.set(o.e, -1 - o.no)
  })
  return out
}
