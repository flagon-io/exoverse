/**
 * Draws a town house in the way of its region: walls along the outline, windows by the floor, a roof, and what stands on it. All of it
 * goes by STYLES in src/rules/earth/styles.ts. What a hotel or a church has that a house hasn't is in standin.ts, and a shop in shopfront.ts.
 * It only takes numbers, so the worker that draws the tiles can do it. A street front costs triangles, and the sides that nobody sees
 * from a street hardly any: that is where to look first when a city gets slow.
 */
import * as T from 'three'
import { rect, turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { dice, doorOf, type Face, type Rough } from '@/rules/base/rough'
import { type Style, STYLES } from '@/rules/earth/styles'
import { area } from '@/rules/earth/tile'
import type { Town, Wall } from '@/rules/home/townhouse'
import { made } from '@/engine/paint/finishes'
import { type Corner, mix, type Solid, windowPaint } from '@/engine/paint/solid'
import { FRONTS as DOORS, type Paints, pick, skin } from '@/engine/paint/tints'

const FOOTING = 48 // feet that the walls go on under the ground, as those of every house
/** From how many floors on the windows run around the house in bands. */
const TOWER = 13
const DARK = new T.Color('#3b3e46')
const IRON = new T.Color('#2f3138')
export type Skin = { wall: T.Color; roof: T.Color; trim: T.Color }
export const skinOf = (look: Town['look'], paints: Paints): Skin => ({ ...skin(look, paints), trim: new T.Color(STYLES[look].trim) })

/** The outline moved in by so much, or null where nothing sensible would be left of it. */
export function inset(q: Point[], by: number): Point[] | null {
  const n = q.length
  const out = q.map((p, i): Point => {
    const [a, c] = [q[(i + n - 1) % n], q[(i + 1) % n]]
    const [l, m] = [Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, Math.hypot(c[0] - p[0], c[1] - p[1]) || 1]
    const [u, v]: Point[] = [[-(p[1] - a[1]) / l, (p[0] - a[0]) / l], [-(c[1] - p[1]) / m, (c[0] - p[0]) / m]]
    const k = by / Math.max(0.35, 1 + u[0] * v[0] + u[1] * v[1])
    return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k]
  })
  // every side still goes the way it went
  if (out.some((p, i) => { const [a, b, c] = [q[i], q[(i + 1) % n], out[(i + 1) % n]]; return (b[0] - a[0]) * (c[0] - p[0]) + (b[1] - a[1]) * (c[1] - p[1]) <= 0 })) return null
  return area(out) > area(q) * 0.12 ? out : null
}
/** Something level that sticks out of a wall all along it: a cornice, a belt, a sill. */
function ledge(s: Solid, w: Pick<Wall, 'a' | 'b' | 'out'>, low: number, high: number, deep: number, color: T.Color) {
  const [a, b] = [w.a, w.b].map(([x, z]): Point => [x + w.out[0] * deep, z + w.out[1] * deep])
  const c = ([x, z]: Point, y: number): Corner => [x, y, z]
  s.triangles([c(a, low), c(b, low), c(b, high), c(a, low), c(b, high), c(a, high), c(a, high), c(b, high), c(w.b, high), c(a, high), c(w.b, high), c(w.a, high), c(a, low), c(w.a, low), c(w.b, low), c(a, low), c(w.b, low), c(b, low)], color)
  s.line(c(a, low), c(b, low))
  s.line(c(a, high), c(b, high))
}
/** A flat piece on a wall: u along it, off out of it. */
function piece(s: Solid, w: Pick<Wall, 'x' | 'z' | 'along' | 'out'>, u: number, y: number, wide: number, high: number, off: number, color: T.Color, inked = false) {
  const at = (k: number, h: number): Corner => [w.x + w.along[0] * k + w.out[0] * off, h, w.z + w.along[1] * k + w.out[1] * off]
  const q = [at(u - wide / 2, y), at(u + wide / 2, y), at(u + wide / 2, y + high), at(u - wide / 2, y + high)]
  s.triangles([q[0], q[1], q[2], q[0], q[2], q[3]], color)
  if (inked) s.line(...q, q[0])
}
/** A box on a wall. */
function block(s: Solid, w: Pick<Wall, 'x' | 'z' | 'turn'>, u: number, v: number, wide: number, deep: number, low: number, high: number, color: T.Color, inked = true) {
  s.prism(rect(u - wide / 2, v - deep / 2, wide, deep).map((p) => turned(w.x, w.z, w.turn, p)), low, high, color, color, inked)
}

/** The walls, with a hole where one walks into the shop, and a floor behind it. */
export function walls(s: Solid, t: Town, hole: Face | null, wall: T.Color, base: T.Color | null) {
  for (const w of t.walls) {
    const side = (a: Point, b: Point, low: number, high: number) => {
      if (base && w.low < 1 && t.ground < t.eave && low < t.ground) {
        s.side(a, b, [low, low], [Math.min(high, t.ground), Math.min(high, t.ground)], base, false)
        if (high <= t.ground) return
        low = t.ground
      }
      s.side(a, b, [low, low], [high, high], wall, false)
    }
    const mine = hole && Math.abs((((hole.turn - w.turn) % 360) + 540) % 360 - 180) < 0.5 && Math.abs((hole.x - w.x) * w.out[0] + (hole.z - w.z) * w.out[1]) < 0.3
    // right against another house nobody sees it
    // nor does one see it where the house next to it is taller
    if (!mine && w.low >= t.eave) continue
    if (!mine) { side(w.a, w.b, w.low > 1 ? Math.max(-FOOTING, w.low - 14) : -FOOTING, t.eave); continue }
    const { u, w: gap, h } = doorOf(hole)
    const mid = (hole.x - w.x) * w.along[0] + (hole.z - w.z) * w.along[1] + u
    const at = (k: number): Point => [w.x + w.along[0] * k, w.z + w.along[1] * k]
    // from a to b is to the left
    const [l, r] = [at(mid + gap / 2), at(mid - gap / 2)]
    side(w.a, l, -FOOTING, t.eave)
    side(r, w.b, -FOOTING, t.eave)
    side(l, r, h, t.eave)
    side(l, r, -FOOTING, 0.1)
  }
  if (hole) s.flat(t.outline, () => 0.1, new T.Color('#d6d1c4'))
  for (const [i, w] of t.walls.entries()) if (w.low < t.eave - 1 || t.walls[(i + t.walls.length - 1) % t.walls.length].low < t.eave - 1) s.line([w.a[0], -FOOTING, w.a[1]], [w.a[0], t.eave, w.a[1]])
}

function windows(s: Solid, t: Town, r: Rough, style: Style, skin: Skin, seed: number, glassy: boolean) {
  const roll = dice(seed + 3)
  const [wide, high, step] = style.window
  const busy = (w: Wall, u: number, half: number, y: number) => y < t.ground - 1 && [r.shop, r.door].some((f) => f && f.turn === w.turn && Math.abs((f.x - w.x) * w.out[0] + (f.z - w.z) * w.out[1]) < 0.5 && Math.abs((f.x - w.x) * w.along[0] + (f.z - w.z) * w.along[1] - u) < f.w / 2 + half + 0.4)
  const upper = t.floors > 1 ? (t.eave - t.ground - 1.5) / (t.floors - 1) : 0
  const shutter = style.shutters && new T.Color(pick(style.shutters, seed))
  const ornate = t.floors < TOWER
  // only posts, a band of paint, and now and then a pane right under the roof
  if (t.box) return t.walls.forEach((w) => {
    if (w.low >= t.eave - 4 || w.long < 6) return
    const paint = pick([skin.trim, mix(skin.wall, DARK, 0.3), mix(skin.wall, DARK, 0.18)], seed)
    piece(s, w, 0, Math.max(0, w.low), w.long, 2.6, 0.12, mix(skin.wall, DARK, 0.35))
    if (r.shop?.turn !== w.turn) piece(s, w, 0, t.eave - 4.4, w.long, 1.5, 0.12, paint)
    const n = Math.min(12, Math.max(1, Math.round(w.long / 24)))
    for (let i = 0; i <= n; i++) {
      const u = (i / n - 0.5) * (w.long - 1.6)
      if (!busy(w, u, 0.8, 0)) block(s, w, u, 0.3, 1.6, 0.6, -2, t.eave - 1.4, skin.wall)
      const m = ((i + 0.5) / n - 0.5) * (w.long - 1.6)
      if (i < n && w.street && t.eave > 14 && r.shop?.turn !== w.turn && (seed + i) % 3) piece(s, w, m, t.eave - 8.2, Math.min(14, w.long / n - 5), 2.6, 0.14, windowPaint(roll()), true)
    }
  })
  for (const w of t.walls) {
    if (w.low >= t.eave - 8 || w.long < 6) continue
    const level = (n: number) => (n ? t.ground + (n - 1) * upper + upper * 0.22 : 3.4)
    if (!ornate || glassy) {
      // one band for a whole floor, and posts in front of all of them
      for (let n = 0; n < t.floors; n++) {
        const y = level(n)
        if (y < w.low || (!n && busy(w, 0, w.long / 2, y))) continue
        piece(s, w, 0, y, w.long - 2.4, (n ? upper : t.ground - 4) * (glassy ? 0.78 : 0.56), 0.14, windowPaint(roll()))
      }
      const from = Math.max(w.low, r.shop?.turn === w.turn || w.low < 1 ? t.ground : 0)
      const posts = Math.min(w.street ? 14 : 5, Math.floor(w.long / (glassy ? 7 : 13)))
      for (let i = 1; i < posts; i++) piece(s, w, (i / posts - 0.5) * w.long, from, glassy ? 0.35 : 1.5, t.eave - from - 1, 0.24, glassy ? skin.trim : skin.wall, w.street)
      continue
    }
    const n = Math.floor((w.long - 2) / step)
    if (n < 1) continue
    const gap = (w.long - 2) / n
    // the same floors have a balcony all along the street, as they do where these houses are
    const grand = w.street && !!style.balconies && roll() < style.balconies
    for (let k = 0; k < t.floors; k++) {
      const y = level(k)
      if (y < w.low - 1 || y + 3 > t.eave) continue
      const tall = k ? Math.min(high, upper * 0.66) : Math.min(high, t.ground - 5)
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n - 0.5) * (w.long - 2)
        if (busy(w, u, wide / 2, y)) continue
        const light = windowPaint(roll())
        if (!w.street) { piece(s, w, u, y, wide, tall, 0.1, light, w.low < 1); continue }
        piece(s, w, u, y - 0.35, wide + 0.9, tall + 0.8, 0.1, skin.trim)
        piece(s, w, u, y, wide, tall, 0.2, light, true)
        // nobody can tell from the street what is that high up
        if (k < 6) for (let j = 1; j <= style.bars; j++) { const m = (j / (style.bars + 1) - 0.5) * wide; piece(s, w, u + m, y, 0.16, tall, 0.24, skin.trim) }
        if (shutter && k && gap > wide * 1.9) for (const e of [-1, 1]) piece(s, w, u + e * (wide * 0.75 + 0.35), y - 0.1, wide / 2, tall + 0.2, 0.28, shutter, true)
      }
      if (grand && k && (k === 1 || k === t.floors - 1 || style.balconies! > 0.9)) balcony(s, w, 0, y - 0.5, w.long - 2)
      else if (grand && k) for (let i = k % 2; i < n; i += 2) balcony(s, w, ((i + 0.5) / n - 0.5) * (w.long - 2), y - 0.5, wide + 2)
    }
  }
}
/** A slab with a railing: a few uprights are enough for one to see all of them. */
function balcony(s: Solid, w: Wall, u: number, y: number, wide: number) {
  block(s, w, u, 1.1, wide, 2.2, y - 0.45, y, new T.Color('#d9d0bf'))
  for (const h of [0.5, 3]) piece(s, w, u, y + h, wide, 0.16, 2.1, IRON)
  const n = Math.min(26, Math.max(3, Math.round(wide / 1.1)))
  for (let i = 0; i <= n; i++) piece(s, w, u + (i / n - 0.5) * wide, y, 0.12, 3.1, 2.1, IRON)
}

const top = (s: Solid, q: Point[], y: number, color: T.Color) => { s.flat(q, () => y, color); q.forEach((p, i) => { const n = q[(i + 1) % q.length]; s.line([p[0], y, p[1]], [n[0], y, n[1]]) }) }
/** Slopes from one outline up to a smaller one inside it. */
function slopes(s: Solid, q: Point[], low: number, to: Point[], high: number, color: T.Color) {
  q.forEach((p, i) => {
    const j = (i + 1) % q.length
    const c: Corner[] = [[p[0], low, p[1]], [q[j][0], low, q[j][1]], [to[j][0], high, to[j][1]], [to[i][0], high, to[i][1]]]
    s.triangles([c[0], c[1], c[2], c[0], c[2], c[3]], color)
    s.line(c[0], c[3])
    s.line(c[0], c[1])
  })
}
/** A plain roof that leans in from every side, on whatever outline that is. Says how high it is, or 0 where the outline has no room for one. */
export function hipped(s: Solid, q: Point[], eave: number, color: T.Color): number {
  const around = q.reduce((sum, p, i) => sum + Math.hypot(q[(i + 1) % q.length][0] - p[0], q[(i + 1) % q.length][1] - p[1]), 0)
  const thick = (2 * area(q)) / around
  const deep = [0.92, 0.6, 0.36, 0.2].map((k) => Math.min(30, thick * k)).find((k) => inset(q, k)?.length === q.length)
  if (!deep) return 0
  const cap = inset(q, deep)!
  const high = eave + deep * 0.36
  slopes(s, q, eave, cap, high, color)
  top(s, cap, high, color)
  return high
}
/** The roof, and how high it ends. */
function roof(s: Solid, t: Town, style: Style, skin: Skin, seed: number): { high: number; flat: Point[] } {
  const q = t.outline
  const cover = skin.roof
  const kind = t.floors >= style.flatFrom ? 'parapet' : style.roof
  const size = area(q)
  const thick = (2 * size) / t.walls.reduce((sum, w) => sum + w.long, 0)
  if (kind === 'gable' && q.length === 4 && thick < 26) {
    // the gable is on the shorter one of the sides at a street
    const front = t.walls.map((w, i) => ({ w, i })).filter((o) => o.w.low < t.eave - 4).sort((a, b) => +b.w.street - +a.w.street || a.w.long - b.w.long)[0] ?? { w: t.walls[0], i: 0 }
    const [a, b, c, d] = [0, 1, 2, 3].map((k) => q[(front.i + k) % 4])
    const rise = Math.min(15, front.w.long * 0.5)
    const [m, n]: Point[] = [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2]]
    const at = ([x, z]: Point, y: number): Corner => [x, y, z]
    for (const [p, o] of [[b, c], [d, a]]) { const [e, f] = p === b ? [n, m] : [m, n]; s.triangles([at(p, t.eave), at(o, t.eave), at(e, t.eave + rise), at(p, t.eave), at(e, t.eave + rise), at(f, t.eave + rise)], cover); s.line(at(p, t.eave), at(o, t.eave)) }
    s.triangles([at(c, t.eave), at(d, t.eave), at(n, t.eave + rise)], skin.wall)
    s.line(at(c, t.eave), at(n, t.eave + rise), at(d, t.eave))
    s.line(at(m, t.eave + rise), at(n, t.eave + rise))
    // steps, a bell or a plain point
    const shape = pick([0, 0, 1, 2], `g${seed}`)
    const rows = shape === 0 ? 5 : shape === 1 ? 3 : 1
    if (shape < 2) for (let k = 0; k < rows; k++) {
      const [lo, hi] = [t.eave + ((rise + 2) * k) / rows, t.eave + ((rise + 2) * (k + 1)) / rows]
      const wide = front.w.long * (shape ? [1, 0.62, 0.34][k] : 1 - k / rows)
      block(s, front.w, 0, -0.4, wide, 1.2, lo, hi, skin.wall)
      block(s, front.w, 0, -0.35, wide + 0.4, 1.5, hi, hi + 0.4, skin.trim)
    } else s.triangles([at(a, t.eave), at(b, t.eave), at(m, t.eave + rise)], skin.wall)
    piece(s, front.w, 0, t.eave + rise * 0.16, 2.8, 4, 0.34, windowPaint(0.6), true)
    if (style.extras.includes('hoist')) { block(s, front.w, 0, 1.6, 0.5, 3.4, t.eave + rise * 0.72, t.eave + rise * 0.72 + 0.5, DARK); s.line(at(turned(front.w.x, front.w.z, front.w.turn, [0, 3]), t.eave + rise * 0.72), at(turned(front.w.x, front.w.z, front.w.turn, [0, 3]), t.eave + rise * 0.3)) }
    return { high: t.eave + rise, flat: [m, n] }
  }
  if (kind === 'mansard') {
    const [first, second] = [inset(q, Math.min(4, thick * 0.2)), inset(q, Math.min(10, thick * 0.42))]
    if (first) {
      slopes(s, q, t.eave, first, t.eave + 10, cover)
      const cap = second && second.length === first.length ? second : null
      if (cap) slopes(s, first, t.eave + 10, cap, t.eave + 12.4, cover)
      top(s, cap ?? first, t.eave + (cap ? 12.4 : 10), cover)
      for (const w of t.walls) if (w.street) {
        const n = Math.floor((w.long - 5) / style.window[2])
        for (let i = 0; i < n; i++) {
          const u = ((i + 0.5) / n - 0.5) * (w.long - 4)
          block(s, w, u, -2.6, 4.2, 4, t.eave + 1.4, t.eave + 7.4, skin.trim)
          piece(s, w, u, t.eave + 2, 2.8, 4.6, -0.5, windowPaint(dice(seed + i)()), true)
        }
      }
      return { high: t.eave + (cap ? 12.4 : 10), flat: cap ?? first }
    }
  }
  if (kind === 'hip' || kind === 'gable') {
    const over = q.map((p, i) => { const w = [t.walls[(i + q.length - 1) % q.length], t.walls[i]]; const by = w.map((o) => (o.low > 1 ? 0 : 1.5)); return [p[0] + w[0].out[0] * by[0] + w[1].out[0] * by[1], p[1] + w[0].out[1] * by[0] + w[1].out[1] * by[1]] as Point })
    const deep = Math.min(26, thick * 0.92)
    const cap = inset(q, deep) ?? inset(q, deep * 0.6) ?? inset(q, deep * 0.3)
    if (cap) {
      const by = Math.hypot(cap[0][0] - q[0][0], cap[0][1] - q[0][1]) * 0.7
      const high = t.eave + Math.min(12, Math.max(2, by * 0.42))
      slopes(s, over, t.eave - 0.4, cap, high, cover)
      top(s, cap, high, cover)
      return { high, flat: cap }
    }
  }
  s.flat(q, () => t.eave - 1.2, cover)
  for (const w of t.walls) s.line([w.a[0], t.eave, w.a[1]], [w.b[0], t.eave, w.b[1]])
  return { high: t.eave - 1.2, flat: q }
}
function extras(s: Solid, t: Town, style: Style, skin: Skin, seed: number, on: { high: number; flat: Point[] }) {
  const roll = dice(seed + 17)
  const [mx, mz] = on.flat.reduce(([x, z], p) => [x + p[0] / on.flat.length, z + p[1] / on.flat.length], [0, 0])
  const spot = (k: number): Point => { const p = on.flat[Math.floor(roll() * on.flat.length)]; return [mx + (p[0] - mx) * k, mz + (p[1] - mz) * k] }
  const turn = t.walls[0].turn
  const box = ([x, z]: Point, w: number, d: number, low: number, high: number, color: T.Color, inked = true) => s.prism(rect(-w / 2, -d / 2, w, d).map((p) => turned(x, z, turn, p)), low, high, color, color, inked)
  const size = area(t.outline)
  if (style.extras.includes('chimneys') && t.floors < TOWER) for (let n = 1 + Math.min(3, Math.floor(size / 2500)); n > 0; n--) {
    const at = spot(0.72)
    box(at, 3.4, 2, on.high - 5, on.high + 4.4, skin.wall)
    for (const u of [-0.9, 0.9]) box(turned(at[0], at[1], turn, [u, 0]), 0.8, 0.8, on.high + 4.4, on.high + 5.8, new T.Color('#b8694a'), false)
  }
  if (style.extras.includes('boxes') && size > 1200) for (let n = 1 + Math.min(4, Math.floor(size / 6000)); n > 0; n--) box(spot(0.6 * roll()), 6 + roll() * 5, 5 + roll() * 4, on.high, on.high + 3.4 + roll() * 3, new T.Color('#b9bcbc'))
  if (style.extras.includes('tank') && t.floors > 4 && t.floors < 26 && size > 1500 && roll() < 0.6) {
    const [x, z] = spot(0.45)
    const wood = made('planks', '#8a6a4c', { wear: 2 })
    for (const [u, v] of [[-2.6, -2.6], [2.6, -2.6], [2.6, 2.6], [-2.6, 2.6]]) box([x + u, z + v], 0.5, 0.5, on.high, on.high + 9, DARK, false)
    s.add(new T.CylinderGeometry(4.4, 4.4, 9, 12).translate(x, on.high + 13.5, z), wood, 60)
    s.add(new T.ConeGeometry(4.9, 3, 12).translate(x, on.high + 19.5, z), DARK, 60)
  }
  if (style.extras.includes('plants') && t.floors < 8) for (const w of t.walls) if (w.street && roll() < 0.35) for (let i = 0; i < Math.min(6, w.long / 14); i++) {
    const u = (roll() - 0.5) * (w.long - 6)
    const y = t.ground + 0.4
    if (t.floors > 1) { block(s, w, u, 0.6, 3.4, 0.9, y, y + 0.8, new T.Color('#b8694a')); block(s, w, u, 0.7, 3.2, 1, y + 0.8, y + 1.7, new T.Color('#6f9a48'), false) }
  }
  // down the front from floor to floor, and the last piece hangs over whoever walks by
  if (style.extras.includes('escape') && t.floors > 3 && t.floors < 9) {
    const w = t.walls.filter((o) => o.street && o.long > 18).sort((p, q) => q.long - p.long)[0]
    const each = (t.eave - t.ground - 1.5) / (t.floors - 1)
    if (w && roll() < 0.75) {
      const u = (roll() < 0.5 ? -1 : 1) * Math.min(w.long / 2 - 8, w.long * 0.22)
      const at = (a: number, v: number, y: number): Corner => { const [x, z] = turned(w.x, w.z, w.turn, [a, v]); return [x, y, z] }
      for (let k = 1; k < t.floors; k++) {
        const y = t.ground + (k - 1) * each + 1.2
        block(s, w, u, 1.7, 12, 3.2, y - 0.25, y, IRON)
        for (const h of [1.6, 3.1]) piece(s, w, u, y + h, 12, 0.16, 3.2, IRON)
        for (let i = 0; i <= 6; i++) piece(s, w, u + (i / 6 - 0.5) * 12, y, 0.13, 3.2, 3.2, IRON)
        if (k + 1 < t.floors) {
          const e = k % 2 ? 1 : -1
          for (const v of [1.2, 2.4]) { const [p, q] = [at(u - e * 4.4, v, y), at(u + e * 4.4, v, y + each)]; const up = (c: Corner): Corner => [c[0], c[1] + 0.35, c[2]]; s.triangles([p, q, up(q), p, up(q), up(p)], IRON) }
          for (let i = 1; i < 8; i++) s.line(at(u + e * (i / 4 - 1) * 4.4, 1.2, y + (each * i) / 8), at(u + e * (i / 4 - 1) * 4.4, 2.4, y + (each * i) / 8))
        }
      }
    }
  }
}
function door(s: Solid, f: Face, skin: Skin, seed: number) {
  const [x, z] = [f.x, f.z]
  const w = { x, z, turn: f.turn, along: turned(0, 0, f.turn, [1, 0]), out: turned(0, 0, f.turn, [0, 1]) }
  piece(s, w, 0, 0, f.w + 1.4, f.y + f.h + 1, 0.14, skin.trim, true)
  piece(s, w, 0, 0.3, f.w, f.h - 1.3, 0.26, made('wood', pick(DOORS, seed + 2)), true)
  piece(s, w, 0, f.h - 0.9, f.w, 1.5, 0.26, windowPaint(0.3), true)
  block(s, w, 0, 0.9, f.w + 1.2, 1.8, -2, 0.35, skin.trim)
}

/** All of a town house. glassy: for an office that has more window than wall. bare: without a roof, as something else goes on top. */
export function townhouse(s: Solid, b: { id: number }, r: Rough, paints: Paints, { hole, glassy = false, bare = false, stone = false }: { hole: Face | null; glassy?: boolean; bare?: boolean; stone?: boolean }) {
  const t = r.town!
  const style = STYLES[t.look]
  const skin = skinOf(t.look, paints)
  if (stone) skin.wall = made('ashlar', mix(new T.Color(paints.wall), new T.Color('#e0d3b8'), 0.6), { wear: 1, size: 1.5 })
  const seed = Math.abs(b.id % 99991)
  // red houses in London and New York stand on something paler
  const base = style.ground && t.floors > 1 && !stone && pick([1, 1, 0], `f${seed}`) ? made('ashlar', style.ground, { size: 1.5 }) : null
  walls(s, t, hole, skin.wall, base)
  windows(s, t, r, style, skin, seed, glassy)
  for (const w of t.walls) {
    if (w.low >= t.eave - 2 || w.long < 4) continue
    if (w.street || w.low < 1) ledge(s, w, t.eave - style.cornice[0], t.eave + 0.05, style.cornice[1], skin.trim)
    if (style.belt && w.street && t.floors > 1) ledge(s, w, t.ground - 0.1, t.ground + 0.7, 0.4, skin.trim)
  }
  if (r.door && !r.town?.is?.match(/^(warehouse|parking|hangar)$/)) door(s, r.door, skin, seed)
  const on = bare ? { high: t.eave, flat: t.outline } : roof(s, t, style, skin, seed)
  if (!bare) extras(s, t, style, skin, seed, on)
  return { skin, high: on.high }
}
/**
 * What is left of something: walls that end anywhere, stumps of columns, and the lines where the rooms were. The solids are as low as they
 * are, so that one climbs over some of it.
 */
export function ruinOf(outline: Point[], id: number): { pieces: { outline: Point[]; high: number }[]; stumps: { at: Point; r: number; high: number }[] } {
  const roll = dice(id + 5)
  const pieces: { outline: Point[]; high: number }[] = []
  const stumps: { at: Point; r: number; high: number }[] = []
  const size = area(outline)
  const most = Math.min(15, 4 + Math.sqrt(Math.abs(size)) * 0.09)
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (long < 2) return
    const [dx, dz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
    let high = roll() * most
    for (let u = 0; u < long; ) {
      const l = Math.min(long - u, 3 + roll() * 7)
      // it falls off a bit at a time, and now and then all of it is gone
      high = roll() < 0.12 ? roll() * most : Math.max(0.5, Math.min(most, high + (roll() - 0.55) * 3.4))
      if (roll() > 0.14) pieces.push({ outline: [[a[0] + dx * u, a[1] + dz * u], [a[0] + dx * (u + l), a[1] + dz * (u + l)], [a[0] + dx * (u + l) - dz * 2.2, a[1] + dz * (u + l) + dx * 2.2], [a[0] + dx * u - dz * 2.2, a[1] + dz * u + dx * 2.2]], high })
      u += l
    }
  })
  const inner = size > 1800 && inset(outline, 11)
  if (inner) inner.forEach((a, i) => {
    const b = inner[(i + 1) % inner.length]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    for (let u = 6; u < long - 3 && stumps.length < 24; u += 11) if (roll() < 0.6) stumps.push({ at: [a[0] + ((b[0] - a[0]) * u) / long, a[1] + ((b[1] - a[1]) * u) / long], r: 1.2, high: roll() < 0.2 ? 9 + roll() * 9 : 0.8 + roll() * 3 })
  })
  return { pieces, stumps }
}
const RUBBLE: Partial<Record<Town['look'], string>> = { rome: '#b98f6c', south: '#cdb48c', london: '#a39d90', paris: '#cbbd9e', central: '#a89c8c', tokyo: '#9b9a92' }
export function ruin(s: Solid, outline: Point[], id: number, look: Town['look']) {
  const { pieces, stumps } = ruinOf(outline, id)
  const color = RUBBLE[look] ?? '#b3a68f'
  // brick where the Romans were, and whatever lay around elsewhere
  const stone = made(look === 'rome' && id % 3 ? 'brick' : 'rubble', color, { wear: 3, size: look === 'rome' && id % 3 ? 1.5 : 1 })
  const pale = made('ashlar', '#d8cbb0', { wear: 3 })
  for (const p of pieces) s.prism(p.outline, -6, p.high, stone)
  for (const { at: [x, z], r, high } of stumps) {
    s.prism(rect(x - r * 1.3, z - r * 1.3, r * 2.6, r * 2.6), -3, 0.5, pale)
    s.add(new T.CylinderGeometry(r * 0.9, r, high, 10).translate(x, 0.5 + high / 2, z), pale, 60)
  }
}
