/**
 * The pictures of "Table Four", pages 3 to 7 and its cover. The script is docs/comics/table-four.md, what is said is in
 * content/comics/table-four/issue.json. Pages 1, 2 and 8 are in table.ts.
 */
import * as T from 'three'
import { buildAlien, type Alien } from '@/scene/people/aliens'
import { ball, build as grow, deep, egg, loft, paint, slab, type Species, WHITE, worm } from '@/scene/people/species/kit'
import { eyes } from '@/scene/people/species/folk/kin'
import { wear } from '@/scene/people/species/wardrobe'
import type { Corner } from '@/engine/paint/solid'
import { still } from '@/scene/earth/land'
import type { Mark } from '@/scene/kit/marks'
import type { Feeling } from '@/rules/people/faces'
import { dice } from '@/rules/base/rough'
import { cast, floor } from './ages'
import type { Printed } from './print'
import { keystone } from './ring'
import { grab } from './hands'
import { stroke } from './quick'
import { type Air, build, flat, halo, lens, type Panel, settle, stage, v } from './scarf'
import type { V } from './studio'
import { diner, NORTH, TOP, Y } from './table'

const [INK, CREAM, RED, WINE, TEAL, TIN, GOLD, WOOD, CHROME] = ['#2b2438', '#fff6e0', '#d8402f', '#a82a3c', '#3fb3a6', '#c3ccd4', '#ffc24a', '#9a5f3a', '#cfd9e0']
/** Hers: a white glove and a teal sleeve. The captain's: feathers and gold. */
const [HERS, QUORLS]: [string, string, string][] = [['#fffdf4', '#53c4b4', '#2c7f78'], ['#d9dcec', '#fffaf0', GOLD]]
const NIGHT: Air = { sky: ['#0c0a1e', '#120f2a', '#1a1538', '#221b48'], sun: '#ffe6c4', way: [-0.5, 0.8, 0.7], power: 0.7, over: '#cfc4ff', under: '#6a5070', much: 0.7, stars: 160, shade: 60 }
const shadows = (o: T.Object3D) => { o.traverse((m) => { if (m instanceof T.Mesh) m.castShadow = m.receiveShadow = !(m.material as T.Material).transparent }); return o }

// ---------- the captain ----------
type Pose = { /** From the shoulders up, and where the head looks. */ neck?: Corner[]; nod?: number; aside?: number; arms?: [Corner[], Corner[]] }
const UP: Corner[] = [[0, -0.4, 0.1], [0, 1.0, -0.3], [0, 2.2, 0], [0, 3.3, -0.2]]
/** Captain Quorl, of the Horizon Rose: mostly neck, and eleven buttons on it. */
const quorl = ({ neck = UP, nod = 0, aside = 0, arms }: Pose): Species => ({
  name: 'Quorl', high: 9, wide: 1.6, skins: ['#d9dcec'],
  make(b) {
    const [gold, bill] = [paint(GOLD), paint('#ff9a3a')]
    b.part([0, 0, 0], (c) => {
      const h = egg({ w: 1.0, h: 1.15, d: 1.15, y: 3.3, z: 0.2, soft: 2.4, up: 2.3 })
      c.add(h.solid(24, 13), b.wear)
      // a sash, epaulettes, and more medals than there have been journeys
      c.add(h.shell({ low: (a) => 3.05 + Math.sin(a) * 0.7, high: (a) => 3.45 + Math.sin(a) * 0.7, off: 0.06, sides: 30 }), paint(RED))
      for (const k of [-1, 1]) c.add(ball(0.42, 0.16, 0.42, [k * 0.82, 4.16, 0.05], 12), gold).add(worm([[k * 1.1, 4.12, -0.1], [k * 1.24, 3.8, -0.12]], [0.12, 0.05], { sides: 6 }), gold)
      for (const [i, m] of [RED, TEAL, GOLD].entries()) c.add(ball(0.12, 0.12, 0.05, [-0.62 + i * 0.27, 3.72, h.front(-0.62 + i * 0.27, 3.72) - 0.08], 8), paint(m))
      for (const x of [-0.26, 0, 0.26]) c.add(worm([[x * 0.6, 3.1, 1.2], [x, 2.7, 1.8], [x * 1.7, 2.3, 2.1]], [0.2, 0.22, 0.03], { sides: 7, flat: 0.5 }), b.skin)
    })
    for (const x of [-0.4, 0.4]) b.part([x, 2.5, 0.3], (c) => { c.add(worm([[0, 0.2, 0], [0, -0.5, -0.08], [0, -0.9, 0.05]], [0.32, 0.22, 0.1], { sides: 9 }), b.wear).add(worm([[0, -0.85, 0.05], [0, -1.4, 0.2], [0, -2.42, -0.08]], [0.1, 0.12, 0.08], { sides: 7 }), bill); for (const f of [-0.4, 0, 0.4]) c.add(worm([[0, -2.4, -0.05], [f * 0.5, -2.45, -0.4], [f, -2.47, -0.75]], [0.09, 0.08, 0.05], { sides: 6 }), bill) }, b.ground)
    const ways: [Corner[], Corner[]] = arms ?? [[[-0.95, 4.0, 0], [-1.5, 3.3, 0.15], [-1.45, 2.5, -0.2]], [[0.95, 4.0, 0], [1.5, 3.3, 0.15], [1.45, 2.5, -0.2]]]
    b.part([0, 0, 0], (c) => ways.forEach((way, i) => c.arm(way, 0.26, b.wear, { side: i ? 1 : -1, cuff: gold, size: 1.05 })))
    const at: Corner = [0, 4.2, -0.15]
    const curve = new T.CatmullRomCurve3(neck.map((p) => v(p)), false, 'centripetal')
    const along = (u: number) => { const [p, t] = [curve.getPointAt(u), curve.getTangentAt(u)]; const front = new T.Vector3(0, -t.z, t.y).normalize(); if (front.z > 0) front.negate(); return { p, front } }
    b.part(at, (c) => {
      c.add(worm(neck, [0.5, 0.34, 0.29, 0.31], { sides: 14, steps: 22 }), b.skin)
      const tall = Array.from({ length: 9 }, (_, i) => curve.getPointAt(0.08 + (i / 8) * 0.68).toArray() as Corner)
      c.add(worm(tall, [0.6, 0.46, 0.44], { sides: 16, steps: 20 }), b.wear)
      c.add(worm([curve.getPointAt(0.73).toArray(), curve.getPointAt(0.78).toArray()] as Corner[], [0.5, 0.5], { sides: 16, steps: 2 }), gold)
      for (let i = 0; i < 11; i++) { const { p, front } = along(0.14 + i * 0.055); const q = p.addScaledVector(front, 0.49 - i * 0.004); c.add(ball(0.1, 0.1, 0.09, q.toArray() as Corner, 8), gold) }
    })
    const end = v(neck.at(-1)!).add(v(at))
    const head = b.part(end.toArray() as Corner, (c) => {
      const h = egg({ w: 0.62, h: 0.6, d: 0.68, y: 0.25, soft: 2.3, up: 2.2 })
      c.add(h.solid(22, 13), b.skin)
      c.add(worm([[0, 0.1, -0.5], [0, 0.12, -1.1], [0, 0.0, -1.65], [0, -0.22, -1.9]], [0.3, 0.25, 0.18, 0.03], { sides: 10, steps: 10, flat: 0.62 }), bill)
      eyes(c, h, 0.38, 0.46, 0.56, 0.62, { turn: 0.5, out: 0.1, lid: 0.2, soft: 2.1, pupil: [0.42, 0.46] }, { color: deep(b.skin, 0.45), thick: 0.12, up: 0.04 })
      c.mouth([0, -0.12, h.front(0, -0.12) - 0.16], 0.8, 0.02, { thick: 0.06, open: 0.5 })
      for (const t of [-0.2, 0.05, 0.3]) c.add(worm([[t, 0.1, 0.55], [t * 1.6, -0.1, 0.95], [t * 2.2, -0.45, 1.15]], [0.13, 0.13, 0.02], { sides: 6 }), b.dark)
    })
    head.rotation.set(nod, aside, 0, 'YXZ')
    b.spots.hat = { on: head, at: [0, 0.74, 0.06], wide: 0.62 }
    return (m) => { head.rotation.set(nod + Math.sin(m.time * 1.2) * 0.02, aside, Math.sin(m.time * 0.6) * 0.03, 'YXZ'); b.body.position.y = Math.sin(m.time * 1.8) * 0.012 }
  },
})
const captain = (pose: Pose, feel: Feeling, look?: V) => {
  const a = grow(quorl(pose), { skin: '#d9dcec', wear: '#fffaf0', roll: dice(5), rest: feel, dress: (b) => wear(b, 'captain', null, [INK, INK]).move })
  shadows(a.root)
  a.feel(feel)
  if (look) a.look(v(look))
  return a
}

// ---------- the regulars ----------
type Guest = { coat: string; gray?: boolean; old?: boolean; glasses?: boolean; mustache?: boolean; hair?: string; low?: boolean; helmet?: boolean; blush?: boolean; feel?: Feeling; turn?: number; size?: number; baby?: boolean; bare?: boolean }
/** Always the same nose, and always the same hat. */
const regular = (g: Guest): Species => ({
  name: 'A regular', high: 6, wide: 1.4, skins: ['#a99ae0'],
  make(b) {
    b.part([0, 0, 0], (c) => {
      const h = egg({ w: 1.12, h: 1.6, d: 0.8, y: 1.5, soft: 2.6, up: 2.8 })
      c.add(h.solid(24, 14), b.wear)
      c.add(slab([[-0.42, 3.05], [0.42, 3.05], [0, 1.9]], h.front(0, 2.4) - 0.05, 0.1), WHITE)
      for (const k of [-1, 1]) c.arm([[k * 0.98, 2.6, 0], [k * 1.6, 1.7, -0.1], [k * 1.25, 1.5, -1.0], [k * 0.66, 1.75, -1.55]], 0.26, b.wear, { side: k, size: 0.95 })
      c.add(worm([[0, 2.8, 0], [0, 3.4, -0.05]], [0.36, 0.34], { sides: 12, steps: 3 }), b.skin)
    })
    const head = b.part([0, 3.3, -0.1], (c) => {
      const h = egg({ w: 0.86, h: 0.98, d: 0.8, y: 0.8, soft: 2.4, up: 2.5 })
      c.add(h.solid(24, 14), b.skin)
      for (const k of [-1, 1]) c.add(ball(0.16, 0.28, 0.2, [k * 0.9, 0.72, 0.1], 9), b.skin)
      eyes(c, h, 0.38, 1.12, 0.56, 0.6, { turn: 0.3, out: 0.06, lid: 0.22, soft: 2.1, pupil: [0.36, 0.4] }, { color: g.gray ? paint('#d8d4d0') : paint('#4a3558'), thick: 0.13, up: 0.02 })
      // the nose
      const f = h.front(0, 0.9)
      c.add(worm([[0, 1.05, f + 0.1], [0, 0.92, f - 0.5], [0, 0.55, f - 0.85], [0, 0.2, f - 0.8]], [0.2, 0.28, 0.36, 0.27], { sides: 14, steps: 14 }), paint('#e0739a'))
      c.mouth([0, 0.1, h.front(0, 0.12) - 0.1], 0.6, 0.02, { thick: 0.07 })
      if (g.glasses) for (const k of [-1, 1]) c.put({ x: k * 0.4, y: 1.1, z: h.front(k * 0.38, 1.1) - 0.32, turn: [0, -k * 0.22, 0] }, () => c.add([new T.TorusGeometry(0.38, 0.055, 6, 22)], paint('#c0332a')))
      if (g.mustache) for (const k of [-1, 1]) c.add(worm([[k * 0.05, 0.3, f - 0.42], [k * 0.5, 0.24, f - 0.4], [k * 0.95, 0.42, f - 0.2]], [0.2, 0.18, 0.03], { sides: 8 }), paint('#5a3a2c'))
      if (g.blush) for (const k of [-1, 1]) c.add(ball(0.2, 0.13, 0.08, [k * 0.58, 0.6, h.front(k * 0.58, 0.6)], 10), paint('#ff7a9a'))
      const hair = g.hair ? paint(g.hair) : g.gray ? paint('#d8d4d0') : null
      if (hair && !g.helmet) for (const k of [-1, 1]) for (let i = 0; i < 5; i++) c.add(worm(g.hair ? [[k * 0.72, 1.35, 0.1 + i * 0.16], [k * (1.05 + i * 0.03), 0.6, 0.16 + i * 0.16], [k * (0.92 + i * 0.04), -0.4, 0.05 + i * 0.16]] : [[k * 0.8, 1.2, 0.1 + i * 0.14], [k * 1.06, 0.95, 0.1 + i * 0.14], [k * 1.0, 0.7, 0.16 + i * 0.14]], g.hair ? [0.24, 0.26, 0.12] : [0.12, 0.17, 0.04], { sides: 7 }), hair)
      if (g.helmet) c.add([new T.TorusGeometry(1.02, 0.12, 8, 26).rotateX(Math.PI / 2 - 0.1).translate(0, 0.28, 0)], paint('#d9d4c8')).add([new T.SphereGeometry(1.1, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.42).translate(0, 0.78, 0.14)], paint('#e86a3a'))
      if (!g.bare) c.put({ y: (g.low ? 1.28 : 1.52) + (g.helmet ? 0.38 : 0), z: 0.05, turn: [0.06, 0, -0.07] }, () => {
        const s = g.low ? 1.22 : 1
        // one dent, on the left, and nobody has ever taken it out
        c.add(loft([[-0.06, 1.35 * s, 1.35 * s], [0.02, 1.42 * s, 1.42 * s], [0.1, 1.36 * s, 1.36 * s]], { soft: 2, sides: 26 }), paint('#d9a02c')).add(loft([[0.05, 0.92 * s, 0.92 * s], [0.62, 0.86 * s, 0.86 * s, 0, -0.03], [0.86, 0.66 * s, 0.6 * s, 0, -0.12], [0.84, 0.2, 0.2, 0, -0.1]], { soft: 2, sides: 24 }), paint('#d9a02c')).add(loft([[0.09, 0.95 * s, 0.95 * s], [0.34, 0.93 * s, 0.93 * s]], { soft: 2, sides: 24 }), paint('#7a2438'))
      })
    })
    if (g.low) head.scale.setScalar(1.12)
    return (m) => { head.rotation.set(Math.sin(m.time * 1.3) * 0.02, 0, Math.sin(m.time * 0.7) * 0.03) }
  },
})
const guest = (g: Guest) => { const a = grow(regular(g), { skin: '#a99ae0', wear: g.coat, roll: dice(8), rest: g.feel ?? 'neutral', size: g.size ?? 1 }); a.feel(g.feel ?? 'neutral'); return a }

// ---------- things ----------
/** The spoon by now: four small dots, a handle that is a hook, and a number. Its bowl is up, as long as it is 1, and it hangs. */
function bent(scene: T.Object3D, at: V, k: number, { flatly = 0, turn = 0, tag = true, tagAt = [0.5, -0.62] as [number, number] } = {}) {
  const g = build(scene, (m) => {
    m.orb(0, 0, 0, 0.21, '#a4aeb8', 1.35, 0.34).orb(0, 0.0, 0.035, 0.165, '#e8eef2', 1.35, 0.3)
    m.bar([0, -0.24, 0], [0, -0.86, 0], 0.075, TIN).arch(0.15, -0.86, 0, 0.15, 0.042, TIN, 0.5, 1).orb(0.3, -0.84, 0, 0.055, TIN)
    m.each(4, (i) => m.orb(i % 2 ? 0.016 : -0.016, -0.36 - i * 0.085, 0.045, 0.028, INK, 1, 0.5))
    if (tag) {
      const [x, y] = tagAt
      m.bar([0, -0.27, 0.05], [x * 0.5, y * 0.36, 0.06], 0.018, '#c9a070').bar([x * 0.5, y * 0.36, 0.06], [x, y + 0.2, 0.05], 0.018, '#c9a070')
      m.cut([[x - 0.27, y - 0.17], [x + 0.27, y - 0.17], [x + 0.27, y + 0.1], [x + 0.17, y + 0.2], [x - 0.17, y + 0.2], [x - 0.27, y + 0.1]], 0.05, 0.02, '#fff3d6').orb(x, y + 0.13, 0.07, 0.022, INK, 1, 0.3).word('412', x, y + 0.06, 0.075, 0.2, INK, { hand: true })
    }
  }, at)
  g.scale.setScalar(k)
  g.rotation.set(flatly, 0, turn, 'XYZ')
  return g
}
/** The Horizon Rose, from the side: 60 long, with her lights on. */
const liner = (m: Mark, lights = '#ffe9a8') => {
  const hull: [number, number][] = [[-33, 9], [-27, 0], [24, 0], [31, 4], [34, 9.5]]
  m.cut(hull, 0, 10, '#f6f2ea').cut([[-28.4, 2], [-27, 0], [24, 0], [27.5, 2]], 0, 10.4, RED).cut([[-32.6, 8.3], [33.2, 8.6], [34, 9.7], [-33.4, 9.3]], 0, 10.6, GOLD)
  for (const [i, [x, w]] of ([[-1, 50], [-2, 42], [-3, 32]] as const).entries()) m.box(x, 9.4 + i * 3.2, 0, w, 3, 8 - i, i % 2 ? '#e9e2f2' : '#fffaf0', true).box(x, 12.2 + i * 3.2, 0, w + 1.4, 0.4, 8.6 - i, '#c9c2da', true)
  for (const x of [-12, -2, 8]) m.can(x, 19, 0, 1.9, 6, RED, 1.7, 16).can(x, 24, 0, 2, 1, INK, 2, 16)
  for (const z of [-1, 1]) { for (let i = 0; i < 26; i++) m.shine(-26 + i * 2.05, 5.2, z * 5.1, 1, 1, 0.3, lights); for (let j = 0; j < 3; j++) for (let i = 0; i < 20 - j * 4; i++) m.shine(-1 - j - (20 - j * 4) + i * 2 + 1, 10.3 + j * 3.2, z * (4 - j * 0.5), 1.2, 1.4, 0.3, lights) }
  // bulbs from end to end
  for (let i = 0; i < 22; i++) { const u = i / 21; m.glow(-33 + u * 66, 10 + Math.sin(u * Math.PI) * 18.5 - (i % 2) * 0.5, 0, 0.36, ['#ffd98a', '#ff8aa0', '#7df0d0'][i % 3]) }
}
const cup = (m: Mark, x: number, y: number, z: number, k = 1, full = true) => m.can(x, y, z, 1.05 * k, 0.12 * k, '#fffaf0', 1.2 * k, 22).can(x, y + 0.12 * k, z, 0.5 * k, 1.0 * k, '#fffaf0', 0.68 * k, 20).can(x, y + (full ? 1.02 : 0.4) * k, z, 0.6 * k, 0.06 * k, full ? '#6d3a22' : '#e9e2d6', 0.6 * k, 20).bar([x + 0.62 * k, y + 0.9 * k, z], [x + 0.98 * k, y + 0.72 * k, z], 0.13 * k, '#fffaf0').bar([x + 0.98 * k, y + 0.72 * k, z], [x + 0.6 * k, y + 0.36 * k, z], 0.13 * k, '#fffaf0')
/** A napkin that has been folded into a ship. */
const napkin = (root: T.Object3D, at: V, k = 1, turn = 0) => { const g = build(root, (m) => m.cut([[-1, 0.5], [-0.62, 0], [0.62, 0], [1, 0.5]], 0, 0.5, '#ffffff').cut([[-0.52, 0.46], [0.52, 0.46], [0, 1.2]], 0, 0.14, '#f0ecff').bar([-1, 0.5, 0.27], [1, 0.5, 0.27], 0.05, '#9a94c0').bar([0, 0.5, 0.1], [0, 1.18, 0.1], 0.04, '#9a94c0'), at, turn); g.scale.setScalar(k); return g }
/** Paper garlands. */
const garland = (m: Mark, a: V, b: V, sag: number, many = 14) => m.each(many, (i, k) => { const at = v(a).lerp(v(b), k); at.y -= Math.sin(k * Math.PI) * sag; const c = [RED, GOLD, TEAL, '#ff8aa0', '#7a6bd0'][i % 5]; m.cut([[at.x - 0.55, at.y], [at.x + 0.55, at.y], [at.x, at.y - 1.2]], at.z, 0.08, c) })
const picture = (scene: T.Scene, camera: T.PerspectiveCamera, who: T.Object3D[], live: Alien[], more?: (t: number, s: number) => void, out: T.Object3D[] = [], talk: Alien[] = []): Printed => {
  const tick = (t: number, s: number) => { for (const a of live) a.tick(s, 0, talk.includes(a)); more?.(t, s) }
  settle((s) => tick(0, s))
  return { scene, camera, reach: 220, who, out, tick }
}

// ---------- page 4: the same stool, twelve times ----------
const PASSING: ((m: Mark) => void)[] = [
  (m) => m.glow(0, 0, 0, 1.3, '#fff2c0').cut([[0, 1.2], [9, 4.2], [5, 1.4], [10, 1.6], [4.6, 0], [0, -1.2]], -0.4, 0.2, '#ffb45c'),
  (m) => m.cut([[-3, 0], [3.4, 0], [3.4, 1.2], [1.6, 2.2], [-1, 3.6], [-3, 3.6]], 0, 2, INK).box(-2, -0.5, 1.6, 2.6, 0.5, 1.4, CREAM, true).bar([-2.4, 0, 0], [-2.6, -2.2, 0], 0.4, INK).bar([2.6, 0, 0], [2.8, -2.2, 0], 0.4, INK),
  (m) => m.cut([...Array.from({ length: 17 }, (_, i): [number, number] => { const a = Math.PI / 2 + (i / 16) * Math.PI; return [Math.cos(a) * 3.4, Math.sin(a) * 3.4] }), [0.5, -2.2], [-0.5, -1], [0.6, 0.4], [-0.3, 1.8]], 0, 1, '#d9d4c8').orb(-1.6, 1, 0.5, 0.6, '#b8b2a8', 1, 0.2).orb(-1.9, -1.2, 0.5, 0.4, '#b8b2a8', 1, 0.2),
  (m) => m.cut([[-3, 1.6], [-2.4, -1], [2.4, -1], [3.2, 1.9]], 0, 2.4, '#fffaf0').bar([-3.2, 1.7, 1.3], [3.3, 2, 1.3], 0.4, '#e9e2f2').bar([-1.8, -1, 0.6], [-2.1, -1.8, 0.6], 0.4, GOLD).bar([1.8, -1, 0.6], [2.1, -1.8, 0.6], 0.4, GOLD).orb(-1, 1.7, 1, 0.5, '#a6dcec').orb(0.2, 2, 1, 0.7, '#a6dcec').orb(1.3, 1.8, 1, 0.45, '#a6dcec'),
  (m) => m.orb(0, 0, 0, 2, '#ffd33a', 0.8).orb(1.7, 1.7, 0, 1.2, '#ffd33a').cut([[2.6, 1.9], [3.9, 1.6], [2.6, 1.2]], 0, 0.8, '#ff8a3a').orb(2.1, 2.1, 1, 0.2, INK),
  (m) => m.cut([[-3, 0], [-2.2, 1.7], [0, 2.7], [2.2, 1.7], [3, 0], [2, 0.5], [1, 0], [0, 0.5], [-1, 0], [-2, 0.5]], 0, 1, RED).bar([0, 0.4, 0], [0, -2.8, 0], 0.24, WOOD).arch(0.5, -2.8, 0, 0.5, 0.12, WOOD, 0.5, 1),
  (m) => m.orb(0, 0, 0, 2, TEAL, 0.9).can(0, 1.6, 0, 0.9, 0.4, TEAL).orb(0, 2.2, 0, 0.3, GOLD).bar([1.6, 0, 0], [3.2, 1.6, 0], 0.55, TEAL).arch(-2, 0.2, 0, 1.1, 0.24, TEAL, 0.25, 0.75),
  (m) => m.cut([[-1.6, -3], [1.6, -3], [1.6, 3], [-1.6, 3]], 0, 0.5, '#4a8ab8').cut([[-1.1, 0.4], [1.1, 0.4], [1.1, 2.5], [-1.1, 2.5]], 0.3, 0.2, '#7ab0d8').cut([[-1.1, -2.5], [1.1, -2.5], [1.1, -0.3], [-1.1, -0.3]], 0.3, 0.2, '#7ab0d8').orb(1.2, 0, 0.5, 0.24, GOLD),
  (m) => m.box(-2.6, -1, 0, 1.2, 2.6, 2, '#7a4ac0', true).box(2.6, -1, 0, 1.2, 2.6, 2, '#7a4ac0', true).box(0, -1.2, 0, 4.4, 1.6, 2, '#9a6ae0', true).box(0, 0.4, -0.7, 4.4, 2.4, 0.8, '#9a6ae0', true),
  (m) => m.box(0, -3, 0, 1.8, 5.4, 1, WOOD, true).cut([[-1.3, 2.4], [1.3, 2.4], [0, 3.8]], 0, 1.2, WOOD).orb(0, 1.4, 0.5, 0.7, CREAM, 1, 0.2).bar([0, 1.4, 0.7], [0, 1.9, 0.7], 0.1, INK).bar([0, 1.4, 0.7], [0.3, 1.2, 0.7], 0.1, INK).orb(0, -1.6, 0.5, 0.36, GOLD, 1, 0.3),
  (m) => m.arch(0, 2.1, 0, 0.6, 0.18, TIN, 0, 1).bar([0, 1.5, 0], [0, -2.4, 0], 0.4, TIN).bar([-1.2, 0.8, 0], [1.2, 0.8, 0], 0.36, TIN).arch(0, -0.4, 0, 2, 0.28, TIN, 0.55, 0.95),
  (m) => m.glow(0, 0, 0, 1.3, '#fff2c0').cut([[0, 1.2], [-9, 4.2], [-5, 1.4], [-10, 1.6], [-4.6, 0], [0, -1.2]], -0.4, 0.2, '#ffb45c'),
]
const EGGS: Guest[] = [
  { coat: '#2f7f9a', feel: 'bored' }, { coat: '#2f7f9a', gray: true, feel: 'tired' }, { coat: '#c0432f', hair: '#4a3558', feel: 'suspicious' }, { coat: '#c0432f', hair: '#6d5a78', glasses: true, feel: 'tired' },
  { coat: '#4f7a5a', low: true, size: 0.8, feel: 'worried' }, { coat: '#4f7a5a', mustache: true, feel: 'smug' }, { coat: '#7a5aa0', hair: '#5a3a2c', baby: true, feel: 'tired' }, { coat: '#d9d4c8', helmet: true, feel: 'neutral' },
  { coat: '#b8577f', blush: true, feel: 'happy' }, { coat: '#2a3f6a', feel: 'worried' }, { coat: '#8a5a3a', turn: 2.6 }, { coat: '#2f7f9a', feel: 'neutral' },
]
const stool = (i: number): Panel => ({ size: [600, 600], share: 0.25, make: () => {
  const g = EGGS[i]
  const { scene, light } = stage({ ...NIGHT, sky: ['#241a48', '#241a48'], power: 0.95, much: 0.95, stars: 0, shade: 24 })
  light.position.set(-60, 160, -170)
  build(scene, (m) => {
    // from behind the counter, out of the window: everybody faces us
    m.box(0, 0, 14, 60, 5.4, 1, WINE, true).box(0, 5.2, 13.6, 60, 0.5, 1.6, CHROME, true).box(0, 15.4, 14, 60, 8, 1, WINE, true).box(0, 15.2, 13.6, 60, 0.4, 1.2, CHROME, true)
    for (const x of [-9.5, 9.5]) m.box(x, 5.4, 13.9, 0.9, 10, 0.9, CHROME, true)
    m.can(0, 1.2, 1.6, 1.4, 0.8, RED, 1.4, 20).can(0, -4, 1.6, 0.3, 5.2, CHROME)
  })
  build(scene, (m) => m.box(0, 2.9, -2.6, 40, 0.5, 4, '#f6e8cc', true).box(0, 2.6, -2.6, 40, 0.3, 4.2, CHROME, true))
  const roll = dice(i * 7 + 3)
  build(scene, (m) => m.each(26, () => m.shine((roll() - 0.5) * 70, 2 + roll() * 28, 58, 0.24, 0.24, 0.1, '#e8e4ff')))
  const thing = build(scene, PASSING[i], [[-3.2, 3.4, -3, 3.2, -3.1, 3.3][i % 6], 10.9 + (i % 3) * 0.5, 26], Math.PI)
  thing.rotation.set(0, Math.PI, [0.1, -0.35, 0.2, -0.3, 0.25, 0.4][i % 6], 'YXZ')
  thing.scale.setScalar(i === 0 || i === 11 ? 0.8 : 1.05)
  const a = guest(g)
  a.root.position.set(0, 1.9, 1.5)
  a.root.rotation.y = g.turn ?? 0
  shadows(a.root)
  scene.add(a.root)
  const all: Alien[] = [a]
  if (i === 2) a.look(v([-20, 9, 30]))
  if (g.baby) { const o = guest({ coat: '#ffd98a', bare: true, size: 0.42, feel: 'curious' }); o.root.position.set(-0.7, 3.55, 0.1); o.root.rotation.z = 0.12; shadows(o.root); scene.add(o.root); all.push(o) }
  if (i === 9) build(scene, (m) => m.can(1.5, 3.4, -1.5, 0.02, 0.02, GOLD).orb(-0.95, 4.25, 0.05, 0.42, GOLD, 1, 0.3).orb(-0.95, 4.25, -0.08, 0.32, CREAM, 1, 0.2).bar([-0.95, 4.25, -0.18], [-0.95, 4.5, -0.18], 0.05, INK).bar([-0.95, 4.25, -0.18], [-0.78, 4.2, -0.18], 0.05, INK))
  // a very old book
  if (i === 10) { const o = build(scene, (m) => m.cut([[-1.5, -1], [0, -0.85], [1.5, -1], [1.5, 1.05], [0, 1.2], [-1.5, 1.05]], 0, 0.22, '#c0332a').cut([[-1.36, -0.86], [0, -0.72], [1.36, -0.86], [1.36, 1.0], [0, 1.12], [-1.36, 1.0]], 0.16, 0.16, '#f2dfb4').bar([0, -0.8, 0.26], [0, 1.1, 0.26], 0.06, '#b89a6a').box(0, -0.4, -0.16, 0.5, 0.9, 0.04, '#e8c04a', true), [1.7, 5.3, 2.4], 2.6); o.rotation.x = -0.25 }
  // the usual
  if (![0, 2, 4].includes(i)) build(scene, (m) => { m.can(-1.35, 3.4, -3.1, 1.1, 0.12, '#fffaf0', 1.25, 22); for (const [x, z] of [[-1.7, -3.0], [-1.0, -3.2]] as const) m.orb(x, 3.56, z, 0.42, '#ffffff', 0.2).orb(x, 3.66, z, 0.2, '#ffb52e', 0.7) })
  build(scene, (m) => cup(m, 1.15, 3.4, -3.1, 0.8))
  grab(scene, { pose: 'key', on: [2.05, 4.05, -3.1], along: [-1, 0.1, 0.1], to: [-1, 0.1, 0.35], palm: [0.2, 0, -1], size: 0.95, side: 1, from: [6, 3.2, -6.8], colors: HERS })
  return picture(scene, lens(33, [0, 7.4, -13.4], [0, 6.0, 1.5]), [a.root, ...all.slice(1).map((o) => o.root)], all)
} })

// ---------- in there ----------
const book = (scene: T.Object3D, at: V, turn: number, k = 1) => { const g = build(scene, (m) => { m.box(0, 0, 0, 3.4, 0.16, 2.4, '#7a3a3a', true).box(-0.78, 0.16, 0, 1.52, 0.12, 2.2, '#fff6e0', true).box(0.78, 0.16, 0, 1.52, 0.12, 2.2, '#fff6e0', true); for (let i = 0; i < 4; i++) m.box(0.78, 0.28, -0.7 + i * 0.45, 1.1, 0.02, 0.08, i ? INK : RED, true) }, at, turn); g.scale.setScalar(k); return g }
/** The Rose, outside: she shines by herself. */
const rose = (scene: T.Object3D, at: V, k: number, turn = 0) => { const g = build(scene, liner, at, turn); g.scale.setScalar(k); g.traverse((o) => { if (o instanceof T.Mesh) { o.castShadow = false; o.material = still(new T.MeshBasicMaterial({ vertexColors: true, fog: false })) } }); return g }
const streamers = (scene: T.Object3D, a: V, b: V) => build(scene, (m) => { for (let i = 0; i < 9; i++) { const [x, y, z] = v(a).lerp(v(b), i / 8).toArray(); const c = [RED, GOLD, TEAL, '#ff8aa0'][i % 4]; for (let k = 0; k < 9; k++) m.bar([x + Math.sin(k * 1.1 + i) * 0.5, y - k * 0.62, z], [x + Math.sin((k + 1) * 1.1 + i) * 0.5, y - (k + 1) * 0.62, z], 0.16, c) } })
/** A window behind somebody. ship: whether she is right in front of it, or null for nothing at all out there. */
const bay = (ship: boolean | null = false) => {
  const { scene } = stage({ ...NIGHT, sky: ['#241a48', '#241a48'], power: 0.95, much: 0.95, shade: 24 })
  build(scene, (m) => { m.box(0, -2, -7, 60, 4.6, 1, WINE, true).box(0, 2.6, -6.6, 60, 0.5, 1.4, CHROME, true).box(0, 13.4, -7, 60, 8, 1, WINE, true).box(0, 13.2, -6.6, 60, 0.4, 1.2, CHROME, true); for (const x of [-10.6, -3.6, 3.4, 10.4]) m.box(x, 3, -6.9, 0.7, 10.4, 0.8, CHROME, true) })
  if (ship !== null) rose(scene, ship ? [-9, -7, -40] : [-16, 0, -60], ship ? 1.15 : 0.9)
  if (ship) streamers(scene, [-13, 12.6, -4], [13, 12.6, -4])
  return scene
}
/** The counter from above. */
const desk = () => { const s = stage({ ...HALL, sky: ['#f6e8cc', '#f6e8cc'], way: [-0.5, 0.8, 0.4], over: '#ffffff', under: '#e8c8a8', much: 0.85, shade: 16 }); build(s.scene, (m) => m.box(0, 0, 0, 40, 0.3, 11.4, '#f6e8cc', true).box(0, -0.1, 0, 40, 0.3, 12.2, CHROME, true).box(0, -3, 0, 60, 0.3, 60, RED, true)); return s }
/** Water that somebody has brought along. ringed: it stood around something. */
const puddle = (scene: T.Object3D, all: [number, number, number][], ringed = false) => { for (const [i, [x, z, r]] of all.entries()) { const o = new T.Mesh((ringed && !i ? new T.RingGeometry(r * 0.72, r, 40) : new T.CircleGeometry(r, 36)).rotateX(-Math.PI / 2).scale(1.25, 1, 1), flat('#7cc4e4', 0.75)); o.position.set(x, 0.32, z); const s = new T.Mesh(new T.CircleGeometry(r * 0.16, 14).rotateX(-Math.PI / 2), flat('#ffffff', 0.9)); s.position.set(x - r * 0.8, 0.34, z - r * 0.32); scene.add(o, s) } }
/** Upside down on a table, as at closing time. */
const chair = (scene: T.Object3D, at: V, turn: number) => build(scene, (m) => { m.box(0, 0, 0, 1.5, 0.22, 1.5, RED, true); for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) m.bar([x, 0.2, z], [x * 1.1, 2.0, z * 1.1], 0.13, CHROME); m.bar([-0.6, 0.1, -0.75], [-0.6, -1.4, -0.95], 0.12, CHROME).bar([0.6, 0.1, -0.75], [0.6, -1.4, -0.95], 0.12, CHROME) }, at, turn)
/** Somebody has switched off the big light. */
const dusk = (scene: T.Scene, much: number) => scene.traverse((o) => { if (o instanceof T.DirectionalLight) { o.intensity = Math.PI * much; o.color.set('#8f9cff') } else if (o instanceof T.Mesh && (o.material as T.MeshBasicMaterial).opacity === 0.1) o.visible = false; else if (o instanceof T.HemisphereLight) { o.intensity = Math.PI * 0.3; o.color.set('#8a8ad8'); o.groundColor.set('#4a3a6a') } })
/** What there is out there. */
const nothing = (scene: T.Object3D) => { const o = new T.Mesh(new T.PlaneGeometry(400, 160), flat('#0a0716')); o.position.set(0, 0, -90.5); scene.add(o); const roll = dice(31); build(scene, (m) => m.each(30, () => m.shine(-70 + roll() * 110, 5 + roll() * 10, -90, 0.07, 0.07, 0.05, '#8d8ac0'))) }

// ---------- on board ----------
const HALL: Air = { sky: ['#ffd9a0', '#ffd9a0'], sun: '#fff0cc', way: [-0.5, 0.9, 0.8], power: 0.85, over: '#fff6e8', under: '#d89a8a', much: 0.82, shade: 40 }
const LATE: Air = { ...NIGHT, sky: ['#171334', '#171334'], sun: '#9fb4ff', power: 0.42, much: 0.52, stars: 0, shade: 30 }
/** A small flat cross in pencil. */
const cross = (scene: T.Object3D, x: number, z: number, y: number, k: number, turn: number, color: string) => { const g = new T.Group(); for (const a of [0.78, -0.78]) { const o = stroke([[-Math.cos(a) * k, -Math.sin(a) * k], [Math.cos(a) * k, Math.sin(a) * k]], k * 0.4, 0, color); g.add(o) } g.rotation.set(-Math.PI / 2, 0, turn); g.position.set(x, y, z); scene.add(g) }
const chart = (scene: T.Object3D, r: number) => {
  build(scene, (m) => { m.can(0, -0.8, 0, r * 1.14, 0.8, WOOD, r * 1.14, 64).can(0, 0, 0, r * 1.06, 0.05, '#c88a4e', r * 1.06, 64).can(0, 0.05, 0, r, 0.06, '#27406e', r, 64) })
  const on = (points: [number, number][], thick: number, color: string, y = 0.13) => { const o = stroke(points, thick, 0, color, 0.5); o.rotation.x = -Math.PI / 2; o.position.y = y; scene.add(o) }
  for (let i = -3; i <= 3; i++) { const h = Math.sqrt(1 - (i / 3.6) ** 2) * r * 0.97; on([[(i / 3.6) * r, -h], [(i / 3.6) * r, h]], r * 0.007, '#5f86b8'); on([[-h, (i / 3.6) * r], [h, (i / 3.6) * r]], r * 0.007, '#5f86b8') }
  const roll = dice(77)
  build(scene, (m) => m.each(40, () => { const [a, d] = [roll() * 6.283, Math.sqrt(roll()) * r * 0.92]; m.can(Math.cos(a) * d, 0.1, Math.sin(a) * d, r * (0.006 + roll() * 0.01), 0.04, '#dfe8ff', undefined, 8) }))
}
/** The line of crosses. It goes all the way around, and where it began there are three of them. */
const START = -0.6
const ring = (scene: T.Object3D, r: number, last = true) => {
  const many = 44
  for (let i = 0; i < many; i++) { const a = START + (i / many) * Math.PI * 2; const d = r * (0.7 + 0.018 * Math.sin(a * 3 + 1)); cross(scene, Math.cos(a) * d, Math.sin(a) * d, 0.16, r * 0.036, i * 1.3, '#ffe9b0') }
  const d = r * (0.7 + 0.018 * Math.sin(START * 3 + 1))
  const [x, z] = [Math.cos(START) * d, Math.sin(START) * d]
  cross(scene, x, z, 0.18, r * 0.066, 0.25, '#ffb45c')
  if (last) cross(scene, x, z, 0.2, r * 0.072, -0.15, '#ff5a3a')
  return [x, z] as const
}
const waiter = (scene: T.Object3D, at: V, turn: number, feel: Feeling, k = 1) => { const w = buildAlien('waiter', '#cfd6dc', '#e8384f', 'Clatterbox'); w.root.position.set(...at); w.root.rotation.y = turn; w.root.scale.setScalar(k); w.feel(feel); shadows(w.root); scene.add(w.root); return w }
/** The form. boxes: how many of them there are by now. */
const form = (scene: T.Object3D, at: V, k: number, boxes: 2 | 3, more: { said?: boolean } = {}) => {
  const g = build(scene, (m) => {
    m.box(0, -3.4, -0.12, 6.8, 7, 0.16, '#8a5a3c', true).box(0, -3.1, 0, 6, 6.4, 0.1, '#fffaf0', true).box(0, 3.1, 0.05, 1.8, 0.6, 0.3, CHROME, true)
    m.word('CUTLERY, MISSING', 0, 2.75, 0.1, 0.62, INK).word('one spoon (bent). No. 412', 0, 1.75, 0.1, 0.44, '#4a4a9a', { hand: true })
    for (const [y, text] of [[0.35, 'LOST'], [-1.0, 'STOLEN']] as const) { m.box(-1.9, y - 0.36, 0.08, 0.9, 0.9, 0.04, INK, true).box(-1.9, y - 0.27, 0.1, 0.72, 0.72, 0.05, '#fffaf0', true).word(text, 0.45, y + 0.42, 0.12, 0.82, INK) }
    if (more.said) m.word('Out', 0.3, -1.75, 0.14, 1.15, '#2f3f9a', { hand: true })
  }, at)
  if (boxes === 3) { const o = stroke([[-2.4, -2.95], [-2.32, -1.82], [-1.36, -1.9], [-1.4, -2.9], [-2.46, -2.86]], 0.13, 0.16, '#2f3f9a'); g.add(o) }
  g.scale.setScalar(k)
  return g
}

/** The last window on the ship, and what hangs in front of it. */
const stern = (scene: T.Object3D) => build(scene, (m) => {
  m.box(0, -0.4, 0, 60, 0.4, 40, '#4a4478', true).box(0, 0, -5, 60, 24, 1, '#5f5a98', true)
  m.arch(0, 6, -4.4, 3.5, 0.5, '#8a84c0', 0, 1).each(10, (i) => { const a = (i / 10) * 6.283; m.orb(Math.cos(a) * 3.5, 6 + Math.sin(a) * 3.5, -3.9, 0.2, INK) }).cut(Array.from({ length: 36 }, (_, k): [number, number] => [Math.cos((k / 36) * 6.283) * 3.3, 6 + Math.sin((k / 36) * 6.283) * 3.3]), -4.4, 0.2, '#0c0918')
  m.bar([-30, 11.2, -2.6], [30, 11.2, -2.6], 0.6, '#7a74b0').bar([-30, 12.4, -3.4], [30, 12.4, -3.4], 0.4, '#8a5a6a'); for (const x of [-9, 9]) m.box(x, 10.7, -3.4, 0.5, 2.4, 2, INK, true)
  for (const x of [-11, 11]) m.box(x, 0, -4.3, 0.6, 24, 0.6, '#4a4580', true)
})
/** A lamp, on the hook of a bent spoon that has been put behind a pipe. */
const lantern = (scene: T.Object3D) => {
  const s = bent(scene, [0, 11.35, -2.0], 3.2, { tagAt: [-0.62, -0.72] })
  const at: V = [0.48, 5.6, -2]
  build(scene, (m) => m.arch(at[0], at[1] + 2.35, at[2], 0.42, 0.09, INK, 0, 1).can(at[0], at[1] + 1.55, at[2], 0.95, 0.5, INK, 0.3, 16).can(at[0], at[1] - 0.35, at[2], 0.95, 0.35, INK, 0.95, 16).shine(at[0], at[1], at[2], 1.15, 1.55, 1.15, '#ffd98a').glow(at[0], at[1] + 0.6, at[2] + 0.62, 0.3, '#fff6d8', 1.5))
  for (const [x, z] of [[-0.62, 0.62], [0.62, 0.62]]) build(scene, (m) => m.bar([at[0] + x, at[1], at[2] + z], [at[0] + x, at[1] + 1.6, at[2] + z], 0.1, INK))
  const light = new T.PointLight('#ffce86', 60, 26, 1.4)
  light.position.set(at[0], at[1] + 0.8, at[2] + 1.6)
  scene.add(light)
  return [s, halo(scene, [at[0], at[1] + 0.7, at[2] - 1.2], 2.6, '#ff9a5a', 0.16)] as const
}

export const FOUR: Record<string, Panel> = {
  ...Object.fromEntries(EGGS.map((_, i) => [`table-4${'abcdefghijkl'[i]}`, stool(i)])),
  // the cover: the table is laid, and somebody looks out
  'table-0': { size: [1440, 1800], share: 0.6, make: () => {
    const { scene } = stage({ sky: ['#1d1446', '#1d1446'], sun: '#ffd9a0', way: [-0.35, 0.8, 0.9], power: 1, over: '#d8c8ff', under: '#a0607a', much: 0.72, stars: 0, shade: 30 })
    const a = buildAlien('bowl', '#ff9a6a', '#53c4b4', 'Dolores')
    a.root.position.set(0.9, 1.3, -1.6)
    a.root.rotation.y = Math.PI + 0.12
    shadows(a.root)
    a.root.traverse((o) => { if (o instanceof T.Mesh && o.material.transparent && o.material.opacity === 0.26) o.material = Object.assign(o.material.clone(), { opacity: 0.16 }) })
    a.feel('worried')
    a.look(v([-5, 11, 14]))
    scene.add(a.root)
    // what she looks at, in the glass
    const seen = new T.Group()
    for (const [r, w, c] of [[0.44, 0.13, '#ffb45c'], [0.44, 0.05, '#fff2c0']] as const) seen.add(new T.Mesh(new T.TorusGeometry(r, w, 8, 32).scale(1, 1, 0.1), flat(c)))
    seen.add(new T.Mesh(new T.CircleGeometry(0.36, 30), flat('#0c0716')), new T.Mesh(new T.PlaneGeometry(1.75, 0.09), flat('#ffd98a')))
    seen.position.set(-0.15, 6.75, -0.1)
    seen.rotation.set(-0.35, -0.5, 0.3)
    const rim = new T.Mesh(new T.TorusGeometry(1.98, 0.045, 6, 60), flat(INK))
    rim.position.set(0.9, 5.98, -1.4)
    rim.lookAt(0.5, 10.6, 19)
    scene.add(seen, rim)
    build(scene, (m) => {
      for (let i = 0; i < 12; i++) for (let k = 0; k < 12; k++) m.box(-22 + i * 4, -0.2, -34 + k * 4, 4, 0.2, 4, (i + k) % 2 ? '#7a2c52' : '#4a3a78', true)
      // booths, going away into the dark
      for (const [x, z, c] of [[-10.5, -7, '#8c2348'], [10.8, -7, '#8c2348'], [-11, -16, '#64204c'], [11, -16, '#64204c'], [-11.5, -26, '#451d4e'], [11.5, -26, '#451d4e']] as const) m.box(x, 0, z, 7.4, 6.6, 1.4, c, true).box(x, 6.6, z, 7.8, 0.4, 1.8, '#a99ac8', true).box(x, 0, z + 2, 7.2, 2.6, 2.8, c, true)
      m.box(0, 0, -36, 60, 30, 1, '#2a1a56', true).box(0, 6, -35.4, 60, 0.7, 0.6, '#8a6bb0', true)
      // the table, from its long side
      m.box(0, 3.1, 5.6, 9.6, 0.5, 5.4, '#f6e8cc', true).box(0, 2.95, 5.6, 9.8, 0.3, 5.6, CHROME, true).box(0, 0, 5.6, 0.9, 3, 0.9, CHROME, true)
    })
    build(scene, (m) => { for (const [x, z] of [[-2.1, 4.2], [2.1, 4.2], [-2.1, 6.9], [2.1, 6.9]] as const) { m.can(x, 3.6, z, 0.95, 0.12, '#fffaf0', 1.15, 26).can(x, 3.72, z, 0.72, 0.02, '#e4dccf', 0.72, 26).can(x + (x > 0 ? 0.5 : -0.5), 3.6, z - 1.45, 0.3, 0.7, TEAL, 0.4, 16).bar([x - 1.4, 3.66, z - 0.6], [x - 1.4, 3.66, z + 0.6], 0.14, '#8d99a8'); if (x < 0 || z > 5) m.bar([x + 1.32, 3.66, z - 0.1], [x + 1.32, 3.66, z + 0.7], 0.13, '#8d99a8').orb(x + 1.32, 3.7, z - 0.4, 0.26, '#8d99a8', 0.35, 1.35) } })
    napkin(scene, [0, 3.62, 4.6], 0.75, 0.3)
    const o = new T.Mesh(new T.CircleGeometry(6.4, 48).rotateX(-Math.PI / 2), flat('#ffcf7a', 0.2))
    o.position.set(0.9, 0.06, 1)
    scene.add(o)
    // from a lamp that is further up
    for (const [w, c] of [[1, 0.1], [0.72, 0.12]] as const) { const beam = new T.Mesh(new T.ShapeGeometry(new T.Shape([[-1.4 * w, 26], [1.4 * w, 26], [6.6 * w, -1], [-6.6 * w, -1]].map(([x, y]) => new T.Vector2(x, y)))), flat('#ff9ac0', c)); beam.position.set(0.9, 0, -3.6); beam.renderOrder = 5; scene.add(beam) }
    const lamp = new T.PointLight('#ffdca0', 90, 22, 1.4)
    lamp.position.set(0.9, 11.4, 4)
    scene.add(lamp)
    const camera = lens(37, [0.4, 11.4, 19], [0.5, 7.1, 0])
    return picture(scene, camera, [a.root], [a])
  } },
  // a Tuesday
  'table-3a': { size: [1920, 900], share: 1, make: () => diner([13.4, 9.2, -53.5], [1.6, 6.8, -70], 45, { at: [9.6, -70.8], turn: Math.PI + 0.45, feel: 'neutral', look: [5, 7, -62], alone: true }, (scene) => {
    const c = captain({ neck: [[0, -0.4, 0.1], [0, 1.3, -0.1], [0, 2.3, -0.9], [0, 1.9, -2.3]], nod: -0.85, arms: [[[-0.95, 4.0, 0], [-1.5, 3.4, -0.5], [-1.0, 3.75, -1.9]], [[0.95, 4.0, 0], [1.5, 3.5, -0.6], [0.7, 4.0, -2.2]]] }, 'busy')
    c.root.position.set(5.9, Y, -61.6)
    c.root.rotation.y = 0.25
    scene.add(c.root)
    rose(scene, [-12, -2, -150], 0.95)
    book(scene, [5.5, Y + 3.62, -65.2], 0.25)
    const others = cast(scene)
    others.add('toad', 4, [-9.6, Y, -57], 0.6, { feel: 'happy' })
    others.add('gill', 9, [-13.4, Y, -55], -0.4, { feel: 'happy', talk: true })
    others.add('lizard', 12, [-18, Y, -57.5], 0.2, { feel: 'happy' })
    streamers(scene, [-24, 12, -58], [10, 12.4, -60])
    return (_, s) => { c.tick(s, 0, true); others.tick(s) }
  }) },
  'table-3b': { size: [1100, 860], share: 0.34, make: () => {
    const scene = bay()
    const c = captain({ neck: [[0, -0.4, 0.1], [0, 1.0, -0.3], [0.1, 2.2, 0], [0.35, 3.1, -0.2]], nod: -0.12, aside: -0.55 }, 'worried', [14, 5.6, -8])
    c.root.position.set(-1.4, 0, 0)
    c.root.rotation.y = Math.PI + 0.2
    scene.add(c.root)
    return picture(scene, lens(30, [0, 7.8, 11], [-0.3, 7.1, 0]), [c.root], [c], undefined, [], [c])
  } },
  'table-3c': { size: [900, 900], share: 0.25, make: () => diner([-0.4, 7.6, -61.4], [-1.6, 6.2, -70.4], 32, { at: [-1.6, -70.2], turn: Math.PI - 0.15, feel: 'suspicious', look: [3.2, 9.4, -60], alone: true }) },
  'table-3d': { size: [1500, 940], share: 0.48, make: () => {
    const { scene } = desk()
    const s = bent(scene, [-1.0, 0.34, -0.5], 4.6, { flatly: -Math.PI / 2, turn: 0.95, tagAt: [0.62, -0.22] })
    puddle(scene, [[-1.9, -1.4, 1.1], [-1, 1.5, 0.5], [0.6, -1.9, 0.36], [2.1, 0.3, 0.3]])
    grab(scene, { pose: 'pinch', on: [-2.1, 0.75, -1.4], along: [0.7, 0, 0.6], to: [0.72, -0.25, 0.65], palm: [0.35, -0.9, -0.1], size: 1.7, side: -1, from: [-7.5, 2.8, -7], colors: HERS })
    grab(scene, { pose: 'pinch', on: [1.6, 0.75, 1.15], along: [0.8, 0, 0.5], to: [-0.78, -0.25, -0.55], palm: [-0.35, -0.9, 0.1], size: 1.7, side: 1, from: [8.2, 3, 6.2], colors: QUORLS })
    return { scene, camera: lens(34, [0.2, 13, 5.2], [0.2, 0, 0.1]), reach: 60, who: [s], tick() {} }
  } },
  'table-3e': { size: [1300, 940], share: 0.36, make: () => diner([-9, 8.6, -62.6], [3, 6.9, -66.6], 42, { at: [1.6, -69.8], turn: -Math.PI + 0.1, feel: 'neutral', look: [2, 8, -62], alone: true }, (scene) => {
    const c = captain({ neck: [[0, -0.4, 0.1], [0, 1.1, -0.2], [0, 2.1, 0], [0, 2.7, -0.7]], nod: -0.4, aside: 0.35, arms: [[[-0.95, 4.0, 0], [-1.5, 3.7, -0.9], [-0.9, 4.6, -1.7]], [[0.95, 4.0, 0], [1.5, 3.3, 0.15], [1.45, 2.5, -0.2]]] }, 'curious')
    c.root.position.set(1.8, Y, -61.8)
    c.root.rotation.y = 0.3
    scene.add(c.root)
    const s = bent(scene, [0.3, Y + 5.3, -63.9], 1.9, { tagAt: [0.32, -0.9] })
    s.rotation.set(0, -Math.PI / 2 + 0.2, 0.2)
    rose(scene, [-6, 4, -150], 1.35)
    return (_, s) => c.tick(s, 0, false)
  }) },
  'table-3f': { size: [1600, 720], share: 0.6, make: () => {
    const scene = bay(true)
    const c = captain({ neck: [[0, -0.4, 0.1], [0, 1.0, -0.3], [-0.2, 2.2, 0.1], [-0.5, 3.4, 0.3]], nod: 0.2, aside: 1.0, arms: [[[-0.95, 4.0, 0], [-1.7, 3.9, -0.2], [-2.5, 3.5, -0.7]], [[0.95, 4.0, 0], [1.7, 3.9, -0.2], [2.5, 3.5, -0.7]]] }, 'surprised', [-10, 9, -20])
    c.root.position.set(5.4, -1, 1)
    c.root.rotation.y = Math.PI - 0.3
    scene.add(c.root)
    return picture(scene, lens(34, [0, 6.6, 15], [0, 6.4, 0]), [c.root], [c], undefined, [], [c])
  } },
  'table-3g': { size: [1100, 720], share: 0.34, make: () => {
    const { scene } = desk()
    puddle(scene, [[-1.6, -0.9, 0.9], [0.3, 1.5, 0.35], [1.0, -1.9, 0.3]], true)
    book(scene, [4.8, 0.3, -1.6], -0.35, 1.5)
    const roll = dice(5)
    build(scene, (m) => m.each(26, (i) => m.box((roll() - 0.5) * 15, 0.31, (roll() - 0.5) * 9, 0.2, 0.03, 0.3, [RED, GOLD, TEAL, '#ff8aa0'][i % 4], true)))
    return { scene, camera: lens(34, [0.2, 13, 5.2], [0.2, 0, 0.1]), reach: 60, tick() {} }
  } },
  // closing time
  'table-5': { size: [1920, 1080], share: 1, make: () => {
    const s = diner([5.6, 11.2, -80.6], [-8.4, 4.0, -86.4], 50, { at: [-6.9, -84.6], turn: -Math.PI / 2 + 0.5, feel: 'tired', look: [-3, 4, -100], alone: true, laid: false }, (scene) => {
      nothing(scene)
      // on four there is a cup, a saucer, a fork, and a napkin. And a gap
      build(scene, (m) => { cup(m, -4.7, TOP, -84.4, 0.66); m.bar([-5.4, TOP + 0.08, -83.3], [-4.5, TOP + 0.08, -83.3], 0.1, '#8d99a8'); for (const k of [-0.1, 0, 0.1]) m.bar([-4.5, TOP + 0.08, -83.3 + k], [-4.05, TOP + 0.08, -83.3 + k], 0.05, '#8d99a8') })
      napkin(scene, [-5.5, TOP, -86.0], 0.62, 1.1)
      for (const x of NORTH) if (x !== -4) for (const [dx, dz, t] of [[-0.8, 0, 0.2], [0.8, 0.4, 2.9]] as const) chair(scene, [x + dx, TOP + 0.1, -84.8 + dz], t).scale.setScalar(1.45)
      const lamp = new T.PointLight('#ffcf8a', 34, 12, 1.4)
      lamp.position.set(-4, Y + 7.6, -83.6)
      scene.add(lamp)
      return () => dusk(scene, 0.14)
    })
    // all that is on is the lamp over table four
    return { ...s, paint(p, w, h) { p.globalCompositeOperation = 'multiply'; const g = p.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, w * 0.62); for (const [k, c] of [[0, '#fff0d0'], [0.16, '#f2c8a8'], [0.3, '#8d78b8'], [0.62, '#4a4492'], [1, '#2a2866']] as const) g.addColorStop(k, c); p.fillStyle = g; p.fillRect(0, 0, w, h); p.globalCompositeOperation = 'source-over' } }
  } },
  // the edge
  'table-6a': { size: [1600, 800], share: 0.66, make: () => {
    const { scene } = stage(HALL)
    build(scene, (m) => {
      m.each(20, (i) => m.box(-38 + i * 4, -0.4, 0, 3.9, 0.4, 60, i % 2 ? '#c98a4e' : '#d89a5c', true)).box(0, 0, -14, 90, 24, 1, '#f2c8a0', true).box(0, 0, -13.4, 90, 3, 0.4, '#b86a4a', true)
      for (let i = 0; i < 7; i++) { const x = -27 + i * 9; keystone(m, [x, 9.4, -13.3], 2.5, GOLD, '#3f97ff').arch(x, 9.4, -13.3, 2.5, 0.36, GOLD, 0, 1); m.cut(Array.from({ length: 26 }, (_, k): [number, number] => [x + Math.cos((k / 26) * 6.283) * 2.4, 9.4 + Math.sin((k / 26) * 6.283) * 2.4]), -13.4, 0.2, '#1a1440') }
      garland(m, [-34, 15, -12.6], [-4, 14.6, -12.6], 2.6, 20); garland(m, [-4, 14.6, -12.6], [30, 15, -12.6], 2.6, 20)
      m.word('EVE OF THE EDGE', -8, 16.6, -12.8, 1.9, RED)
      m.box(3, 0, -5, 2.4, 2.6, 2.4, RED, true).box(3, 2.6, -3.9 - 2.1, 2.4, 3, 0.3, RED, true)
    })
    const c = captain({ nod: 0.1, arms: [[[-0.95, 4.0, 0], [-1.9, 4.2, -0.2], [-2.1, 5.8, -0.4]], [[0.95, 4.0, 0], [1.7, 3.3, 0.1], [1.0, 2.7, -0.6]]] }, 'happy', [0, 4, 20])
    c.root.position.set(3, 2.6, -5)
    c.root.rotation.y = Math.PI - 0.15
    scene.add(c.root)
    build(scene, (m) => m.can(5.35, 7.6, -4.5, 0.08, 0.9, '#dff4ff', 0.08, 8).can(5.35, 8.4, -4.5, 0.12, 0.8, '#ffe08a', 0.42, 14))
    const all = cast(scene)
    const folk = ['toad', 'beetle', 'pouch', 'mantis', 'lizard', 'elf', 'gill', 'goblin', 'jaw', 'lobster'] as const
    folk.forEach((f, i) => { const side = i % 2 ? 1 : -1; all.add(f, 20 + i, [3 + side * (4.4 + Math.floor(i / 2) * 3.5), 0, -0.5 + (i % 3) * 1.6], side * -0.5 + (side > 0 ? 0.9 : -0.9) * 0.3, { feel: 'bored', size: 0.86 }) })
    all.add('chins', 5, [-1.4, 0, 1.4], 0.35, { kind: 'elder', size: 0.86 })
    return picture(scene, lens(33, [-1, 7.4, 21], [0.6, 8.0, -5]), [c.root], [c], (_, s) => all.tick(s), [], [c])
  } },
  'table-6b': { size: [900, 840], share: 0.34, make: () => {
    const { scene } = stage({ ...HALL, sky: ['#f2c8a0', '#f2c8a0'] })
    const all = cast(scene)
    const she = all.add('chins', 5, [0, 0, 0], Math.PI + 0.25, { kind: 'elder', talk: true, feel: 'tired' })
    she.look(v([8, 12, 14]))
    all.add('beetle', 21, [-3.6, 0, -2.6], Math.PI - 0.2, { feel: 'bored' })
    all.add('pouch', 22, [3.6, 0, -2.8], Math.PI + 0.3, { feel: 'bored' })
    build(scene, (m) => garland(m, [-9, 9.6, -6], [9, 9.2, -6], 1.6, 9))
    return picture(scene, lens(26, [1.2, 5.4, 11], [0.1, 4.9, 0]), [she.root], [], (_, s) => all.tick(s))
  } },
  'table-6c': { size: [900, 1100], share: 0.28, make: () => {
    const { scene } = stage(LATE)
    build(scene, (m) => {
      m.box(0, -0.4, 0, 60, 0.4, 40, '#4a4478', true).box(0, 0, -9, 60, 5, 1, '#5a5490', true).box(0, 12.6, -9, 60, 14, 1, '#5a5490', true)
      for (const x of [-10, 10]) m.box(x, 5, -9, 1, 8, 1.2, '#8a84c0', true)
      m.box(0, 0, -6.6, 22, 3.6, 3, '#6a64a4', true); for (let i = 0; i < 9; i++) m.shine(-8 + i * 2, 3.6, -6 + (i % 2) * 0.7, 0.5, 0.2, 0.5, [RED, GOLD, '#7df0d0'][i % 3])
      m.arch(4.4, 5.2, -5, 1.7, 0.22, WOOD, 0, 1)
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; m.bar([4.4, 5.2, -5], [4.4 + Math.cos(a) * 2.2, 5.2 + Math.sin(a) * 2.2, -5], 0.16, WOOD) }
      for (const [x, a, b] of [[-3.7, 'ON BOARD', '9 YEARS'], [3.7, 'AT HOME', '317 YEARS']] as const) m.box(x, 13.6, -8.4, 6.8, 4.2, 0.4, INK, true).box(x, 13.9, -8.2, 6.3, 3.6, 0.3, x < 0 ? '#ffd98a' : '#9fe0ff', true).word(a, x, 16.65, -8, 1.1, INK).word(b, x, 15.1, -8, 1.55, x < 0 ? '#a83a2a' : '#2a4a9a')
    })
    const roll = dice(9)
    build(scene, (m) => m.each(44, () => { const [x, y] = [(roll() - 0.5) * 50, 2 + roll() * 16]; m.shine(x, y, -40, 0.8 + roll() * 3, 0.09, 0.1, '#cfd8ff') }))
    const c = captain({ neck: [[0, -0.4, 0.1], [0, 1.1, 0.1], [0, 2.1, -0.4], [0, 2.3, -1.4]], nod: -0.3 }, 'tired')
    c.root.position.set(-1.6, 0, 0)
    c.root.rotation.y = -0.35
    scene.add(c.root)
    return picture(scene, lens(46, [0.4, 8.4, 17], [0, 8.9, -5]), [c.root], [c])
  } },
  'table-6d': { size: [1200, 1200], share: 0.32, make: () => {
    const { scene } = stage({ ...HALL, sky: ['#3a2a58', '#3a2a58'], power: 0.9, much: 0.85, shade: 16 })
    floor(scene, '#5a3a5e', -3)
    chart(scene, 5)
    ring(scene, 5, false)
    return { scene, camera: lens(36, [0, 17.6, 0.01], [0, 0, 0]), reach: 60, tick() {} }
  } },
  'table-6e': { size: [900, 640], share: 0.2, make: () => {
    const { scene } = stage({ ...HALL, sky: ['#27406e', '#27406e'], shade: 16 })
    chart(scene, 5)
    const [x, z] = ring(scene, 5)
    build(scene, (m) => m.bar([x + 0.12, 0.24, z + 0.1], [x + 0.95, 1.15, z + 0.72], 0.1, '#ffb52e').orb(x + 0.12, 0.24, z + 0.1, 0.05, INK))
    grab(scene, { pose: 'pinch', on: [x + 0.55, 0.71, z + 0.42], along: [0.62, 0.66, 0.45], to: [-0.75, -0.35, -0.55], palm: [-0.45, -0.85, 0.35], size: 0.62, side: 1, from: [x + 3.4, 2.4, z + 2.9], colors: QUORLS })
    return { scene, camera: lens(26, [x + 0.3, 6.4, z + 2.2], [x + 0.3, 0, z + 0.2]), reach: 60, tick() {} }
  } },
  'table-6f': { size: [1100, 900], share: 0.37, make: () => {
    const { scene } = stage({ ...LATE, much: 0.62 })
    stern(scene)
    const camera = lens(33, [-1.2, 9.2, 12.6], [0, 8.1, -2])
    const [s, shine] = lantern(scene)
    return { scene, camera, reach: 60, who: [s], tick: () => shine(camera) }
  } },
  'table-6g': { size: [1100, 700], share: 0.37, make: () => {
    const { scene } = stage({ ...LATE, much: 0.62 })
    stern(scene)
    const [, shine] = lantern(scene)
    const c = captain({ neck: [[0, -0.4, 0.1], [0, 1.1, -0.1], [0, 2.2, 0], [0, 2.9, -0.6]], nod: -0.1, aside: -0.4 }, 'tired', [0, 6, -4])
    c.root.position.set(5.4, 0, 0.4)
    c.root.rotation.y = Math.PI - 1.0
    scene.add(c.root)
    const crew = cast(scene)
    const sailor = crew.add('toad', 6, [-5.4, 0, 0.6], -Math.PI + 0.9, { feel: 'curious', talk: true })
    sailor.look(v([4, 8, 1]))
    const camera = lens(35, [0, 7.4, 17], [0, 5.5, 0])
    return picture(scene, camera, [c.root, sailor.root], [c], (_, s) => { crew.tick(s); shine(camera) })
  } },
  // spoons
  'table-7a': { size: [1280, 860], share: 0.4, make: () => diner([2.6, 8, -51.5], [8.6, 5.2, -64], 40, { at: [-3, -70.4], turn: Math.PI - 0.6, feel: 'bored', alone: true }, (scene) => {
    build(scene, (m) => { m.box(9.6, Y, -62.4, 3, 1.5, 2.6, '#b8824c'); for (const y of [0.35, 0.95]) m.box(9.6, Y + y, -61, 3.1, 0.1, 0.1, '#7a4a2c', true) })
    const w = waiter(scene, [9.6, Y + 1.5, -62.4], Math.PI - 0.55, 'worried')
    const f = form(scene, [7.0, Y + 5.2, -61.4], 0.42, 2)
    f.rotation.set(-0.2, -0.1, 0.06, 'YXZ')
    return (_, s) => w.tick(s, 0, true)
  }) },
  'table-7b': { size: [960, 860], share: 0.29, make: () => {
    const { scene } = desk()
    const f = form(scene, [0, 0.4, 0], 1.18, 2)
    f.rotation.set(-Math.PI / 2, 0, 0.05)
    return { scene, camera: lens(34, [0.1, 13, 1.4], [0.1, 0, 0.1]), reach: 60, tick() {} }
  } },
  'table-7c': { size: [960, 860], share: 0.27, make: () => {
    const { scene } = desk()
    const f = form(scene, [0, 0.4, -1.6], 1.5, 3)
    f.rotation.set(-Math.PI / 2, 0, 0.05)
    const [x, z] = [-3.3, 2.3]
    build(scene, (m) => m.bar([x - 0.1, 0.62, z + 0.1], [x + 1.4, 2.2, z + 1.5], 0.2, '#ffb52e').orb(x - 0.1, 0.62, z + 0.1, 0.1, INK))
    grab(scene, { pose: 'pinch', on: [x + 0.65, 1.42, z + 0.8], along: [0.62, 0.66, 0.6], to: [-0.7, -0.35, -0.62], palm: [-0.45, -0.85, 0.35], size: 1.2, side: 1, from: [x + 6.2, 4.4, z + 5.2], colors: HERS })
    return { scene, camera: lens(34, [-1.2, 12.4, 3.6], [-1.2, 0, 1.6]), reach: 60, tick() {} }
  } },
  'table-7d': { size: [1100, 860], share: 0.36, make: () => {
    const scene = bay(null)
    const w = waiter(scene, [1.8, 1.9, 0], Math.PI + 0.2, 'curious')
    w.look(v([-1.6, 5, 4]))
    const f = form(scene, [-1.7, 5.7, 1.6], 0.5, 3, { said: true })
    f.rotation.set(-0.12, 0.25, 0.05, 'YXZ')
    return picture(scene, lens(30, [0, 6.7, 12], [0, 5.9, 0]), [w.root, f], [w], undefined, [], [w])
  } },
  'table-7e': { size: [1500, 860], share: 0.6, make: () => diner([20.5, 8.4, -76.4], [2, 3.9, -85], 40, { at: [2.4, -80.8], turn: -0.45, feel: 'busy', look: [6, 3, -85], alone: true }, (scene) => {
    const w = waiter(scene, [12.2, Y, -78.6], 1.45, 'curious')
    build(scene, (m) => { for (let i = 0; i < 11; i++) m.can(8 + (i % 2) * 1.05 - 0.4, TOP + Math.floor(i / 2) * 0.55, -82.9, 0.4, 0.6, '#fffaf0', 0.52, 16) })
    return (_, s) => w.tick(s, 0, false)
  }) },
  'table-7f': { size: [1920, 800], share: 1, make: () => { const also: T.Object3D[] = []; const d = diner([-3.6, 13.4, -111], [-3.6, 12.2, -88], 49, { at: [-10.6, -84], turn: -Math.PI / 2, feel: 'busy', alone: true }, (scene) => {
    const w = waiter(scene, [3.5, Y + 2.2, -84.2], Math.PI / 2, 'busy')
    also.push(w.root)
    build(scene, (m) => m.glow(46, 58, 40, 1.1, '#ffd23a'))
    return (_, s) => w.tick(s, 0, false)
  }); return { ...d, who: [...d.who!, ...also] } } },
}
