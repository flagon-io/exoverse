/**
 * How the nine kept rooms in the Galleria look: a counter, what is on the walls, and what stands about. What stands where is in
 * rules/places/galleria.ts, and whoever works there is put up by stores.ts. In the feet of the room: x along its front, z out of it.
 */
import * as T from 'three'
import { type Kept, ROOM } from '@/rules/places/galleria'
import type { Point } from '@/rules/home/plan'
import { dice } from '@/rules/base/rough'
import type { Kit } from '@/scene/earth/landmarks'
import { Site } from '@/scene/earth/roman/parts'
import { roomPaint } from '@/engine/paint/solid'

const { PI, cos, sin, round, max } = Math
const paint = (v: string) => new T.Color(v)
const [WOOD, DARK, STEEL, PALE, PAPER, LEAF, CLAY, CRUST, GLOW, BOARD] = ['#a56a43', '#3a4152', '#9aa3ab', '#f7ecd6', '#fff6e2', '#4f8a4a', '#c4694a', '#d39a55'].map(paint).concat(roomPaint('#ffe6ad'), paint('#e6cb9e'))
const MANY = ['#c8553d', '#2f7f78', '#e0a83a', '#5a6fb5', '#8a4f7d', '#6f9a4c', '#e8d9b8'].map(paint)
const SCOOPS = ['#f4b8c4', '#fff0cf', '#7a4a35', '#b7dba5', '#f2d064', '#b9a2d8', '#ef8f6b', '#d9efe8'].map(paint)
const PETALS = ['#e2574f', '#f6c945', '#f3a5bd', '#fff6e2', '#8a6fc0', '#ef8a3c'].map(paint)
const FLOOR = ROOM.floor + 0.05

/** Something in the room that has a front of its own. a: along it, b: out of its middle. */
type Put = (a: number, b: number, w: number, d: number, low: number, high: number, color: T.Color) => void
type Spot = (a: number, b: number) => Point

export function fitOut(k: Kit, { id, trade, brand, all }: Kept) {
  const o = new Site(k, [0, 0], 0, true)
  const roll = dice(-id)
  const [band, ink] = [brand.band, brand.ink].map(paint)
  const of = (some: T.Color[]) => some[Math.floor(roll() * some.length)]
  const drum = ([x, z]: Point, r: number, low: number, high: number, color: T.Color, sides = 8, top = r) => k.drum(...o.p(x, z), r, low, high, color, sides, top)
  const line = (...all: [number, number, number][]) => k.s.line(...all.map((p) => o.c(...p)))
  /** Something round, in the middle of the air. */
  const lump = (x: number, y: number, z: number, r: number, color: T.Color, flat = 1, sides = 8) => k.loft([-0.95, -0.5, 0.1, 0.62, 0.96].map((h) => Array.from({ length: sides }, (_, i) => o.c(x + cos((i / sides) * 2 * PI) * r * Math.sqrt(1 - h * h), y + h * r * flat, z + sin((i / sides) * 2 * PI) * r * Math.sqrt(1 - h * h)))), color, false)
  const flower = (x: number, y: number, z: number) => drum([x, z], 0.08, y, y + 0.2, of(PETALS), 5, 0.24 + roll() * 0.08)
  const pot = ([x, z]: Point, r: number, low: number, high: number, tall: number) => {
    drum([x, z], r * 0.75, low, high, of([CLAY, STEEL, PALE]), 8, r)
    drum([x, z], r * 0.7, high, high + tall * 0.6, LEAF, 7, r * 1.15)
    for (let i = 0; i < 4; i++) flower(x + cos(i * 1.571 + low) * r * 0.75, high + tall * (0.5 + 0.35 * roll()), z + sin(i * 1.571 + low) * r * 0.75)
  }
  const lamp = ([x, z]: Point, low: number, tall: number, r: number) => { drum([x, z], r * 0.5, low, low + 0.12, DARK); drum([x, z], 0.05, low, low + tall * 0.7, DARK, 5); drum([x, z], r, low + tall * 0.6, low + tall, GLOW, 10, r * 0.6) }
  const bottle = ([x, z]: Point, low: number) => { const c = of([LEAF, DARK, MANY[0], CRUST]); drum([x, z], 0.16, low, low + 0.75, c, 6); drum([x, z], 0.07, low + 0.75, low + 1.15, c, 4); o.box(x, z, 0.33, 0.2, low + 0.22, low + 0.5, PAPER) }
  const jar = ([x, z]: Point, low: number, color: T.Color) => { drum([x, z], 0.26, low, low + 0.7, color, 7); drum([x, z], 0.2, low + 0.7, low + 0.82, DARK, 7) }
  const loaf = (x: number, z: number, low: number, w: number, d: number) => { o.box(x, z, w, d, low, low + 0.32, CRUST); o.box(x, z, w * 0.82, d * 0.8, low + 0.32, low + 0.44, CRUST) }
  const shoe = (put: Put, a: number, b: number, low: number, c: T.Color) => { put(a, b, 0.42, 0.95, low, low + 0.12, PALE); put(a, b - 0.24, 0.38, 0.45, low + 0.12, low + 0.62, c); put(a, b + 0.2, 0.38, 0.48, low + 0.12, low + 0.34, c) }
  /** What one shelf holds, from the left to the right. */
  const stock = (put: Put, spot: Spot, long: number, low: number, room: number) => {
    const each = { books: 1.5, wine: 0.62, shoes: 1.15, florist: 1.45, furniture: 1.7, coffee: 0.95, trattoria: 0.95, ice: 0.9, bakery: 1.35 }[trade as string] ?? 1
    const n = max(1, Math.floor((long - 0.4) / each))
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n - 0.5) * (long - 0.4)
      if (roll() < 0.09) continue // sold
      const at = spot(a, 0.05)
      if (trade === 'books') {
        // a few of a kind next to each other, and a line between each two
        const [w, h, d] = [(long - 0.4) / n * (0.8 + roll() * 0.16), room * (0.55 + roll() * 0.3), 0.7]
        put(a, 0, w, d, low, low + h, of(MANY))
        for (let j = 1; j < 4; j++) { const [p, q] = spot(a - w / 2 + (w * j) / 4, d / 2 + 0.02); line([p, low, q], [p, low + h, q]) }
      } else if (trade === 'wine') bottle(at, low)
      else if (trade === 'shoes') shoe(put, a, 0.05, low, of(MANY))
      else if (trade === 'florist') pot(at, 0.36, low, low + 0.55, 0.7)
      else if (trade === 'furniture') { if (i % 3 === 2) { put(a, 0, 0.9, 0.3, low, low + 0.95, of(MANY)); const [p, q] = spot(a, 0.17); lump(p, low + 0.52, q, 0.3, PAPER, 1, 8) } else lamp(at, low, room * 0.72, 0.42) }
      else if (trade === 'bakery') loaf(...at, low, 1 - (i % 2) * 0.35, 0.6)
      else if (trade === 'ice') { if (i % 2) jar(at, low, of(SCOOPS)); else k.cone(...o.p(...at), 0.26, low, low + 0.95, CRUST, 8) }
      else if (i % 3 === 1) for (let j = 0; j < 3; j++) drum(at, 0.3, low + j * 0.17, low + j * 0.17 + 0.12, PAPER, 8, 0.36)
      else jar(at, low, of(trade === 'coffee' ? [WOOD, DARK, CRUST] : [CLAY, LEAF, MANY[2], PALE]))
    }
  }

  // the upper part of the walls in the color of the shop, all around, and a mat
  const [W, D, H] = [ROOM.wide / 2 - 0.04, -ROOM.door - ROOM.deep + 0.04, ROOM.high]
  for (const [a, b] of [[[-W, D], [W, D]], [[-W, -ROOM.door - 0.4], [-W, D]], [[W, D], [W, -ROOM.door - 0.4]]] as [Point, Point][]) { o.quad([a[0], H - 2.6, a[1]], [b[0], H - 2.6, b[1]], [b[0], H - 0.6, b[1]], [a[0], H - 0.6, a[1]], band); line([a[0], H - 2.6, a[1]], [b[0], H - 2.6, b[1]]); line([a[0], H - 0.6, a[1]], [b[0], H - 0.6, b[1]]) }
  o.box(0, -4, 6.4, 2.4, FLOOR, FLOOR + 0.06, band)
  o.box(0, -4, 5.6, 1.6, FLOOR + 0.06, FLOOR + 0.08, ink)
  // lamps on cords, and in the shop for lamps as many as there is room for
  const cord = (x: number, z: number, y: number, r: number) => { line([x, H, z], [x, y + 0.7, z]); drum([x, z], r, y, y + 0.75, GLOW, 10, r * 0.35) }
  if (trade === 'furniture') for (let i = 0; i < 9; i++) cord(-6 + ((i * 5) % 9) * 1.5, -6 - i * 1.05, 8.1 + ((i * 7) % 5) * 0.4, 0.45 + ((i * 4) % 3) * 0.2)
  else for (const x of [-4.4, 4.4]) cord(x, -16, 8.2, 0.62)

  for (const f of all) {
    const [y, top] = [FLOOR, ROOM.floor + f.h]
    const solid = (w = f.w, d = f.d, high = top) => k.solid([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => o.p(f.x + a, f.z + b)), 0, high)
    if (f.kind === 'till') {
      o.box(f.x, f.z, f.w, f.d, y, top - 0.2, band)
      o.box(f.x, f.z, f.w + 0.3, f.d + 0.3, top - 0.2, top, WOOD)
      o.box(f.x + f.w * 0.22, f.z - 0.2, 1.3, 0.9, top, top + 0.35, DARK)
      o.box(f.x + f.w * 0.22, f.z + 0.1, 1.2, 0.12, top + 0.3, top + 1.2, STEEL)
      const front = f.z + f.d / 2
      // something pale behind whoever stands there, or a dark face is lost in front of all the goods
      const wall = all.find((e) => e.kind === 'shelf' && !e.face)
      if (wall) { const at = wall.z + wall.d / 2 + 0.09; o.box(f.x, at, 4.4, 0.14, y + 1.7, ROOM.floor + wall.h - 0.1, WOOD); o.box(f.x, at + 0.06, 4, 0.1, y + 1.9, ROOM.floor + wall.h - 0.3, GLOW); drum([f.x, at + 0.5], 0.5, ROOM.floor + wall.h - 0.2, ROOM.floor + wall.h + 0.3, GLOW, 10, 0.2) }
      if (trade === 'ice' || trade === 'bakery') {
        // behind glass in the front of it: every kind there is
        o.box(f.x, front + 0.02, f.w - 0.8, 0.1, y + 0.9, top - 0.5, PALE)
        const n = round((f.w - 1) / 1.1)
        for (let i = 0; i < n; i++) { const x = f.x + ((i + 0.5) / n - 0.5) * (f.w - 1); if (trade === 'ice') { o.box(x, front + 0.22, 0.95, 0.4, y + 1.15, y + 1.75, STEEL); lump(x, y + 1.8, front + 0.22, 0.42, SCOOPS[i % 8], 0.75, 8) } else for (const h of [1.1, 2]) { o.box(x, front + 0.2, 1.1, 0.5, y + h - 0.08, y + h, WOOD); loaf(x, front + 0.2, y + h, 0.6, 0.36) } }
      } else {
        o.box(f.x, front + 0.03, f.w - 0.7, 0.1, y + 0.6, top - 0.6, ink)
        for (let i = 1; i < 4; i++) o.box(f.x + (i / 4 - 0.5) * (f.w - 0.7), front + 0.06, 0.16, 0.1, y + 0.6, top - 0.6, band)
      }
      solid()
    } else if (f.kind === 'table') {
      drum([f.x, f.z], 0.2, y, top, DARK)
      drum([f.x, f.z], 1.5, top - 0.16, top, trade === 'trattoria' ? MANY[0] : PALE, 18)
      drum([f.x + 0.5, f.z + 0.85], 0.16, top, top + 0.36, of(PETALS), 8)
      for (const e of [-1, 1]) { o.box(f.x, f.z + e * 2, 1.4, 1.4, y + 1.35, y + 1.55, band); o.box(f.x, f.z + e * 2.65, 1.4, 0.16, y + 1.55, y + 2.95, band); drum([f.x, f.z + e * 2], 0.12, y, y + 1.35, DARK, 6) }
      solid(2.2, 5.4)
    } else if (f.kind === 'shelf') {
      const g = ((f.face ?? 0) * PI) / 180
      const [long, deep] = f.face ? [f.d, f.w] : [f.w, f.d]
      const spot: Spot = (a, b) => [f.x + a * cos(g) + b * sin(g) * (f.face ? 1 : 0), f.z + (f.face ? a * sin(g) : 0) + b * cos(g)]
      const put: Put = (a, b, w, d, low, high, c) => { const [x, z] = spot(a, b); if (f.face) o.box(x, z, d, w, low, high, c); else o.box(x, z, w, d, low, high, c) }
      put(0, -deep / 2 + 0.06, long, 0.1, y, top, BOARD)
      put(0, 0, long, deep, y, y + 1.7, WOOD)
      for (const e of [-1, 1]) put(e * (long / 2 - 0.08), 0, 0.16, deep, y + 1.7, top, WOOD)
      put(0, 0.05, long + 0.1, deep + 0.1, top, top + 0.25, band)
      const levels = 3
      const each = (f.h - 1.7) / levels
      for (let i = 0; i < levels; i++) { const low = y + 1.7 + i * each; if (i) put(0, 0, long - 0.3, deep - 0.1, low - 0.1, low, WOOD); stock(put, spot, long, low, each - 0.15) }
      solid()
    } else {
      // something to walk around
      if (trade === 'ice') {
        // it leans, as it says over the door
        const lean = (h: number): [number, number, number] => [f.x - 0.3 + h * 0.11, y + h, f.z]
        o.box(f.x - 0.2, f.z, 1.6, 1.6, y, y + 0.35, DARK)
        k.loft([[0.35, 0.12], [3.5, 0.95]].map(([h, r]) => Array.from({ length: 10 }, (_, i) => { const [x, v, z] = lean(h); return o.c(x + cos((i / 10) * 2 * PI) * r, v, z + sin((i / 10) * 2 * PI) * r) })), CRUST)
        for (const [i, h] of [3.9, 5, 6].entries()) lump(...lean(h), 1.05 - i * 0.16, SCOOPS[[0, 3, 1][i]], 0.85, 10)
      } else if (trade === 'florist') {
        for (let a = -f.d / 2 + 0.6; a < f.d / 2; a += 1.4) for (const e of [-1, 1]) pot([f.x + e * f.w * 0.24, f.z + a], 0.46, y + (e * f.x < 0 ? 0 : 0.8), y + (e * f.x < 0 ? 0.9 : 1.7), 1)
        o.box(f.x + Math.sign(f.x) * f.w * 0.24, f.z, f.w * 0.5, f.d, y, y + 0.8, WOOD)
      } else {
        o.box(f.x, f.z, f.w, f.d, top - 0.2, top, WOOD)
        for (const p of [-1, 1]) for (const q of [-1, 1]) o.box(f.x + p * (f.w / 2 - 0.15), f.z + q * (f.d / 2 - 0.15), 0.2, 0.2, y, top - 0.2, DARK)
        if (trade === 'furniture') for (let a = -f.d / 2 + 0.7; a < f.d / 2; a += 1.35) lamp([f.x, f.z + a], top, 1.5 + roll(), 0.5 + roll() * 0.15)
        else if (trade === 'wine') for (let a = -f.d / 2 + 0.35; a < f.d / 2 - 0.1; a += 0.6) for (const e of [-0.5, 0.5]) bottle([f.x + e, f.z + a], top)
        else if (trade === 'shoes') for (let a = -f.d / 2 + 0.6; a < f.d / 2; a += 1.2) shoe((u, v, w, d, low, high, c) => o.box(f.x + u, f.z + a + v, w, d, low, high, c), (roll() - 0.5) * 0.8, 0, top, of(MANY))
        else for (let a = -f.d / 2 + 0.6; a < f.d / 2 - 0.3; a += 1.05) for (const e of [-0.55, 0.55]) { const n = 1 + Math.floor(roll() * 4); for (let j = 0; j < n; j++) o.box(f.x + e, f.z + a, 0.7 + roll() * 0.12, 0.9, top + j * 0.17, top + j * 0.17 + 0.15, of(MANY)) }
      }
      solid()
    }
  }
}
