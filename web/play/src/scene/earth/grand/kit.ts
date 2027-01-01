/**
 * What large old buildings are made of, wherever they stand: domes on drums, lanterns, rows of columns along any line, walls with a giant
 * order on them, vaults between arches, and stairs that wind around a post or climb between the two shells of a dome. Every part gets its
 * sizes from whoever puts it up and knows nothing of any place. A site that isn't fine gets the same outline for a fraction of the lines.
 * u, w: where, in the frame of the site. low, high: over the land there.
 */
import type * as T from 'three'
import type { Point } from '@/rules/home/plan'
import type { Site } from '@/scene/earth/roman/parts'
import type { Corner } from '@/engine/paint/solid'

const { cos, sin, PI, hypot, max, min, round, ceil } = Math
const TURN = PI * 2
/** Something that is so far out at so high, turned around its middle. */
export type Outline = [r: number, y: number][]
const spot = (u: number, w: number, r: number, a: number): Point => [u + cos(a) * r, w + sin(a) * r]

// ---------- plain shapes ----------
/** A box that is turned by itself, in degrees clockwise. */
export const turnedBox = (o: Site, u: number, w: number, a: number, b: number, low: number, high: number, c: T.Color, turn: number, solid = false) => o.k.box(...o.p(u, w), a, b, low, high, c, solid, o.turn + turn)
/** Turns an outline around a middle, or a part of the way around. inside: one looks at it from there. inked: the rings that get a line, by their number. */
export function turnedOn(o: Site, u: number, w: number, line: Outline, n: number, c: T.Color | ((ring: number, side: number) => T.Color), { from = 0, to = TURN, inside = false, inked = [] as number[], ribs = false } = {}) {
  const at = (r: number, y: number, i: number): Corner => { const [a, b] = spot(u, w, r, from + ((to - from) * i) / n); return [a, y, b] }
  for (let j = 0; j + 1 < line.length; j++) for (let i = 0; i < n; i++) {
    const [[r0, y0], [r1, y1]] = [line[j], line[j + 1]]
    const [a, b] = inside ? [i + 1, i] : [i, i + 1]
    const color = typeof c === 'function' ? c(j, i) : c
    if (r1 < 0.01) o.k.s.triangles([at(r0, y0, b), at(r0, y0, a), at(0, y1, 0)].map((q) => o.c(...q)), color)
    else o.quad(at(r0, y0, b), at(r0, y0, a), at(r1, y1, a), at(r1, y1, b), color)
    if (ribs) o.k.s.line(o.c(...at(r0, y0, i)), o.c(...at(r1, y1, i)))
  }
  for (const j of inked) o.k.s.line(...Array.from({ length: n + 1 }, (_, i) => o.c(...at(line[j][0], line[j][1], i))))
}
/** A course around something round: how far out it goes from r0 to r1. */
export const hoop = (o: Site, u: number, w: number, r0: number, r1: number, low: number, high: number, n: number, c: T.Color) => turnedOn(o, u, w, [[r0, low], [r1, low], [r1, high], [r0, high]], n, c, { inked: o.fine ? [1, 2] : [] })
/** What stands in the way around something round, between two radii. gaps: from where to where one gets through, as angles. */
export function solidRing(o: Site, u: number, w: number, r0: number, r1: number, low: number, high: number, n = 24, gaps: [number, number][] = []) {
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * TURN, ((i + 1) / n) * TURN]
    for (const [p, q] of gaps.reduce((all, [g0, g1]) => all.flatMap(([p, q]): [number, number][] => ([[p, min(q, g0)], [max(p, g1), q]] as [number, number][]).filter(([x, y]) => y - x > 1e-3)), [[a, b]] as [number, number][])) o.k.solid([spot(u, w, r0, p), spot(u, w, r1, p), spot(u, w, r1, q), spot(u, w, r0, q)].map((v) => o.p(...v)), low, high)
  }
}
/** Two lines next to each other, with what lies on them: the roof over a colonnade, a cornice, a walk. */
export function strip(o: Site, a: Point[], b: Point[], low: number, high: number, c: T.Color, { top = c, solid = false, ends = true, under = true } = {}) {
  for (let i = 0; i + 1 < a.length; i++) {
    const [p, q, r, s] = [a[i], a[i + 1], b[i + 1], b[i]]
    o.lay([p, q, r, s], high, top)
    if (under) o.m.flat([p, q, r, s].map((v) => o.p(...v)), low, c, true)
    for (const [e, f, g] of [[p, q, s], [s, r, p]]) o.m.toward(o.p(...e), o.p(...f), low, high, c, [o.p(...e)[0] - o.p(...g)[0], o.p(...e)[1] - o.p(...g)[1]])
    if (solid) o.k.solid([p, q, r, s].map((v) => o.p(...v)), low, high)
  }
  const last = a.length - 1
  if (ends) for (const [p, q, n] of [[a[0], b[0], a[1]], [a[last], b[last], a[last - 1]]]) o.m.toward(o.p(...p), o.p(...q), low, high, c, [o.p(...p)[0] - o.p(...n)[0], o.p(...p)[1] - o.p(...n)[1]])
  if (o.fine) for (const l of [a, b]) for (const y of [low, high]) o.k.s.line(...l.map(([u, w]) => o.c(u, y, w)))
}
/** A line around a middle, from one angle to another; 0 is to the right, and it goes on to the front. */
export const arc = (u: number, w: number, r: number, from: number, to: number, n: number): Point[] => Array.from({ length: n + 1 }, (_, i) => spot(u, w, r, from + ((to - from) * i) / n))
/** A line moved to its right by so much, corner by corner. */
export function beside(line: Point[], by: number): Point[] {
  return line.map(([u, w], i) => {
    const [a, b] = [line[max(0, i - 1)], line[min(line.length - 1, i + 1)]]
    const l = hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [u - ((b[1] - a[1]) / l) * by, w + ((b[0] - a[0]) / l) * by]
  })
}

// ---------- columns ----------
/** A plain column, as cheap as one can be that is still round: for where there are hundreds. */
export function post(o: Site, u: number, w: number, { r, low, high, shaft, stone, n = 8, turn = 0, solid = true }: { r: number; low: number; high: number; shaft: T.Color; stone: T.Color; n?: number; turn?: number; solid?: boolean }) {
  const [x, z] = o.p(u, w)
  if (solid) o.k.solid(Array.from({ length: 6 }, (_, i): Point => [x + cos((i / 6) * TURN) * r * 1.15, z + sin((i / 6) * TURN) * r * 1.15]), low, high)
  if (!o.fine) return turnedOn(o, u, w, [[r, low], [r * 0.9, high]], 4, shaft)
  const plate = (half: number, y0: number, y1: number) => o.k.box(x, z, half * 2, half * 2, y0, y1, stone, false, o.turn + turn)
  plate(r * 1.35, low, low + r * 0.45)
  turnedOn(o, u, w, [[r * 1.22, low + r * 0.45], [r, low + r * 0.95], [r * 0.85, high - r * 0.95], [r * 1.18, high - r * 0.45]], n, (j) => (j === 1 ? shaft : stone), { inked: [1, 2] })
  plate(r * 1.3, high - r * 0.45, high)
}
/** One in twisted bronze, or in anything else that turns around itself. */
export function twisted(o: Site, u: number, w: number, { r, low, high, turns = 3, n = 10, rows = 30, c, trim }: { r: number; low: number; high: number; turns?: number; n?: number; rows?: number; c: T.Color; trim: T.Color }) {
  const m = o.fine ? rows : 8
  const ring = (j: number): Corner[] => { const a = (j / m) * TURN * turns; const y = low + ((high - low) * j) / m; return Array.from({ length: n }, (_, i): Corner => { const [p, q] = spot(u + cos(a) * r * 0.24, w + sin(a) * r * 0.24, r * 0.86, (i / n) * TURN); return o.c(p, y, q) }) }
  const all = Array.from({ length: m + 1 }, (_, j) => ring(j))
  o.k.loft(all, (j) => (o.fine && (j === round(m / 3) || j === round((2 * m) / 3)) ? trim : c), false)
  if (o.fine) for (const s of [0, n >> 1]) o.k.s.line(...all.map((q, j) => q[(s + round((j / m) * turns * n)) % n]))
}
/** Columns in rows along lines, square piers at both ends, and what lies on them. rows: one line for each row, all with the same number of spots. */
export function colonnade(o: Site, rows: Point[][], { r, low, high, top, rail, shaft, stone, roof, piers = [0, -1], each = 4 }: { r: number; low: number; /** Where the columns end. */ high: number; /** Where the beam on them ends. */ top: number; /** How high the balustrade is on that. */ rail: number; shaft: T.Color; stone: T.Color; roof: T.Color; /** Which of the spots have a square pier instead. */ piers?: number[]; /** From one post of the balustrade to the next. */ each?: number }) {
  const n = rows[0].length
  const square = new Set(piers.map((i) => (i + n) % n))
  rows.forEach((row) => row.forEach(([u, w], i) => {
    const [a, b] = [row[max(0, i - 1)], row[min(n - 1, i + 1)]]
    const turn = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI
    if (square.has(i)) o.k.box(...o.p(u, w), r * 2.5, r * 2.5, low, high, stone, true, o.turn + turn)
    else post(o, u, w, { r, low, high, shaft, stone, turn })
  }))
  const [a, b] = [rows[0], rows.at(-1)!]
  // whichever way the rows were given, outwards is away from the other one
  const side = Math.sign((b[1][0] - a[1][0]) * -(a[2][1] - a[0][1]) + (b[1][1] - a[1][1]) * (a[2][0] - a[0][0]))
  const out = (d: number) => [beside(a, -side * d), beside(b, side * d)] as const
  const h = top - high
  strip(o, ...out(r * 1.1), high, high + h * 0.72, stone, { solid: true })
  strip(o, ...out(r * 1.9), high + h * 0.72, top, stone, { top: roof, under: o.fine })
  for (const [line, s] of [[a, -side], [b, side]] as const) balustrade(o, beside(line, s * r * 1.2), top, rail, stone, { solid: false, each: line === a ? each : 0 })
}
/** A low wall of stone posts under a rail. */
export function balustrade(o: Site, line: Point[], low: number, high: number, c: T.Color, { solid = true, wide = 1, each = 2.2 } = {}) {
  const [a, b] = [beside(line, -wide / 2), beside(line, wide / 2)]
  strip(o, a, b, low + high * 0.82, low + high, c, { under: false })
  // each: 0 is a plain wall, for the side that nobody comes close to
  if (!o.fine || !each) return strip(o, a, b, low, low + high * 0.82, c, { under: false })
  strip(o, a, b, low, low + high * 0.2, c, { under: false })
  for (let i = 0; i + 1 < line.length; i++) {
    const [p, q] = [line[i], line[i + 1]]
    const long = hypot(q[0] - p[0], q[1] - p[1])
    const m = max(1, round(long / each))
    for (let j = 0; j < m; j++) turnedOn(o, p[0] + ((q[0] - p[0]) * (j + 0.5)) / m, p[1] + ((q[1] - p[1]) * (j + 0.5)) / m, [[wide * 0.24, low + high * 0.2], [wide * 0.4, low + high * 0.42], [wide * 0.22, low + high * 0.82]], 4, c)
    if (solid) o.k.solid([a[i], a[i + 1], b[i + 1], b[i]].map((v) => o.p(...v)), low, low + high)
  }
}

/** Somebody on a roof, as one sees them from the street: a robe, a head, and an arm that is up or isn't. turn: which way they look, 0 is to the front. */
export function figure(o: Site, u: number, w: number, low: number, tall: number, turn: number, c: T.Color, arm = 0) {
  const a = (turn * PI) / 180
  const at = (r: number, d: number, y: number, lean = 0): Corner[] => Array.from({ length: o.fine ? 6 : 4 }, (_, i): Corner => { const g = (i / (o.fine ? 6 : 4)) * TURN; const [p, q] = [(cos(g) * r + lean) * tall, sin(g) * d * tall]; return o.c(u + p * cos(a) - q * sin(a), low + y * tall, w + p * sin(a) + q * cos(a)) })
  const rings = o.fine ? [at(0.15, 0.12, 0), at(0.12, 0.1, 0.42, 0.015), at(0.165, 0.1, 0.74), at(0.05, 0.05, 0.85)] : [at(0.15, 0.12, 0), at(0.12, 0.09, 0.8), at(0.05, 0.05, 1)]
  o.k.loft(rings, c, false)
  if (!o.fine) return
  o.k.loft([at(0.045, 0.045, 0.84), at(0.07, 0.075, 0.92), at(0.03, 0.03, 1)], c, false)
  const v = (p: number, y: number, q: number): Corner => [u + (p * cos(a) - q * sin(a)) * tall, low + y * tall, w + (p * sin(a) + q * cos(a)) * tall]
  o.bar(v(0.15, 0.72, 0), arm > 0.6 ? v(0.3, 0.95, 0.06) : v(0.2, 0.5, arm > 0.3 ? 0.16 : 0.02), 0.06 * tall, c)
}

// ---------- domes ----------
/** The outline of a dome from its foot up to a ring of radius top: round when high is r, and more of a point the higher it is. */
export const domeLine = (r: number, low: number, rise: number, top: number, rows: number): Outline => { const last = Math.acos(top / r); return Array.from({ length: rows + 1 }, (_, j): [number, number] => { const g = (j / rows) * last; return [r * cos(g), low + (rise * sin(g)) / sin(last)] }) }
/** How far out a dome is at a height, by its outline. */
export function reachOf(line: Outline, y: number): number {
  if (y <= line[0][1]) return line[0][0]
  for (let j = 0; j + 1 < line.length; j++) if (y <= line[j + 1][1]) { const f = (y - line[j][1]) / (line[j + 1][1] - line[j][1]); return line[j][0] + (line[j + 1][0] - line[j][0]) * f }
  return line.at(-1)![0]
}
/** The outer shell of a dome, with ribs and rows of small windows in it. ribs: how many. sides: into how many pieces each field between two of them is bent; 1 gives a dome with flat sides, as over an octagon. */
export function shell(o: Site, u: number, w: number, line: Outline, { ribs, sides = 3, wide, out, c, rib, eyes = [], frame, glass, from = 0 }: { ribs: number; sides?: number; /** How wide a rib is at its foot, and how far it stands out. */ wide: number; out: number; c: T.Color; rib: T.Color; /** Rows of windows: how far up, from 0 to 1, and how large. */ eyes?: [part: number, size: number][]; frame?: T.Color; glass?: T.Color; from?: number }) {
  const n = ribs * (o.fine ? sides : 1)
  const use = o.fine ? line : line.filter((_, j) => j % 2 === 0 || j === line.length - 1)
  turnedOn(o, u, w, use, n, c, { from, to: from + TURN })
  const r0 = line[0][0]
  for (let i = 0; i < ribs; i++) {
    const a = from + (i / ribs) * TURN
    const [ca, sa] = [cos(a), sin(a)]
    const at = (r: number, y: number, side: number): Corner => [u + ca * r - sa * side, y, w + sa * r + ca * side]
    const half = (r: number) => (wide / 2) * (0.35 + (0.65 * r) / r0)
    for (let j = 0; j + 1 < use.length; j++) {
      const [[p, y0], [q, y1]] = [use[j], use[j + 1]]
      const [h, g] = [half(p), half(q)]
      const [e, f] = [p + out, q + out]
      o.quad(at(e, y0, h), at(e, y0, -h), at(f, y1, -g), at(f, y1, g), rib)
      if (!o.fine) continue
      for (const s of [-1, 1]) { o.quad(at(p - 0.6, y0, s * h), at(e, y0, s * h), at(f, y1, s * g), at(q - 0.6, y1, s * g), rib); o.k.s.line(o.c(...at(e, y0, s * h)), o.c(...at(f, y1, s * g))) }
    }
    if (!o.fine) continue
    // a small window with a gable of its own, in the middle of each field
    const b = a + PI / ribs
    const [cb, sb] = [cos(b), sin(b)]
    for (const [part, size] of eyes) {
      const y = line[0][1] + (line.at(-1)![1] - line[0][1]) * part
      const face = reachOf(line, y - size * 0.7) + size * 0.25
      const back = reachOf(line, y + size * 1.3) - 1
      const on = (r: number, v: number, side: number): Corner => [u + cb * r - sb * side, y + v, w + sb * r + cb * side]
      const [q, t] = [size * 0.62, size]
      o.quad(on(face, -t * 0.7, q), on(face, -t * 0.7, -q), on(face, t * 0.7, -q), on(face, t * 0.7, q), frame ?? rib, true)
      o.quad(on(face + 0.15, -t * 0.45, q * 0.6), on(face + 0.15, -t * 0.45, -q * 0.6), on(face + 0.15, t * 0.5, -q * 0.6), on(face + 0.15, t * 0.5, q * 0.6), glass ?? c)
      const tip = t * 1.2
      o.k.s.triangles([on(face, t * 0.7, q * 1.2), on(face, t * 0.7, -q * 1.2), on(face, tip, 0)].map((v) => o.c(...v)), rib)
      for (const s of [-1, 1]) { o.quad(on(face, t * 0.7, s * q * 1.2), on(face, tip, 0), on(back, tip, 0), on(back, t * 0.7, s * q * 1.2), rib); o.quad(on(face, -t * 0.7, s * q), on(face, t * 0.7, s * q), on(back, t * 0.7, s * q), on(back, -t * 0.7, s * q), rib) }
    }
  }
}
/** The inner shell, seen from below: ribs, and between them fields that get narrower on the way up. field: what a field is painted, by its row and its number. */
export function bowl(o: Site, u: number, w: number, line: Outline, { ribs, c, rib, field, wide = 0.22, from = 0 }: { ribs: number; c: T.Color; rib: T.Color; field: (row: number, side: number) => T.Color; /** The share of a rib. */ wide?: number; from?: number }) {
  const each = TURN / ribs
  const at = (r: number, y: number, a: number): Corner => { const [p, q] = spot(u, w, r, a); return [p, y, q] }
  for (let i = 0; i < ribs; i++) for (let j = 0; j + 1 < line.length; j++) {
    const [[r0, y0], [r1, y1]] = [line[j], line[j + 1]]
    const a = from + i * each
    const [b, m, d] = [a + each * wide, a + each * (0.5 + wide / 2), a + each]
    o.quad(at(r0, y0, a), at(r0, y0, b), at(r1, y1, b), at(r1, y1, a), rib)
    for (const s of [b, a + each]) o.k.s.line(o.c(...at(r0, y0, s)), o.c(...at(r1, y1, s)))
    for (const [e, f] of [[b, m], [m, d]]) o.quad(at(r0, y0, e), at(r0, y0, f), at(r1, y1, f), at(r1, y1, e), c)
    // a painted field in a frame, a hand in front of it
    const [g, h] = [0.1 * (y1 - y0), 0.14 * each]
    const f = (y: number, s: number): Corner => at(reachOf(line, y) - 0.5, y, s)
    const q: [Corner, Corner, Corner, Corner] = [f(y0 + g, b + h), f(y0 + g, d - h), f(y1 - g, d - h), f(y1 - g, b + h)]
    const n = f(y0 + g, m + 0); const t = f(y1 - g, m + 0)
    o.quad(q[0], n, t, q[3], field(j, i)); o.quad(n, q[1], q[2], t, field(j, i))
    o.k.s.line(...[q[0], n, q[1], q[2], t, q[3], q[0]].map((v) => o.c(...v)))
  }
}
/** What carries a dome: a round wall with a window in each bay, pairs of columns between them under a piece of cornice each, and a low storey on top. */
export function drum(o: Site, u: number, w: number, { r, low, high, bays, stand, column, wall, stone, glass, sides = 3, from = 0, gables = true }: { r: number; low: number; high: number; bays: number; /** How far in front of the wall the columns stand. */ stand: number; column: number; wall: T.Color; stone: T.Color; glass: T.Color; sides?: number; from?: number; gables?: boolean }) {
  const each = TURN / bays
  const n = bays * (o.fine ? sides : 1)
  const h = high - low
  const top = low + h * 0.8
  turnedOn(o, u, w, [[r, low], [r, high]], n, wall, { from, to: from + TURN })
  hoop(o, u, w, r, r + stand * 0.3, top, high, n, stone)
  for (let i = 0; i < bays; i++) {
    const a = from + i * each
    const on = (out: number, side: number, y: number, s = a): Corner => [u + cos(s) * (r + out) - sin(s) * side, y, w + sin(s) * (r + out) + cos(s) * side]
    const turn = (a * 180) / PI - 90
    // a spur of wall, two columns before it, and what lies on them
    const [q, z] = [on(stand * 0.42, 0, 0), on(stand * 0.5, 0, 0)]
    const spur = column * 3.1
    turnedBox(o, q[0], q[2], spur * 0.8, stand * 0.84, low, top, wall, turn)
    turnedBox(o, z[0], z[2], spur * 2, stand * 1.2, top, high - h * 0.05, stone, turn)
    if (o.fine) turnedBox(o, z[0], z[2], spur * 2.16, stand * 1.36, high - h * 0.05, high, stone, turn)
    for (const s of o.fine ? [-1, 1] : [0]) { const p = on(stand * 0.8, s * column * 1.7, 0); if (o.fine) post(o, p[0], p[2], { r: column, low, high: top, shaft: stone, stone, turn, solid: false, n: 8 }); else turnedBox(o, p[0], p[2], column * 5, column * 2, low, top, stone, turn) }
    // the window, with a gable that is pointed over one and round over the next
    const b = a + each / 2
    const wide = r * sin(each / 2) * 0.4
    const v = (side: number, y: number, out: number) => on(out, side, y, b)
    const inset = r * (1 - cos(each / 2 / (o.fine ? sides : 1))) * (sides % 2 || !o.fine ? 1 : 0)
    const [d, y0, y1] = [0.35 - inset, low + h * 0.16, low + h * 0.62]
    if (o.fine) o.quad(v(wide * 1.35, y0 - h * 0.03, d), v(-wide * 1.35, y0 - h * 0.03, d), v(-wide * 1.35, y1 + h * 0.05, d), v(wide * 1.35, y1 + h * 0.05, d), stone, true)
    o.quad(v(wide, y0, d + 0.25), v(-wide, y0, d + 0.25), v(-wide, y1, d + 0.25), v(wide, y1, d + 0.25), glass, o.fine)
    if (!o.fine || !gables) continue
    const peak: [number, number][] = i % 2 ? [[1.6, 0], [0, 1], [-1.6, 0]] : [[1.6, 0], [1.15, 0.55], [0, 0.9], [-1.15, 0.55], [-1.6, 0]]
    const [g, y] = [h * 0.1, y1 + h * 0.05]
    const p = peak.map(([s, t]) => [v(s * wide, y + t * g, d), v(s * wide, y + t * g, d + 1.6)])
    for (let j = 1; j + 1 < p.length; j++) o.k.s.triangles([p[0][1], p[j][1], p[j + 1][1]].map((c) => o.c(...c)), stone)
    for (let j = 0; j + 1 < p.length; j++) o.quad(p[j][0], p[j + 1][0], p[j + 1][1], p[j][1], stone)
    o.quad(p[0][0], p[0][1], p.at(-1)![1], p.at(-1)![0], stone)
    o.k.s.line(...[...p, p[0]].map((c) => o.c(...c[1])))
  }
}
/** The little tower on top of a dome: a ring of openings between columns, a cap, a ball, and whatever stands on that. */
export function lantern(o: Site, u: number, w: number, { r, low, high, n, wall, stone, glass, roof, ball, gold, cross = 0 }: { r: number; low: number; /** Where its cornice ends; the cap comes on top of that. */ high: number; n: number; wall: T.Color; stone: T.Color; glass: T.Color; roof: T.Color; ball: number; gold: T.Color; /** How high it is, if there is one. */ cross?: number }) {
  const h = high - low
  const core = r * 0.72
  turnedOn(o, u, w, [[core, low], [core, high]], n, wall)
  hoop(o, u, w, core, r * 1.12, high - h * 0.14, high, o.fine ? n * 2 : n, stone)
  if (o.fine) for (let i = 0; i < n; i++) {
    const a = (i / n) * TURN
    const [p, q] = spot(u, w, r * 0.94, a)
    post(o, p, q, { r: r * 0.085, low, high: high - h * 0.14, shaft: stone, stone, n: 6, solid: false, turn: (a * 180) / PI })
    const b = a + PI / n
    const flat = core * cos(PI / n) + 0.12
    const half = core * sin(PI / n) * 0.55
    const v = (s: number, y: number): Corner => [u + cos(b) * flat - sin(b) * s, y, w + sin(b) * flat + cos(b) * s]
    o.quad(v(half, low + h * 0.1), v(-half, low + h * 0.1), v(-half, low + h * 0.7), v(half, low + h * 0.7), glass, true)
    turnedOn(o, ...spot(u, w, r * 0.98, a), [[r * 0.09, high], [r * 0.12, high + h * 0.12], [0, high + h * 0.3]], 4, stone)
  }
  const cap: Outline = [[r * 0.86, high], [r * 0.62, high + r * 0.5], [r * 0.3, high + r * 0.95], [r * 0.12, high + r * 1.5]]
  turnedOn(o, u, w, cap, o.fine ? n * 2 : 6, roof, { ribs: o.fine })
  const y = high + r * 1.5 + ball * 0.8
  turnedOn(o, u, w, [[0.01, y - ball], [ball * 0.75, y - ball * 0.66], [ball, y], [ball * 0.75, y + ball * 0.66], [0, y + ball]], o.fine ? 10 : 5, gold)
  if (!cross) return
  o.bar([u, y + ball * 0.9, w], [u, y + ball + cross, w], cross * 0.09, gold)
  o.bar([u - cross * 0.28, y + ball + cross * 0.62, w], [u + cross * 0.28, y + ball + cross * 0.62, w], cross * 0.09, gold)
}
/** What leads from four arches up to the ring of a dome. half: of each arch. side: how far from the middle it stands. spring: where the arches begin. r, high: the ring. */
export function pendentives(o: Site, u: number, w: number, { half, side, spring, rise = half, r, high, c, arch = (f) => [sin((f * PI) / 2), cos((f * PI) / 2)] }: { half: number; side: number; spring: number; rise?: number; r: number; high: number; c: T.Color; /** The line of the arches, from the crown at 0 to the foot at 1: how far along and how far up, as shares. Round if nobody says. */ arch?: (f: number) => [number, number] }, n = 6) {
  for (let q = 0; q < 4; q++) {
    const turn = (p: number, y: number, z: number): Corner => { const a = (q * PI) / 2; return [u + p * cos(a) - z * sin(a), y, w + p * sin(a) + z * cos(a)] }
    // from the crown of one arch down to its foot, across the corner, and up to the crown of the next
    const foot: [number, number, number][] = [
      ...Array.from({ length: n + 1 }, (_, i): [number, number, number] => { const [t, y] = arch(i / n); return [side, spring + y * rise, t * half] }),
      ...Array.from({ length: n + 1 }, (_, i): [number, number, number] => { const [t, y] = arch(1 - i / n); return [t * half, spring + y * rise, side] }),
    ]
    const m = foot.length - 1
    const ring = foot.map((_, i): [number, number, number] => { const a = ((i / m) * PI) / 2; return [cos(a) * r, high, sin(a) * r] })
    const between = (f: number) => foot.map((p, i): [number, number, number] => { const e = ring[i]; const bulge = 1 + 0.06 * sin(f * PI); return [(p[0] + (e[0] - p[0]) * f) * bulge, p[1] + (e[1] - p[1]) * f, (p[2] + (e[2] - p[2]) * f) * bulge] })
    const all = [0, 0.5, 1].map(between)
    for (let j = 0; j < 2; j++) for (let i = 0; i < m; i++) o.quad(turn(...all[j][i]), turn(...all[j][i + 1]), turn(...all[j + 1][i + 1]), turn(...all[j + 1][i]), c)
    o.k.s.line(...foot.map((p) => o.c(...turn(...p)))); o.k.s.line(...ring.map((p) => o.c(...turn(...p))))
  }
}
/** Half a dome over a half round end. It opens to the front of its angle. */
export function halfDome(o: Site, u: number, w: number, { r, low, rise = r, from, n = 10, rows = 5, c, rib }: { r: number; low: number; rise?: number; /** The angle it begins at; it goes on for half a turn. */ from: number; n?: number; rows?: number; c: T.Color; rib: T.Color }) {
  const line: Outline = Array.from({ length: rows + 1 }, (_, j) => { const g = (j / rows) * (PI / 2); return [j === rows ? 0 : r * cos(g), low + rise * sin(g)] })
  turnedOn(o, u, w, line, n, (_, i) => (i % 5 === 2 || !rib ? rib : c), { from, to: from + PI, inside: true, inked: [0], ribs: o.fine })
}

// ---------- walls ----------
export type Giant = { low: number; /** Where the pilasters end. */ order: number; /** Where the cornice on them ends. */ cornice: number; /** Where the storey over that ends. */ attic: number; each: number; /** How wide a pilaster is. */ wide: number; out: number; wall: T.Color; stone: T.Color; glass: T.Color; shade: T.Color; /** Rows of windows between them: from where to where, as shares of the order. */ rows?: [number, number][] }
/** A wall with pilasters over several floors, windows between them, a cornice and an attic. It goes around an outline so that what is outside is on its left. */
export function giantWall(o: Site, line: Point[], g: Giant, closed = false) {
  const { low, order, cornice, attic, each, wide, out, wall, stone, glass, shade, rows = [[0.12, 0.36], [0.52, 0.8]] } = g
  const all = closed ? [...line, line[0]] : line
  for (let i = 0; i + 1 < all.length; i++) {
    const [[u0, w0], [u1, w1]] = [all[i], all[i + 1]]
    const long = hypot(u1 - u0, w1 - w0)
    if (long < 0.5) continue
    const [eu, ew] = [(u1 - u0) / long, (w1 - w0) / long]
    const at = (t: number, y: number, d: number): Corner => [u0 + eu * t + ew * d, y, w0 + ew * t - eu * d]
    const face = (t0: number, t1: number, y0: number, y1: number, d: number, c: T.Color, inked = false) => o.quad(at(t1, y0, d), at(t0, y0, d), at(t0, y1, d), at(t1, y1, d), c, inked)
    /** A board in front of the wall: its face, its sides and its top. */
    const board = (t0: number, t1: number, y0: number, y1: number, d: number, c: T.Color) => {
      face(t0, t1, y0, y1, d, c, true)
      for (const t of [t0, t1]) o.quad(at(t, y0, 0), at(t, y0, d), at(t, y1, d), at(t, y1, 0), c)
      o.quad(at(t0, y1, 0), at(t1, y1, 0), at(t1, y1, d), at(t0, y1, d), c)
    }
    face(0, long, low, attic, 0, wall)
    /** A course along all of it, a little longer than the wall so that it closes at a corner. */
    const course = (y0: number, y1: number, d: number, c: T.Color) => {
      face(-d * 0.4, long + d * 0.4, y0, y1, d, c)
      o.quad(at(0, y0, 0), at(long, y0, 0), at(long + d * 0.4, y0, d), at(-d * 0.4, y0, d), c)
      o.quad(at(-d * 0.4, y1, d), at(long + d * 0.4, y1, d), at(long, y1, 0), at(0, y1, 0), c)
      if (o.fine) for (const y of [y0, y1]) o.k.s.line(o.c(...at(-d * 0.4, y, d)), o.c(...at(long + d * 0.4, y, d)))
    }
    const h = cornice - order
    course(order + h * 0.62, cornice, out * 2.4, stone)
    course(attic - h * 0.22, attic, out * 1.7, stone)
    if (o.fine) { course(order, order + h * 0.34, out * 1.15, stone); course(low, low + (order - low) * 0.05, out * 1.5, stone) }
    const n = max(1, round(long / each))
    if (long < wide * 1.6) continue
    const step = long / n
    if (!o.fine) { for (let j = 0; j < n; j++) for (const [a, b] of rows) face(step * (j + 0.5) - wide * 0.6, step * (j + 0.5) + wide * 0.6, low + (order - low) * a, low + (order - low) * b, 0.4, glass); continue }
    for (let j = 0; j <= n; j++) {
      const t = min(long - wide * 0.62, max(wide * 0.62, j * step))
      board(t - wide / 2, t + wide / 2, low + (order - low) * 0.05, order - wide * 1.1, out, stone)
      board(t - wide * 0.62, t + wide * 0.62, order - wide * 1.1, order, out * 1.35, stone)
      face(t - wide * 0.42, t + wide * 0.42, order - wide * 0.8, order - wide * 0.45, out * 1.35 + 0.06, shade)
    }
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) * step
      const half = min(wide * 0.62, (step - wide * 1.4) * 0.3)
      if (half < 1.2) continue
      rows.forEach(([a, b], row) => {
        const [y0, y1] = [low + (order - low) * a, low + (order - low) * b]
        board(t - half * 1.4, t + half * 1.4, y0 - half * 0.5, y1 + half * 0.4, 0.5, stone)
        face(t - half, t + half, y0, y1, 0.6, glass, true)
        const [y, d] = [y1 + half * 0.4, 1.3]
        const tip = at(t, y + half * 0.75, d)
        const [p, q] = [at(t - half * 1.6, y, d), at(t + half * 1.6, y, d)]
        if (row % 2 === j % 2) { o.k.s.triangles([q, p, tip].map((v) => o.c(...v)), stone); o.quad(p, tip, at(t, y + half * 0.75, 0), at(t - half * 1.6, y, 0), stone); o.quad(tip, q, at(t + half * 1.6, y, 0), at(t, y + half * 0.75, 0), stone); o.k.s.line(...[p, tip, q, p].map((v) => o.c(...v))) }
        else board(t - half * 1.6, t + half * 1.6, y, y + half * 0.35, d, stone)
      })
      face(t - half * 1.1, t + half * 1.1, cornice + (attic - cornice) * 0.24, cornice + (attic - cornice) * 0.62, 0.35, shade, true)
    }
  }
}
/** The roof of something long, from one gable to the other, with nothing under its eaves. */
export function saddle(o: Site, a: Point, b: Point, half: number, low: number, high: number, c: T.Color, edge = c) {
  const l = hypot(b[0] - a[0], b[1] - a[1])
  const [nu, nw] = [(-(b[1] - a[1]) / l) * half, ((b[0] - a[0]) / l) * half]
  for (const s of [-1, 1]) {
    o.quad([a[0] + nu * s, low, a[1] + nw * s], [b[0] + nu * s, low, b[1] + nw * s], [b[0], high, b[1]], [a[0], high, a[1]], c, o.fine)
  }
  for (const p of [a, b]) o.k.s.triangles([[p[0] - nu, low, p[1] - nw], [p[0] + nu, low, p[1] + nw], [p[0], high, p[1]]].map((v) => o.c(...(v as Corner))), edge)
}

// ---------- stairs ----------
/** Stairs that wind around a post in a round shaft, and end on a landing. from: the angle where one steps on. dir: 1 goes on from the right to the front. Gives back the angle at which one steps off. */
export function spiral(o: Site, u: number, w: number, { r, post: core, low, high, from, dir = 1, rise = 0.72, run = 1.35, stone, tread, thick = 0.9 }: { r: number; post: number; low: number; high: number; from: number; dir?: 1 | -1; rise?: number; run?: number; stone: T.Color; tread: T.Color; thick?: number }): number {
  const n = round((high - low) / rise)
  const h = (high - low) / n
  const step = (run / ((r + core) / 2)) * dir
  if (o.fine) turnedOn(o, u, w, [[core, low], [core, high + 4]], 10, stone)
  solidRing(o, u, w, 0, core, low, high + 4, 6)
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + step * i, from + step * (i + 1)]
    const q = [spot(u, w, core * 0.9, a), spot(u, w, r, a), spot(u, w, r, b), spot(u, w, core * 0.9, b)]
    const y = low + h * (i + 1)
    // one is always on two of them, so the next is under the last: nothing to see through, and nothing to get caught on
    o.k.solid(q.map((v) => o.p(...v)), max(low - 0.5, y - thick - h), y)
    if (!o.fine) continue
    const [c0, c1, c2, c3] = q.map(([p, s]) => (v: number): Corner => [p, v, s])
    o.quad(c0(y), c1(y), c2(y), c3(y), tread)
    o.quad(c0(y - h), c1(y - h), c1(y), c0(y), stone)
    o.quad(c0(y - h - thick), c1(y - h - thick), c2(y - thick), c3(y - thick), stone)
    o.k.s.line(o.c(...c0(y)), o.c(...c1(y)))
  }
  return from + step * n
}
/** How stairs run around and up between two shells. at: where they are at a height, from the inner side to the outer one. rests: at these heights they go on level for so many feet. */
export type Climb = { at: (y: number) => [number, number]; low: number; high: number; from: number; dir?: 1 | -1; rise?: number; run?: number; rests?: [y: number, feet: number][]; /** Where one gets out to a side: from which height to which, and whether that is the inner side. */ open?: { from: number; to: number; inner: boolean }[] }
/** Each step of them: from which angle to which, from which height to which. Known without anything being drawn. */
export function stepsOf({ at, low, high, from, dir = 1, rise = 0.75, run = 1.25, rests = [] }: Climb): { a: number; b: number; y0: number; y: number }[] {
  const out: { a: number; b: number; y0: number; y: number }[] = []
  let [a, y] = [from, low]
  const left = [...rests]
  const go = (to: number, feet: number) => { const [r0, r1] = at(to); const b = a + (feet / ((r0 + r1) / 2)) * dir; out.push({ a, b, y0: y, y: to }); [a, y] = [b, to] }
  while (y < high - 0.01) {
    if (left[0] && y + 0.01 >= left[0][0]) { const [, feet] = left.shift()!; for (let f = 0; f < feet; f += 3) go(y, 3) }
    else go(min(high, y + rise, left[0]?.[0] ?? Infinity), run)
  }
  return out
}
/** Puts them up, with something on both sides that holds whoever climbs them. */
export function shellStair(o: Site, u: number, w: number, climb: Climb, { stone, tread, lamp, wall, tall = 7.5 }: { stone: T.Color; tread: T.Color; lamp?: T.Color; /** What is on both sides, where nothing is anyway. */ wall?: T.Color; tall?: number }) {
  const { at, open = [], high } = climb
  stepsOf(climb).forEach(({ a, b, y0, y: y1 }, i) => {
    const [r0, r1] = at(y1)
    const [n0, n1] = y1 > y0 ? at(min(high, y1 * 2 - y0)) : [r0, r1]
    const q = [spot(u, w, r0, a), spot(u, w, r1, a), spot(u, w, n1, b), spot(u, w, n0, b)]
    const [c0, c1, c2, c3] = q.map(([p, s]) => (v: number): Corner => [p, v, s])
    o.k.solid(q.map((v) => o.p(...v)), y0 - 1.2, y1)
    for (const inner of [true, false]) {
      if (open.some((g) => g.inner === inner && y1 >= g.from && y1 <= g.to)) continue
      const [e, f] = inner ? [r0 - 1.5, r0] : [r1, r1 + 1.5]
      o.k.solid([spot(u, w, e, a), spot(u, w, f, a), spot(u, w, f, b), spot(u, w, e, b)].map((v) => o.p(...v)), y1 + 0.2, y1 + tall - 0.6)
      if (wall && o.fine) { const [p, s] = inner ? [c0, c3] : [c1, c2]; const top = min(high, y1 + tall); o.quad(p(y0 - 1.2), s(y0 - 1.2), s(top), p(top), wall) }
    }
    if (!o.fine) return
    o.quad(c0(y1), c1(y1), c2(y1), c3(y1), tread)
    // a ceiling as well, up to where one comes out under the sky
    if (wall && y1 + tall < high) { o.quad(c0(y0 + tall), c1(y0 + tall), c2(y1 + tall), c3(y1 + tall), stone) }
    if (y1 > y0) { o.quad(c0(y0), c1(y0), c1(y1), c0(y1), stone); o.k.s.line(o.c(...c0(y1)), o.c(...c1(y1))) }
    o.quad(c0(y0 - 1.2), c1(y0 - 1.2), c2(y1 - 1.2), c3(y1 - 1.2), stone)
    if (lamp && i % 22 === 8) { const [p, s] = spot(u, w, r0 + 0.3, (a + b) / 2); o.box(p, s, 0.7, 0.7, y1 + 5.6, y1 + 6.4, lamp) }
  })
}
/** Angles that may go on past a whole turn, as pieces of one turn. */
export function wrapped(a: number, b: number): [number, number][] {
  const full = TURN
  if (b - a >= full) return [[0, full]]
  const from = ((a % full) + full) % full
  const to = from + b - a
  return to > full ? [[from, full], [0, to - full]] : [[from, to]]
}
/** The walk around the lantern on top of a dome, where the stairs between its shells come up through a hole. r: where the lantern stands, how far out the hole goes, and where the walk ends. last: the angle at which the stairs end; the hole is before it. */
export function crown(o: Site, u: number, w: number, { r: [r0, r1, r2], top, last, hole = 0.78, floor, trim, rail }: { r: [number, number, number]; top: number; last: number; hole?: number; floor: T.Color; trim: T.Color; rail: T.Color }) {
  const full = TURN
  const at = (r: number, a: number, y: number): Corner => { const [p, q] = spot(u, w, r, a); return [p, y, q] }
  const plate = (a: number, b: number, from: number, to: number, m: number) => { turnedOn(o, u, w, [[a, top], [b, top]], m, floor, { from, to }); turnedOn(o, u, w, [[a, top - 1], [b, top - 1]], m, trim, { from, to }) }
  plate(r1, r2, 0, full, o.fine ? 32 : 8)
  plate(r0, r1, last, last + full - hole, o.fine ? 28 : 8)
  hoop(o, u, w, r2 - 2, r2 + 0.4, top - 1.6, top, o.fine ? 32 : 8, trim)
  turnedOn(o, u, w, [[r2 - 6, top - 4], [r2, top - 1.6]], o.fine ? 32 : 8, trim)
  if (!o.fine) return
  solidRing(o, u, w, r1, r2 + 0.5, top - 1.2, top, 32)
  solidRing(o, u, w, r0 - 1, r1, top - 1.2, top, 32, wrapped(last - hole, last))
  solidRing(o, u, w, r2 - 0.6, r2 + 0.6, top, top + 4, 32)
  balustrade(o, arc(u, w, r2 - 0.2, 0, full, 32), top, 3.9, trim, { solid: false, each: 1.6, wide: 0.7 })
  // rails around the hole
  const edge = Array.from({ length: 9 }, (_, i) => last - hole + (hole * i) / 8)
  for (let i = 0; i < 8; i++) for (const y of [1.8, 3.5]) o.bar(at(r1 + 0.3, edge[i], top + y), at(r1 + 0.3, edge[i + 1], top + y), 0.25, rail)
  for (const [r, a] of [...edge.filter((_, i) => i % 2 === 0).map((a) => [r1 + 0.3, a]), [r0 + 3, last - hole], [r0 + 8, last - hole]]) o.bar(at(r, a, top), at(r, a, top + 3.5), 0.28, rail)
  for (const y of [1.8, 3.5]) o.bar(at(r0 + 1, last - hole, top + y), at(r1 + 0.3, last - hole, top + y), 0.25, rail)
  solidRing(o, u, w, r1, r1 + 0.6, top, top + 3.6, 32, wrapped(last, last + full - hole))
  solidRing(o, u, w, r0, r1 + 0.6, top, top + 3.6, 32, wrapped(last - hole + 0.025, last - hole + full - 0.01))
}
/** Steps down to the front, with a landing after so many of them: broad stairs before something large. Only what one sees of them. */
export function flights(o: Site, half: (w: number) => number, w0: number, w1: number, high: number, low: number, many: number, rest: number, c: T.Color, riser: T.Color): void {
  const n = round((high - low) / 0.62)
  const each = (w1 - w0 - rest * (many - 1)) / n
  let w = w0
  for (let i = 0; i < n; i++) {
    const y = high - ((high - low) * i) / n
    const next = w + each + (i % ceil(n / many) === ceil(n / many) - 1 && i < n - 1 ? rest : 0)
    const [a, b] = [half(w), half(next)]
    const down = high - ((high - low) * (i + 1)) / n
    o.quad([-a, y, w], [-b, y, next], [b, y, next], [a, y, w], c)
    o.quad([-b, down, next], [b, down, next], [b, y, next], [-b, y, next], riser)
    // no line for each of them: from the other end of a square they would be nothing but ink
    w = next
  }
}
