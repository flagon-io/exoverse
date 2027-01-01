/**
 * The second half of "Half a Scarf": the page with the ledger, and everything from a quarter to twelve on. The first half is in scarf.ts, the script
 * is docs/comics/the-nine.md, and what is said over the pictures is in content/comics/half-a-scarf/issue.json.
 */
import * as T from 'three'
import { stranger } from '@/scene/people/aliens'
import { cast, floor, hills, lit } from './ages'
import { fairway, inLedger, ledger, type Line } from './fairway'
import { giant } from './directions'
import { body } from './lamps'
import { type Dressed, grab, hand, soft } from './hands'
import { worm } from '@/engine/paint/clay'
import { paint } from '@/scene/people/species/kit'
import { glass, spoon } from './quick'
import { flame } from './scenery'
import { GRAVEL, landing } from './landing'
import { type Actor, actor, type Air, both, build, collar, DECK, DUSK, father, flat, GREEN, halo, hang, lens, nim, NIGHT, type Panel, path, portal, settle, snug, stage, v, way, Wool } from './scarf'
import type { Mark } from '@/scene/kit/marks'
import type { Feeling } from '@/rules/people/faces'
import type { Printed } from './print'
import { keystone } from './ring'
import type { V } from './studio'

const [RED, INK, WOOD, DARKWOOD, WARM, GOLD] = ['#d8402f', '#2b2438', '#9a6650', '#5a3a42', '#ffd98a', '#ffc93c']
const [HIS, HERS]: Dressed[] = [['#c9a888', '#2f4a78', '#24395e'], ['#e2c29a', '#e2c29a', '#d8b48a']]
const PIT: Air = { ...DUSK, sky: ['#1c1746', '#271e58', '#38276a', '#55317a', '#7d3f80', '#a8527a', '#cf6e68', '#e88a58'], power: 0.55, much: 0.55 }
/** A room in the evening, with one lamp in it. */
const INDOORS: Air = { sky: ['#4a3358', '#4a3358'], sun: '#ffd59a', way: [-0.5, 1, 0.65], over: '#d8b8e0', under: '#5a3a4a', much: 0.55, power: 0.75, shade: 30 }
/** The same room, and the sun is up outside. */
const SHUT: Air = { ...INDOORS, sky: ['#5a3d62', '#5a3d62'], much: 0.62, power: 0.6 }

const shot = (scene: T.Scene, camera: T.PerspectiveCamera, who: T.Object3D[], tick: (t: number, s: number) => void = () => {}, reach = 200): Printed => {
  settle((s) => tick(0, s))
  return { scene, camera, reach, who, tick }
}
const turned = (o: Actor, x: number, y: number) => { o.root.rotation.set(x, y, 0, 'YXZ'); return o }
/** The pole of a lamplighter, through a hand. */
const POLE = (scene: T.Object3D, long = 10) => build(scene, (m) => m.bar([0, -long * 0.55, 0], [0, long * 0.45, 0], 0.2, DARKWOOD).orb(0, long * 0.45, 0, 0.36, '#8a8296').bar([0, long * 0.42, 0], [0, long * 0.42, -0.7], 0.12, '#8a8296'))
const carry = (pole: T.Object3D, at: T.Vector3, tilt: V) => { pole.position.copy(at); pole.quaternion.setFromUnitVectors(v([0, 1, 0]), v(tilt).normalize()) }
const TILES = (m: Mark, a: string, b: string, wide = 60, deep = 40) => m.each(Math.ceil(wide / 3), (i) => m.box(-wide / 2 + i * 3, -0.4, 0, 2.94, 0.4, deep, i % 2 ? a : b, true))

// ---------- the wall with the page ----------
/** The town hall of Lampwharf. Where one stands is z 0, and the wall is behind that. */
function hall() {
  const { scene } = stage({ ...DUSK, way: [-0.5, 0.8, 0.9], power: 0.95, much: 0.72, disc: undefined, shade: 40 })
  build(scene, (m) => {
    TILES(m, '#7d6390', '#8a6d9a', 90, 60)
    m.box(0, 0, -6, 90, 26, 2, '#7d5f9c', true).box(0, 0, -4.8, 90, 1.6, 0.6, '#4f3b6e', true)
    for (const x of [-19, 19, -31, 31]) m.box(x, 6, -4.9, 6, 9, 0.5, INK, true).shine(x, 6.4, -4.6, 5, 8.2, 0.3, WARM)
    for (const x of [-12.5, 12.5]) m.box(x, 0, -4.4, 2.2, 26, 1.6, '#94739f', true)
  })
  return scene
}
const LINES: Line[] = [['Hum', 'Linger', '3', '96'], ['Vesper', 'Tuffet', '12', '1,118'], ['Loam', 'Karst', '5', '402']]
/** The page, on the wall, behind glass. */
function page(scene: T.Object3D, at: V, size: number, blank = 5) {
  const g = new T.Group()
  g.position.set(...at)
  g.rotation.x = Math.PI / 2
  scene.add(g)
  ledger(g, [0, 0, 0], LINES, { size, blank })
  return g
}

// ---------- inside ----------
/** An inn that nobody is in. The back wall is at z -9. */
function inn(air: Air = INDOORS, wall = '#8a5f7a') {
  const { scene } = stage(air)
  build(scene, (m) => { TILES(m, '#7a4a42', '#85524a', 80, 44); m.box(0, 0, -9.6, 80, 20, 1, wall, true).box(0, 0, -9, 80, 1.1, 0.3, DARKWOOD, true).box(0, 13.4, -9, 80, 0.5, 0.5, DARKWOOD, true) })
  return scene
}
/** Where Nim lives: a table, a door, a window with shutters. open: how far each shutter is open. */
const TABLE = 3.1
function lampHouse({ air = INDOORS, open = [1, 1] as [number, number], pane = '#d8788a', door = true, table = true }: { air?: Air; open?: [number, number]; pane?: string; door?: boolean; table?: boolean } = {}) {
  const scene = inn(air, '#7d6390')
  build(scene, (m) => {
    m.box(-9, 4, -9, 8.6, 7.6, 0.6, INK, true).shine(-9, 4.4, -8.7, 7.6, 6.8, 0.2, pane).box(-9, 3.4, -8.3, 9.4, 0.5, 1.6, DARKWOOD, true)
    if (door) m.box(8, 0, -9, 6.4, 10.4, 0.7, INK, true).box(8, 0, -8.7, 5.6, 9.8, 0.4, '#3f64a8', true).orb(10, 4.7, -8.3, 0.28, GOLD)
    if (table) { m.box(0, TABLE - 0.35, 0, 13, 0.35, 6.4, '#b8784f', true); for (const x of [-5.8, 5.8]) for (const z of [-2.6, 2.6]) m.box(x, 0, z, 0.6, TABLE - 0.35, 0.6, '#8a5638', true) }
  })
  for (const [i, k] of [-1, 1].entries()) build(scene, (m) => m.box(-k * 2, 0, 0, 3.9, 7.2, 0.35, '#c2703a', true).each(5, (j) => m.box(-k * 2, 0.6 + j * 1.35, 0.22, 3.1, 0.5, 0.16, '#a3562c', true)), [-9 + k * 4, 4.2, -8], k * open[i] * 2.5)
  return scene
}
const bowl = (m: Mark, x: number, y: number, z: number) => m.can(x, y, z, 0.55, 0.62, '#f3efe4', 1.02, 22).can(x, y + 0.6, z, 0.84, 0.05, '#f0a03c', 0.84, 20).can(x - 0.3, y + 0.63, z + 0.2, 0.17, 0.05, '#e8702f', 0.17, 10).can(x + 0.3, y + 0.63, z - 0.24, 0.15, 0.05, '#7fae4a', 0.15, 10)
/** His hat: a lamplighter's, with a brim. */
const hat = (m: Mark, x: number, y: number, z: number) => m.can(x, y, z, 1.35, 0.14, '#2f4a78', 1.35, 24).can(x, y + 0.12, z, 0.86, 0.85, '#2f4a78', 0.72, 20).can(x, y + 0.14, z, 0.9, 0.24, GOLD, 0.88, 20)
/** Whoever has it on. */
const hatted = (o: Actor) => { build(o.root, (m) => hat(m, 0, 5.35, -0.05)); return o }
/** Moths have either kind of feelers, and keep them for life. Goes through hardly different grays until it is somebody with leaves, as he and Nim were from page 1 on. */
function leafy(skin: string, wear: string, kind: string, size: number) {
  for (let i = 0; ; i++) {
    const o = actor('moth', `${skin.slice(0, 5)}${(parseInt(skin.slice(5), 16) + i).toString(16).padStart(2, '0')}`, wear, kind, size)
    let high = 0
    o.root.traverse((x) => { if (Math.abs(x.position.x - 0.24) < 1e-3 && Math.abs(x.position.y - 1) < 1e-3) x.traverse((m) => { if (m instanceof T.Mesh) { m.geometry.computeBoundingBox(); high = Math.max(high, m.geometry.boundingBox!.max.y) } }) })
    if (high > 0.93 || i > 40) return o
    o.dispose()
  }
}
/** An old man, bent. */
const old = () => { const o = leafy('#c4b2a4', '#77809a', 'old', 1.06); collar(o, 3.78, 0.86); return o }
const grown = () => { return leafy('#e2c29a', '#5a4a78', 'adult', 1.02) }
const little = (at: V, turn = 0) => actor('moth', '#ecd2b0', '#c0603a', 'child', 0.5).at(...at, turn)

/** The oil lamp of the inn, from close by: a foot, a belly for the oil, and glass. */
const oil = (m: Mark, burns = false, glass = true) => {
  m.can(0, 0, 0, 1.5, 0.3, '#b9862c', 1.35, 26).can(0, 0.3, 0, 0.6, 0.7, '#e0a93a', 0.45, 18).orb(0, 1.75, 0, 1.5, '#e0a93a', 0.62).can(0, 2.5, 0, 0.85, 0.5, '#b9862c', 0.75, 22)
  if (glass) m.can(0, 3.0, 0, 0.72, 0.9, '#e4f2f4', 1.05, 22).can(0, 3.9, 0, 1.05, 1.4, '#e4f2f4', 0.55, 22).can(0, 5.3, 0, 0.55, 0.7, '#e4f2f4', 0.55, 22)
  if (burns) m.shine(0, 3.4, 0.9, 0.5, 1.2, 0.4, '#ffb040')
}
const green = (air: Partial<Air> = {}) => { const { scene } = stage({ ...GREEN, ...air }); floor(scene, '#6fae62'); return scene }
/** Where the portal was: a wall, a round mark, and a line for the carpet. */
const mark = (scene: T.Object3D) => {
  build(scene, (m) => keystone(m, [4.4, 8.2, -7.0], 5.6, '#8a7a6a', null).box(0, 0, -8, 34, 17, 1.4, '#d8c8a8', true).box(0, 16.6, -8, 35, 1.2, 2.2, '#b09a78', true).arch(4.4, 8.2, -7.2, 5.6, 0.34, '#8a7a6a', 0, 1).arch(4.4, 8.2, -7.24, 5.0, 0.12, '#a89a86', 0, 1))
  for (const x of [1.2, 7.6]) build(scene, (m) => m.each(7, (i) => m.box(x, 0.02, -5.6 + i * 2.2, 0.22, 0.05, 1.5, '#fffaf0', true)))
}

/** The end of the wharf, where Nim lives: a post with a lamp, a door, and a hook next to it. */
function stoop(sky: Air, who: (scene: T.Scene) => { all: T.Object3D[]; tick: (s: number) => void }): Printed {
  const { scene } = stage(sky)
  build(scene, (m) => {
    TILES(m, '#8a5a4a', '#9a6650', 120, 26)
    m.box(12, 0, -8, 26, 22, 8, '#6d5488', true).box(9, 0, -3.7, 6, 10, 0.6, INK, true).box(9, 0, -3.4, 5.2, 9.4, 0.4, '#3f64a8', true).orb(7, 4.6, -3, 0.26, GOLD).box(18, 4, -3.8, 5, 6, 0.4, INK, true).shine(18, 4.4, -3.5, 4.2, 5.2, 0.2, WARM)
    m.bar([4.3, 8.4, -3.8], [4.3, 8.3, -2.9], 0.22, INK).bar([4.3, 8.3, -2.9], [4.3, 8.8, -2.7], 0.2, INK)
    m.lamp(-5.5, -2, 11, WARM)
    m.box(-60, -0.6, -13, 200, 0.4, 0.4, INK, true)
  })
  const sea = new T.Mesh(new T.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), lit('#5b3f7c'))
  sea.position.y = -1.4
  scene.add(sea)
  const glow = halo(scene, [-5.5, 12.4, -2.2], 4.6)
  const w = new Wool(0.62, [false, true])
  scene.add(w.root)
  w.set([v([4.3, 8.55, -2.75]), v([4.38, 7.6, -2.7]), v([4.24, 5.6, -2.8]), v([4.36, 3.6, -2.75]), v([4.3, 2.0, -2.8])], way(1, 0, 0))
  const { all, tick } = who(scene)
  const camera = lens(36, [1.2, 6.2, 24], [1.2, 6.4, -4])
  return shot(scene, camera, [...all, w.root], (_, s) => { tick(s); glow(camera) }, 260)
}
const PALE: Air = { ...DUSK, sky: ['#3f3a7e', '#5a4a92', '#8462a4', '#b87aa4', '#e89a94', '#ffc48a', '#ffe6a0', '#fff6cc'], disc: undefined, over: '#d8c8ff', much: 0.8 }
const crumbs = (scene: T.Object3D, at: V) => build(scene, (m) => m.box(at[0], at[1], at[2], 1, 0.02, 1, '#ffffff', true))

/** Somebody from Tuffet, and very small: whoever it was that he had gone back for. */
function child(size = 0.8) {
  const o = stranger(5, { species: 'gill', size, kind: 'child' })
  o.root.traverse((m) => { if (m instanceof T.Mesh) m.castShadow = m.receiveShadow = true })
  const own = { root: o.root, at(x: number, y: number, z: number, turn = 0, lean = 0) { o.root.position.set(x, y, z); o.root.rotation.set(lean, turn, 0, 'YXZ'); return own }, face(what: Feeling, look?: V) { o.feel(what); o.look(look ? v(look) : null); return own }, live(s: number, speed = 0) { o.tick(s, speed, false) } }
  return own
}

/** Orlind's coat is green, and stays so in front of a blue portal. */
function coat(o: T.Object3D) {
  o.traverse((c) => {
    const p = c instanceof T.Mesh ? (c.geometry as T.BufferGeometry).getAttribute('color') as T.BufferAttribute | undefined : undefined
    if (p) for (let i = 0; i < p.count; i++) { const [r, g, b] = [p.getX(i), p.getY(i), p.getZ(i)]; if (g > r * 1.08 && g > b * 1.08) p.setXYZ(i, r * 1.5, g * 1.1, b * 0.3) }
  })
}
/** In front of a spot, as one sees it from there: the light around a window, which would go into the wall otherwise. */
const before = (camera: T.Camera, at: V, much = 0.16): V => v(at).lerp(camera.position, much).toArray() as V

export const NIM: Record<string, Panel> = {
  // the same portal twice: by day, and by night
  'scarf-5d': { size: [1920, 900], share: 1, make: () => {
    const { scene } = stage({ sky: ['#2c3f9a', '#3a55b8', '#4b70cc'], sun: '#fff0d8', way: [-0.5, 0.75, 0.8], power: 0.9, over: '#e4ecff', under: '#5a5aa8', much: 0.72, shade: 50 })
    floor(scene, '#5266c4')
    build(scene, (m) => m.box(28, -0.02, 0, 56, 0.08, 120, '#3a357c', true).box(28, 0, -20, 56, 60, 0.4, '#4a3f92', true).box(-28, 0, -20, 56, 60, 0.4, '#8fbcf0', true))
    const rings = [portal(scene, [-14.5, 6.4, -9], 5.4), portal(scene, [15, 6.4, -9], 5.4)]
    const folk = cast(scene)
    // a baker, somebody with firewood and a doctor, just out of it, and a child who can't wait
    const flat_: V = [0, 1, 0]
    const baker = body(scene, 'baker', [-18.3, 0, -2.6], { turn: Math.PI - 0.12, feel: 'happy', look: [-20, 2, 8], left: { at: [-0.95, 2.62, -1.25], does: 'flat', to: [0.25, 0, -1], palm: flat_ }, right: { at: [0.95, 2.62, -1.25], does: 'flat', to: [-0.25, 0, -1], palm: flat_ } })
    build(baker.root, (m) => { m.box(0, 2.76, -1.7, 3.1, 0.18, 1.7, WOOD, true); for (const z of [-0.92, -2.48]) m.box(0, 2.94, z, 3.1, 0.26, 0.14, DARKWOOD, true); for (const [x, z] of [[-0.95, -1.4], [0.02, -1.32], [0.98, -1.42], [-0.5, -2.02], [0.52, -2.02]] as const) { m.orb(x, 3.2, z, 0.5, '#dc963c', 0.68, 0.86); for (const k of [-0.16, 0.12]) m.bar([x + k - 0.12, 3.52, z - 0.16], [x + k + 0.14, 3.52, z + 0.14], 0.07, '#fff0c8') } })
    const porter = body(scene, 'porter', [-13.2, 0, -3.4], { turn: Math.PI + 0.04, feel: 'happy', look: [-8, 6, 20], left: { at: [-1.25, 1.82, -1.75], does: 'flat', to: [0.5, 0.1, -1], palm: flat_ }, right: { at: [1.25, 1.82, -1.75], does: 'flat', to: [-0.5, 0.1, -1], palm: flat_ } })
    build(porter.root, (m) => { for (const [i, [y, z]] of ([[2.2, -1.45], [2.2, -2.05], [2.2, -2.65], [2.72, -1.75], [2.72, -2.35], [3.23, -2.05]] as const).entries()) { const [l, o] = [2.0 + (i % 3) * 0.14, (i % 2) * 0.16 - 0.08]; m.bar([o - l, y, z], [o + l, y, z], 0.56, i % 2 ? '#8a5636' : '#9c6540'); for (const k of [-1, 1]) m.bar([o + k * l, y, z], [o + k * (l + 0.05), y, z], 0.46, '#f0cf9a') } for (const x of [-0.9, 0.9]) m.bar([x, 3.4, -2.45], [x, 2.05, -2.98], 0.09, '#e8d8b0') })
    const doctor = body(scene, 'doctor', [-7.7, 0, -2.0], { turn: Math.PI + 0.3, feel: 'happy', look: [-10, 5, 20], left: { at: [-1.75, 4.5, -0.6], does: 'open', to: [-0.25, 1, 0], palm: [0, 0, -1] }, right: { on: [1.25, 2.05, -0.6], along: [0, 0, 1], palm: [-0.4, 1, 0], grip: 'hold' } })
    build(doctor.root, (m) => {
      m.arch(1.25, 1.62, -0.6, 0.42, 0.13, '#4a2f28').cut([[0.35, 0.35], [2.15, 0.35], [2.0, 1.45], [1.7, 1.66], [0.8, 1.66], [0.5, 1.45]], -0.6, 0.95, '#7a4a34').box(1.25, 1.5, -0.6, 0.34, 0.22, 1.05, '#e8b23a', true)
      m.box(1.25, 0.84, -1.09, 0.72, 0.24, 0.05, '#fff6e0', true).box(1.25, 0.6, -1.09, 0.24, 0.72, 0.05, '#fff6e0', true)
    })
    const small = folk.add('burrower', 12, [-22.0, 0, 0.9], -0.95, { feel: 'happy', kind: 'child', speed: 3 })
    const good = [baker.root, porter.root, doctor.root, small.root]
    // rows, all the way to the back. Nobody in them has a face, and hardly anybody has a shoe that fits
    const dark = flat('#0d0b24')
    const march = cast(scene)
    const kinds = ['burrower', 'moth', 'toad', 'goblin', 'lizard', 'beetle', 'wader']
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) march.add(kinds[(r * 5 + c * 3) % 7], 500 + r * 6 + c, [4.6 + c * 3.9, 0, 2.6 - r * 3.4], Math.PI, { kind: (r + c) % 5 === 3 ? 'child' : 'adult' })
    for (const o of march.roots()) o.traverse((m) => { if (m instanceof T.Mesh) { m.material = dark; m.castShadow = false } })
    build(scene, (m) => m.each(9, (i) => { const [x, z] = [5.2 + (i % 5) * 4.6 + (i > 4 ? 2 : 0), i > 4 ? -6.4 : -0.6]; m.bar([x, 0, z], [x, 9.4 + (i % 2) * 0.5, z], 0.2, '#0d0b24').cut([[x + 0.1, 9.2], [x + 2.4, 8.5], [x + 0.1, 7.7]], z, 0.1, '#d8352f') }))
    const tick = (_: number, s: number) => { for (const r of rings) r.tick(s); folk.tick(s); for (const o of [baker, porter, doctor]) o.tick(s) }
    settle((s) => tick(0, s))
    return { scene, camera: lens(29, [0, 10.5, 41], [0, 5.0, 0]), reach: 300, who: [...good, ...march.roots().slice(0, 6)], tick }
  } },
  // 6. What is scenery
  'scarf-6e': { size: [1700, 800], share: 1, make: () => {
    const scene = hall()
    page(scene, [0, 8.6, -4.6], 0.92)
    build(scene, (m) => m.box(0, 14.2, -4.4, 5.2, 0.5, 1.4, '#4f3b6e', true).glow(0, 13.9, -3.8, 0.4, WARM))
    const folk = cast(scene)
    for (const [i, [who, x, z, turn, speed]] of ([['moth', -14, 0.5, -1.5, 1], ['moth', -8.6, 2.6, 1.5, 1], ['toad', 8.4, 1.8, -1.6, 1], ['moth', 13, 0, 1.5, 1], ['snail', 17, 3, 1.4, 0.6], ['moth', -18.5, 3, 1.5, 1]] as const).entries()) folk.add(who, 31 + i * 7, [x, 0, z], turn, { size: 1, speed })
    const [kid, dad] = [nim().at(0.4, 0, 0.8).face('curious', [0, 9, -5]), father().at(3.6, 0, 1.4, 0.2).face('neutral', [0, 9, -5])]
    collar(dad)
    scene.add(kid.root, dad.root)
    return shot(scene, lens(33, [0, 6.6, 27], [0, 7, -4]), [kid.root, dad.root, ...folk.roots()], (_, s) => { folk.tick(s); kid.live(s); dad.live(s) })
  } },
  // somebody loved him: in stone, on the square, with flowers at his feet
  'scarf-6f': { size: [900, 1050], share: 0.3, make: () => {
    const { scene } = stage({ ...DUSK, way: [-0.7, 0.9, 0.9], disc: undefined, much: 0.75, shade: 40 })
    floor(scene, '#8a6d9a')
    build(scene, (m) => m.each(9, (i) => { const [x, h] = [-40 + i * 10, 14 + ((i * 5) % 9)]; m.box(x, 0, -30, 9.4, h, 8, ['#5a4a78', '#6d5488', '#4c4470'][i % 3], true).cut([[x - 5.4, h], [x + 5.4, h], [x, h + 6]], -30, 9, '#3b2f56'); if (i % 2) m.shine(x - 1, 6, -25.8, 2.4, 3.2, 0.2, WARM) }))
    build(scene, (m) => { m.box(0, 0, 0, 8, 1, 6, '#a89cba', true).box(0, 1, 0, 6.4, 4, 4.6, '#c4b8d0', true).word('LORRIMER FAIRWAY', 0, 3.9, 2.4, 0.66, INK).word('after you', 0, 2.6, 2.4, 0.9, INK, { hand: true }); for (const [x, y, c] of [[-2.6, 1.3, '#ff8fae'], [-1.9, 1.2, '#ffe04a'], [-2.2, 1.7, '#ffffff'], [2.2, 1.2, '#ffe04a'], [2.8, 1.4, '#ff8fae']] as const) m.orb(x, y, 2.9, 0.36, c, 0.7).bar([x, y, 2.9], [x + 0.2, y - 0.7, 3.4], 0.08, '#5a9a3e') })
    const f = fairway(scene, [-0.4, 5, 0], Math.PI - 0.25, { right: [1.7, 4.8, -0.8], does: 'open', palm: [0.2, 1, -0.2], to: [1, 0.1, -0.4], wheel: [-1.1, 0, -1.5], left: [-0.9, 4.6, -1.1], size: 0.84, step: 0.1 })
    f.alien.tick(0.01, 0, false)
    // stone, all of him
    f.root.traverse((o) => { if (o instanceof T.Mesh && o.material instanceof T.MeshLambertMaterial) o.material = lit('#cfc4dc') })
    // and what he sold, in the only color on it
    const sold = glass(scene, [-2.0, 9.2, 0.95], 0.5, 0.2)
    return shot(scene, lens(47, [2.4, 6.4, 26], [0, 10.4, 0]), [f.root, sold])
  } },
  'scarf-6g': { size: [1500, 900], share: 0.5, make: () => {
    const { scene } = stage({ ...INDOORS, sky: ['#7d5f9c', '#7d5f9c'], way: [-0.5, 0.9, 0.7], power: 0.9, much: 0.75 })
    build(scene, (m) => m.box(0, -1, 0, 60, 1, 60, '#7d5f9c', true))
    ledger(scene, [0, 0, 0], LINES, { blank: 5 })
    const [x, y, z] = inLedger(1, 3)
    const h = grab(scene, { pose: 'point', on: [x + 1.0, y + 0.1, z + 0.55], along: [-0.8, -0.1, -0.5], to: [-0.8, -0.14, -0.5], palm: [0.1, -1, 0.1], side: 1, from: [x + 5, 1.4, z + 4.4], size: 0.95, colors: HERS, rolled: 0.98 })
    return shot(scene, lens(32, [2.4, 13, 5.4], [2.4, 0, -0.6]), [h])
  } },
  'scarf-6h': { size: [1000, 900], share: 0.33, make: () => {
    const scene = hall()
    const [dad, kid] = [father().at(1.3, 0, 0, Math.PI - 0.5).face('worried', [6, 4.6, 12]), nim().at(-2.6, 0, 1, Math.PI + 0.9).face('curious', [1.2, 6, 4])]
    collar(dad)
    scene.add(dad.root, kid.root)
    return shot(scene, lens(26, [0, 4.4, 17], [-0.2, 4.0, 0]), [dad.root, kid.root], (_, s) => { dad.live(s); kid.live(s) })
  } },

  // 8. A quarter to twelve
  'scarf-8a': { size: [800, 1500], share: 0.24, make: () => {
    const { scene } = stage({ ...PIT, disc: undefined, way: [-0.4, 0.9, 0.9], power: 0.8, much: 0.75, shade: 40 })
    floor(scene, '#7a5478')
    build(scene, (m) => m.each(5, (i) => { const x = -20 + i * 10; m.box(x, 0, -24, 9.4, 22, 6, i % 2 ? '#5a4a78' : '#6d5488', true); for (const y of [6, 13]) m.shine(x, y, -20.9, 3, 4, 0.2, WARM) }).each(9, (i) => m.bar([-12 + i * 3, 13.6 + (i % 2 ? 0 : 0.9), -8], [-9 + i * 3, 13.6 + (i % 2 ? 0.9 : 0), -8], 0.07, INK).glow(-12 + i * 3, 12.7 + (i % 2 ? 0 : 0.9), -8, 0.8, ['#ff8a5a', '#ffe04a', '#8fe0c8'][i % 3])))
    const folk = cast(scene)
    for (const [i, [who, x, z, turn]] of ([['moth', -3.6, -6, 2.6], ['toad', 3.4, -6.4, -2.4], ['moth', 0.4, -11, 3.1], ['lizard', -4.6, -12, 2.4], ['moth', 5.4, -13, -2.6]] as const).entries()) folk.add(who, 61 + i * 5, [x, i % 2 ? 0.8 : 0, z], turn, { feel: 'happy', talk: true, size: 1.2 })
    const kid = nim().at(0, 0.35, 2.4, Math.PI + 0.35).face('worried', [2, 3, 20])
    scene.add(kid.root)
    return shot(scene, lens(44, [0.6, 2.4, 13], [0, 5.6, -6]), [kid.root, ...folk.roots()], (_, s) => { folk.tick(s); kid.live(s, { speed: 3 }) })
  } },
  'scarf-8b': { size: [750, 1500], share: 0.22, make: () => {
    const { scene } = stage({ ...PIT, disc: undefined, way: [-0.4, 0.9, 0.9], power: 0.8, much: 0.75, shade: 40 })
    floor(scene, '#7a5478')
    build(scene, (m) => {
      m.box(0, 0, -8, 11, 24, 8, '#6d5488', true).cut([[-6.6, 24], [6.6, 24], [0, 33]], -8, 9, '#3b2f56').can(0, 0, -4, 0, 0, INK)
      m.orb(0, 18, -3.9, 4, INK, 1, 0.1).orb(0, 18, -3.6, 3.5, '#fff3d6', 1, 0.1)
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; m.box(Math.sin(a) * 2.9, 18 + Math.cos(a) * 2.9 - 0.2, -3.1, 0.3, 0.4, 0.1, INK, true) }
      // a quarter to twelve
      m.bar([0, 18, -3], [-0.28, 20.0, -3], 0.36, INK).bar([0, 18, -2.95], [-2.7, 18, -2.95], 0.24, RED)
      m.box(0, 0, -3.8, 4.4, 8, 0.4, INK, true).shine(0, 0, -3.6, 3.6, 7.4, 0.3, WARM)
      // the carpet that nobody will need
      m.box(-1, 0.02, 4.4, 4.4, 0.06, 12, '#c0432f', true).can(0, 0, 0, 0, 0, INK)
    })
    build(scene, (m) => m.can(0, -2.3, 0, 0.95, 4.6, '#c0432f', 0.95, 20).can(0, 2.28, 0, 0.6, 0.06, '#8a2f2a', 0.6, 16), [-1, 0.95, -1.6]).rotation.z = Math.PI / 2
    const folk = cast(scene)
    for (const [i, x] of [-2.2, 0.6].entries()) folk.add('beetle', 14 + i * 9, [x, 0, -3.0], Math.PI, { size: 0.86 })
    return shot(scene, lens(50, [3.0, 4.4, 21], [0, 9.8, -4]), folk.roots(), (_, s) => folk.tick(s))
  } },
  // somebody with a list, who is about to say something
  'scarf-8c': { size: [800, 1500], share: 0.24, make: () => both([0.4, 4.2, 9.6], [0.2, 6.2, -6], 46, ({ dad, kid, scene, mark }) => {
    dad.root.visible = false
    const ring = portal(scene, [-1.2, DECK + 4.4, -8], 3.1)
    build(scene, (m) => m.box(-1.2, 0, 0, 4.4, 1.6, 2.4, DARKWOOD, true), [0, DECK, -8.4])
    kid.at(-1.0, DECK, -1.4, 0.1).face('worried', [-0.6, 6, -8])
    const o = orlind(scene, [2.9, DECK, -5.2], Math.PI - 0.7, 0.96)
    o.look(v([-0.2, 4, -1.4]))
    coat(o.root)
    mark([kid.root, o.root])
    return (_, s) => { kid.live(s); o.tick(s, 0, false); ring.tick(s) }
  }, PIT) },
  'scarf-8d': { size: [700, 1500], share: 0.2, make: () => {
    const scene = green()
    build(scene, (m) => m.each(4, (i) => m.lamp(-7 + i * 5.4, -16 - i * 15, 11, WARM)).each(6, (i) => m.orb(-30 + i * 12, 0, -70 - (i % 3) * 14, 10 + (i % 2) * 5, '#4f8f52', 0.45)))
    const dad = turned(father().at(0, 0, -7), 0.2, Math.PI - 0.12).face('worried', [0, 6, 12])
    collar(dad)
    const kid = child(0.78)
    const [w, pole] = [new Wool(0.55), POLE(scene, 11)]
    scene.add(dad.root, kid.root, w.root)
    const tick = (_: number, s: number) => {
      dad.hold({ side: 1, up: 1.1 }, { side: -1, up: 0.9, out: 0.2 }).live(s, { speed: 4 })
      const h = dad.hand(-1)
      kid.at(h.x - 0.35, h.y - 0.4, h.z + 0.2, Math.PI + 0.7).face('worried', [0, 5, 20]).live(s)
      carry(pole, dad.hand(1), [-0.5, 0.75, 0.6])
      w.set(hang(dad.spot([0.5, 3.8, 0.8]), dad.spot([2.4, 4.4, 4.2]), 0.4, -0.2), way(0, 1, 0.2))
    }
    // it is seen through what is left of the ring
    const ring = new T.Mesh(new T.RingGeometry(1.52, 9, 80), flat('#1d1a44'))
    ring.position.set(0, 4.6, 9)
    const rim = new T.Mesh(new T.RingGeometry(1.44, 1.62, 80), flat('#7fdcff'))
    rim.position.set(0, 4.6, 9.02)
    scene.add(ring, rim)
    return shot(scene, lens(44, [0, 4.6, 14], [0, 4.6, 0]), [dad.root, kid.root, w.root, pole], tick)
  } },

  // 9. Two tugs
  'scarf-9a': { size: [1500, 950], share: 0.6, make: () => both([0.6, 4.6, 7], [0.3, 4.7, -6], 36, ({ dad, kid, scene, wool, mark }) => {
    dad.root.visible = false
    const ring = portal(scene, [-4.4, DECK + 3.3, -7], 1.9, 0.75)
    kid.at(3.6, DECK, -5.4, 1.0).face('surprised', [-3, 4.6, -5])
    const end = snug(kid, -1)
    const o = child(1.05).at(-0.5, DECK + 1.7, -5.8, -1.5, -0.75).face('surprised', [4, 3, 0])
    scene.add(o.root)
    const w = wool(0.5, [false, false])
    // two hands have pushed, as far as they reach
    const push = ([-1, 1] as const).map((k) => hand(scene, { pose: 'open', at: [-2.9, DECK + 3.0 - k * 0.75, -5.6 + k * 0.3], to: [0.9, 0.4, 0.1], palm: [0.4, 0.1, -0.9], side: k, from: [-5.0, DECK + 3.2 - k * 0.5, -6.8 + k * 0.4], size: 0.68, colors: ['#4a3430', '#2a3a68', '#1e2c50'] }))
    mark([kid.root, o.root, w.root, ...push])
    return (_, s) => { kid.live(s); o.live(s); ring.tick(s); const e = end(); w.set([v([-4.2, 6.2, -7]), v([-2.6, 7.0, -6]), v([0.4, 6.6, -5.6]), ...e.way], way(0.3, 1, 0.2), e.held) }
  }, PIT) },
  'scarf-9b': { size: [1200, 950], share: 0.4, make: () => both([1.4, 4.4, 5], [0.7, 4.1, -6], 35, ({ dad, kid, scene, wool, mark }) => {
    dad.root.visible = false
    const ring = portal(scene, [-2.6, DECK + 2.3, -7], 1.1, 0.75)
    turned(kid.at(1.5, DECK + 0.15, -5.6), 0.5, 1.4).face('worried', [-3, 4.6, -6])
    const end = snug(kid, -1)
    const o = child(1.05).at(4.6, DECK, -7.4, 1.2).face('worried', [-3, 5, -8])
    scene.add(o.root)
    const w = wool(0.5, [false, false])
    mark([kid.root, o.root, w.root])
    return (_, s) => { kid.live(s); o.live(s); ring.tick(s); const e = end(); w.set([v([-2.5, 4.4, -7]), v([-2.5, 4.4, -7]).lerp(e.way[0], 0.5), ...e.way], way(0.3, 1, 0.2), e.held) }
  }, PIT) },
  ...Object.fromEntries(([['c', 0], ['d', 0.55]] as const).map(([n, up]) => [`scarf-9${n}`, { size: [1000, 520], share: 0.33, make: () => {
    const { scene } = stage({ ...PIT, sky: ['#241c50', '#241c50'], disc: undefined, way: [-0.3, 0.9, 0.8], power: 1, much: 0.7 })
    const w = new Wool(1.7, [false, false])
    scene.add(w.root)
    const at = [v([-9, 0.2, 0]), v([-3, up, 0]), v([0, up * 1.7, 0]), v([3, up, 0]), v([9, -0.1, 0])]
    w.set(at, way(0, 1, 0.25))
    // knitted
    const line = new T.CatmullRomCurve3(at, false, 'centripetal')
    build(scene, (m) => m.each(60, (i) => { const c = line.getPoint(0.04 + i * 0.0155); for (const y of [-0.56, -0.2, 0.16, 0.52]) m.bar([c.x, c.y + y + 0.14, 0.16 + y * 0.3], [c.x + 0.12, c.y + y - 0.08, 0.13 + y * 0.3], 0.035, '#a82a20') }))
    return shot(scene, lens(26, [0, 0.4, 10], [0, 0.3, 0]), [w.root])
  } } as Panel])),
  'scarf-9e': { size: [1100, 950], share: 0.35, make: () => clutch(false) },
  'scarf-10': { size: [1920, 1080], share: 1, make: () => both([5.4, 6.6, 13], [-0.6, 8.6, -12], 50, ({ dad, kid, scene, wool, mark }) => {
    dad.root.visible = false
    build(scene, (m) => keystone(m, [0.6, DECK + 6.6, -8.6], 6.8, '#5a3a42', '#35559a', '#7a6a80').arch(0.6, DECK + 6.6, -8.6, 6.8, 0.42, '#5a3a42', 0, 1).each(8, (i) => { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; m.orb(0.6 + Math.cos(a) * 6.8, DECK + 6.6 + Math.sin(a) * 6.8, -8.6, 0.6, '#3a3058') }).box(-3.6, DECK, -8.6, 1.3, 2.4, 2.4, DARKWOOD, true).box(4.8, DECK, -8.6, 1.3, 2.4, 2.4, DARKWOOD, true))
    // the town behind it is there, and doesn't matter
    const veil = new T.Mesh(new T.PlaneGeometry(400, 200), flat('#0b0b26', 0.94))
    veil.position.set(0, 60, -14)
    scene.add(veil)
    const at: V = [0.6, DECK + 6.6, -8.5]
    const dot = new T.Mesh(new T.CircleGeometry(0.42, 30), flat('#dff6ff'))
    dot.position.set(...at)
    scene.add(dot)
    // or the windows of the town would shine through its light
    const dark = new T.Mesh(new T.CircleGeometry(2.2, 40), flat('#0b0c26'))
    dark.position.set(at[0], at[1], at[2] - 0.4)
    dark.lookAt(5.4, 6.6, 13)
    scene.add(dark)
    const glow = halo(scene, at, 2.2, '#4a9dff', 0.3)
    kid.at(-3.4, DECK - 0.7, 3.4, -0.35).face('worried', [0.6, 8, -8])
    const w = wool(0.5, [false, false])
    mark([kid.root, w.root])
    const camera = lens(50, [5.4, 6.6, 13], [-0.6, 8.6, -12])
    return (_, s) => { kid.live(s); glow(camera); w.set([kid.spot([0.3, 1.9, -0.9]), kid.spot([1.5, 1.6, -1.2]), v([-1.9, DECK + 0.1, 2.6]), v([-0.6, DECK + 0.08, 1.2])], way(0.3, 0.6, 1)) }
  }, { ...NIGHT, sky: ['#07071a', '#0a0a22', '#0e0e2c', '#131338', '#1a1a46'], power: 0.22, much: 0.3, stars: 60 }) },

  // 11. On foot
  'scarf-11a': { size: [1300, 950], share: 0.45, make: () => {
    const scene = green({ way: [-0.5, 0.8, 0.7] })
    mark(scene)
    const dad = turned(father().at(-3.6, -1.1, -3), 0, Math.PI + 0.35).face('tired', [1, 0, 6])
    collar(dad)
    const w = new Wool(0.6, [false, false])
    scene.add(dad.root, w.root)
    return shot(scene, lens(39, [2, 6.8, 20], [0.6, 7.2, -6]), [dad.root, w.root], (_, s) => { dad.live(s); w.set([dad.spot([-0.3, 3.75, -0.95]), dad.spot([-0.7, 2.2, -1.5]), v([-1.6, 0.16, -0.6]), v([0.6, 0.12, 0.4])], (u) => (u < 0.5 ? v([1, 0, 0.3]) : v([0.3, 0, 1]))) })
  } },
  'scarf-11b': { size: [1500, 760], share: 0.5, make: () => {
    const scene = green({ way: [-0.6, 0.9, 0.5] })
    build(scene, (m) => {
      m.can(-5.6, 0, 0, 1.0, 2.0, '#8a8296', 0.9, 20).can(-5.6, 2, 0, 0.5, 0.6, '#5a4a6a', 0.4, 14).word('OIL', -5.6, 1.5, 1.02, 0.8, '#fff3d6')
      hat(m, -2.0, 0, 0.1)
      m.cut([[4.4, 0], [7.4, 0], [4.4, 1.9]], 0, 1.5, '#f0d49a').cut([[4.5, 0.5], [6.9, 0.5], [4.5, 1.5]], 0, 1.7, '#7fae4a').cut([[4.5, 0.75], [6.4, 0.75], [4.5, 1.3]], 0, 1.75, '#e8604a')
      m.each(22, (i) => m.bar([-9 + i * 0.9, 0, -2 - (i % 3)], [-8.8 + i * 0.9 + (i % 2) * 0.3, 0.9, -2 - (i % 3)], 0.09, '#4f8f3e'))
    })
    const s = spoon(scene, [0.6, 0.14, 0.7], [3.4, 0.14, -0.4], [0, 1, 0], false)
    const h = grab(scene, { pose: 'pinch', on: [6.6, 1.0, 0.1], along: [0.3, 0.7, 0.3], to: [-0.4, -0.9, -0.15], palm: [-0.8, 0.2, 0.3], side: 1, from: [10.5, 6.4, 1.8], size: 1.15, colors: HIS })
    return shot(scene, lens(29, [0.6, 8.2, 14], [0.6, 0.9, 0]), [s, h])
  } },
  'scarf-11c': { size: [1000, 1500], share: 0.33, make: () => {
    const scene = green({ way: [-0.5, 0.8, 0.7] })
    hillsBehind(scene)
    build(scene, (m) => {
      m.box(0, 0, 0, 0.9, 17, 0.9, DARKWOOD, true)
      for (const [y, k, t, c] of [[15, 1, 'TUFFET', '#ffe9c4'], [12.9, -1, 'HUM', '#ffd0a0'], [10.8, 1, 'LINGER', '#d8f0d0']] as const) m.box(k * 2.6, y, 0.6, 6, 1.7, 0.3, c, true).word(t, k * 2.8, y + 0.85, 0.8, 1.15, INK)
    })
    // on foot, or by the only kind of portal that there is now
    for (const [y, x, c, where, years, lean] of [[6.7, 0.8, '#c9b0e0', 'VESPER, ON FOOT', '29 YEARS', -0.06], [2.6, -0.4, '#a8d4ff', 'NEAREST CENTER', '40 YEARS', 0.05]] as const) build(scene, (m) => m.box(0, 0, 0, 8.6, 3.5, 0.3, c, true).word(where, 0, 2.75, 0.2, 0.96, INK).word(years, 0, 1.25, 0.2, 1.65, INK, { hand: true }), [x, y, 0.7]).rotation.z = lean
    return shot(scene, lens(39, [1.4, 7.4, 26], [1.0, 9.0, 0]), [])
  } },
  'scarf-11d': { size: [1100, 900], share: 0.33, make: () => {
    const { scene } = stage({ ...GREEN, sky: ['#7fbf72', '#7fbf72'], way: [-0.5, 0.9, 0.7] })
    const w = new Wool(1.25, [false, true])
    scene.add(w.root)
    w.set([v([-6, 1.6, 0]), v([-2.6, 0.5, 0.2]), v([0.4, 0.1, 0.2]), v([3.4, 0.2, 0])], way(0, 1, 0.3))
    build(scene, (m) => m.each(8, (i) => m.bar([3.4, -0.5 + i * 0.17, 0.05], [4.7 + (i % 2) * 0.12, -0.75 + i * 0.22, 0.12], 0.13, i % 2 ? '#d8402f' : '#ffe9c4')))
    const holds = grab(scene, { pose: 'hold', on: [-0.6, 0.12, 0.2], along: [1, -0.1, 0], palm: [0, 0.35, 1], to: [0, 1, 0], side: -1, from: [-3.6, -4.4, 1.2], size: 1.35, colors: HIS })
    const counts = grab(scene, { pose: 'point', on: [4.7, 0.05, 0.4], along: [-0.75, 0.3, -0.35], to: [-0.8, 0.35, -0.3], palm: [-0.2, -0.6, -0.8], side: 1, from: [8.4, -3.4, 2.4], size: 1.25, colors: HIS })
    return shot(scene, lens(34, [1.9, 0.4, 13], [1.9, -0.3, 0]), [w.root, holds, counts])
  } },
  'scarf-11e': { size: [1500, 800], share: 0.6, make: () => {
    const scene = stage(GREEN).scene
    hills(scene, '#6fae62', (x, z) => 2.4 * Math.sin(x / 24) * Math.cos(z / 30), [[-6, 30], [-2, 8], [6, -14], [0, -34], [-12, -52]], GRAVEL, 2.2)
    landing(scene, [-13, -0.6, -57], { to: [150, 210, -640], swing: -50, steep: 0.6, wide: 3, k: 1.5, on: false, strip: 'pale', left: [[0, 0.15], [0.19, 0.4]] })
    build(scene, (m) => m.box(-13, 0, 6, 1, 9, 1, DARKWOOD, true).box(-11, 7, 6.6, 5, 1.4, 0.3, '#c9b0e0', true))
    const dad = hatted(father()).at(1.9, 0.9, -3, -0.35).hold({ side: 1, up: 2.0, out: 0.8 })
    collar(dad)
    const [w, pole] = [new Wool(0.55), POLE(scene, 10)]
    scene.add(dad.root, w.root)
    return shot(scene, lens(34, [-1, 6.6, 20], [1, 6, -10]), [dad.root, w.root, pole], (_, s) => { dad.live(s, { speed: 1 }); w.set(hang(dad.spot([-0.5, 3.8, 0.75]), dad.spot([-0.95, 0.5, 1.1]), 0.1, 0.1), way(1, 0, 0)); carry(pole, dad.hand(1), [0.1, 1, -0.22]) }, 400)
  } },

  // 12. Hello?
  'scarf-12a': { size: [1200, 900], share: 0.4, make: () => {
    const { scene } = stage({ ...NIGHT, shade: 40 })
    floor(scene, '#8fa0dc')
    build(scene, (m) => { m.box(0, 0, -4, 24, 11, 12, '#8a5f86', true).cut([[-14, 11], [14, 11], [8, 19], [-8, 19]], -4, 14, '#4b2f62').box(-3, 0, 2.2, 5.6, 8.8, 0.5, INK, true).box(-3, 0, 2.3, 4.8, 8.2, 0.5, '#231c3e', true).box(5, 3, 2.2, 5, 4.4, 0.5, INK, true).box(5, 3.3, 2.3, 4.2, 3.8, 0.5, '#231c3e', true).box(5.4, 1.5, 4.4, 7, 0.4, 1.6, WOOD, true).box(2.6, 0, 4.4, 0.4, 1.5, 1.4, DARKWOOD, true).box(8.2, 0, 4.4, 0.4, 1.5, 1.4, DARKWOOD, true).bar([-8.6, 9.4, 2], [-8.6, 9.4, 5], 0.3, INK).box(-8.6, 6.2, 4.4, 3.6, 2.6, 0.3, '#e8b04a', true).can(-8.6, 7.1, 4.6, 0.7, 0.6, '#6d3f4a', 1, 12); m.box(-6.6, 0, 3.6, 3.4, 8.2, 0.3, '#6d4a6e', true) })
    const dad = hatted(father()).at(-2, 0, 9.4, 0.2).hold({ side: 1, up: 1.0, out: 0.1 })
    collar(dad)
    const [w, pole] = [new Wool(0.55), POLE(scene, 10)]
    scene.add(dad.root, w.root)
    return shot(scene, lens(36, [4.6, 5.6, 25], [0.4, 6, 0]), [dad.root, w.root, pole], (_, s) => { dad.live(s); w.set(hang(dad.spot([-0.5, 3.8, 0.75]), dad.spot([-0.9, 0.9, 1.1]), 0.1, 0.1), way(1, 0, 0)); carry(pole, dad.hand(1), [0.1, 1, -0.1]) })
  } },
  'scarf-12b': { size: [1700, 800], share: 0.6, make: () => {
    const scene = inn()
    build(scene, (m) => {
      m.each(9, (i) => { const x = -17 + i * 3.6; m.box(x, 0, -5.4, 2.7, 1.5, 6.4, DARKWOOD, true).box(x, 1.5, -5.4, 2.6, 0.5, 6.2, '#e8e0f4', true).box(x, 2, -4.3, 2.66, 0.22, 4.4, ['#b8577f', '#4f8aa0', '#c98a3a'][i % 3], true).box(x, 2, -7.6, 1.9, 0.5, 1.2, '#ffffff', true).cut([[x + 0.3, 2.22], [x + 1.34, 2.22], [x + 1.34, 2.3], [x + 0.3, 2.3]], -2.6, 1, '#fff6e0').box(x, 0, -8.4, 2.8, 3.4, 0.3, DARKWOOD, true) })
      m.box(18.4, 0, -5, 5, 4.2, 5, '#4a3f58', true).box(18.4, 0.9, -2.4, 2.6, 1.8, 0.2, INK, true).shine(18.4, 1.1, -2.3, 2.1, 1.3, 0.1, '#ff9a4a').can(18.4, 4.2, -5, 1.5, 1.7, '#6a7486', 1.6, 22).can(18.4, 5.8, -5, 1.7, 0.2, '#8a94a6', 1.7, 22)
      for (const [i, dx] of [-0.6, 0.1, 0.7].entries()) m.each(6, (k) => m.orb(18.4 + dx + Math.sin(k + i * 2) * 0.24, 6.6 + k * 0.62, -5, 0.24 - k * 0.02, '#ffe9cf'))
    })
    return shot(scene, lens(38, [1.5, 9.4, 21], [1.5, 3.6, -5]), [])
  } },
  'scarf-12c': { size: [800, 900], share: 0.26, make: () => {
    const scene = inn(INDOORS, '#96607a')
    build(scene, (m) => {
      m.bar([0, 9.5, -9], [0, 9.4, -7.8], 0.24, INK).bar([0, 9.4, -7.8], [0, 9.9, -7.6], 0.22, INK)
      const [A, B] = ['#fff6e0', '#d8604f']
      // a bib, a skirt, and two bands that hang
      m.bar([-0.95, 7.7, -8.1], [0, 9.7, -7.75], 0.2, B).bar([0.95, 7.7, -8.1], [0, 9.7, -7.75], 0.2, B)
      m.cut([[-1.1, 5.7], [1.1, 5.7], [0.95, 7.8], [-0.95, 7.8]], -8.2, 0.2, A).cut([[-2.3, 1.7], [-1.2, 1.35], [0.2, 1.5], [1.3, 1.3], [2.3, 1.7], [1.5, 5.7], [-1.5, 5.7]], -8.2, 0.24, A)
      m.box(0, 5.5, -8.0, 3.2, 0.45, 0.3, B, true).cut([[-0.95, 3.0], [0.95, 3.0], [1.05, 4.5], [-1.05, 4.5]], -8.02, 0.16, '#ffe0b0')
      m.bar([-1.6, 5.7, -8], [-2.2, 5.0, -7.9], 0.2, B).bar([-2.2, 5.0, -7.9], [-2.35, 3.1, -7.9], 0.2, B).bar([1.6, 5.7, -8], [2.3, 4.9, -7.9], 0.2, B).bar([2.3, 4.9, -7.9], [2.25, 2.7, -7.9], 0.2, B)
      m.box(-6.4, 6, -8.6, 5, 0.4, 1.4, DARKWOOD, true).each(3, (i) => m.can(-8 + i * 1.6, 6.4, -8.4, 0.5, 1, '#c3ccd4', 0.6, 14))
    })
    const c = lens(33, [2.2, 7, 11], [0, 6, -8])
    return shot(scene, c, [])
  } },
  'scarf-12d': { size: [1500, 850], share: 0.5, make: () => {
    const scene = inn()
    build(scene, (m) => { m.box(-2, 2.7, 0, 60, 0.4, 5, '#b8784f', true).each(9, (i) => m.box(-26 + i * 6.4, 0, 0, 0.7, 2.7, 3.6, '#8a5638', true)).each(12, (i) => m.box(-25 + i * 4.2, 0, 4.4, 2.4, 1.7, 2, DARKWOOD, true)); bowl(m, 8.4, 3.1, 0.4); hat(m, 12.2, 3.1, 0.2); m.box(5.2, 8, -9, 6, 6, 0.4, INK, true).shine(5.2, 8.3, -8.8, 5.2, 5.4, 0.2, '#30356e') })
    build(scene, (m) => oil(m), [4.2, 3.1, 0]).scale.setScalar(0.62)
    const dad = father().at(9.4, 0, -4.4, Math.PI + 0.15).face('tired', [4, 4, 4])
    collar(dad)
    dad.hold({ side: -1, up: 1.0, out: -0.1 })
    const w = new Wool(0.55)
    scene.add(dad.root, w.root)
    return shot(scene, lens(34, [2.6, 7, 19], [2.6, 4.8, -2]), [dad.root, w.root], (_, s) => { dad.live(s); w.set(hang(dad.spot([-0.3, 3.75, -0.95]), dad.spot([-0.6, 1.6, -1.1]), 0.1, -0.1), way(1, 0, 0)) })
  } },
  // a lamp that has oil in it, and nothing to burn it with
  'scarf-12e': { size: [1500, 760], share: 0.35, make: () => {
    const { scene } = stage({ ...INDOORS, sky: ['#5a3a56', '#5a3a56'], power: 1, much: 0.72 })
    build(scene, (m) => m.box(0, -4.4, 0, 60, 0.8, 9, '#b8784f', true))
    build(scene, (m) => { oil(m, false, false); m.can(0, 3.0, 0, 0.46, 0.03, INK, 0.46, 18) }, [6.9, -3.6, -1]).scale.setScalar(1.25)
    const w = new Wool(2.3, [false, true])
    scene.add(w.root)
    w.set([v([-11, 5.4, 0]), v([-7.6, 3.4, 0]), v([-5.2, 1.6, 0.1]), v([-3.4, 0.2, 0.1])], way(0.65, 0.9, 0.2))
    // a row of short ones, and one that has become long
    soft(scene, (c) => { const red = paint('#ff5a44'); for (let i = 0; i < 6; i++) { const [x, y] = [-4.0 + i * 0.27, -0.72 + i * 0.36]; c.add(worm([[x, y, 0.2], [x + 0.5, y - 0.34, 0.3]], [0.07, 0.06], { sides: 7 }), paint(i % 2 ? RED : '#ffe9c4')) } c.add(worm([[-3.2, 0.36, 0.25], [-2.3, -0.5, 0.4], [-1.2, 0.0, 0.5], [0.0, -0.3, 0.5], [1.3, 0.35, 0.5], [1.75, 0.6, 0.5]], [0.075, 0.075], { sides: 8, steps: 40 }), red) })
    const h = grab(scene, { pose: 'pinch', on: [1.35, 0.4, 0.5], along: [0.94, 0.3, 0], to: [-0.75, 0.55, -0.35], palm: [-0.3, -0.5, -0.8], side: 1, from: [4.4, -6.4, 3.4], size: 1.5, colors: HIS })
    return shot(scene, lens(29, [0.6, 1.6, 17], [0.6, 0.1, 0]), [w.root, h])
  } },
  // so he gives it one end of the thread
  'scarf-12f': { size: [1000, 900], share: 0.25, make: () => {
    const { scene } = stage({ ...INDOORS, sky: ['#5a3a56', '#5a3a56'], power: 1, much: 0.72 })
    build(scene, (m) => { oil(m, false, false); m.can(0, 3.0, 0, 0.6, 0.03, INK, 0.6, 22) }).scale.setScalar(1.6)
    const t = soft(scene, (c) => c.add(worm([[0.1, 4.3, 0], [0.12, 5.2, 0.1], [0.1, 6.0, 0.3], [0.7, 6.7, 0.7], [1.8, 6.3, 1.2], [2.6, 4.6, 1.8], [3.3, 2.4, 1.9], [3.9, 0.2, 1.4]], [0.12, 0.12], { sides: 9, steps: 60 }), paint('#ff5a44')))
    const h = grab(scene, { pose: 'pinch', on: [0.1, 6.0, 0.3], along: [0, 1, 0.1], to: [0.75, -0.5, -0.3], palm: [0.4, 0.2, -0.9], side: -1, from: [-5, 9.0, 3.3], size: 1.35, colors: HIS })
    return shot(scene, lens(33, [0, 7.4, 14], [0, 4.2, 0]), [h, t])
  } },
  // and it burns
  'scarf-12g': { size: [1000, 900], share: 0.25, make: () => {
    const { scene } = stage({ ...INDOORS, sky: ['#7a4a50', '#7a4a50'], sun: '#ffd08a', way: [0, 0.6, 1], power: 0.85, much: 0.72 })
    build(scene, (m) => { oil(m, false, false); m.can(0, 3.0, 0, 0.6, 0.03, INK, 0.6, 22) }).scale.setScalar(1.6)
    soft(scene, (c) => c.add(worm([[0, 4.6, 0], [0.04, 5.3, 0], [0, 5.9, 0]], [0.15, 0.13], { sides: 9 }), paint('#ff3a24')))
    const fire = flame(scene, [0, 5.5, 0.2], 1.0)
    const glass = new T.Mesh(new T.LatheGeometry([[1.15, 4.8], [1.5, 5.8], [1.62, 6.6], [1.3, 7.8], [0.92, 8.8], [0.9, 10.4]].map(([x, y]) => new T.Vector2(x, y)), 40), flat('#fff4d0', 0.16))
    glass.renderOrder = 6
    scene.add(glass)
    const camera = lens(36, [0, 7.0, 15.5], [0, 5.6, 0])
    const glow = halo(scene, [0, 6.6, -1.6], 5.2, '#ffc060', 0.26)
    return shot(scene, camera, [fire], () => glow(camera))
  } },
  'scarf-12h': { size: [1300, 900], share: 0.4, make: () => {
    const p = path(false, false, [[-20, -30, true]])
    const camera = lens(38, [-9, 13, 24], [-20, 4, -30])
    build(p.scene, (m) => { m.box(0, 0, 0, 20, 10, 12, '#8a5f86', true).cut([[-12, 10], [12, 10], [7, 18], [-7, 18]], 0, 14, '#4b2f62').box(-5, 0, 6.1, 4.6, 7.6, 0.4, INK, true).box(4.6, 3, 6.1, 5.4, 4.6, 0.4, INK, true).shine(4.6, 3.4, 6.3, 4.6, 3.8, 0.3, WARM) }, [-33, p.high(-33, -26) - 0.6, -26], 0.5)
    const glow = halo(p.scene, before(camera, [-25.9, p.high(-33, -26) + 5.1, -22.7]), 7, '#ffb84e', 0.24)
    const dad = hatted(father()).at(-9, p.high(-9, -48) + 0.4, -48, -0.9 + 1.7)
    collar(dad)
    const pole = POLE(p.scene, 10)
    p.scene.add(dad.root)
    return shot(p.scene, camera, [dad.root, pole], (_, s) => { dad.hold({ side: 1, up: 1, out: 0.1 }).live(s, { speed: 1 }); carry(pole, dad.hand(1), [0.1, 1, -0.1]); glow(camera) }, 400)
  } },

  // 13. Twenty-nine years
  'scarf-13': { size: [1920, 1080], share: 1, make: () => {
    // an inn, and its lamp. He has lit two of them, and there are two to go
    const p = path(false, false, [[-20, -21, true], [29, -44, true], [-36, -76], [8, -100]])
    const { scene, high } = p
    const on = (x: number, z: number, up = 0): V => [x, high(x, z) + up, z]
    const camera = lens(46, [-3, 23, 49], [-4, 3, -34])
    const halos: ((c: T.Camera) => void)[] = []
    for (const [x, z, turn, burns] of [[-31, -20, 0.7, true], [40, -40, -0.7, true], [-46, -72, 0.6, false], [-2, -96, -0.2, false]] as const) {
      build(scene, (m) => { m.box(0, 0, 0, 14, 7, 9, '#8a5f86', true).cut([[-8.6, 7], [8.6, 7], [5, 13], [-5, 13]], 0, 11, '#4b2f62').box(-3, 0, 4.6, 3.4, 5.4, 0.3, INK, true).box(3.4, 2, 4.6, 4, 3.4, 0.3, INK, true); if (burns) m.shine(3.4, 2.3, 4.8, 3.3, 2.8, 0.2, WARM) }, on(x, z, -0.6), turn)
      if (burns) halos.push(halo(scene, before(camera, (([w, d]: [number, number]): V => [x + w * Math.cos(turn) + d * Math.sin(turn), high(x, z) + 3.1, z - w * Math.sin(turn) + d * Math.cos(turn)])([3.4, 4.8])), 5.4, '#ffb84e', 0.22))
    }
    // eleven times he is on it, and ten times he walks
    const all: { o: Actor; pole: T.Object3D; w: Wool; l: number }[] = []
    for (const [i, [x, z, turn]] of ([[1, 14, -0.4], [9, -4, -0.9], [14.5, -18, 0.2], [10, -34, 0.9], [-6, -46, 1.2], [-20, -58, 1.0], [-33, -76, 0.2], [-30, -96, -0.6], [-14, -111, -1.2], [6, -121, -1.2]] as const).entries()) {
      const o = hatted(father()).at(...on(x, z, 0.4), turn).hold({ side: 1, up: 1, out: 0.1 })
      collar(o)
      const [pole, w] = [POLE(scene, 10), new Wool(0.55)]
      scene.add(o.root, w.root)
      all.push({ o, pole, w, l: 3.1 - i * 0.26 })
    }
    // somebody at the crossroads has asked the way. It is as large as a barn, and has sat down for it
    const lost = giant(scene, on(25.5, -31, 0), { sit: true, turn: Math.PI - 0.7, head: [0.1, 0.2], right: { at: [7.6, 12, -10.5], does: 'open', to: [-0.2, 0.7, -0.7], palm: [0, 0.8, 0.6] } })
    lost.root.scale.setScalar(0.62)
    // far below, a small wet world, and a fire on a hill
    const hill: V = [-14.5, 9.6, 21]
    build(scene, (m) => { m.orb(0, -5, 0, 8.4, '#4a6a5a', 0.62).orb(0, -5.6, 0, 11, '#3f5fae', 0.4) }, hill)
    build(scene, (m) => {
      m.bar([-0.7, 0.2, 0.2], [0.7, 0.5, -0.2], 0.3, DARKWOOD).bar([-0.6, 0.45, -0.3], [0.6, 0.2, 0.3], 0.3, DARKWOOD).glow(0, 0.9, 0, 0.6, '#ff8a3a', 1.4).glow(0, 1.2, 0, 0.36, '#ffe08a', 1.6)
      for (const [x, z, t] of [[-2.6, 0.2, 0], [-1.6, -2.0, 0.8], [0.6, -2.5, 1.4], [2.4, -1.2, 2.2]] as const) m.bar([x - Math.sin(t) * 0.8, 0.35, z - Math.cos(t) * 0.8], [x + Math.sin(t) * 0.7, 0.35, z + Math.cos(t) * 0.7], 0.9, '#8a5f4a').orb(x + Math.sin(t) * 1.3, 0.4, z + Math.cos(t) * 1.3, 0.36, '#c98a6a')
      // one of them is awake, with the back to the fire, and next to them it is free
      m.orb(-0.9, 0.5, 2.6, 0.75, '#8a5f4a', 0.9).bar([-0.9, 0.6, 2.6], [-0.9, 1.5, 2.6], 0.95, '#8a5f4a').orb(-0.9, 2.2, 2.6, 0.45, '#c98a6a').orb(-0.9, 2.4, 2.5, 0.47, '#4a2f2a', 0.8).box(1.3, 0.05, 2.7, 1.7, 0.14, 1.3, '#d8a066', true)
    }, [hill[0], hill[1] + 0.1, hill[2]])
    const fire = new T.PointLight('#ff9a4a', 210, 30, 1.5)
    fire.position.set(-1.5, 17, 33)
    scene.add(fire)
    halos.push(halo(scene, [hill[0], hill[1] + 1.4, hill[2]], 3.4, '#ffb04e', 0.24))
    // he has stopped, and looks at it
    const big = hatted(father()).at(5.2, 12.0, 32, 1.05).face('tired', [-16, 9, 22]).hold({ side: 1, up: 1.0, out: 0.15 })
    collar(big)
    const [pole, w] = [POLE(scene, 11), new Wool(0.62, [false, true])]
    scene.add(big.root, w.root)
    // a snail, and an umbrella that isn't its own
    build(scene, (m) => m.orb(0, 0.7, 0, 0.9, '#d8743f', 1).orb(1.0, 0.3, 0, 0.5, '#c98a6a', 0.6, 1).bar([0.2, 0, 1], [0.2, 3.2, 0.4], 0.1, INK).can(0.2, 2.9, 0.4, 1.7, 0.7, '#4f8ae0', 0.1, 9), on(-3.6, 11, 0.3))
    const tick = (_: number, s: number) => {
      for (const { o, pole, w, l } of all) { o.live(s, { speed: 1 }); carry(pole, o.hand(1), [0.1, 1, -0.1]); w.set(hang(o.spot([-0.5, 3.8, 0.75]), o.spot([-0.8, 3.7 - l, 1.1]), 0.05, 0.05), way(1, 0, 0)) }
      big.live(s)
      const h = big.hand(1)
      carry(pole, h, [0, 1, 0])
      w.set(hang(big.spot([-0.4, 3.8, 0.75]), big.spot([-0.7, 2.1, 1.1]), 0.05, 0.05), way(1, 0, 0))
      for (const g of halos) g(camera)
    }
    settle((s) => tick(0, s))
    return { scene, camera, reach: 500, who: [big.root, pole, w.root], tick }
  } },

  // 14. Meanwhile
  ...Object.fromEntries((['a', 'b', 'c'] as const).map((n, i) => [`scarf-14${n}`, { size: [1100, 1000], share: 0.32, make: () => stoop([DUSK, { ...DUSK, sky: ['#2c2358', '#3f2f72', '#5a3888', '#834588', '#b85a7c', '#e08060', '#f7ac58', '#ffcf72'] }, PALE][i], (scene) => {
    const me = [() => actor('moth', '#e2c29a', '#3a4660', 'child', 0.74), grown, grown][i]().at(-1.6, i ? 0 : 2.3, -0.8, [0.55, 0.45, 0.2][i]).hold({ side: 1, up: [1.9, 1.6, 1.6][i], out: 0.1 }, { side: -1, up: [1.9, 0.2, 0.2][i] })
    const friend = stranger(5, { species: 'gill', size: [1.1, 0.95, 0.95][i], kind: i ? 'adult' : 'child' })
    friend.root.position.set(2.0, 0, 0.6)
    friend.root.rotation.y = 0.4
    friend.root.traverse((m) => { if (m instanceof T.Mesh) m.castShadow = m.receiveShadow = true })
    const [pole, w] = [POLE(scene, i ? 11 : 12), new Wool(0.42, [false, false])]
    scene.add(me.root, friend.root, w.root)
    if (!i) build(scene, (m) => m.box(0, 1.9, 0, 2.2, 0.3, 2, '#c2703a', true).box(0, 2.2, 0.9, 2.2, 2.2, 0.2, '#c2703a', true).each(4, (k) => m.box(k % 2 ? 0.9 : -0.9, 0, k < 2 ? 0.8 : -0.8, 0.26, 1.9, 0.26, '#8a5638', true)), [-1.6, 0, -0.6], 0.3)
    const small = i === 2 ? little([-3.6, 0, 1.0], -1.0) : null
    if (small) scene.add(small.root)
    w.root.visible = false
    return { all: [me.root, friend.root, pole, ...(small ? [small.root] : [])], tick(s) { me.live(s); friend.tick(s, 0, false); const h = me.hand(1); carry(pole, h, v([-5.5, 11.6, -2]).sub(h).toArray() as V); if (small) { const m = me.spot([-0.95, 1.6, 0.7]); small.at(m.x - 0.5, 0, m.z + 1.1, -0.35).face('smug').live(s) } } }
  }) } as Panel])),

  // 15. Everybody goes down to the water
  'scarf-15a': { size: [1800, 760], share: 0.95, make: () => {
    const { scene } = stage({ ...PALE, way: [-0.5, 0.8, 0.9], shade: 60 })
    floor(scene, '#b08ab0')
    build(scene, (m) => m.each(9, (i) => { const [x, h] = [-48 + i * 12, 15 + ((i * 5) % 8)]; m.box(x, 0, -12, 11.4, h, 8, ['#8a72a8', '#a084b4', '#7a669c'][i % 3], true).cut([[x - 6.6, h], [x + 6.6, h], [x, h + 6]], -12, 9.4, '#5a4a80').box(x, 0, -7.9, 3.4, 6.4, 0.4, ['#3f64a8', '#c2703a', '#4f8a6a'][i % 3], true).box(x + 3.6, 8, -7.9, 2.4, 3, 0.4, INK, true) }))
    const folk = cast(scene)
    const chair = (at: V, turn: number) => build(scene, (m) => m.box(0, 0, 0, 1.9, 0.18, 2.6, '#c2703a', true).bar([-0.8, 0.1, -1.6], [-0.8, 0.1, 1.6], 0.16, DARKWOOD).bar([0.8, 0.1, -1.6], [0.8, 0.1, 1.6], 0.16, DARKWOOD), at, turn).rotation.set(0.2, turn, 1.35)
    for (const [i, [who, x, z, kind, size]] of ([['moth', -13, 1, 'adult', 1.1], ['moth', -9.6, 2.6, 'child', 0.9], ['toad', -6, 0.4, 'adult', 1], ['gill', -2.4, 3.4, 'adult', 0.95], ['beetle', 2, 0.2, 'adult', 1], ['moth', 6, 2.2, 'adult', 1.1], ['moth', 9.4, 0.6, 'child', 0.9], ['snail', 13.4, 2, 'adult', 1], ['moth', 17, 0.4, 'adult', 1.1], ['moth', -17, 2.4, 'adult', 1.1]] as const).entries()) { folk.add(who, who === 'gill' ? 5 : 70 + i * 3, [x, 0, z], -Math.PI / 2 - 0.35, { kind, size, feel: 'happy', talk: i % 3 === 0, speed: 1 }); if (kind !== 'child' && i % 2 === 0) chair([x - 2.1, 2.9, z + 0.3], -Math.PI / 2) }
    return shot(scene, lens(30, [0, 5.4, 26], [0, 5.2, 0]), folk.roots(), (_, s) => folk.tick(s))
  } },
  'scarf-15b': { size: [1200, 900], share: 0.38, make: () => {
    const scene = lampHouse({ air: { ...INDOORS, sun: '#ffe0b0', power: 0.85, much: 0.7 }, open: [1, 1], pane: '#ffd9a0', table: false })
    const [me, small] = [grown().at(-7.6, 0, -4.6, 0.35).face('neutral', [-9, 7, -20]), little([-3.6, 0, -3.4], 1.0).face('curious', [-7.6, 6, -4])]
    scene.add(me.root, small.root)
    return shot(scene, lens(36, [-1.6, 5.6, 13], [-5.6, 5.4, -6]), [me.root, small.root], (_, s) => { me.live(s); small.live(s, { talk: true }) })
  } },
  'scarf-15c': { size: [1100, 900], share: 0.33, make: () => {
    const { scene } = stage({ ...PALE, disc: undefined, shade: 120 })
    hills(scene, '#8a7ab0', (x, z) => Math.max(0, -z - 6) * 0.22 + 2 * Math.sin(x / 20), [[2, 20], [0, 4], [6, -14], [-4, -34], [3, -52]], GRAVEL, 2)
    landing(scene, [3, 9.6, -57], { to: [-160, 190, -600], swing: 40, steep: 0.6, wide: 2.8, k: 1.3, on: false, strip: 'pale', left: [[0, 0.16], [0.2, 0.42]] })
    build(scene, (m) => { m.lamp(4.6, 0, 8, WARM); m.box(-4.6, 0, 14, 1, 14, 1, DARKWOOD, true).box(5.4, 0, 14, 1, 14, 1, DARKWOOD, true).box(0, 1.6, 14, 16, 1.4, 1, DARKWOOD, true) })
    return shot(scene, lens(40, [0.4, 6.6, 26], [0.4, 6.6, 0]), [], undefined, 400)
  } },
  'scarf-15d': { size: [900, 900], share: 0.25, make: () => {
    const scene = lampHouse({ air: { ...INDOORS, sun: '#ffe0b0', power: 0.95, much: 0.75 }, pane: '#ffd9a0', table: false, door: false })
    const me = grown().at(-9, 0, -4, Math.PI - 0.3).face('tired', [-5, 2, 4])
    scene.add(me.root)
    return shot(scene, lens(27, [-7.6, 5.2, 9], [-9, 5.0, -4]), [me.root], (_, s) => me.live(s))
  } },
  'scarf-15e': { size: [900, 800], share: 0.25, make: () => {
    const scene = lampHouse({ air: { ...INDOORS, sun: '#ffe0b0', power: 0.85, much: 0.7 }, pane: '#ffd9a0', table: false, door: false })
    const small = little([-6, -0.95, -1.6], Math.PI + 0.3).face('smug', [-8, 6, 2])
    scene.add(small.root)
    return shot(scene, lens(27, [-5.2, 2.6, 7.6], [-6, 1.3, -2]), [small.root], (_, s) => small.live(s))
  } },
  'scarf-15f': { size: [1500, 900], share: 0.5, make: () => {
    const scene = lampHouse({ air: SHUT, open: [0.02, 0.02], pane: '#fff2b0' })
    gold(scene)
    const me = grown().at(-9, 0, -4.6, 0)
    scene.add(me.root)
    me.hold({ side: -1, up: 1.7, out: 0.25 }, { side: 1, up: 1.7, out: 0.25 })
    return shot(scene, lens(38, [3.4, 8.6, 15], [-3.4, 4.2, -4]), [me.root], (_, s) => me.live(s))
  } },

  // 16. The door
  'scarf-16a': { size: [1000, 900], share: 0.3, make: () => {
    const scene = lampHouse({ air: { ...SHUT, power: 0.35, much: 0.45 }, open: [0.02, 0.02], pane: '#fff2b0', table: false })
    build(scene, (m) => m.shine(8, 0.02, -8.2, 5.4, 0.16, 0.2, '#fff2b0').shine(11.0, 0, -8.6, 0.12, 9.8, 0.12, '#fff2b0'))
    return shot(scene, lens(32, [6, 5.4, 13], [8, 5.2, -9]), [])
  } },
  'scarf-16b': { size: [1500, 1200], share: 0.45, make: () => {
    const { scene } = stage({ sky: ['#fffbe0', '#fffbe0'], sun: '#fff4c8', way: [0, 0.35, -1], power: 0.6, over: '#8a7a9a', under: '#5a4a6a', much: 0.42, shade: 40 })
    build(scene, (m) => { m.box(-13, 0, 0, 18, 24, 1.4, '#4a3a5e', true).box(13, 0, 0, 18, 24, 1.4, '#4a3a5e', true).box(0, 13, 0, 8, 11, 1.4, '#4a3a5e', true).box(-4.2, 0, 0.6, 0.6, 13, 0.6, INK, true).box(4.2, 0, 0.6, 0.6, 13, 0.6, INK, true).box(0, 12.7, 0.6, 9, 0.6, 0.6, INK, true).box(0, -0.5, 10, 60, 0.5, 24, '#5a4060', true) })
    const sun = new T.Mesh(new T.CircleGeometry(5.6, 48), flat('#fff2a0'))
    sun.position.set(0.3, 6.6, -14)
    const fan = new T.Mesh(new T.ShapeGeometry(new T.Shape([[-4, 0], [4, 0], [9, -18], [-9, -18]].map(([x, y]) => new T.Vector2(x, y)))), flat('#ffe98a', 0.9))
    fan.rotation.x = -Math.PI / 2
    fan.position.set(0, 0.03, 0.8)
    scene.add(sun, fan)
    const dad = turned(old().at(0.2, 0, -1.6), -0.24, Math.PI).hold({ side: 1, up: 1.0, out: 0.1 }).face('tired')
    const pole = POLE(scene, 11)
    build(dad.root, (m) => hat(m, 0, 5.35, -0.05))
    scene.add(dad.root)
    const p = shot(scene, lens(38, [0, 5.4, 19], [0, 6.2, 0]), [dad.root, pole], (_, s) => { dad.live(s); carry(pole, dad.hand(1), [0, 1, 0]) })
    // the sun is behind him, and that is all one sees
    dad.root.traverse((o) => { if (o instanceof T.Mesh && !(o.material instanceof T.MeshBasicMaterial)) o.material = flat('#4a4466') })
    return p
  } },
  'scarf-16c': { size: [900, 1000], share: 0.24, make: () => {
    const { scene } = stage({ ...SHUT, sky: ['#ffe9a0', '#ffe9a0'], way: [0.7, 0.8, 0.5], power: 0.95, much: 0.8 })
    const dad = turned(old().at(0, 0, 0), -0.12, Math.PI - 0.25).face('tired', [3, 4.2, 12])
    build(dad.root, (m) => hat(m, 0, 5.35, -0.05))
    scene.add(dad.root)
    return shot(scene, lens(24, [0.6, 4.6, 13], [0, 4.6, 0]), [dad.root], (_, s) => dad.live(s, { talk: true }))
  } },
  'scarf-16d': { size: [1200, 950], share: 0.33, make: () => {
    const scene = lampHouse({ air: SHUT, open: [0.02, 0.02], table: false })
    const [me, dad] = [grown().at(8.6, 0, -6.0, 0.25).face('neutral').hold({ side: 1, up: 1.4, out: 0.1 }, { side: -1, up: 1.3, out: 0.1 }), turned(old().at(2.6, 0, -3.4), -0.16, Math.PI - 0.6).face('surprised', [8, 5, -5])]
    build(dad.root, (m) => hat(m, 0, 5.35, -0.05))
    scene.add(me.root, dad.root)
    return shot(scene, lens(32, [5.6, 5.4, 14], [5.6, 4.7, -5]), [me.root, dad.root], (_, s) => { me.live(s); dad.live(s) })
  } },
  'scarf-16e': { size: [1300, 900], share: 0.4, make: () => {
    const scene = lampHouse({ air: SHUT, open: [0.02, 0.02], pane: '#fff2b0' })
    gold(scene)
    const dad = turned(old().at(3.6, 0, -4.4), -0.18, Math.PI + 0.35).face('neutral', [-1, 2.6, 0.6])
    build(dad.root, (m) => hat(m, 0, 5.35, -0.05))
    scene.add(dad.root)
    return shot(scene, lens(37, [1.6, 8.6, 15.5], [-2.2, 4.9, -2.6]), [dad.root], (_, s) => dad.live(s))
  } },
  'scarf-16f': { size: [1300, 900], share: 0.4, make: () => {
    const scene = lampHouse({ air: SHUT, open: [0.02, 0.02], pane: '#fff2b0' })
    gold(scene)
    build(scene, (m) => hat(m, 1.6, TABLE + 0.04, -1.5))
    const h = grab(scene, { pose: 'pinch', on: [3.2, TABLE + 0.16, -1.35], along: [0.1, 0, 1], to: [-0.9, -0.35, 0], palm: [-0.2, -0.95, 0], side: -1, from: [7.6, TABLE + 3.2, -2.4], size: 0.95, colors: ['#c4b2a4', '#77809a', '#5f6880'] })
    return shot(scene, lens(38, [2.2, 10.4, 9.6], [-0.4, TABLE + 0.9, -2.2]), [h])
  } },

  // 17. Together
  'scarf-17a': { size: [1500, 950], share: 0.5, make: () => {
    const scene = lampHouse({ air: { ...SHUT, sky: ['#7a4a42', '#7a4a42'] }, open: [0.02, 0.02] })
    build(scene, (m) => { hat(m, 0.4, TABLE + 0.02, 0.35); bowl(m, -3.2, TABLE, 1.5); bowl(m, 3.6, TABLE, -1.6); bowl(m, 5.0, TABLE, 1.3) })
    const [mine, his] = [new Wool(0.62, [false, false]), new Wool(0.62, [false, true])]
    scene.add(mine.root, his.root)
    mine.set([v([-6.6, 0.6, 2.3]), v([-6.55, TABLE + 0.1, 2.2]), v([-4.4, TABLE + 0.1, -0.4]), v([-1.6, TABLE + 0.1, -1.7]), v([1.4, TABLE + 0.1, -1.0])], way(0.4, 0, 1))
    his.set([v([2.6, TABLE + 0.1, 0.8]), v([3.2, TABLE + 0.16, 0.9]), v([3.8, TABLE + 0.1, 1.1])], way(0.2, 0, 1))
    const small = turned(little([-5.6, -0.9, 3.9]), 0, 0.7)
    scene.add(small.root)
    return shot(scene, lens(36, [0, 16.5, 6.6], [0, 0, 0.4]), [mine.root, his.root, small.root], (_, s) => small.live(s))
  } },
  ...Object.fromEntries(([['b', 0], ['c', 0.4]] as const).map(([n, up]) => [`scarf-17${n}`, { size: [950, 850], share: 0.25, make: () => {
    const scene = lampHouse({ air: SHUT, open: [0.02, 0.02] })
    const run = soft(scene, (c) => c.add(worm([[-6, TABLE + 0.12, 0.2], [-2.6, TABLE + 0.12, 0.6], [-0.4, TABLE + 0.3 + up * 0.5, 0.4], [0.7 + up, TABLE + 0.5 + up, 0.4], [1.8 + up, TABLE + 0.2, 0.7]], [0.5, 0.42, 0.3, 0.18, 0.4], { sides: 14, steps: 50, flat: 0.5 }), paint(RED)), [0, 0, 0], 1)
    const h = grab(scene, { pose: 'hold', on: [0.55 + up, TABLE + 0.48 + up, 0.4], along: [-1, -0.1, 0], palm: [0, -0.7, 0.7], to: [-0.1, 0.4, 0.9], side: -1, from: [4.6 + up, TABLE + 2.6, -3.4], size: 1.05, colors: ['#c4b2a4', '#77809a', '#5f6880'] })
    return shot(scene, lens(28, [0.4, 8.6, 9], [0.2, TABLE + 0.4, 0.2]), [run, h])
  } } as Panel])),
  'scarf-17d': { size: [1100, 950], share: 0.33, make: () => clutch(true, true) },
  'scarf-17e': { size: [1400, 900], share: 0.42, make: () => {
    const scene = lampHouse({ air: SHUT, open: [0.02, 0.02] })
    const dad = turned(leafy('#c4b2a4', '#77809a', 'old', 1.06).at(4.2, 0, -4.6), -0.3, Math.PI + 0.3).face('annoyed', [-3, 0.6, 3])
    const small = little([-3.2, -0.9, 1.2], Math.PI - 0.3).face('smug', [2, 5, 4])
    small.clasp({ side: 1, on: [0.8, 3.86, -1.12], along: [-1, 0, 0], size: 0.58, out: 0.5 }, { side: -1, on: [-0.8, 3.86, -1.12], along: [-1, 0, 0], size: 0.58, out: 0.5 })
    const w = new Wool(0.55, [false, false])
    build(scene, (m) => { hat(m, 0.4, TABLE + 0.02, 0.35); bowl(m, 4.2, TABLE, -1.2); bowl(m, -2.6, TABLE, -1.4) })
    scene.add(dad.root, small.root, w.root)
    return shot(scene, lens(34, [0.4, 5.2, 16], [0.2, 3.4, 0]), [dad.root, small.root, w.root], (_, s) => { dad.live(s, { talk: true }); small.live(s); const [p, q, m] = [small.spot([-0.8, 3.86, -1.12]), small.spot([0.8, 3.86, -1.12]), small.spot([0, 3.96, -1.08])]; w.set([v([2.4, TABLE + 0.1, 0.4]), v([-0.2, TABLE + 0.1, 1.6]), v([-0.9, TABLE - 0.1, 3.3]), v([-0.8, 1.7, 3.3]), v([-1.3, 1.0, 3.0]), p, m, q, small.spot([1.2, 3.0, -1.1]), small.spot([1.2, 1.6, -1.0])], (u) => u < 0.32 ? v([0.3, 0, 1]) : u < 0.62 ? v([1, 0.2, 0]).lerp(v([0, 1, 0]), Math.max(0, (u - 0.5) / 0.12)) : v([0, 1, 0]), [p, m, q]) })
  } },
  'scarf-17f': { size: [1920, 1000], share: 1, seconds: 4, make: () => {
    const { scene } = stage({ sky: ['#6ab4d8', '#8cc8dc', '#b4dcd8', '#dcecc8', '#ffeeb0', '#ffe07a'], sun: '#fff0c0', way: [0.1, 0.5, -1], power: 0.85, over: '#fff8e8', under: '#b0889a', much: 0.8, shade: 90 })
    const sea = new T.Mesh(new T.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), lit('#e8a878'))
    sea.position.y = -2
    const sun = new T.Mesh(new T.CircleGeometry(30, 60), flat('#fffbe4'))
    sun.position.set(0, 33, -400)
    scene.add(sea, sun)
    build(scene, (m) => {
      TILES(m, '#c09aa0', '#cca6aa', 160, 120)
      for (const k of [-1, 1]) m.each(6, (i) => {
        const [z, h, c] = [34 - i * 13, 13 + ((i * 7 + (k + 1)) % 6), ['#a084b4', '#8a72a8', '#b494bc'][i % 3]]
        m.box(k * 20, 0, z, 12, h, 12, c, true).box(k * 20, h, z, 13.4, 1.2, 13, '#5a4a80', true)
        // everybody has left their doors open, and their windows
        if (k < 0 && i === 2) return
        m.box(k * 13.9, 0, z, 0.3, 7, 3.4, '#3a2f52', true).box(k * 13.2, 0, z + 2.6, 1.6, 6.8, 0.25, ['#3f64a8', '#c2703a', '#4f8a6a'][i % 3], true).box(k * 13.9, 8, z - 3, 0.3, 3, 2.6, '#3a2f52', true)
      })
      // and one hasn't
      m.box(-13.9, 0, 8 - 0, 0.4, 7, 3.4, '#3f64a8', true).orb(-13.6, 3.4, 9.2, 0.24, GOLD).box(-13.8, 4.4, 3.6, 0.5, 4.4, 1.8, '#c2703a', true).box(-13.8, 4.4, 1.7, 0.5, 4.4, 1.8, '#c2703a', true).each(8, (i) => m.box(-13.5, 4.9 + (i % 4) * 0.95, i < 4 ? 3.6 : 1.7, 0.14, 0.34, 1.4, '#a3562c', true))
      m.can(-11, 0, 11.4, 0.34, 9, DARKWOOD, 0.26, 10).box(-11, 9, 11.4, 2.2, 2.6, 2.2, INK, true).shine(-11, 9.4, 11.4, 2.36, 1.8, 2.36, '#ffc93c').box(-11, 11.6, 11.4, 2.6, 0.3, 2.6, INK, true)
    })
    const folk = cast(scene)
    for (let i = 0; i < 26; i++) folk.add(['moth', 'moth', 'toad', 'moth', 'beetle', 'moth', 'snail'][i % 7], 100 + i * 3, [-12.5 + (i % 13) * 2.1 + (i > 12 ? 1 : 0), 0, -36 + (i > 12 ? 3.4 : 0)], 0, { kind: i % 5 === 1 ? 'child' : 'adult' })
    const camera = lens(40, [2.4, 9, 40], [-1.4, 7, -10])
    const glow = halo(scene, [-11, 10.4, 12.8], 3.4, '#ffb040', 0.35)
    const flame = build(scene, (m) => m.glow(0, 0, 0, 0.5, '#fff6c8', 1.6), [-11, 10.2, 12.7])
    return shot(scene, camera, folk.roots(), (t, s) => { folk.tick(s); flame.scale.set(1, 1 + 0.16 * Math.sin(t * Math.PI * 2) + 0.08 * Math.sin(t * Math.PI * 5), 1); glow(camera) }, 420)
  } },
}

/** What comes in between the shutters: one line of it, over the table and the floor. */
/** The sun comes in between the shutters, low, and lies across the table. The gap is at x -9 and z -8. */
const gold = (scene: T.Object3D) => {
  const sheet = (p: V[], color: string, much: number, order = 4) => { const g = new T.BufferGeometry().setFromPoints(p.map(v)); g.setIndex(p.slice(2).flatMap((_, i) => [0, i + 1, i + 2])); const o = new T.Mesh(g, flat(color, much)); o.renderOrder = order; scene.add(o) }
  build(scene, (m) => m.shine(-9, 4.3, -7.86, 0.3, 7.0, 0.3, '#fffbe0'))
  const on = (x: number, side = 0): V => [x, TABLE + 0.03, -8 + (x + 9) * 0.6 + side]
  sheet([on(-0.95, -0.02), on(6.4, -0.3), on(6.4, 0.3), on(-0.95, 0.22)], '#ffe45e', 1)
  sheet([[-9, 4.4, -7.7], [-9, 11.2, -7.7], on(6.4), on(-0.95)], '#ffe98a', 0.3)
}
const hillsBehind = (scene: T.Object3D) => build(scene, (m) => m.each(7, (i) => m.orb(-60 + i * 20, 0, -80 - (i % 3) * 16, 16 + (i % 2) * 7, '#4f8f52', 0.4)))
/** Nim's hands on the wool: six years old, or grown. open: they let go. */
function clutch(old: boolean, open = false): Printed {
  const { scene } = stage({ ...PIT, sky: old ? ['#5a3d62', '#5a3d62'] : ['#241c50', '#241c50'], disc: undefined, way: [-0.3, 0.9, 0.8], power: 1, much: 0.72 })
  // wool, gathered where somebody holds it
  const [run, thick]: [V[], number[]] = open ? [[[-8, 1.0, 0], [-4, 0.3, 0.2], [-1, -0.7, 0.4], [1.6, -1.4, 0.7]], [0.62, 0.7, 0.6, 0.55]] : [[[-8, 1.7, 0], [-4, 1.0, 0], [-0.95, 0.5, 0], [0.95, 0.1, 0], [2.6, -1.2, 0.2], [3.1, -4.4, 0.3]], [0.7, 0.66, 0.24, 0.26, 0.6, 0.7]]
  const w = soft(scene, (c) => c.add(worm(run, thick, { sides: 16, steps: 60 }), paint(RED)), [0, 0, 0], 1)
  const size = old ? 1.7 : 1.4
  const colors: Dressed = old ? ['#e2c29a', '#5a4a78', '#43366a'] : HERS
  const hs = open
    ? [hand(scene, { pose: 'open', at: [3.1, -3.0, 0.4], to: [-0.75, 0.75, -0.1], palm: [-0.3, 0.3, 1], side: -1, from: [6.4, -6.6, 0.8], size, colors })]
    : ([-1, 1] as const).map((k) => grab(scene, { pose: 'hold', on: [k * 0.95, 0.3 - k * 0.2, 0], along: [1, -0.2, 0], palm: [0, 0.3, 1], to: [0, 1, 0], side: k, from: [k * 4.2, -5, 1.6], size, colors, ...(old ? {} : { rolled: 0.98 }) }))
  return shot(scene, lens(33, [0, 0.6, 14], [0, -0.7, 0]), [w, ...hs])
}
/** Who keeps the list: long ears that have come down, a cardigan, and a paper. */
function orlind(scene: T.Object3D, at: V, turn: number, size = 1.02) {
  const o = stranger(ORLIND, { species: 'elf', size, kind: 'adult' })
  o.root.position.set(...at)
  o.root.rotation.y = turn
  o.root.traverse((m) => { if (m instanceof T.Mesh) m.castShadow = m.receiveShadow = true })
  o.feel('worried')
  scene.add(o.root)
  return o
}
const ORLIND = 1
export { clutch, grown, hat, lampHouse, little, old, oil, orlind, PALE, SHUT, stoop, bowl, crumbs, TABLE }
