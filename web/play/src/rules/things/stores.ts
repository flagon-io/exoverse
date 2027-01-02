/**
 * The inside of a shop. It is where the shop really stands on the map: behind the side that it shows to the street, as large as that wing
 * of its building. What stands in there goes by what is sold. x runs along the front, z out of it, so the room is where z is below 0.
 */
import { barroom } from './bars'
import { EATS, isBar, type Trade } from '../earth/brands'
import { turned } from '../home/house'
import type { Point } from '../home/plan'
import { dice, doorOf, type Rough } from '../base/rough'
import { area, clip } from '../earth/tile'

export type Store = { /** The middle of the front of its wing, on the feet of its tile, and which way that looks. */ x: number; z: number; turn: number; w: number; d: number; /** Up to the ceiling, and up to where the building ends. */ high: number; top: number; door: { u: number; w: number; h: number }
  /** The rest of the building, which nobody gets into. */ rest: { outline: Point[]; high: number }[] }
/** The least there has to be of a shop to walk into it. */
const LEAST = 13

/** The room behind the front of a shop, or null if there is none. */
export function storeOf(r: Rough): Store | null {
  const f = r.shop
  if (!f) return null
  const door = doorOf(f)
  if (r.town) {
    const [w, d] = [f.w, r.room ?? 0]
    if (w < LEAST || d < LEAST || Math.abs(door.u) + door.w / 2 > w / 2 - 0.5) return null
    const own = r.town.outline.map((p) => turned(0, 0, -f.turn, [p[0] - f.x, p[1] - f.z]))
    // what is left of it on both sides and behind
    const FAR = 5000
    const rest = ([[-FAR, -FAR, -w / 2, FAR], [w / 2, -FAR, FAR, FAR], [-w / 2, -FAR, w / 2, -d]] as const).map(([a, b, c, e]) => clip(own, [[a, b], [c, b], [c, e], [a, e]])).filter((q) => q.length > 2 && Math.abs(area(q)) > 4)
    return { x: f.x, z: f.z, turn: f.turn, w, d, high: Math.min(15, f.h - 1.5), top: r.town.eave, door, rest: rest.map((outline) => ({ outline, high: r.town!.eave })) }
  }
  for (const w of r.wings) for (const k of [0, 90, 180, 270]) {
    const t = w.turn + k
    const [long, deep] = k % 180 ? [w.d, w.w] : [w.w, w.d]
    const [x, z] = turned(w.x, w.z, t, [0, deep / 2])
    const [u, v] = turned(0, 0, -t, [f.x - x, f.z - z])
    if (Math.abs(((t - f.turn) % 360 + 540) % 360 - 180) > 1 || Math.abs(v) > 0.2 || Math.abs(u) > long / 2 + 0.2) continue
    if (long < LEAST || deep < LEAST) return null
    const at = u + door.u
    if (Math.abs(at) + door.w / 2 > long / 2 - 0.5) return null
    return {
      x, z, turn: t, w: long, d: deep, high: Math.min(15, w.eave - (w.roof === 'flat' ? 1.5 : 0.5)), top: w.ridge, door: { ...door, u: at },
      rest: r.wings.filter((o) => o !== w).map((o) => ({ outline: ([[-o.w / 2, -o.d / 2], [o.w / 2, -o.d / 2], [o.w / 2, o.d / 2], [-o.w / 2, o.d / 2]] as Point[]).map((p) => { const [a, b] = turned(o.x, o.z, o.turn, p); return turned(0, 0, -t, [a - x, b - z]) }), high: o.ridge })),
    }
  }
  return null
}

export type Fixture = { kind: 'till' | 'shelf' | 'rack' | 'cooler' | 'table' | 'seats' | /** The front of a cinema or a theater. */ 'screen' | /** Of bars: see bars.ts. floor is one to dance on, and in nobody's way. */ 'counter' | 'island' | 'backbar' | 'stool' | 'booth' | 'low' | 'high' | 'bench' | 'pool' | 'darts' | 'jukebox' | 'stage' | 'floor'
  x: number; z: number; /** Along x and along z, as it stands. */ w: number; d: number; h: number; /** Which way its front looks: 0 to the street, 90 to the left of whoever comes in, 180 to the back. */ face?: number }
const SHELVES: Trade[] = ['hardware', 'groceries', 'stuff', 'pharmacy', 'pets', 'fuel', 'sports', 'corner', 'greens', 'wine', 'books', 'souvenirs', 'toys', 'shoes', 'beauty', 'bikes', 'antiques', 'kiosk', 'sweets', 'florist', 'furniture', 'laundry']
const TABLES: Trade[] = [...new Set<Trade>([...EATS, 'coffee', 'tea', 'bakery'])]
/** Who keeps things cold at the back. */
const COLD: Trade[] = ['groceries', 'fuel', 'corner', 'butcher', 'florist']
/** The door behind which the staff of a gas station goes down to the storeroom: in the wall at the back, as far from the till as it gets. */
export const staffDoor = (s: Pick<Store, 'w' | 'door'>) => ({ u: (s.door.u > 0 ? 1 : -1) * (s.w / 2 - 3.9), w: 3.6, h: 7.2 })
/** What stands in it. The till is always there, and always first, and the way to it from the door is free. */
export function furnish(s: Store, trade: Trade, seed: number): Fixture[] {
  if (isBar(trade)) return barroom(s, trade, seed)
  const roll = dice(seed)
  const [W, D] = [s.w / 2, s.d]
  // on the side of the door that has more room
  const side = s.door.u > 0 ? -1 : 1
  const room = W - Math.abs(s.door.u) * (Math.sign(s.door.u) === side ? 1 : -1) - s.door.w / 2 - 1.5
  const w = Math.max(3.5, Math.min(trade === 'groceries' || trade === 'hardware' ? 14 : 9, room - 1))
  const at = -Math.min(10, D * 0.5)
  const out: Fixture[] = [{ kind: 'till', x: s.door.u + side * (s.door.w / 2 + 1.5 + w / 2), z: at, w, d: 2.4, h: 3 }]
  // behind whoever stands at it
  const from = at - 9
  const back = -D + 1
  // what is kept cold stands along the back, with a gap for the door of the staff at a gas station
  const way_ = trade === 'fuel' ? staffDoor(s).u : 0
  const [a0, b0] = [way_ < 0 ? way_ + 2.9 : -W + 2, way_ > 0 ? way_ - 2.9 : W - 2]
  const wall = (kind: Fixture['kind']) => (b0 - a0 > 2 ? cut(a0, b0, 16).map(([a, b]): Fixture => ({ kind, x: (a + b) / 2, z: back + 1.1, w: b - a - 0.3, d: 2, h: Math.min(7.4, s.high - 1.4) })) : [])
  if (from - back < 9) return trade === 'fuel' && at - back > 8 ? [...out, ...wall('cooler')] : out
  if (SHELVES.includes(trade) || trade === 'clothes') {
    const tall = trade === 'hardware' ? Math.min(10, s.high - 2.5) : trade === 'clothes' ? 4.6 : Math.min(6.2, s.high - 2)
    const deep = trade === 'hardware' ? 3.6 : 2.8
    const way = trade === 'hardware' ? 8 : 6.4
    const lanes = Math.max(1, Math.floor((s.w - 6 - way) / (deep + way)))
    // along the back, cold or not
    out.push(...wall(COLD.includes(trade) ? 'cooler' : trade === 'clothes' ? 'rack' : 'shelf'))
    const long = from - (back + 2.4 + way)
    if (long < 6) return out
    const parts = cut(0, long, 34)
    // a warehouse would be all shelves, and nobody can look at that many
    const skip = Math.max(1, Math.ceil((lanes * parts.length) / 72))
    const each = (s.w - 6) / lanes
    for (let i = 0; i < lanes; i += skip) for (const [a, b] of parts) {
      const l = b - a - (parts.length > 1 ? way : 0)
      if (l > 4) out.push({ kind: trade === 'clothes' ? 'rack' : 'shelf', x: -W + 3 + each * (i + 0.5), z: from - (a + b) / 2, w: deep, d: l, h: tall })
    }
    return out
  }
  if (trade === 'cinema' || trade === 'theater') {
    // rows that look at the far wall, with a way down the middle and along both sides
    const deep = trade === 'theater' ? Math.min(9, s.d * 0.2) : 0.6
    if (from - back > deep + 12) {
      out.push({ kind: 'screen', x: 0, z: back + deep / 2, w: Math.min(34, s.w - 6), d: deep, h: Math.min(12, s.high - 1.5) })
      const long = Math.min(22, W - 5)
      if (long > 4) for (let z = back + deep + 8; z < from - 2; z += 4.4) for (const k of [-1, 1]) if (out.length < 60) out.push({ kind: 'seats', x: k * (2 + long / 2), z, w: long, d: 2, h: 3, face: 180 })
      return out
    }
  }
  const [step, kind] = TABLES.includes(trade) ? [9, 'table' as const] : [12, 'seats' as const]
  for (let x = -W + 6; x < W - 5; x += step) for (let z = from - 1; z > back + 5; z -= step) if (out.length < 60 && roll() < 0.85) out.push(kind === 'table' ? { kind, x, z, w: 3, d: 3, h: 2.5 } : { kind, x, z, w: 6.5, d: 2, h: 3 })
  return out
}
/** A length in even parts that are not longer than so much. */
function cut(from: number, to: number, most: number): [number, number][] {
  const n = Math.max(1, Math.ceil((to - from) / most))
  return Array.from({ length: n }, (_, i) => [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n])
}
