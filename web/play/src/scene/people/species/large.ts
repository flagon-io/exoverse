/**
 * The large ones. Drawn in feet, as large as they are. What a small one can't have: weight, legs like columns, eyes that are small for it, and
 * something ordinary to do. To add one: an entry in LARGE. Its feet go through walk(), which leaves them where they were put.
 */
import * as T from 'three'
import { type Feeling } from '@/rules/people/faces'
import { ball, block, type Build, type Corner, deep, egg, hem, INK, loft, type Lump, type Motion, paint, plate, type Ring, slab, stroke, WHITE, worm, step } from './kit'

/** Something one can't walk through: round, by the middle of what it hangs on. low: where it begins, if one can walk under it. */
export type Block = { on: T.Object3D; x: number; z: number; r: number; high: number; low?: number }
/** Something to stand on. slope: how much higher it is for every foot to the front. */
export type Deck = { on: T.Object3D; x: number; z: number; w: number; d: number; y: number; slope?: number }
/** What a large one is made with, on top of what the others get. */
export type Large = Build & {
  blocks: Block[]; decks: Deck[]
  /** Legs on feet that stay where they are put. Each has a hip and a place on the ground, and is drawn from 0 at its hip down to the ground, and the foot around its middle. */
  walk: (legs: { hip: Corner; foot: [x: number, z: number]; r: number; leg: (c: Lump, high: number) => void; shoe: (c: Lump) => void }[], how: { /** Feet from one step to the next. */ stride: number; lift: number; /** Seconds in the air. */ takes: number }) => (m: Motion) => Sway
}
/** What the body does after its feet: it falls behind, and comes back. */
export type Sway = { x: number; z: number; drop: number }
export type LargeKind = {
  name: string; size: 'big' | 'huge' | 'vast'; high: number; wide: number; skins: string[]; wear: string; face: Feeling
  /** What it has to say. */ says: [string, string]
  make: (b: Large) => (m: Motion) => void
}
const column = (r: number, color: T.Color, folds = 3) => (c: Lump, high: number) => {
  const rings: Ring[] = [[0.6 * r, r * 0.9, r * 0.9], [0, r * 1.06, r * 1.06]]
  for (let i = 1; i <= folds; i++) { const y = -high * (0.3 + (i / folds) * 0.52); rings.push([y + r * 0.2, r * 0.94, r * 0.96], [y, r * 1.04, r * 1.06]) }
  rings.push([-high + r * 0.2, r, r])
  c.add(loft(rings, { soft: 2.2, sides: 16 }), color)
  for (let i = 1; i <= folds; i++) c.ink(hem([-high * (0.3 + (i / folds) * 0.52), r * 1.05, r * 1.07], { soft: 2.2 }).slice(2, 13))
}
const LEAF = ['#6faa5a', '#83b85e', '#5a9560'].map(paint)
const tree = (c: Lump, [x, y, z]: Corner, s: number, n: number) => c.add(worm([[x, y - s * 0.3, z], [x, y + s * 0.7, z]], [s * 0.12, s * 0.09], { sides: 5, steps: 1 }), paint('#7a5238')).add(ball(s, s * 1.1, s, [x, y + s * 1.1, z], 7), LEAF[n % 3])

export const LARGE = {
  constance: {
    name: 'Big Constance', size: 'big', high: 12.4, wide: 3.5, skins: ['#e9b69a', '#b9a4d8', '#9cc4a4'], wear: '#b8577f', face: 'happy',
    says: ['Mind the ceiling, dear. It was higher when I came in', 'I only ever have half a cup. It goes straight to my hips'],
    make(b) {
      const shell: Ring[] = [[1.5, 2.5, 2.1], [2.2, 3.15, 2.75], [3.6, 3.4, 3.0], [5.2, 3.1, 2.7], [7.0, 2.35, 2.0], [8.6, 1.8, 1.45], [9.5, 1.15, 1.0], [9.9, 0.62, 0.6]]
      const trunk = b.part([0, 0, 0], (c) => {
        c.add(loft(shell, { soft: 2.3, sides: 26 }), b.wear)
        c.add(loft([[1.1, 2.6, 2.2], [1.16, 2.7, 2.3], [2.5, 3.32, 2.9], [2.56, 3.2, 2.8]], { soft: 2.3, sides: 26 }), b.trim).ink(hem([2.52, 3.32, 2.9], { soft: 2.3, sides: 26 }), hem([1.16, 2.7, 2.3], { soft: 2.3, sides: 26 }))
        // a cardigan that is buttoned one off
        const seam: Corner[] = [[0.1, 9.4, -1.08], [0.12, 8.4, -1.55], [0.1, 7, -2.06], [0.14, 5.2, -2.74], [0.1, 3.6, -3.04], [0.06, 2.6, -2.9]]
        c.ink(seam)
        for (const [i, y, z] of [[0, 8.2, -1.66], [1, 6.9, -2.1], [2, 5.4, -2.68], [3, 4, -3.0]]) c.add(ball(0.34, 0.34, 0.16, [0.34 + (i % 2) * 0.06, y, z], 9), WHITE)
        for (const k of [-1, 1]) c.add(slab([[k * 1.1, 4.7], [k * 2.1, 4.8], [k * 2.05, 3.7], [k * 1.15, 3.6]] as [number, number][], -2.95, 0.9), deep(b.wear, 0.85))
        c.add(loft([[9.3, 1.1, 1.0], [9.62, 1.2, 1.1], [9.9, 0.8, 0.78]], { soft: 2.2 }), WHITE)
      })
      const head = b.part([0, 9.9, -0.15], (c) => {
        c.add(egg({ w: 0.8, h: 0.92, d: 0.78, y: 0.75, soft: 2.4, up: 2.4, jaw: (s) => 1 - 0.14 * s }).solid(20, 12), b.skin)
        c.add(ball(1.7, 1.0, 1.5, [0, 1.35, 0.22], 12), paint('#e8e2d6')).add(ball(0.9, 0.8, 0.9, [0.1, 1.95, 0.25], 10), paint('#e8e2d6'))
        for (const k of [-1, 1]) c.eye([k * 0.27, 0.86, -0.76], 0.36, 0.4, { soft: 2.1, lid: 0.3 }).brow([k * 0.28, 1.17, -0.76], 0.34, 0, deep(b.skin, 0.55), 0.07)
        c.add(ball(0.26, 0.22, 0.3, [0.03, 0.58, -0.8], 9), deep(b.skin, 0.85)).mouth([0, 0.3, -0.76], 0.42, 0.1, { thick: 0.05 })
      }, trunk)
      const arm = (k: number) => b.part([k * 1.65, 8.5, -0.2], (c) => {
        c.add(worm([[0, 0, 0], [k * 1.35, -1.6, -0.5], [k * 0.9, -2.9, -2.1], [k * -0.55, -2.5, -3.1]], [0.75, 0.95, 0.8, 0.5], { sides: 12, steps: 10 }), b.wear)
        c.add(ball(1.0, 0.85, 0.95, [k * -0.85, -2.45, -3.3], 11), b.skin)
        for (const f of [0, 1, 2]) c.add(worm([[k * -1.05, -2.3 - f * 0.2, -3.5], [k * -1.4, -2.25 - f * 0.2, -3.75], [k * -1.5, -2.2 - f * 0.18 + (f ? 0 : 0.3), -3.62]], [0.17, 0.16, 0.1], { sides: 7, steps: 4 }), b.skin)
        // the smallest cup there was
        if (k > 0) c.add(loft([[-2.32, 0.11, 0.11, -3.72, -1.58], [-2.05, 0.16, 0.16, -3.72, -1.58]], { soft: 2, sides: 10 }), WHITE)
        else c.add(loft([[-2.42, 0.34, 0.34, -3.72, 1.55], [-2.36, 0.4, 0.4, -3.72, 1.55]], { soft: 2, sides: 12 }), WHITE)
      }, trunk)
      const [saucer, cup] = [arm(-1), arm(1)]
      const go = b.walk([-1, 1].map((k) => ({ hip: [k * 1.15, 2.4, 0], foot: [k * 1.2, -0.1], r: 1.0, leg: column(0.72, b.skin, 0), shoe: (c) => c.shoe([0, 0.72, 0.1], 2, b.trim) })), { stride: 2.4, lift: 0.5, takes: 0.5 })
      b.blocks.push({ on: trunk, x: 0, z: 0, r: 3.1, high: 10 })
      return (m) => {
        const s = go(m)
        trunk.position.set(s.x * 0.6, s.drop * 0.3, s.z * 0.4)
        trunk.rotation.set(-0.03 * m.going, 0, s.x * -0.05)
        const sip = Math.max(0, Math.min(1, Math.sin(m.time * 0.55) * 4 - 2.6)) * (1 - m.say)
        cup.rotation.set(sip * 0.42 + Math.sin(m.time * 1.1) * 0.02, sip * -0.06, 0)
        saucer.rotation.x = Math.sin(m.time * 1.1 + 1) * 0.02
        head.rotation.set(sip * 0.12, Math.sin(m.time * 0.4) * 0.2 * (1 - sip), Math.sin(m.time * 0.6) * 0.05 + s.x * 0.1)
      }
    },
  },
  deputy: {
    name: 'The Deputy, and staff', size: 'big', high: 13.4, wide: 5, skins: ['#c9d66a', '#e89ab0', '#8fc0d8'], wear: '#5a46a0', face: 'smug',
    says: ['I would walk, but then what would they do all day?', 'We are nearly there. I have been nearly there since March'],
    make(b) {
      const litter = b.part([0, 4.3, 0], (c) => {
        for (const k of [-1, 1]) c.add(worm([[k * 3.1, 0.1, -6.4], [k * 3.1, 0.1, 6.4]], [0.26, 0.26], { sides: 8, steps: 1 }), paint('#8a5a3c')).add(ball(0.75, 0.75, 0.75, [k * 3.1, 0.1, -6.5], 9), paint('#ffd84a'))
        c.add(block(7.2, 0.5, 8, [0, 0.4, 0], { soft: 6, bevel: 0.12 }), paint('#a96c42')).add(loft([[0.6, 3.1, 3.5], [0.8, 3.5, 3.9], [1.5, 3.4, 3.8], [1.8, 2.8, 3.2]], { soft: 2.8, sides: 24 }), b.wear).ink(hem([1.15, 3.55, 3.95], { soft: 2.8, sides: 24 }))
        for (const [x, z] of [[-3.3, -3.7], [3.3, -3.7], [-3.3, 3.7], [3.3, 3.7]]) c.add(ball(0.6, 0.9, 0.6, [x, 0.9, z], 8), paint('#ffd84a'))
      })
      // somebody who was poured rather than seated
      const flesh = b.part([0, 1.4, 0], (c) => {
        const h = egg({ w: 3.0, h: 3.9, d: 2.9, y: 2.9, soft: 2.3, up: 2.3, jaw: (s) => 0.84 - 0.32 * s + 0.09 * Math.sin(s * 9) })
        c.add(h.solid(26, 20), b.skin)
        for (const k of [-1, 1]) c.eye([k * 0.42, 5.05, h.front(0.42, 5.05) - 0.1], 0.6, 0.54, { lid: 0.44 })
        c.mouth([0, 4.1, h.front(0, 4.1) - 0.14], 1.9, 0.05, { thick: 0.12, open: 0.3 })
        for (const [y, w] of [[3.35, 1.0], [2.5, 1.5]]) c.ink(Array.from({ length: 9 }, (_, i): Corner => { const x = (i / 4 - 1) * w; const q = y - 0.25 * (1 - (x / w) ** 2); return [x, q, h.front(x, q) - 0.02] }))
        // the sash of an office that nobody has looked up
        c.add(worm([[-1.75, 4.7, -0.6], [-1.3, 4.2, h.front(-1.3, 4.2) - 0.1], [-0.4, 3.4, h.front(-0.4, 3.4) - 0.12], [0.4, 2.7, h.front(0.4, 2.7) - 0.12], [1.3, 2.1, h.front(1.3, 2.1) - 0.12], [2.1, 1.65, h.front(2.1, 1.65) - 0.12], [2.75, 1.4, -0.5]], [0.3, 0.3], { sides: 8, steps: 24 }), paint('#d5402f')).add(ball(0.75, 0.75, 0.3, [0.4, 2.7, h.front(0.4, 2.7) - 0.3], 10), paint('#ffd84a'))
        c.add(loft([[6.55, 0.62, 0.62], [6.6, 0.68, 0.68], [6.85, 0.62, 0.62], [7.5, 0.5, 0.5]], { soft: 2, sides: 14 }), INK).add(loft([[6.52, 0.95, 0.95], [6.6, 0.95, 0.95]], { soft: 2, sides: 16 }), INK)
        for (const k of [-1, 1]) c.arm([[k * 2.0, 3.5, -0.4], [k * 2.9, 2.6, -1.1], [k * 1.75, 2.1, -2.6]], 0.42, b.skin, { size: 1.1, side: k, cuff: b.skin })
      }, litter)
      const staff = [-1, 1].flatMap((k) => [-4.2, 0, 4.2].map((z, i) => ({ k, z, i })))
      const crew = staff.map(({ k, z, i }) => {
        const color = [paint('#f0a45c'), paint('#8fd0c0'), paint('#d8b0e8')][(i + (k > 0 ? 1 : 0)) % 3]
        const one = b.part([k * 3.1, 0.95, z], (c) => {
          c.add(egg({ w: 0.72, h: 1.1 + i * 0.12, d: 0.64, y: 1.15, soft: 2.5, up: 2.6 }).solid(14, 10), color)
          if (i === 1) c.eye([0, 1.55, -0.68], 0.62, 0.56, { lid: 0.55, skin: color }); else for (const q of [-1, 1]) c.eye([q * 0.24, 1.6, -0.64], 0.36, 0.38, { lid: 0.52, skin: color })
          c.mouth([0, 1.0, -0.68], 0.42, -0.22, { thick: 0.06 }).add(loft([[0.05, 0.62, 0.55], [0.12, 0.74, 0.67], [0.66, 0.75, 0.68], [0.7, 0.66, 0.6]], { soft: 2.5, sides: 14 }), b.wear)
          for (const q of [-1, 1]) c.add(worm([[q * 0.66, 1.2, 0], [q * 0.95, 1.9, 0], [q * 0.34, 3.2, 0]], [0.16, 0.17, 0.15], { sides: 7 }), color)
        }, b.ground)
        const feet = [-1, 1].map((q) => b.part([k * 3.1 + q * 0.32, 0.9, z], (c) => c.add(worm([[0, 0.2, 0], [0, -0.55, 0]], [0.19, 0.17], { sides: 7, steps: 1 }), color).shoe([0, -0.55, 0], 0.95, b.wear), b.ground))
        b.blocks.push({ on: one, x: 0, z: 0, r: 0.9, high: 4 })
        return { one, feet, at: i * 2.1 + (k > 0 ? 3.1 : 0) }
      })
      b.blocks.push({ on: litter, x: 0, z: 0, r: 3.6, high: 9, low: 4 })
      return (m) => {
        // small steps, and none of them together
        crew.forEach(({ one, feet, at }) => {
          const p = m.phase + at
          step(feet, m, { late: [at / 6.283, at / 6.283 + 0.5], long: 1.5 })
          one.position.y = 0.95 + m.ride + Math.cos(p) ** 2 * 0.06 * m.going + Math.sin(m.time * 2.3 + at) * 0.03
          one.rotation.z = Math.sin(m.time * 0.9 + at) * 0.05
        })
        const roll = Math.sin(m.phase) * 0.04 * m.going + Math.sin(m.time * 0.8) * 0.012
        litter.rotation.set(Math.sin(m.phase) * 0.02 * m.going, 0, roll)
        litter.position.y = 4.3 + Math.sin(m.phase * 2) * 0.06 * m.going
        // what sits on it arrives later than what it sits on
        flesh.rotation.z = Math.sin(m.phase - 1.1) * 0.07 * m.going + Math.sin(m.time * 0.8 - 0.9) * 0.015
        flesh.scale.set(1 + Math.sin(m.time * 1.2) * 0.012, 1 - Math.sin(m.time * 1.2) * 0.015 + m.say * Math.sin(m.time * 9) * 0.012, 1 + Math.sin(m.time * 1.2) * 0.012)
      }
    },
  },
  nine: {
    name: 'The Number Nine', size: 'huge', high: 26, wide: 5.6, skins: ['#7fb069', '#d98a5c', '#8a90c8'], wear: '#e0a52c', face: 'bored',
    says: ['Hold on to somebody', 'I don’t stop there. I have legs there, but I don’t stop'],
    make(b) {
      const N = 6
      const long = 8.2
      const at = (i: number) => (i - (N - 1) / 2) * long
      const [lamp, wood] = [paint('#fff0a8'), paint('#a96c42')]
      const parts = Array.from({ length: N }, (_, i) => b.part([0, 10.5, at(i)], (c) => {
        const fat = i === N - 1 ? 0.8 : 1
        c.add(egg({ w: 4.6 * fat, h: 3.7 * fat, d: 5.0, soft: 2.7, up: 2.6 }).solid(20, 12), i % 2 ? b.skin : b.skin.clone().multiplyScalar(0.9))
        c.add(loft([[-1.0, 4.63 * fat, 5.02], [0, 4.7 * fat, 5.06], [0.35, 4.68 * fat, 5.04]], { soft: 2.7, sides: 20, open: true }), b.light)
        if (i === N - 1) return void c.add(worm([[0, 0.6, 3.6], [0, 2.4, 6.4], [0, 5.4, 7.0]], [1.2, 0.6, 0.12]), b.dark)
        // seats, and a roof for those who paid extra
        c.add(block(7.6, 0.5, 8.0, [0, 3.7, 0], { soft: 7, bevel: 0.1 }), wood)
        for (const k of [-1, 1]) c.add(block(1.5, 0.35, 5.6, [k * 2.5, 4.9, 0], { soft: 6, bevel: 0.08 }), b.wear).add(block(0.3, 1.9, 5.6, [k * 3.35, 5.7, 0], { soft: 6, bevel: 0.06 }), b.wear).add(block(0.3, 1.0, 0.3, [k * 2.5, 4.3, -2.2]), wood).add(block(0.3, 1.0, 0.3, [k * 2.5, 4.3, 2.2]), wood)
        if (i) for (const k of [-1, 1]) c.add(worm([[k * 3.5, 3.9, -3.7], [k * 3.5, 11.4, -3.7]], [0.16, 0.16], { sides: 6, steps: 1 }), paint('#e8e2d6'))
        if (i) c.add(block(8.4, 0.3, 8.0, [0, 11.5, 0], { soft: 7, bevel: 0.08 }), i % 2 ? b.wear : WHITE).ink([[-4.2, 11.4, -4.0], [4.2, 11.4, -4.0]])
        // whoever got on
        const who = [paint('#e8738a'), paint('#7ac8ff'), paint('#d8c4e8'), paint('#ffb35c')][i % 4]
        if (i) { const s = i % 2 ? 1 : -1; c.put({ x: s * 2.4, y: 5.1, z: 0.6, turn: [0, s * -0.9 + 0.6, 0] }, () => { c.add(egg({ w: 0.8, h: 1.5 + i * 0.12, d: 0.7, y: 1.3 }).solid(14, 9), who); for (const q of [-1, 1]) c.eye([q * 0.28, 1.9, -0.72], 0.42, 0.44, { lid: 0.4, skin: who }); c.mouth([0, 1.2, -0.74], 0.5, -0.06) }) }
        if (i === 2) c.put({ x: -2.4, y: 5.1, z: -1.4 }, () => c.add(block(1.1, 1.3, 1.6, [0, 0.65, 0]), paint('#7a4a34')).add(block(0.5, 0.3, 0.15, [0, 1.45, 0]), INK))
      }))
      b.body.add(...parts)
      const head = b.part([0, 11.2, at(0) - 5.6], (c) => {
        c.add(egg({ w: 2.7, h: 2.5, d: 2.6, y: 0.4, z: -0.8, soft: 2.7, up: 2.6 }).solid(22, 14), b.skin)
        for (const k of [-1, 1]) c.eye([k * 0.95, 1.1, -3.42], 1.2, 1.15, { lid: 0.4 }).add(worm([[k * 1.0, 2.6, -0.8], [k * 1.8, 5.2, -1.6], [k * 2.5, 5.4, -2.4]], [0.26, 0.2, 0.16]), b.dark).add(ball(1.0, 1.0, 1.0, [k * 2.6, 5.4, -2.6], 10), lamp)
        c.mouth([0, -0.7, -3.4], 2.6, -0.04, { thick: 0.16, open: 0.3 })
        c.add(loft([[2.5, 1.7, 1.7, -0.9], [2.65, 1.85, 1.85, -0.9], [3.4, 1.9, 1.9, -0.8], [3.7, 1.4, 1.4, -0.7]], { soft: 2.3, sides: 18 }), b.trim).add(slab([[-1.3, 2.6], [1.3, 2.6], [1.0, 2.35], [-1.0, 2.35]], -3.4, 1.2), INK)
      })
      // its number, high enough to be missed
      const sign = b.part([0, 14.4, at(1)], (c) => {
        c.add(worm([[0, 7.4, 0], [0, 9.0, 0]], [0.2, 0.2], { sides: 6, steps: 1 }), INK)
        c.add(plate(4.2, 4.2, [0, 9.7, -0.3], { soft: 2, deep: 0.5, sides: 24 }), INK).add(plate(3.7, 3.7, [0, 9.7, -0.36], { soft: 2, deep: 0.3, sides: 24 }), WHITE)
        c.add(stroke([[-0.62, 9.95], [-0.1, 9.45], [0.55, 9.9], [0.2, 10.75], [-0.5, 10.7], [-0.66, 10.0], [-0.5, 9.1], [0.35, 8.6]], 0.36, -0.44, 0.1), INK)
      })
      const go = b.walk(Array.from({ length: 10 }, (_, i) => { const [k, n] = [i % 2 ? 1 : -1, Math.floor(i / 2)]; return { hip: [k * 3.3, 9.6, at(n) + 1.4] as Corner, foot: [k * 5.0, at(n) + 1.4] as [number, number], r: 1.4, leg: column(1.05, n % 2 ? b.dark : b.skin.clone().multiplyScalar(0.8), 2), shoe: (c: Lump) => c.shoe([0, 0.9, 0.3], 2.6, n % 2 ? b.wear : b.trim) } }), { stride: 5, lift: 1.4, takes: 0.55 })
      parts.slice(0, -1).forEach((p) => { b.blocks.push({ on: p, x: 0, z: 0, r: 4.4, high: 14.2, low: 6.8 }); b.decks.push({ on: p, x: 0, z: 0, w: 7.6, d: 8.2, y: 14.45 }) })
      return (m) => {
        const s = go(m)
        parts.forEach((p, i) => { p.position.set(Math.sin(m.time * 0.5 - i * 0.7) * 0.14 + Math.sin(m.phase * 0.6 - i * 0.8) * 0.45 * m.going, 10.5 + Math.sin(m.time * 0.9 - i * 0.6) * 0.1 + Math.sin(m.phase * 1.2 - i * 1.1) * 0.22 * m.going + s.drop * 0.1, at(i)); p.rotation.z = Math.sin(m.phase * 0.6 - i * 0.8) * 0.03 * m.going })
        head.position.set(parts[0].position.x * 1.3, 11.2 + Math.sin(m.time * 0.9 + 0.6) * 0.16, at(0) - 5.6)
        head.rotation.set(m.say * Math.sin(m.time * 5) * 0.03, Math.sin(m.time * 0.33) * 0.22, Math.sin(m.time * 0.5) * 0.04)
        sign.position.set(parts[1].position.x, parts[1].position.y + 3.9, at(1))
        sign.rotation.z = -parts[1].rotation.z * 3
      }
    },
  },
  lunch: {
    name: 'Lunch', size: 'huge', high: 27, wide: 15.5, skins: ['#e2809a', '#7fb8c8', '#c8a0d8'], wear: '#e0a52c', face: 'happy',
    says: ['Come in, sit down. I had already eaten', 'The kitchen is in the back. Nobody goes into the kitchen'],
    make(b) {
      const [gum, throat, tooth] = [paint('#c9475a'), paint('#5a1f38'), paint('#fff6dc')]
      const jaw = b.part([0, 0, 0], (c) => {
        c.add(loft([[0.2, 10.5, 9.0], [1.4, 13.2, 11.2], [4.2, 14.6, 12.2], [6.0, 14.0, 11.7], [6.3, 13.2, 11.0]], { soft: 2.5, sides: 34 }), b.skin).ink(hem([5.6, 14.3, 11.95], { soft: 2.5, sides: 34 }))
        c.add(loft([[6.28, 12.9, 10.7], [6.4, 12.9, 10.7]], { soft: 2.5, sides: 34 }), gum)
        for (let i = 0; i < 9; i++) { const a = -1.75 + (i / 8) * 3.5; if (Math.abs(a) < 0.5) continue; const s = 1.5 + (i % 3) * 0.3; c.add(block(s, 1.7 + (i % 2) * 0.5, s * 0.8, [Math.sin(a) * 11.9, 7.0, -Math.cos(a) * 9.8], { soft: 3, bevel: 0.3, sides: 12 }), tooth) }
        // the way in: a tongue that somebody hoovers in the morning
        c.add(block(8.4, 0.5, 15, [0, 6.55, -2.5], { soft: 5, bevel: 0.2, sides: 24 }), paint('#f08a9a'))
        const lick = [[-9.9, 6.75], [-11.8, 6.5], [-14.4, 4.4], [-17.2, 1.6], [-19.6, 0.28]] as const
        for (let i = 1; i < lick.length; i++) { const [[z0, y0], [z1, y1]] = [lick[i - 1], lick[i]]; c.put({ y: (y0 + y1) / 2 - 0.2, z: (z0 + z1) / 2, turn: [Math.atan2(y0 - y1, z0 - z1) * -1, 0, 0] }, () => c.add(block(8.4 - i * 0.25, 0.5, Math.hypot(z1 - z0, y1 - y0) + 0.5, [0, 0, 0], { soft: 6, bevel: 0.16 }), paint('#f08a9a'))) }
        c.ink([[0, 6.83, 4], [0, 6.83, -9.6]])
        // tables, and somebody who comes here every day
        for (const [x, z, on] of [[-7.6, -4.4, 1], [7.4, -3.4, 0], [-7.2, 2.6, 0], [7.4, 4, 1]]) c.put({ x, y: 6.4, z }, () => {
          c.add(loft([[0, 0.7, 0.7], [0.15, 0.6, 0.6], [0.2, 0.14, 0.14], [2.5, 0.14, 0.14], [2.55, 1.5, 1.5], [2.75, 1.5, 1.5]], { soft: 2, sides: 16 }), WHITE).add(worm([[0, 2.7, 0], [0, 6.0, 0]], [0.09, 0.09], { sides: 5, steps: 1 }), INK).add(loft([[5.2, 2.3, 2.3], [5.25, 2.35, 2.35], [6.3, 0.2, 0.2]], { soft: 2, sides: 10 }), on ? b.wear : paint('#2f8f8c'))
          c.add(loft([[2.75, 0.16, 0.16, -0.5, 0.4], [3.1, 0.2, 0.2, -0.5, 0.4]], { soft: 2, sides: 9 }), paint('#7ac8ff'))
          for (const q of [-1, 1]) c.add(block(1.0, 0.25, 1.0, [q * 2.3, 1.5, 0.2], { bevel: 0.06 }), paint('#a96c42')).add(block(0.2, 1.5, 0.2, [q * 2.3, 0.75, 0.2], { bevel: 0.04 }), paint('#a96c42'))
        })
        c.put({ x: 9.7, y: 7.9, z: 4.1, turn: [0, 0.5, 0] }, () => { const who = paint('#9fd6a0'); c.add(egg({ w: 0.75, h: 1.5, d: 0.66, y: 1.35 }).solid(14, 9), who); for (const q of [-1, 1]) c.eye([q * 0.27, 1.9, -0.68], 0.4, 0.44, { lid: 0.3, skin: who }); c.mouth([0, 1.2, -0.7], 0.5, 0.1) })
      })
      const back = b.part([0, 6.3, 0], (c) => {
        // cheeks, a throat, and what hangs in it
        const wall = egg({ w: 12.6, h: 12, d: 10.5, y: 2, soft: 2.5, up: 2.6 })
        c.add(wall.shell({ low: () => -2, high: () => 9.5, off: 0.02, sides: 30, rows: 5 }).slice(0, 1).map((g) => { const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const q = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, q) } const p = g.getAttribute('position'); const keep: number[] = []; for (let i = 0; i < ix.count; i += 3) if ([0, 1, 2].every((n) => p.getZ(ix.getX(i + n)) > 1.4)) keep.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); g.setIndex(keep); g.computeVertexNormals(); return g }), gum)
        for (const k of [-1, 1]) c.add(worm([[k * 13.0, -1.6, 2.6], [k * 14.2, 3.5, 1.4], [k * 13.4, 9.4, 2.6]], [2.0, 1.5, 2.0], { sides: 12 }), b.skin)
        c.add(plate(7.4, 8.4, [0, 4.2, 9.2], { soft: 2.3, deep: 0.4, sides: 24 }), throat).add(ball(1.5, 2.4, 1.3, [0, 7.0, 8.2], 11), paint('#f08a9a'))
      })
      const top = b.part([0, 14.6, 9], (c) => {
        const h = egg({ w: 14.7, h: 10.4, d: 12.2, y: 0.6, z: -9, soft: 2.5, up: 2.4 })
        c.add(h.shell({ low: () => 0.4, off: 0.01, sides: 34, rows: 9 }).slice(0, 1), b.skin).add(loft([[0.2, 14.5, 12.1, -9], [0.45, 14.7, 12.25, -9]], { soft: 2.5, sides: 34 }), gum).ink(hem([0.5, 14.72, 12.3, -9], { soft: 2.5, sides: 34 }))
        for (let i = 0; i < 11; i++) { const a = -1.6 + (i / 10) * 3.2; const s = 1.7 + (i % 2) * 0.35; c.add(block(s, 1.9 + (i % 3) * 0.35, s * 0.7, [Math.sin(a) * 12.9, -0.7, -9 - Math.cos(a) * 10.6], { soft: 3, bevel: 0.3, sides: 12 }), tooth) }
        // eyes that were an afterthought
        for (const k of [-1, 1]) c.add(egg({ w: 1.7, h: 1.9, d: 1.6, y: 10.4, z: -13.6, soft: 2.3, up: 2.3 }).solid(16, 10).map((g) => g.translate(k * 3.1, 0, 0)), b.skin).eye([k * 3.1, 10.7, -15.3], 2.0, 1.9, { lid: 0.28 })
        for (const [x, y, s] of [[-7, 8.2, 2.2], [6.4, 8.8, 2.8], [9.6, 6.2, 1.8], [-10.2, 5.6, 1.6]]) c.add(ball(s, s * 0.6, s, [x, y, -11], 9), b.dark)
        // lanterns, and the menu on a tooth
        for (const [x, z] of [[-6.4, -13], [0, -14.5], [6.4, -13]]) c.add(worm([[x, 0, z], [x, -2.4, z]], [0.06, 0.06], { sides: 4, steps: 1 }), INK).add(ball(1.3, 1.5, 1.3, [x, -3.0, z], 11), paint('#ffe08a'))
        c.put({ x: 10.3, y: -3.0, z: -17.3, turn: [0, -0.5, 0.06] }, () => { c.add(block(3.6, 2.6, 0.25, [0, 0, 0], { soft: 8, bevel: 0.05 }), INK).add(loft([[-0.6, 0.45, 0.06, -0.2, -0.2], [0.3, 0.6, 0.06, -0.2, -0.2]], { soft: 3, sides: 12 }), WHITE); for (const x of [-1.3, 1.3]) c.add(worm([[x, 1.2, 0], [x, 3.2, 0.6]], [0.05, 0.05], { sides: 4, steps: 1 }), INK) })
      })
      const go = b.walk([[-9.5, -6], [9.5, -6], [-9.5, 7], [9.5, 7]].map(([x, z]) => ({ hip: [x, 3, z] as Corner, foot: [x * 1.12, z * 1.1] as [number, number], r: 2.2, leg: column(1.9, b.dark, 0), shoe: (c: Lump) => { c.add(loft([[0, 2.3, 2.9, -0.5], [0.6, 2.4, 3.0, -0.5], [1.7, 1.8, 2.0, -0.1]], { soft: 2.4, sides: 18 }), b.dark); for (const t of [-1.3, 0, 1.3]) c.add(ball(1.1, 0.9, 1.0, [t, 0.5, -3.2], 8), b.light) } })), { stride: 3, lift: 0.8, takes: 0.9 })
      for (const [x, z, r] of [[-11, 0, 3.4], [11, 0, 3.4], [-9.6, 6, 4], [9.6, 6, 4], [-10, -5.6, 3.2], [10, -5.6, 3.2]]) b.blocks.push({ on: jaw, x, z, r, high: 6.3 })
      b.blocks.push({ on: jaw, x: 0, z: 9.6, r: 3.4, high: 14 }, { on: jaw, x: -13.4, z: 2, r: 1.8, high: 16 }, { on: jaw, x: 13.4, z: 2, r: 1.8, high: 16 })
      b.decks.push({ on: jaw, x: 0, z: 0, w: 20, d: 16, y: 6.45 }, { on: jaw, x: 0, z: -9.4, w: 8.2, d: 3, y: 6.8 }, { on: jaw, x: 0, z: -15.4, w: 8, d: 9.4, y: 3.5, slope: -0.72 })
      return (m) => {
        const s = go(m)
        const breath = Math.sin(m.time * 0.7)
        top.rotation.x = 0.02 + breath * 0.012 + m.say * Math.abs(Math.sin(m.time * 4)) * -0.09
        b.body.position.y = s.drop * 0.15
        b.body.rotation.z = s.x * 0.01
        back.scale.set(1, 1 + breath * 0.004, 1)
      }
    },
  },
  bulbs: {
    name: 'Whoever changes the bulbs', size: 'huge', high: 41, wide: 11, skins: ['#e8c07a', '#8fb8b0', '#c98fa0'], wear: '#2f7f9a', face: 'worried',
    says: ['Nobody look up. I am wearing a kilt', 'You would think it gets easier to see from here. It is all roofs'],
    make(b) {
      const trunk = b.part([0, 29, 0], (c) => {
        c.add(egg({ w: 5.0, h: 4.4, d: 6.4, y: 3.2, soft: 2.5, up: 2.4 }).solid(26, 16), b.skin)
        c.add(loft([[-3.4, 6.8, 7.8], [-3.3, 6.9, 7.9], [0.4, 5.6, 6.9], [2.8, 5.1, 6.5]], { soft: 2.4, sides: 26, open: true }), b.wear).ink(hem([-3.3, 6.9, 7.9], { soft: 2.4, sides: 26 }), hem([-0.6, 5.95, 7.2], { soft: 2.4, sides: 26 }), hem([-1.4, 6.2, 7.4], { soft: 2.4, sides: 26 }))
        // a crate of new ones on its back, and of old ones, which one can hear
        c.add(block(6.4, 2.4, 5.6, [0, 8.4, 1.4], { soft: 7, bevel: 0.12 }), paint('#a96c42')).ink([[-3.2, 8.4, -1.42], [3.2, 8.4, -1.42]])
        for (const [x, z, on] of [[-2, 0, 1], [0.2, 0.4, 0], [2.1, 0, 1], [-1, 2.4, 0], [1.4, 2.6, 1]]) c.add(ball(1.7, 1.9, 1.7, [x, 10.3, z], 11), on ? paint('#ffe98a') : paint('#8a8694')).add(loft([[11.1, 0.5, 0.5, z, x], [11.8, 0.42, 0.42, z, x]], { soft: 2, sides: 10 }), paint('#b9c0c4'))
        for (const k of [-1, 1]) c.add(worm([[k * 3.2, 9.4, -1.0], [k * 4.4, 5, -2.8], [k * 4.6, 2, -2.6]], [0.3, 0.3], { sides: 6 }), b.trim)
      })
      const neck = b.part([0, 32.5, -4.6], (c) => c.add(worm([[0, 0, 1.4], [0, 1.6, -3.0], [0, 0.4, -6.6], [0, -4.8, -8.4], [0, -9.2, -8.2]], [1.7, 1.35, 1.05, 0.85, 0.75], { sides: 14, steps: 16 }), b.skin).add(loft([[-8.8, 1.0, 1.0, -8.2], [-8.4, 1.15, 1.15, -8.2], [-7.6, 1.1, 1.1, -8.25], [-7.2, 0.9, 0.9, -8.3]], { soft: 2.2, sides: 16 }), b.trim))
      const head = b.part([0, -10.7, -8.6], (c) => void c.put({ size: 1.75 }, () => {
        c.add(egg({ w: 1.6, h: 1.5, d: 2.0, y: -0.1, z: -0.5, soft: 2.5, up: 2.4, jaw: (s) => 1 - 0.1 * s }).solid(20, 12), b.skin)
        for (const k of [-1, 1]) c.eye([k * 0.62, 0.42, -2.44], 0.95, 0.95, { lid: 0.2 }).brow([k * 0.64, 1.18, -2.3], 0.9, 0, b.dark, 0.18).add(egg({ w: 0.9, h: 0.45, d: 0.3, y: 0.7, z: 0 }).solid(10, 6).map((g) => g.rotateZ(k * 0.5).translate(k * 1.95, 0, 0)), b.dark)
        c.mouth([0, -0.72, -2.46], 1.3, -0.06, { thick: 0.12 })
        // a lamp on its forehead, so that it finds the one that is out
        c.add(loft([[1.15, 1.35, 1.6, -0.5], [1.4, 1.45, 1.7, -0.5], [1.9, 1.1, 1.3, -0.4]], { soft: 2.4, sides: 16 }), b.trim).add(ball(0.9, 0.9, 0.5, [0, 1.6, -2.2], 10), paint('#ffe98a'))
      }), neck)
      const go = b.walk([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([k, q]) => ({ hip: [k * 2.4, 29.4, q * 2.6] as Corner, foot: [k * 6.4, q * 6.8] as [number, number], r: 2.0, leg: (c: Lump, high: number) => {
        c.add(loft([[1, 1.5, 1.5], [-2, 1.5, 1.5], [-high * 0.45, 1.15, 1.15], [-high * 0.5, 1.4, 1.4], [-high * 0.55, 1.15, 1.15], [-high + 6, 1.25, 1.25]], { soft: 2.1, sides: 14 }), b.skin)
        c.add(loft([[-high + 6.6, 1.35, 1.35], [-high + 6.3, 1.6, 1.6], [-high + 5.2, 1.6, 1.6], [-high + 4.9, 1.4, 1.4], [-high + 0.6, 1.45, 1.45]], { soft: 2.1, sides: 14 }), k * q > 0 ? b.trim : paint('#c0432f')).ink(hem([-high + 5.2, 1.62, 1.62], { soft: 2.1 }))
      }, shoe: (c: Lump) => c.shoe([0, 1.2, 0.3], 3.6, INK, paint('#5a5668')) })), { stride: 8, lift: 3.2, takes: 0.95 })
      b.blocks.push({ on: trunk, x: 0, z: 0, r: 7, high: 12, low: -3.4 })
      return (m) => {
        const s = go(m)
        trunk.position.set(s.x * 0.5, 29 + s.drop * 0.5 + Math.sin(m.time * 0.8) * 0.12, s.z * 0.4)
        trunk.rotation.set(s.z * 0.01, 0, s.x * -0.03)
        neck.position.set(trunk.position.x, 32.5 + trunk.position.y - 29, -4.6 + trunk.position.z)
        // it looks into windows, one after the other
        const [turn, dip] = [Math.sin(m.time * 0.31) * 0.42 * (1 - m.say), Math.sin(m.time * 0.47 + 1) * 0.1]
        neck.rotation.set(dip - s.z * 0.02, turn, -s.x * 0.05)
        head.rotation.set(-dip * 0.8 + m.say * Math.sin(m.time * 5) * 0.05, -turn * 0.5, Math.sin(m.time * 0.6) * 0.07)
      }
    },
  },
  slacks: {
    name: 'Slacks', size: 'huge', high: 35, wide: 7.5, skins: ['#5b6f8c', '#8a7a63', '#5e8a6e'], wear: '#c0432f', face: 'neutral',
    says: ['The rest of me is running late', 'There is somebody living up there. We don’t speak, but he waters me'],
    make(b) {
      const top = b.part([0, 20, 0], (c) => {
        const rings: Ring[] = [[-2.6, 3.6, 3.2], [-1.2, 6.2, 4.6], [1.5, 7.0, 5.0], [4.4, 6.5, 4.6], [6.6, 6.0, 4.3]]
        c.add(loft(rings, { soft: 2.8, sides: 28 }), b.skin).add(loft([[5.0, 6.45, 4.65], [5.1, 6.65, 4.85], [6.5, 6.45, 4.7], [6.6, 6.2, 4.5]], { soft: 2.8, sides: 28 }), paint('#7a4a34')).ink(hem([5.1, 6.66, 4.86], { soft: 2.8, sides: 28 }), hem([6.5, 6.46, 4.71], { soft: 2.8, sides: 28 }))
        for (const x of [-4.6, -2.6, 2.6, 4.6]) c.add(block(0.6, 2.2, 0.4, [x, 5.7, -4.55 + Math.abs(x) * 0.07]), b.dark)
        c.add(block(2.6, 2.1, 0.5, [0, 5.8, -4.95], { soft: 6, bevel: 0.12 }), paint('#ffd84a')).add(block(1.6, 1.1, 0.5, [0, 5.8, -5.02], { soft: 6, bevel: 0.08 }), paint('#7a4a34'))
        for (const k of [-1, 1]) c.eye([k * 2.35, 2.9, -4.95], 1.7, 1.6, { lid: 0.34 }).ink([[k * 5.6, 4.8, -3.4], [k * 4.6, 1.8, -4.4], [k * 4.4, 0.4, -4.6]])
        // a fly is as good as a mouth
        c.mouth([0, 0.6, -4.98], 2.2, 0.02, { thick: 0.2, open: 0.4 }).ink([[0.2, 4.9, -4.92], [0.2, 2.0, -5.06]])
        // braces, for shoulders that may still come
        for (const k of [-1, 1]) c.add(worm([[k * 3.2, 6.4, -4.4], [k * 5.8, 5.4, -4.9], [k * 7.3, 1.6, -3.4], [k * 7.4, 1.4, 0.4], [k * 5.6, 5.6, 4.0], [k * 3, 6.4, 4.2]], [0.36, 0.36], { sides: 6, steps: 18, flat: 0.4 }), b.wear)
        // a garden where the rest should be
        c.add(loft([[6.5, 5.9, 4.2], [6.75, 5.9, 4.2]], { soft: 2.8, sides: 28 }), paint('#8fc06a'))
        c.put({ x: 3.6, y: 6.7, z: 1.2 }, () => { tree(c, [0, 0.4, 0], 3.0, 0); tree(c, [-1.6, 0.2, 1.4], 1.8, 1) })
        c.put({ x: -3.0, y: 6.7, z: 1.0 }, () => { c.add(block(3.2, 2.6, 2.8, [0, 1.3, 0], { soft: 9, bevel: 0.05 }), paint('#fbf3df')).add(slab([[-2.0, 2.5], [0, 4.4], [2.0, 2.5]].toReversed() as [number, number][], -1.7, 3.4), b.wear).add(block(0.9, 1.7, 0.12, [0.6, 0.85, -1.45], { bevel: 0.03 }), paint('#2f7f9a')).add(block(0.8, 0.8, 0.12, [-0.8, 1.5, -1.45], { bevel: 0.03 }), paint('#ffe98a')).add(block(0.4, 1.4, 0.4, [1.0, 3.9, 0.6]), paint('#a9563a')) })
        c.put({ x: 0.9, y: 6.7, z: -2.4 }, () => { const who = paint('#ffb35c'); c.add(egg({ w: 0.55, h: 1.05, d: 0.5, y: 1.1 }).solid(12, 8), who); for (const q of [-1, 1]) c.eye([q * 0.2, 1.5, -0.52], 0.3, 0.34, { lid: 0.3, skin: who }); c.mouth([0, 0.98, -0.52], 0.34, 0.08, { thick: 0.05 }).add(loft([[0.5, 0.3, 0.3, -0.7, 0.8], [1.0, 0.34, 0.34, -0.7, 0.8]], { soft: 2, sides: 10 }), paint('#7fd4c0')).add(worm([[1.05, 0.9, -0.75], [1.6, 1.25, -0.85]], [0.07, 0.07], { sides: 5, steps: 1 }), paint('#7fd4c0')) })
      })
      const go = b.walk([-1, 1].map((k) => ({ hip: [k * 3.4, 20, 0] as Corner, foot: [k * 4.7, 0] as [number, number], r: 3.0, leg: (c: Lump, high: number) => {
        const y = (v: number) => -high * v
        const rings: Ring[] = [[2.0, 2.6, 3.0], [0.4, 3.4, 3.9], [y(0.3), 2.8, 3.1], [y(0.48), 2.5, 2.7], [y(0.52), 2.75, 2.95], [y(0.6), 2.5, 2.65], [y(0.82), 3.0, 3.3], [y(0.86), 3.2, 3.5], [y(0.92), 3.1, 3.5]]
        c.add(loft(rings, { soft: 2.5, sides: 20 }), b.skin).ink(hem(rings[7], { soft: 2.5, sides: 20 }), hem(rings[4], { soft: 2.5, sides: 20 }).slice(3, 15), [[0, y(0.05), -3.95], [0, y(0.3), -3.14], [0, y(0.5), -2.86], [0, y(0.84), -3.42]])
      }, shoe: (c: Lump) => {
        c.add(loft([[0, 2.9, 5.4, -2.4], [0.2, 3.1, 5.6, -2.4], [0.9, 3.1, 5.6, -2.4], [1.0, 2.9, 5.4, -2.4]], { soft: 2.5, sides: 24 }), paint('#f1e6cc')).add(loft([[1.0, 2.8, 5.2, -2.4], [2.4, 2.7, 4.7, -2.0], [3.3, 2.2, 3.0, -0.6], [3.9, 1.9, 2.1, 0]], { soft: 2.4, sides: 24 }), paint('#7a4a34')).ink(hem([1.0, 3.0, 5.5, -2.4], { soft: 2.5, sides: 24 }))
        for (const z of [-5.0, -4.1, -3.2]) c.add(worm([[-1.0, 2.55 + (z + 5) * 0.32, z], [0, 2.95 + (z + 5) * 0.34, z - 0.1], [1.0, 2.55 + (z + 5) * 0.32, z]], [0.13, 0.13], { sides: 5, steps: 4 }), WHITE)
      } })), { stride: 11, lift: 3.4, takes: 1.05 })
      b.blocks.push({ on: top, x: 0, z: 0, r: 6, high: 6.4, low: -3 })
      b.decks.push({ on: top, x: 0, z: 0, w: 10, d: 6.6, y: 6.75 })
      return (m) => {
        const s = go(m)
        top.position.set(s.x * 0.7, 20 + s.drop * 0.6 + Math.sin(m.time * 0.8) * 0.08, s.z * 0.5)
        top.rotation.set(s.z * 0.015, Math.sin(m.time * 0.3) * 0.04, s.x * -0.045 + m.say * Math.sin(m.time * 4) * 0.012)
      }
    },
  },
  tuesday: {
    name: 'Old Tuesday', size: 'vast', high: 128, wide: 205, skins: ['#7f9c86', '#8c8fae', '#a08c86'], wear: '#c0432f', face: 'tired',
    says: ['Is it still raining on my left?', 'Somebody has put a road on me. It tickles where it turns'],
    make(b) {
      const [grass, path] = [b.skin.clone().lerp(paint('#7fae5a'), 0.6), paint('#d8c49a')]
      const back = egg({ w: 118, h: 88, d: 66, y: 12, z: 16, soft: 2.2, up: 2.2, jaw: (s) => 1 - 0.1 * s })
      const hip = egg({ w: 66, h: 74, d: 58, y: 4, z: 20, soft: 2.2, up: 2.2 })
      const high = (x: number, z: number) => Math.max(...([[back, 0], [hip, 118]] as const).map(([e, mid]) => { const r = 1 - Math.abs((x - mid) / e.w) ** 2.2 - Math.abs((z - e.z) / e.d) ** 2.2; return r > 0 ? e.y + e.h * r ** (1 / 2.2) : -9 }))
      const ridge = b.part([0, 0, 0], (c) => {
        c.add(back.solid(38, 20), b.skin).add(hip.solid(28, 16).map((g) => g.translate(118, 0, 0)), b.skin.clone().multiplyScalar(0.94))
        // it has lain here long enough to be on the map
        c.add(back.shell({ low: (a) => 74 + 8 * Math.sin(a * 5), off: 1.2, sides: 38, rows: 5 }), grass).add(hip.shell({ low: (a) => 52 + 7 * Math.sin(a * 4 + 1), off: 1.2, sides: 28, rows: 4 }).map((g) => g.translate(118, 0, 0)), grass)
        for (let i = 0; i < 44; i++) { const v = Math.sin(i * 12.99) * 43758.5; const [x, z] = [-78 + (v - Math.floor(v)) * 236, 2 + ((i * 7.3) % 34)]; const y = high(x, z); if (y > 58) tree(c, [x, y, z], 7 + (i % 4) * 1.6, i) }
        for (const [x, z, n] of [[-30, -4, 0], [-14, -8, 1], [4, -7, 2], [22, -2, 0], [112, 4, 1], [128, 6, 2]]) c.put({ x, y: high(x, z), z, turn: [0, (n - 1) * 0.3, 0] }, () => { c.add(block(9, 8, 8, [0, 2.6, 0], { soft: 9, bevel: 0.2 }), paint(['#fbf3df', '#e9c7a0', '#f0d8d0'][n])).add(slab([[-5.6, 6.4], [0, 11.6], [5.6, 6.4]].toReversed() as [number, number][], -4.8, 9.6), paint(['#c0432f', '#5a6f9a', '#8a5a3c'][n])); for (const q of [-2.2, 2.2]) c.add(block(1.8, 2.2, 0.3, [q, 3.6, -4.05], { bevel: 0.05 }), paint('#ffe98a')) })
        const way = [[-70, -30], [-36, -34], [-8, -26], [26, -22], [48, -12], [30, -6], [0, -13], [-26, -12]].map(([x, z]): Corner => [x, high(x, z) + 0.4, z])
        c.add(worm(way.filter((p) => p[1] > 5), [2.4, 2.4], { sides: 6, steps: 46, flat: 0.8 }), path)
        for (const [x, y] of [[-52, 40], [-20, 30], [40, 34], [66, 22]]) { const z = back.front(x, y); c.ink([[x, y, z - 0.4], [x + 7, y + 5, back.front(x + 7, y + 5) - 0.4], [x + 17, y + 6, back.front(x + 17, y + 6) - 0.4]]) }
      })
      const arm = b.part([0, 0, 0], (c) => { c.add(worm([[-62, 52, -26], [-52, 20, -62], [-92, 9, -76], [-150, 9, -66], [-176, 8, -56]], [19, 17, 13, 11, 9], { sides: 16, steps: 22 }), b.skin.clone().multiplyScalar(1.05)); for (const [i, z] of [-68, -57, -46].entries()) c.add(worm([[-172, 9, z + 6], [-190 - i * 2, 9, z], [-200 + i * 3, 4, z - 2]], [6.4, 6, 4], { sides: 9 }), b.skin) })
      const head = b.part([-124, 40, -26], (c) => {
        const h = egg({ w: 44, h: 38, d: 38, soft: 2.4, up: 2.3, jaw: (s) => 1 - 0.14 * s })
        c.add(h.solid(30, 18), b.skin).add(h.shell({ low: (a) => 24 + 4 * Math.sin(a * 6), off: 2.4, sides: 30, rows: 4 }), grass)
        for (const [x, z, s] of [[-14, -6, 9], [4, 4, 12], [16, -4, 8], [-4, -10, 7]]) tree(c, [x, 35, z], s, s)
        for (const k of [-1, 1]) c.eye([k * 14.5, 5, h.front(14.5, 5) - 3], 15, 13, { lid: 0.46, pupil: [0.34, 0.42] }).brow([k * 15, 16.5, h.front(15, 16) - 2.4], 17, 0, deep(grass, 0.75), 4)
        c.add(ball(17, 13, 16, [1.5, -6, h.front(0, -6) - 3], 14), b.dark).mouth([0, -19.5, h.front(0, -19.5) - 2.6], 32, -0.05, { thick: 1.6, open: 0.24 })
        c.add(ball(8, 15, 11, [43, 2, 4], 11), b.dark)
      })
      b.blocks.push({ on: ridge, x: -40, z: 14, r: 62, high: 90 }, { on: ridge, x: 40, z: 14, r: 62, high: 90 }, { on: ridge, x: 118, z: 18, r: 60, high: 76 }, { on: head, x: 0, z: 0, r: 40, high: 40 }, ...[-60, -80, -100, -120, -140, -160, -180].map((x) => ({ on: arm, x, z: -68, r: 13, high: 22 })))
      return (m) => {
        const breath = Math.sin(m.time * 0.32)
        ridge.scale.set(1, 1 + breath * 0.014, 1 + breath * 0.008)
        head.position.y = 40 + Math.sin(m.time * 0.32 - 0.7) * 0.8
        head.rotation.set(m.say * Math.sin(m.time * 1.6) * 0.02, 0, 0.09 + Math.sin(m.time * 0.32 - 0.9) * 0.008)
      }
    },
  },
} satisfies Record<string, LargeKind>
