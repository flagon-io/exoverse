/** Worlds as one sees them from the bridge: whole, round, and each with its own colors. And what stands where it comes down on one: the marker. */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import { band, type Strip, through } from './band'
import { lodge } from './hostel'
import { build, v } from './scarf'
import type { V } from './studio'

const [INK, STONE, PALE_STONE, CREAM] = ['#2b2438', '#c9c4b8', '#ddd8cc', '#fff6e0']
/** The top of the steps above the ground. */
export const STEP = 1.8
/** A round of stone steps, three high. r: how wide it is on top. */
export function steps(scene: T.Object3D, at: V, r: number, k = 1, [dark, light]: [string, string] = [STONE, PALE_STONE]) {
  const h = STEP * k
  build(scene, (m) => { for (let i = 0; i < 3; i++) m.can(0, i * (h / 3) - (i ? 0 : 1.5), 0, r + (2 - i) * 1.25 * k, h / 3 + (i ? 0 : 1.5), i % 2 ? light : dark, r + (2 - i) * 1.25 * k, 40) }, at)
}
export type Globe = { sea: string; land: string; ring?: string }
/** Those that the comics go to by name. */
const NAMED: Record<string, Globe> = {
  NETHERING: { sea: '#8ed4e8', land: '#74c04c' },
  'LOWER TURNING': { sea: '#ffcf6a', land: '#e8864a' },
  'TAMM’S': { sea: '#7fa0e0', land: '#ffe08a' },
  HUM: { sea: '#8a6fe0', land: '#ff9ac0', ring: '#ffd66a' },
}
/** A small stone with the world on top of it, and what it is called. It stands where the bridge comes down. at: its foot. */
export function marker(scene: T.Object3D, name: string, at: V, turn = 0, k = 1) {
  const { sea, land, ring } = NAMED[name] ?? { sea: '#8ed4e8', land: '#ff9838' }
  const lines = name.split(' ')
  const wide = Math.max(...lines.map((l) => l.length)) * 0.56 + 0.7
  const g = build(scene, (m) => {
    m.box(0, 0, 0, 2.4, 0.7, 1.9, STONE, true).box(0, 0.7, 0, 1.3, 2.0, 1.1, STONE, true)
    m.box(0, 1.35, 0.72, wide, 0.36 + lines.length * 1.04, 0.3, CREAM, true)
    lines.forEach((l, i) => m.word(l, 0, 1.35 + (lines.length - 0.33 - i) * 1.04, 0.89, 1.16, INK))
    const y = 2.9 + lines.length * 0.8
    m.can(0, 2.4, 0, 0.42, y - 2.4, STONE, 0.32, 10).orb(0, y + 1.05, 0, 1.25, sea)
    for (const [a, b, r] of [[0.5, 0.5, 0.66], [-0.55, -0.1, 0.56], [0.2, -0.75, 0.42]] as const) { const p = v([Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]).multiplyScalar(0.84); m.orb(p.x, y + 1.05 + p.y, p.z, r, land, 0.9) }
    if (ring) m.can(0, y + 1.0, 0, 1.95, 0.12, ring, 1.95, 30)
  }, at, turn)
  g.scale.setScalar(k)
  return g
}

type World = Globe & { at: V; r: number; /** On which side of the bridge its inn stands. */ inn?: V; /** Little houses, trees or spikes around where the bridge comes down. */ grows?: 'homes' | 'trees' | 'spikes' }
export function world(scene: T.Object3D, { at, r, sea, land, ring, grows }: World, seed = 1) {
  const roll = dice(seed)
  const g = new T.Group()
  g.position.set(...at)
  g.userData.world = r
  scene.add(g)
  const skin = (color: string, glow = 0) => new T.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: glow, side: T.DoubleSide })
  g.add(new T.Mesh(new T.SphereGeometry(r, 64, 40), skin(sea, 0.12)))
  // land: caps that stand out a little, and the largest is on top, where one arrives
  const cap = (dir: T.Vector3, wide: number) => { const o = new T.Mesh(new T.SphereGeometry(r * 1.012, 36, 12, 0, Math.PI * 2, 0, wide), skin(land, 0.1)); o.quaternion.setFromUnitVectors(v([0, 1, 0]), dir.normalize()); g.add(o) }
  cap(v([0, 1, 0.12]), 0.62)
  for (let i = 0; i < 7; i++) cap(v([roll() * 2 - 1, roll() * 1.6 - 1, 0.25 + roll()]), 0.16 + roll() * 0.24)
  if (ring) { const o = new T.Mesh(new T.RingGeometry(r * 1.35, r * 1.75, 80), new T.MeshBasicMaterial({ color: ring, side: T.DoubleSide })); o.rotation.set(-1.25, 0.25, 0); g.add(o) }
  if (grows) for (let i = 0; i < (grows === 'homes' ? 30 : 15); i++) {
    const [a, d] = [roll() * Math.PI * 2, 0.24 + roll() * 0.5]
    const up = v([Math.sin(d) * Math.cos(a), Math.cos(d), Math.sin(d) * Math.sin(a)])
    const o = build(g, (m) => {
      if (grows === 'homes') m.box(0, -0.6, 0, 3, 2.9, 2.4, i % 3 ? CREAM : '#ffd9b0', true).cut([[-2, 2.2], [2, 2.2], [0, 4.1]], 0, 2.9, ['#d8503f', '#e8a03a', '#3f8f98'][i % 3]).box(0.9, 2.6, -0.5, 0.5, 1.9, 0.5, '#b0674a', true).shine(-0.7, 0.6, 1.25, 0.8, 0.9, 0.1, '#ffd98a').box(0.7, -0.6, 1.25, 0.8, 1.9, 0.1, '#8a5438', true)
      if (grows === 'trees') m.can(0, -0.4, 0, 0.3, 3.4, '#f0dcff', 0.22, 7).orb(0, 3.4, 0, 1.7, ['#ff8fc0', '#ffb0a0', '#e87ad8'][i % 3], 0.6)
      if (grows === 'spikes') m.can(0, -0.4, 0, 0.9, 4 + roll() * 4, i % 2 ? '#3fb8b0' : '#7adcc0', 0.05, 6)
    }, up.clone().multiplyScalar(r).toArray() as V)
    o.scale.setScalar((r / 26) * (grows === 'homes' ? 0.62 : 0.9))
    o.quaternion.setFromUnitVectors(v([0, 1, 0]), up)
  }
}
/** The last part of the way to a world: up beside it, over, and down on its top. It never goes through one, and never ends on its side. from: where it comes from. by: on which side of it, -1 is its left. */
export function onto({ at, r }: Pick<World, 'at' | 'r'>, from: T.Vector3, by: -1 | 1): T.Vector3[] {
  const here = from.clone().sub(v(at)).setY(0).normalize()
  const side = v([here.z, 0, -here.x]).multiplyScalar(by)
  const p = (s: number, up: number, near: number) => v(at).addScaledVector(side, r * s).addScaledVector(here, r * near).add(v([0, r * up, 0]))
  return [p(1.7, 0.5, 0.5), p(1.0, 1.62, 0.2), p(0, 1.02, 0)]
}
/** The bridge from one world to the next: it comes down on top of each, and rises again. The first spots are where one stands. */
export function crossing(scene: T.Object3D, from: V[], all: World[], { strip = 'bridge' as Strip, wide = 2.4, lamps = true, rise = 0.3, /** How much wider it gets by the end, so that one still sees it far away. */ far = 5 } = {}) {
  const spots = from.map(v)
  all.forEach((w, i) => {
    world(scene, w, i + 3)
    const top = v(w.at).add(v([0, w.r * 1.02, 0]))
    const last = spots.at(-1)!
    const far = last.distanceTo(top)
    // it arches: up from the one, over, and down on the other
    spots.push(last.clone().lerp(top, 0.5).add(v([0, far * rise * 0.4, 0])), top)
  })
  const line = new T.CatmullRomCurve3(spots, false, 'centripetal')
  const broad = (t: number) => wide * (1 + t * far)
  band(scene, through(line, broad), strip, { steps: 700, up: 0, over: 0.12, both: true })
  const rings: ((c: T.Camera) => void)[] = []
  // on each world there is an inn where it comes down, and a lamp in front of it: that much of a world one sees from far away
  if (lamps) all.forEach((w, i) => rings.push(lodge(scene, w.at, w.r, w.inn ?? [i % 2 ? -0.34 : 0.34, 1, 0.52], ['#d8583f', '#3f8f98', '#e8a03a', '#8a5ad8'][i % 4])))
  return { line, glow: (c: T.Camera) => { for (const r of rings) r(c) } }
}
/** The steps that a path ends at, and from there up through the sky, to the next world. from: on the ground. */
export function onward(scene: T.Object3D, from: V, bend: V, to: World, { strip = 'bridge' as Strip, wide = 2, k = 1, by = 1 as -1 | 1, colors = [STONE, PALE_STONE] as [string, string] } = {}) {
  world(scene, to, 5)
  steps(scene, from, wide + 1.8, k, colors)
  const foot = v(from).add(v([0, STEP * k + 0.05, 0]))
  const [beside, over, top] = onto(to, v(from), by)
  const line = new T.CatmullRomCurve3([foot.clone().lerp(v([bend[0], foot.y, bend[2]]), -0.06), foot.clone().lerp(v([bend[0], foot.y, bend[2]]), 0.1), v(bend), beside, over, top], false, 'centripetal')
  band(scene, through(line, (t) => wide * (1 + t * 1.4)), strip, { steps: 300, up: 0, over: 0.15, both: true })
}
