/**
 * Lorrimer Fairway, for the comics (docs/lore.md, "The villain"). One knows him by his outline: very tall and narrow, both ears tied up
 * behind his head like a bow, and in front of him a wheel on a long handle that counts the way. There is a cake box on the handle.
 */
import * as T from 'three'
import { ball, build as grow, deep, egg, loft, paint, slab, type Species, WHITE, worm } from '@/scene/people/species/kit'
import { eyes } from '@/scene/people/species/folk/kin'
import type { Corner } from '@/engine/paint/solid'
import type { Feeling } from '@/rules/people/faces'
import { dice } from '@/rules/base/rough'
import { type Dressed, grab, hand, soft } from './hands'
import type { Panel } from './scarf'
import { build, lens, stage, v } from './scarf'
import type { V } from './studio'

const [LINEN, RIBBON, BRASS, SKIN, SHOE, INK] = ['#fff6e4', '#d8352f', '#e0a93a', '#cfc4e4', '#7a5238', '#2b2438']
/** His sleeve, for a hand from close by. */
export const HIS_SLEEVE: Dressed = [SKIN, LINEN, '#ecd9b4']
type Stand = { /** Where his hands are, from his feet, with the front at -z. The left one pushes the wheel. */ left?: V; right?: V; nod?: number; aside?: number; /** How far he leans forward. */ lean?: number; step?: number; /** On something as high as his hip, or on the floor, which is then 2.4 up from his feet. */ sit?: 'seat' | 'floor'; shoe?: string; /** His ears are down, as he sleeps. */ loose?: boolean }
const shape = ({ left = [-0.9, 4.6, -1.5], right = [1.0, 3.9, -0.2], nod = 0, aside = 0, lean = 0, step = 0.3, sit, shoe = SHOE, loose = false }: Stand): Species => ({
  name: 'Fairway', high: 11, wide: 1.4, skins: [SKIN],
  make(b) {
    const [red, rim] = [paint(RIBBON), paint('#ecd9b4')]
    for (const k of [-1, 1]) b.part([k * 0.3, 0, 0], (c) => {
      if (sit) {
        const [knee, foot]: Corner[] = sit === 'seat' ? [[k * 0.12, 3.05, -1.75], [k * 0.05, 0.35, -1.85]] : [[k * 0.1, 3.5, -1.5], [k * 0.25, 2.72, -3.1]]
        c.add(worm([[0, 3.0, 0.1], knee, foot], [0.34, 0.28, 0.2], { sides: 12, steps: 16 }), paint('#efe2c4'))
        const toe: Corner = sit === 'seat' ? [foot[0], 0.15, foot[2] - 0.98] : [foot[0] + k * 0.1, foot[1] + 0.95, foot[2] - 0.35]
        c.add(worm([[foot[0], foot[1] - (sit === 'seat' ? 0.14 : 0.02), foot[2] + 0.24], [foot[0], foot[1] - 0.1, foot[2] - 0.3], toe], [0.22, 0.25, 0.17], { sides: 12 }), paint(shoe))
        return
      }
      const z = -k * step
      c.add(worm([[0, 3.2, 0], [0, 1.7, z * 0.4 - 0.08], [0, 0.35, z]], [0.27, 0.21, 0.19], { sides: 12 }), paint('#efe2c4'))
      c.add(worm([[0, 0.2, z + 0.24], [0, 0.22, z - 0.3], [0, 0.15, z - 0.72]], [0.22, 0.25, 0.17], { sides: 12, flat: 0.8 }), paint(shoe))
    })
    const [sin, cos] = [Math.sin(lean), Math.cos(lean)]
    const on = (p: V): Corner => [p[0], 3 + (p[1] - 3) * cos, p[2] - (p[1] - 3) * sin]
    const body = b.part([0, 3, 0], (c) => {
      // a long coat for the road, open in front
      c.add(loft([[-1.15, 1.0, 0.78], [-0.5, 0.84, 0.66], [0.7, 0.6, 0.48], [1.5, 0.55, 0.43], [2.6, 0.62, 0.42], [3.6, 0.7, 0.4], [4.05, 0.5, 0.34], [4.2, 0.24, 0.24]], { soft: 2.6, sides: 26 }), b.wear)
      c.add(loft([[-1.17, 1.03, 0.81], [-0.98, 0.99, 0.78]], { soft: 2.6, sides: 26 }), rim)
      c.add(slab([[-0.2, 4.1], [0.2, 4.1], [0.06, 1.7], [-0.06, 1.7]], -0.5, 0.12), paint('#e8b44a'))
      for (const k of [-1, 1]) c.add(slab([[k * 0.1, 4.12], [k * 0.42, 4.0], [k * 0.36, 2.9], [k * 0.05, 1.75]], -0.54, 0.1), rim)
      for (let i = 0; i < 3; i++) c.add(ball(0.13, 0.13, 0.08, [0.2, 1.35 - i * 0.62, -0.5 - i * 0.05], 10), paint(BRASS))
      c.add(worm([[0, 4.0, 0], [0, 4.6, -0.05]], [0.2, 0.19], { sides: 12, steps: 3 }), b.skin)
      c.add(worm([[-0.24, 4.22, -0.2], [0, 4.14, -0.34], [0.24, 4.22, -0.2]], [0.1, 0.14, 0.1], { sides: 8 }), red)
    })
    body.rotation.x = -lean
    b.part([0, 0, 0], (c) => [left, right].forEach((h, i) => {
      const k = i ? 1 : -1
      const from = on([k * 0.56, 6.75, 0])
      const mid: Corner = [(from[0] + h[0]) / 2 + k * 0.42, (from[1] + h[1]) / 2 - 0.25, (from[2] + h[2]) / 2 + 0.22]
      // the sleeve ends right at the wrist, however long the arm is
      const near = Math.min(0.14, 0.13 / v(h).distanceTo(v(mid)))
      const end = v(h).lerp(v(mid), near).toArray() as Corner
      c.add(worm([from, mid, end], [0.3, 0.27, 0.29], { sides: 14, steps: 14 }), b.wear).add(worm([v(h).lerp(v(mid), near + 0.1).toArray() as Corner, end], [0.33, 0.33], { sides: 14, steps: 2 }), rim)
    }))
    const head = b.part(on([0, 7.5, -0.05]), (c) => {
      const h = egg({ w: 0.56, d: 0.6, h: 1.05, y: 0.95, soft: 2.4, up: 2.3, jaw: (s) => 0.96 - 0.32 * Math.max(0, -s) ** 1.3 })
      c.add(h.solid(26, 16), b.skin)
      eyes(c, h, 0.25, 1.02, 0.36, 0.34, { turn: 0.28, out: 0.05, lid: 0.32, soft: 2.1, pupil: [0.42, 0.5] }, { color: paint('#8a7a94'), thick: 0.08, up: 0.12 })
      c.add(worm([[0, 1.0, h.front(0, 1.0) + 0.06], [0, 0.78, h.front(0, 0.8) - 0.2], [0, 0.56, h.front(0, 0.56) + 0.02]], [0.06, 0.12, 0.07], { sides: 10 }), deep(b.skin, 0.94))
      c.mouth([0, 0.36, h.front(0, 0.36) - 0.03], 0.56, 0.2, { thick: 0.055, open: 0.4, teeth: WHITE })
      const hair = paint('#f7f2ea')
      c.add(h.shell({ low: (a) => (Math.cos(a) > 0.55 ? 1.72 : 0.9), off: 0.05, sides: 34, rows: 7 }), hair)
      // both ears, tied up behind his head, so that they are never in the way
      if (loose) for (const k of [-1, 1]) c.add(worm([[k * 0.42, 1.2, 0.1], [k * 1.05, 1.5, 0.2], [k * 1.9, 1.3, 0.4], [k * 2.9, 0.5, 0.5], [k * 3.3, -0.5, 0.5]], [0.13, 0.27, 0.3, 0.24, 0.03], { sides: 12, steps: 26, flat: 0.5 }), b.skin)
      else for (const k of [-1, 1]) {
        c.add(worm([[k * 0.44, 1.0, 0.1], [k * 1.1, 1.5, 0.24], [k * 1.42, 2.3, 0.36], [k * 1.0, 2.85, 0.42], [k * 0.12, 2.3, 0.44]], [0.12, 0.25, 0.28, 0.24, 0.13], { sides: 12, steps: 26, flat: 0.5 }), b.skin)
        c.add(worm([[k * 0.08, 2.3, 0.46], [k * 0.36, 2.95, 0.5], [k * 0.72, 3.5, 0.5]], [0.13, 0.19, 0.015], { sides: 10, steps: 12, flat: 0.5 }), b.skin)
        c.add(worm([[k * 0.06, 2.24, 0.6], [k * 0.3, 1.8, 0.7], [k * 0.26, 1.2, 0.72]], [0.07, 0.12, 0.05], { sides: 8, steps: 8, flat: 0.4 }), red)
      }
      if (!loose) c.add(ball(0.5, 0.42, 0.44, [0, 2.28, 0.46], 14), red)
    })
    head.rotation.set(nod, aside, 0, 'YXZ')
    return (m) => { head.rotation.set(nod + Math.sin(m.time * 1.1) * 0.015, aside, Math.sin(m.time * 0.5) * 0.02, 'YXZ') }
  },
})
/** The wheel, by where it stands and the hand that holds it: a red mark on its rim, a counter, and the box. */
export function wheel(root: T.Object3D, foot: V, grip: V, box = true) {
  const r = 1.0
  const [x, y, z] = [foot[0], foot[1] + r, foot[2]]
  const over = v(grip).sub(v([x, y, z]))
  const top = v([x, y, z]).add(over.clone().multiplyScalar(1.12)).toArray() as V
  return soft(root, (c) => {
    const [brass, wood, ink] = [paint(BRASS), paint('#8a5a34'), paint(INK)]
    c.add([new T.TorusGeometry(r - 0.09, 0.1, 10, 40).rotateY(Math.PI / 2).translate(x, y, z)], ink)
    c.add([new T.TorusGeometry(r - 0.22, 0.05, 8, 40).rotateY(Math.PI / 2).translate(x, y, z)], brass)
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI + 0.3; const d: V = [0, Math.cos(a) * (r - 0.2), Math.sin(a) * (r - 0.2)]; c.add(worm([[x, y - d[1], z - d[2]], [x, y + d[1], z + d[2]]], [0.045, 0.045], { sides: 7, steps: 2 }), brass) }
    c.add([new T.BoxGeometry(0.24, 0.34, 0.26).rotateX(0.5).translate(x, y + Math.cos(0.5) * (r - 0.1), z + Math.sin(0.5) * (r - 0.1))], paint(RIBBON))
    c.add(ball(0.34, 0.34, 0.34, [x, y, z], 12), brass)
    c.add(worm([[x - 0.2, y, z], [x - 0.2, y + 0.4, z + 0.05], v([x, y, z]).add(over.clone().multiplyScalar(0.3)).toArray() as V], [0.05, 0.05], { sides: 7 }), brass).add(worm([[x + 0.2, y, z], [x + 0.2, y + 0.4, z + 0.05], v([x, y, z]).add(over.clone().multiplyScalar(0.3)).toArray() as V], [0.05, 0.05], { sides: 7 }), brass)
    c.add(worm([v([x, y, z]).add(over.clone().multiplyScalar(0.26)).toArray() as V, top], [0.075, 0.085], { sides: 9, steps: 3 }), wood)
    if (!box) return
    // it has never been opened
    const at = v([x, y, z]).add(over.clone().multiplyScalar(0.55))
    const [bx, by, bz] = [at.x, at.y, at.z - 0.5]
    c.add([new T.BoxGeometry(0.95, 0.55, 0.8).translate(bx, by, bz)], WHITE)
    c.add([new T.BoxGeometry(0.99, 0.08, 0.84).translate(bx, by + 0.2, bz)], paint('#e6dcf0'))
    for (const g of [new T.BoxGeometry(0.98, 0.58, 0.06), new T.BoxGeometry(0.06, 0.58, 0.83)]) c.add([g.translate(bx, by, bz)], paint(RIBBON))
    for (const k of [-1, 1]) c.add(worm([[bx, by + 0.3, bz], [bx + k * 0.22, by + 0.46, bz], [bx + k * 0.24, by + 0.32, bz + 0.05], [bx, by + 0.3, bz]], [0.035, 0.035], { sides: 6, steps: 9 }), paint(RIBBON))
    c.add(worm([[bx, by + 0.3, bz], [at.x, at.y + 0.42, at.z]], [0.03, 0.03], { sides: 6, steps: 3 }), paint(RIBBON))
  })
}
export type Look = Stand & { feel?: Feeling; look?: V; /** Where the wheel stands, from his feet, or none. */ wheel?: V | null; box?: boolean; size?: number; /** What his free hand does. */ does?: 'rest' | 'open' | 'point' | 'flat' | 'four'; palm?: V; to?: V; /** Both of his hands lie flat on what is in front of him. */ lays?: boolean; /** He writes: where the tip of his pencil is. */ pen?: V }
export function fairway(scene: T.Object3D, at: V, turn = 0, how: Look = {}) {
  const { feel = 'happy', look, wheel: stands = [-0.9, 0, -3.3], box = true, size = 1, does = 'rest' } = how
  const [left, right] = [how.left ?? [-0.9, 4.6, -1.5] as V, how.right ?? [1.0, 3.9, -0.2] as V]
  const a = grow(shape({ ...how, left, right }), { skin: SKIN, wear: LINEN, roll: dice(3), rest: feel, size })
  a.feel(feel)
  const own = new T.Group()
  own.position.set(...at)
  own.rotation.y = turn
  own.add(a.root)
  const all = new T.Group()
  all.scale.setScalar(size)
  own.add(all)
  const elbow = (k: number, h: V): V => [(k * 0.56 + h[0]) / 2 + k * 0.42, (6.75 + h[1]) / 2 - 0.25, h[2] / 2 + 0.22]
  if (stands) {
    wheel(all, stands, left, box)
    grab(all, { pose: 'hold', on: left, along: [left[0] - stands[0], left[1] - stands[1] - 1, left[2] - stands[2]], palm: [1, 0, 0], side: -1, from: elbow(-1, left), size: 0.72, colors: HIS_SLEEVE, bare: true })
  } else if (how.lays) hand(all, { pose: 'flat', at: left, to: [0.12, -0.04, -1], palm: [0, -1, 0], side: -1, from: elbow(-1, left), size: 0.7, colors: HIS_SLEEVE, bare: true })
  else hand(all, { pose: 'rest', at: left, to: v(left).sub(v(elbow(-1, left))).toArray() as V, palm: [1, 0, 0], side: -1, from: elbow(-1, left), size: 0.7, colors: HIS_SLEEVE, bare: true })
  if (how.pen) {
    // it lies between his thumb and two fingers, and its end leans back over them
    const [tip, far] = [v(how.pen), v(right).add(v([0.1, 0.75, 0.35]))]
    const way = far.clone().sub(tip).normalize()
    const on = tip.clone().addScaledVector(way, 0.34).toArray() as V
    grab(all, { pose: 'pinch', on, along: way.toArray() as V, to: v(on).sub(v(right)).toArray() as V, palm: [-0.35, -0.9, -0.1], side: 1, from: elbow(1, right), size: 0.7, colors: HIS_SLEEVE, bare: true })
    soft(all, (c) => c.add(worm([tip.clone().addScaledVector(way, 0.12).toArray() as V, tip.clone().addScaledVector(way, 1.5).toArray() as V], [0.07, 0.07], { sides: 8, steps: 2 }), paint(RIBBON)).add(worm([how.pen!, tip.clone().addScaledVector(way, 0.14).toArray() as V], [0.012, 0.07], { sides: 8, steps: 2 }), paint(INK)))
  } else if (how.lays) hand(all, { pose: 'flat', at: right, to: [-0.12, -0.04, -1], palm: [0, -1, 0], side: 1, from: elbow(1, right), size: 0.7, colors: HIS_SLEEVE, bare: true })
  else hand(all, { pose: does, at: right, to: how.to ?? (v(right).sub(v(elbow(1, right))).toArray() as V), palm: how.palm ?? [-1, 0, 0], side: 1, from: elbow(1, right), size: 0.7, colors: HIS_SLEEVE, bare: true })
  own.traverse((o) => { if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = !(o.material as T.Material).transparent })
  scene.add(own)
  if (look) a.look(v(look))
  return { root: own, alien: a }
}

/** What is in his book, line by line, seen from above. It lies on the ground at y 0, with its foot towards +z. The four columns never change, and the last one is the one. */
export type Line = [from: string, to: string, /** How many days until it opens. */ days: string, scenery: string]
export function ledger(scene: T.Object3D, at: V, lines: Line[], { size = 1, turn = 0, blank = 5 } = {}) {
  const g = build(scene, (m) => {
    m.box(0, 0, 0, 13.4, 0.3, 9.4, '#6a2f3a', true).box(-3.2, 0.3, 0, 6.2, 0.24, 8.9, '#f6e6c0', true).box(3.2, 0.3, 0, 6.2, 0.24, 8.9, '#fff3d4', true).box(0, 0.3, 0, 0.16, 0.26, 8.9, '#c9a878', true)
  }, at, turn)
  // what is written stands up, and is laid down
  const t = build(g, (m) => {
    const cols = [-5.9, -3.7, 0.55, 3.0]
    const mid = [-4.75, -1.7, 1.6, 4.6]
    for (const [i, h] of ['FROM', 'TO', 'OPENS IN', 'SCENERY'].entries()) m.word(h, mid[i], 3.5, 0, i === 3 ? 0.62 : 0.5, i === 3 ? RIBBON : INK)
    for (const x of cols.slice(1).filter((x) => x !== 0.55)) m.box(x - 0.1, -4.2, -0.02, 0.05, 8.1, 0.02, '#c98a7a', true)
    for (let i = 0; i <= lines.length + blank; i++) for (const s of [-1, 1]) m.box(s * 3.2, 2.72 - i * 0.98, -0.02, 5.9, 0.05, 0.02, i ? '#d8c49a' : INK, true)
    lines.forEach((l, i) => l.forEach((w, j) => { if (w) m.word(j === 2 ? `${w} ${w === '1' ? 'day' : 'days'}` : w, mid[j], 2.2 - i * 0.98, 0, j === 3 ? 0.72 : j === 0 && w.length > 9 ? 0.4 : 0.6, '#2f3f7a', { hand: true }) }))
  }, [0, 0.58, 0])
  t.rotation.x = -Math.PI / 2
  g.scale.setScalar(size)
  return g
}
/** Where a word of it is, for whoever is just writing it. */
export const inLedger = (line: number, col: 0 | 1 | 2 | 3, size = 1): V => [[-4.75, -1.7, 1.6, 4.6][col] * size, 0.58 * size, (-2.2 + line * 0.98) * size]

/** How he looks from all sides, to look at after changing him. Not for any page. */
export const FAIRWAY: Record<string, Panel> = {
  fairway: { size: [1600, 1000], share: 0.7, make: () => {
    const { scene } = stage({ sky: ['#ffd98f', '#ffd98f'], sun: '#fff0cc', way: [-0.55, 0.85, 0.75], power: 0.8, over: '#fffaf0', under: '#d8a878', much: 0.86, shade: 22 })
    build(scene, (m) => m.box(0, -1, 0, 60, 1, 30, '#e8a85a', true))
    const all = [fairway(scene, [-6.5, 0, 0], Math.PI - 0.35, { right: [1.9, 5.3, -1.2], does: 'open', palm: [-0.2, 1, 0], to: [0.8, 0.1, -0.7] }), fairway(scene, [0.4, 0, 0], -Math.PI / 2, { step: 0.7, lean: 0.06 }), fairway(scene, [6.8, 0, 0], -0.5)]
    return { scene, camera: lens(32, [0, 7, 24], [0, 5.4, 0]), reach: 100, who: all.map((o) => o.root), tick: (_: number, s: number) => { for (const o of all) o.alien.tick(s, 0, false) } }
  } },
}
