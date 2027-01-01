/**
 * What a home is fitted out with, from its sofas to its taps, in the materials of that home. A house says which set it has (house.colors.style),
 * and then all of its wood is one wood, all of its metal one metal, and one accent comes back in every room. The first set is that of a home
 * that says nothing: the cloth and the wood that everything else is of. Shapes that are the same whoever lives there are in furniture.ts.
 */
import type { Beside } from './cabinets'
import type { Around } from './settle'
import { basinOf } from './uses'
import type { Part, Tone } from './furniture'
import { legs, around, books, box, folds, oval, range, roll, round, sheet, soft, some, type Span, split, stop } from './joinery'
import type { Point } from './plan'

type Three = [x: number, y: number, z: number]
export type Style = {
  name: string
  wood: Tone; dark: Tone; metal: Tone
  /** Cupboards and their doors, what lies on them, and what is on the wall behind. */
  joinery: Tone; doors: 'shaker' | 'plank' | 'slab' | 'arch'; counter: Tone; splash: Tone; appliance: Tone; enamel: Tone
  seat: 'rolled' | 'mission' | 'slim' | 'camel'; sofa: Tone; pillows: [Tone, Tone]; chair: Tone
  /** Covers, from the widest bed to the narrowest, and what lies at their foot. */
  beds: [Tone, Tone, Tone]; throw: Tone; linen: Tone
  /** Its ground, its border, and what is woven into it. */
  rug: [Tone, Tone, Tone]
  curtain: Tone; shade: Tone; pot: Tone; accent: Tone
  /** The lower half of a wall, and paper for one room. */
  panel: Tone; trim: Tone; paper: Tone; floor: Tone
  /** What a porch is roofed with, its posts and the shutters. */
  roof: Tone; shutter: Tone; step: Tone
}
/** In the order of house.colors.style. docs/homes.md says who lives in each. */
export const STYLES: readonly Style[] = [
  {
    name: 'As it came', wood: 0.2, dark: 0.42, metal: 'steel', joinery: 'maple', doors: 'shaker', counter: 'stone', splash: 'tile:#ece6d8', appliance: 'granite', enamel: 'granite',
    seat: 'rolled', sofa: 0.1, pillows: [0.05, 0.05], chair: 0.1, beds: [0.1, 0.1, 0.1], throw: '#e9e2d0', linen: 0.03, rug: [0.1, 0.03, 0.03], curtain: '#e6dcc6', shade: '#f3e7c8', pot: 'terracotta', accent: '#c9543c',
    panel: 'planks*0.5:#f3ecdc', trim: '#fbf7ea', paper: 'paper~1:#dfe3d2', floor: 'checker*2:#dcd6c8', roof: 'shingles*2:#5d6068', shutter: '#4d6b8a', step: 'planks@90:#a97a4e',
  },
  {
    name: 'Cheerful', wood: 'wood:#cf9a5a', dark: 'wood:#a06c3c', metal: '#dcae4c', joinery: '#4a979b', doors: 'shaker', counter: 'wood:#d9a968', splash: 'tile*0.75:#fbf6e6', appliance: '#f4efdf', enamel: '#f4efdf',
    seat: 'rolled', sofa: '#4a7fa8', pillows: ['#ef7f5b', '#f4c54f'], chair: '#f4efdf', beds: ['#6fa9b5', '#ef8a5f', 'paper~0*0.5:#4a7fa8'], throw: '#f4c54f', linen: '#fdf9ee', rug: ['#f3e6c8', '#4a7fa8', '#ef7f5b'], curtain: '#f6cf6a', shade: '#fdeec4', pot: '#ef7f5b', accent: '#ef6f4e',
    panel: 'planks*0.5:#fbf6e8', trim: '#fffaf0', paper: 'paper~0:#8fc3d6', floor: 'checker*2:#8cc4d2', roof: 'shingles*2:#4f6478', shutter: '#2f6f8f', step: 'planks@90:#c8b89c',
  },
  {
    name: 'Craftsman', wood: 'wood:#96602f', dark: 'wood:#643e22', metal: '#54432f', joinery: 'wood:#a56d38', doors: 'plank', counter: '#3f5b4c', splash: 'tile*0.75:#6f9f74', appliance: '#f0e6cc', enamel: '#4f7f5f',
    seat: 'mission', sofa: '#a65c36', pillows: ['#d6a23c', '#54784c'], chair: '#a65c36', beds: ['#6f8a4e', '#6f8a4e', '#c98838'], throw: '#b5502f', linen: '#f6ecd2', rug: ['#3f6148', '#cf9f4a', '#b5532f'], curtain: '#8a9a5b', shade: '#e8a850', pot: '#5f8f7d', accent: '#c98a2e',
    panel: 'wood:#8a5a30', trim: 'wood:#7a4c28', paper: 'paper~1:#d5d3a4', floor: 'tile*1.5:#c98a62', roof: 'shingles*2:#6b4a38', shutter: '#5b3a28', step: 'planks@90:#9a7048',
  },
  {
    name: 'City', wood: 'wood:#6b4532', dark: 'wood:#3a2820', metal: '#d1a350', joinery: '#2f4767', doors: 'slab', counter: '#f1eee6', splash: 'tile*0.75:#f3f1ea', appliance: '#c4c9ce', enamel: '#c4c9ce',
    seat: 'slim', sofa: '#dfa93a', pillows: ['#2f4767', '#c9665a'], chair: '#c9665a', beds: ['#3d5a80', '#b14f4d', '#3d5a80'], throw: '#dfa93a', linen: '#f7f3ea', rug: ['#ece3d0', '#2f4767', '#c9665a'], curtain: '#8f3d4b', shade: '#f6ead0', pot: '#2b3038', accent: '#dfa93a',
    panel: '#f1ead9', trim: '#f6efdf', paper: 'paper~3:#3b5876', floor: 'checker:#f1eee6', roof: '#33373f', shutter: '#2b3038', step: '#b9b2a6',
  },
  {
    name: 'Collector', wood: 'wood:#b06a3a', dark: 'wood:#6e3c26', metal: '#cb8048', joinery: '#86c2a6', doors: 'arch', counter: 'wood:#8a5232', splash: 'checker*0.5:#d98f62', appliance: '#f2be4e', enamel: '#d9563f',
    seat: 'camel', sofa: '#2f8488', pillows: ['#d9478a', '#f2a03c'], chair: '#f2be4e', beds: ['#d9713c', '#d9713c', '#6b4a86'], throw: '#2f8488', linen: '#fbf0da', rug: ['#a93348', '#2f3560', '#ecb44e'], curtain: '#7a4a86', shade: '#f7c86a', pot: '#d9563f', accent: '#d9478a',
    panel: '#2f6b66', trim: '#f4dfb8', paper: 'paper~2:#d98a5c', floor: 'checker:#f0d08c', roof: 'scales*1.5:#5b4a78', shutter: '#f2be4e', step: 'planks@90:#a06a48',
  },
]
type Fitting = (s: Style, w: number, h: number, d: number, beside?: Beside, as?: Around) => Part[]

// ---------- shapes ----------
/** A box with round corners, as an outline. */
const bent = ([a, b]: Span, [c, d]: Span, r: number, which = 'abcd', n = 3): Point[] => ([['a', a, c, 180], ['b', b, c, 270], ['c', b, d, 0], ['d', a, d, 90]] as const).flatMap(([name, u, v, from]): Point[] => {
  if (!which.includes(name)) return [[u, v]]
  const [cu, cv] = [u === a ? a + r : b - r, v === c ? c + r : d - r]
  return range(n + 1).map((i): Point => { const t = ((from + (90 * i) / n) * Math.PI) / 180; return [cu + Math.cos(t) * r, cv + Math.sin(t) * r] })
})
const spanOf = (all: number[]): Span => [Math.min(...all), Math.max(...all)]
/** An outline from the side, z and y, as wide as x. */
const across = (side: Point[], x: Span, tone: Tone, more: Partial<Part> = {}): Part => ({ form: 'side', side, x, y: spanOf(side.map((p) => p[1])), z: spanOf(side.map((p) => p[0])), tone, ...more })
/** An outline from above, x and z, as high as y. */
const plate = (side: Point[], y: Span, tone: Tone, more: Partial<Part> = {}): Part => ({ form: 'flat', side, y, x: spanOf(side.map((p) => p[0])), z: spanOf(side.map((p) => p[1])), tone, ...more })
export const mesh = (faces: Three[][], tone: Tone, more: Partial<Part> = {}): Part => { const all = faces.flat(); return { form: 'mesh', faces, x: spanOf(all.map((p) => p[0])), y: spanOf(all.map((p) => p[1])), z: spanOf(all.map((p) => p[2])), tone, crease: 180, ...more } }
/** Something round of any profile: how far from the middle, and how high. squash: how deep it is next to how wide. */
export function turnedOn(profile: Point[], tone: Tone, [x, z]: Point = [0, 0], n = 12, squash = 1, more: Partial<Part> = {}): Part {
  const at = ([r, y]: Point, i: number): Three => { const a = (i / n) * 2 * Math.PI; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r * squash] }
  return mesh(profile.slice(1).flatMap((q, k) => range(n).map((i): Three[] => { const p = profile[k]; const all = [at(p, i), at(q, i), at(q, i + 1), at(p, i + 1)]; return p[0] < 1e-3 ? all.slice(0, 3) : q[0] < 1e-3 ? [all[0], all[1], all[3]] : all })), tone, { crease: 50, ...more })
}
/** Round, without a line on it, and out of no more faces than its size is worth. */
const ball = (x: Span, y: Span, z: Span, tone: Tone): Part => {
  const [w, h, d] = [x[1] - x[0], y[1] - y[0], z[1] - z[0]]
  const big = Math.max(w, h, d)
  const [n, m] = big < 0.3 ? [6, 3] : big < 0.7 ? [9, 5] : [12, 7]
  return turnedOn(range(m + 1).map((i): Point => { const a = (i / m - 0.5) * Math.PI; return [i % m ? (Math.cos(a) * w) / 2 : 0, (y[0] + y[1]) / 2 + (Math.sin(a) * h) / 2] }), tone, [(x[0] + x[1]) / 2, (z[0] + z[1]) / 2], n, d / (w || 1), { crease: 180 })
}
/** Something stuffed: thick in its middle, with corners that stick out. lean: degrees that its top is away from its front. */
function puff([x, y, z]: Three, w: number, h: number, thick: number, tone: Tone, lean = 0, yaw = 0): Part {
  const n = 6
  const [cl, sl, cy, sy] = [Math.cos((lean * Math.PI) / 180), Math.sin((lean * Math.PI) / 180), Math.cos((yaw * Math.PI) / 180), Math.sin((yaw * Math.PI) / 180)]
  const at = (i: number, j: number, side: number): Three => {
    const [u, v] = [(i / n) * 2 - 1, (j / n) * 2 - 1]
    const [p, q, t] = [(u * w * (1 - 0.1 * (1 - v * v) * Math.abs(u))) / 2, (v * h * (1 - 0.1 * (1 - u * u) * Math.abs(v))) / 2, side * (thick / 2) * Math.sqrt((1 - u ** 4) * (1 - v ** 4))]
    const [b, c] = [q * cl + t * sl, t * cl - q * sl]
    return [x + p * cy + c * sy, y + b, z + c * cy - p * sy]
  }
  return mesh([1, -1].flatMap((side) => range(n).flatMap((i) => range(n).map((j): Three[] => { const f = [at(i, j, side), at(i + 1, j, side), at(i + 1, j + 1, side), at(i, j + 1, side)]; return side > 0 ? f : f.reverse() }))), tone)
}
/** A leaf that bends over: from where, which way, how long, how wide and how far up it goes first. */
function leaf([x, y, z]: Three, way: number, long: number, wide: number, up: number, tone: Tone): Part {
  const n = 5
  const at = (i: number, side: number): Three => {
    const k = i / n
    const [out, half] = [long * k * (0.55 + 0.45 * k), (wide / 2) * Math.sin(Math.PI * Math.min(0.97, 0.06 + k * 0.94)) ** 0.7 * side]
    return [x + Math.cos(way) * out - Math.sin(way) * half, y + up * Math.sin(k * 2.1) - long * 0.42 * k ** 3 + Math.abs(half) * 0.25, z + Math.sin(way) * out + Math.cos(way) * half]
  }
  const faces = range(n).flatMap((i) => [[at(i, -1), at(i, 0), at(i + 1, 0), at(i + 1, -1)], [at(i, 0), at(i, 1), at(i + 1, 1), at(i + 1, 0)]])
  return mesh([...faces, ...faces.map((f) => [...f].reverse())], tone)
}
const GREENS: Tone[] = ['#4f9a4a', '#6bb04e', '#3f8450', '#86bf58']
const crownOf = (at: Three, n: number, long: number, wide: number, up: number, seed = 0) => range(n).map((i) => leaf(at, i * 2.4 + seed, long * (0.7 + some(i + seed) * 0.45), wide, up * (0.45 + some(i * 3 + seed) * 0.75), GREENS[(i + Math.round(seed)) % 4]))
const pot = (x: number, z: number, y: number, wide: number, high: number, tone: Tone): Part[] => [turnedOn([[0, y], [wide * 0.34, y], [wide * 0.46, y + high * 0.8], [wide * 0.5, y + high * 0.8], [wide * 0.5, y + high], [wide * 0.42, y + high], [wide * 0.4, y + high * 0.86]], tone, [x, z]), round(around(x, wide * 0.84), [y + high * 0.8, y + high * 0.87], around(z, wide * 0.84), '#5f4332')]
/** A leg from a lathe: thin at its foot. */
const spindle = (x: number, z: number, high: number, thick: number, tone: Tone, more: Partial<Part> = {}): Part => round(around(x, thick), [0, high], around(z, thick), tone, { foot: 0.6, ...more })
const four = (w: number, d: number, inset: number, draw: (x: number, z: number) => Part): Part[] => [-1, 1].flatMap((i) => [-1, 1].map((k) => draw(i * (w / 2 - inset), k * (d / 2 - inset))))
const disc = (x: number, y: number, r: number, z: Span, tone: Tone, n = 18) => sheet(oval(x, y, r, r, n), z, tone)

// ---------- cupboards ----------
const pull = (s: Style, x: number, y: number, z: number, long = 0.4, upright = false): Part[] => s.doors === 'plank' || s.doors === 'arch' ? [round(around(x, 0.11), around(y, 0.11), [z, z + 0.05], s.metal), ball(around(x, 0.13), around(y, 0.13), [z + 0.03, z + 0.15], s.metal)]
  : [box(around(x, upright ? 0.05 : long), around(y, upright ? long : 0.05), [z + 0.08, z + 0.13], s.metal), ...[-1, 1].map((k) => box(around(x + (upright ? 0 : k * long * 0.4), 0.05), around(y + (upright ? k * long * 0.4 : 0), 0.05), [z, z + 0.08], s.metal))]
/** A door or the front of a drawer, the way they are made in this house. */
function front(s: Style, x: Span, y: Span, z: number): Part[] {
  const [w, h] = [x[1] - x[0], y[1] - y[0]]
  const m = Math.min(0.2, w * 0.2, h * 0.28)
  const board = box(x, y, [z, z + 0.06], s.joinery)
  if (s.doors === 'slab') return [board]
  const [u, v]: [Span, Span] = [[x[0] + m, x[1] - m], [y[0] + m, y[1] - m]]
  // the panel lies deeper than its frame: the frame is four boards
  const frame = [box([x[0], u[0]], y, [z, z + 0.08], s.joinery), box([u[1], x[1]], y, [z, z + 0.08], s.joinery), box(u, [y[0], v[0]], [z, z + 0.08], s.joinery), box(u, [v[1], y[1]], [z, z + 0.08], s.joinery)]
  const inner = box(u, v, [z, z + 0.03], s.joinery)
  if (s.doors === 'plank' && h > 1) return [...frame, ...split(u, Math.max(2, Math.round(w / 0.3)), 0.02).map((b) => box(b, v, [z, z + 0.035], s.joinery))]
  if (s.doors === 'arch' && h > 1) return [board, sheet([[u[0], v[0]], [u[1], v[0]], ...range(7).map((i): Point => { const a = (i * Math.PI) / 6; return [(u[0] + u[1]) / 2 + (Math.cos(a) * (u[1] - u[0])) / 2, v[1] - 0.2 + Math.sin(a) * 0.2] })], [z + 0.06, z + 0.09], s.joinery)]
  return [...frame, inner]
}
const doorsAcross = (s: Style, x: Span, y: Span, z: number, low: boolean, each = 1.4) => split(x, Math.max(1, Math.round((x[1] - x[0]) / each)), 0.05).flatMap((u, i, all) => {
  const k = all.length === 1 ? 1 : i % 2 ? -1 : 1
  return [...front(s, u, y, z), ...pull(s, k < 0 ? u[0] + 0.13 : u[1] - 0.13, low ? y[0] + 0.4 : y[1] - 0.4, z + 0.06, 0.45, true)]
})
const drawer = (s: Style, x: Span, y: Span, z: number) => [...front(s, x, y, z), ...pull(s, (x[0] + x[1]) / 2, (y[0] + y[1]) / 2, z + 0.06, Math.min(0.6, (x[1] - x[0]) * 0.4))]

// ---------- what stands on boards ----------
const vase = (x: number, y: number, z: number, high: number, tone: Tone) => turnedOn([[0, y], [high * 0.2, y], [high * 0.33, y + high * 0.35], [high * 0.24, y + high * 0.72], [high * 0.12, y + high * 0.85], [high * 0.17, y + high]], tone, [x, z], 10)
const mug = (x: number, y: number, z: number, tone: Tone): Part[] => [round(around(x, 0.24), [y, y + 0.27], around(z, 0.24), tone, { foot: 0.9 }), box([x + 0.11, x + 0.19], [y + 0.07, y + 0.2], around(z, 0.05), tone)]
const framed = (x: number, y: number, w: number, h: number, z: Span, frame: Tone, inner: Tone): Part[] => [box(around(x, w), [y, y + h], z, frame), box(around(x, w - 0.12), [y + 0.06, y + h - 0.06], [z[1], z[1] + 0.01], inner)]
/** A globe of somewhere that isn't the earth. */
const globe = (x: number, y: number, z: number, high: number, tone: Tone, metal: Tone): Part[] => [round(around(x, high * 0.5), [y, y + high * 0.07], around(z, high * 0.5), metal), round(around(x, high * 0.07), [y, y + high * 0.25], around(z, high * 0.07), metal), ball(around(x, high * 0.72), [y + high * 0.2, y + high * 0.92], around(z, high * 0.72), tone), round(around(x, high * 0.8), [y + high * 0.54, y + high * 0.58], around(z, high * 0.8), metal)]
/** A little rocket on three fins. */
const rocket = (x: number, y: number, z: number, high: number, body: Tone, tip: Tone): Part[] => [
  turnedOn([[0, y + high * 0.1], [high * 0.12, y + high * 0.1], [high * 0.17, y + high * 0.36], [high * 0.14, y + high * 0.68]], body, [x, z], 10), turnedOn([[high * 0.14, y + high * 0.68], [high * 0.08, y + high * 0.88], [0, y + high]], tip, [x, z], 10),
  ...range(3).map((i): Part => { const a = (i * Math.PI * 2) / 3 + 0.5; const at = (r: number, v: number, k = 0): Three => [x + Math.cos(a) * r - Math.sin(a) * k, y + v, z + Math.sin(a) * r + Math.cos(a) * k]; const f = [at(high * 0.12, high * 0.32), at(high * 0.3, high * 0.12), at(high * 0.3, 0), at(high * 0.1, high * 0.12)]; return mesh([f, [...f].reverse()], tip) }),
  ball(around(x, high * 0.13), around(y + high * 0.5, high * 0.13), around(z + high * 0.13, 0.06), '#8fd0e0'),
]
/** Something for a stretch of a shelf: books mostly, and now and then what somebody has brought from somewhere. */
function kept(s: Style, x: Span, y: number, z: Span, high: number, seed: number): Part[] {
  const wide = x[1] - x[0]
  const [mid, zm, tall] = [(x[0] + x[1]) / 2, (z[0] + z[1]) / 2, Math.min(high * 0.78, 0.95)]
  const which = Math.floor(some(seed * 3.7 + 1) * 9)
  if (wide > 1.3) { const cut = x[0] + wide * (0.45 + some(seed) * 0.2); return seed % 2 ? [...kept(s, [x[0], cut], y, z, high, seed * 2 + 11), ...books([cut + 0.06, x[1]], y, z, tall, seed)] : [...books([x[0], cut], y, z, tall, seed), ...kept(s, [cut + 0.06, x[1]], y, z, high, seed * 2 + 11)] }
  const g = Math.min(wide * 0.9, tall)
  switch (which) {
    case 0: return [vase(mid, y, zm, g, s.pot)]
    case 1: return globe(mid, y, zm, Math.min(g, z[1] - z[0]), '#5fa7b8', s.metal)
    case 2: return framed(mid, y, Math.min(wide * 0.8, 0.8), tall * 0.8, around(zm - 0.1, 0.06), s.wood, '#f3e2c4').concat(ball(around(mid, 0.26), around(y + tall * 0.46, 0.28), [zm - 0.09, zm - 0.02], '#c98a62'))
    case 3: return [...pot(mid, zm, y, Math.min(0.5, wide), tall * 0.45, s.pot), ...crownOf([mid, y + tall * 0.4, zm], 7, 0.42, 0.16, 0.3, seed)]
    case 4: return rocket(mid, y, zm, tall, '#f4efdf', s.accent)
    case 5: return range(3).map((i) => soft(around(mid, Math.min(wide * 0.85, 0.8) - i * 0.07), [y + i * 0.13, y + 0.12 + i * 0.13], [z[0] + 0.05, z[1] - 0.08], (['#b23a34', '#e9e2d0', '#2f5d8c'] as const)[(i + seed) % 3])) // books lying down
    case 6: return [ball(around(mid - 0.05, 0.42), [y, y + 0.36], around(zm, 0.36), '#a8b39a'), ball(around(mid + 0.16, 0.26), [y + 0.2, y + 0.44], around(zm + 0.06, 0.24), '#b9c4aa'), ...[-1, 1].map((k) => ball(around(mid + 0.16 + k * 0.06, 0.06), [y + 0.34, y + 0.4], around(zm + 0.17, 0.05), '#26272b'))] // a stone somebody thinks is a turtle
    default: return books(x, y, z, tall, seed + 5)
  }
}

// ---------- pictures ----------
/** A frame with a sheet of paper in it: what is on it goes from 0 to 1, across and up. */
function picture(s: Style, w: number, h: number, d: number, ground: Tone, draw: (on: (p: Point[], tone: Tone, k?: number) => Part, dot: (x: number, y: number, r: number, tone: Tone, k?: number) => Part) => Part[], mat = true): Part[] {
  const rim = Math.min(0.14, w * 0.07)
  const m = mat ? rim + Math.min(0.22, w * 0.09) : rim
  const z = d / 2 - 0.03
  const at = ([x, y]: Point): Point => [-w / 2 + m + x * (w - 2 * m), m + y * (h - 2 * m)]
  const [frame, unit] = [s.wood, Math.min(w, h) - 2 * m]
  return [
    box([-w / 2, w / 2], [0, h], [-d / 2, z - 0.02], '#f8f2e2'), ...[[-w / 2, -w / 2 + rim], [w / 2 - rim, w / 2]].map((x) => box(x as Span, [0, h], [-d / 2, d / 2], frame)), ...[[0, rim], [h - rim, h]].map((y) => box([-w / 2 + rim, w / 2 - rim], y as Span, [-d / 2, d / 2], frame)),
    box([-w / 2 + m, w / 2 - m], [m, h - m], [z - 0.02, z - 0.015], ground),
    ...draw((p, tone, k = 1) => sheet(p.map(at), [z - 0.015, z - 0.015 + k * 0.005], tone, { bare: true }), (x, y, r, tone, k = 1) => { const [u, v] = at([x, y]); return sheet(oval(u, v, r * unit, r * unit, r < 0.03 ? 5 : 20), [z - 0.015, z - 0.015 + k * 0.005], tone) }),
  ]
}
const hills = (y: number, rise: number, seed: number): Point[] => [[0, 0], [1, 0], ...range(13).map((i): Point => [1 - i / 12, y + Math.sin(i * 0.9 + seed) * rise + Math.sin(i * 0.37 + seed * 2) * rise])]
const ART = {
  /** A house under a dome on the moon, with somebody's earth going up behind the hills. */
  moonart: (s, w, h, d) => picture(s, w, h, d, '#26305a', (on, dot) => [
    ...range(16).map((i) => dot(some(i * 3), 0.4 + some(i * 7) * 0.58, 0.006 + (i % 3) * 0.003, '#fdf3d0')), dot(0.7, 0.7, 0.2, '#5fb2d8'), on([[0.6, 0.72], [0.68, 0.82], [0.76, 0.78], [0.72, 0.68]], '#7fc06a', 2), on([[0.72, 0.6], [0.8, 0.64], [0.82, 0.58]], '#7fc06a', 2),
    on(hills(0.4, 0.04, 1), '#8a86a8', 3), on(hills(0.26, 0.03, 4), '#cfc8d4', 4), dot(0.3, 0.3, 0.13, '#f4d98a', 5), on([[0.12, 0.05], [0.48, 0.05], [0.48, 0.3], [0.12, 0.3]], '#cfc8d4', 6), on([[0.26, 0.3], [0.34, 0.3], [0.34, 0.38], [0.26, 0.38]], '#c9543c', 7),
  ], false),
  /** All the worlds one can get to in a row, by somebody who has been. */
  worldsart: (s, w, h, d) => picture(s, w, h, d, '#f3e6c4', (on, dot) => [
    ...([[0.08, 0.1, '#f2a03c'], [0.24, 0.05, '#b9a68c'], [0.38, 0.075, '#5fb2d8'], [0.52, 0.055, '#d9704a'], [0.7, 0.13, '#e8c48a'], [0.9, 0.08, '#7aa8c8']] as const).flatMap(([x, r, c], i) => [dot(x, 0.55 + Math.sin(i * 1.7) * 0.1, r, c, 2), on([[x - 0.03, 0.16], [x + 0.03, 0.16], [x + 0.03, 0.175], [x - 0.03, 0.175]], '#5b4636')]),
    on([[0, 0.545], [1, 0.545], [1, 0.555], [0, 0.555]], '#b9a27a'), on([[0.58, 0.44], [0.83, 0.62], [0.82, 0.64], [0.57, 0.46]], '#8a5a3a', 3), on([[0.25, 0.9], [0.75, 0.9], [0.75, 0.94], [0.25, 0.94]], '#5b4636'),
  ]),
  /** A fern, pressed and drawn, with the name that it was given. */
  fernart: (s, w, h, d) => picture(s, w, h, d, '#f6efd8', (on) => [
    on([[0.49, 0.12], [0.51, 0.12], [0.52, 0.92], [0.5, 0.94]], '#4f7f4a'),
    ...range(8).flatMap((i) => [-1, 1].map((k) => { const [y, r] = [0.2 + i * 0.088, 0.4 - i * 0.042]; return on([[0.5, y], [0.5 + k * r * 0.5, y + 0.05], [0.5 + k * r, y + 0.13], [0.5 + k * r * 0.42, y + 0.1]], i % 2 ? '#6f9f58' : '#4f8a52', 2) })), on([[0.34, 0.04], [0.66, 0.04], [0.66, 0.06], [0.34, 0.06]], '#7a6248'),
  ]),
  /** Flat paint in big shapes: a town, seen by somebody who had just come from a planet with rings. */
  cityart: (s, w, h, d) => picture(s, w, h, d, '#f0d9a8', (on, dot) => [
    dot(0.66, 0.68, 0.19, '#d9563f'), on([[0.4, 0.6], [0.93, 0.74], [0.93, 0.77], [0.4, 0.63]], '#2f4767', 2), ...range(8).map((i) => on([[i / 8, 0], [(i + 1) / 8, 0], [(i + 1) / 8, 0.2 + some(i + 2) * 0.32], [i / 8, 0.2 + some(i + 2) * 0.32]], (['#2f4767', '#7fa3a8', '#dfa93a', '#3a2f3f'] as const)[(i * 3) % 4], 3)),
    ...range(14).map((i) => on([[0.02 + (i % 7) / 7.3, 0.06 + (i > 6 ? 0.09 : 0)], [0.045 + (i % 7) / 7.3, 0.06 + (i > 6 ? 0.09 : 0)], [0.045 + (i % 7) / 7.3, 0.1 + (i > 6 ? 0.09 : 0)], [0.02 + (i % 7) / 7.3, 0.1 + (i > 6 ? 0.09 : 0)]], '#f6e3a8', 4)),
  ], false),
  /** For a concert that has not been held yet, on a ring of Saturn. */
  gigart: (s, w, h, d) => picture(s, w, h, d, '#c9425a', (on, dot) => [
    ...range(7).map((i) => { const a = 0.35 + (i / 6) * 2.4; return on([[0.5, 0.42], [0.5 + Math.cos(a) * 0.9, 0.42 + Math.sin(a) * 0.62], [0.5 + Math.cos(a + 0.2) * 0.9, 0.42 + Math.sin(a + 0.2) * 0.62]].map(([x, y]): Point => [Math.max(0, Math.min(1, x)), Math.min(1, y)]), '#e8745a') }),
    dot(0.5, 0.52, 0.27, '#f2c65a', 2), on([[0.06, 0.5], [0.94, 0.6], [0.94, 0.63], [0.06, 0.53]], '#2f2438', 3), on([[0.47, 0.24], [0.53, 0.24], [0.52, 0.5], [0.48, 0.5]], '#2f2438', 4), dot(0.5, 0.56, 0.08, '#2f2438', 4), ...[0.17, 0.11].map((y, i) => on([[0.14 + i * 0.08, y], [0.86 - i * 0.08, y], [0.86 - i * 0.08, y + 0.035], [0.14 + i * 0.08, y + 0.035]], '#f6e8c8', 4)),
  ], false),
  /** A ship under full sail, on a sea with two moons over it. */
  shipart: (s, w, h, d) => picture(s, w, h, d, '#f1c98a', (on, dot) => [
    dot(0.76, 0.76, 0.1, '#fbf0d0'), dot(0.6, 0.85, 0.045, '#fbf0d0'), on([[0.2, 0.34], [0.78, 0.34], [0.7, 0.2], [0.28, 0.2]], '#7a3f2a', 3), ...[0.34, 0.5, 0.65].flatMap((x, i) => [on([[x - 0.005, 0.3], [x + 0.005, 0.3], [x + 0.005, 0.86 - i * 0.05], [x - 0.005, 0.86 - i * 0.05]], '#5b3524', 3), ...[0.4, 0.6].map((y) => on([[x - 0.09, y], [x + 0.06, y], [x + 0.075, y + 0.08], [x + 0.05, y + 0.17], [x - 0.08, y + 0.17], [x - 0.06, y + 0.08]], '#fbf3e0', 4))]),
    on(hills(0.24, 0.018, 2), '#2f7f8f', 5), on(hills(0.12, 0.018, 5), '#25607a', 6),
  ]),
  /** Nine beetles on pins. Two of them are from somewhere without trees. */
  beetleart: (s, w, h, d) => picture(s, w, h, d, '#f6ecd0', (on, dot) => range(9).flatMap((i) => {
    const [x, y, c] = [0.18 + (i % 3) * 0.32, 0.17 + Math.floor(i / 3) * 0.33, (['#2f8f6a', '#c9543c', '#3f5fa8', '#d9a441', '#7a4a86', '#2f7f8f', '#b5702a', '#d9478a', '#4a6a3a'] as const)[i]]
    return [...[-1, 1].flatMap((k) => range(3).map((n) => on([[x, y + (n - 1) * 0.05], [x + k * 0.12, y + (n - 1) * 0.09], [x + k * 0.12, y + (n - 1) * 0.09 - 0.012], [x, y + (n - 1) * 0.05 - 0.012]], '#2b2430'))), on(oval(x, y, 0.07, 0.1, 14), c, 2), dot(x, y + 0.1, 0.045, '#2b2430', 2), on([[x - 0.004, y - 0.1], [x + 0.004, y - 0.1], [x + 0.004, y + 0.08], [x - 0.004, y + 0.08]], '#2b2430', 3)]
  })),
} satisfies Record<string, Fitting>
/** Two heads and shoulders, or one, or somebody's dog. */
function faces(x: number, y: number, w: number, h: number, z: number, n: number): Part[] {
  const [skin, hair, shirt] = [['#f0c8a0', '#a8714a', '#e0a878', '#7a4e34'], ['#4a2f22', '#d9a441', '#2b2430', '#b5532f'], ['#ef7f5b', '#4a7fa8', '#6fae5f', '#f4c54f']] as const
  if (n === 3) return [sheet(oval(x, y + h * 0.42, w * 0.24, h * 0.26), [z, z + 0.006], '#c98f52'), ...[-1, 1].map((k) => sheet(oval(x + k * w * 0.22, y + h * 0.52, w * 0.08, h * 0.2), [z, z + 0.012], '#8a5a34')), sheet(oval(x, y + h * 0.34, w * 0.07, h * 0.07), [z, z + 0.018], '#2b2430')]
  const heads = n === 1 ? [-0.18, 0.18] : [0]
  return heads.flatMap((k, i) => { const [u, v] = [x + k * w, y + h * (0.56 - i * 0.08)]; const c = n + i; return [sheet([...oval(u, y + h * 0.08, w * 0.2, h * 0.3, 16).filter(([, b]) => b >= y + h * 0.08), [u - w * 0.2, y + h * 0.08]], [z, z + 0.006], shirt[c % 4]), sheet(oval(u, v + 0.03 * h, w * 0.15, h * 0.17), [z, z + 0.01], hair[c % 4]), sheet(oval(u, v - 0.02 * h, w * 0.115, h * 0.135), [z, z + 0.016], skin[c % 4])] })
}

// ---------- everything ----------
const crossBar = (w: number, y: number, z: number, tone: Tone) => roll([-w / 2, w / 2], around(y, 0.07), around(z, 0.07), tone)
/** Cloth over the edge of a bed: down at either side, and over its corners. */
const draped = (w: number, foot: number, top: number, z: Span, thick: number, tone: Tone): Part => sheet([...bent([-w / 2, w / 2], [foot, top], 0.2, 'cd', 3), ...bent([-w / 2 + thick, w / 2 - thick], [foot, top - thick], 0.14, 'cd', 3).reverse()].filter(([, y], i, all) => i < 100 && all.length > 0 && y >= foot), z, tone)
const coat = (x: number, top: number, z: number, long: number, tone: Tone, lining: Tone): Part[] => [
  sheet([[x - 0.1, top], [x + 0.1, top], [x + 0.32, top - 0.22], [x + 0.36, top - long * 0.5], [x + 0.42, top - long], [x - 0.42, top - long], [x - 0.36, top - long * 0.5], [x - 0.32, top - 0.22]], [z, z + 0.26], tone),
  sheet([[x - 0.05, top - 0.08], [x + 0.05, top - 0.08], [x + 0.05, top - long + 0.06], [x - 0.05, top - long + 0.06]], [z + 0.26, z + 0.27], lining), ball(around(x, 0.12), around(top - 0.02, 0.12), [z + 0.02, z + 0.12], lining),
]
const boot = (x: number, z: number, y: number, tone: Tone): Part[] => [-0.15, 0.15].map((k) => across([[z - 0.22, y], [z + 0.3, y], [z + 0.3, y + 0.14], [z + 0.02, y + 0.24], [z, y + 0.62], [z - 0.22, y + 0.62]], around(x + k, 0.22), tone))
const shoe = (x: number, z: number, y: number, tone: Tone): Part[] => [-0.14, 0.14].map((k) => across([[z - 0.3, y], [z + 0.32, y], [z + 0.33, y + 0.1], [z + 0.12, y + 0.17], [z - 0.05, y + 0.28], [z - 0.3, y + 0.27]], around(x + k, 0.22), tone))
const flower = (x: number, y: number, z: number, high: number, tone: Tone, lean = 0): Part[] => [mesh([[[x - 0.015, y, z], [x + 0.015, y, z], [x + lean + 0.015, y + high, z], [x + lean - 0.015, y + high, z]], [[x + 0.015, y, z], [x - 0.015, y, z], [x + lean - 0.015, y + high, z], [x + lean + 0.015, y + high, z]]], '#4f8a45', { bare: true }), ball(around(x + lean, 0.24), around(y + high, 0.22), around(z, 0.24), tone), ball(around(x + lean, 0.1), around(y + high + 0.09, 0.1), around(z + 0.03, 0.1), '#f4c54f')]
const shelfOf = (s: Style, w: number, h: number, d: number, tone: Tone, across_: number, down: number, seed: number): Part[] => {
  const [xs, inner] = [split([-w / 2 + 0.05, w / 2 - 0.05], across_, 0.1), (h - 0.55) / down]
  return [
    box([-w / 2, w / 2], [0, h], [-d / 2, -d / 2 + 0.05], s.dark), ...range(across_ + 1).map((i) => box(around(-w / 2 + 0.05 + ((w - 0.1) * i) / across_, 0.1), [0, h - 0.12], [-d / 2 + 0.05, d / 2], tone)),
    ...range(down + 1).map((i) => box([-w / 2 + 0.1, w / 2 - 0.1], [0.32 + i * inner, 0.41 + i * inner], [-d / 2 + 0.05, d / 2 - 0.03], tone)), box([-w / 2 + 0.05, w / 2 - 0.05], [0, 0.32], [d / 2 - 0.1, d / 2 - 0.04], tone), box([-w / 2 - 0.06, w / 2 + 0.06], [h - 0.12, h], [-d / 2, d / 2 + 0.06], tone),
    ...xs.flatMap((x, i) => range(down).flatMap((r) => kept(s, [x[0] + 0.05, x[1] - 0.05], 0.41 + r * inner, [-d / 2 + 0.1, d / 2 - 0.14], inner - 0.12, seed + i * 13 + r * 5))),
  ]
}
/** Two panels of cloth on a rod, held back at the sides. */
function drapes(s: Style, w: number, h: number, d: number): Part[] {
  const wide = Math.min(1.5, w * 0.24)
  const rows: Point[] = [[1, 1], [0.93, 0.98], [0.45, 0.36], [0.38, 0.4], [0, 0.72]] // how high, and how much of its width is left there
  const n = 8
  const panel = (k: -1 | 1) => {
    const at = (i: number, [y, much]: Point): Three => [k * (w / 2 - 0.12 - (wide * much * i) / n), y * (h - 0.12), (i % 2 ? 1 : -1) * d * 0.22 * (much < 0.5 ? 0.45 : 1)]
    const all = rows.slice(1).flatMap((q, r) => range(n).map((i): Three[] => [at(i, rows[r]), at(i + 1, rows[r]), at(i + 1, q), at(i, q)]))
    return [mesh([...all, ...all.map((f) => [...f].reverse())], s.curtain), soft([Math.min(k * (w / 2 - 0.08), k * (w / 2 - 0.2 - wide * 0.4)), Math.max(k * (w / 2 - 0.08), k * (w / 2 - 0.2 - wide * 0.4))], around(h * 0.41, 0.12), [-d * 0.3, d * 0.32], s.accent)]
  }
  return [...panel(-1), ...panel(1), roll([-w / 2, w / 2], around(h - 0.08, 0.09), around(0, 0.09), s.metal), ...[-1, 1].flatMap((k) => [ball(around(k * (w / 2 + 0.05), 0.18), around(h - 0.08, 0.18), around(0, 0.18), s.metal), box(around(k * (w / 2 - 0.25), 0.06), around(h - 0.08, 0.06), [-d / 2, 0], s.metal)])]
}

const PLAIN = {
  // ---------- to sit and lie on ----------
  sofa(s, w, h, d) {
    const [arm, seat, n] = [0.5, h * 0.52, Math.max(1, Math.round((w - 1) / 1.9))]
    const inner: Span = [-w / 2 + arm, w / 2 - arm]
    const [b, f] = [-d / 2, d / 2 - 0.05]
    const thin = s.seat === 'slim'
    const cushions = split(inner, n, 0.03).flatMap((x) => [
      across(bent([b + 0.7, f + 0.04], [seat - 0.5, seat], 0.17, 'bc'), x, s.sofa, stop),
      across([[b + 0.5, seat - 0.05], [b + 0.96, seat - 0.05], [b + 0.92, seat + 0.4], [b + 0.7, h - 0.2], [b + 0.55, h - 0.06], [b + 0.4, h - 0.1], [b + 0.34, h - 0.3]], [x[0] + 0.02, x[1] - 0.02], s.sofa),
      ...(thin ? range(6).map((i) => ball(around(x[0] + ((x[1] - x[0]) * (1 + (i % 3))) / 4, 0.07), around(seat + 0.36 + Math.floor(i / 3) * 0.42, 0.07), [b + 0.92 - Math.floor(i / 3) * 0.13 - 0.06, b + 0.92 - Math.floor(i / 3) * 0.13 + 0.03], s.sofa)) : []),
    ])
    const back = s.seat === 'camel'
      ? sheet([[-w / 2 + 0.12, 0.3], [w / 2 - 0.12, 0.3], ...range(15).map((i): Point => { const k = 1 - i / 7; return [k * (w / 2 - 0.12), h - 0.32 + 0.4 * (0.5 + 0.5 * Math.cos(k * Math.PI)) ** 1.2] })], [b, b + 0.55], s.sofa, stop)
      : across(bent([b, b + 0.55], [thin ? 0.55 : 0.3, h], 0.16, 'cd'), [-w / 2 + 0.1, w / 2 - 0.1], s.seat === 'mission' ? s.wood : s.sofa, stop)
    const arms = [-1, 1].flatMap((k): Part[] => {
      const x: Span = k < 0 ? [-w / 2, inner[0]] : [inner[1], w / 2]
      if (s.seat === 'mission') return [
        box(x, [h * 0.72, h * 0.72 + 0.12], [b, f + 0.12], s.wood, stop), ...[b + 0.12, f - 0.12].map((z) => box(around(k * (w / 2 - 0.2), 0.24), [0, h * 0.72], around(z, 0.24), s.wood, stop)),
        ...split([b + 0.35, f - 0.35], 5, 0.16).map((z) => box(around(k * (w / 2 - 0.2), 0.07), [0.6, h * 0.72], z, s.wood)), box(around(k * (w / 2 - 0.2), 0.12), [0.45, 0.62], [b + 0.24, f - 0.24], s.wood, stop),
      ]
      if (thin) return [sheet(bent(k < 0 ? [x[0] + 0.12, x[1]] : [x[0], x[1] - 0.12], [0.55, h * 0.76], 0.1, 'cd'), [b, f], s.sofa, stop)]
      return [sheet(bent([x[0] + 0.05, x[1] - 0.05], [0.3, h * 0.7], 0.05, ''), [b + 0.05, f - 0.03], s.sofa, stop), sheet(oval((x[0] + x[1]) / 2, h * 0.7, 0.29, 0.21, 14), [b + 0.05, f + 0.02], s.sofa, stop), sheet(oval((x[0] + x[1]) / 2, h * 0.7, 0.12, 0.09, 10), [f + 0.02, f + 0.05], s.seat === 'camel' ? s.metal : s.sofa)]
    })
    const [u, v] = [Math.min(1.35, w * 0.4), seat + 0.6]
    const base = thin ? 0.55 : 0.3
    return [
      ...four(w, d, 0.24, (x, z) => spindle(x, z, base + 0.02, thin ? 0.12 : 0.24, thin ? s.metal : s.dark)), box([-w / 2 + (s.seat === 'mission' ? 0.3 : 0.06), w / 2 - (s.seat === 'mission' ? 0.3 : 0.06)], [base, seat - 0.44], [b + 0.03, f], s.seat === 'mission' ? s.wood : s.sofa, stop), back, ...arms, ...cushions,
      ...(s.seat === 'camel' ? [box([-w / 2 + 0.04, w / 2 - 0.04], [0.06, 0.34], [f - 0.02, f + 0.03], 'planks*0.5:#ecb44e')] : []),
      ...(w < 4 ? [puff([0, v, b + 1.12], 1.25, 1.05, 0.45, s.pillows[0], 20)] : [puff([-w / 2 + arm + u / 2 + 0.05, v, b + 1.2], u, 1.2, 0.45, s.pillows[0], 20, 12), puff([w / 2 - arm - u / 2 - 0.08, v, b + 1.18], u, 1.15, 0.45, s.pillows[1], 20, -14), ...(w > 6 ? [puff([-w / 2 + arm + u * 1.1, v - 0.08, b + 1.42], u * 0.9, 0.95, 0.4, s.pillows[1], 24, 6)] : [])]),
    ]
  },
  chair(s, w, h, d) {
    const seat = h * 0.53
    const tone = s.chair
    const b = -d / 2 + 0.1
    const posts = [-1, 1].map((i) => round(around(i * (w / 2 - 0.14), 0.13), [0, h - 0.12], around(b, 0.13), tone, { foot: 0.8 }))
    const top = sheet([...range(9).map((i): Point => { const k = i / 4 - 1; return [k * (w / 2), h - 0.34 + 0.05 * (1 - k * k)] }), ...range(9).map((i): Point => { const k = 1 - i / 4; return [k * (w / 2), h - 0.08 + 0.1 * (1 - k * k)] })], around(b, 0.13), tone)
    const bars: Part[] = s.seat === 'mission' ? split([-w / 2 + 0.3, w / 2 - 0.3], 3, 0.12).map((x) => box(x, [seat, h - 0.28], around(b, 0.06), tone))
      : s.seat === 'slim' ? [sheet(bent([-w / 2 + 0.16, w / 2 - 0.16], [seat + 0.32, h - 0.12], 0.18), around(b + 0.05, 0.2), tone)]
      : s.seat === 'camel' ? [0.26, 0.5].map((k) => box([-w / 2 + 0.18, w / 2 - 0.18], [seat + (h - seat) * k, seat + (h - seat) * k + 0.14], around(b, 0.08), tone))
      : range(4).map((i) => round(around(-w / 2 + 0.36 + (i * (w - 0.72)) / 3, 0.07), [seat, h - 0.28], around(b, 0.07), tone))
    return [
      ...posts, ...[-1, 1].map((i) => spindle(i * (w / 2 - 0.14), d / 2 - 0.14, seat - 0.15, 0.17, tone)), ...[-1, 1].map((i) => box(around(i * (w / 2 - 0.14), 0.06), around(h * 0.2, 0.07), [b, d / 2 - 0.14], tone)),
      plate(bent([-w / 2, w / 2], [-d / 2 + 0.03, d / 2], 0.2), [seat - 0.17, seat - 0.05], tone, stop), plate(bent([-w / 2 + 0.08, w / 2 - 0.08], [-d / 2 + 0.2, d / 2 - 0.06], 0.22), [seat - 0.05, seat + 0.05], s === STYLES[0] ? '#d9c39a' : s.pillows[1]), ...bars, ...(s.seat === 'slim' ? [] : [top]),
    ]
  },
  bed(s, w, h, d) {
    const [top, head] = [h * 0.52, -d / 2 + 0.3]
    const [cover, W] = [s.beds[w > 5.8 ? 0 : w > 4.2 ? 1 : 2], w - 0.24]
    const two = w > 4.2 ? 2 : 1
    const z: Span = [-d / 2, -d / 2 + 0.2]
    const board: Part[] = s.seat === 'mission' ? [...[-1, 1].map((k) => box(around(k * (w / 2 - 0.13), 0.26), [0, h + 0.06], [z[0], z[1] + 0.06], s.wood, stop)), box([-w / 2 + 0.2, w / 2 - 0.2], [h - 0.35, h - 0.08], z, s.wood, stop), box([-w / 2 - 0.05, w / 2 + 0.05], [h - 0.08, h + 0.02], [z[0], z[1] + 0.1], s.wood), box([-w / 2 + 0.2, w / 2 - 0.2], [1, 1.5], z, s.wood), ...split([-w / 2 + 0.3, w / 2 - 0.3], Math.round(w * 1.7), 0.14).map((x) => box(x, [1.5, h - 0.35], [z[0] + 0.05, z[1] - 0.05], s.wood))]
      : s.seat === 'slim' ? [sheet(bent([-w / 2 - 0.1, w / 2 + 0.1], [0.3, h], 0.3, 'cd'), [z[0], z[1] + 0.08], s.throw, stop), ...range(3).flatMap((r) => range(Math.round(w)).map((i) => ball(around(((i + 0.5 + (r % 2) * 0.5) / Math.round(w) - 0.5) * (w - 0.4) * 0.96, 0.1), around(h - 0.35 - r * 0.45, 0.1), [z[1] + 0.04, z[1] + 0.13], s.throw)))]
      : s.seat === 'camel' ? [...[-1, 1].flatMap((k) => [round(around(k * (w / 2 - 0.08), 0.16), [0, h], around(z[0] + 0.1, 0.16), s.metal, stop), ball(around(k * (w / 2 - 0.08), 0.28), [h - 0.03, h + 0.25], around(z[0] + 0.1, 0.28), s.metal)]), ...[h - 0.25, h * 0.56].map((y) => crossBar(w - 0.16, y, z[0] + 0.1, s.metal)), ...range(Math.round(w * 1.4)).map((i, _, all) => round(around(-w / 2 + ((i + 1) * w) / (all.length + 1), 0.07), [h * 0.4, h - 0.25], around(z[0] + 0.1, 0.07), s.metal))]
      : [sheet([[-w / 2, 0], [w / 2, 0], [w / 2, h - 0.5], ...range(11).map((i): Point => { const a = (i * Math.PI) / 10; return [Math.cos(a) * (w / 2 - 0.12), h - 0.5 + Math.sin(a) * 0.5] }), [-w / 2, h - 0.5]], z, s.wood, stop), sheet([[-w / 2 + 0.3, 1.2], [w / 2 - 0.3, 1.2], ...range(11).map((i): Point => { const a = (i * Math.PI) / 10; return [Math.cos(a) * (w / 2 - 0.32), h - 0.62 + Math.sin(a) * 0.38] })], [z[1], z[1] + 0.05], s.wood)]
    return [
      ...board, box([-w / 2 + 0.06, w / 2 - 0.06], [0.45, top - 0.72], [z[1], d / 2 - 0.04], s.seat === 'slim' ? s.throw : s.seat === 'camel' ? s.metal : s.wood, stop), ...[-1, 1].map((k) => spindle(k * (w / 2 - 0.2), d / 2 - 0.2, 0.46, 0.24, s.dark)),
      soft([-W / 2, W / 2], [top - 0.74, top - 0.06], [head, d / 2 - 0.08], s.linen, stop),
      draped(W + 0.18, 0.72, top, [head + 1.95, d / 2 - 0.02], 0.12, cover), box([-W / 2 - 0.08, W / 2 + 0.08], [0.72, top - 0.14], [d / 2 - 0.04, d / 2 + 0.04], cover),
      draped(W + 0.3, 0.95, top + 0.06, [head + 1.62, head + 2.12], 0.14, s.linen), draped(W + 0.26, 0.6, top + 0.05, [d / 2 - 1.75, d / 2 - 0.35], 0.12, s.throw),
      ...split([-W / 2 + 0.12, W / 2 - 0.12], two, 0.16).flatMap((x) => [puff([(x[0] + x[1]) / 2, top + 0.34, head + 0.48], x[1] - x[0], 1.3, 0.62, s.linen, 52), puff([(x[0] + x[1]) / 2, top + 0.36, head + 0.98], (x[1] - x[0]) * 0.86, 1.1, 0.5, s === STYLES[0] ? cover : s.pillows[0], 48)]),
      ...(two > 1 ? [puff([0.1, top + 0.32, head + 1.4], 1.3, 0.85, 0.42, s === STYLES[0] ? s.throw : s.pillows[1], 46, 4)] : []),
    ]
  },
  // ---------- tables ----------
  table(s, w, h, d) {
    const low = h < 1.7
    const small = Math.max(w, d) < 2.4
    const top = plate(small ? oval(0, 0, w / 2, d / 2, 20) : bent([-w / 2, w / 2], [-d / 2, d / 2], low ? 0.32 : 0.22), [h - 0.13, h], s.wood, stop)
    if (small) return [top, round(around(0, 0.2), [0.1, h - 0.13], around(0, 0.2), s.dark, stop), round(around(0, w * 0.6), [0, 0.1], around(0, d * 0.6), s.dark, stop)]
    const inset = low ? 0.28 : 0.34
    const [u, v] = [w / 2 - inset, d / 2 - inset]
    const under = s.seat === 'slim' ? [...[-1, 1].flatMap((k) => [box(around(k * u, 0.12), [0, 0.1], [-v, v], s.metal, stop), box(around(k * u, 0.12), [h - 0.23, h - 0.13], [-v, v], s.metal), ...[-1, 1].map((m) => box(around(k * u, 0.12), [0, h - 0.13], around(m * v, 0.12), s.metal, stop))]), box([-u, u], around(h - 0.18, 0.08), around(0, 0.12), s.metal)]
      : [box([-u, u], [h - (low ? 0.32 : 0.48), h - 0.13], [-v, v], s === STYLES[0] ? 0.1 : s.wood), ...four(w, d, inset, (x, z) => (s.seat === 'mission' ? box(around(x, 0.3), [0, h - 0.13], around(z, 0.3), s.wood, stop) : spindle(x, z, h - 0.13, low ? 0.24 : 0.32, s.wood, stop)))]
    if (!low) return [top, ...under, ...(s.seat === 'mission' ? [box([-u, u], [0.55, 0.75], around(0, 0.2), s.wood), ...[-1, 1].map((k) => box(around(k * u, 0.2), [0.55, 0.75], [-v, v], s.wood))] : [])]
    return [top, ...under, box([-u + 0.05, u - 0.05], [0.4, 0.48], [-v + 0.05, v - 0.05], s.wood), ...range(3).map((i) => soft(around(-u * 0.45, 0.9 - i * 0.08), [0.48 + i * 0.11, 0.58 + i * 0.11], around(0.02 * i, 0.62), ([s.pillows[0], '#f0e6cc', s.pillows[1]] as const)[i])), soft(around(u * 0.45, 0.8), [0.48, 0.74], around(0, 0.6), s.pot)]
  },
  desk(s, w, h, d) {
    const side = Math.min(1.45, w * 0.32)
    return [
      plate(bent([-w / 2, w / 2], [-d / 2, d / 2], 0.14), [h - 0.12, h], s.wood, stop), box([w / 2 - side, w / 2 - 0.08], [0.3, h - 0.12], [-d / 2 + 0.1, d / 2 - 0.14], s === STYLES[0] ? 0.1 : s.joinery, stop), ...[-1, 1].flatMap((k) => [spindle(w / 2 - 0.2, k * (d / 2 - 0.28), 0.3, 0.16, s.dark), spindle(-w / 2 + 0.2, k * (d / 2 - 0.22), h - 0.12, 0.19, s.wood, stop)]),
      ...split([0.36, h - 0.17], 3, 0.05).flatMap((y) => drawer(s, [w / 2 - side + 0.05, w / 2 - 0.13], y, d / 2 - 0.14)), box([-w / 2 + 0.2, w / 2 - side], [h - 0.5, h - 0.12], [-d / 2 + 0.1, -d / 2 + 0.16], s.wood),
    ]
  },
  dresser(s, w, h, d) {
    const [z, body] = [d / 2 - 0.08, s === STYLES[0] ? s.wood : s.wood]
    return [
      ...four(w, d, 0.16, (x, v) => spindle(x, v, 0.36, 0.2, s.dark)), box([-w / 2 + 0.05, w / 2 - 0.05], [0.34, h - 0.1], [-d / 2, z], body, stop), plate(bent([-w / 2, w / 2], [-d / 2, d / 2], 0.1, 'cd'), [h - 0.1, h], body, stop),
      ...split([0.42, h - 0.14], 3, 0.06).flatMap((y, r) => split([-w / 2 + 0.1, w / 2 - 0.1], r === 2 ? 3 : 2, 0.06).flatMap((x) => [box(x, y, [z, z + 0.06], body), ...[-1, 1].slice(r === 2 ? 1 : 0).map((k) => ball(around((x[0] + x[1]) / 2 + (r === 2 ? 0 : k * (x[1] - x[0]) * 0.26), 0.13), around((y[0] + y[1]) / 2, 0.13), [z + 0.04, z + 0.16], s.metal))])),
    ]
  },
  // ---------- light ----------
  lamp: (s, w, h) => [
    turnedOn([[0, 0], [w * 0.3, 0], [w * 0.3, 0.06], [w * 0.08, 0.14], [0.05, 0.3]], s === STYLES[0] ? 'black' : s.metal), round(around(0, 0.08), [0.1, h - 0.45], around(0, 0.08), s === STYLES[0] ? 'black' : s.metal), ball(around(0, 0.18), around(h * 0.45, 0.16), around(0, 0.18), s.metal),
    ...(s.seat === 'mission' ? [turnedOn([[w / 2 + 0.05, h - 0.72], [w / 2 + 0.04, h - 0.62], [w * 0.2, h - 0.08], [0.06, h - 0.02]], s.shade, [0, 0], 8, 1, { crease: 20 }), turnedOn([[w / 2 + 0.07, h - 0.8], [w / 2 + 0.06, h - 0.62]], '#b5532f', [0, 0], 8, 1, { crease: 20 })] : [turnedOn([[w / 2, h - 0.85], [w * 0.36, h]], s.shade, [0, 0], 18), turnedOn([[w * 0.36 - 0.01, h], [w / 2 - 0.02, h - 0.84]], '#fff6da', [0, 0], 18), turnedOn([[w / 2 + 0.015, h - 0.87], [w / 2 + 0.005, h - 0.8]], s.accent, [0, 0], 18), box(around(0, w * 0.7), around(h - 0.03, 0.02), around(0, 0.03), s.metal)]),
  ],
  tablelamp: (s, w, h) => [
    round(around(0, w * 0.46), [0, 0.05], around(0, w * 0.46), s.metal), turnedOn([[0, 0.05], [w * 0.16, 0.06], [w * 0.29, h * 0.2], [w * 0.2, h * 0.4], [w * 0.06, h * 0.5], [w * 0.05, h * 0.62]], s === STYLES[0] ? '#3f8f8c' : s.pot), turnedOn([[w / 2, h * 0.52], [w * 0.34, h]], s.shade, [0, 0], 16), turnedOn([[w * 0.33, h], [w / 2 - 0.015, h * 0.53]], '#fff6da', [0, 0], 16),
  ],
  // ---------- plants and cloth ----------
  plant(s, w, h, d) {
    const base = pot(0, 0, 0, w * 0.6, Math.min(1.1, h * 0.27), s.pot)
    const foot = Math.min(1.1, h * 0.27) * 0.85
    const solid = round(around(0, w * 0.55), [0, h * 0.5], around(0, d * 0.55), 'none', stop)
    if (h < 3) return [solid, ...base, ...crownOf([0, foot, 0], 11, w * 0.62, w * 0.24, h * 0.55, 1)]
    // a fig: a stem that has lost its lower leaves
    return [solid, ...base, ...[[0, 0, h * 0.66], [0.12, 0.05, h * 0.5]].map(([x, z, y]) => mesh(range(5).map((i): Three[] => { const [a, b] = [(i / 5) * Math.PI * 2, ((i + 1) / 5) * Math.PI * 2]; const r = 0.05; return [[Math.cos(a) * r, foot, Math.sin(a) * r], [x * 2 + Math.cos(a) * r, y, z * 2 + Math.sin(a) * r], [x * 2 + Math.cos(b) * r, y, z * 2 + Math.sin(b) * r], [Math.cos(b) * r, foot, Math.sin(b) * r]] }), s.dark)),
      ...range(4).flatMap((r) => crownOf([r % 2 ? 0.14 : 0, h * (0.46 + r * 0.13), r % 2 ? 0.05 : 0], 5, w * (0.56 - r * 0.06), w * 0.3, h * 0.13, r * 1.3 + 0.4))]
  },
  rug(s, w, h, d) {
    const [ground, border, motif] = s.rug
    const [u, v] = [w / 2, d / 2]
    const flat = (x: Span, z: Span, k: number, tone: Tone) => box(x, [0, h + k * 0.004], z, tone, { bare: true })
    const long = w >= d
    const [L, W] = long ? [u, v] : [v, u]
    const n = Math.max(1, Math.round((L * 2 - 1.8) / 1.5))
    const on = (a: number, b: number): Point => (long ? [a, b] : [b, a])
    // no two in a house are quite the same: gems, stripes across, or a plain field with a double border
    const print = (Math.round(w * 5) + Math.round(d * 5)) % 3
    const gem = (at: number, r: number, k: number, tone: Tone) => plate([on(at - r, 0), on(at, -r * 1.15), on(at + r, 0), on(at, r * 1.15)], [0, h + k * 0.004], tone, { bare: true })
    return [
      box([-u, u], [0, h], [-v, v], border), flat([-u + 0.28, u - 0.28], [-v + 0.28, v - 0.28], 1, ground), flat([-u + 0.42, u - 0.42], [-v + 0.42, v - 0.42], 2, motif), flat([-u + 0.5, u - 0.5], [-v + 0.5, v - 0.5], 3, ground),
      ...(print === 1 ? split([-L + 0.7, L - 0.7], Math.max(3, Math.round(L * 1.7)), 0.16).flatMap((a, i) => { const [p, q] = [on(a[0], -W + 0.6), on(a[1], W - 0.6)]; return i % 2 ? [] : [flat(spanOf([p[0], q[0]]), spanOf([p[1], q[1]]), 4, i % 4 ? motif : border)] }) : []),
      ...(print === 2 && Math.min(w, d) > 3.5 ? [flat([-u + 0.8, u - 0.8], [-v + 0.8, v - 0.8], 4, border), flat([-u + 0.95, u - 0.95], [-v + 0.95, v - 0.95], 5, ground), ...[-1, 1].flatMap((i) => [-1, 1].map((k) => plate(oval(i * (u - 1.5), k * (v - 1.5), 0.3, 0.3, 4), [0, h + 0.024], motif, { bare: true })))] : []),
      ...(Math.min(w, d) > 2 && print === 0 ? range(n).flatMap((i) => { const at = (i - (n - 1) / 2) * 1.5; const r = Math.min(0.74, (W - 0.55) * 0.85); return [gem(at, r, 4, border), gem(at, r * 0.72, 5, motif), gem(at, r * 0.36, 6, ground)] }) : []),
      ...range(Math.round(W * 2 / 0.16)).flatMap((i) => [-1, 1].map((k) => { const b = -W + 0.08 + i * 0.16; const [p, q] = [on(k * L, b - 0.03), on(k * (L + 0.18), b + 0.03)]; return box(spanOf([p[0], q[0]]), [0, h * 0.5], spanOf([p[1], q[1]]), ground === 0.1 ? '#e9e2d0' : ground, { bare: true }) })),
    ]
  },
  tub(s, w, h, d) {
    const long = d > w
    const [a, b] = long ? [d / 2, w / 2] : [w / 2, d / 2]
    const n = 28
    const loop = (p: number, q: number, y: number, pow = 5): Three[] => range(n).map((i) => { const t = (i / n) * 2 * Math.PI; const [c, e] = [Math.cos(t), Math.sin(t)]; const [u, v] = [Math.sign(c) * Math.abs(c) ** (2 / pow) * p, Math.sign(e) * Math.abs(e) ** (2 / pow) * q]; return long ? [v, y, u] : [u, y, v] })
    const loft = (all: Three[][], tone: Tone, crease = 40) => mesh(all.slice(1).flatMap((q, k) => range(n).map((i) => [all[k][i], q[i], q[(i + 1) % n], all[k][(i + 1) % n]])).map((f) => (long ? f : [...f].reverse())), tone, { crease })
    const claw = s.seat === 'mission' || s.seat === 'camel'
    const foot = claw ? 0.32 : 0
    const [x, z]: [Span, Span] = long ? [[-w / 2 + 0.28, w / 2 - 0.28], [-d / 2 + 0.4, d / 2 - 0.4]] : [[-w / 2 + 0.4, w / 2 - 0.4], [-d / 2 + 0.28, d / 2 - 0.28]]
    const at = (u: number, v: number): Point => (long ? [v, u] : [u, v])
    const [tx, tz] = at(-a + 0.2, 0)
    const spout: [Span, Span] = long ? [around(0, 0.13), [-a + 0.12, -a + 0.68]] : [[-a + 0.12, -a + 0.68], around(0, 0.13)]
    return [
      // to bump into: four sides and a floor
      box([-w / 2, x[0]], [0, h], [-d / 2, d / 2], 'none', stop), box([x[1], w / 2], [0, h], [-d / 2, d / 2], 'none', stop), box(x, [0, h], [-d / 2, z[0]], 'none', stop), box(x, [0, h], [z[1], d / 2], 'none', stop), box(x, [0, 0.3], z, 'none', stop),
      claw ? loft([loop(a - 0.75, b - 0.5, foot), loop(a - 0.3, b - 0.22, foot + 0.25), loop(a - 0.12, b - 0.1, h - 0.1)], s === STYLES[0] ? 'white' : s.seat === 'mission' ? '#4f7f5f' : '#d9563f') : loft([loop(a - 0.06, b - 0.06, 0, 14), loop(a - 0.06, b - 0.06, h - 0.1, 14)], s === STYLES[0] ? 'white' : 'planks*0.5:#fbf6e8'),
      loft([loop(a - 0.12, b - 0.1, h - 0.12, claw ? 5 : 14), loop(a, b, h - 0.08, claw ? 5 : 14), loop(a, b, h - 0.02, claw ? 5 : 14), loop(a - 0.08, b - 0.06, h, claw ? 5 : 14), loop(a - 0.34, b - 0.24, h - 0.02, 7), loop(a - 0.4, b - 0.28, h - 0.12, 7), loop(a - 0.5, b - 0.34, 0.36, 7)], 'white'), box(x, [0.28, 0.35], z, 'white'),
      ...(claw ? four(w, d, 0.42, (u, v) => ball(around(u, 0.28), [0, 0.42], around(v, 0.28), s.metal)) : []),
      round(around(tx, 0.12), [h - 0.05, h + 0.38], around(tz, 0.12), s.metal), box(spout[0], [h + 0.26, h + 0.38], spout[1], s.metal), ...[-0.26, 0.26].flatMap((k) => { const [p, q] = at(-a + 0.2, k); return [round(around(p, 0.09), [h - 0.05, h + 0.12], around(q, 0.09), s.metal), ball(around(p, 0.17), [h + 0.1, h + 0.22], around(q, 0.17), s.metal)] }),
    ]
  },
} satisfies Record<string, Fitting>

/** What a home that says nothing has in maple and black, as in furniture.ts, and any other in its own colors. */
const OWN = {
  cabinet: (s, w, h, d) => [
    box([-w / 2 + 0.03, w / 2 - 0.03], [0, 0.3], [-d / 2, d / 2 - 0.3], '#3a3430'), box([-w / 2, w / 2], [0.3, h - 0.13], [-d / 2, d / 2 - 0.12], s.joinery, stop), box([-w / 2, w / 2], [h - 0.13, h], [-d / 2, d / 2 + 0.04], s.counter, stop),
    ...split([-w / 2 + 0.03, w / 2 - 0.03], Math.max(1, Math.round(w / 1.5)), 0.05).flatMap((x, i, all) => (all.length > 2 && i === Math.floor(all.length / 2) ? split([0.36, h - 0.18], 3, 0.05).flatMap((y) => drawer(s, x, y, d / 2 - 0.12)) : [...drawer(s, x, [h - 0.72, h - 0.18], d / 2 - 0.12), ...doorsAcross(s, x, [0.36, h - 0.77], d / 2 - 0.12, false, 2)])),
  ],
  uppers: (s, w, h, d) => [
    box([-w / 2, w / 2], [0, h - 0.1], [-d / 2, d / 2 - 0.1], s === STYLES[1] ? '#fbf6e8' : s.joinery, stop), box([-w / 2, w / 2], [-0.08, 0.02], [d / 2 - 0.2, d / 2 - 0.06], s.wood), across([[-d / 2, h - 0.3], [d / 2 - 0.06, h - 0.3], [d / 2 - 0.02, h - 0.18], [d / 2 + 0.12, h - 0.06], [d / 2 + 0.12, h], [-d / 2, h]], [-w / 2 - 0.04, w / 2 + 0.04], s === STYLES[1] ? '#fbf6e8' : s.joinery),
    ...doorsAcross(s === STYLES[1] ? { ...s, joinery: '#fbf6e8' } : s, [-w / 2 + 0.03, w / 2 - 0.03], [0.05, h - 0.36], d / 2 - 0.1, true),
  ],
  /** Under the window, with a basin that hangs in it and a tap that one can see. */
  sink(s, w, h, d, _, as) {
    const z = d / 2
    if (h < 1.5) return dropped(s, w, h, d, as)
    const { x: bx, z: bz, floor: deep } = basinOf({ kind: 'sink', w, h, d, look: 1, as })
    return [
      box([-w / 2 + 0.03, w / 2 - 0.03], [0, 0.3], [-d / 2, z - 0.3], '#3a3430'), box([-w / 2, w / 2], [0.3, deep - 0.06], [-d / 2, z - 0.12], s.joinery, stop), ...doorsAcross(s, [-w / 2 + 0.05, w / 2 - 0.05], [0.36, h - 1.12], z - 0.12, false),
      // the sides go up to the stone, around the basin
      pierced([-w / 2, w / 2], [deep - 0.06, h - 0.13], [-d / 2, z - 0.12], [[bx[0] - 0.12, bz[0] - 0.12, bx[1] + 0.12, z]], s.joinery),
      pierced([-w / 2, w / 2], [h - 0.13, h], [-d / 2, z - 0.1], [[bx[0] - 0.12, bz[0] - 0.12, bx[1] + 0.12, z]], s.counter), box([-w / 2, w / 2], [h - 0.13, h], [-d / 2, z - 0.1], 'none', stop),
      box([bx[0] - 0.12, bx[1] + 0.12], [h - 1.05, h + 0.02], [bz[1], z + 0.1], 'white', stop), pierced([bx[0] - 0.12, bx[1] + 0.12], [deep, h + 0.02], [bz[0] - 0.12, bz[1]], [[bx[0], bz[0], bx[1], z]], 'white'), ...bottom(s, bx, bz, deep),
      // the tap: up, and over in a bow
      ...(as?.tap === false ? [] : spout(s, w, h, -d / 2 + 0.24)),
      vase(w / 2 - 0.22, h, -d / 2 + 0.24, 0.34, s.accent),
    ]
  },
  range(s, w, h, d) {
    const z = d / 2
    return [
      box([-w / 2 + 0.04, w / 2 - 0.04], [0, 0.22], [-d / 2 + 0.1, z - 0.25], '#3a3430'), box([-w / 2, w / 2], [0.2, h - 0.03], [-d / 2, z - 0.05], s.enamel, stop), box([-w / 2, w / 2], [h - 0.03, h + 0.03], [-d / 2, z], '#3b3a40'), box([-w / 2, w / 2], [h, h + 0.4], [-d / 2, -d / 2 + 0.16], s.enamel),
      ...[-1, 1].flatMap((i) => [-1, 1].flatMap((k) => { const [x, v] = [i * w * 0.24, k * d * 0.21 + 0.08]; return [round(around(x, 0.38), [h + 0.03, h + 0.06], around(v, 0.38), '#8b9099'), box(around(x, 0.78), [h + 0.06, h + 0.1], around(v, 0.06), '#26262b'), box(around(x, 0.06), [h + 0.06, h + 0.1], around(v, 0.72), '#26262b')] })),
      box([-w / 2 + 0.05, w / 2 - 0.05], [h - 0.5, h - 0.08], [z - 0.05, z + 0.02], s.enamel), ...range(5).map((i) => { const x = (i - 2) * w * 0.17; return [disc(x, h - 0.29, 0.1, [z + 0.02, z + 0.12], '#3b3a40'), box(around(x, 0.025), [h - 0.27, h - 0.2], [z + 0.12, z + 0.13], '#fbf6e8')] }).flat(),
      box([-w / 2 + 0.06, w / 2 - 0.06], [0.75, h - 0.56], [z - 0.05, z + 0.02], s.enamel), sheet(bent([-w / 2 + 0.38, w / 2 - 0.38], [1.05, h - 0.95], 0.14), [z + 0.02, z + 0.035], '#39404c'), roll([-w / 2 + 0.2, w / 2 - 0.2], around(h - 0.7, 0.07), around(z + 0.16, 0.07), s.metal), ...[-1, 1].map((k) => box(around(k * (w / 2 - 0.3), 0.06), around(h - 0.7, 0.06), [z + 0.02, z + 0.16], s.metal)),
      box([-w / 2 + 0.06, w / 2 - 0.06], [0.26, 0.69], [z - 0.05, z + 0.02], s.enamel), roll(around(0, w * 0.4), around(0.48, 0.06), around(z + 0.08, 0.06), s.metal),
      // a towel over the rail
      box([0.1, 0.72], [h - 1.55, h - 0.66], [z + 0.2, z + 0.25], s.accent), box([0.1, 0.72], [h - 1.4, h - 1.32], [z + 0.25, z + 0.256], '#fdf6e4', { bare: true }), box([0.1, 0.72], [h - 1.24, h - 1.2], [z + 0.25, z + 0.256], '#fdf6e4', { bare: true }),
    ]
  },
  /** A hood that goes up into a chimney, all the way to the ceiling. */
  hood(s, w, h, d) {
    const [y, u, v] = [0.35, w * 0.2, 0.42]
    const at = (k: number, m: number, up: number): Three => [k * (up ? u : w / 2), up ? Math.min(h - 0.4, 1.5) : y, m ? (up ? -d / 2 + v * 2 : d / 2) : -d / 2]
    const high = Math.min(h - 0.4, 1.5)
    const tone = s.doors === 'plank' ? '#a8713f' : s.joinery
    return [
      box([-w / 2, w / 2], [0.12, y], [-d / 2, d / 2], s.metal, stop), box([-w / 2 + 0.12, w / 2 - 0.12], [0.08, 0.12], [-d / 2 + 0.1, d / 2 - 0.12], '#3b3a40'),
      mesh([[at(-1, 1, 0), at(1, 1, 0), at(1, 1, 1), at(-1, 1, 1)], [at(1, 1, 0), at(1, 0, 0), at(1, 0, 1), at(1, 1, 1)], [at(-1, 0, 0), at(-1, 1, 0), at(-1, 1, 1), at(-1, 0, 1)]], tone, { crease: 20 }), box([-u, u], [high, h], [-d / 2, -d / 2 + v * 2], tone, stop), box([-u - 0.06, u + 0.06], [high, high + 0.14], [-d / 2, -d / 2 + v * 2 + 0.06], s.metal),
    ]
  },
  /** With round shoulders, a freezer on top, and on its door what a family puts on a door. */
  fridge(s, w, h, d) {
    const [z, cut] = [d / 2, h * 0.68]
    const kids = s === STYLES[1]
    return [
      ...four(w, d, 0.3, (x, v) => round(around(x, 0.2), [0, 0.14], around(v, 0.2), '#3a3430')), sheet(bent([-w / 2, w / 2], [0.12, h], 0.32, 'cd', 4), [-d / 2, z - 0.26], s.appliance, stop),
      sheet(bent([-w / 2 + 0.02, w / 2 - 0.02], [0.32, cut - 0.03], 0.12), [z - 0.24, z], s.appliance, stop), sheet(bent([-w / 2 + 0.02, w / 2 - 0.02], [cut + 0.03, h - 0.02], 0.3, 'cd', 4), [z - 0.24, z], s.appliance, stop), box([-w / 2 + 0.1, w / 2 - 0.1], [0.14, 0.28], [z - 0.26, z - 0.14], '#8b9099'),
      ...([[cut - 1.35, cut - 0.25], [cut + 0.22, cut + 1]] as Span[]).flatMap(([a, b]) => [round(around(-w / 2 + 0.28, 0.1), [a, b], [z + 0.12, z + 0.22], s.metal), ...[a + 0.08, b - 0.08].map((y) => box(around(-w / 2 + 0.28, 0.07), around(y, 0.07), [z, z + 0.16], s.metal))]), box(around(0.2, 0.7), around(h - 0.42, 0.1), [z, z + 0.03], s.metal),
      // a drawing, a list, a snapshot, and magnets
      box([-0.35, 0.45], [cut - 1.25, cut - 0.2], [z, z + 0.012], '#fdfaf0'), sheet([[-0.1, cut - 1.05], [0.2, cut - 1.05], [0.2, cut - 0.65], [0.05, cut - 0.38], [-0.1, cut - 0.65]], [z + 0.012, z + 0.018], kids ? '#ef7f5b' : '#5fa7b8', { bare: true }), disc(0.3, cut - 0.42, 0.09, [z + 0.012, z + 0.018], '#f4c54f', 10), box([-0.27, 0.37], [cut - 1.14, cut - 1.08], [z + 0.012, z + 0.018], '#6bb04e', { bare: true }), ball(around(0.05, 0.12), around(cut - 0.24, 0.12), [z, z + 0.07], '#c9543c'),
      box([0.62, 1.1], [cut - 1, cut - 0.35], [z, z + 0.012], '#f6e59a'), ...range(4).map((i) => box([0.68, 1.02 - (i % 2) * 0.1], around(cut - 0.5 - i * 0.12, 0.02), [z + 0.012, z + 0.016], '#6b5a4a', { bare: true })), ball(around(0.86, 0.12), around(cut - 0.38, 0.12), [z, z + 0.07], '#3f8f5a'),
      ...range(kids ? 7 : 4).map((i) => soft(around(-0.3 + i * 0.22 + (i % 2) * 0.05, 0.13), around(cut + 0.42 + some(i) * 0.3, 0.15), [z, z + 0.05], (['#c9543c', '#3f69a8', '#f4c54f', '#3f8f5a', '#d9478a'] as const)[i % 5])),
      ...(kids ? [box([0.4, 1], [cut + 0.75, cut + 1.25], [z, z + 0.012], '#fdfaf0'), disc(0.7, cut + 1, 0.16, [z + 0.012, z + 0.02], '#8cc4d2', 12), box([0.42, 0.98], [cut + 0.97, cut + 1.02], [z + 0.02, z + 0.026], '#ef7f5b', { bare: true })] : []),
    ]
  },
  bookcase: (s, w, h, d) => shelfOf(s, w, h, d, s.wood, Math.max(1, Math.round(w / 2.6)), Math.max(2, Math.round((h - 0.5) / 1.18)), Math.round(w * 7)),
  shelves: (s, w, h, d) => shelfOf(s, w, h, d, s.wood, Math.max(1, Math.round(w / 2.6)), Math.max(2, Math.round((h - 0.5) / 1.18)), Math.round(w * 5 + 3)),
  /** A stool with a low back at a counter, or a round one that turns, at a piano. */
  stool(s, w, h, d) {
    const top = h > 2.6 ? h * 0.77 : h
    const [frame, r] = [s.seat === 'slim' || s.seat === 'camel' ? s.metal : s.wood, w * 0.4]
    if (h < 2.6) return [round(around(0, w), [h - 0.14, h], around(0, d), s.pillows[0], stop), round(around(0, w * 0.9), [h - 0.24, h - 0.14], around(0, d * 0.9), frame), round(around(0, 0.22), [0.5, h - 0.24], around(0, 0.22), s.dark), ...range(4).map((i) => { const a = (i + 0.5) * (Math.PI / 2); return across([[0, 0.7], [0.1, 0.5], [r, 0.14], [r, 0], [r - 0.12, 0], [0, 0.4]], [-0.05, 0.05], frame, { turn: (a * 180) / Math.PI }) })]
    return [
      ...[-1, 1].flatMap((i) => [-1, 1].map((k) => across([[k * r * 0.72 - 0.06, top - 0.24], [k * r * 0.72 + 0.06, top - 0.24], [k * r + 0.06, 0], [k * r - 0.06, 0]], around(i * r * 0.82, 0.13), frame, stop))),
      ...[-1, 1].flatMap((k) => [box([-r * 0.8, r * 0.8], [0.8, 0.88], around(k * r * 0.88, 0.09), frame), box(around(k * r * 0.82, 0.08), [1.05, 1.13], [-r * 0.85, r * 0.85], frame)]),
      plate(bent([-w / 2, w / 2], [-d / 2, d / 2], 0.3), [top - 0.26, top - 0.14], frame, stop), plate(bent([-w / 2 + 0.05, w / 2 - 0.05], [-d / 2 + 0.05, d / 2 - 0.05], 0.3), [top - 0.14, top], s.pillows[0]),
      ...[-1, 1].map((k) => box(around(k * (w / 2 - 0.2), 0.1), [top - 0.2, h - 0.1], around(-d / 2 + 0.08, 0.1), frame)), sheet(bent([-w / 2 + 0.05, w / 2 - 0.05], [h - 0.42, h], 0.14, 'cd'), around(-d / 2 + 0.08, 0.12), frame),
    ]
  },
  /** A bench to work at: a thick top on drawers, with room under it. */
  garagedesk(s, w, h, d) {
    const wide = Math.min(1.6, w * 0.3)
    const f = d / 2 - 0.14
    const unit = (x: Span) => [box(x, [0.2, h - 0.2], [-d / 2 + 0.05, f], s.joinery, stop), box([x[0] + 0.05, x[1] - 0.05], [0, 0.2], [-d / 2 + 0.1, f - 0.15], s.dark), ...([[0.28, 1.15], [1.19, 1.95], [1.99, h - 0.26]] as Span[]).flatMap((y) => drawer(s, [x[0] + 0.05, x[1] - 0.05], y, f))]
    const [a, b]: Span = [-w / 2 + 0.1 + wide, w / 2 - 0.1 - wide]
    return [
      box([-w / 2, w / 2], [h - 0.2, h], [-d / 2, d / 2], s.wood, stop), ...unit([-w / 2 + 0.1, a]), ...unit([b, w / 2 - 0.1]), box([a, b], [0.75, 0.85], [-d / 2 + 0.05, f - 0.2], s.wood), box([a, b], [0.2, h - 0.2], [-d / 2 + 0.05, -d / 2 + 0.12], s.joinery),
      soft([a + 0.12, (a + b) / 2 - 0.06], [0.85, 1.7], [-d / 2 + 0.2, f - 0.3], 'planks*0.5@90:#c9a060'), soft([(a + b) / 2 + 0.06, b - 0.12], [0.85, 1.55], [-d / 2 + 0.2, f - 0.3], s.accent),
    ]
  },
  bathmat: (s, w, h, d) => [plate(bent([-w / 2, w / 2], [-d / 2, d / 2], 0.3), [0, h * 0.8], s.pillows[0]), plate(bent([-w / 2 + 0.2, w / 2 - 0.2], [-d / 2 + 0.2, d / 2 - 0.2], 0.2), [0, h], s.linen)],
} satisfies Record<string, Fitting>
/** A gooseneck of round pipe. */
/** A box with openings from its top to its foot, in one piece, so that no line runs across it. holes: what is open, seen from above. */
export function pierced(x: Span, y: Span, z: Span, holes: [x0: number, z0: number, x1: number, z1: number][], tone: Tone): Part {
  const cuts = ([a, b]: Span, all: number[]) => [...new Set([a, b, ...all.filter((v) => v > a + 0.001 && v < b - 0.001)])].sort((p, q) => p - q)
  const [xs, zs] = [cuts(x, holes.flatMap((o) => [o[0], o[2]])), cuts(z, holes.flatMap((o) => [o[1], o[3]]))]
  const solid = (i: number, k: number) => {
    if (i < 0 || k < 0 || i > xs.length - 2 || k > zs.length - 2) return false
    const [u, v] = [(xs[i] + xs[i + 1]) / 2, (zs[k] + zs[k + 1]) / 2]
    return !holes.some((o) => u > o[0] && u < o[2] && v > o[1] && v < o[3])
  }
  const faces: Three[][] = []
  for (let i = 0; i < xs.length - 1; i++) for (let k = 0; k < zs.length - 1; k++) {
    if (!solid(i, k)) continue
    const [a, b, c, d, [low, high]] = [xs[i], xs[i + 1], zs[k], zs[k + 1], y]
    faces.push([[a, high, c], [a, high, d], [b, high, d], [b, high, c]], [[a, low, c], [b, low, c], [b, low, d], [a, low, d]])
    if (!solid(i - 1, k)) faces.push([[a, low, c], [a, low, d], [a, high, d], [a, high, c]])
    if (!solid(i + 1, k)) faces.push([[b, low, d], [b, low, c], [b, high, c], [b, high, d]])
    if (!solid(i, k - 1)) faces.push([[b, low, c], [a, low, c], [a, high, c], [b, high, c]])
    if (!solid(i, k + 1)) faces.push([[a, low, d], [b, low, d], [b, high, d], [a, high, d]])
  }
  return mesh(faces, tone, { crease: 28 })
}
/** What is cut out of something for the basins that hang in it. */
export const opened = (all: Part[], holes: NonNullable<Around['holes']>, h: number): Part[] => all.flatMap((p) => {
  const hit = holes.filter((o) => p.x[0] < o[2] && p.x[1] > o[0] && p.z[0] < o[3] && p.z[1] > o[1])
  if (!hit.length || p.y[1] < h - 0.7 || p.y[0] > h || !['box', 'flat'].includes(p.form) || p.turn || p.z[1] - p.z[0] < 0.5) return [p]
  return [pierced(p.x, p.y, p.z, hit, p.tone), ...(p.stop ? [{ form: 'box' as const, x: p.x, y: p.y, z: p.z, tone: 'none' as const, stop: true }] : [])]
})
const bottom = (s: Style, x: Span, z: Span, floor: number): Part[] => [box([x[0] - 0.05, x[1] + 0.05], [floor - 0.06, floor], [z[0] - 0.05, z[1] + 0.05], '#d8d6cf'), round(around((x[0] + x[1]) / 2, 0.3), [floor, floor + 0.014], around((z[0] + z[1]) / 2, 0.3), s.metal), round(around((x[0] + x[1]) / 2, 0.15), [floor + 0.014, floor + 0.02], around((z[0] + z[1]) / 2, 0.15), 'black')]
const spout = (s: Style, w: number, h: number, z: number): Part[] => { const k = Math.min(0.42, w / 2 - 0.2); return [...tap(s, 0, h, z), ...[-k, k].flatMap((x) => [round(around(x, 0.09), [h, h + 0.16], around(z, 0.09), s.metal), box(around(x, 0.26), [h + 0.16, h + 0.21], around(z, 0.07), s.metal)])] }
/** A basin that hangs in the worktop of something else: a rim that lies on the stone, walls, and a drain. */
export function dropped(s: Style, w: number, h: number, d: number, as?: Around): Part[] {
  const { x, z, floor } = basinOf({ kind: 'sink', w, h, d, as })
  return [
    pierced([-w / 2, w / 2], [0, h], [-d / 2, d / 2], [[x[0], z[0], x[1], z[1]]], 'white'), pierced([x[0] - 0.05, x[1] + 0.05], [floor, 0], [z[0] - 0.05, z[1] + 0.05], [[x[0], z[0], x[1], z[1]]], 'white'), ...bottom(s, x, z, floor),
    ...(as?.tap === false ? [] : spout(s, w, h, -d / 2 + 0.24)),
  ]
}
/** A basin in a cupboard that is there already, with a rim. */
export function sunk(s: Style, w: number, h: number, d: number, cupboard: Part[], as?: Around): Part[] {
  const { x, z, floor } = basinOf({ kind: 'sink', w, h, d, as })
  return [
    ...opened(cupboard, [[x[0] - 0.05, z[0] - 0.05, x[1] + 0.05, z[1] + 0.05]], h), pierced([x[0] - 0.12, x[1] + 0.12], [h, h + 0.05], [z[0] - 0.12, z[1] + 0.12], [[x[0], z[0], x[1], z[1]]], 'white'), pierced([x[0] - 0.05, x[1] + 0.05], [floor, h], [z[0] - 0.05, z[1] + 0.05], [[x[0], z[0], x[1], z[1]]], 'white'), ...bottom(s, x, z, floor),
    ...(as?.tap === false ? [] : spout(s, w, h, -d / 2 + 0.24)),
  ]
}
function tap(s: Style, x: number, y: number, z: number, high = 0.75): Part[] {
  const bow = range(7).map((i): Point => { const a = Math.PI - (i * Math.PI) / 6; return [z + 0.24 + Math.cos(a) * 0.24, y + high + Math.sin(a) * 0.24] })
  return [round(around(x, 0.2), [y, y + 0.08], around(z, 0.2), s.metal), round(around(x, 0.09), [y, y + high], around(z, 0.09), s.metal), across([...bow.map(([u, v]): Point => [z + 0.24 + (u - z - 0.24) * 1.19, y + high + (v - y - high) * 1.19]), ...[...bow].reverse().map(([u, v]): Point => [z + 0.24 + (u - z - 0.24) * 0.81, y + high + (v - y - high) * 0.81])], around(x, 0.09), s.metal), round(around(x, 0.1), [y + high - 0.12, y + high], around(z + 0.48, 0.1), s.metal)]
}

const NEW = {
  ...ART,
  /** A sofa for one. */
  armchair: PLAIN.sofa,
  /** Deep enough for a pair of boots, on four legs, with a board under it for the bucket. */
  laundrysink(s, w, h, d) {
    const { x, z, floor } = basinOf({ kind: 'laundrysink', w, h, d })
    const hole: [number, number, number, number] = [x[0], z[0], x[1], z[1]]
    return [
      ...legs(w, d, floor, 0.2, s.metal, 0.06), box([-w / 2 + 0.1, w / 2 - 0.1], [0.5, 0.58], [-d / 2 + 0.1, d / 2 - 0.1], s.wood), round(around(-w * 0.18, 0.85), [0.58, 1.35], around(0, 0.85), s.accent, { foot: 0.8 }), box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], 'none', stop),
      pierced([-w / 2 + 0.05, w / 2 - 0.05], [floor - 0.06, h - 0.1], [-d / 2 + 0.05, d / 2 - 0.05], [hole], 'white'), pierced([-w / 2, w / 2], [h - 0.1, h], [-d / 2, d / 2], [hole], 'white'), ...bottom(s, x, z, floor), ...spout(s, w, h, -d / 2 + 0.24),
    ]
  },
  /** Boards on trestles, for outside. */
  patiotable: (s, w, h, d) => [...split([-d / 2, d / 2], Math.max(3, Math.round(d / 0.55)), 0.05).map((z) => box([-w / 2, w / 2], [h - 0.12, h], z, s.step)), box([-w / 2, w / 2], [h - 0.12, h - 0.02], [-d / 2, d / 2], 'none', stop), ...[-1, 1].flatMap((k) => [box(around(k * (w / 2 - 0.6), 0.16), [h - 0.3, h - 0.12], [-d / 2 + 0.15, d / 2 - 0.15], s.shutter), ...[-1, 1].map((m) => across([[m * 0.1 - 0.09, h - 0.3], [m * 0.1 + 0.09, h - 0.3], [m * (d / 2 - 0.25) + 0.09, 0], [m * (d / 2 - 0.25) - 0.09, 0]], around(k * (w / 2 - 0.6), 0.14), s.shutter, stop))]), box([-w / 2 + 0.6, w / 2 - 0.6], around(h * 0.45, 0.12), around(0, 0.12), s.shutter)],
  /** Drawn by whoever is small enough, and put up with tape. */
  kidsart: (_, w, h, d) => split([-w / 2, w / 2], 3, 0.14).flatMap(([a, b], i) => {
    const [y0, y1, z] = [i % 2 ? 0.18 : 0, h - (i % 2 ? 0 : 0.16), d / 2 - 0.03]
    const [m, u] = [(a + b) / 2, b - a]
    const on = (p: Point[], tone: Tone, k = 1) => sheet(p.map(([x, y]): Point => [m + x * u, y0 + y * (y1 - y0)]), [z, z + k * 0.006], tone, { bare: true })
    const art = i === 0 ? [on([[-0.3, 0.12], [0.2, 0.12], [0.2, 0.5], [-0.3, 0.5]], '#ef7f5b'), on([[-0.38, 0.5], [0.28, 0.5], [-0.05, 0.75]], '#4a7fa8', 2), on(oval(0.32, 0.84, 0.1, 0.09, 9), '#f4c54f'), on([[-0.12, 0.12], [0.02, 0.12], [0.02, 0.32], [-0.12, 0.32]], '#7a4e34', 2), on([[-0.45, 0.07], [0.45, 0.09], [0.45, 0.13], [-0.45, 0.12]], '#6bb04e')]
      : i === 1 ? [on([[-0.12, 0.2], [0.12, 0.2], [0.14, 0.6], [0, 0.88], [-0.14, 0.6]], '#c9425a'), on([[-0.12, 0.2], [-0.3, 0.12], [-0.13, 0.42]], '#3f69a8'), on([[0.12, 0.2], [0.3, 0.12], [0.13, 0.42]], '#3f69a8'), on(oval(0, 0.58, 0.07, 0.06, 9), '#8fd0e0', 2), on([[-0.09, 0.18], [0.09, 0.18], [0.04, 0.05], [0, 0.11], [-0.05, 0.03]], '#f4a23c')]
      : [on(oval(0, 0.42, 0.24, 0.24, 12), '#7fc06a'), on(oval(-0.09, 0.5, 0.07, 0.07, 9), '#fdfaf0', 2), on(oval(0.1, 0.52, 0.09, 0.09, 9), '#fdfaf0', 2), ...[-0.09, 0.1].map((x) => on(oval(x, 0.5, 0.03, 0.03, 7), '#2b2430', 3)), on([[-0.12, 0.34], [0.13, 0.31], [0.12, 0.28], [-0.1, 0.3]], '#2b2430', 2), ...[-1, 1].map((k) => on([[k * 0.1, 0.62], [k * 0.2, 0.86], [k * 0.23, 0.85], [k * 0.14, 0.6]], '#7fc06a'))]
    return [box([a, b], [y0, y1], [z - 0.02, z], i === 1 ? '#fbf3d8' : '#fdfaf2'), ...art, box(around(m, 0.26), [y1 - 0.07, y1 + 0.06], [z, z + 0.012], '#f4c54f', { bare: true })]
  }),
  /** Everybody who belongs to it, in frames that were never bought together. */
  gallery(s, w, h, d) {
    const z: Span = [-d / 2, d / 2 - 0.03]
    const all: [x: number, y: number, w: number, h: number, frame: Tone, who: number][] = [[-0.34, 0.5, 0.27, 0.5, s.wood, 1], [-0.03, 0.44, 0.24, 0.38, '#f8f2e2', 0], [0.26, 0.52, 0.22, 0.46, s.metal, 2], [-0.37, 0, 0.2, 0.42, s.metal, 3], [-0.1, 0, 0.28, 0.36, s.dark, 4], [0.24, 0.04, 0.3, 0.4, s.wood, 5]]
    return all.flatMap(([x, y, a, b, frame, who]) => { const [u, v, m, n] = [x * w + (a * w) / 2 - a * w / 2, y * h, a * w, b * h]; return [...framed(u, v, m, n, z, frame, (['#cfe3e0', '#f6dfb0', '#e3cfd8', '#cfe0b8', '#f3e2c4', '#c8d6ea'] as const)[who]), ...faces(u, v + 0.06, m - 0.12, n - 0.12, z[1] + 0.01, who)] })
  },
  // ---------- walls ----------
  /** The lower part of a wall, boarded, with a rail to keep the chairs off. */
  wainscot(s, w, h, d) {
    const z = d / 2
    const rail = across([[-z, h - 0.12], [z - 0.02, h - 0.12], [z + 0.03, h - 0.07], [z + 0.09, h - 0.05], [z + 0.09, h], [-z, h]], [-w / 2, w / 2], s.trim)
    const foot = box([-w / 2, w / 2], [0, 0.42], [-z, z + 0.03], s.trim)
    if (s.seat === 'rolled') return [box([-w / 2, w / 2], [0, h - 0.1], [-z, z - 0.03], s.panel), rail, foot]
    const n = Math.max(1, Math.round(w / (s.seat === 'mission' ? 1.5 : 2.2)))
    if (s.seat === 'mission') return [box([-w / 2, w / 2], [0, h - 0.1], [-z, z - 0.04], s.panel), ...range(n + 1).map((i) => box(around(-w / 2 + 0.12 + ((w - 0.24) * i) / n, 0.24), [0.4, h - 0.1], [z - 0.04, z], s.trim)), box([-w / 2, w / 2], [h - 0.4, h - 0.1], [z - 0.04, z], s.trim), rail, foot, box([-w / 2, w / 2], [h, h + 0.06], [-z, z + 0.2], s.trim)]
    return [box([-w / 2, w / 2], [0, h - 0.1], [-z, z - 0.04], s.panel), ...split([-w / 2 + 0.1, w / 2 - 0.1], n, 0.36).flatMap((x) => [box(x, [0.68, h - 0.38], [z - 0.04, z], s.panel), box([x[0] + 0.1, x[1] - 0.1], [0.78, h - 0.48], [z, z + 0.012], s.panel)]), rail, foot]
  },
  papered: (s, w, h, d) => [box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], s.paper, { bare: true })],
  /** Tiles up a wall, with a row of another color on top. */
  tiled: (s, w, h, d) => [box([-w / 2, w / 2], [0, h - 0.12], [-d / 2, d / 2], s.splash, { bare: true }), across([[-d / 2, h - 0.12], [d / 2 + 0.03, h - 0.12], [d / 2 + 0.03, h - 0.03], [d / 2, h], [-d / 2, h]], [-w / 2, w / 2], h > 2.4 ? s.accent : s.trim)],
  /** Where a wall meets the ceiling. */
  crown: (s, w, h, d) => [across([[-d / 2, 0], [-d / 2 + 0.08, 0], [-d / 2 + 0.1, h * 0.3], [d / 2 - 0.08, h * 0.72], [d / 2, h * 0.78], [d / 2, h], [-d / 2, h]], [-w / 2, w / 2], s.trim)],
  beam: (s, w, h, d) => [box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], s.dark)],
  /** A low bookcase with a post on it, to one side of the opening between two rooms. */
  colonnade: (s, w, h, d) => [...shelfOf(s, w, 3.5, d, s.trim, Math.max(1, Math.round(w / 2)), 2, Math.round(w * 7)), box([-w / 2, w / 2], [0, 3.4], [-d / 2, d / 2], 'none', stop), box(around(0, 1), [3.5, 3.75], around(0, 1), s.trim), mesh(range(4).map((i): Three[] => { const at = (k: number, r: number, y: number): Three => [[-1, 1, 1, -1][k % 4] * r, y, [1, 1, -1, -1][k % 4] * r]; return [at(i, 0.4, 3.75), at(i + 1, 0.4, 3.75), at(i + 1, 0.27, h - 0.9), at(i, 0.27, h - 0.9)] }), s.trim, { crease: 30 }), box(around(0, 0.85), [h - 0.9, h - 0.7], around(0, 0.85), s.trim)],
  /** Linoleum, checkered, as large as a kitchen. */
  lino: (s, w, h, d) => [box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], s.floor, { bare: true })],
  drapes,
  /** A short curtain on a rod across half a window. */
  cafe: (s, w, h, d) => [{ ...folds(w - 0.1, [0, h - 0.08], d, s.curtain), bare: true }, roll([-w / 2, w / 2], around(h - 0.04, 0.06), around(0, 0.06), s.metal), ...[-1, 1].map((k) => ball(around(k * (w / 2), 0.13), around(h - 0.04, 0.13), around(0, 0.13), s.metal)), box([-w / 2 + 0.05, w / 2 - 0.05], [0, 0.12], [d * 0.28, d * 0.32], s.accent, { bare: true })],
  // ---------- coming in ----------
  /** A bench with boots under it, hooks over it and a shelf on top. */
  hallstand(s, w, h, d) {
    const seat = 1.5
    const n = Math.max(3, Math.round(w / 0.9))
    const hooks = range(n).map((i) => -w / 2 + ((i + 0.5) * w) / n)
    const b = -d / 2
    const wood = s === STYLES[1] ? s.trim : s.wood
    return [
      box([-w / 2, w / 2], [seat, h - 0.6], [b, b + 0.08], s.panel === s.trim ? wood : s.panel), ...[-1, 1].map((k) => box(around(k * (w / 2 - 0.06), 0.12), [0, h - 0.1], [b, b + 0.5], wood, stop)), ...[-1, 0, 1].map((k) => box(around(k * (w / 2 - 0.06), 0.12), [0, seat - 0.12], [b, d / 2 - 0.05], wood, stop)), box([-w / 2, w / 2], [seat - 0.12, seat], [b, d / 2], s.wood, stop), box([-w / 2, w / 2], [0.06, 0.14], [b, d / 2 - 0.08], wood),
      soft([-w / 2 + 0.1, w / 2 - 0.1], [seat, seat + 0.2], [b + 0.12, d / 2 - 0.03], s.sofa), puff([-w / 2 + 0.65, seat + 0.62, b + 0.42], 1, 0.9, 0.36, s.pillows[1], 16),
      box([-w / 2 - 0.05, w / 2 + 0.05], [h - 0.1, h], [b, b + 1], s.wood), box([-w / 2, w / 2], [h - 0.75, h - 0.5], [b + 0.08, b + 0.14], s.wood), ...hooks.map((x) => box(around(x, 0.07), [h - 0.72, h - 0.55], [b + 0.14, b + 0.32], s.metal)),
      ...hooks.slice(1).flatMap((x, i) => coat(x, h - 0.6, b + 0.16, [2.5, 2, 2.7, 1.6][i % 4], ([s.pillows[0], s.sofa, '#4a5a48', s.pillows[1]] as const)[i % 4], ([s.linen, s.accent, '#d9b27a', s.linen] as const)[i % 4])),
      ...boot(-w * 0.34, b + 0.55, 0.14, s.accent), ...shoe(-w * 0.13, b + 0.6, 0.14, '#4a4f5c'), ...shoe(w * 0.13, b + 0.62, 0.14, s.pillows[1]), ...boot(w * 0.33, b + 0.55, 0.14, '#5f7f54'),
      soft([-w / 2 + 0.2, -w / 2 + 1.25], [h, h + 0.55], [b + 0.12, b + 0.85], 'planks*0.5@90:#c9a060'), ...[0, 0.1].map((k, i) => round(around(w * 0.22, 0.95 - i * 0.42), [h + k, h + k + (i ? 0.28 : 0.06)], around(b + 0.5, 0.9 - i * 0.4), i ? '#d9b878' : '#e3c68c')), round(around(w * 0.22, 0.55), [h + 0.1, h + 0.17], around(b + 0.5, 0.52), s.accent),
    ]
  },
  /** A narrow table for keys and post. */
  console: (s, w, h, d) => [plate(bent([-w / 2, w / 2], [-d / 2, d / 2], 0.12, 'cd'), [h - 0.1, h], s.wood, stop), box([-w / 2 + 0.12, w / 2 - 0.12], [h - 0.52, h - 0.1], [-d / 2, d / 2 - 0.1], s.wood, stop), ...drawer({ ...s, joinery: s.wood }, [-w / 2 + 0.18, -0.03], [h - 0.48, h - 0.14], d / 2 - 0.1), ...drawer({ ...s, joinery: s.wood }, [0.03, w / 2 - 0.18], [h - 0.48, h - 0.14], d / 2 - 0.1), ...four(w, d, 0.2, (x, z) => spindle(x, z, h - 0.5, 0.17, s.wood, stop)), box([-w / 2 + 0.16, w / 2 - 0.16], [0.42, 0.5], [-d / 2 + 0.08, d / 2 - 0.12], s.wood),
    ...split([-w / 2 + 0.3, w / 2 - 0.3], 2, 0.2).map((x) => soft(x, [0.5, 1.15], [-d / 2 + 0.14, d / 2 - 0.18], 'planks*0.5@90:#c9a060')), turnedOn([[0, h], [0.16, h], [0.32, h + 0.14], [0.29, h + 0.14], [0.13, h + 0.03]], s.pot, [w * 0.24, 0.05]), box(around(w * 0.24, 0.2), [h + 0.05, h + 0.08], around(0.05, 0.05), s.metal), ...range(3).map((i) => box(around(-w * 0.02, 0.62), [h + i * 0.012, h + 0.01 + i * 0.012], around(0.08, 0.36), (['#fdfaf0', '#e8d9b8', '#fdfaf0'] as const)[i], { turn: i * 9 - 8 }))],
  /** Round, for next to whoever sits. */
  sidetable: (s, w, h, d) => [round([-w / 2, w / 2], [h - 0.1, h], [-d / 2, d / 2], s.wood, stop), turnedOn([[0, 0.05], [w * 0.06, 0.4], [w * 0.13, h * 0.45], [w * 0.06, h - 0.3], [w * 0.16, h - 0.1]], s.dark), ...range(3).map((i) => box([0, w * 0.4], [0.02, 0.14], [-0.05, 0.05], s.dark, { turn: i * 120 })), round(around(0, w * 0.5), [h * 0.3, h * 0.9], around(0, d * 0.5), 'none', stop)],
  /** To stand on when one is small, and to sit on when one is not. */
  pouf: (s, w, h, d) => [turnedOn([[0, 0], [w * 0.42, 0], [w * 0.5, h * 0.35], [w * 0.48, h * 0.75], [w * 0.36, h], [0, h]], s.pillows[0], [0, 0], 10, d / w, { crease: 25 }), round([-w / 2, w / 2], [0, h], [-d / 2, d / 2], 'none', stop), round(around(0, 0.16), [h, h + 0.04], around(0, 0.16), s.accent)],
  /** Cushions on a chest under a window, for whoever reads there. */
  windowseat: (s, w, h, d) => [box([-w / 2, w / 2], [0, h - 0.35], [-d / 2, d / 2 - 0.08], s.trim, stop), ...split([-w / 2 + 0.08, w / 2 - 0.08], Math.max(2, Math.round(w / 2)), 0.08).flatMap((x) => [...front({ ...s, joinery: s.trim }, x, [0.35, h - 0.48], d / 2 - 0.08), ...pull(s, (x[0] + x[1]) / 2, h - 0.62, d / 2 - 0.02, 0.4)]), box([-w / 2, w / 2], [h - 0.38, h - 0.28], [-d / 2, d / 2], s.wood, stop), across(bent([-d / 2 + 0.04, d / 2 - 0.02], [h - 0.28, h], 0.1, 'bc'), [-w / 2 + 0.06, w / 2 - 0.06], s.sofa, stop), puff([-w / 2 + 0.75, h + 0.52, -d / 2 + 0.5], 1.3, 1.1, 0.45, s.pillows[0], 22, 14), puff([w / 2 - 0.75, h + 0.5, -d / 2 + 0.5], 1.25, 1.05, 0.45, s.pillows[1], 22, -14)],
  // ---------- small things ----------
  fruitbowl: (s, w, h, d) => [turnedOn([[0, 0], [w * 0.2, 0], [w * 0.24, 0.05], [w * 0.5, h * 0.62], [w * 0.47, h * 0.62], [w * 0.2, 0.1], [0, 0.1]], s.pot, [0, 0], 14, d / w), ...range(6).map((i) => ball(around(Math.cos(i * 1.25) * w * 0.2 * +(i > 0), 0.3), around(h * 0.62 + (i ? 0 : 0.14), 0.29), around(Math.sin(i * 1.25) * d * 0.2 * +(i > 0), 0.3), (['#e8a33c', '#c9443c', '#8fbf45', '#e8a33c', '#f2ce4e', '#c9443c'] as const)[i]))],
  vase: (s, w, h) => [vase(0, 0, 0, h * 0.5, s.pot), ...range(7).flatMap((i) => flower(Math.cos(i * 2.4) * 0.07, h * 0.42, Math.sin(i * 2.4) * 0.07, h * (0.36 + some(i) * 0.16), ([s.accent, '#fdf3dc', s.pillows[1]] as const)[i % 3], Math.cos(i * 2.4) * w * 0.32)), ...crownOf([0, h * 0.44, 0], 5, w * 0.5, 0.14, h * 0.2, 2)],
  kettle: (s, w, h) => [turnedOn([[0, 0], [w * 0.42, 0], [w * 0.46, h * 0.18], [w * 0.36, h * 0.5], [w * 0.16, h * 0.62], [0, h * 0.64]], s.accent, [0, 0], 14), ball(around(0, 0.09), [h * 0.62, h * 0.72], around(0, 0.09), s.dark), sheet([[w * 0.3, h * 0.22], [w * 0.66, h * 0.52], [w * 0.6, h * 0.56], [w * 0.3, h * 0.38]], [-0.05, 0.05], s.accent), ...[-1, 1].map((k) => box(around(k * w * 0.26, 0.04), [h * 0.48, h * 0.94], around(0, 0.05), s.metal)), box(around(0, w * 0.56), [h * 0.92, h], around(0, 0.08), s.dark)],
  /** Flour, sugar, and the one with the biscuits. */
  jars: (s, w, h) => range(3).flatMap((i) => { const [x, k] = [(i - 1) * w * 0.33, 1 - i * 0.17]; const r = w * 0.27 * (1 - i * 0.08); return [round(around(x, r), [0, h * k * 0.82], around(0, r), i === 1 ? s.pot : s.linen === 0.03 ? 'white' : s.linen, { foot: 0.92 }), round(around(x, r * 1.06), [h * k * 0.82, h * k * 0.92], around(0, r * 1.06), s.wood), ball(around(x, 0.09), [h * k * 0.9, h * k], around(0, 0.09), s.wood)] }),
  /** Boards against the wall, with a loaf on one that lies down. */
  breadboard: (s, w, h, d) => [sheet(bent([-w * 0.45, w * 0.1], [0, h], 0.12), [-d / 2, -d / 2 + 0.07], s.dark), sheet(oval(w * 0.2, h * 0.42, w * 0.24, h * 0.42), [-d / 2 + 0.08, -d / 2 + 0.15], s.wood), plate(bent([-w * 0.4, w * 0.42], [-d * 0.18, d / 2], 0.1), [0, 0.07], s.wood), turnedOn([[0, 0.07], [w * 0.2, 0.08], [w * 0.21, 0.2], [w * 0.12, 0.32], [0, 0.35]], '#c98a45', [0, d * 0.14], 12, 0.62)],
  mugs: (s, w, h) => [box([-w / 2, w / 2], [h - 0.1, h], [-0.3, 0.3], s.wood), box([-w / 2, w / 2], [h - 0.42, h - 0.1], [-0.3, -0.24], s.wood), ...range(Math.round(w / 0.42)).flatMap((i, _, all) => { const x = -w / 2 + ((i + 0.5) * w) / all.length; return [...mug(x, h - 0.55, 0, ([s.accent, s.linen, s.pillows[1], s.sofa] as const)[i % 4]), round(around(x, 0.32 + (i % 2) * 0.1), [h, h + 0.12 + (i % 3) * 0.05], around(0, 0.32), ([s.linen, s.pot, s.linen] as const)[i % 3], { foot: 0.6 })] })],
  /** Two boards with plates, bowls and a plant that hangs down. */
  plateshelf: (s, w, h, d) => [0.18, h * 0.56].flatMap((y, r) => [box([-w / 2, w / 2], [y, y + 0.1], [-d / 2, d / 2], s.wood, stop), ...[-1, 1].map((k) => across([[-d / 2, y - 0.4], [-d / 2 + 0.08, y - 0.4], [d / 2 - 0.15, y], [-d / 2, y]], around(k * (w / 2 - 0.3), 0.06), s.metal)),
    ...split([-w / 2 + 0.1, w / 2 - 0.1], Math.max(3, Math.round(w / 0.62)), 0.06).flatMap((x, i): Part[] => { const [m, u] = [(x[0] + x[1]) / 2, y + 0.1]; const k = (i + r * 2) % 4; return k === 0 ? range(5).map((n) => round(around(m, 0.5), [u + n * 0.045, u + 0.035 + n * 0.045], around(0, 0.5), n % 2 ? s.accent : s.linen, { foot: 0.7 })) : k === 1 ? [...mug(m - 0.12, u, 0.08, s.pot), ...mug(m + 0.1, u, -0.14, s.pillows[1])] : k === 2 ? [...pot(m, 0, u, 0.36, 0.3, s.pot), ...crownOf([m, u + 0.25, 0.05], 7, 0.55, 0.13, 0.16, i)] : [round(around(m, 0.34), [u, u + 0.62], around(0, 0.34), s.linen, { foot: 0.95 }), round(around(m, 0.36), [u + 0.62, u + 0.7], around(0, 0.36), s.wood)] })]),
  /** A rail with a towel over it, and one beside it that is still dry. */
  towels: (s, w, h, d) => [roll([-w / 2, w / 2], around(h - 0.05, 0.07), around(d / 2 - 0.1, 0.07), s.metal), ...[-1, 1].map((k) => round(around(k * (w / 2 - 0.05), 0.12), around(h - 0.05, 0.12), [-d / 2, d / 2 - 0.05], s.metal)), ...split([-w / 2 + 0.12, w / 2 - 0.12], w > 2 ? 2 : 1, 0.12).flatMap((x, i) => { const c = i ? s.linen : s.pillows[0]; const y = i ? h * 0.3 : 0; return [box(x, [y, h - 0.02], [d / 2 - 0.05, d / 2 + 0.02], c), box(x, [h - 0.06, h + 0.01], [d / 2 - 0.16, d / 2 + 0.02], c), ...[0.22, 0.34].map((k) => box(x, around(y + k, 0.05), [d / 2 + 0.02, d / 2 + 0.026], i ? s.accent : s.linen, { bare: true }))] })],
  bookstack: (s, w, h, d) => range(5).map((i) => soft(around(some(i) * 0.08 - 0.04, w * (1 - i * 0.06)), [(h * i) / 5, (h * (i + 1)) / 5 - 0.01], around(some(i + 4) * 0.06, d * (1 - i * 0.05)), ([s.accent, '#f0e6cc', s.sofa === 0.1 ? '#2f5d8c' : s.sofa, s.pillows[1], '#3f7a55'] as const)[i])),
  /** Wicker, with what is waiting to be folded. */
  basket: (s, w, h, d) => [turnedOn([[0, 0], [w * 0.38, 0], [w * 0.48, h * 0.7], [w * 0.5, h * 0.72], [w * 0.5, h * 0.8], [w * 0.44, h * 0.8], [w * 0.4, h * 0.5]], 'planks*0.5@90:#c9a060', [0, 0], 14, d / w), round([-w * 0.45, w * 0.45], [0, h * 0.8], [-d * 0.45, d * 0.45], 'none', stop), puff([0.05, h * 0.78, 0], w * 0.72, d * 0.7, h * 0.4, s.pillows[0], 86), puff([-w * 0.12, h * 0.88, d * 0.08], w * 0.5, d * 0.5, h * 0.3, s.linen, 80, 30)],
  /** A chest that never closes, with everything sticking out. */
  toybox: (s, w, h, d) => [box([-w / 2, w / 2], [0, h * 0.62], [-d / 2, d / 2], s.pillows[1], stop), ...[-1, 1].map((k) => box(around(k * (w / 2 - 0.08), 0.18), [0, h * 0.64], [d / 2 - 0.02, d / 2 + 0.03], s.trim)), box([-w / 2, w / 2], [h * 0.54, h * 0.64], [d / 2 - 0.02, d / 2 + 0.03], s.trim), box([-w / 2, w / 2], [h * 0.62, h * 1.2], [-d / 2 - 0.02, -d / 2 + 0.08], s.pillows[1]),
    ball(around(-w * 0.26, 0.75), [h * 0.5, h * 0.5 + 0.72], around(0, 0.72), s.accent), ...rocket(w * 0.28, h * 0.45, 0, 1.25, '#fbf6e8', s.accent), ...[-1, 1].map((k) => ball(around(k * 0.17 + 0.05, 0.2), [h * 0.62 + 0.46, h * 0.62 + 0.66], around(0.05, 0.14), '#a8714a')), ball(around(0.05, 0.52), [h * 0.6, h * 0.6 + 0.52], around(0.05, 0.46), '#b98050'), ball(around(0.05, 0.22), [h * 0.6 + 0.12, h * 0.6 + 0.3], [0.2, 0.34], '#e3c49a')],
  /** Everything in it goes around, at about the right speed. */
  orrery: (s, w, h, d) => [round(around(0, w * 0.4), [0, 0.08], around(0, w * 0.4), s.wood), round(around(0, 0.07), [0.08, h * 0.8], around(0, 0.07), s.metal), ball(around(0, h * 0.3), [h * 0.66, h * 0.96], around(0, h * 0.3), '#f4c04a'), ...([[0.32, 40, 0.13, '#b9a68c', 0.55], [0.55, 160, 0.2, '#5fa7d8', 0.62], [0.78, 265, 0.16, '#d9704a', 0.5], [1, 345, 0.27, '#e8c48a', 0.58]] as const).flatMap(([k, turn, r, c, y]) => { const out = (k * w) / 2 - r / 2; const a = (turn * Math.PI) / 180; const [x, z] = [Math.cos(a) * out, Math.sin(a) * out * (d / w)]; return [mesh([[[0, h * y - 0.02, 0], [x, h * y - 0.02, z], [x, h * y + 0.02, z], [0, h * y + 0.02, 0]], [[x, h * y - 0.02, z], [0, h * y - 0.02, 0], [0, h * y + 0.02, 0], [x, h * y + 0.02, z]]], s.metal, { bare: true }), round(around(x, 0.04), [h * y, h * y + 0.14], around(z, 0.04), s.metal), ball(around(x, r), [h * y + 0.1, h * y + 0.1 + r], around(z, r), c)] })],
  globe: (s, w, h) => globe(0, 0, 0, h, '#5fa7b8', s.metal).concat([ball(around(w * 0.12, h * 0.4), [h * 0.42, h * 0.8], around(h * 0.17, h * 0.42), '#8fbf6a')]),
  /** Taller than a person, and right twice a day. */
  grandclock: (s, w, h, d) => [box([-w / 2, w / 2], [0, 1.1], [-d / 2, d / 2], s.wood, stop), box([-w / 2 + 0.16, w / 2 - 0.16], [1.1, h - 1.75], [-d / 2, d / 2 - 0.12], s.wood, stop), box([-w / 2 + 0.3, w / 2 - 0.3], [1.35, h - 2], [d / 2 - 0.12, d / 2 - 0.1], '#33272a'), round(around(0, 0.03), [1.9, h - 2.1], [d / 2 - 0.1, d / 2 - 0.07], s.metal), disc(0, 1.95, 0.2, [d / 2 - 0.1, d / 2 - 0.05], s.metal), box([-w / 2, w / 2], [h - 1.75, h - 0.35], [-d / 2, d / 2], s.wood, stop), sheet([[-w / 2 - 0.08, h - 0.35], [w / 2 + 0.08, h - 0.35], ...range(9).map((i): Point => { const a = (i * Math.PI) / 8; return [Math.cos(a) * (w / 2 + 0.08), h - 0.3 + Math.sin(a) * 0.32] })], [-d / 2, d / 2 + 0.06], s.dark), box([-w / 2 - 0.05, w / 2 + 0.05], [1.05, 1.2], [-d / 2, d / 2 + 0.05], s.dark), box([-w / 2 - 0.05, w / 2 + 0.05], [0, 0.25], [-d / 2, d / 2 + 0.05], s.dark),
    disc(0, h - 1.05, w * 0.38, [d / 2, d / 2 + 0.02], '#fbf0d4', 24), ...range(12).map((i) => { const a = (i * Math.PI) / 6; return disc(Math.sin(a) * w * 0.31, h - 1.05 + Math.cos(a) * w * 0.31, i % 3 ? 0.018 : 0.032, [d / 2 + 0.02, d / 2 + 0.026], '#3a2820', 6) }), ...[[-1.05, 0.2], [1.05, 0.28]].map(([a, r]) => sheet([[-Math.cos(a) * 0.018, h - 1.05 + Math.sin(a) * 0.018], [Math.cos(a) * 0.018, h - 1.05 - Math.sin(a) * 0.018], [Math.sin(a) * w * r, h - 1.05 + Math.cos(a) * w * r]], [d / 2 + 0.02, d / 2 + 0.03], '#3a2820', { bare: true }))],
  /** Nobody in the house plays it well, and everybody plays it. */
  piano: (s, w, h, d) => [box([-w / 2, w / 2], [0.12, h - 0.1], [-d / 2, -d / 2 + 0.95], s.wood, stop), box([-w / 2 - 0.05, w / 2 + 0.05], [h - 0.1, h], [-d / 2, -d / 2 + 1.05], s.dark, stop), box([-w / 2, w / 2], [2.05, 2.25], [-d / 2 + 0.95, d / 2], s.wood, stop), ...[-1, 1].flatMap((k) => [box(around(k * (w / 2 - 0.07), 0.14), [2.25, 2.62], [-d / 2 + 0.95, d / 2], s.wood), spindle(k * (w / 2 - 0.14), d / 2 - 0.18, 2.05, 0.22, s.dark, stop), box(around(k * (w / 2 - 0.14), 0.26), [0, 0.13], [-d / 2, d / 2], s.dark)]),
    box([-w / 2 + 0.14, w / 2 - 0.14], [2.25, 2.4], [-d / 2 + 0.95, d / 2 - 0.05], '#fdf8ea'), ...range(Math.round((w - 0.3) / 0.13)).filter((i) => ![2, 6].includes(i % 7)).map((i) => box(around(-w / 2 + 0.27 + i * 0.13, 0.07), [2.4, 2.46], [-d / 2 + 0.95, -d / 2 + 1.42], '#26242a', { bare: true })), box(around(0, w * 0.5), [2.85, 2.93], [-d / 2 + 0.95, -d / 2 + 1.12], s.dark), ...[-0.4, 0.4].map((x) => box(around(x, 0.75), [2.93, 3.85], [-d / 2 + 0.97, -d / 2 + 1], '#fdf8ea')), ...range(8).map((i) => box(around(i % 2 ? 0.4 : -0.4, 0.55), around(3.12 + Math.floor(i / 2) * 0.18, 0.025), [-d / 2 + 1, -d / 2 + 1.006], '#4a4048', { bare: true })), ...[-0.2, 0.2].map((x) => box(around(x, 0.12), [0.15, 0.22], [-d / 2 + 0.95, -d / 2 + 1.25], s.metal))],
  /** Little flags or little lamps on a string between two nails. */
  bunting: (s, w, h, d) => range(Math.round(w / 0.7)).flatMap((i, _, all): Part[] => { const at = (k: number): Point => { const u = k / all.length; return [-w / 2 + u * w, h - 4 * (h - 0.6) * u * (1 - u)] }; const [[x0, y0], [x1, y1]] = [at(i), at(i + 1)]; const c = ([s.accent, s.pillows[1], s.sofa === 0.1 ? '#4a7fa8' : s.sofa, s.linen] as const)[i % 4]; return [sheet([[x0, y0], [x1, y1], [x1, y1 + 0.03], [x0, y0 + 0.03]], [-0.01, 0.01], '#f0e6cc', { bare: true }), sheet([[x0 + 0.06, y0], [x1 - 0.06, y1], [(x0 + x1) / 2, (y0 + y1) / 2 - 0.55]], [-d / 2, d / 2], c)] }),
  // ---------- stairs ----------
  /** Around a flight that goes up from left to right: a nose on every tread, boards along both sides, and a cupboard under it. */
  staircase(s, w, h, d) {
    const n = Math.max(12, Math.round(h * 1.5)) // as many as the flight has, see storeys.ts
    const [run, rise] = [w / n, h / n]
    const x = (i: number) => -w / 2 + i * run
    const saw: Point[] = range(n).flatMap((i): Point[] => [[x(i), i * rise], [x(i), (i + 1) * rise - 0.08]])
    const wall = s === STYLES[0] ? '#f3ecdc' : s.trim
    const runner = s.rug[0] === 0.1 ? '#8a4a40' : s.rug[1]
    const doorAt = x(10)
    return [
      // it is closed underneath
      ...range(n).slice(2).map((i) => box([x(i), x(i + 1)], [0, i * rise - 0.15], [-d / 2 + 0.03, d / 2 - 0.03], 'none', stop)),
      ...range(n).flatMap((i) => { const y = (i + 1) * rise; return [
        box([x(i) - 0.1, x(i + 1) + 0.02], [y - 0.1, y + 0.02], [-d / 2 - 0.12, d / 2 + 0.12], s.wood), box([x(i) - 0.02, x(i) + 0.03], [y - rise, y - 0.1], [-d / 2, d / 2], s.trim),
        box([x(i) - 0.115, x(i + 1) - 0.02], [y - 0.02, y + 0.035], [-d * 0.32, d * 0.32], runner, { bare: true }), box([x(i) - 0.035, x(i) - 0.01], [y - rise, y - 0.06], [-d * 0.32, d * 0.32], runner, { bare: true }), ...[-1, 1].map((k) => box([x(i) - 0.04, x(i) - 0.005], [y - rise, y - 0.06], around(k * d * 0.29, 0.07), s.rug[2] === 0.03 ? '#e9d9a8' : s.rug[2], { bare: true })),
      ] }),
      ...[-1, 1].flatMap((k) => {
        const z: Span = k < 0 ? [-d / 2 - 0.07, -d / 2] : [d / 2, d / 2 + 0.07]
        const out: Span = k < 0 ? [-d / 2 - 0.11, -d / 2 - 0.07] : [d / 2 + 0.07, d / 2 + 0.11]
        // panels that follow the slope, and a door in the highest of them
        const panel = (a: number, b: number, low: number) => sheet([[a, low], [b, low], [b, ((b + w / 2) / w) * h - 1.15], [a, ((a + w / 2) / w) * h - 1.15]], out, wall)
        return [
          sheet([...saw, [w / 2, h - 0.08], [w / 2, 0]], z, wall), box([-w / 2 + run, w / 2], [0, 0.4], out, wall), ...[4, 6.4, 8.8].map((i) => panel(x(i), x(i + 2.1), 0.65)),
          sheet([[doorAt + 0.75, 0.2], [doorAt + 2.75, 0.2], [doorAt + 2.75, 5.6], [doorAt + 0.75, 5.6]], out, s === STYLES[1] ? s.joinery : s.wood), ...[[0.95, 2.6], [2.8, 5.35]].map(([a, b]) => box([doorAt + 0.95, doorAt + 2.55], [a - 0.5, b - 0.1], k < 0 ? [out[0] - 0.03, out[0]] : [out[1], out[1] + 0.03], s === STYLES[1] ? s.joinery : s.wood)), ball(around(doorAt + 0.88, 0.16), around(2.8, 0.16), k < 0 ? [out[0] - 0.16, out[0]] : [out[1], out[1] + 0.16], s.metal),
        ]
      }),
      // and the edge of the floor that it goes up through
      ...[-1, 1].flatMap((k) => [box([-w / 2, w / 2], [h - 1.02, h + 0.02], around(k * (d / 2 - 0.03), 0.06), wall), box(around(k * (w / 2 - 0.03), 0.06), [h - 1.02, h + 0.02], [-d / 2, d / 2], wall)]),
      ...[-1, 1].flatMap((k) => [box(around(-w / 2 - 0.02, 0.36), [0, 3.7], around(k * (d / 2 - 0.02), 0.36), wall, stop), box(around(-w / 2 - 0.02, 0.48), [3.7, 3.82], around(k * (d / 2 - 0.02), 0.48), s.wood), ball(around(-w / 2 - 0.02, 0.38), [3.78, 4.14], around(k * (d / 2 - 0.02), 0.38), s.wood)]),
    ]
  },
  // ---------- outside ----------
  /** A roof on posts over a deck in front of a door, its rail and its steps. Its back is to the wall, and its steps go down in the middle. */
  porch(s, w, h, d) {
    const [floor, front, n] = [0.95, d / 2 - 0.35, Math.max(2, Math.round(w / 7) + 1)]
    const step = Math.min(5.2, w * 0.45)
    const beam = h - 1.7
    const xs = w > 9 ? [-w / 2 + 0.35, -step / 2 - 0.2, step / 2 + 0.2, w / 2 - 0.35] : [-w / 2 + 0.35, w / 2 - 0.35]
    void n
    const white = s.doors === 'plank' ? '#f3e6c4' : s.trim
    const roof: Three[] = [[-w / 2 - 0.5, beam + 0.3, d / 2 + 0.55], [w / 2 + 0.5, beam + 0.3, d / 2 + 0.55], [w / 2 + 0.5, h - 0.05, -d / 2], [-w / 2 - 0.5, h - 0.05, -d / 2]]
    const under = roof.map(([a, b, c]): Three => [a, b - 0.2, c])
    const post = (x: number): Part[] => s.seat === 'mission' ? [box(around(x, 1.1), [0, floor + 2.6], around(front, 1.1), 'brick:#a5644a', stop), box(around(x, 1.3), [floor + 2.6, floor + 2.8], around(front, 1.3), white), { ...round(around(x, 0.95), [floor + 2.8, beam], around(front, 0.95), white, { foot: 1 }), form: 'mesh', crease: 30, faces: range(4).map((i): Three[] => { const at = (k: number, r: number, y: number): Three => [x + [-1, 1, 1, -1][k % 4] * r, y, front + [1, 1, -1, -1][k % 4] * r]; return [at(i, 0.42, floor + 2.8), at(i + 1, 0.42, floor + 2.8), at(i + 1, 0.27, beam), at(i, 0.27, beam)] }) }]
      : s.seat === 'camel' ? [round(around(x, 0.34), [floor, beam], around(front, 0.34), white, stop), ...[0.4, 2.8, beam - floor - 0.5].map((y) => ball(around(x, 0.52), around(floor + y, 0.36), around(front, 0.52), s.shutter)), box(around(x, 0.5), [floor, floor + 0.25], around(front, 0.5), white), ...[-1, 1].filter((k) => Math.abs(x + k * 1.2) < w / 2).map((k) => sheet([[x, beam], [x + k * 1.2, beam], [x + k * 0.5, beam - 0.28], [x + k * 0.14, beam - 1]], around(front, 0.1), s.shutter))]
      : [box(around(x, 0.44), [floor, beam], around(front, 0.44), white, stop), box(around(x, 0.62), [floor, floor + 0.35], around(front, 0.62), white), box(around(x, 0.62), [beam - 0.3, beam], around(front, 0.62), white)]
    const rail = (a: Point, b: Point): Part[] => {
      const along = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1])
      const span: Span = along ? [a[0], b[0]] : [a[1], b[1]]
      const at = (u: Span, y: Span, thick: number, tone: Tone, more: Partial<Part> = {}) => (along ? box(u, y, around(a[1], thick), tone, more) : box(around(a[0], thick), y, u, tone, more))
      return [at(span, [floor + 2.85, floor + 3], 0.24, white, stop), at(span, [floor + 0.3, floor + 0.42], 0.14, white), at(span, [floor, floor + 2.85], 0.12, 'none', stop), ...split(span, Math.max(2, Math.round((span[1] - span[0]) / 0.48)), 0.33).map((u) => at(u, [floor + 0.42, floor + 2.85], 0.1, white))]
    }
    return [
      // the deck has boards, a skirt and an edge
      box([-w / 2 - 0.08, w / 2 + 0.08], [floor - 0.12, floor + 0.02], [-d / 2, d / 2 + 0.1], s.step), box([-w / 2, w / 2], [0, floor - 0.12], [d / 2 - 0.02, d / 2 + 0.04], white), ...split([-w / 2, w / 2], Math.round(w / 0.6), 0.2).map((x) => box(x, [0.12, floor - 0.24], [d / 2 + 0.04, d / 2 + 0.06], '#4a4a46', { bare: true })), ...[-1, 1].map((k) => box(around(k * (w / 2 + 0.01), 0.06), [0, floor - 0.12], [-d / 2, d / 2], white)),
      ...[0.63, 0.32].map((y, i) => box(around(0, step), [0, y], [d / 2 + 0.05 + i * 0.95, d / 2 + 1 + i * 0.95], s.step, stop)), ...[0.63, 0.32].map((y, i) => box(around(0, step + 0.12), [y - 0.06, y + 0.02], [d / 2 + 0.05 + i * 0.95, d / 2 + 1.06 + i * 0.95], s.step)),
      ...xs.flatMap(post), box([-w / 2, w / 2], [beam, beam + 0.42], around(front, 0.4), white), ...[-1, 1].map((k) => box(around(k * (w / 2 - 0.35), 0.4), [beam, beam + 0.42], [-d / 2, front], white)), box([-w / 2 + 0.2, w / 2 - 0.2], [beam + 0.3, beam + 0.36], [-d / 2, front], 'planks*0.5:#cfe4e4'),
      mesh([[...roof]], s.roof, { crease: 20, lines: [[...roof, roof[0]]] }), mesh([[...under].reverse()], white), mesh([[roof[0], under[0], under[1], roof[1]], [roof[1], under[1], under[2], roof[2]], [under[3], under[0], roof[0], roof[3]]].map((f) => [...f].reverse()), white, { crease: 20 }), mesh([[[-w / 2, beam + 0.4, front], [-w / 2, beam + 0.4, -d / 2], [-w / 2, h - 0.25, -d / 2]], [[w / 2, beam + 0.4, -d / 2], [w / 2, beam + 0.4, front], [w / 2, h - 0.25, -d / 2]]], white),
      ...rail([-w / 2 + 0.35, -d / 2 + 0.05], [-w / 2 + 0.35, front - 0.25]), ...rail([w / 2 - 0.35, -d / 2 + 0.05], [w / 2 - 0.35, front - 0.25]), ...(xs.length > 2 ? [...rail([xs[0] + 0.25, front], [xs[1] - 0.25, front]), ...rail([xs[2] + 0.25, front], [xs[3] - 0.25, front])] : []),
    ]
  },
  /** Stone steps with an iron rail, up to a door in a street. */
  stoop: (s, w, h, d) => [...range(3).map((i) => box([-w / 2, w / 2], [0, (h * (3 - i)) / 3], [-d / 2 + (i ? d * 0.5 + (i - 1) * d * 0.25 : 0), -d / 2 + d * 0.5 + i * d * 0.25], s.step, stop)), ...range(3).map((i) => box([-w / 2 - 0.06, w / 2 + 0.06], [(h * (3 - i)) / 3 - 0.08, (h * (3 - i)) / 3 + 0.015], [-d / 2 + (i ? d * 0.5 + (i - 1) * d * 0.25 : 0), -d / 2 + d * 0.5 + i * d * 0.25 + 0.07], s.step)),
    ...[-1, 1].flatMap((k) => { const x = k * (w / 2 - 0.12); return [...[[-d / 2 + 0.1, h], [0, h], [d / 2 - 0.15, h / 3]].map(([z, y]) => box(around(x, 0.08), [y, y + 3], around(z, 0.08), '#26262b')), ball(around(x, 0.2), [h / 3 + 2.98, h / 3 + 3.18], around(d / 2 - 0.15, 0.2), s.metal), box(around(x, 0.1), [h + 2.92, h + 3], [-d / 2, 0], '#26262b'), across([[0, h + 2.92], [d / 2 - 0.15, h / 3 + 2.92], [d / 2 - 0.15, h / 3 + 3], [0, h + 3]], around(x, 0.1), '#26262b'), ...range(4).map((i) => box(around(x, 0.045), [h, h + 2.92], around(-d / 2 + 0.1 + (i + 1) * (d / 2 - 0.1) / 5, 0.045), '#26262b', { bare: true })), box(around(x, 0.08), [h, h + 3], [-d / 2 + 0.1, 0], 'none', stop)] })],
  /** One at either side of a window as wide as the thing is without them. */
  sidings: (s, w, h, d) => [-1, 1].flatMap((k) => { const x: Span = k < 0 ? [-w / 2, -w / 2 + 1.15] : [w / 2 - 1.15, w / 2]; const mid = h * 0.5; return [box(x, [0, h], [-d / 2, d / 2 - 0.06], s.shutter), ...[[x[0], x[0] + 0.15], [x[1] - 0.15, x[1]]].map((u) => box(u as Span, [0, h], [d / 2 - 0.06, d / 2], s.shutter)), ...[[0, 0.18], [mid - 0.09, mid + 0.09], [h - 0.18, h]].map((y) => box([x[0] + 0.15, x[1] - 0.15], y as Span, [d / 2 - 0.06, d / 2], s.shutter)), ...[[0.22, mid - 0.13], [mid + 0.13, h - 0.22]].flatMap(([a, b]) => split([a, b], Math.max(3, Math.round((b - a) / 0.24)), 0.07).map((y) => box([x[0] + 0.15, x[1] - 0.15], y, [d / 2 - 0.06, d / 2 - 0.025], s.shutter, { bare: h > 9 })))] }),
  /** A box of flowers under a window. */
  windowbox: (s, w, h, d) => [box([-w / 2, w / 2], [0, 0.62], [-d / 2, d / 2], s.shutter), box([-w / 2 - 0.05, w / 2 + 0.05], [0.54, 0.66], [-d / 2, d / 2 + 0.05], s.trim), ...range(Math.round(w / 0.42)).flatMap((i, _, all) => { const x = -w / 2 + ((i + 0.5) * w) / all.length; return [ball(around(x, 0.62), [0.45, 0.45 + 0.5 + some(i) * 0.16], around(0, d * 0.95), GREENS[i % 4]), ...[0, 1].map((k) => ball(around(x + (k ? 0.13 : -0.12), 0.22), around(0.9 + some(i * 2 + k) * h * 0.18, 0.2), around(k ? d * 0.24 : d * 0.02, 0.22), ([s.accent, '#fdf6e4', s.pillows[1]] as const)[(i + k) % 3]))] })],
  /** Striped, over a window or a door. */
  awning: (s, w, h, d) => { const n = Math.round(w / 0.6); return range(n).flatMap((i): Part[] => { const [a, b] = [-w / 2 + (i * w) / n, -w / 2 + ((i + 1) * w) / n]; const c = i % 2 ? '#fbf3e0' : s.curtain; const f: Three[] = [[a, 0.35, d / 2], [b, 0.35, d / 2], [b, h, -d / 2], [a, h, -d / 2]]; return [mesh([f, [...f].reverse()], c), sheet([[a, 0.36], [b, 0.36], [b, 0.1], [(a + b) / 2, 0], [a, 0.1]], [d / 2 - 0.02, d / 2 + 0.01], c)] }).concat([-1, 1].map((k) => box(around(k * w / 2, 0.05), [0.33, 0.39], [-d / 2, d / 2], s.metal))) },
  cornerboard: (s, w, h, d) => [box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], s.doors === 'plank' ? '#f3e6c4' : s.trim), box([-w / 2 - 0.06, w / 2 + 0.06], [0, 0.6], [-d / 2 - 0.06, d / 2 + 0.06], s.doors === 'plank' ? '#f3e6c4' : s.trim), box([-w / 2 - 0.06, w / 2 + 0.06], [h - 0.35, h], [-d / 2 - 0.06, d / 2 + 0.06], s.doors === 'plank' ? '#f3e6c4' : s.trim)],
  /** A band around the house between its floors. */
  band: (s, w, h, d) => [across([[-d / 2, 0], [d / 2 - 0.06, 0], [d / 2 - 0.06, h * 0.7], [d / 2 + 0.05, h * 0.8], [d / 2 + 0.05, h], [-d / 2, h]], [-w / 2, w / 2], s.doors === 'plank' ? '#f3e6c4' : s.trim)],
  /** Up the outside of a house, wide where the fire is. */
  stack: (s, w, h, d) => { const [t, u, y] = ['brick:#a85c46' as Tone, w * 0.3, h * 0.4]; void s; return [box([-w / 2, w / 2], [0, y], [-d / 2, d / 2], t, stop), mesh([[[-w / 2, y, d / 2], [w / 2, y, d / 2], [u, y + 1.6, d / 2], [-u, y + 1.6, d / 2]], [[-w / 2, y, -d / 2], [-w / 2, y, d / 2], [-u, y + 1.6, d / 2], [-u, y + 1.6, -d / 2]], [[w / 2, y, d / 2], [w / 2, y, -d / 2], [u, y + 1.6, -d / 2], [u, y + 1.6, d / 2]]], t, { crease: 20 }), box([-u, u], [y + 1.5, h - 0.7], [-d / 2, d / 2], t), box([-u - 0.14, u + 0.14], [h - 0.7, h - 0.35], [-d / 2 - 0.14, d / 2 + 0.14], t), box([-u - 0.05, u + 0.05], [h - 0.35, h - 0.2], [-d / 2 - 0.05, d / 2 + 0.05], '#b9b2a6'), ...[-1, 1].map((k) => round(around(k * u * 0.5, 0.5), [h - 0.2, h + 0.4], around(0, 0.5), 'terracotta', { foot: 1.15 }))] },
  /** Its number, on a tile beside the door. */
  housenumber: (s, w, h, d) => [sheet(bent([-w / 2, w / 2], [0, h], 0.12), [-d / 2, d / 2 - 0.02], s.shutter), sheet(bent([-w / 2 + 0.05, w / 2 - 0.05], [0.05, h - 0.05], 0.09), [d / 2 - 0.02, d / 2], '#fbf3e0'), ...([[[0, 0.72, 0.5, 0.86], [0.36, 0.14, 0.5, 0.86]], [[0, 0.72, 0.5, 0.86], [0.36, 0.44, 0.5, 0.86], [0, 0.44, 0.5, 0.56], [0, 0.14, 0.14, 0.56], [0, 0.14, 0.5, 0.28]]] as number[][][]).flatMap((all, i) => all.map(([a, b, c, e]) => box([w * (-0.28 + i * 0.34 + a * 0.46), w * (-0.28 + i * 0.34 + c * 0.46)], [h * b, h * e], [d / 2, d / 2 + 0.02], s.shutter, { bare: true })))],
  /** For letters, on the wall by the door. */
  postbox: (s, w, h, d) => [box([-w / 2, w / 2], [0, h * 0.8], [-d / 2, d / 2], s.accent), across([[-d / 2, h * 0.8], [d / 2 + 0.06, h * 0.8], [d / 2 + 0.06, h * 0.86], [-d / 2, h]], [-w / 2 - 0.04, w / 2 + 0.04], s.accent), box(around(0, w * 0.6), around(h * 0.62, 0.05), [d / 2, d / 2 + 0.012], '#2b2430', { bare: true }), box([-w * 0.3, w * 0.22], [h * 0.82, h * 1.12], [-0.02, 0.01], '#fdfaf0', { turn: 8 })],
  /** Earth behind an edge of stones, with whatever is out this month. */
  border(s, w, h, d) {
    const n = Math.round(w / 0.75)
    return [
      plate(bent([-w / 2, w / 2], [-d / 2, d / 2], 0.3), [0, 0.22], '#7a5238'), ...range(Math.round(w / 0.62)).map((i, _, all) => soft([-w / 2 + (i * w) / all.length + 0.02, -w / 2 + ((i + 1) * w) / all.length - 0.02], [0, 0.3 + some(i) * 0.08], [d / 2 - 0.12, d / 2 + 0.22], (['#b9b2a6', '#a8a196', '#c6c0b4'] as const)[i % 3])),
      ...range(n).flatMap((i): Part[] => {
        const [x, z] = [-w / 2 + ((i + 0.5) * w) / n, -d * 0.18 + (i % 2) * d * 0.34]
        if (i % 5 === 1) return [ball(around(x, 1.5), [0.1, 1.45], around(-d * 0.14, 1.3), GREENS[2]), ball(around(x + 0.5, 1), [0.1, 0.95], around(0, 0.9), GREENS[0])]
        if (i % 5 === 3) return crownOf([x, 0.2, z], 9, 0.95, 0.17, h * 0.42, i)
        return [ball(around(x, 0.75), [0.12, 0.62], around(z, 0.7), GREENS[i % 4]), ...range(4).flatMap((k) => flower(x + Math.cos(k * 1.9 + i) * 0.24, 0.35, z + Math.sin(k * 1.9 + i) * 0.22, 0.42 + some(i * 5 + k) * h * 0.3, ([s.accent, s.pillows[1], '#fdf6e4'] as const)[(i + (k > 2 ? 1 : 0)) % 3], some(k + i) * 0.16 - 0.08))]
      }),
    ]
  },
  /** From the steps to the sidewalk: slabs between two rows of bricks set on their side. */
  path: (_, w, h, d) => [box([-w / 2, w / 2], [0, h * 0.7], [-d / 2, d / 2], '#a99c88'), ...split([-d / 2, d / 2], Math.max(1, Math.round(d / 2.1)), 0.1).flatMap((z, i) => (i % 2 ? [box([-w / 2 + 0.42, w / 2 - 0.42], [0, h], z, '#d6ccb8')] : split([-w / 2 + 0.42, w / 2 - 0.42], 2, 0.08).map((x, k) => box(x, [0, h], z, k ? '#cdc2ac' : '#ddd4c2')))), ...[-1, 1].map((k) => box(around(k * (w / 2 - 0.18), 0.36), [0, h + 0.03], [-d / 2, d / 2], 'brick:#b06a50'))],
  /** Two seats on chains from the ceiling of a porch. h: up to where they hang. */
  swing: (s, w, h, d) => [...split([-d / 2 + 0.2, d / 2], 4, 0.06).map((z) => box([-w / 2, w / 2], [1.5, 1.6], z, s.wood, stop)), ...split([1.75, 3.1], 4, 0.08).map((y, i) => box([-w / 2, w / 2], y, around(-d / 2 + 0.16 - i * 0.05, 0.07), s.wood)), ...[-1, 1].flatMap((k) => [box(around(k * (w / 2 - 0.05), 0.12), [2.3, 2.4], [-d / 2, d / 2], s.wood), box(around(k * (w / 2 - 0.05), 0.1), [1.5, 2.3], around(d / 2 - 0.15, 0.1), s.wood), ...[-d / 2 + 0.2, d / 2 - 0.15].map((z) => box(around(k * (w / 2 - 0.05), 0.04), [2.4, h], around(z, 0.04), '#3b3a40', { bare: true }))]), soft([-w / 2 + 0.12, w / 2 - 0.12], [1.6, 1.8], [-d / 2 + 0.24, d / 2 - 0.05], s.pillows[1]), puff([-w * 0.28, 2.25, -d / 2 + 0.5], 1.1, 0.95, 0.4, s.pillows[0], 18, 10)],
  /** To sit in outside, with a slope to its back that nobody gets out of easily. */
  deckchair: (s, w, h, d) => [...[-1, 1].flatMap((k) => [box(around(k * (w / 2 - 0.12), 0.26), [1.85, 1.95], [-d / 2 + 0.2, d / 2], s.shutter, stop), box(around(k * (w / 2 - 0.12), 0.12), [0, 1.85], [d / 2 - 0.4, d / 2 - 0.14], s.shutter, stop), across([[-d / 2 + 0.1, 0], [-d / 2 + 0.4, 0], [d / 2 - 0.2, 1.1], [d / 2 - 0.2, 1.35]], around(k * (w / 2 - 0.3), 0.1), s.shutter)]), ...split([-w / 2 + 0.3, w / 2 - 0.3], 5, 0.05).map((x, i) => across([[-d / 2 + 0.5, 0.75], [-d / 2 + 0.6, 0.75], [-d / 2 + 0.12, h - Math.abs(i - 2) * 0.12], [-d / 2 + 0.02, h - Math.abs(i - 2) * 0.12]], x, s.shutter)), across([[-d / 2 + 0.5, 0.7], [d / 2 - 0.15, 1.28], [d / 2 - 0.15, 1.38], [-d / 2 + 0.5, 0.82]], [-w / 2 + 0.3, w / 2 - 0.3], s.shutter, stop)],
  /** A pot with something in flower, for beside a door. */
  tub_plant: (s, w, h, d) => [...pot(0, 0, 0, w * 0.75, h * 0.42, s.pot), round(around(0, w * 0.7), [0, h * 0.5], around(0, d * 0.7), 'none', stop), ball(around(0, w * 0.85), [h * 0.36, h * 0.8], around(0, d * 0.85), GREENS[0]), ...range(9).map((i) => ball(around(Math.cos(i * 2.4) * w * 0.33, 0.24), around(h * (0.62 + some(i) * 0.24), 0.22), around(Math.sin(i * 2.4) * d * 0.33, 0.24), ([s.accent, '#fdf6e4'] as const)[i % 2]))],
} satisfies Record<string, Fitting>
export const FITTINGS: Record<string, Fitting> = { ...PLAIN, ...OWN, ...NEW }
/** What is always drawn here: the rest is drawn in furniture.ts for a home that says nothing about its materials. */
export const ALWAYS = new Set([...Object.keys(PLAIN), ...Object.keys(NEW)])
/** In furniture.ts, but of what this home is of. */
const TINTED: Record<string, (s: Style) => Record<string, Tone>> = Object.fromEntries((['vanity', 'pantry', 'uppercorner', 'glasscase', 'nook', 'valance', 'island', 'dishwasher', 'tvstand', 'nightstand', 'coffeemaker', 'steelbin', 'sideboard', 'toolchest', 'ottoman'] as const).map((k) => [k, (s: Style) => ({
  ...(k === 'ottoman' && { 0.1: s.dark, 0.05: s.pillows[1] }), ...(k === 'toolchest' && { '#1f2126': s.accent, '#2b2e34': s.accent, '#26282e': s.wood }), maple: s.joinery, mapleDark: s.dark, mapleLight: s.joinery, stone: s.counter, granite: s.counter, black: s.appliance, steel: s.metal, '#8a5a3a': s.wood, '#5b3a28': s.dark, '#a8714a': s.wood, '#3f7a55': s.sofa, '#d9a441': s.accent, '#c9543c': s.accent, '#53555e': s.curtain, '#2a2b30': s.joinery, '#33353b': s.joinery,
  ...(k === 'steelbin' && { steel: s.appliance }), ...(k === 'tvstand' && { black: '#26272b' }),
})]))
export const tinted = (kind: string, look: number, all: Part[]): Part[] => { const of = TINTED[kind]?.(STYLES[look] ?? STYLES[0]); return look && of ? all.map((p) => (of[String(p.tone)] !== undefined ? { ...p, tone: of[String(p.tone)] } : p)) : all }
/** What comes in the materials of its home. */
export const STYLED = new Set([...Object.keys(FITTINGS), ...Object.keys(TINTED)])
