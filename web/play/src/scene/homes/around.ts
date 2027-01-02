/** The things one has at home, for everything that wants to know what stands where and which of it is looked at. */
import { type Locker, LOCKER, lockersOf, middle, PAD, WAY, wayDown, type Where } from '@/rules/home/hatch'
import { bared, digging, type Digging, WHY, wishing } from '@/rules/home/dig'
import { HOME, type House, inside, turned } from '@/rules/home/house'
import { type Item, stood } from '@/rules/home/layout'
import type { Point } from '@/rules/home/plan'
import type { Drawn, Placed } from '@/rules/story/story'
import { air, type Open, push, support } from '@/rules/play/walk'
import { lift } from '@/scene/earth/land'
import { me, nest } from '@/state/me'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import { god } from '@/state/god'
import { story } from '@/state/story'

export type Stuff = { kind: string; x: number; y: number; z: number; w: number; d: number; h: number; turn: number }
export type Eyes = { x: number; y: number; z: number; yaw: number; pitch: number; afoot: boolean }

/** The middle of what one's own home is measured from, in the scene, and how it is turned. */
export function homeSpot(hood: Neighborhood): { x: number; z: number; turn: number } {
  const own = nest()
  if (!own) return hood.home()
  const [x, z] = hood.scene(own.at)
  return { x, z, turn: 0 }
}
/** Where one stands in front of one's own house, and how that is turned: its door is behind, at -z. */
export function frontOf(hood: Neighborhood): { at: Point; turn: number } {
  const own = nest()
  const h = homeSpot(hood)
  const [u, v, way] = own ? [0, 0, (-(own.yaw ?? 0) * 180) / Math.PI] : HOME.HOUSE.start
  return { at: turned(h.x, h.z, h.turn, [u, v]), turn: own ? way : h.turn + way }
}
/** The house one lives in with what stands in it, and where that is, or null while nobody has loaded it, or where the map has only a block. */
function lived(hood: Neighborhood, items: Item[]): { house: House; items: Item[]; spot: Spot } | null {
  const own = nest()
  if (!own) return { house: HOME, items, spot: hood.home() }
  const there = hood.dwelt(own.at)
  const lot = there && hood.plot(...hood.scene(own.at))
  // the closest house can be that of a neighbor
  if (!lot || !inside(lot.outline, ...turned(there.spot.x, there.spot.z, there.spot.turn, middle(there.house.SITE.house)))) return null
  if (!inIt.has(there.house)) inIt.set(there.house, bared(stood(there.house.plan)))
  return { ...there, items: inIt.get(there.house)! }
}
type Spot = { x: number; z: number; turn: number }
const inIt = new WeakMap<House, Item[]>()
/** From the scene to the plan of a house, and back. */
const inside_ = (s: Spot, d: Placed): Placed => { const [x, z] = turned(0, 0, -s.turn, [d.x - s.x, d.z - s.z]); return { x, y: d.y, z, turn: d.turn - s.turn, ...(d.up && { up: true }) } }
const outside_ = (s: Spot, d: Placed): Placed => { const [x, z] = turned(s.x, s.z, s.turn, [d.x, d.z]); return { x, y: d.y, z, turn: d.turn + s.turn, ...(d.up && { up: true }) } }
const SIZE = { w: 3.1, d: 3.1, h: 0.09 }
/** The way to the lab, wherever it was put in this home (rules/home/dig.ts), in the scene. moved: something stands where it was, so it has gone where there is room. */
export type Down = Stuff & { key: string; moved: boolean; up?: true }
type Laid = { x: number; y: number; z: number; w: number; d: number; h: number; turn: number; key: string; where: Where; yard: boolean; /** Whether the lot was known by then. */ lot: boolean; seen: number; /** How often it was looked for in vain. */ vain: number; /** Since when something else stands there. */ taken: number | null }
const laid = new WeakMap<Item[], Laid>()
/** Where the hatch would go by itself: what the lockers keep clear of, and what is suggested. It knows nothing of where somebody has put it. */
function guessed(hood: Neighborhood, items: Item[]): (Drawn & { where: Where }) | null {
  if (nest()) {
    const p = backyard(hood, true, 2.4)
    return p && { x: p[0], y: PAD, z: p[1], turn: 0, where: 'yard' }
  }
  const h = hood.home()
  const clear = (u: number, v: number) => {
    const [x, z] = turned(h.x, h.z, h.turn, [u, v])
    const p = { x, y: 0, z }
    push(p, () => false, 2.4)
    return !hood.built(x, z) && Math.hypot(p.x - x, p.z - z) < 0.04 && Math.abs(support(x, z, 0.4)) < 0.3
  }
  const now = performance.now()
  let l = laid.get(items)
  // in a shed or a garage it stays: nothing out in the yard has a say in that, and it takes a while to find the same spot again
  if (!l || (l.yard && l.where === 'yard' && now - l.seen > 1000)) {
    const mid = HOME.SITE.house.reduce(([x, z], [u, v], _, q): Point => [x + u / q.length, z + v / q.length], [0, 0] as Point)
    const lot = l && !l.yard ? undefined : hood.plot(...turned(h.x, h.z, h.turn, mid))?.outline.map(([x, z]) => turned(0, 0, -h.turn, [x - h.x, z - h.z]))
    // what has just been parked there may leave again, and nobody moves a hatch over a passing car
    const taken = l && lot && !clear(l.x, l.z) ? (l.taken ?? now) : null
    if (!l || (lot && !l.lot) || (taken !== null && now - taken > 6000 * 2 ** l.vain)) {
      const { where, item, own } = wayDown(HOME, wishing(items), { lot, clear })
      // where there is no better spot the same one comes out again, and it takes a while to find that out
      const vain = l && l.lot === !!lot && l.x === item.x && l.z === item.z ? Math.min(6, l.vain + 1) : 0
      l = { ...item, where, yard: !own, lot: !!lot, seen: now, taken: null, vain }
    } else l = { ...l, seen: now, taken }
    laid.set(items, l)
  }
  return { ...outside_(h, l), where: l.where }
}
/** What has to be asked of the scene: cars, fences, streets, and what else has been put up. */
function whyThere(hood: Neighborhood, own: boolean, x: number, z: number, y: number): string {
  for (const c of hood.charts()) for (const r of c.ways) if (r.kind !== 'walk') for (let k = 1; k < r.line.length; k++) {
    const [[a, b], [p, q]] = [r.line[k - 1], r.line[k]]
    const [u, v, i, j] = [x - c.at[0] - a, z - c.at[1] - b, p - a, q - b]
    const t = Math.max(0, Math.min(1, (u * i + v * j) / (i * i + j * j || 1)))
    if (Math.hypot(u - t * i, v - t * j) < r.width / 2) return WHY.street
  }
  if (hood.wet(x, z)) return WHY.wet
  if (!own && hood.built(x, z)) return WHY.wall
  const p = { x, y, z }
  push(p, () => false, 0.1)
  if (Math.hypot(p.x - x, p.z - z) > 0.04) return WHY.thing
  return Math.abs(support(x, z, y + 0.4) - y) > 0.25 ? WHY.level : ''
}
let dug: { house: House | null; items: Item[]; way: string; dig: Digging } | null = null
/** All there is to say about the hatch at home, in its plan. Null until the house is there. */
function diggingAt(hood: Neighborhood, items: Item[]): { dig: Digging; spot: Spot } | null {
  const at = lived(hood, items)
  if (!at) return null
  const { house, spot } = at
  const guess = guessed(hood, items)
  const lot = hood.plot(...turned(spot.x, spot.z, spot.turn, middle(house.SITE.house)))?.outline.map(([x, z]) => turned(0, 0, -spot.turn, [x - spot.x, z - spot.z]))
  const lockers = lockersIn(hood, items).map((l): Item => ({ key: 'locker', layer: 'main', w: l.w, d: l.d, h: l.h, kind: l.kind, ...inside_(spot, l) }))
  const two = (n: number) => Math.round(n * 50) / 50
  const way = JSON.stringify([lot?.map((p) => p.map(two)), lockers.map((l) => [two(l.x), two(l.z)]), guess && [two(guess.x - spot.x), two(guess.z - spot.z)]])
  if (dug?.house !== house || dug.items !== at.items || dug.way !== way) {
    const p = guess && inside_(spot, guess)
    // the middle of the world moves along with whoever walks around in it, so where the house is has to be asked anew every time
    const now = () => lived(hood, items)?.spot ?? spot
    const scene = (f: (x: number, z: number) => string) => (u: number, v: number) => { const s = now(); return f(...turned(s.x, s.z, s.turn, [u, v])) }
    dug = { house, items: at.items, way, dig: digging(house, wishing(at.items), lockers, { lot, why: (u, v, y) => scene((x, z) => whyThere(hood, true, x, z, y))(u, v) }, guess && p ? { where: guess.where, own: false, item: { key: WAY, kind: 'hatch', layer: 'main', ...SIZE, ...p } } : undefined) }
  }
  return { dig: dug!.dig, spot }
}
/** Which home it is, for the story. */
export const homeId = () => me()?.home?.plot ?? 'house'
/** Where it would go by itself at home, in the scene, once the house and its lot are there. */
export function suggested(hood: Neighborhood, items: Item[]): Drawn | null {
  const at = diggingAt(hood, items)
  if (!at) return guessed(hood, items)
  const { x, y, z, turn } = at.dig.suggest().item
  return outside_(at.spot, { x, y, z, turn })
}
/** Why the hatch can't go to a spot of the scene, or nothing. */
export function whyNot(hood: Neighborhood, items: Item[], at: Placed): string {
  const steep = [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]].map((p) => lift(...turned(at.x, at.z, at.turn, p as Point)))
  const d = diggingAt(hood, items)
  const no = d ? d.dig.whyNow(inside_(d.spot, at)) : hood.plot(at.x, at.z)?.whose !== 'mine' ? WHY.lot : whyThere(hood, false, at.x, at.z, at.y)
  return no || (!at.up && Math.max(...steep) - Math.min(...steep) > 1.1 ? WHY.steep : '')
}
/** How high it lies there: on a floor, or a little over the grass. */
export function levelAt(hood: Neighborhood, items: Item[], x: number, z: number, y: number): number {
  const d = diggingAt(hood, items)
  if (!d) return PAD
  const p = inside_(d.spot, { x, y, z, turn: 0 })
  return d.dig.high(p.x, p.z, y)
}
/** Up on the wall of one's home that is right behind a spot of the scene, for whoever looks that way. */
export function onWall(hood: Neighborhood, items: Item[], x: number, y: number, z: number, to: Point): Placed | null {
  const d = diggingAt(hood, items)
  if (!d) return null
  const p = inside_(d.spot, { x, y, z, turn: 0 })
  const at = d.dig.onWall(p.x, y, p.z, turned(0, 0, -d.spot.turn, to))
  return at && outside_(d.spot, at)
}
let stands: { from: string; dig: Digging | null; at: Placed; moved: boolean } | null = null
export function downOf(hood: Neighborhood, items: Item[]): Down | null {
  const put = story().hatch[homeId()]
  if (!put && !god()) return null
  const down = (d: Placed, moved = false): Down => ({ key: WAY, kind: 'hatch', ...SIZE, ...d, moved })
  if (!put) { const s = suggested(hood, items); return s && down(s) }
  const h = homeSpot(hood)
  const there = outside_(h, put)
  const d = diggingAt(hood, items)
  if (!d) return down(there)
  const from = JSON.stringify([put, homeId()])
  if (stands?.from !== from || stands.dig !== d.dig) stands = { from, dig: d.dig, ...d.dig.stands(inside_(d.spot, there)) }
  return stands.moved ? down(outside_(d.spot, stands.at), true) : down(there)
}
/** Where a spot of the scene is on the plan of one's home, for the story to keep. */
export const kept = (hood: Neighborhood, at: Placed): Placed => inside_(homeSpot(hood), at)
const locked = new WeakMap<Item[], { way: string; at: Locker[] }>()
/** The lockers that one keeps things in, wherever they are in this home (rules/home/hatch.ts), in the scene. */
export function lockersIn(hood: Neighborhood, items: Item[]): (Stuff & { where: Locker['where'] })[] {
  const down = guessed(hood, items)
  if (!down) return []
  if (nest()) { const [x, z] = turned(down.x, down.z, down.turn, [-5, 0]); return [{ kind: 'locker', x, y: 0, z, ...LOCKER, turn: down.turn, where: 'behind' }] }
  const h = hood.home()
  const l = laid.get(items)!
  const way = `${l.key} ${l.x} ${l.z} ${l.lot}`
  const free = (u: number, v: number) => { const [x, z] = turned(h.x, h.z, h.turn, [u, v]); const p = { x, y: 0, z }; push(p, () => false, 1.1); return !hood.built(x, z) && Math.hypot(p.x - x, p.z - z) < 0.04 && Math.abs(support(x, z, 0.4)) < 0.4 }
  let k = locked.get(items)
  if (k?.way !== way) {
    const mid = HOME.SITE.house.reduce(([x, z], [u, v], _, q): Point => [x + u / q.length, z + v / q.length], [0, 0] as Point)
    const lot = hood.plot(...turned(h.x, h.z, h.turn, mid))?.outline.map(([x, z]) => turned(0, 0, -h.turn, [x - h.x, z - h.z]))
    const { key, x, y, z, w, d, turn } = l
    k = { way, at: lockersOf(HOME, items, { where: l.where, own: !l.yard, item: { key, kind: 'hatch', layer: 'main', x, y, z, w, d, h: l.h, turn } }, { lot, clear: free }) }
    locked.set(items, k)
  }
  return k.at.map(({ item, where }) => { const [x, z] = turned(h.x, h.z, h.turn, [item.x, item.z]); return { kind: 'locker', x, y: item.y, z, w: item.w, d: item.d, h: item.h, turn: item.turn + h.turn, where } })
}
/** Everything that stands in one's own house, in the scene, and the hatch, once it has been put somewhere. */
export function stuffOf(hood: Neighborhood, items: Item[]): Stuff[] {
  const down = downOf(hood, items)
  return down ? [...standing(hood, items), down] : standing(hood, items)
}
function standing(hood: Neighborhood, items: Item[]): Stuff[] {
  const own = nest()
  if (!own) {
    const h = hood.home()
    return items.map((i) => { const [x, z] = turned(h.x, h.z, h.turn, [i.x, i.z]); return { kind: i.kind, x, y: i.y, z, w: i.w, d: i.d, h: i.h, turn: i.turn + h.turn } })
  }
  const [x, z] = hood.scene(own.at)
  return hood.things().filter((t) => Math.hypot(t.x - x, t.z - z) < 90)
}
/** Somewhere open behind the house, on one's own lot, once the map of it is there. anyway: also where no lot is known. room: how far from everything else. */
export function backyard(hood: Neighborhood, anyway = false, room = 1.6): Point | null {
  const own = nest()
  const h = homeSpot(hood)
  const turn = own ? (-(own.yaw ?? 0) * 180) / Math.PI : h.turn
  // one that is drawn has a back wall to count from, and any other only its middle
  const [xs, zs] = [0, 1].map((k) => HOME.SITE.house.map((p) => p[k]))
  const from: Point = own ? [0, 0] : [(Math.min(...xs) + Math.max(...xs)) / 2, Math.min(...zs)]
  const lot = hood.plot(...turned(h.x, h.z, turn, from))
  if (!lot && !anyway) return null
  for (const far of own ? [34, 28, 42, 22, 50, 16] : [20, 14, 28, 8, 36]) for (const side of [0, 9, -9, 18, -18]) {
    const [x, z] = turned(h.x, h.z, turn, [from[0] + side, from[1] - far])
    const p = { x, y: 0, z }
    push(p, () => false, room)
    if (Math.hypot(p.x - x, p.z - z) < 0.04 && Math.abs(support(x, z, 0.4)) < 0.3 && (lot ? inside(lot.outline, x, z) : !hood.built(x, z))) return [x, z]
  }
  return null
}
/** Which of some spots one looks at, if any is close enough and nothing is in between. in: it is part of what it stands in, like the seat of a booth. */
export function lookedAt<V extends { x: number; y: number; z: number; mid: number; reach?: number; in?: boolean }>(eyes: Eyes, all: Iterable<V>, reach: number, open?: Open, least = 0.86): V | null {
  if (!eyes.afoot) return null
  const way = [-Math.sin(eyes.yaw) * Math.cos(eyes.pitch), Math.sin(eyes.pitch), -Math.cos(eyes.yaw) * Math.cos(eyes.pitch)]
  let [best, found]: [number, V | null] = [least, null]
  for (const p of all) {
    const [dx, dy, dz] = [p.x - eyes.x, p.y + p.mid - eyes.y, p.z - eyes.z]
    const far = Math.hypot(dx, dy, dz)
    if (far > (p.reach ?? reach)) continue
    const on = (dx * way[0] + dy * way[1] + dz * way[2]) / (far || 1)
    if (on < best) continue
    let free = true
    if (!p.in) for (let k = 0.8; k < far - 1.2 && free; k += 0.4) free = air(eyes.x + (dx / far) * k, eyes.y + (dy / far) * k, eyes.z + (dz / far) * k, open)
    if (free) [best, found] = [on, p]
  }
  return found
}
