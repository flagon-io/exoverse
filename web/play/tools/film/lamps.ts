/**
 * The pictures of "Nine Lamps, Out". The script is docs/comics/the-nine.md, and what is said is in content/comics/nine-lamps-out/issue.json.
 * One room, one stove, one gallery with nine lamps, and the valley that one sees from it: that one is along the foot of every page but one.
 */
import * as T from 'three'
import { paint, worm } from '@/scene/people/species/kit'
import type { Mark } from '@/scene/kit/marks'
import type { Feeling } from '@/rules/people/faces'
import { dice } from '@/rules/base/rough'
import { sheet, writing } from './after'
import { cast, floor as ground, hills } from './ages'
import { fairway } from './fairway'
import { type Dressed, grab, hand, soft } from './hands'
import { GRAVEL } from './landing'
import { type Actor, actor, type Air, build, flat, halo, lens, near, type Panel, stage, v } from './scarf'
import { cottage, door, spoon } from './quick'
import { flame, shot } from './scenery'
import type { V } from './studio'

const [INK, CREAM, PAPER, RED, WOOD, DARKWOOD, BRASS, WHITE, WARM, TIN] = ['#2b2438', '#fff6e0', '#fdf0d2', '#d8352f', '#9a6a4a', '#5f4040', '#e0a93a', '#ffffff', '#ffd98a', '#c3ccd4']
const [COAT, HEM, FUR, LUMMS] = ['#5f7fa8', '#46618a', '#a89aa6', '#ecd6ae']
const COLD: Air = { sky: ['#0d1233', '#121a44', '#192558', '#22336c', '#2e4480'], sun: '#a9c0ff', way: [-0.45, 0.75, 0.6], power: 0.62, over: '#8fa4f0', under: '#34406e', much: 0.6, stars: 240, shade: 60 }
const INSIDE: Air = { sky: ['#4a3a52', '#4a3a52'], sun: '#ffd8a0', way: [-0.55, 0.85, 0.7], power: 0.62, over: '#ddc0dc', under: '#6a4650', much: 0.6, shade: 34 }
const DARK: Air = { ...INSIDE, sky: ['#262442', '#262442'], sun: '#a8bcff', way: [0.45, 0.8, 0.5], power: 0.34, over: '#98a4e0', under: '#3a3452', much: 0.46 }
const GRAY: Air = { sky: ['#8a98b4', '#9aa8c0', '#acb8cc', '#c0cad8', '#d4dbe4'], sun: '#f0f4ff', way: [-0.4, 0.85, 0.5], power: 0.6, over: '#e4ecfa', under: '#8a94ac', much: 0.8, shade: 60 }

// ---------- the two ----------
type Arm = { /** Where the elbow goes, if not where it goes by itself. */ elbow?: V } & ({ at: V; does?: 'rest' | 'open' | 'point' | 'flat' | 'fist'; to?: V; palm?: V } | { on: V; along: V; to?: V; palm: V; grip: 'hold' | 'pinch' | 'key' })
type How = { left?: Arm; right?: Arm; feel?: Feeling; look?: V; turn?: number; lean?: number; talk?: boolean; /** How many sleeves the coat still has. */ sleeves?: number }
/** Whoever it is, their large hands are where one puts them, from the feet, with the front at -z. */
type Kind = { shape: 'moth' | 'beetle' | 'lizard'; skin: string; wear: string; kind: string; size: number; shoulder: V; /** What the arms are made of. */ arm: string; paw: string; big: number }
const KINDS = {
  moreth: { shape: 'moth', skin: FUR, wear: COAT, kind: 'adult', size: 1.12, shoulder: [0.56, 3.3, -0.06], arm: FUR, paw: '#7d717c', big: 0.6 },
  lumm: { shape: 'moth', skin: LUMMS, wear: '#d8743a', kind: 'child', size: 0.86, shoulder: [0.56, 3.3, -0.06], arm: LUMMS, paw: '#b89c78', big: 0.56 },
  osk: { shape: 'beetle', skin: '#c8402f', wear: '#e8b23a', kind: 'foreman', size: 1.1, shoulder: [1.4, 3.5, -0.15], arm: '#6a4a48', paw: '#8a6560', big: 0.72 },
  second: { shape: 'beetle', skin: '#2f9a80', wear: '#7a5a3a', kind: 'adult', size: 1.04, shoulder: [1.24, 3.5, -0.15], arm: '#46655c', paw: '#5f8478', big: 0.72 },
  third: { shape: 'beetle', skin: '#3a62b8', wear: '#efdcb4', kind: 'adult', size: 1.06, shoulder: [1.24, 3.5, -0.15], arm: '#4a5680', paw: '#6474a4', big: 0.72 },
  fourth: { shape: 'beetle', skin: '#e89a2c', wear: '#3a4660', kind: 'adult', size: 1, shoulder: [1.24, 3.5, -0.15], arm: '#7a5c42', paw: '#9a7856', big: 0.72 },
  messenger: { shape: 'lizard', skin: '#5a9a9a', wear: '#b8472f', kind: 'adult', size: 1.05, shoulder: [0.58, 3.3, -0.06], arm: '#8a5a8a', paw: '#5a9a9a', big: 0.62 },
  nurse: { shape: 'lizard', skin: '#d9b88a', wear: '#e8d8b0', kind: 'adult', size: 1.05, shoulder: [0.58, 3.3, -0.06], arm: '#e8d8b0', paw: '#d9b88a', big: 0.62 },
  // three who come through a portal by day, in "Half a Scarf"
  baker: { shape: 'moth', skin: '#e8b98c', wear: '#fff2dc', kind: 'adult', size: 1.05, shoulder: [0.56, 3.3, -0.06], arm: '#fff2dc', paw: '#e8b98c', big: 0.58 },
  doctor: { shape: 'lizard', skin: '#6aa86a', wear: '#ffffff', kind: 'adult', size: 1.08, shoulder: [0.58, 3.3, -0.06], arm: '#ffffff', paw: '#6aa86a', big: 0.62 },
  porter: { shape: 'beetle', skin: '#c8602f', wear: '#e8b23a', kind: 'adult', size: 1.02, shoulder: [1.24, 3.5, -0.15], arm: '#7a4a38', paw: '#9a6650', big: 0.72 },
} satisfies Record<string, Kind>
export function body(scene: T.Object3D, who: keyof typeof KINDS, at: V, how: How = {}) {
  const { shape, skin, wear, kind, size, shoulder, arm: limb, paw, big }: Kind = KINDS[who]
  const m = who === 'moreth'
  const { left, right, feel = 'neutral', look, turn = 0, lean = 0, talk = false, sleeves = 0 } = how
  const a: Actor = actor(shape, skin, wear, kind, size)
  a.at(...at, turn)
  a.root.rotation.set(-lean, turn, 0, 'YXZ')
  a.root.traverse((c) => { const [x, y] = [Math.abs(c.position.x), c.position.y]; if (shape === 'beetle' ? x > 1.1 && x < 1.5 && Math.abs(y - 3.45) < 1e-3 : Math.abs(x - 0.6) < 1e-3 && Math.abs(y - 3.25) < 1e-3) c.visible = false })
  scene.add(a.root)
  const colors: Dressed = [paw, limb, limb]
  const thick = shape === 'beetle' ? 1.25 : 1
  for (const [k, given] of [[-1, left], [1, right]] as const) {
    const arm: Arm = given ?? { at: [k * (shoulder[0] + 0.64), 1.9, -0.55] }
    const from: V = [k * shoulder[0], shoulder[1], shoulder[2]]
    const end = 'at' in arm ? arm.at : arm.on
    const elbow: V = arm.elbow ?? [(from[0] + end[0]) / 2 + k * 0.34, (from[1] + end[1]) / 2 - 0.3, (from[2] + end[2]) / 2 + 0.2]
    if ('at' in arm) hand(a.root, { pose: arm.does ?? 'rest', at: arm.at, to: arm.to ?? v(arm.at).sub(v(elbow)).toArray() as V, palm: arm.palm ?? [-k, 0, 0], side: k, from: elbow, size: big, colors, bare: true })
    else grab(a.root, { pose: arm.grip, on: arm.on, along: arm.along, to: arm.to, palm: arm.palm, side: k, from: elbow, size: big, colors, bare: true })
    const sleeved = m ? sleeves > (k > 0 ? 0 : 1) : who !== 'lumm' && shape === 'lizard'
    const wrist = v(end).lerp(v(elbow), 'at' in arm ? 0.08 : 0.3).toArray() as V
    soft(a.root, (c) => {
      c.add(worm([from, elbow, wrist], [0.21 * thick, 0.19 * thick, 0.16 * thick], { sides: 12, steps: 14 }), paint(sleeved && m ? COAT : limb))
      if (sleeved) c.add(worm([v(wrist).lerp(v(elbow), 0.2).toArray() as V, wrist], [0.24, 0.25], { sides: 12, steps: 2 }), paint(m ? HEM : wear))
      // what is left of a sleeve that somebody has eaten
      else if (m) for (let i = 0; i < 5; i++) c.add(worm([[from[0] + k * 0.02, from[1] - 0.1, from[2]], [from[0] + k * 0.3, from[1] - 0.2 - (i % 2) * 0.1, from[2] - 0.2 + i * 0.1]], [0.13, 0.03], { sides: 5, steps: 2 }), paint(HEM))
    })
  }
  // the coat of the station is longer than anybody who has ever had it on
  if (m) soft(a.root, (c) => c.add([new T.CylinderGeometry(0.82, 1.08, 1.5, 26, 1, true).translate(0, 1.35, 0.06), new T.CylinderGeometry(1.0, 0.76, 1.4, 26, 1, true).scale(0.98, 1, 0.98).translate(0, 1.35, 0.06)], paint(COAT)).add(new T.TorusGeometry(1.07, 0.07, 8, 30).rotateX(Math.PI / 2).translate(0, 0.62, 0.06), paint(HEM)))
  // knitted, and too large
  if (who === 'lumm') soft(a.root, (c) => c.add(new T.CylinderGeometry(0.56, 0.82, 1.7, 26).translate(0, 2.55, 0.05), paint('#d8743a')).add(new T.TorusGeometry(0.8, 0.1, 8, 30).rotateX(Math.PI / 2).translate(0, 1.72, 0.05), paint('#f0a050')))
  a.root.traverse((c) => { if (c instanceof T.Mesh) c.castShadow = c.receiveShadow = !(c.material as T.Material).transparent })
  a.face(feel, look)
  return Object.assign(a, { tick: (s: number) => a.live(s, { talk }) })
}
type Who = ReturnType<typeof body>
/** A spot in the scene, for somebody who stands at `at`. */
const into = (who: keyof typeof KINDS, at: V, turn: number, p: V): V => v(p).sub(v(at)).applyAxisAngle(v([0, 1, 0]), -turn).multiplyScalar(1 / KINDS[who].size).toArray() as V

// ---------- the valley ----------
const VILLAGES = [-52, -40.5, -29, -17.5, -6, 5.5, 22, 34, 46]
type Valley = { /** Which of them are lit, from 1 to 9. */ lit?: number[]; candle?: boolean; held?: boolean; day?: boolean; /** The lamps on the rest of the path. */ beyond?: boolean; late?: boolean; houses?: boolean }
const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9]
const crooked = (m: Mark, x: number, y: number, z: number, k = 1, color = INK) => m.bar([x, y - 0.4 * k, z], [x + 0.7 * k, y + 2.2 * k, z], 1.0 * k, color).bar([x + 0.7 * k, y + 2.1 * k, z], [x - 0.5 * k, y + 4.4 * k, z], 0.8 * k, color).bar([x - 0.5 * k, y + 4.3 * k, z], [x + 1.6 * k, y + 6.4 * k, z], 0.6 * k, color).bar([x + 1.6 * k, y + 6.3 * k, z], [x + 4.0 * k, y + 6.9 * k, z], 0.4 * k, color).bar([x + 0.4 * k, y + 5.2 * k, z], [x - 1.5 * k, y + 7.3 * k, z], 0.4 * k, color).bar([x - 0.3 * k, y + 3.6 * k, z], [x - 2.7 * k, y + 5.1 * k, z], 0.42 * k, color).bar([x + 2.6 * k, y + 6.6 * k, z], [x + 3.4 * k, y + 8.0 * k, z], 0.28 * k, color).bar([x - 1.7 * k, y + 4.5 * k, z], [x - 2.6 * k, y + 6.4 * k, z], 0.26 * k, color)
const gate = (m: Mark, x: number, y: number, z: number, k = 1, color = '#4a3a4e') => { for (const s of [-1, 1]) m.box(x + s * 2.1 * k, y - 0.5 * k, z, 0.8 * k, 6.4 * k, 0.8 * k, color, true).box(x + s * 2.1 * k, y + 5.9 * k, z, 1.2 * k, 0.4 * k, 1.2 * k, WHITE, true); m.box(x, y + 5.0 * k, z, 6 * k, 0.6 * k, 0.6 * k, color, true).each(4, (i) => m.box(x - 1.3 * k + i * 0.86 * k, y + 0.6 * k, z, 0.3 * k, 2.9 * k, 0.3 * k, color, true)).bar([x - 1.6 * k, y + 1.1 * k, z], [x + 1.6 * k, y + 3.0 * k, z], 0.3 * k, color) }
/** Always the same one, down to the last hill. The tree is on the left, the gate on the right. */
function valley(root: T.Object3D, { lit = [], candle = false, held = false, day = false, beyond = false, late = false, houses = true }: Valley = {}) {
  const [far, mid, land, fore] = day ? ['#b4c0d4', '#ccd6e4', '#e6ecf6', '#f4f7fd'] : ['#23346a', '#2b3f78', '#3d558e', '#344a80']
  const g = new T.Group()
  root.add(g)
  build(g, (m) => {
    for (const [x, r] of [[-70, 34], [-24, 42], [24, 36], [70, 40]] as const) m.orb(x, -8, -60, r, far, 0.5, 0.3)
    for (const [x, r] of [[-44, 30], [4, 34], [48, 28]] as const) m.orb(x, -7, -34, r, mid, 0.42, 0.3)
    m.box(0, -20, -6, 400, 20, 30, land, true)
    m.orb(-67, -4, -6, 15, land, 0.6, 0.6).orb(67, -4, -6, 15, land, 0.6, 0.6)
    m.box(0, -20, 14, 400, 18.4, 8, fore, true)
    crooked(m, -67, 4.8, -5, 1, day ? INK : '#b4c2ec')
    gate(m, 67, 4.8, -5, 1, day ? '#5a4a5c' : '#a99ac4')
  })
  const see: ReturnType<typeof halo>[] = []
  VILLAGES.forEach((x, i) => {
    const on = lit.includes(i + 1)
    const [up, big] = [held ? 5.4 : 0, late && on ? 1.35 : 1]
    if (on && houses) build(g, (m) => {
      const roof = '#9fb4e0'
      for (const [dx, w, h] of [[-2.5, 2.3, 1.7], [2.3, 2.6, 1.5 + (i % 3) * 0.5], ...(i % 2 ? [[4.7, 1.8, 1.3]] : [[-4.6, 1.8, 1.4]])]) m.box(x + dx, 0, -2, w, h, 2, '#4a4676', true).cut([[x + dx - w * 0.64, h], [x + dx + w * 0.64, h], [x + dx, h + 1.5]], -2, 2.3, roof).shine(x + dx, 0.45, -0.9, 0.5, 0.65, 0.1, '#ffc060')
      m.bar([x, 0, 0], [x, 5.0 + up, 0], 0.34, INK).bar([x - 0.7, 5.0 + up, 0], [x + 0.7, 5.0 + up, 0], 0.26, INK).can(x, 5.1 + up, 0, 0.75, 0.3, INK, 0.75, 10).glow(x, 6.2 + up, 0.1, 0.86 * big, '#fff0b8').can(x, 7.0 + up, 0, 0.9, 0.6, INK, 0.1, 10)
    })
    if (on) { see.push(halo(g, [x, 6.2 + up, 0.8], (held ? 4.4 : 3.6) * big, '#ffcf6a', 0.26)); if (late) see.push(halo(g, [x, 6.2, 0.9], 6.4, '#ffcf6a', 0.14)) }
    if (candle && i === 3) { build(g, (m) => m.shine(x - 2.5, 0.35, -0.6, 0.8, 1.0, 0.1, '#ffc060')); see.push(halo(g, [x - 2.5, 0.85, 0.2], 1.5, '#ffb84a', 0.3)) }
  })
  if (beyond) for (const x of [-79.4, -75, 75, 79.4, -84, 84]) { const y = Math.max(0, 5 - (Math.abs(x) - 67) * 0.62); build(g, (m) => m.bar([x, y - 1, -2], [x, y + 5.0, -2], 0.34, INK).can(x, y + 5.1, -2, 0.75, 0.3, INK, 0.75, 10).glow(x, y + 6.2, -1.9, 0.9, '#fff0b8').can(x, y + 7.0, -2, 0.9, 0.6, INK, 0.1, 10)); see.push(halo(g, [x, y + 6.2, 0], 3.6, '#ffcf6a', 0.26)) }
  return { root: g, see: (c: T.Camera) => { for (const f of see) f(c) } }
}
/** Along the foot of a page. */
const strip = (how: Valley): Panel => ({ size: [2700, 300], share: 1, make: () => {
  const { scene } = stage({ ...(how.day ? GRAY : COLD), way: [-0.4, 0.6, 0.8], shade: 110 })
  ;(how.day ? ['#a4b2ca', '#b8c4d8', '#ccd6e4'] : ['#10173c', '#16204c', '#1e2b5e']).forEach((c, i) => { const o = new T.Mesh(new T.PlaneGeometry(400, 60), flat(c)); o.position.set(0, 41 - i * 6 , -90 + i * 0.5); scene.add(o) })
  const roll = dice(5)
  if (!how.day) near(scene, (m) => m.each(70, () => m.glow(-80 + roll() * 160, 12.4 + roll() * 6, -80, 0.07 + roll() * 0.1, '#dfe6ff')))
  const g = valley(scene, how)
  const camera = lens(3.42, [0, 24, 298], [0, 6.6, 0])
  return shot(scene, camera, [], [], () => g.see(camera))
} })

// ---------- the station ----------
/** One of the nine. It hangs from its ring, and that is at the point given. */
const lamp = (m: Mark, x: number, y: number, z: number, on = true, k = 1) => { m.arch(x, y - 0.3 * k, z, 0.3 * k, 0.08 * k, BRASS, 0, 1).can(x, y - 1.1 * k, z, 0.78 * k, 0.55 * k, BRASS, 0.14 * k, 14).can(x, y - 2.5 * k, z, 0.56 * k, 1.4 * k, on ? '#fff0b8' : '#8fa0b8', 0.56 * k, 12).can(x, y - 2.8 * k, z, 0.78 * k, 0.32 * k, BRASS, 0.74 * k, 14); if (on) m.glow(x, y - 1.8 * k, z, 0.62 * k, '#fff4c4', 1.1); m.each(4, (i) => { const a = i * 1.571 + 0.785; m.bar([x + Math.cos(a) * 0.6 * k, y - 2.5 * k, z + Math.sin(a) * 0.6 * k], [x + Math.cos(a) * 0.6 * k, y - 1.1 * k, z + Math.sin(a) * 0.6 * k], 0.08 * k, BRASS) }) }
/** The gallery, seen from outside: a wall, a door, a beam with nine hooks, and a rail that is only there when one asks for it. */
const HOOK = (i: number) => -16 + i * 4
function gallery({ lit = ALL, hung = ALL, rail = true, warm = true, air = COLD }: { lit?: number[]; hung?: number[]; rail?: boolean; warm?: boolean; air?: Air } = {}) {
  const { scene } = stage(air)
  const day = air !== COLD
  ground(scene, day ? '#eef2fa' : '#4a62a0', -9)
  build(scene, (m) => {
    m.each(24, (i) => m.box(-34.5 + i * 3, -0.5, 1, 2.94, 0.5, 9, i % 2 ? '#8a6858' : '#947060', true)).box(0, -0.02, 4.4, 72, 0.3, 1.2, WHITE, true)
    m.box(0, 0, -4.4, 72, 14, 1.6, '#7a5a68', true).each(9, (i) => m.box(0, 0.8 + i * 1.5, -3.55, 72, 0.12, 0.1, '#64485a', true))
    m.box(-9.6, 0, -3.5, 4.4, 8.4, 0.3, INK, true).box(-9.6, 0, -3.3, 3.7, 7.9, 0.3, '#8a4a3e', true).orb(-8.2, 3.8, -3.0, 0.2, BRASS)
    for (const x of [2, 13]) { m.box(x, 3.0, -3.5, 5.6, 4.6, 0.3, INK, true); if (warm) m.shine(x, 3.3, -3.3, 4.9, 4.0, 0.2, WARM); else m.box(x, 3.3, -3.3, 4.9, 4.0, 0.2, '#35406a', true); m.box(x, 3.3, -3.1, 0.2, 4.0, 0.2, INK, true).box(x, 2.7, -3.0, 6, 0.4, 0.9, WHITE, true) }
    m.box(0, 9.6, 2.4, 44, 0.7, 0.7, DARKWOOD, true).box(0, 10.3, 2.4, 44, 0.4, 1.0, WHITE, true).box(0, 13.4, -1, 76, 0.7, 9, WHITE, true)
    for (const x of [-21.4, 21.4]) m.box(x, 0, 2.4, 0.8, 9.8, 0.8, DARKWOOD, true)
    m.each(9, (i) => { const hook = hung.length ? INK : BRASS; const k = hung.length ? 1 : 1.7; m.bar([HOOK(i), 9.7, 2.5], [HOOK(i), 9.0, 2.5], 0.14 * k, hook).arch(HOOK(i) + 0.2 * k, 9.0, 2.5, 0.2 * k, 0.13 * k, hook, 1, 2); if (hung.includes(i + 1)) lamp(m, HOOK(i), 9.2, 2.4, lit.includes(i + 1)) })
    if (rail) m.box(0, 2.7, 4.6, 72, 0.4, 0.5, DARKWOOD, true).box(0, 3.1, 4.6, 72, 0.22, 0.7, WHITE, true).each(37, (i) => m.box(-36 + i * 2, 0, 4.6, 0.24, 2.7, 0.24, DARKWOOD, true))
  })
  const see = lit.filter((i) => hung.includes(i)).map((i) => halo(scene, [HOOK(i - 1), 7.4, 3.2], 2.5, '#ffcf6a', 0.2))
  return { scene, see: (c: T.Camera) => { for (const f of see) f(c) } }
}
/** Inside. The back wall is at z -8. From the left to the right: the stove, the large window with a sill, and the door. */
const [SILL, BENCH] = [4.0, 1.7]
type Room = { air?: Air; fire?: boolean; view?: Valley | 'glow' | 'dawn'; clock?: number | null; board?: boolean; ajar?: boolean; table?: boolean }
function station({ air = INSIDE, fire = true, view = { lit: ALL }, clock: time = null, board = false, ajar = false, table = false }: Room = {}) {
  const { scene } = stage(air)
  const dark = air === DARK
  const how: Valley = typeof view === 'string' ? {} : view
  const sky = new T.Mesh(new T.PlaneGeometry(200, 90), flat(how.day ? '#b8c4d8' : view === 'dawn' ? '#e8a08a' : '#16204c')); sky.position.set(0, 20, -60); scene.add(sky)
  if (view === 'dawn' || view === 'glow') for (const [i, c] of (view === 'dawn' ? ['#f0b48a', '#f8d0a0'] : ['#1f3a86', '#2f62c8', '#5fb2ff']).entries()) { const o = new T.Mesh(new T.PlaneGeometry(200, 12), flat(c)); o.position.set(0, 10.4 - i * 2.2, -59 + i * 0.2); scene.add(o) }
  const land = valley(scene, how)
  land.root.scale.setScalar(0.165); land.root.position.set(1, 6.7, -30)
  const wall = new T.Shape([[-40, 0], [40, 0], [40, 18], [-40, 18]].map(([x, y]) => new T.Vector2(x, y)))
  wall.holes.push(new T.Path([[-7, SILL + 0.3], [-7, 10.6], [9, 10.6], [9, SILL + 0.3]].map(([x, y]) => new T.Vector2(x, y))))
  soft(scene, (c) => c.add([new T.ExtrudeGeometry(wall, { depth: 0.8, bevelEnabled: false }).translate(0, 0, -8.8)], paint(dark ? '#7a6484' : '#a87a6a')))
  build(scene, (m) => {
    m.each(28, (i) => m.box(-40.5 + i * 3, -0.4, 4, 2.94, 0.4, 28, i % 2 ? '#8a6048' : '#946a50', true)).box(0, 0.02, 1, 16, 0.06, 9, '#7a3f52', true).box(0, 0.05, 1, 14.8, 0.06, 7.8, '#94506a', true)
    m.each(9, (i) => m.box(-28 + i * 8, 11.4, -7.8, 7.94, 0.3, 0.4, DARKWOOD, true))
    // the window, and what stands under it
    for (const x of [-7, 1, 9]) m.box(x, SILL, -7.9, 0.46, 6.8, 0.5, DARKWOOD, true)
    m.box(1, 10.5, -7.9, 16.6, 0.46, 0.5, DARKWOOD, true).box(1, SILL, -7.2, 17.4, 0.36, 2.4, WOOD, true).box(1, SILL + 0.36, -8.7, 16, 0.26, 0.6, WHITE, true).box(1, BENCH - 0.3, -6.2, 13, 0.3, 2.2, WOOD, true)
    for (const x of [-4.6, 6.6]) m.box(x, 0, -6.2, 0.5, BENCH - 0.3, 1.8, DARKWOOD, true)
    // the stove
    m.can(-14, 0.7, -5.4, 2.3, 5.2, '#4a4458', 2.1, 20).can(-14, 5.9, -5.4, 2.6, 0.4, INK, 2.6, 20).can(-14, 6.3, -5.4, 0.6, 12, '#4a4458', 0.6, 12)
    for (const x of [-15.4, -12.6]) m.box(x, 0, -4.6, 0.4, 0.8, 0.4, INK, true)
    if (fire) m.box(-14, 2.0, -3.25, 2.3, 1.7, 0.3, INK, true).shine(-14, 2.2, -3.1, 1.8, 1.3, 0.2, '#ff9a3a'); else m.box(-14, 2.0, -3.25, 2.3, 1.7, 0.3, INK, true)
    m.can(-14, 6.3, -4.2, 0.9, 1.0, '#8a4a3e', 0.6, 14).bar([-13.2, 6.9, -4.2], [-12.4, 7.3, -4.2], 0.2, '#8a4a3e')
    // the door
    m.box(16, 0, -7.9, 6.2, 9.8, 0.4, INK, true)
    if (!ajar) m.box(16, 0, -7.7, 5.4, 9.3, 0.4, '#8a4a3e', true).orb(14, 4.4, -7.3, 0.26, BRASS); else m.box(16, 0, -7.65, 5.4, 9.3, 0.1, '#16204c', true)
    if (table) { m.box(0, 2.9, 2.2, 8, 0.34, 4, WOOD, true); for (const x of [-3.5, 3.5]) for (const z of [0.6, 3.8]) m.box(x, 0, z, 0.4, 2.9, 0.4, DARKWOOD, true) }
  })
  if (board) draughts(scene, [-3.2, SILL + 0.36, -6.9], 0.32)
  if (time !== null) clock(scene, [12, 9.2, -7.7], 1.35, time)
  const glow = new T.PointLight(fire ? '#ffb060' : '#000', fire ? 60 : 0, 26, 1.5)
  glow.position.set(-11, 4, 0)
  scene.add(glow)
  const see = halo(scene, [-14, 2.8, -2.6], 3.2, '#ff9a3a', fire ? 0.2 : 0)
  return { scene, see: (c: T.Camera) => { land.see(c); if (fire) see(c) } }
}
const clock = (scene: T.Object3D, at: V, r: number, time: number) => build(scene, (m) => {
  const round = (k: number) => Array.from({ length: 32 }, (_, i): [number, number] => [Math.cos((i / 32) * 6.2832) * r * k, Math.sin((i / 32) * 6.2832) * r * k])
  m.cut(round(1.16), 0, 0.3 * r, BRASS).cut(round(0.98), 0.14 * r, 0.1 * r, '#fffaf0').each(12, (i) => { const a = (i / 12) * Math.PI * 2; m.bar([Math.sin(a) * r * 0.76, Math.cos(a) * r * 0.76, 0.22 * r], [Math.sin(a) * r * 0.9, Math.cos(a) * r * 0.9, 0.22 * r], r * (i % 3 ? 0.04 : 0.08), INK) })
  const [h, l] = [(time / 12) * Math.PI * 2, (time % 1) * Math.PI * 2]
  m.bar([0, 0, 0.26 * r], [Math.sin(h) * r * 0.48, Math.cos(h) * r * 0.48, 0.26 * r], r * 0.12, INK).bar([0, 0, 0.3 * r], [Math.sin(l) * r * 0.74, Math.cos(l) * r * 0.74, 0.3 * r], r * 0.08, RED)
}, at)
/** The board, and how the game stands. Each square is one wide. after: whether the baker has made the good one. */
const DARKS: [number, number][] = [[1, 1], [3, 1], [2, 2], [5, 1], [4, 2]]
const PALES: [number, number][] = [[4, 6], [6, 6], [1, 5], [3, 5], [5, 5]]
const square = (x: number, z: number): V => [x - 3.5, 0.3, z - 3.5]
const piece = (m: Mark, [x, y, z]: V, color: string) => m.can(x, y, z, 0.4, 0.26, color, 0.4, 20).can(x, y + 0.26, z, 0.28, 0.05, color === INK ? '#4a4260' : '#e4c890', 0.28, 18)
function draughts(scene: T.Object3D, at: V, k = 1, { gone = [] as [number, number][], turn = 0 } = {}) {
  const g = build(scene, (m) => {
    m.box(0, 0, 0, 9, 0.24, 9, DARKWOOD, true)
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) m.box(i - 3.5, 0.24, j - 3.5, 1, 0.06, 1, (i + j) % 2 ? '#e8d0a0' : '#a86a4a', true)
    for (const [all, c] of [[DARKS, INK], [PALES, CREAM]] as const) for (const p of all) if (!gone.some((q) => q[0] === p[0] && q[1] === p[1])) piece(m, square(...p), c)
  }, at, turn)
  g.scale.setScalar(k)
  return g
}
const roots = (...all: Who[]) => all.map((a) => a.root)


// ---------- things from close by ----------
/** What one sees through the glass: round, and black around it. */
function through(scene: T.Object3D, camera: T.PerspectiveCamera, k = 0.46) {
  const far = 6
  const high = 2 * far * Math.tan((camera.fov * Math.PI) / 360)
  const o = new T.Mesh(new T.RingGeometry(high * k, high * 9, 90), flat('#17142c'))
  const rim = new T.Mesh(new T.RingGeometry(high * k, high * (k + 0.025), 90), flat(BRASS))
  o.renderOrder = 20; rim.renderOrder = 21
  for (const m of [o, rim]) { (m.material as T.Material).depthTest = false; (m.material as T.Material).transparent = true; scene.add(m) }
  camera.updateMatrixWorld()
  const at = camera.localToWorld(v([0, 0, -far]))
  for (const m of [o, rim]) { m.position.copy(at); m.quaternion.copy(camera.quaternion) }
}
/** Some of the villages, large. rays: which of them are saying something. */
const seen = (lit: number[], x: number, wide: number, rays: number[], size: [number, number] = [1100, 800]): Panel => ({ size, make: () => {
  const { scene } = stage({ ...COLD, way: [-0.4, 0.6, 0.8], shade: 110 })
  const g = valley(scene, { lit })
  for (const i of rays) build(scene, (m) => m.each(10, (j) => { const a = (j / 10) * Math.PI * 2 + 0.3; const [cx, cy] = [VILLAGES[i - 1], 6.2]; m.bar([cx + Math.cos(a) * 2.5, cy + Math.sin(a) * 2.5, 2], [cx + Math.cos(a) * (j % 2 ? 3.4 : 4.1), cy + Math.sin(a) * (j % 2 ? 3.4 : 4.1), 2], 0.3, WARM) }))
  const camera = lens(wide / 5.2, [x, 14, 298], [x, 4.6, 0])
  through(scene, camera)
  return shot(scene, camera, [], [], () => g.see(camera))
} })
/** The glass of the station: it stands on three legs, and looks out. */
const glass = (scene: T.Object3D, at: V, turn = 0) => build(scene, (m) => { for (const [x, z] of [[-1, 0.8], [1, 0.8], [0, -1.1]]) m.bar([0, 3.3, 0], [x, 0, z], 0.2, DARKWOOD); m.orb(0, 3.4, 0, 0.36, BRASS).bar([0, 3.25, 1.7], [0, 4.0, -1.5], 0.62, BRASS).bar([0, 3.98, -1.45], [0, 4.4, -3.2], 0.82, '#8a4a3e').bar([0, 3.2, 1.8], [0, 3.28, 1.5], 0.8, INK) }, at, turn)
/** One lamp from close by, with a flap in front of it that somebody works with a lever. open: from 0 to 1. Its light looks to the left. */
function signal(scene: T.Object3D, open = 0.5) {
  build(scene, (m) => {
    m.box(0, 0, 0, 4.4, 0.5, 4.2, BRASS, true).box(0, 0.5, 0, 3.6, 4.4, 3.4, '#8a4a3e', true).box(0, 4.9, 0, 4.2, 0.4, 4, BRASS, true).can(0, 5.3, 0, 1.4, 0.9, '#8a4a3e', 0.7, 18).can(0, 6.2, 0, 0.9, 0.25, INK, 0.9, 18)
    m.box(-1.9, 0.9, 0, 0.3, 3.6, 3.0, INK, true).box(-2.05, 1.1, 0, 0.14, 3.2, 2.6, '#fff4c4', true)
    // the flap goes up and down in two rails
    for (const z of [-1.6, 1.6]) m.box(-2.3, 0.5, z, 0.3, 6.6, 0.26, INK, true)
    m.each(4, (i) => m.box(-2.35, 0.7 + open * 3 + i * 0.86, 0, 0.18, 0.8, 3.0, '#5f7088', true))
    m.box(-2.4, 2.9 + open * 3 + 0.9, 0, 0.3, 0.3, 3.2, BRASS, true)
  })
  const beam = new T.Mesh(new T.ShapeGeometry(new T.Shape([[-2.4, 1.0], [-2.4, 1.0 + open * 3.4], [-30, 9], [-30, -5]].map(([x, y]) => new T.Vector2(x, y)))), flat('#ffe9a0', 0.55))
  beam.renderOrder = 4
  scene.add(beam)
  return v([-2.4, 3.95 + open * 3, 1.75])
}
/** A flask, with its mouth at the origin, and that looks to the left and down. */
const flask = (scene: T.Object3D, at: V, tilt = -0.9) => { const g = build(scene, (m) => m.can(0, -0.9, 0, 0.34, 0.9, TIN, 0.28, 16).can(0, -0.2, 0, 0.36, 0.2, BRASS, 0.36, 16).can(0, -3.6, 0, 1.15, 2.1, TIN, 1.1, 22).can(0, -1.5, 0, 1.1, 0.6, '#a4aeb8', 0.34, 22), at); g.rotation.z = tilt; return g }
const table = (scene: T.Object3D, color = WOOD) => build(scene, (m) => m.each(9, (i) => m.box(0, -0.4, -16 + i * 4, 90, 0.4, 3.92, i % 2 ? color : '#a47450', true)))
/** Filling a lamp by the spoon: the lamp stands open, one hand holds the spoon over it, the other one the flask. */
function filling(scene: T.Object3D, k: { sleeve: boolean }) {
  build(scene, (m) => { m.can(-1, 0, 0, 1.9, 0.6, BRASS, 1.8, 26).can(-1, 0.6, 0, 1.5, 1.5, '#b9862c', 1.35, 26).can(-1, 2.1, 0, 0.8, 0.12, INK, 0.8, 22).can(-1, 2.05, 0, 0.95, 0.12, BRASS, 0.95, 22).bar([-0.5, 1.9, 0], [-0.9, 2.5, 0], 0.16, CREAM) })
  const [end, bowl]: V[] = [[-5.9, 4.4, 1.0], [-0.3, 3.05, 0.1]]
  const s = spoon(scene, end, bowl, [0.2, 1, 0.25], true, 1.5)
  const mine: Dressed = ['#7d717c', FUR, FUR]
  const way = v(bowl).sub(v(end))
  const on = v(end).add(way.clone().multiplyScalar(0.1)).toArray() as V
  const a = grab(scene, { pose: 'pinch', on, along: way.toArray() as V, to: [0.75, 0.05, -0.55], palm: [0.1, -1, 0.1], side: -1, from: [-10.5, 4.6, 5.5], size: 1.35, colors: mine })
  const f = flask(scene, [0.35, 4.2, 0.05], 1.15)
  const oil = soft(scene, (c) => c.add(worm([[0.35, 4.2, 0.05], [-0.25, 4.0, 0.08], [-0.4, 3.3, 0.1]], [0.12, 0.09, 0.07], { sides: 8, steps: 10 }), paint('#f2b83a')))
  const b = grab(scene, { pose: 'hold', on: [2.7, 5.25, 0.1], along: [0.42, 0.91, 0], palm: [-0.3, 0.1, -1], side: 1, from: [7.4, 3.2, 5.5], size: 1.75, colors: k.sleeve ? ['#7d717c', COAT, HEM] : mine, rolled: k.sleeve ? 0.2 : 0.42, more: -0.18 })
  return [s, a, f, oil, b]
}
/** The hem of the coat, from close by, with a bite in it, and somebody who holds on to it. It is the same one on three pages. */
function bitten() {
  const { scene } = stage({ ...INSIDE, sky: ['#6a4a5a', '#6a4a5a'], way: [-0.4, 0.8, 0.9], power: 0.7, much: 0.72 })
  build(scene, (m) => { m.box(0, -20, -1.4, 60, 50, 1, '#8a6474', true).each(9, (i) => m.box(-16 + i * 4, -20, -0.86, 0.12, 50, 0.05, '#6a4a5a', true)); m.box(0, 9.7, -0.7, 9, 1.1, 0.5, DARKWOOD, true).bar([0, 10.2, -0.5], [0, 10.4, 0.5], 0.34, BRASS).orb(0, 10.4, 0.6, 0.3, BRASS) })
  const cloth = (p: [number, number][], z: number, deep: number, color: string) => soft(scene, (c) => c.add([new T.ExtrudeGeometry(new T.Shape(p.map(([x, y]) => new T.Vector2(x, y))), { depth: deep, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, z)], paint(color)))
  // all of it, on its hook: a collar, two shoulders, and somebody small has had a piece of the hem. Teeth, one after the other, around a round hole
  const n = 4
  const bite: [number, number][] = Array.from({ length: n * 10 + 1 }, (_, i) => { const t = i / (n * 10); const a = Math.PI * (1 - t); const r = 1.25 + 0.34 * Math.abs(Math.sin(t * n * Math.PI)); return [-1.2 + Math.cos(a) * r, -1.35 + Math.sin(a) * r * 1.15] })
  const all = [
    cloth([[-0.75, 9.9], [-2.5, 9.0], [-2.9, 4], [-3.7, -1.3], ...bite, [3.7, -1.3], [2.9, 4], [2.5, 9.0], [0.75, 9.9], [0, 9.2]], 0, 0.4, COAT),
    // one sleeve, and what is left of the other
    cloth([[-2.3, 9.1], [-3.4, 8.2], [-4.9, 3.0], [-3.5, 2.6], [-2.6, 6.4]], 0.1, 0.4, COAT), cloth([[-4.98, 3.3], [-5.1, 2.6], [-3.4, 2.2], [-3.3, 2.9]], 0.2, 0.4, HEM),
    cloth([[2.3, 9.1], [3.3, 8.3], [3.6, 7.1], [3.3, 7.3], [3.1, 6.8], [2.9, 7.2], [2.6, 6.7]], 0.1, 0.4, COAT),
    cloth([[-0.8, 9.95], [-1.5, 9.4], [0, 8.0], [1.5, 9.4], [0.8, 9.95], [0, 9.1]], 0.35, 0.2, HEM),
    cloth([[-3.62, -0.8], [-3.72, -1.4], [-2.5, -1.4], [-2.35, -0.8]], 0.3, 0.2, HEM), cloth([[-0.05, -0.8], [0.12, -1.4], [3.72, -1.4], [3.62, -0.8]], 0.3, 0.2, HEM),
  ]
  build(scene, (m) => { m.bar([0, 8.1, 0.45], [0, -0.7, 0.45], 0.09, HEM); for (const y of [6.8, 5, 3.2, 1.4]) m.orb(0.5, y, 0.5, 0.28, BRASS, 1, 0.5); m.each(4, (i) => m.bar([-2.0 + i * 0.54, 0.5 - Math.abs(i - 1.5) * 0.3, 0.2], [-2.1 + i * 0.6, -0.1 - Math.abs(i - 1.5) * 0.42, 0.25], 0.07, '#8fb0d4')) })
  const h = grab(scene, { pose: 'key', on: [0.75, -0.95, 0.4], along: [-0.1, 1, 0], to: [-0.3, 0.95, 0.1], palm: [-0.9, -0.3, -0.2], side: -1, from: [5.6, -5.4, 3.2], size: 1.5, colors: ['#b89c78', LUMMS, LUMMS] })
  return shot(scene, lens(30, [0.2, 3.9, 24], [0.2, 3.7, 0]), [...all, h])
}
/** A page of the old book: the path, a cow, a lamp on a post, and where one is. */
function cow(scene: T.Object3D) {
  build(scene, (m) => {
    m.box(0, -9, -0.6, 26, 18, 0.4, PAPER, true).box(0, -9, -0.18, 0.06, 0, 0, INK)
    const line = (p: [number, number][], thick = 0.1, color = '#5a4a62') => p.slice(1).forEach((b, i) => m.bar([p[i][0], p[i][1], 0], [b[0], b[1], 0], thick, color))
    // the path, over two hills
    line([[-9.6, -2.6], [-7, -2.0], [-4, -3.0], [0, -3.5], [4, -3.0], [7, -2.0], [9.6, -2.6]], 0.13); line([[-9.6, -3.7], [-7, -3.2], [-4, -4.4], [0, -5.0], [4, -4.4], [7, -3.2], [9.6, -3.7]], 0.13)
    line([[-9, 1.4], [-6, 2.6], [-3, 1.6], [0.5, 2.9], [4, 1.7], [6.6, 2.8], [9, 1.5]], 0.07, '#b8a490')
    // the lamp, between two stones that touch
    for (const x of [3.5, 5.3]) m.cut([[x - 0.86, -2.7], [x + 0.86, -2.7], [x + 0.86, -1.2], [x + 0.55, -0.65], [x, -0.45], [x - 0.55, -0.65], [x - 0.86, -1.2]], -0.1, 0.12, '#d8ccb8')
    line([[4.4, -0.7], [4.4, 3.0]], 0.22); m.cut([[3.7, 3.0], [5.1, 3.0], [4.95, 4.3], [3.85, 4.3]], -0.06, 0.14, '#ffd36a').cut([[3.4, 4.3], [5.4, 4.3], [4.4, 5.3]], -0.06, 0.14, '#8a4a3e')
    line([[2.9, 4.6], [2.2, 5.1]], 0.07); line([[5.9, 4.6], [6.6, 5.1]], 0.07); line([[2.7, 3.6], [1.9, 3.5]], 0.07); line([[6.1, 3.6], [6.9, 3.5]], 0.07)
    // the cow. She isn't in a hurry
    const c = (p: [number, number][], color: string, z = -0.06) => m.cut(p.map(([x, y]): [number, number] => [x * 1.15 - 2.6, y * 1.15 - 3.4]), z, 0.14, color)
    for (const x of [-1.9, -1.2, 0.9, 1.5]) c([[x, -0.4], [x + 0.36, -0.4], [x + 0.4, 1.3], [x - 0.04, 1.3]], '#fffaf0', -0.1)
    c([[-2.3, 1.2], [-1.6, 0.8], [1.5, 0.8], [2.0, 1.3], [2.1, 2.7], [1.5, 3.0], [-2.0, 2.9], [-2.4, 2.4]], '#fffaf0')
    c([[-1.5, 2.88], [-0.4, 2.9], [-0.3, 2.1], [-1.1, 1.7], [-1.8, 2.2]], '#5a4a62', 0.02); c([[0.6, 1.9], [1.4, 2.0], [1.5, 1.2], [0.8, 1.0]], '#5a4a62', 0.02)
    c([[1.8, 2.5], [2.5, 2.3], [3.3, 2.0], [3.5, 2.5], [3.2, 3.3], [2.6, 3.7], [1.9, 3.3]], '#fffaf0', 0.02); c([[3.0, 2.0], [3.55, 1.95], [3.65, 2.5], [3.2, 2.6]], '#e8a89a', 0.08)
    line([[0.55, 1.05], [0.2, 1.5]], 0.09); line([[-0.05, 0.95], [-0.4, 1.35]], 0.09); m.orb(0.58, 0.05, 0.12, 0.12, INK); line([[-5.3, -0.4], [-6.0, -1.4], [-5.9, -2.2]], 0.08); m.orb(-5.9, -2.3, 0, 0.2, '#5a4a62')
    // in the margins, by the same hand
    line([[-11, -8], [-11, 8]], 0.05, '#d8a090'); line([[11, -8], [11, 8]], 0.05, '#d8a090')
    crooked(m, -9.2, 2.6, 0, 0.48, '#5a4a62'); gate(m, 9.0, 2.8, 0, 0.42, '#5a4a62')
    line([[-10.6, 2.4], [-9.4, 2.7], [-7.9, 2.4]], 0.08); line([[7.7, 2.5], [9, 2.8], [10.4, 2.5]], 0.08)
  })
}
/** Somebody at home, from behind, who reads what the station says. Nine of them, each behind their own round window. */
const goose = (m: Mark, x: number, y: number, z: number, k = 1, up = 1) => m.orb(x, y + 0.9 * k, z, 0.95 * k, WHITE, 0.8, 1.2).bar([x + up * 0.4 * k, y + 1.2 * k, z], [x + up * 0.7 * k, y + 2.9 * k, z], 0.36 * k, WHITE).orb(x + up * 0.75 * k, y + 3.0 * k, z, 0.36 * k, WHITE).bar([x + up * 0.95 * k, y + 2.95 * k, z], [x + up * 1.55 * k, y + 2.8 * k, z], 0.24 * k, '#f0902c').orb(x + up * 0.88 * k, y + 3.1 * k, z + 0.28 * k, 0.07 * k, INK)
function homes() {
  const { scene } = stage({ ...INSIDE, sky: ['#12183c', '#12183c'], way: [-0.3, 0.8, 0.9], power: 0.55, much: 0.66, shade: 30 })
  const wall = new T.Shape([[-30, -30], [30, -30], [30, 30], [-30, 30]].map(([x, y]) => new T.Vector2(x, y)))
  const spots = ALL.map((_, i): [number, number] => [(i % 3 - 1) * 7.4, (1 - Math.floor(i / 3)) * 7.4])
  for (const [x, y] of spots) wall.holes.push(new T.Path().absarc(x, y, 3.3, 0, Math.PI * 2, true))
  soft(scene, (c) => c.add([new T.ExtrudeGeometry(wall, { depth: 0.4, bevelEnabled: false, curveSegments: 48 })], paint('#2a2850')))
  const sky = new T.Mesh(new T.PlaneGeometry(80, 80), flat('#1b2a5e')); sky.position.z = -16; scene.add(sky)
  const see: ReturnType<typeof halo>[] = []
  build(scene, (m) => { for (const [x, y] of spots) m.box(x, y - 3.72, -6, 7.3, 0.1, 11.6, '#2a2850').arch(x, y, 0.4, 3.35, 0.24, BRASS, 0, 1).orb(x, y - 3.0, -13, 3.9, '#3a5494', 0.5, 0.2).glow(x + 0.3, y + 0.9, -13, 0.4, '#fff4c4') })
  for (const [x, y] of spots) see.push(halo(scene, [x + 0.3, y + 0.9, -12.4], 1.7, '#ffcf6a', 0.3))
  const folk = cast(scene)
  const from = (i: number, who: string, seed: number, dx = 0, turn = 0, size = 0.98, low = 4.9, kind = 'adult') => folk.add(who, seed, [spots[i][0] + dx, spots[i][1] - low, -3.4], turn, { size, kind })
  from(0, 'toad', 4); from(1, 'moth', 12, -0.5, 0.15, 0.98)
  from(2, 'burrower', 8); from(4, 'goblin', 3); from(5, 'wader', 5, -1.4, 0.1); from(6, 'elf', 9, 1.0, -0.1, 0.92, 5.6); from(7, 'lobster', 6); from(8, 'gill', 7, -1.3, 0.1); from(8, 'gill', 2, 1.2, -0.1, 0.9, 4.0, 'child')
  // the baby, over a shoulder
  const [bx, by] = spots[1]
  soft(scene, (c) => c.add([new T.SphereGeometry(0.72, 18, 12).scale(0.9, 1.25, 0.8).translate(bx + 0.75, by - 1.75, -2.5)], paint('#f4ead8')).add([new T.SphereGeometry(0.42, 16, 12).translate(bx + 0.8, by - 0.65, -2.4)], paint('#e8d0b0')))
  build(scene, (m) => { for (const k of [-1, 1]) m.orb(bx + 0.8 + k * 0.16, by - 0.62, -2.02, 0.09, INK).bar([bx + 0.8 + k * 0.15, by - 0.3, -2.4], [bx + 0.8 + k * 0.36, by + 0.1, -2.4], 0.07, INK); goose(m, spots[5][0] + 1.1, spots[5][1] - 3.1, -3, 0.9, -1) })
  // and two white hands on a sill
  const [hx, hy] = spots[3]
  build(scene, (m) => m.box(hx, hy - 1.6, -3.4, 7, 0.4, 2, WOOD, true).can(hx + 1.9, hy - 1.2, -3.2, 0.24, 0.9, CREAM, 0.24, 12).shine(hx + 1.9, hy - 0.3, -3.1, 0.2, 0.42, 0.1, '#ffb040'))
  const hands = [-1, 1].map((k) => hand(scene, { pose: 'rest', at: [hx + k * 1.0 - 0.3, hy - 1.05, -2.2], to: [-k * 0.1, 0.2, -1], palm: [0, -1, -0.2], side: k as 1 | -1, from: [hx + k * 1.4 - 0.3, hy - 4.4, 0.3], size: 0.92, colors: FLOURY, rolled: 0.8 }))
  return { scene, who: [...folk.roots(), ...hands], tick: (s: number) => folk.tick(s), see: (c: T.Camera) => { for (const f of see) f(c) } }
}
/** White up to the elbow. */
const FLOURY: Dressed = ['#f8f3ea', '#f3ecdf', '#e4dac8']
/** The list: who has said yes. Seen from above. */
const VOTES = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'M. Vane']
const tick = (g: T.Object3D, x: number, z: number) => build(g, (m) => m.bar([x, 0.14, z], [x + 0.24, 0.14, z + 0.3], 0.09, RED).bar([x + 0.24, 0.14, z + 0.3], [x + 0.85, 0.14, z - 0.5], 0.09, RED))
function votes(many: number) {
  const { scene } = stage({ ...INSIDE, sky: ['#7a5444', '#7a5444'], power: 0.6, much: 0.74, shade: 20 })
  table(scene)
  const g = sheet(scene, [0, 0, 0], [9.4, 13], VOTES.map((n, i) => [n, -1.5, -5.2 + i * 1.12, i === 9 ? 0.86 : 0.78]), 0.03)
  build(g, (m) => VOTES.forEach((_, i) => m.box(0, 0.1, -4.72 + i * 1.12, 8, 0.02, 0.05, '#c9a878', true)))
  for (let i = 0; i < many; i++) tick(g, 2.3, -5.25 + i * 1.12)
  return scene
}
const WRITES: Dressed = ['#7d717c', FUR, FUR]

/** Somebody asleep, a spoon in front of their mouth, and whether it fogs up. It is always the same picture. */
function bed(who: 'first' | 'second' | 'child', fog: boolean) {
  const { scene } = stage({ ...DARK, sky: ['#2a2848', '#2a2848'], sun: '#ffd08a', way: [0.7, 0.6, 0.6], power: 0.62, much: 0.62 })
  const [skin, wear, wool] = { first: ['#c9a05a', '#5a3a4a', '#a8545a'], second: ['#8a92a0', '#2f6a7a', '#4f7a8a'], child: ['#6a9a5a', '#e0962c', '#8a7a4a'] }[who]
  const child = who === 'child'
  const a = actor('lizard', skin, wear, child ? 'child' : 'adult', child ? 1.12 : 1.2)
  a.at(0, child ? -0.35 : -0.75, 0, Math.PI + 0.3).face('tired', [0, 1, 20])
  scene.add(a.root)
  soft(scene, (c) => c.add([new T.SphereGeometry(3.6, 28, 18).scale(1.25, 0.95, 0.36).translate(0, 4.6, -2.0)], paint('#dcd8ee')).add([new T.SphereGeometry(4.6, 30, 18).scale(1.2, 0.72, 0.62).translate(0, -0.35, 0.8)], paint(wool)).add([new T.SphereGeometry(4.6, 30, 18).scale(1.21, 0.14, 0.64).translate(0, 2.35, 0.4)], paint('#ece8f8')))
  // eyes that are shut: a lid over each of them. The child has one open
  a.root.traverse((o) => { if (Math.abs(o.position.y - 3.95) < 1e-3 && Math.abs(o.position.z + 0.2) < 1e-3) soft(o, (c) => { for (const k of child ? [1] : [-1, 1]) c.add([new T.SphereGeometry(0.31, 18, 12).scale(1, 1, 0.62).rotateY(-k * 0.45).translate(k * 0.44, 0.74, -0.52)], paint(skin)).add(worm([[k * 0.2, 0.68, -0.76], [k * 0.45, 0.58, -0.74], [k * 0.7, 0.68, -0.58]], [0.035, 0.045, 0.03], { sides: 6 }), paint(INK)) }) })
  const [end, bowl]: V[] = [[4.0, 3.5, 3.4], [0.1, 3.95, 2.3]]
  const s = spoon(scene, end, bowl, [-0.1, 0.75, 1], true, 1.1)
  const way = v(bowl).sub(v(end))
  const h = grab(scene, { pose: 'pinch', on: v(end).add(way.clone().multiplyScalar(0.12)).toArray() as V, along: way.toArray() as V, to: [-0.7, 0.35, -0.2], palm: [-0.2, -0.5, -0.9], side: 1, from: [7.6, 0.6, 6.4], size: 0.9, colors: ['#d9b88a', '#e8d8b0', '#c8b48a'] })
  const all: T.Object3D[] = [a.root, s, h]
  if (fog) {
    const at = v(end).add(way.clone().multiplyScalar(0.86))
    const o = new T.Mesh(new T.CircleGeometry(0.4, 30).scale(1.25, 0.8, 1), flat('#ffffff', 0.96)); o.position.copy(at).add(v([0, 0.16, 0.3])); o.lookAt(at.x, at.y + 4, at.z + 9); scene.add(o)
  }
  return shot(scene, lens(22, [0.5, 6.0, 18], [0.5, 4.3, 0]), all, [], (_, dt) => a.live(dt))
}

// ---------- the hill ----------
const DAY: Air = { ...GRAY, sky: ['#7fa0cc', '#96b2d6', '#aec5e0', '#c8d8ea', '#e4ebf2'], sun: '#fff2d8', way: [-0.5, 0.62, 0.42], power: 0.95, over: '#dfe8fa', under: '#a0a8c4', much: 0.7, shade: 80 }
const SPOTS: [number, number, number][] = [[-37, -25, 0.25], [-13, -30, 0.05], [13, -29, -0.1], [30, -12, -0.7], [9, -5, 0.2], [-16, -6, 0.3], [-39, 6, 0.6], [-17, 19, 0.15], [9, 19, -0.15]]
/** The valley, the morning after. Every door is open, and one broad track of boots goes from the large portal through all nine, and back to it. */
function taken(scene: T.Object3D, spots: [number, number, number][], way: [number, number][], from: [number, number, number, number], { k = 0.62, wide = 4.4 } = {}) {
  ground(scene, '#eef2fb')
  const line = new T.CatmullRomCurve3(way.map(([x, z]) => v([x, 0, z])))
  const long = line.getLength()
  const side = (t: number, off: number): V => { const [a, d] = [line.getPointAt(t), line.getTangentAt(t)]; return [a.x - d.z * off, 0, a.z + d.x * off] }
  // so many feet that there is no snow left, only mud, and a ragged edge
  const roll = dice(31)
  for (const [w, up, c] of [[wide + 0.5, 0.04, '#b9c4da'], [wide, 0.08, '#b0a090']] as const) {
    const p: number[] = []
    const n = 260
    const edge = Array.from({ length: n + 1 }, (_, i) => [0, 9].map((s) => w + Math.sin(i * 0.21 + s) * 0.5 + Math.sin(i * 0.53 + s * 2) * 0.35 + (roll() - 0.5) * 0.6))
    for (let i = 0; i < n; i++) { const [a, b, d, e] = [side(i / n, edge[i][0]), side(i / n, -edge[i][1]), side((i + 1) / n, edge[i + 1][0]), side((i + 1) / n, -edge[i + 1][1])]; for (const q of [a, d, b, b, d, e]) p.push(q[0], up, q[2]) }
    const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.computeVertexNormals()
    const o = new T.Mesh(g, new T.MeshLambertMaterial({ color: c, side: T.DoubleSide }))
    o.receiveShadow = true
    scene.add(o)
  }
  // everybody walks by themselves: nobody quite straight, nor at the pace of the one next to them
  const foot = (side: number) => {
    const sole = new T.Shape(); const q = [[-0.05, 0.6], [0.16, 0.54], [0.28, 0.32], [0.25, 0.1], [0.15, -0.1], [-0.14, -0.1], [-0.19, 0.06], [-0.26, 0.3], [-0.2, 0.52]].map(([x, y]) => new T.Vector2(x * side, y))
    sole.moveTo(q[0].x, q[0].y); sole.splineThru([...q.slice(1), q[0]])
    const heel = new T.Shape(); heel.absellipse(0, -0.36, 0.19, 0.17, 0, Math.PI * 2)
    return new T.ShapeGeometry([sole, heel], 6).rotateX(-Math.PI / 2)
  }
  const [walkers, most] = [20, Math.ceil(long / 0.8)]
  const feet = [-1, 1].map((s) => new T.InstancedMesh(foot(s), flat('#ffffff'), walkers * most))
  const count = [0, 0]
  const inks = ['#5a4436', '#6c5342', '#7d6450', '#4e3a2e'].map((c) => new T.Color(c))
  const o = new T.Object3D()
  let n = 0
  for (let w = 0; w < walkers; w++) {
    const out = roll() < 0.5
    const lane = (roll() * 2 - 1) * wide * 0.9
    const [sway, slow, drift, pace, size] = [0.3 + roll() * 0.9, 0.05 + roll() * 0.12, roll() * 7, 1.15 + roll() * 0.55, 0.78 + roll() * 0.3]
    const ink = inks[Math.floor(roll() * inks.length)]
    const off = (m: number) => Math.max(-wide * 0.97, Math.min(wide * 0.97, lane + Math.sin(m * slow + drift) * sway + Math.sin(m * slow * 2.7 + drift * 2) * sway * 0.35))
    for (let m = roll() * pace, s = 1; m < long - 0.4; m += pace * (0.75 + roll() * 0.5), s = -s) {
      if (roll() < 0.16) continue
      const t = Math.min(0.999, Math.max(0.001, m / long))
      const d = line.getTangentAt(t)
      const side_ = out ? s : -s
      const k_ = side_ > 0 ? 1 : 0
      if (count[k_] >= walkers * most) break
      o.position.set(...side(t, off(m) + s * 0.24 * size + (roll() - 0.5) * 0.12)); o.position.y = 0.12 + n++ * 0.00003
      o.rotation.y = Math.atan2(d.x, d.z) - Math.atan(off(m + 0.5) - off(m - 0.5)) + (out ? 0 : Math.PI) + (roll() - 0.5) * 0.35
      o.scale.setScalar(size * (0.92 + roll() * 0.16))
      o.updateMatrix()
      feet[k_].setMatrixAt(count[k_], o.matrix); feet[k_].setColorAt(count[k_]++, ink)
    }
  }
  feet.forEach((f, i) => { f.count = count[i]; scene.add(f) })
  const roofs = ['#d8604a', '#4a8ab8', '#5a9a6a', '#b8604a', '#7a5a9a']
  spots.forEach(([x, z, turn], n) => {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = turn; g.scale.setScalar(k); scene.add(g)
    build(g, (m) => cottage(m, ['#fff0d8', '#d8ecf0', '#fbd0c0'][n % 3], roofs[n % 5], true), [-8.6, 0, -1], 0.12)
    build(g, (m) => cottage(m, ['#e8d8f0', '#fff0c0', '#d8ecf0'][n % 3], roofs[(n + 2) % 5], true), [8.8, 0, -2.4], -0.14)
    // its lamp, and it isn't lit
    build(g, (m) => { m.bar([0, 0, 2], [0, 10, 2], 0.7, INK).bar([-1.4, 10, 2], [1.4, 10, 2], 0.5, INK); lamp(m, 0, 13.4, 2, false, 1.5) })
  })
  door(scene, [from[0], 0, from[1]], { w: 11 * from[3], h: 14 * from[3], wood: '#8a5a3c' }).rotation.y = from[2]
}
/** Somebody who carries a log, and holds it. */
const LOG = (root: T.Object3D, long = 9) => soft(root, (c) => { c.add([new T.CylinderGeometry(0.62, 0.62, long, 18).rotateX(Math.PI / 2).translate(1.5, 4.72, 0)], paint('#a8703f')); for (const k of [-1, 1]) c.add([new T.CylinderGeometry(0.52, 0.52, 0.06, 18).rotateX(Math.PI / 2).translate(1.5, 4.72, (k * long) / 2), new T.CylinderGeometry(0.2, 0.2, 0.09, 14).rotateX(Math.PI / 2).translate(1.5, 4.72, (k * long) / 2)], paint('#f0cf98')) })
const carrier = (scene: T.Object3D, who: 'osk' | 'second' | 'third' | 'fourth', at: V, turn: number, how: How = {}, log = 9) => {
  const a = body(scene, who, at, { turn, feel: 'happy', right: { at: [2.12, 4.1, -1.1], does: 'flat', to: [0, 1, 0.05], palm: [-1, 0.1, 0], elbow: [2.35, 2.9, -0.5] }, ...how })
  if (log) LOG(a.root, log)
  // she has turned it around, so that it doesn't show
  if (who === 'osk') soft(a.root, (c) => c.add(worm([[-0.62, 3.75, -0.7], [-0.2, 3.1, -1.0], [0, 2.75, -1.06], [0.2, 3.1, -1.0], [0.62, 3.75, -0.7]], [0.1, 0.1], { sides: 6, flat: 0.5, steps: 20 }), paint('#3a62b8')).add([new T.CylinderGeometry(0.42, 0.42, 0.12, 24).rotateX(Math.PI / 2).translate(0, 2.4, -1.12)], paint('#8d7448')).add([new T.TorusGeometry(0.38, 0.05, 8, 24).translate(0, 2.4, -1.2)], paint('#b99a5c')))
  return a
}
/** The path back, by day. */
function road() {
  const { scene } = stage(DAY)
  ground(scene, '#eff3fb')
  build(scene, (m) => { m.box(0, 0.02, 0, 400, 0.05, 11, INK, true).box(0, 0.04, 0, 400, 0.06, 10.4, '#cdbfae', true); for (const [x, z, k, c] of [[-60, -90, 34, '#c4d2e8'], [0, -100, 44, '#ccd8ec'], [60, -90, 36, '#c4d2e8'], [-26, -52, 22, '#dce5f3'], [38, -54, 24, '#dce5f3']] as const) m.orb(x, -9, z, k, c, 0.5) })
  return scene
}
/** Somebody's face, on the path. */
function said(who: 'moreth' | 'lumm' | 'osk', how: How, [from, to, fov]: [V, V, number], more?: (scene: T.Scene) => Who[]) {
  const scene = road()
  const a = who === 'osk' ? carrier(scene, 'osk', [0, 0, 0], how.turn ?? Math.PI, how) : body(scene, who, [0, 0, 0], how)
  const all = [a, ...(more?.(scene) ?? [])]
  return shot(scene, lens(fov, from, to), roots(...all), all)
}

export const LAMPS: Record<string, Panel> = {
  'lamps-1s': strip({ lit: ALL }),
  'lamps-2s': strip({ lit: [4], late: true }),
  'lamps-4s': strip({ lit: ALL, held: true }),
  'lamps-5s': strip({ lit: [7, 8, 9], candle: true }),
  'lamps-6s': strip({ candle: true }),
  'lamps-7s': strip({}),
  'lamps-11s': strip({ beyond: true }),

  // 1. Nothing to report
  'lamps-1a': { size: [2200, 720], make: () => {
    const { scene } = stage({ ...COLD, shade: 120, disc: undefined })
    const g = valley(scene, { lit: ALL })
    g.root.scale.setScalar(0.76); g.root.position.set(0, 9.4, -40)
    build(scene, (m) => m.box(0, -40, -26, 300, 38, 8, '#344a80', true))
    const moon = new T.Mesh(new T.CircleGeometry(3.4, 48), flat('#f4f0dc')); moon.position.set(46, 33, -92); scene.add(moon)
    // the station, on its rock
    build(scene, (m) => {
      m.orb(0, -15, -2, 15, '#7f97d4', 0.92, 0.8).box(0, -2.2, 0, 17, 0.6, 9, DARKWOOD, true)
      for (const x of [-7, 0, 7]) m.box(x, -8, 2, 0.6, 6, 0.6, DARKWOOD, true)
      m.box(0, -1.6, -1.6, 14.4, 5.4, 5, '#7a5a68', true).cut([[-8.6, 3.8], [8.6, 3.8], [5.6, 7.2], [-5.6, 7.2]], -1.6, 7, '#dfe8ff').box(4, 5.4, -2, 1.3, 3.6, 1.3, '#6a4a58', true).box(4, 9, -2, 1.7, 0.3, 1.7, WHITE, true)
      m.box(-4.8, -1.6, 1, 2, 3.8, 0.2, '#8a4a3e', true); for (const x of [-0.6, 4.4]) m.box(x, -0.2, 0.95, 2.9, 2.3, 0.2, INK, true).shine(x, 0, 1.0, 2.4, 1.9, 0.2, WARM)
      m.box(0, 3.1, 3.6, 17, 0.3, 0.3, DARKWOOD, true).box(0, 3.4, 3.6, 17, 0.2, 0.5, WHITE, true).each(2, (i) => m.box(-8.2 + i * 16.4, -1.6, 3.6, 0.3, 4.8, 0.3, DARKWOOD, true)).box(0, -0.5, 4.3, 17, 0.2, 0.2, DARKWOOD, true)
      m.each(9, (i) => lamp(m, -7.2 + i * 1.8, 3.0, 3.6, true, 0.56))
      for (const [x, y, r] of [[4.2, 10.4, 0.7], [4.9, 11.8, 1.0], [6.0, 13.6, 1.4]]) m.orb(x, y, -2, r, '#8fa4d8', 0.85)
    })
    const see = ALL.map((i) => halo(scene, [-9 + i * 1.8, 2.0, 4.2], 1.25, '#ffcf6a', 0.24))
    const camera = lens(29, [0, 9.4, 50], [0, 6.6, 0])
    return shot(scene, camera, [], [], () => { g.see(camera); for (const f of see) f(camera) })
  } },
  'lamps-1b': { size: [1350, 800], make: () => {
    const r = station({ clock: 6 })
    const a = body(r.scene, 'moreth', [-6.6, 0, -1.6], { turn: Math.PI - 0.9, sleeves: 1, feel: 'neutral', look: [2, 4, -2], left: { at: [-1.0, 2.3, -1.3], does: 'flat', palm: [0, 0, -1], to: [0, 1, -0.3] }, right: { at: [1.0, 2.4, -1.4], does: 'flat', palm: [0, 0, -1], to: [0, 1, -0.3] } })
    const b = body(r.scene, 'lumm', [4.4, 0, -2.6], { turn: Math.PI + 0.6, feel: 'happy' })
    const camera = lens(32, [-1.6, 6.2, 22], [-2.4, 5.2, -4])
    return shot(r.scene, camera, roots(a, b), [a, b], () => r.see(camera))
  } },
  'lamps-1c': { size: [1450, 860], make: () => {
    const { scene } = stage({ ...INSIDE, sky: ['#6a4a5a', '#6a4a5a'], shade: 22 })
    table(scene)
    const all = filling(scene, { sleeve: true })
    return shot(scene, lens(33, [-0.8, 9.5, 17], [-1.0, 2.9, 0]), all)
  } },
  'lamps-1d': { size: [760, 860], make: () => {
    const { scene } = stage(COLD)
    table(scene, '#8a6858')
    const at = signal(scene, 0.62)
    const h = grab(scene, { pose: 'hold', on: at.toArray() as V, along: [0, 0, 1], palm: [0.25, -0.9, 0], side: 1, from: [4.6, 6.2, 6.5], size: 1.3, colors: ['#7d717c', COAT, HEM] })
    return shot(scene, lens(32, [-3.6, 6, 18], [-1.2, 4.0, 0]), [h])
  } },
  'lamps-1e': { size: [1270, 860], make: () => {
    const { scene } = stage(INSIDE)
    build(scene, (m) => {
      m.box(0, -10, -1, 80, 40, 1, '#a87a6a', true).each(14, (i) => m.box(-32 + i * 5, -10, -0.48, 0.12, 40, 0.05, '#8a5f54', true))
      // a letter, and it is very old. Somebody has framed it
      m.box(2.6, 3.0, -0.4, 10.6, 9.4, 0.4, DARKWOOD, true).box(2.6, 3.5, -0.1, 9.6, 8.4, 0.2, '#f0dfb4', true)
      m.word('A door has two sides.', 2.6, 10.3, 0.14, 0.86, '#4a4a6a', { hand: true }).word('There were 214 of them.', 2.6, 8.5, 0.14, 0.86, '#4a4a6a', { hand: true }).word('Watch yours.', 2.6, 5.7, 0.14, 1.5, RED, { hand: true })
      m.bar([-1.6, 3.5, 0.06], [-1.2, 4.6, 0.06], 0.05, '#c9ad78').bar([6.4, 11.9, 0.06], [5.8, 11.0, 0.06], 0.05, '#c9ad78')
    })
    const b = body(scene, 'lumm', [-6.4, 0, 4.2], { turn: -0.75, feel: 'curious', look: [2, 8, 0] })
    return shot(scene, lens(29, [-1.0, 7.2, 23], [-1.0, 6.7, 0]), roots(b), [b])
  } },
  'lamps-1f': { size: [900, 860], make: bitten },

  // 2. Neighbors
  'lamps-2a': { size: [1300, 860], make: () => {
    const r = station({ view: { lit: ALL } })
    build(r.scene, (m) => { m.box(0, 2.9, 1.0, 8.4, 0.34, 4, WOOD, true); for (const x of [-3.7, 3.7]) m.box(x, 0, 1.0, 0.4, 2.9, 3.4, DARKWOOD, true) })
    draughts(r.scene, [0, 3.24, 1.0], 0.4, { turn: 0.1 })
    const b = body(r.scene, 'lumm', [-3.6, 0, -2.0], { turn: Math.PI + 0.75, look: [0.4, 3.4, 1.2], feel: 'curious', talk: true, left: { at: [-0.7, 3.98, -1.7], does: 'flat', to: [0.4, 0, -1], palm: [0, -1, 0] }, right: { at: [0.7, 4.15, -2.1], does: 'point', to: [0.05, -0.25, -1], palm: [0, -1, -0.2] } })
    const a = body(r.scene, 'moreth', [3.6, 0, -2.2], { turn: Math.PI - 0.7, look: [-3.6, 4.4, -1], sleeves: 1, left: { at: [-0.45, 3.12, -2.1], does: 'flat', to: [0.3, 0, -1], palm: [0, -1, 0] }, right: { at: [0.75, 3.12, -1.9], does: 'flat', to: [-0.4, 0, -1], palm: [0, -1, 0] } })
    const camera = lens(25, [0, 8.4, 20], [0, 4.9, -1])
    return shot(r.scene, camera, roots(a, b), [a, b], () => r.see(camera))
  } },
  'lamps-2b': seen([1, 2, 3], VILLAGES[1], 16, [2]),
  'lamps-2c': seen([5, 6, 7, 8], 13.75, 22, [6, 7]),
  'lamps-2d': { size: [1650, 860], make: () => {
    const r = station({})
    const l = fairway(r.scene, [3.6, 0, -2.0], Math.PI + 0.35, { feel: 'happy', look: [-6, 5, 2], wheel: [-2.3, 0, -0.8], left: [-1.5, 4.7, -0.6], right: [1.35, 5.2, -1.5], does: 'open', palm: [0.1, 1, 0], to: [0.4, 0.3, -0.9], size: 0.86 })
    const b = body(r.scene, 'lumm', [-6.6, 0, -1.8], { turn: Math.PI - 0.55, feel: 'happy', look: [4, 7, 0], talk: true, left: { at: [-0.62, 3.5, -1.1], does: 'flat', to: [0.5, 0.8, 0], palm: [0.3, 0.1, 1] } })
    const a = body(r.scene, 'moreth', [-1.8, 0, -2.4], { turn: Math.PI + 0.7, look: [-6, 5, 0], feel: 'neutral', sleeves: 1 })
    build(r.scene, (m) => m.box(-11.4, 2.9, 0.6, 6, 0.34, 3.6, WOOD, true).box(-13.8, 0, 0.6, 0.4, 2.9, 3, DARKWOOD, true).box(-9, 0, 0.6, 0.4, 2.9, 3, DARKWOOD, true).can(-10.6, 3.24, 0.8, 0.5, 0.6, CREAM, 0.95, 20).can(-10.6, 3.8, 0.8, 0.78, 0.05, '#f0a03c', 0.78, 20))
    const camera = lens(29, [-0.6, 6.6, 23], [-0.6, 5.0, -4])
    return shot(r.scene, camera, [l.root, a.root, b.root], [l.alien, a, b], () => r.see(camera))
  } },
  'lamps-2e': { size: [760, 900], make: () => {
    const r = station({ air: DARK, fire: true, view: { lit: [4], late: true } })
    clock(r.scene, [-3.0, 13.0, -7.7], 1.5, 2)
    const b = body(r.scene, 'lumm', [2.4, 0, -2.4], { turn: 0.35, feel: 'curious' })
    const camera = lens(36, [-0.6, 8, 17], [-1.4, 8.2, -6])
    return shot(r.scene, camera, roots(b), [b], () => r.see(camera))
  } },
  'lamps-2f': { size: [860, 860], make: () => {
    const { scene } = stage({ ...INSIDE, sky: ['#5a3a3a', '#5a3a3a'], power: 0.75, shade: 20 })
    table(scene, '#b07a50')
    const dough = soft(scene, (c) => c.add([new T.SphereGeometry(2.6, 30, 18).scale(1.15, 0.46, 0.86).translate(0, 0.9, 0), new T.SphereGeometry(1.2, 22, 14).scale(1.2, 0.5, 0.8).translate(1.6, 1.2, 0.8)], paint('#f4e2be')))
    build(scene, (m) => { m.can(3.5, 0, -2.7, 1.2, 0.2, BRASS, 1.3, 20).can(3.5, 0.2, -2.7, 0.42, 2.6, CREAM, 0.4, 14).bar([3.5, 2.8, -2.7], [3.5, 3.1, -2.7], 0.08, INK); const roll = dice(3); m.each(60, () => m.orb((roll() - 0.5) * 11, 0.03, (roll() - 0.4) * 8, 0.06 + roll() * 0.14, WHITE, 0.3)) })
    const f = flame(scene, [3.5, 3.0, -2.6], 0.6)
    const see = halo(scene, [3.5, 3.7, -2.3], 3.0, '#ffcf6a', 0.26)
    const hands = [-1, 1].map((k) => hand(scene, { pose: 'rest', at: [k * 1.9, 2.4, 2.3], to: [-k * 0.35, -0.35, -1], palm: [0, -1, 0.3], side: k as 1 | -1, from: [k * 3.6, 4.3, 8], size: 1.6, colors: FLOURY, rolled: 0.86 }))
    const camera = lens(33, [0, 11.5, 14], [0.2, 1.2, -0.2])
    through(scene, camera)
    return shot(scene, camera, [dough, ...hands, f], [], () => see(camera))
  } },
  'lamps-2g': { size: [930, 900], make: () => {
    const r = station({ air: DARK, view: { lit: ALL } })
    const a = body(r.scene, 'moreth', [2.6, 0, -2.4], { turn: Math.PI + 0.55, look: [-1, 5, 0], sleeves: 1 })
    const b = body(r.scene, 'lumm', [-2.0, 0, -1.6], { turn: Math.PI - 0.7, look: [3, 6, -2], feel: 'curious' })
    const camera = lens(26, [0.4, 6.2, 19], [0.4, 5.2, -3])
    return shot(r.scene, camera, roots(a, b), [a, b], () => r.see(camera))
  } },

  // 3. The cow
  'lamps-3a': { size: [1150, 860], make: () => {
    const r = station({ ajar: true })
    const c = body(r.scene, 'messenger', [15.4, 0, -6.6], { turn: Math.PI - 0.15, feel: 'tired', left: { at: [-0.5, 2.9, -1.15], does: 'fist', to: [0.6, 0.6, -0.2], palm: [0.2, 0, 1] }, right: { at: [0.5, 2.6, -1.15], does: 'fist', to: [-0.6, 0.6, -0.2], palm: [-0.2, 0, 1] } })
    bundled(c)
    const b = body(r.scene, 'lumm', [9.6, 0, -1.0], { turn: -0.75, feel: 'surprised', look: [15, 5, -6] })
    near(r.scene, (m) => { const roll = dice(9); m.each(46, () => m.glow(13 + roll() * 5, roll() * 9.4, -7.2 + roll() * 3, 0.08 + roll() * 0.08, WHITE)) })
    const camera = lens(32, [10.4, 6.0, 17.5], [12.4, 4.9, -6])
    return shot(r.scene, camera, roots(b, c), [b, c], () => r.see(camera))
  } },
  'lamps-3b': { size: [1550, 860], make: () => {
    const r = station({})
    const c = body(r.scene, 'messenger', [-8.6, 0, -1.8], { turn: Math.PI - 0.5, feel: 'worried', look: [2, 5, 2], left: { on: [-0.36, 2.75, -1.35], along: [0, 1, 0], palm: [1, 0, 0.2], grip: 'hold' }, right: { on: [0.36, 2.75, -1.35], along: [0, 1, 0], palm: [-1, 0, 0.2], grip: 'hold' } })
    bundled(c)
    build(c.root, (m) => m.can(0, 2.35, -1.35, 0.36, 0.8, CREAM, 0.42, 16))
    const a = body(r.scene, 'moreth', [0.8, 0, -2.2], { turn: Math.PI + 0.95, look: [-8, 5, -1], feel: 'worried', sleeves: 0 })
    const camera = lens(27, [-3.6, 5.8, 21], [-3.8, 4.7, -3])
    return shot(r.scene, camera, roots(a, c), [a, c], () => r.see(camera))
  } },
  'lamps-3c': { size: [1400, 860], make: () => {
    const { scene } = stage(INSIDE)
    const sky = new T.Mesh(new T.PlaneGeometry(200, 90), flat('#16204c')); sky.position.set(0, 20, -60); scene.add(sky)
    const g = valley(scene, { lit: ALL }); g.root.scale.setScalar(0.24); g.root.position.set(0, 2.4, -30)
    build(scene, (m) => { m.box(0, -1.2, -3, 60, 1.2, 5, WOOD, true).box(0, 0, -5.4, 60, 0.4, 0.6, WHITE, true); for (const x of [-13.6, 13.6]) m.box(x, -1, -5, 0.9, 20, 0.8, DARKWOOD, true) })
    const h = hand(scene, { pose: 'point', at: [6.4, 2.5, 1.2], to: [-0.72, 0.34, -0.6], palm: [-0.5, -0.8, 0], side: 1, from: [11.4, 0.4, 6.4], size: 1.9, colors: ['#5a9a9a', '#b8472f', '#8a3a2a'], rolled: 0.2 })
    const camera = lens(30, [0, 4.6, 21], [0, 4.6, -4])
    return shot(scene, camera, [h], [], () => g.see(camera))
  } },
  'lamps-3d': { size: [1400, 860], make: () => {
    const r = station({})
    const a = body(r.scene, 'moreth', [4.8, 0, -1.6], { turn: Math.PI + 0.75, look: [-1, 4.6, -2], feel: 'worried', right: { at: [1.0, 2.7, -1.35], does: 'open', palm: [0, 1, 0], to: [0.2, 0.2, -1] } })
    const b = body(r.scene, 'lumm', [-0.8, 0, -3.4], { turn: 0.2, feel: 'surprised' })
    const camera = lens(27, [1.2, 6.6, 20], [1.4, 5.7, -4])
    return shot(r.scene, camera, roots(a, b), [a, b], () => r.see(camera))
  } },
  'lamps-3e': { size: [1300, 860], make: () => {
    const r = station({ table: true })
    const a = body(r.scene, 'moreth', [2.7, 0, -1.3], { turn: Math.PI + 0.3, look: [0, 3.2, 2.4], feel: 'busy', left: { at: [-1.15, 3.3, -2.5], does: 'flat', palm: [0, -1, 0], to: [0.1, 0, -1] }, right: { at: [0.9, 3.5, -2.5], does: 'open', palm: [0.7, -0.5, 0], to: [-0.3, 0.2, -1] } })
    build(r.scene, (m) => {
      m.box(0, 3.24, 2.2, 7.4, 0.12, 3.8, '#8a4a3e', true)
      for (const [k, h] of [[-1, 1.2], [1, 0.35]] as const) m.box(k * 1.75, 3.34, 2.2, 3.3, h, 3.5, PAPER, true).each(7, (i) => m.box(k * 1.75, 3.34 + h, 1.0 + i * 0.4, 2.4, 0.02, 0.05, '#8a7a90', true))
    })
    for (const [i, a] of [0.35, 1.75, 2.15].entries()) soft(r.scene, (c) => c.add([new T.BoxGeometry(3.2, 0.03, 3.4).translate(1.6, 0, 0).rotateZ(a).translate(0.05, 3.9 - i * 0.02, 2.2)], paint(i % 2 ? PAPER : '#f4e4c0')))
    const camera = lens(27, [0.4, 9.2, 19], [0.2, 4.6, 0])
    return shot(r.scene, camera, roots(a), [a], () => r.see(camera))
  } },
  'lamps-3f': { size: [1650, 860], make: () => {
    const { scene } = stage({ ...INSIDE, sky: ['#7a5444', '#7a5444'], way: [-0.3, 0.7, 1], power: 0.55, much: 0.82 })
    cow(scene)
    const h = hand(scene, { pose: 'flat', at: [10.4, -5.0, 0.6], to: [-0.5, 0.86, 0], palm: [0, 0, -1], side: 1, from: [14.2, -11.5, 2.6], size: 2.3, colors: WRITES })
    return shot(scene, lens(30, [0, 0.2, 25.5], [0, 0.2, 0]), [h])
  } },

  // 4. The vote
  'lamps-4a': { size: [2200, 800], make: () => {
    const g = gallery({ rail: false, warm: false })
    const arc = Array.from({ length: 7 }, (_, i): [number, number] => [-27 + i * 9, 15.9 + Math.sin((i / 6) * Math.PI) * 1.9])
    arc.forEach(([x, y], i) => { const o = new T.Mesh(new T.CircleGeometry(1.45, 40), flat('#f4f0dc', i === 6 ? 1 : 0.18 + i * 0.09)); o.position.set(x, y, 0); g.scene.add(o) })
    const a = body(g.scene, 'moreth', [1.9, 0, 0.6], { turn: Math.PI + 0.25, feel: 'tired', left: { on: [-0.95, 4.5, -1.25], along: [0, 1, 0], palm: [1, 0, 0], grip: 'hold' } })
    build(a.root, (m) => m.bar([-0.95, 3.4, -1.25], [-0.95, 6.4, -1.25], 0.1, CREAM).orb(-0.95, 3.4, -1.25, 0.2, RED))
    const b = body(g.scene, 'lumm', [6.4, 0, 0.6], { turn: Math.PI - 0.2, feel: 'tired' })
    const camera = lens(27, [0, 9.4, 46], [0, 8.4, 0])
    return shot(g.scene, camera, roots(a, b), [a, b], () => g.see(camera))
  } },
  'lamps-4b': { size: [1150, 1200], make: () => {
    const g = homes()
    const camera = lens(32, [0, 0, 41], [0, 0, 0])
    return shot(g.scene, camera, g.who, [], (_, s) => { g.tick(s); g.see(camera) })
  } },
  'lamps-4c': { size: [1330, 860], make: () => {
    const scene = votes(9)
    const all = writing(scene, [1.2, 0.2, 5.0], 1.35, WRITES)
    return shot(scene, lens(33, [0.4, 17, 13.5], [0.4, 0, 1.2]), all)
  } },
  'lamps-4d': { size: [1270, 860], make: () => {
    const scene = votes(10)
    const all = writing(scene, [3.35, 0.2, 4.4], 1.35, WRITES)
    return shot(scene, lens(24, [1.6, 13.5, 13.5], [1.7, 0, 3.9]), all)
  } },

  // 5. Good night
  'lamps-5a': { size: [1350, 800], make: () => {
    const r = station({ view: { lit: ALL } })
    glass(r.scene, [-1.2, 0, -2.6], -0.85)
    const b = body(r.scene, 'lumm', [-3.5, 0, -0.55], { turn: -0.85, lean: 0.12, left: { on: [-0.32, 3.75, -1.75], along: [0, 0.4, -1], palm: [1, 0, 0], grip: 'hold' }, right: { on: [0.32, 3.75, -1.75], along: [0, 0.4, -1], palm: [-1, 0, 0], grip: 'hold' } })
    const a = body(r.scene, 'moreth', [5.6, 0, -2.4], { turn: Math.PI + 0.8, look: [-1, 4, -1], feel: 'tired' })
    const camera = lens(29, [1.2, 7.0, 21], [1.2, 5.5, -4])
    return shot(r.scene, camera, roots(a, b), [a, b], () => r.see(camera))
  } },
  'lamps-5c': seen([3, 4, 5], VILLAGES[3], 16, [4]),
  'lamps-5d': { size: [1300, 860], make: () => {
    const { scene } = stage(INSIDE)
    build(scene, (m) => m.box(0, -1, 0, 60, 1, 40, WOOD, true))
    const b = draughts(scene, [0, 0, 0], 1, { turn: 0.12, gone: [[3, 5], [2, 2], [4, 2]] })
    build(b, (m) => piece(m, square(3, 1.0), CREAM))
    // two of the dark ones lie next to it now
    build(scene, (m) => { piece(m, [-6.4, 0, 1.2], INK); piece(m, [-6.2, 0, 2.5], INK) })
    const [x, y, z] = square(3, 1.0)
    const at = b.localToWorld(v([x, y + 0.2, z]))
    const h = grab(scene, { pose: 'pinch', on: [at.x + 0.05, at.y + 0.15, at.z + 0.2], along: [0, 1, 0], to: [-0.55, -0.5, -0.7], palm: [-0.2, -0.9, 0.3], side: 1, from: [6.4, 3.8, 7.4], size: 1.3, colors: WRITES })
    return shot(scene, lens(27, [0.6, 12.5, 14], [0.3, 0.3, -0.6]), [b, h])
  } },
  'lamps-5e': { size: [2200, 640], make: () => {
    const g = gallery({ rail: false, warm: false, lit: [4, 5, 6, 7, 8, 9] })
    build(g.scene, (m) => m.box(HOOK(2) + 1.9, 0, 0.9, 2.6, 2.1, 2.2, WOOD, true).box(HOOK(2) + 1.9, 0.9, 2.05, 2.8, 0.3, 0.2, DARKWOOD, true))
    // two wet fingers, on the third one
    const [on, way]: [V, number] = [[HOOK(2) + 1.9, 2.1, 0.7], Math.PI - 0.95]
    const b = body(g.scene, 'lumm', on, { turn: way, feel: 'busy', look: [HOOK(2), 7.4, 2.4], right: { on: into('lumm', on, way, [HOOK(2) + 0.72, 7.5, 2.9]), along: [0, 1, 0], to: into('lumm', [0, 0, 0], way, [-1, 0.3, 0.2]), palm: [0, -1, 0], grip: 'pinch' } })
    const a = body(g.scene, 'moreth', [HOOK(6) + 1.2, 0, 0], { turn: Math.PI + 0.9, feel: 'tired', look: [-6, 6, 2] })
    near(g.scene, (m) => { for (const i of [0, 1, 2]) m.each(4, (j) => m.glow(HOOK(i) + (j % 2 ? 0.16 : -0.12) * (j + 1), 8.9 + j * 0.42 - 1.2 * 0, 3.4, 0.17 + j * 0.05, '#7f8fc0')) })
    const camera = lens(20, [0, 6.4, 40], [0, 5.7, 0])
    return shot(g.scene, camera, roots(a, b), [a, b], () => g.see(camera))
  } },

  // 6. Breathing
  'lamps-6a': { size: [1400, 800], make: () => {
    const { scene } = stage({ ...COLD, shade: 40 })
    ground(scene, '#5a74b4')
    build(scene, (m) => {
      m.orb(-20, -8, -40, 26, '#34498a', 0.6).orb(24, -10, -46, 32, '#2f4280', 0.6)
      m.box(0, 0.05, 1.8, 90, 0.05, 0.5, '#8fa6dc', true).box(0, 0.05, -2.4, 90, 0.05, 0.5, '#8fa6dc', true)
      m.box(0, 2.2, 0, 13, 0.5, 5.4, WOOD, true).box(0, 2.7, 2.6, 13, 0.7, 0.3, DARKWOOD, true).box(0, 2.7, -2.6, 13, 0.7, 0.3, DARKWOOD, true).box(-9.6, 2.3, 0, 7, 0.4, 0.5, DARKWOOD, true)
      for (const x of [-4.2, 4.2]) for (const z of [-3, 3]) m.arch(x, 1.8, z, 1.6, 0.34, DARKWOOD, 0, 1).each(6, (i) => { const a = i * 1.047; m.bar([x, 1.8, z], [x + Math.cos(a) * 1.6, 1.8 + Math.sin(a) * 1.6, z], 0.2, WOOD) }).orb(x, 1.8, z + 0.15 * Math.sign(z), 0.4, BRASS)
      for (const x of [-4.4, -0.2, 4.0]) { m.can(x, 2.7, 0, 1.55, 1.4, '#a4623e', 1.85, 22).can(x, 4.1, 0, 1.85, 1.4, '#a4623e', 1.55, 22); for (const y of [2.95, 4.95]) m.can(x, y, 0, 1.75, 0.3, INK, 1.75, 22); m.word('OIL', x, 4.1, 1.95, 0.9, CREAM) }
    })
    // the spoon goes along
    build(scene, (m) => m.arch(4.0, 5.5, 0, 0.35, 0.12, CREAM, 0, 1).bar([4.35, 5.3, 1.2], [5.5, 4.4, 2.0], 0.09, CREAM).bar([4.0, 5.5, 0.3], [4.35, 5.3, 1.2], 0.09, CREAM))
    const sp = spoon(scene, [5.5, 4.5, 2.1], [6.1, 2.2, 3.3], [0, 0.4, 1], true, 1.4)
    const c = body(scene, 'messenger', [-13.2, 0, 0], { turn: Math.PI / 2, feel: 'happy', left: { on: [-0.9, 2.2, 0.9], along: [0.2, 0, 1], palm: [1, 0, 0], grip: 'hold' }, right: { on: [0.9, 2.2, 0.9], along: [-0.2, 0, 1], palm: [-1, 0, 0], grip: 'hold' } })
    bundled(c)
    for (const k of [-1, 1]) build(c.root, (m) => m.bar([k * 0.95, 2.2, -0.2], [k * 0.7, 2.15, 4.6], 0.24, DARKWOOD))
    near(scene, (m) => { const roll = dice(19); m.each(80, () => m.glow(-22 + roll() * 40, roll() * 15, -8 + roll() * 14, 0.1 + roll() * 0.1, WHITE)) })
    const camera = lens(30, [-3.2, 6.4, 30], [-3.0, 4.6, 0])
    return shot(scene, camera, [c.root, sp], [c])
  } },
  'lamps-6b': { size: [2100, 720], make: () => {
    const { scene } = stage({ ...DARK, sky: ['#1a1a38', '#1a1a38'], shade: 60 })
    build(scene, (m) => {
      m.each(60, (i) => m.box(0, -0.3, 14 - i * 4, 60, 0.3, 3.92, i % 2 ? '#5a4f74' : '#62577c', true))
      for (const k of [-1, 1]) m.box(k * 19, 0, -90, 1, 24, 240, '#4a4270', true).each(22, (i) => m.box(k * 18.2, 0, 8 - i * 9, 1.2, 24, 1.4, '#5a5284', true))
      // beds, as far as one can see
      for (const k of [-1, 1]) m.each(24, (i) => { const z = 6 - i * 8; m.box(k * 11.6, 1.2, z, 9.6, 0.8, 4.6, '#c4c0dc', true).box(k * 9.8, 2.0, z, 6.4, 0.9, 4.7, ['#a8545a', '#4f7a8a', '#8a7a4a', '#6a5a94'][(i + (k > 0 ? 2 : 0)) % 4], true).box(k * 15.4, 2.0, z, 2.2, 0.7, 3.4, '#e8e4f4', true).box(k * 16.8, 0, z, 0.5, 4.6, 4.8, DARKWOOD, true).box(k * 6.8, 0, z, 0.4, 2.9, 4.8, DARKWOOD, true).orb(k * 14.8, 3.1, z, 0.95, ['#6a8a5a', '#c9a05a', '#8a92a0', '#b8604a', '#5a9a9a'][(i * 3 + (k > 0 ? 1 : 0)) % 5], 0.85) })
    })
    const c = body(scene, 'nurse', [3.4, 0, -8], { turn: Math.PI + 1.1, feel: 'worried', look: [14, 3, -2], right: { on: [1.15, 4.6, -1.0], along: [0, 0, 1], palm: [0, -1, 0], grip: 'hold' }, left: { on: [-0.7, 3.3, -1.5], along: [0, 0.2, -1], palm: [0.6, -0.7, 0], grip: 'pinch', to: [0.2, 0, -1] } })
    build(c.root, (m) => lamp(m, 1.15, 4.75, -1.0, true, 0.75))
    const sp = spoon(c.root, [-0.7, 3.3, -1.3], [-0.6, 3.6, -3.3], [0, 1, 0], true, 1.2)
    const l = new T.PointLight('#ffc870', 60, 24, 1.2); l.position.set(7.4, 7.5, -4); scene.add(l)
    const see = halo(scene, [c.spot([1.15, 3.4, -1.0]).x, 3.8, -6.2], 3.6, '#ffcf6a', 0.26)
    const camera = lens(34, [0, 8.4, 20], [0, 4.6, -10])
    return shot(scene, camera, [c.root, sp], [c], () => see(camera))
  } },
  'lamps-6c': { size: [860, 960], make: () => bed('first', false) },
  'lamps-6d': { size: [860, 960], make: () => bed('first', true) },
  'lamps-6e': { size: [860, 960], make: () => bed('second', true) },
  'lamps-6f': { size: [860, 960], make: () => bed('child', true) },
  'lamps-6g': { size: [1330, 900], make: () => {
    const r = station({ air: { ...DARK, much: 0.72, power: 0.5 }, fire: false, view: { candle: true } })
    const a = body(r.scene, 'moreth', [-0.1, 0, 0.6], { turn: Math.PI / 2 + 0.25, feel: 'tired', look: [-8, 4.5, 4], left: { at: [-0.3, 2.2, -0.5] }, right: { at: [0.3, 2.2, -0.5] } })
    const b = body(r.scene, 'lumm', [2.6, 0.35, 0.6], { turn: -Math.PI / 2 - 0.3, feel: 'curious', look: [8, 6, 6], left: { at: [-0.3, 2.2, -0.5] }, right: { at: [0.3, 2.2, -0.5] } })
    build(r.scene, (m) => m.box(1.2, 0, 0.6, 7, 1.0, 3, WOOD, true))
    a.root.position.y = b.root.position.y = -0.3
    // under one coat, what there is of it
    soft(r.scene, (c) => c.add([new T.CylinderGeometry(1.7, 2.6, 2.7, 30, 1, true).scale(1.35, 1, 0.95).translate(1.2, 2.2, 0.6)], paint(COAT)).add(new T.TorusGeometry(2.6, 0.12, 8, 40).scale(1.35, 0.95, 1).rotateX(Math.PI / 2).translate(1.2, 0.95, 0.6), paint(HEM)))
    const camera = lens(27, [1.2, 5.6, 21], [1.2, 4.9, -2])
    return shot(r.scene, camera, roots(a, b), [a, b], () => r.see(camera))
  } },

  // 7. Furniture
  'lamps-7a': { size: [1400, 800], make: () => {
    const { scene } = stage({ ...DARK, sky: ['#4a4668', '#4a4668'], power: 0.5, shade: 24 })
    table(scene)
    // where it was, and where it was before that
    for (const [i, x] of [4.4, 2.6, 0.9].entries()) { const o = new T.Mesh(new T.RingGeometry(1.0, 1.16, 40).rotateX(-Math.PI / 2), flat(['#8f6446', '#7f5439', '#6d442c'][i])); o.position.set(x, 0.02, 0); scene.add(o) }
    const cup = build(scene, (m) => m.can(0, 0, 0, 1.05, 2.1, CREAM, 1.35, 26).can(0, 1.98, 0, 1.18, 0.14, '#8a4a2a', 1.2, 24).arch(1.4, 1.1, 0, 0.6, 0.24, CREAM, -0.5, 0.5).can(0, 0.5, 0, 1.17, 0.28, '#3a62b8', 1.2, 26), [-1.2, 0, 0])
    cup.rotation.z = 0.1
    near(scene, (m) => { for (const [x, y, z] of [[-2.0, 2.9, 0.3], [-2.5, 2.5, 0.2], [-1.5, 3.3, 0]] as const) m.orb(x, y, z, 0.17, '#8a4a2a', 1.3); for (const y of [0.7, 1.4, 2.0]) m.bar([1.4, y, 0.4], [2.7 + (y > 1 ? 0.6 : 0), y, 0.4], 0.08, INK) })
    return shot(scene, lens(30, [0.4, 6.4, 15.5], [0.6, 1.7, 0]), [cup])
  } },
  'lamps-7b': { size: [2150, 800], make: () => {
    const { scene } = stage({ ...COLD, shade: 40 })
    ground(scene, '#5a74b4', -9)
    build(scene, (m) => {
      for (const [x, z, r, c] of [[-50, -110, 40, '#2b3f78'], [10, -130, 52, '#34487f'], [64, -110, 40, '#2b3f78'], [-24, -70, 30, '#3d558e'], [40, -76, 36, '#47609a']] as const) m.orb(x, -20, z, r, c, 0.6)
      m.each(20, (i) => m.box(-38 + i * 4, -0.5, 1, 3.92, 0.5, 8, i % 2 ? '#5a4a60' : '#625068', true)).box(0, 2.7, -3, 90, 0.4, 0.5, DARKWOOD, true).box(0, 3.1, -3, 90, 0.26, 0.8, WHITE, true).each(46, (i) => m.box(-45 + i * 2, 0, -3, 0.24, 2.7, 0.24, DARKWOOD, true)).box(0, 0, -3.4, 90, 0.3, 1, WHITE, true)
      m.box(0, 10.2, -2.4, 90, 0.7, 0.7, DARKWOOD, true).each(5, (i) => lamp(m, -13 + i * 8, 10.1, -2.4, false, 1.05))
    })
    const a = body(scene, 'moreth', [1.9, 0, -1.2], { turn: 0.05, left: { at: [-1.0, 3.15, -1.15], does: 'rest', palm: [0, -1, 0], to: [0, 0, -1] }, right: { at: [1.0, 3.15, -1.15], does: 'rest', palm: [0, -1, 0], to: [0, 0, -1] } })
    const b = body(scene, 'lumm', [-2.4, 0, -1.2], { turn: -0.1, left: { at: [-0.9, 4.05, -1.2], does: 'rest', palm: [0, -1, 0], to: [0, 0, -1] }, right: { at: [0.9, 4.05, -1.2], does: 'rest', palm: [0, -1, 0], to: [0, 0, -1] } })
    near(scene, (m) => { const roll = dice(23); m.each(90, () => m.glow(-24 + roll() * 48, -4 + roll() * 20, -20 + roll() * 16, 0.12 + roll() * 0.12, WHITE)) })
    return shot(scene, lens(30, [0, 7.4, 21], [0, 5.6, -6]), roots(a, b), [a, b])
  } },
  'lamps-7c': { size: [1330, 860], make: () => {
    const r = station({ air: DARK, fire: false, view: 'glow' })
    const a = body(r.scene, 'moreth', [4.4, 0, -3.2], { turn: 0.3 })
    const b = body(r.scene, 'lumm', [-1.8, 0, -3.0], { turn: -0.25 })
    const camera = lens(28, [1, 6.8, 20], [1, 6.4, -6])
    return shot(r.scene, camera, roots(a, b), [a, b], () => r.see(camera))
  } },
  'lamps-7d': { size: [1270, 860], make: () => {
    const { scene } = stage({ ...COLD, shade: 40 })
    ground(scene, '#6a84c0')
    build(scene, (m) => { for (const z of [-0.8, 0.8]) m.box(14, 0.02, z, 24, 0.05, 0.34, '#4a62a0', true); for (const z of [-0.9, 0.9]) m.bar([1.2, 0.3, z], [7.6, 0.3, z], 0.3, DARKWOOD).bar([1.2, 0.3, z], [0.3, 1.3, z], 0.3, DARKWOOD); m.box(4.4, 0.6, 0, 6.2, 0.3, 2.6, WOOD, true).each(5, (i) => m.bar([1.8, 1.25 + (i > 2 ? 0.85 : 0), -0.9 + (i % 3) * 0.9 + (i > 2 ? 0.45 : 0)], [7.2, 1.25 + (i > 2 ? 0.85 : 0), -0.9 + (i % 3) * 0.9 + (i > 2 ? 0.45 : 0)], 0.84, i % 2 ? '#a8703f' : '#b87e48')) })
    const c = body(scene, 'messenger', [-2.2, 0, 0], { turn: Math.PI - 0.1, feel: 'happy', look: [-3, 16, 16], talk: true, left: { at: [-1.9, 4.7, -0.5], does: 'open', to: [-0.3, 1, 0], palm: [0, 0, -1] }, right: { at: [1.9, 4.7, -0.5], does: 'open', to: [0.3, 1, 0], palm: [0, 0, -1] } })
    bundled(c)
    return shot(scene, lens(26, [-0.4, 14, 21], [1.0, 2.4, 0]), [c.root], [c])
  } },
  'lamps-7e': { size: [1650, 860], make: () => {
    const g = gallery({ lit: [], warm: true, air: { ...COLD, sun: '#ffb48a', way: [0.8, 0.5, 0.5], power: 0.8 } })
    const b = body(g.scene, 'lumm', [-3.2, 1.0, 0.6], { turn: Math.PI + 0.3, feel: 'happy', talk: true, left: { at: [-1.9, 4.3, -0.4], does: 'open', to: [-0.6, 0.8, 0], palm: [0, 0, -1] }, right: { at: [1.9, 4.3, -0.4], does: 'open', to: [0.6, 0.8, 0], palm: [0, 0, -1] } })
    const a = body(g.scene, 'moreth', [5.0, 0, 0.9], { turn: Math.PI - 0.35, feel: 'happy', look: [-3, 5, 1], right: { at: [1.0, 5.6, -1.2], does: 'flat', to: [0, 1, -0.2], palm: [0, 0, -1] } })
    build(g.scene, (m) => { for (const x of [-4.6, -1.8]) m.bar([x, 0.2, 2.6], [x + (x < -3 ? -0.5 : 0.5), 0.7, 2.6], 0.09, CREAM) })
    const camera = lens(27, [1.0, 7.0, 25], [0.8, 5.4, 0])
    return shot(g.scene, camera, roots(a, b), [a, b], () => g.see(camera))
  } },

  // 8. Two o'clock
  'lamps-8a': { size: [1450, 860], make: () => {
    const { scene } = stage(DARK)
    const sky = new T.Mesh(new T.PlaneGeometry(200, 90), flat('#16204c')); sky.position.set(0, 20, -60); scene.add(sky)
    const g = valley(scene, {}); g.root.scale.setScalar(0.16); g.root.position.set(0, 1.6, -30)
    build(scene, (m) => { m.box(0, -1, 0, 60, 1, 11, WOOD, true); m.box(-10.4, -1, -6, 0.9, 20, 0.8, DARKWOOD, true); m.box(0, 0, -6, 60, 0.6, 0.6, WHITE, true).box(9.5, 0, -2.4, 3.6, 0.4, 1.6, DARKWOOD, true) })
    const b = draughts(scene, [-1.4, 0, 0], 1, { turn: 0.12, gone: [[3, 5], [2, 2], [4, 2]] })
    build(b, (m) => piece(m, square(3, 1.0), CREAM))
    clock(scene, [8.6, 3.0, -2.2], 2.0, 2)
    const camera = lens(30, [1.6, 9.6, 20], [1.2, 1.7, -1])
    return shot(scene, camera, [b], [], () => g.see(camera))
  } },
  'lamps-8b': { size: [1050, 860], make: () => {
    const r = station({ air: DARK, fire: true, view: {} })
    const a = body(r.scene, 'moreth', [1.0, 0, -4.0], { turn: 0, left: { at: [-1.0, 3.3, -1.5], does: 'rest', palm: [0, -1, 0], to: [0, 0, -1] }, right: { at: [1.0, 3.3, -1.5], does: 'rest', palm: [0, -1, 0], to: [0, 0, -1] } })
    const camera = lens(30, [-0.6, 7.6, 17], [0.4, 6.4, -6])
    return shot(r.scene, camera, roots(a), [a], () => r.see(camera))
  } },
  // from outside: a face, and what is left of the coat
  'lamps-8c': { size: [1080, 860], make: () => {
    const { scene } = stage({ ...COLD, way: [-0.3, 0.6, 0.9], power: 0.7 })
    const wall = new T.Shape([[-30, -20], [30, -20], [30, 20], [-30, 20]].map(([x, y]) => new T.Vector2(x, y)))
    wall.holes.push(new T.Path([[-5, 1.6], [-5, 8], [5, 8], [5, 1.6]].map(([x, y]) => new T.Vector2(x, y))))
    soft(scene, (c) => c.add([new T.ExtrudeGeometry(wall, { depth: 0.6, bevelEnabled: false })], paint('#6a5478')))
    build(scene, (m) => { m.box(0, -2, -10, 40, 20, 0.5, '#4a3448', true).box(0, 1.2, 0.8, 12, 0.6, 1.4, WHITE, true).box(0, 8, 0.6, 11.4, 0.6, 0.5, DARKWOOD, true).box(0, 1.6, 0.3, 0.3, 6.4, 0.3, DARKWOOD, true); for (const k of [-1, 1]) m.box(k * 5, 1.6, 0.6, 0.5, 6.6, 0.5, DARKWOOD, true).orb(k * 4.4, 1.9, 0.4, 0.9, '#e8f0fc', 0.6, 0.3) })
    const a = body(scene, 'moreth', [2.3, 0, -2.4], { turn: Math.PI + 0.1, feel: 'worried', look: [1, 5, 40], left: { at: [-0.9, 4.4, -1.55], does: 'flat', palm: [0, 0, -1], to: [0.45, 1, 0] } })
    const at = a.spot([-0.72, 5.2, -1.95])
    const rag = soft(scene, (c) => c.add([new T.SphereGeometry(0.7, 18, 12).scale(1.15, 0.85, 0.2).translate(at.x, at.y, -0.1), new T.SphereGeometry(0.42, 14, 10).scale(1.0, 1.3, 0.3).translate(at.x + 0.35, at.y - 0.8, -0.1)], paint(COAT)))
    const pane = new T.Mesh(new T.PlaneGeometry(10, 6.4), flat('#9fc0f0', 0.09)); pane.position.set(0, 4.8, 0.05); scene.add(pane)
    for (const [i, r] of [1.7, 1.35].entries()) { const o = new T.Mesh(new T.RingGeometry(r, r + 0.1, 40, 1, 0.4, 2.4), flat('#dfe8ff', 0.6)); o.position.set(at.x, at.y, 0.2 + i * 0.01); scene.add(o) }
    return shot(scene, lens(28, [0.6, 5.6, 19], [0.6, 5.0, 0]), [a.root, rag], [a])
  } },
  'lamps-8d': { size: [1350, 860], make: () => {
    const g = gallery({ lit: [5], warm: false, rail: true })
    const a = body(g.scene, 'moreth', [2.4, 0, 1.0], { turn: Math.PI + 0.4, feel: 'worried', look: [0, 7.6, 2.4], left: { at: [-0.7, 5.0, -1.2], does: 'flat', to: [-0.2, 1, -0.2], palm: [0.4, 0, -1] } })
    const camera = lens(30, [-1, 8.0, 36], [-1, 6.4, 0])
    return shot(g.scene, camera, roots(a), [a], () => g.see(camera))
  } },
  'lamps-8e': { size: [1130, 860], make: () => {
    const { scene } = stage(COLD)
    table(scene, '#8a6858')
    const at = signal(scene, 0.62)
    const h = grab(scene, { pose: 'hold', on: at.toArray() as V, along: [0, 0, 1], palm: [0.25, -0.9, 0], side: 1, from: [8.6, 9.6, 9], size: 1.3, colors: WRITES })
    // and somebody holds out a cup
    const on: V = [6.6, 3.0, 3.4]
    const cup = build(scene, (m) => m.can(...on, 0.62, 1.4, CREAM, 0.8, 22).can(on[0], on[1] + 1.3, on[2], 0.7, 0.1, '#8a4a2a', 0.72, 20).can(on[0], on[1] + 0.35, on[2], 0.7, 0.2, '#3a62b8', 0.72, 22))
    const g = grab(scene, { pose: 'hold', on: [on[0] + 0.1, on[1] + 0.75, on[2]], along: [0, 1, 0], palm: [-0.6, 0, -0.8], side: 1, from: [11.4, 0.6, 7], size: 1.45, colors: ['#b89c78', LUMMS, LUMMS], more: -0.3 })
    near(scene, (m) => { for (const [x, y] of [[6.4, 5.0], [6.8, 5.6], [6.5, 6.2]]) m.orb(x, y, 3.4, 0.24, '#b8c8f0', 1.3) })
    return shot(scene, lens(35, [2.6, 6.6, 20], [2.6, 4.2, 0]), [h, cup, g])
  } },
  'lamps-8f': { size: [1200, 860], make: () => {
    const { scene } = stage({ ...COLD, sky: ['#4a5a9a', '#7a78b0', '#c08aa8', '#f0b090', '#ffd8a0'], sun: '#ffd0a0', way: [-0.7, 0.4, 0.5], power: 0.75, stars: 0, over: '#d0c8f4', much: 0.7 })
    build(scene, (m) => { m.each(12, (i) => m.box(-22 + i * 4, -0.5, 0, 3.92, 0.5, 9, i % 2 ? '#8a6858' : '#947060', true)); for (const [x, r] of [[-26, 24], [20, 30]]) m.orb(x, -13, -60, r, '#b8a8d0', 0.7); m.box(0, -30, -30, 300, 29, 12, '#d8d0ec', true).box(3.6, 0, 0.8, 3.4, 1.5, 2.4, WOOD, true).box(-3.0, 0, 0.6, 2.4, 3.1, 2.4, DARKWOOD, true).can(6.4, 0, 1.4, 0.4, 0.8, CREAM, 0.5, 18).can(6.4, 0.72, 1.4, 0.44, 0.06, '#8a4a2a', 0.46, 18) })
    // the one lamp, small, with its flap
    const g = new T.Group(); g.position.set(-3.0, 3.1, 0.6); g.scale.setScalar(0.5); scene.add(g)
    build(g, (m) => { m.box(0, 0, 0, 4.4, 0.5, 4.2, BRASS, true).box(0, 0.5, 0, 3.6, 4.4, 3.4, '#8a4a3e', true).box(0, 4.9, 0, 4.2, 0.4, 4, BRASS, true).can(0, 5.3, 0, 1.4, 0.9, '#8a4a3e', 0.7, 18).box(-2.0, 0.9, 0, 0.3, 3.6, 3, '#fff4c4', true); m.each(4, (i) => m.box(-2.35, 0.7 + i * 0.86, 0, 0.18, 0.8, 3, '#5f7088', true)); m.bar([2.2, 3.4, 1.0], [3.4, 4.6, 1.0], 0.36, INK) })
    const a = body(scene, 'moreth', [1.0, 0, 0.4], { turn: Math.PI / 2 + 0.5, feel: 'tired', look: [-30, 6, 6], right: { on: [0.2, 4.75, -2.05], along: [0.6, 0.6, -0.5], palm: [0, -1, 0], grip: 'hold' } })
    const b = body(scene, 'lumm', [3.9, 0.2, 0.7], { turn: Math.PI - 0.1, lean: -0.05, feel: 'tired', look: [4, 0, 8], left: { at: [-0.7, 1.9, -0.9] }, right: { at: [0.7, 1.9, -0.9] } })
    return shot(scene, lens(29, [1.0, 5.8, 20], [1.0, 4.2, 0]), roots(a, b), [a, b])
  } },

  // 9. The morning after
  'lamps-9': { size: [2000, 1500], make: () => {
    const { scene } = stage({ ...DAY, way: [-0.7, 0.62, 0.35], power: 0.8, much: 0.62, shade: 80 })
    taken(scene, SPOTS, [[44, -38], [30, -24], [4, -20], [-24, -19], [-46, -12], [-34, 1], [-8, 3], [14, 4], [22, 11], [6, 13], [-20, 11], [-36, 18], [-30, 30], [0, 30], [34, 27], [48, 6], [46, -20], [46, -37]], [45, -41, -0.35, 0.95])
    const a = body(scene, 'moreth', [16.6, 0, 37], { turn: 0.25, feel: 'worried', look: [0, 9, 0] })
    const b = body(scene, 'lumm', [12.8, 0, 38], { turn: 0.1, feel: 'worried' })
    return shot(scene, lens(46, [2, 74, 80], [2, 0, -3]), roots(a, b), [a, b])
  } },
  'lamps-10s': { size: [2700, 300], share: 1, make: () => {
    const { scene } = stage({ ...DAY, way: [-0.5, 0.6, 0.6], power: 0.8, much: 0.62, shade: 110 })
    const back = new T.Mesh(new T.PlaneGeometry(900, 60), flat('#b4c8e2')); back.position.set(0, 20, -120); scene.add(back)
    taken(scene, [-62, -48.5, -35, -21.5, -8, 5.5, 19, 32.5, 46].map((x) => [x, -5, 0]), [[-90, 7], [-40, 7.4], [0, 6.8], [40, 7.4], [64, 7], [90, 7.6]], [66, -2, -0.25, 0.72], { k: 0.36, wide: 4.8 })
    return shot(scene, lens(3.5, [0, 78, 290], [0, 3.4, 0]), [])
  } },

  // 10. Glad to see somebody
  'lamps-10a': { size: [2150, 800], make: () => {
    const scene = road()
    const [o, x, y, z] = [carrier(scene, 'osk', [4.4, 0, 1.6], 2.35, { talk: true }, 6.4), carrier(scene, 'second', [12.6, 0, -1.4], 2.2, { talk: true }, 6.4), carrier(scene, 'third', [20.4, 0, 1.6], 2.2, { talk: true }, 6.4), carrier(scene, 'fourth', [28, 0, -1.4], 2.2, { talk: true }, 6.4)]
    const a = body(scene, 'moreth', [-9.6, 0, -0.6], { turn: -Math.PI / 2 - 0.35, feel: 'tired', look: [6, 5, 0] })
    const b = body(scene, 'lumm', [-12.6, 0, 1.6], { turn: -Math.PI / 2 - 0.3, feel: 'tired', look: [6, 5, 0], left: { at: [-0.7, 2.2, -1.9], does: 'fist', to: [0.2, 0.1, -1], palm: [0.5, -1, 0] } })
    near(scene, (m) => { for (const [x0, y0] of [[8, 9.2], [16, 9.8], [23.6, 9.0]]) m.glow(x0, y0, 1, 0.42, INK, 0.75).bar([x0 + 0.36, y0, 1], [x0 + 0.36, y0 + 1.9, 1], 0.13, INK).bar([x0 + 0.36, y0 + 1.9, 1], [x0 + 1.1, y0 + 1.4, 1], 0.2, INK) })
    return shot(scene, lens(27, [3.6, 6.8, 36], [3.6, 5.4, 0]), roots(o, x, y, z, a, b), [o, x, y, z, a, b])
  } },
  'lamps-10b': { size: [1500, 860], make: () => said('osk', { turn: Math.PI - 0.5, talk: true, look: [-6, 4, 14], left: { at: [-1.9, 4.6, -1.2], does: 'open', to: [-0.4, 0.8, -0.3], palm: [0, 0.2, -1] } }, [[-1.8, 5.2, 18], [-1.4, 4.4, 0], 24]) },
  'lamps-10c': { size: [1400, 860], make: () => said('osk', { turn: Math.PI + 0.35, talk: true, look: [6, 4, 14], left: { at: [-2.4, 3.6, -1.2], does: 'open', to: [-0.7, 0.3, -0.6], palm: [0, 1, 0] } }, [[1.4, 5.0, 17], [1.0, 4.5, 0], 23]) },
  'lamps-10d': { size: [1700, 860], make: () => said('osk', { turn: Math.PI - 0.15, talk: true, look: [-5, 4, 14], left: { at: [-1.5, 4.9, -1.5], does: 'point', to: [0.1, 1, 0], palm: [0.6, 0, -1] } }, [[-0.8, 5.0, 17], [-1.6, 4.5, 0], 24], (scene) => [carrier(scene, 'second', [7.4, 0, -8], Math.PI - 0.2)]) },
  'lamps-10e': { size: [1130, 860], make: () => said('lumm', { turn: Math.PI + 0.4, feel: 'happy', talk: true, look: [8, 7, 14] }, [[0.4, 4.6, 14], [0.2, 3.9, 0], 23]) },
  'lamps-10f': { size: [1130, 860], make: () => said('moreth', { turn: Math.PI + 0.15, feel: 'neutral', look: [2, 5, 30] }, [[0.2, 5.6, 14], [0.2, 5.2, 0], 22]) },

  // 11. Far
  'lamps-11a': { size: [1450, 860], make: () => said('moreth', { turn: Math.PI + 0.45, feel: 'neutral', look: [30, 5, 30] }, [[-1.0, 4.6, 15], [-1.4, 4.4, 0], 26], (scene) => [body(scene, 'lumm', [-3.4, 0, 0.8], { turn: -Math.PI / 2 - 0.75, feel: 'surprised', look: [0, 7.4, 0.6], left: { at: [-0.7, 2.4, -1.6], does: 'fist', to: [0.2, 0.1, -1], palm: [0.5, -1, 0] } })]) },
  'lamps-11b': { size: [1050, 860], make: () => {
    const scene = road()
    const b = body(scene, 'lumm', [0, 0, 0], { turn: 0.2 })
    const h = hand(scene, { pose: 'rest', at: [2.15, 3.75, 0.5], to: [-1, 0.1, -0.2], palm: [-0.2, -1, -0.1], side: 1, from: [5.6, 5.0, 2.6], size: 1.05, colors: WRITES })
    return shot(scene, lens(22, [0.8, 5.4, 14], [0.8, 3.8, 0]), [b.root, h], [b])
  } },
  'lamps-11c': { size: [1400, 860], make: () => said('osk', { turn: Math.PI - 0.35, talk: true, look: [-7, 5, 14], left: { at: [-1.75, 1.9, -0.6] } }, [[-1.2, 5.2, 16], [-0.9, 4.5, 0], 24]) },
  'lamps-11d': { size: [2150, 860], make: () => said('moreth', { turn: Math.PI + 0.1, feel: 'neutral', look: [3, 5.4, 30] }, [[2.6, 5.9, 13], [2.6, 5.5, 0], 21]) },
  'lamps-11e': { size: [2150, 860], make: () => {
    const scene = road()
    const [o, x, y] = [carrier(scene, 'osk', [-8.6, 0, 1.4], 2.4, { talk: true, left: { at: [-1.9, 5.3, -0.8], does: 'open', to: [-0.3, 1, 0], palm: [0, 0, -1] } }, 6.4), carrier(scene, 'second', [-18.8, 0, -1.8], 2.2, { talk: true }, 6.4), carrier(scene, 'third', [-27.6, 0, 1.2], 2.2, { talk: true }, 6.4)]
    const a = body(scene, 'moreth', [8.6, 0, -0.8], { turn: -0.35 })
    const b = body(scene, 'lumm', [5.2, 0, 0.6], { turn: 0.5, look: [-10, 5, 0] })
    return shot(scene, lens(27, [-2, 6.6, 34], [-2, 5.0, 0]), roots(o, x, y, a, b), [o, x, y, a, b])
  } },

  // 12. At dusk
  'lamps-12a': { size: [2150, 800], make: () => {
    const g = gallery({ lit: [], hung: [], warm: false, rail: false, air: { ...COLD, sky: ['#5a5a94', '#7a6aa0', '#a880a8', '#d8a0a4', '#f0c0a0'], stars: 0, sun: '#ffd0b0', power: 0.8, much: 0.72 } })
    const [at, way]: [V, number] = [[6.6, 0, 0.8], Math.PI - 0.12]
    const b = body(g.scene, 'lumm', at, { turn: way, feel: 'tired', look: [0, 2, 14], left: { on: [-1.6, 4.05, 0.2], along: [1, 0, 0], palm: [0, 0, 1], grip: 'hold', elbow: [-1.5, 2.7, 0.3] }, right: { on: [1.6, 4.05, 0.2], along: [1, 0, 0], palm: [0, 0, 1], grip: 'hold', elbow: [1.5, 2.7, 0.3] } })
    build(b.root, (m) => { m.bar([-6.4, 4.05, 0.2], [6.4, 4.05, 0.2], 0.3, '#e0b070'); for (const x of [-5.6, -4.1, -2.7, 2.7, 4.1, 5.6]) { m.arch(x, 4.05, 0.2, 0.26, 0.09, WHITE, 0, 1).bar([x, 3.85, 0.2], [x, 3.3, 0.2], 0.13, WHITE); lamp(m, x, 3.45, 0.2, false, 0.74) } })
    const a = body(g.scene, 'moreth', [-6.4, 0, 0.8], { turn: Math.PI + 0.35, feel: 'tired', look: [-6, 9, 3], left: { on: [-1.5, 2.6, -0.5], along: [1, 0, 0], palm: [0, 0, 1], grip: 'hold' }, right: { on: [1.5, 2.6, -0.5], along: [1, 0, 0], palm: [0, 0, 1], grip: 'hold' } })
    build(a.root, (m) => { lamp(m, -1.35, 2.65, -0.5, false, 0.72); lamp(m, 1.05, 2.65, -0.5, false, 0.72); lamp(m, 2.05, 2.65, -0.5, false, 0.72) })
    const camera = lens(25, [0, 6.8, 31], [0, 6.0, 0])
    return shot(g.scene, camera, roots(a, b), [a, b])
  } },
  'lamps-12b': { size: [1150, 800], make: () => {
    const { scene } = stage({ ...INSIDE, sky: ['#6a4a5a', '#6a4a5a'], shade: 22 })
    table(scene)
    build(scene, (m) => { m.can(-1.2, 0, 0, 3.0, 2.4, '#a4623e', 3.5, 28).can(-1.2, 2.4, 0, 3.5, 2.4, '#a4623e', 3.0, 28); for (const y of [0.5, 4.0]) m.can(-1.2, y, 0, 3.4, 0.45, INK, 3.4, 28); m.word('OIL', -1.2, 2.4, 3.6, 1.4, CREAM); m.can(-1.2, 4.8, 0, 2.3, 0.14, CREAM, 2.4, 28).can(-1.2, 4.94, 0, 1.7, 1.1, '#e8b878', 1.7, 26).can(-1.2, 6.0, 0, 1.74, 0.22, '#fff6ea', 1.72, 26).each(8, (i) => { const a = (i / 8) * 6.283; m.orb(-1.2 + Math.sin(a) * 1.35, 6.3, Math.cos(a) * 1.35, 0.2, '#d8352f') }) })
    // the string goes around the barrel, and through its fingers
    build(scene, (m) => { const at = (i: number): V => { const a = (i / 24) * Math.PI - Math.PI / 2; return [-1.2 + Math.sin(a) * 3.62, 3.2, Math.cos(a) * 3.62] }; m.each(24, (i) => m.bar(at(i), at(i + 1), 0.13, CREAM)); m.bar([2.2, 3.2, 1.1], [3.3, 3.75, 2.2], 0.12, CREAM).bar([3.3, 3.75, 2.2], [4.0, 2.7, 2.6], 0.12, CREAM) })
    const sp = spoon(scene, [4.0, 2.7, 2.6], [4.7, -0.1, 3.4], [0.2, 0.3, 1], true, 1.4)
    const h = grab(scene, { pose: 'pinch', on: [3.3, 3.75, 2.2], along: [0.7, -0.5, 0.3], to: [-0.8, -0.1, -0.5], palm: [-0.2, -0.9, 0.2], side: 1, from: [8.6, 5.4, 7], size: 1.25, colors: WRITES })
    return shot(scene, lens(31, [0.9, 8.4, 17.5], [0.9, 2.9, 0]), [sp, h])
  } },
  'lamps-12c': { size: [1300, 800], make: () => {
    const { scene } = stage(INSIDE)
    build(scene, (m) => m.box(0, -1, 0, 60, 1, 40, WOOD, true))
    const b = draughts(scene, [0, 0, 0], 1, { turn: 0.12, gone: [[3, 5], [2, 2], [4, 2], [5, 1]] })
    // the dark one has been moved, at last
    build(b, (m) => { piece(m, square(3, 1.0), CREAM); piece(m, square(4, 2), INK) })
    const cloth = soft(scene, (c) => c.add([new T.SphereGeometry(1.0, 20, 12).scale(1.5, 0.2, 0.9).translate(2.6, 0.45, 1.3), new T.SphereGeometry(0.6, 16, 10).scale(1.3, 0.3, 0.9).translate(3.6, 0.45, 2.0)], paint('#dfe8f4')))
    const h = hand(scene, { pose: 'rest', at: [3.7, 1.35, 3.0], to: [-0.55, -0.3, -0.85], palm: [0, -1, 0.15], side: 1, from: [8.0, 3.6, 8.6], size: 1.45, colors: WRITES })
    for (const [i, r] of [1.9, 2.4].entries()) { const o = new T.Mesh(new T.RingGeometry(r, r + 0.09, 40, 1, 2.4, 1.5).rotateX(-Math.PI / 2), flat('#fffaf0')); o.position.set(2.4, 0.46 + i * 0.01, 1.4); scene.add(o) }
    return shot(scene, lens(27, [0.8, 12.5, 14], [0.8, 0.3, 0.2]), [cloth, h])
  } },
  'lamps-12d': { size: [2150, 860], make: () => {
    const { scene } = stage({ ...COLD, shade: 120 })
    const high = (x: number, z: number) => 5 * Math.sin(x / 30 + 0.4) * Math.cos(z / 34) + 2 * Math.sin(x / 13 + z / 19) + Math.max(0, -z - 40) * 0.2
    const way: [number, number][] = [[-130, 30], [-70, 18], [-42, 8], [-18, 16], [4, 6], [22, -10], [44, -6], [66, -24], [96, -40], [140, -52]]
    hills(scene, '#6f88cc', high, way, GRAVEL, 2)
    const all = new T.CatmullRomCurve3(way.map(([x, z]) => v([x, 0, z])))
    const see: ReturnType<typeof halo>[] = []
    for (let i = 0; i < 12; i++) { const p = all.getPoint(0.17 + i * 0.062); const on = i < 9; const [x, z] = [p.x + 1.2, p.z - 3.6]; const y = high(x, z); build(scene, (m) => { m.bar([x, y - 1, z], [x, y + 6, z], 0.4, INK).can(x, y + 6, z, 0.95, 0.4, INK, 0.95, 10).can(x, y + 8.1, z, 1.1, 0.8, INK, 0.1, 10); if (on) m.glow(x, y + 7.3, z, 1.05, '#fff0b8'); else m.orb(x, y + 7.3, z, 0.9, '#4a5a94') }); if (on) see.push(halo(scene, [x, y + 7.3, z + 1], 5, '#ffcf6a', 0.28)) }
    const put = (x: number, z: number, draw: (m: Mark) => void, turn = 0) => build(scene, draw, [x, high(x, z), z], turn)
    // an inn that is full, a bridge, a gate, and a place where there is nothing at all
    put(-46, -8, (m) => { m.box(0, -1, 0, 15, 8, 9, '#7a5a78', true).cut([[-9, 7], [9, 7], [5, 13], [-5, 13]], 0, 11, '#dfe8ff').box(4, 10, -2, 1.8, 6, 1.8, '#5a4a68', true); for (const x of [-5, 0, 5]) for (const y of [0.8, 4]) m.shine(x, y, 4.7, 2.2, 2.0, 0.3, WARM) }, 0.1)
    put(-6, 13, (m) => { m.box(0, 0.6, 0, 12, 0.6, 5.6, DARKWOOD, true); for (const z of [-2.6, 2.6]) m.box(0, 2.6, z, 12, 0.4, 0.4, DARKWOOD, true).each(5, (i) => m.box(-5.6 + i * 2.8, 1, z, 0.4, 2, 0.4, DARKWOOD, true)) }, 0.45)
    put(24, -13, (m) => gate(m, 0, 0.4, 0, 1.0, '#8a7aa0'), 0.6)
    const p = all.getPoint(0.17 + 8 * 0.062 + 0.02)
    const a = body(scene, 'moreth', [p.x, high(p.x, p.z) + 0.3, p.z], { turn: -Math.PI / 2 + 0.3 }); const b = body(scene, 'lumm', [p.x - 4, high(p.x - 4, p.z) + 0.3, p.z + 0.6], { turn: -Math.PI / 2 + 0.3 })
    const camera = lens(36, [0, 46, 74], [2, 2, -10])
    return shot(scene, camera, roots(a, b), [a, b], () => { for (const f of see) f(camera) })
  } },
  'lamps-12e': { size: [1300, 860], make: () => {
    const { scene } = stage(COLD)
    ground(scene, '#5f78bc')
    build(scene, (m) => { m.orb(-26, -10, -50, 26, '#34498a', 0.6).orb(26, -12, -56, 34, '#2f4280', 0.6); m.box(1.6, 0, -0.8, 0.6, 2.7, 0.6, DARKWOOD, true).can(1.6, 2.7, -0.8, 1.05, 0.24, BRASS, 1.05, 18).can(1.6, 2.94, -0.8, 0.8, 0.85, '#b9862c', 0.7, 18).can(1.6, 3.77, -0.8, 0.45, 0.08, INK, 0.45, 14).orb(2.0, 0.1, -1.4, 1.5, '#dfe8ff', 0.3) })
    const [at, way]: [V, number] = [[6.5, 0, -0.9], Math.PI - 1.25]
    const to = (p: V) => into('moreth', at, way, p)
    const bowl: V = [1.75, 4.25, -0.6]
    const end: V = [4.0, 4.5, 0.5]
    const a = body(scene, 'moreth', at, { turn: way, feel: 'busy', look: bowl, right: { on: to([3.8, 4.48, 0.4]), along: into('moreth', [0, 0, 0], way, [-2.25, -0.25, -1.1]), to: into('moreth', [0, 0, 0], way, [-1, 0.1, -0.3]), palm: [0, -1, 0], grip: 'pinch' }, left: { on: [-0.75, 2.5, -1.25], along: [0, 1, 0], palm: [1, 0, 0.2], grip: 'hold' } })
    build(a.root, (m) => m.can(-0.75, 1.9, -1.25, 0.42, 1.0, TIN, 0.42, 16).can(-0.75, 2.9, -1.25, 0.42, 0.3, '#a4aeb8', 0.16, 16).can(-0.75, 3.2, -1.25, 0.16, 0.3, BRASS, 0.16, 12))
    const sp = spoon(scene, end, bowl, [0.1, 1, 0.3], true, 1.2)
    const b = body(scene, 'lumm', [-3.0, 0, -0.6], { turn: Math.PI + 0.5, feel: 'curious', look: [-14, 3, 6], left: { at: [-1.2, 1.9, -0.5] } })
    // the lamp from the last bend
    build(scene, (m) => { m.bar([-10.5, 0, -16.4], [-10.5, 7.4, -16.4], 0.3, INK); lamp(m, -10.5, 7.0, -16, true, 1.1) })
    const l = halo(scene, [-10.5, 5, -14.5], 3.4, '#ffcf6a', 0.26)
    const camera = lens(27, [0.4, 5.4, 20], [0.6, 4.7, -1])
    return shot(scene, camera, [a.root, b.root, sp], [a, b], () => l(camera))
  } },

  'lamps-0': { size: [1440, 1800], make: () => {
    const { scene } = stage({ ...COLD, way: [0.1, 0.35, 0.9], sun: '#ffd8a0', power: 0.7 })
    const g = valley(scene, { lit: ALL })
    g.root.scale.setScalar(0.27); g.root.position.set(0.9, 7.2, -60)
    build(scene, (m) => { m.box(0, -31.4, -50, 400, 38, 8, '#344a80', true).box(0, -0.6, 0, 60, 0.6, 9, '#6a4a50', true) })
    const a = body(scene, 'moreth', [1.6, 0, 0], { turn: Math.PI + 0.2, feel: 'worried', look: [-2, 6, 14], left: { on: [-1.5, 6.1, -1.3], along: [1, 0, 0], palm: [0, 0, -1], grip: 'hold', elbow: [-1.7, 4.2, -0.5] } })
    build(a.root, (m) => lamp(m, -1.5, 6.15, -1.3, true, 0.95))
    const b = body(scene, 'lumm', [-2.2, 0, 1.0], { turn: Math.PI - 0.25, feel: 'curious', look: [3, 6, 4] })
    const at = a.spot([-1.5, 4.4, -1.3])
    const see = halo(scene, [at.x, at.y, at.z + 0.8], 2.6, '#ffcf6a', 0.26)
    const l = new T.PointLight('#ffc870', 22, 14, 1.2); l.position.set(at.x, at.y, at.z + 1.2); scene.add(l)
    const camera = lens(33, [0, 7.0, 24.5], [0, 7.4, 0])
    return shot(scene, camera, roots(a, b), [a, b], () => { g.see(camera); see(camera) })
  } },
}
/** Everything that they own, one over the other, and ice on it. */
function bundled(c: Who) {
  soft(c.root, (o) => { for (const [y, r, color] of [[3.75, 0.62, '#c0432f'], [4.05, 0.56, '#e8b23a'], [3.2, 0.92, '#4f7a5a']] as const) o.add(new T.TorusGeometry(r, 0.22, 9, 28).rotateX(Math.PI / 2 + 0.1).translate(0, y, -0.06), paint(color)); o.add(new T.CylinderGeometry(0.98, 1.12, 1.5, 26, 1, true).translate(0, 2.0, 0.1), paint('#b8472f')) })
  build(c.root, (m) => { m.can(0, 5.05, -0.2, 0.76, 0.75, '#3a62b8', 0.62, 20).can(0, 5.0, -0.2, 0.8, 0.26, CREAM, 0.8, 20).orb(0, 5.95, -0.2, 0.28, CREAM); m.each(7, (i) => { const a = (i / 7) * Math.PI * 2; const [x, z] = [Math.sin(a) * 1.08, Math.cos(a) * 1.08 + 0.1]; m.can(x, 0.95 - (i % 3) * 0.15, z, 0.02, 0.4 + (i % 3) * 0.15, '#cfe6f8', 0.11, 6) }).each(5, (i) => m.can(-0.5 + i * 0.25, 4.62 - (i % 2) * 0.12, -0.98, 0.02, 0.36 + (i % 2) * 0.1, '#cfe6f8', 0.07, 6)); for (const k of [-1, 1]) m.orb(k * 0.7, 3.55, -0.35, 0.3, '#e8f2fc', 0.5) })
}
