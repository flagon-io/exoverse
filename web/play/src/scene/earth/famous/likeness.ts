/** Whoever held the rope, in marble: the player as they look, larger than life. First only that, then with a hand up, and then there are two of them. */
import * as T from 'three'
import { type Looks, PLAIN } from '@/rules/people/looks'
import type { Point } from '@/rules/home/plan'
import { TILDA } from '@/scene/people/cast'
import type { Kit } from '@/scene/earth/landmarks'
import { buildPerson, type Person } from '@/scene/people/person'
import { Site } from '@/scene/earth/roman/parts'
import type { Corner } from '@/engine/paint/solid'

const [MARBLE, DEEP] = ['#fbf4e6', '#c9b89a'].map((c) => new T.Color(c))
/** How high they are, by how often one has tried to have it taken down. */
export const HIGH = [0, 9, 18, 18] as const
/** How high the block is that they stand on. */
export const BLOCK = 6

/** Takes the paint off somebody, and puts them up. */
function carve(k: Kit, p: Person, [x, y, z]: Corner, yaw: number, scale: number) {
  p.root.position.set(x, y, z)
  p.root.rotation.y = yaw
  p.root.scale.multiplyScalar(scale)
  p.root.updateMatrixWorld(true)
  const [c, tone] = [new T.Color(), new T.Color()]
  const v = new T.Vector3()
  const shown = (o: T.Object3D | null): boolean => !o || (o.visible && shown(o.parent))
  p.root.traverse((o) => {
    if (!(o instanceof T.Mesh) || !shown(o)) return
    const g = (o.geometry as T.BufferGeometry).index ? (o.geometry as T.BufferGeometry).toNonIndexed() : (o.geometry as T.BufferGeometry)
    const [at, hue] = [g.getAttribute('position'), g.getAttribute('color')]
    if (!at) return
    const own = (o.material as T.MeshLambertMaterial).color
    for (let i = 0; i + 2 < at.count; i += 3) {
      if (hue) c.setRGB(hue.getX(i), hue.getY(i), hue.getZ(i)); else if (own) c.copy(own)
      // what was dark is cut a little deeper
      const light = Math.min(1, Math.sqrt(Math.max(0, c.r * 0.3 + c.g * 0.59 + c.b * 0.11)))
      k.s.triangles([0, 1, 2].map((j): Corner => { v.fromBufferAttribute(at, i + j).applyMatrix4(o.matrixWorld); return [v.x, v.y, v.z] }), tone.copy(DEEP).lerp(MARBLE, 0.25 + 0.75 * light).clone())
    }
  })
  p.dispose()
}
/** The letters it takes, as strokes on a field of four by six. */
const CUT: Record<string, number[][]> = {
  T: [[0, 6, 4, 6], [2, 6, 2, 0]], O: [[1, 0, 0, 2], [0, 2, 0, 4], [0, 4, 1, 6], [1, 6, 3, 6], [3, 6, 4, 4], [4, 4, 4, 2], [4, 2, 3, 0], [3, 0, 1, 0]], W: [[0, 6, 1, 0], [1, 0, 2, 4], [2, 4, 3, 0], [3, 0, 4, 6]], H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]],
  E: [[0, 0, 0, 6], [0, 6, 3.6, 6], [0, 3, 3, 3], [0, 0, 3.6, 0]], V: [[0, 6, 2, 0], [2, 0, 4, 6]], R: [[0, 0, 0, 6], [0, 6, 3, 6], [3, 6, 4, 4.6], [4, 4.6, 3, 3], [3, 3, 0, 3], [2, 3, 4, 0]], L: [[0, 6, 0, 0], [0, 0, 3.6, 0]], D: [[0, 0, 0, 6], [0, 6, 2.6, 6], [2.6, 6, 4, 4], [4, 4, 4, 2], [4, 2, 2.6, 0], [2.6, 0, 0, 0]], P: [[0, 0, 0, 6], [0, 6, 3, 6], [3, 6, 4, 4.6], [4, 4.6, 3, 3], [3, 3, 0, 3]],
}
function write(s: Site, text: string, y: number, w: number, high: number, c: T.Color) {
  const f = high / 6
  const wide = text.length * 5.4 * f - 1.4 * f
  ;[...text].forEach((l, i) => {
    for (const [a, b, e, g] of CUT[l] ?? []) {
      const [u0, y0, u1, y1] = [-wide / 2 + (i * 5.4 + a) * f, y + b * f, -wide / 2 + (i * 5.4 + e) * f, y + g * f]
      const n = Math.hypot(u1 - u0, y1 - y0)
      const [p, q] = [(-(y1 - y0) / n) * f * 0.36, ((u1 - u0) / n) * f * 0.36]
      s.quad([u0 - p, y0 - q, w], [u1 - p, y1 - q, w], [u1 + p, y1 + q, w], [u0 + p, y0 + q, w], c)
    }
  })
}
/** state: as statue() in rules/story/trail.ts has it. low: how high the ground is. */
export function likeness(k: Kit, at: Point, turn: number, state: 1 | 2 | 3, looks: Looks | null | undefined, low = 0) {
  const s = new Site(k, at, turn)
  const [tall, half] = [HIGH[state], state === 3 ? 7.4 : state === 2 ? 4.6 : 3]
  const [marble, trim, letters] = [MARBLE, new T.Color('#e2d0ab'), new T.Color('#8c3a2c')]
  const top = low + BLOCK
  s.slab(-half - 0.8, half + 0.8, -3.8, 3.8, low - 3, low + 0.9, trim); s.slab(-half, half, -3.1, 3.1, low + 0.9, top - 0.6, marble); s.slab(-half - 0.6, half + 0.6, -3.7, 3.7, top - 0.6, top, trim, marble)
  const small = state === 1 ? 0.42 : 0.6
  write(s, 'TO WHOEVER', low + 3.3, 3.14, small, letters); write(s, 'HELD THE ROPE', low + 2, 3.14, small, letters)
  // it looks to its front, and somebody who walks looks to the back
  const yaw = Math.PI - (turn * Math.PI) / 180
  const scale = tall / (looks?.tall ?? 5.8)
  // everybody says that it has their hat on, so it has one
  const me = buildPerson('#ffffff', { ...(looks ?? PLAIN), hat: !looks || looks.hat === 'none' ? 'cap' : looks.hat })
  for (let i = 0; i < 4; i++) me.stride(0.05, 0, true)
  if (state === 1) return carve(k, me, s.c(0, top, 0), yaw, scale)
  me.wave(0.02)
  if (state === 2) return carve(k, me, s.c(0, top, 0), yaw, scale)
  carve(k, me, s.c(-4.3, top, 0), yaw + Math.PI / 2 - 0.25, scale)
  const her = buildPerson('#ffffff', TILDA)
  for (let i = 0; i < 4; i++) her.stride(0.05, 0, true)
  const fist = new T.Vector3(0.1, 5.2, -1.9)
  her.hand(1, fist)
  const [foot, way] = [s.c(4.3, top, 0), yaw - Math.PI / 2 + 0.12]
  carve(k, her, foot, way, tall / TILDA.looks.tall)
  // and that is the finger
  const f = tall / 5.8
  const from = (out: number, up: number): Corner => { const v = new T.Vector3(fist.x, fist.y + up, fist.z - out).multiplyScalar(f).applyAxisAngle(new T.Vector3(0, 1, 0), way); return [foot[0] + v.x, foot[1] + v.y, foot[2] + v.z] }
  k.bar(from(0.1, 0.07), from(0.46, 0.12), 0.1 * f, MARBLE)
}
