/** What stands about in the Layover (layover.ts): each is drawn by itself, around its own foot, with its front to +z. */
import * as T from 'three'
import { TONIGHT } from '@/rules/story/evening'
import { rect } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { dice } from '@/rules/base/rough'
import { made } from '@/engine/paint/finishes'
import { bar, ring } from '@/scene/space/surface'
import type { Corner } from '@/engine/paint/solid'
import { can, orb } from '@/scene/kit/exoparts'
import { box, type Draw, frame, paint, poly, sheet } from '@/scene/kit/kit'

const [PETROL, NIGHT, TEAL, CREAM, BRASS, RED, INK, STEEL, STONE, GOLD, WOOD, LEAF, LEAF2] = ['#1f4a5c', '#15303f', '#2f8f8c', '#f1e4c8', '#d9a03c', '#d5402f', '#23202b', '#aab3bc', '#93877a', '#ffc24a', '#8a5636', '#4f9a64', '#78b85e'].map(paint)
const [WARM, WHITE, PINK, MINT, LAMP] = ['#ffdf9a', '#fff6d8', '#ff8fa8', '#8df0d0', '#ffc766'].map(paint)
const GOODS = [RED, TEAL, GOLD, CREAM, paint('#7a6ac0'), paint('#e58a5a'), paint('#5aa0c8')]

/** Somebody made of stone, who holds up a column and has not once complained. Its nose is worn from people who wanted luck. */
export const crouch = (n: number): Draw => (q) => {
  const [a, b, c] = [paint('#a09385'), paint('#857a6e'), paint('#c2b5a2')].map((v) => made('plaster', v))
  box(q, -2.6, 0, -1.2, 5.2, 1, 4.2, b)
  for (const k of [-1, 1]) {
    q.add(new T.SphereGeometry(1.15, 10, 7).scale(1, 1.1, 1.3).translate(k * 1.4, 2, 1.1), a, 50); box(q, k * 1.4 - 0.7, 1, 1.2, 1.4, 0.8, 1.7, a); for (let i = -1; i <= 1; i++) q.line([k * 1.4 + i * 0.36, 1.1, 2.94], [k * 1.4 + i * 0.36, 1.7, 2.94])
    // arms, all the way up
    bar(q, [k * 1.6, 4.3, 0.4], [k * 2.5, 5.6, 0.9], 1.05, a); bar(q, [k * 2.5, 5.6, 0.9], [k * 1.9, 7.9, 0.8], 0.9, a); box(q, k * 1.9 - 0.8, 7.7, 0, 1.6, 0.6, 1.7, c)
  }
  q.add(new T.SphereGeometry(2, 12, 9).scale(1, 0.95, 0.8).translate(0, 3.2, 0.3), a, 50); q.add(new T.CylinderGeometry(1.5, 1.7, 0.5, 12).scale(1, 1, 0.8).translate(0, 4.5, 0.3), b, 40)
  const tilt = [0.12, -0.08, 0, 0.16, -0.14][n % 5]
  const head = (g: T.BufferGeometry) => g.rotateZ(tilt).translate(0, 5.9, 0.9)
  q.add(head(new T.SphereGeometry(1.45, 12, 9).scale(1, 1.05, 0.92)), a, 50); q.add(head(new T.BoxGeometry(2.5, 0.42, 0.7).translate(0, 0.42, 1)), b, 30); q.add(head(new T.SphereGeometry(0.42, 9, 7).scale(1, 0.9, 1.1).translate(0, -0.05, 1.42)), c, 60)
  for (const k of [-1, 1]) { q.add(head(new T.SphereGeometry(0.34, 9, 6).scale(1.2, 0.6, 0.6).translate(k * 0.6, 0.1, 1.18)), c, 60); if (n % 3 === 0) q.add(head(new T.ConeGeometry(0.4, 1.1, 7).rotateZ(k * -0.6).translate(k * 1.2, 1.2, 0)), b, 40); else if (n % 3 === 1) q.add(head(new T.SphereGeometry(0.55, 8, 6).scale(0.5, 1.1, 1).translate(k * 1.5, 0.1, 0)), a, 60) }
  q.line(...[-0.6, -0.2, 0.2, 0.6].map((x): Corner => [x - tilt * -0.7, 5.12 + (n % 2 ? x * x : -x * x) * 0.35, 2.24]))
  if (n % 2) q.add(new T.SphereGeometry(1.1, 8, 5).scale(1.5, 0.35, 1).translate(1.2, 1, 1.9), paint('#6f8a55'), 40)
}
/** A bench for anybody who bends. */
export const bench: Draw = (q, f) => { for (const x of [-3.8, 0, 3.8]) { box(q, x - 0.25, 0, -0.9, 0.5, 1.5, 1.8, INK); bar(q, [x, 1.4, -0.7], [x, 3.5, -1.3], 0.3, INK) } for (let i = 0; i < 3; i++) box(q, -4.4, 1.5, -0.95 + i * 0.66, 8.8, 0.22, 0.56, WOOD); for (let i = 0; i < 2; i++) box(q, -4.4, 2.3 + i * 0.7, -1.1 - i * 0.16, 8.8, 0.5, 0.2, WOOD); f.line([-4.4, 1.74, 0], [4.4, 1.74, 0]) }
/** Looks at anything, for a dollar. */
export const scope: Draw = (q) => { can(q, 0, 0, 0, 1.1, 0.4, INK, 12); can(q, 0, 0.4, 0, 0.4, 3.6, BRASS, 10, 0.3); q.add(new T.SphereGeometry(1.3, 14, 10).scale(1, 0.95, 1).translate(0, 5, 0), PETROL, 50); for (const k of [-0.6, 0.6]) q.add(new T.CylinderGeometry(0.5, 0.36, 2.2, 10).rotateX(Math.PI / 2).translate(k, 5.2, 1.4), BRASS, 40); box(q, -0.4, 4, 1, 0.8, 0.5, 0.4, STEEL) }
/** What came along, and what it came in. */
export const bag = (n: number): Draw => (q) => {
  const [c, d] = [GOODS[(n * 3) % 7], GOODS[(n * 5 + 2) % 7]]
  const k = n % 7
  if (k < 2) { box(q, -1.6, 0, -0.7, 3.2, 2.3, 1.4, k ? WOOD : c); for (const x of [-1, 0.7]) box(q, x, -0.02, -0.76, 0.3, 2.36, 1.52, d); bar(q, [-0.5, 2.6, 0], [0.5, 2.6, 0], 0.2, INK); box(q, -0.5, 0.9, 0.7, 0.9, 0.7, 0.06, CREAM) }
  else if (k === 2) { q.add(new T.CylinderGeometry(0.9, 0.9, 3.4, 12).rotateZ(Math.PI / 2).translate(0, 0.9, 0), c, 40); for (const x of [-1, 1]) q.add(new T.TorusGeometry(0.93, 0.12, 5, 14).rotateY(Math.PI / 2).translate(x, 0.9, 0), INK, 60) }
  else if (k === 3) { can(q, 0, 0, 0, 1.2, 1.6, CREAM, 14); can(q, 0, 1.5, 0, 1.36, 0.5, d, 14); for (const e of [-1, 1]) { orb(q, e * 0.4, 0.9, 1.2, 0.26, WHITE, 8); orb(q, e * 0.4, 0.9, 1.42, 0.11, INK, 6) } }
  else if (k === 4) { q.add(new T.SphereGeometry(1.3, 12, 8).scale(1, 0.95, 1).translate(0, 1.2, 0), c, 60); q.add(new T.ConeGeometry(0.7, 1, 8).rotateX(Math.PI).translate(0, 2.7, 0), c, 40); can(q, 0, 2.1, 0, 0.4, 0.24, GOLD, 8) }
  else if (k === 5) { box(q, -1.4, 0.7, -0.8, 2.8, 2, 1.6, d); for (const [x, z] of [[-1, -0.4], [1, -0.4], [-1, 0.4], [1, 0.4]]) { bar(q, [x, 0.8, z], [x * 1.3, 0.1, z * 1.6], 0.26, LEAF); orb(q, x * 1.3, 0.14, z * 1.7, 0.24, LEAF, 6) } }
  else { box(q, -1.2, 0, -1.2, 2.4, 2.2, 2.4, made('wood', '#c98f56', { wear: 1 })); for (const y of [0.1, 1.7]) box(q, -1.3, y, -1.3, 2.6, 0.3, 2.6, WOOD); sheet(q, -0.7, 0.6, 1.24, 1.4, 1, CREAM) }
}
/** A cart with somebody’s whole life on it. */
export const cart = (n: number): Draw => (q, f) => { box(q, -2.2, 0.9, -3.4, 4.4, 0.3, 6.8, BRASS); for (const x of [-1.8, 1.8]) for (const z of [-2.8, 2.8]) can(q, x, 0, z, 0.45, 0.8, INK, 9); for (const z of [-3.2, 3.2]) { for (const x of [-2, 2]) bar(q, [x, 1.2, z], [x, 7.4, z], 0.22, BRASS); bar(q, [-2, 7.4, z], [2, 7.4, z], 0.22, BRASS) } for (const x of [-2, 2]) bar(q, [x, 7.4, -3.2], [x, 7.4, 3.2], 0.22, BRASS); let y = 1.2; for (let i = 0; i < 5; i++) { const w = 3.4 - i * 0.3; const h = 1.1 + ((i + n) % 2) * 0.5; box(q, -w / 2 + (i % 2) * 0.2, y, -w * 0.6, w, h, w * 1.3, GOODS[(i * 2 + n) % 7]); box(q, -w / 2 + 0.6, y - 0.01, -w * 0.62, 0.4, h + 0.02, w * 1.34, INK, false); y += h } f.line([-2, 4, -3.2], [2, 4, -3.2]) }

/** The lockers, twelve across. body and what glows out of them. */
export const lockers = (): { body: Draw; lamps: Draw } => ({
  body: (q, f) => {
    const [w, h] = [3.6, 3.4]
    box(q, -24, 0, 0, 48, 10.6, 0.9, PETROL)
    for (let i = 0; i < 13; i++) for (let j = 0; j < 3; j++) {
      const [x, y, n] = [-23.4 + i * w, 0.3 + j * h, (i * 7 + j * 5) % 11]
      const c = n === 3 ? RED : n === 7 ? GOLD : n % 2 ? TEAL : paint('#3f7f86')
      if (n === 5) { sheet(q, x + 0.1, y + 0.1, 0.93, w - 0.2, h - 0.2, INK); poly(q, [[x + 0.1, y + 0.1, 0.95], [x - 1.3, y + 0.1, 3.4], [x - 1.3, y + h - 0.1, 3.4], [x + 0.1, y + h - 0.1, 0.95]], c); continue }
      box(q, x + 0.1, y + 0.1, 0.9, w - 0.2, h - 0.2, 0.3, c); f.line([x + 2.7, y + 1.2, 1.24], [x + 2.7, y + 2, 1.24]); for (let k = 0; k < 3; k++) f.line([x + 0.6, y + 2.4 + k * 0.24, 1.24], [x + 2.2, y + 2.4 + k * 0.24, 1.24])
      if (n === 9) { const p: Corner[] = [[x + 1.8, y + 0.4, 1.1], [x + 1.6, y - 0.6, 1.8], [x + 2.4, y - 1.4, 2.1], [x + 2, y - 2, 2.6]]; for (let k = 1; k < 4; k++) bar(q, p[k - 1], p[k], 0.6 - k * 0.1, paint('#8a6ac0')) }
      if (n === 10) for (let k = 0; k < 4; k++) q.add(new T.SphereGeometry(0.4, 7, 5).scale(1, 1.8 - k * 0.2, 0.5).translate(x + 0.7 + k * 0.7, y - 0.1, 1.2), LEAF2, 60)
    }
    box(q, -24.4, 10.4, -0.1, 48.8, 0.6, 1.8, BRASS)
  },
  lamps: (q) => { for (let i = 0; i < 13; i++) for (let j = 0; j < 3; j++) { const n = (i * 7 + j * 5) % 11; const [x, y] = [-23.4 + i * 3.6, 0.3 + j * 3.4]; if (n === 5) for (const k of [-1, 1]) orb(q, x + 1.8 + k * 0.5, y + 1.8, 1, 0.3, WARM, 8); else if (n !== 7) orb(q, x + 2.7, y + 2.5, 1.25, 0.14, n % 3 ? MINT : PINK, 5) } },
})
/** It is 40 feet high now. It was a present, and it was in a cup. */
export const bob: Draw = (q, f) => {
  const at = (u: number): T.Vector3 => new T.Vector3(Math.sin(u * 5.2) * 2.6 * (1 - u * 0.3) + u * 2.4, 2 + u * 36, Math.cos(u * 4.4) * 2.2 * u + u * 3)
  const n = 22
  const skin = paint('#5f9a5a')
  for (let i = 0; i < n; i++) { const [a, b] = [at(i / n), at((i + 1) / n)]; const r = (u: number) => 2.5 * (1 - u) ** 0.8 + 0.75; const g = new T.CylinderGeometry(r((i + 1) / n), r(i / n), a.distanceTo(b) * 1.06, 10, 1).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); q.add(g, i % 2 ? skin : paint('#6aa863'), 50) }
  // roots that found the way out
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + 0.3; const p = (r: number, y: number): Corner => [Math.cos(a + r * 0.03) * r, y, Math.sin(a + r * 0.03) * r]; bar(q, p(1.4, 4.4), p(5, 2.9), 1.5, skin); bar(q, p(5, 2.9), p(9.2, 2.6), 1.1, skin); bar(q, p(9.2, 2.6), p(10.6, 0.2), 0.8, skin) }
  // leaves, each a boat
  for (let i = 0; i < 17; i++) {
    const u = 0.16 + (i / 17) * 0.76
    const [o, a, l] = [at(u), i * 2.4, 13 - u * 5.6]
    const w = l * 0.24
    const p = (k: number, e: number): Corner => { const [r, y] = [k * l, Math.sin(k * 2.5) * l * 0.34 - k * k * l * 0.2 + Math.abs(e) * 0.8]; const c = e * w * Math.sin(Math.min(1, k * 1.1) * Math.PI) ** 0.7; return [o.x + Math.cos(a) * r - Math.sin(a) * c, o.y + y, o.z + Math.sin(a) * r + Math.cos(a) * c] }
    const c = i % 3 ? LEAF : LEAF2
    for (let k = 0; k < 7; k++) { const [s, t] = [k / 7, (k + 1) / 7]; for (const e of [-1, 1]) q.triangles([p(s, 0), p(t, 0), p(t, e), p(s, 0), p(t, e), p(s, e)], e > 0 ? c : c.clone().multiplyScalar(0.84)) }
    q.line(...Array.from({ length: 8 }, (_, k) => p(k / 7, 1))); q.line(...Array.from({ length: 8 }, (_, k) => p(k / 7, -1))); f.line(...Array.from({ length: 8 }, (_, k) => p(k / 7, 0)))
  }
  // and the head of it, which turns to whoever has water
  const top = at(1)
  const head = (g: T.BufferGeometry) => g.rotateX(0.5).translate(top.x, top.y + 2.6, top.z + 0.8)
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; q.add(head(new T.SphereGeometry(1, 10, 7).scale(1.7, 4.4, 0.6).translate(0, 4.4, 0).rotateZ(a)), i % 2 ? paint('#b98cff') : paint('#9a6ce0'), 50) }
  q.add(head(new T.SphereGeometry(3.3, 16, 11).scale(1, 1, 0.8).translate(0, 0, 0.6)), paint('#ffcf6b'), 60)
  for (const k of [-1, 1]) { q.add(head(new T.SphereGeometry(0.95, 12, 9).scale(1, 1.15, 0.5).translate(k * 1.15, 0.6, 2.9)), WHITE, 60); q.add(head(new T.SphereGeometry(0.4, 9, 7).scale(1, 1, 0.5).translate(k * 1.05, 0.4, 3.4)), INK, 60); q.add(head(new T.BoxGeometry(1.7, 0.3, 0.3).rotateZ(k * -0.22).translate(k * 1.2, 2, 2.9)), INK, 30) }
  q.add(head(new T.TorusGeometry(1, 0.17, 6, 12, Math.PI).rotateZ(Math.PI).translate(0, -0.8, 3)), INK, 60)
}
/** Where one would ask, if anybody were in. Four boards on top say the same thing. */
export const info: Draw = (q, f) => {
  q.prism(ring(8, 7.6).map(([x, z]): Point => [x, z]), 0, 0.7, STONE); q.prism(ring(8, 6.8), 0.7, 11.6, PETROL, made('tile', '#2f7f86', { size: 2, wear: 2 })); q.prism(ring(8, 7.4), 3.6, 4.2, BRASS); q.prism(ring(8, 8.2), 11.4, 14.4, PETROL); for (const y of [11.2, 14.3]) q.prism(ring(8, 8.6), y, y + 0.5, BRASS)
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; const at = (u: number, y: number, d: number): Corner => [Math.cos(a) * u + Math.sin(a) * d, y, -Math.sin(a) * u + Math.cos(a) * d]; for (let n = 0; n < 9; n++) poly(q, [at(-2.5, 4.3 + n * 0.72, 6.42), at(2.5, 4.3 + n * 0.72, 6.42), at(2.5, 4.96 + n * 0.72, 6.42), at(-2.5, 4.96 + n * 0.72, 6.42)], n % 2 ? STEEL : paint('#98a2ac')); for (const u of [-2.7, 2.7]) bar(q, at(u, 4.2, 6.5), at(u, 11, 6.5), 0.4, BRASS)
    // cobwebs, in the corner where nobody has dusted
    for (let n = 1; n < 5; n++) f.line(at(2.5 - n * 0.5, 10.9, 6.6), at(2.5 - n * 0.3, 10.9 - n * 0.3, 6.6), at(2.5, 10.9 - n * 0.5, 6.6))
    // the board
    box(q, 0, 0, 0, 0.001, 0.001, 0.001, INK, false); poly(q, [at(-9, 16.6, 9), at(9, 16.6, 9), at(9, 32.6, 9), at(-9, 32.6, 9)], paint('#15222d')); for (let n = 0; n < 6; n++) { const y = 28.3 - n * 1.75; poly(q, [at(-8.4, y - 0.8, 9.05), at(8.4, y - 0.8, 9.05), at(8.4, y + 0.8, 9.05), at(-8.4, y + 0.8, 9.05)], paint(n % 2 ? '#1d2f3c' : '#22384a'), false); f.line(at(-8.4, y, 9.24), at(8.4, y, 9.24)) } }
  for (const [y, h, r] of [[16, 0.9, 9.6], [32.4, 1, 9.6]]) q.prism(rect(-r, -r, r * 2, r * 2), y, y + h, BRASS); for (const x of [-9.2, 9.2]) for (const z of [-9.2, 9.2]) box(q, x - 0.5, 16, z - 0.5, 1, 17, 1, BRASS)
  can(q, 0, 14, 0, 1.6, 2.4, BRASS, 12); can(q, 0, 33.4, 0, 3, 0.8, PETROL, 16, 2); orb(q, 0, 35.6, 0, 1.8, RED, 14); q.add(new T.TorusGeometry(2.6, 0.22, 6, 22).rotateX(1.2).translate(0, 35.6, 0), BRASS, 60)
}
/** Whoever put this together did so for eight different kinds of hour. Its hands are apart, since they move. */
export const dial: Draw = (q, f) => {
  q.add(new T.TorusGeometry(9.4, 1, 10, 40).translate(0, 0, 0.7), BRASS, 40); q.add(new T.CylinderGeometry(9.4, 9.4, 1, 40).rotateX(Math.PI / 2).translate(0, 0, 0.5), PETROL, 40)
  for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2; const [r, w] = i % 5 ? [7.7, 0.16] : [6.8, 0.34]; const [s, c] = [Math.sin(a), Math.cos(a)]; const at = (l: number, e: number): Corner => [s * l + c * e, c * l - s * e, 1.36]; poly(q, [at(r, -w), at(8.4, -w), at(8.4, w), at(r, w)], i % 5 ? INK : RED, false); void f }
  for (const [x, y, r] of [[-3, -3, 1.9], [3.1, 2.7, 1.5]]) { q.add(new T.TorusGeometry(r, 0.14, 5, 20).translate(x, y, 1.36), INK, 60); q.add(new T.CircleGeometry(r, 20).translate(x, y, 1.37), CREAM, 90); bar(q, [x, y, 1.42], [x + r * 0.6, y + r * 0.5, 1.42], 0.14, RED) }
}
const hand = (l: number, w: number, c: T.Color, tip: 0 | 1 | 2): Draw => (q) => { poly(q, [[-w, -1.4, 0], [w, -1.4, 0], [w * 0.5, l, 0], [-w * 0.5, l, 0]], c); if (tip === 1) q.add(new T.TorusGeometry(0.8, 0.22, 5, 14).translate(0, l * 0.72, 0), c, 60); else if (tip) poly(q, [[-0.8, l - 1.4, 0], [0.8, l - 1.4, 0], [0, l + 0.6, 0]], c); q.add(new T.CircleGeometry(0.7, 12).translate(0, 0, 0.03), c, 60) }
export const HANDS = [hand(7.4, 0.34, INK, 0), hand(5, 0.46, PETROL, 1), hand(8, 0.12, RED, 0), hand(6, 0.3, BRASS, 2), hand(3.6, 0.5, RED, 2)]
/** Hangs from the roof, from where its own chain begins. */
export const lamp: { body: Draw; lamps: Draw } = {
  body: (q) => { bar(q, [0, 0, 0], [0, 44, 0], 0.4, INK); q.add(new T.TorusGeometry(6.4, 0.5, 8, 28).rotateX(Math.PI / 2), BRASS, 50); q.add(new T.TorusGeometry(3.6, 0.36, 8, 22).rotateX(Math.PI / 2).translate(0, 3, 0), BRASS, 50); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; bar(q, [Math.cos(a) * 6.4, 0, Math.sin(a) * 6.4], [0, 8, 0], 0.24, BRASS) } can(q, 0, 7.4, 0, 1.2, 1.4, BRASS, 12) },
  lamps: (q) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; orb(q, Math.cos(a) * 6.4, 1.2, Math.sin(a) * 6.4, 0.9, WARM, 8) } for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; orb(q, Math.cos(a) * 3.6, 4, Math.sin(a) * 3.6, 0.8, LAMP, 8) } },
}
/** Behind the counter: ovens, pots, pipes, a shelf for every mouth, and a hatch. Its front is open, 84 feet wide and 18 deep. */
export const kitchen: Draw = (q, f) => {
  q.flat(rect(-42, -18, 84, 18), () => 0.04, made('checker', '#cfc3aa', { size: 1.5, wear: 2 }))
  // the wall at the back, around a door that is behind some crates: see late.ts
  if (!TONIGHT.on) box(q, -42, 0, -18.6, 84, 19, 0.7, made('tile', '#e8dcc0', { size: 1, wear: 2 }), false)
  else { const c = made('tile', '#e8dcc0', { size: 1, wear: 2 }); box(q, -42, 0, -18.6, 4, 19, 0.7, c, false); box(q, -33, 0, -18.6, 75, 19, 0.7, c, false); box(q, -38, 8, -18.6, 5, 11, 0.7, c, false) }
  for (const x of [-42.6, 42]) box(q, x, 0, -18, 0.6, 19, 18, made('tile', TEAL, { size: 2, wear: 2 }), false); q.flat(rect(-42, -18, 84, 18), () => 18.8, NIGHT, true)
  // three stoves, a hood over all of them, and it goes somewhere
  for (const x of [-24, -15, -6]) { box(q, x - 3.6, 0.8, -17, 7.2, 3.2, 5, INK); box(q, x - 3.8, 4, -17.2, 7.6, 0.3, 5.4, STEEL); sheet(q, x - 2.6, 1.3, -11.96, 5.2, 1.9, paint('#5a2f2a')); frame(q, x - 2.6, 1.3, -11.94, 5.2, 1.9); can(q, x - 1.6, 4.3, x === -15 ? -13.4 : -14.6, 1.5, 2.1, [STEEL, RED, BRASS][Math.abs(x) % 3], 14); can(q, x + 1.9, 4.3, -14.2, 1.1, 1.3, STEEL, 12); bar(q, [x - 0.4, 6.2, -14.4], [x + 0.8, 8, -13.6], 0.16, WOOD) }
  q.prism(rect(-29, -18, 28, 7), 11, 12, STEEL); poly(q, [[-29, 12, -11], [-1, 12, -11], [-8, 17, -15], [-22, 17, -15]], STEEL); for (const x of [-26, -20, -14, -8]) { can(q, x, 12, -16, 0.9, 7, BRASS, 10); q.add(new T.TorusGeometry(1.2, 0.3, 6, 12).rotateX(Math.PI / 2).translate(x, 15, -16), RED, 60) }
  // shelves of what the soup was before
  const roll = dice(77)
  for (let k = 0; k < 3; k++) { box(q, 2, 5.4 + k * 3.2, -18, 20, 0.3, 2.6, WOOD); for (let i = 0; i < 12; i++) { const [x, c, h] = [3 + i * 1.62, GOODS[Math.floor(roll() * 7)], 1 + roll() * 1.2]; if (roll() < 0.12) continue; if (i % 3) { can(q, x, 5.7 + k * 3.2, -16.8, 0.55, h, c, 9); can(q, x, 5.7 + k * 3.2 + h, -16.8, 0.42, 0.3, INK, 9) } else { orb(q, x, 6.4 + k * 3.2, -16.8, 0.7, c, 9); if (roll() < 0.4) { orb(q, x, 6.5 + k * 3.2, -16.2, 0.28, WHITE, 7); orb(q, x, 6.5 + k * 3.2, -15.96, 0.12, INK, 5) } } } }
  box(q, 2, 0, -18, 20, 3.8, 4, made('tile', RED, { wear: 1 })); box(q, 1.8, 3.8, -18.2, 20.4, 0.35, 4.6, STEEL); for (let i = 0; i < 7; i++) can(q, 4 + i * 2.6, 4.15, -15.6, 0.9 - (i % 2) * 0.3, 0.5 + (i % 3) * 0.6, i % 2 ? CREAM : STEEL, 11)
  // the hatch. The kitchen behind it can see you
  box(q, 25, 3.8, -18.2, 10, 7.6, 1, BRASS); sheet(q, 26, 4.6, -17.1, 8, 6, paint('#120c18')); box(q, 24.6, 3.4, -18, 10.8, 0.5, 2.6, STEEL); for (let i = 0; i < 6; i++) { bar(q, [25.8 + i * 1.6, 11.4, -16.9], [25.8 + i * 1.6, 10.2, -16.7], 0.1, INK); sheet(q, 25.4 + i * 1.6, 9.2, -16.7, 0.9, 1.1, i % 2 ? CREAM : paint('#ffd0c0')) }
  // what hangs from the ceiling, and three hams that were somebody
  bar(q, [-40, 14, -8], [40, 14, -8], 0.3, INK); for (let i = 0; i < 17; i++) { const x = -38 + i * 4.7; const k = i % 5; bar(q, [x, 14, -8], [x, 12.6, -8], 0.12, INK); if (k === 0) { q.add(new T.SphereGeometry(1, 9, 7).scale(0.9, 1.5, 0.9).translate(x, 11.2, -8), paint('#c96a5a'), 60); can(q, x, 12.3, -8, 0.24, 0.6, CREAM, 6) } else if (k === 1) { can(q, x, 11.2, -8, 1.2, 1.2, BRASS, 12, 0.9) } else if (k === 2) { for (let n = 0; n < 4; n++) orb(q, x + (n % 2 ? 0.2 : -0.2), 12.2 - n * 0.7, -8, 0.42, n % 2 ? CREAM : paint('#d9b8d0'), 7) } else if (k === 3) { bar(q, [x, 12.6, -8], [x, 10.4, -8], 0.2, STEEL); orb(q, x, 10, -8, 0.6, STEEL, 8) } else { q.add(new T.ConeGeometry(0.6, 2, 7).rotateX(Math.PI).translate(x, 11.6, -8), LEAF, 40) } }
  for (let i = 0; i < 5; i++) { f.line([i < 2 && TONIGHT.on ? -33 : -42, 4 + i * 3, -17.86], [42, 4 + i * 3, -17.86]); if (i < 2 && TONIGHT.on) f.line([-42, 4 + i * 3, -17.86], [-38, 4 + i * 3, -17.86]) }
}
/** What it takes to put a ship together again, and some of what was left over the last times. deep: along z, wide: along x, and as high as that. */
export const workshop = (deep: number, wide: number, high: number): Draw => (q, f) => {
  const [w, wall] = [wide / 2, made('plates', '#54707e', { size: 3, wear: 2 })]
  q.flat(rect(-w, -deep, wide, deep), () => 0.04, made('concrete', '#8a8f92', { size: 2, wear: 3 }))
  for (const x of [-w - 0.6, w]) box(q, x, 0, -deep, 0.6, high, deep, wall, false)
  // the back wall, and a door in it as wide as a barn, half open on nothing at all
  box(q, -w, 0, -deep - 0.6, 6, high, 0.6, wall, false); box(q, w - 6, 0, -deep - 0.6, 6, high, 0.6, wall, false); box(q, -w, 34, -deep - 0.6, wide, high - 34, 0.6, wall, false); q.flat(rect(-w, -deep, wide, deep), () => high, NIGHT, true)
  for (let i = 0; i < 6; i++) box(q, -w + 6, 34 - i * 3 - 3, -deep - 0.4, wide - 12, 2.8, 0.5, i % 2 ? STEEL : paint('#98a2ac')); for (const k of [-1, 1]) box(q, k * (w - 6) - 0.8, 0, -deep - 0.2, 1.6, 34, 1.2, GOLD); box(q, -w + 5, 33, -deep - 0.2, wide - 10, 1.8, 1.6, GOLD); box(q, -w + 6, 0, -deep, wide - 12, 0.5, 1, made('checker', GOLD, { size: 1 }))
  // stripes on the floor, for a circle nobody stays out of
  for (let i = 0; i < 26; i++) if (i % 2) { const [a, b] = [i, i + 1].map((v) => (v / 26) * Math.PI * 2); const at = (r: number, t: number): Point => [6 + Math.cos(t) * r, -32 + Math.sin(t) * r]; q.flat([at(15, a), at(16.6, a), at(16.6, b), at(15, b)], () => 0.09, GOLD) }
  // a lift with four arms
  for (const k of [-1, 1]) { box(q, 6 + k * 17 - 1.4, 0, -33.6, 2.8, 24, 3.2, GOLD); box(q, 6 + k * 17 - 1.8, 0, -34, 3.6, 1, 4, INK); for (const z of [-38, -27]) bar(q, [6 + k * 16, 8.6, -32], [6 + k * 6, 8.6, z], 1.2, STEEL); for (let i = 0; i < 7; i++) f.line([6 + k * 17 - 1.4, 3 + i * 3, -30.38], [6 + k * 17 + 1.4, 3 + i * 3, -30.38]) }
  // a crane, that goes along the ceiling
  for (const z of [-14, -50]) box(q, -w, 43, z - 1, wide, 2.4, 2, GOLD); box(q, -6, 40.6, -52, 5, 2.6, 40, paint('#e0a23c')); box(q, -7, 37.6, -30, 7, 3.4, 6, RED); bar(q, [-3.5, 37.6, -27], [-3.5, 27, -27], 0.4, INK); q.add(new T.TorusGeometry(1.5, 0.45, 7, 14, 4.6).translate(-3.5, 25.4, -27), INK, 60)
  // an engine on a chain, with its wires out
  q.add(new T.CylinderGeometry(3, 3.8, 6, 14).translate(-3.5, 20, -27), STEEL, 40); q.add(new T.TorusGeometry(3.6, 0.5, 7, 18).rotateX(Math.PI / 2).translate(-3.5, 21, -27), BRASS, 60); for (let i = 0; i < 6; i++) { const a = i * 1.05; bar(q, [-3.5 + Math.cos(a) * 3, 17.4, -27 + Math.sin(a) * 3], [-3.5 + Math.cos(a) * (3.4 + (i % 2)), 14.4 - (i % 3), -27 + Math.sin(a) * 3.6], 0.26, GOODS[i]) }
  // a wall of tools, each with its outline, and most of them gone
  for (const x of [-w + 0.1]) for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const [y, z] = [5 + j * 4, -8 - i * 5]; if ((i + j) % 4 === 3) { f.line([x, y, z], [x, y + 2.4, z], [x, y + 2.4, z + 1.4], [x, y, z + 1.4], [x, y, z]); continue } if ((i + j) % 3 === 0) { bar(q, [x + 0.2, y, z], [x + 0.2, y + 2.8, z], 0.4, STEEL); q.add(new T.TorusGeometry(0.7, 0.24, 6, 12, 4.8).rotateY(Math.PI / 2).translate(x + 0.2, y + 3.1, z), STEEL, 60) } else if ((i + j) % 3 === 1) { bar(q, [x + 0.2, y, z], [x + 0.2, y + 2.4, z], 0.34, WOOD); box(q, x, y + 2.2, z - 1, 0.7, 0.9, 2, INK) } else { bar(q, [x + 0.2, y, z], [x + 0.2, y + 1.4, z], 0.6, RED); bar(q, [x + 0.2, y + 1.4, z], [x + 0.2, y + 3.2, z], 0.22, STEEL) } }
  // a red chest, barrels, and a heap of what did not go back in
  box(q, -w + 1.5, 0, -46, 4, 6, 12, RED); for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) { box(q, -w + 5.5, 0.4 + i * 0.92, -45.7 + k * 6, 0.16, 0.8, 5.4, paint('#e8604c')); bar(q, [-w + 5.8, 0.8 + i * 0.92, -44 + k * 6], [-w + 5.8, 0.8 + i * 0.92, -42 + k * 6], 0.14, STEEL) }
  for (const [x, z, c] of [[w - 3, -6, RED], [w - 6.2, -5, TEAL], [w - 3.4, -9.4, GOLD]] as const) { can(q, x, 0, z, 1.5, 4.2, c, 12); for (const y of [1.2, 2.8]) q.add(new T.TorusGeometry(1.52, 0.12, 4, 14).rotateX(Math.PI / 2).translate(x, y, z), INK, 60) }
  const roll = dice(5)
  for (let i = 0; i < 26; i++) { const [x, z, y] = [w - 4 - roll() * 9, -50 - roll() * 10, roll() * 3.4 * (1 - i / 40)]; const c = [STEEL, BRASS, RED, TEAL, INK][i % 5]; if (i % 3 === 0) q.add(new T.TorusGeometry(0.9 + roll(), 0.3, 6, 12).rotateX(roll() * 3).rotateY(roll() * 3).translate(x, y + 0.6, z), c, 60); else if (i % 3 === 1) q.add(new T.CylinderGeometry(0.5, 0.5, 3, 8).rotateX(roll() * 3).rotateZ(roll() * 3).translate(x, y + 0.6, z), c, 40); else q.add(new T.BoxGeometry(1.8, 0.8, 1.4).rotateX(roll() * 3).rotateY(roll() * 3).translate(x, y + 0.6, z), c, 30) }
}
/** A chest on wheels, with a radio on it that only gets one station. */
export const trolley: Draw = (q) => { box(q, -2.6, 0.8, -1.3, 5.2, 3.4, 2.6, RED); for (let i = 0; i < 3; i++) { box(q, -2.4, 1 + i * 1.04, 1.3, 4.8, 0.9, 0.14, paint('#e8604c')); bar(q, [-0.8, 1.5 + i * 1.04, 1.55], [0.8, 1.5 + i * 1.04, 1.55], 0.13, STEEL) } for (const x of [-2, 2]) for (const z of [-0.9, 0.9]) can(q, x, 0, z, 0.4, 0.8, INK, 8); box(q, -2, 4.2, -0.5, 2.2, 1.3, 1, TEAL); q.add(new T.CylinderGeometry(0.4, 0.4, 0.1, 10).rotateX(Math.PI / 2).translate(-1.4, 4.85, 0.54), CREAM, 40); bar(q, [-0.1, 5.5, 0], [0.8, 7.4, 0], 0.08, STEEL); can(q, 1.4, 4.2, 0, 0.5, 1, GOLD, 10) }
/** One shop, sixteen feet of it, with its window lit from behind. n: what it has. */
export const shop = (n: number): Draw => (q, f) => {
  const c = [TEAL, RED, PETROL, paint('#c97a3a')][n % 4]
  for (const k of [-1, 1]) { box(q, k * 8.7 - 0.7, 0, 0, 1.4, 14, 1.5, c); box(q, k * 8.7 - 0.9, 0, 0, 1.8, 1.4, 1.9, STONE, false) } box(q, -9.4, 10.6, 0, 18.8, 3.4, 1.6, NIGHT); for (const y of [10.4, 13.8]) box(q, -9.6, y, 0, 19.2, 0.4, 1.9, BRASS, false); box(q, -8, 0, 0, 16, 1.4, 1.1, c)
  for (const x of [-3, 3]) box(q, x - 0.2, 1.4, 0, 0.4, 9, 0.5, BRASS, false); f.line([-8, 8.4, 0.4], [8, 8.4, 0.4])
  // goods, in front of the light
  const roll = dice(n * 7 + 3)
  for (const y of [1.4, 4.6]) { box(q, -7.8, y, 0.24, 4.6, 0.2, 0.9, WOOD, false); box(q, 3.4, y, 0.24, 4.4, 0.2, 0.9, WOOD, false); for (const x0 of [-7.4, 3.8]) for (let i = 0; i < 4; i++) { const [x, g] = [x0 + i * 1.12, GOODS[Math.floor(roll() * 7)]]; const k = (n + i) % 4; if (k === 0) can(q, x, y + 0.2, 0.7, 0.42, 0.9 + roll() * 1.2, g, 8, 0.2); else if (k === 1) orb(q, x, y + 0.75, 0.7, 0.55, g, 8); else if (k === 2) box(q, x - 0.4, y + 0.2, 0.4, 0.8, 0.8 + roll(), 0.7, g); else q.add(new T.ConeGeometry(0.5, 1.5, 7).translate(x, y + 0.95, 0.7), g, 40) } }
  // the door, and whoever is inside
  const s = INK; orb(q, 0.7, 5, 0.3, 0.9, s, 9, 1.1); q.add(new T.CylinderGeometry(0.7, 1.3, 3, 9).scale(1, 1, 0.3).translate(0.7, 2.9, 0.3), s, 40); if (n % 2) for (const k of [-1, 1]) bar(q, [0.7 + k * 0.5, 5.6, 0.3], [0.7 + k * 1.1, 6.8, 0.3], 0.16, s)
}
/** Two rows of round beds in a wall, twenty feet of them. Some have feet hanging out, and not always two. */
export const capsules = (n: number): { body: Draw; lamps: Draw } => ({
  body: (q) => {
    box(q, -10.6, 0, 0, 21.2, 11.4, 0.8, PETROL)
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const [x, y, k] = [-7.8 + i * 5.2, 3 + j * 5.4, (i * 3 + j * 5 + n) % 7]
      q.add(new T.TorusGeometry(2.2, 0.36, 8, 22).translate(x, y, 0.9), [BRASS, CREAM, TEAL][(i + j + n) % 3], 40)
      if (k === 1 || k === 4) for (let t = 0; t < (k === 1 ? 2 : 3); t++) { const u = x - 0.7 + t * 0.7; bar(q, [u, y - 1, 0.8], [u, y - 1.2, 2.3], 0.44, [LEAF2, paint('#c8a0d8')][t % 2 ? 0 : k % 2]); q.add(new T.SphereGeometry(0.42, 8, 6).scale(0.9, 1.5, 0.7).translate(u, y - 0.9, 2.5), [LEAF2, paint('#c8a0d8')][t % 2 ? 0 : k % 2], 60) }
      if (k === 2 || k === 5) for (let t = 0; t < 6; t++) box(q, x - 2 + t * 0.68, y - 1.7 + Math.abs(t - 2.5) * 0.2, 0.86, 0.62, 3.4 - Math.abs(t - 2.5) * 0.4, 0.16, t % 2 ? RED : CREAM, false)
      if (!j) box(q, x - 0.9, 5.4, 0.8, 1.8, 0.2, 0.7, BRASS, false)
    }
  },
  lamps: (q) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const k = (i * 3 + j * 5 + n) % 7; q.add(new T.CircleGeometry(1.95, 20).translate(-7.8 + i * 5.2, 3 + j * 5.4, 0.84), k === 3 || k === 6 ? paint('#12202b') : k === 0 ? paint('#a8e8f0') : WARM, 90) } },
})
/** Two dollars, no refunds, no questions. */
export const surprise: Draw = (q, f) => {
  q.prism(rect(-2.6, -1.6, 5.2, 3.2), 0, 8.8, paint('#7a6ac0'), paint('#6a5ab4')); box(q, -2.9, 8.6, -1.8, 5.8, 1, 3.6, GOLD); q.add(new T.SphereGeometry(2, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 9.6, 0), paint('#a8e8f0'), 40)
  sheet(q, -2.1, 3, 1.64, 3.2, 5, paint('#171226')); frame(q, -2.1, 3, 1.66, 3.2, 5); for (let i = 0; i < 12; i++) q.add(new T.IcosahedronGeometry(0.32, 1).translate(-1.6 + (i % 3) * 1.05, 3.7 + Math.floor(i / 3) * 1.15, 1.8), [PINK, LEAF2, GOLD, paint('#7cc8ff')][(i * 5) % 4], 60)
  box(q, -2.1, 1, 1.6, 4.2, 1.2, 0.2, INK); box(q, 1.4, 4.6, 1.6, 0.8, 2.2, 0.24, STEEL); f.line([1.8, 5, 1.88], [1.8, 6.2, 1.88]); orb(q, 1.8, 7.4, 1.7, 0.3, RED, 7)
}
/** The Long Weekend: five decks, two funnels, a slide into a pool, and hardly a light on. Along x, with its bow to +x. */
export const liner = (): { body: Draw; lamps: Draw } => ({
  body: (q, f) => {
    const [white, trim] = [made('plates', '#ece4d2', { size: 5, wear: 2 }), paint('#c9bfae')]
    const plan = (l0: number, l1: number, w: number): Point[] => [[l0, -w * 0.7], [l0 + 8, -w], [l1 - 40, -w], [l1 - 14, -w * 0.62], [l1, 0], [l1 - 14, w * 0.62], [l1 - 40, w], [l0 + 8, w], [l0, w * 0.7]]
    q.prism(plan(-96, 104, 17), 0, 13, white); q.prism(plan(-90, 92, 14), -9, 0, TEAL); q.prism(plan(-80, 74, 9), -15, -9, PETROL); q.prism(plan(-97, 106, 17.6), 12.4, 14, RED)
    for (let i = 0; i < 4; i++) { const [a, b, w] = [-84 + i * 9, 62 - i * 12, 15 - i * 1.6]; q.prism(plan(a, b, w), 14 + i * 7, 20 + i * 7, white); q.prism(plan(a - 2, b + 3, w + 1.4), 20 + i * 7, 21 + i * 7, trim) }
    for (const x of [-34, -6]) { q.add(new T.CylinderGeometry(5, 6, 18, 18).rotateZ(0.16).translate(x, 50, 0), RED, 40); q.add(new T.CylinderGeometry(5.2, 5.3, 4, 18).rotateZ(0.16).translate(x - 1.2, 57, 0), INK, 40); q.add(new T.CylinderGeometry(5.5, 5.6, 1.6, 18).rotateZ(0.16).translate(x + 0.2, 49, 0), CREAM, 40) }
    bar(q, [22, 42, 0], [18, 70, 0], 0.9, trim); bar(q, [12, 60, 0], [28, 61, 0], 0.5, trim); q.add(new T.SphereGeometry(5, 14, 6, 0, Math.PI * 2, 0, 1.2).rotateZ(-1.1).translate(30, 46, 0), CREAM, 50)
    // the slide, which ends over the rail
    const p = Array.from({ length: 22 }, (_, i): Corner => { const u = i / 21; return [-70 + Math.cos(u * 12) * 7 - u * 8, 44 - u * 26, Math.sin(u * 12) * 7 + u * 9] }); for (let i = 1; i < p.length; i++) bar(q, p[i - 1], p[i], 2.4, i % 2 ? GOLD : paint('#e58a3a'))
    for (let i = 0; i < 9; i++) { const x = -60 + i * 13; q.add(new T.SphereGeometry(2, 9, 5).scale(2.2, 0.8, 0.9).translate(x, 23, 16.6), i % 2 ? RED : GOLD, 50); for (const e of [-3, 3]) f.line([x + e, 23.4, 16.6], [x + e, 27, 15]) }
    for (let i = 0; i < 5; i++) f.line([-94, 2 + i * 2.4, 17.1], [66, 2 + i * 2.4, 17.1])
  },
  lamps: (q) => {
    const roll = dice(400)
    for (let j = 0; j < 4; j++) for (let i = 0; i < 24 - j * 3; i++) { const [x, z] = [-72 + j * 9 + i * 5, 15 - j * 1.6 + 0.1]; const c = roll() < 0.17 ? WARM : paint('#26384a'); for (const k of [-1, 1]) sheet(q, x, 15.6 + j * 7, k * z, 3, 2.6, c) }
    for (let i = 0; i < 26; i++) for (const k of [-1, 1]) q.add(new T.CircleGeometry(1.3, 12).translate(-78 + i * 5.4, 3, k * 17.12), roll() < 0.14 ? WARM : paint('#26384a'), 90)
    orb(q, 18, 71, 0, 1.4, RED, 8); orb(q, 104, 14.6, 0, 1.2, WARM, 7); orb(q, -98, 13, 0, 1.2, RED, 7)
  },
})
/** Where else one could be: what it is called, what they say about it, and the colors of its sky, its ground, and what hangs over it. */
export const POSTERS = [['THE LAST STOP', 'COME FOR THE PIE. IT IS A ONE WAY PIE', '#2c1b52', '#8a4a66', '#ffab3d'], ['OHIO', 'YOU HAVE TO CHANGE TWICE', '#7fc4d6', '#5f9a5a', '#ffdf7a'], ['UMBRA', 'BRING A LAMP. BRING TWO', '#123a44', '#1c2436', '#7df0d0'], ['THE MOON', 'YOU ARE BEHIND IT', '#1b2f4a', '#c9c2b4', '#f1e4c8']] as const
/** One of them, in a frame, 15 by 24 feet: three colors, and a small somebody who is there already. */
export const poster = ([sky, ground, ball]: T.Color[], n: number): Draw => (q) => {
  const z = 0.5
  box(q, -8, -0.5, 0, 16, 25, 0.4, BRASS); sheet(q, -7.4, 0, 0.44, 14.8, 24, sky); sheet(q, -7.4, 0, z, 14.8, 6.6, INK)
  const shape = (p: [number, number][], c: T.Color, d: number) => poly(q, p.map(([x, y]): Corner => [x, y, z + d]), c)
  q.add(new T.CircleGeometry(4.6, 32).translate(n % 2 ? 2 : -1, 16.4, z + 0.04), ball, 90)
  if (n === 0) { q.add(new T.CircleGeometry(3, 28).translate(-1, 16.4, z + 0.08), INK, 90); shape([[-7.2, 14.6], [7.2, 17.2], [7.2, 18.2], [-7.2, 15.4]], ball, 0.12) }
  for (let i = 0; i < 9; i++) { const [x, y] = [-6.6 + ((i * 47) % 13), 13 + ((i * 29) % 10)]; if (n !== 1) shape([[x - 0.16, y], [x, y - 0.3], [x + 0.16, y], [x, y + 0.3]], CREAM, 0.03) }
  shape([[-7.4, 6.6], [7.4, 6.6], [7.4, 9.6], [3, 11.2], [-2, 9.4], [-7.4, 11]], ground.clone().multiplyScalar(0.72), 0.14); shape([[-7.4, 6.6], [7.4, 6.6], [7.4, 8.2], [0, 9.2], [-7.4, 8]], ground, 0.18)
  if (n === 1) { shape([[3.4, 8.4], [5.8, 8.4], [5.8, 11], [3.4, 11]], RED, 0.22); shape([[3, 11], [6.2, 11], [4.6, 12.8]], CREAM, 0.24) } else if (n === 2) for (let i = 0; i < 6; i++) { const x = -6 + i * 2.3; const h = 2.6 + ((i * 5) % 4); shape([[x, 8.4], [x + 1.4, 8.4], [x + 1.4, 8.4 + h], [x + 0.7, 9.4 + h], [x, 8.4 + h]], NIGHT, 0.22); shape([[x + 0.4, 9.2], [x + 0.9, 9.2], [x + 0.9, 10], [x + 0.4, 10]], ball, 0.26) } else if (n === 0) shape([[-5.6, 8.6], [1, 8.8], [1, 10.4], [-5.6, 10.2]], RED, 0.22)
  shape([[2, 8.3], [2.9, 8.3], [2.7, 9.8], [2.2, 9.8]], INK, 0.3); q.add(new T.CircleGeometry(0.42, 12).translate(2.45, 10.1, z + 0.3), INK, 90)
}
