/**
 * All the stars that are not on any list. The galaxy is cut into cubes, and how many stars there are in one, where, and of what sort, comes out
 * of its address and nothing else: the same for everybody and for good, and none of it is kept anywhere. The galaxies past ours come the same
 * way out of larger cubes, each with a shape of its own. internal/space/deep.go counts them just like this, and a test holds the two together.
 *
 * `x00abc12-7` is a star of ours: the cube, and which one in it. `x01nd5g70300abc12-7` is one somewhere else: the galaxy comes first, `x01nd5g703`.
 * Worlds and moons have their letters after that, like everywhere. Changing a number in here moves everybody's worlds.
 */
import { ANDROMEDA, BEYOND, EDGE } from './beyond'
import { HEART, LIGHT_YEAR, POLE, TO_MIDDLE } from './galaxy'
import type { V3 } from './planets'

const RAD = Math.PI / 180
const TURN = Math.PI * 2

// ---------- numbers that only look random ----------
const mul = Math.imul
const stir = (h: number, k: number) => {
  k = mul(k, 0xcc9e2d51)
  h ^= mul((k << 15) | (k >>> 17), 0x1b873593)
  return (mul((h << 13) | (h >>> 19), 5) + 0xe6546b64) | 0
}
const done = (h: number) => {
  h = mul(h ^ (h >>> 16), 0x85ebca6b)
  h = mul(h ^ (h >>> 13), 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}
const BIG = 2 ** 32
/** The nth number from 0 to 1 that belongs to a seed. */
const nth = (seed: number, n: number) => done((seed + mul(n, 0x9e3779b9)) | 0) / BIG
/** Like dice(), out of four numbers instead of one: with a single one there would only be four billion different stars. */
export function wide(a: number, b: number, c: number, d: number): () => number {
  const next = () => {
    const t = (a + b + d) | 0
    d = (d + 1) | 0
    a = b ^ (b >>> 9)
    b = (c + (c << 3)) | 0
    c = (((c << 21) | (c >>> 11)) + t) | 0
    return (t >>> 0) / BIG
  }
  for (let i = 0; i < 12; i++) next()
  return next
}

// ---------- where the stars of a galaxy are ----------
/** w: how much of all of it. Everything in light years from the middle, y up from the disc. */
export type Part = { w: number; /** How many of them are young, from 0 to 1. */ young: number } & (
  /** A heap, a and b wide and h high. bar: a share of it is drawn out along a, so far to both sides. */
  | { form: 'core'; at: V3; turn: number; a: number; b: number; h: number; bar?: [share: number, long: number] }
  | { form: 'arms'; from: number; to: number; pow: number; /** How much further out one is after a radian. */ wind: number; arms: [phase: number, share: number][]; loose: number; spread: number; thick: number }
  | { form: 'disc'; r: number; pow: number; thick: number }
  | { form: 'ring'; r: number; wide: number; thick: number }
)
/** How likely the sum of four dice is, as a hill from -1 to 1: what bell() in galaxy.ts rolls. */
const hill = (x: number) => {
  const t = Math.abs(x) * 2
  return t >= 2 ? 0 : 2 * (t < 1 ? 2 / 3 - t * t + (t * t * t) / 2 : (2 - t) ** 3 / 6)
}
/** And how much of it lies below. */
const below = (x: number) => {
  const t = x * 2
  if (t <= -2) return 0
  if (t >= 2) return 1
  const s = Math.abs(t)
  const up = s < 1 ? 0.5 + (2 * s) / 3 - s ** 3 / 3 + s ** 4 / 8 : 1 - (2 - s) ** 4 / 24
  return t < 0 ? 1 - up : up
}
/** What share of a galaxy's stars there is to a cubic light year at a spot. The young ones of them are left in `fresh`. */
let fresh = 0
export function thickness(parts: Part[], x: number, y: number, z: number) {
  const r = Math.max(1, Math.hypot(x, z))
  let all = 0
  fresh = 0
  for (const p of parts) {
    let d = 0
    if (p.form === 'core') {
      const [u, v] = [x - p.at[0], z - p.at[2]]
      const [c, s] = [Math.cos(p.turn), Math.sin(p.turn)]
      const [a, b] = [u * c + v * s, v * c - u * s]
      d = (hill(b / p.b) / p.b) * (hill((y - p.at[1]) / p.h) / p.h)
      if (d > 0) d *= p.bar ? ((1 - p.bar[0]) * hill(a / p.a)) / p.a + (p.bar[0] * (below((a + p.bar[1]) / p.a) - below((a - p.bar[1]) / p.a))) / (2 * p.bar[1]) : hill(a / p.a) / p.a
    } else {
      const up = hill(y / p.thick) / p.thick
      if (up <= 0) continue
      if (p.form === 'disc') {
        if (r < p.r) { const t = Math.max(0.02, r / p.r); d = (up * t ** (1 / p.pow - 1)) / p.pow / p.r / (TURN * t * p.r) }
      } else if (p.form === 'ring') d = (up * hill((r - p.r) / p.wide)) / p.wide / (TURN * r)
      else {
        const at = Math.atan2(z, x)
        for (const [phase, share] of p.arms) {
          const on = (((at - phase) % TURN) + TURN) % TURN
          for (let q = p.from * Math.exp(on * p.wind); q <= p.to; q *= Math.exp(TURN * p.wind)) {
            const wide = p.loose + q * p.spread
            const off = hill((r - q) / wide)
            if (off > 0) d += (((share * up * off) / wide) * (Math.max(1e-3, (q - p.from) / (p.to - p.from)) ** (1 / p.pow - 1) / p.pow / (p.to - p.from)) * q * p.wind) / r
          }
        }
      }
    }
    all += p.w * d
    fresh += p.w * d * p.young
  }
  return all
}
/** A spot in it, rolled so that they come out as thickness() has it. */
export function strew(parts: Part[], roll: () => number): { at: V3; young: boolean; cloud: boolean } {
  const bell = () => (roll() + roll() + roll() + roll() - 2) / 2
  let left = roll()
  const p = parts.find((o) => (left -= o.w) < 0) ?? parts[0]
  const young = roll() < p.young
  if (p.form === 'core') {
    const [a, b] = [bell() * p.a + (p.bar && roll() < p.bar[0] ? (roll() * 2 - 1) * p.bar[1] : 0), bell() * p.b]
    const [c, s] = [Math.cos(p.turn), Math.sin(p.turn)]
    return { at: [p.at[0] + a * c - b * s, p.at[1] + bell() * p.h, p.at[2] + a * s + b * c], young, cloud: young && roll() < 0.1 }
  }
  let [r, g] = [0, roll() * TURN]
  if (p.form === 'disc') r = p.r * roll() ** p.pow
  else if (p.form === 'ring') r = p.r + bell() * p.wide
  else {
    let k = roll()
    const [phase] = p.arms.find((o) => (k -= o[1]) < 0) ?? p.arms[0]
    const q = p.from + (p.to - p.from) * roll() ** p.pow
    g = phase + Math.log(q / p.from) / p.wind
    r = q + bell() * (p.loose + q * p.spread)
  }
  return { at: [Math.cos(g) * r, bell() * p.thick, Math.sin(g) * r], young, cloud: young && roll() < 0.1 }
}

// ---------- the galaxies ----------
export const SHAPES = {
  spiral: 'Arms wound around a small bright heart', barred: 'Two arms that start at the ends of a bar', egg: 'Old stars in a heap, and nothing new for ages', lens: 'A disc that ran out of arms',
  ring: 'Something went through the middle of it, and the ring is still there', ragged: 'Too small to have a shape, and doing well without one',
} as const
export type Shape = keyof typeof SHAPES
export type Galaxy = {
  /** Nothing for ours; `andromeda`, or its cube and which one in it. */
  key: string
  shape: Shape
  seed: [number, number]
  /** Its middle, in kilometers from the sun, and how it lies: x along it, y up from it. */
  at: V3; x: V3; y: V3; z: V3
  /** How far it goes out from its middle and up from its disc, in light years. */
  reach: number; high: number
  /** From 0 to 1: what its colors are made of. */
  tone: number
  /** About how many stars it has, before one counts. */
  stars: number
  parts: Part[]
  /** How long a side of its cubes is, and how many there are along x, y and z. */
  side: number; many: V3
}
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
/** No address has room for more cubes than that, nor for more stars in one. */
const [CUBES, MOST] = [7e10, 10_000]
function laid(g: Omit<Galaxy, 'many' | 'z' | 'side'>, side: number): Galaxy {
  const [n, h] = [2 * Math.ceil(g.reach / side), 2 * Math.ceil(g.high / side)]
  return { ...g, z: cross(g.x, g.y), side, many: [n, h, n] }
}
const BAR = 27 * RAD
/** Ours, as specks() in galaxy.ts draws it. */
const LIKE_OURS: Part[] = [
  ...[3524, 3109, 2430, 1529].map((h): Part => ({ form: 'core', w: 0.06, young: 0, at: [0, 0, 0], turn: BAR, a: 3380, b: 2600, h, bar: [0.55, 10_400] })),
  { form: 'arms', w: 0.58, young: 0.66, from: 9500, to: 50_500, pow: 1.25, wind: Math.tan(12.8 * RAD), arms: [[BAR, 1 / 3], [BAR + Math.PI, 1 / 3], [BAR + Math.PI / 2, 1 / 6], [BAR + Math.PI * 1.5, 1 / 6]], loose: 1500, spread: 0.05, thick: 420 },
  { form: 'disc', w: 0.18, young: 0, r: 52_000, pow: 0.5, thick: 900 },
]
export const HOME: Galaxy = laid({ key: '', shape: 'barred', seed: [9, 1877], tone: 0, at: HEART, x: TO_MIDDLE.map((v) => -v) as V3, y: POLE, reach: 54_600, high: 3600, stars: 1.2e11, parts: LIKE_OURS }, 16)
const NEXT: Galaxy = laid({ key: 'andromeda', shape: 'spiral', seed: [33, 224], tone: 0, at: BEYOND.find((b) => b.id === 'andromeda')!.at!, x: ANDROMEDA.long, y: ANDROMEDA.up, reach: 54_600, high: 3600, stars: 5e11, parts: LIKE_OURS }, 11)

/** Whether nobody has ever seen it: neither ours nor Andromeda. */
export const isFar = (g: Galaxy) => g !== HOME && g !== NEXT

/** Galaxies come in cubes of that many light years, as many along each side. The sun is in the middle of it all. */
export const [FIELD, FIELDS] = [2.5e7, 3720]
/** How far out there are any, in light years. */
export const LIMIT = (EDGE / LIGHT_YEAR) * 0.99
/** Most galaxies there can be in a cube, by the two letters there are for them. */
const FULL = 36 ** 2
const lattice = (i: number, j: number, k: number, s: number) => done(stir(stir(stir(s, i), j), k)) / BIG
const soft = (t: number) => t * t * (3 - 2 * t)
/** Hills and valleys from -1 to 1. */
function swell(x: number, y: number, z: number, s: number) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)]
  const [u, v, w] = [soft(x - i), soft(y - j), soft(z - k)]
  let n = 0
  for (let c = 0; c < 8; c++) n += lattice(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2), s) * (c & 1 ? u : 1 - u) * (c & 2 ? v : 1 - v) * (c & 4 ? w : 1 - w)
  return n * 2 - 1
}
/** How many galaxies belong into a cube. They hang on threads, where two folds meet, with knots along them; there are few on the folds and next to none in between. */
export function crowd(ix: number, iy: number, iz: number) {
  // turned a little, so that nothing runs along the cubes
  const [x, y, z] = [ix / 9, iy / 9, iz / 9]
  const [p, q, r] = [x * 0.8 + y * 0.36 + z * 0.48, y * 0.8 - x * 0.6, z * 0.8 - x * 0.64 + y * 0.18]
  const [a, b] = [swell(p, q, r, 71), swell(p, q, r, 72)]
  const sheet = Math.exp((-a * a) / 0.008)
  const thread = sheet * Math.exp((-b * b) / 0.008)
  return 4 + 120 * sheet + 1900 * thread * (0.3 + Math.max(0, swell(p * 2.3, q * 2.3, r * 2.3, 73)) ** 1.5)
}
type Heap = { a: number; b: number; count: number }
const heaps = new Map<number, Heap>()
/** What there is in one of those cubes. */
export function heapOf(ix: number, iy: number, iz: number): Heap | null {
  if (ix < 0 || iy < 0 || iz < 0 || ix >= FIELDS || iy >= FIELDS || iz >= FIELDS) return null
  const n = ix + FIELDS * (iz + FIELDS * iy)
  let h = heaps.get(n)
  if (!h) {
    const a = done(stir(stir(stir(stir(0x5eed, ix), iy), iz), 1))
    const b = done(stir(stir(stir(stir(0xf00d, ix), iy), iz), 2))
    h = { a, b, count: Math.min(FULL, Math.floor(crowd(ix, iy, iz) + nth(a, 77))) }
    if (heaps.size > 3000) heaps.clear()
    heaps.set(n, h)
  }
  return h
}
/** Around these nobody makes anything up: galaxies that are really there, in light years from the sun. */
export const TAKEN: [at: V3, r: number][] = [[[0, 0, 0], 1.2e7], ...BEYOND.filter((b) => b.at && !b.sky && Math.hypot(...b.at) > LIGHT_YEAR * 1e6).map((b): [V3, number] => [b.at!.map((v) => v / LIGHT_YEAR) as V3, 4e6])]
/** Where the nth galaxy of a cube is, in light years from the sun, and how it ranks: 0 is the greatest there is, 1 the least. */
export function galaxyAt(ix: number, iy: number, iz: number, n: number): { at: V3; rank: number } | null {
  const h = heapOf(ix, iy, iz)
  if (!h || n >= h.count) return null
  const s = done(stir(h.a, n))
  const at: V3 = [(ix - FIELDS / 2 + nth(s, 1)) * FIELD, (iy - FIELDS / 2 + nth(s, 2)) * FIELD, (iz - FIELDS / 2 + nth(s, 3)) * FIELD]
  if (Math.hypot(...at) > LIMIT) return null
  for (const [o, r] of TAKEN) if (Math.hypot(at[0] - o[0], at[1] - o[1], at[2] - o[2]) < r) return null
  return { at, rank: (n + nth(s, 4)) / h.count }
}
const toneOf = (h: Heap, n: number) => ((h.b + n * 7919) % 997) / 997
const b36 = (n: number, long: number) => n.toString(36).padStart(long, '0')
export const keyOf = (ix: number, iy: number, iz: number, n: number) => b36(ix + FIELDS * (iz + FIELDS * iy), 7) + b36(n, 2)

/** What it is made of, all of it 1 from its middle to its edge, and how high it is. */
function shaped(shape: Shape, roll: () => number): { parts: Part[]; high: number } {
  const core = (w: number, a: number, b: number, h: number, more: Partial<Extract<Part, { form: 'core' }>> = {}): Part => ({ form: 'core', w, young: 0, at: [0, 0, 0], turn: 0, a, b, h, ...more })
  const thin = 0.007 + roll() * 0.013
  if (shape === 'egg') {
    const [b, h] = [0.6 + roll() * 0.4, 0.45 + roll() * 0.5]
    return { parts: [[0.35, 1], [0.35, 0.5], [0.2, 0.24], [0.1, 0.12]].map(([w, k]) => core(w, k, k * b, k * h)), high: h }
  }
  if (shape === 'ragged') {
    const many = 4 + Math.floor(roll() * 5)
    const flat = 0.25 + roll() * 0.6
    const parts = Array.from({ length: many }, () => {
      const [a, b, far, way] = [0.2 + roll() * 0.3, 0.15 + roll() * 0.3, roll() * 0.5, roll() * TURN]
      return core(1 / many, a, b, 0.4 * flat, { young: 0.2 + roll() * 0.6, turn: roll() * 3, at: [Math.cos(way) * far, (roll() - 0.5) * flat, Math.sin(way) * far] })
    })
    return { parts, high: flat }
  }
  if (shape === 'lens') {
    const [fat, belt] = [0.2 + roll() * 0.25, roll() < 0.5]
    return { parts: [core(0.5, fat, fat * 0.9, fat * 0.7), { form: 'disc', w: belt ? 0.3 : 0.5, young: 0, r: 1, pow: 0.8, thick: thin * 2 }, ...(belt ? [{ form: 'ring', w: 0.2, young: 0.4, r: 0.7 + roll() * 0.2, wide: 0.08, thick: thin } as Part] : [])], high: fat * 0.7 }
  }
  if (shape === 'ring') {
    const [r, w] = [0.7 + roll() * 0.15, 0.07 + roll() * 0.08]
    const fat = 0.08 + roll() * 0.12
    return { parts: [core(0.22, fat, fat, fat * 0.7), { form: 'ring', w: 0.63, young: 0.8, r, wide: w, thick: thin * 1.5 }, { form: 'disc', w: 0.15, young: 0.1, r: r, pow: 0.7, thick: thin * 2 }], high: Math.max(0.05, fat * 0.7) }
  }
  const barred = shape === 'barred'
  const [fat, share] = [0.07 + roll() * 0.1, 0.12 + roll() * 0.2]
  const long = 0.14 + roll() * 0.18
  const from = barred ? long : 0.08 + roll() * 0.12
  const many = barred ? (roll() < 0.7 ? 2 : 4) : 2 + Math.floor(roll() * 5)
  const weight = Array.from({ length: many }, () => 0.5 + roll())
  const sum = weight.reduce((n, v) => n + v, 0)
  const wind = Math.tan((barred ? 9 + roll() * 12 : 7 + roll() * 20) * RAD)
  const spread = 0.03 + roll() * 0.07
  return {
    parts: [
      core(share, fat, fat * 0.75, fat * 0.6, barred ? { bar: [0.6, long] } : {}),
      { form: 'arms', w: 0.82 - share, young: 0.4 + roll() * 0.4, from, to: 0.97 / (1 + spread), pow: 1.1 + roll() * 0.4, wind, arms: weight.map((v, i) => [(i / many) * TURN, v / sum]), loose: 0.03, spread, thick: thin },
      { form: 'disc', w: 0.18, young: 0, r: 1, pow: 0.6, thick: thin * 2 },
    ],
    high: Math.max(thin * 2, fat * 0.6),
  }
}
const grown = (p: Part, k: number): Part => {
  if (p.form === 'core') return { ...p, at: p.at.map((v) => v * k) as V3, a: p.a * k, b: p.b * k, h: p.h * k, ...(p.bar && { bar: [p.bar[0], p.bar[1] * k] as [number, number] }) }
  if (p.form === 'arms') return { ...p, from: p.from * k, to: p.to * k, loose: p.loose * k, thick: p.thick * k }
  if (p.form === 'disc') return { ...p, r: p.r * k, thick: p.thick * k }
  return { ...p, r: p.r * k, wide: p.wide * k, thick: p.thick * k }
}
const known = new Map<string, Galaxy>()
/** A galaxy by its key, if there is one. */
export function galaxyOf(key: string): Galaxy | null {
  if (!key) return HOME
  if (key === 'andromeda') return NEXT
  const old = known.get(key)
  if (old) return old
  if (!/^[0-9a-z]{9}$/.test(key)) return null
  const [cube, n] = [parseInt(key.slice(0, 7), 36), parseInt(key.slice(7), 36)]
  const [ix, iz, iy] = [cube % FIELDS, Math.floor(cube / FIELDS) % FIELDS, Math.floor(cube / FIELDS / FIELDS)]
  const spot = galaxyAt(ix, iy, iz, n)
  if (!spot) return null
  const h = heapOf(ix, iy, iz)!
  const roll = wide(h.a, h.b, n, 0x6a1a)
  const { rank } = spot
  // the great ones in a crowd are old and round. Most of all there are is small and ragged
  const p = roll()
  const packed = h.count > 120
  const shape: Shape = rank < 0.06 ? (p < (packed ? 0.7 : 0.3) ? 'egg' : p < 0.8 ? 'spiral' : 'barred') : rank < 0.35 ? (p < 0.36 ? 'spiral' : p < 0.64 ? 'barred' : p < (packed ? 0.86 : 0.76) ? 'lens' : p < 0.9 ? 'egg' : 'ring') : p < 0.72 ? 'ragged' : p < 0.9 ? 'egg' : 'spiral'
  const size = roll()
  const [stars, reach] = rank < 0.06 ? [2.5e11 * 10 ** size, 60_000 + 110_000 * size] : rank < 0.35 ? [1.5e10 * 20 ** size, 22_000 + 45_000 * size] : [1e8 * 60 ** size, 2500 + 8000 * size]
  const { parts, high } = shaped(shape, roll)
  const all = parts.map((o) => grown(o, reach))
  // any way up
  const [u, v] = [roll() * 2 - 1, roll() * TURN]
  const flat = Math.sqrt(1 - u * u)
  const y: V3 = [flat * Math.cos(v), u, flat * Math.sin(v)]
  const w = roll() * TURN
  const e: V3 = Math.abs(u) < 0.9 ? [0, 1, 0] : [1, 0, 0]
  const c = cross(e, y)
  const long = Math.hypot(...c)
  const s = c.map((o) => o / long) as V3
  const t = cross(y, s)
  const x = s.map((o, i) => o * Math.cos(w) + t[i] * Math.sin(w)) as V3
  // as small as the cubes get before there are too many of them; larger ones only where stars are few
  const least = Math.cbrt((8 * reach * reach * high * reach) / CUBES)
  const side = Math.ceil(Math.max(least, Math.min(16, Math.cbrt(7000 / (stars * thickness(all, 2, 0, 0))))) * 2) / 2
  const g = laid({ key, shape, seed: [done(stir(h.a, n + 5000)), done(stir(h.b, n + 5000))], tone: toneOf(h, n), at: spot.at.map((o) => o * LIGHT_YEAR) as V3, x, y, reach, high: high * reach, stars, parts: all }, side)
  if (known.size > 400) known.clear()
  known.set(key, g)
  return g
}
/** From light years about the middle of a galaxy to kilometers from the sun, and back. */
export const outOf = (g: Galaxy, [x, y, z]: V3): V3 => [0, 1, 2].map((i) => g.at[i] + (g.x[i] * x + g.y[i] * y + g.z[i] * z) * LIGHT_YEAR) as V3
export function into(g: Galaxy, at: V3, way = false): V3 {
  const r = at.map((v, i) => (way ? v : (v - g.at[i]) / LIGHT_YEAR))
  const on = (a: V3) => r[0] * a[0] + r[1] * a[1] + r[2] * a[2]
  return [on(g.x), on(g.y), on(g.z)]
}

// ---------- the stars in them ----------
/** Around the sun every star is known, and so are these: nothing is made up next to them. In light years, as they lie in our galaxy. */
export const QUIET: [at: V3, r: number][] = [[into(HOME, [0, 0, 0]), 20], ...BEYOND.filter((b) => b.star && b.at).map((b): [V3, number] => [into(HOME, b.at!), 2.5]), [[0, 0, 0], 3]]
export type Cube = { g: Galaxy; ix: number; iy: number; iz: number; a: number; b: number; count: number; /** How many of them are young. */ young: number; /** Something real is close. */ shy: boolean }
/** A cube of a galaxy, or nothing outside of it. */
export function cubeOf(g: Galaxy, ix: number, iy: number, iz: number): Cube | null {
  const { side, many: [nx, ny, nz] } = g
  if (ix < 0 || iy < 0 || iz < 0 || ix >= nx || iy >= ny || iz >= nz) return null
  const [x, y, z] = [(ix + 0.5 - nx / 2) * side, (iy + 0.5 - ny / 2) * side, (iz + 0.5 - nz / 2) * side]
  const there = g.stars * side ** 3 * thickness(g.parts, x, y, z)
  if (there <= 0) return null
  const young = fresh / (there / g.stars / side ** 3)
  const a = done(stir(stir(stir(stir(g.seed[0], ix), iy), iz), 1))
  const count = Math.min(MOST, Math.floor(there + nth(a, 77)))
  if (!count) return null
  return { g, ix, iy, iz, a, b: done(stir(stir(stir(stir(g.seed[1], ix), iy), iz), 2)), count, young, shy: g === HOME && QUIET.some(([o, r]) => Math.hypot(x - o[0], y - o[1], z - o[2]) < r + side) }
}
/** Where a star of a cube is, in light years about the middle of its galaxy, and how it ranks: from 0 for the brightest to 1. False where there is none. */
export const spot = { x: 0, y: 0, z: 0, rank: 0 }
export function starIn(c: Cube, n: number): boolean {
  if (n >= c.count) return false
  const s = done(stir(c.a, n))
  const { side, many } = c.g
  spot.x = (c.ix - many[0] / 2 + nth(s, 1)) * side
  spot.y = (c.iy - many[1] / 2 + nth(s, 2)) * side
  spot.z = (c.iz - many[2] / 2 + nth(s, 3)) * side
  spot.rank = (n + nth(s, 4)) / c.count
  return !c.shy || !QUIET.some(([o, r]) => Math.hypot(spot.x - o[0], spot.y - o[1], spot.z - o[2]) < r)
}
/** The numbers that everything else about it is rolled with. */
export const rollOf = (c: Cube, n: number) => wide(c.a, c.b, stir(c.g.seed[0], n), c.g.seed[1])
export const SORTS = ['blue', 'giant', 'white', 'yellow', 'orange', 'red', 'dwarf', 'ember'] as const
export type SortId = (typeof SORTS)[number]
/** What sort of star that is, by its rank: in shares as they are counted around home, with more blue ones where stars are born. */
export function sortOf(rank: number, young: number): SortId {
  const blue = 0.0002 + 0.004 * young
  return rank < blue ? 'blue' : rank < blue + 0.004 ? 'giant' : rank < blue + 0.01 + 0.012 * young ? 'white' : rank < 0.08 ? 'yellow' : rank < 0.21 ? 'orange' : rank < 0.88 ? 'red' : rank < 0.94 ? 'dwarf' : 'ember'
}
export type DeepId = `x${string}-${number}`
export const nameIn = (c: Cube, n: number): DeepId => `x${c.g.key}${b36(c.ix + c.g.many[0] * (c.iz + c.g.many[2] * c.iy), 7)}-${n}`
const FORM = /^x([0-9a-z]{9})?([0-9a-z]{7})-(0|[1-9]\d{0,3})(?:[b-h]1?)?$/
/** The star that an id is about, or the world of one. Only what is really there: a cube outside of its galaxy or a number past the last one is nothing. */
export function deepOf(id: string): { cube: Cube; n: number } | null {
  const m = FORM.exec(id)
  const g = m && galaxyOf(m[1] ?? '')
  if (!g) return null
  const at = parseInt(m[2], 36)
  const [nx, , nz] = g.many
  const cube = cubeOf(g, at % nx, Math.floor(at / nx / nz), Math.floor(at / nx) % nz)
  return cube && starIn(cube, +m[3]) ? { cube, n: +m[3] } : null
}
/** The key of a galaxy, from an id that is about all of it. */
export const wholeOf = (id: string) => (/^x[0-9a-z]{9}$/.test(id) && id !== 'xandromeda' ? galaxyOf(id.slice(1)) : null)

// ---------- what one sees of them ----------
/** How far one sees the brightest stars, in light years, and about how many at once. */
export const [SIGHT, SHOWN] = [220, 22_000]
/** How far one sees the least of them from a spot. It is less where they stand close, or there would be nothing but stars. */
export const dimAt = (g: Galaxy, [x, y, z]: V3) => Math.min(45, Math.sqrt(SHOWN / (4 * Math.PI * SIGHT * Math.max(1e-7, g.stars * thickness(g.parts, x, y, z)))))
/** And one of that rank. */
export const seenFrom = (rank: number, dim: number, most = SIGHT) => Math.min(most, dim / Math.sqrt(rank))
/** How many light years a spot is from a cube, along one side. */
const gap = (at: number, i: number, many: number, side: number) => Math.max(0, (i - many / 2) * side - at, at - (i + 1 - many / 2) * side)

export type Near = { cube: Cube; n: number; at: V3; far: number; rank: number }
/** Goes over the stars that are at most so far away. */
function within(g: Galaxy, p: V3, r: number, tell: (cube: Cube, n: number, far: number) => void) {
  const { side, many } = g
  const [from, to] = [p.map((v, i) => Math.max(0, Math.floor((v - r) / side + many[i] / 2))), p.map((v, i) => Math.min(many[i] - 1, Math.floor((v + r) / side + many[i] / 2)))]
  for (let iy = from[1]; iy <= to[1]; iy++) for (let iz = from[2]; iz <= to[2]; iz++) for (let ix = from[0]; ix <= to[0]; ix++) {
    if (Math.hypot(gap(p[0], ix, many[0], side), gap(p[1], iy, many[1], side), gap(p[2], iz, many[2], side)) > r) continue
    const cube = cubeOf(g, ix, iy, iz)
    const x = (ix - many[0] / 2) * side - p[0]
    if (cube) for (let n = 0; n < cube.count; n++) {
      // in the heart there are thousands to a cube, and most of them are out of it by their first number
      if (Math.abs(x + nth(done(stir(cube.a, n)), 1) * side) > r || !starIn(cube, n)) continue
      const far = Math.hypot(spot.x - p[0], spot.y - p[1], spot.z - p[2])
      if (far <= r) tell(cube, n, far)
    }
  }
}
/** The closest stars to a spot, given in light years about the middle of a galaxy. Nothing past some way out, where one is not among stars any more. */
export function deepAround(g: Galaxy, p: V3, many: number, most = 60): Near[] {
  const about = Math.cbrt((many * 3) / (4 * Math.PI * Math.max(1e-9, g.stars * thickness(g.parts, ...p))))
  for (let r = Math.min(most, about * (many < 5 ? 2 : 1.4)); ; r = Math.min(most, r * 1.8)) {
    const all: Near[] = []
    within(g, p, r, (cube, n, far) => void all.push({ cube, n, far, at: [spot.x, spot.y, spot.z], rank: spot.rank }))
    if (all.length >= many || r >= most) return all.sort((a, b) => a.far - b.far).slice(0, many)
  }
}
/** The cubes that a look goes through, and those right next to them. at: from the middle of all cubes. */
function through(p: V3, way: V3, side: number, many: V3, reach: number, wide: number, tell: (ix: number, iy: number, iz: number, close: number) => void) {
  const half = side * 0.87
  // layer by layer along the way it mostly goes
  const d = way.map(Math.abs).reduce((a, v, i, all) => (v > all[a] ? i : a), 0)
  const [e, f] = [(d + 1) % 3, (d + 2) % 3]
  const mid = p.map((v, i) => Math.floor(v / side + many[i] / 2))
  const last = Math.ceil(reach / side) + 1
  const c = [0, 0, 0]
  for (let s = -1; s <= last; s++) {
    c[d] = mid[d] + s * Math.sign(way[d])
    const t = Math.max(0, ((c[d] + 0.5 - many[d] / 2) * side - p[d]) / way[d])
    if (t > reach + side * 2) break
    const w = Math.ceil((half + t * wide) / side / Math.abs(way[d])) + 1
    const [u, v] = [e, f].map((i) => Math.floor((p[i] + way[i] * t) / side + many[i] / 2))
    for (c[e] = u - w; c[e] <= u + w; c[e]++) for (c[f] = v - w; c[f] <= v + w; c[f]++) {
      const [x, y, z] = [(c[0] + 0.5 - many[0] / 2) * side - p[0], (c[1] + 0.5 - many[1] / 2) * side - p[1], (c[2] + 0.5 - many[2] / 2) * side - p[2]]
      const along = x * way[0] + y * way[1] + z * way[2]
      const all = x * x + y * y + z * z
      if (along < -half || along > reach + half || all - along * along > (half + Math.max(0, along + half) * wide) ** 2) continue
      tell(c[0], c[1], c[2], Math.max(0, Math.sqrt(all) - half))
    }
  }
}
/** The star that is seen in some way from a spot, all in the frame of its galaxy: way is one long. cost: how little it is what somebody means, from 0 on. */
export function deepSighted(g: Galaxy, p: V3, way: V3, wide: number): { id: DeepId; cost: number } | null {
  const { side, many } = g
  if (Math.hypot(p[0], p[2]) > g.reach + SIGHT || Math.abs(p[1]) > g.high + SIGHT) return null
  const dim = dimAt(g, p)
  let [best, least] = [null as DeepId | null, Infinity]
  through(p, way, side, many, SIGHT, wide, (ix, iy, iz, close) => {
    const cube = cubeOf(g, ix, iy, iz)
    if (!cube) return
    const last = close > dim ? Math.ceil(cube.count * (dim / close) ** 2) : cube.count
    for (let n = 0; n < last; n++) {
      if (!starIn(cube, n)) continue
      const [u, v, w] = [spot.x - p[0], spot.y - p[1], spot.z - p[2]]
      const t = u * way[0] + v * way[1] + w * way[2]
      if (t < 0.02) continue
      const far = Math.hypot(u, v, w)
      const off = Math.sqrt(Math.max(0, far * far - t * t)) / t
      const most = seenFrom(spot.rank, dim)
      if (off > wide || far > most) continue
      const cost = off / wide + 0.15 + (0.5 * far) / most
      if (cost < least) [best, least] = [nameIn(cube, n), cost]
    }
  })
  return best && { id: best as DeepId, cost: least }
}

/** How far one sees the greatest galaxies, in light years, and about how many at once. */
export const [WEB, SMUDGES] = [8e8, 14_000]
/** How far one sees the least of them, by how many there are to a cubic light year on the whole. */
export const WEB_DIM = Math.sqrt(SMUDGES / (4 * Math.PI * WEB * (40 / FIELD ** 3)))
const nearCubes = (p: V3, r: number, tell: (ix: number, iy: number, iz: number, count: number) => void) => {
  const cell = p.map((v) => v / FIELD + FIELDS / 2)
  const k = r / FIELD
  for (let iy = Math.floor(cell[1] - k); iy <= cell[1] + k; iy++) for (let iz = Math.floor(cell[2] - k); iz <= cell[2] + k; iz++) for (let ix = Math.floor(cell[0] - k); ix <= cell[0] + k; ix++) { const h = heapOf(ix, iy, iz); if (h) tell(ix, iy, iz, h.count) }
}
export type Whole = { key: string; at: V3; far: number; rank: number }
/** The closest galaxies to a spot, in light years from the sun, that are at most so far away. */
export function galaxiesAround(p: V3, many: number, r = FIELD * 0.6): Whole[] {
  const all: Whole[] = []
  nearCubes(p, r, (ix, iy, iz, count) => {
    for (let n = 0; n < count; n++) {
      const g = galaxyAt(ix, iy, iz, n)
      const far = g && Math.hypot(g.at[0] - p[0], g.at[1] - p[1], g.at[2] - p[2])
      if (g && far! <= r) all.push({ key: keyOf(ix, iy, iz, n), at: g.at, far: far!, rank: g.rank })
    }
  })
  return all.sort((a, b) => a.far - b.far).slice(0, many)
}
/** The galaxy that is seen in some way. */
export function galaxySighted(p: V3, way: V3, wide: number): { key: string; cost: number } | null {
  let [best, least] = [null as string | null, Infinity]
  through(p, way, FIELD, [FIELDS, FIELDS, FIELDS], WEB, wide, (ix, iy, iz, close) => {
    const h = heapOf(ix, iy, iz)
    if (!h) return
    const last = close > WEB_DIM ? Math.ceil(h.count * (WEB_DIM / close) ** 2) : h.count
    for (let n = 0; n < last; n++) {
      const g = galaxyAt(ix, iy, iz, n)
      if (!g) continue
      const [u, v, w] = [g.at[0] - p[0], g.at[1] - p[1], g.at[2] - p[2]]
      const t = u * way[0] + v * way[1] + w * way[2]
      const far = Math.hypot(u, v, w)
      const most = seenFrom(g.rank, WEB_DIM, WEB)
      if (t <= 0 || far > most) continue
      const off = Math.sqrt(Math.max(0, far * far - t * t)) / t
      if (off > wide) continue
      const cost = off / wide + (0.5 * far) / most
      if (cost < least) [best, least] = [keyOf(ix, iy, iz, n), cost]
    }
  })
  return best ? { key: best, cost: least } : null
}
/** The galaxy that a spot is in, given in kilometers from the sun, or close enough to for its stars to be somewhere to go. */
export function galaxyHere(at: V3): Galaxy | null {
  const p = at.map((v) => v / LIGHT_YEAR) as V3
  for (const g of [HOME, NEXT]) if (Math.hypot(at[0] - g.at[0], at[1] - g.at[1], at[2] - g.at[2]) < 4e5 * LIGHT_YEAR) return g
  if (Math.hypot(...p) < 1e7) return null
  const near = galaxiesAround(p, 1, 6e5)[0]
  const g = near && galaxyOf(near.key)
  return g && near.far < g.reach * 6 ? g : null
}

/**
 * Goes through everything there is to see from a spot, a little at a time so that no picture has to wait for it. What it finds goes into
 * `at` (from that spot on, x y z), `rank` and `look`, which are made once and used again.
 */
export type Sift = { most: number; at: Float32Array; rank: Float32Array; look: Float32Array; many: number; from: V3; dim: number; slack: number; done: boolean; step: (until: number) => boolean }
export function sift(most: number, kind: 'stars' | 'galaxies') {
  const s = { most, at: new Float32Array(most * 3), rank: new Float32Array(most), look: new Float32Array(most), many: 0, from: [0, 0, 0] as V3, dim: 1, slack: 1, done: true }
  let g: Galaxy = HOME
  let [ix, iy, iz] = [0, 0, 0]
  let [low, high] = [[0, 0, 0], [0, 0, 0]]
  const [side, sides, reach] = kind === 'stars' ? [() => g.side, () => g.many, SIGHT] : [() => FIELD, () => [FIELDS, FIELDS, FIELDS] as V3, WEB]
  const put = (x: number, y: number, z: number, rank: number, look: number) => {
    const [u, v, w] = [x - s.from[0], y - s.from[1], z - s.from[2]]
    if (s.many >= most || Math.hypot(u, v, w) > seenFrom(rank, s.dim, reach) + s.slack) return
    s.at[s.many * 3] = u
    s.at[s.many * 3 + 1] = v
    s.at[s.many * 3 + 2] = w
    s.rank[s.many] = rank
    s.look[s.many++] = look
  }
  function look() {
    const [a, n] = [side(), sides()]
    const close = Math.hypot(gap(s.from[0], ix, n[0], a), gap(s.from[1], iy, n[1], a), gap(s.from[2], iz, n[2], a)) - s.slack
    if (close > reach) return
    const share = close > s.dim ? (s.dim / close) ** 2 : 1
    if (kind === 'stars') {
      const c = cubeOf(g, ix, iy, iz)
      if (c) for (let i = 0, last = Math.ceil(c.count * share); i < last; i++) if (starIn(c, i)) put(spot.x, spot.y, spot.z, spot.rank, SORTS.indexOf(sortOf(spot.rank, c.young)))
      return
    }
    const h = heapOf(ix, iy, iz)
    if (h) for (let i = 0, last = Math.min(h.count, Math.ceil(h.count * share)); i < last; i++) { const o = galaxyAt(ix, iy, iz, i); if (o) put(...o.at, o.rank, toneOf(h, i)) }
  }
  return Object.assign(s, {
    /** Begins anew. from: in light years, about the middle of the galaxy, or from the sun where it is about galaxies. dim: how far off the least of them is seen. slack: how far somebody may get from there before something is missing. */
    begin(from: V3, dim: number, slack: number, of: Galaxy = HOME) {
      Object.assign(s, { from, dim, slack, many: 0, done: false })
      g = of
      const [a, n] = [side(), sides()]
      low = from.map((v, i) => Math.max(0, Math.floor((v - reach - slack) / a + n[i] / 2)))
      high = from.map((v, i) => Math.min(n[i] - 1, Math.floor((v + reach + slack) / a + n[i] / 2)))
      ;[ix, iy, iz] = low
      if (low.some((v, i) => v > high[i])) s.done = true
    },
    /** Goes on until some moment. True once that was all. */
    step(until: number) {
      while (!s.done) {
        for (let i = 0; i < 24 && !s.done; i++) {
          look()
          if (++ix > high[0]) { ix = low[0]; if (++iz > high[2]) { iz = low[2]; if (++iy > high[1]) s.done = true } }
        }
        if (performance.now() > until) break
      }
      return s.done
    },
  })
}
/** Stars all over a galaxy, brighter ones first in their cubes, for drawing it from afar: every one of them can be flown to. */
export function* strewn(g: Galaxy, many: number): Generator<{ id: DeepId; at: V3; young: boolean; rank: number; sort: SortId } | null> {
  const roll = wide(g.seed[0], g.seed[1], many, 41)
  for (let i = 0; i < many; i++) {
    const { at } = strew(g.parts, roll)
    const c = cubeOf(g, ...(at.map((v, k) => Math.floor(v / g.side + g.many[k] / 2)) as V3))
    const n = Math.floor(roll() ** 3 * Math.min(c?.count ?? 0, 40))
    yield c && starIn(c, n) ? { id: nameIn(c, n), at: [spot.x, spot.y, spot.z], young: fresh > 0 && c.young > 0.3, rank: spot.rank, sort: sortOf(spot.rank, c.young) } : null
  }
}
