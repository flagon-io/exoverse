/**
 * Sitting Line, on Fallow: where four hundred machines of war sat down in a row, where everybody has their picnic on them, and how the old
 * table goes together with the one from Antarctica. In feet, in the frame of the place: one arrives at 0, 14 and looks to -z, at the row.
 * The words are in assembly.ts, and what it looks like is in game/places/fallow.
 */
import { TRAYS } from '../story/assembly'
import { crook, TABLE } from './hall'
import type { Point } from '../home/plan'

const { sin, cos, PI, sqrt, abs, floor, min, max, hypot, exp } = Math

// ---------- the row ----------
/** Number One sits in front of it, so there are 399 in the row: how far back they sit, how far apart, and half of the gap in the middle. */
export const [ROW, PITCH, GAP, LEFT, MANY] = [-96, 30, 32, 200, 399]
/** They are counted from the left. The number on a belly is one more than that, since the first one isn't in the row. */
export const machineX = (i: number) => (i < LEFT ? -(GAP + PITCH / 2 + (LEFT - 1 - i) * PITCH) : GAP + PITCH / 2 + (i - LEFT) * PITCH)
/** Which one sits closest to somewhere along the row. */
export const machineNear = (x: number) => max(0, min(MANY - 1, x < 0 ? LEFT - 1 - max(0, Math.round((-x - GAP - PITCH / 2) / PITCH)) : LEFT + max(0, Math.round((x - GAP - PITCH / 2) / PITCH))))
/** How many sit between it and the gap. */
export const outward = (i: number) => (i < LEFT ? LEFT - 1 - i : i - LEFT)
export const KINDS = 5
/** Which of the five it is built like: never the same as its neighbor. */
export const kindOf = (i: number) => (i * 2 + floor(i / 5) + (floor(i / 13) % 2)) % KINDS
/** What one runs into, from its middle: how far to a side, to the front and to the back, how high its knees are, and how high the rest. */
export const BULK = { side: 5.6, front: 19.6, back: 6.4, knee: 5, high: 19, lap: { from: 6, to: 11.8 } }
/** Where one ends up who walks into any of them. */
export function aroundRow(x: number, z: number, y: number, wide: number): Point {
  const i = machineNear(x)
  const [dx, dz] = [x - machineX(i), z - ROW]
  const front = y < BULK.knee ? BULK.front : BULK.lap.from
  if (y > BULK.high) return [x, z]
  const [a, b, c] = [BULK.side + wide - abs(dx), front + wide - dz, dz + BULK.back + wide]
  if (a <= 0 || b <= 0 || c <= 0) return [x, z]
  if (a <= b && a <= c) return [machineX(i) + (dx < 0 ? -1 : 1) * (BULK.side + wide), z]
  return [x, b < c ? ROW + front + wide : ROW - BULK.back - wide]
}
/** When the lamp on a machine goes on, in seconds after the first: slowly at the gap, and faster and faster to the horizon. */
export const lampAt = (i: number) => 0.55 * outward(i) ** 0.68

// ---------- who sits where ----------
/** Whose knees are closest to the gap: the six who have a tray, by their number in TRAYS. */
export const HOSTS = [199, 200, 198, 201, 197, 202]
export const hostAt = (t: number): Point => [machineX(HOSTS[t]), ROW + 8.6]

// ---------- the table ----------
/** The old table lies along the row: where it begins, how deep a piece is, how wide it is, and how high it stands. */
export const OLD = { x: -13.2, z: ROW - 2, deep: 3.1, half: 3.5, high: 2.9 }
/** How far the corner of the last piece is from the first. */
const LONG = 5 * OLD.deep + 4.2
/** The middle of the round one, which fits into the end of it, and not into the middle. */
export const NEW_AT: Point = [OLD.x + LONG + sqrt(TABLE.r ** 2 - OLD.half ** 2), OLD.z]
/** The edge between two pieces, from the back (0) to the front (1): how far it is off its line. Each has a shape of its own. */
export const edgeAt = (n: number, t: number) => crook([1, 5, 3, 7, 2][n], t) * 1.5
/** The outline of a piece of the old table, in the frame of the place. The last one has a round bite. */
export function pieceOf(slot: number): Point[] {
  const N = 40
  const z = (t: number) => OLD.z - OLD.half + t * OLD.half * 2
  const side = (n: number): Point[] => Array.from({ length: N + 1 }, (_, k): Point => {
    const t = k / N
    if (n < 0) { const r = 1.2; const d = min(z(t) - z(0), z(1) - z(t)); return [OLD.x + (d < r ? r - sqrt(r * r - (r - d) ** 2) : 0), z(t)] }
    if (n < 5) return [OLD.x + (n + 1) * OLD.deep + edgeAt(n, t), z(t)]
    return [NEW_AT[0] - sqrt(TABLE.r ** 2 - (z(t) - NEW_AT[1]) ** 2), z(t)]
  })
  return [...side(slot - 1), ...side(slot).reverse()]
}
/** Where the middle of a piece is. */
export const middleOf = (slot: number): Point => [OLD.x + (slot + 0.5) * OLD.deep, OLD.z]
/** Which piece each of the six has, by its number in TRAYS: the first has the one with the bite, and wonders about its edge. */
export const PIECES = [5, 2, 0, 3, 1, 4]
/** For whoever comes back halfway: the first so many lie there. */
export const lent = (n: number) => TRAYS.map((_, t) => t).slice(0, n)

/** Everybody who has a place at it, as [x, z]. One's own is at the front, with its back to where one came from. */
export const SEATS = {
  you: [0, OLD.z + OLD.half + 2] as Point, next: [3.4, OLD.z + OLD.half + 2] as Point, hark: [0.6, OLD.z - OLD.half - 2.2] as Point,
  hosts: [[-4.6, OLD.z - OLD.half - 2.2], [5.4, OLD.z - OLD.half - 2.2], [-9.6, OLD.z - OLD.half - 2.2], [-5.4, OLD.z + OLD.half + 2.2], [-10.4, OLD.z + OLD.half + 2.2], [OLD.x - 2.4, OLD.z]] as Point[],
  gus: [NEW_AT[0] + 6.2, OLD.z + 0.8] as Point,
}
export const BOARD_AT: Point = [-21, -80]
/** Who has a list, and asks who sent one. */
export const GREETER: Point = [5, -66]

// ---------- the mail ----------
/** The cart comes down the whole row, in front of the feet, and stops where the grass is worn. */
const [FAR, LANE, STOP] = [-395, -68, [-13, -77] as Point]
export const SPEED = 15
const STRAIGHT = STOP[0] - 16 - FAR
const BEND = hypot(16, STOP[1] - LANE)
/** How far it has to go. */
export const ROUTE = STRAIGHT + BEND
/** Where it is after so many feet, and which way it looks. */
export function cartAt(gone: number): { x: number; z: number; yaw: number } {
  const g = max(0, min(ROUTE, gone))
  if (g < STRAIGHT) return { x: FAR + g, z: LANE, yaw: -PI / 2 }
  const k = (g - STRAIGHT) / BEND
  const e = k * k * (3 - 2 * k)
  const slope = (STOP[1] - LANE) * 6 * k * (1 - k)
  return { x: STOP[0] - 16 + 16 * k, z: LANE + (STOP[1] - LANE) * e, yaw: Math.atan2(-16, -slope) }
}
/** How fast it is there. It rolls out. */
export const pace = (gone: number) => max(1.2, min(SPEED, (ROUTE - gone) * 0.8))
/** How loud the whole field still is, from 1 to 0, once the cart is on its way: they stop talking as it comes by. */
export const hush = (gone: number) => exp(-max(0, gone) / 90)

// ---------- flowers ----------
/** How much grows somewhere, from 0 to 1: nothing under a machine, short where people walk and sit, and everywhere else up to the knee. */
export function meadow(x: number, z: number): number {
  const i = machineNear(x)
  const [dx, dz] = [abs(x - machineX(i)), z - ROW]
  if (dx < BULK.side + 0.6 && dz < BULK.front + 0.6 && dz > -BULK.back - 0.4) return 0
  const soft = (d: number, over: number) => max(0, min(1, d / over))
  // the way from where one lands to the gap, the lane in front of the row, and where the table goes
  const way = z > ROW - 4 && z < 24 ? soft(abs(x - 3 * sin(z / 19)) - 2.6, 2.4) : 1
  const lane = soft(abs(z - LANE - 0.8 * sin(x / 27)) - 2.4, 2.2)
  const table = soft(hypot(x / 1.9, z - OLD.z - 3) - 10.5, 4)
  const one = soft(hypot(x - 11, z + 21) - 12, 3)
  return min(way, lane, table, one, soft(hypot(x, z - 14) - 5, 4))
}
/** Where a corner of the round table's pieces is, seen from its middle: which way the first of the nine looks, so that an edge meets the bite. */
export const TURN = -PI / 2
export const wedgeTurn = (i: number) => TURN + (i * 2 * PI) / 9
export const wedgeOut = (i: number, r: number): Point => [NEW_AT[0] + sin(wedgeTurn(i)) * r, NEW_AT[1] + cos(wedgeTurn(i)) * r]
