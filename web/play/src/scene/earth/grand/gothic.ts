/**
 * What cathedrals are made of, wherever they stand: pointed arches and vaults, tall windows in colored glass, buttresses and the arches that
 * fly from them, spires, piers and rose windows. As in kit.ts every part gets its sizes from whoever puts it up, and knows nothing of any place.
 */
import type * as T from 'three'
import type { Point } from '@/rules/home/plan'
import type { Site } from '@/scene/earth/roman/parts'
import type { Corner } from '@/engine/paint/solid'
import { figure, turnedOn } from './kit'

const { cos, sin, PI, hypot, max, min, sqrt, round } = Math

// ---------- a wall to draw on ----------
/** A spot on a wall as somebody sees it who stands before it: t to the right, y up, d towards them. */
export type Face = { at: (t: number, y: number, d?: number) => Corner; long: number; /** The same spot on the plan. */ p: (t: number, d?: number) => Point }
/** a is to the left of whoever looks at it, b to the right. */
export function facing(a: Point, b: Point): Face {
  const long = hypot(b[0] - a[0], b[1] - a[1])
  const [eu, ew] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
  const p = (t: number, d = 0): Point => [a[0] + eu * t - ew * d, a[1] + ew * t + eu * d]
  return { long, p, at: (t, y, d = 0) => { const [u, w] = p(t, d); return [u, y, w] } }
}
/** A field of a wall, and with depth a board in front of it: its face, its sides, and what it has on top and underneath. */
export function board(o: Site, f: Face, t0: number, t1: number, y0: number, y1: number, c: T.Color, { d = 0, from = 0, inked = false, sides = d > from, ends = true }: { d?: number; from?: number; inked?: boolean; sides?: boolean; ends?: boolean } = {}) {
  o.quad(f.at(t0, y0, d), f.at(t1, y0, d), f.at(t1, y1, d), f.at(t0, y1, d), c, inked && o.fine)
  if (!sides) return
  if (ends) {
    o.quad(f.at(t0, y0, from), f.at(t0, y0, d), f.at(t0, y1, d), f.at(t0, y1, from), c)
    o.quad(f.at(t1, y0, d), f.at(t1, y0, from), f.at(t1, y1, from), f.at(t1, y1, d), c)
  }
  o.quad(f.at(t0, y1, d), f.at(t1, y1, d), f.at(t1, y1, from), f.at(t0, y1, from), c)
  if (o.fine) o.quad(f.at(t0, y0, from), f.at(t1, y0, from), f.at(t1, y0, d), f.at(t0, y0, d), c)
}

// ---------- pointed arches ----------
/** How high a pointed arch is over its foot, so far from one side of it. As high as half of it is wide it is round. */
export function ogive(x: number, half: number, rise: number) {
  const r = (half * half + rise * rise) / (2 * half)
  const d = max(0, min(x, 2 * half - x))
  return sqrt(max(0, r * r - (r - d) ** 2))
}
/** The line of one, from its left foot to its right. n is even, and more of it is where it bends most. */
export const lancet = (mid: number, half: number, spring: number, rise: number, n: number): [t: number, y: number][] => Array.from({ length: n + 1 }, (_, i) => { const g = Math.abs((i / n) * 2 - 1); const x = half * (1 - cos((1 - g) * PI * 0.5)); return [i * 2 <= n ? mid - half + x : mid + half - x, spring + ogive(x, half, rise)] })
export type Opening = { /** Where its middle is, in feet from the left. */ at?: number; half: number; foot: number; spring: number; rise: number }
/** A wall with a pointed way through it, or a round one. thick: how much wall there is behind its face. */
export function pierced(o: Site, a: Point, b: Point, thick: number, low: number, high: number, hole: Opening | null, coat: { front?: T.Color; back?: T.Color; jamb: T.Color }, { n = 8, solid = true, inked = true } = {}) {
  const f = facing(a, b)
  const plate = (t0: number, t1: number, y0: [number, number], y1: number) => {
    if (t1 - t0 < 1e-3) return
    if (coat.front) o.quad(f.at(t0, y0[0]), f.at(t1, y0[1]), f.at(t1, y1), f.at(t0, y1), coat.front)
    if (coat.back) o.quad(f.at(t1, y0[1], -thick), f.at(t0, y0[0], -thick), f.at(t0, y1, -thick), f.at(t1, y1, -thick), coat.back)
  }
  const block = (t0: number, t1: number, y0: number, y1: number) => { if (solid && t1 - t0 > 1e-3 && y1 - y0 > 1e-3) o.k.solid([f.p(t0), f.p(t1), f.p(t1, -thick), f.p(t0, -thick)].map((q) => o.p(...q)), y0, y1) }
  if (!hole) { plate(0, f.long, [low, low], high); return block(0, f.long, low, high) }
  const { at = f.long / 2, half, foot, spring, rise } = hole
  const [t0, t1] = [at - half, at + half]
  plate(0, t0, [low, low], high); plate(t1, f.long, [low, low], high)
  block(0, t0, low, high); block(t1, f.long, low, high)
  if (foot > low + 0.01) { plate(t0, t1, [low, low], foot); block(t0, t1, low, foot); o.quad(f.at(t0, foot), f.at(t1, foot), f.at(t1, foot, -thick), f.at(t0, foot, -thick), coat.jamb) }
  if (spring > foot + 0.01) { o.quad(f.at(t0, foot), f.at(t0, foot, -thick), f.at(t0, spring, -thick), f.at(t0, spring), coat.jamb); o.quad(f.at(t1, foot, -thick), f.at(t1, foot), f.at(t1, spring), f.at(t1, spring, -thick), coat.jamb) }
  const line = lancet(at, half, spring, rise, o.fine ? n : 4)
  for (let i = 0; i + 1 < line.length; i++) {
    const [[s, h], [t, g]] = [line[i], line[i + 1]]
    plate(s, t, [h, g], high)
    o.quad(f.at(s, h, -thick), f.at(t, g, -thick), f.at(t, g), f.at(s, h), coat.jamb)
  }
  block(t0, t1, spring + rise * 0.7, high)
  if (inked && o.fine) for (const d of [coat.front && 0, coat.back && -thick]) if (d !== undefined) o.k.s.line(...([[t0, foot], ...line, [t1, foot]] as [number, number][]).map(([t, y]) => o.c(...f.at(t, y, d))))
}
/** A tall window as it is seen from one side: so many lights next to each other, stone between them, and something round in its head. pane: what each field of glass is painted, by its light and its row. */
export function lights(o: Site, f: Face, { at = f.long / 2, half, foot, spring, rise }: Opening, { many = 3, rows = 1, pane, stone, d = 0, bar = 0.5, head = true }: { many?: number; rows?: number; pane: (light: number, row: number) => T.Color; stone: T.Color; d?: number; bar?: number; head?: boolean }) {
  const line = lancet(at, half, spring, rise, o.fine ? 8 : 4)
  const top = (t: number) => spring + ogive(t - at + half, half, rise)
  if (!o.fine) {
    for (let i = 0; i + 1 < line.length; i++) o.quad(f.at(line[i][0], foot, d), f.at(line[i + 1][0], foot, d), f.at(line[i + 1][0], line[i + 1][1], d), f.at(...line[i], d), pane(0, 0))
    return
  }
  const wide = (half * 2) / many
  for (let i = 0; i < many; i++) {
    const [t0, t1] = [at - half + i * wide, at - half + (i + 1) * wide]
    for (let j = 0; j < rows; j++) { const [y0, y1] = [foot + ((spring - foot) * j) / rows, foot + ((spring - foot) * (j + 1)) / rows]; o.quad(f.at(t0, y0, d), f.at(t1, y0, d), f.at(t1, y1, d), f.at(t0, y1, d), pane(i, j)); if (j) o.k.s.line(o.c(...f.at(t0, y0, d + 0.05)), o.c(...f.at(t1, y0, d + 0.05))) }
    // what is over that, up to the arch
    const cut = [t0, ...line.map(([t]) => t).filter((t) => t > t0 + 0.01 && t < t1 - 0.01), t1]
    for (let k = 0; k + 1 < cut.length; k++) o.quad(f.at(cut[k], spring, d), f.at(cut[k + 1], spring, d), f.at(cut[k + 1], top(cut[k + 1]), d), f.at(cut[k], top(cut[k]), d), pane(i, rows))
    if (i) board(o, f, t0 - bar / 2, t0 + bar / 2, foot, top(t0) - 0.1, stone, { d: d + bar * 0.7, from: d, ends: false, sides: false, inked: true })
  }
  if (!head) return
  // a ring in the head of it, with a smaller field in the middle
  const [y, r] = [spring + rise * 0.36, half * 0.5]
  const ring = (q: number, e: number) => Array.from({ length: 10 }, (_, i) => f.at(at + cos((i / 10) * PI * 2) * q, y + sin((i / 10) * PI * 2) * q, d + e))
  const [a, b] = [ring(r, bar * 0.8), ring(r * 0.68, bar * 0.8)]
  for (let i = 0; i < 10; i++) { const n = (i + 1) % 10; o.quad(b[i], a[i], a[n], b[n], stone); o.k.s.triangles([f.at(at, y, d + bar * 0.75), b[i], b[n]].map((v) => o.c(...v)), pane(i % many, rows + 1)) }
  for (const q of [a, b]) o.k.s.line(...[...q, q[0]].map((v) => o.c(...v)))
}
/** A round window with petals in it. */
export function rose(o: Site, f: Face, at: number, y: number, r: number, { petals = 12, pane, stone, d = 0 }: { petals?: number; pane: (petal: number, row: number) => T.Color; stone: T.Color; d?: number }) {
  const n = o.fine ? petals : 8
  const on = (q: number, i: number, e = 0) => f.at(at + sin((i / n) * PI * 2) * q, y + cos((i / n) * PI * 2) * q, d + e)
  for (let i = 0; i < n; i++) {
    o.k.s.triangles([on(0, 0), on(r * 0.3, i + 1), on(r * 0.3, i)].map((v) => o.c(...v)), pane(i, 0))
    if (!o.fine) { o.quad(on(r * 0.3, i + 1), on(r * 0.3, i), on(r, i), on(r, i + 1), pane(i, 1)); continue }
    o.quad(on(r * 0.36, i + 0.9), on(r * 0.36, i + 0.1), on(r * 0.72, i), on(r * 0.72, i + 1), pane(i, 1))
    o.k.s.triangles([on(r * 0.72, i + 0.93), on(r * 0.72, i + 0.07), on(r * 0.92, i + 0.5)].map((v) => o.c(...v)), pane(i, 2))
    o.quad(on(r * 0.3, i + 0.08, 0.3), on(r * 0.3, i - 0.08, 0.3), on(r * 0.95, i - 0.035, 0.3), on(r * 0.95, i + 0.035, 0.3), stone, true)
  }
  for (const [p, q] of o.fine ? [[r * 0.92, r * 1.08], [r * 0.24, r * 0.34]] : [[r, r * 1.1]]) for (let i = 0; i < n; i++) o.quad(on(p, i + 1, 0.4), on(p, i, 0.4), on(q, i, 0.4), on(q, i + 1, 0.4), stone)
  if (o.fine) for (const q of [r * 0.24, r * 0.34, r * 0.92, r * 1.08]) o.k.s.line(...Array.from({ length: n + 1 }, (_, i) => o.c(...on(q, i, 0.4))))
}

// ---------- vaults ----------
/** A vault over a bay, where two pointed ones meet: four webs, and the ribs that carry them. Both ways have the same height at the same share of their width. */
export function cross(o: Site, [u0, u1]: [number, number], [w0, w1]: [number, number], spring: number, rise: number, web: T.Color, rib: T.Color, { n = 4, wide = 1.1, key = rib }: { n?: number; wide?: number; key?: T.Color } = {}) {
  const [hu, hw, mu, mw] = [(u1 - u0) / 2, (w1 - w0) / 2, (u0 + u1) / 2, (w0 + w1) / 2]
  const h = max(hu, hw)
  const line = Array.from({ length: n + 1 }, (_, i): [number, number] => { const g = 1 - cos((i / n) * PI * 0.5); return [g, spring + ogive(g * h, h, rise)] })
  for (const [s, t] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
    // from one corner: out of it go a strip along each side, and the rib between the two
    const at = (g: number, k: number, y: number): Corner => [mu - s * hu * (1 - g), y, mw - t * hw * (1 - k)]
    for (let i = 0; i < n; i++) {
      const [[g, y], [k, z]] = [line[i], line[i + 1]]
      const one: Corner[] = [at(g, 0, y), at(k, 0, z), at(k, k, z), at(g, g, y)]
      const two: Corner[] = [at(0, g, y), at(g, g, y), at(k, k, z), at(0, k, z)]
      const flip = s * t > 0
      for (const q of [one, two]) { const [a, b, c, d] = flip ? q : q.toReversed(); o.quad(a, b, c, d, web) }
      const l = hypot(hu, hw)
      const [nu, nw] = [((t * hw) / l) * wide * 0.5, ((-s * hu) / l) * wide * 0.5]
      const r = (p: number, v: number, e: number): Corner => { const [u, , w] = at(p, p, v); return [u + nu * e, v - 0.35, w + nw * e] }
      const q: [Corner, Corner, Corner, Corner] = [r(g, y, -1), r(g, y, 1), r(k, z, 1), r(k, z, -1)]
      o.quad(...((flip ? q.toReversed() : q) as typeof q), rib)
      for (const e of [-1, 1]) o.k.s.line(o.c(...r(g, y, e)), o.c(...r(k, z, e)))
    }
  }
  const top = line[n][1]
  turnedOn(o, mu, mw, [[0.01, top - 1.1], [wide * 1.1, top - 1.1], [wide * 1.3, top - 0.2]], 8, key, { inked: [1] })
}
/** The arch between two bays: a band under the vault, from one spot to the other. */
export function girth(o: Site, a: Point, b: Point, spring: number, rise: number, wide: number, c: T.Color, n = 8) {
  const f = facing(a, b)
  const line = lancet(f.long / 2, f.long / 2, spring, rise, n)
  for (let i = 0; i < n; i++) {
    const [[s, h], [t, g]] = [line[i], line[i + 1]]
    o.quad(f.at(s, h - 0.8, -wide / 2), f.at(t, g - 0.8, -wide / 2), f.at(t, g - 0.8, wide / 2), f.at(s, h - 0.8, wide / 2), c)
    for (const e of [-1, 1]) { const q: [Corner, Corner, Corner, Corner] = [f.at(s, h - 0.8, (e * wide) / 2), f.at(t, g - 0.8, (e * wide) / 2), f.at(t, g + 0.3, (e * wide) / 2), f.at(s, h + 0.3, (e * wide) / 2)]; o.quad(...((e > 0 ? q : q.toReversed()) as typeof q), c); o.k.s.line(o.c(...q[0]), o.c(...q[1])) }
  }
}
/** A pointed vault between two lines with as many corners each, around a bend: the walk behind a choir. */
export function sweep(o: Site, inner: Point[], outer: Point[], spring: number, rise: number, web: T.Color, rib: T.Color, n = 6) {
  const at = (i: number, j: number): Corner => {
    const [[a, b], [c, d]] = [inner[i], outer[i]]
    const f = lancet(0.5, 0.5, 0, 1, n)[j][0]
    return [a + (c - a) * f, spring + (ogive(f, 0.5, 0.75) / 0.75) * rise, b + (d - b) * f]
  }
  for (let i = 0; i < inner.length; i++) for (let j = 0; j < n; j++) {
    if (i + 1 < inner.length) o.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), web)
    const [p, q] = [at(i, j), at(i, j + 1)]
    o.bar([p[0], p[1] - 0.2, p[2]], [q[0], q[1] - 0.2, q[2]], 1.1, rib)
  }
}
/** The vault over the end of a choir: from each corner of a line a rib goes up to one spot. */
export function gather(o: Site, line: Point[], [u, w]: Point, spring: number, rise: number, web: T.Color, rib: T.Color, n = 5) {
  const at = ([a, b]: Point, j: number): Corner => { const g = 1 - cos((j / n) * PI * 0.5); return [a + (u - a) * g, spring + (ogive(g * 0.5, 0.5, 0.75) / 0.75) * rise, b + (w - b) * g] }
  line.forEach((p, i) => {
    for (let j = 0; j < n; j++) {
      const q = line[i + 1]
      if (q) o.quad(at(p, j), at(q, j), at(q, j + 1), at(p, j + 1), web)
      const [s, t] = [at(p, j), at(p, j + 1)]
      o.bar([s[0], s[1] - 0.2, s[2]], [t[0], t[1] - 0.2, t[2]], 1.2, rib)
    }
  })
}
/** A pier made of many shafts, with a ring of niches around its head and a plain figure in each of them. */
export function pier(o: Site, u: number, w: number, { r, low, high, head, shaft, stone, dark, n = 8 }: { r: number; low: number; /** Where the vault begins. */ high: number; /** How high the ring of niches is, right under that; 0 for none. */ head: number; shaft: T.Color; stone: T.Color; dark: T.Color; n?: number }) {
  const m = n * 2
  const star = (q: number, y: number): Corner[] => Array.from({ length: m }, (_, i): Corner => { const a = ((i + 0.5) / m) * PI * 2; const k = q * (i % 2 ? 1 : 0.88); return o.c(u + cos(a) * k, y, w + sin(a) * k) })
  o.k.solid(Array.from({ length: 8 }, (_, i): Point => o.p(u + cos((i / 8) * PI * 2) * r * 1.1, w + sin((i / 8) * PI * 2) * r * 1.1)), low - 1, high)
  if (!o.fine) return turnedOn(o, u, w, [[r, low], [r, high]], 6, shaft)
  const top = high - head
  o.k.loft([star(r * 1.35, low), star(r * 1.35, low + 1.2), star(r * 1.12, low + 2.6)], stone, false)
  const rings = [star(r, low + 2.6), star(r, head ? top : high)]
  o.k.loft(rings, shaft, false)
  for (let i = 1; i < m; i += 2) o.k.s.line(rings[0][i], rings[1][i])
  if (!head) return
  turnedOn(o, u, w, [[r, top - 1], [r * 1.4, top + head * 0.08], [r * 1.34, top + head * 0.12], [r * 1.34, top + head * 0.8], [r * 1.5, top + head * 0.86], [r * 0.9, high]], n, stone, { from: PI / n, to: PI * 2 + PI / n, inked: [1, 4] })
  for (let i = 0; i < n; i++) {
    const a = ((i + 1) / n) * PI * 2 + PI / n + PI / n
    const flat = r * 1.34 * cos(PI / n) + 0.1
    const half = r * 1.34 * sin(PI / n) * 0.7
    const v = (t: number, y: number, d: number): Corner => [u + cos(a) * (flat + d) + sin(a) * t, y, w + sin(a) * (flat + d) - cos(a) * t]
    const [y0, y1] = [top + head * 0.14, top + head * 0.78]
    o.quad(v(-half, y0, 0), v(half, y0, 0), v(half, y1 - half, 0), v(-half, y1 - half, 0), dark)
    o.k.s.triangles([v(-half, y1 - half, 0), v(half, y1 - half, 0), v(0, y1, 0)].map((q) => o.c(...q)), dark)
    // whoever stands in it, as an outline
    const t = y1 - y0 - half
    o.quad(v(-half * 0.45, y0, 0.12), v(half * 0.45, y0, 0.12), v(half * 0.36, y0 + t * 0.78, 0.12), v(-half * 0.36, y0 + t * 0.78, 0.12), stone)
    o.quad(v(-half * 0.17, y0 + t * 0.8, 0.12), v(half * 0.17, y0 + t * 0.8, 0.12), v(half * 0.17, y0 + t, 0.12), v(-half * 0.17, y0 + t, 0.12), stone)
  }
}

// ---------- outside ----------
/** A spire: a square shaft with a gable on each side, four small ones at its corners, a needle, and somebody on top of it if tall says so. */
export function spire(o: Site, u: number, w: number, { r, low, high, c, trim, tall = 0, turn = 0, small = true, gold }: { /** Half as wide as its shaft. */ r: number; low: number; /** Where the needle ends. */ high: number; c: T.Color; trim: T.Color; /** How high the figure on it is. */ tall?: number; turn?: number; /** Whether it has small ones around it. */ small?: boolean; /** What the figure is made of. */ gold?: T.Color }) {
  const a = (turn * PI) / 180
  const sq = (q: number, y: number): Corner[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as Point[]).map(([i, j]) => o.c(u + (i * cos(a) - j * sin(a)) * q, y, w + (i * sin(a) + j * cos(a)) * q))
  const mid = low + (high - low) * 0.44
  if (!o.fine) return o.k.loft([sq(r, low), sq(r * 0.8, mid), sq(r * 0.12, high + tall)], c, false)
  o.k.loft([sq(r, low), sq(r, mid)], c)
  o.k.loft([sq(r * 1.2, mid - r * 0.5), sq(r * 1.2, mid)], trim, false)
  // a gable on every side
  const [b, t] = [sq(r * 1.2, mid), mid + r * 2]
  for (let i = 0; i < 4; i++) { const [p, q] = [b[i], b[(i + 1) % 4]]; const tip: Corner = [(p[0] + q[0]) / 2, t, (p[2] + q[2]) / 2]; o.k.s.triangles([q, p, tip], trim); o.k.s.line(p, tip, q) }
  o.k.loft([sq(r * 0.72, mid), sq(r * 0.46, mid + (high - mid) * 0.5), sq(r * 0.2, high)], c)
  // leaves that curl out of its edges
  for (const g of [0.3, 0.52, 0.74]) { const y = mid + (high - mid) * g; const q = r * (0.72 - g * 0.5); const [s, e] = [sq(q, y), sq(q * 1.7, y + r * 0.5)]; for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; const m: Corner = [s[i][0] * 0.7 + s[n][0] * 0.3, y + r * 0.7, s[i][2] * 0.7 + s[n][2] * 0.3]; o.k.s.triangles([s[i], e[i], m], trim) } }
  if (small) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const [x, z] = [u + (i * cos(a) - j * sin(a)) * r * 1.15, w + (i * sin(a) + j * cos(a)) * r * 1.15]
    turnedOn(o, x, z, [[r * 0.26, low + (mid - low) * 0.35], [r * 0.26, mid + r * 0.6], [0, mid + r * 2.6]], 4, trim, { from: a })
  }
  if (tall) figure(o, u, w, high - 0.2, tall, turn, gold ?? trim, (Math.abs(u * 0.37 + w * 0.13) % 1))
}
/** A buttress that stands before a wall and gets thinner in steps. t: where on the wall. out: how far it stands out at its foot. */
export function buttress(o: Site, f: Face, t: number, { wide, out, low, high, steps = 3, c, trim, solid = true }: { wide: number; out: number; low: number; high: number; steps?: number; c: T.Color; trim: T.Color; solid?: boolean }) {
  const n = o.fine ? steps : 1
  for (let i = 0; i < n; i++) {
    const [y0, y1] = [low + ((high - low) * i) / n, low + ((high - low) * (i + 1)) / n]
    const [h, d] = [(wide / 2) * (1 - 0.09 * i), out * (1 - 0.16 * i)]
    board(o, f, t - h, t + h, y0, y1, c, { d, inked: true })
    if (!o.fine) continue
    // a narrow field on its face, that ends in a point, and a lip where it steps back
    const q = h * 0.5
    const [a, b] = [y0 + (y1 - y0) * 0.12, y1 - q * 2.6]
    o.quad(f.at(t - q, a, d + 0.08), f.at(t + q, a, d + 0.08), f.at(t + q, b, d + 0.08), f.at(t - q, b, d + 0.08), trim)
    o.k.s.triangles([f.at(t - q, b, d + 0.08), f.at(t + q, b, d + 0.08), f.at(t, b + q * 1.6, d + 0.08)].map((v) => o.c(...v)), trim)
    o.k.s.line(...[f.at(t - q, a, d + 0.1), f.at(t - q, b, d + 0.1), f.at(t, b + q * 1.6, d + 0.1), f.at(t + q, b, d + 0.1), f.at(t + q, a, d + 0.1)].map((v) => o.c(...v)))
    board(o, f, t - h - 0.3, t + h + 0.3, y1 - 0.9, y1, trim, { d: d + 0.4, from: 0 })
  }
  if (solid) o.k.solid([f.p(t - wide / 2), f.p(t + wide / 2), f.p(t + wide / 2, out), f.p(t - wide / 2, out)].map((q) => o.p(...q)), low, high)
}
/** An arch that flies from a buttress up to the wall it holds. from, to: where its upper side begins and ends. */
export function flyer(o: Site, from: Corner, to: Corner, { deep, thick, c, trim }: { /** How much of it there is over the arch, where it is thinnest. */ deep: number; thick: number; c: T.Color; trim: T.Color }) {
  const l = hypot(to[0] - from[0], to[2] - from[2])
  const [nu, nw] = [(-(to[2] - from[2]) / l) * thick * 0.5, ((to[0] - from[0]) / l) * thick * 0.5]
  const n = o.fine ? 5 : 2
  const at = (g: number, y: number, e: number): Corner => [from[0] + (to[0] - from[0]) * g + nu * e, y, from[2] + (to[2] - from[2]) * g + nw * e]
  const top = (g: number) => from[1] + (to[1] - from[1]) * g
  // a quarter of a circle, that comes out of the buttress and leans on the wall
  const under = (g: number) => top(g) - deep - (1 - sin(g * PI * 0.5)) * l * 0.42
  for (let i = 0; i < n; i++) {
    const [g, k] = [i / n, (i + 1) / n]
    for (const e of [-1, 1]) {
      const face = (y0: (g: number) => number, y1: (g: number) => number, from = g, to = k) => { const q: [Corner, Corner, Corner, Corner] = [at(from, y0(from), e), at(to, y0(to), e), at(to, y1(to), e), at(from, y1(from), e)]; o.quad(...((e > 0 ? q : q.toReversed()) as typeof q), c); return q }
      if (!o.fine) { face(under, top); continue }
      // one sees through between the arch and what runs along the top of it
      const [low, high] = [(g: number) => Math.min(top(g), under(g) + deep * 0.75), (g: number) => max(under(g), top(g) - deep * 0.6)]
      const [q, r] = [face(under, low), face(high, top)]
      for (const [a, b] of [[q[0], q[1]], [q[3], q[2]], [r[0], r[1]]]) o.k.s.line(o.c(...a), o.c(...b))
      face(low, high, g, g + (k - g) * 0.16)
    }
    o.quad(at(g, under(g), -1), at(k, under(k), -1), at(k, under(k), 1), at(g, under(g), 1), c)
  }
  o.quad(at(0, top(0), 1.3), at(1, top(1), 1.3), at(1, top(1), -1.3), at(0, top(0), -1.3), trim)
}
/** Thin ribs up a wall, each two of them joined by a point: what makes a plain wall look tall. skip: from where to where there is something else, and up to which height. */
export function ribs(o: Site, f: Face, t0: number, t1: number, low: number, high: number, each: number, c: T.Color, skip: [from: number, to: number, low: number, high: number][] = []) {
  if (!o.fine) return
  const n = max(1, round((t1 - t0) / each))
  const w = (t1 - t0) / n
  const free = (t: number): [number, number][] => { const s = skip.find(([a, b]) => t > a && t < b); return s ? ([[low, s[2]], [s[3], high]] as [number, number][]).filter(([a, b]) => b - a > w) : [[low, high]] }
  for (let i = 0; i <= n; i++) for (const [y0, y1] of free(t0 + i * w)) board(o, f, t0 + i * w - 0.3, t0 + i * w + 0.3, y0, y1, c, { d: 0.45, sides: false, inked: true })
  for (let i = 0; i < n; i++) {
    const [a, b] = [t0 + i * w + 0.3, t0 + (i + 1) * w - 0.3]
    for (const [, y] of free((a + b) / 2)) {
      const [m, h] = [(a + b) / 2, w * 0.9]
      for (const [p, q, r] of [[a, m, a], [b, b, m]]) o.k.s.triangles([[r === m ? m : a, y], [p === b ? b : a, y - h], [q, y]].map(([t, v]) => o.c(...f.at(t, v, 0.4))), c)
      o.k.s.line(o.c(...f.at(a, y - h, 0.42)), o.c(...f.at(m, y, 0.42)), o.c(...f.at(b, y - h, 0.42)))
    }
  }
}
/** What runs along the edge of a roof: small gables of stone that one can see through. line: outside is on its left for whoever goes along it. solid: a wall nobody gets over. gaps: from where to where there is none, in feet along the line. */
export function crest(o: Site, line: Point[], low: number, high: number, { each = 5.2, c, solid = true, gaps = [] }: { each?: number; c: T.Color; solid?: boolean; gaps?: [number, number][] }) {
  let gone = 0
  for (let i = 0; i + 1 < line.length; i++) {
    const f = facing(line[i], line[i + 1])
    const spans = gaps.reduce((all, [a, b]) => all.flatMap(([p, q]): [number, number][] => ([[p, min(q, a - gone)], [max(p, b - gone), q]] as [number, number][]).filter(([x, y]) => y - x > 0.3)), [[0, f.long]] as [number, number][])
    gone += f.long
    const h = high - low
    for (const [p, q] of spans) {
      if (solid) o.k.solid([f.p(p, -0.5), f.p(q, -0.5), f.p(q, 0.5), f.p(p, 0.5)].map((v) => o.p(...v)), low, high + 1)
      if (!o.fine) { board(o, f, p, q, low, low + h * 0.7, c); continue }
      board(o, f, p, q, low, low + h * 0.2, c, { d: 0.35, from: -0.35 })
      const m = max(1, round((q - p) / each))
      const w = (q - p) / m
      for (let j = 0; j < m; j++) {
        const [a, b, t] = [p + j * w, p + (j + 1) * w, p + (j + 0.5) * w]
        const [y0, y1, s] = [low + h * 0.2, high, w * 0.11]
        o.quad(f.at(a, y0), f.at(a + s, y0), f.at(a + s, low + h * 0.62), f.at(a, low + h * 0.62), c)
        o.quad(f.at(a, low + h * 0.5), f.at(a + s * 1.5, low + h * 0.5), f.at(t, y1 - h * 0.12), f.at(t, y1), c)
        o.quad(f.at(b - s * 1.5, low + h * 0.5), f.at(b, low + h * 0.5), f.at(t, y1), f.at(t, y1 - h * 0.12), c)
        o.quad(f.at(a, low + h * 0.44), f.at(b, low + h * 0.44), f.at(b, low + h * 0.52), f.at(a, low + h * 0.52), c)
        o.k.s.triangles([f.at(t - s * 0.8, y1 - 0.1), f.at(t + s * 0.8, y1 - 0.1), f.at(t, y1 + h * 0.3)].map((v) => o.c(...v)), c)
        o.k.s.line(...[f.at(a, low + h * 0.5, 0.05), f.at(t, y1, 0.05), f.at(b, low + h * 0.5, 0.05)].map((v) => o.c(...v)))
      }
    }
  }
}
