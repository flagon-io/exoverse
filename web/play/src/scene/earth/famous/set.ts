/**
 * Rooms inside of famous places, as a stage set: they have a light of their own, painted on, whatever hour it is outside. Their plans are in
 * rules/places/sites.ts, so that what one sees and what one bumps into is the same wall.
 */
import * as T from 'three'
import { inside } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { type Room, sides } from '@/rules/places/sites'
import { still } from '@/scene/earth/land'
import { type Corner, facesOf, type Mesh, pen, Solid } from '@/engine/paint/solid'

const { abs, sin, cos, PI, max, min } = Math
export const paint = (c: T.ColorRepresentation) => new T.Color(c)
/** What the light in a room does to its colors: what is lit, what is in the shade, and the same from some height on. */
export type Mood = { lit: string; shade: string; from?: number; above?: string }
const DAY: Mood = { lit: '#ffffff', shade: '#b9a9b8' }

/** A solid that knows in which light each part of it stands. */
export class Stage {
  s = new Solid()
  private moods: [from: number, mood: Mood, plain: boolean][] = []
  /** Whatever comes next stands in this light. plain: it shines by itself, and is as bright as it is painted. */
  light(mood: Mood = DAY, plain = false) { this.moods.push([this.s.size, mood, plain]); return this }
  box(x: number, z: number, w: number, d: number, low: number, high: number, c: T.ColorRepresentation) { this.s.add(new T.BoxGeometry(w, high - low, d).translate(x, (low + high) / 2, z), paint(c), 30) }
  drum(x: number, z: number, r: number, low: number, high: number, c: T.ColorRepresentation, n = 16, top = r) { this.s.add(new T.CylinderGeometry(top, r, high - low, n).translate(x, (low + high) / 2, z), paint(c), 40) }
  ball(x: number, y: number, z: number, r: number, c: T.ColorRepresentation, [a, b, d]: Corner = [1, 1, 1]) { this.s.add(new T.SphereGeometry(r, 12, 8).scale(a, b, d).translate(x, y, z), paint(c), 80) }
  quad(a: Corner, b: Corner, c: Corner, d: Corner, color: T.ColorRepresentation, inked = false) { this.s.triangles([a, b, c, a, c, d], paint(color)); if (inked) this.s.line(a, b, c, d, a) }
  /** A flat shape on a floor. */
  floor(outline: Point[], y: number, c: T.ColorRepresentation, inked = true) { this.s.flat(outline, () => y, paint(c)); if (inked) this.s.line(...[...outline, outline[0]].map(([x, z]): Corner => [x, y, z])) }
  round(x: number, z: number, r: number, y: number, c: T.ColorRepresentation, n = 28, inked = true) { this.floor(Array.from({ length: n }, (_, i): Point => [x + cos((i / n) * PI * 2) * r, z + sin((i / n) * PI * 2) * r]), y, c, inked) }

  /** The four walls of a room, or eight, with a dado, a line of trim and frames around the ways through. */
  room(r: Room, look: { wall: string; foot?: string; trim: string; floor?: string; ceiling?: string; dado?: number; top?: number; upper?: string; bare?: number[] }) {
    const top = look.top ?? r.high
    const dado = look.dado ?? 3.2
    const bands: [number, number, string][] = [[0, dado, look.foot ?? look.wall], [dado, top * 0.86, look.wall], [top * 0.86, top, look.upper ?? look.wall]]
    sides(r).forEach(({ a, u, v, out, long, gaps }, n) => {
      if (look.bare?.includes(n)) return
      const at = (l: number, y: number, d = 0): Corner => [a[0] + u * l - out[0] * d, r.y + y, a[1] + v * l - out[1] * d]
      const piece = (from: number, to: number, low: number, high: number) => { for (const [p, q, c] of bands) { const [y0, y1] = [max(p, low), min(q, high)]; if (y1 > y0 && to > from + 0.02) this.quad(at(from, y0), at(to, y0), at(to, y1), at(from, y1), c) } }
      let last = 0
      for (const g of gaps) {
        piece(last, g.from, 0, top)
        piece(g.from, g.to, g.top, top)
        // a frame, and how thick the wall is
        const w = min(1, (g.to - g.from) * 0.09)
        for (const [p, q, lo, hi] of [[g.from - w, g.from, 0, g.top + w], [g.to, g.to + w, 0, g.top + w], [g.from, g.to, g.top, g.top + w]]) {
          if (p < -0.01 || q > long + 0.01) continue
          this.quad(at(p, lo, 0.25), at(q, lo, 0.25), at(q, hi, 0.25), at(p, hi, 0.25), look.trim, true)
          this.quad(at(p, lo), at(p, lo, 0.25), at(p, hi, 0.25), at(p, hi), look.trim)
          this.quad(at(q, lo), at(q, lo, 0.25), at(q, hi, 0.25), at(q, hi), look.trim)
        }
        last = g.to
      }
      piece(last, long, 0, top)
      // skirting, a rail and a cornice, broken where one walks through
      for (const [y, h, d] of [[0, 0.7, 0.18], [dado, 0.35, 0.22], [top - top * 0.04, top * 0.04, 0.5]]) {
        let from = 0
        for (const g of [...gaps.filter((g) => g.top > y), { from: long, to: long }]) {
          if (g.from > from) { const [p, q] = [from, g.from]; this.quad(at(p, y, d), at(q, y, d), at(q, y + h, d), at(p, y + h, d), look.trim); this.quad(at(p, y + h, d), at(q, y + h, d), at(q, y + h), at(p, y + h), look.trim); this.quad(at(p, y, d), at(q, y, d), at(q, y), at(p, y), look.trim); this.s.line(at(p, y, d), at(q, y, d)); this.s.line(at(p, y + h, d), at(q, y + h, d)) }
          from = g.to
        }
      }
      const b = sides(r)[(n + 1) % r.outline.length]
      if (abs(u * b.v - v * b.u) > 0.5) this.s.line(at(long, 0), at(long, top))
    })
    if (look.floor) this.floor(r.outline, r.y + 0.04, look.floor, false)
    if (look.ceiling) this.s.flat(r.outline, () => r.y + top, paint(look.ceiling), true)
  }
  /** How thick a wall is where one walks through it: what is under one's feet there, over one's head, and on both sides. */
  through([x0, x1]: Point, [z0, z1]: Point, y: number, top: number, c: string, block: (x: number, z: number, w: number, d: number, low: number, high: number) => void) {
    const [x, z, w, d] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0]
    // the rooms have a floor of their own, and between two of them there is none
    block(x, z, w + 0.4, d + 0.4, y - 1, y)
    block(x, z, w, d, y + top, y + top + 0.6)
    this.box(x, z, w, d, y - 0.3, y + 0.05, c)
    this.box(x, z, w, d, y + top, y + top + 0.3, c)
    for (const e of [0, 1]) w < d ? this.box(x, e ? z1 + 0.1 : z0 - 0.1, w, 0.2, y, y + top, c) : this.box(e ? x1 + 0.1 : x0 - 0.1, z, 0.2, d, y, y + top, c)
  }
  /** A picture on the ground, one color per tile. Only what lies in the outline. */
  tiles(outline: Point[], y: number, size: number, color: (i: number, j: number) => string) {
    const [xs, zs] = [outline.map((p) => p[0]), outline.map((p) => p[1])]
    for (let i = Math.floor(min(...xs) / size); i * size < max(...xs); i++) for (let j = Math.floor(min(...zs) / size); j * size < max(...zs); j++) {
      const q: Point[] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a * size, b * size])
      if (q.every((p) => inside(outline, (p[0] * 98 + (i + 0.5) * size * 2) / 100, (p[1] * 98 + (j + 0.5) * size * 2) / 100))) this.quad(...(q.map(([x, z]): Corner => [x, y, z]) as [Corner, Corner, Corner, Corner]), color(i, j))
    }
  }
  /** Puts the light on it. */
  mesh(): Mesh {
    const m = this.s.arrays()
    const all = this.moods.length ? this.moods : [[0, DAY, false] as [number, Mood, boolean]]
    const c = new T.Color()
    const tint = all.map(([, o]) => ({ lit: paint(o.lit), shade: paint(o.shade), above: o.above ? paint(o.above) : null }))
    let k = 0
    for (let t = 0; t < m.points.length / 9; t++) {
      while (k + 1 < all.length && all[k + 1][0] <= t) k++
      const [, mood, plain] = all[k]
      if (plain) continue
      const o = t * 9
      const n = [0, 1, 2].map((i) => (m.normals[o + i] + m.normals[o + 3 + i] + m.normals[o + 6 + i]) / 3)
      // from above, more from the front than from the sides; in three steps, as everything here
      const much = n[1] > 0.6 ? 1 : n[1] < -0.6 ? 0.1 : 0.42 + 0.3 * n[1] + (abs(n[2]) > 0.72 ? 0.34 : abs(n[0]) > 0.94 ? 0 : 0.17)
      const tone = Math.round(max(0, min(1, much)) * 4) / 4
      const high = mood.from !== undefined && (m.points[o + 1] + m.points[o + 4] + m.points[o + 7]) / 3 > mood.from
      c.copy(tint[k].shade).lerp(tint[k].lit, tone)
      if (high) c.multiply(tint[k].above!)
      for (let i = 0; i < 9; i += 3) { m.colors[o + i] *= c.r; m.colors[o + i + 1] *= c.g; m.colors[o + i + 2] *= c.b }
    }
    return m
  }
  /** Ready to be put somewhere. */
  built() {
    const m = this.mesh()
    const faces = new T.Mesh(facesOf(m), still(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false })))
    const ink = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(m.edges, 3)), still(pen(0.8)))
    ink.raycast = () => {}
    faces.userData.count = m.points.length / 9
    return new T.Group().add(faces, ink)
  }
}

/** So that a stage can be handed to whatever draws with rings: see corinthian. */
export const adder = (q: Stage) => ({
  s: q.s,
  loft(rings: Corner[][], color: T.Color, inked = true) {
    for (let j = 0; j + 1 < rings.length; j++) {
      const closed = rings[j].length > 6
      for (let i = 0; i < rings[j].length - +!closed; i++) { const n = (i + 1) % rings[j].length; const [a, b, c, d] = [rings[j][i], rings[j][n], rings[j + 1][n], rings[j + 1][i]]; q.s.triangles([a, b, c, a, c, d], color); if (inked) q.s.line(a, d) }
    }
  },
})
/** A Corinthian column: a base, a shaft that narrows, and leaves in two rows under a square with its corners pulled out. */
export function corinthian(add: { loft: (rings: Corner[][], color: T.Color, inked?: boolean) => void; s: Solid }, x: number, z: number, r: number, low: number, high: number, shaft: T.Color, stone: T.Color, n = 14) {
  const ring = (q: number, y: number, m = n): Corner[] => Array.from({ length: m }, (_, i): Corner => [x + cos((i / m) * PI * 2) * q, y, z + sin((i / m) * PI * 2) * q])
  const [h, cap] = [high - low, r * 2.4]
  add.s.add(new T.BoxGeometry(r * 2.7, r * 0.45, r * 2.7).translate(x, low + r * 0.225, z), stone, 30)
  add.loft([ring(r * 1.3, low + r * 0.45, 10), ring(r * 1.3, low + r * 0.75, 10), ring(r * 1.05, low + r, 10)], stone, false)
  add.loft([ring(r, low + r), ring(r * 0.98, low + h * 0.4), ring(r * 0.86, high - cap)], shaft, false)
  add.s.line(...ring(r * 0.88, high - cap), ring(r * 0.88, high - cap)[0])
  add.loft([ring(r * 0.86, high - cap, 8), ring(r * 0.95, high - cap * 0.5, 8), ring(r * 1.3, high - r * 0.35, 8)], stone, false)
  // leaves that bend over
  for (const [row, m, y, o] of [[0, 8, 0.02, 0], [1, 8, 0.36, 0.5]] as const) for (let i = 0; i < m; i++) {
    const a = ((i + o) / m) * PI * 2
    const at = (w: number, out: number, up: number): Corner => [x + cos(a) * r * out - sin(a) * w * r, high - cap + cap * (y + up), z + sin(a) * r * out + cos(a) * w * r]
    const [b0, b1, m0, m1, tip] = [at(-0.3, 0.92, 0), at(0.3, 0.92, 0), at(-0.34, 1.08, 0.3), at(0.34, 1.08, 0.3), at(0, 1.42 + row * 0.12, 0.34)]
    add.s.triangles([b0, b1, m1, b0, m1, m0, m0, m1, tip], stone)
    add.s.line(b0, m0, tip, m1, b1)
  }
  add.s.add(new T.BoxGeometry(r * 2.7, r * 0.36, r * 2.7).translate(x, high - r * 0.18, z), stone, 30)
}
