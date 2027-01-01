/** Draws a real building from its file (rules/earth/modeled.ts): flat colors and ink, and one rule for each wall instead of a picture. */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { middle } from '@/rules/earth/tile'
import { type Front, type Mass, type Modeled, outlineOf, sideOf, type Side, type Thing } from '@/rules/earth/modeled'
import { dice } from '@/rules/base/rough'
import { made } from '@/engine/paint/finishes'
import { write } from '@/engine/paint/letters'
import { type Corner, mix, neon, latePaint, roomPaint, type Solid } from '@/engine/paint/solid'

/** How far under the ground a wall goes on, where the land falls away. */
const DEEP = 40
const WAYS: Record<Side, Point> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }
/** What a wall is drawn on: along it, up, and out of it. */
type On = (u: number, y: number, off: number) => Corner

const paintOf = (f: Front) => (f.of ? made(f.of, f.wall, { size: f.of === 'plates' || f.of === 'concrete' ? 3 : 2 }) : new T.Color(f.wall))
const quad = (s: Solid, on: On, u0: number, u1: number, y0: number, y1: number, off: number, color: T.Color) => {
  const q = [on(u0, y0, off), on(u1, y0, off), on(u1, y1, off), on(u0, y1, off)]
  s.triangles([q[0], q[1], q[2], q[0], q[2], q[3]], color)
}
/** Something that sticks out of a wall. The sides nobody sees are left out. */
function ledge(s: Solid, on: On, u0: number, u1: number, y0: number, y1: number, out: number, color: T.Color, upright: boolean) {
  quad(s, on, u0, u1, y0, y1, out, color)
  if (upright) for (const u of [u0, u1]) {
    const q = [on(u, y0, 0), on(u, y0, out), on(u, y1, out), on(u, y1, 0)]
    s.triangles(u === u0 ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]], color)
  }
  const cap = (y: number, up: boolean) => {
    const q = [on(u0, y, 0), on(u0, y, out), on(u1, y, out), on(u1, y, 0)]
    s.triangles(up ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]], color)
  }
  cap(y1, true)
  if (y0 > 1) cap(y0, false)
}

function wall(s: Solid, on: On, long: number, low: number, high: number, f: Front, roll: () => number) {
  const { below = 0, above = 0, beside = 0, bay = 10, floor = 13, pane: [wide, tall] = [0.5, 0.6] } = f
  const foot = Math.max(low, 0)
  const [y0, y1, room] = [foot + below, high - above, long - beside * 2]
  const [bays, floors] = [Math.max(1, Math.round(room / bay)), Math.max(1, Math.round((y1 - y0) / floor))]
  const [apart, step] = [room / bays, (y1 - y0) / floors]
  if (f.glass && room > 2 && y1 - y0 > 3) {
    const glass = new T.Color(f.glass)
    // some of them have a light on after dark, and none is quite like the next
    const [dim, lit] = [[glass, mix(glass, new T.Color('#1d2b3c'), 0.1), mix(glass, new T.Color('#eaf4f7'), 0.08)], [latePaint(mix(glass, new T.Color('#ffe2a0'), 0.1)), latePaint(mix(glass, new T.Color('#fff1cf'), 0.2))]]
    const any = () => { const k = roll(); return k < 0.3 ? lit[+(k < 0.12)] : dim[Math.floor(roll() * 3)] }
    const off = 0.35
    const [cols, rows] = [wide >= 1 ? Math.max(1, Math.round(room / 40)) : bays, tall >= 1 ? Math.max(1, Math.round((y1 - y0) / 52)) : floors]
    const [w, h] = [room / cols, (y1 - y0) / rows]
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const [m, half, base] = [beside + (i + 0.5) * w, (w * Math.min(1, wide)) / 2, y0 + j * h]
      const [from, to] = tall >= 1 ? [base, base + h] : [base + h * (1 - tall) * 0.45, base + h * (1 - tall) * 0.45 + h * tall]
      const color = any()
      if (!f.arch) { quad(s, on, m - half, m + half, from, to, off, color); continue }
      const spring = Math.max(from, to - half)
      quad(s, on, m - half, m + half, from, spring, off, color)
      const ring = Array.from({ length: 9 }, (_, k) => on(m + Math.cos((k / 8) * Math.PI) * half, spring + Math.sin((k / 8) * Math.PI) * (to - spring), off))
      for (let k = 0; k < 8; k++) s.triangles([on(m, spring, off), ring[k], ring[k + 1]], color)
    }
  }
  if (f.band) {
    const color = new T.Color(f.band.color)
    for (let j = 0; j <= floors; j += f.band.every ?? 1) { const y = Math.min(high - f.band.high, Math.max(foot, y0 + j * step - f.band.high / 2)); ledge(s, on, 0, long, y, y + f.band.high, f.band.out, color, false) }
  }
  if (f.rib) {
    const color = new T.Color(f.rib.color)
    for (let i = 0; i <= bays; i += f.rib.every ?? 1) { const u = Math.min(long - f.rib.wide / 2, Math.max(f.rib.wide / 2, beside + i * apart)); ledge(s, on, u - f.rib.wide / 2, u + f.rib.wide / 2, low, high, f.rib.out, color, true) }
  }
}
/** A cornice or a plinth goes around the corners, so it is a ring and no strip on each wall. */
function ring(s: Solid, q: Point[], put: (p: Point, y: number) => Corner, y0: number, y1: number, out: number, color: T.Color) {
  const wide = q.map((p, i): Point => {
    const [a, b] = [q.at(i - 1)!, q[(i + 1) % q.length]]
    const n = [[a, p], [p, b]].map(([c, d]) => { const l = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1; return [(d[1] - c[1]) / l, (c[0] - d[0]) / l] })
    const [x, z] = [n[0][0] + n[1][0], n[0][1] + n[1][1]]
    const k = (2 * out) / Math.max(0.7, x * x + z * z)
    return [p[0] + x * k, p[1] + z * k]
  })
  wide.forEach((a, i) => {
    const j = (i + 1) % q.length
    const b = wide[j]
    const [c, d, e, f] = [put(a, y0), put(b, y0), put(b, y1), put(a, y1)]
    s.triangles([c, d, e, c, e, f], color)
    const [g, h, k, l] = [put(q[i], y1), put(q[j], y1), put(q[i], y0), put(q[j], y0)]
    s.triangles([f, e, h, f, h, g, c, l, d, c, k, l], color)
    s.line(f, e); s.line(c, d)
    if (q.length < 13) s.line(c, f)
  })
}

function mass(s: Solid, b: Modeled, m: Mass, whole: Point[], put: (p: Point, y: number) => Corner, roll: () => number) {
  const q = outlineOf(m, whole)
  const from = m.from ?? 0
  const low = from > 0 ? from : -DEEP
  const top = m.top
  const [xs, zs] = [q.map((p) => p[0]), q.map((p) => p[1])]
  const box = { w: Math.min(...xs), e: Math.max(...xs), n: Math.min(...zs), s: Math.max(...zs) }
  const to = top?.to ?? 'e'
  /** How far a spot is from the low side to the high one. */
  const way = top?.way === undefined ? null : (top.way * Math.PI) / 180
  const along = ([x, z]: Point) => x * Math.sin(way!) - z * Math.cos(way!)
  const ends = way === null ? [0, 1] : [Math.min(...q.map(along)), Math.max(...q.map(along))]
  const up = ([x, z]: Point) => (way !== null ? (along([x, z]) - ends[0]) / (ends[1] - ends[0]) : to === 'e' ? (x - box.w) / (box.e - box.w) : to === 'w' ? (box.e - x) / (box.e - box.w) : to === 's' ? (z - box.n) / (box.s - box.n) : (box.s - z) / (box.s - box.n))
  const eave = (p: Point) => m.to + (top?.kind === 'slope' ? up(p) * top.rise : top?.kind === 'saddle' ? (up(p) * 2 - 1) ** 2 * top.rise : 0)
  let color = new T.Color('#8d9196')
  const caps = new Map<string, Front>()
  q.forEach((a, i) => {
    const c = q[(i + 1) % q.length]
    const long = Math.hypot(c[0] - a[0], c[1] - a[1])
    if (long < 0.3) return
    const side = sideOf(a, c)
    const name = typeof m.front === 'string' ? m.front : m.front[side] ?? m.front.all
    const f = b.fronts[name]
    if (!f) return
    caps.set(name, f)
    const paint = paintOf(f)
    if (!i) color = new T.Color(f.wall)
    const [nx, nz] = [(c[1] - a[1]) / long, (a[0] - c[0]) / long]
    const on: On = (u, y, off) => put([a[0] + ((c[0] - a[0]) * u) / long + nx * off, a[1] + ((c[1] - a[1]) * u) / long + nz * off], y)
    const [h0, h1] = [eave(a), eave(c)]
    const corners = [put(a, low), put(c, low), put(c, h1), put(a, h0)]
    s.triangles([corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]], paint)
    s.line(corners[3], corners[2])
    if (q.length < 17) s.line(put(a, Math.max(from, 0)), corners[3])
    if (from > 0) s.line(corners[0], corners[1])
    wall(s, on, long, low, Math.min(h0, h1), f, roll)
    // above that a slanted top has glass as well, or it would look like a lid
    if (Math.abs(h0 - h1) > 4 && f.glass) { const g = roomPaint(mix(new T.Color(f.glass), new T.Color(f.wall), 0.15)); const l = Math.min(h0, h1); s.triangles(h0 > h1 ? [on(0, l, 0.3), on(long, l, 0.3), on(0, h0, 0.3)] : [on(0, l, 0.3), on(long, l, 0.3), on(long, h1, 0.3)], g) }
  })
  const cover = new T.Color(m.cover ?? top?.color ?? '#a9a7a2')
  if (from > 0) s.flat(q.map((p) => { const [x, , z] = put(p, 0); return [x, z] as Point }), () => from, color, true)
  // one wall may end in a cornice and the next not, but a ring is a ring
  for (const f of caps.values()) {
    if (f.cap) ring(s, q, put, m.to - f.cap.high, m.to, f.cap.out, new T.Color(f.cap.color))
    if (f.base) ring(s, q, put, Math.max(0, from), Math.max(0, from) + f.base.high, f.base.out, new T.Color(f.base.color))
    if (f.cap || f.base) break
  }
  const lid = (y: (p: Point) => number, c: T.Color) => { for (const t of T.ShapeUtils.triangulateShape(q.map(([x, z]) => new T.Vector2(x, z)), [])) { const [i, j, k] = t; const back = (q[j][0] - q[i][0]) * (q[k][1] - q[i][1]) - (q[j][1] - q[i][1]) * (q[k][0] - q[i][0]) > 0; s.triangles((back ? [i, k, j] : [i, j, k]).map((n) => put(q[n], y(q[n]))), c) } }
  if (!top || top.kind === 'slope') return lid(eave, cover)
  if (top.kind === 'saddle') {
    // in strips across the way it bends, one from each corner to the next
    const at = [...new Set(q.map((p) => +up(p).toFixed(4)))].sort((a, b) => a - b)
    const across = (k: number): [Point, Point] => {
      const hits = q.flatMap((a, i): Point[] => { const c = q[(i + 1) % q.length]; const [g, h] = [up(a), up(c)]; if (Math.abs(g - k) < 1e-4) return [a]; return (g - k) * (h - k) < 0 && Math.abs(h - k) >= 1e-4 ? [[a[0] + ((c[0] - a[0]) * (k - g)) / (h - g), a[1] + ((c[1] - a[1]) * (k - g)) / (h - g)]] : [] })
      const side = ([x, z]: Point) => (way === null ? (to === 'e' || to === 'w' ? z : x) : x * Math.cos(way) + z * Math.sin(way))
      hits.sort((a, b) => side(a) - side(b))
      return [hits[0], hits.at(-1)!]
    }
    const lines = at.map(across)
    lines.slice(1).forEach(([c, d], i) => {
      const [a, b] = lines[i]
      const four = [a, b, d, c]
      const turned = four.reduce((sum, [x, z], j) => { const [u, v] = four[(j + 1) % 4]; return sum + x * v - u * z }, 0) > 0
      const p = (turned ? [a, c, d, b] : four).map((o) => put(o, eave(o)))
      s.triangles([p[0], p[1], p[2], p[0], p[2], p[3]], cover)
    })
    return
  }
  const mid = middle(q)
  const tip = m.to + top.rise
  if (top.kind === 'dome') {
    const rings = [0, 0.22, 0.44, 0.64, 0.82, 0.94, 1]
    const at = (p: Point, k: number) => { const much = Math.sqrt(Math.max(0, 1 - k * k)); return put([mid[0] + (p[0] - mid[0]) * much, mid[1] + (p[1] - mid[1]) * much], m.to + top.rise * k) }
    rings.slice(1).forEach((k, r) => q.forEach((p, i) => { const n = q[(i + 1) % q.length]; const [c, d, e, f] = [at(p, rings[r]), at(n, rings[r]), at(n, k), at(p, k)]; s.triangles(k === 1 ? [c, d, e] : [c, d, e, c, e, f], cover); if (q.length < 13) s.line(c, f) }))
    return
  }
  // a ridge that way, over the box around it
  const flat = to === 'e' || to === 'w'
  const half = flat ? (box.s - box.n) / 2 : (box.e - box.w) / 2
  const run = flat ? box.e - box.w : box.s - box.n
  const back = top.kind === 'hip' ? Math.min(half, run / 2) : 0
  const [a, c]: Point[] = flat ? [[box.w + back, mid[1]], [box.e - back, mid[1]]] : [[mid[0], box.n + back], [mid[0], box.s - back]]
  q.forEach((p, i) => {
    const n = q[(i + 1) % q.length]
    const near = (o: Point) => (Math.hypot(o[0] - a[0], o[1] - a[1]) <= Math.hypot(o[0] - c[0], o[1] - c[1]) ? a : c)
    const [e, f] = [near(p), near(n)]
    const side = sideOf(p, n)
    const end = flat ? side === 'e' || side === 'w' : side === 'n' || side === 's'
    const face = end && !back ? color : cover
    s.triangles(e === f ? [put(p, m.to), put(n, m.to), put(e, tip)] : [put(p, m.to), put(n, m.to), put(f, tip), put(p, m.to), put(f, tip), put(e, tip)], face)
    s.line(put(p, m.to), put(e, tip))
    if (e !== f) s.line(put(e, tip), put(f, tip))
  })
}

type Screen = Extract<Thing, { kind: 'screen' }>
/** Where it goes: how long it is, how high at each foot of the way, and the spot there, so far out of the wall and so high up. */
function wayOf(t: Screen) {
  const steps = [0]
  t.path.slice(1).forEach((p, i) => steps.push(steps[i] + Math.hypot(p[0] - t.path[i][0], p[1] - t.path[i][1])))
  const long = steps.at(-1)!
  const spot = (d: number) => {
    let i = steps.findIndex((x) => x >= d)
    if (i < 0) i = steps.length - 1
    i = Math.max(1, i)
    const k = (d - steps[i - 1]) / (steps[i] - steps[i - 1])
    const [a, b] = [t.path[i - 1], t.path[i]]
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
  }
  const top = (d: number) => spot(d)[2]
  /** off: out of the wall, as in the walls above. */
  const at = (d: number, y: number, off: number): Point => {
    const [x, z] = spot(d)
    const [a, b] = [spot(Math.max(0, d - 6)), spot(Math.min(long, d + 6))]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const o = off - Math.max(0, y) * (t.lean ?? 0)
    return [x + ((b[1] - a[1]) / l) * o, z - ((b[0] - a[0]) / l) * o]
  }
  const bays = Math.max(1, Math.round(long / t.bay))
  return { long, top, at, bays, step: long / bays }
}

/** A curved wall of piers and beams. All of it is one box after another along the path, each without the sides that nobody sees. */
function screen(s: Solid, t: Screen, put: (p: Point, y: number) => Corner, roll: () => number) {
  const { long, top, at, bays, step } = wayOf(t)
  const on = (d: number, y: number, off: number) => put(at(d, y, off), y)
  const color = new T.Color(t.color)
  const under = mix(color, new T.Color('#2b2438'), 0.12)
  const four = (a: Corner, b: Corner, c: Corner, d: Corner, paint: T.Color) => s.triangles([a, b, c, a, c, d], paint)
  const half = t.pier / 2
  const sill = (d: number) => top(d) - t.rim
  const glass = t.glass ? new T.Color(t.glass) : null
  const panes = glass && [glass, mix(glass, new T.Color('#1d2b3c'), 0.12), mix(glass, new T.Color('#eaf4f7'), 0.08)]
  /** seen: the side of it with the ink, the one away from the other skin: ink on all four would run together from afar. */
  const skin = (out: number, back: number, seen: number) => {
    /** A piece from d0 to d1, with its lower and upper edge at each end. */
    const front = (d0: number, d1: number, low: [number, number], high: [number, number]) => {
      four(on(d0, low[0], out), on(d1, low[1], out), on(d1, high[1], out), on(d0, high[0], out), color)
      four(on(d1, low[1], back), on(d0, low[0], back), on(d0, high[0], back), on(d1, high[1], back), color)
    }
    for (let i = 0; i <= bays; i++) {
      const [d0, d1] = [Math.max(0, i * step - half), Math.min(long, i * step + half)]
      front(d0, d1, [-DEEP, -DEEP], [sill(d0), sill(d1)])
      four(on(d0, -DEEP, back), on(d0, -DEEP, out), on(d0, sill(d0), out), on(d0, sill(d0), back), under)
      four(on(d1, -DEEP, out), on(d1, -DEEP, back), on(d1, sill(d1), back), on(d1, sill(d1), out), under)
      if (i === bays) break
      const [a, b] = [d1, (i + 1) * step - half]
      const least = Math.min(sill(a), sill(b))
      for (let j = 0; ; j++) {
        const low = j ? j * t.floor + t.beam : -DEEP
        if (low > least - 1.5) break
        const next = (j + 1) * t.floor
        const last = next + t.beam > least - 1.5
        const high: [number, number] = last ? [sill(a), sill(b)] : [next, next]
        if (j) {
          front(a, b, [j * t.floor, j * t.floor], [low, low])
          four(on(a, low, out), on(b, low, out), on(b, low, back), on(a, low, back), color)
          four(on(a, j * t.floor, back), on(b, j * t.floor, back), on(b, j * t.floor, out), on(a, j * t.floor, out), under)
        }
        const mid = (out + back) / 2
        if (panes) four(on(a, low, mid), on(b, low, mid), on(b, high[1], mid), on(a, high[0], mid), roll() < 0.2 ? latePaint(mix(panes[0], new T.Color('#ffe2a0'), 0.15)) : panes[Math.floor(roll() * 3)])
        const y = Math.max(0, low)
        const c = [on(a, y, seen), on(b, y, seen), on(b, high[1], seen), on(a, high[0], seen)]
        s.line(c[1], c[2], c[3], c[0])
        if (j) s.line(c[0], c[1])
        if (last) break
      }
    }
    // the rim goes along all of it
    for (let i = 0; i < bays; i++) {
      const [a, b] = [i * step, (i + 1) * step]
      front(a, b, [sill(a), sill(b)], [top(a), top(b)])
      four(on(a, sill(a), back), on(b, sill(b), back), on(b, sill(b), out), on(a, sill(a), out), under)
      four(on(a, top(a), out), on(b, top(b), out), on(b, top(b), back), on(a, top(a), back), color)
      s.line(on(a, top(a), out), on(b, top(b), out))
      s.line(on(a, top(a), back), on(b, top(b), back))
    }
    for (const d of [0, long]) {
      const c = [on(d, sill(d), back), on(d, sill(d), out), on(d, top(d), out), on(d, top(d), back)]
      if (d) c.reverse()
      four(c[0], c[1], c[2], c[3], color)
      s.line(on(d, 0, out), on(d, top(d), out))
    }
  }
  skin(0, -t.thick, 0)
  if (!t.wide) return
  if (!glass) skin(t.thick - t.wide, -t.wide, -t.wide)
  const way = mix(color, new T.Color('#ffffff'), 0.12)
  for (let i = 0; i < bays; i++) {
    const [a, b] = [i * step, (i + 1) * step]
    const deck = Math.min(3, t.rim / 2)
    const [p, q] = [-t.thick, -t.wide + (glass ? 0 : t.thick)]
    four(on(a, top(a) - deck, p), on(b, top(b) - deck, p), on(b, top(b) - deck, q), on(a, top(a) - deck, q), way)
    four(on(a, top(a) - deck - 1, q), on(b, top(b) - deck - 1, q), on(b, top(b) - deck - 1, p), on(a, top(a) - deck - 1, p), under)
  }
}

type Sides = readonly [Point, Point]
/** From the feet of the file to where it stands, and the outline of the map in the feet of the file. */
function placed(b: Modeled, outline: Point[], [east, south]: Sides) {
  const m = middle(outline)
  const unit = ([x, z]: Point): Point => { const l = Math.hypot(x, z) || 1; return [x / l, z / l] }
  const [e, d] = [unit(east), unit(south)]
  const [cos, sin] = [Math.cos(((b.turn ?? 0) * Math.PI) / 180), Math.sin(((b.turn ?? 0) * Math.PI) / 180)]
  const spot = ([x, z]: Point): Point => { const [u, v] = [x * cos - z * sin, x * sin + z * cos]; return [m[0] + u * e[0] + v * d[0], m[1] + u * e[1] + v * d[1]] }
  const whole = outline.map(([x, z]): Point => { const [p, q] = [x - m[0], z - m[1]]; const [u, v] = [p * e[0] + q * e[1], p * d[0] + q * d[1]]; return [u * cos + v * sin, v * cos - u * sin] })
  return { spot, whole }
}

/** What of it is in one's way: its pieces, and of a wall that one sees through only the piers and what is above the first opening. */
export function solidsOf(b: Modeled, outline: Point[], sides: Sides): { outline: Point[]; low: number; high: number }[] {
  const { spot, whole } = placed(b, outline, sides)
  const all = b.masses.map((m) => ({ outline: outlineOf(m, whole).map(spot), low: m.from ?? 0, high: m.to }))
  for (const t of b.things ?? []) {
    if (t.kind !== 'screen') continue
    const { long, top, at, bays, step } = wayOf(t)
    const box = (d0: number, d1: number, out: number, back: number, low: number) => all.push({ outline: [at(d0, 0, out), at(d1, 0, out), at(d1, 0, back), at(d0, 0, back)].map(spot), low, high: Math.min(top(d0), top(d1)) })
    const deep = Math.max(t.wide, t.thick)
    const skins = t.wide > t.thick * 2 ? [[0, -t.thick], [t.thick - t.wide, -t.wide]] : [[0, -deep]]
    for (let i = 0; i <= bays; i++) {
      if (i < bays) box(i * step, (i + 1) * step, 0, -deep, t.glass ? 0 : Math.min(t.floor, top((i + 0.5) * step) - t.rim))
      if (!t.glass) for (const [out, back] of skins) box(Math.max(0, i * step - t.pier / 2), Math.min(long, i * step + t.pier / 2), out, back, 0)
    }
  }
  return all
}

/** Draws it onto the outline that the map has of it. The spot it stands on is set already. */
export function drawModeled(s: Solid, b: Modeled, outline: Point[], sides: Sides) {
  const { spot, whole } = placed(b, outline, sides)
  const put = (p: Point, y: number): Corner => { const [x, z] = spot(p); return [x, y, z] }
  const roll = dice(+b.id.slice(1) % 100_003)
  for (const o of b.masses) mass(s, b, o, whole, put, roll)
  for (const t of b.things ?? []) {
    const color = new T.Color(t.color)
    const ringed = ([x, z]: Point, r: number, n: number) => Array.from({ length: n }, (_, i): Point => [x + Math.cos(((i + 0.5) / n) * Math.PI * 2) * r, z + Math.sin(((i + 0.5) / n) * Math.PI * 2) * r])
    const post = (at: Point, r: number, y0: number, y1: number, n: number, inked: boolean) => { const q = ringed(at, r, n); q.forEach((p, i) => { const o = q[(i + 1) % n]; s.triangles([put(p, y0), put(o, y0), put(o, y1), put(p, y0), put(o, y1), put(p, y1)], color); if (inked) { s.line(put(p, y1), put(o, y1)); if (n < 7) s.line(put(p, y0), put(p, y1)) } if (i > 1) s.triangles([put(q[0], y1), put(q[i - 1], y1), put(p, y1)], color) }) }
    if (t.kind === 'screen') { screen(s, t, put, roll); continue }
    if (t.kind === 'mast') post(t.at, t.wide / 2, t.from, t.to, 4, true)
    else if (t.kind === 'columns') { const [x0, z0, x1, z1] = t.line; for (let i = 0; i < t.many; i++) { const k = t.many > 1 ? i / (t.many - 1) : 0.5; post([x0 + (x1 - x0) * k, z0 + (z1 - z0) * k], t.wide / 2, t.from, t.to, 8, false) } }
    else if (t.kind === 'spire') { const q = ringed(t.at, t.wide / 2, t.sides ?? 8); q.forEach((p, i) => { const o = q[(i + 1) % q.length]; s.triangles([put(p, t.from), put(o, t.from), put(t.at, t.to)], color); s.line(put(p, t.from), put(o, t.from)); if (q.length < 9) s.line(put(p, t.from), put(t.at, t.to)) }) }
    else if (t.kind === 'ball') { const g = new T.IcosahedronGeometry(t.wide / 2, 2); const [x, y, z] = put(t.at, t.y); s.add(g.translate(x, y, z), color, 60) }
    else if (t.kind === 'clock') {
      const [nx, nz] = WAYS[t.side]
      const on = (u: number, v: number, out: number) => put([t.at[0] + nz * u + nx * out, t.at[1] - nx * u + nz * out], t.y + v)
      const disc = (r: number, out: number, paint: T.Color) => { for (let i = 0; i < 24; i++) { const [a, c] = [(i / 24) * Math.PI * 2, ((i + 1) / 24) * Math.PI * 2]; s.triangles([on(0, 0, out), on(Math.cos(a) * r, Math.sin(a) * r, out), on(Math.cos(c) * r, Math.sin(c) * r, out)], paint) } }
      const dark = new T.Color('#26262b')
      disc(t.wide / 2, 0.4, dark)
      disc(t.wide * 0.43, 0.7, latePaint(color))
      // ten past ten, as in every shop window
      for (const [turn, long] of [[-Math.PI / 3, 0.24], [Math.PI / 3, 0.36]]) { const [x, y] = [Math.sin(turn), Math.cos(turn)]; const [l, w] = [t.wide * long, t.wide * 0.03]; const [a, c, e, f] = [on(-y * w, x * w, 1), on(y * w, -x * w, 1), on(x * l + y * w, y * l - x * w, 1), on(x * l - y * w, y * l + x * w, 1)]; s.triangles([a, c, e, a, e, f], dark) }
    } else { const [nx, nz] = WAYS[t.side]; write(s, t.text, t.high, t.lit ? neon(t.color) : color, (u, v) => put([t.at[0] + nz * u + nx * 0.5, t.at[1] - nx * u + nz * 0.5], t.y + v), 0.62) }
  }
}
