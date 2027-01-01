/** What furniture is drawn with: a few shapes, and how to divide and repeat them. In feet from the middle of a thing's footprint, as in furniture.ts. */
import type { Part, Tone } from './furniture'
import type { Point } from './plan'

export type Span = [from: number, to: number]
export const CLOTH = 0.1
export const WOOD = 0.2
export const DARK = 0.42
export const WHITE = 0.03

export const make = (form: Part['form']) => (x: Span, y: Span, z: Span, tone: Tone, more: Partial<Part> = {}): Part => ({ form, x, y, z, tone, ...more })
export const [box, soft, round, roll, ball] = [make('box'), make('soft'), make('round'), make('roll'), make('ball')]
export const stop = { stop: true }
export const range = (n: number) => Array.from({ length: n }, (_, i) => i)
/** Evenly divides a span, with a gap between the pieces. */
export const split = ([a, b]: Span, n: number, gap = 0.04): Span[] => range(n).map((i) => [a + ((b - a) * i) / n + gap / 2, a + ((b - a) * (i + 1)) / n - gap / 2])
export const around = (at: number, width: number): Span => [at - width / 2, at + width / 2]
/** Four legs, a little in from the corners. */
export const legs = (w: number, d: number, high: number, thick = 0.2, tone: Tone = WOOD, inset = 0.08) =>
  [-1, 1].flatMap((i) => [-1, 1].map((k) => box(around(i * (w / 2 - inset - thick / 2), thick), [0, high], around(k * (d / 2 - inset - thick / 2), thick), tone)))
export const handle = (x: number, y: number, z: number, long = 0.4, upright = false) => box(around(x, upright ? 0.06 : long), around(y, upright ? long : 0.06), [z, z + 0.08], DARK)

export const SPINES = ['#b23a34', '#e9e2d0', '#2f5d8c', '#d9a441', '#3f7a55', '#2b2c33', '#d9d3c4', '#7a4a86', '#cf6a3a', '#5a88a8'] as const
/** The same "chance" every time, from 0 to 1. */
export const some = (k: number) => Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1
/** Books side by side on a board, from one end to the other. */
export function books([from, to]: Span, y: number, [back, front]: Span, high: number, seed: number): Part[] {
  const out: Part[] = []
  for (let u = from, i = 0; u < to - 0.1; i++) {
    const wide = 0.08 + some(seed * 31 + i) * 0.09
    out.push(box([u, Math.min(to, u + wide)], [y, y + high * (0.72 + some(seed * 17 + i * 3) * 0.28)], [back, front - some(i + seed) * 0.1], SPINES[Math.floor(some(seed * 7 + i * 5) * 10)]))
    u += wide + 0.004
  }
  return out
}
/** Something flat of any outline that hangs on a wall. */
export const sheet = (side: Point[], z: Span, tone: Tone, more: Partial<Part> = {}): Part => ({ form: 'front', x: [Math.min(...side.map((p) => p[0])), Math.max(...side.map((p) => p[0]))], y: [Math.min(...side.map((p) => p[1])), Math.max(...side.map((p) => p[1]))], z, tone, side, ...more })
export const oval = (x: number, y: number, rx: number, ry: number, n = 20): Point[] => range(n).map((k) => [x + Math.cos((k / n) * 2 * Math.PI) * rx, y + Math.sin((k / n) * 2 * Math.PI) * ry])
/** Cloth in folds, as a wavy strip seen from above. */
export const folds = (w: number, [y0, y1]: Span, deep: number, tone: Tone, n = Math.max(6, Math.round(w / 0.16))): Part => {
  const line = range(n + 1).map((i): Point => [-w / 2 + (w * i) / n, (i % 2 ? 1 : -1) * deep * 0.3])
  return { ...box([-w / 2, w / 2], [y0, y1], [-deep / 2, deep / 2], tone), form: 'flat', side: [...line, ...line.map(([x, z]): Point => [x, z + deep * 0.3]).reverse()] }
}
