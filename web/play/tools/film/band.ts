/**
 * The bridge between the worlds: a band of all the colors there are, on which people walked from one world to the next. docs/story.md says what
 * it is. It goes through the open sky, and on a world it only ever touches its landing (landing.ts). On the ground there are ordinary paths.
 */
import * as T from 'three'
import { still } from '@/scene/earth/land'
import type { V } from './studio'

const v = (p: V) => new T.Vector3(...p)

const INK = '#2b2438'
/** From the one edge to the other. Blue is the one that was broken out of it. */
export const COLORS = ['#f0503f', '#ff9838', '#ffdc4e', '#62c85c', '#3f97ff', '#8f5fe0'] as const
/** What all of them are together, and what it glows in as long as none is missing. */
export const GOLD = '#ffd040'
/** What was left: pale, and dark where the blue had been. */
export const PALE = ['#d8a8a4', '#dcc0a0', '#e0d8b4', '#b0ccb4', '#2b2f66', '#b8aed0'] as const
/** `bridge`: all of it. `pale`: after the blue was taken. Anything else is the color of an ordinary path. */
export type Strip = 'bridge' | 'pale' | (string & {})

/** How far along it, and to which side (−1 left, 1 right): where that is. */
type Spot = (t: number, side: number, lift: number) => V
function lay(scene: T.Object3D, spot: Spot, [l, r]: [number, number], lift: number, color: string, steps: number, glow = 0) {
  const edge = Array.from({ length: steps + 1 }, (_, i): [V, V] => [spot(i / steps, l, lift), spot(i / steps, r, lift)])
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(edge.slice(1).flatMap((b, i) => { const a = edge[i]; return [a[0], a[1], b[1], a[0], b[1], b[0]].flat() }), 3))
  g.computeVertexNormals()
  const o = new T.Mesh(g, still(new T.MeshLambertMaterial({ color, side: T.DoubleSide, emissive: color, emissiveIntensity: glow })))
  o.receiveShadow = true
  scene.add(o)
  return o
}
/**
 * What the six give off together, as long as none is missing: light, and no part of the bridge. It begins at its edge, goes outwards and up and down
 * around it, and fades to nothing, so there is no line where it ends.
 */
function aura(scene: T.Object3D, spot: Spot, up: number, steps: number) {
  const [n, c] = [6, new T.Color(GOLD)]
  const [points, colors, faces]: number[][] = [[], [], []]
  for (const side of [-1, 1]) for (const [tilt, much] of [[0, 0.62], [0.75, 0.42], [-0.75, 0.42], [1.5, 0.3]] as const) {
    const first = points.length / 3
    for (let i = 0; i <= steps; i++) {
      const [edge, middle, above] = [v(spot(i / steps, side * 1.16, up)), v(spot(i / steps, 0, up)), v(spot(i / steps, 0, up + 1))]
      const out = edge.clone().sub(middle)
      const r = Math.min(out.length(), 7) * 0.95
      const dir = out.normalize().multiplyScalar(Math.cos(tilt)).addScaledVector(above.sub(middle).normalize(), Math.sin(tilt))
      for (let k = 0; k <= n; k++) { const q = k / n; points.push(...edge.clone().addScaledVector(dir, q * r).toArray()); colors.push(c.r, c.g, c.b, much * (1 - q) ** 2) }
    }
    for (let i = 0; i < steps; i++) for (let k = 0; k < n; k++) { const p = first + i * (n + 1) + k; faces.push(p, p + 1, p + n + 1, p + 1, p + n + 2, p + n + 1) }
  }
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3)).setAttribute('color', new T.Float32BufferAttribute(colors, 4)).setIndex(faces)
  const o = new T.Mesh(g, still(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, depthWrite: false })))
  o.renderOrder = 4
  scene.add(o)
}
/** wide: from its middle to its edge. */
export function band(scene: T.Object3D, spot: Spot, strip: Strip, { steps = 300, up = 0.24, over = 0.14, /** It is seen from below as well. */ both = false, /** How far each of its colors goes: 1 is all the way. */ till = null as number[] | null } = {}) {
  if (till) { COLORS.forEach((color, i) => { const own: Spot = (t, side, l) => spot(t * till[i], side, l); const [a, b] = [-1 + i / 3, -1 + (i + 1) / 3]; lay(scene, own, [a - 0.05, b + 0.05], up, INK, steps); for (const l of [up + over, up - over]) lay(scene, own, [a, b], l, color, steps, 0.42) }); aura(scene, (t, s, l) => spot(t * Math.min(...till), s, l), up, steps); return }
  const under = lay(scene, spot, [-1.14, 1.14], up, INK, steps)
  if (strip === 'bridge' || strip === 'pale') under.userData.bridge = true
  // it glows by itself, and all six together glow gold: that is the balance that holds it up. What is left after the war doesn't
  if (strip === 'bridge') aura(scene, spot, up, steps)
  const colors = strip === 'bridge' ? COLORS : strip === 'pale' ? PALE : [strip]
  for (const lift of both ? [up + over, up - over] : [up + over]) colors.forEach((color, i) => lay(scene, spot, [-1 + (2 * i) / colors.length, -1 + (2 * (i + 1)) / colors.length], lift, color, steps, strip === 'bridge' ? 0.5 : strip === 'pale' && i !== 4 ? 0.05 : 0))
}
/** Along a way over the ground. */
export const ground = (way: [number, number][], high: (x: number, z: number) => number, wide: number): Spot => {
  const line = new T.CatmullRomCurve3(way.map(([x, z]) => new T.Vector3(x, 0, z)))
  return (t, side, lift) => { const [a, d] = [line.getPoint(t), line.getTangent(t)]; const [x, z] = [a.x - d.z * side * wide, a.z + d.x * side * wide]; return [x, high(x, z) + lift, z] }
}
/** Through the open sky. lean: how far it is turned towards whoever looks, along the way. */
export const through = (line: T.Curve<T.Vector3>, wide: number | ((t: number) => number), lean: (t: number) => number = () => 0): Spot => {
  const [out, up] = [new T.Vector3(), new T.Vector3()]
  return (t, side, lift) => {
    const [a, d] = [line.getPointAt(t), line.getTangentAt(t)]
    out.set(-d.z, 0, d.x).normalize().applyAxisAngle(d, lean(t))
    up.crossVectors(out, d).normalize()
    if (up.y < 0) up.negate()
    return a.addScaledVector(out, side * (typeof wide === 'number' ? wide : wide(t))).addScaledVector(up, lift).toArray() as V
  }
}
/** The bridge after its blue band has gone: pale, but one still sees which color was which. */
const WORN = COLORS.map((c, i) => (i === 4 ? '#3f97ff' : `#${new T.Color(c).lerp(new T.Color(PALE[i]), 0.42).getHexString()}`))
/** How a break runs from the one edge to the other: at which of the seven lines between its colors it is how far off. Two pieces that share one fit together. */
export type Crack = readonly number[]
/**
 * A piece of it as it was cast: as thick as a wall, each color of its own length at the ends, and open where the blue was, but for the ribs that nobody had got around to yet.
 * It hangs in its own middle, so that whoever wants it to fall can turn it there.
 */
export function piece(scene: T.Object3D, spot: Spot, [a, b]: [number, number], [from, to]: [Crack, Crack], { thick = 1.4, steps = 40, ribs = 60, rib = 0.16 } = {}) {
  const middle = new T.Vector3(...spot((a + b) / 2, 0, 0))
  const g = new T.Group()
  g.position.copy(middle)
  scene.add(g)
  const put = (corners: V[], color: string) => {
    const o = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(corners.flatMap(([x, y, z]) => [x - middle.x, y - middle.y, z - middle.z]), 3)), still(new T.MeshLambertMaterial({ color, side: T.DoubleSide, emissive: color, emissiveIntensity: 0.06 })))
    o.geometry.computeVertexNormals()
    o.castShadow = o.receiveShadow = true
    g.add(o)
  }
  const quad = (p: V, q: V, r: V, s: V) => [p, q, r, p, r, s]
  WORN.forEach((color, i) => {
    const sides = [-1 + i / 3, -1 + (i + 1) / 3] as const
    const at = (n: number, side: 0 | 1, lift: number) => { const [lo, hi] = [a + from[i + side], b + to[i + side]]; return spot(lo + (hi - lo) * n, sides[side], lift) }
    const there = (n: number) => i !== 4 || (((a + (b - a) * n) * ribs) % 1 + 1) % 1 < rib
    const many = i === 4 ? steps * 6 : steps
    const [top, dark]: V[][] = [[], []]
    const dim = `#${new T.Color(color).multiplyScalar(0.62).getHexString()}`
    for (let k = 0; k < many; k++) {
      const [n, m] = [k / many, (k + 1) / many]
      if (!there((n + m) / 2)) continue
      top.push(...quad(at(n, 0, thick / 2), at(n, 1, thick / 2), at(m, 1, thick / 2), at(m, 0, thick / 2)))
      dark.push(...quad(at(n, 0, -thick / 2), at(n, 1, -thick / 2), at(m, 1, -thick / 2), at(m, 0, -thick / 2)))
      // its sides: outside, and in the gap
      for (const side of [0, 1] as const) if ((i === 0 && !side) || (i === 5) || (i === 3 && side) || i === 4) dark.push(...quad(at(n, side, thick / 2), at(m, side, thick / 2), at(m, side, -thick / 2), at(n, side, -thick / 2)))
      for (const [q, next] of [[n, n - 1 / many], [m, m + 1 / many]] as const) if (next < 0 || next > 1 || !there((q + next) / 2)) dark.push(...quad(at(q, 0, thick / 2), at(q, 1, thick / 2), at(q, 1, -thick / 2), at(q, 0, -thick / 2)))
    }
    if (top.length) { put(top, color); put(dark, dim) }
  })
  return g
}
