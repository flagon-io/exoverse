/**
 * The pictures of "Scenery". The script is docs/comics/the-nine.md, and what is said is in content/comics/scenery/issue.json. Whoever goes
 * along with him is an elevator, see car.ts, and whoever it is about has a wheel, see fairway.ts.
 */
import * as T from 'three'
import type { Mark } from '@/scene/kit/marks'
import { ball, paint, worm } from '@/scene/people/species/kit'
import { dice } from '@/rules/base/rough'
import { cast, floor as ground, hills } from './ages'
import { bette } from './bette'
import { buttons, car, inside, under } from './car'
import { fairway, HIS_SLEEVE, inLedger, ledger, type Line, type Look, wheel } from './fairway'
import { type Dressed, grab, hand, soft } from './hands'
import type { Printed } from './print'
import { cottage, door } from './quick'
import { type Air, build, flat, halo, lens, near, type Panel, portal, settle, stage, v } from './scarf'
import type { V } from './studio'

const [INK, CREAM, RED, WOOD, DARKWOOD, BRASS, STONE, WHITE, WARM] = ['#2b2438', '#fff6e0', '#d8352f', '#b9824c', '#6d4634', '#e0a93a', '#b9b0a4', '#ffffff', '#ffd98a']
const AUTUMN: Air = { sky: ['#4a9cc0', '#78b8c8', '#a8d0c4', '#d4dfb4', '#f4e4a4', '#ffe9b0'], sun: '#ffe9b8', way: [-0.5, 0.75, 0.6], power: 1, over: '#fff2dc', under: '#c08a5a', much: 0.78, shade: 60 }
const LATE: Air = { sky: ['#5a3f7e', '#824a86', '#b85c80', '#e07c68', '#f8a85a', '#ffcf6a', '#ffe48a'], sun: '#ffc27a', way: [0.05, 0.2, -1], power: 1.15, over: '#d4b4ff', under: '#a0605a', much: 0.72, disc: '#fff2c0', shade: 70 }
const NIGHT: Air = { sky: ['#141a48', '#1b2356', '#253268', '#34427e', '#4a5894'], sun: '#a9b8ff', way: [0.4, 0.7, 0.5], power: 0.6, over: '#9aa6ff', under: '#4a3a70', much: 0.62, stars: 170, shade: 60 }
export const RAIN: Air = { sky: ['#4c5a78', '#5a6a88', '#6c7d98', '#8292a8', '#9aa8b4'], sun: '#d4e0f0', way: [-0.4, 0.8, 0.5], power: 0.55, over: '#c4d0e8', under: '#6a5a62', much: 0.75, shade: 60 }
const HALL: Air = { sky: ['#fff0c8', '#fff0c8'], sun: '#fff0cc', way: [-0.5, 0.85, 0.8], power: 0.85, over: '#fffaf0', under: '#d89a8a', much: 0.82, shade: 44 }
const CABIN: Air = { sky: ['#5a3f50', '#5a3f50'], sun: '#ffe2ac', way: [-0.35, 0.9, 0.9], power: 0.62, over: '#ffeed0', under: '#8a5a5a', much: 0.72, shade: 20 }
const LEAVES = ['#e8842c', '#f0a83a', '#d8552f', '#f4c04a']

// ---------- what is along the way ----------
const tree = (m: Mark, x: number, z: number, k = 1, i = 0) => m.can(x, -0.3, z, 0.7 * k, 7 * k, DARKWOOD, 0.45 * k, 9).orb(x, 9 * k, z, 3.6 * k, LEAVES[i % 4], 0.9).orb(x - 2.4 * k, 7.6 * k, z + 0.7 * k, 2.3 * k, LEAVES[(i + 1) % 4], 0.9).orb(x + 2.5 * k, 8 * k, z + 0.4 * k, 2.4 * k, LEAVES[(i + 2) % 4], 0.9)
const bare = (m: Mark, x: number, z: number, k = 1) => m.can(x, -0.3, z, 0.7 * k, 7 * k, '#4a3048', 0.45 * k, 9).each(6, (i) => m.bar([x, (5 + i * 0.4) * k, z], [x + Math.cos(i * 2.4) * 3.4 * k, (9 + i * 0.7) * k, z + Math.sin(i * 2.4) * 1.6 * k], 0.26 * k, '#4a3048'))
const litter = (scene: T.Object3D, seed: number, wide = 60, deep = 40, many = 90) => { const roll = dice(seed); build(scene, (m) => m.each(many, (i) => m.box((roll() - 0.5) * wide, 0.04, (roll() - 0.5) * deep, 0.3 + roll() * 0.3, 0.05, 0.3, LEAVES[i % 4], true))) }
/** Flat land with a very wide road on it, from the left to the right unless it is turned. Its middle is at z 0. */
function road(air: Air, { turn = 0, land = '#c9a04a', way = '#f4dca8', wide = 15 } = {}) {
  const { scene, light } = stage(air)
  ground(scene, land)
  const g = build(scene, (m) => { m.box(0, 0.01, 0, 1200, 0.05, wide + 1, INK, true).box(0, 0.03, 0, 1200, 0.06, wide, way, true); for (const k of [-1, 1]) m.each(60, (i) => m.box(-300 + i * 10, 0.08, k * wide * 0.2, 4, 0.03, 0.18, '#e0bf86', true)) })
  g.rotation.y = turn
  return { scene, light }
}
/** It comes down in flat strokes, all of them the same way. */
export const rain = (scene: T.Object3D, seed: number, { many = 170, wide = 44, high = 26, from = -10, to = 12, color = '#c9dcf4' } = {}) => { const roll = dice(seed); const g = near(scene, (m) => m.each(many, () => { const [x, y, z, l] = [(roll() - 0.5) * wide, roll() * high, from + roll() * (to - from), 1 + roll() * 1.6]; m.bar([x, y, z], [x - l * 0.22, y + l, z], 0.045, color) })); return g }
export const puddles = (scene: T.Object3D, all: [number, number, number][], color = '#8fa6c8') => { for (const [x, z, r] of all) { const o = new T.Mesh(new T.CircleGeometry(r, 36).rotateX(-Math.PI / 2).scale(1.7, 1, 1), flat(color)); o.position.set(x, 0.13, z); scene.add(o); const s = new T.Mesh(new T.CircleGeometry(r * 0.3, 20).rotateX(-Math.PI / 2).scale(2.2, 1, 0.5), flat('#e4eef8')); s.position.set(x - r * 0.5, 0.15, z - r * 0.2); scene.add(s) } }
/** One picture: who is in it, who lives, and what else goes on. */
export const shot = (scene: T.Scene, camera: T.PerspectiveCamera, who: T.Object3D[], live: { tick: (s: number, speed: number, talk: boolean) => void }[] = [], more?: (t: number, s: number) => void, extra: Partial<Printed> = {}): Printed => {
  const tick = (t: number, s: number) => { for (const a of live) a.tick(s, 0, false); more?.(t, s) }
  settle((s) => tick(0, s))
  return { scene, camera, reach: 260, who, tick, ...extra }
}

// ---------- small things ----------
/** A flame, flat, turned to whoever looks. */
export function flame(scene: T.Object3D, at: V, k = 1) {
  const g = new T.Group()
  g.position.set(...at)
  g.scale.setScalar(k)
  for (const [i, [w, h, c]] of ([[0.62, 2.3, '#ff7a2a'], [0.42, 1.55, '#ffb52e'], [0.22, 0.85, '#fff2b0']] as const).entries()) {
    const o = new T.Shape()
    o.moveTo(0, 0)
    o.bezierCurveTo(-w * 1.5, 0, -w * 1.35, h * 0.42, -w * 0.55, h * 0.66)
    o.bezierCurveTo(-w * 0.5, h * 0.5, -w * 0.3, h * 0.5, -w * 0.22, h * 0.56)
    o.bezierCurveTo(-w * 0.3, h * 0.8, w * 0.05, h * 0.9, w * 0.2, h)
    o.bezierCurveTo(w * 0.2, h * 0.72, w * 1.7, h * 0.4, w * 0.9, h * 0.12)
    o.bezierCurveTo(w * 0.7, 0.02, w * 0.3, 0, 0, 0)
    const m = new T.Mesh(new T.ShapeGeometry(o, 14), flat(c))
    m.position.z = i * 0.06
    m.scale.x = i === 1 ? -1 : 1
    if (i === 1) (m.material as T.Material).side = T.DoubleSide
    g.add(m)
  }
  scene.add(g)
  return g
}
/** One half of a lump of blue glass, rough all around and straight where it broke. Whatever goes into the one comes out of the other, so one can look through it. right: the half whose broken side is on the left. */
function half(scene: T.Object3D, at: V, k = 1, { right = false, turn = 0, lean = 0, view = '' as '' | 'homes' | 'muster' } = {}) {
  const s = right ? -1 : 1
  const way = (p: [number, number][]) => p.map(([x, y]): [number, number] => [x * s, y])
  const g = build(scene, (m) => {
    m.cut(way([[-0.95, 0], [0.72, 0], [0.86, 0.62], [0.74, 1.12], [0.9, 1.7], [0.2, 1.9], [-0.62, 1.6], [-1.16, 0.74]]), 0, 0.9, '#3f97ff')
    if (!view) m.cut(way([[-0.72, 0.2], [0.1, 0.24], [-0.06, 1.3], [-0.5, 1.2], [-0.92, 0.72]]), 0.47, 0.04, '#8fd0ff').cut(way([[0.3, 0.5], [0.58, 0.34], [0.56, 1.3], [0.32, 1.46]]), 0.47, 0.04, '#d6f0ff')
    if (view) m.cut(way([[-0.8, 0.14], [0.6, 0.14], [0.7, 0.64], [0.6, 1.1], [0.72, 1.52], [0.16, 1.7], [-0.52, 1.44], [-0.98, 0.72]]), 0.47, 0.04, view === 'homes' ? '#a8dcff' : '#5a8fe0')
    if (view === 'homes') for (const [x, y, w] of [[-0.5, 0.62, 0.3], [-0.02, 0.74, 0.32], [0.4, 0.6, 0.26], [-0.34, 0.22, 0.36], [0.24, 0.2, 0.4]]) { const X = x * s; m.box(X, y, 0.52, w, w * 0.8, 0.05, '#ffe2b0', true).cut([[X - w * 0.68, y + w * 0.8], [X + w * 0.68, y + w * 0.8], [X, y + w * 1.45]], 0.54, 0.06, '#c8483a').shine(X, y + w * 0.2, 0.56, w * 0.36, w * 0.4, 0.02, '#ffb020') }
    // as many as fit, all of them the same, and all of them on their way here
    if (view === 'muster') for (const [y, n, w] of [[1.12, 5, 0.17], [0.78, 5, 0.21], [0.36, 5, 0.26]]) m.each(n, (i) => { const X = (i - (n - 1) / 2) * w * 1.22 - 0.1 * s; m.box(X, y - 0.2, 0.52 + (1.2 - y) * 0.06, w * 0.86, w * 1.5, 0.04, '#141a40', true).orb(X, y + w * 0.75, 0.54 + (1.2 - y) * 0.06, w * 0.4, '#141a40', 1, 0.3).bar([X + w * 0.45, y - 0.16, 0.56], [X + w * 0.45, y + w * 1.75, 0.56], w * 0.1, '#141a40') })
  }, at, turn)
  g.rotation.z = lean
  g.scale.setScalar(k)
  return g
}
/** His watch. at: the time, in hours. It lies flat, unless it is turned. */
export const watch = (scene: T.Object3D, at: V, r: number, time: number) => build(scene, (m) => {
  const round = (k: number) => Array.from({ length: 40 }, (_, i): [number, number] => [Math.cos((i / 40) * 6.2832) * r * k, Math.sin((i / 40) * 6.2832) * r * k])
  m.cut(round(1.14), 0, 0.3 * r, BRASS).cut(round(0.98), 0.16 * r, 0.08 * r, '#fffaf0').can(0, r * 1.12, 0, 0.16 * r, 0.26 * r, BRASS).arch(0, r * 1.52, 0, 0.2 * r, 0.05 * r, BRASS, 0, 1)
  m.each(12, (i) => { const a = (i / 12) * Math.PI * 2; m.bar([Math.sin(a) * r * 0.78, Math.cos(a) * r * 0.78, 0.22 * r], [Math.sin(a) * r * 0.9, Math.cos(a) * r * 0.9, 0.22 * r], r * (i % 3 ? 0.035 : 0.075), INK) })
  const [h, l] = [(time / 12) * Math.PI * 2, (time % 1) * Math.PI * 2]
  m.bar([0, 0, 0.26 * r], [Math.sin(h) * r * 0.48, Math.cos(h) * r * 0.48, 0.26 * r], r * 0.1, INK).bar([0, 0, 0.3 * r], [Math.sin(l) * r * 0.74, Math.cos(l) * r * 0.74, 0.3 * r], r * 0.06, RED).orb(0, 0, 0.3 * r, r * 0.08, INK)
}, at)
/** Tears, on his own cheeks. */
const tears = (who: T.Object3D) => build(who, (m) => { for (const [x, y, r] of [[-0.3, 8.22, 0.085], [-0.36, 7.98, 0.11], [0.3, 8.2, 0.09], [0.35, 7.9, 0.12]]) m.orb(x, y, -0.68 + Math.abs(x) * 0.16, r, '#a6e4ff', 1.4) })
/** Half a loaf, with its soft side at the end. It lies along x, on y 0, and is cut on the right. */
const bread = (scene: T.Object3D, at: V, turn: number, k = 1) => {
  const g = soft(scene, (c) => {
    const half = (r: number, x: number) => new T.CircleGeometry(r, 30).rotateY(Math.PI / 2).scale(1, 0.62, 0.72).translate(x, 0.6, 0)
    c.add([new T.CapsuleGeometry(1, 1.4, 12, 26).rotateZ(Math.PI / 2).scale(1, 0.62, 0.72).translate(-0.7, 0.6, 0)].map((o) => { const p = o.getAttribute('position'); for (let i = 0; i < p.count; i++) { p.setX(i, Math.min(p.getX(i), 0.7)); p.setY(i, Math.max(p.getY(i), 0.1)) } o.computeVertexNormals(); return o }), paint('#c98a3e'))
    c.add([half(0.99, 0.705)], paint('#a8682c')).add([half(0.86, 0.72)], paint('#f8e2b0'))
    for (const [y, z, r] of [[0.8, 0.2, 0.07], [0.5, -0.25, 0.09], [0.42, 0.28, 0.06], [0.85, -0.18, 0.05]] as const) c.add([new T.CircleGeometry(r, 10).rotateY(Math.PI / 2).translate(0.735, y, z)], paint('#e2bf80'))
    // it was cut open before it went into the oven, as loaves are
    for (const x of [-1.5, -0.85, -0.2]) c.add(worm([[x - 0.16, 1.02, 0.44], [x, 1.21, 0.1], [x + 0.2, 1.16, -0.34]], [0.03, 0.1, 0.03], { sides: 8, flat: 0.5 }), paint('#f0cf8c'))
  }, at, k)
  g.rotation.y = turn
  return g
}

// ---------- his book ----------
const FIRST: Line[] = [['Nethering', 'the Muster', '1', '214'], ['Hollin', 'the Muster', '4', '96'], ['Oriel', 'the Muster', '6', '187'], ['Upper Turning', 'the Muster', '2', '340']]
const BEFORE: Line[] = [['Sump', 'the Muster', '12', '41'], ['Loam', 'the Muster', '7', '870'], ['Umbra', 'They said no.', '', 'Ask again']]
const LAST = (many: string): Line[] => [['Middling', 'the Muster', '9', many]]
/** The book from above, by lamplight or by day. */
function book(lines: Line[], air: Partial<Air> = {}, land = '#7a9a4a', how: { blank?: number } = {}) {
  const { scene } = stage({ sky: [land, land], sun: '#fff0cc', way: [-0.55, 0.85, 0.5], power: 0.75, over: '#fffaf0', under: '#d8b878', much: 0.84, shade: 18, ...air })
  ground(scene, land, -0.05)
  return { scene, book: ledger(scene, [0, 0, 0], lines, how) }
}
const MOON: Partial<Air> = { sun: '#ffd9a0', power: 0.6, over: '#b4b8ff', under: '#6a5a8a', much: 0.62 }

// ---------- in there ----------
/** Him, in an elevator. All that changes is he. */
function cabin(how: Look & { at?: V; turn?: number }, { from = [0, 8.6, 14.6] as V, to = [0, 6.6, -1] as V, fov = 42, night = false, glows = 1 } = {}, more?: (scene: T.Scene, who: ReturnType<typeof fairway>) => T.Object3D[]): Printed {
  const { scene } = stage(night ? { ...CABIN, sun: '#ffc890', power: 0.4, over: '#c4b4e8', much: 0.58 } : CABIN)
  build(scene, (m) => { inside(m, { night }); m.box(-3.95, 4.9, -2.6, 1.9, 0.18, 1.2, BRASS, true).box(-3.95, 4.3, -2.9, 0.3, 0.6, 0.6, BRASS, true) })
  build(scene, (m) => buttons(m, 4.0, 2.2, -3.1, 0.62))
  const { at = [0.3, 0, 0.6], turn = Math.PI, ...rest } = how
  const g = fairway(scene, at, turn, { wheel: [-0.95, 0, -2.5], left: [-0.95, 4.6, -1.35], ...rest })
  // a small lamp, as there is one in every elevator that has the time for it
  build(scene, (m) => m.can(-3.95, 5.08, -2.6, 0.55, 0.26, BRASS, 0.42, 20).glow(-3.95, 5.95, -2.6, 0.62, '#fff0b8').can(-3.95, 6.6, -2.6, 0.5, 0.22, BRASS, 0.16, 20))
  const ring = halo(scene, [-3.95, 5.95, -2.4], 1.4 * Math.min(1.3, glows), '#ffd060', 0.24)
  const lamp = new T.PointLight('#ffc860', 11 * glows, 8, 1.5)
  lamp.position.set(-3.95, 6.1, -1.6)
  scene.add(lamp)
  const also = more?.(scene, g) ?? []
  const camera = lens(fov, from, to)
  return shot(scene, camera, [g.root, ...also], [g.alien], () => ring(camera))
}

// ---------- Middling ----------
const WALLS = ['#f4d8a0', '#e8b088', '#d8c8a0', '#f0c8a8', '#dcd0b0']
const ROOFS = ['#b8503a', '#8a5a4a', '#a8643a', '#7a4a52', '#c0683a']
const street = (scene: T.Object3D, { lit = [] as boolean[], night = false, empty = false } = {}) => { for (let i = 0; i < 6; i++) { const [x, z] = [-50 + i * 20, -24 - (i % 2) * 3]; build(scene, (m) => { cottage(m, night ? '#6d6a98' : empty ? ['#c8b494', '#b89a94', '#a8a090', '#c0a89c', '#b0a898'][i % 5] : WALLS[i % 5], night ? '#3f3d6a' : empty ? WHITE : ROOFS[i % 5], empty); if (lit[i]) m.shine(3, 2.95, 5.42, 2.7, 2.3, 0.2, WARM); else if (night) m.box(3, 2.95, 5.42, 2.7, 2.3, 0.2, '#2c2f5a', true) }, [x, 0, z]) } }
/** Who lives there: badgers mostly, and a few who came by once, and stayed. */
const KIND = ['burrower', 'burrower', 'goblin', 'burrower', 'toad', 'burrower', 'fur', 'goblin']
/** Fifty-eight of them at the table, and he. One can count. empty: the same spot in the winter, and nobody. */
function supper(empty = false): Printed {
  const { scene } = stage(empty ? { ...RAIN, sky: ['#6c7a9c', '#8b99b4', '#b2bccc', '#d4d8dc', '#eceae4'], way: [-0.55, 0.7, 0.55], power: 0.8, shade: 62 } : { ...AUTUMN, way: [-0.55, 0.7, 0.55], shade: 62 })
  ground(scene, empty ? '#e6ecf6' : '#8fae5a')
  build(scene, (m) => m.box(0, 0.02, 3, 170, 0.06, 40, empty ? '#f6f9fe' : '#ecd09a', true))
  street(scene, { empty })
  // what they had ordered. At the other end somebody has the other half
  door(scene, [0, 0, -15], { part: empty ? 1 : 0.9, w: 10, h: 13.4, wood: '#8a5a3c' })
  build(scene, (m) => { for (const [i, x] of [-43, -21, 24, 45].entries()) if (empty) bare(m, x, -13, 1.05); else tree(m, x, -13, 1.05, i); if (!empty) m.each(7, (i) => m.each(6, (j) => m.orb([-43, -21, 24, 45][i % 4] + Math.cos(j * 2 + i) * 3, 7 + ((i * 3 + j * 2) % 5) * 0.8, -11 + Math.sin(j * 2) * 0.8, 0.42, '#c0302a'))) })
  if (!empty) litter(scene, 7, 130, 40, 150)
  const [L, TOP] = [68, 3.3]
  build(scene, (m) => {
    m.box(0, TOP - 0.3, 0, L, 0.3, 5.4, '#fff6e4', true).box(0, TOP - 0.5, 0, L - 1, 0.2, 5, WOOD, true).each(12, (i) => { for (const z of [-2, 2]) m.box(-31 + i * 5.6, 0, z, 0.5, TOP - 0.4, 0.5, DARKWOOD, true) })
    for (const z of [-4.4, 4.5]) for (const k of [-1, 1]) m.box(k * 18.6, 1.3, z, 31, 0.35, 1.5, WOOD, true)
    // it has snowed on the plates
    if (empty) { const roll = dice(9); m.each(60, (i) => m.orb(-33 + i * 1.12, TOP + 0.02, (roll() - 0.5) * 4.6, 0.7 + roll() * 0.7, WHITE, 0.32)); for (const z of [-4.4, 4.5]) for (const k of [-1, 1]) m.box(k * 18.6, 1.65, z, 30.4, 0.26, 1.4, WHITE, true) }
    m.each(25, (i) => { const x = -32 + i * 2.66; for (const z of [-1.75, 1.75]) m.can(x, TOP, z, 0.78, 0.1, '#ffffff', 0.92, 18).can(x, TOP + 0.08, z, 0.55, 0.12, empty ? '#eef2fa' : ['#e8a03a', '#c8552f', '#d8c04a'][(i + (z > 0 ? 1 : 0)) % 3], 0.4, 12).orb(x, TOP + (empty ? 0.16 : -0.2), z, 0.5, WHITE, 0.4); if (i % 3 === 0) m.can(x + 1.2, TOP, 0, 0.8, 0.9, empty ? '#a88478' : '#c8553a', 1.0, 16).orb(x + 1.2, TOP + 0.9, 0, 0.8, empty ? WHITE : ['#f0b040', '#8aa84a'][i % 2], 0.5); if (i % 3 === 1) m.can(x + 1.1, TOP, 0.2, 0.3, 1.3, '#4a8a6a', 0.22, 10); if (i % 3 === 2) m.orb(x + 1.1, TOP + 0.3, 0, 0.85, empty ? WHITE : '#c98a3e', 0.55, 0.7) })
    // paper garlands from tree to tree
    m.each(46, (i, k) => { const [x, y] = [-43 + k * 88, 12.6 - Math.sin(((k * 4) % 1) * Math.PI) * 2.2]; m.cut([[x - 0.75, y], [x + 0.75, y], [x, y - 1.4]], -11, 0.1, empty ? ['#a86868', '#b8ac84', '#7c94a8', '#d8d8dc'][i % 4] : [RED, '#ffd23f', '#4a90b0', '#f4f0e0'][i % 4]) })
  })
  const camera = lens(36.5, [0, 26, 61], [0, 3.4, -1.5])
  if (empty) {
    // it hangs where it hung then
    const e = car(scene, [-27, 0.9, 10], 0.6, { size: 0.72, floor: '0', lamp: 0.6, cable: 'down' })
    return shot(scene, camera, [e.root], [], () => e.see(camera), { reach: 320 })
  }
  const folk = cast(scene)
  let seed = 200
  const add = (x: number, z: number, turn: number, kind = 'adult', lift = 0, feel: 'happy' | 'neutral' | 'curious' = 'happy', what?: string) => { const i = seed++; const o = folk.add(what ?? (kind === 'child' && KIND[i % 8] === 'fur' ? 'toad' : KIND[i % 8]), i, [x, lift, z], turn, { kind, feel, talk: i % 4 === 0, size: 0.98 }); return o }
  let girl!: ReturnType<typeof bette>
  // behind the table 26, in front of it 22, at its ends 2, by the wheel 7, and one who brings something
  for (let i = 0; i < 26; i++) { const k = i < 13 ? -1 : 1; const n = i % 13; add(k * (2.9 + n * 2.46), -4.2, Math.PI + k * 0.08, n === 0 ? 'elder' : n % 4 === 2 ? 'child' : 'adult', n % 4 === 2 ? 1.6 : 0.55) }
  for (let i = 0; i < 22; i++) { const k = i < 11 ? -1 : 1; const n = i % 11; add(k * (7.6 + n * 2.5), 4.7, k * 0.25 + (n % 3 ? 0 : k * 0.7), n % 5 === 3 ? 'child' : 'adult', n % 5 === 3 ? 1.5 : 0.3) }
  add(-35.6, 0, -Math.PI / 2, 'elder', 0.4); add(35.6, 0, Math.PI / 2, 'elder', 0.4)
  for (let i = 0; i < 7; i++) { const a = -0.35 + (i / 6) * (Math.PI + 0.7); if (i === 5) { seed++; girl = bette(scene, [Math.cos(a) * 3.9, 0, 12.6 - Math.sin(a) * 2.6], Math.PI + Math.atan2(Math.cos(a), 2.2 * Math.sin(a) + 0.5) * -0.9, { young: true, size: 0.85, feel: 'curious' }) } else add(Math.cos(a) * 3.9, 12.6 - Math.sin(a) * 2.6, Math.PI + Math.atan2(Math.cos(a), 2.2 * Math.sin(a) + 0.5) * -0.9, 'child', 0, 'curious', ['goblin', 'burrower', 'toad'][i % 3]) }
  add(-13, -9, Math.PI - 0.6)
  // his wheel stands in the middle of it, and they turn it
  const w = wheel(scene, [0, 0, 13.4], [0.4, 4.7, 15.0])
  const g = fairway(scene, [0, 0.5, -4.5], Math.PI, { wheel: null, left: [-1.35, 3.3, -1.7], right: [1.35, 3.3, -1.7], nod: -0.05 })
  build(g.root, (m) => { m.cut([[-0.75, 9.35], [0.75, 9.35], [0.62, 10.35], [0.3, 9.95], [0, 10.6], [-0.3, 9.95], [-0.62, 10.35]], -0.42, 0.12, '#ffd23f').cut([[-0.75, 9.35], [0.75, 9.35], [0.62, 10.35], [0.3, 9.95], [0, 10.6], [-0.3, 9.95], [-0.62, 10.35]], 0.42, 0.12, '#e8b02f') })
  const e = car(scene, [-42.5, 0.9, 4.5], 0.75, { open: 1, lamp: 1.4, cable: 'up', floor: '1' })
  return shot(scene, camera, [g.root, w, e.root, girl.root], [g.alien, girl.live], (_, s) => { folk.tick(s); e.see(camera) }, { reach: 320 })
}
const lying = (scene: T.Scene, at: V, turn: number) => {
  const g = fairway(scene, at, 0, { wheel: null, loose: true, left: [-1.15, 3.9, -0.1], right: [0.62, 5.0, -0.8], does: 'flat', palm: [0, 0.1, 1], to: [-1, -0.15, 0], step: 0, feel: 'tired' })
  g.root.rotation.set(Math.PI / 2, turn, 0, 'YXZ')
  return g
}

const row = (many: number, one: (i: number) => [string, Panel]) => Object.fromEntries(Array.from({ length: many }, (_, i) => one(i)))
/** Four summers: what the ground was like, and what he had on his feet. */
const SUMMERS = [{ shoe: '#7a5238', land: '#7fb457', sky: '#a6dcec' }, { shoe: '#4a6a8a', land: '#e0b45a', sky: '#ffe0a0' }, { shoe: '#8a4a5a', land: '#9a90a8', sky: '#c8c0e0' }, { shoe: '#c8b48a', land: '#e4eaf0', sky: '#9ab8d8' }]
const FOLK: [string, string][] = [['moth', 'adult'], ['toad', 'adult'], ['lizard', 'adult'], ['goblin', 'child'], ['wader', 'adult'], ['burrower', 'adult'], ['chins', 'elder'], ['gill', 'child'], ['beetle', 'adult']]
const bunch = (m: Mark, x: number, y: number, z: number, k = 1) => { for (let i = 0; i < 5; i++) { const a = i * 1.26; const [px, py] = [x + Math.cos(a) * 0.42 * k, y + (0.75 + Math.sin(a) * 0.3) * k]; m.bar([x, y - 0.7 * k, z], [px, py, z], 0.07 * k, '#5a9a3e').orb(px, py, z, 0.27 * k, ['#ff8fae', '#ffe04a', '#ffffff', '#ff6a5a', '#c49aff'][i], 0.9) } }
/** The counter where one gets into it. */
function counter(from: V, to: V, fov: number, set: (scene: T.Scene) => { who: T.Object3D[]; tick?: (s: number) => void; see?: (c: T.Camera) => void }): Printed {
  const { scene } = stage(HALL)
  build(scene, (m) => {
    m.each(30, (i) => m.box(-58 + i * 4, -0.4, 6, 3.9, 0.4, 70, i % 2 ? '#c98a5e' : '#d89a6c', true)).box(0, 0, -16, 130, 34, 1, '#e8b48c', true).box(0, 0, -15.4, 130, 3.4, 0.4, '#a8583f', true)
    for (const x of [-34, -22, 22, 34]) m.box(x, 0, -14.6, 2.6, 34, 1.6, '#f2cfa8', true)
    m.box(0, 13.6, -13, 32, 4.2, 0.4, RED, true).word('NOBODY IS EVER LATE AGAIN', 0, 15.75, -12.7, 2.3, WHITE)
    for (const k of [-1, 1]) m.cut([[k * 16, 13.6], [k * 19, 12.9], [k * 17.8, 15.5], [k * 19, 17.2], [k * 16, 17.8]], -13.2, 0.3, '#a82a26').box(k * 13, 0, -9, 11, 3.9, 3, '#8a4a3a', true).box(k * 13, 3.9, -9, 11.6, 0.4, 3.6, BRASS, true)
  })
  const p = portal(scene, [0, 6.2, -9], 4.9, 0, '#3aa0ff', '#a89a8a')
  const o = set(scene)
  const camera = lens(fov, from, to)
  return shot(scene, camera, o.who, [], (_, s) => { p.tick(s); o.tick?.(s); o.see?.(camera) })
}

export const SCENERY: Record<string, Panel> = {
  // The cover. In the one half a village, and in the other half whoever has paid for it
  'scenery-0': { size: [1440, 1800], share: 0.62, make: () => {
    const { scene } = stage({ ...LATE, sky: ['#171a48', '#23265c', '#3a3274', '#5e3f86', '#93508a', '#cf6a74'], way: [-0.5, 0.5, 0.6], power: 0.35, over: '#a49cf0', under: '#54386a', much: 0.6, disc: undefined })
    hills(scene, '#54467a', (x, z) => -Math.max(0, -z - 10) * 0.05 + 2 * Math.sin(x / 22 + 2) * Math.min(1, Math.max(0, (Math.abs(x) - 8) / 30)), [[5, 40], [3, 6], [-4, -26], [6, -70], [-8, -130], [4, -200]], '#8f7ab0', 14)
    build(scene, (m) => { for (const [i, [x, z, k]] of ([[-15, -26, 1.1], [16, -36, 1.2], [-19, -60, 1.2], [22, -76, 1.2]] as const).entries()) { m.can(x, -4, z, 0.8 * k, 9 * k, '#4a2a46', 0.5 * k, 9).orb(x, 8 * k, z, 4.4 * k, ['#a83a3a', '#c85a34'][i % 2], 0.95) } })
    const e = car(scene, [2.6, 0.2, -30], -0.25, { floor: '1½', cable: 'up', lamp: 1.6 })
    e.root.position.y = 5.4
    // both ends of one portal, and one can look into them
    const a = half(scene, [-1.75, 5.05, 13], 1.42, { view: 'homes', turn: 0.1 })
    const b = half(scene, [1.75, 5.05, 13], 1.42, { view: 'muster', right: true, turn: -0.1 })
    const h = ([1, -1] as const).map((k) => hand(scene, { pose: 'open', at: [-k * 2.75, 4.5, 12.3], to: [k * 0.62, 0.0, 0.78], palm: [0, 1, 0.2], side: k, from: [-k * 5.6, -0.4, 10.4], size: 1.5, colors: HIS_SLEEVE }))
    const lamp = new T.PointLight('#cfe4ff', 34, 14, 1.3)
    lamp.position.set(0, 5.4, 16.4)
    scene.add(lamp)
    const camera = lens(33, [0, 7.8, 33], [0, 7.6, 0])
    return shot(scene, camera, [a, b, ...h, e.root], [], () => e.see(camera), { reach: 420 })
  } },
  // 1. Somebody who has been told to go on
  'scenery-1a': { size: [1000, 1500], share: 0.36, make: () => {
    const { scene } = stage({ sky: ['#2a1636', '#2a1636'], sun: '#ffd0b0', way: [-0.3, 0.7, 0.9], power: 0.85, over: '#e0c0d4', under: '#7a3a5a', much: 0.72, shade: 30 })
    build(scene, (m) => {
      m.box(0, -30, -6, 40, 90, 1, '#4a2f4c', true); for (const k of [-1, 1]) m.box(k * 6.6, -30, -3.4, 0.7, 90, 0.9, '#8a8296', true).each(9, (i) => m.box(k * 6.6, -26 + i * 7, -4.4, 1.6, 0.5, 1.4, '#6a5a70', true))
      m.bar([0, 14, 0], [0, 50, 0], 0.32, '#b9b2c4')
      // the floors go by
      for (const [y, n] of [[-12.5, '2'], [5.0, '3'], [22.5, '4']] as const) m.box(-15.4, y - 1.4, 1, 14, 1.4, 12, '#7a4a4a', true).box(-14.8, y, -3, 10.4, 13, 0.6, '#a86a58', true).word(n, -10.8, y + 9.6, -2.5, 2.4, CREAM)
      m.box(15.4, -30, 1, 13, 90, 8, '#5a3650', true)
    })
    const p = portal(scene, [-14.6, 11.2, -1.8], 4.1, 0.25, '#3aa0ff', '#6a5a62')
    const e = car(scene, [0, 0.6, 0], -0.12, { floor: '3', lamp: 1, cable: 'up' })
    const camera = lens(40, [-7.2, 10, 51], [-6.6, 8.4, 0])
    return shot(scene, camera, [e.root], [], (_, s) => { p.tick(s); e.see(camera) })
  } },
  'scenery-1b': { size: [1500, 900], share: 0.58, make: () => {
    const { scene } = road(AUTUMN, { turn: 0.1, land: '#c4a04e' })
    build(scene, (m) => {
      m.box(-17, 0, -9, 21, 30, 12, '#a8604e', true).box(4.6, 0, -9, 7, 30, 12, '#a8604e', true).box(-2.8, 11.2, -9, 9, 20, 12, '#a8604e', true).box(-2.8, 0, -10, 8.4, 11.4, 10, '#4a2a3a', true)
      for (const k of [-1, 1]) m.box(-2.8 + k * 4.4, 0, -2.7, 0.9, 11.6, 0.8, CREAM, true); m.box(-2.8, 11.2, -2.7, 9.8, 0.9, 0.8, CREAM, true).word('STAIRS', -4.6, 13.9, -2.8, 1.5, CREAM)
      for (const x of [-22, -13]) m.box(x, 5, -2.8, 4.4, 6, 0.4, CREAM, true).box(x, 5.4, -2.6, 3.6, 5.2, 0.3, '#5a8aa0', true)
      m.box(-2.8, 0, -1.6, 11, 0.5, 3, STONE, true); tree(m, 19, -9, 1.1, 1)
    })
    litter(scene, 3, 50, 16, 50)
    const e = car(scene, [1.6, 1.3, 2.4], 0.3, { floor: '0', cable: 'down', tilt: -0.24, lamp: 1, size: 0.94 })
    under(scene, 1.8, 2.6, 0.6)
    const camera = lens(37, [4.5, 6.4, 27], [-1.2, 6.8, 0])
    return shot(scene, camera, [e.root], [], () => e.see(camera))
  } },
  'scenery-1c': { size: [1500, 700], share: 0.58, make: () => {
    const { scene } = stage(AUTUMN)
    hills(scene, '#c9a04a', (x, z) => Math.max(0, -z - 70) * 0.09 + 2.4 * Math.sin(x / 30) * Math.min(1, Math.max(0, (-z - 20) / 60)), [[6, 60], [2, 10], [-4, -40], [4, -120], [-6, -260]], '#f4dca8', 11)
    build(scene, (m) => { for (const [i, [x, z, k]] of ([[-26, -22, 1.2], [27, -30, 1.3], [-34, -60, 1.3], [36, -76, 1.4], [-20, -110, 1.3]] as const).entries()) tree(m, x, z, k, i); m.can(17.4, 0, -4, 0.35, 8, DARKWOOD).box(19, 5.6, -4, 6, 1.6, 0.4, CREAM, true).word('ON', 19, 6.95, -3.7, 1.25, INK) })
    const e = car(scene, [0.5, 0.9, -2], Math.PI, { floor: '', cable: 'rest' })
    under(scene, 0.5, -2, 0.5)
    const camera = lens(38, [-1, 9.4, 32], [0.5, 7.6, -14])
    return shot(scene, camera, [e.root], [], () => e.see(camera))
  } },
  // 2. After you
  'scenery-2a': { size: [1500, 850], share: 0.55, make: () => {
    const { scene } = road(AUTUMN, { turn: Math.PI / 2, wide: 11 })
    gateway(scene)
    const g = fairway(scene, [4.9, 0, 6.2], Math.PI + 0.22, { feel: 'happy', nod: 0.05, lean: 0.1, right: [1.5, 5.0, -0.7], does: 'rest', palm: [0, -1, 0], to: [0.7, -0.1, -0.7] })
    const camera = lens(36, [-4.5, 6.4, 25], [0.6, 6.2, 0])
    return shot(scene, camera, [g.root], [g.alien])
  } },
  'scenery-2b': { size: [1200, 850], share: 0.41, make: () => {
    const { scene } = road(AUTUMN, { turn: Math.PI / 2, wide: 11 })
    build(scene, (m) => { tree(m, -13, -18, 1.2, 2); tree(m, 14, -24, 1.3, 0) })
    litter(scene, 4)
    const e = car(scene, [0, 0.9, 0], -0.3, { open: 1, floor: '0', cable: 'up', lamp: 1.4 })
    under(scene, 0, 0)
    const camera = lens(38, [3.8, 6.8, 30], [0, 7.9, 0])
    return shot(scene, camera, [e.root], [], () => e.see(camera))
  } },
  'scenery-2c': { size: [1500, 760], share: 0.6, make: () => {
    const { scene } = road(AUTUMN, { wide: 13 })
    build(scene, (m) => { m.box(-1.4, 0, -7, 1.4, 6.4, 1.4, STONE, true).box(0, 0, -30, 160, 5, 2, '#a8944a', true); tree(m, -24, -20, 1.1, 0); tree(m, 24, -22, 1.2, 1) })
    const e = car(scene, [-10.6, 0.9, -1], Math.PI / 2 - 0.25, { open: 1, floor: '0', cable: 'rest' })
    under(scene, -10.6, -1)
    const g = fairway(scene, [9.8, 0, -1], Math.PI / 2, { feel: 'neutral', wheel: [-0.9, 0, 2.6], left: [-0.9, 4.6, 0.6], right: [1.2, 5.2, -1.6], does: 'open', palm: [0, 1, 0.1], to: [0, 0.1, -1], lean: 0.06 })
    // a snail goes through
    const s = soft(scene, (c) => { c.add(worm([[1.7, 0.18, 0], [0.4, 0.24, 0], [-0.9, 0.26, 0], [-1.5, 0.75, 0]], [0.06, 0.34, 0.33, 0.24], { sides: 12, steps: 18 }), paint('#c8b87a')).add(ball(0.98, 0.95, 0.62, [0.35, 1.05, 0], 18), paint('#c8553a')).add(worm(Array.from({ length: 22 }, (_, i): V => { const [a, r] = [i * 0.62, 0.78 - i * 0.033]; return [0.35 + Math.cos(a) * r * 0.92, 1.05 + Math.sin(a) * r * 0.92, 0.36 + (0.78 - r) * 0.36] }), [0.06, 0.05], { sides: 6, steps: 60 }), paint('#ffe4b0')); for (const k of [-1, 1]) c.add(worm([[-1.5, 0.85, k * 0.1], [-1.75, 1.45, k * 0.24]], [0.06, 0.05], { sides: 6 }), paint('#c8b87a')).add(ball(0.12, 0.12, 0.12, [-1.76, 1.5, k * 0.25], 8), paint(INK)) }, [0.2, 0.1, 6.4], 1.35)
    const camera = lens(38, [0, 3.4, 26], [0, 5.9, 0])
    return shot(scene, camera, [e.root, g.root, s], [g.alien], () => e.see(camera))
  } },
  'scenery-2d': { size: [1500, 720], share: 0.52, make: () => {
    const { scene } = road(AUTUMN, { turn: Math.PI / 2, wide: 17 })
    gateway(scene, [0, 0, -16], false)
    litter(scene, 14)
    const e = car(scene, [-5.6, 0.9, -1], 0.18, { floor: '0', cable: 'up', tilt: 0.03 })
    under(scene, -5.6, -1)
    const g = fairway(scene, [5.0, 0, 0], Math.PI + 0.16, { feel: 'happy', step: 0.7, aside: 0.35, lean: 0.05 })
    const camera = lens(35, [5.6, 5.4, 28], [4.6, 6.9, 0])
    return shot(scene, camera, [e.root, g.root], [g.alien], () => e.see(camera))
  } },
  // 3. They have the same shadow
  'scenery-3': { size: [1920, 1080], share: 1, make: () => {
    const { scene } = stage(LATE)
    const high = (x: number, z: number) => Math.max(0, -z - 90) * 0.05 + 3 * Math.sin(x / 40 + 1) * Math.min(1, Math.max(0, (Math.abs(x) - 24) / 40)) + 0.0001 * z
    hills(scene, '#d08a4a', high, [[-8, 80], [0, 20], [2, -30], [-10, -110], [14, -240]], '#ffdf9a', 12)
    build(scene, (m) => { for (const [i, [x, z, k]] of ([[-32, -12, 1.5], [34, -26, 1.6], [-44, -60, 1.6], [46, -80, 1.7], [-30, -120, 1.5], [36, 8, 1.4]] as const).entries()) tree(m, x, z, k, i) })
    const e = car(scene, [-6, 0.9, -4], Math.PI + 0.06, { cable: 'up', floor: '' })
    const g = fairway(scene, [6, 0, -4], 0.02, { step: 0.7, lean: 0.03, wheel: [-0.9, 0, -3.3] })
    const camera = lens(36, [3, 13, 36], [0.4, 4.6, -10])
    return shot(scene, camera, [e.root, g.root], [g.alien], () => e.see(camera), { reach: 420 })
  } },
  // 4. Cake
  'scenery-4a': { size: [1400, 850], share: 0.55, make: () => {
    const { scene } = road(NIGHT, { land: '#4f5a8a', way: '#8f96c8' })
    build(scene, (m) => { m.each(5, (i) => { const a = i * 1.26; m.bar([Math.cos(a) * 1.5, 0.1, 3 + Math.sin(a) * 1.5], [Math.cos(a + 3) * 0.3, 1.1, 3 + Math.sin(a + 3) * 0.3], 0.42, DARKWOOD) }).each(8, (i) => m.orb(Math.cos(i * 0.79) * 2.1, 0.2, 3 + Math.sin(i * 0.79) * 2.1, 0.45, '#8a88a8', 0.7)); tree(m, -22, -14, 1.2, 1); tree(m, 20, -18, 1.4, 0) })
    build(scene, (m) => m.can(0, 0, 0, 1.6, 2.35, '#8a6a5a', 1.5, 18).can(0, 2.35, 0, 1.4, 0.05, '#d8b48a', 1.4, 18), [8, 0, 1.4])
    const g = fairway(scene, [8, 0, 1.4], Math.PI / 2 + 0.6, { sit: 'seat', wheel: [-0.9, 0, -3.7], left: [-0.9, 4.7, -1.75], right: [0.75, 3.5, -1.2], feel: 'neutral', look: [0, 2, 3] })
    const e = car(scene, [-7.4, 0.8, 0.4], 0.75, { cable: 'rest', floor: '0' })
    flame(scene, [0, 0.6, 3.3], 1.35)
    const lamp = new T.PointLight('#ffa850', 190, 34, 1.5)
    lamp.position.set(0, 3.4, 4.6)
    scene.add(lamp)
    const glow = halo(scene, [0, 1.8, 3], 4.4, '#ff9a4a', 0.2)
    const camera = lens(35, [1.4, 6.4, 27], [0.4, 5.7, 0])
    return shot(scene, camera, [e.root, g.root], [g.alien], () => { e.see(camera); glow(camera) })
  } },
  ...row(4, (i) => [`scenery-4b${i + 1}`, { size: [420, 860], share: 0.12, make: () => {
    const s = SUMMERS[i]
    const { scene } = stage({ ...AUTUMN, sky: [s.sky, s.sky], shade: 14 })
    ground(scene, s.land)
    build(scene, (m) => { m.box(0, 0.02, 0, 60, 0.05, 3.2, i === 3 ? '#ffffff' : '#f4dca8', true); m.each(9, (j) => { const [x, z] = [-7 + j * 1.8, (j % 2 ? -2.6 : 2.4) - (j % 3) * 0.3]; if (i === 0) m.bar([x, 0, z], [x + 0.2, 0.9, z], 0.1, '#4f8f3a').orb(x + 0.2, 0.95, z, 0.2, '#ffffff'); if (i === 1) m.bar([x, 0, z], [x + 0.3, 1.5, z], 0.09, '#c98a2f').orb(x + 0.32, 1.6, z, 0.16, '#f4c04a', 1.8); if (i === 2) m.orb(x, 0.1, z, 0.5, '#6a6080', 0.7); if (i === 3) m.orb(x, 0, z, 0.8, '#ffffff', 0.4) }) })
    const g = fairway(scene, [-1.2, 0.06, 0], -Math.PI / 2, { shoe: s.shoe, step: i % 2 ? 0.75 : -0.7 })
    return shot(scene, lens(30, [0.35, 2.9, 14.2], [0.35, 2.75, 0]), [g.root], [g.alien])
  } }] as [string, Panel]),
  'scenery-4c': { size: [1300, 800], share: 0.47, make: () => {
    const { scene } = road({ ...LATE, way: [-0.7, 0.5, 0.5], power: 0.9 }, { land: '#8aa04a', wide: 8 })
    build(scene, (m) => {
      m.each(9, (i) => { if (i !== 4) m.box(-21 + i * 5.2, 0, -7, 4.9, 3.6, 0.9, STONE, true).box(-21 + i * 5.2, 3.6, -7, 5.2, 0.5, 1.4, '#a09688', true) })
      for (const k of [-1, 1]) m.box(-0.2 + k * 2.7, 0, -7, 0.8, 5.6, 0.9, WOOD, true).orb(-0.2 + k * 2.7, 5.9, -7, 0.55, WOOD)
      m.each(5, (i) => m.box(-1.8 + i * 0.8, 0.5, -7, 0.36, 3.8, 0.3, WHITE, true)).box(-0.2, 1.2, -6.8, 4.4, 0.35, 0.3, WHITE, true).box(-0.2, 3.3, -6.8, 4.4, 0.35, 0.3, WHITE, true)
      for (const x of [-15, 14]) m.orb(x, 2, -14, 5, '#6a8a3a', 0.8)
      tree(m, 15, -13, 0.9, 1)
    })
    build(scene, (m) => { m.box(0, 2.3, 0, 2.8, 0.3, 2.6, WOOD, true); for (const x of [-1.2, 1.2]) m.box(x, 0, 1.1, 0.26, 2.4, 0.26, DARKWOOD, true).box(x, 0, -1.1, 0.26, 5.8, 0.26, DARKWOOD, true); m.box(0, 4.0, -1.1, 2.4, 0.4, 0.2, WOOD, true).box(0, 5.0, -1.1, 2.4, 0.5, 0.2, WOOD, true) }, [5.2, 0, -3.8], -0.4)
    // the blanket has been folded, and somebody has put it back
    const b = soft(scene, (c) => { for (const [y, w] of [[2.72, 0.24], [3.02, 0.22]]) c.add(worm([[-1.15, y, 0.9], [-1.18, y + 0.02, 0], [-1.15, y, -0.8]], [w, w], { sides: 10 }), paint('#c0504a')).add(worm([[-0.6, y, 0.95], [-0.6, y, -0.85]], [w * 1.1, w * 1.1], { sides: 10 }), paint('#e8b04a')).add(worm([[0, y, 0.95], [0, y, -0.85]], [w * 1.1, w * 1.1], { sides: 10 }), paint('#c0504a')).add(worm([[0.6, y, 0.95], [0.6, y, -0.85]], [w * 1.1, w * 1.1], { sides: 10 }), paint('#e8b04a')).add(worm([[1.15, y, 0.9], [1.15, y, -0.8]], [w, w], { sides: 10 }), paint('#c0504a')) }, [5.2, 0, -3.8])
    b.rotation.y = -0.4
    return shot(scene, lens(32, [2.4, 5.4, 17], [1.9, 3.6, -5]), [b])
  } },
  'scenery-4d': { size: [1350, 800], share: 0.47, make: () => {
    const { scene } = road(NIGHT, { land: '#4f5a8a', way: '#8f96c8' })
    const e = car(scene, [3.4, 0.4, -9], -0.42, { open: 1, floor: '0', cable: 'rest' })
    // it lies in his palm, with the fingers under it and the thumb at its side
    const b = bread(scene, [-0.75, 5.36, 3.95], -0.5, 1.0)
    const h = hand(scene, { pose: 'rest', at: [-2.9, 5.0, 4.3], to: [1, 0.02, -0.12], palm: [0.05, 1, 0.12], side: 1, from: [-8.4, 3.2, 6.4], size: 1.8, colors: HIS_SLEEVE, more: -0.18 })
    const lamp = new T.PointLight('#ffa850', 120, 24, 1.5)
    lamp.position.set(0.6, 3, 9)
    scene.add(lamp)
    const camera = lens(36, [-0.4, 7.4, 13.5], [0.8, 6.0, 0])
    return shot(scene, camera, [h, b, e.root], [], () => e.see(camera))
  } },
  // 5. Nobody is ever late again
  'scenery-5a': { size: [1900, 600], share: 1, make: () => counter([-1, 8.2, 34], [-1, 7.4, -6], 32, (scene) => {
    const folk = cast(scene)
    const hold: V[] = []
    FOLK.forEach(([s, kind], i) => { const x = [-23, -18.6, -14, -9.8, 9.6, 14, 18.4, 21.6, 26][i]; const z = [1, 4, 0, 6, 5, 1, 4, 7, 0][i]; folk.add(s, 300 + i, [x, 0, z], -Math.sign(x) * 0.5, { kind, feel: 'happy' }); hold.push([x - Math.sign(x) * 1.5, kind === 'child' ? 2.2 : 3.5, z - 0.9]) })
    const out = folk.add('moth', 330, [1.6, 0, -4.4], Math.PI - 0.25, { feel: 'happy' })
    const wait = folk.add('moth', 331, [-1.5, 0, -2.2], -0.7, { kind: 'child', feel: 'happy' })
    build(scene, (m) => { for (const i of [0, 2, 5, 8]) bunch(m, ...hold[i], 0.95) })
    const g = fairway(scene, [7.8, 0, -6.4], Math.PI / 2 + 0.5, { feel: 'happy', wheel: null, left: [-1.0, 3.9, -0.3], right: [1.5, 6.4, -1.2], does: 'open', palm: [0.3, 0, -1], to: [0.2, 1, -0.3] })
    const e = car(scene, [-29.5, 0.8, -6], 0.55, { floor: '0', lamp: 1.4 })
    return { who: [g.root, out.root, wait.root], tick: (s) => { folk.tick(s); g.alien.tick(s, 0, false) }, see: (c) => e.see(c) }
  }) },
  'scenery-5b': { size: [950, 850], share: 0.3, make: () => counter([1.6, 5.8, 9.5], [0.2, 5.4, -4], 38, (scene) => {
    const folk = cast(scene)
    const old = folk.add('toad', 17, [1.75, 0, -4.6], Math.PI / 2 + 0.25, { kind: 'elder', feel: 'happy' })
    const son = folk.add('toad', 23, [-1.75, 0, -3.8], -Math.PI / 2 + 0.05, { feel: 'happy' })
    build(scene, (m) => bunch(m, -4.6, 2.9, -2.4, 1.1))
    return { who: [old.root, son.root], tick: (s) => folk.tick(s) }
  }) },
  'scenery-5c': { size: [950, 850], share: 0.32, make: () => counter([-0.8, 8.8, 5], [2.5, 8.6, -7], 42, (scene) => {
    const g = fairway(scene, [2.4, 0.2, -5.4], Math.PI + 0.3, { feel: 'worried', wheel: null, left: [-0.9, 5.2, -0.9], right: [2.0, 7.0, 0.9], does: 'rest', palm: [0, 0, 1], to: [0.6, 0.75, 0.1], aside: 0.15, look: [-2, 4, 2] })
    tears(g.root)
    return { who: [g.root], tick: (s) => g.alien.tick(s, 0, false) }
  }) },
  'scenery-5d': { size: [1300, 760], share: 0.4, make: () => {
    const { scene } = stage(HALL)
    build(scene, (m) => { m.each(20, (i) => m.box(-38 + i * 4, -0.4, 0, 3.9, 0.4, 60, i % 2 ? '#c98a5e' : '#d89a6c', true)).box(0, 0, -12, 90, 34, 1, '#e8b48c', true).box(0, 0, -11.4, 90, 3.4, 0.4, '#a8583f', true) })
    const e = car(scene, [0, 0.9, -4], 0.12, { floor: '0', lamp: 2, cable: 'up', open: 0.12 })
    under(scene, 0, -4)
    const folk = cast(scene)
    for (const [i, [x, s]] of ([[-6.6, 'goblin'], [6.2, 'burrower'], [2.6, 'pouch'], [-2.6, 'moth']] as const).entries()) folk.add(s, 80 + i, [x, i > 1 ? -2.6 : 0, 5.6], 0.1 * i, { feel: 'happy' })
    const camera = lens(33, [3.6, 7.8, 25], [4.9, 8.1, -4])
    return shot(scene, camera, [e.root], [], (_, s) => { folk.tick(s); e.see(camera) })
  } },
  // 6. What it runs on
  'scenery-6a': { size: [1300, 800], share: 0.52, make: () => {
    const { scene } = behind()
    const g = fairway(scene, [-1.2, 0, 1.2], Math.PI + 0.85, { feel: 'happy', wheel: null, left: [-1.35, 4.5, -2.0], right: [1.0, 3.9, -0.2], lean: 0.12, nod: 0.15, look: [-6, 5, 4] })
    const e = car(scene, [-11, 0.8, 0], 0.95, { floor: '0' })
    const camera = lens(35, [-0.6, 6.2, 26], [-1.6, 6.0, 0])
    return shot(scene, camera, [g.root, e.root], [g.alien], () => e.see(camera))
  } },
  // his arms come from where he stands, behind them, and the two break in the same places
  'scenery-6b': { size: [1050, 800], share: 0.45, make: () => {
    const { scene } = stage(BACK)
    build(scene, (m) => m.box(0, -8, -12, 60, 40, 1, '#8a6a88', true).box(0, -8, -11.4, 60, 11, 0.4, '#6a4458', true))
    const [a, b] = [half(scene, [-1.5, 0.72, 0.2], 1.12), half(scene, [1.5, 0.72, 0.2], 1.12, { right: true })]
    const h = ([1, -1] as const).map((k) => hand(scene, { pose: 'open', at: [-k * 2.35, 0.3, -0.75], to: [k * 0.6, 0.02, 0.8], palm: [0, 1, 0.16], side: k, from: [-k * 7.6, -5.6, -5.2], size: 1.42, colors: HIS_SLEEVE }))
    return shot(scene, lens(31, [0, 5.4, 12.8], [0, 1.1, 0]), [a, b, ...h])
  } },
  // who has the other one
  'scenery-6c': { size: [1100, 850], share: 0.3, make: () => {
    const { scene } = stage(BACK)
    build(scene, (m) => {
      m.box(0, -2, -2.6, 60, 40, 1, '#5a3c52', true)
      for (const [i, t] of ['BAKERS', 'HOSPITALS', 'THE MUSTER'].entries()) { const y = 7.6 - i * 3.6; m.box(0, y - 0.35, 0, 15, 0.35, 4, WOOD, true).box(0, y - 0.75, 2.1, i === 2 ? 5.6 : 4.8, 0.95, 0.12, CREAM, true).word(t, 0, y - 0.28, 2.2, 0.72, i === 2 ? RED : INK) }
      for (const k of [-1, 1]) m.box(k * 7.5, -4, 0, 0.6, 22, 4, DARKWOOD, true)
    })
    const all = [half(scene, [-1.4, 7.6, 0.4], 0.92), half(scene, [1.6, 7.6, 0.2], 0.92, { right: true, turn: 0.3 }), half(scene, [-2.4, 4.0, 0.4], 0.92, { right: true, turn: -0.2 }), half(scene, [0.4, 4.0, 0.2], 0.92, { turn: 0.2 }), half(scene, [3.0, 4.0, 0.5], 0.92, { right: true })]
    // there is no room left on that one
    for (let i = 0; i < 7; i++) all.push(half(scene, [-5.6 + i * 1.86, 0.4, 0.5 - (i % 2) * 0.5], 0.92, { right: i % 2 > 0, turn: (i % 3 - 1) * 0.2 }))
    for (let i = 0; i < 6; i++) all.push(half(scene, [-4.6 + i * 1.86, 0.5, -1.0], 1.2, { right: i % 2 < 1, turn: (i % 3 - 1) * 0.3 }))
    return shot(scene, lens(38.5, [0, 6.2, 21], [0, 5.4, 0]), all)
  } },
  // two of them on the counter, each with a tag, and they belong together
  'scenery-6d': { size: [950, 850], share: 0.3, make: () => {
    const { scene } = stage(BACK)
    build(scene, (m) => m.box(0, -0.5, 0, 40, 0.5, 9, '#c98f5a', true).box(0, 0, -9, 40, 20, 1, '#6d5478', true))
    const all = [half(scene, [-1.75, 0, -0.3], 1.55, { view: 'homes', turn: 0.1 }), half(scene, [1.75, 0, -0.3], 1.55, { right: true, view: 'muster', turn: -0.1 })]
    for (const [k, t] of [[-1, 'AN ORCHARD'], [1, 'THE MUSTER']] as const) {
      build(scene, (m) => m.cut([[-1.5, -0.45], [1.5, -0.45], [1.5, 0.45], [-1.5, 0.45], [-1.8, 0]], 0, 0.06, CREAM).word(t, 0.05, 0, 0.06, 0.56, k > 0 ? RED : INK), [k * 1.8, 0.45, 2.1]).rotation.set(-0.8, 0, -k * 0.05)
      soft(scene, (c) => c.add(worm([[k * 1.8 - 1.6, 0.14, 1.9], [k * 1.8 - 1.75, 0.2, 1.0], [k * 1.8 - 1.2, 0.5, 0.5]], [0.05, 0.05], { sides: 7 }), paint(RED)))
    }
    return shot(scene, lens(30, [0, 5.2, 13], [0, 1.6, 0]), all)
  } },
  // the only question to which he has no answer
  'scenery-6e': { size: [950, 850], share: 0.3, make: () => {
    const { scene } = stage(BACK)
    build(scene, (m) => m.box(0, 0, -9, 60, 34, 1, '#8a6a88', true).box(0, 0, -8.4, 60, 3.4, 0.4, '#6a4458', true).box(7.4, 0, -7.6, 6, 14, 2, WOOD, true).box(7.4, 1, -6.5, 5, 12, 0.2, '#5a3c52', true).each(4, (i) => m.box(7.4, 1 + i * 3, -6.2, 5, 0.3, 0.6, WOOD, true)))
    for (let i = 0; i < 6; i++) half(scene, [6.4 + (i % 2) * 2, 4.3 + Math.floor(i / 2) * 3, -5.8], 0.72, { right: i % 2 > 0 })
    const g = fairway(scene, [-0.4, 0, 0], Math.PI - 0.2, { feel: 'curious', wheel: null, left: [-1.0, 3.9, -0.2], nod: 0.04, aside: 0.16, look: [-4, 6, 4] })
    return shot(scene, lens(32, [0.4, 9.0, 13], [0.5, 8.0, 0]), [g.root], [g.alien])
  } },
  // 7. All of Middling
  'scenery-7': { size: [1920, 1080], share: 1, make: supper },
  'scenery-7b': { size: [1900, 350], share: 1, make: () => {
    const { scene } = stage({ ...AUTUMN, way: [-0.55, 0.7, 0.55], shade: 40 })
    ground(scene, '#ecd09a')
    build(scene, (m) => { m.box(0, 3.0, -4.6, 90, 0.4, 4, '#fff6e4', true).box(0, 0, -4.6, 88, 3, 0.4, WOOD, true).each(12, (i) => m.can(-33 + i * 6, 3.4, -4.2, 0.9, 0.12, WHITE, 1.05, 18).can(-33 + i * 6, 3.5, -4.2, 0.6, 0.16, ['#e8a03a', '#c8552f', '#d8c04a'][i % 3], 0.45, 12)); m.box(6.2, 2.0, -0.9, 9, 0.35, 1.8, WOOD, true).box(6.4, 0, -0.9, 8, 2, 1.4, DARKWOOD, true).box(0, 0, -16, 120, 12, 1, '#f4d8a0', true) })
    const she = bette(scene, [-7.0, 0, 0.9], -Math.PI / 2 - 0.45, { young: true, feel: 'curious', talk: true, size: 1.15, look: [4.6, 6, -0.9] })
    const g = fairway(scene, [4.6, 0, -0.9], Math.PI / 2 + 0.3, { sit: 'seat', wheel: null, left: [-1.3, 3.75, -1.5], right: [1.15, 4.35, -1.15], pen: [0.35, 3.62, -1.9], nod: 0.2, look: [-7, 3, 1] })
    // his book lies on his knees, and the pencil is red
    ledger(g.root, [0, 3.42, -1.75], [], { size: 0.2, blank: 4 }).rotation.set(0.2, Math.PI, 0)
    build(g.root, (m) => m.cut([[-0.75, 9.35], [0.75, 9.35], [0.62, 10.35], [0.3, 9.95], [0, 10.6], [-0.3, 9.95], [-0.62, 10.35]], -0.42, 0.12, '#ffd23f').cut([[-0.75, 9.35], [0.75, 9.35], [0.62, 10.35], [0.3, 9.95], [0, 10.6], [-0.3, 9.95], [-0.62, 10.35]], 0.42, 0.12, '#e8b02f'), [0, -0.05, 0])
    const w = wheel(scene, [0, 0, 0], [0, 4.7, 1.9])
    w.rotation.y = Math.PI / 2 - 0.35
    w.position.set(-4.3, 0, 1.3)
    return shot(scene, lens(21.5, [-0.8, 7.0, 25.6], [-0.8, 5.75, 0]), [g.root, w, she.root], [g.alien, she.live])
  } },
  // 8. A column
  'scenery-8a': { size: [1200, 780], share: 0.4, make: () => {
    const { scene } = stage(NIGHT)
    ground(scene, '#5f7a6a')
    build(scene, (m) => { const roll = dice(5); m.each(120, (i) => { const [x, z] = [(roll() - 0.5) * 46, -11 + roll() * 22]; if ((Math.abs(x + 1) < 9 && z > -5.4 && z < 3) || (x > -1 && x < 10 && z > 0 && z < 7.6)) return; for (const [d, h] of [[-0.3, 0.8], [0, 1.25], [0.3, 0.7]]) m.cut([[x + d - 0.1, 0], [x + d + 0.1, 0], [x + d * 1.7, h * (0.8 + (i % 4) * 0.14)]], z, 0.08, i % 3 ? '#6f9470' : '#7fa67c') }) })
    build(scene, (m) => { for (const x of [-24, 22]) tree(m, x, -20, 1.1, x > 0 ? 0 : 1) })
    const g = lying(scene, [-4.8, 0.62, -0.8], Math.PI / 2 + 0.08)
    // his coat is all the blanket he needs, and the wheel lies next to him
    const w = wheel(scene, [0, 0, 0], [0, 4.7, 2.2])
    w.rotation.set(0.5, 1.9, 0, 'YXZ')
    w.position.set(-8, 0, -4.6)
    const b = ledger(scene, [4.4, 0.1, 3.7], BEFORE, { size: 0.36, turn: 0.3 })
    const camera = lens(30, [0.4, 9.4, 19], [0, 1.6, -0.4])
    return shot(scene, camera, [g.root, w, b], [g.alien])
  } },
  'scenery-8b': { size: [1100, 780], share: 0.58, make: () => {
    const { scene } = book(LAST(''), MOON, '#4f6a62')
    return shot(scene, lens(31, [0, 15.4, 5.6], [0, 0, 0.1]), [])
  } },
  'scenery-8c': { size: [1500, 700], share: 0.52, make: () => {
    const { scene } = book(BEFORE, MOON, '#4f6a62', { blank: 3 })
    return shot(scene, lens(26, [0.6, 13, 5], [0.6, 0, -1.0]), [])
  } },
  'scenery-8d': { size: [1700, 560], share: 0.42, make: () => {
    const { scene } = stage(NIGHT)
    ground(scene, '#4f5a86')
    build(scene, (m) => m.box(0, 0.02, 3, 200, 0.06, 40, '#8f96c8', true))
    street(scene, { night: true, lit: [false, false, false, true, true, false] })
    build(scene, (m) => { m.box(0, 3, -4, 60, 0.3, 5, '#a4a8d8', true); for (const x of [-26, -13, 0, 13, 26]) m.box(x, 0, -4, 0.5, 3, 4, '#3f3d6a', true) })
    const e = car(scene, [-4, 0.9, 6], 0.55, { floor: '58', lamp: 1, cable: 'rest' })
    under(scene, -4, 6)
    const camera = lens(29, [8, 9.2, 40], [6, 8.2, -6])
    return shot(scene, camera, [e.root], [], () => e.see(camera))
  } },
  'scenery-8e': { size: [900, 760], share: 0.27, make: () => {
    const { scene } = stage(NIGHT)
    build(scene, (m) => {
      m.box(-9, -10, 0, 10, 40, 1, '#6d6a98', true).box(9, -10, 0, 10, 40, 1, '#6d6a98', true).box(0, -10, 0, 10, 11, 1, '#6d6a98', true).box(0, 8.6, 0, 10, 20, 1, '#6d6a98', true)
      for (const k of [-1, 1]) m.box(k * 4, 1, 0.6, 0.7, 7.6, 0.6, CREAM, true); m.box(0, 8.4, 0.6, 8.8, 0.7, 0.6, CREAM, true).box(0, 0.6, 0.9, 9.6, 0.6, 1.8, CREAM, true).shine(0, 0, -6, 24, 14, 0.4, '#ffcf7a')
    })
    const folk = cast(scene)
    const c = folk.add('burrower', 9, [-0.7, -0.6, -2.2], Math.PI - 0.1, { kind: 'child', feel: 'happy', size: 1.55 })
    const paw: Dressed = [c.skin, c.skin, c.skin]
    const h = hand(scene, { pose: 'open', at: [1.75, 4.1, -1.3], to: [0.3, 1, 0.05], palm: [0, 0, 1], side: -1, from: [0.75, 1.75, -1.9], size: 0.95, colors: paw })
    return shot(scene, lens(33, [1.6, 5.2, 16], [0, 4.6, 0]), [c.root, h], [], (_, s) => folk.tick(s))
  } },
  'scenery-8f': { size: [1000, 760], share: 0.27, make: () => {
    const { scene } = book(LAST('61'), {}, '#8fb457')
    const [x, y, z] = inLedger(0, 3)
    const tip: V = [x + 0.62, y + 0.05, z + 0.22]
    const h = grab(scene, { pose: 'pinch', on: [tip[0] + 0.62, tip[1] + 0.66, tip[2] + 0.62], along: [0.6, 0.62, 0.6], to: [-0.7, -0.35, -0.62], palm: [-0.45, -0.85, 0.35], side: 1, from: [tip[0] + 5.6, 4.2, tip[2] + 5.6], size: 1.2, colors: HIS_SLEEVE })
    const p = build(scene, (m) => m.bar(tip, [tip[0] + 1.6, tip[1] + 1.66, tip[2] + 1.6], 0.2, RED).orb(tip[0], tip[1], tip[2], 0.09, INK))
    return shot(scene, lens(27, [4.0, 11.6, 4.2], [4.0, 0, -1.0]), [h, p])
  } },
  // 9. Between two floors
  'scenery-9a': { size: [1400, 760], share: 0.52, make: () => {
    const { scene } = road(RAIN, { land: '#8a8a5a', way: '#c4b8a0' })
    build(scene, (m) => { tree(m, -20, -16, 1.3, 2); tree(m, 24, -20, 1.4, 0) })
    puddles(scene, [[-1, 5, 1.8], [10, 3.4, 1.1], [-12, 4.6, 1.2]])
    const e = car(scene, [-7.4, 0.9, -1], 0.7, { open: 1, floor: '0', lamp: 1 })
    under(scene, -7.4, -1)
    const g = fairway(scene, [5.6, 0, 0], Math.PI / 2 + 0.3, { feel: 'worried', step: 0.5, lean: 0.12, nod: 0.12, look: [-7, 9, 0] })
    rain(scene, 3)
    const camera = lens(35, [-0.6, 6, 26], [-0.6, 6.3, 0])
    return shot(scene, camera, [e.root, g.root], [g.alien], () => e.see(camera))
  } },
  'scenery-9b': { size: [1200, 760], share: 0.46, make: () => {
    const { scene } = road(RAIN, { land: '#8a8a5a', way: '#c4b8a0' })
    const e = car(scene, [0, 0.9, 0], -0.12, { open: 0.42, floor: '0', lamp: 1 })
    const g = fairway(scene, [-0.1, 1.3, 0.2], Math.PI - 0.12, { feel: 'happy', wheel: [-0.95, 0, -2.4], left: [-0.95, 4.6, -1.3], right: [0.9, 4.6, -1.0] })
    under(scene, 0, 0)
    rain(scene, 8, { from: 5, to: 13 })
    const camera = lens(32, [1.4, 7.4, 24], [0, 7.6, 0])
    return shot(scene, camera, [e.root, g.root], [g.alien], () => e.see(camera))
  } },
  'scenery-9c': { size: [750, 850], share: 0.26, make: () => {
    const { scene } = road(RAIN, { land: '#8a8a5a', way: '#c4b8a0' })
    build(scene, (m) => { tree(m, -11, -10, 1.2, 1) })
    const e = car(scene, [0.6, 7.2, 0], -0.2, { floor: '1', cable: 'down', lamp: 1 })
    under(scene, 0.6, 0, 0.12, 0.35)
    rain(scene, 5, { many: 90, wide: 30, high: 30 })
    const camera = lens(46, [2.4, 4.4, 28], [0, 10.6, 0])
    return shot(scene, camera, [e.root], [], () => e.see(camera))
  } },
  'scenery-9d': { size: [1300, 900], share: 0.36, make: () => {
    const { scene } = stage(RAIN)
    hills(scene, '#8a8a5a', (x, z) => -Math.max(0, -z - 24) * 0.16 + Math.sin(x / 24) * 1.4, [[-70, 14], [-20, 6], [0, 0], [16, -20], [20, -70], [-10, -170]], '#c4b8a0', 5)
    build(scene, (m) => { for (const [i, [x, z, k]] of ([[-16, -6, 1.1], [22, -12, 1.2], [-30, -26, 1.1]] as const).entries()) tree(m, x, z, k, i) })
    const e = car(scene, [1, 17, -4], -0.2, { floor: '1½', cable: 'up', lamp: 2 })
    under(scene, 1, -2, 1.0, 0.35)
    rain(scene, 15, { many: 150, wide: 64, high: 44 })
    const camera = lens(44, [-3, 9.6, 42], [1, 15.4, -4])
    return shot(scene, camera, [e.root], [], () => e.see(camera), { reach: 420 })
  } },
  'scenery-9e': { size: [900, 850], share: 0.33, make: () => cabin({ feel: 'curious', nod: -0.24, look: [0, 16, 8] }, { from: [0.2, 9.4, 12.6], to: [0.2, 7.6, -1] }) },
  // 10. He says it. Six times the same, and only he moves
  ...row(6, (i) => [`scenery-10${'abcdef'[i]}`, { size: [1000, 820], share: 0.33, make: () => cabin([
    { feel: 'neutral', nod: -0.12, look: [0, 13, 12], right: [1.0, 3.9, -0.2] },
    { feel: 'happy', nod: 0.0, aside: 0.12, right: [1.7, 5.6, -1.2], does: 'open', palm: [-0.2, 1, 0.1], to: [0.75, 0.2, -0.6] },
    { feel: 'busy', nod: -0.05, aside: -0.2, right: [1.6, 6.4, -1.4], does: 'point', palm: [-1, 0, 0], to: [0.35, 0.85, -0.4] },
    { feel: 'worried', nod: -0.1, look: [0, 12, 12], right: [0.5, 5.9, -0.95], does: 'flat', palm: [-0.2, 0.1, 1], to: [-0.95, 0.2, 0] },
    { feel: 'neutral', nod: 0.08, aside: 0.3, look: [-8, 6, 4], right: [1.0, 3.9, -0.2] },
    { feel: 'worried', nod: 0.2, aside: 0.0, look: [0.8, 3, 8], right: [0.75, 4.3, -1.3] },
  ][i] as Look, { glows: i === 4 ? 1.8 : 1 }) }] as [string, Panel]),
  // 11. The first line
  'scenery-11a': { size: [1000, 800], share: 0.32, make: () => cabin({ sit: 'floor', at: [0.9, -2.3, -1.6], feel: 'tired', wheel: null, left: [-1.0, 4.0, -1.3], right: [0.95, 4.6, -1.4], does: 'open', palm: [0, 1, -0.1], to: [-0.85, 0.05, -0.5], nod: 0.22, look: [0.4, 2.5, 3] }, { from: [0.4, 7.6, 15], to: [0.2, 4.3, -1], night: true }, (scene, g) => {
    const w = watch(g.root, [0.52, 4.86, -1.7], 0.36, 9)
    w.rotation.set(-Math.PI / 2 - 0.4, 0, Math.PI)
    const s = wheel(scene, [-3.0, 0, -0.6], [-3.4, 4.7, -2.7])
    ledger(scene, [3.4, 0.02, 1.9], FIRST, { size: 0.24, turn: -0.3 })
    return [w, s]
  }) },
  'scenery-11b': { size: [1400, 800], share: 0.65, make: () => {
    const { scene } = book(FIRST.slice(0, 1), { sun: '#ffd9a0', power: 0.55, over: '#d8c4e8', under: '#8a5a6a', much: 0.68 }, '#7a4450')
    // a few pages are still on their way over
    for (const [i, a] of [0.5, 1.0, 1.5, 2.1].entries()) { const o = soft(scene, (c) => c.add([new T.BoxGeometry(6.0, 0.05, 8.7).translate(3.0, 0, 0)], paint(i % 2 ? '#fff3d4' : '#f6e6c0')), [0, 0.62 + i * 0.03, 0]); o.rotation.z = a > 1.55 ? a : a; o.visible = a > 1.55 }
    near(scene, (m) => { for (const [x, z, l] of [[-7.6, -3.6, 3], [-8.4, -0.4, 4], [-7.4, 2.8, 3]]) m.bar([x - l, 0.6, z], [x, 0.6, z - 0.2], 0.09, WHITE) })
    return shot(scene, lens(30, [0, 14.6, 5.6], [-0.4, 0, 0]), [])
  } },
  'scenery-11c': { size: [1500, 700], share: 0.62, make: () => {
    const { scene } = book(FIRST, { sun: '#ffd9a0', power: 0.5, over: '#d8c4e8', under: '#8a5a6a', much: 0.68 }, '#7a4450')
    return shot(scene, lens(27, [0, 12.8, 3.0], [0, 0, -1.55]), [])
  } },
  'scenery-11d': { size: [950, 850], share: 0.24, make: () => {
    const { scene } = book(FIRST, { sun: '#ffd9a0', power: 0.55, over: '#d8c4e8', under: '#8a5a6a', much: 0.68 }, '#7a4450')
    const [x, , z] = inLedger(0, 3)
    const h = hand(scene, { pose: 'rest', at: [x + 2.3, 1.0, z + 2.0], to: [-0.45, -0.12, -0.85], palm: [0.05, -1, 0.1], side: 1, from: [x + 5.6, 3.4, z + 7], size: 1.7, colors: HIS_SLEEVE })
    return shot(scene, lens(25, [x + 0.5, 9.4, 4.4], [x + 0.5, 0, -0.5]), [h])
  } },
  'scenery-11e': { size: [950, 850], share: 0.3, make: () => cabin({ sit: 'floor', at: [0.4, -2.3, -1.6], feel: 'tired', wheel: null, left: [-0.8, 3.5, -1.5], right: [0.85, 3.5, -1.5], nod: 0.14, aside: -0.12, look: [2.6, 1, 4] }, { from: [-0.6, 7.0, 8.4], to: [0.1, 5.9, -1.4], fov: 36, night: true }) },
  // 12. Noon
  'scenery-12a': { size: [800, 800], share: 0.24, make: () => {
    const { scene } = stage({ sky: ['#7a5252', '#7a5252'], sun: '#ffe2ac', way: [-0.4, 0.8, 0.9], power: 0.7, over: '#ffeed0', under: '#8a5a5a', much: 0.75, shade: 14 })
    build(scene, (m) => m.box(0, -10, -5, 40, 40, 1, '#a86c50', true).each(5, (i) => m.box(-8 + i * 4, -10, -4.4, 0.24, 40, 0.1, '#8a5644', true)))
    // it lies in his palm: the fingers are behind it, and the thumb is on its rim
    const w = watch(scene, [-0.3, 0.2, 0], 1.6, 12)
    w.rotation.z = 0.06
    const h = hand(scene, { pose: 'card', at: [3.9, -1.2, -1.0], to: [-1, 0.2, 0.02], palm: [0, 0, 1], side: 1, from: [9.4, -5.4, 0.4], size: 3.1, colors: HIS_SLEEVE })
    return shot(scene, lens(33, [0, 0.8, 11], [0.35, 0.3, 0]), [w, h])
  } },
  'scenery-12b': { size: [1500, 760], share: 0.7, make: () => {
    const { scene } = stage(RAIN)
    hills(scene, '#7a7f5c', (x, z) => -22 + Math.sin(x / 34) * 2.4 + Math.max(0, -z - 150) * 0.07, [[4, -20], [-10, -60], [16, -110], [-6, -170], [22, -260]], '#c4b8a0', 3)
    build(scene, (m) => { const roll = dice(4); m.each(16, (i) => { const [x, z] = [(roll() - 0.5) * 180, -60 - roll() * 130]; m.can(x, -24, z, 0.7, 9, DARKWOOD).orb(x, -13, z, 4.4, LEAVES[i % 4], 0.85) }) })
    // the wrong side of it: far behind them, where he isn't
    const s = build(scene, (m) => m.glow(0, 0, 0, 2.6, '#3aa0ff').glow(0, 0, 1.6, 1.6, '#eaf6ff'), [52, -4, -230])
    const glow = halo(scene, [52, -4, -229], 13, '#3aa0ff', 0.4)
    rain(scene, 31, { many: 130, wide: 60, high: 40, from: -30, to: -12 }).position.y = -16
    // the two windows in its doors, from inside
    build(scene, (m) => {
      m.box(0, -14, 0, 0.7, 28, 0.7, '#e4d0a8', true).box(-13, -14, 0, 9, 28, 0.6, CREAM, true).box(13, -14, 0, 9, 28, 0.6, CREAM, true).box(0, 6.4, 0, 30, 12, 0.6, CREAM, true).box(0, -18, 0, 30, 12.4, 0.6, CREAM, true)
      for (const k of [-1, 1]) m.box(k * 1.3, -8, 0, 2.2, 18, 0.5, CREAM, true).box(k * 2.45, -5.8, 0.4, 0.3, 12.4, 0.3, BRASS, true).box(k * 8.6, -5.8, 0.4, 0.3, 12.4, 0.3, BRASS, true).box(k * 5.5, 6.3, 0.4, 6.4, 0.3, 0.3, BRASS, true).box(k * 5.5, -5.8, 0.4, 6.4, 0.3, 0.3, BRASS, true)
    })
    const drops = near(scene, (m) => { const roll = dice(9); m.each(26, (i) => m.orb((i % 2 ? 1 : -1) * (3 + roll() * 5), -5 + roll() * 11, -0.5, 0.09 + roll() * 0.09, '#dcebfa', 1.6)) })
    const camera = lens(37, [0, 0.4, 20], [0, 0.4, 0])
    return shot(scene, camera, [s, drops], [], () => glow(camera), { reach: 420 })
  } },
  'scenery-12c': { size: [1000, 800], share: 0.31, make: () => cabin({ feel: 'surprised', aside: -0.75, nod: -0.06, look: [14, 9, 3], right: [1.0, 3.9, -0.2] }, { from: [-0.4, 8.8, 10], to: [0, 7.7, -1], fov: 38 }) },
  'scenery-12d': { size: [900, 800], share: 0.26, make: () => {
    const { scene } = road({ ...RAIN, sky: ['#6a7a98', '#8496ac', '#a4b2bc', '#c8ccc4', '#ecdcb8'], power: 0.7 }, { land: '#8a8a5a', way: '#c4b8a0' })
    puddles(scene, [[-5, 6, 1.6], [6, 5, 1.0]])
    const e = car(scene, [0, 0.35, 0], 0.18, { open: 1, floor: '0', lamp: 0, cable: 'down' })
    const g = fairway(scene, [0.1, 0.8, 0.4], Math.PI + 0.18, { feel: 'neutral', wheel: [-0.95, 0, -2.3], left: [-0.95, 4.6, -1.3] })
    under(scene, 0, 0)
    const camera = lens(36, [-1.4, 6.8, 26], [0, 7.4, 0])
    return shot(scene, camera, [e.root, g.root], [g.alien], () => e.see(camera))
  } },
  'scenery-12e': { size: [1100, 800], share: 0.36, make: () => {
    const { scene } = road({ ...RAIN, sky: ['#8496ac', '#a4b2bc', '#c8ccc4', '#ecdcb8'], power: 0.75 }, { land: '#8a8a5a', way: '#c4b8a0' })
    build(scene, (m) => tree(m, -14, -22, 1.4, 1))
    const g = fairway(scene, [0, 0, 0], Math.PI - 0.12, { feel: 'surprised', nod: 0.28, right: [0.55, 6.0, -1.5], does: 'rest', palm: [0, 1, 0.05], to: [-0.95, 0.04, -0.3], look: [0, 5.6, 3] })
    // it lies in his palm, and he reads it from above
    const w = watch(g.root, [0.1, 6.24, -1.66], 0.38, 12)
    w.rotation.set(-Math.PI / 2 - 0.3, 0, Math.PI)
    const camera = lens(30, [0.8, 11.6, 14], [0.1, 7.4, 0])
    return shot(scene, camera, [g.root, w], [g.alien])
  } },
  'scenery-12f': { size: [1000, 800], share: 0.3, make: () => {
    const { scene } = road({ ...RAIN, sky: ['#8496ac', '#a4b2bc', '#c8ccc4', '#ecdcb8'], power: 0.75 }, { turn: 0.5, land: '#8a8a5a', way: '#c4b8a0' })
    build(scene, (m) => tree(m, 16, -20, 1.4, 1))
    const g = fairway(scene, [2.4, 0, 0], Math.PI + 0.5, { feel: 'happy', right: [1.5, 8.2, -0.8], does: 'flat', palm: [0, 0, -1], to: [-0.25, 1, 0], step: 0.6, aside: -0.75 })
    const e = car(scene, [-7.4, 0.8, 1], 1.0, { open: 0, floor: '0', lamp: 0, cable: 'down' })
    under(scene, -7.4, 1)
    const camera = lens(33, [-0.6, 7, 24], [-1.4, 6.9, 0])
    return shot(scene, camera, [g.root, e.root], [g.alien], () => e.see(camera))
  } },
  // 13. Your way
  'scenery-13a': { size: [1400, 700], share: 0.6, make: () => {
    const { scene } = road({ ...RAIN, sky: ['#7a86a8', '#a098ac', '#d0a898', '#f0c088', '#ffdc90'], sun: '#ffd4a0', way: [0.7, 0.45, 0.4], power: 0.85 }, { land: '#8a8a5a', way: '#d0bfa0' })
    puddles(scene, [[4, 5, 2.0], [-9, 4.4, 1.2]], '#c8b0b0')
    build(scene, (m) => { tree(m, -22, -16, 1.3, 0); tree(m, 25, -24, 1.5, 1) })
    const e = car(scene, [-0.6, 0.35, -5], 0.1, { open: 1, floor: '0', lamp: 0, cable: 'down', tilt: 0.02 })
    const camera = lens(36, [2.4, 5.4, 26], [0.4, 6.6, -4])
    return shot(scene, camera, [e.root], [], () => e.see(camera))
  } },
  'scenery-13b': { size: [1920, 1080], share: 1, make: () => middling() },
  'scenery-13c': { size: [2000, 900], share: 1, make: () => supper(true) },
}

/** The road down to Middling, in the evening. Nobody has lit a lamp there, and what stands between the houses is blue. */
function middling(): Printed {
  const { scene } = stage({ ...LATE, sky: ['#2f3570', '#4a4684', '#7a5a96', '#b87492', '#ec9a7c', '#ffc878', '#ffe49a'], way: [-0.6, 0.32, -0.9], power: 0.8, much: 0.72, disc: undefined, shade: 120 })
  const high = (x: number, z: number) => -Math.max(0, -z - 6) * 0.17 + Math.max(0, -z - 170) * 0.3 + 2.2 * Math.sin(x / 30 + 0.4) * Math.min(1, Math.max(0, (Math.abs(x) - 10) / 30))
  const WAY: [number, number][] = [[3, 60], [1, 24], [-2, -4], [8, -46], [-10, -88], [4, -128], [16, -146]]
  hills(scene, '#8a7a7e', high, WAY, '#e8c0a8', 6)
  // one wheel. It comes up to here, turns, and goes back down
  const line = new T.CatmullRomCurve3(WAY.slice(1).map(([x, z]) => v([x, 0, z])))
  const at = (u: number, off: number) => { const [p, t] = [line.getPointAt(u), line.getTangentAt(u)]; const n = Math.hypot(t.x, t.z); const [x, z] = [p.x - (t.z / n) * off, p.z + (t.x / n) * off]; return v([x, high(x, z) + 0.34, z]) }
  const pts = [...Array.from({ length: 90 }, (_, i) => at(0.97 - (0.9 * i) / 89, -1.5)), ...Array.from({ length: 9 }, (_, i) => { const a = ((i + 1) / 10) * Math.PI; return at(0.07 - Math.sin(a) * 0.022, -1.5 * Math.cos(a)) }), ...Array.from({ length: 90 }, (_, i) => at(0.07 + (0.9 * i) / 89, 1.5))]
  scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 700, 0.17, 5), flat('#5a3a5e')))
  const roll = dice(6)
  build(scene, (m) => {
    m.each(9, (i) => { const [x, z] = [-14 + i * 6.4 + roll() * 2, -146 - (i % 3) * 8]; const y = high(x, z); m.box(x, y, z, 4.4, 3, 4, '#5a4470', true).cut([[x - 2.8, y + 3], [x + 2.8, y + 3], [x, y + 5.4]], z, 4.6, '#3f3056') })
    for (const [i, [x, z]] of ([[-26, -20], [28, -36], [-34, -70], [34, -96], [-30, -120]] as const).entries()) { const y = high(x, z); m.can(x, y - 0.5, z, 0.9, 8, '#4a3048', 0.6, 9).orb(x, y + 10, z, 4.8, ['#a85a5a', '#c0785a'][i % 2], 0.9) }
  })
  const y = high(9, -138)
  build(scene, (m) => m.box(9, y, -138.2, 8.6, 11, 0.8, '#4a3048', true).shine(9, y + 0.4, -137.6, 7, 9.8, 0.3, '#54b0ff'))
  const ring = halo(scene, [9, y + 5.4, -136], 13, '#3aa0ff', 0.34)
  const camera = lens(43, [2, 11.5, 40], [1.5, -3.5, -40])
  return shot(scene, camera, [], [], () => ring(camera), { reach: 480 })
}
/** The gate where they met: a wall, two posts, and one leaf of it, that somebody holds open. */
function gateway(scene: T.Object3D, at: V = [0, 0, 0], held = true) {
  build(scene, (m) => {
    for (const k of [-1, 1]) { m.each(6, (i) => m.box(k * (9.6 + i * 6), 0, 0, 6, 5, 1.8, STONE, true).box(k * (9.6 + i * 6), 5, 0, 6.2, 0.6, 2.4, '#a09688', true)); m.box(k * 5.6, 0, 0, 2.2, 8.4, 2.4, STONE, true).box(k * 5.6, 8.4, 0, 2.8, 0.7, 3, '#a09688', true).orb(k * 5.6, 10, 0, 1.1, STONE) }
    tree(m, -18, -12, 1.2, 0); tree(m, 20, -14, 1.3, 1)
  }, at)
  // it opens towards us
  build(scene, (m) => { m.each(6, (i) => m.box(-0.6 - i * 1.3, 0.5, 0, 0.5, 4.6, 0.34, WOOD, true)); for (const y of [1.1, 4.0]) m.box(-3.9, y, 0.22, 7.6, 0.6, 0.3, DARKWOOD, true) }, [at[0] + 4.5, at[1], at[2] + 1.2], held ? 1.32 : -1.4)
}
const BACK: Air = { ...HALL, sky: ['#7a5a7e', '#7a5a7e'], power: 0.7, over: '#e8d8ff', much: 0.76, shade: 24 }
/** In the back of the counter: a cabinet full of blue glass, always two and two. */
function behind() {
  const { scene } = stage({ ...BACK, shade: 44 })
  build(scene, (m) => { m.each(24, (i) => m.box(-46 + i * 4, -0.4, 0, 3.9, 0.4, 60, i % 2 ? '#9a6a58' : '#a87664', true)).box(0, 0, -10, 110, 34, 1, '#8a6a88', true).box(0, 0, -9.4, 110, 3.4, 0.4, '#6a4458', true) })
  build(scene, (m) => {
    m.box(0, 0, 0, 10, 11.6, 3, WOOD, true).box(0, 11.6, 0, 10.8, 0.5, 3.6, DARKWOOD, true).box(0, 0.8, 1.5, 9.2, 10.2, 0.1, '#5a3c52', true).box(0, 0.8, 1.7, 0.35, 10.2, 0.5, WOOD, true)
    m.each(4, (i) => m.box(0, 0.6 + i * 3.4, 1.9, 9.6, 0.35, 0.9, WOOD, true))
  }, [7.6, 0, -1])
  for (let i = 0; i < 6; i++) for (const k of [-1, 1]) half(scene, [7.6 + (i % 2 ? 2.4 : -2.4) + k * 0.98, 0.95 + Math.floor(i / 2) * 3.4, 1.1], 0.86, { right: k > 0 })
  return { scene }
}
