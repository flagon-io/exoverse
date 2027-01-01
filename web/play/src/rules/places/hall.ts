/**
 * The room that comes in crates, in Antarctica: where everything of it lies and stands, which edge goes with which, what the wind does, and
 * where the penguin walks. In feet, in the frame of its landmark: the sea is at the back (-z), and one comes from the front. The words
 * are in assembly.ts, and what it looks like is in game/places/assembly.
 */
import { BUILD, DELEGATES, fits } from '../story/assembly'
import { rect } from '../home/house'
import type { Point } from '../home/plan'

const { sin, cos, PI, hypot, atan2, min, max } = Math
/** The floor: how high it is, and how far it goes. The walls stand on a circle inside of that. */
export const [DECK, WIDE, ROUND, WALL] = [0.5, 15, 13.6, 8.6]
/** The way a wall looks, out from the middle: the first gap is in front, and they go around from there over the right. */
export const gapAt = (i: number) => { const a = (i * PI) / 3; return { x: sin(a) * ROUND, z: cos(a) * ROUND, a } }

// ---------- six walls ----------
export type Wall = 'wall1' | 'wall2' | 'wall3' | 'wall4' | 'wall5' | 'wall6'
export const WALLS = BUILD.flatMap((b) => (b.id.startsWith('wall') ? [b.id as Wall] : []))
/** What is cut into the foot of a wall, and into the floor under a gap: each of the three twice, across from each other. */
export const KEYS = ['round', 'square', 'pointed'] as const
export const keyOf = (w: Wall) => (Number(w[4]) - 1) % 3
export const goesInto = (w: Wall, gap: number) => keyOf(w) === gap % 3
export type Gaps = (Wall | null)[]
export const NONE: Gaps = [null, null, null, null, null, null]
/** For whoever comes back halfway: so many walls stand, each where it goes. */
export const standing = (n: number): Gaps => { const out = [...NONE]; for (const w of WALLS.slice(0, n)) out[out.findIndex((o, i) => !o && goesInto(w, i))] = w; return out }
/** Where each of them lies until somebody comes for it: on a rack, one behind the other. */
export const lies = (w: Wall): [x: number, z: number] => { const n = Number(w[4]) - 1; return [-27 - (n % 3) * 3.4, 19 - Math.floor(n / 3) * 13] }
/** What one can't walk through where a wall stands, in the frame of the place. The door is open. */
export function wallSolids(gaps: Gaps): { outline: Point[]; low: number; high: number }[] {
  return gaps.flatMap((w, i) => {
    if (!w) return []
    const [a, half] = [gapAt(i).a, PI / 6]
    const piece = (from: number, to: number, low = DECK, high = DECK + WALL) => ({ outline: [[from, ROUND - 0.2], [to, ROUND - 0.2], [to, ROUND + 0.3], [from, ROUND + 0.3]].map(([b, r]): Point => [sin(b) * r, cos(b) * r]), low, high })
    const steps = (from: number, to: number) => Array.from({ length: 3 }, (_, k) => piece(from + ((to - from) * k) / 3, from + ((to - from) * (k + 1)) / 3))
    return w === 'wall1' ? [...steps(a - half, a - 0.17), ...steps(a + 0.17, a + half)] : steps(a - half, a + half)
  })
}
/** The wind comes down from the land and over the sea, in gusts. In feet a second, and how hard it blows, from 0 to 1. */
export function wind(t: number): { x: number; z: number; hard: number } {
  const hard = max(0, 0.45 + 0.35 * sin(t * 0.7) + 0.3 * sin(t * 1.9 + 1))
  return { x: 2.6 * hard, z: -0.9 * hard, hard: min(1, hard) }
}
/** Where a wall ends up that somebody has let go of: against a drift, downwind. */
export const DRIFT: Point = [27, 9]
/** One step of the way there. */
export function slides(at: Point, seconds: number): Point {
  const [dx, dz] = [DRIFT[0] - at[0], DRIFT[1] - at[1]]
  const far = hypot(dx, dz)
  if (far < 0.05) return DRIFT
  const go = min(far, 9 * seconds)
  // around the hall, and never through it
  let [x, z] = [at[0] + (dx / far) * go, at[1] + (dz / far) * go]
  const r = hypot(x, z)
  if (r < WIDE + 5) { const a = atan2(x, z); const k = (WIDE + 5) / max(r, 0.01); [x, z] = r < 0.5 ? [WIDE + 5, 0] : [sin(a) * r * k + 0.02 * k, cos(a) * r * k] }
  return [x, z]
}

// ---------- the table ----------
export const TABLE = { r: 4.3, hole: 0.95, high: 2.9 + DECK, stand: 6.3 }
/** The middle of a place at it. One comes in by the front, so the first is there. */
export const placeAt = (i: number, r = TABLE.stand) => { const a = (i * 2 * PI) / 9; return { x: sin(a) * r, z: cos(a) * r, a } }
/** How far a crooked edge is off its line, from the hole (0) to the rim (1), in feet: three shapes, each once, twice or three times. */
export function crook(edge: number, t: number): number {
  const [shape, many] = [edge % 3, 1 + Math.floor(edge / 3)]
  if (t <= 0.12 || t >= 0.9) return 0
  const k = ((t - 0.12) / 0.78) * many
  const p = k - Math.floor(k)
  const s = shape === 0 ? sin(p * PI) : shape === 1 ? (p > 0.2 && p < 0.8 ? 0.9 : 0) : 1 - Math.abs(p * 2 - 1)
  return s * 0.42
}
/** The outline of a piece, seen from above, with its middle straight ahead of whoever holds it: x to the right, y away from the middle of the table. */
export function wedge(i: number): Point[] {
  const edge = (n: number, side: number): Point[] => Array.from({ length: 41 }, (_, k) => {
    const t = k / 40
    const r = TABLE.hole + (TABLE.r - TABLE.hole) * t
    const [s, c] = [sin((side * PI) / 9), cos((side * PI) / 9)]
    const off = crook(n, t)
    // both neighbors have the same line, bent the same way around the table
    return [s * r + c * off, c * r - s * off]
  })
  const arc = Array.from({ length: 7 }, (_, k): Point => { const a = -PI / 9 + ((k + 0.5) / 7) * ((2 * PI) / 9); return [sin(a) * TABLE.r, cos(a) * TABLE.r] })
  return [...edge((i + 8) % 9, -1), ...arc, ...edge(i, 1).reverse()]
}
export type Places = (string | null)[]
export const EMPTY: Places = Array.from({ length: 9 }, () => null)
/** Which places are worth trying: any for the first, and then only next to one that is there. */
export const nextTo = (all: Places) => all.flatMap((p, i) => (p || (all.some((o) => o) && !all[(i + 1) % 9] && !all[(i + 8) % 9]) ? [] : [i]))
/** For whoever comes back halfway. */
export const laid = (n: number): Places => DELEGATES.map((d, i) => (i < n ? d.id : null))
/** Who goes there, for whoever has asked everybody already. */
export const whoFits = (all: Places, at: number) => DELEGATES.find((d) => fits(all, d.id, at))?.id ?? null

// ---------- what stands around ----------
/** Where the crate stands that one climbs out of, and what one looks at then. */
export const ARRIVE = { land: [12, 66] as Point, look: [0, 0] as Point, door: [12, 73, 180] as [number, number, number] }
export const SPOTS = {
  heater: [6.4, -8.6], stove: [-7, -8], kettle: [-22, -9], heap: [-23, -17], board: [9.6, 5.4], sheet: [-7, 20.4],
  hark: [-9.4, 5.4], left: [3.4, 8.4], screw: [21, -12], bench: [17, -25], sled: [24, -29], lampshade: [0, 0],
} satisfies Record<string, Point>
export const SNOWS = 3
export const CRATES: [x: number, z: number, w: number, h: number, d: number, turn: number][] = [
  [22, 24, 5, 4, 4, 12], [27.4, 22, 4, 3.4, 4, -8], [23.4, 23.8, 3.4, 3, 3, 30], [-20, 30, 6, 3.6, 4, 8], [-14, 34, 3.6, 3, 3.6, -20], [-24, -7, 3.4, 3, 3.4, 14], [21.6, -10, 3, 1.7, 2.4, 20], [16, -25, 3.4, 1.7, 2.6, -14], [20, -26.4, 3.4, 1.7, 2.6, 8], [33, -2, 5, 5, 5, 22], [31, 4.6, 3.6, 2.6, 3.6, -12], [-36, -4, 5, 4.4, 5, -9],
]
export const crateSolids = () => CRATES.map(([x, z, w, h, d, turn]) => ({ outline: rect(x - w / 2, z - d / 2, w, d).map(([u, v]): Point => { const a = (turn * PI) / 180; const [p, q] = [u - x, v - z]; return [x + p * cos(a) - q * sin(a), z + p * sin(a) + q * cos(a)] }), low: 0, high: h }))

// ---------- on foot ----------
/** Which way the door is, or the gap that is going to be it. */
export const doorOf = (gaps: Gaps) => { const i = gaps.indexOf('wall1'); return gapAt(i >= 0 ? i : gaps[0] ? 3 : 0).a }
const slack = (a: number) => atan2(sin(a), cos(a))
/** From one spot to another around something round in the middle, r wide. */
function past(from: Point, to: Point, r: number): Point[] {
  const [dx, dz] = [to[0] - from[0], to[1] - from[1]]
  const k = max(0, min(1, -(from[0] * dx + from[1] * dz) / (dx * dx + dz * dz || 1)))
  if (hypot(from[0] + dx * k, from[1] + dz * k) >= min(r, hypot(...from), hypot(...to)) - 0.05) return [to]
  const a = atan2(...from)
  const by = slack(atan2(...to) - a)
  const n = max(1, Math.round(Math.abs(by) / 0.35))
  return [...Array.from({ length: n + 1 }, (_, i): Point => { const b = a + (by * i) / n; return [sin(b) * r, cos(b) * r] }), to]
}
/** How somebody walks who doesn't go through walls, and not over the table either: through the door, if there is one between the two. */
export function route(from: Point, to: Point, door: number): Point[] {
  const [a, b] = [hypot(...from) < ROUND, hypot(...to) < ROUND]
  const at = (r: number): Point => [sin(door) * r, cos(door) * r]
  const [near, off] = [8.6, WIDE + 3.5]
  if (a === b) return past(from, to, a ? near : off)
  return a ? [...past(from, at(11), near), at(off), ...past(at(off), to, off)] : [...past(from, at(off), off), at(11), ...past(at(11), to, near)]
}

// ---------- the penguin ----------
/** It walks past twice, looks, comes, puts it down, takes a pebble, and goes. to: where it is by then. */
type Leg = { till: number; to: Point; does: 'walk' | 'look' | 'bow' }
const [SX, SZ] = SPOTS.screw
export const PENGUIN: Leg[] = [
  { till: 5, to: [SX + 2, SZ - 13], does: 'walk' }, { till: 6.6, to: [SX + 2, SZ - 13], does: 'look' }, { till: 9.5, to: [SX - 9, SZ - 10], does: 'walk' }, { till: 13, to: [SX + 5, SZ - 8], does: 'walk' }, { till: 15, to: [SX + 5, SZ - 8], does: 'look' },
  { till: 18.6, to: [SX + 0.4, SZ - 4.6], does: 'walk' }, { till: 20, to: [SX + 0.4, SZ - 4.6], does: 'look' }, { till: 22, to: [SX + 0.4, SZ - 4.6], does: 'bow' }, { till: 24, to: [SX - 0.6, SZ - 4.8], does: 'bow' }, { till: 32, to: [SX + 20, SZ - 34], does: 'walk' },
]
export const HOME: Point = [SX + 24, SZ - 30]
/** When the screw lies there. */
export const GIVEN = 22
export function penguinAt(t: number): { x: number; z: number; yaw: number; does: Leg['does'] | 'stand'; pace: number } {
  let [from, was] = [HOME, 0]
  for (const l of PENGUIN) {
    if (t < l.till) {
      const k = max(0, (t - was) / (l.till - was))
      const [dx, dz] = [l.to[0] - from[0], l.to[1] - from[1]]
      const far = hypot(dx, dz)
      return { x: from[0] + dx * k, z: from[1] + dz * k, yaw: l.does === 'walk' ? atan2(-dx, -dz) : atan2(-(SX - l.to[0]), -(SZ - l.to[1])), does: l.does, pace: l.does === 'walk' ? far / (l.till - was) : 0 }
    }
    ;[from, was] = [l.to, l.till]
  }
  return { x: from[0], z: from[1], yaw: 2, does: 'stand', pace: 0 }
}
export const COUNT = ['One', 'Two', 'Three'] as const
/** When somebody presses, counted from the beginning of the count, next to when three is said. */
export const onThree = (late: number, together: number) => Math.abs(late) <= together / 2 + 0.1
