/**
 * The pictures of "Directions". The script is docs/comics/directions.md, and what is said is in content/comics/directions/issue.json.
 * Somebody small and old, something as large as a barn, a house, and a slope where a village used to be.
 */
import * as T from 'three'
import { crease, figure, stare } from '@/scene/people/species/figure'
import { ball, build as grow, deep, egg, loft, paint, plate, type Species, WHITE as SNOWY, worm } from '@/scene/people/species/kit'
import type { Mark } from '@/scene/kit/marks'
import { cat, leeks } from '@/game/places/tellers'
import type { Feeling } from '@/rules/people/faces'
import { dice } from '@/rules/base/rough'
import { pencil } from './after'
import { cast, floor as ground, hills } from './ages'
import { type Dressed, grab, hand, type Pose, soft } from './hands'
import { type Air, build, flat, halo, lens, near, type Panel, stage, v } from './scarf'
import { rain, shot } from './scenery'
import { dog, stroke } from './quick'
import type { V } from './studio'

const [INK, CREAM, RED, WOOD, DARKWOOD, BRASS, WHITE, WARM, TIN] = ['#2b2438', '#fff6e0', '#d8352f', '#a8743f', '#6a4a40', '#e0a93a', '#ffffff', '#ffd98a', '#c3ccd4']
const [RUST, RUSTY, OLD, IRON, DARK, LEAF] = ['#b8683f', '#9c5638', '#5f8f86', '#8a8494', '#5a3f44', '#6f9f4a']
const [SKIN, DRESS, APRON] = ['#a9c98c', '#8a4a6a', '#f4e6c8']
const FOG: Air = { sky: ['#9fb4b8', '#b0c2c2', '#c2d0ca', '#d4dcd0', '#e4e6d6'], sun: '#fff6e0', way: [-0.45, 0.8, 0.6], power: 0.6, over: '#f0f6f4', under: '#8a9a88', much: 0.82, shade: 70 }
const RAIN: Air = { sky: ['#5a6a80', '#687a90', '#7a8ca0', '#90a0ae', '#a6b2ba'], sun: '#dce8f4', way: [-0.45, 0.8, 0.6], power: 0.55, over: '#d0dcec', under: '#6a7068', much: 0.78, shade: 70 }
const EVENING: Air = { sky: ['#2c3068', '#424384', '#64589a', '#98709e', '#d88c90', '#ffb880'], sun: '#ffc89a', way: [-0.5, 0.5, 0.6], power: 0.7, over: '#c0b8ff', under: '#6a5a80', much: 0.72, shade: 70 }
const STARS: Air = { sky: ['#0f1440', '#151c4e', '#1e285f', '#2a3672', '#3a4886'], sun: '#a9bcff', way: [-0.45, 0.75, 0.6], power: 0.55, over: '#98a8ff', under: '#3a3a6a', much: 0.62, stars: 240, shade: 70 }
const BLUE: Air = { sky: ['#4a8cc8', '#6aa4d6', '#8fbce2', '#b4d2ec', '#d6e6f4'], sun: '#fff2d4', way: [-0.55, 0.6, 0.5], power: 0.9, over: '#e0ecff', under: '#98a8cc', much: 0.72, shade: 90 }
const SPRING: Air = { sky: ['#4aa4d8', '#70bce2', '#98d2e8', '#c0e4e8', '#e4f2dc'], sun: '#fff4d0', way: [-0.5, 0.75, 0.55], power: 1, over: '#f0fbff', under: '#8aa86a', much: 0.76, shade: 90 }
const LONG_AGO: Air = { ...SPRING, sky: ['#f0b860', '#f4c878', '#f8d894', '#fbe6b4', '#fff2d2'], under: '#c0985a' }

// ---------- those of Brackle ----------
type Arm = { elbow?: V } & ({ at: V; does?: Pose; to?: V; palm?: V } | { on: V; along: V; palm: V; to?: V; grip: 'hold' | 'pinch' | 'key' | 'point' })
type Look = { skin?: string; wear?: string; apron?: string | null; hair?: 'bun' | 'short' | 'tuft'; gray?: boolean; young?: boolean; cap?: string; size?: number; feel?: Feeling; look?: V; turn?: number; lean?: number; left?: Arm; right?: Arm; talk?: boolean; shut?: boolean; wide?: number; /** Only the right half of her mouth is open. */ half?: boolean }
const SHOULDER: V = [0.46, 3.18, -0.12]
/** A mouth that goes from the top to the bottom, and white hair in a bun. */
const shape = ({ apron = null, hair = 'short', gray = false, young = false, cap, wide = 0, talk = false, half = false }: Look): Species => { const whole = wide || (talk ? 0.13 : 0); return {
  name: 'Brackle', high: 5.6, wide: 1.4, skins: [SKIN],
  make(b) {
    const f = figure(b, { hip: 1.85, trunk: 1.4, shoulders: 0.46, hips: 0.5, depth: 0.32, belly: young ? 0.3 : 0.9, stoop: gray ? 0.8 : 0.2, neck: 0.34 })
    f.trunk((c) => {
      f.gown(c, b.wear, { to: young ? 1.1 : 0.42, flare: 0.3, off: 0.07 })
      f.collar(c, paint(CREAM), { off: 0.09, high: 0.12 })
      if (apron) { c.put({ y: 1.2, z: -0.83, turn: [0.12, 0, 0] }, () => c.add(plate(0.84, 1.36, [0, 0, 0], { soft: 4, deep: 0.12 }), paint(apron))); f.belt(c, paint(apron), 0.04, { off: 0.12, high: 0.16 }) }
    })
    f.limbs({ sleeve: null, trousers: null, shoes: paint(DARKWOOD), arms: [] })
    const h = egg({ w: 1.1, d: 0.62, h: 0.84, y: 0.86, soft: 2.7, up: 2.3, jaw: (s) => 0.96 - 0.2 * Math.max(0, -s) })
    const tone = paint(gray ? '#f4f0e6' : '#7a4a34')
    f.head((c) => {
      c.add(h.solid(28, 14), b.skin)
      stare(c, h, { x: 0.66, y: 1.02, r: 0.235, brow: { color: tone, w: 0.36, thick: 0.1, up: 0.05, tilt: 0.05 } })
      for (const k of [-1, 1]) {
        const part = half && k > 0 ? 0 : whole
        crease(c, h, [[k * 0.27, 0.92], [k * 0.31, 0.85], [k * 0.27, 0.8]])
c.add(worm([[0, 1.36, h.front(0, 1.36)], [k * (0.08 + part * 0.8), 1.1, h.front(0.12, 1.1) - 0.05], [k * (0.1 + part), 0.78, h.front(0.14, 0.78) - 0.06], [k * (0.08 + part * 0.8), 0.45, h.front(0.12, 0.45) - 0.05], [0, 0.19, h.front(0, 0.19)]], [0.035, 0.085, 0.1, 0.085, 0.035], { sides: 9, steps: 18 }), deep(b.skin, 0.76))
        if (gray) for (let i = 0; i < 2; i++) crease(c, h, [[k * (0.3 + i * 0.09), 0.6 - i * 0.02], [k * (0.34 + i * 0.09), 0.48], [k * (0.3 + i * 0.09), 0.36]])
      }
      // two rows of teeth, and it is dark between them
      if (whole) { const [part, mid] = half ? [whole / 2, -whole / 2] : [whole, 0]; c.add(loft([[0.3, 0.02, 0.05], [0.45, part * 0.75, 0.05], [0.78, part, 0.05], [1.1, part * 0.75, 0.05], [1.25, 0.02, 0.05]].map(([y, w, d]): [number, number, number, number, number] => [y, w, d, h.front(0, 0.78) - 0.005, mid]), { soft: 2, sides: 16 }), paint('#5a1f38')); for (const k of half ? [-1] : [-1, 1]) for (let i = 0; i < 4; i++) c.add(plate(0.09, 0.13, [mid + k * (0.02 + part * (0.62 + (i % 3 ? 0.16 : 0))), 0.55 + i * 0.155, h.front(0, 0.78) - 0.05], { soft: 4, deep: 0.05 }), SNOWY) }
      c.add(h.shell({ low: (a) => (Math.cos(a) > 0.35 ? 1.44 : 0.72), off: 0.05, sides: 30, rows: 6 }), tone)
      if (hair === 'bun') c.add(ball(0.72, 0.62, 0.66, [0, 1.92, 0.22], 14), tone).add(worm([[-0.34, 1.72, 0.1], [0, 1.68, -0.1], [0.34, 1.72, 0.1]], [0.06, 0.09, 0.06], { sides: 8 }), paint(RED))
      if (hair === 'tuft') c.add(worm([[0, 1.62, 0], [0, 1.95, 0.06], [0.2, 2.02, 0.12]], [0.12, 0.12, 0.01], { sides: 7 }), tone)
      if (cap) c.add(loft([[1.44, 0.98, 0.6, 0.02], [1.56, 1.0, 0.62, 0.02], [1.82, 0.8, 0.5, 0.05], [1.92, 0.4, 0.3, 0.06]], { soft: 2.3, sides: 24 }), paint(cap))
    }, young ? 0.92 : 0.86)
    return (m) => f.move(m, { stride: 0.5, sway: 0.02 })
  },
} }
function villager(scene: T.Object3D, at: V, how: Look = {}) {
  const { skin = SKIN, wear = DRESS, size = 1, feel = 'neutral', look, turn = 0, lean = 0, left, right, talk = false } = how
  const a = grow(shape(how), { skin, wear, roll: dice(3), rest: feel, size })
  a.root.position.set(...at)
  a.root.rotation.set(-lean, turn, 0, 'YXZ')
  scene.add(a.root)
  const colors: Dressed = [skin, wear, wear]
  for (const [k, given] of [[-1, left], [1, right]] as const) {
    const arm: Arm = given ?? { at: [k * 0.98, 1.85, -0.45] }
    const from: V = [k * SHOULDER[0], SHOULDER[1], SHOULDER[2]]
    const end = 'at' in arm ? arm.at : arm.on
    const elbow: V = arm.elbow ?? [(from[0] + end[0]) / 2 + k * 0.32, (from[1] + end[1]) / 2 - 0.28, (from[2] + end[2]) / 2 + 0.18]
    const g = 'at' in arm ? hand(a.root, { pose: arm.does ?? 'rest', at: arm.at, to: arm.to ?? v(arm.at).sub(v(elbow)).toArray() as V, palm: arm.palm ?? [-k, 0, 0], side: k, from: elbow, size: 0.56, colors, bare: true })
      : grab(a.root, { pose: arm.grip, on: arm.on, along: arm.along, to: arm.to, palm: arm.palm, side: k, from: elbow, size: 0.56, colors, bare: true })
    const wrist = g.userData.wrist as V
    const roll = v(wrist).lerp(v(elbow), 0.4).toArray() as V
    soft(a.root, (c) => c.add(worm([elbow, wrist], [0.17, 0.12], { sides: 12, steps: 3 }), paint(skin)).add(worm([from, elbow, roll], [0.24, 0.23, 0.24], { sides: 12, steps: 14 }), paint(wear)).add(worm([v(wrist).lerp(v(elbow), 0.5).toArray() as V, roll], [0.27, 0.27], { sides: 12, steps: 2 }), paint(CREAM)))
  }
  a.root.traverse((c) => { if (c instanceof T.Mesh) c.castShadow = c.receiveShadow = !(c.material as T.Material).transparent })
  a.feel(feel)
  if (look) a.look(v(look))
  return Object.assign(a, { tick: ((was) => (s: number) => was(s, 0, talk))(a.tick.bind(a)), /** A spot in the scene, in their own feet. */ into: (p: V): V => a.root.worldToLocal(v(p)).toArray() as V, spot: (p: V) => { a.root.updateMatrixWorld(true); return a.root.localToWorld(v(p)) } })
}
type Who = ReturnType<typeof villager>
const ennet = (scene: T.Object3D, at: V, { out = false, ...how }: Look & { /** She has a coat and a scarf on. */ out?: boolean } = {}) => {
  const e = villager(scene, at, { apron: out ? null : APRON, hair: 'bun', gray: true, ...(out ? { wear: '#c0484a' } : {}), ...how })
  if (out) soft(e.root, (c) => { for (const [y, k] of [[3.62, 0.62], [3.86, 0.56]]) c.add([new T.TorusGeometry(k, 0.2, 9, 26).rotateX(Math.PI / 2 + 0.1).translate(0, y, -0.12)], paint('#f0c050')) })
  return e
}
/** A spot in the scene, for somebody who stands at `at`. */
const into = (at: V, turn: number, p: V, size = 1): V => v(p).sub(v(at)).applyAxisAngle(v([0, 1, 0]), -turn).multiplyScalar(1 / size).toArray() as V
const toward = (turn: number, p: V) => into([0, 0, 0], turn, p)
/** The ladle. from: the end of its handle. to: the bowl. */
const ladle = (scene: T.Object3D, from: V, to: V) => soft(scene, (c) => { const d = v(to).sub(v(from)); const p = (t: number, y = 0): V => v(from).add(d.clone().multiplyScalar(t)).add(v([0, y, 0])).toArray() as V; c.add(worm([p(0, 0), p(0.5), p(0.86, 0.02), p(0.96, -0.12)], [0.075, 0.07, 0.07, 0.07], { sides: 8, steps: 14 }), paint(IRON)).add([new T.SphereGeometry(0.46, 18, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5).translate(...p(1, 0.05))], paint(TIN)).add([new T.TorusGeometry(0.46, 0.05, 8, 24).rotateX(Math.PI / 2).translate(...p(1, 0.05))], paint(IRON)) })

// ---------- the machine ----------
type Grasp = { elbow?: V } & ({ at: V; does?: Pose; to?: V; palm?: V } | { on: V; along: V; palm: V; to?: V; grip: 'hold' | 'pinch' | 'key' })
type Big = { turn?: number; sit?: boolean; feet?: [V, V]; knees?: [V, V]; left?: Grasp; right?: Grasp; /** Which way it looks: around, and down. */ head?: [number, number]; /** How far its shutters are open. */ eyes?: number; lean?: number; quilt?: boolean; snow?: boolean; /** Somebody lies on the warm side of it. */ cat?: boolean; night?: boolean; hip?: number }
const QUILT = ['#d8504a', '#f0c050', '#4f8fb0', '#f4e6c8', '#8a5a8a', '#6fa86a', '#e88a5a']
/** As large as a barn: its front is at -z. A round iron stove on legs, with a pot lid for a hat and a number on its oven door. It has had one of its lamps replaced. */
export function giant(scene: T.Object3D, at: V, how: Big = {}) {
  const { turn = 0, sit = false, head = [0, 0], eyes = 1, lean = 0, quilt = false, snow = false, cat: tenant = false, night = false } = how
  const root = new T.Group()
  root.position.set(...at)
  root.rotation.y = turn
  scene.add(root)
  const hip = how.hip ?? (sit ? 4.6 : 17)
  const [cos, sin] = [Math.cos(lean), Math.sin(lean)]
  const on = ([x, y, z]: V): V => [x, hip + y * cos + z * sin, z * cos - y * sin]
  const feet: [V, V] = how.feet ?? (sit ? [[-5.8, 3.2, -19], [5.8, 3.2, -19]] : [[-5.2, 2.6, 0.2], [5.2, 2.6, 0.2]])
  build(root, (m) => ([-1, 1] as const).forEach((k, i) => {
    const foot = feet[i]
    const h: V = [k * 4.5, hip, 0]
    const knee: V = how.knees?.[i] ?? (sit ? [k * 5.6, 6.6, -10.4] : [k * 5.0, (hip + foot[1]) / 2 + 0.2, foot[2] / 2 - 1.6])
    m.orb(...h, 3.0, IRON).bar(h, knee, 4.5, RUST).bar(knee, foot, 4.0, RUSTY).orb(...knee, 3.0, OLD).orb(...foot, 2.1, IRON)
    if (sit) m.box(foot[0], 0, foot[2] - 1.4, 6.6, 9.4, 3, DARK, true).box(foot[0], 0.6, foot[2] - 3.1, 5.4, 8.2, 0.5, IRON, true)
    else m.box(foot[0], foot[1] - 2.6, foot[2] - 1.9, 7, 2.4, 10.6, DARK, true).box(foot[0], foot[1] - 0.3, foot[2] - 5.4, 6.0, 0.9, 2.6, IRON, true)
  }))
  const top = new T.Group()
  top.position.set(0, hip, 0)
  top.rotation.x = -lean
  root.add(top)
  // the belly: round, with three hoops
  const belly = build(top, (m) => {
    m.can(0, -1.8, 0, 6.6, 3.4, DARK, 7.4, 30).can(0, 1.6, 0, 8.0, 7, RUST, 9.4, 36).can(0, 8.6, 0, 9.4, 7, RUST, 8.0, 36).each(3, (i) => m.can(0, [1.5, 8.1, 14.7][i], 0, [8.4, 9.75, 8.5][i], 1, RUSTY, [8.4, 9.75, 8.5][i], 36))
    m.each(10, (i) => { const a = Math.PI * (1.05 + i * 0.1); m.orb(Math.cos(a) * 9.8, 8.6, Math.sin(a) * 9.8, 0.3, IRON) })
  })
  belly.scale.z = 0.72
  build(top, (m) => {
    // the oven door, the grate below it, and plates that somebody has put on since
    m.box(0, 9.4, -6.5, 8.4, 5.0, 1.0, OLD, true).box(0, 9.9, -7.05, 7.2, 4.0, 0.2, '#6fa398', true).bar([-3.0, 13.9, -7.5], [3.0, 13.9, -7.5], 0.5, IRON).box(0, 3.5, -6.2, 7.6, 3.6, 1.0, DARK, true).each(4, (i) => m.box(0, 3.9 + i * 0.8, -6.75, 6.8, 0.34, 0.2, IRON, true))
    for (const k of [-1, 1]) m.can(k * 4.5, 10.2, -6.4, 0.42, 1.1, IRON, 0.42, 10).can(k * 4.5, 12.6, -6.4, 0.42, 1.1, IRON, 0.42, 10)
    m.box(-3.4, 5.2, 6.3, 6.4, 6, 0.6, OLD, true).box(4.0, 9.2, 6.2, 4.4, 4, 0.6, '#c98a54', true)
    for (const k of [-1, 1]) m.orb(k * 10.2, 12.2, 0, 3.3, OLD, 0.9).can(k * 8.6, 10.6, 0, 1.4, 3.2, IRON, 1.4, 12)
    // the stovepipe has a knee, and a hat against the rain
    m.can(0, 15.6, -0.4, 2.7, 2.2, IRON, 2.4, 18).can(4.6, 15.2, 3.4, 1.2, 4.2, IRON, 1.2, 16).bar([4.6, 19.0, 3.4], [7.6, 21.2, 3.6], 2.2, IRON).can(7.6, 20.8, 3.6, 1.2, 3.4, IRON, 1.2, 16).can(7.6, 21.4, 3.6, 1.45, 0.5, DARK, 1.45, 16).can(7.6, 24.9, 3.6, 2.3, 1.3, DARK, 0.3, 16)
    if (snow) m.orb(-5.0, 15.6, 0.4, 3.0, WHITE, 0.32, 1.3).orb(10.4, 14.9, 0, 2.7, WHITE, 0.35).orb(-10.4, 14.9, 0, 2.7, WHITE, 0.35)
    else if (!quilt) { m.orb(-8.8, 15.0, 0.4, 3.6, '#6a4a3c', 0.24, 0.7); leeks(m, [[-6.4, 15.6, 0.2], [-8.2, 15.7, 0.6], [-10.0, 15.6, 0.2], [-11.6, 14.8, 0.6]], 0.95) }
    if (tenant) cat(m, [9.6, 14.6, -0.6], 1.15)
    if (quilt) {
      // it covers one shoulder
      const c = (i: number, j: number) => QUILT[(i * 3 + j * 5) % 7]
      for (let i = 0; i < 5; i++) { for (let j = 0; j < 5; j++) m.box(-12.6 + i * 2.6, 16.2 + (i === 0 ? -0.6 : 0) + ((i + j) % 2) * 0.06, -5.4 + j * 2.7, 2.62, 0.42, 2.72, c(i, j), true); for (let j = 0; j < 3 + (i % 2 ? 0 : 0); j++) for (const s of [-1, 1]) m.box(-12.6 + i * 2.6, 13.6 - j * 2.6, s * (6.95 + j * 0.12), 2.62, 2.62, 0.42, c(i + (s > 0 ? 2 : 5), j + 1), true) }
      for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) m.box(-14.1 - i * 0.1, 13.4 - i * 2.6, -5.4 + j * 2.7, 0.42, 2.62, 2.72, c(i + 1, j + 3), true)
    }
  })
  build(top, (m) => m.word('1', 0, 0, 0, 3.4, '#f4e6c8'), [0, 11.8, -7.2], Math.PI)
  const skull = new T.Group()
  skull.position.set(0, 17.4, -0.6)
  skull.rotation.set(-head[1], head[0], 0, 'YXZ')
  top.add(skull)
  build(skull, (m) => {
    m.can(0, 0, 0, 5.4, 6.0, RUST, 5.8, 32).can(0, -0.1, 0, 5.8, 0.7, RUSTY, 5.8, 32)
    // a pot lid
    m.can(0, 6.0, 0, 7.4, 0.8, RUSTY, 7.4, 36).orb(0, 6.5, 0, 6.6, RUST, 0.36).can(0, 8.6, 0, 0.7, 0.8, IRON, 0.7, 12).orb(0, 9.7, 0, 1.2, DARK, 0.8)
    // two lamps, and one of them is from something smaller
    for (const [x, r, y] of [[-2.15, 1.75, 3.6], [2.35, 1.1, 3.7]] as const) {
      const z = -Math.sqrt(5.6 * 5.6 - x * x)
      m.orb(x, y, z - 0.1, r + 0.42, INK, 1, 0.5).glow(x, y, z - 0.35, r, night ? '#ffe08a' : '#ffd36a').orb(x, y, z - 0.45 - r * 0.86, r * 0.34, INK)
      if (eyes < 1) m.box(x, y + r + 0.4 - (1 - eyes) * (2 * r + 0.3), z - 0.5 - r * 0.9, 2 * r + 0.9, (1 - eyes) * (2 * r + 0.3), 0.5, RUSTY, true)
    }
    // a grille, all the way around the front of it
    for (const y of [0.95, 1.6]) for (let i = -5; i < 5; i++) { const [a, b] = [i * 0.13, (i + 1) * 0.13]; m.bar([Math.sin(a) * 5.55, y, -Math.cos(a) * 5.55], [Math.sin(b) * 5.55, y, -Math.cos(b) * 5.55], 0.26, INK) }
    if (snow) m.orb(0, 8.2, 0.3, 4.4, WHITE, 0.4, 0.9)
  })
  for (const [k, given] of [[-1, how.left], [1, how.right]] as const) {
    const arm: Grasp = given ?? (sit ? { at: [k * 8.2, hip + 5.0, -8.4], to: [-k * 0.25, -0.25, -1], palm: [0, -1, 0.2] } : { at: [k * 13.2, hip - 2.2, -1.6], to: [0, -1, -0.12], palm: [-k, 0, 0] })
    const from = on([k * 10.4, 12.2, 0])
    const end = 'at' in arm ? arm.at : arm.on
    const elbow: V = arm.elbow ?? [(from[0] + end[0]) / 2 + k * 2.8, (from[1] + end[1]) / 2 - 1.6, (from[2] + end[2]) / 2 + 2.2]
    const how2 = { side: k, from: elbow, size: 4.4, colors: [IRON, RUST, RUST] as Dressed, bare: true, iron: DARK }
    const g = 'at' in arm ? hand(root, { pose: arm.does ?? 'rest', at: arm.at, to: arm.to ?? v(arm.at).sub(v(elbow)).toArray() as V, palm: arm.palm ?? [-k, 0, 0], ...how2 }) : grab(root, { pose: arm.grip, on: arm.on, along: arm.along, to: arm.to, palm: arm.palm, ...how2 })
    const wrist = g.userData.wrist as V
    build(root, (m) => m.bar(from, elbow, 3.4, RUST).orb(...elbow, 2.3, OLD).bar(elbow, wrist, 2.7, RUSTY).orb(...wrist, 1.5, DARK))
  }
  root.traverse((c) => { if (c instanceof T.Mesh) c.castShadow = c.receiveShadow = !(c.material as T.Material).transparent })
  root.updateMatrixWorld(true)
  return { root, skull }
}

// ---------- where it is ----------
const puffs = (scene: T.Object3D, [x, y, z]: V, color: string, many = 4, k = 1) => { const all = Array.from({ length: many }, (_, i) => { const o = new T.Mesh(new T.CircleGeometry((0.9 + i * 0.42) * k, 26), flat(color)); o.position.set(x + (i * 1.1 + Math.sin(i * 1.9) * 0.7) * k, y + i * 2.1 * k, z - i * 0.2); scene.add(o); return o }); return (c: T.Camera) => { for (const o of all) o.quaternion.copy(c.quaternion) } }
type Home = { snow?: boolean; gate?: 'up' | 'down' | 'falling' | null; mended?: boolean; lit?: boolean; smoke?: boolean; hung?: boolean; bowls?: boolean; open?: boolean; missing?: boolean; fence?: boolean; dark?: boolean; board?: boolean }
const [GATE, FENCE] = [-3.6, 17]
/** The last house: its front is at +z, and the gate in front of it. */
function house(scene: T.Object3D, { snow = false, gate = 'up', mended = false, lit = false, smoke = true, hung = true, bowls = false, open = false, missing = false, fence = true, dark = false }: Home = {}, at: V = [0, 0, 0], turn = 0) {
  const g = new T.Group()
  g.position.set(...at)
  g.rotation.y = turn
  scene.add(g)
  const [wall, slate] = dark ? ['#8a86b0', '#4a5684'] : ['#f0dcb4', '#5f7088']
  build(g, (m) => {
    m.box(0, 0, 0, 17, 9.4, 12, wall, true).box(0, 0, 0, 17.4, 1.1, 12.4, IRON, true).box(5.4, 12, -1.6, 2.2, 8.4, 2.2, '#a86a5a', true).box(5.4, 20, -1.6, 2.7, 0.6, 2.7, INK, true)
    for (const x of [-8.1, -0.2, 8.1]) m.box(x, 0, 6.05, 0.7, 9.4, 0.4, WOOD, true)
    m.box(0, 8.7, 6.05, 17, 0.7, 0.4, WOOD, true)
    m.box(-3.9, 0, 6.1, 4.8, 8.0, 0.4, DARKWOOD, true)
    if (open) m.shine(-3.9, 0.2, 6.3, 3.9, 7.3, 0.1, lit ? WARM : '#5a4456').box(-6.4, 0.2, 8.0, 0.3, 7.3, 3.6, RED, true); else m.box(-3.9, 0.2, 6.3, 3.9, 7.3, 0.3, RED, true).orb(-2.5, 3.8, 6.6, 0.24, BRASS)
    m.box(4, 2.8, 6.1, 6.2, 5.0, 0.4, DARKWOOD, true)
    if (lit) m.shine(4, 3.2, 6.35, 5.4, 4.2, 0.1, WARM); else m.box(4, 3.2, 6.3, 5.4, 4.2, 0.2, '#7fa8b8', true)
    m.box(4, 3.2, 6.6, 0.3, 4.2, 0.2, DARKWOOD, true).box(4, 2.5, 6.8, 6.8, 0.4, 1.4, WOOD, true)
    // two of them, on the sill, with something hot in them
    if (bowls) for (const x of [2.6, 5.4]) m.can(x, 2.95, 7.1, 0.5, 0.95, '#3f7f9a', 0.85, 18).can(x, 3.8, 7.1, 0.72, 0.12, '#f0b060', 0.72, 18)
    if (snow) m.box(4, 2.9, 6.8, 6.8, 0.3, 1.4, WHITE, true).box(5.4, 20.6, -1.6, 2.9, 0.6, 2.9, WHITE, true)
  })
  build(g, (m) => m.cut([[-6, 9.4], [6, 9.4], [0, 15.4]], 0, 16.4, wall), [0, 0, 0], Math.PI / 2)
  for (const s of [0, Math.PI]) {
    const r = build(g, (m) => {
      if (snow) return void m.box(0, 0, 5.4, 19.4, 0.9, 10.8, dark ? '#c4d2f4' : WHITE, true).each(9, (i) => m.orb(-8.6 + i * 2.15, 0.2, 10.7, 1.2, dark ? '#c4d2f4' : WHITE, 0.5, 0.7))
      for (let i = 0; i < 8; i++) for (let j = 0; j < 11; j++) if (!(missing && !s && ((i === 7 && j === 3) || (i === 6 && j === 6)))) m.box(-8.9 + j * 1.76 + (i % 2) * 0.3, 0.2 - (i % 2) * 0.03, 0.75 + i * 1.32, 1.7, 0.22, 1.42, (i * 7 + j * 3) % 5 ? slate : '#74859c', true)
      m.box(0, -0.05, 5.2, 18.6, 0.2, 10.4, '#4a5268', true)
    }, [0, 16.2, 0])
    r.rotation.set(0.75, s, 0, 'YXZ')
  }
  const wood = snow ? '#a89a9a' : '#d8c8a4'
  if (fence) build(g, (m) => { for (let i = 0; i < 13; i++) { const x = -21 + i * 3.5; if (Math.abs(x - GATE) < 2.6) continue; m.box(x, 0, FENCE, 0.8, 4.4, 0.6, wood, true); if (snow) m.box(x, 4.4, FENCE, 1, 0.4, 0.8, WHITE, true) } for (const [a, b] of [[-22, GATE - 2.6], [GATE + 2.6, 22]]) for (const y of [1.4, 3.2]) m.box((a + b) / 2, y, FENCE - 0.3, b - a, 0.5, 0.3, wood, true)
    for (const s of [-1, 1]) m.box(GATE + s * 2.6, 0, FENCE, 1, 5.6, 1, WOOD, true).box(GATE + s * 2.6, 5.6, FENCE, 1.4, 0.4, 1.4, snow ? WHITE : DARKWOOD, true)
    m.bar([GATE + 2.6, 4.7, FENCE + 0.4], [GATE + 2.6, 4.8, FENCE + 1.1], 0.14, INK) })
  if (fence && hung) hookSpoon(g, [GATE + 2.6, 4.66, FENCE + 0.95], 2.3)
  if (fence && gate) {
    const o = build(g, (m) => { for (let i = 0; i < 5; i++) m.box(-1.6 + i * 0.8, 0, 0, 0.6, 4.2 - Math.abs(i - 2) * -0.2, 0.3, wood, true); for (const y of [0.9, 3.0]) m.box(0, y, 0.25, 4, 0.5, 0.25, WOOD, true); if (mended) m.box(-1.8, 2.5, 0.45, 1.5, 1.5, 0.3, OLD, true).orb(-2.2, 2.9, 0.65, 0.16, IRON).orb(-1.4, 2.9, 0.65, 0.16, IRON).orb(-2.2, 3.6, 0.65, 0.16, IRON).orb(-1.4, 3.6, 0.65, 0.16, IRON) }, [GATE, 0, FENCE])
    o.rotation.x = gate === 'down' ? -1.5 : gate === 'falling' ? -0.62 : 0
    if (gate === 'down') o.position.y = 0.2
  }
  const see = smoke ? puffs(g, [5.4, 21.8, -1.6], dark ? '#7a86b8' : '#f4f0ec') : () => {}
  return { root: g, see: (c: T.Camera) => see(c) }
}
/** The spoon as it is by now: the dents of a dog's four teeth, a hook at the end, black on one side. It hangs by the hook, from the point given. dent: since page 5. */
function hookSpoon(root: T.Object3D, at: V, long = 2, dent = false, how?: { from: V; to: V }) {
  const l = 1
  const g = soft(root, (c) => {
    c.add(worm([[0.2, -0.14, 0], [0.17, 0.0, 0], [0, 0.05, 0], [-0.03, -0.12, 0], [0, -0.3, 0], [0, -0.66 * l, 0]], [0.032, 0.036, 0.04, 0.04, 0.042, 0.04], { sides: 9, steps: 24 }), paint(TIN))
    c.add(egg({ w: 0.135, d: 0.05, h: 0.19, y: -0.82, soft: 2, up: 2 }).solid(18, 10), paint(TIN)).add(egg({ w: 0.105, d: 0.03, h: 0.155, y: -0.82, z: -0.03, soft: 2, up: 2 }).solid(16, 8), paint('#e8eef2')).add(egg({ w: 0.125, d: 0.03, h: 0.18, y: -0.82, z: 0.03, soft: 2, up: 2 }).solid(16, 8), paint('#4a4450'))
    for (let i = 0; i < 4; i++) c.add(ball(0.03, 0.042, 0.02, [i % 2 ? 0.014 : -0.014, -0.3 - i * 0.085, -0.036], 10), paint('#93a0ac')).add(ball(0.017, 0.024, 0.02, [i % 2 ? 0.014 : -0.014, -0.29 - i * 0.085, -0.042], 8), paint('#566371'))
    // from a very large thumb
    if (dent) c.add(ball(0.07, 0.1, 0.03, [0, -0.2, -0.03], 10), paint('#8a949c'))
  }, at, long)
  if (how) { const y = v(how.from).sub(v(how.to)).normalize(); const z = v([0, 0, -1]); z.addScaledVector(y, -z.dot(y)).normalize(); g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z), y, z)) } else g.rotation.y = Math.PI
  return g
}
const back = (scene: T.Object3D, colors: [string, string], y = -4) => build(scene, (m) => { for (const [x, z, r, c] of [[-90, -150, 60, 0], [10, -170, 74, 0], [110, -150, 58, 0], [-50, -96, 40, 1], [60, -100, 46, 1]]) m.orb(x, y - 6, z, r, colors[c], 0.36) })
const STONEY = '#c4b8a4'
const GREENS = { FOG: '#8fae7a', RAIN: '#6f9468', EVENING: '#7a8a7a', STARS: '#46588a', SNOW: '#e6eefa', SPRING: '#86c05a' }
/** Grass, in tufts. */
const tufts = (scene: T.Object3D, seed: number, many: number, color: string, wide = 60, from = -20, to = 34, high = 1) => { const roll = dice(seed); return build(scene, (m) => m.each(many, () => { const [x, z] = [(roll() - 0.5) * wide, from + roll() * (to - from)]; for (const s of [-0.25, 0, 0.25]) m.bar([x + s, 0, z], [x + s * 2.4, (0.8 + roll() * 0.7) * high, z], 0.14, color) })) }
type Yard = Home & { air?: Air; far?: [string, string]; land?: string; tuft?: string | null; wet?: number }
function yard({ air = FOG, land = GREENS.FOG, far = ['#b0c2b8', '#a0b8a0'], tuft = '#6f9560', wet, ...home }: Yard = {}) {
  const { scene } = stage(air)
  ground(scene, land)
  back(scene, far)
  if (tuft) tufts(scene, 4, 60, tuft)
  const h = house(scene, home)
  build(scene, (m) => m.each(6, (i) => m.box(GATE + (i % 2) * 0.4, 0.01, 8.4 + i * 1.6, 2.6, 0.12, 1.2, home.snow ? '#ccd8ee' : '#c4b89a', true)))
  if (wet) rain(scene, wet, { many: 260, wide: 90, high: 46, from: -10, to: 40 })
  return { scene, see: h.see }
}
const RAINY: Yard = { air: RAIN, land: GREENS.RAIN, far: ['#7f9098', '#6f8a7c'], tuft: '#5a8058', gate: 'down', wet: 5 }
const SNOWED: Yard = { air: BLUE, land: GREENS.SNOW, far: ['#b4c8e4', '#cddcf0'], tuft: null, snow: true, mended: true }
const SPRUNG: Yard = { air: SPRING, land: GREENS.SPRING, far: ['#a4d0b0', '#8cc48a'], tuft: '#5f9f3f', mended: true }

// ---------- where Brackle was ----------
const STEEP = 0.17
const HOUSES: [number, number][] = [[-22, 40], [22, 36], [-23, 9], [27, 4], [-20, -22], [20, -22], [0, -54]]
const WALK: [number, number][] = [[3, 82], [-5, 60], [-5, 40], [3, 31], [3, 17], [5, 9], [5, -4], [0, -13], [0, -34], [15, -46], [17, -66], [6, -82]]
const up = (z: number) => -z * Math.tan(STEEP)
const rounded = (w: number, d: number, r: number) => { const s = new T.Shape(); const [x, y] = [w / 2, d / 2]; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s }
type Slope = { air?: Air; land?: string; snow?: boolean; prints?: number; built?: boolean; wall?: boolean; stream?: boolean; tuft?: string | null; far?: [string, string]; flowers?: boolean; last?: Home | null; dark?: boolean }
/** It goes up, away from whoever looks. Everything flat lies in one plane, and `up` says how high it is there. */
function slope({ air = BLUE, land = GREENS.SNOW, snow = true, prints = 0, built = false, wall = true, stream = true, tuft = null, far = ['#b4c8e4', '#cddcf0'], flowers = false, last = null, dark = false }: Slope = {}) {
  const { scene } = stage({ ...air, shade: 130 })
  const g = new T.Group()
  g.rotation.x = STEEP
  scene.add(g)
  build(g, (m) => m.box(0, -30, 10, 700, 30, 270, land, true))
  back(scene, far, 6)
  const lay = (s: T.Shape, x: number, z: number, y: number, color: string, turn = 0) => { const o = new T.Mesh(new T.ShapeGeometry(s, 10).rotateX(-Math.PI / 2), flat(color)); o.position.set(x, y, z); o.rotation.y = turn; g.add(o) }
  // where they stood. Snow keeps everything
  if (snow && !built) for (const [x, z] of HOUSES) { lay(rounded(21, 17, 4), x, z, 0.06, '#8ea6dc'); lay(rounded(20, 16, 3.6), x + 0.3, z + 1.0, 0.1, '#cfdcf4') }
  if (stream) { const s = new T.Shape(); s.moveTo(-90, -2); s.bezierCurveTo(-40, -5, -20, 3, 3, 0); s.bezierCurveTo(30, -4, 50, 4, 90, -1); s.lineTo(90, 2.4); s.bezierCurveTo(50, 8, 30, 0, 3, 4); s.bezierCurveTo(-20, 7, -40, -1, -90, 2); lay(s, 0, 25.5, 0.05, snow ? '#b4c8ec' : '#5aa8cc') }
  if (wall) build(g, (m) => { for (let i = 0; i < 9; i++) { const h = 2.6 - Math.max(0, i - 4) * 0.55; if (h <= 0) continue; const z = 12 - i * 2.6; m.box(14, 0, z, 1.9, h, 2.6, dark ? '#7a80a8' : '#b0a89a', true); if (snow) m.box(14, h, z, 2.3, 0.7, 2.7, WHITE, true) } })
  const way = new T.CatmullRomCurve3(WALK.map(([x, z]) => v([x, 0, z])), false, 'centripetal')
  const steps: V[] = []
  if (prints) for (let i = 0; i < 25 * prints; i++) { const t = i / 24; const [p, d] = [way.getPointAt(Math.min(1, t)), way.getTangentAt(Math.min(1, t))]; const s = i % 2 ? 1 : -1; const [x, z] = [p.x - d.z * s * 3.4, p.z + d.x * s * 3.4]; if (Math.abs(z - 26.5) < 2.4) continue; const turn = Math.atan2(-d.x, -d.z); steps.push([x, 0.1, z]); lay(rounded(4.6, 7, 1.2), x, z, 0.14, '#7f98d4', turn); lay(rounded(3.7, 6, 0.9), x + 0.2, z + 0.35, 0.18, '#b9caee', turn) }
  if (tuft) tufts(g, 9, 220, tuft, 120, -90, 70, 1.3)
  if (flowers) { const roll = dice(12); build(g, (m) => m.each(120, () => { const [x, z] = [(roll() - 0.5) * 110, -80 + roll() * 140]; m.bar([x, 0, z], [x, 1, z], 0.12, LEAF).orb(x, 1.2, z, 0.4, ['#ffffff', '#ffd24a', '#f08aa0'][Math.floor(roll() * 3)], 0.7) })) }
  const see: ((c: T.Camera) => void)[] = []
  if (built) HOUSES.forEach(([x, z], i) => { const h = build(scene, (m) => { const [w, r] = [['#e8b48a', '#d8c48a', '#c8d0b0', '#e0a8a0', '#d4c0dc', '#d4c0dc', '#e8d0a0'][i], '#5a6a94']; m.box(0, -4, 0, 13, 11.4, 10, dark ? '#8088b8' : w, true).box(4, 8, -2, 1.8, 6.6, 1.8, '#7a5a6a', true).box(-3, 0, 5.1, 3, 5.4, 0.3, DARKWOOD, true).shine(2.6, 2.6, 5.1, 3.4, 3, 0.3, '#ffc85a').box(2.6, 2.6, 5.35, 0.3, 3, 0.1, DARKWOOD, true); m.cut([[-7.8, 7.2], [7.8, 7.2], [0, 13.4]], 0, 11.6, snow ? (dark ? '#c4d2f4' : WHITE) : r) }, [x, up(z), z]); h.updateMatrixWorld(); see.push(puffs(scene, [x + 4, up(z) + 16, z - 2], '#8a96c8', 4, 0.8)) })
  if (last) { const h = house(scene, { smoke: true, ...last, snow, dark }, [6, up(-100), -100], 0); see.push(h.see) }
  return { scene, plane: g, way, steps, see: (c: T.Camera) => { for (const f of see) f(c) } }
}

// ---------- what it draws ----------
type Pen = { m: Mark; line: (p: [number, number][], thick?: number, color?: string) => void; ring: (x: number, y: number, r: number, k?: number, thick?: number) => void; soft: (p: [number, number][], thick?: number) => void }
const LEAD = '#4a4458'
/** Pencil on paper. */
const pens = (g: T.Object3D, m: Mark, z: number): Pen => {
  const line: Pen['line'] = (p, thick = 0.17, color = LEAD) => { const o = stroke(p, thick, z, color); g.add(o) }
  return { m, line, ring: (x, y, r, k = 1, thick) => line(Array.from({ length: 27 }, (_, i): [number, number] => [x + Math.sin((i / 26) * 6.2832) * r, y + Math.cos((i / 26) * 6.2832) * r * k]), thick), soft: (p, thick) => line(new T.CatmullRomCurve3(p.map(([x, y]) => v([x, y, 0]))).getPoints(p.length * 6).map((q): [number, number] => [q.x, q.y]), thick) }
}
const fold = (g: T.Object3D, x: number, y: number, w: number, h: number, z: number) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), flat('#d2b47e')); o.position.set(x, y, z); g.add(o) }
/** On the back of an order: brown paper, a soft pencil, and very straight lines. */
function jot(size: [number, number], high: number, draw: (p: Pen) => void, writes?: V, folds = true): Panel {
  return { size, make: () => {
    const { scene } = stage({ sky: ['#e8d0a0', '#e8d0a0'], sun: '#fff4dc', way: [-0.4, 0.7, 0.9], power: 0.7, over: '#fffaf0', under: '#d0b088', much: 0.9, shade: 24 })
    build(scene, (m) => {
      m.box(0, -30, -0.6, 90, 60, 0.4, '#ecd6a8', true)
      draw(pens(scene, m, 0))
    })
    if (folds) { fold(scene, -0.3, 0, 0.08, 60, -0.15); fold(scene, 0, -high * 0.27, 90, 0.08, -0.15) }
    const all: T.Object3D[] = []
    if (writes) {
      const way: V = [0.62, 0.42, 0.66]
      const k = 1.0
      const on = v(writes).add(v(way).normalize().multiplyScalar(3.6)).toArray() as V
      all.push(pencil(scene, writes, way, 8, k * 1.3), grab(scene, { pose: 'pinch', on, along: way, to: [-0.75, 0.1, -0.5], palm: [-0.4, -0.55, -0.7], side: 1, from: [writes[0] + 16, writes[1] - 7, 13], size: 3.6, colors: [IRON, RUST, RUST], iron: DARK, bare: true }))
      const w = all[1].userData.wrist as V
      build(scene, (m) => m.bar(w, [writes[0] + 16, writes[1] - 7, 13], 2.4, RUSTY).orb(...w, 1.25, DARK))
    }
    const camera = lens(20, [0, 0, high / 2 / Math.tan(0.1745)], [0, 0, 0])
    return shot(scene, camera, all)
  } }
}
const egged = (p: Pen, x: number, y: number, k = 1) => p.soft([[x - 0.05 * k, y + 1.0 * k], [x + 0.3 * k, y + 0.8 * k], [x + 0.55 * k, y + 0.3 * k], [x + 0.62 * k, y - 0.35 * k], [x, y - 0.85 * k], [x - 0.62 * k, y - 0.35 * k], [x - 0.55 * k, y + 0.3 * k], [x - 0.3 * k, y + 0.8 * k], [x + 0.05 * k, y + 1.0 * k]], 0.13)
const hound = (p: Pen, x: number, y: number, k = 1) => {
  const s = (q: [number, number][], t = 0.15) => p.soft(q.map(([a, b]) => [x + a * k, y + b * k]), t)
  s([[3.4, 2.5], [2.7, 3.3], [1.8, 3.2], [1.2, 2.2], [0, 1.8], [-1.6, 1.75], [-2.5, 1.5], [-3.2, 2.2], [-3.6, 3.3], [-3.3, 3.5]])
  s([[3.4, 2.5], [4.2, 2.3], [4.5, 2.0], [4.2, 1.65], [3.2, 1.5], [2.5, 0.9], [2.3, -0.1]])
  s([[2.3, -0.1], [2.35, -1.4], [2.8, -1.75], [1.8, -1.75], [1.7, -0.3], [0.4, -0.05], [-0.9, 0.1], [-1.4, -0.4], [-1.3, -1.45], [-0.9, -1.75], [-2.0, -1.75], [-2.1, -0.8], [-2.7, 0.2], [-2.6, 1.4]])
  s([[1.9, 3.15], [1.4, 2.6], [1.5, 1.7], [2.0, 1.55], [2.2, 2.4]]); p.ring(x + 3.0 * k, y + 2.6 * k, 0.1 * k, 1, 0.14); p.ring(x + 4.42 * k, y + 2.08 * k, 0.12 * k, 1, 0.16)
}
const sheetOf = (scene: T.Object3D, w: number, h: number, draw: (p: Pen) => void, back = '#ecd6a8') => { const g = new T.Group(); build(g, (m) => { m.box(0, -h / 2, -0.06, w, h, 0.1, back, true); draw(pens(g, m, 0.08)) }); scene.add(g); return g }
const bricks = (p: Pen, x: number, y: number, k = 1) => { for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - r * 1.5; i++) { const [a, b] = [x + (i * 1.5 + (r % 2) * 0.35) * k, y + r * 0.85 * k]; p.line([[a, b], [a + 1.4 * k, b], [a + 1.4 * k, b + 0.75 * k], [a, b + 0.75 * k], [a, b]], 0.12) } }
const fell = (p: Pen, x: number, y: number, k = 1) => { p.line([[x - 4.6 * k, y + 1.6 * k], [x + 4.6 * k, y + 1.6 * k], [x + 4.6 * k, y + 1.2 * k], [x - 4.6 * k, y + 1.2 * k], [x - 4.6 * k, y + 1.6 * k]], 0.14); p.ring(x + 0.4 * k, y - 0.9 * k, 0.95 * k); for (const s of [-1, 1]) p.line([[x + (0.4 + s * 0.4) * k, y - 0.1 * k], [x + (0.4 + s * 0.8) * k, y + 0.9 * k], [x + (0.4 + s * 1.25) * k, y + 0.8 * k]], 0.17); for (const d of [0, 1]) p.soft([[x - 4.8 * k, y - (1.7 + d * 0.7) * k], [x - 3.2 * k, y - (1.3 + d * 0.7) * k], [x - 1.6 * k, y - (1.8 + d * 0.7) * k], [x, y - (2.0 + d * 0.4) * k], [x + 1.8 * k, y - (1.4 + d * 0.7) * k], [x + 3.2 * k, y - (1.8 + d * 0.7) * k], [x + 4.8 * k, y - (1.3 + d * 0.7) * k]], 0.12) }
const dozen = (p: Pen, x: number, y: number, k = 1, more = true) => { p.line([[x - 4 * k, y - 3 * k], [x + 4 * k, y - 3 * k], [x + 4 * k, y + 3 * k], [x - 4 * k, y + 3 * k], [x - 4 * k, y - 3 * k]], 0.17); for (let i = 0; i < 12; i++) egged(p, x + ((i % 4) - 1.5) * 1.8 * k, y + (1 - Math.floor(i / 4)) * 1.9 * k, 0.72 * k); if (more) egged(p, x + 5.4 * k, y - 2.2 * k, 0.9 * k) }
const kids = { skin: '#b8d49a', hair: 'tuft' as const, young: true, size: 0.74 }
const table = () => { const { scene } = stage({ sky: ['#8a5a4a', '#8a5a4a'], sun: '#ffe2ac', way: [-0.55, 0.85, 0.7], power: 0.62, over: '#ffeed0', under: '#8a5a5a', much: 0.76, shade: 24 }); return scene }
const CLOSE: V = [0, 0, 0]
/** Her face, and nothing else. */
const face = (air: Air, how: Parameters<typeof ennet>[2], from: V = [0, 5.0, 7.4], to: V = [0, 4.75, 0], fov = 32, size: [number, number] = [950, 950], more?: (scene: T.Scene) => void): Panel => ({ size, make: () => { const { scene } = stage({ ...air, stars: 0, way: [-0.35, 0.6, 1] }); more?.(scene); const a = ennet(scene, CLOSE, { turn: Math.PI, ...how }); return shot(scene, lens(fov, from, to), [a.root], [a]) } })
/** Its face, from a little below. */
const looks = (air: Air, how: Big, size: [number, number] = [950, 950], from: V = [0, 34, -34], fov = 32, wet = 0, to: V = [0, 37, 0]): Panel => ({ size, make: () => { const { scene } = stage({ ...air, way: [-0.4, 0.7, -0.9], shade: 60 }); const g = giant(scene, CLOSE, how); if (wet) rain(scene, wet, { many: 150, wide: 50, high: 50, from: -14, to: 8 }); const r = scene.children.at(-1)!; if (wet) r.position.set(0, 18, -6); return shot(scene, lens(fov, from, to), [g.root]) } })

export const DIRECTIONS: Record<string, Panel> = {
  'brackle-1a': { size: [1750, 800], make: () => {
    const { scene } = stage(FOG)
    hills(scene, '#93ad84', (x, z) => 3 * Math.sin(x / 26) + 2 * Math.cos(z / 19 + x / 40))
    back(scene, ['#bccac0', '#aabfac'])
    tufts(scene, 8, 130, '#7a9a6c', 110, -50, 24, 1.6)
    build(scene, (m) => {
      const [r, y] = [9, 9.4]
      m.arch(0, y, 0, r, 1.1, '#8a7f86', 0, 1).box(-6, -3, 0, 4, 6, 4.4, '#75697a', true).box(6, -3, 0, 4, 6, 4.4, '#75697a', true)
      // moss, and somebody who has moved in
      m.each(22, (i) => { const a = 0.1 + i * 0.145; m.orb(Math.cos(a) * r, y + Math.sin(a) * r + 0.7, 0.1, 1.3 + (i % 3) * 0.35, i % 2 ? '#6f9650' : '#83aa5c', 0.62) }).each(9, (i) => { const a = 0.5 + i * 0.27; m.bar([Math.cos(a) * r, y + Math.sin(a) * r, 0.9], [Math.cos(a) * r, y + Math.sin(a) * r - 2.2 - (i % 3) * 1.3, 1.0], 0.22, '#6f9650') })
      m.each(11, (i) => { const a = i * 0.6; m.bar([1.4 + Math.sin(a) * 1.5, y + r + 1.5, Math.cos(a) * 1.5], [1.4 + Math.sin(a + 1) * 1.7, y + r + 2.0 + (i % 3) * 0.2, Math.cos(a + 1) * 1.7], 0.32, '#a08050') })
      m.orb(1.4, y + r + 2.7, 0, 1.0, '#4f7fae').orb(0.7, y + r + 3.8, 0.2, 0.66, '#5f92c0').bar([0.2, y + r + 3.8, 0.3], [-0.5, y + r + 3.75, 0.4], 0.24, BRASS).orb(0.42, y + r + 4.0, 0.72, 0.13, INK).bar([2.1, y + r + 2.8, 0], [3.4, y + r + 3.5, 0], 0.42, '#3a6690')
    }, [-9, 2, -8], 0.25)
    for (const [y, z, k] of [[0.5, -34, 0.5], [2, -22, 0.36]] as const) { const o = new T.Mesh(new T.PlaneGeometry(300, 7), flat('#dfe6dc', k)); o.position.set(0, y, z); o.renderOrder = 3; scene.add(o) }
    return shot(scene, lens(33, [0, 8.4, 48], [0, 12, 0]), [])
  } },
  'brackle-1b': { size: [1150, 900], make: () => {
    const { scene } = yard({ gate: 'falling', smoke: false })
    const w: V = [17, 15, 24]
    const h = hand(scene, { pose: 'point', at: [6.6, 6.7, 18.4], to: [-1, -0.3, -0.12], palm: [-0.2, -0.9, 0.4], side: 1, from: w, size: 4.4, colors: [IRON, RUST, RUST], iron: DARK, bare: true })
    build(scene, (m) => m.bar(h.userData.wrist, w, 2.9, RUSTY).orb(...(h.userData.wrist as V), 1.55, DARK))
    return shot(scene, lens(30, [0.4, 7.6, 46], [0.4, 5.6, 14]), [h])
  } },
  'brackle-1c': { size: [1000, 1000], make: () => {
    const { scene, see } = yard({ gate: 'down', open: true })
    const g = giant(scene, [GATE, 0, 27], {})
    const e = ennet(scene, [GATE - 0.3, 0, 9.4], { turn: Math.PI, feel: 'suspicious', look: [GATE, 30, 27], right: { on: [1.15, 2.3, -0.9], along: [0.25, 1, -0.35], palm: [-1, 0, 0], grip: 'hold' } })
    ladle(e.root, [1.0, 1.7, -0.7], [1.65, 4.3, -1.6])
    const c = lens(27, [GATE + 0.6, 4.2, 47], [GATE, 5.6, 8])
    return shot(scene, c, [g.root, e.root], [e], () => see(c))
  } },
  'brackle-1d': looks(FOG, { lean: 0.2, head: [0, 0.35] }, [1000, 1000], [0, 15, -40], 44, 0, [0, 32, 0]),
  'brackle-1e': face(FOG, { feel: 'surprised', talk: true, wide: 0.24 }, [0, 4.9, 7.4], [0, 4.55, 0], 25),
  'brackle-1f': { size: [820, 1000], make: () => {
    const { scene } = yard({ gate: null, missing: true, open: true, smoke: false, fence: false, tuft: null })
    const at: V = [1.6, 0, 11]
    const t = Math.PI - 0.2
    const e = ennet(scene, at, { turn: t, feel: 'bored', look: [GATE - 4, 20, 40], left: { on: [-1.35, 4.5, -0.9], along: [-0.45, 0.85, -0.3], palm: [1, 0, -0.2], grip: 'hold', elbow: [-1.1, 3.1, -0.3] } })
    ladle(e.root, [-1.05, 3.9, -0.72], [-2.5, 6.6, -1.6])
    build(e.root, (m) => m.box(0, 0, 0, 1.7, 0.22, 1.5, '#5f7088', true), [-2.5, 6.75, -1.6]).rotation.set(0.2, 0.3, 0.35)
    near(scene, (m) => { for (const [x, y] of [[3.6, 9.5], [4.2, 11.4], [3.2, 12.6]]) m.bar([x + 0.2, y, 12.8], [x + 0.2, y + 1.2, 12.8], 0.09, WHITE) })
    return shot(scene, lens(30, [2.4, 6.6, 29], [2.6, 5.6, 10]), [e.root], [e])
  } },

  'brackle-2a': { size: [1500, 900], make: () => {
    const { scene, see } = yard({ gate: 'down', open: true })
    const g = giant(scene, [17, 0, 12], { turn: Math.PI - 1.3, lean: 0.22, head: [0, 0.5] })
    const at: V = [-9, 0, 21]
    const e = ennet(scene, at, { turn: Math.PI - 0.9, feel: 'busy', look: [8, 38, 20], right: { on: into(at, Math.PI - 0.9, [-11.1, 4.0, 21.6]), along: toward(Math.PI - 0.9, [-1, 0.35, 0.1]), palm: [0, -1, 0], grip: 'hold' } })
    ladle(scene, [-10.5, 3.8, 21.55], [-13.9, 5.0, 21.9])
    const c = lens(33, [2, 9, 92], [3, 20.5, 10])
    return shot(scene, c, [g.root, e.root], [e], () => see(c))
  } },
  'brackle-2b': looks(FOG, { turn: Math.PI, head: [Math.PI - 0.35, 0] }, [900, 900], [6, 36, -36], 30),
  'brackle-2c': face(FOG, { turn: Math.PI + 0.25, feel: 'smug', talk: true, look: [3, 5, -6] }, [0, 5.2, 10.5], [0, 4.4, 0], 32),
  'brackle-2d': { size: [1150, 900], make: () => {
    const { scene } = yard({ gate: null, fence: false })
    const g = giant(scene, [16, 0, 6], { turn: Math.PI + 0.35, hip: 9, knees: [[-5, 2.6, -8], [5, 2.6, -8]], feet: [[-5, 2.6, 8], [5, 2.6, 8]], lean: 0.55, head: [0, 0.1] })
    const e = ennet(scene, [-3.0, 0, 36], { turn: Math.PI - 0.5, feel: 'curious', look: [2, 12, 6], right: { at: [0.5, 3.35, -1.25], does: 'point', to: [-0.25, 1, 0.1], palm: [-0.5, 0, 1] } })
    return shot(scene, lens(38, [1, 7, 62], [6.5, 14.6, 8]), [g.root, e.root], [e])
  } },
  'brackle-2e': { size: [900, 900], make: () => {
    const { scene } = stage(FOG)
    back(scene, ['#b0c2b8', '#a0b8a0'], -8)
    const e = ennet(scene, [1.5, 0, 0], { turn: Math.PI - 0.15, feel: 'busy', look: [-3, 8, 4], right: { at: [1.75, 3.5, -1.5], does: 'four', to: [0.05, 1, 0], palm: [0, 0, -1], elbow: [1.5, 1.9, -0.8] } })
    return shot(scene, lens(27, [0.2, 4.8, 14], [0.2, 4.4, 0]), [e.root], [e])
  } },
  'brackle-2f': { size: [1500, 900], make: () => {
    const { scene } = yard({ ...RAINY, open: true, smoke: false })
    const g = giant(scene, [17, 0, 12], { turn: Math.PI + 0.7, lean: 0.24, head: [0, 0.5] })
    const e = ennet(scene, [-6, 0, 22], { turn: Math.PI - 0.6, feel: 'tired', look: [6, 26, 20], left: { at: [-1.6, 2.6, -1.1], does: 'open', to: [-0.9, 0.1, -0.7], palm: [0, 1, 0] } })
    return shot(scene, lens(34, [2, 9, 90], [3, 20.5, 10]), [g.root, e.root], [e])
  } },

  'brackle-3a': { size: [1500, 900], make: () => {
    const { scene } = yard({ ...RAINY, open: true, lit: true, smoke: false, fence: false, gate: null })
    const g = giant(scene, [22, 0, -2], { turn: Math.PI - 0.42, sit: true, lean: 0.2, head: [0.2, 0.42], left: { on: [-1.6, 13.4, -13.0], along: [0, 1, 0], to: [1, 0.2, -0.3], palm: [0.2, -0.2, 1], grip: 'key' }, right: { on: [8.2, 17.8, -15.2], along: [0.5, 0.85, 0.25], to: [-0.8, -0.2, -0.5], palm: [-0.3, -0.8, 0.4], grip: 'pinch' } })
    const p = sheetOf(g.root, 7.4, 9.6, () => {})
    p.position.set(3.0, 14.6, -13.4); p.rotation.set(-0.35, Math.PI, 0, 'YXZ')
    pencil(g.root, [6.2, 15.0, -14.6], [0.5, 0.85, 0.2], 5, 1.1)
    const e = ennet(scene, [-3.8, 0.2, 7.9], { turn: Math.PI - 0.5, feel: 'busy', look: [14, 18, 14], talk: true, left: { at: [-1.5, 2.9, -1.0], does: 'open', to: [-0.4, 0.4, -1], palm: [0.2, 1, 0] } })
    return shot(scene, lens(33, [6, 12, 84], [8.5, 13.6, 4]), [g.root, e.root], [e])
  } },
  'brackle-3b': jot([950, 950], 14, (p) => { p.line([[-3.6, -3.4], [3.6, -3.4], [3.6, 3.6], [-3.6, 3.6], [-3.6, -3.4]], 0.2); egged(p, 0, 0, 1.7) }, [3.6, -3.3, 0.1]),
  'brackle-3c': { size: [1100, 850], make: () => {
    const { scene } = yard({ ...RAINY, gate: null, fence: false, smoke: false, missing: true, hung: false })
    const e = ennet(scene, [0, 0, 14], { turn: Math.PI, feel: 'annoyed', look: [4, 14, 28], left: { on: [-0.24, 4.42, -1.0], along: [1, 0.2, 0.05], to: [1, 0.2, 0.05], palm: [0.1, -0.6, 1], grip: 'point', elbow: [-2.3, 3.3, -0.8] }, right: { on: [0.24, 4.42, -1.0], along: [-1, 0.2, 0.05], to: [-1, 0.2, 0.05], palm: [-0.1, -0.6, 1], grip: 'point', elbow: [2.3, 3.3, -0.8] } })
    for (const [x, y, a] of [[-5.4, 7.2, 0.5], [5.6, 5.4, -0.6]]) { build(scene, (m) => m.box(0, 0, 0, 1.9, 0.24, 1.5, '#5f7088', true), [x, y, 14]).rotation.set(0.6, 0.4, a); near(scene, (m) => m.each(3, (i) => m.bar([x - 0.6 + i * 0.6, y + 1.2, 14], [x - 0.6 + i * 0.6, y + 3, 14], 0.08, WHITE))) }
    return shot(scene, lens(30, [0, 5.4, 31], [0, 5.4, 12]), [e.root], [e])
  } },
  'brackle-3d': looks(RAIN, { sit: true, head: [0, 0.25], eyes: 0.6, lean: 0.1 }, [850, 850], [0, 21, -40], 27, 3, [0, 25, 0]),
  'brackle-3e': face(RAIN, { turn: Math.PI - 0.35, feel: 'happy', talk: true, look: [-3, 7, -6], right: { at: [1.5, 3.4, -1.1], does: 'open', to: [0.3, 1, -0.2], palm: [-0.4, 0.2, -1] } }, [0.3, 5.0, 13], [0.6, 4.2, 0], 30, [1000, 850]),
  'brackle-3f': jot([950, 850], 13, (p) => dozen(p, -1.2, 0.2, 1.1), [5.0, -2.5, 0.1]),
  'brackle-3g': { size: [1350, 850], make: () => {
    const { scene } = yard({ ...RAINY, gate: null, fence: false, smoke: false, lit: true, hung: false })
    const e = ennet(scene, [4.6, 0, 13], { turn: Math.PI + 0.2, feel: 'neutral', look: [0, 9, 30], talk: true })
    return shot(scene, lens(26, [7.0, 5.2, 30], [7.0, 4.9, 10]), [e.root], [e])
  } },

  // what she tells, and what it draws
  'brackle-4a': { size: [1300, 750], make: () => {
    const { scene } = stage(LONG_AGO)
    ground(scene, '#c9c46a'); back(scene, ['#e0b868', '#d4bc62'])
    tufts(scene, 3, 50, '#a8a84a', 70, -22, 12)
    for (const [w, y, c] of [[7.4, 0.04, '#3f8fae'], [6.6, 0.07, '#6ac0d4']] as const) { const o = new T.Mesh(new T.PlaneGeometry(w, 90).rotateX(-Math.PI / 2), flat(c)); o.position.set(-1, y, -10); scene.add(o) }
    build(scene, (m) => { m.box(-1, 0.9, -5, 11, 0.4, 2, WOOD, true); m.each(4, (i) => m.arch(-1, 0.1, 1.2, 1.4 + i * 0.5, 0.05, '#d8f2f8', 0, 0)) })
    const boy = villager(scene, [-1, -1.1, 1.6], { ...kids, wear: '#4a86b8', turn: Math.PI - 0.2, feel: 'surprised', left: { at: [-1.5, 3.6, -0.6], does: 'open', to: [-0.6, 1, 0], palm: [0, 0, -1] }, right: { at: [1.5, 3.6, -0.6], does: 'open', to: [0.6, 1, 0], palm: [0, 0, -1] } })
    near(scene, (m) => { for (let i = 0; i < 9; i++) { const a = i * 0.7; m.orb(-1 + Math.cos(a) * 2.2, 1.0 + Math.abs(Math.sin(a * 1.7)) * 1.8, 1.8 + Math.sin(a) * 1.2, 0.2 + (i % 3) * 0.07, '#d8f2f8') } })
    const who: Who[] = [boy]
    for (const [x, z, t, wear, hair, k] of [[-7.4, 0.4, -0.9, '#c0564a', 'short', 1], [-9.8, -2.4, -0.7, '#d8a040', 'bun', 0.96], [5.2, 0.2, 0.9, '#5a7ab0', 'short', 1.02], [7.8, -2, 0.8, '#7a5a9a', 'bun', 0.98]] as const) {
      const at: V = [x, 0, z]
      const turn = Math.PI + t
      const near = Math.abs(x) < 7.5
      const s = x < 0 ? 1 : -1
      const a = villager(scene, at, { wear, hair, turn, size: k, feel: 'happy', talk: true, look: [-1, 2, 1.6], ...(near ? { [s > 0 ? 'right' : 'left']: { at: [s * 0.7, 2.9, -1.5], does: 'open', to: [0, 0.1, -1], palm: [0, 1, 0] } } : {}) })
      if (near) build(a.root, (m) => m.box(s * 0.7, 3.12, -2.0, 1.7, 0.3, 1.3, WHITE, true).box(s * 0.7, 3.42, -2.0, 1.6, 0.28, 1.2, '#e88a7a', true).box(s * 0.7, 3.7, -2.0, 1.65, 0.28, 1.25, '#9fd0dc', true))
      who.push(a)
    }
    return shot(scene, lens(31, [-1, 6, 25], [-1, 3.3, -2]), who.map((a) => a.root), who)
  } },
  'brackle-4aa': jot([800, 750], 11.5, (p) => fell(p, 0, -0.4, 0.8)),
  'brackle-4b': { size: [1300, 750], make: () => {
    const { scene } = stage(LONG_AGO)
    ground(scene, '#c9c46a'); back(scene, ['#e0b868', '#d4bc62'])
    tufts(scene, 6, 40, '#a8a84a', 70, -22, 12)
    build(scene, (m) => { for (let r = 0; r < 6; r++) for (let i = 0; i < 9 - Math.max(0, r - 0.5) * 1.35; i++) m.box(-13 + i * 2.5 + (r % 2) * 0.6, r * 1.0, -2, 2.4, 0.94, 2.2, ['#c4b49a', '#b0a28e', '#d0c2aa'][(i + r * 2) % 3], true); m.box(8.4, 0, 1.4, 2.3, 0.9, 1.6, '#c4b49a', true).box(10.4, 0, -0.6, 2.3, 0.9, 1.6, '#b0a28e', true).box(9.2, 0.9, 0.4, 2.3, 0.9, 1.6, '#d0c2aa', true).can(4.6, 0, 2.6, 0.9, 1.5, IRON, 1.1, 16).bar([4.6, 1.3, 2.6], [5.6, 2.7, 2.2], 0.16, WOOD) })
    const a = villager(scene, [-1.2, 0.0, 0.7], { wear: '#4f7f6a', turn: Math.PI - 0.12, lean: -0.24, feel: 'tired', hair: 'short', cap: '#d8a040', look: [-1.6, 0, 8], left: { at: [-0.35, 2.3, -0.95], does: 'flat', to: [1, 0.1, 0], palm: [0, 0, 1] }, right: { at: [0.35, 2.05, -0.95], does: 'flat', to: [-1, 0.1, 0], palm: [0, 0, 1] } })
    build(a.root, (m) => { for (const [i, [x, y, h]] of ([[1.4, 6.0, 0.8], [2.2, 7.0, 1.1], [3.3, 8.2, 1.5]] as const).entries()) m.word('Z', -x, y, -0.6 - i * 0.05, h, INK) })
    return shot(scene, lens(31, [-1, 5, 25], [-1, 4.0, -2]), [a.root], [a])
  } },
  'brackle-4ba': jot([800, 750], 11.5, (p) => bricks(p, -4.0, -2.6, 0.92)),
  'brackle-4c': { size: [1300, 750], make: () => {
    const { scene } = stage(LONG_AGO)
    ground(scene, '#c9c46a'); back(scene, ['#e0b868', '#d4bc62'])
    build(scene, (m) => { m.box(0, 0.01, 2, 5, 0.1, 40, '#e8d49a', true); for (const s of [-1, 1]) { m.box(s * 10.5, 0, -4, 11, 9, 8, s < 0 ? '#e8b48a' : '#c8d0a4', true).cut([[s * 10.5 - 6.6, 9], [s * 10.5 + 6.6, 9], [s * 10.5, 15]], -4, 9.6, '#a85a48').box(s * 8.0, 0, 0.1, 3.6, 7, 0.4, DARKWOOD, true).box(s * 8.0, 0.4, 0.3, 2.9, 6.3, 0.3, s < 0 ? '#3f8f8a' : '#c0564a', true).box(s * 8, 0, 1.8, 4.4, 0.6, 2.8, STONEY, true).box(s * 12.8, 3.2, 0.1, 3, 3, 0.4, DARKWOOD, true).box(s * 12.8, 3.5, 0.3, 2.4, 2.4, 0.2, '#7fb8c4', true) } })
    const who = [-1, 1].map((s) => villager(scene, [s * 7.6, 0.6, 2.4], { wear: '#7a5a9a', apron: '#f4e6c8', hair: 'bun', turn: Math.PI - s * 0.5, feel: 'annoyed', look: [-s * 6, 4.4, 5], left: { at: [-0.72, 2.0, -0.35], does: 'fist', to: [1, -0.2, 0.2], palm: [0.3, 0, 1], elbow: [-1.6, 2.4, 0.1] }, right: { at: [0.72, 2.0, -0.35], does: 'fist', to: [-1, -0.2, 0.2], palm: [-0.3, 0, 1], elbow: [1.6, 2.4, 0.1] } }))
    return shot(scene, lens(31, [0, 6, 28], [0, 4.6, 0]), who.map((a) => a.root), who)
  } },
  'brackle-4ca': jot([800, 750], 11.5, (p) => { const o = p.line; p = { ...p, line: (q, t) => o(q.map(([x, y]) => [x, y - 1.8]), t) }; for (const s of [-1, 1]) { p.line([[s * 2.6 - 1.7, -1.6], [s * 2.6 + 1.7, -1.6], [s * 2.6 + 1.7, 1.8], [s * 2.6 - 1.7, 1.8], [s * 2.6 - 1.7, -1.6]], 0.17); p.line([[s * 2.6 - 0.5, -1.6], [s * 2.6 - 0.5, 0.2], [s * 2.6 + 0.5, 0.2], [s * 2.6 + 0.5, -1.6]], 0.14) } }),
  'brackle-4d': { size: [1300, 750], make: () => {
    const { scene } = stage(LONG_AGO)
    ground(scene, '#c9c46a'); back(scene, ['#e0b868', '#d4bc62'])
    tufts(scene, 11, 50, '#a8a84a', 70, -22, 10)
    build(scene, (m) => { m.box(8, 0, -8, 13, 8, 8, '#e8d0a0', true).cut([[0.4, 8], [15.6, 8], [8, 14.4]], -8, 9.6, '#5a7a94').box(5.4, 0, -3.9, 3.2, 6, 0.4, RED, true).box(10.4, 2.8, -3.9, 3.2, 3, 0.4, '#7fb8c4', true); m.each(9, (i) => m.box(-14 + i * 3.1, 0.01, 1.2 + Math.sin(i) * 0.4, 2.6, 0.12, 2.4, '#e8d49a', true)) })
    const d = dog(scene, [-1.6, 0, 1.2], -Math.PI / 2 - 0.5, { sit: true })
    d.scale.setScalar(1.35)
    const e = villager(scene, [-12.4, 0, -1.6], { wear: '#c0564a', turn: Math.PI / 2 + 0.5, hair: 'short', look: [-1, 2, 1], left: { at: [-1.6, 3.8, -0.4], does: 'open', to: [-0.4, 1, 0], palm: [0, 0, -1] } })
    return shot(scene, lens(30, [-2, 5, 25], [-2, 3.6, -2]), [d, e.root], [e])
  } },
  'brackle-4da': jot([800, 750], 11.5, (p) => { p.line([[-4.4, -2.4], [4.4, -2.4]], 0.14); hound(p, -0.3, -0.85, 0.88) }),
  'brackle-4e': { size: [1950, 700], make: () => {
    const s = slope({ air: RAIN, land: GREENS.RAIN, snow: false, wall: true, stream: false, tuft: '#5a8058', far: ['#7f9098', '#6f8a7c'], last: { gate: null, lit: true, fence: false } })
    rain(s.scene, 7, { many: 420, wide: 170, high: 70, from: -20, to: 60 })
    const c = lens(31, [-4, 20, 104], [-4, 9, -20])
    return shot(s.scene, c, [], [], () => s.see(c))
  } },

  'brackle-5a': { size: [1500, 850], make: () => {
    const { scene, see } = yard({ air: EVENING, land: '#7f8f76', far: ['#7a6c98', '#6a6a8a'], tuft: '#5f7a5a', open: true, lit: true, fence: false, gate: null })
    const e = soupy(scene, [-4.2, 0.2, 9.4], { turn: Math.PI - 0.45, feel: 'smug', look: [14, 16, 14], talk: true })
    const w: V = [17, 9, 11]
    const h = hand(scene, { pose: 'open', at: [7.6, 3.6, 10.6], to: [-1, 0.1, 0.05], palm: [0.1, 1, 0.12], side: 1, from: w, size: 4.2, colors: [IRON, RUST, RUST], iron: DARK, bare: true })
    build(scene, (m) => m.bar(h.userData.wrist, w, 2.8, RUSTY).orb(...(h.userData.wrist as V), 1.5, DARK))
    const c = lens(30, [0.8, 6, 34], [0.8, 4.9, 8])
    return shot(scene, c, [e.root, h], [e], () => see(c))
  } },
  'brackle-5b': looks(EVENING, { sit: true, head: [0, 0.2], lean: 0.1, night: true }, [850, 850], [-6, 21, -40], 27, 0, [0, 25, 0]),
  'brackle-5c': { size: [850, 850], make: () => { const { scene } = stage(EVENING); const e = soupy(scene, CLOSE, { turn: Math.PI + 0.15, feel: 'annoyed', look: [4, 9, 8] }); return shot(scene, lens(28, [0, 5, 13.5], [0, 4.0, 0]), [e.root], [e]) } },
  'brackle-5d': { size: [850, 850], make: () => {
    const { scene } = stage({ ...EVENING, way: [-0.4, 0.7, -0.9] })
    const g = giant(scene, CLOSE, { sit: true, head: [0, 0.2], lean: 0.1, eyes: 0.75, night: true })
    const see = [puffs(scene, [-6.2, 28.2, -1.5], '#e8e0f0', 4, 0.9), puffs(scene, [5.8, 27.4, -1.5], '#e8e0f0', 4, 0.9)]
    const c = lens(31, [5, 21, -42], [0, 26.6, 0])
    return shot(scene, c, [g.root], [], () => { for (const f of see) f(c) })
  } },
  'brackle-5e': { size: [1200, 850], make: () => {
    const { scene } = yard({ air: { ...STARS, much: 0.7 }, land: '#44587e', far: ['#2c3a70', '#34467c'], tuft: '#324a70', dark: true, open: true, lit: true, fence: false, gate: null, smoke: false })
    const e = soupy(scene, [-4.0, 0.2, 9.4], { turn: Math.PI + 0.3, feel: 'tired', look: [-3, 6, 30], talk: true })
    return shot(scene, lens(28, [-3.4, 5.4, 26], [-3.4, 4.6, 8]), [e.root], [e])
  } },
  'brackle-5f': { size: [1500, 850], make: () => {
    const { scene, see } = yard({ air: { ...STARS, stars: 420 }, land: '#3c507a', far: ['#28366a', '#304274'], tuft: '#2f466c', dark: true, open: true, lit: true, fence: false, gate: null })
    const g = giant(scene, [21, 0, -1], { turn: Math.PI - 0.35, sit: true, lean: 0.16, head: [0.2, 0.55], eyes: 0.7, night: true })
    const e = soupy(scene, [-3.9, 0.2, 9], { turn: Math.PI - 0.7, feel: 'tired', look: [18, 20, 2] })
    const c = lens(33, [6, 14, 92], [8, 19, 0])
    return shot(scene, c, [g.root, e.root], [e], () => see(c))
  } },
  'brackle-5g': { size: [1200, 850], make: () => {
    const { scene } = stage({ ...STARS, sky: ['#1a2358', '#1a2358'], sun: '#ffd8a0', stars: 60, power: 0.75, much: 0.72 })
    const from: V = [-1.2, 3.8, 0.4]
    const to: V = [-1.6, -0.6, 0]
    const s = hookSpoon(scene, from, 5.2, true, { from, to })
    const on = v(from).lerp(v(to), 0.15).toArray() as V
    const h = grab(scene, { pose: 'pinch', on, along: v(from).sub(v(to)).toArray() as V, to: [-0.75, 0.35, -0.55], palm: [-0.35, -0.75, -0.55], side: 1, from: [10, -1, 7], size: 4.2, colors: [IRON, RUST, RUST], iron: DARK, bare: true })
    build(scene, (m) => m.bar(h.userData.wrist, [10, -1, 7], 2.8, RUSTY).orb(...(h.userData.wrist as V), 1.5, DARK))
    return shot(scene, lens(30, [0, 1.6, 19], [0, 0.8, 0]), [h, s])
  } },

  'brackle-6': { size: [1950, 1100], share: 1, make: () => {
    const { scene, see } = yard({ air: { ...STARS, much: 0.68 }, land: '#aebfe8', far: ['#5a6fae', '#7f94cc'], tuft: null, snow: true, dark: true, lit: true, bowls: true, fence: true, mended: true })
    const g = giant(scene, [24, 0, -7], { turn: Math.PI - 0.14, sit: true, lean: 0.14, head: [0.2, 0.5], eyes: 0.28, quilt: true, snow: true, night: true })
    // the wind comes from the right, and goes over the house
    const roll = dice(31)
    near(scene, (m) => m.each(420, () => { const [x, y, z] = [-60 + roll() * 130, roll() * 62, -14 + roll() * 60]; const lee = x < 14 && x > -16 && y < 26; if ((lee && roll() < 0.9) || (x > 8 && x < 44 && y < 36)) return; const r = 0.1 + roll() * 0.14; m.bar([x, y, z], [x - 1.5 - roll() * 1.6, y - 0.5, z], r * 1.5, '#f0f5ff') }))
    const l = new T.PointLight(WARM, 70, 40, 1.5); l.position.set(4, 5, 12); scene.add(l)
    const spot = halo(scene, [4, 5.2, 7.6], 5.2, '#ffcf6a', 0.2)
    const c = lens(33, [6, 11, 86], [11.5, 14.6, 0])
    return shot(scene, c, [g.root], [], () => { see(c); spot(c) })
  } },

  'brackle-7a': { size: [1150, 1000], make: () => {
    const { scene, see } = yard(SNOWED)
    const g = giant(scene, [15, 0, 18], { turn: Math.PI + 0.35, lean: 0.12, head: [0.1, 0.45], left: { on: [-9.4, 19.6, -9.6], along: [0, 1, 0], to: [0.5, 0.5, -0.7], palm: [0.9, 0, 0.3], grip: 'key' } })
    build(g.root, (m) => m.box(0, 0, 0, 4, 2.6, 0.5, '#ecd6a8', true).box(0, 1.25, 0.3, 4, 0.1, 0.1, '#c9a86e', true), [-9.2, 19.6, -10.4], 0.2)
    const e = ennet(scene, [-3.2, 0, 21], { out: true, turn: Math.PI - 0.8, feel: 'smug', look: [14, 38, 18], left: { at: [-0.35, 2.3, -0.95], does: 'flat', to: [1, 0.1, 0], palm: [0, 0, 1] }, right: { at: [0.35, 2.05, -0.95], does: 'flat', to: [-1, 0.1, 0], palm: [0, 0, 1] } })
    const c = lens(37, [5, 9, 98], [6, 21.5, 10])
    return shot(scene, c, [g.root, e.root], [e], () => see(c))
  } },
  'brackle-7b': { size: [1150, 1000], make: () => {
    const s = slope({ prints: 0.42 })
    const p = s.way.getPointAt(0.31)
    const g = giant(s.scene, [p.x, up(p.z), p.z], { feet: [[-4.6, 4.8, -6.4], [4.6, 0.2, 5.4]], head: [0.7, 0.35], lean: 0.1, left: { at: [-13, 16.2, -7], to: [0, -1, -0.5], palm: [1, 0, 0] } })
    const q = s.way.getPointAt(0.245)
    const e = walker(s.scene, [q.x, up(q.z) - 0.4, q.z + 1], 0.1)
    return shot(s.scene, lens(38, [34, 26, 112], [-3, 17, 34]), [g.root, e.root], [e])
  } },
  'brackle-7c': { size: [1500, 850], make: () => {
    const s = slope({ prints: 0.44, wall: false })
    const g = giant(s.scene, [3, up(24) + 0.6, 24], { feet: [[-4.8, 1.6, -13], [4.8, 0.6, 12]], knees: [[-5, 9.4, -9], [5, 8.4, 4]], hip: 15, lean: 0.16, head: [0, 0.3], right: { at: [12, 17, -9], to: [0, -0.8, -0.7], palm: [-1, 0, 0] }, left: { at: [-12, 14, 6], to: [0, -1, 0.3], palm: [1, 0, 0] } })
    const e = walker(s.scene, [5, up(48) + 1.2, 48], 0)
    e.root.rotation.x = -0.25
    return shot(s.scene, lens(33, [92, 22, 40], [0, 13, 32]), [g.root, e.root], [e])
  } },
  'brackle-7d': { size: [1150, 850], make: () => {
    const { scene } = stage(BLUE)
    ground(scene, GREENS.SNOW); back(scene, ['#b4c8e4', '#cddcf0'])
    build(scene, (m) => { for (let i = 0; i < 9; i++) { const h = 3.4 - Math.max(0, i - 4) * 0.8; if (h > 0.2) m.box(12 - i * 3.6, 0, 0, 3.6, h, 3, i % 2 ? '#a89e94' : '#b8ac9e', true).box(12 - i * 3.6, h, 0, 3.75, 0.8, 3.4, WHITE, true) } })
    const w: V = [9, 13, 3]
    const h = hand(scene, { pose: 'flat', at: [3.4, 5.5, 0.4], to: [-1, -0.12, 0], palm: [-0.1, -1, 0], side: 1, from: w, size: 4.3, colors: [IRON, RUST, RUST], iron: DARK, bare: true })
    build(scene, (m) => m.bar(h.userData.wrist, w, 2.9, RUSTY).orb(...(h.userData.wrist as V), 1.55, DARK))
    const at: V = [12.6, -0.5, 5.4]
    const e = ennet(scene, at, { out: true, turn: Math.PI / 2 - 0.3, feel: 'happy', look: [2, 6, 0] })
    return shot(scene, lens(34, [2, 8, 36], [2, 5.4, 0]), [h, e.root], [e])
  } },
  'brackle-7e': { size: [1150, 850], make: () => {
    const s = slope({ prints: 0.72 })
    build(s.scene, (m) => { for (const [x, z, r] of [[-80, 190, 50], [20, 210, 66], [100, 180, 46]]) m.orb(x, -44, z, r, '#b4c8e4', 0.4) })
    const g = giant(s.scene, [0, up(-20), -20], { feet: [[-4.8, 2.6, -2], [4.8, 2.6, 2]], lean: 0.12, head: [-0.55, 0.4], right: { at: [12.6, 24, -9], does: 'open', to: [0.15, 1, -0.2], palm: [-0.1, 0.1, -1] } })
    const e = walker(s.scene, [17, up(-12) - 0.2, -14], 0.05)
    return shot(s.scene, lens(44, [-12, up(-66) + 26, -80], [0, up(-20) + 18, -18]), [g.root, e.root], [e])
  } },
  'brackle-7f': { size: [1450, 900], make: () => {
    const s = slope({ prints: 0.86 })
    const p = s.way.getPointAt(0.87)
    const g = giant(s.scene, [p.x, up(p.z), p.z], { lean: 0.1, turn: -0.2 })
    const q = s.way.getPointAt(0.76)
    const e = walker(s.scene, [q.x, up(q.z) - 0.4, q.z], 0)
    const c = lens(24, [0, 1, 0], [0, 0, 0])
    const n = v([0, Math.cos(STEEP), Math.sin(STEEP)])
    c.up.set(-1, 0, 0)
    c.position.copy(v([0, 0, -6])).add(n.multiplyScalar(256)); c.lookAt(0, 0, -6)
    return shot(s.scene, c, [g.root, e.root], [e])
  } },

  'brackle-8a': looks(BLUE, { head: [-0.35, 0.2], snow: true }, [950, 900], [7, 32, -40], 32),
  'brackle-8b': looks(BLUE, { head: [0, 0.35], snow: true, eyes: 1.0 }, [900, 900], [0, 35, -27], 24, 0, [0, 38, 0]),
  'brackle-8c': { size: [1500, 900], make: () => {
    const { scene, see } = yard({ ...SNOWED, air: BLUE })
    const g = giant(scene, [22, 0, -44], { turn: Math.PI + 0.1 })
    const c = lens(36, [2, 11, -88], [2, 9.4, 0])
    void g
    return shot(scene, c, [g.root], [], () => see(c))
  } },
  'brackle-8d': { size: [1000, 1000], make: () => {
    const { scene } = stage(BLUE)
    ground(scene, GREENS.SNOW); back(scene, ['#b4c8e4', '#cddcf0'])
    const w: V = [2.6, 17, -1]
    const h = hand(scene, { pose: 'point', at: [2.2, 8.0, 0], to: [-0.12, -1, 0.05], palm: [-1, 0.1, 0.1], side: 1, from: w, size: 4.4, colors: [IRON, RUST, RUST], iron: DARK, bare: true })
    build(scene, (m) => m.bar(h.userData.wrist, w, 2.9, RUSTY).orb(...(h.userData.wrist as V), 1.55, DARK))
    const [at, t]: [V, number] = [[-1.35, -0.7, 1.1], Math.PI - 0.7]
    const e = ennet(scene, at, { out: true, turn: t, feel: 'tired', talk: true, look: [3, 14, 6], lean: 0.18, left: { on: into(at, t, [1.0, 2.7, 0.9]), along: toward(t, [0, 1, 0]), palm: toward(t, [0.2, 0, -1]), grip: 'hold' }, right: { at: [0.5, 2.0, -1.0], does: 'flat', to: [-1, 0.3, 0], palm: [0, 0, 1] } })
    return shot(scene, lens(33, [0.6, 5.2, 21], [0.6, 5.0, 0]), [h, e.root], [e])
  } },
  'brackle-8e': { size: [1900, 780], make: () => {
    const { scene, see } = yard({ ...SNOWED, open: true, lit: true, gate: null })
    const g = giant(scene, [18, 0, 12], { turn: Math.PI - 0.9, head: [0.2, 0.55], lean: 0.12 })
    build(scene, (m) => { for (const [x, y] of [[-15, 0], [-13.4, 0], [-14.2, 1.4]]) m.can(x, y + 0.7, 9, 0.7, 0.01, WOOD).bar([x, y + 0.7, 7.4], [x, y + 0.7, 10.6], 1.3, WOOD).orb(x, y + 0.7, 10.6, 0.6, '#e4c08a', 1, 0.1); m.orb(-14.2, 2.8, 9, 1.6, WHITE, 0.3) })
    const e = ennet(scene, [-4.2, 0, 21], { out: true, turn: 0.1, right: { on: [0.75, 2.3, -0.9], along: [-1, 0.1, 0], palm: [0, 1, 0], grip: 'hold' }, left: { on: [-0.75, 2.2, -0.9], along: [-1, 0.1, 0], palm: [0, 1, 0], grip: 'hold' } })
    build(e.root, (m) => m.bar([-1.7, 2.1, -0.95], [1.9, 2.4, -0.95], 0.62, WOOD).bar([-1.4, 2.75, -1.0], [1.6, 2.85, -1.0], 0.56, DARKWOOD))
    const c = lens(37, [3, 9, 96], [4, 21, 8])
    return shot(scene, c, [g.root, e.root], [e], () => see(c))
  } },

  'brackle-9a': { size: [1200, 850], make: () => {
    const { scene } = stage(BLUE)
    ground(scene, GREENS.SNOW); back(scene, ['#b4c8e4', '#cddcf0'])
    const g = giant(scene, CLOSE, { turn: Math.PI - 0.3, sit: true, lean: 0.22, head: [0, 0.55], snow: true, left: { on: [-4.6, 13.6, -14.4], along: [0, 1, 0], to: [0.9, 0.3, -0.3], palm: [0.2, 0, 1], grip: 'key' }, right: { on: [5.2, 13.6, -14.4], along: [0, 1, 0], to: [-0.9, 0.3, -0.3], palm: [-0.2, 0, 1], grip: 'key' } })
    const p = sheetOf(g.root, 10.4, 11.6, everything)
    p.position.set(0.3, 13.6, -14.9); p.rotation.set(-0.3, Math.PI, 0, 'YXZ')
    return shot(scene, lens(32, [6, 16, 56], [2.6, 14.6, 0]), [g.root])
  } },
  'brackle-9b': { size: [850, 850], make: () => {
    const { scene } = stage(BLUE)
    const g = sheetOf(scene, 9, 10, everything)
    g.rotation.set(0.1, 0.85, 0.06)
    build(g, (m) => m.box(0, -5, -0.17, 9, 10, 0.06, '#f4e2bc', true))
    const all = ([-1, 1] as const).map((k) => { const on = g.localToWorld(v([k * 4.0, -2.6, 0])).toArray() as V; const from: V = [k * 13, -11, 3]; const h = grab(scene, { pose: 'key', on, along: [0, 1, 0], to: [-k * 0.55, 0.75, 0], palm: k > 0 ? [-0.5, 0, 1] : [0.5, 0, 1], side: k, from, size: 3.2, colors: [IRON, RUST, RUST], iron: DARK, bare: true }); build(scene, (m) => m.bar(h.userData.wrist, from, 2.2, RUSTY).orb(...(h.userData.wrist as V), 1.15, DARK)); return h })
    return shot(scene, lens(30, [0, 0, 26], [0, 0, 0]), [...all, g])
  } },
  'brackle-9c': { size: [1950, 860], share: 1, make: () => {
    const { scene } = stage({ sky: ['#e8dcc0', '#e8dcc0'], sun: '#fff4dc', way: [-0.4, 0.7, 0.9], power: 0.7, over: '#fffaf0', under: '#d0b088', much: 0.92, shade: 30 })
    build(scene, (m) => m.box(0, -30, -0.6, 90, 60, 0.4, '#f6e8c8', true))
    fold(scene, -0.4, 0, 0.09, 60, -0.15); fold(scene, 0, -1.5, 90, 0.09, -0.15)
    const g = new T.Group(); scene.add(g)
    const pen = '#54506e'
    build(g, (m) => {
      const p = pens(g, m, 0)
      const l = (q: [number, number][], t = 0.09) => p.line(q, t, pen)
      // somebody who drew very well
      const hut = (x: number, y: number, k: number, i: number) => { const a = (dx: number, dy: number): [number, number] => [x + dx * k, y + dy * k]; const o = new T.Mesh(new T.ShapeGeometry(new T.Shape([a(-1, 0), a(1.7, 0.25), a(1.7, 1.5), a(1.0, 2.5), a(-0.7, 2.3), a(-1.25, 1.25)].map(([p, q]) => new T.Vector2(p, q)))), flat(['#f0d4a8', '#e8c8b0', '#dcd8b0', '#d8d0d8'][i % 4])); o.position.z = -0.1; g.add(o); l([a(-1, 1.2), a(-1, 0), a(0.5, 0), a(0.5, 1.2)]); l([a(0.5, 0), a(1.7, 0.25), a(1.7, 1.4)]); l([a(-1.25, 1.1), a(-0.25, 2.3), a(0.75, 1.1)], 0.12); l([a(-0.25, 2.3), a(1.0, 2.5), a(1.95, 1.35), a(0.75, 1.1), a(-1.25, 1.1)]); l([a(-0.45, 0), a(-0.45, 0.75), a(0, 0.75), a(0, 0)]); l([a(0.9, 0.55), a(0.9, 1.0), a(1.3, 1.08), a(1.3, 0.62), a(0.9, 0.55)], 0.07); l([a(0.4, 2.4), a(0.4, 2.95), a(0.7, 2.98), a(0.7, 2.45)]); if (i % 2) p.soft([a(0.55, 3.1), a(0.8, 3.4), a(0.5, 3.7), a(0.9, 4.0)], 0.06) }
      const at: [number, number, number][] = [[-13.2, 3.4, 0.8], [-10.2, 4.0, 0.76], [-7.4, 3.5, 0.8], [-4.4, 4.1, 0.74], [-1.6, 3.7, 0.78], [1.6, 4.2, 0.74], [4.6, 3.6, 0.8], [7.6, 4.2, 0.76], [10.6, 3.6, 0.8], [13.4, 4.0, 0.76], [-14.4, 0.2, 1.05], [-10.6, 0.0, 1.08], [-6.8, 0.4, 1.05], [3.2, 0.1, 1.08], [7.2, 0.4, 1.05], [12.4, 0.2, 1.08], [-13.0, -3.6, 1.3], [-8.2, -3.8, 1.3], [5.6, -3.7, 1.3], [12.6, -3.6, 1.3]]
      at.forEach(([x, y, k], i) => hut(x, y, k, i))
      for (const d of [0, 1.1]) p.soft([[-1.4 + d, 3.2], [-2.6 + d, 1.6], [-1.6 + d, 0], [-3.0 + d, -1.8], [-2.0 + d, -4.4]], 0.1)
      l([[-4.1, -1.2], [0.0, -0.9], [0.0, -1.25], [-4.1, -1.55], [-4.1, -1.2]], 0.1)
      bricks({ ...p, line: (q, t) => p.line(q, t, pen) }, 9.0, -1.9, 0.42)
      hound({ ...p, line: (q, t) => p.line(q, t, pen) }, 1.7, -3.5, 0.34)
      m.word('BRACKLE', 0, 8.7, 0.1, 2.9, INK).word('FLATTEN BY NOON', -1.4, -7.2, 0.1, 2.9, INK)
      l([[11.9, -7.8], [13.7, -7.8], [13.7, -6.0], [11.9, -6.0], [11.9, -7.8]], 0.2)
      // an army that no longer exists
      for (const r2 of [1.9, 1.55]) p.line(Array.from({ length: 33 }, (_, i): [number, number] => [15.6 + Math.sin(i / 5.0929) * r2, 7.7 + Math.cos(i / 5.0929) * r2]), 0.12, '#b8433a')
      for (const y of [6.7, 7.35, 8.0]) p.line([[14.8, y], [15.6, y + 0.7], [16.4, y]], 0.2, '#b8433a')
      // and then somebody with a thick pencil, twice
      p.line([[-15.6, 6.4], [-6, 2.7], [5, -1.4], [15.2, -4.9]], 0.62, '#3a3446'); p.line([[15.4, 6.2], [4, 2.0], [-7, -2.1], [-15.8, -4.8]], 0.62, '#3a3446')
    })
    return shot(scene, lens(20, [0, 0.3, 57.5], [0, 0.3, 0]), [])
  } },
  'brackle-9d': { size: [1000, 850], make: () => {
    const { scene } = stage(BLUE)
    ground(scene, GREENS.SNOW)
    const w: V = [12, 9, 2]
    const h = hand(scene, { pose: 'flat', at: [4.6, 1.3, -0.4], to: [-1, -0.08, 0.1], palm: [0, -1, 0], side: 1, from: w, size: 4.3, colors: [IRON, RUST, RUST], iron: DARK, bare: true })
    build(scene, (m) => m.bar(h.userData.wrist, w, 2.8, RUSTY).orb(...(h.userData.wrist as V), 1.5, DARK))
    const e = ennet(scene, [-4.6, 0, 1.6], { out: true, turn: Math.PI - 0.5, look: [2, 1, 4] })
    for (const [x, z] of [[-9.5, 3.8], [-8, 2.6]]) { const o = new T.Mesh(new T.CircleGeometry(0.6, 20).rotateX(-Math.PI / 2).scale(1.5, 1, 1), flat('#a8bce8')); o.position.set(x, 0.04, z); scene.add(o) }
    return shot(scene, lens(23, [-1.4, 2.4, 16], [-1.4, 1.5, 0]), [h, e.root], [e])
  } },
  'brackle-9e': face(BLUE, { out: true, feel: 'neutral', look: [0.6, 3.4, -5] }, [0, 5.0, 8.4], [0, 4.7, 0], 26, [850, 850]),
  'brackle-9f': { size: [1250, 850], make: () => {
    const s = slope({ prints: 0, wall: true, last: { gate: null, fence: false } })
    const sun = new T.Mesh(new T.CircleGeometry(170, 48), flat('#fffbe4')); sun.position.set(1080, 1900, -4300); s.scene.add(sun)
    const ring = new T.Mesh(new T.CircleGeometry(250, 48), flat('#ffeeb0', 0.55)); ring.position.set(1080, 1900, -4310); s.scene.add(ring)
    const e = ennet(s.scene, [-9, up(58), 58], { out: true, turn: -0.35, look: [6, 14, -60] })
    const c = lens(36, [-8, up(76) + 8, 80], [-3, 19, -30])
    return shot(s.scene, c, [e.root], [e], () => s.see(c))
  } },
  'brackle-9g': face(BLUE, { out: true, feel: 'bored', talk: true }, [0, 5.0, 7.4], [0, 4.68, 0], 23, [1200, 900]),

  'brackle-10a': { size: [1150, 1000], make: () => {
    const { scene, see } = yard({ ...SPRUNG, gate: 'up' })
    const g = giant(scene, [20, 0, -2], { turn: Math.PI - 0.35, hip: 11, feet: [[-5.4, 2.6, -8], [5.4, 2.6, 3]], knees: [[-5.6, 11.4, -9.6], [5.6, 3.4, -6.5]], lean: 0.42, head: [-0.5, 0.1], cat: true, left: { at: [-9.4, 13.2, -10.6], does: 'rest', to: [0.3, -0.5, -0.8], palm: [0.2, -1, 0.3] }, right: { at: [14, 5.6, -7], does: 'flat', to: [0, -0.7, -1], palm: [0, -1, 0.6] } })
    const c = lens(35, [6, 12, 80], [8, 15.6, 0])
    return shot(scene, c, [g.root], [], () => see(c))
  } },
  'brackle-10b': { size: [850, 1000], make: () => {
    const scene = table()
    build(scene, (m) => {
      m.each(12, (i) => m.box(0, -0.4, -14 + i * 2.6, 60, 0.4, 2.54, i % 2 ? '#b07a50' : '#a87048', true)).box(0, 0, -12, 60, 24, 0.6, '#e4c89a', true).box(0, 0, -11.6, 60, 1.4, 0.4, DARKWOOD, true)
      m.box(5.4, 7.0, 0, 16, 0.7, 9, WOOD, true).box(5.4, 6.2, 0, 14.6, 0.9, 7.6, DARKWOOD, true)
      for (const [x, z, y] of [[-1.2, 3.2, 0.62], [12, 3.2, 0], [-1.2, -3.2, 0], [12, -3.2, 0]]) m.box(x, y, z, 1.1, 6.4 - y, 1.1, WOOD, true)
      // folded, and folded again
      m.each(4, (i) => m.box(-1.2 + (i % 2) * 0.08, i * 0.155, 3.2, 3.0, 0.13, 2.3, i % 2 ? '#e2c890' : '#ecd6a8', true)).box(2.0, 7.7, 1.4, 0.3, 0.1, 0.3, CREAM)
      m.can(0.6, 7.7, 1.6, 0.8, 1.0, '#4f9ab4', 1.2, 20).can(4.2, 7.7, 1.2, 0.8, 1.0, '#4f9ab4', 1.2, 20)
    })
    return shot(scene, lens(30, [-3.4, 3.8, 21], [0.4, 3.8, 0]), [])
  } },
  'brackle-10c': { size: [1400, 950], make: () => {
    const { scene } = yard({ ...SPRUNG, gate: null, hung: true })
    const g = giant(scene, [16, 0, 4], { turn: Math.PI + 0.3, hip: 9, knees: [[-5, 2.6, -8], [5, 2.6, -8]], feet: [[-5, 2.6, 8], [5, 2.6, 8]], lean: 0.5, head: [0, 0.15] })
    const e = ennet(scene, [-3.6, 0, 20], { turn: Math.PI - 0.9, feel: 'curious', look: [13, 24, 10] })
    return shot(scene, lens(35, [3, 9, 78], [4.5, 14.6, 8]), [g.root, e.root], [e])
  } },
  'brackle-10e': { size: [1050, 900], make: () => {
    const { scene } = yard({ ...SPRUNG, gate: null, hung: false, tuft: null })
    const [at, t]: [V, number] = [[-4.6, 0, 20], Math.PI - 0.35]
    const from = into(at, t, [-2.35, 5.3, 21.9])
    const to = into(at, t, [-2.2, 3.4, 22.0])
    const e = ennet(scene, at, { turn: t, feel: 'neutral', talk: true, look: [6, 18, 30], right: { at: [0.5, 2.0, -1.0], does: 'flat', to: [-1, 0.3, 0], palm: [0, 0, 1] }, left: { on: v(from).lerp(v(to), 0.62).toArray() as V, along: v(from).sub(v(to)).toArray() as V, to: [0.3, 1, -0.3], palm: [0.8, 0, -0.5], grip: 'key' } })
    hookSpoon(e.root, from, 2.2, true, { from, to })
    return shot(scene, lens(27, [-3.4, 5.4, 35], [-3.4, 4.7, 18]), [e.root], [e])
  } },
  'brackle-10f': looks(SPRING, { head: [0.1, 0.35], lean: 0.1, cat: true }, [900, 900], [7, 31, -42], 32, 0, [0, 38.5, 0]),
  'brackle-10g': { size: [1950, 800], share: 1, make: () => {
    const s = slope({ ...GREENED, flowers: true })
    const g = giant(s.scene, [26, up(-58), -58], { turn: -0.35, feet: [[-4.8, 3.4, -6], [4.8, 2.2, 5]], cat: true })
    const at: V = [-13, up(70), 70]
    build(s.scene, (m) => { for (const x of [-18.4, -9.0]) m.box(x, up(70) - 2, 70, 1.1, 8, 1.1, WOOD, true).box(x, up(70) + 6, 70, 1.5, 0.4, 1.5, DARKWOOD, true); for (const x of [-22, -26, -5.4, -1.8]) m.box(x, up(70) - 2, 70, 0.8, 6.4, 0.6, '#d8c8a4', true); for (const y of [1.4, 3.2]) m.box(-24, up(70) + y, 69.7, 11, 0.5, 0.3, '#d8c8a4', true).box(-4.4, up(70) + y, 69.7, 9, 0.5, 0.3, '#d8c8a4', true) })
    const e = ennet(s.scene, at, { turn: -0.35, look: [3, 8, -60] })
    return shot(s.scene, lens(31, [-3, up(90) + 13, 118], [0, 9.5, -20]), [g.root, e.root], [e])
  } },

  'brackle-11a': { size: [1500, 900], make: () => {
    const { scene } = stage(FOG)
    ground(scene, '#93ad84'); back(scene, ['#bccac0', '#aabfac']); tufts(scene, 5, 70, '#7a9a6c', 90, -30, 26, 1.2)
    build(scene, (m) => { m.box(0, 0.02, 4, 160, 0.08, 6, '#cfc4a4', true).box(1, 0.03, 4, 7, 0.08, 120, '#cfc4a4', true).can(-3.6, 0, 0, 0.5, 11, WOOD, 0.42, 12).can(-3.6, 11, 0, 0.7, 0.5, DARKWOOD, 0.2, 12); for (const y of [9.4, 7.8]) m.box(-3.0, y, 0.3, 1.0, 0.9, 0.3, '#d8c8a4', true) })
    const g = giant(scene, [19, 0, -10], { turn: Math.PI - 0.5, sit: true, lean: 0.2, head: [0.3, 0.5], left: { at: [-12, 14.5, -15], does: 'point', to: [-0.5, 0.35, -0.8], palm: [0.2, -1, 0] } })
    const f = cast(scene)
    f.add('toad', 12, [-13.5, 0, 9], Math.PI + 2.2, { feel: 'tired' }); f.add('toad', 21, [-17.6, 0, 6.4], Math.PI + 2.0, { feel: 'worried', size: 0.95 }); f.add('toad', 3, [-9.6, 0, 11.5], Math.PI + 2.4, { feel: 'curious', kind: 'child' })
    build(scene, (m) => { m.box(-23.5, 2.2, 9, 7, 2.6, 4.4, WOOD, true).box(-24.4, 4.8, 9, 3.4, 2.4, 3, '#4f8fb0', true).box(-21.9, 4.8, 9, 1.6, 1.6, 2.6, '#d8504a', true).bar([-20, 3.6, 7.2], [-17.0, 3.0, 7.4], 0.3, DARKWOOD).bar([-20, 3.6, 10.8], [-17.0, 3.0, 10.6], 0.3, DARKWOOD).arch(-23.6, 1.7, 11.5, 1.6, 0.24, DARKWOOD, 0, 1).each(4, (i) => { const a = i * 0.785; m.bar([-23.6 + Math.cos(a) * 1.5, 1.7 + Math.sin(a) * 1.5, 11.5], [-23.6 - Math.cos(a) * 1.5, 1.7 - Math.sin(a) * 1.5, 11.5], 0.16, WOOD) }) })
    return shot(scene, lens(33, [0, 10, 76], [1.4, 12.4, 0]), [g.root, ...f.roots()], [], (_, x) => f.tick(x))
  } },
  'brackle-11b': { size: [1300, 850], make: () => { const { scene, e } = kitchen(); return shot(scene, lens(33, [-2, 6.4, 25], [-2, 5.4, -4]), [e.root], [e]) } },
  'brackle-11c': { size: [850, 850], make: () => { const { scene } = stage({ ...SPRING, sky: ['#c98f62', '#c98f62'], way: [-0.35, 0.6, 1] }); const e = ennet(scene, CLOSE, { turn: Math.PI + 0.3, feel: 'curious', wide: 0.24, half: true, look: [-2, 5, -6] }); return shot(scene, lens(25, [0, 5, 8.6], [0, 4.7, 0]), [e.root], [e]) } },
  'brackle-11d': { size: [850, 1000], make: () => { const { scene, e } = kitchen(true); return shot(scene, lens(25, [2.4, 6.4, 19], [2.6, 5.0, -4]), [e.root], [e]) } },
  'brackle-11e': { size: [1100, 1000], make: () => {
    const { scene, see } = yard({ ...SPRUNG, open: false, gate: null, fence: true })
    const wet = '#4f7fb0'
    const f = cast(scene)
    f.add('toad', 12, [-6.4, 0, 14], Math.PI - 0.1, { feel: 'tired' }); f.add('toad', 21, [-0.6, 0, 14], Math.PI + 0.1, { feel: 'worried', size: 0.95 }); f.add('toad', 3, [-3.5, 0, 17], Math.PI, { feel: 'happy', kind: 'child', talk: true })
    for (const [x, z, k] of [[-6.4, 14, 1.5], [-0.6, 14, 1.4], [-3.5, 17, 1.2]]) { const o = new T.Mesh(new T.CircleGeometry(k * 1.3, 26).rotateX(-Math.PI / 2).scale(1.4, 1, 1), flat(wet, 0.6)); o.position.set(x, 0.16, z + 0.4); scene.add(o) }
    near(scene, (m) => m.each(12, (i) => m.orb(-5.4 + (i % 6) * 0.8, 1.2 + ((i * 7) % 5) * 0.7, 17.6 + (i % 3) * 0.3, 0.13, '#bfe4f4', 1.5)))
    const c = lens(29, [-3.5, 5.6, 40], [-3.5, 4.6, 8])
    return shot(scene, c, f.roots(), [], (_, x) => { f.tick(x); see(c) })
  } },
  'brackle-11f': { size: [1950, 850], share: 1, make: () => {
    const s = slope({ ...GREENED, flowers: true, last: { gate: null, fence: false } })
    const f = cast(s.scene)
    const all: [string, number, number, number, number][] = [['toad', 4, 12, -78, 1], ['burrower', 8, 15, -58, 1], ['goblin', 3, 10, -44, 0.95], ['moth', 12, 1, -30, 1], ['mantis', 5, -2, -14, 1], ['gill', 7, 3, 2, 1], ['lizard', 9, 6, 14, 1]]
    all.forEach(([who, seed, x, z, size], i) => { const o = f.add(who, seed, [x, up(z), z], i % 2 ? 0.75 : -0.6, { size, speed: 0.6, feel: 'happy' }); if (i === 6) { o.root.position.y += 1.5; o.root.rotation.x = -0.2 } })
    // the last one carries a cupboard for somebody, and somebody is sitting in it
    const at: V = [-6, up(44), 44]
    const o = f.add('beetle', 14, at, -0.25, { size: 1.25, kind: 'foreman' })
    build(o.root, (m) => { m.box(0, 5.4, 0.5, 5.4, 0.3, 3, DARKWOOD, true).box(0, 5.7, -0.9, 5.2, 6.4, 0.3, WOOD, true).box(-2.6, 5.7, 0.5, 0.3, 6.4, 3, WOOD, true).box(2.6, 5.7, 0.5, 0.3, 6.4, 3, WOOD, true).box(0, 12.1, 0.5, 5.9, 0.4, 3.4, DARKWOOD, true).box(-3.9, 5.8, 2.1, 2.5, 6.1, 0.3, '#c89a5a', true).box(3.9, 5.8, 2.1, 2.5, 6.1, 0.3, '#c89a5a', true) })
    const inside = cast(o.root)
    inside.add('pouch', 6, [0, 6.6, 1.5], 0, { kind: 'child', size: 1.1, feel: 'happy' })
    const c = lens(31, [-3, up(70) + 14, 88], [-1, 10, -14])
    return shot(s.scene, c, [...f.roots()], [], (_, x) => { f.tick(x); inside.tick(x); s.see(c) })
  } },

  'brackle-12a': { size: [1950, 850], share: 1, make: () => {
    const s = slope({ air: { ...EVENING, power: 0.55, much: 0.8 }, land: '#c4cdee', far: ['#7a70a4', '#9088ba'], built: true, dark: true, stream: true, last: { gate: null, fence: false, lit: true } })
    const roll = dice(17)
    near(s.scene, (m) => m.each(170, () => m.orb(-70 + roll() * 140, roll() * 60, 10 + roll() * 70, 0.16 + roll() * 0.14, WHITE)))
    const c = lens(31, [-2, up(80) + 34, 112], [0, 6, -14])
    return shot(s.scene, c, [], [], () => s.see(c))
  } },
  'brackle-12b': { size: [1000, 900], make: () => {
    const { scene } = yard({ ...DUSKY, hung: false, smoke: false })
    const w: V = [17, 15, 24]
    const h = hand(scene, { pose: 'point', at: [5.6, 6.3, 18.9], to: [-1, -0.32, -0.08], palm: [-0.2, -0.9, 0.4], side: 1, from: w, size: 4.4, colors: [IRON, RUST, RUST], iron: DARK, bare: true })
    build(scene, (m) => m.bar(h.userData.wrist, w, 2.9, RUSTY).orb(...(h.userData.wrist as V), 1.55, DARK))
    return shot(scene, lens(29, [0.6, 7.6, 46], [0.6, 5.6, 14]), [h])
  } },
  'brackle-12c': { size: [1000, 900], make: () => {
    const { scene } = stage({ sky: ['#e8a860', '#e8a860'], sun: '#ffe2ac', way: [-0.4, 0.7, 0.9], power: 0.75, over: '#fff0d8', under: '#a86a5a', much: 0.8, shade: 24 })
    const e = ennet(scene, CLOSE, { turn: Math.PI + 0.12, feel: 'smug', talk: true, look: [4, 7, 10], right: { on: [1.0, 2.6, -0.95], along: [0.1, 1, -0.2], palm: [-1, 0, 0], grip: 'hold' } })
    ladle(e.root, [0.92, 1.9, -0.8], [1.3, 5.0, -1.3])
    return shot(scene, lens(29, [0.2, 5.2, 11.6], [0.2, 4.4, 0]), [e.root], [e])
  } },
  'brackle-12d': { size: [1200, 900], make: () => {
    const { scene } = yard({ ...DUSKY, hung: false, smoke: false, open: true, lit: true, gate: null, fence: false })
    const w: V = [19, 5, 17]
    const h = hand(scene, { pose: 'open', at: [8.4, 3.0, 17], to: [-1, 0.02, 0], palm: [0.02, 1, 0.16], side: 1, from: w, size: 5.2, colors: [IRON, RUST, RUST], iron: DARK, bare: true })
    build(scene, (m) => m.bar(h.userData.wrist, w, 3.2, RUSTY).orb(...(h.userData.wrist as V), 1.7, DARK))
    const s = hookSpoon(scene, [7.4, 5.5, 17.9], 3.8, true, { from: [7.4, 5.5, 17.9], to: [3.4, 4.8, 18.3] })
    const e = ennet(scene, [-3.7, 0, 13], { turn: Math.PI - 0.6, feel: 'happy', look: [5, 4, 18] })
    return shot(scene, lens(29, [1.6, 6.6, 42], [1.6, 4.4, 12]), [h, s, e.root], [e])
  } },
  'brackle-12e': looks(EVENING, { head: [0.1, 0.3], lean: 0.12, snow: true, night: true }, [900, 900], [-5, 31, -40], 31, 0, [0, 38.5, 0]),
  'brackle-12f': { size: [1500, 900], make: () => {
    const { scene } = yard({ ...DUSKY, air: { ...STARS, much: 0.7 }, bowls: true, lit: true, gate: 'up', smoke: false })
    const roll = dice(8)
    near(scene, (m) => m.each(90, () => m.orb(-16 + roll() * 36, roll() * 18, 14 + roll() * 12, 0.07 + roll() * 0.07, WHITE)))
    const l = halo(scene, [4, 5.2, 7.6], 4.6, '#ffcf6a', 0.13)
    const light = new T.PointLight('#ffe0a0', 26, 12, 1.4); light.position.set(1.4, 5.4, 21); scene.add(light)
    const c = lens(25, [0.4, 9.4, 38], [1.8, 4.2, 8])
    return shot(scene, c, [], [], () => l(c))
  } },

  'brackle-0': { size: [1440, 1800], make: () => {
    const { scene, see } = yard({ ...SPRUNG, gate: null, fence: false, tuft: '#5f9f3f' }, )
    const g = giant(scene, [2, 0, 24], { turn: Math.PI + 0.12, sit: true, lean: 0.2, head: [0, 0.5], cat: true, left: { at: [-8.4, 10.6, -13.4], does: 'open', to: [0.4, 0.05, -1], palm: [0.1, 1, 0.1] } })
    const e = ennet(scene, [9.6, 11.8, 41.4], { turn: Math.PI - 0.5, feel: 'busy', talk: true, look: [30, 18, 50], right: { on: [0.9, 3.0, -1.1], along: [0.2, 1, -0.5], palm: [-1, 0, 0], grip: 'hold' } })
    ladle(e.root, [0.75, 2.3, -0.75], [1.5, 5.4, -2.3])
    const c = lens(33, [2, 17, 96], [2.6, 28, 24])
    return shot(scene, c, [g.root, e.root], [e], () => see(c))
  } },
}
const GREENED: Slope = { air: SPRING, land: GREENS.SPRING, snow: false, far: ['#a4d0b0', '#8cc48a'], tuft: '#5f9f3f', wall: true, stream: true }
const DUSKY: Yard = { air: { ...EVENING, power: 0.55, much: 0.8 }, land: '#b8c2e6', far: ['#7a70a4', '#9088ba'], tuft: null, snow: true, dark: true, mended: true }
/** All that it has been told. */
const everything = (p: Pen) => { dozen(p, -2.3, 3.6, 0.42); fell(p, 2.7, 3.6, 0.44); bricks(p, -4.5, -1.2, 0.46); for (const x of [1.6, 3.6]) p.line([[x - 0.7, -0.9], [x + 0.7, -0.9], [x + 0.7, 0.5], [x - 0.7, 0.5], [x - 0.7, -0.9]], 0.12); hound(p, 0.2, -3.9, 0.62) }
/** She is at the stove, with her back to the open door. */
function kitchen(still = false) {
  const { scene } = stage({ ...SPRING, sky: ['#8fc8dc', '#a8d8dc', '#cfe8d8'], sun: '#ffe8c0', way: [-0.55, 0.8, 0.8], power: 0.7, over: '#fff4e0', under: '#a87a5a', much: 0.78, shade: 30 })
  build(scene, (m) => {
    m.each(12, (i) => m.box(0, -0.4, -14 + i * 2.6, 60, 0.4, 2.54, i % 2 ? '#b07a50' : '#a87048', true))
    m.box(-10, 8.6, -7.6, 9.4, 0.7, 0.5, DARKWOOD, true)
    for (const x of [-14.2, -5.8]) m.box(x, 0, -7.6, 0.7, 9, 0.5, DARKWOOD, true)
    m.box(-15.6, 0, -5.4, 0.4, 8.6, 5, RED, true).box(-10, -0.5, -40, 90, 0.4, 62, GREENS.SPRING, true).orb(-16, -6, -60, 18, '#8cc48a', 0.6).orb(2, -6, -64, 20, '#a4d0b0', 0.6)
    // the stove
    m.box(3.6, 0, -5.6, 7, 4.2, 4, '#4a4458', true).box(3.6, 4.2, -5.6, 7.6, 0.4, 4.4, INK, true).box(2.0, 1.0, -3.5, 2.6, 2, 0.2, INK, true).shine(2.0, 1.3, -3.36, 2, 1.3, 0.1, '#ff9a3a').can(5.4, 4.6, -6.4, 0.8, 12, '#4a4458', 0.8, 14).can(2.8, 4.6, -5.4, 1.5, 1.7, '#4f9ab4', 1.6, 22).can(2.8, 6.2, -5.4, 1.75, 0.18, '#3f7f9a', 1.75, 22).orb(1.1, 5.7, -5.4, 0.35, INK).orb(4.5, 5.7, -5.4, 0.35, INK)
    m.box(13, 6, -7.5, 9, 0.4, 1.8, WOOD, true); for (const [x, c] of [[10.4, '#d8504a'], [12.2, '#f0c050'], [14.2, '#6fa86a'], [16, '#8a5a8a']] as const) m.can(x, 6.4, -7.4, 0.6, 1.3, c, 0.6, 14)
  })
  const w = new T.Shape([[-30, 0], [-14, 0], [-14, 8.8], [-6, 8.8], [-6, 0], [26, 0], [26, 18], [-30, 18]].map(([x, y]) => new T.Vector2(x, y)))
  soft(scene, (c) => c.add([new T.ExtrudeGeometry(w, { depth: 0.6, bevelEnabled: false }).translate(0, 0, -8.3)], paint('#ecd2a0')))
  const at: V = [2.6, 0, -1.6]
  const e = ennet(scene, at, { turn: 0.04, talk: !still, right: { on: into(at, 0.04, [3.0, 4.6 + (still ? 0.9 : 0), -3.0]), along: [0.05, 0.85, 0.5], palm: [-1, 0, 0], grip: 'hold' } })
  if (still) ladle(scene, [3.0, 6.2, -2.4], [2.9, 7.4, -5.2]); else ladle(scene, [3.0, 6.0, -2.2], [2.8, 6.0, -5.2])
  return { scene, e }
}
/** With a bowl in both hands. */
function soupy(scene: T.Object3D, at: V, how: Look) {
  const e = ennet(scene, at, { left: { at: [-0.62, 2.55, -1.0], does: 'rest', to: [0.35, 0, -1], palm: [1, 0.4, 0] }, right: { at: [0.62, 2.55, -1.0], does: 'rest', to: [-0.35, 0, -1], palm: [-1, 0.4, 0] }, ...how })
  build(e.root, (m) => m.can(0, 2.3, -1.45, 0.34, 0.12, '#3f7f9a', 0.34, 18).can(0, 2.42, -1.45, 0.42, 0.66, '#4f9ab4', 0.72, 20).can(0, 3.0, -1.45, 0.62, 0.1, '#e8a04a', 0.62, 18).orb(-0.2, 3.1, -1.5, 0.13, '#c8502f', 0.6).orb(0.22, 3.1, -1.35, 0.11, LEAF, 0.6))
  return e
}
/** She has put on everything that is warm, and takes long steps. */
const walker = (scene: T.Object3D, at: V, turn: number) => ennet(scene, at, { out: true, turn, feel: 'happy', left: { at: [-1.5, 3.1, -0.4], does: 'open' }, right: { at: [1.5, 3.1, -0.4], does: 'open' } })
