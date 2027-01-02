/** Flat faces and ink edges: what everything in 3D is made of. Nothing in here needs a page, so a worker can use it too. */
import * as T from 'three'
import type { Part } from '@/rules/home/furniture'
import { footprint, type Height, rect, turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { shared } from './share'
import { around, type Finish, finishOf, type How, lie, type Made, madeOf } from './finishes'
import { type Kin, kinOf, sorted, sortedAs } from '@/engine/render/programs'
import { bytesOf, halvesOf, type Size, sized, sizeOf } from '@/engine/render/slim'

export const PALETTE = {
  light: { paper: '#f4f8f8', ink: '#26313d', soft: '#7d8993', red: '#cf3a24', leaf: '#dcebd8', soil: '#efe4d8', glass: '#8fa3b0', screen: '#3a4653', sky: '#e6eef1', lamp: 30, main: '#c94f0c', up: '#1a70c0', base: '#0a7d5f' },
  dark: { paper: '#1b1a18', ink: '#f6eede', soft: '#8d8577', red: '#ff5b3d', leaf: '#1f2a1d', soil: '#2a231c', glass: '#5a5650', screen: '#050505', sky: '#0c0b0b', lamp: 420, main: '#f0793a', up: '#55a8f2', base: '#2dbd98' },
}
export type Theme = keyof typeof PALETTE
/** The world is painted in the same colors by day and by night; only the light on it changes. */
const DAY = { ...PALETTE.light, paper: '#f6f1e6', ink: '#2b2a3a', soft: '#3c3a4c', leaf: '#6fae4e', soil: '#7d5b43', glass: '#6fb3cf', sky: '#8fd0f2' }
export const WORLD: Record<Theme, typeof DAY> = { light: DAY, dark: { ...DAY, sky: '#18224a', lamp: 90, main: PALETTE.dark.main, up: PALETTE.dark.up } }
/**
 * What the pen draws with: a hairline that leaves no color, only a mark in the picture's alpha, which the last pass swells into a stroke.
 * strength: from 0 to 1, how broad the pen is.
 */
export const pen = (strength: number) => {
  const m = new T.LineBasicMaterial({ color: '#000000', transparent: true, opacity: strength, depthWrite: false, fog: false, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor })
  m.userData.ink = true
  return m
}
/** A finer pen for small work: its lines thin out with the distance, from so many feet on until they are gone, or a window would be nothing but ink. */
export const finePen = (strength: number, near: [from: number, to: number] = [8, 38]) => {
  const m = pen(strength)
  m.userData.near = near
  m.defines = { NEAR: '' }
  return m
}
/** The paint of a window or a street lamp, which light up by themselves: no color is as bright as this, and that is how the shader in land.ts knows it. at: from when on this window is lit, from 0 to 1. */
export const windowPaint = (at: number) => new T.Color(3, at, 0)
/** A tube of neon, in any color: paint by day, and light after dark. */
export const neon = (color: T.ColorRepresentation, much = 1) => { const c = new T.Color(color).multiplyScalar(much); c.r += 8; return c }
/** Something in a room with the lights on: the same color, but it stays bright after dark. */
export const roomPaint = (color: T.ColorRepresentation) => { const c = new T.Color(color); c.r += 12; return c }
/** A window of an office, where somebody works late: the color of its glass by day, and a warm light after dark. */
export const latePaint = (color: T.ColorRepresentation) => { const c = new T.Color(color); c.r += 20; return c }
/** One of the three lamps of a traffic light, from red on top to green below. late: see signals.ts. */
export const signalPaint = (lamp: 0 | 1 | 2, late: number) => new T.Color(16, lamp, late)
export const LAMP_PAINT = new T.Color(5, 0, 0)
export type Corner = [x: number, y: number, z: number]

/** Mixes the way a screen does, so that a tenth of ink looks like a tenth in both themes. */
export function mix(a: T.Color, b: T.Color, k: number) {
  const [p, q] = [a.getRGB({ r: 0, g: 0, b: 0 }, T.SRGBColorSpace), b.getRGB({ r: 0, g: 0, b: 0 }, T.SRGBColorSpace)]
  return new T.Color().setRGB(p.r + (q.r - p.r) * k, p.g + (q.g - p.g) * k, p.b + (q.b - p.b) * k, T.SRGBColorSpace)
}

/** A list of numbers that is as small as the graphics card wants it, and grows by itself. An ordinary one takes two to three times as much, and a downtown tile has thirty million. */
export class Floats {
  private all = new Float32Array(96)
  length = 0
  private room(n: number) {
    if (this.length + n <= this.all.length) return
    const more = new Float32Array(Math.max(this.length + n, Math.ceil(this.all.length * 1.7)))
    more.set(this.all.subarray(0, this.length))
    this.all = more
  }
  push(...v: number[]) {
    this.room(v.length)
    for (let i = 0; i < v.length; i++) this.all[this.length++] = v[i]
  }
  /** The same for a lot of them, more than a call takes at once. */
  add(v: ArrayLike<number>) {
    this.room(v.length)
    this.all.set(v, this.length)
    this.length += v.length
  }
  /** The numbers themselves, until the next one comes in. */
  get now() {
    return this.all.subarray(0, this.length)
  }
  /** A copy that somebody can keep. */
  kept = () => this.all.slice(0, this.length)
}

/** No foot at all, so that a corner goes by the land right under it: because it was asked for, or because nobody said. The shader (land.ts) takes anything from 1e8 on for that. */
export const FOLLOWS: Point = [1e9, 1e9]
const UNSAID: Point = [2e9, 2e9]
/** What was built without a word about where it stands is one thing, and stands in its own middle. */
function whole(feet: Float32Array) {
  for (let i = 0; i < feet.length; i++) if (feet[i] === UNSAID[0]) feet[i] = 0
  return feet
}

/**
 * The lines where the faces of a shape meet at more than some degrees, or end: what T.EdgesGeometry finds, in the same order. That one writes a
 * text for every edge, twice, and a house has a hundred thousand of them.
 */
export function edgesOf(geometry: T.BufferGeometry, creases: number): number[] {
  const [index, p] = [geometry.getIndex(), geometry.getAttribute('position')]
  const [count, most] = [index ? index.count : p.count, Math.cos((Math.PI / 180) * creases)]
  // corners in the same spot are one, whatever their number is
  let size = 16
  while (size < p.count * 2) size *= 2
  const [table, spots, same] = [new Int32Array(size).fill(-1), new Float64Array(p.count * 3), new Int32Array(p.count)]
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [Math.round(p.getX(i) * 1e4), Math.round(p.getY(i) * 1e4), Math.round(p.getZ(i) * 1e4)]
    spots[i * 3] = x; spots[i * 3 + 1] = y; spots[i * 3 + 2] = z
    let at = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (size - 1)
    for (; table[at] >= 0; at = (at + 1) & (size - 1)) { const o = table[at] * 3; if (spots[o] === x && spots[o + 1] === y && spots[o + 2] === z) break }
    if (table[at] < 0) table[at] = i
    same[i] = table[at]
  }
  const out: number[] = []
  const known = new Map<number, number>()
  /** Of each edge that waits for its other face: its corners, and the way that face looks. */
  const [ends, ways, alone]: [number[], number[], boolean[]] = [[], [], []]
  const [a, b, c, n] = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()]
  for (let i = 0; i < count; i += 3) {
    const at = index ? [index.getX(i), index.getX(i + 1), index.getX(i + 2)] : [i, i + 1, i + 2]
    const [s, t, u] = [same[at[0]], same[at[1]], same[at[2]]]
    if (s === t || t === u || u === s) continue
    T.Triangle.getNormal(a.fromBufferAttribute(p, at[0]), b.fromBufferAttribute(p, at[1]), c.fromBufferAttribute(p, at[2]), n)
    for (let j = 0; j < 3; j++) {
      const [from, to] = [at[j], at[(j + 1) % 3]]
      const [back, forth] = [same[to] * p.count + same[from], same[from] * p.count + same[to]]
      const e = known.get(back)
      if (e !== undefined && alone[e]) {
        if (n.x * ways[e * 3] + n.y * ways[e * 3 + 1] + n.z * ways[e * 3 + 2] <= most) out.push(p.getX(from), p.getY(from), p.getZ(from), p.getX(to), p.getY(to), p.getZ(to))
        alone[e] = false
      } else if (!known.has(forth)) {
        known.set(forth, alone.length)
        ends.push(from, to); ways.push(n.x, n.y, n.z); alone.push(true)
      }
    }
  }
  for (let e = 0; e < alone.length; e++) if (alone[e]) for (const i of [ends[e * 2], ends[e * 2 + 1]]) out.push(p.getX(i), p.getY(i), p.getZ(i))
  return out
}


/** Collects flat faces and ink edges, and turns them into two meshes. */
export class Solid {
  private points = new Floats()
  private colors = new Floats()
  private edges = new Floats()
  private feet = new Floats()
  /** Normals of what is round, by the triangle: everything else is as flat as it is. */
  private round = new Map<number, number[]>()
  private edgeFeet = new Floats()
  /** What faces are made of, by the triangle, and where on them each corner is. Both are empty until something is made of anything: see finishes.ts. */
  private codes = new Floats()
  private grain = new Floats()
  private making: Made | null = null
  /** Which triangles are only there close by, or only far away. */
  private apart: { from: number; to: number; rank: Rank }[] = []
  /** In a piece of a town: where somebody asked how far it is, and where that is among the corners that are left (engine/paint/share.ts). */
  private begun: number[] = []
  private now = new Map<number, number>()
  /** The same place among the numbers of the faces once they are handed over. */
  begins = (at: number) => this.now.get(at) ?? at
  /** layered: for a piece of a town, which is drawn with less in it from far away (see programs.ts). Everything else is only ever seen as it is. */
  constructor(private layered = false) {}
  private only(rank: Rank, draw: () => void) {
    const from = this.size
    draw()
    if (this.size > from) this.apart.push({ from, to: this.size, rank })
  }
  /** What nobody can tell from far away, and is left out there. */
  near(draw: () => void) {
    this.only(RANK.near, draw)
  }
  /** What stands in for it there. It has faces only, and no ink. */
  far(draw: () => void) {
    if (this.layered) this.only(RANK.far, draw)
  }
  /** Where what is drawn next stands on the land, so that it goes up and down with it in one piece. Nothing: it was not said, and what is built is in one piece then (meshOf). */
  foot: Point | null = null
  private mark() {
    const [x, z] = this.foot ?? UNSAID
    while (this.feet.length < (this.points.length / 3) * 2) this.feet.push(x, z)
    while (this.edgeFeet.length < (this.edges.length / 3) * 2) this.edgeFeet.push(x, z)
  }
  /** Sets the foot of what comes next. */
  stand(foot: Point | null) {
    this.mark()
    this.foot = foot
  }

  /** What comes next lies on the land as a path does, and every corner goes by itself. Whoever builds has to say so. */
  follow() {
    this.stand(FOLLOWS)
  }

  /** Whatever comes next is made of this, until it is called again. Nothing: plain paint. A color out of made() knows better. */
  finish(name?: Finish, how?: How) {
    this.making = name ? finishOf(name, how) : null
    return this
  }
  /** at: where on its face each corner is, two numbers for each, or not a number where it should be worked out. */
  private make(how: Made, count: number, at?: (corner: number) => [number, number]) {
    const from = this.points.length - count * 3
    while (this.codes.length < from / 9) this.codes.push(0)
    while (this.grain.length < (from / 3) * 2) this.grain.push(0)
    for (let i = 0; i < count; i += 3) {
      this.codes.push(how.code)
      const own = at && [at(i), at(i + 1), at(i + 2)].flat()
      if (own && !own.some(Number.isNaN)) this.grain.push(...own)
      else lie(this.points.now, from + i * 3, how, this.grain)
    }
  }
  triangles(corners: Corner[], color: T.Color, at?: (corner: number) => [number, number]) {
    for (const c of corners) {
      this.points.push(...c)
      this.colors.push(color.r, color.g, color.b)
    }
    const how = madeOf(color) ?? this.making
    if (how) this.make(how, corners.length, at)
  }
  /** Triangles whose corners each stand on a spot of their own: a wall with its foot in the valley and its top on the hill. */
  hung(corners: [at: Corner, foot: Point][], color: T.Color, normal: Corner, at?: (corner: number) => [number, number]) {
    this.mark()
    this.round.set(this.points.length, corners.slice(0, 3).flatMap(() => normal))
    for (let i = 3; i < corners.length; i += 3) this.round.set(this.points.length + i * 3, [...normal, ...normal, ...normal])
    this.triangles(corners.map((c) => c[0]), color, at)
    for (const [, foot] of corners) this.feet.push(...foot)
  }
  hungLine(a: [at: Corner, foot: Point], b: [at: Corner, foot: Point]) {
    this.mark()
    this.line(a[0], b[0])
    this.edgeFeet.push(...a[1], ...b[1])
  }
  /** Triangles with a color for every corner. */
  painted(corners: Corner[], colors: T.Color[], normals?: number[]) {
    if (normals) this.round.set(this.points.length, normals)
    corners.forEach((c, i) => {
      this.points.push(...c)
      this.colors.push(colors[i].r, colors[i].g, colors[i].b)
    })
    const how = madeOf(colors[0]) ?? this.making
    if (how) this.make(how, corners.length)
  }
  line(...corners: Corner[]) {
    corners.slice(1).forEach((c, i) => this.edges.push(...corners[i], ...c))
  }
  /**
   * A level or sloping face of any shape. It faces the sky, or the ground when down: a face the wrong way around is lit all the same, but
   * whatever keeps shadows off it pushes it into its own.
   */
  flat(outline: Point[], height: Height, color: T.Color, down = false) {
    const shape = outline.map(([x, z]) => new T.Vector2(x, z))
    for (const t of T.ShapeUtils.triangulateShape(shape, [])) {
      const [a, b, c] = t.map((i) => outline[i])
      if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 !== down) t.reverse()
      this.triangles(t.map((i) => [outline[i][0], height(...outline[i]), outline[i][1]] as Corner), color)
    }
  }
  side(a: Point, b: Point, low: [number, number], high: [number, number], color: T.Color, outline = true, /** How far along something larger it begins and ends, for what it is made of. */ along?: [number, number]) {
    const q: Corner[] = [[a[0], low[0], a[1]], [b[0], low[1], b[1]], [b[0], high[1], b[1]], [a[0], high[0], a[1]]]
    this.triangles([q[0], q[1], q[2], q[0], q[2], q[3]], color, along && ((i) => { const k = [0, 1, 2, 0, 2, 3][i]; return [along[+(k === 1 || k === 2)], q[k][1]] }))
    if (outline) this.line(...q, q[0])
  }
  prism(base: Point[], low: number, high: number, top: T.Color, side = top, inked = true) {
    // its sides face outwards
    if (base.reduce((sum, [x, z], i) => { const [u, v] = base[(i + 1) % base.length]; return sum + x * v - z * u }, 0) > 0) base = [...base].reverse()
    const how = madeOf(side) ?? this.making
    if (how && !how.turn && !how.along) {
      // bricks go on around the corner, and around something round goes a whole number of them
      const long = base.map((a, i) => Math.hypot(base[(i + 1) % base.length][0] - a[0], base[(i + 1) % base.length][1] - a[1]))
      const all = long.reduce((a, b) => a + b, 0)
      const k = base.length > 6 && how.wide ? (Math.max(1, Math.round(all / how.wide)) * how.wide) / all : 1
      let u = 0
      base.forEach((a, i) => this.side(a, base[(i + 1) % base.length], [low, low], [high, high], side, inked, [u, (u += long[i] * k)]))
    } else base.forEach((a, i) => this.side(a, base[(i + 1) % base.length], [low, low], [high, high], side, inked))
    this.caps(base, low, high, top, side)
  }
  caps(base: Point[], low: number, high: number, top: T.Color, side: T.Color) {
    this.flat(base, () => high, top)
    this.flat(base, () => low, side, true)
  }
  /** A finished shape, outlined where its faces meet at more than some degrees. */
  add(geometry: T.BufferGeometry, color: T.Color, creases: number) {
    const p = (geometry.index ? geometry.toNonIndexed() : geometry).getAttribute('position')
    const how = madeOf(color) ?? this.making
    const at = how && around(geometry, how)
    this.triangles(Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)] as Corner), color, at ? (i) => at(geometry.index ? geometry.index.getX(i) : i) : undefined)
    this.edges.add(edgesOf(geometry, creases))
  }
  /** How many numbers there are so far, of the faces and of the lines: what is drawn next comes after them. */
  get ends(): [faces: number, lines: number] {
    if (this.layered) this.begun.push(this.points.length)
    return [this.points.length, this.edges.length]
  }
  /** How many triangles there are so far. */
  get size() {
    return this.points.length / 9
  }
  /** A part of some furniture, by way of its middle, height and direction on the plan. */
  part(p: Part, x: number, y: number, z: number, turn: number, color: T.Color) {
    const [w, h, d] = [p.x[1] - p.x[0], p.y[1] - p.y[0], p.z[1] - p.z[0]]
    const own = p.turn ?? 0
    const place = (q: Point) => turned(x, z, turn, own ? turned(0, 0, own, q) : q)
    const [low, high] = [y + p.y[0], y + p.y[1]]
    if (p.form === 'mesh') {
      const at = ([a, u, c]: Corner): Corner => { const [px, pz] = place([a, c]); return [px, y + u, pz] }
      const faces = p.faces!.map((f) => f.map(at))
      for (const f of p.lines ?? []) this.line(...f.map(at))
      const all = faces.flatMap((f) => f.slice(2).flatMap((c, i) => [...f[0], ...f[i + 1], ...c]))
      if (p.bare) this.triangles(faces.flatMap((f) => f.slice(2).flatMap((c, i) => [f[0], f[i + 1], c])), color)
      else if (all.length) this.add(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(all, 3)), color, p.crease ?? 28)
      return
    }
    if (p.form === 'flat') return this.prism(p.side!.map(place), low, high, color, color, !p.bare)
    if (p.form === 'box') return this.prism(footprint(p).map(place), low, high, color, color, !p.bare)
    if (p.form === 'soft') {
      const b = Math.min(0.09, w * 0.3, h * 0.45, d * 0.3)
      const [foot, top] = [footprint(p).map(place), rect(p.x[0] + b, p.z[0] + b, w - 2 * b, d - 2 * b).map(place)]
      const at = (q: Point, u: number): Corner => [q[0], u, q[1]]
      foot.forEach((a, i) => {
        const j = (i + 1) % 4
        this.side(a, foot[j], [low, low], [high - b, high - b], color, false)
        const [q0, q1, q2, q3] = [at(a, high - b), at(foot[j], high - b), at(top[j], high), at(top[i], high)]
        this.triangles([q0, q1, q2, q0, q2, q3], color)
        this.line(at(foot[j], low), at(a, low), at(a, high - b), at(top[i], high), at(top[j], high))
      })
      return this.flat(top, () => high, color)
    }
    const small = Math.max(w, d) < 0.3
    const sides = small ? 8 : Math.max(w, h, d) > 1 ? 20 : 14
    let g: T.BufferGeometry
    if (p.form === 'front') {
      g = new T.ExtrudeGeometry(new T.Shape(p.side!.map(([u, v]) => new T.Vector2(u, v))), { depth: d, bevelEnabled: false }).translate(0, 0, p.z[0])
    } else if (p.form === 'side') {
      const shape = new T.Shape(p.side!.map(([u, v]) => new T.Vector2(-u, v)))
      g = new T.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false }).rotateY(Math.PI / 2).translate(p.x[0], 0, 0)
    } else {
      const lying = p.form === 'roll'
      g = p.form === 'ball' ? new T.SphereGeometry(0.5, 10, 7) : new T.CylinderGeometry(0.5, 0.5 * (p.foot ?? 1), 1, sides)
      if (lying) g.rotateZ(Math.PI / 2)
      g.scale(w, h, d).translate((p.x[0] + p.x[1]) / 2, (p.y[0] + p.y[1]) / 2, (p.z[0] + p.z[1]) / 2)
    }
    this.add(g.rotateY((-(turn + own) * Math.PI) / 180).translate(x, y, z), color, small ? 50 : 28)
  }
  /** The bare numbers, which a worker can hand over without copying them. */
  arrays(): Mesh {
    this.mark()
    const points = this.points.kept()
    const normals = new Float32Array(points.length)
    // corners aren't shared, so every face stays flat
    for (let i = 0; i < points.length; i += 9) {
      const own = this.round.get(i)
      if (own) { normals.set(own, i); continue }
      const [ax, ay, az] = [points[i + 3] - points[i], points[i + 4] - points[i + 1], points[i + 5] - points[i + 2]]
      const [bx, by, bz] = [points[i + 6] - points[i], points[i + 7] - points[i + 1], points[i + 8] - points[i + 2]]
      const [x, y, z] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx]
      const l = Math.hypot(x, y, z) || 1
      for (let k = 0; k < 9; k += 3) normals.set([x / l, y / l, z / l], i + k)
    }
    const all = { points, normals, colors: this.colors.kept(), edges: this.edges.kept(), feet: this.feet.kept(), edgeFeet: this.edgeFeet.kept(), ...(!this.layered && this.codes.length && this.made()) }
    return this.layered ? this.piece(all) : all
  }
  /** A piece of a town, with every corner in it once. */
  private piece(m: Mesh): Mesh {
    const { codes, grain } = this.made()
    const count = m.points.length / 3
    // what it is made of goes with the corner here, as triangles share them
    const colors = colored(m.colors, codes)
    const lists = { points: { of: m.points, each: 3 }, normals: { of: m.normals, each: 3 }, colors: { of: colors, each: 4 }, feet: { of: m.feet, each: 2 }, grain: { of: grain, each: 2 } }
    const from = [...new Set(this.begun)].sort((a, b) => a - b)
    const { only, index, starts } = shared(count, Object.values(lists), from.map((n) => n / 3))
    from.forEach((n, i) => this.now.set(n, starts[i] * 3))
    return { ...m, points: only(lists.points), normals: only(lists.normals), colors: only(lists.colors), feet: only(lists.feet), grain: only(lists.grain), codes, index, ranks: this.ranked(m.points) }
  }
  private ranked(points: Float32Array) {
    const ranks = new Uint8Array(points.length / 9)
    for (const { from, to, rank } of this.apart) ranks.fill(rank, from, to)
    // whatever is thinner than half a dot from there is left out by itself: bars, frames, the edges of boards
    for (let i = 0, k = 0; k < ranks.length; k++, i += 9) if (ranks[k] === RANK.both && thinness(points, i) < THIN) ranks[k] = RANK.near
    return ranks
  }
  private made() {
    const [codes, grain] = [new Float32Array(this.points.length / 9), new Float32Array((this.points.length / 3) * 2)]
    codes.set(this.codes.now)
    grain.set(this.grain.now)
    return { codes, grain }
  }
  build(faces: T.Material, lines: T.Material) {
    return meshOf(this.arrays(), faces, lines)
  }
}
/** Where a triangle is drawn: everywhere, only close by, or only far away. */
export const RANK = { both: 0, near: 1, far: 2 } as const
export type Rank = (typeof RANK)[keyof typeof RANK]
/** In feet. From where a town is drawn with less in it, half a foot is less than one dot of a laptop's screen. */
const THIN = 0.45
/** How high a triangle is over its longest side. */
function thinness(p: ArrayLike<number>, i: number) {
  const [a, b, c] = [p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]]
  const [u, v, w] = [p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]]
  const long = Math.sqrt(Math.max(a * a + b * b + c * c, u * u + v * v + w * w, (u - a) ** 2 + (v - b) ** 2 + (w - c) ** 2))
  return long ? Math.hypot(b * w - c * v, c * u - a * w, a * v - b * u) / long : 0
}
export type Mesh = Record<'points' | 'normals' | 'colors' | 'edges' | 'feet' | 'edgeFeet', Float32Array> & { /** What its triangles are made of, and where on that each corner is. */ codes?: Float32Array; grain?: Float32Array; /** One RANK for each triangle, in a piece of a town. */ ranks?: Uint8Array; /** Its triangles by the number of their corners. Its colors have four numbers then, and the last is what it is made of. */ index?: Uint16Array | Uint32Array; /** What `prepare` has done, and its normals and colors are only in there then. */ ready?: Ready }
type Ready = { faces: Size; lines: Size; normals: Int8Array; colors: Float32Array; /** How many numbers a color has. */ each: 3 | 4; kin: Omit<Kin, 'index'> & { index: Uint16Array | Uint32Array | null } | null }
const NONE = new Float32Array(0)
/** Has a mesh ready for the graphics card, down to its order: for a worker, as a page that does it stumbles over every tile of a town. */
export function prepare({ points, normals, colors, codes, grain, ranks, index, edges, feet, edgeFeet }: Mesh): Mesh {
  const full = !!codes && !!grain, kin = full ? kinOf(codes, index && { ranks: ranks!, index }) : null
  const ready: Ready = {
    faces: sizeOf(points), lines: sizeOf(edges), normals: bytesOf(normals), colors: halvesOf(full && !index ? colored(colors, codes) : colors), each: full ? 4 : 3,
    kin: kin && { ...kin, index: kin.index && (kin.index.array as Uint16Array | Uint32Array) },
  }
  return { points, edges, feet, edgeFeet, grain, normals: NONE, colors: NONE, ready }
}
/** All that a mesh is made of, for whoever sends it somewhere: whoever does has nothing of it left. */
export const listsOf = ({ ready, ...lists }: Mesh) => [...Object.values(lists), ...(ready ? [ready.normals, ready.colors, ready.kin?.index] : [])].filter((l) => !!l && l.length > 0).map((l) => l!.buffer as ArrayBuffer)
/** The faces of a mesh. What they are made of travels in the alpha of their color, where three.js itself keeps those that have none apart. */
export function facesOf({ points, normals, colors, codes, grain, ranks, index, ready }: Pick<Mesh, 'points' | 'normals' | 'colors' | 'codes' | 'grain' | 'ranks' | 'index' | 'ready'>) {
  const f = new T.BufferGeometry()
  f.setAttribute('position', new T.BufferAttribute(points, 3))
  if (ready) {
    const { kin } = ready
    sized(f, ready.faces).setAttribute('normal', new T.BufferAttribute(ready.normals, 4, true)).setAttribute('color', new T.BufferAttribute(ready.colors, ready.each))
    if (grain) f.setAttribute('grain', new T.BufferAttribute(grain, 2))
    return kin ? sortedAs(f, { ...kin, index: kin.index && new T.BufferAttribute(kin.index, 1) }) : f
  }
  f.setAttribute('normal', new T.BufferAttribute(normals, 3))
  if (!codes || !grain) return f.setAttribute('color', new T.BufferAttribute(colors, 3))
  const all = index ? colors : colored(colors, codes)
  return sorted(f.setAttribute('color', new T.BufferAttribute(all, 4)).setAttribute('grain', new T.BufferAttribute(grain, 2)), codes, index && { ranks: ranks!, index })
}
/** Colors with what their triangle is made of. */
function colored(colors: Float32Array, codes: Float32Array) {
  const all = new Float32Array((colors.length / 3) * 4)
  for (let i = 0, k = 0, o = 0; k < all.length; i++, k += 4, o += 3) {
    all[k] = colors[o]
    all[k + 1] = colors[o + 1]
    all[k + 2] = colors[o + 2]
    const code = codes[Math.floor(i / 3)]
    all[k + 3] = code ? code + 2 : 1
  }
  return all
}
/** What is painted over later, in a shape that comes in many colors. No color is less than nothing. */
export const PRIMER = new T.Color(-1, -1, -1)
/** The same shape with a coat of paint. All but its colors is shared with the one it is of, which takes a fraction of the time that drawing it again does. */
export function coated(of: T.BufferGeometry, paint: T.Color) {
  const g = new T.BufferGeometry().setIndex(of.index)
  for (const [name, list] of Object.entries(of.attributes)) g.setAttribute(name, list)
  const own = of.getAttribute('color') as T.BufferAttribute, colors = (own.array as Float32Array).slice()
  if (!colors.includes(PRIMER.r)) return of
  for (let i = 0; i < colors.length; i += own.itemSize) if (colors[i] === PRIMER.r) colors[i] = paint.r, colors[i + 1] = paint.g, colors[i + 2] = paint.b
  Object.assign(g, { groups: of.groups, userData: of.userData, drawRange: { ...of.drawRange } })
  return g.setAttribute('color', new T.BufferAttribute(colors, own.itemSize))
}
/** footed: for materials that know what a foot is. A thing that is built goes up and down in one piece, unless it says otherwise; 'each' is for a piece of the map, where whatever has no foot lies on the land. */
export function meshOf(all: Mesh, faces: T.Material, lines: T.Material, footed: boolean | 'each' = false) {
  const { edges, feet, edgeFeet } = all
  const f = facesOf(all)
  const e = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(edges, 3))
  if (all.ready) sized(e, all.ready.lines)
  if (footed) {
    f.setAttribute('foot', new T.BufferAttribute(footed === 'each' ? feet : whole(feet), 2))
    e.setAttribute('foot', new T.BufferAttribute(footed === 'each' ? edgeFeet : whole(edgeFeet), 2))
  }
  const mesh = new T.Mesh(f, faces)
  mesh.castShadow = mesh.receiveShadow = true
  const ink = new T.LineSegments(e, lines)
  ink.raycast = () => {} // aiming goes by the faces
  return [mesh, ink]
}

/** Rules a face with lines a step apart along `across`, whole, broken up or as a few shingles, and only where `keep` says so. */
export function hatch(s: Solid, outline: Point[], height: Height, [gx, gz]: Point, step: number, broken: boolean | 'shingles', keep: (x: number, z: number) => boolean = () => true) {
  const across = outline.map(([x, z]) => x * gx + z * gz)
  const last = Math.max(...across) - 0.2
  for (let k = 1, d = Math.min(...across) + step; d < last; k++, d += step) {
    const cuts: number[] = []
    outline.forEach((a, i) => {
      const j = (i + 1) % outline.length
      if (across[i] > d === across[j] > d) return
      const f = (d - across[i]) / (across[j] - across[i])
      cuts.push((a[1] + (outline[j][1] - a[1]) * f) * gx - (a[0] + (outline[j][0] - a[0]) * f) * gz)
    })
    cuts.sort((a, b) => a - b)
    const at = (u: number): Point => [d * gx - u * gz, d * gz + u * gx]
    const rule = (from: number, to: number) => {
      const n = Math.max(1, Math.ceil((to - from) / 0.4))
      let start = -1
      for (let i = 0; i <= n; i++) {
        const on = i < n && keep(...at(from + ((to - from) * (i + 0.5)) / n))
        if (on && start < 0) start = i
        if (on || start < 0) continue
        const [p, q] = [start, i].map((m): Corner => {
          const [x, z] = at(from + ((to - from) * m) / n)
          return [x, height(x, z) + 0.03, z]
        })
        s.line(p, q)
        start = -1
      }
    }
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      if (!broken) {
        rule(cuts[i], cuts[i + 1])
        continue
      }
      if (broken === true) {
        for (let u = cuts[i] + 0.3, n = k; u < cuts[i + 1] - 0.3; n++) {
          const run = 1.2 + 7 * (Math.abs(Math.sin(k * 12.99 + n * 78.23 + d) * 43758.5) % 1) // the same marks every time
          if (n % 2) rule(u, Math.min(cuts[i + 1] - 0.3, u + run))
          u += run * (n % 2 ? 1 : 0.7)
        }
        continue
      }
      // here and there a handful of shingles, and plain paint in between: nobody draws them all
      const wide = step * 1.9
      const from = Math.ceil((cuts[i] + 0.3) / wide + (k % 2) / 2) - (k % 2) / 2
      for (let u = from * wide; u + wide < cuts[i + 1] - 0.3; u += wide) {
        const spot = (a: number, b: number) => Math.abs((Math.sin(Math.round(a) * 12.99 + Math.round(b) * 78.23 + outline[0][0]) * 43758.5) % 1)
        const heap = spot(u / 11, d / 5)
        if (heap > 0.3 || spot(u * 3.1, d * 7.7) > 0.72) continue
        rule(u, u + wide)
        const [p, q] = [d * gx - u * gz, d * gz + u * gx]
        const [p2, q2] = [p + gx * step, q + gz * step]
        if (d + step < last && keep(p, q)) s.line([p, height(p, q) + 0.03, q], [p2, height(p2, q2) + 0.03, q2])
      }
    }
  }
}
