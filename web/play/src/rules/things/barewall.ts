/**
 * Whether somebody could draw a door on a wall: flat, bare, as high and wide as a door, with room to step back from it. chalk.ts asks for
 * the wall in front of whoever holds the chalk, and starters.quests.test.ts whether every home we give away has one.
 */
import { type House, turned } from '../home/house'
import type { Thing } from '../home/placing'
import { air, push, support } from '../play/walk'

export type Spot = { x: number; y: number; z: number; /** Degrees clockwise; at 0 it looks to +z. */ turn: number }
/** Of the door, in feet. */
export const [WIDE, HIGH] = [4.6, 7.4]
const NEAR = 7

/** The doors of a home, as things on its walls: a shut one is as flat as a wall, and somebody will want to use it.
 *  As thick as the wall they hang in the middle of, or they would count as what is on its other side. at: where the home stands. */
export const doorsOf = ({ DOORS }: Pick<House, 'DOORS'>, at: { x: number; z: number; turn: number } = { x: 0, z: 0, turn: 0 }): Thing[] =>
  DOORS.map((d) => { const [x, z] = turned(at.x, at.z, at.turn, turned(d.x, d.z, d.closed, [d.width / 2, 0])); return { kind: 'door', x, y: d.y, z, w: d.width, d: 0.9, h: d.high, turn: d.closed + at.turn } })
/** How far it is to a wall that way, to a hair. */
function reach(x: number, y: number, z: number, u: number, v: number, most: number): number | null {
  for (let k = 0; k < most; k += 0.12) {
    if (air(x + u * k, y, z + v * k)) continue
    let [a, b] = [Math.max(0, k - 0.12), k]
    for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (air(x + u * m, y, z + v * m)) a = m; else b = m }
    return (a + b) / 2
  }
  return null
}
/** Whether a door fits on the wall in front of somebody, and where, or why not. home: how the house is turned. */
export function fit(x: number, z: number, floor: number, yaw: number, things: Thing[], home: number): { at: Spot | null; why: string } {
  const no = (why: string) => ({ at: null, why })
  const [u, v] = [-Math.sin(yaw), -Math.cos(yaw)]
  const [p, q] = [Math.cos(yaw), -Math.sin(yaw)]
  const [l, m, r] = [-0.5, 0, 0.5].map((k) => reach(x + p * k, floor + 5, z + q * k, u, v, NEAR))
  if (m === null) return no('')
  if (l === null || r === null || Math.abs(l + r - 2 * m) > 0.06 || Math.abs(l - r) > 1.4) return no('it needs a flat piece of wall')
  // along the wall to the right, and out of it
  const [a, b] = [p + u * (r - l), q + v * (r - l)]
  const n = Math.hypot(a, b)
  let turn = (Math.atan2(-b, a) * -180) / Math.PI
  // the front looks back at whoever draws
  const face = turned(0, 0, turn, [0, 1])
  if (face[0] * u + face[1] * v > 0) turn += 180
  const own = turn - home
  if (Math.abs(own - Math.round(own / 45) * 45) < 3) turn = home + Math.round(own / 45) * 45
  const [ox, oz] = turned(0, 0, turn, [0, 1])
  const [cx, cz] = [x + u * m, z + v * m]
  if (n < 0.1) return no('')
  for (const s of [-2.35, -1.2, 0, 1.2, 2.35]) {
    const [wx, wz] = [cx - oz * s, cz + ox * s]
    for (const h of [0.8, 3.6, 7]) {
      if (!air(wx + ox * 0.3, floor + h, wz + oz * 0.3)) return no('something is in the way')
      if (air(wx - ox * 0.12, floor + h, wz - oz * 0.12)) return no(h > 6 ? 'the wall is too low here' : 'the wall is too narrow here')
    }
    const [fx, fz] = [wx + ox * 1.6, wz + oz * 1.6]
    if (Math.abs(support(fx, fz, floor + 0.4) - floor) > 0.3) return no('the floor is not level here')
    if (Math.abs(s) > 2) continue
    const w = { x: fx, y: floor, z: fz }
    push(w, () => false, 0.7)
    if (Math.hypot(w.x - fx, w.z - fz) > 0.05) return no('something is in the way')
  }
  // nor over a picture or a shelf
  for (const t of things) {
    if (t.y + t.h < floor + 0.4 || t.y > floor + HIGH) continue
    const [dx, dz] = [t.x - cx, t.z - cz]
    const [out, along] = [dx * ox + dz * oz, Math.abs(-dx * oz + dz * ox)]
    const c = Math.abs(Math.cos(((t.turn - turn) * Math.PI) / 180))
    const deep = (t.d * c + t.w * (1 - c)) / 2
    // what is on the other side of the wall is in nobody's way
    if (out + deep > -0.1 && Math.abs(out) < 0.6 + deep && along < WIDE / 2 + (t.w * c + t.d * (1 - c)) / 2) return no('something hangs there, or stands there')
  }
  return { at: { x: cx, y: floor, z: cz, turn }, why: '' }
}
/** A bare wall, as close as can be to where the chalk was, for whoever sees none. home: how the house is turned. In a house full of
 *  furniture that takes most of a second, so it stops after each place, and the game goes on with it in the next picture. */
export function* seeking(things: Thing[], home: number): Generator<undefined, Spot | null> {
  let tight: Spot | null = null
  // furniture stands close together, and around each of it are mostly the same places
  const tried = new Set<string>()
  const of = (...kinds: string[]) => things.filter((t) => kinds.includes(t.kind))
  const all = [...of('toolchest', 'garagedoor', 'mower', 'toteshelf', 'workbench', 'garagedesk'), ...of('dryer', 'washer', 'sofa', 'table', 'desk', 'bed'), ...of('fridge', 'stove', 'bookcase', 'dresser', 'piano', 'tv', 'chair', 'plant')]
  for (const t of all) for (const far of [3, 6, 9, 13]) for (let i = 0; i < 12; i++) {
    const [x, z] = [t.x + Math.cos(i * 0.524) * far, t.z + Math.sin(i * 0.524) * far]
    if (Math.abs(support(x, z, t.y + 0.6) - t.y) > 0.5 || !air(x, t.y + 5, z)) continue
    // on this side of every wall
    let free = true
    for (let k = 0.1; k < 1 && free; k += 0.08) free = air(t.x + (x - t.x) * k, t.y + 6.6, t.z + (z - t.z) * k)
    if (!free) continue
    const floor = support(x, z, t.y + 0.6)
    const place = [x / 1.5, floor, z / 1.5].map(Math.round).join()
    if (tried.has(place)) continue
    tried.add(place)
    yield
    for (let k = 0; k < 4; k++) { const { at } = fit(x, z, floor, ((-home - k * 90) * Math.PI) / 180, things, home); if (at && roomy(at)) return at; tight ??= at }
  }
  return tight
}
/** All of it at once. */
export function seek(things: Thing[], home: number): Spot | null {
  const search = seeking(things, home)
  for (;;) { const { done, value } = search.next(); if (done) return value }
}
/** Whether there is room to step back and look at it: not where a car is parked right in front. */
export function roomy(at: Spot) {
  const [u, v] = turned(0, 0, at.turn, [0, 1])
  return [2.6, 4, 5.4].every((k) => { const w = { x: at.x + u * k, y: at.y, z: at.z + v * k }; const [x, z] = [w.x, w.z]; push(w, () => false, 0.9); return Math.hypot(w.x - x, w.z - z) < 0.05 })
}
