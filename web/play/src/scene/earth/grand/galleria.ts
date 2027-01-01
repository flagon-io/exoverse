/**
 * The Galleria in Milan, from public measurements, in feet: two streets under glass that cross, and a dome where they do. x, z: from the
 * middle of the dome, z to the square. The shops are ours, and so are their names. One can walk into nine of them (ROOMS): who keeps
 * those is in rules/places/galleria.ts, and what stands in them in keepers.ts.
 */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { turned } from '@/rules/home/house'
import { KEPT, ROOM } from '@/rules/places/galleria'
import { made } from '@/engine/paint/finishes'
import { Site } from '@/scene/earth/roman/parts'
import { type Corner, roomPaint } from '@/engine/paint/solid'
import { board, facing, pierced } from './gothic'
import { type Coats, glassDome, glassVault, shopWall, type Storeys } from './iron'
import { arc, domeLine, giantWall, hoop, post } from './kit'
import { type Draw, indoors, type Lit } from './pieces'

const { cos, sin, PI, round } = Math
/** Where its middle is on the plan of the whole place, and which way its long arm goes. */
export const MIDDLE: Point = [-519, 484]
const TURN = -90
const HALF = 23
const SIDE = 61 // of the octagon, from its middle
const CUT = HALF
const [SOUTH, NORTH, WINGS] = [275, 283, 172]
/** Where the glass begins, and where the dome does. */
const [SPRING, RING] = [81, 109]
const ROOF = 96
const LEVELS: Storeys = { shop: 24, first: 47, second: 65, cornice: 70, top: SPRING }
const OUTSIDE: Storeys = { shop: 24, first: 47, second: 68, cornice: 76, top: ROOF }
const FLOOR = ROOM.floor

const PAINT = (): Coats & { roof: T.Color; floor: T.Color; dark: T.Color; red: T.Color; glass: T.Color; ochre: T.Color; blue: T.Color } => ({
  wall: made('plaster', '#ecd6ae', { size: 3, wear: 0 }), stone: new T.Color('#f7ecd6'), trim: new T.Color('#dcc196'), gold: new T.Color('#dba63f'), pane: new T.Color('#52607a'), iron: new T.Color('#4d5a62'), sign: new T.Color('#2f3340'), wood: new T.Color('#7d4a34'), glow: roomPaint('#f3dfae'), shade: new T.Color('#e4cda3'),
  roof: made('tiles', '#b98062', { size: 2, wear: 1 }), floor: new T.Color('#f0e4cd'), dark: new T.Color('#5a5563'), red: new T.Color('#b4604c'), glass: new T.Color('#cfe6ea'), ochre: new T.Color('#dba862'), blue: new T.Color('#5d83a6'),
})
/** What is written over the shops. Nobody else's names. */
const NAMES = ['GLOVES BY THE PAIR', 'CAFFE OTTAGONO', 'THE LEFT SHOE', 'BUTTONS & SONS', 'HATS FOR INDOORS', 'SLOW CLOCKS', 'GELATO SOTTOVETRO', 'PENS THAT WORK', 'TWO UMBRELLAS', 'SILK ENOUGH', 'BOOKS UPSTAIRS', 'RISOTTO DAILY', 'KEYS & HOOKS', 'QUIET BELLS', 'SOAP', 'LAMPS LAMPS LAMPS', 'THE GOOD SUIT', 'PAPER ONLY', 'SPOONS', 'CAFFE IN PIEDI', 'MAPS OF HERE', 'VIOLINS MENDED', 'SPARE COLLARS']

type Row = { a: Point; b: Point; bays: number; /** Which of its bays one can walk into. */ open: number[] }
const mirror = (r: Row, x: 1 | -1, z: 1 | -1): Row => { const f = ([p, q]: Point): Point => [p * x, q * z]; return x * z > 0 ? { ...r, a: f(r.a), b: f(r.b) } : { ...r, a: f(r.b), b: f(r.a), open: r.open.map((i) => r.bays - 1 - i) } }
/** All walls along the inside. The one to the right of whoever comes from the square is the first; the others are turned out of it. */
const ROWS: Row[] = [
  { a: [HALF, SIDE], b: [HALF, SOUTH], bays: 11, open: [3, 6] }, mirror({ a: [HALF, SIDE], b: [HALF, SOUTH], bays: 11, open: [4, 7] }, -1, 1),
  mirror({ a: [HALF, SIDE], b: [HALF, NORTH], bays: 11, open: [] }, 1, -1), mirror({ a: [HALF, SIDE], b: [HALF, NORTH], bays: 11, open: [3, 6] }, -1, -1),
  ...([[1, 1, [2]], [-1, 1, [3]], [1, -1, []], [-1, -1, [2]]] as [1 | -1, 1 | -1, number[]][]).map(([x, z, open]) => mirror({ a: [WINGS, HALF], b: [SIDE, HALF], bays: 6, open }, x, z)),
]
const DOOR = ROOM.door
const toPlace = (q: Point) => turned(...MIDDLE, TURN, q)
/** Those one can walk into: the middle of each, and of its front, on the plan of the place, which way its open side looks (0 is to the front of the place, and it goes on clockwise), and its size within the walls. */
export const ROOMS = ROWS.flatMap((r) => r.open.map((i) => {
  const f = facing(r.a, r.b)
  const t = (f.long / r.bays) * (i + 0.5)
  const [p, q] = [toPlace(f.p(t, -DOOR - ROOM.deep / 2)), toPlace(f.p(t, 0))]
  return { at: p, front: q, turn: round((Math.atan2(-(q[0] - p[0]), q[1] - p[1]) * 180) / PI), ...ROOM }
}))
/** What is behind which door. */
export const SHOPS = ROOMS.map(({ front, turn }, i) => ({ ...KEPT[i], front, turn }))
/** Under its roof the lamps are on after dark, for whoever walks there as well as for the walls. Each is as wide as its street with the shops on both sides. */
export const LAMPLIT: Lit[] = [{ at: [MIDDLE[0] + 298, MIDDLE[1]], turn: TURN, half: 48, deep: 298 + NORTH, high: 95 }, { at: [MIDDLE[0], MIDDLE[1] + 169], turn: 0, half: 48, deep: 338, high: 95 }]

// ---------- the four blocks around it ----------
/** Their outsides, so that what is outside is to the left, and what they are on the plan. */
const BLOCKS: { out: Point[]; rest: Point[] }[] = [
  { out: [[WINGS, 24], [171, 255], [211, 256], [211, 304]], rest: [[35, 304], [HALF, SOUTH], [HALF, SIDE], [CUT, SIDE], [SIDE, CUT]] },
  { out: [[-355, 300], [-355, 190], [-211, 191], [-211, 256], [-173, 256], [-WINGS, 24]], rest: [[-SIDE, CUT], [-CUT, SIDE], [-HALF, SOUTH], [-35, 304]] },
  { out: [[-WINGS, -24], [-WINGS, -308], [-158, -321], [-108, -290], [-62, -335], [-26, -300]], rest: [[-HALF, -NORTH], [-CUT, -SIDE], [-SIDE, -CUT]] },
  { out: [[26, -300], [60, -285], [134, -228], [104, -191], [67, -150], [67, -80], [83, -64], [126, -64], [171, -75], [WINGS, -24]], rest: [[SIDE, -CUT], [CUT, -SIDE], [HALF, -NORTH]] },
]
const FACES: [Point, Point, number][] = [[[35, 304], [211, 304], 9], [[-355, 300], [-35, 304], 16]]
export const blocks: Draw = (k, _s, fine) => {
  const c = PAINT()
  const o = new Site(k, MIDDLE, TURN, fine)
  for (const { out, rest } of BLOCKS) {
    giantWall(o, out, { low: -2, order: 68, cornice: 76, attic: ROOF, each: 26, wide: 4, out: 1, wall: c.wall, stone: c.stone, glass: c.pane, shade: c.shade, rows: [[0.05, 0.27], [0.4, 0.62], [0.74, 0.92]] })
    if (fine) for (let i = 0; i + 1 < out.length; i++) { const f = facing(out[i + 1], out[i]); k.solid([f.p(0), f.p(f.long), f.p(f.long, -2), f.p(0, -2)].map((q) => o.p(...q)), -2, ROOF) }
    const all = [...out, ...rest]
    o.lay(all, ROOF, c.roof)
    // what shows of them over the glass
    for (let i = out.length - 1; i < all.length; i++) { const [a, b] = [all[i], all[(i + 1) % all.length]]; o.quad([b[0], SPRING, b[1]], [a[0], SPRING, a[1]], [a[0], ROOF, a[1]], [b[0], ROOF, b[1]], c.trim) }
  }
  // the fronts to the square, which are the same as inside but higher
  for (const [a, b, bays] of FACES) shopWall(o, a, b, bays, OUTSIDE, c, { names: (i) => (i % 3 === 1 ? NAMES[(i + bays) % NAMES.length] : '') })
}

/** The arch one comes in through from the square, and the ends of the other three arms. */
export const gates: Draw = (k, _s, fine) => {
  const c = PAINT()
  const o = new Site(k, MIDDLE, TURN, fine)
  const coat = { front: c.stone, back: c.stone, jamb: c.trim }
  const [W, Z, deep] = [35, 312, 37]
  pierced(o, [-W, Z], [W, Z], deep, -1, 84, { half: 17, foot: 0, spring: 56, rise: 17 }, coat, { n: 16 })
  const f = facing([-W, Z], [W, Z])
  for (const s of [-1, 1]) o.quad([s * W, -1, Z], [s * W, -1, Z - deep], [s * W, 84, Z - deep], [s * W, 84, Z], c.stone)
  o.box(0, Z - deep / 2, W * 2 + 3, deep + 3, 84, 88, c.stone, true); o.box(0, Z - deep / 2, W * 2, deep, 88, 106, c.wall, true); o.box(0, Z - deep / 2, W * 2 + 3, deep + 3, 106, 109, c.stone, true); o.box(0, Z - deep / 2, 34, deep * 0.7, 109, 114, c.stone)
  for (const s of [-1, 1]) {
    for (const x of [20.4, 32]) { if (fine) o.box(s * x, Z + 3, 5.4, 6, -1, 6, c.trim, true); post(o, s * x, Z + 3, { r: 2, low: fine ? 6 : 0, high: 60, shaft: c.stone, stone: c.gold, n: 12, turn: 0 }) }
    if (!fine) continue
    // three windows over each other between the columns
    const t = W + s * 26.2
    for (const [y0, y1] of [[8, 22], [27, 41], [46, 56]]) { board(o, f, t - 2.9, t + 2.9, y0 - 1, y1 + 1, c.trim, { d: 0.6, inked: true }); board(o, f, t - 2, t + 2, y0, y1, c.pane, { d: 0.7, sides: false, inked: true }) }
  }
  o.box(0, Z + 3, W * 2 + 2, 8, 60, 62.6, c.stone); if (fine) { o.box(0, Z + 2, W * 2, 5, 62.6, 65, c.trim); board(o, f, 0, W * 2, 78, 80, c.gold, { d: 0.8, inked: true }) }
  if (fine) for (let i = 0; i < 7; i++) { const t = 5 + i * 10; board(o, f, t - 3.4, t + 3.4, 91, 103, c.trim, { d: 0.5, inked: true }); board(o, f, t - 2.4, t + 2.4, 92.4, 101.6, c.pane, { d: 0.6, sides: false, inked: true }) }
  // a round field with a star in it, right over the arch
  if (fine) { const at = (r: number, a: number, d: number): Corner => o.c(...f.at(W + cos(a) * r, 97 + sin(a) * r, d)); for (const [r, col, d] of [[7.6, c.gold, 0.9], [6.6, c.blue, 1]] as const) for (let i = 0; i < 24; i++) k.s.triangles([at(0, 0, d), at(r, (i / 24) * PI * 2, d), at(r, ((i + 1) / 24) * PI * 2, d)], col); for (let i = 0; i < 8; i++) { const a = PI / 2 + (i / 8) * PI * 2; k.s.triangles([at(1.8, a - PI / 8, 1.1), at(i % 2 ? 4 : 6, a, 1.1), at(1.8, a + PI / 8, 1.1)], c.gold); k.s.triangles([at(0, 0, 1.1), at(1.8, a - PI / 8, 1.1), at(1.8, a + PI / 8, 1.1)], c.gold) } }
  // the other ends
  const E = 26
  for (const [a, b] of [[[180, E], [180, -E]], [[-180, -E], [-180, E]], [[E, -NORTH - 8], [-E, -NORTH - 8]]] as [Point, Point][]) {
    pierced(o, a, b, 8, -1, 94, { half: 17, foot: 0, spring: 56, rise: 17 }, coat, { n: 14 })
    const g = facing(a, b)
    for (const t of [0, g.long]) o.quad(g.at(t, -1, 0), g.at(t, -1, -8), g.at(t, 94, -8), g.at(t, 94, 0), c.stone)
    board(o, g, -1, g.long + 1, 94, 98, c.stone, { d: 1.5, from: -9.5 }); board(o, g, 0, g.long, 80, 82, c.gold, { d: 1, inked: fine })
    for (const t of [4.2, g.long - 4.2]) board(o, g, t - 2.4, t + 2.4, 0, 78, c.trim, { d: 1.2, inked: fine })
  }
}

/** The iron and the glass. */
export const glass: Draw = (k, _s, fine) => {
  const c = PAINT()
  const o = new Site(k, MIDDLE, TURN, fine)
  const iron = new T.Color('#6d808a')
  for (const [a, b] of [[[0, SIDE], [0, SOUTH]], [[0, -SIDE], [0, -NORTH]], [[SIDE, 0], [WINGS, 0]], [[-SIDE, 0], [-WINGS, 0]]] as [Point, Point][]) glassVault(o, a, b, HALF, SPRING, { iron, glass: c.glass, foot: c.stone })
  // where the arms open under the dome
  for (let i = 0; i < 4; i++) {
    const on = (q: Point): Point => turned(0, 0, i * 90, q)
    pierced(o, on([CUT, SIDE]), on([-CUT, SIDE]), 1.6, SPRING - 0.1, RING, { half: HALF, foot: SPRING - 0.1, spring: SPRING, rise: HALF }, { front: c.wall, back: c.stone, jamb: c.gold }, { n: 14, solid: false })
  }
  hoop(o, 0, 0, SIDE - 3, SIDE + 5.4, RING, RING + 3, fine ? 32 : 16, c.stone)
  glassDome(o, 0, 0, domeLine(SIDE - 1, RING + 3, 43, 9, fine ? 9 : 6), { ribs: 32, iron, glass: c.glass })
}

// ---------- inside ----------
export const inside: Draw = (k, _s, fine) => {
  const c = PAINT()
  const o = new Site(k, MIDDLE, TURN, fine)
  if (!fine) return
  let [n, m] = [0, 0]
  indoors(k, 1.35, 1, () => {
    for (const r of ROWS) { const [from, of] = [n, m]; n += r.bays; m += r.open.length; shopWall(o, r.a, r.b, r.bays, LEVELS, c, { names: (i) => (r.open.includes(i) ? KEPT[of + r.open.indexOf(i)].brand.sign : (from + i) % 5 === 4 ? '' : NAMES[(from + i) % NAMES.length]), open: (i) => r.open.includes(i) }) }
    // the four short sides under the dome, with a picture of nothing in gold and blue over each
    for (let i = 0; i < 4; i++) {
      const on = (q: Point): Point => turned(0, 0, i * 90, q)
      const [a, b] = [on([SIDE, CUT]), on([CUT, SIDE])]
      shopWall(o, a, b, 3, LEVELS, c, { names: (j) => (j === 1 ? ['CAFFE OTTAGONO', 'SLOW CLOCKS', 'THE GOOD SUIT', 'GELATO SOTTOVETRO'][i] : '') })
      const f = facing(a, b)
      board(o, f, 0, f.long, SPRING, RING, c.wall, { sides: false })
      const [m, r] = [f.long / 2, 21]
      const at = (q: number, g: number, d: number): Corner => f.at(m + cos(g) * q, SPRING + 1 + sin(g) * q * 1.08, d)
      const N = 16
      for (let j = 0; j < N; j++) {
        const [g, h] = [(j / N) * PI, ((j + 1) / N) * PI]
        for (const [q0, q1, col] of [[19, r, c.gold], [13, 19, j % 2 ? c.blue : c.glass], [11.6, 13, c.gold], [0, 11.6, c.ochre]] as const) o.quad(at(q1, h, 0.4), at(q0, h, 0.4), at(q0, g, 0.4), at(q1, g, 0.4), col)
        if (j % 2) k.s.triangles([at(4, g - PI / N, 0.5), at(10.4, g, 0.5), at(4, g + PI / N, 0.5)].map((v) => o.c(...v)), c.stone)
      }
      for (const q of [r, 19, 13, 11.6]) k.s.line(...Array.from({ length: N + 1 }, (_, j) => o.c(...at(q, (j / N) * PI, 0.45))))
    }
    floor(o, c)
    // lamps on arms, along all of the walls
    for (const { a, b, bays } of ROWS) { const f = facing(a, b); for (let i = 1; i < bays; i += 2) { const t = (f.long / bays) * i; o.bar(f.at(t, 17.4, 0.9), f.at(t, 18, 3.6), 0.3, c.iron); const [x, y, z] = f.at(t, 15.6, 3.6); o.box(x, z, 1.3, 1.3, y, y + 2, roomPaint('#ffe6ad')); o.box(x, z, 1.7, 1.7, y + 2, y + 2.4, c.iron) } }
  })
  // the rooms. What stands in them is put up when somebody comes near: see keepers.ts
  indoors(k, 0.95, 0, () => {
    for (const r of ROWS) for (const i of r.open) {
      const f = facing(r.a, r.b)
      const t = (f.long / r.bays) * (i + 0.5)
      const [w, d0, d1, h] = [ROOM.wide / 2, -DOOR, -DOOR - ROOM.deep, ROOM.high]
      o.quad(f.at(t - w, FLOOR + 0.05, 0), f.at(t + w, FLOOR + 0.05, 0), f.at(t + w, FLOOR + 0.05, d1), f.at(t - w, FLOOR + 0.05, d1), c.wood)
      for (let j = 1; j < 8; j++) k.s.line(o.c(...f.at(t - w, FLOOR + 0.08, d0 + ((d1 - d0) * j) / 8)), o.c(...f.at(t + w, FLOOR + 0.08, d0 + ((d1 - d0) * j) / 8)))
      o.quad(f.at(t - w, 0, d1), f.at(t + w, 0, d1), f.at(t + w, h, d1), f.at(t - w, h, d1), c.stone, true)
      for (const s of [-1, 1]) o.quad(f.at(t + s * w, 0, d0), f.at(t + s * w, 0, d1), f.at(t + s * w, h, d1), f.at(t + s * w, h, d0), c.wall, true)
      o.quad(f.at(t - w, h, d0), f.at(t + w, h, d0), f.at(t + w, h, d1), f.at(t - w, h, d1), c.stone)
      { const [x, , z] = f.at(t, 0, (d0 + d1) / 2); o.box(x, z, 2.4, 2.4, h - 1, h - 0.1, roomPaint('#ffe6ad')) }
      const wall = (t0: number, t1: number, e0: number, e1: number) => k.solid([f.p(t0, e0), f.p(t1, e0), f.p(t1, e1), f.p(t0, e1)].map((q) => o.p(...q)), -1, h + 4)
      wall(t - w - 1, t + w + 1, d1, d1 - 1); wall(t - w - 1, t - w, d0 + 0.4, d1); wall(t + w, t + w + 1, d0 + 0.4, d1)
    }
  })
}
/** The floor: light stone in dark frames, a star under the dome, and our own signs instead of anybody's arms. */
function floor(o: Site, c: ReturnType<typeof PAINT>) {
  const { k } = o
  const y = FLOOR
  const flat = (q: Point[], d: number, col: T.Color, inked = true) => { o.lay(q, y + d, col); if (inked) k.s.line(...[...q, q[0]].map(([a, b]) => o.c(a, y + d, b))) }
  const rect = (x: number, z: number, a: number, b: number): Point[] => [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]]
  const eight = (r: number): Point[] => arc(0, 0, r, PI / 8, PI / 8 + PI * 2, 8).slice(0, -1)
  const ground = (q: Point[]) => k.solid(q.map((v) => o.p(...v)), -1, FLOOR)
  ground(rect(0, 122, HALF, 190)); ground(rect(0, -180, HALF, 112)); ground(rect(0, 0, 182, HALF)); ground([[SIDE, -CUT], [SIDE, CUT], [CUT, SIDE], [-CUT, SIDE], [-SIDE, CUT], [-SIDE, -CUT], [-CUT, -SIDE], [CUT, -SIDE]])
  o.lay([[SIDE, -CUT], [SIDE, CUT], [CUT, SIDE], [-CUT, SIDE], [-SIDE, CUT], [-SIDE, -CUT], [-CUT, -SIDE], [CUT, -SIDE]], y, c.floor)
  for (const [r, col, d] of [[59, c.dark, 0.03], [56, c.floor, 0.05], [50, c.red, 0.07], [48, c.floor, 0.09]] as const) flat(eight(r), d, col)
  for (const [r, col, d] of [[40, c.dark, 0.11], [38, c.floor, 0.13], [24, c.ochre, 0.17], [22, c.floor, 0.19], [9, c.dark, 0.23], [7.6, c.ochre, 0.25]] as const) flat(arc(0, 0, r, 0, PI * 2, 32).slice(0, -1), d, col)
  for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; const p = (r: number, g: number): Point => [cos(g) * r, sin(g) * r]; const long = i % 2 ? 30 : 37; flat([p(9, a - 0.24), p(long, a), p(9, a)], 0.21, c.blue); flat([p(9, a), p(long, a), p(9, a + 0.24)], 0.21, c.red) }
  // the arms: a frame in each bay, and in turn a comet, a ring and a cross of diamonds
  const arm = (from: number, to: number, turn: number) => {
    const on = (q: Point[]): Point[] => q.map((v) => turned(0, 0, turn, v))
    const n = round((to - from) / 19.5)
    const each = (to - from) / n
    o.lay(on(rect(0, (from + to) / 2, HALF, (to - from) / 2)), y, c.floor)
    for (const s of [-1, 1]) { flat(on(rect(s * 19.4, (from + to) / 2, 1, (to - from) / 2)), 0.03, c.dark); flat(on(rect(s * 16.8, (from + to) / 2, 0.5, (to - from) / 2)), 0.03, c.red) }
    for (let i = 0; i < n; i++) {
      const z = from + (i + 0.5) * each
      flat(on(rect(0, z, 14.6, each / 2 - 1.4)), 0.03, c.dark); flat(on(rect(0, z, 13.4, each / 2 - 2.6)), 0.05, c.floor)
      const ring = (r: number) => on(arc(0, z, r, 0, PI * 2, 14).slice(0, -1))
      if (i % 3 === 0) { flat(ring(6.2), 0.07, c.ochre); flat(ring(5), 0.09, c.floor); flat(ring(2.4), 0.11, c.red) }
      else if (i % 3 === 1) for (const x of [-8.4, 0, 8.4]) { flat(on([[x + 4, z], [x, z + 5.4], [x - 4, z], [x, z - 5.4]]), 0.07, x ? c.blue : c.red); flat(on([[x + 2, z], [x, z + 2.7], [x - 2, z], [x, z - 2.7]]), 0.09, c.floor) }
      else { flat(on([[-11, z - 3.4], [-11, z + 0.6], [6, z + 3], [6.6, z - 1]]), 0.07, c.ochre); flat(on([[-8, z - 1.6], [-8, z - 0.2], [6, z + 2], [6, z - 0.2]]), 0.09, c.floor, false); flat(on(arc(7, z + 0.6, 3.4, 0, PI * 2, 12).slice(0, -1)), 0.11, c.blue) }
      for (const s of [-1, 1]) flat(on([[s * 11.4 + 1.2, z + each * 0.5], [s * 11.4, z + each * 0.5 + 1.2], [s * 11.4 - 1.2, z + each * 0.5], [s * 11.4, z + each * 0.5 - 1.2]]), 0.06, c.ochre, false)
    }
  }
  arm(SIDE, SOUTH + 34, 0); arm(SIDE, NORTH, 180); arm(SIDE, WINGS, 90); arm(SIDE, WINGS, -90)
}
