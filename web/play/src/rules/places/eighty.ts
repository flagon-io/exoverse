/**
 * Rome in the year 80, on the morning of the opening: where one walks, and what is where. In the frame of the Colosseum (colosseum.ts), whose
 * plan it shares: the same passages, the same doors, and nothing has fallen yet. Rules only; what it looks like is in game/places/eighty.ts,
 * and what one does there in eightystop.ts.
 */
import { at, bayFor, DEEP, DOWN, FLOOR, light, RINGS, TUNNEL, whereIn } from './colosseum'
import type { Point } from '../home/plan'

export const EIGHTY = 'eighty'
type Door = { at: Point; y: number; /** Degrees clockwise, from looking to the front. */ turn: number }
/**
 * Where one comes out of the door in the lab (SEAT in rules/lab/labplan.ts): behind the lift, and later at the end of the square where they
 * work in stone, since nobody walks two thousand feet to say no. There is only ever one of them.
 */
export const BLACK: Record<'lift' | 'forum', Door> = {
  lift: { at: [69, 26.6], y: DEEP, turn: 180 },
  forum: { at: [407, -106], y: 0, turn: -137 },
}
/** How wide and high it is. */
export const LEAF = { w: 4.2, h: 8.2 }

/** The paved square goes all the way around, and so many feet out. Behind that begins the town. */
export const SQUARE = 128
/** The steps up from the passage to the school, east of the building: from where to where, and half as wide. */
export const STAIR = { x0: 324, x1: 354, half: TUNNEL.half }
const strip = (x0: number, x1: number, half: number): Point[] => [[x0, -half], [x1, -half], [x1, half], [x0, half]]
/** Where there is no ground, besides what is dug out under the building itself (PITS in colosseum.ts). */
export const STEPS_DOWN = { open: strip(STAIR.x0, STAIR.x1, STAIR.half), under: [strip(TUNNEL.x0 - 2, STAIR.x0 + 1, TUNNEL.half)] }

/** The gate on the ticket. */
export const GATE = bayFor(52)
/** At the front of the gallery: there one sees the cloth go, and what its shadow does. */
export const [ROPE, ROPE_Y] = [at(72.5, 44), 74.02]
export const YARD = { at: [424, -124] as Point, turn: 62 }
export const CHISEL: Point = [404, -128]
/** Where the line ends, in front of the gate. */
export const LINE: Point[] = Array.from({ length: 6 }, (_, i) => { const [x, z] = at(GATE + 0.5, -16 - i * 5.4); return [x + (i % 2) * 0.8, z] })
/** Next to the lift, as it still stands there. */
export const TRUNK: Point = [74.4, 18.8]

type Node = [x: number, z: number, y: number]
const p = ([x, z]: Point, y: number): Node => [x, z, y]
/** The ways through it, for whoever leads and whoever is led: spots, and which of them one gets to from which. */
const LINES: Node[][] = [
  // from the door along the passage, through the wall, and up into the day
  [[69, 23, DEEP], [96, 23, DEEP], [114, 23, DEEP], [122.4, 20, DEEP], [124, 12, DEEP], [127.5, 5, DEEP], [140, 0, DEEP], [226, 0, DEEP], [320, 0, DEEP], [360, 0, 0], [372, -16, 0], [360, -70, 0], p(at(GATE + 0.5, -46), 0), p(at(GATE + 0.5, -10), 0)],
  // in under the number, up the stairs, and out to the view
  [p(at(GATE + 0.5, -10), 0), p(at(GATE + 0.5, 16), FLOOR), p(at(GATE + 0.5, 38), FLOOR), p(at(GATE + 0.5, 50), FLOOR), p(at(GATE + 0.5, 93), 35), p(at(GATE + 0.5, 98), 35)],
  // down between the rows, to the lowest of them
  [p(at(GATE + 0.5, 98), 35), p(at(GATE - 0.5, 99), 35), p(at(GATE - 0.5, 107), 33), p(at(GATE - 0.5, 150), 15), p(at(GATE - 0.5, 160), 12), p(at(GATE + 0.5, 163), 12)],
  // and up to the edge, where the sailors are
  [p(at(GATE + 0.5, 98), 35), p(at(71.5, 98), 35), p(at(70.5, 97), 35), p(at(70.5, 91), 35), p(at(70.5, 48), 74), p(at(70.5, 41), 74), p([ROPE[0], ROPE[1]], 74)],
  // across the square, to where they work in stone
  [[372, -16, 0], [388, -80, 0], [CHISEL[0] - 4, CHISEL[1] + 6, 0]],
]
export const NODES: Node[] = []
const NEXT: number[][] = []
for (const line of LINES) {
  let last = -1
  for (const n of line) {
    let i = NODES.findIndex((o) => Math.hypot(o[0] - n[0], o[1] - n[1], o[2] - n[2]) < 0.5)
    if (i < 0) i = NODES.push(n) - 1, NEXT.push([])
    if (last >= 0) NEXT[last].push(i), NEXT[i].push(last)
    last = i
  }
}
const far = (a: Node, b: Node) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] - b[2]) * 2.5)
const closest = (n: Node) => NODES.reduce((best, o, i) => (far(o, n) < far(NODES[best], n) ? i : best), 0)
/** The way from one spot to another, as a list of spots, the last of them where one wants to go. */
export function route(from: Node, to: Node): Node[] {
  const [a, b] = [closest(from), closest(to)]
  const [cost, by, open] = [NODES.map(() => Infinity), NODES.map(() => -1), new Set([a])]
  cost[a] = 0
  while (open.size) {
    const i = [...open].reduce((m, o) => (cost[o] < cost[m] ? o : m))
    open.delete(i)
    for (const j of NEXT[i]) { const c = cost[i] + far(NODES[i], NODES[j]); if (c < cost[j]) cost[j] = c, by[j] = i, open.add(j) }
  }
  const out: Node[] = []
  for (let i = b; i >= 0; i = by[i]) out.unshift(NODES[i])
  // nobody goes back to where the way began if they are past it already
  while (out.length > 1 && far(from, out[1]) <= far(out[0], out[1])) out.shift()
  return [...out, to]
}
/** What to go to next, for whoever is on the way somewhere. */
export function lead(me: Node, to: Node): Node {
  if (Math.hypot(me[0] - to[0], me[1] - to[1]) < 24 && Math.abs(me[2] - to[2]) < 7) return to
  const all = route(me, to)
  return all.find((n) => Math.hypot(n[0] - me[0], n[1] - me[1]) > 9 || Math.abs(n[2] - me[2]) > 7) ?? to
}

/** Nobody gets further than the end of the square. */
export function within(x: number, z: number): Point {
  const [u, d] = whereIn(x, z)
  return d >= -SQUARE + 2 ? [x, z] : at(u, -SQUARE + 2)
}
/** The lamps down there: small ones, of clay, with oil in them. */
export const LAMPS: Node[] = [
  [64.4, 26.3, -14], [73.6, 26.3, -14], [96, 17.8, -14], [114, 26, -14], ...[150, 182, 214, 246, 278, 308].map((x, i): Node => [x, i % 2 ? 4.5 : -4.5, -15.2]),
  [40, 17.8, -14], [20, 26.3, -14],
]
/** How much light gets to a spot: as today, but with all of it standing, a floor over all of the arena, and lamps. */
export function light80(x: number, y: number, z: number): [sky: number, sun: number] {
  if (y > -0.4) return Math.hypot(x / 308, z / 256) > 1 ? [1, 1] : light(x, y, z, true)
  const [u, d] = whereIn(x, z)
  if (x > STAIR.x0) return [Math.max(0.93, 1 + y / 200), 1]
  if (DOWN.includes(Math.floor(u)) && d < RINGS.rail && Math.abs(x) < 20) return light(x, y, z, true)
  const lamp = LAMPS.reduce((m, [a, b, h]) => Math.min(m, Math.hypot(x - a, (y - h) * 0.8, z - b)), 99)
  return [lamp < 5 ? 0.86 : lamp < 9 ? 0.62 : lamp < 15 ? 0.42 : x > STAIR.x0 - 16 ? 0.4 : 0.24, 0]
}

// ---------- the cloth ----------
/** It hangs from the top edge down to a ring of rope: how far in and how high each of them is. */
export const CLOTH = { from: 4, high: 170, to: 118, low: 152, /** The bays that the last piece covers. */ last: [66, 78] as const }
/** Where the sun stands on that morning. */
export const SUN = [0.56, 0.68, 0.47] as const
