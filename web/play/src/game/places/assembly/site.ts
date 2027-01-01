/** What stands on the shore in Antarctica whether anybody is there or not: bare rock, ice, crates, and the floor. Where everything is, is in rules/places/hall.ts. */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { ARRIVE, CRATES, crateSolids, DECK, gapAt, KEYS, WIDE } from '@/rules/places/hall'
import { made } from '@/engine/paint/finishes'
import type { Kit } from '@/scene/earth/landmarks'
import type { Corner, Solid } from '@/engine/paint/solid'

const { sin, cos, PI, floor } = Math
const paint = (c: string) => new T.Color(c)
const roll = (i: number, k = 1) => { const n = sin(i * 127.1 + k * 311.7) * 43758.5453; return n - floor(n) }
export const [PINE, PALE, RUST, SNOW, SHADE, ROCK, DUSK] = ['#d9a566', '#ecc78d', '#c9542f', '#f1f6fb', '#c3dbee', '#6f6a74', '#4f4b58']
/** The color of each of the three edges, for whoever would like more than a shape. */
export const EDGE = ['#e8b23a', '#2f8f8c', '#c9542f']
/** What an edge looks like, seen from the front with its foot at 0: half as wide as it is, and how deep it goes. */
export const tooth = (key: number, w = 0.75, d = 0.95): Point[] => KEYS[key] === 'square' ? [[-w, 0], [-w, d], [w, d], [w, 0]] : KEYS[key] === 'pointed' ? [[-w, 0], [0, d * 1.15], [w, 0]] : Array.from({ length: 11 }, (_, i): Point => { const a = PI - (i / 10) * PI; return [cos(a) * w, sin(a) * d] })

/** Something heavy with a few large faces: a boulder, or an island of ice. */
function lump(k: Kit, x: number, z: number, r: number, low: number, high: number, seed: number, faces: [top: string, light: string, dark: string], flat = 0.55) {
  const n = 7 + floor(roll(seed) * 3)
  const ring = (y: number, much: number, s: number): Corner[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2 + roll(seed, 5) * 6; const q = r * much * (0.78 + 0.4 * roll(seed + i, s)); return [x + cos(a) * q, y + (y > low + 0.01 ? (roll(seed + i, s + 3) - 0.5) * (high - low) * 0.22 : 0), z + sin(a) * q * (0.75 + 0.3 * roll(seed, 9))] })
  const rows = [ring(low, 1.05, 1), ring(low + (high - low) * 0.45, 0.98, 2), ring(high, flat, 3)]
  // one side of it is in the sun, and one isn't, and in between the pen has nothing to say
  k.loft(rows, (_, i) => paint(i % 3 === 0 ? faces[2] : i % 3 === 1 ? faces[1] : faces[0]))
  const top = rows[2]
  const mid = [0, 1, 2].map((c) => top.reduce((s, p) => s + p[c], 0) / n) as Corner
  k.s.triangles(top.flatMap((p, i) => [p, mid, top[(i + 1) % n]]), paint(faces[0]))
}
/** Snow that the wind has left behind something: steep on one side, and running out on the other. */
function drift(k: Kit, x: number, z: number, long: number, wide: number, high: number, turn: number) {
  const [c, s] = [cos(turn), sin(turn)]
  const at = (u: number, v: number, y: number): Corner => [x + u * c - v * s, y, z + u * s + v * c]
  const N = 9
  const row = (v: number, up: number) => Array.from({ length: N + 1 }, (_, i) => { const t = i / N; const b = sin(PI * t ** 0.6); return at((t - 0.3) * long, v * wide * b, 0.04 + up * high * b) })
  const [a, ridge, b] = [row(-0.42, 0), row(-0.12, 1), row(0.58, 0)]
  for (let i = 0; i < N; i++) { k.quad(a[i], a[i + 1], ridge[i + 1], ridge[i], paint(SHADE)); k.quad(ridge[i], ridge[i + 1], b[i + 1], b[i], paint(SNOW)) }
  k.s.line(...ridge.slice(1, -1))
}
export function crate(k: Kit, x: number, z: number, w: number, h: number, d: number, turn: number, low = 0, lid = true) {
  const wood = made('planks', PINE)
  k.box(x, z, w, d, low, low + h, wood, false, turn)
  const a = (turn * PI) / 180
  const at = (u: number, y: number, v: number): Corner => [x + u * cos(a) - v * sin(a), low + y, z + u * sin(a) + v * cos(a)]
  const [p, q] = [w / 2 + 0.07, d / 2 + 0.07]
  // battens around the edges, and one across each side
  for (const e of [-1, 1]) for (const f of [-1, 1]) { k.bar(at(e * p, 0, f * q), at(e * p, h + 0.06, f * q), 0.32, paint(PALE)); k.bar(at(-p, f > 0 ? h : 0.16, e * q), at(p, f > 0 ? h : 0.16, e * q), 0.3, paint(PALE)); k.bar(at(e * p, f > 0 ? h : 0.16, -q), at(e * p, f > 0 ? h : 0.16, q), 0.3, paint(PALE)) }
  for (const e of [-1, 1]) k.bar(at(-p, 0.3, e * q), at(p, h - 0.2, e * q), 0.22, paint(PALE))
  if (lid) k.quad(at(-p, h + 0.12, -q), at(p, h + 0.12, -q), at(p, h + 0.12, q), at(-p, h + 0.12, q), paint(SNOW), true)
}

const rim = (r: number, n = 48): Point[] => Array.from({ length: n }, (_, i) => [sin((i / n) * PI * 2) * r, cos((i / n) * PI * 2) * r])
/** What the wind keeps clean, so that no snow lies on it: the one bare patch, which is made up, and the floor, which was the first thing out of the crates. */
export function floorOf(s: Solid) {
  // the one bare patch, which is made up: dark rock that the wind keeps clean
  const patch: Point[] = Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * PI * 2; const r = 24 + 9 * roll(i, 3) + 5 * sin(a * 2 + 1); return [cos(a) * r, sin(a) * r] })
  s.flat(patch, () => 0.05, paint(ROCK))
  for (let i = 0; i < 26; i++) {
    const [a, r] = [roll(i, 11) * PI * 2, 17 + 13 * roll(i, 12)]
    const [x, z, w] = [cos(a) * r, sin(a) * r, 0.8 + 2.6 * roll(i, 13)]
    s.flat(Array.from({ length: 5 }, (_, n): Point => { const b = (n / 5) * PI * 2 + i; return [x + cos(b) * w * (0.7 + 0.5 * roll(i + n, 14)), z + sin(b) * w * 0.6] }), () => 0.07, paint(i % 3 ? DUSK : '#857f88'))
  }
  // ---------- the floor, which was the first thing out of the crates
  s.prism(rim(WIDE), 0, DECK, made('planks', PALE), paint(PINE))
  // a slot in it under each gap, with the edge that goes there
  for (let i = 0; i < 6; i++) {
    const { x, z, a } = gapAt(i)
    const at = (u: number, v: number): Point => [x + u * cos(a) + v * sin(a), z - u * sin(a) + v * cos(a)]
    const half = 6.4
    s.flat([at(-half, -0.5), at(half, -0.5), at(half, 0.3), at(-half, 0.3)], () => DECK + 0.02, paint('#5a4030'))
    s.flat(tooth(i % 3, 0.95, 1.25).map(([u, v]) => at(u, -0.45 - v)), () => DECK + 0.03, paint(EDGE[i % 3]))
    s.line(...[...tooth(i % 3, 0.95, 1.25), tooth(i % 3, 0.95, 1.25)[0]].map(([u, v]): Corner => { const [p, q] = at(u, -0.45 - v); return [p, DECK + 0.05, q] }))
  }
  // a step at every other gap
  for (const i of [0, 3]) { const { a } = gapAt(i); s.prism(([[-2.5, -0.8], [2.5, -0.8], [2.5, 0.8], [-2.5, 0.8]] as Point[]).map(([u, v]): Point => [sin(a) * (WIDE + 0.7) + u * cos(a), cos(a) * (WIDE + 0.7) + v]), 0, 0.26, paint(PINE)) }

}

export function site(k: Kit) {
  for (const [i, [x, z, r, h]] of ([[-33, -19, 5, 5.4], [-39, -25, 7, 9], [36, -18, 4, 3.4], [41, -24, 6.4, 6.6], [44, 12, 5, 4], [-44, 24, 6, 5], [31, 36, 3, 2.2], [-12, -33, 3.4, 2.6], [4, -36, 2.4, 1.6], [-30, 42, 3, 2.4]] as const).entries()) {
    lump(k, x, z, r, -0.6, h, i * 31 + 5, ['#8b8590', '#77717c', DUSK])
    lump(k, x - 0.2, z + 0.1, r * 0.56, h * 0.9, h * 1.05 + 0.3, i * 31 + 5, [SNOW, SNOW, SHADE], 0.7)
    k.solid(Array.from({ length: 8 }, (_, n): Point => [x + cos((n / 8) * PI * 2) * r * 0.92, z + sin((n / 8) * PI * 2) * r * 0.8]), 0, h)
    drift(k, x + r * 1.5, z - r * 0.2, r * 4.4, r * 1.5, h * 0.42, -0.33)
  }
  for (const [x, z, long, wide, high, turn] of [[30, 12, 26, 9, 2.4, -0.3], [-24, -17, 15, 10, 2.8, -0.2], [54, 40, 40, 13, 3, -0.25], [-60, 6, 44, 16, 3.4, -0.4], [-8, 52, 26, 8, 1.4, -0.3], [40, 66, 34, 10, 2, -0.2], [-46, 72, 50, 14, 3, -0.35], [14, -52, 40, 12, 1.8, -0.3], [-40, -56, 46, 15, 2.6, -0.25], [78, -14, 44, 14, 3, -0.3], [96, 74, 60, 20, 4, -0.3], [-104, 50, 66, 22, 5, -0.35]]) drift(k, x, z, long, wide, high, turn)

  // ice in the sea, and not one piece like the other
  const ICE: [string, string, string] = ['#f7fbff', '#dcecf8', '#9cc6e4']
  for (const [i, [x, z, r, h, flat]] of ([[-560, -1180, 150, 74, 0.86], [-250, -1900, 230, 110, 0.5], [330, -1500, 120, 60, 0.84], [700, -2200, 260, 128, 0.34], [1500, -1500, 210, 90, 0.86], [80, -2900, 330, 90, 0.9], [-1500, -2300, 300, 150, 0.4], [230, -860, 46, 24, 0.5], [-120, -760, 34, 15, 0.82], [560, -980, 60, 34, 0.3], [2300, -2500, 300, 120, 0.8]] as const).entries()) {
    lump(k, x, z, r, -34, h - 14, 900 + i * 17, ICE, flat)
    // where the waves have been at it
    lump(k, x, z, r * 1.06, -34, -9, 900 + i * 17, ['#8fd0e6', '#8fd0e6', '#5fb2d6'], 1.02)
  }

  k.solid(rim(WIDE), 0, DECK)
  // ---------- crates, some of them empty by now
  for (const [x, z, w, h, d, turn] of CRATES) crate(k, x, z, w, h, d, turn, x === 23.4 ? 4 : 0)
  for (const { outline, low, high } of crateSolids()) k.solid(outline, low, high)
  // a rack for the walls
  for (const z of [19, 6]) for (const e of [0, 1]) { k.box(-23.4 - 13.4 * e, z - 4.4, 0.4, 0.4, 0, 3.4, paint(PINE)); k.bar([-23, 0.5, z - 4.2 + 8.4 * e], [-37, 0.5, z - 4.2 + 8.4 * e], 0.36, paint(PALE)) }
  // the one that one comes out of: its lid is in set.ts
  const [ax, az] = ARRIVE.land
  const wood = made('planks', PINE)
  for (const [x, z, w, d] of [[ax - 4.6, az + 2, 0.3, 15], [ax + 4.6, az + 2, 0.3, 15], [ax, az + 9.5, 9.5, 0.3]]) k.box(x, z, w, d, 0, 9.4, wood, true)
  k.box(ax, az + 2, 9.6, 15.2, 9.4, 9.7, paint(SNOW)); k.box(ax, az + 2, 9.2, 15, -0.1, 0.12, wood)
  for (const e of [-1, 1]) for (const z of [az - 5.4, az + 2, az + 9.4]) k.bar([ax + e * 4.86, 0, z], [ax + e * 4.86, 9.5, z], 0.4, paint(PALE))
  for (const e of [-1, 1]) for (const y of [0.3, 9.2]) k.bar([ax + e * 4.86, y, az - 5.4], [ax + e * 4.86, y, az + 9.4], 0.36, paint(PALE))
  drift(k, ax - 8, az + 4, 20, 9, 3.4, -1.4); drift(k, ax + 9, az + 3, 24, 9, 4, -0.5)
  // a line of flags to the water, so that nobody walks into it in the dark
  for (let i = 0; i < 9; i++) { const [x, z] = [6 + i * 3 + 3 * sin(i), -44 - i * 32]; k.bar([x, -1, z], [x, 5, z], 0.14, paint(DUSK)); k.quad([x, 4.9, z], [x + 1.5, 4.7, z + 0.2], [x + 1.4, 3.9, z + 0.2], [x, 3.8, z], paint(EDGE[i % 3]), true) }
}
