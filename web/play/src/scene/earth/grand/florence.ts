/**
 * The cathedral of Florence with its dome, the bell tower beside it and the baptistery before it, from public measurements, in feet.
 * 0, 0 is under the lantern, u goes to the south and w to the front. The rooms are painted in fields of color: nobody holy is drawn, and
 * whoever stands on the front is a figure in stone and has no name.
 */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { made } from '@/engine/paint/finishes'
import { Site } from '@/scene/earth/roman/parts'
import { type Corner, roomPaint } from '@/engine/paint/solid'
import { board, buttress, crest, cross, type Face, facing, gather, lancet, lights, type Opening, pierced, rose, spire } from './gothic'
import { arc, bowl, type Climb, crown, domeLine, figure, hoop, lantern, type Outline, reachOf, saddle, shell, shellStair, solidRing, spiral, stepsOf, strip, turnedOn, wrapped } from './kit'
import { bellTower, clad, course, eight } from './marble'
import { type Draw, indoors, type Place } from './pieces'

const { cos, sin, PI, abs, min, max, round } = Math
export const FLOOR = 2
/** The eight sides that carry the dome: how far their corners are, outside and inside. */
const [OUT, IN] = [93, 78.7]
const FLAT = cos(PI / 8)
/** The front, and the end of the nave at the dome. */
const [FRONT, BACK, MOUTH] = [353, 347.6, 86]
const BAY = 65
const [NAVE, AISLE] = [35, 70]
/** How high things are: the walls of the aisles, those of the nave, the edge under the drum, and where the dome begins. */
const [LOW, HIGH, EDGE, FOOT] = [100, 142, 130, 182]
export const OUTER: Outline = domeLine(OUT, FOOT, 110, 26, 12)
export const INNER: Outline = domeLine(78.5, FOOT, 90, 13, 7)
/** The stairs: round ones in the body between the nave and the north arm, then on between the two shells, with a walk around the inside where the dome begins. */
export const DOOR = (PI * 3) / 4
export const TOWER = { at: [cos(DOOR) * 97, sin(DOOR) * 97] as Point, r: 7.5, post: 1 }
const ENTRY = 96
export const RING = 178
export const TOP = 292
export const CLIMB: Climb = { low: ENTRY, high: TOP, from: DOOR, rests: [[RING, 12]], open: [{ from: ENTRY, to: ENTRY + 3, inner: false }, { from: RING, to: RING + 0.01, inner: true }], at: (y) => { const r1 = min(84.3, reachOf(OUTER, y + 7.6) * FLAT - 1.6); return [max(r1 - 5.4, reachOf(INNER, y) + 0.8), r1] } }
export const WAY = stepsOf(CLIMB).map((s) => ({ a: (s.a + s.b) / 2, r: (CLIMB.at(s.y)[0] + CLIMB.at(s.y)[1]) / 2, y: s.y }))
const LEVEL = WAY.filter((s) => s.y === RING)
export const GATE: [number, number] = [LEVEL[1].a - 0.02, LEVEL.at(-1)!.a + 0.02]
const LAST = WAY.at(-1)!.a + 0.03
/** The bell tower and the baptistery. */
const BELLS: Point = [109, 325]
export const FONT: Point = [6.5, 499.7]
const ROUND = 60 // to its corners

const PAINT = () => {
  const p = (c: string) => new T.Color(c)
  return { wall: p('#f3ecdf'), frame: p('#64826f'), accent: p('#dba597'), light: p('#fdf9ef'), pane: p('#55607a'), rough: made('ashlar', '#d9bf98', { size: 2, wear: 2 }), tiles: made('tiles', '#cb6b43', { size: 2, wear: 1 }), rib: p('#f7f0e2'), gold: p('#e2b24a'), bronze: p('#6d7b5c'), dark: p('#54463f'), step: p('#d9cfc0'), iron: p('#4a4550'), stone: made('ashlar', '#e4dccd', { size: 3, wear: 1 }) }
}
type Coat = ReturnType<typeof PAINT>
const spot = (r: number, a: number): Point => [cos(a) * r, sin(a) * r]
const pts = (o: Site, q: Point[]) => q.map((v) => o.p(...v))
/** A wall in marble, with a window in it or none. */
function wall(o: Site, c: Coat, a: Point, b: Point, low: number, high: number, holes: Opening[] = [], { wide = 8, tall = 14, many = 2, pane = c.pane } = {}): Face {
  const f = facing(a, b)
  board(o, f, 0, f.long, low, high, c.wall, { sides: false })
  for (const h of holes) {
    lights(o, f, h, { many, rows: many > 1 ? 2 : 1, pane: () => pane, stone: c.light, d: 0.3, bar: 0.6, head: many > 1 })
    if (!o.fine) continue
    const at = h.at ?? f.long / 2
    for (const s of [-1, 1]) board(o, f, at + s * (h.half + 1) - 0.8, at + s * (h.half + 1) + 0.8, h.foot - 1, h.spring, c.light, { d: 1, inked: true })
    board(o, f, at - h.half - 2.4, at + h.half + 2.4, h.foot - 2.4, h.foot - 1, c.light, { d: 1.6, inked: true })
    for (const s of [-1, 1]) o.bar(f.at(at + s * (h.half + 2), h.spring, 0.7), f.at(at, h.spring + h.rise + h.half * 0.9, 0.7), 1.1, c.light)
  }
  clad(o, f, 0, f.long, low, high, c, { wide, tall, skip: holes.map((h) => { const at = h.at ?? f.long / 2; return [at - h.half - 2.4, at + h.half + 2.4, h.foot - 2.4, h.spring + h.rise + h.half * 0.9] }) })
  return f
}
/** A round window in a frame, plain from outside. */
function eye(o: Site, f: Face, t: number, y: number, r: number, c: Coat) {
  const n = o.fine ? 20 : 8
  const at = (q: number, i: number, d: number): Corner => f.at(t + cos((i / n) * PI * 2) * q, y + sin((i / n) * PI * 2) * q, d)
  for (let i = 0; i < n; i++) { o.k.s.triangles([at(0, 0, 0.3), at(r, i, 0.3), at(r, i + 1, 0.3)].map((v) => o.c(...v)), c.pane); for (const [p, q, col, d] of o.fine ? [[r, r * 1.2, c.light, 0.9], [r * 1.2, r * 1.42, c.frame, 0.5]] as const : [[r, r * 1.3, c.light, 0.5]] as const) o.quad(at(p, i, d), at(q, i, d), at(q, i + 1, d), at(p, i + 1, d), col) }
  if (o.fine) for (const q of [r, r * 1.2, r * 1.42]) o.k.s.line(...Array.from({ length: n + 1 }, (_, i) => o.c(...at(q, i, 0.95))))
}

// ---------- outside ----------
export const nave: Draw = (k, _s, fine) => {
  const c = PAINT()
  const o = new Site(k, [0, 0], 0, fine)
  for (const s of [1, -1]) {
    const on = (a: Point, b: Point): [Point, Point] => (s > 0 ? [a, b] : [[-b[0], b[1]], [-a[0], a[1]]])
    const f = wall(o, c, ...on([AISLE, FRONT - 4], [AISLE, MOUTH]), -2, LOW, Array.from({ length: 8 }, (_, i) => ({ at: (FRONT - 4 - MOUTH) * ((i + 0.5) / 8), half: 4, foot: 30, spring: 58, rise: 8 })))
    if (fine) k.solid(pts(o, [f.p(0), f.p(f.long), f.p(f.long, -2), f.p(0, -2)]), -2, LOW)
    course(o, f, -2, 5, c.light, 1.6); course(o, f, 26, 27.6, c.light); course(o, f, LOW - 5, LOW - 3.4, c.accent, 0.8); course(o, f, LOW - 3.4, LOW + 1, c.light, 2)
    for (let i = 0; i <= 4; i++) buttress(o, f, max(3, min(f.long - 3, (f.long * i) / 4)), { wide: 5.4, out: 2.6, low: -2, high: LOW + 1, steps: 3, c: c.wall, trim: c.frame })
    // the lean roof over the aisle, the wall of the nave over that, with its round windows
    const [p, q] = on([AISLE + 1.6, FRONT - 4], [AISLE + 1.6, MOUTH]); const [r, t] = on([NAVE, FRONT - 4], [NAVE, MOUTH])
    o.quad([p[0], LOW + 1, p[1]], [q[0], LOW + 1, q[1]], [t[0], 117, t[1]], [r[0], 117, r[1]], c.tiles, fine)
    const g = facing(...on([NAVE, FRONT - 4], [NAVE, MOUTH - 4]))
    const mids = Array.from({ length: 4 }, (_, i) => (s > 0 ? FRONT - 4 - MOUTH - BAY * (i + 0.5) : BAY * (i + 0.5) + 4))
    board(o, g, 0, g.long, 116, HIGH, c.wall, { sides: false }); clad(o, g, 0, g.long, 118, HIGH - 4, c, { wide: 8, tall: 20, skip: mids.map((m) => [m - 8.4, m + 8.4, 118, 140]) })
    for (const m of mids) eye(o, g, m, 128.6, 5.4, c)
    course(o, g, HIGH - 4, HIGH, c.light, 2)
  }
  saddle(o, [0, MOUTH - 4], [0, FRONT - 3], NAVE + 2, HIGH, 158, c.tiles, c.wall)
}

/** One of the three arms, with a ring of chapels around it and half a dome on top. It looks along w; whoever puts it up turns it. */
const arm = (turn: number): Draw => (k, _s, fine) => {
  const c = PAINT()
  const o = new Site(k, [0, 0], turn, fine)
  const ring = (r: number, m = 96): Point[] => arc(0, m, r, 0, PI, 5)
  const chapels: Point[] = [[52, 84], ...ring(52), [-52, 84]]
  const upper: Point[] = [[44, 84], ...ring(44), [-44, 84]]
  for (let i = 0; i + 1 < chapels.length; i++) {
    const [a, b] = [chapels[i], chapels[i + 1]]
    const main = i > 0 && i < 6
    const f = wall(o, c, b, a, -2, 62, main ? [{ half: 3.6, foot: 24, spring: 42, rise: 7 }] : [])
    course(o, f, -2, 5, c.light, 1.4); course(o, f, 10.1, 11.5, c.light); course(o, f, 58, 63, c.light, 1.8)
    const [p, q] = [upper[i], upper[i + 1]]
    o.quad([a[0], 63, a[1]], [b[0], 63, b[1]], [q[0], 74, q[1]], [p[0], 74, p[1]], c.tiles, fine)
    const g = wall(o, c, q, p, 72, LOW, main ? [{ half: 3.2, foot: 78, spring: 86, rise: 5.4 }] : [], { tall: 11 })
    course(o, g, LOW - 3, LOW + 1, c.light, 1.8)
    if (i) { const [bu, bw] = [a[0], a[1] - 96]; const l = Math.hypot(bu, bw); const e = facing([a[0] + (bw / l) * 6, a[1] - (bu / l) * 6], [a[0] - (bw / l) * 6, a[1] + (bu / l) * 6]); const out = (e.p(6, 1)[0] - a[0]) * bu + (e.p(6, 1)[1] - a[1]) * bw > 0 ? e : facing(e.p(12), e.p(0)); buttress(o, out, 6, { wide: 5, out: 3, low: -2, high: 63, steps: 3, c: c.wall, trim: c.frame }) }
    if (fine) k.solid(pts(o, [a, b, [b[0] * 0.95, 96 + (b[1] - 96) * 0.95], [a[0] * 0.95, 96 + (a[1] - 96) * 0.95]]), -2, 62)
  }
  // half a dome with flat sides and light ribs
  const line = domeLine(45, LOW + 1, 32, 3, fine ? 6 : 3)
  turnedOn(o, 0, 96, line, 5, c.tiles, { from: 0, to: PI })
  for (const s of [-1, 1]) for (let j = 0; j + 1 < line.length; j++) o.quad([s * line[j][0], line[j][1], 96], [s * line[j][0], line[j][1], 84], [s * line[j + 1][0], line[j + 1][1], 84], [s * line[j + 1][0], line[j + 1][1], 96], c.tiles)
  for (let i = 0; i <= 5; i++) for (let j = 0; j + 1 < line.length; j++) { const a = (i / 5) * PI; const v = ([r, y]: [number, number]): Corner => [cos(a) * r, y + 0.4, 96 + sin(a) * r]; o.bar(v(line[j]), v(line[j + 1]), 1.5, c.rib) }
  turnedOn(o, 0, 95, [[2.6, 131], [2.6, 136], [0, 141]], fine ? 8 : 4, c.light)
}

/** The eight sides, the four small bodies between the arms, the drum and the dome. */
export const dome: Draw = (k, _s, fine) => {
  const c = PAINT()
  const o = new Site(k, [0, 0], 0, fine)
  const q = eight(0, 0, OUT)
  for (let i = 0; i < 8; i++) {
    // the side toward the nave is inside, up to the vault
    const hid = i === 1
    if (!hid) course(o, wall(o, c, q[(i + 1) % 8], q[i], i % 2 ? 111 : -2, EDGE - 3, [], { wide: 9, tall: 13 }), EDGE - 3, EDGE + 1, c.light, 2.6)
    const g = facing(q[(i + 1) % 8], q[i])
    // the drum: a round window in the middle of each side
    board(o, g, 0, g.long, hid ? 145 : EDGE, FOOT, c.wall, { sides: false }); if (!hid) eye(o, g, g.long / 2, 154, 9, c)
    clad(o, g, 3, g.long - 3, hid ? 146 : EDGE + 2, 176, c, { wide: 9.5, tall: 14.6, skip: hid ? [] : [[g.long / 2 - 13.5, g.long / 2 + 13.5, 140, 168]] })
    for (const t of [1.5, g.long - 1.5]) board(o, g, t - 1.5, t + 1.5, hid ? 145 : EDGE, 177, c.light, { d: 0.6, inked: fine })
    // only one side ever got the gallery that was meant for all of them
    if (i === 0) { board(o, g, -1, g.long + 1, 173, 183, c.light, { d: 3, inked: fine }); if (fine) for (let j = 0; j < 14; j++) { const t = ((j + 0.5) / 14) * g.long; const l = lancet(t, 1.6, 178.4, 1.6, 6); k.s.triangles(l.slice(1).flatMap(([p, y], m): Corner[] => [g.at(t, 174.4, 3.1), g.at(p, y, 3.1), g.at(...l[m], 3.1)]).map((v) => o.c(...v)), c.pane) } }
    else board(o, g, 0, g.long, 177, FOOT, c.rough, { d: 0.5, inked: fine })
  }
  shell(o, 0, 0, OUTER, { ribs: 8, sides: 1, wide: 5.4, out: 2.2, c: c.tiles, rib: c.rib, eyes: [[0.14, 1.7], [0.36, 1.6], [0.6, 1.5]], frame: c.rough, glass: c.dark, from: PI / 8 })
  crown(o, 0, 0, { r: [10, 24, 31], top: TOP, last: LAST, floor: c.stone, trim: c.light, rail: c.iron })
  lantern(o, 0, 0, { r: 11.5, low: TOP, high: 334, n: 8, wall: c.wall, stone: c.light, glass: c.pane, roof: c.light, ball: 4, gold: c.gold, cross: 9 })
  if (fine) {
    solidRing(o, 0, 0, 0, 12, TOP, 334, 12)
    // what holds the lantern: a scroll of stone at each corner
    for (let i = 0; i < 8; i++) { const a = PI / 8 + (i / 8) * PI * 2; const [d, e] = [spot(11, a), spot(17.5, a)]; const [nu, nw] = [-sin(a) * 0.8, cos(a) * 0.8]; for (const s of [-1, 1]) { const v = ([x, z]: Point, y: number): Corner => [x + nu * s, y, z + nw * s]; const l: [Point, number][] = [[e, TOP + 8], [spot(16.4, a), TOP + 13], [spot(13.4, a), TOP + 17], [d, TOP + 25]]; for (let j = 0; j < 3; j++) { o.quad(v(l[j][0], TOP + 8), v(l[j + 1][0], TOP + 8), v(l[j + 1][0], l[j + 1][1]), v(...l[j]), c.light); k.s.line(o.c(...v(...l[j])), o.c(...v(...l[j + 1]))) } o.quad(v(spot(13.6, a), TOP), v(e, TOP), v(e, TOP + 8), v(spot(13.6, a), TOP + 8), c.light, true) } turnedOn(o, ...spot(16.6, a), [[1.2, TOP], [1.2, TOP + 8]], 6, c.light) }
  }
  // the bodies at the corners: half round, with niches, under half a cone. The stairs begin in one of them
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + (i * PI) / 2
    const [u, w] = spot(97, a)
    const line = [spot(86, a - 0.27), ...arc(u, w, 23, a - PI / 2, a + PI / 2, 5), spot(86, a + 0.27)]
    const stairs = i === 1
    for (let j = 0; j + 1 < line.length; j++) {
      const way = stairs && j === 3
      if (way) pierced(o, line[j + 1], line[j], 13.8, -2, 14, { half: 2.9, foot: 0.3, spring: 6.4, rise: 2.9 }, { front: c.wall, jamb: c.light })
      const f = wall(o, c, line[j + 1], line[j], way ? 14 : -2, LOW, j && j < 6 ? [{ half: 3.2, foot: 56, spring: 78, rise: 4.4 }] : [], { wide: 7, tall: 14, many: 1, pane: c.accent })
      course(o, f, LOW - 4, LOW + 1, c.light, 1.8); course(o, f, 48, 50, c.light)
      if (!way) course(o, f, -2, 5, c.light, 1.4)
      if (fine && !way) k.solid(pts(o, [f.p(0), f.p(f.long), f.p(f.long, -2.6), f.p(0, -2.6)]), -2, LOW)
    }
    turnedOn(o, u, w, [[24.6, LOW + 1], [0, LOW + 17]], 5, c.tiles, { from: a - PI / 2, to: a + PI / 2, ribs: fine })
    if (fine && !stairs) k.solid(pts(o, line.slice(1, -1)), -2, LOW)
  }
}

const HOLES = [{ u: 0, half: 7, spring: 22, rise: 9 }, { u: 52, half: 5, spring: 17, rise: 7 }, { u: -52, half: 5, spring: 17, rise: 7 }].map(({ u, ...h }) => ({ u, hole: { ...h, foot: FLOOR } }))
export const front: Draw = (k, _s, fine) => {
  const c = PAINT()
  const o = new Site(k, [0, 0], 0, fine)
  for (const { u, hole } of HOLES) {
    const [a, b, top] = u ? [u - 17, u + 17, 108] : [-NAVE, NAVE, 148]
    const at = u - a
    const HEAD = 34
    pierced(o, [a, FRONT], [b, FRONT], FRONT - BACK, -2, HEAD, { ...hole, at }, { front: c.wall, jamb: c.accent }, { n: 10 })
    const f = facing([a, FRONT], [b, FRONT])
    board(o, f, 0, f.long, HEAD, top, c.wall, { sides: false })
    if (fine) k.solid(pts(o, [f.p(0), f.p(f.long), f.p(f.long, BACK - FRONT), f.p(0, BACK - FRONT)]), HEAD, top)
    o.quad(f.at(f.long, HEAD, -4), f.at(0, HEAD, -4), f.at(0, top, -4), f.at(f.long, top, -4), c.wall); o.lay([[a, FRONT - 4], [b, FRONT - 4], [b, FRONT], [a, FRONT]], top, c.light)
    const [y, r] = u ? [76, 7.6] : [110, 13]
    const gable = u ? 50 : 62
    clad(o, f, 5, f.long - 5, 3, top - 8, c, { wide: 5.6, tall: 10, skip: [[at - hole.half - 6, at + hole.half + 6, 0, gable], [at - r * 1.5, at + r * 1.5, y - r * 1.5, y + r * 1.5], ...(u ? [] : [[0, f.long, 72, 90]] as [number, number, number, number][])] })
    board(o, f, at - r * 1.4, at + r * 1.4, y - r * 1.4, y + r * 1.4, c.light, { d: 0.5, inked: true }); board(o, f, at - r * 1.26, at + r * 1.26, y - r * 1.26, y + r * 1.26, c.frame, { d: 0.55, sides: false, inked: true })
    rose(o, f, at, y, r, { petals: u ? 10 : 14, pane: () => c.pane, stone: c.light, d: 0.7 })
    course(o, f, top - 7, top - 5, c.accent, 1); course(o, f, top - 5, top, c.light, 2.4); crest(o, [[a, FRONT], [b, FRONT]], top, top + 5, { c: c.light, solid: false, each: 4.4 })
    // a frame and a tall gable around each door
    const h = hole.half + 1.4
    for (const s of [-1, 1]) { board(o, f, at + s * (h + 1.2) - 1.4, at + s * (h + 1.2) + 1.4, -1, hole.spring + 2, c.light, { d: 3, inked: fine }); if (fine) { const t = at + s * (h + 1.2); k.solid(pts(o, [f.p(t - 1.4), f.p(t + 1.4), f.p(t + 1.4, 3), f.p(t - 1.4, 3)]), -1, 24); spire(o, u + s * (h + 1.2), FRONT + 1.6, { r: 1, low: hole.spring + 2, high: gable - 2, c: c.light, trim: c.light, small: false }) } }
    if (!fine) { board(o, f, at - hole.half, at + hole.half, 0, hole.spring + hole.rise * 0.7, c.dark, { d: 0.3, sides: false }); continue }
    const line = lancet(at, hole.half + 1.4, hole.spring, hole.rise + 1.6, 10)
    // the field in the gable, over the arch
    for (let i = 0; i < 10; i++) { const tip = (t: number) => gable - (abs(t - at) / (h + 2)) * (gable - hole.spring - 2); o.quad(f.at(...line[i], 1.4), f.at(...line[i + 1], 1.4), f.at(line[i + 1][0], tip(line[i + 1][0]), 1.4), f.at(line[i][0], tip(line[i][0]), 1.4), c.accent) }
    k.s.line(...line.map(([t, v]) => o.c(...f.at(t, v, 1.45))))
    for (const s of [-1, 1]) o.bar(f.at(at + s * (h + 2.4), hole.spring + 2, 1.8), f.at(at, gable + 0.6, 1.8), 1.6, c.light)
    { const m = (gable + hole.spring + hole.rise) / 2; const q = (g: number, d: number): Corner => f.at(at + cos(g) * 2.6, m + sin(g) * 2.6, d); for (let i = 0; i < 12; i++) k.s.triangles([f.at(at, m, 1.6), q((i / 12) * PI * 2, 1.6), q(((i + 1) / 12) * PI * 2, 1.6)].map((v) => o.c(...v)), c.gold); k.s.line(...Array.from({ length: 13 }, (_, i) => o.c(...q((i / 12) * PI * 2, 1.62)))) }
    if (u) continue
    // a row of niches between the door and the round window, with somebody in each
    course(o, f, 72, 73.4, c.light, 2.4); course(o, f, 88, 90, c.light, 2.4)
    for (let i = 0; i < 9; i++) { const t = 7 + i * 7; lights(o, f, { at: t, half: 2.6, foot: 73.4, spring: 82, rise: 3.4 }, { many: 1, pane: () => c.frame, stone: c.light, d: 0.3, head: false }); figure(o, a + t, FRONT + 1.3, 73.4, 8.6, 0, c.light, (i * 0.37) % 1) }
  }
  // the four piers that divide it
  const all = facing([-80, FRONT], [80, FRONT])
  for (const s of [-1, 1]) for (const [u, high] of [[NAVE, 156], [AISLE, 114]]) {
    buttress(o, all, 80 + s * u, { wide: 9, out: 5, low: -2, high, steps: u === NAVE ? 6 : 5, c: c.wall, trim: c.frame })
    if (fine) figure(o, s * u, FRONT + 5.6, 48, 8, 0, c.light, abs(sin(u * s))); board(o, all, 80 + s * u - 2.4, 80 + s * u + 2.4, 46.4, 48, c.light, { d: 7.4, inked: fine })
    turnedOn(o, s * u, FRONT + 1, [[4.6, high], [5.4, high + 2], [0, high + 13]], fine ? 8 : 4, c.light, { ribs: fine })
    o.quad([s * (AISLE + 0.1), -2, FRONT - 4], [s * (AISLE + 0.1), -2, FRONT], [s * (AISLE + 0.1), 108, FRONT], [s * (AISLE + 0.1), 108, FRONT - 4], c.wall)
  }
  // the gable in the middle
  { const f = facing([-NAVE, FRONT], [NAVE, FRONT]); k.s.triangles([f.at(6, 153, 0), f.at(64, 153, 0), f.at(35, 172, 0)].map((v) => o.c(...v)), c.wall); k.s.triangles([f.at(64, 148, -4), f.at(6, 148, -4), f.at(35, 172, -4)].map((v) => o.c(...v)), c.wall); for (const s of [-1, 1]) o.bar([s * 31, 152, FRONT - 0.4], [0, 173, FRONT - 0.4], 2, c.light); eye(o, f, 35, 159.4, 3.4, c) }
  o.slab(-84, 84, BACK - 1, FRONT + 9, -3, FLOOR, c.stone, c.step); o.steps(-84, 84, FRONT + 9, FLOOR, 0.1, c.step, 1.6, c.step)
}
export const tower: Draw = (k, _s, fine) => {
  const o = new Site(k, [0, 0], 0, fine)
  bellTower(o, ...BELLS, { half: 21, post: 5.4, low: 0, storeys: [{ high: 42 }, { high: 86 }, { high: 134, windows: 2 }, { high: 182, windows: 2 }, { high: 256, windows: 1, lights: 3 }], out: 5, c: PAINT() })
}

// ---------- the baptistery ----------
const WAYS = [1, 3, 7] // its sides with a door: to the square on this side, to the north and to the south
export const font: Draw = (k, _s, fine) => {
  const c = PAINT()
  const o = new Site(k, FONT, 0, fine)
  const q = eight(0, 0, ROUND)
  for (let i = 0; i < 8; i++) {
    const [a, b] = [q[(i + 1) % 8], q[i]]
    const f = facing(a, b)
    const way = WAYS.includes(i) && i !== 1
    const gold = i === 5
    const m = f.long / 2
    pierced(o, a, b, 5, -2, 32, way ? { half: 4.4, foot: 1, spring: 13, rise: 4.4 } : null, { front: c.wall, jamb: c.light })
    board(o, f, 0, f.long, 32, 92, c.wall, { sides: false })
    if (fine) k.solid(pts(o, [f.p(0), f.p(f.long), f.p(f.long, -5), f.p(0, -5)]), 32, 92)
    course(o, f, -2, 3, c.light, 1.6); course(o, f, 30, 33, c.light, 2); course(o, f, 66, 69, c.light, 2); course(o, f, 89, 93, c.light, 2.6)
    const door: [number, number, number, number][] = way || gold ? [[m - 8, m + 8, 0, 24]] : []
    clad(o, f, 3, f.long - 3, 4, 29, c, { wide: 6.6, tall: 12, skip: door })
    if (gold || way) { for (const s of [-1, 1]) board(o, f, m + s * 6.4 - 1, m + s * 6.4 + 1, 1, 20, c.light, { d: 1.6, inked: fine }); board(o, f, m - 8.6, m + 8.6, 20, 22.6, c.light, { d: 2, inked: fine }) }
    // the famous doors are shut: ten fields in gold, and nothing on them but light
    if (gold) { board(o, f, m - 5.2, m + 5.2, 1, 19.6, c.bronze, { d: 0.4, inked: fine }); if (fine) for (let j = 0; j < 10; j++) { const [t, y] = [m + (j % 2 ? 2.5 : -2.5), 1.8 + (j >> 1) * 3.55]; board(o, f, t - 2, t + 2, y, y + 3.1, c.gold, { d: 0.7, from: 0.4, inked: true }); o.k.s.line(o.c(...f.at(t - 1.2, y + 0.7, 0.75)), o.c(...f.at(t + 1.2, y + 2.4, 0.75))) } }
    for (const t of [2, f.long / 3, (f.long * 2) / 3, f.long - 2]) for (const [y0, y1] of [[3, 30], [33, 58]]) board(o, f, t - 1.1, t + 1.1, y0, y1, c.frame, { d: 0.9, inked: fine })
    // three arches on each side, with a small window in each
    for (let j = 0; j < 3 && fine; j++) {
      const [t, r] = [f.long * ((j + 0.5) / 3), f.long / 6 - 1.2]
      const l = lancet(t, r, 56, r, 10); const g = lancet(t, r + 1.5, 56, r + 1.5, 10)
      for (let n = 0; n < 10; n++) o.quad(f.at(...l[n], 0.9), f.at(...g[n], 0.9), f.at(...g[n + 1], 0.9), f.at(...l[n + 1], 0.9), n % 2 ? c.light : c.frame, true)
      board(o, f, t - 3, t + 3, 39, 52, c.light, { d: 0.8, inked: true }); board(o, f, t - 1.8, t + 1.8, 40.4, 50.6, c.pane, { d: 0.9, sides: false, inked: true })
    }
    clad(o, f, 3, f.long - 3, 70, 88, c, { wide: 7, tall: 17 })
    // the roof has eight sides as well
    const [p, r] = [q[(i + 1) % 8], q[i]]
    const s = (v: Point, g: number, y: number): Corner => [v[0] * g, y, v[1] * g]
    o.quad(s(p, 1.04, 92), s(r, 1.04, 92), s(r, 0.13, 122), s(p, 0.13, 122), c.light, fine)
  }
  lantern(o, 0, 0, { r: 8, low: 121, high: 134, n: 8, wall: c.wall, stone: c.light, glass: c.pane, roof: c.light, ball: 1.8, gold: c.gold })
  // the choir at its back is square
  o.box(0, 60, 30, 14, -2, 42, c.wall, true); o.box(0, 60, 32, 16, 42, 45, c.light)
  for (const [a, b] of [[[-15, 67], [15, 67]], [[15, 67], [15, 53]], [[-15, 53], [-15, 67]]] as [Point, Point][]) { const f = facing(a, b); clad(o, f, 0, f.long, 0, 40, c, { wide: 7.5, tall: 13 }) }
  if (!fine) return
  const d = 60 * FLAT - 5
  k.solid(pts(o, eight(0, 0, ROUND)), -2, 1)
  for (const s of [-1, 1]) o.slab(s > 0 ? 55 : -60, s > 0 ? 60 : -55, -7, 7, -2, 0.5, c.stone, c.step)
  // ---------- inside: two rows of arches, and a ceiling in gold ----------
  const p = (v: string) => new T.Color(v)
  const g = [p('#d9a93f'), p('#c78f33'), p('#4d7f8f'), p('#b4553f'), p('#e8c76a')]
  indoors(k, 1.25, 0, () => {
    const i8 = eight(0, 0, d / FLAT)
    o.lay(i8, 1.05, c.stone)
    for (const [r, col, h] of [[44, c.frame, 1.08], [41, c.stone, 1.1], [26, c.accent, 1.12], [23.6, c.stone, 1.14], [9, c.frame, 1.16]] as const) { const v = eight(0, 0, r); o.lay(v, h, col); k.s.line(...[...v, v[0]].map(([a, b]) => o.c(a, h, b))) }
    for (let i = 0; i < 8; i++) {
      const w = facing(i8[i], i8[(i + 1) % 8])
      const way = WAYS.includes(i) && i !== 1
      pierced(o, i8[i], i8[(i + 1) % 8], 0.3, 1, 32, way ? { half: 4.4, foot: 1, spring: 13, rise: 4.4 } : null, { front: c.wall, jamb: c.light }, { solid: false })
      board(o, w, 0, w.long, 32, 72, c.wall, { sides: false }); course(o, w, 28, 31, c.light, 1.4); course(o, w, 56, 59, c.light, 1.4); course(o, w, 69, 72, g[0], 1.4)
      for (let j = 0; j <= 3; j++) { const t = max(1.6, min(w.long - 1.6, (w.long * j) / 3)); board(o, w, t - 1.2, t + 1.2, 1, 28, c.accent, { d: 1, inked: true }) }
      for (let j = 0; j < 3; j++) { const t = w.long * ((j + 0.5) / 3); if (!way || j !== 1) board(o, w, t - 3.6, t + 3.6, 5, 24, c.frame, { d: 0.3, sides: false, inked: true }); lights(o, w, { at: t, half: 4, foot: 34, spring: 46, rise: 4 }, { many: 2, pane: () => c.dark, stone: c.light, d: 0.3, head: false }) }
    }
    bowl(o, 0, 0, domeLine(d / FLAT, 72, 40, 6, 6), { ribs: 8, c: g[0], rib: g[4], field: (j, i) => g[1 + ((j + i) % 4)], from: PI / 8, wide: 0.08 })
    turnedOn(o, 0, 0, [[6, 112], [0, 114]], 8, roomPaint('#fff3d0'), { inside: true })
    o.box(-22, 0, 9, 9, 1, 2, c.light, true); turnedOn(o, -22, 0, [[3.4, 2], [3, 3.4], [3.8, 5], [3.4, 5]], 8, c.light, { inked: [2] }); k.solid(pts(o, arc(-22, 0, 3.8, 0, PI * 2, 8).slice(0, -1)), 1, 5)
    for (let i = 0; i < 8; i++) { const [a, b] = spot(d - 3, (i / 8) * PI * 2 + PI / 8); o.box(a * 0.94, b * 0.94, 0.8, 0.8, 26, 27.4, roomPaint('#ffe09a')) }
  })
}

// ---------- the stairs ----------
export const ways: Draw = (k, _s, fine) => {
  if (!fine) return
  const c = PAINT()
  const o = new Site(k, [0, 0])
  const [u, w] = TOWER.at
  const R = TOWER.r
  const plaster = made('plaster', '#ecdcbd', { size: 3, wear: 1 })
  const lamp = roomPaint('#ffe2a0')
  const gap = 0.4
  const [low, out] = [DOOR, DOOR + PI]
  indoors(k, 0.8, 0, () => {
    // round and up, from the door outside to the passage in the wall
    const turned = PI * 13
    const steps = round((ENTRY - 0.3) / 0.72)
    const end = low + 0
    spiral(o, u, w, { r: R, post: TOWER.post, low: 0.3, high: ENTRY, from: end, run: (turned / steps) * ((R + TOWER.post) / 2), stone: c.stone, tread: c.step })
    const inner = (from: number, to: number, y0: number, y1: number) => turnedOn(o, u, w, [[R, y0], [R, y1]], round((to - from) * 4), plaster, { from, to, inside: true, inked: [0, 1] })
    inner(low + gap, low - gap + PI * 2, 0, 9.3); inner(low, low + PI * 2, 9.3, ENTRY); inner(out + gap, out - gap + PI * 2, ENTRY, ENTRY + 8.4)
    turnedOn(o, u, w, [[R, ENTRY + 8.4], [0, ENTRY + 8.4]], 14, plaster, { inside: true })
    o.lay(arc(u, w, R, 0, PI * 2, 16).slice(0, -1), 0.3, c.step)
    for (let i = 0; i < 13; i++) { const [a, b] = [u + cos(i * 2.3) * (R - 0.4), w + sin(i * 2.3) * (R - 0.4)]; o.box(a, b, 0.7, 0.7, 7 + i * 7, 7.9 + i * 7, lamp) }
    const land = [[u, w] as Point, ...arc(u, w, R, out, out + 0.62, 3)]
    o.shape(land, ENTRY - 1, ENTRY, c.step)
    { const f = facing([u + cos(out + 0.66) * 0.6, w + sin(out + 0.66) * 0.6], [u + cos(out + 0.66) * R, w + sin(out + 0.66) * R]); board(o, f, 0, f.long, ENTRY - 1, ENTRY + 3.4, c.light, { d: 0.25, from: -0.25, inked: true }); k.solid(pts(o, [f.p(0, 0.3), f.p(f.long, 0.3), f.p(f.long, -0.3), f.p(0, -0.3)]), ENTRY - 1, ENTRY + 4) }
    // through the wall to the foot of the other stairs
    const across = (t: number, d: number, y: number): Corner => [cos(DOOR) * d - sin(DOOR) * t, y, sin(DOOR) * d + cos(DOOR) * t]
    const [near, far] = [79, 90.4]
    for (const s of [-1, 1]) o.quad(across(s * 3, near + (s > 0 ? 5.3 : 0), ENTRY), across(s * 3, far, ENTRY), across(s * 3, far, ENTRY + 8.4), across(s * 3, near + (s > 0 ? 5.3 : 0), ENTRY + 8.4), plaster, true)
    o.quad(across(-3, near, ENTRY + 0.03), across(3, near, ENTRY + 0.03), across(3, far, ENTRY + 0.03), across(-3, far, ENTRY + 0.03), c.step); o.quad(across(-3, near, ENTRY + 8.4), across(3, near, ENTRY + 8.4), across(3, far, ENTRY + 8.4), across(-3, far, ENTRY + 8.4), plaster)
    const box = (t0: number, t1: number, d0: number, d1: number, y0: number, y1: number) => k.solid(([[t0, d0], [t1, d0], [t1, d1], [t0, d1]] as Point[]).map(([t, d]) => { const [a, , b] = across(t, d, 0); return o.p(a, b) }), y0, y1)
    box(-3.4, 3.4, near, far, ENTRY - 1.2, ENTRY); box(-4.4, -3, near, far, ENTRY - 1, ENTRY + 9); box(3, 4.4, 85.8, far, ENTRY - 1, ENTRY + 9)
    shellStair(o, 0, 0, CLIMB, { stone: c.stone, tread: c.step, wall: made('brick', '#d19a72', { size: 2, wear: 1 }), lamp })
    // out to the walk around the inside
    const [d, e] = GATE.map((g) => (r: number, y: number): Corner => [cos(g) * r, y, sin(g) * r])
    for (const side of [d, e]) o.quad(side(72, RING), side(79.4, RING), side(79.4, RING + 8), side(72, RING + 8), plaster, true)
    o.quad(d(72, RING + 8), d(79.4, RING + 8), e(79.4, RING + 8), e(72, RING + 8), plaster); o.quad(d(70, RING + 0.03), d(79.4, RING + 0.03), e(79.4, RING + 0.03), e(70, RING + 0.03), c.step)
  })
  solidRing(o, u, w, R, R + 1.2, -1, 8.6, 24, wrapped(low - gap, low + gap)); solidRing(o, u, w, R, R + 1.2, 8.6, ENTRY, 24); solidRing(o, u, w, R, R + 1.2, ENTRY, ENTRY + 9, 24, wrapped(out - gap, out + gap))
  k.solid(pts(o, arc(u, w, 23, DOOR - PI / 2, DOOR + PI / 2, 5)), -1, 0.3)
  k.solid(pts(o, [spot(66, GATE[0]), spot(80, GATE[0]), spot(80, GATE[1]), spot(66, GATE[1])]), RING - 1.2, RING)
  for (const [a, b] of [[GATE[0] - 0.03, GATE[0]], [GATE[1], GATE[1] + 0.03]]) k.solid(pts(o, [spot(73, a), spot(79, a), spot(79, b), spot(73, b)]), RING, RING + 8)
}

// ---------- inside ----------
const GLASS = ['#b8443c', '#3f6fb5', '#dba63f', '#3f8f6a', '#6f4f9a', '#7fb8cf']
export const inside: Draw = (k, _s, fine) => {
  if (!fine) return
  const o = new Site(k, [0, 0])
  const p = (v: string) => new T.Color(v)
  const c = { wall: p('#efe6d5'), stone: p('#b5a792'), pale: p('#d8cbb4'), web: p('#f3ebdc'), red: p('#b86a55'), dark: p('#5f6470'), cream: p('#efe3cb'), green: p('#6d8a78'), gold: p('#dfb157'), wood: p('#7d5638'), black: p('#55505a'), day: roomPaint('#fff3d0'), lamp: roomPaint('#ffe09a') }
  const glass = GLASS.map(p)
  const pane = (seed: number) => (i: number, j: number) => glass[(seed * 5 + i * 2 + j * 3) % glass.length]
  const coat = { front: c.wall, back: c.wall, jamb: c.stone }
  const panes: (() => void)[] = []
  const flat = (q: Point[], y: number, col: T.Color, inked = true) => { o.lay(q, FLOOR + y, col); if (inked) k.s.line(...[...q, q[0]].map(([a, b]) => o.c(a, FLOOR + y, b))) }
  const rows = Array.from({ length: 5 }, (_, i) => MOUTH + 2 + i * BAY)
  const spring = [108, 72]
  // ---------- what one stands on ----------
  k.solid(pts(o, [[-AISLE, MOUTH], [AISLE, MOUTH], [AISLE, FRONT + 1], [-AISLE, FRONT + 1]]), -2, FLOOR); k.solid(pts(o, eight(0, 0, OUT)), -2, FLOOR)
  indoors(k, 1.3, 0, () => {
    // ---------- the nave and its aisles ----------
    for (const s of [1, -1]) {
      const on = (a: Point, b: Point): [Point, Point] => (s > 0 ? [a, b] : [[-b[0], b[1]], [-a[0], a[1]]])
      const x = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a])
      for (let i = 0; i < 4; i++) {
        const [w0, w1] = [rows[i], rows[i + 1]]
        pierced(o, ...on([30, w0], [30, w1]), 5, spring[1], 145, { half: 26.5, foot: spring[1], spring: spring[1], rise: 28 }, coat, { n: 12, solid: false })
        const f = facing(...on([30, w0], [30, w1]))
        // the walk on brackets that runs around all of it
        course(o, f, 104, 106, c.stone, 3); course(o, f, 106, 108.6, c.stone, 0.8)
        panes.push(() => rose(o, f, f.long / 2, 128, 5.4, { petals: 8, pane: pane(i), stone: c.stone, d: 0.2 }))
        const g = facing(...on([66, w0], [66, w1]))
        board(o, g, 0, g.long, FLOOR, 103, c.wall, { sides: false }); course(o, g, FLOOR, FLOOR + 3, c.stone, 0.8); course(o, g, 24, 25.4, c.stone, 0.8)
        for (const [t, h] of [[0.27, i * 2], [0.73, i * 2 + 1]]) panes.push(() => lights(o, g, { at: g.long * t, half: 4, foot: 30, spring: 58, rise: 8 }, { many: 2, rows: 6, pane: pane(h + s + 3), stone: c.stone, d: 0.2, bar: 0.6 }))
        cross(o, x(32.5, 66), [w0, w1], spring[1], 30, c.web, c.stone, { wide: 2, n: 5 })
      }
      for (let i = 0; i <= 4; i++) {
        const [w, u] = [rows[i], s * 32.5]
        const end = i === 0 || i === 4
        // a pier as thick as a room, with a flat pillar on each side
        for (const [a, b] of [[12.6, 6.4], [9.4, 9.4], [6.4, 12.6]]) o.box(u, w, a, b, FLOOR, 66, c.stone, !end)
        for (const [a, b] of [[14.4, 8.2], [11.2, 11.2], [8.2, 14.4]]) { o.box(u, w, a, b, FLOOR, FLOOR + 2.4, c.pale, end); o.box(u, w, a, b, 66, 69, c.pale); o.box(u, w, a + 1.2, b + 1.2, 69, 72, c.stone) }
        o.box(s * 29.4, w, 3, 6, 72, spring[0], c.stone); o.box(s * 29, w, 4, 7.4, spring[0] - 3, spring[0], c.pale); o.box(s * 65, w, 2.4, 6, FLOOR, spring[1], c.stone)
      }
      board(o, facing(...on([30, 93.6], [66, 93.6])), 0, 36, FLOOR, 102.6, c.wall, { sides: false }); k.solid(pts(o, [on([30, 86], [66, 86])[0], on([30, 86], [66, 86])[1], [s > 0 ? 66 : -30, 93.6], [s > 0 ? 30 : -66, 93.6]]), FLOOR, 102.6)
    }
    for (let i = 0; i < 4; i++) cross(o, [-31, 31], [i ? rows[i] : 85, rows[i + 1]], spring[0], 36, c.web, c.stone, { wide: 2.4, n: 6, key: c.gold })
    for (const { u, hole } of HOLES) {
      const [a, b, y] = u ? [u > 0 ? 30 : -66, u > 0 ? 66 : -30, 103] : [-30, 30, 145]
      pierced(o, [b, BACK], [a, BACK], 0.4, FLOOR, y, { ...hole, at: b - u }, { front: c.wall, jamb: c.stone }, { n: 10, solid: false })
      const f = facing([b, BACK], [a, BACK])
      panes.push(() => rose(o, f, b - u, u ? 76 : 122, u ? 7.4 : 12, { petals: u ? 10 : 14, pane: pane(5 + abs(u)), stone: c.stone, d: 0.2 }))
      course(o, f, 40, 42, c.stone, 1.4)
    }
    // ---------- under the dome ----------
    const q = eight(0, 0, IN)
    for (let i = 0; i < 8; i++) {
      const [a, b] = [q[i], q[(i + 1) % 8]]
      const f = facing(a, b)
      const m = f.long / 2
      if (i % 2) {
        pierced(o, a, b, 12.4, FLOOR, i === 1 ? 145 : EDGE, { half: 25.5, foot: FLOOR, spring: 74, rise: 35 }, coat, { n: 14, solid: false })
        for (const [t0, t1] of [[0, m - 25.5], [m + 25.5, f.long]]) k.solid(pts(o, [f.p(t0), f.p(t1), f.p(t1, -12.4), f.p(t0, -12.4)]), FLOOR, ENTRY - 2)
        for (const s of [-1, 1]) { board(o, f, m + s * 28 - 2, m + s * 28 + 2, FLOOR, 74, c.stone, { d: 1, inked: true }) }
      } else {
        // the sides between them have a low arch, a high one that is walled up, and somebody could sing from the balcony
        board(o, f, 0, f.long, FLOOR, EDGE, c.wall, { sides: false }); k.solid(pts(o, [f.p(0), f.p(f.long), f.p(f.long, -12.4), f.p(0, -12.4)]), FLOOR, ENTRY - 2)
        lights(o, f, { half: 9, foot: FLOOR + 1, spring: 28, rise: 12 }, { many: 1, pane: () => c.pale, stone: c.stone, d: 0.2, head: false }); lights(o, f, { half: 20, foot: 58, spring: 78, rise: 27 }, { many: 1, pane: () => c.pale, stone: c.stone, d: 0.2, head: false })
        board(o, f, m - 15, m + 15, 52, 58, c.wood, { d: 5, inked: true })
        for (const s of [-1, 1]) for (const t of [12, 27]) board(o, f, m + s * t - 1.6, m + s * t + 1.6, FLOOR, t === 12 ? 44 : 100, c.stone, { d: 1, inked: true })
      }
      course(o, f, EDGE - 6, EDGE - 3, c.stone, 1.6); course(o, f, EDGE - 3, EDGE, c.pale, 3)
      board(o, f, 0, f.long, EDGE, RING - 1, c.wall, { sides: false })
      for (const t of [1.5, f.long - 1.5]) board(o, f, t - 1.5, t + 1.5, EDGE, RING - 5, c.stone, { d: 0.8, inked: true })
      panes.push(() => rose(o, f, m, 154, 9.4, { petals: 12, pane: pane(i + 2), stone: c.stone, d: 0.2 }))
    }
    // the walk where the dome begins, with its rail
    turnedOn(o, 0, 0, [[73, RING - 5], [67, RING - 1.2], [66.6, RING], [74, RING]], 40, (j) => (j === 2 ? c.pale : c.stone), { inside: true, inked: [1, 2] })
    // it is round and the wall under it has eight sides: this closes the corners
    turnedOn(o, 0, 0, [[IN, RING - 1.1], [72.9, RING - 1.1]], 8, c.pale, { from: PI / 8, to: PI * 2 + PI / 8, inside: true })
    hoop(o, 0, 0, 66.6, 67.2, RING + 3.4, RING + 3.8, 40, c.stone)
    for (let i = 0; i < 120; i++) { const [a, b] = spot(66.9, (i / 120) * PI * 2); o.bar([a, RING, b], [a, RING + 3.5, b], 0.2, c.black) }
    // the wall behind it, but for the door
    { const [a, b] = GATE; turnedOn(o, 0, 0, [[73.2, RING - 0.1], [73.2, RING + 8]], 44, c.wall, { from: b, to: a + PI * 2, inside: true, inked: [1] }); turnedOn(o, 0, 0, [[73.2, RING + 8], [76, RING + 10]], 40, c.pale, { inside: true }) }
    // eight fields from there up to the light, as warm below as they are cool above
    const warm = ['#a8483a', '#c4683f', '#d99a4a', '#e3bd6b', '#a9b7a0', '#7fa7b8', '#a5c6d2'].map(p)
    bowl(o, 0, 0, [[76, RING + 10], ...INNER.filter(([, y]) => y > RING + 14)], { ribs: 8, c: c.cream, rib: c.pale, field: (j, i) => (i % 2 ? warm[j % 7] : warm[(j + 1) % 7]), from: PI / 8 - 0.05, wide: 0.1 })
    turnedOn(o, 0, 0, [[13, 272], [11, 290], [0, 291]], 16, (j) => (j ? c.day : c.pale), { inside: true })
    // ---------- the three arms ----------
    for (const turn of [90, 180, -90]) {
      const a = new Site(k, [0, 0], turn)
      const line: Point[] = [[42, 84.4], [42, 96], ...arc(0, 96, 42, 0, PI, 5).slice(1, -1), [-42, 96], [-42, 84.4]]
      k.solid(pts(a, [[42, 80], ...line, [-42, 80]]), -2, FLOOR)
      for (const [p, q] of [[29, 42.4], [-42.4, -29]]) board(a, facing([p, 84.7], [q, 84.7]), 0, q - p, FLOOR, 102, c.wall, { sides: false })
      a.lay([[28, 72], [30, 84.4], ...line, [-30, 84.4], [-28, 72]], FLOOR + 0.03, c.cream)
      for (let i = 0; i + 1 < line.length; i++) {
        const f = facing(line[i], line[i + 1])
        const main = i > 0 && i < 6
        board(a, f, 0, f.long, FLOOR, 82, c.wall, { sides: false }); k.solid(pts(a, [f.p(0), f.p(f.long), f.p(f.long, -4), f.p(0, -4)]), FLOOR, 82)
        course(a, f, 50, 52, c.stone, 1.4); for (const t of [0.9, f.long - 0.9]) board(a, f, t - 0.9, t + 0.9, FLOOR, 80, c.stone, { d: 0.9, inked: true })
        if (!main) continue
        const h: Opening = { half: 7.4, foot: FLOOR + 0.5, spring: 30, rise: 10 }
        lights(a, f, h, { many: 1, pane: () => c.pale, stone: c.stone, d: 0.2, head: false }); k.s.line(...lancet(f.long / 2, 8.4, 30, 11.4, 10).map(([t, y]) => a.c(...f.at(t, y, 0.3))))
        a.box(...f.p(f.long / 2, 3), 5, 5, FLOOR, FLOOR + 0.6, c.stone)
        panes.push(() => { lights(a, f, { half: 3.6, foot: 12, spring: 28, rise: 7 }, { many: 2, rows: 5, pane: pane(i + 4), stone: c.stone, d: 0.35, bar: 0.5 }); lights(a, f, { half: 3.4, foot: 58, spring: 70, rise: 6 }, { many: 2, rows: 3, pane: pane(i + 1), stone: c.stone, d: 0.2, bar: 0.5, head: false }) })
      }
      gather(a, line.slice(1, -1), [0, 90], 80, 30, c.web, c.stone)
      for (const s of [-1, 1]) { const l = lancet(0, 42, 80, 30, 10).filter(([t]) => t * s >= -0.01); for (let j = 0; j + 1 < l.length; j++) a.quad([l[j + 1][0], l[j + 1][1], 84], [l[j + 1][0], l[j + 1][1], 100], [l[j][0], l[j][1], 100], [l[j][0], l[j][1], 84], c.web) }
    }
    // ---------- the floor ----------
    o.lay([[-66, 93], [-30, 93], [-28, 72], [28, 72], [30, 93], [66, 93], [66, BACK + 1], [-66, BACK + 1]], FLOOR + 0.03, c.cream); o.lay(eight(0, 0, IN), FLOOR + 0.05, c.cream)
    for (let i = 0; i < 16; i++) for (const [u, w] of [[0, 13], [48.5, 8]]) for (const s of u ? [-1, 1] : [1]) { const z = 96 + i * 16.2; const d: Point[] = [[s * u + w, z], [s * u, z + 7.4], [s * u - w, z], [s * u, z - 7.4]]; flat(d, 0.06, (i + (u ? 1 : 0)) % 2 ? c.red : c.dark); flat(d.map(([a, b]): Point => [s * u + (a - s * u) * 0.6, z + (b - z) * 0.6]), 0.08, c.cream, false); flat(d.map(([a, b]): Point => [s * u + (a - s * u) * 0.3, z + (b - z) * 0.3]), 0.1, c.green) }
    for (const s of [-1, 1]) for (const u of [18, 21]) flat([[s * u - 0.8, 90], [s * u + 0.8, 90], [s * u + 0.8, BACK], [s * u - 0.8, BACK]], 0.05, u === 18 ? c.dark : c.red)
    for (const [r, col, y] of [[72, c.dark, 0.08], [69, c.cream, 0.1], [56, c.red, 0.12], [53, c.cream, 0.14], [40, c.green, 0.16], [36, c.cream, 0.18]] as const) flat(eight(0, 0, r), y, col)
    // a low screen of eight sides, open on four of them, and a plain table in the middle
    const e = eight(0, 0, 28)
    for (let i = 0; i < 8; i += 2) { const f = facing(e[i], e[i + 1]); board(o, f, 0, f.long, FLOOR, FLOOR + 5, c.pale, { d: 0.5, from: -0.5, inked: true }); board(o, f, -0.4, f.long + 0.4, FLOOR + 5, FLOOR + 5.7, c.stone, { d: 0.9, from: -0.9, inked: true }); k.solid(pts(o, [f.p(0, 0.6), f.p(f.long, 0.6), f.p(f.long, -0.6), f.p(0, -0.6)]), FLOOR, FLOOR + 5.7) }
    o.slab(-11, 11, -9, 9, FLOOR, FLOOR + 0.8, c.pale, c.stone); o.box(0, 0, 10, 4, FLOOR + 0.8, FLOOR + 4, c.pale, true); o.box(0, 0, 11, 4.8, FLOOR + 4, FLOOR + 4.4, c.stone, true)
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const w = 190 + i * 9; o.box(s * 12, w, 14, 1.7, FLOOR + 1.3, FLOOR + 1.6, c.wood); o.box(s * 12, w + 0.9, 14, 0.3, FLOOR + 0.2, FLOOR + 3.1, c.wood); k.solid(pts(o, [[s * 12 - 7, w - 0.9], [s * 12 + 7, w - 0.9], [s * 12 + 7, w + 1.1], [s * 12 - 7, w + 1.1]]), FLOOR, FLOOR + 3.1) }
    for (const s of [-1, 1]) for (const w of rows.slice(1, 4)) o.box(s * 25.2, w, 1, 1, 20, 21.8, c.lamp)
  })
  solidRing(o, 0, 0, 66, 74, RING - 1.4, RING, 40)
  solidRing(o, 0, 0, 66, 67.2, RING, RING + 3.8, 40); solidRing(o, 0, 0, 73, 74.4, RING, RING + 8, 40, wrapped(...GATE))
  indoors(k, 1.75, 0, () => { for (const f of panes) f() })
}

/** Stone all around, and a bench along the south side, where people have always sat to look up. */
const square: Draw = (k, _s, fine) => {
  const o = new Site(k, [0, 230], 0, fine)
  const c = { stone: made('ashlar', '#d6cbb9', { size: 3, wear: 2 }), line: new T.Color('#b0a59a'), bench: new T.Color('#e8dfcf') }
  o.lay([[-148, -416], [150, -416], [150, 366], [-148, 366]], 0.1, c.stone)
  for (const w of [150, 205, 340]) o.lay([[-148, w - 1.4], [150, w - 1.4], [150, w + 1.4], [-148, w + 1.4]], 0.16, c.line)
  strip(o, [[73.6, -138], [73.6, 60]], [[76.4, -138], [76.4, 60]], 0, 1.7, c.bench, { solid: true, under: false })
}

export const FLORENCE: Place = {
  pads: [{ at: [0, 205], turn: 0, half: 150, deep: 392, rise: 0 }],
  pieces: [
    { at: [0, 120], reach: 260, draw: [nave, front, arm(-90), arm(90), arm(180)], tall: true },
    { at: [0, 0], reach: 130, draw: [dome, ways], tall: true },
    { at: BELLS, reach: 34, draw: [tower], tall: true },
    { at: FONT, reach: 68, draw: [font], tall: true },
    { at: [0, 120], reach: 260, draw: [inside], near: 800, inner: true },
    { at: [0, 230], reach: 400, draw: [square], near: 300 },
  ],
}

