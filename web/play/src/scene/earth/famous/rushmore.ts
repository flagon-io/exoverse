/**
 * Mount Rushmore, which was called Six Grandfathers long before, and still is. In feet: z to the front, the terrace at 396 and the avenue of
 * flags behind it. The hill is three pieces of granite with a canyon between them: past the last head one gets behind all four, and there is a
 * doorway, as there really is one. The heads are carved out of balls and bars (carve.ts), eighty-two feet from the chin to the top, a third larger than they are, since a screen is smaller than a mountain.
 */
import * as T from 'three'
import { rect } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { CANYON, HALL } from '@/rules/places/sites'
import { made } from '@/engine/paint/finishes'
import type { Kit } from '@/scene/earth/landmarks'
import { type Corner, roomPaint, Solid } from '@/engine/paint/solid'
import { block, dig, ell, facing, hit, lay, melt, openness, rod, rough, type Shape, skin, sunlit } from './carve'

const { sin, cos, abs, max, min, PI, hypot } = Math
const paint = (c: string) => new T.Color(c)
const dot = (n: number) => { const v = sin(n * 12.9898) * 43758.5453; return v - Math.floor(v) }

// ---------- the four of them ----------
/** Where the hair begins, from one side over the forehead to the other: how far around (0 is the nose), and how high. */
type Edge = [around: number, y: number][]
type Head = {
  /** Where the middle of it is, and how it is turned: to the side, up, and over. */
  at: Corner; turn: number; up: number; over?: number
  wide: number; jaw: number; nose: [long: number, thick: number]; brow: number; deep: number; gaunt?: number
  edge: Edge
  /** The big masses of the hair, before it is cut off at its edge. */
  hair: (x: number, y: number, z: number) => number
  /** What grows on the face, or sits on it. */
  more?: (x: number, y: number, z: number) => number
  /** How far a spot is from what grows on the face. */
  tuft?: (x: number, y: number, z: number) => number
  /** Cuts in the hair, in ink: around, and how high. */
  cuts: Edge[]
}
const HALF = 41 // feet from the middle of a head to its top
const away = 9
/** Where the painted light comes from: from the left and well above, as on most mornings there. */
const LIGHT: Corner = [-0.6, 0.6, 0.53]
const both = (e: Edge): Edge => [...e.toReversed().map(([a, y]): [number, number] => [-a, y]), ...e]
const table = (t: [number, number][], x: number) => { let i = 1; while (i < t.length - 1 && t[i][0] < x) i++; const [[a, p], [b, q]] = [t[i - 1], t[i]]; return p + (q - p) * min(1, max(0, (x - a) / (b - a || 1))) }
const smooth = (k: number) => { const t = min(1, max(0, k)); return t * t * (3 - 2 * t) }
/** What the third has under his nose: two thick brushes that meet in the middle. */
const brush: Shape = (x, y, z) => { const a = abs(x); return melt(rod(a, y, z, [0.05, -0.385, 0.84], [0.28, -0.43, 0.74], 0.125, 0.125), rod(a, y, z, [0.28, -0.43, 0.74], [0.45, -0.57, 0.56], 0.12, 0.04), 0.06) + 0.012 * sin(a * 26) }
export const HEADS: Head[] = [
  {
    // combed back from the forehead, and full over the ears
    at: [-88, 246, 32], turn: -0.14, up: 0.03, wide: 1.02, jaw: 1.08, nose: [1.06, 0.9], brow: 1, deep: 1,
    edge: both([[0.05, 0.78], [0.4, 0.77], [0.66, 0.62], [0.84, 0.36], [0.97, 0], [1.06, -0.5], [3.2, -0.9]]),
    hair: (x, y, z) => {
      const a = abs(x)
      const cap = ell(x, y - 0.28, z + 0.12, 0.8, 0.79, 0.92) + 0.022 * sin(x * 17) * smooth((y - 0.5) * 4)
      const puff = rod(a, y, z, [0.66, 0.3, 0.02], [0.72, -0.34, -0.1], 0.17, 0.2) + 0.022 * sin((y - z * 0.5) * 19)
      return melt(melt(cap, puff, 0.12), rod(a, y, z, [0.6, -0.3, -0.25], [0.45, -1, -0.35], 0.24), 0.12)
    },
    cuts: [...[1, -1].flatMap((e) => [0.2, -0.02, -0.24].map((y): Edge => [[e * 1.06, y], [e * 1.3, y + 0.05], [e * 1.62, y - 0.02]]))],
  },
  {
    // younger, more of it, parted, and down to the jaw
    at: [-22, 220, 10], turn: 0.24, up: 0.12, over: -0.03, wide: 0.96, jaw: 0.98, nose: [1.02, 0.82], brow: 0.85, deep: 0.95,
    edge: [[-3.2, -0.9], [-1.06, -0.7], [-0.92, -0.2], [-0.8, 0.3], [-0.6, 0.62], [-0.3, 0.8], [0.1, 0.76], [0.45, 0.62], [0.72, 0.36], [0.9, -0.1], [1.04, -0.7], [3.2, -0.9]],
    hair: (x, y, z) => {
      const a = abs(x)
      const cap = ell(x, y - 0.28, z + 0.1, 0.82, 0.82, 0.92)
      const roll = rod(x, y, z, [-0.36, 0.86, 0.42], [0.52, 0.62, 0.44], 0.15, 0.18) + 0.02 * sin(x * 13 + y * 8)
      const fall = rod(a, y, z, [0.66, 0.42, 0.16], [0.68, -0.6, 0.06], 0.2, 0.24) + 0.024 * sin(y * 14 + z * 6)
      return melt(melt(cap, roll, 0.14), fall, 0.12)
    },
    cuts: [[[0.05, 0.84], [0.5, 0.72], [0.85, 0.46]], ...[1, -1].flatMap((e) => [0.3, 0, -0.3].map((y): Edge => [[e * 1, y], [e * 1.2, y - 0.12], [e * 1.4, y - 0.3]]))],
  },
  {
    // short, and brushed to one side
    at: [42, 191, -12], turn: 0.16, up: 0, wide: 1.06, jaw: 1.24, nose: [0.94, 1.02], brow: 1.25, deep: 1.15,
    edge: [[-3.2, -0.5], [-1.3, -0.1], [-1.08, 0.2], [-0.84, 0.42], [-0.66, 0.66], [-0.4, 0.74], [0, 0.66], [0.4, 0.6], [0.68, 0.52], [0.86, 0.34], [1.08, 0.16], [1.3, -0.1], [3.2, -0.5]],
    hair: (x, y, z) => melt(ell(x, y - 0.28, z + 0.12, 0.78, 0.78, 0.91), rod(x, y, z, [-0.4, 0.84, 0.4], [0.44, 0.7, 0.42], 0.13, 0.15) + 0.02 * sin(x * 15 + y * 9), 0.14),
    // the moustache, and as much of a pair of glasses as one can cut in stone: a ridge on the nose, and one on each cheek
    more: (x, y, z) => {
      const a = abs(x)
      const hairs = brush(x, y, z)
      const wire = min(rod(a, y, z, [0, 0.16, 0.8], [0.13, 0.13, 0.68], 0.035), rod(a, y, z, [0.13, 0.1, 0.7], [0.26, -0.05, 0.665], 0.022), rod(a, y, z, [0.26, -0.05, 0.665], [0.5, 0.02, 0.56], 0.022))
      return min(hairs, wire)
    },
    tuft: (x, y, z) => brush(x, y, z),
    cuts: [[[-0.4, 0.78], [0, 0.76], [0.4, 0.7], [0.7, 0.58]], [[-0.2, 0.88], [0.2, 0.84], [0.6, 0.72]], ...[1, -1].flatMap((e): Edge[] => [[[e * 0.09, -0.33], [e * 0.13, -0.5]], [[e * 0.27, -0.35], [e * 0.36, -0.54]], [[e * 0.44, -0.41], [e * 0.55, -0.58]]])],
  },
  {
    // thin, tired, and with a beard but no moustache
    at: [107, 189, 20], turn: -0.34, up: 0, wide: 0.92, jaw: 0.9, nose: [1.06, 0.92], brow: 1.3, deep: 1.25, gaunt: 1,
    edge: [[-3.2, -0.5], [-1.2, -0.2], [-1, 0.1], [-0.84, 0.4], [-0.62, 0.6], [-0.3, 0.66], [0.1, 0.74], [0.4, 0.78], [0.62, 0.66], [0.84, 0.4], [1, 0.1], [1.2, -0.2], [3.2, -0.5]],
    hair: (x, y, z) => {
      const cap = ell(x, y - 0.3, z + 0.12, 0.76, 0.8, 0.91)
      const heap = rod(x, y, z, [-0.56, 0.6, 0.3], [0.2, 0.94, 0.3], 0.18, 0.17)
      return melt(cap, heap, 0.14) + 0.03 * sin(x * 11 + z * 6 + y * 5)
    },
    more: (x, y, z) => {
      const a = abs(x)
      const side = rod(a, y, z, [0.64, 0.05, 0.1], [0.52, -0.6, 0.32], 0.12, 0.19)
      return melt(side, rod(a, y, z, [0.46, -0.76, 0.36], [0, -0.97, 0.62], 0.19, 0.24), 0.14) + 0.018 * sin(x * 12 + y * 4)
    },
    tuft: (x, y, z) => { const a = abs(x); return min(rod(a, y, z, [0.64, 0.05, 0.1], [0.52, -0.6, 0.32], 0.12, 0.19), rod(a, y, z, [0.46, -0.76, 0.36], [0, -0.97, 0.62], 0.19, 0.24)) },
    cuts: [[[-0.6, 0.68], [-0.35, 0.8], [0, 0.88]], [[0.45, 0.82], [0.7, 0.72], [0.95, 0.5]], ...[-0.62, -0.25, 0.2, 0.58].map((a): Edge => [[a, -0.8 + abs(a) * 0.1], [a * 0.96, -0.94], [a * 0.85, -1.08]])],
  },
]
const cutOff = (h: Head, x: number, y: number, z: number) => (table(h.edge, Math.atan2(x, z)) - y) * 0.75
const hairOf = (h: Head, x: number, y: number, z: number) => -melt(-h.hair(x, y, z), -cutOff(h, x, y, z), 0.15)
/** How far an eye is from the middle, how high, and how big. */
const EYE = [0.3, 0.115, 0.155]
/** One of them, in halves of a head: the chin is at -1 and the top at 1. */
const face = (h: Head): Shape => (x, y, z) => {
  const a = abs(x)
  const w = h.wide
  // the skull, the flat front of the face with its two sides, and a jaw nearly as wide as that
  let d = ell(x, y - 0.28, z + 0.12, 0.72 * w, 0.72, 0.84)
  d = melt(d, block(x, y + 0.14, z - 0.06, 0.61 * w, 0.62, 0.54, 0.36), 0.16)
  d = melt(d, block(x, y + 0.62, z - 0.14, 0.44 * h.jaw, 0.33, 0.45, 0.24), 0.16)
  d = melt(d, ell(x, y + 0.84, z - 0.5, 0.25 * h.jaw, 0.16, 0.2), 0.1)
  d = melt(d, ell(a - 0.43 * w, y + 0.09, z - 0.44, 0.19, 0.13, 0.2), 0.14)
  if (h.gaunt) d = dig(d, ell(a - 0.5 * w, y + 0.42, z - 0.62, 0.15, 0.2, 0.17), 0.18)
  // the ridge of the brow, and a deep hole under it with an eye in it
  d = melt(d, rod(a, y, z, [0.08, 0.27, 0.63], [0.5 * w, 0.27, 0.46], 0.115 * h.brow, 0.09 * h.brow), 0.08)
  const [ex, ey, er] = [EYE[0] * w, EYE[1], EYE[2]]
  d = dig(d, ell(a - ex, y - ey - 0.005, z - 0.82, 0.205, 0.125, 0.29 * h.deep), 0.045)
  const [u, v, q] = [a - ex, y - ey + 0.01, z - 0.455 + 0.03 * (h.deep - 1)]
  const ball = hypot(u, v, q)
  d = min(d, ball - er)
  d = min(d, max(ball - er - 0.032, 0.052 - v - 0.72 * u * u), max(ball - er - 0.018, v + 0.075))
  // a nose: a third of the face, with a ridge as wide as a street
  const [long, thick] = h.nose
  d = melt(d, rod(x, y, z, [0, 0.24, 0.62], [0, -0.19 * long, 0.9 * (0.5 + long / 2)], 0.085 * thick, 0.115 * thick), 0.07)
  d = melt(d, ell(a - 0.125 * thick, y + 0.225 * long, z - 0.74, 0.075 * thick, 0.07, 0.12), 0.035)
  // what is around the mouth, and the mouth: wide and shut tight
  d = melt(d, ell(x, y + 0.42, z - 0.5, 0.34, 0.17, 0.24), 0.1)
  d = melt(d, ell(x, y + 0.56, z - 0.48, 0.28, 0.12, 0.23), 0.1)
  const bow = 0.735 - x * x * 1.1
  d = melt(d, max(hypot((y + 0.425) * 0.9, z - bow) - 0.042, a - 0.25), 0.035)
  d = melt(d, max(hypot((y + 0.535) * 0.85, z - bow + 0.012) - 0.052, a - 0.21), 0.04)
  d = dig(d, max(hypot(y + 0.478, (z - bow - 0.03) * 0.5) - 0.016, a - 0.27), 0.02)
  d = dig(d, ell(x, y + 0.68, z - 0.77, 0.24, 0.045, 0.11), 0.07)
  // ears, and a neck that is mostly in the rock
  d = melt(d, ell(a - 0.68 * w, y - 0.02, z + 0.04, 0.06, 0.19, 0.12), 0.05)
  d = melt(d, rod(x, y, z, [0, -0.55, -0.16], [0, -1.7, -0.3], 0.5, 0.56), 0.1)
  const more = h.more?.(x, y, z) ?? away
  return min(melt(d, hairOf(h, x, y, z), 0.05), more < 0.25 ? melt(d, more, h.gaunt ? 0.09 : 0.035) : away)
}
/** Above zero for hair, below it for skin. */
const hairy = (h: Head, [x, y, z]: Corner) => max(-cutOff(h, x, y, z), 0.04 - (h.tuft?.(x, y, z) ?? away))
/** Below zero is the block. Its upper corners are round, so that an open mouth is a mouth and not a slot for letters. */
const loosened = (h: Head, x: number, y: number) => { const [u, v] = [abs(x) - JAW.half + JAW.round, y - gap(h, x) + JAW.round]; return hypot(max(u, 0), max(v, 0)) + min(max(u, v), 0) - JAW.round }
/** From the measure of a head to where it is on the hill, and the same for which way something faces. */
function seat(h: Head) {
  const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(-h.up, h.turn, h.over ?? 0, 'YXZ'))
  const v = new T.Vector3()
  return {
    move: (p: Corner): Corner => { v.set(...p).applyMatrix4(m); return [h.at[0] + v.x * HALF, h.at[1] + v.y * HALF, h.at[2] + v.z * HALF] },
    /** Which way something from the hill's side comes from for the head. */
    own: (n: Corner): Corner => { v.set(...n).applyMatrix4(m.clone().transpose()); return [v.x, v.y, v.z] },
    way: (n: Corner): Corner => { v.set(...n).applyMatrix4(m); return [v.x, v.y, v.z] },
  }
}
/** Columns closer together where the face is, rows closer together between the brows and the chin. */
const ROWS: [until: number, y: number][] = [[0, -1.3], [0.08, -1.04], [0.4, -0.36], [0.52, -0.08], [0.74, 0.36], [0.86, 0.66], [1, 0.66]]
function ray(wide: number, high: number) {
  return (i: number, j: number) => {
    const s = (i / wide) * 2 - 1
    const a = s * (1.12 + 0.86 * s * s)
    const t = j / high
    const k = max(1, ROWS.findIndex(([until]) => t <= until + 1e-9))
    const [[t0, y0], [t1, y1]] = [ROWS[k - 1], ROWS[k]]
    const y = y0 + ((y1 - y0) * (t - t0)) / (t1 - t0)
    const up = max(0, (t - 0.86) / 0.14) * 1.5
    const way: Corner = [-sin(a) * cos(up), -sin(up), -cos(a) * cos(up)]
    return { from: [-way[0] * 1.6, y - way[1] * 1.6, -0.02 - way[2] * 1.6] as Corner, way, far: 1.58 }
  }
}
/**
 * A piece that is cut loose, and moves as one: which corners, and how far it goes along `by`, or how far it turns around `axis` through `about`.
 * It is stone: a piece like that never bends, and nothing around it does.
 */
export type Loosened = { index: number[]; by?: Corner; about?: Corner; axis?: Corner; angle?: number }
/** What moves when one of them talks, and when it blinks, and what may come off at that. */
export type Alive = { jaw: Loosened; lids: Loosened[]; crumbs: Loosened[]; /** Where the front of it is, and which way it looks. */ at: Corner; way: Corner }
/** The jaw is a block between two straight cuts from the corners of the mouth down: how far each is from the middle, how high the cut above it is, and how far it opens. */
const JAW = { half: 0.245, round: 0.1, open: [0, -0.1, -0.015] as Corner }
const gap = (h: Head, x: number) => (h.more && !h.gaunt ? -0.572 - x * x * 0.3 : -0.478 - x * x * 0.16)

/** The edge of the upper lids, and what is under the nose: nothing else on a face is a line. */
const lines = (h: Head): [number, number][][] => [
  ...[-1, 1].flatMap((k): [number, number][][] => [
    Array.from({ length: 7 }, (_, i): [number, number] => { const u = (i / 6 - 0.5) * 0.36; return [k * EYE[0] * h.wide + u, 0.158 - u * u * 1.6] }),
  ]),
  [[-0.13, -0.3], [0, -0.325], [0.13, -0.3]],
]
/** Takes out every patch of light or shade that is smaller than so many spots, and whoever is left is a plane. */
function clean(v: number[], wide: number, high: number, least: number) {
  for (const sign of [1, -1]) {
    const seen = new Uint8Array(v.length)
    for (let n = 0; n < v.length; n++) {
      if (seen[n] || v[n] * sign < 0) continue
      const [all, todo] = [[] as number[], [n]]
      seen[n] = 1
      while (todo.length) {
        const m = todo.pop()!
        all.push(m)
        const [i, j] = [m % (wide + 1), Math.floor(m / (wide + 1))]
        for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) { const q = b * (wide + 1) + a; if (a >= 0 && b >= 0 && a <= wide && b <= high && !seen[q] && v[q] * sign >= 0) seen[q] = 1, todo.push(q) }
      }
      if (all.length < least) for (const m of all) v[m] = -sign * 0.2
    }
  }
  return v
}
/** The same, a little blurred: a chisel that wide makes no crumbs. */
const blur = (v: number[], wide: number, high: number) => v.map((c, n) => { const [i, j] = [n % (wide + 1), Math.floor(n / (wide + 1))]; const at = (a: number, b: number) => v[min(high, max(0, b)) * (wide + 1) + min(wide, max(0, a))]; return (c * 4 + 2 * (at(i - 1, j) + at(i + 1, j) + at(i, j - 1) + at(i, j + 1)) + at(i - 1, j - 1) + at(i + 1, j - 1) + at(i - 1, j + 1) + at(i + 1, j + 1)) / 16 })
let heads: { f: Shape; own: (n: Corner) => Corner; h: Head }[] | null = null
/** All four in one, in feet, for the shadow that one of them throws on the next, and on the wall. */
const crowd: Shape = (x, y, z) => {
  heads ??= HEADS.map((h) => ({ f: face(h), own: seat(h).own, h }))
  let d = 1e3
  for (const { f, own, h } of heads) {
    const [u, v, w] = [x - h.at[0], y - h.at[1], z - h.at[2]]
    const far = hypot(u, v, w)
    d = min(d, far > 62 ? far - 52 : f(...own([u / HALF, v / HALF, w / HALF])) * HALF)
  }
  return d
}

/** A line as somebody with a brush would do it: thin at its ends, and part of the stone, since ink from a pen is gone at that distance. */
function stroke(s: Solid, line: Corner[], way: Corner, wide: number, c: T.Color) {
  const off = line.map((_, i): Corner => {
    const [a, b] = [line[max(0, i - 1)], line[min(line.length - 1, i + 1)]]
    const d = [0, 1, 2].map((n) => b[n] - a[n])
    const q = [d[1] * way[2] - d[2] * way[1], d[2] * way[0] - d[0] * way[2], d[0] * way[1] - d[1] * way[0]]
    const l = (wide / 2) * (0.3 + 0.7 * sin((PI * i) / (line.length - 1))) / (hypot(q[0], q[1], q[2]) || 1)
    return [q[0] * l, q[1] * l, q[2] * l]
  })
  const at = (i: number, k: number) => line[i].map((v, n) => v + off[i][n] * k + way[n] * 0.22) as Corner
  for (let i = 1; i < line.length; i++) {
    s.triangles([at(i - 1, -1), at(i, -1), at(i, 1), at(i - 1, -1), at(i, 1), at(i - 1, 1)], c)
  }
}

function carveHead(s: Solid, h: Head, fine: boolean): Alive | null {
  const [wide, high] = fine ? [38, 50] : [22, 28]
  const [shut, to] = [face(h), seat(h)]
  const [dark, glint] = ['#38312f', '#fbf6ea'].map(paint)
  const [stone, hair] = [['#efe5d3', '#baa895', '#85736a'], ['#cfbda3', '#988472', '#6c5a50']].map((t) => t.map(roomPaint))
  const how = ray(wide, high)
  const still = skin(shut, wide, high, how, 0.012)
  // the shade is painted on: the sun's own shadows end long before the terrace, and a face is made of them. Planes, not crumbs
  const open = blur(still.at.map((p, n) => openness(shut, p, still.way[n], 0.2)), wide, high)
  const sun = still.at.map((p) => { const [q, w] = [to.move(p), to.way(facing(shut, p, 0.05))]; return sunlit(crowd, q, w, LIGHT, 58, 1.1) })
  const least = fine ? 26 : 8
  const shade = clean(blur(sun, wide, high).map((v, n) => min(v, (open[n] - 0.42) * 2)), wide, high, least)
  const depth = clean(open.map((v) => (v - 0.47) * 2), wide, high, least / 2)
  const loose = lay(s, still, (_i, _j, _mid, tone, kind) => (kind ? stone : hair)[tone], to.move, to.way, (n) => { const [x, y, z] = still.at[n]; return [shade[n], depth[n], hairy(h, still.at[n]), ...(fine ? [z < 0 ? 1 : loosened(h, x, y)] : [])] })
  /** A spot on the face, seen from the front. */
  const on = (f: Shape, x: number, y: number, off = 0.008): Corner => { const p = hit(f, [x, y, 1.5], [0, 0, -1], 2, 0.02) ?? [x, y, 0.5]; return [p[0], p[1], p[2] + off] }
  /** And one from any side: around, and how high. */
  const around = (a: number, y: number): Corner => { const way: Corner = [-sin(a), 0, -cos(a)]; const p = hit(shut, [-way[0] * 1.7, y, -way[2] * 1.7], way, 1.7, 0.02) ?? [0, y, 0]; return [p[0] - way[0] * 0.032, p[1] + 0.006, p[2] - way[2] * 0.032] }
  // the eyes: a hole under the lid, with a shaft of stone left standing in it that catches the light. That is how they did it, and it is why they look at something far away
  for (const k of [-1, 1]) {
    const [x, y] = [k * EYE[0] * h.wide, 0.136]
    const rim = Array.from({ length: 9 }, (_, i): Corner => { const a = PI + (i / 8) * PI; return to.move(on(shut, x + cos(a) * 0.072, min(EYE[1] + 0.03, y + sin(a) * 0.08), 0.009)) })
    const eye = to.move(on(shut, x, y - 0.024, 0.011))
    for (let i = 0; i < 9; i++) s.triangles([eye, rim[i], rim[(i + 1) % 9]], dark)
    const c = on(shut, x, y - 0.036, 0.015)
    const peg: Corner[] = [[-0.034, -0.004], [-0.008, -0.004], [-0.008, 0.024], [-0.034, 0.024]].map(([u, v]) => to.move([c[0] + u, c[1] + v, c[2]]))
    s.triangles([peg[0], peg[1], peg[2], peg[0], peg[2], peg[3]], glint)
  }
  const [thick, front] = [fine ? 1.15 : 1.7, to.way([0, 0, 1])]
  // up close the lids bring their own
  lines(h).forEach((line, i) => (i > 1 || !fine) && stroke(s, line.map(([x, y]) => to.move(on(shut, x, y))), front, i > 1 ? thick * 0.9 : thick * 1.35, dark))
  // where the hair begins, and a few cuts in it
  const curve = (e: Edge, k: number) => Array.from({ length: k + 1 }, (_, i): [number, number] => { const a = e[0][0] + ((e.at(-1)![0] - e[0][0]) * i) / k; return [a, table(e, a)] })
  const ink = (line: Edge, w: number) => { const mid = line[line.length >> 1][0]; stroke(s, line.map(([a, y]) => to.move(around(a, y))), to.way([sin(mid), 0.2, cos(mid)]), w, dark) }
  const [first, last] = [h.edge[1][0], h.edge.at(-2)![0]]
  const whole = curve([[first, 0], ...h.edge.slice(1, -1), [last, 0]].map(([a]) => [a, table(h.edge, a)] as [number, number]), 30)
  for (let i = 0; i < 30; i += 10) ink(whole.slice(i, i + 11), thick * 1.5)
  if (fine) for (const c of h.cuts) ink(curve(c.toSorted((a, b) => a[0] - b[0]), 5), thick * 0.75)
  // the mouth: one line on what stays, and the same once more on what goes down
  const lips = Array.from({ length: 9 }, (_, i): Corner => { const x = (i / 4 - 1) * (h.more && !h.gaunt ? 0.2 : JAW.half); return to.move(on(shut, x, gap(h, x) - 0.03 * smooth((abs(x) - 0.17) / 0.08), 0.012)) })
  stroke(s, lips, front, thick * 1.3, dark)
  if (!fine) return null
  /** Whatever is drawn in there can move by itself. */
  const piece = (draw: () => void): number[] => { const from = s.size * 3; draw(); return Array.from({ length: s.size * 3 - from }, (_, n) => from + n) }
  const inner = (p: Corner): Corner => to.own([0, 1, 2].map((n) => (p[n] - h.at[n]) / HALF) as Corner)
  const four = (a: Corner, b: Corner, c: Corner, d: Corner, t: T.Color) => s.triangles([a, b, c, a, c, d], t)
  // where the block was cut out the stone has a thickness, on both sides of the cut, and behind it is a hole
  const [flesh, hole] = [stone[2], paint('#45362f')]
  const wallsOf = (deep: number, top: T.Color | null, sides: T.Color | null, from = 0) => { for (const [p, q] of loose.seam) { const [a, b] = [inner(p), inner(q)]; if (max(a[1], b[1]) < -1.02) continue; const c = abs(abs(a[0]) - JAW.half) < 0.02 && abs(abs(b[0]) - JAW.half) < 0.02 ? sides : top; if (!c) continue; const back = ([x, y, z]: Corner) => to.move([x, y, max(0, z - deep)]); const front = ([x, y, z]: Corner) => to.move([x, y, max(0, z - from)]); four(from ? front(a) : p, from ? front(b) : q, back(b), back(a), c) } }
  // light still gets to the first bit of it
  wallsOf(0.07, flesh, null)
  wallsOf(0.24, hole, null, 0.07)
  wallsOf(0.24, null, flesh)
  const z = on(shut, 0, gap(h, 0))[2] - 0.23
  const [w, up, down] = [JAW.half + 0.02, gap(h, 0) + 0.04, gap(h, 0) - 0.3]
  four(to.move([-w, down, z]), to.move([w, down, z]), to.move([w, up, z]), to.move([-w, up, z]), hole)
  const jaw: Loosened = { index: [...loose.corners, ...piece(() => { wallsOf(0.15, stone[1], flesh); stroke(s, lips, front, thick * 1.1, dark) })], by: to.way(JAW.open).map((v) => v * HALF) as Corner }
  // the lids are shells around the eyes, up under the brow until they come down
  const lid = stone[0].clone().lerp(stone[1], 0.6)
  const lids = [-1, 1].map((k): Loosened => {
    const c: Corner = [k * EYE[0] * h.wide, EYE[1] - 0.01, 0.455 - 0.03 * (h.deep - 1)]
    const r = EYE[2] + 0.025
    /** Over the eye: from its lower edge up, and from one side to the other. */
    const shell = (i: number, j: number): Corner => {
      const a = (i / 8 - 0.5) * 2.5
      const u = sin(a) * r * 0.98
      const low = Math.asin(min(0.9, (0.05 - 1.3 * u * u) / r))
      const e = low + (1.15 * j) / 4
      return [sin(a) * cos(e) * r, sin(e) * r, cos(a) * cos(e) * r]
    }
    const at = (p: Corner) => to.move([c[0] + p[0], c[1] + p[1], c[2] + p[2]])
    const index = piece(() => {
      for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) {
        const q = [shell(i, j), shell(i + 1, j), shell(i + 1, j + 1), shell(i, j + 1)]
        for (const three of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) s.painted(three.map(at), [lid, lid, lid], three.flatMap((p) => to.way(p.map((v) => v / r) as Corner)))
      }
      stroke(s, Array.from({ length: 9 }, (_, i) => at(shell(0.6 + i * 0.85, 0).map((v) => v * 1.03) as Corner)), front, thick * 1.35, dark)
    })
    return { index, about: at([0, 0, 0]), axis: to.way([1, 0, 0]), angle: 0.66 }
  })
  // a few crumbs wait inside for the first word
  const crumbs = Array.from({ length: 5 }, (_, i): Loosened => {
    const [x, y] = [(i / 4 - 0.5) * 0.44, gap(h, 0) - 0.03]
    const out = on(shut, x, y, 0.03)
    const index = piece(() => s.add(new T.TetrahedronGeometry(0.5 + 0.4 * dot(i * 3 + h.at[0]), 0).rotateY(i).translate(...to.move([out[0], out[1], 0.2])), stone[i % 2 ? 1 : 2], 0))
    return { index, by: to.way([0, 0, out[2] - 0.2]).map((v) => v * HALF) as Corner }
  })
  return { jaw, lids, crumbs, at: to.move([0, 0, 1]), way: to.way([0, 0, 1]) }
}

// ---------- the wall they are cut out of ----------
/** How high the wall goes, how high it comes up under the chins, and how far to the front it is over that: from the left to the right. */
const TOP: [number, number][] = [[-196, 196], [-160, 232], [-128, 258], [-60, 252], [-20, 242], [12, 232], [34, 212], [66, 214], [82, 218], [92, 232], [140, 236], [178, 240], [206, 216]]
const CHIN: [number, number][] = [[-160, 184], [-124, 200], [-58, 198], [-46, 184], [2, 178], [14, 146], [72, 145], [80, 143], [136, 143], [146, 152], [200, 160]]
const OVER: [number, number][] = [[-196, -40], [-172, 8], [-136, 28], [-120, 22], [-108, 0], [-62, -2], [-52, 4], [-40, -14], [0, -14], [10, 2], [20, -24], [64, -24], [73, 2], [82, 12], [92, 2], [126, 4], [136, 32], [172, 30], [206, -40]]
const edge = (y: number) => 0.08 + max(0, y + 2.1) * 0.3
const lapel = (y: number) => edge(y) + (y > -1.5 ? 0.34 - (y + 1.5) * 0.3 : 0.05 + (y + 2.1) * 0.5)
/** How far to the front it is at a spot. */
function sheer(x: number, y: number) {
  const k = smooth((y - table(CHIN, x) - 4) / 16)
  // from the slope up it leans back a little, and it comes forward under everybody who has a chin
  let low = 44 - (y - 40) * 0.13 - 34 * smooth((abs(x - 4) - 158) / 40) - max(0, 40 - y) * -0.3
  for (const h of HEADS) low += (h.at[2] > 12 ? 22 : h.at[2] > 0 ? 11 : 0) * Math.exp(-(((x - h.at[0]) / 46) ** 2)) * smooth((y - h.at[1] + 150) / 90)
  // the coat of the first one, as far as they got: a collar and two lapels, and then the money was gone
  const [u, v] = [abs(x + 88) / HALF, (y - 246) / HALF]
  if (v < -0.95 && v > -2.1) low += (u < edge(v) ? -3.5 : u < lapel(v) ? 3.4 : 0) * smooth((v + 2.1) * 3)
  const z = low + (table(OVER, x) - low) * k - max(0, y - table(TOP, x)) ** 1.35 * 1.6
  const calm = min(1, max(0, worked([x, y, 0]) - 0.8) * 2)
  return max(-56, z + (3.4 * rough(x / 34, y / 52, 2) + 1.5 * rough(x / 13, y / 24, 7)) * (0.3 + 0.9 * calm))
}
const wall: Shape = (x, y, z) => (z - sheer(x, y)) * 0.6
function sheet(s: Solid, fine: boolean) {
  const [wide, high] = fine ? [58, 40] : [34, 24]
  const both: Shape = (x, y, z) => min(wall(x, y, z), crowd(x, y, z))
  const [at, way]: [Corner[], Corner[]] = [[], []]
  for (let j = 0; j <= high; j++) for (let i = 0; i <= wide; i++) {
    const [x, y] = [-196 + (402 * i) / wide, -3 + (268 * j) / high]
    // what is over its top folds down behind it
    const z = sheer(x, y)
    const p: Corner = z < -50 ? [x, min(y, 196), -57] : [x, y, z]
    at.push(p), way.push(facing(wall, p, 3))
  }
  const sun = clean(blur(at.map((p, n) => sunlit(both, p, way[n], LIGHT, 52, 2)), wide, high), wide, high, fine ? 22 : 8)
  const deep = clean(blur(at.map((p, n) => (openness(both, p, way[n], 11) - 0.4) * 2), wide, high), wide, high, fine ? 14 : 5)
  lay(s, { wide, high, at, way }, (_i, _j, _mid, tone, kind) => (kind ? RAW : CLOTH)[tone], (p) => p, (n) => n, (n) => [sun[n], deep[n], 1.02 - worked(at[n]) - 0.14 * rough(at[n][0] / 26, at[n][1] / 26, 4)])
  const ink = paint('#4a3f3a')
  const on = (x: number, y: number): Corner => [x, y, sheer(x, y) + 2.6]
  const wideInk = fine ? 1 : 1.6
  for (const e of [-1, 1]) {
    const line = (f: (v: number) => number, v0: number, v1: number) => stroke(s, Array.from({ length: 9 }, (_, i) => { const v = v0 + ((v1 - v0) * i) / 8; return on(-88 + e * f(v) * HALF, 246 + v * HALF) }), [0, 0.1, 1], wideInk, ink)
    line(edge, -2, -1.18)
    line(lapel, -2, -1.52)
    line(lapel, -1.47, -1.12)
    stroke(s, [on(-88 + e * lapel(-1.52) * HALF, 246 - 1.52 * HALF), on(-88 + e * (lapel(-1.5) - 0.1) * HALF, 246 - 1.47 * HALF), on(-88 + e * lapel(-1.47) * HALF, 246 - 1.44 * HALF)], [0, 0.1, 1], wideInk, ink)
  }
}

// ---------- the hill ----------
/** [x, y, z, half as wide, high, deep] of each lump of it. */
type Lump = [number, number, number, number, number, number]
/** Fat fingers of granite, side by side, the way it weathers: from x0 to x1, as high as said, and rounder the higher up. */
const fingers = (x0: number, x1: number, many: number, z: number, deep: number, high: (x: number) => number, seed: number): Lump[] => Array.from({ length: many }, (_, i): Lump => {
  const x = x0 + ((x1 - x0) * (i + 0.5 + (dot(i * 3 + seed) - 0.5) * 0.7)) / many
  const row = i % 3
  const top = high(x) * [1, 0.72, 0.42][row] * (0.9 + 0.2 * dot(i * 7 + seed))
  const half = top * (row ? 0.42 : 0.55)
  return [x, top - half, z + row * deep * 0.3 + 10 * dot(i + seed), ((x1 - x0) / many) * (1.35 + 0.8 * dot(i * 5 + seed)), half, deep * (0.72 + 0.4 * dot(i * 9 + seed))]
})
const LEFT: Lump[] = [[-262, 128, -20, 104, 140, 60], [-384, 60, -20, 60, 90, 54], ...fingers(-430, -158, 26, -10, 44, (x) => 282 - 0.0052 * (x + 250) ** 2, 3)]
const MIDDLE: Lump[] = [[-158, 196, -10, 38, 62, 44], ...fingers(160, 240, 9, -12, 40, (x) => 262 - 0.9 * max(0, x - 196), 11)]
const RIGHT: Lump[] = [[352, 84, -16, 82, 108, 50], ...fingers(272, 440, 19, -8, 42, (x) => 252 - 0.011 * (x - 350) ** 2, 23)]
const BACK: Lump[] = [[-330, 70, -190, 110, 130, 92], [-180, 100, -196, 100, 130, 96], [-40, 110, -210, 110, 130, 108], [96, 100, -214, 120, 128, 114], [230, 104, -206, 96, 134, 104], [350, 80, -186, 90, 130, 92], ...fingers(-420, 420, 26, -190, 60, (x) => 232 - 0.0005 * x * x, 31)]
const lumps = (all: Lump[], k: number): Shape => (x, y, z) => { let d = 1e3; for (const [a, b, c, u, v, w] of all) { if (abs(x - a) > u + 60) continue; d = melt(d, ell(x - a, y - b, z - c, u, v, w), k) } return d }
/** Which of them one is on. */
const owner = (all: Lump[], [x, y, z]: Corner) => { let [d, n] = [1e3, -1]; all.forEach(([a, b, c, u, v, w], i) => { const e = ell(x - a, y - b, z - c, u, v, w); if (e < d) [d, n] = [e, i] }); return d < 5 ? n : -1 }
const grain = (x: number, y: number, z: number) => 4 * rough(x / 44, y / 70, z / 40) + 1.4 * rough(x / 15, y / 34, z / 15)
const [left, middle, right, back] = [lumps(LEFT, 3), lumps(MIDDLE, 3), lumps(RIGHT, 3), lumps(BACK, 6)]
/** The rock behind the wall, as it has always been. */
const nature: Shape = (x, y, z) => max(melt(min(left(x, y, z), middle(x, y, z)), block(x - 6, y - 90, z + 44, 190, 112, 14, 10), 9) + grain(x, y, z), -(z + 58))
const front: Shape = (x, y, z) => (x > -196 && x < 206 ? min(nature(x, y, z), wall(x, y, z)) : nature(x, y, z))
const side: Shape = (x, y, z) => max(right(x, y, z) + grain(x, y, z), -(z + 58))
const rear: Shape = (x, y, z) => max(back(x, y, z) + grain(x, y, z), z + 92 + 2 * rough(x / 20, y / 26, 3))
/** A hill from one end to the other, over its top and down behind: rays all around a line that runs through it. */
function hill(s: Solid, f: Shape, all: Lump[], [x0, x1]: [number, number], z: number, wide: number, high: number, look: (n: Corner, mid: Corner) => T.Color | null) {
  const spot = (i: number, j: number) => ({ x: x0 + ((x1 - x0) * (i + (i && i < wide ? (dot(i * 13 + j * 7) - 0.5) * 0.62 : 0))) / wide, a: -0.03 + (PI + 0.06) * ((j + (j && j < high ? (dot(i * 5 + j * 11) - 0.5) * 0.5 : 0)) / high) })
  const k = skin(f, wide, high, (i, j) => {
    const { x, a } = spot(i, j)
    const way: Corner = [0, -sin(a), -cos(a)]
    // from the ground up at both ends, since nothing may end in the air
    return { from: [x, 2 - way[1] * 340, z - way[2] * 340], way, far: 336 }
  }, 2.2)
  const move = (p: Corner): Corner => [p[0], max(-3, p[1]), p[2]]
  lay(s, k, (i, j, mid) => look(k.way[j * (wide + 1) + i], mid), move)
  // ink runs down where two of them meet, on the side that people see
  const whose = Array.from({ length: wide * high }, (_, n) => { const [i, j] = [n % wide, Math.floor(n / wide)]; return owner(all, [0, 1, 2].map((c) => (k.at[j * (wide + 1) + i][c] + k.at[(j + 1) * (wide + 1) + i + 1][c]) / 2) as Corner) })
  for (let j = 0; j < high * 0.62; j++) for (let i = 1; i < wide; i++) {
    const [a, b] = [whose[j * wide + i - 1], whose[j * wide + i]]
    const [p, q] = [k.at[j * (wide + 1) + i], k.at[(j + 1) * (wide + 1) + i]]
    if (a === b || a < 0 || b < 0 || p[1] < 0 || worked(p) < 1.02 || dot(min(a, b) * 31 + max(a, b) * 7) > 0.62) continue
    const o = (p: Corner, n: number): Corner => { const w = k.way[n]; return [p[0] + w[0] * 0.6, p[1] + w[1] * 0.6, p[2] + w[2] * 0.6] }
    s.line(o(p, j * (wide + 1) + i), o(q, (j + 1) * (wide + 1) + i))
  }
}
/** Below 1 it is where people have worked. */
const worked = ([x, y]: Corner) => hypot((x - 10) / 158, (y - 184) / 100)
const [ROCK, WARM, COOL, PALE, MOSS] = [paint('#9c8d80'), paint('#ab8f74'), paint('#887c76'), paint('#c0b19f'), paint('#93926f')]
/** They are lit after dark, as every evening, and the rock around them isn't. */
const CLOTH = ['#dccfba', '#ab9988', '#7f6d62'].map(roomPaint)
const RAW = ['#b3a493', '#8b7d72', '#6d605a'].map(paint)
const rock = (n: Corner, mid: Corner) => {
  const [x, y, z] = mid
  const w = worked(mid) + 0.12 * rough(x / 30, y / 30, 4)
  if (w < 0.96 && n[1] < 0.8) return PALE
  const k = rough(x / 46 + 9, y / 80, z / 60)
  return n[1] > 0.66 && y > 60 ? (k > -0.15 ? MOSS : ROCK) : k > 0.34 ? WARM : k < -0.4 ? COOL : ROCK
}
/** What the drills left: short level scratches, row under row. */
function scratches(s: Solid, many: number) {
  for (let n = 0; n < many; n++) {
    const [x, y, l] = [-140 + 300 * dot(n * 3.7), 96 + 7 * Math.floor(dot(n * 9.1) * 12), 3 + dot(n * 5.3) * 8]
    const line = [0, 0.5, 1].map((k) => hit(front, [x + l * k, y + sin(x) * 1.4, 120], [0, 0, -1], 160, 3))
    if (line.every((p) => p) && abs(line[0]![2] - line[2]![2]) < 4) s.line(...line.map((p): Corner => [p![0], p![1], p![2] + 0.6]))
  }
}
/** A pine: a trunk, and skirts over each other. */
export function pine(s: Solid, x: number, z: number, high: number, y = 0, green = 0) {
  const r = high * 0.2
  s.add(new T.CylinderGeometry(high * 0.018, high * 0.028, high * 0.3, 5, 1, true).translate(x, y + high * 0.13, z), paint('#6b4a37'), 90)
  for (let i = 0; i < 3; i++) s.add(new T.ConeGeometry(r * (1 - i * 0.24), high * 0.42, 7, 1, i > 0).rotateY(x + i).translate(x, y + high * (0.36 + i * 0.215), z), paint([['#3f6b4a', '#4a7a50'], ['#365f46', '#437049'], ['#4d7548', '#5b8450']][green % 3][i % 2]), 60)
}
/** How high the slope of what was blasted off is at a spot. */
export const talus = (x: number, z: number) => max(0, 108 * (1 - hypot((x - 34) / 150, 0)) - (z - 30) * 0.56) * min(1, max(0, (z - 24) / 10))

export const TERRACE = 396
/** Lets a picture through between two pieces of work: all of it at once takes half a second. */
const breathe = () => new Promise<void>((then) => setTimeout(then, 0))
/** Its three hills, with a doorway left out of the back. */
function hills(s: Solid, n: number) {
  hill(s, nature, [...LEFT, ...MIDDLE], [-440, CANYON.x0], -14, Math.round(60 * n), Math.round(22 * n), rock)
  hill(s, side, RIGHT, [CANYON.x1, 446], -14, Math.round(20 * n), Math.round(20 * n), rock)
  hill(s, rear, BACK, [-440, 440], -180, Math.round(42 * n), Math.round(20 * n), (way, mid) => (abs(mid[0] - HALL.x) < (mid[2] < -118 ? 26 : 12) && mid[1] < 26 && mid[2] > -160 ? null : rock(way, mid)))
}
export async function rushmore(k: Kit): Promise<Alive[]> {
  const s = k.s
  hills(s, 1)
  const alive: Alive[] = []
  for (const h of HEADS) { await breathe(); alive.push(carveHead(s, h, true)!) }
  await breathe()
  sheet(s, true)
  slope(s, true)
  scratches(s, 30)
  doorway(k)
  terrace(k)
  walls(k)
  return alive
}
/** The same for whoever is a mile away. */
export function rushmoreFar(k: Kit) {
  hills(k.s, 0.72)
  for (const h of HEADS) carveHead(k.s, h, false)
  sheet(k.s, false)
  slope(k.s, false)
}
function slope(s: Solid, fine: boolean) {
  const [grit, stones] = [made('rubble', '#aaa093', { size: 8 }), ['#c0b6a7', '#a79c8e', '#b5a48f'].map(paint)]
  const [w, h] = fine ? [18, 12] : [8, 6]
  const at = (i: number, j: number): Corner => { const [x, z] = [-118 + (304 * i) / w, 28 + (200 * j) / h]; return [x, talus(x, z) - 0.6 + (talus(x, z) > 1 ? 2.4 * rough(x / 16, z / 16, 1) : 0), z] }
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
    const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
    if (q.every((p) => p[1] < 0)) continue
    s.triangles([q[0], q[2], q[1], q[0], q[3], q[2]], grit)
  }
  if (!fine) return
  for (let i = 0; i < 40; i++) {
    const [x, z] = [-104 + 280 * dot(i * 3.3), 46 + 172 * dot(i * 7.9) ** 1.2]
    const y = talus(x, z)
    if (y < 0.5 && dot(i) > 0.35) continue
    const r = 2 + 4.6 * dot(i * 1.7) ** 2
    s.add(new T.IcosahedronGeometry(r, 0).scale(1.2, 0.8, 1).rotateY(i).translate(x, y + r * 0.2, z), stones[i % 3], 60)
  }
  for (let i = 0; i < 17; i++) { const [x, z] = [-70 + 225 * dot(i * 5.1 + 2), 44 + 96 * dot(i * 2.3 + 1)]; pine(s, x, z, 20 + 22 * dot(i * 9), talus(x, z) - 1, i) }
}
/** The way into the hall, cut as straight as a drawer. It is eighteen feet high in truth as well. */
function doorway(k: Kit) {
  const { x, z, half, high } = HALL
  const [cut, dark] = [made('concrete', '#c9bfae', { size: 2, wear: 1 }), paint('#8f8577')]
  for (const e of [-1, 1]) k.box(x + e * (half + 5), z - 3, 10, 10, -1, high + 10, cut)
  k.box(x, z - 3, half * 2, 10, high, high + 10, cut)
  // rock behind the net of the hill, which leaves out more than the doorway is wide
  for (const [e, w] of [[-1, 18], [1, 36]]) k.box(x + e * (half + 9 + w / 2), z - 8.5, w, 6, -1, 34, ROCK)
  k.box(x, z - 8.5, half * 2 + 18, 6, high + 9, 34, ROCK)
  k.box(x, z + 2.4, half * 2 + 3, 1.2, high, high + 1.4, dark)
}
/** Where one stands and looks: a wall that is right for leaning on, steps, and the avenue with a flag for everybody. */
function terrace(k: Kit) {
  const [slab, edge, wall] = [made('ashlar', '#d3cab9', { size: 5 }), paint('#b9ae9c'), made('ashlar', '#bfb4a3', { size: 2, wear: 1 })]
  k.quad([-150, 0.1, TERRACE], [150, 0.1, TERRACE], [150, 0.1, 480], [-150, 0.1, 480], slab, true)
  k.quad([-34, 0.1, 480], [34, 0.1, 480], [34, 0.1, 672], [-34, 0.1, 672], slab, true)
  for (const [x, w] of [[-79, 146], [79, 146]] as const) k.box(x, TERRACE, w, 2.2, 0, 2.9, wall, true), k.box(x, TERRACE, w, 3, 2.9, 3.4, edge)
  k.box(0, TERRACE, 14, 2.2, 0, 2.9, wall, true)
  k.box(0, TERRACE, 14, 3, 2.9, 3.4, edge)
  // the terrace ends in two low houses, and pines behind them
  for (const e of [-1, 1]) {
    k.box(e * 176, 446, 46, 54, 0, 13, wall, true)
    k.box(e * 176, 446, 52, 60, 13, 14.6, edge)
    for (let i = 0; i < 5; i++) k.box(e * 152.6, 426 + i * 10, 0.5, 6, 2.5, 10, paint('#4a5a62'))
  }
  // seven pillars to each side. What flies from them is in stops.ts, where the wind is
  for (const e of [-1, 1]) for (let i = 0; i < 7; i++) {
    const z = 502 + i * 25
    k.box(e * 24, z, 6.4, 6.4, 0, 22, wall, true)
    k.box(e * 24, z, 6.9, 6.9, 22, 23, edge)
    k.box(e * 24, z, 8, 8, 0, 1.6, edge)
  }
  for (let i = 0; i < 46; i++) {
    const e = i % 2 ? 1 : -1
    const [x, z] = i < 30 ? [e * (52 + 150 * dot(i * 3.1)), 488 + 190 * dot(i * 5.7)] : [e * (210 + 200 * dot(i * 2.9)), 130 + 330 * dot(i * 4.1)]
    // the path to the canyon stays free
    if (hypot(x - 238, z - 200) < 60 || (x > 130 && x < 290 && z < 420 && abs(x - 150 - (420 - z) * 0.3) < 26)) continue
    pine(k.s, x, z, 30 + 30 * dot(i * 8.3), -0.5, i)
  }
}
/** What one bumps into: the hills by their feet, with the canyon left open. */
function walls(k: Kit) {
  const feet = (f: Shape, x0: number, x1: number, z0: number, back: number) => {
    const n = Math.round((x1 - x0) / 16)
    for (let i = 0; i < n; i++) {
      const [a, b] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n]
      const [p, q] = [a, b].map((x) => hit(f, [x, 5, z0], [0, 0, -1], z0 - back, 2)?.[2] ?? back + 1)
      if (max(p, q) > back + 2) k.solid([[a, back], [b, back], [b, q], [a, p]] as Point[], -2, 190)
    }
  }
  feet(front, -440, CANYON.x0, 160, CANYON.z1)
  feet(side, CANYON.x1, 440, 160, CANYON.z1)
  // the far wall of the canyon, with the hall in it. The rooms behind it have walls of their own, in vault.ts
  k.solid(rect(-440, CANYON.z0 - 12, HALL.x - HALL.half + 440, 12), -2, 160)
  k.solid(rect(HALL.x + HALL.half, CANYON.z0 - 12, 440 - HALL.x - HALL.half, 12), -2, 160)
  for (const [x, z, w, d] of [[-440, -300, 880, 14], [-440, -290, 14, 190], [426, -290, 14, 190]]) k.solid(rect(x, z, w, d), -2, 160)
  // and it ends in what has come down from above
  for (let i = 0; i < 12; i++) { const r = 5 + 8 * dot(i * 3.9); k.s.add(new T.DodecahedronGeometry(r, 0).rotateY(i).translate(CANYON.end - 8 + 16 * dot(i * 2.1), r * 0.4 + 9 * dot(i * 6.1), CANYON.z0 + 4 + 28 * dot(i * 1.3)), [ROCK, COOL, WARM][i % 3], 30) }
  k.solid(rect(CANYON.end - 16, CANYON.z0, 26, CANYON.z1 - CANYON.z0), -2, 60)
  // it is steep, but one can climb around on what lies there
  for (let i = 0; i < 10; i++) for (let j = 0; j < 7; j++) {
    const [x, z] = [-104 + i * 28, 44 + j * 24]
    const y = talus(x + 14, z + 12)
    if (y > 1) k.solid(rect(x, z, 28, 24), -2, y)
  }
}
