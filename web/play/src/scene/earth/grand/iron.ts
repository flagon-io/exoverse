/**
 * Arcades of iron and glass, wherever they stand: a round vault over a street, a dome where two of them cross, a wall of shops and floors
 * along the inside, and letters for the signs. As in kit.ts every part gets its sizes from whoever puts it up, and knows nothing of any place.
 */
import type * as T from 'three'
import type { Point } from '@/rules/home/plan'
import type { Site } from '@/scene/earth/roman/parts'
import type { Corner } from '@/engine/paint/solid'
import { board, type Face, facing, lancet, pierced } from './gothic'
import { hoop, type Outline, turnedOn } from './kit'

const { cos, sin, PI, hypot, max, round } = Math

// ---------- glass ----------
/** A ribbon of iron along some spots, seen from below and from the side. across: which way it is wide. */
function rib(o: Site, line: Corner[], wide: number, deep: number, across: Point, mid: (y: number) => Corner, c: T.Color) {
  const [du, dw] = [(across[0] * wide) / 2, (across[1] * wide) / 2]
  for (let i = 0; i + 1 < line.length; i++) {
    const [p, q] = [line[i], line[i + 1]]
    const s = (v: Corner, e: number): Corner => [v[0] + du * e, v[1], v[2] + dw * e]
    // its deeper side goes inwards, to the middle of the arch
    const inn = (v: Corner): Corner => { const m = mid(v[1]); const [a, b, e] = [m[0] - v[0], m[1] - v[1], m[2] - v[2]]; const l = Math.sqrt(a * a + b * b + e * e) || 1; return [v[0] + (a / l) * deep, v[1] + (b / l) * deep, v[2] + (e / l) * deep] }
    o.quad(s(p, -1), s(q, -1), s(q, 1), s(p, 1), c)
    if (o.fine) o.quad(p, q, inn(q), inn(p), c)
  }
}
/** A round vault of glass over a street from a to b: hoops of iron, bars along them, and glass only in its lowest rows, as one looks through the rest. */
export function glassVault(o: Site, a: Point, b: Point, half: number, spring: number, { rise = half, each = 6.4, bars = 8, iron, glass, foot = iron }: { rise?: number; /** From one hoop to the next. */ each?: number; /** How many fields there are from one side to the other. */ bars?: number; iron: T.Color; glass: T.Color; /** What its lowest course is made of. */ foot?: T.Color }) {
  const long = hypot(b[0] - a[0], b[1] - a[1])
  const [eu, ew] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
  const at = (g: number, t: number, k = 1): Corner => { const s = -cos(g * PI) * half * k; return [a[0] + eu * t - ew * s, spring + sin(g * PI) * rise * k, a[1] + ew * t + eu * s] }
  const m = o.fine ? bars : 6
  const n = max(1, round(long / (o.fine ? each : each * 5)))
  for (let i = 0; i <= n; i++) { const t = (long * i) / n; const main = i % 3 === 0; rib(o, Array.from({ length: m + 1 }, (_, j) => at(j / m, t)), main ? 0.7 : 0.3, main ? 1.5 : 0.7, [eu, ew], () => [a[0] + eu * t, spring, a[1] + ew * t], iron) }
  for (let j = 1; j < m; j++) { const g = j / m; for (const [p, q] of [[at(g, 0), at(g, long)]]) { const d = 0.014; o.quad(p, q, at(g + d, long), at(g + d, 0), iron); if (o.fine && j * 2 === m) o.bar([p[0], p[1] + 1, p[2]], [q[0], q[1] + 1, q[2]], 1, iron) } }
  // glass: two rows on both sides, and all of it from far away
  for (let j = 0; j < m; j++) if (!o.fine || j < 1 || j >= m - 1) o.quad(at(j / m, 0), at(j / m, long), at((j + 1) / m, long), at((j + 1) / m, 0), glass)
  for (const g of [0, 1]) { const s = g ? 1 : -1; o.quad(at(g, 0), at(g, long), [at(g, long)[0], spring - 1.6, at(g, long)[2]], [at(g, 0)[0], spring - 1.6, at(g, 0)[2]], foot); if (o.fine) o.k.s.line(o.c(...at(g, 0, 1 - 0.002 * s)), o.c(...at(g, long, 1 - 0.002 * s))) }
}
/** A dome of glass on a ring: ribs, hoops, glass in its lowest rows, and a small lantern. */
export function glassDome(o: Site, u: number, w: number, line: Outline, { ribs, iron, glass, from = 0 }: { ribs: number; iron: T.Color; glass: T.Color; from?: number }) {
  const use = o.fine ? line : line.filter((_, i) => i % 2 === 0 || i === line.length - 1)
  const n = o.fine ? ribs : ribs / 2
  for (let i = 0; i < n; i++) { const a = from + (i / n) * PI * 2; const q = use.map(([r, y]): Corner => [u + cos(a) * r, y, w + sin(a) * r]); rib(o, q, i % 2 && o.fine ? 0.5 : 1, i % 2 ? 1 : 2.2, [-sin(a), cos(a)], () => [u, line[0][1], w], iron) }
  use.forEach(([r, y], j) => {
    if (o.fine || !j) hoop(o, u, w, r - 0.7, r + 0.2, y - 0.3, y + 0.3, n, iron)
    if (j + 1 < use.length && (!o.fine || j < 2)) turnedOn(o, u, w, [use[j], use[j + 1]], n, glass, { from, to: from + PI * 2 })
  })
  const [r, y] = line.at(-1)!
  turnedOn(o, u, w, [[r, y], [r, y + r * 0.9], [r * 1.15, y + r], [0, y + r * 1.9]], o.fine ? 12 : 6, (j) => (j ? iron : glass), { inked: o.fine ? [0, 1] : [], ribs: o.fine })
}

// ---------- a wall of shops ----------
/** How a wall along an arcade is divided: the shops, two floors, a cornice, and a low storey under the glass. */
export type Storeys = { shop: number; first: number; second: number; cornice: number; top: number }
export type Coats = { wall: T.Color; stone: T.Color; trim: T.Color; gold: T.Color; pane: T.Color; iron: T.Color; sign: T.Color; wood: T.Color; glow: T.Color; shade: T.Color }
/** One side of it, in bays between pilasters. names: what is written over each of them, if anything is. open: whether one can walk in there. */
export function shopWall(o: Site, a: Point, b: Point, bays: number, y: Storeys, c: Coats, { names = () => '', open = () => false }: { names?: (bay: number) => string; open?: (bay: number) => boolean } = {}) {
  const f = facing(a, b)
  const w = f.long / bays
  const [low, base] = [0, 2.4]
  if (!o.fine) {
    board(o, f, 0, f.long, low, y.top, c.wall)
    for (let i = 0; i < bays; i++) { const t = (i + 0.5) * w; for (const [y0, y1, h] of [[0.5, y.shop - 6, 0.3], [y.shop + 4, y.first - 5, 0.17], [y.first + 3, y.second - 4, 0.17]]) board(o, f, t - w * h, t + w * h, y0, y1, c.pane, { d: 0.2, sides: false }) }
    return board(o, f, 0, f.long, y.second, y.cornice, c.stone, { d: 2, ends: false })
  }
  const half = w / 2 - 2.5
  const spring = y.shop - 4.2 - half
  for (let i = 0; i < bays; i++) {
    const [t0, t1, t] = [i * w, (i + 1) * w, (i + 0.5) * w]
    const into = open(i)
    // the way in, or the window of the shop
    pierced(o, f.p(t0), f.p(t1), 2.2, low, y.shop, { half, foot: low, spring, rise: half }, { front: c.wall, jamb: c.trim }, { n: 8 })
    const line = lancet(t, half, spring, half, 8)
    const [d, bar] = [-1.6, spring - 1.6]
    for (let j = 0; j < 8; j++) o.quad(f.at(line[j][0], spring, d), f.at(line[j + 1][0], spring, d), f.at(...line[j + 1], d), f.at(...line[j], d), c.glow)
    for (const s of [-0.5, 0, 0.5]) o.k.s.line(o.c(...f.at(t + s * half, spring, d + 0.05)), o.c(...f.at(t + s * half * 0.9, spring + half * (s ? 0.84 : 1), d + 0.05)))
    const say = names(i)
    board(o, f, t - half, t + half, bar, spring + 0.6, c.sign, { d: d + 0.7, from: d, inked: true })
    if (say) letters(o, f, say, t, bar + 0.45, 1.3, half * 1.8, d + 0.78, c.glow)
    if (!into) {
      const door = half * 0.36
      for (const [p, q, col] of [[-half, -door, c.glow], [-door, door, c.pane], [door, half, c.glow]] as const) board(o, f, t + p, t + q, low, bar, col, { d, sides: false, inked: true })
      for (const s of [-1, 1]) { board(o, f, t + s * (door + half) * 0.5 - (half - door) * 0.5, t + s * (door + half) * 0.5 + (half - door) * 0.5, low, 1.9, c.wood, { d: d + 0.4, from: d, inked: true }); for (const k of [-0.24, 0.1, 0.34]) board(o, f, t + s * (door + half) * 0.5 + k * half * 0.5, t + s * (door + half) * 0.5 + (k + 0.13) * half * 0.5, 1.9, 3.4 + (((i * 7 + k * 100 + s * 3) % 5) + 5) % 5 * 0.55, k > 0.3 ? c.sign : k > 0 ? c.trim : c.wood, { d: d + 0.12, sides: false, inked: true }) }
      o.k.solid([f.p(t0), f.p(t1), f.p(t1, d - 0.6), f.p(t0, d - 0.6)].map((v) => o.p(...v)), low, y.shop)
    }
    // the first floor: a tall window with a balcony. The second: a smaller one, with a gable over every other
    const [p0, p1] = [y.shop + 3.2, y.first - 3.6]
    const h = w * 0.15
    board(o, f, t0, t1, y.shop, y.top, c.wall)
    board(o, f, t - h * 1.5, t + h * 1.5, p0, p1, c.stone, { d: 0.35, inked: true })
    const head = lancet(t, h, p1 - h * 1.9, h, 6)
    for (let j = 0; j < 6; j++) o.quad(f.at(head[j][0], p0 + 0.4, 0.42), f.at(head[j + 1][0], p0 + 0.4, 0.42), f.at(...head[j + 1], 0.42), f.at(...head[j], 0.42), c.pane)
    o.k.s.line(...([[t - h, p0 + 0.4], ...head, [t + h, p0 + 0.4]] as [number, number][]).map(([p, q]) => o.c(...f.at(p, q, 0.46)))); o.k.s.line(o.c(...f.at(t, p0 + 0.4, 0.46)), o.c(...f.at(t, p1 - h * 0.9, 0.46)))
    board(o, f, t - w * 0.3, t + w * 0.3, y.shop + 2, y.shop + 2.7, c.stone, { d: 2.8, inked: true })
    const rail = y.shop + 5.6
    for (const [p, q] of [[f.at(t - w * 0.29, rail, 2.6), f.at(t + w * 0.29, rail, 2.6)], [f.at(t - w * 0.29, rail, 2.6), f.at(t - w * 0.29, rail, 0)], [f.at(t + w * 0.29, rail, 2.6), f.at(t + w * 0.29, rail, 0)]]) { o.quad(p, q, [q[0], rail - 0.3, q[2]], [p[0], rail - 0.3, p[2]], c.iron); const n = 6; for (let j = 0; j <= n; j++) o.k.s.line(o.c(p[0] + ((q[0] - p[0]) * j) / n, rail, p[2] + ((q[2] - p[2]) * j) / n), o.c(p[0] + ((q[0] - p[0]) * j) / n, y.shop + 2.7, p[2] + ((q[2] - p[2]) * j) / n)) }
    const [s0, s1] = [y.first + 3, y.second - 3.4]
    board(o, f, t - h * 1.4, t + h * 1.4, s0 - 0.6, s1 + 0.6, c.stone, { d: 0.35, inked: true })
    board(o, f, t - h * 0.95, t + h * 0.95, s0, s1, c.pane, { d: 0.45, sides: false, inked: true })
    if (i % 2) o.k.s.triangles([f.at(t - h * 1.7, s1 + 0.6, 0.9), f.at(t + h * 1.7, s1 + 0.6, 0.9), f.at(t, s1 + 2.3, 0.9)].map((v) => o.c(...v)), c.stone); else board(o, f, t - h * 1.7, t + h * 1.7, s1 + 0.6, s1 + 1.3, c.stone, { d: 0.9 })
    board(o, f, t - h, t + h, y.cornice + (y.top - y.cornice) * 0.3, y.cornice + (y.top - y.cornice) * 0.72, c.pane, { d: 0.2, sides: false, inked: true })
    // brackets under the cornice
    for (const s of [0.12, 0.37, 0.63, 0.88]) board(o, f, t0 + s * w - 0.45, t0 + s * w + 0.45, y.second + (y.cornice - y.second) * 0.3, y.second + (y.cornice - y.second) * 0.66, c.trim, { d: 1.7 })
  }
  // the pilasters, one on each floor over the other, with gold on their heads
  for (let i = 0; i <= bays; i++) {
    const t = Math.min(f.long - 1.5, Math.max(1.5, i * w))
    for (const [y0, y1, h, d] of [[low, y.shop - 2.6, 1.5, 0.9], [y.shop + 2, y.first - 2, 1.25, 0.8], [y.first + 1.6, y.second - 1.6, 1.1, 0.7]]) {
      board(o, f, t - h * 1.15, t + h * 1.15, y0, y0 + base * 0.7, c.stone, { d: d + 0.3 })
      board(o, f, t - h, t + h, y0 + base * 0.7, y1 - 1.8, c.stone, { d, inked: true })
      board(o, f, t - h * 1.25, t + h * 1.25, y1 - 1.8, y1, c.gold, { d: d + 0.3, inked: true })
      board(o, f, t - h * 0.5, t + h * 0.5, y0 + base, y1 - 2.6, c.shade, { d: d + 0.05, sides: false })
    }
    o.k.solid([f.p(t - 1.6), f.p(t + 1.6), f.p(t + 1.6, 1), f.p(t - 1.6, 1)].map((v) => o.p(...v)), low, y.shop)
  }
  for (const [y0, y1, d, col] of [[y.shop - 2.6, y.shop, 1.1, c.stone], [y.shop, y.shop + 2, 0.7, c.trim], [y.first - 2, y.first, 1.2, c.stone], [y.first, y.first + 1.6, 0.7, c.trim], [y.second - 1.6, y.second, 1, c.stone], [y.second + (y.cornice - y.second) * 0.66, y.cornice, 2.9, c.stone], [y.top - 1.4, y.top, 1, c.stone]] as const) {
    board(o, f, 0, f.long, y0, y1, col, { d })
    o.k.s.line(o.c(...f.at(0, y1, d)), o.c(...f.at(f.long, y1, d))); o.k.s.line(o.c(...f.at(0, y0, d)), o.c(...f.at(f.long, y0, d)))
  }
}

// ---------- letters ----------
/** Capitals in straight strokes, on a field of four by six. */
const STROKES: Record<string, string> = {
  A: '00 26 40|12 32', B: '00 06 36 45 44 33 03|33 42 41 30 00', C: '41 30 10 01 05 16 36 45', D: '00 06 26 44 42 20 00', E: '40 00 06 46|03 33', F: '00 06 46|03 33', G: '45 36 16 05 01 10 30 41 43 23', H: '00 06|40 46|03 43', I: '20 26', J: '01 10 20 31 36', K: '00 06|46 02|13 40', L: '06 00 40', M: '00 06 23 46 40', N: '00 06 40 46', O: '10 01 05 16 36 45 41 30 10', P: '00 06 36 45 44 33 03', Q: '10 01 05 16 36 45 41 30 10|22 40', R: '00 06 36 45 44 33 03|23 40', S: '01 10 30 41 42 33 13 04 05 16 36 45', T: '20 26|06 46', U: '06 01 10 30 41 46', V: '06 20 46', W: '06 10 23 30 46', X: '00 46|06 40', Y: '06 23 46|23 20', Z: '06 46 00 40', '&': '40 04 05 16 26 35 01 10 20 42', "'": '26 14', '.': '20 21',
}
/** Writes something on a wall around t, as high as said, or smaller if there is less room than that. */
export function letters(o: Site, f: Face, text: string, t: number, y: number, high: number, room: number, d: number, c: T.Color) {
  const all = [...text]
  const span = all.reduce((s, ch) => s + (ch === ' ' ? 3 : ch === 'I' || ch === "'" ? 3.4 : 5.6), -1.6)
  const k = Math.min(high / 6, room / span)
  let x = t - (span * k) / 2
  const y0 = y + (high - k * 6) / 2
  const thick = k * 0.42
  for (const ch of all) {
    if (ch === ' ') { x += 3 * k; continue }
    const slim = ch === 'I' || ch === "'"
    for (const run of (STROKES[ch] ?? '').split('|')) {
      const q = run.split(' ').map((s): Point => [x + (Number(s[0]) - (slim ? 1 : 0)) * k, y0 + Number(s[1]) * k])
      for (let i = 0; i + 1 < q.length; i++) {
        const [[p0, y1], [p1, y2]] = [q[i], q[i + 1]]
        const l = hypot(p1 - p0, y2 - y1) || 1
        const [e, g] = [((p1 - p0) / l) * thick, ((y2 - y1) / l) * thick]
        o.quad(f.at(p0 - e + g, y1 - g - e, d), f.at(p1 + e + g, y2 + g - e, d), f.at(p1 + e - g, y2 + g + e, d), f.at(p0 - e - g, y1 - g + e, d), c)
      }
    }
    x += (slim ? 3.4 : 5.6) * k
  }
}
