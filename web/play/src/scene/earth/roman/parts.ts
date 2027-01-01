/** What Rome is made of, whole or fallen down: columns in their orders with what lies on them, gables, tiled roofs, arcades, coffered vaults, steps, walls that broke off, and the trees that grow between them. Everything is built around a spot of its own, turned as one likes, and stands on the land there in one piece. */
import * as T from 'three'
import { turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { made } from '@/engine/paint/finishes'
import { clump, leaves } from '@/scene/homes/foliage'
import { corinthian } from '@/scene/earth/famous/set'
import { dot, type Foot, type Hole, Mason } from '@/scene/earth/famous/mason'
import type { Kit } from '@/scene/earth/landmarks'
import type { Corner } from '@/engine/paint/solid'

const { cos, sin, PI, hypot, max, min, round, ceil } = Math

/** The paints of it, today: what was painted has long washed off. */
export const STONES = () => ({
  travertine: made('ashlar', '#e4d3b0', { size: 3, wear: 2 }), marble: made('ashlar', '#efe5d0', { size: 3, wear: 2 }), pale: new T.Color('#f4ead6'), trim: new T.Color('#dccba9'), shade: new T.Color('#c4ad88'),
  brick: made('brick', '#c67f59', { size: 2, wear: 3 }), brickPale: made('brick', '#d39a70', { size: 2, wear: 2 }), core: made('rubble', '#c09a72', { size: 1.5, wear: 3 }), tuff: made('ashlar', '#a88f74', { size: 2, wear: 3 }), concrete: made('concrete', '#d3b791', { size: 2, wear: 3 }),
  basalt: made('rubble', '#7f7b86', { size: 2, wear: 2 }), kerb: new T.Color('#cdbf9f'), paving: made('ashlar', '#dccdae', { size: 3, wear: 3 }), gravel: new T.Color('#ddc9a2'), gravelEdge: new T.Color('#b89f77'),
  granite: new T.Color('#a9a4a8'), rose: new T.Color('#c49a90'), cipollino: new T.Color('#b9c1a6'), porphyry: new T.Color('#8c4a55'), white: new T.Color('#efe6d4'),
  tiles: made('tiles', '#c4714a', { size: 1.5, wear: 2 }), tilesOld: made('tiles', '#b5805a', { size: 1.5, wear: 3 }), bronze: new T.Color('#5e8a72'), lead: new T.Color('#8f98a0'),
  ochre: made('plaster', '#e2b267', { size: 3, wear: 2 }), peach: made('plaster', '#dd9f72', { size: 3, wear: 2 }), cream: made('plaster', '#efdfbd', { size: 3, wear: 1 }), glass: new T.Color('#4d5d70'), shutter: new T.Color('#6c7f5c'),
  dark: new T.Color('#4c3a38'), wood: made('planks', '#a87a50', { size: 2, wear: 1 }), iron: new T.Color('#4a4550'), lawn: new T.Color('#8fb54e'), water: new T.Color('#6fb3b8'), rust: new T.Color('#94382a'),
})
export type Stones = ReturnType<typeof STONES>
export type Order = 'corinthian' | 'ionic' | 'doric'
type Pillar = { r: number; low: number; high: number; order?: Order; shaft: T.Color; stone: T.Color; sides?: number; /** Lines down the shaft. */ fluted?: boolean; solid?: boolean }

/** Somebody who builds around one spot: u goes to its right, w to its front, and heights are over the land there. */
export class Site {
  m: Mason
  /** fine: with everything on it, or only what one sees from far away. */
  constructor(public k: Kit, public at: Point, public turn = 0, public fine = true) {
    k.s.stand(at)
    this.m = new Mason(k)
  }
  p = (u: number, w: number): Point => turned(this.at[0], this.at[1], this.turn, [u, w])
  c = (u: number, y: number, w: number): Corner => { const [x, z] = this.p(u, w); return [x, y, z] }
  way = (u: number, w: number): Point => turned(0, 0, this.turn, [u, w])
  foot = (u0: number, w0: number, u1: number, w1: number, thick: number): Foot => {
    // the front of a wall that goes to the right looks to the back, and that of one that goes to the left looks to the front
    const l = hypot(u1 - u0, w1 - w0) || 1
    const [nx, nw] = [(-(w1 - w0) / l) * thick, ((u1 - u0) / l) * thick]
    return [this.p(u0, w0), this.p(u1, w1), this.p(u0 + nx, w0 + nw), this.p(u1 + nx, w1 + nw)]
  }
  box(u: number, w: number, a: number, b: number, low: number, high: number, c: T.Color, solid = false) { this.k.box(...this.p(u, w), a, b, low, high, c, solid, this.turn) }
  slab(u0: number, u1: number, w0: number, w1: number, low: number, high: number, top: T.Color, side = top, solid = true) {
    const q = [this.p(u0, w0), this.p(u1, w0), this.p(u1, w1), this.p(u0, w1)]
    this.k.s.prism(q, low, high, top, side)
    if (solid) this.k.solid(q, low, high)
  }
  shape(q: Point[], low: number, high: number, top: T.Color, side = top, solid = true) {
    const o = q.map(([u, w]) => this.p(u, w))
    this.k.s.prism(o, low, high, top, side)
    if (solid) this.k.solid(o, low, high)
  }
  /** Something level that lies on something else. */
  lay(q: Point[], y: number, c: T.Color) { this.m.flat(q.map(([u, w]) => this.p(u, w)), y, c) }
  quad(a: Corner, b: Corner, c: Corner, d: Corner, color: T.Color, inked = false) { this.k.quad(this.c(...a), this.c(...b), this.c(...c), this.c(...d), color, inked) }
  drum(u: number, w: number, r: number, low: number, high: number, c: T.Color, sides = 14, top = r) { this.k.drum(...this.p(u, w), r, low, high, c, this.fine ? sides : max(5, sides >> 1), top) }
  bar(a: Corner, b: Corner, thick: number, c: T.Color) { this.k.bar(this.c(...a), this.c(...b), thick, c) }

  /** A column of any order. high: with its capital. */
  column(u: number, w: number, { r, low, high, order = 'corinthian', shaft, stone, sides = 14, fluted = false, solid = true }: Pillar) {
    const [x, z] = this.p(u, w)
    const { k, fine } = this
    if (solid) k.solid(Array.from({ length: 6 }, (_, i): Point => [x + cos((i / 6) * PI * 2) * r * 1.15, z + sin((i / 6) * PI * 2) * r * 1.15]), low, high)
    if (!fine) { k.drum(x, z, r, low, high - r * 2, shaft, 6, r * 0.88); return this.box(u, w, r * 2.7, r * 2.7, high - r * 2, high, stone) }
    if (order === 'corinthian') corinthian(k, x, z, r, low, high, shaft, stone, sides)
    else {
      this.box(u, w, r * 2.7, r * 2.7, low, low + r * 0.4, stone)
      k.drum(x, z, r * 1.25, low + r * 0.4, low + r * 0.9, stone, sides)
      const cap = order === 'ionic' ? r * 1.1 : r * 0.9
      k.drum(x, z, r, low + r * 0.9, high - cap, shaft, sides, r * 0.85)
      if (order === 'ionic') {
        k.drum(x, z, r * 0.9, high - cap, high - cap * 0.5, stone, sides, r * 1.1)
        for (const s of [-1, 1]) k.s.add(new T.CylinderGeometry(r * 0.46, r * 0.46, r * 2.1, 10).rotateX(PI / 2).rotateY((-this.turn * PI) / 180).translate(...this.c(u + s * r * 0.98, high - cap * 0.62, w)), stone, 40)
      } else k.drum(x, z, r * 0.86, high - cap, high - cap * 0.4, stone, sides, r * 1.25)
      this.box(u, w, r * 2.6, r * 2.4, high - cap * 0.4, high, stone)
    }
    if (fluted) for (let i = 0; i < sides; i++) { const g = (i / sides) * PI * 2 + PI / 2; k.s.line([x + cos(g) * r * 1.01, low + r * 1.4, z + sin(g) * r * 1.01], [x + cos(g) * r * 0.87, high - r * 2.6, z + sin(g) * r * 0.87]) }
  }
  /** What is left of one: a base with a piece of the shaft on it, broken off aslant, or the base alone. */
  stump(u: number, w: number, r: number, low: number, high: number, shaft: T.Color, stone: T.Color) {
    const [x, z] = this.p(u, w)
    this.box(u, w, r * 2.6, r * 2.6, low, low + r * 0.5, stone, true)
    if (high - low < r) return
    const n = this.fine ? 9 : 5
    const lean = dot(u + w * 3) * PI * 2
    const ring = (q: number, y: number, tilt = 0): Corner[] => Array.from({ length: n }, (_, i): Corner => { const g = (i / n) * PI * 2; return [x + cos(g) * q, y + cos(g - lean) * tilt, z + sin(g) * q] })
    const top = ring(r * 0.93, high, r * 0.35)
    this.k.loft([ring(r, low + r * 0.5), top], shaft, false)
    this.k.s.line(...top, top[0])
    for (let i = 0; i < n; i++) this.k.s.triangles([[x, high, z], top[(i + 1) % n], top[i]], stone)
    this.k.solid([[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], low, high)
  }
  /** A piece of a shaft that lies about. */
  fallen(u: number, w: number, r: number, long: number, turn: number, low: number, c: T.Color) {
    const g = new T.CylinderGeometry(r, r * 0.95, long, this.fine ? 10 : 6).rotateZ(PI / 2).rotateY((-(turn + this.turn) * PI) / 180)
    this.k.s.add(g.translate(...this.c(u, low + r * 0.9, w)), c, 40)
    const q = [[-long / 2, -r], [long / 2, -r], [long / 2, r], [-long / 2, r]].map((o) => turned(u, w, turn, o as Point))
    this.k.solid(q.map(([a, b]) => this.p(a, b)), low, low + r * 1.8)
  }
  /** What lies on columns: three beams, a frieze, teeth and a cornice. From u0 to u1, wide around w. */
  beam(u0: number, u1: number, w: number, wide: number, low: number, high: number, c: T.Color, frieze = c, teeth = true) {
    const [mid, long, h] = [(u0 + u1) / 2, u1 - u0, high - low]
    this.box(mid, w, long, wide, low, low + h * 0.34, c)
    this.box(mid, w, long - 0.4, wide - 0.4, low + h * 0.34, low + h * 0.68, frieze)
    this.box(mid, w, long + h * 0.2, wide + h * 0.2, low + h * 0.68, low + h * 0.8, c)
    this.box(mid, w, long + h * 0.5, wide + h * 0.5, low + h * 0.8, high, c)
    if (teeth && this.fine) for (const s of [-1, 1]) {
      const n = round(long / (h * 0.22))
      const off = wide / 2 + h * 0.1 + 0.03
      for (let i = 0; i < n; i++) { const a = u0 + ((i + 0.25) / n) * long; const b = a + (long / n) * 0.5; this.quad([s > 0 ? a : b, low + h * 0.7, w + s * off], [s > 0 ? b : a, low + h * 0.7, w + s * off], [s > 0 ? b : a, low + h * 0.79, w + s * off], [s > 0 ? a : b, low + h * 0.79, w + s * off], frieze) }
    }
  }
  /** A gable over a front: its field, and the two cornices that lean against each other. */
  gable(half: number, w: number, low: number, high: number, deep: number, c: T.Color, field: T.Color) {
    const t = (high - low) * 0.18
    for (const s of [1, -1]) {
      const f: Corner[] = [[-half, low, w + (s * deep) / 2], [half, low, w + (s * deep) / 2], [0, high, w + (s * deep) / 2]]
      this.k.s.triangles((s > 0 ? f : f.toReversed()).map((q) => this.c(...q)), field)
    }
    for (const s of [-1, 1]) {
      const prof = (u: number, y: number): [Corner, Corner, Corner, Corner] => [[u, y, w + deep / 2 + t], [u, y + t, w + deep / 2 + t], [u, y + t, w - deep / 2 - t], [u, y, w - deep / 2 - t]]
      const [a, b] = [prof(s * (half + t * 1.4), low), prof(0, high + t * 0.4)].map((q) => q.map((v) => this.c(...v)))
      this.k.loft([s > 0 ? a : a.toReversed(), s > 0 ? b : b.toReversed()], c, true)
    }
  }
  /** A tiled roof of two sides, its ridge along w. Nothing holds it up. */
  roof(half: number, w0: number, w1: number, low: number, high: number, tiles: T.Color, over = 1.6, edge = tiles) {
    const y0 = low - ((high - low) / half) * over
    for (const s of [-1, 1]) {
      const q: Corner[] = [[s * (half + over), y0, w0 - over], [0, high, w0 - over], [0, high, w1 + over], [s * (half + over), y0, w1 + over]]
      const f = (s > 0 ? q : q.toReversed()).map((v) => this.c(...v)) as [Corner, Corner, Corner, Corner]
      this.k.quad(...f, tiles, true)
      const g = q.map(([u, y, w]): Corner => [u, y - 0.7, w])
      this.k.quad(...((s > 0 ? g.toReversed() : g).map((v) => this.c(...v)) as [Corner, Corner, Corner, Corner]), edge)
      for (const [i, j] of [[0, 1], [2, 3], [3, 0]]) this.quad(q[i], q[j], g[j], g[i], edge)
    }
    if (this.fine) this.bar([0, high + 0.1, w0 - over], [0, high + 0.1, w1 + over], 0.9, edge)
  }
  /** The same with four sides, for a house: its walls, its cornice and its roof, with windows in rows. at: its middle. */
  house(u: number, w: number, a: number, b: number, high: number, wall: T.Color, s: Stones, o: { storeys?: number; bays?: [number, number]; pitch?: number; low?: number; shutters?: boolean } = {}) {
    const { storeys = 3, bays = [round(a / 11), round(b / 11)], pitch = 0.36, low = -14, shutters = true } = o
    this.box(u, w, a, b, low, high, wall, true)
    this.box(u, w, a + 1.6, b + 1.6, high - 1, high, s.trim)
    const rise = (min(a, b) / 2) * pitch
    const e = 2
    const rim = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as Point[]).map(([i, j]): Corner => [u + i * (a / 2 + e), high, w + j * (b / 2 + e)])
    const long = a > b
    const half = Math.abs(a - b) / 2
    const [r0, r1]: Corner[] = long ? [[u - half, high + rise, w], [u + half, high + rise, w]] : [[u, high + rise, w - half], [u, high + rise, w + half]]
    const face = (...q: Corner[]) => { const v = q.map((c) => this.c(...c)); this.k.s.triangles(v.length === 3 ? v : [v[0], v[1], v[2], v[0], v[2], v[3]], s.tiles); this.k.s.line(...v, v[0]) }
    if (long) { face(rim[1], rim[0], r0, r1); face(rim[3], rim[2], r1, r0); face(rim[0], rim[3], r0); face(rim[2], rim[1], r1) }
    else { face(rim[0], rim[3], r1, r0); face(rim[2], rim[1], r0, r1); face(rim[1], rim[0], r0); face(rim[3], rim[2], r1) }
    this.lay(rim.map(([x, , z]): Point => [x, z]).toReversed(), high - 0.02, s.trim)
    if (!this.fine) return
    const each = (high - 1.5) / storeys
    for (const [n, long_, off, turn] of [[bays[0], a, b / 2, 0], [bays[0], a, b / 2, 2], [bays[1], b, a / 2, 1], [bays[1], b, a / 2, 3]] as const) for (let i = 0; i < n; i++) for (let j = 0; j < storeys; j++) {
      const t = ((i + 0.5) / n - 0.5) * long_
      const [y0, y1] = [j * each + each * 0.3, j * each + each * (j === storeys - 1 ? 0.72 : 0.84)]
      const at = (q: number, y: number, out: number): Corner => { const d = off + out; return turn === 0 ? [u + q, y, w + d] : turn === 2 ? [u - q, y, w - d] : turn === 1 ? [u + d, y, w - q] : [u - d, y, w + q] }
      this.quad(at(t - 1.9, y0 - 0.4, 0.05), at(t + 1.9, y0 - 0.4, 0.05), at(t + 1.9, y1 + 0.5, 0.05), at(t - 1.9, y1 + 0.5, 0.05), s.pale)
      this.quad(at(t - 1.4, y0, 0.1), at(t + 1.4, y0, 0.1), at(t + 1.4, y1, 0.1), at(t - 1.4, y1, 0.1), s.glass, true)
      if (shutters && j && dot(i * 7 + j * 3 + turn + u) > 0.25) for (const v of [-1, 1]) this.quad(at(t + v * 2.35 - 0.75, y0 - 0.1, 0.2), at(t + v * 2.35 + 0.75, y0 - 0.1, 0.2), at(t + v * 2.35 + 0.75, y1 + 0.1, 0.2), at(t + v * 2.35 - 0.75, y1 + 0.1, 0.2), s.shutter, true)
    }
  }
  /** Steps down from a platform, along u, to the front. */
  steps(u0: number, u1: number, w: number, high: number, low: number, c: T.Color, tread = 1.25, side = c) {
    const n = max(1, ceil((high - low) / 0.72))
    for (let i = 0; i < n; i++) this.slab(u0, u1, w + i * tread, w + (i + 1) * tread, low - 6, high - ((i + 1) * (high - low)) / (n + 1), c, side)
  }
  /** A wall that broke off: from spot to spot, as high as it is at each of them. */
  crag(line: [u: number, w: number, high: number][], thick: number, low: number, front: T.Color, top: T.Color, hole?: (i: number) => Hole | null, arc = 8) {
    line.slice(1).forEach(([u1, w1, h1], i) => {
      const [u0, w0, h0] = line[i]
      const f = this.foot(u0, w0, u1, w1, thick)
      const [a, b, c, d] = f
      const opening = hole?.(i) ?? null
      const flat = min(h0, h1)
      this.m.wall(f, low, flat, opening, { front, back: front, jamb: top }, { arc: this.fine ? arc : 4 })
      // what rises over that on one side
      const [hi, up] = h1 > h0 ? [b, d] : [a, c]
      const [lo, lp] = h1 > h0 ? [a, c] : [b, d]
      const y = max(h0, h1)
      const V = (q: Point, v: number): Corner => [q[0], v, q[1]]
      if (y - flat > 0.05) {
        const [s, t] = [[V(lo, flat), V(hi, flat), V(hi, y)], [V(up, flat), V(lp, flat), V(up, y)]]
        this.k.s.triangles(h1 > h0 ? s.toReversed() : s, front); this.k.s.triangles(h1 > h0 ? t.toReversed() : t, front)
      }
      this.k.quad(V(a, h0), V(b, h1), V(d, h1), V(c, h0), top)
      this.k.s.line(V(a, h0), V(b, h1)); this.k.s.line(V(c, h0), V(d, h1))
      const next = line[i + 2]
      const end = (p: Point, q: Point, y1: number, y0: number, flip: boolean) => { if (y1 - y0 < 0.05) return; this.k.quad(...((flip ? [V(q, y0), V(p, y0), V(p, y1), V(q, y1)] : [V(p, y0), V(q, y0), V(q, y1), V(p, y1)]) as [Corner, Corner, Corner, Corner]), front); this.k.s.line(V(p, y0), V(p, y1)); this.k.s.line(V(q, y0), V(q, y1)) }
      if (!i) end(a, c, h0, low, false)
      if (!next) end(b, d, h1, low, true)
    })
  }
  /** The same with a crest that nobody has to think up: so high at both ends, and a little of everything between. */
  ruin(u0: number, w0: number, u1: number, w1: number, h0: number, h1: number, thick: number, low: number, front: T.Color, top: T.Color, rough = 0.3) {
    const n = max(1, round(hypot(u1 - u0, w1 - w0) / (this.fine ? 7 : 22)))
    this.crag(Array.from({ length: n + 1 }, (_, i): [number, number, number] => { const f = i / n; const h = h0 + (h1 - h0) * f; return [u0 + (u1 - u0) * f, w0 + (w1 - w0) * f, h * (1 - rough * dot(u0 * 1.7 + w0 + i * 5.3))] }), thick, low, front, top)
  }
  /** A round ceiling with coffers in it, along w, with the wall over its front and what lies on top. */
  coffered(u: number, half: number, w0: number, w1: number, spring: number, rows: number, cols: number, c: T.Color, inner: T.Color, sunk = 1.1) {
    const at = (i: number, w: number, r = half): Corner => { const g = (i / rows) * PI; return [u - cos(g) * r, spring + sin(g) * r, w] }
    if (!this.fine) { for (let i = 0; i < 6; i++) this.quad(at((i * rows) / 6, w1), at(((i + 1) * rows) / 6, w1), at(((i + 1) * rows) / 6, w0), at((i * rows) / 6, w0), c); return }
    const each = (w1 - w0) / cols
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const [a, b] = [w0 + j * each, w0 + (j + 1) * each]
      const o = [at(i, a), at(i, b), at(i + 1, b), at(i + 1, a)]
      const g = 0.16
      const n = (r: number) => [at(i + g, a + each * g, r), at(i + g, b - each * g, r), at(i + 1 - g, b - each * g, r), at(i + 1 - g, a + each * g, r)]
      const [rim, back] = [n(half), n(half + sunk)]
      for (let e = 0; e < 4; e++) { const f = (e + 1) % 4; this.quad(o[e], o[f], rim[f], rim[e], c); this.quad(rim[e], rim[f], back[f], back[e], inner) }
      this.quad(back[0], back[1], back[2], back[3], inner)
      this.k.s.line(...[...rim, rim[0]].map((v) => this.c(...v)))
    }
  }
  /** Somebody in stone: a long robe, one arm out of it. head: many of them have lost it. */
  statue(u: number, w: number, low: number, tall: number, turn: number, c: T.Color, head = true) {
    const [x, z] = this.p(u, w)
    const a = ((turn + this.turn) * PI) / 180
    const [cc, ss] = [cos(a), sin(a)]
    const k = tall / 6
    const at = (r: number, d: number, y: number, n = this.fine ? 9 : 5, lean = 0): Corner[] => Array.from({ length: n }, (_, i): Corner => { const g = (i / n) * PI * 2; const [q, v] = [(cos(g) * r + lean) * k, sin(g) * d * k]; return [x + q * cc - v * ss, low + y * k, z + q * ss + v * cc] })
    this.k.loft([at(0.86, 0.72, 0), at(0.78, 0.62, 0.9, undefined, 0.06), at(0.72, 0.56, 2.4, undefined, 0.1), at(0.84, 0.58, 3.4, undefined, 0.02), at(0.98, 0.56, 4.4), at(0.8, 0.5, 4.85), at(0.26, 0.26, 5.05)], c, false)
    if (head) this.k.s.add(new T.IcosahedronGeometry(0.46 * k, 1).scale(0.86, 1.1, 0.95).translate(x, low + 5.5 * k, z), c, 180)
    if (!this.fine) return
    const v = (q: number, y: number, d: number): Corner => [x + (q * cc - d * ss) * k, low + y * k, z + (q * ss + d * cc) * k]
    // the folds, from one shoulder down to the other hip
    for (const [s, e] of [[0, 0], [0.24, -0.2], [0.5, -0.36]]) this.k.s.line(v(-0.78 + s * 0.4, 4.5 - s, 0.5), v(0 + s * 0.2, 3.2 - s * 1.6, 0.66), v(0.76 + e, 2.2 - s * 2.4, 0.42))
    this.k.bar(v(0.86, 4.4, 0.1), v(1.1, 3.1, 0.42), 0.36 * k, c); this.k.bar(v(1.1, 3.1, 0.42), v(0.86, 2.9, 1.12), 0.3 * k, c)
    this.k.bar(v(-0.9, 4.4, 0.05), v(-1.02, 2.7, 0.2), 0.36 * k, c)
  }
  plinth(u: number, w: number, wide: number, high: number, low: number, c: T.Color, trim: T.Color) {
    this.box(u, w, wide * 1.2, wide * 1.2, low, low + high * 0.18, trim, true); this.box(u, w, wide, wide, low + high * 0.18, low + high * 0.86, c, true); this.box(u, w, wide * 1.2, wide * 1.2, low + high * 0.86, low + high, trim, true)
  }
  /** Pieces of what stood here, in a heap or in a row, as those who dig leave them. */
  rubble(u: number, w: number, wide: number, deep: number, many: number, low: number, c: T.Color[]) {
    for (let i = 0; i < many; i++) {
      const r = (n: number) => dot(u * 0.7 + w * 1.3 + i * 11.7 + n)
      const [a, b, h] = [1.2 + r(1) * 3.2, 1 + r(2) * 1.8, 0.7 + r(3) * 1.6]
      this.k.box(...this.p(u + (r(4) - 0.5) * wide, w + (r(5) - 0.5) * deep), a, b, low - 0.3, low + h, c[i % c.length], true, this.turn + r(6) * 70 - 35)
    }
  }
}

/** A pine as they stand all over Rome: a bare trunk that leans a little, and a flat crown like an umbrella. */
export function pine(k: Kit, x: number, z: number, high: number, wide: number, fine = true) {
  k.s.stand([x, z])
  const s = k.s
  const spin = dot(x * 0.13 + z * 0.37) * PI * 2
  const [lx, lz] = [cos(spin) * high * 0.07, sin(spin) * high * 0.07]
  const bark = new T.Color('#9a6248')
  const deep = wide * 0.42
  const fork = high - deep * 1.5
  const r = high * 0.02 + 0.3
  const ring = (q: number, u: number, y: number, w: number): Corner[] => Array.from({ length: fine ? 7 : 4 }, (_, i): Corner => { const g = (i / (fine ? 7 : 4)) * PI * 2; return [u + cos(g) * q, y, w + sin(g) * q] })
  k.loft([ring(r * 1.5, x, -1, z), ring(r, x + lx * 0.2, high * 0.14, z + lz * 0.2), ring(r * 0.8, x + lx, fork, z + lz)], bark, false)
  k.solid([[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], 0, fork)
  const n = fine ? 5 : 0
  for (let i = 0; i < n; i++) { const g = spin + (i / n) * PI * 2; k.bar([x + lx * (0.82 + 0.04 * i), fork * (0.86 + 0.03 * i), z + lz * (0.82 + 0.04 * i)], [x + lx + cos(g) * wide * 0.6, high - deep * 0.72, z + lz + sin(g) * wide * 0.6], r * 0.62, bark) }
  const green = new T.Color('#4f8a4c')
  const heart: Corner = [x + lx, high - deep * 1.6, z + lz]
  const puff = (q: number, u: number, y: number, w: number, squash: number, d: number) => leaves(s, clump(q, u, y, w, squash, d), [u, y - q * 0.3, w], heart, green, high - deep * 1.15, high)
  puff(wide * 0.72, x + lx, high - deep * 0.5, z + lz, 0.6, 1)
  const m = fine ? 7 : 4
  for (let i = 0; i < m; i++) { const g = spin + (i / m) * PI * 2 + 0.3; const q = wide * (0.36 + 0.1 * dot(i + x)); puff(q, x + lx + cos(g) * wide * 0.62, high - deep * (0.62 + 0.12 * dot(i * 3 + z)), z + lz + sin(g) * wide * 0.62, 0.62, fine ? 1 : 0) }
}
/** A cypress: a dark flame. */
export function cypress(k: Kit, x: number, z: number, high: number, fine = true) {
  k.s.stand([x, z])
  const r = high * 0.085 + 0.5
  k.loft([[-r * 0.2, -0.5], [-r * 0.2, 2.4]].map(([, y]) => Array.from({ length: 5 }, (_, i): Corner => [x + cos((i / 5) * PI * 2) * 0.5, y, z + sin((i / 5) * PI * 2) * 0.5])), new T.Color('#7a5a44'), false)
  k.solid([[x - 0.7, z - 0.7], [x + 0.7, z - 0.7], [x + 0.7, z + 0.7], [x - 0.7, z + 0.7]], 0, 7)
  const g = new T.SphereGeometry(1, fine ? 9 : 6, fine ? 8 : 4)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const t = (y + 1) / 2
    // widest low down, and drawn out to a point
    const slim = (t < 0.3 ? 1 : 1 - ((t - 0.3) / 0.7) * 0.45) * (1 + 0.14 * sin(p.getX(i) * 9 + t * 17 + x))
    p.setXYZ(i, x + p.getX(i) * r * slim, 1.6 + t * (high - 1.6), z + p.getZ(i) * r * slim)
  }
  leaves(k.s, g, [x, high * 0.42, z], [x, high * 0.42, z], new T.Color('#3f7350'), 0, high)
}
