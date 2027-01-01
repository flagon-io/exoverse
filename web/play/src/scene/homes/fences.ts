/**
 * The fences and hedges of a home, and the gates in them: pickets, boards, rails, iron, white vinyl and leaves. All of it goes into the
 * one shape that the yard is, in pieces of a few feet, as every corner goes up and down with the land right under it.
 */
import * as T from 'three'
import type { FenceLook } from '@/rules/home/fencing'
import { rect } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { made } from '@/engine/paint/finishes'
import { leaves } from './foliage'
import { type Corner, mix, type Solid } from '@/engine/paint/solid'

const [DARK, LIT] = [new T.Color('#5b4a3c'), new T.Color('#a9cf55')]
const chance = (a: number, b: number) => Math.abs((Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1)
/** A line to build along: u goes from its beginning to its end, v to the side. */
type On = (u: number, v: number) => Point
const bar = (on: On, from: number, to: number, a: number, b: number): Point[] => [on(from, a), on(to, a), on(to, b), on(from, b)]
/** The same shape at the front and at the back, seen from the side: a picket with its tip, a board with its corners cut off. */
function cut(s: Solid, on: On, u: number, a: number, b: number, shape: [u: number, y: number][], color: T.Color, /** The part of its edge that gets ink, by its corners: with all of it a fence would be nothing but lines. */ ink?: [number, number]) {
  const at = ([x, y]: [number, number], v: number): Corner => { const [p, q] = on(u + x, v); return [p, y, q] }
  for (const v of [a, b]) {
    for (let i = 1; i + 1 < shape.length; i++) s.triangles([at(shape[0], v), at(shape[i], v), at(shape[i + 1], v)], color)
    if (ink) s.line(...shape.slice(ink[0], ink[1] + 1).map((p) => at(p, v)))
  }
  shape.slice(1).forEach((q, i) => { const p = shape[i]; s.triangles([at(p, a), at(q, a), at(q, b), at(p, a), at(q, b), at(p, b)], color) })
}
/** A post with a small roof on it. */
function post(s: Solid, on: On, u: number, half: number, high: number, tip: number, color: T.Color) {
  const q = bar(on, u - half, u + half, -half, half)
  s.prism(q, -0.6, high, color)
  const o = bar(on, u - half * 1.25, u + half * 1.25, -half * 1.25, half * 1.25)
  const [x, z] = on(u, 0)
  o.forEach((k, i) => { const l = o[(i + 1) % 4]; s.triangles([[k[0], high, k[1]], [x, high + tip, z], [l[0], high, l[1]]], color); s.line([k[0], high, k[1]], [l[0], high, l[1]]) })
}
/** What is between two posts, or between the edges of a gate. foot: how far off the ground it begins. */
function between(s: Solid, on: On, from: number, to: number, look: FenceLook, foot: number) {
  const { kind, high } = look
  const long = to - from
  const row = (step: number, one: (u: number, i: number, wide: number) => void) => { const n = Math.max(1, Math.round(long / step)); for (let i = 0; i < n; i++) one(from + (long * (i + 0.5)) / n, i, long / n) }
  const bars = (heights: number[], tall: number, a: number, b: number, color: T.Color) => {
    const n = Math.max(1, Math.ceil(long / 4))
    for (const y of heights) for (let i = 0; i < n; i++) s.prism(bar(on, from + (long * i) / n, from + (long * (i + 1)) / n, a, b), y, y + tall, color, color, false)
  }
  if (kind === 'picket') {
    const color = new T.Color(look.color)
    bars([foot + 0.3, high - 0.95], 0.28, -0.11, -0.01, mix(color, new T.Color('#8fa9c4'), 0.12))
    row(0.58, (u, _, wide) => { const w = Math.min(0.17, wide * 0.32); cut(s, on, u, -0.01, 0.07, [[-w, foot], [-w, high - 0.22], [0, high], [w, high - 0.22], [w, foot]], color, [1, 3]) })
  } else if (kind === 'boards') {
    const dark = made('wood', new T.Color(look.color).lerp(DARK, 0.25))
    bars([foot + 0.6, high - 1], 0.3, -0.12, 0, dark)
    row(0.55, (u, i, wide) => {
      const w = wide / 2 - 0.02
      const [x, z] = on(u, 0)
      cut(s, on, u, 0, 0.08, [[-w, foot], [-w, high - 0.14], [-w + 0.12, high], [w - 0.12, high], [w, high - 0.14], [w, foot]], made('wood', new T.Color(look.color).lerp(DARK, chance(Math.round(x * 3) + i, Math.round(z * 3)) * 0.2)), [0, 4])
    })
  } else if (kind === 'iron') {
    const color = new T.Color(look.color)
    bars([foot + 0.25, high - 0.7], 0.09, -0.04, 0.04, color)
    row(0.45, (u) => cut(s, on, u, -0.03, 0.03, [[-0.03, foot], [-0.03, high - 0.24], [-0.075, high - 0.2], [0, high], [0.075, high - 0.2], [0.03, high - 0.24], [0.03, foot]], color))
  } else {
    // rails that were split by hand: none of them is quite straight
    const n = Math.max(1, Math.ceil(long / 4))
    const rows = high < 3 ? 2 : 3
    for (let k = 0; k < rows; k++) {
      const y = foot + 0.55 + ((high - 0.75 - foot - 0.55) * k) / (rows - 1)
      const [x, z] = on(from, 0)
      const color = made('wood', new T.Color(look.color).lerp(DARK, 0.06 + chance(Math.round(x) + k, Math.round(z)) * 0.18))
      const lift = (i: number) => (i && i < n ? (chance(x + i, z + k) - 0.5) * 0.16 : 0)
      for (let i = 0; i < n; i++) {
        const [p, q] = [from + (long * i) / n, from + (long * (i + 1)) / n]
        const at = (u: number, v: number, h: number): Corner => { const [a, b] = on(u, v); return [a, h, b] }
        // wider at its foot than at its top, like a log that was split
        const ring = (u: number, h: number): Corner[] => [at(u, -0.11, h), at(u, 0.11, h), at(u, 0.07, h + 0.3), at(u, -0.07, h + 0.3)]
        const [a, b] = [ring(p, y + lift(i)), ring(q, y + lift(i + 1))]
        a.forEach((c, j) => { const o = (j + 1) % 4; s.triangles([c, b[j], b[o], c, b[o], a[o]], color); s.line(c, b[j]) })
      }
    }
  }
}
/** A clipped hedge: bushes in a row that were cut square, and grow out of it again a little. */
function hedge(s: Solid, on: On, long: number, wide: number, { high, color }: FenceLook) {
  const n = Math.max(1, Math.round(long / 1.9))
  const paint = new T.Color(color)
  const square = (k: number) => Math.sign(k) * Math.abs(k) ** 0.5
  for (let i = 0; i < n; i++) {
    const [x, z] = on((long * (i + 0.5)) / n, 0)
    const r = (m: number) => chance(Math.round(x * 4) + m, Math.round(z * 4) - m)
    const tall = high * (0.94 + r(1) * 0.12)
    const [half, deep] = [(long / n) * 0.62, wide * (0.5 + r(3) * 0.08)]
    const g = new T.IcosahedronGeometry(1, 1)
    const p = g.getAttribute('position')
    for (let k = 0; k < p.count; k++) {
      const [u, y, v] = [p.getX(k), p.getY(k), p.getZ(k)]
      const lump = 1 + 0.07 * Math.sin(u * 6 + x * 3) * Math.cos(y * 5 + z * 3)
      const [a, b] = on((long * (i + 0.5)) / n + square(u) * half * lump, square(v) * deep * lump)
      p.setXYZ(k, a, tall / 2 - 0.2 + square(y) * (tall / 2 + 0.2) * lump, b)
    }
    leaves(s, g, [x, tall * 0.45, z], [x, high * 0.2, z], mix(paint, LIT, r(7) * 0.22), -0.4, high)
  }
}
/** A straight stretch of a fence, from its footprint. */
export function drawFence(s: Solid, outline: Point[], look: FenceLook) {
  if (look.kind === 'panel') return vinyl(s, outline, 0, look.high, new T.Color(look.color))
  const [a, b, c, d] = outline
  const [p, q]: Point[] = [[(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2]]
  const long = Math.hypot(q[0] - p[0], q[1] - p[1])
  if (long < 0.05) return
  const [x, z] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long]
  const on: On = (u, v) => [p[0] + x * u - z * v, p[1] + z * u + x * v]
  if (look.kind === 'hedge') return hedge(s, on, long, Math.hypot(a[0] - d[0], a[1] - d[1]), look)
  const [half, over, tip] = { picket: [0.17, 0.18, 0.2], boards: [0.17, 0.12, 0.14], rails: [0.2, 0.05, 0.1], iron: [0.1, 0.16, 0.18] }[look.kind]
  const color = look.kind === 'boards' || look.kind === 'rails' ? made('wood', new T.Color(look.color).lerp(DARK, 0.25)) : new T.Color(look.color)
  const n = Math.max(1, Math.round(long / 8))
  for (let i = 0; i <= n; i++) post(s, on, (long * i) / n, half, look.high + over, tip, color)
  for (let i = 0; i < n; i++) if (long / n > half * 2 + 0.1) between(s, on, (long * i) / n + half, (long * (i + 1)) / n - half, look, 0.15)
}
/** A gate from its hinge at 0, in a frame of its own. */
export function drawGate(s: Solid, width: number, look: FenceLook, iron: T.Color, /** Where it hangs, if it is part of something larger. */ on: On = (u, v) => [u, v]) {
  if (look.kind === 'panel' || look.kind === 'hedge') return vinylGate(s, width, look.high, new T.Color(look.color), iron, on)
  const [from, to] = [0.24, width - 0.26]
  const color = look.kind === 'boards' || look.kind === 'rails' ? made('wood', new T.Color(look.color).lerp(DARK, 0.25)) : new T.Color(look.color)
  // a frame with a brace, and the same as the fence on it
  const [low, high, deep] = [0.45, look.high - (look.kind === 'rails' ? 0.3 : 0.6), look.kind === 'iron' ? 0.05 : 0.1]
  const wide = look.kind === 'iron' ? 0.1 : 0.26
  for (const u of [from, to - wide]) s.prism(bar(on, u, u + wide, -deep, 0), low - 0.15, high + 0.15, color)
  const at = (u: number, y: number): Corner => { const [x, z] = on(u, -deep / 2); return [x, y, z] }
  s.triangles([at(from, low), at(from + wide, low), at(to, high), at(from, low), at(to, high), at(to - wide, high)], color)
  s.line(at(from + wide, low), at(to, high))
  s.line(at(from, low), at(to - wide, high))
  between(s, on, from, to, look, 0.2)
  for (const y of [low + 0.15, high - 0.35]) s.prism(bar(on, 0, 0.7, 0.07, 0.12), y, y + 0.16, iron)
  for (const z of [-0.2, 0.09]) s.prism(bar(on, to - 0.3, to + 0.12, z, z + 0.08), look.high * 0.6, look.high * 0.6 + 0.14, iron)
}
/** A fence of white vinyl: smooth boards between two rails, posts with a cap; in short pieces, or it couldn't follow the land. */
export function vinyl(s: Solid, [a, b, c, d]: Point[], low: number, high: number, white: T.Color) {
  const [p, q]: Point[] = [[(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2]]
  const long = Math.hypot(q[0] - p[0], q[1] - p[1])
  const post = (x: number, z: number) => {
    const at = (r: number) => rect(x - r, z - r, r * 2, r * 2)
    s.prism(at(0.22), low, high + 0.28, white)
    s.prism(at(0.29), high + 0.28, high + 0.36, white)
    const o = at(0.29)
    o.forEach((k, i) => s.triangles([[k[0], high + 0.36, k[1]], [x, high + 0.6, z], [o[(i + 1) % 4][0], high + 0.36, o[(i + 1) % 4][1]]], white))
  }
  if (long < 1) return post((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
  const [ux, uz] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long]
  const bar = (from: number, to: number, half: number): Point[] => [[from, -half], [to, -half], [to, half], [from, half]].map(([u, v]) => [p[0] + ux * u - uz * v, p[1] + uz * u + ux * v])
  const panels = Math.max(1, Math.round(long / 8))
  for (let i = 0; i <= panels; i++) post(p[0] + (ux * long * i) / panels, p[1] + (uz * long * i) / panels)
  for (let i = 0; i < panels * 2; i++) {
    const [from, to] = [(long * i) / panels / 2, (long * (i + 1)) / panels / 2]
    for (const [y0, y1] of [[low + 0.15, low + 0.65], [high - 0.45, high]]) s.prism(bar(from, to, 0.13), y0, y1, white)
    const n = Math.max(1, Math.round((to - from) / 0.8))
    const dim = mix(white, new T.Color('#8fa9c4'), 0.12)
    s.prism(bar(from, to, 0.05), low + 0.65, high - 0.45, dim)
    // tongue and groove: only a line from one board to the next
    for (let k = 1; k < n; k++) for (const [x, z] of [bar(from + ((to - from) * k) / n, 0, 0.055)[0], bar(from + ((to - from) * k) / n, 0, 0.055)[3]]) s.line([x, low + 0.65, z], [x, high - 0.45, z])
  }
}
/** A gate of the same, from its hinge at 0, in a frame of its own, with hinges and a latch. */
function vinylGate(s: Solid, width: number, high: number, white: T.Color, iron: T.Color, on: On) {
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: T.Color) => s.prism(bar(on, x, x + w, z - d / 2, z + d / 2), y, y + h, c)
  const [from, to] = [0.24, width - 0.28]
  for (const x of [from, to - 0.36]) box(x, 0.25, 0, 0.36, high - 0.3, 0.26, white)
  for (const [y, h] of [[0.25, 0.5], [high * 0.52, 0.36], [high - 0.55, 0.5]]) box(from + 0.36, y, 0, to - from - 0.72, h, 0.24, white)
  const n = Math.max(3, Math.round((to - from - 0.72) / 0.8))
  const wide = (to - from - 0.72) / n
  const dim = mix(white, new T.Color('#8fa9c4'), 0.12)
  box(from + 0.36, 0.7, 0, n * wide, high - 1.2, 0.1, dim)
  for (let i = 1; i < n; i++) for (const v of [-0.055, 0.055]) { const [x, z] = on(from + 0.36 + i * wide, v); s.line([x, 0.75, z], [x, high - 0.55, z]) }
  for (const y of [0.9, high - 1.15]) box(0.02, y, 0.15, 0.75, 0.2, 0.06, iron)
  for (const z of [-0.2, 0.2]) box(to - 0.32, Math.min(3.4, high * 0.6), z, 0.5, 0.16, 0.08, iron)
}
