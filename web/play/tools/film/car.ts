/**
 * Fourth Car, for the comics (docs/comics/the-nine.md): an elevator that has gone out for a walk. It has no face. What it has is two doors, a
 * half moon over them with the number in it, that is more or less bright, a piece of cable on its roof that hangs or doesn't, and how high it hovers. That has to do.
 */
import * as T from 'three'
import { worm } from '@/engine/paint/clay'
import { paint } from '@/scene/people/species/kit'
import type { Mark } from '@/scene/kit/marks'
import { carMarks, D, H, sitting, W } from '@/game/places/tellers'
import { build, flat, halo, type Panel, lens, stage } from './scarf'
import { soft } from './hands'
import type { V } from './studio'

const [BRASS, INK, CREAM, WOOD, WARM] = ['#e0a93a', '#2b2438', '#fff3dc', '#b8784f', '#ffd98a']
export type Mood = { /** How far its doors are open, from 0 to 1. */ open?: number; floor?: string; /** From 0, out, to 2, as bright as it gets. */ lamp?: number; /** Leans to a side, and forward. */ tilt?: number; nod?: number; /** The end of its cable: up like a tail, or hanging. */ cable?: 'up' | 'down' | 'rest'; /** What can be seen in its windows. */ glass?: string; size?: number; /** Without the light in there. */ dark?: boolean }
/** Its foot is at `at`, with the doors towards +z. */
export function car(scene: T.Object3D, at: V, turn = 0, { open = 0, floor = '4', lamp = 1, tilt = 0, nod = 0, cable = 'rest', glass = '#ffe2a4', size = 1, dark = false }: Mood = {}) {
  const g = new T.Group()
  g.position.set(...at)
  g.rotation.set(nod, turn, tilt, 'YXZ')
  g.scale.setScalar(size)
  scene.add(g)
  const z = D / 2
  build(g, (m) => {
    carMarks(m, { open, floor, glass, dark, mood: lamp })
  })
  const way: V[] = cable === 'up' ? [[0, H + 2.6, 0], [0.2, H + 4.0, 0], [1.1, H + 5.3, 0], [2.4, H + 5.6, 0.2]] : cable === 'down' ? [[0, H + 2.6, 0], [-0.4, H + 3.4, 0], [-2.2, H + 2.9, 0.2], [-4.7, H + 0.7, 0.4], [-5.1, H - 1.8, 0.5]] : [[0, H + 2.6, 0], [-0.1, H + 3.8, 0], [-1.2, H + 4.5, 0], [-2.9, H + 3.6, 0.2], [-4.2, H + 1.8, 0.3]]
  const end = way.at(-1)!
  const last = new T.Vector3(...end).sub(new T.Vector3(...way.at(-2)!)).normalize()
  soft(g, (c) => { c.add(worm(way, [0.17, 0.17, 0.17], { sides: 8, steps: 30 }), paint('#8a8296')); for (const [a, b] of [[0.3, 0.1], [-0.28, 0.2], [0.05, -0.32]]) c.add(worm([end, [end[0] + last.x * 0.5 + a, end[1] + last.y * 0.5 + b, end[2] + a], [end[0] + last.x + a * 2, end[1] + last.y + b * 2, end[2] + b]], [0.08, 0.06, 0.02], { sides: 5, steps: 8 }), paint('#b9b2c4')) })
  const s = Math.max(0, lamp)
  const rings = s ? halo(g, [0, H - 1.0, z + 0.4], s > 1.5 ? 6.4 : 4.2, '#ffd060', s > 1.5 ? 0.3 : 0.14) : null
  g.updateMatrixWorld(true)
  const q = new T.Quaternion()
  return { root: g, see: (camera: T.Camera) => { rings?.({ quaternion: q.copy(g.quaternion).invert().multiply(camera.quaternion) } as unknown as T.Camera) } }
}
/** Its shadow, when the light doesn't make one: it never touches the ground. */
export const under = (scene: T.Object3D, x: number, z: number, y = 0.03, much = 0.3) => { const o = new T.Mesh(new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(W * 0.62, 1, D * 0.6), flat('#2b1c48', much)); o.position.set(x, y, z); scene.add(o) }
/** The buttons, on a wall that looks to +z. Next to the third there is a scratch. */
export const buttons = (m: Mark, x: number, y: number, z: number, k = 1, lit = -1) => {
  m.box(x, y, z, 3.0 * k, 8.4 * k, 0.24 * k, '#d8b46a', true)
  for (const s of [-1, 1]) for (const t of [0.35, 8.0]) m.orb(x + s * 1.25 * k, y + t * k, z + 0.13 * k, 0.09 * k, INK, 1, 0.5)
  m.each(7, (i) => { const [bx, by] = [x - 0.55 * k, y + (0.95 + i * 1.08) * k]; m.orb(bx, by, z + 0.16 * k, 0.44 * k, i === lit ? '#ffb84a' : CREAM, 1, 0.42); m.word(String(i + 1), x + 0.55 * k, by + 0.32 * k, z + 0.2 * k, 0.66 * k, INK) })
  // somebody has once tried to get out with a key
  const at = y + (0.95 + 2 * 1.08) * k
  m.bar([x - 1.35 * k, at + 0.62 * k, z + 0.17 * k], [x + 0.05 * k, at + 0.45 * k, z + 0.17 * k], 0.07 * k, WOOD).bar([x - 1.2 * k, at + 0.68 * k, z + 0.17 * k], [x - 0.5 * k, at + 0.36 * k, z + 0.17 * k], 0.05 * k, WOOD)
}
/** In there, from where the doors are: the back wall is at z -3, the ceiling at 12.4. night: only a jar is on. */
export function inside(m: Mark, { night = false, slant = 0 } = {}) {
  const [wall, side, strip] = night ? ['#8a5f58', '#7a5252', '#6a4650'] : ['#d29a68', '#c48a5c', '#a86c46']
  m.box(0, -0.4, 0, 12, 0.4, 14, night ? '#5a3f50' : '#8c4a4a', true).box(0, 12.4, 0, 12, 0.4, 14, night ? '#5a4454' : '#e8cfa4', true)
  m.box(0, 0, -3.4, 12, 12.4, 0.4, wall, true)
  for (const s of [-1, 1]) m.box(s * (5.4 + slant), 0, 1, 0.4, 12.4, 9, side, true).box(s * 5.15, 4.3, 0.8, 0.22, 0.3, 7.4, BRASS, true)
  m.each(5, (i) => m.box(-4.4 + i * 2.2, 0.8, -3.16, 0.16, 11.2, 0.1, strip, true)).box(0, 0, -3.1, 12, 0.8, 0.3, strip, true).box(0, 4.3, -2.9, 10.6, 0.3, 0.24, BRASS, true)
  if (!night) m.shine(0, 12.2, -0.4, 5, 0.22, 3, '#fff2c8'); else m.box(0, 12.2, -0.4, 5, 0.22, 3, '#8a7a88', true)
}
export const WARMTH = WARM
/** To look at after changing it. Not for any page. */
export const CAR: Record<string, Panel> = {
  car: { size: [1600, 900], share: 0.7, make: () => {
    const { scene } = stage({ sky: ['#ffd98f', '#ffd98f'], sun: '#fff0cc', way: [-0.55, 0.85, 0.75], power: 0.8, over: '#fffaf0', under: '#d8a878', much: 0.86, shade: 30 })
    build(scene, (m) => m.box(0, -1, 0, 90, 1, 40, '#e8a85a', true))
    const all = [car(scene, [-11, 0.8, 0], 0.35), car(scene, [0, 0.8, 0], -0.2, { open: 1, lamp: 2, cable: 'up' }), car(scene, [11, 0.8, 0], -0.5, { lamp: 0, cable: 'down', floor: '61', tilt: 0.05 })]
    const camera = lens(32, [0, 9, 42], [0, 7, 0])
    return { scene, camera, reach: 120, who: all.map((o) => o.root), tick: () => { for (const o of all) o.see(camera) } }
  } },
  one: { size: [1100, 1000], share: 0.7, make: () => {
    const { scene } = stage({ sky: ['#8fc8e8', '#e4f2dc'], sun: '#fff0cc', way: [-0.55, 0.85, 0.75], power: 0.9, over: '#fffaf0', under: '#8aa86a', much: 0.86, shade: 30 })
    build(scene, (m) => m.box(0, -1, 0, 90, 1, 60, '#8fae5a', true))
    const o = build(scene, sitting, [0, 0, 0], -0.35)
    return { scene, camera: lens(34, [4, 13, 44], [0, 9.6, 0]), reach: 120, who: [o], tick: () => {} }
  } },
}
