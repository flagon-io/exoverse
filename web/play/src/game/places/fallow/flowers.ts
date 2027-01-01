/**
 * A meadow without an end: flowers stand on a grid that goes along with whoever walks, and each spot of it always has the same ones. Close by
 * they are whole, further off a few dots, and both grow in and out over a distance, so that nothing pops up.
 */
import * as T from 'three'
import { meadow } from '@/rules/places/fallow'
import { dice } from '@/rules/base/rough'
import { still } from '@/scene/earth/land'
import { facesOf, Solid } from '@/engine/paint/solid'
import { paint } from '@/scene/kit/kit'

const { sin, cos, PI, floor, hypot } = Math
const [LEAF, DEEP, WHITE, GOLD, PINK, BLUE, RED] = ['#7fae4c', '#5f8f3c', '#ffffff', '#f2b632', '#f0a8bf', '#6f8fdc', '#e2604a'].map(paint)
type Kind = { petals: T.Color; heart: T.Color; many: number; high: number; wide: number }
const KINDS: Kind[] = [
  { petals: WHITE, heart: GOLD, many: 8, high: 1.9, wide: 0.25 }, { petals: WHITE, heart: GOLD, many: 7, high: 1.5, wide: 0.21 },
  { petals: BLUE, heart: WHITE, many: 7, high: 2.1, wide: 0.18 }, { petals: PINK, heart: GOLD, many: 7, high: 1.7, wide: 0.22 }, { petals: RED, heart: DEEP, many: 5, high: 2.2, wide: 0.27 },
]
const hash = (i: number, j: number, k: number) => { const s = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - floor(s) }

/** A handful of them, with leaves of grass in between. */
const clump = (k: Kind, seed: number) => {
  const q = new Solid()
  const roll = dice(seed)
  for (let i = 0; i < 11; i++) { const [a, r, h] = [roll() * PI * 2, roll() * 1.6, 0.8 + roll() * 0.9]; const [x, z, t] = [cos(a) * r, sin(a) * r, roll() * PI]; q.triangles([[x - cos(t) * 0.1, 0, z - sin(t) * 0.1], [x + cos(t) * 0.1, 0, z + sin(t) * 0.1], [x + (roll() - 0.5) * 0.7, h, z + (roll() - 0.5) * 0.7]], i % 2 ? LEAF : DEEP) }
  for (let i = 0; i < k.many; i++) {
    const [a, r] = [(i / k.many) * PI * 2 + roll(), 0.25 + roll() * 1.35]
    const [x, z, h] = [cos(a) * r, sin(a) * r, k.high * (0.62 + roll() * 0.42)]
    const t = roll() * PI
    q.triangles([[x * 0.7 - cos(t) * 0.035, 0, z * 0.7 - sin(t) * 0.035], [x * 0.7 + cos(t) * 0.035, 0, z * 0.7 + sin(t) * 0.035], [x, h, z]], DEEP)
    // it looks up, and a little to one side
    const [u, v] = [(roll() - 0.5) * 0.7, (roll() - 0.5) * 0.7]
    const on = (b: number, w: number, up = 0): [number, number, number] => [x + cos(b) * w, h + up + (cos(b) * u + sin(b) * v) * w, z + sin(b) * w]
    const n = 6
    for (let p = 0; p < n; p++) { const b = (p / n) * PI * 2; q.triangles([on(b, 0.06), on(b - 0.42, k.wide), on(b + 0.42, k.wide)], k.petals) }
    for (let p = 0; p < 3; p++) q.triangles([on(0, 0, 0.06), on((p / 3) * PI * 2, k.wide * 0.42, 0.03), on(((p + 1) / 3) * PI * 2, k.wide * 0.42, 0.03)], k.heart)
  }
  return facesOf(only(q))
}
const only = (q: Solid) => { const a = q.arrays(); return { points: a.points, normals: a.normals.map((_, i) => (i % 3 === 1 ? 1 : 0)), colors: a.colors } }
/** The same from across the field: only the colors of it. */
const dots = (seed: number) => {
  const q = new Solid()
  const roll = dice(seed)
  for (let i = 0; i < 10; i++) {
    const [a, r, h, w] = [roll() * PI * 2, roll() * 5.5, 1 + roll() * 0.9, 0.2 + roll() * 0.16]
    const [x, z] = [cos(a) * r, sin(a) * r]
    const c = i % 9 < 5 ? WHITE : [PINK, BLUE, RED, WHITE][i % 4]
    q.triangles([[x - w, h, z - w], [x + w, h, z - w], [x + w, h + 0.1, z + w], [x - w, h, z - w], [x + w, h + 0.1, z + w], [x - w, h + 0.1, z + w]], c)
  }
  return facesOf(only(q))
}
/** One grid of them. cell: how far apart. from, to: where they come in and go out, in feet. */
function field(root: T.Object3D, shapes: T.BufferGeometry[], cell: number, out: number, [a, b, c, d]: [number, number, number, number], high: (x: number, z: number) => number, small: number) {
  const me = { value: new T.Vector2() }
  const time = { value: 0 }
  const m = still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { me, time })
    shader.vertexShader = `uniform vec2 me; uniform float time;\n${shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec2 stands = instanceMatrix[3].xz;
      float off = distance(stands, me);
      transformed *= smoothstep(${a.toFixed(1)}, ${b.toFixed(1)}, off) * (1.0 - smoothstep(${c.toFixed(1)}, ${d.toFixed(1)}, off));
      transformed.xz += transformed.y * transformed.y * 0.035 * vec2(sin(time * 1.3 + stands.x * 0.13), cos(time + stands.y * 0.17));`)}`
  }
  // light comes through a petal, so it is as bright from below
  const bright = m.onBeforeCompile
  m.onBeforeCompile = (shader, r) => { bright.call(m, shader, r); shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')) }
  m.customProgramCacheKey = () => `meadow ${a} ${d}`
  const n = 2 * out + 1
  const all = shapes.map((g) => { const o = new T.InstancedMesh(g, m, Math.ceil(n * n * 0.45)); o.frustumCulled = false; o.receiveShadow = true; o.raycast = () => {}; root.add(o); return o })
  let was = ''
  const at = new T.Matrix4()
  const [q, up, s, p] = [new T.Quaternion(), new T.Vector3(0, 1, 0), new T.Vector3(), new T.Vector3()]
  return {
    tick(x: number, z: number, seconds: number) {
      me.value.set(x, z); time.value += seconds
      const [i0, j0] = [Math.round(x / cell), Math.round(z / cell)]
      if (was === `${i0},${j0}`) return
      was = `${i0},${j0}`
      for (const o of all) o.count = 0
      for (let i = i0 - out; i <= i0 + out; i++) for (let j = j0 - out; j <= j0 + out; j++) {
        const [u, v] = [(i + 0.1 + hash(i, j, 1) * 0.8) * cell, (j + 0.1 + hash(i, j, 2) * 0.8) * cell]
        const off = hypot(u - x, v - z)
        if (off > d + cell || off < a - cell) continue
        const much = meadow(u, v)
        if (much < 0.12) continue
        // whole patches are of one sort, with a few of the others in them
        const patch = hash(floor(i / 5 + hash(i, j, 5)), floor(j / 5 + hash(i, j, 6)), 3)
        const k = floor((hash(i, j, 4) < 0.7 ? patch : hash(i, j, 7)) * shapes.length) % shapes.length
        const o = all[k]
        if (o.count >= o.instanceMatrix.count) continue
        const big = (small + hash(i, j, 8) * 0.45) * (0.35 + 0.65 * much)
        at.compose(p.set(u, high(u, v), v), q.setFromAxisAngle(up, hash(i, j, 9) * 6.28), s.set(big, big, big))
        o.setMatrixAt(o.count++, at)
      }
      for (const o of all) { o.instanceMatrix.needsUpdate = true; o.visible = o.count > 0 }
    },
    dispose() { for (const o of all) o.dispose() },
  }
}
export function flowers(root: T.Object3D, high: (x: number, z: number) => number) {
  const near = field(root, KINDS.map((k, i) => clump(k, i * 7 + 3)), 3.4, 27, [-2, -1, 74, 90], high, 0.8)
  const far = field(root, [1, 2, 3].map(dots), 9.4, 36, [66, 86, 300, 340], high, 1)
  return { tick(x: number, z: number, seconds: number) { near.tick(x, z, seconds); far.tick(x, z, seconds) }, dispose() { near.dispose(); far.dispose() } }
}
