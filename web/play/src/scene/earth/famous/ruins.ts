/** The Forum as it is today: what two thousand years, a few earthquakes and everybody who needed stones have left of it. Each stands on ground of its own, in the frame of the Colosseum; rules/places/forum.ts says where. */
import * as T from 'three'
import { FORUM } from '@/rules/places/forum'
import type { Point } from '@/rules/home/plan'
import type { Kit } from '@/scene/earth/landmarks'
import { write } from '@/engine/paint/letters'
import { Site, type Stones } from '@/scene/earth/roman/parts'
import type { Corner } from '@/engine/paint/solid'
import { dot, type Foot } from './mason'

const { cos, sin, PI, round, min } = Math
export type Draw = (k: Kit, s: Stones, fine: boolean) => void
const site = (k: Kit, id: keyof typeof FORUM, fine: boolean) => new Site(k, FORUM[id].at, FORUM[id].turn, fine)
const circle = (n: number, r: number, from = 0): Point[] => Array.from({ length: n }, (_, i) => [cos((i / n) * PI * 2 + from) * r, sin((i / n) * PI * 2 + from) * r])
/** Letters in bronze on a front, in the middle of it. */
function carve(o: Site, text: string, u: number, y: number, w: number, high: number, c: T.Color) { if (o.fine) write(o.k.s, text, high, c, (a, b) => o.c(u + a, y + b, w), 0.5) }

/** One way through it, on the top of the road: 50 feet high and 44 wide, with everything carved that can be. */
export const titus: Draw = (k, s, fine) => {
  const o = site(k, 'titus', fine)
  const { m } = o
  const hole = { half: 8.8, foot: 0, spring: 18.4, up: 8.8 }
  for (const g of [1, -1]) {
    const f: Foot = [o.p(g * 21.5, g * 7), o.p(g * -21.5, g * 7), o.p(g * 21.5, 0), o.p(g * -21.5, 0)]
    m.wall(f, 0, 33, hole, { front: s.marble, jamb: s.pale, ends: s.marble }, { arc: fine ? 12 : 6 })
    if (fine) m.ring(f, hole, 1.8, 0.4, s.pale, 11, s.trim)
    for (const u of [-19.4, -11.4, 11.4, 19.4]) {
      // half columns on tall feet
      o.box(u, g * 7.6, 4.4, 2.6, 0, 9, s.pale); o.box(u, g * 7.7, 4.9, 3, 8.4, 9.4, s.trim)
      o.column(u, g * 7.4, { r: 1.35, low: 9.4, high: 28, shaft: s.pale, stone: s.white, sides: 12, fluted: true, solid: false })
    }
    // the panels between them, and whoever flies over the arch with a wreath
    for (const u of [-15.4, 15.4]) { o.box(u, g * 7.1, 4.4, 0.5, 12, 24, s.trim); o.box(u, g * 7.3, 3.2, 0.5, 13, 23, s.pale) }
    if (fine) for (const u of [-1, 1]) o.quad([u * 9.6, 24, g * 7.2], [u * 9.2, 26.6, g * 7.2], [u * 3.4, 27.6, g * 7.2], [u * 6.2, 26.4, g * 7.2], s.trim, true)
  }
  o.beam(-21.5, 21.5, 0, 15.6, 28, 34.4, s.pale, s.marble)
  o.box(0, 0, 41, 13.6, 34.4, 48.6, s.marble, true); o.box(0, 0, 43, 15.6, 34.4, 36, s.pale); o.box(0, 0, 43.4, 16, 48.6, 50.4, s.pale)
  for (const g of [1, -1]) {
    o.box(0, g * 7, 23, 0.5, 37.4, 47.2, s.trim)
    const turned_ = new Site(k, o.at, o.turn + (g < 0 ? 180 : 0), fine)
    for (const [i, l] of ['SENATVS', 'POPVLVSQVE ROMANVS', 'DIVO TITO'].entries()) carve(turned_, l, 0, 44.2 - i * 2.9, 7.4, 1.5, s.rust)
  }
  // inside, on both sides: a procession, as far as one can still tell
  if (fine) for (const g of [1, -1]) {
    const x = g * 8.72
    const q = (w: number, y: number): Corner => [x, y, g > 0 ? -w : w]
    o.quad(q(-5.4, 8.6), q(5.4, 8.6), q(5.4, 16.6), q(-5.4, 16.6), s.trim, true)
    for (let i = 0; i < 9; i++) { const w = -4.6 + i * 1.12; const h = 13.6 + dot(i + g * 3) * 1.4; const at = (a: number, y: number): Corner => { const [, , d] = q(a, 0); return [x - g * 0.12, y, d] }; o.quad(at(w - 0.42, 8.8), at(w + 0.42, 8.8), at(w + 0.3, h), at(w - 0.3, h), i % 2 ? s.pale : s.white, true) }
  }
}

/** The three vaults of Maxentius that never came down: each 77 feet wide, with coffers as large as a room. */
export const maxentius: Draw = (k, s, fine) => {
  const o = site(k, 'maxentius', fine)
  const { m } = o
  const [R, PIER, SPRING, TOP, B, F] = [34.5, 15, 47, 93, -52, 34]
  const mids = [-1, 0, 1].map((i) => i * (R * 2 + PIER))
  const edge = 1.5 * (R * 2 + PIER) + PIER / 2
  // the floor of the whole hall, out to where its other side was
  o.slab(-edge, edge, F, 178, -9, 0.4, s.paving, s.core)
  for (let i = 0; i < 4; i++) {
    const u = -edge + i * (R * 2 + PIER) + PIER / 2
    // the piers, with what broke off of the great vault still hanging on to them
    o.slab(u - PIER / 2, u + PIER / 2, B, F, -8, SPRING, s.brick, s.brick)
    o.box(u, F + 2.4, 9, 5, 0, SPRING + 22, s.brick, true)
    const y = SPRING + 34 + dot(i) * 14
    o.crag([[u + 6, F, y], [u - 6, F, y - 5]], -12, SPRING, s.brick, s.core)
    // the feet of those on the other side
    o.ruin(u + 8, 168, u - 8, 168, 5 + dot(i * 3) * 9, 4 + dot(i * 5) * 9, -13, 0, s.brick, s.core)
  }
  mids.forEach((u, i) => {
    o.coffered(u, R, B + 5, F, SPRING, fine ? 8 : 6, 5, s.concrete, s.shade, 1.5)
    // the wall over the vault in front, and all of its top
    const n = fine ? 16 : 8
    const on = (j: number, r = R): Point => [u - cos((j / n) * PI) * r, SPRING + sin((j / n) * PI) * r]
    for (const [w, g] of [[F, 1], [B, -1]] as const) for (let j = 0; j < n; j++) {
      const [[a, y0], [b, y1]] = [on(j), on(j + 1)]
      const top = (x: number) => TOP - 3 + sin(x * 0.09 + i) * 2.4 + dot(round(x)) * 1.6
      const f: Corner[] = [[a, y0, w], [b, y1, w], [b, top(b), w], [a, top(a), w]]
      o.quad(...((g > 0 ? f : f.toReversed()) as [Corner, Corner, Corner, Corner]), s.brick)
      k.s.line(o.c(a, y0, w), o.c(b, y1, w)); k.s.line(o.c(a, top(a), w), o.c(b, top(b), w))
      o.quad([a, top(a), F], [b, top(b), F], [b, top(b), B], [a, top(a), B], s.core)
    }
    if (fine) for (let j = 0; j < 14; j++) { const [g0, g1] = [(j / 14) * PI, ((j + 1) / 14) * PI]; const q = (g: number, r: number): Corner => [u - cos(g) * r, SPRING + sin(g) * r, F + 0.12]; o.quad(q(g0, R), q(g1, R), q(g1, R + 4), q(g0, R + 4), s.brickPale, true) }
    if (i === 1) {
      // the middle one goes on in a half round end, with niches for statues
      const N = 12
      const c = (j: number, r: number): Point => { const g = PI + (j / N) * PI; return o.p(u + cos(g) * r, B + 5 + sin(g) * r) }
      for (let j = 0; j < N; j++) {
        m.wall([c(j, 33), c(j + 1, 33), c(j, 28), c(j + 1, 28)], -8, 44, null, { front: s.brick, back: s.brick, jamb: s.core, top: s.core })
        if (fine && j > 0 && j < N - 1) for (const y of [8, 24]) { const [a, b] = [c(j + 0.24, 27.9), c(j + 0.76, 27.9)]; m.face(b, a, [y, y], [y + 8, y + 8], s.shade, true) }
        const rows = 4
        const d = (jj: number, r: number, h: number): Corner => { const g = (r / rows) * PI * 0.5; const [x, z] = c(jj, 28 * cos(g) + h); return [x, 44 + sin(g) * (28 + h), z] }
        for (let r = 0; r < rows; r++) { k.quad(d(j, r, 0), d(j + 1, r, 0), d(j + 1, r + 1, 0), d(j, r + 1, 0), s.concrete, fine); k.quad(d(j, r, 4), d(j + 1, r, 4), d(j + 1, r + 1, 4), d(j, r + 1, 4), s.core) }
      }
    } else {
      // two rows of three windows, and the sky in all of them
      for (let j = 0; j < 3; j++) {
        const [a, b] = [u - R + (j * R * 2) / 3, u - R + ((j + 1) * R * 2) / 3]
        const f = o.foot(a, B, b, B, 5)
        m.wall(f, -8, 27, { half: 7, foot: 7, spring: 15, up: 7 }, { front: s.brick, back: s.brick, jamb: s.core }, { arc: fine ? 9 : 4 })
        m.wall(f, 27, j === 1 ? TOP - 12 : SPRING + 20, { half: 7, foot: 33, spring: 46, up: 7 }, { front: s.brick, back: s.brick, jamb: s.core }, { arc: fine ? 9 : 4 })
      }
    }
  })
  // a piece of the ceiling lies where it came down, and grass grows on it
  if (fine) { o.rubble(-40, 96, 150, 60, 14, 0.4, [s.core, s.brick, s.trim]); o.fallen(70, 120, 3.2, 14, 24, 0.4, s.white); o.stump(110, 60, 3.1, 0.4, 9, s.white, s.pale) }
}

/** The round temple with its green door, which nobody has ever taken off, and the church behind it with a court of its own. */
export const romulus: Draw = (k, s, fine) => {
  const o = site(k, 'romulus', fine)
  const { m } = o
  const N = fine ? 20 : 10
  const [R, H] = [24, 33]
  const c = (i: number, r: number, y: number): Corner => { const g = (i / N) * PI * 2; return o.c(cos(g) * r, y, sin(g) * r) }
  k.loft([0, 1].map((j) => Array.from({ length: N }, (_, i) => c(i, R, j ? H : -10))), s.brick, false)
  k.solid(circle(12, R).map(([u, w]) => o.p(u, w)), -10, H + 8)
  for (const [y0, y1, r] of [[H - 2, H, 1.3], [H, H + 1.4, 2]] as const) k.loft([Array.from({ length: N }, (_, i) => c(i, R + r - 0.8, y0)), Array.from({ length: N }, (_, i) => c(i, R + r, y0 + 0.3)), Array.from({ length: N }, (_, i) => c(i, R + r, y1)), Array.from({ length: N }, (_, i) => c(i, R - 2, y1 + 0.1))], s.trim)
  // tiles over the dome, and a lantern on top
  k.loft([[R + 1, H + 1.4], [R * 0.86, H + 7], [R * 0.6, H + 12], [6, H + 15.6]].map(([r, y]) => Array.from({ length: N }, (_, i) => c(i, r, y))), s.tilesOld, false)
  o.drum(0, 0, 5.4, H + 15, H + 26, s.cream, 8); o.drum(0, 0, 6.2, H + 25.4, H + 26.4, s.trim, 8); k.cone(...o.at, 6, H + 26.4, H + 32, s.tilesOld, 8); o.drum(0, 0, 0.3, H + 32, H + 35, s.iron, 5)
  if (fine) for (let i = 0; i < 8; i += 2) { const g = ((i + 0.5) / 8) * PI * 2; const q = (a: number, y: number) => o.c(cos(g) * 5.06 - sin(g) * a, y, sin(g) * 5.06 + cos(g) * a); k.quad(q(-1, H + 17.4), q(1, H + 17.4), q(1, H + 23.6), q(-1, H + 23.6), s.glass, true) }
  // its front bends in towards the door
  o.slab(-9, 9, 12, 26.4, -10, 0.5, s.travertine, s.travertine)
  o.slab(-9, 9, 19, 24, -10, 25, s.brick); for (const g of [-1, 1]) {
    const f = [[9, 24], [17, 28], [26, 36]] as Point[]
    f.slice(1).forEach(([u1, w1], i) => { const [u0, w0] = f[i]; const [a, b]: [Point, Point] = g > 0 ? [[u1, w1], [u0, w0]] : [[-u0, w0], [-u1, w1]]; m.wall(o.foot(...a, ...b, -3), -10, 20 - i * 5, null, { front: s.brick, back: s.brick, jamb: s.core, ends: s.brick, cope: s.trim }) })
    // two columns of a red that comes from Egypt
    o.box(g * 7.2, 27, 4.4, 4.4, -10, 4.4, s.marble, true)
    o.column(g * 7.2, 27, { r: 1.35, low: 4.4, high: 21.4, shaft: s.porphyry, stone: s.white })
  }
  o.beam(-9.6, 9.6, 26, 5.4, 21.4, 26.4, s.white, s.marble)
  o.box(0, 24.2, 11, 1, 0.5, 19, s.white); o.box(0, 24.5, 8, 1, 0.5, 17, s.bronze)
  if (fine) { for (const u of [-2, 2]) for (const [a, b] of [[1.6, 7.6], [8.8, 15.6]]) { o.quad([u - 1.5, a, 25.05], [u + 1.5, a, 25.05], [u + 1.5, b, 25.05], [u - 1.5, b, 25.05], s.bronze, true) } o.quad([-0.08, 0.6, 25.06], [0.08, 0.6, 25.06], [0.08, 17, 25.06], [-0.08, 17, 25.06], s.dark) }
  o.steps(-8, 8, 26.6 + 3, 0.5, -3, s.travertine)
  // the hall behind it is a church, and the wall in front of that is older than either
  o.box(4, -88, 62, 128, -10, 52, s.cream, true); { const r = new Site(k, o.p(4, -88), o.turn, fine); k.s.stand(o.at); r.roof(31, -64, 64, 52, 66, s.tiles); for (const g of [1, -1]) { const q: Corner[] = [[-31, 52, g * 64], [31, 52, g * 64], [0, 66, g * 64]]; k.s.triangles((g > 0 ? q : q.toReversed()).map((v) => r.c(...v)), s.cream) } }
  if (fine) for (const g of [-1, 1]) for (let i = 0; i < 6; i++) { const w = -140 + i * 19; const q = (d: number, y: number): Corner => [4 + g * 31.1, y, w - g * d]; o.quad(q(-2.6, 32), q(2.6, 32), q(2.6, 44), q(-2.6, 44), s.glass, true) }
  for (const [u, w, a, b, h] of [[-54, -100, 34, 150, 38], [-92, -162, 110, 30, 38], [-136, -100, 26, 126, 34]] as const) o.house(u, w, a, b, h, h > 35 ? s.peach : s.ochre, s, { storeys: 3 })
}

/** A temple for an empress and then for her husband, and the church that somebody put inside. */
export const faustina: Draw = (k, s, fine) => {
  const o = site(k, 'faustina', fine)
  const [H, half, front] = [15, 33, 83]
  o.slab(-half, half, -47, front, -12, H, s.paving, s.tuff)
  o.steps(-half + 5, half - 5, front, H, 1, s.tuff, 1.3, s.core)
  const pillar = { r: 2.45, low: H, high: H + 56, shaft: s.cipollino, stone: s.white, sides: 16 }
  for (let i = 0; i < 6; i++) o.column(-29 + i * 11.6, front - 5, pillar)
  for (const u of [-29, 29]) for (const w of [front - 17.5, front - 30]) o.column(u, w, pillar)
  o.beam(-31.4, 31.4, front - 5, 5, H + 56, H + 66, s.white, s.marble); for (const g of [-1, 1]) o.box(g * 29, front - 21, 5, 27, H + 56, H + 64.5, s.white)
  carve(o, 'DIVO ANTONINO ET', 0, H + 61.6, front - 2.2, 2, s.rust); carve(o, 'DIVAE FAVSTINAE EX S C', 0, H + 57.4, front - 2.4, 1.7, s.rust)
  // the old walls of grey stone, and the church that looks out of them
  for (const g of [-1, 1]) { o.box(g * 30.5, 2, 5, 96, H, H + 54, s.tuff, true); o.box(g * 30.5, 2, 6.4, 97, H + 54, H + 58, s.trim) }
  o.box(0, 0, 56, 92, H, H + 62, s.cream, true)
  const w = 47
  o.box(0, w, 58, 6, H, H + 66, s.cream, true); o.box(0, w, 61, 8.4, H + 66, H + 68.6, s.pale)
  o.box(0, w, 40, 5, H + 68.6, H + 92, s.cream, true)
  for (const u of [-26, -17, 17, 26]) o.box(u, w + 3.4, 4, 1.4, H, H + 66, s.pale)
  for (const u of [-17, -9, 9, 17]) o.box(u, w + 2.9, 3.2, 1.2, H + 68.6, H + 92, s.pale)
  // two pieces of a round gable that never meet
  for (const g of [-1, 1]) for (let i = 0; i < 5; i++) { const q = (j: number, r: number): Corner => { const a = (j / 5) * 1.05; return [g * sin(a + 0.24) * r, H + 92 + cos(a + 0.24) * r - 13, w + 4] }; const f = [q(i, 19), q(i + 1, 19), q(i + 1, 22.5), q(i, 22.5)]; o.quad(...((g > 0 ? f : f.toReversed()) as [Corner, Corner, Corner, Corner]), s.pale, true); const b = f.map(([a, y]): Corner => [a, y, w - 2]); o.quad(f[3], f[2], b[2], b[3], s.pale) }
  o.box(0, w, 44, 7, H + 92, H + 94.4, s.pale); o.box(0, w, 9, 5, H + 94.4, H + 103, s.cream)
  o.quad([-4, H + 72, w + 2.7], [4, H + 72, w + 2.7], [4, H + 86, w + 2.7], [-4, H + 86, w + 2.7], s.glass, true)
  // a door that has been too high up ever since they dug
  o.quad([-4.6, H + 22, w + 3.2], [4.6, H + 22, w + 3.2], [4.6, H + 38, w + 3.2], [-4.6, H + 38, w + 3.2], s.wood, true)
  o.roof(28, -47, 44, H + 62, H + 78, s.tiles)
}

/** What is left of a hall with shops: its floor in all colors, and the feet of its columns in rows. */
export const aemilia: Draw = (k, s, fine) => {
  const o = site(k, 'aemilia', fine)
  o.slab(-138, 138, -42, 40, -6, 0.6, s.paving, s.core)
  const paints = ['#c9a08c', '#b9c1a6', '#e9d9b4', '#a88f9c'].map((c) => new T.Color(c))
  if (fine) for (let i = 0; i < 26; i++) for (let j = 0; j < 4; j++) if (dot(i * 3.1 + j * 7.7) > 0.45) o.lay([[-128 + i * 9.8, -16 + j * 8], [-119 + i * 9.8, -16 + j * 8], [-119 + i * 9.8, -8.6 + j * 8], [-128 + i * 9.8, -8.6 + j * 8]], 0.64 + 0.004 * j, paints[(i + j * 2) % 4])
  for (let i = 0; i < 16; i++) for (const w of [-34, -20, 20]) { const d = dot(i * 5.3 + w); if (d > 0.14) o.stump(-124 + i * 16.5, w, 1.5, 0.6, d > 0.88 ? 12 : 1.4 + d * 4, i % 3 ? s.granite : s.cipollino, s.white) }
  // the shops in front of it, wall by wall
  for (let i = 0; i <= 12; i++) o.ruin(-138 + i * 23, 41, -138 + i * 23, 62, 5 + dot(i) * 9, 3 + dot(i * 3) * 5, 2.6, -6, s.tuff, s.core)
  for (let i = 0; i < 12; i++) o.ruin(-138 + i * 23, 41, -115 + i * 23, 41, 6 + dot(i * 2) * 9, 5 + dot(i * 4) * 7, 2.6, -6, s.tuff, s.core)
  if (fine) { o.rubble(60, 74, 170, 9, 26, 0, [s.white, s.trim, s.marble]); o.fallen(-60, 74, 1.5, 11, 8, 0, s.granite); o.fallen(12, 75, 1.4, 9, -5, 0, s.cipollino) }
}

/** Where the senate sat: a plain box of brick with a floor that is anything but. */
export const curia: Draw = (k, s, fine) => {
  const o = site(k, 'curia', fine)
  const { m } = o
  const [half, B, F, H] = [31, -46, 46, 66]
  const coat = { front: s.brickPale, back: s.cream, jamb: s.trim }
  m.wall([o.p(half, F), o.p(-half, F), o.p(half, F - 4), o.p(-half, F - 4)], -4, 26, { half: 6, foot: 1.6, spring: 21, up: 0.01 }, coat, { arc: 1 })
  // three windows over the door
  for (const i of [-1, 0, 1]) m.wall([o.p((i + 0.5) * (half * 2 / 3), F), o.p((i - 0.5) * (half * 2 / 3), F), o.p((i + 0.5) * (half * 2 / 3), F - 4), o.p((i - 0.5) * (half * 2 / 3), F - 4)], 26, H, { half: 5, foot: 34, spring: 45, up: 5 }, coat, { arc: 7 })
  m.wall([o.p(-half, B), o.p(half, B), o.p(-half, B + 4), o.p(half, B + 4)], -4, H, null, coat)
  for (const g of [-1, 1]) m.wall(g > 0 ? [o.p(half, B), o.p(half, F), o.p(half - 4, B), o.p(half - 4, F)] : [o.p(-half, F), o.p(-half, B), o.p(-half + 4, F), o.p(-half + 4, B)], -4, H, null, coat)
  o.slab(-half + 4, half - 4, B + 4, F, -5, 1.6, s.marble, s.core)
  // porphyry and serpentine, in rounds and squares
  if (fine) { for (let i = 0; i < 6; i++) for (const j of [-1, 0, 1]) { const [u, w] = [j * 7.4, -30 + i * 12]; o.lay([[u - 3.2, w - 5], [u + 3.2, w - 5], [u + 3.2, w + 5], [u - 3.2, w + 5]], 1.65, (i + j) % 2 ? s.porphyry : s.bronze); o.lay(circle(10, 2.3).map(([a, b]) => [u + a, w + b]), 1.69, (i + j) % 2 ? s.white : s.rose) }
    // three low steps on each side, where three hundred of them had their chairs
    for (const g of [-1, 1]) for (let i = 0; i < 3; i++) o.slab(g > 0 ? 13 + i * 5 : -half + 4, g > 0 ? half - 4 : -13 - i * 5, B + 4, F - 10, 1.6 + i * 0.75, 1.6 + (i + 1) * 0.75, s.white, s.trim)
    o.box(0, B + 9, 14, 7, 1.6, 4.6, s.marble, true); o.statue(0, B + 9, 4.6, 7.6, 0, s.porphyry, false) }
  o.box(0, 0, half * 2, 92, H - 1.4, H, s.wood)
  o.gable(half, 0, H, H + 15, 92, s.trim, s.brickPale); o.roof(half, B, F, H + 1.4, H + 17, s.tiles, 3)
  for (const i of [-1, 1]) o.box(i * 7.6, F - 6.6, 0.7, 5.4, 1.6, 20.8, s.bronze, true)
  o.box(0, F + 0.2, 16, 1, 21, 23, s.pale)
  o.steps(-14, 14, F, 1.6, -1, s.travertine)
}

/** Three ways through it and 69 feet high, for one who won wars in the east. Of its six lines of bronze letters only the holes are left. */
export const severus: Draw = (k, s, fine) => {
  const o = site(k, 'severus', fine)
  const { m } = o
  const D = 11
  for (const g of [1, -1]) {
    for (const [u0, u1, half, spring] of [[-37.5, -13.5, 5, 18], [-13.5, 13.5, 11.4, 29], [13.5, 37.5, 5, 18]]) {
      const f: Foot = [o.p(g * u1, g * D), o.p(g * u0, g * D), o.p(g * u1, 0), o.p(g * u0, 0)]
      const hole = { half, foot: 0, spring, up: half }
      m.wall(f, 0, 44, hole, { front: s.marble, jamb: s.pale }, { arc: fine ? 11 : 5 })
      if (fine) m.ring(f, hole, 1.8, 0.4, s.pale, 11, s.trim)
      // the wars themselves, over the small ways: a city, and everybody on the way to it
      if (half < 9) { const mid = (u0 + u1) / 2; o.box(g * mid, g * (D + 0.1), 18, 0.7, 26.4, 41, s.trim); if (fine) for (let i = 0; i < 26; i++) { const [u, y] = [mid - 8 + dot(i * 3 + mid) * 16, 27.2 + (i % 4) * 3.3]; const q = (a: number, b: number): Corner => [g * (u + a), y + b, g * (D + 0.55)]; o.quad(q(-0.55, 0), q(0.55, 0), q(0.36, 2.4), q(-0.36, 2.4), i % 3 ? s.pale : s.white, true) } }
    }
    for (const u of [-34.6, -15.4, 15.4, 34.6]) {
      o.box(u, g * (D + 4.4), 5.8, 6, 0, 10.6, s.marble, true); o.box(u, g * (D + 4.4), 6.6, 6.8, 10.6, 11.8, s.trim)
      o.column(u, g * (D + 4.4), { r: 1.75, low: 11.8, high: 42, shaft: s.pale, stone: s.white, sides: 14, fluted: true })
      o.box(u, g * (D + 3), 5.4, 7.4, 42, 46.6, s.pale); o.box(u, g * (D + 3), 7, 9.4, 46.6, 48.4, s.pale)
    }
  }
  for (const g of [-1, 1]) m.toward(o.p(g * 37.5, -D), o.p(g * 37.5, D), 0, 44, s.marble, o.way(g, 0), true)
  o.beam(-37.5, 37.5, 0, 2 * D + 1, 42, 48.4, s.pale, s.marble)
  o.box(0, 0, 73, 19, 48.4, 67, s.marble, true); o.box(0, 0, 77, 23, 67, 69, s.pale)
  for (const g of [0, 180]) { const f = new Site(k, o.at, o.turn + g, fine); f.box(0, 9.6, 66, 0.6, 50, 65.6, s.trim); ['IMP CAES LVCIO SEPTIMIO M FIL', 'SEVERO PIO PERTINACI AVG', 'OB REM PVBLICAM RESTITVTAM', 'INSIGNIBVS VIRTVTIBVS', 'S P Q R'].forEach((l, i) => carve(f, l, 0, 62 - i * 2.8, 10, 1.4, s.rust)) }
}

/** Eight columns and a beam, which is the picture of the whole Forum that everybody takes home. */
export const saturn: Draw = (k, s, fine) => {
  const o = site(k, 'saturn', fine)
  const H = 13
  o.slab(-36, 36, -44, 40, -34, H, s.tuff, s.tuff)
  o.slab(-38, 38, 28, 42, -34, H + 0.6, s.travertine, s.travertine)
  const col = (u: number, w: number, i: number) => o.column(u, w, { r: 2.3, low: H + 0.6, high: H + 37, order: 'ionic', shaft: i === 2 || i > 5 ? s.rose : s.granite, stone: s.white, sides: 16 })
  for (let i = 0; i < 6; i++) col(-31 + i * 12.4, 36, i)
  for (const g of [-1, 1]) col(g * 31, 24, 6)
  o.beam(-33.4, 33.4, 36, 4.8, H + 37, H + 44.6, s.white, s.trim)
  for (const g of [-1, 1]) o.box(g * 31, 28, 4.6, 13, H + 37, H + 43.8, s.white)
  // the wall over it is of brick, and has forgotten its gable
  o.crag([[33, 38, H + 53], [12, 38, H + 55], [-9, 38, H + 53.4], [-33, 38, H + 48]], -3.4, H + 44.6, s.brick, s.core)
  carve(o, 'SENATVS POPVLVSQVE ROMANVS', 0, H + 40, 38.6, 1.7, s.rust)
  if (fine) o.rubble(0, -8, 60, 50, 12, H, [s.tuff, s.core, s.white])
}

/** Three columns of a temple for one who died with a joke: he thought that he was turning into a god. */
export const vespasian: Draw = (k, s, fine) => {
  const o = site(k, 'vespasian', fine)
  const H = 10
  o.slab(-28, 28, -40, 26, -40, H, s.core, s.tuff)
  for (const [u, w] of [[-24, 20], [-12.4, 20], [-24, 8.4]]) { o.box(u, w, 7.4, 7.4, H, H + 3, s.trim, true); o.column(u, w, { r: 2.5, low: H + 3, high: H + 50, shaft: s.white, stone: s.pale, sides: 16, fluted: true }) }
  o.beam(-27, -9.6, 20, 5, H + 50, H + 60, s.white, s.trim); o.box(-24, 11, 5, 14, H + 50, H + 57, s.white)
  o.box(16, -16, 20, 16, H, H + 9, s.core, true)
}

/** The stand for whoever had something to say, and the bronze noses of the ships on it. */
export const rostra: Draw = (k, s, fine) => {
  const o = site(k, 'rostra', fine)
  o.slab(-39, 39, -26, 0, -6, 11, s.paving, s.tuff)
  o.box(0, 0.6, 79, 2, 10, 11.6, s.trim)
  if (fine) for (let i = 0; i < 12; i++) { const u = -34 + i * 6.2; o.quad([u - 0.5, 4, 0.1], [u + 0.5, 4, 0.1], [u + 0.5, 6.4, 0.1], [u - 0.5, 6.4, 0.1], s.dark) }
  // steps behind it, in a bow
  for (let i = 0; i < 5; i++) o.slab(-30 + i * 2, 30 - i * 2, -26 - (5 - i) * 2.4, -26, -6, 1.6 + i * 1.8, s.travertine, s.trim)
}

/** The last thing that anybody put up here: a column for an emperor who was in town once. And the seven bases that nobody has a name for. */
export const phocas: Draw = (k, s, fine) => {
  const o = site(k, 'phocas', fine)
  for (let i = 0; i < 6; i++) o.slab(-14 + i * 1.5, 14 - i * 1.5, -14 + i * 1.5, 14 - i * 1.5, i ? i * 1.1 - 0.6 : -4, (i + 1) * 1.1, s.travertine, s.trim)
  o.box(0, 0, 9, 9, 6.6, 17, s.marble, true); o.box(0, 0, 10.2, 10.2, 16.4, 17.8, s.pale)
  o.column(0, 0, { r: 2.3, low: 17.8, high: 62, shaft: s.white, stone: s.pale, sides: 16, fluted: true })
  // the seven stand in a row along the square, and two of them have their column back
  for (let i = 0; i < 7; i++) {
    const [u, w] = [18 + i * 25, 62]
    const full = i === 2 || i === 5
    o.box(u, w, 12, 12, -4, full ? 13 : 7 + dot(i * 3) * 6, s.brick, true); o.box(u, w, 13.4, 13.4, -4, 1.4, s.trim, true)
    if (full) { o.box(u, w, 13, 13, 13, 14.2, s.trim); o.column(u, w, { r: 2.1, low: 14.2, high: 52, shaft: i === 2 ? s.rose : s.granite, stone: s.white, sides: 14 }) }
  }
}

/** The largest hall on the square: a floor on steps, and the feet of the piers in their rows. */
export const julia: Draw = (k, s, fine) => {
  const o = site(k, 'julia', fine)
  const [A, B] = [156, 78]
  // steps to the square and to the street beside it
  for (let i = 0; i < 4; i++) { const d = (3 - i) * 1.5; o.slab(-A, A + d, -B - d, B, -4, 0.7 + i * 0.75, s.paving, s.trim) }
  const H = 2.95
  for (let i = 0; i < 18; i++) for (let j = 0; j < 8; j++) {
    if (j > 2 && j < 5 && i > 1 && i < 16) continue
    const [u, w] = [-148 + i * 17.4, -70 + j * 20]
    const d = dot(i * 7.1 + j * 3.3)
    if (d < 0.06) continue
    o.box(u, w, 6.2, 6.2, H, H + 0.7, s.trim); o.box(u, w, 5, 5, H + 0.7, H + 1.6 + d * 3, d > 0.6 ? s.brick : s.core, true)
  }
  // one corner that somebody built up again, to show what it was like
  for (const [i, j] of [[0, 0], [1, 0], [2, 0]]) {
    const u = -148 + i * 17.4
    const w = -70 + j * 20
    o.box(u, w, 5.6, 5.6, H + 0.7, 22, s.travertine, true); o.drum(u, w - 2.8, 1.5, H + 0.7, 20.4, s.pale, 12); o.box(u, w - 2.8, 4, 3.6, 20.4, 22, s.trim)
    if (i) { const f: Foot = [o.p(u - 14.6, w - 2.4), o.p(u - 2.8, w - 2.4), o.p(u - 14.6, w + 2.4), o.p(u - 2.8, w + 2.4)]; o.m.wall(f, 15.6, 25, { half: 5.6, foot: 15.6, spring: 15.8, up: 5.6 }, { front: s.travertine, back: s.travertine, jamb: s.trim, top: s.core }) }
  }
  o.box(-130.6, -70, 41, 6.4, 25, 27.4, s.trim)
  if (fine) { o.rubble(20, -4, 230, 26, 22, H, [s.white, s.trim, s.travertine]); o.fallen(40, 6, 1.7, 13, 12, H, s.granite); o.statue(-60, 0, H + 3.2, 7, 160, s.white, false); o.plinth(-60, 0, 3.4, 3.2, H, s.marble, s.trim) }
}

/** Three columns that have been standing by themselves for so long that they have a name: the three sisters. */
export const castor: Draw = (k, s, fine) => {
  const o = site(k, 'castor', fine)
  const H = 21
  // the platform, without the stone that was on it
  o.slab(-29, 34, -46, 38, -6, 12, s.core, s.core)
  o.ruin(34, 40, -31, 40, 17, 20, -10, -6, s.core, s.core, 0.4); o.ruin(-32, 40, -32, -48, 20, 19, -9, -6, s.core, s.core, 0.3); o.ruin(-31, -48, 34, -48, 14, 9, 8, -6, s.core, s.core, 0.5); o.ruin(35, -48, 35, 40, 8, 16, 8, -6, s.core, s.core, 0.5)
  for (let i = 0; i < 3; i++) { const w = -24 + i * 12.6; o.box(-36, w, 9, 9, -6, H, s.tuff, true); o.box(-36, w, 9.8, 9.8, H - 1.4, H, s.trim); o.column(-36, w, { r: 2.45, low: H, high: H + 48.6, shaft: s.white, stone: s.pale, sides: 16, fluted: true }) }
  { const f = new Site(k, o.p(-36, -11.4), o.turn + 90, fine); k.s.stand(o.at); f.beam(-17.6, 17.6, 0, 5.4, H + 48.6, H + 60, s.white, s.pale) }
}

/** The spot where they burned Caesar: a low mound under a tin roof. There are fresh flowers on it, every day. */
export const caesar: Draw = (k, s, fine) => {
  const o = site(k, 'caesar', fine)
  o.slab(-34, 34, -40, 8, -5, 9, s.core, s.core)
  for (const g of [-1, 1]) o.box(g * 22, 14, 24, 13, -5, 8, s.tuff, true)
  // the altar in the niche, and the roof over it
  o.box(0, 13, 10, 6, -4, 2.6, s.core, true)
  for (const u of [-11, 11]) for (const w of [6, 20]) o.bar([u, -4, w], [u, w > 10 ? 11 : 12.6, w], 0.5, s.iron)
  o.quad([-12.5, 12.8, 5], [-12.5, 11, 21.6], [12.5, 11, 21.6], [12.5, 12.8, 5], s.lead, true)
  if (fine) for (let i = 0; i < 12; i++) { const [u, w] = [-3.6 + dot(i) * 7.2, 11.4 + dot(i * 5) * 3]; k.s.add(new T.IcosahedronGeometry(0.34 + dot(i * 3) * 0.2, 0).translate(...o.c(u, 2.9, w)), [s.rust, s.pale, s.ochre, s.rose][i % 4], 180) }
}

/** The round house of the fire that never went out, or a slice of it. */
export const vesta: Draw = (k, s, fine) => {
  const o = site(k, 'vesta', fine)
  const { m } = o
  const N = 20
  o.shape(circle(18, 25), -8, 4, s.core, s.core); o.shape(circle(18, 21), 4, 7.4, s.trim, s.core)
  const on = (i: number, r: number): Point => { const g = -0.5 + (i / N) * PI * 2; return [cos(g) * r, sin(g) * r] }
  for (let i = 0; i < 4; i++) {
    const [u, w] = on(i, 21.4)
    o.box(u, w, 4.4, 4.4, 1, 9.4, s.white, true); o.column(u, w, { r: 1.05, low: 9.4, high: 25.4, shaft: s.white, stone: s.pale, sides: 12, fluted: true })
    if (i < 3) {
      const f: Foot = [o.p(...on(i + 1, 23)), o.p(...on(i, 23)), o.p(...on(i + 1, 19.8)), o.p(...on(i, 19.8))]
      m.wall(f, 25.4, 30, null, { front: s.white, back: s.white, jamb: s.white, top: s.trim, ends: s.white, cope: s.pale }, { inked: true })
      m.wall([o.p(...on(i + 1, 15.2)), o.p(...on(i, 15.2)), o.p(...on(i + 1, 13.6)), o.p(...on(i, 13.6))], 7.4, 25.4, null, { front: s.marble, back: s.marble, jamb: s.white, top: s.trim, ends: s.marble })
    }
  }
  if (fine) o.rubble(-10, 30, 40, 9, 9, 0, [s.white, s.core])
}

/** Where those lived who kept the fire: a garden with two pools and roses, and they stand along it, most of them without a head. */
export const vestals: Draw = (k, s, fine) => {
  const o = site(k, 'vestals', fine)
  const [A, B] = [112, 36]
  // garden
  for (const [u0, u1] of [[-70, -30], [-14, 14], [32, 66]]) { o.slab(u0, u1, -9, 9, -3, 0.9, s.trim, s.trim); o.lay([[u0 + 2, -7], [u1 - 2, -7], [u1 - 2, 7], [u0 + 2, 7]], 0.95, u0 === -14 ? s.lawn : s.water) }
  for (const g of [-1, 1]) { o.slab(-A, A, g > 0 ? 21 : -23, g > 0 ? 23 : -21, -3, 0.5, s.trim); for (let i = 0; i < 17; i++) if (dot(i * 3 + g) > 0.2) o.stump(-104 + i * 13, g * 22, 0.95, 0.5, 1.2 + dot(i * 5 + g) * 3.4, i % 2 ? s.cipollino : s.rose, s.white) }
  for (let i = 0; i < 12; i++) { const u = -96 + i * 16.6; o.plinth(u, -28.6, 3.2, 3.8 + dot(i) * 1.2, 0, s.marble, s.trim); if (dot(i * 9) > 0.14) o.statue(u, -28.6, 3.8 + dot(i) * 1.2, 6.6, dot(i * 2) * 30 - 15, s.white, dot(i * 4) > 0.55) }
  if (fine) for (let i = 0; i < 26; i++) { const [u, w] = [-92 + i * 7.4, i % 2 ? 13.5 : -13.5]; k.s.add(new T.IcosahedronGeometry(1.1 + dot(i) * 0.5, 1).scale(1.2, 0.8, 1).translate(...o.c(u, 0.9, w)), i % 5 ? s.lawn : s.rose, 180) }
  // the rooms around it, in brick, highest at the foot of the hill
  o.ruin(-A - 4, -B, A, -B, 5, 9, -2.6, -4, s.brick, s.core)
  for (let i = 0; i <= 9; i++) { const u = -A + i * 24.8; o.ruin(u, B + 24, u, B, 22 + dot(i) * 9, 12 + dot(i * 3) * 6, 2.8, -4, s.brick, s.core) }
  for (let i = 0; i < 9; i++) { const u = -A + i * 24.8; const h = [12 + dot(i * 3) * 6, 12 + dot(i * 3 + 3) * 6]; const f = o.foot(u + 24.8, B, u, B, -2.8); o.m.wall(f, -4, min(...h), i % 2 ? { half: 4, foot: 0, spring: 6, up: 4 } : { half: 2.6, foot: 0, spring: 8.4, up: 0.8 }, { front: s.brick, back: s.brick, jamb: s.core, top: s.core }, { arc: 7 }); o.ruin(u + 24.8, B + 24, u, B + 24, 24 + dot(i * 7) * 12, 23 + dot(i * 5) * 12, -3.4, -4, s.brick, s.core) }
  o.ruin(A + 2, B + 24, A + 2, -B, 26, 10, 2.8, -4, s.brick, s.core, 0.4)
  { const n = 6; for (let i = 0; i < n; i++) { const u = A + 26 - i * 4; o.ruin(u + 8, -20 + i * 14, u - 20, -20 + i * 14, 8 + dot(i) * 8, 7 + dot(i * 3) * 10, 2.6, -4, s.brick, s.core) } }
}

/** The arches that hold up the hill, or the palace on it: three storeys of brick with nothing in them but shade. */
export const palace: Draw = (k, s, fine) => {
  const o = site(k, 'palace', fine)
  const each = 27
  const rows = [{ w: -34, low: -38, spring: 12, high: 32, from: -6, many: 11 }, { w: -12, low: 20, spring: 44, high: 64, from: -5, many: 9 }, { w: 12, low: 56, spring: 72, high: 88, from: -4, many: 5 }]
  for (const [j, r] of rows.entries()) {
    for (let i = 0; i < r.many; i++) {
      const u = (r.from + i) * each
      const f = o.foot(u, r.w, u + each, r.w, 5)
      const broken = j === 2 ? 3 + dot(i * 3) * 9 : dot(i * 5 + j) > 0.8 ? 5 : 0
      o.m.wall(f, r.low, r.high - broken, { half: 9.4, foot: r.low, spring: r.spring, up: 9.4 }, { front: s.brick, back: s.brick, jamb: s.core, top: s.core, ends: s.brick }, { arc: fine ? 10 : 5 })
      if (fine) o.m.ring(f, { half: 9.4, foot: r.low, spring: r.spring, up: 9.4 }, 2.2, 0.16, s.brickPale, 13)
      // rooms behind each, until it gets too dark to tell
      o.box(u, r.w + 13, 4, 18, r.low, r.high - broken - 2, s.brick, true)
      o.m.vault([o.p(u + 2, r.w + 5), o.p(u + 2, r.w + 24), o.p(u + each - 2, r.w + 5), o.p(u + each - 2, r.w + 24)], [r.spring, r.spring], 9.4, s.concrete, fine ? 6 : 4)
    }
    const [u0, u1] = [r.from * each, (r.from + r.many) * each]
    o.box((u0 + u1) / 2, r.w + 25, u1 - u0, 3, r.low, r.high - 2, s.dark)
    // seen from the hill: a brick wall down to the ground, with arches that somebody filled in
    const back = o.foot(u1, r.w + 31, u0, r.w + 31, 4.5)
    o.m.wall(back, -44, r.high - 1, null, { front: s.brick, back: s.dark, jamb: s.core, top: s.core, ends: s.brick })
    if (fine) for (let i = 0; i < r.many; i++) {
      const blind = { half: 8, foot: -20, spring: r.high - 15, up: 8, at: (i + 0.5) / r.many }
      o.m.ring(back, blind, 2, 0.3, s.brickPale, 11)
      for (const q of [-8, 8]) o.box(u1 - (i + 0.5) * each + q, r.w + 31.2, 1.6, 1, -30, r.high - 15, s.brickPale)
    }
    for (const u of [u0, u1]) o.box(u, r.w + 13, 4, 32, -30, r.high - (j < 2 ? 1 : 6), s.brick, true)
    if (j === 2) o.slab(u0, u1, r.w + 6, r.w + 31, r.high - 14, r.high - 11, s.lawn, s.core)
    if (j < 2) o.slab(u0, u1, r.w + 4, r.w + 30, r.high - 4, r.high - 1, s.lawn, s.core)
  }
}
/** The great hall behind the temple of Castor: four walls as high as a house of eight storeys, and no roof. */
export const hall: Draw = (k, s, fine) => {
  const o = site(k, 'hall', fine)
  const [a, b] = [46, 50]
  for (const [u0, w0, u1, w1, h0, h1] of [[-a, b, a, b, 78, 58], [a, -b, -a, -b, 34, 52], [-a, -b, -a, b, 52, 78], [a, b, a, -b, 58, 34]]) o.ruin(u0, w0, u1, w1, h0, h1, 7, -34, s.brick, s.core, 0.16)
  if (fine) { o.rubble(0, 0, 60, 60, 12, 0, [s.brick, s.marble, s.core]); o.rubble(-30, -66, 60, 14, 7, 0, [s.marble, s.brick]) }
}
