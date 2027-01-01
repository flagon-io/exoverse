/** One place around one square: the cathedral, the Galleria beside it, and what lies between the two. See duomo.ts for the plan it is on. */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { made } from '@/engine/paint/finishes'
import { Site } from '@/scene/earth/roman/parts'
import type { Corner } from '@/engine/paint/solid'
import { forest, front, ground, inside as nave, middle, walls, ways } from './duomo'
import { blocks, gates, glass, inside as arcade, LAMPLIT, MIDDLE, SHOPS } from './galleria'
import type { Draw, Place } from './pieces'

const { cos, sin, PI } = Math

/** The square is laid out in large fields. */
const square: Draw = (k, _s, fine) => {
  const o = new Site(k, [0, 560], 0, fine)
  const c = { stone: made('ashlar', '#e3d4c2', { size: 3, wear: 2 }), dark: new T.Color('#a9939a'), light: new T.Color('#f2e8da') }
  o.lay([[-230, -748], [228, -748], [228, 336], [-230, 336]], 0.1, c.stone)
  const band = (u0: number, u1: number, w0: number, w1: number, d: number, col: T.Color) => { o.lay([[u0, w0], [u1, w0], [u1, w1], [u0, w1]], d, col); if (fine) k.s.line(...([[u0, w0], [u1, w0], [u1, w1], [u0, w1], [u0, w0]] as Point[]).map(([a, b]) => o.c(a, d, b))) }
  const [nu, nw] = [7, 9]
  const [du, dw] = [380 / nu, 500 / nw]
  for (let i = 0; i <= nu; i++) band(-190 + i * du - 1.6, -190 + i * du + 1.6, -190, 310, 0.16, c.dark)
  for (let j = 0; j <= nw; j++) band(-190, 190, -190 + j * dw - 1.6, -190 + j * dw + 1.6, 0.2, c.dark)
  if (fine) for (let i = 0; i < nu; i++) for (let j = 0; j < nw; j++) { const [u, w, r] = [-190 + (i + 0.5) * du, -190 + (j + 0.5) * dw, (i + j) % 2 ? 15 : 9]; const q: Point[] = [[u + r, w], [u, w + r], [u - r, w], [u, w - r]]; o.lay(q, 0.17, (i + j) % 2 ? c.light : c.dark); k.s.line(...[...q, q[0]].map(([a, b]) => o.c(a, 0.17, b))) }
}
/** Somebody on a horse, high up, who has watched the square for so long that nobody asks. */
const rider: Draw = (k, _s, fine) => {
  const o = new Site(k, [0, 672], 0, fine)
  const c = { stone: new T.Color('#eadccd'), trim: new T.Color('#d2c0b0'), bronze: new T.Color('#5f8a76') }
  o.box(0, 0, 30, 44, -1, 1, c.trim, true); o.box(0, 0, 25, 38, 1, 2, c.stone, true); o.box(0, 0, 13, 24, 2, 5, c.trim, true); o.box(0, 0, 11, 22, 5, 20, c.stone, true); o.box(0, 0, 13, 24, 20, 22, c.trim, true)
  const n = fine ? 9 : 5
  /** A ring around something that goes along w. */
  const ring = (w: number, y: number, a: number, b: number, u = 0): Corner[] => Array.from({ length: n }, (_, i): Corner => { const g = (i / n) * PI * 2; return o.c(u + cos(g) * a, y + sin(g) * b, w) })
  const flat = (y: number, a: number, b: number, w: number, u = 0): Corner[] => Array.from({ length: n }, (_, i): Corner => { const g = (i / n) * PI * 2; return o.c(u + cos(g) * a, y, w + sin(g) * b) })
  const [B, y] = [c.bronze, 22]
  k.loft([ring(-6.6, y + 8.6, 0.7, 0.9), ring(-5.6, y + 8.4, 1.9, 2.1), ring(-2, y + 8, 2, 2.1), ring(2.4, y + 8.2, 2, 2.2), ring(5, y + 8.8, 1.6, 2), ring(6, y + 9.4, 0.6, 1)], B, false)
  k.loft([flat(y + 8.6, 1.3, 1.9, 4.4), flat(y + 11.6, 0.9, 1.5, 5.8), flat(y + 14, 0.7, 1.2, 6.6)], B, false)
  k.loft([ring(5.6, y + 14.2, 0.7, 0.9), ring(7.4, y + 13.6, 0.72, 0.9), ring(9.6, y + 12.5, 0.5, 0.5)], B, false)
  for (const [u, w, lift] of [[-1.2, -4.6, 0], [1.2, -4.2, 0], [-1.2, 3.8, 0], [1.2, 4.4, 2.6]]) { const knee: Corner = [u, y + 4 + lift * 0.7, w + (lift ? 2.4 : w < 0 ? -0.8 : 0.3)]; o.bar([u, y + 7.6, w], knee, 1.3, B); o.bar(knee, [u, y + 0.2 + lift, w + (lift ? 1.4 : 0)], 0.85, B) }
  o.bar([0, y + 9, -6.4], [0, y + 6.4, -8.4], 0.9, B); o.bar([0, y + 6.4, -8.4], [0, y + 3, -8.6], 0.7, B)
  k.loft([flat(y + 10, 1.5, 1.2, 0), flat(y + 12.4, 1.1, 0.9, 0), flat(y + 15, 1.6, 1, 0.1), flat(y + 15.8, 0.5, 0.5, 0.1)], B, false)
  k.loft([flat(y + 15.6, 0.4, 0.4, 0.1), flat(y + 16.8, 0.72, 0.8, 0.2), flat(y + 17.8, 0.5, 0.5, 0.1)], B, false); if (fine) o.box(0, 0.1, 2.8, 0.9, y + 17.4, y + 18.1, B)
  for (const s of [-1, 1]) { o.bar([s * 1.4, y + 10.2, 0.2], [s * 2.2, y + 7.4, 1.8], 1, B); o.bar([s * 2.2, y + 7.4, 1.8], [s * 2.3, y + 4.6, 0.8], 0.8, B) }
  o.bar([-1.5, y + 14.6, 0.1], [-1.4, y + 12.4, 2.2], 0.6, B); o.bar([1.5, y + 14.6, 0.1], [2.6, y + 13, 1.2], 0.6, B); o.bar([-1.4, y + 12.4, 2.2], [-0.4, y + 12, 4], 0.3, B)
}

export const MILAN: Place = {
  lamps: LAMPLIT,
  shops: SHOPS,
  pads: [{ at: [0, 355], turn: 0, half: 232, deep: 545, rise: 0 }, { at: [-541, 490], turn: 0, half: 309, deep: 372, rise: 0 }],
  pieces: [
    { at: [0, 78], reach: 270, draw: [walls, ground, front, ways], tall: true },
    { at: [0, 78], reach: 270, draw: [forest, middle], tall: true, near: 700 },
    { at: [0, 78], reach: 270, draw: [nave], near: 800, inner: true },
    { at: MIDDLE, reach: 330, draw: [blocks, gates, glass], tall: true },
    { at: MIDDLE, reach: 330, draw: [arcade], near: 800, inner: true },
    { at: [0, 380], reach: 560, draw: [square, rider], near: 300 },
  ],
}
