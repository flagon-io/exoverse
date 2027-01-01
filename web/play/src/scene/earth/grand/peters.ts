/**
 * Saint Peter's, its square, and what stands around the two. Feet, from public measurements; 0, 0 is under the middle of the dome, x goes
 * to the north and z to the front, over the square and down to the river. Nobody holy is drawn, and nobody works here: whoever stands on a
 * roof is a figure in stone and has no name.
 */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { made } from '@/engine/paint/finishes'
import { cypress, pine, Site, type Stones } from '@/scene/earth/roman/parts'
import { type Corner, roomPaint } from '@/engine/paint/solid'
import { type Climb, arc, balustrade, beside, bowl, colonnade, crown, domeLine, drum, figure, type Giant, giantWall, halfDome, hoop, flights, lantern, type Outline, pendentives, reachOf, saddle, shell, shellStair, solidRing, spiral, stepsOf, strip, turnedBox, turnedOn, twisted, wrapped } from './kit'
import { type Draw, indoors, type Level, type Place } from './pieces'

const { cos, sin, PI, abs, min, max } = Math
const flip = (q: Point[]): Point[] => q.map(([x, z]): Point => [-x, z]).toReversed()

// ---------- the plan ----------
/** The ground under the church, and that of the square, which is so much lower. */
const DOWN = 26
export const PADS: Level[] = [
  { at: [25, 112], turn: 0, half: 295, deep: 373, rise: -20 },
  { at: [0, 937], turn: 0, half: 404, deep: 417, rise: -20 - DOWN },
]
const FLOOR = 0.5
/** Where the steps begin and where they end, and half as wide as they are. */
export const STEPS = { from: 487, to: 650, half: (w: number) => 166 - ((w - 487) / 163) * 10 }
/** Its outside, from the middle of the back around the north to the front. */
const NORTH: Point[] = [[24, -256], [48, -240], [64, -212], [104, -178], [120, -170], [170, -170], [170, -120], [178, -104], [212, -64], [240, -48], [256, -24], [256, 24], [240, 48], [212, 64], [178, 104], [170, 120], [170, 176], [156, 176], [156, 250], [118, 250], [118, 388]]
const FRONT = 441
const WIDE = 188
/** How high one walks on the roof. */
export const ROOF = 138
export const OUTER: Outline = domeLine(80, 256, 131, 25, 12)
export const INNER: Outline = domeLine(68, 244, 96, 13, 7)
/** The stairs up to the roof, in the north end of the front. */
export const TOWER = { at: [152, 418] as Point, r: 8.5, post: 1.2 }
const DOOR = PI / 4 // where one gets into the drum from the roof
const RING = 176 // the walk around the inside of the dome
export const TOP = 388 // the one around the lantern
const climb: Climb = { low: ROOF, high: TOP, from: DOOR, rests: [[RING, 12]], open: [{ from: ROOF, to: ROOF + 3, inner: false }, { from: RING, to: RING + 0.01, inner: true }], at: (y) => { const r1 = min(76.5, reachOf(OUTER, y + 7.6) - 1.2); return [max(r1 - 6, reachOf(INNER, y) + 0.8), r1] } }
/** Where somebody is on those stairs, step by step. */
export const WAY = stepsOf(climb).map((s) => ({ a: (s.a + s.b) / 2, r: (climb.at(s.y)[0] + climb.at(s.y)[1]) / 2, y: s.y }))
const LEVEL = WAY.filter((s) => s.y === RING)
/** The angles between which one gets out of them to the walk inside. */
export const GATE: [number, number] = [LEVEL[1].a - 0.02, LEVEL.at(-1)!.a + 0.02]
const LAST = WAY.at(-1)!.a + 0.03

const PAINT = (s: Stones) => ({ ...s, stone: made('ashlar', '#ead9b8', { size: 3, wear: 1 }), face: made('ashlar', '#f0e3c8', { size: 3, wear: 1 }), light: new T.Color('#f8f0dd'), leads: new T.Color('#93a3b4'), rib: new T.Color('#c3cdd4'), pane: new T.Color('#56657a'), sunk: new T.Color('#cfbb96'), gold: new T.Color('#dcae55'), terrace: made('ashlar', '#d9c7a4', { size: 3, wear: 2 }) })
const giant = (c: ReturnType<typeof PAINT>): Giant => ({ low: -1, order: 90, cornice: 104, attic: ROOF, each: 34, wide: 8, out: 1.6, wall: c.stone, stone: c.light, glass: c.pane, shade: c.sunk })

// ---------- the church from outside ----------
const walls: Draw = (k, s, fine) => {
  const c = PAINT(s)
  const o = new Site(k, [0, 0], 0, fine)
  const g = giant(c)
  giantWall(o, [[-24, -256], ...NORTH, [WIDE, 388], [WIDE, FRONT]], g)
  giantWall(o, [[-WIDE, FRONT], [-WIDE, 388], ...flip(NORTH)], g)
  for (const q of [NORTH, flip(NORTH)]) {
    for (let i = 0; i + 1 < q.length; i++) { const [a, b] = [q[i], q[i + 1]]; const [p, r] = beside([a, b], 4); k.solid([a, b, r, p], -1, ROOF) }
    strip(o, q, beside(q, 1.6), ROOF, ROOF + 3.8, c.light, { solid: true, under: false })
  }
  k.solid([[-24, -256], [24, -256], [24, -252], [-24, -252]], -1, ROOF)
  strip(o, [[-24, -256], [24, -256]], [[-24, -254.4], [24, -254.4]], ROOF, ROOF + 3.8, c.light, { under: false })
  // the roof one walks on: next to the nave on both sides, and behind it in the two corners
  for (const f of [1, -1]) for (const q of [
    [...NORTH.slice(13), [54, 388], [54, 72], [72, 54], [225, 54]],
    [[225, -54], [72, -54], [54, -72], [54, -225], ...NORTH.slice(2, 9)],
  ] as Point[][]) { const p = q.map(([x, z]): Point => [x * f, z]); o.lay(p, ROOF, c.terrace); k.solid(p, ROOF - 2, ROOF) }
  // the roofs over the nave and the three arms, which end round
  for (const [a, b] of [[[0, 90], [0, 389]], [[90, 0], [200, 0]], [[-90, 0], [-200, 0]], [[0, -90], [0, -200]]] as Point[][]) {
    saddle(o, a, b, 54, 147, 168, c.tilesOld, c.stone)
    const l = beside([a, b], 54); const r = beside([a, b], -54)
    for (const [p, q] of [l, r]) { o.quad([p[0], ROOF, p[1]], [q[0], ROOF, q[1]], [q[0], 147, q[1]], [p[0], 147, p[1]], c.stone, true) }
    k.solid([l[0], l[1], r[1], r[0]], ROOF - 1, 160)
    if (b[1] > 100) { o.quad([-54, ROOF, 389], [54, ROOF, 389], [54, 147, 389], [-54, 147, 389], c.stone); continue }
    turnedOn(o, ...b, [[54, ROOF], [54, 147], [0, 168]], fine ? 20 : 10, (j) => (j ? c.tilesOld : c.stone), { inked: fine ? [1] : [] })
    solidRing(o, ...b, 40, 54, ROOF - 1, 160, 16)
  }
}

/** The front: eight columns as high as a house of nine floors, five ways in, a gable, and thirteen figures on top. */
const front: Draw = (k, s, fine) => {
  const c = PAINT(s)
  const o = new Site(k, [0, 0], 0, fine)
  const { m } = o
  const coat = { front: c.face, back: c.stone, jamb: c.light }
  const COLS = [17, 50, 84, 118]
  const bays: [number, number][] = [[-WIDE, -150], [-150, -118], [-118, -84], [-84, -50], [-50, -17], [-17, 17], [17, 50], [50, 84], [84, 118], [118, 150], [150, WIDE]]
  bays.forEach(([a, b], i) => {
    const mid = (a + b) / 2
    const way = abs(mid) < 70
    const out = abs(mid) < 60 ? 3 : 0
    const z = FRONT + out
    const f = o.foot(b, z, a, z, 7 + out)
    m.wall(f, -1, 66, way ? { half: i === 5 ? 8.5 : 7, foot: FLOOR, spring: i === 5 ? 33 : 29, up: i === 5 ? 8.5 : 0.4 } : null, coat, { arc: i === 5 ? 10 : 1 })
    o.quad([a, 66, z], [b, 66, z], [b, ROOF, z], [a, ROOF, z], c.face)
    const board = (u0: number, u1: number, y0: number, y1: number, d: number, col: T.Color) => { if (fine) o.box((u0 + u1) / 2, z + d / 2, u1 - u0, d, y0, y1, col); else o.quad([u0, y0, z + d], [u1, y0, z + d], [u1, y1, z + d], [u0, y1, z + d], col) }
    const wide = min(8, (b - a) * 0.24)
    if (abs(mid) < 160) {
      // the balcony over each way in, and the window behind it
      board(mid - wide * 1.35, mid + wide * 1.35, 48, 78, 0.6, c.light)
      board(mid - wide * 0.85, mid + wide * 0.85, 50, 74, 0.8, c.pane)
      if (fine) {
        board(mid - wide * 1.5, mid + wide * 1.5, 44.6, 46, 5, c.light)
        balustrade(o, [[mid - wide * 1.45, z + 4.4], [mid + wide * 1.45, z + 4.4]], 46, 4, c.light, { solid: false })
        for (const [p, q] of [[mid - wide * 1.6, mid], [mid + wide * 1.6, mid]]) o.bar([p, 78.4, z + 1.2], [q, i % 2 ? 84 : 78.8, z + 1.2], 1.3, c.light)
        for (const u of [mid - 1, mid + 1]) o.k.s.line(o.c(u * 1, 50, z + 0.85), o.c(u * 1, 74, z + 0.85))
      }
      if (!way) { board(mid - 8, mid + 8, 4, 32, 0.6, c.light); board(mid - 5.5, mid + 5.5, 6, 29, 0.8, c.sunk) }
    } else {
      // one could drive through under the ends, if somebody let one
      board(mid - 11, mid + 11, 0, 38, 0.6, c.light); board(mid - 8.4, mid + 8.4, 0.5, 34, 0.8, c.pane); board(mid - 9, mid + 9, 52, 78, 0.6, c.light); board(mid - 6.4, mid + 6.4, 54, 75, 0.8, c.pane)
      // a clock over each of them
      const y = ROOF + 13
      o.box(mid, FRONT - 3, 30, 6, ROOF, ROOF + 5, c.light, true); o.box(mid, FRONT - 3, 24, 5, ROOF + 5, ROOF + 22, c.stone, true)
      const disc = (r: number, d: number, col: T.Color) => { const q = Array.from({ length: 20 }, (_, j): Corner => o.c(mid + cos((j / 20) * PI * 2) * r, y + sin((j / 20) * PI * 2) * r, FRONT - 0.5 + d)); for (let j = 0; j < 20; j++) k.s.triangles([o.c(mid, y, FRONT - 0.5 + d), q[j], q[(j + 1) % 20]], col); if (fine) k.s.line(...q, q[0]) }
      disc(8.4, 0.1, c.gold); disc(7.2, 0.25, c.light)
      if (fine) { for (let j = 0; j < 12; j++) { const a = (j / 12) * PI * 2; o.bar([mid + cos(a) * 5.6, y + sin(a) * 5.6, FRONT - 0.1], [mid + cos(a) * 6.8, y + sin(a) * 6.8, FRONT - 0.1], 0.5, c.dark) } o.bar([mid, y, FRONT], [mid + 2.8, y + 2.8, FRONT], 0.6, c.dark); o.bar([mid, y, FRONT], [mid - 1.6, y + 5, FRONT], 0.45, c.dark) }
    }
    // the storey over the cornice
    board(mid - 5.5, mid + 5.5, 111, 129, 0.5, c.light); board(mid - 3.6, mid + 3.6, 113, 126, 0.7, c.pane)
  })
  for (const f of [-1, 1]) {
    for (const u of COLS) o.column(u * f, FRONT + (u < 60 ? 7 : 4), { r: 4.4, low: FLOOR, high: 90, shaft: c.face, stone: c.light, sides: 18 })
    for (const u of [150, 183]) { o.box(u * f, FRONT + 0.9, 9, 1.8, 0, 81, c.light); o.box(u * f, FRONT + 1.2, 10.4, 2.4, 81, 90, c.light) }
  }
  // the cornice, further out where the gable stands on it
  for (const [u0, u1, z] of [[-WIDE, -58, FRONT + 4], [58, WIDE, FRONT + 4], [-58, 58, FRONT + 8]]) {
    const [mid, long] = [(u0 + u1) / 2, u1 - u0]
    o.box(mid, z - 3, long, 11, 90, 98.5, c.light); o.box(mid, z - 2, long + 2, 13, 98.5, 100.4, c.light); o.box(mid, z - 1, long + 4, 15, 100.4, 104, c.light)
    if (fine) for (let i = 0, n = Math.round(long / 3.4); i < n; i++) o.box(u0 + (long * (i + 0.5)) / n, z + 5, 1.4, 1.4, 98.6, 100.3, c.sunk)
  }
  o.gable(54, FRONT + 9, 104, 126, 6, c.light, c.face)
  o.box(0, FRONT + 2, WIDE * 2 + 3, 6, ROOF - 3, ROOF, c.light)
  // the roof over it, with a way out of the tower
  const [tx, tz] = TOWER.at
  const h = 10.5
  for (const [u0, u1, w0, w1] of [[-WIDE, tx - h, 386, FRONT + 3], [tx + h, WIDE, 386, FRONT + 3], [tx - h, tx + h, 386, tz - h], [tx - h, tx + h, tz + h, FRONT + 3]]) o.slab(u0, u1, w0, w1, ROOF - 2, ROOF, c.terrace)
  o.slab(tx - h, tx - TOWER.r, tz - h, tz + h, ROOF - 1.4, ROOF, c.terrace)
  for (const f of [-1, 1]) for (const [a, b] of [[[WIDE - 1, 390], [WIDE - 1, FRONT]], [[119, 389], [WIDE - 1, 389]]] as Point[][]) strip(o, beside([a, b], -0.8).map(([x, z]): Point => [x * f, z]), beside([a, b], 0.8).map(([x, z]): Point => [x * f, z]), ROOF, ROOF + 3.8, c.light, { solid: true, under: false })
  balustrade(o, [[-154, FRONT + 2], [154, FRONT + 2]], ROOF, 4, c.light, { wide: 1.6, each: 3 })
  for (let i = -6; i <= 6; i++) { const u = i * 23.6; o.box(u, FRONT + 2, 5, 3.6, ROOF, ROOF + 5, c.light); figure(o, u, FRONT + 2, ROOF + 5, i ? 17.6 : 19, 0, c.light, abs((i * 0.37) % 1)) }
}

/** The way up to the roof: a door in the end of the porch, and a hundred and ninety steps around a post. */
const tower: Draw = (k, s, fine) => {
  if (!fine) return
  const c = PAINT(s)
  const o = new Site(k, [0, 0])
  const [tx, tz] = TOWER.at
  const x0 = 118
  indoors(k, 0.72, 0, () => {
    const n = Math.round((ROOF - FLOOR) / 0.72)
    // so many turns that one steps off where one stepped on, looking at the dome
    spiral(o, tx, tz, { r: TOWER.r, post: TOWER.post, low: FLOOR, high: ROOF, from: PI, run: ((8 * PI * 2) / n) * ((TOWER.r + TOWER.post) / 2), stone: c.sunk, tread: c.face })
    turnedOn(o, tx, tz, [[TOWER.r + 0.1, 9], [TOWER.r + 0.1, ROOF]], 20, c.brickPale, { inside: true, inked: [0, 1] })
    turnedOn(o, tx, tz, [[TOWER.r + 0.1, 0], [TOWER.r + 0.1, 9]], 16, c.brickPale, { inside: true, from: PI + 0.47, to: PI * 3 - 0.47 })
    const [z0, z1] = [tz - 4, tz + 4]
    o.quad([x0, FLOOR + 0.03, z1], [tx, FLOOR + 0.03, z1], [tx, FLOOR + 0.03, z0], [x0, FLOOR + 0.03, z0], c.terrace)
    for (const z of [z0, z1]) { o.quad([x0, 0, z], [tx - 7.4, 0, z], [tx - 7.4, 9, z], [x0, 9, z], c.brickPale, true); o.slab(x0, tx - 7.4, z < tz ? z - 2 : z, z < tz ? z : z + 2, -1, 12, c.brickPale) }
    o.quad([x0, 9, z0], [tx - 7.4, 9, z0], [tx - 7.4, 9, z1], [x0, 9, z1], c.sunk)
    for (let i = 0; i < 15; i++) { const a = PI + 0.6 + i * 2.1; o.box(tx + cos(a) * 8, tz + sin(a) * 8, 0.8, 0.8, 7 + i * 9, 8 + i * 9, roomPaint('#ffe2a0')) }
  })
  solidRing(o, tx, tz, TOWER.r, TOWER.r + 1.6, -1, ROOF - 2, 20, [[PI - 0.46, PI + 0.46]])
  // on the roof there is a wall around the hole
  const gap = 0.52
  solidRing(o, tx, tz, TOWER.r, TOWER.r + 0.9, ROOF, ROOF + 4, 20, [[PI - gap, PI + gap]])
  turnedOn(o, tx, tz, [[TOWER.r, ROOF - 2], [TOWER.r, ROOF + 4], [TOWER.r + 0.9, ROOF + 4], [TOWER.r + 0.9, ROOF - 2]], 20, c.light, { from: PI + gap, to: PI * 3 - gap, inked: [1, 2] })
}

// ---------- the dome ----------
const dome: Draw = (k, s, fine) => {
  const c = PAINT(s)
  const o = new Site(k, [0, 0], 0, fine)
  const n = fine ? 32 : 16
  // a round foot, and the door through it
  const gate = 3.2 / 100
  turnedOn(o, 0, 0, [[102, 149.5], [102, 170], [98, 174]], n, c.stone, { inked: fine ? [1, 2] : [] })
  // further down only between the arms, whose vaults it would come through
  for (let i = 0; i < 4; i++) {
    const [a, b, d] = [(i * PI) / 2 + 0.5, ((i + 1) * PI) / 2 - 0.5, DOOR + (i * PI) / 2]
    turnedOn(o, 0, 0, [[102, ROOF + 8.5], [102, 149.5]], 6, c.stone, { from: a, to: b })
    if (i) turnedOn(o, 0, 0, [[102, ROOF], [102, ROOF + 8.5]], 6, c.stone, { from: a, to: b })
    else for (const [e, f] of [[a, d - gate], [d + gate, b]]) turnedOn(o, 0, 0, [[102, ROOF], [102, ROOF + 8.5]], 3, c.stone, { from: e, to: f })
  }
  hoop(o, 0, 0, 102, 104.5, 160, 163, n, c.light)
  turnedOn(o, 0, 0, [[98, 174], [84, 174.2]], n, c.leads)
  drum(o, 0, 0, { r: 84, low: 174, high: 240, bays: 16, stand: 12, column: 2.3, wall: c.stone, stone: c.light, glass: c.pane, from: PI / 16 })
  turnedOn(o, 0, 0, [[86, 240], [84, 242], [84, 254], [82, 256.5], [79, 256.5]], fine ? 48 : 16, (j) => (j === 1 ? c.stone : c.light), { inked: fine ? [1, 2, 3] : [] })
  if (fine) for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2 + PI / 8; turnedBox(o, cos(a) * 84, sin(a) * 84, 15, 1, 243.5, 252.5, c.sunk, (a * 180) / PI - 90) }
  shell(o, 0, 0, OUTER, { ribs: 16, wide: 5.4, out: 1.7, c: c.leads, rib: c.rib, eyes: [[0.2, 5.4], [0.5, 4.2], [0.76, 3]], frame: c.light, glass: c.pane, from: PI / 16 })
  crown(o, 0, 0, { r: [10, 24.2, 31], top: TOP, last: LAST, floor: c.terrace, trim: c.light, rail: c.iron })
  lantern(o, 0, 0, { r: 12, low: TOP, high: 416, n: 8, wall: c.stone, stone: c.light, glass: c.pane, roof: c.leads, ball: 3.6, gold: c.gold, cross: 10 })
  if (fine) solidRing(o, 0, 0, 0, 12.4, TOP, 416, 12)
  // two smaller ones at the front, over nothing: one only sees them from out here
  for (const f of [-1, 1]) {
    const [u, w] = [126 * f, 126]
    turnedOn(o, u, w, [[28, ROOF], [28, 146], [25, 148]], fine ? 24 : 8, c.stone, { inked: fine ? [1] : [] })
    drum(o, u, w, { r: 21.5, low: 148, high: 184, bays: 8, stand: 5, column: 1.4, wall: c.stone, stone: c.light, glass: c.pane, gables: false })
    shell(o, u, w, domeLine(22.5, 184, 30, 6, 7), { ribs: 8, sides: 3, wide: 2.6, out: 0.8, c: c.leads, rib: c.rib })
    lantern(o, u, w, { r: 6, low: 213, high: 226, n: 8, wall: c.stone, stone: c.light, glass: c.pane, roof: c.leads, ball: 1.5, gold: c.gold })
    if (fine) solidRing(o, u, w, 14, 28, ROOF, 180, 12)
  }
}
/** What is between the two shells: the stairs. */
const between: Draw = (k, s, fine) => {
  if (!fine) return
  const c = PAINT(s)
  const o = new Site(k, [0, 0])
  // the last of it is under the sky
  indoors(k, 0.72, 0, () => {
    shellStair(o, 0, 0, climb, { stone: c.sunk, tread: c.face, wall: made('plaster', '#ecd9b2', { size: 3, wear: 1 }), lamp: roomPaint('#ffe2a0') })
    // in from the roof
    const [a, b] = [DOOR - 0.036, DOOR + 0.036].map((g) => (r: number, y: number): Corner => [cos(g) * r, y, sin(g) * r])
    for (const side of [a, b]) o.quad(side(102.3, ROOF), side(76, ROOF), side(76, ROOF + 8.5), side(102.3, ROOF + 8.5), c.brickPale, true)
    o.quad(a(102.3, ROOF + 8.5), a(76, ROOF + 8.5), b(76, ROOF + 8.5), b(102.3, ROOF + 8.5), c.sunk)
    o.quad(a(104, ROOF + 0.04), a(70, ROOF + 0.04), b(70, ROOF + 0.04), b(104, ROOF + 0.04), c.terrace)
    // and out to the inside
    const [d, e] = GATE.map((g) => (r: number, y: number): Corner => [cos(g) * r, y, sin(g) * r])
    for (const side of [d, e]) o.quad(side(68, RING), side(70.6, RING), side(70.6, RING + 8), side(68, RING + 8), c.brickPale, true)
    o.quad(d(68, RING + 8), d(70.6, RING + 8), e(70.6, RING + 8), e(68, RING + 8), c.sunk)
    o.quad(d(67, RING + 0.03), d(71, RING + 0.03), e(71, RING + 0.03), e(67, RING + 0.03), c.terrace)
  })
  const g = 3.3 / 90
  solidRing(o, 0, 0, 77, 102, ROOF, ROOF + 30, 32, [[DOOR - g, DOOR + g]])
  k.solid([a4(72, DOOR - 0.12), a4(103, DOOR - 0.12), a4(103, DOOR + 0.12), a4(72, DOOR + 0.12)], ROOF - 1.2, ROOF)
  // whoever walks along inside of the dome looks down over a rail
  k.solid([a4(66, GATE[0]), a4(72, GATE[0]), a4(72, GATE[1]), a4(66, GATE[1])], RING - 1.2, RING)
}
const a4 = (r: number, a: number): Point => [cos(a) * r, sin(a) * r]

// ---------- the church from inside ----------
const nave: Draw = (k, _s, fine) => {
  if (!fine) return
  const o = new Site(k, [0, 0])
  const { m } = o
  const p = (c: string) => new T.Color(c)
  const c = { wall: p('#efe0c4'), pale: p('#fdf8ea'), trim: p('#e6d6b6'), rose: p('#d9a48c'), sea: p('#a3b9ac'), gold: p('#dfb157'), deep: p('#c08f3e'), band: roomPaint('#e8c06a'), floor: made('ashlar', '#e9dfca', { size: 3, wear: 1 }), red: p('#b9705c'), grey: p('#a7a3a8'), dark: p('#6d5a4c'), bronze: p('#7a5138'), sky: p('#7ea3c4'), day: roomPaint('#fff6d8'), lamp: roomPaint('#ffe09a') }
  const coat = { front: c.wall, back: c.wall, jamb: c.trim }
  const [half, spring, side, end] = [45, 103, 68, 374]
  const PIERS = 95
  indoors(k, 1.2, 0, () => {
    // ---------- the floor ----------
    const y = FLOOR + 0.04
    for (const q of [[[-92, side], [92, side], [92, end], [-92, end]], [[-180, -half], [180, -half], [180, half], [-180, half]], [[-half, -180], [half, -180], [half, -half], [-half, -half]], [[-side, half], [side, half], [side, side], [-side, side]], [[-side, -side], [side, -side], [side, -half], [-side, -half]]] as Point[][]) o.lay(q, y, c.floor)
    for (const [u, w] of [[180, 0], [-180, 0], [0, -180]] as Point[]) o.lay(arc(u, w, half, 0, PI * 2, 24).slice(0, -1), y - 0.02, c.floor)
    const board = (u: number, w: number, a: number, b: number, col: T.Color, d = 0.03) => { o.lay([[u - a, w - b], [u + a, w - b], [u + a, w + b], [u - a, w + b]], y + d, col); k.s.line(...([[-a, -b], [a, -b], [a, b], [-a, b], [-a, -b]] as Point[]).map(([i, j]) => o.c(u + i, y + d, w + j))) }
    for (let i = 0; i < 4; i++) {
      const w = PIERS + 34.9 + i * 69.75
      board(0, w, 36, 28, c.grey); board(0, w, 32, 24, c.floor, 0.05)
      for (const f of [-1, 1]) { board(f * 24, w, 7, 18, c.rose, 0.07); board(f * 77, w, 11, 26, c.sea) }
      for (const [r, col, d] of [[14, c.grey, 0.07], [11.5, c.pale, 0.09], [6, c.red, 0.11]] as const) { const q = arc(0, w, r, 0, PI * 2, 28).slice(0, -1); o.lay(q, y + d, col); k.s.line(...[...q, q[0]].map(([a, b]) => o.c(a, y + d, b))) }
    }
    for (const [r, col, d] of [[62, c.grey, 0.03], [57, c.floor, 0.05], [44, c.rose, 0.07], [40, c.floor, 0.09]] as const) { const q = arc(0, 0, r, 0, PI * 2, 40).slice(0, -1); o.lay(q, y + d, col); k.s.line(...[...q, q[0]].map(([a, b]) => o.c(a, y + d, b))) }

    // ---------- what every wall has ----------
    /** A pilaster on a wall of some frame. u: how far out it is there. */
    const pilaster = (q: Site, u: number, w: number, f: number, wide = 6) => {
      q.box(u - f * 0.7, w, 1.4, wide + 1.4, FLOOR, 4.5, c.trim); q.box(u - f * 0.5, w, 1, wide, 4.5, 75, c.pale); q.box(u - f * 0.8, w, 1.6, wide + 1, 75, 84, c.gold)
    }
    /** What runs all the way around over them: a golden band between two cornices. */
    const course = (q: Site, u: number, w0: number, w1: number, f: number) => {
      const [mid, long] = [(w0 + w1) / 2, w1 - w0]
      q.box(u - f * 0.9, mid, 1.8, long, 84, 88, c.pale); q.box(u - f * 0.5, mid, 1, long, 88, 96, c.band); q.box(u - f * 1.6, mid, 3.2, long, 96, 98.4, c.pale); q.box(u - f * 2.4, mid, 4.8, long, 98.4, 101, c.pale); q.box(u - f * 0.4, mid, 0.8, long, 101, spring, c.trim)
      for (let i = 0, n = Math.round(long / 12); i < n; i++) q.box(u - f * 3.4, w0 + (long * (i + 0.5)) / n, 0.7, 0.7, 101, 102.2, c.lamp)
    }
    // ---------- the nave ----------
    for (const f of [-1, 1]) {
      const [x0, x1, x2] = [half * f, 62 * f, 92 * f]
      const run = (w0: number, w1: number, u: number, thick: number) => (f > 0 ? o.foot(u, w1, u, w0, thick) : o.foot(u, w0, u, w1, thick))
      for (let i = 0; i < 4; i++) {
        const [w0, w1] = [PIERS + i * 69.75, PIERS + (i + 1) * 69.75]
        const mid = (w0 + w1) / 2
        const foot = run(w0, w1, x0, 17)
        const arch = { half: 20.5, foot: FLOOR, spring: 52, up: 20.5 }
        m.wall(foot, FLOOR - 1, spring, arch, coat, { arc: 14 })
        const g = foot
        m.ring(g, arch, 2.6, 0.7, c.pale, 15, c.gold)
        // a shell of a niche on both sides of a pier, with nobody in it, and two round fields over the arch
        for (const w of [w0 + 4, w1 - 4]) pilaster(o, x0, w, f, 5.4)
        for (const w of [mid - 22, mid + 22]) { const q = Array.from({ length: 14 }, (_, j): Corner => o.c(x0 - f * 0.25, 74 + sin((j / 14) * PI * 2) * 4.4, w + cos((j / 14) * PI * 2) * 4.4)); for (let j = 1; j < 13; j++) k.s.triangles([q[0], q[j], q[j + 1]], c.rose); k.s.line(...q, q[0]) }
        // the aisle: a vault of its own, and a chapel with an empty frame
        m.vault([o.p(x1, w0), o.p(x1, w1), o.p(x2, w0), o.p(x2, w1)], [73, 73], 15, c.pale, 8)
        for (const v of [0.25, 0.5, 0.75]) { const w = w0 + (w1 - w0) * v; k.s.line(...Array.from({ length: 9 }, (_, j): Corner => { const e = (j / 8) * PI; return o.c((x1 + x2) / 2 - f * cos(e) * 14.9, 73 + sin(e) * 14.9, w) })) }
        m.wall(run(w0, w1, x2, 10), FLOOR - 1, 74, { half: 13, foot: FLOOR + 1.2, spring: 26, up: 13 }, { front: c.wall, jamb: c.trim }, { arc: 10 })
        const back = x2 + f * 9.6
        o.quad([back, 0, w0 + 18], [back, 0, w1 - 18], [back, 42, w1 - 18], [back, 42, w0 + 18], c.sea)
        o.quad([back - f * 0.2, 9, mid - 6], [back - f * 0.2, 9, mid + 6], [back - f * 0.2, 27, mid + 6], [back - f * 0.2, 27, mid - 6], c.gold, true); o.quad([back - f * 0.3, 10.4, mid - 4.6], [back - f * 0.3, 10.4, mid + 4.6], [back - f * 0.3, 25.6, mid + 4.6], [back - f * 0.3, 25.6, mid - 4.6], i % 2 ? c.sky : c.rose, true)
        o.box(back - f * 3, mid, 5, 14, FLOOR, 5, c.pale, true)
        for (const w of [w0 + 6, w1 - 6]) { o.box(x2 - f * 0.4, w, 0.8, 5, FLOOR, 66, c.rose); o.box(x2 - f * 0.7, w, 1.4, 6, 66, 70, c.gold) }
        o.box(x2 - f, mid, 2, w1 - w0, 70, 73, c.pale)
      }
      // between the nave and the middle, and at both ends of the aisle
      m.wall(run(side, PIERS, x0, 47), FLOOR - 1, spring, null, coat)
      m.toward(o.p(x1, PIERS + 0.1), o.p(x2, PIERS + 0.1), 0, 89, c.wall, [0, 1])
      o.quad([x1 + f * 6, 1, PIERS + 0.4], [x2 - f * 6, 1, PIERS + 0.4], [x2 - f * 6, 30, PIERS + 0.4], [x1 + f * 6, 30, PIERS + 0.4], c.sea, true)
      pilaster(o, x0, side + 6, f); pilaster(o, x0, PIERS - 5, f)
      course(o, x0, side, end, f)
    }
    o.coffered(0, half, side, end, spring, 11, 24, c.pale, c.gold, 1.2)
    // the way in: three doors to the nave, one to each aisle, and a window over them
    for (const [u0, u1, hole] of [[-92, -62, 5], [-62, -45, 0], [-45, -14, 5], [-14, 14, 6.5], [14, 45, 5], [45, 62, 0], [62, 92, 5]]) m.wall(o.foot(u0, end, u1, end, 22), FLOOR - 1, max(abs(u0), abs(u1)) > 60 ? 89 : 66, hole ? { half: hole, foot: FLOOR, spring: hole > 6 ? 25 : 19, up: 0.3 } : null, coat, { arc: 1 })
    o.quad([-half, 66, end], [half, 66, end], [half, spring, end], [-half, spring, end], c.wall)
    k.s.triangles(Array.from({ length: 14 }, (_, i) => { const a = (n: number): Corner => o.c(cos((n / 14) * PI) * half, spring + sin((n / 14) * PI) * half, end); return [o.c(0, spring, end), a(i), a(i + 1)] }).flat(), c.wall)
    o.box(0, end - 1, 90, 2, 84, 88, c.pale); o.box(0, end - 0.6, 90, 1.2, 88, 96, c.band); o.box(0, end - 2, 90, 4, 96, 101, c.pale)
    for (const u of [-40, -18, 18, 40]) { o.box(u, end - 0.6, 6, 1.2, FLOOR, 75, c.pale); o.box(u, end - 0.8, 7, 1.6, 75, 84, c.gold) }
    o.quad([-11, 108, end - 0.3], [11, 108, end - 0.3], [11, 134, end - 0.3], [-11, 134, end - 0.3], c.trim, true); o.quad([-9, 110, end - 0.5], [9, 110, end - 0.5], [9, 132, end - 0.5], [-9, 132, end - 0.5], c.day, true)
    for (const u of [-3, 3]) o.bar([u, 110, end - 0.7], [u, 132, end - 0.7], 0.5, c.trim)

    // ---------- the three arms, which are the same ----------
    for (const turn of [90, 180, 270]) {
      const q = new Site(k, [0, 0], turn)
      for (const f of [-1, 1]) {
        const run = (w0: number, w1: number) => (f > 0 ? q.foot(half, w1, half, w0, 9) : q.foot(-half, w0, -half, w1, 9))
        for (const [w0, w1] of [[side, 124], [124, 180]]) {
          const mid = (w0 + w1) / 2
          q.m.wall(run(w0, w1), FLOOR - 1, spring, { half: 13, foot: 5, spring: 46, up: 13 }, { front: c.wall, jamb: c.trim }, { arc: 10 })
          q.m.ring(run(w0, w1), { half: 13, foot: 5, spring: 46, up: 13 }, 2.2, 0.6, c.pale, 11, c.gold)
          const back = f * (half + 8.6)
          q.quad([back, 0, mid - 15], [back, 0, mid + 15], [back, 64, mid + 15], [back, 64, mid - 15], c.rose)
          q.quad([back - f * 0.3, 14, mid - 7], [back - f * 0.3, 14, mid + 7], [back - f * 0.3, 40, mid + 7], [back - f * 0.3, 40, mid - 7], c.gold, true); q.quad([back - f * 0.45, 15.6, mid - 5.4], [back - f * 0.45, 15.6, mid + 5.4], [back - f * 0.45, 38.4, mid + 5.4], [back - f * 0.45, 38.4, mid - 5.4], c.sky, true)
          pilaster(q, half * f, w0 + 5, f); pilaster(q, half * f, w1 - 5, f)
        }
        course(q, half * f, side, 180, f)
      }
      q.coffered(0, half, side, 180, spring, 11, 9, c.pale, c.gold, 1.2)
      // the round end, with three windows that the light comes in through
      const n = 15
      for (let i = 0; i < n; i++) {
        const [a, b] = arc(0, 180, half, (i / n) * PI, ((i + 1) / n) * PI, 1)
        const [d, e] = arc(0, 180, half + 4, (i / n) * PI, ((i + 1) / n) * PI, 1)
        q.quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], spring, b[1]], [a[0], spring, a[1]], c.wall)
        k.solid([a, b, e, d].map((v) => q.p(...v)), -1, spring)
        if (i % 5 === 2) {
          const on = (g: number, y: number, r = 0.4): Corner => { const h = ((i + g) / n) * PI; return [cos(h) * (half * cos(PI / n / 2) - r), y, 180 + sin(h) * (half * cos(PI / n / 2) - r)] }
          q.quad(on(0.06, 14), on(0.94, 14), on(0.94, 44), on(0.06, 44), c.gold, true); q.quad(on(0.16, 16, 0.6), on(0.84, 16, 0.6), on(0.84, 42, 0.6), on(0.16, 42, 0.6), c.sea, true)
          q.quad(on(0.1, 52), on(0.9, 52), on(0.9, 74), on(0.1, 74), c.trim, true); q.quad(on(0.2, 54, 0.6), on(0.8, 54, 0.6), on(0.8, 72, 0.6), on(0.2, 72, 0.6), c.day, true)
        } else if (i % 5 === 0 || i % 5 === 4) { const h = ((i + 0.5) / n) * PI; const g = (h * 180) / PI - 90; const at = (r: number): Point => [cos(h) * r, 180 + sin(h) * r]; turnedBox(q, ...at(half - 1.2), 6, 1.4, FLOOR, 75, c.pale, g); turnedBox(q, ...at(half - 1.3), 7, 1.8, 75, 84, c.gold, g) }
      }
      const curve = (r0: number, y0: number, r1: number, y1: number, col: T.Color) => turnedOn(q, 0, 180, [[r0, y0], [r1, y1]], n, col, { from: 0, to: PI, inside: true, inked: [0, 1] })
      curve(half - 1.8, 84, half - 1.8, 88, c.pale); curve(half - 1, 88, half - 1, 96, c.band); curve(half - 1, 96, half - 4.8, 98.4, c.pale); curve(half - 4.8, 98.4, half - 4.8, 101, c.pale); curve(half - 4.8, 101, half, 101, c.pale); curve(half, 101, half, spring, c.trim)
      halfDome(q, 0, 180, { r: half, low: spring, from: 0, n, rows: 6, c: c.pale, rib: c.gold })
    }

    // ---------- under the dome ----------
    for (let i = 0; i < 4; i++) {
      const q = new Site(k, [0, 0], 45 + i * 90)
      // the four piers it stands on, each with a niche
      const [d, w] = [(half + side) / Math.SQRT2, (side - half) / Math.SQRT2]
      q.m.wall(q.foot(w, d, -w, d, -8), FLOOR - 1, spring, { half: 7.6, foot: 7, spring: 34, up: 7.6 }, { front: c.wall, jamb: c.trim }, { arc: 10 })
      q.quad([-9, 0, d + 7], [9, 0, d + 7], [9, 46, d + 7], [-9, 46, d + 7], c.sea)
      q.box(0, d - 0.9, w * 2 - 1, 1.8, 84, 88, c.pale); q.box(0, d - 0.5, w * 2 - 0.6, 1, 88, 96, c.band); q.box(0, d - 2, w * 2, 4, 96, 101, c.pale); q.quad([-w, 101, d], [w, 101, d], [w, spring, d], [-w, spring, d], c.trim)
      for (const f of [-1, 1]) { q.box(f * (w - 2.4), d - 0.5, 4, 1, FLOOR, 75, c.pale); q.box(f * (w - 2.4), d - 0.8, 4.8, 1.6, 75, 84, c.gold) }
      for (const [y0, y1, col] of [[52, 72, c.trim], [54, 70, c.gold]] as const) q.quad([-6 + (y0 - 52) / 2, y0, d - 0.2 - (y0 - 52) / 10], [6 - (y0 - 52) / 2, y0, d - 0.2 - (y0 - 52) / 10], [6 - (y0 - 52) / 2, y1, d - 0.2 - (y0 - 52) / 10], [-6 + (y0 - 52) / 2, y1, d - 0.2 - (y0 - 52) / 10], col, true)
      k.solid([q.p(-w, d), q.p(w, d), q.p(w + 14, d + 14), q.p(-w - 14, d + 14)], -1, spring)
      // a round field in the corner under the ring
      const t = [cos(PI / 4) * 0, 0]
      const disc = (r: number, off: number, col: T.Color) => { const lean = 0.2; const at = (a: number): Corner => [t[0] + cos(a) * r, 131 + sin(a) * r, d - 3.6 - off - (sin(a) * r + 14) * lean]; const v = Array.from({ length: 20 }, (_, j) => q.c(...at((j / 20) * PI * 2))); for (let j = 1; j < 19; j++) k.s.triangles([v[0], v[j], v[j + 1]], col); k.s.line(...v, v[0]) }
      disc(11, 0, c.gold); disc(9.4, 0.3, c.sky)
    }
    pendentives(o, 0, 0, { half, side, spring, r: 68, high: 160, c: c.pale }, 9)
    const ring = (line: Outline, col: T.Color, from = 0, to = PI * 2, n = 48) => turnedOn(o, 0, 0, line, n, col, { inside: true, inked: [0, line.length - 1], from, to })
    ring([[68, 160], [66, 161], [66, 163]], c.pale); ring([[67.4, 163], [67.4, 171]], c.band); ring([[67.4, 171], [61, 174.8], [61, RING]], c.pale)
    turnedOn(o, 0, 0, [[61, RING], [68, RING]], 48, c.trim)
    solidRing(o, 0, 0, 61, 69, RING - 1.2, RING, 48)
    balustrade(o, arc(0, 0, 61.6, 0, PI * 2, 64), RING, 3.7, c.pale, { solid: false, wide: 0.8, each: 2.4 })
    solidRing(o, 0, 0, 61, 62.2, RING, RING + 4.2, 48)
    // the round wall over that, with a gap where the stairs are
    const [g0, g1] = GATE
    ring([[68, RING], [68, RING + 8]], c.wall, g1, g0 + PI * 2, 46)
    ring([[68, RING + 8], [68, 236]], c.wall)
    solidRing(o, 0, 0, 68, 70, RING, RING + 14, 48, wrapped(g0, g1))
    ring([[68, 236], [66, 237.5], [65.4, 241], [67.6, 243]], c.pale)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * PI * 2 + PI / 16
      const at = (b: number, r: number): Point => [cos(b) * r, sin(b) * r]
      const deg = (b: number) => (b * 180) / PI - 90
      const near = (b: number) => { const v = ((b - (g0 + g1) / 2) % (PI * 2) + PI * 3) % (PI * 2) - PI; return abs(v) < 0.16 }
      for (const b of [a - 0.045, a + 0.045]) if (!near(b)) { turnedBox(o, ...at(b, 67.4), 3.6, 1.4, RING, 228, c.pale, deg(b)); turnedBox(o, ...at(b, 67.2), 4.4, 1.8, 228, 236, c.gold, deg(b)) }
      const b = a + PI / 16
      const w = (x: number, y: number, d: number): Corner => [cos(b) * (67.7 - d) - sin(b) * x, y, sin(b) * (67.7 - d) + cos(b) * x]
      o.quad(w(-6.4, 188, 0), w(6.4, 188, 0), w(6.4, 222, 0), w(-6.4, 222, 0), c.gold, true); o.quad(w(-5, 190, 0.2), w(5, 190, 0.2), w(5, 220, 0.2), w(-5, 220, 0.2), c.day, true)
      for (const x of [-1.7, 1.7]) o.bar(w(x, 190, 0.4), w(x, 220, 0.4), 0.35, c.trim)
      for (const y of [200, 210]) o.bar(w(-5, y, 0.4), w(5, y, 0.4), 0.35, c.trim)
    }
    const fields = [c.sky, c.rose, c.gold, c.sky, c.sea, c.gold, c.sky]
    bowl(o, 0, 0, INNER, { ribs: 16, c: c.pale, rib: c.gold, field: (j, i) => (i % 2 ? fields[j] : fields[(j + 2) % 7]), from: PI / 16 - 0.043 })
    turnedOn(o, 0, 0, [[13, 340], [13, 352]], 24, c.pale, { inside: true, inked: [0] })
    o.m.flat(arc(0, 0, 13, 0, PI * 2, 24).slice(0, -1), 352, c.day, true)

    // ---------- the canopy in the middle: four pillars of bronze that turn, and what they carry ----------
    for (const [i, a] of [[0, 27], [1, 24.5], [2, 22]] as const) o.slab(-a, a, -a, a, FLOOR + i * 0.7, FLOOR + 0.7 + i * 0.7, c.pale, c.trim)
    const base = FLOOR + 2.1
    o.slab(-8, 8, -3.4, 3.4, base, base + 3.6, c.pale, c.wall)
    for (const [u, w] of [[-15, -15], [15, -15], [15, 15], [-15, 15]] as Point[]) {
      o.box(u, w, 7, 7, base, base + 8, c.pale, true); o.box(u, w, 7.8, 7.8, base + 8, base + 9, c.trim)
      twisted(o, u, w, { r: 2.5, low: base + 9, high: 54, turns: 3.5, c: c.bronze, trim: c.gold, rows: 36, n: 9 })
      o.box(u, w, 6.4, 6.4, 54, 56, c.gold); o.box(u, w, 6, 6, 56, 62, c.bronze); o.box(u, w, 7.6, 7.6, 62, 63.4, c.gold)
      // four arms that meet over the middle
      const arm = (t: number): Corner => { const g = t * PI * 0.5; return [u * (1 - 0.86 * (1 - cos(g))) * 1, 63.4 + 23 * sin(g), w * (1 - 0.86 * (1 - cos(g)))] }
      for (let j = 0; j < 7; j++) o.bar(arm(j / 7), arm((j + 1) / 7), 2 - j * 0.12, j % 2 ? c.bronze : c.gold)
    }
    for (const [u, w, a, b] of [[0, -15, 24, 2.6], [0, 15, 24, 2.6], [-15, 0, 2.6, 24], [15, 0, 2.6, 24]]) {
      o.box(u, w, a, b, 57.4, 62.4, c.bronze); o.box(u, w, a, b + (a > b ? 0.6 : 0), 62.4, 63.4, c.gold)
      // cloth of bronze, cut in points
      for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6 - 0.5; const [e, f] = a > b ? [t * 24, w] : [u, t * 24]; const v = (d: number, y: number): Corner => (a > b ? [e + d, y, f + Math.sign(w) * 1.5] : [e + Math.sign(u) * 1.5, y, f + d]); k.s.triangles([v(-1.9, 57.4), v(1.9, 57.4), v(1.2, 53.6), v(-1.9, 57.4), v(1.2, 53.6), v(-1.2, 53.6)].map((z) => o.c(...z)), i % 2 ? c.gold : c.bronze); k.s.line(...[v(-1.9, 57.4), v(-1.2, 53.6), v(1.2, 53.6), v(1.9, 57.4)].map((z) => o.c(...z))) }
    }
    o.m.flat([[-15, -15], [15, -15], [15, 15], [-15, 15]], 61, c.deep, true)
    turnedOn(o, 0, 0, [[3.4, 84], [3.4, 86.4], [2, 88], [2.6, 90], [0, 93]], 12, c.gold)

    // ---------- the porch ----------
    const [pz0, pz1, pw] = [396, 434, 118]
    o.lay([[-pw, pz0], [pw, pz0], [pw, 446], [-pw, 446]], y, c.floor)
    for (let i = -3; i <= 3; i++) board(i * 33.5, 415, 14, 14, i % 2 ? c.rose : c.grey)
    for (const [u0, u1] of [[-pw, -92], [92, pw]]) m.wall(o.foot(u1, pz0, u0, pz0, 6), FLOOR - 1, 66, null, coat)
    m.vault([o.p(-pw, pz0), o.p(pw, pz0), o.p(-pw, pz1), o.p(pw, pz1)], [44, 44], 17, c.pale, 10)
    for (let i = -6; i <= 6; i++) { const u = i * 17; k.s.line(...Array.from({ length: 11 }, (_, j): Corner => { const e = (j / 10) * PI; return o.c(u, 44 + sin(e) * 16.9, 415 - cos(e) * 18.9) })) }
    o.box(0, pz0 + 0.8, pw * 2, 1.6, 40, 44, c.gold); o.box(0, pz1 - 0.8, pw * 2, 1.6, 40, 44, c.gold)
    for (const u of [-108, -62, -47, -13, 13, 47, 62, 108]) { o.box(u, pz0 + 0.5, 5, 1, FLOOR, 40, c.pale); if (u) o.box(Math.sign(u) * (abs(u) === 13 ? 17 : abs(u) === 47 ? 50 : abs(u) === 62 ? 84 : 112), pz1 - 0.5, 5, 1, FLOOR, 40, c.pale) }
    for (const f of [-1, 1]) {
      const z = TOWER.at[1]
      for (const [a, b, l] of [[pz0, z - 4, 0], [z - 4, z + 4, f > 0 ? 9 : 0], [z + 4, pz1, 0]]) m.toward(o.p(pw * f, a), o.p(pw * f, b), l, 62, c.wall, [-f, 0])
      for (const [a, b] of f > 0 ? [[pz0, z - 4], [z + 4, pz1]] : [[pz0, pz1]]) k.solid([[pw * f, a], [pw * f + f * 4, a], [pw * f + f * 4, b], [pw * f, b]], -1, 62)
      for (const w of [z - 4.6, z + 4.6]) o.box(pw * f - f * 0.5, w, 1, 1.2, FLOOR, 9.8, c.gold); o.box(pw * f - f * 0.5, z, 1, 10.4, 9, 10.2, c.gold)
    }
    for (const u of [-67, -34, 0, 34, 67]) { o.bar([u, 60.5, 415], [u, 46, 415], 0.2, c.dark); turnedOn(o, u, 415, [[0.2, 46], [2.2, 44.4], [2.2, 42], [0, 40.4]], 8, c.lamp) }
  })
}
/** What one walks on in there, and in front of it. */
const floor: Draw = (k, s, fine) => {
  const c = PAINT(s)
  const o = new Site(k, [0, 0], 0, fine)
  const all: Point[] = [[-24, -252], ...NORTH, [WIDE, 388], [WIDE, FRONT], [-WIDE, FRONT], [-WIDE, 388], ...flip(NORTH)]
  if (fine) k.solid(all, -1, FLOOR)
  // the terrace, and the steps down to the square
  const h = STEPS.half(STEPS.from)
  o.slab(-WIDE, WIDE, FRONT - 1, 456, -DOWN - 6, FLOOR, c.paving, c.stone); o.slab(-h, h, 456, STEPS.from, -DOWN - 6, FLOOR, c.paving, c.stone)
  flights(o, STEPS.half, STEPS.from, STEPS.to, FLOOR, -DOWN + FLOOR, 3, 26, c.light, c.trim)
  for (const f of [-1, 1]) {
    // a low wall down both sides of them
    const line: Corner[] = [[f * h, FLOOR, STEPS.from], [f * STEPS.half(STEPS.to), FLOOR - DOWN, STEPS.to]]
    for (const d of [0, 2.4]) o.quad([line[0][0] + f * d, line[0][1] - 40, line[0][2]], [line[1][0] + f * d, line[1][1] - 6, line[1][2]], [line[1][0] + f * d, line[1][1] + 3, line[1][2]], [line[0][0] + f * d, line[0][1] + 3, line[0][2]], c.stone, fine)
    o.quad([line[0][0], line[0][1] + 3, line[0][2]], [line[1][0], line[1][1] + 3, line[1][2]], [line[1][0] + f * 2.4, line[1][1] + 3, line[1][2]], [line[0][0] + f * 2.4, line[0][1] + 3, line[0][2]], c.light)
  }
}

// ---------- the square ----------
const SQUARE = 1056
const ROUND = 107 // how far the middles of its two arms are apart from its own
const SPAN = (74 * PI) / 180
const curve = (f: 1 | -1): Draw => (k, s, fine) => {
  const c = PAINT(s)
  const o = new Site(k, [f * 200, SQUARE], 0, fine)
  const mid = (ROUND - 200) * f
  const n = 36
  const rows = [221, 236, 258, 273].map((r) => arc(mid, 0, r, f > 0 ? -SPAN : PI - SPAN, f > 0 ? SPAN : PI + SPAN, n))
  colonnade(o, rows, { r: 2.5, low: 1.4, high: 42, top: 50, rail: 4.4, shaft: c.face, stone: c.light, roof: c.tilesOld })
  // three steps under them
  strip(o, arc(mid, 0, 214, f > 0 ? -SPAN - 0.02 : PI - SPAN - 0.02, f > 0 ? SPAN + 0.02 : PI + SPAN + 0.02, n), arc(mid, 0, 280, f > 0 ? -SPAN - 0.02 : PI - SPAN - 0.02, f > 0 ? SPAN + 0.02 : PI + SPAN + 0.02, n), -0.5, 1.4, c.light, { top: c.paving, solid: true, under: false })
  // seventy of them on each side, looking at whoever comes
  const on = arc(mid, 0, 218, f > 0 ? -SPAN : PI - SPAN, f > 0 ? SPAN : PI + SPAN, 69)
  on.forEach(([u, w], i) => { const turn = (Math.atan2(-w, mid - u) * 180) / PI - 90; if (fine) turnedBox(o, u, w, 2.6, 2.6, 50, 54.6, c.light, turn); figure(o, u, w, fine ? 54.6 : 50, fine ? 10.4 : 15, turn, c.light, abs((i * 0.377) % 1)) })
}
/** The long corridor between an arm of the square and the front of the church. */
const wing = (f: 1 | -1): Draw => (k, s, fine) => {
  const c = PAINT(s)
  const o = new Site(k, [f * 190, 640], 0, fine)
  const q: Point[] = [[171, 792], [196, 446], [226, 446], [203, 796]].map(([x, z]): Point => [f * x - f * 190, z - 640])
  const line = f > 0 ? q : q.toReversed()
  giantWall(o, line, { low: -1, order: 38, cornice: 44, attic: 53, each: 24, wide: 4, out: 0.9, wall: c.stone, stone: c.light, glass: c.pane, shade: c.sunk, rows: [[0.2, 0.62]] }, true)
  o.lay(q, 53, c.tilesOld)
  k.solid(q.map((v) => o.p(...v)), -1, 53)
}
const middle: Draw = (k, s, fine) => {
  const c = PAINT(s)
  const o = new Site(k, [0, SQUARE], 0, fine)
  const dark = made('rubble', '#a39a96', { size: 2, wear: 1 })
  const y = 0.35
  // paving: dark stones, with lines of pale ones that all lead to the middle
  const n = fine ? 28 : 12
  const rim: Point[] = [...arc(ROUND, 0, 214, -SPAN, SPAN, n), ...arc(-ROUND, 0, 214, PI - SPAN, PI + SPAN, n)]
  o.lay(rim, y, dark)
  o.lay([[-160, -206], [160, -206], [152, STEPS.to - SQUARE - 4], [-152, STEPS.to - SQUARE - 4]], y - 0.04, dark)
  const line = (a: Point, b: Point, half: number, d = 0.05) => { const [p, q] = [beside([a, b], half), beside([a, b], -half)]; o.lay([p[0], p[1], q[1], q[0]], y + d, c.paving); if (fine) for (const l of [p, q]) k.s.line(...l.map(([u, w]) => o.c(u, y + d, w))) }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + PI / 8; const [ca, sa] = [cos(a), sin(a)]; const far = abs(ca) > 0.6 ? 290 : 218; line([ca * 52, sa * 52], [ca * far, sa * far], 2.4) }
  for (const f of [-1, 1]) { line([f * 52, 0], [f * 306, 0], 2.4); line([0, f * 52], [0, f * 210], 2.4) }
  const loop = (r: number, half: number) => turnedOn(o, 0, 0, [[r - half, y + 0.06], [r + half, y + 0.06]], fine ? 48 : 12, c.paving, { inked: fine ? [0, 1] : [] })
  loop(50, 3)
  for (const w of [-250, -310, -370]) line([-150, w], [150, w], 1.8)
  line([0, -210], [0, -402], 1.8)
  // the obelisk came from Egypt, and has had nothing written on it since
  for (const [a, y0, y1] of [[17, 0, 1], [14.5, 1, 2], [12, 2, 3]]) o.slab(-a, a, -a, a, y0, y1, c.light)
  o.box(0, 0, 17, 17, 3, 6, c.light, true); o.box(0, 0, 14, 14, 6, 21, c.rose, true); o.box(0, 0, 16.6, 16.6, 21, 23.4, c.light, true); o.box(0, 0, 11.4, 11.4, 23.4, 29, c.rose)
  const sq = (a: number, h: number): Corner[] => ([[-a, -a], [a, -a], [a, a], [-a, a]] as Point[]).map(([u, w]) => o.c(u, h, w))
  for (const [u, w] of [[-3.4, -3.4], [3.4, -3.4], [3.4, 3.4], [-3.4, 3.4]]) o.box(u, w, 1.6, 1.6, 29, 30.6, c.bronze)
  k.loft([sq(4.5, 30.6), sq(3, 108), sq(0.05, 114)], c.rose)
  o.bar([0, 113, 0], [0, 125, 0], 0.8, c.bronze); o.bar([-2.6, 121, 0], [2.6, 121, 0], 0.7, c.bronze)
  // sixteen posts around it
  if (fine) for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; const [u, w] = [cos(a) * 27, sin(a) * 27]; turnedOn(o, u, w, [[1.1, 0], [0.9, 3], [1.1, 3.3], [0, 4.4]], 7, c.granite); k.solid([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => o.p(u + p, w + q)), 0, 4) }
  // two fountains, as far to one side as to the other
  for (const f of [-1, 1]) {
    const u = f * 194
    const m = fine ? 24 : 8
    turnedOn(o, u, 0, [[27, 0], [27, 2.6], [24.6, 2.6], [24.6, 1.8]], m, c.light, { inked: fine ? [1, 2] : [] }); o.lay(arc(u, 0, 24.6, 0, PI * 2, m).slice(0, -1), 2, c.water)
    turnedOn(o, u, 0, [[7, 1], [5, 3], [3.6, 8], [4.6, 13], [15, 16.4], [15.4, 17.4]], m, c.light, { inked: fine ? [4, 5] : [] }); o.lay(arc(u, 0, 15, 0, PI * 2, m).slice(0, -1), 17, c.water)
    turnedOn(o, u, 0, [[2.6, 17], [2, 22], [7, 26], [7.2, 26.6], [3, 27.6], [0, 30]], fine ? 14 : 6, c.light, { inked: fine ? [3] : [] })
    if (fine) for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; const q = (t: number): Corner => [u + cos(a) * (2 + t * 17), 29 + t * 9 - t * t * 35, sin(a) * (2 + t * 17)]; for (let j = 0; j < 4; j++) o.bar(q(j / 4), q((j + 1) / 4), 0.35, new T.Color('#dff1f2')) }
    solidRing(o, u, 0, 0, 27, -1, 2.6, 14); solidRing(o, u, 0, 0, 7, 0, 26, 8)
  }
}

// ---------- the palace, the long galleries and the gardens ----------
const houses = (all: [u: number, w: number, a: number, b: number, high: number, storeys: number, turn: number, paint?: 'ochre' | 'peach' | 'cream'][]): Draw => (k, s, fine) => {
  const coats = { ochre: made('plaster', '#e6bd78', { size: 3, wear: 0 }), peach: made('plaster', '#dfa780', { size: 3, wear: 0 }), cream: made('plaster', '#efdfbd', { size: 3, wear: 0 }) }
  for (const [u, w, a, b, high, storeys, turn, paint = 'ochre'] of all) {
    const o = new Site(k, [u, w], turn, fine)
    o.house(0, 0, a, b, high, coats[paint], s, { storeys, low: -46, pitch: 0.3, shutters: false, bays: [max(1, Math.round(a / 15)), max(1, Math.round(b / 15))] })
    if (fine) continue
    // from far away a dark spot for every second window
    for (const [long, off, side] of [[a, b / 2, 0], [b, a / 2, 1]] as const) for (const f of [-1, 1]) for (let i = 0, n = max(1, Math.round(long / 30)); i < n; i++) for (let j = 0; j < storeys; j++) {
      const [t, y, d] = [((i + 0.5) / n - 0.5) * long, ((j + 0.35) * high) / storeys, f * (off + 0.4)]
      const v = (x: number, z: number): Corner => (side ? [d, z, t + x] : [t + x, z, d])
      o.quad(v(-2.2, y), v(2.2, y), v(2.2, y + (high / storeys) * 0.4), v(-2.2, y + (high / storeys) * 0.4), s.glass)
    }
  }
}
/** The chapel next to the church is as plain from outside as it is famous for the rest of it. */
const chapel: Draw = (k, s, fine) => {
  const c = PAINT(s)
  const o = new Site(k, [277, 289], 0, fine)
  o.box(0, 0, 62, 146, -40, 66, c.brickPale, true)
  for (const f of [-1, 1]) for (let i = 0; i < 6; i++) { const w = -61 + i * 24.4; o.box(f * 32, w, 3, 5, -40, 62, c.brick); if (i < 5) o.quad([f * 31.3, 38, w + 7], [f * 31.3, 38, w + 17], [f * 31.3, 56, w + 17], [f * 31.3, 56, w + 7], c.pane, fine) }
  o.box(0, 0, 66, 150, 64, 67, c.trim)
  o.roof(33, -73, 73, 67, 80, c.tiles, 1.5, c.trim)
  // the round tower at the corner of the palace
  const t = new Site(k, [562, 893], 0, fine)
  turnedOn(t, 0, 0, [[50, -46], [43, 10], [42, 60], [45, 63], [45, 68], [42, 68], [42, 64]], fine ? 24 : 10, c.brickPale, { inked: fine ? [1, 2, 3, 4] : [] })
  t.lay(arc(0, 0, 42, 0, PI * 2, 20).slice(0, -1), 64, c.terrace)
  solidRing(t, 0, 0, 0, 46, -46, 66, 12)
}
/** Along the road to the river, two and two: an obelisk with a lamp on it. */
const lamps: Draw = (k, s, fine) => {
  const c = PAINT(s)
  const lamp = new T.Color(5, 0, 0)
  for (let i = 0; i < 14; i++) for (const f of [-1, 1]) {
    const o = new Site(k, [f * (47 - i * 1.4), 1722 + i * 93], 0, fine)
    o.box(0, 0, 5.4, 5.4, -4, 4.6, c.light, true); if (fine) o.box(0, 0, 6.2, 6.2, 4.6, 5.2, c.light)
    k.loft([[1.5, 5.2], [0.9, 22]].map(([a, y]) => ([[-a, -a], [a, -a], [a, a], [-a, a]] as Point[]).map(([u, w]) => o.c(u, y, w))), c.light, fine)
    o.box(0, 0, 2.6, 2.6, 22, 25, lamp); if (fine) { o.box(0, 0, 3.2, 3.2, 25, 25.6, c.iron); o.k.cone(...o.p(0, 0), 1.7, 25.6, 28, c.iron, 4) }
  }
}
const gardens: Draw = (k, _s, fine) => {
  for (const [x, z, h] of [[-300, -240, 52], [-330, -160, 46], [-290, -80, 50], [300, -240, 48], [330, -170, 54], [360, -90, 46], [330, 60, 50], [150, -330, 52], [-120, -340, 50], [20, -330, 46], [-360, 40, 44]]) pine(k, x, z, h, h * 0.42, fine)
  for (const [x, z, h] of [[-300, 200, 40], [-300, 230, 44], [-300, 260, 38], [-300, 290, 42], [90, -310, 40], [-60, -310, 42], [280, -40, 38], [290, 10, 42]]) cypress(k, x, z, h, fine)
}

export const PETERS: Place = {
  pads: PADS,
  decks: [{ line: [[0, STEPS.from - 1], [0, STEPS.to]], half: STEPS.half(STEPS.to) + 1, high: [FLOOR, FLOOR], steps: true }],
  pieces: [
    { at: [0, 100], reach: 330, draw: [walls, dome, between, front, tower, floor], tall: true },
    { at: [0, 100], reach: 330, draw: [nave], near: 420, inner: true },
    { at: [ROUND, SQUARE], reach: 280, draw: [curve(1)], tall: true },
    { at: [-ROUND, SQUARE], reach: 280, draw: [curve(-1)], tall: true },
    { at: [0, 930], reach: 320, draw: [middle, wing(1), wing(-1)], tall: true },
    { at: [470, 640], reach: 280, draw: [houses([[506, 776, 160, 160, 104, 5, -22], [395, 640, 60, 190, 92, 5, -22], [300, 690, 70, 220, 84, 5, -22], [540, 610, 150, 60, 76, 4, -4, 'cream'], [250, 540, 70, 120, 74, 4, -10, 'peach']]), chapel] },
    { at: [930, 340], reach: 640, near: 380, draw: [houses([[640, 212, 560, 50, 62, 3, -1.5], [1220, 200, 600, 50, 62, 3, -1.5], [740, 510, 520, 48, 62, 3, -2, 'cream'], [1262, 490, 524, 48, 62, 3, -2, 'cream'], [935, 360, 46, 250, 58, 3, -1, 'peach'], [1070, 356, 40, 250, 58, 3, -1, 'peach'], [1540, 340, 60, 300, 70, 3, -1, 'peach'], [395, 330, 60, 110, 88, 4, -8, 'peach']])] },
    { at: [0, 2330], reach: 640, draw: [lamps], near: 300 },
    { at: [0, -100], reach: 380, draw: [gardens], near: 500 },
  ],
}
