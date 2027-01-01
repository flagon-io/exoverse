/**
 * Downstairs, in feet: a cavern miles across, and in it a shaft with one side missing. Rings go down it like the seats of a theater, the stage is a sea of
 * lava, and somebody sleeps on it. Below all of that is a well, and in the well it is cold.
 * All of the ground is one sheet here, so that a test can walk down it without a screen: `bottom` says how high it is, `keep` where one can't go.
 */
import type { Point } from '../home/plan'

/** What the rings go around. One arrives far off to +z of it, which is angle 0. */
export const HEART: Point = [0, -1720]
export const spot = (a: number, r: number): Point => [HEART[0] + Math.sin(a) * r, HEART[1] + Math.cos(a) * r]
/** The angle and the distance of a spot, seen from the middle. */
export const polar = (x: number, z: number): [a: number, r: number] => [Math.atan2(x - HEART[0], z - HEART[1]), Math.hypot(x - HEART[0], z - HEART[1])]

/** From the highest down: how far from the middle, and how high. `sin` is what one has to have done to stay there. */
export const RINGS = [
  { id: 'gate', name: 'Reception', from: 1300, to: 1440, y: -100, sin: 'everybody' },
  { id: 'wood', name: 'Callback Wood', from: 1165, to: 1300, y: -170, sin: 'said they would call back' },
  { id: 'river', name: 'Exact Change', from: 1030, to: 1165, y: -240, sin: 'paid in coins, at the front of a long line' },
  { id: 'wind', name: 'Open Plan', from: 905, to: 1030, y: -305, sin: 'left the door open' },
  { id: 'feast', name: 'All You Can Eat', from: 785, to: 905, y: -370, sin: 'took the last one and left the box' },
  { id: 'iron', name: 'Head Office', from: 640, to: 785, y: -440, sin: 'could have sent an email' },
] as const
export type RingId = (typeof RINGS)[number]['id'] | 'ice'
export const ring = (id: RingId) => RINGS.find((r) => r.id === id)!
/** The lava, and how low it is under it. */
export const LAVA = -510
const DEEP = LAVA - 14
/** Rock one can't walk on. */
const ROCK = 420
/** The rings go on around the cavern, but one only gets as far as the two falls that come down through all of them. */
export const FALLS = { from: 0.735, to: 0.79 }
export const REACH = FALLS.from
/** Where the cliffs end, and the sea is open. */
export const OPEN = 2.1

export const PLATEAU = { wide: 62, front: 46, back: 0, y: 0 }
export const STEPS = { wide: 44, from: 0, to: -208 }
export const COURT = { wide: 150, y: RINGS[0].y }
/** The gate: where it stands, and how wide the way through is, from the middle. */
export const GATE = { z: -284, open: 64, deep: 16 }

/** Down along the cliff, each from the ring it is named after. a: where it begins, way: to which side it goes. */
export const WIDE = 18
const LANDING = 16
export const STAIRS = ([[0.1, 1], [0.02, -1], [0.07, 1], [0, -1], [0.08, 1]] as const).map(([a, way], i) => {
  const [top, low] = [RINGS[i], RINGS[i + 1]]
  const mid = top.from - WIDE / 2
  return { a, way, r: top.from, top: top.y as number, low: low.y as number, landing: LANDING / mid, long: ((top.y - low.y) * 2) / mid }
})
/** The river, between its banks, and what one gets over it on when one has no change: drawers that somebody sank in it. */
export const RIVER = { from: 1075, to: 1120, y: -244, bed: -250, ford: { a: -0.15, w: 9, y: -241.4 }, ferry: { a: 0.01, w: 9 } }
/** One table. Where it lets one through, and how high it is. */
export const TABLE = { from: 838, to: 850, high: 3.4, ends: 0.66, gaps: [[-0.17, -0.13], [0.035, 0.075], [0.3, 0.33], [-0.42, -0.39]] as const }
/** The backbone of somebody who was here before anybody: from the last ring to the well. */
export const SPINE = { wide: 9, from: 640, to: 200, skull: 330 }
export const spineAt = (r: number) => { const u = Math.max(0, Math.min(1, (SPINE.from - r) / (SPINE.from - SPINE.to))); return -440 - 40 * u + 24 * Math.sin(u * Math.PI) }
/** It stands in the lava and is cold. The way down goes around the inside of it. */
export const WELL = { rim: 200, r: 172, floor: 152, y: -480, ice: -580, a: 0.26, landing: 0.16, long: 1.5 }

const RAIL = 3.6
const STEP = 2.2
const between = (v: number, a: number, b: number) => v >= a && v <= b

/** How high the ground is. There is only ever one floor. */
export function bottom(x: number, z: number): number {
  if (Math.abs(x) <= PLATEAU.wide && between(z, PLATEAU.back, PLATEAU.front)) return PLATEAU.y
  if (Math.abs(x) <= STEPS.wide && between(z, STEPS.to, STEPS.from)) return (COURT.y * (STEPS.from - z)) / (STEPS.from - STEPS.to)
  const [a, r] = polar(x, z)
  if (r > RINGS[0].to) return z <= STEPS.to && z > -400 && Math.abs(x) <= COURT.wide ? COURT.y : Math.abs(a) < OPEN && r < 2600 ? ROCK : DEEP
  if (r <= WELL.rim) {
    if (r >= WELL.r) return WELL.y
    if (r < WELL.floor) return WELL.ice
    const u = (a - WELL.a) / WELL.long
    return u < 0 ? (a >= WELL.a - WELL.landing ? WELL.y : WELL.ice) : u < 1 ? WELL.y + (WELL.ice - WELL.y) * u : WELL.ice
  }
  if (r < SPINE.from) return Math.abs(x) <= SPINE.wide && z > HEART[1] ? spineAt(r) : DEEP
  if (Math.abs(a) > OPEN || between(Math.abs(a), FALLS.from, FALLS.to)) return DEEP
  const i = RINGS.findIndex((o) => r >= o.from)
  const s = STAIRS[i - 1]
  if (s && r >= s.r - WIDE) {
    const u = (a - s.a) * s.way
    if (between(u, -s.landing, 0)) return s.top
    if (between(u, 0, s.long)) return s.top + ((s.low - s.top) * u) / s.long
  }
  const y = RINGS[i].y
  if (i === 2 && between(r, RIVER.from, RIVER.to)) return Math.abs(a - RIVER.ford.a) * r < RIVER.ford.w / 2 ? RIVER.ford.y : RIVER.bed
  if (i === 4 && between(r, TABLE.from, TABLE.to) && Math.abs(a) < TABLE.ends && !TABLE.gaps.some(([p, q]) => between(a, p, q))) return y + TABLE.high
  return y
}

const AROUND = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const
/** Whether somebody can be there with their feet at y: not inside of anything, and not past a rail unless they are over it. */
function free(a: number, r: number, y: number, wide: number) {
  for (const [i, j] of AROUND) if (bottom(...spot(a + (i * wide) / r, r + j * wide)) > y + STEP) return false
  for (const [i, j] of AROUND) {
    const [b, d] = [a + (i * wide) / r, r + j * wide]
    if (bottom(...spot(b, d)) >= y - RAIL) continue
    // it goes down here. That is only a rail for whoever comes from the edge of it
    for (const [k, l] of AROUND) { const h = bottom(...spot(b + (k * 4) / d, d + l * 4)); if (h > y - RAIL && h < y + STEP) return false }
  }
  return true
}
/** Where one ends up who walks there with their feet at y: this side of rails and cliffs, by the shortest way out. */
export function keep(x: number, z: number, y: number, wide: number): Point {
  const [a, r] = polar(x, z)
  if (r < 6 || free(a, r, y, wide)) return [x, z]
  let best: Point | null = null
  let least = 7
  const turn = Math.PI / 4
  for (let i = 0; i < 8; i++) {
    const [u, v] = [Math.cos(i * turn), Math.sin(i * turn)]
    const at = (d: number) => [a + (u * d) / r, r + v * d] as const
    let d = 0.3
    while (d < least && !free(...at(d), y, wide)) d += 0.3
    if (d >= least) continue
    let [no, yes] = [d - 0.3, d]
    for (let k = 0; k < 5; k++) { const m = (no + yes) / 2; if (free(...at(m), y, wide)) yes = m; else no = m }
    if (yes < least) [least, best] = [yes, spot(...at(yes))]
  }
  return best ?? [x, z]
}
/** Where somebody is put down again who was fished out of the lava, or out of the river. */
export function ashore(x: number, z: number): Point {
  const [a, r] = polar(x, z)
  const side = Math.max(-REACH + 0.05, Math.min(REACH - 0.05, a))
  if (r > 1000) return spot(side, r > (RIVER.from + RIVER.to) / 2 ? 1130 : 1064)
  return r < 420 ? spot(0, 186) : spot(side, 656)
}
/** Which ring that is, for signs, sounds and the wind. */
export function ringAt(x: number, z: number, y: number): RingId | null {
  const [, r] = polar(x, z)
  if (r < WELL.rim && y < WELL.y - 20) return 'ice'
  return RINGS.find((o) => r >= o.from && r <= o.to && Math.abs(y - o.y) < 60)?.id ?? null
}

type Place = { at: Point; y: number; face: number; from: Point }
const place = (at: Point, face: number, off = 6): Place => { const from: Point = [at[0] - Math.sin(face) * off, at[1] - Math.cos(face) * off]; return { at, y: bottom(...at), face, from } }
/** Looks to the middle, or away from it. */
const inward = (a: number) => a
const outward = (a: number) => a + Math.PI
/** Where red goes: the place, and the spots in it that a story needs. face: which way they look, as with everybody. */
export const DOWN = {
  space: 'below', site: 'downstairs',
  /** Who is at the desk under the gate, and where one stands to talk to them. */
  reception: place([0, -300], Math.PI, 10),
  /** The machine that has only ever printed one number. */
  numbers: place([-30, -262], Math.PI, 4.5),
  /** Whoever has been next since there was a next. */
  next: place([24, -268], Math.PI - 0.4, 5),
  /** A telephone in the wood that rings for somebody. */
  phone: place(spot(0.13, 1232), outward(0.13), 5),
  /** The ferry, on this side of it. */
  ferry: place(spot(RIVER.ferry.a, 1127), outward(RIVER.ferry.a), 5),
  /** Who sees to it that the wind doesn't drop. */
  bellows: place(spot(-0.2, 965), Math.PI / 2 - 0.2, 6),
  feast: place(spot(-0.06, 834), inward(-0.06), 5),
  meeting: place(spot(0.13, 700), outward(0.13), 6),
  /** The head of complaints, at the very bottom, at a window in the ice. */
  complaints: place(spot(Math.PI, 138), Math.PI, 7),
  /** The shelf where one can leave something. */
  shelf: place(spot(-2.2, 134), -2.2, 7),
  /** What one takes home. */
  ember: place(spot(2.5, 122), 2.5, 7),
  /** The way back up, there and here. */
  lift: place(spot(-1.2, 134), -1.2, 7),
  out: place([0, 36], 0, 6),
} as const

/** The line: from the desk out through the gate, across the court and up the stairs again. Everybody in it stands beside the way and not on it. */
export function line(apart: number): { x: number; y: number; z: number; face: number }[] {
  const way: Point[] = [[14, -288], [14, -246], [34, -240], [34, -222], [-34, -218], [-34, -200], [-36, 2]]
  const ends = way.map(() => 0)
  for (let i = 1; i < way.length; i++) ends[i] = ends[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1])
  const all: ReturnType<typeof line> = []
  for (let d = 0, i = 1; d < ends[ends.length - 1]; d += apart) {
    while (ends[i] < d) i++
    const [a, b] = [way[i - 1], way[i]]
    const k = (d - ends[i - 1]) / (ends[i] - ends[i - 1])
    const [x, z] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
    all.push({ x, y: bottom(x, z), z, face: Math.atan2(b[0] - a[0], b[1] - a[1]) })
  }
  return all
}
