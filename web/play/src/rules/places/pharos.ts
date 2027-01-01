/**
 * Alexandria: the fort on the spot of the lighthouse, the stones of it on the floor of the sea, and a passage under the fort that light goes
 * down. In feet, in the frame of its landmark: x to the east, z to the south, and the sea is at 0. The fort and the stones are there; the
 * passage is ours. What it looks like is in scene/earth/famous/pharos.ts and pharos-in.ts.
 */
import { inside, rect } from '../home/house'
import type { Point } from '../home/plan'
import type { Bare } from '../play/walk'

const { sin, cos, PI, hypot, abs, atan2, max, min } = Math
export type Spot3 = [x: number, y: number, z: number]
export const dot = (n: number) => { const v = sin(n * 127.1) * 43758.5453; return v - Math.floor(v) }

// ---------- the fort ----------
/** How high its yard is over the sea. */
export const YARD = 13
export const BASE: Point[] = [[-265, 0], [-85, -118], [-60, -150], [60, -152], [112, -140], [112, -20], [146, 30], [150, 215], [105, 305], [0, 318], [-185, 330], [-215, 240], [-250, 90]]
export const TOWERS: [x: number, z: number, r: number, high: number][] = [[-60, -146, 25, 34], [112, -140, 13, 30], [146, 30, 13, 30], [150, 215, 14, 30], [105, 305, 15, 30], [-185, 330, 15, 30], [-250, 90, 13, 30], [-265, 0, 15, 30]]
export const KEEP = { x: 2, z: 1, half: 48, turn: -6, high: 58, corner: 11 }
/** Through the wall between two of its corners, in the south, and the stairs up to it. */
export const GATE = { x: -56, z: 321.6, half: 8, steps: 17, run: 1.5 }
export const WALL = { thick: 8, high: 27 }
/** A pair of corners for each piece of the wall. The one with the gate is in two. */
export const WALLS: [Point, Point][] = BASE.flatMap((a, i): [Point, Point][] => {
  const b = BASE[(i + 1) % BASE.length]
  if (a[0] !== 0 || a[1] !== 318) return [[a, b]]
  const at = (x: number): Point => [x, a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1])]
  return [[a, at(GATE.x + GATE.half)], [at(GATE.x - GATE.half), b]]
})

// ---------- the sea ----------
export const DEEP = -26
/** Where the floor of the sea is dug out: what one swims in, and the way in under the fort. */
export const PIT: Point[] = [[198, 12], [184, -40], [162, -85], [142, -98], [142, -105], [108, -105], [108, -101], [88, -101], [88, -119], [108, -119], [108, -115], [142, -115], [142, -124], [120, -168], [88, -212], [75, -240], [110, -320], [300, -340], [420, -250], [445, -95], [340, 8]]
/** Its sides: those of rock, and those where blocks of concrete keep the waves off, as they do there. */
export const CLIFF: Point[][] = [[[198, 12], [184, -40], [162, -85], [142, -98], [142, -105]], [[142, -115], [142, -124], [120, -168], [88, -212], [75, -240]]]
export const BREAKWATER: Point[] = [[75, -240], [110, -320], [300, -340], [420, -250], [445, -95], [340, 8], [198, 12]]
/** The rocks between the fort and the water, with a flat top, and the way up onto them. */
export const QUAY = { high: 2.2, outline: [[212, 92], [207, 45], [198, 12], [184, -40], [162, -85], [142, -98], [142, -124], [120, -168], [88, -212], [75, -240], [48, -236], [30, -160], [112, -146], [112, -20], [148, 32], [150, 92]] as Point[] }
export const STAIR = { x: 192.3, z: -14, half: 5, steps: 14, run: 1.35, rise: 0.75 }

// ---------- under the fort ----------
export const FLOOR = 1.5
export const ROOF = 11.5
export const DOORWAY = { x: 142, z: -110, half: 5, low: -22, high: -11 }
export const POOL = { x0: 88, x1: 108, z0: -119, z1: -101, steps: 9, run: 1.34 }
export const HALL = { x0: 8, x1: 108, z0: -122, z1: -98 }
export const SHELVES = { x0: -30, x1: 4, z0: -122, z1: -98 }
export const SLAB = { x0: 4, x1: 8, z0: -115, z1: -105, high: 9 }

/** Three mirrors of bronze. notch: where they stand when nobody has touched them, so many away from where they should. */
const NOTCH = PI / 12
export const NOTCHES = 12
export const SLOT: Spot3 = [70, 10.6, -122]
export const HIGH = 5.7
export const MIRRORS: { id: string; x: number; z: number; r: number; notch: number }[] = [
  { id: 'mirror 1', x: 70, z: -102.5, r: 2.4, notch: 4 }, { id: 'mirror 2', x: 44, z: -117.5, r: 2.4, notch: 3 }, { id: 'mirror 3', x: 24, z: -106.5, r: 2.4, notch: 5 },
]
/** The jar that the light ends on. */
export const JAR: Point = [-28.4, -110]
const stops: Point[] = [[SLOT[0], SLOT[2]], ...MIRRORS.map((m): Point => [m.x, m.z]), JAR]
const way = (a: Point, b: Point) => atan2(b[1] - a[1], b[0] - a[0])
/** Which way the back of each of them would have to point: halfway between where the light comes from and where it should go. */
const RIGHT = MIRRORS.map((_, i) => { const [u, v] = [way(stops[i + 1], stops[i]), way(stops[i + 1], stops[i + 2])]; return atan2(sin(u) + sin(v), cos(u) + cos(v)) })
/** The way a mirror looks, so many notches from where it should. */
export const facing = (i: number, notch: number) => RIGHT[i] + notch * NOTCH
/** Where the light goes: its corners, and how many of the mirrors pass it on to where it should go. shut: there is a slab in front of the jars. */
export function beam(notches: number[], shut: boolean): { line: Spot3[]; right: number } {
  const line: Spot3[] = [SLOT, [MIRRORS[0].x, HIGH, MIRRORS[0].z]]
  let [x, z, a, right] = [MIRRORS[0].x, MIRRORS[0].z, way(stops[0], stops[1]), 0]
  for (let i = 0; i < 3; i++) {
    a = 2 * facing(i, notches[i]) + PI - a
    const [u, v] = [cos(a), sin(a)]
    const next = MIRRORS[i + 1]
    // on its way from one notch to the next it is anywhere in between
    const off = ((notches[i] % NOTCHES) + NOTCHES) % NOTCHES
    const hits = min(off, NOTCHES - off) < 0.02
    if (hits) right++
    if (hits && next) { [x, z] = [next.x, next.z]; line.push([x, HIGH, z]); continue }
    if (hits && !shut) { line.push([JAR[0], HIGH, JAR[1]]); break }
    // up to whatever wall is in the way
    const { x0, x1, z0, z1 } = HALL
    const far = min(abs(u) < 1e-6 ? 1e9 : ((u > 0 ? x1 : x0) - x) / u, abs(v) < 1e-6 ? 1e9 : ((v > 0 ? z1 : z0) - z) / v)
    line.push([x + u * far, HIGH, z + v * far])
    break
  }
  return { line, right }
}

// ---------- what lies on the floor ----------
export const SPHINX = { x: 224, z: -150, wide: 8, long: 24, high: 13 }
export type Block = { x: number; z: number; y: number; w: number; h: number; d: number; turn: number; lean: number; /** Cut by hand, and not only broken. */ cut: boolean }
const box = (b: Pick<Block, 'x' | 'z' | 'w' | 'd' | 'turn'>, more = 0): Point[] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]): Point => { const [p, q] = [u * (b.w / 2 + more), v * (b.d / 2 + more)]; return [b.x + cos(b.turn) * p - sin(b.turn) * q, b.z + sin(b.turn) * p + cos(b.turn) * q] })
export const outlineOf = box
/** From the stairs to the sphinx, and from there to the door: nothing lies across it. */
export const LANE: Point[] = [[218, -14], [232, -70], [224, -128], [196, -128], [150, -110]]
const off = ([x, z]: Point, line: Point[]) => min(...line.slice(1).map((b, i) => { const a = line[i]; const [u, v] = [b[0] - a[0], b[1] - a[1]]; const k = max(0, min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v))); return hypot(x - a[0] - u * k, z - a[1] - v * k) }))
export const BLOCKS: Block[] = (() => {
  const all: Block[] = []
  const free = (b: Block) => { const r = hypot(b.w, b.d) / 2; return inside(PIT, b.x, b.z) && b.x > 150 && off([b.x, b.z], [...PIT, PIT[0]]) > r * 0.8 && off([b.x, b.z], LANE) > r + 4 && hypot(b.x - SPHINX.x, b.z - SPHINX.z) > r + 17 && all.every((o) => hypot(o.x - b.x, o.z - b.z) > (r + hypot(o.w, o.d) / 2) * 0.72) }
  // lintels and jambs along the way to the door: whoever follows them gets there
  for (const [x, z, w, d, turn] of [[214, -112, 17, 5, 0.5], [205, -139, 15, 5, 0.15], [186, -112, 18, 5.5, 0.3], [182, -136, 14, 6, -0.2], [163, -127, 13, 5, 0.3]] as const) all.push({ x, z, y: DEEP - 0.6, w, h: 4.6, d, turn, lean: 0, cut: true })
  for (let i = 0; i < 900 && all.length < 58; i++) {
    // the heap is thickest where the tower fell, and thins out to the sea
    const [a, r] = [dot(i * 3.1) * 2 * PI, 150 * dot(i * 7.7 + 1) ** 0.75]
    const big = dot(i * 5.3)
    const b: Block = { x: 262 + cos(a) * r, z: -165 + sin(a) * r, y: DEEP - 1, w: 11 + 27 * big ** 1.6, h: 5 + 8 * dot(i * 2.9), d: 7 + 7 * dot(i * 9.1), turn: dot(i * 4.7) * PI, lean: (dot(i * 6.3) - 0.5) * 0.24, cut: i % 5 === 0 }
    if (free(b)) all.push(b)
  }
  return all
})()
/** Pieces of columns: lying ones, and one that still stands, with leaves of stone at its top. */
export const COLUMN = { x: 252, z: -108, r: 3.1, high: 15 }
export const DRUMS: [x: number, z: number, long: number, r: number, turn: number][] = [[250, -62, 20, 2.4, 0.4], [292, -118, 17, 2.7, 1.2], [196, -186, 22, 2.5, -0.5], [268, -222, 24, 2.8, 0.9]]

// ---------- what is in the way ----------
const wall = (outline: Point[], low: number, high: number): Bare => ({ kind: 'wall', outline, low, high })
const strip = ([a, b]: [Point, Point] | Point[], out: number, into = 0): Point[] => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1; const [u, v] = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; return [[a[0] + u * into, a[1] + v * into], [b[0] + u * into, b[1] + v * into], [b[0] + u * out, b[1] + v * out], [a[0] + u * out, a[1] + v * out]] }
export const round = (x: number, z: number, r: number, n = 16): Point[] => Array.from({ length: n }, (_, i): Point => [x + cos((i / n) * 2 * PI) * r, z + sin((i / n) * 2 * PI) * r])
export const keepAt = (u: number, v: number): Point => { const a = (KEEP.turn * PI) / 180; return [KEEP.x + cos(a) * u - sin(a) * v, KEEP.z + sin(a) * u + cos(a) * v] }
const area = (r: { x0: number; x1: number; z0: number; z1: number }) => rect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0)
export function pharosSolids(): Bare[] {
  const all: Bare[] = []
  // ---------- the fort
  all.push(wall(BASE, YARD - 1.4, YARD))
  for (const w of WALLS) all.push(wall(strip(w, WALL.thick / 2, -WALL.thick / 2), -1, WALL.high))
  for (const [x, z, r, high] of TOWERS) all.push(wall(round(x, z, r), -1, high))
  const k = KEEP.half
  all.push(wall([[-k, -k], [k, -k], [k, k], [-k, k]].map(([u, v]) => keepAt(u, v)), YARD - 1, YARD + KEEP.high))
  for (const u of [-1, 1]) for (const v of [-1, 1]) all.push(wall(round(...keepAt(u * k, v * k), KEEP.corner), YARD - 1, YARD + KEEP.high + 8))
  for (let i = 0; i < GATE.steps; i++) all.push(wall(rect(GATE.x - GATE.half, GATE.z + i * GATE.run, GATE.half * 2, GATE.run + 0.1), -1, YARD - (i + 1) * (YARD / (GATE.steps + 1))))
  all.push(wall(rect(GATE.x - GATE.half, GATE.z - 4, GATE.half * 2, 4.1), -1, YARD))
  for (const e of [-1, 1]) all.push(wall(rect(GATE.x + e * (GATE.half + 1) - 1, GATE.z, 2, GATE.steps * GATE.run + 1), -1, YARD * 0.5))
  // ---------- the rocks, and down from them
  all.push(wall(QUAY.outline, 0.4, QUAY.high))
  for (const [n, y] of [[0, 1.5], [1, 0.75]] as const) all.push(wall(rect(152, 92 + n * 1.6, 60, 1.7), -1, y))
  for (const l of CLIFF) l.slice(1).forEach((b, i) => all.push(wall(strip([l[i], b], 5), DEEP - 4, 0.6)))
  all.push(wall(rect(STAIR.x - 5, STAIR.z - STAIR.half, 5.1, STAIR.half * 2), DEEP - 4, QUAY.high))
  for (let i = 0; i < STAIR.steps; i++) all.push(wall(rect(STAIR.x + i * STAIR.run, STAIR.z - STAIR.half, STAIR.run + 0.1, STAIR.half * 2), DEEP - 4, QUAY.high - (i + 1) * STAIR.rise))
  // ---------- the floor of the sea, and what is around it
  all.push(wall(PIT, DEEP - 6, DEEP))
  BREAKWATER.slice(1).forEach((b, i) => all.push(wall(strip([BREAKWATER[i], b], 9), DEEP - 4, 4.5)))
  for (const b of BLOCKS) all.push(wall(box(b, -0.2), DEEP - 4, b.y + b.h))
  for (const [x, z, long, r, turn] of DRUMS) all.push(wall(box({ x, z, w: long, d: r * 1.7, turn }), DEEP - 4, DEEP + r * 1.75))
  all.push(wall(round(COLUMN.x, COLUMN.z, COLUMN.r, 12), DEEP - 4, DEEP + COLUMN.high))
  const s = SPHINX
  all.push(wall(rect(s.x - s.wide / 2, s.z - s.long * 0.55, s.wide, s.long * 0.72), DEEP - 4, DEEP + 8.4), wall(rect(s.x - 3.2, s.z + 1, 6.4, 7), DEEP - 4, DEEP + s.high))
  for (const e of [-1, 1]) all.push(wall(rect(s.x + e * 2.9 - 1.2, s.z + s.long * 0.12, 2.4, s.long * 0.36), DEEP - 4, DEEP + 3))
  // ---------- the way in
  const D = DOORWAY
  all.push(wall(rect(POOL.x1, D.z - D.half - 5, D.x - POOL.x1, 5), DEEP - 4, 0.6), wall(rect(POOL.x1, D.z + D.half, D.x - POOL.x1, 5), DEEP - 4, 0.6))
  all.push(wall(rect(POOL.x1, D.z - D.half - 1, D.x - POOL.x1, D.half * 2 + 2), D.high, 0.6), wall(rect(POOL.x0, D.z - D.half - 6, D.x - POOL.x0 + 1, D.half * 2 + 12), DEEP - 4, D.low))
  // its shaft, up to the ledges on both sides
  all.push(wall(rect(HALL.x0, HALL.z0, POOL.x0 - HALL.x0, HALL.z1 - HALL.z0), DEEP - 4, FLOOR))
  for (const [z0, z1] of [[HALL.z0, POOL.z0], [POOL.z1, HALL.z1]]) all.push(wall(rect(POOL.x0, z0, POOL.x1 - POOL.x0, z1 - z0), DEEP - 4, FLOOR))
  for (let i = 0; i < POOL.steps; i++) all.push(wall(rect(POOL.x0 + i * POOL.run, POOL.z0, POOL.run + 0.1, POOL.z1 - POOL.z0), DEEP - 4, FLOOR - (i + 1) * 0.75))
  // ---------- the passage and the room
  const { x1, z0, z1 } = HALL
  all.push(wall(rect(x1, z0 - 4, 4, z1 - z0 + 8), D.high, ROOF + 1), wall(rect(SHELVES.x0 - 4, z0 - 4, x1 - SHELVES.x0 + 8, 4), -1, ROOF + 1), wall(rect(SHELVES.x0 - 4, z1, x1 - SHELVES.x0 + 8, 4), -1, ROOF + 1))
  all.push(wall(rect(SHELVES.x0 - 4, z0, 4, z1 - z0), -1, ROOF + 1), wall(rect(SLAB.x0, z0, SLAB.x1 - SLAB.x0, SLAB.z0 - z0), -1, ROOF + 1), wall(rect(SLAB.x0, SLAB.z1, SLAB.x1 - SLAB.x0, z1 - SLAB.z1), -1, ROOF + 1), wall(area(SLAB), SLAB.high + FLOOR, ROOF + 1))
  all.push(wall(area({ ...SHELVES, x1: SLAB.x1 }), -1, FLOOR), wall(rect(SHELVES.x0 - 4, z0 - 4, x1 - SHELVES.x0 + 8, z1 - z0 + 8), ROOF, ROOF + 0.1))
  // shelves along both sides of it, and what is under the last jar
  all.push(wall(rect(SHELVES.x0, z0, 34, 3.4), FLOOR - 1, ROOF - 1), wall(rect(SHELVES.x0, z1 - 3.4, 34, 3.4), FLOOR - 1, ROOF - 1), wall(rect(SHELVES.x0, JAR[1] - 3, 3.6, 6), FLOOR - 1, FLOOR + 3))
  for (const m of MIRRORS) all.push(wall(round(m.x, m.z, 1.5, 8), FLOOR - 1, FLOOR + 7))
  return all
}

// ---------- where one is ----------
const within = (r: { x0: number; x1: number; z0: number; z1: number }, x: number, z: number, more = 0) => x > r.x0 - more && x < r.x1 + more && z > r.z0 - more && z < r.z1 + more
/** Somewhere under the fort, with air or without. */
export const inRock = (x: number, z: number, y: number) => y < ROOF && ((x < HALL.x1 && within({ ...HALL, x0: SHELVES.x0 }, x, z)) || (y < -6 && x <= DOORWAY.x && x >= HALL.x1 - 1 && abs(z - DOORWAY.z) < DOORWAY.half + 1))
/** In the hollow under the yard, where nobody can walk to: whoever comes in from somewhere else at the height of the street ends up there. */
export const lost = (x: number, z: number, y: number) => y < 1.2 && inside(BASE, x, z) && !inside(PIT, x, z)
/** In the yard, a few steps in from the gate. */
export const YARDSPOT: Spot3 = [GATE.x, YARD, GATE.z - 40]
/** Whether there is water there: and if so, where the nearest air is for whoever is under a roof of rock. */
export function wet(x: number, z: number, y: number): { top: number; air: Point | null } | null {
  if (y > 2 || !inside(PIT, x, z)) return null
  return { top: 0, air: x > POOL.x1 - 1.2 && x < DOORWAY.x + 1 && abs(z - DOORWAY.z) < DOORWAY.half + 1 ? [POOL.x1 - 3.5, DOORWAY.z] : null }
}
/** Seconds that one can hold one's breath, and how quickly it is back. */
export const BREATH = 45
export const breathe = (left: number, under: boolean, seconds: number) => max(0, min(BREATH, left + (under ? -seconds : seconds * 14)))

type Goal = [x: number, z: number, y?: number]
const TOP: Goal = [STAIR.x - 3, STAIR.z, QUAY.high]
const FOOT: Goal = [STAIR.x + STAIR.steps * STAIR.run + 5, STAIR.z, DEEP]
const MOUTH: Goal = [DOORWAY.x + 7, DOORWAY.z, DOORWAY.low]
const SHAFT: Goal = [POOL.x1 - 3.5, DOORWAY.z, DOORWAY.low]
const DRY: Goal = [POOL.x0 - 5, DOORWAY.z, FLOOR]
const rooms = (x: number, z: number, y: number) => (y > -5.6 && inRock(x, z, y) ? 'hall' : inRock(x, z, y) ? 'way' : (inside(PIT, x, z) && y < 1.6) ? 'sea' : 'land')
/** Where one has to go first. */
export function lead([x, y, z]: Spot3, to: Goal): Goal {
  const [from, end] = [rooms(x, z, y), rooms(to[0], to[1], to[2] ?? 0)]
  const at = (p: Goal, r: number) => hypot(p[0] - x, p[1] - z) < r
  if (from === end) return to
  if (from === 'land') return at(TOP, 4) || (abs(z - STAIR.z) < 5 && x > STAIR.x - 4) ? FOOT : TOP
  if (from === 'sea') return end === 'land' ? (at(FOOT, 5) || (abs(z - STAIR.z) < 5 && x < FOOT[0] + 3) ? TOP : FOOT) : at(MOUTH, 5) || (abs(z - DOORWAY.z) < 4 && x < MOUTH[0] && y < -10) ? SHAFT : MOUTH
  if (from === 'way') return end === 'hall' ? (at(SHAFT, 2.5) ? DRY : SHAFT) : MOUTH
  return x < POOL.x0 - 8 ? DRY : SHAFT
}
