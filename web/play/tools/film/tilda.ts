/**
 * The pictures of "Anybody Home?", number eight. The script is docs/comics/the-nine.md, and what is said over them is in
 * content/comics/anybody-home/issue.json. It is about one person and what she has made, so both are the same as in the game: TILDA in cast.ts, as
 * she was before her hair was white and before the hat, and the old one in guns/. Which house is hers can't be seen in any of them.
 */
import * as T from 'three'
import { type Role, TILDA } from '@/scene/people/cast'
import type { Clay } from '@/engine/paint/clay'
import { startGoo } from '@/scene/things/goo'
import { buildGun, shown } from '@/scene/things/guns/gun'
import { buildAlien, stranger } from '@/scene/people/aliens'
import { still } from '@/scene/earth/land'
import { buildPerson } from '@/scene/people/person'
import { pen } from '@/engine/paint/solid'
import { deep, paint, worm } from '@/scene/people/species/kit'
import type { Mark } from '@/scene/kit/marks'
import type { Feeling } from '@/rules/people/faces'
import { type Looks, PLAIN } from '@/rules/people/looks'
import { dice } from '@/rules/base/rough'
import { type Dressed, grab, hand, soft } from './hands'
import { type Air, build, flat, halo, lens, type Panel, stage, v } from './scarf'
import type { Printed } from './print'
import { tracks } from './quick'
import { place } from './stage'
import type { V } from './studio'

const [SNOW, ROPE, STEEL] = ['#f4f1e8', '#d9b98a', '#c4ccd4'].map((c) => paint(c).getHex())
const OLDROPE = deep(paint('#d9b98a'), 0.86).getHex()
/** How her hair went, in eleven years, and what it is today. */
const HAIR = ['#5b3a30', '#6e4c40', '#8a6b5e', '#a78f84', '#c4b5ab', '#dcd2c8', '#f4f1e8'] as const
/** Clay that has another color in a few places. */
const dyed = (c: Clay, dye: (color: T.Color) => T.Color | null): Clay => {
  const own: Clay = new Proxy(c, { get(o, key) {
    const what = Reflect.get(o, key, o)
    if (typeof what !== 'function') return what
    return (...a: unknown[]) => { if (key === 'add') { const to = dye(a[1] as T.Color); if (!to) return own; a[1] = to } const r = what.apply(o, a); return r === o ? own : r }
  } })
  return own
}
/** year: 0 is the night on which it begins, 6 is today. */
function younger(year: number, hat = false): Role {
  const hair = paint(HAIR[year])
  const swap = (c: T.Color) => (c.getHex() === SNOW ? hair : c)
  const bare = (c: T.Color) => ([ROPE, OLDROPE, STEEL].includes(c.getHex()) ? null : c)
  return {
    ...TILDA, id: `tilda-${year}${hat ? '-hat' : ''}`, mood: 'neutral', stoop: 0.05 + year * 0.05, belly: 0.4 + year * 0.05, habit: undefined,
    looks: { ...TILDA.looks, hair: HAIR[year] }, brow: { ...TILDA.brow!, color: year < 4 ? '#3b2623' : TILDA.brow!.color },
    hair: (c, k) => TILDA.hair!(dyed(c, swap), k),
    sways: hat ? TILDA.sways : { at: TILDA.sways!.at, draw: (c) => BUN(c, hair) },
    body: (c, over) => TILDA.body!(year < 6 ? dyed(c, bare) : c, over),
    hands: year < 6 ? undefined : TILDA.hands,
  }
}
/** What stands on her head later is a bun here, with a pencil through it. */
const BUN = (c: Clay, hair: T.Color) => {
  for (const [y, r, h] of [[0.1, 0.5, 0.34], [0.36, 0.42, 0.34]]) c.add(new T.SphereGeometry(1, 18, 12).scale(r, h, r).translate(0, y, 0.12), hair)
  for (let i = 0; i < 5; i++) { const a = i * 1.26; c.ink([0, 0.25, 0.5, 0.75, 1].map((t) => [Math.sin(a + t) * (0.52 - t * 0.2), 0.02 + t * 0.5, 0.12 - Math.cos(a + t) * (0.52 - t * 0.2)])) }
  c.put({ x: 0, y: 0.34, z: 0.1, turn: [0, 0.3, 1.25] }, () => c.add(new T.CylinderGeometry(0.05, 0.05, 1.5, 8), paint('#ffd84a')).add(new T.ConeGeometry(0.05, 0.16, 8).translate(0, 0.83, 0), paint('#f0d8b0')))
}

type Turn = [number, number, number]
type Look = {
  year?: number; hat?: boolean; feel?: Feeling; look?: V; size?: number; sit?: boolean
  /** A closed hand: where it is, in feet from between her own, with the front at -z, and how it is turned. */
  left?: { at: V; turn?: Turn }; right?: { at: V; turn?: Turn }
  /** An arm that holds nothing: at the shoulder and at the elbow. x lifts it to the front, z goes away from the body. */
  arms?: [[Turn, Turn] | null, [Turn, Turn] | null]
  nod?: number; aside?: number; tilt?: number; lean?: number; run?: number; talk?: boolean
}
const E = (t: Turn) => new T.Quaternion().setFromEuler(new T.Euler(...t, 'YXZ'))
/** Whoever has the legs and arms of a person, in a pose, and stands still in it. */
export function posed(scene: T.Object3D, p: ReturnType<typeof buildPerson>, at: V, turn: number, { feel, look, size = 1, sit, left, right, arms, nod, aside = 0, tilt = 0, lean = 0, run = 0 }: Look = {}) {
  p.root.position.set(...at)
  p.root.rotation.y = turn
  p.root.scale.multiplyScalar(size)
  p.root.traverse((m) => { if (m instanceof T.Mesh) m.castShadow = m.receiveShadow = true })
  scene.add(p.root)
  p.root.updateMatrixWorld(true)
  if (feel) p.feel(feel)
  if (look) p.look(v(look))
  for (let i = 0; i < 22; i++) p.stride(0.06, run, true)
  if (sit) p.sit()
  const head = p.head.parent!
  const trunk = head.parent!
  const fores: T.Object3D[] = []
  p.root.traverse((o) => { if (o.name === 'forearm') fores.push(o) })
  trunk.parent!.rotation.set(-lean, 0, 0)
  if (nod !== undefined) head.rotation.set(-nod, aside, tilt, 'YXZ')
  arms?.forEach((a, i) => { if (!a) return; const k = i ? 1 : -1; fores[i].parent!.rotation.set(a[0][0], k * a[0][1], k * a[0][2]); fores[i].rotation.set(a[1][0], k * a[1][1], k * a[1][2]) })
  ;[left, right].forEach((h, i) => { if (h) p.hand(i as 0 | 1, v(h.at), E(h.turn ?? [0, 0, 0])) })
  p.root.updateMatrixWorld(true)
  return { root: p.root, person: p, head, /** Something that turns along with a closed hand. */ into: (i: 0 | 1, o: T.Object3D) => { let g: T.Object3D | null = null; fores[i].traverse((x) => { if (!g && x !== fores[i] && x.position.y < -0.6 && x.children.length && x.parent === fores[i]) g = x }); g!.add(o) } }
}
const tilda = (scene: T.Object3D, at: V, turn: number, how: Look = {}) => posed(scene, buildPerson('#fffdf5', younger(how.year ?? 0, how.hat)), at, turn, how)
/** The thing itself. Its handle is at its origin, and its front looks to -z. */
function gun(scene: T.Object3D, at: V, turn: Turn, k = 1, { left = 9, charge = 0 } = {}) {
  const g = buildGun(still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), still(pen(0.9)), shown('old', [], '#2f8dff', left, ''))
  if (charge) g.charge(charge)
  for (let i = 0; i < 40; i++) g.tick(1 / 30, 0)
  const own = new T.Group().add(g.root)
  own.position.set(...at)
  own.rotation.set(...turn, 'YXZ')
  own.scale.setScalar(k)
  own.traverse((o) => { if (o instanceof T.Mesh) o.castShadow = !(o.material as T.Material).transparent })
  scene.add(own)
  return own
}
const calm = (scene: T.Scene, camera: T.PerspectiveCamera, who: T.Object3D[], more: Partial<Printed> = {}): Printed => ({ scene, camera, reach: 260, who, tick: () => {}, ...more })


// ---------- what it all looks like ----------
const [INK, CREAM, WOOD, TIN, RED, WHITE, BLUE, BRASS] = ['#2b2438', '#fff6e0', '#b9824c', '#c3ccd4', '#d8352f', '#ffffff', '#2f8dff', '#e0a93a']
const PIT: Air = { sky: ['#0d1032', '#12163e', '#1a2050', '#262e66', '#38427e'], sun: '#fff0c8', way: [-0.3, 0.75, 0.7], power: 0.62, over: '#8f9cff', under: '#4a3a52', much: 0.6, stars: 200, shade: 60 }
const CELLAR: Air = { sky: ['#3a4a58', '#3a4a58'], sun: '#ffe9c4', way: [-0.45, 0.85, 0.8], power: 0.62, over: '#cfe0f0', under: '#6a6a7a', much: 0.74, shade: 34 }
const LONE: Air = { sky: ['#1c2458', '#2a3470'], sun: '#dfe4ff', way: [-0.5, 0.8, 0.9], power: 0.72, over: '#b4beff', under: '#5a4a86', much: 0.8, shade: 30 }
/** Her sleeve from close by: when it began, and today. */
const HERS: Dressed = ['#d09f78', '#e8b23a', '#c08c22']
const TODAY: Dressed = [...HERS.slice(0, 3), '#a5764f'] as unknown as Dressed

/** Blue, as it turns around itself: painted once, for all the gates there are. */
let goo: T.CanvasTexture | null = null
const blue = () => {
  if (goo) return goo
  const c = document.createElement('canvas')
  startGoo(c, BLUE)!.draw({ time: 3, open: 0.42, hole: 0, sign: 0, done: 0, splash: 1 }, [1024, 1024])
  const own = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 })
  const pic = own.getContext('2d')!
  // nothing splashes over the edge of these
  pic.arc(512, 512, 455, 0, 7)
  pic.clip()
  pic.drawImage(c, 0, 0)
  goo = new T.CanvasTexture(own)
  goo.colorSpace = T.SRGBColorSpace
  return goo
}
/** An old gate, on a foot of stone: the same one everywhere, as somebody made them all. Its middle is as high as it is wide, and a bit. on: it is full of blue. Otherwise one sees its glass. */
function gate(scene: T.Object3D, at: V, turn = 0, { r = 5, on = true, k = 1, hole }: { r?: number; on?: boolean; k?: number; /** Somebody has made one in it, from the other side: from its middle, and how large. */ hole?: [number, number, number] } = {}) {
  const g = new T.Group()
  g.position.set(...at)
  g.rotation.y = turn
  g.scale.setScalar(k)
  scene.add(g)
  const y = r + 0.9
  build(g, (m) => {
    m.arch(0, y, 0, r * 1.05, r * 0.11, '#8f8aa0', 0, 1).arch(0, y, 0.36, r * 0.99, r * 0.03, BRASS, 0, 1)
    m.each(12, (i) => { const a = (i / 12) * Math.PI * 2 + 0.26; m.orb(Math.cos(a) * r * 1.05, y + Math.sin(a) * r * 1.05, 0.34, r * 0.075, i % 3 ? '#6e6a84' : BRASS, 1, 0.8) })
    m.box(0, 0, 0, r * 1.5, 0.9, 2.8, '#6e6a84', true).box(0, 0.9, 0, r * 0.9, 0.4, 2.2, '#8f8aa0', true)
    for (const s of [-1, 1]) m.cut([[s * r * 0.75, 0.9], [s * r * 0.3, 0.9], [s * r * 0.62, r * 0.42 + 0.4], [s * r * 0.86, r * 0.52 + 0.6]], 0, 1.6, '#7d7892')
  })
  if (on) { const o = new T.Mesh(new T.PlaneGeometry(r * 2.36, r * 2.36), new T.MeshBasicMaterial({ map: blue(), transparent: true, alphaTest: 0.5, fog: false, side: T.DoubleSide })); o.position.set(0, y, 0.05); g.add(o) }
  else if (hole) { pierced(g, Array.from({ length: 60 }, (_, i): [number, number] => [Math.cos((i / 60) * Math.PI * 2) * r * 0.98, y + Math.sin((i / 60) * Math.PI * 2) * r * 0.98]), [hole[0], y + hole[1]], hole[2], 0.1, '#28407c'); rim(g, [hole[0], y + hole[1], 0.14], hole[2], 2) }
  else for (const [rr, z, c] of [[0.98, 0, '#1c2c58'], [0.8, 0.03, '#22376c'], [0.5, 0.06, '#294480']] as const) { const o = new T.Mesh(new T.CircleGeometry(r * rr, 48), flat(c)); o.position.set(0, y, z); g.add(o) }
  if (!on && !hole) for (const [a, b, w] of [[-0.55, 0.5, 0.05], [-0.4, 0.42, 0.1]]) { const o = new T.Mesh(new T.PlaneGeometry(r * w, r * 1.1).rotateZ(-0.7).translate(r * a, y + r * b * 0.6, 0.1), flat('#7fa4e0', 0.6)); g.add(o) }
  return { root: g, y: at[1] + y * k }
}
/** Light out of a gate, on whoever stands in front of it. */
const shining = (scene: T.Object3D, at: V, much = 260, far = 40, color = BLUE) => { const l = new T.PointLight(color, much, far, 1.7); l.position.set(...at); scene.add(l); return l }

type Dress = Partial<Looks>
const body = (looks: Dress) => buildPerson('#fffdf5', { ...PLAIN, ...looks })
const person = (scene: T.Object3D, looks: Dress, at: V, turn: number, how: Look = {}) => posed(scene, body(looks), at, turn, how)
type One = ReturnType<typeof posed>
/** Every man in every picture from 1951 has one. */
const fedora = (o: One, color = '#6a5a4a') => build(o.person.head, (m) => m.can(0, 0.24, 0, 1.3, 0.09, color, 1.26, 28).can(0, 0.3, 0, 0.92, 0.86, color, 0.8, 24).can(0, 0.32, 0, 0.94, 0.2, INK, 0.92, 24))
const capped = (o: One, color = '#2f3c58') => build(o.person.head, (m) => m.can(0, 0.24, 0, 0.98, 0.42, color, 1.0, 24).can(0, 0.66, 0, 1.12, 0.62, color, 1.06, 24).cut([[-0.75, 0.24], [0.75, 0.24], [0.6, 0.36], [-0.6, 0.36]], -1.05, 0.8, INK))
const SUIT: Dress = { skin: '#e8bd98', hair: '#3a3436', cut: 'short', top: 'jacket', topColor: '#4a5068', bottomColor: '#3c4158', shoes: '#2f2a2b', build: 'broad', tall: 6, head: 'block', nose: 'bump' }
const GUARD: Dress = { skin: '#f0c9a6', hair: '#8a5a3c', cut: 'short', beard: 'mustache', top: 'shirt', topColor: '#8a97b0', bottomColor: '#2f3c58', shoes: '#2f2a2b', build: 'broad', belly: 0.9, tall: 5.8 }
/** What they wear is of no country. */
const SOLDIER: Dress = { top: 'jacket', topColor: '#7d8068', bottomColor: '#6a6c56', shoes: '#33302c', footwear: 'boots', cut: 'short', hat: 'helmet', hatColor: '#5f6250', tall: 5.9 }
const LABS: Dress[] = [{ skin: '#7c5238', hair: '#2f2a2b', cut: 'afro', top: 'coat', eyewear: 'square', bottomColor: '#5b6f8c' }, { skin: '#f3d3b8', hair: '#c0563a', cut: 'bob', top: 'coat', bottom: 'skirt', bottomColor: '#5f4a5a', shape: 0.6 }, { skin: '#f0c9a6', hair: '#c9c2b4', cut: 'bald', beard: 'full', top: 'coat', eyewear: 'round', bottomColor: '#4d5a55', build: 'broad' }, { skin: '#a97650', hair: '#2f2a2b', cut: 'tail', top: 'coat', bottomColor: '#4a4660', shape: 0.4 }]
const clipboard = (m: Mark, x: number, y: number, z: number, k = 1) => m.box(x, y, z, 0.8 * k, 1.1 * k, 0.06, '#a9713f', true).box(x, y + 0.06 * k, z + 0.05, 0.68 * k, 0.92 * k, 0.03, CREAM, true).box(x, y + 0.98 * k, z + 0.08, 0.34 * k, 0.12 * k, 0.06, TIN, true)

/** The cellar of the Office. The back wall is at z -9. */
function cellar(air: Air = CELLAR) {
  const { scene, light } = stage(air)
  build(scene, (m) => {
    m.each(20, (i) => m.each(6, (j) => m.box(-38 + i * 4, -0.3, -7 + j * 4, 3.94, 0.3, 3.94, (i + j) % 2 ? '#8a94a0' : '#7f8996', true)))
    m.box(0, 0, -9.5, 90, 22, 1, '#7c8f98', true).box(0, 0, -8.9, 90, 4.4, 0.3, '#4f6f78', true).box(0, 4.4, -8.86, 90, 0.3, 0.4, '#3c5860', true)
    for (const x of [-22, -11, 11, 22]) m.box(x, 0, -8.6, 1.6, 22, 1.2, '#6a7c86', true)
    // what every cellar has under its ceiling
    m.bar([-45, 14.4, -7.6], [45, 14.4, -7.6], 0.8, '#b0603a').bar([-45, 15.8, -7.8], [45, 15.8, -7.8], 0.5, TIN); for (const x of [-16, 4, 17]) m.bar([x, 14.4, -7.6], [x, 22, -7.6], 0.8, '#b0603a').can(x, 14, -7.6, 0.6, 0.8, '#8a4a30')
  })
  return { scene, light }
}
/** Eleven of them, and each one carries the same. */
const soldier = (scene: T.Object3D, i: number, at: V, turn: number, how: Look = {}) => {
  const o = person(scene, { ...SOLDIER, skin: ['#f0c9a6', '#a97650', '#e8bd98', '#7c5238', '#f3d3b8'][i % 5], hair: ['#3a2f2c', '#8a5a3c', '#2f2a2b'][i % 3], tall: 5.7 + (i % 3) * 0.2, build: (['usual', 'broad', 'slim'] as const)[i % 3] }, at, turn, how)
  build(o.head.parent!, (m) => m.box(0, 2.6, 0.95, 1.5, 1.8, 0.75, '#5f6250', true).bar([-0.9, 4.6, 0.95], [0.9, 4.6, 0.95], 0.42, '#8a8468').box(0, 3, 1.36, 1.2, 0.7, 0.16, '#6e715c', true))
  return o
}
const suited = (scene: T.Object3D, at: V, turn: number, how: Look = {}) => {
  const o = person(scene, SUIT, at, turn, how)
  return o
}
/** Something that lies on its side and is round: from there to there. */
const rod = (c: Parameters<Parameters<typeof soft>[1]>[0], a: V, b: V, r: number, color: string, end = r) => c.add([new T.CylinderGeometry(end, r, v(a).distanceTo(v(b)), 28).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v(b).sub(v(a)).normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)], paint(color))
const mug = (m: Mark, x: number, y: number, z: number, k = 1, color = '#d8604a') => m.can(x, y, z, 0.5 * k, 0.95 * k, color, 0.52 * k, 24).can(x, y + 0.9 * k, z, 0.44 * k, 0.07 * k, '#4a2e22', 0.44 * k, 24)
const steam = (scene: T.Object3D, at: V, k = 1, color = '#ffffff') => [-0.4, 0.05, 0.5].map((x, i) => { const o = new T.Group(); for (const g of worm(Array.from({ length: 7 }, (_, j): V => [x * k + Math.sin(j * 1.1 + i * 2) * 0.13 * k, j * 0.36 * k, 0]), [0.02 * k, 0.05 * k, 0.045 * k, 0.01 * k], { sides: 6, steps: 18 })) o.add(new T.Mesh(g, flat(color, 0.8))); o.position.set(...at); scene.add(o); return o })
/** Three things with a hole in them: a door of a refrigerator, a gate that is out, a wall. */
const pierced = (scene: T.Object3D, outline: [number, number][], [x, y]: [number, number], r: number, deep: number, color: string) => {
  const s = new T.Shape(outline.map((p) => new T.Vector2(...p)))
  s.holes.push(new T.Path().absarc(x, y, r, 0, Math.PI * 2, true))
  const o = new T.Mesh(new T.ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 40 }), still(new T.MeshLambertMaterial({ color })))
  o.castShadow = o.receiveShadow = true
  scene.add(o)
  return o
}
/** What a hole that somebody has made herself has for an edge: it wobbles. */
const rim = (scene: T.Object3D, at: V, r: number, seed = 1) => {
  for (const [k, z, c, wild] of [[1.5, 0, BLUE, 0.13], [1.26, 0.02, '#8fe4ff', 0.09], [1.1, 0.04, '#0e1a6a', 0.05]] as const) {
    const wave = (a: number) => r * k * (1 + wild * (Math.sin(a * 5 + seed) * 0.6 + Math.sin(a * 9 + seed * 3) * 0.5))
    const s = new T.Shape(Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * Math.PI * 2; return new T.Vector2(Math.cos(a) * wave(a), Math.sin(a) * wave(a)) }))
    s.holes.push(new T.Path().absarc(0, 0, r * 0.99, 0, Math.PI * 2, true))
    const o = new T.Mesh(new T.ShapeGeometry(s, 40), flat(c))
    o.position.set(at[0], at[1], at[2] + z)
    scene.add(o)
  }
}
const oblong = (w: number, h: number): [number, number][] => [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]]
/** Old, and it hums. Its foot is at `at`, and its door looks to +z. hole: there is one in it, and what one sees through that is up to whoever wants to. */
function fridge(scene: T.Object3D, at: V, turn = 0, hole = false, color = '#e8dcc0') {
  const g = new T.Group()
  g.position.set(...at)
  g.rotation.y = turn
  scene.add(g)
  if (hole) {
    pierced(g, oblong(4.4, 6), [0, 3.4], 1, 0.3, color).position.set(0, 0.4, 1.7)
    build(g, (m) => { for (const s of [-1, 1]) m.box(s * 2.1, 0.4, 0, 0.2, 9.4, 3.6, color, true); m.box(0, 0.4, -1.8, 4.4, 9.4, 0.2, color, true) })
    rim(g, [0, 3.8, 2.04], 1)
  } else build(g, (m) => m.box(0, 0.4, 0, 4.4, 6, 4, color, true))
  build(g, (m) => {
    m.box(0, 6.5, 0, 4.4, 3.2, 4, color, true).box(0, 9.7, 0, 4.1, 0.3, 3.7, '#cfc2a4', true).box(0, 0, 0, 4, 0.4, 3.6, INK, true)
    m.bar([1.7, 4.4, 2.3], [1.7, 6, 2.3], 0.22, TIN).bar([1.7, 6.9, 2.3], [1.7, 8.2, 2.3], 0.22, TIN)
    m.box(-0.9, 7.4, 2.02, 1, 1.2, 0.06, WHITE, true).box(-0.9, 8.4, 2.08, 0.26, 0.26, 0.1, RED, true).box(0.4, 7.7, 2.02, 0.8, 0.6, 0.06, '#ffd84a', true)
  })
  return g
}
const HOMEY: Air = { sky: ['#f0c890', '#f0c890'], sun: '#fff0cc', way: [-0.55, 0.85, 0.75], power: 0.8, over: '#fff8ea', under: '#c89a78', much: 0.84, shade: 26 }
const LATE: Air = { sky: ['#6a5a86', '#6a5a86'], sun: '#ffcf8a', way: [-0.35, 0.9, 0.6], power: 0.78, over: '#c8bcf4', under: '#8a6470', much: 0.74, shade: 26 }
/** Her kitchen, from the inside, which is the only side of her house that anybody gets to see. The wall is at z -7. */
function kitchen({ late = false, sky, right = true, shut = false, win = -5 }: { late?: boolean; sky?: string; right?: boolean; shut?: boolean; /** Where the window is. */ win?: number } = {}) {
  const { scene, light } = stage(late ? LATE : HOMEY)
  const out = sky ?? (late ? '#262e66' : '#8fd0e8')
  build(scene, (m) => {
    m.each(18, (i) => m.each(9, (j) => m.box(-25.5 + i * 3, -0.3, -7 + j * 3, 2.95, 0.3, 2.95, (i + j) % 2 ? '#e8d4b0' : '#c9785a', true)))
    m.box(0, 0, -7.5, 60, 18, 1, '#f0c078', true).box(0, 0, -6.9, 60, 0.7, 0.3, '#a8643f', true).box(0, 8.9, -6.85, 60, 0.2, 0.3, '#c9945a', true)
    m.box(0, 4.8, -6.9, 60, 1.6, 0.16, '#5fae9a', true).each(20, (i) => m.box(-28.5 + i * 3, 4.8, -6.84, 0.08, 1.6, 0.16, '#4a8f7e', true))
    // a window, and what weather there is
    m.box(win, 6.4, -6.9, 5.4, 5.4, 0.4, '#fff6e0', true).shine(win, 6.7, -6.62, 4.8, 4.8, 0.1, shut ? '#d8a45a' : out).box(win, 6.6, -6.5, 0.24, 5, 0.2, '#fff6e0', true).box(win, 9, -6.5, 5, 0.24, 0.2, '#fff6e0', true).box(win, 6.1, -6.4, 6, 0.3, 1, '#fff6e0', true)
    // sink, stove, and what one puts on a shelf
    m.box(-5, 0.3, -5.4, 14, 3.9, 2.8, '#5a8f86', true).box(-5, 4.2, -5.3, 14.4, 0.35, 3.1, '#e8d4b0', true)
    for (let i = 0; i < 4; i++) m.box(-10 + i * 3.4, 0.7, -3.96, 3, 3.1, 0.12, '#6ba398', true).box(-9 + i * 3.4, 3, -3.86, 0.6, 0.16, 0.12, BRASS, true)
    m.bar([-8.4, 4.5, -6.2], [-8.4, 5.6, -6.2], 0.18, TIN).bar([-8.4, 5.6, -6.2], [-8.4, 5.6, -5.2], 0.18, TIN)
    if (right) { m.box(3.8, 8.6, -6.3, 5, 0.25, 1.4, '#a8643f', true); m.can(2.1, 8.85, -6.3, 0.45, 0.9, '#d8604a').can(3.4, 8.85, -6.3, 0.4, 1.3, '#5a8fb0').can(4.6, 8.85, -6.3, 0.5, 0.7, '#e8b23a').can(5.7, 8.85, -6.3, 0.35, 1, '#fff6e0') }
  })
  return { scene, light }
}
/** The table, at which it takes her eleven years. Its top is at 3.4. */
const table = (scene: T.Object3D, w = 7) => build(scene, (m) => { m.box(0, 3.1, 1.2, w, 0.3, 3.4, '#c08c50', true); for (const x of [-1, 1]) for (const z of [0, 2.4]) m.box(x * (w / 2 - 0.4), 0, z, 0.35, 3.1, 0.35, '#8a5a3c', true) })
/** The grip of a leaf blower, without the rest of it. */
const grip = (m: Mark, x = 0.6) => m.box(x, 3.4, 1.9, 1.25, 0.45, 0.6, '#d8702f', true).box(x - 0.45, 3.85, 1.9, 0.2, 0.34, 0.3, '#3a3440', true).box(x + 0.4, 3.85, 1.9, 0.2, 0.34, 0.3, '#3a3440', true).bar([x - 0.6, 4.22, 1.9], [x + 0.55, 4.22, 1.9], 0.22, '#3a3440').bar([x + 0.6, 3.62, 1.9], [x + 0.95, 3.62, 1.9], 0.3, TIN)
const jar = (m: Mark, x: number, z = 1.6) => { m.can(x, 3.4, z, 0.32, 0.74, '#bfe4f4', 0.32, 20).can(x, 4.14, z, 0.28, 0.14, BRASS, 0.28, 20); m.glow(x, 3.75, z + 0.27, 0.12, '#4fa4ff', 2); return m }
const tape = (m: Mark, x: number, y: number, z: number) => m.can(x, y, z, 0.42, 0.34, '#c3ccd4', 0.42, 20).can(x, y + 0.34, z, 0.2, 0.02, '#8a5a3c', 0.2, 16)
/** One of six evenings at it. */
const evening = (i: number, sky: string, late: boolean, how: Look, on: (scene: T.Scene, m: Mark) => void, after?: (scene: T.Scene, t: One) => T.Object3D[] | void): Panel => ({ size: [600, 860], share: 0.16, make: () => {
  const { scene } = kitchen({ sky, late, right: false, win: -1.5 })
  build(scene, (m) => m.box(0, 3, -1.5, 2.2, 0.4, 2, '#a8643f', true))
  const top = table(scene)
  const things = build(scene, (m) => on(scene, m))
  const t = tilda(scene, [0, 0.95, -1.4], Math.PI, { year: i, sit: true, ...how })
  const more = after?.(scene, t) ?? []
  return calm(scene, lens(25, [0, 7.4, 14.4], [0, 5.35, 0]), [t.root, things, top, ...more], { who: [t.root, things, ...more] })
} })
/** It gets its current out of the wall, and that is where one can turn it off. */
const cord = (scene: T.Object3D, way: V[], r = 0.09) => soft(scene, (c) => c.add(worm(way, [r, r], { sides: 8, steps: 60 }), paint(INK)))
/** What the watcher always has in one hand. */
const eats = () => { const g = new T.Group(); build(g, (m) => m.box(0, 0.05, -0.25, 0.9, 0.16, 0.7, '#f0d8a0', true).box(0, 0.21, -0.25, 0.96, 0.08, 0.74, '#7fb85a', true).box(0, 0.29, -0.25, 0.92, 0.1, 0.72, '#e8604a', true).box(0, 0.39, -0.25, 0.9, 0.16, 0.7, '#f0d8a0', true)); return g }
const thermos = (scene: T.Object3D, at: V, k = 1, open = true) => build(scene, (m) => { m.can(0, 0, 0, 0.55 * k, 2 * k, '#2f7a6e', 0.55 * k, 28).can(0, 0.3 * k, 0, 0.57 * k, 0.22 * k, CREAM, 0.57 * k, 28).can(0, 2 * k, 0, 0.55 * k, 0.24 * k, TIN, 0.44 * k, 28); if (open) m.can(0, 2.22 * k, 0, 0.36 * k, 0.04 * k, '#1c2430', 0.36 * k, 28); else m.can(0, 2.2 * k, 0, 0.46 * k, 0.6 * k, CREAM, 0.42 * k, 28) }, at)
/** No longer than a match. */
const splinter = (scene: T.Object3D, at: V, turn: Turn, k = 1) => { const g = new T.Group(); build(g, (m) => m.cut([[-0.1, -0.9], [0.13, -0.55], [0.16, 0.5], [0.02, 0.95], [-0.15, 0.25]], 0, 0.14, '#4fa4ff').sheen([[-0.05, -0.6], [0.02, -0.5], [0.03, 0.5], [-0.05, 0.3]], 0.09, '#d4f0ff')); g.position.set(...at); g.rotation.set(...turn); g.scale.setScalar(k); scene.add(g); return g }
type Being = ReturnType<typeof buildAlien>
const settled = <A extends Being>(scene: T.Object3D, o: A, at: V, turn: number, look?: V, feel?: Feeling) => { o.root.position.set(...at); o.root.rotation.y = turn; scene.add(o.root); if (feel) o.feel(feel); for (let i = 0; i < 14; i++) { o.look(look ? v(look) : null); o.tick(0.08, 0, false) } o.root.traverse((m) => { if (m instanceof T.Mesh) m.castShadow = true }); return o }
/** Whoever stands at a gate that nobody uses. It is the same one who greets people at the Layover, many years later. */
const sentry = (scene: T.Object3D, at: V, turn: number, look?: V, feel: Feeling = 'bored') => settled(scene, buildAlien('stilt', '#c79ad6', '#c9a873'), at, turn, look, feel)
/** The other end of it, in a gate: her kitchen, and she. The hole is around `at`. */
const through = (scene: T.Object3D, at: V, feel: Feeling, k = 1) => {
  build(scene, (m) => { m.shine(at[0], at[1] - 3, at[2] - 5, 9, 6, 0.2, '#ffc878').box(at[0], at[1] + 0.6, at[2] - 4.7, 9, 0.5, 0.2, '#5fae9a', true).shine(at[0] - 1.6, at[1] + 0.1, at[2] - 4.6, 1.2, 1.4, 0.1, '#8fd0e8') })
  const t = tilda(scene, [at[0], at[1] - 4.75 * k, at[2] - 1.5], Math.PI, { year: 5, feel, size: k, nod: 0 })
  const l = new T.PointLight('#ffd9a0', 9, 7, 1.4); l.position.set(at[0] + 0.5, at[1] + 0.4, at[2] + 0.6); scene.add(l)
  return t
}
const DREAM: Air = { sky: ['#4a3a78', '#4a3a78'], sun: '#ffd9e8', way: [-0.5, 0.85, 0.7], power: 0.75, over: '#cfc0ff', under: '#6a4a86', much: 0.78, shade: 24 }
/** Whoever sits in the car: one of those who came to look in 1951, and hasn't aged a day. */
const WATCHER: Dress = { skin: '#dfe0a8', hair: '#5a4632', cut: 'short', eyewear: 'shades', top: 'jacket', topColor: '#6a5a4a', bottomColor: '#4a4036', build: 'slim', tall: 6.3 }
/** We, and only ever from behind. */
const US: Dress = { cut: 'mop', hair: '#4a3528', skin: '#e8bd98', top: 'hoodie', topColor: '#c9542f', bottomColor: '#3f5a8a', shoes: '#f1ead6' }
const bill = (m: Mark, x: number, y: number, z: number, turn: number) => { const at = (a: number, b: number): V => [x + Math.cos(turn) * a + Math.sin(turn) * b, y, z - Math.sin(turn) * a + Math.cos(turn) * b]; m.slab([at(-1.7, -0.72), at(1.7, -0.72), at(1.7, 0.72), at(-1.7, 0.72)], 0.05, '#8fb88a').slab([at(-1.5, -0.55), at(1.5, -0.55), at(1.5, 0.55), at(-1.5, 0.55)].map(([a, b, c]) => [a, b + 0.02, c]) as [V, V, V, V], 0.03, '#d8e8c4').can(x, y + 0.02, z, 0.34, 0.03, '#8fb88a', 0.34, 18) }
const boards = (scene: T.Object3D, n: number, x: number, z: number, top: number, w = 1.5, gap = 0.16) => build(scene, (m) => { for (let i = 0; i < n; i++) { const a = x + i * (w + gap); m.cut([[a, -16], [a + w, -16], [a + w, top - 0.5], [a + w / 2, top], [a, top - 0.5]], z, 0.3, i % 3 === 1 ? '#c08850' : '#cf9a5c') } for (const y of [top - 1.6, top - 5]) m.box(x + (n * (w + gap)) / 2, y, z - 0.35, n * (w + gap), 0.6, 0.35, '#a8703f', true) })
const NOON: Air = { sky: ['#4aa8d4', '#74c2dc', '#a6dbe0', '#d8eed8', '#fff3c4'], sun: '#fff0c8', way: [-0.5, 0.75, 0.6], power: 0.9, over: '#dff2ff', under: '#7a9a6a', much: 0.76, shade: 34 }
const blower = (o: One) => build(o.person.root, (m) => { m.orb(1.05, 2.75, -1.1, 0.62, '#d8702f', 0.85, 1.25).box(1.05, 2.3, -0.75, 0.9, 0.5, 0.9, '#3a3440', true).bar([1.05, 3.6, -0.5], [1.05, 3.55, -1.5], 0.2, '#3a3440').bar([1.05, 3.6, -0.5], [1.05, 2.9, -0.4], 0.2, '#3a3440').bar([1.05, 3.55, -1.5], [1.05, 3, -1.6], 0.2, '#3a3440').bar([1.05, 2.7, -1.7], [1.2, 1.1, -4], 0.5, '#3a3440') })
/** Leaves, on the ground and off it. */
const leaves = (scene: T.Object3D, n: number, seed: number, spot: (r: () => number) => V) => build(scene, (m) => { const roll = dice(seed); for (let i = 0; i < n; i++) { const [x, y, z] = spot(roll); const [a, k] = [roll() * 6.3, 0.24 + roll() * 0.16]; const at = (t: number, s: number): V => [x + Math.cos(a + t) * k * s, y + (y > 0.2 ? Math.sin(a * 3 + t) * k * 0.7 : 0.03), z + Math.sin(a + t) * k * s]; m.slab([at(0, 1.3), at(1.57, 0.7), at(3.14, 1.1), at(4.71, 0.7)], 0.03, ['#e8a03a', '#d8602f', '#c98a3a', '#e8c04a'][i % 4]) } })

export const TILDA_ALONE: Record<string, Panel> = {
  // 0. The cover
  'tilda-0': { size: [1440, 1800], share: 1, make: () => {
    const { scene } = kitchen({ late: true, right: false, win: -6.6 })
    const f = fridge(scene, [0.4, 0, -3.6], -0.06, true, '#cfc6e0')
    f.scale.setScalar(1.12)
    build(f, (m) => m.shine(0, 1, -1.5, 4, 6, 0.1, '#ffe9b0').shine(-0.9, 3.2, -1.4, 0.6, 1.6, 0.1, '#8fb0f0'))
    const g = sentry(f, [0, -0.55, 0.9], Math.PI, undefined, 'curious')
    g.root.scale.multiplyScalar(0.58)
    const l = new T.PointLight('#fff2d8', 10, 6, 1.4); l.position.set(-0.3, 4.4, 2.4); f.add(l)
    shining(scene, [0.4, 4.2, 0.6], 90, 15)
    build(f, (m) => { for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2; const [r1, r2] = [1.8, 2.5 + (i % 3) * 0.5]; const at = (r: number, b: number): [number, number] => [Math.cos(a + b) * r, 3.8 + Math.sin(a + b) * r]; if (Math.abs(Math.cos(a) * r2) < 2.1) m.sheen([at(r1, -0.04), at(r2, 0), at(r1, 0.04)], 2.12, i % 2 ? '#2f8dff' : WHITE) } })
    const t = tilda(scene, [-2.3, 0, 3.4], -0.5, { year: 5, feel: 'surprised', run: 0.2, right: { at: [0.42, 3.5, -1.4] }, left: { at: [0.06, 3.5, -2.2] } })
    t.into(1, gun(new T.Group(), [0, 0, 0], [0, 0, 0], 1.7))
    return calm(scene, lens(30, [0.4, 6.4, 20], [-0.1, 5.7, 0]), [t.root, f, g.root], { who: [t.root, g.root] })
  } },
  // 1. In 1951
  'tilda-1a': { size: [2100, 720], share: 0.96, make: () => {
    const { scene } = stage(PIT)
    build(scene, (m) => {
      m.box(0, -0.5, 0, 200, 0.5, 60, '#8a6248', true)
      // the pit: steps of earth all around, and somebody has set up ladders
      m.each(4, (i) => m.box(0, 0, -13 - i * 5, 200, 4 + i * 3.4, 6, ['#7a5440', '#6c4a3c', '#5e4038', '#523834'][i], true))
      m.each(26, (i) => m.orb(-64 + i * 5.1 + (i % 3), 0.1, -9.4 + (i % 4) * 0.8, 0.5 + (i % 3) * 0.3, '#5e4038', 0.7))
      for (const x of [-26, 23]) { for (const s of [-0.9, 0.9]) m.bar([x + s, 0, -9], [x + s, 10.6, -13.6], 0.24, WOOD); m.each(9, (i) => m.bar([x - 0.9, 1 + i * 1.1, -9.42 - i * 0.48], [x + 0.9, 1 + i * 1.1, -9.42 - i * 0.48], 0.2, WOOD)) }
      for (const [x, z] of [[-14.5, -6], [14.5, -6]]) { for (const [dx, dz] of [[-1.2, 0.6], [1.2, 0.6], [0, -1]]) m.bar([x, 11, z], [x + dx, 0, z + dz], 0.22, INK); m.box(x, 11, z, 3, 2, 1.2, INK, true).shine(x, 11.3, z + 0.64, 2.5, 1.4, 0.1, '#fff6cc') }
    })
    // something tall, under a tarpaulin that is tied down
    const cloth = '#6f8a5a'
    const t = build(scene, (m) => {
      const edge = Array.from({ length: 15 }, (_, i): [number, number] => { const a = Math.PI * (1 - i / 14); return [Math.cos(a) * 5.6, 6.2 + Math.sin(a) * 5.5] })
      m.cut([[-7, 0.5], [-6.2, 3], ...edge, [6.2, 3], [7, 0.4], [4.4, 0.9], [2.4, 0.3], [0, 0.9], [-2.6, 0.4], [-4.8, 1]], 0, 2.6, cloth)
      for (const [a, b] of [[[-4.4, 9.4], [-5.2, 1.4]], [[-2, 11], [-2.6, 1.2]], [[1, 11.4], [0.6, 1.4]], [[3.6, 10], [4.6, 1.4]]] as const) m.bar([a[0], a[1], 1.34], [b[0], b[1], 1.36], 0.13, '#55703f')
      for (const y of [4.2, 8.4]) m.bar([-6.2 + (y > 5 ? 0.9 : 0), y, 1.44], [6.2 - (y > 5 ? 0.9 : 0), y + 0.3, 1.44], 0.24, '#d8c08a')
      for (const s of [-1, 1]) m.bar([s * 6, 4.3, 0.6], [s * 10.6, 0, 2.6], 0.14, '#d8c08a').box(s * 10.6, -0.2, 2.6, 0.3, 1, 0.3, WOOD, true)
      // it shines through where it has a gap
      m.sheen([[-4.6, 0.9], [-2.6, 0.35], [-0.2, 0.85], [2.3, 0.3], [4.3, 0.85], [4.2, 0.02], [-4.6, 0.02]], 0.6, '#6fb4ff')
    }, [0, 0, -4.6])
    shining(scene, [0, 0.8, -1.8], 60, 14)
    const hats = ['#6a5a4a', '#4a4a58', '#8a7a5a', '#5a4038']
    const men = ([[-9.4, -0.6, Math.PI - 5.2, '#a08a68'], [-6.3, 2.4, -0.3, '#5a5f74'], [-3.4, 0.4, -0.2, '#7a6a58'], [2.6, 3.0, 0.25, '#6a5248'], [6.2, 0.3, 0.7, '#8a8470'], [9.8, 2.2, 0.9, '#4e566a']] as const).map(([x, z, turn, coat], i) => {
      const o = person(scene, { skin: ['#f0c9a6', '#a97650', '#e8bd98', '#f3d3b8'][i % 4], hair: '#3a2f2c', cut: 'short', top: 'jacket', topColor: coat, bottomColor: ['#4a4036', '#3a3c4a', '#5a4a3a'][i % 3], shoes: '#2f2a2b', tall: 5.6 + (i % 3) * 0.3 }, [x, 0, z], turn, { nod: -0.3, ...(i === 3 && { right: { at: [0.9, 3.4, -1.2] as V } }) })
      fedora(o, hats[i % 4])
      return o.root
    })
    return calm(scene, lens(24, [0, 5.2, 33], [0, 5.6, 0]), [t, ...men], { reach: 200 })
  } },
  'tilda-1b': { size: [940, 670], share: 0.3, make: () => {
    const { scene } = stage(LONE)
    build(scene, (m) => { m.box(0, -1, -8, 80, 40, 1, '#46548f', true); for (const x of [-13, 13]) m.box(x, -1, -6, 3, 40, 3, '#5d6cab', true) })
    const swung = new T.Group()
    swung.position.set(0, 13.6, 0)
    swung.rotation.z = 0.34
    scene.add(swung)
    build(scene, (m) => { m.box(0, 13.4, 0, 14, 1.2, 1.6, '#8a6a7a', true); for (const s of [-1, 1]) m.box(s * 6.4, -4, 0, 1.2, 18, 1.4, '#8a6a7a', true) })
    const bell = build(swung, (m) => { m.can(0, -7.6, 0, 3.7, 1.1, '#b98a3a', 3.2, 30).can(0, -6.6, 0, 3.0, 4.2, '#c99a44', 1.9, 30).orb(0, -2.4, 0, 1.92, '#c99a44', 0.7).box(0, -1.4, 0, 0.7, 1.5, 0.7, '#8a642a', true).orb(-0.9, -7.9, 0, 0.75, '#6a4a24').can(0, -5.6, 0, 2.82, 0.3, '#8a642a', 2.76, 30) })
    // it hadn't been used for a while
    build(swung, (m) => m.orb(-0.2, -1.9, 0.2, 1.7, '#d8d4e4', 0.26).orb(1.4, -3, 0.8, 0.7, '#d8d4e4', 0.3))
    const roll = dice(5)
    build(scene, (m) => m.each(44, () => { const a = roll(); m.orb(-3 + a * 9, 5.2 + a * 2.4 - roll() * 7, 1 + roll() * 3, 0.05 + roll() * 0.13, '#e4e0f0') }))
    return calm(scene, lens(32, [0, 6.6, 29], [0.4, 7.2, 0]), [bell])
  } },
  'tilda-1c': { size: [1600, 520], share: 0.65, make: () => {
    const { scene } = stage({ sky: ['#e8d8b4', '#d8c49c'], sun: '#fff4dc', way: [-0.4, 0.8, 0.9], power: 0.7, over: '#fff8e4', under: '#c8a878', much: 0.86, shade: 34 })
    build(scene, (m) => { m.box(0, -0.5, 0, 120, 0.5, 40, '#c8b088', true).box(0, 0, -8, 90, 30, 1, '#e4d2ac', true); for (const x of [-15, 15]) m.box(x, 0, -7, 10, 13, 0.6, '#c8b088', true).box(x, 0.4, -6.8, 8.8, 12, 0.5, '#d8c49c', true) })
    // all of them in one brown, but for what they wear over their eyes
    const roll = dice(9)
    const tones = ['#8a7050', '#a88c66', '#6e5840', '#947a58']
    const all: T.Object3D[] = []
    for (const [n, z, up, many] of [[0, 0.6, 0, 9], [1, -2.2, 1.35, 10]] as const) {
      build(scene, (m) => up ? m.box(0, 0, z, 34, up, 2.6, '#a88c66', true) : m)
      for (let i = 0; i < many; i++) {
        const it = n === 0 && i === 6
        const o = person(scene, { skin: it ? '#d6d6a2' : '#dcc298', hair: '#5a4632', cut: 'short', beard: ['none', 'mustache', 'none', 'full'][Math.floor(roll() * 4)] as Looks['beard'], top: 'jacket', topColor: tones[Math.floor(roll() * 4)], bottomColor: '#5a4632', shoes: '#3f3024', tall: 5.4 + roll() * 0.8, build: (['slim', 'usual', 'broad'] as const)[i % 3], ...(it && { eyewear: 'shades' as const, beard: 'none' as const, tall: 6.5, build: 'slim' as const, topColor: '#5a4632' }) }, [(i - (many - 1) / 2) * 2.75 + (n ? 0 : 0), up, z], Math.PI + (roll() - 0.5) * 0.3, { feel: it ? 'neutral' : (['happy', 'smug', 'neutral'] as const)[i % 3], ...(it && { left: { at: [-0.3, 3.7, -1.2] as V, turn: [0.6, 0, 0] as V } }) })
        if (it) o.into(0, eats())
        fedora(o, it ? '#4a3a2a' : tones[(i + 1) % 4])
        all.push(o.root)
      }
    }
    // a ribbon in front, and somebody has scissors
    build(scene, (m) => m.bar([-16, 2.7, 3.2], [16, 2.7, 3.2], 0.3, '#a8764a'))
    return calm(scene, lens(14.5, [0, 5.4, 43], [0, 4.5, 0]), all)
  } },
  // 2. You are lonely
  'tilda-2a': { size: [1200, 1500], share: 0.42, make: () => {
    const { scene } = cellar()
    gate(scene, [3.4, 0, -2.4], -0.5, { on: false, r: 5.4 })
    shining(scene, [2, 5, 1], 26, 16)
    const t = tilda(scene, [-1.45, 0, 0.5], Math.PI - 0.25, { feel: 'happy', tilt: 0.42, nod: -0.06, aside: 0.1, arms: [[[0.5, 0, 1.5], [1.5, 0, -0.2]], [[0.15, 0, 0.3], [0.5, 0, -0.2]]] })
    build(scene, (m) => { m.box(-7.6, 0, -4, 3.4, 3, 3, '#a9713f', true).box(-7.6, 3, -4, 3.6, 0.3, 3.2, '#8a5a3c', true) })
    const [a, b] = [person(scene, LABS[2], [-6.6, 0, -5], Math.PI - 0.5, { feel: 'bored', right: { at: [0.5, 3.2, -1.1] } }), person(scene, LABS[0], [-10.6, 0, -5], Math.PI - 0.9, { feel: 'suspicious', left: { at: [-0.4, 3.1, -1.1] } }), person(scene, LABS[1], [-4.1, 0, -6.4], Math.PI - 0.2, { feel: 'tired' })]
    for (const [o, x] of [[a, 0.5], [b, -0.4]] as const) build(o.root, (m) => clipboard(m, x, 2.9, -1.35, 0.95))
    return calm(scene, lens(30, [-3.6, 5.0, 15.5], [-1.2, 4.5, 0]), [t.root], { who: [t.root] })
  } },
  'tilda-2b': { size: [1600, 630], share: 0.53, make: () => {
    const { scene } = stage({ ...CELLAR, sky: ['#7d7892', '#7d7892'], shade: 14 })
    build(scene, (m) => m.box(0, -30, -1.5, 90, 60, 3, '#8f8aa0', true).box(0, -7.4, 0.1, 90, 0.7, 0.5, BRASS, true).box(0, 6.4, 0.1, 90, 0.7, 0.5, BRASS, true))
    // a head as large as a coin, with a slot, and somebody has scratched the paint before her
    const s = soft(scene, (c) => { rod(c, [0, 0, 0], [0, 0, 0.7], 2.3, '#c99a44', 2.1); rod(c, [0, 0, 0], [0, 0, 0.16], 3, '#6e6a84'); rod(c, [-9, 0.4, 0], [-9, 0.4, 0.5], 1.5, '#c99a44', 1.4) })
    build(scene, (m) => m.cut([[-1.95, -0.62], [1.7, 0.98], [1.95, 0.62], [-1.7, -0.98]], 0.66, 0.12, INK).box(-9, 0.25, 0.46, 2.5, 0.36, 0.12, INK, true))
    const tool = soft(scene, (c) => { rod(c, [0, 0, 0.6], [0, 0, 4.6], 0.3, '#dfe6ee'); rod(c, [0, 0, 4.2], [0, 0, 4.7], 0.4, INK, 0.52); rod(c, [0, 0, 4.7], [0, 0, 8.8], 0.52, '#e8604a', 0.6) })
    const h = grab(scene, { pose: 'knife', on: [0, 0, 6.4], along: [0, 0, -1], to: [-0.3, -0.62, -0.72], palm: [-0.94, 0.34, 0], side: 1, from: [7.4, 3.4, 14.6], size: 2.6, colors: HERS, rolled: 0.5 })
    return calm(scene, lens(30, [-13, 5, 15], [0.2, 0.3, 3.2]), [s, tool, h])
  } },
  'tilda-2c': { size: [1600, 910], share: 0.53, make: () => {
    const { scene } = cellar()
    const g = gate(scene, [-3, 0, -5], 0.12, { r: 5.6 })
    shining(scene, [-2.4, 6, 0], 150, 26)
    const t = tilda(scene, [1.6, 0, 0.4], Math.PI - 0.3, { feel: 'happy', look: [-0.5, 0.4, -1], aside: -0.35, nod: 0.08, arms: [[[0.2, 0, 0.35], [0.5, 0, -0.2]], [[0.2, 0, 0.35], [0.5, 0, -0.2]]] })
    const s = suited(scene, [6.6, 0, 2.2], Math.PI + 0.5, { feel: 'smug', aside: 0.2, right: { at: [0.9, 4.3, -1.3], turn: [0.9, 0, 0] } })
    const all = ([[2, -9.6, 1.2, -0.75], [0, -12.8, -0.6, -0.85], [1, -7.2, 3.2, -0.6], [3, 11, -1.6, 0.75]] as const).map(([i, x, z, turn]) => person(scene, LABS[i], [x, 0, z], Math.PI + turn, { feel: 'happy', left: { at: [-0.16, 3.6, -1.25], turn: [0.5, -0.5, 0] }, right: { at: [0.22, 3.75, -1.2], turn: [0.5, 0.5, 0] } }).root)
    return calm(scene, lens(28.5, [0, 6, 25], [0, 5.1, 0]), [t.root, s.root, ...all], { who: [t.root, s.root, ...all, g.root] })
  } },
  // 3. Before lunch
  'tilda-3a': { size: [1700, 700], share: 0.66, make: () => {
    const { scene } = cellar()
    const g = gate(scene, [-12, 0, -2.4], 0.95, { r: 5.6 })
    shining(scene, [-8, 6, 1], 170, 20)
    const all = Array.from({ length: 11 }, (_, i) => soldier(scene, i, [-11.4 + i * 2.75, 0, -2.2 + i * 0.12], Math.PI / 2, { run: 3 + (i % 2) * 0.02 }).root)
    // her desk, from where she sits
    build(scene, (m) => { m.box(8, 0, 13, 24, 3.3, 4, '#a9713f', true).box(8, 3.3, 13, 25, 0.35, 4.6, '#c08c50', true); mug(m, 8.6, 3.65, 12.6, 0.8); m.slab([[2, 3.7, 12], [4, 3.7, 11.8], [4.3, 3.7, 14], [2.3, 3.7, 14.3]], 0.05, CREAM).box(-1.4, 3.65, 12.6, 1.8, 0.8, 1.2, '#5d6cab', true) })
    steam(scene, [8.6, 4.5, 12.6], 0.6)
    return calm(scene, lens(33, [2, 7.6, 24], [1.4, 3.9, 0]), [...all, g.root])
  } },
  'tilda-3b': { size: [900, 850], share: 0.3, make: () => {
    const { scene } = cellar()
    gate(scene, [-7, 0, -5], 0.5, { r: 5.4 })
    shining(scene, [-3, 5, -1], 120, 18)
    const c = build(scene, (m) => { mug(m, 0.4, 3.65, 8.4, 1.6) })
    const h = new T.Mesh(new T.TorusGeometry(0.44, 0.13, 10, 24), c.children[0] ? new T.MeshLambertMaterial({ color: '#d8604a' }) : flat('#d8604a')); h.position.set(1.3, 4.45, 8.4); scene.add(h)
    build(scene, (m) => { m.box(0, 3.3, 8, 40, 0.35, 5.6, '#c08c50', true).slab([[-3.6, 3.7, 7], [-1.5, 3.7, 6.8], [-1.2, 3.7, 9], [-3.3, 3.7, 9.2]], 0.05, CREAM); m.bar([-3, 3.78, 8.6], [-1.6, 3.78, 7.4], 0.1, '#ffd84a') })
    steam(scene, [0.4, 5.3, 8.4], 1.15)
    return calm(scene, lens(28, [0.6, 6.4, 16.4], [0.1, 4.9, 6]), [c, h])
  } },
  'tilda-3c': { size: [1300, 710], share: 0.43, make: () => {
    const { scene } = cellar()
    gate(scene, [-9, 0, -4], 0.6, { r: 5.6 })
    shining(scene, [-6, 6, 0], 150, 20)
    const all = [0, 1, 2, 3, 4].map((i) => soldier(scene, i, [-8.6 + i * 2.9, 0, -2.6 + (i % 2) * 0.3], -Math.PI / 2 + 0.35 - 0.05 * i, { run: 3, feel: 'tired' }).root)
    const s = suited(scene, [6, 0, 2.6], Math.PI - 0.15, { feel: 'happy', talk: true, nod: 0.05, left: { at: [-0.16, 3.6, -1.25], turn: [0.5, -0.5, 0] }, right: { at: [0.22, 3.75, -1.2], turn: [0.5, 0.5, 0] } })
    return calm(scene, lens(29, [0.6, 5.8, 24], [0.6, 5, 0]), [s.root, ...all], { who: [s.root, ...all] })
  } },
  'tilda-3d': { size: [1500, 690], share: 0.53, make: () => {
    const { scene } = cellar()
    const g = gate(scene, [-11.4, 0, -5], 0.7, { r: 5.4 })
    shining(scene, [-8, 5, 0], 130, 18)
    // as on the square in "A Quick Way Home": out, and back
    const mud = new T.Group()
    mud.rotation.y = -Math.PI / 2
    scene.add(mud)
    tracks(mud, { x: 1.9, wide: 3.6, cols: 2, from: -16, to: 9, step: 1.7, out: true, seed: 3 })
    tracks(mud, { x: 6.2, wide: 3.6, cols: 2, from: -16, to: 9, step: 1.7, out: false, seed: 8 })
    const t = tilda(scene, [3.6, 0, -1.4], Math.PI + 0.3, { feel: 'worried', nod: 0.42, look: [-0.2, -0.8, -1], arms: [[[0.35, 0, 0.1], [1.7, 0, -0.9]], [[0.35, 0, 0.1], [1.7, 0, -0.9]]] })
    const a = suited(scene, [10.2, 0, -4.6], -Math.PI / 2, { feel: 'happy', right: { at: [0.3, 3.5, -1.75] } })
    const b = person(scene, { ...SOLDIER, hat: 'none', hair: '#c9c2b4', skin: '#e8bd98', build: 'broad' }, [13.9, 0, -4.6], Math.PI / 2, { feel: 'smug', right: { at: [-0.3, 3.5, -1.75] } })
    return calm(scene, lens(27, [1.4, 9.6, 22], [2.2, 2.7, 0]), [t.root], { who: [t.root, a.root, b.root, g.root] })
  } },
  // 4. A splinter
  'tilda-4a': { size: [1100, 830], share: 0.37, make: () => {
    const { scene } = stage({ ...CELLAR, sky: ['#5c6a80', '#5c6a80'], shade: 16 })
    build(scene, (m) => { m.box(0, -20, -9, 90, 60, 1, '#7c8f98', true).arch(-14, 0, -1.4, 13, 2, '#8f8aa0', 0, 1).arch(-14, 0, 0.6, 11.2, 0.4, BRASS, 0, 1) })
    const glass = new T.Mesh(new T.CircleGeometry(10.9, 60), flat('#1c2c58')); glass.position.set(-14, 0, -0.6); scene.add(glass)
    // where it was until now
    build(scene, (m) => m.cut([[-3.7, -1.7], [-2.9, -0.4], [-3.2, 1.3], [-3.9, 0.6], [-4.3, -0.6]], 0.1, 0.3, '#0c1430'))
    const s = splinter(scene, [0.6, 0.6, 2], [0, 0, -0.35], 1.15)
    shining(scene, [0.4, 0.8, 3.4], 14, 9)
    const h = grab(scene, { pose: 'pinch', on: [0.42, -0.02, 2], along: [-0.2, 1, 0], to: [-0.93, 0.36, -0.05], palm: [-0.3, -0.75, 0.6], side: 1, from: [8.2, -3.4, 3.4], size: 1.75, colors: HERS, rolled: 0.5 })
    return calm(scene, lens(26, [0.2, 1, 17], [-0.3, 0.1, 0]), [s, h])
  } },
  'tilda-4b': { size: [1700, 780], share: 0.58, make: () => {
    const { scene } = cellar()
    build(scene, (m) => { m.box(7.6, 0, -8.5, 6.4, 11, 0.6, '#3c5860', true).box(7.6, 0, -8.2, 5.4, 10.2, 0.5, '#8a5a4a', true).orb(9.6, 5, -7.8, 0.3, BRASS); m.can(3, 0, -3, 1, 2.3, WOOD, 0.9, 16); m.box(12.4, 0, -4, 3, 3.2, 2.4, '#a9713f', true); mug(m, 12.4, 3.2, -4, 0.9, '#5a8fb0') })
    const g = gate(scene, [-9, 0, -4], 0.4, { r: 5.4, on: false })
    const w = person(scene, GUARD, [3, 0, -2.8], Math.PI - 0.15, { feel: 'tired', sit: true, tilt: 0.16, nod: -0.2, left: { at: [0.12, 4.62, -1.12], turn: [1.2, 0, 0] } })
    capped(w)
    const t = tilda(scene, [-3.8, 0, 0.4], Math.PI + 0.35, { feel: 'suspicious', look: [1, 0.1, -0.6], aside: 0.35, right: { at: [0.2, 3.4, -1.05], turn: [0.6, 0, 0] }, left: { at: [-0.25, 3.0, -1.1], turn: [0.4, 0, 0] } })
    return calm(scene, lens(16, [0.4, 5.6, 25], [-0.2, 3.5, 0]), [w.root, t.root, g.root], { who: [w.root, t.root] })
  } },
  'tilda-4c': { size: [1100, 725], share: 0.37, make: () => {
    const { scene } = stage({ ...CELLAR, sky: ['#7c8f98', '#7c8f98'], shade: 16 })
    build(scene, (m) => m.box(0, -20, -10, 90, 60, 1, '#7c8f98', true).box(0, -8, -9.4, 90, 6.4, 0.4, '#4f6f78', true).box(0, -7, 0, 60, 1, 9, '#c08c50', true))
    const f = thermos(scene, [-1.2, -5.2, 0], 2.35)
    const s = splinter(scene, [-1, 1.7, 0.3], [0, 0, 0.12], 0.95)
    shining(scene, [-1, 1.4, 2], 12, 8)
    const h = grab(scene, { pose: 'pinch', on: [-0.95, 2.35, 0.3], along: [0, 1, 0], to: [0.66, -0.72, 0.2], palm: [0.5, 0.25, -0.8], side: 1, from: [-7.4, 6.6, -1.4], size: 1.7, colors: HERS, rolled: 0.5 })
    const l = grab(scene, { pose: 'hold', on: [-0.3, -2.7, 0.1], along: [0, 1, 0], palm: [-1, 0, -0.1], side: -1, from: [9.4, -4.6, -5], size: 3.2, colors: HERS, rolled: 0.55, more: -0.3 })
    return calm(scene, lens(30, [0, 1.6, 19], [-0.4, -0.6, 0]), [f, s, h, l])
  } },
  'tilda-4d': { size: [1700, 680], share: 0.58, make: () => {
    const { scene } = cellar()
    const g = gate(scene, [-11.5, 0, -5], 0.5, { r: 5.4, on: false })
    const s = suited(scene, [-2.8, 0, -2.4], Math.PI + 0.55, { feel: 'surprised', arms: [[[0.5, 0, 0.7], [1.2, 0.6, 0]], [[0.5, 0, 0.7], [1.2, 0.6, 0]]] })
    const w = person(scene, LABS[1], [-5.8, 0, -1.6], Math.PI + 0.7, { feel: 'surprised' })
    const t = tilda(scene, [4.2, 0, 1], -Math.PI / 2 - 0.62, { feel: 'smug', run: 1.6, nod: 0.05, right: { at: [0.12, 3.15, -1.15], turn: [0.2, 0, 0] }, left: { at: [-0.35, 3.05, -1.3], turn: [0.2, 0, 0] } })
    const f = thermos(new T.Group(), [0, -0.5, -0.3], 0.66, false)
    t.into(1, f)
    build(scene, (m) => { m.box(15.4, 0, -8.4, 6.4, 11, 0.6, '#3c5860', true).box(15.4, 0, -8.1, 5.4, 10.2, 0.5, '#8a5a4a', true).shine(15.4, 11.6, -8.2, 3, 0.9, 0.3, '#8dfc5a') })
    return calm(scene, lens(16.5, [-0.4, 5.4, 26], [-0.4, 3.4, 0]), [s.root, w.root, t.root, g.root], { who: [s.root, w.root, t.root] })
  } },
  // 5. Eleven years
  'tilda-5a': evening(0, '#8fd0e8', false, { feel: 'happy', nod: 0.12, look: [0.3, -0.7, -1], right: { at: [0.75, 2.75, -1.75] }, left: { at: [-1, 2.75, -1.7] } }, (_, m) => { grip(m, 0); m.slab([[0.9, 3.42, 1], [1.9, 3.42, 1.1], [1.9, 3.42, 2.3], [0.8, 3.42, 2.2]], 0.04, WHITE) }),
  'tilda-5b': evening(1, '#5f6f9a', true, { feel: 'curious', nod: 0.2, aside: 0.25, look: [-0.4, -0.7, -1], arms: [[[0.9, 0, 0.3], [0.9, -0.5, 0]], [[0.9, 0, 0.3], [0.9, -0.5, 0]]] }, (scene, m) => { grip(m, 1.1); jar(m, -0.7, 1.9); shining(scene, [-0.7, 4, 2.6], 9, 7) }),
  'tilda-5c': evening(2, '#e8a05a', false, { feel: 'annoyed', nod: 0.05, look: [0.2, -0.3, -1], right: { at: [0.95, 3.5, -1.2], turn: [0.6, 0, 0] }, left: { at: [-0.95, 3.3, -1.2], turn: [0.6, 0, 0] } }, (_, m) => { grip(m, -0.1); jar(m, 1.6, 1.7); tape(m, -1.55, 3.4, 1.8); tape(m, -1.5, 3.74, 1.8); m.slab([[-1.15, 4.2, -0.02], [-1.15, 3.95, -0.02], [1.15, 4.2, -0.02], [1.15, 4.45, -0.02]], 0.05, '#c3ccd4') }),
  'tilda-5d': evening(3, '#262e66', true, { feel: 'surprised', nod: -0.1, arms: [[[0.5, 0, 1.1], [1.9, 0, 0]], [[0.5, 0, 1.1], [1.9, 0, 0]]] }, (scene, m) => { grip(m, -0.3); jar(m, -1.4, 1.7); m.bar([0.6, 3.75, 1.9], [1.2, 3.85, 1.9], 0.34, TIN); for (const [x, y, r] of [[1.4, 4.1, 0.24], [1.6, 4.6, 0.34], [1.35, 5.2, 0.42], [1.8, 5.8, 0.5], [1.4, 6.7, 0.66], [1.9, 7.7, 0.8]]) m.orb(x, y, 1, r, '#8a84a0', 0.9); shining(scene, [0.4, 4.4, 2.6], 9, 8) }),
  'tilda-5e': evening(4, '#dfe8f4', true, { feel: 'tired', nod: 0.72, tilt: 0.35, lean: 0.2, arms: [[[1.3, 0, 0.5], [0.7, -0.9, 0]], [[1.3, 0, 0.5], [0.7, -0.9, 0]]] }, (_, m) => { grip(m, 1); jar(m, -1.5, 1.9); for (const [x, z, c] of [[-0.6, 2, '#5a8fb0'], [-0.1, 2.3, '#d8604a'], [1.7, 1.2, '#e8b23a']] as const) mug(m, x, 3.4, z, 0.5, c) }),
  'tilda-5f': evening(5, '#ffd9a0', false, { feel: 'happy', nod: 0.12, look: [0, -0.7, -1], left: { at: [-0.95, 2.8, -1.6] }, right: { at: [0.95, 2.8, -1.6] } }, (_, m) => { tape(m, 1.6, 3.4, 1.1) }, (scene) => [gun(scene, [0.85, 4.1, 1.5], [0, Math.PI / 2, 0], 2.1)]),
  'tilda-5g': { size: [1500, 830], share: 0.52, make: () => {
    const { scene } = kitchen({ late: true, win: -1 })
    const f = fridge(scene, [7, 0, -3], -0.8)
    const t = tilda(scene, [-3.6, 0, 1.4], -1.55, { year: 5, feel: 'worried', lean: -0.06, right: { at: [0.3, 3.7, -1.5] }, left: { at: [-0.12, 3.75, -2.5] } })
    t.into(1, gun(new T.Group(), [0, 0, 0], [0, 0, 0], 1.7, { charge: 1 }))
    cord(scene, [[-1.9, 3.2, 0.9], [-2.6, 1, 1.4], [-4.4, 0.1, 2.6], [-7.6, 0.1, 1.6], [-10, 0.1, -2], [-10.6, 1, -3.7]])
    return calm(scene, lens(27, [0.4, 6, 23], [0.6, 4.6, 0]), [t.root, f], { who: [t.root, f] })
  } },
  'tilda-5h': { size: [1300, 880], share: 0.43, make: () => {
    const { scene } = kitchen({ late: true })
    const f = fridge(scene, [0, 0, -4], -0.24, true)
    build(f, (m) => m.shine(0, 1, -1, 4, 6, 0.2, '#dfeaff').shine(0.5, 3.2, -0.8, 0.7, 1, 0.1, '#8fb8ff').shine(-0.4, 3.2, -0.8, 0.3, 0.7, 0.1, '#e8c07a'))
    shining(scene, [-0.8, 4, 0.8], 70, 16)
    build(f, (m) => { for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + (i % 3) * 0.1; const [r1, r2, w] = [1.75, 2.3 + (i % 3) * 0.6, 0.05]; const at = (r: number, b: number): [number, number] => [Math.cos(a + b) * r, 3.8 + Math.sin(a + b) * r]; m.sheen([at(r1, -w), at(r2, 0), at(r1, w)], 2.12, i % 2 ? '#2f8dff' : WHITE) } })
    return calm(scene, lens(27, [-0.6, 5.2, 15], [-0.3, 4.4, 0]), [f])
  } },
  // 6. How the rest of them travel
  'tilda-6': { size: [2400, 1350], share: 1, make: () => {
    const p = place('layover', { shade: 170 })
    const { scene } = p
    const all: T.Object3D[] = []
    // in rows, and at each one somebody who asks where to
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
      const [x, z] = [s * (30 + (i % 2) * 3), -34 - i * 21]
      const turn = -s * 0.82
      gate(scene, [x, 0, z], turn, { r: 12.5 })
      const [nx, nz] = [Math.sin(turn), Math.cos(turn)]
      if (i < 5) { const g = stranger(500 + i * 7 + (s > 0 ? 31 : 0), { size: 1.25 }); settled(scene, g, [x + nx * 5 + nz * 8, 0, z + nz * 5 - nx * 8], turn + Math.PI); all.push(g.root) }
      for (let j = 0; j < (i < 4 ? 9 : 5); j++) {
        const o = stranger(1000 + i * 40 + j * 3 + (s > 0 ? 700 : 0), { size: 1.05 + (j % 3) * 0.14 })
        settled(scene, o, [x + nx * (7 + j * 4.4) + Math.sin(j * 1.7) * 0.9, 0, z + nz * (7 + j * 4.4)], turn + (j % 4 === 2 ? 2.2 : 0))
        all.push(o.root)
      }
    }
    // and one that is out. There stands somebody as well
    const [x, y, z] = [13, 14, 8]
    gate(scene, [x, y, z], -0.2, { r: 7, on: false, hole: [-2.4, 0.6, 1] })
    build(scene, (m) => m.shine(x - 2.2, y + 7, z - 1.5, 3, 3, 0.2, '#ffc878'))
    const g = sentry(scene, [x + 3.2, y, z + 3.4], Math.PI + 0.1)
    const l = new T.PointLight('#ffd9a0', 24, 10, 1.5); l.position.set(x - 2.6, y + 8.4, z + 1.2); scene.add(l)
    const camera = lens(62, [-5, 30, 40], [1, 21, -90])
    let first = true
    return calm(scene, camera, [g.root, ...all], { reach: 230, who: [g.root], tick: () => { if (first) { for (let i = 0; i < 40; i++) p.tick(camera, 0.05, [0, -70]); /* who greets people there one day is the one who stands at the gate now */ const at = new T.Vector3(); scene.traverse((o) => { if (o instanceof T.Group && o.getWorldPosition(at).distanceTo(v([-5, 14, 5])) < 1.5) o.visible = false }) } first = false } })
  } },
  // 7. Anybody home?
  'tilda-7a': { size: [1400, 770], share: 0.46, make: () => {
    const { scene } = stage({ sky: ['#8f9cc8', '#a8b4d8', '#e8d6bc'], sun: '#fff4dc', way: [0.3, 0.9, 0.7], power: 0.8, over: '#e4ecff', under: '#c0a890', much: 0.74, shade: 30 })
    build(scene, (m) => { m.each(14, (i) => m.each(6, (j) => m.box(-39 + i * 6, -0.3, -10 + j * 6, 5.9, 0.3, 5.9, (i + j) % 2 ? '#d8c8b0' : '#c8b49c', true))); m.box(0, 0, -14, 90, 30, 1, '#7f8cbc', true); for (const x of [-16, 16]) m.can(x, 0, -11, 1.6, 30, '#e8dcc8', 1.5, 20) })
    gate(scene, [-1, 0, -3], 0, { r: 6.2, on: false, hole: [2.4, -1.1, 1] })
    const t = through(scene, [1.4, 6, -3], 'surprised')
    const g = sentry(scene, [-4.4, 0, 1.2], Math.PI - 0.1)
    return calm(scene, lens(27, [0, 6.6, 21], [-1, 5.7, 0]), [g.root, t.root], { who: [g.root, t.root] })
  } },
  'tilda-7b': { size: [1500, 770], share: 0.5, make: () => {
    const { scene } = stage({ sky: ['#8f9cc8', '#a8b4d8', '#e8d6bc'], sun: '#fff4dc', way: [0.3, 0.9, 0.7], power: 0.8, over: '#e4ecff', under: '#c0a890', much: 0.74, shade: 30 })
    gate(scene, [0, 0, -3], 0, { r: 8, on: false, hole: [1.2, -2.6, 1] })
    const t = through(scene, [1.2, 6.3, -3], 'surprised')
    const g = sentry(scene, [-3.1, 0, -0.4], -1.5, [1.2, 6.6, -1.5], 'surprised')
    return calm(scene, lens(22, [1.2, 6.9, 14], [-0.6, 6.3, -2]), [g.root, t.root], { who: [g.root, t.root] })
  } },
  'tilda-7c': { size: [1800, 720], share: 0.65, make: () => {
    const { scene } = kitchen({ late: true, right: false, win: -7 })
    const f = fridge(scene, [3.8, 0, -3], -0.6, true)
    build(f, (m) => m.shine(0, 1, -1.5, 4, 6, 0.1, '#cfdcf4').shine(1, 3.2, -1.4, 0.8, 1.4, 0.1, '#8fb0f0'))
    const g = sentry(f, [-0.42, -0.75, 0.9], Math.PI, undefined, 'curious')
    g.root.scale.multiplyScalar(0.6)
    const l = new T.PointLight('#dfe8ff', 10, 6, 1.4); l.position.set(-0.4, 4.3, 2.3); f.add(l)
    const t = tilda(scene, [-3.7, 0, 1.2], -1.6, { year: 5, feel: 'surprised', look: [0.1, 0, -1], right: { at: [0.3, 3.2, -1.4], turn: [-0.3, 0, 0] }, left: { at: [-0.12, 3.2, -2.3], turn: [-0.3, 0, 0] } })
    t.into(1, gun(new T.Group(), [0, 0, 0], [0, 0, 0], 1.7))
    shining(scene, [1.6, 4, 0.4], 40, 12)
    return calm(scene, lens(14.5, [-0.6, 5.4, 24], [0.1, 4.3, 0]), [t.root, f, g.root], { who: [t.root, f, g.root] })
  } },
  'tilda-7d': { size: [950, 810], share: 0.3, make: () => {
    const { scene } = stage({ ...LATE, sky: ['#8a6a78', '#8a6a78'], shade: 14 })
    // the wall, the plate on it with its two slots, and the plug, straight in front of them
    build(scene, (m) => { m.box(-9.4, -20, 0, 10, 50, 60, '#5fae9a', true); m.box(-4.25, -2.3, 0, 0.36, 4.6, 3.8, CREAM, true).box(-4.02, -0.62, 0.55, 0.06, 1.24, 0.34, INK, true).box(-4.02, -0.62, -0.55, 0.06, 1.24, 0.34, INK, true) })
    const plug = soft(scene, (c) => { for (const z of [0.55, -0.55]) c.add([new T.BoxGeometry(1.3, 0.8, 0.2).translate(-1.9, 0, z)], paint('#e4e8ee')); rod(c, [-1.3, 0, 0], [0.5, 0, 0], 0.95, INK, 0.6); c.add(worm([[0.4, 0, 0], [1.7, -0.3, 0], [2.6, -2.2, 0.3], [2.4, -5, 0.3], [1.0, -9, 0.6]], [0.27, 0.22], { sides: 10, steps: 30 }), paint(INK)) })
    const h = grab(scene, { pose: 'key', on: [-0.35, 0, 0.72], along: [-1, 0, 0], to: [-1, 0.05, 0], palm: [0, -0.86, 0.5], side: 1, from: [8, 3.4, -1.6], size: 2.1, colors: HERS, rolled: 0.5 })
    return calm(scene, lens(30, [8.2, 3.4, 14.4], [-0.9, -0.1, 0]), [plug, h])
  } },
  // 8. She pulls the plug
  'tilda-8': { size: [1600, 900], share: 1, make: () => {
    const { scene } = stage({ ...LONE, sky: ['#05040a', '#05040a'], power: 0 })
    return calm(scene, lens(30, [0, 0, 10], [0, 0, 0]), [], { who: [] })
  } },
  // 9. She told nobody
  'tilda-9a': { size: [1150, 840], share: 0.38, make: () => {
    const { scene } = stage({ ...LATE, shade: 20 })
    build(scene, (m) => { m.box(0, -0.3, 0, 60, 0.3, 40, '#a8643f', true).box(0, 0, -5, 60, 20, 1, '#8a7a9a', true).box(0, 0, -4.4, 60, 0.8, 0.3, '#5a4a6a', true); m.box(0, 3, -4.45, 8, 7.4, 0.3, CREAM, true).shine(0, 3.4, -4.24, 7.2, 6.6, 0.1, '#1c2458').glow(0.1, 8.6, -4.1, 0.42, '#fff2c0').box(0, 6.6, -4.1, 7.2, 0.22, 0.12, CREAM, true); m.bar([-6.4, 10.9, -3.4], [6.4, 10.9, -3.4], 0.28, BRASS).orb(-6.5, 10.9, -3.4, 0.32, BRASS).orb(6.5, 10.9, -3.4, 0.32, BRASS) })
    const cloth = build(scene, (m) => { for (const s of [-1, 1]) for (let i = 0; i < 7; i++) m.can(s * (0.95 + i * 0.78), 1.2, -3.4 + (i % 2) * 0.12, 0.46, 9.5, i % 2 ? '#c8503f' : '#d8604a', 0.36, 12) })
    const t = tilda(scene, [0, 0, -1.2], 0, { year: 5, feel: 'suspicious', aside: 0.75, nod: 0, left: { at: [-0.72, 4.35, -1.75], turn: [0.9, 0, 0] }, right: { at: [0.72, 4.35, -1.75], turn: [0.9, 0, 0] } })
    return calm(scene, lens(22, [1.4, 6.2, 17], [0, 5.0, -2]), [t.root, cloth])
  } },
  'tilda-9b': { size: [1700, 795], share: 0.58, make: () => {
    const { scene } = kitchen({ late: true, sky: '#c8604a', win: -7 })
    const f = fridge(scene, [5.6, 0, -3.6], -0.3)
    build(f, (m) => m.sheen(Array.from({ length: 26 }, (_, i): [number, number] => { const a = (i / 26) * Math.PI * 2; const r = 1.2 + (i % 2) * 0.16; return [Math.cos(a) * r, 3.8 + Math.sin(a) * r] }), 2.03, '#4a4060').sheen(Array.from({ length: 24 }, (_, i): [number, number] => [Math.cos((i / 24) * 6.283), 3.8 + Math.sin((i / 24) * 6.283)]), 2.06, '#d8c8b4'))
    build(scene, (m) => { m.box(0, 2, 1.2, 2.2, 0.35, 2, '#a8643f', true); for (const x of [-0.9, 0.9]) for (const z of [0.4, 2]) m.box(x, 0, z, 0.26, 2, 0.26, '#8a5a3c', true) })
    const t = tilda(scene, [0, 0, 1.2], Math.PI + 0.1, { year: 5, feel: 'worried', sit: true, nod: 0.42, look: [0, -0.8, -1], right: { at: [0.42, 3.3, -1.35], turn: [0, 0.9, 0] }, left: { at: [-0.62, 3.2, -1.5], turn: [0, 0, 0] } })
    t.into(1, gun(new T.Group(), [0, 0, 0], [0, 0, 0], 1.6))
    return calm(scene, lens(15.5, [0.4, 6.2, 22], [1.7, 3.5, 0]), [t.root, f], { who: [t.root] })
  } },
  'tilda-9c': { size: [850, 900], share: 0.24, make: () => {
    const { scene } = stage(DREAM)
    build(scene, (m) => { m.box(0, -0.3, 0, 60, 0.3, 40, '#5a4a88', true); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) m.box(-6.5 + i * 2.1, 1 + j * 2.2, -3.6, 1.9, 2, 0.8, '#8a7ac0', true).orb(-6.1 + i * 2.1, 2 + j * 2.2, -3.1, 0.16, '#ffd84a') })
    pierced(scene, [[-20, 0], [20, 0], [20, 16], [-20, 16]], [1.6, 4], 3, 0.3, '#6a5a9a').position.set(0, 0, -4)
    build(scene, (m) => m.shine(1.6, 0, -7, 9, 9, 0.1, '#1c2458'))
    rim(scene, [1.6, 4, -3.64], 3, 4)
    const t = person(scene, { skin: '#e8bd98', hair: '#2f2a2b', cut: 'short', hat: 'beanie', hatColor: '#2b2438', top: 'stripes', topColor: '#4a4a58', bottomColor: '#2f2a3a', shoes: '#1d1830', tall: 5.6 } as Dress, [0.9, 0, -0.9], Math.PI + 0.25, { feel: 'smug', run: 2.2, look: [0.6, 0, -1], right: { at: [0.75, 4.5, -0.7], turn: [1, 0, 0] } })
    build(t.root, (m) => m.orb(1.35, 4.1, 0.9, 1.25, '#e8c07a', 1.05).can(0.95, 4.9, 0.1, 0.24, 0.5, '#c9a060', 0.4, 12))
    return calm(scene, lens(27, [0, 5, 18], [0.5, 4, 0]), [t.root])
  } },
  'tilda-9d': { size: [850, 900], share: 0.24, make: () => {
    const { scene } = stage(DREAM)
    build(scene, (m) => { m.box(0, -0.3, 0, 60, 0.3, 40, '#5a4a88', true).box(0, 0, -6, 60, 20, 1, '#5f4f94', true); m.box(-2.4, 5.4, -5.3, 6.4, 4.4, 0.2, '#d8c8f0', true).cut([[-4.6, 6.4], [-3.2, 6], [-2.4, 6.8], [-1.4, 6.2], [-0.4, 7.6], [-1.6, 9], [-3.4, 8.6], [-4.8, 7.8]], -5.1, 0.1, '#8fb88a'); for (const [x, y] of [[-3.6, 7], [-1.6, 8], [-2.4, 7.6]]) m.shine(x, y, -5, 0.4, 0.4, 0.08, BLUE) })
    const t = person(scene, { skin: '#e8bd98', hair: '#d8d4cc', cut: 'short', beard: 'mustache', top: 'jacket', topColor: '#6a6c56', bottomColor: '#5a5c48', shoes: '#33302c', footwear: 'boots', build: 'broad', belly: 0.7, tall: 6.1, head: 'block' }, [1.2, 0, 0], Math.PI - 0.25, { feel: 'smug', look: [0.4, 0, -1], arms: [null, [[0.35, 0, 0.75], [0.6, 0, 1.75]]] })
    capped(t, '#5f6250')
    build(t.root, (m) => { for (let i = 0; i < 6; i++) m.can(-0.62 + (i % 3) * 0.24, 3.9 - Math.floor(i / 3) * 0.3, -0.72, 0.1, 0.16, [BRASS, TIN, RED][i % 3], 0.1, 10) })
    return calm(scene, lens(27, [0, 5.4, 18], [-0.4, 4.6, 0]), [t.root])
  } },
  'tilda-9e': { size: [850, 900], share: 0.24, make: () => {
    const { scene } = stage(DREAM)
    build(scene, (m) => m.box(0, -0.3, 0, 90, 0.3, 90, '#5a4a88', true))
    gate(scene, [0, 0, -16], 0, { r: 9 })
    shining(scene, [0, 6, -10], 200, 26)
    const all: T.Object3D[] = []
    for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) all.push(soldier(scene, i + j, [-5.1 + i * 3.4, 0, 3.6 - j * 3], 0, { run: 3 }).root)
    return calm(scene, lens(34, [0, 1.5, 15.5], [0, 3.1, 0]), all)
  } },
  'tilda-9f': { size: [850, 900], share: 0.24, make: () => {
    const { scene } = stage({ ...LATE, sky: ['#5a8f86', '#5a8f86'], shade: 16 })
    build(scene, (m) => {
      m.box(0, -20, -4, 60, 20, 1, '#4a7a72', true).box(0, 3.6, -5, 60, 1, 4, '#e8d4b0', true).box(0, -2, -5, 60, 6, 1, '#5a8f86', true)
      // a drawer, pulled out, with what one has in there
      m.box(0, -3, 0, 11, 0.4, 9, '#c9945a', true); for (const x of [-5.4, 5.4]) m.box(x, -3, 0, 0.4, 2.2, 9, '#a8643f', true); m.box(0, -3.2, 4.6, 12, 3, 0.5, '#6ba398', true).box(0, -1.6, 5, 2.4, 0.5, 0.4, BRASS, true)
      m.bar([-3.8, -2.3, -2], [-3.4, -2.3, 3], 0.5, WOOD).can(3.8, -2.6, 2, 0.7, 0.7, '#e8b23a').can(3.6, -2.6, -1, 0.55, 1.2, '#d8604a')
    })
    const f = soft(scene, (c) => { rod(c, [-3.4, 1, 0.6], [3.4, 1.7, 0.6], 0.82, '#dfe6ee'); rod(c, [-3.8, 0.96, 0.6], [3.8, 1.74, 0.6], 0.42, '#b98a5a'); rod(c, [-3.86, 0.95, 0.6], [3.86, 1.75, 0.6], 0.26, '#6d4634') })
    build(scene, (m) => m.slab([[0.9, 0.95, 1.3], [3.3, 1.2, 1.3], [3.2, -0.5, 1.9], [1.1, -0.8, 1.7]], 0.04, '#eef2f6'))
    const h = grab(scene, { pose: 'hold', on: [-0.9, 1.26, 0.6], along: [1, 0.1, 0], palm: [0, -1, -0.15], side: 1, from: [2.4, 3.6, 10.5], size: 2.1, colors: HERS, rolled: 0.55 })
    return calm(scene, lens(30, [0, 9, 16], [0, 0.4, 0]), [f, h])
  } },
  // 10. She counted the seconds
  'tilda-10a': { size: [1100, 800], share: 0.35, make: () => {
    const { scene } = stage({ ...HOMEY, sky: ['#9ac0b4', '#9ac0b4'], shade: 18 })
    build(scene, (m) => { m.box(0, -20, -12, 90, 60, 1, '#8ab4a8', true); for (let i = 0; i < 9; i++) m.can(-12 + i * 3, 1.6, -10.4, 1, 2.4 + (i % 3) * 0.6, ['#d8604a', '#e8b23a', '#5a8fb0'][i % 3]); m.box(0, 1.2, -10.4, 60, 0.4, 3, WOOD, true).box(0, -5, 0, 60, 2, 9, '#c08c50', true); tape(m, -7.4, -3, -1.6); m.can(-5.4, -3, -2.6, 1, 1.4, '#c3ccd4', 1, 24).can(-5.4, -1.6, -2.6, 1, 1.4, '#c3ccd4', 1, 24) })
    const b = build(scene, (m) => { bill(m, 0.2, 0, 0, 0.12); bill(m, 0.1, 0.12, 0.05, -0.05); bill(m, 0, 0.24, 0.1, -0.2) })
    const h = grab(scene, { pose: 'card', on: [-1.2, 0.16, 0.2], along: [1, 0, 0], to: [1, -0.05, -0.1], palm: [0, 0.9, 0.42], side: 1, from: [-8.2, -1.4, 3], size: 1.8, colors: HERS, rolled: 0.5 })
    const k = hand(scene, { pose: 'open', at: [4.6, -1.35, 0.2], to: [-1, 0.12, 0], palm: [0.05, 0.94, 0.34], side: -1, from: [9.6, -1.9, 1], size: 1.8, colors: ['#8a5a3c', WHITE, WHITE], rolled: 0.5 })
    return calm(scene, lens(30, [0, 5, 17], [0, -0.1, 0]), [b, h, k])
  } },
  'tilda-10b': { size: [1700, 710], share: 0.6, make: () => {
    const { scene } = stage({ ...LONE, sky: ['#3a3668', '#3a3668'], shade: 20 })
    build(scene, (m) => { m.box(0, 0, -4, 60, 20, 1, '#4a4478', true).box(2.4, 2.6, -3.45, 7.4, 7.6, 0.3, '#8a80b8', true).shine(2.4, 3, -3.26, 6.6, 6.8, 0.1, '#5f74c8'); m.shine(2.6, 3.1, -3.16, 0.24, 6.6, 0.05, '#ffe8a8'); m.box(-7, 5, -3.4, 3.4, 4, 0.2, '#6a5f9a', true) })
    const cloth = build(scene, (m) => { for (const s of [-1, 1]) for (let i = 0; i < 6; i++) m.can(2.6 + s * (0.66 + i * 0.74), 1, -2.7 + (i % 2) * 0.12, 0.44, 9.2, i % 2 ? '#a8483f' : '#b8564a', 0.36, 12) })
    const beam = new T.PointLight('#ffe8a8', 26, 9, 1.4); beam.position.set(2.2, 5.6, -1.4); scene.add(beam)
    const t = tilda(scene, [-0.2, 0, -0.9], -1.95, { year: 5, hat: true, feel: 'suspicious', look: [0.6, 0, -1], right: { at: [0.62, 4.25, -1.75], turn: [0.9, 0, 0] } })
    return calm(scene, lens(14.5, [0.4, 5.6, 20], [0.9, 4.95, 0]), [t.root, cloth], { who: [t.root] })
  } },
  'tilda-10c': { size: [1800, 720], share: 0.65, make: () => {
    const { scene } = stage({ ...LONE, sky: ['#141a48', '#1c2458', '#2a3470', '#3f4a8c'], stars: 120, shade: 40 })
    build(scene, (m) => {
      m.box(0, -0.3, 0, 300, 0.3, 200, '#3a4478', true).box(0, 0, 0, 300, 0.05, 15, '#2c3260', true).box(0, 0, -11, 300, 0.4, 5, '#5f6aa0', true); for (let i = 0; i < 9; i++) m.box(-44 + i * 11, 0.06, 4.4, 5, 0.03, 0.4, '#8f98d0', true)
      // houses like there are everywhere
      for (let i = 0; i < 8; i++) { const x = -56 + i * 16; m.box(x, 0, -30, 11, 7, 8, ['#4a5590', '#56609c', '#424c84'][i % 3], true).cut([[x - 6.4, 7], [x + 6.4, 7], [x, 12]], -30, 9, '#2f376c'); if (i % 3 !== 1) m.shine(x - 2.4, 3, -25.9, 2, 2.2, 0.1, '#ffd98a'); m.box(x + 2.4, 0, -25.9, 2, 4.4, 0.2, '#2f376c', true) }
      m.lamp(-13, -9.6, 12, '#ffe08a')
    })
    const ring = halo(scene, [-13, 13.6, -9.6], 5, '#ffd98a', 0.2)
    const c = new T.Group(); scene.add(c)
    const side = new T.Shape([[-8.4, 1.4], [8.2, 1.4], [8.4, 3.6], [7.4, 4.2], [4.6, 4.4], [3, 7.2], [-3.4, 7.2], [-5, 4.4], [-8, 4]].map(([x, y]) => new T.Vector2(x, y)))
    side.holes.push(new T.Path([[-3.7, 4.4], [-2.7, 6.6], [2.4, 6.6], [3.5, 4.4]].map(([x, y]) => new T.Vector2(x, y))))
    const plate = new T.Mesh(new T.ExtrudeGeometry(side, { depth: 0.2, bevelEnabled: false }), still(new T.MeshLambertMaterial({ color: '#7a6a9a' }))); plate.position.z = 2.6; c.add(plate)
    build(c, (m) => { m.cut([[-8.4, 1.4], [8.2, 1.4], [8.4, 3.6], [7.4, 4.2], [4.6, 4.4], [-5, 4.4], [-8, 4]], 0, 5, '#6a5a8a').box(-0.2, 6.9, 0, 6.6, 0.3, 5.2, '#7a6a9a', true).box(0, 4.4, -2.4, 8, 2.4, 0.1, '#3f4a8c', true).box(0.2, 3, 2.86, 0.08, 1.4, 0.06, INK, true).box(1.6, 3.9, 2.9, 0.8, 0.16, 0.14, TIN, true).box(-8.3, 1.4, 0, 0.5, 0.8, 5.6, TIN, true).box(8.4, 1.4, 0, 0.5, 0.8, 5.6, TIN, true).bar([-2.9, 4, 0.8], [-2.1, 5.2, 0.8], 0.16, INK) })
    soft(c, (l) => { for (const x of [-5.2, 5.2]) { rod(l, [x, 1.4, 2.2], [x, 1.4, 3], 1.4, '#1d1830'); rod(l, [x, 1.4, 2.9], [x, 1.4, 3.1], 0.7, '#a8a4c0') } rod(l, [-8.2, 3.1, 2], [-8.6, 3.1, 2], 0.5, '#fff2c0') })
    const w = person(c, WATCHER, [0.4, 0.2, 1.1], Math.PI / 2 + 0.62, { sit: true, feel: 'neutral', look: [0.3, 0, -1], left: { at: [-0.3, 4.05, -1.35], turn: [0.6, 0, 0] } })
    fedora(w, '#4a3a2a')
    w.into(0, eats())
    const l = new T.PointLight('#ffe0a0', 16, 9, 1.4); l.position.set(-1.6, 6.2, 3.8); c.add(l)
    const camera = lens(17.5, [-3.4, 5.4, 27], [-1.4, 4.7, 0])
    return calm(scene, camera, [c, w.root], { tick: () => ring(camera) })
  } },
  'tilda-10d': { size: [950, 810], share: 0.3, make: () => {
    const { scene } = stage({ ...LONE, sky: ['#4a4070', '#4a4070'], shade: 14, power: 0.8 })
    build(scene, (m) => {
      m.box(0, -20, -3, 60, 50, 1, '#5a4a6a', true)
      m.box(0.4, -5, -0.5, 9.4, 10.4, 0.5, '#2b2438', true).box(0.4, -4.8, -0.3, 9, 10, 0.5, CREAM, true); for (let i = 0; i < 9; i++) m.box(-3.4 + i * 0.95, 5, 0, 0.24, 0.8, 0.5, TIN, true)
      for (let i = 0; i < 5; i++) m.box(0.4, 3.4 - i * 1.5, 0.22, 8.4, 0.05, 0.02, '#a8c0d8', true)
      m.word('NICE', -1.6, 4.05, 0.3, 0.95, '#5a5f8a', { hand: true }).word('NICE', -1.6, 2.55, 0.3, 0.95, '#5a5f8a', { hand: true }).word('STILL NICE', -0.5, 0.95, 0.3, 1.15, INK, { hand: true })
    })
    const tip: V = [2.9, 0.4, 0.35]
    const p = soft(scene, (c) => { rod(c, [tip[0], tip[1], tip[2]], [tip[0] + 0.24, tip[1] - 0.26, tip[2] + 0.3], 0.02, INK, 0.12); rod(c, [tip[0] + 0.24, tip[1] - 0.26, tip[2] + 0.3], [tip[0] + 1.9, tip[1] - 2.1, tip[2] + 2.3], 0.14, '#ffd84a') })
    const h = grab(scene, { pose: 'pinch', on: [tip[0] + 0.62, tip[1] - 0.68, tip[2] + 0.76], along: [-1.9, 2.1, -2.3], to: [-0.5, 1, -0.5], palm: [-0.4, -0.1, -1], side: 1, from: [6.6, -7.6, 5], size: 1.75, colors: ['#dfe0a8', '#6a5a4a', '#8a7a68'], rolled: 0.5 })
    const s = build(scene, (m) => { const slice = (z: number, k: number, c: string, deep = 0.3) => m.cut([[-6.4 - k, -4.6 - k * 0.4], [-2.4 + k, -5.2 - k], [-2.9, -3.7], [-3.5, -3.5], [-3.6, -2.9 + k], [-4.2, -2.7 + k * 1.2]], z, deep, c); slice(0.5, 0, '#c98a4a'); slice(0.72, 0.16, '#7fb85a', 0.16); slice(0.9, 0.05, '#e8604a', 0.2); slice(1.14, 0, '#c98a4a'); m.cut([[-6, -4.45], [-2.75, -4.95], [-3.2, -3.9], [-3.75, -3.7], [-4.2, -3.05]], 1.3, 0.04, '#f8e4b8') })
    return calm(scene, lens(34, [0, 0, 17], [0, 0.1, 0]), [h, p, s])
  } },
  // 11. It hums the wrong note
  'tilda-11a': { size: [1100, 720], share: 0.37, make: () => {
    const { scene } = stage({ ...HOMEY, sky: ['#e8b878', '#e8b878'], shade: 14 })
    build(scene, (m) => m.box(0, -20, -9, 90, 60, 1, '#e0a868', true).box(0, 5.4, -8.4, 90, 0.4, 0.3, '#c9945a', true))
    const g = gun(scene, [2.2, -0.6, 0], [0, Math.PI / 2, 0], 6.4)
    const h = grab(scene, { pose: 'hold', on: [2.35, -1.1, 0], along: [-0.12, 1, 0], palm: [0, 0, -1], side: 1, from: [9.4, -4.4, 2.6], size: 1.9, colors: TODAY, rolled: 0.5 })
    const l = grab(scene, { pose: 'hold', on: [-1.1, -0.3, 0], along: [1, 0, 0], palm: [0, 1, 0], side: -1, from: [2.4, -5.4, 8.5], size: 1.9, colors: TODAY, rolled: 0.5 })
    // they aren't quite still any more
    build(scene, (m) => { for (const [x, y, a, r] of [[4.7, 0.5, 0.5, 0.5], [5.3, 0.9, 0.5, 0.7], [-2.9, -2.4, 3.8, 0.5], [-3.4, -2.8, 3.8, 0.7], [-5.2, 1.7, 2.9, 0.6], [-5.8, 1.9, 2.9, 0.8]]) m.arch(x - Math.cos(a) * r, y - Math.sin(a) * r, 1.6, r * 1.4, 0.05, INK, (a - 0.6) / 6.283, (a + 0.6) / 6.283) })
    return calm(scene, lens(30, [0, 1, 19], [0, 0, 0]), [g, h, l])
  } },
  'tilda-11b': { size: [1500, 1340], share: 0.6, make: () => {
    const { scene } = stage(NOON)
    build(scene, (m) => { m.box(0, -0.3, 0, 200, 0.3, 200, '#8ac06a', true); for (const [x, z, r] of [[-15, -26, 5], [-6, -30, 6.4], [7, -28, 5.4], [18, -27, 6.6]]) m.can(x, 0, z, 0.7, 6, '#8a5a3c').orb(x, 8, z, r, ['#e8a03a', '#d8702f', '#e8b84a'][Math.abs(x) % 3], 0.9) })
    const p = person(scene, US, [3, 0.5, -2.6], -0.5, { nod: 0.2, right: { at: [1.05, 3.6, -1.0], turn: [0, 0, 0] } })
    blower(p)
    leaves(scene, 70, 4, (r) => { const a = r(); return a < 0.55 ? [-14 + r() * 28, 0.05, -14 + r() * 14] : [-1 - r() * 7, 0.6 + r() * 5, -8 - r() * 6] })
    boards(scene, 14, -11, 1.8, 3.1)
    const t = tilda(scene, [-3.4, 0, 5.6], -0.4, { year: 6, hat: true, feel: 'happy', nod: 0.05, tilt: 0.08, left: { at: [-0.4, 3.3, -1.1] }, right: { at: [0.3, 3.3, -1.1] } })
    return calm(scene, lens(33, [-0.4, 6.4, 18], [-0.2, 4.7, 0]), [t.root, p.root], { who: [t.root, p.root] })
  } },
  'tilda-11c': { size: [1100, 850], share: 0.37, make: () => {
    const { scene } = stage(NOON)
    build(scene, (m) => { m.box(0, -0.3, 0, 200, 0.3, 200, '#8ac06a', true); for (const [x, z, r] of [[-9, -20, 5], [8, -22, 6]]) m.can(x, 0, z, 0.7, 6, '#8a5a3c').orb(x, 8, z, r, '#e8a03a', 0.9) })
    leaves(scene, 16, 8, (r) => [-5 + r() * 10, 3 + r() * 5, -4 - r() * 3])
    boards(scene, 9, -7, -1.6, 4.4)
    const t = tilda(scene, [0, 0, 0.6], Math.PI - 0.35, { year: 6, hat: true, feel: 'happy', look: [0.5, 0.2, -1], tilt: -0.12, nod: -0.04 })
    return calm(scene, lens(21, [0, 5.8, 13], [0, 5.6, 0]), [t.root], { who: [t.root] })
  } },
  // 12. Psst
  'tilda-12a': { size: [800, 1490], share: 0.3, make: () => {
    const { scene } = stage(NOON)
    build(scene, (m) => { m.box(0, -0.3, 0, 200, 0.3, 200, '#8ac06a', true); m.can(7, 0, -18, 0.8, 7, '#8a5a3c').orb(7, 9.6, -18, 6, '#e8a03a', 0.9) })
    const t = tilda(scene, [0, 0.95, -1.5], Math.PI + 0.12, { year: 6, hat: true, feel: 'suspicious', look: [0.5, 0, -1], nod: 0.02, right: { at: [0.62, 4.5, -0.95], turn: [1.2, 0, 0] }, left: { at: [-0.95, 4.3, -1.0], turn: [0, 0, 0] } })
    const f = boards(scene, 9, -7.3, 0, 4.7)
    return calm(scene, lens(29, [0.2, 5.6, 14.5], [0, 4.6, 0]), [t.root, f], { who: [t.root] })
  } },
  'tilda-12b': { size: [1700, 1350], share: 0.67, make: () => {
    const { scene } = stage({ ...NOON, shade: 18 })
    build(scene, (m) => { m.can(-9, -16, -20, 1, 16, '#8a5a3c').orb(-9, 4, -22, 7, '#e8a03a', 0.9).orb(3, 1, -26, 6, '#d8702f', 0.9) })
    const f = boards(scene, 12, -13, -0.6, -1.6, 2.1, 0.2)
    const g = gun(scene, [-2.4, 1.0, 1.2], [0, -Math.PI / 2 - 0.25, 0.05], 6.4)
    const h = grab(scene, { pose: 'hold', on: [0.7, 1.35, 1.7], along: [1, 0, 0.25], palm: [0, 1, 0], side: 1, from: [9.4, -1.4, -5.6], size: 2.1, colors: TODAY, rolled: 0.5 })
    const p = person(scene, US, [-6.4, -10.9, 3.2], -0.25, { size: 2.3 })
    return calm(scene, lens(32, [0, 2, 19], [0, 0.8, 0]), [g, h, f, p.root], { who: [g, h, p.root] })
  } },
}
