/**
 * The inside of a gas station, in the size that the map gives: a kiosk with one shelf, a shop, or a travel stop with tables. All of them
 * have a counter with somebody behind it, fridges along the back, low shelves that one can look over, and a door for the staff. Most of
 * them are shallow, so the shelves begin right behind the windows, and not only behind the counter. Drawn in game/places/station.ts.
 */
import { cut, type Fixture, type Store } from './stores'

/** kiosk: hardly more than a counter. stop: with a kitchen table or two, for whoever is on the road all day. */
export type Kind = 'kiosk' | 'shop' | 'stop'
export const kindOf = (s: Pick<Store, 'w' | 'd'>): Kind => (s.w * s.d < 900 ? 'kiosk' : s.w * s.d > 3200 ? 'stop' : 'shop')
/** The door behind which the staff goes down to the storeroom: in the wall at the back, as far from the till as it gets. */
export const staffDoor = (s: Pick<Store, 'w' | 'door'>) => ({ u: (s.door.u > 0 ? 1 : -1) * (s.w / 2 - 3.9), w: 3.6, h: 7.2 })

/** How wide a shelf is, and how much room there is between two. */
const [SHELF, AISLE] = [2.6, 4.8]
/** What is along the walls sticks out so far, at most. */
const DEEP = 2.4
export function stationRoom(s: Store, seed: number): Fixture[] {
  const [W, back, kind] = [s.w / 2, -s.d + 1, kindOf(s)]
  const { u, w: gap } = s.door
  // the counter is on the side of the door that has more room, and close to the front where the whole shop is shallow
  const side = u > 0 ? -1 : 1
  const room = W - u * side - gap / 2 - 1.5
  const w = Math.max(3.5, Math.min(kind === 'stop' ? 12 : 9, room - 1))
  const at = -Math.min(kind === 'stop' ? 9 : 7.4, s.d * 0.5)
  const till: Fixture = { kind: 'till', x: u + side * (gap / 2 + 1.5 + w / 2), z: at, w, d: 2.4, h: 3 }
  const out = [till]
  // ---------- along the back ----------
  const staff = staffDoor(s)
  const [a, b] = staff.u < 0 ? [staff.u + 2.9, W - 0.8] : [-W + 0.8, staff.u - 2.9]
  // where the shop is too shallow for that, there are none behind whoever is at the counter: they have to get there
  const tight = at - 2.4 - 3.4 - (back + DEEP) < 0
  const [l0, r0] = tight ? [till.x - w / 2 - 1.5, till.x + w / 2 + 1.5] : [W, W]
  for (const [p0, q0] of [[a, Math.min(b, l0)], [Math.max(a, r0), b]]) if (q0 - p0 > 2.4) for (const [p, q] of cut(p0, q0, 16)) out.push({ kind: 'fridge', x: (p + q) / 2, z: back + DEEP / 2, w: q - p - 0.1, d: DEEP - 0.2, h: Math.min(7.4, s.high - 1.4) })
  /** As far back as anything may stand in the room. */
  const end = back + DEEP + AISLE
  // ---------- along the wall across from the counter ----------
  const far = -side
  const free = W - u * far - gap / 2
  const wall = far * (W - 0.7 - DEEP / 2)
  let edge = far * W
  if (free > 13 && -5 - end > 5) {
    const long = Math.min(kind === 'stop' ? 14 : 9, -4 - end)
    out.push({ kind: 'brew', x: wall, z: -4 - long / 2, w: DEEP, d: long, h: 3.1, face: far > 0 ? 90 : 270 })
    edge = far * (W - 0.7 - DEEP)
  }
  // ---------- tables at the window, for whoever stays ----------
  let front = -3.4
  if (kind === 'stop' && free > 34 && -s.d < -40) {
    for (let i = 0; i < 2; i++) out.push({ kind: 'table', x: edge - far * (AISLE + 2 + i * 8), z: -6.4, w: 3, d: 3, h: 2.5 })
    front = -12.4
  }
  // ---------- the shelves ----------
  const pitch = SHELF + AISLE
  /** Rows of them from one side to the other, between two depths. */
  const rows = (x0: number, x1: number, z0: number, z1: number) => {
    const n = Math.floor((x1 - x0 + AISLE) / pitch)
    if (n < 1 || z0 - z1 < 4) return
    const skip = Math.max(1, Math.ceil((n * Math.ceil((z0 - z1) / 22)) / 24))
    const slack = (x1 - x0 - (n * pitch - AISLE)) / (n + 1)
    for (let i = 0; i < n; i += skip) for (const [p, q] of cut(0, z0 - z1, 22)) {
      const long = q - p - (q < z0 - z1 - 0.1 ? AISLE : 0)
      if (long >= 4) out.push({ kind: 'gondola', x: x0 + slack + SHELF / 2 + i * (pitch + slack), z: z0 - p - long / 2, w: SHELF, d: long, h: 4.5 })
    }
  }
  const beside = u + far * (gap / 2 + 1.6)
  const inner = edge - far * (edge === far * W ? 0.8 : AISLE)
  if (far > 0) rows(beside, inner, front, end)
  else rows(inner, beside, front, end)
  // behind whoever is at the counter, and in line with the door, as far as there is room
  const behind = at - 2.4 - 2 - AISLE
  const [l, r] = [Math.min(side * (W - 0.8), beside), Math.max(side * (W - 0.8), beside)]
  rows(l + (side < 0 ? 0 : AISLE), r - (side < 0 ? AISLE : 0), behind, end)
  // ---------- at the end of the counter: today's papers, and ice by the bag ----------
  const spot = till.x + side * (w / 2 + 2.6)
  if (side * spot + 1.6 < W - 0.6) out.push({ kind: seed % 2 && kind !== 'kiosk' ? 'chest' : 'papers', x: spot + side * 0.2, z: -2, w: 2.8, d: 1.8, h: seed % 2 && kind !== 'kiosk' ? 3.2 : 4.4 })
  return out
}
