/**
 * The Ollum: the first people there were. As large as hills, with trees on their heads, and each of them has one color. docs/story.md, "Who made the bridge".
 * One of them is about ten feet high here and is made larger by k. The front is at -z.
 */
import * as T from 'three'
import { worm } from '@/engine/paint/clay'
import { paint } from '@/scene/people/species/kit'
import { soft } from './hands'
import { blob } from './scenic'
import { build, halo, v } from './scarf'
import type { V } from './studio'

const [INK, CREAM, WARM] = ['#1d1836', '#fff3d6', '#ffd98a']
/** On each hand, besides the thumb. The user, 2026-12-29. */
const FINGERS = 3
export type Hue = { body: string; dark: string; moss: string; mossy: string }
/** In the order of the bridge, from the one edge to the other. */
export const OLLUM = {
  anon: { body: '#c4584c', dark: '#8f3a40', moss: '#e8735a', mossy: '#f59a74' },
  byandby: { body: '#c98445', dark: '#965a35', moss: '#f0a050', mossy: '#ffc076' },
  presently: { body: '#c4a548', dark: '#8f7438', moss: '#ecc84e', mossy: '#ffe07a' },
  meanwhile: { body: '#5a9a58', dark: '#3c6f4a', moss: '#6fbe5a', mossy: '#a0dc74' },
  soon: { body: '#4a7fc4', dark: '#345a94', moss: '#55a0ea', mossy: '#8cc8ff' },
  // most of them never had a color, only stone and moss
  stone: { body: '#a39a94', dark: '#77706f', moss: '#8fa87c', mossy: '#b6c89a' },
  slate: { body: '#848c9c', dark: '#5f6678', moss: '#7c9a8c', mossy: '#a4bfae' },
  eventually: { body: '#7a62b8', dark: '#56458c', moss: '#9a78dc', mossy: '#c4a4f4' },
} satisfies Record<string, Hue>
type How = {
  turn?: number; k?: number; lean?: number
  /** Where each hand is, from its feet. */ left?: V; right?: V
  /** How far apart its feet are, along the way it goes. */ step?: number
  /** Which way it looks: to its right, and up. */ look?: [number, number]; /** How far its eyes are open. */ eyes?: number
  /** It holds a lamp in its right hand, by the ring on top. */ lamp?: boolean
  smile?: number
  /** Its right hand is open, palm up, with something on it. */ offer?: boolean
  /** It sits, with its legs out in front of it. */ sit?: boolean
}
export function ollum(scene: T.Object3D, at: V, who: keyof typeof OLLUM, { turn = 0, k = 1, lean = 0, left = [-4.6, 3.4, -0.4], right = [4.6, 3.4, -0.4], step = 0, look = [0, 0], eyes = 1.4, lamp = false, smile = 1, sit = false, offer = false }: How = {}) {
  const { body, dark, moss, mossy } = OLLUM[who]
  const root = new T.Group()
  root.position.set(at[0], at[1] + (sit ? -1.8 : 0.34) * k, at[2])
  root.rotation.set(-lean, turn, 0, 'YXZ')
  root.scale.setScalar(k)
  scene.add(root)
  soft(root, (c) => {
    const [b, d, g, l] = [body, dark, moss, mossy].map(paint)
    // legs like two boulders, and a body that is the hill
    if (sit) for (const s of [-1, 1]) c.add(worm([[s * 1.6, 3.1, -0.4], [s * 2, 3.2, -2.4], [s * 2.3, 2.9, -4.6]], [1.35, 1.25, 1.15], { sides: 16, steps: 8 }), d).add([blob(s * 2.35, 3.3, -5.1, 1.2, 1.25, 0.72)], d)
    else for (const s of [-1, 1]) c.add(worm([[s * 1.5, 3, 0], [s * 1.65, 1.5, s * step * 0.6], [s * 1.7, 0.5, s * step]], [1.35, 1.2, 1.25], { sides: 16, steps: 8 }), d).add([blob(s * 1.75, 0.45, s * step - 0.5, 1.35, 0.6, 1.25)], d)
    c.add([blob(0, 4.6, 0.1, 3.7, 0.95, 0.86)], b).add([blob(0, 7.9, -0.35, 2.75, 0.94, 0.92)], b)
    // what grows on it: over the head, and on both shoulders
    c.add([new T.SphereGeometry(2.92, 34, 14, 0, Math.PI * 2, 0, 1.12).scale(1, 0.96, 0.95).rotateX(0.24).translate(0, 7.95, -0.2)], g)
    for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2; c.add([blob(Math.cos(a) * 2.62, 9.12 + Math.sin(a) * 0.62 + (i % 2) * 0.12, -0.3 + Math.sin(a) * 2.42, 0.52 + (i % 3) * 0.1, 0.8)], i % 3 ? g : l) }
    for (const s of [-1, 1]) for (const [x, y, z, r] of [[2.5, 6.3, 0.2, 1.3], [3.3, 5.6, 0.4, 1.0], [2.9, 6.0, -0.9, 0.8]] as const) c.add([blob(s * x, y, z, r, 0.62)], r > 1.2 ? l : g)
    // arms
    for (const [s, h] of [[-1, left], [1, right]] as const) {
      const elbow: V = [(s * 3 + h[0]) / 2 + s * 0.9, (5.9 + h[1]) / 2 - 0.7, h[2] / 2 + 0.2]
      c.add(worm([[s * 2.7, 5.9, 0], elbow, h], [1.15, 0.95, 0.74], { sides: 16, steps: 16 }), b)
      // a lamp hangs in the crook of its fingers
      if (lamp && s > 0) { c.add([blob(h[0], h[1] + 0.12, h[2] + 0.24, 0.92, 0.88, 0.9)], b); for (let i = 0; i < FINGERS; i++) c.add([blob(h[0] + (i - 1) * 0.58, h[1] - 0.14, h[2] - 0.62, 0.42, 1.2)], b) } else if (offer && s > 0) {
        c.add([blob(h[0], h[1] - 0.2, h[2] - 0.2, 1.05, 0.55, 1)], b).add(worm([[h[0] + 0.7, h[1], h[2] + 0.1], [h[0] + 1.25, h[1] + 0.3, h[2] - 0.35]], [0.32, 0.25], { sides: 10, steps: 5 }), b).add([blob(h[0] + 1.25, h[1] + 0.3, h[2] - 0.35, 0.26)], b)
        for (let i = 0; i < FINGERS; i++) { const x = h[0] + (i - 1) * 0.64; c.add(worm([[x, h[1] - 0.2, h[2] - 0.8], [x * 1.01, h[1] - 0.12, h[2] - 1.45], [x * 1.01, h[1] + 0.32, h[2] - 1.85]], [0.42, 0.39, 0.32], { sides: 10, steps: 8 }), b).add([blob(x * 1.01, h[1] + 0.32, h[2] - 1.85, 0.33)], b) }
      } else { c.add([blob(h[0], h[1] - 0.3, h[2], 0.95, 0.9, 0.85)], b); for (let i = 0; i < FINGERS; i++) c.add([blob(h[0] + (i - 1) * 0.6, h[1] - 1.02, h[2] - 0.2, 0.4, 1.2)], b) }
    }
    // a nose like a rock, and a beard of roots
    c.add([blob(0, 7.55, -2.85, 0.7, 0.86, 0.9)], d)
    for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.5; c.add(worm([[x, 5.75 - Math.abs(i - 3) * -0.1, -2.5 + Math.abs(i - 3) * 0.14], [x * 1.05, 5.2 - (i % 2) * 0.35, -3.05 + Math.abs(i - 3) * 0.1], [x * 0.95, 4.5 - (i % 2) * 0.5, -2.95 + Math.abs(i - 3) * 0.12]], [0.34, 0.27, 0.1], { sides: 9, steps: 8 }), i % 2 ? g : l) }
    // a wide smile, right across: they are glad about everybody. It goes over the beard, and pushes the cheeks up
    c.add(worm([[-1.75, 6.62 + smile * 0.52, -2.42], [-0.95, 6.3, -2.95], [0, 6.3 - smile * 0.22, -3.2], [0.95, 6.3, -2.95], [1.75, 6.62 + smile * 0.52, -2.42]], [0.1, 0.2, 0.26, 0.2, 0.1], { sides: 9, steps: 22 }), paint(INK))
    for (const s of [-1, 1]) c.add([blob(s * 1.75, 7.35, -2.2, 0.72, 0.72, 0.62)], l)
    // its eyes, and the lids that are never quite open
    for (const s of [-1, 1]) {
      const e: V = [s * 1.12, 8.25, -2.42]
      c.add([blob(...e, 0.66)], paint(CREAM))
      const p = v([look[0] * 0.5 + s * 0.03, look[1] * 0.4 - 0.04, -1]).normalize().multiplyScalar(0.47)
      if (eyes > 0.3) c.add([blob(e[0] + p.x, e[1] + p.y, e[2] + p.z, 0.29)], paint(INK))
      else c.add(worm([[e[0] - 0.62, e[1] - 0.1, e[2] - 0.5], [e[0], e[1] - 0.34, e[2] - 0.76], [e[0] + 0.62, e[1] - 0.1, e[2] - 0.5]], [0.06, 0.12, 0.06], { sides: 8, steps: 12 }), paint(INK))
      c.add([new T.SphereGeometry(0.75, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-1.35 + eyes * 1.35).translate(...e)], b)
      c.add(worm([[e[0] - 0.8, 9.2 - (s < 0 ? 0.2 : 0), -2.72], [e[0], 9.52, -2.92], [e[0] + 0.8, 9.2 - (s > 0 ? 0.2 : 0), -2.72]], [0.2, 0.32, 0.2], { sides: 9, steps: 10 }), l)
    }
    // the wood on its head
    for (const [x, z, r, h] of [[-1.3, 0.3, 0.72, 1.3], [0.2, -0.3, 0.95, 1.9], [1.45, 0.4, 0.66, 1.1], [-0.4, 1.3, 0.8, 1.5]]) {
      const y = 10.5 - (x * x + z * z) * 0.2
      c.add(worm([[x, y - 0.4, z], [x * 1.06, y + h, z]], [0.15, 0.11], { sides: 7, steps: 2 }), paint('#5a4038'))
      c.add([blob(x * 1.08, y + h + r * 0.5, z, r, 1.02), blob(x * 1.08 - r * 0.6, y + h + r * 0.1, z - 0.1, r * 0.66), blob(x * 1.08 + r * 0.62, y + h + r * 0.2, z - 0.1, r * 0.62)], g).add([blob(x * 1.08 - r * 0.15, y + h + r * 1.05, z - 0.15, r * 0.6)], l)
    }
  })
  let glow: ((c: T.Camera) => void) | null = null
  if (lamp) {
    const [x, y, z] = right
    build(root, (m) => m.arch(x, y - 0.62, z, 0.62, 0.11, INK, 0, 1).can(x, y - 1.9, z, 1.05, 0.7, INK, 0.3, 12).can(x, y - 4, z, 1.05, 0.34, INK, 1.05, 12).shine(x, y - 3.7, z, 1.45, 1.8, 1.45, WARM).each(4, (i) => { const [a, b] = [i % 2 ? 0.76 : -0.76, i > 1 ? 0.76 : -0.76]; m.bar([x + a, y - 3.8, z + b], [x + a, y - 1.8, z + b], 0.14, INK) }))
    glow = halo(root, [x, y - 2.8, z], 3.6, '#ffc860', 0.26)
    const light = new T.PointLight('#ffcf7a', 58 * k * k, 26 * k, 1.5)
    light.position.set(x - 1.4, y - 2.6, z - 2.6)
    root.add(light)
  }
  return { root, glow: (c: T.Camera) => glow?.(c) }
}
