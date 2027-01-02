/**
 * A small sign for each place that a gate leads to: a round one, 2 across, its front to +z and its middle at 0. The gates themselves are all of one blue, as
 * every gate is that somebody runs by the book, so this is how one tells them apart from across a hall.
 */
import * as T from 'three'
import type { Corner, Solid } from '@/engine/paint/solid'
import { bar } from '@/scene/space/surface'
import { box, type Draw, paint, poly } from './kit'

const [INK, CREAM] = ['#1d1526', '#fff6d8'].map(paint)
const disc = (q: Solid, x: number, y: number, r: number, c: T.Color, z = 0.1, from = 0, to = Math.PI * 2) => q.add(new T.CircleGeometry(r, 24, from, to - from).translate(x, y, z), c, 90)
const flat = (q: Solid, p: [number, number][], c: T.Color, z = 0.12, inked = false) => poly(q, p.map(([x, y]): Corner => [x, y, z]), c, inked)

const SIGNS = {
  /** A house with its light on. */
  home: (q) => { flat(q, [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.1], [-0.5, 0.1]], CREAM); flat(q, [[-0.68, 0.08], [0.68, 0.08], [0, 0.66]], paint('#e0523f')); flat(q, [[-0.12, -0.5], [0.14, -0.5], [0.14, -0.08], [-0.12, -0.08]], paint('#8a5636'), 0.14); flat(q, [[0.24, -0.26], [0.42, -0.26], [0.42, -0.06], [0.24, -0.06]], paint('#ffc24a'), 0.14) },
  /** Every hour at once: half of it is noon. */
  exo: (q) => { disc(q, 0, 0, 0.6, paint('#ffd45c'), 0.1, -Math.PI / 2, Math.PI / 2); disc(q, 0, 0, 0.6, paint('#5a3f9a'), 0.1, Math.PI / 2, Math.PI * 1.5); disc(q, -0.28, 0.14, 0.17, CREAM, 0.12); disc(q, -0.21, 0.18, 0.15, paint('#5a3f9a'), 0.13); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + ((i + 0.5) / 5) * Math.PI; bar(q, [Math.cos(a) * 0.66, Math.sin(a) * 0.66, 0.12], [Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.12], 0.07, paint('#ffd45c')) } },
  /** A lollipop. */
  sugarfall: (q) => { bar(q, [0, -0.7, 0.1], [0, 0, 0.1], 0.1, CREAM); disc(q, 0, 0.2, 0.46, paint('#ff5f9f')); for (let i = 0; i < 4; i++) { const a = i * 1.571; flat(q, [[0, 0.2], [Math.cos(a) * 0.44, 0.2 + Math.sin(a) * 0.44], [Math.cos(a + 0.4) * 0.45, 0.2 + Math.sin(a + 0.4) * 0.45], [Math.cos(a + 0.75) * 0.42, 0.2 + Math.sin(a + 0.75) * 0.42]], CREAM) } },
  /** A pencil, and as far as it has come. */
  draft: (q) => { const at = (u: number, v: number): [number, number] => [u * 0.74 - v * 0.67, u * 0.67 + v * 0.74]; flat(q, [at(-0.3, -0.13), at(0.55, -0.13), at(0.55, 0.13), at(-0.3, 0.13)], paint('#f0b32e')); flat(q, [at(-0.3, -0.13), at(-0.3, 0.13), at(-0.58, 0)], paint('#f3d9b0')); flat(q, [at(-0.48, -0.05), at(-0.48, 0.05), at(-0.58, 0)], INK, 0.14); flat(q, [at(0.55, -0.13), at(0.7, -0.13), at(0.7, 0.13), at(0.55, 0.13)], paint('#e8637a')); bar(q, [-0.4, -0.5, 0.1], [0.5, -0.5, 0.1], 0.06, INK) },
  /** Two of them, and the sun between. */
  dunes: (q) => { disc(q, 0.02, 0.16, 0.28, paint('#e0523f')); flat(q, [[-0.72, -0.36], [-0.3, 0.16], [0.24, -0.36]], paint('#d98a3a')); flat(q, [[-0.16, -0.36], [0.34, 0.06], [0.72, -0.36]], paint('#f6c064'), 0.14) },
  /** The coffee there leaves through the top. */
  laststop: (q) => { flat(q, [[-0.38, 0.06], [0.26, 0.06], [0.2, -0.46], [-0.32, -0.46]], CREAM); q.add(new T.TorusGeometry(0.15, 0.05, 6, 12).translate(0.34, -0.16, 0.12), CREAM, 60); flat(q, [[-0.38, 0.06], [0.26, 0.06], [0.26, -0.04], [-0.38, -0.04]], paint('#8a4a2a'), 0.14); for (const x of [-0.2, 0.06]) { bar(q, [x, 0.16, 0.12], [x + 0.1, 0.34, 0.12], 0.07, paint('#8a4a2a')); bar(q, [x + 0.1, 0.34, 0.12], [x + 0.02, 0.6, 0.12], 0.06, paint('#8a4a2a')) } },
  /** A leaf off the calendar. */
  thursday: (q) => { flat(q, [[-0.46, -0.5], [0.46, -0.5], [0.46, 0.5], [-0.46, 0.5]], CREAM); flat(q, [[-0.46, 0.26], [0.46, 0.26], [0.46, 0.5], [-0.46, 0.5]], paint('#e0523f'), 0.14); for (let i = 0; i < 8; i++) disc(q, -0.28 + (i % 4) * 0.19, 0.06 - Math.floor(i / 4) * 0.24, 0.06, i === 4 ? paint('#e0523f') : INK, 0.14) },
  /** It could be any of them. */
  anywhere: (q) => { box(q, -0.4, -0.4, 0.02, 0.8, 0.8, 0.1, CREAM); for (const [x, y] of [[-0.2, 0.2], [0.2, 0.2], [0, 0], [-0.2, -0.2], [0.2, -0.2]]) disc(q, x, y, 0.08, INK, 0.14) },
  /** Somebody is still at it. */
  works: (q) => { flat(q, [[-0.56, -0.46], [0.56, -0.46], [0, 0.56]], paint('#ffc93a')); bar(q, [0, -0.02, 0.14], [0, 0.24, 0.14], 0.1, INK); disc(q, 0, -0.24, 0.07, INK, 0.14) },
} satisfies Record<string, (q: Solid) => void>
export type Emblem = keyof typeof SIGNS
/** color: of the plate behind it. */
export const emblem = (id: Emblem, color: string): Draw => (q) => {
  q.add(new T.CylinderGeometry(1, 1, 0.14, 28).rotateX(Math.PI / 2).translate(0, 0, -0.1), INK, 40)
  disc(q, 0, 0, 0.9, paint(color), 0.02)
  SIGNS[id](q)
}
