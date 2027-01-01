/** Somebody who builds in rings and rows: walls with arches in them, vaults, floors and stairs, and with each of them what one bumps into. Every wall is given by its four corners on the plan, so it can bend around an arena in straight pieces. */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import type { Kit } from '@/scene/earth/landmarks'
import type { Corner } from '@/engine/paint/solid'

const { cos, sin, PI, hypot, min, max } = Math
/** A foot of a wall: its outer side from a to b, and its inner side from c to d, the same way along. */
export type Foot = [a: Point, b: Point, c: Point, d: Point]
/** A way through a wall. at: where its middle is, from 0 to 1. half: half as wide as it is, in feet. foot: where it begins. spring: where the arch begins, and up how high that is. */
export type Hole = { at?: number; half: number; foot: number; spring: number; up: number }
export type Coat = { front?: T.Color; back?: T.Color; jamb: T.Color; top?: T.Color; ends?: T.Color; /** A plain course on top, a hand wider than the wall. */ cope?: T.Color }
const mix = (p: Point, q: Point, f: number): Point => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]
const up = (p: Point, y: number): Corner => [p[0], y, p[1]]
export const middle = (q: Point[]): Point => [q.reduce((s, p) => s + p[0], 0) / q.length, q.reduce((s, p) => s + p[1], 0) / q.length]

export class Mason {
  constructor(public k: Kit) {}
  /** A face that stands or leans between two spots. */
  face(p: Point, q: Point, [p0, q0]: [number, number], [p1, q1]: [number, number], c: T.Color, inked = false) { this.k.quad(up(p, p0), up(q, q0), up(q, q1), up(p, p1), c, inked) }
  /** Something level. Faces look at the light, or whatever keeps shadows off them pushes them into their own. */
  flat(q: Point[], y: number, c: T.Color, down = false) {
    if (q.length !== 4) return this.k.s.flat(q, () => y, c, down)
    const [a, b, , d] = q
    this.k.quad(...((((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0) === !down ? [q[3], q[2], q[1], q[0]] : q).map((p) => up(p, y)) as [Corner, Corner, Corner, Corner]), c)
  }
  /** A face that is sure to look one way on the plan. */
  toward(p: Point, q: Point, low: number, high: number, c: T.Color, [x, z]: Point, inked = false) {
    const good = -(q[1] - p[1]) * x + (q[0] - p[0]) * z > 0
    if (good) this.face(p, q, [low, low], [high, high], c, inked)
    else this.face(q, p, [low, low], [high, high], c, inked)
  }
  floor(q: Point[], y: number, c: T.Color, thick = 1.4) { this.flat(q, y, c); this.k.solid(q, y - thick, y) }
  /** A wall, with a way through it or none. arc: in how many pieces its arch is drawn. */
  wall([a, b, c, d]: Foot, y0: number, y1: number, hole: Hole | null, coat: Coat, o: { arc?: number; solid?: boolean; inked?: boolean } = {}) {
    if (y1 - y0 < 0.02) return
    const { k } = this
    const solid = o.solid ?? true
    const long = hypot(b[0] - a[0], b[1] - a[1])
    const sides: [Point, Point, T.Color | undefined, boolean][] = [[a, b, coat.front, true], [c, d, coat.back, false]]
    const strip = (f0: number, f1: number, low: number, high: number) => {
      if (f1 - f0 < 1e-4 || high - low < 0.01) return
      for (const [p, q, color, front] of sides) if (color) { const [u, v] = front ? [mix(p, q, f1), mix(p, q, f0)] : [mix(p, q, f0), mix(p, q, f1)]; k.quad(up(u, low), up(v, low), up(v, high), up(u, high), color) }
      if (solid) k.solid([mix(a, b, f0), mix(a, b, f1), mix(c, d, f1), mix(c, d, f0)], low, high)
    }
    if (coat.top) { this.flat([a, b, d, c], y1, coat.top); if (o.inked) k.s.line(up(a, y1), up(b, y1)), k.s.line(up(c, y1), up(d, y1)) }
    if (coat.cope) this.cope([a, b, c, d], y1, coat.cope)
    if (coat.ends) { this.face(a, c, [y0, y0], [y1, y1], coat.ends); this.face(d, b, [y0, y0], [y1, y1], coat.ends) }
    if (!hole) return strip(0, 1, y0, y1)
    const [mid, h] = [hole.at ?? 0.5, hole.half / long]
    const [f0, f1] = [mid - h, mid + h]
    strip(0, f0, y0, y1)
    strip(f1, 1, y0, y1)
    if (hole.foot > y0) { strip(f0, f1, y0, hole.foot); this.flat([mix(a, b, f0), mix(a, b, f1), mix(c, d, f1), mix(c, d, f0)], hole.foot, coat.jamb) }
    const [j0, j1] = [[hole.foot, hole.foot], [hole.spring, hole.spring]] as [[number, number], [number, number]]
    this.face(mix(c, d, f0), mix(a, b, f0), j0, j1, coat.jamb)
    this.face(mix(a, b, f1), mix(c, d, f1), j0, j1, coat.jamb)
    const n = o.arc ?? 8
    const on = (i: number): [number, number] => [mid - cos((i / n) * PI) * h, hole.spring + sin((i / n) * PI) * hole.up]
    for (let i = 0; i < n; i++) {
      const [[g0, h0], [g1, h1]] = [on(i), on(i + 1)]
      const [p0, p1, q0, q1] = [mix(a, b, g0), mix(a, b, g1), mix(c, d, g0), mix(c, d, g1)]
      if (coat.front) k.s.triangles([up(p1, h1), up(p0, h0), up(p0, y1), up(p1, h1), up(p0, y1), up(p1, y1)], coat.front)
      if (coat.back) k.s.triangles([up(q0, h0), up(q1, h1), up(q1, y1), up(q0, h0), up(q1, y1), up(q0, y1)], coat.back)
      k.quad(up(p0, h0), up(p1, h1), up(q1, h1), up(q0, h0), coat.jamb)
    }
    if (solid) k.solid([mix(a, b, f0), mix(a, b, f1), mix(c, d, f1), mix(c, d, f0)], hole.spring + hole.up * 0.62, y1)
    if (o.inked !== false) for (const [p, q, color] of sides) if (color) k.s.line(up(mix(p, q, f0), hole.foot), ...Array.from({ length: n + 1 }, (_, i): Corner => up(mix(p, q, on(i)[0]), on(i)[1])), up(mix(p, q, f1), hole.foot))
  }
  /** Flat stones that lie on a wall and keep the rain out of it: as wide as it is, and a little more. */
  cope([a, b, c, d]: Foot, y: number, color: T.Color, over = 0.18, high = 0.5) {
    const out = (p: Point, q: Point): Point => { const l = hypot(p[0] - q[0], p[1] - q[1]) || 1; return [p[0] + ((p[0] - q[0]) / l) * over, p[1] + ((p[1] - q[1]) / l) * over] }
    const l = hypot(b[0] - a[0], b[1] - a[1]) || 1
    const [ex, ez] = [((b[0] - a[0]) / l) * 0.05, ((b[1] - a[1]) / l) * 0.05]
    const shift = ([x, z]: Point, s: number): Point => [x + ex * s, z + ez * s]
    // a finger longer too, or its end would lie in that of the wall
    const q = [shift(out(a, c), -1), shift(out(b, d), 1), shift(out(d, b), 1), shift(out(c, a), -1)]
    const turn = q.reduce((s, p, i) => { const n = q[(i + 1) % 4]; return s + p[0] * n[1] - n[0] * p[1] }, 0)
    this.k.s.prism(turn > 0 ? q : q.toReversed(), y - high, y + 0.02, color)
  }
  /** A course that sticks out of the outer side of a wall. */
  band([a, b]: Foot, low: number, high: number, out: number, c: T.Color) {
    const l = hypot(b[0] - a[0], b[1] - a[1])
    const [nx, nz] = [((b[1] - a[1]) / l) * out, (-(b[0] - a[0]) / l) * out]
    const [p, q]: Point[] = [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz]]
    this.k.quad(up(q, low), up(p, low), up(p, high), up(q, high), c)
    this.k.quad(up(q, high), up(p, high), up(a, high), up(b, high), c)
    this.k.quad(up(b, low), up(a, low), up(p, low), up(q, low), c)
    this.k.s.line(up(p, low), up(q, low)); this.k.s.line(up(p, high), up(q, high))
  }
  /** Stones around an arch, a hand in front of the wall. */
  ring([a, b]: Foot, hole: Hole, wide: number, out: number, c: T.Color, many = 9, key = c) {
    const long = hypot(b[0] - a[0], b[1] - a[1])
    const [nx, nz] = [(b[1] - a[1]) / long, -(b[0] - a[0]) / long]
    const at = (g: number, r: number, off: number): Corner => { const p = mix(a, b, (hole.at ?? 0.5) - (cos(g) * r) / long); return [p[0] + nx * off, hole.spring + sin(g) * r * (hole.up / hole.half), p[1] + nz * off] }
    for (let i = 0; i < many; i++) {
      const top = i === (many - 1) / 2
      const [g0, g1] = [(i / many) * PI, ((i + 1) / many) * PI]
      const [r0, r1, o] = [hole.half, hole.half + wide * (top ? 1.25 : 1), out * (top ? 1.6 : 1)]
      const color = top ? key : c
      this.k.quad(at(g1, r0, o), at(g0, r0, o), at(g0, r1, o), at(g1, r1, o), color, true)
      this.k.quad(at(g1, r1, o), at(g0, r1, o), at(g0, r1, 0), at(g1, r1, 0), color)
      this.k.quad(at(g1, r0, 0), at(g0, r0, 0), at(g0, r0, o), at(g1, r0, o), color)
    }
  }
  /** A round ceiling from one side to the other: a to b is one of them, c to d the other. y: how high they are at a and b. */
  vault([a, b, c, d]: Foot, [ya, yb]: [number, number], rise: number, color: T.Color, n = 6) {
    const on = (i: number, p: Point, q: Point, y: number): Corner => { const g = (i / n) * PI; return up(mix(p, q, 0.5 - cos(g) * 0.5), y + sin(g) * rise) }
    // seen from below, whichever way around it was given
    const good = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0
    const [p, q, s, t, yp, yq] = good ? [a, b, c, d, ya, yb] : [b, a, d, c, yb, ya]
    for (let i = 0; i < n; i++) this.k.quad(on(i, p, s, yp), on(i, q, t, yq), on(i + 1, q, t, yq), on(i + 1, p, s, yp), color)
  }
  /** Steps from one end to the other: a and c are where they begin, b and d where they end. */
  stairs([a, b, c, d]: Foot, y0: number, y1: number, rise: number, tread: T.Color, riser = tread, thick = 2.4) {
    const n = Math.round(Math.abs(y1 - y0) / rise)
    const each = (y1 - y0) / n
    for (let i = 0; i < n; i++) {
      const [f0, f1] = [i / n, (i + 1) / n]
      const [p0, p1, q0, q1] = [mix(a, b, f0), mix(a, b, f1), mix(c, d, f0), mix(c, d, f1)]
      // one goes up at the beginning of each, and down at its end
      const [y, low, p, q] = each > 0 ? [y0 + each * (i + 1), y0 + each * i, p0, q0] : [y0 + each * i, y0 + each * (i + 1), p1, q1]
      this.flat([p0, p1, q1, q0], y, tread)
      this.toward(p, q, low, y, riser, each > 0 ? [a[0] - b[0], a[1] - b[1]] : [b[0] - a[0], b[1] - a[1]])
      this.k.s.line(up(p, y), up(q, y))
      this.k.solid([p0, p1, q1, q0], min(low, y) - thick, y)
    }
  }
  /** Posts with two bars. gaps: from where to where there is none, in feet. */
  rail(p: Point, q: Point, y: number, c: T.Color, gaps: [number, number][] = [], high = 3.4) {
    const long = hypot(q[0] - p[0], q[1] - p[1])
    let from = 0
    for (const [a, b] of [...gaps, [long, long] as [number, number]]) {
      if (a - from > 0.5) {
        const [u, v] = [mix(p, q, from / long), mix(p, q, a / long)]
        const n = max(1, Math.round((a - from) / 6))
        for (let i = 0; i <= n; i++) { const o = mix(u, v, i / n); this.k.bar(up(o, y), up(o, y + high), 0.28, c) }
        for (const h of [high, high * 0.52]) this.k.bar(up(u, y + h), up(v, y + h), 0.22, c)
        const [nx, nz] = [((v[1] - u[1]) / (a - from)) * 0.15, (-(v[0] - u[0]) / (a - from)) * 0.15]
        this.k.solid([[u[0] + nx, u[1] + nz], [v[0] + nx, v[1] + nz], [v[0] - nx, v[1] - nz], [u[0] - nx, u[1] - nz]], y - 0.2, y + high + 0.6)
      }
      from = b
    }
  }
}
/** What is left of a shape between two lines across x, or across z. */
export function between(q: Point[], axis: 0 | 1, low: number, high: number): Point[] {
  for (const [edge, side] of [[low, 1], [high, -1]] as const) {
    const out: Point[] = []
    q.forEach((p, i) => {
      const n = q[(i + 1) % q.length]
      const [s, t] = [(p[axis] - edge) * side, (n[axis] - edge) * side]
      if (s >= 0) out.push(p)
      if (s >= 0 !== t >= 0) out.push(mix(p, n, s / (s - t)))
    })
    q = out
  }
  return q
}
/** The same number for the same thing, every time: from 0 to 1. */
export const dot = (n: number) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }
