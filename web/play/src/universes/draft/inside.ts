/**
 * The First Draft: a city on a sheet of paper that somebody meant to finish. The streets around the avenue are all there, down to the cats.
 * Further out are only the outlines, then the blue lines one draws first, and then paper. A pencil as tall as a church is still at it, at
 * the end of the avenue, and never happy with what it did. What lies around on the sheet is real, and in color: it is somebody's desk.
 */
import * as T from 'three'
import { rect, turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { still } from '@/scene/earth/land'
import { bar, ring } from '@/scene/space/surface'
import type { Corner, Solid } from '@/engine/paint/solid'
import { type Maker, pick } from '@/game/places/towns'
import { atDistance, box, crowd, type Draw, drawn, frame, ink, letter, loop, paint, Pile, poly, posed, say, sheet, type Sign, troupe } from '@/scene/kit/kit'
import { large } from '@/scene/kit/large'
import { edges } from './draftedge'

const [PAPER, WASH, TONE, LEAD, COAL] = ['#fbf6e8', '#ebe3d0', '#d3cab6', '#a89f8f', '#6d675f'].map(paint)
const [BLUE, RED] = ['#8fb3df', '#e8928a'].map(paint)
/** What a house is drawn with: pencil, or colors, where somebody has begun with those. */
type Hue = { wall: T.Color; trim: T.Color; glass: T.Color; roof: T.Color; cloth: T.Color; door: T.Color; metal: T.Color }
const PENCIL: Hue = { wall: PAPER, trim: PAPER, glass: LEAD, roof: WASH, cloth: TONE, door: TONE, metal: TONE }
const hue = (wall: string, cloth: string, door: string, roof = '#6b6f86'): Hue => ({ wall: paint(wall), trim: paint('#fff3d8'), glass: paint('#5fb4cf'), roof: paint(roof), cloth: paint(cloth), door: paint(door), metal: paint('#4a5668') })
type Roll = () => number

// ---------- small things a street is made of ----------

/** x: its middle. */
function window_(q: Solid, f: Solid, x: number, y: number, w: number, h: number, hue: Hue, roll: Roll, kind: number) {
  const l = x - w / 2
  sheet(q, l - 0.3, y - 0.1, 0.07, w + 0.6, h + 0.45, hue.trim)
  sheet(q, l, y, 0.12, w, h, hue.glass)
  frame(q, l, y, 0.13, w, h)
  // somebody lives behind most of them
  const blind = roll()
  if (blind < 0.45) { const k = h * (0.2 + blind); sheet(q, l, y + h - k, 0.15, w, k, hue.trim); f.line([l, y + h - k, 0.17], [l + w, y + h - k, 0.17]); f.line([x, y + h - k, 0.17], [x, y + h - k - 0.5, 0.17]) } else if (blind < 0.7) for (const k of [-1, 1]) { const p: Corner[] = [[x + k * w * 0.5, y + h, 0.15], [x + k * w * 0.12, y + h, 0.15], [x + k * w * 0.42, y + h * 0.35, 0.15], [x + k * w * 0.42, y, 0.15], [x + k * w * 0.5, y, 0.15]]; poly(q, p, hue.trim, false); f.line(...p) }
  f.line([l, y + h / 2, 0.18], [l + w, y + h / 2, 0.18])
  f.line([x, y, 0.18], [x, y + h, 0.18])
  for (const k of [0.2, 0.34]) f.line([l + w * k, y + h * 0.12, 0.16], [l + w * (k + 0.16), y + h * 0.4, 0.16])
  box(q, l - 0.5, y - 0.45, 0, w + 1, 0.4, 0.75, hue.trim, false); frame(f, l - 0.5, y - 0.45, 0.77, w + 1, 0.4)
  if (kind === 1) { const p = Array.from({ length: 7 }, (_, i): Corner => [x - Math.cos((i / 6) * Math.PI) * (w / 2 + 0.5), y + h + 0.1 + Math.sin((i / 6) * Math.PI) * w * 0.42, 0.3]); poly(q, p, hue.trim) } else if (kind === 2) poly(q, [[l - 0.7, y + h + 0.3, 0.4], [l + w + 0.7, y + h + 0.3, 0.4], [x, y + h + 1.7, 0.4]], hue.trim)
  else { box(q, l - 0.5, y + h + 0.1, 0, w + 1, 0.7, 0.5, hue.trim, false); frame(f, l - 0.5, y + h + 0.1, 0.52, w + 1, 0.7) }
  const extra = roll()
  if (extra < 0.1) { box(q, l - 0.2, y - 0.1, 0.5, w + 0.4, 0.8, 0.9, hue.door); for (let i = 0; i < 5; i++) q.add(new T.IcosahedronGeometry(0.32, 0).translate(l + 0.2 + (i * w) / 4.6, y + 0.95, 0.95), i % 2 ? hue.cloth : hue.trim, 20) } else if (extra < 0.16) { box(q, x - 1, y, 0.1, 2, 1.4, 1.5, hue.metal); for (let i = 1; i < 5; i++) f.line([x - 0.8, y + i * 0.28, 1.62], [x + 0.8, y + i * 0.28, 1.62]) } else if (extra < 0.19) cat(q, x + 0.3, y - 0.05, 0.42, hue === PENCIL ? COAL : paint('#e08a3a'))
}
/** Sits, and knows something. */
function cat(q: Solid, x: number, y: number, z: number, c: T.Color) {
  q.add(new T.SphereGeometry(0.42, 8, 6).scale(1, 1.25, 0.9).translate(x, y + 0.5, z), c, 60); q.add(new T.SphereGeometry(0.31, 8, 6).translate(x, y + 1.2, z), c, 60)
  for (const k of [-0.18, 0.18]) q.add(new T.ConeGeometry(0.11, 0.26, 3).translate(x + k, y + 1.52, z), c, 30)
  bar(q, [x + 0.3, y + 0.2, z], [x + 0.75, y - 0.5, z + 0.25], 0.12, c)
}
function awning(q: Solid, x: number, w: number, y: number, deep: number, c: T.Color, c2: T.Color) {
  const n = Math.max(3, Math.round(w / 1.7))
  for (let i = 0; i < n; i++) {
    const [a, b] = [x + (i * w) / n, x + ((i + 1) * w) / n]
    const k = i % 2 ? c2 : c
    q.triangles([[a, y, 0.2], [b, y, 0.2], [b, y - 2, deep], [a, y, 0.2], [b, y - 2, deep], [a, y - 2, deep]], k)
    poly(q, [[a, y - 2, deep], [b, y - 2, deep], [b, y - 2.7, deep], [(a + b) / 2, y - 3, deep], [a, y - 2.7, deep]], k)
  }
  q.line([x, y, 0.2], [x, y - 2, deep], [x + w, y - 2, deep], [x + w, y, 0.2], [x, y, 0.2])
  for (const a of [x, x + w]) q.triangles([[a, y, 0.2], [a, y - 2, deep], [a, y - 2, 0.2]], c)
}
/** A shop from one end to the other, with a door somewhere in it. */
function shop(q: Solid, f: Solid, w: number, h: number, hue: Hue, roll: Roll, covered: boolean) {
  const [l, door] = [-w / 2 + 1, (roll() - 0.5) * (w - 12)]
  box(q, -w / 2, 0, 0, w, 1.8, 0.5, hue.door)
  box(q, -w / 2 - 0.2, h - 2.9, 0, w + 0.4, 2.3, 0.8, hue.cloth); box(q, -w / 2 - 0.4, h - 0.6, 0, w + 0.8, 0.6, 1.3, hue.trim)
  sheet(q, l, 1.8, 0.1, w - 2, h - 4.8, hue.glass)
  for (const [a, b] of [[l, door - 2.3], [door + 2.3, l + w - 2]]) {
    if (b - a < 2) continue
    frame(q, a, 1.8, 0.16, b - a, h - 4.8)
    const n = Math.max(1, Math.round((b - a) / 4.5))
    for (let i = 1; i < n; i++) box(q, a + ((b - a) * i) / n - 0.12, 1.8, 0, 0.24, h - 4.8, 0.3, hue.trim)
    f.line([a, h - 4.9, 0.2], [b, h - 4.9, 0.2])
    // whatever they sell. One would have to go in, and there is no inside yet
    for (let x = a + 1; x < b - 0.8; x += 1.4 + roll()) { const k = 0.7 + roll() * 1.9; if (roll() < 0.5) q.add(new T.CylinderGeometry(0.3 + roll() * 0.25, 0.4, k, 7).translate(x, 1.8 + k / 2, 0.42), roll() < 0.5 ? hue.trim : hue.cloth, 40); else box(q, x - 0.5, 1.8, 0.14, 1, k * 0.8, 0.5, roll() < 0.5 ? hue.trim : hue.cloth) }
  }
  box(q, door - 2.2, 0, 0, 0.4, h - 3, 0.7, hue.trim); box(q, door + 1.8, 0, 0, 0.4, h - 3, 0.7, hue.trim)
  sheet(q, door - 1.8, 0.2, 0.2, 3.6, 7.2, hue.door); sheet(q, door - 1.2, 2.4, 0.24, 2.4, 4.2, hue.glass); frame(q, door - 1.8, 0.2, 0.26, 3.6, 7.2); frame(q, door - 1.2, 2.4, 0.28, 2.4, 4.2)
  q.add(new T.SphereGeometry(0.16, 6, 4).translate(door + 1.4, 3.4, 0.4), hue.metal, 90)
  box(q, door - 2.4, 0, 0.5, 4.8, 0.35, 1.4, hue.trim)
  if (covered) awning(q, -w / 2 + 0.6, w - 1.2, h - 2.6, 5, hue.cloth, hue.trim)
}
/** A door one floor up, with steps to sit on. */
function stoop(q: Solid, f: Solid, x: number, hue: Hue) {
  for (let i = 0; i < 6; i++) box(q, x - 2.6, 0, 0, 5.2, 0.7 * (6 - i), 1.4 + i * 1.1, hue.trim)
  for (const k of [-1, 1]) { bar(q, [x + k * 2.7, 7, 1.2], [x + k * 2.7, 3.2, 7.4], 0.24, hue.metal); for (let i = 0; i < 7; i++) f.line([x + k * 2.7, 4.2 - i * 0.62, 1.4 + i], [x + k * 2.7, 7 - i * 0.62, 1.4 + i]); bar(q, [x + k * 2.7, 0, 7.4], [x + k * 2.7, 3.9, 7.4], 0.34, hue.metal); q.add(new T.SphereGeometry(0.32, 7, 5).translate(x + k * 2.7, 4.1, 7.4), hue.metal, 60) }
  box(q, x - 2.6, 4.2, 0, 0.7, 8.6, 0.8, hue.trim); box(q, x + 1.9, 4.2, 0, 0.7, 8.6, 0.8, hue.trim); box(q, x - 3.2, 12.8, 0, 6.4, 1, 1.4, hue.trim)
  sheet(q, x - 1.9, 4.2, 0.2, 3.8, 8.6, hue.door); frame(q, x - 1.9, 4.2, 0.22, 3.8, 6.8); sheet(q, x - 1.5, 11.2, 0.24, 3, 1.2, hue.glass)
  for (const [a, b] of [[4.8, 2.4], [7.8, 2.6]]) for (const k of [-1.5, 0.2]) { frame(f, x + k, a, 0.26, 1.3, b) }
}
/** Iron stairs, and whatever people keep on them although they must not. */
function escape(q: Solid, f: Solid, x: number, w: number, from: number, step: number, many: number, hue: Hue) {
  for (let i = 0; i < many; i++) {
    const y = from + i * step
    box(q, x - w / 2, y - 0.25, 0, w, 0.25, 3.6, hue.metal)
    for (const h of [1.5, 3]) { bar(q, [x - w / 2, y + h, 3.5], [x + w / 2, y + h, 3.5], 0.13, hue.metal); for (const k of [-1, 1]) bar(q, [x + (k * w) / 2, y + h, 0], [x + (k * w) / 2, y + h, 3.5], 0.13, hue.metal) }
    for (let u = 0; u <= w; u += 0.9) f.line([x - w / 2 + u, y, 3.5], [x - w / 2 + u, y + 3, 3.5])
    for (let u = 0.5; u < 3.5; u += 0.6) f.line([x - w / 2, y + 0.02, u], [x + w / 2, y + 0.02, u])
    for (const k of [-1, 1]) q.line([x + (k * w) / 2, y - 0.2, 0], [x + (k * w) / 2, y - 0.2, 3.4], [x + (k * w) / 2, y - 2.2, 0])
    if (i === many - 1) continue
    const k = i % 2 ? 1 : -1
    for (const z of [1.3, 2.9]) bar(q, [x + k * w * 0.42, y, z], [x - k * w * 0.3, y + step, z], 0.2, hue.metal)
    for (let n = 1; n < 11; n++) { const [a, b] = [x + k * w * (0.42 - 0.072 * n), y + (step * n) / 11]; f.line([a, b, 1.3], [a, b, 2.9]) }
  }
  for (const k of [-0.7, 0.7]) bar(q, [x + w * 0.25 + k, from, 3.7], [x + w * 0.25 + k, from - 6, 3.7], 0.15, hue.metal)
  for (let n = 0; n < 7; n++) q.line([x + w * 0.25 - 0.7, from - n * 0.9, 3.7], [x + w * 0.25 + 0.7, from - n * 0.9, 3.7])
}
/** Water, on legs, since the pressure was to be drawn later. */
const tank: Draw = (q, f) => {
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { bar(q, [a * 3.4, 0, b * 3.4], [a * 2.9, 8, b * 2.9], 0.5, TONE); bar(q, [a * 3.3, 1, b * 3.3], [-a * 3, 7, b * 3], 0.16, TONE) }
  q.prism(ring(10, 5), 8, 8.6, WASH); q.add(new T.CylinderGeometry(4.3, 4.6, 9, 14).translate(0, 13, 0), PAPER, 40); q.add(new T.ConeGeometry(5.1, 3.8, 14).translate(0, 19.4, 0), WASH, 40)
  for (const y of [9.6, 11.6, 13.6, 15.6]) { const p = ring(16, 4.62 - (y - 8.5) * 0.034); f.line(...[...p, p[0]].map(([x, z]): Corner => [x, y, z])) }
  for (let i = 0; i < 26; i++) { const [x, z] = turned(0, 0, i * 13.8, [0, 4.5]); f.line([x, 8.6, z], [x * 0.94, 17.4, z * 0.94]) }
  for (const k of [-0.6, 0.6]) bar(q, [k, 0, 5.2], [k, 19, 5], 0.15, TONE)
}
const roofs: Draw[] = [
  tank, tank,
  (q, f) => { box(q, -4, 0, -3, 8, 8, 7, PAPER); q.triangles([[-4.4, 8, -3.4], [4.4, 8, -3.4], [4.4, 9.4, 4.4], [-4.4, 8, -3.4], [4.4, 9.4, 4.4], [-4.4, 9.4, 4.4]], WASH); q.line([-4.4, 8, -3.4], [4.4, 8, -3.4], [4.4, 9.4, 4.4], [-4.4, 9.4, 4.4], [-4.4, 8, -3.4]); sheet(q, -1.6, 0, 4.1, 3.2, 6.6, TONE); frame(q, -1.6, 0, 4.14, 3.2, 6.6); bar(q, [3, 8, -1], [3, 18, -1], 0.2, LEAD); for (let i = 0; i < 4; i++) { bar(q, [3 - 2 + i * 0.3, 14 + i, -1], [5 - i * 0.3, 14 + i, -1], 0.12, LEAD) } f.line([1, 3, 4.2], [1.3, 3, 4.2]) },
  // somebody keeps pigeons
  (q, f) => { box(q, -5, 0, -3, 10, 0.6, 6, TONE); box(q, -5, 0.6, -3, 5, 5.6, 6, PAPER); for (let i = 0; i <= 5; i++) { bar(q, [i, 0.6, 3], [i, 6.2, 3], 0.14, TONE); f.line([i, 0.6, -3], [i, 6.2, -3]) } box(q, -5.3, 6.2, -3.3, 10.6, 0.4, 6.6, WASH); for (let y = 1; y < 6; y += 0.8) f.line([0, y, 3.05], [5, y, 3.05]); for (const x of [-4, -2.6, -1.2]) q.add(new T.SphereGeometry(0.4, 7, 5).scale(1, 0.9, 1.4).translate(x, 7, 1), LEAD, 60) },
  // a garden, a table, and a parasol
  (q, f) => { for (const [x, z] of [[-6, -4], [-6, 1], [5, -4]]) { box(q, x, 0, z, 4, 1.4, 3, TONE); for (let i = 0; i < 5; i++) q.add(new T.IcosahedronGeometry(0.7 + (i % 3) * 0.2, 0).translate(x + 0.6 + (i % 3) * 1.3, 2, z + 0.8 + (i % 2) * 1.4), i % 2 ? WASH : PAPER, 20) } q.add(new T.CylinderGeometry(1.7, 1.7, 0.2, 12).translate(1, 2.6, 2), PAPER, 40); bar(q, [1, 0, 2], [1, 8, 2], 0.2, LEAD); q.add(new T.ConeGeometry(4, 1.8, 8).translate(1, 8, 2), TONE, 30); f.line([0, 0, 5], [2, 0, 5]) },
  (q, f) => { for (const x of [-4, 0, 4]) { q.add(new T.CylinderGeometry(0.7, 0.7, 2.6, 9).translate(x, 1.3, -2), TONE, 40); q.add(new T.ConeGeometry(1.1, 0.8, 9).translate(x, 3.2, -2), WASH, 40) } box(q, -5, 0, 1, 10, 1, 5, WASH); for (let i = 0; i < 4; i++) { const p: Corner[] = [[-4.6 + i * 2.4, 1.05, 1.4], [-2.6 + i * 2.4, 1.05, 1.4], [-2.6 + i * 2.4, 2.4, 5.6], [-4.6 + i * 2.4, 2.4, 5.6]]; poly(q, p, LEAD); f.line(p[0], p[2]) } },
]
const chimney: Draw = (q, f) => { box(q, -1.6, 0, -1, 3.2, 7, 2, PAPER); box(q, -1.9, 7, -1.3, 3.8, 0.6, 2.6, WASH); for (const x of [-0.8, 0.8]) q.add(new T.CylinderGeometry(0.42, 0.5, 1.8, 8).translate(x, 8.4, 0), TONE, 40); for (let y = 1; y < 7; y += 1) f.line([-1.6, y, 1.02], [1.6, y, 1.02]) }
/** A few bricks here and there. Nobody draws them all. */
const bricks = (f: Solid, w: number, h: number, roll: Roll, many: number, z = 0.04) => { for (let i = 0; i < many; i++) { const [x, y] = [(roll() - 0.5) * (w - 7), 2 + roll() * (h - 5)]; for (let r = 0; r < 3; r++) for (let c = 0; c < 1 + Math.floor(roll() * 3); c++) frame(f, x + c * 1.9 + (r % 2) * 0.95, y + r * 0.75, z, 1.9, 0.75) } }
/** Where lines met, the hand went on a bit further. */
const past = (q: Solid, w: number, h: number, d: number, roll: Roll) => { const o = () => 1 + roll() * 3.4; for (const k of [-1, 1]) { q.line([(k * w) / 2, h, 0.1], [(k * w) / 2, h + o(), 0.1]); q.line([(k * w) / 2, h, 0.1], [(k * w) / 2 + k * o(), h, 0.1]); q.line([(k * w) / 2, h, -d], [(k * w) / 2, h, -d - o()]) } }
/** The strokes of a colored pencil, over the wall but not over the windows. It goes a little over the line. */
function strokes(q: Solid, x0: number, x1: number, y0: number, y1: number, c: T.Color, roll: Roll, thin = 0) {
  for (let x = x0 - (y1 - y0) * 0.35; x < x1; x += 1.15) {
    if (roll() < thin * ((x - x0) / (x1 - x0) + 0.4)) continue
    const [a, b] = [y0 - 0.6 + roll() * 1.6, y1 + 0.7 - roll() * 2]
    const at = (y: number): number => x + (y - y0) * 0.35
    const [lo, hi] = [Math.max(a, y0 + (x0 - 0.5 - x) / 0.35), Math.min(b, y0 + (x1 + 0.5 - x) / 0.35)]
    if (hi - lo > 1) q.triangles([[at(lo), lo, 0.045], [at(lo) + 0.95, lo, 0.045], [at(hi) + 0.95, hi, 0.045], [at(lo), lo, 0.045], [at(hi) + 0.95, hi, 0.045], [at(hi), hi, 0.045]], c)
  }
}

type House = { w: number; d: number; floors: number; kind: 'shop' | 'stoop' | 'loft' | 'bay' | 'grand'; seed: number; hue?: Hue; /** Colored in this far, from 0 to 1. */ half?: Hue; name?: string }
const [FIRST, STEP] = [14.5, 11.4]
const topOf = (h: House) => FIRST + (h.floors - 1) * STEP + 1.5
/** One side of a house, w wide, as high as it is. plain: the back of it. */
function side(h: House, w: number, roll: Roll, plain: boolean, main: boolean): Draw {
  const [c, high] = [h.hue ?? PENCIL, topOf(h)]
  return (q, f) => {
    bricks(f, w, high, roll, plain ? 10 : 7)
    const n = Math.max(1, Math.round(w / (h.kind === 'loft' ? 10 : 7.4)))
    const kind = Math.floor(roll() * 3)
    if (h.half && main) strokes(q, -w / 2, w / 2, FIRST, high, h.half.wall, roll, 0.9), strokes(q, -w / 2, 0, 0, FIRST - 3, h.half.cloth, roll, 0.5)
    if (plain) {
      for (let i = 0; i < h.floors; i++) for (let k = 0; k < n; k++) if (roll() < 0.8) window_(q, f, -w / 2 + ((k + 0.5) * w) / n, 4 + i * STEP, 3, 4.6, c, roll, 0)
      bar(q, [w / 2 - 1, 0, 0.4], [w / 2 - 1, high, 0.4], 0.4, c.metal)
      return
    }
    if (h.kind === 'stoop' && main) { const x = -w / 2 + w / n / 2; stoop(q, f, x, c); for (let k = 1; k < n; k++) window_(q, f, -w / 2 + ((k + 0.5) * w) / n, 5.4, 3.6, 6, c, roll, 1); for (let k = 1; k < n; k++) { sheet(q, -w / 2 + ((k + 0.5) * w) / n - 1.5, 0.5, 0.1, 3, 2, c.glass); frame(q, -w / 2 + ((k + 0.5) * w) / n - 1.5, 0.5, 0.12, 3, 2) } } else if (h.kind === 'grand') {
      // pillars, since a bank or something like it was to go here
      for (let k = 0; k <= n; k++) { const x = -w / 2 + 1.6 + (k * (w - 3.2)) / n; q.add(new T.CylinderGeometry(0.95, 1.1, FIRST - 3.4, 10).translate(x, (FIRST - 3.4) / 2 + 1, 1.4), c.trim, 40); box(q, x - 1.5, 0, 0, 3, 1, 2.9, c.trim); box(q, x - 1.4, FIRST - 2.4, 0, 2.8, 0.8, 2.8, c.trim) }
      box(q, -w / 2 - 0.4, FIRST - 1.6, 0, w + 0.8, 2, 3.4, c.trim)
      for (let k = 0; k < n; k++) { const x = -w / 2 + 1.6 + ((k + 0.5) * (w - 3.2)) / n; sheet(q, x - 1.8, k === n >> 1 ? 0.2 : 3, 0.1, 3.6, k === n >> 1 ? 9.4 : 6.6, k === n >> 1 ? c.door : c.glass); frame(q, x - 1.8, k === n >> 1 ? 0.2 : 3, 0.14, 3.6, k === n >> 1 ? 9.4 : 6.6) }
    } else shop(q, f, w, FIRST, c, roll, h.kind !== 'loft' && roll() < 0.75)
    const bay = h.kind === 'bay' ? Math.floor(roll() * Math.max(1, n - 1)) : -1
    for (let k = 0; k < n; k++) {
      const x = -w / 2 + ((k + 0.5) * w) / n
      if (k === bay) {
        // a bay, all the way up
        const b = Math.min(4, w / n / 2 - 0.4)
        const p: Point[] = [[x - b, 0], [x - b * 0.55, 3], [x + b * 0.55, 3], [x + b, 0]]
        q.prism(p, FIRST + 0.4, high - 1.6, c.roof, c.wall)
        poly(q, [[x - b, FIRST + 0.4, 0], [x - b * 0.55, FIRST + 0.4, 3], [x, FIRST - 1.8, 0], [x + b * 0.55, FIRST + 0.4, 3], [x + b, FIRST + 0.4, 0]], c.trim)
        for (let i = 1; i < h.floors; i++) { const y = FIRST + (i - 1) * STEP + 3; q.prism(p.map(([a, z]): Point => [x + (a - x) * 1.07, z * 1.08]), y - 1.2, y - 0.7, c.trim); for (let e = 0; e < 3; e++) { const [a, d] = [p[e], p[e + 1]]; const at = (u: number, y: number): Corner => [a[0] + (d[0] - a[0]) * u, y, a[1] + (d[1] - a[1]) * u + 0.06 + (e === 1 ? 0 : 0.03)]; const g: Corner[] = [at(0.16, y), at(0.84, y), at(0.84, y + 5.6), at(0.16, y + 5.6)]; poly(q, g, c.glass); f.line(at(0.16, y + 2.8), at(0.84, y + 2.8)); f.line(at(0.5, y), at(0.5, y + 5.6)) } }
        continue
      }
      for (let i = 1; i < h.floors; i++) window_(q, f, x, FIRST + (i - 1) * STEP + 2.6, h.kind === 'loft' ? 7 : 3.5, h.kind === 'loft' ? 6.6 : 5.8, c, roll, h.kind === 'loft' ? 0 : i === h.floors - 1 ? kind : kind === 2 && i > 1 ? 0 : kind)
    }
    for (let i = 1; i < h.floors; i += h.kind === 'loft' ? 1 : 3) box(q, -w / 2 - 0.15, FIRST + (i - 1) * STEP, 0, w + 0.3, 0.6, 0.5, c.trim)
    if (main && h.floors > 3 && h.kind !== 'grand' && bay < 0 && roll() < 0.7) escape(q, f, n > 2 ? -w / 2 + ((n >> 1) + 0.5) * (w / n) : 0, Math.min(w * 0.6, 12), FIRST + 1.4, STEP, h.floors - 1, c)
    // the top, with brackets under it
    box(q, -w / 2 - 0.9, high - 1.2, -0.4, w + 1.8, 0.9, 2.5, c.trim); box(q, -w / 2 - 0.5, high - 0.3, -0.4, w + 1, 1.6, 1.5, c.trim)
    for (let x = -w / 2 + 0.7; x < w / 2; x += 2.4) { box(q, x - 0.35, high - 3, 0, 0.7, 1.8, 1.3, c.trim, false); frame(f, x - 0.35, high - 3, 1.32, 0.7, 1.8) }
    f.line([-w / 2, high - 3.2, 0.1], [w / 2, high - 3.2, 0.1])
    if (main && roll() < 0.35) { poly(q, [[-4.5, high + 1.3, 0.6], [4.5, high + 1.3, 0.6], [2.6, high + 4, 0.6], [0, high + 5.2, 0.6], [-2.6, high + 4, 0.6]], c.trim); const p = ring(12, 1.2).map(([a, b]): Corner => [a, high + 2.9 + b, 0.66]); f.line(...p, p[0]) }
  }
}

const LINES = ['He was going to give me arms on Thursday', 'We had a sun. It was in the way of the title', 'I am a side view. Please do not walk around me', 'Somebody drew the moon and then wrote NO next to it', 'They say the artist got a real job', 'Behind that hill there is no hill']
const SHOPS = ['BREAD, ROUGHLY', 'HATS (SIDE VIEW)', 'LOREM & IPSUM', 'SHOP NAME HERE', 'FISH?', 'A. SKETCH, TAILOR', 'BOOKS, OUTLINED', 'CAFE TBD', 'VANISHING POINTS', 'SOME KIND OF BAR', 'HARD & SOFT, PENCILS', 'KEYS, LOCKS, DOORS??', 'PERSPECTIVE REPAIRS', 'NOTHING YET', 'TWO CHAIRS', 'TEA, UNCOLORED', 'RUBBERS & SONS', 'THE CORNER ONE']

/** Paper is never quite dark. */
const PALE = 0.24
export const draft: Maker = function* (s, { sound }) {
  const { roll } = s
  const signs: Sign[] = []
  const memo = (text: string, x: number, y: number, z: number, turn = 0, high = 2, lean = 0, ink = '#3a5fae') => void signs.push({ text, high, ink, hand: true, at: [x, y, z], turn, lean, both: !lean })
  const roofsAt: [x0: number, z0: number, x1: number, z1: number, y: number][] = []
  s.decks.push((x, z) => { for (const [a, b, c, d, y] of roofsAt) if (x > a && x < c && z > b && z < d) return [y]; return [] })
  const solid = (x: number, z: number, w: number, d: number, high: number) => { s.wall(x, z, w, d, high - 0.3); roofsAt.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2, high]) }
  yield

  // ---------- the houses ----------
  let seed = 1
  /** Puts one up with the middle of its front at a spot. turn: where it looks, 0 is to +z. open: which of its sides one gets to see: left, right, back. */
  const house = (pile: Pile, h: House, x: number, z: number, turn: number, open: [boolean, boolean, boolean] = [false, false, true]) => {
    const own = (() => { let n = h.seed * 7919; return () => { n = (n * 48271) % 2147483647; return n / 2147483647 } })()
    own()
    const [high, c] = [topOf(h), h.hue ?? PENCIL]
    const at = (u: number, v: number): Point => [x + Math.cos(turn) * u + Math.sin(turn) * v, z - Math.sin(turn) * u + Math.cos(turn) * v]
    pile.put((q, f) => {
      q.prism(rect(-h.w / 2, -h.d, h.w, h.d), 0, high, c.roof, c.wall)
      for (const k of [-1, 1]) box(q, (k * h.w) / 2 - (k > 0 ? 0.9 : 0), high, -h.d, 0.9, 1.6, h.d, c.trim)
      box(q, -h.w / 2, high, -h.d, h.w, 1.6, 0.9, c.trim)
      past(q, h.w, high + 1.6, h.d, own)
      for (const k of [-1, 1]) { const g = own; for (let i = 0; i < 6; i++) { const [a, y] = [-3 - g() * (h.d - 9), 4 + g() * (high - 8)]; for (let r = 0; r < 3; r++) f.line([(k * h.w) / 2 + k * 0.05, y + r * 0.7, a - (r % 2)], [(k * h.w) / 2 + k * 0.05, y + r * 0.7, a - 3.4 - (r % 2)]) } }
    }, x, 0, z, turn)
    pile.put(side(h, h.w, own, false, true), x, 0, z, turn)
    if (open[0]) pile.put(side(h, h.d, own, false, false), ...((p) => [p[0], 0, p[1]] as const)(at(-h.w / 2, -h.d / 2)), turn - Math.PI / 2)
    if (open[1]) pile.put(side(h, h.d, own, false, false), ...((p) => [p[0], 0, p[1]] as const)(at(h.w / 2, -h.d / 2)), turn + Math.PI / 2)
    if (open[2]) pile.put(side(h, h.w, own, true, false), ...((p) => [p[0], 0, p[1]] as const)(at(0, -h.d)), turn + Math.PI)
    for (const v of h.d > 34 ? [-0.3, -0.72] : [-0.5]) { const p = at((own() - 0.5) * (h.w - 12), h.d * v); pile.put(roofs[Math.floor(own() * roofs.length)], p[0], high, p[1], turn + Math.floor(own() * 4) * (Math.PI / 2)) }
    { const p = at((own() < 0.5 ? -1 : 1) * (h.w / 2 - 2), -h.d * 0.5); pile.put(chimney, p[0], high, p[1], turn) }
    const [a, b] = [at(-h.w / 2, 0), at(h.w / 2, -h.d)]
    solid((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), high)
    if (h.kind !== 'stoop' && h.name !== '') { const p = at(0, h.kind === 'grand' ? 3.45 : 0.86); signs.push({ text: h.name ?? SHOPS[(h.seed * 5) % SHOPS.length], high: 1.7, ink: h.hue ? '#fff3d8' : '#4a4540', hand: !h.hue, at: [p[0], h.kind === 'grand' ? FIRST - 0.6 : FIRST - 1.75, p[1]], turn, most: h.w - 3 }) }
    if (h.kind === 'stoop') { const p = at(-h.w / 2 + h.w / Math.max(1, Math.round(h.w / 7.4)) / 2, 4); s.wall(p[0], p[1], Math.abs(Math.sin(turn)) > 0.5 ? 8 : 6, Math.abs(Math.sin(turn)) > 0.5 ? 6 : 8, 4.4) }
    return high
  }
  const KINDS: House['kind'][] = ['shop', 'bay', 'stoop', 'loft', 'shop', 'grand', 'bay', 'stoop']
  type Lot = Partial<House> & { w: number; /** Nothing here, or not yet. */ gap?: boolean }
  /** One next to the other. from: where the first begins, going along dir. */
  const row = (pile: Pile, [x, z]: Point, [dx, dz]: Point, turn: number, d: number, lots: Lot[], ends = [true, true], back = true) => {
    let u = 0
    lots.forEach((l, i) => {
      const n = seed++
      const [cx, cz] = [x + dx * (u + l.w / 2), z + dz * (u + l.w / 2)]
      // which way is right of somebody who stands in front of it
      const along = dx * Math.cos(turn) - dz * Math.sin(turn) > 0
      if (!l.gap) house(pile, { d, floors: 3 + ((n * 7) % 4), kind: KINDS[(n * 3) % KINDS.length], seed: n, ...l }, cx, cz, turn, [along ? ends[0] && i === 0 : ends[1] && i === lots.length - 1, along ? ends[1] && i === lots.length - 1 : ends[0] && i === 0, back])
      u += l.w
    })
  }
  const [WEST, EAST, SOUTH, NORTH] = [-Math.PI / 2, Math.PI / 2, 0, Math.PI]
  const [EDGE, FAR] = [31, 163]
  const piles = Array.from({ length: 8 }, () => new Pile())
  yield
  // the avenue, on the left: this is where somebody has begun with the colors
  row(piles[0], [-EDGE, -2], [0, -1], EAST, 50, [{ w: 30, floors: 5, kind: 'shop', name: 'CAFE TBD' }, { w: 26, floors: 4, kind: 'stoop', half: hue('#e9a98f', '#7fb3a3', '#c9622e') }, { w: 30, floors: 6, kind: 'bay', hue: hue('#e2725b', '#2f8f8c', '#8a3c2e'), name: 'HARD & SOFT, PENCILS' }, { w: 24, floors: 4, kind: 'shop', hue: hue('#f2c14e', '#d5402f', '#2f5f8f', '#8a5a3a'), name: 'THE YELLOW ONE' }, { w: 38, floors: 5, kind: 'loft', half: hue('#8fb7d9', '#e9a03a', '#c9622e'), name: 'LOREM & IPSUM' }])
  // and on the right, where somebody has begun with the eraser
  row(piles[1], [EDGE, -2], [0, -1], WEST, 50, [{ w: 34, floors: 6, kind: 'loft', name: 'PERSPECTIVE REPAIRS' }, { w: 24, floors: 4, kind: 'bay', name: 'BREAD, ROUGHLY' }, { w: 40, gap: true }, { w: 24, floors: 5, kind: 'stoop' }, { w: 26, floors: 7, kind: 'grand', name: 'BANK (OF WHAT?)' }])
  row(piles[2], [-FAR, -2], [0, -1], WEST, 46, [{ w: 32 }, { w: 28 }, { w: 34 }, { w: 26 }, { w: 28 }])
  row(piles[3], [FAR, -2], [0, -1], EAST, 46, [{ w: 26 }, { w: 34 }, { w: 30 }, { w: 24 }, { w: 34 }])
  yield
  // past the railway: small ones with a front on either side, and the square behind them
  for (const k of [-1, 1]) { row(piles[k < 0 ? 4 : 5], [k * EDGE, -200], [k, 0], SOUTH, 34, [{ w: 30, floors: 3, kind: 'shop' }, { w: 34, floors: 4, kind: 'shop' }], [k < 0, k > 0].map((v) => k < 0 ? !v : v), false); row(piles[k < 0 ? 4 : 5], [k * EDGE, -234.2], [k, 0], NORTH, 1, [{ w: 30, floors: 3, kind: 'bay' }, { w: 34, floors: 4, kind: 'shop' }], [false, false], false) }
  // around the square
  row(piles[4], [-128, -200], [0, -1], EAST, 46, [{ w: 30, floors: 5 }, { w: 36, floors: 6, kind: 'bay' }, { w: 32, floors: 5, kind: 'loft' }, { w: 40, floors: 7, kind: 'grand', name: 'MUSEUM OF ROUND THINGS' }, { w: 32, floors: 5, kind: 'shop' }, { w: 34, floors: 6 }])
  row(piles[5], [128, -200], [0, -1], WEST, 46, [{ w: 34, floors: 6 }, { w: 30, floors: 5, kind: 'stoop' }, { w: 40, floors: 6, kind: 'grand', name: 'TOWN HALL (TOWN PENDING)' }, { w: 34, floors: 7, kind: 'loft' }, { w: 32, floors: 5, kind: 'bay' }, { w: 34, floors: 5 }])
  row(piles[6], [-EDGE, -404], [-1, 0], SOUTH, 44, [{ w: 34, floors: 8, kind: 'loft' }, { w: 30, floors: 6, kind: 'bay' }, { w: 34, floors: 7 }])
  row(piles[7], [EDGE, -404], [1, 0], SOUTH, 44, [{ w: 32, floors: 7, kind: 'bay' }, { w: 34, floors: 8 }, { w: 32, floors: 6, kind: 'loft' }])
  piles.forEach((p) => p.build(s.root, { near: [70, 240], far: [500, 2200], pale: PALE }))
  yield

  // ---------- where only the outlines stand, and then not even those ----------
  const sketch = new Pile()
  const wash = [PAPER, WASH, PAPER]
  /** Lines that were only meant to help. They have a width, and grow with the distance, so that they stay lines. */
  const guides: { a: Corner; b: Corner; w: number; c: T.Color }[] = []
  const guide = (a: Corner, b: Corner, w = 0.16, c = BLUE) => void guides.push({ a, b, w, c })
  const wire = (x: number, z: number, w: number, d: number, h: number, over = 6) => {
    const [a, b, c, e] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2]
    for (const y of [0.1, h]) { for (const k of [c, e]) guide([a - over, y, k], [b + over, y, k]); for (const k of [a, b]) guide([k, y, c - over], [k, y, e + over]) }
    for (const i of [a, b]) for (const k of [c, e]) guide([i, 0, k], [i, h + over, k])
  }
  /** A block with a few lines on it, and none of them sure. */
  const rough = (x: number, z: number, w: number, d: number, h: number) => {
    sketch.put((q, f) => {
      q.prism(rect(-w / 2, -d / 2, w, d), 0, h, wash[1], wash[Math.floor(roll() * 3)])
      for (const k of [-1, 1]) past(q, w, h, d, roll), q.line([(k * w) / 2, h, d / 2], [(k * w) / 2 + k * 3, h + 0.2, d / 2])
      const n = Math.round(w / 9)
      for (let i = 0; i < n; i++) for (let y = 16; y < h - 8; y += 12) if (roll() < 0.55 - y / 400) { frame(q, -w / 2 + ((i + 0.5) * w) / n - 1.8, y, d / 2 + 0.05, 3.6, 6); if (roll() < 0.4) f.line([-w / 2 + ((i + 0.5) * w) / n - 1.8, y, d / 2 + 0.06], [-w / 2 + ((i + 0.5) * w) / n + 1.8, y + 6, d / 2 + 0.06]) }
      for (const k of [-1, 1]) for (let i = 0; i < Math.round(d / 9); i++) for (let y = 16; y < h - 8; y += 12) if (roll() < 0.4) { const [a, b] = [-d / 2 + 3 + i * 9, (k * w) / 2 + k * 0.05]; q.line([b, y, a], [b, y, a + 3.6], [b, y + 6, a + 3.6], [b, y + 6, a], [b, y, a]) }
      // the shade, in long strokes, all in the same direction
      for (let u = -d / 2; u < d / 2; u += 4.2) if (roll() < 0.85) { const y = h * (0.35 + roll() * 0.6); f.line([-w / 2 - 0.06, 0, u], [-w / 2 - 0.06, y, Math.min(d / 2, u + y * 0.18)]) }
    }, x, 0, z)
    solid(x, z, w, d, h)
  }
  for (const k of [-1, 1]) {
    for (let i = 0; i < 5; i++) { const z = -26 - i * 32 - (i > 3 ? 60 : 0); rough(k * (250 + (i % 2) * 6), z, 56, 26 + (i % 3) * 3, 44 + ((i * 17 + (k > 0 ? 9 : 0)) % 40)) }
    for (let i = 0; i < 4; i++) rough(k * 250, -262 - i * 44, 60, 34, 52 + ((i * 23 + (k > 0 ? 13 : 0)) % 46))
    for (let i = 0; i < 4; i++) { rough(k * 56, -474 - i * 42, 50, 34, 78 + ((i * 31) % 40)); if (i < 3) rough(k * 118, -480 - i * 46, 48, 38, 60 + ((i * 19) % 40)) }
    for (let i = 0; i < 6; i++) wire(k * (322 + (i % 2) * 20), -40 - i * 74, 48, 52, 40 + ((i * 29) % 50))
    for (let i = 0; i < 5; i++) wire(k * (56 + (i > 2 ? 14 : 0)), -648 - i * 58, 50, 40, 66 + ((i * 37) % 60), 10)
    for (let i = 0; i < 3; i++) wire(k * 176, -470 - i * 66, 44, 44, 40 + i * 16)
  }
  yield
  sketch.build(s.root, { near: [140, 480], far: [500, 2600], strength: 0.7, pale: PALE })
  // everything along the avenue runs to one point, and one can see how that was done
  for (const k of [-1, 1]) for (const [x, y, from, w] of [[EDGE, FIRST - 0.6, 60, 0.14], [EDGE, 60, 90, 0.2], [EDGE, 0.3, 40, 0.14], [EDGE - 14, 0.12, 40, 0.14], [EDGE, 108, 120, 0.3], [88, 150, 60, 0.3]] as const) guide([k * x, y, from], [k * x, y, -2600], w)
  guide([0, 0.1, 38], [0, 0.1, -2600], 0.14, RED); guide([-900, 0.4, -2300], [900, 0.4, -2300], 0.1)
  for (const k of [-3, -2, -1, 1, 2, 3]) guide([k * 60, 0.12, -640], [k * 60 * 5, 0.12, -2300], 0.2)
  for (let r = 0; r < 3; r++) for (let i = 0; i < 48; i++) { const p = [i, i + 1].map((n): Corner => { const [a, b] = turned(0, -300, n * 7.5, [0, 62 + r * 14]); return [a, 0.13, b] }); if (i % 6) guide(p[0], p[1], 0.12) }
  /** Two flat strips for every line, across each other. They leave no depth, or the pen would go around them. */
  const thin = new T.BufferGeometry()
  {
    const [p, c]: [number[], number[]] = [[], []]
    const [u, v, t] = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
    for (const g of guides) {
      t.set(...g.b).sub(u.set(...g.a)).normalize()
      const wide = ([x, , z]: Corner) => g.w + Math.max(0, Math.hypot(x, z + 60) - 160) * 0.0007
      // long ones in pieces, since they get wider on the way
      const long = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1], g.b[2] - g.a[2])
      const n = Math.max(1, Math.ceil(long / 150))
      for (let i = 0; i < n; i++) {
        const [a, b] = [i / n, (i + 1) / n].map((k): Corner => [g.a[0] + (g.b[0] - g.a[0]) * k, g.a[1] + (g.b[1] - g.a[1]) * k, g.a[2] + (g.b[2] - g.a[2]) * k])
        for (const up of [new T.Vector3(0, 1, 0), new T.Vector3(1, 0, 0), new T.Vector3(0, 0, 1)]) {
          v.crossVectors(t, up)
          if (v.length() < 0.5 || (g.a[1] < 0.6 && g.b[1] < 0.6 && up.y === 0)) continue
          v.normalize()
          const [r0, r1] = [wide(a), wide(b)]
          const at = (q: Corner, r: number) => [q[0] + v.x * r, q[1] + v.y * r, q[2] + v.z * r]
          const [a0, a1, b0, b1] = [at(a, r0), at(a, -r0), at(b, r1), at(b, -r1)]
          p.push(...a0, ...a1, ...b1, ...a0, ...b1, ...b0)
          for (let k = 0; k < 6; k++) c.push(g.c.r, g.c.g, g.c.b)
        }
      }
    }
    thin.setAttribute('position', new T.Float32BufferAttribute(p, 3)).setAttribute('color', new T.Float32BufferAttribute(c, 3))
    s.root.add(new T.Mesh(thin, still(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, depthWrite: false }))))
  }
  yield
  // a skyline, all around but where the desk is: flat, and a little less of it with every row
  for (const [i, [far, tall, tint]] of ([[880, 150, '#e6decb'], [1250, 230, '#ece5d3'], [1750, 330, '#f1ebdb']] as [number, number, string][]).entries()) {
    const sky = new Pile()
    sky.put((q) => {
      for (let a = -2.15 + i * 0.05; a < 2.15;) {
        const w = (26 + roll() * 44) * (1 + i * 0.6)
        const h = tall * (0.3 + roll() ** 1.8 * 0.9) * (1 - 0.45 * Math.min(1, Math.abs(a) / 2.2))
        const [x, z] = [Math.sin(a) * far, -90 - Math.cos(a) * far]
        const at = (u: number, y: number): Corner => [x + Math.cos(a) * u, y, z + Math.sin(a) * u]
        const top: [number, number][] = [[[-w / 2, h], [w / 2, h]], [[-w / 2, h * 0.8], [-w / 4, h * 0.8], [-w / 4, h], [w / 4, h], [w / 4, h * 0.8], [w / 2, h * 0.8]], [[-w / 2, h * 0.86], [0, h * 1.1], [w / 2, h * 0.86]], [[-w / 2, h * 0.9], [-w * 0.1, h * 0.9], [0, h * 1.35], [w * 0.1, h * 0.9], [w / 2, h * 0.9]]][Math.floor(roll() * 4)] as [number, number][]
        const p = [at(-w / 2, -30), ...top.map(([u, y]) => at(u, y)), at(w / 2, -30)]
        for (let k = 1; k < p.length - 1; k++) q.triangles([at(0, -30), p[k], p[k + 1]], paint(tint)); q.triangles([at(0, -30), p[0], p[1]], paint(tint))
        // the last ones have a line on one side only
        if (i < 2 || roll() < 0.6) q.line(...p); else q.line(...p.slice(0, 3))
        if (i === 0) for (let y = 24; y < h * 0.8; y += 20) if (roll() < 0.4) q.line(at(-w * 0.3, y), at(w * (roll() - 0.2) * 0.4, y))
        a += (w * (0.8 + roll() * 0.5)) / far
      }
    })
    sky.build(s.root, { lit: true, strength: [0.55, 0.36, 0.22][i], far: [3000, 9000] })
  }
  yield

  // ---------- streets ----------
  const street = new Pile()
  const walk = (x: number, z: number, w: number, d: number) => { street.put((q, f) => { q.prism(rect(-w / 2, -d / 2, w, d), 0, 0.42, PAPER, WASH); for (let u = -w / 2 + 6; u < w / 2; u += 6) if (w < 40 || roll() < 0.5) f.line([u, 0.44, -d / 2], [u, 0.44, d / 2]); for (let v = -d / 2 + 6; v < d / 2; v += 6) f.line([-w / 2, 0.44, v], [w / 2, 0.44, v]) }, x, 0, z); s.floors.push({ x, z, w, d, turn: 0, y: 0.42 }) }
  for (const k of [-1, 1]) {
    walk(k * 97, -76, 160, 160); walk(k * 24, 26, 14, 30)
    walk(k * 63, -215, 92, 42); walk(k * 160, -302, 80, 216); walk(k * 82, -428, 130, 60)
  }
  yield
  // a sheet of its own, which is lighter in the shade than the ground is
  street.put((q) => { q.flat(rect(-360, -1000, 720, 1038), () => 0.02, PAPER); q.flat(rect(-1000, 38, 2000, 260), () => 0.02, PAPER) })
  street.put((q, f) => {
    for (let z = 6; z > -400; z -= 13) if (!(z < -140 && z > -206) && z > -232) q.flat(rect(-0.35, z - 6, 0.7, 6), () => 0.05, TONE)
    // crossings, drawn by somebody who likes to fill things in
    for (const z of [-10, -152, -200]) for (let x = -15; x < 15; x += 3.4) { q.flat(rect(x, z - 5, 1.9, 9), () => 0.05, TONE); q.line(...[...rect(x, z - 5, 1.9, 9), [x, z - 5] as Point].map(([a, b]): Corner => [a, 0.07, b])) }
    for (const [x, z] of [[-6, -34], [7, -88], [-5, -122], [30, -164], [-60, -176], [40, -320]]) { const p = ring(14, 1.6); q.flat(p.map(([a, b]): Point => [a + x, b + z]), () => 0.05, WASH); q.line(...[...p, p[0]].map(([a, b]): Corner => [a + x, 0.07, b + z])); for (const r of [-0.8, 0, 0.8]) f.line([x - 1.1, 0.07, z + r], [x + 1.1, 0.07, z + r]) }
    // the shade of the railway, hatched
    for (let x = -300; x < 300; x += 3.2) f.line([x, 0.07, -179], [x + 6, 0.07, -165])
    // cobbles around the square, in arcs
    for (let r = 46; r < 104; r += 8) f.line(...Array.from({ length: 73 }, (_, i): Corner => { const [x, z] = turned(0, -312, i * 5, [0, r + Math.sin(i * 2.3) * 0.25]); return [x, 0.07, z] }))
    for (let i = 0; i < 40; i++) for (let r = 46; r < 100; r += 8) if ((i + (r - 46) / 8) % 2 < 1) { const [a, b] = [r, r + 8].map((l): Corner => { const [x, z] = turned(0, -312, i * 9, [0, l]); return [x, 0.07, z] }); f.line(a, b) }
  })
  yield
  // the railway over the street, and the station one can climb up to
  const [RAIL, HIGH] = [-172, 22]
  street.put((q, f) => {
    box(q, -420, HIGH, RAIL - 7, 840, 2.6, 1.2, WASH); box(q, -420, HIGH, RAIL + 5.8, 840, 2.6, 1.2, WASH); box(q, -420, HIGH + 1.6, RAIL - 6, 840, 0.6, 12, WASH)
    for (const k of [-6.6, 6.6]) for (const h of [4.4, 6]) if (k > 0 || h > 5) box(q, -420, HIGH + h, RAIL + k - 0.1, 840, 0.2, 0.2, TONE)
    for (let x = -420; x < 420; x += 7) for (const k of [-6.6, 6.6]) bar(q, [x, HIGH + 2.6, RAIL + k], [x, HIGH + 6.1, RAIL + k], 0.22, TONE)
    for (const k of [-3.6, -1.2, 1.2, 3.6]) box(q, -420, HIGH + 2.4, RAIL + k - 0.15, 840, 0.4, 0.3, LEAD)
    for (let x = -420; x < 420; x += 3) q.line([x, HIGH + 2.3, RAIL - 5], [x, HIGH + 2.3, RAIL + 5])
    for (let x = -406; x <= 406; x += 28) {
      const u = Math.abs(x) < 20 ? (x < 0 ? -20 : 20) : x
      for (const k of [-6.4, 6.4]) { box(q, u - 0.9, 0, RAIL + k - 0.9, 1.8, HIGH, 1.8, PAPER); box(q, u - 1.6, 0, RAIL + k - 1.6, 3.2, 1.6, 3.2, WASH); for (const e of [-1, 1]) { const p = Array.from({ length: 6 }, (_, i): Corner => [u + e * (0.9 + 6 * Math.sin((i / 5) * (Math.PI / 2))), HIGH - 7 * Math.cos((i / 5) * (Math.PI / 2)), RAIL + k]); for (let i = 1; i < 6; i++) bar(q, p[i - 1], p[i], 0.6, WASH) } for (let y = 2; y < HIGH; y += 1.2) f.line([u - 0.9, y, RAIL + k + 0.92], [u + 0.9, y + 1.2, RAIL + k + 0.92]) }
      box(q, u - 0.6, HIGH - 1.8, RAIL - 6.4, 1.2, 1.8, 12.8, WASH)
    }
    // the platform, its roof, and the stairs
    const y = HIGH + 3.5
    box(q, 36, y - 0.8, RAIL - 21, 74, 0.8, 13.6, PAPER); for (let x = 42; x < 110; x += 14) { box(q, x - 0.5, 0, RAIL - 20, 1, y - 0.8, 1, PAPER); box(q, x - 0.3, y, RAIL - 15, 0.6, 11, 0.6, TONE); for (const k of [-1, 1]) bar(q, [x, y + 8, RAIL - 14.7], [x, y + 11, RAIL - 14.7 + k * 6], 0.36, TONE) }
    for (const k of [-1, 1]) { const p: Corner[] = [[33, y + 12.6, RAIL - 14.7], [108, y + 12.6, RAIL - 14.7], [108, y + 10.8, RAIL - 14.7 + k * 8.4], [33, y + 10.8, RAIL - 14.7 + k * 8.4]]; poly(q, p, WASH); for (let x = 34; x < 108; x += 1.6) f.line([x, y + 12.65, RAIL - 14.7], [x, y + 10.85, RAIL - 14.7 + k * 8.4]); for (let x = 33; x < 108; x += 1.5) poly(q, [[x, y + 10.8, RAIL - 14.7 + k * 8.4], [x + 1.5, y + 10.8, RAIL - 14.7 + k * 8.4], [x + 0.75, y + 9.8, RAIL - 14.7 + k * 8.4]], PAPER) }
    for (const x of [52, 80]) { box(q, x, y, RAIL - 19.4, 9, 1.5, 1.8, TONE); box(q, x, y + 1.5, RAIL - 19.8, 9, 2, 0.4, PAPER) }
    for (const h of [1.8, 3.4]) { box(q, 36, y + h, RAIL - 21, 74, 0.2, 0.2, TONE); box(q, 36, y + h, RAIL - 21, 0.2, 0.2, 13.6, TONE); box(q, 36, y + h, RAIL - 7.6, 74, 0.2, 0.2, TONE) }
    for (let x = 36; x < 110; x += 1.6) f.line([x, y, RAIL - 20.9], [x, y + 3.4, RAIL - 20.9]), f.line([x, y, RAIL - 7.5], [x, y + 3.4, RAIL - 7.5])
    for (let i = 0; i < 36; i++) box(q, 110 + i * 1.17, 0, RAIL - 21, 1.17, y * (1 - (i + 0.5) / 36), 7, PAPER)
    for (const z of [RAIL - 21, RAIL - 14]) { bar(q, [110, y + 3.4, z], [152, 3.4, z], 0.3, TONE); for (let i = 0; i <= 10; i++) bar(q, [110 + i * 4.2, y * (1 - i / 10), z], [110 + i * 4.2, y * (1 - i / 10) + 3.4, z], 0.18, TONE) }
  })
  {
    const y = HIGH + 3.5
    s.decks.push((x, z) => (x > 36 && x < 110.4 && z > RAIL - 21 && z < RAIL - 7.4 ? [y] : z > RAIL - 7.4 && z < RAIL + 7 && Math.abs(x) < 420 ? [HIGH + 2.4] : []))
    s.floors.push({ x: 131, z: RAIL - 17.5, w: 7, d: 42, turn: 90, y: y / 2, slope: y / 42 })
    for (const z of [RAIL - 21.2, RAIL - 13.8]) s.wall(131, z, 42, 0.4, y + 3)
    s.wall(109.6, RAIL - 17.5, 0.8, 7, y - 3)
    s.walls.push({ x: 73, z: RAIL - 21, w: 74, d: 0.6, turn: 0, high: y + 3.4, low: y }, { x: 73, z: RAIL - 7.5, w: 74, d: 0.6, turn: 0, high: y + 3.4, low: y }, { x: 36, z: RAIL - 14, w: 0.6, d: 14, turn: 0, high: y + 3.4, low: y }, { x: 110, z: RAIL - 10.7, w: 0.6, d: 6.6, turn: 0, high: y + 3.4, low: y })
    for (let x = -406; x <= 406; x += 28) { const u = Math.abs(x) < 20 ? (x < 0 ? -20 : 20) : x; for (const k of [-6.4, 6.4]) s.wall(u, RAIL + k, 2.4, 2.4, HIGH) }
    for (let x = 42; x < 110; x += 14) s.wall(x, RAIL - 19.5, 1.2, 1.2, y - 2)
    signs.push({ text: 'STATION (WORKING TITLE)', high: 2.6, ink: '#4a4540', under: '#fbf6e8', at: [72, y + 8, RAIL - 6.2], both: true }, { text: 'UP', high: 2, ink: '#4a4540', under: '#fbf6e8', at: [153, 9, RAIL - 17.5], turn: Math.PI / 2, both: true })
    memo('trains go here, I think', 72, y + 15.4, RAIL - 6, 0, 2.4)
    s.act(66, RAIL - 17, 6, 'E: read the timetable', () => { sound.click(); say(pick(['NEXT TRAIN: YES. Under it somebody has written: “when?”', 'It has four columns. The last one is only a doodle of a horse', 'Every train goes to “the edge”. None of them has come back with a word about it'])) }, y)
  }
  yield
  // lamps, trees, boxes for letters, and whatever else stands in the way
  const lamp: Draw = (q, f) => { q.add(new T.CylinderGeometry(0.7, 0.9, 1.4, 8).translate(0, 0.7, 0), WASH, 30); bar(q, [0, 1, 0], [0, 13, 0], 0.42, TONE); for (const y of [4, 11]) q.add(new T.CylinderGeometry(0.4, 0.4, 0.4, 8).translate(0, y, 0), PAPER, 30); bar(q, [-1.4, 11.6, 0], [1.4, 11.6, 0], 0.18, TONE); q.add(new T.CylinderGeometry(1.05, 0.7, 2.2, 6).translate(0, 14.2, 0), PAPER, 20); q.add(new T.ConeGeometry(1.4, 1.2, 6).translate(0, 15.9, 0), WASH, 20); f.line([0, 13.2, 0.8], [0, 15.2, 1]) }
  const tree = (h: number, leaf = PAPER, bark = WASH): Draw => (q, f) => {
    q.add(new T.CylinderGeometry(0.42, 0.75, h, 7).translate(0, h / 2, 0), bark, 50); for (const [a, b] of [[2, 1], [-1.8, -1.4]]) bar(q, [0, h * 0.62, 0], [a, h + 0.6, b], 0.4, bark)
    ;[[0, 3.6, 0, 4.4], [2.9, 1, 1.4, 3], [-2.8, 1.4, -1, 3.2], [0.6, 1.4, -2.8, 2.9]].forEach(([x, y, z, r]) => q.add(new T.IcosahedronGeometry(r, 1).translate(x, h + y, z), leaf, 24))
    // leaves are a scribble that goes round and round
    for (let n = 0; n < 5; n++) { const [a, y] = [n * 1.3, h + 1 + n]; f.line(...Array.from({ length: 13 }, (_, i): Corner => [Math.cos(a) * 4.5 + Math.cos(i * 1.7) * 0.9 + i * 0.1, y + Math.sin(i * 1.7) * 0.9, Math.sin(a) * 4.5])) }
    const p = ring(10, 2.2); q.line(...[...p, p[0]].map(([x, z]): Corner => [x, 0.06, z]))
  }
  const bench: Draw = (q) => { for (const y of [1.6, 2.6, 3.2]) box(q, -3.2, y, y > 2 ? -0.9 : -0.8, 6.4, y > 2 ? 0.4 : 0.25, y > 2 ? 0.2 : 1.7, y > 2 ? PAPER : WASH); for (const x of [-2.6, 2.6]) { box(q, x - 0.15, 0, -0.8, 0.3, 1.6, 1.6, TONE); box(q, x - 0.15, 1.6, -0.95, 0.3, 2.2, 0.2, TONE) } }
  const post: Draw = (q) => { box(q, -1, 0.8, -0.9, 2, 3, 1.8, WASH); q.add(new T.CylinderGeometry(0.9, 0.9, 2, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, 3.8, 0), WASH, 40); for (const [a, b] of [[-0.8, -0.7], [0.8, -0.7], [0.8, 0.7], [-0.8, 0.7]]) box(q, a - 0.12, 0, b - 0.12, 0.24, 0.8, 0.24, TONE); box(q, -0.7, 3.4, 0.86, 1.4, 0.24, 0.1, COAL) }
  const hydrant: Draw = (q) => { q.add(new T.CylinderGeometry(0.45, 0.5, 2, 9).translate(0, 1, 0), WASH, 40); q.add(new T.SphereGeometry(0.46, 9, 5, 0, 7, 0, 1.6).translate(0, 2, 0), TONE, 60); q.add(new T.CylinderGeometry(0.24, 0.24, 1.5, 8).rotateZ(Math.PI / 2).translate(0, 1.4, 0), TONE, 40) }
  const table: Draw = (q) => { q.add(new T.CylinderGeometry(1.5, 1.5, 0.16, 14).translate(0, 2.6, 0), PAPER, 40); bar(q, [0, 0, 0], [0, 2.6, 0], 0.24, TONE); q.add(new T.CylinderGeometry(0.26, 0.2, 0.4, 8).translate(0.4, 2.9, 0.2), TONE, 40); for (const a of [0.4, 2.4, 4.4]) { const [x, z] = [Math.cos(a) * 2.7, Math.sin(a) * 2.7]; box(q, x - 0.7, 1.5, z - 0.7, 1.4, 0.2, 1.4, WASH); for (const [i, j] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) bar(q, [x + i * 0.6, 0, z + j * 0.6], [x + i * 0.6, 1.5, z + j * 0.6], 0.14, TONE); bar(q, [x + Math.cos(a) * 0.7 - Math.sin(a) * 0.7, 3.4, z + Math.sin(a) * 0.7 + Math.cos(a) * 0.7], [x + Math.cos(a) * 0.7 + Math.sin(a) * 0.7, 3.4, z + Math.sin(a) * 0.7 - Math.cos(a) * 0.7], 0.3, WASH); for (const e of [-1, 1]) bar(q, [x + Math.cos(a) * 0.7 + e * Math.sin(a) * 0.7, 1.6, z + Math.sin(a) * 0.7 - e * Math.cos(a) * 0.7], [x + Math.cos(a) * 0.7 + e * Math.sin(a) * 0.7, 3.4, z + Math.sin(a) * 0.7 - e * Math.cos(a) * 0.7], 0.14, TONE) } }
  const car = (c: T.Color, c2: T.Color, glass: T.Color): Draw => (q, f) => {
    const outline = (p: Point[]) => new T.Shape(p.map(([x, y]) => new T.Vector2(x, y)))
    q.add(new T.ExtrudeGeometry(outline([[-7.4, 1.5], [7.4, 1.5], [7.6, 2.8], [6.8, 3.6], [2.8, 3.9], [-6.6, 3.9], [-7.5, 3]]), { depth: 6, bevelEnabled: false }).translate(0, 0, -3).rotateY(Math.PI / 2), c, 20)
    q.add(new T.ExtrudeGeometry(outline([[-5.6, 3.9], [2.6, 3.9], [1, 6.2], [-0.4, 6.7], [-3.6, 6.7], [-4.8, 6.1]]), { depth: 5.2, bevelEnabled: false }).translate(0, 0, -2.6).rotateY(Math.PI / 2), c2, 20)
    for (const k of [-1, 1]) {
      for (const [a, b, t] of [[-4.6, -1.8, 0.4], [-1.2, 1.4, -0.9]] as const) poly(q, [[k * 2.65, 4.2, -a], [k * 2.65, 4.2, -b], [k * 2.65, 6, -b - (t < 0 ? -t : 0)], [k * 2.65, 6, -a - (t > 0 ? t : 0)]], glass)
      for (const z of [-4.8, 4.6]) { q.add(new T.CylinderGeometry(1.5, 1.5, 0.9, 14).rotateZ(Math.PI / 2).translate(k * 2.75, 1.5, z), LEAD, 40); q.add(new T.CylinderGeometry(0.7, 0.7, 0.94, 10).rotateZ(Math.PI / 2).translate(k * 2.76, 1.5, z), PAPER, 40) }
      q.add(new T.CylinderGeometry(0.55, 0.55, 0.3, 10).rotateX(Math.PI / 2).translate(k * 2.2, 3, -7.6), PAPER, 40)
      f.line([k * 3.02, 3.2, -6], [k * 3.02, 3.2, 6]); f.line([k * 3.02, 1.8, 1.2], [k * 3.02, 3.9, 1.2])
    }
    poly(q, [[-2.4, 4.1, -2.7], [2.4, 4.1, -2.7], [2.2, 6, -1.1], [-2.2, 6, -1.1]], glass)
    for (const z of [-7.8, 7.6]) box(q, -3.2, 1.4, z - 0.15, 6.4, 0.6, 0.5, PAPER)
  }
  const stands = (what: Draw | ReturnType<typeof drawn>, x: number, z: number, turn = 0, r = 0, y = 0.42) => { street.put(what, x, y, z, turn); if (r) s.wall(x, z, r * 2, r * 2, 8, (-turn * 180) / Math.PI) }
  const [lamp_, plain, small, bench_, post_, hydrant_, table_] = [lamp, tree(9), tree(6.5), bench, post, hydrant, table].map((d) => drawn(d))
  for (const k of [-1, 1]) {
    for (let i = 0; i < 6; i++) { stands(lamp_, k * 19, 4 - i * 28, 0, 0.7); if (!(k > 0 && i === 2)) stands(i % 2 ? plain : small, k * 20, -10 - i * 28, i, 0.8) }
    for (let i = 0; i < 6; i++) { stands(lamp_, k * 122, -216 - i * 34, 0, 0.7); stands(plain, k * 123.4, -233 - i * 34, i * 2, 0.8) }
    stands(post_, k * 19.4, -20, k > 0 ? WEST : EAST, 1); stands(hydrant_, k * 18.6, -47, 0, 0.5); stands(bench_, k * 26.6, k < 0 ? -52 : -39, k > 0 ? WEST : EAST, 0)
    for (const z of [-250, -300, -350]) stands(bench_, k * 74, z, k > 0 ? WEST : EAST, 0, 0)
  }
  for (const [x, z] of [[-25, -8], [-26, -16], [-25.4, -24]]) stands(table_, x, z, z, 1.6)
  yield
  // parked
  const blank = drawn(car(PAPER, PAPER, LEAD))
  for (const [x, z, t, c] of [[-13.6, -30, 0, null], [-13.6, -76, 0, ['#d5402f', '#fff3d8']], [-13.6, -112, 0, null], [13.6, -14, Math.PI, null], [13.6, -60, Math.PI, null], [13.6, -128, Math.PI, null], [-90, -158, EAST, null], [100, -158, WEST, null], [-160, -186, EAST, null]] as [number, number, number, string[] | null][]) { street.put(c ? car(paint(c[0]), paint(c[1]), paint('#5fb4cf')) : blank, x, 0, z, t); const long = Math.abs(Math.sin(t)) > 0.5; s.wall(x, z, long ? 15.6 : 6.6, long ? 6.6 : 15.6, 5.5) }
  // a tree somebody got the green out for, with the crayon still lying there
  stands(tree(9, paint('#8cc56a'), paint('#b98a5a')), -20, -94, 1, 0)
  yield
  // the square: a railing around the pencil's work, and a pond that has a shore and no water
  street.put((q, f) => {
    const p = ring(28, 41).map(([x, z]): Point => [x, z - 312])
    p.forEach(([x, z], i) => { const [u, v] = p[(i + 1) % 28]; if (i === 6 || i === 7) return; bar(q, [x, 0, z], [x, 4.4, z], 0.5, TONE); q.add(new T.SphereGeometry(0.45, 7, 5).translate(x, 4.7, z), PAPER, 60); for (const y of [1.6, 3.6]) bar(q, [x, y, z], [u, y, v], 0.16, TONE); for (let n = 1; n < 5; n++) f.line([x + ((u - x) * n) / 5, 0, z + ((v - z) * n) / 5], [x + ((u - x) * n) / 5, 3.6, z + ((v - z) * n) / 5]) })
  })
  // somebody to look up to, once they know who
  street.put((q, f) => {
    q.prism(ring(8, 7), 0, 1, WASH, PAPER); q.prism(ring(8, 5.6), 1, 2, WASH, PAPER); q.prism(rect(-3, -3, 6, 6), 2, 9, PAPER, PAPER); q.prism(rect(-3.6, -3.6, 7.2, 7.2), 9, 10, WASH, PAPER); q.prism(rect(-3.6, -3.6, 7.2, 7.2), 2, 3, WASH, PAPER)
    // the hero is a few circles and a stick so far
    for (const [y, r] of [[21.4, 1.7], [17, 2.3], [13.4, 1.8]]) for (const flip of [0, 1]) { const p = ring(16, r).map(([a, b]): Corner => (flip ? [0, y + b, a] : [a, y + b, 0])); q.line(...p, p[0]) }
    q.line([0, 23.6, 0], [0, 12, 0], [-1.6, 10, 0]); q.line([0, 12, 0], [1.8, 10, 0.4]); q.line([-2, 18.4, 0], [-4.4, 15.6, 1]); q.line([2, 18.4, 0], [4.6, 21, 0], [7.4, 25, 0]); f.line([-2.4, 6, 3.05], [2.4, 6, 3.05])
  }, -60, 0, -258)
  s.wall(-60, -258, 14, 14, 9)
  signs.push({ text: 'OUR HERO (T.B.A.)', high: 1.2, ink: '#4a4540', at: [-60, 6.8, -254.9], most: 5.6 })
  yield
  // a fountain, and the water is only arrows
  street.put((q, f) => {
    q.add(new T.CylinderGeometry(9, 9.6, 2.2, 24, 1, true).translate(0, 1.1, 0), PAPER, 30); q.add(new T.RingGeometry(8, 9, 24).rotateX(-Math.PI / 2).translate(0, 2.2, 0), WASH, 30); q.flat(ring(24, 8), () => 1.5, TONE)
    q.add(new T.CylinderGeometry(0.8, 1.6, 6, 10).translate(0, 4, 0), PAPER, 40); q.add(new T.CylinderGeometry(4, 1, 1.4, 16).translate(0, 7, 0), WASH, 40)
    for (let i = 0; i < 10; i++) { const at = (n: number): Corner => { const [x, z] = turned(0, 0, i * 36, [0, 0.4 + n * 0.68]); return [x, 7.8 + 4 * Math.sin((n / 9) * Math.PI * 1.35) - n * 0.2, z] }; q.line(...Array.from({ length: 10 }, (_, n) => at(n))); const e = at(9); q.line([e[0], e[1] + 1, e[2]], e, [e[0] * 0.86, e[1] + 0.6, e[2] * 0.86]) }
    for (const r of [3, 5, 7]) f.line(...[...ring(20, r), ring(20, r)[0]].map(([x, z]): Corner => [x, 1.54, z]))
  }, 60, 0, -258)
  s.wall(60, -258, 17, 17, 3)
  memo('water: how?', 60, 14.6, -258, 0, 2)
  yield
  // carts, with whatever fits on one
  const cart = (n: number): Draw => (q, f) => {
    box(q, -4, 2, -2, 8, 1.6, 4, WASH); for (const k of [-1, 1]) { q.add(new T.CylinderGeometry(1.6, 1.6, 0.4, 14).rotateX(Math.PI / 2).translate(-1.6, 1.6, k * 2.3), PAPER, 40); for (let i = 0; i < 4; i++) f.line([-1.6 + Math.cos(i * 0.78) * 1.4, 1.6 + Math.sin(i * 0.78) * 1.4, k * 2.52], [-1.6 - Math.cos(i * 0.78) * 1.4, 1.6 - Math.sin(i * 0.78) * 1.4, k * 2.52]); bar(q, [4, 3, k * 1.6], [7, 3.4, k * 1.6], 0.24, TONE); bar(q, [k * 3.8, 3.6, 0], [k * 3.8, 8.4, 0], 0.24, TONE) }
    for (let i = 0; i < 6; i++) { const [a, b] = [-5 + i * 1.67, -3.33 + i * 1.67]; for (const k of [-1, 1]) poly(q, [[a, 9.6, 0], [b, 9.6, 0], [b, 8, k * 3.2], [a, 8, k * 3.2]], i % 2 ? PAPER : TONE) }
    for (let i = 0; i < 12; i++) q.add(n % 3 === 0 ? new T.IcosahedronGeometry(0.55, 1).translate(-3 + (i % 6) * 1.2, 4 + (i > 5 ? 0.5 : 0), i > 5 ? -0.4 : 0.9) : n % 3 === 1 ? new T.CylinderGeometry(0.3, 0.4, 1.6, 7).translate(-3 + (i % 6) * 1.2, 4.4, i > 5 ? -1 : 0.9) : new T.BoxGeometry(0.9, 0.24 + (i % 3) * 0.3, 1.2).translate(-3 + (i % 6) * 1.2, 3.8, i > 5 ? -1 : 0.9), i % 3 ? PAPER : TONE, 40)
  }
  ;[[-92, -276, 0.4], [-90, -336, 2.6], [92, -284, -0.5], [88, -346, 0.7], [-34, -384, 0.1], [36, -240, 0.2]].forEach(([x, z, a], i) => { street.put(cart(i), x, 0, z, a); s.wall(x, z, 9, 5, 7, (-a * 180) / Math.PI) })
  s.pushes.push((x, z, y, wide) => { const d = Math.hypot(x, z + 312); return y < 100 && d < 41.6 + wide ? [(x / (d || 1)) * (41.6 + wide), -312 + ((z + 312) / (d || 1)) * (41.6 + wide)] : [x, z] })
  yield

  // ---------- the lot that was rubbed out ----------
  street.put((q, f) => {
    // gray smears, and crumbs
    for (let i = 0; i < 16; i++) { const [x, z, l] = [34 + roll() * 26, -62 - roll() * 34, 12 + roll() * 16]; const a = 0.5 + roll() * 0.2; const p: Corner[] = ([[0, 0], [l, 0.5], [l - 2, 3.4], [1, 2.6]] as Point[]).map(([u, v]) => { const [m, n] = [x + u * Math.cos(a) - v * Math.sin(a), z + u * Math.sin(a) + v * Math.cos(a)]; return [m, 0.45 + i * 0.004, n] }); poly(q, p, i % 3 ? WASH : TONE, false) }
    for (let i = 0; i < 60; i++) { const [x, z] = [34 + roll() * 44, -60 - roll() * 38]; q.add(new T.CylinderGeometry(0.16 + roll() * 0.16, 0.1, 0.8 + roll() * 1.6, 5).rotateZ(Math.PI / 2 + roll() * 0.4).rotateY(roll() * 6).translate(x, 0.65, z), paint(i % 3 ? '#e8a9b4' : '#c9bfb0'), 60) }
    // what is left of the house: a corner of it, with a room up there that has lost its street
    q.prism(rect(66, -100, 15, 40), 0.4, 1, WASH, WASH)
    for (const y of [14, 25.5]) { const p: Point[] = [[81, -100], [81, -60], [74 + (y > 20 ? 3 : 0), -62], [71, -72], [73, -80], [67 + (y > 20 ? 4 : 0), -88], [70, -100]]; q.prism(p, y - 0.8, y, PAPER, WASH) }
    poly(q, [[81, 0, -60], [81, 0, -100], [81, 40, -100], [81, 38, -84], [81, 41, -78], [81, 33, -70], [81, 35, -60]], PAPER)
    poly(q, [[81, 0, -99.8], [68, 0, -99.8], [66, 9, -99.8], [69, 17, -99.8], [66.5, 24, -99.8], [71, 31, -99.8], [70, 36, -99.8], [81, 40, -99.8]], PAPER)
    box(q, 74, 14, -96, 6, 1.6, 5, WASH); box(q, 74, 15.6, -96, 1.6, 1.8, 5, PAPER); bar(q, [79, 25, -78], [79, 21, -78], 0.1, COAL); q.add(new T.ConeGeometry(1.2, 1, 8).translate(79, 20.6, -78), TONE, 30); box(q, 77, 25.5, -72, 3.4, 5, 2, TONE); frame(q, 80.9, 28, -90, 0, 6)
    for (const z of [-68, -78, -90]) f.line([80.9, 14, z], [80.9, 25, z])
  })
  s.wall(74, -80, 15, 40, 38)
  const ERASER = { x: 48, z: -76, turn: 0.42 }
  street.put((q, f) => {
    const [pink, dark, blue_] = ['#ff9db3', '#d9738c', '#4f86d8'].map(paint)
    q.prism([[-17, -8], [16, -8], [19, -5], [19, 5], [16, 8], [-17, 8]], 0, 11, pink, pink); q.prism(rect(-17.2, -8.2, 20, 16.4), -0.05, 11.2, blue_); q.prism(rect(-2, -8.25, 4, 16.5), -0.06, 11.25, paint('#fff3d8'))
    for (let i = 0; i < 7; i++) f.line([17 + (i % 2) * 1.2, 1 + i * 0.7, 5.6 - i], [17.4, 2.4 + i, 4.4 - i * 0.6]); poly(q, [[19.06, 0.1, -5], [19.06, 0.1, 5], [19.06, 3.4, 4.2], [19.06, 2.2, 0], [19.06, 4, -4]], dark, false)
  }, ERASER.x, 0.42, ERASER.z, ERASER.turn)
  s.wall(ERASER.x, ERASER.z, 36, 16.6, 11, (-ERASER.turn * 180) / Math.PI)
  { const [c, n] = [Math.cos(ERASER.turn), Math.sin(ERASER.turn)]; signs.push({ text: 'MISTAKES', high: 5, ink: '#fff3d8', at: [ERASER.x - 9.6 * c + 8.3 * n, 6, ERASER.z + 9.6 * n + 8.3 * c], turn: ERASER.turn, most: 14 }) }
  s.act(33, -72, 11, 'E: rub something out', () => { sound.step(false, true); say(pick(['You rub out a small mistake. It was somebody’s lunch', 'You rub out a hole. Now there is no hole. You feel powerful', 'Best not. You do not know what is holding what up'])) })
  memo('this one looks sad', 86, 30, -46, 0, 3); memo('who lived here??', 60, 22, -101, 0, 2)
  yield

  // ---------- the colors ----------
  street.put((q) => {
    // where the hand went over the line, on the sidewalk and into the street
    for (const [x0, z0, w, d, c] of [[-30, -58, 11, 52, '#f6d9a8'], [-16, -62, 9, 40, '#b9c4d6']] as [number, number, number, number, string][]) for (let u = 0; u < d; u += 1.5) { const [a, b] = [roll() * 1.6, roll() * 2.4]; const y = x0 < -20 ? 0.46 : 0.055; q.triangles([[x0 - a, y, z0 - u], [x0 + w + b, y, z0 - u - 3], [x0 + w + b, y, z0 - u - 1.7], [x0 - a, y, z0 - u], [x0 + w + b, y, z0 - u - 1.7], [x0 - a, y, z0 - u + 1.3]], paint(c)) }
    // the pencils it was done with, each as long as a truck
    const crayon = (x: number, z: number, turn: number, c: string, y: number, long = 40) => { const m = (g: T.BufferGeometry) => g.rotateZ(Math.PI / 2).rotateY(turn).translate(x, y, z); q.add(m(new T.CylinderGeometry(1.7, 1.7, long, 6)), paint(c), 40); q.add(m(new T.CylinderGeometry(0.5, 1.7, 5, 6).translate(0, long / 2 + 2.5, 0)), paint('#f0c795'), 40); q.add(m(new T.CylinderGeometry(0.05, 0.5, 1.6, 6).translate(0, long / 2 + 5.8, 0)), paint(c), 40) }
    crayon(-7, -84, 1.36, '#e2725b', 1.55); crayon(-3, -80, 1.72, '#2f8f8c', 1.55); crayon(-5, -82, 1.5, '#f2c14e', 4.3)
  })
  s.wall(-5, -83, 11, 50, 5)
  memo('add color? yes!!', -40, 78, -40, EAST, 5); memo('which red', -26, 9, -66, EAST, 1.6)
  yield

  // ---------- the rest of the desk ----------
  const desk = new Pile()
  const MUG = { x: -150, z: 168 }
  desk.put((q) => {
    const [clay, dark, tea] = ['#3f8f8a', '#2f6f6c', '#5b3423'].map(paint)
    q.add(new T.CylinderGeometry(48, 44, 100, 40, 1, true).translate(0, 50, 0), clay, 40); q.add(new T.CylinderGeometry(43, 40, 96, 40, 1, true).translate(0, 52, 0), dark, 40); q.add(new T.RingGeometry(43, 48, 40).rotateX(-Math.PI / 2).translate(0, 100, 0), clay, 30); q.flat(ring(40, 42.4), () => 86, tea)
    q.add(new T.TorusGeometry(26, 6.5, 12, 26, Math.PI).rotateZ(-Math.PI / 2).translate(45, 52, 0), clay, 50); for (const y of [18, 24]) q.add(new T.CylinderGeometry(45.4 + y * 0.08, 45 + y * 0.08, 2.4, 40, 1, true).translate(0, y, 0), paint('#fff3d8'), 40)
  }, MUG.x, 0, MUG.z, -0.5)
  s.pushes.push((x, z, _, wide) => { const [dx, dz] = [x - MUG.x, z - MUG.z]; const d = Math.hypot(dx, dz); return d < 48 + wide ? [MUG.x + (dx / (d || 1)) * (48 + wide), MUG.z + (dz / (d || 1)) * (48 + wide)] : [x, z] })
  desk.put((q, f) => {
    // a ruler, longer than the avenue
    q.prism(rect(-210, -21, 420, 42), 0, 2, paint('#e9c074'), paint('#c9964a')); q.prism(rect(-210, -21.4, 420, 1.2), 0, 2.1, paint('#c3c8cc'))
    for (let i = 0; i <= 120; i++) { const x = -206 + i * 3.43; q.flat(rect(x - 0.14, -20, 0.28, i % 10 ? (i % 5 ? 5 : 8) : 12), () => 2.05, paint('#5b3b2a')) }
    f.line([-210, 2.1, 12], [210, 2.1, 12])
    q.add(new T.CylinderGeometry(5, 5, 2.2, 20).translate(196, 1.05, 6), paint('#8a5a34'), 40)
  }, 120, 0, 118, -0.07)
  s.floors.push({ x: 120, z: 118, w: 420, d: 42, turn: 4, y: 2 })
  for (let i = 0; i < 12; i++) { const a = -0.07; const x = -200 + i * 34.3; signs.push({ text: `${i + 1}`, high: 8, ink: '#5b3b2a', at: [120 + (x + 34) * Math.cos(a), 2.1, 118 - (x + 34) * Math.sin(a) + 1], turn: a, lean: -Math.PI / 2 }) }
  yield
  // what did not work out
  for (const [x, z, r] of [[250, 210, 34], [196, 250, 24], [-290, 90, 30], [-330, 160, 40], [330, 120, 26]]) { desk.put((q) => { const g = new T.IcosahedronGeometry(r, 2); const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const k = 0.8 + 0.28 * Math.abs(Math.sin(p.getX(i) * 0.31 + x) * Math.cos(p.getY(i) * 0.27) + Math.sin(p.getZ(i) * 0.4)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.85, p.getZ(i) * k) } q.add(g, PAPER, 34) }, x, r * 0.7, z); s.pushes.push((a, b, _, wide) => { const [dx, dz] = [a - x, b - z]; const d = Math.hypot(dx, dz); return d < r + wide ? [x + (dx / (d || 1)) * (r + wide), z + (dz / (d || 1)) * (r + wide)] : [a, b] }) }
  // clips, a sharpener with its shavings, and a pen that nobody here trusts
  desk.put((q) => {
    const clip = (x: number, z: number, a: number, c: string) => { const p: Point[] = [[0, 3], [26, 3], [29, 0], [26, -4], [-4, -4], [-7, 0], [-4, 2], [20, 2], [22, 0], [20, -2], [2, -2]]; p.slice(1).forEach((b, i) => { const [u, v] = [p[i], b].map(([m, n]): Corner => { const [e, g] = turned(x, z, a, [m, n]); return [e, 0.9, g] }); bar(q, u, v, 1, paint(c)) }) }
    clip(-60, 78, 24, '#4f86d8'); clip(-96, 96, -40, '#e8b23a'); clip(210, 70, 70, '#d5402f')
    q.prism([[60, 170], [90, 164], [94, 184], [64, 190]], 0, 16, paint('#8f97a3'), paint('#7a828e')); q.add(new T.CylinderGeometry(5.2, 5.2, 0.6, 16).rotateX(Math.PI / 2).translate(75, 8, 166.6), COAL, 40)
    for (let i = 0; i < 14; i++) { const [x, z, a] = [30 + roll() * 60, 140 + roll() * 22, roll() * 6]; const p = Array.from({ length: 9 }, (_, n): [Corner, Corner] => { const u = a + n * 0.62; return [[x + Math.cos(u) * (3 + n * 0.3), 0.4 + n * 0.26, z + Math.sin(u) * (3 + n * 0.3)], [x + Math.cos(u) * (5 + n * 0.4), 1.9 + n * 0.3, z + Math.sin(u) * (5 + n * 0.4)]] }); for (let n = 1; n < 9; n++) { const [[b, c], [d, e]] = [p[n - 1], p[n]]; q.triangles([b, c, e, b, e, d], paint('#f0c795')); q.line(c, e) } }
    bar(q, [-250, 6, 20], [-262, 6, 150], 12, paint('#23344f')); bar(q, [-262, 6, 150], [-266, 6, 196], 13, paint('#1b2438')); q.add(new T.ConeGeometry(6, 22, 12).rotateX(Math.PI / 2).rotateY(Math.PI - 0.09).translate(-249, 6, 9), paint('#c9a24a'), 40)
  })
  s.wall(77, 177, 34, 24, 16, -11); s.wall(-258, 100, 14, 200, 13, -5)
  yield
  // rings that the mug left, the red line down the side, and holes for a binder
  street.put((q) => {
    const stain = (x: number, z: number, r: number, from: number, to: number, c: string) => { for (let i = 0; i < 72; i++) { const [a, b] = [i, i + 1].map((n) => (n / 72) * Math.PI * 2); if (a < from || a > to) continue; const w = (u: number) => 2.6 + Math.sin(u * 3) * 1.2 + Math.sin(u * 7) * 0.7; const at = (u: number, l: number): Corner => [x + Math.cos(u) * l, 0.045, z + Math.sin(u) * l]; q.triangles([at(a, r - w(a)), at(b, r + w(b)), at(a, r + w(a)), at(a, r - w(a)), at(b, r - w(b)), at(b, r + w(b))], paint(c)) } }
    stain(-34, 62, 44, 0.2, 5.6, '#d9b487'); stain(6, 78, 44, 2.6, 6.2, '#e6caa3')
    for (const [x, z, r] of [[40, 44, 3], [47, 52, 1.6], [36, 55, 1.1]]) q.flat(ring(14, r).map(([a, b]): Point => [a + x, b + z]), () => 0.05, paint('#d9b487'))
    q.flat(rect(-700, 40, 1400, 0.9), () => 0.045, RED); q.flat(rect(-700, 42.6, 1400, 0.5), () => 0.045, RED)
    for (const x of [-300, -100, 100, 300]) { q.flat(ring(30, 11).map(([a, b]): Point => [a + x, b + 64]), () => 0.06, paint('#4a4238')); q.line(...[...ring(30, 11), ring(30, 11)[0]].map(([a, b]): Corner => [a + x, 0.08, b + 64])) }
  })
  for (const x of [-100, 100]) s.pushes.push((a, b, y, wide) => { const [dx, dz] = [a - x, b - 64]; const d = Math.hypot(dx, dz); return y < 1 && d < 11 + wide ? [x + (dx / (d || 1)) * (11 + wide), 64 + (dz / (d || 1)) * (11 + wide)] : [a, b] })
  const flat = -Math.PI / 2
  memo('THE FIRST DRAFT', 0, 0.1, 4, 0, 6, flat); memo('a city, or something (v. 1)', 0, 0.1, 10, 0, 2, flat, '#b0584e')
  memo('no more grid', 14, 0.1, 31, 0.2, 2.6, flat); memo('mistakes go on the right →', 60, 0.1, 30, 0, 3, flat); memo('ask how trees work', -21, 25, -38, EAST, 1.7); memo('door??', -30.6, 5, -139, EAST, 1.6); memo('finish later', -224, 40, -100, EAST, 6); memo('finish later', 224, 44, -100, WEST, 6); memo('etc.', -56, 96, -640, 0, 16); memo('and so on', 60, 110, -640, 0, 14); memo('sky goes here', 40, 300, -900, 0, 46); memo('too many windows', 70, 74, -404 + 3, 0, 4)
  memo('buy milk', 90, 0.1, 78, 0.3, 6, flat, '#b0584e'); memo('NOT A MUG', MUG.x + 70, 0.1, MUG.z - 60, 0.2, 9, flat)
  yield
  yield* edges(s, desk, signs)
  desk.build(s.root, { near: [140, 420], pale: PALE / 2 })
  yield

  // ---------- what the pencil is working on ----------
  type Plan = Draw[]
  const C = { x: 0, z: -312 }
  const tier = (n: number, r: number, y: number, h: number, more?: Draw, spin = 0.5): Draw => (q, f) => { q.prism(ring(n, r, spin), y, y + h, WASH, PAPER); q.prism(ring(n, r * 1.05, spin), y + h - 1.4, y + h, PAPER); more?.(q, f) }
  const glass = (n: number, r: number, y: number, h: number, per: number, spin = 0.5): Draw => (q) => { const p = ring(n, r, spin); p.forEach((a, i) => { const b = p[(i + 1) % n]; for (let k = 0; k < per; k++) { const at = (u: number, v: number): Corner => { const m = (k + u) / per; const [x, z] = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m]; return [x * 1.012, v, z * 1.012] }; poly(q, [at(0.24, y + 2.4), at(0.76, y + 2.4), at(0.76, y + h - 3), at(0.24, y + h - 3)], LEAD) } }) }
  const both = (a: Draw, b: Draw): Draw => (q, f) => { a(q, f); b(q, f) }
  const plans: Plan[] = [
    // a tower with steps, and a needle on it
    [...[[30, 0, 22], [27, 22, 22], [21, 44, 24], [21, 68, 22], [15, 90, 22], [10, 112, 18]].map(([r, y, h]) => both(tier(4, r, y, h), glass(4, r, y, h, Math.round(r / 5)))), (q) => { q.add(new T.ConeGeometry(8, 26, 4).rotateY(Math.PI / 4).translate(0, 143, 0), WASH, 30); bar(q, [0, 150, 0], [0, 178, 0], 0.8, TONE) }],
    // a clock, which is right twice a day once it gets its hands
    [both(tier(8, 26, 0, 18), glass(8, 26, 0, 18, 2)), both(tier(8, 20, 18, 34), glass(8, 20, 18, 34, 1)), both(tier(8, 18, 52, 34), glass(8, 18, 52, 34, 1)), tier(4, 27, 86, 34, (q) => { for (let k = 0; k < 4; k++) { const at = (u: number, v: number, w: number): Corner => { const [x, z] = turned(0, 0, k * 90, [u, w]); return [x, v, z] }; const p = ring(24, 13).map(([a, b]) => at(a, 103 + b, 19.4)); poly(q, p, PAPER); for (let i = 0; i < 12; i++) { const [a, b] = [Math.cos(i * 0.5236), Math.sin(i * 0.5236)]; q.line(at(a * 10.4, 103 + b * 10.4, 19.5), at(a * 12.2, 103 + b * 12.2, 19.5)) } if (k !== 0) q.line(at(0, 103, 19.5), at(0, 112, 19.5)), q.line(at(0, 103, 19.5), at(6, 99, 19.5)) } }), (q) => { q.add(new T.ConeGeometry(25, 34, 4).rotateY(Math.PI / 4).translate(0, 137, 0), WASH, 30); q.add(new T.SphereGeometry(2, 10, 7).translate(0, 155, 0), PAPER, 60) }],
    // round, for once. It looked easier
    [...[[29, 0, 20], [24, 20, 26], [21, 46, 26], [18, 72, 26], [15.5, 98, 24]].map(([r, y, h]) => both(tier(14, r, y, h), glass(14, r, y, h, 1))), tier(14, 20, 122, 5), (q) => { q.add(new T.CylinderGeometry(11, 11, 15, 12).translate(0, 134, 0), PAPER, 20); for (let i = 0; i < 12; i++) { const [x, z] = turned(0, 0, i * 30 + 15, [0, 11.2]); q.line([x, 127, z], [x, 141, z]) } }, (q) => q.add(new T.SphereGeometry(13, 14, 7, 0, 7, 0, Math.PI / 2).scale(1, 0.8, 1).translate(0, 141, 0), WASH, 20)],
  ]
  const PIECES = plans.map((p) => p.length)
  const work = troupe(s.root, PIECES.reduce((a, b) => a + b), { near: [500, 2500], pale: PALE })
  const jobs = plans.map((plan) => {
    const made = plan.map((d) => posed(d))
    const ids = made.map((p) => work.add(p))
    const total = made.reduce((n, p) => n + p.edges.length, 0)
    const all = new Float32Array(total)
    const ends: number[] = []
    let o = 0
    for (const p of made) { all.set(p.edges, o); o += p.edges.length; ends.push(o / 6) }
    // how far the hand has to go, edge by edge
    const at = new Float32Array(total / 6 + 1)
    for (let i = 0; i < total / 6; i++) at[i + 1] = at[i] + 3 + Math.hypot(all[i * 6] - all[i * 6 + 3], all[i * 6 + 1] - all[i * 6 + 4], all[i * 6 + 2] - all[i * 6 + 5])
    const m = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(all, 3)), ink(0.85, 700, 2600))
    m.position.set(C.x, 0, C.z)
    m.frustumCulled = false
    m.visible = false
    m.raycast = () => {}
    s.root.add(m)
    return { ids, all, ends, at, m }
  })
  yield
  work.build()
  const pencil = new Pile()
  pencil.put((q, f) => {
    q.add(new T.CylinderGeometry(4.6, 4.6, 92, 6).translate(0, 62, 0), paint('#ffc62e'), 40); q.add(new T.CylinderGeometry(4.6, 1.1, 13, 6).translate(0, 9.5, 0), paint('#f0c795'), 40); q.add(new T.CylinderGeometry(1.1, 0.05, 3, 6).translate(0, 1.5, 0), paint('#26262c'), 40)
    q.add(new T.CylinderGeometry(4.75, 4.75, 6, 14).translate(0, 111, 0), paint('#c3c8cc'), 40); for (const y of [109.4, 111, 112.6]) f.line(...[...ring(14, 4.85), ring(14, 4.85)[0]].map(([x, z]): Corner => [x, y, z])); q.add(new T.CylinderGeometry(4.5, 4.5, 7, 14).translate(0, 117.4, 0), paint('#ff8fa8'), 40)
  })
  const hand = new T.Group()
  yield
  pencil.build(hand)
  s.root.add(hand)
  const [tip, want] = [new T.Vector3(18, 30, C.z + 30), new T.Vector3()]
  /** It draws for a while, looks at it, and takes it back from the top. */
  let [job, phase, clock]: [number, 'draw' | 'look' | 'undo', number] = [0, 'draw', 12]
  const [DRAW, LOOK, UNDO] = [58, 14, 5]
  s.turns.push((dt, time) => {
    clock += dt
    const now = jobs[job]
    const many = now.all.length / 6
    if (phase === 'draw') {
      const gone = Math.min(1, clock / DRAW) * now.at[many]
      let [lo, hi] = [0, many]
      while (lo < hi) { const m = (lo + hi) >> 1; if (now.at[m + 1] < gone) lo = m + 1; else hi = m }
      const i = Math.min(lo, many - 1)
      const k = Math.min(1, Math.max(0, (gone - now.at[i]) / (now.at[i + 1] - now.at[i])))
      now.m.visible = true
      now.m.geometry.setDrawRange(0, (i + 1) * 2)
      want.set(C.x + now.all[i * 6] + (now.all[i * 6 + 3] - now.all[i * 6]) * k, now.all[i * 6 + 1] + (now.all[i * 6 + 4] - now.all[i * 6 + 1]) * k, C.z + now.all[i * 6 + 2] + (now.all[i * 6 + 5] - now.all[i * 6 + 2]) * k)
      now.ids.forEach((id, n) => { const due = now.at[now.ends[n]]; const u = Math.max(0, Math.min(1, (gone - due) / (now.at[many] * 0.008) + (gone >= now.at[many] ? 1 : 0))); work.set(id, C.x, 0, C.z, 0, u > 0 ? 0.96 + 0.04 * u : 0) })
      if (clock > DRAW) [phase, clock] = ['look', 0]
    } else if (phase === 'look') {
      now.m.visible = false
      want.set(44, 34 + Math.sin(time * 1.4) * 3, C.z + 46)
      now.ids.forEach((id) => work.set(id, C.x, 0, C.z))
      if (clock > LOOK) [phase, clock] = ['undo', 0]
    } else {
      const left = (1 - clock / UNDO) * now.ids.length
      now.ids.forEach((id, n) => { const u = Math.max(0, Math.min(1, left - n)); work.set(id, C.x, 0, C.z, 0, u > 0.02 ? 1 : 0) })
      want.set(20 + Math.sin(time * 14) * 9, Math.max(10, left * 20), C.z + 26)
      if (clock > UNDO) { now.ids.forEach((id) => work.set(id, 0, 0, 0, 0, 0)); [job, phase, clock] = [(job + 1) % jobs.length, 'draw', 0] }
    }
    work.moved()
    tip.lerp(want, 1 - Math.exp(-dt * (phase === 'draw' ? 22 : 3)))
    hand.position.copy(tip)
    // it leans out to the front and to the right, where the arm would be
    hand.rotation.set(0.42 + Math.sin(time * 5) * 0.012 + (want.z - tip.z) * 0.004, 0, -0.5 - (want.x - tip.x) * 0.006 + Math.cos(time * 4.3) * 0.012)
  })
  for (const j of jobs) for (const id of j.ids) work.set(id, 0, 0, 0, 0, 0)
  memo('taller?', -40, 26, C.z + 44, 0.3, 4); memo('hm.', 47, 14, C.z + 28, -0.4, 4)
  street.put((q) => { q.prism(rect(-2.4, -1, 4.8, 2), 0, 3, WASH, PAPER); q.prism(rect(-2.8, -1.4, 5.6, 2.8), 3, 3.3, PAPER); bar(q, [1.4, 3.3, 0], [2.6, 5.4, 0.3], 0.2, paint('#ffc62e')) }, 0, 0, C.z + 45.6)
  s.wall(0, C.z + 45.6, 5, 2.4, 4)
  signs.push({ text: 'PLEASE SIGN YOUR WORK', high: 1, ink: '#4a4540', at: [0, 2, C.z + 46.7] })
  s.act(0, C.z + 49, 8, 'E: sign it', () => { sound.click(); say('You put your name in the corner. It is yours now, and so is the blame') })
  yield
  street.build(s.root, { near: [80, 260], pale: PALE })
  yield
  letter(s.root, signs)
  yield

  // ---------- who is about ----------
  const gray = (c: T.Color) => { const l = (c.r * 0.3 + c.g * 0.59 + c.b * 0.11) ** 0.45; c.copy(COAL).lerp(PAPER, l < 0.3 ? 0 : 0.45 + 0.55 * Math.min(1, (l - 0.3) * 1.6)) }
  const live = troupe(s.root, 180, { pale: PALE })
  const people = crowd(s, live, { tint: gray, seed: 4 })
  const y = 0.42
  for (const k of [-1, 1]) {
    people.walk([[k * 23, y, 34], [k * 23, y, -148], [k * 28, y, -148], [k * 28, y, 34]], 7)
    people.walk([[k * 40, y, -152], [k * 158, y, -152], [k * 158, y, -154.4], [k * 40, y, -154.4]], 3)
    people.walk([[k * 114, 0, -240], [k * 114, 0, -396], [k * 98, 0, -396], [k * 64, 0, -350], [k * 62, 0, -284], [k * 100, 0, -240]], 7)
    people.walk([[k * 24, y, -198], [k * 24, y, -232], [k * 27, y, -232], [k * 27, y, -198]], 2)
    for (const z of [-250, -300, -350]) people.stand(k * 74 - 1.4, 0, z, k > 0 ? EAST : WEST, 4.6)
  }
  for (const [x, z, a] of [[-27.4, -7, 2], [-23, -15, 4.2], [-27, -25, 0.8], [-22.6, -8.4, 1.4]]) people.stand(x, y, z, a, 5)
  for (let i = 0; i < 5; i++) people.stand(-8 + i * 4.2, 0, C.z + 53 + (i % 2) * 2.4, (i - 2) * 0.1)
  for (const x of [44, 58, 62, 90, 98]) people.stand(x, HIGH + 3.5, RAIL - 11 - (x % 3), Math.PI, 5 + (x % 4))
  for (const [x, z, a] of [[-91, -271, 0.3], [-88, -271.6, 0], [-86, -334, 1.6], [90, -278, 0], [95, -290, 3.4], [84, -346, -1.6], [-34, -379, 0.1], [36, -235, 0.2], [39, -245, 3], [-52, -250, 1], [66, -247, -0.6]]) people.stand(x, 0, z, a)
  for (const [x, z, a] of [[26, -58, 1.4], [25, -62, 1.7], [23, -69, 1.2]]) people.stand(x, y, z, -a)
  yield
  // cars, a train, paper planes, and pigeons
  const wheels: { i: number; way: ReturnType<typeof loop>; at: number; speed: number; going: number }[] = []
  const lanes = [loop([[-180, 0, 32], [180, 0, 32], [196, 0, 16], [196, 0, -146], [180, 0, -160], [-180, 0, -160], [-196, 0, -146], [-196, 0, 16]], 0.1), loop([[-94, 0, -246], [-104, 0, -260], [-104, 0, -374], [-94, 0, -390], [94, 0, -390], [104, 0, -374], [104, 0, -260], [94, 0, -246]], 0.1)]
  for (const [n, way] of lanes.entries()) for (let i = 0; i < 3; i++) wheels.push({ i: live.add(posed(car(i === 1 ? WASH : PAPER, PAPER, LEAD))), way, at: (i / 3 + n * 0.13) * way.long, speed: 17, going: 1 })
  const coach = posed((q, f) => { box(q, -4.4, 1.4, -15, 8.8, 9, 30, PAPER, true, WASH); box(q, -3.6, 10.4, -14, 7.2, 1, 28, WASH); for (const k of [-1, 1]) { for (let i = 0; i < 6; i++) { const [a, b] = [-13.6 + i * 4.7, k * 4.45]; const w = i === 1 || i === 4 ? [2, 8] : [4.6, 4]; const p: Corner[] = [[b, w[0], a], [b, w[0], a + 3.4], [b, w[0] + w[1] * 0.98, a + 3.4], [b, w[0] + w[1] * 0.98, a]]; poly(q, p, w[1] > 5 ? TONE : LEAD) } for (const z of [-10, 10]) for (const e of [-1.7, 1.7]) q.add(new T.CylinderGeometry(1, 1, 0.6, 10).rotateZ(Math.PI / 2).translate(k * 3, 1, z + e), LEAD, 40) } poly(q, [[-3, 5, -15.06], [3, 5, -15.06], [3, 9, -15.06], [-3, 9, -15.06]], LEAD); for (const k of [-1, 1]) f.line([k * 4.45, 3, -15], [k * 4.45, 3, 15]) })
  const train = [0, 1, 2, 3].map(() => live.add(coach))
  const dart = posed((q) => { for (const k of [-1, 1]) { poly(q, [[0, 0, -7], [k * 4, 1, 5], [k * 0.7, 0.6, 5]], PAPER); poly(q, [[0, 0, -7], [k * 0.7, 0.6, 5], [0, -1.6, 5]], WASH) } })
  const darts = [loop([[-60, 74, -40], [0, 90, -130], [70, 104, -240], [40, 70, -380], [-80, 96, -300], [-90, 80, -150]], 0.6), loop([[40, 40, 10], [8, 34, -80], [-14, 46, -190], [-70, 60, -280], [60, 84, -300], [120, 80, -100]], 0.6)].map((way, i) => ({ way, i: live.add(dart), at: i * 200 }))
  const bird = posed((q) => { q.add(new T.SphereGeometry(0.42, 7, 5).scale(0.8, 0.8, 1.5).translate(0, 0.55, 0), LEAD, 90); q.add(new T.SphereGeometry(0.24, 6, 5).translate(0, 1, -0.6), COAL, 90); q.add(new T.ConeGeometry(0.08, 0.3, 4).rotateX(-Math.PI / 2).translate(0, 0.98, -0.92), PAPER, 90); for (const k of [-1, 1]) q.triangles([[k * 0.2, 0.75, -0.4], [k * 0.34, 0.5, 0.7], [k * 0.36, 0.5, -0.3]], TONE) }, (q) => { q.add(new T.SphereGeometry(0.42, 7, 5).scale(0.8, 0.8, 1.5).translate(0, 0.55, 0), LEAD, 90); q.add(new T.SphereGeometry(0.24, 6, 5).translate(0, 1, -0.6), COAL, 90); q.add(new T.ConeGeometry(0.08, 0.3, 4).rotateX(-Math.PI / 2).translate(0, 0.98, -0.92), PAPER, 90); for (const k of [-1, 1]) q.triangles([[k * 0.2, 0.75, -0.4], [k * 1.9, 1.1, 0.5], [k * 1.7, 1.2, -0.4]], TONE) })
  const PLACES: Point[] = [[-24, -240], [30, -252], [-10, -26], [6, -118], [60, -380], [-62, -372]]
  const flock = Array.from({ length: 22 }, (_, i) => ({ i: live.add(bird), spot: i % PLACES.length, dx: (roll() - 0.5) * 13, dz: (roll() - 0.5) * 13, up: 0, from: [0, 0] as Point, beat: roll() * 9, face: roll() * 6 }))
  s.turns.push((dt, time) => {
    for (const w of wheels) {
      const p = w.way.at(w.at)
      const [dx, dz] = [s.me.x - p.x, s.me.z - p.z]
      const ahead = -dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw)
      const mine = ahead > -8 && ahead < 26 && Math.abs(dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)) < 6
      w.going += ((mine ? 0 : 1) - w.going) * Math.min(1, dt * 3)
      w.at += w.speed * w.going * dt
      live.set(w.i, p.x, 0, p.z, p.yaw, 1, 0, 0, 0)
    }
    // every half a minute there is a train, and one can hear nobody get off
    const run = ((time + 14) % 32) * 46 - 560
    train.forEach((i, n) => { const x = run - n * 31.5; live.set(i, x, HIGH + 2.6 + Math.sin(time * 13 + n) * 0.05, RAIL, WEST, Math.abs(x) < 400 ? 1 : 0) })
    for (const d of darts) { d.at += dt * 34; const p = d.way.at(d.at); live.set(d.i, p.x, p.y, p.z, p.yaw, 1, 0, p.pitch, Math.sin(time * 0.9 + d.i) * 0.35) }
    for (const b of flock) {
      const [cx, cz] = PLACES[b.spot]
      const [x, z] = [cx + b.dx, cz + b.dz]
      if (b.up <= 0) {
        if (Math.hypot(s.me.x - x, s.me.z - z) < 11) { b.from = [x, z]; b.spot = (b.spot + 1 + Math.floor(roll() * 4)) % PLACES.length; b.up = 1 }
        live.set(b.i, x, Math.max(0, Math.sin(time * 3 + b.beat) - 0.9) * 0.4, z, b.face + Math.sin(time * 0.3 + b.beat) * 1.5, 1, 0, Math.sin(time * 2.2 + b.beat) > 0.72 ? -0.7 : 0)
        continue
      }
      b.up = Math.max(0, b.up - dt / 5)
      const k = 1 - b.up
      const [u, v] = [b.from[0] + (x - b.from[0]) * k, b.from[1] + (z - b.from[1]) * k]
      live.set(b.i, u, Math.sin(k * Math.PI) * 56, v, Math.atan2(-(x - b.from[0]), -(z - b.from[1])), 1.2, 0.5 + 0.5 * Math.sin(time * 22 + b.beat))
    }
  })
  atDistance(s, live, 46)
  yield
  large(s, 'draft')
  yield* live.ready()
  live.build()
  const spots: [number, number, number][] = [[6, -16, 10], [-8, -46, 12], [-24, -132, 5], [12, -246, 18], [-50, -262, 18], [58, -350, 18], [24, -108, 5]]
  ;['Untitled', 'Figure 2', 'Man (small)', 'Copy of Untitled', 'Placeholder', 'Left Hand', 'Sketch 9'].forEach((name, i) => s.someone(name, (['block', 'stilt', 'blob'] as const)[i % 3], '#fbf6e8', '#f1ead6', spots[i][0], spots[i][1], spots[i][2], [LINES[i % LINES.length], LINES[(i + 3) % LINES.length]]))
}
