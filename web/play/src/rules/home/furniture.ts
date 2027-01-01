/**
 * What furniture and gadgets look like, at any size. The scripts say what stands where, how big it is and which way it faces;
 * this file only knows that a toilet has a tank and a sofa has cushions. No drawing library here: the 3D view turns these parts
 * into meshes, and the walk bumps into the ones that `stop` it.
 *
 * Parts are in feet from the middle of the thing's footprint: x to the right along its back, y up from its foot, z out to its front.
 */
import { ON_WHEELS } from '../things/cars'
import type { Beside } from './cabinets'
import { ALWAYS, dropped, FITTINGS, opened, pierced, STYLED, STYLES, sunk, tinted } from './fittings'
import { gardenParts, isBed } from '../things/garden'
import { around, ball, books, box, CLOTH, DARK, folds, handle, legs, oval, range, roll, round, sheet, soft, some, type Span, SPINES, split, stop, WHITE, WOOD } from './joinery'
import { LABWARE } from '../lab/labware'
import type { Point } from './plan'
import type { Around } from './settle'
import { TREATS } from '../things/treats'
import { bowl, vanityTap } from './uses'

/** How much ink is mixed into the paper, or a material of its own; none is only there to bump into. */
/** What something is made of, whatever it belongs to. */
export type Stuff = 'maple' | 'mapleDark' | 'mapleLight' | 'stone' | 'granite' | 'black' | 'steel' | 'white' | 'slate' | 'terracotta'
/** glow: glass that lights up. */
export type Tone = number | 'glow' | 'screen' | 'red' | 'leaf' | 'none' | Stuff | `#${string}` | /** On something, as `tile*0.5:#ffffff`: see stuff() in tints.ts. */ `${string}:#${string}`
export type Part = {
  /** box; soft, a box with its top edges rounded off; round, upright; roll, round and lying along x; ball; side, an outline in z and y, stretched along x; front, one in x and y, stretched along z; flat, one in x and z, stretched upwards */
  form: 'box' | 'soft' | 'flat' | 'round' | 'roll' | 'ball' | 'side' | 'front' | 'mesh'
  x: Span
  y: Span
  z: Span
  tone: Tone
  /** round: how much of its width is left at the foot */
  foot?: number
  side?: Point[]
  /** mesh: its faces, lines drawn on it, and at how many degrees two faces have an edge between them */
  faces?: [x: number, y: number, z: number][][]
  lines?: [x: number, y: number, z: number][][]
  crease?: number
  /** a box too thin for ink, or a mesh with no lines but its own */
  bare?: boolean
  /** goes round when what it belongs to drives */
  wheel?: boolean
  /** a lamp of something that drives, which is lit after dark once somebody is at the wheel; and which of its windows this is */
  lamp?: 'head' | 'tail'
  glass?: 'front' | 'side' | 'back'
  /** degrees around the middle of the thing, clockwise from above */
  turn?: number
  /** goes up and down with the top of a desk */
  lifts?: boolean
  /** in the way of someone walking */
  stop?: boolean
}

/** A dark board with a black bracket near each end. */
const plank = (w: number, d: number): Part[] => [box([-w / 2, w / 2], [0.27, 0.4], [-d / 2, d / 2], '#4a2c26'), ...[-1, 1].flatMap((i) => [box(around(i * w * 0.34, 0.12), [0, 0.27], [-d / 2, -d / 2 + 0.04], '#2b2a2d'), box(around(i * w * 0.34, 0.12), [0.23, 0.27], [-d / 2, d / 2 + 0.02], '#2b2a2d'), box(around(i * w * 0.34, 0.12), [0.23, 0.42], [d / 2, d / 2 + 0.03], '#2b2a2d')])]
const six = (x: number, y: number, r: number): Point[] => range(6).map((m) => [x + Math.cos((m * Math.PI) / 3) * r, y + Math.sin((m * Math.PI) / 3) * r])
/** A rug of patches in dark red, olive, black and sand. */
/** What a rug of patches is made of, and how each of them is in the shade. */
const patches: [Tone, Tone][] = [['#7a1f2e', '#4a1620'], ['#7a1f2e', '#4a1620'], ['#4c5947', '#38402f'], ['#513a26', '#35271c'], ['#2c2826', '#3b322b'], ['#9a8753', '#6b5b38'], ['#8d2434', '#4a1620']]
/** For someone who sits all day: on five casters, with a high back and arms. */
const swivel = (dark: Tone, grey: Tone, pad: Tone = dark) => (w: number, h: number, d: number): Part[] => [
    ...range(5).flatMap((k) => [box([0.05, w * 0.45], [0.18, 0.28], [-0.07, 0.07], dark, { turn: k * 72 }), roll([w * 0.42, w * 0.5], [0, 0.2], [-0.1, 0.1], dark, { turn: k * 72 })]),
    round(around(0, 0.2), [0.28, 1.3], around(0, 0.2), dark),
    soft([-w * 0.42, w * 0.42], [1.3, 1.75], [-d * 0.36, d * 0.46], grey, stop),
    ...[-1, 1].map((i) => soft(i < 0 ? [-w * 0.44, -w * 0.3] : [w * 0.3, w * 0.44], [1.5, 1.88], [-d * 0.3, d * 0.44], dark)),
    { ...box([-w * 0.38, w * 0.38], [1.7, h], [-d * 0.46, -d * 0.3], grey, stop), form: 'front', side: [[-w * 0.3, 1.7], [w * 0.3, 1.7], [w * 0.4, 2.3], [w * 0.38, 3.2], [w * 0.27, h - 0.5], [w * 0.2, h], [-w * 0.2, h], [-w * 0.27, h - 0.5], [-w * 0.38, 3.2], [-w * 0.4, 2.3]] },
    soft([-w * 0.2, w * 0.2], [h - 1, h - 0.45], [-d * 0.3, -d * 0.22], pad),
    soft([-w * 0.22, w * 0.22], [1.95, 2.6], [-d * 0.3, -d * 0.2], pad),
    ...[-1, 1].flatMap((i) => [box(around(i * w * 0.46, 0.12), [1.5, 2.2], around(0, 0.2), dark), soft(around(i * w * 0.46, 0.3), [2.2, 2.34], [-d * 0.22, d * 0.24], dark)]),
  ]
/** What is in the bottles over the bar. */
const LIQUOR: Tone[] = ['#8a4a1c', '#dfe8ea', '#2f5a3a', '#b5702a', '#3a6fa8', '#6b2230', '#c98a2e', '#e8e2cf', '#25302c', '#a63d24', '#7fae9b', '#5a3416']

/** Where the fans of the computer on the wall are, those with light in them and those of its graphics card, and where the card has lights of its own. */
export const PC = {
  fans: (w: number, h: number, d: number) => [
    ...([['#b45cff', 0.79], ['#4aa8ff', 0.5], ['#3fe0a0', 0.21]] as const).map(([color, y]) => ({ x: w * 0.345, y: h * y, z: -d / 2 + 0.31, r: 0.2, color: color as string | null })),
    ...[-0.18, 0.06, 0.3].map((x) => ({ x: x * w, y: h * 0.495, z: -d / 2 + 0.585, r: 0.185, color: null as string | null })),
  ],
  strips: (w: number, h: number, d: number): [x: number, y: number, z: number, lean: number][] => [-0.075, -0.045, -0.015, 0.135, 0.165, 0.195].map((x, i) => [x * w, h * (i < 3 ? 0.42 : 0.575), -d / 2 + 0.54, -0.6]),
}
type Shape = (w: number, h: number, d: number, /** Which of its looks, by its place in LOOKS. */ look?: number, beside?: Beside, as?: Around) => Part[]

/** A board with an arch cut out of its underside; the arch rises by so much. */
const archway = (w: number, [low, high]: Span, z: Span, rise: number): Part => ({
  ...box([-w / 2, w / 2], [low, high], z, WHITE),
  form: 'front',
  side: [[-w / 2, high], [w / 2, high], ...range(13).map((i): Point => [(w / 2) * Math.cos((i * Math.PI) / 12), low + rise * Math.sin((i * Math.PI) / 12)])],
})
const faucet = (z: number, y: number, x = 0, high = 0.75): Part[] => [round(around(x, 0.12), [y, y + high], around(z, 0.12), DARK), box(around(x, 0.09), [y + high - 0.09, y + high], [z, z + 0.5], DARK), box(around(x + 0.25, 0.16), [y, y + 0.2], around(z, 0.1), DARK)]
/** A flat disc on a front. */
const disc = (x: number, y: number, r: number, z: number, tone: Tone): Part => ({ ...box([x - r, x + r], [y - r, y + r], [z, z + 0.05], tone), form: 'front', side: range(16).map((i): Point => [x + r * Math.cos((i * Math.PI) / 8), y + r * Math.sin((i * Math.PI) / 8)]) })
const knob = (x: number, y: number, z: number) => ball(around(x, 0.11), around(y, 0.11), [z, z + 0.11], 'steel')
/** The outline of a panel whose top is a shallow arch. */
const arched = ([x0, x1]: Span, [y0, y1]: Span, rise: number): Point[] => [[x0, y0], [x1, y0], ...range(7).map((i): Point => [x1 - ((x1 - x0) * i) / 6, y1 - rise + rise * Math.sin((i * Math.PI) / 6)])]
/** A cupboard door of maple with a raised panel, arched if it is high enough. knobAt: -1 or 1 for its side, up or down the door. */
export const mapleDoor = (x: Span, y: Span, z: number, knobAt?: [side: -1 | 1, low: boolean]): Part[] => {
  const [w, h] = [x[1] - x[0], y[1] - y[0]]
  const rise = h > 1.1 ? Math.min(0.2, w * 0.16) : 0
  const m = Math.min(0.2, w * 0.17, h * 0.24)
  const inner = (by: number, z0: number, thick: number, tone: Tone): Part => ({ ...box([x[0] + by, x[1] - by], [y[0] + by, y[1] - by], [z0, z0 + thick], tone), form: 'front', side: arched([x[0] + by, x[1] - by], [y[0] + by, y[1] - by], rise) })
  return [
    box(x, y, [z, z + 0.05], 'maple'),
    inner(m, z + 0.05, 0.006, 'mapleDark'),
    inner(m + 0.06, z + 0.05, 0.03, 'mapleLight'),
    ...(knobAt ? [knob(knobAt[0] < 0 ? x[0] + 0.1 : x[1] - 0.1, knobAt[1] ? y[0] + 0.2 : y[1] - 0.2, z + 0.05)] : []),
  ]
}
/** A drawer with a cup to pull it by. */
export const mapleDrawer = (x: Span, y: Span, z: number): Part[] => [...mapleDoor(x, y, z), box(around((x[0] + x[1]) / 2, 0.3), around((y[0] + y[1]) / 2, 0.1), [z + 0.08, z + 0.17], 'steel')]
/** The same doors in dark, knotty alder. */
const ALDER = { maple: '#7a5439', mapleDark: '#523420', mapleLight: '#8b6245' } as const
/** A row of doors, in pairs that meet at their knobs. */
const mapleDoors = (w: number, y: Span, z: number, low: boolean, each = 1.3) => {
  const all = split([-w / 2 + 0.03, w / 2 - 0.03], Math.max(1, Math.round(w / each)), 0.05)
  return all.flatMap((x, i) => mapleDoor(x, y, z, [i % 2 ? -1 : 1, low]))
}
/** How crown molding steps out as it goes up: how far, and how much under the top. */
const STEPS: Point[] = [[-0.02, -0.36], [0.03, -0.36], [0.03, -0.17], [0.12, -0.15], [0.12, -0.09], [0.21, -0.06], [0.21, 0], [-0.02, 0]]
type Corners = [x: number, y: number, z: number][]
/**
 * Crown molding around the front of a cabinet, over a row of small teeth. front: from its left end to its right one, for who stands
 * before it. Where nothing hangs beside it, or only something lower, it goes back to the wall; it ends at what is higher, and
 * meets what is just as high in a clean corner.
 */
function crown(front: Point[], ends: [left: Point, right: Point], top: number, deep: number, beside: Beside = [null, null], faces?: [left: Point, right: Point], teeth = true): Part[] {
  const unit = ([x, z]: Point): Point => { const l = Math.hypot(x, z) || 1; return [x / l, z / l] }
  const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1]
  const miter = (a: Point, b: Point): Point => { const k = 1 + dot(a, b); return [(a[0] + b[0]) / k, (a[1] + b[1]) / k] }
  const back = beside.map((s) => !s || s.top < top - 0.05 || s.deep < deep - 0.1)
  const path = [...(back[0] ? [ends[0]] : []), ...front, ...(back[1] ? [ends[1]] : [])]
  const normal = path.slice(1).map((p, i) => { const [x, z] = unit([p[0] - path[i][0], p[1] - path[i][1]]); return [-z, x] as Point })
  const last = path.length - 1
  const out = path.map((p, i): Point => {
    const k = i ? 1 : 0
    if (i && i < last) return miter(normal[i - 1], normal[i])
    const n = i ? normal[last - 1] : normal[0]
    if (back[k]) return n
    const [side, own] = [beside[k]!, faces?.[k] ?? n]
    if (side.top > top + 0.05) { const f = unit([p[0] - ends[k][0], p[1] - ends[k][1]]); const c = Math.max(0.3, dot(own, f)); return [f[0] / c, f[1] / c] }
    const [c, s] = [Math.cos((side.bend * Math.PI) / 180), Math.sin((side.bend * Math.PI) / 180) * (k ? -1 : 1)]
    return miter(own, [own[0] * c + own[1] * s, own[1] * c - own[0] * s])
  })
  const at = (i: number, [far, y]: Point): Corners[number] => [path[i][0] + out[i][0] * far, top + y, path[i][1] + out[i][1] * far]
  const [xs, zs] = [0, 1].map((k) => path.map((p) => p[k]))
  const mesh = (all: Corners[], tone: Tone): Part => ({ ...box([Math.min(...xs), Math.max(...xs)], [top - 0.36, top], [Math.min(...zs), Math.max(...zs)], tone), form: 'mesh', faces: all, crease: 24 })
  const rows = path.slice(1).flatMap((p, i) => {
    const long = Math.hypot(p[0] - path[i][0], p[1] - path[i][1])
    const n = Math.round(long / 0.2)
    if (!teeth || long < 0.3) return []
    const [[nx, nz], [tx, tz]] = [normal[i], unit([p[0] - path[i][0], p[1] - path[i][1]])]
    return range(n).flatMap((j): Corners[] => {
      const u = ((j + 0.5) * long) / n
      const q = (a: number, b: number, y: number): Corners[number] => [path[i][0] + tx * (u + a) + nx * b, top + y, path[i][1] + tz * (u + a) + nz * b]
      const [a, b, y0, y1] = [0.05, 0.085, -0.26, -0.18]
      return [[q(-a, b, y0), q(a, b, y0), q(a, b, y1), q(-a, b, y1)], [q(-a, 0, y0), q(-a, b, y0), q(-a, b, y1), q(-a, 0, y1)], [q(a, b, y0), q(a, 0, y0), q(a, 0, y1), q(a, b, y1)], [q(-a, 0, y0), q(a, 0, y0), q(a, b, y0), q(-a, b, y0)]]
    })
  })
  return [
    mesh(path.slice(1).flatMap((_, i) => STEPS.slice(1).map((s, j): Corners => [at(i, STEPS[j]), at(i + 1, STEPS[j]), at(i + 1, s), at(i, s)])), 'maple'),
    ...(rows.length ? [mesh(rows, 'mapleDark')] : []),
  ]
}
/** The same for one with a straight front. */
const cornice = (w: number, top: number, d: number, beside?: Beside, teeth = true) => crown([[-w / 2, d / 2], [w / 2, d / 2]], [[-w / 2, -d / 2], [w / 2, -d / 2]], top, d, beside, undefined, teeth)
const cabinet: Shape = (w, h, d) => {
  const n = Math.max(1, Math.round(w / 1.4))
  const all = split([-w / 2 + 0.03, w / 2 - 0.03], n, 0.05)
  return [
    box([-w / 2 + 0.03, w / 2 - 0.03], [0, 0.3], [-d / 2, d / 2 - 0.25], 'black'),
    box([-w / 2, w / 2], [0.3, h - 0.13], [-d / 2, d / 2 - 0.1], 'maple', stop),
    box([-w / 2, w / 2], [h - 0.13, h], [-d / 2, d / 2], 'stone', stop),
    ...all.flatMap((x, i) => [...mapleDrawer(x, [h - 0.72, h - 0.18], d / 2 - 0.1), ...mapleDoor(x, [0.35, h - 0.78], d / 2 - 0.1, [i % 2 ? -1 : 1, false])]),
  ]
}
const tank = (w: number, h: number, d: number): Part[] => [box([-w / 2, w / 2], [h * 0.5, h - 0.1], [-d / 2, -d / 2 + 0.68], WHITE), soft([-w / 2 - 0.04, w / 2 + 0.04], [h - 0.1, h], [-d / 2, -d / 2 + 0.74], WHITE), box([-w / 2 + 0.12, -w / 2 + 0.4], [h - 0.35, h - 0.28], [-d / 2 + 0.68, -d / 2 + 0.76], DARK)]
const slab = (w: number, h: number, d: number): Part[] => [box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], WHITE, stop)]

const SHAPES: Record<string, Shape> = {
  ...LABWARE,
  ...TREATS,
  // ---------- seats and beds ----------
  /** Bent black iron with a board of wood to lean on and a round of stone in its back, and leaves on the seat. */
  bistro(w, h, d) {
    const [iron, wood, z] = ['#33302f', '#a8662f', -d / 2 + 0.06] as const
    const seat = 1.5
    const top = (y: number): Point[] => range(9).map((i): Point => [((i / 8) * 2 - 1) * (w / 2 + 0.03), y + 0.1 * (1 - ((i / 4) - 1) ** 2)])
    return [
      ...legs(w, d, seat, 0.09, iron, 0.03), soft([-w / 2, w / 2], [seat, seat + 0.17], [-d / 2, d / 2], '#2b2b30', stop),
      ...range(3).flatMap((i) => range(4).map((k) => box(around((i - 1) * 0.42 + (k % 2) * 0.12, 0.05), [seat + 0.17, seat + 0.175], around((k - 1.5) * 0.3, 0.26), '#e6e3da', { bare: true, turn: k % 2 ? 50 : -50 }))),
      ...[-1, 1].flatMap((i) => [box(around(i * (w / 2 - 0.05), 0.09), [seat, h - 0.3], around(z, 0.09), iron), box(around(i * 0.33, 0.05), [seat + 0.1, h - 0.3], around(z, 0.05), iron), box(i < 0 ? [-0.33, -0.2] : [0.2, 0.33], around(h - 0.85, 0.05), around(z, 0.05), iron)]),
      sheet(oval(0, h - 0.85, 0.21, 0.27), [z - 0.04, z + 0.04], iron), sheet(oval(0, h - 0.85, 0.16, 0.22), [z - 0.05, z + 0.05], '#b8aa9a'),
      { ...box([-w / 2, w / 2], [h - 0.36, h], [z - 0.05, z + 0.05], wood), form: 'front', side: [...top(h - 0.1), ...top(h - 0.4).reverse()] },
    ]
  },
  /** A long table, nearly black, with a checkered cloth down its middle. */
  longtable(w, h, d) {
    const along = d > w
    const [long, wide] = along ? [d, w] : [w, d]
    const put = (u: Span, y: Span, v: Span, tone: Tone, more: Partial<Part> = {}) => (along ? box(v, y, u, tone, more) : box(u, y, v, tone, more))
    const cell = 0.25
    const n = Math.floor((long - 1.4) / cell)
    return [
      put([-long / 2, long / 2], [h - 0.14, h], [-wide / 2, wide / 2], '#2c2926', stop), put([-long / 2 + 0.25, long / 2 - 0.25], [h - 0.45, h - 0.14], [-wide / 2 + 0.25, wide / 2 - 0.25], '#25221f'),
      ...[-1, 1].flatMap((i) => [-1, 1].map((k) => put(around(i * (long / 2 - 0.32), 0.3), [0, h - 0.14], around(k * (wide / 2 - 0.3), 0.3), '#25221f', stop))),
      put([(-n * cell) / 2, (n * cell) / 2], [h, h + 0.012], [-0.5, 0.5], '#77767a'),
      ...range(n).flatMap((i) => range(4).filter((k) => (i + k) % 2 === 0).map((k) => put([(-n * cell) / 2 + i * cell, (-n * cell) / 2 + (i + 1) * cell], [h + 0.012, h + 0.018], [-0.5 + k * cell, -0.25 + k * cell], i % 2 ? '#f1efe9' : '#232326', { bare: true }))),
    ]
  },
  /** A bar stool of bent metal, with arms that come around from a padded back. */
  stool(w, h, d) {
    const [metal, pad, cloth] = ['#55565c', '#6d6660', '#c9c0ae'] as const
    const top = 2.45
    const hoop = range(9).map((i): Point => [Math.cos(Math.PI + (i * Math.PI) / 8) * (w / 2 - 0.02), Math.sin(Math.PI + (i * Math.PI) / 8) * (d / 2 - 0.02)])
    return [
      ...legs(w, d, top - 0.3, 0.1, metal, 0.05),
      ...[-1, 1].flatMap((k) => [box([-w / 2 + 0.1, w / 2 - 0.1], [0.75, 0.82], around(k * (d / 2 - 0.1), 0.07), metal), box(around(k * (w / 2 - 0.1), 0.07), [0.75, 0.82], [-d / 2 + 0.1, d / 2 - 0.1], metal)]),
      round([-w / 2 + 0.05, w / 2 - 0.05], [top - 0.3, top - 0.2], [-d / 2 + 0.05, d / 2 - 0.05], metal),
      round([-w / 2, w / 2], [top - 0.2, top], [-d / 2, d / 2], cloth, stop),
      ...range(5).map((i) => round(around(Math.cos(i * 1.26) * w * 0.27, 0.2), [top, top + 0.006], around(Math.sin(i * 1.26) * d * 0.27, 0.13), '#3b3a3f')),
      // the arms: a hoop open to the front
      ...hoop.slice(1).map(([x, z], i): Part => {
        const [a, b] = [hoop[i], [x, z] as Point]
        const t = 0.045
        const [nx, nz] = [Math.cos(Math.PI + ((i + 0.5) * Math.PI) / 8) * t, Math.sin(Math.PI + ((i + 0.5) * Math.PI) / 8) * t]
        return { ...box([-w / 2, w / 2], [h - 0.42, h - 0.33], [-d / 2, d / 2], metal), form: 'flat', side: [[a[0] - nx, a[1] - nz], [b[0] - nx, b[1] - nz], [b[0] + nx, b[1] + nz], [a[0] + nx, a[1] + nz]] }
      }),
      ...[-1, 1].flatMap((i) => [box(around(i * (w / 2 - 0.05), 0.09), [h - 0.42, h - 0.33], [0, d * 0.32], metal), ...[0.02, 0.16, 0.3].map((z) => box(around(i * (w / 2 - 0.06), 0.045), [top - 0.1, h - 0.4], around(z * d, 0.045), metal))]),
      soft(around(0, w * 0.62), [h - 0.52, h], [-d / 2 - 0.02, -d / 2 + 0.13], pad),
    ]
  },
  gamer: swivel('#2f3137', '#474a52'),
  greenchair: swivel('#eceae0', '#8d9a72', '#25262b'),
  ottoman: (w, h, d) => [...legs(w, d, 0.25), box([-w / 2, w / 2], [0.25, h - 0.4], [-d / 2, d / 2], CLOTH, stop), ...split([-w / 2, w / 2], Math.max(1, Math.round(w / 2.4))).map((x) => soft(x, [h - 0.4, h], [-d / 2, d / 2], 0.05, stop))],
  cabinet,
  counter: (w, h, d) => cabinet(w, h, d),
  partition: slab,
  hottub: (w, h, d) => [
    ...[-1, 1].flatMap((k) => [box([-w / 2, w / 2], [0, h - 0.12], around(k * (d / 2 - 0.2), 0.4), WOOD, stop), box(around(k * (w / 2 - 0.2), 0.4), [0, h - 0.12], [-d / 2 + 0.4, d / 2 - 0.4], WOOD, stop)]),
    ...[-1, 1].flatMap((k) => [box([-w / 2 - 0.08, w / 2 + 0.08], [h - 0.12, h], around(k * (d / 2 - 0.35), 0.86), CLOTH), box(around(k * (w / 2 - 0.35), 0.86), [h - 0.12, h], [-d / 2 + 0.78, d / 2 - 0.78], CLOTH)]),
    box([-w / 2 + 0.4, w / 2 - 0.4], [h - 0.55, h - 0.5], [-d / 2 + 0.4, d / 2 - 0.4], '#7fcbe0', stop),
    ...[-1, 1].flatMap((i) => [-1, 1].map((k) => round(around(i * (w / 2 - 0.75), 0.5), [h, h + 0.08], around(k * (d / 2 - 0.75), 0.5), DARK))),
  ],
  // a high one is a garden seat of white iron, with a cushion between two arms
  bench: (w, h, d) => h > 2 ? [
    ...[-1, 1].flatMap((i) => [...[-1, 1].map((k) => box(around(i * (w / 2 - 0.06), 0.11), [0, h], around(k * (d / 2 - 0.06), 0.11), WHITE, { stop: true, bare: true })), box(around(i * (w / 2 - 0.06), 0.13), [h - 0.1, h], [-d / 2, d / 2], WHITE, { bare: true }), box(around(i * (w / 2 - 0.06), 0.07), [0.28, 0.36], [-d / 2, d / 2], WHITE, { bare: true })]),
    box([-w / 2, w / 2], [1.24, 1.36], [-d / 2, d / 2], WHITE, stop), soft([-w / 2 + 0.14, w / 2 - 0.14], [1.36, 1.62], [-d / 2 + 0.06, d / 2 - 0.02], CLOTH),
    ...[1.75, 2.08].map((y) => box([-w / 2, w / 2], [y, y + 0.07], [-d / 2, -d / 2 + 0.07], WHITE, { bare: true })),
  ] : [...legs(w, d, h - 0.15, 0.25), ...split([-d / 2, d / 2], 4, 0.06).map((z) => box([-w / 2, w / 2], [h - 0.15, h], z, WOOD, stop))],
  // ---------- tables and storage ----------
  shelves(w, h, d) {
    const [up, down] = [Math.max(1, Math.round(w / 2.6)), Math.max(2, Math.round(h / 1.25))]
    return [
      ...range(up + 1).map((i) => box(around(-w / 2 + 0.05 + ((w - 0.1) * i) / up, 0.1), [0, h], [-d / 2, d / 2], WOOD, stop)),
      ...range(down + 1).map((i) => box([-w / 2 + 0.1, w / 2 - 0.1], [0.26 + ((h - 0.36) * i) / down, 0.36 + ((h - 0.36) * i) / down], [-d / 2, d / 2], WOOD)),
      box([-w / 2 + 0.1, w / 2 - 0.1], [0, h], [-d / 2, -d / 2 + 0.05], CLOTH, stop),
      box([-w / 2, w / 2], [h - 0.1, h], [-d / 2, d / 2], WOOD, stop),
    ]
  },
  /** Cupboards built into a wall, floor to top: a tall pair of panels with a short door over it, three across. */
  builtin: (w, h, d) => [
    box([-w / 2, w / 2], [0, h - 0.4], [-d / 2, d / 2 - 0.1], ALDER.maple, stop),
    ...split([-w / 2 + 0.1, w / 2 - 0.1], Math.max(1, Math.round(w / 1.8)), 0.05)
      .flatMap((x, i) => [...mapleDoor(x, [0.35, h * 0.64], d / 2 - 0.1, [i % 2 ? -1 : 1, false]), ...mapleDoor(x, [h * 0.65, h - 0.45], d / 2 - 0.1, [i % 2 ? -1 : 1, true])])
      .map((p) => ({ ...p, tone: ALDER[p.tone as keyof typeof ALDER] ?? p.tone })),
    box([-w / 2 - 0.05, w / 2 + 0.05], [h - 0.4, h - 0.2], [-d / 2, d / 2 + 0.02], ALDER.mapleLight),
    box([-w / 2 - 0.14, w / 2 + 0.14], [h - 0.2, h], [-d / 2, d / 2 + 0.14], ALDER.mapleDark),
  ],
  /** An open face of black iron: two rings, twelve bars for the hours, and hands that stay at ten past ten. */
  wallclock(w, h, d) {
    const [r, z]: [number, Span] = [w / 2, [-d / 2, d / 2]]
    const spoke = (a: number, from: number, to: number, thick: number, tone: Tone): Part => {
      const at = (far: number, k: number): Point => [Math.sin(a) * far + Math.cos(a) * k, h / 2 + Math.cos(a) * far - Math.sin(a) * k]
      return { ...box([-r, r], [0, h], z, tone), form: 'front', side: [at(from, -thick), at(to, -thick), at(to, thick), at(from, thick)] }
    }
    const ring = (a: number, b: number) => range(24).map((i): Part => { const p = (k: number, far: number): Point => [Math.sin((k * Math.PI) / 12) * far, h / 2 + Math.cos((k * Math.PI) / 12) * far]; return { ...box([-r, r], [0, h], z, '#25262b'), form: 'mesh', crease: 180, faces: [[p(i, a), p(i, b), p(i + 1, b), p(i + 1, a)].map(([x, y]): [number, number, number] => [x, y, z[1]])] } })
    return [...ring(r * 0.88, r), ...ring(r * 0.5, r * 0.58), ...range(12).map((i) => spoke((i * Math.PI) / 6, r * 0.56, r * 0.9, i % 3 ? 0.018 : 0.034, '#25262b')), spoke(-1.05, 0, r * 0.4, 0.014, '#25262b'), spoke(1.05, 0, r * 0.62, 0.01, '#25262b')]
  },
  pantry: (w, h, d, _, beside) => [
    box([-w / 2, w / 2], [0, h], [-d / 2, d / 2 - 0.1], 'maple', stop),
    ...mapleDoors(w, [0.35, h * 0.6], d / 2 - 0.1, false),
    ...mapleDoors(w, [h * 0.61, h - 0.4], d / 2 - 0.1, true),
    ...cornice(w, h, d, beside),
  ],
  /** On turned legs, with beaded boards for its sides and a dark top with cut corners. It isn't fixed to anything. */
  /** A kitchen counter of one's own. In the house it is drawn by what is around it (scene/homes/model.ts). */
  worktop: (w, h, d) => cabinet(w, h, d),
  island(w, h, d) {
    const [u, v] = [w / 2, d / 2]
    const cut = 0.36
    const top: Point[] = [[-u + cut, -v], [u - cut, -v], [u - cut, -v + 0.14], [u - 0.12, -v + 0.14], [u, -v + cut], [u, v - cut], [u - 0.12, v - 0.14], [u - cut, v - 0.14], [u - cut, v], [-u + cut, v], [-u + cut, v - 0.14], [-u + 0.12, v - 0.14], [-u, v - cut], [-u, -v + cut], [-u + 0.12, -v + 0.14], [-u + cut, -v + 0.14]]
    const beads = (long: number) => Math.max(3, Math.round(long / 0.17))
    return [
      box([-u + 0.5, u - 0.5], [0.25, h - 0.14], [-v + 0.5, v - 0.5], 'maple', stop),
      ...[-1, 1].flatMap((i) => [
        ...split([-v + 0.52, v - 0.52], beads(d), 0.03).map((z) => box(i < 0 ? [-u + 0.47, -u + 0.5] : [u - 0.5, u - 0.47], [0.35, h - 0.3], z, 'mapleLight')),
        ...split([-u + 0.52, u - 0.52], beads(w), 0.03).map((x) => box(x, [0.35, h - 0.3], i < 0 ? [-v + 0.47, -v + 0.5] : [v - 0.5, v - 0.47], 'mapleLight')),
      ]),
      box([-u + 0.42, u - 0.42], [0.12, 0.35], [-v + 0.42, v - 0.42], 'maple', stop),
      ...[-1, 1].flatMap((i) => [-1, 1].flatMap((k): Part[] => {
        const [x, z] = [i * (u - 0.36), k * (v - 0.36)]
        const turned = (from: number, to: number, wide: number, foot = 1): Part => ({ ...round(around(x, wide), [from, to], around(z, wide), 'maple'), foot })
        return [box(around(x, 0.36), [0, 0.5], around(z, 0.36), 'maple', stop), turned(0.5, 0.62, 0.34), turned(0.62, 1.05, 0.38, 0.55), turned(1.05, h - 1.15, 0.24, 1.55), turned(h - 1.15, h - 1.02, 0.34), box(around(x, 0.38), [h - 1.02, h - 0.14], around(z, 0.38), 'maple')]
      })),
      { ...box([-u, u], [h - 0.14, h], [-v, v], 'granite', stop), form: 'flat', side: top },
    ]
  },
  // ---------- kitchen and laundry ----------
  uppers: (w, h, d, _, beside) => [
    box([-w / 2, w / 2], [0, h - 0.1], [-d / 2, d / 2 - 0.08], 'maple', stop),
    box([-w / 2, w / 2], [-0.07, 0.02], [-d / 2, d / 2 - 0.02], 'mapleDark'),
    ...mapleDoors(w, [0.05, h - 0.4], d / 2 - 0.08, true),
    ...cornice(w, h, d, beside, h > 2.6),
  ],
  /** One that fills a corner, with a door across it. */
  uppercorner(w, h, d, _, beside) {
    const [u, v, side] = [w / 2, d / 2, Math.min(w, d) / 2]
    const front: [Point, Point] = [[-u + side, v], [u, -v + side]]
    const wide = Math.hypot(front[1][0] - front[0][0], front[1][1] - front[0][1])
    const shape = (by: number): Point[] => [[-u, -v], [u, -v], [u, -v + side - by], [-u + side - by, v], [-u, v]]
    // its front looks along the diagonal, right out of the middle
    const z = (Math.min(w, d) / 2) * Math.SQRT1_2
    const across = (p: Part): Part => ({ ...p, turn: -45 })
    return [
      { ...box([-u, u], [0, h - 0.1], [-v, v], 'maple'), form: 'flat', side: shape(0.08) },
      { ...box([-u, u], [-0.07, 0.02], [-v, v], 'mapleDark'), form: 'flat', side: shape(0.02) },
      // only to bump into
      box([-u, u], [0, h], [-v, -v + side], 'none', stop), box([-u, -u + side], [0, h], [-v, v], 'none', stop),
      ...mapleDoor([-wide / 2 + 0.1, wide / 2 - 0.1], [0.05, h - 0.42], z - 0.056, [1, true]).map(across),
      ...crown(front, [[-u, v], [u, -v]], h, side, beside),
    ]
  },
  glasscase: (w, h, d, _, beside) => [
    box([-w / 2, w / 2], [0, h], [-d / 2, d / 2 - 0.06], 'maple', stop),
    ...split([-w / 2 + 0.08, w / 2 - 0.08], 2, 0.06).flatMap((x) => split([0.14, h - 0.45], 4, 0.06).map((y) => box(x, y, [d / 2 - 0.06, d / 2 - 0.04], 'screen'))),
    ...cornice(w, h, d, beside),
  ],
  /** A microwave over the range, in a surround of maple columns with a plant in the arched niche above it. */
  hood: (w, h, d, _, beside) => [
    ...[-1, 1].flatMap((i) => [
      box(around(i * (w / 2 - 0.13), 0.26), [-0.25, h - 0.3], [-d / 2, d / 2], 'maple', stop),
      ...[-0.07, 0, 0.07].map((k) => box(around(i * (w / 2 - 0.13) + k, 0.03), [0.1, h - 1.2], [d / 2, d / 2 + 0.025], 'mapleDark')),
      ...[-0.1, 1.62].map((y) => box(around(i * (w / 2 - 0.13), 0.25), [y - 0.12, y + 0.12], [d / 2, d / 2 + 0.05], 'mapleLight')),
    ]),
    box([-w / 2 + 0.26, w / 2 - 0.26], [0.1, 1.5], [-d / 2, d / 2 - 0.02], 'black', stop),
    box([-w / 2 + 0.36, w / 2 - 0.72], [0.45, 1.4], [d / 2 - 0.02, d / 2], 'screen'),
    box([-w / 2 + 0.36, w / 2 - 0.72], [0.16, 0.38], [d / 2 - 0.02, d / 2], 'steel'),
    box(around(w / 2 - 0.44, 0.07), [0.4, 1.4], [d / 2, d / 2 + 0.12], 'steel'),
    box([-w / 2 + 0.26, w / 2 - 0.26], [1.5, h], [-d / 2, -d / 2 + 0.1], 'black', stop),
    ...range(7).map((i) => ball(around((i - 3) * w * 0.1, 0.42), around(1.75 + (i % 3) * 0.16, 0.36), around(d * 0.12, 0.4), 'leaf')),
    { ...archway(w - 0.52, [1.55, h - 0.3], [d / 2 - 0.22, d / 2 - 0.02], 1.15), tone: 'maple' },
    box(around(0, 0.24), [h - 0.78, h - 0.3], [d / 2 - 0.02, d / 2 + 0.05], 'mapleLight'),
    ...cornice(w, h, d, beside),
  ],
  /** The arched surround over the kitchen window. */
  valance: (w, h, d, _, beside) => [
    ...[-1, 1].flatMap((i) => [
      box(around(i * (w / 2 - 0.15), 0.3), [0, h - 0.3], [-d / 2, d / 2], 'maple', stop),
      ...[-0.07, 0, 0.07].map((k) => box(around(i * (w / 2 - 0.15) + k, 0.03), [0.25, h - 0.7], [d / 2, d / 2 + 0.025], 'mapleDark')),
      ...[0.12, h - 0.55].map((y) => box(around(i * (w / 2 - 0.15), 0.27), [y - 0.12, y + 0.12], [d / 2, d / 2 + 0.05], 'mapleLight')),
    ]),
    { ...archway(w - 0.6, [h - 1.6, h - 0.3], [d / 2 - 0.2, d / 2 - 0.05], 0.7), tone: 'maple' },
    box(around(0, 0.34), [h - 0.95, h - 0.3], [d / 2 - 0.05, d / 2 + 0.03], 'mapleLight'),
    ...cornice(w, h, d, beside),
    // the blind, half drawn
    ...range(9).map((i) => box([-w / 2 + 0.5, w / 2 - 0.5], [h - 0.6 - i * 0.12, h - 0.55 - i * 0.12], [-d / 2 + 0.05, -d / 2 + 0.2], 'white')),
  ],
  /** Open shelves at the end of a row: they are fixed to the side of the last cabinet, and round off toward the wall. */
  nook(w, h, d, _, beside) {
    // on its left, unless there is only one on its right
    const k = beside?.[1] && !beside[0] ? -1 : 1
    const curve = (by: number): Point[] => [[-w / 2, d / 2 - by], ...range(9).map((i): Point => { const a = (i * Math.PI) / 16; return [-w / 2 + w * 0.3 + (w * 0.7 - by) * Math.sin(a), -d / 2 + (d - by) * Math.cos(a)] })]
    const board = (y: Span, tone: Tone, by = 0): Part => { const all: Point[] = [[-w / 2, -d / 2], ...curve(by).reverse().map((p): Point => p)]; return { ...box([-w / 2, w / 2], y, [-d / 2, d / 2], tone, stop), form: 'flat', side: k > 0 ? all : all.map(([x, z]): Point => [-x, z]).reverse() } }
    const foot = (i: number) => ((h - 0.42) * i) / 4
    const front = k > 0 ? curve(0.02) : curve(0.02).map(([x, z]): Point => [-x, z]).reverse()
    const ends: [Point, Point] = [[-w / 2, -d / 2], [w / 2, -d / 2]]
    return [
      ...range(4).map((i) => board([foot(i), foot(i) + 0.09], 'mapleLight')), board([h - 0.42, h - 0.02], 'maple', 0.02),
      ...range(3).flatMap((i) => [[-0.28, -0.22], [0.02, -0.25], [-0.27, 0.12]].map(([x, z], n) => round(around(k * x * w, 0.2), [foot(i) + 0.09, foot(i) + 0.42 + (n % 2) * 0.08], around(z * d, 0.2), WHITE, { foot: 0.7 }))),
      ball(around(-k * 0.2 * w, 0.24), [foot(3) + 0.09, foot(3) + 0.36], around(-0.1, 0.24), 'black'),
      ...crown(front, ends, h, d, beside, [[0, 1], [0, 1]]),
    ]
  },
  /** A wall of boards with a bead between them. */
  beadwall: (w, h, d) => [box([-w / 2, w / 2], [0, h], [-d / 2, d / 2 - 0.02], 'maple', stop), ...split([-w / 2, w / 2], Math.round(w / 0.3), 0.04).map((x) => box(x, [0.3, h], [d / 2 - 0.02, d / 2], 'mapleLight', { bare: true })), box([-w / 2, w / 2], [0, 0.3], [d / 2 - 0.02, d / 2 + 0.03], 'maple')],
  /** A shelf on two brackets with a row of bottles. */
  barshelf(w, h, d) {
    const top = h - 0.95
    return [
      box([-w / 2, w / 2], [top - 0.12, top], [-d / 2, d / 2], WOOD, stop),
      ...[-0.28, 0.28].map((k) => box(around(k * w, 0.22), [0, top - 0.12], [-d / 2, -d / 2 + 0.3], WOOD)),
      ...range(12).flatMap((i) => [round(around(-w / 2 + 0.35 + (i * (w - 0.7)) / 11, 0.24), [top, top + 0.55 + (i % 3) * 0.08], around(-0.02, 0.24), LIQUOR[i % LIQUOR.length]), round(around(-w / 2 + 0.35 + (i * (w - 0.7)) / 11, 0.09), [top + 0.5, top + 0.8 + (i % 3) * 0.06], around(-0.02, 0.09), i % 4 ? DARK : 'red')]),
    ]
  },
  sink: (w, h, d, _, __, as) => (h < 1.5 ? dropped(STYLES[0], w, h, d, as) : sunk(STYLES[0], w, h, d, cabinet(w, h, d), as)),
  /** A gooseneck. */
  faucet: (_, h, d) => [round(around(0, 0.2), [0, 0.1], around(-d / 2 + 0.1, 0.2), 'steel'), round(around(0, 0.1), [0, h], around(-d / 2 + 0.1, 0.1), 'steel'), ...range(6).map((i) => box(around(0, 0.09), around(h + Math.sin((i * Math.PI) / 5) * 0.16, 0.12), around(-d / 2 + 0.1 + (i * (d - 0.25)) / 5, 0.16), 'steel')), box(around(0, 0.11), [h - 0.4, h], around(d / 2 - 0.15, 0.11), 'steel'), box([0.05, 0.32], [0.14, 0.2], around(-d / 2 + 0.1, 0.07), 'steel')],
  range: (w, h, d) => [
    box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], 'black', stop),
    box([-w / 2 + 0.05, w / 2 - 0.05], [h, h + 0.02], [-d / 2 + 0.05, d / 2 - 0.05], 'screen'),
    box([-w / 2, w / 2], [h, h + 0.12], [-d / 2, -d / 2 + 0.2], 'black'),
    ...[[-1, -1, 0.55], [1, -1, 0.75], [-1, 1, 0.75], [1, 1, 0.55]].map(([i, k, r]) => round(around(i * w * 0.24, r), [h + 0.02, h + 0.028], around(k * d * 0.2 + 0.05, r), 'granite')),
    box([-w / 2 + 0.25, w / 2 - 0.25], [1.05, h - 0.95], [d / 2, d / 2 + 0.03], 'screen'),
    box(around(0, w - 0.35), around(h - 0.72, 0.08), [d / 2 + 0.06, d / 2 + 0.16], 'steel'),
    ...range(5).map((i) => box(around((i - 2) * w * 0.17, 0.15), [h - 0.42, h - 0.27], [d / 2, d / 2 + 0.1], 'steel')),
    box([-w / 2 + 0.05, w / 2 - 0.05], [0.15, 0.72], [d / 2, d / 2 + 0.03], 'granite'),
  ],
  /** Two doors over two drawers, with the menu for the week on one of them and ice in the other. */
  fridge: (w, h, d) => [
    box([-w / 2, w / 2], [0.1, h], [-d / 2, d / 2 - 0.2], 'black', stop),
    ...split([-w / 2, w / 2], 2, 0.05).map((x) => box(x, [2.35, h], [d / 2 - 0.2, d / 2], 'granite', stop)),
    ...split([0.15, 2.3], 2, 0.05).map((y) => box([-w / 2, w / 2], y, [d / 2 - 0.2, d / 2], 'granite', stop)),
    ...[-0.12, 0.12].map((x) => box(around(x, 0.09), [2.9, h - 0.5], [d / 2 + 0.05, d / 2 + 0.16], 'steel')),
    ...[1.1, 2.12].map((y) => box(around(0, w * 0.86), around(y, 0.09), [d / 2 + 0.05, d / 2 + 0.16], 'steel')),
    box([-w / 2 + 0.2, -w / 2 + 1.05], [3.95, h - 0.2], [d / 2, d / 2 + 0.02], 'white'),
    ...range(7).map((i) => box([-w / 2 + 0.26, -w / 2 + 0.99], [4.02 + i * 0.2, 4.03 + i * 0.2], [d / 2 + 0.02, d / 2 + 0.026], 'black')),
    box([-w / 2 + 0.3, -w / 2 + 1], [2.6, 3.75], [d / 2, d / 2 + 0.01], 'screen'),
    box([w / 2 - 0.42, w / 2 - 0.12], [4.05, 5], [d / 2, d / 2 + 0.02], 'white'),
    box([w / 2 - 0.85, w / 2 - 0.5], [4.6, 4.8], [d / 2, d / 2 + 0.02], 'terracotta'),
  ],
  dishwasher: (w, h, d) => [
    box([-w / 2 + 0.03, w / 2 - 0.03], [0, 0.32], [-d / 2, d / 2 - 0.1], 'black'),
    box([-w / 2 + 0.03, w / 2 - 0.03], [0.35, h - 0.42], [-d / 2, d / 2], 'black', stop),
    box([-w / 2 + 0.03, w / 2 - 0.03], [h - 0.38, h], [-d / 2, d / 2 + 0.03], 'black', stop),
    box(around(0, w * 0.5), [h - 0.4, h - 0.33], [d / 2 + 0.03, d / 2 + 0.07], 'granite'), // to pull it open by
    ...range(5).map((i) => box(around(w * 0.2 + i * 0.1, 0.05), around(h - 0.16, 0.03), [d / 2 + 0.03, d / 2 + 0.035], 'steel')),
    box(around(0.12, 0.34), [h - 0.78, h - 0.62], [d / 2, d / 2 + 0.012], 'white'), // the magnet that says whether it is clean
  ],
  washer: (w, h, d) => [...laundry(w, h, d), round(around(0, w * 0.72), [h - 0.4, h - 0.35], around(0.12, w * 0.72), CLOTH)],
  dryer: (w, h, d) => [...laundry(w, h, d), box(around(0, w * 0.62), [0.9, 2.3], [d / 2, d / 2 + 0.05], CLOTH), handle(w * 0.24, 1.6, d / 2 + 0.05, 0.4, true)],
  // ---------- bathrooms ----------
  toilet: (w, h, d) => [
    ...tank(w, h, d),
    box(around(0, w * 0.42), [0, 0.9], [-d / 2 + 0.2, d / 2 - 0.75], WHITE, stop),
    round(around(0, w * 0.52), [0, 0.7], [-d / 2 + 0.85, d / 2 - 0.3], WHITE, { foot: 1.05 }),
    round(around(0, w * 0.84), [0.7, 1.3], [-d / 2 + 0.72, d / 2], WHITE, { foot: 0.62, stop: true }),
    round(around(0, w * 0.86), [1.3, 1.37], [-d / 2 + 0.7, d / 2 + 0.02], CLOTH), // the seat
    round(around(0, w * 0.82), [1.38, 1.44], [-d / 2 + 0.72, d / 2], WHITE), // and its lid, down
    box(around(0, w * 0.5), [1.3, 1.45], [-d / 2 + 0.64, -d / 2 + 0.8], CLOTH),
  ],
  vanity(w, h, d) {
    const { x, z, floor } = bowl(w, h, d)
    /** What is left of a layer of the cabinet around the bowl. */
    const ring = (y: Span, [u, v]: [Span, Span], tone: Tone, off = 0) => [box([u[0], x[0] - off], y, v, tone, stop), box([x[1] + off, u[1]], y, v, tone, stop), box([x[0] - off, x[1] + off], y, [v[0], z[0] - off], tone, stop), box([x[0] - off, x[1] + off], y, [z[1] + off, v[1]], tone, stop)]
    return [
      ...cabinet(w, h, d).filter((p) => !(p.stop && p.y[1] > h - 0.2)),
      box([-w / 2, w / 2], [0.3, floor - 0.05], [-d / 2, d / 2 - 0.1], 'maple', stop),
      ...ring([floor - 0.05, h - 0.13], [[-w / 2, w / 2], [-d / 2, d / 2 - 0.1]], 'maple', 0.05),
      pierced([-w / 2, w / 2], [h - 0.13, h], [-d / 2, d / 2], [[x[0], z[0], x[1], z[1]]], 'stone'),
      ...[[x[0] - 0.05, x[0]], [x[1], x[1] + 0.05]].map((s) => box(s as Span, [floor, h - 0.13], [z[0] - 0.05, z[1] + 0.05], 'white')),
      ...[[z[0] - 0.05, z[0]], [z[1], z[1] + 0.05]].map((s) => box(x, [floor, h - 0.13], s as Span, 'white')),
      box([x[0] - 0.05, x[1] + 0.05], [floor - 0.05, floor], [z[0] - 0.05, z[1] + 0.05], 'white'),
      round(around(0, 0.2), [floor, floor + 0.012], around(0.08, 0.2), 'steel'),
      box([-w / 2, w / 2], [h, h + 0.3], [-d / 2, -d / 2 + 0.07], CLOTH),
      ...faucet(vanityTap(w, h, d), h, 0, 0.55).map((p): Part => ({ ...p, tone: 'steel' })),
      // a mirror with two glints, unless the counter is only a place to put things beside a wider one
      ...(w < 1.7 ? [] : [box([-w / 2 + 0.15, w / 2 - 0.15], [h + 0.8, h + 3.4], [-d / 2, -d / 2 + 0.06], '#c5d6dc'), ...[-0.2, 0.02].map((k) => sheet([[w * k, h + 0.95], [w * k + 0.25, h + 0.95], [w * k + 1.35, h + 3.25], [w * k + 1.1, h + 3.25]].map(([x, y]) => [Math.min(w / 2 - 0.2, x), y] as [number, number]), [-d / 2 + 0.06, -d / 2 + 0.065], '#e6f0f2'))]),
    ]
  },
  shower: (w, h, d) => [box(around(0, 0.07), [0, h - 0.1], [-d / 2 + 0.03, -d / 2 + 0.1], DARK), box(around(0, 0.07), [h - 0.1, h - 0.03], [-d / 2 + 0.03, d / 2 - 0.3], DARK), round(around(0, w * 0.8), [h - 0.2, h - 0.1], around(d / 2 - 0.35, w * 0.8), CLOTH, { foot: 1.2 }), box(around(0, 0.3), [0.1, 0.35], [-d / 2, -d / 2 + 0.15], DARK)],
  // ---------- the rest ----------
  /** A TV that stands on something. */
  television: (w, h, d) => [
    box(around(0, w * 0.42), [0, 0.05], [-d / 2, d / 2], DARK, stop),
    box(around(0, w * 0.12), [0.05, 0.5], [-0.06, 0.04], DARK),
    box([-w / 2, w / 2], [0.32, h], [-0.04, 0.08], DARK, stop),
    box([-w / 2 + 0.05, w / 2 - 0.05], [0.4, h - 0.05], [0.08, 0.09], 'screen'),
  ],
  /** What a television stands on: walnut, a cupboard at either end, and two open boards in between with a player and some books. */
  tvstand(w, h, d) {
    const [wood, dark, face] = ['#8a5a3a', '#5b3a28', '#a8714a'] as const
    const side = Math.min(1.5, w * 0.3)
    const [x0, x1] = [-w / 2 + side, w / 2 - side]
    const mid = 0.3 + (h - 0.4) * 0.52
    return [
      ...legs(w, d, 0.3, 0.16, '#25262b', 0.12), box([-w / 2, w / 2], [h - 0.1, h], [-d / 2, d / 2], wood, stop), box([-w / 2, w / 2], [0.3, 0.4], [-d / 2, d / 2 - 0.04], wood, stop), box([x0, x1], [0.4, h - 0.1], [-d / 2, -d / 2 + 0.06], dark),
      ...[-1, 1].flatMap((i) => {
        const x: Span = i < 0 ? [-w / 2, x0] : [x1, w / 2]
        return [box(x, [0.4, h - 0.1], [-d / 2, d / 2 - 0.06], wood, stop), box([x[0] + 0.05, x[1] - 0.05], [0.44, h - 0.14], [d / 2 - 0.06, d / 2 - 0.01], face), handle(i < 0 ? x1 * -1 - 0.16 : x1 + 0.16, h * 0.55, d / 2 - 0.01, 0.35, true)]
      }),
      box([x0, x1], [mid - 0.06, mid], [-d / 2, d / 2 - 0.1], wood),
      box(around((x0 + x1) / 2, Math.min(1.3, (x1 - x0) * 0.7)), [mid, mid + 0.24], [-d / 2 + 0.2, d / 2 - 0.25], '#25262b'), box(around((x0 + x1) / 2 + 0.4, 0.06), around(mid + 0.12, 0.05), [d / 2 - 0.25, d / 2 - 0.24], 'red', { bare: true }),
      ...books([x0 + 0.08, x0 + (x1 - x0) * 0.55], 0.4, [-d / 2 + 0.15, d / 2 - 0.25], mid - 0.55, 12),
    ]
  },
  /** One drawer, and a board under it for the book that nobody finishes. */
  nightstand: (w, h, d) => [
    ...legs(w, d, h - 0.1, 0.12, '#5b3a28', 0.02), box([-w / 2, w / 2], [h - 0.1, h], [-d / 2, d / 2], '#a8714a', stop), box([-w / 2 + 0.06, w / 2 - 0.06], [h - 0.72, h - 0.1], [-d / 2 + 0.03, d / 2 - 0.06], '#8a5a3a', stop), box([-w / 2 + 0.12, w / 2 - 0.12], [h - 0.66, h - 0.15], [d / 2 - 0.06, d / 2 - 0.01], '#a8714a'), knob(0, h - 0.4, d / 2 - 0.01),
    box([-w / 2 + 0.06, w / 2 - 0.06], [0.38, 0.46], [-d / 2 + 0.03, d / 2 - 0.06], '#8a5a3a', stop), box(around(-0.05, w * 0.5), [0.46, 0.58], around(0, d * 0.6), '#3f7a55'), box(around(-0.02, w * 0.46), [0.58, 0.68], around(0.02, d * 0.52), '#d9a441'),
  ],
  /** It drips into a jug of glass, and is never quite empty. */
  coffeemaker: (w, h, d) => [
    soft([-w / 2, w / 2], [0, 0.12], [-d / 2, d / 2], '#2b2c31'), box([-w / 2, w / 2], [0.1, h], [-d / 2, -d / 2 + d * 0.36], '#2b2c31'), soft([-w / 2, w / 2], [h - 0.36, h], [-d / 2, d / 2 - 0.04], '#c9543c'),
    round(around(0, w * 0.62), [0.13, h * 0.46], around(d * 0.14, w * 0.62), '#4a2f20', { foot: 0.86 }), round(around(0, w * 0.5), [h * 0.46, h * 0.56], around(d * 0.14, w * 0.5), '#d7e2e4', { foot: 1.2 }), box([w * 0.3, w * 0.46], [h * 0.2, h * 0.5], around(d * 0.14, 0.07), '#2b2c31'), box(around(w * 0.28, 0.06), around(h - 0.18, 0.05), [d / 2 - 0.04, d / 2 - 0.02], WHITE, { bare: true }),
  ],
  /** Shutters in front of a window: panels of slats that stand half open. */
  shutters(w, h, d) {
    const white: Tone = '#f6f2ea'
    return split([-w / 2, w / 2], Math.max(2, Math.round(w / 1.5)), 0.04).flatMap((x) => {
      const n = Math.max(3, Math.round((h - 0.4) / 0.27))
      return [
        ...[[x[0], x[0] + 0.14], [x[1] - 0.14, x[1]]].map((s) => box(s as Span, [0, h], [-d / 2, d / 2], white)),
        ...[[0, 0.2], [h - 0.2, h]].map((s) => box([x[0] + 0.14, x[1] - 0.14], s as Span, [-d / 2, d / 2], white)),
        ...range(n).map((i) => box([x[0] + 0.14, x[1] - 0.14], [0.2 + ((h - 0.4) * (i + 0.24)) / n, 0.2 + ((h - 0.4) * (i + 0.76)) / n], [-0.02, 0.02], white)),
        box(around((x[0] + x[1]) / 2, 0.05), [0.35, h - 0.35], [d / 2 - 0.02, d / 2 + 0.03], white),
      ]
    })
  },
  /** White shelves that step to the left and to the right by turns, with books and a few keepsakes. */
  bookcase(w, h, d) {
    const [rows, off, white] = [Math.max(2, Math.round(h / 1.2)), w * 0.09, '#f4f1ea' as Tone]
    const some = (k: number) => Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1
    const spines = ['#b23a34', '#e9e2d0', '#2f5d8c', '#d9a441', '#3f7a55', '#2b2c33', '#d9d3c4', '#7a4a86', '#cf6a3a', '#5a88a8']
    return range(rows).flatMap((r) => {
      const [y0, y1] = [(h * r) / rows, (h * (r + 1)) / rows]
      const s = r % 2 ? off : -off
      const x: Span = [-w / 2 + off + s, w / 2 - off + s]
      const out: Part[] = [box([-w / 2, w / 2], [y1 - 0.09, y1], [-d / 2, d / 2], white, stop), ...(r ? [] : [box([-w / 2, w / 2], [0, 0.09], [-d / 2, d / 2], white)]), ...x.map((u) => box(around(u, 0.09), [y0, y1 - 0.09], [-d / 2, d / 2], white, stop))]
      const wall = x[0] + (x[1] - x[0]) * (r % 2 ? 0.2 : 0.8)
      out.push(box(around(wall, 0.07), [y0, y1 - 0.09], [-d / 2, d / 2], white))
      const [from, to] = r % 2 ? [wall + 0.08, x[1] - 0.08] : [x[0] + 0.08, wall - 0.08]
      if (r % 3 === 1) {
        // keepsakes
        for (let i = 0; i < 3; i++) { const u = from + ((to - from) * (i + 0.5)) / 3; out.push(i % 2 ? ball(around(u, 0.36), [y0 + (r ? 0 : 0.09), y0 + 0.42], around(0.05, 0.36), '#e8dfd2') : round(around(u, 0.3), [y0, y0 + 0.3 + some(r + i) * 0.3], around(0.05, 0.3), spines[(r * 3 + i) % 10] as Tone)) }
        return out
      }
      for (let u = from, i = 0; u < to - 0.1; i++) {
        const wide = 0.08 + some(r * 31 + i) * 0.09
        out.push(box([u, Math.min(to, u + wide)], [y0 + (r ? 0 : 0.09), y0 + 0.62 + some(r * 17 + i * 3) * 0.25], [-d / 2 + 0.12, d / 2 - 0.2 - some(i + r) * 0.1], spines[Math.floor(some(r * 7 + i * 5) * 10)] as Tone))
        u += wide + 0.004
      }
      return out
    })
  },
  /** A top of butcher block on plain dark legs. */
  worktable: (w, h, d) => [box([-w / 2, w / 2], [h - 0.12, h], [-d / 2, d / 2], '#cfa56c', stop), ...legs(w, d, h - 0.12, 0.14, '#3b3c42').map((p) => ({ ...p, stop: true }))],
  /** Black steel, drawer over drawer, with a smaller chest on top of it and everything in spray cans on that. */
  toolchest(w, h, d) {
    const [black, face, grip] = ['#1f2126', '#2b2e34', '#8b9099'] as const
    const base = h * 0.6
    const drawer = (x: Span, y: Span, z: number): Part[] => [box([x[0] + 0.03, x[1] - 0.03], [y[0] + 0.02, y[1] - 0.02], [z, z + 0.04], face), box([x[0] + 0.08, x[1] - 0.08], [y[1] - 0.09, y[1] - 0.05], [z + 0.04, z + 0.07], grip, { bare: true })]
    const top = d / 2 - 0.35
    return [
      box([-w / 2, w / 2], [0.35, base], [-d / 2, d / 2 - 0.06], black, stop), ...[-1, 1].flatMap((i) => [-1, 1].map((k) => ball(around(i * (w / 2 - 0.3), 0.34), [0, 0.36], around(k * (d / 2 - 0.35), 0.34), '#5b6068'))),
      ...drawer([-w / 2, w / 2], [base - 0.42, base], d / 2 - 0.06), ...[[-w / 2, -0.05], [0.05, w / 2]].flatMap((x) => split([0.4, base - 0.44], 5, 0).flatMap((y) => drawer(x as Span, y, d / 2 - 0.06))),
      box([-w / 2 + 0.05, w / 2 - 0.05], [base, h - 0.55], [-d / 2, top], black, stop), ...split([base + 0.05, h - 0.95], 3, 0).flatMap((y, r) => (r === 2 ? split([-w / 2 + 0.05, w / 2 - 0.05], 3, 0) : [[-w / 2 + 0.05, 0], [0, w / 2 - 0.05]] as Span[]).flatMap((x) => drawer(x, y, top))),
      box([-w / 2 + 0.03, w / 2 - 0.03], [h - 0.93, h - 0.55], [-d / 2, top + 0.03], '#26282e'),
      ...(['#e0559a', '#3b76c9', '#e9e4d6', '#d5402f', '#f0b92e', '#4aa6a0', '#d5402f'] as const).flatMap((c, i) => { const [x, z, up] = [w * 0.05 + i * 0.24, -0.25 + (i % 2) * 0.28, 0.36 + (i % 3) * 0.08]; return [round(around(x, 0.18), [h - 0.55, h - 0.55 + up], around(z, 0.18), c), round(around(x, 0.1), [h - 0.55 + up, h - 0.47 + up], around(z, 0.1), WHITE)] }),
      box(around(-w * 0.27, 0.95), [h - 0.55, h - 0.1], around(-0.2, 0.6), '#efece2'),
    ]
  },
  /** White plastic shelves with black totes under yellow lids. The top board carries some too. */
  toteshelf(w, h, d) {
    const [white, black, lid] = ['#e4e4e0', '#24262b', '#f0c52e'] as const
    const top = h - 1.3
    const boards = range(4).map((i) => 0.5 + (i * (top - 0.5)) / 3)
    const tote = (x: number, y: number, wide: number, high: number): Part[] => [box(around(x, wide), [y, y + high], [-d / 2 + 0.12, d / 2 - 0.05], black, stop), box(around(x, wide + 0.08), [y + high, y + high + 0.1], [-d / 2 + 0.08, d / 2], lid), box(around(x, wide * 0.5), around(y + high * 0.72, 0.1), [d / 2 - 0.05, d / 2 - 0.01], '#3a3d44', { bare: true }), box(around(x + wide * 0.28, 0.2), around(y + high * 0.32, 0.16), [d / 2 - 0.05, d / 2 - 0.035], '#efe9d6', { bare: true })]
    return [
      ...legs(w, d, top, 0.16, white, 0), ...boards.map((y) => box([-w / 2, w / 2], [y - 0.12, y], [-d / 2, d / 2], white, stop)),
      ...boards.slice(0, 3).flatMap((y, i) => [...tote(-w * 0.24, y, w * 0.44, 0.92 - (i % 2) * 0.12), ...tote(w * 0.24, y, w * 0.42, 0.8 + (i % 2) * 0.14)]), ...tote(w * 0.18, top, w * 0.52, 1), ...tote(-w * 0.32, top, w * 0.3, 0.72),
      box(around(0.3, 1.5), [0, 0.36], [-d / 2 + 0.2, d / 2 - 0.1], '#8c2f2a'),
    ]
  },
  /** An old office desk that became the workbench: a gray top on two dark units of drawers, with nothing on it. */
  garagedesk(w, h, d) {
    const [wood, face] = ['#4a2d20', '#5b392a'] as const
    const wide = Math.min(1.45, w * 0.28)
    const unit = (x: Span): Part[] => [box(x, [0, h - 0.14], [-d / 2 + 0.05, d / 2 - 0.12], wood, stop), ...([[0.12, 1.25], [1.29, 2.02], [2.06, h - 0.2]] as Span[]).flatMap((y) => [box([x[0] + 0.06, x[1] - 0.06], y, [d / 2 - 0.12, d / 2 - 0.06], face), box(around((x[0] + x[1]) / 2, 0.42), around(y[1] - 0.2, 0.06), [d / 2 - 0.06, d / 2 - 0.01], '#a98a55', { bare: true })])]
    return [
      box([-w / 2, w / 2], [h - 0.14, h], [-d / 2, d / 2], '#85888c', stop), box([-w / 2 + 0.06, w / 2 - 0.06], [h - 0.6, h - 0.14], [-d / 2 + 0.05, -d / 2 + 0.12], wood), ...unit([-w / 2 + 0.08, -w / 2 + 0.08 + wide]), ...unit([w / 2 - 0.08 - wide, w / 2 - 0.08]),
    ]
  },
  /** Long white boards kept on three brackets of raw wood, up against the wall. */
  /** Cabinets set into the wall under a counter: two doors, an open bookcase that goes back into the wall, and two more doors. */
  wallcabs(w, h, d) {
    const [white, door]: Tone[] = ['#f1eee4', '#faf7ee']
    const five = split([-w / 2, w / 2], 5, 0)
    const [l, r] = [five[2][0] + 0.08, five[2][1] - 0.08]
    const back = -0.42
    const boards = [0.1, 0.92, 1.72]
    return [
      ...five.flatMap((x, i): Part[] => i === 2 ? [] : [box(x, [0, h], [-d / 2, d / 2 - 0.02], white), box([x[0] + 0.09, x[1] - 0.09], [0.1, h - 0.1], [d / 2 - 0.02, d / 2 + 0.03], door), box([x[0] + 0.3, x[1] - 0.3], [0.32, h - 0.32], [d / 2 + 0.03, d / 2 + 0.055], white)]),
      ...[[five[2][0], l], [r, five[2][1]]].map((x) => box(x as Span, [0, h], [back, d / 2], white)), box([l, r], [0, 0.1], [back, d / 2], white), box([l, r], [h - 0.1, h], [back, d / 2], white), box([l, r], [0.1, h - 0.1], [back, back + 0.03], '#8f8d86', { bare: true }),
      ...boards.slice(1).map((y) => box([l, r], [y - 0.06, y], [back, d / 2 - 0.06], white)),
      ...books([l + 0.35, r - 0.25], boards[0], [back + 0.05, -0.03], 0.68, 11), box([l + 0.05, l + 0.3], [boards[0], boards[0] + 0.42], [back + 0.08, -0.05], '#5a88a8'),
      box([l + 0.1, l + 0.62], [boards[1], boards[1] + 0.36], [back + 0.08, -0.06], '#4a3226'), ...range(3).map((i) => box([l + 0.75, r - 0.15 - i * 0.06], [boards[1] + i * 0.07, boards[1] + 0.06 + i * 0.07], [back + 0.08, -0.05], SPINES[i * 2])),
      ...books([l + 0.05, r - 0.55], boards[2], [back + 0.05, -0.04], 0.62, 5), ball([r - 0.45, r - 0.12], [boards[2], boards[2] + 0.33], [back + 0.06, back + 0.38], '#6d7f9a'),
    ]
  },
  /** Two dark boards on flat black brackets, one over the other beside the counter: the upper one with a fern. */
  fernshelf(w, _, d) {
    const x = w * 0.24
    return [...plank(w, d), round(around(x, 0.56), [0.4, 0.94], around(0.02, 0.56), 'terracotta', { foot: 0.72 }), round(around(x, 0.64), [0.86, 0.98], around(0.02, 0.64), 'terracotta'), ...fronds(x, 0.98, 0.04, 0.95, 22)]
  },
  /** The lower one: a black horn that stands on its box like a gramophone's, and a yellow bird. */
  birdshelf(w, _, d) {
    const [b, k] = [w * 0.3, -w * 0.12]
    const edge = (at: [number, number], r: number) => range(8).map((i): [number, number, number] => { const a = (i + 0.5) * 0.7854; return [k + at[0] + Math.sin(a) * r * 0.5, at[1] + Math.cos(a) * r, 0.02 + Math.sin(a) * r * 0.87] })
    // narrow where the neck ends, wide open toward the room and the right
    const [small, wide] = [edge([0.04, 1.2], 0.06), edge([0.36, 1.14], 0.27).map(([x, y, z]): [number, number, number] => [x, y, z + 0.08])]
    return [
      ...plank(w, d), box(around(k - 0.05, 0.95), [0.4, 0.58], around(0, 0.5), 'black'),
      sheet([[k + 0.1, 0.58], [k + 0.06, 0.74], [k - 0.12, 0.9], [k - 0.14, 1.1], [k - 0.04, 1.22], [k + 0.06, 1.23], [k + 0.06, 1.17], [k - 0.02, 1.15], [k - 0.08, 1.08], [k - 0.06, 0.94], [k + 0.12, 0.78], [k + 0.17, 0.58]], [-0.03, 0.05], 'black'),
      { ...box([k, k + 0.5], [0.85, 1.45], [-0.25, 0.35], 'black'), form: 'mesh', faces: range(8).flatMap((i) => { const n = (i + 1) % 8; const f = [small[i], small[n], wide[n], wide[i]]; return [f, [...f].reverse()] }), crease: 20 },
      ball(around(b, 0.32), [0.4, 0.74], around(0.02, 0.3), '#d8bb4c'), ball(around(b - 0.05, 0.21), [0.66, 0.88], around(0.02, 0.21), '#e0c75e'), box([b - 0.2, b - 0.13], [0.75, 0.79], around(0.02, 0.05), '#c9822e'), box([b + 0.1, b + 0.3], [0.5, 0.56], around(0.02, 0.12), '#b08a3a'),
    ]
  },
  /** Along the foot of a wall: the white grille the air goes back through, and two outlets. */
  wallfoot: (w, _, d) => [box([-w / 2 + 2.6, -w / 2 + 5.2], [0, 0.6], [-d / 2, d / 2 + 0.05], '#f4f1e8'), ...split([-w / 2 + 2.7, -w / 2 + 5.1], 13, 0.07).map((x) => box(x, [0.12, 0.48], [d / 2 + 0.05, d / 2 + 0.06], '#b9b5a8', { bare: true })),
    ...[-w / 2 + 1.9, w * 0.12].flatMap((x) => [box(around(x, 0.3), [1, 1.42], [-d / 2, -d / 2 + 0.03], '#3a3532'), ...[1.09, 1.23].map((y) => box(around(x, 0.13), [y, y + 0.1], [-d / 2 + 0.03, -d / 2 + 0.04], '#efeae0'))])],
  /** A little enamel sign; what it says is nobody's business. */
  wifisign: (w, h, d) => [box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], 'black'), box([-w / 2 + 0.03, w / 2 - 0.03], [0.03, h - 0.03], [d / 2, d / 2 + 0.01], '#fbfaf5', { bare: true }), ...range(3).map((i) => sheet([...range(7).map((k): Point => { const a = 0.6 + (k / 6) * 1.94; const r = 0.12 + i * 0.1; return [Math.cos(a) * r, h * 0.3 + Math.sin(a) * r] }), ...range(7).map((k): Point => { const a = 2.54 - (k / 6) * 1.94; const r = 0.075 + i * 0.1; return [Math.cos(a) * r, h * 0.3 + Math.sin(a) * r] })], [d / 2 + 0.01, d / 2 + 0.02], 'black')), ball(around(0, 0.08), [h * 0.3 - 0.04, h * 0.3 + 0.04], around(d / 2 + 0.01, 0.03), 'black')],
  bottleopener: (w, h, d) => [box(around(0, w * 0.55), [0, h], [-d / 2, 0], 'steel'), soft([-w / 2, w / 2], [h * 0.35, h * 0.75], [0, d / 2 + 0.08], 'steel')],
  /** Hooks on a wall, and bottles that lie in them. */
  winerack: (w, h, d) => [box(around(w * 0.12, 0.09), [0, h], [d * -0.5, d * -0.5 + 0.05], 'black'), ...range(5).flatMap((i): Part[] => {
    const y = 0.2 + (i * (h - 0.45)) / 4
    const hook = box(around(w * 0.12, 0.07), [y - 0.05, y], [-d / 2, 0.06], 'black')
    // the lowest is empty
    return i ? [hook, roll([-w * 0.36, w * 0.14], [y, y + 0.28], around(-0.02, 0.28), (['#2f4a34', '#5a2f2a', '#3d5a34', '#c9b23f'] as const)[i - 1]), roll([w * 0.14, w * 0.36], [y + 0.09, y + 0.19], around(-0.02, 0.1), (['#2f4a34', '#5a2f2a', '#3d5a34', '#c9b23f'] as const)[i - 1]), roll([w * 0.29, w * 0.38], [y + 0.08, y + 0.2], around(-0.02, 0.12), '#d9a441')] : [hook]
  })],
  plankshelf(w, h, d) {
    const wood = '#d2a468'
    return [
      ...[-w / 2 + 0.25, w * 0.1, w / 2 - 0.25].flatMap((x): Part[] => [
        box(around(x, 0.28), [0, h - 0.4], [-d / 2, -d / 2 + 0.13], wood), box(around(x, 0.3), [h - 0.4, h - 0.12], [-d / 2, d / 2], wood),
        { ...box(around(x, 0.13), [0.3, h - 0.4], [-d / 2 + 0.1, d / 2], '#c39457'), form: 'side', side: [[-d / 2 + 0.13, 0.15], [-d / 2 + 0.13, 0.5], [d / 2 - 0.4, h - 0.4], [d / 2 - 0.08, h - 0.4]] },
      ]),
      ...range(3).map((i) => box([-w / 2 - 0.2 + i * 0.12, w / 2 + 0.1 - i * 0.2], [h - 0.12 + i * 0.04, h - 0.08 + i * 0.04], [-d / 2 + 0.06, d / 2 - 0.14 - i * 0.05], i % 2 ? '#e3e2dc' : '#f3f2ec')), roll([w * 0.02, w / 2 - 0.3], [h, h + 0.07], around(d / 2 - 0.35, 0.07), '#2b2e34'), roll([w / 2 - 0.45, w / 2 - 0.1], [h, h + 0.16], around(d / 2 - 0.35, 0.16), '#2f55b8'),
    ]
  },
  /** Two lime boards in a black frame, with batteries on them and drills hanging underneath. */
  toolrack(w, h, d) {
    const [lime, black] = ['#c9d92b', '#24262b'] as const
    return [
      box([-w / 2, w / 2], [h * 0.4, h * 0.95], [-d / 2, -d / 2 + 0.05], '#3a3d44'), ...[0.42, 0.72].map((y) => box([-w / 2, w / 2], [h * y, h * y + 0.07], [-d / 2, d / 2], lime)), ...[-1, 1].map((i) => box(around(i * (w / 2 - 0.03), 0.05), [h * 0.4, h * 0.95], [-d / 2, d / 2 - 0.1], black)),
      ...split([-w / 2 + 0.1, w / 2 - 0.1], 4, 0.12).flatMap((x, i) => [box(x, [h * 0.42 + 0.07, h * 0.42 + 0.3], around(0, 0.34), black), box(x, [h * 0.42 + 0.3, h * 0.42 + 0.38 + (i % 2) * 0.1], around(0, 0.28), lime), ...(i % 2 ? [] : [box([x[0], x[1] + 0.2], [h * 0.72 + 0.07, h * 0.72 + 0.36], around(0, 0.36), i ? lime : '#3b3f36')])]),
      ...split([-w / 2 + 0.1, w / 2 - 0.1], 3, 0.3).flatMap((x) => [box([x[0] - 0.04, x[1] + 0.04], [h * 0.3, h * 0.42], around(0.02, 0.5), lime), box(around((x[0] + x[1]) / 2, 0.16), [h * 0.1, h * 0.3], around(-0.05, 0.2), black), box(around((x[0] + x[1]) / 2, 0.3), [0, h * 0.1], around(-0.02, 0.36), lime)]),
    ]
  },
  /** A wall that never got its boards: studs, with brown wool between them. */
  studwall: (w, h, d) => [
    box([-w / 2, w / 2], [0, h], [-d / 2, -d / 2 + d * 0.35], '#a3826a'), ...[[0, 0.13], [h - 0.26, h]].map((y) => box([-w / 2, w / 2], y as Span, [-d / 2, d / 2], '#cf9f63')),
    ...range(Math.round(w / 1.33) + 1).map((i) => box(around(-w / 2 + 0.07 + (i * (w - 0.14)) / Math.round(w / 1.33), 0.13), [0.13, h - 0.26], [-d / 2, d / 2], '#cf9f63')),
    ...range(Math.round(w / 1.33)).flatMap((i) => [0.24, 0.55, 0.84].map((y) => box(around(-w / 2 + 0.07 + ((i + 0.5) * (w - 0.14)) / Math.round(w / 1.33), 0.5), around(h * (y + (i % 2) * 0.05), 0.42), [-d / 2 + d * 0.35, -d / 2 + d * 0.35 + 0.01], '#b7757c', { bare: true }))),
  ],
  /** Kitchen cabinets of oak that retired to the shed: one drawer, one door, and one that lost its door and holds the gas cans. Nothing lies on top: that is where the leaf blower goes. */
  shedbase(w, h, d) {
    const [oak, dark, inner, red] = ['#d79a4e', '#b87a35', '#e9dfc9', '#c9302a'] as const
    const f = d / 2 - 0.1
    const n = Math.max(1, Math.round(w / 1.6))
    return [
      box([-w / 2, w / 2], [0, 0.32], [-d / 2, f - 0.2], '#2f2d2c', stop), box([-w / 2, w / 2], [0.32, h - 0.13], [-d / 2, -d / 2 + 0.06], inner), box([-w / 2, w / 2], [0.32, 0.4], [-d / 2, f], oak, stop), box([-w / 2 - 0.03, w / 2 + 0.03], [h - 0.13, h], [-d / 2, d / 2], '#ddd3c0', stop), box([-w / 2, w / 2], [h, h + 0.32], [-d / 2, -d / 2 + 0.07], '#ddd3c0'),
      ...range(n + 1).map((i) => box(around(-w / 2 + 0.04 + (i * (w - 0.08)) / n, 0.08), [0.32, h - 0.13], [-d / 2, f], i === 0 || i === n ? '#b9b0a0' : oak, stop)),
      ...split([-w / 2 + 0.06, w / 2 - 0.06], n, 0.06).flatMap((x, i): Part[] => {
        const mid = (x[0] + x[1]) / 2
        if (i === 0) return [
          box(x, [h - 0.7, h - 0.17], [f - 0.02, f + 0.05], oak), ball(around(mid, 0.11), around(h - 0.43, 0.11), [f + 0.04, f + 0.14], '#8b9099'), box(x, [1.45, 1.52], [-d / 2 + 0.06, f - 0.3], inner), box([x[0], x[1]], [h - 0.78, h - 0.7], [f - 0.05, f + 0.03], dark),
          ...[-0.3, 0.3].flatMap((u, k) => [soft(around(mid + u, 0.52), [0.4, 1.1 - k * 0.12], around(f - 0.42, 0.62), red), box(around(mid + u, 0.1), [1.1 - k * 0.12, 1.32 - k * 0.12], around(f - 0.3, 0.1), k ? '#24262b' : '#f0c52e')]),
        ]
        return [box(x, [0.4, h - 0.18], [f - 0.02, f + 0.05], oak), box([x[0] + 0.17, x[1] - 0.17], [0.62, h - 0.42], [f + 0.05, f + 0.07], '#e2aa60'), ball(around(x[0] + 0.1, 0.1), around(h - 0.75, 0.1), [f + 0.05, f + 0.14], '#8b9099')]
      }),
    ]
  },
  /** Wall cabinets of oak without their doors, full of jugs, cans and boxes; more lies on top. */
  shedtop(w, h, d) {
    const [oak, inner] = ['#c08440', '#e9dfc9'] as const
    const n = Math.max(2, Math.round(w / 1.1))
    const things = ['#e9e6dc', '#2b2e34', '#c7a06a', '#8b9099', '#a8413a', '#f1efe8', '#3a3d44'] as const
    const boards = [0.08, h * 0.36, h * 0.66]
    return [
      box([-w / 2, w / 2], [0, h], [-d / 2, -d / 2 + 0.05], inner, stop), ...[...boards, h].map((y, i) => box([-w / 2, w / 2], [y - 0.08, y], [-d / 2, i % 3 ? d / 2 - 0.1 : d / 2], i % 3 ? inner : oak, stop)),
      ...range(n + 1).map((i) => box(around(-w / 2 + 0.05 + (i * (w - 0.1)) / n, i % 2 ? 0.14 : 0.2), [0, h], [d / 2 - 0.08, d / 2], oak)), ...[-1, 1].map((i) => box(around(i * (w / 2 - 0.04), 0.08), [0, h], [-d / 2, d / 2], oak, stop)),
      ...boards.flatMap((y, r) => split([-w / 2 + 0.15, w / 2 - 0.15], n, 0.3).flatMap((x, i): Part[] => {
        const k = Math.floor(some(i * 7 + r * 13 + n) * 9)
        const c = things[k % things.length]
        if (k > 7) return []
        const wide = Math.min(x[1] - x[0], 0.62)
        const mid = (x[0] + x[1]) / 2
        return k % 2 ? [box(around(mid, wide), [y, y + 0.24 + (k % 3) * 0.1], around(0, d * 0.5), c)] : [-0.17, 0.17].map((u) => round(around(mid + u, 0.27), [y, y + 0.42 + (k % 3) * 0.07], around(0, 0.27), c))
      })),
      box(around(-w * 0.3, 1), [h, h + 0.42], around(0, 0.7), '#2f2a28'), box(around(w * 0.1, 1.3), [h, h + 0.08], around(0, 0.6), '#e4e4e0', { turn: 5 }), box(around(w * 0.3, 0.8), [h, h + 0.22], around(0.05, 0.6), '#d9682c', { turn: -9 }),
    ]
  },
  /** Shelves of black wire: drills and a trimmer, weed killer, gloves, and bags of soil underneath. */
  wirerack(w, h, d) {
    const wire = '#26282d'
    const boards = [h * 0.36, h * 0.72, h - 0.06]
    return [
      ...[-1, 1].flatMap((i) => [-1, 1].map((k) => round(around(i * (w / 2 - 0.05), 0.09), [0, h], around(k * (d / 2 - 0.05), 0.09), wire))),
      ...boards.flatMap((y) => [box([-w / 2, w / 2], [y - 0.02, y], [-d / 2, d / 2], '#4b4f57', stop), ...[-1, 1].map((k) => box([-w / 2, w / 2], [y - 0.13, y - 0.08], around(k * (d / 2 - 0.03), 0.04), wire))]),
      box(around(-w * 0.1, 1.2), [boards[1], boards[1] + 0.16], around(0.1, 0.4), '#c9d92b'), box(around(w * 0.28, 0.7), [boards[1], boards[1] + 0.28], around(-0.1, 0.4), '#2b2e34'),
      ...([[-0.4, '#3f9a5c'], [-0.27, '#6a4fa0'], [-0.14, '#f1efe8']] as const).map(([x, c]) => box(around(w * x, 0.3), [boards[0], boards[0] + 0.62], around(0.05, 0.2), c)), round(around(w * 0.08, 0.6), [boards[0], boards[0] + 0.62], around(-0.05, 0.6), '#2b2e34', { foot: 0.8 }), box(around(w * 0.32, 0.55), [boards[0], boards[0] + 0.12], around(0.15, 0.4), '#d98a8a', { turn: 20 }),
      soft(around(-w * 0.2, 1.3), [0, 0.42], around(0.05, d * 0.8), '#2f6fc0', stop), soft(around(-w * 0.2, 1.2), [0.42, 0.78], around(0.12, d * 0.72), '#3f9a5c'), soft(around(w * 0.25, 1.1), [0, 0.5], around(0.05, d * 0.75), '#e8d23a', stop),
    ]
  },
  /** A wagon that folds, blue cloth in a black frame, with a chair thrown in. */
  wagon: (w, h, d) => [
    ...[-1, 1].flatMap((i) => [-1, 1].flatMap((k): Part[] => [roll(around(k * (w / 2 + 0.0), 0.16), [0, 0.78], around(i * (d / 2 - 0.55), 0.78), '#1f2126'), roll(around(k * (w / 2 + 0.01), 0.17), [0.17, 0.61], around(i * (d / 2 - 0.55), 0.44), '#e9e6dc', { bare: true }), box(around(k * (w / 2 - 0.1), 0.08), [0.4, h], around(i * (d / 2 - 0.12), 0.08), '#2b2e34')])),
    box([-w / 2 + 0.14, w / 2 - 0.14], [0.7, 0.8], [-d / 2 + 0.12, d / 2 - 0.12], '#2a49a8', stop), ...[-1, 1].flatMap((k) => [box(around(k * (w / 2 - 0.12), 0.05), [0.75, h - 0.1], [-d / 2 + 0.12, d / 2 - 0.12], '#3459c6', stop), box([-w / 2 + 0.12, w / 2 - 0.12], [0.75, h - 0.1], around(k * (d / 2 - 0.12), 0.05), '#3459c6', stop)]),
    soft([-w / 2 + 0.2, w / 2 - 0.2], [0.8, h + 0.05], [-d / 2 + 0.25, 0.1], '#2f3338'), ball(around(0, 0.9), [0.9, h + 0.35], around(d * 0.2, 0.9), '#b9c4bb'),
  ],
  /** A can of brushed steel with a black lid. */
  steelbin: (w, h, d) => [soft([-w / 2, w / 2], [0.08, h - 0.12], [-d / 2, d / 2], 'steel', stop), box([-w / 2 + 0.02, w / 2 - 0.02], [0, 0.08], [-d / 2 + 0.02, d / 2 - 0.02], '#2b2e34'), box([-w / 2, w / 2], [h - 0.12, h], [-d / 2, d / 2], '#3a3d44'), box(around(0, 0.5), [0.02, 0.07], [d / 2, d / 2 + 0.12], '#8b9099')],
  /** Two black rails with rakes, shovels and a hoe hanging from them. */
  yardtools(w, h, d) {
    const z = -d / 2 + 0.2
    const heads = ['shovel', 'spade', 'leaf', 'rake', 'shovel', 'hoe'] as const
    return [
      ...[h * 0.52, h * 0.84].map((y) => box([-w / 2, w / 2], around(y, 0.1), [-d / 2, -d / 2 + 0.08], '#24262b')),
      ...heads.flatMap((kind, i): Part[] => {
        const x = -w / 2 + 0.25 + (i * (w - 0.5)) / (heads.length - 1)
        const [lo, hi] = [0.35 + (i % 3) * 0.2, h - 0.75 + (i % 2) * 0.2]
        const c = ['#8f5b33', '#b0452f', '#e0a02c', '#24262b', '#a86c3a', '#8b9099'] as const
        const pole = round(around(x, 0.1), [lo, hi], around(z, 0.1), c[i])
        const metal = i % 2 ? '#5b6068' : '#747b84'
        if (kind === 'leaf') return [pole, { ...box(around(x, 0.95), [hi, hi + 0.55], around(z, 0.05), '#3a3d44'), form: 'front', side: [[x - 0.05, hi], [x + 0.05, hi], [x + 0.48, hi + 0.5], [x - 0.48, hi + 0.5]] }]
        if (kind === 'rake') return [pole, box(around(x, 0.8), [hi, hi + 0.08], around(z, 0.08), metal), ...range(7).map((k) => box(around(x - 0.36 + k * 0.12, 0.03), around(hi + 0.02, 0.05), [z, z + 0.24], metal, { bare: true }))]
        if (kind === 'hoe') return [pole, box(around(x, 0.42), [hi, hi + 0.1], [z, z + 0.3], metal)]
        return [pole, { ...box(around(x, 0.55), [hi - 0.1, hi + 0.75], around(z, 0.06), metal), form: 'front', side: [[x - 0.26, hi], [x + 0.26, hi], [x + 0.26, hi + 0.45], [x, hi + (kind === 'spade' ? 0.5 : 0.75)], [x - 0.26, hi + 0.45]] }]
      }),
    ]
  },
  /** A mower to walk behind, its handle folded up. */
  mower: (w, h, d) => [
    ...[-1, 1].flatMap((i) => [-1, 1].map((k) => roll(around(i * (w / 2 - 0.09), 0.18), [0, 0.62], around(k * (d / 2 - 0.5) - 0.2, 0.62), '#1f2126'))), soft([-w / 2 + 0.2, w / 2 - 0.2], [0.25, 0.85], [-d / 2, d / 2 - 0.5], '#2b2e34', stop), soft(around(0, w * 0.5), [0.85, 1.3], around(-0.35, 1), '#5b6068'),
    ...[-1, 1].map((i): Part => ({ ...box(around(i * (w / 2 - 0.16), 0.07), [0.6, h], [-0.2, d / 2], '#24262b'), form: 'side', side: [[0.3, 0.6], [0.4, 0.6], [d / 2, h], [d / 2 - 0.1, h]] })), roll([-w / 2 + 0.12, w / 2 - 0.12], [h - 0.05, h + 0.05], [d / 2 - 0.1, d / 2], '#24262b'), box(around(0, 0.5), [h - 0.12, h + 0.1], [d / 2 - 0.16, d / 2 + 0.02], '#8b9099'),
  ],
  /** Two folded tables of raw plywood, leaning on each other. */
  plytables: (w, h, d) => [
    ...[0, 1].map((i): Part => ({ ...box([-w / 2 + i * 0.12, w / 2 - i * 0.2], [0, h - i * 0.12], [-d / 2, d / 2], i ? '#c99a5c' : '#dcb377', stop), form: 'side', side: [[d / 2 - 0.12 - i * 0.36, 0], [d / 2 - i * 0.36, 0], [-d / 2 + 0.42 - i * 0.24, h - i * 0.12], [-d / 2 + 0.3 - i * 0.24, h - i * 0.12]] })),
    ...[-0.36, -0.12, 0.12, 0.36].map((u) => box(around(w * u, 0.06), [0.02, 0.1], [d / 2 - 0.3, d / 2 + 0.25], '#aeb3b9', { bare: true })),
  ],
  /** A mat of black rubber. */
  rubbermat: (w, h, d) => [box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], '#3a3432'), ...range(6).map((i) => box([-w / 2 + 0.15, w / 2 - 0.15], [h, h + 0.005], around(-d / 2 + ((i + 0.5) * d) / 6, 0.05), '#554c48', { bare: true }))],
  /** The cover of the vault under the sidewalk where the street gets its internet: gray and rough, bolted down, with an orange mark. Nothing like the green lid over a sprinkler valve. */
  fibervault: (w, h, d) => [
    box([-w / 2 - 0.12, w / 2 + 0.12], [0, h * 0.6], [-d / 2 - 0.12, d / 2 + 0.12], '#8f9296'), box([-w / 2, -0.015], [0, h], [-d / 2, d / 2], '#6a6e74'), box([0.015, w / 2], [0, h], [-d / 2, d / 2], '#6a6e74'),
    ...[-1, 1].flatMap((i) => [-1, 1].map((k) => round(around(i * (w / 2 - 0.16), 0.13), [h, h + 0.02], around(k * (d / 2 - 0.16), 0.13), '#c7ccd1'))), ...[-1, 1].map((i) => box(around(i * w * 0.25, 0.3), [h, h + 0.012], around(d * 0.34, 0.09), '#1f2126')),
    ...[-1, 1].flatMap((i) => range(4).map((k) => box(around(i * w * 0.27, w * 0.3), [h, h + 0.008], around(-d * 0.3 + k * 0.17, 0.035), '#565a60', { bare: true }))),
    // a cable that parts in three
    ...([[[-0.3, 0.03], [0, 0.03], [0, -0.03], [-0.3, -0.03]], [[0, 0.03], [0.3, 0.2], [0.3, 0.14], [0, -0.03]], [[0, 0.03], [0.32, 0.03], [0.32, -0.03], [0, -0.03]], [[0, 0.03], [0.3, -0.14], [0.3, -0.2], [0, -0.03]]] as Point[][]).map((side): Part => ({ form: 'flat', x: [-0.4, 0.4], y: [h, h + 0.02], z: [-0.3, 0.3], tone: '#f2801e', side: side.map(([x, z]): Point => [x * 1.3, z * 1.3 + 0.2]) })),
  ],
  /**
   * A trapdoor in the floor that nobody remembers putting there: a square frame of dark steel, as flat as a doorstep, with a little screen in it.
   * The lid and what lies under it are drawn in using.ts, since they move.
   */
  /** What one keeps one's things in: sheet metal, and two doors with slots in them. What it says on it is put up in game/work/lab.ts. */
  locker(w, h, d) {
    const [dark, body, door] = ['#23506b', '#2f7196', '#3f8fb8'] as const
    return [
      box([-w / 2, w / 2], [0.05 * h, h], [-d / 2, d / 2 - 0.08], body, stop), box([-w / 2, w / 2], [0.82 * h, h], [d / 2 - 0.08, d / 2 - 0.02], dark),
      ...[-1, 1].flatMap((k) => [
        box(around((k * w) / 4, w / 2 - 0.12), [0.07 * h, 0.8 * h], [d / 2 - 0.08, d / 2 - 0.02], door), box(around(k * 0.24, 0.12), [0.4 * h, 0.52 * h], [d / 2 - 0.02, d / 2 + 0.06], '#f0b92e'),
        ...[0.12, 0.66, 0.7, 0.74].map((y) => box(around((k * w) / 4, 0.75), [h * y, h * y + 0.08], [d / 2 - 0.02, d / 2], dark)),
        ...[-1, 1].map((i) => box(around(k * (w / 2 - 0.2), 0.2), [0, 0.05 * h], around(i * (d / 2 - 0.2), 0.2), '#23262f')),
      ]),
    ]
  },
  hatch(w, h, d) {
    const [steel, dark] = ['#59626d', '#2b3037'] as const
    const [U, V, e] = [w / 2, d / 2, 0.24]
    return [
      ...[-1, 1].map((i) => box(i < 0 ? [-U, e - U] : [U - e, U], [0, h], [-V, V], steel)), ...[-1, 1].map((i) => box([e - U, U - e], [0, h], i < 0 ? [-V, e - V] : [V - e, V], steel)),
      ...[-1, 1].flatMap((i) => [-1, 0, 1].map((k) => round(around(i * (U - e / 2), 0.09), [h, h + 0.02], around(k * (V - e / 2), 0.09), '#aab3bc'))),
      box(around(U * 0.5, 0.62), [h, h + 0.03], around(V - e / 2, 0.2), dark), box(around(U * 0.5 - 0.1, 0.36), [h + 0.03, h + 0.036], around(V - e / 2, 0.13), '#8dff5a', { bare: true }),
    ]
  },
  /** What a shed looks like from inside under its roof: plywood, rafters, a vent in the gable and one long lamp. Its slope is that of the roof over it. */
  shedroof(w, h, d) {
    const [ply, beam] = ['#b8713d', '#8d5630'] as const
    const slope = 0.417
    const eave = h - (w / 2) * slope
    const half = (i: number, low: number, z: Span, c: Tone, more: Partial<Part> = {}): Part => ({ ...box(i < 0 ? [-w / 2, 0] : [0, w / 2], [eave - low, h], z, c, more), form: 'front', side: [[(i * w) / 2, eave - low], [0, h - low], [0, h], [(i * w) / 2, eave]] })
    return [
      ...[-1, 1].map((i) => half(i, 0.05, [-d / 2, d / 2], ply)), ...range(6).flatMap((k) => [-1, 1].map((i) => half(i, 0.42, around(-d / 2 + 0.1 + (k * (d - 0.2)) / 5, 0.14), beam))),
      ...[-1, 1].map((k): Part => ({ ...box([-w / 2, w / 2], [eave - 0.6, h], around(k * (d / 2 - 0.02), 0.04), ply), form: 'front', side: [[-w / 2, eave - 0.6], [w / 2, eave - 0.6], [w / 2, eave], [0, h], [-w / 2, eave]] })),
      box(around(-0.6, 1), [h - 1.35, h - 1.05], [-d / 2 + 0.02, -d / 2 + 0.05], '#bfe0ea'), box(around(-0.6, 0.05), [h - 1.35, h - 1.05], [-d / 2 + 0.05, -d / 2 + 0.07], beam),
      ...[-0.1, 0.1].map((x) => box(around(x, 0.12), [h - 0.62, h - 0.5], around(-0.6, 4), '#fdfaf0')), box(around(0, 0.34), [h - 0.5, h - 0.4], around(-0.6, 4.1), '#e9e6dc'),
    ]
  },
  /** A blind of wooden slats, let down halfway. */
  blinds: (w, h, d) => [box([-w / 2, w / 2], [h - 0.18, h], [-d / 2, d / 2], '#9a5a30'), ...range(Math.floor((h - 0.3) / 0.17)).map((i) => box([-w / 2 + 0.04, w / 2 - 0.04], [h - 0.34 - i * 0.17, h - 0.22 - i * 0.17], [-d / 2 + 0.03, d / 2 - 0.02], i % 2 ? '#b87444' : '#ad6a3c', { bare: true })), box([-w / 2, w / 2], [0, 0.1], [-d / 2, d / 2], '#9a5a30')],
  /** Deep black bins stacked over each other, open to the front, full of whatever a garage collects; two shovels lean on them. */
  binrack(w, h, d) {
    const black = '#23252a'
    const each = h / 3
    const stuff = ['#d9e23c', '#3f9a5c', '#e2662c', '#e9e4d6', '#d5402f', '#3b6fb5', '#f0b92e', '#8b9099', '#c98f52'] as const
    return [
      ...range(3).flatMap((r): Part[] => {
        const y = r * each
        return [
          box([-w / 2, w / 2], [y + 0.1, y + 0.18], [-d / 2, d / 2 - 0.15], black, stop), box([-w / 2, w / 2], [y + 0.1, y + each - 0.12], [-d / 2, -d / 2 + 0.07], black, stop), box([-w / 2, w / 2], [y + 0.1, y + 0.62], [d / 2 - 0.2, d / 2 - 0.12], black, stop),
          ...[-1, 1].map((i): Part => ({ ...box(i < 0 ? [-w / 2, -w / 2 + 0.08] : [w / 2 - 0.08, w / 2], [y, y + each], [-d / 2, d / 2], black), form: 'side', side: [[-d / 2, y + 0.02], [d / 2 - 0.12, y + 0.02], [d / 2 - 0.12, y + 0.62], [d / 2 - 0.5, y + each - 0.1], [-d / 2, y + each - 0.02]], stop: true })),
          ...range(7).map((i): Part => { const c = stuff[(i * 2 + r * 3) % stuff.length]; const [x, up, z] = [-w / 2 + 0.3 + (i * (w - 0.6)) / 6, y + 0.62 + ((i * 5 + r) % 4) * 0.14, ((i + r) % 3) * 0.3 - 0.35]; return (i + r) % 3 ? box(around(x, 0.36), [y + 0.2, up], around(z, 0.4), c, { turn: (i * 37) % 50 - 25 }) : ball(around(x, 0.52), [y + 0.2, up + 0.2], around(z, 0.5), c) }),
        ]
      }),
      ...[0.18, 0.42].flatMap((x, i) => { const at = w / 2 + x - 0.05; return [round(around(at, 0.09), [0.9, 3.5 + i * 0.4], around(d / 2 - 0.35, 0.09), i ? '#8b9099' : '#5b6068'), box(around(at, 0.34), [3.5 + i * 0.4, 3.62 + i * 0.4], around(d / 2 - 0.35, 0.1), '#f0a52e'), box(around(at, 0.1), [0.05, 1.1], around(d / 2 - 0.35, 0.75), i ? '#f0b92e' : '#2b2e34')] }),
    ]
  },
  /** Black cabinets under a steel top, with long handles. */
  garagecab(w, h, d) {
    const [black, face] = ['#1b1c20', '#26282d'] as const
    const n = Math.max(1, Math.round(w / 2))
    return [
      box([-w / 2, w / 2], [0.25, h - 0.12], [-d / 2, d / 2 - 0.1], black, stop), box([-w / 2 + 0.1, w / 2 - 0.1], [0, 0.25], [-d / 2, d / 2 - 0.3], '#121316'), box([-w / 2 - 0.05, w / 2 + 0.05], [h - 0.12, h], [-d / 2, d / 2], 'steel', stop),
      ...split([-w / 2, w / 2], n, 0.06).flatMap((x) => [
        box(x, [h - 0.72, h - 0.2], [d / 2 - 0.1, d / 2 - 0.04], face), box([x[0] + 0.12, x[1] - 0.12], [h - 0.63, h - 0.29], [d / 2 - 0.04, d / 2 - 0.02], black), box(around((x[0] + x[1]) / 2, 0.9), around(h - 0.46, 0.05), [d / 2 - 0.02, d / 2 + 0.05], 'steel', { bare: true }),
        ...split(x, 2, 0.04).flatMap((q, i) => [box(q, [0.3, h - 0.78], [d / 2 - 0.1, d / 2 - 0.04], face), box([q[0] + 0.12, q[1] - 0.12], [0.45, h - 0.92], [d / 2 - 0.04, d / 2 - 0.02], black), box(around(i ? q[0] + 0.07 : q[1] - 0.07, 0.05), [h - 1.7, h - 0.95], [d / 2 - 0.02, d / 2 + 0.05], 'steel', { bare: true })]),
      ]),
      // a coil of yellow cord that never got put away
      ...range(3).map((i) => round(around(w * 0.4, 0.8 - i * 0.12), [h + i * 0.07, h + 0.08 + i * 0.07], around(0.2, 0.8 - i * 0.12), '#f0c52e')),
    ]
  },
  /** A board to write on, with lists nobody but the writer can read. */
  whiteboard: (w, h, d) => [
    box([-w / 2, w / 2], [0, h], [-d / 2, d / 2 - 0.05], '#b9bec4'), box([-w / 2 + 0.07, w / 2 - 0.07], [0.07, h - 0.07], [d / 2 - 0.05, d / 2 - 0.03], '#fafbfa'), box([-w / 2 + 0.3, w / 2 - 0.3], [0, 0.06], [d / 2 - 0.05, d / 2 + 0.15], '#b9bec4'),
    ...range(9).map((i) => { const [col, row] = [i % 2, Math.floor(i / 2)]; const x = -w * 0.36 + col * w * 0.44; return box([x, x + w * (0.12 + ((i * 7) % 5) * 0.035)], around(h * 0.84 - row * h * 0.15 - col * 0.1, 0.035), [d / 2 - 0.03, d / 2 - 0.025], (['#3b6fb5', '#d5402f', '#2b2e34'] as const)[i % 3], { bare: true }) }),
  ],
  /** An air conditioner that sits in a window. */
  windowac: (w, h, d) => [
    box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], '#e8e4d8'), ...split([0.12, h - 0.35], 7, 0.05).map((y) => box([-w / 2 + 0.1, w / 2 - 0.1], y, [d / 2, d / 2 + 0.03], '#cfcabc', { bare: true })), box([-w / 2 + 0.1, w / 2 - 0.1], [h - 0.28, h - 0.08], [d / 2, d / 2 + 0.03], '#bdb8aa'), box(around(w * 0.3, 0.3), around(h - 0.18, 0.09), [d / 2 + 0.03, d / 2 + 0.04], '#3b3c42', { bare: true }),
  ],
  /** A low table of dark wood with a top like a flower. */
  clover(w, h, d) {
    const petal = (k: number): Point[] => range(48).map((i) => { const a = (i / 48) * Math.PI * 2; const r = k * (0.9 + 0.1 * Math.abs(Math.cos(a * 4))); return [(Math.cos(a) * r * w) / 2, (Math.sin(a) * r * d) / 2] })
    return [{ ...box([-w / 2, w / 2], [h - 0.14, h], [-d / 2, d / 2], '#7a3f22', stop), form: 'flat', side: petal(1) }, { ...box([-w / 2, w / 2], [h, h + 0.015], [-d / 2, d / 2], '#96532d', { bare: true }), form: 'flat', side: petal(0.78) }, round(around(0, 0.4), [0.2, h - 0.14], around(0, 0.4), '#5f2f19'), ...range(4).map((i) => box(around(0, 0.16), [0, 0.24], [0, w * 0.36], '#5f2f19', { turn: 45 + i * 90 }))]
  },
  /** A slab of solid wood without legs: it lies on units of drawers. */
  desktop: (w, h, d) => [box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], '#cfa56c', stop)],
  /** A mat as large as the desk, with a stitched edge. */
  deskmat: (w, h, d) => [box([-w / 2, w / 2], [0, h * 0.7], [-d / 2, d / 2], '#1d1f24'), box([-w / 2 + 0.05, w / 2 - 0.05], [h * 0.7, h], [-d / 2 + 0.05, d / 2 - 0.05], '#33363e', { bare: true })],
  /** Five drawers of the same height, with a scoop out of the top of each to pull it by. */
  drawers5: (w, h, d) => [box([-w / 2, w / 2], [0, h], [-d / 2, d / 2 - 0.05], '#f1eee6', stop), ...split([0.14, h - 0.03], 5, 0.03).flatMap((y) => [box([-w / 2 + 0.03, w / 2 - 0.03], y, [d / 2 - 0.05, d / 2], '#f8f5ee'), box(around(0, w * 0.36), [y[1] - 0.08, y[1] - 0.02], [d / 2, d / 2 + 0.006], '#3b3c42')])],
  drawers: (w, h, d) => [box([-w / 2, w / 2], [0, h], [-d / 2, d / 2 - 0.05], '#f1eee6', stop), ...[[0.06, h * 0.42], [h * 0.44, h * 0.62], [h * 0.64, h * 0.8], [h * 0.82, h - 0.04]].flatMap((y) => [box([-w / 2 + 0.03, w / 2 - 0.03], y as Span, [d / 2 - 0.05, d / 2], '#f8f5ee'), box(around(0, w * 0.36), [y[1] - 0.09, y[1] - 0.03], [d / 2, d / 2 + 0.006], '#3b3c42')])],
  /** Panels of foam against the echo, six-sided and ribbed, some blue and some black. */
  foam(w, h, d) {
    const r = h / 5.6
    const [blue, black] = ['#3355a8', '#2e3036'] as const
    const across = Math.floor((w - 0.5 * r) / (1.5 * r))
    return range(across).flatMap((i) => range(3).flatMap((j): Part[] => {
      // the wall shows where the screens hang
      if ((i * 5 + j * 3) % 4 === 1 && j !== 1) return []
      const [x, y] = [-w / 2 + r + i * 1.5 * r, r + j * r * 1.75 + (i % 2) * r * 0.87]
      if (y + r > h) return []
      const six = (k: number): Point[] => range(6).map((m) => [x + Math.cos((m * Math.PI) / 3) * r * k, y + Math.sin((m * Math.PI) / 3) * r * k])
      const tone = (i === across - 1 && !j) || (i * 2 + j) % 7 === 5 ? black : blue
      const rib = (k: number): Part => {
        const [a, t] = [r * 0.86 * (k * 0.36 - 0.72), r * 0.17]
        return { ...box([x - r, x + r], [y - r, y + r], [-d / 2 + 0.1, d / 2 - 0.05], tone), form: 'front', side: [[x - r * 0.72, y + a - r * 0.05], [x, y + a + r * 0.32], [x + r * 0.72, y + a - r * 0.05], [x + r * 0.72, y + a - r * 0.05 + t], [x, y + a + r * 0.32 + t], [x - r * 0.72, y + a - r * 0.05 + t]] }
      }
      return [{ ...box([x - r, x + r], [y - r, y + r], [-d / 2, -d / 2 + 0.1], tone), form: 'front', side: six(0.96) }, ...range(4).map(rib)]
    }))
  },
  // ---------- walls and cases of a kind of their own ----------
  /** One wall of a room in a paint of its own. */
  copperwall: (w, h, d) => [box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], '#a8764a', { bare: true })],
  darkwall: (w, h, d) => [box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], '#3d3e45', { bare: true })],
  /** A white bookcase: books, frames and keepsakes on four boards, a cupboard at its foot, and more on top. */
  whitecase(w, h, d) {
    const white: Tone = '#f4f1ea'
    const [x0, x1, foot] = [-w / 2 + 0.08, w / 2 - 0.08, h * 0.26]
    const each = (h - foot) / 4
    return [
      ...[-1, 1].map((i) => box(around(i * (w / 2 - 0.04), 0.08), [0, h], [-d / 2, d / 2], white, stop)), box([x0, x1], [0, h], [-d / 2, -d / 2 + 0.05], white, stop),
      box([x0, x1], [0, foot], [-d / 2 + 0.05, d / 2 - 0.05], white, stop), ...split([x0, x1], 2, 0.03).flatMap((x, i) => [box(x, [0.1, foot - 0.03], [d / 2 - 0.05, d / 2 - 0.01], '#fbf9f3'), handle(i ? x[0] + 0.1 : x[1] - 0.1, foot - 0.35, d / 2 - 0.01, 0.22, true)]),
      ...range(5).map((i) => box([x0, x1], [foot + each * i - 0.08, foot + each * i], [-d / 2, d / 2], white, stop)),
      ...range(4).flatMap((r) => {
        const y = foot + each * r
        const half = r % 2 ? 0.1 : -0.12
        return [...books(r % 2 ? [half, x1 - 0.05] : [x0 + 0.05, half], y, [-d / 2 + 0.12, d / 2 - 0.2], each * 0.72, r + 3), ...(r % 2 ? [box(around(x0 + 0.42, 0.52), [y, y + 0.66], [-0.1, -0.04], 'black'), box(around(x0 + 0.42, 0.4), [y + 0.06, y + 0.6], [-0.04, -0.03], '#c9b9a4'), ball(around(x0 + 0.72, 0.26), [y, y + 0.26], around(0.24, 0.26), '#4fa37c')] : [round(around(half + 0.38, 0.24), [y, y + 0.34], around(0.05, 0.24), '#3f5e86'), ...[-1, 0, 1].map((k) => ball(around(half + 0.38 + k * 0.11, 0.2), [y + 0.36 + (k ? 0 : 0.1), y + 0.56 + (k ? 0 : 0.1)], around(0.05, 0.2), '#c2383f'))])]
      }),
      // a rose under glass and a stack of magazines
      round(around(0.1, 0.42), [h, h + 0.06], around(0, 0.42), 'black'), round(around(0.1, 0.03), [h + 0.06, h + 0.36], around(0, 0.03), 'leaf'), ball(around(0.1, 0.18), [h + 0.32, h + 0.5], around(0, 0.18), '#d0637c'),
      ...range(4).map((i) => box(around(w * 0.32 + some(i) * 0.05, 0.62), [h + i * 0.05, h + 0.045 + i * 0.05], around(0, 0.74), SPINES[(i * 3) % 10])),
    ]
  },
  /** Black shelves full of black bins, each with a metal eye to pull it by and a label nobody else can read. What doesn't fit is on top. */
  labbins(w, h, d) {
    const [cols, rows, top] = [Math.max(1, Math.round(w / 1.22)), Math.max(2, Math.round(h / 0.66)), 0.04]
    const [x, y] = [split([-w / 2 + 0.04, w / 2 - 0.04], cols, 0.05), split([0.05, h - top], rows, 0.05)]
    const loose = (c: number, r: number) => cols > 2 && ((c === 1 && r === rows - 3) || (r === 3 && c < 2))
    return [
      box([-w / 2, w / 2], [0, h], [-d / 2, -d / 2 + 0.04], '#17181c', stop), ...range(cols + 1).map((i) => box(around(-w / 2 + 0.02 + ((w - 0.04) * i) / cols, 0.04), [0, h], [-d / 2, d / 2], '#1b1c21', stop)), ...range(rows + 1).map((i) => box([-w / 2, w / 2], around(0.025 + ((h - 0.05) * i) / rows, 0.04), [-d / 2, d / 2], '#1b1c21')),
      ...y.flatMap((b, r) => x.flatMap((a, c): Part[] => {
        const m = (a[0] + a[1]) / 2
        // cables and keyboards, where no bin is
        if (loose(c, r)) return [box([a[0] + 0.1, a[1] - 0.05], [b[0], b[0] + 0.09], [-0.2, d / 2 - 0.1], r === 3 ? '#c9ced6' : '#33363f'), roll([a[0] + 0.15, a[1] - 0.2], [b[0] + 0.1, b[0] + 0.24], around(d * 0.2, 0.14), r === 3 ? '#33363f' : '#e8e6df')]
        const out = some(c * 5 + r * 3) * 0.05
        return [box(a, [b[0], b[1] - 0.07], [-d / 2 + 0.1, d / 2 - 0.06 + out], '#26272d'), box(around(m, 0.34), around(b[1] - 0.17, 0.09), [d / 2 - 0.06 + out, d / 2 - 0.03 + out], 'steel'), box(around(m, 0.2), around(b[1] - 0.17, 0.03), [d / 2 - 0.03 + out, d / 2 - 0.025 + out], '#0f1013', { bare: true }), box(around(m + 0.02, 0.36), [b[0] + 0.05, b[0] + 0.24], [d / 2 - 0.06 + out, d / 2 - 0.045 + out], '#f3f1ea', { bare: true }), box(around(m, 0.22), around(b[0] + 0.15, 0.02), [d / 2 - 0.045 + out, d / 2 - 0.04 + out], '#3a3c44', { bare: true })]
      })),
      ...(w > 2 ? [box([-w / 2 + 0.05, -w / 2 + 1.05], [h, h + 0.34], [-0.3, 0.45], '#4a4fb5'), box([-w / 2 + 0.1, -w / 2 + 0.95], [h + 0.34, h + 0.64], [-0.28, 0.4], '#5d62cc'), ball([-w / 2 + 0.1, -w / 2 + 1.1], [h + 0.6, h + 1.35], [-0.45, 0.3], '#c8352f'), soft([-0.35, w / 2 - 0.15], [h, h + 0.55], [-0.35, d / 2 - 0.1], '#22232a'), soft([-0.5, 0.35], [h + 0.45, h + 0.75], [-0.2, 0.4], '#8b8e96')] : []),
    ]
  },
  /** A low one with larger bins, and what one locks away on top of it. */
  labsafe(w, h, d) {
    const [m, top] = [-w / 2 + w * 0.47, h * 0.62]
    const bin = (x: Span, y: Span) => [box(x, y, [-d / 2 + 0.08, d / 2 - 0.05], '#26272d'), round(around((x[0] + x[1]) / 2, 0.16), around((y[0] + y[1]) / 2 + 0.05, 0.16), [d / 2 - 0.05, d / 2 - 0.02], 'steel')]
    return [
      box([-w / 2, w / 2], [0, top], [-d / 2, -d / 2 + 0.04], '#17181c', stop), ...[-w / 2 + 0.02, m, w / 2 - 0.02].map((x) => box(around(x, 0.04), [0, top], [-d / 2, d / 2], '#1b1c21', stop)), ...[0.02, top / 2, top - 0.02].map((y) => box([-w / 2, w / 2], around(y, 0.05), [-d / 2, d / 2], '#1b1c21', stop)),
      ...[0, 1].flatMap((k) => { const y = (k * top) / 2 + 0.06; const tall = top / 2 - 0.12; return [...split([y, y + tall], 2, 0.05).flatMap((v) => bin([-w / 2 + 0.06, m - 0.04], v)), ...bin([m + 0.04, w / 2 - 0.06], [y, y + tall])] }),
      // a box for papers with something pink on it, a safe, and two cases
      box([-w / 2 + 0.05, m - 0.02], [top, top + 0.42], [-0.35, 0.4], '#5b5f5e'), box(around((-w / 2 + m) / 2, 0.42), [top + 0.12, top + 0.36], [0.4, 0.44], '#22242a'), soft([-w / 2 + 0.08, m - 0.06], [top + 0.42, top + 0.66], [-0.25, 0.3], '#e58ba4'),
      box([m + 0.02, w / 2 - 0.02], [top, top + 0.8], [-0.4, 0.42], '#6c7885'), box([m + 0.32, w / 2 - 0.3], [top + 0.38, top + 0.62], [0.42, 0.46], '#1a1c22'), box(around(m + 0.44, 0.1), around(top + 0.5, 0.1), [0.46, 0.48], '#6fd6ff', { bare: true }),
      box([m - 0.1, w / 2], [top + 0.8, top + 1.18], [-0.35, 0.42], '#23242a'), ...[-1, 1].map((k) => box(around((m + w / 2) / 2 + k * 0.28, 0.12), around(top + 1, 0.12), [0.42, 0.45], '#c9b27a')), box([m + 0.05, w / 2 - 0.05], [top + 1.18, h], [-0.3, 0.38], '#17181c'),
    ]
  },
  /** A hard case on wheels, stood on its end. */
  suitcase: (w, h, d) => [box([-w / 2, w / 2], [0.15, h - 0.12], [-d / 2, d / 2], '#22242a', stop), ...range(6).map((i) => box([-w / 2 - 0.02, w / 2 + 0.02], around(0.4 + ((h - 0.8) * i) / 5, 0.05), [-d / 2 - 0.02, d / 2 + 0.02], '#32353d')), ...[-1, 1].map((k) => ball(around(k * (w / 2 - 0.15), 0.18), [0, 0.18], around(0, 0.18), '#111216')), box(around(0, w * 0.4), [h - 0.12, h - 0.04], around(-d * 0.2, 0.1), '#4a4e58')],
  /** A vacuum on a stick, the color of a tennis ball. */
  stickvac: (w, h, d) => [box(around(0, w), [0, 0.12], [-d / 2, d / 2], '#2a2c33', stop), round(around(0, 0.1), [0.1, h * 0.55], around(0, 0.1), '#3a3d46'), round(around(0, 0.36), [h * 0.52, h * 0.74], around(0, 0.36), '#5b606b'), round(around(0, 0.32), [h * 0.74, h * 0.86], around(0, 0.32), '#c6e02e'), box(around(0, 0.14), [h * 0.84, h], [-0.05, 0.1], '#c6e02e'), box(around(0, 0.16), [h * 0.78, h * 0.86], [0.1, 0.3], '#2a2c33')],
  /** A watercolor in a black frame: a door that stands on a hill by itself, open a hand wide, and somebody small on the way up to it. */
  watercolor(w, h, d) {
    const [front, u, v] = [d / 2, w - 0.16, h - 0.16]
    const on = (side: Point[], tone: Tone, k: number) => sheet(side.map(([x, y]): Point => [x * u, h / 2 + y * v]), [front + k * 0.003, front + k * 0.003 + 0.002], tone, { bare: true })
    const blot = (x: number, y: number, rx: number, ry: number, tone: Tone, k: number, n = 14) => on(oval(x, y, rx, ry, n), tone, k)
    return [
      box([-w / 2, w / 2], [0, h], [-d / 2, front], '#17181c'), box([-u / 2, u / 2], [h / 2 - v / 2, h / 2 + v / 2], [front, front + 0.002], '#f7f4ea', { bare: true }),
      on([[-0.36, -0.38], [-0.38, 0.37], [-0.18, 0.41], [0.08, 0.38], [0.36, 0.41], [0.38, 0.05], [0.36, -0.39], [0.1, -0.41]], '#c9d6e6', 1), on([[-0.36, -0.38], [-0.37, 0.12], [-0.12, 0.17], [0.16, 0.1], [0.37, 0.16], [0.36, -0.39], [0.1, -0.41]], '#f2cfae', 2), blot(-0.23, 0.27, 0.07, 0.055, '#fbf3d9', 3),
      on([[-0.37, -0.08], [-0.2, 0.02], [0.02, -0.03], [0.2, 0.04], [0.37, -0.02], [0.36, -0.39], [0.1, -0.41], [-0.36, -0.38]], '#9db7b0', 3), on([[-0.38, -0.2], [-0.12, -0.12], [0.08, 0.01], [0.24, 0], [0.37, -0.1], [0.36, -0.39], [0.1, -0.41], [-0.36, -0.38]], '#7da05e', 4),
      // the way up, the door, and the light that comes out of it
      on([[-0.16, -0.4], [-0.02, -0.4], [0.05, -0.24], [0.15, -0.1], [0.17, 0], [0.13, 0], [0.09, -0.1], [-0.05, -0.24]], '#e8d9a8', 5), on([[0.09, -0.01], [0.21, -0.01], [0.21, 0.24], [0.09, 0.24]], '#5a4a58', 6), on([[0.105, 0], [0.195, 0], [0.195, 0.225], [0.105, 0.225]], '#fdf0b8', 7), on([[0.135, -0.015], [0.195, 0], [0.195, 0.225], [0.135, 0.215]], '#3f6fb8', 8), blot(0.147, 0.1, 0.008, 0.008, '#fdf0b8', 9, 8),
      on([[-0.055, -0.29], [-0.02, -0.29], [-0.022, -0.21], [-0.05, -0.21]], '#c9542f', 7), blot(-0.037, -0.19, 0.016, 0.017, '#5a4636', 8, 10),
    ]
  },
  /** White shelves up to the ceiling with what one is proud of. look: which half of the collection. */
  heroshelf(w, h, d, look = 0) {
    const white: Tone = '#f3f4f3'
    const back = -d / 2
    const [gold, red, dark, iron, green] = ['#d9a532', '#c4452f', '#23252c', '#8b939e', '#7dff5a'] as const
    const boards = [0.32, 1.14, 1.96, 2.78, 3.6].filter((y) => y < h - 0.3)
    const stand = (y: number, wide = 0.36) => box(around(0.02, wide), [y, y + 0.07], around(0.05, 0.3), '#17181c')
    const at = (side: Point[], y: number): Point[] => side.map(([a, b]): Point => [a, y + b])
    const things: ((y: number) => Part[])[] = look ? [
      // a rocket on its pad
      (y) => [stand(y, 0.46), round(around(0.02, 0.2), [y + 0.13, y + 0.5], around(0.05, 0.2), '#eceae4'), round(around(0.02, 0.205), [y + 0.27, y + 0.32], around(0.05, 0.205), red), round(around(0.02, 0.2), [y + 0.5, y + 0.68], around(0.05, 0.2), red, { foot: 1 }), ...[-1, 1].map((k) => sheet(at([[0.02 + k * 0.09, 0.3], [0.02 + k * 0.2, 0.16], [0.02 + k * 0.2, 0.07], [0.02 + k * 0.09, 0.14]], y), [0.03, 0.07], red)), disc(0.02, y + 0.43, 0.04, 0.155, '#4aa6c9')],
      // a world with a ring around it
      (y) => [stand(y), round(around(0.02, 0.035), [y + 0.07, y + 0.22], around(0.05, 0.035), iron), ball(around(0.02, 0.32), [y + 0.2, y + 0.52], around(0.05, 0.32), '#d98a5a'), box(around(0.02, 0.62), around(y + 0.36, 0.022), around(0.05, 0.5), gold), ball(around(0.27, 0.07), [y + 0.5, y + 0.57], around(0.05, 0.07), '#c9d6e6')],
      // something that landed on three legs
      (y) => [...[-1, 0, 1].map((k) => sheet(at([[0.02 + k * 0.2 - 0.015, 0], [0.02 + k * 0.2 + 0.03, 0], [0.02 + k * 0.08 + 0.02, 0.26], [0.02 + k * 0.08 - 0.015, 0.26]], y), k ? [0.02, 0.05] : [0.14, 0.17], iron)), round(around(0.02, 0.46), [y + 0.22, y + 0.34], around(0.05, 0.36), '#5f8f7a', { foot: 0.7 }), ball(around(0.02, 0.28), [y + 0.27, y + 0.52], around(0.05, 0.26), '#a9d8e6'), ...[-0.12, 0.02, 0.16].map((x) => disc(x, y + 0.285, 0.018, 0.23, gold))],
      // a robot of tin, with the key in its back
      (y) => [...[-0.08, 0.12].map((x) => box(around(x, 0.1), [y, y + 0.14], around(0.05, 0.14), dark)), box(around(0.02, 0.32), [y + 0.13, y + 0.4], around(0.05, 0.2), '#5a88a8'), box(around(0.02, 0.24), [y + 0.42, y + 0.6], around(0.05, 0.18), '#7fa6bf'), ...[-0.04, 0.08].map((x) => disc(x, y + 0.52, 0.028, 0.142, gold)), disc(0.02, y + 0.27, 0.06, 0.152, '#f7f4ea'), ...[-1, 1].map((k) => box(around(0.02 + k * 0.2, 0.07), [y + 0.18, y + 0.38], around(0.05, 0.09), dark)), round(around(0.02, 0.02), [y + 0.6, y + 0.7], around(0.05, 0.02), iron), ball(around(0.02, 0.06), [y + 0.68, y + 0.74], around(0.05, 0.06), red)],
      (y) => [round(around(0.02, 0.3), [y, y + 0.36], around(0.02, 0.3), '#3d4a66'), round(around(0.02, 0.33), [y + 0.36, y + 0.43], around(0.02, 0.33), gold)],
    ] : [
      // a sock with three heels, framed as it deserves
      (y) => [stand(y, 0.5), box(around(0.02, 0.5), [y + 0.07, y + 0.68], around(-0.02, 0.05), '#6b4a35'), box(around(0.02, 0.42), [y + 0.11, y + 0.64], [0.005, 0.011], '#f7f4ea', { bare: true }), sheet(at([[-0.08, 0.6], [0.05, 0.6], [0.06, 0.44], [0.12, 0.41], [0.07, 0.36], [0.13, 0.31], [0.07, 0.27], [0.12, 0.2], [0.04, 0.16], [-0.14, 0.17], [-0.16, 0.24], [-0.06, 0.28]], y), [0.013, 0.03], red), box([-0.08, 0.05], [y + 0.55, y + 0.6], [0.03, 0.034], '#f7f4ea', { bare: true })],
      // a jar of something green
      (y) => [round(around(0.02, 0.3), [y, y + 0.4], around(0.05, 0.3), '#cfe6df'), round(around(0.02, 0.31), [y + 0.05, y + 0.27], around(0.05, 0.31), green), round(around(0.02, 0.22), [y + 0.4, y + 0.48], around(0.05, 0.22), '#8a5636'), box(around(0.02, 0.17), around(y + 0.16, 0.1), [0.2, 0.212], '#f7f4ea', { bare: true })],
      // a door no higher than a hand, in its frame
      (y) => [stand(y, 0.46), box(around(0.02, 0.36), [y + 0.07, y + 0.66], around(0.03, 0.1), '#8a5636'), box(around(0.02, 0.26), [y + 0.07, y + 0.6], [0.08, 0.086], '#fdf0b8', { bare: true }), box([-0.05, 0.15], [y + 0.07, y + 0.6], [0.09, 0.115], '#3f6fb8'), ball(around(-0.02, 0.035), around(y + 0.33, 0.035), around(0.125, 0.035), gold)],
      // the gnome, on leave from the yard
      (y) => [round(around(0.02, 0.27), [y, y + 0.3], around(0.05, 0.25), '#3f7a55', { foot: 1.2 }), ball(around(0.02, 0.2), [y + 0.26, y + 0.44], around(0.06, 0.2), '#e9b896'), sheet(at([[-0.09, 0.34], [0.13, 0.34], [0.09, 0.2], [0.02, 0.1], [-0.05, 0.2]], y), [0.15, 0.19], '#f7f4ea'), sheet(at([[-0.1, 0.4], [0.14, 0.4], [0.02, 0.74]], y), [-0.05, 0.15], red), ball(around(0.02, 0.05), around(y + 0.36, 0.05), around(0.18, 0.05), '#d98a7a')],
      (y) => [soft([-0.3, 0.32], [y, y + 0.12], around(0.02, 0.4), '#7a4a86'), soft([-0.26, 0.26], [y + 0.12, y + 0.23], around(0.02, 0.36), gold), ball(around(0.04, 0.2), [y + 0.22, y + 0.42], around(0.02, 0.2), '#a9d8e6')],
    ]
    return [box([-w * 0.36, w * 0.36], [0, h], [back, back + 0.06], white), ...boards.flatMap((y, i) => [box([-w / 2, w / 2], [y - 0.07, y], [back, d / 2], white), ...things[i](y).map((o) => ({ ...o, z: [o.z[0] + 0.08, o.z[1] + 0.08] as Span }))])]
  },
  heroshelf2: (w, h, d) => SHAPES.heroshelf(w, h, d, 1),
  /** A key as long as a leg, on a black plaque. There is no door that size in the house. */
  greatsword(w, h, d) {
    const back = -d / 2
    const y = (k: number) => h * k
    const [brass, dark, light] = ['#c9973a', '#8f6726', '#f0cf7a'] as const
    const [r, top] = [w * 0.36, y(0.8)]
    const ring = (out: number, into: number): Part[] => range(20).map((i) => { const [a, b] = [(i / 20) * 2 * Math.PI, ((i + 1) / 20) * 2 * Math.PI]; return sheet([[Math.cos(a) * into, top + Math.sin(a) * into], [Math.cos(a) * out, top + Math.sin(a) * out], [Math.cos(b) * out, top + Math.sin(b) * out], [Math.cos(b) * into, top + Math.sin(b) * into]], [back + 0.12, back + 0.26], brass, { bare: true }) })
    return [
      sheet([...oval(0, top, w * 0.48, w * 0.48, 24).slice(0, 13), [-w * 0.42, y(0.5)], [-w * 0.24, y(0.42)], [w * 0.24, y(0.42)], [w * 0.42, y(0.5)]], [back, back + 0.07], '#17181c'),
      // its bow is a ring with a door in it
      ...ring(r, r * 0.68), sheet([[-0.12, top - r * 0.7], [0.12, top - r * 0.7], [0.12, top + 0.05], [0.07, top + 0.17], [0, top + 0.2], [-0.07, top + 0.17], [-0.12, top + 0.05]], [back + 0.13, back + 0.23], brass), sheet([[-0.07, top - r * 0.66], [0.07, top - r * 0.66], [0.07, top + 0.03], [0.04, top + 0.11], [0, top + 0.13], [-0.04, top + 0.11], [-0.07, top + 0.03]], [back + 0.23, back + 0.236], '#7dff5a', { bare: true }),
      // the shaft, with two collars
      round(around(0, 0.13), [y(0.02), top - r * 0.9], around(back + 0.19, 0.13), brass), ...[0.6, 0.55, 0.2].map((k) => round(around(0, 0.21), around(y(k), 0.07), around(back + 0.19, 0.21), dark)), box(around(-0.02, 0.025), [y(0.23), y(0.52)], [back + 0.25, back + 0.258], light, { bare: true }),
      // and the bit, cut like stairs
      sheet([[0.05, y(0.03)], [0.44, y(0.03)], [0.44, y(0.075)], [0.33, y(0.075)], [0.33, y(0.105)], [0.44, y(0.105)], [0.44, y(0.16)], [0.24, y(0.16)], [0.24, y(0.185)], [0.05, y(0.185)]], [back + 0.13, back + 0.25], brass), box(around(0.16, 0.05), around(y(0.105), 0.2), [back + 0.25, back + 0.256], dark, { bare: true }), ball(around(0, 0.17), [0, 0.17], around(back + 0.19, 0.17), dark),
    ]
  },
  /** Every way there ever was to hold a game in one's hands, in rows. */
  padposter(w, h, d) {
    const front = d / 2
    const flat = (x: Span, y: Span, tone: Tone, k = 1) => box(x, y, [front + k * 0.002, front + k * 0.002 + 0.002], tone, { bare: true })
    const inks = ['#2b2d34', '#8d9098', '#c9cbd0', '#2b2d34', '#4a4f8a', '#a83a3a'] as const
    return [
      box([-w / 2, w / 2], [0, h], [-d / 2, front], '#e3e4e4'), flat([-w / 2 + 0.05, w / 2 - 0.05], [0.05, h - 0.05], '#fbfbf9'), flat(around(0, w * 0.4), around(h * 0.945, 0.05), '#2b2d34', 2), flat(around(0, w * 0.68), around(h * 0.908, 0.05), '#2b2d34', 2),
      ...range(6).flatMap((r) => split([-w / 2 + 0.14, w / 2 - 0.14], 4, 0.1).flatMap((x, c): Part[] => {
        const [m, y, k] = [(x[0] + x[1]) / 2, h * (0.8 - r * 0.137), r * 4 + c]
        const tone = inks[Math.floor(some(k + 3) * 6)]
        const own = (side: Point[]) => sheet(side.map(([a, b]): Point => [m + a, y + b]), [front + 0.004, front + 0.006], tone, { bare: true })
        const shape: Part[] = k % 5 === 1 ? [own([[-0.09, -0.06], [0.09, -0.06], [0.09, -0.02], [-0.09, -0.02]]), flat(around(m, 0.025), [y - 0.02, y + 0.08], tone, 3), flat(around(m, 0.05), [y + 0.06, y + 0.1], '#a83a3a', 4)] : k % 5 === 3 ? [own([[-0.13, -0.05], [0.13, -0.05], [0.13, 0.06], [-0.13, 0.06]]), flat(around(m - 0.07, 0.05), around(y, 0.016), '#fbfbf9', 4), flat(around(m + 0.07, 0.03), around(y, 0.03), '#a83a3a', 4)] : [own([[-0.14, -0.08], [-0.09, -0.09], [-0.05, -0.03], [0.05, -0.03], [0.09, -0.09], [0.14, -0.08], [0.12, 0.06], [0.06, 0.08], [-0.06, 0.08], [-0.12, 0.06]]), ...[-0.07, 0.07].map((u) => flat(around(m + u, 0.035), around(y + 0.025, 0.035), '#fbfbf9', 4))]
        return [...shape, flat(around(m, 0.2), around(y - 0.15, 0.018), '#a5a8ad', 2)]
      })),
    ]
  },
  /** A travel poster for somewhere that isn't here: a world with a ring, two moons, and a green door at the end of the path. */
  heroposter(w, h, d) {
    const front = d / 2
    const k_ = (w * 0.94) / (h - 0.1)
    const on = (side: Point[], tone: Tone, k: number) => sheet(side.map(([x, y]): Point => [(x - 0.5) * w * 0.94, 0.05 + y * (h - 0.1)]), [front + k * 0.003, front + k * 0.003 + 0.002], tone, { bare: true })
    const spot = (x: number, y: number, r: number, tone: Tone, k: number) => on(oval(x, y, r, r * k_, 24), tone, k)
    return [
      box([-w / 2, w / 2], [0, h], [-d / 2, front], '#d5d8da'), on([[0, 0], [1, 0], [1, 1], [0, 1]], '#f2ede2', 1), on([[0.05, 0.17], [0.95, 0.17], [0.95, 0.97], [0.05, 0.97]], '#2f2a5a', 2), on([[0.05, 0.17], [0.95, 0.17], [0.95, 0.72], [0.05, 0.78]], '#7a3f7c', 3), on([[0.05, 0.17], [0.95, 0.17], [0.95, 0.55], [0.05, 0.6]], '#e0785a', 4),
      ...range(12).map((i) => spot(0.1 + some(i + 1) * 0.8, 0.8 + some(i + 40) * 0.15, 0.013 + some(i) * 0.007, '#fdf6df', 5)),
      // the world, half of it in shade, with its ring before and behind it
      spot(0.6, 0.72, 0.2, '#f0b35a', 6), on([...range(13).map((i): Point => { const a = -Math.PI / 2 - 0.4 + (i / 12) * Math.PI; return [0.6 + Math.cos(a) * 0.2, 0.72 + Math.sin(a) * 0.2 * k_] }), ...range(9).map((i): Point => { const a = Math.PI / 2 - 0.4 - ((i + 1) / 10) * Math.PI; return [0.6 + Math.cos(a) * 0.2 - Math.sin(((i + 1) / 10) * Math.PI) * 0.11, 0.72 + Math.sin(a) * 0.2 * k_ + Math.sin(((i + 1) / 10) * Math.PI) * 0.04] })], '#c9793f', 7), on([[0.27, 0.735], [0.93, 0.625], [0.94, 0.65], [0.28, 0.765]], '#fbe3a4', 8),
      spot(0.2, 0.88, 0.05, '#e9e2d0', 6), spot(0.33, 0.83, 0.025, '#bfc9e6', 6),
      on([[0.05, 0.17], [0.95, 0.17], [0.95, 0.4], [0.76, 0.47], [0.58, 0.39], [0.36, 0.48], [0.18, 0.4], [0.05, 0.44]], '#5a3a6e', 9), on([[0.05, 0.17], [0.95, 0.17], [0.95, 0.3], [0.7, 0.37], [0.4, 0.33], [0.05, 0.35]], '#33264f', 10),
      on([[0.3, 0.17], [0.52, 0.17], [0.47, 0.24], [0.5, 0.29], [0.43, 0.35], [0.4, 0.35], [0.42, 0.29], [0.36, 0.24]], '#c9a0b8', 11),
      // the door, and whoever is on the way there
      spot(0.415, 0.39, 0.075, '#3c8f4a', 11), spot(0.415, 0.39, 0.056, '#7dff5a', 12), spot(0.415, 0.39, 0.03, '#e6ffd0', 13), on([[0.4, 0.21], [0.45, 0.21], [0.445, 0.27], [0.405, 0.27]], '#f2ede2', 13), spot(0.425, 0.284, 0.018, '#1d1f2a', 14),
      // its name, in letters nobody can read from here
      on([[0.14, 0.09], [0.86, 0.09], [0.86, 0.14], [0.14, 0.14]], '#33264f', 5), on([[0.28, 0.045], [0.72, 0.045], [0.72, 0.065], [0.28, 0.065]], '#e0785a', 5),
    ]
  },
  /** A long black table as narrow as a hand is long, for behind a couch. */
  sofatable: (w, h, d) => [box([-w / 2, w / 2], [h - 0.12, h], [-d / 2, d / 2], '#1d1f24', stop), ...legs(w, d, h - 0.12, 0.12, '#1d1f24', 0.02), box([-w / 2 + 0.3, -w / 2 + 0.75], [h, h + 0.09], [-0.12, 0.12], '#f3f1ea'), box([-w / 2 + 0.95, -w / 2 + 1.35], [h, h + 0.13], [-0.18, 0.18], '#fbfaf5'), soft([-w / 2 + 1.75, -w / 2 + 2.7], [h, h + 0.16], [-0.24, 0.24], '#2a2c33'), sheet([...range(9).map((i): Point => { const a = (i / 8) * Math.PI; return [-w / 2 + 2.2 - Math.cos(a) * 0.45, h + 0.1 + Math.sin(a) * 0.34] }), ...range(9).map((i): Point => { const a = Math.PI - (i / 8) * Math.PI; return [-w / 2 + 2.2 - Math.cos(a) * 0.32, h + 0.1 + Math.sin(a) * 0.18] })], [-0.1, 0.12], '#17181c')],
  /** Felt in six-sided tiles, with a calendar pinned to them. */
  hextiles(w, h, d) {
    const r = h / 5.4
    const felt = ['#efece4', '#a3ab85', '#25453a', '#d9b6a4'] as const
    return [...range(Math.floor((w - r / 2) / (1.5 * r))).flatMap((i) => range(3).flatMap((j) => (some(i * 7 + j * 3 + 2) < 0.24 ? [] : [sheet(six(-w / 2 + r + i * 1.5 * r, r + j * 1.75 * r + (i % 2) * 0.87 * r, r * 0.97), [-d / 2, d / 2], felt[(i + j * 2) % 4])]))), box(around(w * 0.05, 0.62), [h * 0.3, h * 0.66], [d / 2, d / 2 + 0.03], '#f3ecd8'), box(around(w * 0.05, 0.4), [h * 0.5, h * 0.62], [d / 2 + 0.03, d / 2 + 0.035], '#c98b7c')]
  },
  curtain: (w, h, d, look = 0) => [folds(w, [0, h], d, (['#53555e', '#e6dcc6', '#8d9a78', '#b5643c'] as const)[look] ?? '#53555e'), roll([-w / 2 - 0.1, w / 2 + 0.1], [h - 0.06, h + 0.04], around(0, 0.1), 'black')],
  /** Buttoned cloth over a box one can keep blankets in. */
  tufted: (w, h, d) => [box([-w / 2, w / 2], [0.08, h - 0.38], [-d / 2, d / 2], '#4d5058', stop), soft([-w / 2 - 0.03, w / 2 + 0.03], [h - 0.38, h], [-d / 2 - 0.03, d / 2 + 0.03], '#5b5e67', stop), ...split([-w / 2, w / 2], 4, 0).flatMap(([a, b]) => [-1, 1].map((k) => ball(around((a + b) / 2, 0.09), [h - 0.03, h + 0.02], around(k * d * 0.22, 0.09), '#3e4047')))],
  /** Knit from yarn as thick as an arm. */
  knitpillow: (w, h, d) => range(4).flatMap((r) => split([-w / 2, w / 2], 5, 0.02).map((x, i) => ball(x, [(h * r) / 4.4, (h * r) / 4.4 + h / 3.2], [-d / 2 + (i % 2) * 0.06, d / 2 - ((r + i) % 2) * 0.06], '#cfc9bf'))),
  darkdesk: (w, h, d) => [box([-w / 2, w / 2], [h - 0.12, h], [-d / 2, d / 2], '#6b4a35', stop), ...legs(w, d, h - 0.12, 0.16, '#25262b').map((p) => ({ ...p, stop: true })), box([-w / 2 + 0.2, w / 2 - 0.2], [h - 0.5, h - 0.36], [-d / 2 + 0.1, -d / 2 + 0.16], '#25262b')],
  /** A desk on two legs that slide out of each other, with the buttons for it under the front edge. */
  standdesk(w, h, d) {
    const [up, black] = [{ lifts: true }, '#25262b'] as const
    return [
      box([-w / 2, w / 2], [h - 0.12, h], [-d / 2, d / 2], '#6b4a35', { ...up, stop: true }), box([-w / 2 + 0.7, w / 2 - 0.7], [h - 0.24, h - 0.12], around(-0.1, 0.5), black, up),
      ...[-1, 1].flatMap((i) => { const x = i * (w / 2 - 1); return [
        box(around(x, 0.26), [0, 0.1], [-d / 2 + 0.08, d / 2 - 0.08], black, stop), box(around(x, 0.3), [0.1, h * 0.7], around(-0.1, 0.22), black, stop), box(around(x, 0.22), [h * 0.2, h - 0.12], around(-0.1, 0.15), '#8b9099', up), box(around(x, 0.24), [h - 0.2, h - 0.12], [-d / 2 + 0.15, d / 2 - 0.15], black, up),
      ] }),
      box(around(-w / 2 + 0.75, 0.5), [h - 0.22, h - 0.12], [d / 2 - 0.3, d / 2 + 0.03], '#17181c', up), ...[-0.14, 0, 0.14].map((x, i) => box(around(-w / 2 + 0.75 + x, 0.08), [h - 0.195, h - 0.145], [d / 2 + 0.03, d / 2 + 0.04], i ? '#e8e8ea' : '#3fe0a0', { ...up, bare: true })),
    ]
  },
  /** A shelf that hangs from the end of a desk, with a computer on it. */
  pcshelf: (w, h, d) => [
    box([-w / 2, w / 2], [0, 0.06], [-d / 2, d / 2], '#2b2c31'), box([w / 2 - 0.05, w / 2], [0.06, 0.2], [-d / 2, d / 2], '#2b2c31'),
    ...[-1, 1].flatMap((k) => { const z = around(k * d * 0.3, 0.14); return [box([-w / 2, -w / 2 + 0.05], [0.06, h], z, '#2b2c31'), box([-w / 2 - 0.4, -w / 2 + 0.05], [h - 0.05, h], z, '#2b2c31')] }),
  ],
  /** A post clamped to the back of a desk, with an arm to each of two screens. */
  monitorarm: (w, h, d) => [
    box(around(0, 0.4), [0, 0.05], [-d / 2, d / 2], '#2b2c31'), round(around(0, 0.13), [0.05, h], around(-d / 2 + 0.16, 0.13), '#3a3c43'), box(around(0, 0.24), [h - 0.38, h - 0.18], around(-d / 2 + 0.16, 0.24), '#2b2c31'),
    ...[-1, 1].flatMap((i) => [box(i < 0 ? [-w / 2, -0.1] : [0.1, w / 2], [h - 0.34, h - 0.22], around(-d / 2 + 0.16, 0.1), '#3a3c43'), box(around(i * (w / 2 - 0.06), 0.14), [h - 0.38, h - 0.18], [-d / 2 + 0.1, d / 2], '#2b2c31')]),
  ],
  /** A mouse, on a mat of its own when there is room for one. */
  mouse: (w, h, d) => [
    ...(w > 0.4 ? [box([-w / 2, w / 2], [0, 0.02], [-d / 2, d / 2], '#34363e')] : []),
    ball(around(0, 0.21), [-0.07, h], around(0.02, 0.37), '#17181c'), box(around(0, 0.03), [h - 0.05, h + 0.005], around(-0.06, 0.07), '#8b9099', { bare: true }),
  ],
  redchair: (w, h, d) => [...legs(w, d, 1.1, 0.14, 'black'), soft([-w / 2, w / 2], [1.1, 1.55], [-d / 2 + 0.2, d / 2], '#a3303a', stop), soft([-w / 2, w / 2], [1.4, h], [-d / 2, -d / 2 + 0.4], '#a3303a', stop), soft([-w / 2 - 0.04, w / 2 + 0.04], [h * 0.45, h + 0.05], [-d / 2 - 0.04, -d / 2 + 0.48], '#9c9ba0')],
  /** Two little boards of black iron over each other, with a cactus and a green fan. */
  riser: (w, h, d) => [
    ...[-1, 1].flatMap((i) => [-1, 1].map((k) => box(around(i * (w / 2 - 0.03), 0.05), [0, h], around(k * (d / 2 - 0.04), 0.05), 'black'))), ...[0.5, 1].map((k) => box([-w / 2, w / 2], [h * k - 0.05, h * k], [-d / 2, d / 2], 'black')),
    round(around(-w * 0.2, 0.26), [h, h + 0.2], around(0, 0.26), '#7fb6d4', { foot: 0.8 }), round(around(-w * 0.2, 0.15), [h + 0.2, h + 0.5], around(0, 0.15), 'leaf'), ball(around(-w * 0.2, 0.13), [h + 0.46, h + 0.6], around(0, 0.13), '#d23b5e'),
    round(around(w * 0.18, 0.22), [h * 0.5, h * 0.5 + 0.05], around(0.1, 0.22), '#9cc79a'), sheet(oval(w * 0.18, h * 0.5 + 0.28, 0.2, 0.2, 14), [0.05, 0.16], '#9cc79a'),
  ],
  laptop: (w, h, d) => [box([-w / 2, w / 2], [0, 0.06], [-d / 2 + 0.15, d / 2], '#2a2b31'), { ...box([-w / 2, w / 2], [0.05, h], [-d / 2, -d / 2 + 0.18], '#2a2b31'), form: 'side', side: [[-d / 2 + 0.16, 0.05], [-d / 2 + 0.21, 0.05], [-d / 2 + 0.05, h], [-d / 2, h]] }, box([-w / 2 + 0.08, w / 2 - 0.08], [0.06, 0.065], [-0.12, d / 2 - 0.3], '#4a4d55')],
  keyboard: (w, h, d) => [box([-w / 2, w / 2], [0, h * 0.6], [-d / 2, d / 2], '#25262b'), ...split([-d / 2 + 0.03, d / 2 - 0.03], 4, 0.025).flatMap((z, r) => split([-w / 2 + 0.04, w / 2 - 0.04], 12, 0.02).flatMap((x, i, all) => (r < 3 || i < 3 || i > 8 ? [box(x, [h * 0.6, h], z, '#4b4f5a', { bare: true })] : i === 3 ? [box([x[0], all[8][1]], [h * 0.6, h], z, '#4b4f5a', { bare: true })] : [])))],
  /** A round looking glass in a thin ring of wood. */
  roundmirror: (w, h, d) => [sheet(oval(0, h / 2, w / 2, h / 2, 28), [-d / 2, d / 2 - 0.02], '#b8854e'), sheet(oval(0, h / 2, w / 2 - 0.08, h / 2 - 0.08, 28), [d / 2 - 0.02, d / 2], '#c5d6dc'), sheet([[-w * 0.26, h * 0.42], [-w * 0.18, h * 0.38], [w * 0.14, h * 0.8], [w * 0.06, h * 0.84]], [d / 2, d / 2 + 0.005], '#e6f0f2')],
  wallmirror: (w, h, d) => [box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], '#c5d6dc'), ...[-0.2, 0.02].map((k) => sheet([[w * k, 0.1], [w * k + 0.25, 0.1], [w * k + 0.25 + h * 0.5, h - 0.1], [w * k + h * 0.5, h - 0.1]], [d / 2, d / 2 + 0.005], '#e6f0f2'))],
  /** A record player on a small table, with records in a rack over it and under it. */
  records: (w, h, d) => [
    ...legs(w, d, 2.1, 0.12, 'black').map((p) => ({ ...p, stop: true })), box([-w / 2, w / 2], [2, 2.12], [-d / 2, d / 2], '#3a2c25', stop), box([-w / 2, w / 2], [0.5, 0.58], [-d / 2, d / 2], '#3a2c25', stop), ...books([-w / 2 + 0.15, w * 0.3], 0.58, [-d / 2 + 0.1, d / 2 - 0.15], 1.05, 9),
    box([-0.72, 0.72], [2.12, 2.36], [-d / 2 + 0.45, d / 2 - 0.02], '#23242a'), round(around(-0.12, 1), [2.36, 2.4], around(0.22, 0.96), '#111216'), round(around(-0.12, 0.34), [2.4, 2.405], around(0.22, 0.34), '#c9543c'), box(around(0.52, 0.05), [2.4, 2.46], [0, 0.55], 'steel'),
    ...[-1, 1].map((i) => box(around(i * 0.62, 0.06), [2.12, h], around(-d / 2 + 0.2, 0.06), 'black')), ...[0, 1].flatMap((k) => { const y = 2.75 + k * 0.95; return [box([-0.65, 0.65], [y - 0.06, y], [-d / 2 + 0.1, -d / 2 + 0.42], 'black'), box(around(0, 1), [y, y + 0.86], [-d / 2 + 0.2, -d / 2 + 0.26], k ? '#6e4030' : '#23303f'), box(around(0, 0.6), [y + 0.2, y + 0.6], [-d / 2 + 0.26, -d / 2 + 0.265], k ? '#d9a441' : '#d9d3c4')] }),
  ],
  speaker: (w, h, d) => [box([-w / 2, w / 2], [0, 0.08], [-d / 2, d / 2], 'black', stop), round(around(0, 0.14), [0.08, h - 1.1], around(0, 0.14), 'black', stop), box([-w / 2 + 0.05, w / 2 - 0.05], [h - 1.1, h], [-d / 2, d / 2 - 0.05], '#2b2c33', stop), sheet(oval(0, h - 0.74, 0.25, 0.25, 16), [d / 2 - 0.05, d / 2 - 0.02], '#6b6e77'), sheet(oval(0, h - 0.27, 0.12, 0.12, 12), [d / 2 - 0.05, d / 2 - 0.02], '#6b6e77')],
  /** A rug in broad waves that bow the same way: black, sand, cream and dark red, with a patch of brown at one end. */
  bigrug(w, h, d) {
    // where each of them ends along the rug, how much further along that is on the other side, and how far it bows out
    const waves: [end: number, lean: number, bow: number, tone: Tone][] = [
      [0.05, 0.1, 0.1, '#2b282a'], [0.14, 0.12, 0.13, '#a79a84'], [0.24, 0.16, 0.15, '#6e1f2f'], [0.3, 0.18, 0.16, '#2b282a'], [0.43, 0.14, 0.17, '#cdc3ae'], [0.47, 0.12, 0.17, '#2b282a'], [0.54, 0.1, 0.16, '#7d2436'], [0.58, 0.1, 0.15, '#4f1624'],
      [0.61, 0.09, 0.14, '#2b282a'], [0.72, 0.02, 0.1, '#cdc3ae'], [0.8, -0.06, 0.07, '#a79a84'], [0.88, -0.14, 0.03, '#5d453a'], [2, 0, 0, '#2b282a'],
    ]
    const n = 16
    const edge = ([end, lean, bow]: (typeof waves)[number] | [number, number, number]) => range(n + 1).map((i): Point => { const v = i / n; return [(Math.max(0, Math.min(1, end + lean * (v - 0.5) - bow * Math.sin(v * Math.PI))) - 0.5) * w, (v - 0.5) * d] })
    return [box([-w / 2, w / 2], [0, h * 0.5], [-d / 2, d / 2], '#2b282a'), ...waves.map((o, i): Part => ({ ...box([-w / 2, w / 2], [h * 0.5, h], [-d / 2, d / 2], o[3], { bare: true }), form: 'flat', side: [...edge(i ? waves[i - 1] : [-1, 0, 0]), ...edge(o).reverse()] })),
      // at the brown end a few more of them go around one corner
      ...([[0.56, '#a79a84'], [0.47, '#cdc3ae'], [0.35, '#2b282a'], [0.31, '#7d2436'], [0.2, '#2b282a']] as [number, Tone][]).map(([r, tone], i): Part => ({ ...box([-w / 2, w / 2], [h, h * (1.1 + i * 0.1)], [-d / 2, d / 2], tone, { bare: true }), form: 'flat', side: [[w / 2, d / 2], ...range(n + 1).map((k): Point => { const a = (k / n) * (Math.PI / 2); return [w / 2 - Math.sin(a) * r * 0.62 * w, d / 2 - Math.cos(a) * r * d] })] })),
    ]
  },
  /** One of patches of every size with sand between them. Some are darker in one corner, and some have rings on them. */
  patchrug(w, h, d) {
    const long = d > w
    const [W, L] = long ? [w, d] : [d, w]
    const flat = (q: Point[], y: Span, tone: Tone): Part => ({ ...box([-w / 2, w / 2], y, [-d / 2, d / 2], tone, { bare: true }), form: 'flat', side: long ? q : q.map(([u, v]): Point => [v, u]) })
    const cuts = (from: number, to: number, size: number, seed: number) => { const n = Math.max(1, Math.round((to - from) / size)); const all = range(n).map((i) => 0.62 + some(seed + i * 3.7) * 0.9); const sum = all.reduce((a, b) => a + b); let at = from; return all.map((k): Span => [at, (at += (k / sum) * (to - from))]) }
    const [edge, gap] = [0.1, 0.045]
    const sand = ([x0, x1, z0, z1]: readonly [number, number, number, number]) => flat([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [h * 0.6, h], '#c8b88e')
    return [
      box([-w / 2, w / 2], [0, h * 0.6], [-d / 2, d / 2], '#c8b88e'),
      // the sand between them is as high as they are: an edge that sticks out would get ink, in dots
      ...([[-W / 2, edge - W / 2, -L / 2, L / 2], [W / 2 - edge, W / 2, -L / 2, L / 2], [edge - W / 2, W / 2 - edge, -L / 2, edge - L / 2], [edge - W / 2, W / 2 - edge, L / 2 - edge, L / 2]] as const).map(sand),
      ...cuts(edge - W / 2, W / 2 - edge, 0.68, W * 7).flatMap(([a, b], i) => cuts(edge - L / 2, L / 2 - edge, 0.82, i * 31 + L).flatMap(([p, q], k): Part[] => {
        const seed = i * 17 + k * 5 + 1
        const [tone, deep] = patches[Math.floor(some(seed) * patches.length)]
        const [x0, x1, z0, z1] = [a + gap, b - gap, p + gap, q - gap]
        const [y, how] = [[h * 0.6, h] as Span, some(seed + 2)]
        const frame = ([[a, x0, p, q], [x1, b, p, q], [x0, x1, p, z0], [x0, x1, z1, q]] as const).map(sand)
        const corners: Point[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
        const turned_ = range(4).map((n) => corners[(n + Math.floor(how * 40)) % 4])
        if (how < 0.45) return [...frame, flat([turned_[0], turned_[1], turned_[2]], y, tone), flat([turned_[0], turned_[2], turned_[3]], y, deep)]
        const ring = (x: number, z: number, r: number) => [0, 1].map((half) => { const arc = range(11).map((n) => (half + n / 10) * Math.PI); return flat([...arc.map((t): Point => [x + Math.cos(t) * r, z + Math.sin(t) * r]), ...arc.reverse().map((t): Point => [x + Math.cos(t) * (r - 0.03), z + Math.sin(t) * (r - 0.03)])], [h, h * 1.3], '#a8925a') })
        const r = Math.min(x1 - x0, z1 - z0) * 0.34
        return [...frame, flat(corners, y, tone), ...(how > 0.72 && tone !== '#9a8753' ? [...ring((x0 + x1) / 2 - r * 0.2, (z0 + z1) / 2 - r * 0.3, r), ...ring((x0 + x1) / 2 + r * 0.25, (z0 + z1) / 2 + r * 0.35, r * 0.8)] : [])]
      })),
    ]
  },
  /** Red, with pale flowers and leaves all over and a darker border. */
  flowerrug(w, h, d) {
    const flat = (q: Point[], y: Span, tone: Tone): Part => ({ ...box([-w / 2, w / 2], y, [-d / 2, d / 2], tone, { bare: true }), form: 'flat', side: q })
    const [u, v] = [w / 2, d / 2]
    const [nu, nv] = [Math.max(1, Math.round((w - 1.6) / 1.5)), Math.max(1, Math.round((d - 1.6) / 1.5))]
    const at = (i: number, n: number, half: number) => (i - (n - 1) / 2) * ((half * 2 - 1.6) / n)
    const petal = (x: number, z: number, a: number, from: number, to: number, wide: number): Point[] => ([[from, 0], [(from + to) / 2, wide], [to, 0], [(from + to) / 2, -wide]] as Point[]).map(([p, q]) => [x + Math.cos(a) * p - Math.sin(a) * q, z + Math.sin(a) * p + Math.cos(a) * q])
    return [
      box([-u, u], [0, h * 0.5], [-v, v], '#5c1a26'), box([0.3 - u, u - 0.3], [h * 0.5, h * 0.7], [0.3 - v, v - 0.3], '#d8c8a4', { bare: true }), box([0.38 - u, u - 0.38], [h * 0.7, h * 0.85], [0.38 - v, v - 0.38], '#8e2533', { bare: true }),
      ...range(nu).flatMap((i) => range(nv).flatMap((k) => {
        const [x, z] = [at(i, nu, u), at(k, nv, v)]
        const big = (i + k) % 2 === 0
        return [...range(big ? 6 : 4).map((n) => flat(petal(x, z, (n / (big ? 6 : 4)) * Math.PI * 2 + 0.4 * k, 0.1, big ? 0.5 : 0.42, big ? 0.13 : 0.08), [h * 0.85, h], big ? '#e0d2b0' : '#7f8a63')), flat(oval(x, z, 0.1, 0.1, 10), [h * 0.85, h], '#c99a4b')]
      })),
    ]
  },
  /** Coats on a rail over three boards of shoes. */
  coatrack: (w, h, d) => [
    ...[-1, 1].map((i) => box(around(i * (w / 2 - 0.05), 0.08), [0, h], around(-d / 2 + 0.1, 0.08), 'black', stop)), ...[0.25, 0.85, 1.45].flatMap((y, r) => [box([-w / 2, w / 2], [y, y + 0.05], [-d / 2, d / 2], 'black', stop), ...split([-w / 2 + 0.1, w / 2 - 0.1], Math.round(w / 0.42), 0.09).map((x, i) => soft(x, [y + 0.05, y + 0.32], [-d / 2 + 0.12, d / 2 - 0.05], (['#2b2c33', '#ded8cb', '#7a5a45', '#5a6b86'] as const)[(r + i) % 4]))]),
    box([-w / 2, w / 2], [h - 0.3, h - 0.2], [-d / 2 + 0.06, -d / 2 + 0.14], 'black'), ...split([-w / 2 + 0.05, w / 2 - 0.05], 5, 0.02).map((x, i) => soft(x, [2.2 + some(i) * 0.4, h - 0.25], [-d / 2 + 0.1, d / 2 - 0.2 - some(i + 4) * 0.15], (['#2b2f3a', '#b9b4aa', '#3f6f95', '#33508a', '#2c3452'] as const)[i])),
  ],
  /** A little grey shelf with hooks, for the keys. */
  keyshelf: (w, h, d) => [box([-w / 2, w / 2], [h * 0.36, h], [-d / 2, -d / 2 + 0.04], '#6d7078'), ...[0.36, 0.68, 0.97].map((k) => box([-w / 2, w / 2], [h * k, h * k + 0.05], [-d / 2, d / 2 + 0.12], '#80838b')), ball(around(w * 0.28, 0.2), [h, h + 0.24], around(0.05, 0.2), 'leaf'), round(around(-w * 0.2, 0.14), [h * 0.68 + 0.05, h * 0.68 + 0.22], around(0.08, 0.14), '#d9d3c4'), ...range(4).map((i) => box(around(-w * 0.36 + i * w * 0.24, 0.07), [h * (0.08 + some(i) * 0.12), h * 0.34], around(0, 0.05), (['steel', '#c23b4e', '#d9a441', '#3f8f9c'] as const)[i]))],
  /** A month on the wall. */
  calendar: (w, h, d) => [box([-w / 2, w / 2], [h * 0.5, h], [-d / 2, d / 2], '#2c6b4c'), box([-w / 2, w / 2], [0, h * 0.49], [-d / 2, d / 2], '#f5f2ea'), ...range(4).flatMap((r) => split([-w / 2 + 0.06, w / 2 - 0.06], 7, 0.03).map((x) => box(x, [h * 0.05 + r * h * 0.1, h * 0.05 + r * h * 0.1 + h * 0.08], [d / 2, d / 2 + 0.004], '#d8dfe0', { bare: true })))],
  /** Black, with doors and a garland on top. */
  sideboard: (w, h, d) => [
    ...legs(w, d, 0.3, 0.16, 'black'), box([-w / 2, w / 2], [0.3, h - 0.1], [-d / 2, d / 2 - 0.05], '#2a2b30', stop), box([-w / 2 - 0.04, w / 2 + 0.04], [h - 0.1, h], [-d / 2, d / 2], '#33353b', stop),
    ...split([-w / 2 + 0.05, w / 2 - 0.05], 3, 0.04).flatMap((x, i) => [box(x, [h - 0.72, h - 0.16], [d / 2 - 0.05, d / 2 - 0.01], '#33353b'), box(x, [0.36, h - 0.76], [d / 2 - 0.05, d / 2 - 0.01], i === 2 ? '#3b4a52' : '#33353b'), ball(around((x[0] + x[1]) / 2, 0.08), [h - 0.48, h - 0.4], [d / 2 - 0.02, d / 2 + 0.05], 'steel'), handle(i % 2 ? x[0] + 0.1 : x[1] - 0.1, h * 0.52, d / 2 - 0.01, 0.4, true)]),
    ...range(7).map((i) => ball(around(-0.55 + i * 0.18, 0.34), [h, h + 0.3 + some(i) * 0.1], around(some(i + 9) * 0.2 - 0.1, 0.34), i % 3 === 1 ? '#b23a3f' : 'leaf')),
  ],
  hats: (w, h, d) => [-1, 1].flatMap((i) => [-0.06, 0].map((drop, k) => { const [x, y] = [i * w * 0.27, h / 2 + drop * 3]; const c = k ? (i < 0 ? '#ded0ae' : '#c9ab84') : '#26272c'; return [sheet(oval(x, y, 0.52, 0.46), [-d / 2 + k * 0.1, -d / 2 + 0.05 + k * 0.1], c), sheet(oval(x, y, 0.27, 0.25), [-d / 2 + 0.05 + k * 0.1, -d / 2 + 0.3 + k * 0.1], c)] }).flat()),
  /** Towels and linen on boards. */
  linen: (w, h, d) => range(5).flatMap((r) => { const y = 0.9 + r * ((h - 1) / 4.4); return [box([-w / 2, w / 2], [y - 0.08, y], [-d / 2, d / 2], 'white', stop), ...split([-w / 2 + 0.08, w / 2 - 0.08], 3, 0.1).flatMap((x, i) => (some(r * 3 + i) < 0.15 ? [] : range(2 + ((r + i) % 3)).map((k) => soft(x, [y + k * 0.17, y + k * 0.17 + 0.16], [-d / 2 + 0.08, d / 2 - 0.1], (['#e9e4d8', '#8fb0b8', '#c98f86', '#8d9a72', '#6d7078'] as const)[Math.floor(some(r * 7 + i * 3) * 5)]))))] }),
  towelshelf: (w, h, d) => [box([-w / 2, w / 2], [0, 0.07], [-d / 2, d / 2], '#6b4a35'), box([-w / 2, w / 2], [0.2, 0.23], [d / 2 - 0.03, d / 2], 'black'), ...[-1, 1].map((i) => box(around(i * (w / 2 - 0.015), 0.03), [0, 0.23], [-d / 2, d / 2], 'black')), round(around(-w * 0.24, 0.28), [0.07, 0.27], around(0, 0.28), 'white', { foot: 0.8 }), ball(around(-w * 0.24, 0.42), [0.2, h * 0.75], around(0, 0.42), 'leaf'), ...[0.06, 0.2, 0.34].map((k, i) => round(around(w * k, 0.12), [0.07, 0.34 + some(i) * 0.16], around(0.02, 0.12), (['#d9d3c4', '#c98f86', '#5a88a8'] as const)[i]))],
  bathmat: (w, h, d) => [box([-w / 2, w / 2], [0, h * 0.8], [-d / 2, d / 2], '#55575f'), box([-w / 2 + 0.25, w / 2 - 0.25], [h * 0.8, h], [-d / 2 + 0.25, d / 2 - 0.25], '#62656e')],
  /** A shower curtain on its rod, in one of several prints. The back of the thing is toward the tub. */
  showercurtain(w, h, d, look = 0) {
    const z: Span = [d / 2, d / 2 + 0.02]
    const on = (side: Point[], tone: Tone, k = 0) => sheet(side, [z[0] + k * 0.02, z[1] + k * 0.02], tone)
    const hung = (cloth: Tone, front: Tone) => [folds(w, [0, h - 0.1], d, cloth), box([-w / 2, w / 2], [0, h - 0.1], [d / 2 - 0.04, d / 2], front, stop), roll([-w / 2, w / 2 + 2.5], [h - 0.05, h + 0.02], around(0, 0.07), 'black')]
    const band = (y: Span, tone: Tone) => box([-w / 2, w / 2], y, [d / 2, d / 2 + 0.01], tone)
    if (look === 1) return [...hung('#d8dcdb', '#f0eee6'), ...range(6).map((i) => band([0.35 + i * 1.02, 0.8 + i * 1.02], '#5d83a6'))]
    if (look === 2)
      return [...hung('#dfe3d2', '#eff0e2'), ...[[-0.9, 0.3, 2.3], [0.1, 0.15, 3], [1, 0.35, 2.1], [-0.45, 3.5, 2], [0.75, 3.3, 2.3]].flatMap(([x, y, tall]) => [
        on([[x - 0.02, y], [x + 0.02, y], [x + 0.02, y + tall], [x - 0.02, y + tall]], '#3f6b4c'),
        ...range(5).flatMap((i) => [-1, 1].map((k): Part => { const [v, r] = [y + (tall * (i + 1)) / 6, 0.42 - i * 0.055]; return on([[x, v], [x + k * r * 0.6, v + 0.08], [x + k * r, v + 0.3], [x + k * r * 0.4, v + 0.24]], i % 2 ? '#5c8f62' : '#4a7d57', 1) })),
      ])]
    if (look === 3) {
      const [gx, gy] = [0.1, h * 0.36]
      return [
        ...hung('#c9682f', '#d97a38'), band([h - 0.42, h - 0.1], '#3a2a24'),
        on([[gx - 0.62, gy - 1.1], [gx - 0.42, gy + 0.8], ...range(9).map((i): Point => [gx - Math.cos((i / 8) * Math.PI) * 0.42, gy + 0.9 + Math.sin((i / 8) * Math.PI) * 0.5]), [gx + 0.46, gy + 0.5], [gx + 0.95, gy - 0.9], [gx + 0.55, gy - 0.72], [gx + 0.25, gy - 1.15], [gx - 0.1, gy - 0.85]], '#fbf4e4', 1),
        ...[-0.15, 0.16].map((x) => on(oval(gx + x, gy + 0.86, 0.07, 0.12, 12), '#26272c', 2)),
        ...[[-0.95, 0.5, 0.4], [1, 0.42, 0.34], [-0.85, h * 0.72, 0.3], [0.95, h * 0.76, 0.32]].flatMap(([x, y, r]) => [on(oval(x, y, r, r * 0.8), '#ef9a3c', 1), on(oval(x, y, r * 0.4, r * 0.8), '#f6b25a', 2), box(around(x, 0.07), [y + r * 0.75, y + r * 1.05], z, '#4a4f34')]),
      ]
    }
    return [...hung('#dcd6c9', '#efe9dc'), band([h * 0.28, h * 0.29], '#b9b1a0'), band([h * 0.24, h * 0.25], '#b9b1a0')]
  },
  /** A computer hung on the wall like a picture: a white frame, everything in it to be seen, and a sheet of glass held off by four long posts. What turns and shines is in pc.ts. */
  wallpc(w, h, d) {
    const back = -d / 2
    const [white, black] = ['#eef0f0', '#1d1f24'] as const
    const X = (k: number) => k * w
    const Y = (k: number) => k * h
    /** A cable or a tube: a band that follows a few points. */
    const band = (path: Point[], thick: number, z: number, tone: Tone) => {
      const smooth = path.flatMap((p, i): Point[] => (i ? range(4).map((k): Point => { const t = (k + 1) / 4; const [a, b, c, e] = [path[Math.max(0, i - 2)], path[i - 1], p, path[Math.min(path.length - 1, i + 1)]]; const at = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - e[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + e[n]) * t ** 3); return [at(0), at(1)] }) : [p]))
      const edge = (k: number) => smooth.map(([x, y], i): Point => { const [p, q] = [smooth[Math.max(0, i - 1)], smooth[Math.min(smooth.length - 1, i + 1)]]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [x - ((q[1] - p[1]) / l) * k, y + ((q[0] - p[0]) / l) * k] })
      return sheet([...edge(thick / 2), ...edge(-thick / 2).reverse()], [z, z + thick], tone)
    }
    return [
      // the frame, its lip on the left with holes for cables, and the shelf in the middle
      box([-w / 2, w / 2], [0, h], [back, back + 0.06], white), box([-w / 2, -w / 2 + 0.05], [0, h], [back, back + 0.34], white), box([-w / 2, w / 2], [0, 0.05], [back, back + 0.34], white), box([w / 2 - 0.05, w / 2], [0, h], [back, back + 0.2], white),
      ...[0.1, 0.2, 0.3, 0.88, 0.94].map((y) => box([-w / 2 - 0.004, -w / 2 + 0.001], around(Y(y), 0.05), around(back + 0.17, 0.05), '#6d7078', { bare: true })),
      box([X(-0.46), X(0.36)], around(Y(0.36), 0.05), [back, back + 0.56], white),
      // the board: cooling fins, memory, and a stack of sockets at the edge
      box([X(-0.42), X(0.16)], [Y(0.42), Y(0.95)], [back + 0.06, back + 0.1], black), box([X(-0.42), X(-0.33)], [Y(0.6), Y(0.93)], [back + 0.1, back + 0.3], '#3a3d46'),
      ...(['#4a8fd8', '#d8a13a', '#5fbf7a', '#d8d8d8', '#c9542f'] as const).map((c, i) => box([X(-0.42) - 0.005, X(-0.42)], around(Y(0.64) + i * 0.1, 0.055), around(back + 0.2, 0.08), c, { bare: true })),
      ...split([X(-0.32), X(-0.14)], 5, 0.012).map((x) => box(x, [Y(0.87), Y(0.93)], [back + 0.1, back + 0.26], '#5b606b', { bare: true })), ...range(4).map((i) => box(around(X(0.04 + i * 0.03), 0.028), [Y(0.62), Y(0.92)], [back + 0.1, back + 0.24], i % 2 ? '#2c2e35' : '#cfd3da')),
      round(around(X(-0.13), 0.36), around(Y(0.74), 0.001), around(back + 0.18, 0.001), black), disc(X(-0.13), Y(0.76), 0.19, back + 0.24, '#e9edf2'), disc(X(-0.13), Y(0.76), 0.155, back + 0.255, '#2a2d35'),
      // slots of the frame, and the card stood up in front of them with three fans of its own
      ...split([X(-0.46), X(-0.28)], 5, 0.045).map((x) => box(x, [Y(0.38), Y(0.6)], [back + 0.3, back + 0.34], white)), box([X(-0.46), X(-0.28)], around(Y(0.605), 0.04), [back + 0.06, back + 0.34], white),
      soft([X(-0.3), X(0.42)], [Y(0.385), Y(0.605)], [back + 0.36, back + 0.52], '#2b2d34'), box([X(-0.29), X(0.41)], [Y(0.4), Y(0.42)], [back + 0.52, back + 0.53], '#4a4d57', { bare: true }), ...PC.fans(w, h, d).filter((f) => !f.color).map((f) => disc(f.x, f.y, f.r * 1.08, f.z - 0.055, '#15161a')),
      // what feeds it all
      box([X(-0.36), X(0.2)], [0.07, Y(0.3)], [back + 0.06, back + 0.54], '#22242a'), ...range(7).map((i) => box([X(-0.33), X(0)], around(0.13 + i * 0.062, 0.018), [back + 0.54, back + 0.545], '#0f1013', { bare: true })), box([X(0.04), X(0.17)], around(Y(0.17), 0.16), [back + 0.54, back + 0.545], '#5b606b', { bare: true }),
      // the radiator the fans blow through, and the two white tubes that lead to it
      box([X(0.22), X(0.47)], [Y(0.06), Y(0.95)], [back + 0.06, back + 0.16], '#16171b'), ...PC.fans(w, h, d).filter((f) => f.color).map((f) => box(around(f.x, f.r * 2.1), around(f.y, f.r * 2.1), [back + 0.16, f.z - 0.02], '#2a2d35')),
      band([[X(-0.1), Y(0.8)], [X(0.02), Y(0.88)], [X(0.2), Y(0.86)], [X(0.32), Y(0.92)]], 0.07, back + 0.4, '#eef1f4'), band([[X(-0.1), Y(0.74)], [X(0.04), Y(0.8)], [X(0.2), Y(0.77)], [X(0.34), Y(0.7)]], 0.07, back + 0.44, '#dfe4ea'),
      // plugged in: a wide plate on the wall, black cables, and one that goes down behind the desk
      box([-w / 2 - 0.86, -w / 2 - 0.4], [Y(0.28), Y(0.28) + 0.42], [back, back + 0.03], '#f3f1ea'), ...[0.08, 0.24].map((y) => box(around(-w / 2 - 0.74, 0.11), around(Y(0.28) + y + 0.05, 0.11), [back + 0.03, back + 0.036], '#d9d6cc', { bare: true })), box(around(-w / 2 - 0.52, 0.12), around(Y(0.28) + 0.21, 0.3), [back + 0.03, back + 0.036], '#3a3d46', { bare: true }),
      ...range(3).map((i) => band([[-w / 2 - 0.52, Y(0.28) + 0.12 + i * 0.09], [-w / 2 - 0.34, Y(0.42) + i * 0.1], [-w / 2 - 0.16, Y(0.7) + i * 0.09], [X(-0.42), Y(0.68) + i * 0.1]], 0.035, back + 0.08 + i * 0.05, '#17181c')), ...range(2).map((i) => band([[-w / 2 - 0.5, Y(0.28) + 0.1 + i * 0.05], [-w / 2 - 0.25, Y(0.4) + i * 0.05], [-w / 2 - 0.05, Y(0.47) + i * 0.07], [X(-0.3), Y(0.47) + i * 0.08]], 0.035, back + 0.36 + i * 0.03, '#17181c')),
      band([[X(-0.34), Y(0.12)], [-w / 2 - 0.12, Y(0.06)], [-w / 2 - 0.1, -0.5], [-w / 2 + 0.25, -0.95]], 0.035, back + 0.03, '#17181c'),
      // the posts
      ...[-1, 1].flatMap((i) => [0.08, h - 0.08].flatMap((y) => [box(around(i * (w / 2 - 0.08), 0.07), around(y, 0.07), [back + 0.06, d / 2 - 0.04], 'steel'), box(around(i * (w / 2 - 0.08), 0.11), around(y, 0.11), [d / 2 - 0.02, d / 2 + 0.02], 'steel')])),
    ]
  },
  screen: (w, h, d) => [box([-w / 2, w / 2], [0, h], [-0.02, d / 2], DARK, stop), box([-w / 2 + 0.07, w / 2 - 0.07], [0.1, h - 0.07], [d / 2, d / 2 + 0.01], 'screen'), box(around(0, w * 0.3), [h * 0.3, h * 0.7], [-d / 2, 0], DARK)],
  monitor: (w, h, d) => [box([-w / 2, w / 2], [h > 1.7 ? 0.45 : 0, h], [-d / 4, d / 4], DARK), box([-w / 2 + 0.05, w / 2 - 0.05], [h > 1.7 ? 0.5 : 0.05, h - 0.05], [d / 4, d / 4 + 0.01], 'screen'), ...(h > 1.7 ? [box(around(0, 0.14), [0.04, 0.6], [-d / 4 - 0.1, -d / 4], DARK), box(around(0, 0.8), [0, 0.04], [-d / 2 - 0.1, d / 2 + 0.15], DARK)] : [box(around(0, 0.3), [h * 0.4, h * 0.6], [-d / 2 - 0.35, -d / 4], DARK)])],
  pool(w, h, d) {
    // a pocket is a dark hole in a leather ring, and a cushion runs from one to the next with its ends cut off
    const pockets = [-1, 0, 1].flatMap((i) => [-1, 1].flatMap((k) => [round(around(i * (w / 2 - 0.34), 0.62), [h - 0.24, h + 0.012], around(k * (d / 2 - (i ? 0.34 : 0.26)), 0.62), '#4a3226'), round(around(i * (w / 2 - 0.34), 0.48), [h - 0.24, h + 0.022], around(k * (d / 2 - (i ? 0.34 : 0.26)), 0.48), '#17181c')]))
    const top: Span = [h - 0.13, h - 0.025]
    const cushion = (a: Point, b: Point, c: Point, e: Point) => ({ ...box([Math.min(a[0], c[0]), Math.max(b[0], e[0])], top, [Math.min(a[1], c[1], b[1]), Math.max(b[1], e[1], c[1])], CLOTH), form: 'flat' as const, side: [a, b, e, c] })
    const cushions = [
      ...[-1, 1].flatMap((k) => [-1, 1].map((i) => cushion([i * 0.3, k * (d / 2 - 0.28)], [i * (w / 2 - 0.58), k * (d / 2 - 0.28)], [i * 0.36, k * (d / 2 - 0.42)], [i * (w / 2 - 0.72), k * (d / 2 - 0.42)]))),
      ...[-1, 1].map((i) => cushion([i * (w / 2 - 0.28), -d / 2 + 0.58], [i * (w / 2 - 0.28), d / 2 - 0.58], [i * (w / 2 - 0.42), -d / 2 + 0.72], [i * (w / 2 - 0.42), d / 2 - 0.72])),
    ]
    const sights = [...[-1, 1].flatMap((k) => [-3, -2, -1, 1, 2, 3].map((i) => round(around((i * w) / 8.4, 0.05), [h, h + 0.006], around(k * (d / 2 - 0.14), 0.05), 'white'))), ...[-1, 1].flatMap((i) => [-1, 0, 1].map((k) => round(around(i * (w / 2 - 0.14), 0.05), [h, h + 0.006], around((k * d) / 4, 0.05), 'white')))]
    return [
      ...legs(w, d, h - 0.8, 0.55, WOOD, 0.4),
      box([-w / 2 + 0.2, w / 2 - 0.2], [h - 0.85, h - 0.2], [-d / 2 + 0.2, d / 2 - 0.2], WOOD, stop),
      box([-w / 2 + 0.25, w / 2 - 0.25], [h - 0.2, h - 0.12], [-d / 2 + 0.25, d / 2 - 0.25], CLOTH),
      ...[-1, 1].flatMap((i) => [box([-w / 2, w / 2], [h - 0.25, h], i < 0 ? [-d / 2, -d / 2 + 0.28] : [d / 2 - 0.28, d / 2], WOOD, stop), box(i < 0 ? [-w / 2, -w / 2 + 0.28] : [w / 2 - 0.28, w / 2], [h - 0.25, h], [-d / 2 + 0.28, d / 2 - 0.28], WOOD, stop)]),
      ...cushions, ...pockets, ...sights,
    ]
  },
  fireplace: (w, h, d) => [
    box([-w / 2, -w / 2 + 1.1], [0, h - 0.25], [-d / 2, d / 2 - 0.1], WHITE, stop),
    box([w / 2 - 1.1, w / 2], [0, h - 0.25], [-d / 2, d / 2 - 0.1], WHITE, stop),
    box([-w / 2 + 1.1, w / 2 - 1.1], [2.6, h - 0.25], [-d / 2, d / 2 - 0.1], WHITE, stop),
    box([-w / 2 + 1.1, w / 2 - 1.1], [0, 2.6], [-d / 2, -d / 2 + 0.1], 'screen', stop),
    box([-w / 2 - 0.1, w / 2 + 0.1], [h - 0.25, h], [-d / 2, d / 2 + 0.1], WOOD, stop),
    box([-w / 2, w / 2], [0, 0.12], [d / 2 - 0.1, d / 2 + 0.7], CLOTH),
    ...[0.12, 0.3].map((y, i) => roll([-0.75 + i * 0.1, 0.75 - i * 0.1], [y, y + 0.24], around(-0.05 + i * 0.05, 0.24), DARK)),
  ],
  cattree: (w, h, d) => [
    box([-w / 2, w / 2], [0, 0.2], [-d / 2, d / 2], CLOTH, stop),
    ...[[-0.35, -0.3, h - 0.3], [0.4, 0.3, h * 0.55]].map(([x, z, top]) => round(around(x, 0.28), [0.2, top], around(z, 0.28), WOOD, stop)),
    round(around(0.2, 1), [h * 0.52, h * 0.52 + 0.12], around(0.15, 0.95), CLOTH, stop),
    soft(around(-0.35, 0.75), [1, 1.9], [-d / 2, 0.1], CLOTH, stop),
    round(around(-0.15, 1.15), [h - 0.35, h], around(-0.1, 1.1), CLOTH, { foot: 0.85, stop: true }),
  ],
  /** A whole castle for cats: posts wound with rope, houses with round doors, a barrel to sleep in, and a ladder. */
  cattower(w, h, d) {
    const [plush, brown, rope] = ['#d9ccae', '#6b4a35', '#cdb58c'] as const
    const [X, Y] = [(u: number) => u * w, (v: number) => v * h]
    const post = (u: number, from: number, to: number, z = 0): Part[] => [round(around(X(u), 0.3), [Y(from), Y(to)], around(z, 0.3), rope, stop), ...range(Math.floor((Y(to) - Y(from)) / 0.3)).map((i) => round(around(X(u), 0.32), around(Y(from) + 0.15 + i * 0.3, 0.02), around(z, 0.32), '#b39a70', { bare: true }))]
    const shelf = (a: number, b: number, v: number) => box([X(a), X(b)], [Y(v) - 0.1, Y(v)], [-d / 2, d / 2], brown, stop)
    const house = (u: number, v: number, wide: number, tall: number): Part[] => {
      const [x, y, z] = [X(u), Y(v), d / 2 - 0.12]
      const arch: Point[] = [[x - wide * 0.27, y + 0.08], ...range(9).map((i): Point => [x - Math.cos((i * Math.PI) / 8) * wide * 0.27, y + tall * 0.5 + Math.sin((i * Math.PI) / 8) * wide * 0.24]), [x + wide * 0.27, y + 0.08]]
      return [box(around(x, wide), [y, y + tall], [-d / 2 + 0.1, z], plush, stop), sheet(arch, [z, z + 0.012], '#54402f')]
    }
    const barrel = Y(0.37)
    return [
      shelf(-0.5, 0.5, 0.035), ...post(-0.36, 0.035, 0.97), ...post(-0.12, 0.035, 0.3), ...post(0.4, 0.035, 0.72), ...post(0.2, 0.52, 0.72), shelf(-0.5, 0.1, 0.19), shelf(0.12, 0.5, 0.2), shelf(-0.46, -0.05, 0.47), shelf(0.02, 0.5, 0.52), shelf(-0.5, 0.5, 0.72),
      ...house(-0.26, 0.47, 1.45, Y(0.17)), ...house(0.3, 0.2, 1.4, Y(0.16)), ...house(0.24, 0.72, 1.25, Y(0.17)), soft(around(X(0.24), 1.35), [Y(0.89), Y(0.93)], [-d / 2 + 0.05, d / 2 - 0.05], brown), soft(around(X(-0.33), 1.2), [Y(0.97), h], [-d / 2 + 0.1, d / 2 - 0.1], '#a8875d'),
      roll([X(-0.4), X(-0.02)], [barrel - 0.55, barrel + 0.55], [-0.55, 0.55], plush, stop), roll([X(-0.02), X(-0.02) + 0.012], [barrel - 0.4, barrel + 0.4], [-0.4, 0.4], '#54402f'),
      // the ladder up to the feeder
      { ...box([X(-0.04), X(0.18)], [Y(0.2), Y(0.52)], [d / 2 - 0.45, d / 2 - 0.35], brown), form: 'front', side: [[X(-0.05), Y(0.19)], [X(0.02), Y(0.19)], [X(0.16), Y(0.52)], [X(0.09), Y(0.52)]] }, ...range(4).map((i) => roll(around(X(0.0 + i * 0.034), 0.42), around(Y(0.24 + i * 0.075), 0.11), [d / 2 - 0.34, d / 2 - 0.23], rope)),
      box(around(X(0.18), 0.6), [Y(0.52), Y(0.54)], [-0.1, d / 2 - 0.1], '#c9d2da'), { ...box(around(X(0.18), 0.6), [Y(0.54), Y(0.54) + 0.5], [-0.05, 0.02], '#e9eef2'), form: 'front', side: [[X(0.18) - 0.3, Y(0.54)], ...range(7).map((i): Point => [X(0.18) - Math.cos((i * Math.PI) / 6) * 0.3, Y(0.54) + 0.2 + Math.sin((i * Math.PI) / 6) * 0.32]), [X(0.18) + 0.3, Y(0.54)]] },
      ...(['#f0c52e', '#5aa5d8', '#e8857a', '#5aa5d8', '#f0c52e'] as const).map((c, i) => ball(around(X(-0.42 + i * 0.05), 0.2), [Y(0.19), Y(0.19) + 0.2], around(d / 2 - 0.25 - (i % 2) * 0.15, 0.2), c)),
    ]
  },
  /** Boards in a corner, one left, one right, held by thin black wire. It stands in the corner on its left. */
  cornershelf: (w, h, d) => range(5).flatMap((i): Part[] => {
    const [y, x] = [0.35 + i * ((h - 0.6) / 4.4), i % 2 ? w * 0.18 : -w * 0.18]
    const things: Part[][] = [[round(around(x, 0.2), [y, y + 0.22], around(0, 0.2), '#efece4', { foot: 0.7 }), ball(around(x, 0.3), [y + 0.15, y + 0.42], around(0, 0.3), 'leaf')], [round(around(x, 0.16), [y, y + 0.28], around(0, 0.16), '#8a6a45'), ball(around(x, 0.13), [y + 0.26, y + 0.4], around(0, 0.13), '#d9a441')], [sheet(oval(x, y + 0.24, 0.22, 0.22), [-0.05, 0.04], '#d9d3c4')], [round(around(x, 0.22), [y, y + 0.18], around(0, 0.22), '#efece4')], [round(around(x, 0.24), [y, y + 0.24], around(0, 0.24), '#efece4'), ...range(5).map((k) => ball(around(x - 0.3 + k * 0.15, 0.17), [y + 0.4 + some(k) * 0.35, y + 0.57 + some(k) * 0.35], around(some(k + 4) * 0.2, 0.17), '#c23a5a'))]]
    return [box(around(x, w * 0.64), [y - 0.05, y], [-d / 2, d / 2], '#3a2f2a'), ...range(5).map((k) => box(around(x - w * 0.3 + k * w * 0.15, 0.02), [y - 0.05 - 0.09 * (k + 1), y - 0.05], [-d / 2, -d / 2 + 0.02], 'black', { bare: true })), ...things[i]]
  }),
  /** A spider plant in a net of white cord. The cord goes all the way up to the ceiling. */
  hangplant(w, h) {
    const pot = 0.95
    return [
      round(around(0, 0.5), [pot, pot + 0.48], around(0, 0.5), '#f1eee6', { foot: 0.7 }), ...fronds(0, pot + 0.5, 0, w * 0.5, 26), box(around(0, 0.05), [pot + 1.9, h], around(0, 0.05), '#e6ddc8'), ball(around(0, 0.13), [pot + 1.85, pot + 1.98], around(0, 0.13), '#e6ddc8'), round(around(0, 0.08), [pot - 0.55, pot], around(0, 0.08), '#e6ddc8', { foot: 1.6 }),
      ...range(4).map((i): Part => { const [x, z] = [Math.cos(i * 1.571 + 0.5) * 0.27, Math.sin(i * 1.571 + 0.5) * 0.27]; const t = 0.02; const f: [number, number, number][] = [[x - t, pot + 0.1, z], [x + t, pot + 0.1, z], [t, pot + 1.9, 0], [-t, pot + 1.9, 0]]; const g: [number, number, number][] = [[x, pot + 0.1, z - t], [x, pot + 0.1, z + t], [0, pot + 1.9, t], [0, pot + 1.9, -t]]; return { ...box([-0.3, 0.3], [pot, pot + 1.9], [-0.3, 0.3], '#e6ddc8', { bare: true }), form: 'mesh', crease: 180, faces: [f, f.slice().reverse(), g, g.slice().reverse()] } }),
    ]
  },
  /** A low black cabinet with boards laid in a zigzag on its doors, and pots on top. */
  zigcab(w, h, d) {
    const doors = split([-w / 2 + 0.05, w / 2 - 0.05], 2, 0.04)
    const pots = (['#d9d3c4', '#c0643c', '#6f8f9a'] as const).flatMap((c, i): Part[] => { const x = -w * 0.3 + i * w * 0.3; const wide = 0.6 - i * 0.08; return [round(around(x, wide), [h, h + 0.5 - i * 0.05], around(0, wide), c, { foot: 0.72 }), ...fronds(x, h + 0.45 - i * 0.05, 0, i === 1 ? 0.3 : 0.6, i === 1 ? 6 : 16, i * 9)] })
    return [
      ...legs(w, d, 0.25, 0.14, 'black'), box([-w / 2, w / 2], [0.25, h], [-d / 2, d / 2 - 0.05], '#33302e', stop), box([-w / 2 - 0.04, w / 2 + 0.04], [h - 0.09, h], [-d / 2, d / 2], '#403b38'),
      ...doors.flatMap((x) => [box(x, [0.32, h - 0.13], [d / 2 - 0.05, d / 2], '#3b3633'), ...range(5).flatMap((k) => [-1, 1].map((s): Part => { const [m, y, e] = [(x[0] + x[1]) / 2, 0.45 + k * ((h - 0.85) / 5), s < 0 ? x[0] + 0.06 : x[1] - 0.06]; return sheet([[m, y], [e, y + 0.24], [e, y + 0.3], [m, y + 0.06]], [d / 2, d / 2 + 0.01], k % 2 ? '#55493f' : '#4a423c') }))]),
      ...pots,
    ]
  },
  /** A blind of brown cloth, pulled up in folds under a wide board of the same. */
  romanshade: (w, h, d) => [soft([-w / 2, w / 2], [h * 0.45, h], [-d / 2, d / 2], '#5d5140'), ...range(3).map((i) => box([-w / 2 + 0.05, w / 2 - 0.05], [i * h * 0.15, h * 0.45], [-d / 2, d / 2 - 0.12 - i * 0.03 + 0.02], i % 2 ? '#574b3b' : '#635644'))],
  /** The vacuum that does its rounds by itself, waiting. */
  robovac: (w, h, d) => [round([-w / 2, w / 2], [0.04, h * 0.82], [-d / 2, d / 2], '#26272b'), round(around(0, w * 0.93), [h * 0.82, h * 0.86], around(0, d * 0.93), '#3a3c42'), round(around(0, w * 0.26), [h * 0.86, h], around(-d * 0.12, d * 0.26), '#1d1e22'), box(around(-w * 0.08, w * 0.3), [h * 0.3, h * 0.66], [d * 0.44, d * 0.505], '#0f1013'), round(around(w * 0.16, 0.05), [h * 0.86, h * 0.9], around(d * 0.3, 0.05), '#7fdc4a')],
  /** Where the vacuum lives: a dark tower with a fluted front that empties and washes it, open at the foot, with a ramp. */
  robodock(w, h, d) {
    const [dark, face, rib] = ['#2b2c31', '#34363c', '#3f4148'] as const
    const [gap, back] = [h * 0.27, d * 0.62] // the robot stands under it as far as this
    const front = -d / 2 + back
    return [
      box([-w / 2, w / 2], [gap, h], [-d / 2, front], dark, stop), box([-w / 2, w / 2], [0, gap], [-d / 2, -d / 2 + 0.22], dark, stop), ...[-1, 1].map((i) => box(around(i * (w / 2 - 0.03), 0.06), [0, gap], [-d / 2, front - 0.12], dark)),
      box([-w / 2 + 0.02, w / 2 - 0.02], [gap + 0.02, h * 0.6], [front, front + 0.02], face), ...split([-w / 2 + 0.02, w / 2 - 0.02], 10, 0.02).map((x) => box(x, [h * 0.62, h - 0.02], [front, front + 0.025], rib, { bare: true })), box([-w / 2, w / 2], around(h * 0.61, 0.012), [front, front + 0.03], '#17181b', { bare: true }),
      box(around(-w * 0.4, 0.015), around(h * 0.9, 0.06), [front + 0.025, front + 0.035], '#e9f3ff', { bare: true }), box([-w / 2 + 0.05, w / 2 - 0.05], [h, h + 0.02], [-d / 2 + 0.05, front - 0.05], face),
      { ...box([-w / 2 - 0.02, w / 2 + 0.02], [0, 0.07], [front - 0.1, d / 2], dark), form: 'side', side: [[-d / 2 + 0.2, 0], [d / 2, 0], [d / 2 - 0.02, 0.015], [front + 0.05, 0.05], [-d / 2 + 0.2, 0.05]] },
    ]
  },
  /** A little slate on a string that warns of the cat. */
  catsign: (w, h, d) => [box([-w / 2, w / 2], [0, h * 0.75], [-d / 2, d / 2], '#6b4a35'), box([-w / 2 + 0.04, w / 2 - 0.04], [0.04, h * 0.75 - 0.04], [d / 2, d / 2 + 0.01], '#26272b'), ...[0.6, 0.42, 0.3, 0.16].map((y, i) => box(around(0, w * (i ? 0.62 - (i % 2) * 0.12 : 0.72)), around(h * y, i ? 0.025 : 0.09), [d / 2 + 0.01, d / 2 + 0.015], '#efece4', { bare: true })), ...[-1, 1].map((i) => sheet([[i * (w / 2 - 0.06), h * 0.75], [i * (w / 2 - 0.09), h * 0.75], [0, h - 0.02], [0, h]], [-0.01, 0.01], '#a58c62'))],
  /** The band of the Milky Way over a dark desert, higher than it is wide. */
  nightposter: (w, h, d) => night(w, h, d),
  /** An old bus with neither wheels nor windows, left in the desert under the stars. */
  buspicture(w, h, d) {
    const z: Span = [d / 2 + 0.008, d / 2 + 0.014]
    const [X, Y] = [(u: number) => u * w, (v: number) => v * h]
    return [
      ...night(w, h, d), sheet([[X(-0.3), Y(0.26)], [X(0.3), Y(0.2)], [X(0.38), Y(0.3)], [X(0.38), Y(0.44)], [X(0.31), Y(0.53)], [X(-0.28), Y(0.42)], [X(-0.31), Y(0.36)]], z, '#a4532f'), sheet([[X(-0.28), Y(0.42)], [X(0.31), Y(0.53)], [X(0.31), Y(0.5)], [X(-0.28), Y(0.395)]], [z[1], z[1] + 0.004], '#d98a52'),
      ...range(7).map((i) => { const [a, b] = [-0.27 + i * 0.08, -0.21 + i * 0.08]; const up = (u: number) => 0.4 + (u + 0.28) * 0.18; return sheet([[X(a), Y(up(a) - 0.085)], [X(b), Y(up(b) - 0.09)], [X(b), Y(up(b) - 0.02)], [X(a), Y(up(a) - 0.02)]], [z[1], z[1] + 0.004], '#1b1a2c') }), sheet([[X(0.32), Y(0.33)], [X(0.37), Y(0.34)], [X(0.37), Y(0.43)], [X(0.32), Y(0.48)]], [z[1], z[1] + 0.004], '#1b1a2c'),
    ]
  },
  /** White orchids on a bent stem. */
  orchid: (w, h) => [round(around(0.1, 0.45), [0, 0.1], around(0, 0.4), '#2b2c31'), ...[-1, 1].map((i) => soft(around(0.1 + i * 0.16, 0.34), [0.08, 0.42], around(i * 0.05, 0.12), '#4f8f3f', { turn: i * 25 })), sheet([[0.08, 0.1], [0.06, h * 0.45], [-0.04, h * 0.74], [-w * 0.35, h * 0.85], [-w * 0.35, h * 0.88], [-0.01, h * 0.78], [0.1, h * 0.46], [0.12, 0.1]], [-0.02, 0.02], '#5b7a3f'), ...range(7).map((i) => { const [x, y] = [-w * 0.42 + (i % 3) * 0.13, h * 0.94 - i * 0.12]; return ball(around(x, 0.2), [y - 0.18, y], around((i % 2) * 0.1 - 0.05, 0.12), i % 3 ? '#fbf9f6' : '#efe6ee') })],
  /** White and yellow flowers in a vase, with ivy that hangs over the edge in front of them. */
  bouquet: (w, h, d) => [
    round(around(0, 0.3), [0, h * 0.4], around(0, 0.3), '#e6dfcf', { foot: 1.2 }), ...range(16).map((i) => { const a = i * 2.4; const r = 0.12 + Math.sqrt(i / 16) * w * 0.26; const y = h * (0.86 - (i / 16) * 0.32); return ball(around(Math.cos(a) * r, 0.27), [y - 0.13, y + 0.12], around(Math.sin(a) * r * 0.7, 0.27), (['#fbf6e6', '#f3d489', '#fbf6e6', '#fdfbf4'] as const)[i % 4]) }),
    ...range(3).map((i) => box(around(-0.12 + i * 0.13, 0.07), [h * 0.75, h * (0.94 + (i % 2) * 0.06)], around(-0.08, 0.07), '#7f86c4')), ...range(9).map((i) => ball(around((some(i) - 0.5) * w * 1.1, 0.24), [0.02 - (i % 3) * 0.02, 0.24], around(d * 0.3 + some(i + 5) * 0.12, 0.24), i % 2 ? '#3f7a3f' : '#5b9450')),
    ...range(7).map((i) => ball(around(w * 0.18 + (some(i + 2) - 0.5) * 0.32, 0.2), [-0.12 - i * 0.14, 0.06 - i * 0.14], around(d / 2 + 0.02, 0.13), i % 2 ? '#3f7a3f' : '#5b9450')),
  ],
  /** A tabby that found the highest place in the house, and stays there. */
  tabby: (w, h, d) => [
    soft([-w / 2, w / 2], [0, h * 0.62], [-d / 2, d / 2 - 0.2], '#8a6a48'), ...range(4).map((i) => box(around(-w * 0.32 + i * w * 0.2, 0.07), [h * 0.62, h * 0.63], [-d / 2 + 0.1, d / 2 - 0.3], '#4a382a', { bare: true })), ball(around(w * 0.1, 0.5), [h * 0.42, h * 0.9], [d / 2 - 0.45, d / 2 - 0.02], '#94734f'),
    ...[-1, 1].map((i) => sheet([[w * 0.1 + i * 0.06, h * 0.84], [w * 0.1 + i * 0.23, h * 0.76], [w * 0.1 + i * 0.2, h]], [d / 2 - 0.28, d / 2 - 0.22], '#6b5038')), ...[-1, 1].map((i) => ball(around(w * 0.1 + i * 0.1, 0.09), around(h * 0.69, 0.08), [d / 2 - 0.09, d / 2 - 0.01], '#d9c23f')), ball(around(w * 0.1, 0.17), around(h * 0.56, 0.12), [d / 2 - 0.09, d / 2 + 0.02], '#efe6d6'), ...[-1, 1].map((i) => soft(around(w * 0.1 + i * 0.13, 0.17), [0, 0.13], [d / 2 - 0.35, d / 2 + 0.03], '#efe6d6')),
  ],
  /** A pellet grill: the hopper with the controller on the left, the barrel, and its chimney on the right. */
  /** A drum on two wheels that burns pellets out of the box at its side, with a round window in the lid. */
  grill: (w, h, d) => {
    const [x, y, r, z] = [w * 0.12, h - 1.2, Math.min(0.95, d / 2 - 0.08), d / 2 - 0.62]
    const [a, b] = [-w * 0.24, w / 2 - 0.28]
    const drum = range(12).map((k): Point => [Math.cos((k * Math.PI) / 6) * r - 0.1, y + Math.sin((k * Math.PI) / 6) * r])
    return [
      { ...box([a, b], [y - r, y + r], [-r - 0.1, r - 0.1], '#3f6b5c', stop), form: 'side', side: drum },
      ...[a, b].map((u, i): Part => ({ ...box(i ? [u, u + 0.06] : [u - 0.06, u], [y - r, y + r], [-r - 0.1, r - 0.1], '#2f5146'), form: 'side', side: drum.map(([v, up]): Point => [(v + 0.1) * 1.05 - 0.1, y + (up - y) * 1.05]) })),
      box([a, b], [y - 0.05, y + 0.02], [r - 0.16, r - 0.07], '#d9b25a'), sheet(oval(x, y + r * 0.42, 0.26, 0.26, 14), [r * 0.72, r * 0.9 - 0.08], '#d9b25a'), sheet(oval(x, y + r * 0.42, 0.18, 0.18, 14), [r * 0.9 - 0.08, r * 0.9 - 0.06], '#2b2a2d'),
      box(around(x, w * 0.36), [y + 0.12, y + 0.19], [r - 0.02, r + 0.05], WOOD), ...[-1, 1].map((i) => box(around(x + i * w * 0.15, 0.06), [y + 0.12, y + 0.19], [r - 0.2, r], DARK)),
      // what the pellets are in, and what it is told
      box([-w / 2, a - 0.1], [y - r * 0.9, h - 0.42], [-d / 2 + 0.2, z], '#e9e0cc', stop), box([-w / 2 - 0.05, a - 0.05], [h - 0.42, h - 0.3], [-d / 2 + 0.15, z + 0.05], '#3f6b5c'), box([-w / 2 + 0.12, a - 0.22], [h - 1.05, h - 0.65], [z, z + 0.03], 'screen'), sheet(oval((a - 0.1 - w / 2) / 2, h - 1.35, 0.13, 0.13, 12), [z, z + 0.08], '#d9b25a'),
      box([a, b], [y - r * 0.5, y - r * 0.5 + 0.07], [r - 0.25, d / 2], WOOD), round(around(b - 0.3, 0.26), [y + r * 0.8, h + 0.45], around(-0.35, 0.26), DARK), round(around(b - 0.3, 0.44), [h + 0.45, h + 0.56], around(-0.35, 0.44), DARK, { foot: 1.2 }),
      ...[-1, 1].flatMap((k) => [box(around(-w / 2 + 0.3, 0.13), [0, y - r * 0.6], around(k * (d / 2 - 0.45), 0.13), DARK), box(around(b - 0.25, 0.13), [0.3, y - r * 0.6], around(k * (d / 2 - 0.45), 0.13), DARK), roll(around(b - 0.25 + 0.16, 0.16), [0, 0.76], around(k * (d / 2 - 0.45), 0.76), DARK)]),
      box([-w / 2 + 0.24, b - 0.18], [0.5, 0.58], [-d / 2 + 0.4, d / 2 - 0.4], WOOD),
    ]
  },

  // whatever drives has its back to the front of the plan, and keeps its own proportions
  ...ON_WHEELS,
  /**
   * The server rack on its casters with a sheet of plywood on top, and the network rack that is bolted to the wall above it. The devices in them
   * come from the plan: here are the rails, the panels, the shelves under what has no ears, and the cables. `U` is a unit of a rack.
   */
  racks(w) {
    const wide = Math.min(1.75, w)
    const U = 1.75 / 12
    const [FRAME, RAIL, PANEL, HOLE, CABLE]: Tone[] = ['#4a4e59', '#6b707d', '#33363f', '#17181d', '#d8432f']
    const [low, up] = [(n: number) => 0.4 + (n - 1) * U, (n: number) => 4.4 + (n - 1) * U]
    const sides = [-1, 1]
    const post = (wide - 0.13) / 2
    /** Where the fronts of the devices are, and where each rack ends at the back. The wall is 1.63 behind the middle. */
    const [near, back, flush, wall] = [0.9, -0.9, -0.15, -1.62]
    const panel = (y: number, z: number, units = 1) => box([-0.8, 0.8], [y + 0.006, y + units * U - 0.006], [z, z + 0.025], PANEL)
    const slots = (y: number, z: number) => split([-0.6, 0.6], 9, 0.05).map((x) => box(x, [y + 0.045, y + U - 0.045], [z + 0.025, z + 0.03], HOLE, { bare: true }))
    /** A row of jacks, each with its white lip. */
    const jacks = (y: number, z: number, n = 12) => split([-0.68, 0.68], n, 0.035).flatMap((x) => [box(x, [y + 0.03, y + U - 0.035], [z + 0.025, z + 0.03], '#c9ccd2', { bare: true }), box([x[0] + 0.015, x[1] - 0.015], [y + 0.045, y + U - 0.05], [z + 0.03, z + 0.034], HOLE, { bare: true })])
    /** What holds a thing with a front of its own to the rails. */
    const ears = (y: number, z: number) => sides.map((i) => box(around(i * 0.765, 0.075), [y + 0.006, y + U - 0.006], [z, z + 0.02], PANEL))
    const shelf = (y: number, z: number, deep: number): Part[] => [box([-0.745, 0.745], [y - 0.03, y], [z - deep, z], FRAME), ...sides.map((i) => box(around(i * 0.765, 0.075), [y - 0.03, y + U - 0.04], [z, z + 0.02], PANEL))]
    /** A cord that leaves one jack, hangs a little to the front, and goes back into another. */
    const cord = (x: number, from: number, to: number, z: number, tone: Tone): Part[] => [box(around(x, 0.03), around(from, 0.03), [z + 0.02, z + 0.11], tone, { bare: true }), box(around(x, 0.03), [to - 0.015, from + 0.015], [z + 0.08, z + 0.11], tone, { bare: true }), box(around(x, 0.03), around(to, 0.03), [z + 0.02, z + 0.11], tone, { bare: true })]
    const upright = (y: Span, z: number, units: number, from: number): Part[] => sides.flatMap((i) => [box(around(i * post, 0.13), y, [z - 0.13, z], FRAME), box(around(i * post, 0.07), [from, from + units * U], [z, z + 0.004], RAIL, { bare: true })])
    return [
      // the one on the floor: four uprights, a frame above and below, and somewhere to roll to
      ...upright([0.3, 2.62], near - 0.01, 15, 0.4),
      ...sides.map((i) => box(around(i * post, 0.13), [0.3, 2.62], [back, back + 0.13], FRAME)),
      ...[0.3, 2.53].flatMap((y) => [...sides.map((i) => box(around(i * post, 0.13), [y, y + 0.09], [back + 0.13, near - 0.14], FRAME)), ...[near - 0.14, back].map((z) => box([-post + 0.065, post - 0.065], [y, y + 0.09], [z, z + 0.13], FRAME))]),
      ...sides.flatMap((i) => [near - 0.12, back + 0.12].flatMap((z) => [box(around(i * post, 0.1), [0.2, 0.3], around(z, 0.1), RAIL), roll(around(i * post, 0.08), [0, 0.24], around(z, 0.24), HOLE)])),
      box([-wide / 2 - 0.12, wide / 2 + 0.12], [2.62, 2.7], [back - 0.1, near + 0.1], WOOD),
      // from the top: a drawer for what one never finds, the jacks, a shelf with the small switch on it, and a lot of room for later
      panel(low(14), near, 2), box(around(0, 0.5), around(low(15), 0.05), [near + 0.025, near + 0.07], RAIL), panel(low(13), near), ...jacks(low(13), near), ...shelf(low(12) + 0.03, near, 0.9),
      ...ears(low(9), near), ...sides.map((i) => box(around(i * 0.735, 0.02), [low(9), low(9) + 0.1], [back + 0.1, near - 0.1], RAIL)), ...ears(low(1), near),
      ...[-0.3, -0.18, -0.06, 0.06, 0.18].flatMap((x, i) => cord(x, low(13) + 0.06, low(12) + 0.08, near, i === 2 ? '#3a6fa8' : CABLE)),
      // the one on the wall: two rails in front, two flat bars on the wall, and arms between them
      ...upright([4.3, 6.2], flush - 0.01, 12, 4.4),
      ...sides.flatMap((i) => [box(around(i * post, 0.2), [4.2, 6.3], [wall, wall + 0.05], FRAME), ...[4.3, 6.1].map((y) => box(around(i * post, 0.1), [y, y + 0.1], [wall + 0.05, flush - 0.14], FRAME)), ...[4.25, 6.25].map((y) => roll(around(i * post, 0.05), around(y, 0.05), [wall + 0.05, wall + 0.07], RAIL, { bare: true }))]),
      ...[4.3, 6.1].flatMap((y) => [box([-post + 0.065, post - 0.065], [y, y + 0.1], [flush - 0.14, flush - 0.01], FRAME), box([-post + 0.1, post - 0.1], [y, y + 0.1], [wall, wall + 0.05], FRAME)]),
      panel(up(12), flush), ...slots(up(12), flush), panel(up(11), flush), ...jacks(up(11), flush), ...ears(up(10), flush), panel(up(9), flush), ...slots(up(9), flush),
      ...shelf(up(7) + 0.03, flush, 0.8), ...shelf(up(3), flush, 0.8), ...ears(up(1), flush),
      // sockets in a row, with a switch that nobody touches
      panel(up(2), flush), ...split([-0.62, 0.42], 7, 0.04).map((x) => box(x, [up(2) + 0.035, up(3) - 0.035], [flush + 0.025, flush + 0.03], HOLE, { bare: true })), box(around(0.6, 0.1), [up(2) + 0.045, up(3) - 0.045], [flush + 0.025, flush + 0.045], CABLE),
      ...range(6).flatMap((i) => cord(-0.52 + i * 0.17, up(11) + 0.06, up(10) + 0.06, flush, i === 4 ? '#e0a92e' : CABLE)),
      // everything in the house comes down the wall here, and a little of it goes on to the rack below
      ...range(4).map((i) => round(around(0.2 + i * 0.075, 0.06), [5.9, 7.95], around(wall + 0.07, 0.06), i === 2 ? '#3a6fa8' : CABLE, { bare: true })), ...[6.7, 7.5].map((y) => box([0.14, 0.49], [y, y + 0.06], [wall, wall + 0.12], HOLE)),
      ...[0, 1].map((i) => round(around(-0.55 + i * 0.075, 0.06), [0.5, 4.5], around(wall + 0.07, 0.06), i ? CABLE : HOLE, { bare: true })), box([-0.62, -0.41], [3.4, 3.46], [wall, wall + 0.12], RAIL),
      box([-w / 2, w / 2], [0, 6.2], [-1, 1], 'none', stop),
    ]
  },

  // ---------- devices ----------
  ap: (w, h, d) => [soft([-w / 2, w / 2], [0, h], [-d / 2, d / 2], WHITE), box(around(0, 0.08), [h * 0.75, h * 0.82], [d / 2, d / 2 + 0.01], 'red')],
  cast: (w, h, d) => [round([-w / 2, w / 2], [0, h], [-d / 2, d / 2], WHITE), box(around(0, 0.05), [h, h + 0.2], [-0.02, 0.02], DARK)],
  camera: (w, h, d) => [box(around(0, 0.25), [h * 0.3, h * 0.7], [-d / 2, 0], WHITE), roll([-w / 2, w / 2], [0, h], [-0.02, d / 2], WHITE), box(around(0, 0.16), around(h / 2, 0.16), [d / 2 - 0.02, d / 2 + 0.02], 'screen')],
  doorbell: (w, h, d) => [soft([-w / 2, w / 2], [0, h], [-d / 2, d / 2], DARK), box(around(0, 0.13), [0.09, 0.22], [d / 2, d / 2 + 0.02], WHITE), box(around(0, 0.1), [h - 0.2, h - 0.1], [d / 2, d / 2 + 0.02], 'screen')],
  thermostat: (w, h, d) => [box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], WHITE), box([-w / 2 + 0.03, w / 2 - 0.03], [0.03, h - 0.03], [d / 2, d / 2 + 0.01], 'screen')],
  sensor: (w, h, d) => [soft([-w / 2, w / 2], [0, h], [-d / 2, d / 2], WHITE)],
  display: (w, h, d) => [soft(around(0, w * 0.6), [0, 0.14], [-d / 2, d / 2], CLOTH), box([-w / 2, w / 2], [0.12, h], [-0.02, 0.06], WHITE), box([-w / 2 + 0.05, w / 2 - 0.05], [0.17, h - 0.05], [0.06, 0.07], 'screen')],
  flap: (w, h, d) => [box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], WHITE), box([-w / 2 + 0.1, w / 2 - 0.1], [0.1, h - 0.2], [-d / 2 - 0.01, d / 2 + 0.01], CLOTH), box(around(0, 0.06), [h - 0.13, h - 0.07], [-d / 2 - 0.02, d / 2 + 0.02], 'red')],
  opener: slab,
  /** Four rows of panels, for garages nobody has the measurements of. */
  garagedoor: (w, h, d) => [box([-w / 2, w / 2], [0, h], [-d / 2, 0], WHITE, stop), ...split([0.05, h - 0.05], 4, 0.1).flatMap((y) => split([-w / 2 + 0.1, w / 2 - 0.1], Math.round(w / 4), 0.3).map((x) => box(x, y, [0, d / 2], 'white')))],
  switch: (w, h, d) => [
    box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], '#2b2e37'),
    ...split([-w / 2 + 0.06, w / 2 - 0.16], 8, 0.03).flatMap((x, i) => [box(x, [h * 0.18, h * 0.66], [d / 2, d / 2 + 0.006], '#8b9099', { bare: true }), box([x[0] + 0.012, x[1] - 0.012], [h * 0.26, h * 0.58], [d / 2 + 0.006, d / 2 + 0.01], '#15161b', { bare: true }), box([x[0], x[0] + 0.022], [h * 0.76, h * 0.88], [d / 2, d / 2 + 0.01], i % 4 === 3 ? '#f0b92e' : '#6fdc5a', { bare: true })]),
    box(around(w / 2 - 0.08, 0.035), [h * 0.4, h * 0.65], [d / 2, d / 2 + 0.01], '#5ac8f0', { bare: true }),
  ],
  bridge: (w, h, d) => [soft([-w / 2, w / 2], [0, h], [-d / 2, d / 2], WHITE), box(around(0, 0.08), [h, h + 0.01], around(0, 0.08), 'red')],
  /** Every one of them blinks twelve, since nobody ever set it. */
  smartclock: (w, h, d) => [
    soft([-w / 2, w / 2], [0, h], [-d / 2, d / 2], '#2b2c31'), box([-w / 2 + 0.03, w / 2 - 0.03], [0.05, h - 0.04], [d / 2, d / 2 + 0.01], '#101418', { bare: true }),
    ...([['bc', -0.17], ['abged', -0.075], ['abcdef', 0.065], ['abcdef', 0.165]] as const).flatMap(([on, u]) => [...on].map((s) => {
      const [x, y, wide] = ({ a: [0, 0.075, 1], b: [0.026, 0.038, 0], c: [0.026, -0.038, 0], d: [0, -0.075, 1], e: [-0.026, -0.038, 0], f: [-0.026, 0.038, 0], g: [0, 0, 1] } as Record<string, [number, number, number]>)[s]
      return box(around(u + x, wide ? 0.06 : 0.016), around(h / 2 + y, wide ? 0.016 : 0.07), [d / 2 + 0.01, d / 2 + 0.015], '#8dff6a', { bare: true })
    })),
    ...[-0.03, 0.03].map((y) => box(around(-0.005, 0.018), around(h / 2 + y, 0.018), [d / 2 + 0.01, d / 2 + 0.015], '#8dff6a', { bare: true })),
  ],
  router: (w, h, d) => [soft([-w / 2, w / 2], [0, h], [-d / 2, d / 2], WHITE), box(around(0, 0.08), [h * 0.75, h * 0.82], [d / 2, d / 2 + 0.01], 'red')],
  // the small one is the jack indoors; the large one hangs outside, where the line comes out of the ground: a gray cabinet with a lock, a striped warning, and orange fiber
  fiber: (w, h, d) => h > 0.9 ? [
    box([-w / 2, w / 2], [0, h], [-d / 2, d / 2 - 0.06], '#7f868e'), box([-w / 2 - 0.05, w / 2 + 0.05], [h - 0.05, h + 0.04], [-d / 2, d / 2 + 0.05], '#5b6068'), box([-w / 2 + 0.04, w / 2 - 0.04], [0.05, h - 0.08], [d / 2 - 0.06, d / 2], '#99a1a9'),
    ...[0.2, h - 0.3].map((y) => roll([-w / 2 - 0.03, -w / 2 + 0.05], [y, y + 0.14], [d / 2 - 0.05, d / 2 + 0.05], '#4d5158')), box(around(w * 0.33, 0.1), around(h * 0.45, 0.2), [d / 2, d / 2 + 0.04], '#33363c'), round(around(w * 0.33, 0.07), around(h * 0.33, 0.1), around(d / 2 + 0.05, 0.05), '#d9a441'),
    box([-w * 0.34, w * 0.14], [h * 0.62, h * 0.82], [d / 2, d / 2 + 0.01], '#f08a24'), ...range(3).map((i) => box(around(-w * 0.26 + i * w * 0.16, 0.05), [h * 0.65, h * 0.79], [d / 2 + 0.01, d / 2 + 0.015], '#fdf6e6', { bare: true })), ...['#6fdc5a', '#6fdc5a', '#f0b92e'].map((c, i) => box(around(-w * 0.3 + i * 0.1, 0.045), around(h * 0.5, 0.045), [d / 2, d / 2 + 0.02], c as Tone, { bare: true })),
    // the pipe it comes up in, a slack loop of the orange line, and the way it goes on along the wall
    round(around(-w * 0.2, 0.16), [-1.9, 0], around(-d * 0.15, 0.16), '#c3c7cb'), round(around(-w * 0.2, 0.22), [-0.12, 0], around(-d * 0.15, 0.22), '#8b9099'),
    ...range(10).map((i) => { const at = (k: number): Point => [w * 0.2 + Math.cos((k * Math.PI) / 5) * 0.2, -0.24 + Math.sin((k * Math.PI) / 5) * 0.2]; const far = (k: number): Point => [w * 0.2 + Math.cos((k * Math.PI) / 5) * 0.24, -0.24 + Math.sin((k * Math.PI) / 5) * 0.24]; return sheet([at(i), at(i + 1), far(i + 1), far(i)], [-d / 2 + 0.02, -d / 2 + 0.07], '#f08a24', { bare: true }) }),
  ] : [box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], CLOTH), box([-w / 2 + 0.06, w / 2 - 0.06], [0.06, h - 0.06], [d / 2, d / 2 + 0.03], WHITE), box(around(w * 0.25, 0.07), [h - 0.2, h - 0.13], [d / 2 + 0.03, d / 2 + 0.04], 'red')],
  /** Three kinds: a tower with a barred front, a small box with a button, and a flat one full of drives. */
  server(w, h, d) {
    const [BODY, FACE, HOLE, f]: [Tone, Tone, Tone, number] = ['#2b2e37', '#3d414d', '#15161b', d / 2]
    const lit = (x: number, y: number, tone: Tone = '#6fdc5a') => box(around(x, 0.025), around(y, 0.025), [f + 0.02, f + 0.032], tone, { bare: true })
    if (h > 1) return [
      box([-w / 2, w / 2], [0.05, h], [-f, f - 0.04], BODY), ...[-1, 1].map((i) => box(around(i * (w / 2 - 0.1), 0.12), [0, 0.05], [-f + 0.1, f - 0.14], HOLE)),
      box([-w / 2 + 0.03, w / 2 - 0.03], [0.09, h - 0.04], [f - 0.04, f], FACE), ...split([-w / 2 + 0.09, w / 2 - 0.09], 5, 0.045).map((x) => box(x, [0.16, h - 0.42], [f, f + 0.012], HOLE, { bare: true })),
      box([-w / 2 + 0.09, w / 2 - 0.09], [h - 0.34, h - 0.22], [f, f + 0.015], BODY), round(around(w / 2 - 0.14, 0.07), [h, h + 0.015], around(f - 0.16, 0.07), '#8b9099'), lit(-w / 2 + 0.14, h - 0.13), lit(-w / 2 + 0.2, h - 0.13, '#5ac8f0'),
      ...split([-f + 0.12, f - 0.3], 7, 0.05).map((z) => box([-w / 2 + 0.12, w / 2 - 0.12], [h, h + 0.006], z, HOLE, { bare: true })),
    ]
    if (w < 0.7) return [soft([-w / 2, w / 2], [0, h], [-f, f], BODY), box([-w / 2 + 0.05, -w / 2 + 0.2], [h * 0.35, h * 0.6], [f, f + 0.01], '#4a7fc0', { bare: true }), round(around(w / 2 - 0.08, 0.05), [h, h + 0.01], around(f - 0.08, 0.05), '#8b9099', { bare: true }), lit(w / 2 - 0.08, h * 0.48)]
    return [
      box([-w / 2, w / 2], [0, h], [-f, f], BODY), ...split([-w / 2 + 0.17, w / 2 - 0.12], 8, 0.02).flatMap((x) => [box(x, [0.015, h - 0.015], [f, f + 0.012], '#8b9099', { bare: true }), box([x[0] + 0.02, x[1] - 0.05], [0.035, h - 0.035], [f + 0.012, f + 0.016], HOLE, { bare: true })]),
      box([-w / 2 + 0.02, -w / 2 + 0.14], [0.02, h - 0.02], [f, f + 0.02], FACE, { bare: true }), lit(-w / 2 + 0.08, h * 0.65, '#f0b92e'), box([w / 2 - 0.1, w / 2 - 0.02], [0.02, h - 0.02], [f, f + 0.02], FACE, { bare: true }),
    ]
  },
  ups: (w, h, d) => [
    box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], '#2b2e37'), box(around(0, Math.min(0.36, w * 0.6)), [h * 0.2, h * 0.82], [d / 2, d / 2 + 0.01], '#8fd0e8', { bare: true }), ...range(4).map((i) => box(around(-0.1 + i * 0.05, 0.03), [h * 0.35, h * 0.65], [d / 2 + 0.01, d / 2 + 0.013], '#1d3a4a', { bare: true })),
    round(around(w * 0.36, 0.06), around(h * 0.5, 0.06), around(d / 2 + 0.005, 0.02), '#8b9099', { bare: true }), box(around(w * 0.28, 0.025), around(h * 0.5, 0.025), [d / 2, d / 2 + 0.012], '#6fdc5a', { bare: true }), ...(w > 1 ? split([-w / 2 + 0.06, -w * 0.18], 7, 0.03).map((x) => box(x, [h * 0.2, h * 0.8], [d / 2, d / 2 + 0.006], '#15161b', { bare: true })) : []),
  ],
  // one that is hardly deep hangs on the wall
  computer: (w, h, d) => w > d ? SHAPES.wallpc(w, h, d) : [box([-w / 2, w / 2], [0.04, h], [-d / 2, d / 2], DARK, stop), box([-w / 2 + 0.06, w / 2 - 0.06], [0.12, h - 0.25], [d / 2, d / 2 + 0.01], CLOTH), box(around(w / 2 - 0.12, 0.06), [h - 0.15, h - 0.09], [d / 2, d / 2 + 0.02], 'red')],
  // a square lantern: a black frame around a pane
  light: (w, h, d) => [box([-w / 2, w / 2], [0, h], [-d / 2, -d / 2 + 0.12], 'black'), ...[-1, 1].flatMap((k) => [box(around(k * (w / 2 - 0.07), 0.14), [0, h], [-d / 2 + 0.12, d / 2], 'black'), box([-w / 2 + 0.14, w / 2 - 0.14], around(h / 2 + k * (h / 2 - 0.07), 0.14), [-d / 2 + 0.12, d / 2], 'black')])],
  /** Arms in two rings, each with a white bowl that is open to the top. */
  chandelier(w, h) {
    const arm = (a: number, r: number, y: number): Part[] => {
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
      const turn = (a * 180) / Math.PI
      return [
        box([0.05, r * 0.6], [y - 0.32, y - 0.24], around(0, 0.08), 'black', { turn }), box([r * 0.55, r + 0.04], [y - 0.24, y - 0.16], around(0, 0.08), 'black', { turn }),
        round(around(x, 0.1), [y - 0.24, y + 0.02], around(z, 0.1), 'black'), round(around(x, 0.5), [y, y + 0.34], around(z, 0.5), 'glow', { foot: 0.35 }),
      ]
    }
    return [
      ball(around(0, 0.26), [0, 0.26], around(0, 0.26), 'black'), round(around(0, 0.34), [0.24, 0.62], around(0, 0.34), 'black', { foot: 0.4 }), round(around(0, 0.13), [0.5, 2.5], around(0, 0.13), 'black'), round(around(0, 0.3), [1.55, 1.8], around(0, 0.3), 'black', { foot: 0.5 }),
      ...range(6).flatMap((k) => arm((k * Math.PI) / 3 + 0.2, w / 2 - 0.25, 0.85)), ...range(3).flatMap((k) => arm((k * 2 * Math.PI) / 3 + 0.72, w / 4 - 0.02, 1.75)),
      // its chain, as links that lie crosswise in turn
      ...range(Math.ceil((h - 3.1) / 0.24)).map((k) => box(around(0, k % 2 ? 0.03 : 0.12), [2.5 + k * 0.24, 2.76 + k * 0.24], around(0, k % 2 ? 0.12 : 0.03), 'black')), 
      // what it hangs on is a slope, so its plate stays a little under that, on a stub
      round(around(0, 0.45), [h - 0.62, h - 0.5], around(0, 0.45), 'black'), round(around(0, 0.12), [h - 0.5, h - 0.02], around(0, 0.12), 'black'),
    ]
  },
  /** One long band of light, tied into three loops around a straight one, on two thin wires. */
  loops(w, h, d) {
    const tube = (at: (k: number) => [number, number, number], n: number): Part => {
      const t = 0.045
      const ring = range(n + 1).map((i) => { const [x, y, z] = at(i / n); const [a, b] = [at(Math.max(0, i / n - 0.01)), at(Math.min(1, i / n + 0.01))]; const [dx, dy] = [b[0] - a[0], b[1] - a[1]]; const l = Math.hypot(dx, dy) || 1; const [nx, ny] = [(-dy / l) * t, (dx / l) * t]; return [[x - nx, y - ny, z - t], [x + nx, y + ny, z - t], [x + nx, y + ny, z + t], [x - nx, y - ny, z + t]] as [number, number, number][] })
      return { ...box([-w / 2, w / 2], [0, 1.5], [-d / 2, d / 2], 'glow'), form: 'mesh', crease: 70, faces: [ring[0].slice().reverse(), ring[n], ...range(n).flatMap((i) => range(4).map((k) => [ring[i][k], ring[i][(k + 1) % 4], ring[i + 1][(k + 1) % 4], ring[i + 1][k]]))] }
    }
    // it runs along, and goes around three times on its way
    const loop = (k: number): [number, number, number] => { const a = Math.PI * (0.5 - k * 6); return [(k - 0.5) * 1.05 + Math.cos(a) * 0.5, 0.55 + Math.sin(a) * 0.5, Math.sin(k * Math.PI * 6) * d * 0.25] }
    // and at both ends it sweeps out to where the straight one stops
    const curl = (k: number): [number, number, number] => { const m = Math.min(1, k / 0.12, (1 - k) / 0.12); const [x, y, z] = loop(Math.min(1, Math.max(0, (k - 0.12) / 0.76))); const s = Math.sin((m * Math.PI) / 2); return m < 1 ? [(k < 0.5 ? -1 : 1) * (w / 2) * (1 - m) + x * m, 0.98 + (y - 0.98) * s, z * m] : [x, y, z] }
    return [
      tube(curl, 84), box([-w / 2, w / 2], [0.83, 0.92], around(0, 0.08), 'glow'), box([-w / 2 + 0.05, w / 2 - 0.05], [0.92, 0.95], around(0, 0.06), '#2b2c31', { bare: true }),
      ...[-1, 1].map((i) => box(around(i * 0.42, 0.025), [0.93, h - 0.18], around(0, 0.025), '#3a3b40', { bare: true })), box(around(0, 1.35), [h - 0.18, h], around(0, 0.42), '#2b2c31'),
    ]
  },
  /** A drum of bent wire around three bulbs. */
  wire(w, h) {
    const r = w / 2 - 0.03
    const ring = (y: number, k: number): Part[] => range(14).map((i) => box(around(0, (2 * Math.PI * r * k) / 14 + 0.02), [y, y + 0.05], around(r * k, 0.05), 'black', { turn: (i * 360) / 14 }))
    return [
      ...ring(0, 0.72), ...ring(0.42, 1), ...ring(0.85, 0.72), ...range(9).flatMap((i) => [box(around(0, 0.04), [0.02, 0.45], around(r * 0.86, 0.04), 'black', { turn: i * 40 }), box(around(0, 0.04), [0.45, 0.87], around(r * 0.86, 0.04), 'black', { turn: i * 40 + 20 })]),
      ...range(3).map((i) => { const a = (i * Math.PI * 2) / 3; return ball(around(Math.cos(a) * 0.25, 0.26), [0.3, 0.58], around(Math.sin(a) * 0.25, 0.26), 'glow') }),
      round(around(0, 0.3), [0.58, 0.72], around(0, 0.3), 'black'), box(around(0, 0.04), [0.7, h - 0.1], around(0, 0.04), 'black'), round(around(0, 0.45), [h - 0.1, h], around(0, 0.45), 'black'),
    ]
  },
  bowl: (w, h, d) => [round([-w / 2, w / 2], [0.08, h * 0.45], [-d / 2, d / 2], 'glow', { foot: 0.4 }), ball(around(0, 0.13), [0, 0.13], around(0, 0.13), 'black'), round(around(0, w + 0.08), [h * 0.42, h * 0.5], around(0, d + 0.08), 'black'), round(around(0, 0.16), [h * 0.5, h - 0.1], around(0, 0.16), 'black'), round(around(0, w * 0.5), [h - 0.1, h], around(0, d * 0.5), 'black')],
  dome: (w, h, d) => [round([-w / 2 + 0.05, w / 2 - 0.05], [0, h - 0.12], [-d / 2 + 0.05, d / 2 - 0.05], 'glow', { foot: 0.62 }), round([-w / 2, w / 2], [h - 0.13, h], [-d / 2, d / 2], 'steel')],
  cans: (w, h, d) => [round([-w / 2, w / 2], [0.02, h], [-d / 2, d / 2], 'white'), round([-w / 2 + 0.06, w / 2 - 0.06], [0, h], [-d / 2 + 0.06, d / 2 - 0.06], 'glow')],
  tube: (w, h, d) => [box([-w / 2, w / 2], [h * 0.55, h], [-d / 2, d / 2], 'white'), ...[-1, 1].map((k) => roll([-w / 2 + 0.08, w / 2 - 0.08], [h * 0.12, h * 0.55], around(k * d * 0.24, h * 0.43), 'glow'))],
  vanitybar: (w, h, d) => [box([-w / 2, w / 2], [h * 0.55, h * 0.85], [-d / 2, -d / 2 + 0.1], 'steel'), ...split([-w / 2 + 0.1, w / 2 - 0.1], Math.max(2, Math.round(w / 0.75)), 0.2).flatMap(([a, b]) => [box(around((a + b) / 2, 0.08), [h * 0.6, h * 0.72], [-d / 2, 0], 'steel'), round(around((a + b) / 2, 0.36), [0, h * 0.75], around(d * 0.05, 0.32), 'glow', { foot: 1.25 })])],
  sconce: (w, h, d) => [box(around(0, w * 0.35), [0, h * 0.7], [-d / 2, -d / 2 + 0.06], 'black'), box(around(0, 0.07), [h * 0.2, h * 0.28], [-d / 2, d * 0.05], 'black'), round(around(0, 0.07), [h * 0.2, h * 0.52], around(d * 0.05, 0.07), 'black'), round([-w / 2, w / 2], [h * 0.5, h], around(d * 0.05, d * 0.8), 'glow', { foot: 0.45 })],
  /** One rocker, or as many as there is room for on the plate. The narrowest is a rocker by itself, lying on the plate it shares. */
  wallswitch: (w, h, d) => w < 0.2 ? [box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], '#fbfaf5')] : [box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], 'white'), ...(w < 0.35 ? [box(around(0, 0.06), [h * 0.4, h * 0.64], [d / 2, d / 2 + 0.05], 'white')] : split([-w / 2 + 0.05, w / 2 - 0.05], Math.round((w - 0.1) / 0.15), 0.03).flatMap((x) => [box(x, [h * 0.22, h * 0.78], [d / 2, d / 2 + 0.02], '#fbfaf5')]))],
  fan: (w, h) => [...range(5).map((k) => box([0.4, w / 2], [0.76, 0.81], [-0.22, 0.22], WOOD, { turn: k * 72 - 90 })), round(around(0, 0.55), [h - 0.12, h], around(0, 0.55), WHITE), round(around(0, 0.1), [h - 0.6, h], around(0, 0.1), DARK), round(around(0, 0.9), [0.62, 0.95], around(0, 0.9), DARK), round(around(0, 1), [0.46, 0.62], around(0, 1), WHITE)],
}
function laundry(w: number, h: number, d: number): Part[] {
  return [box([-w / 2, w / 2], [0.08, h - 0.4], [-d / 2, d / 2], WHITE, stop), box([-w / 2, w / 2], [h - 0.4, h], [-d / 2, -d / 2 + 0.35], CLOTH, stop), round(around(w * 0.3, 0.22), [h - 0.3, h - 0.08], [-d / 2 + 0.3, -d / 2 + 0.42], DARK)]
}

/** Long thin leaves that rise from a pot and bend over its edge. */
function fronds(x0: number, y0: number, z0: number, far: number, n: number, seed = 0): Part[] {
  return range(n).map((i): Part => {
    const a = i * 2.4 + seed
    const [out, drop] = [far * (0.6 + some(i + seed) * 0.4), 0.3 + some(i + seed + 7) * 1.4 * far]
    const at = (k: number, side: number): [number, number, number] => [x0 + Math.cos(a) * out * k - Math.sin(a) * side, y0 + Math.sin(k * 2.2) * far * 0.6 - k * k * drop * 0.8, z0 + Math.sin(a) * out * k + Math.cos(a) * side]
    const faces = range(4).map((j) => [at(j / 4, -0.055 * (1.1 - j / 4)), at(j / 4, 0.055 * (1.1 - j / 4)), at((j + 1) / 4, 0.055 * (0.85 - j / 4)), at((j + 1) / 4, -0.055 * (0.85 - j / 4))])
    return { ...box([x0 - out, x0 + out], [y0 - drop, y0 + far * 0.6], [z0 - out, z0 + out], i % 3 ? '#6f9a45' : '#a9c56b', { bare: true }), form: 'mesh', crease: 180, faces: [...faces, ...faces.map((f) => f.slice().reverse())] }
  })
}

/** A framed night sky: dark blue, a slanted band of violet light, stars, and the ground black under it. */
function night(w: number, h: number, d: number): Part[] {
  const z = d / 2
  const [X, Y] = [(u: number) => u * (w - 0.14), (v: number) => 0.07 + v * (h - 0.14)]
  const strip = (a: number, b: number, wide: number, tone: Tone, at: number) => sheet([[X(a - wide), Y(0.2)], [X(a + wide), Y(0.2)], [X(b + wide * 0.7), Y(1)], [X(b - wide * 0.7), Y(1)]], [z, z + at], tone)
  return [
    box([-w / 2, w / 2], [0, h], [-d / 2, d / 2 - 0.02], '#1b1b1f'), box([X(-0.5), X(0.5)], [Y(0), Y(1)], [d / 2 - 0.02, z], '#2b3260'), strip(0.12, -0.14, 0.24, '#4a4585', 0.002), strip(0.12, -0.12, 0.12, '#7a64ac', 0.004), strip(0.1, -0.12, 0.04, '#b594c9', 0.006),
    ...range(26).map((i) => box(around(X(some(i) * 0.92 - 0.46), 0.018 + (i % 4 ? 0 : 0.014)), around(Y(0.28 + some(i + 40) * 0.68), 0.018 + (i % 4 ? 0 : 0.014)), [z + 0.006, z + 0.009], '#f1eefa', { bare: true })),
    sheet([[X(-0.5), Y(0)], [X(0.5), Y(0)], [X(0.5), Y(0.23)], [X(0.2), Y(0.19)], [X(-0.15), Y(0.24)], [X(-0.5), Y(0.2)]], [z, z + 0.008], '#4a2f2b'),
  ]
}

/** How big a device is when the scripts don't say. */
export const SIZES: Record<string, [w: number, h: number, d: number]> = {
  light: [0.86, 0.86, 0.42],
  bulb: [0.3, 0.42, 0.3],
  wallswitch: [0.27, 0.4, 0.05],
  ap: [0.5, 0.6, 0.4],
  cast: [0.22, 0.05, 0.22],
  camera: [0.35, 0.35, 0.55],
  doorbell: [0.2, 0.45, 0.1],
  thermostat: [0.36, 0.36, 0.09],
  sensor: [0.17, 0.17, 0.12],
  display: [0.75, 0.5, 0.35],
  flap: [0.75, 0.85, 0.24],
  opener: [0.3, 0.35, 0.18],
  fiber: [0.5, 0.6, 0.14],
}

export const known = (kind: string) => kind in SHAPES || kind in FITTINGS || isBed(kind)
/** All that can be told apart by name; the beds of a garden come on top of that. */
export const KNOWN = [...new Set([...Object.keys(SHAPES), ...Object.keys(FITTINGS)])]
/** What can be swapped on a thing while it stays where it is. The first is how it comes. */
export const LOOKS: Record<string, string[]> = {
  ...Object.fromEntries([...STYLED].map((k) => [k, STYLES.map((s) => s.name)])),
  heroshelf: ['Souvenirs', 'Ships and a robot'],
  showercurtain: ['Plain linen', 'Blue stripes', 'Ferns', 'Ghosts and pumpkins'],
  curtain: ['Charcoal', 'Linen', 'Sage', 'Rust'],
}
/** beside: for cabinets on a wall, what hangs at either side (cabinets.ts). */
/** Things one could get in between the boards of, or with one's face into, as they are drawn in thin parts: these are in the way as a whole. */
const BULKY = new Set(['shelves', 'labbins', 'labsafe', 'linen', 'hats', 'toolrack', 'heroshelf', 'heroshelf2', 'bookcase', 'whitecase', 'toteshelf', 'wirerack', 'cattower', 'cattree', 'fernshelf', 'birdshelf', 'plankshelf', 'coatrack', 'yardtools', 'cornershelf', 'towelshelf', 'winerack', 'barshelf', 'pcshelf', 'hangplant', 'keyshelf', 'greatsword'])
const whole = (w: number, h: number, d: number): Part => box([-w / 2, w / 2], [0, h], [-d / 2, d / 2], 'none', stop)
export const parts = (kind: string, w: number, h: number, d: number, look = 0, beside?: Beside, /** What the things around it make of it: settle.ts. */ as?: Around): Part[] => {
  if (isBed(kind)) return gardenParts(w, h, d)
  if (as && (as.hung || as.stand || as.holes)) {
    const own = parts(kind, w, h, d, look, beside)
    if (as.holes) return opened(own, as.holes, h)
    // on a wall it leaves its foot in the box
    if (as.hung) return own.slice(2)
    const s = as.stand!
    const back = s.d / 2 - d / 2
    const by = ([a, b]: Span, k: number): Span => [a + k, b + k]
    return [...own, ...parts('tvstand', s.w, s.h, s.d, s.look).map((p): Part => ({ ...p, y: by(p.y, -s.h), z: by(p.z, back) }))]
  }
  const style = STYLED.has(kind) ? (STYLES[look] ?? STYLES[0]) : null
  const own = style && (ALWAYS.has(kind) || (look && kind in FITTINGS))
  const drawn = own ? FITTINGS[kind](style, w, h, d, beside, as) : tinted(kind, style ? look : 0, SHAPES[kind]?.(w, h, d, style ? 0 : look, beside, as) ?? slab(w, h, d))
  return BULKY.has(kind) ? [...drawn, kind === 'hangplant' ? whole(w * 0.5, h, d * 0.5) : whole(w, h, d)] : drawn
}
