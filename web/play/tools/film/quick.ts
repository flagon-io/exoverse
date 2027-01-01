/**
 * The pictures of "A Quick Way Home", No. 3. The script is docs/comics/the-nine.md, and what is said over the
 * pictures is in content/comics/a-quick-way-home/issue.json. Neither of the two is ever shown whole, so their hands have to act.
 */
import * as T from 'three'
import type { Role } from '@/scene/people/cast'
import { deep, loft, type Ring, worm } from '@/engine/paint/clay'
import { paint } from '@/scene/people/species/kit'
import type { Mark } from '@/scene/kit/marks'
import { PLAIN } from '@/rules/people/looks'
import { dice } from '@/rules/base/rough'
import { cast, floor, hills, row } from './ages'
import type { Strip } from './band'
import { GRAVEL, landing } from './landing'
import { fairway, HIS_SLEEVE, inLedger, ledger } from './fairway'
import { type Dressed, grab, hand, type Pose, soft } from './hands'
import type { Printed } from './print'
import { type Air, build, flat, halo, lens, type Panel, settle, stage, v } from './scarf'
import { somebody } from './somebody'
import type { V } from './studio'
import { marker, onward } from './worlds'

const [INK, CREAM, WOOD, DARKWOOD, STRAW, TIN, RED, WHITE, STONE] = ['#2b2438', '#fff6e0', '#b9824c', '#7a5238', '#f2d488', '#c3ccd4', '#d8402f', '#ffffff', '#c9c4b8']
const KRAFT = '#c89a62'
/** Pells aren't people of the earth, and their hands say so. */
const [SKIN, DRESS, COAT] = ['#9a7ac8', '#4f9a86', '#3f64a8']
const MORNING: Air = { sky: ['#58b4e0', '#7cc8e8', '#a6dcec', '#cdeeea', '#eef6d8', '#fff0c0'], sun: '#fff3d0', way: [-0.55, 0.8, 0.5], power: 1, over: '#ffffff', under: '#b8b888', much: 0.8, shade: 60 }
const EVENING: Air = { sky: ['#2a2f66', '#3d3f7e', '#5f5594', '#96689c', '#d4838e', '#ffb27a'], sun: '#ffc89a', way: [-0.5, 0.5, 0.6], power: 0.7, over: '#b9b4ff', under: '#6a5a86', much: 0.7, stars: 70, shade: 90 }
const DARK: Air = { sky: ['#141a48', '#1b2356', '#243066', '#32407a', '#475690'], sun: '#a9b8ff', way: [0.4, 0.7, 0.5], power: 0.55, over: '#9aa6ff', under: '#3a3a70', much: 0.62, stars: 170, shade: 90 }
const ROOM: Air = { sky: ['#ffe9bd', '#ffe9bd'], sun: '#fff0cc', way: [-0.55, 0.85, 0.75], power: 0.8, over: '#fffaf0', under: '#d8a878', much: 0.86, shade: 22 }
const DIM: Air = { sky: ['#46487e', '#46487e'], sun: '#ffd0a0', way: [-0.5, 0.8, 0.8], power: 0.35, over: '#a9a8e8', under: '#5a4a72', much: 0.62, shade: 22 }

// ---------- hands ----------
const [HERS, HIS, OLD]: Dressed[] = [[SKIN, DRESS, '#7fc0ac'], [SKIN, COAT, '#2c4a80'], ['#b98f78', '#8a5a7a', '#6d4662']]
/** The spoon: tin, as long as a hand, and later the marks of a dog's four teeth on the side of the thumb. from: the end of its handle. */
export function spoon(scene: T.Object3D, from: V, to: V, face: V = [0, 1, 0], dots = true, k = 1) {
  const long = v(from).distanceTo(v(to))
  const g = soft(scene, (c) => {
    // seen from above: broad where one holds it, narrow at the neck
    const half: [number, number][] = [[0.004, 0.02], [0.03, 0.042], [0.09, 0.047], [0.3, 0.036], ...(dots ? [[0.325, 0.0345], [0.34, 0.028], [0.36, 0.028], [0.375, 0.0325], [0.445, 0.0285], [0.46, 0.0225], [0.48, 0.0225], [0.495, 0.026]] as [number, number][] : []), [0.55, 0.021], [0.68, 0.02], [0.75, 0.034]]
    const flatly = new T.Shape([...half.map(([x, z]) => new T.Vector2(x * long, z * long)), ...half.toReversed().map(([x, z]) => new T.Vector2(x * long, -z * long))])
    c.add([new T.ExtrudeGeometry(flatly, { depth: long * 0.026, bevelEnabled: true, bevelSize: long * 0.006, bevelThickness: long * 0.006, bevelSegments: 2 }).rotateX(Math.PI / 2).translate(0, long * 0.013, 0)], paint(TIN))
    // the bowl hangs below its rim, and one looks into it
    c.add([new T.SphereGeometry(1, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(long * 0.148, long * 0.06, long * 0.098).translate(long * 0.85, long * 0.012, 0)], paint('#a9b4be'))
    c.add([new T.CylinderGeometry(1, 1, 1, 32).scale(long * 0.15, long * 0.016, long * 0.1).translate(long * 0.85, long * 0.012, 0)], paint('#dde4ea'))
    c.add([new T.CylinderGeometry(1, 1, 1, 32).scale(long * 0.122, long * 0.004, long * 0.076).translate(long * 0.85, long * 0.022, 0)], paint('#97a4b1'))
    c.add([new T.CylinderGeometry(1, 1, 1, 24).scale(long * 0.07, long * 0.004, long * 0.036).translate(long * 0.875, long * 0.0245, long * 0.018)], paint('#b9c5cf'))
    // four teeth went into it: a pit each, longer than it is wide, darkest where the tooth stood
    if (dots) for (let i = 0; i < 4; i++) for (const [dx, wide, high, color] of [[0, 1.25, 0.0195, '#93a0ac'], [-0.35, 0.66, 0.0205, '#566371']] as const) {
      const r = long * 0.0105 * k * wide
      c.add([new T.CylinderGeometry(1, 1, 1, 18).scale(r * 1.55, long * 0.002, r * 0.72).translate(r * dx, 0, 0).rotateY(i % 2 ? 1.05 : -1.05).translate(long * (0.33 + i * 0.06), long * high, long * (i % 2 ? 0.0125 : -0.0125))], paint(color))
    }
  }, from)
  const x = v(to).sub(v(from)).normalize()
  const y = v(face)
  y.addScaledVector(x, -y.dot(x)).normalize()
  g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, x.clone().cross(y)))
  return g
}
const CORD = '#5a8fd0'
/** A pot in a cloth, with a cord around it both ways. ends: where the two ends of the cord go to, from the knot. Otherwise it is tied, and they hang. */
function bundle(scene: T.Object3D, at: V, k = 1, ends?: [V[], V[]]) {
  return soft(scene, (c) => {
    c.add([new T.SphereGeometry(1.05, 26, 18).scale(1, 0.8, 1).translate(0, 0.8, 0)], paint('#f4f0ff'))
    // the cloth is gathered at the top
    c.add(worm([[0, 1.45, 0], [0.02, 1.68, 0], [0, 1.86, 0.02]], [0.5, 0.2, 0.26], { sides: 14, steps: 7 }), paint('#f4f0ff'))
    const blue = paint(CORD)
    for (const a of [0.5, 0.5 + Math.PI / 2]) c.add(worm(Array.from({ length: 17 }, (_, i): V => { const h = -0.5 + (i / 16) * 4.14; const r = 1.1 * Math.cos(h); return [Math.cos(a) * r, 0.8 + Math.sin(h) * 0.88, Math.sin(a) * r] }), [0.085, 0.085], { sides: 9, steps: 34 }), blue)
    // a knot: one end over the other, and around
    c.add(worm([[-0.26, 1.72, 0.16], [-0.1, 1.9, 0.26], [0.14, 1.78, 0.3], [0.26, 1.6, 0.18]], [0.1, 0.12, 0.12, 0.1], { sides: 10, steps: 12 }), blue)
    c.add(worm([[0.25, 1.84, 0.12], [0.08, 1.66, 0.3], [-0.14, 1.62, 0.28], [-0.27, 1.6, 0.1]], [0.1, 0.12, 0.12, 0.1], { sides: 10, steps: 12 }), blue)
    c.add(worm([[-0.27, 1.6, 0.1], [-0.3, 1.72, -0.16], [0, 1.8, -0.27], [0.28, 1.7, -0.14], [0.26, 1.6, 0.18]], [0.095, 0.095], { sides: 10, steps: 14 }), blue)
    const [l, r] = ends ?? [[[-0.36, 1.92, 0.4], [-0.6, 1.62, 0.74], [-0.64, 1.2, 0.98], [-0.56, 0.86, 1.06]], [[0.34, 1.92, 0.38], [0.52, 1.66, 0.7], [0.5, 1.34, 0.92]]]
    for (const [from, way] of [[[-0.2, 1.82, 0.2], l], [[0.2, 1.8, 0.2], r]] as [V, V[]][]) {
      c.add(worm([from, ...way], [0.095, 0.095], { sides: 9, steps: way.length * 7 }), blue)
      const end = way.at(-1)!
      c.add([new T.SphereGeometry(0.125, 10, 8).translate(end[0], end[1], end[2])], blue)
    }
  }, at, k)
}

// ---------- somebody from behind ----------
type Back = { run?: number; /** Where each hand is, from the feet, with the front at -z. */ left?: V; right?: V; parcel?: boolean; stick?: V | null; sit?: boolean; /** What an empty hand does. */ hold?: [Pose, Pose]; /** Its right hand is held out this way, with the palm up, and something lies on it. */ give?: V; /** The color of her bun. */ hair?: string; more?: (m: Mark) => void }
const HAIR = '#4a2f28'
const STILL = { id: '', skull: 'wedge', mood: 'neutral', talk: undefined } as const
/** An apron, by what one sees of it from behind: a band, and a bow in the middle with both of its ends hanging down. */
const apron: Role['over'] = (c, over) => {
  const linen = paint('#fff8ea')
  c.add(loft([over(2.86, 0.025), over(2.9, 0.05), over(3.08, 0.05), over(3.12, 0.025)]), linen)
  const z = over(3)[2] + (over(3)[3] ?? 0) + 0.06
  for (const k of [-1, 1]) {
    c.add(worm([[0, 3.0, z], [k * 0.2, 3.14, z + 0.09], [k * 0.4, 3.1, z + 0.06], [k * 0.36, 2.92, z + 0.05], [k * 0.14, 2.94, z + 0.05], [0, 3.0, z]], [0.05, 0.085, 0.09, 0.085, 0.05], { sides: 9, steps: 20, flat: 0.55 }), linen)
    c.add(worm([[0, 2.98, z + 0.04], [k * 0.13, 2.7, z + 0.1], [k * (k > 0 ? 0.13 : 0.2), 2.36, z + 0.17], [k * 0.24, 2.0, z + 0.25]], [0.05, 0.075, 0.09, 0.1], { sides: 8, steps: 14, flat: 0.34 }), linen)
  }
  c.add([new T.SphereGeometry(0.085, 12, 9).scale(1, 1.1, 0.8).translate(0, 2.99, z + 0.06)], linen)
}
/** Straw, with a ribbon around it. It sits a little to the back, as she has work to do. */
const straw = (color: string): Role['hair'] => (c, k) => {
  const hair = paint(color)
  c.add(loft([[0.5, k.w * 0.8, k.d * 0.6, 0.16], [0.75, k.w * 1.0, k.d * 0.86, 0.12], [1.3, k.w * 1.03, k.d * 0.96, 0.08], [1.8, k.w * 0.96, k.d * 0.9, 0.06]], { soft: 2.4, sides: 22 }), hair)
  // a bun, low in the neck, wound up
  c.add([new T.SphereGeometry(0.37, 20, 14).scale(1.08, 0.92, 0.86).translate(0.02, 0.66, k.d + 0.2)], hair)
  for (const r of [0.17, 0.28]) c.add([new T.TorusGeometry(r, 0.035, 7, 22).scale(1.08, 0.92, 1).translate(0.02, 0.66, k.d + 0.2 + Math.sqrt(Math.max(0, 0.137 - r * r)) * 0.84)], deep(hair, 0.72))
}
const HERSELF: Role = { ...STILL, id: 'sessaly', over: apron, hair: straw(HAIR), looks: { ...PLAIN, skin: SKIN, hair: HAIR, cut: 'bald', top: 'gown', topColor: DRESS, shoes: '#6a3f34', footwear: 'boots', build: 'usual', wide: 1.2, shape: 0.5, chest: 0.4, tall: 5.8 } }
const strawhat = (p: { head: T.Group }, k = 1) => {
  const g = soft(p.head, (c) => {
    const brim = (y: number, r: number): Ring => [y, r, r * 0.96]
    c.add(loft([brim(-0.02, 0.8), brim(0.0, 1.66), brim(0.05, 1.74), brim(0.1, 1.66), brim(0.12, 0.8)], { soft: 2, sides: 34 }), paint(STRAW))
    c.add(loft([brim(0.06, 0.88), brim(0.4, 0.85), brim(0.68, 0.76), brim(0.8, 0.6), brim(0.84, 0.3)], { soft: 2.2, sides: 30 }), paint(STRAW))
    c.add(loft([brim(0.1, 0.92), brim(0.12, 0.925), brim(0.32, 0.9), brim(0.34, 0.88)], { soft: 2.1, sides: 30 }), paint(RED))
    // how it is woven
    for (const r of [1.12, 1.4]) c.add([new T.TorusGeometry(r, 0.014, 5, 44).rotateX(Math.PI / 2).scale(1, 1, 0.96).translate(0, 0.118, 0)], deep(paint(STRAW), 0.78))
  }, [0, 0.32, 0.03], k)
  g.rotation.set(0.1, 0, 0.03)
}
/** Her back, under a hat. That is all of her that anybody has drawn. */
function her(scene: T.Object3D, at: V, turn = 0, { run = 0, left = [-1.35, 2.9, -0.3], right = [1.5, 3.4, -0.7], parcel: with_ = false, stick = null, sit = false, hold = ['rest', 'rest'], give, hair = HAIR, more }: Back = {}) {
  const role = hair === HAIR ? HERSELF : { ...HERSELF, id: `sessaly${hair}`, hair: straw(hair) }
  const it = somebody(scene, role, at, turn, BIG, { run, sit: sit ? 1.15 : undefined })
  const { g } = it
  strawhat(it.p)
  const low = (h: V): V => (sit ? [h[0], h[1] - 1.95, h[2]] : h)
  const [l, r] = [low(left), low(right)]
  for (const [k, h] of [[-1, l], [1, r]] as const) {
    const inward: V = [-k, 0, 0]
    const by = it.hold(k, h, (from) => {
      const way = v(h).sub(v(from)).normalize().toArray() as V
      if (k > 0 && with_) return grab(g, { pose: 'hold', on: [h[0], h[1] - 0.2, h[2]], along: [1, 0, 0.25], palm: [0, 0, 1], side: 1, from: [h[0], h[1] + 2, h[2]], size: HAND, colors: HERS, bare: true })
      if (k > 0 && give) return hand(g, { pose: 'open', at: h, to: give, palm: [0.3, 1, 0], side: 1, from, size: HAND * 1.12, colors: HERS, bare: true, more: -0.04 })
      if (k < 0 && stick) return grab(g, { pose: 'hold', on: h, along: [stick[0] - h[0], stick[1] - h[1] - 1.6, stick[2] - h[2]], palm: inward, side: -1, from, size: HAND, colors: HERS, bare: true })
      return hand(g, { pose: hold[k > 0 ? 1 : 0], at: h, to: way, palm: inward, side: k, from, size: HAND, colors: HERS, bare: true })
    })
    const on = v(h).add(by).toArray() as V
    if (k > 0 && with_) bundle(g, [on[0], on[1] - 1.75, on[2]], 0.78, [[[-0.2, 2.1, 0.05], [0, 2.2, 0], [0.16, 2.1, 0]], [[0.9, 1.5, 0.45], [1.0, 1.05, 0.55]]])
    if (k < 0 && stick) build(g, (m) => { const end = v(stick); const top = v(on).add(v(on).sub(end).normalize().multiplyScalar(0.75)).toArray() as V; m.bar(top, stick, 0.16, DARKWOOD).orb(...top, 0.17, DARKWOOD) })
  }
  if (more) build(g, more)
  g.userData.her = true
  return g
}
/** A leg in plaster, from under the knee to the toes, which look out: wound around and around, with a splint of wood on either side. */
export function plaster(it: ReturnType<typeof somebody>, side: -1 | 1) {
  const shin = it.shins[side > 0 ? 1 : 0]
  for (const o of shin.userData.foot.children) o.visible = false
  soft(shin, (c) => {
    const white = paint('#fffdf6')
    c.add(loft([[-1.2, 0.2, 0.22], [-1.1, 0.24, 0.27], [-0.6, 0.24, 0.27], [-0.2, 0.28, 0.31], [0.1, 0.3, 0.33], [0.14, 0.24, 0.27]], { soft: 2.2, sides: 22 }), white)
    c.add(worm([[0, -1.1, 0.1], [0, -1.16, -0.1], [0, -1.17, -0.34], [0, -1.12, -0.52]], [0.2, 0.25, 0.23, 0.17], { sides: 16, steps: 12 }), white)
    for (let i = 0; i < 5; i++) c.add(worm(Array.from({ length: 13 }, (_, n): V => { const a = (n / 12) * Math.PI * 2; const r = 0.262 + i * 0.012; return [Math.cos(a) * r, -0.98 + i * 0.24 + Math.cos(a) * 0.05, Math.sin(a) * r * 1.12] }), [0.014, 0.014], { sides: 5, steps: 26 }), paint('#b9b2cc'))
    for (const k of [-1, 1]) c.add([new T.BoxGeometry(0.09, 1.34, 0.17).translate(k * 0.31, -0.5, 0)], paint(WOOD))
    for (const y of [-0.92, -0.12]) c.add(loft([[y - 0.06, 0.37, 0.3], [y, 0.39, 0.32], [y + 0.06, 0.37, 0.3]], { soft: 2.2, sides: 22 }), paint(RED))
    for (let i = 0; i < 4; i++) c.add([new T.SphereGeometry(0.075 - i * 0.008, 12, 9).translate(side * (-0.12 + i * 0.075), -1.12 + (i ? 0 : 0.01), -0.67 + i * 0.012)], paint(SKIN))
  })
}
/** The cap of somebody who looks after a lamp: a band, a flat top, a peak, and a small brass flame that nobody sees from here. */
export const keepers = (head: T.Object3D, color = '#2c4a80') => {
  const g = soft(head, (c) => {
    const ring = (y: number, r: number): Ring => [y, r, r * 0.97]
    c.add(loft([ring(-0.12, 0.93), ring(-0.1, 0.96), ring(0.16, 0.96), ring(0.18, 0.93)], { soft: 2.2, sides: 30 }), paint('#20365e'))
    c.add(loft([ring(0.14, 0.92), ring(0.34, 1.06), ring(0.46, 1.08), ring(0.55, 0.98), ring(0.58, 0.4)], { soft: 2.2, sides: 30 }), paint(color))
    c.add([new T.CylinderGeometry(1, 1, 0.09, 30, 1, false, Math.PI * 0.62, Math.PI * 0.76).scale(0.95, 1, 1.42).translate(0, -0.06, 0)], paint('#1a2a4a'))
    c.add([new T.SphereGeometry(0.1, 10, 8).scale(1, 1.4, 0.6).translate(0, 0.06, -0.95)], paint('#f2c84a'))
  }, [0, 0.32, 0.02])
  g.rotation.x = 0.04
  return g
}
/** Short and a bit curly, under the cap. */
const cropped = (color: string): Role['hair'] => (c, k) => { c.add(loft([[0.46, k.w * 0.72, k.d * 0.5, 0.24], [0.62, k.w * 0.98, k.d * 0.84, 0.14], [1.2, k.w * 1.03, k.d * 0.97, 0.07], [1.85, k.w * 0.9, k.d * 0.88, 0.05], [2.05, k.w * 0.5, k.d * 0.5, 0.05]], { soft: 2.4, sides: 22 }), paint(color)) }
/** A coat with a seam down the back, a half belt with two buttons, and a collar. */
const coat: Role['over'] = (c, over) => {
  const [navy, brass] = [paint('#2c4a80'), paint('#f2c84a')]
  const back = (y: number, off = 0.03) => over(y)[2] + (over(y)[3] ?? 0) + off
  c.add(loft([over(3.98, 0.05), over(4.06, 0.12), over(4.22, 0.05), over(4.26, 0)]), navy)
  c.add(worm([[0, 3.98, back(3.98)], [0, 3.6, back(3.6)], [0, 3.2, back(3.2)], [0, 2.7, back(2.7)]], [0.022, 0.022], { sides: 6, steps: 12 }), navy)
  c.add(worm([[-0.36, 3.0, back(3) - 0.05], [-0.18, 3.0, back(3) + 0.0], [0, 3.0, back(3) + 0.02], [0.18, 3.0, back(3)], [0.36, 3.0, back(3) - 0.05]], [0.075, 0.08, 0.075], { sides: 8, steps: 12, flat: 0.5 }), navy)
  for (const k of [-1, 1]) c.add([new T.SphereGeometry(0.055, 10, 8).scale(1, 1, 0.6).translate(k * 0.24, 3.0, back(3) + 0.03)], brass)
}
export const HIMSELF = (hair = '#4a2f28'): Role => ({ ...STILL, id: `tamm${hair}`, over: coat, hair: cropped(hair), looks: { ...PLAIN, skin: SKIN, hair, cut: 'bald', top: 'hoodie', topColor: COAT, bottom: 'trousers', bottomColor: '#4a4560', shoes: '#5a3a2c', footwear: 'boots', build: 'broad', shape: -0.5, tall: 5.8 } })
/** The two of them are as tall as each other, and their hands belong to them. */
export const [BIG, HAND] = [1.36, 0.52]
/** His back, sitting: a coat, and a cap. */
const his = (scene: T.Object3D, at: V, turn = 0, leg?: V) => {
  const it = somebody(scene, HIMSELF(), at, turn, BIG, { sit: 1.05, leg: leg && { to: leg, side: -1, down: 1.5 } })
  keepers(it.p.head)
  if (leg) plaster(it, -1)
  for (const k of [-1, 1] as const) { const h: V = [k * 0.62 + (leg ? Math.sign(leg[0]) * 0.5 : 0), 1.7, -1.35]; it.hold(k, h, (from) => hand(it.g, { pose: 'rest', at: h, to: [-k * 0.4, -0.35, -1], palm: [0, -1, 0.1], side: k, from, size: HAND, colors: HIS, bare: true })) }
  return it.g
}
/** The dog: long in the body, short in the leg, with one brown ear and an opinion about spoons. Its front is at -z. */
export const dog = (scene: T.Object3D, at: V, turn = 0, { sit = false, reach = false, bite = false } = {}) => {
  const [fur, brown, ink, tin] = ['#efe3cf', '#8a5a3c', INK, '#aab6c0'].map(paint)
  const [hy, hz] = sit ? [3.0, -0.62] : reach ? [2.3, -2.1] : [2.75, -1.42]
  const g = soft(scene, (c) => {
    const ball = (x: number, y: number, z: number, r: number, color: T.Color, k: V = [1, 1, 1]) => c.add([new T.SphereGeometry(r, 20, 14).scale(...k).translate(x, y, z)], color)
    if (sit) {
      // on its hind legs, with a straight back
      c.add(worm([[0, 0.62, 0.72], [0, 1.0, 0.42], [0, 1.7, 0.02], [0, 2.3, -0.3], [0, 2.75, -0.45]], [0.62, 0.74, 0.62, 0.48, 0.4], { sides: 18, steps: 18 }), fur)
      for (const k of [-1, 1]) {
        c.add(worm([[k * 0.5, 0.75, 0.62], [k * 0.66, 0.72, 0.16], [k * 0.62, 0.3, 0.02], [k * 0.6, 0.16, -0.34]], [0.42, 0.44, 0.24, 0.2], { sides: 14, steps: 14 }), fur)
        c.add(worm([[k * 0.3, 1.9, -0.28], [k * 0.36, 1.1, -0.5], [k * 0.36, 0.3, -0.52], [k * 0.38, 0.14, -0.72]], [0.27, 0.22, 0.18, 0.2], { sides: 12, steps: 14 }), fur)
      }
      c.add(worm([[0, 0.55, 1.2], [0.3, 0.6, 1.75], [0.5, 1.05, 2.05], [0.42, 1.5, 2.1]], [0.2, 0.17, 0.14, 0.06], { sides: 10, steps: 14 }), fur)
    } else {
      const low = reach ? 0.36 : 0
      c.add(worm([[0, 1.72, 1.15], [0, 1.78, 0.5], [0, 1.66 - low * 0.3, -0.25], [0, 1.78 - low, -0.85], [0, 1.95 - low, -1.15]], [0.5, 0.6, 0.64, 0.62, 0.42], { sides: 18, steps: 20 }), fur)
      c.add(worm([[0, 1.85 - low, -0.95], [0, (2.15 + hy) / 2 - 0.15, (hz - 0.95) / 2], [0, hy - 0.1, hz + 0.1]], [0.46, 0.4, 0.42], { sides: 14, steps: 10 }), fur)
      // one leg after the other, and none of them straight
      for (const [x, z, f, hind] of [[-0.33, 0.95, 0.5, 1], [0.33, 0.95, -0.35, 1], [-0.33, -0.75, reach ? -1.0 : -0.5, 0], [0.33, -0.75, reach ? -1.3 : 0.4, 0]]) {
        const top = hind ? 1.6 : 1.6 - low
        c.add(worm([[x, top, z], [x * 1.1, 0.98, z + f * 0.35 + (hind ? -0.12 : 0.1)], [x * 1.1, 0.5, z + f * 0.75 + (hind ? 0.2 : 0)], [x * 1.1, 0.16, z + f], [x * 1.1, 0.13, z + f - 0.22]], [hind ? 0.42 : 0.33, 0.27, 0.17, 0.17, 0.15], { sides: 12, steps: 16 }), fur)
      }
      c.add(worm([[0, 1.95, 1.45], [0.06, 2.4, 1.85], [0.12, 2.95, 1.9], [0.1, 3.3, 1.62]], [0.2, 0.17, 0.13, 0.05], { sides: 10, steps: 14 }), fur)
      ball(0.3, 1.98, 0.55, 0.44, brown, [0.75, 0.6, 1.1])
    }
    // the head: round, with a long soft nose
    ball(0, hy, hz, 0.66, fur, [1, 0.94, 1.02])
    ball(0.3, hy + 0.12, hz - 0.12, 0.47, brown, [0.85, 0.95, 1.02])
    c.add(worm([[0, hy - 0.08, hz - 0.4], [0, hy - 0.18, hz - 0.85], [0, hy - 0.19, hz - 1.12]], [0.42, 0.34, 0.25], { sides: 16, steps: 10 }), fur)
    ball(0, hy - 0.06, hz - 1.33, 0.16, ink, [1.15, 0.85, 0.8])
    for (const k of [-1, 1]) {
      ball(k * 0.26, hy + 0.2, hz - 0.62, 0.095, ink)
      c.add(worm([[k * 0.42, hy + 0.46, hz + 0.04], [k * 0.72, hy + 0.4, hz + 0.06], [k * 0.84, hy - 0.02, hz - 0.02], [k * 0.76, hy - 0.4, hz - 0.08]], [0.13, 0.25, 0.27, 0.11], { sides: 12, steps: 14, flat: 0.45 }), brown)
    }
    if (bite) {
      // the lower jaw is under it, and the spoon goes through
      c.add(worm([[0, hy - 0.42, hz - 0.4], [0, hy - 0.52, hz - 0.8], [0, hy - 0.5, hz - 1.08]], [0.26, 0.22, 0.14], { sides: 12, steps: 8 }), fur)
      c.add(worm([[-1.7, hy - 0.38, hz - 0.86], [0, hy - 0.38, hz - 0.86], [1.2, hy - 0.38, hz - 0.86]], [0.11, 0.08, 0.08], { sides: 10, steps: 8 }), tin)
      ball(1.62, hy - 0.38, hz - 0.86, 0.5, tin, [1, 0.42, 0.72])
      ball(1.62, hy - 0.3, hz - 0.86, 0.42, paint('#e4ebf0'), [1, 0.38, 0.72])
    }
  }, at)
  g.rotation.y = turn
  return g
}

// ---------- where it is ----------
/** There is only one in the whole meadow. */
const birch = (scene: T.Object3D, at: V, k = 1, turn = 0) => { const g = build(scene, (m) => { m.can(0, 0, 0, 0.62, 13, '#fbfaf4', 0.36, 10).each(9, (i) => m.box(i % 2 ? 0.25 : -0.22, 1.2 + i * 1.25, 0.38, 0.55, 0.22, 0.4, INK, true)).bar([0, 8.5, 0], [2.6, 11.4, 0.2], 0.3, '#fbfaf4').bar([0, 7.4, 0], [-2.3, 10.6, 0.2], 0.3, '#fbfaf4'); for (const [x, y, z, r, c] of [[0, 14.6, 0, 3.3, '#c6e05a'], [2.9, 12.2, 0.5, 2.3, '#b4d44a'], [-2.6, 11.6, 0.5, 2.2, '#b4d44a'], [0.6, 11.4, 1.6, 1.9, '#d2ea6a']] as const) m.orb(x, y, z, r, c, 0.95) }, at, turn); g.scale.setScalar(k); return g }
/** open: its door hangs open, and there is no light inside. */
export const cottage = (m: Mark, wall: string, roof: string, open = false) => (open ? m.box(-2.6, 0, 5.12, 3.2, 5.6, 0.42, INK, true).slab([[-4.2, 0.1, 5.4], [-5.5, 0.1, 7.7], [-5.5, 5.4, 7.7], [-4.2, 5.4, 5.4]], 0.3, DARKWOOD) : m).box(0, 0, 0, 13, 7.5, 10, wall, true).cut([[-8, 7.5], [8, 7.5], [0, 14]], 0, 11.6, roof).box(3.6, 9.6, -2, 1.8, 5, 1.8, '#a86a5a', true).box(-2.6, 0, open ? 4.8 : 5.1, 3, 5.4, 0.4, DARKWOOD, true).orb(-1.6, 2.6, open ? 4.8 : 5.4, 0.2, '#f2c84a').box(3, 2.6, 5.1, 3.4, 3, 0.4, WHITE, true).box(3, 2.9, 5.25, 2.8, 2.4, 0.3, '#6ab0c8', true).box(3, 2.4, 5.6, 3.8, 0.7, 0.9, RED, true)
export const fence = (scene: T.Object3D, at: V, many: number, turn = 0, board = false) => build(scene, (m) => { if (board) m.box((many - 1) * 0.75, 3.45, 0.1, many * 1.5, 0.22, 1.7, WHITE, true); m.each(many, (i) => m.box(i * 1.5, 0, 0, 0.75, 3, 0.3, WHITE, true).cut([[i * 1.5 - 0.37, 3], [i * 1.5 + 0.37, 3], [i * 1.5, 3.5]], 0, 0.3, WHITE)).box((many - 1) * 0.75, 1.9, -0.25, many * 1.5, 0.34, 0.25, WHITE, true).box((many - 1) * 0.75, 0.8, -0.25, many * 1.5, 0.34, 0.25, WHITE, true) }, at, turn)
const high = (x: number, z: number) => 1.6 * Math.sin(x / 26 + 0.6) * Math.cos(z / 31) + Math.max(0, -z - 40) * 0.12 + Math.max(0, -z - 120) * 0.1
const blossoms = (scene: T.Object3D, seed: number, clear: (x: number, z: number) => boolean, many = 90) => { const roll = dice(seed); build(scene, (m) => m.each(many, (i) => { const [x, z] = [(roll() - 0.5) * 90, 14 - roll() * 60]; if (!clear(x, z)) return; const h = 0.5 + roll() * 0.5; m.can(x, high(x, z) - 0.1, z, 0.06, h, '#5a9a3e', 0.05, 5).orb(x, high(x, z) + h, z, 0.24, ['#ffffff', '#ffe04a', '#ff8fae'][i % 3], 0.6) })) }
/** The path, from the left to the right, as it always goes. */
function meadow(air: Air = MORNING, along: [number, number][] = [[-120, 8], [-40, 2], [0, 0], [40, -2], [120, -8]], color = '#74ac60', strip: Strip = GRAVEL) {
  const { scene } = stage(air)
  hills(scene, color, high, along, strip, 1.9)
  return { scene, on: (x: number, z: number, h = 0): V => [x, high(x, z) + h, z] }
}
/** Her kitchen. The back wall is at z -8, and on it from the left to the right: the window, the clock, her drawing, a hook, the front door, and the slate. */
const CHALK: V = [6.2, 0, -7.9]
type Room = { air?: Air; /** How far to the right the sun lies on the floor, from the foot of the table on. */ sun?: number | null; clock?: number; /** The way into the pantry. 0: its own door. Up to 1: only the frame. 1: a portal. */ drawn?: number; /** Set: nothing hangs in front of it. */ ajar?: number | null; coat?: boolean; pane?: string }
/** The pantry, in the wall next to the front door. */
function pantry(scene: T.Object3D, part: number, shut = false) {
  const [x, , z] = CHALK
  if (part >= 1) { door(scene, CHALK); if (shut) curtain(scene, [x, 0, z + 0.75], 1); return }
  if (part > 0) build(scene, (m) => { m.box(x, 0, z, 4.8, 8.6, 0.1, '#5a4260', true); for (const y of [2.3, 4.6, 6.6]) m.box(x, y, z + 0.15, 4.7, 0.2, 0.3, DARKWOOD, true).each(4, (i) => m.can(x - 1.7 + i * 1.12, y + 0.2, z + 0.2, 0.36, 0.8 + ((i * 3 + y) % 3) * 0.16, ['#e8a05a', '#d86a5a', '#8fb86a', '#e8d08a'][(i + Math.round(y)) % 4], 0.34, 12)) })
  door(scene, CHALK, { part: 0 })
  if (part === 0) build(scene, (m) => { m.box(x, 0.05, z + 0.12, 4.7, 8.5, 0.24, '#c98a4e', true).box(x, 1.0, z + 0.26, 3.3, 2.7, 0.12, '#dba566', true).box(x, 4.8, z + 0.26, 3.3, 2.9, 0.12, '#dba566', true).orb(x + 1.95, 4.3, z + 0.5, 0.24, '#f2c84a') })
}
/** A checked curtain on a rod. much: how far it is drawn, from the left. */
function curtain(scene: T.Object3D, [x, y, z]: V, much: number, w = 5.4, h = 8.7) {
  return build(scene, (m) => {
    const n = Math.max(2, Math.round(9 * much))
    m.bar([x - w / 2 - 0.5, y + h + 0.1, z], [x + w / 2 + 0.5, y + h + 0.1, z], 0.2, DARKWOOD)
    m.each(n, (i) => { const k = x - w / 2 + ((i + 0.5) / n) * w * much; const f = (w * much) / n; m.box(k, y + 0.3, z + (i % 2 ? 0.16 : 0), f * 1.04, h - 0.25, 0.3, i % 2 ? '#fff6e4' : '#e4eefa', true); for (const t of [0.2, 0.45, 0.7, 0.92]) m.box(k, y + h * t, z + (i % 2 ? 0.33 : 0.17), f * 1.04, 0.24, 0.02, '#4f8fc8', true) })
  })
}
/** Half of a lump of blue glass: rough all around, and straight where it broke. */
function glass(scene: T.Object3D, at: V, k = 1, turn = 0, lean = 0) {
  const g = build(scene, (m) => m.cut([[-0.95, 0], [0.72, 0], [0.86, 1.5], [0.2, 1.86], [-0.62, 1.5], [-1.16, 0.74]], 0, 0.9, '#3f97ff').cut([[-0.72, 0.2], [0.1, 0.24], [-0.06, 1.3], [-0.5, 1.2], [-0.92, 0.72]], 0.47, 0.04, '#8fd0ff').cut([[0.3, 0.5], [0.6, 0.3], [0.68, 1.3], [0.36, 1.46]], 0.47, 0.04, '#d6f0ff'), at, turn)
  g.rotation.z = lean
  g.scale.setScalar(k)
  return g
}
function kitchen({ air = ROOM, sun = 0, clock = 0.5, drawn = 0, ajar = null, coat = false, pane = '#a6dcec' }: Room = {}) {
  const { scene, light } = stage(air)
  const night = air === DIM
  build(scene, (m) => {
    m.each(24, (i) => m.box(-34 + i * 3, -0.4, 4, 2.94, 0.4, 28, i % 2 ? '#d8a066' : '#e0ac72', true))
    m.box(0, 0, -8.6, 80, 17, 1, night ? '#c8a888' : '#ffd98f', true).box(0, 0, -8, 80, 0.9, 0.3, '#c98a4e', true).box(0, 12.6, -8, 80, 0.4, 0.4, '#c98a4e', true)
    // the window
    m.box(-9, 4, -8, 7.4, 7.2, 0.6, WHITE, true).box(-9, 4.4, -7.75, 6.6, 6.4, 0.4, pane, true).box(-9, 4.4, -7.5, 0.3, 6.4, 0.3, WHITE, true).box(-9, 7.5, -7.5, 6.6, 0.3, 0.3, WHITE, true).box(-9, 3.6, -7.4, 8.2, 0.45, 1.6, WHITE, true)
    m.can(-11.4, 4.05, -7.2, 0.5, 0.9, '#d86a3a', 0.62, 12).orb(-11.4, 5.4, -7.2, 0.75, '#5a9a3e', 1.05)
    // the front door, on its bad hinge
    m.box(14.4, 0, -8, 5.8, 9.6, 0.5, DARKWOOD, true).box(14.4, 0, -7.7, 4.8, 8.9, 0.4, '#4a8ab8', true).box(14.4, 1.0, -7.45, 3.4, 2.9, 0.2, '#6aa6cc', true).box(14.4, 5, -7.45, 3.4, 2.9, 0.2, '#6aa6cc', true).orb(16.2, 4.4, -7.2, 0.3, '#f2c84a').box(12.2, 7.2, -7.4, 1.3, 0.4, 0.3, INK, true).bar([12.0, 1.8, -7.35], [13.1, 1.3, -7.35], 0.4, INK)
    m.box(10, 8, -7.9, 2.2, 0.6, 0.4, WOOD, true).bar([10, 8.2, -7.7], [10, 7.9, -6.9], 0.22, INK)
    if (coat) m.cut([[9, 7.9], [11, 7.9], [11.8, 3.2], [8.3, 3.2]], -7.1, 0.7, COAT).bar([9, 7.6, -7], [8.2, 4.6, -6.8], 0.6, COAT).bar([11, 7.6, -7], [11.9, 4.6, -6.8], 0.6, COAT).box(10, 3.2, -6.7, 0.12, 4.6, 0.12, '#2c4a80', true).orb(9.4, 0.5, -6.6, 0.55, '#5a3a2c', 0.8, 1.6).orb(10.7, 0.5, -6.5, 0.55, '#5a3a2c', 0.8, 1.6).can(9.4, 0.6, -7, 0.45, 1.7, '#5a3a2c').can(10.7, 0.6, -6.9, 0.45, 1.7, '#5a3a2c')
  })
  face(scene, [-1.6, 9.2, -7.9], 1.55, clock)
  slate(scene, [19.6, 4.4, -7.8])
  if (sun !== null) { const x = -3.7 - sun; lay(scene, [[x, -4.6], [x + 6, -4.6], [x + 9.4, 1.6], [x + 3.2, 1.6]], 0.03, night ? '#c98a72' : '#fff4bc') }
  build(scene, (m) => { m.box(0, 3.3, 0, 9, 0.4, 5, '#e8b87a', true); for (const [x, z] of [[-4, -2], [4, -2], [-4, 2], [4, 2]]) m.box(x, 0, z, 0.55, 3.3, 0.55, '#c98a4e', true) }, [-4.6, 0, -1.4])
  pantry(scene, drawn, ajar === null)
  light.position.multiplyScalar(0.4)
  return { scene }
}
const lay = (scene: T.Object3D, points: [number, number][], y: number, color: string) => { const o = new T.Mesh(new T.ShapeGeometry(new T.Shape(points.map(([x, z]) => new T.Vector2(x, z)))), flat(color, 0.78)); o.rotation.x = Math.PI / 2; o.position.y = y; scene.add(o); return o }
/** clock: how much of the hour the large hand has gone. It always goes on twelve. */
function face(scene: T.Object3D, at: V, r: number, clock: number, scratches = true) {
  return build(scene, (m) => {
    m.cut(Array.from({ length: 32 }, (_, i): [number, number] => [Math.cos((i / 32) * 6.2832) * r * 1.16, Math.sin((i / 32) * 6.2832) * r * 1.16]), 0, 0.3, '#c0553f').cut(Array.from({ length: 32 }, (_, i): [number, number] => [Math.cos((i / 32) * 6.2832) * r, Math.sin((i / 32) * 6.2832) * r]), 0.18, 0.1, CREAM)
    m.each(12, (i) => { const a = (i / 12) * Math.PI * 2; const big = i % 3 === 0; m.bar([Math.sin(a) * r * (big ? 0.76 : 0.84), Math.cos(a) * r * (big ? 0.76 : 0.84), 0.26], [Math.sin(a) * r * 0.93, Math.cos(a) * r * 0.93, 0.26], r * (big ? 0.07 : 0.035), INK) })
    // every push backward is one stroke, five to a bundle
    if (scratches) m.each(2, (i) => { const x = r * (-0.29 + i * 0.46); m.each(4, (j) => m.bar([x + j * r * 0.07, -0.63 * r, 0.27], [x + j * r * 0.07, -0.44 * r, 0.27], r * 0.029, '#a8743f')).bar([x - r * 0.05, -0.6 * r, 0.29], [x + r * 0.26, -0.47 * r, 0.29], r * 0.029, '#a8743f') })
    const [h, l] = [(Math.PI * 2 * (12 + clock)) / 12, Math.PI * 2 * clock]
    m.bar([0, 0, 0.3], [Math.sin(h) * r * 0.5, Math.cos(h) * r * 0.5, 0.3], r * 0.1, INK).bar([0, 0, 0.36], [Math.sin(l) * r * 0.8, Math.cos(l) * r * 0.8, 0.36], r * 0.065, INK).orb(0, 0, 0.36, r * 0.09, '#c0553f')
  }, at)
}
const slate = (scene: T.Object3D, at: V, k = 1) => { const g = build(scene, (m) => { m.box(0, 0, 0, 4, 5, 0.3, WOOD, true).box(0, 0.3, 0.12, 3.4, 4.4, 0.2, '#38464c', true); for (const [t, y] of [['EGGS 3', 4.3], ['FLOUR 5', 3.45], ['SOAP 2', 2.6], ['LAMP OIL 9', 1.75]] as const) m.word(t, 0, y, 0.26, 0.74, '#f6f6f0', { hand: true }); m.box(0, 0, 0.35, 3, 0.18, 0.5, WOOD, true).bar([0.5, 0.28, 0.45], [1.2, 0.28, 0.4], 0.16, WHITE) }, at); g.scale.setScalar(k); return g }
/** A line of chalk: flat, and nowhere quite as wide as anywhere else. */
export function stroke(points: [number, number][], thick: number, z: number, color: string, much = 1) {
  const roll = dice(points.length * 7 + Math.round(points[0][1] * 10) + 3)
  const all: [number, number][] = [points[0]]
  points.slice(1).forEach(([x, y], i) => { const [a, b] = points[i]; const n = Math.max(1, Math.round(Math.hypot(x - a, y - b) / 0.35)); for (let j = 1; j <= n; j++) all.push([a + ((x - a) * j) / n + (roll() - 0.5) * 0.05, b + ((y - b) * j) / n + (roll() - 0.5) * 0.05]) })
  const sides = all.map(([x, y], i) => { const [a, b] = [all[Math.max(0, i - 1)], all[Math.min(all.length - 1, i + 1)]]; const [dx, dy] = [b[0] - a[0], b[1] - a[1]]; const l = Math.hypot(dx, dy) || 1; return [-1, 1].map((k) => { const w = (k * thick * (0.72 + roll() * 0.5)) / 2; return new T.Vector2(x - (dy / l) * w, y + (dx / l) * w) }) })
  const o = new T.Mesh(new T.ShapeGeometry(new T.Shape([...sides.map((p) => p[0]), ...sides.map((p) => p[1]).reverse()])), flat(color, much))
  o.position.z = z
  return o
}
/** Blue light, as it looks in a frame: rings that have been stirred. One picture for all of them. */
let stirred: T.Texture | null = null
function blue() {
  if (stirred) return stirred
  const c = document.createElement('canvas')
  ;[c.width, c.height] = [640, 1024]
  const p = c.getContext('2d')!
  p.fillStyle = '#2f8dff'
  p.fillRect(0, 0, 640, 1024)
  p.lineCap = 'round'
  // each ring is a flat band, thick in the middle and gone at both ends, and lies a bit askew
  const band = (r: number, from: number, long: number, thick: number, color: string) => {
    const n = 40
    const side = (k: number) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; const a = from + long * t; const w = r + k * thick * Math.sin(Math.PI * t) + 14 * Math.sin(a * 3 + r); return [320 + Math.cos(a) * w * 0.62, 512 + Math.sin(a) * w] })
    p.fillStyle = color
    p.beginPath()
    ;[...side(-1), ...side(1).reverse()].forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)))
    p.fill()
  }
  for (const [r, from, long, thick, color] of [[600, 0.4, 2.4, 34, '#1b66d8'], [560, 3.3, 2.6, 30, '#1b66d8'], [470, 1.5, 2.9, 26, '#5fb2ff'], [430, 4.6, 2.1, 22, '#5fb2ff'], [350, 0.1, 2.6, 24, '#1f70e4'], [300, 3.2, 2.7, 22, '#8fd0ff'], [215, 1.0, 2.9, 20, '#5fb2ff'], [165, 4.2, 2.4, 17, '#d6f0ff'], [90, 0.6, 3.2, 14, '#8fd0ff']] as const) band(r, from, long, thick, color)
  p.fillStyle = '#e8f7ff'
  p.beginPath()
  p.ellipse(320, 512, 22, 34, 0.3, 0, 7)
  p.fill()
  stirred = new T.CanvasTexture(c)
  stirred.colorSpace = T.SRGBColorSpace
  return stirred
}
/** A portal, as everybody builds them: the frame of a door, a lump of blue glass wedged into its top, and light that fills it from edge to edge. part: under 1 it isn't lit yet. */
function door(scene: T.Object3D, at: V, { part = 1, w = 4.8, h = 8.6, wood = WOOD, glow = true }: { part?: number; w?: number; h?: number; wood?: string; glow?: boolean } = {}) {
  const g = new T.Group()
  g.position.set(...at)
  scene.add(g)
  const t = Math.max(0.3, w * 0.115)
  if (part >= 1) {
    const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: blue(), side: T.DoubleSide, fog: false }))
    o.position.set(0, h / 2, 0.02)
    g.add(o)
    if (glow) { const l = new T.PointLight('#5fb2ff', w * h * 1.6, w * 4, 1.6); l.position.set(0, h * 0.5, w * 0.5); g.add(l) }
  }
  build(g, (m) => {
    for (const k of [-1, 1]) m.box(k * (w / 2 + t / 2), 0, 0, t, h + t, t * 1.3, wood, true)
    m.box(0, h, 0, w + t * 2.9, t * 1.15, t * 1.5, wood, true).box(0, -0.02, 0, w + t * 2, t * 0.35, t * 1.5, DARKWOOD, true)
    // the glass
    m.cut([[-t * 0.85, h + t * 1.0], [t * 0.2, h + t * 1.25], [t * 0.95, h + t * 0.5], [t * 0.4, h - t * 0.55], [-t * 0.55, h - t * 0.4]], t * 0.55, t * 0.7, part >= 1 ? '#8fd0ff' : '#3a7fd8')
  })
  return g
}
/** What one sees from her window. lights: where one is on, as [how far to the side, how far away, how large]. */
function view(air: Air, lamp: boolean, { hands = false, doors = 0, second = false, near = 7.5, /** Nights that she has counted, on the wall next to it. */ nights = 0 } = {}) {
  const { scene } = stage(air)
  const night = air !== MORNING
  hills(scene, night ? (air === DARK ? '#545a86' : '#6a6a9a') : '#74ac60', (x, z) => 5 * Math.sin(x / 40 + 0.5) * Math.cos(z / 52) + Math.max(0, -z - 60) * 0.035 - 9, [[0, 0], [4, -26], [-9, -48], [0, -68]], GRAVEL, 1.9)
  const up = (x: number, z: number) => 5 * Math.sin(x / 40 + 0.5) * Math.cos(z / 52) + Math.max(0, -z - 60) * 0.035 - 9
  const rings: ReturnType<typeof halo>[] = []
  const post = (x: number, z: number, k: number, on: boolean) => { build(scene, (m) => { m.can(0, 0, 0, 0.6, 9, INK, 0.4, 8).box(0, 9, 0, 3, 3.4, 3, INK, true); if (on) m.glow(0, 10.6, 0, 1.9, '#ffe08a') }, [x, up(x, z), z]).scale.setScalar(k); if (on) rings.push(halo(scene, [x, up(x, z) + 10.6 * k, z + 2], 9 * k, '#ffd060', 0.3)) }
  // his is the next world but one, and one can see his lamp from here. It hangs in the open sky, well above the hills: it is no ball on a lawn
  const HIS_WORLD = { at: [-14, 44, -260] as V, r: 15, sea: night ? '#4a5aa0' : '#7fa0e0', land: night ? '#8a86b8' : '#ffe08a' }
  onward(scene, [1, up(1, -73) - 0.3, -73], [12, up(12, -100) + 13, -100], HIS_WORLD, { wide: 2.6, k: 1.3 })
  // as large as it is to her, and not as it would be from here
  build(scene, (m) => { m.can(0, 0, 0, 0.6, 9, INK, 0.4, 8).box(0, 8.6, 0, 3.4, 4.2, 3, INK, true); if (lamp) m.shine(0, 9.1, 1.6, 2.5, 3.2, 0.1, '#ffe9a0') }, [-22, 55.5, -254]).scale.setScalar(2.1)
  if (lamp) rings.push(halo(scene, [-22, 78, -250], 23, '#ffd060', 0.34))
  if (second) post(4, -96, 0.6, true)
  const roll = dice(77)
  const marks: { o: T.Object3D; at: number }[] = []
  if (doors) row(doors, (i) => { const z = -50 - roll() * 210; const x = (roll() - 0.5) * (70 - z * 0.95); if (Math.abs(x - 4) < 11 && z < -80) return; const o = build(scene, (m) => m.shine(0, 0, 0, 3, 5.4, 0.3, '#5fb8ff').box(-1.8, 0, 0.1, 0.7, 6, 0.6, '#3a2a48', true).box(1.8, 0, 0.1, 0.7, 6, 0.6, '#3a2a48', true).box(0, 5.4, 0.1, 5, 0.8, 0.7, '#3a2a48', true)); o.position.set(x, up(x, z), z); marks.push({ o, at: i / doors }) })
  build(scene, (m) => {
    const [F, D] = night ? ['#8a7aa8', '#5a4a78'] : [WHITE, '#e8dcc8']
    m.box(-7.6, -6, -8, 1.2, 18, 1, F, true).box(7.6, -6, -8, 1.2, 18, 1, F, true).box(0, 8.6, -8, 17, 1.2, 1, F, true).box(0, -2.4, -7.4, 18, 0.8, 2.6, F, true).box(0, -3.2, -7.8, 18, 0.8, 2, D, true)
    m.box(-13, -6, -8, 9.6, 22, 0.8, night ? '#4a4070' : '#ffd98f', true).box(13, -6, -8, 9.6, 22, 0.8, night ? '#4a4070' : '#ffd98f', true).box(0, 9.8, -8, 40, 6, 0.8, night ? '#4a4070' : '#ffd98f', true).box(0, -10, -8, 40, 7, 0.8, night ? '#4a4070' : '#ffd98f', true)
  })
  // one stroke of chalk for each, and the fifth goes across
  if (nights) build(scene, (m) => { for (let i = 0; i < nights; i++) { const [n, k] = [Math.floor(i / 5), i % 5]; const [x, y] = [9.5 + (n % 2) * 2.9, 5.6 - Math.floor(n / 2) * 3.0]; if (k === 4) m.bar([x - 0.35, y + 0.35, 0], [x + 1.95, y + 1.55, 0], 0.17, '#fff6e0'); else m.bar([x + k * 0.52, y, 0], [x + k * 0.52 + 0.08, y + 1.9, 0], 0.17, '#fff6e0') } }, [0, 0, -7.5])
  const camera = lens(43, [0, 2.8, near], [0, 2.4, -20])
  const who: T.Object3D[] = hands ? [hand(scene, { pose: 'open', at: [-2.9, -1.1, -5.6], to: [0.9, -0.1, -0.75], palm: [0.1, -1, 0], side: -1, from: [-6, -3.4, -0.6], size: 1.25, colors: HERS }), hand(scene, { pose: 'open', at: [2.9, -1.1, -5.6], to: [-0.9, -0.1, -0.75], palm: [-0.1, -1, 0], side: 1, from: [6, -3.4, -0.6], size: 1.25, colors: HERS })] : []
  return { scene, camera, reach: 500, who, tick(t: number) { for (const r of rings) r(camera); for (const { o, at } of marks) o.visible = t / 6 >= at * 0.86 || t === 0 } }
}
/** A far spot on the path where he sees to his lamp. */
function his_place(air: Air, on: boolean, more: (scene: T.Scene, at: (x: number, z: number, h?: number) => V) => void) {
  const { scene, on: at } = meadow(air, [[-120, 26], [-30, 10], [0, 4], [36, -6], [120, -30]], air === MORNING ? '#80b468' : air === EVENING ? '#7f8fb0' : '#5a6494')
  build(scene, (m) => m.lamp(0, 0, 7.6, '#ffe08a', on), at(4.8, -2.4, -0.2))
  build(scene, (m) => m.orb(0, 0.6, 0, 3.4, STONE, 0.42, 0.72).orb(2.6, 0.2, 1, 1, '#b4ae9f', 0.6), at(0, 0, 0))
  const ring = on ? halo(scene, at(4.8, -2.2, 9.2), 5, '#ffd060', 0.26) : null
  more(scene, at)
  return { scene, ring }
}

/** The shed at his lamp, where the oil is. Its door has become the other end. */
export function shed(scene: T.Object3D, at: V, turn = 0, part = 1) {
  const g = build(scene, (m) => {
    for (const k of [-1, 1]) m.each(2, (i) => m.box(k * (3.4 + i * 1.02), 0, -0.4, 0.98, 9.6, 0.5, i % 2 ? '#a9764a' : '#b9824c', true))
    m.box(0, 9.3, -0.4, 11, 1.5, 0.5, '#a9764a', true).slab([[-6.1, 10.2, 1.2], [6.1, 10.2, 1.2], [6.1, 12.4, -3.6], [-6.1, 12.4, -3.6]], 0.45, '#5a6a88')
    if (part < 1) m.box(0, 0, -0.5, 4.9, 8.7, 0.1, '#3a3048', true)
  }, at, turn)
  door(g, [0, 0, 0], { part })
  return g
}
const shot = (scene: T.Scene, camera: T.PerspectiveCamera, who: T.Object3D[], tick: (t: number, s: number) => void = () => {}, more: Partial<Printed> = {}): Printed => ({ scene, camera, reach: 420, who, tick, ...more })
const bowl = (m: Mark, x: number, y: number, z: number, k = 1) => m.can(x, y, z, 0.42 * k, 0.5 * k, '#e8604a', 0.8 * k, 20).can(x, y + 0.4 * k, z, 0.72 * k, 0.06 * k, '#f2a83c', 0.72 * k, 20)
/** Steam, in a few flat strokes. */
const steam = (scene: T.Object3D, at: V, k = 1, color = '#ffffff') => { const all = [-0.55, 0, 0.55].map((x, i) => { const o = new T.Group(); for (const g of worm(Array.from({ length: 7 }, (_, j): V => [x * k + Math.sin(j * 1.1 + i * 2) * 0.13 * k, j * 0.42 * k, 0]), [0.03 * k, 0.09 * k, 0.08 * k, 0.02 * k], { sides: 6, steps: 18 })) o.add(new T.Mesh(g, flat(color, 0.8))); o.position.set(...at); scene.add(o); return o }); return (camera: T.Camera) => { for (const o of all) o.rotation.y = Math.atan2(camera.position.x - at[0], camera.position.z - at[2]) } }

/** Tamm and his soup, at his lamp: two backs on a stone. It comes back on page 11. */
const sitting = (air: Air, on: boolean, how: { hot?: boolean; door?: boolean } = {}): Printed => {
  let puff: ((c: T.Camera) => void) | null = null
  const who: T.Object3D[] = []
  const camera = lens(40, [-1.4, 5.8, 17], [0.9, 5.2, -4])
  const { scene, ring } = his_place(air, on, (scene, at) => {
    who.push(his(scene, at(1.5, 0.2, 0.75), -0.1, how.door ? [4.6, 0.6, -2.6] : undefined), her(scene, at(-1.5, 0.2, 0.6), 0.12, { sit: true, left: [-0.6, 3.2, -1.5], right: [0.6, 3.2, -1.5] }))
    build(scene, (m) => bowl(m, 0, 0, 0), at(3.2, 2.6, 0.05))
    build(scene, (m) => { m.can(0, 0, 0, 0.9, 1.3, '#5a6a78', 1, 18).can(0, 1.3, 0, 1.05, 0.12, '#46545f', 1.05, 18) }, at(-4.3, 1.6, 0))
    if (how.hot) puff = steam(scene, at(-4.3, 1.6, 1.6), 0.95)
    if (how.door) shed(scene, at(-9.5, -5, 0))
  })
  return shot(scene, camera, who, () => { ring?.(camera); puff?.(camera) })
}
/** The hands on the soup, on the table. */
function table(from: V, to: V, fov: number, set: (scene: T.Scene) => T.Object3D[], air: Air = ROOM): Printed {
  const { scene } = kitchen({ air })
  const who = set(scene)
  return shot(scene, lens(fov, from, to), who)
}
const TOP = 3.7
/** Both ends of the cord, away from the knot, and each of them hangs over. */
const pull = (x: number, z: number): [V[], V[]] => { const one = (s: number): V[] => [[s * 0.8, 1.98, 0.32], [s * x, 2.3, z], [s * (x + 0.3), 2.2, z + 0.22], [s * (x + 0.42), 1.75, z + 0.3], [s * (x + 0.36), 1.3, z + 0.34]]; return [one(-1), one(1)] }
/** Her two hands on them, each between the thumb and the first finger. */
const tying = (scene: T.Scene, at: V, k: number, x: number, z: number) => [bundle(scene, at, k, pull(x, z)), ...([-1, 1] as const).map((s) => grab(scene, { pose: 'pinch', on: [at[0] + s * x * k, at[1] + 2.3 * k, at[2] + z * k], along: [s, 0.2, 0.2], to: [-s * 0.55, 0.1, -0.85], palm: [-s * 0.6, -0.7, 0.3], side: s, from: [at[0] + s * 5.6, at[1] + 1.4, at[2] + 6.4], size: 1.3, colors: HERS }))]
/** Her hand on the clock. push: from half past back to twelve. */
const clock = (k: number, how: { from?: V; to?: V; fov?: number; sun?: boolean } = {}): Printed => {
  const { scene } = stage(ROOM)
  build(scene, (m) => { m.box(0, -12, -0.8, 60, 40, 1, '#ffd98f', true); if (how.sun) m.cut([[-9, -4], [-3, -4], [1, 6], [-5, 6]], -0.29, 0.02, '#fff0b0') })
  face(scene, [0, 0, 0], 2.6, k)
  const a = Math.PI * 2 * k
  const tip: V = [Math.sin(a) * 1.9, Math.cos(a) * 1.9, 0.4]
  const h = grab(scene, { pose: 'point', on: tip, along: [-0.4, 1, -0.3], palm: [-0.3, -0.2, -1], side: 1, from: [4.6, -6.2, 4.8], size: 1.25, colors: HERS })
  return shot(scene, lens(how.fov ?? 30, how.from ?? [1.2, 0.4, 13.5], how.to ?? [0.9, -0.5, 0]), [h])
}
/** The seven stretches of the way, on page 2, and two of them again on page 9. */
const first = (alone: boolean): Printed => {
  const { scene, on } = meadow()
  marker(scene, 'NETHERING', on(2.5, -4.4, -0.1), -0.12, 0.8)
  const { glow } = landing(scene, on(-10, -30, -0.3), { to: [-50, 190, -330], wide: 3, swing: -8, steep: 0.38 })
  blossoms(scene, alone ? 3 : 5, (x, z) => Math.abs(z) > 3.2 && Math.hypot(x - 3.4, z + 3.4) > 2.6 && Math.hypot(x + 10, z + 30) > 9)
  const a = her(scene, on(-1.6, 0.4), -Math.PI / 2 + 0.55, { parcel: !alone, stick: [-1.8, 0.1, -0.9], run: 0.35 })
  const camera = lens(38, [0.6, 5, 17], [0.8, 4.4, -4])
  glow(camera)
  return shot(scene, camera, [a])
}
const last = (alone: boolean): Printed => {
  const { scene, on } = meadow()
  marker(scene, 'TAMM’S', on(-2.9, -3.8, -0.1), 0.12, 0.9)
  birch(scene, on(17, -34, -0.3), 1.05)
  const { glow } = landing(scene, on(-12, -34, -0.3), { to: [-60, 190, -330], wide: 3, swing: -8, steep: 0.38 })
  blossoms(scene, 9, (x, z) => Math.abs(z) > 3.2 && Math.hypot(x + 3.6, z + 3.4) > 2.6 && Math.hypot(x + 12, z + 34) > 9)
  const a = her(scene, on(alone ? -1.2 : 0.8, 0.4), -Math.PI / 2 + (alone ? 1.1 : 0.55), { parcel: !alone, stick: [-1.8, 0.1, -0.9], run: alone ? 0.15 : 0.35, more: (m) => { if (!alone) m.can(-1.35, 3.2, 0.2, 0.72, 0.5, '#ffc83a', 0.72, 18) } })
  const camera = lens(40, [1, 5, 17], [1.6, 4.8, -4])
  glow(camera)
  return shot(scene, camera, [a])
}


/** The one color with some of the other in it. */
const mixed = (a: string, b: string, k: number) => `#${new T.Color(a).lerp(new T.Color(b), k).getHexString()}`
/** Boot marks in mud, fan: as if out of a door at `from`, straight at first, and then farther and farther apart. Otherwise side by side, each at their own pace. out: toes toward us. small: children's shoes, and bare feet, in between. */
export function tracks(scene: T.Object3D, { x = 0, wide = 9, from = -6, to = 16, cols = 7, step = 1.5, out = true, small = 0, seed = 5, k = 1, color = '#6b4a36', fan = 0 } = {}) {
  const roll = dice(seed)
  /** One sole: round at the toes, narrow in the middle, and curved to one side, as a foot is. */
  const foot = (w: number, l: number, side: number, heel = true) => {
    const a = new T.Shape(); const p = [[-0.15, 0.5], [0.5, 0.43], [0.98, 0.26], [0.94, 0.1], [0.62, -0.06], [0.5, -0.15], [-0.5, -0.15], [-0.6, -0.04], [-0.86, 0.14], [-0.94, 0.3], [-0.66, 0.45]].map(([x, y]) => new T.Vector2(x * w * side, y * l))
    a.moveTo(p[0].x, p[0].y); a.splineThru([...p.slice(1), p[0]])
    const h = new T.Shape(); h.absellipse(-0.06 * w * side, -l * 0.36, w * (heel ? 0.72 : 0.6), l * (heel ? 0.14 : 0.2), 0, Math.PI * 2)
    return new T.ShapeGeometry([a, h], 6).rotateX(-Math.PI / 2)
  }
  const kinds = ([[0.23, 1.16, true], [0.14, 0.7, true], [0.125, 0.6, false]] as const).map(([w, l, h]) => [-1, 1].map((s) => foot(w * k, l * k, s, h)))
  // no two of them lie in the same plane, or they would flicker where one has stepped on another
  let n = 0
  const inks = [color, mixed(color, '#c4a274', 0.28), mixed(color, '#2a1a14', 0.22)]
  const put = (kind: number, side: number, x: number, z: number, turn: number, c: string, size: number) => { const o = new T.Mesh(kinds[kind][side > 0 ? 1 : 0], flat(c)); o.position.set(x, 0.05 + n++ * 0.00012, z); o.rotation.y = turn; o.scale.set(size * (0.92 + roll() * 0.16), 1, size); scene.add(o) }
  /** How much farther out it is there than in the door, and which way one walks. */
  const open = (z: number) => 1 + fan * Math.max(0, z - from - 3) ** 1.25 * 0.05
  /** One of them goes along: nobody walks quite straight, or has the same legs as the one next to them. */
  const walk = (kind: number, line: number, start: number, end: number, pace: number, size: number, c: string) => {
    const [sway, slow, drift] = [(0.16 + roll() * 0.3) * k, 0.25 + roll() * 0.4, roll() * 7]
    const at = (z: number) => (line + Math.sin(z * slow + drift) * sway) * open(z)
    for (let z = start, side = roll() < 0.5 ? -1 : 1; z < end; z += (pace / 2) * (0.78 + roll() * 0.44), side = -side) {
      if (roll() < 0.07) continue
      const way = Math.atan(at(z + 0.5) - at(z - 0.5))
      put(kind, out ? -side : side, at(z) + side * 0.26 * k * size + (roll() - 0.5) * 0.12 * k, z, (out ? Math.PI : 0) + way + side * (out ? 0.1 : -0.1) + (roll() - 0.5) * 0.3, c, size)
    }
  }
  for (let c = 0; c < cols; c++) walk(0, x + ((c + 0.5) / cols - 0.5) * wide + (roll() - 0.5) * (wide / cols) * 0.7, from + roll() * step, to, step * (0.88 + roll() * 0.3), 0.86 + roll() * 0.28, inks[Math.floor(roll() * 3)])
  // children, and whoever had no time for shoes
  for (let i = 0; i < Math.ceil(small / 9); i++) { const start = from + roll() * (to - from) * 0.4; walk(roll() < 0.6 ? 1 : 2, x + (roll() - 0.5) * wide * 0.9, start, start + (to - from) * (0.45 + roll() * 0.4), step * 0.62, 0.9 + roll() * 0.25, '#4f3428') }
}
const HOUSES = [[-25, -15, '#ffe0b0', '#d8604a', 0.4], [25, -16, '#d8ecf0', '#4a8ab8', -0.4], [-11, -33, '#fbd0c0', '#5a9a6a', 0.1], [14, -34, '#fff0c0', '#b8604a', -0.1], [38, -3, '#e8d8f0', '#7a5a9a', -0.9]] as const
/** Nethering, around its square: the houses, the bell, and the portal that they put there so that anybody could come. empty: the morning after. */
export function nethering({ air = MORNING, empty = false, marks = empty, bell = true }: { air?: Air; empty?: boolean; marks?: boolean; bell?: boolean } = {}) {
  const { scene } = stage(air)
  floor(scene, '#84b868')
  const mud = new T.Mesh(new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(19, 1, 21), flat('#c4a274'))
  mud.position.set(0, 0.03, 2)
  scene.add(mud)
  for (const [x, z, c, roof, t] of HOUSES) build(scene, (m) => cottage(m, c, roof, empty), [x, 0, z], t)
  door(scene, [0, 0, -8], { w: 8, h: 11.4, wood: '#8a5a3c' })
  if (bell && empty) { frame(scene, [-15.5, 0, -9], 0.3); fallen(scene, [-13.2, 0, -5.6], 0.2, 0.85) }
  else if (bell) build(scene, (m) => {
    for (const k of [-1, 1]) m.box(k * 5.2, 0, 0, 1.1, 14, 1.1, WOOD, true).bar([k * 5.2, 10, 0], [k * 2.4, 13.6, 0], 0.7, WOOD)
    m.box(0, 13.4, 0, 13, 1.1, 1.5, WOOD, true)
    m.can(0, 6.4, 0, 3.6, 0.6, '#f2b83a', 3.3, 30).can(0, 7, 0, 3.2, 2.6, '#f2b83a', 2.3, 30).can(0, 9.6, 0, 2.3, 2, '#f2b83a', 1.6, 30).orb(0, 11.6, 0, 1.6, '#f2b83a', 0.5).bar([0, 12, 0], [0, 13.4, 0], 0.4, '#d8962a').can(0, 5.6, 0, 0.6, 1.1, '#8a5a2a', 0.3)
  }, [-15.5, 0, -9], 0.3)
  if (marks) { tracks(scene, { x: -1.75, wide: 3.1, cols: 2, from: -7.6, to: 22, step: 2.1, seed: 3, fan: 1 }); tracks(scene, { x: 1.75, wide: 3.1, cols: 2, from: -7.6, to: 22, step: 2.1, out: false, small: 26, seed: 8, fan: 1 }) }
  return scene
}
/** Where the bell goes in and out, from its rim to its crown, in many small steps. */
const BELL = (() => { const c = new T.CatmullRomCurve3(([[3.8, 0], [3.5, 0.5], [2.95, 1.5], [2.6, 2.7], [2.42, 3.9], [2.2, 4.8], [1.5, 5.6], [0.3, 5.85]] as const).map(([x, y]) => new T.Vector3(x, y, 0))); return c.getSpacedPoints(16).map((p) => [p.x, p.y] as const) })()
/** A piece of it, as thick as cast metal is: from which angle to which on each of those rings. */
const cast_ = (span: (ring: number) => [number, number] | null) => {
  const [out, band, inside, edge]: T.BufferGeometry[][] = [[], [], [], []]
  const at = (i: number, a: number, deep: number): V => { const r = Math.max(0.03, BELL[i][0] - deep); return [Math.cos(a) * r, BELL[i][1] - (i ? deep * 0.4 : 0), Math.sin(a) * r] }
  /** toward: which side of it one looks at. */
  const quad = (to: T.BufferGeometry[], p: V[], toward: V) => {
    const [a, b, c] = p.map((q) => new T.Vector3(...q))
    const turned = b.clone().sub(a).cross(c.clone().sub(a)).dot(new T.Vector3(...toward)) < 0
    const [w, x, y, z] = turned ? [p[0], p[3], p[2], p[1]] : p
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...w, ...x, ...y, ...w, ...y, ...z], 3)); g.computeVertexNormals(); to.push(g)
  }
  const steps = 48
  for (let i = 0; i + 1 < BELL.length; i++) {
    const [low, high] = [span(i), span(i + 1)]
    if (!low || !high) continue
    const a = (s: [number, number], q: number) => s[0] + (s[1] - s[0]) * (q / steps)
    for (let j = 0; j < steps; j++) {
      const [p, q, r, t] = [a(low, j), a(low, j + 1), a(high, j + 1), a(high, j)]
      const way: V = [Math.cos(p), i > 12 ? 2 : 0.2, Math.sin(p)]
      quad(i === 2 || i === 11 ? band : out, [at(i, p, 0), at(i + 1, t, 0), at(i + 1, r, 0), at(i, q, 0)], way)
      quad(inside, [at(i, p, 0.4), at(i + 1, t, 0.4), at(i + 1, r, 0.4), at(i, q, 0.4)], [-way[0], -way[1], -way[2]])
      if (!i) quad(edge, [at(0, p, 0), at(0, q, 0), at(0, q, 0.4), at(0, p, 0.4)], [0, -1, 0])
    }
    for (const [k, s] of [[0, -1], [1, 1]] as const) quad(edge, [at(i, low[k], 0), at(i + 1, high[k], 0), at(i + 1, high[k], 0.4), at(i, low[k], 0.4)], [-Math.sin(low[k]) * s, 0, Math.cos(low[k]) * s])
  }
  return soft(new T.Group(), (c) => { for (const [g, color] of [[out, '#f2b83a'], [band, '#d8962a'], [inside, '#8a5422'], [edge, '#ffdf8a']] as const) if (g.length) c.add(g, paint(color)) }, [0, 0, 0])
}
/** The bell of Nethering: it came down, and lies on its side with its mouth toward us. It has cracked from the rim up, and the piece that is out of it lies next to it. */
const fallen = (scene: T.Object3D, at: V, turn = 0, k = 1) => {
  const w = new T.Group()
  const zig = [0, 0.05, -0.03, 0.07, 0.02, -0.06, 0, 0.09, 0.03, -0.07, 0, 0.06, 0, 0, 0, 0, 0]
  const gap = [0.4, 0.38, 0.33, 0.3, 0.24, 0.17, 0.09, 0.035, 0.03, 0.028, 0.024, 0.018, 0.01, 0, 0, 0, 0]
  const hole = 0.72
  const bell = new T.Group()
  bell.add(cast_((i) => [hole + gap[i] + zig[i], hole + Math.PI * 2 - gap[i] + zig[i]]))
  // what it hung by, and the clapper: it hangs from the crown inside, and now rests on the wall below
  build(bell, (m) => m.can(0, 5.7, 0, 0.75, 0.5, '#d8962a', 0.6, 16).box(-0.42, 6.1, 0, 0.3, 0.9, 0.5, '#d8962a', true).box(0.42, 6.1, 0, 0.3, 0.9, 0.5, '#d8962a', true).box(0, 6.9, 0, 1.14, 0.32, 0.5, '#d8962a', true)
    .bar([0, 5.2, 0], [0, 1.5, -1.9], 0.26, '#4a4458').orb(0, 1.1, -2.1, 0.72, '#4a4458'))
  bell.rotation.x = -Math.PI / 2 - 0.3
  const lies = new T.Group(); lies.add(bell); lies.rotation.y = -1.12
  lies.position.y = -new T.Box3().setFromObject(lies).min.y - 0.25; w.add(lies)
  const shard = (from: number, to: number, a: number, b: number, p: V, r: V) => { const g = cast_((i) => (i < from || i > to ? null : [a * (gap[i] / gap[0]) + zig[i], b * (gap[i] / gap[0]) + zig[i]])); const c = new T.Box3().setFromObject(g).getCenter(new T.Vector3()); g.position.copy(c).negate(); const o = new T.Group(); o.add(g); o.position.set(...p); o.rotation.set(...r); w.add(o) }
  shard(0, 6, -0.4, 0.4, [4.4, 0.55, 4.2], [0.1, 0.75, 1.25])
  w.position.set(...at); w.rotation.y = turn; w.scale.setScalar(k); scene.add(w); return w
}
/** Its frame, with the beam broken through in the middle. */
const frame = (scene: T.Object3D, at: V, turn = 0) => build(scene, (m) => { for (const s of [-1, 1]) m.box(s * 5.6, 0, 0, 1.1, 13, 1.1, WOOD, true).bar([s * 6, 12.8, 0], [s * 1.2, 10.4 + s * 0.5, 0.2], 1.15, WOOD).bar([s * 1.25, 10.45 + s * 0.5, 0.2], [s * 0.7, 10.5 + s * 0.4, 0.3], 0.6, '#e8c08a'); m.bar([4.6, 11.8, 0.6], [4.7, 8.4, 0.8], 0.16, CREAM) }, at, turn)

/** The windowsill, close up, and the morning behind it. */
const sill = () => { const { scene } = stage(MORNING); build(scene, (m) => { m.box(0, -1, -0.4, 40, 1, 5, WHITE, true).box(0, -9, 2.2, 40, 8, 1, '#ffd98f', true).box(-9, 0, -2.6, 0.9, 20, 0.8, WHITE, true).box(9.6, 0, -2.6, 0.9, 20, 0.8, WHITE, true) }); floor(scene, '#74ac60', -30); return scene }

/** What it came in: brown paper with its folds still in it, and the blue string. Nobody has put them away. */
const paper = (scene: T.Object3D, at: V, k = 1, turn = 0) => {
  const g = soft(scene, (c) => {
    c.add([new T.PlaneGeometry(3.6, 2.6, 8, 6).rotateX(-Math.PI / 2)].map((p) => { const a = p.getAttribute('position'); for (let i = 0; i < a.count; i++) { const [x, z] = [a.getX(i), a.getZ(i)]; a.setY(i, 0.04 + 0.34 * Math.max(0, Math.abs(x) - 1) + 0.3 * Math.max(0, Math.abs(z) - 0.7)) } p.computeVertexNormals(); return p.toNonIndexed() }), paint(KRAFT))
    c.add(worm([[1.2, 0.1, 1.2], [2.1, 0.08, 1.5], [2.6, 0.08, 0.9], [2.2, 0.1, 0.5], [2.0, 0.1, 1.1], [3.1, 0.08, 1.5]], [0.075, 0.075], { sides: 7, steps: 30 }), paint(CORD))
  }, at, k)
  g.rotation.y = turn
  return g
}

/** Where something goes into the light: rings on it, as on water. */
const into = (scene: T.Object3D, at: V) => build(scene, (m) => { for (const [r, c] of [[1.05, '#9fd8ff'], [0.82, '#d8f2ff'], [0.6, '#ffffff']] as const) m.arch(0, 0, 0, r, 0.05, c, 0, 1) }, at, Math.PI / 2 - 0.22)

export const QUICK: Record<string, Panel> = {
  'quick-0': { size: [1440, 1800], share: 0.6, make: () => {
    const { scene } = stage({ ...ROOM, sky: ['#ffcf5a', '#ffcf5a'] })
    build(scene, (m) => m.box(0, -4, -0.6, 60, 40, 1, '#ffc24a', true).box(0, -4, 4, 60, 4, 10, '#d8924e', true))
    door(scene, [0, 0, 0.1], { w: 6.4, h: 10.6 })
    const a = her(scene, [0.5, 0, 4.4], 0.06, { parcel: true, left: [-1.5, 6.3, -2.6], hold: ['open', 'rest'], right: [1.7, 3.5, -0.5] })
    return shot(scene, lens(46, [0.3, 6.4, 21], [0.2, 6.6, 0]), [a])
  } },
  // 1. Hands
  'quick-1a': { size: [1500, 860], share: 0.55, make: () => table([-4.5, 14.2, 6.0], [-4.5, 5.2, -0.4], 29, (scene) => [
    build(scene, (m) => { m.orb(3.2, 0.1, 0.6, 0.6, CREAM, 0.12).orb(3.6, 0.1, 1.3, 0.34, CREAM, 0.1); m.orb(-3.2, 0.42, -0.9, 0.42, '#f08a3a').orb(-2.6, 0.42, -1.4, 0.4, '#f08a3a').box(-3.2, 0, 1.2, 1.9, 0.14, 1.2, WOOD, true).bar([-3.7, 0.24, 1.2], [-2.6, 0.24, 1.3], 0.16, TIN); m.box(2.7, 0, -1.3, 1.4, 0.7, 0.9, '#e8c070', true) }, [-4.6, TOP, -1.2]),
    ...tying(scene, [-4.6, TOP, -1.2], 1.25, 1.25, 0.7),
  ]) },
  'quick-1b': { size: [900, 1100], share: 0.2, make: () => clock(0.5, { from: [0.9, 0, 15], to: [0.7, -0.6, 0], fov: 30 }) },
  'quick-1e': { size: [900, 1100], share: 0.2, make: () => clock(0, { from: [0.9, 0, 15], to: [0.7, -0.6, 0], fov: 30 }) },
  'quick-1c': { size: [1300, 700], share: 0.47, make: () => { const p = view(MORNING, true, { hands: true }); return { ...p, who: [...p.who, paper(p.scene, [0.1, -1.6, -6.9], 0.5, 0.1), glass(p.scene, [-0.62, -1.5, -6.9], 0.5, 0.2), glass(p.scene, [0.85, -1.5, -6.95], 0.5, Math.PI - 0.2)] } } },
  'quick-1d': { size: [1300, 760], share: 0.5, make: () => { const { scene } = kitchen({ sun: null }); const a = her(scene, [15.4, 0, -3.6], 0.18, { parcel: true, stick: [-1.7, 0, -0.8], left: [-1.4, 3.6, -0.9] }); return shot(scene, lens(38, [15.4, 6.2, 12], [16.4, 5.4, -8]), [a]) } },
  // 2. The walk, and 9.
  'quick-2a': { size: [900, 1100], share: 0.18, make: () => first(false) },
  'quick-2b': { size: [1200, 1000], share: 0.27, make: () => {
    const { scene, on } = meadow()
    for (const [x, z, k] of [[-9, -9, 1], [5, -10, 1.15], [17, -14, 1.1], [-20, -18, 1.1], [-3, -25, 1.2]] as const) build(scene, (m) => { m.can(0, 0, 0, 0.7, 5, DARKWOOD, 0.55, 9).orb(0, 8, 0, 4.2, '#5aa84a', 0.85).orb(2.4, 7, 1.4, 2.4, '#6cba56', 0.9).orb(-2.3, 7.2, 1, 2.3, '#6cba56', 0.9); m.each(11, (i) => { const a = i * 2.4; m.orb(Math.cos(a) * 3.4, 6.4 + (i % 4) * 1.1, 2.6 + Math.sin(a) * 1.2, 0.42, RED) }) }, on(x, z, -0.2)).scale.setScalar(k)
    build(scene, (m) => { for (const x of [-0.8, 0.8]) m.bar([x, 0, 0], [x * 0.7, 8.4, -3], 0.26, WOOD); m.each(7, (i) => m.bar([-0.78 + i * 0.015, 1 + i, -0.4 - i * 0.36], [0.78 - i * 0.015, 1 + i, -0.4 - i * 0.36], 0.18, WOOD)) }, on(2.6, -5))
    const f = cast(scene)
    f.add('pouch', 6, on(2.6, -5.8, 3.4), 0.15, { feel: 'busy' })
    const a = her(scene, on(-3.8, 0.6), -Math.PI / 2 + 0.6, { parcel: true, left: [-1.7, 6.6, -1.1], run: 0.3 })
    const apple = build(scene, (m) => m.orb(0, 0, 0, 0.42, RED).bar([0, 0.3, 0], [0.1, 0.62, 0], 0.09, DARKWOOD), on(-2.4, -0.6, 8.6))
    return shot(scene, lens(42, [-0.4, 5.4, 18], [-0.4, 5.4, -4]), [a, apple, ...f.roots()], (_, s) => f.tick(s))
  } },
  'quick-2c': { size: [900, 1100], share: 0.17, make: () => { const { scene, on } = meadow(); blossoms(scene, 12, (_, z) => Math.abs(z) > 3); build(scene, (m) => cottage(m, '#ffe0b0', '#4a8ab8'), on(12, -26, -0.3), -0.3); return shot(scene, lens(36, [0.4, 4.4, 16], [0.4, 3.9, -4]), [her(scene, on(-2.9, 0.4), -Math.PI / 2 + 0.55, { parcel: true, stick: [-1.8, 0.1, -0.9], run: 0.35 }), dog(scene, on(1.3, 0.2), -Math.PI / 2 + 0.3)]) } },
  'quick-2d': { size: [1300, 1000], share: 0.36, make: () => {
    const { scene, on } = meadow()
    for (const [x, z, c, r, t] of [[-24, -16, '#ffe0b0', '#d8604a', 0.4], [23, -17, '#d8ecf0', '#4a8ab8', -0.4], [-12, -32, '#fbd0c0', '#5a9a6a', 0.1], [13, -33, '#fff0c0', '#b8604a', -0.1], [34, -4, '#e8d8f0', '#7a5a9a', -0.9]] as const) build(scene, (m) => cottage(m, c, r), on(x, z, -0.3), t)
    const bell = build(scene, (m) => {
      for (const k of [-1, 1]) m.box(k * 10.4, 0, 0, 1.8, 22, 1.8, WOOD, true).bar([k * 10.4, 15, 0], [k * 5, 21.4, 0], 1.1, WOOD)
      m.box(0, 21.4, 0, 26, 1.9, 2.4, WOOD, true).can(0, 8.6, 0, 8.4, 1.3, '#f2b83a', 7.8, 34).can(0, 9.9, 0, 7.6, 4.2, '#f2b83a', 5.6, 34).can(0, 14.1, 0, 5.6, 4.6, '#f2b83a', 4, 34).orb(0, 18.6, 0, 4, '#f2b83a', 0.5).can(0, 11.4, 0, 7.02, 0.6, '#d8962a', 6.72, 34).can(0, 20, 0, 0.8, 1.6, '#d8962a', 0.8)
      m.can(0, 6.8, 0, 1.5, 2.6, '#8a5a2a', 0.8).bar([0, 8.7, 5.2], [0, 4.4, 5.4], 0.24, CREAM)
    }, on(0, -10, -0.3), 0.04)
    // midday, on the ground
    build(scene, (m) => m.can(0, 0, 0, 1.5, 2.2, STONE, 1.1, 20), on(5.2, 3.4))
    // its dial leans toward us, and the shadow lies a quarter of an hour past the long mark
    build(scene, (m) => {
      m.can(0, -0.4, 0, 2.5, 0.4, STONE, 2.5, 30).can(0, 0, 0, 2.25, 0.05, CREAM, 2.25, 30)
      m.each(9, (i) => { const a = (i - 4) * 0.34; const [s, c] = [Math.sin(a), -Math.cos(a)]; m.bar([s * (i === 4 ? 1.2 : 1.7), 0.08, c * (i === 4 ? 1.2 : 1.7)], [s * 2.1, 0.08, c * 2.1], i === 4 ? 0.2 : 0.1, i === 4 ? RED : INK) })
      m.bar([0, 0.1, 0.5], [0.62, 0.1, -1.95], 0.26, INK).orb(0, 0.1, 0.5, 0.3, '#d8962a', 0.8)
    }, on(5.2, 3.5, 2.7)).rotation.x = 0.85
    const f = cast(scene)
    f.add('burrower', 12, on(0, -4.2, 1.3), 0.4, { feel: 'happy' })
    f.add('grazer', 5, on(10.4, -3.4), Math.PI + 0.9, { feel: 'bored' })
    f.add('chins', 3, on(6.2, 0.4), Math.PI - 0.5, { feel: 'neutral' })
    f.add('goblin', 8, on(-12, -2.6), Math.PI - 0.8, { feel: 'bored' })
    const birds = build(scene, (m) => m.each(5, (i) => { const [x, y, r] = [[-15, 13, 1], [-13.4, 8.4, 2], [14.4, 13.6, 0.6], [16, 9.2, 2.4], [-16.6, 17, 0]][i]; m.orb(x, y, -6, 0.7, INK, 0.75).orb(x + Math.cos(r) * 0.8, y + Math.sin(r) * 0.6, -6, 0.42, INK).bar([x + Math.cos(r) * 1.1, y + Math.sin(r) * 0.8, -6], [x + Math.cos(r) * 1.6, y + Math.sin(r) * 1.1, -6], 0.18, '#f2a83c').bar([x, y, -6], [x - 0.5, y + 1.2, -5.6], 0.28, INK) }))
    const a = her(scene, on(-7.4, 3.2), -Math.PI / 2 + 0.5, { parcel: true, stick: [-1.8, 0.1, -0.9], run: 0.3 })
    return shot(scene, lens(46, [0, 6, 25], [0, 10.6, -6]), [bell, birds, a, ...f.roots()], (_, s) => f.tick(s))
  } },
  'quick-2e': { size: [1500, 960], share: 0.4, make: () => {
    const { scene, on } = meadow()
    build(scene, (m) => m.box(0, 0.05, 0, 3, 0.1, 16, '#5ab4d8', true), on(0, 0, -0.2))
    build(scene, (m) => { m.each(5, (i) => m.box(-1.9 + i * 0.95, 0.35 + Math.sin((i / 4) * Math.PI) * 0.45, 0, 0.9, 0.24, 3, WOOD, true)); for (const z of [-1.4, 1.4]) m.bar([-2, 1.6, z], [2, 1.6, z], 0.2, RED).bar([-2, 0.3, z], [-2, 1.7, z], 0.22, RED).bar([2, 0.3, z], [2, 1.7, z], 0.22, RED) }, on(0, 0, -0.1))
    build(scene, (m) => { for (const x of [-6, 6]) m.box(x, 0, 0, 0.9, 9, 0.9, DARKWOOD, true); m.box(0, 6.4, 0.3, 17, 5, 0.5, '#3a6aa8', true).box(0, 6.8, 0.5, 16.2, 4.2, 0.3, '#4a80c0', true).word('OUR BRIDGE', 0, 8.9, 0.8, 3.7, WHITE) }, on(0, -7, -0.2))
    const f = cast(scene)
    f.add('beetle', 4, on(6.2, -1), Math.PI / 2 + 0.7, { feel: 'smug' })
    f.add('wader', 9, on(8.7, -2.6), Math.PI / 2 + 0.6, { feel: 'happy' })
    f.add('lopside', 5, on(5.2, 2.8), Math.PI / 2 + 0.2, { feel: 'happy', kind: 'child' })
    const a = her(scene, on(-5.8, 0.6), -Math.PI / 2 + 0.3, { parcel: true, left: [-1.1, 5.6, -1.2] })
    return shot(scene, lens(40, [0.4, 5.6, 21], [0.4, 5.5, -4]), [a, ...f.roots(), dog(scene, on(-9.4, 0.8), -Math.PI / 2 + 0.2, { sit: true })], (_, s) => f.tick(s))
  } },
  'quick-2f': { size: [1300, 1000], share: 0.31, make: () => {
    const { scene, on } = meadow()
    build(scene, (m) => cottage(m, '#fff0d8', '#d8604a'), on(-10, -12, -0.3), 0.25)
    fence(scene, on(-16, -4.4, -0.1), 11)
    blossoms(scene, 21, (x, z) => x > 2 && Math.abs(z) > 3)
    return shot(scene, lens(40, [-1.4, 5, 19], [-1.4, 4.6, -4]), [her(scene, on(3.9, 0.3), -Math.PI / 2 + 0.45, { parcel: true, stick: [-1.8, 0.1, -0.9], run: 0.35 }), dog(scene, on(-0.9, 0.2), -Math.PI / 2 - 0.1, { sit: true })])
  } },
  'quick-2g': { size: [1100, 1100], share: 0.23, make: () => last(false) },
  'quick-9a': { size: [900, 1100], share: 0.18, make: () => first(true) },
  'quick-9b': { size: [1200, 1000], share: 0.27, make: () => {
    const { scene, on } = meadow()
    for (const [x, z, k] of [[-9, -9, 1], [5, -10, 1.15], [17, -14, 1.1], [-20, -18, 1.1], [-3, -25, 1.2]] as const) build(scene, (m) => { m.can(0, 0, 0, 0.7, 5, DARKWOOD, 0.55, 9).orb(0, 8, 0, 4.2, '#5aa84a', 0.85).orb(2.4, 7, 1.4, 2.4, '#6cba56', 0.9).orb(-2.3, 7.2, 1, 2.3, '#6cba56', 0.9); m.each(11, (i) => { const a = i * 2.4; m.orb(Math.cos(a) * 3.4, 6.4 + (i % 4) * 1.1, 2.6 + Math.sin(a) * 1.2, 0.42, RED) }) }, on(x, z, -0.2)).scale.setScalar(k)
    const fell = build(scene, (m) => { for (const z of [-0.8, 0.8]) m.bar([-4.4, 0.24, z], [4.4, 0.24, z * 0.7], 0.26, WOOD); m.each(7, (i) => m.bar([-3.6 + i * 1.2, 0.3, -0.78], [-3.6 + i * 1.2, 0.3, 0.78], 0.18, WOOD)) }, on(1.6, 0.6, 0.1), 0.22)
    const roll = dice(31)
    const basket = build(scene, (m) => { m.each(18, (i) => { const [x, z] = [-4.6 + roll() * 5.6, 2.2 + roll() * 3.6]; m.orb(x, high(x, z) + 0.36, z, 0.42, i % 5 ? RED : '#e8604a').bar([x, high(x, z) + 0.7, z], [x + 0.1, high(x, z) + 1, z], 0.08, DARKWOOD) }); const [bx, by, bz] = on(-6.0, 2.0, 1.1); m.bar([bx - 1.2, by, bz], [bx + 0.9, by, bz], 1.25, '#c99a5a').orb(bx + 1.35, by, bz, 1.05, '#5a3a2a', 1, 0.3) })
    return shot(scene, lens(40, [-0.4, 6.2, 18], [-0.4, 4.6, -4]), [fell, basket])
  } },
  'quick-9c': { size: [1100, 1100], share: 0.2, make: () => {
    const { scene } = stage(MORNING)
    floor(scene, '#84b868')
    build(scene, (m) => { m.box(-8.4, 0, 0, 9, 15, 1, '#ffe0b0', true).box(8.4, 0, 0, 9, 15, 1, '#ffe0b0', true).box(0, 9.4, 0, 9, 6, 1, '#ffe0b0', true).box(0, 0, -9, 17, 14, 0.5, '#d8a878', true).box(0, -0.1, -4, 17, 0.2, 10, '#b98a5a', true); for (const k of [-1, 1]) m.box(k * 3.9, 0, 0.1, 0.5, 9.6, 1.3, DARKWOOD, true); m.box(0, 9.3, 0.1, 8.3, 0.5, 1.3, DARKWOOD, true).slab([[-3.8, 0.1, 0.5], [-7.0, 0.1, 4.6], [-7.0, 9.1, 4.6], [-3.8, 9.1, 0.5]], 0.4, '#d8604a') })
    const t = build(scene, (m) => { m.box(0.2, 3.0, -4.6, 6, 0.35, 3, '#e8b87a', true); for (const x of [-2.5, 2.9]) for (const z of [-5.8, -3.4]) m.box(x, 0, z, 0.4, 3, 0.4, '#c98a4e', true); m.each(3, (i) => { const x = -1.7 + i * 1.9; m.can(x, 3.35, -4.0, 0.72, 0.12, WHITE, 0.8, 22).orb(x, 3.5, -4.0, 0.4, '#f2a83c', 0.4).bar([x + 0.95, 3.42, -4.3], [x + 0.95, 3.42, -3.5], 0.1, TIN) }); m.can(0.2, 3.35, -5.2, 0.7, 1.0, '#e8604a', 0.8, 20); m.bar([2.4, 0.4, -1.8], [4.0, 0.4, -1.2], 0.3, '#c98a4e').bar([2.4, 0.4, -0.6], [4.0, 0.4, -0.1], 0.3, '#c98a4e').box(3.0, 0.5, -1.0, 1.7, 0.3, 1.7, '#e8b87a', true) })
    return shot(scene, lens(34, [2.2, 5.4, 16], [-0.6, 4.6, -1]), [t])
  } },
  'quick-9d': { size: [1500, 1080], share: 0.36, make: () => { const scene = nethering({ empty: true }); return shot(scene, lens(44, [0.6, 11.4, 25], [-1.6, 3.4, -4]), []) } },
  'quick-9e': { size: [1500, 960], share: 0.4, make: () => {
    const { scene } = stage(MORNING)
    floor(scene, '#c4a274')
    tracks(scene, { x: 0, wide: 13, cols: 15, from: -14, to: 9, step: 3, out: false, small: 46, seed: 12, k: 1.25 })
    // somebody small has lost one
    const boot = build(scene, (m) => m.can(0, 0.1, 0, 0.42, 1.15, RED, 0.36, 16).can(0, 1.2, 0, 0.42, 0.16, CREAM, 0.42, 16).orb(0, 0.34, 0.42, 0.42, RED, 0.72, 1.35).orb(0, 0.1, 0.42, 0.46, '#5a3a2c', 0.26, 1.35).can(0, 0, 0, 0.45, 0.2, '#5a3a2c', 0.45, 16), [2.7, 0.05, 1.6], 0.7)
    return shot(scene, lens(36, [0, 12.5, 10], [0, 0, -1.6]), [boot])
  } },
  'quick-9f': { size: [1300, 1000], share: 0.31, make: () => { const { scene } = stage(MORNING); floor(scene, '#84b868'); const mud = new T.Mesh(new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(17, 1, 9), flat('#c4a274')); mud.position.set(0, 0.03, 0); scene.add(mud); build(scene, (m) => cottage(m, '#fbd0c0', '#5a9a6a', true), [-10, 0, -20], 0.2); build(scene, (m) => cottage(m, '#fff0c0', '#b8604a', true), [14, 0, -22], -0.2); tracks(scene, { x: -7.5, wide: 5, cols: 4, from: -7, to: 9, out: false, small: 8, seed: 4 }); frame(scene, [1.4, 0, -4], -0.12); return shot(scene, lens(38, [1.2, 7, 21], [1.4, 4.6, 0]), [fallen(scene, [1.2, 0, 0], 0)]) } },
  'quick-9g': { size: [1100, 1100], share: 0.23, make: () => { const { scene, on } = meadow(); build(scene, (m) => cottage(m, '#fff0d8', '#d8604a', true), on(-6, -14, -0.3), 0.25); fence(scene, on(-13, -3.4, -0.1), 14); blossoms(scene, 21, (x, z) => x > 6 && Math.abs(z) > 3); return shot(scene, lens(38, [1, 5.4, 18], [0.6, 4.7, -4]), [her(scene, on(1.6, 1.4), 0.25, { left: [-1.3, 2.7, 0.1], right: [1.3, 2.7, 0.1] })]) } },
  // 3. A loan
  'quick-3a': { size: [1500, 900], share: 0.4, make: () => {
    const { scene, on } = meadow()
    build(scene, (m) => cottage(m, '#fff0d8', '#d8604a'), on(-14, -20, -0.3), 0.25)
    fence(scene, [-9, 0, 0], 13, 0, true)
    const y = 3.5
    return shot(scene, lens(33, [0, 6.6, 12], [0, 4.9, 0]), [bundle(scene, [-3.1, y + 0.2, 0], 1.1), spoon(scene, [2.5, 5.2, 0.8], [-0.7, 5.95, 0.9], [0, 0.75, 0.7], false), grab(scene, { pose: 'pinch', on: [1.85, 5.35, 0.82], along: [-1, 0.24, 0], to: [-0.97, 0.02, 0.1], palm: [-0.1, -0.95, 0.3], side: 1, from: [7.8, 5.6, 0.2], size: 1.25, colors: OLD })])
  } },
  'quick-3b': { size: [900, 900], share: 0.2, make: () => { const { scene } = meadow(); fence(scene, [-9, 0, 0], 13, 0, true); return shot(scene, lens(36, [0, 8.2, 11], [-0.2, 4.6, 0]), [hand(scene, { pose: 'open', at: [2.3, 5.2, 0.6], to: [-0.12, 1, -0.1], palm: [0, 0, -1], side: 1, from: [3.4, 1.4, 4.2], size: 1.05, colors: HERS }), grab(scene, { pose: 'hold', on: [-2.3, 5.75, 0.1], along: [0.35, 0.1, -1], palm: [0.25, -0.95, 0], side: -1, from: [-6.6, 5.9, 3.4], size: 1.05, colors: HERS }), spoon(scene, [1.5, 3.86, 0.2], [-1.1, 3.86, 0.2], [0, 1, 0.3], false), bundle(scene, [-2.3, 4.0, 0], 0.95)]) } },
  'quick-3c': { size: [1100, 850], share: 0.34, make: () => { const { scene, on } = meadow(); fence(scene, [-9, 0, 0], 13, 0, true); return shot(scene, lens(28, [0.3, 5.6, 11], [0.3, 3.8, 0]), [spoon(scene, [1.5, 3.86, 0.2], [-1.1, 3.86, 0.2], [0, 1, 0.3], false), her(scene, on(7, -28), -Math.PI / 2 + 0.7, { parcel: true, run: 0.35 })]) } },
  'quick-3d': { size: [1100, 850], share: 0.3, make: () => { const { scene, on } = meadow(); fence(scene, [-1.6, 0, -2], 8, 0, true); spoon(scene, [3.9, 3.86, -1.7], [1.3, 3.86, -1.7], [0, 1, 0.4], false); her(scene, on(11, -30), -Math.PI / 2 + 0.7, { parcel: true, run: 0.35 }); return shot(scene, lens(33, [1.4, 3.6, 11.5], [1.0, 2.8, -1]), [dog(scene, on(-1.4, 0), -Math.PI / 2 - 0.75, { sit: true })]) } },
  'quick-3e': { size: [1500, 850], share: 0.42, make: () => { const { scene, on } = meadow(); fence(scene, on(-15, -1.8), 9); blossoms(scene, 33, (x, z) => x > 1 && Math.abs(z) > 3); return shot(scene, lens(35, [1.2, 3.8, 13], [1.2, 2.8, -1]), [dog(scene, on(-1.3, 0.2), -Math.PI / 2 - 0.85, { reach: true, bite: true }), her(scene, on(5.2, -0.4), Math.PI / 2 - 0.5, { left: [-1.7, 2.6, -1.5], right: [1.3, 3.2, -0.6], hold: ['open', 'rest'] })]) } },
  'quick-3f': { size: [1300, 900], share: 0.36, make: () => { const { scene, on } = meadow(); return shot(scene, lens(32, [0.2, 5.3, 9.6], [0.2, 3.6, 0]), [dog(scene, on(-1.7, -2.6), -Math.PI / 2 - 0.75, { sit: true }), spoon(scene, [2.1, 4.95, 1.6], [-1.8, 5.3, 1.6], [0, 0.7, 0.75], true, 1.5), grab(scene, { pose: 'pinch', on: [1.3, 5.03, 1.6], along: [-1, 0.1, 0], to: [-0.97, 0.0, 0.1], palm: [-0.1, -0.95, 0.3], side: 1, from: [6.6, 5.1, 1.0], size: 1.35, colors: HERS })]) } },
  // 4. The next lamp
  'quick-4a': { size: [1400, 950], share: 0.42, make: () => sitting(EVENING, true) },
  'quick-4b': { size: [1200, 1000], share: 0.3, make: () => {
    const { scene } = stage(EVENING)
    hills(scene, '#7f8fb0', (x, z) => 3 * Math.sin(x / 24) * Math.cos(z / 30) - 9, [], GRAVEL, 1)
    const open = hand(scene, { pose: 'open', at: [0.2, -0.9, 0.2], to: [-1, 0.1, 0.1], palm: [0, 1, 0.12], side: 1, from: [6.6, -3.4, 2.6], size: 1.7, colors: HIS })
    return shot(scene, lens(32, [0.2, 3.6, 13], [0.3, -0.1, 0]), [open, paper(scene, [-0.1, -0.52, 0.35], 0.86, 0.12), glass(scene, [-0.1, -0.4, 0.2], 0.95, 0.15)])
  } },
  'quick-4c': { size: [1200, 1000], share: 0.3, make: () => view(DARK, true) },
  'quick-4e': { size: [1200, 1000], share: 0.3, make: () => view(DARK, false) },
  // she has sat up for it
  'quick-4f': { size: [1500, 1000], share: 0.42, make: () => { const p = view(DARK, false, { nights: 11 }); return { ...p, camera: lens(40, [4.2, 0.6, 13.5], [3.4, 2.7, -8]), who: [her(p.scene, [-1.6, -3.9, -3.4], -0.08, { left: [-1.6, 3.5, -2.2], right: [1.6, 3.5, -2.2] })] } } },
  // 5. Chalk
  'quick-5a': { size: [1300, 800], share: 0.34, make: () => { const p = view(MORNING, false, { hands: true }); return { ...p, who: [...p.who, glass(p.scene, [0.1, -1.62, -6.9], 0.62, 0.2)] } } },
  'quick-5b': { size: [1200, 850], share: 0.3, make: () => { const scene = sill(); return shot(scene, lens(30, [0.4, 4.2, 13], [0.3, 1.1, 0]), [glass(scene, [-1.5, 0, 0], 1.5, 0.1), hand(scene, { pose: 'open', at: [3.6, 1.7, 0.5], to: [-1, 0.02, -0.08], palm: [-0.1, -0.9, 0.4], side: 1, from: [8.4, 1.1, 3.4], size: 1.35, colors: HERS })]) } },
  'quick-5c': { size: [1200, 850], share: 0.32, make: () => { const scene = sill(); return shot(scene, lens(27, [0.5, 3.8, 13], [0.3, 1.5, 0]), [glass(scene, [-1.2, 0, 0.1], 1.75, 0.1), into(scene, [0.36, 1.5, 0.12]), hand(scene, { pose: 'flat', at: [1.3, 1.5, 0.05], to: [-1, 0.0, 0], palm: [0, -0.35, 0.95], side: 1, from: [7.6, 1.2, 2.6], size: 1.35, colors: HERS })]) } },
  'quick-5d': { size: [1000, 1000], share: 0.24, make: () => {
    const { scene } = stage({ ...EVENING, power: 0.9, much: 0.95 })
    const c = '#5a82cc'
    build(scene, (m) => m.box(0, -16, -2.4, 60, 60, 1, '#4a4478', true).box(-1.5, -14, -1.4, 15, 24, 1.2, c, true).cut([[-9, 10], [6, 10], [4, 14], [-7, 14]], -1.2, 1.0, c).box(-7.6, -9, -0.7, 0.24, 19, 0.2, '#2c4a80', true).each(4, (i) => m.can(-6.5, -5 + i * 4, -0.7, 0.62, 0.3, '#ffd24a', 0.62, 18)).bar([6.2, 9.6, -1], [9.4, -4, -0.6], 3.2, c))
    build(scene, (m) => m.cut([[-3.1, 0.3], [3.3, 0.3], [3.2, -5.6], [2.4, -6.4], [-2.3, -6.4], [-3.0, -5.6]], 0.95, 0.4, '#7aa0e0').box(0.1, 0.05, 1.05, 6.7, 0.8, 0.5, '#3f64a8', true))
    const l = new T.PointLight('#8fd0ff', 26, 9, 1.4); l.position.set(0.1, 1.2, 1.6); scene.add(l)
    return shot(scene, lens(36, [0.8, 2.6, 27], [-0.9, 0.2, 0]), [hand(scene, { pose: 'four', at: [0.2, -0.35, 0.25], to: [0.05, 1, 0.05], palm: [0, 0, 1], side: 1, from: [0.4, -5.4, 0.1], size: 1.75, colors: HERS })])
  } },
  'quick-5e': { size: [1000, 1000], share: 0.18, make: () => { const { scene } = kitchen({ sun: null, drawn: 0.5 }); const leaf = build(scene, (m) => m.box(0, 0, 0, 4.7, 8.5, 0.3, '#c98a4e', true).box(0, 1.0, 0.16, 3.3, 2.7, 0.12, '#dba566', true).box(0, 4.8, 0.16, 3.3, 2.9, 0.12, '#dba566', true).orb(1.95, 4.3, 0.4, 0.24, '#f2c84a').box(-2.35, 1.4, 0.2, 0.5, 0.7, 0.12, INK, true).box(-2.35, 6.6, 0.2, 0.5, 0.7, 0.12, INK, true), [11.4, 0.1, -5.6]); leaf.rotation.set(-0.2, -0.12, 0); return shot(scene, lens(36, [6.8, 6.2, 9.5], [7.4, 4.6, -8]), [leaf, her(scene, [6.0, 0, -4.2], -0.1, { left: [-1.5, 6.7, -1.9], right: [1.2, 6.9, -2.0], hold: ['rest', 'open'] })]) } },
  'quick-5f': { size: [1400, 1150], share: 0.4, make: () => { const { scene } = kitchen({ sun: null, drawn: 1, ajar: 1 }); return shot(scene, lens(36, [5.0, 7.2, 5.4], [6.3, 7.5, -8]), [hand(scene, { pose: 'open', at: [7.9, 7.4, -6.5], to: [-0.72, 0.72, -0.35], palm: [-0.45, -0.1, -0.9], side: 1, from: [11.8, 2.4, -1.6], size: 1.35, colors: HERS })]) } },
  'quick-5g': { size: [1000, 1100], share: 0.2, make: () => { const { scene } = kitchen({ sun: null, drawn: 1, ajar: 1 }); return shot(scene, lens(34, [6.4, 5.8, 10], [6.3, 4.8, -8]), [her(scene, [6.3, 0, -3.8], 0.05, { parcel: true, left: [-1.4, 3.1, -0.4] })]) } },
  // 6. What is for dinner
  'quick-6a': { size: [1500, 1500], share: 0.3, make: () => {
    const { scene } = stage(MORNING)
    floor(scene, '#80b468', -7)
    build(scene, (m) => { for (let i = 0; i < 4; i++) m.box(-5.4 - i * 2.1, -8, -0.4, 2.0, 24, 0.6, i % 2 ? '#a9764a' : '#b9824c', true); m.box(-3.7, -8, 0, 1.3, 24, 1.6, WOOD, true).box(3, -8, -0.6, 12, 24, 0.2, '#3a3048', true) })
    for (const [y, w] of [[1.7, 0.5], [0.3, 0.5], [-1.1, 0.5]] as const) scene.add(Object.assign(stroke([[-2.9, y], [-1.4, y + 0.5], [0.6, y + 0.1], [2.6, y + 0.7]], w, 0.1, '#5fb2ff')))
    return shot(scene, lens(32, [0.2, 0.8, 15], [0.0, -0.2, 0]), [glass(scene, [-2.0, -0.4, 0.5], 1.15, 0.1, 0.12), hand(scene, { pose: 'open', at: [1.7, 0.3, 1.5], to: [-1, 0.16, -0.25], palm: [-0.3, -0.1, -0.95], side: 1, from: [5.8, -4.2, 5], size: 1.4, colors: HIS })])
  } },
  'quick-6b': { size: [1700, 700], share: 0.7, make: () => {
    const camera = lens(36, [0, 5.6, 21], [0.4, 5.4, -4])
    const who: T.Object3D[] = []
    const { scene } = his_place(MORNING, false, (scene, at) => {
      shed(scene, at(-8.4, -3.4, 0), 0.12)
      who.push(his(scene, at(2.2, 1.5, 0.3), 0.55, [-3.9, 0.9, -2.2]))
      build(scene, (m) => { m.bar([0, 0.2, 0], [7.6, 0.2, 0.6], 0.28, WOOD).bar([0, 0.2, 1.5], [7.6, 0.2, 2.1], 0.28, WOOD).each(7, (i) => m.bar([0.8 + i, 0.24, 0], [0.8 + i, 0.24, 1.8], 0.2, WOOD)) }, at(3.2, 4.6, 0.1))
    })
    return shot(scene, camera, who)
  } },
  'quick-6d': { size: [1200, 900], share: 0.36, make: () => { let puff!: (c: T.Camera) => void; const camera = lens(32, [0, 8.4, 9.5], [0, 4.3, 0]); const who: T.Object3D[] = []; const { scene } = his_place(MORNING, false, (scene) => { build(scene, (m) => m.orb(0, 1.2, 0, 4.6, STONE, 0.42, 0.8)); who.push(build(scene, (m) => m.can(0, 0, 0, 1.25, 1.7, '#5a6a78', 1.4, 26).can(0, 1.7, 0, 1.5, 0.16, '#46545f', 1.5, 26).can(0, 1.72, 0, 1.28, 0.16, '#f2a83c', 1.28, 26).orb(0.5, 1.9, 0.3, 0.26, '#e8702f', 0.4).orb(-0.4, 1.9, -0.2, 0.24, '#7fae4a', 0.4).orb(-0.2, 1.9, 0.6, 0.2, '#e8702f', 0.4), [0, 2.9, 0]), grab(scene, { pose: 'pinch', on: [1.9, 6.04, 0], along: [0, 0, 1], to: [-0.5, -0.8, -0.3], palm: [-0.85, 0.4, 0.1], side: 1, from: [5.6, 9.2, 2.6], size: 1.2, colors: HERS }), hand(scene, { pose: 'rest', at: [-2.35, 3.3, 1.5], to: [0.25, 0.55, -0.8], palm: [1, 0, 0.1], side: -1, from: [-5.2, 1.6, 6], size: 1.2, colors: HERS }), build(scene, (m) => m.can(0, 0, 0, 1.5, 0.18, '#6f808e', 1.5, 26).can(0, 0.15, 0, 0.16, 0.25, '#46545f').orb(0, 0.52, 0, 0.27, '#46545f'), [1.7, 5.55, 0])); who.at(-1)!.rotation.z = -0.4; puff = steam(scene, [-0.2, 4.9, 0], 1.25) }); return shot(scene, camera, who, () => puff(camera)) } },
  'quick-6f': { size: [1200, 900], share: 0.36, make: () => { const camera = lens(32, [0, 6.8, 10.5], [0, 4.4, 0]); const who: T.Object3D[] = []; const { scene } = his_place(MORNING, false, (scene) => { build(scene, (m) => m.orb(0, 1.0, 0, 5, STONE, 0.42, 0.8)); who.push(build(scene, (m) => { bowl(m, 0, 0, 0, 1.6); m.can(0, 0.76, 0, 1.14, 0.07, '#f2a83c', 1.14, 24); m.each(5, (i) => m.orb([-1.7, 1.5, -0.8, 0.9, 2.1][i], [1.6, 1.9, 2.4, 2.6, 0.9][i], [0.2, 0.4, 0, 0.3, 0.6][i], [0.2, 0.18, 0.14, 0.16, 0.13][i], '#f2a83c')) }, [-1.1, 3.1, 0.2]), hand(scene, { pose: 'open', at: [2.5, 4.0, 0.6], to: [0.12, 1, 0.1], palm: [-0.3, 0, -1], side: 1, from: [4.4, 0.2, 5.4], size: 1.35, colors: HIS }), soft(scene, (c) => { for (const [x, k] of [[0, 1], [0.45, 0.7]] as const) c.add(worm([[1.45 + x, 5.35, 0.6], [1.0 + x, 5.75 + k * 0.1, 0.7], [0.9 + x, 6.15 + x * 0.3, 0.7]], [0.008, 0.028, 0.008], { sides: 6 }), paint(INK)) }), spoon(scene, [0.2, 6.3, 0.8], [1.6, 6.9, 0.7], [0, 0.4, 1])) }); return shot(scene, camera, who) } },
  // 7. Everybody
  'quick-7': { size: [1920, 1080], share: 1, make: () => {
    const { scene } = stage({ ...MORNING, sky: ['#6cd0ee', '#9ae0ee', '#c8f0ec', '#eefae0', '#fff6d0'], shade: 70 })
    floor(scene, '#84b868')
    const f = cast(scene)
    for (const [x, z, w, h, c, r, t] of [[-24, -8, 20, 15, '#ffb84a', '#e8604a', 0.22], [1, -22, 24, 19, '#6ac0d8', '#3a7a9a', 0], [27, -9, 18, 14, '#ff9aa8', '#b84a6a', -0.24], [-46, -26, 18, 17, '#c8a8e8', '#7a5a9a', 0.3], [49, -28, 20, 18, '#ffe07a', '#d8843a', -0.3]] as const) build(scene, (m) => m.box(0, 0, 0, w, h, 8, c, true).cut([[-w / 2 - 1.4, h], [w / 2 + 1.4, h], [0, h + w * 0.42]], 0, 9.4, r), [x, 0, z], t)
    const at = (x: number, y: number, z: number, w: number, h: number, turn = 0) => { const g = door(scene, [x, y, z], { w, h, glow: false }); g.rotation.y = turn; return g }
    at(-29, 0, -2.9, 5, 8, 0.22)
    // the aunt, with a cake, and her four suns
    at(-17.6, 7, -5.3, 6, 7, 0.22)
    build(scene, (m) => { m.shine(0, 0, 0, 5.8, 6.8, 0.1, '#2a2f66').box(0, -2.7, 1, 7, 3.1, 2, '#ffb84a', true); for (const [x, y, r] of [[-1.7, 5.4, 0.7], [0.4, 6, 0.5], [1.9, 4.9, 0.9], [-0.3, 4.4, 0.4]]) m.glow(x, y, 0.1, r, '#ffd24a') }, [-17.6, 7.1, -5.25], 0.22)
    f.add('chins', 6, [-17.4, 6.3, -4.4], Math.PI + 0.1, { feel: 'happy', talk: true })
    build(scene, (m) => m.can(0, 0, 0, 1.8, 0.2, WHITE, 1.8).can(0, 0.2, 0, 1.45, 1, '#ff8fb4', 1.4).can(0, 1.2, 0, 1, 0.8, '#fff0f4', 0.95).orb(0, 2.3, 0, 0.34, RED), [-15.7, 9.1, -2])
    // a baker with nine of them
    row(9, (i) => at(-8.4 + i * 2.35, 0, -17.8, 1.7, 4.8))
    f.add('mono', 4, [1.4, 0, -14.8], Math.PI, { feel: 'smug' })
    build(scene, (m) => m.box(0, 0, 0, 5, 2.6, 2, WOOD, true).each(4, (i) => m.orb(-1.7 + i * 1.1, 3, 0, 0.6, '#e0a050', 0.7)), [1.4, 0, -12.2])
    // two old friends, and nothing left to say
    at(13.5, 0, -9.5, 4.6, 7.4)
    f.add('toad', 9, [10.2, 0, -8], -Math.PI / 2 - 0.5, { feel: 'bored', kind: 'elder' })
    f.add('lug', 9, [16.6, 0, -8], Math.PI / 2 + 0.5, { feel: 'neutral', kind: 'elder' })
    // a baby, through a barn
    build(scene, (m) => m.box(0, 0, 0, 8, 6.6, 1, '#c8483a', true).box(0, 6.6, 0, 9, 0.8, 1.8, '#8a3a34', true).shine(0, 1.8, 0.5, 4, 4, 0.12, '#5fb8ff').bar([-1.5, 3.7, 0.6], [-1.1, 3.4, 2.6], 0.7, '#8f7ab8').bar([1.5, 3.7, 0.6], [1.1, 3.4, 2.6], 0.7, '#8f7ab8').orb(-1.05, 3.4, 2.8, 0.5, '#7fc0a0').orb(1.05, 3.4, 2.8, 0.5, '#7fc0a0'), [-17.6, 0, 9], 0.2)
    f.add('pouch', 14, [-17.1, 1.9, 11.8], Math.PI + 0.2, { feel: 'surprised', kind: 'child' })
    f.add('grazer', 3, [-11.4, 0, 10.6], Math.PI + 1.2, { feel: 'happy' })
    // a child, a crooked one, and another cat
    const own = at(-9.6, 0, 1.4, 2.6, 3.6, 0.1)
    own.rotation.z = 0.09
    f.add('moth', 5, [-12.6, 0, 3], Math.PI - 0.9, { kind: 'child', feel: 'surprised' })
    const cat = build(scene, (m) => m.bar([0, 1, 0.6], [0, 1.1, -0.6], 0.7, '#f08a3a').orb(0, 1.8, -0.95, 0.55, '#f08a3a').cut([[-0.5, 2.1], [-0.15, 2.25], [-0.4, 2.8]], -0.95, 0.2, '#f08a3a').cut([[0.5, 2.1], [0.15, 2.25], [0.4, 2.8]], -0.95, 0.2, '#f08a3a').bar([0, 1.2, 0.8], [0.5, 2.8, 1.2], 0.22, '#f08a3a').each(4, (i) => m.bar([i % 2 ? 0.25 : -0.25, 0.9, i < 2 ? 0.5 : -0.5], [i % 2 ? 0.25 : -0.25, 0, i < 2 ? 0.5 : -0.5], 0.2, '#f08a3a')).orb(-0.2, 1.9, -1.45, 0.1, INK).orb(0.2, 1.9, -1.45, 0.1, INK), [-8.6, 0, 3.6], Math.PI + 0.5)
    for (const [s, n, x, z, t, feel] of [['wader', 7, -30, 2.4, Math.PI - 0.5, 'happy'], ['goblin', 6, 4.2, 1.6, Math.PI + 0.4, 'happy'], ['lobster', 4, 25, 2.6, Math.PI + 0.5, 'happy'], ['pouch', 3, 9.6, 9.8, Math.PI + 0.5, 'happy'], ['wader', 2, 7.4, 6.6, Math.PI + 0.6, 'happy'], ['chins', 9, -5, 6.4, Math.PI - 0.3, 'smug'], ['elf', 8, -5.6, -4, Math.PI + 0.2, 'happy'], ['jaw', 3, 20, 3, Math.PI - 0.2, 'happy'], ['boulder', 5, -37, -6, Math.PI - 0.4, 'surprised']] as const) f.add(s, n, [x, 0, z], t, { feel, talk: n % 2 === 0 })
    for (const [x, z, t, w, h] of [[-15, -4, 0.3, 3, 5.4], [7.6, -6, -0.2, 3.2, 5.6], [18, -5, 0.4, 3, 5], [-34, -1, 0.5, 4, 7], [36, -1, -0.5, 4, 7], [-24, 6, 0.4, 3, 5.2], [22.6, 6, -0.5, 3, 5], [-2.2, 7.2, 0.25, 3, 5.4], [4.6, 8, -0.3, 2.8, 5]]) at(x, 0, z, w, h, t)
    // and somebody very tall holds one open, for whoever wants to go through
    const g = fairway(scene, [1.4, 0, 10.4], Math.PI + 0.35, { right: [1.5, 4.6, -0.9], does: 'open', palm: [0.3, 1, 0], to: [1, 0.1, -0.3], wheel: [-1.6, 0, -1.4], left: [-1.1, 4.6, -0.7], size: 0.82, step: 0.05 })
    return shot(scene, lens(46, [0, 11, 36], [0, 6.9, -8]), [cat, g.root], (_, s) => { f.tick(s); g.alien.tick(s, 0, false) })
  } },
  // 8. A quarter past
  'quick-8a': { size: [1600, 800], share: 0.53, make: () => { const { scene } = kitchen({ sun: 0, clock: 0.25, drawn: 1, ajar: 1.15, coat: true }); return shot(scene, lens(43, [1.4, 7.4, 14.4], [1.4, 5.4, -8]), [her(scene, [-4.6, 0, 3.2], 0.2, { left: [-1.3, 4.05, -2.2], right: [1.4, 4.05, -2.6], more: (m) => m.box(1.4, 3.85, -2.8, 1.2, 0.2, 0.9, '#ffb0a0', true) })]) } },
  'quick-8b': { size: [1200, 800], share: 0.42, make: () => clock(0.5, { from: [0.6, 0.6, 15], to: [0.9, -0.5, 0], fov: 32 }) },
  'quick-8c': { size: [900, 1100], share: 0.2, make: () => clock(0.5, { from: [0.9, 0, 11], to: [0.8, -0.8, 0], fov: 30 }) },
  'quick-8d': { size: [1000, 1000], share: 0.24, make: () => { const { scene } = kitchen({ sun: 3.6, clock: 0.5 }); return shot(scene, lens(41, [-0.6, 6.8, 13.5], [-0.8, 4.9, -6]), [her(scene, [1.1, 0, -4.7], 0.12, { left: [-2.5, 7.5, -2.5], right: [1.4, 3, -0.4] })]) } },
  'quick-7c': { size: [1500, 850], share: 0.4, make: () => {
    const scene = nethering()
    const f = cast(scene)
    f.add('burrower', 12, [-8.4, 0, -3.4], Math.PI - 0.6, { feel: 'happy', talk: true })
    f.add('goblin', 8, [6.6, 0, -3.8], Math.PI + 0.4, { feel: 'smug' })
    f.add('grazer', 5, [11.4, 0, -4.6], Math.PI + 0.7, { feel: 'happy' })
    f.add('pouch', 14, [-5.4, 0, 0.4], Math.PI - 0.3, { feel: 'surprised', kind: 'child' })
    f.add('chins', 3, [2.0, 0, -6.4], Math.PI + 0.05, { feel: 'happy' })
    build(scene, (m) => { m.bar([-11, 12.6, -8], [0, 11.4, -7.4], 0.1, CREAM).bar([0, 11.4, -7.4], [11, 12.6, -8], 0.1, CREAM).each(10, (i) => { const x = -9.4 + i * 2.1; const y = 11.35 + (x / 11) ** 2 * 1.2; m.cut([[x - 0.5, y], [x + 0.5, y], [x, y - 1.1]], -7.3, 0.08, ['#d8402f', '#ffd23f', '#5a9a6a'][i % 3]) }) })
    return shot(scene, lens(38, [2.4, 6.6, 24], [1.2, 6.2, -6]), f.roots(), (_, s) => f.tick(s))
  } },
  'quick-8f': { size: [1000, 1000], share: 0.2, make: () => { const { scene } = kitchen({ sun: null, drawn: 1, ajar: 1 }); curtain(scene, [CHALK[0], 0, CHALK[2] + 0.75], 0.62); return shot(scene, lens(38, [8.0, 5.6, 7], [6.7, 4.9, -8]), [grab(scene, { pose: 'pinch', on: [6.95, 5.0, -6.75], along: [0, 1, 0.1], to: [-0.85, 0.5, -0.25], palm: [-0.3, -0.2, -0.93], side: 1, from: [11, 0.6, -1.6], size: 1.25, colors: HERS })]) } },
  'quick-8g': { size: [1000, 1000], share: 0.2, make: () => { const { scene } = stage(ROOM); build(scene, (m) => { m.box(0, -14, -9, 60, 40, 1, '#ffd98f', true).can(0, -9, 0, 6.6, 9.8, DRESS, 4.6, 36).can(0, -9, 0.35, 6.55, 9.3, WHITE, 4.6, 36).can(0, 0.3, 0.2, 4.75, 0.7, WHITE, 4.7, 36); m.box(1.2, -6, 6.1, 4.4, 4.2, 0.5, '#f4f0ff', true).box(1.2, -2.2, 6.3, 4.4, 0.5, 0.4, '#5a8fd0', true) }); return shot(scene, lens(33, [0, 1.6, 19], [0.4, -1.2, 4]), [spoon(scene, [0.95, -0.9, 8.25], [-2.1, 2.1, 8.3], [0.3, 0.3, 0.9], true, 1.5), grab(scene, { pose: 'pinch', on: [0.4, -0.35, 8.27], along: [-0.72, 0.7, 0], to: [-0.8, 0.58, 0.1], palm: [-0.55, -0.75, 0.3], side: 1, from: [5.4, -4.2, 7.4], size: 1.45, colors: HERS })]) } },
  // 10. The fence
  'quick-10': { size: [1920, 1080], share: 1, make: () => {
    const { scene, on } = meadow()
    build(scene, (m) => cottage(m, '#fff0d8', '#d8604a', true), on(-9, -15, -0.3), 0.3)
    const [fx, fy, fz] = on(0, -1.4, -0.1)
    fence(scene, [fx - 15, fy, fz], 21)
    blossoms(scene, 44, (_, z) => z > 2.4 || z < -5, 150)
    build(scene, (m) => m.can(0, 0, 0, 1.1, 0.5, '#5a8fd0', 1.3, 24).can(0, 0.42, 0, 1.05, 0.1, '#a6dcec', 1.05, 24), on(9.2, 0.6, 0.22))
    // it hangs from the tip of a board, by a loop of red cord
    build(scene, (m) => { const [a, b, c]: V[] = [[2.62, fy + 3.55, fz + 0.45], [3, fy + 3.12, fz + 0.72], [3.38, fy + 3.55, fz + 0.45]]; m.bar(b, a, 0.09, '#c0553f').bar(b, c, 0.09, '#c0553f').bar(a, [3, fy + 3.98, fz - 0.1], 0.09, '#c0553f').bar(c, [3, fy + 3.98, fz - 0.1], 0.09, '#c0553f') })
    const a = her(scene, on(-1.7, 1.5), -0.75, { left: [-1.2, 2.8, 0], right: [1.5, 3.7, -2.5], give: [0.2, 0.1, -1] })
    return shot(scene, lens(27, [3.2, 5.0, 21], [3.2, 3.9, -2]), [a, spoon(scene, [3, fy + 3.3, fz + 0.62], [3.05, fy + 0.7, fz + 0.5], [0.1, 0, 1], true, 1.2)])
  } },
  // 11. The last house
  'quick-11a': { size: [1600, 800], share: 0.57, make: () => {
    const who: T.Object3D[] = []
    const { scene } = his_place(MORNING, false, (scene, at) => {
      who.push(his(scene, at(0.9, 0.4, 0.55), -0.7, [3.2, 0.2, -3.9]), her(scene, at(-13, 1.6), -Math.PI / 2 + 0.35, { run: 0.35, left: [-1.4, 3, -0.4] }))
      shed(scene, at(10.6, -6, 0), -0.1)
      build(scene, (m) => m.can(0, 0, 0, 0.9, 1.3, '#5a6a78', 1, 18).can(0, 1.3, 0, 1.05, 0.12, '#46545f', 1.05, 18).each(4, (i) => m.bar([Math.cos(i * 1.6) * 1.3, -0.5, Math.sin(i * 1.6) * 1.3], [0, 0.05, 0], 0.26, DARKWOOD)).glow(0, -0.2, 0, 0.42, '#ff9a3a', 1.2), at(-4.6, 2, 0.5))
    })
    return shot(scene, lens(39, [-2, 5.8, 21], [-1.8, 5.4, -4]), who)
  } },
  'quick-11d': { size: [1200, 1000], share: 0.32, make: () => sitting(MORNING, false, { hot: true, door: true }) },
  // 12. Two lights
  'quick-12a': { size: [1400, 900], share: 0.4, make: () => { const { scene } = kitchen({ air: DIM, sun: null, drawn: 0.5 }); const lamp = new T.PointLight('#ffcf7a', 90, 26, 1.4); lamp.position.set(1, 7, -2); scene.add(lamp); return shot(scene, lens(38, [5.4, 6.4, 11], [4.6, 5.0, -8]), [her(scene, [6.1, 0, -4.4], 0, { left: [-0.9, 7.6, -2.0], right: [1.0, 7.7, -2.0], hold: ['open', 'open'] }), glass(scene, [6.1, 7.7, -7.0], 0.62, 0.1)]) } },
  'quick-12b': { size: [1100, 950], share: 0.28, make: () => table([-4.6, 11.4, 8], [-4.6, 5.2, -0.8], 27, (scene) => tying(scene, [-4.6, TOP, -1], 0.95, 1.3, 0.85), DIM) },
  'quick-12c': { size: [1100, 950], share: 0.28, make: () => { const { scene } = kitchen({ sun: null }); const roll = dice(15); build(scene, (m) => { m.box(-6.6, 0, -3, 0.6, 4, 0.6, '#c98a4e', true); m.each(11, (i) => { const [x, z] = [-3.8 + (i % 4) * 2.1 + roll() * 0.7, 1.4 + Math.floor(i / 4) * 1.7 + roll() * 0.7]; m.orb(x, 0.55, z, 0.62, '#fffaf0', 0.85).orb(x + 0.3, 0.75, z + 0.2, 0.42, '#f0e6d4', 0.9).orb(x - 0.3, 0.5, z + 0.3, 0.4, '#fffaf0', 0.8) }) }); const l = build(scene, (m) => { m.box(0, 0, 0, 6.4, 4.4, 0.08, '#fffaf0', true).word('To everybody', 0, 3.55, 0.08, 0.62, INK, { hand: true }).word('A door has', 0, 2.45, 0.08, 0.78, INK, { hand: true }).word('two sides.', 0, 1.5, 0.08, 0.78, INK, { hand: true })}, [0.2, 0.1, 10.9]); l.rotation.x = -Math.PI / 2; l.rotation.z = 0.06; return shot(scene, lens(39, [0.2, 13.0, 15.6], [0.2, 0, 6.0]), [l]) } },
  'quick-12d': { size: [1000, 950], share: 0.3, make: () => {
    const { scene } = stage(MORNING)
    floor(scene, '#c4a274')
    build(scene, (m) => { for (const [x, w, c, roof] of [[-15, 15, '#ffe0b0', '#d8604a'], [15, 15, '#d8ecf0', '#4a8ab8']] as const) m.box(x, 0, -9, w, 12, 5, c, true).cut([[x - w / 2 - 1, 12], [x + w / 2 + 1, 12], [x, 18]], -9, 6, roof) })
    door(scene, [0, 0, -2], { w: 6.4, h: 9.6, wood: '#8a5a3c' })
    const l = build(scene, (m) => { m.box(0, 0, 0, 2.1, 2.6, 0.06, '#fffaf0', true).each(3, (i) => m.box(0, 1.9 - i * 0.4, 0.05, 1.5 - (i % 2) * 0.3, 0.1, 0.03, '#8a8296', true)).box(0, 0.35, 0.05, 1.2, 0.16, 0.03, RED, true).orb(0, 2.45, 0.08, 0.13, RED) }, [4.1, 4.2, -1.3])
    l.rotation.z = 0.08
    const f = cast(scene)
    f.add('chins', 6, [-1.0, 0, -0.6], Math.PI + 0.5, { feel: 'happy', talk: true })
    f.add('wader', 7, [-5.0, 0, 1.2], Math.PI - 0.6, { feel: 'happy' })
    const cake = build(scene, (m) => m.can(0, 0, 0, 1.2, 0.16, WHITE, 1.2).can(0, 0.16, 0, 0.95, 0.8, '#ff8fb4', 0.9).orb(0, 1.1, 0, 0.24, RED), [0.7, 2.7, 1.2])
    return shot(scene, lens(38, [0.8, 5.6, 16], [0.4, 4.9, -2]), [l, cake, ...f.roots()], (_, s) => f.tick(s))
  } },
  'quick-12e': { size: [1600, 780], share: 0.65, seconds: 6, make: () => view(EVENING, true, { doors: 210, near: 2.4 }) },
  // 13. Somebody who has read it
  'quick-13a': { size: [1800, 760], share: 0.95, make: () => {
    const scene = nethering({ empty: true })
    const g = fairway(scene, [9.4, 0, 3.4], Math.PI / 2 + 0.15, { step: 0.7, lean: 0.05, nod: -0.05 })
    return shot(scene, lens(33, [0.6, 6.6, 26], [0.6, 5.6, -4]), [g.root], (_, s) => g.alien.tick(s, 0, false))
  } },
  'quick-13b': { size: [1050, 950], share: 0.26, make: () => {
    const { scene } = meadow()
    const l = build(scene, (m) => { m.box(0, -2.6, 0, 6.4, 6.4, 0.06, '#fffaf0', true).word('A door', 0, 2.95, 0.08, 0.8, INK, { hand: true }).word('has two sides.', 0, 2.05, 0.08, 0.74, INK, { hand: true }).word('There were 214', 0, 0.75, 0.08, 0.6, INK, { hand: true }).word('of them.', 0, 0.05, 0.08, 0.6, INK, { hand: true }).word('Watch yours.', 0, -1.6, 0.08, 0.86, RED, { hand: true })}, [0, 5.2, 0])
    l.rotation.x = -0.25
    const hold = ([-1, 1] as const).map((k) => grab(scene, { pose: 'card', on: [k * 2.95, 3.75, 0.28], along: [-k * 0.75, 0.66, 0], to: [-k * 0.75, 0.66, -0.12], palm: [0, 0.25, 0.97], side: k, from: [k * 6.4, -0.4, 3.2], size: 1.3, colors: HIS_SLEEVE, more: -0.05 }))
    return shot(scene, lens(37, [0, 7.0, 12.4], [0, 4.7, 0]), [l, ...hold])
  } },
  'quick-13c': { size: [950, 950], share: 0.21, make: () => {
    const { scene } = stage(MORNING)
    floor(scene, '#c4a274')
    tracks(scene, { x: 0, wide: 14, cols: 9, from: -12, to: 6, step: 1.8, out: false, small: 20, seed: 9, k: 1.1 })
    const g = fairway(scene, [-2.9, 0, 0.9], -Math.PI / 2, { wheel: [-0.9, 0, 3.3 - 6.4], step: 0.6 })
    return shot(scene, lens(27, [-0.1, 5.2, 13.5], [-0.1, 2.0, 0]), [g.root], (_, s) => g.alien.tick(s, 0, false))
  } },
  'quick-13d': { size: [1000, 950], share: 0.23, make: () => {
    const { scene } = stage(MORNING)
    floor(scene, '#84b868')
    build(scene, (m) => cottage(m, '#ffe0b0', '#d8604a', true), [9.5, 0, -11], -0.3).scale.setScalar(1.35)
    const g = fairway(scene, [-0.6, 0, 1.4], Math.PI - 0.35, { nod: -0.06, aside: 0.12, feel: 'happy', right: [1.7, 7.0, -1.7], does: 'four', palm: [0, 0, -1], to: [0.3, 1, -0.1] })
    return shot(scene, lens(27, [0.2, 9.2, 16], [0.5, 8.2, 0]), [g.root], (_, s) => g.alien.tick(s, 0, false))
  } },
  'quick-13e': { size: [1200, 950], share: 0.3, make: () => {
    const { scene } = stage({ ...ROOM, sky: ['#8fbf6a', '#8fbf6a'] })
    build(scene, (m) => m.box(0, -1, 0, 60, 1, 60, '#8fbf6a', true))
    ledger(scene, [0, 0, 0], [['Nethering', 'the Muster', '1', '214']])
    const [x, y, z] = inLedger(0, 3)
    const tip: V = [x + 0.75, y + 0.05, z + 0.25]
    const h = grab(scene, { pose: 'pinch', on: [tip[0] + 0.62, tip[1] + 0.66, tip[2] + 0.62], along: [0.6, 0.62, 0.6], to: [-0.7, -0.35, -0.62], palm: [-0.45, -0.85, 0.35], side: 1, from: [tip[0] + 5.6, 4.2, tip[2] + 5.6], size: 1.3, colors: HIS_SLEEVE })
    const p = build(scene, (m) => m.bar(tip, [tip[0] + 1.6, tip[1] + 1.66, tip[2] + 1.6], 0.2, RED).orb(tip[0], tip[1], tip[2], 0.09, INK))
    return shot(scene, lens(30, [2.0, 13, 6.4], [2.0, 0, -0.9]), [h, p])
  } },
}
void settle
export { glass, birch, blossoms, bowl, bundle, CHALK, DARK, DIM, door, EVENING, face, HERS, her, his_place, HIS, kitchen, meadow, MORNING, ROOM, steam, table, TOP, tying, high }
