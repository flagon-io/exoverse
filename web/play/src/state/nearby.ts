/**
 * What there is to go to on the map: the shops and the Bureaus around where one is, and the shops around wherever one has moved the map to.
 * It comes from our own server, a few miles at a time, and only once the map has stopped somewhere.
 */
import { useSyncExternalStore } from 'react'
import type { Place, Post, Where } from '@/rules/base/answers'
import type { Kind } from '@/rules/earth/atlas'
import { kindOf } from '@/rules/earth/atlas'
import { brandOf, BRANDS, signOf, type Trade, TRADES } from '@/rules/earth/brands'
import type { Point } from '@/rules/home/plan'
import { opens } from '@/rules/things/closed'
import { STOCK } from '@/rules/things/stock'
import { type Game, playing } from './game'
import { call } from './live'

export type Spot = { id: string; kind: Kind; trade?: Trade; name: string; say: string; can: string; /** What else one may look for it by. */ words: string; at: Where; /** The number of its gate, for a Bureau. */ gate?: { id: string }; /** From how close one is there, in feet. */ near: number }

const DOES: Partial<Record<Kind, string>> = { bar: 'Take a seat, choose a song, throw three darts', food: 'Order at the till and eat at a table', cafe: 'Order something, and take it along' }
const PLAY: Partial<Record<Trade, string>> = { bowling: 'Bowl ten frames for $6', cinema: 'Popcorn. The film is up to you', luxury: 'Look at something low and fast, and buy it', cycles: 'Two wheels, and somebody who talks about them' }
/** What one can do in a shop of that trade. */
export const doesAt = (t: Trade) => STOCK[t] && !opens(t) ? 'Closed for now. There is a note on the door' : PLAY[t] ?? DOES[kindOf(t)] ?? (STOCK[t] ? 'See what is on the shelves today' : 'Have a look')

// ---------- by the piece ----------
/** Tiles from the middle of a piece from where on another one is asked for. All that there is comes for two of them, and the closest few of each trade for some miles. */
const APART = 3
const MOST = 7
/** What the server hasn't got yet it fetches meanwhile, so it is asked again, after so many milliseconds. */
const AGAIN = [4000, 9000, 20_000]
/** As long as there is nothing at all, it is asked again and again, but slowly. */
const SLOWLY = 30_000
type Piece = { at: Where; places: Place[]; mine: boolean; /** How often it has been asked for. */ round: number; /** An answer, or the next time to ask, is on its way. */ due: boolean }
type Store = { game: Game | null; pieces: Piece[]; posts: Post[]; spots: Spot[]; listeners: Set<() => void>; timers: Set<ReturnType<typeof setTimeout>> }
const own: Store = { game: null, pieces: [], posts: [], spots: [], listeners: new Set(), timers: new Set() }

function tell() {
  own.spots = gather()
  own.listeners.forEach((l) => l())
}
function gather(): Spot[] {
  const game = own.game
  if (!game) return []
  const out: Spot[] = own.posts.map((p) => ({ id: `bureau ${p.id}`, kind: 'bureau', name: 'Visitors’ Bureau', say: `Under ${[p.name || 'a gas station', p.road].filter(Boolean).join(', ')}. The door is at the back of the shop`, can: 'Ask at the counter', words: 'hub office leaflet door capital', at: p.at, near: 60, gate: { id: p.id } }))
  // what is over the door, as far as that house is here already: no two bars have the same name
  const doors = new Map<Trade, { sign: number; at: Point }[]>()
  for (const c of game.hood.charts()) for (const b of c.buildings) {
    if (!b.trade) continue
    const at = [0, 1].map((i) => c.at[i] + b.outline.reduce((sum, q) => sum + q[i], 0) / b.outline.length) as Point
    const all = doors.get(b.trade) ?? doors.set(b.trade, []).get(b.trade)!
    all.push({ sign: signOf(b), at })
  }
  const had = new Set<Place['id']>()
  const seen = new Map<string, { at: Point; name: string }[]>()
  for (const piece of own.pieces) for (const p of piece.places) {
    if (had.has(p.id)) continue
    had.add(p.id)
    const at = game.hood.scene(p.at)
    let [door, least] = [null as { sign: number } | null, p.half + 30]
    for (const d of doors.get(p.trade) ?? []) { const far = Math.hypot(d.at[0] - at[0], d.at[1] - at[1]); if (far < least) [door, least] = [d, far] }
    const brand = (door && brandOf(p.trade, door.sign)) ?? BRANDS[p.trade]
    if (!brand) continue
    const name = door ? brand.name : p.name
    // what the map has twice, as a dot and as a building, is there once
    const key = `${p.trade} ${Math.round(at[0] / 250)} ${Math.round(at[1] / 250)}`
    const same = seen.get(key) ?? seen.set(key, []).get(key)!
    if (same.some((o) => { const far = Math.hypot(o.at[0] - at[0], o.at[1] - at[1]); return far < 45 || (o.name === name && far < 250) })) continue
    same.push({ at, name })
    out.push({ id: `shop ${p.id}`, kind: kindOf(p.trade), trade: p.trade, name, say: TRADES[p.trade], can: doesAt(p.trade), words: `${brand.say} store shop`, at: p.at, near: Math.min(160, p.half + 35) })
  }
  return out
}
const wait = (ms: number, then: () => void) => { const t = setTimeout(() => (own.timers.delete(t), then()), ms); own.timers.add(t) }
function ask(piece: Piece) {
  const { game } = own
  piece.due = true
  call<Place[]>('GET', `/api/world/shops?e=${piece.at.e}&s=${piece.at.s}`).then((places) => {
    if (own.game !== game || !own.pieces.includes(piece)) return
    if (places.length !== piece.places.length) piece.places = places, tell()
    piece.due = false
    const next = AGAIN[piece.round++] ?? (piece.places.length ? 0 : SLOWLY)
    if (next && own.listeners.size) piece.due = true, wait(next, () => ask(piece))
  }, () => { own.pieces = own.pieces.filter((o) => o !== piece) })
}
/** The map has come to rest there. Whatever has not been asked for around it is, and pieces far off are forgotten. */
export function lookAround(at: Where, mine = false) {
  const game = playing()
  if (!game) return
  if (own.game !== game) Object.assign(own, { game, pieces: [], posts: [], spots: [] })
  const near = own.pieces.find((p) => Math.max(Math.abs(p.at.e - at.e), Math.abs(p.at.s - at.s)) < (mine ? 2 : APART))
  if (near) {
    // the one that was looked at last is forgotten last
    own.pieces = [near, ...own.pieces.filter((p) => p !== near)]
    if (mine) near.mine = true
    // the map was closed before all of it was there
    if (!near.due && (near.round < AGAIN.length || !near.places.length)) ask(near)
    return
  }
  const piece: Piece = { at, places: [], mine, round: 0, due: false }
  if (mine) for (const p of own.pieces) p.mine = false
  const all = [piece, ...own.pieces]
  while (all.length > MOST) all.splice(all.findLastIndex((p) => !p.mine), 1)
  own.pieces = all
  ask(piece)
}
/** Around where one is: that, and the closest Bureaus. */
export function lookHere() {
  const game = playing()
  if (!game) return
  const me = game.me()
  const at = game.hood.where(me.x, me.z)
  lookAround(at, true)
  call<Post[]>('GET', `/api/world/bureaus?e=${at.e}&s=${at.s}`).then((posts) => { if (own.game === game) own.posts = posts.sort((a, b) => a.far - b.far).slice(0, 4), tell() }, () => {})
}
const subscribe = (l: () => void) => {
  own.listeners.add(l)
  return () => {
    own.listeners.delete(l)
    if (own.listeners.size) return
    for (const t of own.timers) clearTimeout(t)
    own.timers.clear()
    for (const p of own.pieces) p.due = false
  }
}
const NONE: Spot[] = []
export const useNearby = () => useSyncExternalStore(subscribe, () => own.spots, () => NONE)
