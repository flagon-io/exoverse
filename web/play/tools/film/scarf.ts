/**
 * The pictures of the prologue on /lore: "Half a Scarf". The whole script is in docs/comics/the-nine.md, and what is said over the pictures is in
 * content/comics/half-a-scarf/issue.json. film.panels() takes them all, film.panels(['scarf-1']) only some.
 */
import * as T from 'three'
import { buildAlien, stranger, type Shape } from '@/scene/people/aliens'
import { startGoo } from '@/scene/things/goo'
import { Lump } from '@/scene/people/species/kit'
import { pen, Solid } from '@/engine/paint/solid'
import { worm } from '@/engine/paint/clay'
import { still } from '@/scene/earth/land'
import { letter, Pile } from '@/scene/kit/kit'
import { Mark, MARKS } from '@/scene/kit/marks'
import type { Feeling } from '@/rules/people/faces'
import { dice } from '@/rules/base/rough'
import type { Printed } from './print'
import { keystone } from './ring'
import { band, ground } from './band'
import { GRAVEL, landing } from './landing'
import { grab } from './hands'
import type { V } from './studio'

/** Every one of them is printed, see print.ts. size: in pixels. seconds: how long it takes until it begins anew, if it moves at all. at: when it stands still. */
export type Panel = { size: [number, number]; seconds?: number; at?: number; /** How much of a page it goes across. */ share?: number; /** What has to be there before it can be made. */ before?: () => Promise<void>; make: () => Printed }
export const v = (p: V) => new T.Vector3(...p)
const FLESH = still(new T.MeshLambertMaterial({ vertexColors: true }))
export const flat = (color: string, opacity = 1) => still(new T.MeshBasicMaterial({ color, fog: false, side: T.DoubleSide, transparent: opacity < 1, opacity, depthWrite: opacity === 1 }))
const [RED, CREAM, INK, DARKWOOD, WARM] = ['#d8402f', '#ffe9c4', '#2b2438', '#5a3a42', '#ffd98a']

// ---------- light, and what is behind everything ----------
export type Air = { /** From straight up down to where it meets the ground. */ sky: string[]; sun: string; way: V; power?: number; over: string; under: string; much?: number; stars?: number; disc?: string; shade?: number }
export const DUSK: Air = { sky: ['#30235e', '#43307a', '#633a8c', '#944a8c', '#cf617a', '#f28a5a', '#ffb74e', '#ffd36a'], sun: '#ffb884', way: [-0.42, 0.34, -1], power: 1.1, over: '#c3b2ff', under: '#8a5a86', much: 0.78, disc: '#fff2c0' }
export const NIGHT: Air = { sky: ['#0f1030', '#141640', '#1b1f52', '#262a66', '#34397c', '#474b92'], sun: '#a9b8ff', way: [0.5, 0.7, 0.35], power: 0.62, over: '#8f9cff', under: '#3a3266', much: 0.5, stars: 260 }
export const GREEN: Air = { sky: ['#14405c', '#1c5a70', '#2f8084', '#5cab96', '#a2d3a2', '#ece9a4'], sun: '#fff0b0', way: [-0.6, 0.5, -0.5], power: 0.95, over: '#bff0e8', under: '#5a7a5a', much: 0.7, stars: 40, disc: '#fffbe0' }
export function stage({ sky, sun, way, power = 1, over, under, much = 0.6, stars = 0, disc, shade = 60 }: Air) {
  const scene = new T.Scene()
  // bands, as they are printed: the lower ones are narrow
  const c = Object.assign(document.createElement('canvas'), { width: 4, height: 1024 })
  const p = c.getContext('2d')!
  sky.forEach((color, i) => { p.fillStyle = color; const from = i ? 512 * (1 - 0.6 * (1 - i / sky.length) ** 1.5) : 0; p.fillRect(0, from, 4, 1024) })
  const paper = new T.CanvasTexture(c)
  paper.colorSpace = T.SRGBColorSpace
  paper.magFilter = paper.minFilter = T.LinearFilter
  paper.generateMipmaps = false
  const dome = new T.Mesh(new T.SphereGeometry(5000, 48, 48), still(new T.MeshBasicMaterial({ map: paper, side: T.BackSide, fog: false, depthWrite: false })))
  dome.renderOrder = -100
  scene.add(dome)
  const toSun = v(way).normalize()
  const light = new T.DirectionalLight(sun, Math.PI * power)
  light.position.copy(toSun).multiplyScalar(300)
  light.castShadow = true
  light.shadow.mapSize.set(4096, 4096)
  Object.assign(light.shadow.camera, { left: -shade, right: shade, top: shade, bottom: -shade, near: 1, far: 900 })
  light.shadow.bias = -0.0005
  light.shadow.normalBias = 0.22
  scene.add(light, light.target, new T.HemisphereLight(over, under, Math.PI * much))
  const roll = dice(41)
  if (stars) {
    const all = Array.from({ length: stars }, () => new T.Vector3().setFromSphericalCoords(4700, Math.acos(0.06 + roll() * 0.9), roll() * Math.PI * 2))
    scene.add(new T.Points(new T.BufferGeometry().setFromPoints(all), still(new T.PointsMaterial({ color: '#e8e4ff', size: 4, sizeAttenuation: false, fog: false, depthWrite: false }))))
  }
  if (disc) { const o = new T.Mesh(new T.CircleGeometry(230, 48), flat(disc)); o.position.set(-1500, 90, -4300); o.lookAt(0, 90, 0); scene.add(o) }
  return { scene, light }
}
/** Built once, and painted flat. */
export function build(root: T.Object3D, draw: (m: Mark) => void, at: V = [0, 0, 0], turn = 0) {
  const [lit, all, light] = [new Solid(), new Pile(), new Pile()]
  let made: Mark | null = null
  const own = new T.Group()
  all.put((q) => { made = new Mark(q, lit, '#6f7f8e'); draw(made) }).build(own, { far: [700, 4000] })
  const shining = lit.arrays()
  if (shining.points.length) light.put({ q: shining, fine: new Float32Array(0) }).build(own, { lit: true })
  const { signs } = made as unknown as Mark
  if (signs.length) letter(own, signs)
  own.position.set(...at)
  own.rotation.y = turn
  root.add(own)
  return own
}
/** Light around a lamp: two flat rings of it, the way a printer does it. */
export function halo(root: T.Object3D, at: V, r: number, color = '#ffc860', much = 0.2) {
  const all = [1, 0.62].map((k) => { const o = new T.Mesh(new T.CircleGeometry(r * k, 40), flat(color, much)); o.position.set(...at); o.renderOrder = 5; root.add(o); return o })
  return (camera: T.Camera) => { for (const o of all) o.quaternion.copy(camera.quaternion) }
}

// ---------- who is in it ----------
export type Clasp = { side: -1 | 1; on: V; along: V; palm?: V; size?: number; /** How far the elbow is out. */ out?: number }
type Arm = { side: -1 | 1; low?: boolean; /** Forward, and to the side. */ up: number; out?: number }
export function actor(shape: Shape, skin: string, wear: string, kind: string, size: number) {
  const a = buildAlien(shape, skin, wear, undefined, undefined, kind)
  a.root.scale.setScalar(size)
  a.root.traverse((o) => { if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true })
  const limb = (side: number, low = false) => { let found: T.Object3D | null = null; const [x, y] = low ? [0.62, 2.45] : [0.6, 3.25]; a.root.traverse((o) => { if (Math.abs(o.position.x - side * x) < 1e-3 && Math.abs(o.position.y - y) < 1e-3) found = o }); return found! as T.Object3D }
  let pose: Arm[] = []
  const clasped: T.Group[] = []
  return {
    ...a,
    at(x: number, y: number, z: number, turn = 0) { a.root.position.set(x, y, z); a.root.rotation.y = turn; return this },
    face(what: Feeling, look?: V) { a.feel(what); a.look(look ? v(look) : null); return this },
    hold(...arms: Arm[]) { pose = arms; return this },
    /** Closes hands around wool, or whatever else goes through there: on is a spot in its own feet, and along the way it goes. These have all of their fingers, and take the place of its own. */
    clasp(...hands: Clasp[]) {
      for (const g of clasped.splice(0)) g.removeFromParent()
      for (const { side, on, along, palm = [0, -0.35, 1] as V, size: big = 0.46, out = 0.34 } of hands) {
        const own = limb(side)
        own.visible = false
        const g = new T.Group()
        a.root.add(g)
        clasped.push(g)
        const shoulder: V = [side * 0.62, 3.22, -0.08]
        const elbow: V = [(shoulder[0] + on[0]) / 2 + side * out, Math.min(shoulder[1], on[1]) - 0.42, (shoulder[2] + on[2]) / 2 + 0.16]
        const h = grab(g, { pose: 'hold', on, along, palm, side, from: elbow, size: big, colors: [skin, wear, wear], bare: true })
        const wrist = h.userData.wrist as V
        const sleeve = kind === 'child' ? skin : wear
        const c = new Lump(new T.Color(sleeve))
        const near = v(elbow).lerp(v(wrist), 0.86).toArray() as V
        c.add(worm([shoulder, elbow, near], [0.17, 0.15, 0.115], { sides: 12, steps: 16 }), new T.Color(sleeve)).add(worm([v(elbow).lerp(v(wrist), 0.7).toArray() as V, wrist], [0.1, 0.095], { sides: 12, steps: 4 }), new T.Color(skin))
        if (kind !== 'child') c.add(worm([v(elbow).lerp(v(wrist), 0.74).toArray() as V, near], [0.17, 0.17], { sides: 12, steps: 3 }), new T.Color('#fff1e4'))
        c.into(g, FLESH)
        g.traverse((o) => { if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true })
      }
      return this
    },
    live(s: number, { talk = false, speed = 0 } = {}) { a.tick(s, speed, talk); if (clasped.length) for (const side of [-1, 1]) limb(side, true)?.rotation.set(0, 0, 0); for (const { side, low, up, out = 0 } of pose) limb(side, low).rotation.set(up, 0, side * out); a.root.updateMatrixWorld(true) },
    /** Where a hand is, in the scene. */
    hand: (side: -1 | 1, low = false) => limb(side, low).localToWorld(low ? v([side * -0.2, -0.36, -0.66]) : v([side * 0.48, -1.55, -0.56])),
    /** A spot on it, in its own feet. */
    spot: (p: V) => a.root.localToWorld(v(p)),
  }
}
export type Actor = ReturnType<typeof actor>
export const father = () => actor('moth', '#c9a888', '#2f4a78', 'adult', 1.1)
export const nim = () => actor('moth', '#e2c29a', '#3a4660', 'child', 0.58)

// ---------- the scarf ----------
const [N, M] = [72, 7]
/** How it is gathered around a hand that holds it: there it is a rope, and it opens again on both sides, in folds. */
const CLOSED = 0.34
/** Wool, along a way. ends: whether it has its stripes where it begins and where it ends. */
export class Wool {
  readonly root = new T.Group()
  private p = new Float32Array(N * M * 2 * 6 * 3)
  private c = new Float32Array(N * M * 2 * 6 * 3)
  private e = new Float32Array(N * 4 * 6)
  private f = new Float32Array(2 * M * 6 * 3)
  private g = new T.BufferGeometry()
  private l = new T.BufferGeometry()
  private h = new T.BufferGeometry()
  constructor(private wide: number, private ends: [boolean, boolean] = [false, true]) {
    this.g.setAttribute('position', new T.BufferAttribute(this.p, 3)).setAttribute('color', new T.BufferAttribute(this.c, 3))
    this.l.setAttribute('position', new T.BufferAttribute(this.e, 3))
    this.h.setAttribute('position', new T.BufferAttribute(this.f, 3))
    const mesh = new T.Mesh(this.g, still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: '#8a1408', emissiveIntensity: 0.55 }))) // red also in blue light
    const fringe = new T.Mesh(this.h, still(new T.MeshLambertMaterial({ color: CREAM, side: T.DoubleSide })))
    mesh.castShadow = mesh.receiveShadow = fringe.castShadow = true
    this.root.add(mesh, fringe, new T.LineSegments(this.l, still(pen(0.8))))
    this.root.traverse((o) => { o.frustumCulled = false })
    const [red, cream] = [new T.Color(RED), new T.Color(CREAM)]
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N
      const near = Math.min(ends[0] ? u : 1, ends[1] ? 1 - u : 1)
      const color = (near > 0.05 && near < 0.09) || (near > 0.125 && near < 0.165) ? cream : red
      for (let k = 0; k < M * 12; k++) color.toArray(this.c, (i * M * 12 + k) * 3)
    }
  }
  /** side: which way its breadth goes, at a place from 0 to 1. held: where hands are closed around it. */
  set(way: T.Vector3[], side: (u: number) => T.Vector3, held: T.Vector3[] = []) {
    const curve = new T.CatmullRomCurve3(way, false, 'centripetal')
    const tips: { at: T.Vector3[]; to: T.Vector3 }[] = []
    const rows = Array.from({ length: N + 1 }, (_, i) => {
      const u = i / N
      const [at, to, w] = [curve.getPointAt(u), curve.getTangentAt(u), side(u)]
      w.addScaledVector(to, -w.dot(to)).normalize()
      const n = to.clone().cross(w).normalize()
      const shut = held.reduce((most, h) => Math.max(most, 1 - T.MathUtils.smoothstep(h.distanceTo(at), this.wide * 0.3, this.wide * 1.9)), 0)
      const half = (this.wide / 2) * (1 - (1 - CLOSED) * shut)
      const thick = 0.045 + this.wide * 0.09 * shut
      // folds: they run along it, deepest next to a hand, and hardly there where it hangs free
      const deep = this.wide * (0.03 + 0.1 * Math.sin(Math.PI * Math.min(1, shut * 1.15)))
      const ring = (k: 1 | -1) => Array.from({ length: M + 1 }, (_, j) => {
        const x = (j / M) * 2 - 1
        const up = k * thick * Math.sqrt(1 - x * x * 0.92) + deep * Math.sin(x * 5.2 + 0.6 + u * 2) * (1 - x * x * 0.5)
        return at.clone().addScaledVector(w, x * half).addScaledVector(n, up)
      })
      const both = [ring(1), ring(-1)]
      if (i === 0 || i === N) tips.push({ at: both[0], to: to.clone().multiplyScalar(i ? 1 : -1) })
      return both
    })
    let [i, j] = [0, 0]
    for (let r = 0; r < N; r++) {
      for (const k of [0, 1]) for (let m = 0; m < M; m++) {
        const [a, b, c, d] = [rows[r][k][m], rows[r][k][m + 1], rows[r + 1][k][m + 1], rows[r + 1][k][m]]
        for (const q of k ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) { q.toArray(this.p, i); i += 3 }
      }
      for (const m of [0, M]) { rows[r][0][m].toArray(this.e, j); rows[r + 1][0][m].toArray(this.e, j + 3); j += 6 }
    }
    // a fringe, where it has its stripes
    let f = 0
    tips.forEach(({ at, to }, e) => {
      for (let m = 0; m < M; m++) {
        const [a, b] = [at[m].clone().lerp(at[m + 1], 0.12), at[m].clone().lerp(at[m + 1], 0.82)]
        const down = to.clone().multiplyScalar(this.ends[e] ? 0.26 + 0.05 * ((m * 5) % 3) : 0)
        const [c, d] = [b.clone().add(down), a.clone().add(down)]
        for (const q of [a, b, c, a, c, d]) { q.toArray(this.f, f); f += 3 }
      }
    })
    for (const g of [this.g, this.l, this.h]) g.getAttribute('position').needsUpdate = true
    this.g.computeVertexNormals()
    this.h.computeVertexNormals()
    return this
  }
}
/** Around a neck, twice. Sits on somebody, in their own feet. */
export function collar(who: Actor, y = 3.78, r = 0.92) {
  const c = new Lump(new T.Color(RED))
  for (const [dy, k, tilt] of [[0, 1, 0.1], [0.24, 0.9, -0.08]] as const) c.add(new T.TorusGeometry(r * k, 0.2, 8, 30).rotateX(Math.PI / 2 + tilt).translate(0, y + dy, -0.04), new T.Color(RED).offsetHSL(0, 0, dy ? 0.03 : 0))
  const g = new T.Group()
  c.into(g, FLESH)
  g.traverse((o) => { o.castShadow = true })
  who.root.add(g)
}

// ---------- where it is ----------
export const DECK = 2
/** What stands behind the lamps, the paler the farther away: gables, towers and a few people who are up. */
export function town(scene: T.Object3D) {
  const roll = dice(23)
  for (const [far, many, color, high] of [[-190, 17, '#8d4f86', 36], [-138, 13, '#5f3a78', 25], [-104, 9, '#3d2a5e', 18]] as const) build(scene, (m) => m.each(many, (i) => {
    const wide = 14 + roll() * 9
    const [x, h] = [(i - (many - 1) / 2) * 25 + roll() * 8, high * (0.55 + roll() * 0.75)]
    // neither in front of the lamps, nor of the sun
    if ((far > -110 && Math.abs(x - 6) < 34) || Math.abs(x - far * 0.36) < 17) return
    m.box(x, 0, far, wide, h, 12, color, true)
    if (roll() < 0.35) m.box(x + wide * 0.2, h, far, wide * 0.34, h * 0.4, 8, color, true).cut([[x + wide * 0.2 - wide * 0.24, h * 1.4], [x + wide * 0.2 + wide * 0.24, h * 1.4], [x + wide * 0.2, h * 1.4 + 13]], far, 8, color)
    else m.cut([[x - wide * 0.56, h], [x + wide * 0.56, h], [x + wide * (roll() - 0.5) * 0.4, h + wide * 0.62]], far, 12, color)
    for (let k = 0; k < 4; k++) if (roll() < 0.55) m.shine(x + (roll() - 0.5) * wide * 0.66, h * (0.2 + roll() * 0.6), far + 6.4, 1.8, 2.8, 0.3, WARM)
  }))
}
/** The edge of the wharf where they live: planks, the water, and the lamps on the other side. */
export function wharf(air: Air = DUSK) {
  const { scene } = stage(air)
  build(scene, MARKS.vesper, [6, 0, -84], -0.3)
  town(scene)
  const water = new T.Mesh(new T.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), still(new T.MeshLambertMaterial({ color: '#5b3f7c' })))
  water.position.set(0, 0.1, 0)
  water.receiveShadow = true
  scene.add(water)
  // what the lamps leave on the water
  const roll = dice(7)
  const glints: T.Mesh[] = []
  for (let i = 0; i < 74; i++) { const o = new T.Mesh(new T.PlaneGeometry(1.4 + roll() * 4.4, 0.55).rotateX(-Math.PI / 2), flat(roll() < 0.6 ? '#ffb45c' : '#e8788a')); o.position.set(-58 + roll() * 122, 0.2, -14 - roll() ** 0.7 * 62); o.userData.t = roll() * 6; scene.add(o); glints.push(o) }
  build(scene, (m) => {
    m.each(24, (i) => m.box(-46 + i * 4, DECK - 0.4, 8, 3.85, 0.4, 38, i % 3 ? '#9a6650' : '#8a5a4a', true))
    m.box(0, DECK - 1.3, -10.6, 96, 0.9, 0.8, DARKWOOD, true).each(6, (i) => { const x = [-46, -32, -18, 20, 34, 46][i]; m.can(x, -2, -10.4, 0.7, 6.4, DARKWOOD, 0.7, 9).can(x, 4.4, -10.4, 0.85, 0.4, '#c98a5a', 0.85, 9) })
  })
  // and the houses behind one's back
  build(scene, (m) => m.each(7, (i) => {
    const [x, h, c] = [-48 + i * 16, 15 + ((i * 5) % 7), ['#5a4a78', '#6d5488', '#4c4470'][i % 3]]
    m.box(x, 0, 33, 14.6, h, 12, c).cut([[x - 8.4, h], [x + 8.4, h], [x, h + 7]], 33, 13, '#3b2f56')
    for (const [dx, y] of [[-3.6, 4], [3.6, 4], [-3.6, 10], [3.6, 10]]) if ((i + dx + y) % 5 > 1) m.box(x + dx, y - 0.3, 26.9, 3.4, 4.2, 0.4, INK, true).shine(x + dx, y, 26.6, 2.7, 3.6, 0.3, (i + y) % 2 ? WARM : '#ffb86a')
  }))
  return { scene, lap(s: number) { for (const o of glints) { o.userData.t += s; o.scale.x = 0.75 + 0.35 * Math.sin(o.userData.t * 1.6) } } }
}
/** A ring of wood, and light in it. */
export function portal(scene: T.Object3D, at: V, r: number, turn = 0, tint = '#2f8dff', frame = '#b9744a') {
  const g = new T.Group()
  g.position.set(...at)
  g.rotation.y = turn
  const canvas = document.createElement('canvas')
  const goo = startGoo(canvas, tint)!
  const paint = (time: number) => goo.draw({ time, open: 0.42, hole: 0, sign: 0, done: 0, splash: 1 }, [768, 768])
  let time = 3
  paint(time)
  const skin = new T.CanvasTexture(canvas)
  skin.colorSpace = T.SRGBColorSpace
  g.add(new T.Mesh(new T.PlaneGeometry(r * 2.3, r * 2.3), new T.MeshBasicMaterial({ map: skin, transparent: true, alphaTest: 0.5, fog: false, side: T.DoubleSide })))
  build(g, (m) => { keystone(m, [0, 0, 0], r * 1.02, frame, tint).arch(0, 0, 0, r * 1.02, Math.min(0.42, r * 0.12), frame, 0, 1).each(8, (i) => { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; m.glow(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02, 0, Math.min(0.6, r * 0.13), '#ffd98a') }).box(-r * 0.62, -r * 1.12, 0, 1.3, r * 0.36, 2.4, DARKWOOD, true).box(r * 0.62, -r * 1.12, 0, 1.3, r * 0.36, 2.4, DARKWOOD, true) })
  const glow = new T.PointLight(tint, 260 * Math.min(1, r / 5), 40, 1.7)
  glow.position.set(0, 0, 2.5)
  g.add(glow)
  scene.add(g)
  return { root: g, tick(s: number) { time += s; paint(time); skin.needsUpdate = true } }
}
/** The long way: hills in the dark, a path, a lamp at every bend, and at its end the steps from which the bridge goes up. lit: whether anybody has been by to
 * light them. Where nobody has, the bridge has lost its colors, and pieces of it are gone. */
export const BENDS: [number, number][] = [[-3, 22], [5, 4], [16, -14], [10, -34], [-10, -50], [-30, -66], [-34, -90], [-12, -112], [14, -124]]
export function path(lit: boolean, inn = true, lamps?: [number, number, burns?: boolean][]) {
  const { scene } = stage({ ...NIGHT, shade: 150, ...(lit ? {} : { much: 0.5, power: 0.55 }) })
  const high = (x: number, z: number) => 7 * Math.sin(x / 34 + 1.2) * Math.cos(z / 41) + 3 * Math.sin(x / 15 + z / 23) + Math.max(0, -z - 30) * 0.02
  const land = new T.PlaneGeometry(900, 900, 220, 220).rotateX(-Math.PI / 2)
  const p = land.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setY(i, high(p.getX(i), p.getZ(i)))
  land.computeVertexNormals()
  const soil = new T.Mesh(land, still(new T.MeshLambertMaterial({ color: lit ? '#8fa0dc' : '#7383c4' })))
  soil.receiveShadow = true
  scene.add(soil)
  const bends: [number, number][] = lit ? [[-3, 22], [5, 4], [15, -12], [13, -28], [2, -40], [-6, -48]] : BENDS
  // it begins behind whoever looks
  band(scene, ground([[-22, 62], ...bends], high, 2.3), GRAVEL)
  const halos: { glow: (c: T.Camera) => void }[] = []
  // a lamp stands where there is an inn
  const posts = lamps ?? [lit ? [-19, -37] : [-20, -34]]
  posts.forEach(([px, pz, burns = lit]) => {
    build(scene, (m) => m.lamp(0, 0, 9, WARM, burns), [px, high(px, pz) - 0.3, pz])
    if (burns) halos.push({ glow: halo(scene, [px, high(px, pz) + 10.6, pz], 5) })
  })
  const [ex, ez] = bends.at(-1)!
  const up = landing(scene, [ex, high(ex, ez) - 0.3, ez - 4], lit ? { to: [60, 260, -620], swing: -30, steep: 0.5, wide: 2.6, k: 1.2 } : { to: [230, 240, -720], swing: -60, steep: 0.5, wide: 3.4, k: 1.5, on: false, strip: 'pale', left: [[0, 0.17], [0.2, 0.43]] })
  halos.push(up)
  const at: V = [-31, high(-31, -42) - 0.8, -42]
  if (inn) {
    build(scene, (m) => {
      m.box(0, 0, 0, 24, 11, 14, '#8a5f86').cut([[-14, 11], [14, 11], [8, 20], [-8, 20]], 0, 16, '#4b2f62').box(7, 14, -3, 3, 10, 3, '#6d4a6e', true)
      m.box(-6, 0, 7.2, 5.4, 8.6, 0.6, INK, true).shine(-6, 0.2, 7.5, 4.4, 7.8, 0.4, '#ffd98a')
      for (const x of [1.4, 7.4]) m.box(x, 3, 7.2, 4.4, 4.6, 0.6, INK, true).shine(x, 3.4, 7.5, 3.5, 3.8, 0.4, '#ffc25e')
      m.bar([-11, 9.4, 7], [-11, 9.4, 12], 0.4, INK).box(-11, 5.8, 11.4, 3.8, 3, 0.4, '#e8b04a', true)
    }, at, 0.45)
    halos.push({ glow: halo(scene, [at[0] + 1, at[1] + 5, at[2] + 9], 10, '#ffb84e', 0.16) })
  }
  return { scene, high, inn: at, glow: (c: T.Camera) => { for (const h of halos) h.glow(c) } }
}

// ---------- the panels ----------
export const lens = (fov: number, from: V, to: V) => { const c = new T.PerspectiveCamera(fov, 16 / 9, 0.3, 12_000); c.position.set(...from); c.lookAt(...to); return c }
export const way = (...p: V) => () => v(p)
/** From one spot to another, with a sag. push: how far it comes to the front. */
export const hang = (from: T.Vector3, to: T.Vector3, sag: number, push = 0) => [from, ...([[0.25, 0.75, 1], [0.55, 1, 1], [0.85, 0.45, 0.5]] as const).map(([k, s, f]) => from.clone().lerp(to, k).add(v([0, -sag * s, push * f]))), to]
export const settle = (tick: (s: number) => void, seconds = 1.5) => { for (let t = 0; t < seconds; t += 0.05) tick(0.05) }
/** How somebody holds the end of it: in two fists in front of the chest, one above the other, and the rest hangs down. from: on which side it comes, -1 is their left. Answers the way of it through the hands, in the scene, and where they are. */
export const snug = (who: Actor, from: -1 | 1, { tail = 1.5, size = 0.46, up = 0 } = {}) => {
  const [a, b]: V[] = [[from * 0.42, 3.02 + up, -1.02], [-from * 0.3, 2.62 + up, -1.08]]
  const along = v(b).sub(v(a)).toArray() as V
  who.clasp({ side: from, on: a, along, size }, { side: -from as 1 | -1, on: b, along, size })
  return () => ({ held: [who.spot(a), who.spot(b)], way: [who.spot(a), who.spot(b), who.spot([-from * 0.58, 2.62 + up - tail * 0.45, -1.06]), who.spot([-from * 0.62, 2.62 + up - tail, -0.98])] })
}
/** Both of them, on the wharf. */
export function both(from: V, to: V, fov: number, set: (o: { dad: Actor; kid: Actor; scene: T.Scene; wool: (wide: number, ends?: [boolean, boolean]) => Wool; /** Whoever matters, and who comes out of the panel. */ mark: (who: T.Object3D[], out?: T.Object3D[]) => void }) => (t: number, s: number) => void, air?: Air): Printed {
  const { scene, lap } = wharf(air)
  const [dad, kid, camera] = [father(), nim(), lens(fov, from, to)]
  collar(dad)
  scene.add(dad.root, kid.root)
  const [who, out]: T.Object3D[][] = [[dad.root, kid.root], []]
  const tick = set({ dad, kid, scene, wool: (wide, ends) => { const o = new Wool(wide, ends); scene.add(o.root); who.push(o.root); return o }, mark(a, b = []) { who.splice(0, who.length, ...a); out.push(...b) } })
  settle((s) => tick(0, s))
  return { scene, camera, reach: 260, who, out, tick(t, s) { lap(s); tick(t, s) } }
}
/** Many people of one opinion. */
function crowd(seed: number, side: number, text: string, color: string, dot: string): Printed {
  const { scene } = stage({ sky: [color, color], sun: '#fff1d8', way: [side * 0.6, 0.8, 1], over: '#ffffff', under: dot, much: 0.62, shade: 40 })
  const roll = dice(seed)
  const all = Array.from({ length: 19 }, (_, i) => {
    // nobody whose head one can't see: in a crowd that is a mistake and not a joke
    const o = stranger(seed * 40 + i * 7 + (seed === 11 && i === 4 ? 1 : 0))
    const row = Math.floor(i / 7)
    o.root.position.set(side * (-9 + (i % 7) * 3.7 + row * 1.7 + roll() * 0.8), 0, -row * 4.4)
    o.root.rotation.y = Math.PI + side * (0.75 + roll() * 0.3)
    o.root.traverse((m) => { if (m instanceof T.Mesh) m.castShadow = m.receiveShadow = true })
    o.feel((['annoyed', 'annoyed', 'surprised', 'worried', 'annoyed'] as const)[i % 5])
    scene.add(o.root)
    return { o, off: Math.floor(roll() * 4) / 4 }
  })
  const floor = new T.Mesh(new T.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), still(new T.MeshLambertMaterial({ color: dot })))
  floor.receiveShadow = true
  scene.add(floor)
  const boards = (text.length > 10 ? [-9.5, 2, 13.5] : [-7, 2.5, 11]).map((x, i) => build(scene, (m) => m.bar([0, 0, 0], [0, 10.6, 0], 0.34, DARKWOOD).box(0, 8.6, 0.1, text.length > 10 ? 9.4 : 6.6, 3.2, 0.3, '#fff6e0', true).word(text, 0, 10.15, 0.5, 1.7, INK), [side * x, [0.6, 1.8, 0.2][i], [-1.6, -5.4, -2.4][i]]))
  const tick = (t: number, s: number) => {
    all.forEach(({ o, off }, i) => { o.tick(s, 0, (i + Math.floor(t * 1.4)) % 3 === 0); o.root.position.y = i % 3 ? 0 : Math.max(0, Math.sin((t / 1.2 + off) * Math.PI * 2)) * 0.35 })
    boards.forEach((b, i) => { b.rotation.z = Math.sin((t / 1.2) * Math.PI * 2 + i * 2) * 0.05 })
  }
  settle((s) => tick(0, s))
  return { scene, camera: lens(33, [side * 1, 1.5, 24], [side * 1.4, 6.7, 0]), reach: 200, who: [...all.slice(0, 7).map(({ o }) => o.root)], tick }
}

/** Something large and black, right in front of whoever looks. */
export const near = (scene: T.Object3D, draw: (m: Mark) => void) => { const g = build(scene, draw); g.traverse((o) => { if (o instanceof T.Mesh) o.castShadow = false }); return g }
const PITCH = '#120e22'
export const PANELS: Record<string, Panel> = {
  // the cover
  'scarf-0': { size: [1440, 1800], share: 0.6, make: () => both([1, 2.7, 7.4], [0.75, 7.3, -6], 58, ({ dad, kid, scene, wool, mark }) => {
    const [ring, w] = [portal(scene, [0.8, DECK + 7.2, -9], 6.6), wool(0.62)]
    const lamp = new T.PointLight('#ffd9a8', 190, 26, 1.5)
    lamp.position.set(-3.5, 9.5, 5)
    scene.add(lamp)
    dad.at(-0.9, DECK, -3, Math.PI + 0.35).face('worried', [2.4, 4, 0]).hold({ side: -1, up: 2.6, out: 0.4 })
    kid.at(2.9, DECK, -0.4, Math.PI - 0.35).face('smug', [1, 5, 9])
    const end = snug(kid, 1)
    mark([dad.root, kid.root, w.root], [dad.root, kid.root, w.root])
    return (_, s) => { dad.live(s); kid.live(s); ring.tick(s); const e = end(); w.set([...hang(dad.spot([-0.4, 3.75, -0.95]), e.way[0], 1.2, 0.6), ...e.way.slice(1)], way(0.3, 1, 0.25), e.held) }
  }) },
  'scarf-1': { size: [1920, 1080], share: 1, seconds: 6, make: () => both([5, 2.8, 11.5], [2, 10.9, -30], 53, ({ dad, kid, scene, wool }) => {
    near(scene, (m) => m.box(-0.7, 0, 4.6, 0.7, 14, 0.7, PITCH, true).bar([-0.7, 6.5, 4.6], [2.6, 7.2, 4.6], 0.14, PITCH).bar([-0.7, 5.2, 4.6], [0.7, 6.75, 4.6], 0.09, PITCH).bar([1.9, 7, 4.6], [1.9, 6.55, 4.6], 0.04, PITCH).shine(1.9, 5.75, 4.6, 0.5, 0.62, 0.5, WARM).box(1.9, 6.36, 4.6, 0.72, 0.18, 0.72, PITCH, true).box(1.9, 5.62, 4.6, 0.62, 0.13, 0.62, PITCH, true).can(9.7, 0, 4.4, 0.62, 3.1, PITCH, 0.58, 10).can(9.7, 3.1, 4.4, 0.8, 0.3, PITCH, 0.8, 10).bar([9.7, 2.7, 4.4], [13, 2.2, 4.4], 0.13, PITCH))
    const [ring, w] = [portal(scene, [12, DECK + 5, -4], 4.4, -0.5), wool(0.5)]
    dad.at(-1.2, DECK, -5).face('neutral', [-20, 20, -100])
    kid.at(2.2, DECK, -5.4, 0.25).face('curious', [-1.2, 8, -5])
    return (_, s) => { dad.live(s); kid.live(s); ring.tick(s); w.set(hang(dad.spot([0.5, 3.8, 0.75]), dad.spot([0.95, 1.3, 1.0]), 0.1, 0.1), way(1, 0, 0)) }
  }) },
  'scarf-2a': { size: [1280, 720], share: 0.6, seconds: 4, make: () => both([-2.6, 2.9, -15.5], [0.5, 5.7, -4], 37, ({ dad, kid, wool }) => {
    const w = wool(0.62)
    const end = snug(kid, 1)
    dad.at(1.9, DECK, -4, 0.25).face('neutral', [-1.8, 4.4, -6])
    kid.at(-1.9, DECK, -4.4, -0.3).face('happy', [0, 5, -20])
    return (t, s) => { dad.live(s); kid.live(s, { talk: true }); const [e, sway] = [end(), Math.sin(t * Math.PI) * 0.05]; w.set([...hang(dad.spot([-0.55, 3.75, -0.85]), e.way[0], 1.0 + sway, -0.35), ...e.way.slice(1)], way(0.3, 1, 0.2), e.held) }
  }) },
  'scarf-2b': { size: [1000, 1000], share: 0.42, make: () => both([0.5, 5.7, -9.4], [0, 4.62, -4], 27, ({ dad, kid, wool, mark }) => {
    dad.root.visible = false
    const w = wool(0.62)
    // like corn on the cob: a fist on either side, and the wool goes into the mouth between them
    const [near, far]: V[] = [[0.8, 3.9, -1.12], [-0.8, 3.84, -1.12]]
    kid.clasp({ side: 1, on: near, along: [-1, 0, 0], size: 0.58, out: 0.5 }, { side: -1, on: far, along: [-1, 0, 0], size: 0.58, out: 0.5 })
    mark([kid.root, w.root], [kid.root, w.root])
    dad.at(6, DECK, -2)
    kid.at(0, DECK, -4, 0.12).face('smug', [2, 9, -12])
    return (_, s) => { dad.live(s); kid.live(s); const [p, q, m] = [kid.spot(near), kid.spot(far), kid.spot([0, 3.98, -1.08])]; w.set([v([4.6, 6.4, -4.4]), v([2.4, 4.4, -4.7]), v([1.1, 4.2, -4.9]), p, m, q, kid.spot([-1.12, 3.3, -1.1]), kid.spot([-1.16, 2.2, -1.0])], way(0.1, 1, 0.3), [p, m, q]) }
  }) },
  'scarf-2c': { size: [900, 720], share: 0.35, make: () => both([0.4, 5.6, -13.4], [0.4, 5.1, -4], 30, ({ dad, kid, wool }) => {
    const w = wool(0.62)
    const end = snug(kid, 1)
    dad.at(2.2, DECK - 0.5, -4).face('tired', [-1.4, 4.2, -5])
    dad.root.rotation.set(-0.32, 1.0, 0, 'YXZ')
    kid.at(-1.5, DECK, -4.6, -0.95).face('curious', [2, 7, -5])
    return (_, s) => { dad.live(s); kid.live(s); const e = end(); w.set([...hang(dad.spot([0.1, 3.7, -0.95]), e.way[0], 0.7, -0.3), ...e.way.slice(1)], way(0.3, 1, 0.2), e.held) }
  }) },
  'scarf-2d': { size: [1280, 720], share: 0.65, make: () => both([5.4, 10.6, 7], [-5.4, 6.8, -26], 42, ({ dad, kid }) => {
    dad.at(2, DECK, -6, -0.08).face('happy', [-1.3, 4.5, -7])
    kid.at(-1.3, DECK, -6.4, -0.3).face('curious', [2, 7.8, -8])
    return (_, s) => { dad.live(s); kid.live(s) }
  }) },
  'scarf-3a': { size: [1100, 1280], share: 0.42, seconds: 4, make: () => both([4.4, 2.6, 7.6], [1.8, 7.3, -6], 54, ({ dad, kid, scene, wool }) => {
    const [ring, w] = [portal(scene, [1.6, DECK + 5.6, -6.5], 5), wool(0.55)]
    dad.at(0.4, DECK, -3.4, -2.2).face('happy', [4, 4.6, 0.5])
    kid.at(4.3, DECK, -0.6, 0.95).face('worried', [0.4, 8, -3])
    const end = snug(kid, -1)
    return (_, s) => { dad.live(s); kid.live(s); ring.tick(s); const e = end(); w.set([...hang(dad.spot([-0.3, 3.75, -0.95]), e.way[0], 0.9, 0.3), ...e.way.slice(1)], way(0.3, 1, 0.25), e.held) }
  }) },
  'scarf-3b': { size: [1280, 720], share: 0.55, make: () => {
    const { scene } = stage(GREEN)
    build(scene, MARKS.tuffet, [10, -3, -74])
    const ground = new T.Mesh(new T.CircleGeometry(900, 64).rotateX(-Math.PI / 2), still(new T.MeshLambertMaterial({ color: '#6fae62' })))
    ground.receiveShadow = true
    scene.add(ground)
    build(scene, (m) => m.lamp(0, 0, 14, WARM), [4.6, 0, -2]).scale.setScalar(0.62)
    const glow = halo(scene, [4.6, 9.7, -2.4], 3.4, '#ffe08a', 0.28)
    const dad = father().at(0.6, 0, 0, -2).face('happy', [4.6, 9, 1]).hold({ side: -1, up: 2.2 }, { side: 1, up: 2 })
    collar(dad)
    const w = new Wool(0.55)
    const rod = build(scene, (m) => m.bar([0, -3.2, 0], [0, 4.6, 0], 0.2, DARKWOOD).glow(0, 4.9, 0, 0.42, '#ffb040', 1.4))
    scene.add(dad.root, w.root)
    const camera = lens(46, [8.6, 13.2, 8.4], [0.8, 5.4, -4])
    const tick = (_: number, s: number) => {
      dad.live(s)
      w.set(hang(dad.spot([0.3, 3.8, 0.8]), dad.spot([0.7, 1.2, 1.15]), 0.1, 0.1), way(1, 0, 0))
      rod.position.copy(dad.hand(-1).lerp(dad.hand(1), 0.5))
      rod.quaternion.setFromUnitVectors(v([0, 1, 0]), v([3.9, 9.6, -1.4]).sub(rod.position).normalize())
      glow(camera)
    }
    settle((s) => tick(0, s))
    return { scene, camera, reach: 200, who: [dad.root, w.root, rod], tick }
  } },
  'scarf-3c': { size: [1000, 900], share: 0.35, seconds: 3, at: 0.3, make: () => both([-3.4, 5.5, 2.6], [1.9, 4.7, -3.6], 32, ({ dad, kid, scene, wool }) => {
    const [ring, w] = [portal(scene, [0, DECK + 5.6, -7.4], 5, 0.1), wool(0.55)]
    dad.root.visible = false
    kid.at(2.6, DECK, -2.2, 0.75).face('worried', [-1, 7, -8])
    const end = snug(kid, -1)
    return (t, s) => {
      kid.live(s)
      ring.tick(s)
      // twice, and then a while of nothing
      const tug = Math.sin(Math.min(2, (t % 3) / 0.32) * Math.PI) ** 2 * 0.22
      const e = end()
      w.set([v([-0.6, 6.4 + tug, -7.9]), v([0.1, 5.4 + tug * 1.6, -6.4]), v([1, 4.3 + tug * 1.8, -4.8]), ...e.way], way(0.5, 0.9, 0.3), e.held)
    }
  }) },
  'scarf-3d': { size: [1000, 1100], share: 0.4, make: () => both([0.8, 6.1, 7], [0, 8.2, -6], 37, ({ dad, kid, scene, mark }) => {
    mark([dad.root], [dad.root])
    const ring = portal(scene, [0, DECK + 5.4, -6.5], 5)
    kid.root.visible = false
    dad.at(0, DECK + 1.1, -6.6).face('happy', [2.4, 3.6, 2]).hold({ side: -1, up: 2.5, out: 0.35 })
    dad.root.rotation.set(-0.42, Math.PI + 0.1, 0.1, 'YXZ')
    return (_, s) => { dad.live(s, { talk: true }); ring.tick(s) }
  }) },
  'scarf-4a': { size: [1920, 1080], share: 1, seconds: 6, make: () => {
    const p = path(true)
    const camera = lens(46, [-3, 21, 49], [-3, 7, -34])
    const walker = actor('snail', '#c98a6a', '#d8743f', 'adult', 1).at(3.4, p.high(3.4, 6), 6, 0.1)
    p.scene.add(walker.root)
    // smoke, in flat puffs
    const puffs = Array.from({ length: 5 }, () => { const o = new T.Mesh(new T.CircleGeometry(1, 20), flat('#8f95d8')); p.scene.add(o); return o })
    const tick = (t: number, s: number) => {
      walker.live(s, { speed: 0.6 })
      puffs.forEach((o, i) => { const k = (t / 6 + i / 5) % 1; o.position.set(p.inn[0] + 5 + Math.sin(k * 5) * 1.6 + k * 5, p.inn[1] + 25 + k * 15, p.inn[2] - 5); o.scale.setScalar(1.6 * Math.sin(Math.min(1, k * 1.15) * Math.PI) + 0.01); o.quaternion.copy(camera.quaternion) })
      p.glow(camera)
    }
    settle((s) => tick(0, s))
    return { scene: p.scene, camera, reach: 500, tick }
  } },
  'scarf-4b': { size: [1200, 900], share: 0.45, seconds: 4, make: () => {
    const { scene } = stage({ sky: ['#7a3f4e', '#8f4a4e'], sun: '#ffd59a', way: [-0.5, 1, 0.55], over: '#ffd8a8', under: '#6a3a4a', much: 0.6, power: 1.05, shade: 14 })
    build(scene, (m) => { m.each(5, (i) => m.box(0, -0.5, -4 + i * 2.1, 30, 0.5, 2.06, i % 2 ? '#a8683f' : '#b87546', true)); m.box(0, 0, -30, 80, 60, 1, '#7a4252', true).box(-7.6, 5, -29, 8, 9, 1, INK, true).shine(-7.6, 5.6, -28.6, 7, 8, 0.4, '#30356e') })
    const c = new Lump(new T.Color('#d9a878'))
    const rim = (r: number, y: number) => new T.Vector2(r, y)
    c.add(new T.LatheGeometry([rim(0.01, 0.12), rim(0.8, 0), rim(1.35, 0.3), rim(1.9, 0.95), rim(2.02, 1.3), rim(1.86, 1.3), rim(1.76, 1.08)], 40), new T.Color('#f3efe4'))
    c.add(new T.CylinderGeometry(1.8, 1.7, 0.1, 40).translate(0, 1.06, 0), new T.Color('#f0a03c'))
    for (const [x, z, r, color] of [[-0.6, 0.3, 0.3, '#e8702f'], [0.5, -0.4, 0.26, '#e8702f'], [0.2, 0.8, 0.22, '#7fae4a'], [-0.3, -0.8, 0.2, '#7fae4a'], [0.95, 0.35, 0.24, '#e8702f']] as const) c.add(new T.CylinderGeometry(r, r, 0.1, 14).translate(x, 1.12, z), new T.Color(color))
    // whoever set it down is outside of the picture
    for (const k of [-1, 1] as const) c.put({ x: k * 2.35, y: 1.25, z: -0.1, turn: [-1.0, k * 0.2, k * -0.75] }, () => c.arm([[k * 1.7, 5.2, -0.6], [k * 1.0, 3.2, 0], [k * 0.35, 1.6, 0.1], [0, 0.5, 0]], 0.42, new T.Color('#4f6fae'), { side: k, size: 1.35, fingers: 4, cuff: new T.Color('#f3e6cc') }))
    const g = new T.Group()
    c.into(g, FLESH)
    g.traverse((o) => { o.castShadow = o.receiveShadow = true })
    scene.add(g)
    const steam = Array.from({ length: 3 }, () => { const o = new Wool(0.24, [false, false]); const m = o.root.children[0] as T.Mesh; m.material = flat('#ffe9cf', 0.62); m.castShadow = m.receiveShadow = o.root.children[1].visible = false; scene.add(o.root); return o })
    return { scene, camera: lens(33, [1.6, 10.6, 5.6], [0, 1.1, -0.1]), reach: 60, who: [g], tick(t) { steam.forEach((o, i) => o.set(Array.from({ length: 8 }, (_, k) => v([(i - 1) * 0.85 + Math.sin(k * 1.1 - t * Math.PI + i * 2) * 0.075 * k, 1.3 + k * 0.36, -0.2])), way(1, 0, 0))) } }
  } },
  'scarf-4c': { size: [1000, 900], share: 0.4, make: () => {
    const { scene } = stage({ ...NIGHT, shade: 40 })
    const ground = new T.Mesh(new T.CircleGeometry(600, 48).rotateX(-Math.PI / 2), still(new T.MeshLambertMaterial({ color: '#8fa0dc' })))
    ground.receiveShadow = true
    scene.add(ground)
    build(scene, (m) => {
      m.box(-13, 0, 0, 18, 13, 14, '#8a5f86').box(13, 0, 0, 18, 13, 14, '#8a5f86').box(0, 10, 0, 8, 3, 14, '#8a5f86', true).cut([[-25, 13], [25, 13], [18, 25], [-18, 25]], 0, 17, '#4b2f62')
      m.box(-4.3, 0, 7.2, 0.8, 10, 0.8, INK, true).box(4.3, 0, 7.2, 0.8, 10, 0.8, INK, true).box(0, 9.7, 7.2, 9.4, 0.8, 0.8, INK, true).shine(0, 0.1, 1, 8, 10, 0.4, '#ffdc92')
      for (const x of [-12.5, 12.5]) m.box(x, 3.6, 7.2, 6.4, 5.4, 0.6, INK, true).shine(x, 4, 7.5, 5.4, 4.5, 0.4, '#ffc25e')
      m.bar([7.4, 11, 7], [7.4, 11, 11.4], 0.35, INK).box(7.4, 7.6, 10.6, 4.4, 3.2, 0.4, '#e8b04a', true).can(7.4, 8.9, 10.9, 0.9, 0.7, '#6d3f4a', 1.2, 12)
    })
    const cut = (points: [number, number][], color: string) => { const o = new T.Mesh(new T.ShapeGeometry(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))), flat(color)); scene.add(o); return o }
    // the light falls out of the door, and with it whoever stands in there
    const lay = (points: [number, number][], y: number, color: string) => { const o = cut(points, color); o.rotation.x = Math.PI / 2; o.position.y = y }
    lay([[-4, 7.6], [4, 7.6], [9.5, 40], [-9.5, 40]], 0.06, '#ffd27a')
    lay([[-1.1, 7.6], [1.1, 7.6], [2.4, 18], [2.1, 21], [3.9, 25], [3.4, 29.5], [0, 31.5], [-3.4, 29.5], [-3.9, 25], [-2.1, 21], [-2.4, 18]], 0.12, '#5a4386')
    cut([[-1.5, 0], [1.5, 0], [1.9, 3.6], [1.1, 4.6], [1.6, 5.8], [1.3, 7], [0, 7.6], [-1.3, 7], [-1.6, 5.8], [-1.1, 4.6], [-1.9, 3.6]], '#5a3a4e').position.set(0, 0.1, 5)
    return { scene, camera: lens(42, [-8, 4.4, 42], [0.5, 7, 8]), reach: 260, tick() {} }
  } },
  'scarf-5a': { size: [1000, 860], share: 0.36, make: () => both([0, 6.6, -17], [0, 6.1, -4], 27, ({ dad, kid, wool }) => {
    const w = wool(0.72, [true, true])
    kid.root.visible = false
    dad.at(0, DECK, -4).face('neutral', [0, 5, -20]).clasp({ side: -1, on: [-1.5, 3.0, -0.95], along: [1, 0.35, 0], out: 0.2 }, { side: 1, on: [1.5, 3.0, -0.95], along: [1, -0.35, 0], out: 0.2 })
    return (_, s) => { dad.live(s, { talk: true }); const [a, b] = [dad.spot([-1.5, 3.0, -0.95]), dad.spot([1.5, 3.0, -0.95])]; w.set([a.clone().add(v([-0.62, -1.9, 0])), a.clone().add(v([-0.42, -0.7, 0])), a, a.clone().lerp(b, 0.5).add(v([0, -0.95, -0.25])), b, b.clone().add(v([0.42, -0.7, 0])), b.clone().add(v([0.62, -1.9, 0]))], (u) => (u < 0.22 || u > 0.78 ? v([1, 0.3, 0]) : v([0, 1, 0.15])), [a, b]) }
  }) },
  'scarf-5b': { size: [900, 1400], share: 0.32, make: () => both([0, 5.4, -17], [0, 4.1, -4], 43, ({ dad, kid, wool, mark }) => {
    const w = wool(0.62, [true, true])
    mark([dad.root, w.root], [w.root])
    kid.root.visible = false
    dad.at(0, DECK, -4).face('worried', [0, 4, -8]).clasp({ side: -1, on: [-0.36, 3.0, -1.35], along: [0.3, 1, 0], palm: [0.6, 0, 1] }, { side: 1, on: [0.36, 3.0, -1.35], along: [-0.3, 1, 0], palm: [-0.6, 0, 1] })
    return (_, s) => { dad.live(s, { talk: true }); const at = (x: number, y: number, z = -1.35) => dad.spot([x, y, z]); w.set([at(-0.95, 2.6), at(-0.62, 3.38), at(-0.36, 3.0), at(-0.34, 1.6), at(0, 0.55), at(0.34, 1.6), at(0.36, 3.0), at(0.62, 3.38), at(0.95, 2.6)], way(1, 0.3, 0.5), [at(-0.36, 3.0), at(0.36, 3.0)]) }
  }) },
  'scarf-5c': { size: [900, 780], share: 0.32, make: () => both([0.9, 6.6, -15], [0.35, 5.2, -4], 32, ({ dad, kid, wool }) => {
    const w = wool(0.62, [true, true])
    kid.at(-2.3, DECK, -4.6, -0.85).face('worried', [2, 7.4, -5.4])
    dad.at(1.8, DECK, -3.6, 0.5).face('tired', [-2.4, 4, -6]).clasp({ side: -1, on: [-0.85, 2.5, -1.0], along: [1, 0.3, 0] }, { side: 1, on: [0.85, 2.5, -1.0], along: [1, -0.3, 0] })
    return (_, s) => { kid.live(s, { talk: true }); dad.live(s); const [a, b] = [dad.spot([-0.85, 2.5, -1.0]), dad.spot([0.85, 2.5, -1.0])]; w.set([a.clone().add(v([-0.3, -1.9, -0.05])), a.clone().add(v([-0.24, -0.7, -0.05])), a, a.clone().lerp(b, 0.5).add(v([0, -0.8, -0.3])), b, b.clone().add(v([0.24, -0.7, -0.05])), b.clone().add(v([0.3, -1.9, -0.05]))], (u) => (u < 0.24 || u > 0.76 ? v([1, 0.25, 0]) : v([0, 1, 0.15])), [a, b]) }
  }) },
  'scarf-6a': { size: [1400, 900], share: 0.6, seconds: 2.4, make: () => crowd(11, 1, 'SHUT THEM', '#e8604a', '#a83a3a') },
  'scarf-6b': { size: [1400, 900], share: 0.6, seconds: 2.4, make: () => crowd(23, -1, 'LEAVE THEM OPEN', '#4b8fe0', '#2c5a9e') },
  'scarf-6c': { size: [960, 900], share: 0.32, make: () => both([1.2, 8.2, 14], [1.1, 11, -6], 43, ({ dad, kid, scene }) => {
    dad.root.visible = kid.root.visible = false
    const ring = portal(scene, [6.6, DECK + 5.4, -9], 5)
    build(scene, (m) => { m.box(-0.2, 0, -0.4, 0.8, 11, 0.6, DARKWOOD, true).box(0, 3.1, 0, 6.6, 6.6, 0.3, '#fff3d6', true).box(-2.7, 9.1, 0.2, 0.28, 0.28, 0.3, INK, true).box(2.7, 9.1, 0.2, 0.28, 0.28, 0.3, INK, true); for (const [text, y, high] of [['PEACE', 8.6, 1.75], ['NO MORE', 6.9, 1.02], ['OPEN PORTALS', 5.85, 1.02], ['FROM MIDNIGHT ON', 4.8, 0.86], ['please take your things', 3.85, 0.6]] as const) m.word(text, 0, y, 0.34, high, high > 1.5 ? '#c0332a' : INK) }, [-0.8, DECK, -4], 0.1)
    const lamp = new T.PointLight('#ffe0b0', 420, 30, 1.6)
    lamp.position.set(-2, 11, 5)
    scene.add(lamp)
    return (_, s) => ring.tick(s)
  }) },
  'scarf-6d': { size: [1600, 900], share: 0.75, seconds: 5, make: () => both([-7, 19, 15], [0.4, 4.6, -6], 42, ({ dad, kid, scene }) => {
    dad.root.visible = false
    const ring = portal(scene, [2.4, DECK + 6, -8], 5.4)
    build(scene, (m) => { m.box(0, 0, -0.4, 0.6, 8, 0.5, DARKWOOD, true).box(0, 3.4, 0, 4, 4.2, 0.25, '#fff3d6', true).word('PEACE', 0, 6.7, 0.3, 1.1, '#c0332a'); for (const y of [5.6, 5, 4.4]) m.box(0, y, 0.2, 2.8, 0.16, 0.1, INK, true) }, [-5.4, DECK, -6], 0.25)
    kid.at(0.2, DECK, -2.4, -0.25).face('worried', [2.4, 8, -8])
    return (_, s) => { kid.live(s); ring.tick(s) }
  }, { ...DUSK, sky: ['#1c1746', '#271e58', '#38276a', '#55317a', '#7d3f80', '#a8527a', '#cf6e68', '#e88a58'], power: 0.55, much: 0.55 }) },
}
