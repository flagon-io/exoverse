/** The Colosseum over the ground: a wall of arches that one goes in through, corridors around and around, stairs, seats and an arena. Its plan is in rules/places/colosseum.ts, and what is under it in colosseum-deep.ts. */
import * as T from 'three'
import { at, bayOf, BAYS, crest as crestNow, DECK, DOWN, fallen as hasFallen, FLOOR, GATES, bayFor, isGate, lower, oval, RIM, RINGS, roman, tall as isTall, TALL0, TALL1, upper, LIFT, RAMP, LANES, BRIDGE, SEATS } from '@/rules/places/colosseum'
import type { Point } from '@/rules/home/plan'
import { made } from '@/engine/paint/finishes'
import type { Kit } from '@/scene/earth/landmarks'
import { write } from '@/engine/paint/letters'
import type { Corner } from '@/engine/paint/solid'
import { rush, type Steps } from '@/engine/render/warm'
import { between, type Coat, dot, type Foot, type Hole, Mason } from './mason'

const { cos, sin, PI, abs, max, min, hypot } = Math
export const COATS = () => ({
  stone: made('ashlar', '#e6cda2', { size: 3, wear: 3 }), warm: made('ashlar', '#d3b081', { size: 3, wear: 3 }), pale: new T.Color('#eedab4'), trim: new T.Color('#dcc094'), shade: new T.Color('#c39d6e'),
  brick: made('brick', '#c98a60', { size: 2, wear: 2 }), rough: made('rubble', '#c7a274', { size: 1.5, wear: 3 }), vault: made('concrete', '#d8bd94', { size: 2, wear: 2 }), floor: made('ashlar', '#cbb189', { size: 2, wear: 2 }),
  tuff: made('ashlar', '#a98c6c', { size: 1.5, wear: 3 }), cap: new T.Color('#cdb088'), sill: new T.Color('#bd9d74'), slabs: made('ashlar', '#ecdfc2', { size: 3, wear: 1 }),
  lining: made('ashlar', '#dcc297', { size: 3, wear: 2 }), marble: new T.Color('#f3e8cf'), seat: new T.Color('#d9bf94'), step: new T.Color('#d8c19b'), riser: new T.Color('#b89a70'), iron: new T.Color('#4a4550'), number: new T.Color('#94382a'), dark: new T.Color('#5a4438'), within: new T.Color('#b58f64'),
  wood: made('planks', '#c99a62', { size: 2, wear: 1 }), beam: new T.Color('#9a6f45'), sand: new T.Color('#ead3a0'), bolt: new T.Color('#a9824f'),
})
/** How deep the earth lies that the whole of it stands on. */
const EARTH = -0.5
export type Coats = ReturnType<typeof COATS>
const up = (p: Point, y: number): Corner => [p[0], y, p[1]]
/** A piece of the ring: from bay u0 to u1, and from so far in to so far in. */
const span = (u0: number, u1: number, d0: number, d1: number): Foot => [at(u0, d0), at(u1, d0), at(u0, d1), at(u1, d1)]
const wide = (i: number, d: number) => { const [a, b] = [at(i, d), at(i + 1, d)]; return hypot(b[0] - a[0], b[1] - a[1]) }
const loop = (f: Foot): Point[] => [f[0], f[1], f[3], f[2]]
/** The mouldings over a storey: how high, and how far out. */
const RICH = [[28.6, 0.15], [28.6, 0.7], [30, 0.7], [30, 1], [32.4, 1], [33.4, 2], [34.6, 2.5], [35, 2.5], [35, 0]]
/** The same with less to it. */
const LESS = [[28.6, 0.7], [30, 1], [32.4, 1], [35, 2.5], [35, 0]]
const POOR = [[30.6, 0.1], [30.6, 0.6], [32.2, 0.6], [33.6, 1.4], [35, 1.4], [35, 0]]

/**
 * whole: as it was when it opened: the outer wall all the way around, nothing fallen, marble on every row, and a floor over the whole
 * arena. coats: other paint for any of it. What hung over it and hung in it is up to whoever asks.
 *
 * All of the whole one is 154,000 triangles, and nobody sees all of it at once: whoever stands in front of an arch does not see the corridors
 * on the other side, and from the arena one sees neither. So it can be drawn in parts. to: into what each part of a bay is drawn. fine: with
 * everything on it, or as it looks from two hundred feet away: the same shapes and heights, with fewer corners on what is round, and dark
 * where one would look in. The seats are the same in both.
 */
export type Part = 'front' | 'under' | 'seats' | 'arena'
export type As = { whole?: boolean; coats?: Partial<Coats>; fine?: boolean; to?: (part: Part, bay: number) => Kit }
export const colosseum = (given: Kit, as?: As) => rush(layColosseum(given, as))
/** The same, a few bays at a time. */
export function* layColosseum(given: Kit, { whole = false, coats, fine = true, to }: As = {}): Steps {
  let k = given
  const c = { ...COATS(), ...coats }
  const tall = (i: number) => whole || isTall(i)
  const crest = (i: number) => (whole ? 158 : crestNow(i))
  const fallen = (i: number) => !whole && hasFallen(i)
  const m = new Mason(k)
  /** What comes next belongs to this part of a bay. */
  const into = (part: Part, i: number) => { if (to) k = m.k = to(part, i) }
  const mouldings = (i: number, d: number, list: number[][], base: number, color: T.Color, [end0, end1]: [boolean, boolean]) => {
    for (let j = 0; j + 1 < list.length; j++) {
      const [[y0, o0], [y1, o1]] = [list[j], list[j + 1]]
      k.quad(up(at(i + 1, d - o0), base + y0), up(at(i, d - o0), base + y0), up(at(i, d - o1), base + y1), up(at(i + 1, d - o1), base + y1), color)
      if (o1 >= 1 || j === 1) k.s.line(up(at(i, d - o1), base + y1), up(at(i + 1, d - o1), base + y1))
    }
    for (const [on, u] of [[end0, i], [end1, i + 1]] as const) if (on) for (let j = 0; j + 1 < list.length; j++) k.s.triangles([up(at(u, d), base + list[0][0]), up(at(u, d - list[j][1]), base + list[j][0]), up(at(u, d - list[j + 1][1]), base + list[j + 1][0])], color)
  }
  /** Half a column, or a flat one, against the wall. order: 0 is plain, 1 has scrolls, 2 has leaves, 3 is flat. */
  const column = (u: number, d: number, y0: number, y1: number, order: number) => {
    const w = wide(floorBay(u), d)
    const flat = order === 3
    if (!fine && !flat) {
      // four sides instead of seven, and what is left of base and capital at the height where it was
      const p = (g: number, r: number, y: number): Corner => up(at(u + (cos((g / 4) * PI) * r) / w, d - sin((g / 4) * PI) * r), y)
      const all = [[y0, 2.35], [y0 + 1.6, 2.1], [y0 + 1.6, 1.75], [y1 - (order === 2 ? 3.8 : 2.2), 1.55], [y1 - 0.8, order ? 2.35 : 2.1], [y1, 2.35]]
      for (let j = 0; j + 1 < all.length; j++) if (j !== 1) for (let g = 0; g < 4; g++) k.quad(p(g, all[j][1], all[j][0]), p(g + 1, all[j][1], all[j][0]), p(g + 1, all[j + 1][1], all[j + 1][0]), p(g, all[j + 1][1], all[j + 1][0]), j === 2 ? c.trim : c.pale)
      return
    }
    const on = (g: number, r: number, y: number): Corner => { const s = flat ? [[1.25, 0], [1.25, 0.7], [-1.25, 0.7], [-1.25, 0]][g] : [cos((g / 7) * PI), sin((g / 7) * PI)]; return up(at(u + ((s[0] * r) / w) * (flat ? 1 : 1), d - s[1] * r), y) }
    const n = flat ? 3 : 7
    const cap = order === 2 ? 3.6 : 2
    const rings: [number, number][] = flat ? [[y0, 1.25], [y0 + 1.4, 1.25], [y0 + 1.4, 1], [y1 - 2, 1], [y1 - 2, 1.15], [y1, 1.4]]
      : [[y0, 2.35], [y0 + 1.2, 2.35], [y0 + 1.5, 2.15], [y0 + 2, 1.75], [y1 - cap - 0.5, 1.5], [y1 - cap - 0.5, 1.7], [y1 - cap, 1.7], ...(order === 2 ? [[y1 - cap, 1.5], [y1 - cap * 0.62, 2.05], [y1 - cap * 0.62, 1.65], [y1 - 0.8, 2.4]] : order === 1 ? [[y1 - 1.7, 1.8], [y1 - 0.8, 1.8]] : [[y1 - 1, 2.1]]) as [number, number][], [y1 - 0.8, 2.3], [y1, 2.3]]
    for (let j = 0; j + 1 < rings.length; j++) for (let g = 0; g < n; g++) {
      if (rings[j][0] === rings[j + 1][0] && abs(rings[j][1] - rings[j + 1][1]) < 0.1) continue
      k.quad(on(g, rings[j][1], rings[j][0]), on(g + 1, rings[j][1], rings[j][0]), on(g + 1, rings[j + 1][1], rings[j + 1][0]), on(g, rings[j + 1][1], rings[j + 1][0]), j < 1 || j > 3 ? c.pale : c.trim)
    }
    for (const [y, r] of flat ? [rings[1], rings[3]] : [rings[1], rings[4], rings.at(-2)!]) k.s.line(...Array.from({ length: n + 1 }, (_, g) => on(g, r, y)))
    if (order === 1) for (const s of [-1, 1]) {
      // the scrolls
      const o = (g: number, r: number, out: number): Corner => up(at(u + (s * 1.95 + cos(g) * r) / w, d - out), y1 - 1.7 + sin(g) * r)
      for (let g = 0; g < 8; g++) { const [a, b] = [(g / 8) * PI * 2, ((g + 1) / 8) * PI * 2]; k.s.triangles([o(0, 0, 2.25), o(a, 0.85, 2.15), o(b, 0.85, 2.15)], c.pale); k.quad(o(a, 0.85, 2.15), o(a, 0.85, 0), o(b, 0.85, 0), o(b, 0.85, 2.15), c.trim) }
      k.s.line(...Array.from({ length: 9 }, (_, g) => o((g / 8) * PI * 2, 0.85, 2.2)))
    }
    if (!flat) m.k.solid([at(u - 2.2 / w, d), at(u - 1.4 / w, d - 1.9), at(u + 1.4 / w, d - 1.9), at(u + 2.2 / w, d)], y0 === 0 ? 0 : y0, y1)
  }
  const floorBay = (u: number) => (u >= BAYS ? u - BAYS : u)
  /** The stones around an arch from far off: one band, without the sides of each. */
  const halo = ([a, b]: Foot, h: Hole, wide: number, out: number) => {
    const long = hypot(b[0] - a[0], b[1] - a[1])
    const [nx, nz] = [((b[1] - a[1]) / long) * out, (-(b[0] - a[0]) / long) * out]
    const p = (g: number, r: number): Corner => { const f = 0.5 - (cos((g / 6) * PI) * r) / long; return [a[0] + (b[0] - a[0]) * f + nx, h.spring + sin((g / 6) * PI) * r * (h.up / h.half), a[1] + (b[1] - a[1]) * f + nz] }
    for (let g = 0; g < 6; g++) k.quad(p(g + 1, h.half), p(g, h.half), p(g, h.half + wide), p(g + 1, h.half + wide), c.pale)
  }

  // ---------- the tall wall, with its three orders ----------
  const arch = (i: number, d: number, foot: number, spring: number, half = 6.8): Hole => { const h = min(half, wide(i, d) * 0.31); return { half: h, foot, spring, up: h } }
  for (let i = 0; i < BAYS; i++) {
    if (!(i % 8)) yield
    if (!tall(i)) continue
    into('front', i)
    const f = span(i, i + 1, 0, RINGS.wall)
    const top = crest(i)
    const [first, last] = [crest(i - 1) < top, crest(i + 1) < top]
    const storeys: [number, number, number, number][] = [[0, 35, 0, 17], [35, 74, 38.2, 54], [74, 112, 77.4, 93]]
    storeys.forEach(([y0, y1, foot, spring], j) => {
      if (y0 >= top) return
      const h = arch(i, 0, foot, spring)
      const gate = i === 60 && j === 0
      if (gate) h.half = h.up = 7.6
      m.wall(f, y0, y1, h, { front: j === 1 ? c.warm : c.stone, back: c.brick, jamb: c.lining, ...(y1 === top && { top: c.rough }) }, { arc: fine ? 10 : 6 })
      if (fine) m.ring(f, h, 1.35, 0.3, c.pale, 9, c.trim)
      else halo(f, h, 1.35, 0.3)
      // where the arch begins
      for (const [s0, s1] of [[0, 0.5 - h.half / wide(i, 0)], [0.5 + h.half / wide(i, 0), 1]]) {
        const [a, b] = [i + s0, i + s1]
        for (const [p, q, o0, o1] of fine ? [[-1, 0, 0.5, 0.5], [0, 0, 0.5, 0], [-1, -1, 0, 0.5]] : [[-1, 0, 0.5, 0.5]]) k.quad(up(at(b, -o0), spring + p), up(at(a, -o0), spring + p), up(at(a, -o1), spring + q), up(at(b, -o1), spring + q), c.pale)
      }
      // a storey higher than the first is a little taller, and so is what is under its cornice
      const more = y1 - y0 - 35
      mouldings(i, 0, (fine ? RICH : LESS).map(([y, o]) => [y + more, o]), y0, c.pale, [first, last])
      if (j) for (const [a, b] of [[0, 0.5 - h.half / wide(i, 0)], [0.5 + h.half / wide(i, 0), 1]]) k.quad(up(at(i + b, -0.5), foot - 0.7), up(at(i + a, -0.5), foot - 0.7), up(at(i + a, -0.5), foot), up(at(i + b, -0.5), foot), c.pale)
      for (const u of crest(i + 1) < y1 ? [i, i + 1] : [i]) column(u, 0, y0 + (j ? 3.2 : 0), y1 - 6.4, j)
    })
    if (top > 112) {
      // the attic: flat columns, a small window in every other bay, and the stones that held the poles of the awning
      const w = wide(i, 0)
      m.wall(f, 112, 158, i % 2 ? { half: 2.2, foot: 122, spring: 128.5, up: 0.02 } : null, { front: c.stone, back: c.brick, jamb: c.shade, top: c.rough, ...((first || last) && { ends: c.rough }) }, { arc: 1, inked: true })
      for (const u of last ? [i, i + 1] : [i]) column(u, 0, 113, 149.5, 3)
      mouldings(i, 0, [[0, 0], [0, 0.8], [1.6, 0.8], [2.2, 0]], 112, c.pale, [first, last])
      mouldings(i, 0, [[149.5, 0], [149.5, 0.8], [152.5, 1], [154.6, 2.8], [156.6, 3.2], [158, 3.2], [158, 0]], 0, c.pale, [first, last])
      for (const s of [0.26, 0.5, 0.74]) for (const [y0, y1, o] of fine ? [[142.4, 144, 2.3], [141, 142.4, 1.3]] : [[142.4, 144, 2.3]]) {
        const [a, b] = [i + s - 0.95 / w, i + s + 0.95 / w]
        const [p, q, r, t] = [at(a, 0), at(b, 0), at(b, -o), at(a, -o)]
        k.quad(up(r, y0), up(t, y0), up(t, y1), up(r, y1), c.pale, true); k.quad(up(t, y0), up(p, y0), up(p, y1), up(t, y1), c.trim); k.quad(up(q, y0), up(r, y0), up(r, y1), up(q, y1), c.trim); m.flat([p, q, r, t], y1, c.pale); m.flat([p, q, r, t], y0, c.shade, true)
      }
      if (!(i % 2)) { const [a, b] = [i + 0.5 - 2 / w, i + 0.5 + 2 / w]; k.quad(up(at(b, -0.35), 129), up(at(a, -0.35), 129), up(at(a, -0.35), 135), up(at(b, -0.35), 135), c.trim, true) }
    }
    if (first) m.toward(f[0], f[2], max(crest(i - 1), 0), min(top, 112), c.rough, [f[0][0] - f[1][0], f[0][1] - f[1][1]])
    if (last) m.toward(f[1], f[3], max(crest(i + 1), 0), min(top, 112), c.rough, [f[1][0] - f[0][0], f[1][1] - f[0][1]])
  }
  // brick holds up what is left of it, in a slope at both ends
  if (!whole) for (const [u, s] of [[TALL0, -1], [TALL1 + 1, 1]]) {
    const tip = (f: number, d: number) => at(u + s * f, d)
    const slope: [number, number][] = [[0, 74], [0.12, 74], [1.02, 0]]
    for (const d of [0.6, 7.4]) { const q = slope.map(([f, y]) => up(tip(f, d), y)); const all = [up(tip(0, d), 0), q[0], q[1], q[2]]; if (d < 1 === s > 0) k.quad(all[0], all[1], all[2], all[3], c.brick, true); else k.quad(all[0], all[3], all[2], all[1], c.brick, true) }
    for (let j = 0; j + 1 < slope.length; j++) { const [d0, d1] = s > 0 ? [7.4, 0.6] : [0.6, 7.4]; k.quad(up(tip(slope[j][0], d0), slope[j][1]), up(tip(slope[j + 1][0], d0), slope[j + 1][1]), up(tip(slope[j + 1][0], d1), slope[j + 1][1]), up(tip(slope[j][0], d1), slope[j][1]), c.rough, true) }
    for (let j = 0; j < 7; j++) { const f = 0.12 + (j / 7) * 0.9; k.solid([tip(j ? f : 0, 0.6), tip(f + 0.13, 0.6), tip(f + 0.13, 7.4), tip(j ? f : 0, 7.4)], 0, 74 * (1 - j / 7) - 2) }
  }
  // the numbers, which are older than any seat in a stadium
  // on the day it opened each had one, but for the four on the axes: whoever used those knew the way
  if (fine) for (const { number } of whole ? Array.from({ length: 76 }, (_, n) => ({ number: n + 1 })) : GATES) {
    const i = bayFor(number) % BAYS
    if (whole && !(i % 20)) continue
    into('front', i)
    const w = wide(i, 0)
    write(k.s, roman(number), 2.2, c.number, (u, v) => up(at(i + 0.5 - u / w, -0.12), 27 + v), 0.62)
  }

  // ---------- the corridors ----------
  /** What closes a vault off where the next bay has none. */
  const section = (u: number, d0: number, d1: number, spring: number, rise: number, top: number, way: Point) => {
    const p = (f: number) => at(u, d0 + (d1 - d0) * f)
    for (let j = 0; j < 8; j++) {
      const [g0, g1] = [(j / 8) * PI, ((j + 1) / 8) * PI]
      const [a, b] = [p(0.5 - cos(g0) / 2), p(0.5 - cos(g1) / 2)]
      const good = -(b[1] - a[1]) * way[0] + (b[0] - a[0]) * way[1] > 0
      const q: [Point, Point, number, number] = good ? [a, b, g0, g1] : [b, a, g1, g0]
      m.face(q[0], q[1], [spring + sin(q[2]) * rise, spring + sin(q[3]) * rise], [top, top], c.brick)
      k.s.line(up(a, spring + sin(g0) * rise), up(b, spring + sin(g1) * rise))
    }
  }
  const along = (i: number): Point => { const [a, b] = [at(i, 30), at(i + 1, 30)]; return [b[0] - a[0], b[1] - a[1]] }
  /** What one sees of the corridors from far off: the wall behind the first of them, and the dark behind that. */
  const shut = (i: number) => {
    m.flat(loop(span(i, i + 1, 0, RINGS.second)), FLOOR, c.floor)
    const f = span(i, i + 1, RINGS.first, RINGS.second)
    for (const [y0, y1, h] of [[0, 35, arch(i, RINGS.first, 0, 17, 6.6)], [35, 74, arch(i, RINGS.first, 35, 54, 6.2)]] as const) m.wall(f, y0, y1, h, { front: c.within, jamb: c.lining }, { arc: 6, inked: false })
    const [a, b, p, q] = [at(i, RINGS.second), at(i + 1, RINGS.second), at(i, RINGS.landing), at(i + 1, RINGS.landing)]
    m.face(b, a, [0, 0], [74, 74], c.dark)
    m.flat(loop(span(i, i + 1, RINGS.wall, RINGS.first)), 35.02, c.floor); m.flat(loop(span(i, i + 1, RINGS.wall, RINGS.first)), 31.4, c.vault, true); m.flat(loop(span(i, i + 1, RINGS.wall, RINGS.first)), 70.6, c.vault, true)
    m.flat(loop(span(i, i + 1, RINGS.wall, RINGS.third)), 74.02, c.floor)
    // behind the doors to the landing, and the gates to the arena
    m.face(p, q, [35, 35], [46, 46], c.dark)
    if (isGate(i) || DOWN.includes(i)) { m.floor(loop(span(i, i + 1, RINGS.low, RINGS.lowEnd)), FLOOR, c.floor); m.face(at(i, RINGS.low), at(i + 1, RINGS.low), [0, 0], [16, 16], c.dark) }
  }
  if (fine) for (let i = 0; i < BAYS; i++) {
    if (!(i % 8)) yield
    into('under', i)
    const [out, broken, bay] = [tall(i), fallen(i), bayOf(i)]
    const [before, after] = [(i + BAYS - 1) % BAYS, (i + 1) % BAYS]
    const rings: [number, number][] = out ? [[RINGS.wall, RINGS.first], [RINGS.second, RINGS.inner]] : [[RINGS.second, RINGS.inner]]
    const start = out ? 0 : RINGS.first
    // the ground, from the street to where the seats begin
    m.floor(loop(span(i, i + 1, start, RINGS.third)), FLOOR, c.floor)
    // the second wall: inside to the north, and what one sees from the street to the south
    const second = span(i, i + 1, RINGS.first, RINGS.second)
    // what one sees through an arch is smooth, and in the dark: with joints on it, it looks like an arch that has been walled up
    const face: Coat = { front: out ? c.within : c.stone, back: c.warm, jamb: c.lining }
    const low = arch(i, RINGS.first, 0, 17, 6.6)
    m.wall(second, 0, 35, low, face, { arc: out ? 8 : 10 })
    if (broken) {
      const y = 38.6 + dot(i) * 9
      m.wall(second, 35, y, null, { ...face, front: c.brick, top: c.rough })
      for (const [n, u, s] of [[before, i, -1], [after, i + 1, 1]] as const) m.toward(at(u, RINGS.first), at(u, RINGS.second), 35, fallen(n) ? min(y, 38.6 + dot(n) * 9) + max(0, y - 38.6 - dot(n) * 9) : y, c.rough, [along(i)[0] * s, along(i)[1] * s])
    } else {
      m.wall(second, 35, 74, arch(i, RINGS.first, out ? 35 : 38.6, 54, 6.2), face, { arc: out ? 8 : 10 })
      if (!out) m.wall(span(i, i + 1, RINGS.first, RINGS.first + 2.4), 74, 77.8 + dot(i + 5) * 2, null, { front: c.stone, back: c.brick, jamb: c.lining, top: c.cap, ends: c.stone }, { inked: true })
      for (const [n, u, s] of [[before, i, -1], [after, i + 1, 1]] as const) if (fallen(n)) m.toward(at(u, RINGS.first), at(u, RINGS.second), 35, 74, c.rough, [along(i)[0] * s, along(i)[1] * s])
    }
    if (!out) {
      m.ring(second, low, 1.3, 0.3, c.pale, 7, c.trim)
      mouldings(i, RINGS.first, POOR, 0, c.pale, [tall(before), tall(after)])
      if (!broken) { m.ring(second, arch(i, RINGS.first, 38.6, 54, 6.2), 1.3, 0.3, c.pale, 7, c.trim); mouldings(i, RINGS.first, POOR.map(([y, o]) => [y + 4, o]), 35, c.pale, [tall(before) || fallen(before), tall(after) || fallen(after)]) }
    }
    // the third wall, which only opens where there is something behind it
    const third = span(i, i + 1, RINGS.inner, RINGS.third)
    const inner: Coat = { front: c.within, back: c.brick, jamb: c.lining }
    m.wall(third, 0, 35, bay === 'up' ? { half: 5, foot: 0, spring: 8.8, up: 3.9 } : { half: 6, foot: 0, spring: 13, up: 5.6 }, inner)
    if (broken) { if (bay !== 'way') m.wall(third, 35, 38.4 + dot(i + 40) * 7, null, { ...inner, top: c.rough, ends: c.rough }) }
    else m.wall(third, 35, 74.02, bay === 'up' || bay === 'top' ? { half: 5, foot: 35, spring: 44.4, up: 4 } : { half: 6, foot: 35, spring: 49, up: 5.6 }, { ...inner, ...((fallen(before) || fallen(after)) && { ends: c.rough }) })
    // floors and vaults
    for (const [d0, d1] of rings) {
      const f = span(i, i + 1, d0, d1)
      m.vault(f, [24, 24], 7, c.vault, 8)
      if (!broken) m.vault(f, [61.4, 61.4], 9, c.vault, 8)
      const ends = d0 === RINGS.wall
      for (const [n, u, s] of [[before, i, -1], [after, i + 1, 1]] as const) {
        const way: Point = [along(i)[0] * s, along(i)[1] * s]
        if (ends ? !tall(n) : fallen(n) && !broken) { section(u, d0, d1, 61.4, 9, 74.02, way); if (ends) section(u, d0, d1, 24, 7, 35.02, way) }
      }
    }
    const slab = loop(span(i, i + 1, out ? RINGS.wall : RINGS.second, RINGS.third))
    m.flat(slab, 35.02, c.floor)
    k.solid(slab, 31.4, 35.02)
    if (!broken) {
      const roof = loop(span(i, i + 1, out ? RINGS.wall : RINGS.first, RINGS.third))
      m.flat(roof, 74.02, c.rough)
      k.solid(roof, 70.6, 74.02)
    }
  }
  // where a floor ends in the air there is a rail, as somebody has paid for a ticket
  if (!whole) for (const [u, d0, d1, y] of [[TALL0 + 0.04, 8, 24, 35], [TALL1 + 0.96, 8, 24, 35], [TALL0 + 0.04, 8, 31, 74], [TALL1 + 0.96, 8, 31, 74], [7.97, 31, 45, 74], [16.03, 31, 45, 74], [24.97, 31, 45, 74], [35.03, 31, 45, 74]]) m.rail(at(u, d0), at(u, d1), y, c.iron)

  // ---------- under the seats ----------
  /** How high each bay lies along its left and its right side, from so far in to so far in: between two that differ there is a wall, or one would look in under the seats. */
  const sides = Array.from({ length: BAYS }, () => [[], []] as [number, number, number, number][][])
  const lies = (i: number, d0: number, d1: number, y0: number, y1 = y0, on: number[] = [0, 1]) => { for (const s of on) sides[i][s].push([d0, d1, y0, y1]) }
  const inset = (i: number, d0: number, d1: number, t: number): Foot => { const [e0, e1] = [t / wide(i, d0), t / wide(i, d1)]; return [at(i + e0, d0), at(i + e1, d1), at(i + 1 - e0, d0), at(i + 1 - e1, d1)] }
  /** The two walls along something that goes inwards, of a thickness, with a face to the inside. */
  const cheeks = (i: number, d0: number, d1: number, t: number, low: (d: number) => number, high: (d: number) => number, n: number, col: T.Color, lid?: T.Color) => {
    // where they end in the open, one sees how thick they are
    if (lid) for (const [d, s] of [[d0, -1], [d1, 1]]) for (const side of [0, 1]) {
      const f = t / wide(i, d)
      const [a, b] = side ? [at(i + 1 - f, d), at(i + 1, d)] : [at(i, d), at(i + f, d)]
      const [p, q] = [at(i + 0.5, d), at(i + 0.5, d + s)]
      m.toward(a, b, low(d), high(d), col, [q[0] - p[0], q[1] - p[1]])
    }
    for (let j = 0; j < n; j++) {
      if (lid) lies(i, d0 + ((d1 - d0) * j) / n, d0 + ((d1 - d0) * (j + 1)) / n, high(d0 + ((d1 - d0) * j) / n), high(d0 + ((d1 - d0) * (j + 1)) / n))
      const [e0, e1] = [d0 + ((d1 - d0) * j) / n, d0 + ((d1 - d0) * (j + 1)) / n]
      for (const s of [0, 1]) {
        const [f0, f1] = [t / wide(i, e0), t / wide(i, e1)]
        const [p0, p1] = s ? [at(i + 1 - f0, e0), at(i + 1 - f1, e1)] : [at(i + f0, e0), at(i + f1, e1)]
        const [q0, q1] = s ? [at(i + 1, e0), at(i + 1, e1)] : [at(i, e0), at(i, e1)]
        if (s) m.face(p0, p1, [low(e0), low(e1)], [high(e0), high(e1)], col)
        else m.face(p1, p0, [low(e1), low(e0)], [high(e1), high(e0)], col)
        k.solid([p0, p1, q1, q0], min(low(e0), low(e1)) - 0.5, min(high(e0), high(e1)))
        if (lid) { if (s) k.quad(up(p0, high(e0)), up(p1, high(e1)), up(q1, high(e1)), up(q0, high(e0)), lid); else k.quad(up(q0, high(e0)), up(q1, high(e1)), up(p1, high(e1)), up(p0, high(e0)), lid); k.s.line(up(p0, high(e0)), up(p1, high(e1))) }
      }
    }
  }
  const level = (y: number) => () => y
  /** The ruins between the bays that have kept their seats. */
  const kept = (i: number) => whole || (!fallen(i) && dot(Math.floor(i / 4) + 3) > 0.42)
  const keptLow = (i: number) => whole || isGate(i) || dot(Math.floor(i / 4) + 60) > 0.55
  for (let i = 0; i < BAYS; i++) {
    if (!(i % 8)) yield
    const [bay, broken] = [bayOf(i), fallen(i)]
    const { third, landing, edge, low, lowEnd, podium } = RINGS
    into('under', i)
    if (!fine) shut(i)
    else {
    if (bay !== 'up') {
      // through, on the ground, to the lowest corridor
      const f = inset(i, third, low, 1.6)
      const whole = loop(span(i, i + 1, third, low))
      m.floor(whole, FLOOR, c.floor)
      cheeks(i, third, low, 1.6, level(0), level(13.2), 1, c.brick)
      m.vault(f, [13, 13], 5.8, c.vault, 7)
      k.solid(whole, 19, 21)
    }
    if ((bay === 'way' || bay === 'shut') && (!broken || bay === 'way')) {
      // and over that one to the landing, with the sky at its end
      const g = inset(i, third, landing, 1.8)
      const whole = loop(span(i, i + 1, third, landing))
      m.flat(whole, 35.02, c.floor)
      k.solid(whole, 32, 35.02)
      cheeks(i, third, landing, 1.8, level(35), broken ? (d) => 39 + sin(d * 0.7 + i) * 0.8 : (d) => 51.4 - ((d - third) / 40) * 10, broken ? 5 : 1, c.brick, broken ? c.cap : undefined)
      if (!broken) m.vault(g, [51.2, 40.6], 3.6, c.vault, 7)
    } else if (!broken) {
      // stairs take what is behind these, so they end in the dark
      const to = bay === 'up' ? 75 : 71
      const whole = loop(span(i, i + 1, third, to))
      m.flat(whole, 35.02, c.floor)
      k.solid(whole, 33.4, 35.02)
      cheeks(i, third, to, 1.6, level(35), level(46), 1, c.brick)
      m.vault(inset(i, third, to, 1.6), [45.6, 45.6], 4, c.vault, 7)
      m.wall(span(i, i + 1, to, to + 1), 35, 50, null, { front: c.brick, jamb: c.lining })
    }
    if (bay === 'up') {
      const f = inset(i, third, landing, 1.6)
      m.floor(loop(span(i, i + 1, third, third + 1)), FLOOR, c.floor)
      m.stairs(f, 0, 35, 0.73, c.step, c.riser)
      const step = (d: number) => ((d - third) / (landing - third)) * 35
      cheeks(i, third, landing, 1.6, step, broken ? (d) => max(step(d) + 3.4, 38 + sin(d * 0.9 + i)) : (d) => 9 + step(d) * 0.92, 5, c.brick, broken ? c.cap : undefined)
      if (!broken) m.vault(f, [8.8, 40.9], 3.9, c.vault, 7)
      // a rope along it, for whoever counts the steps
      for (const s of [2.1, wide(i, 70) - 2.1]) k.wire(Array.from({ length: 7 }, (_, j): Corner => { const d = third + 1 + (j / 6) * 38; return up(at(i + (s < 5 ? 1.9 / wide(i, d) : 1 - 1.9 / wide(i, d)), d), step(d) + 3 - (j % 2 ? 0.25 : 0)) }), 0.16, c.iron)
    }
    }
    into('seats', i)
    // these are open to the sky, and seen from everywhere in there
    if (bay === 'top') {
      const f = inset(i, third, landing + 2, 2.6)
      m.stairs([f[1], f[0], f[3], f[2]], 35, 74, 0.735, c.step, c.riser, 4)
      cheeks(i, third, landing + 2, 2.6, (d) => 74 - ((d - third) / 42) * 39 - 0.5, (d) => upper(min(d, landing)) + 2.4, 8, c.brick, c.cap)
    }
    // the landing: all the way around, over the lowest corridor
    const round = loop(span(i, i + 1, landing, edge))
    m.flat(round, 35.02, c.floor)
    k.solid(round, 32, 35.02)
    const back = span(i, i + 1, landing, landing + 2)
    const door: Hole | null = bay !== 'top' && !(broken && bay === 'shut') ? { half: min(4.2, wide(i, landing) * 0.31), foot: 35, spring: 41, up: 3 } : null
    const ledge = broken ? (door ? 0 : 38 + dot(i + 9) * 3) : 47
    if (ledge && bay !== 'top') m.wall(back, 35, ledge, door, { front: c.brick, back: c.stone, jamb: c.lining, top: c.pale }, { inked: true }), lies(i, landing, landing + 2, ledge)
    if (door && !broken) m.ring([back[3], back[2], back[1], back[0]], door, 0.9, 0.22, c.pale, 7)
    // and what keeps them on it, with a gap where steps go down
    const aisle = i % 4 === 1 && !isGate(i)
    const cap = (u0: number, u1: number) => { const f = span(u0, u1, edge - 1.2, edge); m.wall(f, 35, 38, null, { front: c.stone, back: c.stone, jamb: c.lining, top: c.pale, ends: c.stone }, { inked: true }) }
    if (aisle) { cap(i, i + 0.33); cap(i + 0.67, i + 1) } else cap(i, i + 1)
    // the lowest corridor
    into('under', i)
    const f3 = span(i, i + 1, low, lowEnd)
    if (fine) m.floor(loop(f3), FLOOR, c.floor)
    if (fine) m.vault(f3, [10, 10], 5, c.vault, 8)
    if (fine) m.wall(span(i, i + 1, low - 2, low), 0, 20, bay !== 'up' ? { half: min(4.8, wide(i, low) * 0.33), foot: 0, spring: 6.6, up: 3.3 } : null, { front: c.brick, back: c.brick, jamb: c.lining })
    into('seats', i)
    const down = DOWN.includes(i)
    const inward = isGate(i) || down
    m.wall(span(i, i + 1, lowEnd, lowEnd + 2), 0, 16, inward ? { half: wide(i, lowEnd) * 0.34, foot: 0, spring: 6.4, up: 3.5 } : null, { front: c.brick, back: isGate(i) ? c.stone : down ? c.brick : undefined, jamb: c.lining, ...(isGate(i) && { top: c.pale }) })

    // ---------- the seats ----------
    /** Where the highest of them lies: from there up to what is behind it there is a wall. */
    let first = 0
    const rows = (d0: number, d1: number, n: number, height: (d: number) => number, color: T.Color, cut: number) => {
      const each = (d1 - d0) / n
      const drop = (height(d0) - height(d1)) / n
      for (let j = 0; j < n; j++) {
        const y = height(d0) - drop * (j + 1)
        const q = span(i, i + 1, d0 + each * j, d0 + each * (j + 1))
        m.flat(loop(q), y, color)
        lies(i, d0 + each * j, d0 + each * (j + 1), y)
        if (!j) first = y
        // without ink: from across the arena there would be nothing else
        if (j < n - 1 || d1 !== landing) k.quad(up(q[2], y - drop), up(q[3], y - drop), up(q[3], y), up(q[2], y), c.shade)
        k.solid(loop(q), y - 2.6, y)
        if (cut && drop > 1) {
          // half steps, on which one can go up and down between the rows; from the landing to the first row there are three
          const [n, high] = j || d0 !== edge ? [1, drop] : [3, 35.02 - y]
          for (let o = 0; o < n; o++) {
            const s = span(i + 0.36, i + 0.64, d0 + each * (j + (o * 0.6) / n), d0 + each * (j + (n > 1 ? ((o + 1) * 0.6) / n : 0.5)))
            const top = y + high * (1 - (o + 1) / (n + 1))
            // no ink around them: from across the arena they would be black frames that float over the rows
            m.flat(loop(s), top, c.pale)
            k.quad(up(s[2], y), up(s[3], y), up(s[3], top), up(s[2], top), c.shade)
            for (const [p, q2] of [[s[0], s[2]], [s[3], s[1]]]) m.face(p, q2, [y, y], [top, top], c.trim)
            k.solid(loop(s), y - 1, top)
          }
        }
      }
    }
    /** What is left under them once the marble has gone to build palaces. */
    const ruin = (d0: number, d1: number, n: number, height: (d: number) => number, seed: number, floor: number) => {
      const each = (d1 - d0) / n
      let last = 0
      for (let j = 0; j < n; j++) {
        const y = max(height(d0 + each * (j + 1)) - dot(seed + i * 7 + j) * 1.6, floor + 0.5)
        const [e0, e1] = [d0 + each * j, d0 + each * (j + 1)]
        const q = span(i, i + 1, e0, e1)
        m.flat(loop(q), y, dot(seed + i * 3 + j * 11) > 0.72 ? c.trim : c.cap)
        // behind the first of them is a wall that is there anyway, and two in one place would show through each other
        if (j) k.quad(up(q[0], y), up(q[1], y), up(q[1], last), up(q[0], last), c.brick)
        else first = y
        k.solid(loop(q), y - 2.6, y)
        // the ends of the walls that carried them: whole blocks, as thin ones would only be scraps from across the arena
        const stub = (i + j) % 2 === 0
        const top = j ? last + 0.8 : min(height(d0), y + 5) - 1.2
        if (stub && top > y + 0.6) {
          const s = span(i, i + 2.8 / wide(i, d0), e0, e1)
          m.wall(s, y, top, null, { back: c.brick, jamb: c.brick, top: c.cap })
          m.toward(s[1], s[3], y, top, c.brick, along(i))
          if (j) m.face(s[1], s[0], [last, last], [top, top], c.brick)
          k.s.line(up(s[2], y), up(s[2], top), up(s[3], top), up(s[3], y)); k.s.line(up(s[3], top), up(s[1], top))
          lies(i, e0, e1, top, top, [0]); lies(i, e0, e1, y, y, [1])
        } else lies(i, e0, e1, y)
        last = y
      }
      const [a, b] = [at(i, d1), at(i + 1, d1)]
      if (last > floor) k.quad(up(a, floor), up(b, floor), up(b, last), up(a, last), c.brick)
    }
    if (bay !== 'top' && !broken) kept(i) ? rows(third, landing, 16, (d) => upper(d), whole ? c.marble : dot(i * 3) > 0.5 ? c.seat : c.trim, aisle ? 1 : 0) : ruin(third, landing, 6, (d) => upper(d), 11, 45.6)
    if (broken && (bay === 'shut' || bay === 'top')) {
      ruin(third, landing, 5, (d) => 45 - ((d - third) / 40) * 6 + sin(i * 2.1) * 2, 31, 35.02)
      const wall = 38.4 + dot(i + 40) * 7
      if (first > wall) { const f = span(i, i + 1, third, third); m.face(f[1], f[0], [wall, wall], [first, first], c.brick) }
    }
    if (!isGate(i)) {
      if (down) { rows(edge, lowEnd + 9, 6, (d) => lower(d) + 0.2, whole ? c.marble : c.seat, 0) } else if (keptLow(i) || aisle) rows(edge, podium, 14, lower, keptLow(i) ? c.marble : c.seat, aisle ? 1 : 0)
      else ruin(edge, podium, 7, lower, 51, 12.02)
    } else rows(edge, lowEnd, 4, lower, whole ? c.marble : c.seat, 0)
    { const [a, b] = [at(i, edge), at(i + 1, edge)]; k.quad(up(a, first), up(b, first), up(b, 35), up(a, 35), c.stone) }
    const { rail } = RINGS
    if (isGate(i)) {
      // an open cut to the arena
      m.floor(loop(span(i, i + 1, lowEnd, RIM)), FLOOR, c.floor)
      const y = lower(lowEnd)
      m.wall(span(i, i + 1, lowEnd, lowEnd + 1.6), 16, y + 3, null, { back: c.stone, front: c.brick, jamb: c.lining, top: c.pale }, { inked: true })
    } else {
      const from = down ? RINGS.podium : podium
      if (!down) { const q = loop(span(i, i + 1, from, rail)); m.flat(q, 12.02, c.floor); k.solid(q, 9, 12.02) }
      m.wall(span(i, i + 1, rail, RIM), 0, 15.4, null, { front: c.stone, back: c.slabs, jamb: c.lining, top: c.pale }, { inked: true })
      // the wall around the arena was faced with marble: a foot, slabs, and an edge that nobody could climb over
      { const f = span(i, i + 1, rail, RIM); const back: Foot = [f[3], f[2], f[1], f[0]]; m.band(back, 0, 1.7, 0.3, c.cap); m.band(back, 14.2, 15.4, 0.42, c.pale) }
      if (down) stairsDown(i)
    }
    // the blocks at the east end: a seat with a number across from it
    const block = SEATS.find((o) => o.bay === i)
    if (block) {
      const q = loop(span(i + 0.14, i + 0.86, podium + 1.4, podium + 3.4))
      k.s.prism(q, 12, 13.5, c.marble)
      k.solid(q, 12, 13.5)
      const [w, rail0] = [wide(i, rail), rail - 0.12]
      write(k.s, roman(block.number), 1.7, c.number, (u, v) => up(at(i + 0.5 - u / w, rail0), 13.9 + v), 0.6)
    }
    // the sides of the cut, where the seats end
    for (const [n, u, s] of [[(i + BAYS - 1) % BAYS, i, -1], [(i + 1) % BAYS, i + 1, 1]] as const) {
      if (isGate(i) || !(isGate(n) || DOWN.includes(n))) continue
      const way: Point = [along(i)[0] * s, along(i)[1] * s]
      const inwards = (d: number, sign: number): Point => { const [p, q] = [at(i + 0.5, d), at(i + 0.5, d + sign)]; return [q[0] - p[0], q[1] - p[1]] }
      const foot = isGate(n) ? 0 : -11.5
      const ds = [lowEnd, 124, 130, 136, 142, 148, podium, RINGS.rail]
      let was = 0
      for (let j = 0; j + 1 < ds.length; j++) {
        const [d0, d1] = [ds[j], ds[j + 1]]
        const under = !isGate(n) && d0 >= podium
        const y = d0 < podium ? lower(d0) + 3 : under ? 12.02 : 15.4
        const t = (1.4 / wide(i, d0)) * -s
        const [a, b, p, q] = [at(u, d0), at(u, d1), at(u + t, d0), at(u + t, d1)]
        m.toward(a, b, foot, y, c.stone, way)
        if (!under) {
          m.toward(p, q, 10, y, c.stone, [-way[0], -way[1]])
          m.flat([a, b, q, p], y, c.pale)
          k.s.line(up(a, y), up(b, y)); k.s.line(up(p, y), up(q, y))
        }
        // it goes down in steps, and each of those has a front
        if (!j) m.toward(a, p, y - 6, y, c.stone, inwards(d0, -1))
        else if (was !== y) m.toward(a, p, min(was, y), max(was, y), c.stone, inwards(d0, was > y ? 1 : -1))
        was = y
        k.solid([a, b, q, p], isGate(n) ? 0 : -13, y)
      }
      m.toward(at(u, RINGS.rail), at(u, RIM), foot, isGate(n) ? 15.4 : 0, c.stone, way)
    }
    into('under', i)
    // what lies under all of it, should one ever see that far: earth, and not the lawn from outside
    if (!down) m.flat(loop(span(i, i + 1, tall(i) ? 3 : RINGS.first + 2, RIM)), EARTH, c.dark)
    else m.flat(loop(span(i, i + 1, tall(i) ? 3 : RINGS.first + 2, 127)), EARTH, c.dark)
    // and the foot of the outer wall, which goes on down, as the ground around it isn't as level as it is
    { const d = tall(i) ? 0 : RINGS.first; const [a, b] = [at(i, d), at(i + 1, d)]; k.quad(up(b, -9), up(a, -9), up(a, FLOOR), up(b, FLOOR), c.rough) }
  }
  for (let i = 0; i < BAYS; i++) {
    if (!(i % 8)) yield
    into('seats', i)
    const n = (i + 1) % BAYS
    const [mine, next] = [sides[i][1], sides[n][0]]
    const cuts = [...new Set([...mine, ...next].flatMap((o) => [o[0], o[1]]))].sort((a, b) => a - b).filter((d, j, all) => !j || d - all[j - 1] > 1e-6)
    for (let j = 0; j + 1 < cuts.length; j++) {
      const [d0, d1] = [cuts[j], cuts[j + 1]]
      const mid = (d0 + d1) / 2
      if (mid > RINGS.landing + 2 && mid < RINGS.edge) continue
      if (mid > RINGS.lowEnd && [i, n].some((b) => isGate(b) || DOWN.includes(b))) continue
      const high = (all: typeof mine): [number, number] => { const o = all.find((o) => o[0] <= mid && o[1] >= mid); return o ? [d0, d1].map((d) => o[2] + ((o[3] - o[2]) * (d - o[0])) / (o[1] - o[0])) as [number, number] : [35.02, 35.02] }
      const [p, q] = [high(mine), high(next)]
      const more = p[0] + p[1] - q[0] - q[1]
      if (abs(more) < 0.02) continue
      const [a, b] = [at(i + 1, d0), at(i + 1, d1)]
      const [low, top]: [number, number][] = [[min(p[0], q[0]), min(p[1], q[1])], [max(p[0], q[0]), max(p[1], q[1])]]
      // it looks at the lower of the two
      const way = along(i)
      if (-(b[1] - a[1]) * way[0] + (b[0] - a[0]) * way[1] > 0 === more > 0) m.face(a, b, low, top, c.brick)
      else m.face(b, a, [low[1], low[0]], [top[1], top[0]], c.brick)
    }
  }
  /** In the two bays on the short axis steps go down to what is under the arena. */
  function stairsDown(i: number) {
    const { lowEnd } = RINGS
    m.floor(loop(span(i, i + 1, lowEnd, 128)), FLOOR, c.floor)
    m.stairs([at(i, 128), at(i, 150), at(i + 1, 128), at(i + 1, 150)], 0, -11, 0.733, c.step, c.riser)
    m.floor(loop(span(i, i + 1, 150, RINGS.rail)), -11, c.floor)
    // over its end lies the podium, with the wall in front of it
    const lid = loop(span(i, i + 1, 157, RINGS.rail))
    m.flat(lid, 12.02, c.floor); m.flat(lid, 1.6, c.vault, true); k.solid(lid, 1.6, 12.02)
    m.flat(loop(span(i, i + 1, RINGS.rail, RIM)), 0, c.vault, true)
    m.wall(span(i, i + 1, 157, 158), 1.6, 15.4, null, { front: c.brick, back: c.stone, ends: c.stone, jamb: c.lining, top: c.pale }, { inked: true })
    m.wall(span(i, i + 1, lowEnd + 9, lowEnd + 10), 12.6, 30, null, { front: c.brick, back: c.stone, ends: c.stone, jamb: c.lining, top: c.pale }, { inked: true })
    const w = wide(i, 140)
    for (const s of [1.1 / w, 1 - 1.1 / w]) k.bar(up(at(i + s, 128), 3.2), up(at(i + s, 150), -7.8), 0.2, c.iron)
    m.wall(span(i, i + 1, lowEnd + 2, lowEnd + 9), 12.4, 13, null, { jamb: c.lining }, { solid: false })
    m.flat(loop(span(i, i + 1, lowEnd + 2, lowEnd + 10)), 12.6, c.vault, true)
    k.solid(loop(span(i, i + 1, lowEnd + 2, lowEnd + 9)), 12.6, 14)
  }
  into('arena', 0)
  arena(k, m, c, whole)
}

/** The arena: a part of its floor that has been laid again, a way across, and otherwise nothing. */
function arena(k: Kit, m: Mason, c: Coats, all: boolean) {
  const whole = Array.from({ length: BAYS }, (_, i) => oval(((i - 0.5) / BAYS) * PI * 2, RIM))
  const { x, z, w, d } = LIFT
  const board = (q: Point[]) => {
    if (q.length < 3) return
    m.flat(q, FLOOR, c.wood)
    m.flat(q, FLOOR - DECK.thick, c.beam, true)
    k.solid(q, FLOOR - DECK.thick, FLOOR)
  }
  if (all) return board(whole)
  const strip = (x0: number, x1: number, z0 = -99, z1 = 99) => board(between(between(whole, 0, x0, x1), 1, z0, z1))
  const [lx0, lx1, lz0, lz1] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2]
  const [rx0, rx1] = [98, RAMP.x1]
  strip(DECK.from, lx0); strip(lx0, lx1, -99, lz0); strip(lx0, lx1, lz1); strip(lx1, rx0)
  strip(rx0, rx1, -99, RAMP.z0); strip(rx0, rx1, RAMP.z1); strip(rx1, 137)
  strip(-137, DECK.west)
  // edges, as thick as they are
  const rim = (a: Point, b: Point, way: Point) => { m.toward(a, b, FLOOR - DECK.thick, FLOOR, c.beam, way); k.s.line(up(a, FLOOR), up(b, FLOOR)) }
  const reach = (px: number) => between(whole, 0, px - 0.01, px + 0.01).reduce((s, p) => max(s, p[1]), 0)
  for (const [px, s] of [[DECK.from, -1], [DECK.west, 1]]) {
    const r = reach(px)
    rim([px, -r], [px, r], [s, 0])
    m.rail([px - s * 0.4, -r], [px - s * 0.4, r], FLOOR, c.iron, [[BRIDGE.z0 + r, BRIDGE.z1 + r]])
  }
  for (const [x0, x1, z0, z1] of [[lx0, lx1, lz0, lz1], [rx0, rx1, RAMP.z0, RAMP.z1]]) { rim([x0, z0], [x1, z0], [0, 1]); rim([x0, z1], [x1, z1], [0, -1]); rim([x0, z0], [x0, z1], [1, 0]); rim([x1, z0], [x1, z1], [-1, 0]) }
  // the ramp has a rail on three sides
  m.rail([rx0 - 0.4, RAMP.z0 - 0.4], [rx1, RAMP.z0 - 0.4], FLOOR, c.beam); m.rail([rx0 - 0.4, RAMP.z1 + 0.4], [rx1, RAMP.z1 + 0.4], FLOOR, c.beam); m.rail([rx0 - 0.4, RAMP.z0 - 0.4], [rx0 - 0.4, RAMP.z1 + 0.4], FLOOR, c.beam)
  // sand, where somebody has thought of it
  for (const [sx, sz, r] of [[118, 12, 8], [78, -34, 11], [90, 34, 9]]) { const q = Array.from({ length: 14 }, (_, i): Point => { const g = (i / 14) * PI * 2; const f = r * (0.8 + dot(sx + i) * 0.35); return [sx + cos(g) * f, sz + sin(g) * f * 0.7] }); m.flat(q, FLOOR + 0.04, c.sand); k.s.line(...[...q, q[0]].map((p) => up(p, FLOOR + 0.05))) }
  // the way across, on a wall that is there anyway
  for (let px = DECK.west; px < DECK.from - 0.1; px += 14.5) { const q: Point[] = [[px, BRIDGE.z0], [px + 14.5, BRIDGE.z0], [px + 14.5, BRIDGE.z1], [px, BRIDGE.z1]]; m.flat(q, FLOOR, c.wood); m.flat(q, FLOOR - 1, c.beam, true); k.solid(q, FLOOR - 1, FLOOR) }
  for (const [bz, s] of [[BRIDGE.z0, -1], [BRIDGE.z1, 1]]) { const [a, b]: Point[] = [[DECK.west, bz], [DECK.from, bz]]; m.toward(a, b, FLOOR - 1, FLOOR, c.beam, [0, s]); m.rail([a[0], bz - s * 0.3], [b[0], bz - s * 0.3], FLOOR, c.iron) }
}

/** What is seen of the arena while nobody is near enough to look down: the tops of its walls, and the dark between them. */
export function lidded(k: Kit) {
  const [dark, wall] = ['#6d5747', '#c9a67a'].map((n) => new T.Color(n))
  const whole = Array.from({ length: BAYS }, (_, i) => oval(((i - 0.5) / BAYS) * PI * 2, RIM - 1))
  k.s.flat(whole, () => -4, dark)
  for (const [z0, z1] of LANES) for (const s of [-1, 1]) k.s.flat(between(between(whole, 1, ...(s > 0 ? [z0, z1] : [-z1, -z0]) as [number, number]), 0, -112, DECK.from), () => -2.4, wall)
  for (const u of DOWN) k.s.flat([at(u, 126), at(u + 1, 126), at(u + 1, 172), at(u, 172)], () => -4, dark)
}

/** The same with a twentieth of the corners, for whoever is far away: same height, same gaps, dark where one would look in. */
export function colosseumFar(k: Kit) {
  const c = COATS()
  const [stone, warm, inside, seats, floor] = [c.stone, c.warm, new T.Color('#3d2c28'), new T.Color('#dcc59b'), c.floor]
  const reveal = new T.Color('#9a7c5e')
  const m = new Mason(k)
  const quad = (i: number, d0: number, y0: number, d1: number, y1: number, color: T.Color, flip = false) => { const [a, b, p, q] = [up(at(i, d0), y0), up(at(i + 1, d0), y0), up(at(i, d1), y1), up(at(i + 1, d1), y1)]; if (flip) k.quad(a, b, q, p, color); else k.quad(b, a, p, q, color) }
  /** Really open, with how thick the wall is, and behind it the dark of the corridor. */
  const open = (i: number, d: number, y0: number, y1: number, foot: number, spring: number, half: number, color: T.Color, through = false) => {
    m.wall(span(i, i + 1, d, d + 8), y0, y1, { half, foot, spring, up: half }, { front: color, ...(through && { back: c.brick }), jamb: reveal }, { arc: 5, solid: false, inked: false })
    if (!through) quad(i, d + 8, y0, d + 8, y1, inside)
  }
  for (let i = 0; i < BAYS; i++) {
    const [top, bay] = [crestNow(i), bayOf(i)]
    if (top) {
      for (const [y0, y1, foot, spring] of [[0, 35, 0, 17], [35, 74, 38, 54], [74, 112, 77, 93], [112, 158, 0, 0]]) {
        if (y0 >= top) break
        if (spring) open(i, 0, y0, y1, foot, spring, 6.6, y0 === 35 ? warm : stone, y0 === 74)
        else quad(i, 0, y0, 0, y1, stone)
        quad(i, -2, y1 - 2, -2, y1, c.pale); quad(i, -2, y1, 0, y1, c.pale)
        k.s.line(up(at(i, -2), y1), up(at(i + 1, -2), y1))
        const w = wide(i, 0)
        k.quad(up(at(i + 1.6 / w, -1.5), y0), up(at(i - 1.6 / w, -1.5), y0), up(at(i - 1.4 / w, -1.5), y1 - 2), up(at(i + 1.4 / w, -1.5), y1 - 2), c.trim)
      }
      if (top > 112) quad(i, 8, 112, 8, top, c.brick, true)
      quad(i, 0, top, 8, top, c.rough)
      for (const [n, u, s] of [[i - 1, i, -1], [i + 1, i + 1, 1]]) if (crestNow(n) < top) { const w: Point = [(at(i + 1, 0)[0] - at(i, 0)[0]) * s, (at(i + 1, 0)[1] - at(i, 0)[1]) * s]; m.toward(at(u, 0), at(u, 8), crestNow(n), top, c.rough, w); if (!crestNow(n)) { m.toward(at(u, 8), at(u, 24), 0, 74, inside, w); k.s.triangles([up(at(u, 4), 74), up(at(u, 4), 0), up(at(u + s, 4), 0)], c.brick) } }
      quad(i, 8, 74, 51, 74, c.rough)
    } else {
      const y = hasFallen(i) ? 42 : 74
      open(i, 24, 0, 35, 0, 17, 6, stone)
      if (hasFallen(i)) quad(i, 24, 35, 24, y, c.brick); else open(i, 24, 35, 74, 38.6, 54, 6, warm)
      quad(i, 22.6, 33.6, 22.6, 35, c.pale); quad(i, 22.6, 35, 24, 35, c.pale)
      k.s.line(up(at(i, 24), y), up(at(i + 1, 24), y))
      quad(i, 24, y, 51, y, c.rough)
    }
    for (const [n, u, s] of [[(i + BAYS - 1) % BAYS, i, -1], [(i + 1) % BAYS, i + 1, 1]]) if (!hasFallen(i) && hasFallen(n)) m.toward(at(u, 24), at(u, 91), 35, 60, c.brick, [(at(i + 1, 0)[0] - at(i, 0)[0]) * s, (at(i + 1, 0)[1] - at(i, 0)[1]) * s])
    quad(i, 51, hasFallen(i) ? 42 : 74, 91, hasFallen(i) ? 38 : 46, bay === 'top' ? inside : i % 3 ? seats : c.rough)
    quad(i, 91, 46, 91, 35, c.stone); quad(i, 91, 35, 105, 35, floor)
    if (isGate(i)) { quad(i, 105, 33, 118, 28, seats); quad(i, 118, 2.6, 172, 2.6, floor); quad(i, 118, 28, 118, 0, c.brick) } else { quad(i, 105, 33, 155, 13, i % 5 ? seats : c.rough); quad(i, 155, 12, 172, 12, floor); quad(i, 172, 15, 172, 0, c.marble) }
  }
  const whole = Array.from({ length: 40 }, (_, i) => oval(((i - 0.5) / 40) * PI * 2, RIM))
  // the map has a hole here (hollow in rules/earth/landmarks.ts), so it needs a floor under all of it, and a foot that goes on down
  k.s.flat(Array.from({ length: 40 }, (_, i) => oval(((i - 0.5) / 40) * PI * 2, RINGS.second)), () => EARTH, c.dark)
  for (let i = 0; i < BAYS; i++) { const d = crestNow(i) ? 0 : RINGS.first; k.quad(up(at(i + 1, d), -9), up(at(i, d), -9), up(at(i, d), 0), up(at(i + 1, d), 0), c.rough) }
  // nobody digs a hole in the map for whoever is a mile away: the walls under the arena lie on the lawn, a step high
  const pit = between(whole, 0, DECK.west, DECK.from)
  k.s.flat(pit, () => 2.4, new T.Color('#5d4639'))
  for (const [z0, z1] of LANES) for (const s of [-1, 1]) k.s.flat(between(between(whole, 1, ...(s > 0 ? [z0, z1] : [-z1, -z0]) as [number, number]), 0, DECK.west + 4, DECK.from), () => 3.2, new T.Color('#c0946a'))
  for (const [x0, x1] of [[DECK.from, 137], [-137, DECK.west]]) k.s.flat(between(whole, 0, x0, x1), () => 3.4, new T.Color('#c99a62'))
}
