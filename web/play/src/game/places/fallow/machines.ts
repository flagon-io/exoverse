/**
 * The row: 399 machines of war of the same family as Number One (worlds/tellers.ts), each with its legs out in front and a picnic on its lap.
 * Five of them are drawn, each in three ways for how far off it is, and every one in the row is a copy of one of those. Their front is at +z.
 */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import { KINDS, kindOf, lampAt, LEFT, machineNear, machineX, MANY, outward, ROW } from '@/rules/places/fallow'
import { still } from '@/scene/earth/land'
import { type Corner, facesOf, Solid } from '@/engine/paint/solid'
import { bar as rod } from '@/scene/space/surface'
import { ink, paint } from '@/scene/kit/kit'

const { sin, cos, floor } = Math
type Build = { body: string; deep: string; joint: string; hat: 'lid' | 'dish' | 'cone' | 'turret' | 'bucket'; eyes: [x: number, y: number, r: number][]; belly: [low: number, wide: number, top: number]; cloth: [string, string]; barrel: -1 | 0 | 1; grows: 'leeks' | 'moss' | 'daisies' | 'nest' | 'bush' }
const [IRON, DARK, INK, LEAF, WHITE, GOLD] = ['#8a8494', '#5a3f44', '#2b2438', '#6f9f4a', '#fbf7ee', '#f2b632']
const BUILDS: Build[] = [
  { body: '#b8683f', deep: '#94512f', joint: '#5f8f86', hat: 'dish', eyes: [[-1.35, 2.1, 1.0], [1.35, 2.1, 1.0]], belly: [5.0, 5.7, 5.0], cloth: ['#d9503f', '#fff3dc'], barrel: 1, grows: 'nest' },
  { body: '#5f8f86', deep: '#477068', joint: '#b8683f', hat: 'turret', eyes: [[0, 2.1, 1.5]], belly: [5.4, 5.4, 4.4], cloth: ['#e8b23a', '#fff3dc'], barrel: 0, grows: 'moss' },
  { body: '#c2954a', deep: '#9c7434', joint: '#6b6f8c', hat: 'cone', eyes: [[-1.5, 2.2, 0.8], [0, 2.7, 0.8], [1.5, 2.2, 0.8]], belly: [4.6, 5.9, 5.3], cloth: ['#4a6fb5', '#fff3dc'], barrel: -1, grows: 'daisies' },
  { body: '#8c7a94', deep: '#6b5a74', joint: '#c2954a', hat: 'lid', eyes: [[-1.4, 2.2, 1.25], [1.6, 2.0, 0.7]], belly: [5.2, 5.6, 5.6], cloth: ['#5a9a5f', '#fff3dc'], barrel: 0, grows: 'leeks' },
  { body: '#7f8a4c', deep: '#616b36', joint: '#8a8494', hat: 'bucket', eyes: [[-1.2, 2.2, 0.95], [1.2, 2.2, 0.95]], belly: [4.8, 5.3, 4.9], cloth: ['#b0578f', '#fff3dc'], barrel: 1, grows: 'bush' },
]
/** How high the middle of the hat is, where the pole with the lamp stands: next to the head, on its left. */
const LAMP: Corner = [-6.6, 19.4, 0.4]
/** How much detail: near, across a field, or a dot on the horizon. */
type Detail = 0 | 1 | 2

function machine(q: Solid, b: Build, far: Detail) {
  const n = [20, 11, 6][far]
  const paints = new Map<string, T.Color>()
  const c = (s: string) => { let o = paints.get(s); if (!o) paints.set(s, (o = paint(s))); return o }
  const can = (x: number, y: number, z: number, r: number, h: number, color: string, top = r, sides = n) => q.add(new T.CylinderGeometry(top, r, h, sides, 1, far === 2).translate(x, y + h / 2, z), c(color), 40)
  const orb = (x: number, y: number, z: number, r: number, color: string, flat = 1, long = 1) => q.add(new T.SphereGeometry(r, far ? Math.max(5, Math.round(n * 0.7)) : n, far ? Math.max(3, Math.round(n * 0.42)) : 11).scale(1, flat, long).translate(x, y, z), c(color), 60)
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, color: string) => q.add(new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c(color), 30)
  const limb = (a: Corner, e: Corner, thick: number, color: string) => {
    if (far === 2) { const d = new T.Vector3(e[0] - a[0], e[1] - a[1], e[2] - a[2]); q.add(new T.CylinderGeometry(thick / 2, thick / 2, d.length(), 5, 1, true).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())).translate((a[0] + e[0]) / 2, (a[1] + e[1]) / 2, (a[2] + e[2]) / 2), c(color), 80); return }
    const d = new T.Vector3(e[0] - a[0], e[1] - a[1], e[2] - a[2])
    q.add(new T.CylinderGeometry(thick / 2, thick / 2, d.length(), far ? 7 : 12).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())).translate((a[0] + e[0]) / 2, (a[1] + e[1]) / 2, (a[2] + e[2]) / 2), c(color), 80)
  }
  const hip = 2.9
  for (const k of [-1, 1]) {
    // the legs lie in front of it, and one sees the soles
    if (far < 2) orb(k * 2.8, hip, 0, 1.9, IRON)
    limb([k * 2.9, hip, 0.6], [k * 3.3, 3.5, 11], 2.9, b.body)
    limb([k * 3.3, 3.5, 11], [k * 3.5, 2.2, 17], 2.5, b.deep)
    if (far < 2) orb(k * 3.3, 3.5, 11, 1.62, b.joint)
    box(k * 3.5, 0, 17.6, 3.6, 4.1, 1.7, DARK)
    if (far < 2) box(k * 3.5, 0.45, 18.6, 2.8, 3.2, 0.3, IRON)
    // the arms, and the hands next to whatever is on its lap
    if (far < 2) orb(k * 6.5, 10.4, 0, 2.0, b.joint, 0.9)
    limb([k * 6.5, 10.4, 0], [k * 7.9, 6.9, 2.6], 2.1, b.body)
    limb([k * 7.9, 6.9, 2.6], [k * 5.3, 5.5, 7.2], 1.7, b.deep)
    if (far < 2) { orb(k * 7.9, 6.9, 2.6, 1.3, b.joint); orb(k * 5.2, 5.4, 7.6, 1.2, IRON, 0.72) }
    if (!far) for (let i = 0; i < 4; i++) limb([k * (4.9 + i * 0.5) + 0, 5.5, 8.2], [k * (4.8 + i * 0.5), 4.7, 9.6], 0.46, IRON)
  }
  // the belly
  const [low, wide, top] = b.belly
  can(0, 1.7, 0, 4.1, 2.2, DARK, low)
  can(0, 3.9, 0, low, 4.2, b.body, wide); can(0, 8.1, 0, wide, 4.4, b.body, top)
  if (far < 2) { for (const [y, r] of [[3.8, low + 0.25], [7.8, wide + 0.25], [12.1, top + 0.25]]) can(0, y, 0, r, 0.6, b.deep, r); can(0, 12.6, 0, 1.7, 1.4, IRON, 1.5) }
  if (far < 2) { box(0, 8.9, wide - 0.5, 4.6, 2.6, 0.9, b.joint); box(0, 9.2, wide - 0.02, 4.0, 2.0, 0.12, '#f4e6c8') }
  // the head: it has been looking down ever since
  const y = 13.6
  can(0, y, 0.3, 3.3, 3.8, b.body, 3.6)
  if (far < 2) can(0, y - 0.05, 0.3, 3.6, 0.45, b.deep, 3.6)
  for (const [x, up, r] of b.eyes) { const z = 0.3 + Math.sqrt(Math.max(1, 3.5 * 3.5 - x * x)); if (far < 2) orb(x, y + up, z, r + 0.24, INK, 1, 0.5); orb(x, y + up, z + 0.36, r, '#ffdf94', 1, 0.5); if (far < 2) orb(x, y + up - r * 0.34, z + 0.34 + r * 0.42, r * 0.34, INK) }
  const h = y + 3.8
  if (b.hat === 'lid') { can(0, h, 0.3, 4.6, 0.5, b.deep, 4.6); orb(0, h + 0.4, 0.3, 4.1, b.body, 0.36); orb(0, h + 2.3, 0.3, 0.74, DARK, 0.8) }
  else if (b.hat === 'dish') { can(0, h, 0.3, 0.6, 0.9, IRON); can(0, h + 0.8, 0.3, 0.8, 1.3, b.deep, 4.3); if (far < 2) can(0, h + 1.5, 0.3, 0.14, 1.9, IRON) }
  else if (b.hat === 'cone') can(0, h, 0.3, 4.1, 3.3, b.deep, 0.5)
  else if (b.hat === 'turret') { can(0, h, 0.3, 3.9, 0.5, b.deep, 3.9); can(0, h + 0.5, 0.3, 2.7, 1.9, b.body, 2.4); can(0.8, h + 2.4, 0.3, 0.9, 0.4, IRON) }
  else { can(0, h - 0.4, 0.3, 4.0, 0.5, b.deep, 4.0); can(0, h + 0.1, 0.3, 3.5, 2.6, b.joint, 2.9) }
  // what used to be a gun. Somebody lives in the end of it
  if (b.barrel) {
    const k = b.barrel
    const end: Corner = [k * 10.4, 17.2, 4.4]
    limb([k * 5.4, 11.6, -1.4], end, 1.5, IRON)
    if (far < 2) { limb([k * 9.7, 16.4, 3.6], end, 1.95, DARK); orb(end[0], end[1] + 0.3, end[2] + 0.2, 1.1, '#a5814f', 0.5); if (!far) { orb(end[0] + 0.1, end[1] + 1.0, end[2] + 0.3, 0.5, '#4a6fb5', 0.9, 1.3); orb(end[0] + 0.1, end[1] + 1.5, end[2] + 0.8, 0.34, '#4a6fb5'); limb([end[0] + 0.1, end[1] + 1.5, end[2] + 1.0], [end[0] + 0.1, end[1] + 1.46, end[2] + 1.5], 0.14, GOLD) } }
  }
  // what has come up on it since
  const side = b.barrel === 1 ? -1 : 1
  if (far < 2) {
    orb(side * 6.4, 12.0, -0.2, 2.1, '#6a4a3c', 0.3, 0.8)
    const roll = dice(b.body.length * 31 + b.belly[1] * 100)
    for (let i = 0; i < (far ? 4 : 9); i++) {
      const [x, z] = [side * 6.4 + (roll() - 0.5) * 3.2, -0.2 + (roll() - 0.5) * 2.2]
      if (b.grows === 'leeks') { if (i < 4) { can(side * 6.4 - 1.4 + i * 0.95, 12.3, -0.2, 0.24, 1.0, WHITE, 0.22, 7); for (const e of [-1, 0, 1]) limb([side * 6.4 - 1.4 + i * 0.95, 13.2, -0.2], [side * 6.4 - 1.4 + i * 0.95 + e * 0.6, 14.8 - Math.abs(e) * 0.4, -0.1 + e * 0.2], 0.24, LEAF) } }
      else if (b.grows === 'moss') orb(x, 12.3, z, 0.7 + roll() * 0.5, i % 3 ? LEAF : '#86b257', 0.6)
      else if (b.grows === 'bush') orb(x, 12.7 + roll() * 1.1, z, 0.9 + roll() * 0.4, i % 2 ? LEAF : '#5a8a3f')
      else { const up = 13.2 + roll() * 0.9; limb([x, 12.2, z], [x, up, z], 0.12, LEAF); orb(x, up, z, 0.42, i % 4 ? WHITE : '#f0b0c0', 0.4); if (!far) orb(x, up + 0.12, z, 0.17, GOLD) }
    }
    // rust, moss on the knees, and a patch where somebody has been kind to it
    if (!far) { orb(-3.3, 4.7, 12.2, 1.0, LEAF, 0.35); orb(3.6, 3.6, 15.4, 0.9, '#86b257', 0.4); box(side * 3.4, 6.2, wide * 0.78, 1.5, 1.3, 0.9, b.joint) }
  }
  // the picnic: a cloth over both knees, and what is on it
  const [one, two] = b.cloth
  box(0, 4.86, 8.7, 9.6, 0.16, 5.2, one)
  if (far < 2) {
    for (let i = 0; i < 4; i++) box(-3.6 + i * 2.4, 5.0, 8.7, 1.0, 0.05, 5.2, two)
    box(0, 3.4, 11.35, 9.6, 1.6, 0.12, one)
    if (!far) { for (let i = 0; i < 4; i++) box(-3.6 + i * 2.4, 3.4, 11.42, 1.0, 1.6, 0.1, two); box(1.3, 5.04, 7.6, 1.7, 0.9, 1.1, '#b98a4c'); for (const e of [-1, 1]) limb([1.3 + e * 0.8, 5.9, 7.6], [1.3 + e * 0.3, 6.6, 7.6], 0.12, '#8a5a3c'); limb([1.0, 6.6, 7.6], [1.6, 6.6, 7.6], 0.12, '#8a5a3c'); can(-0.2, 5.04, 7.3, 0.34, 1.0, '#5a9a8f', 0.22, 9); can(-1.2, 5.04, 7.6, 0.5, 0.14, WHITE, 0.6, 12); orb(-1.2, 5.3, 7.6, 0.34, '#e0a04a', 0.6) }
  }
  // the pole for the lamp
  limb([LAMP[0], 11.2, 0], [LAMP[0], LAMP[1] - 0.4, LAMP[2]], 0.2, DARK)
}
/** Somebody on a lap, from far off: a coat, a head, and maybe ears. */
function figure(q: Solid, x: number, seed: number, near: boolean) {
  const roll = dice(seed)
  const [skin, coat] = [['#8fc27a', '#d98f6a', '#8fb3d9', '#c9a0c9', '#e8c86a', '#7a6aa8'], ['#d9503f', '#e8b23a', '#2f8f8c', '#4a6fb5', '#8a5a3c', '#b0578f']].map((l) => paint(l[Math.floor(roll() * l.length)]))
  const [high, wide] = [1.5 + roll() * 1.5, 0.75 + roll() * 0.5]
  const n = near ? 9 : 4
  q.add(new T.CylinderGeometry(wide * 0.62, wide, high, n, 1, !near).translate(x, 5 + high / 2, 8.6), coat, 50)
  q.add(new T.SphereGeometry(wide * 0.8, n, near ? 6 : 3).scale(1, 0.8 + roll() * 0.7, 1).translate(x, 5 + high + wide * 0.5, 8.6), skin, 60)
  if (!near) return
  if (roll() < 0.6) for (const e of [-1, 1]) rod(q, [x + e * wide * 0.4, 5 + high + wide, 8.6], [x + e * wide * 0.9, 5 + high + wide + 1, 8.6], 0.26, skin)
  for (const e of [-1, 1]) q.add(new T.SphereGeometry(0.17, 7, 5).translate(x + e * 0.27, 5 + high + wide * 0.6, 8.6 + wide * 0.76), paint(WHITE), 60)
}

/** The numbers on the bellies closest to the gap, painted by hand a long time ago. From further off nobody could read them. */
function numbers(root: T.Object3D, at: (i: number) => T.Matrix4, reach = 13) {
  const [across, down] = [4, Math.ceil((reach * 2) / 4)]
  const c = document.createElement('canvas')
  ;[c.width, c.height] = [across * 256, down * 128]
  const p = c.getContext('2d')!
  p.fillStyle = '#5a3f44'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.font = `800 104px ${getComputedStyle(document.body).fontFamily}`
  const [spots, uvs]: number[][] = [[], []]
  const v = new T.Vector3()
  for (let n = 0; n < reach * 2; n++) {
    const i = LEFT - reach + n
    const [u, w] = [n % across, floor(n / across)]
    p.fillText(String(i + 2), u * 256 + 128, w * 128 + 70)
    const z = BUILDS[kindOf(i)].belly[1] + 0.07
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { v.set(x * 1.9, 10.2 + y * 0.95, z).applyMatrix4(at(i)); spots.push(v.x, v.y, v.z); uvs.push((u + (x + 1) / 2) / across, 1 - (w + (1 - y) / 2) / down) }
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(spots, 3)).setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  g.computeVertexNormals()
  const mesh = new T.Mesh(g, still(new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false })))
  mesh.raycast = () => {}
  root.add(mesh)
  return map
}

type Copies = { mesh: T.InstancedMesh; lines: T.LineSegments | null; spots: T.InstancedBufferAttribute | null }
/** From how far off they are drawn with less. */
const [CLOSE, FIELD] = [135, 560]
export const LAP = 5.04
/** high: how high the ground is. taken: whose lap has somebody on it who is drawn by somebody else. */
export function row(root: T.Object3D, high: (x: number, z: number) => number, taken: (i: number) => boolean) {
  const cloth = still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  const pens = [ink(0.8, 110, 170, undefined, true), ink(0.62, 420, 900, undefined, true)]
  const place = new T.Matrix4()
  const copies = (geometry: T.BufferGeometry, edges: Float32Array | null, most: number, pen: T.Material, shadow: boolean): Copies => {
    const mesh = new T.InstancedMesh(geometry, cloth, most)
    mesh.frustumCulled = false; mesh.castShadow = shadow; mesh.receiveShadow = shadow; mesh.count = 0
    mesh.raycast = () => {}
    root.add(mesh)
    if (!edges?.length) return { mesh, lines: null, spots: null }
    const spots = new T.InstancedBufferAttribute(new Float32Array(most * 4), 4)
    const g = new T.InstancedBufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(edges, 3)); g.setAttribute('spot', spots)
    g.instanceCount = 0
    const lines = new T.LineSegments(g, pen)
    lines.frustumCulled = false; lines.raycast = () => {}
    root.add(lines)
    return { mesh, lines, spots }
  }
  const drawn = (draw: (q: Solid) => void) => { const q = new Solid(); draw(q); const a = q.arrays(); return { faces: facesOf({ points: a.points, normals: a.normals, colors: a.colors }), edges: a.edges } }
  const each = Math.ceil(MANY / KINDS) + 14
  const bodies = BUILDS.map((b, k) => ([0, 1, 2] as const).map((d) => { const { faces, edges } = drawn((q) => { machine(q, b, d); if (d === 2) for (const e of [-1, 1]) figure(q, e * 2.9, k * 7 + e + 40, false) }); return copies(faces, d < 2 ? edges : null, each, pens[d ? 1 : 0], d < 2) }))
  // whoever is on a lap across the field sits there in one of six ways, so that nobody has a twin next door
  const guests = Array.from({ length: 6 }, (_, k) => { const { faces } = drawn((q) => { for (const e of [-1, 1]) figure(q, e * 3 + (e * k) / 9, k * 13 + e * 3 + 11, true) }); return copies(faces, null, each, pens[1], false) })
  const glass = new T.InstancedMesh(new T.CylinderGeometry(0.75, 0.55, 1.5, 8).translate(...LAMP), still(new T.MeshBasicMaterial({ color: '#ffffff' })), MANY)
  glass.frustumCulled = false; glass.raycast = () => {}
  root.add(glass)
  // what is around a lamp that is on: flat, and nothing at all while it is off, as black adds nothing
  const glow = new T.InstancedMesh(new T.IcosahedronGeometry(1.9, 2).translate(...LAMP), still(new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: T.AdditiveBlending, depthWrite: false })), MANY)
  glow.frustumCulled = false; glow.raycast = () => {}; glow.visible = false
  root.add(glow)
  const heights = Array.from({ length: MANY }, (_, i) => Math.min(...[-4, 4, 17].map((d) => high(machineX(i), ROW + d))))
  // not one of them sits quite straight, apart from the one that did it first
  const turns = Array.from({ length: MANY }, (_, i) => 0.045 * sin(i * 2.4) + 0.02 * cos(i * 5.1))
  const at = (i: number) => place.makeRotationY(turns[i]).setPosition(machineX(i), heights[i], ROW)
  const sign = numbers(root, (i) => at(i))
  for (let i = 0; i < MANY; i++) glass.setMatrixAt(i, at(i)), glow.setMatrixAt(i, at(i))
  const [off, on] = ['#c9c2ae', '#ffe9a6'].map(paint)
  const [none, halo] = ['#000000', '#6b4a16'].map(paint)
  const look = (light: number | null) => { for (let i = 0; i < MANY; i++) { const lit = light !== null && light >= lampAt(i); glass.setColorAt(i, lit ? on : off); glow.setColorAt(i, lit ? halo : none) } glass.instanceColor!.needsUpdate = glow.instanceColor!.needsUpdate = true; glow.visible = light !== null && light >= 0 }
  look(null)
  let seen: string | null = null
  let shone = -2
  const put = (c: Copies, i: number) => { const n = c.mesh.count++; c.mesh.setMatrixAt(n, at(i)); c.spots?.setXYZW(n, machineX(i), heights[i], ROW, turns[i]) }
  return {
    high: (i: number) => heights[i], turn: (i: number) => turns[i],
    /** Where a spot of one of them is, from its own middle. */
    of(i: number, x: number, z: number): [number, number] { const [a, b] = [cos(turns[i]), sin(turns[i])]; return [machineX(i) + a * x + b * z, ROW + a * z - b * x] },
    /** light: seconds since the lamps began to go on, or null for not yet. */
    tick(x: number, z: number, light: number | null) {
      const lit = light === null ? -1 : Math.min(40, Math.floor(light * 12))
      if (lit !== shone) { shone = lit; look(light) }
      const key = `${Math.round(x / 8)},${Math.round(z / 24)} ${machineNear(x)}`
      if (key === seen) return
      seen = key
      for (const c of [...bodies.flat(), ...guests]) c.mesh.count = 0
      for (let i = 0; i < MANY; i++) {
        const d = Math.hypot(machineX(i) - x, ROW - z)
        const how = d < CLOSE ? 0 : d < FIELD ? 1 : 2
        put(bodies[kindOf(i)][how], i)
        if (how < 2 && !taken(i)) put(guests[(i * 5 + outward(i)) % 6], i)
      }
      for (const c of [...bodies.flat(), ...guests]) { c.mesh.instanceMatrix.needsUpdate = true; if (c.lines && c.spots) { (c.lines.geometry as T.InstancedBufferGeometry).instanceCount = c.mesh.count; c.spots.needsUpdate = true; c.lines.visible = c.mesh.count > 0 } c.mesh.visible = c.mesh.count > 0 }
    },
    /** Instanced things keep something that scrap() doesn't know of. */
    dispose() { for (const c of [...bodies.flat(), ...guests]) c.mesh.dispose(); glass.dispose(); glow.dispose(); sign.dispose() },
  }
}
/** Strings of little flags from shoulder to shoulder, on both sides of the gap. */
export function bunting(q: Solid, of: (i: number, x: number, z: number) => [number, number], high: (i: number) => number, reach = 9) {
  const colors = ['#d9503f', '#e8b23a', '#2f8f8c', '#fff3dc', '#4a6fb5'].map(paint)
  const string = paint('#6b5a4a')
  for (let i = LEFT - reach; i < LEFT + reach - 1; i++) {
    if (i === LEFT - 1) continue
    const [a, b] = [of(i, 6.4, 1.4), of(i + 1, -6.4, 1.4)]
    const [ya, yb] = [high(i) + 12.2, high(i + 1) + 12.2]
    const on = (t: number): Corner => [a[0] + (b[0] - a[0]) * t, ya + (yb - ya) * t - 2.6 * 4 * t * (1 - t) * 0.6, a[1] + (b[1] - a[1]) * t]
    for (let k = 0; k < 10; k++) rod(q, on(k / 10), on((k + 1) / 10), 0.09, string)
    for (let k = 0; k < 11; k++) { const [l, r] = [on((k + 0.6) / 12), on((k + 1.4) / 12)]; q.triangles([l, r, [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2 - 1.15, l[2] + 0.12]], colors[(k + i) % 5]); q.line(l, [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2 - 1.15, l[2] + 0.12], r) }
  }
}
