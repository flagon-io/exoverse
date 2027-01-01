/**
 * Square foot gardening: a raised bed divided into squares of a foot, with 1, 2, 4, 8, 9 or 16 plants in each, by how much room
 * they need.
 */
import type { Part, Tone } from '../home/furniture'
import type { Point } from '../home/plan'

type Look = 'head' | 'leaves' | 'tall' | 'vine' | 'grass' | 'flower'
/** Weeks are counted from the last frost of spring; below zero is before it. inside: when to sow on a windowsill first. */
export type Crop = { letter: string; name: string; each: number; look: Look; leaf: string; fruit?: string; high: number; inside?: number; out: number; days: number; /** Whether it is sown where it grows. */ sown?: boolean; /** Leaves one can eat, and what Mother wants first. */ herb?: true; tip?: string }
export const CROPS: Crop[] = [
  { letter: 't', name: 'Tomato', each: 1, look: 'vine', leaf: '#4f8f3f', fruit: '#d8412f', high: 4.5, inside: -6, out: 1, days: 75, tip: 'Give it a cage or a string to climb.' },
  { letter: 'p', name: 'Pepper', each: 1, look: 'tall', leaf: '#4c9a4a', fruit: '#e0a02f', high: 2, inside: -8, out: 2, days: 75 },
  { letter: 'e', name: 'Eggplant', each: 1, look: 'tall', leaf: '#5d8f55', fruit: '#5b3a78', high: 2.2, inside: -8, out: 2, days: 80 },
  { letter: 'b', name: 'Broccoli', each: 1, look: 'head', leaf: '#5f9a6a', fruit: '#3f7a45', high: 1.5, inside: -8, out: -3, days: 60 },
  { letter: 'g', name: 'Cabbage', each: 1, look: 'head', leaf: '#8fbf7f', fruit: '#b5d79a', high: 1, inside: -8, out: -4, days: 70 },
  { letter: 'k', name: 'Kale', each: 1, herb: true, look: 'leaves', leaf: '#3f7f66', high: 1.6, inside: -8, out: -4, days: 55 },
  { letter: 'c', name: 'Cucumber', each: 2, look: 'vine', leaf: '#63a046', fruit: '#3f7a35', high: 4, out: 1, days: 60, sown: true, tip: 'It climbs, so put it on the north side.' },
  { letter: 'l', name: 'Lettuce', each: 4, herb: true, look: 'leaves', leaf: '#a5cf52', high: 0.7, out: -4, days: 50, sown: true },
  { letter: 'h', name: 'Chard', each: 4, herb: true, look: 'leaves', leaf: '#4f9a4a', fruit: '#c8385a', high: 1.3, out: -3, days: 55, sown: true },
  { letter: 'a', name: 'Basil', each: 4, herb: true, look: 'leaves', leaf: '#6bb04a', high: 1.1, inside: -6, out: 2, days: 60 },
  { letter: 'y', name: 'Parsley', each: 4, herb: true, look: 'leaves', leaf: '#5fa04f', high: 0.9, inside: -8, out: -2, days: 75 },
  { letter: 's', name: 'Strawberry', each: 4, look: 'leaves', leaf: '#5a9a45', fruit: '#d8333a', high: 0.6, out: -4, days: 90 },
  { letter: 'm', name: 'Marigold', each: 4, look: 'flower', leaf: '#5a9148', fruit: '#f0a52f', high: 0.9, inside: -6, out: 1, days: 55 },
  { letter: 'q', name: 'Corn', each: 4, look: 'grass', leaf: '#86b84a', fruit: '#e6c34a', high: 5.5, out: 1, days: 75, sown: true, tip: 'It needs a block of at least 3 by 3 squares to set ears.' },
  { letter: 'v', name: 'Peas', each: 8, look: 'vine', leaf: '#7dba5c', high: 3, out: -5, days: 60, sown: true },
  { letter: 'n', name: 'Bush beans', each: 9, look: 'leaves', leaf: '#5a9f46', high: 1.2, out: 1, days: 55, sown: true },
  { letter: 'i', name: 'Spinach', each: 9, herb: true, look: 'leaves', leaf: '#3f8a4a', high: 0.6, out: -6, days: 45, sown: true },
  { letter: 'x', name: 'Beets', each: 9, look: 'leaves', leaf: '#5c8f4a', fruit: '#8c2f4a', high: 0.8, out: -3, days: 55, sown: true },
  { letter: 'o', name: 'Onions', each: 9, look: 'grass', leaf: '#7fb06a', high: 1.2, out: -5, days: 100 },
  { letter: 'r', name: 'Carrots', each: 16, look: 'grass', leaf: '#6fae4c', high: 0.8, out: -3, days: 70, sown: true },
  { letter: 'd', name: 'Radishes', each: 16, look: 'leaves', leaf: '#77b04e', high: 0.45, out: -4, days: 28, sown: true },
]
const BY = new Map(CROPS.map((c) => [c.letter, c]))
export const cropOf = (letter: string) => BY.get(letter)
export const isBed = (kind: string) => kind === 'garden' || kind.startsWith('garden ')
/** How many squares of a foot fit in a bed. */
export const squaresOf = (w: number, d: number): [cols: number, rows: number] => [w, d].map((n) => Math.max(1, Math.min(24, Math.floor(n + 0.05)))) as [number, number]
/** Where the plants of a square stand, from its middle. */
export function spots(each: number): Point[] {
  const across = each === 2 ? 2 : each === 8 ? 4 : Math.round(Math.sqrt(each))
  const deep = each / across
  return Array.from({ length: each }, (_, i): Point => [((i % across) + 0.5) / across - 0.5, (Math.floor(i / across) + 0.5) / deep - 0.5])
}

// ---------- more than one thing in a square ----------
/** A square has four quarters, told apart by bits: 1 and 2 at the back, 4 and 8 in front, left before right. */
export const WHOLE = 15
/** What grows in a square, or is meant to, and in which quarters of it. */
export type Planting = { c: string; q: number }
export type Brush = 'whole' | 'half' | 'quarter'
const quarters = (q: number) => [0, 1, 2, 3].filter((i) => q & (1 << i))
/** How many quarters a crop needs at least: a tomato has a square to itself, a cucumber half of one. */
const least = (c: Crop) => (c.each === 1 ? 4 : c.each === 2 ? 2 : 1)
/** Something tall on one stem, with room at its feet; and what is low and small enough to grow there. */
const roomy = (c: Crop) => c.each === 1 && c.high >= 1.5 && c.look !== 'head'
const low = (c: Crop) => c.each >= 4 && c.high <= 1.3
/** How many plants of a crop stand in those quarters. */
export const countOf = (c: Crop, q: number) => (q === WHOLE ? c.each : places(c, q).length)
/** Where each of them stands, from the middle of the square. */
export function places(c: Crop, q: number): Point[] {
  if (q === WHOLE) return spots(c.each)
  const mids = quarters(q).map((i): Point => [i % 2 ? 0.25 : -0.25, i > 1 ? 0.25 : -0.25])
  if (c.each <= 2) return [[mids.reduce((s, p) => s + p[0], 0) / mids.length, mids.reduce((s, p) => s + p[1], 0) / mids.length]]
  const n = Math.floor(c.each / 4)
  return mids.flatMap(([x, z]) => spots(n).map(([u, v]): Point => [x + u * 0.5, z + v * 0.5]))
}
/** Which quarters a brush covers around a spot of a square, from its middle; at least as many as the crop needs. */
export function covers(brush: Brush, u: number, v: number, crop?: Crop): number {
  const n = Math.max(brush === 'whole' ? 4 : brush === 'half' ? 2 : 1, crop ? least(crop) : 1)
  if (n > 2) return WHOLE
  if (n === 1) return 1 << ((u > 0 ? 1 : 0) + (v > 0 ? 2 : 0))
  return Math.abs(u) > Math.abs(v) ? (u > 0 ? 2 + 8 : 1 + 4) : v > 0 ? 4 + 8 : 1 + 2
}
/** Puts a crop in some quarters. Whatever is there makes room, unless one of the two is tall and the other fits at its feet. */
export function tuck<P extends Planting>(all: P[], one: P): P[] {
  const crop = cropOf(one.c)!
  const out: P[] = []
  for (const p of all) {
    const c = cropOf(p.c)
    if (!c) continue
    if (p.c === one.c) { if (least(c) < 4) one = { ...one, q: one.q | p.q }; continue }
    if ((roomy(c) && low(crop) && one.q !== WHOLE) || (roomy(crop) && low(c) && p.q !== WHOLE)) { out.push(p); continue }
    const left = p.q & ~one.q
    if (quarters(left).length >= least(c) && (least(c) < 2 || [3, 5, 10, 12].includes(left))) out.push({ ...p, q: left })
  }
  return [...out, one]
}
/** Takes whatever grows in some quarters out: first what is low, and what is tall only with the whole square. */
export const clear = <P extends Planting>(all: P[], q: number): P[] => all.flatMap((p) => { const c = cropOf(p.c); if (q === WHOLE || !c) return []; if (least(c) > 1) return all.length > 1 && p.q === WHOLE ? [p] : p.q & q ? [] : [p]; const left = p.q & ~q; return left ? [{ ...p, q: left }] : [] })
/** Whether there is a free spot for a crop in those quarters. */
export const fits = (all: Planting[], crop: Crop, q: number) => all.every((p) => { const c = cropOf(p.c); return !c || (p.c !== crop.letter && ((roomy(c) && low(crop) && q !== WHOLE) || (roomy(crop) && low(c) && p.q !== WHOLE))) || !(p.q & q) })

const BOARD = 0.13
/** The strings over a bed, from its middle, that tell the squares apart. */
export function strings(w: number, d: number, top: number): Part[] {
  const [cols, rows] = squaresOf(w, d)
  const [x0, z0] = [-w / 2 + BOARD, -d / 2 + BOARD]
  const [sx, sz] = [(w - 2 * BOARD) / cols, (d - 2 * BOARD) / rows]
  const box = (x: [number, number], z: [number, number]): Part => ({ form: 'box', x, y: [top, top + 0.05], z, tone: '#e8dcc0' })
  return [...Array.from({ length: cols - 1 }, (_, i) => box([x0 + sx * (i + 1) - 0.02, x0 + sx * (i + 1) + 0.02], [z0, -z0])), ...Array.from({ length: rows - 1 }, (_, i) => box([x0, -x0], [z0 + sz * (i + 1) - 0.02, z0 + sz * (i + 1) + 0.02]))]
}
/** The bed itself with its soil. What grows in it is up to whoever plays. */
export function gardenParts(w: number, h: number, d: number): Part[] {
  const [x0, z0] = [-w / 2 + BOARD, -d / 2 + BOARD]
  const box = (x: [number, number], y: [number, number], z: [number, number], tone: Tone): Part => ({ form: 'box', x, y, z, tone, stop: true })
  return [
    box([-w / 2, w / 2], [0, h], [-d / 2, z0], '#b98a58'), box([-w / 2, w / 2], [0, h], [-z0, d / 2], '#b98a58'),
    box([-w / 2, x0], [0, h], [z0, -z0], '#a97a4a'), box([-x0, w / 2], [0, h], [z0, -z0], '#a97a4a'),
    box([x0, -x0], [0, h - 0.12], [z0, -z0], '#5e4433'), ...strings(w, d, h - 0.12),
  ]
}
// ---------- planning ----------
/** A bed or whatever else takes up room, by its middle, as it lies on the plan. */
export type Plot = { x: number; z: number; w: number; d: number }
/** How far apart two of them are, sideways and up and down; below zero where they overlap. */
const apart = (a: Plot, b: Plot): Point => [Math.abs(a.x - b.x) - (a.w + b.w) / 2, Math.abs(a.z - b.z) - (a.d + b.d) / 2]
/** A distance worth telling, drawn as a line from one to the other. */
export type Gap = { from: Point; to: Point; feet: number }
/**
 * Where a bed goes that somebody holds over a spot. It keeps to a grid of feet that is the one of the bed next to it, takes a path's width from its
 * neighbors when it is about there, and lines up with them. tight: whether somebody with a wheelbarrow gets stuck. over: whether it lies on another.
 */
export function snapBed(b: Plot, others: Plot[], path: number, reach = 1.1): Plot & { tight: boolean; over: boolean; gaps: Gap[] } {
  const far = (o: Plot) => Math.hypot(...apart(b, o).map((v) => Math.max(0, v)) as Point)
  const near = others.filter((o) => far(o) < 24).sort((p, q) => far(p) - far(q))
  const along = (at: number, size: number, of: (o: Plot) => { mid: number; size: number; beside: boolean }) => {
    const low = at - size / 2
    const spots = near.map(of).flatMap(({ mid, size: s, beside }) => [mid - s / 2, mid + s / 2 - size, ...(beside ? [mid + s / 2 + path, mid - s / 2 - path - size] : [])])
    const best = spots.sort((p, q) => Math.abs(p - low) - Math.abs(q - low))[0]
    if (best !== undefined && Math.abs(best - low) < reach) return best + size / 2
    const from = near[0] ? of(near[0]).mid - of(near[0]).size / 2 : 0
    return from + Math.round(low - from) + size / 2
  }
  const x = along(b.x, b.w, (o) => ({ mid: o.x, size: o.w, beside: apart(b, o)[1] < 0.6 }))
  const z = along(b.z, b.d, (o) => ({ mid: o.z, size: o.d, beside: apart({ ...b, x }, o)[0] < 0.6 }))
  const put = { x, z, w: b.w, d: b.d }
  const gaps = near.flatMap((o): Gap[] => {
    const [u, v] = apart(put, o)
    if (u >= 0 && u < 12 && v < 0) {
      const at = (Math.max(z - b.d / 2, o.z - o.d / 2) + Math.min(z + b.d / 2, o.z + o.d / 2)) / 2
      const way = Math.sign(o.x - x)
      return [{ from: [x + (way * b.w) / 2, at], to: [o.x - (way * o.w) / 2, at], feet: u }]
    }
    if (v >= 0 && v < 12 && u < 0) {
      const at = (Math.max(x - b.w / 2, o.x - o.w / 2) + Math.min(x + b.w / 2, o.x + o.w / 2)) / 2
      const way = Math.sign(o.z - z)
      return [{ from: [at, z + (way * b.d) / 2], to: [at, o.z - (way * o.d) / 2], feet: v }]
    }
    return []
  })
  const all = near.map((o) => apart(put, o))
  return { ...put, over: all.some(([u, v]) => u < -0.01 && v < -0.01), tight: all.some(([u, v]) => Math.max(u, v) < Math.min(path, 2) - 0.01), gaps }
}
/** Who helps whom, and who gets in whose way, as gardeners tell it. */
const FRIENDS = ['ta', 'tm', 'tr', 'pa', 'po', 'ro', 'rl', 'ld', 'lo', 'qn', 'qc', 'qv', 'cm', 'cd', 'cn', 'sl', 'si', 'so', 'by', 'gm', 'km', 'bo', 'go', 'nm', 'vr', 'vd', 'ty', 'xo', 'xl']
const FOES: [pair: string, why: string][] = [
  ...['tb', 'tg', 'tk'].map((p): [string, string] => [p, 'the cabbages take what the tomatoes need']), ...['on', 'ov'].map((p): [string, string] => [p, 'onions hold beans and peas back']),
  ['tq', 'the same worm eats both'], ['te', 'they catch the same blight'], ['pe', 'they share their beetles'], ['sb', 'both get smaller for it'], ['sg', 'both get smaller for it'], ['sk', 'both get smaller for it'], ['nx', 'beets stunt beans'],
]
const pair = (list: string[], a: string, b: string) => list.includes(a + b) || list.includes(b + a)
export const friendsOf = (letter: string) => CROPS.filter((c) => c.letter !== letter && pair(FRIENDS, letter, c.letter))
export const foesOf = (letter: string) => CROPS.filter((c) => c.letter !== letter && pair(FOES.map((f) => f[0]), letter, c.letter))
/** A bed with what is meant to grow in each of its squares. turn: degrees clockwise. */
export type Planned = Plot & { key: string; turn: number; crops: Record<number, string[]> }
export type Advice = { say: string; good?: boolean; /** The squares it is about. */ at: { key: string; square: number }[] }
/** What somebody who has done this before would say about a garden. north: radians clockwise from the back of the plan. */
export function advise(beds: Planned[], north: number): Advice[] {
  const [c, s] = [Math.cos(north), Math.sin(north)]
  const all = beds.flatMap((b) => Object.entries(b.crops).flatMap(([i, letters]) => letters.flatMap((letter) => {
    const crop = cropOf(letter)
    if (!crop) return []
    const [u, v] = middleOf(b.w, b.d, +i)
    const a = (b.turn * Math.PI) / 180
    return [{ key: b.key, square: +i, crop, x: b.x + u * Math.cos(a) - v * Math.sin(a), z: b.z + u * Math.sin(a) + v * Math.cos(a) }]
  })))
  type Spot = (typeof all)[number]
  const cells = new Map<string, Spot[]>()
  for (const p of all) { const k = `${Math.floor(p.x / 4)} ${Math.floor(p.z / 4)}`; cells.set(k, [...(cells.get(k) ?? []), p]) }
  const around = (p: Spot) => [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => cells.get(`${Math.floor(p.x / 4) + i} ${Math.floor(p.z / 4) + j}`) ?? [])).filter((o) => o !== p)
  const said = new Map<string, Advice>()
  const say = (text: string, about: Spot[], good?: boolean) => {
    const one = said.get(text) ?? { say: text, good, at: [] }
    for (const { key, square } of about) if (!one.at.some((o) => o.key === key && o.square === square)) one.at.push({ key, square })
    said.set(text, one)
  }
  for (const p of all) for (const o of around(p)) {
    const [dx, dz] = [o.x - p.x, o.z - p.z]
    const up = dx * s - dz * c // how far north of it the other one is
    if (p.crop.high >= 3 && o.crop.high < p.crop.high * 0.6 && up > 0.5 && up < 2.6 && Math.abs(dx * c + dz * s) < 0.6 && !['i', 'l', 'y'].includes(o.crop.letter)) say(`${p.crop.name} keeps the sun off ${o.crop.name.toLowerCase()} to the north of it`, [p, o])
    if (p.crop.letter >= o.crop.letter || Math.hypot(dx, dz) > 1.2) continue
    const bad = FOES.find(([k]) => pair([k], p.crop.letter, o.crop.letter))
    if (bad) say(`${p.crop.name} and ${o.crop.name.toLowerCase()}: ${bad[1]}`, [p, o])
    else if (pair(FRIENDS, p.crop.letter, o.crop.letter)) say(`${p.crop.name} and ${o.crop.name.toLowerCase()} do each other good`, [p, o], true)
  }
  for (const b of beds) {
    const corn = all.filter((p) => p.key === b.key && p.crop.letter === 'q')
    const [cols] = squaresOf(b.w, b.d)
    const has = (i: number) => corn.some((p) => p.square === i)
    if (corn.length && !corn.some(({ square: i }) => (i % cols) + 2 < cols && [0, 1, 2].every((x) => [0, 1, 2].every((z) => has(i + x + z * cols))))) say('Corn sets no ears unless it stands in a block of 3 by 3', corn)
    if (Math.min(b.w, b.d) > 4.5 && Object.keys(b.crops).length) say(`Nobody reaches the middle of a bed ${Math.min(b.w, b.d)} feet deep`, [])
  }
  return [...said.values()].sort((a, b) => +!!a.good - +!!b.good || b.at.length - a.at.length)
}
/** Which square a spot is in, from the middle of the bed, or null; and where the middle of a square is. */
export function squareAt(w: number, d: number, x: number, z: number): number | null {
  const [cols, rows] = squaresOf(w, d)
  const [u, v] = [Math.floor(((x + w / 2 - BOARD) / (w - 2 * BOARD)) * cols), Math.floor(((z + d / 2 - BOARD) / (d - 2 * BOARD)) * rows)]
  return u < 0 || v < 0 || u >= cols || v >= rows ? null : v * cols + u
}
export function middleOf(w: number, d: number, i: number): Point {
  const [cols, rows] = squaresOf(w, d)
  return [-w / 2 + BOARD + ((w - 2 * BOARD) / cols) * ((i % cols) + 0.5), -d / 2 + BOARD + ((d - 2 * BOARD) / rows) * (Math.floor(i / cols) + 0.5)]
}
/** One leaf that grows out from a stem: up at first, and down again at its tip. a: which way, steep: how much it climbs over its length. */
function blade(x: number, z: number, a: number, y: number, long: number, wide: number, tone: string, steep = 0.35): Part {
  const [c, s] = [Math.cos(a), Math.sin(a)]
  const spot = (r: number, across: number, up: number): [number, number, number] => [x + c * r * long - s * across * wide, y + up * steep * long, z + s * r * long + c * across * wide]
  const [root, left, right, mid, tip] = [spot(0.02, 0, 0), spot(0.55, 0.5, 0.62), spot(0.55, -0.5, 0.62), spot(0.6, 0, 0.95), spot(1, 0, 0.55)]
  // seen from above as from below
  const faces = [[root, mid, left], [root, right, mid], [left, mid, tip], [mid, right, tip]]
  const all = [root, left, right, mid, tip]
  const of = (k: number): [number, number] => [Math.min(...all.map((p) => p[k])), Math.max(...all.map((p) => p[k]))]
  return { form: 'mesh', x: of(0), y: of(1), z: of(2), tone: tone as Tone, faces: [...faces, ...faces.map((f) => f.toReversed())], crease: 200 }
}
/** Everything that grows in one square, from its middle and the soil up. ripe: with its fruit. */
export function cropParts(crop: Crop, ripe: boolean, q = WHOLE): Part[] {
  const out: Part[] = []
  const { each, look, leaf, fruit, high, letter } = crop
  const [i, top] = [letter.charCodeAt(0), 0]
  const box = (x: [number, number], y: [number, number], z: [number, number], tone: Tone, more: Partial<Part> = {}): Part => ({ form: 'box', x, y, z, tone, ...more })
  const room = 0.92 / Math.sqrt(each)
  places(crop, q).forEach(([u, v], k) => {
    const [x, z] = [u * 0.94, v * 0.94]
    const grown = high * (0.88 + 0.12 * Math.sin(i * 2.3 + k * 1.7)) // no two are quite the same
    const at = (n: number, r: number): [number, number] => [n - r / 2, n + r / 2]
    const ball = (dx: number, y: number, dz: number, r: number, tall: number, tone: string): Part => ({ form: 'ball', x: at(x + dx, r), y: [top + y, top + y + tall], z: at(z + dz, r), tone: tone as Tone })
    if (look === 'grass') {
      for (const a of high > 3 ? [0, 60, 120] : [20, 110]) out.push(box([x - room * 0.32, x + room * 0.32], [top, top + grown], [z - 0.012, z + 0.012], leaf as Tone, { form: 'front', side: [[x - 0.03, top], [x + 0.03, top], [x + room * 0.34, top + grown], [x, top + grown * 0.45], [x - room * 0.34, top + grown * 0.92]] }), ...(ripe && fruit && a === 60 ? [ball(0.08, grown * 0.5, 0, 0.16, 0.6, fruit)] : []))
      return
    }
    if (look === 'vine') {
      // a stake, and leaves that stick out from it all around, each a blade of its own, the higher the smaller
      out.push(box(at(x, 0.05), [top, top + grown + 0.3], at(z, 0.05), '#c9b48a'))
      const n = Math.max(6, Math.round(grown * (each > 2 ? 3.2 : 4.6)))
      for (let q = 0; q < n; q++) {
        const [k_, a] = [q / n, q * 2.4 + i + k]
        const [long, y] = [room * (0.62 - k_ * 0.24), top + 0.12 + (grown - 0.2) * k_]
        out.push(blade(x, z, a, y, long, long * 0.52, leaf))
      }
      if (ripe && fruit) for (let q = 0; q < Math.ceil(n * 0.7); q++) { const a = q * 2.4 + i + 1.1; const r = room * 0.3; out.push(ball(Math.cos(a) * r, 0.35 + ((grown - 0.9) * q) / (n * 0.7), Math.sin(a) * r, letter === 'c' ? 0.15 : 0.21, letter === 'c' ? 0.5 : 0.2, fruit)) }
      return
    }
    if (look === 'tall') {
      out.push(box(at(x, 0.07), [top, top + grown * 0.8], at(z, 0.07), '#6f8f4a'))
      for (let q = 0; q < 11; q++) out.push(blade(x, z, q * 2.4 + i, top + grown * (0.22 + q * 0.065), room * (0.58 - q * 0.02), room * 0.3, leaf))
      if (ripe) for (const q of [0, 1, 2]) out.push(ball(Math.sin(q * 2.1 + i) * room * 0.38, grown * 0.36, Math.cos(q * 2.1 + i) * room * 0.38, 0.17, 0.32, fruit ?? leaf))
      return
    }
    if (look === 'head') return void out.push(...[0, 1, 2, 3, 4, 5, 6].map((q) => blade(x, z, q * 0.9 + k, top + 0.02, room * 0.6, room * 0.42, leaf, 0.55)), ...(ripe ? [ball(0, grown * 0.25, 0, room * 0.6, grown * 0.62, fruit ?? leaf)] : []))
    for (let q = 0; q < (each > 8 ? 5 : 8); q++) out.push(blade(x, z, q * 2.4 + k * 1.3, top + grown * 0.08 * (q % 3), room * (0.62 - (q % 3) * 0.08), room * 0.4, leaf, grown * (0.55 + 0.16 * (q % 3)) / (room * 0.62)))
    if (!ripe) return
    if (look === 'flower') out.push(ball(0, grown * 0.75, 0, room * 0.55, grown * 0.35, fruit ?? leaf))
    else if (fruit && each < 9) out.push(ball(room * 0.32, 0.02, room * 0.25, 0.14, 0.16, fruit))
    else if (fruit) out.push(ball(0, -0.06, 0, room * 0.4, 0.16, fruit))
  })
  return out
}

const DAY = 86_400_000
/** When to do what for a crop, from the day of the last frost. */
export function seasons({ inside, out, days, sown }: Crop, frost: Date) {
  const on = (weeks: number, more = 0) => new Date(frost.getTime() + (weeks * 7 + more) * DAY)
  return { inside: inside === undefined ? null : on(inside), out: on(out), harvest: on(out, days), sown: !!sown }
}

// ---------- how it grows in the game ----------
/** What was put in a square. g: how far it was at that time, in tenths of a second with water; wet: until when its soil is. Times are in whole seconds. f: how many times as fast it grows, where that isn't once. */
export type Sown = { c: string; /** Its quarters of the square. */ q: number; g: number; at: number; wet: number; f?: number }
/** Everything somebody grows: by bed, then by square, which can be shared. */
export type Grounds = Record<string, Record<number, Sown[]>>
/** How long water lasts, in seconds; how much of ten grows without any; how much one can have in the ground at a time; and how many handfuls of one kind fit in the kitchen. */
export const [WET, THIRSTY, GROUND, HANDFULS] = [300, 3, 400, 99]
/** The bed in the lab stands behind a black door, and an hour in there is ten minutes out here. */
export const INSIDE = { bed: 'lab', fast: 6 } as const
/** A day of a real garden takes four seconds, as long as it is watered. */
export const life = (c: Crop) => c.days * 4
const soFar = (s: Sown, c: Crop, now: number) => {
  const all = Math.max(0, now - s.at)
  const wet = Math.min(all, Math.max(0, s.wet - s.at))
  return Math.min(life(c) * 10, s.g + (wet * 10 + (all - wet) * THIRSTY) * (s.f ?? 1))
}
/** From 0 to 1, which is ripe. */
export const grown = (s: Sown, now: number): number => { const c = cropOf(s.c); return c ? soFar(s, c, now) / (life(c) * 10) : 0 }
export const sow = (c: Crop, now: number, q = WHOLE, bed = ''): Sown => ({ c: c.letter, q, g: 0, at: now, wet: 0, ...(bed === INSIDE.bed && { f: INSIDE.fast }) })
export const water = (s: Sown, now: number): Sown => ({ ...s, g: soFar(s, cropOf(s.c)!, now), at: now, wet: now + WET })
export const worth = (c: Crop, q = WHOLE) => Math.max(1, Math.round(((4 + Math.round(c.days / 8)) * countOf(c, q)) / c.each))
/** Whether a crop can stand in just those quarters. */
export const takes = (c: Crop, q: number) => (least(c) === 4 ? q === WHOLE : least(c) === 1 ? q > 0 && q <= WHOLE : [3, 5, 10, 12, WHOLE].includes(q))
export const inGround = (all: Grounds) => Object.values(all).reduce((n, bed) => n + Object.values(bed).reduce((m, s) => m + s.length, 0), 0)
/** Says what grows in a square. Nothing is kept of what is empty. */
export function dig(all: Grounds, bed: string, square: number, what: Sown[]): Grounds {
  const { [square]: _, ...rest } = all[bed] ?? {}
  if (what.length) return { ...all, [bed]: { ...rest, [square]: what } }
  const { [bed]: __, ...others } = all
  return Object.keys(rest).length ? { ...others, [bed]: rest } : others
}
/** Seconds until it is ripe if nobody comes by: at full speed for as long as the soil is wet, and slowly from then on. 0 once it is. */
export function ripeIn(s: Sown, now: number): number {
  const c = cropOf(s.c)
  if (!c) return 0
  const left = (life(c) * 10 - soFar(s, c, now)) / (s.f ?? 1)
  const wet = Math.max(0, s.wet - now)
  return left <= 0 ? 0 : left <= wet * 10 ? left / 10 : wet + (left - wet * 10) / THIRSTY
}
/** The first of them to get ripe, in seconds, or null where nothing is on its way. */
export const nextRipe = (all: Sown[], now: number): number | null => { const on = all.map((s) => ripeIn(s, now)).filter((n) => n > 0); return on.length ? Math.min(...on) : null }
/** A wait, as a clock has it: 4:05, or 1:02:09. */
export function countdown(seconds: number): string {
  const n = Math.max(0, Math.ceil(seconds))
  const two = (v: number) => String(v).padStart(2, '0')
  return n >= 3600 ? `${Math.floor(n / 3600)}:${two(Math.floor(n / 60) % 60)}:${two(n % 60)}` : `${Math.floor(n / 60)}:${two(n % 60)}`
}
/** Whether there is any use in watering it again. */
export const thirsty = (s: Sown, now: number, ahead = 0) => s.wet <= now + ahead && grown(s, now) < 1
