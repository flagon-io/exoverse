/**
 * The pictures of "I Like the Walk": No. 2 once more, from the other side of the stone. The script is docs/comics/the-nine.md, and what is
 * said is in content/comics/i-like-the-walk/issue.json. The places and she herself come out of quick.ts, so that they are the very same ones.
 * He isn't ever shown whole either: a back, a cap, his hands.
 */
import * as T from 'three'
import type { Mark } from '@/scene/kit/marks'
import { paint, worm } from '@/scene/people/species/kit'
import { dice } from '@/rules/base/rough'
import { cast, hills } from './ages'
import { type Dressed, grab, hand, type Pose, soft } from './hands'
import { birch, blossoms, bowl, bundle, DARK, DIM, door, EVENING, face, her, HERS, high, HIS, HAND, HIMSELF, his_place, BIG, keepers, kitchen, plaster, meadow, MORNING, ROOM, shed, spoon, steam, table, TOP, tying } from './quick'
import { type Air, build, halo, lens, type Panel, stage, v } from './scarf'
import { shot } from './scenery'
import { somebody } from './somebody'
import type { V } from './studio'
import { GRAVEL, landing } from './landing'
import { onward } from './worlds'

const [INK, CREAM, WOOD, DARKWOOD, RED, WHITE, STONE, COAT, NAVY, DRESS] = ['#2b2438', '#fff6e0', '#b9824c', '#7a5238', '#d8402f', '#ffffff', '#c9c4b8', '#3f64a8', '#2c4a80', '#4f9a86']
/** They are old by then. */
const [OLD_HIS, OLD_HERS]: Dressed[] = [[HIS[0], COAT, NAVY, '#6a4c9c'], [HERS[0], DRESS, '#7fc0ac', '#6a4c9c']]
const FALL: Air = { sky: ['#6fa8c8', '#94bfd0', '#bcd4d0', '#e2e2c4', '#f8e2b0', '#ffd79a'], sun: '#ffe2b0', way: [-0.6, 0.7, 0.5], power: 1, over: '#fff4e0', under: '#b8a078', much: 0.75, shade: 60 }

// ---------- somebody from behind ----------
type Him = { sit?: boolean; run?: number; left?: V; right?: V; hold?: [Pose, Pose]; /** What his right hand holds: a spoon that lies this way, from the end of its handle. */ spoon?: V; stick?: boolean; cap?: 'on' | 'hand' | 'off'; old?: number; /** His leg, under a blanket, out to that spot. */ leg?: V; feet?: boolean }
/** His back: a coat, and a cap. Its front is at -z, as with her. */
function him(scene: T.Object3D, at: V, turn = 0, { sit = true, run = 0, left = [-0.9, sit ? 1.7 : 2.9, sit ? -1.5 : -0.4], right = [0.9, sit ? 1.7 : 2.9, sit ? -1.5 : -0.4], hold = ['rest', 'rest'], spoon: with_, stick = false, cap = 'on', old = 0, leg }: Him = {}) {
  const colors = old ? OLD_HIS : HIS
  const it = somebody(scene, HIMSELF(old > 0.5 ? '#e8e4e4' : old ? '#c8c0c4' : undefined), at, turn, BIG, { run, sit: sit ? 1.05 : undefined, leg: leg && { to: leg, side: -1, down: 1.5 } })
  const { g } = it
  if (cap === 'on') keepers(it.p.head)
  if (leg) plaster(it, -1)
  for (const [k, h] of [[-1, left], [1, right]] as const) {
    const by = it.hold(k, h, (from) => {
      if (k > 0 && with_) return grab(g, { pose: 'key', on: h, along: with_, palm: [-1, 0, 0.2], side: 1, from, size: HAND, colors, bare: true })
      if (k < 0 && stick) return grab(g, { pose: 'hold', on: h, along: [0.05, 1, 0.1], palm: [1, 0, 0], side: -1, from, size: HAND, colors, bare: true })
      if (k > 0 && cap === 'hand') return grab(g, { pose: 'key', on: h, along: [-0.4, -1, -0.3], palm: [-1, 0, 0.2], side: 1, from, size: HAND, colors, bare: true })
      // what lies in a lap lies there with the palm down
      return hand(g, { pose: hold[k > 0 ? 1 : 0], at: h, to: sit ? [-k * 0.4, -0.35, -1] : v(h).sub(v(from)).normalize().toArray() as V, palm: sit ? [0, -1, 0.1] : [-k, 0, 0], side: k, from, size: HAND, colors, bare: true })
    })
    const on = v(h).add(by)
    if (k > 0 && with_) { const w = v(with_).normalize(); spoon(g, on.clone().addScaledVector(w, -0.4).toArray() as V, on.clone().addScaledVector(w, 1.9).toArray() as V, [0, 0, 1], false) }
    if (k > 0 && cap === 'hand') { const c = new T.Group(); c.position.copy(on).add(new T.Vector3(-0.1, -0.75, -0.1)); c.rotation.set(-1.15, 0, 0.25); c.scale.setScalar(BIG * 0.9); g.add(c); keepers(c) }
    if (k < 0 && stick) build(g, (m) => m.bar([on.x, on.y + 0.5, on.z], [on.x - 0.2, 0, on.z - 0.5], 0.16, DARKWOOD).orb(on.x, on.y + 0.5, on.z, 0.17, DARKWOOD))
  }
  return g
}
/** Soup in a bowl that one sees from above. */
const soup = (m: Mark, x: number, y: number, z: number, k: number) => bowl(m, x, y, z, k).can(x, y + 0.49 * k, z, 0.68 * k, 0.04, '#f2a83c', 0.68 * k, 30).orb(x - 0.2 * k, y + 0.52 * k, z + 0.24 * k, 0.09 * k, '#e8702f', 0.4).orb(x + 0.1 * k, y + 0.52 * k, z - 0.3 * k, 0.09 * k, '#7fae4a', 0.4)
const pot = (m: Mark, x: number, y: number, z: number, lid = true) => { m.can(x, y, z, 0.9, 1.3, '#5a6a78', 1, 18); if (lid) m.can(x, y + 1.3, z, 1.05, 0.12, '#46545f', 1.05, 18); return m }
const ladder = (m: Mark) => m.bar([0, 0.2, 0], [7.6, 0.2, 0.6], 0.28, WOOD).bar([0, 0.2, 1.5], [7.6, 0.2, 2.1], 0.28, WOOD).each(7, (i) => m.bar([0.8 + i, 0.24, 0.07 + i * 0.08], [0.8 + i, 0.24, 1.6 + i * 0.08], 0.2, WOOD))

// ---------- what he counts ----------
/** The post of his lamp from close by, with a row for each time that she came. */
function tally(rows: number[], camera: T.PerspectiveCamera, more: (scene: T.Scene, at: (row: number, i: number) => V) => T.Object3D[] = () => []) {
  const { scene } = stage(MORNING)
  hills(scene, '#74ac60', (x, z) => -9 + 3 * Math.sin(x / 30) + Math.max(0, -z - 40) * 0.1)
  const at = (r: number, i: number): V => [-2.3 + i * 0.92, 4.6 - r * 2.3, 1.55]
  build(scene, (m) => {
    m.box(0, -20, 0, 7.4, 42, 3, '#453c5c', true).box(-3.3, -20, 1.45, 0.5, 42, 0.16, '#5b5076', true)
    rows.forEach((n, r) => m.each(n, (i) => { const [x, y, z] = at(r, i); const l = ((i * 7 + r * 3) % 5) * 0.05; m.bar([x, y - 0.72 - l, z], [x + 0.12, y + 0.72 - l, z], 0.27, '#f6dca0') }))
  })
  return shot(scene, camera, more(scene, at))
}
/** A small knife, by where it cuts. */
const knife = (scene: T.Object3D, tip: V, way: V) => { const w = v(way).normalize(); const p = (t: number) => v(tip).addScaledVector(w, t).toArray() as V; build(scene, (m) => m.bar(tip, p(1.5), 0.24, '#e4ecf2').bar(p(1.4), p(3.4), 0.36, DARKWOOD)); return p(2.1) }

// ---------- the same evening, twice ----------
/** The two of them from behind, on the stone, and all of the path that she has come. There is a glow halfway, from the windows of Nethering, or there isn't. */
function evening({ glow = false, asleep = false, near = 0 } = {}) {
  const air = glow ? EVENING : DARK
  const { scene } = stage(asleep ? { ...DARK, stars: 420 } : air)
  const up = (x: number, z: number) => 5 * Math.sin(x / 40 + 0.5) * Math.cos(z / 52) + Math.max(0, -z - 60) * 0.17 - 9 - Math.min(1, Math.max(0, -z / 14)) * 2 + Math.max(0, z + 6) * 0.42
  hills(scene, glow ? '#6a6a9a' : '#545a86', up, [[-3, 10], [-1, -2], [-14, -34], [-34, -66], [-46, -84], [-41, -112]], GRAVEL, 2.2)
  onward(scene, [-40, up(-40, -118) - 0.3, -118], [-27, up(-28, -146) + 14, -146], { at: [34, 80, -330], r: 17, sea: '#c88a4a', land: '#a8603a' }, { wide: 2.4, by: -1 })
  const rings: ReturnType<typeof halo>[] = []
  if (glow) {
    const roll = dice(12)
    build(scene, (m) => m.each(9, (i) => { const [x, z] = [-62 + (i % 5) * 7.4 + roll() * 2, -88 - Math.floor(i / 5) * 11 - roll() * 4]; const y = up(x, z); m.box(x, y, z, 4.4, 3.6, 4, '#4d4a7c', true).cut([[x - 2.9, y + 3.6], [x + 2.9, y + 3.6], [x, y + 6.2]], z, 4.6, '#3a3868').shine(x, y + 1, z + 2.1, 1.9, 1.7, 0.3, '#ffe08a') }))
    rings.push(halo(scene, [-38, up(-38, -70) + 17, -70], 23, '#ffc860', 0.2), halo(scene, [-38, up(-38, -70) + 15, -69], 13, '#ffd880', 0.2))
  }
  build(scene, (m) => { m.orb(0, 0.0, 0, 3.6, STONE, 0.42, 0.8).orb(3.2, -0.4, 1, 1, '#b4ae9f', 0.6).can(6.0, -1.6, -1.4, 0.42, 9.4, INK, 0.34, 10).box(6.0, 7.6, -1.4, 2.5, 3, 2.5, INK, true).shine(6.0, 8.0, -1.4, 2.7, 2.2, 2.7, '#ffe08a'); pot(m, -4.3, -0.4, 0.8); bowl(m, 2.9, 1.0, 1.4) })
  rings.push(halo(scene, [6, 9.1, -0.8], 5, '#ffd060', 0.26))
  const lamp = new T.PointLight('#ffcf7a', 150, 26, 1.5)
  lamp.position.set(5, 8.4, 3)
  scene.add(lamp)
  const a = him(scene, [1.35, 0.35, 0.4], 0.04, { left: [-0.8, 1.7, -1.5], right: [0.9, 1.7, -1.5] })
  const b = her(scene, [-1.35, 0.2, 0.2], -0.06, { sit: true, left: [-0.7, 3.1, -1.2], right: [0.8, 3.1, -1.2] })
  if (asleep) { b.rotation.z = -0.2; b.position.x = -1.8 }
  const camera = near ? lens(34, [0.2, 6.4, 15], [0.2, 4.6, -8]) : lens(40, [1.6, 8.6, 19], [-1.4, 5.0, -14])
  return shot(scene, camera, [a, b], [], () => { for (const r of rings) r(camera) }, { reach: 520 })
}

// ---------- the next room ----------
/** One looks through a door frame into her kitchen from a room that is dark, as somebody has drawn the curtains for him. */
function beside(set: (scene: T.Scene) => T.Object3D[], camera: T.PerspectiveCamera, more: Parameters<typeof kitchen>[0] = {}) {
  const { scene } = kitchen({ sun: 0.8, clock: 0.5, ...more })
  build(scene, (m) => {
    m.box(-29, 0, 9, 46, 20, 1, '#6a5a8c', true).box(33, 0, 9, 46, 20, 1, '#6a5a8c', true).box(2, 11.4, 9, 20, 9, 1, '#6a5a8c', true)
    for (const x of [-6, 10]) m.box(x, 0, 9.2, 1, 11.9, 1.4, DARKWOOD, true)
    m.box(2, 11.4, 9.2, 17, 1, 1.4, DARKWOOD, true).each(30, (i) => m.box(-43 + i * 3, -0.4, 26, 2.94, 0.42, 33.4, i % 2 ? '#6e5a78' : '#786384', true))
  })
  return shot(scene, camera, set(scene))
}
const chair = (scene: T.Object3D, at: V, turn = 0, back = true) => build(scene, (m) => { m.box(0, 1.9, 0, 3, 0.35, 3, WOOD, true); for (const x of [-1.2, 1.2]) for (const z of [-1.2, 1.2]) m.box(x, 0, z, 0.32, 1.9, 0.32, '#8a5a3c', true); if (back) for (const y of [3.2, 4.3]) m.box(0, y, 1.35, 3, 0.55, 0.25, WOOD, true); if (back) for (const x of [-1.3, 1.3]) m.box(x, 1.9, 1.35, 0.32, 3.2, 0.3, '#8a5a3c', true) }, at, turn)

// ---------- every autumn ----------
const DROP = ['#e8843c', '#d2552f', '#f0b83a', '#c8783c']
/** One of the nine nights. There is a portal, and next to it somebody sits, so that somebody does. Each year there are more. */
function autumn(n: number, how: Him | null, others: { x: number; as: string; seed: number; size?: number; turn?: number }[] = []) {
  const { scene, on } = meadow({ ...EVENING, power: 0.8, much: 0.85 }, undefined, ['#7a8a5a', '#8a8450', '#7f7c56'][n % 3])
  door(scene, on(-1.6, -4.6, -0.1), { w: 5.2, h: 8.6 })
  build(scene, (m) => m.can(0, 0, 0, 0.36, 8.4, DARKWOOD, 0.3, 10).box(0, 8.4, 0, 2.2, 2.6, 2.2, INK, true).shine(0, 8.75, 0, 2.4, 1.9, 2.4, '#ffe08a'), on(6.6, -4.4, -0.2))
  const glow = halo(scene, on(6.6, -3.4, 9.7), 4.6, '#ffd060', 0.26)
  const roll = dice(31 + n)
  build(scene, (m) => m.each(40, () => { const [a, z] = [(roll() - 0.5) * 60, 9 - roll() * 26]; m.orb(a, high(a, z) + 0.3, z, 0.26, DROP[Math.floor(roll() * 4)], 0.4) }))
  const t = birch(scene, on(13, -9, -0.3), 0.5 + n * 0.075)
  t.rotation.z = -0.04
  // his stool. In the last one his cap is on it
  const seat = on(3.4, 0.6)
  build(scene, (m) => { m.box(0, 1.3, 0, 2.5, 0.32, 2.2, WOOD, true); for (const x of [-1, 1]) for (const z of [-0.8, 0.8]) m.box(x, 0, z, 0.26, 1.3, 0.26, DARKWOOD, true); if (!how) m.can(0, 1.62, 0, 0.86, 0.6, NAVY, 0.8, 18).box(0, 1.62, -0.95, 1.2, 0.12, 0.8, '#20365e', true) }, seat, 0.5)
  const folk = cast(scene)
  const who: T.Object3D[] = []
  if (how) who.push(him(scene, [seat[0], seat[1] + 1.25, seat[2]], 0.5, { left: [-0.8, 1.6, -1.5], right: [0.9, 1.6, -1.5], ...how }))
  for (const o of others) folk.add(o.as, o.seed, on(o.x, 0.9), o.turn ?? (o.x < 0 ? -0.5 : 0.6), { size: o.size ?? 1, feel: 'happy' })
  const camera = lens(34, [0.4, 5.8, 21], [0.4, 4.9, -4])
  return shot(scene, camera, [...who, ...folk.roots()], folk.all.map(({ o }) => ({ tick: (s: number) => o.tick(s, 0, false) })), () => glow(camera))
}

/** Her letter, the one that she wrote to everybody. */
const letter = (m: Mark) => { m.box(0, -2.6, 0, 6.4, 6.4, 0.06, '#fffaf0', true).word('A door', 0, 3.0, 0.08, 0.66, INK, { hand: true }).word('has two sides.', 0, 2.2, 0.08, 0.66, INK, { hand: true }).word('There were 214', 0, 0.75, 0.08, 0.6, INK, { hand: true }).word('of them.', 0, 0.0, 0.08, 0.6, INK, { hand: true }).word('Watch yours.', 0, -1.6, 0.08, 0.8, RED, { hand: true }) }

export const WALK: Record<string, Panel> = {
  'walk-0': { size: [1440, 1800], share: 0.6, make: () => {
    const { scene, on } = meadow(MORNING, [[-6, 30], [-3, 8], [1, -8], [-7, -28], [8, -50], [2, -66]])
    build(scene, (m) => { m.orb(0, 0.6, 0, 3.4, STONE, 0.42, 0.72).orb(2.8, 0.2, 1, 1, '#b4ae9f', 0.6).can(4.4, 0, -2, 0.42, 9, INK, 0.34, 10).box(4.4, 9, -2, 2.4, 2.8, 2.4, INK, true).box(4.4, 9.4, -2, 2.6, 2, 2.6, '#6b7280', true).bar([-5.6, 0.2, 3.4], [-0.4, 0.2, 4.6], 0.24, DARKWOOD) }, on(0, 0))
    blossoms(scene, 21, (x, z) => Math.hypot(x, z) > 6 && Math.abs(x + 1) > 4)
    onward(scene, on(1, -71, -0.3), on(-9, -96, 14), { at: [54, 94, -330], r: 16, sea: '#ffcf6a', land: '#e8864a' }, { by: -1 })
    const a = him(scene, on(0.2, 0.3, 1.5), 0.05, { left: [-0.9, 1.7, -1.5], right: [0.9, 1.7, -1.5] })
    return shot(scene, lens(40, [0, 8.2, 20], [0, 8.6, -6]), [a])
  } },
  // 1. The stone
  'walk-1a': { size: [1300, 1000], share: 0.5, make: () => {
    const { scene } = his_place(MORNING, false, (scene, at) => { build(scene, (m) => { for (const x of [-1.5, 1.5]) m.orb(x, 1.95, 0.35, 1.15, '#a7a194', 0.16, 0.7) }, at(0, 0, 0.02)); build(scene, (m) => m.each(26, (i) => { const a = i * 2.4; const r = 3.8 + (i % 4) * 0.5; m.bar([Math.cos(a) * r, 0, Math.sin(a) * r * 0.7], [Math.cos(a) * r + 0.1, 0.8 + (i % 3) * 0.2, Math.sin(a) * r * 0.7], 0.12, '#4f8a3e') }), at(0, 0.4)) })
    return shot(scene, lens(36, [-0.6, 6.4, 16], [0.9, 4.4, -3]), [])
  } },
  'walk-1b': { size: [1100, 1000], share: 0.36, make: () => {
    const who: T.Object3D[] = []
    const { scene } = his_place(MORNING, false, (scene, at) => { who.push(him(scene, at(0.2, 0.2, 1.6), 0.12, { left: [-0.9, 1.9, -1.4], right: [2.5, 5.2, -0.7], spoon: [0.25, 1, -0.1] })); build(scene, (m) => bowl(m, 0, 0, 0), at(-2.4, 1.0, 1.4)) })
    return shot(scene, lens(33, [-0.4, 6.2, 16], [0.9, 5.6, -3]), who)
  } },
  'walk-1c': { size: [900, 1000], share: 0.27, make: () => tally([6, 6, 6], lens(34, [2.6, 2.2, 18.5], [1.7, 1.3, 0]), (scene, at) => { const [x, y, z] = at(2, 5); const on = knife(scene, [x + 0.1, y - 0.5, z + 0.1], [0.75, -0.35, 0.62]); return [grab(scene, { pose: 'key', on, along: [-0.75, 0.35, -0.62], palm: [-0.2, -0.6, -0.6], side: 1, from: [7.2, -6.0, 8], size: 1.25, colors: HIS })] }) },
  'walk-1d': { size: [1700, 800], share: 0.6, make: () => evening({ glow: true }) },
  // 2. Boring
  'walk-2a': { size: [1500, 850], share: 0.55, make: () => {
    const who: T.Object3D[] = []
    const { scene } = his_place({ ...DARK, power: 0.75, much: 0.8 }, false, (scene, at) => { build(scene, ladder, at(1.8, 4.2, 0)); who.push(him(scene, at(1.6, 1.4, 0.2), 1.5, { left: [-1.2, 1.4, -0.9], right: [1.2, 1.4, 0.5], leg: [0.2, 1.5, -5.0] })) })
    return shot(scene, lens(36, [-1.4, 5.8, 20], [-0.2, 4.6, -3]), who)
  } },
  'walk-2b': { size: [1200, 950], share: 0.4, make: () => {
    const who: T.Object3D[] = []
    const { scene } = his_place(MORNING, false, (scene, at) => {
      build(scene, (m) => { m.box(0, 1.2, 0, 4.4, 0.24, 4.4, DARKWOOD, true); for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) m.box(-1.75 + i * 0.7, 1.44, -1.75 + k * 0.7, 0.68, 0.05, 0.68, (i + k) % 2 ? '#8a6a5a' : CREAM, true); for (const [i, k, w] of [[1, 0, 1], [3, 0, 1], [2, 1, 1], [5, 1, 1], [0, 2, 1], [4, 2, 1], [2, 4, 0], [4, 5, 0]]) m.can(-1.75 + i * 0.7, 1.49, -1.75 + k * 0.7, 0.27, 0.18, w ? '#fffaf0' : INK, 0.27, 14) }, at(-3.2, 2.4, 0))
      build(scene, (m) => { m.orb(0, 0.6, 0, 1.5, STONE, 0.6); pot(m, 0, 1.4, 0); m.each(6, (i) => m.can(1.6 + (i % 2) * 0.1, 0.4 + i * 0.18, 0.7, 0.27, 0.17, INK, 0.27, 14)) }, at(-6.4, 0.2, 0))
      who.push(him(scene, at(0.9, 3.0, 0.2), 1.15, { left: [-1.1, 1.8, -1.2], right: [0.6, 2.1, -2.2], leg: [2.6, 0.7, -3.4] }))
    })
    return shot(scene, lens(33, [-1.6, 7.4, 17], [-1.8, 3.0, 0]), who)
  } },
  'walk-2c': { size: [1000, 950], share: 0.27, make: () => {
    const who: T.Object3D[] = []
    const { scene } = his_place(MORNING, false, (scene, at) => { shed(scene, at(-6.4, -3.8, 0), 0.1); who.push(him(scene, at(1.2, 1.4, -0.45), -0.75, { left: [-0.8, 1.8, -1.6] })) })
    return shot(scene, lens(36, [-1.6, 6.2, 17], [-1.8, 5.0, -3]), who)
  } },
  'walk-2d': { size: [1500, 950], share: 0.52, make: () => {
    // her, in her own door, as far up as anybody has ever drawn her
    const { scene, on } = meadow()
    door(scene, on(0, -4, 0), { w: 6.2, h: 10.6 })
    const g = new T.Group()
    g.position.set(...on(0, -3.4, 0))
    scene.add(g)
    build(g, (m) => {
      m.box(-1.9, 6.4, -0.3, 1.4, 1.5, 0.1, '#a6dcec', true)
      for (const k of [-1, 1]) m.bar([k * 0.45, 1.5, 0.6], [k * 0.45, 0.4, 0.7], 0.42, '#e8d8c0').orb(k * 0.45, 0.25, 0.95, 0.36, '#6a3f34', 0.75, 1.5)
      m.can(0, 0.75, 0.6, 1.6, 3, DRESS, 0.92).can(0, 3.7, 0.6, 0.92, 1.8, DRESS, 1.06).orb(0, 5.45, 0.6, 1.12, DRESS, 0.55, 0.85).cut([[-1.0, 3.7], [1.0, 3.7], [1.3, 1.2], [-1.3, 1.2]], 2.0, 0.2, WHITE).can(0, 3.55, 0.6, 1.0, 0.34, WHITE)
      // the hat hides the rest: she looks down at what she holds
      m.can(0, 5.62, 1.0, 2.15, 0.16, '#f2d488', 2.0, 26).can(0, 5.78, 0.9, 1.05, 0.9, '#f2d488', 0.84, 20).can(0, 5.78, 0.9, 1.09, 0.3, RED, 1.05, 20)
      for (const k of [-1, 1]) m.bar([k * 1.05, 5.3, 0.6], [k * 1.6, 3.9, 1.4], 0.5, DRESS).bar([k * 1.6, 3.9, 1.4], [k * 0.85, 3.8, 2.6], 0.36, '#d9a878')
    })
    bundle(g, [0, 2.75, 3.0], 0.85)
    const hands = ([-1, 1] as const).map((k) => hand(g, { pose: 'open', at: [k * 0.98, 3.4, 2.7], to: [-k * 0.35, 0.15, 0.85], palm: [-k, 0, -0.2], side: k, from: [k * 1.6, 3.9, 1.4], size: 0.85, colors: HERS, bare: true }))
    // they shake
    build(g, (m) => { for (const k of [-1, 1]) for (const a of [0, 0.32]) for (let i = 0; i < 4; i++) { const p = (n: number): V => [k * (1.95 + a + (n % 2) * 0.16), 4.4 - a * 0.6 - n * (0.34 - a * 0.16), 3.2]; m.bar(p(i), p(i + 1), 0.055, INK) } })
    const a = him(scene, on(5.4, 4.4, 0.2), 0.5, { left: [-1.0, 1.8, -1.6] })
    build(scene, (m) => m.orb(0, 0, 0, 2.6, STONE, 0.45, 0.8), on(5.4, 4.4, -0.3))
    return shot(scene, lens(31, [1.4, 5.6, 19], [1.7, 4.4, -3]), [a, g, ...hands])
  } },
  // 3. Half past
  'walk-3a': { size: [1600, 850], share: 0.6, make: () => beside((scene) => { chair(scene, [-10.6, 0, 14.5], -0.9); chair(scene, [-5.9, 0, 11.6], 0, false); return [him(scene, [-10.6, 1.5, 14.3], -0.95, { leg: [0.4, 1.3, -5.0], left: [-0.9, 1.7, -1.4], right: [0.9, 1.7, -1.4] }), her(scene, [-4.4, 0, 2.6], 0.1, { left: [-1.3, 4.05, -2.2], right: [1.4, 4.05, -2.6] })] }, lens(40, [-1.6, 7.6, 32], [-1.6, 5.8, 0]), { coat: true, drawn: 1 }) },
  'walk-3b': { size: [900, 850], share: 0.28, make: () => { const { scene } = stage(ROOM); build(scene, (m) => m.box(0, -12, -0.8, 60, 40, 1, '#ffd98f', true)); face(scene, [0, 0, 0], 2.6, 0.5); return shot(scene, lens(30, [0.4, 0.2, 14.5], [0, 0, 0]), []) } },
  'walk-3c': { size: [1000, 900], share: 0.33, make: () => { const { scene } = stage(DIM); build(scene, (m) => m.box(0, -4, -6, 80, 40, 1, '#6a5a8c', true).box(0, -0.4, 0, 80, 0.4, 30, '#6e5a78', true)); chair(scene, [0, 0, 0]); return shot(scene, lens(33, [-0.6, 7.6, 17], [0.7, 5.8, -3]), [him(scene, [0, 1.6, -0.3], 0.12, { left: [-0.9, 1.9, -1.4], right: [2.5, 5.2, -0.7], spoon: [0.25, 1, -0.1] })]) } },
  'walk-3d': { size: [1000, 900], share: 0.33, make: () => beside((scene) => [her(scene, [1.1, 0, -4.7], 0.12, { left: [-2.5, 7.5, -2.5], right: [1.4, 3, -0.4] })], lens(27, [-6.4, 7.4, 34], [0.4, 6.2, -4])) },
  'walk-3e': { size: [1000, 900], share: 0.33, make: () => { const { scene } = stage(DIM); build(scene, (m) => m.box(0, -4, -6, 80, 40, 1, '#6a5a8c', true)); return shot(scene, lens(26, [0.4, 5.4, 15], [0.2, 5.0, 0]), [him(scene, [0, 0.6, 0], 0.5, { left: [-0.9, 1.7, -1.5] })]) } },
  'walk-3f': { size: [1300, 800], share: 0.42, make: () => {
    const { scene } = stage(DIM)
    build(scene, (m) => m.box(0, -1, 0, 60, 1, 60, '#7d6a94', true).box(0, 0, 0, 7.6, 0.5, 4.6, WOOD, true).box(0.2, 0.5, 0.1, 6, 0.12, 3.4, '#e8dcf0', true).box(0.2, 0.62, -1.3, 6, 0.03, 0.3, RED, true))
    const s = spoon(scene, [1.9, 1.0, 0.5], [-2.0, 0.78, -0.1], [0, 1, 0], false)
    return shot(scene, lens(31, [0.4, 7.4, 9.6], [0.3, 0.7, 0]), [s, grab(scene, { pose: 'pinch', on: [1.35, 1.05, 0.42], along: [-1, -0.05, -0.15], to: [-0.95, -0.12, -0.25], palm: [-0.15, -0.95, 0.3], side: 1, from: [6.8, 2.4, 3.4], size: 1.3, colors: HIS })])
  } },
  // 4. Five
  'walk-4a': { size: [1400, 900], share: 0.45, make: () => {
    const who: T.Object3D[] = []
    const { scene } = his_place(MORNING, false, (scene, at) => { who.push(him(scene, at(1.2, 0.4, 1.6), 0.5, { left: [-0.9, 1.7, -1.5], right: [0.9, 1.7, -1.5] })); shed(scene, at(-9.2, -4, 0), 0.1) })
    return shot(scene, lens(38, [-2, 5.8, 20], [-1.8, 5.2, -4]), who)
  } },
  'walk-4b': { size: [1100, 900], share: 0.32, make: () => {
    const { scene, on } = meadow(MORNING, [[-4, 26], [-2, 6], [3, -12], [-7, -34], [9, -62], [0, -92]])
    onward(scene, on(-2, -97, -0.3), on(-12, -122, 14), { at: [44, 96, -330], r: 20, sea: '#ffcf6a', land: '#e8864a' })
    birch(scene, on(-13, -62, -0.3), 1)
    return shot(scene, lens(26, [0, 9.4, 20], [0.6, 6.2, -44]), [her(scene, on(8.0, -59), Math.PI + 0.5, { run: 0.35, stick: [-1.8, 0.1, -0.9], left: [-1.4, 3, -0.4] })])
  } },
  'walk-4c': { size: [900, 900], share: 0.25, make: () => {
    const { scene } = stage(MORNING)
    build(scene, (m) => m.box(0, -1, 0, 80, 1, 80, '#fff0cc', true).box(0, -1, -44, 160, 1.4, 70, '#74ac60', true))
    // she has only just sat down, and there are six days on them
    build(scene, (m) => { for (const k of [-1, 1]) { const [x, z] = [k * 1.15, k * 0.35]; m.orb(x, 0.35, z - 0.3, 0.86, '#5a3a24', 0.3, 1.75).orb(x, 0.75, z - 0.85, 0.72, '#8a4a32', 0.75, 1.25).orb(x, 0.85, z + 0.45, 0.68, '#8a4a32', 0.95, 1.1).can(x, 1.0, z + 0.4, 0.66, 0.95, '#8a4a32', 0.7, 18).orb(x, 0.5, z - 0.75, 0.8, '#6b4a30', 0.5, 1.35).orb(x + k * 0.3, 1.25, z + 0.75, 0.42, '#6b4a30', 0.7).orb(x - k * 0.4, 1.6, z + 0.2, 0.24, '#6b4a30').orb(x + k * 0.2, 2.3, z + 0.95, 0.2, '#6b4a30') } m.can(0, 4.6, 1.3, 2.9, 5, DRESS, 2.2, 30); for (const [x, z, r] of [[-3.2, -1.2, 0.4], [2.9, -1.9, 0.5], [0.2, -2.8, 0.35], [3.6, 0.8, 0.3]] as const) m.orb(x, 0.02, z, r, '#6b4a30', 0.25) })
    build(scene, (m) => m.bar([-3.6, 0, 0.6], [-4.4, 9, 1.4], 0.24, DARKWOOD))
    // her legs come out of the shoes as legs do: a calf, and narrower above the ankle
    soft(scene, (c) => { for (const k of [-1, 1]) { const [x, z] = [k * 1.15, k * 0.35]; c.add(worm([[x, 1.4, z + 0.45], [x, 2.3, z + 0.5], [x + k * 0.1, 3.8, z + 0.85], [x + k * 0.08, 5.4, z + 1.0], [x + k * 0.1, 7, z + 1.2]], [0.5, 0.46, 0.74, 0.7, 0.72], { sides: 16, steps: 24 }), paint('#d9a878')) } })
    return shot(scene, lens(31, [-3.2, 4.2, -12], [0, 1.9, 0]), [])
  } },
  // the portal is on, five steps from his stone, and she goes past it
  'walk-4d': { size: [1900, 760], share: 0.6, make: () => {
    const who: T.Object3D[] = []
    const { scene } = his_place(MORNING, false, (scene, at) => { shed(scene, at(-3.4, -5, 0), 0.05); who.push(him(scene, at(1.2, 0.4, 1.6), 0.7, { left: [-0.9, 1.7, -1.5], right: [0.9, 1.7, -1.5] }), her(scene, at(-11, 1.2), -Math.PI / 2, { run: 0.5, stick: [-1.8, 0.1, -0.9], left: [-1.4, 3, -0.4] })) })
    return shot(scene, lens(33, [-4.4, 6.0, 24], [-4.4, 5.2, -4]), who)
  } },
  'walk-4e': { size: [1100, 950], share: 0.36, make: () => {
    const { scene } = his_place(MORNING, false, () => {})
    return shot(scene, lens(30, [0, 8.4, 12], [0, 6.0, 0]), [hand(scene, { pose: 'open', at: [-1.7, 4.8, 1.2], to: [0.12, 1, -0.2], palm: [0.25, 0.1, 1], side: -1, from: [-3.6, 0.4, 5], size: 1.5, colors: HIS }), hand(scene, { pose: 'point', at: [2.6, 6.2, 2.5], to: [-1, 0.34, -0.2], palm: [-0.2, -0.6, -0.8], side: 1, from: [6.4, 2.6, 5.4], size: 1.4, colors: HIS })])
  } },
  // 5. The same evening
  'walk-5a': { size: [1900, 720], share: 0.57, make: () => {
    const { scene } = his_place(MORNING, false, (scene, at) => { shed(scene, at(9.4, -7, 0), -0.1) })
    build(scene, (m) => m.orb(0, 0.4, 0, 4.6, STONE, 0.42, 0.72))
    const a = him(scene, [0.6, 1.6, 0.2], -0.35, { left: [-1.75, 1.0, 0.9], right: [0.9, 1.7, -1.5], leg: [5.0, 0.8, -1.2] })
    a.children.slice(-2, -1).forEach((o) => { o.visible = false })
    const h = hand(scene, { pose: 'rest', at: [-1.36, 2.62, 0.45], to: [-0.75, -0.3, 0.55], palm: [-0.2, -1, -0.1], side: -1, from: [-0.95, 3.7, 0.35], size: 0.8, colors: HIS, bare: true })
    return shot(scene, lens(29, [-2.2, 5.6, 18], [-0.2, 4.0, 0]), [a, h])
  } },
  'walk-5b': { size: [1100, 900], share: 0.33, make: () => {
    const { scene } = stage({ ...MORNING, sky: ['#8fbf6a', '#8fbf6a'] })
    build(scene, (m) => m.orb(0, -4, 0, 9, STONE, 0.5, 0.8).orb(5.6, 0.2, -1.2, 4.2, '#4a4560', 0.42, 1.5).orb(3.0, 0.2, 1.8, 1.7, '#4a4560', 0.5, 1.1))
    return shot(scene, lens(30, [-0.6, 7.4, 10], [0, 0.6, 0]), [hand(scene, { pose: 'rest', at: [0.9, 1.3, -0.4], to: [-0.6, -0.1, 0.8], palm: [0, -1, -0.12], side: -1, from: [3.0, 3.2, -4.6], size: 1.5, colors: HIS })])
  } },
  'walk-5c': { size: [1100, 900], share: 0.33, make: () => {
    const { scene } = stage({ ...MORNING, sky: ['#8fbf6a', '#8fbf6a'] })
    build(scene, (m) => m.box(0, -1, 0, 60, 1, 60, '#8fbf6a', true).box(0, -0.6, -4, 11, 1, 14, DRESS, true).box(0, -0.5, -4, 7, 1, 13, WHITE, true))
    // the hem of it, wrung like a wet cloth, and the folds that run to it
    const cloth = soft(scene, (c) => { for (let i = 0; i < 3; i++) c.add(worm(Array.from({ length: 15 }, (_, j): V => { const t = j / 14; const a = t * 8 + i * 2.094; const r = 0.2 + 0.16 * Math.cos((t - 0.5) * 4.4); return [(t - 0.5) * 4.6, 2.0 + Math.sin(a) * r, 1.25 + Math.cos(a) * r] }), Array.from({ length: 15 }, () => 0.25), { sides: 10, steps: 60 }), paint(['#ffffff', '#f0e8f6', '#e2d6ec'][i])) })
    build(scene, (m) => { m.cut([[-3.5, 0], [3.5, 0], [1.5, 1], [-1.5, 1]], 0, 0.02, WHITE); for (const x of [-2.6, -1.5, -0.5, 0.6, 1.6, 2.7]) m.bar([x, 0.02, -5], [x * 0.5, 1.5, 0.9], 0.07, '#cfc0de') })
    return shot(scene, lens(30, [0, 9, 10], [0, 1.4, 0.4]), [cloth, ...([-1, 1] as const).map((k) => grab(scene, { pose: 'hold', on: [k * 1.75, 2.0, 1.25], along: [-k, 0, 0], palm: [0, -1, -0.2], side: k, from: [k * 4.2, 3.4, -4.2], size: 1.35, colors: HERS }))])
  } },
  'walk-5d': { size: [1200, 1000], share: 0.32, make: () => {
    let puff: ((c: T.Camera) => void) | null = null
    const who: T.Object3D[] = []
    const camera = lens(40, [-1.4, 5.8, 17], [0.9, 5.2, -4])
    const { scene } = his_place(MORNING, false, (scene, at) => { who.push(him(scene, at(1.5, 0.2, 1.7), -0.1, { left: [-1.2, 1.1, 1.3], leg: [4.6, 0.6, -2.6] }), her(scene, at(-1.5, 0.3, -0.35), 0.12, { sit: true, left: [-0.7, 3.1, -1.2], right: [0.8, 3.1, -1.2] })); build(scene, (m) => bowl(m, -0.6, 0, 0), at(3.6, 1.2, 1.5)); build(scene, (m) => { pot(m, 0, 0, 0) }, at(-4.3, 1.6, 0)); puff = steam(scene, at(-4.3, 1.6, 1.6), 0.95); shed(scene, at(-9.5, -5, 0)) })
    return shot(scene, camera, who, [], () => puff?.(camera))
  } },
  // 6. The same stone, later
  'walk-6': { size: [1920, 1080], share: 1, make: () => evening({ asleep: true }) },
  // 7. Cheese
  'walk-7a': { size: [1600, 850], share: 0.6, make: () => { const { scene } = kitchen({ sun: 1.4, clock: 0.9 }); build(scene, (m) => { bowl(m, -6.4, TOP, -0.2, 1.3); bowl(m, -2.8, TOP, -0.2, 1.3) }); for (const x of [-6.6, -2.7]) chair(scene, [x, 0, 3.2], 0, false); return shot(scene, lens(42, [1.0, 7.4, 16], [1.0, 5.2, -8]), [her(scene, [-6.6, 0.4, 3.0], 0.02, { hair: '#d8d2d6', sit: true, left: [-0.8, 3.6, -2.4], right: [0.9, 3.6, -2.4] }), him(scene, [-2.7, 1.5, 3.0], -0.02, { old: 0.4, left: [-0.8, 2.3, -2.2], right: [0.9, 2.3, -2.2] })]) } },
  'walk-7b': { size: [1200, 850], share: 0.38, make: () => table([-4.6, 11.6, 7.4], [-4.6, 4.6, -0.6], 29, (scene) => {
    const loaf = build(scene, (m) => m.box(-0.2, 0, 0, 5.2, 0.24, 2.6, WOOD, true).orb(-0.7, 0.85, 0, 1.5, '#d2904a', 0.62, 0.72).orb(-0.7, 1.2, 0, 1.15, '#e8b06a', 0.55, 0.62).box(1.45, 0.24, 0.1, 0.3, 1.3, 1.6, '#fbe8c0', true), [-4.6, TOP, -0.6])
    const blade = build(scene, (m) => m.box(0, 0, 0, 0.12, 0.62, 3.4, '#e4ecf2', true).box(0, 0.05, 2.5, 0.32, 0.5, 1.8, DARKWOOD, true), [-4.35, 4.75, -0.9])
    return [loaf, blade, grab(scene, { pose: 'knife', on: [-4.35, 5.05, 1.75], along: [0, 0, -1], to: [-0.26, -0.71, -0.65], palm: [-0.94, 0.34, 0], side: 1, from: [-0.6, 7.0, 6.2], size: 1.15, colors: OLD_HERS }), hand(scene, { pose: 'rest', at: [-6.95, 6.15, 0.75], to: [0.72, 0.1, -0.68], palm: [0.1, -1, -0.1], side: -1, from: [-8.8, 6.4, 5.8], size: 1.15, colors: OLD_HERS })]
  }) },
  'walk-7c': { size: [1000, 850], share: 0.3, make: () => { const { scene } = kitchen({ sun: null, clock: 0.9 }); return shot(scene, lens(27, [2.4, 6.8, 13], [2.2, 5.6, -6]), [her(scene, [-0.2, 0, 0.6], 0.25, { hair: '#d8d2d6', left: [-1.0, 3.9, -1.2], right: [1.1, 3.9, -1.2] })]) } },
  'walk-7d': { size: [1100, 850], share: 0.32, make: () => table([-3.5, 11.8, 7.8], [-3.3, 4.8, -0.3], 28, (scene) => [build(scene, (m) => soup(m, 0, 0, 0, 2.4), [-5.0, TOP, -0.4]), spoon(scene, [-1.9, 7.0, 0.7], [-4.7, 5.0, -0.2], [0.5, 1, 0.1], false, 1.3), grab(scene, { pose: 'spoon', on: [-2.75, 6.36, 0.42], along: [-2.8, -2.0, -0.9], palm: [-0.35, -0.6, 0.6], side: 1, from: [2.4, 5.2, 4.2], size: 1.1, colors: OLD_HIS })]) },
  'walk-7e': { size: [1500, 850], share: 0.5, make: () => table([-4.6, 13.4, 7.8], [-4.6, 4.2, -0.4], 32, (scene) => {
    build(scene, (m) => { soup(m, -8.0, TOP, -1.2, 1.9); soup(m, -1.2, TOP, -1.2, 1.9) })
    return [spoon(scene, [-6.2, 4.6, 0.5], [-3.2, 4.55, 0.35], [0, 1, 0], false), grab(scene, { pose: 'key', on: [-3.5, 4.55, 0.36], along: [-1, 0, 0], palm: [0, -0.7, -0.7], side: 1, from: [0.4, 5.0, 5.4], size: 1.1, colors: OLD_HIS }), hand(scene, { pose: 'open', at: [-8.1, 4.35, 2.3], to: [0.75, 0.05, -0.66], palm: [0.05, 1, 0.1], side: -1, from: [-9.6, 4.6, 6.4], size: 1.15, colors: OLD_HERS })]
  }) },
  // 8. An apron
  'walk-8a': { size: [1000, 1050], share: 0.3, make: () => { const { scene } = kitchen({ sun: null }); build(scene, (m) => { m.bar([9.3, 6.6, -7.0], [10, 7.95, -7.0], 0.2, WHITE).bar([10.7, 6.6, -7.0], [10, 7.95, -7.0], 0.2, WHITE).cut([[9.1, 6.7], [10.9, 6.7], [11.9, 2.4], [8.1, 2.4]], -7.0, 0.35, WHITE).cut([[8.9, 5.3], [11.1, 5.3], [11.2, 4.9], [8.8, 4.9]], -6.78, 0.16, '#e6deee').box(10.0, 3.2, -6.72, 1.7, 1.3, 0.12, '#e6deee', true).box(10.0, 4.1, -6.8, 1.1, 0.85, 0.1, '#fffaf0', true).bar([8.9, 5.1, -6.9], [8.0, 3.0, -6.7], 0.24, WHITE).bar([11.1, 5.1, -6.9], [12.0, 3.4, -6.7], 0.24, WHITE) }); return shot(scene, lens(33, [8.6, 6.2, 9], [8.9, 5.2, -8]), []) } },
  'walk-8b': { size: [1050, 1050], share: 0.32, make: () => {
    const { scene } = meadow()
    const l = build(scene, (m) => letter(m), [0, 5.2, 0])
    l.rotation.x = -0.25
    return shot(scene, lens(37, [0, 7.0, 12.4], [0, 4.7, 0]), [l, ...([-1, 1] as const).map((k) => grab(scene, { pose: 'card', on: [k * 2.95, 3.75, 0.28], along: [-k * 0.75, 0.66, 0], to: [-k * 0.75, 0.66, -0.12], palm: [0, 0.25, 0.97], side: k, from: [k * 6.4, -0.6, 4.2], size: 1.15, colors: OLD_HIS }))])
  } },
  'walk-8c': { size: [1100, 850], share: 0.33, make: () => table([-4.6, 11.6, 7.4], [-4.6, 4.2, -0.4], 28, (scene) => [build(scene, (m) => { m.box(0, 0, 0, 3.6, 0.1, 2.3, '#fffaf0', true).box(0, 0.1, -0.02, 3.5, 0.08, 2.2, '#f4ecdc', true).box(0, 0.18, 0, 3.6, 0.06, 2.3, '#fffaf0', true).box(0, 0.24, 0, 3.6, 0.02, 0.08, '#d8ccc0', true) }, [-4.9, TOP, -0.4]), hand(scene, { pose: 'flat', at: [-2.4, 4.5, 1.6], to: [-0.8, -0.1, -0.62], palm: [0, -1, 0.08], side: 1, from: [0.6, 5.2, 6], size: 1.25, colors: OLD_HIS })]) },
  'walk-8d': { size: [1000, 850], share: 0.28, make: () => { const { scene } = kitchen({ sun: null }); build(scene, (m) => { for (const x of [-0.75, 0.75]) m.orb(x, 0.2, -0.2, 0.68, '#4a2a22', 0.3, 2.0).orb(x, 0.5, -0.75, 0.66, '#8a4a32', 0.72, 1.25).orb(x, 0.6, 0.5, 0.6, '#8a4a32', 0.95, 1.1).can(x, 0.7, 0.45, 0.56, 0.75, '#8a4a32', 0.6, 20).can(x, 1.42, 0.45, 0.46, 0.05, '#3a221c', 0.46, 20).each(3, (i) => m.bar([x - 0.26, 0.98 + i * 0.13, -0.5 + i * 0.2], [x + 0.26, 0.98 + i * 0.13, -0.5 + i * 0.2], 0.1, CREAM))  }, [11.4, 0, -2.6], 2.6); build(scene, (m) => m.bar([14.6, 0.2, -1.6], [15.0, 9, -7.2], 0.24, DARKWOOD)); return shot(scene, lens(28, [11.0, 6.4, 9], [12.2, 1.6, -2.6]), []) } },
  'walk-8e': { size: [1900, 750], share: 0.5, make: () => {
    const { scene, on } = meadow(FALL, [[0, 30], [0, 6], [6, -20], [-4, -42], [2, -60]], '#a8a850')
    landing(scene, on(2, -65, -0.4), { to: [-90, 220, -600], swing: 30, steep: 0.7, wide: 3, k: 1.5, on: false, strip: 'pale', left: [[0, 0.15], [0.19, 0.42]] })
    build(scene, (m) => { for (const k of [-1, 1]) m.box(k * 8.2, 0, 4, 10, 14, 1, '#ffd98f', true).box(k * 3, 0, 4.2, 0.8, 10, 1.2, DARKWOOD, true); m.box(0, 9.6, 4.2, 6.8, 0.9, 1.2, DARKWOOD, true).box(0, 10.4, 4, 26, 8, 1, '#ffd98f', true).box(0, -0.2, 4.6, 7, 0.6, 3, STONE, true) })
    return shot(scene, lens(38, [0.4, 6.6, 19], [0, 5.0, -4]), [him(scene, [-0.2, 0.4, 4.2], -0.12, { sit: false, stick: true, old: 1, run: 0.25, left: [-1.5, 3.3, -0.7] })])
  } },
  // 9. Every autumn, next to a portal
  'walk-9a': { size: [1200, 720], share: 0.33, make: () => autumn(0, { old: 0.6 }, []) },
  'walk-9b': { size: [1200, 720], share: 0.33, make: () => autumn(1, { old: 0.6, right: [1.6, 4.4, -1.6] }, []) },
  'walk-9c': { size: [1200, 720], share: 0.33, make: () => autumn(2, { cap: 'hand', old: 0.7, right: [1.3, 2.9, -1.2] }, [{ x: -6.4, as: 'toad', seed: 3, size: 0.8, turn: -1.2 }]) },
  'walk-9d': { size: [1200, 720], share: 0.33, make: () => autumn(3, { old: 0.7 }, [{ x: -4.8, as: 'toad', seed: 3, size: 0.85, turn: -1.1 }]) },
  'walk-9e': { size: [1200, 720], share: 0.33, make: () => autumn(4, { old: 0.8 }, [{ x: -5.0, as: 'toad', seed: 3, size: 0.88 }, { x: -8.6, as: 'wader', seed: 5, size: 1 }]) },
  'walk-9f': { size: [1200, 720], share: 0.33, make: () => autumn(5, { old: 0.9 }, [{ x: -5.0, as: 'toad', seed: 3, size: 0.9 }, { x: -8.6, as: 'wader', seed: 5, size: 1 }, { x: 8.2, as: 'burrower', seed: 2, size: 0.9 }]) },
  'walk-9g': { size: [1200, 720], share: 0.33, make: () => autumn(6, { old: 1 }, [{ x: -5.0, as: 'toad', seed: 3, size: 0.95 }, { x: -8.8, as: 'wader', seed: 5, size: 1 }, { x: 7.6, as: 'burrower', seed: 2, size: 0.9 }, { x: 10.6, as: 'beetle', seed: 4, size: 1 }]) },
  'walk-9h': { size: [1200, 720], share: 0.33, make: () => autumn(7, { old: 1 }, [{ x: 0.6, as: 'toad', seed: 3, size: 1, turn: -1.3 }, { x: -6.2, as: 'wader', seed: 5, size: 1 }, { x: 7.6, as: 'burrower', seed: 2, size: 0.95 }, { x: 10.6, as: 'beetle', seed: 4, size: 1 }, { x: -9.4, as: 'elf', seed: 6, size: 1 }]) },
  'walk-9i': { size: [1200, 720], share: 0.33, make: () => autumn(8, null, [{ x: 0.4, as: 'toad', seed: 3, size: 1.05, turn: -1.0 }, { x: -6.2, as: 'wader', seed: 5, size: 1 }, { x: 7.6, as: 'burrower', seed: 2, size: 1 }, { x: 10.6, as: 'beetle', seed: 4, size: 1 }, { x: -9.4, as: 'elf', seed: 6, size: 1 }]) },
  // 10. In every one of them, just inside
  'walk-10a': { size: [1500, 1250], share: 0.62, make: () => {
    const { scene } = stage({ ...DARK, sky: ['#120f24', '#17132e'], stars: 0, power: 0.3, much: 0.5 })
    build(scene, (m) => m.box(0, -1, 0, 120, 1, 60, '#241d40', true).box(0, 0, -7, 120, 60, 1, '#1b1633', true).each(9, (i) => m.box(-32 + i * 8, 0, -6.4, 0.2, 40, 0.1, '#251f42', true)))
    door(scene, [0, 0, -4], { w: 11.5, h: 17 })
    const a = him(scene, [0, 0.1, -2.6], 0.02, { sit: false, left: [-0.95, 2.9, -0.4], right: [1.9, 4.2, -0.6], hold: ['rest', 'rest'] })
    build(scene, (m) => m.arch(1.95, 4.0, -3.3, 0.42, 0.09, INK, 0, 1).can(1.95, 3.7, -3.3, 0.55, 0.3, INK, 0.3, 12).can(1.95, 2.5, -3.3, 0.5, 1.2, '#ffe08a', 0.5, 12).can(1.95, 2.3, -3.3, 0.62, 0.24, INK, 0.62, 12))
    const glow = halo(scene, [1.95, 3.1, -2.2], 3.4, '#ffd060', 0.32)
    // his shadow, and the light on the floor
    const lies = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: '#2f62c8', transparent: true, opacity: 0.55 }))
    lies.geometry.setAttribute('position', new T.Float32BufferAttribute([-5.7, 0.03, -3.2, 5.7, 0.03, -3.2, -9.5, 0.03, 14, 9.5, 0.03, 14], 3)); lies.geometry.setIndex([0, 2, 1, 1, 2, 3]); scene.add(lies)
    const camera = lens(36, [0, 8.6, 32], [0, 8.4, -4])
    return shot(scene, camera, [a], [], () => glow(camera))
  } },
  'walk-10b': { size: [1000, 1250], share: 0.35, make: () => {
    const { scene } = stage({ ...ROOM, way: [-0.5, 0.85, 0.5] })
    build(scene, (m) => {
      m.box(0, -1, 0, 60, 1, 20, '#b8794a', true).each(6, (i) => m.box(0, 0, -9 + i * 3.4, 60, 0.02, 0.08, '#8a5636', true)).box(0, 0, -7, 60, 22, 1, '#f2c88a', true).box(0, 6.2, -6.4, 60, 0.4, 0.4, WOOD, true)
      for (const x of [-1.4, 1.6, 4.4]) m.bar([x, 6.4, -6.1], [x, 6.1, -5.5], 0.18, INK)
      // the ladle
      m.bar([1.6, 5.9, -5.6], [1.6, 2.0, -5.6], 0.3, '#c3ccd4').orb(1.6, 1.2, -5.3, 1.05, '#a4aeb8', 0.8).orb(1.6, 1.5, -4.9, 0.8, '#e8eef2', 0.6).arch(1.6, 6.0, -5.6, 0.3, 0.1, '#c3ccd4', 0, 1)
      m.bar([-1.4, 5.9, -5.6], [-1.4, 3.0, -5.6], 0.24, WOOD).orb(-1.4, 2.6, -5.6, 0.6, WOOD, 1.2, 0.4)
      m.can(-4.0, 0, -3.4, 0.9, 1.9, '#d8604a', 0.95, 20).arch(-5.0, 1.0, -3.4, 0.5, 0.14, '#d8604a', 0.25, 0.75).can(-4.0, 1.85, -3.4, 0.8, 0.08, '#4a2f28', 0.8, 20)
    })
    const sheet = build(scene, (m) => m.box(0, 0, 0, 10.4, 0.05, 6.6, '#fffaf0', true).box(0, 0.05, 0, 9.4, 0.02, 5.6, INK, true).box(0, 0.07, 0, 9.1, 0.02, 5.3, '#ffd98f', true))
    sheet.position.set(-0.9, 0, 0.9)
    // the first picture of No. 3, flat on the paper
    const flat = new T.Group()
    const drawn = new T.Scene()
    tying(drawn, [0, 0, 0], 1, 1.15, 0.75)
    drawn.children.slice().forEach((o) => flat.add(o))
    flat.scale.set(0.92, 0.92, 0.1)
    flat.rotation.x = -Math.PI / 2
    flat.position.set(0, 0.12, 1.3)
    sheet.add(flat)
    sheet.rotation.y = 0.06
    const tip: V = [2.9, 0.12, 0.5]
    build(scene, (m) => m.bar([2.98, 0.24, 0.55], [4.9, 3.3, 2.1], 0.26, '#f0b83a').orb(...tip, 0.12, INK))
    return shot(scene, lens(50, [2.3, 12.4, 9.8], [2.1, 1.5, -1.5]), [sheet, grab(scene, { pose: 'pinch', on: [3.7, 1.35, 1.13], along: [0.5, 0.78, 0.4], to: [-0.72, -0.4, -0.55], palm: [-0.45, -0.85, 0.3], side: 1, from: [8.4, 3.0, 6.2], size: 1.25, rolled: 0.16, colors: ['#d09f78', '#e8b23a', '#c08c22', '#a5764f'] })])
  } },
}

