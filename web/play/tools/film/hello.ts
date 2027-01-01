/**
 * The pictures of "Hello, Next Door", the first comic there is. The script is docs/comics/hello-next-door.md, and what is said over the pictures
 * is in content/comics/hello-next-door/issue.json. Posy walks from the left to the right through all of it, and a small box is in every picture.
 */
import * as T from 'three'
import { ball, build as grow, deep, egg, INK as PEN, loft, paint, type Species, WHITE as TEETH, worm } from '@/scene/people/species/kit'
import type { Corner } from '@/engine/paint/solid'
import type { Mark } from '@/scene/kit/marks'
import type { Feeling } from '@/rules/people/faces'
import { dice } from '@/rules/base/rough'
import { cast, floor, hills, lit } from './ages'
import { band, type Strip, through } from './band'
import { hostel } from './hostel'
import { GRAVEL, landing } from './landing'
import { type Dressed, grab, hand, type Pose, soft } from './hands'
import type { Printed } from './print'
import { fairway, HIS_SLEEVE } from './fairway'
import { rain } from './scenery'
import { birch, blossoms, cottage, dog, face, fence, glass, kitchen, meadow, spoon, steam } from './quick'
import { type Air, build, flat, halo, lens, type Panel, settle, stage, v } from './scarf'
import { ridges, sky, sunny } from './scenic'
import { crossing, marker, STEP, steps, world } from './worlds'
import type { V } from './studio'

const [INK, CREAM, WOOD, DARKWOOD, WHITE, STONE, RED, CORD, KRAFT] = ['#2b2438', '#fff6e0', '#b9824c', '#7a5238', '#ffffff', '#c9c4b8', '#d8402f', '#3f7fe0', '#c98f52']
const [PINK, SUN, BOOT, HIDE] = ['#f58aa6', '#ffc233', '#2f8f9a', '#a4643a']
/** A mitten that somebody has put on by nature. */
const PAW: Dressed = [PINK, PINK, PINK]

// ---------- the box ----------
/** As small as a bar of soap: brown paper, blue string. at: the middle of its foot. */
export const parcel = (scene: T.Object3D, at: V, k = 1, turn = 0, lean = 0) => {
  const g = soft(scene, (c) => {
    c.add([new T.BoxGeometry(0.74, 0.42, 0.52).translate(0, 0.21, 0)], paint(KRAFT))
    c.add([new T.BoxGeometry(0.3, 0.02, 0.16).translate(-0.16, 0.43, 0.13)], paint(CREAM))
    for (const b of [new T.BoxGeometry(0.77, 0.45, 0.07), new T.BoxGeometry(0.07, 0.45, 0.55)]) c.add([b.translate(0.08, 0.21, 0)], paint(CORD))
    for (const s of [-1, 1]) c.add(worm([[0.08, 0.45, 0], [0.08 + s * 0.16, 0.58, 0.03], [0.08 + s * 0.22, 0.48, 0.1], [0.08, 0.45, 0]], [0.035, 0.035], { sides: 7, steps: 12 }), paint(CORD)).add(worm([[0.08, 0.45, 0], [0.08 + s * 0.12, 0.47, 0.16], [0.08 + s * 0.17, 0.44, 0.26]], [0.032, 0.03], { sides: 7, steps: 8 }), paint(CORD))
  }, at, k)
  g.rotation.set(0, turn, lean, 'YXZ')
  return g
}

// ---------- Posy ----------
/** It was made for somebody with a larger head. */
const hat = (c: { add: (g: T.BufferGeometry | T.BufferGeometry[], color: T.Color) => unknown }) => {
  const [sun, dark] = [paint(SUN), paint('#3a3f6e')]
  c.add(loft([[-0.06, 0.98, 0.96], [0.0, 1.02, 1.0], [0.24, 1.04, 1.02], [0.3, 1.02, 1.0]], { soft: 2.1, sides: 34 }), dark)
  c.add(loft([[0.26, 1.03, 1.01], [0.5, 1.3, 1.28], [0.74, 1.34, 1.32], [0.98, 1.12, 1.1], [1.08, 0.7, 0.7], [1.1, 0.1, 0.1]], { soft: 2.1, sides: 34 }), sun)
  c.add(ball(0.24, 0.12, 0.24, [0, 1.13, 0], 12), dark)
  c.add(loft([[-0.16, 0.86, 0.5, -1.02], [-0.04, 0.92, 0.55, -0.98], [0.04, 0.9, 0.5, -0.92]], { soft: 2.3, sides: 26 }), dark)
  // a letter in brass
  c.add([new T.BoxGeometry(0.62, 0.42, 0.1).rotateX(-0.3).translate(0, 0.36, -1.13)], paint('#fff2c4'))
  for (const k of [-1, 1]) c.add(worm([[k * 0.24, 0.49, -1.225], [0, 0.35, -1.2]], [0.022, 0.022], { sides: 6, steps: 3 }), PEN)
}
const capped = (scene: T.Object3D, at: V, lean = 0) => { const g = soft(scene, hat, at); g.rotation.set(lean, 0, 0.12); return g }
type Stand = { /** Where the hands are, from the feet, with the front at -z. */ left?: V; right?: V; step?: number; /** On something as high as this, with the legs out in front. */ sit?: number | null; lean?: number; tip?: number; cap?: boolean; bag?: boolean; /** Holding their breath. */ puffed?: boolean; asleep?: boolean; /** Where the box is: on the way, which is under an arm or on top of the bag; on the open right hand, on her cap, or somewhere else. */ box?: 'bag' | 'right' | 'cap' | 'none' | V; boots?: boolean; boxTurn?: number; /** The side that the box is on. */ side?: 1 | -1 }
const HIGH = 1.85
const shape = ({ puffed = false, asleep = false, left = [-1.45, 1.35, -0.35], right = [1.45, 1.35, -0.35], step = 0.25, sit = null, lean = 0, tip = 0, cap = true, bag = true, boots = true }: Stand): Species => ({
  name: 'Posy', high: 3.9, wide: 1.4, skins: [PINK],
  make(b) {
    const [hide, sole] = [paint(HIDE), paint(boots ? BOOT : PINK)]
    const [sin, cos] = [Math.sin(lean), Math.cos(lean)]
    for (const k of [-1, 1]) b.part([k * 0.46, 0, 0], (c) => {
      const foot: Corner = sit === null ? [k * 0.05, 0, -k * step] : [k * 0.12, 0.42, -1.55]
      const hip: Corner = [0, 0.95, sit === null ? 0 : -0.5]
      c.add(worm([hip, [k * 0.04, sit === null ? 0.6 : 0.78, (hip[2] + foot[2]) / 2 - 0.05], [foot[0], foot[1] + 0.3, foot[2] + (sit === null ? 0.05 : 0.28)]], [0.24, 0.21, 0.19], { sides: 12 }), b.skin)
      if (sit === null) c.add(worm([[foot[0], 0.2, foot[2] + 0.18], [foot[0], 0.24, foot[2] - 0.18], [foot[0], 0.2, foot[2] - 0.56]], [0.24, 0.3, 0.26], { sides: 14, flat: 0.85 }), sole).add(loft([[0.32, 0.27, 0.27, foot[2] + 0.06, foot[0]], [0.52, 0.31, 0.31, foot[2] + 0.06, foot[0]]], { soft: 2.2, sides: 16 }), sole)
      else c.add(worm([[foot[0], foot[1] - 0.1, foot[2] + 0.1], [foot[0], foot[1] + 0.12, foot[2] - 0.12], [foot[0] + k * 0.05, foot[1] + 0.56, foot[2] - 0.16]], [0.26, 0.3, 0.25], { sides: 14, flat: 0.85 }), sole)
    })
    const turn = (p: V): Corner => [p[0], 0.8 + (p[1] - 0.8) * cos, p[2] - (p[1] - 0.8) * sin]
    const h = egg({ w: 1.08, h: 1.24, d: 0.98, y: HIGH - 0.8, soft: 2.25, up: 2.3, jaw: (s) => 1 - 0.12 * Math.max(0, s) ** 1.5 })
    const body = b.part([0, 0.8, 0], (c) => {
      c.add(h.solid(34, 22), b.skin)
      // a paler front, and a tuft on each side where others have cheeks
      if (asleep) for (const k of [-1, 1]) c.add(worm([0, 1, 2, 3, 4].map((i): Corner => { const x = k * (0.13 + i * 0.13); const y = 1.32 - Math.sin((i / 4) * Math.PI) * 0.13; return [x, y, h.front(x, y) - 0.03] }), [0.04, 0.055, 0.04], { sides: 7, steps: 16 }), PEN)
      else for (const k of [-1, 1]) c.eye([k * 0.36, 1.36, h.front(k * 0.36, 1.36) - 0.09], 0.56, 0.74, { on: h, soft: 2.1, pupil: [0.56, 0.62] }).brow([k * 0.4, 1.9, h.front(k * 0.4, 1.9) - 0.03], 0.5, 0, paint('#8a3a5a'), 0.09, h)
      c.mouth([0, 0.72, h.front(0, 0.72) - (puffed ? 0.12 : 0.02)], puffed ? 0.2 : 0.78, puffed ? 0 : 0.26, { thick: 0.07, open: 0.5, teeth: TEETH, on: h })
      c.add(ball(0.2, 0.16, 0.16, [0, 1.06, h.front(0, 1.06) - 0.05], 12), paint('#e0587e'))
      for (const k of [-1, 1]) {
        c.add(puffed ? ball(0.86, 0.8, 0.7, [k * 0.62, 0.74, h.front(k * 0.62, 0.74) + 0.06], 18) : ball(0.34, 0.2, 0.08, [k * 0.68, 0.86, h.front(k * 0.68, 0.86)], 14), paint(puffed ? '#ff7f9c' : '#ff6f92'))
        // ears like leaves, that the cap pushes down
        c.add(worm([[k * 0.86, 1.66, 0.06], [k * 1.24, 1.72, 0.1], [k * 1.62, 1.42, 0.14]], [0.13, 0.24, 0.03], { sides: 12, steps: 14, flat: 0.45 }), deep(b.skin, 0.92))
      }
      c.add(ball(0.5, 0.46, 0.46, [0, 0.3, 1.0], 12), WHITE_FUR)
      if (!cap) c.add(worm([[0, 2.2, 0], [0.06, 2.6, -0.04], [0.3, 2.78, -0.16]], [0.16, 0.14, 0.02], { sides: 10 }), deep(b.skin, 0.85)).add(worm([[-0.08, 2.2, 0.05], [-0.2, 2.5, 0.05], [-0.42, 2.56, -0.02]], [0.13, 0.11, 0.02], { sides: 10 }), deep(b.skin, 0.85))
      if (bag) {
        // two straps over the shoulders, and what they carry is nearly as large as who carries it
        for (const k of [-1, 1]) c.add(worm([0.28, 0.6, 0.95, 1.3, 1.62, 1.86].map((y, i): Corner => { const x = k * (0.92 - i * 0.02); const [p, , q] = h.at(k * (0.95 + i * 0.03), y, 0.03); void x; return [p, y, q] }).concat([[k * 0.66, 1.98, 0.2], [k * 0.66, 1.75, 0.95]]), [0.09, 0.09], { sides: 8, steps: 26, flat: 0.5 }), hide)
        c.put({ x: 0, y: 0.98, z: 1.62, turn: [-0.06, 0, 0] }, () => {
          c.add([new T.BoxGeometry(2.2, 1.9, 1.05)], hide)
          c.add([new T.BoxGeometry(2.3, 0.95, 0.12).translate(0, 0.52, 0.56)], deep(hide, 0.82)).add([new T.BoxGeometry(2.3, 0.12, 1.18).translate(0, 0.98, 0.02)], deep(hide, 0.82))
          for (const x of [-0.6, 0.6]) c.add([new T.BoxGeometry(0.2, 0.5, 0.06).translate(x, 0.0, 0.62)], paint('#7a4426')).add([new T.BoxGeometry(0.3, 0.2, 0.08).translate(x, -0.12, 0.64)], paint('#e0a93a'))
          // letters that never fit in
          for (const [x, y, r, w] of [[-0.62, 1.12, 0.2, 0.8], [0.1, 1.2, -0.12, 0.9], [0.72, 1.08, 0.3, 0.66]] as const) c.add([new T.BoxGeometry(w, 0.62, 0.05).rotateZ(r).translate(x, y, 0.22 + x * 0.1)], paint(CREAM)).add([new T.BoxGeometry(0.14, 0.16, 0.06).rotateZ(r).translate(x + w * 0.28, y + 0.18, 0.22 + x * 0.1)], paint(x > 0.5 ? '#3f7fe0' : RED))
        })
      }
    })
    body.rotation.x = -lean
    b.part([0, 0, 0], (c) => [left, right].forEach((to, i) => {
      const k = i ? 1 : -1
      const from = turn([k * 0.9, 1.72, -0.06])
      c.add(worm([from, elbow(k, to, lean), to], [0.2, 0.165, 0.14], { sides: 12, steps: 16 }), b.skin)
    }))
    if (cap) {
      const top = b.part(turn([0, 2.56, 0.05]), hat)
      top.rotation.set(-lean + 0.05 + tip, 0, 0.09)
    }
    return () => {}
  },
})
const WHITE_FUR = paint('#fff0f2')
const elbow = (k: number, h: V, lean = 0): Corner => { const s: V = [k * 0.9, 0.8 + 0.92 * Math.cos(lean), -0.06 - 0.92 * Math.sin(lean)]; const far = Math.hypot(h[0] - s[0], h[1] - s[1], h[2] - s[2]); const slack = Math.max(0.06, 0.5 - far * 0.2); return [(s[0] + h[0]) / 2 + k * slack, (s[1] + h[1]) / 2 - slack * 0.7, (s[2] + h[2]) / 2 + 0.08] }
type Look = Stand & { feel?: Feeling; look?: V; size?: number; /** What the hands do, and where their fingers and palms go. */ does?: [Pose, Pose]; to?: [V | null, V | null]; palm?: [V | null, V | null]; /** What a hand is closed around, and which way that lies. */ holds?: [[Pose & ('hold' | 'pinch' | 'key' | 'card'), V] | null, [Pose & ('hold' | 'pinch' | 'key' | 'card'), V] | null] }
export function posy(scene: T.Object3D, at: V, turn = 0, how: Look = {}) {
  const { feel = 'happy', look, size = 1, box = 'bag', bag = true, lean = 0, sit = null } = how
  const does: [Pose, Pose] = [...(how.does ?? ['rest', 'rest'])]
  const [left, right] = [[...(how.left ?? [-1.45, 1.35, -0.35])] as V, [...(how.right ?? [1.45, 1.35, -0.35])] as V]
  const hang = how.side ?? 1
  // The parcel is what she is out here for, so one has to see it: under her arm, on the side that is turned to whoever looks. If she needs both, it is tied on top of the bag
  const free = (k: number) => does[k > 0 ? 1 : 0] === 'rest' && !(k > 0 ? how.right : how.left) && !how.holds?.[k > 0 ? 1 : 0]
  const arm = box === 'bag' && bag ? [hang, -hang].find(free) : undefined
  const [to, palm] = [[...(how.to ?? [null, null])], [...(how.palm ?? [null, null])]]
  if (arm) { const i = arm > 0 ? 1 : 0; const h = i ? right : left; h.splice(0, 3, arm * 1.86, 1.14, -0.72); does[i] = 'rest'; to[i] = [-arm * 0.3, -0.18, -0.9]; palm[i] = [-arm, 0.1, -0.2] }
  const a = grow(shape({ ...how, left, right }), { skin: PINK, wear: SUN, roll: dice(3), rest: feel })
  a.feel(feel)
  const own = new T.Group()
  own.position.set(at[0], at[1] + (sit === null ? 0 : sit - 0.75), at[2])
  own.rotation.y = turn
  own.scale.setScalar(size)
  own.add(a.root)
  for (const [i, h] of [left, right].entries()) {
    const k = i ? 1 : -1
    const e = elbow(k, h, lean)
    const held = how.holds?.[i]
    if (held) { grab(own, { pose: held[0], on: v(h).add(v(h).sub(v(e)).normalize().multiplyScalar(0.36)).toArray() as V, along: held[1], palm: palm[i] ?? [-k, 0, 0], to: to[i] ?? undefined, side: k as 1 | -1, from: e, size: 0.5, colors: PAW, bare: true }); continue }
    hand(own, { pose: does[i], at: h, to: to[i] ?? (v(h).sub(v(e)).toArray() as V), palm: palm[i] ?? [-k, 0, 0], side: k as 1 | -1, from: e, size: 0.5, colors: PAW, bare: true })
  }
  if (box === 'right') parcel(own, [right[0] - 0.02, right[1] + 0.1, right[2] - 0.42], 1, 0.2)
  if (Array.isArray(box)) parcel(own, box, 1, how.boxTurn ?? 0.15)
  if (arm) parcel(own, [arm * 1.34, 0.88, -0.78], 1.6, arm * (Math.PI / 2 - 0.2))
  else if (box === 'bag' && bag) { const top = parcel(own, [hang * 0.42, 0.8 + 1.96 * Math.cos(lean) + 1.5 * Math.sin(lean), 1.5 * Math.cos(lean) - 1.96 * Math.sin(lean)], 1.7, 0.2, hang * 0.05); top.rotation.x = -lean }
  if (box === 'cap') parcel(own, [0, 3.24, 0.02], 1.7, 0.18)
  own.traverse((o) => { if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = !(o.material as T.Material).transparent })
  scene.add(own)
  if (look) a.look(v(look))
  return { root: own, alien: a }
}

// ---------- pictures ----------
type Folk = ReturnType<typeof cast>
type Set = { scene: T.Scene; /** Something on the ground, where the place is somebody else's. */ on: Land['on']; folk: Folk; /** Posy, who is in nearly all of them. */ me: (at: V, turn: number, how?: Look) => ReturnType<typeof posy>; /** Whoever gets a bold line around them as well. */ also: (...o: T.Object3D[]) => void; /** What has to turn to whoever looks. */ turns: (f: (c: T.Camera) => void) => void }
type Draw = (o: Set) => T.PerspectiveCamera
export const pic = (size: [number, number], share: number, air: Air | (() => { scene: T.Scene; on?: Land['on'] }), draw: Draw, reach = 420): Panel => ({ size, share, make: (): Printed => {
  const { scene, on = (x: number, z: number, h = 0): V => [x, h, z] } = typeof air === 'function' ? air() : { ...stage(air) } as { scene: T.Scene; on?: Land['on'] }
  const folk = cast(scene)
  const [who, live, turning]: [T.Object3D[], ReturnType<typeof posy>[], ((c: T.Camera) => void)[]] = [[], [], []]
  const camera = draw({ scene, on, folk, me: (at, turn, how) => { const p = posy(scene, at, turn, how); live.push(p); who.push(p.root); return p }, also: (...o) => { who.push(...o) }, turns: (f) => { turning.push(f) } })
  const tick = (_: number, s: number) => { folk.tick(s); for (const p of live) p.alien.tick(s, 0, false); for (const f of turning) f(camera) }
  settle((s) => tick(0, s), 0.9)
  return { scene, camera, reach, who: [...who, ...folk.roots()], tick }
} })
/** To the right, and a little towards whoever looks. */
const ON = -Math.PI / 2 - 0.55
const SHUT = (s: string[]): Air => ({ sky: s, sun: '#fff0cc', way: [-0.5, 0.85, 0.75], power: 0.85, over: '#fffaf0', under: '#c89a88', much: 0.8, shade: 30 })
/** Hills that aren't too high for a path, and higher far away. */
const roll_ = (k = 1) => (x: number, z: number) => 1.5 * Math.sin(x / 24 + k) * Math.cos(z / 29 + k) + Math.max(0, -z - 40) * 0.13 + 7 * Math.sin(x / 50 + k * 2) * Math.min(1, Math.max(0, (-z - 40) / 90))
type Land = { high: (x: number, z: number) => number; on: (x: number, z: number, h?: number) => V }
const WAY: [number, number][] = [[-140, 6], [-50, 3], [-20, 0.5], [0, 0], [20, -0.5], [50, -3], [140, -10]]
const land = (scene: T.Object3D, color: string, { k = 1, way = WAY, strip = GRAVEL as Strip, wide = 2 } = {}): Land => { const high = roll_(k); hills(scene, color, high, way, strip, wide); return { high, on: (x, z, h = 0) => [x, high(x, z) + h, z] } }
const puff = (scene: T.Object3D, at: V, all: [x: number, y: number, z: number, r: number, color: string, flat?: number][], k = 1) => soft(scene, (c) => { for (const [x, y, z, r, color, f = 0.9] of all) c.add(ball(r * 2, r * 2 * f, r * 2, [x, y, z], 22), paint(color)) }, at, k)
const tree = (scene: T.Object3D, at: V, k: number, colors: string[], trunk = DARKWOOD) => { build(scene, (m) => m.can(0, -0.4, 0, 0.7, 6, trunk, 0.45, 9), at).scale.setScalar(k); puff(scene, at, [[0, 8, 0, 3.7, colors[0]], [-2.5, 6.8, 0.8, 2.3, colors[1]], [2.5, 7.2, 0.6, 2.4, colors[1]]], k).traverse((o) => { o.castShadow = o.receiveShadow = true }) }

// ---------- between the worlds ----------
/** Between two worlds: nothing above and nothing below. */
const OPEN: Air = { sky: ['#0b0a34', '#17124e', '#2a1a6c', '#4a2a8a', '#7a3c9c', '#b0569c'], sun: '#fff0d8', way: [-0.5, 0.7, 0.8], power: 1.05, over: '#b8b0ff', under: '#5a3a90', much: 0.9, stars: 320, shade: 60 }

/**
 * Everything that there is at home, as one sees it from far outside: two arms of stars around a bright middle. Nothing in it is a picture; it is cut
 * out of paper in a few colors, with a dot for each of the larger suns.
 */
export function swirl(scene: T.Object3D, at: V, r: number, [outer, inner, core]: [string, string, string], lean: [number, number, number], seed = 5) {
  const g = new T.Group()
  g.position.set(...at)
  g.rotation.set(...lean)
  scene.add(g)
  const roll = dice(seed)
  const put = (geo: T.BufferGeometry, color: string, z: number, much = 1) => { const o = new T.Mesh(geo, flat(color, much)); o.position.z = z * r; o.renderOrder = 2; g.add(o) }
  const arm = (turn: number, wide: number, from: number, to: number) => {
    const spot = (t: number, off: number): [number, number] => { const a = turn + t * 4.7; const d = r * (0.12 + 0.9 * t ** 0.85) + off * r * wide * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12)) ** 0.8; return [Math.cos(a) * d, Math.sin(a) * d * 0.98] }
    const n = 70
    const line = (side: number) => Array.from({ length: n + 1 }, (_, i) => spot(from + ((to - from) * i) / n, side * (1 + 0.16 * Math.sin(i * 0.9 + turn * 3 + side))))
    return new T.ShapeGeometry(new T.Shape([...line(1), ...line(-1).reverse()].map(([x, y]) => new T.Vector2(x, y))))
  }
  put(new T.CircleGeometry(r * 0.98, 60), outer, -0.02, 0.22)
  for (const k of [0, Math.PI]) { put(arm(k, 0.19, 0, 1), outer, 0); put(arm(k, 0.115, 0.02, 0.93), inner, 0.004); put(arm(k, 0.04, 0.03, 0.8), core, 0.008) }
  for (const k of [Math.PI / 2, Math.PI * 1.5]) put(arm(k, 0.07, 0.05, 0.72), outer, 0.002, 0.8)
  for (const [k, c] of [[0.27, inner], [0.2, core], [0.12, '#ffffff']] as const) put(new T.SphereGeometry(r * k, 28, 18).scale(1, 1, 0.55), c, 0.01)
  const dots = new T.InstancedMesh(new T.CircleGeometry(1, 7), flat('#fff8e0'), 620)
  const m = new T.Matrix4()
  for (let i = 0; i < 620; i++) { const t = roll(); const a = (i % 2) * Math.PI + t * 4.7 + (roll() - 0.5) * 0.7; const d = r * (0.12 + 0.95 * t ** 0.85) * (0.9 + roll() * 0.2); const k = r * (0.0028 + roll() ** 4 * 0.011); dots.setMatrixAt(i, m.makeScale(k, k, k).setPosition(Math.cos(a) * d, Math.sin(a) * d, r * 0.02)) }
  dots.renderOrder = 3
  g.add(dots)
}
/** Between everything: hardly a star, and one thin bridge. */
const NOWHERE: Air = { sky: ['#05041c', '#080727', '#0d0a36', '#150f48', '#20155a', '#2c1c68'], sun: '#fff0d8', way: [-0.4, 0.75, 0.7], power: 1.05, over: '#a8a4ff', under: '#4a3a90', much: 0.9, stars: 60, shade: 60 }

// ---------- 1. The post office ----------
const GOLD: Air = { sky: ['#1f7fc4', '#2f9ad6', '#58b8dc', '#98d6d4', '#ffe08a', '#ffb866'], sun: '#fff0c4', way: [-0.55, 0.7, 0.5], power: 1, over: '#fff4e0', under: '#b0a060', much: 0.8, shade: 70 }
const OFFICE = SHUT(['#7a4a3a', '#7a4a3a'])
/** Holes for the mail of giants, and for that of mice. */
function holes(scene: T.Object3D, x: number, y: number, w: number, h: number, seed: number) {
  const roll = dice(seed)
  const cells: [number, number, number, number][] = []
  const cut = (x: number, y: number, w: number, h: number, deep: number) => {
    const small = Math.max(w, h) < 1.6 || (deep > 2 && roll() < 0.16) || deep > 6
    if (small) { cells.push([x, y, w, h]); return }
    const k = 0.36 + roll() * 0.28
    if (w > h) { cut(x, y, w * k, h, deep + 1); cut(x + w * k, y, w * (1 - k), h, deep + 1) } else { cut(x, y, w, h * k, deep + 1); cut(x, y + h * k, w, h * (1 - k), deep + 1) }
  }
  cut(x, y, w, h, 0)
  build(scene, (m) => {
    m.box(x + w / 2, y, -0.8, w, h, 0.4, '#96543a', true)
    for (const [cx, cy, cw, ch] of cells) {
      m.box(cx + cw / 2, cy, 0, cw, 0.22, 1.7, WOOD, true).box(cx, cy, 0, 0.22, ch, 1.7, WOOD, true)
      const pick = roll()
      if (pick < 0.42) m.each(1 + Math.floor(roll() * 3), (i) => m.box(cx + cw * (0.34 + i * 0.14), cy + 0.2, 0.1 + i * 0.1, Math.max(0.12, cw * 0.09), ch * (0.5 + roll() * 0.25), 0.9, [CREAM, '#bfe0f0', '#ffd0c0'][i], true))
      else if (pick < 0.82) { const [pw, ph] = [cw * 0.55, ch * 0.42]; const c = ['#e0a050', '#4aa0a0', '#d86a5a', '#8a7ac8'][Math.floor(roll() * 4)]; m.box(cx + cw / 2 + 0.05, cy + 0.2, 0, pw, ph, 1.1, c, true).box(cx + cw / 2 + 0.05, cy + 0.2, 0.02, pw * 0.14, ph + 0.04, 1.14, CREAM, true) }
    }
    m.box(x + w / 2, y + h, 0, w + 0.6, 0.5, 2, DARKWOOD, true).box(x - 0.1, y, 0, 0.5, h, 2, DARKWOOD, true).box(x + w, y, 0, 0.5, h, 2, DARKWOOD, true)
  }, [0, 0, -7])
}
const counter = (scene: T.Object3D, x: number, w: number, z = 0, high = 6.2) => build(scene, (m) => { m.box(x, 0, z, w, high, 4.4, '#a85f3c', true).box(x, high, z, w + 1, 0.6, 5.4, '#d69a58', true); m.each(Math.floor(w / 4), (i) => m.box(x - w / 2 + 2.2 + i * 4, 0.9, z + 2.3, 3, high - 1.8, 0.2, '#c07a4a', true)) })
const boards = (scene: T.Object3D, a = '#d8a066', b = '#cc9258') => build(scene, (m) => m.each(30, (i) => m.box(-60 + i * 4, -0.4, 6, 3.94, 0.4, 44, i % 2 ? a : b, true)))
/** The office from outside, with its front to +z and three steps. */
const office = (scene: T.Object3D, at: V, turn = 0) => build(scene, (m) => {
  m.box(0, 0, -7, 26, 17, 14, '#ffdf9a', true).cut([[-15, 17], [15, 17], [9, 26], [-9, 26]], -7, 15.6, '#d8604a').box(0, 26, -7, 4, 6, 4, '#ffdf9a', true).cut([[-3, 32], [3, 32], [0, 36.5]], -7, 5, '#d8604a')
  m.box(0, 2.4, 0.15, 8.4, 11.6, 0.6, DARKWOOD, true).box(0, 2.4, 0.4, 6.8, 10.6, 0.4, '#4a2a2a', true)
  m.slab([[-3.4, 13, 0.6], [-3.4, 13, 0.8], [-6.6, 13, 5.8], [-6.6, 13, 5.6]], 10.4, '#3a7ab8')
  for (const x of [-8.6, 8.6]) m.box(x, 5, 0.1, 4.6, 6, 0.5, WHITE, true).box(x, 5.4, 0.25, 3.8, 5.2, 0.4, '#7ac4dc', true).box(x, 5.4, 0.4, 0.3, 5.2, 0.3, WHITE, true)
  m.box(0, 14.2, 0.4, 12, 2.6, 0.5, '#2f5f9a', true).word('POST', 0, 15.5, 0.75, 2.3, WHITE)
  m.each(3, (i) => m.box(0, 0, 1.4 + (2 - i) * 1.7, 13 + (2 - i) * 1.6, 0.8 * (i + 1), 1.8 + 0.02 * i, i % 2 ? '#d8d0c0' : '#e8e2d4', true)).box(0, 0, 0.6, 13, 2.4, 1.6, '#e8e2d4', true)
}, at, turn)
/** A map that is as long as the way. Along these spots, and what is left of the roll at its end. */
function unrolled(scene: T.Object3D, at: V, turn: number, way: V[], wide = 3.4, end = 1.1) {
  const g = new T.Group()
  g.position.set(...at)
  g.rotation.y = turn
  const line = new T.CatmullRomCurve3(way.map((p) => v(p)), false, 'catmullrom', 0.08)
  const n = 160
  const strip = (l: number, r: number, color: string, lift: number, skip = (_: number) => false) => { const all = Array.from({ length: n + 1 }, (_, i) => { const [p, t] = [line.getPoint(i / n), line.getTangent(i / n)]; const side = new T.Vector3(t.z, 0, -t.x).normalize(); if (side.lengthSq() < 0.5) side.set(1, 0, 0); const up = t.clone().cross(side).normalize(); if (up.y < 0) up.negate(); return [l, r].map((k) => p.clone().addScaledVector(side, k).addScaledVector(up, lift).toArray()) }); const o = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(all.slice(1).flatMap((b, i) => { if (skip(i)) return []; const a = all[i]; return [a[0], a[1], b[1], a[0], b[1], b[0]].flat() }), 3)), new T.MeshLambertMaterial({ color, side: T.DoubleSide })); o.geometry.computeVertexNormals(); o.castShadow = o.receiveShadow = true; g.add(o) }
  strip(-wide / 2, wide / 2, '#fff3d0', 0.04)
  strip(-wide / 2, -wide / 2 + 0.12, INK, 0.06); strip(wide / 2 - 0.12, wide / 2, INK, 0.06)
  strip(-0.1, 0.12, RED, 0.08, (i) => i % 5 > 2)
  const e = line.getPoint(1)
  build(g, (m) => {
    m.bar([e.x - wide / 2, e.y + end * 0.8, e.z], [e.x + wide / 2, e.y + end * 0.8, e.z], end * 1.7, '#fff3d0').bar([e.x - wide / 2 - 0.4, e.y + end * 0.8, e.z], [e.x + wide / 2 + 0.4, e.y + end * 0.8, e.z], 0.4, WOOD)
    for (let i = 2; i < 16; i++) { const p = line.getPoint(i / 17); m.orb(p.x + (i % 2 ? 0.95 : -1), p.y + 0.12, p.z, 0.28, ['#5a9a4a', '#3f7fe0', '#e8a83c'][i % 3], 0.5) }
  })
  scene.add(g)
  return g
}

// ---------- 3. The lamps ----------
const DUSKY: Air = { sky: ['#2c2470', '#432f8c', '#6a3f9c', '#a052a0', '#e0708e', '#ff9f74', '#ffcf7a'], sun: '#ffc0a0', way: [-0.45, 0.5, 0.7], power: 0.7, over: '#c4b4ff', under: '#6a4f8c', much: 0.76, stars: 60, shade: 60 }
const dusk = (scene: T.Object3D) => { sunny(scene, -84, 30, 26, '#ffe9a0', '#ffd890', 3); sky(scene, (_, __, cloud) => { cloud(70, 104, 1.3, '#e08ab0'); cloud(-30, 86, 0.9, '#f0a0a0'); cloud(130, 60, 0.8, '#ffc09a') }, -398); ridges(scene, 6, [['#a06ab0', 34, 9], ['#7f62b4', 24, 8]]) }
const TAMM: Dressed = ['#9a7ac8', '#3f64a8', '#2c4a80']
/** A lamp on its post. Its middle is 12.6 above the ground. */
export const post = (scene: T.Object3D, at: V, lit: boolean, k = 1) => { build(scene, (m) => { m.can(0, 0, 0, 0.85, 0.7, INK, 0.6, 10).can(0, 0.6, 0, 0.36, 10, INK, 0.3, 10).box(0, 10.6, 0, 2.6, 0.4, 2.6, INK, true).box(0, 14.2, 0, 2.9, 0.4, 2.9, INK, true).cut([[-1.45, 14.6], [1.45, 14.6], [0, 15.8]], 0, 2.6, INK); if (lit) m.shine(0, 11, 0, 2.1, 3.2, 2.1, '#ffe08a'); else m.box(0, 11, 0, 2.1, 3.2, 2.1, '#7a88a4', true); for (const x of [-1.15, 1.15]) for (const z of [-1.15, 1.15]) m.box(x, 11, z, 0.2, 3.2, 0.2, INK, true) }, at).scale.setScalar(k) }
const ladder = (m: Mark, [x, y, z]: V, high: number, lean: number, wide: number) => { for (const k of [-1, 1]) m.bar([x + k * wide * 0.5, y, z], [x + k * wide * 0.42, y + high, z - lean], 0.26, WOOD); const n = Math.floor(high / 1.05); m.each(n, (i) => { const t = (i + 0.7) / n; m.bar([x - wide * 0.48, y + high * t, z - lean * t], [x + wide * 0.48, y + high * t, z - lean * t], 0.2, WOOD) }) }
/** A can with a long spout, and its handle at +x. */
const oil = (scene: T.Object3D, at: V, k = 1) => build(scene, (m) => { m.can(0, 0, 0, 0.72, 1.5, '#d8a23a', 0.66, 20).can(0, 1.5, 0, 0.66, 0.5, '#e8b84a', 0.24, 20).can(0, 2, 0, 0.2, 0.26, '#a87a2a', 0.2, 12).bar([-0.5, 0.5, 0], [-1.5, 1.5, 0], 0.2, '#e8b84a').bar([-1.5, 1.5, 0], [-2.1, 1.7, 0], 0.15, '#e8b84a').bar([0.6, 1.4, 0], [1.05, 1.3, 0], 0.16, '#a87a2a').bar([1.05, 1.3, 0], [1.05, 0.4, 0], 0.16, '#a87a2a').bar([1.05, 0.4, 0], [0.7, 0.3, 0], 0.16, '#a87a2a') }, at) as T.Group & { scale: T.Vector3 } && (() => { const g = scene.children.at(-1)!; g.scale.setScalar(k); return g })()
/** Whoever sees to the lamps, from behind, on a ladder: a coat and a cap, and nobody has drawn more. left, right: his hands. */
function tamm(scene: T.Object3D, at: V, turn: number, { left, right, can = false }: { left: V; right: V; can?: boolean }) {
  const [skin, coat, dark] = TAMM
  const elbow = (k: number, h: V): V => [(k * 1.0 + h[0]) / 2 + k * 0.36, (4.0 + h[1]) / 2 - 0.35, h[2] * 0.4]
  const g = build(scene, (m) => {
    for (const k of [-1, 1]) m.bar([k * 0.42, 1.7, 0], [k * 0.45, 0.4 + (k > 0 ? 0.5 : 0), -0.1], 0.5, '#3a4668').orb(k * 0.45, 0.14 + (k > 0 ? 0.5 : 0), -0.3, 0.36, '#5a3a2c', 0.75, 1.5)
    m.can(0, 1.2, 0, 1.35, 1.6, coat, 1.02).can(0, 2.7, 0, 1.02, 1.5, coat, 1.06).orb(0, 4.15, 0, 1.1, coat, 0.55, 0.85).can(0, 4.35, 0, 0.66, 0.42, dark, 0.6).bar([0, 1.3, 1.32], [0, 4.2, 0.98], 0.1, dark).box(0, 2.5, 0.98, 1.5, 0.36, 0.2, dark, true)
    for (const [k, h] of [[-1, left], [1, right]] as const) { const e = elbow(k, h); m.orb(k * 0.95, 4.0, 0, 0.44, coat).bar([k * 0.95, 4.0, 0], e, 0.56, coat).orb(...e, 0.28, coat).bar(e, h, 0.44, coat) }
    m.orb(0, 5.2, 0.02, 0.76, skin, 1).orb(0, 5.1, 0.32, 0.64, '#4a2f28', 0.62).can(0, 5.42, 0, 0.86, 0.6, dark, 0.8, 18).box(0, 5.42, -0.95, 1.2, 0.12, 0.8, '#20365e', true)
    for (const k of [-1, 1]) m.orb(k * 0.76, 5.1, 0, 0.2, skin)
  }, at, turn)
  hand(g, { pose: 'open', at: left, to: [0.3, 0.7, -0.6], palm: [0.3, -0.4, -0.8], side: -1, from: elbow(-1, left), size: 0.66, colors: TAMM, bare: true })
  if (can) { grab(g, { pose: 'hold', on: [right[0], right[1] + 0.35, right[2] - 0.3], along: [0, 1, 0], palm: [-1, 0, 0.1], side: 1, from: elbow(1, right), size: 0.66, colors: TAMM, bare: true }); oil(g, [right[0] - 0.62, right[1] - 0.15, right[2] - 0.3], 0.6) }
  return g
}
/** One of those along the way, with light in all of its windows. */
const house = (scene: T.Object3D, at: V, turn: number, wall = '#7a70b8', roof = '#4a3f80') => build(scene, (m) => { m.box(0, 0, 0, 13, 7.5, 10, wall, true).cut([[-8, 7.5], [8, 7.5], [0, 14]], 0, 11.6, roof).box(3.6, 9.6, -2, 1.8, 5, 1.8, roof, true).box(-2.6, 0, 5.1, 3, 5.4, 0.4, '#3a2f5a', true); for (const x of [2.8]) m.box(x, 2.4, 5.1, 4, 3.6, 0.4, '#3a2f5a', true).shine(x, 2.8, 5.3, 3.3, 2.8, 0.3, '#ffe08a') }, at, turn)

// ---------- 4. Neighbors ----------
const MINT: Air = { sky: ['#1f9a9a', '#3ab8a8', '#6ad4b8', '#a4ecc8', '#d8f8d0'], sun: '#fff6d8', way: [-0.5, 0.75, 0.7], power: 0.95, over: '#fffaf4', under: '#a89a9a', much: 0.8, shade: 50 }
const SEA: Air = { sky: ['#0a4a90', '#0f62a8', '#1478bc', '#1f94c8', '#3ab4d0'], sun: '#d8fff8', way: [-0.3, 0.9, 0.5], power: 0.8, over: '#c8f4ff', under: '#3a8ab0', much: 0.86, shade: 40 }

/** The arms of somebody of the game's: whatever begins high up at the side and hangs down. */
export function armsOf(o: ReturnType<Folk['add']>) {
  const arms: { g: T.Object3D; k: number }[] = []
  o.root.updateMatrixWorld(true)
  const back = o.root.matrixWorld.clone().invert()
  const size = o.root.getWorldScale(new T.Vector3()).y
  o.root.traverse((g) => {
    if (g === o.root || g instanceof T.Mesh) return
    const at = new T.Vector3().setFromMatrixPosition(g.matrixWorld).applyMatrix4(back)
    if (Math.abs(at.x) < 0.2 * size * 1.0 || at.y < (o.high / size) * 0.36) return
    const b = new T.Box3().setFromObject(g).applyMatrix4(back)
    if (b.min.y > at.y - (o.high / size) * 0.12 || arms.some((a) => { let p: T.Object3D | null = g; while (p) { if (p === a.g) return true; p = p.parent } return false })) return
    arms.push({ g, k: Math.sign(at.x) })
  })
  return arms
}
/**
 * Lifts them. Put on again after they have moved. Always bent at the elbow: one straight arm in the air is a salute, and nobody out here gives one.
 * Both arms are a cheer, and one is a wave: out to the side, and the lower half straight up.
 */
export function cheer(o: ReturnType<Folk['add']>, sides: (1 | -1)[] = [1, -1], much = 2.5, bend = sides.length > 1 ? Math.min(1.2, 3 - (much - 0.35)) : 1.8) {
  const arms = armsOf(o).map(({ g, k }) => ({ g, k, fore: g.children.find((c) => !(c instanceof T.Mesh) && c.position.length() > 0.2) }))
  const upper = sides.length > 1 ? much - 0.35 : Math.min(much, 1.1)
  return () => { for (const { g, k, fore } of arms) if (sides.includes(k as 1 | -1)) { g.rotation.set(0, 0, k * (fore ? upper : upper + bend)); fore?.rotation.set(0, 0, k * bend) } }
}
// ---------- 5. Soup ----------
const INN: Air = { sky: ['#0c3a4a', '#124e5a', '#1c6a6a', '#349080', '#74c090', '#d0e08a', '#ffe08a'], sun: '#ffe0a8', way: [-0.4, 0.6, 0.7], power: 0.62, over: '#b8f0e0', under: '#4a6a5a', much: 0.78, shade: 60 }
const HALL: Air = { sky: ['#e88a52', '#e88a52'], sun: '#ffe8b8', way: [-0.35, 0.9, 0.8], power: 0.8, over: '#fff4e0', under: '#e0a080', much: 0.92, shade: 40 }
const TAMM_COOK: Dressed = ['#9a7ac8', '#ffffff', '#dfe6f4']
/** One house that was built by everybody who came by, each a piece in their own way. Every window is lit, and none is like the other. */
const inn = (scene: T.Object3D, at: V) => build(scene, (m) => {
  const L = '#ffe08a'
  m.box(0, 0, 0, 22, 9, 12, '#d8925a', true).box(0, 9, 0, 23, 0.7, 13, DARKWOOD, true)
  m.can(-14.6, 0, -1, 4.8, 17, '#c85a4a', 4.2, 20).can(-14.6, 17, -1, 5.8, 6.4, '#3a5a8a', 0.2, 20).box(14.6, 0, -1, 8, 14.6, 9, '#e8c070', true).cut([[9.8, 14.6], [19.4, 14.6], [14.6, 21]], -1, 10, '#8a4a7a')
  m.box(-4.4, 9.7, -1, 10, 7, 9, '#8fb8a0', true).cut([[-10.2, 16.7], [1.4, 16.7], [-1, 21], [-7.8, 21]], -1, 10, '#d8604a').orb(6, 9.4, -1, 4.6, '#b880c0', 1).box(-6.8, 20, -1, 1.8, 6, 1.8, '#a86a5a', true).box(8, 12, -3, 1.6, 7, 1.6, '#a86a5a', true)
  m.box(-1, 0, 6.05, 5, 7.6, 0.4, DARKWOOD, true).shine(-1, 0.2, 6.2, 4, 6.9, 0.3, '#ffeeb0')
  // round, tall, wide, slanted, very small, and one like a keyhole
  const round = (x: number, y: number, z: number, r: number, c = L, n = 24) => m.can(x, y, z, 0.01, 0.01, INK).cut(Array.from({ length: n }, (_, i): [number, number] => [x + Math.cos((i / n) * 6.2832 + 0.4) * r * 1.2, y + Math.sin((i / n) * 6.2832 + 0.4) * r * 1.2]), z, 0.2, INK).sheen(Array.from({ length: n }, (_, i): [number, number] => [x + Math.cos((i / n) * 6.2832 + 0.4) * r, y + Math.sin((i / n) * 6.2832 + 0.4) * r]), z + 0.14, c)
  round(-7.4, 5.4, 6.1, 1.7); round(6, 10.4, 3.7, 1.5, '#ffb86a'); round(-14.6, 12.6, 3.7, 1.3, '#ffd0e0', 6); round(-6.6, 13.4, 3.6, 1.6, '#fff0b0', 3); round(14.6, 17, 4.1, 1, '#a8f0e0')
  m.box(5, 3, 6.05, 4.4, 3, 0.3, INK, true).shine(5, 3.3, 6.15, 3.8, 2.4, 0.3, '#ffc25e').box(9.2, 5.6, 6.05, 0.9, 1, 0.3, INK, true).shine(9.2, 5.75, 6.15, 0.6, 0.7, 0.3, L)
  m.box(-14.6, 4, 3.6, 1.6, 5.4, 0.5, INK, true).shine(-14.6, 4.3, 3.8, 1.1, 4.8, 0.3, '#ffd98a').box(13, 8.6, 3.55, 2, 3.6, 0.3, INK, true).shine(13, 8.9, 3.65, 1.5, 3, 0.3, '#fff0b0').box(16.4, 3, 3.55, 2.6, 2.6, 0.3, INK, true).shine(16.4, 3.3, 3.65, 2.1, 2, 0.3, '#ffb86a').box(-1.6, 12, 3.55, 3, 1.8, 0.3, INK, true).shine(-1.6, 12.3, 3.65, 2.5, 1.2, 0.3, '#ffc25e')
  m.bar([2.8, 9, 6.4], [2.8, 9, 9.4], 0.24, INK).box(2.8, 5.8, 8.6, 0.3, 2.8, 2.8, WOOD, true).can(2.8, 6.6, 8.6, 0.1, 0.1, INK)
}, at)
/** The inside of it: beams, lamps, and a wall that something nobody reads hangs on. */
function hall(scene: T.Object3D, long = true) {
  boards(scene, '#d08a50', '#c47c46')
  build(scene, (m) => {
    if (long) { m.box(0, 0, -66, 60, 40, 1, '#f09a5a', true); for (const k of [-1, 1]) m.box(k * 26, 0, -20, 1, 40, 94, k < 0 ? '#f0a060' : '#e08a50', true); m.each(6, (i) => { const z = 6 - i * 13; m.box(0, 19.4, z, 52, 1.4, 1.4, DARKWOOD, true).box(-25.2, 0, z, 1, 20, 1.6, DARKWOOD, true).box(25.2, 0, z, 1, 20, 1.6, DARKWOOD, true) }) }
    else { m.box(0, 0, -14, 120, 40, 1, '#f0a060', true).box(0, 0, -13.4, 120, 3.4, 0.4, '#c8683e', true); m.each(7, (i) => m.box(-39 + i * 13, 0, -13.2, 1.3, 40, 0.8, DARKWOOD, true)); m.box(0, 15.6, -13.1, 120, 1.2, 1, DARKWOOD, true)
      for (const x of [-32.4, -6.6, 19.4]) m.box(x, 6.6, -13.3, 7, 6.6, 0.4, DARKWOOD, true).box(x, 7.1, -13.1, 6, 5.6, 0.3, '#2f8a80', true).box(x, 7.1, -12.9, 0.3, 5.6, 0.3, DARKWOOD, true) }
  })
}
/** A drum on it, and what one is wanted for. It hangs there, behind everybody's back. */
const poster = (scene: T.Object3D, at: V, turn: number, k = 1) => { const g = build(scene, (m) => { m.box(0, 0, 0, 5, 7, 0.12, '#f4e2b0', true).box(0, 0.25, 0.05, 4.5, 6.5, 0.08, '#e8cc88', true).can(0, 2.2, 0.5, 1.2, 1.3, RED, 1.2, 22).can(0, 2.1, 0.5, 1.28, 0.2, '#f2d060', 1.28, 22).can(0, 3.45, 0.5, 1.28, 0.2, '#f2d060', 1.28, 22).can(0, 3.6, 0.5, 1.14, 0.1, CREAM, 1.14, 22).bar([-1.3, 4.7, 1], [0.2, 3.8, 1.1], 0.14, WOOD).bar([1.3, 4.7, 1], [-0.2, 3.8, 1.1], 0.14, WOOD).word('THE MUSTER', 0, 5.9, 0.2, 1.0, INK).word('WANTS YOU', 0, 1.2, 0.2, 1.0, INK) }, at, turn); g.scale.setScalar(k); return g }
/** The table, from the left to the right: its middle, and how long it is. */
const bench = (scene: T.Object3D, x: number, z: number, long: number) => build(scene, (m) => { m.box(x, 2.9, z, long, 0.55, 4.6, '#d89a58', true); m.each(Math.floor(long / 9), (i) => m.box(x - long / 2 + 3 + i * 9, 0, z, 0.9, 2.9, 3, '#a8683a', true)); m.each(Math.floor(long / 4.2), (i) => { const a = x - long / 2 + 3 + i * 4.2; if (Math.abs(a - x) < 1.8) return; m.can(a, 3.45, z + 0.6 + (i % 3) * 0.3, 0.5, 0.6, ['#e8604a', '#4aa0c0', '#f0c04a'][i % 3], 0.85, 16).can(a, 4.0, z + 0.6 + (i % 3) * 0.3, 0.76, 0.06, '#f2a83c', 0.76, 16); if (i % 2) m.can(a + 1.9, 3.45, z - 0.6, 0.45, 1.3, '#b8c4cc', 0.5, 12); else m.orb(a + 2, 3.8, z + 0.2, 0.75, '#e0a860', 0.55, 0.7) }) })
/** All of them at the longest table there is, which goes away from us. */
function company(scene: T.Object3D, folk: Folk, tilt: number) {
  build(scene, (m) => { m.box(5, 2.9, -26, 6, 0.55, 66, '#d89a58', true); m.each(8, (i) => m.box(5, 0, 4 - i * 8.4, 4.4, 2.9, 0.9, '#a8683a', true)); m.each(30, (i) => { const [x, z] = [5 + (i % 2 ? 1.7 : -1.7), 5.4 - i * 2.05]; m.can(x, 3.45, z, 0.5, 0.6, ['#e8604a', '#4aa0c0', '#f0c04a'][i % 3], 0.85, 14).can(x, 4.0, z, 0.76, 0.06, '#f2a83c', 0.76, 14); if (i % 3 === 0) m.orb(5, 3.9, z - 1, 0.9, '#e0a860', 0.55, 0.7) })
    m.each(5, (i) => { const z = -2 - i * 12; m.bar([5, 19, z], [5, 14.6, z], 0.16, INK).can(5, 13.4, z, 1.5, 1.3, INK, 0.5, 14).glow(5, 13.1, z, 0.9, '#ffe9a0') })
    // stacks of books, and a bucket for whoever has to stay wet
    m.each(4, (i) => m.box(0.2 + (i % 2) * 0.16, i * 0.55, 1.2, 2.6, 0.52, 2.2, ['#4a7ac0', '#d8604a', '#5aa070', '#e8b84a'][i], true)) })
  poster(scene, [-25.2, 4.6, -22], Math.PI / 2, 1.9)
  const left = [['lizard', 5, 1.2, 0.72, 2.2], ['lug', 4, -3.6, 1, 0], ['wader', 9, -8.4, 1, 0], ['boulder', 5, -16, 0.95, -0.4], ['moth', 7, -24, 1, 0], ['jaw', 4, -29, 1.1, 0], ['grazer', 8, -35, 1.1, 0], ['elf', 6, -41, 1.1, 0], ['toad', 9, -47, 1.2, 0]] as const
  const right = [['toad', 4, 3.0, 1.15, 0], ['mono', 3, -2.4, 1, 0], ['chins', 3, -7, 1, 0], ['grazer', 5, -12, 1, 0], ['goblin', 8, -17, 1, 1], ['beetle', 4, -22, 1.1, 0], ['mantis', 6, -27, 1, 0], ['lopside', 5, -33, 1.1, 0], ['lobster', 5, -39, 1.1, 0], ['burrower', 12, -45, 1.1, 0]] as const
  for (const [all, x, turn] of [[left, 0.4, -Math.PI / 2 - 0.5], [right, 9.8, Math.PI / 2 + 0.55]] as const) for (const [k, seed, z, size, y] of all) { const o = folk.add(k, seed, [x, y + 0.5, z], turn, { size: size * 1.12, feel: 'curious' }); o.look(v([-9, 3, 9])); o.root.rotation.z = tilt }
}
export const big_bowl = (scene: T.Object3D, at: V, k = 1) => soft(scene, (c) => { c.add(loft([[0, 0.8, 0.8], [0.12, 0.82, 0.82], [0.2, 0.95, 0.95], [0.6, 1.4, 1.4], [1.15, 1.72, 1.72], [1.24, 1.72, 1.72], [1.2, 1.58, 1.58]], { soft: 2, sides: 34 }), paint('#e8604a')).add([new T.CylinderGeometry(1.58, 1.58, 0.05, 34).translate(0, 1.1, 0)], paint('#f7b23c')); for (const [x, z, col] of [[-0.6, 0.3, '#ff7a3a'], [0.5, 0.5, '#7ac04a'], [0.2, -0.6, '#ff7a3a'], [-0.3, -0.5, '#fff0b8'], [0.9, -0.2, '#fff0b8']] as const) c.add(ball(0.42, 0.18, 0.36, [x, 1.14, z], 12), paint(col)) }, at, k)
// ---------- 6. A cake ----------
const ROSE: Air = { sky: ['#5a90d8', '#84a8e4', '#b4b8ec', '#e8c0e4', '#ffd0d0', '#ffe8c4'], sun: '#fff0e0', way: [-0.5, 0.7, 0.6], power: 0.95, over: '#fff4ff', under: '#c890a0', much: 0.84, shade: 60 }
const rosy = (scene: T.Object3D, on: Land['on'], seed = 2) => {
  sky(scene, (_, __, cloud) => { cloud(-104, 122, 1.8, '#fff2f8'); cloud(96, 136, 1.4, '#fff2f8'); cloud(26, 88, 0.9, '#ffe4e8'); cloud(-40, 70, 0.7, '#ffe4e8') })
  ridges(scene, seed, [['#d8b0dc', 46, 14], ['#e4a4c4', 32, 10]])
  const roll = dice(seed)
  for (const [x, z, k] of [[-15, -14, 1.2], [13.5, -13, 1.25], [-5, -28, 1.5], [24, -26, 1.5], [-28, -30, 1.6], [6, -44, 1.8]] as const) { const at = on(x + roll() * 3, z); tree(scene, at, k, ['#ff9ac4', '#ffc0da'], '#7a4a5a') }
  // petals, in the air and on the ground
  build(scene, (m) => m.each(56, (i) => { const [x, z] = [(roll() - 0.5) * 60, 9 - roll() * 34]; const y = i % 3 ? on(x, z)[1] + 0.08 : 1 + roll() * 13; m.box(x, y, z, 0.5, 0.06, 0.4, ['#ffd0e4', '#ffb0cc', '#ffffff'][i % 3], true) }))
}
/** A small white box with a red bow, that he has never opened. */
const cake = (scene: T.Object3D, at: V, k = 1) => soft(scene, (c) => {
  c.add([new T.BoxGeometry(1.25, 0.78, 1.05).translate(0, 0.39, 0)], paint(WHITE)).add([new T.BoxGeometry(1.31, 0.14, 1.11).translate(0, 0.72, 0)], paint('#ece4f4'))
  for (const g of [new T.BoxGeometry(1.33, 0.81, 0.1), new T.BoxGeometry(0.1, 0.81, 1.13)]) c.add([g.translate(0, 0.4, 0)], paint(RED))
  for (const s of [-1, 1]) c.add(worm([[0, 0.8, 0], [s * 0.3, 1.06, 0], [s * 0.36, 0.86, 0.08], [0, 0.8, 0]], [0.055, 0.055], { sides: 7, steps: 12 }), paint(RED))
}, at, k)
/** He carries it as if it was asleep: with a hand on each side of it, and his fingers under it. */
const gent = (scene: T.Scene, at: V, turn: number, how: Parameters<typeof fairway>[3] = {}) => {
  const f = fairway(scene, at, turn, { wheel: null, left: [-0.78, 4.25, -1.45], right: [0.78, 4.25, -1.45], does: 'rest', to: [-0.12, 0, -1], palm: [-0.85, 0.5, 0], feel: 'happy', ...how })
  cake(f.root, [0, 4.1, -2.05])
  return f.root
}

// ---------- 7. Somebody else's suitcase ----------
const EMBER: Air = { sky: ['#2a1238', '#42183f', '#642244', '#8f3044', '#bf4a44', '#e07850', '#f0a468'], sun: '#ffb090', way: [-0.55, 0.5, 0.6], power: 0.75, over: '#ffc8c0', under: '#6a3a5a', much: 0.76, shade: 60 }
const ember = (scene: T.Object3D, x = -40) => { sky(scene, (disc) => { for (let i = 4; i > 0; i--) disc(x, 96, 46 + i * 13, '#ff6a4a', 0.12); disc(x, 96, 46, '#c8382e'); disc(x - 5, 101, 37, '#d84a38'); disc(x - 14, 110, 8, '#a82a28'); disc(x + 14, 86, 5, '#a82a28'); disc(x + 6, 116, 3.6, '#a82a28') }, -396); ridges(scene, 5, [['#6a2c50', 50, 18], ['#5a2a50', 32, 12]]) }
// what is carried stands on its own foot at y 0, with its front to +z
const wardrobe = (m: Mark) => { m.box(0, 0.3, 0, 4.6, 6.6, 2.6, '#c07a4a', true).box(0, 6.9, 0, 5.2, 0.5, 3, '#9a5a3a', true).box(0, 0, 0, 4.8, 0.4, 2.8, '#9a5a3a', true); for (const k of [-1, 1]) m.box(k * 1.1, 0.8, 1.32, 1.9, 5.6, 0.12, '#d89058', true).orb(k * 0.36, 3.4, 1.46, 0.16, '#f2c84a') ; m.box(2.32, 1.6, 0.6, 0.1, 2.2, 0.5, '#4a8ac0', true) }
const stove = (m: Mark) => { m.box(0, 0.5, 0, 3.6, 3, 2.6, '#4a4a62', true).box(0, 3.5, 0, 4, 0.3, 2.9, '#34344a', true).box(0, 1, 1.32, 2.2, 1.6, 0.14, '#34344a', true).box(0, 2.2, 1.45, 1.4, 0.16, 0.14, '#d8a23a', true).can(1, 3.8, -0.5, 0.5, 3.4, '#5a5a74', 0.5, 12).can(1, 7.2, -0.5, 0.7, 0.3, '#34344a', 0.7, 12).can(-0.7, 3.8, 0.3, 0.8, 0.9, RED, 0.8, 16).orb(-0.7, 4.8, 0.3, 0.2, INK); for (const x of [-1.5, 1.5]) for (const z of [-1, 1]) m.box(x, 0, z, 0.3, 0.5, 0.3, '#34344a', true) }
const tub = (m: Mark) => { m.box(0, 0.6, 0, 6.4, 2.2, 3, WHITE, true).box(0, 2.7, 0, 7, 0.36, 3.5, '#e4ecf4', true); for (const x of [-2.4, 2.4]) m.orb(x, 0.4, 0.9, 0.5, '#e0a93a', 0.8).orb(x, 0.4, -0.9, 0.5, '#e0a93a', 0.8); for (const [x, y, r] of [[-1.6, 3.2, 0.7], [1.2, 3.2, 0.8], [2.2, 3.1, 0.6], [-2.4, 3.1, 0.5], [0, 3.1, 0.5]] as const) m.orb(x, y, 0.9, r, '#eafcff') }
const bed = (m: Mark) => { m.box(0, 0.9, 0, 7.6, 0.6, 3.8, '#9a5a3a', true).box(0.2, 1.5, 0, 7.2, 0.8, 3.6, WHITE, true).box(1, 1.7, 0, 5.4, 0.8, 3.8, '#4aa0b8', true).box(-2.8, 2.2, 0, 1.4, 0.5, 2.6, '#fff4e0', true).box(-3.9, 0, 0, 0.4, 4, 4, '#9a5a3a', true).box(3.9, 0, 0, 0.4, 2.8, 4, '#9a5a3a', true); m.each(3, (i) => m.box(-0.6 + i * 1.6, 2.52, 0, 0.5, 0.04, 3.82, '#ffd23a', true)) }
const table = (m: Mark) => { m.box(0, 2.6, 0, 6, 0.4, 3.4, '#d89a58', true); for (const x of [-2.6, 2.6]) for (const z of [-1.4, 1.4]) m.box(x, 0, z, 0.4, 2.6, 0.4, '#a8683a', true); m.can(-1, 3, 0.4, 0.5, 0.5, '#4a8ac0', 0.36, 14).orb(-1, 4.1, 0.4, 0.8, '#5aa84a', 1.1).orb(-0.6, 4.7, 0.6, 0.3, '#ff7a9a') }
/** A chair: where its feet are, and half of how far they are apart. */
const chair = (m: Mark, y: number, w: number) => { for (const x of [-w, w]) for (const z of [-0.62, 0.8]) m.box(x, y - 0.75, z, 0.2, 3.1, 0.2, '#d8a050', true); m.box(0, y + 2.2, 0.1, w * 2 + 0.5, 0.26, 1.9, '#e8b45e', true); for (const x of [-w, w]) m.box(x, y + 2.4, 0.9, 0.2, 3, 0.2, '#d8a050', true); m.box(0, y + 4.6, 0.9, w * 2 + 0.3, 0.6, 0.24, '#e8b45e', true).box(0, y + 3.6, 0.9, w * 2 + 0.1, 0.34, 0.2, '#e8b45e', true) }
/** Asleep, and it means to stay so. Its front is at -z. */
const cat = (scene: T.Object3D, at: V, k = 1) => soft(scene, (c) => {
  const [grey, dark] = [paint('#5a5468'), paint('#3e3950')]
  c.add(ball(3.2, 1.9, 2.4, [0, 0.95, 0.1], 24), grey).add(ball(1.8, 1.5, 1.5, [-0.8, 1.5, -1.0], 20), grey).add(worm([[1.3, 0.6, 0.3], [2.2, 0.5, -0.6], [1.4, 0.4, -1.5], [0.4, 0.36, -1.7]], [0.3, 0.28, 0.2], { sides: 10, steps: 18 }), grey)
  for (const s of [-1, 1]) c.add(worm([[-0.8 + s * 0.5, 2.0, -0.95], [-0.8 + s * 0.68, 2.62, -1.0]], [0.3, 0.02], { sides: 8, steps: 4 }), grey).add(worm([[-0.8 + s * 0.52, 1.58, -1.7], [-0.8 + s * 0.34, 1.5, -1.78], [-0.8 + s * 0.16, 1.58, -1.78]], [0.045, 0.045], { sides: 6 }), PEN)
  c.add(ball(0.2, 0.14, 0.14, [-0.8, 1.36, -1.8], 8), paint('#ff9ab0'))
  for (const x of [0.1, 0.7, 1.2]) c.add(worm([[x, 1.86 - (x - 0.4) ** 2 * 0.4, -0.5], [x + 0.06, 1.94 - (x - 0.4) ** 2 * 0.4, 0.2], [x, 1.8 - (x - 0.4) ** 2 * 0.4, 0.8]], [0.08, 0.1, 0.04], { sides: 7 }), dark)
}, at, k)
/** Somebody who carries something on their head, or on their back, which are the same thing for some. */
function carried(scene: T.Object3D, folk: Folk, kind: string, seed: number, at: V, turn: number, size: number, what: (m: Mark) => void) {
  const o = folk.add(kind, seed, at, turn, { size, feel: 'happy', speed: 0 })
  const low = at[1] + o.high * (kind === 'mono' ? 0.86 : 0.93)
  // what has legs hangs down around whoever is under it
  const under = what === table ? 2.6 : what === bed ? 0.9 : what === tub ? 0.5 : 0
  build(scene, what, [at[0], low - under, at[2]], turn + Math.PI / 2 + 0.55 - 0.2)
  // the arms that they have hang down. These go up on both sides of the head, and the palms are flat under it
  const own = new T.Group()
  own.position.set(...at); own.rotation.y = turn; scene.add(own); own.updateMatrixWorld(true)
  const seen = new Set<number>()
  for (const { g, k } of armsOf(o).sort((a, b) => b.g.position.y - a.g.position.y)) {
    g.visible = false
    if (seen.has(k)) continue
    seen.add(k)
    const s = own.worldToLocal(g.getWorldPosition(new T.Vector3()))
    const [top, end] = ends(g)
    const wrist: V = [k * Math.max(Math.abs(s.x) + 0.35, 1.2) , low - at[1] - 0.2 * size, s.z - 0.35]
    const mid: V = [k * (Math.abs(wrist[0]) + 0.75 * size), Math.min(s.y, wrist[1]) - 0.1 + (Math.max(0, wrist[1] - s.y)) * 0.3, s.z - 0.1]
    soft(own, (c) => c.add(worm([s.toArray() as V, mid, wrist], [0.27 * size, 0.23 * size, 0.17 * size], { sides: 12, steps: 18 }), top))
    const hex = `#${end.getHexString()}`
    hand(own, { pose: 'flat', at: wrist, to: [k * 0.85, 0.12, -0.35], palm: [0, 1, 0], side: k as 1 | -1, from: mid, size: 0.62 * size, colors: [hex, hex, hex], bare: true })
  }
  folk.all.at(-1)!.o.root.add(own); own.position.set(0, 0, 0); own.rotation.y = 0; own.scale.setScalar(1 / o.root.scale.x)
  return o
}
/** What an arm is wearing at its shoulder, and the color at its other end. */
export function ends(g: T.Object3D): [T.Color, T.Color] {
  const all: [number, T.Color][] = []
  g.traverse((m) => { if (!(m instanceof T.Mesh)) return; const [p, c] = [m.geometry.getAttribute('position'), m.geometry.getAttribute('color')]; if (c) for (let i = 0; i < p.count; i += 3) all.push([p.getY(i), new T.Color(c.getX(i), c.getY(i), c.getZ(i))]) })
  all.sort((a, b) => b[0] - a[0])
  // the one that there is most of, in the upper half
  const many = new Map<string, number>()
  for (const [, c] of all.slice(0, Math.ceil(all.length * 0.55))) many.set(c.getHexString(), (many.get(c.getHexString()) ?? 0) + 1)
  const most = [...many].sort((a, b) => b[1] - a[1])[0]
  return [most ? new T.Color(`#${most[0]}`) : new T.Color(PINK), all.at(-Math.ceil(all.length * 0.12))?.[1] ?? new T.Color(PINK)]
}

// ---------- 8. The view ----------
/** Evening on Mars, in the days when people lived there and it had a sea. */
const MARS: Air = { sky: ['#2c1f4e', '#4a2c62', '#7c3f6e', '#b8586a', '#ec8462', '#ffb878'], sun: '#ffe2c0', way: [-0.6, 0.55, 0.55], power: 1.1, over: '#ffd0d8', under: '#7a3f52', much: 0.62, stars: 160, shade: 60 }
/** Red hills down to a sea, and the porch of an inn. */
function mars(scene: T.Scene, wide = false) {
  hills(scene, '#d9774a', (x, z) => 0.7 * Math.sin(x / 12) * Math.cos(z / 14) - 0.7 + (z < -8 ? 1.4 * Math.sin(x / 17 + 1) * Math.min(1, (-z - 8) / 20) : 0) - Math.max(0, -z - 40) * 0.16)
  const sea = new T.Mesh(new T.PlaneGeometry(1600, 330).rotateX(-Math.PI / 2).translate(0, -5.4, -235), lit('#4aa8a8')); scene.add(sea)
  build(scene, (m) => { for (const [x, z, r] of [[-15, -15, 1.6], [13, -12, 1.2], [23, -27, 2.2], [-28, -30, 2.6], [-9, 7, 0.9], [13, 6, 1.1]] as const) m.orb(x, -0.6, z, r, '#b4573a', 0.7).orb(x + r, -0.8, z + 0.4, r * 0.6, '#c2653f', 0.7) })
  build(scene, (m) => { m.box(0, -1, 0.4, wide ? 34 : 40, 1.1, 8, '#b87a4a', true); m.each(20, (i) => m.box(-19 + i * 2, 0.1, 0.4, 0.06, 0.02, 8, '#7a4a30', true)) })
}
/** Next door, as one sees it from Mars: a small blue star. */
export const next_door = (scene: T.Object3D, x: number, y: number, r = 3) => sky(scene, (disc) => { disc(x, y, r * 4.2, '#7ab8ff', 0.14); disc(x, y, r * 2.3, '#a8d4ff', 0.3); disc(x, y, r, '#eaf6ff') }, -404)
/** And as one sees it through the telescope on the porch: large, round, and framed in brass. */
function glass_view(scene: T.Scene, x: number, y: number, r: number) {
  sky(scene, (disc) => disc(x, y, r * 1.32, '#0e1240'), -410)
  earth(scene, x, y, r)
  build(scene, (m) => m.arch(x, y, -392, r * 1.24, r * 0.12, INK, 0, 1).arch(x, y, -388, r * 1.24, r * 0.075, '#e8b93f', 0, 1))
}
const scope = (scene: T.Scene, [x, y, z]: V, to: V) => build(scene, (m) => {
  const way = v(to).sub(v([x, y + 5.4, z])).normalize()
  const at = (d: number): V => [x + way.x * d, y + 5.4 + way.y * d, z + way.z * d]
  for (const [a, b] of [[-1.5, 1], [1.5, 1], [0, -1.6]]) m.bar([x, y + 5, z], [x + a, y, z + b], 0.3, '#8a5438')
  m.orb(x, y + 5.1, z, 0.55, INK).bar(at(-2.1), at(1.9), 1.1, '#c0332a').bar(at(1.7), at(3.9), 1.5, '#e8b93f').bar(at(-2.9), at(-2), 0.7, '#e8b93f')
})
/** Small, wet, and blue. Nobody there has a map of it yet. */
const earth = (scene: T.Object3D, x: number, y: number, r: number) => {
  sky(scene, (disc) => { disc(x, y, r * 1.22, '#4a90ff', 0.12); disc(x, y, r * 1.1, '#7ab8ff', 0.2); disc(x, y, r, '#2f7fe0'); disc(x - r * 0.05, y + r * 0.05, r * 0.93, '#3f97ee') }, -404)
  const cut = (points: [number, number][], color: string, z: number, much = 1) => { const c = new T.CatmullRomCurve3(points.map(([a, b]) => { const l = Math.hypot(a, b); const f = l > 0.985 ? 0.985 / l : 1; return v([a * f, b * f, 0]) }), true); const all = c.getPoints(140).map((p) => { const l = Math.hypot(p.x, p.y); const f = l > 0.99 ? 0.99 / l : 1; return new T.Vector2(p.x * f * r, p.y * f * r) }); const o = new T.Mesh(new T.ShapeGeometry(new T.Shape(all)), flat(color, much)); o.position.set(x, y, z); scene.add(o) }
  // two lands and an island, from above
  const LAND = '#6cc06a'
  cut([[-0.62, 0.62], [-0.3, 0.7], [-0.1, 0.52], [-0.24, 0.3], [-0.12, 0.12], [-0.3, -0.02], [-0.22, -0.3], [-0.42, -0.62], [-0.56, -0.4], [-0.5, -0.06], [-0.74, 0.16], [-0.8, 0.42]], LAND, -400)
  cut([[0.2, 0.74], [0.5, 0.78], [0.8, 0.5], [0.86, 0.2], [0.62, 0.12], [0.66, -0.18], [0.42, -0.36], [0.3, -0.08], [0.1, 0.06], [0.14, 0.36], [0.3, 0.44]], LAND, -400)
  cut([[0.52, -0.6], [0.74, -0.54], [0.66, -0.7]], LAND, -400); cut([[0.3, 0.6], [0.5, 0.62], [0.6, 0.44], [0.4, 0.4]], '#e8d08a', -399.6); cut([[-0.56, 0.5], [-0.36, 0.56], [-0.34, 0.42], [-0.6, 0.36]], '#4aa050', -399.6)
  cut([[-0.3, 0.98], [0, 0.99], [0.34, 0.96], [0.16, 0.86], [-0.14, 0.88]], '#f4fbff', -399.4); cut([[-0.36, -0.95], [0, -0.99], [0.4, -0.93], [0.1, -0.86], [-0.2, -0.88]], '#f4fbff', -399.4)
  for (const [a, b, w, h] of [[-0.05, 0.26, 0.5, 0.07], [0.2, 0.2, 0.3, 0.05], [-0.5, -0.18, 0.34, 0.06], [0.1, -0.52, 0.56, 0.08], [-0.16, -0.6, 0.3, 0.05], [0.56, 0.0, 0.3, 0.06], [-0.6, 0.72, 0.24, 0.05], [0.44, 0.88, 0.2, 0.04]] as const) cut([[a - w / 2, b], [a - w * 0.2, b + h], [a + w * 0.2, b + h * 0.6], [a + w / 2, b + h * 0.2], [a + w * 0.25, b - h * 0.7], [a - w * 0.25, b - h * 0.5]], '#ffffff', -399)
  // and the side of it where it is night
  const s = new T.Shape(); s.absarc(0, 0, r, -Math.PI * 0.62, Math.PI * 0.38, false); s.bezierCurveTo(r * 0.62, r * 0.42, r * 0.3, -r * 0.5, Math.cos(-Math.PI * 0.62) * r, Math.sin(-Math.PI * 0.62) * r)
  const o = new T.Mesh(new T.ShapeGeometry(s, 60), flat('#0a1440', 0.42)); o.position.set(x, y, -398); scene.add(o)
}
const settle_ = (m: Mark) => { m.box(0, 2.4, 0, 11, 0.5, 3, '#d89a5a', true).box(0, 4.7, 1.4, 11, 0.9, 0.4, '#d89a5a', true).box(0, 3.6, 1.4, 11, 0.6, 0.4, '#d89a5a', true); for (const x of [-5, 5]) m.box(x, 0, 0, 0.7, 2.4, 2.4, '#a8683a', true).box(x, 2.8, 1.4, 0.6, 2.9, 0.6, '#a8683a', true) }
/** The bench stands in front of an inn halfway, and next to it the bridge comes down. back: seen from behind it, with the inn at one's back. */
function stopover(scene: T.Scene, back = false) {
  if (back) { landing(scene, [-27, -0.9, -13], { to: [-150, 190, -300], wide: 3.2, swing: -12, steep: 0.36, side: 1 }); return }
  landing(scene, [21, -0.9, -19], { to: [120, 170, -300], wide: 3.2, swing: 10, steep: 0.36 })
  hostel(scene, [-13, -0.4, -23], 0.3, { k: 0.95, smokes: false })
}
/** Posy and somebody made of stone, side by side on the bench. */
function perch(scene: T.Scene, folk: Folk, me: Set['me'], { hold = false, back = false, near = false } = {}) {
  stopover(scene, back)
  const turn = back ? 0 : Math.PI
  build(scene, settle_, [0, 0, back ? 1 : -1.4], back ? 0 : Math.PI)
  const o = folk.add('boulder', 7, [3.0, back ? 0.6 : 0.6, back ? 0.8 : 0.4], turn + (back ? -0.12 : 0.42), { size: 0.72, kind: 'elder', feel: 'neutral', talk: near })
  o.look(back ? v([10, 40, -60]) : near ? v([-4, 4, 6]) : v([30, 26, 20]))
  const p = me([-2.6, 0, back ? 1 : -0.4], turn + (back ? 0.05 : 0.3), { sit: 2.9, bag: !back, box: back ? 'none' : hold ? 'none' : 'bag', left: [-0.72, 1.3, -1.5], right: [0.72, 1.3, -1.5], does: ['open', 'open'], to: [[0.6, 0.1, -0.8], [-0.6, 0.1, -0.8]], palm: [[0.35, 0.9, 0], [-0.35, 0.9, 0]], look: back ? [10, 30, -60] : near ? [30, 40, 24] : [4, 9, 8], feel: near ? 'smug' : 'curious' })
  big_bowl(p.root, [0, 1.42, -1.85], 0.44)
  parcel(scene, [-0.1, back ? 2.92 : 2.92, back ? 1 : -0.6], 1.1, 0.4)
}

// ---------- 9. Wrong turn ----------
const FIZZ: Air = { sky: ['#12a0b8', '#2ec0c8', '#6adcc8', '#b8f0b0', '#f8f08a', '#ffc86a'], sun: '#fff4d0', way: [-0.45, 0.75, 0.65], power: 0.95, over: '#fff8f0', under: '#b09ac0', much: 0.84, shade: 50 }
const fizz = (scene: T.Object3D, late = false) => { sky(scene, (disc, ring, cloud) => { disc(-66, 132, 20, late ? '#ffd8f0' : '#ff8ac0'); ring(-66, 132, 27, 6, late ? '#c0a0ff' : '#fff0a0', -0.4); if (!late) { cloud(60, 124, 1.4, WHITE); cloud(120, 92, 0.9, WHITE); cloud(-10, 100, 0.7, WHITE) } else { const roll = dice(3); for (let i = 0; i < 26; i++) disc(-150 + roll() * 300, 100 + roll() * 90, 0.6 + roll(), WHITE) } }); ridges(scene, 7, [[late ? '#6a4ab0' : '#5ac8b0', 58, 22], [late ? '#5a3f9c' : '#8a6ad8', 40, 16]]) }
/** A hill up which the path goes, to the right. */
function slope(scene: T.Object3D, much: number) { const high = (x: number, z: number) => much * x * 0.62 + 0.9 * Math.sin(x / 9) + Math.sin(z / 12) * 0.5 + (z < -14 ? (z + 14) * 0.34 : 0); hills(scene, '#7a58c8', high, [[-60, 2], [-20, 1.4], [0, 0.4], [20, 0], [60, -4]], GRAVEL, 2); return (x: number, z: number, h = 0): V => [x, high(x, z) + h, z] }
/** The map, with its back to whoever looks. Its name stands on its head. */
const chart = (scene: T.Object3D, at: V, lean = 0) => { const g = new T.Group(); g.position.set(...at); g.rotation.set(lean, 0, 0); scene.add(g); build(g, (m) => { for (const [x, d] of [[-0.86, 0.1], [-0.29, -0.08], [0.29, 0.08], [0.86, -0.1]] as const) m.slab([[x - 0.29, 1.5, -d], [x + 0.29, 1.5, d], [x + 0.29, 0, d], [x - 0.29, 0, -d]], 0.05, '#fff3d0') }); const w = build(g, (m) => m.word('MAP', 0, 0, 0, 0.8, RED)); w.position.set(0, 0.75, -0.2); w.rotation.set(0, Math.PI, Math.PI); return g }
/** One of those who are drums, with everything that goes with it. */
function drum(scene: T.Object3D, at: V, turn: number, k: number, skin: string, band: string, i: number) {
  const g = new T.Group(); g.position.set(...at); g.rotation.y = turn; g.scale.setScalar(k); scene.add(g)
  const up = i % 2 ? 1 : -1
  soft(g, (c) => {
    c.add([new T.CylinderGeometry(1.5, 1.5, 2.8, 34).translate(0, 3.0, 0)], paint(skin))
    for (const y of [1.65, 4.35]) c.add([new T.CylinderGeometry(1.62, 1.62, 0.36, 34).translate(0, y, 0)], paint(band))
    c.add([new T.CylinderGeometry(1.46, 1.46, 0.1, 34).translate(0, 4.56, 0)], paint(CREAM))
    for (let j = 0; j < 12; j++) { const a = (j / 12) * 6.2832; const b = a + (j % 2 ? 0.52 : -0.52) * 0.5; if (Math.cos(a) > 0.2) continue; c.add(worm([[Math.sin(a) * 1.55, 1.85, Math.cos(a) * 1.55], [Math.sin(b) * 1.55, 4.15, Math.cos(b) * 1.55]], [0.05, 0.05], { sides: 6, steps: 2 }), paint(band)) }
    for (const s of [-1, 1]) {
      c.add(ball(0.72, 0.86, 0.4, [s * 0.52, 3.45, -1.4], 18), paint(WHITE)).add(ball(0.3, 0.4, 0.2, [s * 0.46, 3.45, -1.58], 12), PEN)
      c.add(worm([[s * 0.6, 1.5, 0], [s * 0.66, 0.9, 0.05], [s * 0.66, 0.3, 0]], [0.22, 0.2, 0.18], { sides: 10 }), paint(band)).add(worm([[s * 0.66, 0.2, 0.2], [s * 0.7, 0.22, -0.5]], [0.26, 0.3], { sides: 10, steps: 4 }), PEN)
      const h: V = [s * 2.1, s === up ? 5.3 : 4.0, -0.5]
      c.add(worm([[s * 1.4, 3.3, 0], [s * 2.2, 3.2, -0.1], h], [0.2, 0.18, 0.16], { sides: 10 }), paint(band)).add(ball(0.52, 0.52, 0.52, h, 14), paint(band)).add(worm([[h[0] + s * 0.24, h[1] + 0.1, h[2]], [h[0] - s * 1.0, h[1] + (s === up ? 0.9 : 0.62), h[2] + 0.1]], [0.09, 0.08], { sides: 8, steps: 3 }), paint(WOOD)).add(ball(0.34, 0.34, 0.34, [h[0] - s * 1.0, h[1] + (s === up ? 0.9 : 0.62), h[2] + 0.1], 12), paint(WOOD))
    }
    c.add(worm([[-0.55, 2.62, -1.46], [0, 2.3, -1.56], [0.55, 2.62, -1.46]], [0.13, 0.17, 0.13], { sides: 10 }), PEN).add(worm([[-0.4, 2.62, -1.56], [0, 2.44, -1.66], [0.4, 2.62, -1.56]], [0.07, 0.09, 0.07], { sides: 8 }), paint('#ff8a9a'))
  })
  g.traverse((o) => { o.castShadow = true })
  return g
}
const washroom = (scene: T.Object3D) => build(scene, (m) => { m.box(0, -0.4, 6, 90, 0.4, 44, '#7ad0e0', true); m.each(20, (i) => m.box(-38 + i * 4, 0, 6, 0.08, 0.02, 44, '#4aa8c0', true)); m.each(9, (i) => m.box(0, 0, -10 + i * 4, 90, 0.02, 0.08, '#4aa8c0', true)); m.box(0, 0, -9, 90, 40, 1, '#ffe48a', true).box(0, 0, -8.5, 90, 9, 0.4, '#5ac8c0', true).box(0, 9, -8.3, 90, 0.5, 0.8, WHITE, true); m.each(22, (i) => m.box(-42 + i * 4, 0, -8.28, 0.08, 9, 0.02, '#3aa8a0', true)); m.each(3, (i) => m.box(0, 2.6 + i * 2.6, -8.28, 90, 0.08, 0.02, '#3aa8a0', true)); m.box(-1, 11.4, -8.4, 7, 7.4, 0.3, '#8a4ae0', true).box(-1, 12, -8.2, 6, 6.2, 0.2, '#ff9ad0', true).orb(-1, 14, -8.1, 1.5, '#7ae0a0', 1.1, 0.1).orb(-1.4, 14.5, -7.95, 0.3, INK).orb(-0.5, 14.5, -7.95, 0.3, INK) })
const basin = (scene: T.Object3D, x: number) => soft(scene, (c) => { c.add(loft([[0.7, 3.4, 1.5], [1.0, 5.0, 2.3], [2.4, 6.4, 3.0], [4.2, 6.9, 3.3], [4.7, 7.2, 3.6], [4.8, 7.0, 3.4]], { soft: 2.6, sides: 44 }), paint(WHITE)); for (const [a, b] of [[-3.6, 1.6], [3.6, 1.6], [-3.6, -1.6], [3.6, -1.6]]) c.add(ball(1.3, 1.5, 1.3, [a, 0.6, b], 14), paint('#e8b03a')); c.add(worm([[6.4, 4.6, -1.6], [6.6, 7.4, -1.6], [5.6, 8, -1.6], [5.2, 7.2, -1.6]], [0.24, 0.24], { sides: 12, steps: 20 }), paint('#e8b03a')) }, [x, 0, 0])
const lather = (scene: T.Object3D, x = 0) => { const roll = dice(12); puff(scene, [x, 0, 0], Array.from({ length: 34 }, (_, i): [number, number, number, number, string] => [-6 + (i % 17) * 0.75, 4.7 + roll() * 0.6, i < 17 ? 1.6 + roll() * 0.8 : -1.2 - roll(), 0.6 + roll() * 0.55, i % 4 ? '#f4fcff' : '#d4eefa'])); for (const [a, y, r] of [[-5.4, 8.6, 0.4], [-1, 10.4, 0.6], [0.6, 9.2, 0.34], [5, 11, 0.5], [6.4, 9.6, 0.3]] as const) { const o = new T.Mesh(new T.CircleGeometry(r, 26), flat('#ffffff', 0.55)); o.position.set(x + a, y, 2.6); scene.add(o) } }
/** Around somebody who is as round as that, and only just. neck: over the shoulders instead. */
const towel = (scene: T.Object3D, neck = false) => soft(scene, (c) => {
  if (neck) { c.add(worm([[-0.62, 1.1, -1.1], [-0.98, 1.9, -0.6], [-0.9, 2.1, 0.3], [0.9, 2.1, 0.3], [0.98, 1.9, -0.6], [0.62, 1.1, -1.1]], [0.24, 0.24], { sides: 12, steps: 34, flat: 0.5 }), paint(WHITE)); return }
  c.add(loft([[0.72, 0.98, 0.9], [0.8, 1.1, 1.02], [1.1, 1.2, 1.1], [1.42, 1.22, 1.13], [1.5, 1.16, 1.08]], { soft: 2.2, sides: 40 }), paint(WHITE))
  c.add(loft([[0.92, 1.17, 1.08], [1.06, 1.215, 1.12]], { soft: 2.2, sides: 40 }), paint('#ff7ab0'))
  c.add(worm([[0.7, 1.46, -1.0], [0.9, 1.3, -1.12], [0.94, 0.9, -1.0]], [0.2, 0.22, 0.12], { sides: 10 }), paint('#eef4ff'))
})

// ---------- 10. Rain ----------
const WET: Air = { sky: ['#1f5a6a', '#2a6e7a', '#3a8488', '#559c98', '#7ab8a8', '#a8d4b8'], sun: '#e4fff4', way: [-0.35, 0.85, 0.55], power: 0.62, over: '#d0f4ee', under: '#5a7a78', much: 0.86, shade: 50 }
const CLEAR: Air = { sky: ['#2a8ad8', '#4aa8e4', '#7cc8ec', '#b4e4ec', '#ecf8d8', '#ffeca8'], sun: '#fff4d4', way: [-0.5, 0.65, 0.65], power: 1, over: '#f0fff8', under: '#88a878', much: 0.82, shade: 50 }
const wet = (scene: T.Scene, seed: number, pours = true) => {
  const { on } = land(scene, pours ? '#3f9a78' : '#6ac86a', { k: 2.6 })
  ridges(scene, 11, [[pours ? '#3f8088' : '#8ad0b8', 44, 14], [pours ? '#3a7a78' : '#6ac09a', 30, 9]])
  for (const [x, z, r] of [[-9.6, 2.6, 1.5], [9.8, 1.4, 1.8], [3.4, 7.4, 1.3], [-15, -4, 1.6]] as const) puddles_(scene, on(x, z, 0.5), r, pours ? '#8cc8cc' : '#6ac0f0')
  if (pours) { rain(scene, seed, { many: 240, wide: 56, from: 3.6, to: 12, color: '#d8f8f0' }); rain(scene, seed + 9, { many: 240, wide: 70, from: -26, to: -7, color: '#a8dcd4' }) } else sky(scene, (_, __, cloud) => { cloud(-120, 116, 1.6, WHITE); cloud(130, 124, 1.2, WHITE) })
  return on
}
const puddles_ = (scene: T.Object3D, at: V, r: number, color: string) => { const o = new T.Mesh(new T.CircleGeometry(r, 36).rotateX(-Math.PI / 2).scale(1.8, 1, 0.8), flat(color)); o.position.set(...at); scene.add(o) }
/** As large as a roof, on a stalk as thick as a tree. bounce: how much its edges have come up. */
const leaf = (scene: T.Object3D, at: V, bounce = 0) => {
  const g = new T.BufferGeometry(); const n = 40; const pos: number[] = []
  const p = (u: number, w: number): V => { const x = -11.5 + u * 23; const half = 6.2 * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.62; const z = (w - 0.5) * 2 * half; return [x, 11.2 + 2.0 * Math.cos((u - 0.42) * 2.9) - (Math.abs(w - 0.5) * 2) ** 2 * (1.7 - bounce) + bounce * Math.sin(u * 9) * 0.6 + Math.abs(Math.sin(u * 28)) * 0.12, z] }
  for (let i = 0; i < n; i++) for (let j = 0; j < 12; j++) { const [a, b, c, d] = [p(i / n, j / 12), p((i + 1) / n, j / 12), p((i + 1) / n, (j + 1) / 12), p(i / n, (j + 1) / 12)]; pos.push(...a, ...d, ...b, ...d, ...c, ...b) }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals()
  const o = new T.Mesh(g, new T.MeshLambertMaterial({ color: '#7ad05a', side: T.DoubleSide })); o.castShadow = true; o.position.set(...at); scene.add(o)
  soft(scene, (c) => { c.add(worm([[6.4, -0.6, -3], [6.8, 5, -3.2], [4.6, 10, -2], [0, 12.4, 0]], [0.7, 0.55, 0.4], { sides: 14, steps: 30 }), paint('#4f9a44')); c.add(worm(Array.from({ length: 13 }, (_, i): Corner => { const q = p(0.04 + (i / 12) * 0.92, 0.5); return [q[0], q[1] - 0.12, q[2]] }), [0.12, 0.3, 0.12], { sides: 8, steps: 30 }), paint('#4f9a44')); for (let i = 2; i < 10; i++) for (const s of [0.08, 0.92]) c.add(worm([0, 0.5, 1].map((t): Corner => { const q = p(i / 11 + t * 0.07, 0.5 + (s - 0.5) * t); return [q[0], q[1] - 0.06, q[2]] }), [0.1, 0.04], { sides: 6, steps: 8 }), paint('#4f9a44')) }, at)
}
type Friend = readonly [kind: string, seed: number, x: number, z: number, size: number]
/** Eleven of them. */
const FRIENDS: Friend[] = [['toad', 4, 0.6, 0.6, 0.8], ['mono', 3, 3.6, 0, 0.72], ['goblin', 8, 6.0, 1.4, 0.8], ['grazer', 5, 8.6, -0.8, 0.66], ['lobster', 5, -6.6, -0.2, 0.75], ['lug', 4, -1.4, -2.2, 0.8], ['moth', 7, 2.0, -2.8, 0.85], ['lizard', 5, -9.2, 0.8, 0.8], ['wader', 9, 6.2, -2.6, 0.85], ['burrower', 12, 10.6, 1.4, 0.85], ['chins', 3, -4.8, -2.8, 0.85]]
const sitters = (folk: Folk, on: Land['on'], who: Friend[], feel: Feeling, talk = false) => who.map(([k, seed, x, z, size]) => { const o = folk.add(k, seed, on(x, z), Math.PI + (x > 0 ? 0.22 : -0.22), { size, feel, talk }); return o })
/** Posy under the leaf without a cap. That is on the box. */
const damp = (me: Set['me'], on: Land['on'], x: number, feel: Feeling, look: V = [6, 6, 14], up = false) => {
  const p = me(on(x, 2.4), Math.PI + 0.25, { sit: 0.75, cap: false, bag: false, box: 'none', feel, look, left: up ? [-1.5, 3, -0.5] : [-0.8, 0.95, -1.35], right: up ? [1.5, 3, -0.5] : [0.8, 0.95, -1.35], does: up ? ['open', 'open'] : ['rest', 'rest'], palm: up ? [[0, 0, -1], [0, 0, -1]] : undefined })
  const g = new T.Group(); g.position.set(-2.5, 0, 0.1); p.root.add(g)
  parcel(g, [0, 0, 0], 1.5, 0.3)
  capped(g, [0, 0.98, 0.1], 0.34)
  return p
}
/** Five notes. Whoever goes on humming them gets somewhere, a very long time from now. */
const tune = (scene: T.Object3D, at: V, k = 1) => [[0, 0], [1.6, 0.9], [3.1, 0.3], [4.8, 1.7], [6.6, 1.1]].forEach(([x, y], i) => { const g = new T.Group(); g.position.set(at[0] + x * k, at[1] + y * k, at[2]); g.scale.setScalar(k); g.rotation.z = (i % 2 ? -1 : 1) * 0.08; for (const [z, grow, c] of [[0, 0.09, INK], [0.03, 0, '#fff6dc']] as const) { const head = new T.Mesh(new T.CircleGeometry(1, 28).scale(0.46 + grow, 0.34 + grow, 1).rotateZ(0.35), flat(c)); const stem = new T.Mesh(new T.PlaneGeometry(0.15 + grow * 2, 1.7 + grow * 2).translate(0.38, 0.85, 0), flat(c)); const all: T.Mesh[] = [head, stem]; if (i % 2) all.push(new T.Mesh(new T.ShapeGeometry(new T.Shape([[0.32 - grow, 1.74 + grow], [1.05 + grow, 1.1 + grow], [1.0 + grow, 0.72 - grow], [0.32 - grow, 1.28 - grow]].map(([a, b]) => new T.Vector2(a, b)))), flat(c))); for (const o of all) { o.position.z = z; g.add(o) } } scene.add(g) })
const bow = (scene: T.Object3D, x = 20) => { ['#e8503f', '#ff9a3a', '#ffe04a', '#5ac85a', '#3a8ae0', '#8a5ad0'].forEach((c, i) => { const o = new T.Mesh(new T.RingGeometry(150 - (i + 1) * 7, 150 - i * 7, 90, 1, 0, Math.PI), flat(c, 0.85)); o.position.set(x, 10, -399 + i * 0.3); scene.add(o) }) }

// ---------- 12. Somebody's in ----------
const HERS_: Dressed = ['#9a7ac8', '#4f9a86', '#7fc0ac']
const LAMPLIGHT: Air = { sky: ['#ffd9a0', '#ffd9a0'], sun: '#ffc890', way: [-0.55, 0.85, 0.75], power: 0.6, over: '#ffe4c0', under: '#a07a88', much: 0.74, shade: 22 }
const prices = (scene: T.Object3D, at: V) => build(scene, (m) => { m.box(0, 0, 0, 4, 5, 0.3, WOOD, true).box(0, 0.3, 0.12, 3.4, 4.4, 0.2, '#38464c', true); for (const [t, y] of [['EGGS 3', 4.1], ['FLOUR 5', 2.9], ['SOAP 2', 1.7]] as const) m.word(t, 0, y, 0.26, 0.9, '#f6f6f0', { hand: true }) }, at)
const bowlful = (m: Mark, x: number, y: number, z: number) => m.can(x, y, z, 0.8, 0.9, '#e8f0f4', 1.4, 22).orb(x, y + 0.9, z, 1.2, '#fffaf0', 0.4)
/** Blue glass, as large as an egg, and it glows. Nobody knows what for. */
/** The other half of what glass() in quick.ts draws, with the same straight edge where it broke. at: the foot of that edge. */
const other = (scene: T.Object3D, at: V, k = 1) => { const g = build(scene, (m) => m.cut([[0, 0], [1.5, 0], [1.86, 0.72], [1.3, 1.44], [0.62, 1.88], [0.14, 1.5]], 0, 0.9, '#3f97ff').cut([[0.18, 0.3], [0.52, 0.42], [0.62, 1.42], [0.3, 1.36]], 0.47, 0.04, '#d6f0ff').cut([[0.84, 0.24], [1.36, 0.22], [1.6, 0.7], [1.12, 1.3], [0.8, 1.2]], 0.47, 0.04, '#8fd0ff'), at); g.scale.setScalar(k); return g }
/** Both halves, next to each other. at: the middle between them. */
/** Her clock, a little in front of the one in the kitchen: every push backward is one stroke, five to a bundle, and they stand in a row. */
const counted = (scene: T.Object3D, clock = 0.5) => { const r = 1.56; face(scene, [-1.6, 9.2, -7.58], r, clock, false); build(scene, (m) => m.each(2, (i) => { const x = -2.05 + i * 0.72; m.each(4, (j) => m.bar([x + j * 0.11, 8.22, -7.32], [x + j * 0.11, 8.52, -7.32], 0.045, '#a8743f')).bar([x - 0.08, 8.27, -7.3], [x + 0.41, 8.47, -7.3], 0.045, '#a8743f') })) }
const halves = (scene: T.Object3D, [x, y, z]: V, k: number, gap: number) => [glass(scene, [x - gap / 2 - 0.86 * k, y, z], k), other(scene, [x + gap / 2, y, z], k)]
/** A blanket over somebody's back, nearly as round as they are. Their front is at -z. */
const cover = (scene: T.Object3D) => { const col: [number[], number[]] = [[], []]; const p = (i: number, j: number): V => { const a = Math.PI * (-0.3 + (i / 24) * 1.5); const t = j / 12; const y = 0.62 + t * 1.72; const w = Math.sqrt(Math.max(0, 1 - ((y - 1.85) / 1.5) ** 2)) * 1.27 + (1 - t) ** 3 * 0.35 + 0.05 * Math.sin(i * 1.9) * (1 - t); return [Math.cos(a) * w, y, Math.sin(a) * w * 0.93] }; for (let i = 0; i < 24; i++) for (let j = 0; j < 12; j++) { const [a, b, c, d] = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]; col[Math.floor(i / 3) % 2].push(...a, ...d, ...b, ...d, ...c, ...b) } col.forEach((all, i) => { const q = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(all, 3)); q.computeVertexNormals(); const o = new T.Mesh(q, new T.MeshLambertMaterial({ color: ['#4f9a86', '#ffe0a8'][i], side: T.DoubleSide })); o.castShadow = true; scene.add(o) }) }

const fair = (scene: T.Object3D) => { sunny(scene, -110, 118, 20, '#fff8dc', '#fffbe8', 4); sky(scene, (_, __, cloud) => { cloud(-30, 104, 1.1, WHITE); cloud(84, 116, 1.5, WHITE); cloud(180, 88, 1, WHITE); cloud(-190, 84, 1.2, WHITE); cloud(24, 78, 0.6, WHITE) }) }

export const HELLO: Record<string, Panel> = {
  // 1. The first day
  'hello-1a': pic([1500, 1200], 0.4, OFFICE, ({ scene, folk, me }) => {
    boards(scene)
    build(scene, (m) => m.box(0, 0, -8.6, 120, 60, 1, '#c87a50', true))
    holes(scene, -24, 1, 48, 27, 11)
    counter(scene, -5, 24)
    folk.add('toad', 4, [-6, 3.2, -3.4], Math.PI + 0.2, { size: 2.9, feel: 'neutral', kind: 'elder' }).look(v([7, 3, 5]))
    me([9.4, 0, 3.4], Math.PI / 2 + 0.65, { box: 'none', left: [-1.35, 1.2, -0.7], right: [1.35, 1.2, -0.7], look: [-6, 14, -2] })
    build(scene, (m) => { m.bar([13, 0, -4], [15.6, 25, -5.4], 0.5, DARKWOOD).bar([16.6, 0, -4], [18.2, 25, -5.4], 0.5, DARKWOOD); m.each(13, (i) => m.bar([13.2 + i * 0.2, 1.6 + i * 1.85, -4.1 - i * 0.1], [16.7 + i * 0.13, 1.6 + i * 1.85, -4.1 - i * 0.1], 0.34, WOOD)) })
    parcel(scene, [3.4, 6.8, 1.2], 1.2, 0.4)
    return lens(41, [1.4, 9, 31], [0.4, 9.6, -4])
  }),
  'hello-1b': pic([1300, 800], 0.32, OFFICE, ({ scene, me, also }) => {
    boards(scene)
    build(scene, (m) => { m.box(0, 0, 26, 160, 60, 1, '#d8905c', true).box(-15, 0, 25, 9, 17, 0.6, DARKWOOD, true).shine(-15, 0.4, 24.6, 7.4, 16, 0.4, '#ffeeb8').box(12, 10, 25.2, 9, 9, 0.6, DARKWOOD, true).shine(12, 10.6, 24.8, 7.8, 7.8, 0.4, '#bfe8ee') })
    build(scene, (m) => { m.box(0, 0, 0, 80, 6.4, 6, '#a85f3c', true).box(0, 6.4, 0, 82, 0.6, 8, '#d69a58', true); m.each(6, (i) => m.box(0, 7.0, -3.4 + i * 1.4, 82, 0.02, 0.06, '#b87a40', true)) })
    parcel(scene, [0, 7.02, 0.2], 1, 2.9)
    // who stands behind it can only just look over it, and holds on to the edge
    const p = me([0.3, 5.12, 5.9], 0.12, { box: 'none', bag: false, feel: 'surprised', left: [-1.5, 2.05, -1.95], right: [1.5, 2.05, -1.95], does: ['rest', 'rest'], to: [[0, -0.12, -1], [0, -0.12, -1]], palm: [[0, -1, 0], [0, -1, 0]] })
    p.alien.look(v([0, 7.2, 0.2]))
    for (const k of [-1, 1] as const) also(hand(scene, { pose: 'open', at: [k * 6.6, 7.75, -1.9], to: [-k * 0.66, -0.02, 0.8], palm: [0, -1, 0], side: k, from: [k * 13, 9.4, -8.5], size: 2.7, colors: ['#86a892', '#fff6e0', '#f0dcae'] }))
    return lens(32, [-1.0, 13.6, -12.4], [0, 7.5, 1.8])
  }),
  'hello-1c': pic([900, 1100], 0.22, { ...OFFICE, sky: ['#ffc94a', '#ffd766'] }, ({ me }) => {
    me([0, 0, 0], Math.PI - 0.12, { box: [0, 0.98, -1.78], right: [0.72, 0.78, -1.3], left: [-0.72, 0.78, -1.3], does: ['open', 'open'], to: [[0.75, 0.08, -0.65], [-0.75, 0.08, -0.65]], palm: [[0.1, 1, 0.1], [-0.1, 1, 0.1]], look: [0, 3.0, 12] })
    return lens(27, [0, 2.6, 11], [0, 2.05, 0])
  }),
  'hello-1d': pic([1300, 1000], 0.4, GOLD, ({ scene, me }) => {
    const { on } = land(scene, '#9cc04a', { k: 2 })
    office(scene, on(-6, -8, 0), 0.24)
    unrolled(scene, on(-6, -8, 0), 0.24, [[0, 2.46, -4], [0, 2.46, 1.5], [0, 2.3, 2.3], [0, 1.66, 2.5], [0, 1.6, 3.8], [0, 0.86, 4.2], [0, 0.8, 5.5], [0.1, 0.1, 6.0], [0.6, 0.2, 8], [1.8, 0.25, 10.5], [4.4, 0.25, 13]])
    me(on(8.6, 1.4), Math.PI / 2 + 0.35, { side: -1, feel: 'surprised', right: [1.5, 2.7, -0.6], left: [-1.5, 2.4, -0.6], does: ['open', 'open'], look: [0, 0, 3] })
    return lens(40, [5, 7.6, 25], [0.4, 6.2, -6])
  }),
  'hello-1e': pic([1600, 800], 0.6, GOLD, ({ scene, me, turns }) => {
    const { on } = land(scene, '#9cc04a', { k: 2, way: [[-60, 8], [-14, 3], [2, 0], [18, -8], [24, -26], [21, -44]], wide: 2 })
    turns(landing(scene, on(21, -48, -0.3), { to: [150, 150, -380], wide: 3.4, k: 1.1, swing: 12, steep: 0.3 }).glow)
    hostel(scene, on(46, -56, -0.6), -0.4, { k: 0.95 })
    sunny(scene, 78, 74, 30, '#fff3c0', '#fff0b0', 4)
    sky(scene, (_, __, cloud) => { cloud(-20, 126, 1.7, WHITE); cloud(168, 118, 1.5, '#fff4dc'); cloud(20, 84, 0.8, '#fff4dc'); cloud(130, 74, 0.9, '#ffe2b0') })
    ridges(scene, 4, [['#8fb8c8', 46, 12], ['#6aa89a', 34, 9]])
    office(scene, on(-19, -6, -0.4), 0.55)
    for (const [x, z, k] of [[37, -14, 1], [2, -48, 1.3], [80, -70, 1.4], [-8, -70, 1.6]] as const) tree(scene, on(x, z), k, ['#5aa84a', '#78bc52'])
    me(on(1.6, 0.6, 0.2), ON - 0.25, { step: 0.45, left: [-1.5, 3.1, -0.3], does: ['open', 'rest'], look: [40, 8, 10] })
    return lens(38, [2, 5.6, 21], [4, 6.2, -10])
  }),
  // 2. Coats on a bed
  'hello-2': pic([1920, 1080], 1, { ...OPEN }, ({ scene, me, turns }) => {
    const { glow } = crossing(scene, [[-46, -14, 40], [-20, -2.4, 13], [0, 0, 0], [24, 1.2, -18]], [
      { at: [96, -52, -150], r: 40, sea: '#8a5ad8', land: '#e078d0', ring: '#ffd98a', grows: 'trees' },
      { at: [-70, -6, -330], r: 46, sea: '#1f8f98', land: '#7ae0b0', grows: 'spikes' },
      { at: [150, 74, -560], r: 50, sea: '#d8503a', land: '#ffb04a', grows: 'homes' },
      { at: [-60, 170, -820], r: 46, sea: '#4a78e0', land: '#f0f4ff' },
    ])
    world(scene, { at: [-30, -30, -26], r: 21, sea: '#5ab0e0', land: '#9cc04a', grows: 'homes' }, 9)
    turns(glow)
    me([0.2, 0.3, 0.4], ON - 0.1, { step: 0.5, left: [-1.5, 3.2, -0.4], does: ['open', 'rest'], look: [40, 18, -30] })
    return lens(48, [-7, 8.4, 22], [13, 4.6, -24])
  }, 1400),
  'hello-2b': pic([900, 900], 0.2, OPEN, ({ scene, me }) => {
    crossing(scene, [[-1.5, 1.5, 40], [0, 0.4, 12], [0, 0, 0], [0.6, -0.6, -18]], [{ at: [16, -52, -150], r: 34, sea: '#1f8f98', land: '#7ae0b0', grows: 'spikes' }], { wide: 2.8, far: 1 })
    world(scene, { at: [-46, -4, -130], r: 13, sea: '#d8503a', land: '#ffb04a' }, 4)
    me([0, 0.26, 0.2], Math.PI - 0.06, { box: 'cap', left: [-1.75, 1.9, -0.1], right: [1.75, 1.9, -0.1], does: ['open', 'open'], palm: [[0, -1, 0], [0, -1, 0]], to: [[-0.8, 0.35, 0], [0.8, 0.35, 0]], look: [0, 0, 6], feel: 'happy' })
    return lens(28, [0, 5.2, 13], [0, 2.0, 0])
  }, 900),
  // Out of everything one has ever seen
  'hello-14': pic([1920, 1200], 1, NOWHERE, ({ scene, me }) => {
    swirl(scene, [-150, 96, -520], 215, ['#7a4fe0', '#ff7ac0', '#ffe9a8'], [-0.95, 0.28, 0.35])
    swirl(scene, [330, 214, -760], 44, ['#2f8fd0', '#7ae0d8', '#f4fff0'], [-0.5, 0.7, 1.1], 8)
    swirl(scene, [470, 60, -900], 26, ['#d8603a', '#ffb04a', '#fff0c0'], [-1.1, -0.3, 0.4], 9)
    // it comes out of the middle of it, and passes whoever looks
    const line = new T.CatmullRomCurve3([[58, -5, 34], [30, -1.6, 13], [12, 0, 1], [-6, 2, -24], [-60, 0, -110], [-190, 20, -270], [-215, 74, -420], [-150, 97, -510]].map(v as (p: number[]) => T.Vector3), false, 'centripetal')
    const broad = (t: number) => 2.7 * (1 + t * 1.2)
    band(scene, through(line, broad), 'bridge', { steps: 700, up: 0, over: 0.12, both: true })
    me([13, 0.2, 1.6], Math.PI + 0.55, { step: 0.3, left: [-1.5, 1.5, -0.2], look: [-40, 24, -90], feel: 'surprised' })
    return lens(48, [8, 7.4, 25], [2, 9, -24])
  }, 1500),
  // 3. The lamps
  'hello-3a': pic([1300, 1300], 0.34, DUSKY, ({ scene, me, also, turns }) => {
    const { on } = land(scene, '#6a6ab8', { k: 3 })
    dusk(scene)
    turns(landing(scene, on(-13, -34, -0.3), { to: [-70, 190, -330], wide: 3, swing: -10, steep: 0.36 }).glow)
    const at = on(3.4, -3.4, -0.2)
    post(scene, at, true)
    turns(halo(scene, [at[0], at[1] + 12.6, at[2] - 1.7], 6.5, '#ffd060', 0.3))
    also(tamm(scene, on(0.9, -1.9, 5.2), -0.3, { left: [-1.5, 4.4, -1.2], right: [1.95, 5.1, -0.9], can: true }))
    build(scene, (m) => ladder(m, [0, 0, 0], 11.6, 1.9, 2.4), on(0.8, -1.2, -0.1), -0.3)
    marker(scene, 'HUM', on(7, -2.6, -0.1), -0.25, 0.86)
    hostel(scene, on(17, -20, -0.8), -0.5, { k: 0.8 })
    me(on(-4.0, 1.2), -Math.PI / 2 + 0.1 - 0.75, { left: [-1.5, 3.0, -0.5], does: ['open', 'rest'], look: [1.5, 11, -1], tip: 0.12 })
    return lens(41, [0.2, 6.6, 22], [0.4, 6.7, -4])
  }),
  'hello-3b': pic([1100, 900], 0.26, DUSKY, ({ scene, me, also, turns }) => {
    const high = roll_(3)
    const down = new T.Group()
    down.position.y = -15
    scene.add(down)
    hills(down, '#6a6ab8', high, [[-140, -8], [-40, -11], [0, -13], [40, -12], [140, -20]], GRAVEL, 2)
    dusk(scene)
    build(scene, (m) => { m.can(0, -16, -1.6, 0.42, 15.6, INK, 0.34, 8).box(0, -0.6, -1.6, 3.4, 0.5, 3.4, INK, true).box(0, 3.4, -1.6, 3.8, 0.6, 3.8, INK, true).cut([[-1.9, 4], [1.9, 4], [0, 5.5]], -1.6, 3.6, INK).box(0, -0.1, -1.6, 2.6, 1.3, 2.6, '#e0a93a', true).can(0, 1.2, -1.6, 0.4, 0.4, '#8a5a34', 0.34, 12); for (const x of [-1.5, 1.5]) for (const z of [-3.1, -0.1]) m.box(x, -0.1, z, 0.22, 3.6, 0.22, INK, true); m.glow(0, 2.25, -1.6, 0.42, '#fff2b0', 1.6)
      // what is filled in goes in here
      m.bar([1.2, 0.3, -0.7], [2.0, 0.5, -0.4], 0.26, '#a87a2a').can(2.05, 0.45, -0.4, 0.2, 0.6, '#c8922e', 0.42, 14) })
    turns(halo(scene, [0, 2.3, -3.4], 3.6, '#ffd060', 0.34))
    const pour = new T.Group()
    pour.position.set(3.5, 0.55, -0.4)
    pour.rotation.z = 0.32
    scene.add(pour)
    oil(pour, [0, 0, 0], 0.62)
    also(pour, grab(scene, { pose: 'hold', on: [3.98, 1.28, -0.4], along: [-0.3, 1, 0], palm: [-1, -0.25, 0], side: 1, from: [6.6, -2.4, 3.8], size: 1.15, colors: TAMM }), hand(scene, { pose: 'open', at: [-3.0, 0.1, 1.0], to: [0.75, 0.6, -0.5], palm: [0.6, -0.3, -0.75], side: -1, from: [-6.0, -3.0, 4.8], size: 1.15, colors: TAMM }))
    me([-7.6, high(-7.6, -11) - 14.6, -11], -Math.PI / 2 - 0.9, { look: [0, 2, 0], left: [-1.5, 3, -0.5], does: ['open', 'rest'] })
    return lens(38, [0.2, 5.4, 14.8], [0.2, -0.7, -2])
  }),
  'hello-3c': pic([1100, 900], 0.26, DUSKY, ({ scene, me, turns }) => {
    const { on } = land(scene, '#6a6ab8', { k: 3 })
    dusk(scene)
    // the bridge goes on by itself. What one looks for is the next lamp, over there
    const { glow } = crossing(scene, [on(17, 6, 1), on(14, -14, 6), on(21, -60, 26)], [{ at: [16, 64, -200], r: 21, inn: [-0.5, 1, 0.75], sea: '#14606c', land: '#3fa08c', grows: 'homes' }], { wide: 2.2, far: 1.2, rise: 0.2 })
    turns(glow)
    for (const [x, z, k] of [[-7.5, -9, 1]] as const) { const at = on(x, z, -0.2); post(scene, at, true, k); turns(halo(scene, [at[0], at[1] + 12.6 * k, at[2] - 1.8], 6 * k, '#ffd060', 0.3)) }
    me(on(-1.6, 1), Math.PI - 0.55, { feel: 'surprised', right: [1.7, 2.9, -0.6], left: [-1.6, 2.5, -0.7], does: ['open', 'open'], palm: [[0.5, 0.5, -0.6], [-0.5, 0.5, -0.6]], side: -1, look: [14, 15, -12] })
    return lens(43, [0.4, 4.0, 14.9], [1.0, 5.1, -4])
  }),
  'hello-3d': pic([1920, 860], 1, { ...OPEN, sky: ['#080a2c', '#0d1040', '#151a56', '#222a70', '#3a3c90', '#5c54a8'], power: 0.62, over: '#8f9cff', under: '#4a4084', much: 0.66 }, ({ scene, me, turns }) => {
    const { glow } = crossing(scene, [[-60, -14, 34], [-26, -2.4, 9], [-10, 0, 0], [16, 1, -14]], [
      { at: [70, -40, -120], r: 32, sea: '#4a3f9c', land: '#8a6fd0', grows: 'homes' },
      { at: [-60, -4, -290], r: 40, sea: '#14606c', land: '#3fa08c', grows: 'homes' },
      { at: [150, 40, -430], r: 44, sea: '#7a3050', land: '#c06a6a', grows: 'homes', ring: '#e8c08a' },
    ])
    turns(glow)
    me([-10.6, 0.3, 0.2], ON, { step: 0.5, look: [60, 10, -20] })
    return lens(40, [-1, 8.6, 27], [8, 5.6, -20])
  }, 1200),
  // 4. Neighbors
  'hello-4a': pic([800, 1200], 0.2, MINT, ({ scene, me, also }) => {
    const { on } = land(scene, '#5cc08a', { k: 1.4 })
    sky(scene, (disc, _, cloud) => { disc(-34, 170, 24, '#f8ffe0'); cloud(40, 210, 1.2, WHITE); cloud(-50, 120, 0.8, '#e8fff0') }); ridges(scene, 3, [['#9ad8b8', 40, 12]])
    build(scene, (m) => { m.box(-2, 0, -16, 34, 90, 14, '#e8d0a0', true).box(4, 0, -8.8, 17, 44, 1, '#8a5a3a', true).arch(4, 44, -8.8, 7.6, 1, '#8a5a3a').box(4, 0, -8.2, 14, 44, 0.8, '#3a2438', true); m.slab([[-3, 44, -8], [-3, 44, -7.6], [-9.4, 44, 4], [-9.8, 44, 3.6]], 43.6, '#e0503f'); m.orb(-8.8, 21, 3.6, 0.9, '#f2c84a')
      // whoever lives here, as far as one can see them
      m.box(4.6, 9, -6.6, 6.2, 60, 5.4, '#5a7ad0', true).box(4.6, 7.8, -6.6, 6.8, 2.2, 6, '#4060b0', true).box(4.6, 1.2, -6.2, 3.4, 8, 3.4, '#f0b070', true); m.each(4, (i) => m.box(4.6, 14 + i * 9, -6.6, 6.35, 3, 5.55, '#7a9ae8', true)) }, on(0, 0, -0.4))
    also(soft(scene, (c) => { c.add(worm([[4.6, 1.7, -7.4], [4.6, 1.8, -4], [4.6, 1.2, -0.6]], [1.9, 2.1, 1.5], { sides: 18, flat: 0.8 }), paint('#f0b070')); for (let i = 0; i < 4; i++) c.add(ball(1.25 - i * 0.14, 1.2, 1.7, [3.25 + i * 0.98, 0.9, 0.75 - Math.abs(i - 1) * 0.28], 14), paint('#f0b070')).add(ball(0.7 - i * 0.08, 0.3, 0.6, [3.25 + i * 0.98, 1.36, 1.2 - Math.abs(i - 1) * 0.28], 10), paint('#ffe4c8')) }, on(0, 0, -0.4)))
    me(on(-3.6, 3.4), -0.9, { lean: -0.32, look: [4, 60, -8], left: [-1.5, 2.9, -0.4], does: ['open', 'rest'], tip: 0.1 })
    return lens(56, [1.6, 3.6, 29], [1.2, 14.6, -4])
  }),
  'hello-4b': pic([1200, 900], 0.3, { ...MINT, sky: ['#ff9ab0', '#ff9ab0'] }, ({ scene, folk, me }) => {
    floor(scene, '#c88a5a')
    build(scene, (m) => { m.box(0, 0, -3, 60, 30, 2, '#ffb0b8', true).box(0, 0, -1.95, 60, 1.15, 0.2, '#e0708a', true); m.each(12, (i) => m.box(-22 + i * 4, 1.15, -1.97, 1.6, 30, 0.1, '#ff9fae', true))
      m.arch(1.6, 1.0, -1.8, 0.86, 0.16, '#7a4a2a').box(0.74, 0, -1.8, 0.32, 1, 0.32, '#7a4a2a', true).box(2.46, 0, -1.8, 0.32, 1, 0.32, '#7a4a2a', true).box(1.6, 0, -1.82, 1.5, 1.05, 0.1, '#3a1f30', true).can(1.6, 0.0, -1.84, 0.02, 0.02, INK) }).children.length
    build(scene, (m) => { m.cut(Array.from({ length: 17 }, (_, i): [number, number] => [1.6 + Math.cos((i / 16) * Math.PI) * 0.8, 1 + Math.sin((i / 16) * Math.PI) * 0.8]), -1.8, 0.1, '#3a1f30'); m.box(3.3, 0, -1.3, 1.5, 1.6, 0.1, '#5ab0d0', true).orb(2.8, 0.8, -1.2, 0.08, '#f2c84a').box(1.7, 0.01, -0.9, 1.5, 0.04, 0.9, '#8ac060', true) })
    folk.add('lizard', 5, [1.6, 0.05, -1.0], Math.PI + 0.75, { size: 0.24, feel: 'happy', talk: true }).look(v([-3, 1.6, 1]))
    const p = me([-3.7, 0.3, 2.3], -Math.PI / 2 + 0.05, { cap: true, feel: 'curious', look: [1.6, 0.9, -0.8], left: [-1.0, 0.75, -1.65], right: [1.0, 0.75, -1.65], does: ['open', 'open'], palm: [[0, -0.75, 0.5], [0, -0.75, 0.5]], to: [[-0.1, 0.3, -0.8], [0.1, 0.3, -0.8]], step: -0.4, tip: 0.42 })
    p.root.rotation.order = 'YXZ'
    p.root.rotation.x = -0.5
    p.root.position.set(-4.3, 0.2, 1.6)
    p.root.rotation.y = -Math.PI / 2 - 0.62
    return lens(36, [0, 2.2, 12.4], [-1.3, 1.9, 0])
  }),
  'hello-4c': pic([1100, 900], 0.28, SEA, ({ scene, me, also }) => {
    floor(scene, '#e8d49a')
    ridges(scene, 8, [['#1a7ab0', 60, 20], ['#1f8ab8', 36, 16]])
    build(scene, (m) => { m.orb(6.4, 1, -3, 5.6, '#ffb0a0', 1.05, 0.7); m.each(9, (i) => { const a = -0.1 + (i / 8) * 3.34; m.bar([6.4, 0, 0.6], [6.4 + Math.cos(a) * 5.7, 1 + Math.sin(a) * 6, -1.6], 0.3, '#ff8a80') }); m.can(5.4, 3.0, 0.75, 0.01, 0.01, INK).arch(5.4, 3, 0.9, 1.9, 0.4, '#fff0d8', 0, 1).cut(Array.from({ length: 28 }, (_, i): [number, number] => [5.4 + Math.cos((i / 28) * 6.2832) * 1.8, 3 + Math.sin((i / 28) * 6.2832) * 1.8]), 0.75, 0.2, '#4a2050')
      m.each(9, (i) => { const x = [-9, -7.6, -6.6, 12, 13.2, -12, 10.6, -4.4, 1][i]; const z = [-3, -5, -1, -5, -2, -6, 1, -8, -9][i]; const c = ['#ff7f6a', '#7ad86a', '#ffc04a', '#c07ae0'][i % 4]; m.bar([x, 0, z], [x + 0.6, 2.4, z], 0.6, c).bar([x + 0.6, 2.4, z], [x - 0.2, 4.6 + i % 3, z], 0.44, c).orb(x - 0.2, 4.8 + i % 3, z, 0.5, c) })
      // fish that are nobody
      for (const [x, y, z, k, c] of [[-7, 9.4, -6, 1, '#ffd23a'], [-4.6, 10.4, -7, 1, '#ffd23a'], [-9, 8.2, -7, 1, '#ffd23a'], [2, 11, -10, 1.3, '#ff8a5a']] as const) m.orb(x, y, z, 0.7 * k, c, 0.7).cut([[x - 0.5 * k, y], [x - 1.4 * k, y + 0.6 * k], [x - 1.4 * k, y - 0.6 * k]], z, 0.2, c).orb(x + 0.42 * k, y + 0.12, z + 0.5 * k, 0.1 * k, INK) })
    // an arm out of the door, that ends in a finger
    also(soft(scene, (c) => c.add(worm([[4.5, 1.9, 0.3], [4.9, 2.1, 1.4], [5.8, 2.7, 2.8], [7.4, 3.4, 3.4]], [0.5, 0.46, 0.38], { sides: 14, steps: 26 }), paint('#7ae0c0'))), hand(scene, { pose: 'point', at: [7.3, 3.36, 3.4], to: [1, 0.35, 0], palm: [0, 0, 1], side: 1, from: [5.2, 2.7, 4.2], size: 1.15, colors: ['#7ae0c0', '#7ae0c0', '#7ae0c0'], bare: true }))
    build(scene, (m) => m.glow(5.0, 3.5, 0.95, 0.34, '#fff4a0', 1.1).glow(5.9, 3.5, 0.95, 0.34, '#fff4a0', 1.1)); build(scene, (m) => m.orb(5.1, 3.45, 1.28, 0.14, INK).orb(6.0, 3.45, 1.28, 0.14, INK))
    me([-2.6, 1.6, 2], Math.PI + 1.05 - 0.4, { puffed: true, feel: 'surprised', left: [-1.75, 2.2, -0.3], right: [1.75, 2.0, -0.3], does: ['open', 'open'], step: 0.6, look: [6, 5, 3], tip: 0.2 })
    for (const [x, y, k] of [[-2.2, 7.6, 0.5], [-1.5, 8.7, 0.34], [-2.6, 9.6, 0.62], [4.6, 6.4, 0.3], [5, 7.4, 0.5], [4.4, 8.6, 0.36], [-1.9, 11, 0.4]] as const) { const o = new T.Mesh(new T.TorusGeometry(k, 0.07, 8, 30), flat('#e8fbff')); o.position.set(x, y, 2.6); scene.add(o); const d = new T.Mesh(new T.CircleGeometry(k, 30), flat('#ffffff', 0.22)); d.position.copy(o.position); scene.add(d); const g = new T.Mesh(new T.CircleGeometry(k * 0.2, 14), flat('#ffffff')); g.position.set(x - k * 0.4, y + k * 0.4, 2.7); scene.add(g) }
    return lens(40, [2.6, 5, 19.5], [2.9, 5.0, 0])
  }),
  'hello-4d': pic([800, 1200], 0.2, { ...MINT, sky: ['#ffa24a', '#ffa24a'], under: '#ffd8b0', much: 1.1 }, ({ scene, folk, me }) => {
    boards(scene, '#c8603a', '#b8542f')
    build(scene, (m) => { m.box(0, 0, -6, 60, 40, 1, '#ffb24a', true); m.each(14, (i) => m.box(-20 + i * 3.4, 0, -5.45, 0.5, 40, 0.1, '#f89a34', true)); m.box(0, 19, 0, 60, 1, 24, '#e8783a', true).box(1, 18.7, 0, 9.4, 0.5, 8.4, '#7a3a2a', true).box(1, 18.5, 0, 7.8, 0.4, 6.8, '#fff0b0', true).slab([[-3, 18.4, -3.4], [-3, 18.4, 3.4], [-5.4, 11.6, 3.4], [-5.4, 11.6, -3.4]], 0.4, '#3f9a8a').orb(-5.0, 12.8, 0, 0.36, '#f2c84a')
      // a picture that hangs the right way around for them
      m.box(-6.4, 6, -5.2, 4, 4.8, 0.4, '#7a3a2a', true).box(-6.4, 6.4, -4.95, 3.2, 4, 0.2, '#8ad0e8', true).orb(-6.4, 9.4, -4.8, 0.9, '#ff7a6a', 1, 0.2).box(-6.4, 9.9, -4.8, 2.2, 0.4, 0.1, '#ff7a6a', true) })
    const o = folk.add('pouch', 6, [1.2, 19.4, 0.4], 0.35, { size: 1.25, feel: 'happy', talk: true })
    o.root.rotation.set(0, Math.PI + 0.35, Math.PI, 'YXZ')
    o.look(v([-2, 2, 3]))
    me([-1.2, 0, 2.6], Math.PI - 0.25, { lean: -0.2, feel: 'surprised', look: [1, 13, 1], tip: -0.1, side: -1 })
    return lens(51, [-0.6, 7, 23.5], [0, 8.9, 0])
  }),
  'hello-4e': pic([900, 900], 0.2, { ...MINT, sky: ['#5a48c8', '#6a58d8', '#8a78e8', '#b0a0f4'] }, ({ scene, me }) => {
    const { on } = land(scene, '#8a7ae0', { k: 2.2 })
    build(scene, (m) => { m.box(3, 0, -6, 60, 24, 4, '#c8bcff', true); m.box(3.4, 0, -3.8, 7.4, 11.4, 0.8, WHITE, true).box(3.4, 0, -3.5, 6, 10.4, 0.6, '#2f1f5a', true).slab([[6.4, 10.4, -3.2], [6.4, 10.4, -2.9], [10.4, 10.4, 0.6], [10.4, 10.4, 0.3]], 10.3, '#ffd23a').orb(9.8, 4.8, 0.3, 0.32, '#e0503f').box(3.4, 0, -2.2, 7, 0.4, 2.6, '#a898f0', true)
      // slippers, a cup of tea that hangs in the air, and a pair of glasses
      for (const x of [2.7, 4.1]) m.orb(x, 0.72, -1.9, 0.5, '#ff7a9a', 0.6, 1.5)
      m.can(5.6, 5.1, -1.9, 0.42, 0.75, WHITE, 0.55, 18).can(5.6, 5.7, -1.9, 0.48, 0.05, '#a8683a', 0.48, 18).arch(6.15, 5.5, -1.9, 0.26, 0.08, WHITE, -0.25, 0.25)
      for (const x of [-0.62, 0.62]) m.arch(3.4 + x, 7.3, -1.8, 0.5, 0.1, '#ffd23a', 0, 1); m.bar([3.28, 7.35, -1.8], [3.52, 7.35, -1.8], 0.12, '#ffd23a'); m.can(3.4, 8.3, -2.1, 1.5, 0.2, '#e0503f', 1.45, 24).can(3.4, 8.5, -2.1, 1.0, 1.1, '#e0503f', 0.9, 24).can(3.4, 8.5, -2.1, 1.03, 0.3, INK, 1.0, 24) }, on(0, 0, -0.3))
    me(on(-3.6, 1.8), -Math.PI / 2 - 0.5, { feel: 'curious', look: [3.4, 7.4, -2], left: [-1.5, 2.7, -0.5], does: ['open', 'rest'] })
    return lens(43, [-0.4, 5.2, 18.6], [0.2, 4.9, -2])
  }),
  'hello-4f': pic([1500, 1000], 0.42, MINT, ({ scene, folk, me, also, turns }) => {
    const { on } = land(scene, '#5cc08a', { k: 1.4 })
    sunny(scene, 60, 92, 24, '#fffbe0', '#f4ffd8', 4)
    sky(scene, (_, __, cloud) => { cloud(-70, 110, 1.3, WHITE); cloud(130, 130, 1.1, WHITE); cloud(10, 60, 0.7, '#e8fff0') }); ridges(scene, 3, [['#9ad8b8', 40, 12], ['#7ccaa0', 28, 8]])
    const leg = '#f0b070'
    // the one from the tower: a foot, and a hand from above
    build(scene, (m) => { m.box(-13, 7.4, -9, 6.2, 60, 5.4, '#5a7ad0', true).box(-13, 6.2, -9, 6.8, 2.2, 6, '#4060b0', true).box(-13, 0.6, -8.6, 3.4, 7, 3.4, leg, true); m.each(4, (i) => m.box(-13, 11 + i * 7, -9, 6.35, 3, 5.55, '#7a9ae8', true)) }, on(0, 0, -0.4))
    also(soft(scene, (c) => { c.add(worm([[-13, 1.7, -9], [-12.8, 1.8, -6], [-12.6, 1.2, -3]], [1.9, 2.1, 1.5], { sides: 18, flat: 0.8 }), paint(leg)); for (let i = 0; i < 4; i++) c.add(ball(1.25 - i * 0.14, 1.2, 1.7, [-14 + i * 0.98, 0.9, -1.8 - Math.abs(i - 1) * 0.28], 14), paint(leg)) }, on(0, 0, -0.4)))
    also(hand(scene, { pose: 'open', at: [-5.6, 14.6, -7], to: [0.35, -1, 0.1], palm: [0, 0, 1], side: 1, from: [-8.6, 21, -8], size: 3, colors: [leg, '#5a7ad0', '#4060b0'], bare: false }))
    // the smallest one, on the milestone
    marker(scene, 'HI', on(-6.0, -1.8, -0.1), 0.1, 0.8)
    const small = folk.add('lizard', 5, on(-6.0, -1.8, 3.35), Math.PI - 0.2, { size: 0.34, feel: 'happy', talk: true }); const a = cheer(small, [1]); turns(() => a())
    // the wet one, in a tub with wheels
    build(scene, (m) => { m.can(6.2, 0.7, -2.2, 2.1, 2.3, '#c07a4a', 2.5, 22).can(6.2, 2.7, -2.2, 2.36, 0.1, '#4ab8e0', 2.36, 22).can(6.2, 1.2, -2.2, 2.24, 0.3, INK, 2.3, 22).can(6.2, 2.2, -2.2, 2.42, 0.3, INK, 2.46, 22); for (const x of [4.8, 7.6]) m.orb(x, 0.6, -0.4, 0.6, INK, 1, 0.3) }, on(0, 0, -0.1))
    also(soft(scene, (c) => { c.add(ball(2.7, 2.2, 2.3, [6, 3.3, -2.2], 22), paint('#7ae0c0')).add(worm([[7, 3.2, -1.6], [8.7, 3.6, -1], [8.6, 5.6, -0.8]], [0.5, 0.42, 0.36], { sides: 12, steps: 18 }), paint('#7ae0c0')); for (const k of [-1, 1]) c.add(ball(0.72, 0.8, 0.5, [6 + k * 0.5, 3.75, -1.2], 14), paint('#fff4a0')).add(ball(0.26, 0.34, 0.2, [6 + k * 0.5, 3.75, -0.98], 10), PEN); c.add(worm([[5.4, 3.05, -1.08], [6, 2.86, -0.98], [6.6, 3.05, -1.08]], [0.05, 0.05], { sides: 6 }), PEN) }, on(0, 0)), hand(scene, { pose: 'open', at: on(8.6, -0.8, 5.6), to: [0.15, 1, 0], palm: [0, 0, 1], side: 1, from: [8.7, 3.6, -1], size: 1.05, colors: ['#7ae0c0', '#7ae0c0', '#7ae0c0'], bare: true }))
    // the one from the ceiling, on a branch
    build(scene, (m) => m.can(14.4, -0.5, -8, 1.1, 16, DARKWOOD, 0.8, 10).bar([14.4, 13.4, -8], [8.4, 14.2, -6.4], 0.8, DARKWOOD), on(0, 0)); puff(scene, on(14.6, -8.4, 17), [[0, 0, 0, 5, '#4fb070'], [-4, 1.4, 0, 3.4, '#6cc484'], [3, -1, 1, 3.4, '#6cc484']])
    const up = folk.add('pouch', 6, on(10.2, -6.4, 14.4), 0, { feel: 'happy' }); up.root.rotation.set(0, Math.PI + 0.1, Math.PI, 'YXZ'); const b = cheer(up, [1]); turns(() => b())
    // and nobody
    build(scene, (m) => { const [x, y, z] = [1.6, 5.2, -4]; for (const k of [-0.62, 0.62]) m.arch(x + k, y, z + 0.4, 0.5, 0.11, '#ffd23a', 0, 1).orb(x + k * 1.3, 0.5, z, 0.5, '#ff7a9a', 0.6, 1.5); m.bar([x - 0.14, y, z + 0.4], [x + 0.14, y, z + 0.4], 0.12, '#ffd23a').can(x, y + 1, z, 1.5, 0.2, '#e0503f', 1.45, 24).can(x, y + 1.2, z, 1, 1.1, '#e0503f', 0.9, 24).can(x, y + 1.2, z, 1.03, 0.3, INK, 1, 24) }, on(0, 0))
    also(hand(scene, { pose: 'open', at: on(3.9, -3.6, 5.6), to: [0.25, 1, 0], palm: [0, 0, 1], side: 1, from: [3.4, 3.4, -3.6], size: 0.95, colors: [WHITE, WHITE, WHITE], bare: true }))
    me(on(-0.4, 1.6), Math.PI + 0.25, { left: [-1.5, 3.1, -0.4], right: [1.5, 3.1, -0.4], does: ['open', 'open'], palm: [[0, 0.1, -1], [0, 0.1, -1]], look: [0, 5, 20] })
    return lens(42, [0, 6, 23], [0.4, 7.4, -4])
  }),
  // 5. Soup
  'hello-5a': pic([1500, 850], 0.45, INN, ({ scene, me, turns }) => {
    const { on } = land(scene, '#4a8a6a', { k: 2, way: [[-120, 9], [-40, 4], [0, 1], [18, -3], [27, -14], [29, -26]] })
    const high = roll_(2)
    turns(landing(scene, on(29, -30, -0.3), { to: [120, 170, -360], wide: 3.4, k: 1.05, swing: 10, steep: 0.32 }).glow)
    // the other path, that crosses it
    { const line = new T.CatmullRomCurve3([[8, 40], [5, 10], [3, 0], [-1, -7]].map(([x, z]) => v([x, 0, z]))); for (const [w, up, c] of [[2, 0.2, INK], [1.7, 0.36, '#d8e4b0']] as const) { const e = Array.from({ length: 161 }, (_, i) => { const [a, t] = [line.getPoint(i / 160), line.getTangent(i / 160)]; return [-1, 1].map((k): V => { const [x, z] = [a.x - t.z * k * w, a.z + t.x * k * w]; return [x, high(x, z) + up, z] }) }); const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(e.slice(1).flatMap((b, i) => { const a = e[i]; return [a[0], a[1], b[1], a[0], b[1], b[0]].flat() }), 3)); g.computeVertexNormals(); const o = new T.Mesh(g, new T.MeshLambertMaterial({ color: c, side: T.DoubleSide })); scene.add(o) } }
    sky(scene, (disc, ring) => { disc(-96, 118, 22, '#ffe9b0'); disc(-88, 124, 18, '#fff6d8'); ring(-96, 118, 29, 5, '#a8f0c8', 0.35); const roll = dice(4); for (let i = 0; i < 70; i++) disc(-230 + roll() * 460, 66 + roll() * 150, 0.6 + roll(), '#e8ffe8') })
    ridges(scene, 9, [['#2f7a78', 44, 14], ['#347a68', 30, 10]])
    inn(scene, on(-3, -17, -0.6))
    const l = on(13.4, -5.4, -0.2)
    post(scene, l, true, 0.8)
    turns(halo(scene, [l[0], l[1] + 10, l[2] - 1.6], 5, '#ffd060', 0.26))
    me(on(-11.6, 2.6, 0.2), ON, { step: 0.5, look: [0, 12, -10] })
    return lens(41, [0, 7.4, 28], [0, 8.9, -10])
  }),
  'hello-5b': pic([1500, 850], 0.5, HALL, ({ scene, folk, me }) => { hall(scene); company(scene, folk, 0); me([-6.8, 0, 5.6], -1.5, { left: [-1.45, 1.4, -0.7], right: [1.5, 2.8, -0.5], does: ['rest', 'open'], look: [6, 6, -12], size: 1.15 }); return lens(44, [-4.4, 9.6, 23], [0.2, 5.6, -10]) }),
  'hello-5c': pic([1600, 800], 0.5, HALL, ({ scene, folk, me, turns }) => {
    hall(scene, false)
    bench(scene, 0, 0, 44)
    const all = [['toad', 4, -17.5, 1.2], ['mono', 3, -13.4, 1], ['boulder', 5, -7.6, 0.62], ['goblin', 8, -2.8, 1], ['grazer', 5, 1, 1], ['lug', 4, 4.8, 1], ['wader', 9, 8.6, 1], ['moth', 7, 12, 1]] as const
    for (const [k, seed, x, size] of all) { const o = folk.add(k, seed, [x, k === 'goblin' || k === 'toad' || k === 'lug' ? 2 : 1, -3.4], Math.PI, { size, feel: 'happy', talk: true }); o.root.rotation.z = -0.16; const f = cheer(o, [k === 'mono' || k === 'lug' ? 1 : -1], 0.7, 0.8); turns(() => f()) }
    me([-21.2, 2.0, -2.6], Math.PI - 0.5, { left: [-1.5, 2.9, -0.4], does: ['open', 'rest'], look: [0, 6, 0], side: -1 })
    // the last one, over the end of it
    const o = folk.add('chins', 3, [19.4, 3.0, -1.4], Math.PI, { feel: 'happy', talk: true }); o.root.rotation.set(0, Math.PI, 1.05, 'YXZ'); o.root.position.set(18.6, 3.2, 1.6); o.root.rotation.z = -1.15; const f = cheer(o); turns(() => f())
    build(scene, (m) => { m.box(21, 0, 1.6, 2, 0.5, 2, WOOD, true); m.box(19.6, 0, 2.6, 0.4, 2, 0.4, WOOD, true) })
    return lens(29, [-1, 7.4, 36], [-0.9, 6.4, 0])
  }),
  'hello-5d': pic([1000, 1000], 0.24, HALL, ({ scene, also, turns }) => {
    build(scene, (m) => { m.box(0, -20, 0, 60, 20, 9, '#d08a4a', true); m.each(5, (i) => m.box(0, 0, -4 + i * 1.9, 60, 0.02, 0.06, '#a8663a', true)); m.box(0, -30, -26, 90, 80, 1, '#e88a52', true)
      // an apron, and nothing above it
      m.can(3.6, -8, -10, 7.4, 17, '#3f64a8', 5.2, 28).cut([[-0.4, 9.4], [7.6, 9.4], [9.4, -8], [-2.2, -8]], -3.6, 0.5, WHITE).cut([[1.4, 6.4], [5.8, 6.4], [5.8, 2.6], [3.6, 1.8], [1.4, 2.6]], -3.2, 0.2, '#e8eefa') })
    big_bowl(scene, [-1.4, 0, 0.4], 2.1)
    turns(steam(scene, [-1.4, 2.5, 0.2], 1.7, '#fff6e4'))
    const TIN = '#c3ccd4'
    also(build(scene, (m) => m.bar([6.6, 5.9, 0.9], [4.4, 0.8, 1.3], 0.26, TIN).orb(4.2, 0.45, 1.35, 0.95, TIN, 0.62).can(4.2, 0.6, 1.35, 0.8, 0.06, '#8a949e', 0.8, 20)))
    also(grab(scene, { pose: 'hold', on: [6.0, 4.5, 1.0], along: [0.4, 0.92, -0.07], palm: [-0.9, 0.35, -0.2], side: -1, from: [10.6, 3.6, -4.4], size: 1.3, colors: TAMM_COOK }), hand(scene, { pose: 'open', at: [-5.85, 1.95, 1.4], to: [0.82, -0.14, 0.5], palm: [0.45, 0.35, -0.8], side: 1, from: [-8.0, 5.0, -2.6], size: 1.3, colors: TAMM_COOK }), soft(scene, (c) => { c.add(worm([[-1.0, 14.4, -9], [-4.8, 9.4, -8.4], [-8.0, 5.0, -2.6]], [1.5, 1.2, 0.8], { sides: 14 }), paint(WHITE)); c.add(worm([[8.2, 14.4, -9], [11, 8.4, -7.6], [10.6, 3.6, -4.4]], [1.5, 1.2, 0.8], { sides: 14 }), paint(WHITE)) }))
    parcel(scene, [-5.6, 0.02, 3.4], 1.5, 0.5)
    return lens(38, [-0.8, 7.2, 22], [-0.2, 3.5, 0])
  }),
  'hello-5e': pic([1100, 900], 0.27, HALL, ({ scene, folk, me }) => {
    hall(scene, false)
    bench(scene, 0, 1.4, 60)
    const own = me([0.2, 2.2, -1.7], Math.PI + 0.06, { left: [-1.3, 1.9, -1.35], right: [1.25, 2.2, -1.5], does: ['rest', 'rest'], holds: [null, ['key', [0.72, 0.62, 0.12]]], to: [null, [-0.5, 0.72, -0.4]], palm: [[0.4, -0.9, 0], [-0.55, -0.2, 0.8]], feel: 'curious', look: [0.4, 3.8, 6] })
    spoon(own.root, [0.9, 2.25, -2.35], [-0.35, 2.05, -2.0], [0, 1, 0], false)
    big_bowl(scene, [0.1, 3.45, 1.6], 0.62)
    const near = [['mantis', 6, -5.2, 1, 1], ['jaw', 8, -9.2, 1, 1], ['toad', 7, 5.2, 1, -1], ['elf', 3, 9.2, 1, -1]] as const
    for (const [k, seed, x, size, side] of near) folk.add(k, seed, [x, k === 'toad' ? 1.8 : 0.9, -2.6], Math.PI - side * 0.75, { size, feel: 'surprised' }).look(v([0, 4.4, -1]))
    return lens(41, [0, 6.6, 17], [0, 5.2, -1])
  }),
  'hello-5f': pic([1600, 1000], 0.6, HALL, ({ scene, folk, me, turns }) => {
    hall(scene, false)
    bench(scene, 0, 2, 70)
    const back = [['grazer', 5, -13, 1], ['boulder', 5, -5.6, 0.8], ['mono', 4, 0.8, 1.1], ['lug', 6, 5.6, 1.2], ['elf', 3, 10.8, 1.15], ['moth', 9, 15.4, 1.1], ['lopside', 5, -18, 1.1]] as const
    for (const [k, seed, x, size] of back) { const o = folk.add(k, seed, [x, 2.6, -8.2], Math.PI, { size, feel: 'happy', talk: true }); const f = cheer(o, [1, -1], 2.6); turns(() => f()) }
    const front = [['mantis', 6, -9.4, 1], ['toad', 7, -14.6, 1.1], ['goblin', 8, -4.6, 1], ['lizard', 5, 4.8, 1], ['chins', 3, 9, 1.05], ['beetle', 4, 13.8, 1.1], ['burrower', 12, 18.6, 1.1]] as const
    for (const [k, seed, x, size] of front) { const o = folk.add(k, seed, [x, k === 'goblin' || k === 'burrower' || k === 'toad' ? 2.4 : 1.4, -2], Math.PI, { size, feel: 'happy', talk: true }); const f = cheer(o, [1, -1], 2.5); turns(() => f()) }
    me([0.1, 2.7, -0.9], Math.PI, { left: [-1.5, 3.0, -0.5], right: [1.5, 3.0, -0.5], does: ['open', 'open'], palm: [[0, 0, -1], [0, 0, -1]], feel: 'happy', look: [0, 6, 12] })
    big_bowl(scene, [0.1, 3.45, 2.6], 0.55)
    // spoons and hats go up
    build(scene, (m) => { m.each(9, (i) => { const [x, y, a] = [[-16, 15, 0.4], [-10.6, 17.2, 2], [-3, 15.4, 1.1], [3.6, 16.6, 2.6], [8.4, 15, 0.7], [13, 17, 1.7], [18, 14.4, 2.9], [-19, 12, 1.3], [0.4, 18, 0.2]][i]; const [c, n] = [Math.cos(a), Math.sin(a)]; m.bar([x - c * 0.9, y - n * 0.9, 0], [x + c * 0.6, y + n * 0.6, 0], 0.16, '#dfe6ec').orb(x + c * 0.9, y + n * 0.9, 0, 0.42, '#dfe6ec', 0.8, 0.5) }) })
    return lens(38, [0, 7.4, 26], [0, 8.4, -2])
  }),
  // 6. A cake
  'hello-6a': pic([1600, 900], 0.5, ROSE, ({ scene, me, also }) => {
    const { on } = land(scene, '#e8a0b8', { k: 1 }); rosy(scene, on)
    also(gent(scene, on(4.6, 0.2), Math.PI / 2 + 0.5, { step: 0.4, look: [-6, 3, 4] }))
    me(on(-8.6, 1.2), ON, { step: 0.4, look: [4, 9, 1], tip: 0.1 })
    return lens(40, [-1.2, 6.2, 23], [-1.2, 7.6, -4])
  }),
  'hello-6b': pic([1100, 1100], 0.3, ROSE, ({ scene, me, also }) => {
    const { on } = land(scene, '#e8a0b8', { k: 1 }); rosy(scene, on)
    also(gent(scene, on(2.4, -0.4), Math.PI / 2 + 0.7, { look: [-3, 4, 3], nod: 0.25 }))
    me(on(-3.2, 1.4), -Math.PI / 2 - 0.6, { left: [-0.9, 2.3, -1.7], does: ['point', 'rest'], palm: [[0, -1, 0.2], null], to: [[0.1, 0.35, -1], null], look: [2, 7, 1], tip: 0.16, feel: 'curious' })
    return lens(36, [-0.4, 5.4, 19.5], [-0.3, 6.2, -2])
  }),
  'hello-6c': pic([1200, 1100], 0.33, ROSE, ({ scene, me, also }) => {
    const { on } = land(scene, '#e8a0b8', { k: 3 }); rosy(scene, on, 7)
    const g = gent(scene, on(2.6, -0.8), -Math.PI / 2 - 1.05, { step: 0.4, look: [-3, 3, 6], right: [0.8, 4.55, -1.5], does: 'flat', palm: [-1, 0.15, 0], to: [-0.12, 0.05, -1] })
    // the far one as well: flat on its side of the box, with the thumb on top
    const own = g.children[1]
    own.remove(own.children[0])
    hand(own, { pose: 'flat', at: [-0.78, 4.5, -1.45], to: [0.12, 0.05, -1], palm: [1, 0.15, 0], side: -1, from: [-1.1, 5.2, -0.5], size: 0.7, colors: HIS_SLEEVE, bare: true })
    also(g)
    me(on(-3.0, 0.8), ON, { step: 0.5, feel: 'surprised', look: [2, 8, 0], tip: 0.14 })
    return lens(36, [-0.2, 5.8, 20.5], [0, 6.4, -2])
  }),
  'hello-6d': pic([900, 1100], 0.24, ROSE, ({ scene, also }) => {
    const { on } = land(scene, '#e8a0b8', { k: 3 }); rosy(scene, on, 12)
    also(gent(scene, on(0, 0), Math.PI - 0.28, { look: [-1, 7.4, 14], nod: 0.18 }))
    return lens(33, [-1.1, 7.7, 17], [-1.1, 7.5, 0])
  }),
  'hello-6e': pic([1100, 1000], 0.32, ROSE, ({ scene, me, also }) => {
    const { on } = land(scene, '#e8a0b8', { k: 3 }); rosy(scene, on, 4)
    build(scene, (m) => { m.each(7, (i) => m.box(-13.4 + i * 1.7, 0, -2.6, 0.9, 3.6, 0.3, WHITE, true)).box(-8.2, 2.5, -2.8, 12, 0.36, 0.26, WHITE, true).box(-8.2, 1, -2.8, 12, 0.36, 0.26, WHITE, true); m.each(5, (i) => m.box(6.4 + i * 1.7, 0, -2.6, 0.9, 3.6, 0.3, WHITE, true)).box(10, 2.5, -2.8, 8.4, 0.36, 0.26, WHITE, true).box(10, 1, -2.8, 8.4, 0.36, 0.26, WHITE, true).box(-1.6, 0, -2.6, 0.9, 5, 0.9, WHITE, true).box(5, 0, -2.6, 0.9, 5, 0.9, WHITE, true).orb(-1.6, 5.3, -2.6, 0.55, '#ff8fb0').orb(5, 5.3, -2.6, 0.55, '#ff8fb0') }, on(0, 0, -0.1))
    const f = fairway(scene, on(8.8, 2.6), Math.PI / 2 + 0.35, { wheel: null, left: [-1.0, 4.3, -1.9], right: [1.5, 4.0, -1.3], does: 'open', to: [-0.35, 0.05, -0.9], palm: [-0.1, 1, 0], lean: 0.42, nod: 0.3, look: [0, 2, 2], feel: 'happy' })
    cake(f.root, [1.15, 4.28, -2.05])
    // his hand is around the last board of the gate, right under its top
    const own = f.root.children[1]
    own.remove(own.children[0])
    grab(own, { pose: 'hold', on: [-1.0, 4.3, -2.2], along: [0, 1, 0.05], palm: [1, 0, -0.2], side: -1, from: [-1.2, 5.3, -0.7], size: 0.72, colors: HIS_SLEEVE, bare: true })
    // the other way around: he keeps the gate with his right hand
    f.root.scale.x = -1
    f.root.updateMatrixWorld(true)
    const [end, hinge] = [f.root.localToWorld(v([-1.0, 4.3, -2.2])), v(on(5, -2.5))]
    build(scene, (m) => {
      const n = 5
      for (let i = 1; i < n; i++) m.box(hinge.x + ((end.x - hinge.x) * i) / n, 0.5, hinge.z + ((end.z - hinge.z) * i) / n, 0.7, 3.2, 0.3, WHITE, true)
      m.box(end.x, 0.3, end.z, 0.34, end.y + 0.55, 0.34, WHITE, true)
      for (const y of [1.3, 3.0]) m.bar([hinge.x, y, hinge.z - 0.2], [end.x, y, end.z - 0.2], 0.18, WHITE)
    })
    also(f.root)
    me(on(0.6, 0.9), ON + 0.1, { step: 0.5, look: [7, 8, 3], tip: 0.1 })
    return lens(39, [3.6, 5.6, 21], [3.8, 5.2, -2])
  }),
  'hello-6f': pic([1700, 900], 0.55, ROSE, ({ scene, me, also }) => {
    const { on } = land(scene, '#e8a0b8', { k: 1 }); rosy(scene, on, 9)
    sunny(scene, 10, 74, 30, '#fff8e0', '#fff0d0', 4)
    const f = fairway(scene, on(-11.4, 1), Math.PI + 0.35, { wheel: null, left: [-1.0, 4.4, -1.6], right: [1.9, 8.4, -0.3], does: 'open', to: [0.2, 1, 0], palm: [0, 0, -1], look: [10, 3, 6], feel: 'happy' })
    cake(f.root, [-0.7, 4.75, -2.3])
    also(f.root)
    me(on(10.4, 1.2), Math.PI - 0.6, { side: -1, right: [1.5, 3.2, -0.3], does: ['rest', 'open'], palm: [null, [0, 0, -1]], look: [-12, 7, 4], step: 0.3 })
    return lens(38, [0, 6.2, 24], [0, 7.2, -4])
  }),
  // 7. Somebody else's suitcase
  'hello-7a': pic([1700, 900], 0.55, EMBER, ({ scene, folk, me }) => {
    const { on } = land(scene, '#7a4a62', { k: 1 }); ember(scene)
    const all: [string, number, number, number, (m: Mark) => void, number][] = [['lug', 4, -1.6, 1.15, wardrobe, 0], ['goblin', 8, 5.4, 1.1, stove, 0], ['toad', 7, 11.6, 1.2, tub, 0], ['beetle', 4, 18, 1, bed, 0]]
    for (const [k, seed, x, size, what] of all) carried(scene, folk, k, seed, on(x, 0.4), -Math.PI / 2 - 0.5, size, what)
    const o = folk.add('burrower', 12, on(11.6, 0.4, 7.4), -Math.PI / 2 - 0.7, { size: 0.8, feel: 'smug' }); o.look(v([0, 6, 20]))
    build(scene, tub, on(11.6, 0.4, 6.5), -0.2)
    me(on(-9.4, 1.6), ON - 0.1, { feel: 'surprised', left: [-1.5, 2.8, -0.5], does: ['open', 'rest'], look: [-1, 6, 2], tip: 0.1 })
    return lens(38, [2.6, 7, 27], [2.6, 7.4, -4])
  }),
  'hello-7b': pic([1200, 900], 0.36, EMBER, ({ scene, folk, me, turns }) => {
    const { on } = land(scene, '#7a4a62', { k: 1 }); ember(scene)
    carried(scene, folk, 'toad', 5, on(-6.2, 0.6), -Math.PI / 2 - 0.5, 1.1, table)
    me(on(-1.9, 2.8), ON - 0.1, { feel: 'curious', look: [2, 7, 1], tip: 0.1 })
    for (const [k, seed, x, z, size] of [['mono', 3, 1.6, 1, 1.1], ['lobster', 5, 6.2, -0.6, 1.05], ['chins', 3, 9.6, 1, 1.05], ['wader', 9, 13, -1, 1]] as const) { const o = folk.add(k, seed, on(x, z), Math.PI / 2 + 0.6, { size, feel: 'happy', talk: true }); o.look(v([-8, 5, 6])); const f = cheer(o, [1, -1], 2.2); turns(() => f()) }
    return lens(41, [-0.6, 6, 22], [-0.6, 5.7, -2])
  }),
  'hello-7c': pic([800, 1200], 0.21, EMBER, ({ scene, me }) => {
    const { on } = land(scene, '#7a4a62', { k: 1 }); ember(scene, -10)
    const p = me(on(0, 0.4), Math.PI + 0.42, { cap: true, left: [-1.02, 3.35, -0.62], right: [1.02, 3.35, -0.62], does: ['rest', 'rest'], holds: [['hold', [0, 1, 0]], ['hold', [0, 1, 0]]], palm: [[0.9, 0, 0.45], [-0.9, 0, 0.45]], look: [1, 2, 20] })
    build(p.root, (m) => { chair(m, 3.78, 1.02) })
    cat(p.root, [0, 6.25, 0.1], 0.5)
    return lens(30, [0, 5.2, 19], [0.1, 5.1, 0])
  }),
  'hello-7d': pic([1100, 1000], 0.3, EMBER, ({ scene, me, also, turns }) => {
    const { on } = land(scene, '#7a4a62', { k: 3 }); ember(scene)
    build(scene, (m) => { m.box(9, 0, -8, 24, 20, 10, '#8a5a78', true); m.box(5.6, 4.2, -2.9, 8.4, 8.2, 0.5, '#e8c8b0', true).box(5.6, 4.8, -2.75, 7.2, 7, 0.4, '#3a1f3a', true).box(5.6, 3.7, -2.0, 9.4, 0.6, 2.2, '#e8c8b0', true); for (const k of [-1, 1]) m.box(5.6 + k * 6, 4.2, -2.8, 3.2, 8.2, 0.4, '#5a3a5a', true) }, on(0, 0, -0.4))
    const at = on(4.6, -1.6, 4.3)
    build(scene, (m) => { m.can(0, 0, 0, 0.9, 0.35, INK, 0.9, 16).can(0, 0.35, 0, 0.62, 1.7, '#ffe08a', 0.62, 16).can(0, 2.05, 0, 0.86, 0.3, INK, 0.5, 16).arch(0, 2.55, 0, 0.5, 0.1, INK, 0, 1); m.glow(0, 1.15, 0, 0.5, '#fff6c8', 1.4) }, at)
    turns(halo(scene, [at[0], at[1] + 1.2, at[2] - 0.7], 3.6, '#ffc860', 0.4))
    also(grab(scene, { pose: 'hold', on: [at[0], at[1] + 3.0, at[2]], along: [-1, 0, 0], palm: [0, 0.1, 1], side: 1, from: [at[0] + 4.6, at[1] + 10.6, at[2] + 1.2], size: 0.95, colors: ['#8fc0a0', '#e0a040', '#c07a2a'] }))
    me(on(-4.4, 1.6), -Math.PI / 2 - 0.42, { feel: 'curious', look: [4.6, 6, -1.6], tip: 0.16, left: [-1.4, 1.7, -0.9] })
    return lens(41, [0, 5.6, 19], [-0.2, 5.4, -2])
  }),
  'hello-7e': pic([1920, 860], 1, { ...EMBER, shade: 120 }, ({ scene, folk, me, turns }) => {
    const high = (x: number, z: number) => 1.5 * Math.sin(x / 23 + 2) * Math.cos(z / 27) + 6 * Math.sin(x / 42 + 0.4) * Math.min(1, Math.max(0, (-z - 26) / 80)) + Math.max(0, -z - 60) * 0.1
    hills(scene, '#7a4a62', high, [[-140, 8], [-50, 4], [-20, 1], [0, 0], [16, -1], [27, -8], [25, -20]], GRAVEL, 2)
    // up the steps, over the bridge, and down on the world next door, where it is morning
    const foot: V = [25, high(25, -24) - 0.3, -24]
    const next: V = [134, 78, -250]
    const up = landing(scene, foot, { to: [next[0], next[1] + 32, next[2] - 6], onto: { at: next, r: 24, by: -1 }, wide: 3.2, k: 1.05, swing: -5, steep: 0.34 })
    turns(up.glow)
    world(scene, { at: next, r: 24, sea: '#ffd98a', land: '#7cc05a', grows: 'homes' }, 4)
    ;([['beetle', 9, 0.1, wardrobe], ['goblin', 4, 0.24, bed], ['toad', 5, 0.37, stove]] as const).forEach(([k, seed, t, what]) => { const q = 0.95 * (1 - t) ** 1.2; const p = up.spot(t, 0, 0.2); const o = folk.add(k, seed, p, Math.PI * 0.25, { size: q, feel: 'happy' }); build(scene, what, [p[0], p[1] + o.high * 0.93 - (what === bed ? 0.9 : 0) * q, p[2]], 0.5).scale.setScalar(q) })
    sky(scene, (disc) => { for (let i = 4; i > 0; i--) disc(-84, 92, 52 + i * 15, '#ff6a4a', 0.12); disc(-84, 92, 52, '#c8382e'); disc(-90, 98, 42, '#d84a38'); disc(-100, 108, 9, '#a82a28'); disc(-66, 80, 6, '#a82a28'); disc(-74, 116, 4, '#a82a28') }, -404)
    house(scene, [-15.4, high(-15.4, -10) - 0.5, -10], 0.3, '#6a4260', '#4a2c48')
    turns(halo(scene, [-12.2, high(-15.4, -10) + 3.8, -3.6], 4, '#ffc860', 0.32))
    const y = (x: number) => high(x, 0) + 0.4
    const all: [string, number, number, (m: Mark) => void][] = [['mono', 3, -1.4, bed], ['goblin', 8, 8.6, stove], ['toad', 7, 18.4, table]]
    for (const [k, seed, x, what] of all) carried(scene, folk, k, seed, [x, y(x), x > 15 ? -1.2 : 0.4], -Math.PI / 2 - 0.4, 1, what)
    const p = me([-8.2, y(-8.2), 0.8], ON, { step: 0.5, left: [-1.02, 3.35, -0.62], right: [1.02, 3.35, -0.62], holds: [['hold', [0, 1, 0]], ['hold', [0, 1, 0]]], palm: [[0.9, 0, 0.45], [-0.9, 0, 0.45]], look: [30, 6, 6] })
    build(p.root, (m) => { chair(m, 3.78, 1.02) }); cat(p.root, [0, 6.25, 0.1], 0.5)
    folk.add('moth', 5, [13.6, y(13.6), 0.2], -Math.PI / 2 - 0.4, { feel: 'happy' })
    return lens(36, [4, 7.8, 31], [5, 8.6, -10])
  }, 900),
  // 8. The view
  'hello-8a': pic([1300, 900], 0.4, MARS, ({ scene, folk, me }) => { mars(scene); perch(scene, folk, me, { hold: true }); return lens(38, [0.6, 6.2, 21], [0.8, 7.4, -2]) }, 900),
  'hello-8b': pic([900, 1000], 0.26, MARS, ({ scene, folk }) => { mars(scene); stopover(scene); const o = folk.add('boulder', 7, [0, 0, 0], Math.PI + 0.4, { size: 0.9, kind: 'elder', feel: 'neutral', talk: true }); o.look(v([-20, 14, 14])); return lens(30, [-0.4, 8.6, 19], [-0.6, 7.6, 0]) }, 900),
  'hello-8c': pic([1920, 1080], 1, MARS, ({ scene, folk, me }) => { mars(scene, true); glass_view(scene, 44, 138, 82); next_door(scene, -138, 84); scope(scene, [-9.4, 0.1, -1.6], [-138, 84, -404]); build(scene, (m) => m.each(5, (_, k) => m.orb(-8.6 + k * 3.1, 9.4 + k * 5.6, -8 - k * 24, 0.3 + k * 0.72, '#e8b93f'))); perch(scene, folk, me, { back: true }); return lens(44, [0, 7.2, 30], [2.4, 13.4, -10]) }, 900),
  'hello-8d': pic([900, 1000], 0.26, MARS, ({ scene, me }) => { mars(scene); stopover(scene); build(scene, settle_, [0, 0, -1.4], Math.PI); me([0, 0, -0.4], Math.PI + 0.45, { sit: 2.9, left: [-1.5, 3.4, -0.2], right: [1.5, 3.4, -0.4], does: ['open', 'open'], palm: [[0, 0, -1], [0, 0, -1]], look: [16, 20, 12], feel: 'happy' }); return lens(32, [0, 6, 16], [0.2, 5.3, 0]) }, 900),
  'hello-8e': pic([1200, 900], 0.35, MARS, ({ scene, folk, me }) => { mars(scene); perch(scene, folk, me, { hold: true, near: true }); return lens(33, [0.6, 6.4, 20], [0.9, 6.6, -2]) }, 900),
  // 9. Wrong turn
  'hello-9a': pic([1000, 1000], 0.3, FIZZ, ({ scene, me }) => {
    const on = slope(scene, 0.42)
    fizz(scene)
    build(scene, (m) => { m.lamp(-7.6, -3, 7, '#ffe08a', true) }, on(0, 0))
    const p = me(on(1.6, 0.6), ON + 0.05, { step: 0.55, lean: 0.14, feel: 'curious', left: [-1.25, 1.75, -1.55], right: [1.25, 1.75, -1.55], holds: [['card', [0, 1, 0]], ['card', [0, 1, 0]]], to: [[0.45, 0.85, 0], [-0.45, 0.85, 0]], palm: [[0, 0.1, 1], [0, 0.1, 1]], look: [6, 6, 4], tip: 0.1 })
    chart(p.root, [0, 1.28, -1.92], 0.12)
    return lens(37, [0, 6.4, 20], [0.4, 5.8, -2])
  }),
  'hello-9b': pic([1300, 1000], 0.38, FIZZ, ({ scene, me, also }) => {
    const { on } = land(scene, '#ffd23a', { k: 2 }); fizz(scene)
    const all: [number, number, number, string, string, number][] = [[-11, -3, 1.15, '#e0407a', '#3ad0c0', 1], [-5.8, -5, 1.5, '#3a7ae0', '#ffd23a', 2], [0.6, -6, 1.2, '#8a4ae0', '#ff8a4a', 3], [6.4, -4.6, 1.6, '#e85a3a', '#8af0b0', 4], [12, -3, 1.2, '#2fa88a', '#ff8ac0', 5], [-8, 3.4, 0.8, '#ff8a3a', '#5a4ae0', 6], [9.6, 3, 0.95, '#d040c0', '#ffe04a', 7]]
    for (const [x, z, k, a, b, i] of all) also(drum(scene, on(x, z), Math.PI + (x > 0 ? 0.25 : -0.25), k, a, b, i))
    // little flags from one end to the other, and paper in the air
    build(scene, (m) => { for (const [a, b] of [[[-18, 15.4, -8], [0, 14.6, -8]], [[0, 14.6, -8], [18, 16, -8]]] as [V, V][]) { const at = (t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 1.8, a[2]]; m.each(12, (i) => m.bar(at(i / 12), at((i + 1) / 12), 0.1, INK)); m.each(12, (i) => { const [x, y, z] = at((i + 0.5) / 12); m.cut([[x - 0.6, y], [x + 0.6, y], [x, y - 1.4]], z, 0.08, ['#e0407a', '#3ad0c0', '#8a4ae0', '#ffffff'][i % 4]) }) }
      const roll = dice(6); m.each(70, (i) => m.box((roll() - 0.5) * 34, 1 + roll() * 15, -6 + roll() * 11, 0.3, 0.3, 0.06, ['#e0407a', '#3ad0c0', '#8a4ae0', '#ffffff', '#ff8a3a'][i % 5], true)) })
    const p = me(on(1.2, 2.2), ON + 0.05, { step: 0.4, feel: 'curious', left: [-1.25, 1.75, -1.55], right: [1.25, 1.75, -1.55], holds: [['card', [0, 1, 0]], ['card', [0, 1, 0]]], to: [[0.45, 0.85, 0], [-0.45, 0.85, 0]], palm: [[0, 0.1, 1], [0, 0.1, 1]], look: [5, 3, 5] })
    chart(p.root, [0, 1.28, -1.92], 0.12)
    return lens(42, [0, 6.2, 23], [0, 6.6, -4])
  }),
  'hello-9c': pic([1000, 1000], 0.28, FIZZ, ({ scene, folk, me }) => {
    washroom(scene); basin(scene, 0)
    const o = folk.add('toad', 9, [3.0, 2.0, -0.4], Math.PI + 0.55, { size: 1.2, feel: 'surprised' }); o.look(v([-3, 6, 1])); lather(scene)
    build(scene, (m) => m.orb(3.0, 7.7, -0.3, 1.6, '#ff9ac8', 0.6).can(3.0, 7.1, -0.3, 1.56, 0.4, '#ffffff', 1.6, 20))
    const p = me([-3.0, 3.6, 0], -Math.PI / 2 - 0.75, { feel: 'surprised', left: [-1.25, 2.25, -1.45], right: [1.25, 2.25, -1.45], holds: [['card', [0, 1, 0]], ['card', [0, 1, 0]]], to: [[0.45, 0.85, 0], [-0.45, 0.85, 0]], palm: [[0, 0.1, 1], [0, 0.1, 1]], look: [4, 7, 2], tip: 0.1 })
    chart(p.root, [0, 1.78, -1.82], 0.12)
    return lens(38, [0, 8, 21], [0, 5.6, 0])
  }),
  'hello-9d': pic([1100, 1000], 0.3, FIZZ, ({ scene, folk, me }) => {
    washroom(scene); basin(scene, -7)
    const o = folk.add('toad', 9, [-6.4, 2.0, -0.4], Math.PI + 0.95, { size: 1.2, feel: 'curious' }); o.look(v([6, 4, 3])); lather(scene, -7)
    build(scene, (m) => { m.orb(-6.4, 7.7, -0.3, 1.6, '#ff9ac8', 0.6).can(-6.4, 7.1, -0.3, 1.56, 0.4, '#ffffff', 1.6, 20); m.each(5, (i) => m.can(-1.0 + i * 1.05, 0.02, 3.6 + (i % 2) * 0.9, 0.5, 0.03, '#8ad4ec', 0.5, 16)) })
    const p = me([4.6, 0, 3.0], ON - 0.1, { step: 0.5, feel: 'happy', cap: true, left: [-0.8, 1.5, -1.45], right: [0.85, 1.45, -1.45], does: ['rest', 'rest'], look: [14, 5, 10] })
    towel(p.root)
    return lens(38, [0, 6.4, 22], [0, 5.3, 0])
  }),
  'hello-9e': pic([1500, 900], 0.45, { ...FIZZ, sky: ['#ff7ab8', '#ff7ab8'] }, ({ scene, folk, me, also }) => {
    boards(scene, '#5a4ab8', '#5242a8')
    build(scene, (m) => { m.box(0, 0, -12, 100, 40, 1, '#ff8ac0', true); m.each(24, (i) => m.box(-40 + i * 3.6, 0, -11.45, 1.4, 40, 0.1, '#ff9ecc', true)); m.box(0, 3.2, 0, 34, 0.5, 6.4, '#ffffff', true).box(0, 1.6, 3.2, 34, 2, 0.16, '#f0eaff', true); for (const x of [-14, 14]) m.box(x, 0, 0, 1, 3.2, 4, '#7a5238', true)
      for (const [x, z] of [[-12, -1.8], [-7.4, 1.4], [-2.2, -1.8], [3.6, 1.8], [8, -1.9], [13, 1.2]] as const) m.can(x, 3.7, z, 1.3, 0.14, '#e8f4ff', 1.5, 26).orb(x, 4.0, z, 0.66, ['#ff8a3a', '#7ad050', '#e0407a'][Math.abs(Math.round(x)) % 3], 0.6)
      for (const [x, z] of [[-9.8, -1], [0.2, 1.7], [5.8, -1.6]] as const) m.can(x, 3.7, z, 0.32, 1.1, '#5ad0c8', 0.5, 14)
      m.can(-4.8, 3.7, -1.6, 0.5, 2.8, '#ffd23a', 0.4, 12).glow(-4.8, 6.9, -1.6, 0.34, '#ffe9a0', 1.6).can(10.4, 3.7, 0, 0.5, 2.8, '#ffd23a', 0.4, 12).glow(10.4, 6.9, 0, 0.34, '#ffe9a0', 1.6)
      // the pepper stands by itself
      m.can(4.5, 3.7, 0.9, 0.36, 0.95, '#3a3446', 0.26, 14).orb(4.5, 4.75, 0.9, 0.28, '#c3ccd4', 0.7) })
    for (const [k, seed, x, size, y] of [['elf', 6, -12, 1.05, 0.6], ['jaw', 4, -6.8, 1.05, 0.6], ['mantis', 6, -1.4, 1, 0.6], ['toad', 11, 8.2, 1.1, 1], ['lopside', 5, 13.4, 1.1, 0.6]] as const) folk.add(k, seed, [x, y, -5], Math.PI, { size, feel: k === 'toad' ? 'curious' : 'surprised' }).look(v([1.6, 6.4, 0.6]))
    const p = me([1.6, 3.72, 0.3], ON + 0.05, { step: 0.22, feel: 'happy', left: [-1.5, 1.9, -0.3], right: [1.5, 1.9, -0.3], does: ['open', 'open'], palm: [[0, -1, 0], [0, -1, 0]], to: [[-0.8, 0.3, -0.3], [0.8, 0.3, -0.3]], look: [10, 5, 6] })
    towel(p.root)
    // and somebody holds up the salt
    also(build(scene, (m) => m.can(5.0, 7.0, 2.6, 0.36, 0.95, '#f4f8ff', 0.26, 14).orb(5.0, 8.05, 2.6, 0.28, '#c3ccd4', 0.7)), grab(scene, { pose: 'hold', on: [5.0, 7.4, 2.6], along: [0.05, 1, 0], palm: [0.1, 0, 1], side: 1, from: [9.6, 6.2, 1.8], size: 0.95, colors: ['#7ac8a0', '#e8a83a', '#c07a2a'] }))
    return lens(33, [1, 8.2, 25], [1, 6.6, 0])
  }),
  'hello-9f': pic([1300, 1000], 0.38, { ...FIZZ, sky: ['#2f3a9a', '#4a4ab4', '#7a5cc4', '#c070c0', '#ff9ab0', '#ffd08a'], stars: 40, power: 0.75 }, ({ scene, me, turns }) => {
    const on = slope(scene, 0.42)
    fizz(scene, true)
    build(scene, (m) => { m.lamp(-7.6, -3, 7, '#ffe08a', true) }, on(0, 0))
    // the next inn, and its lamp
    hostel(scene, on(17, -27, -0.8), -0.5, { k: 0.62 })
    for (const [x, z, k] of [[9.4, -15, 0.95]] as const) { const a = on(x, z, -0.4); build(scene, (m) => m.lamp(0, 0, 9, '#ffe08a', true), a).scale.setScalar(k); turns(halo(scene, [a[0], a[1] + 10.6, a[2] - 1.8], 5, '#ffe08a', 0.32)) }
    const p = me(on(-2.6, 0.8), ON, { step: 0.5, feel: 'smug', look: [10, 9, 2], left: [-1.4, 1.35, -0.6], right: [1.2, 1.2, -1.3], does: ['rest', 'rest'] })
    towel(p.root, true)
    return lens(40, [0, 6.4, 20], [0.8, 5.8, -2])
  }),
  // 10. Rain
  'hello-10a': pic([1700, 900], 0.55, WET, ({ scene, me }) => { const on = wet(scene, 3); leaf(scene, on(1, -1)); damp(me, on, -2.2, 'curious'); return lens(38, [0, 6.6, 26], [0, 5.9, -3]) }),
  'hello-10b': pic([1100, 1000], 0.3, WET, ({ scene, folk, me }) => { const on = wet(scene, 4); leaf(scene, on(1, -1)); damp(me, on, -3.6, 'happy'); sitters(folk, on, FRIENDS.slice(0, 5), 'neutral'); return lens(39, [0.6, 5.6, 22], [0.8, 4.9, -2]) }),
  'hello-10c': pic([1200, 900], 0.32, WET, ({ scene, folk, me }) => { const on = wet(scene, 5); leaf(scene, on(1, -1)); damp(me, on, -3.6, 'curious', [2, 4, 2]); sitters(folk, on, FRIENDS.slice(0, 5), 'curious'); tune(scene, [-3.0, 6.7, 2.4], 1); return lens(35, [0.4, 5.2, 21.5], [0.6, 4.7, -2]) }),
  'hello-10d': pic([1700, 1000], 0.55, WET, ({ scene, folk, me, turns, also }) => {
    const on = wet(scene, 6); leaf(scene, on(1, -1), 0.9)
    damp(me, on, -3.6, 'happy', [0, 5, 20], true)
    for (const o of sitters(folk, on, FRIENDS, 'happy', true)) { const f = cheer(o, [1, -1], 1.9); turns(() => f()) }
    // pots, and what one bangs them with
    also(build(scene, (m) => { for (const [x, z, c] of [[-6.4, 4.4, '#e0503f'], [2.4, 4.8, '#4a8ac0'], [8.2, 4.2, '#e8b84a']] as const) { const y = on(x, z)[1]; m.can(x, y, z, 0.95, 1.2, c, 1.1, 20).can(x, y + 1.2, z, 1.2, 0.14, INK, 1.2, 20).bar([x + 1.1, y + 0.9, z], [x + 2.2, y + 1.1, z], 0.2, INK).bar([x - 0.3, y + 1.4, z + 0.2], [x - 1.5, y + 3.2, z + 0.4], 0.16, WOOD).orb(x - 0.3, y + 1.5, z + 0.2, 0.3, WOOD) } }))
    tune(scene, [-9.6, 10.4, 3], 1.1); tune(scene, [2.6, 11.8, 3], 1.1)
    return lens(41, [0, 6.8, 25], [0, 7.2, -3])
  }),
  'hello-10e': pic([1100, 1000], 0.3, CLEAR, ({ scene, folk, me, turns }) => {
    const on = wet(scene, 7, false); bow(scene); leaf(scene, on(1, -1), 0.5)
    damp(me, on, -3.6, 'happy', [0, 5, 20], true)
    for (const o of sitters(folk, on, FRIENDS, 'happy', true)) { const f = cheer(o, [1, -1], 1.7); turns(() => f()) }
    tune(scene, [-6, 10.6, 3], 1.1)
    return lens(46, [0, 7.4, 31], [0, 11.4, -3])
  }),
  'hello-10f': pic([1700, 900], 0.62, CLEAR, ({ scene, folk, me, turns }) => {
    const on = wet(scene, 8, false); bow(scene, -30)
    FRIENDS.forEach(([k, seed, , , size], i) => { const x = i < 5 ? -12.2 + i * 2.5 : 2.7 + (i - 5) * 2.2; const o = folk.add(k, seed, on(x, -1 - (i % 2) * 2.4, i % 2 ? 0.5 : 0), Math.PI + (x > 0 ? 0.2 : -0.2), { size, feel: 'happy', talk: i % 3 === 0 }); const f = cheer(o, [i % 2 ? 1 : -1], 2.5); turns(() => f()) })
    me(on(0.2, 2.2), ON - 0.75, { step: 0.4, left: [-1.5, 3.2, -0.3], does: ['open', 'rest'], palm: [[0, 0, -1], null], look: [0, 5, 20] })
    return lens(36, [0, 6.2, 25], [0, 6.2, -4])
  }),
  // 11. Nearly there
  'hello-11a': pic([900, 1100], 0.19, meadow, ({ scene, on, me, turns }) => {
    marker(scene, 'NETHERING', on(-3.6, -3.4, -0.1), 0.12); birch(scene, on(13, -34, -0.3), 1.05)
    turns(landing(scene, on(-12, -30, -0.3), { to: [-60, 190, -330], wide: 3, swing: -8, steep: 0.38 }).glow)
    blossoms(scene, 9, (x, z) => Math.abs(z) > 3.2 && Math.hypot(x + 3.6, z + 3.4) > 2.6 && Math.hypot(x + 12, z + 30) > 9)
    fair(scene)
    me(on(1.4, 0.6), ON, { step: 0.5, look: [20, 9, -10] })
    return lens(39, [0.2, 5, 17.6], [0.5, 4.9, -4])
  }),
  'hello-11b': pic([1300, 1000], 0.33, meadow, ({ scene, on, me, also }) => {
    fair(scene)
    build(scene, (m) => cottage(m, '#fff0d8', '#d8604a'), on(-10, -12, -0.3), 0.25); fence(scene, on(-16, -4.4, -0.1), 11)
    blossoms(scene, 21, (x, z) => x > 2 && Math.abs(z) > 3)
    also(dog(scene, on(-1.6, 0.9), -Math.PI / 2 - 0.35))
    me(on(4.0, 0.7), ON - 0.75, { step: 0.4, feel: 'happy', look: [-2, 1.5, 3], left: [-1.4, 1.5, -0.6], right: [1.5, 1.5, -0.5] })
    return lens(38, [-1.4, 5, 18.6], [-1.2, 4.4, -4])
  }),
  'hello-11c': pic([1500, 960], 0.42, meadow, ({ scene, on, me, folk, also }) => {
    fair(scene)
    build(scene, (m) => m.box(0, 0.05, 0, 3, 0.1, 16, '#5ab4d8', true), on(0, 0, -0.2))
    build(scene, (m) => { m.each(5, (i) => m.box(-1.9 + i * 0.95, 0.35 + Math.sin((i / 4) * Math.PI) * 0.45, 0, 0.9, 0.24, 3, WOOD, true)); for (const z of [-1.4, 1.4]) m.bar([-2, 1.6, z], [2, 1.6, z], 0.2, RED).bar([-2, 0.3, z], [-2, 1.7, z], 0.22, RED).bar([2, 0.3, z], [2, 1.7, z], 0.22, RED) }, on(0, 0, -0.1))
    build(scene, (m) => { for (const x of [-6, 6]) m.box(x, 0, 0, 0.9, 9, 0.9, DARKWOOD, true); m.box(0, 6.4, 0.3, 17, 5, 0.5, '#3a6aa8', true).box(0, 6.8, 0.5, 16.2, 4.2, 0.3, '#4a80c0', true).word('OUR BRIDGE', 0, 8.9, 0.8, 3.7, WHITE) }, on(0, -7, -0.2))
    for (const [k, seed, x, z, t, kind] of [['beetle', 4, 5.4, -1, 0.75, 'adult'], ['wader', 9, 8.2, -2.4, 0.65, 'adult'], ['lopside', 5, 4.6, 2.6, 0.3, 'child'], ['mantis', 4, 10.8, -0.6, 0.6, 'adult'], ['lizard', 7, 7.6, 2.2, 0.4, 'child']] as const) folk.add(k, seed, on(x, z), Math.PI / 2 + t, { feel: k === 'beetle' ? 'smug' : 'happy', kind }).look(v([-5, 3, 1]))
    also(dog(scene, on(-9.8, 0.6), -Math.PI / 2 - 0.25, { sit: true }))
    me(on(-5.2, 1.2), ON + 0.05, { feel: 'surprised', left: [-1.5, 3.0, -0.6], right: [1.5, 2.9, -0.7], does: ['open', 'open'], palm: [[0.4, 0.2, -0.8], [-0.4, 0.2, -0.8]], look: [0, 6, -3], tip: 0.14 })
    return lens(40, [0.4, 5.6, 21], [0.4, 5.3, -4])
  }),
  'hello-11d': pic([1300, 1000], 0.36, meadow, ({ scene, on, me, folk, also }) => {
    fair(scene)
    for (const [x, z, c, r, t] of [[-24, -16, '#ffe0b0', '#d8604a', 0.4], [23, -17, '#d8ecf0', '#4a8ab8', -0.4], [-12, -32, '#fbd0c0', '#5a9a6a', 0.1], [13, -33, '#fff0c0', '#b8604a', -0.1], [34, -4, '#e8d8f0', '#7a5a9a', -0.9]] as const) build(scene, (m) => cottage(m, c, r), on(x, z, -0.3), t)
    also(build(scene, (m) => {
      for (const k of [-1, 1]) m.box(k * 10.4, 0, 0, 1.8, 22, 1.8, WOOD, true).bar([k * 10.4, 15, 0], [k * 5, 21.4, 0], 1.1, WOOD)
      m.box(0, 21.4, 0, 26, 1.9, 2.4, WOOD, true).can(0, 8.6, 0, 8.4, 1.3, '#f2b83a', 7.8, 34).can(0, 9.9, 0, 7.6, 4.2, '#f2b83a', 5.6, 34).can(0, 14.1, 0, 5.6, 4.6, '#f2b83a', 4, 34).orb(0, 18.6, 0, 4, '#f2b83a', 0.5).can(0, 11.4, 0, 7.02, 0.6, '#d8962a', 6.72, 34).can(0, 20, 0, 0.8, 1.6, '#d8962a', 0.8)
      m.can(0, 6.8, 0, 1.5, 2.6, '#8a5a2a', 0.8).bar([0, 8.7, 5.2], [0, 4.4, 5.4], 0.24, CREAM)
    }, on(0, -10, -0.3), 0.04))
    folk.add('burrower', 12, on(0, -4.2, 1.3), 0.4, { feel: 'happy' })
    folk.add('grazer', 5, on(10.4, -3.4), Math.PI + 0.9, { feel: 'bored' }); folk.add('chins', 3, on(6.2, 0.4), Math.PI - 0.5, { feel: 'neutral' }); folk.add('goblin', 8, on(-12, -2.6), Math.PI - 0.8, { feel: 'bored' })
    also(dog(scene, on(-10.4, 4.2), -Math.PI / 2 - 0.2))
    me(on(-5.4, 4.2), Math.PI + 0.3, { left: [-1.5, 3.1, -0.3], does: ['open', 'rest'], palm: [[0.2, 0, -1], null], feel: 'happy', look: [2, 8, 20], tip: 0.1 })
    return lens(46, [0, 6, 25], [0, 10.4, -6])
  }),
  'hello-11e': pic([1200, 1000], 0.3, meadow, ({ scene, on, me, folk, also }) => {
    fair(scene)
    for (const [x, z, k] of [[-9, -9, 1], [5, -10, 1.15], [17, -14, 1.1], [-20, -18, 1.1], [-3, -25, 1.2]] as const) { const at = on(x, z, -0.2); build(scene, (m) => { m.can(0, 0, 0, 0.7, 5, DARKWOOD, 0.55, 9); m.each(11, (i) => { const a = i * 2.4; m.orb(Math.cos(a) * 3.4, 6.4 + (i % 4) * 1.1, 2.6 + Math.sin(a) * 1.2, 0.42, RED) }) }, at).scale.setScalar(k); puff(scene, at, [[0, 8, 0, 4.2, '#5aa84a'], [2.4, 7, 1.4, 2.4, '#6cba56'], [-2.3, 7.2, 1, 2.3, '#6cba56']], k) }
    build(scene, (m) => { for (const x of [-0.8, 0.8]) m.bar([x, 0, 0], [x * 0.7, 8.4, -3], 0.26, WOOD); m.each(7, (i) => m.bar([-0.78 + i * 0.015, 1 + i, -0.4 - i * 0.36], [0.78 - i * 0.015, 1 + i, -0.4 - i * 0.36], 0.18, WOOD)) }, on(2.6, -5))
    folk.add('pouch', 6, on(2.6, -5.8, 3.4), 0.15, { feel: 'busy' })
    me(on(-1.8, 1.4), ON, { step: 0.5, look: [20, 5, 8] })
    // it has just gone in among the letters, and one more is on its way out of the tree
    const apple = (at: V) => build(scene, (m) => m.orb(0, 0, 0, 0.42, RED).bar([0, 0.3, 0], [0.1, 0.62, 0], 0.09, DARKWOOD), at)
    also(apple(on(-3.7, 0.9, 5.0)))
    for (const [x, y, a] of [[-3.75, 5.9, 0.1], [-3.3, 5.75, -0.2], [-4.15, 5.72, 0.35]] as const) build(scene, (m) => m.bar([x, y, 0], [x + Math.sin(-a) * 0.7, y + 0.8, 0], 0.09, WHITE), on(0, 1, 0))
    also(dog(scene, on(-8.0, 0.6), -Math.PI / 2 - 0.25))
    return lens(41, [-1.2, 5.4, 18], [-1.2, 5.2, -4])
  }),
  'hello-11f': pic([1500, 1000], 0.4, meadow, ({ scene, on, me, also }) => {
    fair(scene)
    marker(scene, 'LOWER TURNING', on(3.0, -3.4, -0.1), -0.12); birch(scene, on(-26, -46, -0.3), 1)
    blossoms(scene, 5, (x, z) => Math.abs(z) > 3.2 && Math.hypot(x - 3, z + 3.4) > 2.6)
    also(dog(scene, on(0.2, 0.7), -Math.PI / 2 - 0.4, { sit: true }))
    me(on(7.4, 0.5), Math.PI - 0.55, { side: -1, right: [1.5, 3.1, -0.3], does: ['rest', 'open'], palm: [null, [0, 0, -1]], look: [0, 2, 3], step: 0.35 })
    return lens(39, [2.2, 5, 18.6], [2.4, 4.8, -4])
  }),
  // 12. Somebody's in
  'hello-12a': pic([1500, 950], 0.42, meadow, ({ scene, on, me }) => {
    fair(scene)
    blossoms(scene, 17, (x, z) => Math.abs(z) > 3.4 && (x < -6 || z > 3))
    build(scene, (m) => {
      m.box(5, 0, -7, 24, 12.6, 12, '#ffd98f', true).cut([[-9.4, 12.6], [19.4, 12.6], [14.4, 22], [-4.4, 22]], -7, 13.6, '#d8604a').box(12.6, 18, -9, 2.4, 8, 2.4, '#a86a5a', true).box(5, 0, -0.9, 24.2, 1, 0.3, '#c98a4e', true)
      m.box(1.6, 0, -0.9, 6, 10, 0.5, DARKWOOD, true).box(1.6, 0, -0.6, 5, 9.2, 0.4, '#4a8ab8', true).box(1.6, 1, -0.35, 3.5, 3, 0.2, '#6aa6cc', true).box(1.6, 5.2, -0.35, 3.5, 3, 0.2, '#6aa6cc', true).orb(3.5, 4.6, -0.1, 0.32, '#f2c84a').box(-0.7, 7.4, -0.3, 1.4, 0.4, 0.3, INK, true).bar([-0.9, 1.9, -0.25], [0.3, 1.3, -0.25], 0.42, INK)
      m.box(11, 3.8, -0.9, 7.6, 6.6, 0.5, WHITE, true).shine(11, 4.3, -0.7, 6.6, 5.6, 0.3, '#ffe08a').box(11, 4.3, -0.45, 0.3, 5.6, 0.3, WHITE, true).box(11, 7, -0.45, 6.6, 0.3, 0.3, WHITE, true).box(11, 3.4, -0.4, 8.4, 0.5, 1.6, WHITE, true)
      for (const x of [8.6, 10, 12, 13.4]) m.orb(x, 4.3, 0, 0.6, x > 11 ? '#ff7a9a' : '#ffd23a', 0.9)
      m.box(1.6, 0, 1.2, 6.4, 0.5, 3.4, STONE, true)
    }, on(1, -5, -0.2), -0.12)
    me(on(-3.8, 0.9), ON + 0.25, { left: [-1.45, 3.1, -0.6], does: ['open', 'rest'], look: [3, 7, -5], tip: 0.1 })
    return lens(40, [1.6, 5.8, 22], [2, 6.6, -4])
  }),
  'hello-12b': pic([1300, 1000], 0.36, () => kitchen({ sun: 0 }), ({ scene, me, also }) => {
    counted(scene)
    prices(scene, [3.5, 7.9, -7.8])
    build(scene, (m) => m.can(-10.6, 0, -0.6, 1.3, 2.3, '#a8683a', 1.5, 18))
    // in their hands still, and in hers already
    me([-10.6, 2.3, -0.6], -Math.PI / 2 - 0.42, { box: [0, 1.96, -2.2], boxTurn: 1.5, left: [-0.6, 1.76, -1.55], right: [0.6, 1.76, -1.55], does: ['open', 'open'], to: [[0.4, 0.08, -0.9], [-0.4, 0.08, -0.9]], palm: [[0.1, 1, 0], [-0.1, 1, 0]], look: [-3, 9.5, 5], feel: 'happy' })
    build(scene, (m) => { bowlful(m, -2.4, 3.7, -2.6); m.orb(-4.8, 4.1, -2.6, 1.1, '#f4e0b8', 0.5).box(-1.4, 3.7, 0, 2.2, 0.12, 1.6, '#f8ecd4', true) })
    also(hand(scene, { pose: 'open', at: [-6.3, 4.75, -0.75], to: [-1, -0.12, 0.45], palm: [0.25, 0.3, 0.92], side: 1, from: [5.2, 9.6, -0.6], size: 1.15, colors: HERS_ }), hand(scene, { pose: 'open', at: [-6.2, 4.25, 1.75], to: [-1, 0.06, -0.36], palm: [-0.2, 0.55, -0.8], side: -1, from: [0.8, 5.9, 4.4], size: 1.15, colors: HERS_ }))
    return lens(37, [-5.2, 7.4, 18], [-5.2, 5.9, -2])
  }),
  'hello-12c': pic([1300, 1000], 0.36, () => kitchen({ sun: null }), ({ scene, me, also, turns }) => {
    counted(scene)
    build(scene, (m) => m.can(-7.6, 0, -4.9, 1.3, 2.4, '#a8683a', 1.5, 18))
    me([-7.6, 2.75, -4.7], Math.PI + 0.35, { box: 'none', bag: false, feel: 'surprised', look: [-4.6, 4.9, 0.4], left: [-1.5, 2.9, -0.5], right: [1.5, 2.8, -0.5], does: ['open', 'open'], palm: [[0.3, 0, -1], [-0.3, 0, -1]], tip: 0.2 })
    // the paper, open, with the string beside it
    build(scene, (m) => { for (const [a, b, c, d] of [[[-6.7, 3.74, -0.6], [-2.6, 3.74, -0.7], [-2.7, 3.74, 1.0], [-6.5, 3.74, 0.95]], [[-6.7, 3.75, -0.6], [-6.5, 3.75, 0.95], [-7.4, 4.3, 0.8], [-7.6, 4.2, -0.5]], [[-2.6, 3.75, -0.7], [-1.8, 4.3, -0.6], [-1.9, 4.2, 0.9], [-2.7, 3.75, 1.0]]] as [V, V, V, V][]) m.slab([a, b, c, d], 0.05, KRAFT) })
    soft(scene, (c) => c.add(worm([[-8.4, 3.78, 0.2], [-7.8, 3.78, 0.8], [-8.6, 3.78, 1.0], [-7.6, 3.78, 0.4], [-7.0, 3.8, 1.0]], [0.06, 0.06], { sides: 7, steps: 40 }), paint(CORD)))
    // it has just come apart: one half lies in each hand, and their straight sides look at each other
    halves(scene, [-4.6, 4.5, 0.9], 0.62, 0.9)
    build(scene, (m) => { for (const [x, y, a, l] of [[-4.6, 6.3, 0, 0.8], [-4.95, 6.05, 0.35, 0.6], [-4.25, 6.05, -0.35, 0.6]] as const) m.bar([x, y, 1], [x - Math.sin(a) * l, y + Math.cos(a) * l, 1], 0.1, WHITE) })
    also(hand(scene, { pose: 'open', at: [-2.95, 4.45, 1.5], to: [-0.72, -0.2, -0.66], palm: [-0.42, 0.9, 0.12], side: 1, from: [1.0, 4.2, 5.4], size: 1.25, colors: HERS_ }), hand(scene, { pose: 'open', at: [-6.3, 4.45, 1.5], to: [0.72, -0.2, -0.66], palm: [0.42, 0.9, 0.12], side: -1, from: [-10.2, 4.2, 5.4], size: 1.25, colors: HERS_ }))
    for (const x of [-5.5, -3.7]) turns(halo(scene, [x, 5.0, -0.7], 2.1, '#6ab8ff', 0.36))
    const shine = new T.PointLight('#4aa0ff', 34, 14, 1.3); shine.position.set(-4.6, 6.4, 0.2); scene.add(shine)
    return lens(35, [-4.6, 8.4, 14.4], [-5.0, 5.0, -1.2])
  }),
  'hello-12d': pic([1100, 1000], 0.3, () => kitchen({ sun: null }), ({ scene, me, also, turns }) => {
    counted(scene)
    halves(scene, [-8.0, 4.05, -7.1], 0.5, 0.42)
    turns(halo(scene, [-8.0, 4.7, -7.2], 1.5, '#6ab8ff', 0.4))
    also(hand(scene, { pose: 'rest', at: [-5.55, 4.95, -6.2], to: [-0.85, -0.42, -0.3], palm: [-0.35, -0.8, -0.35], side: 1, from: [-1.9, 7.0, -3.6], size: 1.1, colors: HERS_ }))
    build(scene, (m) => m.can(-11.4, 0, -5.4, 1.3, 1.6, '#a8683a', 1.5, 18))
    me([-11.4, 1.6, -5.4], -Math.PI / 2 - 0.62, { box: 'none', left: [-0.8, 0.95, -1.5], right: [0.8, 0.95, -1.5], does: ['open', 'open'], to: [[0.4, 0.5, -0.6], [-0.4, 0.5, -0.6]], palm: [[0.5, 0.3, 0.8], [-0.5, 0.3, 0.8]], feel: 'curious', look: [-7.4, 4.8, -5.4], tip: 0.14 })
    return lens(35, [-6.8, 6.6, 10], [-8.5, 5.2, -7])
  }),
  'hello-12e': pic([1300, 1000], 0.36, () => kitchen({ sun: null, clock: 0.2, air: LAMPLIGHT, pane: '#3a3f8a' }), ({ scene, me, also, turns }) => {
    counted(scene, 0.2)
    build(scene, (m) => m.can(-10.7, 0, -0.4, 1.4, 2.3, '#a8683a', 1.6, 18))
    halves(scene, [-8.0, 4.05, -7.1], 0.5, 0.42); turns(halo(scene, [-8.0, 4.7, -7.2], 1.5, '#6ab8ff', 0.4))
    const p = me([-10.7, 0, -0.4], ON - 0.2, { sit: 2.95, cap: false, bag: false, boots: false, asleep: true, lean: 0.12, box: 'none', feel: 'happy', left: [-0.85, 0.72, -1.25], right: [0.85, 0.72, -1.25], does: ['rest', 'rest'], to: [[0.75, -0.1, -0.6], [-0.75, -0.1, -0.6]], palm: [[0, -1, 0], [0, -1, 0]] })
    cover(p.root)
    big_bowl(scene, [-5.9, 3.7, 0.0], 0.62); turns(steam(scene, [-5.9, 4.5, 0], 0.7, '#fff6e4'))
    build(scene, (m) => { m.orb(-3.9, 4.12, 0.5, 0.46, RED).bar([-3.9, 4.5, 0.5], [-3.8, 4.86, 0.5], 0.09, DARKWOOD)
      for (const [x, z] of [[-8.2, 3.6], [-6.7, 4.1]] as const) m.can(x, 0.3, z + 0.1, 0.5, 1.1, BOOT, 0.62, 16).orb(x, 0.4, z + 0.5, 0.62, BOOT, 0.62, 1.4).can(x, 1.36, z + 0.1, 0.66, 0.2, '#256f78', 0.66, 16) })
    capped(scene, [-3.6, 4.0, -2.4], -0.1)
    also(hand(scene, { pose: 'rest', at: [-12.75, 5.75, 0.75], to: [0.75, -0.62, 0.15], palm: [-0.55, -0.7, -0.25], side: 1, from: [-17.6, 9.4, 1.6], size: 1.05, colors: HERS_ }))
    return lens(37, [-7.6, 6.6, 17.4], [-7.8, 4.7, -1])
  }),
  'hello-12f': pic([1920, 1080], 1, { ...OPEN, sky: ['#080a2c', '#0e1140', '#151a56', '#20286c', '#3c3a8c', '#6a5cae'], sun: '#a9b8ff', way: [0.4, 0.6, 0.5], power: 0.6, over: '#9aa6ff', under: '#4a4084', much: 0.7 }, ({ scene, turns }) => {
    const high = (x: number, z: number) => 4 * Math.sin(x / 34 + 0.5) * Math.cos(z / 44) - Math.max(0, -z - 46) * 0.5 - 9
    hills(scene, '#4a62a0', high, [[4, 10], [2, -14], [-9, -30], [-13, -41]], GRAVEL, 1.7)
    // at the end of her garden are the steps, and from there it goes up, and on, and on
    const foot: V = [-15, high(-15, -47) - 0.2, -47]
    steps(scene, foot, 4.6)
    const { glow } = crossing(scene, [[-14.4, foot[1] + STEP + 0.1, -44], [-15.4, foot[1] + STEP + 0.4, -50], [-19, -8, -68]], [
      { at: [30, 26, -200], r: 22, sea: '#6a4fc0', land: '#c48ae0', grows: 'homes', ring: '#ffd98a' },
      { at: [-70, 50, -330], r: 32, sea: '#1c7488', land: '#5ac0a0', grows: 'homes' },
      { at: [96, 104, -470], r: 36, sea: '#a8483a', land: '#f0a05a', grows: 'homes' },
      { at: [-40, 190, -640], r: 32, sea: '#3f66c8', land: '#e8ecff', grows: 'homes' },
    ], { wide: 2.2 })
    turns(glow)
    for (const [x, z, t] of [[-34, -40, 0.4], [18, -42, -0.2]] as const) house(scene, [x, high(x, z) - 0.6, z], t)
    // the window that all of it is seen from, and what stands on its sill
    build(scene, (m) => { const [F, D, W] = ['#9a88b8', '#6a5a8a', '#4e4478']; m.box(-9.4, -6, -8, 1.2, 20, 1, F, true).box(9.4, -6, -8, 1.2, 20, 1, F, true).box(0, 9.6, -8, 20, 1.2, 1, F, true).box(0, -2.6, -7.4, 21, 0.8, 2.8, F, true).box(0, -3.4, -7.8, 21, 0.8, 2, D, true).box(-15.4, -6, -8, 11, 24, 0.8, W, true).box(15.4, -6, -8, 11, 24, 0.8, W, true).box(0, 10.8, -8, 44, 6, 0.8, W, true).box(0, -10, -8, 44, 7, 0.8, W, true)
      m.can(6.6, -1.8, -7.0, 0.7, 1.3, '#d86a3a', 0.9, 16).orb(6.6, 0.1, -7.0, 1.1, '#4a8a5a', 1.05).orb(6.1, 0.8, -6.5, 0.36, '#ff8ab0').orb(7.2, 0.4, -6.2, 0.32, '#ff8ab0') })
    halves(scene, [-6.0, -1.8, -6.8], 0.86, 0.6); turns(halo(scene, [-6.2, -0.9, -7.6], 3.0, '#6ab8ff', 0.36))
    return lens(44, [0, 3.0, 8.4], [0, 2.9, -20])
  }, 1200),
  // the cover
  'hello-0': pic([1440, 1800], 0.6, OPEN, ({ scene, me, turns }) => {
    const { glow } = crossing(scene, [[-26, -12, 34], [-7, -2, 11], [0, 0, 1], [9, 0.6, -14]], [
      { at: [26, -46, -110], r: 32, sea: '#8a5ad8', land: '#e078d0', ring: '#ffd98a', grows: 'trees' },
      { at: [-46, 20, -280], r: 36, sea: '#1f8f98', land: '#7ae0b0', grows: 'spikes' },
      { at: [70, 92, -430], r: 40, sea: '#d8503a', land: '#ffb04a', grows: 'homes' },
      { at: [-50, 230, -640], r: 40, sea: '#4a78e0', land: '#f0f4ff' },
    ], { wide: 2.6 })
    turns(glow)
    me([0.2, 0.3, 1.4], Math.PI + 0.38, { step: 0.55, left: [-1.5, 3.2, -0.5], does: ['open', 'rest'], palm: [[0.2, 0, -1], null], size: 1.15, look: [6, 6, 20], tip: 0.06 })
    return lens(48, [0.5, 5.8, 19], [0.6, 6.9, -4])
  }, 1200),
}
