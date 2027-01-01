/**
 * The cathedral of Milan, from public measurements, in feet. 0, 0 is under the tower in the middle, u goes to the south and w to the front,
 * over the square. It is made of bays of the same size. Nobody holy is drawn and nobody works here: whoever stands on a spire is a figure
 * in stone and has no name.
 */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { made } from '@/engine/paint/finishes'
import { Site } from '@/scene/earth/roman/parts'
import { type Corner, roomPaint } from '@/engine/paint/solid'
import { board, buttress, crest, cross, facing, type Face, flyer, gather, girth, lights, ogive, type Opening, pier, pierced, ribs, spire, sweep } from './gothic'
import { arc, domeLine, figure, hoop, pendentives, solidRing, spiral, turnedOn } from './kit'
import { type Draw, indoors } from './pieces'

const { cos, sin, PI, abs, round } = Math
/** From one pier to the next. */
const B = 31.5
export const FLOOR = 3
/** How high the three roofs are that one can walk on. */
export const ROOFS = [86, 112, 158] as const
const [T1, T2, T3] = ROOFS
/** The stairs up to the first roof, on the north side. Two more lead from there to the next: where they are, and from where to where they climb. */
export const TOWER = { at: [-109, 80] as Point, r: 7.5, post: 1 }
export const FLIGHTS = [{ u: [-73, -66.6], w: [250, 295], y: [T1, T2] }, { u: [-43, -36.6], w: [300, 230], y: [T2, T3] }] as const
/** Where the wall ends that one sees from the square. */
const FRONT = 330
const BACK = 318
const APSE: Point[] = [[36, -94.5], [18, -125.7], [-18, -125.7], [-36, -94.5]]
/** Lines of piers along the nave. */
const NAVE = [94.5, 126, 157.5, 189, 220.5, 252, 283.5]
const flip = (q: Point[]): Point[] => q.map(([u, w]): Point => [-u, w]).toReversed()

const PAINT = () => ({ stone: new T.Color('#eee9e6'), face: new T.Color('#f3efec'), light: new T.Color('#fcfaf7'), trim: new T.Color('#ddd5d3'), shade: new T.Color('#c5bcc0'), pane: new T.Color('#5c6478'), roof: made('ashlar', '#e6dfda', { size: 3, wear: 0 }), step: new T.Color('#d8c8bd'), gold: new T.Color('#e2b24a'), bronze: new T.Color('#5f7d6d'), dark: new T.Color('#57483f') })
type Coat = ReturnType<typeof PAINT>
const win = (half: number, foot: number, spring: number, rise: number, at?: number): Opening => ({ half, foot, spring, rise, at })
const AISLE = win(6.6, 22, 50, 13)
const CHOIR = win(14, 20, 70, 24)
const ARM = win(9.5, 32, 100, 19)

/** A wall over a roof: what one sees of it, and what one can't get through. */
function rise(o: Site, a: Point, b: Point, low: number, high: number, { stone: c, light }: Coat, skip: [number, number, number, number][] = []): Face {
  const f = facing(a, b)
  o.quad(f.at(0, low), f.at(f.long, low), f.at(f.long, high), f.at(0, high), c, o.fine)
  if (low > 0) ribs(o, f, 0.6, f.long - 0.6, low, high - 1, 5.2, light, skip)
  if (o.fine) o.k.solid([f.p(0), f.p(f.long), f.p(f.long, -2), f.p(0, -2)].map((q) => o.p(...q)), low, high)
  return f
}

// ---------- outside ----------
/** One wall down to the ground, with a tall window in it. */
function wall(o: Site, c: Coat, a: Point, b: Point, high: number, hole: Opening | null, many = 3) {
  const f = facing(a, b)
  if (!o.fine) { rise(o, a, b, -2, high, c); if (hole) lights(o, f, hole, { many, pane: () => c.pane, stone: c.light, d: 0.4 }); return f }
  pierced(o, a, b, 2.7, -2, high, hole, { front: c.stone, jamb: c.trim })
  if (hole) lights(o, f, hole, { many, rows: 2, pane: () => c.pane, stone: c.light, d: -2.4, bar: 0.7 })
  { const at = hole?.at ?? f.long / 2; ribs(o, f, 4.4, f.long - 4.4, 18.6, high - 8, 4, c.light, hole ? [[at - hole.half - 1.4, at + hole.half + 1.4, hole.foot - 2, hole.spring + hole.rise + 2]] : []) }
  // a foot, a line under the windows, and little arches that hang under the edge of the roof
  board(o, f, 0, f.long, -2, 6, c.trim, { d: 1.2 }); board(o, f, 0, f.long, 17, 18.4, c.light, { d: 0.8, inked: true }); board(o, f, 0, f.long, high - 3, high, c.light, { d: 1.2, inked: true })
  const n = round(f.long / 4.2)
  for (let i = 0; i < n; i++) o.k.s.triangles([f.at((i / n) * f.long, high - 3, 0.6), f.at(((i + 0.5) / n) * f.long, high - 7.2, 0.6), f.at(((i + 1) / n) * f.long, high - 3, 0.6)].map((q) => o.c(...q)), c.light)
  return f
}
export const walls: Draw = (k, _s, fine) => {
  const c = PAINT()
  const o = new Site(k, [0, 0], 0, fine)
  for (const s of [1, -1]) {
    /** Two spots of the south side, or the same on the north side, the other way around. */
    const on = (a: Point, b: Point): [Point, Point] => (s > 0 ? [a, b] : [[-b[0], b[1]], [-a[0], a[1]]])
    // down to the ground
    const lines = [BACK, ...NAVE.toReversed(), 70]
    for (let i = 0; i + 1 < lines.length; i++) { const long = lines[i] - lines[i + 1]; const mid = i === 0 ? long - B / 2 : i === lines.length - 2 ? B / 2 : long / 2; wall(o, c, ...on([100, lines[i]], [100, lines[i + 1]]), T1, { ...AISLE, at: s > 0 ? mid : long - mid }) }
    wall(o, c, ...on([100, 70], [133, 70]), T2, AISLE)
    wall(o, c, ...on([133, 70], [133, 36]), T2, null); wall(o, c, ...on([133, 36], [133, -36]), T3, ARM, 4); wall(o, c, ...on([133, -36], [133, -70]), T2, null)
    wall(o, c, ...on([133, -70], [98, -70]), T2, AISLE); wall(o, c, ...on([98, -70], [98, -132]), T1, win(5, 26, 44, 9)); wall(o, c, ...on([98, -132], [74, -132]), T1, null)
    wall(o, c, ...on([74, -132], [28, -175]), T2, CHOIR, 6)
    // over the first roof, and over the second
    const up = (f: Face, mids: number[], y: number, h: number) => { for (const t of mids) if (fine) { const q = win(3.4, y, y + h * 0.55, h * 0.45, t); lights(o, f, q, { many: 2, pane: () => c.pane, stone: c.light, d: 0.15, head: false, bar: 0.5 }); board(o, f, t - 4.4, t + 4.4, y - 1.2, y - 0.2, c.light, { d: 0.9, inked: true }) } }
    const mids = [78.75, ...NAVE.map((w) => w + B / 2)].map((w) => (s > 0 ? BACK - w : w - 70))
    const gap = (all: number[], y: number, h: number) => all.map((t): [number, number, number, number] => [t - 4.6, t + 4.6, y - 1.2, y + h + 1.5])
    const side = rise(o, ...on([66, BACK], [66, 70]), T1, T2, c, gap(mids, T1 + 7, 13))
    up(side, mids.filter((t) => s > 0 || t < 170 || t > 236), T1 + 7, 13)
    rise(o, ...on([66, -70], [66, -132]), T1, T2, c)
    const over = [47.25, 78.75, ...NAVE.map((w) => w + B / 2)].map((w) => (s > 0 ? BACK - w : w - 36))
    const high = rise(o, ...on([36, BACK], [36, 36]), T2, T3, c, gap(over, T2 + 12, 24))
    up(high, over, T2 + 12, 24)
    for (const [a, b] of [[[36, 36], [133, 36]], [[133, -36], [36, -36]]] as [Point, Point][]) { const at = [0.2, 0.52, 0.83].map((t) => t * 97); up(rise(o, ...on(a, b), T2, T3, c, gap(at, T2 + 12, 24)), at, T2 + 12, 24) }
    rise(o, ...on([36, -36], APSE[0]), T2, T3, c); rise(o, ...on(APSE[0], APSE[1]), T2, T3, c)
    // the roofs
    const floor = (q: Point[], y: number) => { const p = s > 0 ? q : flip(q); o.lay(p, y, c.roof); if (fine) k.solid(p.map((v) => o.p(...v)), y - 2, y) }
    floor([[66, 70], [100, 70], [100, BACK], [66, BACK]], T1); floor([[66, -132], [98, -132], [98, -70], [66, -70]], T1)
    floor([[36, 36], [66, 36], [66, BACK], [36, BACK]], T2); floor([[66, 36], [133, 36], [133, 70], [66, 70]], T2); floor([[66, -70], [133, -70], [133, -36], [66, -36]], T2); floor([[36, -94.5], [66, -94.5], [66, -36], [36, -36]], T2)
    floor([[36, -94.5], [18, -125.7], [0, -125.7], [0, -175], [28, -175], [74, -132], [66, -132], [66, -94.5]], T2)
    floor([[0, 36], [36, 36], [36, BACK], [0, BACK]], T3); floor([[31, -36], [133, -36], [133, 36], [31, 36]], T3); floor([[0, 31], [31, 31], [31, 36], [0, 36]], T3); floor([[0, -36], [31, -36], [31, -31], [0, -31]], T3); floor([[0, -125.7], [18, -125.7], [36, -94.5], [36, -36], [0, -36]], T3)
    // the edges of them, and the ways through where the stairs come up
    const edge = (line: Point[], y: number, gaps: [number, number][] = []) => crest(o, line.map(([u, w]): Point => [u * s, w]), y, y + 4.6, { c: c.light, gaps: s < 0 ? gaps : [], each: y === T3 ? 5.8 : 6.6 })
    edge([[99, BACK], [99, 70]], T1, [[BACK - 85, BACK - 75]]); edge([[97, -70], [97, -131], [74, -131]], T1)
    edge([[65, BACK], [65, 69], [132, 69], [132, 37]], T2, [[BACK - 303, BACK - 295]]); edge([[132, -37], [132, -69], [65, -69], [65, -131], [73, -131], [28, -174], [0, -174]], T2)
    edge([[35, BACK], [35, 35], [132, 35], [132, -35], [35, -35], [35, -94.5], [17.5, -124.8], [0, -124.8]], T3, [[BACK - 230, BACK - 223]])
  }
  // the end of the choir
  wall(o, c, [28, -175], [-28, -175], T2, CHOIR, 6); rise(o, APSE[1], APSE[2], T2, T3, c)
}

/** What holds the walls, and what stands on it. */
export const forest: Draw = (k, _s, fine) => {
  const c = PAINT()
  const o = new Site(k, [0, 0], 0, fine)
  const stand = (u: number, w: number, r: number, low: number, high: number, turn: number, tall = 6) => { spire(o, u, w, { r, low, high, c: c.stone, trim: c.light, tall, turn }); if (fine) { const q = r * 1.1; k.solid(([[-q, -q], [q, -q], [q, q], [-q, q]] as Point[]).map(([a, b]) => o.p(u + a, w + b)), low, low + 18) } }
  /** One of them before a wall that looks to an angle, with a spire on it. */
  const hold = (u: number, w: number, a: number, high: number, tip: number, wide = 6.4, out = 7) => {
    const [du, dw] = [cos(a), sin(a)]
    // a wall that looks there, just long enough for it
    const f = facing([u + dw * 10, w - du * 10], [u - dw * 10, w + du * 10])
    const g = f.p(10, 1)
    const right = (g[0] - u) * du + (g[1] - w) * dw > 0 ? f : facing([u - dw * 10, w + du * 10], [u + dw * 10, w - du * 10])
    buttress(o, right, 10, { wide, out, low: -2, high, steps: 4, c: c.stone, trim: c.light })
    if (fine) { const [x, z] = right.p(10, out * 0.9 + 0.7); figure(o, x, z, high * 0.36, 7.5, (Math.atan2(du, dw) * -180) / PI, c.light, abs(sin(u + w))); board(o, right, 10 - 2, 10 + 2, high * 0.36 - 1.6, high * 0.36, c.light, { d: out + 1.4, inked: true }) }
    const [x, z] = right.p(10, out * 0.3)
    stand(x, z, 2, high, tip, (Math.atan2(dw, du) * 180) / PI)
  }
  for (const s of [1, -1]) {
    const face = s > 0 ? 0 : PI
    for (const w of [...NAVE]) {
      hold(s * 100, w, face, T1, T1 + 46)
      stand(s * 64.5, w, 1.8, T2, T2 + 47, 0); stand(s * 34.6, w, 1.6, T3, T3 + 44, 0, 5.6)
      flyer(o, [s * 101, T1 + 19, w], [s * 66, T1 + 25.4, w], { deep: 2, thick: 2.2, c: c.stone, trim: c.light })
      flyer(o, [s * 65, T2 + 31, w], [s * 36, T3 - 3, w], { deep: 2, thick: 2, c: c.stone, trim: c.light })
    }
    for (const w of [-70, 70]) { hold(s * 133, w, face, T2, T2 + 44); stand(s * 99, w, 1.9, T2, T2 + 42, 0) }
    for (const w of [-36, 36]) { hold(s * 133, w, face, T3, T3 + 44, 6, 6.4); for (const u of [36, 66, 98]) stand(s * (u - (u < 40 ? 1.4 : 0)), w * 0.965, 1.6, T3, T3 + (u < 40 ? 48 : 40), 0, 5.6) }
    for (const w of [-70, 70]) stand(s * 65, w * 0.98, 1.8, T2, T2 + 44, 0)
    hold(s * 98, -101, face, T1, T1 + 40); hold(s * 98, -132, s > 0 ? -PI / 4 : (-PI * 3) / 4, T1, T1 + 42)
    hold(s * 74, -132, s > 0 ? -0.55 : PI + 0.55, T2, T2 + 48, 7, 9); hold(s * 28, -175, s > 0 ? -1.2 : PI + 1.2, T2, T2 + 50, 7, 9)
    stand(s * 35, -94.5, 1.7, T3, T3 + 44, 0); stand(s * 17.5, -124.8, 1.7, T3, T3 + 44, 30 * s)
    flyer(o, [s * 73, T2 + 26, -132], [s * 34, T3 - 4, -98], { deep: 2, thick: 2, c: c.stone, trim: c.light }); flyer(o, [s * 28, T2 + 26, -174], [s * 18, T3 - 4, -126], { deep: 2, thick: 2, c: c.stone, trim: c.light })
  }
}

/** The tower over the middle, and the highest spire of them all, with somebody in gold on it. */
export const middle: Draw = (k, _s, fine) => {
  const c = PAINT()
  const o = new Site(k, [0, 0], 0, fine)
  const ring = (r: number, y: number): Corner[] => Array.from({ length: 8 }, (_, i): Corner => { const a = PI / 8 + (i / 8) * PI * 2; return o.c(cos(a) * r, y, sin(a) * r) })
  const at = (i: number, r: number): Point => { const a = PI / 8 + (i / 8) * PI * 2; return [cos(a) * r, sin(a) * r] }
  if (fine) k.solid(Array.from({ length: 8 }, (_, i) => o.p(...at(i, 34))), T3, 206)
  for (let i = 0; i < 8; i++) {
    const f = facing(at(i + 1, 34), at(i, 34))
    o.quad(f.at(0, T3), f.at(f.long, T3), f.at(f.long, 200), f.at(0, 200), c.stone, fine)
    for (const t of [0.3, 0.7]) if (fine) lights(o, f, win(3.6, 168, 186, 7, f.long * t), { many: 2, rows: 2, pane: () => c.pane, stone: c.light, d: 0.2, head: false }); else board(o, f, f.long * t - 3, f.long * t + 3, 168, 191, c.pane, { d: 0.3, sides: false })
    if (fine) { board(o, f, -0.4, f.long + 0.4, 198, 200.4, c.light, { d: 1.3, inked: true }); crest(o, [at(i + 1, 34.6), at(i, 34.6)], 200, 205, { c: c.light, solid: false, each: 5 }) }
    const [u, w] = at(i, 34)
    spire(o, u, w, { r: 2.1, low: T3, high: 246, c: c.stone, trim: c.light, tall: 6, turn: 22.5 + i * 45 })
    // from each of them an arch leans on the needle in the middle
    const [p, q] = at(i, 8)
    flyer(o, [u * 0.96, 214, w * 0.96], [p, 252, q], { deep: 2.4, thick: 1.8, c: c.stone, trim: c.light })
    if (fine) spire(o, ...at(i, 15), { r: 1.2, low: 214, high: 272, c: c.stone, trim: c.light, small: false, turn: 22.5 + i * 45 })
  }
  k.loft([ring(34, 200), ring(12, 208)], c.roof, false)
  k.loft([ring(8.6, 206), ring(7.6, 254)], c.stone, fine)
  k.loft([ring(10, 254), ring(10, 256.5)], c.light, fine)
  k.loft([ring(5.8, 256.5), ring(1.1, 343)], c.stone, fine)
  if (!fine) return void o.box(0, 0, 3, 3, 343, 356, c.gold)
  for (let i = 0; i < 8; i++) {
    const f = facing(at(i + 1, 8), at(i, 8)); board(o, f, f.long * 0.24, f.long * 0.76, 214, 246, c.shade, { d: 0.2, sides: false, inked: true })
    crest(o, [at(i + 1, 9.6), at(i, 9.6)], 256.5, 260.5, { c: c.light, solid: false, each: 4 })
    spire(o, ...at(i, 9.4), { r: 0.9, low: 254, high: 282, c: c.light, trim: c.light, small: false, turn: 22.5 + i * 45 })
    for (const y of [278, 296, 314, 330]) { const r = 5.8 - ((y - 256.5) / 86.5) * 4.7; const [a, b, d] = [at(i, r), at(i, r * 1.55 + 0.4), at(i + 0.35, r)]; k.s.triangles([o.c(a[0], y, a[1]), o.c(b[0], y + 2, b[1]), o.c(d[0], y + 2.6, d[1])], c.light) }
  }
  hoop(o, 0, 0, 0.6, 2, 341.6, 343, 8, c.light)
  figure(o, 0, 0, 343, 13, 0, c.gold, 0.9)
  o.bar([3.4, 341.6, 0.6], [3.4, 361, 0.6], 0.3, c.gold)
}

// ---------- the front ----------
/** How high its edge is there: it goes up to the middle. */
const slope = (u: number) => { const a = abs(u); return a <= 31.5 ? 185 - (a / 31.5) * 24 : a <= 66 ? 152 - ((a - 31.5) / 34.5) * 22 : 122 - ((a - 66) / 41) * 20 }
const DOORS = [{ u: 0, hole: win(8, FLOOR, 21, 8) }, ...[1, -1].flatMap((s) => [{ u: s * 48.75, hole: win(5.6, FLOOR, 15, 5.6) }, { u: s * 85, hole: win(5.2, FLOOR, 14, 5.2) }])]
const PANES = [win(12.5, 66, 108, 21), win(7.6, 58, 86, 13), win(7.2, 46, 66, 11)]
const CLOSED = 80
export const front: Draw = (k, _s, fine) => {
  const c = PAINT()
  const o = new Site(k, [0, 0], 0, fine)
  const all = facing([-107, FRONT], [107, FRONT])
  const HEAD = 44
  for (const { u, hole } of DOORS) {
    const [a, b] = u === 0 ? [-31.5, 31.5] : abs(u) < 60 ? [abs(u) - 17.25, abs(u) + 17.25].map((v) => v * Math.sign(u)).toSorted((p, q) => p - q) : (u > 0 ? [66, 107] : [-107, -66])
    const at = u - a
    pierced(o, [a, FRONT], [b, FRONT], 14.4, -2, HEAD, { ...hole, at }, { front: c.face, jamb: c.trim }, { n: 10 })
    const f = facing([a, FRONT], [b, FRONT])
    const cut = u === 0 ? [a, 0, b] : [a, b]
    for (let i = 0; i + 1 < cut.length; i++) {
      const [p, q] = [cut[i], cut[i + 1]]
      // the slope of one field, just inside of it
      const [y0, y1] = [slope(p + 0.01), slope(q - 0.01)]
      const v = (x: number, y: number, w: number): Corner => [x, y, w]
      o.quad(v(p, HEAD, FRONT), v(q, HEAD, FRONT), v(q, y1, FRONT), v(p, y0, FRONT), c.face)
      const low = abs(u) < 32 ? T3 : abs(u) < 60 ? T2 : T1
      o.quad(v(q, low, BACK), v(p, low, BACK), v(p, y0, BACK), v(q, y1, BACK), c.stone); o.quad(v(p, y0, FRONT + 1), v(q, y1, FRONT + 1), v(q, y1, BACK), v(p, y0, BACK), c.light)
      if (fine) k.solid(([[p, BACK], [q, BACK], [q, FRONT], [p, FRONT]] as Point[]).map((r) => o.p(...r)), HEAD, Math.min(y0, y1))
      const up = [p, q].map((x) => [Math.min(p, q) === x ? y0 : y1, x])
      for (const [y, x] of up) if (abs(x) > 1) o.quad(v(x, low, FRONT), v(x, low, BACK), v(x, y, BACK), v(x, y, FRONT), c.stone)
      if (!fine) continue
      k.s.line(o.c(p, y0, FRONT + 1), o.c(q, y1, FRONT + 1))
      const n = round(abs(q - p) / 5.6)
      for (let j = 0; j < n; j++) { const t = (j + 0.5) / n; const [x, y] = [p + (q - p) * t, y0 + (y1 - y0) * t]; spire(o, x, FRONT - 1, { r: 0.75, low: y - 1.5, high: y + 13, c: c.light, trim: c.light, small: false }) }
      // thin ribs of marble all over it, that end in points under the edge
      for (let j = 0; j <= n; j++) { const x = p + ((q - p) * j) / n; const top = y0 + ((y1 - y0) * j) / n - 5; const r = PANES[u === 0 ? 0 : abs(u) < 60 ? 1 : 2]; const near = abs(x - u) < r.half + 2.4; const from = near ? r.spring + r.rise + 4 : HEAD; if (top - from > 4 && abs(x) > 0.5) board(o, all, x + 107 - 0.35, x + 107 + 0.35, from, top, c.light, { d: 0.6, inked: true, ends: false, sides: false }) }
    }
    // the window over the door
    const pane = { ...PANES[u === 0 ? 0 : abs(u) < 60 ? 1 : 2], at }
    if (fine) board(o, f, at - pane.half - 1.6, at + pane.half + 1.6, pane.foot - 2.4, pane.foot, c.light, { d: 2, inked: true })
    lights(o, f, pane, { many: u === 0 ? 5 : 3, rows: 3, pane: () => c.pane, stone: c.light, d: 0.3, bar: 0.8 })
    if (!fine) { board(o, f, at - hole.half, at + hole.half, 0, hole.spring + hole.rise * 0.7, c.dark, { d: 0.4, sides: false }); continue }
    k.s.line(...Array.from({ length: 13 }, (_, i): Corner => { const x = (i / 12) * (pane.half + 1) * 2; return o.c(u - pane.half - 1 + x, pane.spring + ogive(x, pane.half + 1, pane.rise + 1.4), FRONT + 0.2) }))
    { const h = hole.half + 5; ribs(o, f, 5, f.long - 5, 4, HEAD, 4.4, c.light, [[at - h, at + h, 4, hole.spring + hole.rise + 5 + h * 0.62]]) }
    // the door has a frame and a gable, and those on the outside are shut
    const [h, y] = [hole.half + 1, hole.spring + hole.rise + 2]
    for (const s of [-1, 1]) { board(o, f, at + s * (h + 1.6) - 1.4, at + s * (h + 1.6) + 1.4, 0, y, c.light, { d: 1.6, inked: true }); k.solid([f.p(at + s * (h + 1.6) - 1.4), f.p(at + s * (h + 1.6) + 1.4), f.p(at + s * (h + 1.6) + 1.4, 1.6), f.p(at + s * (h + 1.6) - 1.4, 1.6)].map((q) => o.p(...q)), 0, y) }
    board(o, f, at - h - 3.6, at + h + 3.6, y, y + 2.4, c.light, { d: 2.4, inked: true })
    const tip = y + 2.4 + h * 0.62
    k.s.triangles([f.at(at - h - 3.6, y + 2.4, 1.4), f.at(at + h + 3.6, y + 2.4, 1.4), f.at(at, tip, 1.4)].map((q) => o.c(...q)), c.trim)
    for (const s of [-1, 1]) o.bar([u + s * (h + 3.8), y + 2.8, FRONT + 1.6], [u, tip + 0.4, FRONT + 1.6], 1.3, c.light)
    if (abs(u) > CLOSED) {
      board(o, f, at - hole.half, at + hole.half, FLOOR, hole.spring, c.bronze, { d: -4, sides: false, inked: true }); board(o, f, at - hole.half, at + hole.half, hole.spring, hole.spring + hole.rise, c.shade, { d: -4.1, sides: false })
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) board(o, f, at + s * hole.half * 0.5 - 1.8, at + s * hole.half * 0.5 + 1.8, FLOOR + 1 + i * 3.4, FLOOR + 3.6 + i * 3.4, c.dark, { d: -3.8, sides: false, inked: true })
      k.solid([f.p(at - hole.half, -4), f.p(at + hole.half, -4), f.p(at + hole.half, -10), f.p(at - hole.half, -10)].map((q) => o.p(...q)), 0, 24)
    }
  }
  for (const s of [-1, 1]) for (const [u, high] of [[31.5, 166], [66, 138], [103.5, 112]]) {
    buttress(o, all, 107 + s * u, { wide: 7.6, out: 7, low: -2, high, steps: 6, c: c.face, trim: c.light })
    spire(o, s * u, FRONT + 2, { r: 2.4, low: high, high: high + 44, c: c.stone, trim: c.light, tall: 6.4 })
    if (fine) for (const y of [26, 50]) { figure(o, s * u, FRONT + 7.6, y, 7.4, 0, c.light, abs(sin(u * y))); board(o, all, 107 + s * u - 2.2, 107 + s * u + 2.2, y - 1.7, y, c.light, { d: 9, inked: true }) }
  }
  spire(o, 0, FRONT - 2, { r: 1.7, low: 184, high: 216, c: c.stone, trim: c.light, tall: 6 })
  // the steps
  const [e, d] = [113, 340]
  o.slab(-e, e, FRONT - 15, d, -4, FLOOR, c.roof, c.trim)
  o.steps(-e, e, d, FLOOR, 0.1, c.light, 1.7, c.trim)
}

// ---------- the ways up ----------
/** Straight stairs along w, on something level. */
function stairway(o: Site, c: Coat, [u0, u1]: readonly [number, number], [w0, w1]: readonly [number, number], [y0, y1]: readonly [number, number]) {
  const n = round((y1 - y0) / 0.72)
  const [h, d] = [(y1 - y0) / n, (w1 - w0) / n]
  const f = Math.sign(d)
  for (let i = 0; i < n; i++) {
    const [a, b, y] = [w0 + d * i, w0 + d * (i + 1), y0 + h * (i + 1)]
    o.k.solid([[u0, a], [u1, a], [u1, b], [u0, b]].map(([u, w]) => o.p(u, w)), y0 - 0.5, y)
    o.k.solid([[u0 - 0.5, a], [u0, a], [u0, b], [u0 - 0.5, b]].map(([u, w]) => o.p(u, w)), y0 - 0.5, y + 3.4)
    o.lay([[u0, a], [u1, a], [u1, b], [u0, b]], y, c.step)
    o.quad([f > 0 ? u1 : u0, y - h, a], [f > 0 ? u0 : u1, y - h, a], [f > 0 ? u0 : u1, y, a], [f > 0 ? u1 : u0, y, a], c.light)
    o.k.s.line(o.c(u0, y, a), o.c(u1, y, a))
  }
  // the wall on its open side, with a rail that goes up with it
  const v = (w: number, y: number, u = u0 - 0.5): Corner => [u, y, w]
  o.quad(v(w0, y0), v(w1, y0), v(w1, y1 + 3.2), v(w0, y0 + 3.2), c.stone, true); o.quad(v(w0, y0, u0), v(w1, y1, u0), v(w1, y1 + 3.2, u0), v(w0, y0 + 3.2, u0), c.stone)
  o.quad(v(w0, y0 + 3.2, u0 - 0.8), v(w1, y1 + 3.2, u0 - 0.8), v(w1, y1 + 3.2, u0 + 0.3), v(w0, y0 + 3.2, u0 + 0.3), c.light, true)
}
export const ways: Draw = (k, _s, fine) => {
  const c = PAINT()
  const o = new Site(k, [0, 0], 0, fine)
  const [u, w] = TOWER.at
  const R = TOWER.r + 1
  if (!fine) return turnedOn(o, u, w, [[R, -2], [R, 100], [0, 122]], 8, c.stone)
  // round, with a door to the front at its foot, and one to the roof
  const [door, out] = [[PI / 2 - 0.42, PI / 2 + 0.42], [PI * 2 - 0.42, PI * 2 + 0.42]] as [number, number][]
  const shell = (from: number, to: number, low: number, high: number) => { for (const [r, inside] of [[R, false], [TOWER.r, true]] as const) turnedOn(o, u, w, [[r, low], [r, high]], round((to - from) * 4), inside ? c.trim : c.stone, { from, to, inside, inked: [0, 1] }) }
  shell(door[1], door[0] + PI * 2, -1, 9); shell(0, PI * 2, 9, T1); shell(out[1] - PI * 2, out[0], T1, T1 + 8.4); shell(0, PI * 2, T1 + 8.4, 98)
  solidRing(o, u, w, TOWER.r, R, -1, 8.4, 24, [door]); solidRing(o, u, w, TOWER.r, R, 8.4, T1, 24); solidRing(o, u, w, TOWER.r, R, T1, 98, 24, [[0, 0.42], [PI * 2 - 0.42, PI * 2]])
  for (const [[a, b], y0, y1] of [[door, 0, 9], [out, T1, T1 + 8.4]] as [[number, number], number, number][]) for (const g of [a, b]) { const p = (r: number, y: number): Corner => [u + cos(g) * r, y, w + sin(g) * r]; o.quad(p(TOWER.r, y0), p(R, y0), p(R, y1), p(TOWER.r, y1), c.light, true) }
  for (const y of [9, 34, 60, T1 - 2, 97]) hoop(o, u, w, R, R + 0.7, y, y + 1.4, 20, c.light)
  turnedOn(o, u, w, [[R + 0.6, 98.4], [4, 112], [0, 132]], 12, c.light, { inked: [0, 1], ribs: true })
  o.lay(arc(u, w, TOWER.r, 0, PI * 2, 16).slice(0, -1), 0.5, c.step); k.solid(arc(u, w, R, 0, PI * 2, 12).slice(0, -1).map((q) => o.p(...q)), -1, 0.5)
  o.slab(u - 3, u + 3, w + TOWER.r - 1, w + TOWER.r + 3, -1, 0.5, c.step, c.trim)
  indoors(k, 0.8, 0, () => {
    const turns = PI * 12 - PI / 2
    spiral(o, u, w, { r: TOWER.r, post: TOWER.post, low: 0.5, high: T1, from: PI / 2, run: (turns / 119) * ((TOWER.r + TOWER.post) / 2), stone: c.trim, tread: c.step })
    for (let i = 0; i < 12; i++) { const a = 1 + i * 2.3; o.box(u + cos(a) * 7.1, w + sin(a) * 7.1, 0.7, 0.7, 7 + i * 7, 7.9 + i * 7, roomPaint('#ffe2a0')) }
  })
  // the landing at the end of them, and the few feet over to the roof
  const land = [[u, w] as Point, ...arc(u, w, TOWER.r, 0, 0.62, 3)]
  o.shape(land, T1 - 1, T1, c.step); o.slab(u + TOWER.r - 0.4, -98.6, w - 3.6, w + 3.6, T1 - 1.4, T1, c.step, c.light)
  { const p = (r: number): Point => [u + cos(0.66) * r, w + sin(0.66) * r]; const f = facing(p(0.6), p(TOWER.r)); board(o, f, 0, f.long, T1 - 1, T1 + 3.4, c.light, { d: 0.25, from: -0.25, inked: true }); k.solid([f.p(0, 0.3), f.p(f.long, 0.3), f.p(f.long, -0.3), f.p(0, -0.3)].map((q) => o.p(...q)), T1 - 1, T1 + 4) }
  // up to the second roof, and up to the third
  const [one, two] = FLIGHTS
  stairway(o, c, one.u, one.w, one.y); o.slab(one.u[0] - 0.5, -65, one.w[1], 303.4, T1, T2, c.step, c.stone); crest(o, [[one.u[0], one.w[1]], [one.u[0], 303], [-66.6, 303]], T2, T2 + 4.6, { c: c.light, each: 4 })
  stairway(o, c, two.u, two.w, two.y); o.slab(two.u[0] - 0.5, -35, 222.6, two.w[1], T2, T3, c.step, c.stone); crest(o, [[two.u[0], two.w[1]], [two.u[0], 223], [-36.6, 223]], T3, T3 + 4.6, { c: c.light, each: 4 })
}

// ---------- inside ----------
/** Colored glass without a picture in it: fields of light, like a carpet. */
const GLASS = ['#c8473f', '#3f6fb5', '#e2b24a', '#4a9a78', '#7a55a0', '#e58a4e', '#5fa9c9', '#f0dcae']
export const inside: Draw = (k, _s, fine) => {
  if (!fine) return
  const o = new Site(k, [0, 0])
  const p = (c: string) => new T.Color(c)
  const c = { wall: p('#dccfc3'), stone: p('#e6dace'), pale: p('#f3eae0'), web: p('#efe4d6'), rib: p('#cdbcae'), dark: p('#a99a92'), floor: made('ashlar', '#ece2d8', { size: 3, wear: 1 }), black: p('#5e5a66'), red: p('#b36a58'), wood: p('#8a5f3e'), gold: p('#dfb157'), day: roomPaint('#fff3d0'), lamp: roomPaint('#ffe09a') }
  const glass = GLASS.map(p)
  const pane = (seed: number) => (i: number, j: number) => glass[(seed * 5 + i * 3 + j * 2 + ((i * j) % 3)) % glass.length]
  const both = { front: c.wall, back: c.wall, jamb: c.stone }
  const out: { f: Face; hole: Opening; many: number; rows: number; seed: number }[] = []
  /** A wall towards the outside, a being to the left of whoever looks at it from in here. */
  const shut = (a: Point, b: Point, high: number, hole: Opening | null = null, many = 3, rows = 5) => { pierced(o, a, b, 2.8, FLOOR, high, hole, { front: c.wall, jamb: c.stone }); if (hole) out.push({ f: facing(a, b), hole, many, rows, seed: out.length }) }
  const V = { nave: [100, 47], inner: [78, 23], outer: [60, 18] } as const
  indoors(k, 1.3, 0, () => {
    // ---------- walls ----------
    for (const s of [1, -1]) {
      const on = (a: Point, b: Point): [Point, Point] => (s > 0 ? [a, b] : [[-b[0], b[1]], [-a[0], a[1]]])
      const shaft = (a: Point, b: Point, t: number, low: number, high: number, wide = 2.4) => { const f = facing(...on(a, b)); const x = s > 0 ? t : f.long - t; board(o, f, x - wide / 2, x + wide / 2, low, high, c.stone, { d: 1.3, inked: true }) }
      for (let i = 2; i < 10; i++) { shut(...on([94.5, i * B], [94.5, (i + 1) * B]), V.outer[0] + V.outer[1] + 1, AISLE); shaft([94.5, 63], [94.5, 315], (i - 2) * B, FLOOR, V.outer[0], 3) }
      shut(...on([127.5, 64.5], [94.5, 64.5]), 102, AISLE); shut(...on([66, -64.5], [94.5, -64.5]), 102); shut(...on([94.5, -64.5], [127.5, -64.5]), 102, AISLE)
      shut(...on([127.5, -64.5], [127.5, -31.5]), 102); shut(...on([127.5, -31.5], [127.5, 31.5]), 148, ARM, 4, 9); shut(...on([127.5, 31.5], [127.5, 64.5]), 102)
      shut(...on([66, -128], [66, -64.5]), 102)
      { const f = facing(...on([25.7, -169.5], [66, -128])); shut(...on([25.7, -169.5], [66, -128]), 102, { ...CHOIR, at: f.long / 2 }, 6, 8) }
      // ---------- arches between the aisles ----------
      const arch = (a: Point, b: Point, v: readonly [number, number], high: number, half: number) => pierced(o, ...on(a, b), 3, v[0], high, { half, foot: v[0], spring: v[0], rise: v[1] - 2 }, both, { n: 8 })
      for (const i of [1, 2, 3, 4, 5, 6, 7, 8, 9, -2, -3]) {
        arch([30, i * B], [30, (i + 1) * B], V.inner, 148, 12.4)
        if (i > 1) arch([61.5, i * B], [61.5, (i + 1) * B], V.outer, 102, 12.8)
        // a small window up there, and what goes up the wall to carry the vault
        const f = facing(...on([30, i * B], [30, (i + 1) * B])); out.push({ f, hole: win(3.4, 122, 135, 9, B / 2), many: 2, rows: 2, seed: i + 20 })
        shaft([30, i * B], [30, (i + 1) * B], 0, V.inner[0], V.nave[0])
      }
      for (const i of [1, 2, 3]) for (const e of [1, -1]) {
        const [a, b]: Point[] = [[i * B, 30 * e], [(i + 1) * B, 30 * e]]
        arch(...((e > 0 ? [b, a] : [a, b]) as [Point, Point]), V.inner, 148, 12.4)
        out.push({ f: facing(...on(...((e > 0 ? [b, a] : [a, b]) as [Point, Point]))), hole: win(3.4, 122, 135, 9, B / 2), many: 2, rows: 2, seed: i + 30 + e })
      }
      arch([94.5, 62], [63, 62], V.outer, 102, 12.8)
      // ---------- vaults ----------
      const x = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a])
      const bay = (u: [number, number], w: [number, number], [y, h]: readonly [number, number]) => cross(o, x(...u), w, y, h, c.web, c.rib, { wide: 1.2, key: c.gold })
      for (let i = 1; i < 10; i++) { bay([B, B * 2], [i * B, (i + 1) * B], V.inner); if (i > 1) bay([B * 2, 94.5], [i * B, (i + 1) * B], V.outer) }
      for (const [a, b] of [[B, B * 2], [B * 2, B * 3], [B * 3, 127.5]]) { bay([a, b], [-B, B], V.nave); girth(o, ...on([a, B], [a, -B]), ...V.nave, 2.4, c.rib); if (a > B) { bay([a, b], [B, 64.5], V.inner); bay([a, b], [-64.5, -B], V.inner) } }
      for (const i of [-2, -3]) bay([B, 66], [i * B, (i + 1) * B], V.inner)
      for (let i = 2; i < 10; i++) { girth(o, ...on([B, i * B], [B * 2, i * B]), ...V.inner, 2, c.rib, 6); if (i > 2) girth(o, ...on([B * 2, i * B], [94.5, i * B]), ...V.outer, 2, c.rib, 6) }
      // ---------- piers ----------
      const post = (u: number, w: number, r: number, high: number, head: number) => pier(o, u * s, w, { r, low: FLOOR, high, head, shaft: c.stone, stone: c.pale, dark: c.dark })
      for (let i = 1; i < 10; i++) { post(B, i * B, i === 1 ? 5.4 : 4.6, V.inner[0], 15); if (i > 1) post(B * 2, i * B, 4, V.outer[0], 11) }
      for (const w of [-1, -2, -3]) post(B, w * B, w === -1 ? 5.4 : 4.6, V.inner[0], 15)
      for (const u of [2, 3]) for (const w of [-B, B]) post(B * u, w, 4.6, V.inner[0], 15)
      post(B * 3, 63, 3.6, V.inner[0], 0); post(15.75, -121.8, 4.2, V.inner[0], 15)
    }
    for (let i = 1; i < 10; i++) { cross(o, [-B, B], [i * B, (i + 1) * B], ...V.nave, c.web, c.rib, { wide: 1.5, key: c.gold }); if (i > 1) girth(o, [-B, i * B], [B, i * B], ...V.nave, 2.6, c.rib) }
    for (const i of [-2, -3]) cross(o, [-B, B], [i * B, (i + 1) * B], ...V.nave, c.web, c.rib, { wide: 1.5, key: c.gold })
    // ---------- the end of the choir, and the walk behind it ----------
    const end: Point[] = [[B, -94.5], [15.75, -121.8], [-15.75, -121.8], [-B, -94.5]]
    for (let i = 0; i < 3; i++) pierced(o, end[i + 1], end[i], 2, V.inner[0], 148, { half: 12, foot: V.inner[0], spring: V.inner[0], rise: 21 }, both)
    gather(o, end, [0, -94.5], ...V.nave, c.web, c.rib)
    sweep(o, [[B, -94.5], [23.6, -108], [15.75, -121.8], [-15.75, -121.8], [-23.6, -108], [-B, -94.5]], [[66, -94.5], [66, -128], [25.7, -169.5], [-25.7, -169.5], [-66, -128], [-66, -94.5]], ...V.inner, c.web, c.rib)
    shut([-25.7, -169.5], [25.7, -169.5], 102, CHOIR, 6, 8)
    // ---------- the front from in here ----------
    for (const { u, hole } of DOORS) {
      const [a, b] = u === 0 ? [-31.5, 31.5] : abs(u) < 60 ? (u > 0 ? [31.5, 63] : [-63, -31.5]) : u > 0 ? [63, 94.5] : [-94.5, -63]
      const [y, w] = [u === 0 ? 148 : abs(u) < 60 ? 102 : 80, 315]
      const [q, r]: Point[] = [[b, w], [a, w]]
      pierced(o, q, r, 0.8, FLOOR, y, { ...hole, at: b - u }, { front: c.wall, jamb: c.stone })
      const glassy = PANES[u === 0 ? 0 : abs(u) < 60 ? 1 : 2]
      if (y > 90) out.push({ f: facing(q, r), hole: { ...glassy, at: b - u, spring: Math.min(glassy.spring, y - glassy.rise - 6) }, many: u === 0 ? 5 : 3, rows: 5, seed: 3 + round(abs(u)) })
      if (abs(u) > CLOSED) board(o, facing(q, r), b - u - hole.half, b - u + hole.half, FLOOR, hole.spring + hole.rise, c.wood, { d: -0.6, sides: false, inked: true })
    }
    // ---------- under the tower ----------
    pendentives(o, 0, 0, { half: B, side: B, spring: V.nave[0], rise: V.nave[1], r: 30, high: 160, c: c.web, arch: (f) => [f, ogive(B * (1 - f), B, V.nave[1]) / V.nave[1]] }, 8)
    turnedOn(o, 0, 0, [[30, 160], [31.4, 161.6], [31.4, 184], [30, 186]], 32, (j) => (j === 1 ? c.wall : c.gold), { inside: true, inked: [0, 1, 2, 3] })
    const line = domeLine(30, 186, 24, 4, 6)
    turnedOn(o, 0, 0, [...line, [0, 211]], 32, (_, i) => (i % 4 === 0 ? c.rib : c.web), { inside: true, ribs: true })
    // ---------- the floor ----------
    const y = FLOOR + 0.04
    for (const q of [[[-94.5, 63], [94.5, 63], [94.5, 316], [-94.5, 316]], [[-127.5, -64.5], [127.5, -64.5], [127.5, 63], [-127.5, 63]], [[-66, -128], [66, -128], [66, -64.5], [-66, -64.5]], [[-66, -128], [-25.7, -169.5], [25.7, -169.5], [66, -128]]] as Point[][]) o.lay(q, y, c.floor)
    const flat = (q: Point[], d: number, col: T.Color, inked = true) => { o.lay(q, y + d, col); if (inked) k.s.line(...[...q, q[0]].map(([a, b]) => o.c(a, y + d, b))) }
    for (let i = -2; i < 10; i++) for (let j = -4; j < 4; j++) {
      const [u, w] = [(j + 0.5) * B, (i + 0.5) * B]
      if (i > 1 && abs(u) > 94 || i < 0 && i > -3 && abs(u) > 126 || i < 0 && abs(u) < 31) continue
      const dia = (r: number): Point[] => [[u + r, w], [u, w + r], [u - r, w], [u, w - r]]
      flat(dia(12.5), 0.03, c.black); flat(dia(10.6), 0.05, c.floor, false); flat(arc(u, w, 5.6, 0, PI * 2, 12).slice(0, -1), 0.07, (i + j) & 1 ? c.red : c.black); flat(dia(3.6), 0.09, c.pale)
    }
    for (const [r, col, d] of [[25, c.black, 0.03], [23, c.floor, 0.05], [14, c.red, 0.07], [12, c.pale, 0.09], [6, c.black, 0.11]] as const) flat(arc(0, 0, r, 0, PI * 2, 8).slice(0, -1), d, col)
    // ---------- what stands in it ----------
    for (let i = 0; i < 3; i++) o.slab(-27 - (2 - i) * 1.4, 27 + (2 - i) * 1.4, -100, -38 + (2 - i) * 1.6, FLOOR - 1, FLOOR + 0.8 * (i + 1), i === 2 ? c.floor : c.stone, c.stone)
    const top = FLOOR + 2.4
    o.box(0, -62, 11, 4, top, top + 3, c.pale, true); o.box(0, -62, 12, 4.8, top + 3, top + 3.4, c.stone, true)
    for (const s of [-1, 1]) { o.box(s * 9, -62, 1, 1, top, top + 6, c.gold); o.box(s * 9, -62, 0.5, 0.5, top + 6, top + 7, c.lamp); for (const [d, h] of [[23, 3], [25.6, 5.4]]) o.box(s * d, -82, 1.6, 30, top, top + h, c.wood, true); o.box(s * 24.2, -82, 2.4, 30, top, top + 1.5, c.wood, true) }
    for (let i = 0; i < 24; i++) for (const s of [-1, 1]) {
      const w = 66 + i * 6.4
      o.box(s * 14, w, 18, 1.7, FLOOR + 1.3, FLOOR + 1.6, c.wood); o.box(s * 14, w + 0.9, 18, 0.3, FLOOR + 0.2, FLOOR + 3.1, c.wood)
      k.solid(([[s * 14 - 9, w - 0.9], [s * 14 + 9, w - 0.9], [s * 14 + 9, w + 1.1], [s * 14 - 9, w + 1.1]] as Point[]).map((q) => o.p(...q)), FLOOR, FLOOR + 3.1)
    }
    // rings of lamps that hang between the piers
    for (const s of [-1, 1]) for (const w of [110, 173, 236]) { const [u, h] = [s * 47, 34]; hoop(o, u, w, 3.6, 4.2, h, h + 0.6, 12, c.gold); o.bar([u, h, w], [u, 100, w], 0.18, c.black); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; o.box(u + cos(a) * 3.9, w + sin(a) * 3.9, 0.7, 0.7, h + 0.6, h + 1.7, c.lamp) } }
  })
  // the light is behind the glass, so it is brighter than any wall in here
  indoors(k, 1.75, 0, () => {
    for (const { f, hole, many, rows, seed } of out) lights(o, f, hole, { many, rows, pane: pane(seed), stone: c.dark, d: hole.half < 4 || f.p(0)[1] > 314 ? 0.12 : -2.6, bar: 0.6 })
    for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + PI / 8; const q = (s: number, y: number): Corner => [cos(a) * 30.4 - sin(a) * s, y, sin(a) * 30.4 + cos(a) * s]; o.quad(q(-3.4, 165), q(3.4, 165), q(3.4, 180), q(-3.4, 180), c.day, true) }
  })
}
/** What one stands on in there, whether one sees it or not. */
export const ground: Draw = (k, _s, fine) => {
  if (!fine) return
  const o = new Site(k, [0, 0])
  k.solid(([[-100, 70], [100, 70], [100, FRONT], [-100, FRONT]] as Point[]).map((q) => o.p(...q)), -2, FLOOR)
  k.solid(([[-133, -70], [133, -70], [133, 70], [-133, 70]] as Point[]).map((q) => o.p(...q)), -2, FLOOR)
  k.solid(([[-98, -132], [98, -132], [98, -70], [-98, -70]] as Point[]).map((q) => o.p(...q)), -2, FLOOR); k.solid(([[-74, -132], [-28, -175], [28, -175], [74, -132]] as Point[]).map((q) => o.p(...q)), -2, FLOOR)
}
