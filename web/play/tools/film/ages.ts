/**
 * The thirteen ages, one picture for each: the timeline on /lore. What is said over them is in web/www/lib/ages.ts. Nobody in them gives anything
 * away: no Pell is ever shown, only a light that somebody carries.
 */
import * as T from 'three'
import { stranger } from '@/scene/people/aliens'
import { still } from '@/scene/earth/land'
import type { Feeling } from '@/rules/people/faces'
import { dice } from '@/rules/base/rough'
import { band, COLORS, type Crack, ground, PALE, piece, type Strip, through } from './band'
import { grab, soft } from './hands'
import { worm } from '@/engine/paint/clay'
import { paint } from '@/scene/people/species/kit'
import type { Printed } from './print'
import { keystone } from './ring'
import { type Air, build, DUSK, flat, GREEN, halo, lens, near, NIGHT, type Panel, settle, stage, v } from './scarf'
import { giant } from './directions'
import { ollum } from './ollum'
import { pell, type Pell } from './pells'
import { blob, flowers, grass, ridges, rocks, sky, smoke, strew, sunny, trees } from './scenic'
import type { V } from './studio'
import { armsOf, ends, next_door } from './hello'
import { hostel } from './hostel'
import { GRAVEL, landing } from './landing'
import { world } from './worlds'
import { cottage } from './quick'

const [INK, WARM, WOOD, DARKWOOD, CREAM, RED, WHITE] = ['#2b2438', '#ffd98a', '#a8743f', '#5a3a42', '#fff6e0', '#d8402f', '#ffffff']
/** Those who were there from the beginning. */
const EARLY = ['moth', 'mantis', 'beetle', 'toad', 'grazer', 'lobster', 'wader', 'lizard', 'burrower', 'elf', 'goblin', 'chins', 'pouch', 'lug', 'mono', 'jaw', 'lopside', 'boulder', 'gill', 'tick'] as const
type Folk = ReturnType<typeof stranger>
export function cast(scene: T.Object3D) {
  const all: { o: Folk; talk: boolean; speed: number }[] = []
  return {
    all,
    /** turn: 0 looks away from whoever looks at the picture, Math.PI at them. */
    add(species: string, seed: number, [x, y, z]: V, turn: number, { size = 1, feel = 'neutral' as Feeling, talk = false, speed = 0, kind = 'adult' } = {}) {
      const o = stranger(seed, { species: species as never, size, kind })
      o.root.position.set(x, y, z)
      o.root.rotation.y = turn
      o.root.traverse((m) => { if (m instanceof T.Mesh) m.castShadow = m.receiveShadow = true })
      o.feel(feel)
      scene.add(o.root)
      all.push({ o, talk, speed })
      return o
    },
    roots: () => all.map(({ o }) => o.root),
    tick(s: number) { for (const { o, talk, speed } of all) o.tick(s, speed, talk) },
  }
}
export const lit = (color: string) => still(new T.MeshLambertMaterial({ color, side: T.DoubleSide }))
export function floor(scene: T.Object3D, color: string, y = 0) {
  const o = new T.Mesh(new T.CircleGeometry(3000, 64).rotateX(-Math.PI / 2), lit(color))
  o.position.y = y
  o.receiveShadow = true
  scene.add(o)
}
/** Hills, and a path over them, or the bridge where it touches the ground. */
export function hills(scene: T.Object3D, color: string, high: (x: number, z: number) => number, way: [number, number][] = [], strip: Strip = CREAM, wide = 2.4) {
  const land = new T.PlaneGeometry(1400, 1400, 260, 260).rotateX(-Math.PI / 2)
  const p = land.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setY(i, high(p.getX(i), p.getZ(i)))
  land.computeVertexNormals()
  const soil = new T.Mesh(land, lit(color))
  soil.receiveShadow = true
  scene.add(soil)
  if (!way.length) return
  band(scene, ground(way, high, wide), strip)
}
type Make = (o: { scene: T.Scene; folk: ReturnType<typeof cast> }) => { camera: T.PerspectiveCamera; who?: T.Object3D[]; tick?: () => void }
export const scene = (air: Air, make: Make, size: [number, number] = [1920, 1080], share = 1): Panel => ({ size, share, make: (): Printed => {
  const { scene } = stage(air)
  const folk = cast(scene)
  const { camera, who, tick } = make({ scene, folk })
  settle((s) => folk.tick(s), 0.8)
  return { scene, camera, reach: 420, who: who ?? folk.roots(), tick(_, s) { folk.tick(s); tick?.() } }
} })
export const DAY: Air = { sky: ['#2f8fc8', '#4aa8d4', '#74c2dc', '#a6dbe0', '#d8eed8', '#fff3c4'], sun: '#fff0c8', way: [-0.5, 0.75, 0.4], power: 1, over: '#dff2ff', under: '#7a9a6a', much: 0.7, shade: 130 }
export const row = (n: number, f: (i: number) => void) => { for (let i = 0; i < n; i++) f(i) }

export const AGES: Record<string, Panel> = {
  // six as large as hills come over to see who lit the other lamp, hand in hand, and where they have walked it stays
  'age-lamps': scene({ ...NIGHT, sky: ['#0c0d30', '#141748', '#20246a', '#34378c', '#5450a8', '#8468bc', '#c890c4'], sun: '#fff0d0', way: [0.35, 0.62, 0.7], power: 0.95, over: '#c8c4ff', under: '#6a5484', much: 0.85, shade: 90, stars: 420 }, ({ scene, folk }) => {
    const high = (x: number, z: number) => 1.6 * Math.sin(x / 30 + 0.6) * Math.cos(z / 44) + Math.max(0, Math.abs(x) - 44) * 0.16 + Math.max(0, z - 26) * 0.1
    const on = (x: number, z: number, h = 0): V => [x, high(x, z) + h, z]
    hills(scene, '#4a5cb0', high)
    ridges(scene, 9, [['#4a4a9c', 30, 12], ['#3a3d88', 18, 8]])
    // their own world, with the lamp that they left on
    const home: V = [-150, 176, -400]
    world(scene, { at: home, r: 58, sea: '#4a78d8', land: '#8ce0c0' }, 5)
    const lit_: V = [-128, 238, -384]
    build(scene, (m) => m.can(0, 0, 0, 0.6, 7, INK, 0.5, 8).box(0, 7, 0, 4, 5, 4, INK, true).glow(0, 9.4, 1, 3, '#ffe9a8'), [lit_[0], lit_[1] - 9, lit_[2]])
    const rings = [halo(scene, lit_, 24, '#ffd98a', 0.4)]
    // it comes from there, and ends where they have got to
    const way = new T.CatmullRomCurve3([v([-128, 230, -388]), v([-104, 206, -330]), v([-54, 122, -230]), v([-18, 50, -134]), v([-2, 14, -62]), v(on(0, -8, 0.3)), v(on(0, 14, 0.3))], false, 'centripetal')
    const from = through(way, (t) => 9 + 41 * t ** 2.2)
    // it comes toward us, and still goes from red on the left to violet on the right, as everywhere
    const spot: typeof from = (t, side, lift) => from(t, -side, lift)
    const far = [0.962, 0.968, 0.958, 0.97, 0.982, 0.964]
    band(scene, spot, 'bridge', { up: 0, over: 0.2, both: true, till: far })
    // Blue can't wait. Everybody holds on to whoever is next to them
    ;(['anon', 'byandby', 'presently', 'meanwhile', 'soon', 'eventually'] as const).forEach((who, i) => ollum(scene, spot(far[i] - 0.012, -1 + (2 * i + 1) / 6, 0.3), who, { k: [2.12, 1.86, 2.04, 1.9, 1.8, 2.2][i], turn: Math.PI + (2.5 - i) * -0.09, step: (i % 2 ? -1 : 1) * 1.1, lean: 0.03, left: i ? [-4.1, 4.3, -0.7] : [-4.9, 8.6, -1], right: i < 5 ? [4.1, 4.3, -0.7] : [4.9, 8.6, -1], look: [(i - 2.5) * 0.2, -0.42], smile: 1.1 }))
    // whoever had thought that it was only them, with the lamp that began it
    const lamp: V = on(-25, 42)
    build(scene, (m) => m.can(0, 0, 0, 0.32, 9, INK, 0.26, 10).box(0, 9, 0, 2.6, 0.3, 2.6, INK, true).box(0, 12, 0, 2.6, 0.3, 2.6, INK, true).shine(0, 9.3, 0, 2, 2.7, 2, WARM).cut([[-1.6, 12.3], [1.6, 12.3], [0, 13.7]], 0, 3, INK), lamp)
    rings.push(halo(scene, [lamp[0], lamp[1] + 10.6, lamp[2]], 6.4, '#ffc860', 0.3))
    const glow = new T.PointLight('#ffcf7a', 900, 60, 1.5); glow.position.set(lamp[0] + 3, lamp[1] + 11, lamp[2] + 3); scene.add(glow)
    { const g = build(scene, (m) => { cottage(m, '#e8b890', '#b0508a'); m.box(2.6, 2.4, 5.1, 2.6, 2.6, 0.3, INK, true).shine(2.6, 2.7, 5.3, 2, 2, 0.1, WARM) }, on(42, 34, -0.4), -0.7); g.scale.setScalar(1.05) }
// the Pells, with their backs to us: the second people there were. Six guests, and one pot
    for (const [x, z, k, turn, how] of [[-17.5, 47, 1.0, 0.5, { dress: '#3f9a86' }], [-12.4, 50, 0.72, 0.35, { dress: '#e8905c', hair: '#8a4a6a' }], [19.5, 47, 0.98, -0.5, { dress: '#e07a4c', hair: '#8a4a6a' }], [14.4, 51.5, 0.66, -0.4, { dress: '#f0c04a', apron: '#ffffff' }], [5.4, 50, 0.95, -0.25, { dress: '#4f7ac0', apron: '#ffe08a' }]] as [number, number, number, number, Pell][]) {
      const g = new T.Group(); g.position.set(...on(x, z)); g.rotation.y = Math.PI + turn; g.scale.setScalar(k); pell(g, how); scene.add(g)
    }
    build(scene, (m) => m.can(0, 0.5, 0, 1.5, 1.7, '#5a4a7c', 1.75, 24).can(0, 2.1, 0, 1.85, 0.3, '#7a6aa0', 1.85, 24).can(0, 2.3, 0, 1.6, 0.14, '#ffb04a', 1.6, 24), on(1.2, 47))
    // those who came along to look. Most of them have no color
    for (const [who, x, z, k, turn] of [['stone', -68, -34, 1.9, 0.42], ['slate', -92, -62, 2.3, 0.4], ['slate', 66, -36, 1.8, -0.42], ['stone', 92, -64, 2.4, -0.4]] as const) ollum(scene, on(x, z, -1), who, { k, turn: Math.PI + turn, look: [0, -0.2] })
    trees(scene, strew(4, 46, [-150, 150], [-170, 10], high, (x, z) => Math.abs(x) > 70 - z * 0.02, [0.9, 1.6]), { trunk: '#4a3a68', leaf: ['#34509c', '#4470b4', '#68a0c8'] }, 3)
    grass(scene, strew(8, 300, [-60, 60], [10, 66], high, (x, z) => Math.abs(x) > 26 || z > 22, [0.9, 1.7]), ['#4a62b4', '#6480cc', '#8aa4e0'])
    flowers(scene, strew(9, 50, [-46, 46], [24, 60], high, () => true, [0.8, 1.3]), ['#ffe08a', '#ffffff', '#ff9ac8'])
    const camera = lens(50, [2, 9, 78], [-3, 20, 0])
    return { camera, who: folk.roots(), tick: () => { for (const r of rings) r(camera) } }
  }),
  // a bridge, an inn, and all the time in the world
  'age-walking': scene({ ...DAY, sky: ['#1f86c8', '#38a2d8', '#62c0e2', '#98dae6', '#d2f0dc', '#fff2bc'], way: [-0.55, 0.62, 0.5], under: '#8ab070', shade: 110 }, ({ scene, folk }) => {
    const WAY: [number, number][] = [[-34, 74], [-10, 38], [6, 20], [4, 4], [12, -11]]
    const high = (x: number, z: number) => 5 * Math.sin(x / 36 + 1) * Math.cos(z / 44) + Math.max(0, -z - 40) * 0.1
    const on = (x: number, z: number, h = 0): V => [x, high(x, z) + h, z]
    const line = new T.CatmullRomCurve3(WAY.map(([x, z]) => v([x, 0, z]))).getPoints(90)
    const off = (x: number, z: number, d = 4.4) => line.every((p) => Math.hypot(p.x - x, p.z - z) > d)
    hills(scene, '#78c25a', high, WAY, GRAVEL, 2.5)
    ridges(scene, 4, [['#9ad8d0', 64, 26], ['#6cc0a4', 44, 18], ['#58ac78', 28, 9]])
    sunny(scene, -190, 176, 20, '#fffbe0', '#fff6c0', 3)
    sky(scene, (_, __, cloud) => { cloud(-96, 150, 1.7, '#ffffff'); cloud(-10, 112, 1.0, '#fffaf0'); cloud(150, 116, 1.5, '#ffffff'); cloud(210, 172, 1.1, '#f4fbff') })
    world(scene, { at: [138, 122, -330], r: 34, sea: '#8a6fe0', land: '#ff9ac0', ring: '#ffd66a' }, 5)
    // it comes down out of the sky here, and nowhere else. And there is an inn, of course
    const foot = on(14, -20, 0.2)
    const land = landing(scene, foot, { to: [92, 170, -330], onto: { at: [138, 122, -330], r: 34, by: -1 }, name: 'NETHERING', wide: 3.4, k: 1.1, swing: -9, steep: 0.3, side: 1, turn: -0.2 })
    hostel(scene, on(-24, -14, -0.6), 0.36)
    trees(scene, [[-54, 4, 1.3], [-60, -20, 1.2], [-16, -44, 1.0], [30, -26, 1.2], [44, -14, 1.45], [38, -50, 1.1], [58, -46, 1.3], [-70, -60, 1.3], [4, -74, 0.9], [56, 4, 1.2]].map(([x, z, k]) => [...on(x, z), k] as [number, number, number, number]), { leaf: ['#2f8f4a', '#4cb252', '#8fd85e'] }, 6)
    trees(scene, strew(14, 60, [-190, 190], [-210, -96], high, (x) => Math.abs(x - 14) > 16, [1.0, 1.7]), { leaf: ['#3a9a68', '#52b272', '#7cca80'] }, 7)
    trees(scene, [[27, -30, 1.1], [-46, -4, 1], [36, -20, 0.9]].map(([x, z, k]) => [...on(x, z), k] as [number, number, number, number]), { leaf: ['#e87a9a', '#ff9ab4', '#ffc4d0'] }, 8)
    grass(scene, strew(11, 420, [-60, 52], [-46, 44], high, (x, z) => off(x, z), [0.7, 1.4]), ['#4fa63e', '#6abf4a', '#92d85e'])
    flowers(scene, strew(12, 150, [-44, 42], [-30, 38], high, (x, z) => off(x, z, 5), [0.9, 1.7]), ['#ffffff', '#ff7a9a', '#ffd84a', '#b48af0'])
    rocks(scene, strew(13, 16, [-50, 46], [-34, 30], high, (x, z) => off(x, z, 6), [0.6, 1.5]), ['#c4bfb4', '#d8d2c4'])
    // whoever has just come in out of the sky, and wants to sit down
    folk.add('wader', 12, on(4.4, 13), Math.PI - 0.5, { speed: 1, feel: 'annoyed', talk: true })
    folk.add('grazer', 9, on(9.6, 6), Math.PI - 0.35, { speed: 1, feel: 'happy' })
    folk.add('burrower', 4, on(0.4, 19), Math.PI - 0.7, { speed: 1, feel: 'happy' })
    folk.add('snail', 7, [foot[0] - 2, land.top[1], foot[2] + 1], Math.PI - 0.3, { speed: 0.6, feel: 'happy' })
    folk.add('toad', 3, on(-17, -4), Math.PI - 0.9, { feel: 'happy' })
    for (const [t, side, who, n] of [[0.2, -0.4, 'elf', 21], [0.27, 0.3, 'moth', 5], [0.36, 0, 'lug', 8]] as const) { const o = folk.add(who, n, land.spot(t, side, 0.2), Math.PI + 0.2, { speed: 1 }); o.root.scale.multiplyScalar(1 - t * 0.7) }
    const camera = lens(46, [2, 12.5, 45], [2, 12.6, -20])
    return { camera, tick: () => land.glow(camera) }
  }),
  // nine thousand at one table
  'age-house': scene({ ...DUSK, way: [-0.45, 0.62, 0.6], disc: undefined, sky: ['#33256a', '#54357c', '#824684', '#c05c7a', '#ee8662', '#ffc070'], sun: '#ffe8c8', over: '#e8dcff', under: '#8a6a7a', much: 0.8, shade: 90, power: 0.95 }, ({ scene, folk }) => {
    const high = (x: number, z: number) => Math.max(0, Math.abs(x) - 30) * 0.05 * (1 + Math.sin(z / 30)) + Math.max(0, -z - 90) * 0.07
    const on = (x: number, z: number, h = 0): V => [x, high(x, z) + h, z]
    hills(scene, '#7a9a5e', high)
    ridges(scene, 14, [['#a8587e', 62, 22], ['#74487e', 40, 14]])
    // the inns had built on, and then built on again
    for (const [x, z, t, k, tile] of [[-46, -62, 0.6, 1.3, '#d8583f'], [-34, -104, 0.4, 1.5, '#3f8f98'], [44, -78, -0.5, 1.4, '#c0703a'], [34, -124, -0.3, 1.6, '#8a5aa8']] as const) hostel(scene, on(x, z, -0.4), t, { k, tile, blooms: k < 1.4 })
    // the table: it goes over the hill, and nobody has seen the end of it
    const T0 = 4.4
    const bend = (z: number) => 7 * Math.sin((z - 14) / 46) - 1
    const top = (z: number) => T0 + high(0, z)
    build(scene, (m) => {
      m.each(46, (i) => { const [a, b] = [16 - i * 5, 11.05 - i * 5]; const [p, q] = [bend(a), bend(b)]; const [y, w] = [top(a), top(b)]; m.slab([[p - 5, y, a], [p + 5, y, a], [q + 5, w, b], [q - 5, w, b]], 0.5, i % 2 ? '#fff3dc' : '#fbe8c8').slab([[p - 1.3, y + 0.12, a], [p + 1.3, y + 0.12, a], [q + 1.3, w + 0.12, b], [q - 1.3, w + 0.12, b]], 0.5, '#d8483f'); if (i % 2) for (const s of [-1, 1]) m.box(p + s * 3.8, high(0, a), a, 0.7, T0, 0.7, DARKWOOD, true) })
    })
    // what there was to eat
    const roll = dice(44)
    const along = Array.from({ length: 24 }, (_, i) => 13 - i * 4.6)
    soft(scene, (c) => along.forEach((z, i) => {
      const [x, y] = [bend(z), top(z) + 0.3]
      const kind = i % 6
      if (kind === 0) { c.add([new T.CylinderGeometry(1.5, 1.35, 1.7, 26).translate(x, y + 0.95, z)], paint('#5a6070')).add([new T.CylinderGeometry(1.36, 1.36, 0.1, 26).translate(x, y + 1.84, z)], paint('#f0943c')).add([new T.TorusGeometry(1.48, 0.12, 8, 30).rotateX(Math.PI / 2).translate(x, y + 1.8, z)], paint('#747c8c')); for (const s of [-1, 1]) c.add([new T.TorusGeometry(0.42, 0.12, 8, 18).translate(x + s * 1.75, y + 1.3, z)], paint('#747c8c')); c.add(worm([[x + 0.3, y + 1.6, z], [x + 1.5, y + 3.2, z - 0.4]], [0.1, 0.1], { sides: 7, steps: 2 }), paint(WOOD)) }
      if (kind === 1) for (let k = 0; k < 3; k++) c.add([new T.SphereGeometry(0.72, 18, 12).scale(1.5, 0.72, 0.8).rotateY(0.5 + k).translate(x + (k - 1) * 0.9, y + 0.55 + (k === 1 ? 0.7 : 0), z)], paint(['#d8944a', '#e8a85a', '#c98440'][k]))
      if (kind === 2) { c.add([new T.CylinderGeometry(1.5, 0.8, 0.7, 24).translate(x, y + 0.4, z)], paint('#4f9ab8')); for (let k = 0; k < 7; k++) { const a = k * 0.9; const q = k < 6 ? 0.8 : 0; c.add([new T.SphereGeometry(0.5, 14, 10).translate(x + Math.cos(a) * q, y + 1.0 + (k > 5 ? 0.5 : 0), z + Math.sin(a) * q)], paint(['#d8402f', '#ffb03a', '#8ac44a'][k % 3])) } }
      if (kind === 3) { c.add([new T.CylinderGeometry(1.7, 1.7, 0.14, 28).translate(x, y + 0.1, z)], paint('#ffffff')).add([new T.CylinderGeometry(1.3, 1.36, 0.9, 28).translate(x, y + 0.6, z)], paint('#ff9ab8')).add([new T.CylinderGeometry(0.8, 0.86, 0.8, 24).translate(x, y + 1.4, z)], paint('#fff0f4')).add([new T.SphereGeometry(0.26, 12, 9).translate(x, y + 1.95, z)], paint(RED)) }
      if (kind === 4) for (const s of [-0.8, 0.8]) c.add([new T.LatheGeometry([[0, 0], [0.55, 0], [0.66, 0.7], [0.3, 1.3], [0.36, 1.7]].map(([a, b]) => new T.Vector2(a, b)), 18).translate(x + s, y, z)], paint(s < 0 ? '#e8b93f' : '#5aa88a'))
      if (kind === 5) { c.add([new T.CylinderGeometry(1.5, 1.5, 0.14, 26).translate(x, y + 0.1, z)], paint('#e8d8b8')); c.add([new T.CylinderGeometry(1.2, 1.2, 0.9, 26, 1, false, 0, 5.2).translate(x, y + 0.6, z)], paint('#ffd23a')) }
      // a bowl for each, and a cup
      for (const s of [-1, 1]) c.add([new T.CylinderGeometry(0.72, 0.42, 0.5, 20).translate(x + s * 3.7, y + 0.1, z + 1)], paint(['#fffaf0', '#8fc8d8', '#f0b8a0'][(i + (s > 0 ? 1 : 0)) % 3])).add([new T.CylinderGeometry(0.62, 0.62, 0.06, 20).translate(x + s * 3.7, y + 0.34, z + 1)], paint('#f0943c')).add([new T.CylinderGeometry(0.34, 0.28, 0.7, 14).translate(x + s * 2.6, y + 0.25, z - 0.4 + roll() * 0.6)], paint(['#d8483f', '#4f9ab8', '#6fae5a'][i % 3]))
    }))
    // chairs that were never meant to stand next to each other
    const seat = (x: number, z: number, side: number, n: number) => build(scene, (m) => { const c = ['#a8683f', '#4f8fa8', '#d8a03f', '#8a5aa0', '#c0553f', '#6a9a5a'][n % 6]; m.box(0, 0, 0, 3, 2.3, 3, c, true); if (n % 3 === 0) m.can(0, 2.3, 1.4, 1.8, 4.4, c, 1.6, 16); else if (n % 3 === 1) m.box(0, 2.3, 1.4, 3, 4.8, 0.4, c, true).box(0, 7.1, 1.4, 3.4, 0.5, 0.6, DARKWOOD, true); else m.each(3, (i) => m.box(-1.1 + i * 1.1, 2.3, 1.4, 0.5, 4.2, 0.4, c, true)).box(0, 6.2, 1.4, 3.1, 0.6, 0.5, c, true) }, [x, high(x, z), z], side * Math.PI / 2)
    const faces: Feeling[] = ['happy', 'happy', 'curious', 'neutral', 'happy', 'surprised']
    row(30, (i) => { const k = i % 2 ? 1 : -1; const n = Math.floor(i / 2); const z = 9.5 - n * 5.4 - (k > 0 ? 1.6 : 0); const x = bend(z) + k * 7.6; seat(x + k * 0.6, z, k, i); folk.add(EARLY[(i * 7 + 1) % EARLY.length], i * 13 + 2, on(x, z, 1.1), k * (Math.PI / 2) + k * (n < 4 ? 0.55 : 0.1), { feel: faces[(i * 5) % 6], talk: i % 3 === 0, size: 1.12 }) })
    // the one who had to stand, with a bowl
    folk.add('mono', 5, on(16.4, 8.6), Math.PI - 0.75, { feel: 'happy', size: 1.15 })
    // lanterns from tree to tree
    trees(scene, [[-21, 4, 1.25], [23, -8, 1.3], [-22, -26, 1.2], [25, -38, 1.3], [-23, -56, 1.2], [58, -20, 1.5], [-58, -16, 1.6]].map(([x, z, k]) => [...on(x, z), k] as [number, number, number, number]), { leaf: ['#4a7a4a', '#6a9a50', '#a4bc5e'] }, 15)
    const rings: ((c: T.Camera) => void)[] = []
    const string = (a: V, b: V, n: number) => { const p = (t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4.4 * 4 * t * (1 - t) * 0.6, a[2] + (b[2] - a[2]) * t]; near(scene, (m) => m.each(16, (i) => m.bar(p(i / 16), p((i + 1) / 16), 0.12, INK)).each(n, (i) => { const [x, y, z] = p((i + 0.5) / n); m.can(x, y - 0.5, z, 0.3, 0.4, INK, 0.3, 8).glow(x, y - 1.2, z, 0.95, ['#ffd98a', '#ffb06a', '#ffe8a8'][i % 3], 1.1) })); for (let i = 0; i < n; i += 2) { const [x, y, z] = p((i + 0.5) / n); rings.push(halo(scene, [x, y - 1.2, z], 2.6, '#ffd98a', 0.16)) } }
    string(on(-21, 4, 15), on(23, -8, 16), 8); string(on(23, -8, 16), on(-22, -26, 16), 8); string(on(-22, -26, 16), on(25, -38, 17), 7)
    grass(scene, strew(41, 170, [-40, 40], [-30, 24], high, (x, z) => Math.abs(x - bend(z)) > 10, [0.7, 1.3]), ['#5a8a4a', '#78a454', '#98b85e'])
    flowers(scene, strew(42, 50, [-36, 36], [-20, 22], high, (x, z) => Math.abs(x - bend(z)) > 11, [0.9, 1.5]), ['#ffffff', '#ff9ab0', '#ffd84a'])
    const camera = lens(50, [6, 15.5, 30], [1.5, 6.2, -16])
    return { camera, tick: () => { for (const f of rings) f(camera) } }
  }),
  // a sun that is nearly out, and a light in front
  'age-embers': scene({ sky: ['#120a20', '#1e0f2c', '#301634', '#481d38', '#66283c', '#8a3a3c'], sun: '#ff9460', way: [0.5, 0.36, -1], power: 1.05, over: '#a486c8', under: '#6a3040', much: 0.85, stars: 160, shade: 110 }, ({ scene, folk }) => {
    const high = (x: number, z: number) => 2.2 * Math.sin(x / 34 + 0.5) * Math.cos(z / 40) + Math.max(0, -z - 60) * 0.03
    const on = (x: number, z: number, h = 0): V => [x, high(x, z) + h, z]
    hills(scene, '#5a3450', high, [[90, 22], [40, 8], [0, 1], [-34, -4], [-70, -26], [-110, -70]], '#8f5a68', 3.4)
    // the sun: as large as half the sky, with a crust on it, and what is left of the fire in between
    const [X, Y, R] = [96, 104, 128]
    sky(scene, (disc) => { disc(X, Y, R * 1.32, '#ff7a4a', 0.09); disc(X, Y, R * 1.17, '#ff7a4a', 0.12); disc(X, Y, R, '#ff9a4a'); disc(X, Y, R * 0.965, '#e8582f') }, -398)
    const roll = dice(66)
    const shape = (x: number, y: number, r: number, color: string, z: number) => { const n = 13; const p = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; const q = r * (0.82 + roll() * 0.36); return new T.Vector2(x + Math.cos(a) * q * 1.25, y + Math.sin(a) * q * 0.86) }).filter((c) => Math.hypot(c.x - X, c.y - Y) < R * 0.955 || true).map((c) => { const d = Math.hypot(c.x - X, c.y - Y); const k = d > R * 0.95 ? (R * 0.95) / d : 1; return new T.Vector2(X + (c.x - X) * k, Y + (c.y - Y) * k) }); const o = new T.Mesh(new T.ShapeGeometry(new T.Shape(p)), flat(color)); o.position.z = z; scene.add(o) }
    // plates of crust, side by side, with a glow around each
    const plates = Array.from({ length: 46 }, (_, i) => { const a = i * 2.399963; const d = R * 0.93 * Math.sqrt((i + 0.4) / 46); return [X + Math.cos(a) * d, Y + Math.sin(a) * d] })
    plates.forEach(([x, y], i) => { shape(x, y, 17.6, '#ffb45a', -395.5 + i * 0.002); })
    plates.forEach(([x, y], i) => { shape(x, y, 13.2, ['#6a1f34', '#7a2636', '#58182e'][i % 3], -395 + i * 0.002) })
    ridges(scene, 23, [['#5a2440', 30, 15], ['#3f1a36', 17, 8]])
    // what stays behind
    for (const [x, z, t, k] of [[-46, -40, 0.4, 1], [-66, -62, 0.2, 1.1], [44, -54, -0.4, 1.05], [70, -44, -0.5, 1]] as const) hostel(scene, on(x, z, -0.5), t, { k: k * 0.9, lit: false, wall: '#6a4a68', upper: '#76506c', tile: '#4a2444', barn: '#5a4468', beam: '#3a2038', blooms: false })
    trees(scene, [[-24, -26, 1.5], [24, -30, 1.6], [58, -14, 1.7], [-54, -8, 1.8], [12, -70, 1.4], [-14, -84, 1.3], [92, -40, 1.6]].map(([x, z, k]) => [...on(x, z), k] as [number, number, number, number]), { trunk: '#2f1830', leaf: ['#000', '#000', '#000'], kind: 'bare' }, 16)
    grass(scene, strew(61, 190, [-60, 60], [-24, 30], high, (x, z) => Math.abs(z - 2 - x * 0.1) > 6, [0.7, 1.5]), ['#7a4a58', '#935c60', '#6a3f54'])
    rocks(scene, strew(62, 22, [-60, 60], [-30, 26], high, (x, z) => Math.abs(z - 2 - x * 0.1) > 7, [0.6, 2]), ['#6a4460', '#7a5068'])
    // everybody goes, and everybody carries something
    const line = [['lizard', -9.5, 1.2, 'tired'], ['moth', -2.6, 2.4, 'neutral'], ['pouch', 4.4, 2.2, 'worried'], ['mantis', 11.8, 3.4, 'neutral'], ['beetle', 19, 4.2, 'tired'], ['toad', 24.6, 5.4, 'curious'], ['lug', 32, 6.4, 'tired'], ['grazer', 42, 8.4, 'tired'], ['elf', 51, 11, 'neutral']] as const
    const people = line.map(([s, x, z, feel], i) => folk.add(s, i * 5 + 3, on(x, z, 0.2), Math.PI / 2 + 0.42, { speed: 1, feel: feel as Feeling, kind: s === 'toad' ? 'child' : 'adult', size: 1.2 }))
    const over = (i: number, up = 0): V => { const [, x, z] = line[i]; return on(x, z, people[i].high + 0.1 + up) }
    // the clock, a chair, a pot, a bird in a cage, a bundle
    build(scene, (m) => { m.box(0, 0, 0, 3.4, 8.4, 2, '#a8683f', true).cut([[-2.2, 8.4], [2.2, 8.4], [0, 10.4]], 0, 2.2, '#7a4434').box(0, 0.6, 1.02, 2.2, 3.6, 0.2, '#4a2a34', true).orb(0, 1.6, 1.2, 0.55, '#f0c050').bar([0, 4, 1.2], [0, 1.8, 1.2], 0.14, '#f0c050').can(0, 0, 0, 0.1, 0.1, INK); m.cut(Array.from({ length: 26 }, (_, i): [number, number] => { const a = (i / 26) * Math.PI * 2; return [Math.cos(a) * 1.35, 6.3 + Math.sin(a) * 1.35] }), 1.05, 0.2, '#fff3d8').bar([0, 6.3, 1.25], [0, 7.2, 1.25], 0.16, INK).bar([0, 6.3, 1.25], [0.6, 6.0, 1.25], 0.16, INK) }, over(3), -0.5).rotation.z = 0.1
    build(scene, (m) => m.box(0, 0, 0, 3.2, 0.5, 3.2, '#c9853f', true).box(0, -4.6, 1.4, 3.2, 4.6, 0.4, '#c9853f', true).each(4, (i) => m.box(i % 2 ? 1.3 : -1.3, 0.5, i < 2 ? 1.3 : -1.3, 0.4, 3, 0.4, '#a8683f', true)), over(1, 0.1), -0.6)
    build(scene, (m) => m.can(0, 0, 0, 2.1, 0.3, '#c9853f', 2.1, 22).arch(0, 0.3, 0, 2.0, 0.12, '#f0c050').each(9, (i) => { const a = (i / 9) * Math.PI * 2; m.bar([Math.cos(a) * 2, 0.3, Math.sin(a) * 2], [Math.cos(a) * 1.2, 2.6, Math.sin(a) * 1.2], 0.12, '#f0c050').bar([Math.cos(a) * 1.2, 2.6, Math.sin(a) * 1.2], [0, 3.4, 0], 0.12, '#f0c050') }).orb(0, 1.2, 0, 0.8, '#5fb0c8').orb(-0.4, 2.0, 0.3, 0.5, '#7cc8dc').bar([-0.8, 2, 0.5], [-1.2, 1.9, 0.6], 0.16, '#ffb03a'), over(6), 0)
    soft(scene, (c) => { const [x, y, z] = over(4); c.add([blob(x, y + 1.6, z, 2.3, 0.86)], paint('#c0504a')); c.add([blob(x - 0.5, y + 3.7, z, 0.6), blob(x + 0.6, y + 3.8, z, 0.5)], paint('#d86a5a')); const [a, b, d] = over(2); c.add([new T.CylinderGeometry(1.7, 1.5, 1.9, 24).translate(a, b + 1, d)], paint('#6a7284')).add([new T.CylinderGeometry(1.86, 1.86, 0.2, 24).translate(a, b + 2, d)], paint('#8a92a4')).add([blob(a, b + 2.4, d, 0.34)], paint('#8a92a4')) })
    // somebody walks in front
    const p = on(-24, -1.4)
    build(scene, (m) => m.bar([0, 0, 0], [0, 12, 0], 0.5, '#7a4434').bar([0, 12, 0], [-3, 13, 0], 0.4, '#7a4434').box(-3, 11.8, 0, 0.3, 1, 0.3, INK, true).can(-3, 11.2, 0, 1.9, 0.6, INK, 0.6, 12).shine(-3, 8.4, 0, 2.6, 2.9, 2.6, WARM).can(-3, 8, 0, 1.8, 0.4, INK, 1.8, 12), p)
    const guide = folk.add('goblin', 6, on(-22.6, -0.8, 0.2), Math.PI / 2 + 0.5, { speed: 1, feel: 'happy', size: 1.2 }); void guide
    const lamp = new T.PointLight('#ffcf7a', 900, 70, 1.6)
    lamp.position.set(p[0] - 2, p[1] + 9, p[2] + 5)
    scene.add(lamp)
    const ring = halo(scene, [p[0] - 3, p[1] + 9.8, p[2]], 7.5, '#ffc860', 0.3)
    const camera = lens(43, [-1, 8.4, 47], [0, 11.6, -8])
    return { camera, tick: () => ring(camera) }
  }),
  // a counter, and a pile behind it
  'age-timetable': scene({ sky: ['#1c3568', '#24427c', '#2f5592', '#3f6aa4'], sun: '#fff0d8', way: [-0.4, 0.8, 0.65], power: 1.0, over: '#d8e6ff', under: '#8a7a6a', much: 0.72, shade: 80 }, ({ scene, folk }) => {
    build(scene, (m) => m.each(22, (i) => m.each(14, (j) => m.box(-105 + i * 10, -0.6, 40 - j * 10, 9.9, 0.6, 9.9, (i + j) % 2 ? '#c9b48c' : '#dccaa4', true))))
    const roll = dice(31)
    // the hall: iron ribs, and a window over everything
    build(scene, (m) => {
      m.box(0, 0, -96, 230, 74, 3, '#345a92', true)
      m.each(9, (i) => { const x = -80 + i * 20; m.box(x, 0, -93.6, 2.2, 60, 2, '#22406e', true) })
      m.arch(0, 34, -93, 46, 2.4, '#22406e', 0, 0.5)
      m.each(15, (i) => { const a = ((i + 0.5) / 15) * Math.PI; m.bar([Math.cos(a) * 12, 34 + Math.sin(a) * 12, -93], [Math.cos(a) * 45, 34 + Math.sin(a) * 45, -93], 1.2, '#22406e') })
      m.sheen(Array.from({ length: 40 }, (_, i): [number, number] => { const a = (i / 39) * Math.PI; return [Math.cos(a) * 45, 34 + Math.sin(a) * 45] }), -94.3, '#8cc4e4')
    })
    // the new kind of portal: bolted down, with its stone, its number and its hours
    const gate = (x: number, z: number, n: string, to: string, turn: number, open: boolean) => { const g = build(scene, (m) => { const [cy, q] = [13.2, 9.6]; keystone(m.arch(0, cy, 0, q, 1.5, '#8a96a8', 0, 1), [0, cy, 0], q, '#8a96a8', '#3f97ff'); m.each(12, (i) => { const a = (i / 12) * Math.PI * 2 + 0.2; m.orb(Math.cos(a) * q, cy + Math.sin(a) * q, 1.5, 0.42, '#e8b93f') }); for (const s of [-1, 1]) m.box(s * 8, 0, 0, 5, 7, 5, '#5a667c', true); m.box(0, 0, 0, 14, 2.4, 6, '#5a667c', true).box(0, 26.6, 0, 19, 5, 1.2, INK, true).word(n + '  ' + to, 0, 29.1, 0.8, 2.3, '#ffd98a') }, [x, 0, z], turn); if (open) for (const [r, c] of [[9, '#2f7ce8'], [7, '#4f9cf4'], [4.6, '#7cbcff'], [2.2, '#c8e6ff']] as const) { const o = new T.Mesh(new T.CircleGeometry(r, 56), flat(c)); o.position.set(0, 13.2, 0.1 + (9 - r) * 0.05); g.add(o) } }
    gate(-52, -52, '1', 'FALLOW', 0.5, true); gate(54, -52, '2', 'TUFFET', -0.5, true); gate(90, -40, '3', 'LATE', -0.7, false)
    // everything that nobody has come for
    const COLORS_ = ['#d8402f', '#e8b93f', '#2f9f98', '#7a56c0', '#f0843c', '#f8ecd4', '#5fae5a', '#ff7a9a']
    soft(scene, (c) => { c.add([blob(0, -6, -46, 33, 0.86, 0.6)], paint('#6a5078')) })
    build(scene, (m) => m.each(170, (i) => {
      const [a, q] = [(roll() - 0.5) * 2.9, 0.25 + roll() * 0.72]
      const [x, y] = [Math.sin(a) * 33 * q + (roll() - 0.5) * 5, Math.cos(a * 0.92) * 28 * q - 3]
      const z = -46 + 19.6 * Math.sqrt(Math.max(0, 1 - (x / 33) ** 2 - ((y + 6) / 28.4) ** 2)) + roll()
      const c = COLORS_[i % 8]
      if (y < 1) return
      const kind = i % 6
      if (kind === 0) m.can(x, y, z, 3.4, 1.9, c, 0.2, 9).bar([x, y + 1.8, z], [x + 0.5, y - 2.8, z + 0.8], 0.22, INK)
      else if (kind === 1 || kind === 4) { const [w, h] = [3.6 + roll() * 2.6, 2.6 + roll() * 1.2]; m.box(x, y, z, w, h, 2, kind === 1 ? ['#a8683f', '#8a4a3a', '#c98a54'][i % 3] : c, true).box(x - w * 0.3, y, z + 1.02, 0.4, h, 0.1, '#f4e2b8', true).box(x + w * 0.3, y, z + 1.02, 0.4, h, 0.1, '#f4e2b8', true).arch(x, y + h, z, 0.7, 0.18, INK) }
      else if (kind === 2) m.can(x, y, z, 1.2, 2.2, c, 1.1, 16).can(x, y - 0.1, z, 2, 0.24, c, 2, 18).can(x, y + 0.3, z, 1.24, 0.4, INK, 1.22, 16)
      else if (kind === 3) m.bar([x - 1.6, y, z + 0.8], [x + 1.8, y + 2.6, z + 0.4], 0.3, WOOD).orb(x - 1.5, y, z + 0.8, 0.9, c, 0.7)
      else m.orb(x, y + 0.8, z + 0.3, 1.5, c)
    }))
    // three things nobody could have forgotten: a tuba, a clock, half a boat
    build(scene, (m) => m.can(-9, 20.4, -36, 1, 3.4, '#f0c050', 4, 24).arch(-7, 19.4, -35, 2.2, 0.8, '#e0a838', 0, 1).can(0, 0, 0, 0.1, 0.1, INK))
    build(scene, (m) => m.box(0, 0, 0, 5, 12, 3, '#a8683f', true).cut([[-3.2, 12], [3.2, 12], [0, 15]], 0, 3.4, '#7a4434').can(0, 0, 0, 0.1, 0.1, INK).cut(Array.from({ length: 26 }, (_, i): [number, number] => { const a = (i / 26) * Math.PI * 2; return [Math.cos(a) * 1.9, 9 + Math.sin(a) * 1.9] }), 1.6, 0.2, '#fff3d8').bar([0, 9, 1.8], [0, 10.4, 1.8], 0.22, INK).bar([0, 9, 1.8], [1, 9, 1.8], 0.22, INK), [16, 11, -33], -0.2).rotation.z = -0.22
    // the counter
    build(scene, (m) => {
      m.box(0, 0, 0, 46, 5.4, 3.4, '#2f6a9a', true).box(0, 5.4, 0.2, 48, 0.8, 4.8, '#c98a54', true).box(0, 0, 1.9, 46.4, 0.9, 0.4, '#1f4a74', true).each(7, (i) => m.box(-19.5 + i * 6.5, 1.5, 1.8, 5, 3, 0.3, '#3f7fb0', true))
      for (const x of [-19, 19]) m.box(x, 6.2, 0, 0.9, 15.4, 0.9, '#8a5438', true).orb(x, 22, 0, 0.9, '#f0c050')
      m.box(0, 16.2, 0, 41, 5.2, 0.8, INK, true).shine(0, 16.6, 0.1, 40, 4.4, 0.9, '#fff0cc').word('LOST AND FOUND', 0, 18.9, 0.7, 3.5, '#c0332a')
      // a bell, a stack of forms, and an umbrella with a tag on it
      m.can(12.4, 6.2, 1.2, 1.3, 0.3, INK, 1.3, 20).orb(12.4, 6.5, 1.2, 1.0, '#f0c050', 0.8).orb(12.4, 7.5, 1.2, 0.24, INK)
      m.each(6, (i) => m.box(-13 + (i % 2) * 0.2, 6.2 + i * 0.22, 1, 3, 0.2, 2.2, i % 2 ? '#fffaf0' : '#f0e2c4', true))
    })
    folk.add('keeper', 2, [0, 1.4, -4.6], Math.PI, { feel: 'busy', size: 1.35, talk: true })
    // whoever ran away at night, with an umbrella and no papers
    folk.add('snail', 6, [-9.4, 0, 8.4], 0.3, { feel: 'worried', size: 1.35, talk: true })
    folk.add('mushroom', 4, [0.6, 0, 9.6], 0.05, { feel: 'worried', size: 1.35 })
    folk.add('stilt', 9, [9.4, 0, 10.4], -0.3, { feel: 'tired', size: 1.2 })
    folk.add('fur', 3, [17.8, 0, 13], -0.6, { feel: 'curious', size: 1.3 })
    folk.add('bird', 7, [-19.4, 0, 9.6], 0.6, { feel: 'surprised', size: 1.3 })
    folk.add('toad', 12, [13.6, 0, 15.6], -0.4, { feel: 'worried', kind: 'child', size: 1.3 })
    folk.add('elf', 14, [-46, 0, -26], 0.4, { feel: 'neutral', size: 1.2, speed: 1 }); folk.add('wader', 5, [46, 0, -24], -0.5, { feel: 'annoyed', size: 1.2, speed: 1 })
    build(scene, (m) => { const bag = (x: number, z: number, w: number, h: number, c: string) => m.box(x, 0, z, w, h, 1.9, c, true).box(x - w * 0.28, 0, z + 0.98, 0.4, h, 0.1, '#f4e2b8', true).box(x + w * 0.28, 0, z + 0.98, 0.4, h, 0.1, '#f4e2b8', true).arch(x, h, z, 0.8, 0.2, INK); bag(-4.2, 11.4, 3.6, 3.2, '#c0503f'); bag(5, 12.4, 3, 2.6, '#2f9f98'); bag(-14.4, 12, 3.2, 2.6, '#e8b93f'); bag(22.6, 14, 4, 3.6, '#8a5438') })
    return { camera: lens(44, [2, 13.6, 42], [0.6, 11.6, -8]) }
  }),
  // one door after the other, all of them open, until it broke
  'age-wanting': scene({ sky: ['#2a2560', '#453078', '#6f3f88', '#a8558a', '#dc7478', '#f7a064', '#ffcf7a'], sun: '#ffd0a0', way: [-0.6, 0.5, 0.45], power: 1, over: '#d0c0ff', under: '#8a5a7a', much: 0.72, shade: 120 }, ({ scene, folk }) => {
    const high = (x: number, z: number) => 3 * Math.sin(x / 34 + 0.4) * Math.cos(z / 40) + Math.max(0, -z - 50) * 0.08
    const on = (x: number, z: number, h = 0): V => [x, high(x, z) + h, z]
    hills(scene, '#8a7ab4', high)
    ridges(scene, 8, [['#c47a94', 70, 30], ['#94609a', 48, 20], ['#6f5498', 28, 10]])
    sky(scene, (_, __, cloud) => { cloud(-170, 130, 1.8, '#f49a8a'); cloud(120, 84, 1.3, '#ffb884'); cloud(-20, 196, 1.2, '#a8608e') })
    const over: V = [168, 142, -300]
    world(scene, { at: over, r: 50, sea: '#4f86d0', land: '#f0b060', grows: 'homes' }, 7)
    const foot = on(-34, -2, 0.2)
    const rest = landing(scene, foot, { to: [over[0], over[1] + 51, over[2]], onto: { at: over, r: 50, by: -1 }, wide: 6.4, k: 1.1, steep: 0.34, on: false, lamps: false, left: [], colors: ['#8a80a8', '#a89cc0'] })
    // it doesn't get as thin out there as it would, or nobody would see what happens to it
    const broad = through(rest.line, (t) => 7 * (1 + 1.5 * t))
    hostel(scene, on(-62, -34, -0.6), 0.5, { lit: false, k: 1.15, wall: '#a898c4', upper: '#b8a4c8', tile: '#7a4a78', barn: '#8a86b8', beam: '#5a4468', blooms: false })
    // It breaks from the middle: what is left of it on both sides still stands, and in between it goes the way it lay, one piece after the other, the first ones the farthest down
    const roll = dice(21)
    const crack = (k: number): Crack => Array.from({ length: 7 }, (_, i) => ((i % 2 ? 1 : -1) * (0.35 + roll() * 0.65) + (roll() - 0.5) * 0.5) * k)
    const whole: Crack = [0, 0, 0, 0, 0, 0, 0]
    const cuts = [0.27, 0.37, 0.48, 0.6, 0.74]
    const cracks = cuts.map(() => crack(0.0085))
    const near_ = piece(scene, broad, [0, cuts[0]], [whole, cracks[0]], { steps: 160 }); void near_
    piece(scene, broad, [cuts.at(-1)!, 1], [cracks.at(-1)!, whole], { steps: 160 })
    const falls: [down: number, away: number, V][] = [[4, 2, [0.12, 0.06, -0.24]], [17, 16, [0.3, 0.14, -0.55]], [50, 34, [-0.3, -0.2, 0.45]], [34, -14, [0.25, 0.1, 0.35]]]
    falls.forEach(([down, away, turn], i) => { const g = piece(scene, broad, [cuts[i], cuts[i + 1]], [cracks[i], cracks[i + 1]], { steps: 24 }); g.position.y -= down; g.position.x += away; g.rotation.set(...turn) })
    // splinters, out of every break
    const bits = COLORS.map((c, i) => `#${new T.Color(c).lerp(new T.Color(PALE[i]), 0.4).getHexString()}`)
    cuts.forEach((t, i) => { for (let k = 0; k < 13; k++) { const [x, y, z] = broad(t + (roll() - 0.5) * 0.03, (roll() - 0.5) * 2.2, 0); const [down, r] = [((falls[i]?.[0] ?? 3) + (falls[i - 1]?.[0] ?? 3)) / 2, 0.5 + roll() * 1.3 * (1 + t)]; const g = build(scene, (m) => m.cut([[-r, -r * 0.5], [r * 0.7, -r * 0.8], [r, r * 0.3], [-r * 0.2, r * 0.7]], 0, r * 0.7, bits[Math.floor(roll() * 6)]), [x + (roll() - 0.5) * 9, y - down * roll() * 1.5 + roll() * 5, z + (roll() - 0.5) * 9]); g.rotation.set(roll() * 6, roll() * 6, roll() * 6) } })
    // one has come down already, and stands in the field
    { const g = piece(scene, (t, side, lift) => [(t - 0.5) * 19, lift - (t - 0.5) ** 2 * 5, side * 7.4], [0, 1], [crack(0.12), crack(0.12)], { steps: 14, ribs: 4 }); g.position.set(...on(78, -18, 5.6)); g.rotation.set(0.95, 0.35, 0.5) }
    rocks(scene, strew(47, 26, [64, 93], [-14, -4], high, () => true, [0.6, 2.2]), ['#7a68a4', '#9484c0', '#6a5890'])
    // what it was: every one of them open, day and night, and each one leans on it
    const doors: [x: number, z: number, k: number, turn: number, wood: string][] = [[24, 8, 1.25, -0.35, '#a8683f'], [-9, 2, 1.0, 0.25, '#8a96a8'], [9, -12, 1.0, -0.1, '#c4844a'], [40, -8, 1.05, -0.5, '#8a96a8'], [-13, -26, 1.0, 0.3, '#a8683f'], [15, -36, 1.0, 0, '#8a5438'], [32, -52, 1.0, -0.3, '#a8683f'], [-6, -56, 1.0, 0.2, '#8a96a8'], [58, -34, 1.05, -0.5, '#c4844a'], [70, -66, 1.1, -0.5, '#8a5438'], [16, -78, 1.05, 0, '#8a96a8'], [48, -88, 1.1, -0.3, '#a8683f'], [-26, -82, 1.1, 0.3, '#c4844a'], [86, -98, 1.1, -0.5, '#8a96a8']]
    doors.forEach(([x, z, k, turn, stone]) => {
      const g = build(scene, (m) => { keystone(m.arch(0, 5.3, 0, 4.2, 0.75, stone, 0, 1), [0, 5.3, 0], 4.2, stone, '#3f97ff'); for (const s of [-1, 1]) m.box(s * 3.7, 0, 0, 2.2, 3, 2.4, stone, true); m.box(0, 0, 0.6, 6.4, 0.9, 3.4, stone, true) }, on(x, z, -0.3), turn)
      g.scale.setScalar(k)
      for (const [r, c] of [[3.95, '#2f7ce8'], [3.1, '#4f9cf4'], [2.0, '#7cbcff'], [0.95, '#c8e6ff']] as const) { const o = new T.Mesh(new T.CircleGeometry(r, 44), flat(c)); o.position.set(0, 5.3, 0.1 + (4 - r) * 0.04); g.add(o) }
    })
    // it had creaked for a hundred years
    build(scene, (m) => m.box(0, 0, 0, 0.8, 7, 0.8, '#8a5438', true).box(0, 5, 0.6, 10.4, 4, 0.4, INK, true).shine(0, 5.35, 0.7, 9.7, 3.3, 0.4, '#e8d8b8').word('IT CREAKS.', 0, 7, 1, 1.9, INK, { hand: true }), on(-16.5, 13), 0.22)
    // those who had only wanted one. They look up
    const up = v([10, 60, -110])
    const a = folk.add('goblin', 14, on(14.5, 13), 0.35, { feel: 'surprised', size: 1.15, talk: true }); a.look(up)
    const b = folk.add('burrower', 6, on(4.4, 15.4), -0.2, { feel: 'worried', size: 1.15 }); b.look(up)
    const c = folk.add('lizard', 8, on(-5.6, 15), -0.3, { feel: 'surprised', size: 1.15 }); c.look(up)
    folk.add('bird', 7, on(36, 3), 0.3, { feel: 'worried', size: 1.1 }).look(up); folk.add('moth', 8, on(-4, -8), 0.1, { feel: 'surprised' }).look(up); folk.add('toad', 12, on(20, -22), -0.2, { feel: 'worried' }).look(up)
    grass(scene, strew(31, 260, [-70, 60], [-20, 34], high, (x, z) => doors.every(([a, b]) => Math.hypot(x - a, z - b) > 6) && Math.hypot(x + 34, z) > 12, [0.7, 1.4]), ['#7a68a8', '#9484c0', '#b4a0d0'])
    trees(scene, strew(33, 34, [-150, 150], [-170, -60], high, (x) => Math.abs(x - 24) > 66, [1, 1.7]), { trunk: '#5a3f58', leaf: ['#6a4a8a', '#84589a', '#b878a4'] }, 9)
    return { camera: lens(50, [4, 11.5, 48], [6, 23, -30]) }
  }),
  // they were told to go, and sat down
  'age-latch': scene({ ...DAY, sky: ['#3f8fd0', '#62acd8', '#94cadc', '#c8e2d8', '#fbeec4'], way: [-0.55, 0.62, 0.55], shade: 150 }, ({ scene, folk }) => {
    const high = (x: number, z: number) => 1.6 * Math.sin(x / 22) * Math.cos(z / 27) + Math.max(0, -z - 90) * 0.06
    const on = (x: number, z: number, h = 0): V => [x, high(x, z) + h, z]
    hills(scene, '#86c25a', high)
    ridges(scene, 31, [['#a4cfc4', 60, 24], ['#7cb894', 38, 13]])
    sunny(scene, -200, 160, 18, '#fffbe0', '#fff6c0', 3)
    sky(scene, (_, __, cloud) => { cloud(-60, 146, 1.5, '#ffffff'); cloud(96, 168, 1.1, '#ffffff'); cloud(196, 118, 1.4, '#fffaf0') })
    // they were told to go. They thought about it
    const line = [[-26, -14, 0.36, 0.12, 0.2], [6, -40, 0.1, -0.2, 0.05], [36, -66, -0.1, 0.25, 0.3], [64, -94, -0.2, 0, 0.1], [92, -124, -0.2, -0.2, 0.2], [-62, -70, 0.3, 0.3, 0.1]] as const
    const them = line.map(([x, z, t, a, d], i) => giant(scene, on(x, z, -0.4), { turn: Math.PI + t, sit: true, head: [a, d], eyes: [0.55, 1, 0.8, 0.7, 1, 0.4][i], lean: -0.04 }))
    // birds have moved in, and vines
    build(them[0].root, (m) => { m.can(0.4, 32.0, -0.8, 2.6, 1.2, '#9a7448', 3.2, 14); for (const [x, c, d] of [[-0.8, '#d8402f', -1], [1.6, '#3f7fc4', 1]] as const) m.orb(x, 34.4, -0.8, 1.2, c, 0.85).orb(x + d * 0.8, 35.7, -1.1, 0.75, c).bar([x + d * 1.4, 35.7, -1.2], [x + d * 2.1, 35.5, -1.3], 0.3, '#ffb03a').orb(x + d * 1.0, 36, -1.75, 0.16, INK) })
    build(them[1].root, (m) => { for (const [x, y, z, c] of [[-10.6, 21.6, -0.4, '#e8b93f'], [9.4, 20.9, -1, '#d8402f'], [11.4, 20.4, 0.4, '#3f7fc4']] as const) m.orb(x, y, z, 1.1, c, 0.85).orb(x - 0.7, y + 1.2, z - 0.4, 0.7, c).bar([x - 1.2, y + 1.2, z - 0.5], [x - 1.9, y + 1.0, z - 0.6], 0.28, '#ffb03a') })
    them.forEach((g, i) => { flowers(g.root, Array.from({ length: 9 }, (_, j): [number, number, number, number] => { const a = (j / 9) * Math.PI * 2 + i; return [Math.cos(a) * 5.4, 28.5, -0.6 + Math.sin(a) * 5.4, 1.6] }), ['#ffffff', '#ff7a9a', '#ffd84a']) })
    trees(scene, strew(35, 46, [-190, 190], [-210, -140], high, () => true, [1.2, 2]), { leaf: ['#4a9a5a', '#62b264', '#90cc70'] }, 18)
    const clear = (x: number, z: number) => line.every(([a, b]) => Math.hypot((x - a) / 1.2, (z - b - 9) / 1.5) > 9)
    grass(scene, strew(36, 380, [-60, 74], [-50, 32], high, clear, [0.8, 1.6]), ['#58a640', '#74bc4c', '#9cd45e'])
    flowers(scene, strew(37, 330, [-58, 70], [-54, 32], high, clear, [1.1, 2.1]), ['#ffffff', '#ffd23a', '#ff7a9a', '#b88aff', '#ff9a4a'])
    // a flag that says the other thing, and those who gave the order
    build(scene, (m) => m.bar([0, -1, 0], [0.8, 17, 0], 0.5, WOOD).cut([[0.8, 11], [11.4, 11.6], [11.4, 16.4], [0.8, 16.8]], 0, 0.2, '#c0332a').word('FORWARD', 6.1, 14.9, 0.2, 1.8, CREAM), on(23, 3), 0.14)
    folk.add('beetle', 3, on(17, 9.4), 0.55, { feel: 'surprised', size: 1.3, talk: true })
    folk.add('moth', 8, on(26.4, 11), 0.7, { feel: 'curious', size: 1.3 })
    return { camera: lens(46, [6, 9, 44], [4, 14.5, -24]) }
  }),
  // one bridge, and nobody who crosses it
  'age-apology': scene({ ...GREEN, sky: ['#3a86b8', '#5aa4c4', '#8ac4cc', '#bcdccc', '#f4e8bc', '#ffd49a'], stars: 0, disc: undefined, way: [-0.45, 0.66, 0.6], shade: 80, power: 1.05 }, ({ scene, folk }) => {
    const river = (z: number) => 5 * Math.sin(z / 24)
    const high = (x: number, z: number) => { const d = Math.abs(x - river(z)); const deep = Math.min(1, Math.max(0, (z + 38) / 16)); return deep * (d < 10 ? -6 : d < 14 ? -6 + (d - 10) * 1.5 : 0) + Math.max(0, d - 34) * 0.05 + Math.max(0, -z - 60) * 0.08 }
    const on = (x: number, z: number, h = 0): V => [x, high(x, z) + h, z]
    hills(scene, '#8cc866', high)
    ridges(scene, 24, [['#9ccdbc', 50, 20], ['#74b490', 30, 11]])
    sunny(scene, 150, 118, 20, '#fff6d0', '#ffe8a0', 3)
    sky(scene, (_, __, cloud) => { cloud(-150, 130, 1.4, '#fff6e4'); cloud(30, 160, 1.1, '#ffffff') })
    build(scene, (m) => { for (const s of [-1, 1]) m.slab([[s * 14, 0.12, -2.8], [s * 110, 0.12, -2.8], [s * 110, 0.12, 3.4], [s * 14, 0.12, 3.4]], 0.3, GRAVEL) })
    const water = new T.Mesh(new T.PlaneGeometry(60, 116).rotateX(-Math.PI / 2), lit('#4ab0d0'))
    water.position.set(0, -3.6, -24)
    water.receiveShadow = true
    scene.add(water)
    // a bridge of stone, with a hump
    const y = (x: number) => 3.4 * Math.cos((x / 15) * (Math.PI / 2))
    build(scene, (m) => {
      const n = 12
      m.each(n, (i) => { const [a, b] = [-15 + i * 2.5, -12.5 + i * 2.5]; m.slab([[a, y(a), -3.4], [b, y(b), -3.4], [b, y(b), 3.4], [a, y(a), 3.4]], 0.7, i % 2 ? '#d4ccbe' : '#c4bcae') })
      for (const z of [-3.6, 3.6]) {
        // the wall, with a round hole for the river
        const hole = Array.from({ length: 19 }, (_, i): [number, number] => { const a = Math.PI - (i / 18) * Math.PI; return [Math.cos(a) * 8.4, -4.4 + Math.sin(a) * 6.2] })
        m.cut([[-15, -4.4], ...hole, [15, -4.4], ...Array.from({ length: 13 }, (_, i): [number, number] => { const x = 15 - i * 2.5; return [x, y(x) + 2.2] })], z, 0.9, '#b8b0a4')
        m.each(12, (i) => { const [a, b] = [-15 + i * 2.5, -12.5 + i * 2.5]; m.slab([[a, y(a) + 2.6, z - 0.8], [b, y(b) + 2.6, z - 0.8], [b, y(b) + 2.6, z + 0.8], [a, y(a) + 2.6, z + 0.8]], 0.5, '#e0d8cc') })
        m.each(9, (i) => { const a = Math.PI * (0.06 + i * 0.11); m.bar([Math.cos(a) * 8.6, -4.4 + Math.sin(a) * 6.4, z + 0.5], [Math.cos(a) * 10, -4.4 + Math.sin(a) * 7.8, z + 0.5], 0.9, i % 2 ? '#d8d0c4' : '#a89f94') })
      }
      for (const s of [-1, 1]) for (const z of [-3.6, 3.6]) m.box(s * 15.6, -1, z, 2, 5.4, 2, '#c4bcae', true).orb(s * 15.6, 5.2, z, 1, '#e0d8cc')
    })
    // ducks, who go under it, and first
    build(scene, (m) => { for (const [x, z, k] of [[-3, 11, 1], [1.4, 12.6, 0.62], [3.6, 11.6, 0.62], [5.6, 12.9, 0.62]] as const) m.orb(x, -3.2, z, 1.2 * k, k > 0.9 ? '#fffaf0' : '#ffd84a', 0.66, 1.0).orb(x - 0.9 * k, -2.1 - (1 - k) * 0.6, z, 0.62 * k, k > 0.9 ? '#fffaf0' : '#ffd84a').bar([x - 1.4 * k, -2.2 - (1 - k) * 0.6, z], [x - 2.0 * k, -2.3 - (1 - k) * 0.6, z], 0.3 * k, '#ff9838') })
    const polite: Feeling[] = ['happy', 'worried', 'neutral', 'tired', 'bored', 'happy']
    row(7, (i) => { folk.add(EARLY[i * 3 % 20], i * 9 + 1, on(-19 - i * 5.2, (i % 2) * 2.4 - 0.8, 0.2), -Math.PI / 2 - 0.55, { feel: polite[i % 6], talk: i === 0, size: 1.2 }); folk.add(EARLY[(i * 3 + 8) % 20], i * 7 + 4, on(19 + i * 5.2, (i % 2) * 2.4 - 0.8, 0.2), Math.PI / 2 + 0.55, { feel: polite[(i + 1) % 6], talk: i === 1, size: 1.2 }) })
    // somebody has brought a tent by now
    build(scene, (m) => m.slab([[-5, 0, 5], [5, 0, 5], [5, 7.6, 0], [-5, 7.6, 0]], 0.3, '#e88a4a').slab([[-5, 7.6, 0], [5, 7.6, 0], [5, 0, -5], [-5, 0, -5]], 0.3, '#d8703a').cut([[-4.4, 0], [4.4, 0], [0, 6.8]], 0, 0.1, '#8a4438'), on(39, -16), 0.5)
    build(scene, (m) => m.each(4, (i) => { const a = i * 0.8; m.bar([Math.cos(a) * 1.6, 0.3, Math.sin(a) * 1.6], [-Math.cos(a) * 1.6, 0.5, -Math.sin(a) * 1.6], 0.5, '#7a4a34') }).glow(0, 1.6, 0, 0.9, '#ffb04a', 1.5), on(28, -11))
    // willows, down to the water
    const willow = (x: number, z: number, k: number, seed: number) => soft(scene, (c) => { const [a, b, d] = on(x, z, -0.6); const roll = dice(seed); c.add(worm([[a, b, d], [a + 0.6 * k, b + 6 * k, d], [a, b + 11 * k, d]], [1.3 * k, 0.9 * k, 0.6 * k], { sides: 10, steps: 6 }), paint('#7a5a44')).add([blob(a, b + 12.4 * k, d, 4.6 * k, 0.7)], paint('#6aa84e')); for (let i = 0; i < 26; i++) { const q = (i / 26) * Math.PI * 2; const w = (4.4 + roll() * 1.2) * k; const l = (6 + roll() * 3.4) * k; const p = [a + Math.cos(q) * w, d + Math.sin(q) * w]; c.add(worm([[a + Math.cos(q) * w * 0.55, b + 13.8 * k, d + Math.sin(q) * w * 0.55], [p[0], b + 12 * k, p[1]], [p[0] + Math.cos(q) * 0.7 * k, b + 13 * k - l, p[1] + Math.sin(q) * 0.7 * k]], [0.8 * k, 0.75 * k, 0.24 * k], { sides: 8, steps: 8 }), paint(['#7cba52', '#92cc5e', '#68a848'][i % 3])) } })
    willow(-22, -22, 1.25, 3); willow(21, -32, 1.35, 4); willow(-46, -40, 1.4, 5)
    trees(scene, strew(25, 40, [-170, 170], [-170, -80], high, (x, z) => Math.abs(x - river(z)) > 18, [1.1, 1.9]), { leaf: ['#4f9a5a', '#68b064', '#98cc74'] }, 19)
    grass(scene, strew(26, 260, [-60, 60], [-26, 26], high, (x, z) => Math.abs(x - river(z)) > 13.5 && Math.abs(z) > 4.4, [0.8, 1.5]), ['#5aa644', '#74bc50', '#9cd464'])
    flowers(scene, strew(27, 90, [-54, 54], [-22, 24], high, (x, z) => Math.abs(x - river(z)) > 15 && Math.abs(z) > 5, [1, 1.7]), ['#ffffff', '#ffd84a', '#ff8aa4'])
    return { camera: lens(38, [0, 11, 47], [0, 6.4, 0]) }
  }),
  // nobody came by any more
  'age-hush': scene({ sky: ['#4f7a86', '#6a949a', '#8cb0aa', '#b0c8b6', '#d4dcc0'], sun: '#fbf4d0', way: [0.55, 0.7, 0.4], power: 0.85, over: '#dfeee8', under: '#6f8462', much: 0.8, shade: 80 }, ({ scene }) => {
    const high = (x: number, z: number) => 2.2 * Math.sin(x / 26) * Math.cos(z / 30) + Math.max(0, -z - 40) * 0.08
    const on = (x: number, z: number, h = 0): V => [x, high(x, z) + h, z]
    hills(scene, '#86a862', high, [[8, 60], [5, 30], [1, 6], [0, -4]], '#b4ba8a', 2)
    ridges(scene, 28, [['#a4beb4', 70, 24], ['#8caca0', 46, 16], ['#769a88', 26, 9]])
    trees(scene, strew(29, 44, [-120, 120], [-120, -46], high, () => true, [1.2, 2.1]), { trunk: '#5a6a60', leaf: ['#6f9a82', '#7fa88c', '#98bc9a'] }, 21)
    const roll = dice(12)
    row(3, (i) => { const o = new T.Mesh(new T.PlaneGeometry(900, 20 + i * 14), flat('#dfe6d4', 0.36)); o.position.set(0, 7 + i * 5, -26 - i * 34); o.renderOrder = 3 - i; scene.add(o) })
    const at = on(0, -6, -1.4)
    build(scene, (m) => {
      // blocks, some of them cracked, and at the top a housing with nothing in it
      const [cy, r] = [12.4, 11]
      m.each(17, (i) => { const [a, b] = [(-0.14 + i * 0.0753) * Math.PI, (-0.14 + (i + 0.94) * 0.0753) * Math.PI]; const p = (q: number, d: number): [number, number] => [Math.cos(q) * d, cy + Math.sin(q) * d]; m.cut([p(a, r - 1.4), p(a, r + 1.4), p(b, r + 1.4), p(b, r - 1.4)], 0, 2.8, ['#8a9084', '#7c8478', '#969c8e'][i % 3]) })
      keystone(m, [0, cy, 0], r + 0.6, '#8a9084', null)
      for (const s of [-1, 1]) m.box(s * 10.6, -1, 0, 5.4, 9.4, 5.4, '#7c8478', true).box(s * 10.6, 8.4, 0, 6.2, 1.1, 6.2, '#969c8e', true)
      m.box(0, -0.6, 0, 18, 1.8, 6.4, '#8a9084', true).box(0, -0.6, 4.4, 14, 0.9, 3, '#969c8e', true)
      // a board that nobody has read for a while
      m.box(-19, 0, 5, 0.6, 7, 0.6, DARKWOOD, true).box(-19, 4.6, 5.4, 7.4, 3.4, 0.4, '#c4b894', true).word('BACK LATER', -19, 6.3, 5.7, 1.2, INK, { hand: true })
      m.lamp(-13.6, 8, 11, WARM, false)
      // the bench that people waited on
      m.box(17, 2.4, 6, 9, 0.6, 3, '#9a8464', true).box(17, 4, 4.6, 9, 1.1, 0.4, '#9a8464', true).box(17, 5.6, 4.6, 9, 1.1, 0.4, '#9a8464', true); for (const x of [13.4, 20.6]) m.box(x, 0, 6, 0.6, 2.4, 2.6, DARKWOOD, true).box(x, 2.4, 4.5, 0.6, 4.6, 0.5, DARKWOOD, true)
    }, at, 0.1)
    // moss on whatever looks up, ivy, a nest and somebody in it, and a letter on the bench
    soft(scene, (c) => {
      const moss = ['#6f9a3e', '#86b44a', '#5a8638'].map(paint)
      for (let i = 0; i < 40; i++) { const a = (0.08 + (i / 39) * 0.84) * Math.PI; if (Math.abs(a - Math.PI / 2) < 0.24) continue; const k = 0.8 + roll() * 0.9; c.add([blob(Math.cos(a) * 12.5, 12.4 + Math.sin(a) * 12.5, (roll() - 0.5) * 2, k, 0.55)], moss[i % 3]) }
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) c.add([blob(s * 10.6 + (roll() - 0.5) * 5.6, 9.6, (roll() - 0.5) * 5, 1 + roll() * 0.6, 0.45)], moss[i % 3])
      for (let v_ = 0; v_ < 9; v_++) { const a = [0.14, 0.2, 0.27, 0.34, 0.63, 0.7, 0.78, 0.84, 0.9][v_] * Math.PI; const [x, y] = [Math.cos(a) * 11, 12.4 + Math.sin(a) * 11]; const l = 3 + (v_ * 5 % 4) * 1.6; c.add(worm([[x, y, 1.6], [x + 0.5, y - l * 0.5, 1.9], [x - 0.2, y - l, 1.7]], [0.16, 0.13, 0.06], { sides: 6, steps: 8 }), moss[2]); for (let i = 0; i < l * 1.6; i++) c.add([new T.SphereGeometry(0.44, 9, 7).scale(1, 1.2, 0.4).rotateZ(i % 2 ? 0.7 : -0.7).translate(x + (i % 2 ? 0.5 : -0.4), y - 0.6 - i * 0.6, 1.9)], moss[i % 2]) }
      const n: V = [0.3, 26.7, 0]
      for (let i = 0; i < 22; i++) { const a = i * 0.7; c.add(worm([[n[0] + Math.cos(a) * 2.2, n[1] + 0.2 + (i % 4) * 0.3, n[2] + Math.sin(a) * 1.8], [n[0] + Math.cos(a + 0.6) * 2.7, n[1] + 0.5 + (i % 3) * 0.3, n[2] + Math.sin(a + 0.6) * 2.2], [n[0] + Math.cos(a + 1.2) * 2.3, n[1] + 0.3 + (i % 5) * 0.25, n[2] + Math.sin(a + 1.2) * 1.8]], [0.14, 0.18, 0.1], { sides: 5, steps: 6 }), paint(i % 2 ? '#9a7448' : '#b48c58')) }
      const red = paint('#e0683a')
      c.add([blob(0, 28.8, 0, 1.7, 0.84)], red).add([blob(1.3, 30.4, 0.3, 1.05)], red).add([blob(1.0, 28.6, 0.7, 1.15, 0.85)], paint('#ffd9a8')).add(worm([[-1.3, 28.9, 0], [-3.2, 29.9, 0]], [0.6, 0.3], { sides: 8, steps: 4, flat: 0.5 }), paint('#b84a2c')).add([new T.ConeGeometry(0.3, 1, 8).rotateZ(-Math.PI / 2).translate(2.7, 30.4, 0.4)], paint('#ffc83a')).add([blob(1.75, 30.75, 1.15, 0.2)], paint(INK))
      for (let i = 0; i < 7; i++) c.add([blob(14 + i * 0.95, 3.0, 5.4 + (i % 2) * 0.8, 0.7, 0.4)], moss[i % 3])
    }, at)
    build(scene, (m) => m.box(18.6, 3.05, 6.4, 1.9, 0.08, 1.3, '#fffaf0', true).box(18.6, 3.14, 6.4, 0.5, 0.06, 0.5, RED, true), at, 0.1)
    grass(scene, strew(63, 520, [-52, 52], [-16, 30], high, (x, z) => Math.abs(x - 4) > 2.6 || z < -2, [1.1, 2.6]), ['#6f9a4a', '#86ae54', '#a4c468'])
    flowers(scene, strew(64, 70, [-46, 46], [-10, 28], high, (x) => Math.abs(x - 4) > 4, [1.2, 2.2]), ['#ffffff', '#c8b4f0', '#ffe48a'], '#5a8a4a')
    rocks(scene, strew(65, 16, [-44, 44], [-8, 26], high, (x) => Math.abs(x - 4) > 6, [0.6, 1.8]), ['#a4aa9a', '#8f9788'])
    return { camera: lens(43, [3, 8, 41], [1, 13.2, -8]), who: [] }
  }),
  // from Mars, where nobody lives anymore, through one telescope. Nobody down there knows, and nobody ever will
  'age-tours': scene({ sky: ['#2a1c44', '#46284f', '#7a3c58', '#b45a54', '#e08a5c', '#f6b87c'], sun: '#ffe8cc', way: [-0.6, 0.62, 0.55], power: 1.1, over: '#ffccc0', under: '#6e3a4c', much: 0.66, stars: 160, shade: 150 }, ({ scene, folk }) => {
    const high = (x: number, z: number) => 1.6 * Math.sin(x / 23 + 0.4) * Math.cos(z / 26) + Math.max(0, -z - 26) * -0.16
    const on = (x: number, z: number, h = 0): V => [x, high(x, z) + h, z]
    hills(scene, '#d2703f', high)
    // craters, each with a rim
    soft(scene, (c) => { for (const [x, z, q] of [[-30, -12, 5], [20, -20, 7], [36, 2, 4.4], [-46, 8, 6], [-14, -30, 8], [4, 20, 3.4], [52, -22, 9]] as const) c.add([new T.TorusGeometry(q, q * 0.17, 10, 40).rotateX(Math.PI / 2).scale(1, 0.62, 1).translate(...on(x, z, 0.1))], paint('#de8450')).add([new T.CylinderGeometry(q * 0.94, q * 0.94, 0.1, 36).translate(...on(x, z, 0.25))], paint('#a8502f')) })
    rocks(scene, strew(71, 40, [-60, 60], [-26, 28], high, () => true, [0.4, 1.5]), ['#a84e30', '#c06a42'])
    // next door: a small blue star, and nobody has ever been introduced
    next_door(scene, -20, 118, 3.4)
    // the old landing, with what is left of the bridge, and the inn of those who used to live here
    landing(scene, on(-24, -40, 0.2), { to: [-150, 230, -390], strip: 'pale', wide: 4.6, k: 1.1, swing: 14, steep: 0.4, on: false, lamps: false, left: [[0, 0.3], [0.5, 0.6], [0.72, 0.8]], colors: ['#a8644c', '#c47a58'] })
    hostel(scene, on(-52, -34, -1.4), 0.5, { k: 1.05, smokes: false, blooms: false, wall: '#e8c4a0', upper: '#d8a078', tile: '#a85a44', barn: '#b88a70', beam: '#6a4034' })
    // the railing: this is as far as it goes
    build(scene, (m) => m.each(15, (i) => { const x = -42 + i * 6; const [, y] = on(x, -4); m.box(x, y - 0.6, -4, 0.7, 5, 0.7, '#d8a03f', true).orb(x, y + 4.7, -4, 0.6, '#f0c050'); if (i < 14) { const [, w] = on(x + 6, -4); m.bar([x, y + 3.8, -4], [x + 6, w + 3.8, -4], 0.42, '#f0c050').bar([x, y + 2, -4], [x + 6, w + 2, -4], 0.3, '#d8a03f') } }))
    // the bench, a piece of the bridge that has come down behind it, and the terrace of the inn
    build(scene, (m) => { m.box(0, 2.2, 0, 8, 0.6, 2.8, '#c0584a', true).box(0, 4, 1.3, 8, 1.2, 0.4, '#c0584a', true).box(0, 5.6, 1.3, 8, 1.2, 0.4, '#c0584a', true); for (const x of [-3.2, 3.2]) m.box(x, 0, 0, 0.6, 2.2, 2.4, INK, true).box(x, 2.2, 1.4, 0.6, 4.6, 0.5, INK, true) }, on(-33, 7), 0.5)
    build(scene, (m) => m.slab([[-3, 0, 0], [3, 0, 0], [2.2, 10, -1.4], [-1.4, 12, -1.8]], 1.1, '#e8705a'), on(-43, 1, -1), 0.4)
    // everybody got the same hat
    const guests: T.Object3D[] = []
    ;([['mono', -20.5, 3.4, 5, 0.06], ['toad', -12.6, 2.4, 16, -0.2], ['squid', 11.4, 3.0, 27, 0.24], ['moth', 18.4, 2.6, 38, 0.5], ['chins', -27, 2.0, 49, 0.2]] as const).forEach(([who, x, z, seed, turn], i) => {
      const o = folk.add(who, seed, on(x, z, 0.1), turn, { feel: (['curious', 'happy', 'surprised', 'happy', 'curious'] as const)[i], size: 1.3, talk: i === 1 })
      guests.push(o.root, build(o.root, (m) => { const y = o.high / 1.3 - 0.7; m.can(0, y, 0.1, 2.1, 0.26, '#f4e2b8', 2.0, 22).can(0, y + 0.26, 0.1, 1.3, 1.0, '#fff0cc', 1.05, 18).can(0, y + 0.26, 0.1, 1.36, 0.36, '#d8402f', 1.34, 18) }))
    })
    // one telescope for all of them
    const [tx, tz] = [1.2, -1.2]
    const [, ty] = on(tx, tz)
    build(scene, (m) => { for (const [a, b] of [[-2, 1.4], [2, 1.4], [0, -2]] as const) m.bar([tx, ty + 6, tz], [tx + a, ty - 0.3, tz + b], 0.34, '#8a5438'); m.orb(tx, ty + 6.2, tz, 0.7, INK).bar([tx + 0.3, ty + 5.6, tz + 2.9], [tx - 0.3, ty + 7.0, tz - 2.4], 1.4, '#c0332a').bar([tx - 0.28, ty + 6.95, tz - 2.2], [tx - 0.6, ty + 7.8, tz - 5.2], 1.9, '#e8b93f').bar([tx + 0.38, ty + 5.4, tz + 3.8], [tx + 0.28, ty + 5.62, tz + 2.8], 0.9, '#e8b93f') })
    guests.push(folk.add('lopside', 60, on(1.7, 4.4, 0.1), 0.05, { feel: 'happy', size: 1.25 }).root)
    build(scene, (m) => { const [x, y, z] = on(26, 4); m.box(x, y - 0.6, z, 0.6, 5.6, 0.6, '#8a5438', true).box(x, y + 3.6, z + 0.4, 10, 5.2, 0.4, INK, true).shine(x, y + 3.95, z + 0.5, 9.4, 4.5, 0.4, '#f4e4c0').word('LOOK.', x, y + 7.2, z + 0.8, 1.9, RED).word('DON’T SPEAK.', x, y + 5.0, z + 0.8, 1.5, INK) })
    // what one sees through it. Seen from above, and everybody down there did it by themselves
    const view = new T.Group()
    const LENS: V = [47, 41, -88]
    view.position.set(...LENS)
    view.rotation.set(0.72, -0.2, 0, 'YXZ')
    view.scale.setScalar(0.27)
    scene.add(view)
    const ground = new T.Mesh(new T.CircleGeometry(95, 72).rotateX(-Math.PI / 2).scale(1, 1, 1.5), lit('#f0cc8c'))
    ground.receiveShadow = true
    view.add(ground)
    // the river, green on both sides
    const strip = (x0: number, x1: number, color: string, y: number) => { const at = (x: number) => 150 * Math.sqrt(Math.max(0, 1 - (x / 100) ** 2)) * 0.995; const p = Array.from({ length: 13 }, (_, i) => x0 + ((x1 - x0) * i) / 12); const o = new T.Mesh(new T.ShapeGeometry(new T.Shape([...p.map((x) => new T.Vector2(x, at(x))), ...p.reverse().map((x) => new T.Vector2(x, -at(x)))])).rotateX(-Math.PI / 2), lit(color)); o.position.y = y; o.receiveShadow = true; view.add(o) }
    strip(-98, -52, '#7ab85a', 0.4); strip(-90, -68, '#3fa4c4', 0.8)
    const work = new T.Group()
    work.position.set(4, 0, 176)
    view.add(work)
    const palm = (x: number, z: number, k: number) => soft(view, (c) => { c.add(worm([[x, 0, z], [x + k, 6 * k, z], [x + 0.4 * k, 11 * k, z]], [0.8 * k, 0.6 * k, 0.5 * k], { sides: 8, steps: 8 }), paint('#9a6a44')); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; c.add(worm([[x + 0.4 * k, 11 * k, z], [x + (0.4 + Math.cos(a) * 2.4) * k, 12.4 * k, z + Math.sin(a) * 2.4 * k], [x + (0.4 + Math.cos(a) * 4.8) * k, 9.6 * k, z + Math.sin(a) * 4.8 * k]], [0.3 * k, 0.9 * k, 0.1 * k], { sides: 7, flat: 0.25, steps: 8 }), paint(i % 2 ? '#3f8f4a' : '#5aae52')) } })
    row(7, (i) => palm(-58 + (i % 2) * 5, -70 + i * 22, 1.35 + (i % 3) * 0.2))
    const roll = dice(17)
    build(work, (m) => {
      m.each(11, (i) => {
        const w = 132 - i * 8
        m.box(18, i * 4, -250, w, 4, w, i % 2 ? '#e0b26a' : '#e8bd76', true)
        m.each(Math.floor(w / 9), (j) => { const x = 18 - w / 2 + 4.5 + j * 9 + (i % 2) * 3; if (x < 18 + w / 2 - 2) m.box(x, i * 4 + 0.2, -250 + w / 2 + 0.05, 0.3, 3.6, 0.3, '#b98648', true) })
      })
      m.each(4, (i) => m.box(-3 + i * 9, 44, -236 - (i % 2) * 7, 7.6, 4, 7, '#f2d49a', true))
      // the ramp, straight up the front
      m.slab([[29, 44, -226], [43, 44, -226], [66, 0, -112], [42, 0, -112]], 3, '#d49a58')
    })
    const skins = ['#8a5638', '#b9825a', '#74462e', '#a86c46', '#c8986c']
    const worker = (c: Parameters<Parameters<typeof soft>[1]>[0], x: number, y: number, z: number, n: number, lean = 0, k = 1.25) => { const [skin, cloth] = [paint(skins[n % 5]), paint(['#fff8e8', '#fff2d4', '#4aa8b8', '#fff8e8', '#e8b93f'][n % 5])]; const p = (a: number, b: number, d = 0): V => [x + (a + b * lean * 0.16) * k, y + b * k, z + d * k]; for (const s of [-1, 1]) c.add(worm([p(s * 0.5 - lean * 0.5 * s, 0), p(s * 0.4, 2.4)], [0.3 * k, 0.36 * k], { sides: 6, steps: 2 }), skin).add(worm([p(0, 4.6, s * 0.7), p(1.2 * Math.sign(lean || 1), 3.7, s * 0.6), p(2.2 * Math.sign(lean || 1), 3.6, s * 0.3)], [0.24 * k, 0.2 * k, 0.2 * k], { sides: 6, steps: 3 }), skin); c.add([new T.CylinderGeometry(0.6 * k, 0.85 * k, 1.5 * k, 9).translate(...p(0, 2.5))], cloth).add([new T.SphereGeometry(0.78 * k, 12, 9).scale(1, 1.25, 0.75).translate(...p(0, 4.1))], skin).add([new T.SphereGeometry(0.62 * k, 12, 9).translate(...p(0, 6.0))], skin).add([new T.SphereGeometry(0.66 * k, 12, 6, 0, Math.PI * 2, 0, 1.5).translate(...p(0, 6.1))], paint('#2b1f28')) }
    const up = (t: number): V => [54 - t * 18, t * 44, -112 - t * 114]
    soft(work, (c) => {
      // two teams on the ramp, one on the sand, and a few who carry water, count, and have lunch
      for (const [t0, n] of [[0.16, 14], [0.6, 12]] as const) for (let i = 0; i < n; i++) { const [x, y, z] = up(t0 + 0.05 + Math.floor(i / 2) * 0.022); worker(c, x + (i % 2 ? 3 : -3), y, z, i, 0) }
      for (let i = 0; i < 16; i++) worker(c, 14 - Math.floor(i / 2) * 5, 0, -96 + (i % 2 ? 2.6 : -2.6), i + 3, -2.2, 2)
      for (let i = 0; i < 22; i++) worker(c, -34 + roll() * 96, 0, -84 - roll() * 52, i, roll() < 0.5 ? 0.6 : -0.6, 1.8)
      for (let i = 0; i < 9; i++) worker(c, -5 + i * 5.4, 44, -227 + (i % 2) * 2, i + 1, i % 2 ? 0.5 : -0.5)
    })
    build(work, (m) => { for (const t of [0.16, 0.6]) { const [x, y, z] = up(t); m.box(x, y + 1, z, 9, 6, 8, '#f6dca8', true).box(x, y, z, 10, 1.1, 10, '#8a5438', true) } m.box(26, 1.2, -96, 12, 7.6, 8, '#f6dca8', true).box(26, 0, -96, 15, 1.2, 7, '#8a5438', true); for (const z of [-98, -94]) m.bar([20, 4, z], [-24, 4.6, z], 0.3, '#8a5438') })
    // the lens itself
    const rim = new T.Group(); rim.position.set(...LENS); scene.add(rim)
    build(rim, (m) => m.arch(0, 0, 0, 28.4, 2.6, INK, 0, 1).arch(0, 0, 2.2, 28.4, 1.6, '#e8b93f', 0, 1))
    const behind = new T.Mesh(new T.CircleGeometry(37.6, 72), lit('#f0cc8c')); behind.position.z = -34; rim.add(behind)
    const camera = lens(46, [2, 12, 42], [3, 14.5, -20])
    rim.lookAt(camera.position)
    // and from the telescope to it, small to large
    near(scene, (m) => m.each(5, (_, k) => m.orb(tx - 0.4 + (k + 0.12) * 14, ty + 8.6 + k * 11, tz - 7 - k * 34, 0.5 + k * 1.5, '#e8b93f')))
    return { camera, who: guests }
  }),
  // a house, carried like somebody important, with breakfast in it
  'age-thin': scene({ ...DAY, sky: ['#4a5fae', '#7a72b8', '#b885b4', '#e89a96', '#f8b878', '#ffd98a'], sun: '#ffdca0', over: '#e4d4ff', under: '#8a6a6a', way: [-0.75, 0.42, 0.5], shade: 130, power: 1.05 }, ({ scene, folk }) => {
    // the ground is cut open in front, so that one sees why
    const EDGE = 13
    const SLOPE = 0.07
    const slope = (x: number) => 9 + x * SLOPE + 0.5 * Math.sin(x / 11)
    const on = (x: number, z: number, h = 0): V => [x, slope(x) + Math.max(0, -z - 20) * 0.2 + Math.max(0, -z - 30) * 0.05 * Math.sin(x / 19 + z / 26) + h, z]
    const land = new T.PlaneGeometry(900, 500, 220, 90).rotateX(-Math.PI / 2).translate(0, 0, EDGE - 250)
    const q = land.getAttribute('position')
    for (let i = 0; i < q.count; i++) q.setY(i, on(q.getX(i), q.getZ(i))[1])
    land.computeVertexNormals()
    const soil = new T.Mesh(land, lit('#7a9a4c')); soil.receiveShadow = true; scene.add(soil)
    sky(scene, (disc, _, cloud) => { disc(120, 122, 74, '#fff0b0', 0.35); disc(120, 122, 46, '#fff6d0'); for (const [x, y, k, c] of [[-120, 190, 3.4, '#ffd8b8'], [90, 215, 4.4, '#f8c0b0'], [250, 170, 3.2, '#ffd8b8'], [-20, 240, 3, '#e0a8c0']] as const) cloud(x, y, k, c) })
    // the road that all of them come down, from over the hill
    const ROAD: [number, number][] = [[-110, 6], [-60, 5], [-20, 4], [20, 3], [48, 0], [66, -14], [54, -34], [18, -44], [-26, -48], [-52, -64], [-34, -88], [16, -100], [58, -118], [50, -146], [0, -170]]
    const road = new T.CatmullRomCurve3(ROAD.map(([x, z]) => v([x, 0, z])), false, 'centripetal').getPoints(260)
    for (const [wide, color, up] of [[6.4, '#5f7a3e', 0.12], [5.4, '#e8bc84', 0.2]] as const) {
      const p: number[] = []
      const mid = (i: number, s: number) => { const [a, b] = [road[Math.max(0, i - 1)]!, road[Math.min(road.length - 1, i + 1)]!]; const d = b.clone().sub(a).normalize(); const q = road[i]!; return on(q.x - d.z * s * wide, q.z + d.x * s * wide, up) }
      for (let i = 0; i < road.length - 1; i++) for (let k = -3; k < 3; k++) { const [a, b, c, d] = [mid(i, k / 3), mid(i, (k + 1) / 3), mid(i + 1, k / 3), mid(i + 1, (k + 1) / 3)]; p.push(...a, ...c, ...b, ...b, ...c, ...d) }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals()
      const o = new T.Mesh(g, lit(color)); o.receiveShadow = true; scene.add(o)
    }
    const wall = (from: (x: number) => number, to: (x: number) => number, color: string, z = EDGE) => { const p = Array.from({ length: 91 }, (_, i) => -90 + i * 2); const o = new T.Mesh(new T.ShapeGeometry(new T.Shape([...p.map((x) => new T.Vector2(x, from(x))), ...p.reverse().map((x) => new T.Vector2(x, to(x)))])), lit(color)); o.position.z = z; scene.add(o) }
    wall(slope, (x) => slope(x) - 1.3, '#5f8a3c', EDGE + 0.1)
    // one layer of earth on the other, each with its own stones
    const lay = [1.3, 4.4, 10.2, 15.4, 60].map((d, i) => (x: number) => slope(x) - d + (i ? 0.7 * Math.sin(x / (5 + i) + i * 2) : 0))
    ;['#7a4a3c', '#9a5c42', '#b87850', '#8a5048'].forEach((c, i) => wall(lay[i]!, lay[i + 1]!, c, EDGE - i * 0.01))
    { const roll = dice(91); build(scene, (m) => { for (let i = 0; i < 90; i++) { const [x, d] = [-62 + roll() * 124, 13.4 + roll() * 8]; m.orb(x, slope(x) - d, EDGE, 0.24 + roll() * 0.5, ['#c89a78', '#6a4040', '#d8b08c'][i % 3]!) } for (let i = 0; i < 26; i++) { const x = -60 + i * 4.7; const r = roll() * 1.6; m.bar([x, slope(x) - 1.1, EDGE + 0.12], [x + r - 0.8, slope(x) - 2.2 - r, EDGE + 0.12], 0.16, '#5a3a32') } }) }
    /** One cellar: a room, what somebody put away in it, and the ladder up to its hatch. */
    const cellar = (x: number, w: number, color: string, fill: (m: Parameters<Parameters<typeof build>[1]>[0], f: number) => void, hatch = true) => {
      const [h, down] = [8.4, 11]
      const y = slope(x) - down
      const back = EDGE + 0.2
      build(scene, (m) => {
        m.box(x, y - 0.5, back, w + 1.2, h + 1, 0.2, INK, true).box(x, y, back + 0.15, w, h, 0.2, color, true)
        m.bar([x, y + h, back + 0.4], [x, y + h - 1, back + 0.4], 0.16, INK).shine(x, y + h - 2.2, back + 0.4, 1.4, 1.2, 0.3, WARM)
        if (!hatch) return
        const [l, top] = [x + w / 2 - 2, slope(x + w / 2 - 2)]
        // the way up goes through the earth, and ends in a hatch that stands open
        m.box(l, y + h - 0.1, back, 2.6, top - y - h + 0.1, 0.24, INK, true)
        for (const s of [-0.8, 0.8]) m.bar([l + s, y, back + 0.6], [l + s, top + 0.5, back + 0.6], 0.26, WOOD)
        m.each(Math.floor((top - y) / 1.3), (i) => m.bar([l - 0.8, y + 0.9 + i * 1.3, back + 0.6], [l + 0.8, y + 0.9 + i * 1.3, back + 0.6], 0.22, WOOD))
        m.slab([[l + 1.4, top + 0.1, back - 3], [l + 1.4, top + 0.1, back], [l + 2.4, top + 2.8, back], [l + 2.4, top + 2.8, back - 3]], 0.3, '#8a5438')
      }).position.z = 0
      build(scene, (m) => fill(m, EDGE + 0.8), [x, y, 0])
    }
    const jar = (m: Parameters<Parameters<typeof build>[1]>[0], x: number, y: number, z: number, c: string) => m.can(x, y, z, 0.62, 1.2, c, 0.62, 12).can(x, y + 1.2, z, 0.5, 0.3, '#fff6e0', 0.5, 12)
    cellar(-13.2, 14, '#7fc0b4', (m, f) => { for (const y of [1.4, 4.2]) m.box(-1.6, y, f, 9, 0.35, 1.3, WOOD, true).each(5, (i) => jar(m, -5 + i * 1.7, y + 0.35, f, ['#d8402f', '#f0a030', '#7a56c0', '#5aa84a', '#e8506a'][(i + (y > 2 ? 2 : 0)) % 5])) })
    cellar(4, 14.4, '#f0b066', (m, f) => { m.box(-1.8, 0.8, f, 8.6, 0.5, 1.4, WOOD, true).box(-1.8, 1.3, f, 8.4, 0.9, 1.4, '#fff6e0', true).box(-0.6, 1.4, f + 0.1, 6, 1, 1.4, '#4aa0b8', true).box(-5, 2, f, 1.6, 0.7, 1.2, '#ffffff', true).box(-6.2, 0, f, 0.4, 3.6, 1.4, WOOD, true).box(2.6, 0, f, 0.4, 2.6, 1.4, WOOD, true).box(-1.6, 5, f, 3, 2, 0.2, '#fff6e0', true).orb(-1.6, 5.9, f + 0.1, 0.6, '#e8506a', 1) })
    cellar(21.4, 14, '#e08a86', (m, f) => { m.each(3, (i) => m.box(-5 + i * 2.7, 0, f, 2.4, 2.4, 1.6, '#c98a54', true).box(-5 + i * 2.7, 1, f + 0.82, 2.4, 0.3, 0.1, '#8a5438', true)).box(-3.6, 2.4, f, 2.4, 2.4, 1.6, '#a8683f', true).can(1.9, 0, f, 1, 2.6, '#8a5438', 1, 14) })
    cellar(38.6, 14, '#a894d0', (m, f) => { m.box(-2, 2.6, f, 7, 0.5, 1.5, WOOD, true).box(-5, 0, f, 0.4, 2.6, 1, WOOD, true).box(1, 0, f, 0.4, 2.6, 1, WOOD, true).can(-2, 3.1, f, 0.8, 1.2, '#d8402f', 1.1, 16) })
    // and one that gave way: the house over it went down with its corner
    cellar(-31.4, 16, '#e8d08a', (m, f) => m.each(3, (i) => m.can(-6 + i * 2, 0, f, 0.9, 2.2, '#8a5438', 0.9, 12)), false)
    { const y = slope(-31.4); const g = new T.Shape([[-10.6, 0.3], [-8.6, -1.8], [-9.2, -2.8], [-7, -3.4], [3, -3.4], [4.4, -2.4], [6.4, -1.8], [7.4, 0.3]].map(([a, b]) => new T.Vector2(a, b))); const o = new T.Mesh(new T.ShapeGeometry(g), lit('#4a2c34')); o.position.set(-31.4, y, EDGE + 0.45); scene.add(o) }
    { const g = build(scene, (m) => cottage(m, '#f8d8a0', '#3f8f98'), on(-33.4, 9.6, -4.6)); g.rotation.set(0.04, 0.12, -0.3); g.scale.setScalar(1.06) }
    soft(scene, (c) => { const roll = dice(4); for (let i = 0; i < 17; i++) { const r = 0.5 + roll() * 0.9; c.add([new T.DodecahedronGeometry(r, 0).translate(-41 + i * 1.12, slope(-31) - 10.6 + r * 0.6 + Math.max(0, 1.8 - Math.abs(i - 10) * 0.4) * roll(), EDGE + 2 + roll() * 1.6)], paint(['#7a4e38', '#9a6844', '#86c060'][i % 3])) } })
    ridges(scene, 27, [['#c088a8', 84, 26], ['#9a78a0', 62, 18]])
    trees(scene, [[-47, -22, 1.2], [36, -20, 1], [-66, -34, 1.3], [-6, -62, 1], [84, -30, 1.4], [-76, -78, 1.2], [36, -72, 1.1], [-14, -118, 1.2], [84, -92, 1.3], [-60, -112, 1.2], [30, -136, 1.2], [92, -140, 1.3], [-92, -140, 1.4]].map(([x, z, k]) => [...on(x, z), k] as [number, number, number, number]), { leaf: ['#8a4a3c', '#d8743c', '#f8b850'] }, 26)
    grass(scene, strew(72, 150, [-22, 52], [-22, 11], (x, z) => on(x, z)[1], (_, z) => Math.abs(z - 4) > 6.6, [0.6, 1.1]), ['#5f8a3c', '#86a848', '#c0c060'])
    flowers(scene, strew(73, 60, [-20, 50], [-18, 11], (x, z) => on(x, z)[1], (_, z) => Math.abs(z - 4) > 6.8, [0.7, 1.1]), ['#ffffff', '#ffd84a', '#ff8fae'])
    // Two of them, and two poles. Whoever goes downhill holds it higher, so that nothing on the table slides
    const insides: ReturnType<typeof cast>[] = []
    const carry = ([x, z]: [number, number], k: number, turn: number, seeds: [number, number], home: (m: Parameters<Parameters<typeof build>[1]>[0]) => void, more?: (house: T.Group) => void) => {
      const g = new T.Group()
      g.position.set(...on(x, z)); g.rotation.y = turn; g.scale.setScalar(k); scene.add(g); g.updateMatrixWorld(true)
      const own = cast(g)
      insides.push(own)
      const HOLD = 4.9
      const [far, wide, size] = [15.4, 2.75, 1.22]
      const lean = SLOPE * Math.cos(turn)
      ;([[-1, seeds[0], 'happy'], [1, seeds[1], 'neutral']] as const).forEach(([s, seed, feel]) => {
        const at: V = [s * far, s * far * lean, 0]
        const o = own.add('hulk', seed, at, Math.PI / 2, { size, feel, talk: s < 0 })
        const hands = new T.Group()
        const seen = new Set<number>()
        const own_ = o.root
        for (const { g: arm, k: side } of armsOf(o).sort((a, b) => b.g.position.y - a.g.position.y)) {
          arm.visible = false
          if (seen.has(side)) continue
          seen.add(side)
          const from = own_.worldToLocal(arm.getWorldPosition(new T.Vector3()))
          const [top, end] = ends(arm)
          const to: V = [(side * wide) / size, (HOLD - at[1]) / size, from.z - 0.5]
          const elbow: V = [side * (Math.max(Math.abs(from.x), wide / size) + 0.5), (from.y + to[1]) / 2 - 0.1, from.z + 0.55]
          const hex = `#${end.getHexString()}`
          const wrist = v(to).lerp(v(elbow), 0.34).toArray() as V
          soft(hands, (c) => c.add(worm([from.toArray() as V, elbow, wrist], [0.42, 0.34, 0.27], { sides: 14, steps: 20 }), end).add(worm([from.toArray() as V, from.clone().lerp(v(elbow), 0.55).toArray() as V], [0.5, 0.47], { sides: 14, steps: 6 }), top))
          grab(hands, { pose: 'hold', on: to, along: [0, 0, 1], palm: [-side, 0, 0], side: side as 1 | -1, from: elbow, size: 0.98, colors: [hex, hex, hex], bare: true })
        }
        own_.add(hands)
      })
      build(g, (m) => { for (const z of [-wide, wide]) m.bar([-far - 3.4, HOLD, z], [far + 3.4, HOLD, z], 0.62, '#c98a4e'); for (const x of [-7.4, 7.4]) m.box(x, HOLD + 0.2, 0, 0.9, 0.7, 13, DARKWOOD, true) })
      const house = build(g, home, [0, HOLD + 0.9, 0])
      more?.(house)
      return g
    }
    const main = carry([5, 3], 1, 0.2, [4, 9], (m) => {
      const [W, D, H] = [19, 11, 10]
      m.box(0, 0, 0, W + 1, 0.8, D + 1, DARKWOOD, true)
      // the wall in front is open where the window is, and one looks into the room
      m.box(0, 0.8, -D / 2 + 0.3, W, H, 0.6, '#ffe2a8', true).box(-W / 2 + 0.3, 0.8, 0, 0.6, H, D, '#f4a878', true).box(W / 2 - 0.3, 0.8, 0, 0.6, H, D, '#f4a878', true)
      m.box(-6.7, 0.8, D / 2 - 0.3, 5.6, H, 0.6, '#ffc08c', true).box(8.6, 0.8, D / 2 - 0.3, 1.8, H, 0.6, '#ffc08c', true).box(1.9, 0.8, D / 2 - 0.3, 11.6, 2.1, 0.6, '#ffc08c', true).box(1.9, 9.2, D / 2 - 0.3, 11.6, 1.6, 0.6, '#ffc08c', true)
      m.shine(1.9, 2.6, -D / 2 + 0.8, 15, 8, 0.2, '#ffdc94').box(-1, 6.4, -D / 2 + 1, 2.6, 2.2, 0.2, '#4aa0b8', true).box(5, 6.8, -D / 2 + 1, 2, 1.8, 0.2, '#e8506a', true)
      m.cut([[-11.4, 10.6], [11.4, 10.6], [7, 17.6], [-7, 17.6]], 0, 13.4, '#e0503a').box(6.4, 14.4, -2, 2.6, 6.4, 2.6, '#b0674a', true).box(6.4, 20.8, -2, 3.4, 0.7, 3.4, DARKWOOD, true)
      // rows of shingles, timber in the walls, a round window under the roof, a lamp at the door
      for (let i = 0; i < 6; i++) { const y = 11.3 + i * 1.02; const w = 22.4 - (y - 10.6) * 1.26; m.each(Math.round(w / 1.7), (k, n) => { void n; const x = -w / 2 + 0.9 + k * 1.7; m.box(x, y - 0.6, 6.95 - i * 0.02, 1.5, 0.95, 0.24, (k + i * 2) % 5 ? '#c8402f' : '#f07048', true) }) }
      for (const x of [-9.2, -3.9, 7.9, 9.2]) m.box(x, 0.8, D / 2 + 0.12, 0.55, H, 0.4, DARKWOOD, true)
      m.box(0, 10.2, D / 2 + 0.14, W, 0.6, 0.5, DARKWOOD, true)
      m.bar([-8.7, 7.2, D / 2 + 0.5], [-8.7, 7.2, D / 2 + 1.6], 0.2, INK).box(-8.7, 5.6, D / 2 + 1.6, 0.9, 1.3, 0.9, WARM, true)
      // what grows in front of the window, and washing on a line behind
      m.box(1.9, 1.2, D / 2 + 1, 10, 1.3, 1.3, '#2f8f9a', true).each(9, (i) => { m.orb(-2.4 + i * 1.08, 2.7, D / 2 + 1.1, 0.62, ['#5a8a3c', '#7aa848'][i % 2]!).orb(-2.1 + i * 1.08, 3.1, D / 2 + 1.5, 0.32, ['#ff8fae', '#ffe07a', '#ffffff'][i % 3]!) })
      m.box(-6.7, 0.8, D / 2 + 0.1, 3.8, 7.2, 0.4, DARKWOOD, true).box(-6.7, 0.9, D / 2 + 0.3, 3.1, 6.6, 0.4, '#2f8f9a', true).orb(-5.6, 4, D / 2 + 0.7, 0.28, '#f0c050')
      // its frame, its sill, and its shutters
      m.box(1.9, 2.5, D / 2 + 0.4, 12.6, 0.6, 1.6, WHITE, true).box(1.9, 9, D / 2 + 0.1, 12.4, 0.5, 0.5, WHITE, true)
      for (const x of [-4, 7.8]) m.box(x, 3, D / 2 + 0.1, 0.5, 6.2, 0.5, WHITE, true)
      // the table, laid
      m.box(1.9, 3.2, 3, 10.4, 0.4, 2.6, WHITE, true).box(1.9, 2.4, 4.2, 10.4, 1, 0.2, '#7ab8d8', true)
      for (const [x, c] of [[-1.2, '#e8604a'], [3.8, '#4a9ac8'], [5.7, '#5aa84a']] as const) m.can(x, 3.6, 3.6, 0.42, 0.75, c, 0.52, 14)
      m.can(1.4, 3.6, 3.6, 0.55, 1, '#d8304a', 0.55, 14).can(1.4, 4.6, 3.6, 0.62, 0.24, '#fff6e0', 0.62, 14)
    }, (house) => {
      const inside = cast(house); insides.push(inside)
      for (const [seed, x, feel, turn, kind] of [[5, -1.9, 'happy', -0.5, 'adult'], [8, 2.4, 'happy', 0, 'child'], [11, 6, 'happy', 0.5, 'adult']] as const) inside.add('burrower', seed, [x, kind === 'child' ? 3.3 : 2.3, 0.6], Math.PI + turn, { feel, kind, size: 1.3, talk: seed === 11 })
      smoke(house, [6.4, 22, -2], 0.8, '#ffffff', 4, 0.6)
    })
    // and the rest of the street, ahead of them and behind
    for (const [x, z, turn, a, b, wall_, roof] of [[-27, -48, 0.12, 6, 12, '#d8ecf0', '#7a5aa8'], [52, -36, -0.5, 14, 3, '#fbd0c0', '#4f9a6a'], [-36, -87, -0.4, 5, 7, '#ffe6a0', '#d8603c'], [22, -101, -0.3, 8, 2, '#c8e0c0', '#3f7ab0'], [56, -134, 1.1, 3, 16, '#f8d8e0', '#8a4a6a']] as const) carry([x, z], 0.8, turn, [a, b], (m) => cottage(m, wall_, roof))
    const camera = lens(46, [-19, 23, 70], [-3, 17.4, 0])
    return { camera, who: [main, ...folk.roots()], tick: () => { for (const i of insides) i.tick(0.016) } }
  }),
  // please take a number
  'age-hours': scene({ sky: ['#3f5488', '#4c6296'], sun: '#fff4e0', way: [-0.45, 0.86, 0.6], power: 0.98, over: '#e8eeff', under: '#a0907f', much: 0.74, shade: 70 }, ({ scene, folk }) => {
    build(scene, (m) => {
      m.each(20, (i) => m.each(12, (j) => m.box(-76 + i * 8, -0.5, 34 - j * 8, 7.9, 0.5, 7.9, (i + j) % 2 ? '#c4b8a4' : '#e4dac6', true)))
      m.box(0, 0, -24, 170, 44, 3, '#6f98a8', true).box(0, 0, -22.2, 170, 8, 0.6, '#4a7488', true).box(0, 8, -22, 170, 0.8, 1, '#e8dcc0', true)
      m.each(12, (i) => m.box(-77 + i * 14, 8.8, -22.4, 0.5, 35, 0.3, '#5f8898', true))
      // the counter, and what one sees of it
      m.box(-12, 0, -18, 24, 6.4, 4, '#2f5f8a', true).box(-12, 6.4, -17.6, 26, 0.9, 6, '#c98a54', true).box(-12, 0.8, -15.9, 10, 4.6, 0.3, '#3f78a8', true)
      m.box(-12, 7.3, -21, 24, 14, 1.4, '#8a5438', true).box(-12, 8.2, -20.2, 21, 11.6, 0.6, INK, true).each(13, (i) => m.box(-12, 8.3 + i * 0.9, -19.7, 20.6, 0.72, 0.3, i % 2 ? '#a4b0b8' : '#8e9ca6', true)).box(-12, 20.6, -19.8, 26, 3.4, 2.6, '#a8683f', true).word('INFORMATION', -12, 22.4, -18.3, 2.0, '#fff0cc')
      m.box(-12, 11.2, -19, 12, 5.4, 0.3, INK, true).shine(-12, 11.5, -18.9, 11.4, 4.8, 0.3, '#fff3d0').word('BACK SOON', -12, 14.0, -18.6, 2.2, RED, { hand: true })
      m.can(-3.4, 7.3, -16, 1.1, 0.3, INK, 1.1, 18).orb(-3.4, 7.6, -16, 0.9, '#f0c050', 0.8)
      // a cup of coffee that is long cold, and a fern that has got used to it
      m.can(-19, 7.3, -16.4, 0.8, 1.4, '#d8402f', 0.9, 16)
      // the board
      m.box(16, 15, -21, 23, 13, 1.6, INK, true).box(16, 15.6, -20.2, 21.6, 11.8, 0.4, '#1a2a30', true).word('NOW SERVING', 16, 26.4, -19.8, 2.0, '#ffd98a').word('4', 16, 20.4, -19.8, 7.6, '#8dfc5a')
      m.bar([9, 28, -21], [9, 44, -21], 0.5, INK).bar([23, 28, -21], [23, 44, -21], 0.5, INK)
      // where one takes a number
      m.can(27.6, 0, -9, 0.9, 7, '#c0332a', 0.9, 14).can(27.6, 0, -9, 2, 0.6, '#8f2420', 2, 18).box(27.6, 7, -9, 4, 4.6, 3, '#d8402f', true).box(27.6, 8, -7.4, 2.4, 0.6, 0.2, INK, true).box(27.6, 5.9, -7.3, 1.6, 2.4, 0.14, '#fffaf0', true).word('9,312', 27.6, 7.3, -7.2, 0.6, INK)
      // rope between brass posts
      m.each(7, (i) => { const x = -17 + i * 7.4; const z = -6.4 + i * 2.1; m.can(x, 0, z, 1, 0.3, '#c8923a', 1, 18).can(x, 0.3, z, 0.24, 4.6, '#f0c050', 0.24, 10).orb(x, 5.1, z, 0.46, '#f0c050'); if (i < 6) for (let k = 0; k < 6; k++) { const p = (t: number): V => [x + 7.4 * t, 4.6 - 4 * t * (1 - t) * 1.4, z + 2.1 * t]; m.bar(p(k / 6), p((k + 1) / 6), 0.34, '#a8283a') } })
      m.box(-31, 0, -14, 11, 0.6, 3.4, '#a8683f', true).box(-31, 2.4, -14, 11, 0.7, 3.4, '#a8683f', true).box(-31, 2.4, -15.6, 11, 4.6, 0.5, '#a8683f', true)
    })
    // the gate that all of this is for. It is open, and there is a rope in front of it
    const g = build(scene, (m) => { const [cy, q] = [14.4, 10]; keystone(m.arch(0, cy, 0, q, 1.5, '#9aa4b4', 0, 1), [0, cy, 0], q, '#9aa4b4', '#3f97ff'); for (const s of [-1, 1]) m.box(s * 8.6, 0, 0, 5, 7.6, 5, '#6a7488', true); m.box(0, 0, 0, 14, 2.6, 6, '#6a7488', true).box(0, 0, 3.8, 11, 1.2, 2.6, '#8a94a8', true) }, [42, 0, -17], -0.5)
    for (const [r, c] of [[9.4, '#2f7ce8'], [7.2, '#4f9cf4'], [4.8, '#7cbcff'], [2.4, '#c8e6ff']] as const) { const o = new T.Mesh(new T.CircleGeometry(r, 56), flat(c)); o.position.set(0, 14.4, 0.1 + (9.4 - r) * 0.05); g.add(o) }
    folk.add('knight', 3, [33.4, 0, -10], Math.PI + 0.3, { feel: 'bored', size: 1.35 })
    soft(scene, (c) => { c.add([new T.CylinderGeometry(2.4, 1.8, 3.4, 22).translate(-22, 1.7, -14)], paint('#c0584a')); for (let i = 0; i < 13; i++) { const a = i * 0.483 * 2; const [w, h] = [2.4 + (i % 3) * 0.9, 6.4 + (i % 4) * 1.2]; c.add(worm([[-22, 3, -14], [-22 + Math.cos(a) * w * 0.6, h, -14 + Math.sin(a) * w * 0.6], [-22 + Math.cos(a) * w * 1.6, h - 1.8, -14 + Math.sin(a) * w * 1.6]], [0.2, 0.6, 0.06], { sides: 7, flat: 0.3, steps: 9 }), paint(['#4f9a4a', '#6cb452', '#3f8444'][i % 3])) } })
    const mood: Feeling[] = ['tired', 'bored', 'annoyed', 'bored', 'tired', 'neutral', 'suspicious']
    ;(['stilt', 'elf', 'blob', 'pouch', 'crab', 'lift', 'mushroom'] as const).forEach((who, i) => folk.add(who, i * 13 + 6, [-12 + i * 6.7, 0, -11 + i * 2.5], [-0.2, 2.5, -0.35, -0.2, 2.8, -0.4, 2.2][i], { feel: mood[i], size: 1.3, talk: i === 1 }))
    return { camera: lens(49, [10, 14.6, 38], [10, 11.4, -10]) }
  }),
}
