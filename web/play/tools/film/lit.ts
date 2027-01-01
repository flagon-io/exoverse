/**
 * The pictures of "Still Lit": 300,500 years, on a wall. The script is docs/comics/still-lit.md, and what is said is in
 * content/comics/still-lit/issue.json. Nearly all of it is one window: a wall, a small blue world, and the lights on it, which one can count.
 */
import * as T from 'three'
import { buildAlien, stranger } from '@/scene/people/aliens'
import { buildPerson } from '@/scene/people/person'
import { paint, worm } from '@/scene/people/species/kit'
import { type Pose as Stance, pose } from '@/scene/people/species/knight'
import type { Mark } from '@/scene/kit/marks'
import { type Looks, PLAIN, someone } from '@/rules/people/looks'
import { dice } from '@/rules/base/rough'
import { sheet } from './after'
import { floor, hills } from './ages'
import { type Dressed, grab, hand, soft } from './hands'
import { cottage, dog, fence } from './quick'
import { type Air, build, flat, halo, lens, NIGHT, type Panel, stage, v } from './scarf'
import { flame, rain, shot } from './scenery'
import type { V } from './studio'

const [INK, CREAM, PAPER, WHITE, WOOD, DARKWOOD] = ['#2a1420', '#fff3d6', '#fdf0d2', '#ffffff', '#a8683f', '#5e3727']
const [STONE, DARK, LIGHT, FLAGS] = ['#a87e62', '#57393a', '#c79a76', '#7a5548']
const [STEEL, TEAL, BLUE] = ['#c3b8a8', '#2f6f7a', '#2f3f7a']
/** Outside it is always day, and there is nothing but sky. */
const SUN: Air = { sky: ['#1b1440', '#261a50', '#3a2360', '#6a2f66', '#b84a50', '#f08a3c', '#ffc45a'], sun: '#ffd9a0', way: [0.35, 0.8, 0.75], power: 0.72, over: '#ffe6cc', under: '#a8644a', much: 0.78, stars: 120, shade: 46 }
const SHUT: Air = { ...SUN, sky: ['#2a1830', '#2a1830'], power: 0.22, over: '#a08ac0', under: '#5a3a50', much: 0.52, stars: 0 }
const DAWN: Air = { sky: ['#3a4a86', '#5a6aa0', '#8f8ab0', '#d89aa0', '#ffc08a', '#ffe0a0'], sun: '#ffd2a0', way: [-0.5, 0.5, 0.6], power: 0.72, over: '#d8ccff', under: '#7a6a78', much: 0.74, shade: 30 }
const GLOVE: Dressed = [STEEL, '#4a4048', STEEL]
const IRON = '#93877a'

// ---------- the small wet world ----------
/** Where people are, on a round of 100: the first one is the hill. */
const PLACES: [number, number][] = [[24, 30], [10, -34], [30, -20], [-14, -44], [40, 4], [-8, 6], [18, 52], [54, -28], [-34, -58], [34, -48], [2, 20], [46, -52]]
const LANDS: [number, number][][] = [
  [[-26, -14], [-6, -24], [16, -18], [30, -8], [44, 8], [36, 22], [34, 44], [22, 66], [10, 64], [2, 40], [-6, 22], [-26, 14], [-34, 0]],
  [[-22, -34], [-18, -52], [-4, -62], [4, -78], [30, -86], [62, -66], [82, -42], [88, -14], [70, 6], [60, -10], [48, -16], [38, -26], [20, -26], [12, -36], [2, -28], [-8, -40]],
  [[34, -14], [48, -8], [56, 6], [46, 10]], [[46, 40], [52, 44], [48, 60], [42, 56]], [[-34, -62], [-27, -68], [-24, -56], [-31, -52]], [[-70, -80], [-46, -88], [-44, -74], [-62, -66]], [[-90, 10], [-78, 6], [-72, 30], [-80, 50], [-94, 36]], [[-40, 92], [0, 88], [40, 92], [0, 104]],
]
type World = { /** How many of them are awake. */ lights?: number; ring?: boolean; gray?: boolean; /** How large a light is. */ k?: number }
function world(scene: T.Object3D, at: V, r: number, { lights = 1, ring = false, gray = false, k = 1 }: World = {}) {
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 })
  const p = c.getContext('2d')!
  p.setTransform(5, 0, 0, 5, 512, 512)
  const round = (x: number, y: number, s: number, color: string) => { p.fillStyle = color; p.beginPath(); p.arc(x, y, s, 0, 7); p.fill() }
  round(0, 0, 101, INK)
  p.beginPath(); p.arc(0, 0, 97, 0, 7); p.clip()
  p.fillStyle = gray ? '#5a78a0' : '#3f9fd8'; p.fillRect(-110, -110, 220, 220)
  p.fillStyle = gray ? '#6d8a72' : '#63b56a'; p.strokeStyle = '#2c6f94'; p.lineWidth = 2; p.lineJoin = 'round'
  for (const land of LANDS) { p.beginPath(); land.forEach(([x, y], i) => { const [nx, ny] = land[(i + 1) % land.length]; if (!i) p.moveTo((x + land.at(-1)![0]) / 2, (y + land.at(-1)![1]) / 2); p.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2) }); p.closePath(); p.stroke(); p.fill() }
  // clouds, and the shade at its edge
  p.strokeStyle = 'rgba(255,255,255,.75)'; p.lineCap = 'round'; p.lineWidth = 5
  for (const [x, y, l] of [[-70, -30, 26], [-60, -21, 34], [52, 66, 26], [-52, 60, 34], [-40, 70, 22]]) { p.beginPath(); p.moveTo(x, y); p.lineTo(x + l, y); p.stroke() }
  p.fillStyle = 'rgba(30,20,90,.26)'; p.beginPath(); p.arc(0, 0, 110, 0, 7); p.arc(-14, -14, 98, 0, 7, true); p.fill()
  const roll = dice(77)
  const spots = [...PLACES]
  while (spots.length < lights) { const land = LANDS[[0, 1, 1, 0, 1, 6, 2][Math.floor(roll() * 7)]]; const [a, b, d] = [0, 0, 0].map(() => land[Math.floor(roll() * land.length)]); const [m, n] = [roll(), roll() * 0.6]; spots.push([(a[0] * m + b[0] * (1 - m)) * (1 - n) + d[0] * n, (a[1] * m + b[1] * (1 - m)) * (1 - n) + d[1] * n]) }
  const s = k * (lights > 60 ? 1.7 : lights > 12 ? 2.4 : 4)
  const all = spots.slice(0, lights)
  if (lights <= 60) for (const [x, y] of all) { round(x, y, s * 3, 'rgba(255,214,90,.34)'); round(x, y, s * 1.9, 'rgba(255,224,120,.55)') }
  for (const [x, y] of all) round(x, y, s, '#fff2a0')
  if (ring) { p.strokeStyle = 'rgba(255,214,90,.5)'; p.lineWidth = 7; p.beginPath(); p.ellipse(8, -42, 9, 7, 0, 0, 7); p.stroke(); p.strokeStyle = '#fff2a0'; p.lineWidth = 3; p.stroke() }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const o = new T.Mesh(new T.CircleGeometry(r, 80), new T.MeshBasicMaterial({ map, fog: false }))
  // the picture is a little larger than what it shows
  const uv = o.geometry.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + (uv.getX(i) - 0.5) * 0.985, 0.5 + (uv.getY(i) - 0.5) * 0.985)
  o.position.set(...at)
  scene.add(o)
  return o
}
const HILL_AT: V = [3.4, 21.5, -120]

// ---------- the wall ----------
const wood = (m: Mark, side: number) => {
  m.each(5, (i) => m.box(-side * (0.9 + i * 1.8), 0, 0, 1.72, 10.1, 0.34, i % 2 ? '#8c5234' : '#9c5f3c', true))
  for (const y of [1.4, 7.9]) m.box(-side * 4.5, y, 0.26, 8.7, 0.8, 0.22, DARKWOOD, true)
  m.arch(-side * 8.1, 5.1, 0.42, 0.48, 0.11, '#e0a93a', 0, 1)
}
/** open: how far each of its shutters stands open, from 0 to about 2.9. The front is at -z. */
function wall({ open = [2.86, 2.86] as [number, number], air = SUN, small = {} as World, seen = true, front = false, stand = true, lines = 1, there = HILL_AT } = {}) {
  const { scene } = stage(air)
  if (seen) world(scene, there, 15.5, small)
  build(scene, (m) => {
    m.box(0, -1, 8, 90, 1, 26, FLAGS, true).each(9, (i) => m.box(-36 + i * 9, 0, 8, 0.1, 0.02, 26, DARK, true)).each(4, (i) => m.box(0, 0, -1 + i * 6, 90, 0.02, 0.1, DARK, true))
    const high = front ? 13 : 26
    for (const s of [-1, 1]) m.box(s * 24, 0, -2.6, 30, high, 1.8, STONE, true).box(s * 9.4, 0, -2.5, 1.5, 14.6, 2.4, LIGHT, true)
    m.box(0, 0, -2.6, 18, 2.9, 1.8, STONE, true).box(0, 2.9, -2.6, 20.4, 0.42, 2.7, LIGHT, true)
    if (!front) m.box(0, 14, -2.6, 20, 12, 1.8, STONE, true).box(0, 13.8, -2.5, 20.6, 1.1, 2.4, LIGHT, true)
    // some stones, on both sides of it
    for (const z of [-1.66, -3.54]) m.each(26, (i) => { const [x, y] = [-37 + ((i * 7.3) % 74), 0.7 + ((i * 3.7) % (high - 3))]; if (Math.abs(x) > 11 || y < 2) m.box(x, y, z, 1.9 + (i % 3) * 0.5, 0.75, 0.06, i % 2 ? '#94705a' : '#b98f6f', true) })
  })
  const wings = ([-1, 1] as const).map((s, i) => { const g = build(scene, (m) => wood(m, s), [s * 9, 3.5, -1.15]); g.rotation.y = s * open[i]; return g })
  if (stand) desk(scene, [6.6, 0, 1.4], lines)
  return { scene, wings }
}
/** The log on its stand, and the older ones below. */
const desk = (scene: T.Object3D, at: V, lines = 1) => build(scene, (m) => {
  m.box(0, 0, 0, 3.4, 0.4, 2.6, DARKWOOD, true).box(0, 0.4, 0, 0.8, 3.0, 0.8, WOOD, true).box(0, 3.4, 0, 4.4, 0.4, 3.2, WOOD, true).box(0, 3.8, 0, 4.0, 0.34, 2.8, PAPER, true).box(0, 3.8, 0, 0.1, 0.36, 2.8, INK, true)
  m.each(4, (i) => { m.box(1.0, 4.15, -0.9 + i * 0.5, 1.3, 0.02, 0.08, BLUE); if (i < lines) m.box(-1.0, 4.15, -0.9 + i * 0.5, 1.3, 0.02, 0.08, BLUE) })
  m.each(5, (i) => m.box(2.9 + (i % 2) * 0.1, i * 0.62, 0.3, 2.6, 0.56, 2.2, ['#7a3d3a', '#3f5a6e', '#8a6a3a', '#5a4a6e', '#4f6a4a'][i], true))
}, at, -0.12)
type Stand = { x: number; z?: number; seed?: number; how?: Stance | null; turn?: number; size?: number; talk?: boolean; speed?: number; look?: V }
/** Those who stand on it. seed 0: Dame Audley. */
function guard(scene: T.Object3D, all: Stand[]) {
  const who = all.map(({ x, z = 0.4, seed = 0, how = 'wall', turn = 0, size = 1, talk = false, speed = 0, look }) => {
    const o = seed ? stranger(seed, { species: 'knight', size }) : buildAlien('knight', STEEL, TEAL, undefined, undefined, 'log')
    if (!seed) o.root.scale.setScalar(size)
    o.root.position.set(x, 0, z)
    o.root.rotation.y = turn
    o.root.traverse((m) => { if (m instanceof T.Mesh) m.castShadow = m.receiveShadow = true })
    pose(o, how)
    if (look) o.look(v(look))
    scene.add(o.root)
    return { o, tick: (s: number) => o.tick(s, speed, talk) }
  })
  return { roots: who.map(({ o }) => o.root), live: who.map(({ tick }) => ({ tick: (s: number) => tick(s) })) }
}
const [SEEDS, ROW] = [[3, 11, 7, 19, 5, 23, 31, 13, 41, 29, 17, 37], [-7.2, -3.6, 0, 3.6, 7.2]]

// ---------- the log ----------
/** A feather, and a point where it writes. */
const quill = (scene: T.Object3D, tip: V, way: V, long = 5) => {
  const w = v(way).normalize()
  const p = (t: number, off = 0) => v(tip).addScaledVector(w, t).add(v([off, 0, 0])).toArray() as V
  const g = soft(scene, (c) => c.add(worm([p(0), p(0.35), p(long * 0.6), p(long)], [0.02, 0.1, 0.1, 0.05], { sides: 7 }), paint('#fffdf4')))
  const s = new T.Shape([[0, 0], [0.5, 0.5], [0.72, 1.5], [0.5, 2.6], [0.08, 3.3], [-0.3, 2.5], [-0.46, 1.3], [-0.3, 0.3]].map(([x, y]) => new T.Vector2(x, y)))
  const o = new T.Group()
  o.add(new T.Mesh(new T.ShapeGeometry(s), flat(TEAL)))
  const l = new T.Mesh(new T.PlaneGeometry(0.07, 3.2).translate(0, 1.6, 0.02), flat('#8fd0d0'))
  o.add(l)
  o.position.set(...p(long * 0.46))
  // it is seen from above
  const x = v([0, 1, 0.5]).cross(w).negate().normalize()
  o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, w, x.clone().cross(w)))
  g.add(o)
  return g
}
/** Nobody has ever got it out again: ink, on whatever is nearest to the camera there. */
const blots = (g: T.Object3D, from: V, all: V[]) => {
  g.updateMatrixWorld(true)
  for (const [i, p] of all.entries()) {
    const ray = new T.Raycaster(v(from), v(p).sub(v(from)).normalize())
    const hit = ray.intersectObject(g, true).find((h) => (h.object as T.Mesh).isMesh && h.face)
    if (!hit) continue
    const o = new T.Mesh(new T.CircleGeometry(0.1 + (i % 3) * 0.035, 16), flat(BLUE))
    o.position.copy(hit.point).addScaledVector(hit.face!.normal, 0.02)
    o.lookAt(o.position.clone().add(hit.face!.normal))
    g.parent!.add(o)
  }
}
type Said = Parameters<typeof sheet>[3]
/** Her page, from above. tip: where she writes just now. */
function page(what: Said, { tip, from = [0, 14, 6.4] as V, to = [0, 0, 0.2] as V, fov = 38, more }: { tip?: V; from?: V; to?: V; fov?: number; more?: (g: T.Object3D, scene: T.Scene) => void } = {}) {
  const { scene } = stage({ ...SUN, sky: ['#8c5a3c', '#8c5a3c'], way: [-0.5, 0.85, 0.5], power: 0.62, much: 0.8, shade: 18, stars: 0 })
  floor(scene, '#8c5a3c', -0.3)
  build(scene, (m) => m.box(0, -0.29, 0, 15.6, 0.2, 11.4, PAPER, true))
  const s = sheet(scene, [0, 0, 0], [15, 11], what, 0, PAPER, 1.5)
  more?.(s, scene)
  const who: T.Object3D[] = []
  if (tip) {
    const way: V = [0.42, 0.8, -0.3]
    const h = grab(scene, { pose: 'pinch', on: v(tip).add(v(way).normalize().multiplyScalar(1.45)).toArray() as V, along: way, to: [-0.7, -0.35, -0.62], palm: [-0.45, -0.85, 0.35], side: 1, from: [tip[0] + 6.6, 3.6, tip[2] + 6.6], size: 1.4, colors: GLOVE, iron: IRON })
    blots(h, from, [[tip[0] + 1.15, 0.14, tip[2] - 1.3], [tip[0] + 1.55, 0.14, tip[2] - 1.55], [tip[0] + 1.6, 0.14, tip[2] - 1.05]])
    who.push(h, quill(scene, tip, way, 5.6))
  }
  return shot(scene, lens(fov, from, to), who)
}

// ---------- one hearth, by a river ----------
const HERS: Looks = { ...PLAIN, skin: '#7c5238', hair: '#2f2a2b', cut: 'long', top: 'tank', topColor: '#c98a4a', bottom: 'skirt', bottomColor: '#9a5f38', shoes: '#7c5238', build: 'slim', tall: 5.6 }
const human = (scene: T.Object3D, looks: Looks, [x, y, z]: V, turn: number, { sit = false, k = 1, wave = false, look }: { sit?: boolean; k?: number; wave?: boolean; look?: V } = {}) => {
  const p = buildPerson('#fffdf5', looks, undefined, undefined, { light: true })
  for (let i = 0; i < 6; i++) p.stride(0.1, 0, true)
  if (look) { p.look(v(look)); for (let i = 0; i < 12; i++) p.stride(0.1, 0, true) }
  if (wave) for (let i = 0; i < 7; i++) p.wave(0.05)
  if (sit) p.sit()
  p.root.position.set(x, y, z)
  p.root.rotation.y = turn
  p.root.scale.multiplyScalar(k)
  p.root.traverse((m) => { if (m instanceof T.Mesh) m.castShadow = m.receiveShadow = true })
  scene.add(p.root)
  return p.root
}
const gray = (k: number) => `#${new T.Color(HERS.hair).lerp(new T.Color('#e4dfd6'), Math.min(1, Math.max(0, k))).getHexString()}`
/** The same spot, every time. year: from 0 to 1. fire: nothing if it is out. */
function hearth(i: number, year: number, fire: number | null, also = true) {
  const snow = also && i % 8 === 6
  const { scene } = stage(fire === null ? { ...DAWN, sky: ['#3a4468', '#4a5474', '#646a88', '#8a8898', '#a8a0a4'], sun: '#a8b0d0', power: 0.3, over: '#a8b0d8', under: '#50506a', much: 0.62 } : i % 5 === 3 ? { ...DAWN, sky: ['#2f3a70', '#46508a', '#6a68a0', '#a47aa0', '#e89a8a'] } : DAWN)
  floor(scene, snow ? '#dfe6f4' : '#8a9a5a')
  build(scene, (m) => { m.box(0, 0.02, -15, 90, 0.06, 7, '#6fb0d0', true).box(6, 0.09, -14, 7, 0.03, 0.3, '#d8f0f8', true).box(-9, 0.09, -16.4, 5, 0.03, 0.3, '#d8f0f8', true); m.orb(-16, -3, -34, 14, snow ? '#c8d2e8' : '#6f8450', 0.9).orb(14, -6, -40, 18, snow ? '#d4dcee' : '#7a905a', 0.8) })
  build(scene, (m) => { m.each(9, (j) => m.orb(Math.cos(j * 0.698) * 1.5, 0.2, Math.sin(j * 0.698) * 1.2, 0.46, '#9a9490', 0.8)); m.bar([-0.9, 0.3, 0.2], [0.8, 0.5, -0.2], 0.4, DARKWOOD).bar([-0.6, 0.3, -0.5], [0.7, 0.5, 0.5], 0.4, '#4a2f28') }, [-2.2, 0, 0.4])
  if (fire !== null) { halo(scene, [-2.2, 1.6, 0.2], 3.4 * fire, '#ffb04a', 0.2); flame(scene, [-2.2, 0.35, 0.5], 1.25 * fire) }
  build(scene, (m) => m.bar([-0.1, 0.9, 0.1], [4.4, 0.9, 0.1], 1.5, DARKWOOD), [0, 0, -0.4])
  if (fire === null) return shot(scene, lens(37, [0.1, 5.0, 16], [-0.1, 2.9, 0]), [])
  const k = 0.72 + 0.28 * Math.min(1, year * 5)
  const who = [human(scene, { ...HERS, hair: gray((year - 0.42) * 1.9), cut: year > 0.55 ? 'bun' : 'long', ...(year > 0.8 ? { stoop: 0.8 } : {}) }, [1.7, 1.75 - 2.72 * k + 0.35, 0.1], Math.PI - 0.75 - ((i * 37) % 5) * 0.05, { sit: true, k })]
  if (also) {
    if (i === 4 || i === 12 || i === 22) who.push(human(scene, { ...PLAIN, skin: '#7c5238', hair: '#2f2a2b', cut: 'curls', top: 'tank', topColor: '#8a7a63', bottom: 'shorts', bottomColor: '#8a5a3c', shoes: '#7c5238', tall: 5.9 }, [-2.9, 0, -5.2], Math.PI + 0.3, { wave: true }))
    if (i > 13 && i < 21) who.push(human(scene, { ...HERS, topColor: '#d9a45a', cut: 'curls' }, [3.7, 1.75 - 2.72 * 0.55 + 0.3, -0.2], Math.PI - 0.5, { sit: true, k: 0.5 + (i - 13) * 0.03 }))
  }
  return shot(scene, lens(37, [0.1, 5.0, 16], [-0.1, 2.9, 0]), who)
}
/** Thirty of them: the years, and later the days. */
export const [YEARS, DAYS] = ['b', 'e'].map((k) => Array.from({ length: 30 }, (_, i) => `lit-3${k}${String(i + 1).padStart(2, '0')}`))
const thirty = (names: string[], make: (i: number) => ReturnType<typeof hearth>): Record<string, Panel> => Object.fromEntries(names.map((n, i) => [n, { size: [420, 500], share: 0.13, make: () => make(i) }]))

// ---------- on earth ----------
const land = (x: number, z: number) => 13 * Math.exp(-((x / 19) ** 2) - ((z + 4) / 13) ** 2) - Math.max(0, -z - 20) * 0.12 + 1.2 * Math.sin(x / 19) * Math.cos(z / 23)
const TOWN = ['#8d8a9a', '#7f7f92', '#9a94a0', '#76788c']
/** Somebody small, in a suit, from behind. What is on their feet stands on old volumes. */
const suited = (scene: T.Object3D, at: V, turn = 0) => build(scene, (m) => {
  for (const s of [-1, 1]) m.box(s * 0.5, 0, 0, 0.8, 0.5, 1.2, '#d8dce4', true).can(s * 0.5, 0.5, 0.05, 0.42, 1.3, WHITE, 0.46, 14).bar([s * 0.95, 3.3, 0], [s * 1.35, 2.5, -0.5], 0.62, WHITE).bar([s * 1.35, 2.5, -0.5], [s * 0.95, 2.55, -1.55], 0.58, WHITE).orb(s * 0.9, 2.6, -1.75, 0.38, '#e8703a')
  m.can(0, 1.7, 0, 0.98, 1.9, WHITE, 0.86, 18).box(0, 1.9, 0.95, 1.5, 1.7, 0.75, '#e4e8ee', true).box(0, 2.3, 1.36, 0.9, 0.5, 0.1, '#e8703a', true).box(0.35, 3.0, 1.36, 0.25, 0.25, 0.1, '#5fb7a8', true)
  m.can(0, 3.55, 0, 0.8, 0.2, '#b8c0cc', 0.8, 18).orb(0, 4.6, 0, 1.12, WHITE).orb(0, 4.62, -0.3, 0.98, '#5a7ab0')
}, at, turn)
/** Seats all the way around, and whoever sits on them. In the middle of it there is a dog. */
function ring(scene: T.Object3D) {
  const [A, B] = [30, 22]
  const step = (i: number) => ({ k: 1 + i * 0.075, y: 2.4 + i * 1.25 })
  const line = (k: number) => Array.from({ length: 73 }, (_, j) => { const a = (j / 72) * Math.PI * 2; return [Math.cos(a) * A * k, Math.sin(a) * B * k] })
  const band = (a: number, ya: number, b: number, yb: number, color: string) => { const [p, q] = [line(a), line(b)]; const all: number[] = []; for (let j = 0; j < 72; j++) all.push(p[j][0], ya, p[j][1], q[j][0], yb, q[j][1], p[j + 1][0], ya, p[j + 1][1], q[j][0], yb, q[j][1], q[j + 1][0], yb, q[j + 1][1], p[j + 1][0], ya, p[j + 1][1]); const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(all, 3)); g.computeVertexNormals(); const o = new T.Mesh(g, new T.MeshLambertMaterial({ color, side: T.DoubleSide })); o.receiveShadow = o.castShadow = true; scene.add(o) }
  band(0.01, 0.1, 1, 0.1, '#f0d49a')
  band(1, 0, 1, 2.4, '#b98a62')
  const spots: V[] = []
  const roll = dice(5)
  for (let i = 0; i < 12; i++) { const [a, b] = [step(i), step(i + 1)]; band(a.k, a.y, b.k, a.y, '#e8c898'); band(b.k, a.y, b.k, b.y, '#c09468'); const many = Math.round(118 * a.k); for (let j = 0; j < many; j++) { if (roll() < 0.05) continue; const t = ((j + roll() * 0.4) / many) * Math.PI * 2; const k = a.k + 0.035; spots.push([Math.cos(t) * A * k, a.y, Math.sin(t) * B * k]) } }
  const end = step(12)
  band(end.k, end.y, end.k, 0, '#c99a70')
  const [heads, coats] = [new T.InstancedMesh(new T.SphereGeometry(0.42, 8, 6), new T.MeshLambertMaterial(), spots.length), new T.InstancedMesh(new T.CylinderGeometry(0.42, 0.6, 1.2, 8), new T.MeshLambertMaterial(), spots.length)]
  const m = new T.Matrix4()
  spots.forEach(([x, y, z], i) => { const up = roll() < 0.3 ? 0.5 : 0; heads.setMatrixAt(i, m.makeTranslation(x, y + 1.55 + up, z)); coats.setMatrixAt(i, m.makeTranslation(x, y + 0.6 + up, z)); heads.setColorAt(i, new T.Color(['#e8bd98', '#a97650', '#d09f78', '#7c5238', '#f0c9a6'][i % 5])); coats.setColorAt(i, new T.Color(['#fff3d6', '#c9542f', '#e8e0d0', '#5f94b8', '#f2c14e', '#fff3d6', '#9ac17c'][(i * 5) % 7])) })
  scene.add(coats, heads)
}
/** What he works with: a tube on a stand, and a board at the end of it, on which the sun falls. */
function tube(scene: T.Object3D, at: V) {
  return build(scene, (m) => {
    for (const [x, z] of [[-1.2, 0.9], [1.2, 0.9], [0, -1.2]]) m.bar([0, 4.4, 0], [x, 0, z], 0.24, DARKWOOD)
    m.orb(0, 4.5, 0, 0.4, '#e0a93a').bar([-2.0, 3.3, 0], [2.6, 5.9, 0], 0.72, '#9c5f3c').bar([2.3, 5.73, 0], [2.9, 6.07, 0], 0.95, '#e0a93a').bar([-2.3, 3.13, 0], [-1.8, 3.41, 0], 0.6, '#e0a93a')
    m.bar([-1.6, 3.2, 0], [-4.4, 1.62, 0], 0.12, DARKWOOD).cut([[-4.9, 3.2], [-4.75, 3.28], [-3.75, 1.5], [-3.9, 1.42]], 1.3, 2.6, PAPER)
  }, at)
}
const HIM: Looks = { ...PLAIN, skin: '#f0c9a6', hair: '#8a7a6a', cut: 'short', beard: 'full', top: 'gown', topColor: '#3f3a52', shoes: '#2f2a2b', tall: 5.8 }

const CLOSE = (small: World, r = 1): Panel['make'] => () => { const { scene } = stage({ ...NIGHT, stars: 200 }); world(scene, [0, 0, -60], 21 * r, small); return shot(scene, lens(45, [0, 0, 0], [0, 0, -60]), []) }

export const LIT: Record<string, Panel> = {
  'lit-0': { size: [1440, 1800], share: 0.6, make: () => {
    const { scene } = wall({ stand: false, there: [12, 4, -120] })
    const g = guard(scene, [{ x: -1.9, z: 0.5 }])
    return shot(scene, lens(44, [1.4, 8.6, 21], [0.6, 8.8, -4]), g.roots, g.live)
  } },
  // 1. A fire on a hill
  'lit-1a': { size: [1700, 850], share: 0.64, make: () => {
    const { scene } = wall()
    const g = guard(scene, [{ x: -3.4 }])
    return shot(scene, lens(38, [0.6, 7.6, 24], [0.6, 7.8, -4]), g.roots, g.live)
  } },
  'lit-1b': { size: [1000, 850], share: 0.33, make: CLOSE({ k: 1.3 }) },
  'lit-1c': { size: [1500, 850], share: 0.58, make: () => {
    const { scene } = stage({ ...NIGHT, stars: 0, sky: ['#141640', '#1b1f52', '#262a66', '#34397c', '#474b92'], power: 0.7, much: 0.9 })
    hills(scene, '#6f8f86', land)
    const at: V = [0, land(0, -4), -4]
    // whoever is in there is asleep
    build(scene, (m) => { m.cut([[-4.2, 0], [4.2, 0], [0, 6.4]], 0, 5, '#8a6a5a').cut([[-1.4, 0], [1.4, 0], [0, 3.4]], 0.12, 5, INK); for (const x of [-0.7, 0.7]) m.box(x, 0, 2.8, 0.7, 0.4, 0.5, '#7c5238', true); m.bar([-0.7, 5.6, 2.6], [0.6, 7.3, 2.6], 0.24, DARKWOOD).bar([0.7, 5.6, 2.6], [-0.6, 7.3, 2.6], 0.24, DARKWOOD) }, [at[0] - 7, at[1] - 0.9, at[2] - 3], 0.3)
    halo(scene, [0, at[1] + 1.8, -4], 4.4, '#ffb04a', 0.2)
    build(scene, (m) => { m.each(8, (j) => m.orb(Math.cos(j * 0.785) * 1.4, 0.1, Math.sin(j * 0.785) * 1.1, 0.46, '#8a86a0', 0.8)); m.bar([-0.8, 0.3, 0.1], [0.8, 0.4, -0.2], 0.4, DARKWOOD) }, at)
    // a roof over it, of a skin and two sticks
    build(scene, (m) => { m.bar([-2.4, -0.6, -0.8], [-2.0, 5.4, -0.8], 0.24, DARKWOOD).bar([2.6, -0.6, -0.8], [2.2, 6.0, -0.8], 0.24, DARKWOOD).cut([[-3.0, 5.2], [3.0, 5.8], [3.0, 6.1], [-3.0, 5.5]], 1, 3.4, '#8a6a5a') }, at)
    flame(scene, [0, at[1] + 0.3, -3.8], 1.2)
    const who = human(scene, { ...HERS, cut: 'curls', topColor: '#8a7a63' }, [3.9, at[1] - 1.1, -4], Math.PI - 0.95, { sit: true, k: 0.94 })
    const glow = new T.PointLight('#ffc070', 260, 16)
    glow.position.set(0.6, at[1] + 3, -1.8)
    scene.add(glow)
    build(scene, (m) => m.orb(3.9, at[1] + 0.4, -4.2, 1.2, '#7a7690', 0.8))
    rain(scene, 12, { many: 220, wide: 60, high: 34, from: -14, to: 14 })
    return shot(scene, lens(42, [2, at[1] + 1.2, 23], [-0.6, at[1] + 1.8, -4]), [who])
  } },
  'lit-1d': { size: [1200, 850], share: 0.4, make: () => page([['Small wet world.', -2.6, -1.6, 1.1], ['A fire on a hill.', -2.7, 0.1, 1.1], ['Still lit.', 2.9, 0.1, 1.1]], { tip: [4.75, 0.14, 0.3], from: [0.3, 14, 6.4], to: [0.3, 0, 0.2] }) },
  // 2. Hold the gate
  'lit-2a': { size: [2400, 720], share: 1, make: () => {
    const { scene } = stage(SUN)
    build(scene, (m) => {
      m.box(0, -1, 6, 120, 1, 40, FLAGS, true).box(0, 0, -8, 120, 34, 3, STONE, true).each(30, (i) => { const x = -44 + ((i * 7.3) % 88); if (Math.abs(x) > 9) m.box(x, 0.8 + ((i * 3.1) % 17), -6.46, 2.2, 0.8, 0.08, i % 2 ? '#94705a' : '#b98f6f', true) })
      m.arch(0, 8.4, -6.4, 7.6, 1.3, LIGHT, 0, 0.5).box(-7.6, 0, -6.4, 1.5, 8.4, 2, LIGHT, true).box(7.6, 0, -6.4, 1.5, 8.4, 2, LIGHT, true)
      m.can(0, 8.4, -7.2, 0, 0.01, DARK).each(9, (i) => { const x = -5.6 + i * 1.4; m.box(x, 0, -6.4, 1.3, 8.4 + Math.sqrt(Math.max(0, 49 - x * x)) - 0.3, 0.5, i % 2 ? '#7a4a34' : '#8c5a3e', true) }).box(0, 5.2, -5.9, 13.4, 1.1, 0.5, DARK, true).box(0, 10.4, -5.9, 12.4, 1.0, 0.5, DARK, true).box(0, 6.8, -5.7, 1.5, 1.9, 0.5, '#e0a93a', true)
      m.box(-15, 9.4, -6.3, 8.4, 4.8, 0.3, PAPER, true).word('HOLD', -15, 12.9, -6.1, 1.6, INK).word('THE GATE', -15, 10.8, -6.1, 1.45, INK)
    })
    const g = guard(scene, [-17.6, -9.9, -3.3, 3.3, 9.9, 16.5].map((x, i) => ({ x, z: -2.4 + Math.abs(x) * 0.04, seed: SEEDS[i], how: null, turn: Math.PI })))
    return shot(scene, lens(20, [0.6, 7.4, 44], [-0.6, 7.2, -6]), g.roots, g.live)
  } },
  ...Object.fromEntries((['b', 'c'] as const).map((k): [string, Panel] => [`lit-2${k}`, { size: [1000, 850], share: 0.33, make: () => {
    const { scene } = stage({ ...SUN, sky: [STONE, STONE], stars: 0, shade: 20 })
    const paper = build(scene, (m) => { m.box(0, -3.1, 0, 7.6, 6.2, 0.08, PAPER, true); if (k === 'b') m.word('HOLD', 0, 1.2, 0.07, 1.7, INK).word('THE GATE', 0, -0.8, 0.07, 1.35, INK).word('by order', 1.2, -2.3, 0.07, 0.6, BLUE, { hand: true }) }, [0, 0, 0], k === 'b' ? 0.05 : -0.07)
    // between a thumb and the fingers behind it
    const who = ([-1, 1] as const).map((s) => grab(scene, { pose: 'key', on: [s * 3.45, -0.9, 0.02], along: [-s, 0.1, 0], palm: [-s * 0.15, 0.05, -1], side: s === 1 ? -1 : 1, from: [s * 8.4, -7, 3.6], size: 1.55, colors: GLOVE, iron: IRON }))
    return shot(scene, lens(34, [0, 0.2, 15], [0, -0.3, 0]), [paper, ...who])
  } }])),
  'lit-2d': { size: [1900, 850], share: 0.62, make: () => {
    const { scene } = wall({ front: true, seen: false })
    const g = guard(scene, [{ x: 5.6, seed: SEEDS[1], look: [-4, 9, -20] }, { x: 1.7, talk: true, look: [9, 7, -6] }, { x: -2.2, seed: SEEDS[2], look: [4, 8, -20] }, { x: -6.1, seed: SEEDS[4], look: [0, 8, -20] }])
    return shot(scene, lens(27, [-1.4, 8.2, -29], [0, 6.0, 0]), g.roots, g.live)
  } },
  // 3 and 4. Thirty years, and four days
  ...thirty(YEARS, (i) => hearth(i, i / 29, 1)),
  ...thirty(DAYS, (i) => hearth(i, 1, i < 26 ? 1 - Math.max(0, i - 14) * 0.035 : null, false)),
  'lit-3a': { size: [2200, 440], share: 1, make: () => {
    const { scene } = wall({ front: true, seen: false })
    const g = guard(scene, [{ x: 3.4, look: [-2, 8.2, -24] }])
    build(scene, (m) => m.each(7, (i) => m.box(-7.6 + i * 0.05, 3.33 + i * 0.56, -2.4, 2.8, 0.5, 2.2, ['#7a3d3a', '#3f5a6e', '#8a6a3a', '#5a4a6e', '#4f6a4a', '#7a3d3a', '#3f5a6e'][i], true)))
    return shot(scene, lens(13, [-1.0, 7.4, -30], [-1.0, 6.15, 0]), g.roots, g.live)
  } },
  'lit-4a': { size: [2200, 440], share: 1, make: () => page([['Still lit.', -4.6, -2.0, 0.9], ['Still lit.', -4.6, -0.5, 0.9], ['Dark.', -5.1, 1.0, 0.9]], { tip: [4.55, 0.14, 0.4], from: [0.4, 12, 5.4], to: [0.4, 0, -0.35], fov: 19.5, more: (g) => {
    // a hill, and somebody's fire on it
    const line = (all: [number, number][]) => build(g, (m) => { for (let i = 1; i < all.length; i++) m.bar([all[i - 1][0], 0.12, all[i - 1][1]], [all[i][0], 0.12, all[i][1]], 0.09, BLUE) })
    line(Array.from({ length: 21 }, (_, i) => { const x = 2.0 + i * 0.125; return [x, 0.55 - 1.35 * Math.exp(-(((x - 3.3) / 0.75) ** 2))] as [number, number] }))
    line([[3.2, -0.86], [3.12, -1.1], [3.32, -1.46], [3.46, -1.1], [3.36, -0.86]])
  } }) },
  // 5. Might one send a card?
  'lit-5a': { size: [1200, 850], share: 0.4, make: () => {
    const { scene } = stage({ ...SUN, sky: ['#8c5a3c', '#8c5a3c'], way: [-0.5, 0.85, 0.5], power: 0.62, much: 0.8, shade: 18, stars: 0 })
    floor(scene, '#8c5a3c', -0.1)
    sheet(scene, [0, 0, 0], [9.6, 6.6], [['Good day.', -1.6, -1.4, 1.3], ['We can see you.', -0.6, 0.6, 1.0]], -0.05, WHITE)
    const [tip, way]: V[] = [[2.75, 0.14, 0.75], [0.42, 0.8, -0.3]]
    const h = grab(scene, { pose: 'pinch', on: v(tip).add(v(way).normalize().multiplyScalar(1.3)).toArray() as V, along: way, to: [-0.7, -0.35, -0.62], palm: [-0.45, -0.85, 0.35], side: 1, from: [8.6, 3.6, 6.6], size: 1.25, colors: GLOVE, iron: IRON })
    blots(h, [0.4, 11, 6], [[tip[0] + 1.05, 0.14, tip[2] - 1.2], [tip[0] + 1.45, 0.14, tip[2] - 1.4]])
    return shot(scene, lens(40, [0.4, 11, 6], [0.4, 0, 0.3]), [h, quill(scene, tip, way, 5)])
  } },
  'lit-5b': { size: [800, 850], share: 0.27, make: () => {
    const { scene } = stage({ ...SUN, stars: 40 })
    build(scene, (m) => { m.box(0, -2, -10, 60, 80, 1, '#8a6552', true); m.each(34, (i) => m.box(-9 + (i % 17) * 1.12 * (i < 17 ? 1 : -1) + (i < 17 ? 0 : 19), i * 1.05, i < 17 ? -3 : -7, 1.3, 1.05, 4.4, i % 2 ? LIGHT : STONE, true)); m.each(3, (i) => m.box(-10 + i * 9, 20 + (i % 2) * 5, -9.3, 1.6, 3.4, 0.3, '#ffcf6a', true)) })
    const g = guard(scene, [{ x: -2.4, z: -3, seed: SEEDS[3], how: null, turn: -Math.PI / 2, speed: 4, size: 0.8 }])
    g.roots[0].position.y = 7.2
    return shot(scene, lens(42, [0, 16, 38], [0, 17, -4]), g.roots, g.live)
  } },
  'lit-5c': { size: [800, 850], share: 0.27, make: () => {
    const { scene } = stage(SHUT)
    build(scene, (m) => { m.box(0, -1, 4, 60, 1, 30, '#5a4450', true).box(0, 0, -5, 60, 30, 1, '#7a6272', true).box(0, 0, -4.4, 6.6, 11.2, 0.5, DARK, true).box(0, 0, -4.1, 5.4, 10.4, 0.4, '#8c5a4a', true).orb(2.0, 4.8, -3.7, 0.32, '#e0a93a').box(0, 7.2, -3.85, 4.6, 1.5, 0.1, CREAM, true).word('ANSWERS', 0, 7.95, -3.76, 0.88, INK) })
    web(scene, [-3.3, 11.2, -3.7], 4.2, [1, -1])
    web(scene, [5.0, 0.1, -3.7], 2.4, [-1, 1])
    return shot(scene, lens(38, [-1.6, 5.6, 17], [-0.2, 6.2, -4]), [])
  } },
  'lit-5d': { size: [1800, 850], share: 0.62, make: () => {
    const { scene } = stage({ ...SHUT, much: 0.95, power: 0.35 })
    build(scene, (m) => {
      m.box(0, -1, 0, 80, 1, 40, '#5a4450', true).box(0, 0, -9, 80, 30, 1, '#7a6272', true)
      m.box(1.4, 9.0, -8.4, 17.4, 5, 0.3, CREAM, true).word('ANSWERS ARE GIVEN', 1.4, 12.5, -8.2, 1.7, INK).word('IN THE ORDER RECEIVED', 1.4, 10.4, -8.2, 1.4, INK)
      // nobody has sat here since the war
      m.box(-0.5, 3.6, 0, 16, 0.5, 6, WOOD, true).box(-7.4, 0, 0, 1, 3.6, 5.2, DARKWOOD, true).box(6.4, 0, 0, 1, 3.6, 5.2, DARKWOOD, true).box(-1.6, 3.2, -4.6, 4.2, 5.6, 0.5, '#7a3d3a', true)
      m.box(3.9, 4.1, 0.6, 4.4, 0.25, 3.2, '#e0a93a', true); for (const x of [1.8, 6.0]) m.box(x, 4.1, 0.6, 0.2, 0.9, 3.2, '#e0a93a', true)
      m.box(-5.6, 4.1, 0.8, 1.3, 0.4, 1.0, DARKWOOD, true).can(-5.6, 4.5, 0.8, 0.2, 1.0, '#e0a93a', 0.3, 12)
    })
    build(scene, (m) => m.box(0, 0, 0, 3.4, 0.1, 2.3, WHITE, true).box(0.2, 0.12, 0.1, 3.3, 0.1, 2.3, CREAM, true), [3.7, 4.4, 0.6], 0.08)
    // the third one
    const card = build(scene, (m) => m.box(0, 0, 0, 3.4, 0.1, 2.3, WHITE, true).box(-0.3, 0.1, -0.3, 1.8, 0.02, 0.12, BLUE).box(-0.1, 0.1, 0.2, 2.2, 0.02, 0.12, BLUE), [4.2, 5.7, 0.9], -0.1)
    card.rotation.z = 0.22
    const h = grab(scene, { pose: 'key', on: [5.6, 6.08, 1.3], along: [-1, -0.22, -0.1], palm: [0, -1, -0.15], side: 1, from: [12, 8.4, 6.5], size: 1.35, colors: ['#a8b4c3', '#4a4048', '#a8b4c3'], iron: '#7f8b9a' })
    web(scene, [10.1, 14, -8.1], 4.4, [-1, -1])
    web(scene, [-3.6, 8.7, -4.2], 3.2, [1, -1])
    // it has been here longer than the desk
    const s = build(scene, (m) => { m.bar([0, 0, 0], [0, 12, 0], 0.05, WHITE).orb(0, 0, 0, 0.62, '#4a3a5a', 0.92).orb(0, -0.55, 0.2, 0.42, '#5a4a6a'); for (const k of [-1, 1]) { m.each(4, (i) => m.bar([k * 0.4, -0.1 - i * 0.12, 0.1], [k * (1.15 + (i % 2) * 0.2), 0.55 - i * 0.42, 0.2], 0.12, INK).bar([k * (1.15 + (i % 2) * 0.2), 0.55 - i * 0.42, 0.2], [k * (1.35 + (i % 2) * 0.2), -0.35 - i * 0.42, 0.3], 0.1, INK)); m.orb(k * 0.17, -0.5, 0.58, 0.15, WHITE).orb(k * 0.17, -0.53, 0.72, 0.06, INK).arch(k * 0.17, -0.5, 0.66, 0.2, 0.045, '#e0a93a', 0, 1) } m.bar([-0.2, -0.78, 0.5], [-0.32, -1.25, 0.5], 0.08, WHITE).bar([0.2, -0.78, 0.5], [0.32, -1.25, 0.5], 0.08, WHITE).bar([0, -0.78, 0.5], [0, -1.4, 0.5], 0.08, WHITE) }, [-3.9, 7.0, 1.2])
    s.scale.setScalar(1.15)
    return shot(scene, lens(34, [0.4, 9.2, 23], [0.4, 7.0, -2]), [s, card, h])
  } },
  'lit-5e': { size: [1100, 850], share: 0.35, make: () => {
    const { scene } = wall({ stand: false, small: { lights: 3 } })
    const g = guard(scene, [{ x: -1.8 }, { x: 3.0, seed: SEEDS[3], how: null, turn: 1.0, z: 2 }])
    return shot(scene, lens(30, [0.6, 7.4, 25], [0.6, 7.4, -4]), g.roots, g.live)
  } },
  // 6. The loud one
  'lit-6a': { size: [800, 850], share: 0.26, make: CLOSE({ lights: 2, k: 1.4 }) },
  'lit-6b': { size: [800, 850], share: 0.26, make: CLOSE({ lights: 200 }) },
  'lit-6c': { size: [1600, 850], share: 0.5, make: () => {
    const { scene } = stage({ sky: ['#58b4e0', '#a6dcec'], sun: '#fff3d0', way: [-0.55, 0.8, 0.4], power: 0.95, over: '#ffffff', under: '#c8a878', much: 0.78, shade: 90 })
    floor(scene, '#b8b070', -0.1)
    ring(scene)
    const d = dog(scene, [0, 0.1, 1], 2.3, { sit: true })
    d.scale.setScalar(2.3)
    halo(scene, [0, 0.2, 1], 0.01)
    return shot(scene, lens(40, [6, 46, 62], [1, 2, 3]), [d])
  } },
  'lit-6d': { size: [2200, 950], share: 1, make: () => {
    const { scene } = wall({ front: true, seen: false, stand: false })
    const g = guard(scene, [...ROW.map((x, i) => ({ x, seed: i === 1 ? 0 : SEEDS[i], how: 'cheer' as const, z: 0.6 })), ...[-9.2, -5.4, -1.8, 1.8, 5.4, 9.2].map((x, i) => ({ x, seed: SEEDS[i + 5], how: 'cheer' as const, z: 4.4 }))])
    return shot(scene, lens(23, [0, 9.6, -31], [0, 7.4, 0]), g.roots, g.live)
  } },
  // 7. He looks back
  'lit-7a': { size: [1300, 850], share: 0.42, make: () => {
    const { scene } = stage({ sky: ['#4aa8dc', '#6fbfe6', '#9ad4ea', '#cfe8e0', '#f8ecc0'], sun: '#fff0c8', way: [0.7, 0.75, 0.3], power: 1, over: '#ffffff', under: '#c8a070', much: 0.76, shade: 40 })
    floor(scene, '#8fae62', -9)
    build(scene, (m) => { m.box(0, -1, 0, 26, 1, 12, '#d8a070', true).each(7, (i) => m.can(-11 + i * 3.6, 0, -5.4, 0.4, 2.2, CREAM, 0.3, 12)).box(0, 2.2, -5.4, 26, 0.5, 1, CREAM, true); m.each(5, (i) => m.orb(-34 + i * 17, -10, -60, 13, i % 2 ? '#7a9a58' : '#8aa862', 0.7)); m.each(6, (i) => m.can(-22 + i * 9, -9, -34 - (i % 2) * 6, 1.5, 13, '#4a6f4a', 0.2, 10)) })
    const t = tube(scene, [1.6, 0, 0])
    const him = human(scene, HIM, [-5.0, 0, 0.7], -Math.PI / 2 + 0.25, { look: [-2.6, 2.4, 0.4] })
    const sun = new T.Mesh(new T.CircleGeometry(5.4, 40), flat('#fff6c0'))
    sun.position.set(31, 25, -60)
    scene.add(sun)
    halo(scene, [31, 25, -61], 9.5, '#fff6c0', 0.35)
    return shot(scene, lens(38, [0.6, 6.4, 19], [1.4, 5.4, 0]), [him, t])
  } },
  'lit-7b': { size: [900, 850], share: 0.29, make: () => {
    const { scene } = wall({ front: true, seen: false, stand: false })
    const g = guard(scene, [{ x: 2.0, look: [-6, 7, -9] }, { x: -2.2, seed: SEEDS[1], look: [4, 8, -20], talk: true }])
    return shot(scene, lens(26, [-1, 8.0, -23], [0, 6.4, 0]), g.roots, g.live)
  } },
  'lit-7c': { size: [900, 850], share: 0.29, make: () => {
    const { scene } = stage(SUN)
    build(scene, (m) => { m.box(0, -1, 6, 90, 1, 40, FLAGS, true).box(0, 0, -7, 90, 30, 1.6, STONE, true).each(12, (i) => m.box(-30 + ((i * 7.3) % 60), 1 + ((i * 3.7) % 14), -6.1, 2.2, 0.8, 0.08, i % 2 ? '#94705a' : '#b98f6f', true)); m.box(0, 0, 3, 7.4, 2.8, 3.6, WOOD, true).box(0, 1.1, 3, 7.7, 0.5, 3.8, DARKWOOD, true).box(0, 2.8, 1.0, 7.4, 3.0, 0.4, '#9c5f3c', true).box(0, 0.5, 4.9, 4.4, 1.6, 0.1, CREAM, true).word('GOOD PLUMES', 0, 1.3, 4.98, 0.95, INK) })
    soft(scene, (c) => { for (const [i, color] of ['#e8604a', '#f2c14e', '#7fb7be', '#d98fa9', '#9ac17c', '#a58fc9'].entries()) { const x = -2.7 + i * 1.08; c.add(worm([[x, 2.4, 3], [x + 0.1, 3.8, 3], [x + (i % 2 ? 0.9 : -0.9), 4.8, 3.2], [x + (i % 2 ? 1.5 : -1.5), 4.2, 3.4]], [0.1, 0.36, 0.42, 0.05], { sides: 9 }), paint(color)) } })
    const g = guard(scene, [{ x: -8, z: 0.4, seed: SEEDS[0], how: null, turn: -Math.PI / 2 - 0.3, speed: 13 }, { x: 7.4, z: -1.4, seed: SEEDS[4], how: null, turn: Math.PI / 2 + 0.3, speed: 13 }, { x: 13.6, z: -3, seed: SEEDS[2], how: null, turn: Math.PI / 2 + 0.2, speed: 13 }])
    return shot(scene, lens(45, [0, 7.2, 24], [0, 5.0, 0]), g.roots, g.live)
  } },
  'lit-7d': { size: [800, 850], share: 0.27, make: () => {
    const { scene } = wall({ small: { lights: 260 }, stand: false })
    const h = hand(scene, { pose: 'open', at: [0.8, 6.4, 3], to: [0.12, 1, 0.05], palm: [0, 0.05, -1], side: 1, from: [2.4, 0.4, 4.6], size: 2.6, colors: GLOVE, iron: IRON })
    blots(h, [0.4, 8, 20], [[0.5, 7.6, 3], [1.2, 8.2, 3], [0.9, 7.0, 3]])
    return shot(scene, lens(32, [0.4, 8, 20], [0.9, 8.4, -4]), [h])
  } },
  'lit-7e': { size: [2200, 850], share: 0.72, make: () => {
    const { scene } = wall({ small: { lights: 260 }, stand: false })
    const g = guard(scene, [...ROW.map((x, i) => ({ x, seed: i === 2 ? 0 : SEEDS[i + 2], how: 'cheer' as const })), ...[-12.6, -9, -5.4, -1.8, 1.8, 5.4, 9, 12.6].map((x, i) => ({ x, seed: SEEDS[(i + 6) % 12], how: 'cheer' as const, z: 4.6 }))])
    return shot(scene, lens(38, [0, 8.8, 27], [0, 8.4, -4]), g.roots, g.live)
  } },
  // 8. A very good spot
  'lit-8a': { size: [1200, 850], share: 0.4, make: () => {
    const { scene } = stage({ ...SUN, sky: ['#7a5a48', '#7a5a48'], way: [-0.5, 0.85, 0.5], power: 0.66, much: 0.8, shade: 18, stars: 0 })
    floor(scene, '#7a5a48', -0.1)
    build(scene, (m) => { m.box(0, 0, 0, 10.4, 0.06, 9, PAPER, true).can(-0.5, 0.06, -0.2, 3.7, 0.02, INK, 3.7, 60).can(-0.5, 0.08, -0.2, 3.62, 0.02, '#fff8e4', 3.62, 60) })
    build(scene, (m) => { m.each(9, (i) => { const a = i * 0.698; m.can(0.4 + Math.cos(a) * (0.62 + (i % 3) * 0.1), 0.1, 0.3 + Math.sin(a) * (0.5 + (i % 2) * 0.12), 0.34, 0.02, '#a8987e', 0.34, 14) }).can(0.4, 0.12, 0.3, 0.62, 0.02, INK, 0.62, 20).can(0.75, 0.12, 0.1, 0.4, 0.02, INK, 0.4, 16); for (const [x, z, r] of [[-2.3, -1.3, 0.16], [-2.0, -1.1, 0.1], [-1.7, 1.6, 0.13]]) m.can(x, 0.1, z, r, 0.02, INK, r, 12) })
    const [tip, way]: V[] = [[1.25, 0.16, 0.75], [0.5, 0.8, 0.42]]
    const h = grab(scene, { pose: 'pinch', on: v(tip).add(v(way).normalize().multiplyScalar(1.2)).toArray() as V, along: way, to: [-0.7, -0.35, -0.62], palm: [-0.45, -0.85, 0.35], side: 1, from: [6.8, 3.4, 6.4], size: 1.2, colors: [HIM.skin, HIM.topColor, WHITE] })
    const q = soft(scene, (c) => c.add(worm([tip, v(tip).add(v(way).normalize().multiplyScalar(0.3)).toArray() as V, v(tip).add(v(way).normalize().multiplyScalar(4.6)).toArray() as V], [0.02, 0.09, 0.07], { sides: 7 }), paint(WHITE)))
    return shot(scene, lens(40, [0.2, 10.6, 6], [0.2, 0, 0.1]), [h, q])
  } },
  'lit-8b': { size: [1700, 850], share: 0.58, make: () => {
    const { scene } = stage({ sky: ['#1f2454', '#2c3268', '#40437e', '#645a94', '#9a7298'], sun: '#b9b8ff', way: [-0.5, 0.6, 0.6], power: 0.5, over: '#a8a8f0', under: '#4a4270', much: 0.62, stars: 60, shade: 60 })
    floor(scene, '#4f5a74')
    build(scene, (m) => { m.box(0, 0, 0, 16, 10, 10, '#8a82a0', true).cut([[-9.4, 10], [9.4, 10], [6.4, 13.4], [-6.4, 13.4]], 5.8, 11.6, '#6a4f70'); m.box(-4.6, 0, 5.1, 3.2, 5.8, 0.4, INK, true); for (const x of [-4.6, 0, 4.6]) m.box(x, 6.4, 5.1, 2.4, 2.7, 0.3, INK, true); m.box(1.6, 1.8, 5.1, 2.4, 2.9, 0.3, INK, true).shine(4.6, 6.7, 5.3, 1.9, 2.1, 0.2, '#ffd98a').box(4.6, 6.7, 5.45, 0.14, 2.1, 0.05, INK, true) }, [6, 0, -8], -0.12)
    halo(scene, [10.9, 7.7, -1.8], 3.2, '#ffd98a', 0.18)
    fence(scene, [-24, 0, 2], 15)
    fence(scene, [5.4, 0, 2], 14)
    build(scene, (m) => { m.each(5, (i) => m.can(-26 + i * 5.2 + (i > 3 ? 22 : 0), 0, -14 - (i % 2) * 5, 1.4, 15, '#38465c', 0.15, 10)); m.box(0, 0.02, 8, 120, 0.05, 5.4, '#7a7a98', true) })
    return shot(scene, lens(36, [-3, 6.4, 31], [0, 6.6, -6]), [])
  } },
  'lit-8c': { size: [1500, 850], share: 0.5, make: () => {
    const { scene } = wall({ open: [0.2, 0.2], small: { lights: 260 }, stand: false })
    const who = ([-1, 1] as const).map((s) => grab(scene, { pose: 'hold', on: [s * 1.02, 8.5, 1.02], along: [0.06 * s, 1, 0], palm: [0, 0, -1], side: s, from: [s * 6.6, 6.2, 7.6], size: 1.25, colors: GLOVE, iron: IRON }))
    blots(who[1], [0, 9, 15], [[1.4, 8.8, 1.4], [1.7, 8.5, 1.5], [1.4, 8.2, 1.5]])
    return shot(scene, lens(38, [0, 9, 15], [0, 8.7, 0]), who)
  } },
  ...Object.fromEntries((['d', 'e', 'f'] as const).map((k, i): [string, Panel] => [`lit-8${k}`, { size: [900, 700], share: 0.32, make: () => {
    const { scene } = wall({ open: [0, 0], seen: false, air: SHUT, lines: i + 1 })
    // the later it is, the more of them have sat down
    if (i) build(scene, (m) => { m.box(6.6, 4.2, 1.4, 3.8, 0.1, 2.6, i > 1 ? '#6a5a70' : '#8a7a86', true) })
    const g = i === 0 ? guard(scene, [{ x: 1.8, z: 2.4, how: null, turn: 0 }]) : i === 1 ? guard(scene, [{ x: -1.6, z: 3, how: null, turn: Math.PI - 0.3 }]) : { roots: [], live: [] }
    if (i === 2) { halo(scene, [6.6, 6.2, 1.4], 0.01); web(scene, [-3.4, 13.9, -0.7], 3.4, [1, -1]) }
    return shot(scene, lens(36, [0.4, 7.4, 25], [0.4, 7.4, -4]), g.roots, g.live)
  } }])),
  // 9. All of them, on the street
  'lit-9a': { size: [1300, 850], share: 0.42, make: () => {
    const { scene } = wall({ open: [0.29, 0.29], front: true, seen: false, stand: false, air: { ...SUN, way: [0.2, 0.5, -0.8], power: 0.6 } })
    const back = new T.Mesh(new T.PlaneGeometry(80, 60), flat('#1f1226'))
    back.position.set(0, 10, 9)
    scene.add(back)
    const g = guard(scene, [{ x: 0.36, z: 3.4, how: null, look: [0, 6, -30] }])
    return shot(scene, lens(17, [-0.3, 6.8, -26], [0, 6.2, 0]), g.roots, g.live)
  } },
  'lit-9b': { size: [1700, 850], share: 0.56, make: () => {
    const { scene } = stage({ sky: ['#23253f', '#34365a', '#4a4c70', '#6a6684', '#a08a90'], sun: '#c8c4e8', way: [-0.2, 0.7, -0.6], power: 0.42, over: '#c0c0e0', under: '#5a5668', much: 0.74, shade: 60, stars: 60 })
    floor(scene, '#6d6c7e')
    for (const [i, x] of [-34, -19, 19, 34].entries()) build(scene, (m) => cottage(m, TOWN[i % 4], '#5a5468'), [x, 0, -22 - (i % 2) * 3], 0)
    // the sun, for once: dark, with a bright edge
    const SUNNY: V = [0, 27, -70]
    const glow = halo(scene, SUNNY, 13, '#fff0d0', 0.34)
    const sun = build(scene, (m) => m.glow(0, 0, 0, 6.2, '#fff6dc', 1), SUNNY)
    const moon = build(scene, (m) => m.orb(0, 0, 0, 5.6, '#1a1a2e'), [0.2, 26.1, -62])
    const roll = dice(9)
    const who = Array.from({ length: 15 }, (_, i) => { const far = i < 9; const x = far ? -15 + i * 3.8 + roll() * 1.2 : [-9.4, -5.6, -1.4, 3.0, 7.0, 10.6][i - 9]; return human(scene, { ...someone(i * 31 + 4), hat: 'none', top: i % 3 ? 'jacket' : 'gown', topColor: ['#8a6a90', '#9a8060', '#5f7a9a', '#a86060', '#64806a'][i % 5], eyewear: 'none' } as Looks, [x, 0, far ? -8 + roll() * 2.4 : 3 + roll() * 1.4], -x * 0.02 + (roll() - 0.5) * 0.3, { look: [0, 34, -62], k: i % 7 === 3 ? 0.66 : 1 }) })
    const camera = lens(44, [1.2, 3.4, 20], [0.4, 11.6, -14])
    return shot(scene, camera, [...who, sun, moon], [], () => glow(camera))
  } },
  'lit-9c': { size: [1000, 850], share: 0.33, make: () => {
    const { scene, wings } = wall({ open: [0, 1.25], small: { lights: 420 }, stand: false })
    wings[1].updateMatrixWorld(true)
    const on = wings[1].localToWorld(v([-8.85, 5.0, 0])).toArray() as V
    const h = grab(scene, { pose: 'hold', on, along: [0.02, 1, 0], palm: [0.4, 0, -0.92], side: 1, from: [on[0] + 2.6, on[1] - 4.6, on[2] + 5], size: 1.2, colors: GLOVE, iron: IRON })
    return shot(scene, lens(40, [1.4, 8.6, 23], [2.6, 8.2, -4]), [h])
  } },
  'lit-9d': { size: [2000, 850], share: 0.64, make: () => {
    const { scene } = wall({ small: { lights: 420 } })
    const g = guard(scene, [{ x: -0.6 }, { x: -4.4, seed: SEEDS[1] }, { x: 3.0, seed: SEEDS[2] }, { x: -8.8, z: 5, seed: SEEDS[4], how: null, turn: -0.5 }, { x: 12, z: 5, seed: SEEDS[6], how: null, turn: 0.5 }])
    return shot(scene, lens(38, [0.6, 7.6, 24], [0.6, 7.8, -4]), g.roots, g.live)
  } },
  // 10. A name
  'lit-10a': { size: [1300, 850], share: 0.44, make: () => {
    const { scene } = wall({ small: { lights: 900 }, stand: false })
    build(scene, (m) => m.each(2, (i) => m.box(2.6 + i * 0.1, i * 0.72, -0.1, 3.0, 0.66, 2.6, ['#7a3d3a', '#3f5a6e'][i], true)))
    const g = guard(scene, [{ x: -1.9 }])
    return shot(scene, lens(29, [0.8, 6.8, 23], [0.5, 6.4, -4]), [...g.roots, suited(scene, [2.7, 1.42, 0.2])], g.live)
  } },
  'lit-10b': { size: [900, 850], share: 0.3, make: () => {
    const { scene } = wall({ front: true, seen: false, stand: false })
    const g = guard(scene, [{ x: 0, talk: true, look: [-6, 4.6, -4] }])
    return shot(scene, lens(20, [-1.4, 6.0, -17], [0, 5.8, 0]), g.roots, g.live)
  } },
  'lit-10c': { size: [1300, 850], share: 0.42, make: () => page([['Still lit.', -4.6, -1.4, 1.0], ['Small wet world.', -2.6, 0.1, 1.1]], { tip: [3.6, 0.14, 0.2], more: (g) => { build(g, (m) => { m.bar([-6.8, 0.14, 0.3], [1.7, 0.14, 0], 0.14, BLUE).bar([3.62, 0.12, -0.55], [3.6, 0.12, 0.2], 0.09, BLUE); for (const [x, z, r] of [[-1.6, 1.7, 0.42], [-1.1, 2.1, 0.16], [-2.1, 2.15, 0.12]]) m.can(x, 0.1, z, r, 0.02, '#8f9ccc', r, 20) }) } }) },
  'lit-10d': { size: [2200, 850], share: 0.8, make: () => {
    const { scene } = wall({ small: { lights: 900 } })
    build(scene, (m) => m.each(2, (i) => m.box(0.6 + i * 0.1, i * 0.72, -0.1, 3.0, 0.66, 2.6, ['#7a3d3a', '#3f5a6e'][i], true)))
    const g = guard(scene, [{ x: -3.4 }])
    return shot(scene, lens(38, [0.6, 7.6, 24], [0.6, 7.8, -4]), [...g.roots, suited(scene, [0.7, 1.42, 0.2])], g.live)
  } },
}
/** In a corner, for a long time. */
function web(scene: T.Object3D, at: V, r: number, [sx, sy]: [number, number]) {
  build(scene, (m) => { for (let i = 0; i < 4; i++) { const a = (i / 3) * (Math.PI / 2); m.bar([0, 0, 0], [sx * Math.cos(a) * r, sy * Math.sin(a) * r, 0.02], 0.05, '#e8e4f0'); if (i) for (const k of [0.3, 0.52, 0.76]) { const b = ((i - 1) / 3) * (Math.PI / 2); m.bar([sx * Math.cos(a) * r * k, sy * Math.sin(a) * r * k, 0.02], [sx * Math.cos((a + b) / 2) * r * k * 0.86, sy * Math.sin((a + b) / 2) * r * k * 0.86, 0.02], 0.04, '#e8e4f0').bar([sx * Math.cos((a + b) / 2) * r * k * 0.86, sy * Math.sin((a + b) / 2) * r * k * 0.86, 0.02], [sx * Math.cos(b) * r * k, sy * Math.sin(b) * r * k, 0.02], 0.04, '#e8e4f0') } } }, at)
}
