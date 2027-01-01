/**
 * What a barroom is made of: the counter, the shelves behind it, taps, stools, booths, a pool table, a jukebox and so on. Each is drawn by a pen
 * that stands somewhere and is turned some way, with u to the right of whoever looks at its front, v out of it, and heights from the floor. paint
 * makes the colors: roomPaint for a room that is lit after dark, or a plain color. Nothing in here knows whose bar it is or on which planet.
 */
import * as T from 'three'
import { stoolsAlong } from '@/rules/things/bars'
import { turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { dice } from '@/rules/base/rough'
import { type Finish, finishOf, type How } from '@/engine/paint/finishes'
import type { Kit } from '@/scene/earth/landmarks'
import { lengthOf, write } from '@/engine/paint/letters'
import { type Corner, neon, type Solid } from '@/engine/paint/solid'

export type Paint = (color: string) => T.Color
/** What a bar is painted in. */
export type Decor = { wood: string; dark: string; top: string; seat: string; metal: string; glow: string }
export const DECOR: Decor = { wood: '#7a4526', dark: '#3d2219', top: '#c98a4b', seat: '#a8322f', metal: '#e0b25a', glow: '#ffdf9a' }

/** The same paint, on something: see finishes.ts. */
export const of = (color: T.Color, what: Finish, how?: How) => Object.assign(color, { of: finishOf(what, how) })
export const grain = (color: T.Color) => of(color, 'wood')
/** What a pen writes on: a Kit is one, and easel makes one of a bare Solid, for a worker that has no use for landmarks. */
export type Easel = Pick<Kit, 's' | 'quad' | 'box' | 'bar' | 'wire' | 'loft' | 'solid'>
export function easel(s: Solid, block: Easel['solid'] = () => {}): Easel {
  const k: Easel = {
    s, solid: block,
    quad(a, b, c, d, color, inked = false) { s.triangles([a, b, c, a, c, d], color); if (inked) s.line(a, b, c, d, a) },
    box(x, z, w, d, low, high, color, solid = false, turn = 0) {
      const q = ([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] as Point[]).map((p) => turned(x, z, turn, p))
      s.prism(q, low, high, color)
      if (solid) block(q, low, high)
    },
    loft(rings, color, inked = true) {
      for (let j = 0; j + 1 < rings.length; j++) rings[j].forEach((p, i, low) => {
        const [high, n] = [rings[j + 1], (i + 1) % low.length]
        k.quad(p, low[n], high[n], high[i], typeof color === 'function' ? color(j, i) : color)
        if (inked) s.line(p, high[i]), s.line(high[i], high[n])
      })
    },
    bar(a, b, thick, color) {
      const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      const side = new T.Vector3(0, 1, 0).cross(d)
      if (side.length() < 1e-3) side.set(1, 0, 0)
      side.setLength(thick / 2)
      const up = d.clone().cross(side).setLength(thick / 2)
      const ring = (p: Corner) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([u, v]): Corner => [p[0] + side.x * u + up.x * v, p[1] + side.y * u + up.y * v, p[2] + side.z * u + up.z * v])
      k.loft([ring(a), ring(b)], color, false)
    },
    wire(points, thick, color) { points.slice(1).forEach((p, i) => k.bar(points[i], p, thick, color)) },
  }
  return k
}
/** A pen at a spot. y: how high its floor is. */
export function penAt(k: Easel, x: number, z: number, turn = 0, y = 0.3) {
  const at = (u: number, v: number, h: number): Corner => { const [p, q] = turned(x, z, turn, [u, v]); return [p, y + h, q] }
  return {
    k, at,
    /** The same pen a little further on, and turned some more. */
    on: (u: number, v: number, by = 0, up = 0) => { const [p, q] = turned(x, z, turn, [u, v]); return penAt(k, p, q, turn + by, y + up) },
    box(u: number, v: number, w: number, d: number, low: number, high: number, color: T.Color, by = 0) {
      const [p, q] = turned(x, z, turn, [u, v])
      k.box(p, q, w, d, y + low, y + high, color, false, turn + by)
    },
    /** The same without ink on its edges, for small things that would be nothing but lines. */
    bit(u: number, v: number, w: number, d: number, low: number, high: number, color: T.Color, by = 0) {
      const [p, q] = turned(x, z, turn, [u, v])
      k.s.prism(([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] as Point[]).map((o) => turned(p, q, turn + by, o)), y + low, y + high, color, color, false)
    },
    /** Something round that stands: as wide at its top as said. rim: with ink around both ends; without it there is no underside either. open: nor a top, as something stands on it. */
    can(u: number, v: number, r: number, low: number, high: number, color: T.Color, { sides = 12, top = r, rim = true, open = false, lid = color }: { sides?: number; top?: number; rim?: boolean; open?: boolean; lid?: T.Color } = {}) {
      const ring = (by: number, h: number) => Array.from({ length: sides }, (_, i) => { const a = ((i + 0.5) / sides) * Math.PI * 2; return at(u + Math.cos(a) * by, v + Math.sin(a) * by, h) })
      const [a, b] = [ring(r, low), ring(top, high)]
      for (let i = 0; i < sides; i++) { const n = (i + 1) % sides; k.s.triangles([a[n], a[i], b[i], a[n], b[i], b[n]], color) }
      for (let i = 1; i + 1 < sides; i++) { if (!open) k.s.triangles([b[0], b[i + 1], b[i]], lid); if (rim) k.s.triangles([a[0], a[i], a[i + 1]], color) }
      if (rim) k.s.line(...a, a[0]), k.s.line(...b, b[0])
    },
    /** A flat piece that looks out of the thing. */
    pane(u: number, h: number, w: number, tall: number, v: number, color: T.Color, inked = true) { k.quad(at(u - w / 2, v, h), at(u + w / 2, v, h), at(u + w / 2, v, h + tall), at(u - w / 2, v, h + tall), color, inked) },
    /** The same, lying down. */
    sheet(u: number, v: number, w: number, d: number, h: number, color: T.Color, inked = false) { k.quad(at(u - w / 2, v + d / 2, h), at(u + w / 2, v + d / 2, h), at(u + w / 2, v - d / 2, h), at(u - w / 2, v - d / 2, h), color, inked) },
    bar: (a: Corner, b: Corner, thick: number, color: T.Color) => k.bar(at(a[0], a[2], a[1]), at(b[0], b[2], b[1]), thick, color),
    say(text: string, u: number, h: number, high: number, v: number, color: T.Color, bold?: number) { write(k.s, text, high, color, (a, b) => at(u + a, v, h + b), bold) },
    /** Has nobody walk through it. */
    solid: (w: number, d: number, high: number, low = 0) => k.solid(([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] as Point[]).map((o) => turned(x, z, turn, o)), low, y + high),
  }
}
export type Pen = ReturnType<typeof penAt>

const LIQUOR = ['#c9742a', '#7ec843', '#e0a83e', '#d2405c', '#5fb6d6', '#f0e2b8', '#8a4fb0', '#2f8a6a', '#ff9a4a', '#33405f']
export function bottle(p: Pen, u: number, v: number, h: number, paint: Paint, roll: () => number, size = 1) {
  const color = paint(LIQUOR[Math.floor(roll() * LIQUOR.length)])
  const [r, tall] = [(0.13 + roll() * 0.05) * size, (0.62 + roll() * 0.38) * size]
  const look = { sides: 6, rim: false, open: true }
  p.can(u, v, r, h, h + tall, color, look)
  p.can(u, v, r, h + tall, h + tall + 0.12 * size, color, { ...look, top: 0.05 * size })
  p.can(u, v, 0.05 * size, h + tall + 0.12 * size, h + tall + 0.36 * size, color, look)
  p.bit(u, v, 0.13 * size, 0.13 * size, h + tall + 0.34 * size, h + tall + 0.42 * size, paint(roll() < 0.5 ? '#2a2430' : '#f4e6c0'))
  if (roll() < 0.7) p.bit(u, v + r * 0.45, r * 1.25, r * 1.2, h + tall * 0.25, h + tall * 0.7, paint(roll() < 0.6 ? '#fff3d6' : '#26202c'))
}
/** A glass with something in it, or a mug with foam. */
export function glass(p: Pen, u: number, v: number, h: number, paint: Paint, color: string, foam = false) {
  const look = { sides: 8, rim: false }
  p.can(u, v, 0.15, h, h + (foam ? 0.5 : 0.36), paint(color), { ...look, top: 0.18 })
  if (foam) p.can(u, v, 0.2, h + 0.5, h + 0.64, paint('#fff8e6'), look), p.bit(u + 0.26, v, 0.07, 0.12, h + 0.12, h + 0.44, paint('#dfe8ea'))
  else p.can(u, v, 0.18, h + 0.36, h + 0.48, paint('#e4f1f2'), { ...look, top: 0.19 })
}
/** Where they are along a counter: between two stools, so that whoever sits there sees who pours. The stools are in src/rules/things/bars.ts. */
export const tapsAlong = (long: number) => {
  const many = stoolsAlong(long)
  const each = long / Math.max(1, many)
  const all: number[] = []
  for (let u = 2.6; u < long; u += 6) all.push(Math.max(1, Math.min(many - 1, Math.round(u / each))) * each - long / 2)
  return all.filter((u, i) => u < long / 2 - 1 && u !== all[i - 1])
}
/** What the beer comes out of: a brass pipe with handles. */
export function taps(p: Pen, u: number, v: number, h: number, paint: Paint, { metal = DECOR.metal, many = 3 } = {}) {
  const brass = paint(metal)
  const w = many * 0.52
  for (const k of [-1, 1]) p.can(u + k * w * 0.36, v, 0.12, h, h + 1.05, brass, { sides: 8 })
  p.box(u, v, w + 0.3, 0.32, h + 1.02, h + 1.3, brass)
  for (let i = 0; i < many; i++) {
    const at = u + (i - (many - 1) / 2) * 0.52
    // whoever pours stands behind it
    p.bit(at, v - 0.24, 0.1, 0.24, h + 0.88, h + 1.08, paint('#c7ccd1'))
    p.can(at, v, 0.06, h + 1.3, h + 1.95, paint(['#d2405c', '#2f8a6a', '#f0b23c', '#3a6fb0', '#f4e6c0'][i % 5]), { sides: 6, top: 0.13 })
  }
  p.bit(u, v - 0.34, w, 0.5, h, h + 0.07, paint('#8f98a3'))
}
/** The front of a counter: panels, a rail for feet, and a thick top. Whoever drinks is at v above 0. */
export function counter(p: Pen, long: number, deep: number, paint: Paint, d: Decor = DECOR, { seed = 1, high = 3.7, bare = false, stands }: { seed?: number; high?: number; bare?: boolean; /** Is told where along it something stands. */ stands?: number[] } = {}) {
  const roll = dice(seed)
  const [wood, dark, top, metal] = [...[d.wood, d.dark, d.top].map((c) => grain(paint(c))), paint(d.metal)]
  p.box(0, -0.12, long - 0.3, deep - 0.5, 0, high - 0.24, wood)
  p.box(0, -0.06, long - 0.12, deep - 0.34, 0, 0.5, dark)
  const n = Math.max(1, Math.round(long / 2.7))
  const w = (long - 0.3) / n
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5 - n / 2) * w
    p.pane(u, 0.8, w - 0.5, high - 1.8, deep / 2 - 0.35, dark)
    p.pane(u, 1, w - 0.9, high - 2.2, deep / 2 - 0.33, wood)
    if (i) p.bit((i - n / 2) * w, deep / 2 - 0.36, 0.2, 0.12, 0.5, high - 0.5, dark)
  }
  p.box(0, 0, long + 0.15, deep + 0.2, high - 0.26, high, top)
  p.bit(0, deep / 2 - 0.2, long - 0.1, 0.1, high - 0.42, high - 0.27, metal)
  // for whoever's feet don't reach the floor
  p.bar([-long / 2 + 0.2, 0.62, deep / 2 + 0.22], [long / 2 - 0.2, 0.62, deep / 2 + 0.22], 0.13, metal)
  for (let i = 0; i <= n; i += 2) p.bar([(i - n / 2) * w * 0.98, 0.62, deep / 2 - 0.3], [(i - n / 2) * w * 0.98, 0.62, deep / 2 + 0.22], 0.1, metal)
  if (bare) return
  for (const u of tapsAlong(long)) taps(p, u, -deep * 0.2, high, paint, { metal: d.metal, many: roll() < 0.6 ? 3 : 5 })
  for (let u = -long / 2 + 0.9; u < long / 2 - 0.6; u += 1.35) {
    stands?.push(u)
    if (roll() < 0.34) glass(p, u, deep * 0.22 + (roll() - 0.5) * 0.3, high, paint, ['#e8a640', '#edbf4e', '#d2405c', '#7ec843', '#3a2118'][Math.floor(roll() * 5)], roll() < 0.6)
    else if (roll() < 0.16) p.can(u, deep * 0.1, 0.2, high, high + 0.16, paint('#fff3d6'), { sides: 10, top: 0.3, lid: paint('#c98a3c') })
    else if (roll() < 0.1) p.bit(u, deep * 0.12, 0.8, 0.5, high, high + 0.05, paint('#fff8ea'), roll() * 50)
    else stands?.pop()
  }
}
/** The wall behind the counter: cupboards, a glass that shows more room than there is, and shelf over shelf of bottles. It leans on what is behind it. */
export function backBar(...how: Parameters<typeof shelves>) { for (const _ of shelves(...how)); }
/** The same, but it takes a break now and then: a wall of bottles is more than one picture has time for. */
export function* shelves(p: Pen, long: number, high: number, deep: number, paint: Paint, d: Decor = DECOR, { seed = 1, mirror = '#9fc7cc' } = {}): Generator<void> {
  const roll = dice(seed + 3)
  const [wood, dark, top, metal] = [...[d.wood, d.dark, d.top].map((c) => grain(paint(c))), paint(d.metal)]
  const back = -deep / 2
  p.box(0, 0, long, deep, 0, 3.1, wood)
  p.box(0, 0.05, long + 0.1, deep + 0.15, 3.1, 3.3, top)
  const n = Math.max(1, Math.round(long / 6))
  const w = long / n
  for (let i = 0; i < n * 2; i++) { const u = (i + 0.5 - n) * (w / 2); p.pane(u, 0.4, w / 2 - 0.35, 2.3, deep / 2 + 0.02, dark); p.bit(u + (i % 2 ? -1 : 1) * (w / 4 - 0.45), deep / 2 + 0.08, 0.1, 0.1, 1.5, 1.8, metal) }
  p.pane(0, 3.3, long, high - 3.3, back + 0.06, paint(mirror), false)
  // a glare from corner to corner, as anybody would draw it
  const pale = paint('#d3eae8')
  for (let i = 0; i < n; i++) { const u = (i - n / 2) * w; for (const [a, b] of [[0.18, 0.34], [0.42, 0.48]]) p.k.quad(p.at(u + w * a, back + 0.08, 3.4), p.at(u + w * b, back + 0.08, 3.4), p.at(u + w * (b + 0.3), back + 0.08, high - 0.5), p.at(u + w * (a + 0.3), back + 0.08, high - 0.5), pale) }
  const levels = high > 7 ? [3.3, 4.7, 6.05] : high > 5.8 ? [3.3, 4.6] : [3.3]
  for (const [j, h] of levels.entries()) {
    if (j) p.box(0, back + 0.42, long - 0.3, 0.8, h - 0.1, h, wood), p.bit(0, back + 0.84, long - 0.4, 0.05, h - 0.1, h - 0.02, neon(d.glow))
    for (let u = -long / 2 + 0.6, i = 0; u < long / 2 - 0.4; u += 0.42 + roll() * 0.12) if (Math.abs((u + long / 2) % w) > 0.3 && roll() < 0.84) {
      bottle(p, u, back + 0.42, h, paint, roll)
      if (++i % 12 === 0) yield
    }
    yield
  }
  for (let i = 0; i <= n; i++) p.box((i - n / 2) * (w - 0.35 / n), back + 0.5, 0.36, 0.9, 3.3, high - 0.5, wood)
  p.box(0, back + 0.6, long + 0.3, 1.2, high - 0.5, high - 0.12, dark)
  p.box(0, back + 0.66, long + 0.6, 1.4, high - 0.12, high, wood)
}
export function stool(p: Pen, paint: Paint, d: Decor = DECOR, high = 2.5) {
  const metal = paint(d.metal)
  p.can(0, 0, 0.56, 0, 0.12, metal, { sides: 12, top: 0.44 })
  p.can(0, 0, 0.09, 0.12, high - 0.3, metal, { sides: 6, rim: false })
  p.can(0, 0, 0.42, 0.86, 0.95, metal, { sides: 10, rim: false })
  p.can(0, 0, 0.55, high - 0.34, high - 0.26, metal, { sides: 14, rim: false })
  p.can(0, 0, 0.6, high - 0.26, high, paint(d.seat), { sides: 14, top: 0.55 })
}
/** Two benches that look at each other over a table, along a wall. It is wide feet from back to back. */
export function booth(p: Pen, wide: number, deep: number, paint: Paint, d: Decor = DECOR, { seed = 1, high = 4.4, up = false } = {}) {
  const roll = dice(seed)
  const [wood, dark, top, seat] = [...[d.wood, d.dark, d.top].map((c) => grain(paint(c))), paint(d.seat)]
  for (const k of [-1, 1]) {
    p.box(k * (wide / 2 - 0.2), 0, 0.4, deep, 0, high - 0.2, wood)
    p.box(k * (wide / 2 - 0.2), 0, 0.5, deep + 0.1, high - 0.2, high, dark)
    p.box(k * (wide / 2 - 1.1), 0, 1.5, deep - 0.2, 0, 1.2, dark)
    p.box(k * (wide / 2 - 1.12), 0, 1.6, deep - 0.1, 1.2, 1.72, seat)
    // the back of it in soft rolls
    const n = Math.max(3, Math.round(deep / 0.8))
    for (let i = 0; i < n; i++) p.box(k * (wide / 2 - 0.52), (i + 0.5 - n / 2) * ((deep - 0.2) / n), 0.3, (deep - 0.2) / n, 1.72, high - 0.45, seat)
  }
  p.can(0, 0.1, 0.14, 0, 2.3, dark, { sides: 8, rim: false })
  p.box(0, 0.05, 2.1, deep - 0.4, 2.3, 2.5, top)
  p.bit(0, 0.05, 2.16, deep - 0.34, 2.36, 2.44, paint(d.metal))
  if (up) return
  glass(p, -0.5, 0.7, 2.5, paint, '#e8a640', true)
  if (roll() < 0.7) glass(p, 0.55, -0.5, 2.5, paint, roll() < 0.5 ? '#d2405c' : '#3a2118', roll() < 0.5)
  p.bit(0.1, -deep / 2 + 0.7, 0.5, 0.3, 2.5, 2.86, paint('#26202c'))
  p.can(-0.1, -deep / 2 + 1.3, 0.1, 2.5, 2.95, paint('#d8432f'), { sides: 6, rim: false, top: 0.06 })
  if (roll() < 0.5) p.can(0.2, 0.9, 0.42, 2.5, 2.56, paint('#fff8ea'), { sides: 12, rim: false }), p.bit(0.2, 0.9, 0.4, 0.34, 2.56, 2.72, paint('#e2a94a'), 20)
}
/** A table for two with its chairs. up: they stand on it, for whoever mops. */
export function lowTable(p: Pen, paint: Paint, d: Decor = DECOR, { seed = 1, up = false } = {}) {
  const roll = dice(seed)
  const [wood, dark, top, seat] = [...[d.wood, d.dark, d.top].map((c) => grain(paint(c))), paint(d.seat)]
  p.can(0, 0, 0.62, 0, 0.14, dark, { sides: 12, top: 0.4 })
  p.can(0, 0, 0.13, 0.14, 2.3, dark, { sides: 8, rim: false })
  p.can(0, 0, 1.35, 2.3, 2.5, top, { sides: 20 })
  for (const k of [-1, 1]) {
    // upside down, with its legs in the air
    const c = p.on(up ? 0.1 * k : 0, up ? k * 0.72 : k * 2.15, k > 0 ? 0 : 180)
    const y = (a: number, b: number): [number, number] => (up ? [2.5 + 1.75 - b, 2.5 + 1.75 - a] : [a, b])
    for (const a of [-1, 1]) for (const b of [-1, 1]) c.bit(a * 0.5, b * 0.5, 0.13, 0.13, ...y(0, 1.6), wood)
    c.can(0, 0, 0.72, ...y(1.6, 1.75), seat, { sides: 14 })
    if (up) continue
    for (const a of [-0.55, 0, 0.55]) c.bit(a, 0.62 - Math.abs(a) * 0.14, 0.12, 0.1, 1.75, 2.9, wood)
    c.box(0, 0.62, 1.36, 0.16, 2.9, 3.3, wood)
  }
  if (up) return
  if (roll() < 0.75) glass(p, -0.4, 0.5, 2.5, paint, '#edbf4e', true)
  if (roll() < 0.6) glass(p, 0.4, -0.5, 2.5, paint, '#3a2118', true)
  candle(p, 0.05, 0, 2.5, paint)
}
export function highTable(p: Pen, paint: Paint, d: Decor = DECOR, { seed = 1, up = false } = {}) {
  const roll = dice(seed)
  const [dark, top] = [d.dark, d.top].map((c) => grain(paint(c)))
  p.can(0, 0, 0.7, 0, 0.12, dark, { sides: 14, top: 0.55 })
  p.can(0, 0, 0.12, 0.12, 3.42, paint(d.metal), { sides: 8, rim: false })
  p.can(0, 0, 0.95, 3.42, 3.6, top, { sides: 18 })
  for (const k of [-1, 1]) stool(p.on(k * 1.75, 0), paint, d)
  if (up) return
  glass(p, -0.4, 0.15, 3.6, paint, ['#7ec843', '#ff7a5c', '#b8405e', '#5fb6d6'][Math.floor(roll() * 4)])
  if (roll() < 0.6) glass(p, 0.45, -0.1, 3.6, paint, '#e0a83e')
  candle(p, 0, 0, 3.6, paint)
}
const candle = (p: Pen, u: number, v: number, h: number, paint: Paint) => { p.can(u, v, 0.13, h, h + 0.22, paint('#b8405e'), { sides: 8, rim: false, top: 0.17 }); p.bit(u, v, 0.09, 0.09, h + 0.2, h + 0.36, neon('#ffd84a')) }
/** A long table with a bench on either side, for next to anybody. Its length is along v. */
export function longTable(p: Pen, long: number, paint: Paint, { wood = '#c98a4b', legs = '#5a7a4a', mugs = true, seed = 1 } = {}) {
  const roll = dice(seed)
  const [plank, frame] = [grain(paint(wood)), paint(legs)]
  for (const u of [-0.87, 0, 0.87]) p.box(u, 0, 0.82, long, 2.32, 2.5, plank)
  for (const k of [-1, 1]) {
    p.box(k * 1.95, 0, 1, long, 1.38, 1.55, plank)
    for (const v of [-1, 1]) { p.bit(k * 1.95, v * (long / 2 - 0.8), 0.8, 0.16, 0, 1.38, frame); p.bit(k * 0.85, v * (long / 2 - 0.8), 0.2, 0.2, 0, 2.32, frame) }
  }
  for (const v of [-1, 1]) p.bit(0, v * (long / 2 - 0.8), 1.7, 0.16, 1.9, 2.32, frame)
  if (!mugs) return
  for (let v = -long / 2 + 0.7; v < long / 2 - 0.4; v += 1.3) for (const k of [-1, 1]) if (roll() < 0.4) glass(p, k * 0.75, v + roll() * 0.4, 2.5, paint, roll() < 0.7 ? '#edbf4e' : '#b5682c', true)
  p.can(0, 0, 0.2, 2.5, 2.9, paint('#b8653a'), { sides: 8, rim: false, top: 0.27, lid: paint('#5f9b3e') })
}
export function poolTable(p: Pen, wide: number, long: number, paint: Paint, d: Decor = DECOR, { cloth = '#2f8f6a', seed = 1 } = {}) {
  const roll = dice(seed)
  const [wood, dark, felt, black] = [grain(paint(d.wood)), grain(paint(d.dark)), paint(cloth), paint('#1d1a24')]
  for (const a of [-1, 1]) for (const b of [-1, 1]) p.box(a * (wide / 2 - 0.6), b * (long / 2 - 0.7), 0.7, 0.7, 0, 1.7, dark)
  p.box(0, 0, wide - 0.4, long - 0.4, 1.5, 2.4, wood)
  p.box(0, 0, wide - 0.6, long - 0.6, 2.4, 2.56, felt)
  for (const k of [-1, 1]) {
    p.box(k * (wide / 2 - 0.3), 0, 0.6, long, 2.4, 2.8, wood)
    p.box(0, k * (long / 2 - 0.3), wide - 1.2, 0.6, 2.4, 2.8, wood)
    p.bit(k * (wide / 2 - 0.68), 0, 0.18, long - 1.4, 2.5, 2.74, felt)
    p.bit(0, k * (long / 2 - 0.68), wide - 1.4, 0.18, 2.5, 2.74, felt)
    for (const v of [-1, 0, 1]) p.can(k * (wide / 2 - (v ? 0.62 : 0.5)), v * (long / 2 - 0.62), 0.27, 2.5, 2.83, black, { sides: 10, rim: false })
    for (const v of [-0.3, -0.15, 0.15, 0.3]) p.bit(k * (wide / 2 - 0.25), v * long, 0.12, 0.12, 2.8, 2.82, paint('#fff3d6'))
  }
  // a game that somebody walked out of
  const colors = ['#f2b43c', '#2f5fb0', '#d2405c', '#6a3f9a', '#ff8a3c', '#2f8a4a', '#8a2f2a', '#1d1a24', '#fffdf4']
  const down: Point[] = []
  for (const c of colors) for (let tries = 0; tries < 9; tries++) {
    const [u, v] = [(roll() - 0.5) * (wide - 2.2), (roll() - 0.5) * (long - 2.4)]
    if (down.some(([a, b]) => Math.hypot(a - u, b - v) < 0.4)) continue
    down.push([u, v])
    ball(p, u, 2.69, v, 0.13, paint(c))
    break
  }
  const [a, b] = [roll() * 0.8 - 0.4, long * 0.1]
  p.bar([a, 2.86, b], [wide / 2 + 0.5, 2.98, long / 2 + 0.2], 0.08, paint('#e2b36a'))
}
export function ball(p: Pen, u: number, h: number, v: number, r: number, color: T.Color) {
  p.can(u, v, r * 0.55, h - r, h - r * 0.4, color, { sides: 8, rim: false, top: r })
  p.can(u, v, r, h - r * 0.4, h + r * 0.4, color, { sides: 8, rim: false })
  p.can(u, v, r, h + r * 0.4, h + r, color, { sides: 8, rim: false, top: r * 0.5 })
}
/** How large the dart board is, a little more than life, and how high its middle hangs. */
export const DARTS = { r: 1.05, high: 5.35 }
/** The board on the wall, with a cabinet around it, a slate for who owes whom, and the line on the floor. */
export function dartBoard(p: Pen, paint: Paint, d: Decor = DECOR, line = 7.6) {
  const [black, cream, red, green, wire] = ['#26202c', '#f6e7c4', '#d23c3c', '#2f8f5a', '#c7ccd1'].map(paint)
  const { r, high } = DARTS
  p.box(0, -0.1, 3.4, 0.16, high - 1.75, high + 1.7, paint(d.dark))
  for (const k of [-1, 1]) p.box(k * 1.98, -0.06, 0.56, 0.14, high - 1.65, high + 1.6, paint('#2c4038'))
  for (let i = 0; i < 5; i++) for (const k of [-1, 1]) p.bit(k * 1.98 + ((i * 7) % 3) * 0.07 - 0.07, 0.03, 0.26, 0.02, high + 1.2 - i * 0.5, high + 1.28 - i * 0.5, paint('#e9efe6'))
  const N = 20
  const part = (from: number, to: number, r0: number, r1: number, color: T.Color, v: number) => {
    const [a, b] = [from, to].map((n) => ((n - 0.5) / N) * Math.PI * 2 + Math.PI / 2)
    const at = (q: number, t: number): Corner => p.at(Math.cos(t) * q, v, high + Math.sin(t) * q)
    p.k.quad(at(r0, a), at(r1, a), at(r1, b), at(r0, b), color)
  }
  for (let i = 0; i < N; i++) {
    part(i, i + 1, 0, r * 1.18, black, 0.02)
    part(i, i + 1, 0.12 * r, r, i % 2 ? cream : black, 0.05)
    for (const [a, b] of [[0.56, 0.63], [0.93, 1]]) part(i, i + 1, a * r, b * r, i % 2 ? green : red, 0.07)
    part(i, i + 1, 0.06 * r, 0.12 * r, green, 0.08)
    part(i, i + 1, 0, 0.06 * r, red, 0.09)
  }
  p.k.s.line(...Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return p.at(Math.cos(a) * r * 1.18, 0.03, high + Math.sin(a) * r * 1.18) }))
  p.sheet(0, line, 3, 0.18, 0.03, cream)
  p.bit(0, 0.9, 1.6, 0.3, high + 1.9, high + 2.1, wire)
  p.bit(0, 0.9, 1.4, 0.22, high + 1.84, high + 1.9, neon(d.glow))
}
/** A cabinet full of songs, with an arch of light. */
export function jukebox(p: Pen, wide: number, deep: number, paint: Paint, { body = '#7a2b22', glow = ['#ffb13c', '#ff5fa2', '#4fe0d0'], metal = '#e3c27a', high = 5.2 } = {}) {
  const [wood, gold, dark, cream] = [paint(body), paint(metal), paint('#241b2c'), paint('#fff3d6')]
  const f = deep / 2
  const arch = (r: number, foot: number): Point[] => { const up = high - wide / 2; return [[-r, foot], ...Array.from({ length: 13 }, (_, i): Point => { const a = Math.PI - (i / 12) * Math.PI; return [Math.cos(a) * r, up + Math.sin(a) * r] }), [r, foot]] }
  const outer = arch(wide / 2, 0)
  // the cabinet, from its front to the wall
  outer.forEach(([u, h], i) => { const [a, b] = outer[(i + 1) % outer.length]; p.k.quad(p.at(u, -f, h), p.at(a, -f, b), p.at(a, f, b), p.at(u, f, h), wood) })
  const face = (q: Point[], v: number, color: T.Color, inked = false) => { for (const t of T.ShapeUtils.triangulateShape(q.map(([u, h]) => new T.Vector2(u, h)), [])) p.k.s.triangles(t.map((i) => p.at(q[i][0], v, q[i][1])), color); if (inked) p.k.s.line(...q.map(([u, h]) => p.at(u, v, h)), p.at(q[0][0], v, q[0][1])) }
  face(outer, f, wood, true)
  glow.forEach((c, i) => {
    const [r0, r1] = [wide / 2 - 0.12 - i * 0.2, wide / 2 - 0.27 - i * 0.2]
    const [a, b] = [arch(r0, 0.55), arch(r1, 0.55)]
    for (let n = 1; n < a.length; n++) p.k.quad(p.at(a[n - 1][0], f + 0.05, a[n - 1][1]), p.at(a[n][0], f + 0.05, a[n][1]), p.at(b[n][0], f + 0.05, b[n][1]), p.at(b[n - 1][0], f + 0.05, b[n - 1][1]), neon(c))
  })
  const inner = arch(wide / 2 - 0.72, 2.9)
  face(inner, f + 0.03, dark, true)
  // a record that waits for somebody to choose it
  const [cx, cy] = [0, high - wide / 2 - 0.12]
  const disc = (r: number, color: T.Color, v: number) => face(Array.from({ length: 18 }, (_, i): Point => [cx + Math.cos((i / 9) * Math.PI) * r, cy + Math.sin((i / 9) * Math.PI) * r]), v, color)
  disc(0.56, paint('#3d3350'), f + 0.06)
  disc(0.42, dark, f + 0.07)
  disc(0.2, neon(glow[1]), f + 0.09)
  // the names of the songs, and the keys under them
  p.box(0, f + 0.12, wide - 1.5, 0.3, 2.3, 2.9, gold)
  for (let i = 0; i < 6; i++) p.pane((i - 2.5) * ((wide - 1.8) / 6), 2.38, (wide - 1.8) / 6 - 0.05, 0.42, f + 0.29, i % 2 ? cream : neon('#ffe9b0'), false)
  p.pane(0, 0.62, wide - 1.5, 1.45, f + 0.04, gold)
  for (let i = 0; i < 5; i++) p.pane((i - 2) * ((wide - 1.7) / 5), 0.74, (wide - 1.7) / 5 - 0.12, 1.2, f + 0.06, dark, false)
}
/** Boards a step up. club: for somebody with two turntables; without it for a band that is late. */
export function stage(p: Pen, wide: number, deep: number, high: number, paint: Paint, d: Decor = DECOR, { club = false, glow = ['#ff5fc4', '#4dfff0'], tall = 9 } = {}) {
  const [black, steel] = ['#241f2c', '#aab2bd'].map(paint)
  const [dark, top] = [grain(paint(d.dark)), of(paint(d.top), 'planks', { turn: 90 })]
  p.box(0, 0, wide, deep, 0, high - 0.12, dark)
  p.box(0, 0, wide + 0.1, deep + 0.1, high - 0.12, high, top)
  for (let v = -deep / 2 + 1; v < deep / 2; v += 1) p.k.s.line(p.at(-wide / 2, v, high + 0.01), p.at(wide / 2, v, high + 0.01))
  p.bit(0, deep / 2 + 0.07, wide - 0.4, 0.05, high - 0.5, high - 0.38, neon(glow[0]))
  const speaker = (u: number, v: number, h: number) => {
    p.box(u, v, 1.7, 1.4, high, high + h, black)
    for (let y = high + 0.85; y < high + h - 0.5; y += 1.5) for (const [r, c] of [[0.6, steel], [0.5, dark], [0.2, steel]] as const) { const q = Array.from({ length: 14 }, (_, i) => p.at(u + Math.cos((i / 7) * Math.PI) * r, v + 0.71 + (0.6 - r) * 0.06, y + Math.sin((i / 7) * Math.PI) * r)); for (let i = 1; i < 13; i++) p.k.s.triangles([q[0], q[i], q[i + 1]], c) }
  }
  const back = -deep / 2
  if (club) {
    speaker(-wide / 2 + 1.1, back + 1, Math.min(tall - high - 1, 4.6))
    speaker(wide / 2 - 1.1, back + 1, Math.min(tall - high - 1, 4.6))
    // rays behind whoever plays
    const from: Point = [0, high + 1.6]
    for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; const [c, s] = [Math.cos(a), Math.sin(a)]; const far = Math.min((wide / 2 - 2.4) / Math.max(0.01, Math.abs(c)), (tall - from[1] - 0.6) / Math.max(0.01, s), 6.5); if (far > 2.6) p.bar([from[0] + c * 2.2, from[1] + s * 2.2, back + 0.12], [from[0] + c * far, from[1] + s * far, back + 0.12], 0.14, neon(glow[i % glow.length])) }
    p.box(0, deep / 2 - 1.4, Math.min(6, wide * 0.42), 1.7, high, high + 3, black)
    p.pane(0, high + 0.5, Math.min(5, wide * 0.34), 1.8, deep / 2 - 0.53, neon(glow[1], 0.7))
    for (const k of [-1, 1]) { p.can(k * 1.3, deep / 2 - 1.4, 0.55, high + 3, high + 3.1, steel, { sides: 16, lid: dark }); p.can(k * 1.3, deep / 2 - 1.4, 0.16, high + 3.1, high + 3.14, neon(glow[0]), { sides: 8, rim: false }) }
    p.bit(0, deep / 2 - 1.4, 0.7, 1, high + 3, high + 3.2, steel)
    return
  }
  speaker(-wide / 2 + 1.1, back + 1, 2.3)
  // drums that nobody has sat at since summer
  const [u, v] = [wide * 0.16, back + 2]
  const skin = paint('#fff3d6')
  const red = paint(d.seat)
  p.k.loft([0, 1].map((i) => Array.from({ length: 16 }, (_, n) => { const a = (n / 8) * Math.PI; return p.at(u + Math.cos(a) * 0.95, v + 0.4 + i * 1.1, high + 0.98 + Math.sin(a) * 0.95) })), red, false)
  { const q = Array.from({ length: 16 }, (_, n) => { const a = (n / 8) * Math.PI; return p.at(u + Math.cos(a) * 0.95, v + 1.5, high + 0.98 + Math.sin(a) * 0.95) }); for (let i = 1; i < 15; i++) p.k.s.triangles([q[0], q[i], q[i + 1]], skin); p.k.s.line(...q, q[0]) }
  for (const k of [-1, 1]) { p.can(u + k * 0.75, v + 0.6, 0.5, high + 2, high + 2.7, red, { sides: 12, lid: skin }); p.can(u + k * 1.8, v, 0.07, high, high + 3.3, steel, { sides: 6, rim: false }); p.can(u + k * 1.8, v, 0.75, high + 3.3, high + 3.38, paint('#e8c04a'), { sides: 14, top: 0.2 }) }
  // and a microphone that is on
  p.can(-wide * 0.18, deep / 2 - 1.2, 0.5, high, high + 0.1, black, { sides: 12 })
  p.can(-wide * 0.18, deep / 2 - 1.2, 0.05, high + 0.1, high + 4.5, steel, { sides: 6, rim: false })
  ball(p, -wide * 0.18, high + 4.65, deep / 2 - 1.2, 0.17, black)
}
/** Squares of light to dance on. */
export function danceFloor(p: Pen, wide: number, deep: number, colors: string[], seed = 1) {
  const roll = dice(seed)
  const [n, m] = [Math.max(2, Math.round(wide / 2)), Math.max(2, Math.round(deep / 2))]
  p.box(0, 0, wide, deep, 0, 0.06, new T.Color('#1b1430'))
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) p.sheet((i + 0.5 - n / 2) * (wide / n), (j + 0.5 - m / 2) * (deep / m), wide / n - 0.14, deep / m - 0.14, 0.08, neon(colors[(i + j * 2 + (roll() < 0.2 ? 1 : 0)) % colors.length], 0.62))
}
/** A ball of small mirrors under the ceiling, which is up feet high. */
export function mirrorBall(p: Pen, up: number, r = 1.1) {
  p.bit(0, 0, 0.06, 0.06, up - 1, up, new T.Color('#8f98b8'))
  const [rings, sides] = [8, 16]
  const at = (i: number, j: number): Corner => { const [a, b] = [(i / rings) * Math.PI, (j / sides) * Math.PI * 2]; return p.at(Math.sin(a) * Math.cos(b) * r, Math.sin(a) * Math.sin(b) * r, up - 1 - r - Math.cos(a) * r) }
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) p.k.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), neon(['#dfe8ff', '#8fa0d8', '#b9c6f0', '#ff9ad8', '#7fe8e0'][(i * 5 + j * 3 + ((i * j) % 4)) % 5], 0.95))
  for (let i = 1; i < rings; i++) p.k.s.line(...Array.from({ length: sides + 1 }, (_, j) => at(i, j)))
}
/** A lamp on a cord. h: of its lower rim; up: of the ceiling. */
export function pendant(p: Pen, u: number, v: number, h: number, up: number, paint: Paint, { shade = '#2f6b57', glow = DECOR.glow, r = 0.75 } = {}) {
  p.bit(u, v, 0.05, 0.05, h + 0.7, up, paint('#26202c'))
  p.can(u, v, r, h, h + 0.7, paint(shade), { sides: 14, top: 0.16 })
  p.can(u, v, r * 0.86, h - 0.03, h + 0.02, neon(glow), { sides: 14, rim: false })
}
/** The long lamp over a pool table. */
export function barLamp(p: Pen, long: number, h: number, up: number, paint: Paint, { shade = '#2f6b57', glow = DECOR.glow } = {}) {
  for (const v of [-1, 1]) p.bit(0, v * long * 0.36, 0.05, 0.05, h + 0.7, up, paint('#26202c'))
  const [a, b] = [([[-0.7, -long / 2], [0.7, -long / 2], [0.7, long / 2], [-0.7, long / 2]] as Point[]).map(([u, v]) => p.at(u, v, h)), ([[-0.25, -long / 2 + 0.4], [0.25, -long / 2 + 0.4], [0.25, long / 2 - 0.4], [-0.25, long / 2 - 0.4]] as Point[]).map(([u, v]) => p.at(u, v, h + 0.75))]
  p.k.loft([a, b], paint(shade))
  p.sheet(0, 0, 1.25, long - 0.2, h + 0.03, neon(glow))
}
/** Light bulbs on a wire that hangs through between two spots. */
export function strings(k: Easel, a: Corner, b: Corner, paint: Paint, { sag = 0.09, every = 1.9, colors = ['#ffe2a0'] } = {}) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const at = (t: number): Corner => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * long * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]
  const n = Math.max(6, Math.round(long / 2.4))
  k.wire(Array.from({ length: n + 1 }, (_, i) => at(i / n)), 0.05, paint('#2b2d33'))
  const m = Math.max(2, Math.round(long / every))
  for (let i = 0; i < m; i++) {
    const [x, y, z] = at((i + 0.5) / m)
    const p = penAt(k, x, z, 0, y)
    p.bit(0, 0, 0.1, 0.1, -0.16, 0, paint('#2b2d33'))
    p.can(0, 0, 0.09, -0.5, -0.36, neon(colors[i % colors.length]), { sides: 7, rim: false, top: 0.17 })
    p.can(0, 0, 0.17, -0.36, -0.14, neon(colors[i % colors.length]), { sides: 7, rim: false, top: 0.07 })
  }
}
const SLATE = [['TODAY', 'THE SAME'], ['HAPPY HOUR', '4 TO 4.15'], ['NO WIFI', 'TALK TO', 'A STRANGER'], ['BEER INSIDE', 'RAIN OUTSIDE'], ['SOUP', 'ASK FIRST'], ['LIVE MUSIC', 'SORRY'], ['DOGS YES', 'KEVIN NO'], ['YOU LOOK', 'THIRSTY']]
/** A board on the pavement that has been written on by hand. */
export function slate(p: Pen, paint: Paint, seed = 0, frame = '#8a5a34') {
  const [wood, black] = [paint(frame), paint('#26302f')]
  const [lines, chalk] = [SLATE[seed % SLATE.length], ['#fff8e6', '#ffd97a', '#ff9ab8']]
  for (const k of [0, 180]) {
    const q = p.on(0, 0, k)
    // it leans on its other half
    const lean = (u: number, h: number, off = 0): Corner => q.at(u, 0.78 - h * 0.2 + off, h)
    const face = (w: number, low: number, high: number, off: number, color: T.Color) => p.k.quad(lean(-w / 2, low, off), lean(w / 2, low, off), lean(w / 2, high, off), lean(-w / 2, high, off), color, true)
    face(2.3, 0.1, 3.7, 0, wood)
    face(1.98, 0.55, 3.5, 0.05, black)
    const size = Math.min(0.46, ...lines.map((l) => 1.75 / lengthOf(l)))
    lines.forEach((l, i) => write(p.k.s, l, size, paint(chalk[i % 3]), (u, v) => lean(u, 2.75 - i * 0.66 + v, 0.09), 0.42))
    for (const u of [-0.5, 0.1, 0.5]) p.k.quad(lean(u - 0.2, 0.85, 0.09), lean(u + 0.2, 0.92, 0.09), lean(u + 0.2, 0.98, 0.09), lean(u - 0.2, 0.91, 0.09), paint(chalk[1]))
  }
}
/** A barrel to put a glass on. */
export function barrel(p: Pen, paint: Paint, { wood = '#9a6236', high = 3.2, mugs = 2, seed = 1 } = {}) {
  const [own, hoop, top] = [wood, '#4a4550', '#c98a4b'].map(paint)
  p.can(0, 0, 0.78, 0, high * 0.5, own, { sides: 14, top: 0.98, rim: false })
  p.can(0, 0, 0.98, high * 0.5, high - 0.1, own, { sides: 14, top: 0.8, rim: false })
  for (const [h, r] of [[0.3, 0.88], [high * 0.36, 0.98], [high * 0.6, 0.98], [high - 0.45, 0.88]]) p.can(0, 0, r, h, h + 0.14, hoop, { sides: 14 })
  p.can(0, 0, 1.1, high - 0.1, high + 0.08, top, { sides: 18 })
  const roll = dice(seed)
  for (let i = 0; i < mugs; i++) glass(p, Math.cos(i * 2.6 + seed) * 0.55, Math.sin(i * 2.6 + seed) * 0.55, high + 0.08, paint, roll() < 0.6 ? '#edbf4e' : '#b5682c', true)
}
