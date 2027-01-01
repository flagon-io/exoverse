/**
 * Those who are presumed extinct, for the cast page: kin-<id>.webp, with nothing behind them, as those of kin.ts. film.gone(id) takes one.
 * They have no body in the game, so they are made here. Nothing about them gives away who is still around: docs/story.md, "Who made the bridge".
 */
import * as T from 'three'
import { worm } from '@/engine/paint/clay'
import { dice } from '@/rules/base/rough'
import { paint } from '@/scene/people/species/kit'
import { soft } from './hands'
import { ollum } from './ollum'
import { pell, type Pell } from './pells'
import { blob } from './scenic'
import { build } from './scarf'
import type { Shot, V } from './studio'

type Lump = Parameters<Parameters<typeof soft>[1]>[0]
const [INK, CREAM] = ['#1d1836', '#fff6e0']
/** An eye that looks somewhere. lid: how much of it is covered from above, 0 to 1. */
function eye(c: Lump, [x, y, z]: V, r: number, [u, w]: [number, number], lid = 0, skin = CREAM) {
  c.add([blob(x, y, z, r)], paint('#ffffff'))
  const p = new T.Vector3(u, w, 1).normalize().multiplyScalar(r * 0.68)
  c.add([blob(x + p.x, y + p.y, z + p.z, r * 0.46)], paint(INK)).add([blob(x + p.x * 1.3 + r * 0.1, y + p.y * 1.3 + r * 0.16, z + p.z * 1.4, r * 0.13)], paint('#ffffff'))
  if (lid) c.add([new T.SphereGeometry(r * 1.12, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-1.1 + lid * 1.5).translate(x, y, z)], paint(skin))
}
/** A mouth, from one corner to the other. up: how much it smiles. */
const mouth = (c: Lump, [x, y, z]: V, wide: number, up: number, thick = 0.07) => c.add(worm([[x - wide, y + up, z - wide * 0.24], [x, y - up * 0.4, z], [x + wide, y + up, z - wide * 0.24]], [thick * 0.6, thick, thick * 0.6], { sides: 7, steps: 14 }), paint(INK))
const limb = (c: Lump, way: V[], from: number, to: number, color: string) => c.add(worm(way, way.map((_, i) => from + ((to - from) * i) / (way.length - 1)), { sides: 12, steps: 12 }), paint(color))
/** A paper bag, folded as small as it goes, by somebody who means it. */
function bag(g: T.Object3D, [x, y, z]: V, k = 1) { build(g, (m) => m.box(0, 0, 0, 1.3, 1.6, 0.34, '#d8a868', true).box(0, 0.98, 0.02, 1.36, 0.16, 0.4, '#a87844', true).box(0, 0.5, 0.02, 1.36, 0.1, 0.38, '#a87844', true), [x, y, z]).scale.setScalar(k) }

type Make = (g: T.Group) => void
/** From Mars: wide heads that throw their own shade, robes made of what there was, and they throw nothing away anymore. */
const ruddock = (skin: string, robe: [string, string, string], k: number, look: [number, number]): Make => (g) => {
  const roll = dice(Math.round(k * 77))
  soft(g, (c) => {
    c.add([new T.LatheGeometry([[0, 0], [2.0, 0.1], [2.12, 0.5], [1.7, 2.4], [1.15, 4.1], [0.6, 4.7], [0, 4.8]].map(([a, b]) => new T.Vector2(a, b)), 34)], paint(robe[0]))
    // the patches, sewn on with a good deal of care
    for (let i = 0; i < 9; i++) { const a = -1.15 + (i % 3) * 1.1 + roll() * 0.3; const y = 0.75 + Math.floor(i / 3) * 1.15; const r = 2.3 - y * 0.27; c.add([new T.BoxGeometry(0.78 + roll() * 0.25, 0.72, 0.2).rotateZ((roll() - 0.5) * 0.4).rotateX(-0.24).translate(0, y, r).rotateY(a)], paint(robe[1 + (i % 2)])) }
    for (const s of [-1, 1]) c.add([blob(s * 0.85, 0.12, 1.5, 0.62, 0.5, 1.25)], paint(skin))
    c.add([blob(0, 5.35, 0, 1.22, 0.9)], paint(skin))
    // the brim, and what grows on it by now
    c.add([new T.LatheGeometry([[0, 1.05], [0.9, 0.95], [1.5, 0.42], [2.25, 0.2], [2.4, 0.08], [2.2, -0.02], [1.2, 0.1], [0, 0]].map(([a, b]) => new T.Vector2(a, b)), 38).rotateX(-0.42).translate(0, 5.95, -0.25)], paint(skin))
    c.add([new T.TorusGeometry(1.42, 0.13, 8, 34).rotateX(Math.PI / 2 - 0.42).translate(0, 6.42, -0.4)], paint(robe[2]))
    for (const s of [-1, 1]) { eye(c, [s * 0.52, 5.3, 0.95], 0.42, look, 0.32, skin); limb(c, [[s * 1.1, 4.0, 0.3], [s * 1.75, 3.0, 1.0], [s * 0.75, 2.75, 1.95]], 0.34, 0.27, robe[0]); c.add([blob(s * 0.62, 2.74, 2.05, 0.36, 0.85)], paint(skin)) }
    mouth(c, [0, 4.75, 1.12], 0.36, 0.1)
  })
  bag(g, [0, 1.95, 2.35], 0.95)
}
/** They sleep. Nobody has seen one do anything else. */
const lull = (fur: string, pale: string, cap: string, k: number, nods = 0): Make => (g) => {
  const body = new T.Group(); g.add(body)
  soft(body, (c) => {
    c.add([blob(0, 2.5, 0, 2.35, 1.05, 0.9)], paint(fur)).add([blob(0, 2.25, 0.62, 1.7, 1.02, 0.95)], paint(pale)).add([blob(0, 5.2, 0.1, 1.75, 0.88, 0.95)], paint(fur)).add([blob(0, 4.85, 1.2, 0.95, 0.72, 0.6)], paint(pale))
    for (const s of [-1, 1]) {
      c.add([blob(s * 1.62, 5.9, -0.1, 0.62, 1, 0.6)], paint(fur)).add([blob(s * 1.62, 5.9, 0.22, 0.38, 1, 0.5)], paint(pale))
      c.add(worm([[s * 1.12, 5.4, 1.42], [s * 0.72, 5.22, 1.74], [s * 0.34, 5.38, 1.74]], [0.05, 0.085, 0.05], { sides: 7, steps: 10 }), paint(INK))
      c.add([blob(s * 1.15, 0.45, 1.05, 0.85, 0.62, 1.2)], paint(fur)); limb(c, [[s * 1.75, 3.7, 0.4], [s * 2.0, 2.7, 1.5], [s * 0.55, 2.45, 2.25]], 0.6, 0.48, fur); c.add([blob(s * 0.45, 2.45, 2.3, 0.5, 0.86)], paint(fur))
    }
    c.add([blob(0, 5.02, 1.82, 0.26, 0.76)], paint(INK)); mouth(c, [0, 4.62, 1.78], 0.26, 0.05, 0.05)
    // its cap goes down over one ear, and has a bobble
    c.add(worm([[-0.2, 6.35, 0.1], [0.3, 7.55, 0], [1.5, 7.9, 0.1], [2.45, 6.95, 0.4]], [1.22, 0.78, 0.42, 0.14], { sides: 18, steps: 18 }), paint(cap)).add([new T.TorusGeometry(1.22, 0.28, 10, 30).rotateX(Math.PI / 2 - 0.12).rotateZ(-0.1).translate(-0.22, 6.32, 0.12)], paint(CREAM)).add([blob(2.55, 6.6, 0.45, 0.42)], paint(CREAM))
  })
  // against whoever sits next to it
  body.rotation.z = nods
  g.scale.setScalar(k)
}
/** They are still there, all of them, and have written about it several times. */
const omitt = (coat: string, tie: string, sign: string[], look: [number, number], cross: number, skin = '#c8b0dc'): Make => (g) => {
  const high = sign.length ? 1 : 0
  soft(g, (c) => {
    // like a lamp on a post: a small coat, a long neck in a stiff collar, and a wide flat head
    for (const s of [-1, 1]) { limb(c, [[s * 0.5, 1.5, 0], [s * 0.55, 0.3, 0]], 0.26, 0.22, '#4a4464'); c.add([blob(s * 0.62, 0.18, 0.28, 0.42, 0.52, 1.5)], paint('#5a3a42')) }
    c.add([new T.LatheGeometry([[0, 1.0], [1.55, 1.05], [1.4, 2.0], [0.95, 3.2], [0.6, 3.75], [0, 3.8]].map(([a, b]) => new T.Vector2(a, b)), 28).scale(1, 1, 0.8)], paint(coat))
    c.add(worm([[0, 3.5, 0], [0, 4.4, 0.05], [0, 5.2, 0]], [0.36, 0.32, 0.36], { sides: 14, steps: 8 }), paint(skin)).add([new T.CylinderGeometry(0.62, 0.5, 0.62, 20, 1, true).translate(0, 3.95, 0)], paint('#fffdf2'))
    for (const s of [-1, 1]) c.add([new T.ConeGeometry(0.34, 0.66, 3).rotateZ(s * Math.PI / 2).translate(s * 0.34, 3.72, 0.66)], paint(tie))
    c.add([blob(0, 5.85, 0, 1.75, 0.62, 0.68)], paint(skin))
    for (const s of [-1, 1]) {
      c.add([blob(s * 1.8, 5.75, -0.1, 0.38, 1.1, 0.5)], paint(skin))
      eye(c, [s * 0.62, 6.1, 0.86], 0.36, look, 0.42, skin)
      c.add(worm([[s * 1.1, 6.72 + cross * 0.16, 0.8], [s * 0.25, 6.68 - cross * 0.2, 1.02]], [0.13, 0.13], { sides: 7, steps: 3 }), paint('#5a4a6c'))
      // a mustache that has been waiting for an answer as well
      c.add(worm([[s * 0.1, 5.5, 1.22], [s * 0.7, 5.42, 1.2], [s * 1.25, 4.8, 0.95]], [0.2, 0.26, 0.05], { sides: 9, steps: 12 }), paint('#5a4a6c'))
      limb(c, [[s * 0.85, 3.25, 0.1], [s * 1.75, 2.7, 0.7], [s * 1.35, 2.6 + high, 1.5]], 0.27, 0.22, coat); c.add([blob(s * 1.4, 2.65 + high, 1.6, 0.31)], paint(skin))
    }
    c.add([blob(0, 5.68, 1.2, 0.3, 0.86)], paint('#b090c8'))
    // the hat is for official business
    c.add([new T.CylinderGeometry(1.5, 1.5, 0.16, 30).rotateZ(0.06).translate(0, 6.86, -0.1)], paint(tie)).add([blob(0.02, 6.95, -0.1, 0.98, 0.95)], paint(tie))
  })
  if (sign.length) build(g, (m) => { m.box(0, 1.3, 1.75, 3.9, 2.25, 0.16, '#fffdf2', true); sign.forEach((t, i) => m.word(t, 0, 2.95 - i * 0.82, 1.9, 0.56, i ? '#d8352f' : INK, { both: false })) })
}
/** They had a whole history one afternoon, and were done by four. */
const brisk = (skin: string, scarf: string, look: [number, number], lean: number, luggage: string): Make => (g) => {
  const b = new T.Group(); b.rotation.z = lean; g.add(b)
  soft(b, (c) => {
    c.add(worm([[0, 1.5, 0], [0.1, 2.7, 0], [0.25, 3.9, 0]], [0.62, 0.72, 0.42], { sides: 18, steps: 12 }), paint(skin)).add([blob(0.35, 4.9, 0, 1.0, 0.9, 0.86)], paint(skin))
    // what the wind has done to its head
    for (let i = 0; i < 5; i++) c.add(worm([[-0.1 - i * 0.14, 5.55 - i * 0.24, 0.1 - (i % 2) * 0.3], [-1.2 - i * 0.05, 6.0 - i * 0.36, 0], [-2.3 + i * 0.12, 5.9 - i * 0.42, 0]], [0.3, 0.22, 0.03], { sides: 9, steps: 10 }), paint(i % 2 ? scarf : skin))
    for (const [s, x] of [[-1, 0.1], [1, 0.85]] as const) eye(c, [x, 5.05, 0.62 + (s < 0 ? 0.1 : 0)], 0.4, look)
    mouth(c, [0.6, 4.42, 0.8], 0.3, 0.14)
    c.add([new T.TorusGeometry(0.46, 0.22, 10, 24).rotateX(Math.PI / 2).translate(0.24, 3.98, 0)], paint(scarf)).add(worm([[-0.1, 3.9, 0.1], [-1.3, 4.1, 0.1], [-2.4, 3.75, 0]], [0.24, 0.26, 0.2], { sides: 9, steps: 12 }), paint(scarf))
    // three pairs of legs, and all of them are in use
    for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.42; c.add(worm([[0, 1.55, i % 2 ? 0.25 : -0.25], [a * 0.9, 0.95, i % 2 ? 0.35 : -0.35], [a * 2.1, 0.2 + Math.abs(a) * 0.35, i % 2 ? 0.4 : -0.4]], [0.24, 0.19, 0.14], { sides: 9, steps: 8 }), paint(skin)).add([blob(a * 2.1 + 0.16, 0.17 + Math.abs(a) * 0.33, i % 2 ? 0.45 : -0.4, 0.26, 0.6)], paint(scarf)) }
    limb(c, [[0.3, 3.4, 0.4], [1.2, 3.1, 0.8], [1.6, 3.85, 0.85]], 0.2, 0.15, skin); c.add([blob(1.62, 3.95, 0.88, 0.24)], paint(skin)); limb(c, [[-0.1, 3.3, 0.4], [-0.95, 2.7, 0.7], [-1.4, 2.2, 0.7]], 0.2, 0.15, skin)
  })
  build(b, (m) => { m.can(1.62, 4.12, 0.9, 0.44, 0.16, '#e8b93f', 0.44, 18); m.box(-1.5, 0.9, 0.7, 1.5, 1.1, 0.5, luggage, true).box(-1.5, 0.9, 0.98, 0.16, 1.1, 0.06, '#fff0c8', true).box(-1.5, 2, 0.7, 0.5, 0.18, 0.2, INK, true) })
}
/** Nobody has ever seen one. This is what a picture of one looks like. */
const skulk = (behind: 'plant' | 'edge'): Make => (g) => {
  const [fur, dark, pale] = ['#5f8f86', '#3f6a6a', '#b8dcc8']
  const y = behind === 'plant' ? 3.85 : 0
  soft(g, (c) => {
    c.add([blob(0, y, 0, 1.75, 0.82, 0.8)], paint(fur))
    for (const s of [-1, 1]) {
      c.add(worm([[s * 1.05, y + 0.9, 0], [s * 1.75, y + 2.3, -0.1], [s * 2.55, y + 2.55, 0.2]], [0.52, 0.42, 0.07], { sides: 12, steps: 14 }), paint(fur)).add(worm([[s * 1.12, y + 1.05, 0.3], [s * 1.72, y + 2.16, 0.24], [s * 2.2, y + 2.38, 0.32]], [0.24, 0.24, 0.04], { sides: 9, steps: 12 }), paint(pale))
      eye(c, [s * 0.68, y + 0.35, 1.0], 0.62, [behind === 'plant' ? 0.55 : 0, behind === 'plant' ? 0.1 : -0.1])
      // its fingers, and that is all one ever gets to see
      for (let i = 0; i < 3; i++) c.add([blob(s * (1.5 + i * 0.36), y - 0.72 - i * 0.04, 1.75, 0.2, 1.5)], paint(dark))
    }
  })
  if (behind === 'plant') {
    build(g, (m) => m.can(0, 0, 1.1, 1.75, 2.5, '#d8643f', 2.25, 26).can(0, 2.4, 1.1, 2.45, 0.5, '#e8805a', 2.45, 26))
    soft(g, (c) => { for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.9; const up = Math.abs(a) < 0.95 ? 0.05 : 0.8; c.add(worm([[a * 0.35, 2.9, 1.5], [a * 1.5, 2.9 + 1.5 * up, 1.75], [a * 2.4, 2.6 + 1.0 * up, 2.0]], [0.16, 0.34, 0.04], { sides: 9, steps: 12 }), paint(['#4fa85a', '#6cc46a', '#3f8f52'][i % 3])) } })
  }
}
/** The only picture of them there is. The soup was in the way. */
const pells = (how: Pell): Make => (g) => pell(g, how)
/** One of each color, hand in hand and in the order of the bridge, and behind them some of the thousands there were: whoever ate a stone has its color, and the others never had one. */
const old: Make = (g) => {
  const six = ['anon', 'byandby', 'presently', 'meanwhile', 'soon', 'eventually'] as const
  const at = (i: number) => [(i - 2.5) * 8.3, -Math.abs(i - 2.5) * 0.9] as const
  six.forEach((who, i) => {
    const [x, z] = at(i)
    ollum(g as unknown as T.Scene, [x, 0, z], who, { k: 0.95, turn: Math.PI, left: [-4.4, 3.5, i === 2 ? -2.2 : -0.9], right: [4.4, 3.5, -0.9], look: [(i - 2.5) * 0.12, -0.05] })
  })
  const more = [['stone', 'soon', 'slate', 'presently', 'stone', 'anon', 'slate'], ['meanwhile', 'slate', 'eventually', 'stone', 'byandby', 'slate', 'soon', 'stone'], ['slate', 'anon', 'stone', 'meanwhile', 'slate', 'presently', 'stone', 'eventually', 'slate']] as const
  more.forEach((row, r) => row.forEach((who, i) => ollum(g as unknown as T.Scene, [(i - (row.length - 1) / 2) * (8 + r * 0.7) + (r % 2 ? 1.2 : -0.6), 0, -20 - r * 15], who, { k: 1.42 + r * 0.42 + ((i * 7 + r) % 3) * 0.08, turn: Math.PI + (i - 3) * -0.03, look: [(i - 3) * 0.08, -0.05] })))
}
/** Who stands where in each of the pictures. */
const GONE: Record<string, [make: Make, x: number, z: number, k: number, turn: number][]> = {
  ollum: [[old, 0, 0, 1, 0]],
  pell: [[pells({ dress: '#3f9a86', holds: 'bowl' }), 0, 0.4, 1.12, 0], [pells({ dress: '#e07a4c', holds: 'bread', look: [0.5, 0.1], tip: 0.12, hair: '#8a4a6a' }), -4.5, -0.6, 0.94, 0.16], [pells({ dress: '#4f7ac0', apron: '#ffe08a', holds: 'ladle', look: [-0.6, 0.4], skin: '#b898ea' }), 4.1, 0.2, 0.7, -0.2]],
  ruddock: [[ruddock('#c8583c', ['#8a5a4a', '#e0b070', '#5f8a8a'], 1, [0.35, 0]), -4.6, -0.6, 1.02, 0.2], [ruddock('#e07a4c', ['#4f7a80', '#e8c888', '#b0583f'], 1.3, [0, 0.1]), 0, -1, 1.3, 0], [ruddock('#b04a3a', ['#c09050', '#7a4a4a', '#f0dcb0'], 0.8, [-0.4, 0.2]), 4.6, 0.4, 0.82, -0.22]],
  drowsel: [[lull('#8a94d0', '#dfe2fa', '#e8604f', 1, 0.2), -1.5, 0, 1.12, 0.04], [lull('#a48ac4', '#eee0fa', '#3f9a8c', 1), 6.6, -1, 1, -0.18], [lull('#7fb0c8', '#e0f2f6', '#f0b03f', 1, 0.05), -6.7, -0.6, 0.86, 0.2]],
  omitt: [[omitt('#5f7f9a', '#d8483f', [], [0.4, 0], 0.7, '#e8b8b0'), -4.7, -0.8, 0.98, 0.2], [omitt('#8a6a9a', '#e8b03f', ['STILL HERE', '(11TH LETTER)'], [0, 0], 1), 0, 0.6, 1.08, 0], [omitt('#6a8a5f', '#4f6fae', [], [-0.4, 0.1], 0.4, '#a8c0e0'), 4.7, -0.8, 0.92, -0.2]],
  brisk: [[brisk('#5fcfa4', '#ff8a4a', [0.7, 0.1], -0.2, '#a8683f'), -5, 0, 1, 0], [brisk('#f2cf4a', '#4f6fd0', [0.7, 0], -0.28, '#c0453f'), 0.4, -1, 1.18, 0], [brisk('#ff94b0', '#3f8f7a', [-0.6, 0.2], -0.16, '#4f7a9a'), 5.6, 0.5, 0.92, 0]],
  skulk: [[skulk('plant'), 0, 0, 1, 0]],
  'skulk-peek': [[skulk('edge'), 0, 0, 1, 0]],
}
export const GONE_IDS = Object.keys(GONE)
export function gone(id: string, wide: number, high: number): Shot {
  const scene = new T.Scene()
  const sun = new T.DirectionalLight('#fff1d8', Math.PI * 1.05)
  sun.position.set(-40, 50, 80)
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 220 })
  sun.shadow.normalBias = 0.05
  const rim = new T.DirectionalLight('#8dfc5a', Math.PI * 0.35)
  rim.position.set(60, 20, -50)
  scene.add(sun, rim, new T.HemisphereLight('#c9c4ff', '#6a5a8a', Math.PI * 0.55))
  for (const [make, x, z, k, turn] of GONE[id]!) { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = turn; scene.add(g); make(g); g.scale.multiplyScalar(k) }
  scene.traverse((o) => { if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true })
  scene.updateMatrixWorld(true)
  const camera = new T.PerspectiveCamera(20, wide / high, 0.5, 400)
  const mid = new T.Box3().setFromObject(scene).getCenter(new T.Vector3())
  const away = new T.Vector3(0, id === 'pell' ? 0.06 : 0.1, 1).normalize()
  const p = new T.Vector3()
  const corner = new T.Vector2()
  // as near as it goes with everybody still in it
  for (let far = 6; far < 300; far *= 1.02) {
    camera.position.copy(mid).addScaledVector(away, far); camera.lookAt(mid); camera.updateMatrixWorld(); camera.updateProjectionMatrix()
    corner.set(0, 0)
    scene.traverse((o) => { if (!(o instanceof T.Mesh)) return; const at = o.geometry.getAttribute('position'); for (let i = 0; i < at.count; i += 5) { p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld).project(camera); corner.set(Math.max(corner.x, Math.abs(p.x)), Math.max(corner.y, Math.abs(p.y))) } })
    if (corner.x < 0.96 && corner.y < 0.95) break
  }
  return { scene, camera, dark: 0.5, reach: 300, tick: () => {} }
}
