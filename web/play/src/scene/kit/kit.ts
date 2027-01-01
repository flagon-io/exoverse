/**
 * What the large worlds are built with: a whole block in one mesh, all the signs of a town on one sheet, and everybody who only passes by
 * drawn in one go, however different they are from each other.
 */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import { type Alien, stranger as anyone, type Who } from '@/scene/people/aliens'
import { crudely } from '@/engine/paint/clay'
import { note } from '@/state/game'
import { still } from '@/scene/earth/land'
import { type Corner, facesOf, type Mesh, Solid } from '@/engine/paint/solid'
import { rect } from '@/rules/home/house'
import { CELL, script, TALL } from '@/rules/base/tongues'
import type { Stage } from '@/game/places/towns'
import type { Steps } from '@/engine/render/warm'

export const paint = (c: string) => new T.Color(c)
export const say = (text: string) => note(text, 'space')
/** q: faces, and lines one sees from anywhere. fine: lines for whoever is close, since a street full of them would be black. */
export type Draw = (q: Solid, fine: Solid) => void
// a box from a corner on, a sheet that stands, only its outline, and any flat shape
export const box = (q: Solid, x: number, y: number, z: number, w: number, h: number, d: number, c: T.Color, inked = true, top = c) => q.prism(rect(x, z, w, d), y, y + h, top, c, inked)
export const sheet = (q: Solid, x: number, y: number, z: number, w: number, h: number, c: T.Color) => q.triangles([[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y, z], [x + w, y + h, z], [x, y + h, z]], c)
export const frame = (q: Solid, x: number, y: number, z: number, w: number, h: number) => q.line([x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z], [x, y, z])
export const poly = (q: Solid, p: Corner[], c: T.Color, inked = true) => { for (let i = 1; i < p.length - 1; i++) q.triangles([p[0], p[i], p[i + 1]], c); if (inked) q.line(...p, p[0]) }
export type Drawn = { q: Mesh; fine: Float32Array }
export const drawn = (draw: Draw): Drawn => { const [q, fine] = [new Solid(), new Solid()]; draw(q, fine); return { q: q.arrays(), fine: fine.arrays().edges } }

const SEAT = /* glsl */ `
  attribute float who; attribute vec3 other; uniform highp sampler2D seats;
  mat3 seatTurn; vec4 seatAt; vec4 seatHow;
  void seated() {
    seatAt = texelFetch(seats, ivec2(0, int(who + 0.5)), 0); seatHow = texelFetch(seats, ivec2(1, int(who + 0.5)), 0);
    float a = cos(seatAt.w), b = sin(seatAt.w), c = cos(seatHow.z), d = sin(seatHow.z), e = cos(seatHow.w), f = sin(seatHow.w);
    seatTurn = mat3(a, 0.0, -b, 0.0, 1.0, 0.0, b, 0.0, a) * mat3(1.0, 0.0, 0.0, 0.0, c, d, 0.0, -d, c) * mat3(e, f, 0.0, -f, e, 0.0, 0.0, 0.0, 1.0);
  }
  vec3 seat(vec3 p) { return seatTurn * (mix(p, other, seatHow.y) * seatHow.x) + seatAt.xyz; }
`
/** The pen of a world: a hairline that leaves a mark in the picture's alpha. It thins out between two distances, in feet. */
export function ink(strength: number, from = 400, to = 2400, seats?: T.Texture, /** For the same lines in many places: each has a `spot`, where it is and how it is turned. */ placed = false) {
  const m = still(new T.ShaderMaterial({
    uniforms: { much: { value: strength }, from: { value: from }, to: { value: to }, ...(seats && { seats: { value: seats } }) },
    transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
    vertexShader: `${seats ? SEAT : placed ? 'attribute vec4 spot; ' : ''}varying float far; void main() { ${seats ? 'seated(); vec4 p = modelViewMatrix * vec4(seat(position), 1.0);' : placed ? 'float a = cos(spot.w), b = sin(spot.w); vec4 p = modelViewMatrix * vec4(a * position.x + b * position.z + spot.x, position.y + spot.y, a * position.z - b * position.x + spot.z, 1.0);' : 'vec4 p = modelViewMatrix * vec4(position, 1.0);'} far = -p.z; gl_Position = projectionMatrix * p;
      #ifdef USE_REVERSED_DEPTH_BUFFER
        gl_Position.z *= 1.004;
      #else
        gl_Position.z = gl_Position.w - (gl_Position.w - gl_Position.z) * 1.004;
      #endif
    }`,
    fragmentShader: 'uniform float much, from, to; varying float far; void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, much * (1.0 - smoothstep(from, to, far))); }',
  }))
  m.userData.ink = true
  return m
}
const lines = (points: Float32Array, m: T.Material) => { const o = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(points, 3)), m); o.raycast = () => {}; return o }

// on their own, since a loop inside something that is called ten times is never made fast
function moveAll(from: Float32Array, to: Float32Array, at: number, e: ArrayLike<number>) {
  const [a, b, c, d, f, g, h, i, j, k, l, m] = [e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]]
  for (let o = 0; o < from.length; o += 3) {
    const x = from[o], y = from[o + 1], z = from[o + 2]
    to[at + o] = a * x + b * y + c * z + d; to[at + o + 1] = f * x + g * y + h * z + i; to[at + o + 2] = j * x + k * y + l * z + m
  }
}
function turnAll(from: Float32Array, to: Float32Array, at: number, r: ArrayLike<number>) {
  for (let o = 0; o < from.length; o += 3) {
    const x = from[o], y = from[o + 1], z = from[o + 2]
    const a = r[0] * x + r[3] * y + r[6] * z, b = r[1] * x + r[4] * y + r[7] * z, c = r[2] * x + r[5] * y + r[8] * z
    const l = Math.sqrt(a * a + b * b + c * c) || 1
    to[at + o] = a / l; to[at + o + 1] = b / l; to[at + o + 2] = c / l
  }
}
/** For a place where shade is still full of color: what is painted shines through by so much, each in its own. Goes in as `dress`. */
export const vivid = (much: number) => <M extends T.MeshLambertMaterial>(m: M): M => {
  const before = m.onBeforeCompile
  const key = m.customProgramCacheKey()
  m.onBeforeCompile = (shader, r) => { before.call(m, shader, r); shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ${much.toFixed(3)};`) }
  m.customProgramCacheKey = () => `${key} vivid ${much}`
  return m
}
/** Many things in one mesh. Everything in it stays where it is, and is seen or not seen together, so one of them for a block and not for a town. */
export class Pile {
  private all: { d: Drawn; m: T.Matrix4 }[] = []
  put(what: Draw | Drawn, x = 0, y = 0, z = 0, turn = 0, scale: number | [number, number, number] = 1) {
    const d = typeof what === 'function' ? drawn(what) : what
    const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), turn), typeof scale === 'number' ? new T.Vector3(scale, scale, scale) : new T.Vector3(...scale))
    this.all.push({ d, m })
    return this
  }
  build(root: T.Object3D, { lit = false, strength = 0.8, near = [70, 260], far = [400, 2400], shadow = true, pale = 0, dress = (m) => m }: { /** What else is to be done to its paint, as in hours.ts. */ dress?: (m: T.MeshLambertMaterial) => T.Material; /** Shines by itself. */ lit?: boolean; /** How much light there is in the shade of it, more than anywhere else. */ pale?: number; strength?: number; near?: [number, number]; far?: [number, number]; shadow?: boolean } = {}) {
    const sum = (f: (d: Drawn) => number) => this.all.reduce((n, { d }) => n + f(d), 0)
    const n = sum((d) => d.q.points.length)
    const [points, normals, colors, edges, fine] = [n, n, n, sum((d) => d.q.edges.length), sum((d) => d.fine.length)].map((l) => new Float32Array(l))
    let [i, j, k] = [0, 0, 0]
    const made = this.all.some(({ d }) => d.q.codes && d.q.grain)
    const [codes, grain] = made ? [new Float32Array(n / 9), new Float32Array((n / 3) * 2)] : []
    for (const { d, m } of this.all) {
      moveAll(d.q.points, points, i, m.elements); moveAll(d.q.edges, edges, j, m.elements); moveAll(d.fine, fine, k, m.elements)
      turnAll(d.q.normals, normals, i, new T.Matrix3().getNormalMatrix(m).elements)
      colors.set(d.q.colors, i)
      if (codes && d.q.codes) codes.set(d.q.codes, i / 9)
      if (grain && d.q.grain) grain.set(d.q.grain, (i / 3) * 2)
      i += d.q.points.length; j += d.q.edges.length; k += d.fine.length
    }
    this.all = []
    const g = new T.Group()
    if (n) {
      const f = facesOf({ points, normals, colors, codes, grain })
      const mesh = new T.Mesh(f, lit ? still(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })) : dress(still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: '#e6ebff', emissiveIntensity: pale }))))
      mesh.castShadow = !lit && shadow
      mesh.receiveShadow = !lit
      g.add(mesh)
    }
    if (edges.length) g.add(lines(edges, ink(strength, ...far)))
    if (fine.length) g.add(lines(fine, ink(strength * 0.7, ...near)))
    root.add(g)
    return g
  }
}

export type Sign = { text: string; /** In the script of people whom one doesn't understand. */ odd?: boolean; /** How high it is, in feet. */ high: number; ink: string; /** What it is painted on, or nothing. */ under?: string | null; hand?: boolean; at: [number, number, number]; turn?: number; /** Lies on the ground, or leans back by so much. */ lean?: number; /** Can be read from behind as well. */ both?: boolean; /** No wider than this. */ most?: number; frame?: string | null }
/** A line in script, as wide as the words are that it stands for. */
function scrawl(p: CanvasRenderingContext2D, text: string, x: number, y: number, wide: number, px: number, ink: string) {
  const words = text.split(' ').filter(Boolean).map(script)
  const all = words.reduce((n, w) => n + w.wide + CELL, -CELL)
  const k = Math.min(wide / all, (px * 0.8) / TALL)
  p.save()
  p.translate(x - (all * k) / 2, y - (TALL * k) / 2)
  p.scale(k, k)
  Object.assign(p, { strokeStyle: ink, lineWidth: 2.2, lineCap: 'round', lineJoin: 'round' })
  for (const w of words) { p.stroke(new Path2D(w.d)); p.translate(w.wide + CELL, 0) }
  p.restore()
}
/** All the letters of a world on as few sheets as they fit. */
export function letter(root: T.Object3D, all: Sign[]) {
  const [SIDE, body] = [2048, getComputedStyle(document.body).fontFamily]
  const probe = document.createElement('canvas').getContext('2d')!
  const font = (s: Sign, px: number) => `800 ${Math.round(px * 0.66)}px ${s.hand ? '"Segoe Print", "Bradley Hand", cursive' : body}`
  const sized = all.map((s) => { let px = s.high > 5 ? 144 : s.high > 2.2 ? 96 : 60; probe.font = font(s, px); let w = Math.ceil(probe.measureText(s.text).width + px * 0.55); if (w > SIDE - 8) { px = Math.floor((px * (SIDE - 8)) / w); w = SIDE - 8 } return { s, px, w } }).sort((a, b) => b.px - a.px)
  type Sheet = { c: HTMLCanvasElement; p: CanvasRenderingContext2D; x: number; y: number; row: number; at: number[]; uv: number[] }
  const sheets: Sheet[] = []
  const another = (): Sheet => { const c = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE }); const o = { c, p: c.getContext('2d')!, x: 0, y: 0, row: 0, at: [], uv: [] }; sheets.push(o); return o }
  let to: Sheet | null = null
  for (const { s, px, w } of sized) {
    to ??= another()
    if (to.x + w + 4 > SIDE) { to.x = 0; to.y += to.row + 4; to.row = 0 }
    if (to.y + px + 4 > SIDE) to = another()
    const { p } = to
    const [x, y] = [to.x + 2, to.y + 2]
    Object.assign(p, { font: font(s, px), textAlign: 'center', textBaseline: 'middle' })
    if (s.under) { p.fillStyle = s.under; p.beginPath(); p.roundRect(x, y, w, px, px * 0.12); p.fill(); if (s.frame !== null) { Object.assign(p, { lineWidth: px * 0.06, strokeStyle: s.frame ?? s.ink }); p.beginPath(); p.roundRect(x + px * 0.05, y + px * 0.05, w - px * 0.1, px * 0.9, px * 0.1); p.stroke() } }
    p.fillStyle = s.ink
    if (s.odd) scrawl(p, s.text, x + w / 2, y + px * 0.5, w - px * 0.4, px, s.ink)
    else p.fillText(s.text, x + w / 2, y + px * 0.54)
    to.x += w + 4
    to.row = Math.max(to.row, px)
    const high = s.most ? Math.min(s.high, (s.most * px) / w) : s.high
    const [a, b] = [(high * w) / px / 2, high / 2]
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(s.lean ?? 0, s.turn ?? 0, 0, 'YXZ')).setPosition(...s.at)
    const [u0, u1, v0, v1] = [x / SIDE, (x + w) / SIDE, 1 - (y + px) / SIDE, 1 - y / SIDE]
    for (const back of s.both ? [1, -1] : [1]) {
      const c = ([[-a, -b, u0, v0], [a, -b, u1, v0], [a, b, u1, v1], [-a, b, u0, v1]] as const).map(([i, j, u, v]) => ({ q: new T.Vector3(i * back, j, 0.03 * back).applyMatrix4(m), u, v }))
      for (const i of [0, 1, 2, 0, 2, 3]) { to.at.push(...c[i].q.toArray()); to.uv.push(c[i].u, c[i].v) }
    }
  }
  return sheets.map((o) => {
    const map = new T.CanvasTexture(o.c)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    const m = still(new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.05, side: T.FrontSide }))
    m.addEventListener('dispose', () => map.dispose())
    const mesh = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(o.at, 3)).setAttribute('uv', new T.Float32BufferAttribute(o.uv, 2)), m)
    root.add(mesh)
    return mesh
  })
}

/** Two pictures of the same thing, and what is in between them is worked out while it is drawn: a leg to the front, and the other one. */
export type Pose = { q: Mesh; points: Float32Array; edges: Float32Array; /** How far a foot goes back from the one moment to the other, for whoever walks. */ tread?: number; /** Fills it in, where that takes long and hasn't been done yet. */ make?: () => void }
export const posed = (a: Draw, b: Draw = a): Pose => { const [p, r] = [drawn(a).q, a === b ? null : drawn(b).q]; return { q: p, points: r?.points ?? p.points, edges: r?.edges ?? p.edges } }
/** Everything in a world that moves and is not somebody with a name, in one mesh. many: the most there can be. */
export function troupe(root: T.Object3D, many: number, { lit = false, near = [90, 320], pale = 0, dress = (m) => m }: { dress?: (m: T.MeshLambertMaterial) => T.Material; lit?: boolean; near?: [number, number]; pale?: number } = {}) {
  const data = new Float32Array(many * 8)
  const seats = new T.DataTexture(data, 2, many, T.RGBAFormat, T.FloatType)
  const all: Pose[] = []
  const seat = <M extends T.Material>(m: M) => {
    still(m).onBeforeCompile = (shader) => {
      shader.uniforms.seats = { value: seats }
      shader.vertexShader = SEAT + shader.vertexShader.replace('void main() {', 'void main() {\nseated();').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = seatTurn * objectNormal;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = seat(position);')
    }
    m.customProgramCacheKey = () => 'troupe'
    return m
  }
  return {
    /** Tells the number it goes by from now on. */
    add(p: Pose) { if (all.length >= many) throw new Error('That is more of them than there are seats'); all.push(p); return all.length - 1 },
    set(i: number, x: number, y: number, z: number, yaw = 0, scale = 1, sway = 0, pitch = 0, roll = 0) { const o = i * 8; data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = yaw; data[o + 4] = scale; data[o + 5] = sway; data[o + 6] = pitch; data[o + 7] = roll },
    /** After all of them were set, once a picture. */
    moved: () => void (seats.needsUpdate = true),
    /** Makes whoever has yet to be made, one at each step. What is left of it build() does at once. */
    *ready(): Steps { for (const p of all) if (p.make) { p.make(); yield } },
    build() {
      for (const p of all) p.make?.()
      const join = (f: (p: Pose) => Float32Array) => { const a = new Float32Array(all.reduce((n, p) => n + f(p).length, 0)); let o = 0; for (const p of all) { a.set(f(p), o); o += f(p).length } return a }
      const who = (f: (p: Pose) => Float32Array) => { const a = new Float32Array(all.reduce((n, p) => n + f(p).length / 3, 0)); let o = 0; all.forEach((p, i) => { a.fill(i, o, (o += f(p).length / 3)) }); return a }
      const g = new T.BufferGeometry()
      for (const [name, f] of [['position', (p: Pose) => p.q.points], ['normal', (p: Pose) => p.q.normals], ['color', (p: Pose) => p.q.colors], ['other', (p: Pose) => p.points]] as const) g.setAttribute(name, new T.BufferAttribute(join(f), 3))
      g.setAttribute('who', new T.BufferAttribute(who((p) => p.q.points), 1))
      const mesh = new T.Mesh(g, lit ? seat(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })) : dress(seat(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: '#e6ebff', emissiveIntensity: pale }))))
      const shade = seat(new T.MeshDepthMaterial({ side: T.DoubleSide }))
      mesh.customDepthMaterial = shade
      mesh.castShadow = mesh.receiveShadow = !lit
      const e = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(join((p) => p.q.edges), 3)).setAttribute('other', new T.BufferAttribute(join((p) => p.edges), 3)).setAttribute('who', new T.BufferAttribute(who((p) => p.q.edges), 1))
      const pen = ink(0.7, ...near, seats)
      const l = new T.LineSegments(e, pen)
      l.raycast = mesh.raycast = () => {}
      mesh.frustumCulled = l.frustumCulled = false
      pen.addEventListener('dispose', () => { seats.dispose(); shade.dispose() })
      root.add(mesh, l)
      all.length = 0
    },
  }
}
export type Troupe = ReturnType<typeof troupe>

/** Somebody nobody has met: always the same one for the same number. size: feet from the ground to the top. Made with few faces, for a crowd. species, kind: for a place that is home to somebody, see stranger() in aliens.ts. */
export const stranger = (seed: number, size: number, who: { species?: Who; kind?: string } = {}): { alien: Alien; scale: number } => { const alien = crudely(() => anyone(seed, who)); return { alien, scale: Math.min(size / alien.high, (size * 0.8) / alien.wide) } }

/** The same shape with far fewer faces, for one of hundreds. fine: whoever was made with few faces to begin with stays whole, down to the last button that can be seen. Otherwise every lump of it is made coarser by itself, which will do from across a square. Both of its moments stay in step. */
function coarse([points, other, normals, colors]: Float32Array[], fine = false): Float32Array[] {
  const n = points.length / 3
  const [ids, own] = [new Map<string, number>(), new Int32Array(n)]
  for (let i = 0; i < n; i++) { const k = `${Math.round(points[i * 3] * 400)},${Math.round(points[i * 3 + 1] * 400)},${Math.round(points[i * 3 + 2] * 400)}`; let id = ids.get(k); if (id === undefined) ids.set(k, (id = ids.size)); own[i] = id }
  const up = Int32Array.from({ length: ids.size }, (_, i) => i)
  const top = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }
  for (let i = 0; i < n; i += 3) { up[top(own[i])] = top(own[i + 1]); up[top(own[i + 1])] = top(own[i + 2]) }
  const lumps = new Map<number, { low: number[]; high: number[]; many: number }>()
  let [low, high] = [Infinity, -Infinity]
  for (let i = 0; i < n; i++) {
    const c = top(own[i])
    let l = lumps.get(c)
    if (!l) lumps.set(c, (l = { low: [Infinity, Infinity, Infinity], high: [-Infinity, -Infinity, -Infinity], many: 0 }))
    for (let k = 0; k < 3; k++) { const v = points[i * 3 + k]; l.low[k] = Math.min(l.low[k], v); l.high[k] = Math.max(l.high[k], v) }
    l.many++
    low = Math.min(low, points[i * 3 + 1]); high = Math.max(high, points[i * 3 + 1])
  }
  if (fine) {
    const kept: number[] = []
    const seen = new Set<string>()
    for (let i = 0; i < n; i += 3) {
      const l = lumps.get(top(own[i]))!
      if (Math.max(...l.high.map((v, k) => v - l.low[k])) < (high - low) * 0.012) continue
      // paper has a face on either side of the same place, and only one of them can be drawn there
      const k = [own[i], own[i + 1], own[i + 2]].sort((a, b) => a - b)
      if (k[0] === k[1] || k[1] === k[2] || seen.has(k.join())) continue
      seen.add(k.join())
      kept.push(i, i + 1, i + 2)
    }
    return [points, other, normals, colors].map((from) => { const to = new Float32Array(kept.length * 3); kept.forEach((i, j) => { for (let k = 0; k < 3; k++) to[j * 3 + k] = from[i * 3 + k] }); return to })
  }
  // an arm is measured by how thick it is, not by how long: else it falls to pieces
  const [kinds, numbers] = [[] as { low: number[]; many: number; wide: number; thin: number }[], new Map<number, number>()]
  for (const [c, l] of lumps) { numbers.set(c, kinds.length); const d = l.high.map((v, k) => v - l.low[k]); kinds.push({ low: l.low, many: l.many, wide: Math.max(...d), thin: Math.min(...d) }) }
  const lump = own.map((o) => numbers.get(top(o))!)
  /** Coarser and coarser, until it is no more than so many faces. */
  const within = (most: number, grain = 0.7): Float32Array[] => {
    const cells = new Map<string | number, number>()
    const at = new Int32Array(n)
    // how many corners stay is known long before what they are, and that is all that counts until there are few enough
    const cellOf = kinds.map(({ many, wide, thin }) => (wide < (high - low) * 0.022 * grain ? 0 : many < 60 ? 1e-3 : grain * Math.min(wide / (wide > (high - low) * 0.35 ? 12 : wide > (high - low) * 0.1 ? 6 : 3.4), Math.max(thin * 0.55, wide / 16))))
    for (let i = 0; i < n; i++) {
      const c = lump[i]
      const l = kinds[c]
      const cell = cellOf[c]
      // a button is not to be seen from there: it goes as a whole, before anything larger falls to pieces
      if (!cell) { at[i] = -1; continue }
      const [x, y, z] = [Math.floor((points[i * 3] - l.low[0]) / cell + 0.02), Math.floor((points[i * 3 + 1] - l.low[1]) / cell + 0.02), Math.floor((points[i * 3 + 2] - l.low[2]) / cell + 0.02)]
      // what is flat has a front and a back, and they stay two
      const side = l.thin < l.wide * 0.14 ? 1 + (Math.round(normals[i * 3] * 1.2) + 1) * 9 + (Math.round(normals[i * 3 + 1] * 1.2) + 1) * 3 + Math.round(normals[i * 3 + 2] * 1.2) + 1 : 0
      const k = x < 1024 && y < 1024 && z < 1024 ? (((c * 32 + side) * 1024 + x) * 1024 + y) * 1024 + z : `${c}|${side}|${x},${y},${z}`
      let id = cells.get(k)
      if (id === undefined) cells.set(k, (id = cells.size))
      at[i] = id
    }
    const seen = new Set<number>()
    const faces: number[] = []
    for (let i = 0; i < n; i += 3) {
      const [a, b, c] = [at[i], at[i + 1], at[i + 2]]
      if (a < 0 || a === b || b === c || a === c) continue
      const [first, last] = [Math.min(a, b, c), Math.max(a, b, c)]
      const k = (first * 131_072 + (a + b + c - first - last)) * 131_072 + last
      if (seen.has(k)) continue
      seen.add(k)
      faces.push(i)
    }
    if (faces.length > most && grain < 1.7) return within(most, grain * 1.12)
    const sums = Array.from({ length: cells.size }, () => [0, 0, 0, 0, 0, 0, 0, 0, 0, 0])
    for (let i = 0; i < n; i++) {
      if (at[i] < 0) continue
      const s = sums[at[i]]
      for (let a = 0; a < 3; a++) { s[a] += points[i * 3 + a]; s[a + 6] += normals[i * 3 + a] }
      s[9]++
    }
    // the corner nearest to the middle of its cell stands for all of it: the middle itself lies inside the body, and a patch on a belly would sink into it
    const best = sums.map(() => [Infinity, 0])
    for (let i = 0; i < n; i++) { if (at[i] < 0) continue; const s = sums[at[i]]; const d = Math.hypot(points[i * 3] - s[0] / s[9], points[i * 3 + 1] - s[1] / s[9], points[i * 3 + 2] - s[2] / s[9]); if (d < best[at[i]][0]) best[at[i]] = [d, i] }
    const [p, o, m, h]: number[][] = [[], [], [], []]
    for (const i of faces) {
      const three = [at[i], at[i + 1], at[i + 2]]
      three.forEach((id, j) => { const s = sums[id]; const l = Math.hypot(s[6], s[7], s[8]); const v = best[id][1] * 3; p.push(points[v], points[v + 1], points[v + 2]); o.push(other[v], other[v + 1], other[v + 2]); if (l > s[9] * 0.3) m.push(s[6] / l, s[7] / l, s[8] / l); else m.push(...normals.subarray((i + j) * 3, (i + j) * 3 + 3));  h.push(...colors.subarray((i + j) * 3, (i + j) * 3 + 3)) })
    }
    return [p, o, m, h].map((l) => new Float32Array(l))
  }
  // whoever is as large as a house is looked at from close by
  return within(high - low > 8 ? 3000 : 1800)
}
const NONE = new Float32Array(0)
/** Somebody who is made only when it is their turn. */
export const later = (how: () => Pose): Pose => { const p: Pose = { q: { points: NONE, normals: NONE, colors: NONE, edges: NONE, feet: NONE, edgeFeet: NONE }, points: NONE, edges: NONE, make: () => { delete p.make; Object.assign(p, how()) } }; return p }
/** How fast somebody goes while they are caught at it, in feet a second. */
const PACE = 4
/** Takes somebody apart who was built to walk by themselves, and keeps two moments of it that are as far from each other as they get. */
export function caught(alien: Alien, scale: number, going: boolean, tint?: (c: T.Color) => void, keep = false): Pose {
  const parts: (T.Mesh | T.LineSegments)[] = []
  alien.root.traverse((o) => { if (o instanceof T.LineSegments || (o instanceof T.Mesh && !(o.material as T.Material).transparent)) parts.push(o) })
  // eight looks at one whole step of each leg
  const beat = Math.min(0.2, (alien.tread(PACE) / 0.6 / PACE) / 8)
  if (going) for (let i = 0; i < 12; i++) alien.tick(0.1, PACE, false)
  const moments = Array.from({ length: 8 }, () => { alien.tick(going ? beat : 0.6, going ? PACE : 0, false); alien.root.updateMatrixWorld(true); return parts.map((o) => o.matrixWorld.clone()) })
  const [p, q] = [new T.Vector3(), new T.Vector3()]
  const corners = parts.map((o) => { o.geometry.computeBoundingBox(); return [o.geometry.boundingBox!.min, o.geometry.boundingBox!.max] })
  let [best, from, to] = [-1, 0, 1]
  for (let i = 0; i < moments.length; i++) for (let j = 0; j < i; j++) {
    const d = parts.reduce((sum, _, k) => sum + corners[k].reduce((n, c) => n + p.copy(c).applyMatrix4(moments[i][k]).distanceTo(q.copy(c).applyMatrix4(moments[j][k])), 0), 0)
    if (d > best) [best, from, to] = [d, j, i]
  }
  const gather = (faces: boolean) => {
    const [a, b, n, c]: number[][] = [[], [], [], []]
    parts.forEach((o, k) => {
      if (o instanceof T.Mesh !== faces) return
      const [g, index] = [o.geometry, o.geometry.index]
      const [at, up, hue, m] = [g.getAttribute('position'), g.getAttribute('normal'), g.getAttribute('color'), o.material as T.MeshLambertMaterial]
      const [one, two, turn, color] = [moments[from][k], moments[to][k], new T.Matrix3().getNormalMatrix(moments[from][k]), new T.Color()]
      for (let k = 0; k < (index?.count ?? at.count); k++) {
        const i = index ? index.getX(k) : k
        p.fromBufferAttribute(at, i).applyMatrix4(one).multiplyScalar(scale); a.push(p.x, p.y, p.z)
        p.fromBufferAttribute(at, i).applyMatrix4(two).multiplyScalar(scale); b.push(p.x, p.y, p.z)
        if (!faces) continue
        if (up) p.fromBufferAttribute(up, i).applyMatrix3(turn).normalize(); else p.set(0, 1, 0)
        n.push(p.x, p.y, p.z)
        if (hue && m.vertexColors) color.fromBufferAttribute(hue, i); else color.copy(m.color)
        tint?.(color)
        c.push(color.r, color.g, color.b)
      }
    })
    return [a, b, n, c].map((l) => new Float32Array(l))
  }
  const [points, other, normals, colors] = coarse(gather(true), !keep)
  const [edges, edges2] = gather(false)
  if (!keep) alien.dispose()
  const none = new Float32Array(0)
  return { q: { points, normals, colors, edges, feet: none, edgeFeet: none }, points: other, edges: edges2, tread: alien.tread(PACE) * scale }
}

/** Whoever has a name is a dozen meshes, which is too many for somebody across a square. Beyond so many feet a still of them stands there instead. Call it once everybody is in place, and before the troupe is built. */
export function atDistance(s: Stage, t: Troupe, near = 62) {
  const all = s.folk.map((f) => ({ f, i: t.add(later(() => {
    const o = f.alien.root
    const [at, turn] = [o.position.clone(), o.rotation.clone()]
    o.position.set(0, 0, 0); o.rotation.set(0, 0, 0)
    const p = caught(f.alien, 1, false, undefined, true)
    o.position.copy(at); o.rotation.copy(turn)
    return p
  })) }))
  s.turns.push((_, time) => { for (const { f, i } of all) { const o = f.alien.root; o.visible = Math.hypot(f.x - s.me.x, f.z - s.me.z) < near; t.set(i, o.position.x, o.position.y, o.position.z, o.rotation.y, o.visible ? 0 : 1, 0.5 + 0.5 * Math.sin(time * 1.6 + i)) } })
}
/** Those who were caught once stay that way for the next visit. */
const known = new Map<string, Pose>()

type Walker = { i: number; path: Corner[]; ends: number[]; at: number; speed: number; going: number; yaw: number; step: number; p: Pose; tall: number }
type Stander = { i: number; at: Corner; face: number; beat: number }
/** Whoever is out and about. Walkers go around a path for good, and wait for whoever is in their way. */
export function crowd(s: Stage, t: Troupe, { tint, seed = 1, many: most = 34, home, homely = 0.35, keeps }: { /** Where nobody walks right now, if anywhere. */ keeps?: () => ((at: Corner) => boolean) | null; tint?: (c: T.Color) => void; seed?: number; /** How many different ones there are of those who walk, and of those who stand. */ many?: number; /** Whose place it is, and how much of the crowd is theirs. The rest is anybody. */ home?: Who; homely?: number } = {}) {
  const [walkers, standers]: [Walker[], Stander[]] = [[], []]
  const roll = dice(seed)
  let n = seed * 100
  const local = dice(seed + 977)
  /** Most are about as tall as one is, some barely reach a knee, and a few have to mind the signs. */
  const size = () => { const k = roll(); return k < 0.12 ? 1 + roll() * 1.6 : k > 0.93 ? 9 + roll() * 5 : 4 + roll() * 3.4 }
  /** Not everybody is one of a kind. After a while one sees somebody again, further down the street. */
  const pool: { p: Pose; tall: number; going: boolean }[] = []
  const someone = (going: boolean, tall?: number) => {
    const same = pool.filter((o) => o.going === going && (tall === undefined || Math.abs(o.tall - tall) < 0.5))
    if (same.length >= (tall === undefined ? most : 7)) { const o = same[Math.floor(roll() * same.length)]; return { i: t.add(o.p), tall: o.tall, p: o.p } }
    const high = tall ?? size()
    const species = home && local() < homely ? home : undefined
    const key = `${n} ${high.toFixed(2)} ${going} ${species ?? ''}`
    let p = tint ? undefined : known.get(key)
    if (!p) { const who = n; p = later(() => { const { alien, scale } = stranger(who, high, { species }); return caught(alien, scale, going, tint) }); if (!tint) known.set(key, p) }
    n++
    pool.push({ p, tall: high, going })
    return { i: t.add(p), tall: high, p }
  }
  const where = (w: Walker, at: number): Corner => { const k = Math.max(1, w.ends.findIndex((e) => e > at)); const u = (at - w.ends[k - 1]) / (w.ends[k] - w.ends[k - 1] || 1); return [0, 1, 2].map((i) => w.path[k - 1][i] + (w.path[k][i] - w.path[k - 1][i]) * u) as Corner }
  s.turns.push((dt, time) => {
    const shut = keeps?.() ?? null
    for (const w of walkers) {
      const whole = w.ends[w.ends.length - 1]
      // whoever is in there has already gone through, and whoever comes to it waits
      if (shut) for (let far = 0; far < whole && shut(where(w, w.at)); far += 2) w.at = (w.at + 2) % whole
      const held = !!shut && shut(where(w, (w.at + 3) % whole))
      const k = Math.max(1, w.ends.findIndex((e) => e > w.at))
      const [a, b] = [w.path[k - 1], w.path[k]]
      const u = (w.at - w.ends[k - 1]) / (w.ends[k] - w.ends[k - 1] || 1)
      const [x, y, z] = [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * u)
      const [dx, dz] = [b[0] - a[0], b[2] - a[2]]
      const l = Math.hypot(dx, dz) || 1
      const [mx, mz] = [s.me.x - x, s.me.z - z]
      const near = held || (Math.hypot(mx, mz) < 5 && (mx * dx + mz * dz) / l > 0)
      w.going += ((near ? 0 : 1) - w.going) * Math.min(1, dt * 6)
      w.at = (w.at + w.speed * w.going * dt) % whole
      w.step += w.speed * w.going * dt * Math.PI / Math.max(0.4, w.p.tread ?? w.tall * 0.4)
      const to = Math.atan2(-dx, -dz)
      w.yaw += Math.atan2(Math.sin(to - w.yaw), Math.cos(to - w.yaw)) * Math.min(1, dt * 5)
      t.set(w.i, x, y + Math.cos(w.step) ** 2 * 0.06 * w.going, z, w.yaw, 1, 0.5 + 0.33 * Math.asin(0.985 * Math.sin(w.step)) * w.going)
    }
    for (const o of standers) t.set(o.i, ...o.at, o.face + Math.sin(time * 0.4 + o.beat) * 0.12, 1, 0.5 + 0.5 * Math.sin(time * 1.6 + o.beat))
    t.moved()
  })
  return {
    /** face: where they look, 0 is to -z. */
    stand: (x: number, y: number, z: number, face: number, tall?: number) => void standers.push({ i: someone(false, tall).i, at: [x, y, z], face, beat: roll() * 6 }),
    /** path: where it goes, back to the beginning by itself. many: how many of them go around it. */
    walk(path: Corner[], many: number, tall?: number) {
      const round = [...path, path[0]]
      const ends = round.map(() => 0)
      for (let i = 1; i < round.length; i++) ends[i] = ends[i - 1] + Math.hypot(round[i][0] - round[i - 1][0], round[i][1] - round[i - 1][1], round[i][2] - round[i - 1][2])
      for (let i = 0; i < many; i++) {
        const o = someone(true, tall)
        // each a little off the middle, so that nobody walks inside of somebody
        const off = (roll() - 0.5) * 3
        walkers.push({ i: o.i, path: round.map(([x, y, z]): Corner => [x + off, y, z + off * 0.7]), ends, at: ((i + roll() * 0.7) / many) * ends[ends.length - 1], speed: 2.4 + o.tall * 0.28 + roll(), going: 1, yaw: 0, step: roll() * 6, p: o.p, tall: o.tall })
      }
    },
  }
}
/** Something along a loop, for what drives, floats or flies: where it is and which way it looks, at so many feet along it. */
export function loop(points: [number, number, number][], round = 0.2) {
  const c = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)), true, 'catmullrom', round)
  c.arcLengthDivisions = 400
  const long = c.getLength()
  const [p, q] = [new T.Vector3(), new T.Vector3()]
  return { long, at(feet: number) { const u = (((feet / long) % 1) + 1) % 1; c.getPointAt(u, p); c.getPointAt((u + 4 / long) % 1, q); return { x: p.x, y: p.y, z: p.z, yaw: Math.atan2(-(q.x - p.x), -(q.z - p.z)), pitch: Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z)) } } }
}
