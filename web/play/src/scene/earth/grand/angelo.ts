/** An emperor's grave that became a castle, and the bridge that leads up to it. Feet, from public measurements; 0, 0 is the middle of the round part, and the front looks over the river. */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { made } from '@/engine/paint/finishes'
import { Site } from '@/scene/earth/roman/parts'
import { type Corner, roomPaint } from '@/engine/paint/solid'
import { arc, balustrade, figure, shellStair, solidRing, turnedBox, turnedOn } from './kit'
import { type Draw, indoors, type Place } from './pieces'

const { cos, sin, PI } = Math
const FULL = PI * 2
const HALF = 146 // of the wall around it
const R = 108
/** How high one stands on top of the round part. */
export const HIGH = 100
/** The way up goes around inside of it, once and a bit. */
const [IN, OUT] = [80, 88]
const FROM = PI / 2 + 0.05
const climb = { at: (): [number, number] => [IN, OUT], open: [{ from: 0, to: 3.5, inner: false }], low: 0.5, high: HIGH, from: FROM, run: 1.7 }
const STEP = climb.run / ((IN + OUT) / 2)
export const LAST = FROM + Math.ceil((HIGH - 0.5) / 0.75) * STEP
const HOLE = 11 * STEP
/** The bridge: from bank to bank, a little aslant. */
export const BRIDGE: { a: Point; b: Point; half: number } = { a: [6, 212], b: [14, 640], half: 15 }
const one = (a: number) => ((a % FULL) + FULL) % FULL
const gap = (a: number, b: number): [number, number][] => { const f = one(a); return f + b - a > FULL ? [[f, FULL], [0, f + b - a - FULL]] : [[f, f + b - a]] }
const PAINT = () => ({ brick: made('brick', '#cf9468', { size: 2, wear: 2 }), core: made('rubble', '#c3a077', { size: 2, wear: 3 }), old: made('ashlar', '#cdb28a', { size: 3, wear: 3 }), pale: new T.Color('#f0e3c8'), trim: new T.Color('#dcc7a0'), stone: made('ashlar', '#e9dabb', { size: 3, wear: 1 }), pane: new T.Color('#56657a'), tiles: made('tiles', '#c4714a', { size: 1.5, wear: 2 }), floor: made('ashlar', '#d6c29c', { size: 3, wear: 3 }), bronze: new T.Color('#5e8a72'), iron: new T.Color('#4a4550'), lawn: new T.Color('#8fb54e'), lamp: roomPaint('#ffd98a') })

const castle: Draw = (k, _s, fine) => {
  const c = PAINT()
  const o = new Site(k, [0, 0], 0, fine)
  const n = fine ? 48 : 20
  // the round part: old stone below, brick above, and a rim that sticks out so that one can drop things through it
  const door = 0.05
  turnedOn(o, 0, 0, [[R, -8], [R, 13]], n, c.old, { from: PI / 2 + door, to: PI / 2 + FULL - door })
  turnedOn(o, 0, 0, [[R, 13], [R, 58], [R - 1, 58], [R - 1, 88], [R + 3.4, 93], [R + 3.4, 104]], n, (j) => (j < 1 ? c.old : j < 4 ? c.brick : c.brick), { inked: fine ? [1, 4, 5] : [] })
  turnedOn(o, 0, 0, [[R + 3.4, 104], [R + 1.2, 104], [R + 1.2, HIGH]], n, c.pale)
  if (fine) for (let i = 0; i < 72; i++) {
    const a = (i / 72) * FULL
    turnedBox(o, cos(a) * (R + 1.4), sin(a) * (R + 1.4), 1.6, 4, 86, 93, c.pale, (a * 180) / PI - 90)
    if (i % 2) turnedBox(o, cos(a) * (R + 2.3), sin(a) * (R + 2.3), 6, 2.2, 104, 107.6, c.brick, (a * 180) / PI - 90)
    if (i % 6 === 3) turnedBox(o, cos(a) * (R - 0.9), sin(a) * (R - 0.9), 3, 1, 68, 75, c.pane, (a * 180) / PI - 90)
  }
  solidRing(o, 0, 0, OUT + 1, R, -8, HIGH - 1, 32, [[PI / 2 - 0.045, PI / 2 + 0.045]])
  solidRing(o, 0, 0, R + 0.8, R + 3.4, HIGH - 2, 104.4, 32)
  // the top of it
  const plate = (r0: number, r1: number, from: number, to: number, m: number) => { turnedOn(o, 0, 0, [[r0, HIGH], [r1, HIGH]], m, c.floor, { from, to }); if (fine) turnedOn(o, 0, 0, [[r0, HIGH - 1], [r1, HIGH - 1]], m, c.trim, { from, to }) }
  plate(20, IN - 0.4, 0, FULL, n); plate(OUT + 0.4, R + 1.2, 0, FULL, n); plate(IN - 0.4, OUT + 0.4, LAST, LAST + FULL - HOLE, n)
  solidRing(o, 0, 0, 0, IN - 0.4, HIGH - 1.2, HIGH, 24); solidRing(o, 0, 0, OUT + 0.4, R + 1.2, HIGH - 1.2, HIGH, 24); solidRing(o, 0, 0, IN - 0.4, OUT + 0.4, HIGH - 1.2, HIGH, 32, gap(LAST - HOLE, LAST))
  if (fine) for (const r of [IN - 0.6, OUT + 0.6]) {
    const line = arc(0, 0, r, LAST - HOLE, LAST, 8)
    line.slice(1).forEach((q, i) => { for (const y of [1.8, 3.5]) o.bar([line[i][0], HIGH + y, line[i][1]], [q[0], HIGH + y, q[1]], 0.25, c.iron); o.bar([q[0], HIGH, q[1]], [q[0], HIGH + 3.5, q[1]], 0.28, c.iron) })
    solidRing(o, 0, 0, r - 0.3, r + 0.3, HIGH, HIGH + 3.6, 32, gap(LAST, LAST + FULL - HOLE))
  }
  // where a few popes were at home when it got loud in town: a palace on the roof, and a small one on that
  o.house(0, 4, 74, 116, HIGH + 34, c.stone, { ..._s, tiles: c.tiles }, { storeys: 8, low: HIGH - 1, bays: [5, 8], pitch: 0.26, shutters: false })
  o.box(0, 4, 40, 44, HIGH + 34, HIGH + 47, c.brick, true); o.box(0, 4, 43, 47, HIGH + 45, HIGH + 48, c.pale)
  if (fine) for (let i = 0; i < 6; i++) for (const f of [-1, 1]) o.box(-19 + i * 7.6, 4 + f * 22.4, 4, 1.6, HIGH + 48, HIGH + 51, c.brick)
  // somebody in bronze on the highest spot, putting away a sword
  o.box(0, 4, 9, 9, HIGH + 47, HIGH + 54, c.pale)
  figure(o, 0, 4, HIGH + 54, 18, 0, c.bronze, 0.9)
  for (const f of [-1, 1]) { const q = ([[1, 68, 2.6], [3.4, 76, 0.4], [5, 70, 0], [4, 61, 0.6], [1.4, 60, 2]] as Corner[]).map(([u, y, w]) => o.c(f * u, HIGH + y, w)); for (let i = 1; i < 4; i++) k.s.triangles([q[0], q[i], q[i + 1]], c.bronze); if (fine) k.s.line(...q, q[0]) }
}
const up: Draw = (k, _s, fine) => {
  if (!fine) return
  const c = PAINT()
  const o = new Site(k, [0, 0])
  indoors(k, 0.66, 0, () => {
    shellStair(o, 0, 0, climb, { stone: c.trim, tread: c.floor, wall: c.brick, lamp: c.lamp, tall: 9 })
    // in from the front, and to where the steps begin
    const wall = (u: number) => { o.quad([u, 0, OUT], [u, 0, R + 0.4], [u, 13, R + 0.4], [u, 13, OUT], c.brick, true) }
    wall(-5); wall(5)
    o.quad([-5, 13, OUT - 1], [5, 13, OUT - 1], [5, 13, R + 0.4], [-5, 13, R + 0.4], c.trim)
    o.quad([-5, 0.54, IN - 1], [6, 0.54, IN - 1], [6, 0.54, R + 1], [-5, 0.54, R + 1], c.floor)
    o.quad([6, 0, IN], [-7, 0, IN], [-7, 13, IN], [6, 13, IN], c.brick); o.quad([5, 0, IN], [5, 0, OUT], [5, 13, OUT], [5, 13, IN], c.brick)
    o.quad([-5, 13, IN], [5, 13, IN], [5, 13, OUT], [-5, 13, OUT], c.trim)
    for (const w of [94, 102]) o.box(4.6, w, 0.7, 0.7, 7.4, 8.3, c.lamp)
  })
  o.slab(-6, 6, IN - 1, R + 2, -1, 0.5, c.floor)
  k.solid([[-9, IN - 2], [9, IN - 2], [9, IN], [-9, IN]], -1, 13); k.solid([[5, IN], [7, IN], [7, OUT + 2], [5, OUT + 2]], -1, 13)
  for (const f of [-1, 1]) o.box(f * 6.6, R + 0.2, 2.6, 2.4, -1, 14, c.pale)
  o.box(0, R + 0.2, 15.8, 2.4, 13, 15.6, c.pale)
}
/** The square wall with a round bastion at each corner, and a gate to the bridge. */
const wall: Draw = (k, s, fine) => {
  const c = PAINT()
  const o = new Site(k, [0, 0], 0, fine)
  const { m } = o
  const coat = { front: c.core, back: c.core, jamb: c.trim, top: c.floor, cope: c.pale }
  const [h, t] = [30, 7]
  m.wall(o.foot(HALF, HALF, 26, HALF, t), -14, h, null, coat); m.wall(o.foot(-14, HALF, -HALF, HALF, t), -14, h, null, coat)
  m.wall(o.foot(26, HALF, -14, HALF, t), -14, h + 9, { half: 7, foot: 0, spring: 15, up: 7 }, { ...coat, front: c.stone, ends: c.stone }, { arc: 10 })
  m.wall(o.foot(-HALF, -HALF, HALF, -HALF, t), -14, h, null, coat)
  m.wall(o.foot(HALF, -HALF, HALF, HALF, t), -14, h, null, coat); m.wall(o.foot(-HALF, HALF, -HALF, -HALF, t), -14, h, null, coat)
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const [u, w] = [i * (HALF + 14), j * (HALF + 10)]
    turnedOn(o, u, w, [[38, -16], [34, 6], [34, 40], [36.4, 43], [36.4, 52], [34, 52], [34, 47]], fine ? 28 : 12, (n) => (n < 1 ? c.old : n > 3 ? c.pale : c.brick), { inked: fine ? [1, 3, 4] : [] })
    o.lay(arc(u, w, 34, 0, FULL, fine ? 28 : 12).slice(0, -1), 47, c.floor)
    solidRing(o, u, w, 0, 36, -16, 52, 14)
    if (fine) for (let e = 0; e < 14; e++) { const a = (e / 14) * FULL; turnedBox(o, u + cos(a) * 35.3, w + sin(a) * 35.3, 7, 2.2, 52, 56, c.brick, (a * 180) / PI - 90) }
  }
  if (fine) for (const q of [[[-HALF, HALF], [-14, HALF]], [[26, HALF], [HALF, HALF]], [[-HALF, -HALF], [HALF, -HALF]]] as Point[][]) for (let i = 0, many = Math.round((q[1][0] - q[0][0]) / 13); i < many; i++) o.box(q[0][0] + ((i + 0.5) * (q[1][0] - q[0][0])) / many, q[0][1] + Math.sign(q[0][1]) * -1.2, 6.6, 2.2, h + 0.5, h + 5, c.core)
  // gravel all around, and a way straight to the door
  o.lay([[-HALF + 7, -HALF + 7], [HALF - 7, -HALF + 7], [HALF - 7, HALF - 7], [-HALF + 7, HALF - 7]], 0.12, s.gravel)
  o.lay([[-1, HALF + 60], [13, HALF + 60], [8, HALF - 6], [5, R], [-5, R], [-4, HALF - 6]], 0.3, c.floor)
}
const bridge: Draw = (k, _s, fine) => {
  const c = PAINT()
  const { a, b, half } = BRIDGE
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  const o = new Site(k, a, (Math.atan2(-(b[0] - a[0]), b[1] - a[1]) * 180) / PI, fine)
  const low = -48
  // three arches in the river that are as old as the grave, and a newer one at each end
  const mids = [40, 124, 214, 304, 388]
  const spans = [26, 60, 60, 60, 26]
  const cuts = [0, ...mids.slice(1).map((m, i) => (mids[i] + spans[i] / 2 + m - spans[i + 1] / 2) / 2), long]
  for (let i = 0; i < 5; i++) {
    const [w0, w1] = [cuts[i], cuts[i + 1]]
    const [r, at] = [spans[i] / 2, (mids[i] - w0) / (w1 - w0)]
    for (const f of [-1, 1]) { const g = f > 0 ? o.foot(half, w0, half, w1, 1.5) : o.foot(-half, w1, -half, w0, 1.5); const q = { at: f > 0 ? at : 1 - at, half: r, foot: low, spring: -5 - r * 0.96, up: r * 0.96 }; o.m.wall(g, low, 0.4, q, { front: c.stone, back: c.stone, jamb: c.trim }, { arc: fine ? 14 : 8, solid: false }); if (fine) o.m.ring(g, q, 2.6, 0.5, c.pale, 17) }
    o.m.vault([o.p(-half, mids[i] - r), o.p(half, mids[i] - r), o.p(-half, mids[i] + r), o.p(half, mids[i] + r)], [-5 - r * 0.96, -5 - r * 0.96], r * 0.96, c.trim, fine ? 14 : 8)
    for (const w of [mids[i] - r, mids[i] + r]) o.quad([-half, low, w], [half, low, w], [half, -5 - r * 0.96, w], [-half, -5 - r * 0.96, w], c.trim)
    // what parts the water
    if (i < 4) { const w = cuts[i + 1]; for (const f of [-1, 1]) o.shape([[f * half, w - 9], [f * (half + 13), w], [f * half, w + 9]], low, -20, c.trim, c.stone, false) }
  }
  o.lay([[-half, -8], [half, -8], [half, long + 8], [-half, long + 8]], 0.6, c.floor)
  for (const f of [-1, 1]) {
    balustrade(o, Array.from({ length: 7 }, (_, i): Point => [f * (half - 0.8), (i / 6) * long]), 0.6, 4, c.pale, { wide: 1.2, each: 3.2 })
    k.solid([o.p(f * (half - 1.6), 0), o.p(f * half, 0), o.p(f * half, long), o.p(f * (half - 1.6), long)], -50, 5)
    // ten figures, five to a side
    for (let i = 0; i < 5; i++) { const w = 58 + i * 78; o.box(f * (half + 0.4), w, 6, 6, -4, 9.4, c.stone); o.box(f * (half + 0.4), w, 7, 7, 9.4, 10.4, c.pale); figure(o, f * (half + 0.4), w, 10.4, 11, f * 90, c.pale, (i * 0.41 + (f > 0 ? 0.3 : 0)) % 1) }
  }
}
export const ANGELO: Place = {
  pads: [{ at: [0, 0], turn: 0, half: 206, deep: 206, rise: 0 }, { at: [14, 664], turn: 0, half: 30, deep: 14, rise: 0 }],
  decks: [{ line: [BRIDGE.a, BRIDGE.b], half: BRIDGE.half, high: [0.6, 0.6] }],
  pieces: [
    { at: [0, 0], reach: 240, draw: [castle, up, wall] },
    { at: [10, 426], reach: 235, draw: [bridge] },
  ],
}
