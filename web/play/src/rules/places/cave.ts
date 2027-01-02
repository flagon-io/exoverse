/**
 * The cave on Sulawesi: a field under water, towers of limestone in it, a way up one of them, and two rooms. In feet, in the frame of its
 * landmark: x to the right, z to the front, y up from the field. What is seen and what one bumps into comes out of the same numbers here; it is
 * drawn in scene/earth/famous/cave.ts and cave-in.ts. The place is made up, and so is every hand on its wall: they are drawn after the manner
 * of the real ones, and none of them is a copy. What was read about those is in docs/progression.md.
 */
import type { Point } from '../home/plan'
import type { Bare } from '../play/walk'

export type Spot3 = [x: number, y: number, z: number]
const { sin, cos, PI, abs, min, max, hypot, atan2, sign, floor, ceil, sqrt } = Math
const hash = (i: number, j: number) => { const n = sin(i * 127.1 + j * 311.7) * 43758.5453; return n - floor(n) }
/** Something between -1 and 1 that changes slowly. */
export function drift(x: number, y: number) {
  const [i, j] = [floor(x), floor(y)]
  const f = (v: number) => v * v * (3 - 2 * v)
  const [u, v] = [f(x - i), f(y - j)]
  const top = hash(i, j) * (1 - u) + hash(i + 1, j) * u
  return (top * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v) * 2 - 1
}
const smooth = (k: number) => { k = max(0, min(1, k)); return k * k * (3 - 2 * k) }
/** Which way around a spot is, from the front over the right. */
const around = (x: number, z: number) => atan2(x, z)

// ---------- the field ----------
/** What is under water, and so has no lawn: from x0 to x1, from z0 to z1. */
export const FIELD = { x0: -300, x1: 300, z0: -194, z1: 206 }
export const WATER = -0.4
export const PIT: Point[] = [[FIELD.x0, FIELD.z0], [FIELD.x1, FIELD.z0], [FIELD.x1, FIELD.z1], [FIELD.x0, FIELD.z1]]
/** The path through it, raised as they are there, and the low walls of earth between the plots. */
export const PATH = { half: 3.2, high: 0.5, line: [[0, 212], [0, 120], [-7, 40], [-7, -60], [-16, -150], [-16, -200]] as Point[] }
export const BUND = 1.5
const LEVELS = [[-126, 'left'], [-44, 'left'], [44, 'left'], [128, 'left'], [-92, 'right'], [-8, 'right'], [70, 'right'], [146, 'right']] as const
const pathAt = (z: number) => { const l = PATH.line; for (let i = 1; i < l.length; i++) if (z >= l[i][1]) { const [a, b] = [l[i - 1], l[i]]; const k = (z - b[1]) / (a[1] - b[1]); return b[0] + (a[0] - b[0]) * k } return l.at(-1)![0] }
export const BUNDS: Point[][] = [
  ...LEVELS.map(([z, side]): Point[] => { const e = side === 'left' ? -1 : 1; return [0, 0.25, 0.5, 0.75, 1].map((k): Point => { const x = k ? pathAt(z) + (e * 300 - pathAt(z)) * k : pathAt(z); return [x, z + (k ? drift(k * 3 + z, e * 9) * 7 : 0)] }) }),
  // and a few that go the other way
  ...([[-150, -194, -126], [-190, -44, 44], [-120, 44, 128], [-170, 128, 206], [140, -92, -8], [190, -8, 70], [110, 70, 146], [170, 146, 206]] as const).map(([x, a, b]): Point[] => [[x, a - 3], [x + 5, (a + b) / 2], [x - 2, b + 3]]),
]
export type Plot = { x0: number; x1: number; z0: number; z1: number; /** Just planted, half grown, or nothing but water. */ is: 'young' | 'tall' | 'bare' }
/** What grows between them. */
export const PLOTS: Plot[] = ([
  [-292, -156, -186, -134, 'bare'], [-144, -26, -186, -134, 'young'], [-292, -20, -118, -52, 'young'], [-292, -196, -36, 36, 'tall'], [-182, -16, -36, 36, 'bare'], [-292, -128, 52, 120, 'young'], [-112, -12, 52, 120, 'tall'], [-292, -178, 136, 200, 'bare'], [-164, -8, 136, 200, 'young'],
  [-6, 292, -186, -100, 'bare'], [2, 132, -84, -16, 'young'], [148, 292, -84, -16, 'tall'], [4, 182, 0, 62, 'bare'], [198, 292, 0, 62, 'young'], [8, 102, 78, 138, 'young'], [118, 292, 78, 138, 'bare'], [8, 162, 154, 200, 'bare'], [178, 292, 154, 200, 'tall'],
] as const).map(([x0, x1, z0, z1, is]) => ({ x0, x1, z0, z1, is }))

// ---------- the towers ----------
export type Tower = { x: number; z: number; /** Half as wide and half as deep, how high, and how square. */ a: number; b: number; high: number; square: number; seed: number }
export const MAIN: Tower = { x: 0, z: -330, a: 128, b: 100, high: 236, square: 3.4, seed: 1 }
export const TOWERS: Tower[] = [MAIN, { x: -236, z: -300, a: 66, b: 74, high: 292, square: 2.4, seed: 5 }, { x: 226, z: -322, a: 74, b: 78, high: 208, square: 2.6, seed: 9 }, { x: 262, z: -150, a: 33, b: 30, high: 132, square: 2.2, seed: 14 }]
/** The mouth of the cave: as wide as a house, and how high its floor is. */
export const CAVE = 56
export const MOUTH = { half: 26, high: 23, z: -230 }
/** How far out a tower goes at an angle and a height. */
export function reach(t: Tower, a: number, y: number) {
  const k = y / t.high
  const flat = (abs(sin(a)) / t.a) ** t.square + (abs(cos(a)) / t.b) ** t.square
  const base = flat ** (-1 / t.square)
  // water has eaten into its foot, and it is round where the forest begins
  const shape = (1 - 0.1 * (1 - smooth(y / 9))) * (1.02 - 0.12 * smooth((k - 0.1) / 0.7)) * (1 - 0.5 * max(0, (k - 0.86) / 0.14) ** 2)
  // pillars side by side, with deep seams between them, and here and there a shelf
  const seam = abs(sin(a * 5.5 + t.seed + drift(y / 70, t.seed) * 0.9))
  const shelf = ((y + 9 * drift(a * 3, t.seed)) / 41) % 1
  const rough = drift(a * 6 + t.seed * 13, y / 60 + t.seed) * 7 + drift(a * 17 + t.seed, y / 80) * 3 - (1 - seam) ** 3 * 13 + (shelf > 0.8 ? -3.2 * smooth((shelf - 0.8) / 0.08) : -3.2 * (1 - smooth(shelf / 0.7)))
  // where people climb it is smoother, and nothing leans over their heads
  const calm = t === MAIN ? smooth((abs(sin(a) * base) - 62) / 26 + (cos(a) < 0 ? 1 : 0)) : 1
  return base * (t === MAIN ? 1 - (1 - shape) * (0.35 + 0.65 * max(calm, smooth((y - 90) / 50))) : shape) + rough * (0.26 + 0.74 * calm)
}
export const onTower = (t: Tower, a: number, y: number): Spot3 => { const r = reach(t, a, y); return [t.x + sin(a) * r, y, t.z + cos(a) * r] }
/** How far a spot on the front is from the edge of the mouth: below zero is in it. */
export function mouthAt(x: number, y: number) {
  const [u, v] = [abs(x + 1.5) / MOUTH.half, (y - CAVE + 0.6) / MOUTH.high]
  if (v < 0) return -(v * MOUTH.high)
  return (hypot(u ** 1.5, v ** 1.25) - 1) * 20 + drift(x / 6, y / 5) * 1.9 + drift(x / 2.3 + 9, y / 2.6) * 0.6
}

// ---------- the way up ----------
/** Bamboo with wide rungs: from x0 to x1 along the rock, from y0 to y1. */
export type Ladder = { x0: number; x1: number; y0: number; y1: number; z: number; half: number }
export const LADDERS: Ladder[] = [{ x0: -12, x1: 7, y0: 0, y1: 20, z: -216, half: 2.6 }, { x0: 24, x1: 43, y0: 20, y1: 40, z: -218, half: 2.6 }]
export const rungs = (l: Ladder) => Math.round((l.y1 - l.y0) / 0.95)
/** Ledges to stand on, and the rock steps from the last one to the mouth: each a block of so much, with its top at high. */
export type Ledge = { x0: number; x1: number; z0: number; z1: number; low: number; high: number }
const STEPS = 18
export const LEDGES: Ledge[] = [
  { x0: 6.4, x1: 25, z0: -236, z1: -211.5, low: 13, high: 20 }, { x0: 42.4, x1: 60, z0: -236, z1: -212, low: 32, high: 40 },
  ...Array.from({ length: STEPS }, (_, i): Ledge => { const high = 40 + (16 * (i + 1)) / (STEPS + 1); return { x0: 42.4 - (i + 1) * 1.28, x1: 42.6 - i * 1.28, z0: -236, z1: -221.4 + drift(i * 0.9, 3) * 0.7, low: high - 4 - (i % 3), high } }),
  { x0: -28, x1: 19.6, z0: -238, z1: -216, low: 50, high: CAVE },
]

// ---------- the rooms ----------
/** A room of rock: its middle, half as wide and deep, how high its roof is in the middle, how square it is, and how rough. */
export type Hollow = { id: 'day' | 'dark'; x: number; z: number; a: number; b: number; high: number; square: number; rough: number; seed: number }
export const DAY: Hollow = { id: 'day', x: 0, z: -260, a: 33, b: 26, high: 27, square: 2.7, rough: 1.5, seed: 3 }
export const DARK: Hollow = { id: 'dark', x: -66, z: -314, a: 33, b: 15, high: 14.5, square: 3.6, rough: 0.7, seed: 8 }
/** The way from the one to the other. It turns, and leaves the daylight behind. */
export const PASSAGE: Point[] = [[-16, -272], [-21, -286], [-24, -298], [-31, -309], [-42, -314]]
export const TUBE = { half: 3.6, high: 8.6 }
/** The side of a room at an angle, so high over its floor: k goes from 0 there to 1 where it has become roof. */
export function side(h: Hollow, a: number, k: number): Spot3 {
  const base = ((abs(sin(a)) / h.a) ** h.square + (abs(cos(a)) / h.b) ** h.square) ** (-1 / h.square)
  const edge = h.high * 0.74 + drift(a * 2 + h.seed, 1) * 0.8
  const y = edge * k
  // it hangs over a little, and turns into the roof at its top
  const r = base + drift(a * 4 + h.seed * 7, y / 6) * h.rough + drift(a * 11 + h.seed, y / 2.6) * h.rough * 0.3 - max(0, k - 0.72) ** 2 * 34 * (h.a > 30 ? 0.8 : 1) - k * 0.8
  return [h.x + sin(a) * r, CAVE + y, h.z + cos(a) * r]
}
/** The roof: from its side, where q is 1, to the middle. */
export function roofAt(h: Hollow, a: number, q: number): Spot3 {
  const [x, y, z] = side(h, a, 1)
  const [u, w] = [h.x + (x - h.x) * q, h.z + (z - h.z) * q]
  return [u, y + (CAVE + h.high - y) * (1 - q * q) + (q < 1 ? drift(u / 5 + 20, w / 5) * 0.9 : 0), w]
}
/** The wall with the hands is the far one of the dark room. s: how far to the left of its middle, in feet. */
export function painted(s: number, y: number): Spot3 {
  // the angle at which that wall is so far to the left: it gets there from the right end on
  let [a, b] = [PI * 0.52, PI * 1.48]
  const k = y / (DARK.high * 0.74)
  for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (side(DARK, m, k)[0] > DARK.x - s) a = m; else b = m }
  return side(DARK, a, y / (DARK.high * 0.74))
}

// ---------- the hands ----------
/** How a hand is held or made, from its wrist up, a unit from there to the tip of the middle finger. */
export type Shape = 'open' | 'narrow' | 'arm' | 'small' | 'wide' | 'six' | 'short' | 'long'
export const SHAPES: Shape[] = ['open', 'narrow', 'arm', 'small', 'wide', 'six', 'short', 'long']
type Bone = [x0: number, y0: number, x1: number, y1: number, r0: number, r1: number]
/** A palm, and fingers: each from a knuckle, at an angle, so long, so thick at its foot and at its tip. */
const FINGERS: Record<Shape, [x: number, angle: number, long: number, r0: number, r1: number][]> = {
  open: [[-0.15, -0.3, 0.4, 0.056, 0.044], [-0.05, -0.08, 0.5, 0.058, 0.046], [0.06, 0.1, 0.47, 0.056, 0.044], [0.155, 0.32, 0.35, 0.05, 0.038]],
  // held or painted over so that they end in a point, as only on this island
  narrow: [[-0.14, -0.22, 0.44, 0.044, 0.008], [-0.045, -0.06, 0.54, 0.045, 0.008], [0.055, 0.09, 0.5, 0.044, 0.008], [0.145, 0.27, 0.39, 0.04, 0.007]],
  arm: [[-0.15, -0.36, 0.4, 0.055, 0.043], [-0.05, -0.12, 0.49, 0.057, 0.045], [0.06, 0.08, 0.47, 0.055, 0.043], [0.155, 0.3, 0.35, 0.05, 0.038]],
  small: [[-0.15, -0.34, 0.32, 0.066, 0.055], [-0.05, -0.1, 0.4, 0.068, 0.056], [0.06, 0.12, 0.37, 0.066, 0.055], [0.155, 0.38, 0.28, 0.06, 0.048]],
  wide: [[-0.16, -0.52, 0.41, 0.055, 0.043], [-0.055, -0.17, 0.5, 0.058, 0.045], [0.065, 0.16, 0.47, 0.056, 0.043], [0.165, 0.52, 0.36, 0.05, 0.037]],
  six: [[-0.17, -0.4, 0.39, 0.05, 0.039], [-0.09, -0.2, 0.47, 0.051, 0.04], [0, -0.01, 0.5, 0.052, 0.041], [0.085, 0.18, 0.46, 0.05, 0.039], [0.17, 0.42, 0.35, 0.046, 0.035]],
  short: [[-0.15, -0.28, 0.38, 0.057, 0.046], [-0.05, -0.08, 0.22, 0.06, 0.05], [0.06, 0.1, 0.46, 0.057, 0.045], [0.155, 0.33, 0.34, 0.05, 0.039]],
  long: [[-0.145, -0.16, 0.45, 0.044, 0.01], [-0.045, 0.02, 0.55, 0.045, 0.01], [0.055, 0.14, 0.5, 0.044, 0.009], [0.145, 0.34, 0.37, 0.04, 0.008]],
}
export const bones = (shape: Shape): Bone[] => {
  const thin = shape === 'narrow' || shape === 'long'
  const w = thin ? 0.17 : 0.19
  return [
    [-0.06, 0.16, -0.05, 0.36, w * 0.74, w * 0.72], [0.06, 0.16, 0.06, 0.34, w * 0.72, w * 0.68], [0, 0.02, 0, 0.2, 0.12, 0.16],
    // the thumb
    [-0.09, 0.14, -0.3, 0.34, 0.08, thin ? 0.05 : 0.058], [-0.3, 0.34, -0.38, 0.48, thin ? 0.05 : 0.058, thin ? 0.01 : 0.044],
    ...FINGERS[shape].map(([x, a, l, r0, r1]): Bone => [x, 0.42, x + sin(a) * l, 0.42 + cos(a) * l, r0, r1]),
    ...(shape === 'arm' ? [[0.01, 0.06, 0.09, -0.62, 0.115, 0.15] as Bone] : []),
  ]
}
/**
 * How far each spot of a square is from the edge of what is made of these; below zero it is under it. n spots each way, the first at x0, y0, and
 * so far from one to the next. Past `reach` it only says that it is far: so each of them only looks at what is around itself.
 */
export function spread(all: Bone[], n: number, x0: number, y0: number, step: number, reach: number) {
  const d = new Float32Array(n * n).fill(9)
  for (const [a, b, c, e, r, s] of all) {
    const [dx, dy, far] = [c - a, e - b, reach + max(r, s)]
    const long = dx * dx + dy * dy || 1
    const [i0, i1] = [max(0, floor((min(a, c) - far - x0) / step)), min(n - 1, ceil((max(a, c) + far - x0) / step))]
    const [j0, j1] = [max(0, floor((min(b, e) - far - y0) / step)), min(n - 1, ceil((max(b, e) + far - y0) / step))]
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const [x, y] = [x0 + i * step - a, y0 + j * step - b]
      const k = max(0, min(1, (x * dx + y * dy) / long))
      const [u, v] = [x - dx * k, y - dy * k]
      const to = sqrt(u * u + v * v) - r - (s - r) * k
      if (to < d[j * n + i]) d[j * n + i] = to
    }
  }
  return d
}
export type Hand = { /** Where its palm is: see painted(). */ s: number; y: number; shape: Shape; /** From the wrist to the longest tip, in feet. */ size: number; /** Degrees to the right. */ turn: number; /** The other hand. */ left?: true; paint: 'rust' | 'red' | 'dark' | 'old'; /** One of those to look at. */ id?: string }
/** The five that the story asks about, from the way in to the far end. */
const TOLD: Hand[] = [
  { id: 'large', s: -17.5, y: 6.1, shape: 'open', size: 1.24, turn: -6, paint: 'rust' },
  { id: 'small', s: -9.6, y: 4.7, shape: 'narrow', size: 0.86, turn: 9, left: true, paint: 'dark' },
  { id: 'child', s: -2.2, y: 3, shape: 'small', size: 0.54, turn: -4, paint: 'rust' },
  { id: 'two', s: 5, y: 5.2, shape: 'wide', size: 1.04, turn: -16, paint: 'dark' }, { s: 5.6, y: 5.5, shape: 'open', size: 0.98, turn: 13, left: true, paint: 'red' },
  { id: 'six', s: 12, y: 5.6, shape: 'six', size: 1.04, turn: 3, paint: 'rust' },
]
/** And the picture next to them: where its middle is, and how large. */
export const PICTURE = { s: 19.6, y: 5.3, wide: 4.6, high: 4 }
/** What those who have copied it left under it, for whoever would come after them: one small mark each, in a row. */
export const MARKS = { s: 19.6, y: 2.6, wide: 3.6, high: 0.9 }
/** All the others, laid where there is room, always in the same way: thick in the middle of the wall, a few at the height of a knee, a few where somebody had to be lifted. */
export const HANDS: Hand[] = (() => {
  const all: Hand[] = [...TOLD]
  const kinds: Shape[] = ['open', 'narrow', 'wide', 'long', 'open', 'arm', 'narrow', 'short', 'small', 'open', 'narrow', 'wide']
  for (let n = 0; n < 900 && all.length < 64; n++) {
    const [p, q, r] = [hash(n, 1), hash(n, 2), hash(n, 3)]
    const s = -22.4 + 45 * p
    const y = q < 0.12 ? 1.5 + r * 1.2 : q > 0.8 ? 7.9 + r * 1.3 : 2.8 + r * 5
    if (abs(s - PICTURE.s) < PICTURE.wide / 2 + 0.9 && abs(y - PICTURE.y) < PICTURE.high / 2 + 0.9) continue
    if (abs(s - MARKS.s) < MARKS.wide / 2 + 0.5 && y < MARKS.y + 1) continue
    const shape = y < 2.8 ? 'small' : kinds[floor(hash(n, 4) * kinds.length)]
    const size = shape === 'small' ? 0.5 + 0.14 * hash(n, 5) : 0.82 + 0.3 * hash(n, 5)
    const near = (o: Hand) => hypot(o.s - s, o.y - y) < (o.id ? 1.95 : hash(n, 6) > 0.75 ? 0.9 : 1.45)
    if (all.some(near)) continue
    const c = hash(n, 7)
    all.push({ s, y, shape, size, turn: (hash(n, 8) - 0.5) * 70, ...(hash(n, 9) > 0.5 && { left: true as const }), paint: c < 0.2 ? 'dark' : c < 0.36 ? 'old' : c < 0.6 ? 'red' : 'rust' })
  }
  // what is older lies under what came later
  const under = { old: 0, dark: 1, rust: 2, red: 3 }
  return all.map((h, i) => ({ h, i })).sort((a, b) => under[a.h.paint] - under[b.h.paint] || a.i - b.i).map((o) => o.h)
})()
export const TO_SEE = ['large', 'small', 'child', 'two', 'six']
/** Where one stands to look at something on the wall. */
export const before = (s: number, y: number): Point => { const [x, , z] = painted(s, y); return [x, z + 1] }

/** The picture, in strokes: somebody small, the moon behind them, and a line around it all. From -1 to 1 across and up. Thicknesses in the same measure. */
export type Stroke = { line: Point[]; thick: number; /** Its other end, where it gets thinner. */ end?: number }
const oval = (x: number, y: number, a: number, b: number, n = 18, from = 0, to = 2 * PI): Point[] => Array.from({ length: n + 1 }, (_, i): Point => { const t = from + ((to - from) * i) / n; return [x + sin(t) * a, y + cos(t) * b] })
/** Signs that nobody can read, each in a square from 0 to 1. */
const SIGNS: Point[][][] = [
  [[[0, 1], [0, 0], [1, 0]], [[0.9, 0.9], [0.95, 0.9]]], [oval(0.5, 0.5, 0.45, 0.5, 9, 0.6, 5.6)], [[[0, 0.9], [1, 0.9]], [[0.5, 0.9], [0.5, 0]]],
  [[[0, 0], [0.5, 1], [1, 0]], [[0.48, 0.25], [0.52, 0.25]]], [[[0.1, 1], [0.1, 0]], [[0.5, 0.7], [0.5, 0]], [[0.9, 1], [0.9, 0]]], [[[0, 1], [1, 0.6], [0, 0.3], [1, 0]]], [oval(0.5, 0.65, 0.35, 0.35, 9), [[0.5, 0.3], [0.5, 0]]],
]
export const STROKES: Stroke[] = [
  // the moon, more than half of it behind their shoulder
  { line: oval(0.24, 0.34, 0.33, 0.33, 22, -0.3, 3.75), thick: 0.026 },
  { line: oval(0.31, 0.5, 0.075, 0.055, 9), thick: 0.014 }, { line: oval(0.42, 0.3, 0.04, 0.035, 8), thick: 0.014 }, { line: oval(0.25, 0.16, 0.055, 0.04, 8), thick: 0.014 }, { line: [[0.47, 0.47], [0.475, 0.465]], thick: 0.018 }, { line: [[0.16, 0.3], [0.165, 0.3]], thick: 0.018 },
  // a head too large for it, a body, and two arms that hang
  { line: oval(-0.17, 0.3, 0.17, 0.2, 18), thick: 0.03 },
  { line: [[-0.24, 0.32], [-0.235, 0.31]], thick: 0.034 }, { line: [[-0.1, 0.32], [-0.095, 0.31]], thick: 0.034 },
  { line: [[-0.17, 0.1], [-0.27, -0.02], [-0.29, -0.26], [-0.22, -0.4]], thick: 0.03 }, { line: [[-0.17, 0.1], [-0.07, -0.02], [-0.05, -0.26], [-0.12, -0.4], [-0.22, -0.4]], thick: 0.03 },
  { line: [[-0.27, 0], [-0.4, -0.14], [-0.39, -0.3]], thick: 0.024, end: 0.014 }, { line: [[-0.07, 0], [0.06, -0.12], [0.07, -0.28]], thick: 0.024, end: 0.014 },
  // it is filled with lines, as they did it with their animals
  ...[-0.24, -0.205, -0.17, -0.135, -0.1].map((x, i): Stroke => ({ line: [[x, -0.05 - abs(i - 2) * 0.02], [x - 0.004, -0.34]], thick: 0.009 })),
  // two legs. The left one ends in a boot, and the right one in a foot
  { line: [[-0.24, -0.4], [-0.27, -0.6]], thick: 0.028 }, { line: [[-0.12, -0.4], [-0.09, -0.6]], thick: 0.028 },
  { line: [[-0.27, -0.63], [-0.36, -0.66], [-0.27, -0.67], [-0.25, -0.62]], thick: 0.05 },
  // bare: five toes to the right, and three heels to the left of the ankle, one behind the other
  { line: [[-0.09, -0.6], [0.02, -0.645], [0.1, -0.655]], thick: 0.036 }, ...[0, 1, 2].map((i): Stroke => ({ line: [[-0.1 - i * 0.05, -0.63 - i * 0.022], [-0.102 - i * 0.05, -0.635 - i * 0.022]], thick: 0.03 })),
  ...[0, 1, 2, 3, 4].map((i): Stroke => ({ line: [[0.135 + i * 0.004, -0.612 - i * 0.017], [0.15 + i * 0.004, -0.612 - i * 0.017]], thick: 0.009 })),
  // four rows of signs, as somebody wrote them who had just been shown how
  ...[0, 1, 2, 3].flatMap((row) => Array.from({ length: 6 }, (_, i): Stroke[] => {
    const at = ([u, v]: Point): Point => [0.215 + i * 0.075 + u * 0.05, -0.13 - row * 0.15 + v * 0.085 + (hash(row * 7 + i, 3) - 0.5) * 0.014]
    return SIGNS[floor(hash(row * 11 + i * 3, 5) * SIGNS.length)].map((line): Stroke => ({ line: line.map(at), thick: 0.0095 }))
  }).flat()),
  // the crooked edge
  { line: [[-0.72, 0.62], [-0.44, 0.7], [-0.3, 0.63], [-0.02, 0.76], [0.26, 0.74], [0.38, 0.8], [0.7, 0.66], [0.74, 0.4], [0.66, 0.24], [0.76, 0.02], [0.7, -0.3], [0.78, -0.48], [0.66, -0.76], [0.36, -0.79], [0.24, -0.86], [-0.08, -0.79], [-0.36, -0.86], [-0.52, -0.78], [-0.72, -0.8], [-0.77, -0.5], [-0.68, -0.34], [-0.78, -0.08], [-0.7, 0.2], [-0.77, 0.36], [-0.72, 0.62]], thick: 0.017 },
]
/** The smudge, as one of the nine sheets has it: a small moon with a cross on it, and a line of signs, of which every sheet has another two wrong. From -1 to 1 across and up. */
export const SMUDGED = 12
export const smudge = (sheet: number): Stroke[] => [
  { line: oval(0, 0.32, 0.36, 0.36, 26), thick: 0.03 },
  { line: oval(-0.13, 0.46, 0.08, 0.06, 9), thick: 0.016 }, { line: oval(-0.16, 0.16, 0.05, 0.04, 8), thick: 0.016 }, { line: oval(0.02, 0.1, 0.07, 0.045, 9), thick: 0.016 },
  { line: [[0.09, 0.42], [0.23, 0.28]], thick: 0.034 }, { line: [[0.23, 0.42], [0.09, 0.28]], thick: 0.034 },
  ...Array.from({ length: SMUDGED }, (_, i): Stroke[] => {
    // no two sheets have the same one wrong in the same way, so what they agree on is what it says
    const off = i === sheet % SMUDGED || i === (sheet * 5 + 7) % SMUDGED ? 1 + (sheet % (SIGNS.length - 1)) : 0
    return SIGNS[(floor(hash(i * 3, 11) * SIGNS.length) + off) % SIGNS.length].map((line): Stroke => ({ line: line.map(([u, v]): Point => [-0.85 + i * 0.145 + u * 0.1, -0.62 + v * 0.24]), thick: 0.022 }))
  }).flat(),
]
/** The marks under it, each by somebody from somewhere else: Uruk, Giza, Alexandria, the Andes, Rome, Nara, Salisbury, and Philadelphia. From -1 to 1 across, and -0.25 to 0.25 up. */
export const MARKED: Stroke[] = (() => {
  const all: Stroke[] = []
  const at = (i: number, thick: number, ...lines: Point[][]) => { for (const line of lines) all.push({ line: line.map(([u, v]): Point => [-0.86 + i * 0.232 + u * 0.085, v * 0.1 + (hash(i, 9) - 0.5) * 0.05]), thick }) }
  // a wedge, as a reed leaves it: a head, and a tail that gets thinner
  at(0, 0.011, [[-0.6, 0.9], [0.6, 0.9], [0, 0.3], [-0.6, 0.9]], [[0, 0.3], [0, -1]])
  // an eye, with what runs down from it
  at(1, 0.009, [[-1, 0.1], [-0.4, 0.55], [0.3, 0.5], [0.9, 0.1], [0.3, -0.25], [-0.4, -0.25], [-1, 0.1]], [[-0.02, 0.14], [0.02, 0.12]], [[-0.05, -0.3], [0, -0.95]], [[0.3, -0.25], [0.6, -0.65], [0.95, -0.6]], [[-1, 0.75], [-0.3, 1.05], [0.5, 1], [1, 0.65]])
  at(2, 0.011, [[-0.8, -1], [0, 1], [0.8, -1]], [[-0.47, -0.2], [0.47, -0.2]])
  // a knot in a cord that hangs
  at(3, 0.01, [[0, 1.3], [0, 0.5]], oval(0, 0.1, 0.5, 0.42, 12), [[-0.5, 0.3], [0.5, -0.1]], [[0, -0.32], [0.05, -1.3]])
  at(4, 0.008, ...[-1, -0.6, -0.2, 0.2, 0.6, 1].map((u, i): Point[] => [[u, 0.9 - (i % 3) * 0.1], [u + 0.06, -0.8 + (i % 2) * 0.15]]))
  at(5, 0.011, [[-0.85, 0.95], [0.85, 0.95], [0.85, -0.95], [-0.85, -0.95], [-0.85, 0.95]], [[-0.4, 0.5], [0.4, 0.5]], [[0, 0.5], [0, -0.55]], [[-0.45, 0], [0.45, 0]], [[-0.4, -0.55], [0.4, -0.55]])
  at(6, 0.012, [[0, 1.1], [0, -1.1]], [[-0.65, 0.4], [0.65, 0.4]])
  // 1774, in very neat writing
  at(7, 0.006, [[-1.25, 0.35], [-1, 0.6], [-1, -0.6]], [[-0.7, 0.6], [-0.1, 0.6], [-0.45, -0.6]], [[0.1, 0.6], [0.7, 0.6], [0.35, -0.6]], [[1.25, -0.6], [1.25, 0.6], [0.85, -0.15], [1.45, -0.15]])
  return all
})()
/** The same as bones(), for the picture or for what is under it. */
export const strokes = (all = STROKES): Bone[] => all.flatMap(({ line, thick, end = thick }) => line.slice(1).map((q, i): Bone => {
  const at = (k: number) => thick + ((end - thick) * k) / (line.length - 1)
  return [...line[i], ...q, at(i), at(i + 1)]
}))

// ---------- what is in the way ----------
/** A strip along a line, as thick as said, in pieces. */
const strip = (a: Point, b: Point, half: number): Point[] => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1; const [u, v] = [(-(b[1] - a[1]) / l) * half, ((b[0] - a[0]) / l) * half]; return [[a[0] + u, a[1] + v], [b[0] + u, b[1] + v], [b[0] - u, b[1] - v], [a[0] - u, a[1] - v]] }
const wall = (outline: Point[], low: number, high: number): Bare => ({ kind: 'wall', outline, low, high })
/** Whether the way between the rooms goes through the wall of one of them at an angle. */
const opening = (h: Hollow, a: number) => { const [x, , z] = side(h, a, 0.2); const [p, q] = h.id === 'day' ? [PASSAGE[0], PASSAGE[1]] : [PASSAGE[3], PASSAGE[4]]; const l = hypot(q[0] - p[0], q[1] - p[1]); const [u, v] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; const along = (x - p[0]) * u + (z - p[1]) * v; return along > -5 && along < l + 9 ? abs((x - p[0]) * v - (z - p[1]) * u) - TUBE.half : 9 }
/** How far a spot of a room's side is from the edge of a way through it: below zero there is no rock. */
export function through(h: Hollow, a: number, y: number) {
  const o = opening(h, a)
  const low = max(o, y - TUBE.high + 1.2 * (1 - max(0, -o) / TUBE.half) ** 2 * 2)
  if (h.id === 'dark') return low
  const [x, , z] = side(h, a, 0.2)
  return min(low, z > h.z + 10 ? mouthAt(x, CAVE + y) : 9)
}
/** Everything one bumps into or stands on, but for the land. */
export function caveSolids(): Bare[] {
  const all: Bare[] = []
  const { x0, x1, z0, z1 } = FIELD
  // the bottom of the field: one wades. Then its walls and the path
  all.push(wall(PIT, -4, -0.9))
  PATH.line.slice(1).forEach((b, i) => all.push(wall(strip(PATH.line[i], b, PATH.half + 1.5), -4, -0.1), wall(strip(PATH.line[i], b, PATH.half), -4, PATH.high)))
  for (const l of BUNDS) l.slice(1).forEach((b, i) => all.push(wall(strip(l[i], b, BUND), -4, 0)))
  all.push(wall([[x0, z0], [x1, z0], [x1, z0 - 1], [x0, z0 - 1]], -4, 0), wall([[x0, z1], [x1, z1], [x1, z1 + 1], [x0, z1 + 1]], -4, 0))
  for (const t of TOWERS) {
    const n = t === MAIN ? 44 : 22
    const ring = (y: number, k = 1) => Array.from({ length: n }, (_, i): Point => { const [x, , z] = onTower(t, (i / n) * 2 * PI, y); return [t.x + (x - t.x) * k, t.z + (z - t.z) * k] })
    const top = t.high * 0.97
    if (t !== MAIN) { all.push(wall(ring(5), -3, top)); continue }
    // hollow from the floor of the cave to over its roof, and open at the mouth
    all.push(wall(ring(5), -3, CAVE - 5), wall(ring(120), CAVE + 32, top))
    const [out, into] = [ring(CAVE + 4), ring(CAVE + 4, 0.9)]
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const q: Point[] = [out[i], out[j], into[j], into[i]]
      const open = [out[i], out[j]].every((p) => p[1] > -245 && abs(p[0]) < MOUTH.half + 7)
      all.push(wall(q, open ? CAVE + MOUTH.high + 1 : CAVE - 5, CAVE + 33))
    }
    all.push(wall([[-34, -232], [-MOUTH.half, -232], [-MOUTH.half, -240], [-34, -240]], CAVE - 1, CAVE + 26), wall([[MOUTH.half - 2.6, -231], [36, -231], [36, -240], [MOUTH.half - 2.6, -240]], CAVE - 1, CAVE + 26))
  }
  // the ladders, with something to hold on to
  for (const l of LADDERS) {
    const n = rungs(l)
    const each = (l.x1 - l.x0) / n
    for (let i = 0; i < n; i++) {
      const high = l.y0 + ((l.y1 - l.y0) * (i + 1)) / n
      const x = l.x0 + i * each
      all.push(wall([[x, l.z - l.half], [x + each + 0.1, l.z - l.half], [x + each + 0.1, l.z + l.half], [x, l.z + l.half]], high - 1.2, high))
      all.push(wall([[x, l.z + l.half], [x + each, l.z + l.half], [x + each, l.z + l.half + 0.3], [x, l.z + l.half + 0.3]], high - 1, high + 3))
    }
  }
  for (const l of LEDGES) all.push(wall([[l.x0, l.z0], [l.x1, l.z0], [l.x1, l.z1], [l.x0, l.z1]], l.low, l.high))
  // one floor under both rooms
  all.push(wall([[-106, -334], [36, -334], [36, -230], [-106, -230]], CAVE - 4, CAVE))
  for (const h of [DAY, DARK]) {
    const n = 52
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * 2 * PI, ((i + 1) / n) * 2 * PI]
      const mid = (a + b) / 2
      const [p, q] = [a, b].map((t): Point => { const all = [0.05, 0.25, 0.45].map((k) => side(h, t, k)); const r = min(...all.map(([x, , z]) => hypot(x - h.x, z - h.z))) - 0.25; return [h.x + sin(t) * r, h.z + cos(t) * r] })
      const out = ([x, z]: Point): Point => [h.x + (x - h.x) * 1.12, h.z + (z - h.z) * 1.12]
      if (!(h.id === 'day' && cos(mid) > 0.2 && abs(side(h, mid, 0.2)[0]) < MOUTH.half) && opening(h, mid) > -0.3) all.push(wall([p, q, out(q), out(p)], CAVE - 1, CAVE + h.high + 3))
      // the roof, in three rings
      for (let j = 0; j < 3; j++) {
        const [q0, q1] = [j / 3, (j + 1) / 3]
        const four = [[a, q0], [b, q0], [b, q1], [a, q1]].map(([t, q]) => roofAt(h, t, q))
        all.push(wall(four.map(([x, , z]): Point => [x, z]).filter((o, i, l) => !i || hypot(o[0] - l[i - 1][0], o[1] - l[i - 1][1]) > 0.01), min(...four.map((o) => o[1])), CAVE + h.high + 4))
      }
    }
  }
  // the way between them
  PASSAGE.slice(1).forEach((b, i) => {
    const a = PASSAGE[i]
    const l = hypot(b[0] - a[0], b[1] - a[1])
    const [u, v] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
    const [from, to] = [i ? -1.2 : 3, i === PASSAGE.length - 2 ? l - 5 : l + 1.2]
    for (const e of [-1, 1]) { const at = (k: number, d: number): Point => [a[0] + u * k - v * e * d, a[1] + v * k + u * e * d]; all.push(wall([at(from, TUBE.half - 0.4), at(to, TUBE.half - 0.4), at(to, TUBE.half + 1), at(from, TUBE.half + 1)], CAVE - 1, CAVE + TUBE.high + 1)) }
    all.push(wall(strip([a[0] + u * from, a[1] + v * from], [a[0] + u * to, a[1] + v * to], TUBE.half), CAVE + TUBE.high - 0.8, CAVE + TUBE.high + 1))
  })
  return all
}
const inOval = (h: Hollow, x: number, z: number, more = 1.05) => { const [u, w] = [x - h.x, z - h.z]; const [p, , q] = side(h, around(u, w), 0.1); return hypot(u, w) < hypot(p - h.x, q - h.z) * more }
const LOW = (y: number) => y > CAVE - 2 && y < CAVE + 28
export const inDark = (x: number, z: number, y: number) => LOW(y) && inOval(DARK, x, z)
export const inPassage = (x: number, z: number, y: number) => LOW(y) && PASSAGE.slice(1).some((b, i) => { const a = PASSAGE[i]; const [dx, dz] = [b[0] - a[0], b[1] - a[1]]; const k = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return hypot(x - a[0] - dx * k, z - a[1] - dz * k) < TUBE.half + 0.6 })
export const inCave = (x: number, z: number, y: number) => LOW(y) && z < -233 && (inOval(DAY, x, z, 1) || inPassage(x, z, y) || inOval(DARK, x, z))
/** How much daylight gets to a spot in there, from 1 in the mouth to 0. */
export function daylit(x: number, z: number) {
  const far = hypot(x * 0.55, min(0, z - MOUTH.z))
  const k = 1 / (1 + (far / 40) ** 2)
  // past the first bend there is none
  return k * smooth((z + 302) / 30) * (x < -44 ? 0 : 1)
}
/** Which way to go for whoever wants to get up there, or down again. */
export const WAY: Spot3[] = [[-16, 0.5, -196], [-14, 0.5, -215], [7.5, 20, -217], [23, 20, -217], [44.5, 40, -218], [46, 40, -227], [18, 56, -226], [2, CAVE, -236], [-13, CAVE, -268], [-20, CAVE, -286], [-25, CAVE, -299], [-32, CAVE, -309], [-42, CAVE, -313]]
export function lead(me: Spot3, to: [x: number, z: number, y?: number]): [x: number, z: number, y?: number] {
  const place = ([x, y, z]: Spot3) => { let [best, n] = [1e9, 0]; WAY.forEach((p, i) => { const d = hypot(p[0] - x, (p[1] - y) * 2.5, p[2] - z); if (d < best) [best, n] = [d, i] }); return n }
  const [from, end] = [place(me), place([to[0], to[2] ?? 0, to[1]])]
  const [far, last] = [inCave(me[0], me[2], me[1]) || me[1] > 8 || me[2] < -186, WAY.length - 1]
  if (from === end) return to
  const step = sign(end - from)
  // from the field one goes to its foot first
  const n = step > 0 && !far ? 0 : hypot(me[0] - WAY[from][0], me[2] - WAY[from][2]) < 5 || step < 0 ? from + step : from + (step > 0 && from < last ? 1 : 0)
  return n === end && end === last ? to : [WAY[n][0], WAY[n][2], WAY[n][1]]
}
