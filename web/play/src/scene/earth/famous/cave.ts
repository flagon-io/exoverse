/** The towers of limestone on Sulawesi, the field under water that they stand in, and the way up to the mouth of the cave. All of its numbers are in rules/places/cave.ts, and what is inside in cave-in.ts. */
import * as T from 'three'
import { BUND, BUNDS, CAVE, caveSolids, drift, FIELD, LADDERS, LEDGES, MAIN, MOUTH, mouthAt, onTower, PATH, PIT, PLOTS, rungs, type Tower, TOWERS, WATER } from '@/rules/places/cave'
import type { Point } from '@/rules/home/plan'
import type { Kit } from '@/scene/earth/landmarks'
import type { Corner, Solid } from '@/engine/paint/solid'
import { facing, lay, type Skin } from './carve'

const { sin, cos, PI, abs, hypot, max, floor } = Math
const paint = (c: string) => new T.Color(c)
const dot = (n: number) => { const v = sin(n * 127.1) * 43758.5453; return v - floor(v) }
const [GRAY, PALE, COOL, STAIN, OCHRE, MOSS] = ['#adaea7', '#b9b8ae', '#92958f', '#71746f', '#b3977a', '#7f9560'].map(paint)
const LEAVES = ['#3f7a45', '#4d8a48', '#2f6a45', '#65994c', '#3a7350'].map(paint)
const [MUD, EARTH, GRASS, PALM] = ['#8a7354', '#a08a63', '#7da24e', '#8a6d4c'].map(paint)

/** The rock of a tower, from the ground to the forest. fine: with the mouth cut out of it. */
function rock(s: Solid, t: Tower, wide: number, high: number, fine: boolean) {
  const main = t === MAIN && fine
  // closer together in front, where people get near
  const angle = (i: number) => { const a = (i / wide) * 2 * PI - PI; return a - (main ? 0.62 : 0.35) * sin(a) }
  const [at, way]: Corner[][] = [[], []]
  for (let j = 0; j <= high; j++) for (let i = 0; i <= wide; i++) {
    const a = angle(i % wide === 0 ? 0 : i)
    const y = j === 0 ? -3 : t.high * 0.985 * (j / high) ** 0.92
    at.push(onTower(t, a, y))
  }
  for (const [n] of at.entries()) way.push(facing((x, y, z) => { const [u, w] = [x - t.x, z - t.z]; const p = onTower(t, Math.atan2(u, w), y); return hypot(u, w) - hypot(p[0] - t.x, p[2] - t.z) }, at[n], 2.5))
  const skin: Skin = { wide, high, at, way }
  // rain runs down in the same places for ever, and leaves dark stripes; under what leans over it is dry, and the color of rust
  const run = ([x, y, z]: Corner) => { const a = Math.atan2(x - t.x, z - t.z); return 0.75 * drift(a * 13 + t.seed * 3, y / 120 + t.seed) + 0.45 * drift(a * 31, y / 60) + 0.25 * drift(a * 6, y / 24) }
  lay(s, skin, (i, j, [x, , z], tone, kind) => {
    if (kind) return null
    if (way[j * (wide + 1) + i][1] > 0.62 && at[j * (wide + 1) + i][1] > t.high * 0.86) return MOSS
    const dry = drift(Math.atan2(x - t.x, z - t.z) * 2.3 + t.seed * 5, 3) > 0.25
    return tone === 0 ? t.seed % 2 ? GRAY : PALE : tone === 1 ? dry ? OCHRE : COOL : STAIN
  }, (p) => p, null, (n) => { const [x, y, z] = at[n]; const r = run(at[n]); return [0.24 - r, 0.52 - r, main && z > -264 && abs(x) < 70 ? mouthAt(x, y) : 9] })
  if (!fine) return
  // cracks from the top down
  for (let n = 0; n < (main ? 26 : 13); n++) {
    const a = dot(n * 3.1 + t.seed) * 2 * PI
    const y0 = t.high * (0.3 + 0.6 * dot(n * 7.7 + t.seed))
    const line = Array.from({ length: 7 }, (_, i): Corner => { const y = y0 - i * (5 + 7 * dot(n)); const p = onTower(t, a + 0.012 * drift(i * 1.7, n) * 3, y); const [u, w] = [p[0] - t.x, p[2] - t.z]; const l = hypot(u, w); return [p[0] + (u / l) * 0.8, y, p[2] + (w / l) * 0.8] })
    // none of them goes on under the mouth
    const end = line.findIndex((p) => p[1] < 1 || (main && mouthAt(p[0], p[1]) < 3 && p[2] > -262))
    const some = end < 0 ? line : line.slice(0, end)
    if (some.length > 2) s.line(...some)
  }
}
/** A lump of leaves. */
const bush = (s: Solid, x: number, y: number, z: number, r: number, n: number, detail = 0) => s.add(new T.IcosahedronGeometry(r, detail).scale(1, 0.72, 1).rotateY(n * 1.7).translate(x, y, z), LEAVES[floor(dot(n * 5.3) * LEAVES.length)], detail ? 50 : 60)
/** The forest on top, and what holds on to the ledges. */
function forest(s: Solid, t: Tower, fine: boolean) {
  const many = Math.round((t.a + t.b) / (fine ? 2.4 : 6))
  // a crown that hangs over the edge, and what stands behind it
  for (let i = 0; i < many * 1.4; i++) {
    const rim = i < many
    const a = rim ? (i / many) * 2 * PI + 0.05 * dot(i) : i * 2.39996
    const r = rim ? 0.93 + 0.1 * dot(i * 3.3) : 0.75 * Math.sqrt(dot(i * 5.1))
    const edge = onTower(t, a, t.high * 0.95)
    const size = (fine ? 10 : 15) * (0.7 + 0.75 * dot(i + t.seed))
    bush(s, t.x + (edge[0] - t.x) * r, t.high * (rim ? 0.955 : 1) + size * (rim ? 0.15 + 0.4 * dot(i * 2.2) : 0.7), t.z + (edge[2] - t.z) * r, size, i + t.seed, fine && i % 5 === 0 && cos(a) > 0 ? 1 : 0)
  }
  if (!fine) return
  for (let i = 0; i < many * 0.95; i++) {
    const a = dot(i * 3.7 + t.seed) * 2 * PI
    // nobody gets to see their backs, where the hill is
    if (cos(a) < -0.35) continue
    const y = t.high * (0.1 + 0.84 * dot(i * 9.2 + t.seed) ** 0.7)
    const p = onTower(t, a, y)
    if (t === MAIN && p[2] > -262 && abs(p[0]) < 72 && y < 100) continue
    // most of them have grown down from where they began
    const r = 2.6 + 5 * dot(i * 1.9)
    for (let n = 0; n < 1 + floor(dot(i * 2.9) * 3); n++) { const q = onTower(t, a + 0.015 * drift(n * 2, i), y - n * r * 1.15); bush(s, q[0], q[1], q[2], r * (1 - n * 0.2), i * 7 + n + t.seed) }
  }
  for (let i = 0; i < 5; i++) { const a = dot(i * 6.1 + t.seed) * 6.3; const p = onTower(t, a, t.high * 0.95); palm(s, t.x + (p[0] - t.x) * 0.86, t.high, t.z + (p[2] - t.z) * 0.86, 24 + 12 * dot(i + t.seed), i + t.seed) }
}
/** A palm: a trunk that leans, and leaves that hang. */
function palm(s: Solid, x: number, y: number, z: number, high: number, n: number) {
  const lean = (dot(n * 2.1) - 0.5) * 7
  const at = (k: number): Corner => [x + lean * k * k, y + high * k, z + lean * 0.4 * k * k]
  for (let i = 0; i < 3; i++) {
    const [p, q] = [at(i / 3), at((i + 1) / 3)]
    const [r0, r1] = [0.75 - i * 0.12, 0.63 - i * 0.12]
    for (let j = 0; j < 5; j++) { const [a, b] = [(j / 5) * 2 * PI, ((j + 1) / 5) * 2 * PI]; const c = (o: Corner, r: number, t: number): Corner => [o[0] + cos(t) * r, o[1], o[2] + sin(t) * r]; s.triangles([c(p, r0, a), c(p, r0, b), c(q, r1, b), c(p, r0, a), c(q, r1, b), c(q, r1, a)], PALM) }
  }
  const top = at(1)
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 2 * PI + n
    const l = 8.5 + 2 * dot(i + n)
    const on = (k: number, w: number): Corner => [top[0] + cos(a) * l * k - sin(a) * w, top[1] + 3.4 * k - 8 * k * k, top[2] + sin(a) * l * k + cos(a) * w]
    const c = LEAVES[i % 3]
    s.triangles([top, on(0.4, 1.15), on(0.4, -1.15), on(0.4, 1.15), on(1, 0), on(0.4, -1.15)], c)
    s.line(top, on(0.4, 0), on(1, 0))
  }
}
/** A strip of earth along a line, with sloping sides. */
function dam(s: Solid, line: Point[], half: number, high: number, top: T.Color) {
  const sides = line.map((p, i): [Point, Point] => { const [a, b] = [line[max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]; const l = hypot(b[0] - a[0], b[1] - a[1]); const n: Point = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; return [p, n] })
  const at = (i: number, d: number, y: number): Corner => { const [p, n] = sides[i]; return [p[0] + n[0] * d, y, p[1] + n[1] * d] }
  for (let i = 0; i + 1 < line.length; i++) {
    for (const [d0, y0, d1, y1, c] of [[-half - 0.7, WATER - 0.7, -half, high, MUD], [-half, high, half, high, top], [half, high, half + 0.7, WATER - 0.7, MUD]] as const) {
      const [p, q, r, t] = [at(i, d0, y0), at(i + 1, d0, y0), at(i + 1, d1, y1), at(i, d1, y1)]
      s.triangles([p, r, q, p, t, r], c)
    }
    for (const e of [-1, 1]) s.line(at(i, half * e, high), at(i + 1, half * e, high))
  }
}
function field(s: Solid, fine: boolean) {
  const { x0, x1, z0, z1 } = FIELD
  // what the sky does to it when one gets closer is in cave-in.ts
  s.flat(PIT, () => WATER - 0.12, paint('#a4c3cb'))
  // its edge
  const edge: Corner[] = [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]]
  edge.forEach((a, i) => { const b = edge[(i + 1) % 4]; s.triangles([a, b, [b[0], -1.2, b[2]], a, [b[0], -1.2, b[2]], [a[0], -1.2, a[2]]], MUD); s.line(a, b) })
  for (const l of BUNDS) dam(s, l, BUND, 0, GRASS)
  dam(s, PATH.line, PATH.half, PATH.high, EARTH)
  // rice that is half grown, as it looks from far off: rows, in two greens. From close by it has leaves, in cave-in.ts
  const [light, deep] = [paint('#8fbf4c'), paint('#6fa543')]
  for (const p of fine ? [] : PLOTS) {
    if (p.is !== 'tall') continue
    const [a, b, c, d] = [p.x0 + 3, p.x1 - 3, p.z0 + 4, p.z1 - 4]
    const rows = Math.round((d - c) / 9)
    for (let i = 0; i < rows; i++) {
      const [u, w] = [c + ((d - c) * i) / rows, c + ((d - c) * (i + 1)) / rows]
      const [m, h] = [(u + w) / 2, 1.9]
      s.triangles([[a, WATER, u], [a, h, m], [b, h, m], [a, WATER, u], [b, h, m], [b, WATER, u]], deep)
      s.triangles([[a, h, m], [a, WATER, w], [b, WATER, w], [a, h, m], [b, WATER, w], [b, h, m]], light)
    }
  }
}
/** Bamboo: two poles and wide rungs, tied, and one pole to hold on to. */
function ladder(k: Kit, l: (typeof LADDERS)[number]) {
  const [cane, old, rope] = ['#c9a65a', '#b08a48', '#7a5a38'].map(paint)
  const n = rungs(l)
  const on = (i: number): [number, number] => [l.x0 + ((l.x1 - l.x0) * (i + 0.5)) / n, l.y0 + ((l.y1 - l.y0) * (i + 1)) / n]
  const [a, b] = [on(-1.2), on(n + 0.4)]
  for (const e of [-1, 1]) k.bar([a[0], a[1] - 0.3, l.z + e * (l.half - 0.2)], [b[0], b[1] - 0.3, l.z + e * (l.half - 0.2)], 0.42, old)
  for (let i = 0; i < n; i++) { const [x, y] = on(i); for (const o of [-0.22, 0.2]) k.bar([x + o, y - 0.17, l.z - l.half - 0.3], [x + o, y - 0.17, l.z + l.half + 0.3], 0.34, i % 3 ? cane : old); if (i % 3 === 0) for (const e of [-1, 1]) k.bar([x - 0.35, y - 0.2, l.z + e * (l.half - 0.2)], [x + 0.35, y - 0.05, l.z + e * (l.half - 0.2)], 0.56, rope) }
  const rail = (i: number): Corner => { const [x, y] = on(i); return [x, y + 3, l.z + l.half + 0.15] }
  k.wire([rail(-0.6), rail(n / 2), rail(n)], 0.24, cane)
  for (let i = 0; i <= n; i += 5) { const [x, y] = on(i); k.bar([x, y - 0.6, l.z + l.half + 0.15], rail(i), 0.22, old) }
  k.s.line(...[-0.6, n].map(rail))
}
/** A lump of rock with a flat top, that grows out of the wall. */
function ledge(s: Solid, l: (typeof LEDGES)[number], n: number) {
  const [w, d] = [l.x1 - l.x0, l.z1 - l.z0]
  const many = w > 5 ? Math.round(w / 3.6) : 1
  // how far in it is at each depth under its top
  const steps: [down: number, into: number][] = w > 5 ? [[0, 0], [1.6, -0.5], [4.4, d * 0.16], [9, d * 0.5], [16, d * 0.98]] : [[0, 0], [2.6, 0.3], [7, d * 0.75]]
  const at = (i: number, j: number): Corner => {
    const [k, [down, into]] = [i / many, steps[j]]
    // it gets narrower on the way down as well
    const [x, rag] = [l.x0 + w * (many > 1 ? 0.5 + (k - 0.5) * (1 - 0.1 * j * j * 0.5) : k), many > 1 ? drift(i * 1.3 + n * 5, j * 1.7 + n) : 0]
    return [x + (j && many > 1 ? rag : 0), l.high - down * (1 + 0.25 * rag), l.z1 - into + rag * (j ? 1.3 : 0.5)]
  }
  for (let i = 0; i < many; i++) {
    const [a, b] = [at(i, 0), at(i + 1, 0)]
    s.triangles([[a[0], l.high, l.z0], a, b, [a[0], l.high, l.z0], b, [b[0], l.high, l.z0]], PALE)
    s.line(a, b)
    for (let j = 0; j + 1 < steps.length; j++) { const [p, q, r, t] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; s.triangles([p, t, r, p, r, q], j < 2 ? (many > 1 && (i + n) % 4 === 0 ? COOL : GRAY) : j === 2 ? COOL : STAIN) }
  }
  for (const e of [0, many]) for (let j = 0; j + 1 < steps.length; j++) { const [p, q] = [at(e, j), at(e, j + 1)]; s.triangles([[p[0], p[1], l.z0], p, q, [p[0], p[1], l.z0], q, [q[0], q[1], l.z0]], j ? STAIN : COOL) }
  if (many > 1) for (const e of [0, many]) for (let i = 0; i < 3; i++) bush(s, at(e, 0)[0] + (e ? 1 : -1) * (0.4 + i * 0.5), l.high - 1.2 - i * 2.6, l.z1 - 5 - i * 2.2, 2.3 - i * 0.4, n * 11 + i + e)
}
export function maros(k: Kit) {
  const s = k.s
  field(s, true)
  for (const t of TOWERS) { const main = t === MAIN; rock(s, t, main ? 90 : 36, main ? 27 : 18, true); forest(s, t, true) }
  LEDGES.forEach((l, i) => ledge(s, l, i))
  for (const l of LADDERS) ladder(k, l)
  // roots and leaves over its edge
  for (let i = 0; i < 9; i++) { const x = -27 + 6.4 * i; const y = CAVE + 24 + 5 * dot(i * 3) - 0.012 * x * x; bush(s, x, y, MOUTH.z + 1, 2 + 2.6 * dot(i * 1.7), i + 60); if (i % 2) for (let j = 1; j < 4; j++) bush(s, x + drift(i, j) * 0.7, y - j * 2.2, MOUTH.z + 1.3, 1.3 - j * 0.2, i + j + 70) }
  // rocks that came down, at the foot
  for (let i = 0; i < 34; i++) {
    const x = -104 + 208 * dot(i * 3.9 + 2)
    if (abs(x + 16) < 7 || (x > -16 && x < 12)) continue
    const r = 1.6 + 4.4 * dot(i * 1.3) ** 2
    s.add(new T.IcosahedronGeometry(r, 0).scale(1.3, 0.8, 1).rotateY(i).translate(x, r * 0.25, -226 + 24 * dot(i * 7.1) - r), [GRAY, PALE, COOL][i % 3], 40)
    if (i % 2) bush(s, x + r, 1, -222 + 16 * dot(i * 5), 2 + 2.4 * dot(i * 2.7), i)
  }
  // and palms at the edges of the field
  for (const [i, [x, z, h]] of ([[-292, 214, 46], [-268, 226, 38], [286, 216, 50], [-130, 220, 34], [118, 222, 42], [138, 230, 33], [-150, -204, 40], [120, -206, 36], [306, -40, 44]] as const).entries()) palm(s, x, -1, z, h, i + 30)
  k.blocks.push(...caveSolids())
}
/** The same for whoever is a mile away. */
export function marosFar(k: Kit) {
  field(k.s, false)
  for (const t of TOWERS) { rock(k.s, t, t === MAIN ? 30 : 20, 11, false); forest(k.s, t, false) }
}
