/** Famous things, drawn by hand from their public measurements, or around a model (models.ts), in feet: x to the right, z to the front, and north at the back. */
import { site } from '@/game/places/assembly/site'
import * as T from 'three'
import type { Part } from '@/rules/base/glb'
import { rect, turned } from '@/rules/home/house'
import { wallsOf } from '@/rules/earth/walls'
import type { Mark } from '@/rules/earth/landmarks'
import type { Point } from '@/rules/home/plan'
import type { Bare } from '@/rules/play/walk'
import { type Finish, type How, made } from '@/engine/paint/finishes'
import { modelOf } from './models'
import { archives } from '@/scene/earth/famous/archives'
import { castle } from '@/scene/earth/famous/castle'
import { maros, marosFar } from '@/scene/earth/famous/cave'
import { pharos, pharosFar } from '@/scene/earth/famous/pharos'
import { colosseum, colosseumFar, lidded } from '@/scene/earth/famous/colosseum'
import { independence } from '@/scene/earth/famous/independence'
import { library } from '@/scene/earth/famous/library'
import { lincoln, obelisk, pool } from '@/scene/earth/famous/mall'
import { type Alive, rushmore, rushmoreFar } from '@/scene/earth/famous/rushmore'
import { launchpad, launchpadFar } from '@/game/places/launch/site'
import { PLACES } from '@/scene/earth/grand/places'
import { STONES } from '@/scene/earth/roman/parts'
import { type Corner, Solid } from '@/engine/paint/solid'
import { massachusetts } from './massachusetts'
import { utah } from './utah'

type V = Corner
const paint = (c: string) => new T.Color(c)
const RED = '#c8472f'
/** Colors that are of one thing, each in a different size. */
const cut = (name: Finish, all: [string, number, How['wear']?][]) => all.map(([c, size, wear = 1]) => made(name, c, { size, wear }))

/** Draws in the feet of one landmark, and remembers what is solid. */
export class Kit {
  s = new Solid()
  blocks: Bare[] = []
  constructor() {
    this.s.stand([0, 0])
  }
  solid(outline: Point[], low: number, high: number) {
    this.blocks.push({ kind: 'wall', outline, low, high })
  }
  quad(a: V, b: V, c: V, d: V, color: T.Color, inked = false) {
    this.s.triangles([a, b, c, a, c, d], color)
    if (inked) this.s.line(a, b, c, d, a)
  }
  /** A box standing upright around a spot. */
  box(x: number, z: number, w: number, d: number, low: number, high: number, color: T.Color, solid = false, turn = 0) {
    const q = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map((p) => turned(x, z, turn, p as Point))
    this.s.prism(q, low, high, color)
    if (solid) this.solid(q, low, high)
  }
  /** Rings over each other, joined to a skin. */
  loft(rings: V[][], color: T.Color | ((ring: number, side: number) => T.Color), inked = true, open = false) {
    for (let j = 0; j + 1 < rings.length; j++) {
      const [low, high] = [rings[j], rings[j + 1]]
      for (let i = 0; i < low.length - +open; i++) {
        const n = (i + 1) % low.length
        this.quad(low[i], low[n], high[n], high[i], typeof color === 'function' ? color(j, i) : color)
        if (inked) this.s.line(low[i], high[i])
      }
      if (inked) this.s.line(...high, ...(open ? [] : [high[0]]))
    }
  }
  /** A square bar between any two spots. */
  bar(a: V, b: V, thick: number, color: T.Color) {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const side = new T.Vector3(0, 1, 0).cross(d)
    if (side.length() < 1e-3) side.set(1, 0, 0)
    side.setLength(thick / 2)
    const up = d.clone().cross(side).setLength(thick / 2)
    const ring = (p: V) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([u, v]): V => [p[0] + side.x * u + up.x * v, p[1] + side.y * u + up.y * v, p[2] + side.z * u + up.z * v])
    this.loft([ring(a), ring(b)], color, false)
  }
  /** A row of bars through some spots. */
  wire(points: V[], thick: number, color: T.Color) {
    points.slice(1).forEach((p, i) => this.bar(points[i], p, thick, color))
  }
  drum(x: number, z: number, r: number, low: number, high: number, color: T.Color, sides = 16, top = r) {
    this.s.add(new T.CylinderGeometry(top, r, high - low, sides).translate(x, (low + high) / 2, z), color, 40)
  }
  cone(x: number, z: number, r: number, low: number, high: number, color: T.Color, sides = 8) {
    this.s.add(new T.ConeGeometry(r, high - low, sides).rotateY(Math.PI / sides).translate(x, (low + high) / 2, z), color, 20)
  }
  /** Windows as dark stripes on the four sides of a tower, a little out of its walls. */
  stripes(x: number, z: number, w: number, d: number, low: number, high: number, n: [number, number], color: T.Color, share = 0.45) {
    for (const [long, off, along] of [[w, d / 2, true], [d, w / 2, false]] as const) {
      const m = along ? n[0] : n[1]
      const each = long / m
      for (const side of [-1, 1]) for (let i = 0; i < m; i++) {
        const [a, b] = [-long / 2 + each * (i + 0.5 - share / 2), -long / 2 + each * (i + 0.5 + share / 2)]
        const o = (off + 0.35) * side
        const at = (u: number, y: number): V => (along ? [x + u, y, z + o] : [x + o, y, z + u])
        this.quad(at(a, low), at(b, low), at(b, high), at(a, high), color)
      }
    }
  }
}
export const ringOf = (n: number, rx: number, rz: number, y: number, x = 0, z = 0, from = 0): V[] => Array.from({ length: n }, (_, i): V => [x + Math.cos(((i + from) / n) * Math.PI * 2) * rx, y, z + Math.sin(((i + from) / n) * Math.PI * 2) * rz])
const square = (half: number, y: number, deep = half): V[] => [[-half, y, -deep], [half, y, -deep], [half, y, deep], [-half, y, deep]]

/** One of the opera's shells: two halves that lean against each other over the ridge, each a fan of ribs that rises from one foot. */
function shell(k: Kit, at: (side: number, y: number, along: number) => V, o: { foot: number; back: number; tip: number; half: number; low: number; high: number; ground: number }, tiles: T.Color, under: T.Color, glass: T.Color, frame: T.Color) {
  const [RIBS, STEPS] = [9, 7]
  const span = o.tip - o.back
  const ridge = (s: number): [y: number, along: number] => [o.ground + o.low + (o.high - o.low - o.ground) * Math.sin(s * 1.35) / Math.sin(1.35), o.back + span * s]
  const spot = (side: number, s: number, t: number, inner = 0): V => {
    const [y, u] = ridge(s)
    const bulge = Math.sin(t * Math.PI) * 0.17 * Math.hypot(o.half, y - o.ground)
    const w = o.half * (1 - t) + bulge * 0.95 - inner
    return at(side * Math.max(0, w), o.ground + (y - o.ground) * t + bulge * 0.42 - inner, o.foot + (u - o.foot) * t)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < RIBS; i++)
      for (let j = 0; j < STEPS; j++) {
        const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => spot(side, a / RIBS, b / STEPS)) as [V, V, V, V]
        k.quad(...q, tiles)
        const r = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => spot(side, a / RIBS, b / STEPS, 2.2)) as [V, V, V, V]
        k.quad(...r, under)
      }
    for (let i = 0; i <= RIBS; i++) k.s.line(...Array.from({ length: STEPS + 1 }, (_, j) => spot(side, i / RIBS, j / STEPS)))
    // the thick white rim of the mouth
    for (let j = 0; j < STEPS; j++) k.quad(spot(side, 1, j / STEPS), spot(side, 1, (j + 1) / STEPS), spot(side, 1, (j + 1) / STEPS, 2.2), spot(side, 1, j / STEPS, 2.2), tiles)
  }
  k.s.line(...Array.from({ length: RIBS + 1 }, (_, i) => spot(1, i / RIBS, 1)))
  // glass hangs inside the mouth, in tall panes
  const pane = (side: number, t: number): V => spot(side, 0.8, t, 3.4)
  const base = (side: number, t: number): V => { const p = spot(side, 0.8, t, 3.4); const q = spot(side, 0.8, 0, 3.4); return [p[0], q[1], q[2] + (p[2] - q[2]) * 0.35] }
  for (const side of [-1, 1])
    for (let j = 0; j < STEPS; j++) {
      k.quad(base(side, j / STEPS), base(side, (j + 1) / STEPS), pane(side, (j + 1) / STEPS), pane(side, j / STEPS), glass)
      k.s.line(base(side, (j + 1) / STEPS), pane(side, (j + 1) / STEPS))
      if (j % 2) k.bar(base(side, j / STEPS), pane(side, j / STEPS), 1, frame)
    }
}

/** What moves in the one that was drawn last. */
let ALIVE: Alive[] = []
const DRAW: Record<Mark, (k: Kit) => void | Promise<void>> = {
  opera(k) {
    const [tiles, under, glass, frame, stone, dark] = ['#fbf6e6', '#d9c7ab', '#3f7f93', '#6b4a35', '#d9ac91', '#b98a72'].map(paint)
    // the podium: two terraces of pink granite with a point into the harbor, and the great steps up from the city
    const low: Point[] = [[-185, 235], [-185, -215], [-110, -330], [110, -330], [185, -215], [185, 235]]
    const high: Point[] = [[-165, 215], [-165, -190], [-105, -262], [105, -262], [165, -190], [165, 215]]
    k.s.prism(low, -14, 16, stone, dark)
    k.solid(low, -14, 16)
    k.s.prism(high, 16, 40, stone)
    k.solid(high, 16, 40)
    for (let i = 0; i < 40; i++) {
      const z = 215 + (40 - i) * 2.4
      const q = rect(-145, z - 2.4, 290, 2.4)
      k.solid(q, -14, i + 1)
      k.s.prism(rect(-145, 213, 290, z - 213), i, i + 1, i % 2 ? stone : dark)
    }
    // a broad path at the water around it
    for (const x of [-1, 1]) for (let i = 0; i < 9; i++) k.box(x * 175.5, 160 - i * 40, 1, 24, 22, 32, frame)
    const hall = (x: number, size: number, turn: number) => (side: number, y: number, along: number): V => { const [u, v] = turned(x, 10, turn, [side * size, -along * size]); return [u, 40 + (y - 40) * size, v] }
    for (const [x, size, turn] of [[-78, 1, -4], [84, 0.84, 5]] as const) {
      const at = hall(x, size, turn)
      const back = (side: number, y: number, along: number) => at(side, y, -along)
      const g = 40
      shell(k, back, { foot: 118, back: 70, tip: 176, half: 58, low: 34, high: 142, ground: g }, tiles, under, glass, frame)
      shell(k, at, { foot: -12, back: -96, tip: 74, half: 70, low: 40, high: 221, ground: g }, tiles, under, glass, frame)
      shell(k, at, { foot: 78, back: 0, tip: 148, half: 62, low: 36, high: 172, ground: g }, tiles, under, glass, frame)
      shell(k, at, { foot: 156, back: 86, tip: 222, half: 50, low: 30, high: 122, ground: g }, tiles, under, glass, frame)
      // the halls themselves, under the shells
      const inner = [[-34, 100], [34, 100], [30, -130], [-30, -130]].map(([u, v]): Point => { const p = at(u, 0, -v); return [p[0], p[2]] })
      k.s.prism(inner, 40, 66, under)
      k.solid(inner, 40, 66)
    }
    // and the restaurant, by itself in the corner
    const small = (side: number, y: number, along: number): V => { const [u, v] = turned(-128, 188, 0, [side * 0.42, -along * 0.42]); return [u, 40 + (y - 40) * 0.42, v] }
    shell(k, small, { foot: 0, back: -70, tip: 66, half: 56, low: 36, high: 178, ground: 40 }, tiles, under, glass, frame)
    shell(k, (a, y, b) => small(a, y, -b), { foot: 74, back: 20, tip: 126, half: 50, low: 32, high: 140, ground: 40 }, tiles, under, glass, frame)
  },
  harbour(k) {
    const [steel, light, stone, road, dash] = ['#5d6b76', '#7f8f9a', '#e0c9a2', '#6d6a78', '#f0e2a8'].map(paint)
    const [HALF, DECK, W] = [825, 172, 49]
    const n = 28
    const low = (u: number) => 28 + 330 * (1 - u * u)
    const high = (u: number) => 200 + 240 * (1 - u ** 2) ** 0.9 + 12 * Math.abs(u)
    const at = (i: number) => (i / n) * 2 - 1
    for (const x of [-W, W]) {
      const [a, b] = [Array.from({ length: n + 1 }, (_, i): V => [x, low(at(i)), at(i) * HALF]), Array.from({ length: n + 1 }, (_, i): V => [x, high(at(i)), at(i) * HALF])]
      k.wire(a, 11, steel)
      k.wire(b, 9, steel)
      for (let i = 0; i <= n; i++) {
        k.bar(a[i], b[i], 5, light)
        if (i < n) k.bar(i < n / 2 ? b[i] : a[i], i < n / 2 ? a[i + 1] : b[i + 1], 4.5, light)
        if (a[i][1] > DECK + 5) k.bar([x, DECK, a[i][2]], a[i], 3, light)
        else if (a[i][1] < DECK - 8) k.bar(a[i], [x, DECK, a[i][2]], 5, light)
      }
    }
    for (let i = 0; i <= n; i += 1) {
      k.bar([-W, high(at(i)), at(i) * HALF], [W, high(at(i)), at(i) * HALF], 5, steel)
      if (i < n) k.bar([-W, high(at(i)), at(i) * HALF], [W, high(at(i + 1)), at(i + 1) * HALF], 3, light)
      if (low(at(i)) > DECK + 40 || low(at(i)) < DECK - 10) k.bar([-W, low(at(i)), at(i) * HALF], [W, low(at(i)), at(i) * HALF], 5, steel)
    }
    k.box(0, 0, 160, 2600, DECK - 12, DECK, steel)
    k.box(0, 0, 118, 2600, DECK, DECK + 0.6, road, true)
    for (const x of [-59, 59, -79, 79]) k.box(x, 0, 1.2, 2600, DECK, DECK + 5, light, true)
    for (const x of [-36, -12, 12, 36]) for (let z = -1290; z < 1290; z += 40) k.quad([x - 0.4, DECK + 0.8, z], [x + 0.4, DECK + 0.8, z], [x + 0.4, DECK + 0.8, z + 16], [x - 0.4, DECK + 0.8, z + 16], dash)
    // four towers of granite that carry nothing at all
    for (const z of [-1, 1]) for (const x of [-1, 1]) {
      k.s.prism(rect(x * 82 - 26, z * 880 - 42, 52, 84), -30, DECK + 6, stone)
      k.solid(rect(x * 82 - 26, z * 880 - 42, 52, 84), -30, 285)
      k.loft([square(22, DECK + 6, 36), square(19, 262, 31), square(17, 280, 28)].map((r) => r.map(([a, y, b]): V => [a + x * 82, y, b + z * 880])), stone)
      k.box(x * 82, z * 880, 36, 58, 280, 285, stone)
      k.stripes(x * 82, z * 880, 43, 71, DECK + 26, 240, [2, 3], steel, 0.18)
      for (let i = 1; i < 5; i++) k.box(x * 58, z * (880 + i * 88), 12, 14, -30, DECK - 10, stone, true)
    }
  },
  archives,
  obelisk,
  lincoln,
  pool,
  castle,
  independence,
  library,
  launchpad,
  maros,
  pharos,
  rushmore: async (k) => void (ALIVE = await rushmore(k)),
  eiffel: (k) => tower(k, 1, [paint('#8a6248'), paint('#a67a58'), paint('#6f4d3a')], ['#c9a27c', '#e8d6b8']),
  tokyo: (k) => tower(k, 0.79, [paint(RED), paint('#f4efe4'), paint('#a83826')], ['#f4efe4', '#f4efe4']),
  colosseum,
  bigben(k) {
    const [stone, slate] = [made('ashlar', '#dcbf87', { size: 1.5, wear: 1 }), made('scales', '#4f5a63', { size: 2 })]
    const [dark, gold, face, glass] = ['#a98a58', '#e7b93c', '#fdf8e6', '#4a5a6e'].map(paint)
    k.box(0, 0, 42, 42, 0, 180, stone, true)
    k.stripes(0, 0, 42, 42, 12, 172, [7, 7], dark, 0.4)
    for (const y of [30, 60, 90, 120, 150, 178]) k.box(0, 0, 44, 44, y, y + 2, stone)
    k.box(0, 0, 47, 47, 180, 232, stone)
    for (const [a, b, turn] of [[0, 24, 0], [0, -24, 180], [24, 0, -90], [-24, 0, 90]] as const) {
      const at = (r: number, g: number, off: number): V => { const [x, z] = turned(a, b, turn, [Math.cos(g) * r, off]); return [x, 206 + Math.sin(g) * r, z] }
      const disc = (r: number, off: number, c: T.Color) => { for (let i = 0; i < 28; i++) k.s.triangles([at(0, 0, off), at(r, (i / 28) * Math.PI * 2, off), at(r, ((i + 1) / 28) * Math.PI * 2, off)], c); k.s.line(...Array.from({ length: 29 }, (_, i) => at(r, (i / 28) * Math.PI * 2, off))) }
      disc(13.5, 0.3, gold)
      disc(11.6, 0.6, face)
      for (let i = 0; i < 12; i++) k.bar(at(9.2, (i / 12) * Math.PI * 2, 0.9), at(11, (i / 12) * Math.PI * 2, 0.9), i % 3 ? 0.5 : 0.9, glass)
      k.bar(at(0, 0, 1.2), at(6.5, 0.6, 1.2), 1.3, glass)
      k.bar(at(0, 0, 1.4), at(10, 1.9, 1.4), 0.9, glass)
    }
    k.loft([square(24, 232), square(18, 252)], slate)
    k.box(0, 0, 32, 32, 252, 268, gold)
    k.stripes(0, 0, 32, 32, 253, 266, [5, 5], slate, 0.6)
    k.loft([square(18, 268), square(9, 290), square(0.5, 316)], slate)
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.cone(x * 22, z * 22, 2.4, 232, 252, gold, 4)
    // the palace along the river, with its towers
    const block = (x: number, z: number, w: number, d: number, h: number) => {
      k.box(x, z, w, d, 0, h, stone, true)
      k.stripes(x, z, w, d, 8, h * 0.46, [Math.round(w / 13), Math.round(d / 13)], glass, 0.4)
      k.stripes(x, z, w, d, h * 0.54, h - 9, [Math.round(w / 13), Math.round(d / 13)], glass, 0.4)
      const [a, b] = [w / 2 - 3, d / 2 - 3]
      const r = Math.min(a, b)
      const top = (y: number, by: number) => square(a - by, y, b - by).map(([u, v, t]): V => [u + x, v, t + z])
      k.loft([top(h, 0), top(h + r * 0.6, r * 0.96)], slate)
      const n = [Math.round(w / 40), Math.round(d / 40)]
      for (let i = 0; i <= n[0]; i++) for (const s of [-1, 1]) k.cone(x - w / 2 + (w / n[0]) * i, z + (s * d) / 2, 2.6, h - 2, h + 20, stone, 4)
      for (let i = 1; i < n[1]; i++) for (const s of [-1, 1]) k.cone(x + (s * w) / 2, z - d / 2 + (d / n[1]) * i, 2.6, h - 2, h + 20, stone, 4)
    }
    block(20, 150, 90, 230, 70)
    block(70, 480, 70, 760, 74)
    block(-40, 430, 130, 210, 72)
    block(-60, 690, 90, 250, 66)
    k.box(0, 430, 50, 50, 72, 190, stone)
    k.loft([ringOf(8, 27, 27, 190, 0, 430), ringOf(8, 20, 20, 235, 0, 430), ringOf(8, 1, 1, 300, 0, 430)], stone)
    k.box(-75, 850, 76, 76, 0, 275, stone, true)
    k.stripes(-75, 850, 76, 76, 60, 250, [3, 3], glass, 0.5)
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      k.drum(-75 + x * 38, 850 + z * 38, 8, 0, 300, stone, 8)
      k.cone(-75 + x * 38, 850 + z * 38, 9, 300, 323, slate)
    }
    k.bar([-75, 275, 850], [-75, 380, 850], 1.6, dark)
    const flag: V[] = [[-75, 376, 850], [-51, 374, 852], [-51, 362, 852], [-75, 362, 850]]
    k.quad(...(flag as [V, V, V, V]), paint(RED), true)
  },
  wheel(k) {
    const [white, steel, glass] = ['#fbfaf4', '#c3ccd2', '#6db3c4'].map(paint)
    const [R, Y] = [197, 232]
    const at = (r: number, a: number, x = 0): V => [x, Y + Math.sin(a) * r, Math.cos(a) * r]
    const N = 64
    for (const [r, x, thick] of [[R, 0, 5], [R + 11, -9, 3.5], [R + 11, 9, 3.5]] as const) k.wire(Array.from({ length: N + 1 }, (_, i) => at(r, (i / N) * Math.PI * 2, x)), thick, white)
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2
      for (const x of [-9, 9]) k.bar(at(R, a), at(R + 11, a + Math.PI / N, x), 1.8, white)
      k.bar(at(6, a, i % 2 ? 12 : -12), at(R, a), 0.7, steel)
    }
    k.s.add(new T.CylinderGeometry(9, 9, 40, 14).rotateZ(Math.PI / 2).translate(0, Y, 0), white, 40)
    for (let i = 0; i < 32; i++) {
      const [, y, z] = at(R + 24, (i / 32) * Math.PI * 2)
      k.s.add(new T.SphereGeometry(1, 10, 7).scale(12, 7, 7).translate(0, y, z), glass, 60)
      k.box(0, z, 15, 3.4, y - 7.4, y - 5.6, white)
    }
    for (const z of [-1, 1]) {
      k.bar([14, Y, 0], [128, 0, z * 95], 13, white)
      k.bar([22, Y, 0], [200, 0, z * 34], 2, steel)
      k.box(128, z * 95, 20, 20, 0, 8, steel, true)
    }
    k.box(0, 0, 40, 210, 0, 9, steel, true)
  },
  towerbridge(k) {
    const [stone, slate] = [made('ashlar', '#dcc59c', { size: 2, wear: 1 }), made('scales', '#59646e', { size: 2 })]
    const [blue, white, road] = ['#4aa3c7', '#f8f5ea', '#6d6a78'].map(paint)
    for (const s of [-1, 1]) {
      const z = s * 131
      k.box(0, z, 130, 78, -20, 22, stone, true)
      k.box(0, z, 66, 60, 22, 165, stone)
      for (const x of [-26, 26]) k.solid(rect(x - 8, z - 30, 16, 60), 22, 165)
      k.stripes(0, z, 66, 60, 70, 150, [3, 3], slate, 0.36)
      // the road goes through a tall arch
      for (const o of [-1, 1]) k.quad([-15, 27, z + o * 30.4], [15, 27, z + o * 30.4], [15, 58, z + o * 30.4], [-15, 58, z + o * 30.4], slate, true)
      k.loft([square(28, 165, 25), square(4, 215, 4), square(0.4, 236)].map((r) => r.map(([x, y, b]): V => [x, y, b + z])), slate)
      for (const x of [-1, 1]) for (const b of [-1, 1]) {
        k.drum(x * 33, z + b * 30, 7, 22, 178, stone, 8)
        k.cone(x * 33, z + b * 30, 8, 178, 206, slate)
      }
      // chains down to the banks
      for (const x of [-30, 30]) {
        const curve = Array.from({ length: 13 }, (_, i): V => [x, 32 + 118 * (1 - i / 12) ** 2, z + s * (30 + (i / 12) * 270)])
        k.wire(curve, 4.5, blue)
        curve.forEach((p, i) => i % 2 && k.bar([x, 30, p[2]], p, 1.4, white))
      }
      k.box(0, s * 430, 74, 40, 0, 62, stone)
      for (const x of [-27, 27]) k.solid(rect(x - 10, s * 430 - 20, 20, 40), 0, 62)
    }
    for (const x of [-22, 22]) {
      k.box(x, 0, 11, 206, 138, 143, blue)
      k.box(x, 0, 11, 206, 153, 156, white)
      for (let i = -9; i < 9; i++) for (const o of [-5.5, 5.5]) k.bar([x + o, i % 2 ? 143 : 153, i * 11.4], [x + o, i % 2 ? 153 : 143, (i + 1) * 11.4], 1.1, white)
    }
    k.box(0, 0, 60, 900, 22, 27, blue)
    k.box(0, 0, 46, 900, 27, 27.6, road, true)
    for (const x of [-29, 29]) k.box(x, 0, 1.2, 900, 27, 31, white, true)
  },
  empire(k) {
    const stone = made('ashlar', '#ddceb2', { size: 3 })
    const [dark, metal, light] = ['#6f7788', '#b9c3c9', '#efe6d0'].map(paint)
    const up: [number, number, number, number, number, number][] = [[424, 187, 0, 66, 34, 15], [330, 170, 66, 260, 26, 13], [264, 150, 260, 330, 21, 12], [190, 132, 330, 1012, 15, 10], [160, 112, 1012, 1050, 12, 8]]
    for (const [w, d, low, high, n, m] of up) {
      k.box(0, 0, w, d, low, high, stone, true)
      k.stripes(0, 0, w, d, low + 6, high - 7, [n, m], dark)
      k.box(0, 0, w + 3, d + 3, high - 3, high, light)
    }
    // the middle of the long side stands back
    for (const s of [-1, 1]) k.box(0, s * 67, 80, 4, 330, 960, stone), k.stripes(0, s * 67, 80, 4, 340, 950, [6, 1], dark)
    k.box(0, 0, 60, 60, 1050, 1100, stone)
    k.loft([ringOf(8, 22, 22, 1100), ringOf(8, 19, 19, 1210), ringOf(8, 12, 12, 1235), ringOf(8, 5, 5, 1250)], (j, i) => (i % 2 && !j ? dark : metal))
    k.bar([0, 1250, 0], [0, 1380, 0], 5, metal)
    k.bar([0, 1380, 0], [0, 1454, 0], 2.2, metal)
  },
  /**
   * The Space Shuttle as it stood on its pad: tank, boosters and orbiter, 184 feet. In front of the visitor center only the tank and the
   * boosters stand like this, and the real Atlantis hangs inside, next door; here somebody has put it back where it belongs.
   */
  shuttle(k) {
    const [white, black, foam, steel, gray] = ['#f6f3ea', '#33343f', '#c9743a', '#a9adb5', '#8d8f98'].map(paint)
    const oval = (n: number, w: number, d: number, y: number, z: number, x = 0): V[] => Array.from({ length: n }, (_, i): V => { const a = (i / n) * Math.PI * 2; return [x + Math.cos(a) * w, y, z + Math.sin(a) * d] })
    k.drum(0, 8, 52, 0, 1.4, paint('#cfc9bd'), 28); k.solid(rect(-46, -30, 92, 76), 0, 1.4)
    // the tank, in the color of its foam, as nobody ever painted it after the second flight
    k.loft([[27, 5], [31, 12], [37, 13.8], [128, 13.8], [142, 13], [156, 10], [168, 6.4], [177, 2.6], [184, 0.4]].map(([y, r]) => oval(22, r, r, y, 0)), foam, false)
    for (const y of [37, 66, 100, 128]) k.s.line(...oval(22, 13.9, 13.9, y, 0), oval(22, 13.9, 13.9, y, 0)[0])
    k.bar([6, 34, 13], [6, 140, 12.2], 1.4, foam)
    for (const s of [-1, 1]) {
      const x = s * 20.6
      k.loft([[1.4, 9.4], [9, 6.8], [11, 6.1], [132, 6.1], [142, 3.8], [150, 0.7]].map(([y, r]) => oval(16, r, r, y, 0, x)), white, false)
      for (const y of [11, 36, 62, 88, 114, 132]) k.s.line(...oval(16, 6.2, 6.2, y, 0, x), oval(16, 6.2, 6.2, y, 0, x)[0])
      k.loft([oval(16, 6.25, 6.25, 120, 0, x), oval(16, 6.25, 6.25, 123, 0, x)], black)
      for (const y of [34, 118]) k.bar([s * 13, y, 0], [s * 15.4, y, 0], 2, steel)
      k.solid(rect(x - 8, -8, 16, 16), 1.4, 150)
    }
    // the orbiter, nose up and its belly to the tank: black where it gets hot, and white everywhere else
    const Z = 26
    const body: [number, number, number, number][] = [[32, 9.2, 8.6, 0], [38, 9.6, 8.8, 0], [100, 9.2, 8.4, 0], [120, 8.8, 8, 0], [130, 7.6, 7.4, -0.6], [138, 5.6, 5.4, -1.4], [145, 3.2, 3.2, -2.6], [149, 0.6, 0.6, -3.4]]
    k.loft(body.map(([y, w, d, off]) => oval(20, w, d, y, Z + off)), (j, i) => (i >= 10 || j >= 6 ? black : white), false)
    k.s.line(...oval(20, 9.3, 8.5, 98, Z).slice(0, 11)); k.s.line([0, 40, Z + 8.95], [0, 98, Z + 8.6])
    for (const y of [55, 70, 84]) k.s.line(...oval(20, 9.6, 8.8, y, Z).slice(1, 10))
    // the windows
    for (const x of [-3.7, -1.3, 1.3, 3.7]) { const [a, b] = [Z + 6.7 - Math.abs(x) * 0.42, Z + 5.1 - Math.abs(x) * 0.36]; k.quad([x - 1, 129.5, a + 0.5], [x + 1, 129.5, a + 0.5], [x + 0.9, 133, b + 0.75], [x - 0.9, 133, b + 0.75], black, true) }
    for (const s of [-1, 1]) {
      // the wing, in two sweeps
      const plan: [number, number][] = [[8, 112], [13, 84], [39, 52], [39, 43], [36, 40], [8, 38]]
      const at = ([x, y]: [number, number], z: number): V => [s * x, y, z]
      for (const [z, c] of [[Z - 6.6, black], [Z - 4.8, white]] as const) { const p = plan.map((q) => at(q, z)); for (let i = 1; i < p.length - 1; i++) k.s.triangles([p[0], p[i], p[i + 1]], c); k.s.line(...p, p[0]) }
      plan.forEach((q, i) => { const n = plan[(i + 1) % plan.length]; k.quad(at(q, Z - 6.6), at(n, Z - 6.6), at(n, Z - 4.8), at(q, Z - 4.8), i < 3 ? gray : white) })
      k.s.line(at([12, 46], Z - 4.7), at([38, 50], Z - 4.7))
      // the pods beside the fin, and the doors of its bay
      k.loft([[34, 1], [38, 3.2], [50, 3.3], [58, 1.4]].map(([y, r]) => oval(10, r, r, y, Z + 6.4, s * 5.2)), white)
      k.cone(s * 5.2, Z + 6.4, 1.9, 30, 34, steel, 10)
    }
    // the fin, with its rudder
    const fin: [number, number][] = [[62, Z + 8.4], [42, Z + 34], [33, Z + 34], [38, Z + 8.4]]
    for (const x of [-0.8, 0.8]) { const p = fin.map(([y, z]): V => [x, y, z]); k.quad(p[0], p[1], p[2], p[3], white, true); k.s.line([x, 46, Z + 8.6], [x, 37, Z + 34]) }
    fin.forEach(([y, z], i) => { const [v, w] = fin[(i + 1) % 4]; k.quad([-0.8, y, z], [0.8, y, z], [0.8, v, w], [-0.8, v, w], i === 0 ? black : white) })
    // three engines
    for (const [x, z] of [[0, Z + 4.4], [-4.4, Z - 2.6], [4.4, Z - 2.6]]) k.drum(x, z, 3.9, 21, 32, steel, 14, 1.5)
    for (const y of [44, 112]) k.bar([0, y, 13], [0, y + (y > 100 ? 4 : 0), Z - 7], 1.6, steel)
    // what holds it up, now that nothing pushes
    for (const x of [-11, 11]) k.box(x, 0, 3, 3, 1.4, 30, steel, true)
    k.box(0, 0, 24, 3, 26, 30, steel)
    k.box(0, Z, 3, 3, 1.4, 21, steel, true)
  },
  chrysler(k) {
    // all of it is a model; this is only what one bumps into
    for (const [w, d, low, high] of [[187, 194, 0, 150], [166, 160, 150, 240], [154, 130, 240, 270], [114, 108, 270, 780]]) k.solid(rect(-w / 2, -d / 2, w, d), low, high)
  },
  liberty(k) {
    const [stone, granite] = cut('ashlar', [['#dccba6', 3], ['#c9b48e', 5, 2]])
    const star = Array.from({ length: 22 }, (_, i): Point => { const r = i % 2 ? 112 : 158; const a = (i / 22) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r] })
    k.s.prism(star, -4, 32, granite)
    k.solid(star, -4, 32)
    k.loft([square(46, 32), square(46, 52), square(33, 62), square(31, 118), square(37, 122), square(33, 128), square(27, 154)], stone)
    k.s.flat(square(27, 154).map((p): Point => [p[0], p[2]]), () => 154, stone)
    k.solid(rect(-40, -40, 80, 80), 32, 154)
    k.stripes(0, 0, 64, 64, 80, 108, [3, 3], paint('#5d5346'), 0.4)
    // the figure on it is a model; what everybody knows her by is ours, and a little larger than life: seven rays, leaning forward
    const [copper, light] = ['#77c0a4', '#8fd4b8'].map(paint)
    const ray = (a: number, r: number, side = 0, off = 0): V => [2 + Math.sin(a) * r + Math.cos(a) * side, 262 + Math.cos(a) * r * 0.8 - Math.sin(a) * side * 0.8 - off * 0.6, 3.2 + Math.cos(a) * r * 0.6 - Math.sin(a) * side * 0.6 + off * 0.8]
    const band = Array.from({ length: 13 }, (_, i) => ((i - 6) / 6) * 1.65)
    k.loft([band.map((a) => ray(a, 6.4, 0, 1.6)), band.map((a) => ray(a, 9.4, 0, 1.9)), band.map((a) => ray(a, 9.4, 0, -1.2)), band.map((a) => ray(a, 6.4, 0, -1.2))], copper, true, true)
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.46
      const [foot, tip] = [[ray(a, 8.6, -1.5), ray(a, 8.6, 0, 1.1), ray(a, 8.6, 1.5), ray(a, 8.6, 0, -1.1)], ray(a, 21)]
      foot.forEach((p, j) => k.s.triangles([p, foot[(j + 1) % 4], tip], j < 2 ? light : copper))
      for (const j of [0, 2]) k.s.line(foot[j], tip)
    }
    // and a flame that can be seen from the ferry
    k.loft([[1.5, 297], [4.6, 301], [4.9, 304], [3.2, 309], [0.2, 316]].map(([r, y], i) => ringOf(7, r, r, y, -13.4 + (i > 2 ? 0.7 * (i - 2) : 0), 19, i * 0.35)), (j) => paint(j < 2 ? '#ffb02e' : '#ffd45c'), false)
    k.solid(square(17, 154).map((p): Point => [p[0], p[2]]), 154, 260)
  },
  goldengate(k) {
    const [red, deep, road, dash, stone] = ['#e0542f', '#b8401f', '#6d6a78', '#f0e2a8', '#cdbb98'].map(paint)
    const [T0, DECK, TOP, W] = [2100, 235, 746, 45]
    const LEGS: [number, number, number][] = [[-10, 235, 33], [235, 380, 29], [380, 505, 25], [505, 620, 21], [620, 746, 17]]
    for (const s of [-1, 1]) {
      const z = s * T0
      for (const x of [-W, W]) for (const [low, high, w] of LEGS) {
        k.box(x, z, w, w * 1.5, low, high, red)
        k.box(x, z, w * 0.5, w * 1.5 + 2, low + 6, high - 6, deep)
        k.solid(rect(x - w / 2, z - w * 0.75, w, w * 1.5), low, high)
      }
      for (const [y, h] of [[352, 28], [482, 24], [600, 21], [722, 20]]) k.box(0, z, W * 2 - 16, 16, y, y + h, red), k.stripes(0, z, W * 2 - 20, 16, y + 5, y + h - 5, [8, 1], deep, 0.4)
      for (const y of [30, 125]) for (const x of [-1, 1]) k.bar([x * (W - 12), y, z], [-x * (W - 12), y + 85, z], 9, red)
      k.box(0, z, 170, 120, -40, s > 0 ? 8 : -2, stone, true)
      // the anchorages at the ends
      k.box(0, s * 3350, 130, 90, -60, DECK - 6, stone)
    }
    for (const x of [-W, W]) {
      const y = (z: number) => { const a = Math.abs(z); return a <= T0 ? DECK + 14 + (TOP - DECK - 14) * (z / T0) ** 2 : DECK + 6 + (TOP - DECK - 6) * (1 - (a - T0) / 1125) ** 1.35 }
      const line = Array.from({ length: 117 }, (_, i) => -3225 + (i / 116) * 6450).map((z): V => [x, y(z), z])
      k.wire(line, 4.6, red)
      for (let z = -3150; z <= 3150; z += 50) if (Math.abs(Math.abs(z) - T0) > 20) k.bar([x, DECK, z], [x, y(z), z], 1.1, red)
      for (let z = -4350; z < 4350; z += 50) k.bar([x, DECK - 25, z], [x, DECK - 3, z + 50], 2.4, red)
      k.box(x, 0, 4, 8800, DECK - 28, DECK - 23, red)
    }
    k.box(0, 0, 92, 8800, DECK - 4, DECK, red)
    k.box(0, 0, 66, 8800, DECK, DECK + 0.6, road, true)
    for (const x of [-34, 34, -45, 45]) k.box(x, 0, 1, 8800, DECK, DECK + 4, red, true)
    for (const x of [-22, -11, 0, 11, 22]) for (let z = -4380; z < 4380; z += 60) k.quad([x - 0.3, DECK + 0.8, z], [x + 0.3, DECK + 0.8, z], [x + 0.3, DECK + 0.8, z + 20], [x - 0.3, DECK + 0.8, z + 20], dash)
  },
  transamerica(k) {
    const [white, dark, cap] = ['#f3efe4', '#6b7687', '#cfd6d8'].map(paint)
    const half = (y: number) => 73 * (1 - y / 870)
    const rings = Array.from({ length: 25 }, (_, i) => square(half(28 + i * 26), 28 + i * 26))
    k.loft(rings, white)
    for (let i = 0; i < 48; i++) {
      const y = 32 + i * 13
      for (const turn of [0, 90, 180, 270]) {
        const at = (u: number, h: number): V => { const [a, b] = turned(0, 0, turn, [u * half(h) * 0.93, half(h) + 0.6]); return [a, h, b] }
        k.quad(at(-1, y), at(1, y), at(1, y + 6), at(-1, y + 6), dark)
      }
    }
    k.loft([square(half(652), 652), square(half(853), 853)], cap)
    // two wings for the lifts and the stairs
    for (const x of [-1, 1]) k.loft([square(9, 380, 13), square(9, 640, 13), square(3, 720, 4)].map((r, i) => r.map(([a, y, b]): V => [a + x * [42, 24, 13][i], y, b])), white)
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const u = -60 + i * 24; k.bar([u, 0, s * 71], [u + 12, 30, s * 70], 5, white); k.bar([u + 24, 0, s * 71], [u + 12, 30, s * 70], 5, white); k.bar([s * 71, 0, u], [s * 70, 30, u + 12], 5, white); k.bar([s * 71, 0, u + 24], [s * 70, 30, u + 12], 5, white) }
    k.box(0, 0, 110, 110, 0, 28, dark, true)
  },
  coit(k) {
    const [white, dark] = ['#f6f0df', '#7d7466'].map(paint)
    k.box(0, 0, 60, 60, 0, 22, white, true)
    k.solid(rect(-16, -16, 32, 32), 22, 210)
    const flute = (r: number, y: number) => Array.from({ length: 48 }, (_, i): V => { const a = (i / 48) * Math.PI * 2; const q = r * (i % 2 ? 0.94 : 1); return [Math.cos(a) * q, y, Math.sin(a) * q] })
    k.loft([flute(18, 22), flute(17, 176)], white)
    k.drum(0, 0, 18.5, 176, 180, white, 32)
    k.drum(0, 0, 17, 180, 210, white, 32)
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 360; const [x, z] = turned(0, 0, a, [0, 17]); k.box(x, z, 3.4, 1.2, 184, 203, dark, false, a) }
  },
  /** An ordinary garden chair out of slats, and five times too large. */
  chair(k) {
    const [blue, deep, stone] = ['#2f6fd6', '#2358b0', '#e8dcc2'].map(paint)
    k.drum(0, 0, 21, 0, 0.7, stone, 40)
    const [w, seat, back] = [10.5, 14, 34]
    for (const s of [-1, 1]) {
      // the legs lean a little, and those at the back go on up
      k.bar([s * (w + 1.2), 0.7, 10.5], [s * w, seat, 9], 1.5, blue)
      k.bar([s * (w + 1.2), 0.7, -11.5], [s * w, seat, -8.5], 1.5, blue)
      k.bar([s * w, seat, -8.5], [s * (w - 0.6), back, -13], 1.5, blue)
      k.bar([s * w, seat, 9.6], [s * w, seat, -8.8], 1.4, deep)
      k.bar([s * (w + 0.7), 5, 10], [s * (w + 0.7), 5, -10.6], 0.9, deep)
      // and somewhere to put one's arms
      k.bar([s * w, seat, 8], [s * (w + 0.5), 21, 7], 1.1, blue)
      k.bar([s * (w + 0.5), 21, 8.6], [s * w, 21.4, -10.4], 1.5, blue)
    }
    for (let i = 0; i < 6; i++) k.box(0, 8 - i * 3.2, 2 * w + 1, 2.5, seat + 0.2, seat + 1.1, i % 2 ? deep : blue)
    for (let i = 0; i < 5; i++) { const y = 18 + i * 3.4; k.bar([-w + 0.4, y, -9.2 - (y - seat) * 0.2], [w - 0.4, y, -9.2 - (y - seat) * 0.2], 1.9, i % 2 ? deep : blue) }
    for (const s of [-1, 1]) for (const z of [10, -11]) k.solid(rect(s * 11.4 - 1.2, z - 1.2, 2.4, 2.4), 0.7, seat)
    k.solid(rect(-w, -9, 2 * w, 18.6), seat, seat + 1.1)
  },
  christ(k) {
    const [soap, shade] = ['#e6e2d2', '#cbc6b4'].map(paint)
    const base = made('ashlar', '#8d8a80', { size: 1.5, wear: 1 })
    for (let i = 0; i < 6; i++) k.box(0, 0, 60 - i * 3, 60 - i * 3, i, i + 1, base, true)
    k.box(0, 0, 26, 26, 6, 32, base, true)
    const fold = (rx: number, rz: number, y: number, deep: number): V[] => Array.from({ length: 20 }, (_, i): V => { const a = (i / 20) * Math.PI * 2; const q = 1 + (i % 2 ? -deep : deep); return [Math.cos(a) * rx * q, y, Math.sin(a) * rz * q] })
    k.loft([fold(9, 8, 32, 0.09), fold(8, 7, 58, 0.1), fold(8.4, 6.8, 84, 0.07), fold(10, 6.4, 100, 0.03), fold(8, 5, 108, 0), fold(2.6, 2.6, 111, 0)], (_, i) => (i % 2 ? soap : shade))
    for (const s of [-1, 1]) {
      const arm = (x: number, y: number, h: number, d: number): V[] => [[s * x, y - h, -d], [s * x, y - h, d], [s * x, y + 1, d], [s * x, y + 1, -d]]
      k.loft([arm(5, 106, 12, 4.4), arm(24, 104, 14, 3.4), arm(40, 103, 8, 2.4)], soap)
      k.box(s * 43.5, 0.4, 8, 3.4, 98.4, 101.6, soap)
    }
    k.s.add(new T.SphereGeometry(1, 10, 8).scale(4, 5.6, 4.6).translate(0, 116, 0.8), soap, 60)
    k.s.add(new T.SphereGeometry(1, 9, 7).scale(4.7, 6, 4.4).translate(0, 116.4, -0.8), shade, 60)
    k.s.add(new T.ConeGeometry(2.4, 5, 6).rotateX(Math.PI).translate(0, 110, 3.4), shade, 40)
  },
  pyramids(k) {
    const [stone, warm] = cut('ashlar', [['#e3c283', 3, 3], ['#d3ac6b', 3, 3]])
    const face = made('strata', '#d9b377', { size: 2, wear: 2 })
    const [cap, stripe] = ['#f4e6c4', '#8f7a5c'].map(paint)
    const pile = (x: number, z: number, side: number, high: number, smooth = 0) => {
      // a third of a mile lies between them, and the desert isn't level
      k.s.stand([x, z])
      const n = Math.round(high / 9)
      for (let i = 0; i < n; i++) {
        const [y, w] = [(i / n) * high, side * (1 - i / n)]
        if (y > high * (1 - smooth)) {
          k.loft([square(w / 2 + 3, y), square(0.2, high)].map((r) => r.map(([a, b, c]): V => [a + x, b, c + z])), cap)
          k.solid(rect(x - w / 2, z - w / 2, w, w), y, high)
          break
        }
        k.box(x, z, w, w, i ? y : -30, y + high / n, i % 3 ? stone : warm)
        // steps to climb, a foot at a time, up the middle of one side
        k.solid(rect(x - w / 2, z - w / 2, w, w), i ? y : -30, y + high / n)
        for (let s = 1; s < 9; s++) { const deep = (9 - s) * 0.62; k.solid(rect(x - 6, z + w / 2, 12, deep), y, y + s * (high / n / 9)); if (s % 2) k.box(x, z + w / 2 + deep / 2, 12, deep, y, y + s * (high / n / 9), warm) }
      }
    }
    pile(1080, -1140, 756, 481)
    pile(0, 0, 706, 471, 0.22)
    pile(-830, 1360, 356, 215)
    for (const [i, x] of [-1000, -830, -660].entries()) pile(x, 1640, 140, 90 - i * 4)
    for (let i = 0; i < 3; i++) pile(1580, -1270 + i * 190, 150, 92)
    // the Sphinx looks east
    const [sx, sz] = [2140, 290]
    k.s.stand([sx, sz])
    k.box(sx - 50, sz, 150, 50, -8, 36, face, true)
    k.box(sx - 95, sz, 60, 62, -8, 34, warm, true)
    for (const s of [-1, 1]) k.box(sx + 62, sz + s * 18, 110, 14, -8, 14, face, true)
    k.loft([square(19, 34, 19), square(17, 48, 17), square(13, 66, 14)].map((r) => r.map(([a, b, c]): V => [a + sx + 16, b, c + sz])), face)
    k.s.flat(square(13, 66, 14).map((p): Point => [p[0] + sx + 16, p[2] + sz]), () => 66, face)
    for (let i = 0; i < 6; i++) k.box(sx + 13, sz, 34 - i * 1.6, 44 - i * 4, 36 + i * 5, 38.4 + i * 5, stripe)
    for (const s of [-1, 1]) k.box(sx + 34, sz + s * 6, 1.6, 4.4, 55, 57, stripe)
    k.box(sx + 34, sz, 1.6, 9, 46, 47, stripe)
  },
  temple(k) {
    const [stone, shade] = cut('ashlar', [['#d9d6cd', 2], ['#bcb8b0', 3]])
    const [pale, dark, slate, gold] = ['#ebe8df', '#3a4a63', '#8d9095', '#ffc93c'].map(paint)
    /** A pointed or round window on a wall: across it by u, from low to high. */
    const pane = (along: boolean, off: number, u: number, w: number, low: number, high: number, top = 0.55) => {
      const out = off + Math.sign(off) * 0.4
      const at = (a: number, y: number): V => (along ? [u + a, y, out] : [out, y, u + a])
      const n = 8
      const arch = Array.from({ length: n + 1 }, (_, i) => at(-Math.cos((i / n) * Math.PI) * w / 2, high - w * top + Math.sin((i / n) * Math.PI) * w * top))
      const [a, b] = [at(-w / 2, low), at(w / 2, low)]
      const middle = at(0, (low + high) / 2)
      const all = [a, ...arch, b]
      all.forEach((p, i) => { const q = all[(i + 1) % all.length]; k.s.triangles([middle, p, q], dark) })
      k.s.line(...all, a)
    }
    const disc = (along: boolean, off: number, u: number, y: number, r: number, color: T.Color) => {
      const out = off + Math.sign(off) * 0.45
      const at = (i: number): V => { const [a, b] = [Math.cos((i / 12) * Math.PI * 2) * r, Math.sin((i / 12) * Math.PI * 2) * r]; return along ? [u + a, y + b, out] : [out, y + b, u + a] }
      const middle: V = along ? [u, y, out] : [out, y, u]
      for (let i = 0; i < 12; i++) k.s.triangles([middle, at(i), at(i + 1)], color)
      k.s.line(...Array.from({ length: 13 }, (_, i) => at(i)))
    }
    // ---------- the hall between the towers ----------
    const [L, W] = [62, 49]
    k.box(0, 0, L * 2 + 34, W * 2 + 14, 0, 8, shade, true)
    k.box(0, 0, L * 2 + 28, W * 2 + 9, 8, 11, stone, true)
    k.box(0, 0, L * 2, W * 2, 11, 101, stone, true)
    k.box(0, 0, L * 2 + 3, W * 2 + 3, 98, 102, pale)
    // battlements all around, as on a castle
    for (const side of [-1, 1]) for (let i = 0; i < 17; i++) k.box(-L + 4 + i * 7.3, side * (W + 0.4), 4.2, 2.6, 102, 108, stone)
    k.s.prism(rect(-L, -W + 6, L * 2, W * 2 - 12), 102, 104, slate)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        // nine buttresses, which lean in a little with every story, and the windows in between
        const x = -L + 6 + i * 14.5
        for (const [low, high, d] of [[11, 40, 6.5], [40, 76, 5], [76, 101, 3.6]]) k.box(x, side * (W + d / 2), 4.8, d, low, high, stone)
        k.cone(x, side * (W + 1.4), 2.6, 101, 114, pale, 4)
        if (i === 8) continue
        const u = x + 7.25
        pane(true, side * W, u, 5.6, 19, 38)
        disc(true, side * W, u, 47, 3.1, dark)
        pane(true, side * W, u, 5.6, 56, 77)
        disc(true, side * W, u, 86.5, 3.1, dark)
      }
    }
    // ---------- three towers at each end, the eastern ones taller ----------
    const tower = (x: number, z: number, half: number, wall: number, tip: number, angel = false) => {
      const steps: [number, number, number][] = [[0, 0.42, half + 1.6], [0.42, 0.76, half + 0.8], [0.76, 1, half]]
      for (const [a, b, h] of steps) {
        k.box(x, z, h * 2, h * 2, wall * a, wall * b, stone, a === 0)
        k.box(x, z, h * 2 + 1.6, h * 2 + 1.6, wall * b - 1.6, wall * b, pale)
        // buttresses at its corners
        for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box(x + p * h, z + q * h, 4.4, 4.4, wall * a, wall * b, stone)
      }
      const outer = Math.sign(x)
      for (const [low, high, h, w] of [[0.14, 0.36, half + 1.6, 6], [0.47, 0.7, half + 0.8, 5.4], [0.8, 0.95, half, 4.6]] as const) {
        for (const u of half > 14 ? [-6.4, 6.4] : [0]) {
          pane(false, x + outer * h, z + u, w, wall * low, wall * high)
          // the ends of the row look to the sides as well
        }
        if (Math.abs(z) > 10) pane(true, z + Math.sign(z) * h, x, w, wall * low, wall * high)
      }
      if (half > 14) disc(false, x + outer * (half + 0.8), z, wall * 0.74, 3.4, pale)
      // four stages of pinnacles, then the spire
      const t = tip - wall
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { k.box(x + s * half * 0.98, z + (i - 1.5) * half * 0.5, 2.2, 2.2, wall, wall + 5, stone); k.box(x + (i - 1.5) * half * 0.5, z + s * half * 0.98, 2.2, 2.2, wall, wall + 5, stone) }
      for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        k.box(x + p * half, z + q * half, 4.6, 4.6, wall, wall + t * 0.16, stone)
        k.cone(x + p * half, z + q * half, 3.5, wall + t * 0.16, wall + t * 0.4, pale, 4)
      }
      k.box(x, z, half * 1.46, half * 1.46, wall, wall + t * 0.2, stone)
      for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.cone(x + p * half * 0.66, z + q * half * 0.66, 2.3, wall + t * 0.2, wall + t * 0.42, pale, 4)
      k.loft([[half * 0.68, 0.2], [half * 0.5, 0.38], [half * 0.3, 0.64], [0.5, 1]].map(([r, y]) => square(r, wall + t * y).map(([a, b, c]): V => [a + x, b, c + z])), pale)
      if (!angel) { k.drum(x, z, 0.9, tip - 1, tip + 3, gold, 8); return }
      // the angel, in gold leaf, with his trumpet to the east
      k.s.add(new T.SphereGeometry(1.9, 10, 8).translate(x, tip + 1, z), gold, 40)
      k.cone(x, z, 2.1, tip + 2, tip + 9.5, gold, 10)
      k.drum(x, z, 1.05, tip + 7.4, tip + 11.6, gold, 8, 1.35)
      k.s.add(new T.SphereGeometry(0.95, 10, 8).translate(x, tip + 13, z), gold, 40)
      k.bar([x + 0.6, tip + 12.8, z], [x + 7, tip + 13.8, z], 0.5, gold)
      k.bar([x, tip + 11, z + 0.9], [x + 3.4, tip + 12.9, z + 0.4], 0.7, gold)
      k.bar([x, tip + 11, z - 0.9], [x - 1.4, tip + 7.8, z - 1.7], 0.7, gold)
    }
    tower(76, 0, 15.4, 128, 208, true)
    for (const z of [-41, 41]) { tower(74, z, 12.6, 117, 192); tower(-74, z, 12.6, 112, 184) }
    tower(-76, 0, 15.4, 122, 200)
    // doors at the foot of the towers, up some steps
    for (const x of [-1, 1]) for (const z of [-41, 41]) {
      for (let i = 0; i < 6; i++) k.box(x * (94 - i), z, 10 - i, 15, i * 1.2, i * 1.2 + 1.2, pale, true)
      pane(false, x * 89.2, z, 7, 7.4, 19)
    }
  },
  capitol: utah,
  statehouse: massachusetts,
  henge(k) {
    const [stone, moss] = ['#a7a69b', '#8d9484'].map(paint)
    const N = 30
    const rock = (x: number, z: number, w: number, d: number, low: number, high: number, turn: number, c: T.Color) => {
      const j = Math.sin(x * 3.1 + z * 1.7)
      const q = (m: number, y: number): V[] => ([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] as Point[]).map(([a, b], i): V => { const [u, v] = turned(x, z, turn + j * 3, [a * (m + Math.sin(i * 2 + j) * 0.04), b * (m + Math.cos(i * 3 + j) * 0.05)]); return [u, y + Math.sin(i * 5 + j * 9) * 0.25, v] })
      const top = q(0.88, high)
      k.loft([q(1, low), q(1, low + (high - low) * 0.6), top], c)
      k.quad(top[0], top[1], top[2], top[3], c)
      k.solid(q(1, 0).map((p): Point => [p[0], p[2]]), low, high)
    }
    // some of the ring has fallen
    const up = (i: number) => (i < 13 || i === 17 || i === 20 || i === 22 || i > 26)
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 360
      const [x, z] = turned(0, 0, a, [0, -49])
      if (up(i)) rock(x, z, 7, 3.6, -1, 13.5, a, i % 3 ? stone : moss)
      else if (i % 2) { const [u, v] = turned(0, 0, a, [2, -54]); rock(u, v, 13, 6, -1, 2.6, a + 70, moss) }
      if (up(i) && up((i + 1) % N) && i % 5 !== 3) { const b = ((i + 0.5) / N) * 360; const [u, v] = turned(0, 0, b, [0, -49]); rock(u, v, 10, 3.6, 13.4, 16.2, b, stone) }
    }
    for (const [i, a] of [-72, -36, 180, 36, 72].entries()) {
      const high = [17, 19, 24, 19, 17][i]
      const g = a === 180 ? 180 : a
      for (const s of [-1, 1]) { const [x, z] = turned(0, 0, g, [s * 5.2, i === 2 ? -24 : 24]); if (i !== 2 || s > 0) rock(x, z, 7, 4.4, -1, high, g, stone) }
      const [x, z] = turned(0, 0, g, [0, i === 2 ? -24 : 24])
      if (i !== 2) rock(x, z, 17, 4.6, high, high + 3.6, g, moss)
    }
    rock(0, 8, 16, 3.4, -1, 1.4, 4, moss)
    for (let i = 0; i < 18; i++) { const a = (i / 18) * 360 + 6; const [x, z] = turned(0, 0, a, [0, 38]); if (i % 5 !== 2) rock(x, z, 2.4, 2, -1, 4 + (i % 3) * 1.4, a, moss) }
  },
  peters: (k) => placed(k, 'peters', true),
  angelo: (k) => placed(k, 'angelo', true),
  milan: (k) => placed(k, 'milan', true),
  florence: (k) => placed(k, 'florence', true),
  concern: site,
}

/** All of a place that is made of pieces, in one go. */
function placed(k: Kit, id: Mark, fine: boolean) {
  const s = STONES()
  for (const p of PLACES[id]!.pieces) if (fine || !p.inner) for (const d of p.draw) d(k, s, fine)
}
/** The iron tower of Paris, and its cousin in Tokyo: four legs of lattice that lean together. */
function tower(k: Kit, size: number, [iron, light, deep]: T.Color[], [floor, cabin]: string[]) {
  const H: [y: number, half: number, leg: number][] = [[0, 205, 82], [45, 178, 70], [90, 152, 62], [138, 128, 55], [187, 108, 48], [235, 93, 43], [283, 80, 39], [330, 70, 36], [377, 62, 33], [430, 53, 34], [490, 44.5, 34], [560, 37, 33], [640, 30, 30], [720, 25, 25], [800, 20.5, 20.5], [860, 17.5, 17.5], [905, 16, 16]]
  const scale = H.map(([y, half, leg]): [number, number, number] => [y * size, half * size, leg * size])
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    scale.slice(1).forEach(([y1, h1, l1], j) => {
      const [y0, h0, l0] = scale[j]
      const at = (h: number, l: number, y: number): V[] => [[x * h, y, z * h], [x * (h - l), y, z * h], [x * (h - l), y, z * (h - l)], [x * h, y, z * (h - l)]]
      const [a, b] = [at(h0, l0, y0), at(h1, l1, y1)]
      const color = size < 1 && Math.floor((j + 1) / 2) % 2 ? light : iron
      const joined = l0 >= h0
      for (let i = 0; i < 4; i++) {
        if (joined && i === 2) continue
        k.bar(a[i], b[i], (7 - j * 0.24) * size, color)
        const n = (i + 1) % 4
        if (joined && (i === 1 || i === 2)) continue
        k.bar(a[i], b[n], (3.2 - j * 0.08) * size, light)
        k.bar(a[n], b[i], (3.2 - j * 0.08) * size, light)
        k.bar(b[i], b[n], (3.4 - j * 0.08) * size, color)
      }
    })
    const q = (205 - 41) * size
    k.box(x * q, z * q, 92 * size, 92 * size, -4, 9 * size, paint('#cbb692'), true)
    const [_, h, l] = scale[1]
    k.solid(rect(x * (h - l / 2) - l / 2, z * (h - l / 2) - l / 2, l, l), 9 * size, 45 * size)
  }
  // the arches, which carry nothing, but would be missed
  if (size === 1) for (const turn of [0, 90, 180, 270]) for (const [r, thick] of [[0, 5], [13, 3.4]] as const) {
    const arc = Array.from({ length: 21 }, (_, i): V => { const g = Math.PI * (0.06 + (i / 20) * 0.88); const y = 40 + Math.sin(g) * (112 + r); const [a, b] = turned(0, 0, turn, [Math.cos(g) * (108 + r), 205 - (y / 187) * 97]); return [a, y, b] })
    k.wire(arc, thick, light)
  }
  for (const [y, half, deepness, high, hole] of [[187, 118, 12, 17, 44], [377, 70, 8, 13, 22]] as const) {
    const [Y, h, o] = [y * size, half * size, hole * size]
    // a ring to walk on, open in the middle
    for (const [a, b, w, d] of [[0, -(h + o) / 2, h * 2, h - o], [0, (h + o) / 2, h * 2, h - o], [-(h + o) / 2, 0, h - o, o * 2], [(h + o) / 2, 0, h - o, o * 2]]) k.box(a, b, w, d, Y - deepness * size, Y, paint(floor), true)
    for (const s of [-1, 1]) for (const [a, b, w, d] of [[0, s * h, h * 2, 1], [s * h, 0, 1, h * 2]]) {
      k.box(a, b, w, d, Y - deepness * size * 1.4, Y + 4, deep)
      k.solid(rect(a - w / 2, b - d / 2, w, d), Y, Y + 4)
    }
    for (const s of [-1, 1]) k.box(0, s * h * 0.72, h * 0.8, h * 0.3, Y, Y + high * size, paint(cabin), true)
  }
  const top = 905 * size
  k.box(0, 0, 58 * size, 58 * size, top - 6, top, deep, true)
  k.box(0, 0, 44 * size, 44 * size, top, top + 14 * size, paint(cabin), true)
  k.box(0, 0, 52 * size, 52 * size, top + 14 * size, top + 17 * size, deep)
  k.loft([ringOf(8, 15 * size, 15 * size, top + 17 * size), ringOf(8, 13 * size, 13 * size, top + 38 * size), ringOf(8, 4 * size, 4 * size, top + 58 * size)], iron)
  k.bar([0, top + 58 * size, 0], [0, 1083 * size, 0], 4 * size, deep)
}

/** What there is of it by hand, and the model from content/landmarks/ if it has one. */
export async function drawLandmark(id: Mark) {
  const model = await modelOf(id)
  const k = new Kit()
  ALIVE = []
  await DRAW[id](k)
  if (model) for (const { corners, triangles, color, normals, lines } of model.parts) {
    const at = (i: number): V => [corners[i * 3], corners[i * 3 + 1], corners[i * 3 + 2]]
    const faces = Array.from(triangles, at)
    if (lines) for (let i = 0; i < lines.length; i += 2) k.s.line(at(lines[i]), at(lines[i + 1]))
    if (normals) {
      const tone = [paint(color), paint(color), paint(color)]
      for (let i = 0; i < faces.length; i += 3) k.s.painted(faces.slice(i, i + 3), tone, [0, 1, 2].flatMap((j) => { const n = triangles[i + j] * 3; return [normals[n], normals[n + 1], normals[n + 2]] }))
    } else if (model.ink) k.s.add(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(faces.flat(), 3)), paint(color), model.ink)
    else k.s.triangles(faces, paint(color))
  }
  return { mesh: k.s.arrays(), solids: k.blocks, alive: ALIVE }
}
/** A model of ours that somebody brought, in place of one of them or as one more. */
export function drawBrought(parts: Part[]) {
  const s = new Solid()
  s.stand([0, 0])
  for (const { corners, triangles, color, lines } of parts) {
    const at = (i: number): V => [corners[i * 3], corners[i * 3 + 1], corners[i * 3 + 2]]
    s.triangles(Array.from(triangles, at), paint(color))
    if (lines) for (let i = 0; i < lines.length; i += 2) s.line(at(lines[i]), at(lines[i + 1]))
  }
  return { mesh: s.arrays(), solids: wallsOf(parts).map((w): Bare => ({ kind: 'wall', ...w })) }
}
/** The same with fewer corners, for whoever is miles away, if it has that many. */
const PLAIN: Partial<Record<Mark, (k: Kit) => void>> = { peters: (k) => placed(k, 'peters', false), angelo: (k) => placed(k, 'angelo', false), milan: (k) => placed(k, 'milan', false), florence: (k) => placed(k, 'florence', false), launchpad: launchpadFar, rushmore: rushmoreFar, maros: marosFar, pharos: pharosFar, colosseum: (k) => (colosseumFar(k), lidded(k)) }
export function drawPlain(id: Mark) {
  const k = new Kit()
  PLAIN[id]?.(k)
  return PLAIN[id] ? k.s.arrays() : null
}
