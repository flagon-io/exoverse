/**
 * The plan of the Colosseum, in feet: x along its long axis, z to the front, and north at the back. 617 by 512 feet outside, 159 high, eighty
 * arches around, and an arena of 272 by 158. A spot in it is said by its bay, from 0 to 80 around, and by how far in it is from the outer face.
 * What it looks like, and what one bumps into, is made from this in scene/earth/famous/colosseum.ts and colosseum-deep.ts.
 */
import { FORUM_CLEAR } from './forum'
import type { Point } from '../home/plan'

export const BAYS = 80
/** Bay 0 has its middle on the long axis, to the right; bay 20 looks to the front, 40 to the left and 60 to the north. */
const angle = (u: number) => ((u - 0.5) / BAYS) * Math.PI * 2
/** How far in the arena begins. */
export const RIM = 172
const [A, B, ROUND] = [308, 256, 177 / 172]
/** The ring that lies so far in, at an angle. */
export const oval = (a: number, d: number): Point => [Math.cos(a) * (A - d), Math.sin(a) * (B - d * ROUND)]
/** A spot by its bay and depth. Each bay is straight, as somebody has to build it. */
export function at(u: number, d: number): Point {
  const [i, f] = [Math.floor(u), u - Math.floor(u)]
  const a = oval(angle(i), d)
  if (f < 1e-9) return a
  const b = oval(angle(i + 1), d)
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
}
/** Which bay a spot is in, and how far in it is. */
export function whereIn(x: number, z: number): [u: number, d: number] {
  let [low, high] = [-400, 254]
  for (let i = 0; i < 18; i++) {
    const d = (low + high) / 2
    if ((x / (A - d)) ** 2 + (z / (B - d * ROUND)) ** 2 > 1) high = d
    else low = d
  }
  const u = (Math.atan2(z / (B - low * ROUND), x / (A - low)) / (Math.PI * 2)) * BAYS + 0.5
  return [((u % BAYS) + BAYS) % BAYS, low]
}

// ---------- the rings, from the outside in ----------
/** The floors, and the tops of the storeys: three of arches, and one with small windows. */
export const LEVELS = [0, 35, 74, 112, 158]
/** How high everything on the ground lies, so that the lawn stays under it. */
export const FLOOR = 0.12
/** The outer wall, the corridor behind it, the second wall, its corridor, the third wall, and what lies under the seats. */
export const RINGS = { wall: 8, first: 24, second: 31, inner: 45, third: 51, landing: 91, edge: 105, low: 106, lowEnd: 118, podium: 155, rail: 169 }
/** The outer wall only stands to the north: thirty-three bays of it. */
export const [TALL0, TALL1] = [44, 76]
export const tall = (i: number) => i >= TALL0 && i <= TALL1
/** How high it still stands in each bay. */
export const crest = (i: number) => (!tall(i) ? 0 : i === TALL0 || i === TALL1 ? 74 : i === TALL0 + 1 || i === TALL1 - 1 ? 112 : 158)
/** Where the upper storey behind it has come down as well. */
export const fallen = (i: number) => (i >= 8 && i <= 15) || (i >= 25 && i <= 34)
/** The two gates at the ends of the arena: three bays wide, from the lowest corridor on. */
export const isGate = (i: number) => [79, 0, 1, 39, 40, 41].includes(i)
/** What is behind a bay, over the passage that leads through each: a way to the landing, twice over, stairs up to it from the ground, or stairs from there to the top. */
export type Bay = 'way' | 'up' | 'top' | 'shut'
export const bayOf = (i: number): Bay => (i % 4 === 0 ? 'way' : i % 16 === 6 ? 'top' : i % 4 === 2 ? 'up' : 'shut')
/** The bays with stairs that go down: on the short axis, to the north and to the south. */
export const DOWN = [20, 60]
/** How high the seats are, over and under the landing that goes all the way around. */
export const upper = (d: number) => 74 - ((d - RINGS.third) * 28) / (RINGS.landing - RINGS.third)
export const lower = (d: number) => 33 - ((d - RINGS.edge) * 20) / (RINGS.podium - RINGS.edge)

// ---------- the numbers over the arches ----------
/** The number of a bay. The four gates on the axes never had one: whoever used those knew the way. */
export const numberOf = (i: number) => (i === 60 ? null : i < 60 ? i - 21 : i - 22)
export const bayFor = (n: number) => (n < 39 ? n + 21 : n + 22)
/** The numbers that can still be read: XXIII to LIIII, on the tall side. */
export const GATES = Array.from({ length: 32 }, (_, k) => { const number = 23 + k; const [x, z] = at(bayFor(number) + 0.5, 0); return { number, x, z } })
/** The blocks of the lowest row on both sides of the way in from gate LII, and the bays they are in. */
export const SEATS = [5, 6, 7, 8, 9].map((number, i) => ({ number, bay: 78 - i * 2 }))
/** The way they wrote them: four strokes for a four. */
export const roman = (n: number) => 'L'.repeat(Math.floor(n / 50)) + 'X'.repeat(Math.floor((n % 50) / 10)) + 'V'.repeat(Math.floor((n % 10) / 5)) + 'I'.repeat(n % 5)

// ---------- under the arena ----------
/** The two floors down there. */
export const [HALF, DEEP] = [-11, -22]
/** The arena's floor has been rebuilt from here to the right, and a little of it at the other gate; the rest is open. */
export const DECK = { from: 56, west: -118, thick: 1.2 }
/** A way across the open part, on top of a wall. */
export const BRIDGE = { z0: 13, z1: 19 }
/** Around the arena, down there: the outer passage, a wall, the next passage, a wall. */
export const LOW = { outer: 182, first: 184.5, inner: 194, second: 196 }
/** Those rings are built of forty straight pieces, each with its middle on a multiple of nine degrees. */
export const PIECES = 40
export const piece = (k: number, d: number): Point => oval(((k - 0.5) / PIECES) * Math.PI * 2, d)
/** The straight walls, the same on both sides: from where to where. */
export const LANES = [[6, 8.5], [15, 17], [27, 29], [40, 42]] as const
/** Two wooden bridges on the upper floor, from one side to the other, and which pieces of the rings they go through. */
export const CROSS = [{ x: -37, pieces: [12, 28] }, { x: 19, pieces: [9, 31] }] as const
/** The lift that works, and the ramp next to it. */
export const LIFT = { x: 70, z: 11.75, w: 7, d: 5.4 }
export const RAMP = { x0: 84, x1: 110, z0: -14.4, z1: -9.1 }
/** The passage to the school, which is where the light ends. */
export const TUNNEL = { x0: 136, x1: 226, half: 5 }
/** The room at the other end. */
export const STORE = { x0: -172, x1: -139, half: 12 }

/** Where there is no ground: the arena, and the stairs down to what is under it. */
export const PIT: Point[] = Array.from({ length: PIECES }, (_, k) => {
  const own = piece(k, 170.5)
  const stair = k === 11 ? 20 : k === 31 ? 60 : null
  return stair === null ? [own] : [at(stair, 170.5), at(stair, 127), at(stair + 1, 127), at(stair + 1, 170.5), own]
}).flat()

/**
 * Where the lawn stops: inside the outer wall, in one line around the whole building, so that none of it shows between the seats or comes up
 * through a floor. Whoever walks goes by PIT, as everything in between has floors of its own.
 */
export const CUT: Point[] = (() => {
  const [out, own] = [4, RINGS.first + 3.5]
  const every = (from: number, to: number, d: number) => Array.from({ length: (to - from) / 2 + 1 }, (_, i) => at((from + i * 2) % BAYS, d))
  return [...every(46, 76, out), at(TALL1 + 0.9, out), at(TALL1 + 0.9, own), ...every(78, 122, own), at(TALL0 + 0.1, own), at(TALL0 + 0.1, out)]
})()

const [isTall, hasFallen] = [tall, fallen]
/** How much of the sky gets to a spot in there, from 0 to 1, and whether the sun ever does. In steps, as everything here. whole: as it was when nothing had fallen yet. */
export function light(x: number, y: number, z: number, whole = false): [sky: number, sun: number] {
  const [tall, fallen] = whole ? [() => true, () => false] : [isTall, hasFallen]
  const [u, d] = whereIn(x, z)
  const i = Math.floor(u)
  // the steps down are open to the sky, until they go in under the podium
  if (DOWN.includes(i) && d > RINGS.lowEnd + 2 && d < RIM - 0.6 && y < 12.7) return d < 127 ? [0.5, 1] : d < 157 ? [y < -6 ? 0.7 : 0.86, 1] : [0.36, 0]
  if (y < -0.4) {
    if (d < RIM - 0.6) return x > 130 ? [0.045, 0] : x < -130 ? [0.09, 0] : [y > -4 ? 0.42 : 0.3, 0]
    const under = Math.max(x - DECK.from, DECK.west + 14 - x)
    const far = under > 0
    const sky = far ? (under < 9 ? 0.4 : under < 22 ? 0.27 : under < 42 ? 0.17 : 0.1) : y > HALF ? 0.82 : 0.6
    // under the gallery it is as dark as it ever was
    if (d < LOW.outer && y < HALF - 0.6) return [Math.min(sky, 0.15), 0]
    return [far && y < HALF ? sky * 0.8 : sky, under < 26 ? 1 : 0]
  }
  const out = tall(i)
  if (d < 0.4 || (!out && d < RINGS.first + 0.4)) return [1, 1]
  // where it has broken off, what used to be inside looks out into the day
  const seam = Math.round(u) % BAYS
  if (Math.abs(u - Math.round(u)) < 0.02 && d < RINGS.landing) {
    const last = (seam + BAYS - 1) % BAYS
    if ((y > 34.6 && fallen(seam) !== fallen(last)) || (d < RINGS.first && tall(seam) !== tall(last))) return [1, 1]
  }
  if (d < RINGS.third) {
    // the back of the third wall looks out over the highest row
    if (y >= 73.4 || (fallen(i) && y > 34.6) || (d > RINGS.third - 0.6 && y > 44)) return [1, 1]
    const deep = d - (out ? 0 : RINGS.first)
    return [deep < 7.7 ? 0.54 : deep < 23.6 ? 0.34 : deep < 24.6 ? 0.24 : deep < 32 ? 0.28 : 0.22, 1]
  }
  const bay = bayOf(i)
  if (d < RINGS.landing) {
    if (fallen(i) && (y > 34.6 || bay === 'up')) return [1, 1]
    // what has fallen in lies lower than the seats did
    if (y > upper(d) - 5 || (bay === 'top' && y > 34.6)) return [1, 1]
    // a passage gets light from both of its ends, unless one of them is a wall
    const far = y > 34 ? (bay === 'way' || bay === 'shut' ? RINGS.landing - d : 99) : bay === 'up' ? RINGS.landing - d : 99
    const near = Math.min(d - RINGS.third, far)
    return near < 7 ? [0.25, 1] : near < 16 ? [0.2, far < 99 ? 1 : 0] : [0.16, 0]
  }
  if (d < RINGS.lowEnd + 2.4 && y < 16.2 && !(isGate(i) && d > RINGS.lowEnd)) {
    const gate = Math.min(Math.abs(((u + 40) % 80) - 40.5), Math.abs(u - 40.5))
    return gate < 2 ? [0.5, 1] : gate < 5 ? [0.32, 0] : [0.2, 0]
  }
  return [1, 1]
}
const strip = (x0: number, x1: number, half: number): Point[] => [[x0, -half], [x1, -half], [x1, half], [x0, half]]
/** The same for whoever walks: where the ground is gone, and where it has been dug out from below. */
export const PITS = { open: PIT, under: [strip(TUNNEL.x0 - 2, TUNNEL.x1, TUNNEL.half), strip(STORE.x0, STORE.x1 + 5, STORE.half)] }

// ---------- what stands around it ----------
/** In the same frame, from the public coordinates of each: its middle, how far it is turned, and how much level ground it needs to the sides and to the front. `rise`: how much higher that lies than the square around the Colosseum. */
export const AROUND = {
  arch: { at: [-348, 305] as Point, turn: -8, half: 120, deep: 100, rise: 0 },
  temple: { at: [-712, 11] as Point, turn: 0, half: 237, deep: 164, rise: 2 },
  /** The fountain that sweated, or the ring that is left of it. */
  meta: { at: [-292, 208] as Point, turn: 0, half: 0, deep: 0 },
  /** Where a statue of a hundred feet stood, which the whole building is named after. */
  colossus: { at: [-290, -206] as Point, turn: 0, half: 0, deep: 0 },
}
/** Where the map's own buildings make way for them, as with every landmark. */
export const AROUND_CLEAR: [number, number, number][] = [[-348, 305, 62], [-560, 11, 150], [-712, 11, 150], [-860, 11, 150], ...FORUM_CLEAR]
