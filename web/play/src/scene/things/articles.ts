/**
 * What the shops on the earth sell, drawn: each stands on the origin with its front to -z, about as large as it really is, in feet. They
 * lie on the counter, are held in a hand, and have their picture taken. What one eats and drinks gets less: see left.
 */
import * as T from 'three'
import type { ArticleId } from '@/rules/things/stock'
import { articleOf } from '@/rules/things/stock'
import { EATEN, eatenOff } from '@/game/hands/eating'
import { ball, block, Clay, deep, loft, pale, type Ring, slab, worm } from '@/engine/paint/clay'
import { c, glow, lump, scrapped, showpiece, stuff } from './wares'
import { still } from '@/scene/earth/land'
import { DRAW, MOVES } from './trinkets'
import { Solid } from '@/engine/paint/solid'

export type Dish = { root: T.Group; /** How much of it there is still, from 1 to 0. */ left: (k: number) => void; tick: (seconds: number) => void; dispose: () => void; /** What is put on it last. */ lid?: T.Object3D; /** A name that is written on it. */ sign?: T.Object3D; /** What of it is eaten: it is made elsewhere, and lands on the rest. */ food?: T.Object3D; /** The rest of it. */ rest?: T.Object3D; /** Leaves out the spoon that comes with it, for whoever has one in their hand. */ bare?: () => void }
/** keeps: what is still there when it has been eaten: the plate, the cup, the paper. */
type Look = { keeps?: (k: Clay) => void; /** What gets less. */ food?: (k: Clay) => void; /** Something to drink in a glass one can see through: color, how wide below and above, how high. */ drink?: Pour; /** What is put on last. */ lid?: (k: Clay) => void }
export type Pour = { color: string; r0: number; r1: number; high: number; /** A foam, or cream, on top of it. */ top?: string; ice?: boolean; straw?: string; stem?: number; handle?: boolean }

const round = (r: Ring[], sides = 18) => loft(r, { soft: 2, sides })
const drum = (r: number, low: number, high: number, x = 0, z = 0, sides = 16) => round([[low, r, r, z, x], [high, r, r, z, x]], sides)
const WHITE = c('#fbf6ea')
const plate = (k: Clay, r = 0.5) => k.add(round([[0, r * 0.62, r * 0.62], [0.03, r * 0.7, r * 0.7], [0.075, r, r]], 22), WHITE).add(round([[0.076, r * 0.7, r * 0.7], [0.08, r * 0.68, r * 0.68]], 22), c('#e7ddc8'))
const bowl = (k: Clay, color: string) => k.add(round([[0, 0.2, 0.2], [0.05, 0.2, 0.2], [0.05, 0.24, 0.24], [0.2, 0.4, 0.4], [0.3, 0.44, 0.44]], 22), c(color)).add(round([[0.3, 0.44, 0.44], [0.32, 0.4, 0.4]], 22), pale(c(color), 0.5))
const cupLid = (k: Clay, color: string) => k.add(round([[0.46, 0.2, 0.2], [0.5, 0.2, 0.2], [0.5, 0.17, 0.17], [0.55, 0.165, 0.165]]), c(color)).add(ball(0.05, 0.015, 0.03, [0, 0.553, -0.12], 6), c('#3a2a2a'))
const cup = (k: Clay, color: string, band: string, lid: string | null, size = 1) => k.put({ size }, () => {
  k.add(round([[0, 0.13, 0.13], [0.46, 0.185, 0.185]]), c(color)).add(round([[0.12, 0.148, 0.148], [0.14, 0.158, 0.158], [0.32, 0.178, 0.178], [0.34, 0.174, 0.174]]), c(band))
  if (lid) cupLid(k, lid)
})
const paper = (k: Clay, color = '#f3e7cf', w = 0.62, d = 0.62) => k.put({ turn: [0, 0.4, 0] }, () => k.add(block(w, 0.014, d, [0, 0.007, 0], { soft: 12, bevel: 0.002 }), c(color)))
/** A book, a paper, a card: it stands and leans back a little. */
const page = (k: Clay, w: number, h: number, thick: number, cover: string, draw?: () => void, edge = '#fff6e2') => k.put({ y: 0.01, z: 0.06, turn: [0.18, 0, 0] }, () => {
  k.add(block(w, h, thick, [0, h / 2, 0], { soft: 14, bevel: 0.006 }), c(cover))
  if (thick > 0.03) k.add(block(w - 0.02, h - 0.03, thick - 0.03, [0.03, h / 2, 0], { soft: 14, bevel: 0.004 }), c(edge))
  k.put({ y: h / 2, z: -thick / 2 - 0.004 }, () => draw?.())
})
const bit = (k: Clay, x: number, y: number, w: number, h: number, color: string) => k.add(new T.BoxGeometry(w, h, 0.006).translate(x, y, 0), c(color))
const tin = (k: Clay, color: string, band: string) => k.add(round([[0, 0.1, 0.1], [0.03, 0.125, 0.125], [0.42, 0.125, 0.125], [0.45, 0.1, 0.1]]), c(color)).add(round([[0.14, 0.127, 0.127], [0.3, 0.127, 0.127]]), c(band)).add(round([[0.45, 0.1, 0.1], [0.462, 0.1, 0.1]]), c('#cdd6da'))
/** A bag that is mostly air. */
const pouch = (k: Clay, w: number, h: number, color: string, band: string) => k.add(loft([[0, w / 2, 0.02], [h * 0.12, w / 2, 0.09], [h * 0.5, w / 2 * 0.95, 0.15], [h * 0.88, w / 2, 0.08], [h, w / 2, 0.012]], { soft: 3 }), c(color)).add(loft([[h * 0.38, w / 2 * 0.97, 0.148], [h * 0.5, w / 2 * 0.965, 0.156], [h * 0.64, w / 2 * 0.97, 0.143]], { soft: 3 }), c(band))
const fruit = (k: Clay, color: string, tall: number) => k.add(tall ? round([[0, 0.06, 0.06], [0.05, 0.16, 0.16], [0.16, 0.19, 0.19], [0.3, 0.12, 0.12], [0.38, 0.08, 0.08], [0.41, 0.03, 0.03]]) : round([[0, 0.05, 0.05], [0.03, 0.13, 0.13], [0.15, 0.19, 0.19], [0.27, 0.15, 0.15], [0.3, 0.06, 0.06], [0.28, 0.01, 0.01]]), c(color)).add(worm([[0, 0.28 + tall, 0], [0.02, 0.4 + tall, 0]], [0.014, 0.018]), c('#6b4630')).put({ x: 0.07, y: 0.37 + tall, turn: [0, 0, 0.5] }, () => k.add(ball(0.15, 0.02, 0.07, [0, 0, 0], 8), c('#5fae4b')))
const stack = (k: Clay, floors: number) => {
  k.add(round([[0.08, 0.25, 0.25], [0.12, 0.28, 0.28], [0.18, 0.27, 0.27]]), c('#dc9a4c'))
  for (let i = 0; i < floors; i++) k.put({ y: i * 0.17, turn: [0, i, i % 2 ? 0.03 : -0.02] }, () => k.add(round([[0.18, 0.27, 0.27], [0.2, 0.31, 0.31], [0.22, 0.28, 0.28]], 11), c('#7cc24a')).add(round([[0.22, 0.28, 0.28], [0.24, 0.29, 0.29], [0.3, 0.27, 0.27]]), c('#7a4028')).put({ turn: [0, 0.6, 0] }, () => k.add(block(0.5, 0.02, 0.5, [0, 0.31, 0], { soft: 9, bevel: 0.004 }), c('#ffc233'))).add(round([[0.32, 0.25, 0.25], [0.35, 0.25, 0.25]]), c('#e2503a')))
  k.put({ y: floors * 0.17 }, () => {
    k.add(round([[0.18, 0.28, 0.28], [0.24, 0.29, 0.29], [0.34, 0.2, 0.2], [0.39, 0.06, 0.06]]), c('#e2a354'))
    for (let i = 0; i < 9; i++) k.add(ball(0.035, 0.02, 0.022, [Math.sin(i * 2.4) * 0.17 * ((i % 3) / 2 + 0.2), 0.375 - ((i % 3) / 2) * 0.045, Math.cos(i * 2.4) * 0.17 * ((i % 3) / 2 + 0.2)], 6), c('#fff0cc'))
  })
}
const wedge = (k: Clay, r: number, a: number, at = 0) => k.put({ turn: [0, at, 0] }, () => {
  const n = 5
  const arc = Array.from({ length: n + 1 }, (_, i): [number, number] => { const b = (i / n - 0.5) * a; return [Math.sin(b) * r, Math.cos(b) * r] })
  k.put({ turn: [-Math.PI / 2, 0, 0] }, () => k.add(slab([[0, 0], ...arc.toReversed()], 0.085, 0.035), c('#ffcf4d')))
  for (const [i, [x, y]] of arc.entries()) if (i) k.add(worm([[arc[i - 1][0], 0.11, -arc[i - 1][1]], [x, 0.11, -y]], [0.045, 0.045], { sides: 7, steps: 1 }), c('#d08a3e'))
  for (const [x, y] of [[-0.12, 0.7], [0.13, 0.62], [0.01, 0.36]]) k.add(drum(r * 0.1, 0.118, 0.132, x * r * a, -y * r, 10), c('#cf3f2e'))
})
const long = (k: Clay, l: number, r: number, color: string, y = 0) => k.put({ y: y + r, turn: [0, 0, Math.PI / 2] }, () => k.add(round([[-l / 2, r * 0.3, r * 0.3], [-l / 2 + r * 0.3, r * 0.8, r * 0.8], [-l / 2 + r, r, r], [l / 2 - r, r, r], [l / 2 - r * 0.3, r * 0.8, r * 0.8], [l / 2, r * 0.3, r * 0.3]]), c(color)))
const cone = (k: Clay) => k.add(round([[0, 0.012, 0.012], [0.4, 0.13, 0.13], [0.43, 0.13, 0.13]], 12), c('#dd9f55'))
const noodles = (k: Clay, color: string, y: number, r: number) => { for (let i = 0; i < 7; i++) { const a = i * 0.9; k.add(worm([[Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(a + 1.7) * r * 0.5, y + 0.05, Math.sin(a + 1.7) * r * 0.5], [Math.cos(a + 3) * r, y, Math.sin(a + 3) * r]], [0.03, 0.035, 0.03], { sides: 6 }), c(i % 3 ? color : '#fff0c2')) } }
const posy = (k: Clay, colors: string[], wrap: string) => {
  k.add(round([[0, 0.05, 0.05], [0.42, 0.24, 0.22]], 12), c(wrap)).add(round([[0.14, 0.12, 0.11], [0.19, 0.14, 0.13]], 12), c('#e4573d'))
  colors.forEach((color, i) => { const [a, r] = [i * 2.4, i ? 0.13 + (i % 3) * 0.05 : 0]; const [x, z, y] = [Math.cos(a) * r, Math.sin(a) * r, 0.6 - r * 0.5 + (i % 2) * 0.05]; k.add(worm([[x * 0.5, 0.36, z * 0.5], [x, y, z]], [0.016, 0.016], { sides: 5 }), c('#4f9a4a')); k.add(ball(0.17, 0.15, 0.17, [x, y, z], 9), c(color)).add(ball(0.07, 0.05, 0.07, [x, y + 0.07, z], 7), color === '#ffd23e' ? c('#9a5a2a') : deep(c(color), 0.6)) })
}

/** Where the pieces of what is being drawn begin: one takes them one at a time. */
let marks: number[] = []
const cut = (k: Clay) => void marks.push(k.size)

const LOOKS: Partial<Record<ArticleId, Look>> = {
  coffee: { keeps: (k) => cup(k, '#fbf6ea', '#c98f52', null), food: (k) => k.add(drum(0.17, 0.44, 0.463), c('#5a3420')), lid: (k) => cupLid(k, '#5a3a2c') },
  espresso: { keeps: (k) => { k.add(round([[0, 0.12, 0.12], [0.02, 0.24, 0.24], [0.04, 0.25, 0.25]]), WHITE).add(round([[0.04, 0.08, 0.08], [0.09, 0.12, 0.12], [0.24, 0.13, 0.13]]), WHITE).add(worm([[0.12, 0.2, 0], [0.2, 0.2, 0], [0.19, 0.12, 0], [0.11, 0.1, 0]], [0.018, 0.018], { sides: 6 }), WHITE) }, food: (k) => k.add(drum(0.115, 0.236, 0.246), c('#5a3420')) },
  latte: { keeps: (k) => { k.add(round([[0, 0.2, 0.2], [0.03, 0.33, 0.33], [0.05, 0.34, 0.34]], 20), c('#3f8f8a')).add(round([[0.05, 0.12, 0.12], [0.12, 0.2, 0.2], [0.3, 0.25, 0.25]], 20), c('#57b3ab')).add(worm([[0.22, 0.25, 0], [0.35, 0.25, 0], [0.33, 0.13, 0], [0.19, 0.12, 0]], [0.025, 0.025], { sides: 6 }), c('#57b3ab')) }, food: (k) => { k.add(drum(0.225, 0.29, 0.305, 0, 0, 20), c('#c58a55')); for (let i = 0; i < 4; i++) k.add(ball(0.24 - i * 0.05, 0.012, 0.05, [0, 0.308, 0.09 - i * 0.06], 8), c('#fff3dc')) } },
  cocoa: { keeps: (k) => k.add(round([[0, 0.17, 0.17], [0.02, 0.19, 0.19], [0.36, 0.19, 0.19]]), c('#d5402f')).add(round([[0.13, 0.192, 0.192], [0.22, 0.192, 0.192]]), WHITE).add(worm([[0.18, 0.29, 0], [0.3, 0.29, 0], [0.3, 0.11, 0], [0.18, 0.09, 0]], [0.026, 0.026], { sides: 6 }), c('#d5402f')), food: (k) => { k.add(drum(0.175, 0.35, 0.365), c('#6a3c26')); for (const [x, z] of [[0.05, 0.03], [-0.07, 0.05], [0, -0.08], [0.09, -0.05]]) k.add(block(0.075, 0.06, 0.075, [x, 0.385, z], { soft: 5 }), c('#ffe8ea')) } },
  iced: { drink: { color: '#8a5836', r0: 0.13, r1: 0.18, high: 0.56, ice: true, straw: '#2f9c95', top: '#d9b98e' } },
  tea: { keeps: (k) => k.add(round([[0, 0.12, 0.12], [0.02, 0.27, 0.27], [0.04, 0.28, 0.28]], 20), WHITE).add(round([[0.04, 0.1, 0.1], [0.12, 0.18, 0.18], [0.26, 0.2, 0.2]], 20), WHITE).add(round([[0.2, 0.196, 0.196], [0.23, 0.2, 0.2]], 20), c('#4a7fc0')).add(worm([[0.18, 0.22, 0], [0.28, 0.22, 0], [0.26, 0.12, 0], [0.16, 0.1, 0]], [0.02, 0.02], { sides: 6 }), WHITE).add(worm([[-0.1, 0.27, -0.16], [-0.14, 0.2, -0.23]], [0.006, 0.006], { sides: 4 }), WHITE).add(block(0.08, 0.09, 0.01, [-0.14, 0.15, -0.23], { soft: 9 }), c('#f2b43c')), food: (k) => k.add(drum(0.185, 0.25, 0.262, 0, 0, 20), c('#c9742f')) },
  mint: { drink: { color: '#8fb24a', r0: 0.12, r1: 0.145, high: 0.4, top: '#4f9a3a' } },
  soda: { keeps: (k) => cup(k, '#e4503c', '#fff6e2', null, 1.15), food: (k) => k.add(drum(0.19, 0.5, 0.532), c('#7a3b22')), lid: (k) => k.put({ size: 1.15 }, () => cupLid(k, '#f4f1e8')).add(worm([[0.03, 0.6, 0.02], [0.05, 0.86, 0.03], [0.14, 0.93, 0.03]], [0.02, 0.02], { sides: 7 }), c('#ffd45c')) },
  lemonade: { drink: { color: '#ffe36a', r0: 0.14, r1: 0.18, high: 0.52, ice: true, straw: '#e4573d' } },
  shake: { drink: { color: '#ffb3c7', r0: 0.1, r1: 0.18, high: 0.56, straw: '#d5402f', top: '#fff6ee', stem: 0.12 } },
  burger: { keeps: (k) => plate(k), food: (k) => stack(k, 1) },
  tower: { keeps: (k) => plate(k), food: (k) => { stack(k, 4); k.add(worm([[0, 0.9, 0], [0, 1.28, 0]], [0.012, 0.012], { sides: 5 }), c('#e9c88f')).add(ball(0.08, 0.08, 0.08, [0, 1.29, 0], 8), c('#7cc24a')) } },
  fries: { keeps: (k) => k.add(loft([[0, 0.12, 0.08], [0.34, 0.2, 0.11]], { soft: 6 }), c('#d5402f')).add(loft([[0.12, 0.148, 0.092], [0.22, 0.173, 0.103]], { soft: 6 }), c('#fff6e2')), food: (k) => { for (let i = 0; i < 15; i++) k.put({ x: -0.15 + (i % 5) * 0.075, y: 0.3 + ((i * 7) % 5) * 0.035, z: -0.05 + Math.floor(i / 5) * 0.05, turn: [((i * 3) % 5 - 2) * 0.05, 0, (2 - (i % 5)) * 0.09] }, () => k.add(new T.BoxGeometry(0.045, 0.34, 0.04).translate(0, 0.05, 0), c(i % 3 ? '#ffc94a' : '#f2b132'))) } },
  slice: { keeps: (k) => paper(k), food: (k) => k.put({ z: 0.32, y: -0.07 }, () => wedge(k, 0.62, 0.75)) },
  pizza: { keeps: (k) => k.add(drum(0.72, 0, 0.04, 0, 0, 24), c('#c48a50')), food: (k) => { for (let i = 0; i < 8; i++) cut(k), k.put({ y: 0.035 }, () => wedge(k, 0.62, 0.77, (i * Math.PI) / 4)) } },
  tacos: { keeps: (k) => plate(k, 0.6), food: (k) => { for (const i of [-1, 0, 1]) cut(k), k.put({ x: i * 0.21, y: 0.3, turn: [0, 0, i * -0.06] }, () => { for (const e of [-1, 1]) k.put({ x: e * 0.035, turn: [0, e * Math.PI / 2, 0] }, () => k.put({ turn: [e * 0.18, 0, 0] }, () => k.add(slab(Array.from({ length: 11 }, (_, n): [number, number] => [Math.cos((n / 10) * Math.PI) * 0.27, -Math.sin((n / 10) * Math.PI) * 0.24]).toReversed(), 0, 0.02), c('#f0bc55')))); for (let n = 0; n < 6; n++) k.add(ball(0.11, 0.1, 0.11, [0, 0 + (n % 2) * 0.02, -0.2 + n * 0.08], 7), c(['#7cc24a', '#cf4a30', '#7a4028'][n % 3])) }) } },
  burrito: { keeps: (k) => paper(k), food: (k) => { long(k, 0.72, 0.14, '#ecd0a0'); k.put({ x: -0.16, y: 0.14, turn: [0, 0, Math.PI / 2] }, () => k.add(round([[-0.2, 0.148, 0.148], [0.18, 0.148, 0.148]], 14), c('#c3cbd0'))) } },
  noodles: { keeps: (k) => { bowl(k, '#c4283a'); cut(k); for (const e of [0, 0.05]) k.add(worm([[0.1 + e, 0.34, -0.1], [0.62 + e, 0.5, 0.24]], [0.016, 0.02], { sides: 5 }), c('#7a4a30')) }, food: (k) => { k.add(drum(0.385, 0.3, 0.327, 0, 0, 20), c('#d9893c')); noodles(k, '#f6d478', 0.32, 0.28); k.add(ball(0.17, 0.1, 0.13, [-0.17, 0.36, -0.1], 9), WHITE).add(ball(0.08, 0.06, 0.07, [-0.17, 0.4, -0.12], 7), c('#ffb02e')); for (const [x, z] of [[0.1, 0.18], [0.18, 0.1], [0.05, 0.25]]) k.add(drum(0.03, 0.36, 0.39, x, z, 7), c('#6fbf4a')) } },
  dumplings: { keeps: (k) => k.add(drum(0.44, 0, 0.18, 0, 0, 22), c('#d9ac6a')).add(drum(0.45, 0.13, 0.16, 0, 0, 22), c('#b07f42')), food: (k) => { for (let i = 0; i < 6; i++) { cut(k); const [x, z] = i ? [Math.cos(i * 1.257) * 0.26, Math.sin(i * 1.257) * 0.26] : [0, 0]; k.add(round([[0.17, 0.08, 0.08, z, x], [0.21, 0.12, 0.12, z, x], [0.27, 0.09, 0.09, z, x], [0.32, 0.02, 0.02, z, x]], 10), c('#fbeed6')) } } },
  sushi: { keeps: (k) => k.add(block(0.95, 0.05, 0.46, [0, 0.045, 0], { soft: 14, bevel: 0.01 }), c('#8a5a38')), food: (k) => { for (let i = 0; i < 4; i++) cut(k), k.add(drum(0.095, 0.07, 0.21, -0.32 + i * 0.21, -0.08, 12), c('#22352c')).add(drum(0.08, 0.2, 0.216, -0.32 + i * 0.21, -0.08, 12), WHITE).add(drum(0.035, 0.21, 0.224, -0.32 + i * 0.21, -0.08, 8), c(i % 2 ? '#ff8a5a' : '#7cc24a')); for (const x of [-0.2, 0.1]) cut(k), k.add(block(0.24, 0.08, 0.12, [x, 0.11, 0.13], { soft: 3 }), WHITE).add(block(0.27, 0.04, 0.13, [x, 0.165, 0.13], { soft: 3 }), c('#ff8a5a')); k.add(ball(0.09, 0.07, 0.08, [0.36, 0.1, 0.13], 7), c('#9ccc5a')) } },
  curry: { keeps: (k) => bowl(k, '#3f6fc4'), food: (k) => { k.add(drum(0.385, 0.3, 0.327, 0, 0, 20), c('#e08a24')).add(ball(0.42, 0.22, 0.36, [-0.12, 0.31, 0.06], 12), WHITE); for (const [x, z] of [[0.2, -0.1], [0.12, 0.2], [0.24, 0.08], [0.02, -0.24]]) k.add(block(0.1, 0.08, 0.1, [x, 0.33, z], { soft: 4 }), c('#c9622a')); k.add(ball(0.09, 0.02, 0.06, [-0.12, 0.425, 0.05], 6), c('#5fae4b')) } },
  steak: { keeps: (k) => { plate(k, 0.58); k.add(block(0.03, 0.02, 0.36, [0.44, 0.09, 0], { soft: 6 }), c('#cdd6da')).add(block(0.045, 0.03, 0.26, [0.44, 0.095, 0.28], { soft: 6 }), c('#5a3420')) }, food: (k) => { k.add(loft([[0.08, 0.3, 0.21], [0.11, 0.33, 0.24], [0.17, 0.33, 0.24], [0.2, 0.29, 0.2]], { soft: 2.5 }), c('#8a4630')); for (const i of [-1, 0, 1]) k.put({ x: i * 0.15, y: 0.202, turn: [0, 0.5, 0] }, () => k.add(new T.BoxGeometry(0.03, 0.01, 0.34), c('#4f2418'))); k.add(block(0.09, 0.05, 0.09, [0.04, 0.23, 0], { soft: 5 }), c('#ffe27a')) } },
  battered: { keeps: (k) => k.add(loft([[0, 0.3, 0.2], [0.12, 0.42, 0.28]], { soft: 6, open: true }), c('#e9e0c8')), food: (k) => { k.put({ y: 0.04, turn: [0, 0.3, 0.05] }, () => long(k, 0.72, 0.12, '#e8a740')); for (let i = 0; i < 8; i++) k.put({ x: -0.25 + i * 0.07, y: 0.13, z: 0.15 - (i % 2) * 0.05, turn: [0.3, i, 0.5] }, () => k.add(new T.BoxGeometry(0.05, 0.28, 0.05), c('#ffd05a'))); k.put({ x: 0.26, y: 0.2, z: -0.14, turn: [0.4, 0, 0] }, () => k.add(drum(0.09, 0, 0.03, 0, 0, 12), c('#ffe23e'))) } },
  wingsy: { keeps: (k) => k.add(round([[0, 0.2, 0.2], [0.42, 0.29, 0.29]], 18), WHITE).add(round([[0.14, 0.226, 0.226], [0.28, 0.258, 0.258]], 18), c('#d5402f')), food: (k) => { for (let i = 0; i < 6; i++) { const a = i * 1.05; cut(k); k.put({ x: Math.cos(a) * 0.13, y: 0.44, z: Math.sin(a) * 0.13, turn: [Math.sin(a) * 0.5, a, Math.cos(a) * -0.5] }, () => k.add(round([[-0.06, 0.09, 0.09], [0.06, 0.1, 0.1], [0.16, 0.05, 0.05], [0.24, 0.028, 0.028]], 9), c(i % 2 ? '#c8692a' : '#dc8234')).add(ball(0.08, 0.06, 0.06, [0, 0.25, 0], 7), WHITE)) } } },
  kebab: { keeps: (k) => k.add(round([[0, 0.06, 0.06], [0.42, 0.19, 0.16]], 14), c('#f3e7cf')).add(round([[0.12, 0.099, 0.09], [0.2, 0.124, 0.111]], 14), c('#2f9c95')), food: (k) => { k.add(round([[0.38, 0.17, 0.14], [0.52, 0.2, 0.16]], 14), c('#e2b36a')); for (let i = 0; i < 9; i++) k.add(ball(0.12, 0.08, 0.1, [Math.cos(i * 2.4) * 0.1, 0.53 + (i % 3) * 0.02, Math.sin(i * 2.4) * 0.08], 7), c(['#8a4630', '#7cc24a', '#d5402f', '#fbf6ea'][i % 4])) } },
  sandwich: { keeps: (k) => paper(k), food: (k) => { for (const e of [-1, 1]) k.put({ x: e * 0.13, y: 0.01, turn: [0, e * 0.35, 0] }, () => { const tri: [number, number][] = [[-0.24, 0], [0.24, 0], [0, 0.34]]; for (const [z, d, color] of [[0, 0.055, '#e9c48a'], [0.055, 0.03, '#7cc24a'], [0.085, 0.03, '#ffc94a'], [0.115, 0.03, '#f08a90'], [0.145, 0.055, '#e9c48a']] as const) k.add(slab(tri, z - 0.1, d), c(color)) }) } },
  pasta: { keeps: (k) => bowl(k, '#f4ead4'), food: (k) => { k.add(drum(0.385, 0.3, 0.327, 0, 0, 20), c('#e9b94a')); noodles(k, '#f4c95a', 0.32, 0.27); k.add(ball(0.34, 0.14, 0.32, [0, 0.38, 0], 11), c('#cf3f2e')).add(ball(0.1, 0.03, 0.06, [0.03, 0.46, 0], 7), c('#4f9a3a')).add(ball(0.13, 0.12, 0.13, [-0.12, 0.43, 0.08], 9), c('#7a4028')) } },
  omelet: { keeps: (k) => plate(k, 0.56), food: (k) => k.add(loft([[0.08, 0.34, 0.16], [0.12, 0.38, 0.2], [0.2, 0.34, 0.16], [0.24, 0.24, 0.09]], { soft: 2.3 }), c('#ffd04a')).add(ball(0.05, 0.02, 0.04, [0, 0.25, 0], 6), c('#4f9a3a')).add(ball(0.05, 0.02, 0.04, [0.1, 0.24, 0.02], 6), c('#4f9a3a')).add(ball(0.17, 0.13, 0.15, [0.3, 0.14, -0.22], 9), c('#e2503a')) },
  special: { keeps: (k) => plate(k, 0.58), food: (k) => k.add(ball(0.36, 0.22, 0.32, [-0.17, 0.13, 0.05], 11), c('#f7e7b0')).add(ball(0.13, 0.06, 0.12, [-0.17, 0.235, 0.05], 9), c('#8a4a26')).add(block(0.32, 0.12, 0.22, [0.18, 0.14, -0.06], { soft: 3 }), c('#a05a34')).add(ball(0.1, 0.09, 0.1, [0.1, 0.12, 0.22], 8), c('#6fbf4a')).add(ball(0.1, 0.09, 0.1, [0.2, 0.12, 0.2], 8), c('#6fbf4a')).add(ball(0.1, 0.09, 0.1, [0.02, 0.12, -0.26], 8), c('#f08a3c')) },
  soup: { keeps: (k) => { bowl(k, '#5b8f5a'); cut(k); k.add(worm([[0.14, 0.33, 0.05], [0.5, 0.46, 0.25]], [0.02, 0.022], { sides: 6 }), c('#cdd6da')) }, food: (k) => { k.add(drum(0.385, 0.3, 0.327, 0, 0, 20), c('#e8743a')); for (const [x, z, color] of [[-0.12, 0.1, '#6fbf4a'], [0.08, -0.17, '#ffd23e'], [-0.2, -0.1, '#fbf6ea'], [0, 0.22, '#ffd23e']] as const) k.add(ball(0.1, 0.05, 0.09, [x, 0.305, z], 7), c(color)) } },
  popcorn: { keeps: (k) => { k.add(loft([[0, 0.17, 0.17], [0.52, 0.25, 0.25]], { soft: 5, sides: 16 }), c('#fbf6ea')); for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) k.put({ turn: [0, a, 0] }, () => { for (const x of [-0.12, 0, 0.12]) k.put({ x, y: 0.26, z: -0.212, turn: [-0.15, 0, 0] }, () => k.add(new T.BoxGeometry(0.055, 0.52, 0.012), c('#d5402f'))) }) }, food: (k) => { for (let i = 0; i < 20; i++) { const r = 0.2 * Math.sqrt(i / 20); k.add(ball(0.11, 0.1, 0.11, [Math.cos(i * 2.4) * r, 0.6 - r * 0.45, Math.sin(i * 2.4) * r], 6), c(i % 3 ? '#fff3c9' : '#ffdf8a')) } } },
  scoop: { keeps: cone, food: (k) => k.add(ball(0.32, 0.3, 0.32, [0, 0.53, 0], 14), c('#ff9fbc')).add(round([[0.42, 0.155, 0.155], [0.46, 0.172, 0.172], [0.49, 0.15, 0.15]], 11), c('#ff9fbc')) },
  scoops: { keeps: cone, food: (k) => { for (const [i, color] of ['#8fd6b0', '#fff0c0', '#7a4a34'].entries()) k.add(ball(0.32, 0.28, 0.32, [i * 0.03, 0.52 + i * 0.2, 0], 14), c(color)); k.add(ball(0.08, 0.08, 0.08, [0.07, 1.09, 0], 8), c('#e03a3a')) } },
  donut: { keeps: (k) => paper(k, '#fff6e2', 0.46, 0.46), food: (k) => { k.add(new T.TorusGeometry(0.15, 0.085, 9, 20).rotateX(Math.PI / 2).translate(0, 0.1, 0), c('#dc9a4c')).add(new T.TorusGeometry(0.15, 0.087, 9, 20).rotateX(Math.PI / 2).scale(1, 0.7, 1).translate(0, 0.127, 0), c('#ff8fb4')); for (let i = 0; i < 12; i++) k.put({ x: Math.cos(i * 0.54) * (0.13 + (i % 3) * 0.025), y: 0.187, z: Math.sin(i * 0.54) * (0.13 + (i % 3) * 0.025), turn: [0, i * 1.7, 0] }, () => k.add(new T.BoxGeometry(0.045, 0.014, 0.014), c(['#fff6e2', '#4fb8e0', '#ffd23e'][i % 3]))) } },
  croissant: { keeps: (k) => paper(k, '#fff6e2', 0.5, 0.5), food: (k) => { for (let i = -3; i <= 3; i++) { const a = i * 0.36; const r = 0.115 - Math.abs(i) * 0.022; k.put({ x: Math.sin(a) * 0.25, y: r + 0.015, z: 0.12 - Math.cos(a) * 0.22, turn: [0, -a, 0] }, () => k.add(ball(0.13, r * 2, r * 2.1, [0, 0, 0], 9), c(i % 2 ? '#d98d3a' : '#e8a64e'))) } } },
  roll: { keeps: (k) => paper(k, '#fff6e2', 0.46, 0.46), food: (k) => { k.add(round([[0.01, 0.17, 0.17], [0.05, 0.2, 0.2], [0.15, 0.19, 0.19], [0.18, 0.15, 0.15]]), c('#d99a52')); const turn = Array.from({ length: 15 }, (_, i): [number, number, number] => [Math.cos(i * 0.75) * (0.02 + i * 0.0105), 0.185, Math.sin(i * 0.75) * (0.02 + i * 0.0105)]); k.add(worm(turn, [0.022, 0.026], { sides: 6 }), c('#8a4a26')).add(ball(0.2, 0.03, 0.12, [0.03, 0.2, -0.03], 8), c('#fff6ee')) } },
  tart: { keeps: (k) => plate(k, 0.36), food: (k) => { k.add(round([[0.08, 0.15, 0.15], [0.17, 0.21, 0.21]], 14), c('#dda050')).add(drum(0.185, 0.165, 0.178), c('#ffe9a8')); for (let i = 0; i < 6; i++) k.add(ball(0.1, 0.09, 0.1, [i ? Math.cos(i * 1.257) * 0.11 : 0, 0.2 + (i ? 0 : 0.03), i ? Math.sin(i * 1.257) * 0.11 : 0], 8), c(i % 2 ? '#e03a3a' : '#c92a44')) } },
  apple: { food: (k) => fruit(k, '#d8402f', 0) }, pear: { food: (k) => fruit(k, '#b8cc4a', 0.08) },
  banana: { food: (k) => k.add(worm([[-0.26, 0.24, 0], [-0.2, 0.1, 0], [0, 0.05, 0], [0.2, 0.1, 0], [0.27, 0.25, 0]], [0.03, 0.065, 0.075, 0.065, 0.03], { sides: 7 }), c('#ffd83e')).add(worm([[0.27, 0.25, 0], [0.285, 0.32, 0]], [0.025, 0.028], { sides: 6 }), c('#7a5a2a')) },
  chips: { food: (k) => pouch(k, 0.52, 0.66, '#ffb82e', '#d5402f') }, candy: { food: (k) => pouch(k, 0.36, 0.42, '#d83a5a', '#fff0d6') }, nuts: { food: (k) => pouch(k, 0.34, 0.46, '#3f8f8a', '#ffdf9a') },
  bar: { food: (k) => k.put({ turn: [0.5, 0.3, 0] , y: 0.14 }, () => k.add(block(0.52, 0.07, 0.22, [0, 0, 0], { soft: 9, bevel: 0.015 }), c('#6a3c8f')).add(block(0.24, 0.074, 0.224, [0, 0, 0], { soft: 9, bevel: 0.012 }), c('#ffd45c')).add(block(0.08, 0.05, 0.19, [0.29, 0, 0], { soft: 9, bevel: 0.012 }), c('#5a2f1c'))) },
  jerky: { food: (k) => { k.add(block(0.32, 0.5, 0.03, [0, 0.25, 0], { soft: 9, bevel: 0.01 }), c('#8f2f28')).add(block(0.2, 0.16, 0.034, [0, 0.3, 0], { soft: 3, bevel: 0.01 }), c('#ffe3b0')).add(worm([[-0.06, 0.29, -0.02], [0, 0.33, -0.022], [0.06, 0.29, -0.02]], [0.02, 0.026, 0.02], { sides: 5 }), c('#6a2a1a')) } },
  loaf: { food: (k) => { long(k, 0.86, 0.15, '#cf8a3c'); for (let i = 0; i < 4; i++) k.put({ x: -0.24 + i * 0.16, y: 0.285, turn: [0, 0.6, 0] }, () => k.add(ball(0.05, 0.03, 0.2, [0, 0, 0], 7), c('#f6d9a0'))) } },
  cheese: { food: (k) => { k.put({ z: 0.24, turn: [-Math.PI / 2, 0, 0] }, () => k.add(slab([[-0.2, 0], [0.2, 0], [0, 0.5]], 0, 0.22), c('#ffc83a'))); for (const [x, y, z, r] of [[-0.08, 0.13, 0.0, 0.08], [-0.11, 0.07, 0.08, 0.06], [0.1, 0.15, 0.04, 0.09]] as const) k.add(ball(r, r, r, [x, y, z], 8), c('#e09a1e')) } },
  can: { food: (k) => tin(k, '#2f9c95', '#ffd45c') },
  water: { drink: { color: '#7fd0f0', r0: 0.11, r1: 0.11, high: 0.5, top: '#d3f3ff' }, keeps: (k) => k.add(round([[0.5, 0.11, 0.11], [0.58, 0.05, 0.05], [0.6, 0.05, 0.05]], 14), c('#dff4fb')).add(drum(0.056, 0.6, 0.67, 0, 0, 12), c('#3a7fd0')).add(round([[0.18, 0.123, 0.123], [0.32, 0.123, 0.123]]), c('#3a7fd0')) },
  juice: { food: (k) => { k.add(new T.BoxGeometry(0.26, 0.44, 0.24).translate(0, 0.22, 0), c('#ff9a2e')).add(new T.BoxGeometry(0.262, 0.14, 0.242).translate(0, 0.12, 0), c('#fff6e2')).add(ball(0.17, 0.17, 0.03, [0, 0.31, -0.12], 12), c('#ffd45c')); k.put({ turn: [0, Math.PI / 2, 0] }, () => k.add(slab([[-0.12, 0.44], [0.12, 0.44], [0, 0.56]], -0.13, 0.26), c('#e8801e'))).add(new T.BoxGeometry(0.26, 0.07, 0.02).translate(0, 0.58, 0), c('#ffb04d')) } },
  posies: { food: (k) => posy(k, ['#ffd23e', '#ff8fb4', '#8fb8ff', '#ffffff', '#ffd23e', '#c98fff', '#ff8fb4'], '#f3e7cf') },
  roses: { food: (k) => posy(k, Array.from({ length: 11 }, (_, i) => (i % 3 ? '#d5283a' : '#ef4a55')), '#fbf6ea') },
  bottle: { food: (k) => k.add(round([[0, 0.13, 0.13], [0.03, 0.15, 0.15], [0.52, 0.15, 0.15], [0.66, 0.055, 0.055], [0.92, 0.05, 0.05]]), c('#2f5a40')).add(round([[0.16, 0.152, 0.152], [0.4, 0.152, 0.152]]), c('#fbf1d8')).add(drum(0.06, 0.86, 0.97, 0, 0, 12), c('#b8862e')).add(round([[0.68, 0.062, 0.062], [0.73, 0.062, 0.062]]), c('#e03a4a')).add(ball(0.15, 0.08, 0.05, [-0.08, 0.71, -0.06], 8), c('#e03a4a')).add(ball(0.15, 0.08, 0.05, [0.08, 0.71, -0.06], 8), c('#e03a4a')) },
  biscuit: { food: (k) => k.put({ y: 0.12, turn: [0.3, 0, 0.3] }, () => { k.add(block(0.32, 0.12, 0.07, [0, 0, 0], { soft: 3 }), c('#d59a55')); for (const x of [-1, 1]) for (const y of [-1, 1]) k.add(ball(0.14, 0.14, 0.09, [x * 0.17, y * 0.055, 0], 10), c('#d59a55')) }) },
  fishy: { food: (k) => k.put({ y: 0.12, turn: [0, 0, 0.16] }, () => k.add(ball(0.42, 0.18, 0.08, [0, 0, 0], 12), c('#9fb4b8')).add(slab([[0.17, 0], [0.32, 0.12], [0.28, 0], [0.32, -0.12]].toReversed() as [number, number][], -0.015, 0.03), c('#7f979c')).add(ball(0.045, 0.045, 0.09, [-0.13, 0.025, 0], 7), c('#1d1526'))) },
  streets: { food: (k) => { for (let i = 0; i < 4; i++) k.put({ x: -0.27 + i * 0.18, y: 0.26, turn: [0, i % 2 ? 0.45 : -0.45, 0] }, () => { k.add(new T.BoxGeometry(0.2, 0.5, 0.008), c(i % 2 ? '#d7e8b8' : '#cfe0ae')); k.put({ z: -0.006 }, () => { bit(k, 0, 0.08 - i * 0.05, 0.2, 0.03, '#ffffff'); bit(k, 0.02, -0.12, 0.2, 0.05, '#7fc4e4'); bit(k, -0.03, 0, 0.026, 0.5, '#ffffff') }) }); k.add(ball(0.08, 0.08, 0.05, [0.09, 0.36, -0.06], 9), c('#e03a3a')) } },
  tablets: { food: (k) => { k.add(drum(0.11, 0, 0.42), c('#fbf6ea')).add(round([[0.08, 0.112, 0.112], [0.26, 0.112, 0.112]]), c('#4fae7a')).add(drum(0.12, 0.42, 0.5), c('#e4573d')).add(drum(0.08, 0, 0.035, 0.24, -0.06, 12), c('#ffffff')).add(drum(0.08, 0.035, 0.07, 0.25, -0.05, 12), c('#f0ead8')) } },
  bubbles: { food: (k) => { k.add(round([[0, 0.12, 0.12], [0.02, 0.135, 0.135], [0.34, 0.135, 0.135], [0.4, 0.09, 0.09]]), c('#4fb8e0')).add(drum(0.1, 0.4, 0.5, 0, 0, 14), c('#ff6fa0')); for (const [x, y, r] of [[-0.25, 0.42, 0.14], [0.24, 0.58, 0.18], [0.2, 0.3, 0.09]] as const) k.add(ball(r, r, r, [x, y, 0], 12), c('#d6f3ff')) } },
  popper: { food: (k) => k.put({ y: 0.02, turn: [0, 0, -0.35] }, () => { k.add(round([[0, 0.05, 0.05], [0.4, 0.15, 0.15]], 14), c('#7a4bd0')).add(round([[0.13, 0.084, 0.084], [0.2, 0.101, 0.101]], 14), c('#ffd23e')).add(round([[0.29, 0.125, 0.125], [0.35, 0.14, 0.14]], 14), c('#ffd23e')); for (let i = 0; i < 9; i++) k.put({ x: Math.cos(i * 2.4) * 0.16, y: 0.5 + (i % 3) * 0.09, z: Math.sin(i * 2.4) * 0.1, turn: [i, i * 2, i] }, () => k.add(new T.BoxGeometry(0.055, 0.055, 0.01), c(['#ff6fa0', '#4fb8e0', '#ffd23e', '#7cc24a'][i % 4]))) }) },
  glowstick: { food: (k) => k.put({ y: 0.02, turn: [0, 0, -0.5] }, () => k.add(round([[0, 0.05, 0.05], [0.04, 0.055, 0.055], [0.62, 0.055, 0.055], [0.67, 0.03, 0.03]], 12), c('#8dfc5a')).add(drum(0.062, 0.6, 0.68, 0, 0, 12), c('#fbf6ea'))) },
  tooter: { food: (k) => k.put({ y: 0.2, turn: [0, 0.5, 0] }, () => k.put({ turn: [0, 0, Math.PI / 2] }, () => k.add(round([[-0.42, 0.2, 0.2], [-0.36, 0.11, 0.11], [-0.2, 0.05, 0.05], [0.26, 0.035, 0.035]], 16), c('#e0b040')).add(round([[-0.421, 0.17, 0.17], [-0.42, 0.18, 0.18]], 16), c('#5a3a1a'))).add(ball(0.26, 0.24, 0.24, [-0.34, 0, 0], 12), c('#33363f'))) },
  ringer: { food: (k) => k.add(drum(0.05, 0, 0.09, 0, 0, 10), c('#5a6068')).add(round([[0.09, 0.22, 0.22], [0.14, 0.215, 0.215], [0.24, 0.13, 0.13], [0.27, 0.03, 0.03]], 20), c('#d3dade')).add(ball(0.06, 0.05, 0.06, [0, 0.28, 0], 8), c('#e4573d')).add(block(0.2, 0.03, 0.05, [0.24, 0.1, -0.06], { soft: 5 }), c('#33363f')) },
  tone: { food: (k) => page(k, 0.32, 0.58, 0.05, '#2c2a44', () => { bit(k, 0, 0.02, 0.27, 0.46, '#7fe0c8'); bit(k, -0.05, -0.03, 0.03, 0.16, '#2c2a44'); bit(k, 0.06, 0, 0.03, 0.16, '#2c2a44'); bit(k, 0.005, 0.06, 0.14, 0.04, '#2c2a44'); bit(k, -0.075, -0.1, 0.07, 0.05, '#2c2a44'); bit(k, 0.035, -0.07, 0.07, 0.05, '#2c2a44') }, '#2c2a44') },
  quacker: { food: (k) => k.put({ y: 0.09, turn: [0, 0.5, 0] }, () => k.put({ turn: [0, 0, Math.PI / 2] }, () => k.add(round([[-0.3, 0.09, 0.09], [-0.24, 0.07, 0.07], [0, 0.08, 0.08], [0.04, 0.05, 0.05], [0.26, 0.06, 0.06]], 14), c('#a0642e')).add(round([[-0.02, 0.086, 0.086], [0.04, 0.086, 0.086]], 14), c('#ffd23e'))).add(ball(0.13, 0.12, 0.12, [-0.02, 0.13, 0], 10), c('#ffd23e')).add(block(0.08, 0.025, 0.07, [-0.1, 0.12, 0], { soft: 4 }), c('#f0852f'))) },
  novel: { food: (k) => page(k, 0.42, 0.62, 0.12, '#3a4f8a', () => { bit(k, 0, 0.17, 0.3, 0.05, '#ffd45c'); bit(k, 0, 0.09, 0.22, 0.035, '#ffd45c'); k.add(ball(0.17, 0.17, 0.02, [0, -0.1, 0], 12), c('#f1ecd2')); bit(k, 0.02, -0.21, 0.42, 0.06, '#22305c') }) },
  comic: { food: (k) => page(k, 0.46, 0.64, 0.02, '#ffd23e', () => { bit(k, 0, 0.23, 0.4, 0.1, '#d5402f'); k.add(ball(0.32, 0.28, 0.02, [0, -0.05, 0], 9), c('#fff6e2')).add(ball(0.18, 0.18, 0.03, [0, -0.05, 0], 9), c('#4a90e0')); bit(k, 0.02, -0.06, 0.05, 0.14, '#1d1526') }) },
  daily: { food: (k) => page(k, 0.5, 0.64, 0.05, '#efe9da', () => { bit(k, 0, 0.24, 0.42, 0.08, '#3a3640'); bit(k, -0.11, 0.05, 0.2, 0.2, '#a9a39a'); for (let i = 0; i < 4; i++) bit(k, 0.11, 0.13 - i * 0.055, 0.18, 0.022, '#7a746e'); for (let i = 0; i < 5; i++) bit(k, 0, -0.1 - i * 0.045, 0.42, 0.018, '#8a847e') }) },
  glossy: { food: (k) => page(k, 0.48, 0.64, 0.03, '#ff8a7a', () => { bit(k, 0, 0.22, 0.4, 0.08, '#fff6e2'); k.add(block(0.34, 0.11, 0.02, [0, -0.1, 0], { soft: 4 }), c('#3f8f8a')).add(block(0.28, 0.1, 0.018, [0, -0.02, 0], { soft: 4 }), c('#2f6f6a')); bit(k, -0.13, -0.18, 0.02, 0.05, '#5a3420'); bit(k, 0.13, -0.18, 0.02, 0.05, '#5a3420') }) },
  postcard: { food: (k) => page(k, 0.58, 0.38, 0.012, '#8fd8f0', () => { bit(k, 0, -0.13, 0.56, 0.1, '#ffe2a0'); bit(k, 0, -0.06, 0.56, 0.05, '#2f8fc0'); k.add(ball(0.12, 0.12, 0.02, [0.16, 0.09, 0], 12), c('#ffd23e')); bit(k, -0.14, 0, 0.025, 0.2, '#8a5a38'); k.add(ball(0.18, 0.08, 0.02, [-0.14, 0.11, 0], 9), c('#4fa866')) }) },
}

/** What a shop hands over that isn't a thing like the others: what a quest wants, and who finds a home. */
const OTHERS: Record<'plug' | 'dog' | 'cat', (k: Clay) => void> = {
  plug: (k) => k.put({ y: 0.05, turn: [0, 0, 0.3] }, () => k.add(drum(0.03, 0, 0.16, 0, 0, 10), c('#cdd6da')).add(drum(0.08, 0.1, 0.32, 0, 0, 14), c('#8f98a3')).add(drum(0.14, 0.32, 0.46, 0, 0, 6), c('#cdd6da')).add(round([[0.46, 0.085, 0.085], [0.8, 0.065, 0.065]], 14), WHITE).add(drum(0.09, 0.52, 0.56, 0, 0, 14), c('#4a90e0')).add(drum(0.035, 0.8, 0.95, 0, 0, 10), c('#8f98a3')).add(worm([[0.07, 0.1, 0], [0.07, -0.03, 0], [0, -0.03, 0]], [0.018, 0.018], { sides: 5 }), c('#8f98a3'))),
  dog: (k) => head(k, '#d9a865', '#f3e2c0', '#a8763c', false),
  cat: (k) => head(k, '#8f9aa8', '#e6e8ea', '#6d7887', true),
}
function head(k: Clay, fur: string, light: string, dark: string, cat: boolean) {
  k.add(ball(1, 0.95, 0.95, [0, 0.55, 0], 18), c(fur)).add(ball(cat ? 0.46 : 0.54, cat ? 0.32 : 0.44, 0.6, [0, 0.38, -0.36], 12), c(light)).add(ball(0.17, 0.12, 0.12, [0, cat ? 0.46 : 0.52, cat ? -0.65 : -0.66], 9), c('#1c1f24'))
  for (const e of [-1, 1]) {
    k.add(ball(0.2, 0.26, 0.1, [e * 0.2, 0.68, -0.41], 10), c('#ffffff')).add(ball(0.09, 0.16, 0.06, [e * 0.19, 0.68, -0.46], 8), c('#1c1f24'))
    if (cat) k.put({ x: e * 0.3, y: 0.9, turn: [0, 0, e * -0.3] }, () => k.add(round([[0, 0.17, 0.1], [0.32, 0.02, 0.02]], 10), c(dark)))
    else k.put({ x: e * 0.5, y: 0.62, turn: [0, 0, e * 0.25] }, () => k.add(ball(0.2, 0.62, 0.36, [0, -0.02, 0], 10), c(dark)))
  }
}
const isOther = (id: string): id is keyof typeof OTHERS => id in OTHERS

/** What is in a glass, on its own: the glass, and what is in it, which one can pour, drink and look through. */
export function glassOf(p: Pour): { root: T.Group; left: (k: number) => void } {
  const [stem, wall] = [p.stem ?? 0, 0.014]
  const at = (k: number) => p.r0 + (p.r1 - p.r0) * k
  const root = new T.Group()
  const hull = new T.Mesh(new T.CylinderGeometry(p.r1 + wall, p.r0 + wall, p.high, 20, 1, true).translate(0, stem + p.high / 2, 0), glow('#dff4fb', 0.26))
  hull.renderOrder = 3
  root.add(hull)
  root.add(lump((k) => {
    if (stem) k.add(round([[0, 0.14, 0.14], [0.02, 0.14, 0.14], [0.03, 0.03, 0.03], [stem, 0.03, 0.03]], 14), c('#e6f6fb'))
    k.add(drum(p.r0 + wall, stem, stem + 0.03), c('#e6f6fb'))
    k.add(new T.TorusGeometry(p.r1 + wall * 0.7, 0.009, 5, 24).rotateX(Math.PI / 2).translate(0, stem + p.high, 0), c('#ffffff'))
    if (p.handle) k.add(worm([[p.r1, stem + p.high * 0.8, 0], [p.r1 + 0.15, stem + p.high * 0.76, 0], [p.r1 + 0.15, stem + p.high * 0.3, 0], [at(0.2), stem + p.high * 0.24, 0]], [0.026, 0.026], { sides: 7 }), c('#e6f6fb'))
    if (p.straw) k.add(worm([[-p.r0 * 0.4, stem + 0.05, 0], [p.r1 * 0.75, stem + p.high * 1.35, 0.02]], [0.018, 0.018], { sides: 7 }), c(p.straw))
  }))
  const foam = p.top ? Math.min(0.07, p.high * 0.16) : 0
  const full = p.high * 0.88 - foam
  // the wall of it is slanted, so what is in it is as wide as the glass is there
  const body = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 20).translate(0, 0.5, 0), still(new T.MeshLambertMaterial({ color: p.color })))
  const cap = p.top ? new T.Mesh(new T.CylinderGeometry(1, 0.98, 1, 20).translate(0, 0.5, 0), still(new T.MeshLambertMaterial({ color: p.top }))) : null
  const ice = p.ice ? [0, 1, 2].map((i) => lump((k) => k.put({ turn: [i, i * 2, i * 0.7] }, () => k.add(block(0.1, 0.1, 0.1, [0, 0, 0], { soft: 7, bevel: 0.015 }), c('#eefaff'))))) : []
  const wet = new T.Group().add(body, ...(cap ? [cap] : []), ...ice)
  wet.position.y = stem + 0.03
  root.add(wet)
  const base = body.geometry.getAttribute('position').clone()
  let shown = -1
  const left = (k: number) => {
    k = Math.max(0, Math.min(1, k))
    if (k === shown) return
    shown = k
    wet.visible = k > 0.01
    const h = Math.max(0.001, full * k)
    const p_ = body.geometry.getAttribute('position')
    for (let i = 0; i < base.count; i++) { const y = base.getY(i) * h; const r = at(y / p.high); p_.setXYZ(i, base.getX(i) * r, y, base.getZ(i) * r) }
    p_.needsUpdate = true
    const r = at(h / p.high)
    if (cap) { cap.scale.set(r * 1.01, foam * Math.min(1, k * 3), r * 1.01); cap.position.y = h }
    ice.forEach((o, i) => o.position.set(Math.cos(i * 2.1) * r * 0.45, h + (cap ? foam * 0.4 : -0.01), Math.sin(i * 2.1) * r * 0.45))
  }
  left(1)
  return { root, left }
}

/** Something from the shelf of a trinket, drawn for the world, in the paint of everything else that is small. */
function trinket(id: keyof typeof DRAW): Omit<Dish, 'left'> {
  const { faces, lines } = stuff()
  const solid = (draw: (s: Solid) => void) => { const s = new Solid(); draw(s); return new T.Group().add(...s.build(faces, lines)) }
  const root = solid(DRAW[id])
  const parts = (MOVES[id] ?? []).map((m) => { const o = solid(m.draw); o.position.set(...m.at); root.add(o); return { o, m } })
  let time = 0
  // their front is the other way around
  root.rotation.y = Math.PI
  return { root: new T.Group().add(root), tick(s) { time += s; for (const { o, m } of parts) m.tick(o, time, 1e9) }, dispose: () => scrapped(root) }
}
/** One of them, to put down somewhere. */
export function dish(id: ArticleId | keyof typeof OTHERS): Dish {
  if (isOther(id)) { const root = new T.Group().add(lump(OTHERS[id])); return { root, left: () => {}, tick: () => {}, dispose: () => scrapped(root) } }
  const a = articleOf(id)
  if (a.kind === 'home') return { ...trinket(a.is), left: () => {} }
  if (a.kind === 'wear') { const p = showpiece(a.is, 1.1); return { root: p.root, left: () => {}, tick: (s) => p.tick(s, { speed: 0, grounded: true, vy: 0, turn: 0 }), dispose: p.dispose } }
  const look = LOOKS[id] ?? {}
  const root = new T.Group()
  marks = []
  const rest = look.keeps && lump(look.keeps)
  const spoon = marks[0]
  if (rest) root.add(rest)
  const glass = look.drink && glassOf(look.drink)
  if (glass) root.add(glass.root)
  marks = []
  const food = look.food && lump(look.food)
  if (food) root.add(food)
  const lid = look.lid && lump(look.lid)
  if (lid) root.add(lid)
  const wet = a.use === 'drink'
  const eaten = EATEN[id]
  const less = food && eaten && eatenOff(food, eaten, marks)
  return {
    root, lid, food, rest, tick: () => {},
    bare() { if (spoon) rest!.traverse((m) => { if (m instanceof T.Mesh) m.geometry.setDrawRange(0, spoon * 3) }) },
    dispose: () => scrapped(root),
    left(k) {
      glass?.left(k)
      if (!food) return
      if (less) return less(k)
      // what is in a cup is there until it isn't: one can't see how deep it goes
      if (wet) return void (food.visible = k > 0.02)
      // in bites, and down into the plate
      const n = Math.ceil(Math.max(0, Math.min(1, k)) * 4) / 4
      food.visible = n > 0
      food.scale.setScalar(Math.max(0.01, 0.35 + 0.65 * n))
    },
  }
}
/** The same, as large as a picture wants it: standing on the origin, and how high it is then. */
export const pictured = (id: ArticleId | keyof typeof OTHERS, size: number) => fitted(dish(id), size)
export function fitted(d: Dish, size: number): Dish & { high: number } {
  d.tick(0.01)
  // what lies flat is held up to be seen
  const lies = new T.Box3().setFromObject(d.root).getSize(new T.Vector3())
  if (lies.y < Math.max(lies.x, lies.z) * 0.2) d.root.rotation.x = -0.9
  const b = new T.Box3().setFromObject(d.root)
  const at = d.root.position.clone()
  const [wide, mid] = [b.getSize(new T.Vector3()), b.getCenter(new T.Vector3())]
  const by = size / Math.max(wide.x, wide.y, wide.z * 0.8)
  const root = new T.Group().add(d.root)
  d.root.position.copy(at.sub(new T.Vector3(mid.x, b.min.y, mid.z)))
  root.scale.setScalar(by)
  // some of what moves only finds its place once it has moved
  return { ...d, root: new T.Group().add(root), high: wide.y * by }
}
export type Vessel = 'mug' | 'short' | 'stem' | 'tall'
const VESSELS: Record<Vessel, Omit<Pour, 'color'>> = {
  mug: { r0: 0.17, r1: 0.18, high: 0.56, top: '#fff6e2', handle: true },
  short: { r0: 0.15, r1: 0.175, high: 0.34, ice: true },
  stem: { r0: 0.05, r1: 0.22, high: 0.3, stem: 0.3 },
  tall: { r0: 0.13, r1: 0.16, high: 0.58, ice: true, straw: '#e4573d' },
}
/** A drink in a bar. */
export function drinkOf(color: string, glass: Vessel): Dish {
  const { root, left } = glassOf({ ...VESSELS[glass], color })
  return { root, left, tick: () => {}, dispose: () => scrapped(root) }
}
/** What runs into a cup one can't look through. */
const STREAMS: Partial<Record<ArticleId, string>> = { coffee: '#5a3420', espresso: '#5a3420', latte: '#c58a55', cocoa: '#6a3c26', tea: '#c9742f', soda: '#7a3b22' }
export const streamOf = (id: ArticleId) => STREAMS[id] ?? LOOKS[id]?.drink?.color ?? '#c9742f'
/** Whether somebody drew it: a test asks. */
export const isDrawn = (id: ArticleId) => articleOf(id).kind === 'home' || articleOf(id).kind === 'wear' || !!LOOKS[id]
