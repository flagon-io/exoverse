/**
 * The pictures of "After You". The script is docs/comics/the-nine.md, and what is said is in content/comics/after-you/issue.json. Nearly all of
 * it happens in one room: two desks, face to face, one lamp that can be turned, and a ring in the wall behind them.
 */
import * as T from 'three'
import { stranger } from '@/scene/people/aliens'
import { deep, paint, worm } from '@/scene/people/species/kit'
import type { Mark } from '@/scene/kit/marks'
import { dice } from '@/rules/base/rough'
import { cast, floor as ground } from './ages'
import { fairway, type Look } from './fairway'
import { type Dressed, grab, hand, soft } from './hands'
import { type Air, build, flat, halo, lens, near, nim, type Panel, portal, stage, v, wharf } from './scarf'
import { keystone } from './ring'
import { shot } from './scenery'
import type { V } from './studio'

const [INK, CREAM, PAPER, RED, WOOD, DARKWOOD, BRASS, WHITE, GREEN] = ['#2b2438', '#fff6e0', '#fdf0d2', '#d8352f', '#9a6242', '#5f3b34', '#e0a93a', '#ffffff', '#5f7350']
const [WALL, SHELF, FLOOR, CARPET] = ['#5b4a72', '#7a5560', '#6d4a4a', '#8c3f4a']
const HERE: Air = { sky: ['#3d3158', '#3d3158'], sun: '#ffdda8', way: [0.35, 0.8, 0.75], power: 0.42, over: '#c9b4e6', under: '#7a5058', much: 0.62, shade: 34 }
/** It is midnight out there as well, as on the first page of "Sixty-One": the sky, the sky lower down, the snow, two hills, a wall and a roof. */
const SNOWY = ['#2a3578', '#4a58a0', '#94a2dc', '#5e6eb8', '#7182c8', '#39427c', '#c0caf2']
const PIT: Air = { sky: ['#2a2455', '#3f2f6d', '#6a3f7e', '#a85478', '#e8785a'], sun: '#ffc896', way: [-0.4, 0.9, 0.9], power: 0.8, over: '#c8a8f0', under: '#6a4468', much: 0.75, shade: 50 }
const ORLINDS: Dressed = ['#d9cad9', GREEN, '#45563b']

// ---------- Orlind ----------
type Arm = { at: V; does?: 'rest' | 'open' | 'point' | 'flat' | 'fist'; to?: V; palm?: V } | { on: V; along: V; to?: V; palm: V; grip: 'hold' | 'pinch' | 'key' }
/** Orlind, whose hands are where one puts them, from the feet, with the front at -z. */
function orlind(scene: T.Object3D, at: V, turn: number, { left = { at: [-0.95, 2.9, -0.2] } as Arm, right = { at: [0.95, 2.9, -0.2] } as Arm, feel = 'worried' as Parameters<ReturnType<typeof stranger>['feel']>[0], look = null as V | null, lean = 0, tall = 1, sits = false } = {}) {
  const o = stranger(1, { species: 'elf', size: 1.02, kind: 'adult' })
  const own = new T.Group()
  own.position.set(...at)
  own.rotation.y = turn
  own.add(o.root)
  own.scale.setScalar(tall)
  scene.add(own)
  o.root.rotation.x = -lean
  o.root.traverse((c) => { if (Math.abs(Math.abs(c.position.x) - 0.27) < 0.04 && c.position.y > 4.5 || sits && Math.abs(c.position.y - 3.2) < 0.05) c.visible = false })
  if (sits) for (const k of [-1, 1]) soft(own, (c) => c.add(worm([[k * 0.24, 3.25, 0.1], [k * 0.34, 3.2, -1.1], [k * 0.36, 2.7, -1.6], [k * 0.36, 0.95, -1.5]], [0.36, 0.33, 0.29, 0.26], { sides: 12, steps: 18 }), paint('#59566a')).add(worm([[k * 0.36, 0.86, -1.4], [k * 0.38, 0.84, -1.8], [k * 0.4, 0.8, -2.3]], [0.25, 0.27, 0.18], { sides: 12, flat: 0.9 }), paint('#4a3a34')))
  for (const [k, arm] of [[-1, left], [1, right]] as const) {
    const from: V = [k * 0.2, 5.02, -0.1 - lean * 5]
    const end = 'at' in arm ? arm.at : arm.on
    const elbow: V = [(from[0] + end[0]) / 2 + k * 0.42, (from[1] + end[1]) / 2 - 0.42, (from[2] + end[2]) / 2 + 0.24]
    if ('at' in arm) hand(own, { pose: arm.does ?? 'rest', at: arm.at, to: arm.to ?? v(arm.at).sub(v(elbow)).toArray() as V, palm: arm.palm ?? [-k, 0, 0], side: k, from: elbow, size: 0.6, colors: ORLINDS, bare: true })
    else grab(own, { pose: arm.grip, on: arm.on, along: arm.along, to: arm.to, palm: arm.palm, side: k, from: elbow, size: 0.6, colors: ORLINDS, bare: true })
    const wrist = v(end).lerp(v(elbow), 'at' in arm ? 0.1 : 0.34).toArray() as V
    soft(own, (c) => c.add(worm([from, elbow, wrist], [0.25, 0.24, 0.22], { sides: 12, steps: 14 }), paint(GREEN)).add([new T.SphereGeometry(0.25, 14, 10).translate(...from)], paint(GREEN)).add(worm([v(wrist).lerp(v(elbow), 0.14).toArray() as V, wrist], [0.26, 0.26], { sides: 12, steps: 2 }), deep(paint(GREEN), 0.8)))
  }
  o.feel(feel)
  if (look) o.look(v(look))
  own.traverse((c) => { if (c instanceof T.Mesh) c.castShadow = c.receiveShadow = !(c.material as T.Material).transparent })
  return { root: own, alien: o }
}

/** How tall Orlind is next to him. */
const TALL = 1.14

// ---------- what is written ----------
/** A clock. at: hours. */
const clock = (scene: T.Object3D, at: V, r: number, time: number, turn = 0, rim = BRASS) => build(scene, (m) => {
  const round = (k: number) => Array.from({ length: 36 }, (_, i): [number, number] => [Math.cos((i / 36) * 6.2832) * r * k, Math.sin((i / 36) * 6.2832) * r * k])
  m.cut(round(1.16), 0, 0.3 * r, rim).cut(round(0.98), 0.14 * r, 0.1 * r, '#fffaf0').each(12, (i) => { const a = (i / 12) * Math.PI * 2; m.bar([Math.sin(a) * r * 0.76, Math.cos(a) * r * 0.76, 0.22 * r], [Math.sin(a) * r * 0.9, Math.cos(a) * r * 0.9, 0.22 * r], r * (i % 3 ? 0.04 : 0.08), INK) })
  const [h, l] = [(time / 12) * Math.PI * 2, (time % 1) * Math.PI * 2]
  m.bar([0, 0, 0.26 * r], [Math.sin(h) * r * 0.48, Math.cos(h) * r * 0.48, 0.26 * r], r * 0.11, INK).bar([0, 0, 0.3 * r], [Math.sin(l) * r * 0.74, Math.cos(l) * r * 0.74, 0.3 * r], r * 0.07, RED).orb(0, 0, 0.3 * r, r * 0.09, INK)
}, at, turn)
/** A small one that stands on a desk. */
const alarm = (scene: T.Object3D, at: V, time: number, k = 1, turn = 0) => { const g = clock(scene, [at[0], at[1] + 1.0 * k, at[2]], 0.8 * k, time, turn); build(g, (m) => { for (const s of [-1, 1]) m.bar([s * 0.42 * k, -0.7 * k, 0], [s * 0.62 * k, -1.0 * k, 0], 0.12 * k, BRASS).orb(s * 0.45 * k, 1.0 * k, 0, 0.28 * k, BRASS, 0.8) }); return g }
/** A sheet that lies there and is seen from above. What is on it: the text, where, how high, and in which color. */
type Said = [text: string, x: number, z: number, high: number, ink?: string, hand?: boolean]
export function sheet(scene: T.Object3D, at: V, [w, d]: [number, number], what: Said[], turn = 0, paper = PAPER, rules = 0) {
  const g = build(scene, (m) => m.box(0, 0, 0, w, 0.08, d, paper, true), at, turn)
  const t = build(g, (m) => { for (const [text, x, z, high, ink = '#2f3f7a', written = true] of what) m.word(text, x, -z, 0, high, ink, written ? { hand: true } : {}) }, [0, 0.11, 0])
  // lines, a little below every word that is on one, and on down the page
  if (rules) for (let i = -9; i < 9; i++) { const z = what[0][2] + 0.62 + i * rules; if (Math.abs(z) > d / 2 - 0.4) continue; const l = new T.Mesh(new T.PlaneGeometry(w - 1, 0.05).rotateX(-Math.PI / 2), flat('#c9a878')); l.position.set(0, 0.1, z); g.add(l) }
  t.rotation.x = -Math.PI / 2
  return g
}
/** FILED. */
const filed = (g: T.Object3D, at: V, k = 1, turn = 0.16) => { const o = build(g, (m) => { for (const s of [-1, 1]) m.box(0, s * 0.72 * k - 0.04, 0, 3.5 * k, 0.09 * k, 0.02, RED, true).box(s * 1.75 * k, -0.72 * k, 0, 0.09 * k, 1.46 * k, 0.02, RED, true); m.word('FILED', 0, 0, 0.01, 1.0 * k, RED) }, at); o.rotation.set(-Math.PI / 2, 0, turn); return o }
/** The stamp itself. It lies, or stands with its face down. */
const stamp = (scene: T.Object3D, at: V, k = 1) => build(scene, (m) => m.box(0, 0, 0, 2.6 * k, 0.5 * k, 1.3 * k, '#8a4a3a', true).box(0, 0.5 * k, 0, 2.2 * k, 0.3 * k, 1.0 * k, BRASS, true).can(0, 0.8 * k, 0, 0.28 * k, 0.9 * k, DARKWOOD, 0.24 * k, 14).orb(0, 2.0 * k, 0, 0.55 * k, DARKWOOD), at)
const table = (land: string, air: Partial<Air> = {}) => { const { scene } = stage({ sky: [land, land], sun: '#ffe4b4', way: [-0.55, 0.85, 0.5], power: 0.62, over: '#f4e4f4', under: '#c89a88', much: 0.76, shade: 18, ...air }); ground(scene, land, -0.02); build(scene, (m) => m.each(7, (i) => m.box(0, 0, -15 + i * 5, 80, 0.012, 0.06, INK, true))); return scene }
/** Yellow, with six sides, and its point is where it writes. */
export const pencil = (scene: T.Object3D, tip: V, way: V, long = 5, k = 1) => { const w = v(way).normalize(); const p = (t: number) => v(tip).add(w.clone().multiplyScalar(t * k)).toArray() as V; return soft(scene, (c) => c.add(worm([p(0.55), p(long)], [0.17 * k, 0.17 * k], { sides: 6, steps: 2 }), paint('#f0b83a')).add(worm([p(0.14), p(0.6)], [0.05 * k, 0.17 * k], { sides: 6, steps: 2 }), paint('#f4dcb4')).add(worm([p(0), p(0.2)], [0.012 * k, 0.07 * k], { sides: 6, steps: 2 }), paint(INK)).add(worm([p(long), p(long + 0.5)], [0.19 * k, 0.19 * k], { sides: 8, steps: 2 }), paint('#e88a8a'))) }
/** A hand that writes at `tip`, and what it writes with. */
export function writing(scene: T.Object3D, tip: V, k = 1.25, colors = ORLINDS) {
  const way: V = [0.5, 0.8, 0.42]
  const h = grab(scene, { pose: 'pinch', on: v(tip).add(v(way).normalize().multiplyScalar(k * 1.0)).toArray() as V, along: way, to: [-0.7, -0.35, -0.62], palm: [-0.45, -0.85, 0.35], side: 1, from: [tip[0] + 4.6 * k, tip[1] + 3.2, tip[2] + 4.8 * k], size: k, colors })
  return [h, pencil(scene, tip, way, 3.6, k * 0.8)]
}
/** Where a red book has lain for a very long time: the wood is still dark there. He has it with him. */
const gone = (scene: T.Object3D, at: V, turn = 0, k = 1) => build(scene, (m) => m.box(0, 0, 0, 2.6 * k, 0.03, 3.4 * k, '#6f4030', true), at, turn)

// ---------- the room ----------
const [TOP, RING, BACK] = [3.0, [0, 6.4, -9] as V, -9]
type Room = { time: number; /** Which way the lamp is turned: -1 to Orlind's side, 1 to the other one. */ lamp?: number | null; lit?: number; ring?: 'on' | 'snow' | 'shut'; list?: boolean; /** One sees where his book used to lie. */ book?: boolean; cups?: number; wet?: boolean; fallen?: boolean; desks?: boolean; air?: Partial<Air> }
/** Two desks, face to face, seen from the side. Orlind's is on the left. In the wall behind them is the last ring. */
function room({ time, lamp = 0, lit = 1, ring = 'on', list = true, book = false, cups = 0, wet = false, fallen = false, desks = true, air = {} }: Room) {
  const { scene } = stage({ ...HERE, ...air })
  if (ring === 'snow') outside(scene)
  // the wall, with a hole where the ring is
  const w = new T.Shape([new T.Vector2(-44, 0), new T.Vector2(44, 0), new T.Vector2(44, 26), new T.Vector2(-44, 26)])
  if (ring === 'snow') w.holes.push(new T.Path().absarc(RING[0], RING[1], 4.5, 0, Math.PI * 2, true))
  soft(scene, (c) => c.add([new T.ExtrudeGeometry(w, { depth: 0.5, bevelEnabled: false, curveSegments: 40 }).translate(0, 0, BACK - 0.5)], paint(WALL)))
  build(scene, (m) => {
    m.box(0, -0.4, 4, 88, 0.4, 26, FLOOR, true).each(16, (i) => m.box(-42 + i * 5.6, 0, 4, 0.08, 0.02, 26, INK, true))
    m.box(0, 0.02, -1.4, 25, 0.06, 13, CARPET, true).box(0, 0.05, -1.4, 23.4, 0.06, 11.6, '#a14e55', true)
    // a drawer for everything
    for (const k of [-1, 1]) { m.box(k * 24.4, 0, BACK + 1.2, 30, 15.4, 2.4, DARKWOOD, true).box(k * 24.4, 15.4, BACK + 1.2, 31, 0.6, 3, SHELF, true); m.each(10, (i) => m.each(6, (j) => m.box(k * (11 + i * 3), 0.6 + j * 2.5, BACK + 2.5, 2.7, 2.2, 0.3, SHELF, true).box(k * (11 + i * 3), 1.7 + j * 2.5, BACK + 2.75, 1.0, 0.26, 0.2, BRASS, true).box(k * (11 + i * 3), 2.2 + j * 2.5, BACK + 2.7, 1.4, 0.42, 0.06, CREAM, true))) }
    if (desks) for (const k of [-1, 1]) {
      // the desk, and what one sits on
      m.box(k * 3.5, TOP - 0.36, 0, 6.6, 0.36, 5.2, WOOD, true).box(k * 1.2, 0, 0, 1.6, TOP - 0.36, 4.6, DARKWOOD, true).box(k * 5.8, 0, 2.0, 1.4, TOP - 0.36, 0.6, DARKWOOD, true).box(k * 3.6, 0.8, 2.3, 3.4, 1.8, 0.2, '#7a4a3a', true)
      m.can(k * 8.8, 1.9, 0, 1.15, 0.4, '#b8503a', 1.15, 20).can(k * 8.8, 0.2, 0, 0.2, 1.8, INK, 0.2, 9).can(k * 8.8, 0, 0, 1.0, 0.24, INK, 0.7, 14)
      if (k > 0) m.box(k * 9.9, 2.0, 0, 0.3, 3.4, 2.0, '#b8503a', true)
    }
    if (ring === 'shut') m.cut(Array.from({ length: 40 }, (_, i): [number, number] => [Math.cos(i * 0.15708) * 4.5, RING[1] + Math.sin(i * 0.15708) * 4.5]), BACK + 0.05, 0.1, '#43365a')
    if (list) {
      m.box(-3.2, TOP, 1.0, 2.2, 0.06, 3.2, PAPER, true).box(-3.2, 0.1, 2.62, 2.2, TOP, 0.06, PAPER, true).box(-3.2, 0.06, 5.0, 2.2, 0.06, 4.8, PAPER, true).box(4.6, 0.07, 6.4, 17.8, 0.06, 2.2, PAPER, true).box(25, 0.06, 6.4, 24, 0.05, 2.2, PAPER, true)
      m.each(6, (i) => m.box(-3.4, 0.4 + i * 0.42, 2.67, 1.4 - (i % 3) * 0.3, 0.08, 0.02, '#4a5890', true)).each(40, (i) => m.box(-1.5 + i * 0.78, 0.14, 6.3, 0.09, 0.02, 1.4 - (i % 3) * 0.3, '#4a5890', true)).each(6, (i) => m.box(-3.4, 0.13, 3.3 + i * 0.7, 1.4 - (i % 2) * 0.4, 0.02, 0.09, '#4a5890', true))
    }
    if (fallen) { const r = dice(8); m.each(60, () => { const [a, d] = [r() * Math.PI, 1.2 + r() * 4.6]; m.orb(Math.cos(a) * d * 1.1, 0.1, -7.0 + Math.sin(a) * d * 0.95, 0.12 + r() ** 2 * 0.75, '#f2f6ff', 0.32) }) }
    if (cups) for (const k of [-1, 1]) m.can(k * 2.3, TOP, 1.3, 0.34, 0.62, WHITE, 0.42, 14)
  })
  if (wet) for (const [x, z, r] of [[0, -4.6, 2.6], [1.8, -3.4, 1.3], [-2.2, -3.9, 1.1]] as const) { const o = new T.Mesh(new T.CircleGeometry(r, 36).rotateX(-Math.PI / 2).scale(1.4, 1, 0.62), flat('#5f2c40')); o.position.set(x, 0.14, z); const s = new T.Mesh(new T.CircleGeometry(r * 0.4, 24).rotateX(-Math.PI / 2).scale(1.6, 1, 0.3), flat('#c08a9a')); s.position.set(x - r * 0.3, 0.15, z - r * 0.16); scene.add(o, s) }
  if (book) gone(scene, [4.4, TOP, 0.5], -Math.PI / 2 + 0.12, 0.72)
  build(scene, (m) => { if (ring !== 'on') keystone(m, [RING[0], RING[1], BACK + 0.2], 4.7, BRASS, BLUE); m.arch(RING[0], RING[1], BACK + 0.2, 4.7, 0.5, BRASS, 0, 1).each(8, (i) => { const a = (i / 8) * Math.PI * 2 + 0.39; m.glow(Math.cos(a) * 4.8, RING[1] + Math.sin(a) * 4.8, BACK + 0.75, 0.52, '#fff0c0') }).box(0, 0, BACK + 0.7, 7, 1.7, 2.2, SHELF, true).box(0, 0, BACK + 2.4, 5, 0.9, 1.4, SHELF, true) })
  const p = ring === 'on' ? portal(scene, [RING[0], RING[1], BACK + 0.15], 4.4, 0, '#3aa0ff', BRASS) : null
  clock(scene, [0, 14.4, BACK + 0.3], 1.9, time)
  const lamps = lamp === null ? () => {} : turned(scene, [0, TOP, -1.1], lamp, lit)
  return { scene, tick: (s: number) => p?.tick(s), see: (c: T.Camera) => lamps(c) }
}
/** The one lamp. Its shade is turned to one of them, and there it is bright. */
function turned(scene: T.Object3D, at: V, way: number, lit = 1, k = 1) {
  const g = new T.Group()
  g.position.set(...at)
  g.scale.setScalar(k)
  scene.add(g)
  const x = way * 0.95
  build(g, (m) => m.can(0, 0, 0, 0.75, 0.2, BRASS, 0.7, 20).bar([0, 0.1, 0], [-way * 0.22, 1.5, 0], 0.13, BRASS).bar([-way * 0.22, 1.5, 0], [x * 0.6, 2.35, 0], 0.13, BRASS).orb(-way * 0.22, 1.5, 0, 0.18, BRASS))
  const s = build(g, (m) => { m.can(0, -0.34, 0, 0.95, 0.86, '#2f8a62', 0.4, 22).orb(0, 0.56, 0, 0.18, BRASS); if (lit) m.glow(0, -0.36, 0, 0.62, '#fff0b8', 0.62) }, [x, 2.2, 0])
  s.rotation.z = way * 0.42
  if (!lit) return () => {}
  const l = new T.PointLight('#ffce78', 26 * lit * k * k, 13 * k, 1.35)
  l.position.set(x + way * 0.9, 1.6, 0.5)
  g.add(l)
  return halo(g, [x + way * 0.2, 1.75, 0.1], 2.3, '#ffd878', 0.24)
}
/** Where he stands: snow, three villages that one can hardly see, and it goes on snowing. */
function outside(scene: T.Object3D, { x = 0, z = BACK, seed = 4 } = {}) {
  const sky = new T.Mesh(new T.PlaneGeometry(300, 140), flat(SNOWY[0])); sky.position.set(x, 30, z - 90)
  const low = new T.Mesh(new T.PlaneGeometry(300, 30), flat(SNOWY[1])); low.position.set(x, 8, z - 89.6)
  scene.add(sky, low)
  build(scene, (m) => { m.box(x, 0.2, z - 45.6, 260, 0.5, 90, SNOWY[2], true).orb(x - 26, -6, z - 60, 20, SNOWY[3], 0.8).orb(x + 30, -8, z - 70, 26, SNOWY[4], 0.8); for (const [i, [dx, dz]] of ([[-9, -44], [-5.6, -47], [7.4, -52], [11, -50], [14, -55]] as const).entries()) m.box(x + dx, 0.6, z + dz, 2.6, 2, 2.4, SNOWY[5], true).cut([[x + dx - 1.7, 2.6], [x + dx + 1.7, 2.6], [x + dx, 4.2]], z + dz, 2.8, SNOWY[6]).shine(x + dx + (i % 2 ? 0.4 : -0.3), 1.2, z + dz + 1.22, 0.6, 0.7, 0.1, '#ffd98a') })
  snow(scene, [x, 0, z - 9], [34, 20, 14], seed, 150)
}
const snow = (scene: T.Object3D, at: V, [w, h, d]: V, seed: number, many = 120, r = 0.13) => { const roll = dice(seed); return near(scene, (m) => m.each(many, () => { const k = r * (0.6 + roll() * 0.9); m.glow(at[0] + (roll() - 0.5) * w, at[1] + roll() * h, at[2] + (roll() - 0.5) * d, k, '#ffffff') })) }
const [AT_DESK, THERE]: [V, V] = [[-8.7, -0.6, 0], [1.1, 0.7, BACK - 2.9]]
const FACING = -Math.PI / 2 - 0.5
/** He holds it open, from outside, as he has always done. */
const him = (scene: T.Object3D, how: Look & { at?: V; turn?: number } = {}) => { const { at = THERE, turn = Math.PI - 0.18, ...rest } = how; return fairway(scene, at, turn, { wheel: [-1.5, 0, -1.0], left: [-1.3, 4.7, -0.7], ...rest }) }
/** From the side: on the left the room, on the right the snow, and between them the ring, as thick as a hand. */
function between(time: number, o: Parameters<typeof orlind>[3], l: Look, [from, to, fov]: [V, V, number], { ox = -4.0, lx = 4.2 } = {}) {
  const { scene } = stage({ ...HERE, sky: [SNOWY[0], SNOWY[0]], power: 0.55, much: 0.74, over: '#d8d0f0' })
  const sky = new T.Mesh(new T.PlaneGeometry(200, 120), flat(SNOWY[0])); sky.position.set(100, 20, -30); scene.add(sky)
  build(scene, (m) => {
    m.box(-40, 0, -12, 80, 40, 1, WALL, true).box(-40, -0.4, 0, 80, 0.4, 60, FLOOR, true).box(-14, 0.02, 0, 24, 0.06, 12, CARPET, true).box(-20, 0, -10.6, 20, 15.4, 2.4, DARKWOOD, true)
    m.each(6, (i) => m.each(6, (j) => m.box(-12.6 - i * 3, 0.6 + j * 2.5, -9.3, 2.7, 2.2, 0.3, SHELF, true).box(-12.6 - i * 3, 1.7 + j * 2.5, -9.05, 1.0, 0.26, 0.2, BRASS, true)))
    m.box(40, 0.0, 0, 80, 0.5, 60, SNOWY[2], true).orb(22, -8, -26, 18, SNOWY[3], 0.8).orb(44, -9, -26, 22, SNOWY[4], 0.8)
    for (const [dx, dz] of [[13, -22], [16.6, -24]] as const) m.box(dx, 4.6, dz + 3, 2.4, 1.8, 2, SNOWY[5], true).cut([[dx - 1.6, 6.4], [dx + 1.6, 6.4], [dx, 7.8]], dz + 3, 2.4, SNOWY[6]).shine(dx, 5.1, dz + 4.05, 0.6, 0.7, 0.1, '#ffd98a')
    m.box(-3.4, 0, 0, 6.4, 0.5, 9.6, SHELF, true)
  })
  const g = new T.Group(); g.rotation.y = Math.PI / 2; g.position.set(0, 6.9, 0); scene.add(g)
  build(g, (m) => { keystone(m, [0, 0, 0], 6.2, BRASS, BLUE).arch(0, 0, 0, 6.2, 0.55, BRASS, 0, 1); m.each(10, (i) => { const a = (i / 10) * Math.PI * 2 + 0.3; m.orb(Math.cos(a) * 6.4, Math.sin(a) * 6.4, 0, 0.6, '#fff0c0') }) })
  clock(scene, [-7.4, 13.0, -11.3], 1.7, time)
  snow(scene, [13, 0, -3], [24, 18, 22], 12, 130)
  const [a, b] = [orlind(scene, [ox, 0.5, 0], -Math.PI / 2 - 0.12, { tall: TALL, ...o }), him(scene, { at: [lx, 0.5, 0], turn: Math.PI / 2 + 0.12, wheel: [-1.0, 0, 1.9], left: [-1.1, 4.7, 0.4], ...l })]
  return shot(scene, lens(fov, from, to), [a.root, b.root], [a.alien, b.alien])
}
/** One of the two, close by, with what is behind them. */
function face(who: 'o' | 'l', time: number, how: Record<string, unknown>, [from, to, fov]: [V, V, number], more?: (scene: T.Scene) => T.Object3D[]) {
  if (who === 'l') { const r = room({ time, ring: 'snow', list: false, lamp: null }); const l = him(r.scene, how as Look); const all = more?.(r.scene) ?? []; const camera = lens(fov, from, to); return shot(r.scene, camera, [l.root, ...all], [l.alien], () => r.see(camera)) }
  // seen from out there, so that the room is behind Orlind
  const { scene } = stage({ ...HERE, power: 0.5, much: 0.72, way: [0.3, 0.7, -0.8] })
  build(scene, (m) => { m.box(0, 0, 14, 80, 30, 1, '#6a5684', true).box(0, -0.4, 0, 80, 0.4, 40, FLOOR, true); for (const k of [-1, 1]) m.each(5, (i) => m.each(6, (j) => m.box(k * (6 + i * 3), 0.6 + j * 2.5, 13.2, 2.7, 2.2, 0.4, SHELF, true).box(k * (6 + i * 3), 1.7 + j * 2.5, 12.9, 1.0, 0.26, 0.2, BRASS, true))); m.box(-7, 2.6, 7, 7, 0.4, 5, WOOD, true) })
  turned(scene, [-7, 3.0, 7], 1, 1)
  const o = orlind(scene, [0, 0, 0], 0, how as Parameters<typeof orlind>[3])
  const all = more?.(scene) ?? []
  return shot(scene, lens(fov, from, to), [o.root, ...all], [o.alien])
}

// ---------- forty small rings ----------
/** Where each of them is, who is on the list for it, and whether anybody comes. */
const BLUE = '#3aa0ff'
const RINGS: { land: string; sky: string[]; thing: (m: Mark) => void; comes?: string; shut?: boolean; turn?: number }[] = [
  { land: '#c98a4a', sky: ['#5a3f7e', '#b85c80', '#f8a85a'], thing: (m) => m.box(-7, 0, -12, 5, 9, 4, '#8a5a6a', true).box(8, 0, -14, 6, 13, 4, '#7a4a62', true).shine(8, 8, -11.8, 1.4, 1.8, 0.2, '#ffd98a') },
  { land: '#7fae5a', sky: ['#3f7f9a', '#8cc0b0', '#f0e4a0'], thing: (m) => m.glow(-11, -1, -14, 7, '#4f8f52').glow(9, -3, -16, 9, '#5f9a55') },
  { land: '#e4eaf4', sky: ['#4a5a94', '#8a9ac8', '#d0dcf0'], thing: (m) => m.cut([[-14, 0], [-2, 0], [-8, 12]], -16, 2, '#b8c8e4').cut([[3, 0], [15, 0], [10, 9]], -18, 2, '#a8badc'), comes: 'goblin' },
  { land: '#4a4a72', sky: ['#1b1f4a', '#2a3068', '#4a5088'], thing: (m) => m.each(9, (i) => m.box(-12 + i * 3, 0, -14, 2.4, 5 + ((i * 5) % 7), 3, '#34346a', true)).shine(-3, 3, -12.4, 0.8, 1, 0.2, '#ffd98a') },
  { land: '#d8a05a', sky: ['#c86a4a', '#f0a05a', '#ffd88a'], thing: (m) => m.glow(9, 14, -30, 4.4, '#fff0c0').cut([[-15, 0], [-3, 0], [-9, 8]], -16, 2, '#b87a4a'), shut: true },
  { land: '#5a7a8a', sky: ['#24405a', '#3f6a80', '#7aa8a8'], thing: (m) => m.box(-8, 0, -12, 7, 5, 3, '#3a5a6a', true).can(9, 0, -12, 0.4, 11, '#2f4a5a', 0.3, 8).glow(9, 11.6, -12, 0.8, '#fff0b0'), comes: 'moth' },
  { land: '#a87a9a', sky: ['#5a3f7a', '#a05a90', '#f0a0a8'], thing: (m) => m.can(-9, 0, -12, 0.7, 7, '#6a4a6a', 0.5, 9).glow(-9, 9, -12, 3.8, '#e88ab0').can(9, 0, -15, 0.7, 8, '#6a4a6a', 0.5, 9).glow(9, 10, -15, 4.2, '#d87aa0') },
  { land: '#c0b8a8', sky: ['#6a7a8a', '#9aa8b0', '#d8dcd4'], thing: (m) => m.box(0, 0, -14, 30, 4, 2, '#8a8a88', true).each(5, (i) => m.box(-12 + i * 6, 4, -14, 2.2, 1.6, 2, '#8a8a88', true)), shut: true },
  { land: '#8a6a4a', sky: ['#1f2348', '#3a3a68', '#7a5a7a'], thing: (m) => m.box(9, 0, -12, 7, 6, 4, '#5a3f4a', true).cut([[4.4, 6], [13.6, 6], [9, 10]], -12, 5, '#3f2f42').shine(9, 2, -9.8, 1.6, 2, 0.2, '#ffd98a') },
  { land: '#6a9a8a', sky: ['#2f6a7a', '#5fa0a0', '#c8e0b8'], thing: (m) => m.box(0, 0.05, -14, 60, 0.1, 12, '#4a8a9a', true).cut([[-10, 1], [-4, 1], [-5, -0.2], [-9, -0.2]], -10, 2, '#7a4a3a').can(-7, 1, -10, 0.14, 5, DARKWOOD, 0.1, 7) },
  { land: '#b86a4a', sky: ['#4a2a4a', '#8a3f4a', '#e87a4a'], thing: (m) => m.cut([[-13, 0], [-3, 0], [-6, 9], [-9, 9]], -16, 2, '#6a3a42').glow(-7.5, 9.6, -16, 1.6, '#ffb04a'), shut: true },
  { land: '#5f5f84', sky: ['#14183f', '#20265a', '#343c78'], thing: (m) => m.each(30, (i) => m.glow(-18 + ((i * 7.3) % 36), 9 + ((i * 3.7) % 13), -40, 0.14 + (i % 3) * 0.05, '#ffffff')), shut: true },
]
function reading(i: number): Printed {
  const r = RINGS[i]
  const { scene } = stage({ sky: r.sky, sun: '#ffe0b8', way: [-0.45, 0.8, 0.6], power: 0.7, over: '#dcd0ff', under: '#8a6a7a', much: 0.72, shade: 34 })
  ground(scene, r.land)
  build(scene, r.thing)
  const side = i % 2 ? 1 : -1
  build(scene, (m) => m.box(-side * 2.6, 0, -4.4, 6, 0.6, 2.4, '#6a5a62', true))
  const p = r.shut ? null : portal(scene, [-side * 2.6, 4.3, -4.4], 3.5, side * 0.2, '#3aa0ff', '#b9744a')
  if (r.shut) { build(scene, (m) => keystone(m, [0, 0, 0], 3.7, '#b9744a', null).arch(0, 0, 0, 3.7, 0.42, '#b9744a', 0, 1), [-side * 2.6, 4.3, -4.4], side * 0.2) }
  const o = orlind(scene, [side * 3.4, 0, 0.4], Math.PI + side * 0.75, { left: { on: [-0.5, 4.15, -1.35], along: [0, 0.4, -0.2], palm: [1, 0, 0], grip: 'hold' }, right: { on: [0.55, 4.1, -1.35], along: [0, 0.4, -0.2], palm: [-1, 0, 0], grip: 'hold' }, look: [0, 4.4, -1.4] })
  const l = build(o.root, (m) => { m.box(0.02, 3.5, -1.42, 1.3, 1.6, 0.06, PAPER, true).box(0.02, 1.9, -1.36, 1.3, 1.6, 0.05, PAPER, true); m.each(6, (j) => m.box(-0.05, 4.8 - j * 0.24, -1.36, 0.9 - (j % 3) * 0.2, 0.05, 0.03, '#4a5890', true)) })
  const folk = cast(scene)
  const who = r.comes ? [folk.add(r.comes, 40 + i, [-side * 1.2, 0, -1.6], Math.PI - side * 0.5, { feel: 'happy', speed: 4, size: 0.9 }).root] : []
  return shot(scene, lens(36, [0, 5.4, 19], [0, 4.7, 0]), [o.root, l, ...who], [o.alien], (_, s) => { p?.tick(s); folk.tick(s) })
}

export const AFTER: Record<string, Panel> = {
  // The cover. He holds it open for whoever reads
  'after-0': { size: [1440, 1800], share: 0.62, make: () => {
    const { scene } = stage({ ...HERE, power: 0.6, much: 0.78, over: '#d8d4ff' })
    outside(scene, { z: -2 })
    const w = new T.Shape([new T.Vector2(-40, -10), new T.Vector2(40, -10), new T.Vector2(40, 50), new T.Vector2(-40, 50)])
    w.holes.push(new T.Path().absarc(0, 6.6, 6.0, 0, Math.PI * 2, true))
    soft(scene, (c) => c.add([new T.ExtrudeGeometry(w, { depth: 0.4, bevelEnabled: false, curveSegments: 50 })], paint('#2c2350')))
    build(scene, (m) => keystone(m, [0, 6.6, 0.5], 6.2, BRASS, BLUE).arch(0, 6.6, 0.5, 6.2, 0.6, BRASS, 0, 1).each(12, (i) => { const a = (i / 12) * Math.PI * 2 + 0.26; m.glow(Math.cos(a) * 6.3, 6.6 + Math.sin(a) * 6.3, 1.2, 0.58, '#fff0c0') }).box(0, -10, 2, 60, 10, 6, '#3d2c50', true).box(0, 0, 2.4, 8, 0.6, 5, '#4a3560', true))
    const g = fairway(scene, [0.9, 0.6, -2.4], Math.PI - 0.1, { feel: 'happy', nod: 0.06, wheel: [-1.7, 0, -0.6], left: [-1.45, 4.7, -0.5], right: [1.7, 4.9, -2.3], does: 'open', palm: [0.1, 1, 0], to: [0.35, 0.05, -1] })
    snow(scene, [0, -1, 5], [22, 26, 5], 9, 46, 0.2)
    return shot(scene, lens(44, [0, 12.2, 33], [0, 12.2, 0]), [g.root], [g.alien])
  } },
  // 1. Two desks
  'after-1a': { size: [1850, 620], share: 1, make: () => {
    const r = room({ time: 6, lamp: -0.7 })
    const o = orlind(r.scene, AT_DESK, FACING, { sits: true, right: { on: [0.75, 3.85, -2.2], along: [0.5, 0.75, 0.5], to: [-0.5, -0.5, -0.8], palm: [-0.5, -0.85, 0.2], grip: 'pinch' }, left: { at: [-0.7, 3.62, -1.9], does: 'flat', palm: [0, -1, 0], to: [0.3, 0, -1] }, look: [-4, 3, 1], feel: 'neutral' })
    const p = pencil(o.root, [0.42, 3.5, -2.55], [0.5, 0.75, 0.5], 2.6, 0.55)
    const camera = lens(32, [0, 9.4, 34], [0, 7.2, 0])
    return shot(r.scene, camera, [o.root, p], [o.alien], (_, s) => { r.tick(s); r.see(camera) })
  } },
  'after-1b': { size: [1900, 480], share: 1, make: () => {
    const { scene } = stage({ ...HERE, power: 0.34 })
    build(scene, (m) => { m.box(0, -1, 0, 60, 1, 12, WOOD, true).box(0, 0, -14, 90, 30, 1, WALL, true).can(14, -0.4, -7, 1.6, 0.5, '#b8503a', 1.6, 20).box(16.4, 0.4, -7, 0.5, 5, 3.4, '#b8503a', true); m.each(12, (i) => m.box(-38 + i * 7, 2.6, -13, 6.2, 5, 0.6, SHELF, true).box(-38 + i * 7, 4.8, -12.6, 2.2, 0.6, 0.4, BRASS, true)) })
    const see = turned(scene, [-1.4, 0, 0], 0.55, 1.4, 2.1)
    const h = grab(scene, { pose: 'pinch', on: [-1.15, 4.7, 1.55], along: [0.4, -0.7, 0], to: [0.8, 0.1, -0.5], palm: [0.4, -0.2, -0.9], side: -1, from: [-9.5, 1.0, 6.2], size: 1.4, colors: ORLINDS })
    alarm(scene, [-8.4, 0, -2.4], 6.1, 1.7, 0.3)
    // it rains on the window
    const camera = lens(24, [0.6, 4.4, 24], [0.6, 2.9, 0])
    return shot(scene, camera, [h], [], () => see(camera))
  } },
  'after-1c': { size: [900, 800], share: 0.22, make: () => {
    const { scene } = stage({ sky: ['#2a2658', '#43356e', '#74477e', '#a85a78'], sun: '#ffc896', way: [-0.5, 0.7, 0.7], power: 0.6, over: '#c8b0f4', under: '#6a4a68', much: 0.7 })
    ground(scene, '#5a5078')
    build(scene, (m) => {
      m.box(0, 0.04, -20, 5, 0.04, 60, '#8a7a98', true)
      for (const [x, h] of [[-9, 11], [-15, 16], [9.6, 14], [15.6, 9]]) m.box(x, 0, -18, 5, h, 6, '#453b6c', true).shine(x + (x < 0 ? 1 : -1), h - 4, -14.9, 1.1, 1.6, 0.2, '#ffd98a')
      m.lamp(3.6, -8, 7, '#ffe0a0')
      // the frame, and the sill
      m.box(-6.4, -2, 5, 1.0, 18, 0.8, WALL, true).box(6.4, -2, 5, 1.0, 18, 0.8, WALL, true).box(0, -2, 5, 0.4, 18, 0.5, SHELF, true).box(0, 5.6, 5, 13, 0.4, 0.5, SHELF, true).box(0, -1.4, 5.4, 14, 1.6, 1.4, SHELF, true)
    })
    const roll = dice(5)
    near(scene, (m) => m.each(60, () => { const [x, y, z] = [(roll() - 0.5) * 18, roll() * 13, -6 + roll() * 9]; m.bar([x, y, z], [x - 0.3, y + 1.2, z], 0.07, '#cfd8ff') }))
    return shot(scene, lens(33, [0, 5.6, 22], [0, 5.0, 0]), [])
  } },
  // 2. Eight pages
  'after-2a': { size: [1300, 640], share: 0.42, make: () => {
    const scene = table('#8a5a4a')
    build(scene, (m) => m.box(0, 0, -5.4, 40, 14, 1, '#4f6a58', true).box(0, 0.1, -4.8, 40, 1.2, 0.3, BRASS, true).box(-9, 0, -5, 1, 16, 1.6, CREAM, true).box(9.6, 0, -5, 1, 16, 1.6, CREAM, true))
    const s = sheet(scene, [0.3, 0.05, -1.2], [8.2, 6.0], [['PEACE', 0, -1.5, 1.5], ['No more open portals', 0, 0.3, 0.86], ['from midnight on', 0, 1.6, 0.95]], 0.07, WHITE)
    return shot(scene, lens(30, [0.2, 13.4, 11.4], [0.2, 0.6, -1.9]), [s])
  } },
  'after-2b': { size: [1500, 600], share: 0.52, make: () => {
    const scene = table(WOOD)
    const s = sheet(scene, [-1.4, 0, 0.4], [9, 13], [['4,017   Tilt, the hill road', 0, -2.8, 0.62], ['4,018   Vesper, Lampwharf', 0, -1.4, 0.62], ['4,019   Linger, this room', 0, 0.0, 0.62]], 0.04, PAPER, 1.4)
    const all = writing(scene, [2.5, 0.14, 0.5], 1.45)
    const a = alarm(scene, [5.6, 0, -3.4], 6.35, 1.3, 0.1)
    return shot(scene, lens(30, [-1.6, 13, 9.4], [-1.6, 0.3, -0.5]), [s, a, ...all])
  } },
  'after-2c': { size: [1850, 600], share: 1, make: () => {
    const { scene } = stage({ sky: ['#2a2658', '#43356e', '#74477e', '#b86074', '#f0905e'], sun: '#ffc896', way: [-0.5, 0.7, 0.7], power: 0.7, over: '#c8b0f4', under: '#6a4a68', much: 0.7, shade: 50, stars: 50 })
    ground(scene, '#7a6a8a')
    build(scene, (m) => {
      m.box(-13, 0, -12, 34, 26, 12, '#5f5478', true).box(-13, 26, -12, 36, 1.2, 14, '#7a6a94', true)
      for (const x of [-26, -20, -6.4, 0]) for (const y of [8, 16]) m.box(x, y - 0.3, -5.8, 3.4, 5, 0.4, INK, true).shine(x, y, -5.6, 2.7, 4.4, 0.3, y > 9 && x > -8 ? '#ffd98a' : '#8a7aa8')
      m.box(-13, 5.0, -5.8, 6.6, 9.4, 0.4, CREAM, true).shine(-13, 5.0, -5.5, 5.2, 8.4, 0.3, '#ffcf7a').word('OFFICE OF SHORT DISTANCES', -13, 16.6, -5.7, 1.35, CREAM)
      m.each(6, (i) => m.box(-13, 0, -4.4 + i * 1.5, 9 + i * 0.9, 5 - i * 0.84, 1.5, '#8f82a8', true))
      // the list: over every step, across the street, and on
      m.each(6, (i) => m.box(-13, 5.02 - i * 0.84, -4.4 + i * 1.5, 2.4, 0.06, 1.54, PAPER, true).box(-13, 4.2 - i * 0.84, -3.62 + i * 1.5, 2.4, 0.88, 0.05, PAPER, true))
      m.box(-13, 0.05, 7.0, 2.4, 0.06, 5.6, PAPER, true).box(11, 0.06, 9.0, 50, 0.06, 2.4, PAPER, true).each(66, (i) => m.box(-11.4 + i * 0.72, 0.13, 8.9, 0.1, 0.02, 1.6 - (i % 3) * 0.4, '#4a5890', true)).each(16, (i) => m.box(-13.1, 0.12, 4.6 + i * 0.3, 1.5 - (i % 3) * 0.3, 0.02, 0.09, '#4a5890', true))
      for (const [x, h] of [[12, 22], [22, 30], [33, 18]]) m.box(x, 0, -20, 9, h, 8, '#4a4070', true).shine(x - 2, h - 7, -15.8, 1.6, 2.4, 0.2, '#ffd98a')
      m.lamp(9, 1.6, 11, '#ffe0a0')
    })
    clock(scene, [-13, 21.6, -5.6], 2.2, 7)
    const folk = cast(scene)
    folk.add('pouch', 71, [6.6, 0, 5.6], Math.PI + 0.5, { feel: 'curious' }); folk.add('toad', 74, [17.6, 0, 6.0], Math.PI - 0.6, { feel: 'surprised', kind: 'child' })
    return shot(scene, lens(37, [4, 13, 42], [2, 9.2, -4]), folk.roots(), [], (_, s) => folk.tick(s))
  } },
  // 3. The drawer
  'after-3a': { size: [1300, 790], share: 0.46, make: () => {
    const { scene } = stage({ ...HERE, power: 0.5, much: 0.7, shade: 26 })
    build(scene, (m) => { m.box(0, -0.4, 6, 60, 0.4, 30, FLOOR, true).box(0, 0, -3, 60, 20, 2, DARKWOOD, true); m.each(12, (i) => m.each(6, (j) => { if (i === 6 && j === 1) return; m.box(-17.6 + i * 3.2, 0.5 + j * 2.7, -1.9, 2.9, 2.4, 0.3, SHELF, true).box(-17.6 + i * 3.2, 1.8 + j * 2.7, -1.65, 1.0, 0.26, 0.2, BRASS, true).box(-17.6 + i * 3.2, 2.3 + j * 2.7, -1.7, 1.4, 0.42, 0.06, CREAM, true) }))
      m.box(1.6, 3.2, -1.9, 2.9, 2.4, 0.1, INK, true).box(1.6, 3.2, -0.6, 2.7, 0.2, 2.6, SHELF, true).box(1.6, 3.2, 0.7, 2.9, 2.2, 0.3, SHELF, true).box(1.6, 4.3, 0.95, 1.0, 0.26, 0.2, BRASS, true); for (const k of [-1, 1]) m.box(1.6 + k * 1.3, 3.2, -0.6, 0.12, 1.8, 2.6, SHELF, true); m.box(1.5, 4.6, -0.5, 2.0, 0.9, 1.4, PAPER, true) })
    clock(scene, [-6.4, 11.6, -1.4], 1.7, 7.7)
    const o = orlind(scene, [-1.9, 0, 1.4], Math.PI + 1.05 - Math.PI - 1.9, { right: { on: [0.6, 4.72, -2.15], along: [1, 0, -0.5], palm: [0, -1, 0.1], to: [0, 0, -1], grip: 'hold' }, left: { at: [-0.9, 3.0, -0.3] }, feel: 'curious', look: [1.6, 4.6, -0.4] })
    return shot(scene, lens(36, [-1.4, 8.0, 18.5], [-1.4, 6.4, 0]), [o.root], [o.alien])
  } },
  'after-3b': { size: [1000, 1100], share: 0.3, make: () => {
    const scene = table(SHELF)
    const s = sheet(scene, [0, 0, 0], [9, 8.4], [['A door has two sides.', 0, -2.6, 0.8], ['There were 214 of them.', 0, -1.2, 0.74], ['Watch yours.', 0, 0.7, 1.05, RED]], -0.05)
    filed(s, [-2.0, 0.13, 3.0], 1.0, 0.14)
    return shot(scene, lens(38, [0, 15, 5.4], [0, 0, 0.2]), [s])
  } },
  'after-3c': { size: [1000, 1130], share: 0.3, make: () => {
    const scene = table(SHELF)
    const s = sheet(scene, [0, 0, 0], [9, 8.4], [['SIGNAL STATION 9', 0, -3.0, 0.6, INK, false], ['Nine lamps, out.', 0, -1.4, 0.94], ['Is somebody', -0.4, 0.0, 0.7], ['looking into it?', 0.2, 1.1, 0.7]], 0.06, '#f4ead8')
    filed(s, [1.7, 0.13, 2.9], 1.0, -0.12)
    return shot(scene, lens(38, [0, 15, 5.4], [0, 0, 0.2]), [s])
  } },
  'after-3d': { size: [1000, 810], share: 0.24, make: () => {
    const { scene } = stage({ ...HERE, power: 0.5, much: 0.72, shade: 16 })
    build(scene, (m) => { m.box(0, -1, 0, 40, 1, 14, WOOD, true).box(0, 0, -12, 60, 30, 1, WALL, true) })
    const s = stamp(scene, [0, 0, 0], 1.5)
    const a = alarm(scene, [-3.9, 0, -2.6], 7.9, 1.1, 0.3)
    return shot(scene, lens(30, [1.4, 5.4, 12.4], [-0.7, 1.4, 0]), [s, a])
  } },
  'after-3e': { size: [1650, 600], share: 0.6, make: () => {
    const r = room({ time: 7.9, lamp: -1, list: false, ring: 'shut', book: true })
    const camera = lens(26, [2.4, 10.4, 16], [5.0, 3.1, 0])
    return shot(r.scene, camera, [], [], () => r.see(camera))
  } },
  // 4. Reading them out
  ...Object.fromEntries(RINGS.map((_, i): [string, Panel] => [`after-4${'abcdefghijkl'[i]}`, { size: [900, 640], share: 0.26, make: () => reading(i) }])),
  // 5. Vesper, a quarter to twelve
  'after-5a': { size: [1700, 780], share: 0.6, make: () => feast((scene, folk) => {
    const o = orlind(scene, [3.6, DECK, 2.4], Math.PI - 0.35, { left: { on: [-0.5, 4.15, -1.35], along: [0, 0.4, -0.2], palm: [1, 0, 0], grip: 'hold' }, right: { on: [0.55, 4.1, -1.35], along: [0, 0.4, -0.2], palm: [-1, 0, 0], grip: 'hold' }, look: [3, 5.6, 5] })
    const l = paperIn(o.root)
    return { who: [o.root, l, ...folk.roots()], live: [o.alien], camera: lens(36, [0.4, 8, 23], [-0.6, 8.0, -4]) }
  }) },
  'after-5b': { size: [1000, 660], share: 0.32, make: () => feast((scene, folk) => {
    const kid = nim().at(0.2, DECK, 6.4, Math.PI + 0.12).face('worried', [0, 5, 30])
    kid.root.scale.setScalar(0.78)
    scene.add(kid.root)
    return { who: [kid.root, ...folk.roots()], camera: lens(38, [0.6, 4.8, 17.5], [0, 5.4, -2]), tick: (s) => kid.live(s, { speed: 4 }) }
  }) },
  'after-5c': { size: [1600, 760], share: 0.55, make: () => {
    const { scene } = wharf(PIT)
    const p = portal(scene, [-7.2, DECK + 4.0, -4], 3.6, 0.5)
    build(scene, (m) => m.box(0, 0, 0, 5, 0.8, 2.4, DARKWOOD, true), [-7.2, DECK - 0.1, -4.2], 0.5)
    const kid = nim().at(-2.4, DECK, 0.6, -Math.PI / 2 - 0.25).face('worried', [4, 9, 1])
    kid.root.scale.setScalar(0.7)
    scene.add(kid.root)
    const o = orlind(scene, [3.2, DECK, 0], Math.PI / 2 + 0.35, { left: { at: [-0.8, 3.7, -1.5], does: 'open', palm: [0.2, 1, 0], to: [0, 0.1, -1] }, right: { on: [0.9, 3.2, -0.5], along: [0, 1, 0.1], palm: [-1, 0, 0], grip: 'hold' }, look: [-2.4, 4, 0.6], lean: 0.06 })
    const l = build(o.root, (m) => m.box(0.9, 1.6, -0.62, 0.08, 2.0, 1.3, PAPER, true))
    return shot(scene, lens(35, [0.2, 6, 20], [0.2, 6.2, 0]), [kid.root, o.root, l], [o.alien], (_, s) => { p.tick(s); kid.live(s) })
  } },
  'after-5d': { size: [1300, 360], share: 0.42, make: () => {
    const scene = table('#6a5478')
    const s = sheet(scene, [0, 0, 0], [13, 9], [['Tarrow, Hesk.  Sails.', -0.6, -1.7, 0.8], ['Vane, Orrin.  Lamps.', -0.6, 0.0, 0.8], ['Weck, Ansa.', -2.3, 1.7, 0.8]], 0, PAPER, 1.7)
    tickMark(s, 4.2, -1.75)
    return shot(scene, lens(17, [0.6, 14, 4.6], [0.6, 0, 0.0]), [s])
  } },
  'after-5e': { size: [1300, 360], share: 0.36, make: () => {
    const scene = table('#6a5478')
    const s = sheet(scene, [-3, 0, 0], [13, 9], [['Tarrow, Hesk.  Sails.', -0.6, -1.7, 0.8], ['Vane, Orrin.  Lamps.', -0.6, 0.0, 0.8], ['Weck, Ansa.', -2.3, 1.7, 0.8]], 0, PAPER, 1.7)
    tickMark(s, 4.2, -1.75); tickMark(s, 4.2, -0.05)
    const all = writing(scene, [1.75, 0.16, -0.62], 1.3)
    return shot(scene, lens(19, [0.4, 13, 4.6], [0.4, 0, -0.3]), [s, ...all])
  } },
  // 6. They go out, from the edge to the middle
  'after-6': { size: [1920, 1080], share: 1, make: () => {
    const { scene } = stage({ sky: ['#0f1338', '#151a48', '#1e2458', '#2c3470', '#41508c', '#5f74a4'], sun: '#a8b8ff', way: [-0.5, 0.7, 0.6], power: 0.6, over: '#a8b0f4', under: '#4a4478', much: 0.72, stars: 220, shade: 160 })
    ground(scene, '#262a5a')
    const roll = dice(33)
    const rings: ReturnType<typeof halo>[] = []
    build(scene, (m) => {
      for (let i = 0; i < 64; i++) {
        const [a, d] = [roll() * Math.PI * 2, 22 + Math.sqrt(roll()) * 118]
        const [x, z] = [Math.cos(a) * d * 1.25, -78 + Math.sin(a) * d * 0.55]
        if (Math.abs(x) < 15 && z > -80) continue
        const [w, h] = [5 + roll() * 4, 18 + roll() * 26]
        const c = ['#3a3f78', '#444a86', '#333868'][i % 3]
        m.box(x, 0, z, w, h, w, c, true).box(x, h, z, w * 1.3, 0.9, w * 1.3, '#565c9a', true)
        const on = false as boolean
        m.arch(x, h + 5.4, z, 3.7, 0.55, on ? '#8a7a5a' : '#5a5f8a', 0, 1).box(x, h + 0.9, z, 2, 1.2, 1.4, '#565c9a', true)
        if (on) { m.glow(x, h + 5.4, z, 2.9, '#6ac0ff', 1); rings.push(halo(scene, [x, h + 5.4, z], 7, '#3aa0ff', 0.26)) }
        else if (roll() < 0.3) m.shine(x, h * 0.6, z + w / 2 + 0.05, 1.1, 1.5, 0.2, '#ffd98a')
      }
      // the one with the two desks
      m.box(0, 0, -58, 22, 26, 14, '#565c98', true).box(0, 26, -58, 24, 1.4, 16, '#6d74b0', true).cut([[-12, 27.4], [12, 27.4], [0, 36]], -58, 15, '#3a3f74').box(0, 7.6, -50.8, 12.6, 9.6, 0.5, '#8a90c8', true).shine(0, 8.2, -50.5, 11, 8.4, 0.4, '#8fd4ff')
      m.box(0, 8.2, -50.2, 0.5, 8.4, 0.3, '#565c98', true)
    })
    clock(scene, [0, 21.6, -50.7], 2.7, 11.83)
    const win = halo(scene, [0, 12.4, -49.6], 8.6, '#6ac8ff', 0.2)
    const camera = lens(40, [0, 34, 40], [0, 18.5, -60])
    return shot(scene, camera, [], [], () => { win(camera); for (const r of rings) r(camera) }, { reach: 480 })
  } },
  // 7. Five to
  'after-7a': { size: [1900, 580], share: 1, make: () => {
    const r = room({ time: 11.92, ring: 'snow', lamp: -0.7 })
    const l = him(r.scene, { wheel: [-1.6, 0, -0.7], left: [-1.4, 4.7, -0.5], right: [2.7, 6.5, -2.5], does: 'flat', palm: [0, 0, -1], to: [0.5, 0.85, 0] })
    const o = orlind(r.scene, [-7.4, 0.1, 3.4], -0.95, { tall: TALL, left: { at: [-0.95, 2.9, -0.2] }, right: { on: [0.9, 3.2, -0.5], along: [0, 1, 0.1], palm: [-1, 0, 0], grip: 'hold' }, look: [0, 7, -9] })
    const p = build(o.root, (m) => m.box(0.9, 1.6, -0.62, 0.08, 2.0, 1.3, PAPER, true))
    const camera = lens(34, [2.4, 8.6, 30], [0.4, 7.4, -2])
    return shot(r.scene, camera, [l.root, o.root, p], [l.alien, o.alien], () => r.see(camera))
  } },
  'after-7b': { size: [1300, 660], share: 0.45, make: () => {
    const scene = table(WOOD)
    const s = sheet(scene, [0, 0, -1.6], [11, 10], [['Ollery, Pim.', -2.2, -1.4, 0.72], ['Arrel, Mott.', -2.2, 0.1, 0.72], ['Fairway, Lorrimer.', -1.0, 1.7, 0.86]], 0.02, PAPER, 1.55)
    tickMark(s, 4.0, -1.5); tickMark(s, 4.0, 0.0)
    const a = alarm(scene, [7.0, 0, -1.4], 11.92, 1.3, 0.2)
    return shot(scene, lens(28, [1.2, 13, 7.4], [1.0, 0, -0.7]), [s, a])
  } },
  'after-7c': { size: [1400, 570], share: 0.52, make: () => face('l', 11.93, { feel: 'happy', right: [2.4, 6.4, -2.2], does: 'flat', palm: [0, 0, -1], to: [0.45, 0.9, 0], wheel: [-1.5, 0, -0.8], left: [-1.35, 4.7, -0.5] }, [[0, 7.6, 8.6], [0.4, 6.9, -9], 32]) },
  // 8. One step
  'after-8a': { size: [1600, 740], share: 0.55, make: () => over(11.94, { left: { at: [-0.95, 2.9, -0.2] }, right: { at: [0.95, 2.9, -0.2] } }, { feel: 'happy', right: [1.9, 5.6, -1.6], does: 'open', palm: [0, 1, 0], to: [0.7, 0.2, -0.5] }) },
  'after-8b': { size: [1150, 720], share: 0.42, make: () => face('o', 11.94, { right: { at: [0.55, 4.0, -1.9], does: 'open', palm: [-0.3, 1, 0], to: [0, 0.15, -1] }, left: { at: [-0.95, 2.9, -0.2] }, look: [-0.4, 8, -10], lean: 0.05 }, [[-1.0, 6.4, -11.6], [0, 5.3, 0], 32]) },
  'after-8c': { size: [800, 1090], share: 0.3, make: () => face('l', 11.95, { feel: 'happy', aside: 0.16, nod: 0.1 }, [[1.2, 8.4, 1.6], [0.95, 8.5, -12], 28]) },
  'after-8d': { size: [1200, 910], share: 0.42, make: () => between(11.95, { left: { at: [-0.95, 2.9, -0.2] }, right: { at: [0.95, 2.9, -0.2] }, look: [4, 9, 0] }, { feel: 'neutral', right: [1.0, 3.9, -0.2], nod: 0.18 }, [[0, 7.2, 24], [0, 7.0, 0], 36]) },
  'after-8e': { size: [760, 1110], share: 0.26, make: () => face('o', 11.95, { left: { at: [-0.95, 2.9, -0.2] }, right: { at: [0.95, 2.9, -0.2] }, look: [-0.2, 9, -10], feel: 'curious' }, [[-0.5, 6.4, -7.4], [0, 6.0, 0], 30]) },
  'after-8f': { size: [900, 1120], share: 0.36, make: () => face('l', 11.96, { feel: 'happy', nod: 0.05, right: [1.3, 6.0, -1.5], does: 'point', palm: [-1, 0, 0], to: [0.2, 0.95, -0.2] }, [[0.4, 8.2, 2.2], [1.1, 7.9, -12], 30]) },
  // 9. After you
  'after-9a': { size: [950, 900], share: 0.32, make: () => {
    const r = room({ time: 11.97, ring: 'snow', list: false, lamp: null })
    const l = him(r.scene, { feel: 'worried', at: [-1.8, 0.7, BACK - 2.0], right: [1.75, 5.9, -2.2], does: 'flat', palm: [1, 0, -0.25], to: [0.05, 1, 0], nod: 0.06, look: [-3, 5, 0] })
    return shot(r.scene, lens(31, [-2.4, 8.0, 3.4], [-3.0, 7.6, -10]), [l.root], [l.alien])
  } },
  'after-9b': { size: [1300, 812], share: 0.42, make: () => {
    const r = room({ time: 11.97, ring: 'snow', list: false, lamp: null })
    const l = him(r.scene, { at: [0.4, 0.7, BACK - 2.4], feel: 'neutral', nod: 0.3, wheel: null, left: [-0.75, 5.5, -1.5], right: [0.8, 5.5, -1.5], look: [0.3, 5.6, -8] })
    const b = build(l.root, (m) => { for (const k of [-1, 1]) m.cut([[k * 0.05, 0], [k * 1.15, 0.14], [k * 1.15, 1.62], [k * 0.05, 1.48]], 0, 0.1, '#a82c30') }, [0, 5.35, -1.75])
    b.rotation.x = 0.5
    return shot(r.scene, lens(32, [-0.6, 8.4, 3.2], [0.2, 7.3, -10]), [l.root, b], [l.alien])
  } },
  'after-9c': { size: [1000, 870], share: 0.32, make: () => between(11.98, { left: { at: [-0.95, 2.9, -0.2] }, right: { at: [0.95, 2.9, -0.2] }, look: [4, 8.6, 0] }, { feel: 'neutral', nod: 0.14, look: [-3, 6, 0] }, [[0, 7.4, 27], [0, 7.2, 0], 36], { ox: -2.6, lx: 3.0 }) },
  'after-9d': { size: [1700, 700], share: 0.65, make: () => {
    const r = room({ time: 11.98, ring: 'snow', lamp: null, desks: false, list: false })
    const l = him(r.scene, { at: [2.7, 0.7, BACK - 1.7], turn: Math.PI + 0.35, feel: 'happy', wheel: [-0.9, 0, 1.4], left: [-1.0, 4.7, 0.4], right: [2.4, 4.9, -1.2], does: 'open', palm: [0, 1, 0.1], to: [0.8, 0, -0.1], nod: 0.12 })
    const o = orlind(r.scene, [-2.5, 0.1, -3.4], -0.25, { tall: TALL, look: [2.6, 9, -11] })
    const camera = lens(44, [-0.6, 8.2, 6.4], [0.4, 6.8, -8])
    return shot(r.scene, camera, [l.root, o.root], [l.alien, o.alien], () => r.see(camera))
  } },
  'after-9e': { size: [1000, 805], share: 0.32, make: () => {
    const { scene } = stage({ ...HERE, power: 0.6, much: 0.74, shade: 18 })
    build(scene, (m) => { m.box(-20, -0.4, 0, 40, 0.4, 20, '#a14e55', true).box(-1.5, 0, 0, 3.4, 0.7, 12, SHELF, true).box(24, 0, 0, 44, 0.9, 26, SNOWY[2], true).box(0, -1, -13, 60, 30, 1, '#8a7a9a', true) })
    const sky = new T.Mesh(new T.PlaneGeometry(60, 40), flat(SNOWY[0])); sky.position.set(31.6, 10, -12); scene.add(sky)
    const g = new T.Group(); g.rotation.y = Math.PI / 2; g.position.set(1, 7.3, 0); scene.add(g)
    build(g, (m) => keystone(m, [0, 0, 0], 7.0, BRASS, BLUE).arch(0, 0, 0, 7.0, 0.6, BRASS, 0, 1).each(10, (i) => { const a = (i / 10) * Math.PI * 2 + 0.3; m.orb(Math.cos(a) * 7.2, Math.sin(a) * 7.2, 0, 0.6, '#fff0c0') }))
    const f = soft(scene, (c) => c.add(worm([[-2.6, 7, 0], [-1.9, 3.6, 0], [-1.7, 1.5, 0]], [0.62, 0.5, 0.42], { sides: 14 }), paint('#59566a')).add(worm([[-2.2, 1.04, 0], [-1.3, 1.12, 0], [-0.1, 1.0, 0]], [0.36, 0.42, 0.28], { sides: 14, flat: 0.9 }), paint('#4a3a34')).add(worm([[-3.9, 7, 0.9], [-4.4, 3.4, 0.9], [-4.6, 0.8, 0.9]], [0.62, 0.5, 0.42], { sides: 14 }), paint('#59566a')).add(worm([[-5.1, 0.32, 0.9], [-4.2, 0.4, 0.9], [-3.1, 0.3, 0.9]], [0.36, 0.42, 0.28], { sides: 14, flat: 0.9 }), paint('#4a3a34')))
    snow(scene, [9, 0, 0], [15, 10, 8], 5, 40, 0.14)
    return shot(scene, lens(30, [-0.8, 4.0, 14.5], [-0.8, 2.9, 0]), [f])
  } },
  // 10. Midnight
  'after-10a': { size: [1600, 590], share: 1, make: () => between(12, { look: [4, 8, 0], lean: 0.05 }, { feel: 'neutral', nod: 0.22, look: [-3, 6, 0], lean: 0.12 }, [[0, 7.9, 16.5], [0, 7.9, 0], 28], { ox: -2.3, lx: 2.5 }) },
  'after-10b': { size: [1150, 720], share: 0.5, make: () => over(12, { left: { at: [-0.95, 2.9, -0.2] }, right: { at: [0.95, 2.9, -0.2] } }, { feel: 'happy', right: [1.0, 3.9, -0.2], nod: 0.06 }) },
  'after-10c': { size: [850, 1030], share: 0.28, make: () => face('o', 12, { right: { at: [1.0, 6.1, -1.1], does: 'flat', palm: [0, 0, -1], to: [0.1, 1, 0] }, left: { at: [-0.95, 2.9, -0.2] }, look: [-0.2, 9, -10] }, [[-0.4, 6.5, -8.6], [0, 5.8, 0], 32]) },
  'after-10d': { size: [900, 1035], share: 0.3, make: () => {
    const r = room({ time: 12, ring: 'shut', list: false, desks: false, lamp: null, fallen: true })
    const s = halo(r.scene, [0, 6.4, BACK + 0.6], 1.6, '#bfe8ff', 0.5)
    build(r.scene, (m) => { m.glow(0, 6.4, BACK + 0.6, 0.42, '#ffffff'); m.each(14, (i) => { const a = i * 0.449; m.bar([Math.cos(a) * 1.1, 6.4 + Math.sin(a) * 1.1, BACK + 0.6], [Math.cos(a) * (2.1 + (i % 2) * 0.8), 6.4 + Math.sin(a) * (2.1 + (i % 2) * 0.8), BACK + 0.6], 0.1, '#dff4ff') }) })
    const camera = lens(44, [0, 12.6, 5.6], [0, 4.6, -8.4])
    return shot(r.scene, camera, [], [], () => s(camera))
  } },
  'after-10e': { size: [1400, 920], share: 0.8, make: () => {
    const r = room({ time: 12.03, ring: 'shut', lamp: -0.8, fallen: true })
    const o = orlind(r.scene, [-3.7, 0.1, -3.6], -0.35, { tall: TALL, feel: 'tired' })
    const camera = lens(32, [1.5, 10.4, 29], [0.6, 7.6, -3])
    return shot(r.scene, camera, [o.root], [o.alien], () => r.see(camera))
  } },
  // 11. With a ruler
  'after-11a': { size: [1400, 710], share: 0.55, make: () => {
    const scene = table('#4a3a52', { power: 0.5 })
    const s = oldBook(scene, [['The Office of Short Distances', 3.4, -2.7, 0.52, INK, false], ['Founded by', 3.4, -1.3, 0.56], ['Orlind', 3.4, 0.0, 0.82], ['& Lorrimer Fairway', 3.4, 1.3, 0.72]])
    const a = alarm(scene, [-8.7, 0, -2.0], 1.2, 1.2, 0.5)
    return shot(scene, lens(33, [-0.8, 15, 7.4], [-0.9, 0, 0.1]), [s, a])
  } },
  'after-11b': { size: [1400, 740], share: 0.42, make: () => {
    const scene = table('#4a3a52', { power: 0.5 })
    const s = oldBook(scene, [['Orlind', 3.4, 0.0, 0.82], ['& Lorrimer Fairway', 3.4, 1.3, 0.72]])
    const r = build(scene, (m) => { m.box(3.2, 0.72, 2.46, 7.4, 0.1, 1.0, '#d8a44a', true).each(24, (i) => m.box(-0.2 + i * 0.3, 0.84, 2.06 + (i % 4 ? 0 : 0.08), 0.04, 0.02, i % 4 ? 0.2 : 0.36, INK, true)) })
    const h = hand(scene, { pose: 'flat', at: [-1.7, 1.05, 3.6], to: [0.72, -0.05, -0.72], palm: [0, -1, 0], side: -1, from: [-5.6, 2.6, 9.6], size: 1.55, colors: ORLINDS })
    const tip: V = [4.6, 0.74, 1.88]
    const w = v([0.62, 0.6, 0.55]).normalize()
    const at = (t: number) => v(tip).add(w.clone().multiplyScalar(t)).toArray() as V
    const k = soft(scene, (c) => c.add(worm([at(0), at(0.6), at(1.5)], [0.02, 0.13, 0.13], { sides: 8, flat: 0.3 }), paint('#dfe6f0')).add(worm([at(1.4), at(5.0)], [0.2, 0.22], { sides: 10 }), paint(INK)))
    const g = grab(scene, { pose: 'pinch', on: at(2.0), along: w.toArray() as V, to: [-0.7, -0.35, -0.62], palm: [-0.45, -0.85, 0.35], side: 1, from: [10, 4.4, 8], size: 1.4, colors: ORLINDS })
    return shot(scene, lens(29, [2.0, 11.6, 9], [2.0, 0.6, 1.0]), [s, r, h, k, g])
  } },
  'after-11c': { size: [900, 920], share: 0.28, make: () => {
    const scene = table('#4a3a52', { power: 0.5 })
    const s = oldBook(scene, [['Founded by', 3.4, -1.3, 0.56], ['Orlind', 3.4, 0.0, 0.82]])
    build(scene, (m) => m.box(3.4, 0.7, 1.62, 5.3, 0.012, 0.98, '#c0a878', true).box(3.4, 0.7, 1.68, 5.16, 0.02, 0.86, '#e8d4a8', true))
    return shot(scene, lens(33, [3.4, 11.4, 6.0], [3.4, 0.5, 0.7]), [s])
  } },
  'after-11d': { size: [1200, 885], share: 0.44, make: () => {
    const { scene } = stage({ ...HERE, power: 0.5, much: 0.72, shade: 20 })
    build(scene, (m) => m.box(0, -1, 0, 60, 1, 14, WOOD, true).box(0, 0, -12, 80, 30, 1, WALL, true))
    alarm(scene, [1.6, 0, -5], 1.3, 1.6, 0)
    const strip = build(scene, (m) => m.box(0, -0.42, 0, 5.2, 0.84, 0.05, PAPER, true).word('Lorrimer Fairway', 0, 0, 0.05, 0.5, '#2f3f7a', { hand: true }), [-2.6, 3.8, 1.2], 0.06)
    strip.rotation.z = -0.05
    const a = grab(scene, { pose: 'pinch', on: [-5.0, 3.86, 1.2], along: [0, 0.2, 1], to: [0.85, 0.4, 0.1], palm: [0.3, -0.5, 0.8], side: -1, from: [-9.4, -0.6, 4.6], size: 1.4, colors: ORLINDS })
    const st = stamp(scene, [4.7, 2.2, 1], 1.15)
    const b = grab(scene, { pose: 'hold', on: [4.7, 4.35, 1], along: [0, 0.25, 1], palm: [-0.35, -1, 0], to: [-1, 0.2, 0], side: 1, from: [9.4, 7.0, 3.4], size: 1.6, colors: ORLINDS })
    return shot(scene, lens(35, [0.1, 4.6, 17], [0.1, 3.9, 0]), [strip, a, st, b])
  } },
  'after-11e': { size: [1100, 925], share: 0.5, make: () => {
    const { scene } = stage({ ...HERE, power: 0.5, much: 0.72, shade: 20 })
    build(scene, (m) => { m.box(0, 3.4, -4.4, 40, 0.6, 7, WOOD, true).box(0, -10, -3, 40, 13.4, 2.4, DARKWOOD, true); m.box(1.6, 0.3, 1.0, 9, 0.2, 6, SHELF, true).box(1.6, -0.2, 4.1, 9.6, 2.6, 0.5, '#8f6670', true).box(1.6, 1.0, 4.5, 2.4, 0.4, 0.3, BRASS, true); for (const k of [-1, 1]) m.box(1.6 + k * 4.5, 0.3, 1, 0.3, 2.0, 6, SHELF, true) })
    const letter = sheet(scene, [-0.6, 0.55, 0.2], [4.8, 3.4], [['A door has two sides.', 0, -1.0, 0.4], ['There were 214 of them.', 0, 0.0, 0.36], ['Watch yours.', -0.5, 0.8, 0.36]], 0.1, '#f4e2b8')
    const strip = sheet(scene, [3.1, 1.3, 1.2], [3.9, 0.8], [['Lorrimer Fairway', 0, 0.02, 0.4]], -0.34)
    strip.rotation.z = 0.12
    const h = grab(scene, { pose: 'pinch', on: [4.9, 1.6, 1.8], along: [0.2, 0, 1], to: [-0.8, -0.6, 0], palm: [-0.3, -0.85, 0.3], side: 1, from: [10.5, 6.2, 5.6], size: 1.25, colors: ORLINDS })
    const st = stamp(scene, [-6.4, 4.0, -2.4], 0.9)
    return shot(scene, lens(31, [0.8, 12.6, 14], [0.6, 1.7, 0.4]), [letter, strip, h, st])
  } },
  // 12. In case
  'after-12a': { size: [1700, 580], share: 1, make: () => {
    const r = room({ time: 7, ring: 'shut', lamp: 0.9, list: false, wet: true, air: { sun: '#fff0cc', power: 0.75, over: '#f0e4ff', much: 0.8 } })
    const o = orlind(r.scene, AT_DESK, FACING, { sits: true, right: { at: [0.8, 3.62, -1.8], does: 'flat', palm: [0, -1, 0], to: [-0.4, 0, -1] }, left: { at: [-0.7, 3.62, -1.9], does: 'flat', palm: [0, -1, 0], to: [0.3, 0, -1] }, feel: 'tired', look: [2, 6, 20] })
    const t = build(r.scene, (m) => { m.box(0, 0, 0, 3.9, 0.14, 2.2, '#c0a060', true).box(0, 0.1, 1.1, 3.9, 0.3, 0.12, '#a8843a', true); for (const k of [-1, 1]) m.can(k * 0.9, 0.14, 0, 0.42, 0.85, WHITE, 0.55, 18).can(k * 0.9, 0.96, 0, 0.48, 0.04, '#7a4a32', 0.48, 18) }, [3.6, 6.3, 14.4], -0.1)
    const c: Dressed = ['#a87a58', '#d8a84a', '#fff3dc']
    const hs = ([-1, 1] as const).map((k) => grab(r.scene, { pose: 'key', on: [3.6 + k * 1.95, 6.4, 14.6], along: [-k * 0.4, 0, -1], palm: [0, -1, 0], to: [-k * 0.35, 0, -1], side: k, from: [3.6 + k * 3.4, 4.2, 19], size: 0.8, colors: c }))
    const camera = lens(32, [1.0, 8.6, 26], [0, 6.4, 0])
    return shot(r.scene, camera, [o.root, t, ...hs], [o.alien], () => r.see(camera))
  } },
  'after-12c': { size: [1000, 740], share: 0.3, make: () => {
    const r = room({ time: 7.2, ring: 'shut', lamp: null, desks: false, wet: true, list: false, air: { sun: '#fff0cc', power: 0.75, over: '#f0e4ff', much: 0.8 } })
    return shot(r.scene, lens(34, [1.4, 12.4, 6.4], [0.3, 1.6, -5.6]), [])
  } },
  'after-12b': { size: [1950, 600], share: 1, make: () => {
    const r = room({ time: 7.3, ring: 'shut', lamp: 1, lit: 1.3, wet: true, cups: 2, list: false, air: { power: 0.3 } })
    const camera = lens(30, [0, 9.4, 34], [0, 7.6, 0])
    return shot(r.scene, camera, [], [], () => r.see(camera))
  } },
}
type Printed = ReturnType<typeof shot>
const DECK = 1.8
/** The list, in both of Orlind's hands. */
const paperIn = (o: T.Object3D) => build(o, (m) => { m.box(0.02, 3.5, -1.42, 1.3, 1.6, 0.06, PAPER, true).box(0.02, 1.9, -1.36, 1.3, 1.6, 0.05, PAPER, true) })
const tickMark = (g: T.Object3D, x: number, z: number) => build(g, (m) => m.bar([x, 0.14, z], [x + 0.28, 0.14, z + 0.38], 0.07, RED).bar([x + 0.28, 0.14, z + 0.38], [x + 0.95, 0.14, z - 0.5], 0.07, RED))
/** Over Orlind's shoulder, into the snow. */
function over(time: number, o: Parameters<typeof orlind>[3], l: Look) {
  const r = room({ time, ring: 'snow', lamp: null, desks: false, list: false })
  const [a, b] = [orlind(r.scene, [-3.0, 0.1, -4.0], -0.35, { tall: TALL, ...o, look: [1, 9, -12] }), him(r.scene, l)]
  const camera = lens(42, [-1.4, 8.2, 5.4], [-0.4, 7.2, -8])
  return shot(r.scene, camera, [a.root, b.root], [a.alien, b.alien], () => r.see(camera))
}
const oldBook = (scene: T.Object3D, what: Said[]) => { build(scene, (m) => m.box(0, 0, 0, 14, 0.3, 9.6, '#4f5a3a', true).box(-3.4, 0.3, 0, 6.5, 0.3, 9.1, '#e8d4a8', true).box(3.4, 0.3, 0, 6.5, 0.3, 9.1, '#f0dfb8', true).box(0, 0.3, 0, 0.16, 0.34, 9.1, '#b89a68', true).each(3, (i) => m.box(-3.4, 0.6, -2.4 + i * 1.6, 4.6 - i * 0.7, 0.02, 0.07, '#a08a78', true))); return sheet(scene, [0, 0.52, 0], [0.1, 0.1], what, 0, '#f0dfb8') }
/** They dance on the wharf, and a clock says how late it is. */
function feast(set: (scene: T.Scene, folk: ReturnType<typeof cast>) => { who: T.Object3D[]; camera: T.PerspectiveCamera; live?: { tick: (s: number, speed: number, talk: boolean) => void }[]; tick?: (s: number) => void }) {
  const { scene } = stage(PIT)
  ground(scene, '#6a4a5e', DECK - 0.02)
  build(scene, (m) => {
    m.each(7, (i) => { const [x, h] = [-45 + i * 15, 17 + ((i * 5) % 8)]; if (i === 4) return; m.box(x, 0, -30, 13.6, h, 9, ['#5a4a78', '#6d5488', '#4c4470'][i % 3], true).cut([[x - 7.8, h], [x + 7.8, h], [x, h + 7]], -30, 10, '#3b2f56'); for (const [dx, y] of [[-3.4, 6], [3.4, 6], [-3.4, 12], [3.4, 12]]) m.box(x + dx, y - 0.3, -25.4, 3.2, 4, 0.4, INK, true).shine(x + dx, y, -25.1, 2.5, 3.4, 0.3, '#ffcf7a') })
    m.box(15, 0, -29, 9, 25, 9, '#7a5a94', true).cut([[9.6, 25], [20.4, 25], [15, 34]], -29, 10, '#3b2f56')
    m.each(15, (i) => { const [x, dip] = [-26 + i * 3.8, Math.sin(((i % 5) / 5) * Math.PI) * 1.5]; m.bar([x, 14.6 - dip, -10], [x + 3.8, 14.6 - Math.sin((((i + 1) % 5) / 5) * Math.PI) * 1.5, -10], 0.08, INK).glow(x, 13.7 - dip, -10, 0.85, ['#ff8a5a', '#ffe04a', '#8fe0c8'][i % 3]) })
  })
  clock(scene, [15, 19.6, -24.2], 2.8, 11.75)
  const folk = cast(scene)
  for (const [i, [who, x, z]] of ([['moth', -8.6, -6], ['toad', -4.4, -8], ['moth', -11.6, -10], ['lizard', 7.4, -9], ['moth', -1.6, -11], ['goblin', 3.4, -7.6], ['moth', 11.4, -8], ['burrower', -7, -13], ['moth', 4.6, -14], ['wader', 9, -14], ['moth', -14.6, -7], ['beetle', 14.6, -12]] as const).entries()) folk.add(who, 61 + i * 5, [x, DECK + (i % 3 === 1 ? 0.9 : i % 3 ? 0.4 : 0), z], Math.PI + Math.sin(i * 2.1) * 0.9, { feel: 'happy', talk: i % 2 > 0, size: 1.1 })
  const o = set(scene, folk)
  return shot(scene, o.camera, o.who, o.live ?? [], (_, s) => { folk.tick(s); o.tick?.(s) })
}
