/** Clay: what people, and whoever lives out there, are made of. A few large soft shapes in one color each, with ink only where a sculptor would cut. */
import * as T from 'three'
import type { Corner } from './solid'

let crude = false
/** Makes something with as few faces as it takes to still be whole, for one of hundreds: every lump has fewer sides, and none has a hole. */
export const crudely = <V>(make: () => V): V => { const was = crude; crude = true; try { return make() } finally { crude = was } }
/** So many sides, or fewer. What lies over something else gets as many as that, so that they don't cut through each other. */
export const few = (n: number) => (!crude ? n : n >= 13 ? 10 : n >= 7 ? 6 : n)
const rowsOf = (n: number) => (!crude || n < 5 ? n : Math.max(4, Math.round(n * 0.5)))
/** A slice through something soft: how high it is, half as wide and half as deep as it is, and how far it is off the middle. */
export type Ring = [y: number, w: number, d: number, z?: number, x?: number]
type At = (u: number, v: number) => Corner
const pow = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e
/** Where one is, going around something from its front over its right. soft: 2 is an egg, and at 4 it is nearly a box. */
export const around = (a: number, w: number, d: number, soft: number): [number, number] => [w * pow(Math.sin(a), 2 / soft), -d * pow(Math.cos(a), 2 / soft)]
const shape = (points: number[], index: number[]) => {
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3)).setIndex(index)
  g.computeVertexNormals()
  return g
}
/** A skin over n by m corners. u goes around to the right, v goes up, and shut: it meets itself. */
export function skinOf(n: number, m: number, at: At, shut = true) {
  const [points, index]: [number[], number[]] = [[], []]
  const wide = shut ? n : n + 1
  for (let j = 0; j <= m; j++) for (let i = 0; i < wide; i++) points.push(...at(i / n, j / m))
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const [a, b] = [j * wide + i, j * wide + ((i + 1) % wide)]
    index.push(a, a + wide, b + wide, a, b + wide, b)
  }
  return shape(points, index)
}
const lid = (loop: Corner[], up: boolean) => {
  const mid = [0, 1, 2].map((i) => loop.reduce((s, p) => s + p[i], 0) / loop.length)
  const n = loop.length
  return shape([...loop.flat(), ...mid], loop.flatMap((_, i) => (up ? [i, n, (i + 1) % n] : [i, (i + 1) % n, n])))
}
/** Slices with a skin over them, from the bottom up or from the top down. The same slice twice is an edge. gap: how far it is open in front, to each side in radians, for coats. */
export function loft(rings: Ring[], { soft = 3.2, sides = 18, gap = 0, thick = 0.05, open = false } = {}): T.BufferGeometry[] {
  sides = few(sides)
  const all = rings[0][0] > rings.at(-1)![0] ? rings.toReversed() : rings
  const on = ([y, w, d, z = 0, x = 0]: Ring, u: number, less = 0): Corner => {
    const [p, q] = around(gap + u * (Math.PI * 2 - gap * 2), w - less, d - less, soft)
    return [p + x, y, q + z]
  }
  const runs: Ring[][] = [[all[0]]]
  for (const [i, r] of all.entries()) if (i) { if (r.every((v, k) => v === all[i - 1][k])) runs.push([]); runs.at(-1)!.push(r) }
  const out = runs.filter((r) => r.length > 1).map((r) => skinOf(sides, r.length - 1, (u, v) => on(r[Math.round(v * (r.length - 1))], u), !gap))
  const loop = (r: Ring) => Array.from({ length: sides }, (_, i) => on(r, i / sides))
  if (!gap && !open) out.push(lid(loop(all[0]), false), lid(loop(all.at(-1)!), true))
  if (gap || open) {
    // cloth has two sides, and a hem
    out.push(skinOf(sides, all.length - 1, (u, v) => on(all[Math.round(v * (all.length - 1))], 1 - u, thick), !gap))
    for (const [r, up] of [[all[0], 0], [all.at(-1)!, 1]] as const) out.push(skinOf(sides, 1, (u, v) => on(r, u, v === up ? thick : 0), !gap))
    if (gap) for (const u of [0, 1]) out.push(skinOf(1, all.length - 1, (p, v) => on(all[Math.round(v * (all.length - 1))], u, p === u ? 0 : thick), false))
  }
  return out
}
/** The line around one slice, to be drawn in ink. */
export const hem = ([y, w, d, z = 0, x = 0]: Ring, { soft = 3.2, sides = 18, gap = 0, off = 0.012 } = {}): Corner[] =>
  Array.from({ length: few(sides) + 1 }, (_, i) => { const [p, q] = around(gap + (i / few(sides)) * (Math.PI * 2 - gap * 2), w + off, d + off, soft); return [p + x, y, q + z] })
/** A block with soft edges, by its middle and its whole size. */
export const block = (w: number, h: number, d: number, at: Corner = [0, 0, 0], { soft = 4, bevel = Math.min(w, h, d) * 0.28, sides = 16 } = {}) => {
  const [a, b, k] = [w / 2, d / 2, bevel]
  return loft([[-h / 2, a - k, b - k], [-h / 2 + k * 0.3, a - k * 0.3, b - k * 0.3], [-h / 2 + k, a, b], [h / 2 - k, a, b], [h / 2 - k * 0.3, a - k * 0.3, b - k * 0.3], [h / 2, a - k, b - k]], { soft, sides }).map((g) => g.translate(...at))
}
/** A flat thing that faces to the front, such as an eye or a badge: its face lies at z, and the rest of it behind. */
export const plate = (w: number, h: number, [x, y, z]: Corner, { soft = 2.8, deep = 0.08, sides = 20 } = {}) =>
  loft([[0, w / 2, h / 2], [deep, w / 2, h / 2]], { soft, sides }).map((g) => g.rotateX(-Math.PI / 2).translate(x, y, z + deep))
/** A flat shape seen from the front, given corner by corner; x to its own left is negative. */
export const slab = (corners: [number, number][], z: number, deep: number) => new T.ExtrudeGeometry(new T.Shape(corners.map(([x, y]) => new T.Vector2(x, y))), { depth: deep, bevelEnabled: false }).translate(0, 0, z)
/** One stroke of a broad pen, flat on the front, thick in the middle or wherever wide says. */
export const stroke = (points: [number, number][], wide: number | number[], z: number, deep = 0.05) => {
  const way = new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x, y, 0)))
  const n = rowsOf(Math.max(6, points.length * 4))
  const width = (t: number) => { if (typeof wide === 'number') return wide; const k = t * (wide.length - 1); const i = Math.min(wide.length - 2, Math.floor(k)); return wide[i] + (wide[i + 1] - wide[i]) * (k - i) }
  const [up, down]: [number, number][][] = [[], []]
  for (let i = 0; i <= n; i++) {
    const [p, d] = [way.getPoint(i / n), way.getTangent(i / n)]
    const r = width(i / n) / 2
    up.push([p.x - d.y * r, p.y + d.x * r])
    down.unshift([p.x + d.y * r, p.y - d.x * r])
  }
  return slab([...up, ...down], z, deep)
}
/** Something long along a way: an arm, a tentacle, a tail. thick: how thick it is, from its beginning to its end. */
export function worm(points: Corner[], thick: number[], { sides = 9, steps = points.length * 3, flat = 1 } = {}) {
  sides = crude && Math.max(...thick) < 0.075 ? 4 : few(sides)
  steps = rowsOf(steps)
  const way = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  const { normals, binormals } = way.computeFrenetFrames(steps)
  const r = (v: number) => { const k = v * (thick.length - 1); const i = Math.min(thick.length - 2, Math.floor(k)); return thick[i] + (thick[i + 1] - thick[i]) * (k - i) }
  const on = (u: number, v: number): Corner => {
    const i = Math.round(v * steps)
    const [p, a] = [way.getPointAt(v), u * Math.PI * 2]
    p.addScaledVector(normals[i], Math.cos(a) * r(v)).addScaledVector(binormals[i], -Math.sin(a) * r(v) * flat)
    return [p.x, p.y, p.z]
  }
  const loop = (v: number) => Array.from({ length: sides }, (_, i) => on(i / sides, v))
  // round at its end, for whatever ends in something
  return [skinOf(sides, steps, on), lid(loop(0), false), lid(loop(1), true)]
}
/** Something round, with as few faces as it needs. */
export const ball = (w: number, h: number, d: number, [x, y, z]: Corner, sides = 12) => new T.SphereGeometry(0.5, crude ? (Math.max(w, h, d) < 0.16 ? 5 : few(sides)) : sides, crude ? (Math.max(w, h, d) < 0.16 ? 3 : 4) : Math.max(6, Math.round(sides * 0.65))).scale(w, h, d).translate(x, y, z)

/** A head, or whatever else is round and soft: by its half sizes and its middle. jaw: how much narrower it gets, by how high from -1 to 1. */
export type Egg = ReturnType<typeof egg>
export function egg({ w, h, d, y = 0, z = 0, soft = 3.6, up = 3.2, jaw = () => 1, bend = () => [0, 0] }: { w: number; h: number; d: number; y?: number; z?: number; soft?: number; up?: number; jaw?: (s: number) => number; /** How far it is off to the right and to the back up there, for whatever isn't straight. */ bend?: (s: number) => [number, number] }) {
  const lean = (s: number) => Math.asin(Math.max(-1, Math.min(1, pow(Math.max(-1, Math.min(1, s)), up / 2))))
  const on = (a: number, phi: number, off = 0): Corner => {
    const s = pow(Math.sin(phi), 2 / up)
    const c = Math.cos(phi) ** (2 / up) * jaw(s)
    const [p, q] = around(a, (w + off) * c, (d + off) * c, soft)
    const [l, b] = bend(s)
    return [p + l, y + (h + off) * s, q + z + b]
  }
  type By = (a: number, /** From 0 at its top to 1 at its edge. */ t: number) => number
  return {
    w, h, d, y, z,
    /** Where it is at some height, going around from the front. */
    at: (a: number, high: number, off = 0) => on(a, lean((high - y) / h), off),
    /** How far out in front it is there. */
    front: (x: number, high: number) => { const s = lean((high - y) / h); const t = pow(Math.sin(s), 2 / up); const c = Math.max(1e-4, Math.cos(s)) ** (2 / up) * jaw(t); const [l, b] = bend(t); return z + b - d * c * Math.max(0, 1 - Math.abs((x - l) / (w * c)) ** soft) ** (1 / soft) },
    solid: (sides = 24, rows = 14) => [skinOf(few(sides), rowsOf(rows), (u, v) => on(u * Math.PI * 2, (v - 0.5) * Math.PI * 0.9999))],
    /** Something worn on it: from its top, or from high, down to low, some way off. The edges are as thick as it is off. */
    shell({ low, high, off, sides = 24, rows = 8, chunky = false }: { low?: (a: number) => number; high?: (a: number) => number; off: number | By; sides?: number; rows?: number; /** In planes, as if cut with a knife. */ chunky?: boolean }) {
      sides = few(sides)
      rows = rowsOf(rows)
      const by: By = typeof off === 'number' ? () => off : off
      const [bottom, top] = [(a: number) => (low ? lean((low(a) - y) / h) : -Math.PI / 2 + 1e-4), (a: number) => (high ? lean((high(a) - y) / h) : Math.PI / 2 - 1e-4)]
      const out: At = (u, v) => { const a = u * Math.PI * 2; return on(a, bottom(a) + (top(a) - bottom(a)) * v, by(a, 1 - v)) }
      const g = [skinOf(sides, rows, out)]
      if (low) g.push(skinOf(sides, 1, (u, v) => { const a = u * Math.PI * 2; return on(a, bottom(a), v ? by(a, 1) : -0.03) }))
      if (high) g.push(skinOf(sides, 1, (u, v) => { const a = u * Math.PI * 2; return on(a, top(a), v ? -0.03 : by(a, 0)) }))
      return chunky ? g.map((o) => { const f = o.toNonIndexed(); f.computeVertexNormals(); return f }) : g
    },
    /** The line along an edge of something worn. */
    edge: (low: (a: number) => number, off = 0.02, sides = 24, from = 0, to = Math.PI * 2): Corner[] => Array.from({ length: sides + 1 }, (_, i) => { const a = from + ((to - from) * i) / sides; return on(a, lean((low(a) - y) / h), off) }),
  }
}

/** A lump that moves in one piece: shapes in their colors, and ink. */
export class Clay {
  protected points: number[] = []
  protected normals: number[] = []
  protected colors: number[] = []
  protected edges: number[] = []
  /** What it is turned and moved by, for whatever is added next. */
  at: T.Matrix4 | null = null
  add(g: T.BufferGeometry | T.BufferGeometry[], color: T.Color) {
    for (const one of [g].flat()) {
      if (this.at) one.applyMatrix4(this.at)
      const [p, n] = [one.getAttribute('position'), one.getAttribute('normal')]
      const flip = this.at && this.at.determinant() < 0
      const many = one.index?.count ?? p.count
      for (let i = 0; i < many; i++) {
        const j = flip ? i - (i % 3) + 2 - (i % 3) : i
        const k = one.index ? one.index.getX(j) : j
        this.points.push(p.getX(k), p.getY(k), p.getZ(k))
        this.normals.push(n.getX(k), n.getY(k), n.getZ(k))
        this.colors.push(color.r, color.g, color.b)
      }
      one.dispose()
    }
    return this
  }
  ink(...lines: Corner[][]) {
    const p = new T.Vector3()
    for (const l of lines) for (let i = 1; i < l.length; i++) for (const c of [l[i - 1], l[i]]) { p.set(...c); if (this.at) p.applyMatrix4(this.at); this.edges.push(p.x, p.y, p.z) }
    return this
  }
  /** Does something at some other place, or turned. */
  put(at: { x?: number; y?: number; z?: number; turn?: [number, number, number]; size?: number | [number, number, number] }, what: () => void) {
    const was = this.at
    const size = typeof at.size === 'number' ? new T.Vector3().setScalar(at.size) : new T.Vector3(...(at.size ?? [1, 1, 1]))
    const m = new T.Matrix4().compose(new T.Vector3(at.x ?? 0, at.y ?? 0, at.z ?? 0), new T.Quaternion().setFromEuler(new T.Euler(...(at.turn ?? [0, 0, 0]))), size)
    this.at = was ? was.clone().multiply(m) : m
    what()
    this.at = was
    return this
  }
  /** Takes over what has been made already, moved to where it is. */
  weld(p: T.BufferAttribute | T.InterleavedBufferAttribute, n: T.BufferAttribute | T.InterleavedBufferAttribute, c: T.BufferAttribute | T.InterleavedBufferAttribute, at: T.Matrix4) {
    const v = new T.Vector3()
    const turn = new T.Matrix3().getNormalMatrix(at)
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(at)
      this.points.push(v.x, v.y, v.z)
      v.fromBufferAttribute(n, i).applyMatrix3(turn).normalize()
      this.normals.push(v.x, v.y, v.z)
      this.colors.push(c.getX(i), c.getY(i), c.getZ(i))
    }
  }
  /** Leaves out whatever was made so far and lies all the way inside of this: nobody sees what is under a coat. Only where corners are kept, see person.ts. */
  buried(_rings: Ring[], _soft?: number) { return this }
  get size() { return this.points.length / 9 }
  /** Puts it into something that moves. */
  into<O extends T.Object3D>(o: O, faces: T.Material, lines?: T.Material, shade = true): O {
    if (this.points.length) {
      const g = new T.BufferGeometry()
      for (const [name, list] of [['position', this.points], ['normal', this.normals], ['color', this.colors]] as const) g.setAttribute(name, new T.Float32BufferAttribute(list, 3))
      const m = new T.Mesh(g, faces)
      m.castShadow = m.receiveShadow = shade
      o.add(m)
    }
    if (lines && this.edges.length) {
      const l = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(this.edges, 3)), lines)
      l.raycast = () => {}
      o.add(l)
    }
    return o
  }
}
/** The same color, deeper or lighter. */
export const deep = (c: T.Color, k = 0.72) => c.clone().multiplyScalar(k)
export const pale = (c: T.Color, k = 0.4) => c.clone().lerp(new T.Color('#ffffff'), k)
