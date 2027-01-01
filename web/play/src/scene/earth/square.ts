/**
 * One square of the earth from above, drawn the way everything else is: flat paint with ink around it. It runs in a worker, so that
 * whoever flies never waits for a drawing.
 */
import { type Pack, type Packed, packed } from '@/engine/render/bc7'
import { ShapeUtils, Vector2 } from 'three'
import { latOf, lonOf, RADIUS, upAt } from '@/rules/base/ball'
import { bare, stoneAt, air, type Air, EARTH, landColor, type Rgb, seaColor } from '@/rules/earth/climate'
import { cleared, LANDMARKS, type Room } from '@/rules/earth/landmarks'
import { free } from '@/engine/render/slim'
import { BLANK } from '@/engine/paint/tints'
import { type Feature, features } from '@/rules/base/mvt'
import { type Tops, topsOf } from '@/rules/earth/roofing'

export const CUTS = 32 // the squares of land along a side
const SAMPLES = 129 // heights along a side, as the server sends them
const INK = '#1d1526'
const RAD = Math.PI / 180
export type Wanted = { id: number; z: number; x: number; y: number; bytes: ArrayBuffer; /** What makes room there besides what we drew. */ rooms?: Room[]; /** Its pictures packed for the graphics card, for whoever has one that reads them so. */ pack?: Pack }
export type Picture = ImageBitmap | Packed[]
export type Town = { name: string; at: [number, number, number]; high: number; size: number }
/** Something that has a name on the map. rank: how much it matters, of its kind; way and long: which way a street runs there, and for how many feet. */
export type Name = { kind: 'town' | 'quarter' | 'water' | 'street'; name: string; at: [number, number, number]; high: number; rank: number; way: [number, number, number]; long: number }
export const SOIL = 64
export type Square = { id: number; /** Whether the colors of its roofs are still on their way. */ later: boolean; /** The colors of its ground, SOIL dots along a side. */ soil: Uint8ClampedArray | null; drawing: Picture; lights: Picture; points: Float32Array; ups: Float32Array; sheet: Float32Array; middle: [number, number, number]; /** From the middle to the furthest corner. */ round: number; towns: Town[]; /** What can be written on it. */ names: Name[]; high: number; blocks: Blocks | null; /** The small ones, which nobody can tell apart from far away. */ small: Blocks | null; /** How high what stands there is, in feet, for ROOFS by ROOFS pieces of it. */ tall: Uint16Array | null }
/**
 * What stands there, as plain blocks. foot: the middle of the house a corner belongs to, in pieces of `step` feet from the middle of the square,
 * and its blue; corner: where it is from there, in pieces of `fine` feet, and its red and green. In whole numbers, since there are millions of them.
 * index: the triangles. The paint of each is that of its first corner, so that a wall and the next one, and the roof on them, can do with the same corners:
 * ten for a house with a ridge, which were 42, and the graphics card works out every one of them in every picture.
 */
export type Blocks = { corner: Int16Array; foot: Int16Array; index: Uint16Array | Uint32Array; fine: number; step: number }

/** Into how many pieces a square is cut along each side to say how high its houses are. */
export const ROOFS = 128

const css = ([r, g, b]: Rgb, k = 1) => `rgb(${Math.min(255, r * k)},${Math.min(255, g * k)},${Math.min(255, b * k)})`
const ROADS: Record<string, [from: number, wide: number, color: string]> = {
  motorway: [6, 5.6, '#ffc94f'], trunk: [7, 4.6, '#ffdb7d'], primary: [7, 3.9, '#fff0bd'], secondary: [9, 3.2, '#fffaf0'], tertiary: [11, 2.7, '#fffaf0'], minor: [12, 2.1, '#f4eee2'], service: [14, 1.4, '#e9e3d6'], rail: [11, 1.2, '#6d6877'], transit: [13, 1.2, '#6d6877'], path: [14, 0.55, '#d9cdb8'],
}
/** What a part of a town is for. Close by its houses say so, and the ground between them is as it is everywhere. */
const BUSY = /^(commercial|industrial|retail|school|university|hospital)$/

/** The land under a famous thing is as level from the air as it is from close by, or it would lie in a hill that is only its own roof, as whoever measured from above saw it. */
function level(heights: Int16Array, z: number, x: number, y: number) {
  for (const { lat, lon, pad, peak } of LANDMARKS) {
    if (!pad || peak === undefined) continue
    const n = 2 ** z
    const [u, v] = [((lon + 180) / 360) * n - x, ((1 - Math.asinh(Math.tan(lat * RAD)) / Math.PI) / 2) * n - y]
    if (u < -1 || u > 2 || v < -1 || v > 2) continue
    const foot = ((40_075_017 * Math.cos(lat * RAD)) / n) * FT / (SAMPLES - 1)
    const flat = Math.max(...pad) + 120
    for (let j = 0; j < SAMPLES; j++) for (let i = 0; i < SAMPLES; i++) {
      const far = (Math.hypot(i - u * (SAMPLES - 1), j - v * (SAMPLES - 1)) * foot - flat) / 520
      if (far >= 1) continue
      const k = far <= 0 ? 0 : far * far * (3 - 2 * far)
      heights[j * SAMPLES + i] = Math.round(peak + (heights[j * SAMPLES + i] - peak) * k)
    }
  }
}
/** How high it is there, by the heights of a square, counted in samples. No lists in here: it is asked half a million times for each of them. */
const highOf = (heights: Int16Array) => (u: number, v: number) => {
  const a = Math.max(0, Math.min(SAMPLES - 1.001, u)), b = Math.max(0, Math.min(SAMPLES - 1.001, v))
  const i = Math.floor(a), j = Math.floor(b)
  const f = a - i, g = b - j, k = j * SAMPLES + i
  return (heights[k] * (1 - f) + heights[k + 1] * f) * (1 - g) + (heights[k + SAMPLES] * (1 - f) + heights[k + SAMPLES + 1] * f) * g
}
/** Dots along a side of the bare land. */
const M = 256
type Dots = Uint8ClampedArray<ArrayBuffer>
/** The four of them, for one square after the other. */
let bared: Dots[] = []
/** The colors of the bare land and of the sea, how the light falls on them, and the rock where it is steep: four pictures. steepest: whether there is any such rock. relief: whether there is any shade. span: meters between two heights. */
export function bareLand(z: number, x: number, y: number, heights: Int16Array) {
  const high = highOf(heights)
  if (!bared.length) bared = [0, 1, 2, 3].map(() => new Uint8ClampedArray(M * M * 4))
  const [land, sea, shade, crag] = bared
  crag.fill(0) // the others are written all over
  const grid: Air[] = Array.from({ length: 81 }, (_, i) => air(latOf(y + Math.floor(i / 9) / 8, z), lonOf(x + (i % 9) / 8, z)))
  const here: Air = { lat: 0, cold: 0, desert: 0, ice: false }
  const span = (40_075_017 * Math.cos(latOf(y + 0.5, z) * RAD)) / 2 ** z / (SAMPLES - 1)
  // far off only great mountains throw a shade, or it would be noise
  const steep = Math.max(1, Math.min(14, span / 45))
  const stone = stoneAt(latOf(y + 0.5, z), lonOf(x + 0.5, z))
  const wet = z < 5 // where the map is too coarse for a shore of its own
  let steepest = 0
  let relief = false
  for (let j = 0; j < M; j++) {
    const v = ((j + 0.5) / M) * (SAMPLES - 1)
    const n = Math.floor((j / M) * 8), g = (j / M) * 8 - n
    for (let i = 0; i < M; i++) {
      const u = ((i + 0.5) / M) * (SAMPLES - 1)
      const m = Math.floor((i / M) * 8), f = (i / M) * 8 - m
      const q0 = grid[n * 9 + m], q1 = grid[n * 9 + m + 1], q2 = grid[n * 9 + 9 + m], q3 = grid[n * 9 + 10 + m]
      here.lat = (q0.lat * (1 - f) + q1.lat * f) * (1 - g) + (q2.lat * (1 - f) + q3.lat * f) * g
      here.cold = (q0.cold * (1 - f) + q1.cold * f) * (1 - g) + (q2.cold * (1 - f) + q3.cold * f) * g
      here.desert = (q0.desert * (1 - f) + q1.desert * f) * (1 - g) + (q2.desert * (1 - f) + q3.desert * f) * g
      here.ice = (f < 0.5 ? (g < 0.5 ? q0 : q2) : g < 0.5 ? q1 : q3).ice
      const h = high(u, v)
      const k = (j * M + i) * 4
      const dx = (high(u + 1, v) - high(u - 1, v)) / (2 * span), dy = (high(u, v + 1) - high(u, v - 1)) / (2 * span)
      const c = wet && h <= 0 && !(here.lat < -78) ? seaColor(h) : landColor(here, h)
      if (z > 9 && h > 0) {
        const rock = 255 * bare(Math.hypot(dx, dy)) * (c === EARTH.snow ? 0.5 : 0.92)
        if (rock > steepest) steepest = rock
        crag[k] = stone[0]; crag[k + 1] = stone[1]; crag[k + 2] = stone[2]; crag[k + 3] = rock
      }
      land[k] = c[0]; land[k + 1] = c[1]; land[k + 2] = c[2]; land[k + 3] = 255
      const s = seaColor(h)
      sea[k] = s[0]; sea[k + 1] = s[1]; sea[k + 2] = s[2]; sea[k + 3] = 255
      // light from the top left, in clean steps
      const tilt = ((dx + dy) * steep) / Math.sqrt(1 + (dx * dx + dy * dy) * steep)
      const dark = h <= 0 && wet ? 0 : tilt > 0.62 ? 92 : tilt > 0.34 ? 62 : tilt > 0.15 ? 30 : 0
      const lit = h <= 0 && wet ? 0 : tilt < -0.42 ? 78 : tilt < -0.17 ? 40 : 0
      if (dark || lit) relief = true
      shade[k] = dark ? 30 : 255; shade[k + 1] = dark ? 22 : 250; shade[k + 2] = dark ? 66 : 214; shade[k + 3] = dark || lit
    }
  }
  return { land, sea, shade, crag, steepest, relief, span }
}
/** Which lines between countries and states are drawn on a square: from high up countries only, and close to the ground none. A line out at sea is nothing one could see. */
export function bordersOf(all: Feature[], z: number) {
  const of = (level: number) => all.filter((f) => f.layer === 'boundary' && f.type === 2 && Number(f.tags.admin_level) === level && !Number(f.tags.maritime ?? 0))
  const lands = z > 11 ? [] : of(2)
  return { lands: lands.filter((f) => !Number(f.tags.disputed ?? 0)), unsure: lands.filter((f) => Number(f.tags.disputed ?? 0)), states: z < 4 || z > 10 ? [] : of(4) }
}
/** What it looks at on the map. */
const LAYERS = new Set(['aeroway', 'boundary', 'building', 'landcover', 'landuse', 'park', 'place', 'transportation', 'transportation_name', 'water', 'water_name', 'waterway'])
/** What was drawn on for this square. Let go of at once when it is done: each is up to four megabytes, and nobody tidies up after a worker for a long time. */
const used: OffscreenCanvas[] = []
const blank = (w: number, h: number) => { const c = new OffscreenCanvas(w, h); used.push(c); return c }
const wipe = () => { for (const c of used) c.width = c.height = 0; used.length = 0 }
export function drawSquare({ id, z, x, y, bytes, rooms, pack }: Wanted): Square {
  wipe()
  const long = new DataView(bytes).getUint32(0, true)
  let all: Feature[] = []
  try {
    if (long) all = features(new Uint8Array(bytes, 4, long), LAYERS)
  } catch (e) {
    console.warn('A square of the map could not be read:', (e as Error).message)
  }
  const from = 4 + Math.ceil(long / 4) * 4
  const known = bytes.byteLength - from >= SAMPLES * SAMPLES * 2
  const heights = known ? new Int16Array(bytes, from, SAMPLES * SAMPLES) : new Int16Array(SAMPLES * SAMPLES)
  const tops = topsOf(new Uint8Array(bytes), from + SAMPLES * SAMPLES * 2, z)
  if (known && z > 11) level(heights, z, x, y)
  const N = z >= 13 ? 1024 : 512
  const canvas = blank(N, N)
  // painted without the graphics card, which has the world itself to draw meanwhile
  const p = canvas.getContext('2d', { willReadFrequently: true })!
  const high = highOf(heights)

  // ---------- the bare land and the sea, and how the light falls on them ----------
  const { land, sea, shade, crag, steepest, relief, span } = bareLand(z, x, y, heights)
  const sheet = (d: Dots) => {
    const c = blank(M, M)
    c.getContext('2d', { willReadFrequently: true })!.putImageData(new ImageData(d, M, M), 0, 0)
    return c
  }
  p.imageSmoothingQuality = 'high'
  p.drawImage(sheet(land), 0, 0, N, N)

  // ---------- what the map knows ----------
  const trace = (rings: Feature['rings'], close: boolean) => {
    const path = new Path2D()
    for (const ring of rings) {
      ring.forEach(([u, v], i) => (i ? path.lineTo(u * N, v * N) : path.moveTo(u * N, v * N)))
      if (close) path.closePath()
    }
    return path
  }
  const layer = (name: string) => all.filter((f) => f.layer === name)
  const kind = (f: Feature) => String(f.tags.class ?? '')
  const middle = air(latOf(y + 0.5, z), lonOf(x + 0.5, z))
  const lush = middle.desert > 1.7
  const fields: Record<string, [string, number]> = { wood: ['#4a9a3c', lush ? 0.85 : 0.6], grass: ['#8ecb4e', 0.55], farmland: ['#c6d163', 0.6], wetland: ['#6fb27a', 0.6], ice: ['#fbfdff', 1], sand: ['#efd592', 0.9], rock: ['#b39a7c', 0.6] }
  for (const f of layer('landcover')) {
    const own = fields[kind(f)]
    if (!own || f.type !== 3) continue
    ;[p.fillStyle, p.globalAlpha] = own
    p.fill(trace(f.rings, true), 'evenodd')
  }
  p.globalAlpha = 0.55
  for (const f of layer('park')) if (f.type === 3 && z > 8) { p.fillStyle = '#63b044'; p.fill(trace(f.rings, true), 'evenodd') }
  // close by it has the colors of the streets one lands in, or those would come up out of it like an island
  const close = z >= 13
  const lawn = z >= 13 ? '#86b94a' : z === 12 ? '#93b45a' : z === 11 ? '#abbb6c' : '#c6c288'
  const towns: Record<string, string> = { commercial: '#e3bfae', industrial: '#c9c3c9', retail: '#ecb9a4', school: '#e8d391', university: '#e8d391', hospital: '#efbcb8', cemetery: '#8fbf7d', pitch: '#5fae52', playground: '#8fcf6a', stadium: '#d8b98f', railway: '#a19ba5' }
  p.globalAlpha = close ? 0.95 : 0.86
  // much of the world has houses on the map, and nobody who said that people live there: whatever is around houses and along their streets is yards
  const foot = N / (((40_075_017 * Math.cos(latOf(y + 0.5, z) * RAD)) / 2 ** z) * FT)
  const midst = (r: Feature['rings'][number]) => [0, 1].map((k) => (Math.min(...r.map((p) => p[k])) + Math.max(...r.map((p) => p[k]))) / 2)
  // what is drawn by hand stands there itself, out to where one can see it
  const taken = (r: Feature['rings'][number]) => { const [u, v] = midst(r); return cleared(latOf(y + v, z), lonOf(x + u, z), rooms) }
  // the map says many houses at once, each with a ring of its own
  const homes = layer('building').filter((f) => f.type === 3 && !f.tags.hide_3d).map((f) => (z === 14 ? { ...f, rings: f.rings.filter((r) => !taken(r)) } : f)).filter((f) => f.rings.length)
  const many = homes.reduce((n, f) => n + f.rings.length, 0)
  const lanes = layer('transportation').filter((f) => f.type === 2 && kind(f) === 'minor' && f.tags.brunnel !== 'tunnel')
  const yards = blank(N, N)
  {
    const g = yards.getContext('2d', { willReadFrequently: true })!
    Object.assign(g, { fillStyle: lawn, strokeStyle: lawn, lineJoin: 'round', lineCap: 'round' })
    for (const f of layer('landuse')) if (f.type === 3 && kind(f) === 'residential') g.fill(trace(f.rings, true), 'evenodd')
    if (z >= 13 && many > 3) { const path = trace(homes.flatMap((f) => f.rings), true); g.lineWidth = foot * 130; g.stroke(path) }
    if ((z === 12 && lanes.length > 60) || (z >= 13 && many > 60)) { g.lineWidth = foot * 260; g.stroke(trace(lanes.flatMap((f) => f.rings), false)) }
  }
  p.drawImage(yards, 0, 0)
  for (const f of layer('landuse')) if (f.type === 3 && towns[kind(f)] && !(close && BUSY.test(kind(f)))) { p.fillStyle = towns[kind(f)]; p.fill(trace(f.rings, true), 'evenodd') }
  p.globalAlpha = 1
  // nothing holds on to a cliff
  if (steepest > 0) p.drawImage(sheet(crag), 0, 0, N, N)
  // the plain colors of the ground, for whoever stands on it
  let soil: Uint8ClampedArray | null = null
  if (z >= 13) {
    const c = blank(SOIL, SOIL).getContext('2d', { willReadFrequently: true })!
    c.imageSmoothingQuality = 'high'
    c.drawImage(canvas, 0, 0, SOIL, SOIL)
    soil = c.getImageData(0, 0, SOIL, SOIL).data
  }
  if (relief) p.drawImage(sheet(shade), 0, 0, N, N)
  if (z > 11) {
    // cracks and ledges, drawn down the face of a cliff the way a pen would
    p.lineCap = 'round'
    const px = N / 512
    const [ink, light] = [new Path2D(), new Path2D()]
    let seed = (x * 7919 + y * 104729) % 2147483647
    const roll = () => (seed = (seed * 48271 + 11) % 2147483647) / 2147483647
    for (let i = 0; i < 1500; i++) {
      const [u, v] = [roll(), roll()]
      const [a, b] = [u * (SAMPLES - 1), v * (SAMPLES - 1)]
      const [dx, dy] = [(high(a + 1, b) - high(a - 1, b)) / (2 * span), (high(a, b + 1) - high(a, b - 1)) / (2 * span)]
      const s = Math.hypot(dx, dy)
      if (s < 0.72 + roll() * 0.4) continue
      const path = i % 3 ? ink : light
      const long = (5 + roll() * 20) * px
      let [q, w] = [u * N, v * N]
      let turn = Math.atan2(-dy, -dx) + (i % 5 === 0 ? Math.PI / 2 : 0)
      path.moveTo(q, w)
      for (let k = 0; k < 3; k++) { turn += (roll() - 0.5) * 0.9; q += Math.cos(turn) * long / 3; w += Math.sin(turn) * long / 3; path.lineTo(q, w) }
    }
    p.strokeStyle = 'rgba(62,48,58,0.62)'; p.lineWidth = px * 0.9; p.stroke(ink)
    p.strokeStyle = 'rgba(240,232,222,0.75)'; p.lineWidth = px * 1.5; p.stroke(light)
  }

  Object.assign(p, { lineJoin: 'round', lineCap: 'round' })
  const px = N / 512
  // under the lakes and the wide rivers, which have a shore of their own
  for (const f of layer('waterway')) {
    if (f.type !== 2 || f.tags.brunnel === 'tunnel' || (z < 12 && kind(f) !== 'river')) continue
    const path = trace(f.rings, false)
    const wide = px * (kind(f) === 'river' ? 2.6 : 1.3)
    if (z > 7) { p.strokeStyle = INK; p.lineWidth = wide + px * 1.5; p.stroke(path) }
    p.strokeStyle = '#49b3dc'
    p.lineWidth = wide
    p.stroke(path)
  }
  // what is dry most of the year is ground
  const lakes = layer('water').filter((f) => f.type === 3 && f.tags.brunnel !== 'tunnel' && f.tags.intermittent !== 1)
  if (lakes.length) {
    // each by itself: the map has the end of a river as a part of the sea as well, and in one path the two would cancel each other out
    const over = () => { const c = blank(N, N); return [c, c.getContext('2d', { willReadFrequently: true })!] as const }
    const [mask, m] = over()
    for (const f of lakes) m.fill(trace(f.rings, true), 'evenodd')
    const ink = px * (z < 5 ? 1.7 : z < 8 ? 1.25 : z > 13 ? 0.4 : 0.85)
    // the shore and its ink are lines around each of them. Where two of them meet they lie under the water, which is painted last: an edge between two waters is none
    const shores = lakes.map((f) => trace(f.rings, true))
    const around = (by: number, color: string) => { p.strokeStyle = color; p.lineWidth = by * 2; for (const s of shores) p.stroke(s) }
    if (z > 5) around(ink + px * (z > 13 ? 1.2 : z > 12 ? 2 : z > 11 ? 3.5 : 2.5), css(EARTH.shore))
    around(ink, INK)
    const [water, g] = over()
    g.drawImage(sheet(sea), 0, 0, N, N)
    // a lighter rim in the water, as a cartoon has it: the land, as much wider
    const [land_, l] = over()
    l.fillRect(0, 0, N, N)
    l.globalCompositeOperation = 'destination-out'
    l.drawImage(mask, 0, 0)
    const rim = px * (z > 13 ? 0.8 : z > 12 ? 2 : 4.5)
    const [wide, w] = over()
    const ways = rim < 5 ? 8 : 12
    for (let i = 0; i < ways; i++) w.drawImage(land_, Math.cos((i / ways) * Math.PI * 2) * rim, Math.sin((i / ways) * Math.PI * 2) * rim)
    w.globalCompositeOperation = 'source-in'
    w.fillStyle = 'rgba(190,240,246,0.65)'
    w.fillRect(0, 0, N, N)
    g.drawImage(wide, 0, 0)
    g.globalCompositeOperation = 'destination-in'
    g.drawImage(mask, 0, 0)
    p.drawImage(water, 0, 0)
  }
  for (const f of layer('aeroway')) {
    if (f.type === 3) { p.fillStyle = '#c3bfc6'; p.fill(trace(f.rings, true), 'evenodd'); continue }
    if (f.type !== 2) continue
    const path = trace(f.rings, false)
    const wide = px * (kind(f) === 'runway' ? 1.6 : 0.7) * 2 ** Math.max(0, z - 10.5)
    p.strokeStyle = INK; p.lineWidth = wide + px * 2; p.stroke(path)
    p.strokeStyle = '#8b8796'; p.lineWidth = wide; p.stroke(path)
  }
  // the small ones first, so that the great ones run over them, and all ink before all paint, so that crossings stay open
  const roads = layer('transportation').filter((f) => f.type === 2 && f.tags.brunnel !== 'tunnel' && ROADS[kind(f)] && z >= ROADS[kind(f)][0]).map((f) => ({ of: ROADS[kind(f)], path: trace(f.rings, false) })).sort((a, b) => a.of[1] - b.of[1])
  const grow = z >= 13 ? 1.5 : z >= 11 ? 1 : z >= 8 ? 0.72 : 0.5
  p.strokeStyle = INK
  for (const { of, path } of roads) { p.lineWidth = px * (of[1] * grow + (z < 8 ? 1.1 : close ? 0.6 : 0.7)); p.stroke(path) }
  // asphalt between two pavements, once one is close enough to tell them apart
  const paved = (of: (typeof roads)[number]['of']) => close && of[1] >= 1.4 && of[2] !== '#6d6877'
  // further off a street is a thread of asphalt as well: in any other color it would light up where the real one ends
  const threads = (of: (typeof roads)[number]['of']) => (z < 10 || of[2] === '#6d6877' || of === ROADS.path ? of[2] : of[1] > 3 ? '#66707c' : '#7d8590')
  for (const { of, path } of roads) { p.strokeStyle = paved(of) ? '#dccfc2' : threads(of); p.lineWidth = px * of[1] * grow; p.stroke(path) }
  for (const { of, path } of roads) if (paved(of)) { p.strokeStyle = '#59626e'; p.lineWidth = px * of[1] * grow * 0.66; p.stroke(path) }
  // countries as an atlas has them: an ink line on a light one, so that it shows on woods, on sand and on ice alike
  const borders = bordersOf(all, z)
  const [lands, unsure, states] = [borders.lands, borders.unsure, borders.states].map((l) => trace(l.flatMap((f) => f.rings), false))
  if (z <= 11) {
    // the coarsest squares are seen from furthest off, and a line on them has to be so much wider
    const by = px * (z < 4 ? 1.9 : z < 8 ? 1.7 : 1.3)
    p.strokeStyle = 'rgba(255,248,230,0.5)'; p.lineWidth = by * 3.4
    p.stroke(lands); p.stroke(unsure)
    p.lineCap = 'butt'
    p.strokeStyle = INK
    p.globalAlpha = 0.5; p.lineWidth = by * 0.9; p.setLineDash([by * 5, by * 3]); p.stroke(states)
    p.globalAlpha = 1; p.lineWidth = by * 1.7; p.setLineDash([by * 4, by * 3]); p.stroke(unsure)
    p.setLineDash([]); p.lineCap = 'round'; p.stroke(lands)
  }
  if (close) {
    // the trees of the yards, a dark foot and a bright crown each
    {
      const wood = blank(N, N)
      const g = wood.getContext('2d', { willReadFrequently: true })!
      const n = z === 13 ? 1500 : 700
      const r = px * (z === 13 ? 1.1 : 2)
      const spot = (i: number) => { const a = Math.sin(i * 127.1 + x * 3.7 + y * 9.1) * 43758.5; const b = Math.sin(i * 311.7 + x * 7.3 + y * 1.9) * 24634.6; return [(a - Math.floor(a)) * N, (b - Math.floor(b)) * N] }
      for (const [color, d, k] of [['#5c8f3c', 0.5, 1], ['#6fa544', 0, 0.72]] as const) {
        g.fillStyle = color
        g.beginPath()
        for (let i = 0; i < n; i++) { const [a, b] = spot(i); const s = r * k * (0.7 + ((i * 37) % 10) / 14); g.moveTo(a + s, b + d); g.arc(a, b + d, s, 0, Math.PI * 2) }
        g.fill()
      }
      g.globalCompositeOperation = 'destination-in'
      g.drawImage(yards, 0, 0)
      p.drawImage(wood, 0, 0)
    }
    // and the roads clear of them
    for (const { of, path } of roads) if (paved(of)) { p.strokeStyle = '#59626e'; p.lineWidth = px * of[1] * grow * 0.66; p.stroke(path) }
  }
  const block = new Map<string, Path2D>()
  for (const f of homes) for (const rings of houses(f.rings)) {
    const color = tops.over(rings[0]) ?? BLANK.roof
    if (!block.has(color)) block.set(color, new Path2D())
    block.get(color)!.addPath(trace(rings, true))
  }
  for (const [color, path] of block) { p.fillStyle = color; p.fill(path, 'evenodd') }
  // further off the map draws a whole block as one house. Each of those that really stand there still has a color of its own
  const true_ = z < 14 && block.size ? tops.picture() : null
  if (true_) {
    const c = blank(true_.side, true_.side)
    c.getContext('2d', { willReadFrequently: true })!.putImageData(new ImageData(true_.dots, true_.side, true_.side), 0, 0)
    p.save()
    p.clip(trace(homes.flatMap((f) => f.rings), true), 'evenodd')
    p.drawImage(c, 0, 0, N, N)
    p.restore()
  }
  for (const path of block.values()) { p.strokeStyle = INK; p.lineWidth = px * (z > 13 ? 0.4 : 0.35); p.stroke(path) }

  // ---------- its lights at night ----------
  const L = 256
  const night = blank(L, L)
  const q = night.getContext('2d', { willReadFrequently: true })!
  q.fillStyle = '#000'
  q.fillRect(0, 0, L, L)
  q.scale(L / N, L / N)
  q.globalCompositeOperation = 'lighter'
  for (const f of layer('landuse')) if (f.type === 3 && /residential|commercial|retail|industrial/.test(kind(f))) { q.fillStyle = `rgba(150,100,40,${[0.05, 0.12, 0.28, 0.6][14 - z] ?? 1})`; q.fill(trace(f.rings, true), 'evenodd') }
  // close by the streets are as dark as the ones one stands in, and their lamps only add up to something from high above
  const glows = [0.12, 0.2, 0.42, 0.75][14 - z] ?? 1
  for (const { of, path } of roads) if (of[1] > 2) { q.strokeStyle = of[1] > 4 ? `rgba(200,130,50,${glows})` : `rgba(110,76,34,${glows})`; q.lineWidth = px * of[1] * grow * 1.3; q.stroke(path) }
  // and on the dark side the same outlines as threads of light, or there would be nothing to find one's way by
  if (z < 10) {
    q.lineWidth = px * 2.2
    q.strokeStyle = 'rgba(62,104,150,0.75)'; for (const f of lakes) if (kind(f) === 'ocean') q.stroke(trace(f.rings, true))
    q.strokeStyle = 'rgba(96,110,150,0.8)'; q.stroke(lands); q.stroke(unsure)
  }
  for (const f of homes) {
    const [u, v] = f.rings[0]?.[0] ?? [0, 0]
    if (Math.abs(Math.sin(u * 531 + v * 977) * 1e3) % 1 < 0.45) continue
    // the houses have windows of their own there
    if (z === 14) break
    q.fillStyle = 'rgba(255,190,90,0.8)'
    q.fillRect(u * N - 2, v * N - 2, 5, 5)
  }

  // ---------- its shape, and who lives there ----------
  const { points, ups, sheet: uv, middle: c, round } = shapeOf(z, x, y, (u, v) => high(u * (SAMPLES - 1), v * (SAMPLES - 1)) * FT)
  const SIZES: Record<string, number> = { city: 3, town: 2, village: 1 }
  const named = layer('place').flatMap((f): Town[] => {
    const [u, v] = f.rings[0]?.[0] ?? [-1, -1]
    const name = String(f.tags['name:en'] ?? f.tags.name ?? '')
    if (!SIZES[kind(f)] || !name || u < 0 || v < 0 || u >= 1 || v >= 1) return []
    return [{ name, at: upAt(latOf(y + v, z), lonOf(x + u, z)), high: Math.max(0, high(u * (SAMPLES - 1), v * (SAMPLES - 1))) * FT, size: SIZES[kind(f)] * 100 - Number(f.tags.rank ?? 50) }]
  }).sort((a, b) => b.size - a.size).slice(0, 8)
  const names = z > 2 ? namesOf(all, z, x, y, (u, v) => high(u * (SAMPLES - 1), v * (SAMPLES - 1)) * FT) : []
  // in what is open at the top nothing is drawn at all, and the map isn't there (quilt.ts): it has a floor of its own
  if (z > 8) for (const { lat, lon, turn, hollow } of LANDMARKS) {
    if (!hollow) continue
    const n = 2 ** z
    const px = (n * N) / (40_075_017 * Math.cos(lat * RAD) * FT)
    p.globalCompositeOperation = 'destination-out'
    p.beginPath()
    p.ellipse((((lon + 180) / 360) * n - x) * N, (((1 - Math.asinh(Math.tan(lat * RAD)) / Math.PI) / 2) * n - y) * N, hollow[0] * px, hollow[1] * px, turn * RAD, 0, Math.PI * 2)
    p.fill()
    p.globalCompositeOperation = 'source-over'
  }
  const pressed = (c: OffscreenCanvasRenderingContext2D, n: number, how: Pack) => { const { data } = c.getImageData(0, 0, n, n); const all = packed(data, n, n, how); free(data); return all }
  const done: Square = { id, later: tops.later, soil, ...(pack ? { drawing: pressed(p, N, pack), lights: pressed(q, L, pack) } : { drawing: canvas.transferToImageBitmap(), lights: night.transferToImageBitmap() }), points, ups, sheet: uv, middle: c, round, towns: named, names, high: high(64, 64) * FT, ...(z === 14 ? raise(homes, z, x, y, c, high, tops) : { blocks: null, small: null, tall: null }) }
  wipe()
  free(new Uint8Array(bytes))
  return done
}
const FT = 3.28084
const STREETS: Record<string, number> = { motorway: 70, trunk: 64, primary: 56, secondary: 48, tertiary: 38, minor: 18, service: 6, path: 4 }
const QUARTERS: Record<string, number> = { suburb: 40, quarter: 34, borough: 44, neighbourhood: 30, hamlet: 24 }
const PLACES: Record<string, number> = { country: 900, state: 600, city: 300, town: 200, village: 100 }
/** What there is to write on a square: each street once, along the longest piece of it. */
function namesOf(all: Feature[], z: number, x: number, y: number, high: (u: number, v: number) => number): Name[] {
  const out: Name[] = []
  const streets = new Map<string, Name>()
  const at = (u: number, v: number) => upAt(latOf(y + v, z), lonOf(x + u, z))
  const on = (u: number, v: number) => u >= 0 && v >= 0 && u < 1 && v < 1
  for (const f of all) {
    const name = String(f.tags['name:en'] ?? f.tags.name ?? '')
    const of = String(f.tags.class ?? '')
    if (!name || name.length > 34) continue
    if (z < 10 && (f.layer !== 'place' || (f.tags.class === 'town' && z < 8) || !PLACES[of] || of === 'village')) continue
    if (f.layer === 'place' || (f.layer === 'water_name' && f.type === 1)) {
      const [u, v] = f.rings[0]?.[0] ?? [-1, -1]
      const kind = f.layer === 'water_name' ? 'water' : PLACES[of] ? 'town' : QUARTERS[of] ? 'quarter' : null
      if (!kind || !on(u, v)) continue
      out.push({ kind, name, at: at(u, v), high: Math.max(0, high(u, v)), rank: kind === 'water' ? 20 : kind === 'town' ? PLACES[of] - Number(f.tags.rank ?? 50) : QUARTERS[of], way: [0, 0, 0], long: 0 })
    }
    if (f.layer !== 'transportation_name' || f.type !== 2 || z < 13 || !STREETS[of]) continue
    for (const ring of f.rings) {
      // the longest piece that is as good as straight, and its middle
      for (let i = 0; i < ring.length - 1; i++) {
        let j = i + 1
        const lean = Math.atan2(ring[j][1] - ring[i][1], ring[j][0] - ring[i][0])
        while (j + 1 < ring.length && Math.abs(Math.sin(Math.atan2(ring[j + 1][1] - ring[j][1], ring[j + 1][0] - ring[j][0]) - lean)) < 0.12) j++
        const cut = (n: number) => Math.max(0, Math.min(1, n))
        const [a, b] = [[cut(ring[i][0]), cut(ring[i][1])], [cut(ring[j][0]), cut(ring[j][1])]]
        const [u, v] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
        const [p, q] = [at(a[0], a[1]), at(b[0], b[1])]
        const way = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]
        const far = Math.hypot(way[0], way[1], way[2])
        const long = far * RADIUS
        i = j - 1
        if (long < 150 || (streets.get(name)?.long ?? 0) >= long) continue
        streets.set(name, { kind: 'street', name, at: at(u, v), high: Math.max(0, high(u, v)), rank: STREETS[of], way: [way[0] / far, way[1] / far, way[2] / far], long })
      }
    }
  }
  return [...out, ...[...streets.values()].sort((a, b) => b.rank - a.rank || b.long - a.long).slice(0, 90)]
}
/** The land of a square, measured from its middle: a piece of a ball with hills on it, and an apron all around that hides the seams. */
export function shapeOf(z: number, x: number, y: number, high: (u: number, v: number) => number) {
  const row = CUTS + 3
  const [points, ups, sheet] = [new Float32Array(row * row * 3), new Float32Array(row * row * 3), new Float32Array(row * row * 2)]
  const middle = upAt(latOf(y + 0.5, z), lonOf(x + 0.5, z)).map((v) => v * RADIUS) as [number, number, number]
  const apron = (((40_075_017 * Math.cos(latOf(y + 0.5, z) * RAD)) / 2 ** z) * FT) / 24
  let round = 0
  for (let j = 0; j < row; j++) {
    const v = Math.max(0, Math.min(1, (j - 1) / CUTS))
    const lat = latOf(y + v, z)
    for (let i = 0; i < row; i++) {
      const u = Math.max(0, Math.min(1, (i - 1) / CUTS))
      const edge = i === 0 || j === 0 || i === row - 1 || j === row - 1
      const up = upAt(lat, lonOf(x + u, z))
      const r = RADIUS + Math.max(0, high(u, v)) - (edge ? apron : 0)
      const k = j * row + i
      let far = 0
      for (let a = 0; a < 3; a++) {
        const d = up[a] * r - middle[a]
        points[k * 3 + a] = d
        ups[k * 3 + a] = up[a]
        far += d * d
      }
      round = Math.max(round, far)
      sheet[k * 2] = u
      sheet[k * 2 + 1] = v
    }
  }
  return { points, ups, sheet, middle, round: Math.sqrt(round) }
}
/** Which corners of a square belong together; the same for all of them. */
export function weave() {
  const row = CUTS + 3
  const out: number[] = []
  for (let j = 0; j < row - 1; j++) for (let i = 0; i < row - 1; i++) { const k = j * row + i; out.push(k, k + row, k + 1, k + 1, k + row, k + row + 1) }
  return out
}

/** How large a ring is. Less than nothing if it runs the other way around. */
const size = (q: Feature['rings'][number]) => { let a = 0; for (let i = 0; i < q.length; i++) { const r = q[(i + 1) % q.length]; a += q[i][0] * r[1] - r[0] * q[i][1] } return a / 2 }
/** The map packs all houses of one height into one shape. One after the other: its outline, and the courtyards in it. */
function houses(rings: Feature['rings']): Feature['rings'][] {
  const out: Feature['rings'][] = []
  for (const r of rings) if (out.length && size(r) < 0) out[out.length - 1].push(r)
  else if (r.length) out.push([r])
  return out
}
/** Corners of houses, in lists that grow by themselves. */
class Heap {
  many = 0
  /** How much of the index there is. */
  named = 0
  index = new Uint32Array(3 << 12)
  points = new Float32Array(3 << 12); foot = new Float32Array(3 << 12); colors = new Uint8Array(3 << 12)
  room(more: number) {
    const doubled = <A extends Float32Array | Uint8Array | Uint32Array>(a: A): A => { const b = new (a.constructor as new (n: number) => A)(a.length * 2); b.set(a); return b }
    // a corner is in no more than six triangles, as a rule, so the two grow each at its own pace
    while (this.named + more * 9 > this.index.length) this.index = doubled(this.index)
    if ((this.many + more) * 3 <= this.points.length) return
    ;[this.points, this.foot] = [this.points, this.foot].map(doubled) as Float32Array<ArrayBuffer>[]
    this.colors = doubled(this.colors)
  }
  done(): Blocks {
    const { many: n, points, foot, colors } = this
    let [most, far] = [1, 1]
    for (let i = 0; i < n * 3; i++) { most = Math.max(most, Math.abs(points[i])); far = Math.max(far, Math.abs(foot[i])) }
    const [fine, step] = [most / 32767, far / 32767]
    const [corner, feet] = [new Int16Array(n * 4), new Int16Array(n * 4)]
    for (let k = 0; k < n; k++) {
      for (let i = 0; i < 3; i++) { corner[k * 4 + i] = Math.round(points[k * 3 + i] / fine); feet[k * 4 + i] = Math.round(foot[k * 3 + i] / step) }
      corner[k * 4 + 3] = colors[k * 3] * 256 + colors[k * 3 + 1] - 32768
      feet[k * 4 + 3] = colors[k * 3 + 2]
    }
    return { corner, foot: feet, index: n < 65_536 ? Uint16Array.from(this.index.subarray(0, this.named)) : this.index.slice(0, this.named), fine, step }
  }
}
/** The great ones and the small ones, for one square after the other: they grow to what the largest of them needs. */
let heaps: Heap[] = []
/** The houses of a square stood up: walls, and a roof with a ridge where one can tell which way it runs. */
export function raise(all_: Feature[], z: number, x: number, y: number, middle: [number, number, number], high: (u: number, v: number) => number, tops: Tops): { blocks: Blocks | null; small: Blocks | null; tall: Uint16Array } {
  const tall = new Uint16Array(ROOFS * ROOFS)
  if (!heaps.length) heaps = [new Heap(), new Heap()]
  for (const h of heaps) h.many = h.named = 0
  const at = (u: number, v: number) => upAt(latOf(y + v, z), lonOf(x + u, z)).map((n) => n * RADIUS) as [number, number, number]
  const [o, e, s] = [at(0, 0), at(1, 0), at(0, 1)]
  const up = upAt(latOf(y + 0.5, z), lonOf(x + 0.5, z))
  const wide = Math.hypot(e[0] - o[0], e[1] - o[1], e[2] - o[2])
  // what would be brighter than white takes some of the other two along, or a white roof would turn yellow
  const rgb = (c: string, k: number, light: Rgb) => { const all = [1, 3, 5].map((i, j) => parseInt(c.slice(i, i + 2), 16) * k * light[j]); const over = Math.sqrt(Math.max(255, ...all) / 255); return all.map((v) => Math.min(255, v / over)) }
  // no light falls on these, so it is in their paint: what a clear afternoon makes of the paper of those close by, on a roof and on walls to and away from the sun
  const [ROOF, SUNNY, ASIDE, SHADY]: Rgb[] = [[1.12, 1.03, 0.94], [0.99, 0.9, 0.79], [0.85, 0.79, 0.73], [0.7, 0.68, 0.68]]
  type P = [u: number, v: number, h: number]
  type Point = Feature['rings'][number][number]
  // the map packs all houses of one height into one shape; what runs the other way around is a courtyard
  let all = all_.flatMap((f) => f.rings.map((ring) => ({ f, ring, size: size(ring) })).filter((r) => r.size > 0))
  // and where there are more than one could tell apart, the smallest stay a drawing
  if (all.length > 4200) all = all.sort((p, q) => q.size - p.size).slice(0, 4200)
  for (const { f, ring: ring_, size: area } of all) {
    let ring = ring_
    if (ring.length > 1 && Math.hypot(ring[0][0] - ring[ring.length - 1][0], ring[0][1] - ring[ring.length - 1][1]) < 1e-6) ring = ring.slice(0, -1)
    // bays and corners of a few feet are for whoever stands in front of them
    if (ring.length > 4) {
      const kept: Point[] = []
      for (const q of ring) { const p = kept[kept.length - 1]; if (!p || Math.hypot(q[0] - p[0], q[1] - p[1]) * wide > 7) kept.push(q) }
      ring = kept.filter((q, i) => {
        const [p, r] = [kept[(i + kept.length - 1) % kept.length], kept[(i + 1) % kept.length]]
        const [ax, ay, bx, by] = [q[0] - p[0], q[1] - p[1], r[0] - q[0], r[1] - q[1]]
        return Math.abs(ax * by - ay * bx) > 0.12 * Math.hypot(ax, ay) * Math.hypot(bx, by)
      })
    }
    if (ring.length < 3) continue
    const [mu, mv] = [ring.reduce((a, q) => a + q[0], 0) / ring.length, ring.reduce((a, q) => a + q[1], 0) / ring.length]
    // each belongs to the square its middle is on
    if (mu < 0 || mv < 0 || mu >= 1 || mv >= 1) continue
    if (ShapeUtils.area(ring.map(([u, v]) => new Vector2(u, v))) < 0) ring = [...ring].reverse()
    const base = Math.min(...ring.map(([u, v]) => high(u * (SAMPLES - 1), v * (SAMPLES - 1)))) * FT
    const own = Math.max(3, Number(f.tags.render_height ?? 5)) * FT
    const big = own > 130 // a tower
    {
      const [us, vs] = [0, 1].map((i) => ring.map((p) => Math.max(0, Math.min(ROOFS - 1, Math.floor(p[i] * ROOFS)))))
      for (let j = Math.min(...vs); j <= Math.max(...vs); j++) for (let i = Math.min(...us); i <= Math.max(...us); i++) tall[j * ROOFS + i] = Math.max(tall[j * ROOFS + i], own)
    }
    const heap = heaps[own > 34 || area * wide * wide > 9000 ? 0 : 1]
    // nobody knows what it looks like: blank paper, a little lighter or darker than the next one
    const shade = 0.94 + ((Math.abs(Math.sin(mu * 912.7 + mv * 377.1) * 1e4)) % 1) * 0.08
    const { wall } = BLANK
    const cover = tops.over(ring) ?? BLANK.roof
    const spot = [0, 1, 2].map((i) => o[i] + (e[i] - o[i]) * mu + (s[i] - o[i]) * mv + up[i] * base - middle[i])
    heap.room(ring.length * 2 + 2)
    /** Puts corners there, and says what number each has. c: the paint of the triangles it leads. */
    const put = (q: P[], c: (i: number) => number[]) => {
      const { points, foot, colors } = heap
      return q.map(([u, v, h], n) => {
        const paint = c(n)
        const r = base + h
        const k = heap.many++
        for (let i = 0; i < 3; i++) {
          points[k * 3 + i] = o[i] + (e[i] - o[i]) * u + (s[i] - o[i]) * v + up[i] * r - middle[i] - spot[i]
          foot[k * 3 + i] = spot[i]
          colors[k * 3 + i] = paint[i]
        }
        return k
      })
    }
    const face = (...corners: number[]) => { for (const k of corners) heap.index[heap.named++] = k }
    const roofed = !big && ring.length === 4
    const eave = roofed ? own * 0.78 : own
    const low = put(ring.map(([u, v]): P => [u, v, -8]), (i) => {
      const p = ring[i]
      const q = ring[(i + 1) % ring.length]
      const [du, dv] = [q[0] - p[0], q[1] - p[1]]
      // light from the top left, in three tones
      const lit = (dv * -0.6 + -du * -0.8) / (Math.hypot(du, dv) || 1)
      return rgb(wall, shade, lit > 0.35 ? SUNNY : lit > -0.35 ? ASIDE : SHADY)
    })
    const walls = (top: number[]) => low.forEach((p, i) => { const j = (i + 1) % low.length; face(p, low[j], top[j], p, top[j], top[i]) })
    const edge = ring.map(([u, v]): P => [u, v, eave])
    if (!roofed) {
      const flat = ring.map(([u, v]) => new Vector2(u, v))
      const paint = rgb(cover, shade * 1.02, ROOF)
      const top = put(edge, () => paint)
      walls(top)
      for (const t of ShapeUtils.triangulateShape(flat, [])) face(...t.map((i) => top[i]))
      continue
    }
    const long = (i: number) => Math.hypot(ring[(i + 1) % 4][0] - ring[i][0], ring[(i + 1) % 4][1] - ring[i][1])
    const k = long(0) + long(2) < long(1) + long(3) ? 0 : 1 // the first of the short sides
    const q = [0, 1, 2, 3].map((i) => ring[(i + k) % 4])
    const top = eave + (Math.min(long(k), long(k + 2 > 3 ? k - 2 : k + 2)) * wide) / 2 * 0.42
    const end = (a: number[], b: number[], c: number[], d: number[]): P => { const [m, w] = [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2]]; return [m[0] + (w[0] - m[0]) * 0.12, m[1] + (w[1] - m[1]) * 0.12, top] }
    const ridge = [end(q[0], q[1], q[2], q[3]), end(q[2], q[3], q[0], q[1])]
    // one corner leads each side of the roof
    const sides = [0.95, 1.05, 0.95, 0.88].map((light) => rgb(cover, shade * light, ROOF))
    const top4 = put(edge, (i) => sides[(i + 4 - k) % 4])
    walls(top4)
    const [a, b] = put(ridge, () => sides[0])
    const c = [0, 1, 2, 3].map((i) => top4[(i + k) % 4])
    face(c[1], c[2], b, c[1], b, a, c[3], c[0], a, c[3], a, b, c[0], c[1], a, c[2], c[3], b)
  }
  const [blocks, small] = heaps.map((h) => (h.many ? h.done() : null))
  return { blocks, small, tall }
}
