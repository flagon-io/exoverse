/** What the big things wear in a season, and what hangs at the lamps. Drawn over whatever is there: nothing has to be made for it. */
import * as T from 'three'
import type { Hung, Worn } from '@/rules/season/calendar'
import type { Mark } from '@/rules/earth/landmarks'
import { ball, Clay, loft, plate } from '@/engine/paint/clay'
import { BULB, bulbsOf } from '@/rules/season/bulbs'
import type { House } from '@/rules/home/house'
import type { Corner } from '@/engine/paint/solid'
import { c } from '@/scene/things/wares'

/** Who puts up with it. Where people pray, or remember somebody, nothing is hung on anything. */
export const GAME: readonly string[] = ['opera', 'eiffel', 'tokyo', 'colosseum', 'bigben', 'empire', 'chrysler', 'liberty', 'transamerica', 'coit', 'pyramids', 'henge', 'shuttle', 'rushmore'] satisfies Mark[]
/** Where a head is: in feet, on its own plan. */
type Head = { x: number; y: number; z: number; r: number; /** Leaning over, in turns to the side. */ lean?: number; /** Where its eyes go, if it has a face already or none at the top. */ eyes?: { x: number; y: number; z: number; r: number } }
/** Whose highest corner is something they hold up: how far around that belongs to the arm. */
const ARMS: Record<string, number> = { liberty: 15 }
/** How far down over a needle a hat slips at most, by how wide it is, where the needle is a long one. */
const SLIPS: Record<string, number> = { empire: 2.7 }

/** The highest corner of it, how wide it is there, and where its front is a little below that. */
export function headOf(id: string, points: ArrayLike<number>): Head | null {
  let [top, low, n] = [-Infinity, Infinity, 0]
  for (let i = 0; i < points.length; i += 3) { const y = points[i + 1]; if (y > top) top = y, n = i; low = Math.min(low, y) }
  if (!(top > 20)) return null
  const high = top - Math.max(0, low)
  const [x, z] = [points[n], points[n + 2]]
  if (ARMS[id]) {
    // the head is what is highest next to the arm, and the crown on it is no taller than a hat
    const rest: number[][] = []
    for (let i = 0; i < points.length; i += 3) if (Math.hypot(points[i] - x, points[i + 2] - z) > ARMS[id]) rest.push([points[i], points[i + 1], points[i + 2]])
    const crown = Math.max(...rest.map((p) => p[1]))
    const own = rest.filter((p) => crown - p[1] < 20)
    const [mx, mz] = [0, 2].map((k) => own.reduce((a, p) => a + p[k], 0) / own.length)
    const y = crown - 10
    return { x: mx, y, z: mz, r: 10.5, lean: 0.13, eyes: { x: mx, y: y - 6, z: Math.max(...own.filter((p) => Math.abs(p[1] - y + 6) < 4 && Math.abs(p[0] - mx) < 6).map((p) => p[2]), mz + 6), r: 4.6 } }
  }
  // over a needle it slips down to where there is something to sit on
  const wide = high * 0.055
  let [y, r] = [top, 0]
  for (let i = 0; i < points.length; i += 3) {
    const [d, under] = [Math.hypot(points[i] - x, points[i + 2] - z), top - points[i + 1]]
    if (d > wide * 2.2 || under > wide * (SLIPS[id] ?? 1.9) || under < 0) continue
    if (d > r) r = d, y = points[i + 1]
  }
  r = Math.max(wide * 0.8, Math.min(r * 1.12, wide * 1.7))
  const face = { x, y: y - r * 1.5, z: -Infinity, r: r * 0.62 }
  for (let i = 0; i < points.length; i += 3) if (Math.abs(points[i] - x) < r * 1.6 && Math.abs(points[i + 1] - face.y) < r * 1.2) face.z = Math.max(face.z, points[i + 2])
  if (!Number.isFinite(face.z)) face.z = z + r
  return { x, y: Math.min(y, top - r * 0.25), z, r, lean: 0.13, eyes: face }
}
/** An eye that nobody is behind: white, with a loose pupil that has come to rest somewhere. */
function eye(k: Clay, x: number, y: number, z: number, r: number, off: [number, number]) {
  const front = (more: number) => z + more * r
  k.add(new T.CylinderGeometry(r, r, r * 0.3, 28).rotateX(Math.PI / 2).translate(x, y, front(0.1)), c('#fdfbf3'))
  k.add(new T.CylinderGeometry(r * 0.52, r * 0.52, r * 0.1, 22).rotateX(Math.PI / 2).translate(x + off[0] * r * 0.42, y + off[1] * r * 0.42, front(0.29)), c('#1d1526'))
  k.ink(Array.from({ length: 33 }, (_, i): Corner => [x + Math.sin(i * 0.19635) * r, y + Math.cos(i * 0.19635) * r, front(0.26)]))
}
const hats: Record<Worn, (k: Clay, h: Head) => void> = {
  partyhat(k, { x, y, z, r, lean = 0 }) {
    k.put({ x, y, z, turn: [0, 0, -lean] }, () => {
      const tall = r * 2.5
      k.add(loft([[0, r, r], [tall, r * 0.04, r * 0.04]], { soft: 2, sides: 28 }), c('#3f9dff'))
      for (const [a, color] of [[0.05, '#ffd23e'], [0.36, '#ff6fa0'], [0.66, '#ffd23e']] as const) {
        const at = (t: number) => r * (1 - 0.96 * t) * 1.012
        k.add(loft([[a * tall, at(a), at(a)], [(a + 0.13) * tall, at(a + 0.13), at(a + 0.13)]], { soft: 2, sides: 28, open: true, thick: r * 0.02 }), c(color))
      }
      for (let i = 0; i < 9; i++) k.put({ y: tall * 1.0, turn: [i * 1.1, i * 0.9, i * 1.7] }, () => k.add(new T.BoxGeometry(r * 0.07, r * 0.95, r * 0.07), c(i % 3 ? '#ffd23e' : '#ff6fa0')))
    })
  },
  knitted(k, { x, y, z, r, lean = 0 }) {
    k.put({ x, y, z, turn: [0, 0, -lean] }, () => {
      const [wool, band] = [c('#d5453f'), c('#fff6e6')]
      k.add(loft([[0, r * 1.04, r * 1.04], [r * 0.7, r * 1.06, r * 1.06], [r * 1.25, r * 0.84, r * 0.84], [r * 1.62, r * 0.36, r * 0.36]], { soft: 2.3, sides: 28 }), wool)
      k.add(loft([[-r * 0.08, r * 1.1, r * 1.1], [0, r * 1.18, r * 1.18], [r * 0.42, r * 1.18, r * 1.18], [r * 0.5, r * 1.08, r * 1.08]], { soft: 2.4, sides: 28, open: true }), band)
      k.add(ball(r * 0.48, r * 0.46, r * 0.48, [0, r * 1.95, 0], 14), band)
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; k.ink([[Math.sin(a) * r * 1.19, r * 0.03, Math.cos(a) * r * 1.19], [Math.sin(a) * r * 1.19, r * 0.4, Math.cos(a) * r * 1.19]]) }
    })
  },
  eyes(k, h) {
    const { x, y, z, r } = h.eyes ?? { x: h.x, y: h.y - h.r, z: h.z + h.r, r: h.r * 0.6 }
    eye(k, x - r * 1.06, y, z, r, [0.5, -0.8])
    eye(k, x + r * 1.06, y + r * 0.1, z, r * 1.08, [-0.7, -0.55])
  },
}
/** For one of the big things, on its own plan. */
export function hatFor(worn: Worn, id: string, points: ArrayLike<number>): Clay | null {
  const head = GAME.includes(id) ? headOf(id, points) : null
  if (!head) return null
  const k = new Clay()
  hats[worn](k, head)
  return k
}
/** At a lamp post: its foot is at the origin, and it is as high as the post. */
export const hung: Record<Hung, (k: Clay, high: number) => void> = {
  star(k, high) {
    const shape = (r: number): [number, number][] => Array.from({ length: 11 }, (_, i) => { const [a, q] = [(i % 10) * (Math.PI / 5), i % 2 ? r * 0.45 : r]; return [Math.sin(a) * q, Math.cos(a) * q] })
    const s = shape(1.5)
    const flat = new T.Shape(s.map(([x, y]) => new T.Vector2(x, y)))
    for (const turn of [0, Math.PI / 2]) k.put({ y: high + 1.7, turn: [0, turn, 0] }, () => { k.add(new T.ExtrudeGeometry(flat, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.15), c('#ffd23e')); k.ink(s.map(([x, y]): Corner => [x, y, 0.16]), s.map(([x, y]): Corner => [x, y, -0.16])) })
    for (let i = 0; i < 4; i++) k.put({ y: high - 1, turn: [0.35, i * 1.57, 0] }, () => k.add(new T.BoxGeometry(0.16, 2.6, 0.05).translate(0, -1.2, 0.35), c(i % 2 ? '#ff6fa0' : '#7fe0ff')))
  },
  wreath(k, high) {
    for (const turn of [0, Math.PI / 2]) k.put({ y: high * 0.66, turn: [0, turn, 0] }, () => {
      for (const s of [-1, 1]) {
        k.add(new T.TorusGeometry(1.05, 0.34, 8, 22).translate(0, 0, s * 0.34), c('#3f8a4c'))
        for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; k.add(ball(0.15, 0.15, 0.15, [Math.sin(a) * 1.05, Math.cos(a) * 1.05, s * 0.68], 7), c('#e8443c')) }
        for (const e of [-1, 1]) k.put({ x: e * 0.3, y: -1.02, z: s * 0.68, turn: [0, 0, e * 0.4] }, () => k.add(plate(0.36, 0.22, [0, 0, 0], { soft: 2, deep: 0.1 }), c('#e8443c')))
      }
    })
  },
  eyes(k, high) {
    for (const turn of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) k.put({ y: high * 0.6, turn: [0, turn, 0] }, () => { eye(k, -0.62, 0, 0.3, 0.58, [0.6, -0.7]); eye(k, 0.62, 0.06, 0.3, 0.62, [-0.6, -0.7]) })
  },
}
/** The same thing at many posts, as one drawing. It only has to be made again when there are other posts. */
export function atPosts(what: Hung, posts: readonly (readonly [number, number])[], high: number, faces: T.Material, lines: T.Material): T.Group {
  const one = new Clay()
  hung[what](one, high)
  const root = new T.Group()
  const [mesh, ink] = one.into(new T.Group(), faces, lines).children as [T.Mesh, T.LineSegments | undefined]
  for (const o of [mesh, ink]) {
    if (!o) continue
    const g = new T.BufferGeometry()
    for (const [name, a] of Object.entries(o.geometry.attributes)) {
      const from = a.array as Float32Array
      const all = new Float32Array(from.length * posts.length)
      posts.forEach(([x, z], i) => {
        all.set(from, i * from.length)
        if (name === 'position') for (let k = i * from.length; k < (i + 1) * from.length; k += 3) all[k] += x, all[k + 2] += z
      })
      g.setAttribute(name, new T.BufferAttribute(all, 3))
    }
    o.geometry.dispose()
    o.geometry = g
    o.frustumCulled = false
    root.add(o)
  }
  return root
}
/** A string of lights around a roof, in three parts that take turns. */
export function roofLights({ ROOFS, BLOCKS, HOUSE: { gutters = [], model } }: Pick<House, 'ROOFS' | 'BLOCKS' | 'HOUSE'>, colors: string[], material: (color: string) => T.MeshBasicMaterial) {
  // nobody knows where the eaves of somebody's own model are
  const spots = model ? [] : bulbsOf(ROOFS, BLOCKS, gutters.map(([, a, b]) => ({ a, b, out: 0.46 })))
  const root = new T.Group()
  const bulb = new T.IcosahedronGeometry(BULB, 1)
  const dummy = new T.Object3D()
  const parts = colors.map((color, n) => {
    const mine = spots.filter((_, i) => i % colors.length === n)
    const m = new T.InstancedMesh(bulb, material(color), mine.length)
    mine.forEach((p, i) => { dummy.position.set(...p); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix) })
    m.frustumCulled = false
    root.add(m)
    return { m, color: new T.Color(color) }
  })
  return {
    root,
    /** dark: from 0 by day to 1 at night. */
    tick(time: number, dark: number) {
      parts.forEach(({ m, color }, i) => {
        const on = (time / 0.8 + i) % parts.length < parts.length - 1 ? 1 : 0.35
        ;(m.material as T.MeshBasicMaterial).color.copy(color).multiplyScalar(0.55 + 0.45 * on * (0.5 + 0.5 * dark) + 0.25 * on * dark)
      })
    },
    dispose() { root.removeFromParent(); bulb.dispose(); for (const { m } of parts) { m.dispose(); (m.material as T.Material).dispose() } },
  }
}
