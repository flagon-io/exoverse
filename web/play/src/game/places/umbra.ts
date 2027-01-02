/**
 * Umbra: a walled town on a sunspot, which is what the dark middle of one is called. It is two thousand degrees cooler there than anywhere
 * else on the sun, and people have built on less. They have been here since the Middle Ages, and nobody has told them that those are over.
 * It is built to be left alone: a moat of fire, walls as high as a church, a gate that looks at you, and behind it a market street, a square
 * with a well, and the castle, where somebody very large is asleep. The lever is there as well, and a stair to the watch: see watchroom.ts.
 */
import * as T from 'three'
import { been, RELIEF } from '@/rules/story/evening'
import type { Point } from '@/rules/home/plan'
import { rect } from '@/rules/home/house'
import { made } from '@/engine/paint/finishes'
import { still } from '@/scene/earth/land'
import { archway, corbels, quoins, soot, wedges } from '@/engine/paint/masonry'
import { feat, purse } from '@/state/purse'
import { bar, MOAT, ring, riverAt, SHADE, thing } from '@/scene/space/surface'
import type { Solid } from '@/engine/paint/solid'
import { pose } from '@/scene/people/species/knight'
import { board, buy, lit, type Maker, pick } from './towns'
import { note } from '@/state/game'
import { wants } from '@/rules/story/story'
import { ask, did, speak, story } from '@/state/story'
import { moat } from './moat'
import { outskirts } from './outskirts'
import { watchRoom } from './watchroom'

const paint = (c: string) => new T.Color(c)
const say = (text: string) => note(text, 'space')
const [STONE, DARK, LIGHT, BEAM, PLASTER, GOLD, RUST, INK, CREAM] = ['#94705a', '#57393a', '#b98f6f', '#5e3727', '#f3dcb2', '#ffd23f', '#b8401f', '#2a1420', '#fff3d6'].map(paint)
Object.assign(BEAM, made('wood', BEAM, { wear: 2 }))

/** What the walls are of: burnt black, and not by accident. */
const [BASALT, SOOT, SLATE] = ['#6d5055', '#4b343f', '#40304a'].map(paint)
/** Blocks as people cut them when they mean to stay. large: for what one sees from down the road. */
const [WALL, FOOT, RIM, SCORCHED] = ([[BASALT, 2, 3], [SOOT, 2, 3], [STONE, 1.5, 2], [paint('#38262f'), 2, 3]] as const).map(([c, size, wear]) => made('ashlar', c, { size, wear }))
const [HIGH, HIGH_FOOT, HIGH_RIM] = [BASALT, SOOT, STONE].map((c) => made('ashlar', c, { size: 3, wear: 2 }))
/** One stone by itself, with the marks of whoever cut it. */
const [CUT, PALE, GLOOM] = [STONE, LIGHT, SOOT].map((c) => made('plaster', c))
const COVER = made('scales', SLATE, { size: 3, wear: 2 })
/** The same thing in other sizes. */
const stone = (c: T.Color, size: number) => made('ashlar', c, { size, wear: 2 })

/** Their crest: a sun that would like to sleep in. It looks to the front, in the middle of x and y. */
function crest(q: Solid, x: number, y: number, z: number, r: number, back?: T.Color) {
  if (back) { const p = ring(20, r * 1.75).map(([a, b]): [number, number, number] => [x + a, y + b, z]); for (let i = 1; i < p.length - 1; i++) q.triangles([p[0], p[i], p[i + 1]], back); q.line(...p, p[0]) }
  for (let i = 0; i < 10; i++) {
    const [a, w] = [(i / 10) * Math.PI * 2, 0.2]
    const at = (u: number, l: number): [number, number, number] => [x + Math.cos(u) * l, y + Math.sin(u) * l, z + 0.05]
    const t: [number, number, number][] = [at(a - w, r * 1.02), at(a, r * (i % 2 ? 1.36 : 1.6)), at(a + w, r * 1.02)]
    q.triangles(t, GOLD); q.line(...t)
  }
  const p = ring(18, r).map(([a, b]): [number, number, number] => [x + a, y + b, z + 0.08])
  for (let i = 1; i < p.length - 1; i++) q.triangles([p[0], p[i], p[i + 1]], GOLD)
  q.line(...p, p[0])
  // both eyes shut, and content
  for (const k of [-1, 1]) q.line(...[-1, -0.5, 0, 0.5, 1].map((n): [number, number, number] => [x + (k * 0.42 + n * 0.22) * r, y + (0.12 - (1 - n * n) * 0.14) * r, z + 0.12]))
  q.line(...[-1, -0.5, 0, 0.5, 1].map((n): [number, number, number] => [x + n * 0.3 * r, y - (0.34 + (1 - n * n) * 0.12) * r, z + 0.12]))
}
/** Teeth along the top of a wall that runs along x. */
const teeth = (q: Solid, x0: number, x1: number, z: number, y: number, deep: number) => { const n = Math.max(1, Math.round((x1 - x0) / 5)); for (let i = 0; i < n; i++) q.prism(rect(x0 + ((i + 0.25) * (x1 - x0)) / n, z - deep / 2, (x1 - x0) / n / 2, deep), y, y + 2.2, PALE, CUT) }
function tower(q: Solid, x: number, z: number, r: number, high: number, roof: T.Color | null, steep = 3.6) {
  // from further off the blocks have to be larger, or there would be none
  const [wall, foot, rim] = r > 12 ? [BASALT, SOOT, STONE].map((c) => stone(c, 5)) : high > 80 ? [HIGH, HIGH_FOOT, HIGH_RIM] : [WALL, FOOT, RIM]
  const n = Math.max(8, Math.round(r * 1.1))
  q.add(new T.CylinderGeometry(r, r * 1.05, high, 24).translate(x, high / 2, z), wall, 40)
  q.add(new T.CylinderGeometry(r * 1.05, r * 1.3, high * 0.22, 24).translate(x, high * 0.11, z), foot, 40)
  for (const u of [0.42, 0.68]) q.add(new T.CylinderGeometry(r * 1.05, r * 1.05, 0.9, 24).translate(x, high * u, z), CUT, 40)
  // the top leans out, so that things can be dropped
  q.add(new T.CylinderGeometry(r * 1.24, r * 0.98, 4, 24).translate(x, high, z), foot, 40)
  for (let i = 0; i < n * 2; i++) q.add(new T.BoxGeometry(r * 0.13, 4.6, r * 0.2).translate(0, high - 0.6, r * 1.13).rotateY((i / n) * Math.PI).translate(x, 0, z), CUT, 30)
  q.add(new T.CylinderGeometry(r * 1.24, r * 1.24, 2.4, 24).translate(x, high + 3.2, z), rim, 40)
  for (let i = 0; i < n; i++) q.add(new T.BoxGeometry(r * 3.6 / n, 3.4, 1.4).translate(0, high + 6, r * 1.14).rotateY((i / n) * Math.PI * 2).translate(x, 0, z), i % 3 ? CUT : PALE, 30)
  if (roof) { q.add(new T.ConeGeometry(r * 1.12, r * steep, 20).translate(x, high + 4.4 + (r * steep) / 2, z), roof, 40); bar(q, [x, high + 3 + r * steep, z], [x, high + 9 + r * steep, z], 0.4, INK) }
}
const SLITS = [[0.34, 0.34], [0.55, -0.4], [0.58, 0.5], [0.8, 0]]
/** Arrow slits with a fire behind them. Drawn with what shines. */
const slits = (q: Solid, x: number, z: number, r: number, high: number) => { for (const [u, a] of SLITS) q.add(new T.BoxGeometry(r * 0.11, r * 0.52, 0.5).translate(0, high * u, r * 1.05).rotateY(a).translate(x, 0, z), paint('#ff7a1f'), 90) }
/** The stones around them. */
const frames = (q: Solid, x: number, z: number, r: number, high: number) => { for (const [u, a] of SLITS) for (const [w, h, y] of [[0.36, 0.13, 0.32], [0.42, 0.1, -0.31], [0.12, 0.54, 0]] as const) for (const k of w < 0.2 ? [-1, 1] : [0]) q.add(new T.BoxGeometry(r * w, r * h, 0.7).translate(k * r * 0.115, high * u + r * y, r * 1.04).rotateY(a).translate(x, 0, z), h > w ? CUT : PALE, 30) }
/** One of theirs, as tall as five houses are not. Leans on a sword, and looks to the front. */
function colossus(q: Solid) {
  const [BASALT, SOOT] = [WALL, FOOT]
  q.prism(rect(-9, -8, 18, 17), 0, 4, RIM, SOOT)
  for (const k of [-1, 1]) {
    q.prism(rect(k * 3.6 - 2.3, -3, 4.6, 6), 4, 20, BASALT, BASALT); q.prism(rect(k * 3.6 - 2.6, -3, 5.2, 8.4), 4, 6.6, SOOT)
    q.add(new T.SphereGeometry(4.2, 10, 8).scale(1, 0.85, 1).translate(k * 8, 37, 0), SOOT, 40)
    bar(q, [k * 9, 36, 0], [k * 8.6, 27, 4], 3.4, BASALT); bar(q, [k * 8.6, 27, 4], [k * 1.2, 26, 8.6], 3, BASALT)
  }
  q.add(new T.CylinderGeometry(5.4, 8, 10, 10).scale(1, 1, 0.7).translate(0, 20.5, 0), SOOT, 40)
  q.add(new T.CylinderGeometry(8, 5.6, 16, 10).scale(1, 1, 0.62).translate(0, 32, 0), BASALT, 40)
  crest(q, 0, 33, 5.3, 1.7)
  q.add(new T.CylinderGeometry(3.6, 4, 9, 12).translate(0, 45.5, 0), BASALT, 40); q.add(new T.ConeGeometry(3.7, 4, 12).translate(0, 52, 0), SOOT, 40)
  for (let i = -2; i <= 2; i++) q.add(new T.ConeGeometry(0.6, 5 - Math.abs(i), 6).translate(i * 1.7, 55 - Math.abs(i) * 1.6, 0), GOLD, 40)
  // the sword, with its point in the stone
  q.prism([[-1.3, 8.6], [0, 8], [1.3, 8.6], [0, 9.2]], 4, 24, LIGHT); bar(q, [-5, 24, 8.6], [5, 24, 8.6], 1.1, GOLD); bar(q, [0, 24, 8.6], [0, 30, 8.6], 1, BEAM); q.add(new T.SphereGeometry(1.1, 10, 8).translate(0, 30.6, 8.6), GOLD, 60)
}
/** A bow for somebody who dislikes ships. It is aimed at yours. */
function ballista(q: Solid) {
  bar(q, [-3, 0, -2], [0, 4, 0], 0.7, BEAM); bar(q, [3, 0, -2], [0, 4, 0], 0.7, BEAM); bar(q, [0, 0, 3], [0, 4, 0], 0.7, BEAM)
  bar(q, [0, 4.6, -6], [0, 3.6, 7], 0.9, BEAM); bar(q, [0, 5.4, -4], [0, 4.2, 10], 0.4, LIGHT); q.add(new T.ConeGeometry(0.8, 2.4, 6).rotateX(Math.PI / 2 + 0.08).translate(0, 4.1, 11), INK, 40)
  for (const k of [-1, 1]) { bar(q, [0, 4, 5.6], [k * 5, 4.4, 4], 0.7, RUST); bar(q, [k * 5, 4.4, 4], [k * 8, 4.8, 0.6], 0.5, RUST); q.line([k * 8, 4.8, 0.6], [0, 5.3, -4]) }
}
/** A house with beams, whose upper floor leans out over the street. Its front is to the front. */
function house(q: Solid, w: number, d: number, high: number, roof: T.Color, plaster: T.Color) {
  q.prism(rect(-w / 2, -d / 2, w, d), 0, 8.5, made('rubble', STONE, { wear: 2 }))
  for (const k of [-1, 1]) quoins(q, (k * w) / 2, d / 2, [-k, -1], 0, 8.4, 1.05, PALE)
  q.prism(rect(-w / 2 - 0.4, -d / 2, w + 0.8, d + 1.6), 8.5, high, plaster, plaster)
  const z = d / 2 + 1.66
  const beam = (a: Point, b: Point) => { const [dx, dy] = [b[0] - a[0], b[1] - a[1]]; const l = Math.hypot(dx, dy); q.add(new T.BoxGeometry(l, 0.62, 0.22).rotateZ(Math.atan2(dy, dx)).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z), BEAM, 30) }
  const h = w / 2 + 0.2
  beam([-h, 8.9], [h, 8.9]); beam([-h, high - 0.4], [h, high - 0.4])
  for (const x of [-h, -w / 6, w / 6, h]) beam([x, 8.9], [x, high - 0.4])
  beam([-h, 9], [-w / 6, high - 0.6]); beam([w / 6, high - 0.6], [h, 9])
  // the gable, and a roof that is steeper than it has to be, since it never rains
  const top = high + w * 0.72
  for (const k of [z - 0.06, -d / 2]) { q.triangles([[-h - 0.2, high, k], [h + 0.2, high, k], [0, top, k]], plaster); q.line([-h - 0.2, high, k], [h + 0.2, high, k], [0, top, k], [-h - 0.2, high, k]) }
  beam([0, high], [0, top - 1.4])
  for (const k of [-1, 1]) { const p: [number, number, number][] = [[k * (h + 1.4), high - 1.6, z + 0.9], [0, top + 0.3, z + 0.9], [0, top + 0.3, -d / 2 - 0.8], [k * (h + 1.4), high - 1.6, -d / 2 - 0.8]]; q.triangles([p[0], p[1], p[2], p[0], p[2], p[3]], roof); q.line(...p, p[0]); for (const t of [0.33, 0.66]) q.line([k * (h + 1.4) * (1 - t), high - 1.6 + (top - high + 1.9) * t, z + 0.9], [k * (h + 1.4) * (1 - t), high - 1.6 + (top - high + 1.9) * t, -d / 2 - 0.8]) }
  // a door, and windows with the shutters closed. All of them, always
  q.prism(rect(-w / 2 + 2, d / 2, 3.4, 0.3), 0, 6.6, BEAM)
  for (const [x, y, f] of [[w / 2 - 3.4, 3.4, d / 2], [0, high - 5.2, z - 0.1]]) { for (const k of [-0.9, 0.9]) q.prism(rect(x + k - 0.85, f, 1.7, 0.26), y, y + 3, RUST) }
}

export const umbra: Maker = (s, around) => {
  const { sound } = around
  const [GATE, SQUARE, KEEP] = [-68, -174, -232]
  /** Half as wide as the town is within its walls, and how high those are. */
  const [W, H] = [84, 42]
  // cobbles underfoot, set by somebody on their knees, and slabs down the middle and along both sides for whoever has wheels
  s.put(thing((q) => {
    const [street, slab] = [made('cobbles', '#80604f', { size: 1.5, wear: 2 }), made('ashlar', '#a07c62', { size: 1.5, wear: 3, turn: 90 })]
    // the rest of the town within its walls: whatever was left over, laid by whoever lives there
    q.flat(rect(-W + 4, KEEP - 18, W * 2 - 8, GATE - KEEP + 14), () => 0.03, made('rubble', '#6b4038', { wear: 2, size: 1.5 }))
    q.flat(rect(-13, KEEP + 10, 26, -KEEP + 2), () => 0.05, street)
    q.flat(ring(36, 36).map(([x, z]): Point => [x, z + SQUARE]), () => 0.07, street)
    for (const [x, w] of [[-13, 2.6], [-1.6, 3.2], [10.4, 2.6]]) for (const [z0, z1] of [[KEEP + 10, SQUARE - 35], [SQUARE + 35, 12]]) { const p = rect(x, z0, w, z1 - z0); q.flat(p, () => 0.1, slab); q.line(...[...p, p[0]].map(([a, b]): [number, number, number] => [a, 0.12, b])) }
    // the square goes around its well
    for (const [r, wide] of [[12, 3.4], [34, 2.8]]) for (let i = 0; i < r * 1.5; i++) { const n = r * 1.5; const [a, e] = [(i / n) * Math.PI * 2, (0.95 / n) * Math.PI * 2]; const p: Point[] = [[r - wide, a], [r, a], [r, a + e], [r - wide, a + e]].map(([l, u]) => [Math.cos(u) * l, Math.sin(u) * l + SQUARE]); q.flat(p, () => 0.1, i % 4 ? CUT : PALE); q.line(...[...p, p[0]].map(([x, z]): [number, number, number] => [x, 0.12, z])) }
    for (let i = 0; i < 10; i++) { const a = ((i + 0.5) / 10) * Math.PI * 2; const p: Point[] = [[12, a - 0.05], [31.2, a - 0.024], [31.2, a + 0.024], [12, a + 0.05]].map(([l, u]) => [Math.cos(u) * l, Math.sin(u) * l + SQUARE]); q.flat(p, () => 0.1, CUT); q.line(...[...p, p[0]].map(([x, z]): [number, number, number] => [x, 0.12, z])) }
  }), 0, 0)
  const FRONT = MOAT.out[3]
  const bridge = moat(s)
  s.put(thing((q) => {
    // stakes, for whoever would rather go around
    for (const k of [-1, 1]) for (let x = 40; x < MOAT.out[2]; x += 5.5) { const [h, o] = [7 + s.roll() * 2.5, s.roll() * 1.4 - 0.7]; bar(q, [k * x, 0, FRONT + 3], [k * x + o, h * 0.8, FRONT + 3 + h * 0.6], 0.75, BEAM); q.add(new T.ConeGeometry(0.55, 2, 6).rotateX(0.64).translate(k * x + o, h * 0.8 + 0.7, FRONT + 3.5 + h * 0.6), LIGHT, 40) }
  }), 0, 0)

  // the wall around all of it
  s.put(thing((q) => {
    for (const k of [-1, 1]) {
      const [a, b] = k < 0 ? [-W, -21] : [21, W]
      q.prism(rect(a, GATE - 4, b - a, 8), 0, H, RIM, WALL); q.prism(rect(a, GATE - 4.6, b - a, 10.6), 0, 7, PALE, FOOT); q.prism(rect(a, GATE - 4.6, b - a, 10), H - 4, H, RIM, FOOT)
      q.prism(rect(a, GATE - 4.3, b - a, 9), 22, 22.9, CUT); corbels(q, a + 8, b - 8, GATE + 4, H - 4, 3.4, 1.35, CUT)
      for (const x of [33, 47, 61, 71]) soot(q, k * x, 15.4, GATE + 4.05, 3.4, 13, SCORCHED)
      teeth(q, a, b, GATE + 4.6, H, 1.4)
      for (let x = 40; x < W - 10; x += 14) { const p: Point[] = [[GATE + 3.9, 0], [GATE + 9, 0], [GATE + 3.9, H - 9]]; for (const e of [-1.6, 1.6]) { q.triangles(p.map(([z, y]): [number, number, number] => [k * x + e, y, z]), FOOT); q.line(...[...p, p[0]].map(([z, y]): [number, number, number] => [k * x + e, y, z])) } const c = (e: number, i: number): [number, number, number] => [k * x + e, p[i][1], p[i][0]]; q.triangles([c(-1.6, 1), c(1.6, 1), c(1.6, 2), c(-1.6, 1), c(1.6, 2), c(-1.6, 2)], RIM) }
      q.prism(rect(k * W - 4, KEEP - 18, 8, GATE - KEEP + 18), 0, H, RIM, WALL)
      for (let z = KEEP - 10; z < GATE - 14; z += 6) q.prism(rect(k * W - 0.7 + k * 3.2, z, 1.4, 3), H, H + 2.6, PALE, CUT)
      tower(q, k * W, GATE, 10, 60, COVER); tower(q, k * W, KEEP - 18, 10, 60, COVER); tower(q, k * W, (GATE + KEEP) / 2, 9, 54, null)
      tower(q, k * 21, GATE, 11, 76, COVER, 4.2)
      frames(q, k * 21, GATE, 11, 76); for (const z of [GATE, KEEP - 18]) frames(q, k * W, z, 10, 60)
    }
    q.prism(rect(-W, KEEP - 22, W * 2, 8), 0, H, RIM, WALL)
    // over the gate, with its brow down
    // over the way in: a round arch, with its wedges in two kinds of stone, and room above it for a face
    // it stands out as far as the towers do, or they would swallow its feet
    archway(q, 0, 13.4, GATE - 6, GATE + 6, 8.8, 13, 27, WALL, FOOT)
    for (const [z, d] of [[GATE + 6, 3.4], [GATE - 6, -3.4]]) wedges(q, 0, 13.4, z, 8.7, 2.9, d, 15, [PALE, CUT])
    for (const k of [-1, 1]) for (const z of [GATE + 5.4, GATE - 9.8]) { q.prism(rect(k * 10.3 - 1.6, z, 3.2, 4.4), 0, 12.4, stone(STONE, 1.5)); q.prism(rect(k * 10.3 - 1.9, z - 0.3, 3.8, 5), 12.4, 13.5, PALE); q.prism(rect(k * 10.3 - 1.9, z - 0.3, 3.8, 5), 0, 1.4, PALE) }
    q.prism(rect(-13, GATE - 6, 26, 12), 27, 50, RIM, WALL, false); q.prism(rect(-13, GATE - 6, 26, 14), 46, 50, RIM, FOOT); corbels(q, -9.6, 9.6, GATE + 6, 46, 2.7, 1.9, CUT); teeth(q, -12, 12, GATE + 7.2, 50, 1.4)
    for (const k of [-1, 1]) { const p: [number, number, number][] = [[k * 1.4, 38.4, GATE + 6.9], [k * 10.4, 43.6, GATE + 6.9], [k * 10.4, 46, GATE + 6.9], [k * 1.4, 41.4, GATE + 6.9]]; q.triangles([p[0], p[1], p[2], p[0], p[2], p[3]], SOOT); q.line(...p, p[0]) }
    crest(q, 0, 32.9, GATE + 6.2, 2.45, RUST)
  }), 0, 0)
  s.put(lit((q) => {
    for (const k of [-1, 1]) { slits(q, k * 21, GATE, 11, 76); for (const z of [GATE, KEEP - 18]) slits(q, k * W, z, 10, 60); q.triangles([[k * 2.2, 36.4, GATE + 6.3], [k * 9.6, 36.6, GATE + 6.3], [k * 9.6, 42.6, GATE + 6.3], [k * 2.2, 36.4, GATE + 6.3], [k * 9.6, 42.6, GATE + 6.3], [k * 2.2, 38.8, GATE + 6.3]], paint('#ffb52a')) }
  }), 0, 0)
  for (const k of [-1, 1]) { s.wall(k * (W + 21) / 2, GATE, W - 21, 9, H + 3); s.wall(k * W, (GATE + KEEP - 18) / 2, 8, GATE - KEEP + 18, H + 3); s.wall(k * 21, GATE, 25, 25, 122); for (const z of [GATE, KEEP - 18, (GATE + KEEP) / 2]) s.wall(k * W, z, 21, 21, 98) }
  // one can walk along the top of this one
  s.wall(0, KEEP - 18, W * 2, 8, H - 0.8)
  s.put(board('UMBRA', 6, '#2a1420', '#ffd23f'), 0, GATE + 8.2, 0, 0, 55.5)
  // the grate, which goes up for whoever comes near, and comes down behind whoever is gone
  const grate = s.put(thing((q) => {
    for (let i = -4; i <= 4; i++) { bar(q, [i * 2, 2, 0], [i * 2, 24, 0], 0.7, INK); q.add(new T.ConeGeometry(0.6, 2.2, 6).rotateX(Math.PI).translate(i * 2, 1.1, 0), LIGHT, 30) }
    for (let y = 4; y < 24; y += 3.6) q.prism(rect(-8.7, -0.45, 17.4, 0.9), y, y + 0.7, INK)
  }), 0, GATE)
  const shut = { x: 0, z: GATE, w: 18, d: 2, turn: 0, high: 26 }
  s.walls.push(shut)
  let [up, wanted, low] = [0, false, grate.position.y]
  s.turns.push((dt) => {
    const near = Math.hypot(s.me.x, s.me.z - GATE) < 79 || (s.me.z < GATE && s.me.z > KEEP - 20 && Math.abs(s.me.x) < W)
    if (near !== wanted) { wanted = near; sound.clang(12); if (near) say('Chains rattle. The bridge thinks about it, and comes down') }
    const was = up
    up = Math.min(1, Math.max(0, up + (wanted ? dt / 3.8 : -dt / 1.6)))
    if (was !== up && (up === 1 || up === 0)) sound.thump(up ? 9 : 18)
    // the bridge first, and then the grate
    bridge(Math.min(1, up / 0.62), dt)
    if (was < 0.62 && up >= 0.62) sound.thump(26)
    const open = Math.max(0, (up - 0.55) / 0.45)
    grate.position.y = low + 18.5 * open + (open > 0 && open < 1 ? Math.sin(open * 60) * 0.12 : 0)
    shut.high = open > 0.45 ? -1000 : 26
  })
  s.put(board('Please do not stand in the light', 1.5, '#2a1420', '#f3dcb2', true), 19, 6, -0.25, 0, 4.4)
  s.put(thing((q) => bar(q, [0, 0, 0], [0, 4, 0], 0.4, BEAM)), 19, 5.8, 0, 0.6)
  // two of the founders at the road, and two at the castle
  for (const [k, z, size] of [[-1, 6, 1], [1, 6, 1], [-1, KEEP + 27, 0.72], [1, KEEP + 27, 0.72]]) {
    const x = k * (size === 1 ? 37 : 21)
    s.put(thing(colossus), x, z).scale.setScalar(size)
    s.put(lit((q) => { for (const e of [-1, 1]) q.prism(rect(e * 1.6 - 1.1, 3.5, 2.2, 0.6), 46, 46.9, paint('#ffb52a')) }), x, z).scale.setScalar(size)
    s.wall(x, z + 0.5 * size, 19 * size, 18 * size, 58 * size)
  }
  for (const k of [-1, 1]) for (const x of [44, 64]) s.put(thing(ballista), k * x, GATE, -k * 0.55, 0, H)
  // fires on poles, at the bridge, in the street and on the walls
  const fires: T.Group[] = []
  const brazier = (x: number, z: number, y = 0, high = 7, size = 1) => {
    s.put(thing((q) => { for (let i = 0; i < 3; i++) { const a = i * 2.1; bar(q, [Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6], [0, high, 0], 0.35, INK) } q.add(new T.CylinderGeometry(1.9, 1, 1.5, 10).translate(0, high + 0.6, 0), INK, 40) }), x, z, 0, y ? 0 : 1.8, y).scale.setScalar(size)
    const f = s.put(lit((q) => { q.add(new T.ConeGeometry(1.5, 5, 7).translate(0, 2.4, 0), paint('#ff7a1f'), 40); q.add(new T.ConeGeometry(0.9, 3, 7).translate(0.1, 1.6, 1), paint('#ffd62e'), 40) }), x, z, 0, 0, y + (high + 1) * size)
    f.scale.setScalar(size)
    f.userData.size = size
    fires.push(f)
  }
  for (const k of [-1, 1]) { brazier(k * 13, FRONT + 5); brazier(k * 13, GATE - 14); brazier(k * 13, KEEP + 12, 0, 9, 1.3); for (const x of [36, 54, 74]) brazier(k * x, GATE + 1, H, 3, 1.2) }
  // and torches on the wall, which is what it is black from
  for (const k of [-1, 1]) for (const x of [33, 47, 61, 71]) {
    s.put(thing((q) => { bar(q, [0, 11.4, 0], [0, 12.4, 2], 0.3, INK); bar(q, [0, 11.8, 1.6], [0, 14.4, 2.4], 0.5, BEAM); q.add(new T.CylinderGeometry(0.62, 0.34, 0.8, 8).translate(0, 14.4, 2.4), INK, 40) }), k * x, GATE + 4)
    const f = s.put(lit((q) => { q.add(new T.ConeGeometry(1.5, 5, 7).translate(0, 2.4, 0), paint('#ff7a1f'), 40); q.add(new T.ConeGeometry(0.9, 3, 7).translate(0.1, 1.6, 1), paint('#ffd62e'), 40) }), k * x, GATE + 6.4, 0, 0, 14.7)
    f.userData.size = 0.46
    fires.push(f)
  }
  s.turns.push((_, t) => fires.forEach((f, i) => { const n: number = f.userData.size; f.scale.set(n * (1 + 0.1 * Math.sin(t * 9 + i * 2)), n * (1 + 0.22 * Math.sin(t * 7 + i * 1.7)), n); f.rotation.y = t * 1.6 + i }))

  // houses down both sides
  const roofs = ['#8d3540', '#b04c2c', '#75405f', '#9a4428'].map((c) => made('tiles', c, { size: 1.5, wear: 2 }))
  const plasters = [PLASTER, paint('#f0c58c'), paint('#e9b0a0'), CREAM].map((c, i) => made('plaster', c, { wear: i % 2 ? 2 : 3 }))
  for (const k of [-1, 1]) [-22, -42, -62].map((z) => GATE + z).forEach((z, i) => {
    const [w, d] = [16.5, 15]
    s.put(thing((q) => house(q, w, d, 17 + ((i + (k > 0 ? 1 : 0)) % 3) * 1.8, roofs[(i * 2 + (k > 0 ? 1 : 0)) % 4], plasters[(i + (k > 0 ? 2 : 0)) % 4])), k * 31, z, -k * Math.PI / 2)
    s.wall(k * 31, z, d, w, 9)
  })
  // little flags from roof to roof, over the street
  const flags: T.Group[] = []
  for (const z of [-28, -50, -72].map((z) => GATE + z)) flags.push(s.put(thing((q) => {
    const at = (u: number): [number, number, number] => [-22 + 44 * u, 21 - 4 * (1 - (2 * u - 1) ** 2), 0]
    q.line(...Array.from({ length: 17 }, (_, i) => at(i / 16)))
    for (let i = 0; i < 16; i++) { const [a, b] = [at((i + 0.15) / 16), at((i + 0.85) / 16)]; const p: [number, number, number][] = [a, b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 2.2, 0]]; q.triangles(p, [GOLD, RUST, CREAM][i % 3]); q.line(...p, p[0]) }
  }), 0, z))
  s.turns.push((_, t) => flags.forEach((o, i) => (o.children.forEach((c) => (c.rotation.x = Math.sin(t * 1.3 + i) * 0.05)))))

  // the market
  const stalls: [string, string, string, number, string, string, () => void][] = [
    ['TOAST', '#c9702f', 'toast', 2, 'Bram the baker', 'I held up a slice of bread, and turned around. That was the whole recipe', () => say(pick(['Done on both sides, and somehow in the middle first', 'It was bread for a moment. You were almost there', 'With butter, which was never solid here']))],
    ['SHADE, BY THE YARD', '#6b3a5c', 'a yard of shade', 9, 'Widow Penumbra', 'Feel that. Woven. You will not get that at the castle', () => say(pick(['It is cool, dark and folded twice. You put it in your pocket, and your pocket gets cold', 'You try it on. It suits you. Everything suits you in there']))],
    ['ICE (WAS)', '#4a8fa8', 'an ice', 3, 'Honest Odo', 'It was ice when I bought it. I sell it as it comes', () => say(pick(['A cup of very warm water, with a stick in it', 'He pours it over your hand. For half a second it is wonderful']))],
    ['SUNSCREEN, FACTOR ONE MILLION', '#e0a63a', 'a jar', 12, 'Sister Balm', 'Put it on thick. Then a wall. Then more', () => say(pick(['It is plaster. It works', 'You are white from head to foot. A knight salutes you by mistake']))],
  ]
  stalls.forEach(([title, color, what, cost, name, line, got], i) => {
    const [k, z] = [i % 2 ? 1 : -1, GATE - 14 - i * 17]
    const [x, turn] = [k * 15.5, -k * Math.PI / 2]
    s.put(thing((q) => {
      q.prism(rect(-5, -1.2, 10, 2.4), 0, 3.2, LIGHT, BEAM)
      for (const u of [-4.8, 4.8]) for (const d of [-3.4, 1.2]) bar(q, [u, 0, d], [u, d > 0 ? 8 : 9.4, d], 0.32, BEAM)
      for (let n = 0; n < 6; n++) { const [a, b, c] = [-5.4 + n * 1.8, -3.6 + n * 1.8, n % 2 ? CREAM : paint(color)]; q.triangles([[a, 9.6, -4], [b, 9.6, -4], [b, 8, 2.6], [a, 9.6, -4], [b, 8, 2.6], [a, 8, 2.6]], c); q.triangles([[a, 8, 2.6], [b, 8, 2.6], [(a + b) / 2, 6.9, 2.6]], c); q.line([a, 8, 2.6], [(a + b) / 2, 6.9, 2.6], [b, 8, 2.6]) }
      q.line([-5.4, 9.6, -4], [5.4, 9.6, -4], [5.4, 8, 2.6], [-5.4, 8, 2.6], [-5.4, 9.6, -4])
      for (let n = 0; n < 4; n++) q.add(i === 0 ? new T.BoxGeometry(1.1, 0.9, 0.25).rotateX(-0.4).translate(-3.4 + n * 2.2, 3.7, 0) : i === 1 ? new T.CylinderGeometry(0.42, 0.42, 1.9, 10).rotateX(Math.PI / 2).translate(-3.4 + n * 2.2, 3.62, 0) : new T.CylinderGeometry(0.42, 0.36, 0.9, 10).translate(-3.4 + n * 2.2, 3.65, 0), n % 2 ? paint(color) : i === 1 ? INK : CREAM, 40)
    }), x, z, turn)
    s.wall(x, z, 2.4, 10, 4)
    s.put(board(title, 1.3, '#2a1420', '#f3dcb2'), x - k * 2.8, z, turn, 0, 10.4)
    s.someone(name, 'hood', ['#f0c09a', '#c98b6a', '#e8b088', '#8a5a40'][i], color, x + k * 2.8, z, 0, [line, `$${cost}. We take dollars. We melt them`], k * Math.PI / 2)
    s.act(x - k * 4.6, z, 6, `E: buy ${what} for $${cost}`, buy(cost, () => { sound.munch(); got() }))
  })

  // the square, and the well: they lower a bucket into the sun, and pull up a little of it
  s.put(thing((q) => {
    q.add(new T.CylinderGeometry(5, 5.4, 3, 18, 1, true).translate(0, 1.5, 0), RIM, 30)
    q.add(new T.RingGeometry(4, 5, 18).rotateX(-Math.PI / 2).translate(0, 3, 0), PALE, 30)
    for (const k of [-4.5, 4.5]) bar(q, [k, 0, 0], [k, 10, 0], 0.6, BEAM)
    bar(q, [-4.5, 7.6, 0], [4.5, 7.6, 0], 0.5, BEAM)
    for (const k of [-1, 1]) { const p: [number, number, number][] = [[-6, 9.6, k * 4], [6, 9.6, k * 4], [6, 12.6, 0], [-6, 12.6, 0]]; q.triangles([p[0], p[1], p[2], p[0], p[2], p[3]], made('shingles', RUST, { wear: 2 })); q.line(...p, p[0]) }
    bar(q, [0, 7.6, 0], [0, 5.2, 0], 0.12, INK); q.add(new T.CylinderGeometry(0.9, 0.7, 1.4, 10).translate(0, 4.7, 0), BEAM, 40)
  }), 0, SQUARE, 0, 6)
  const glow = s.put(lit((q) => q.flat(ring(18, 4.1), () => 2.5, paint('#ffd23f'))), 0, SQUARE)
  s.turns.push((_, t) => (glow.scale.setScalar(1), (glow.position.y = Math.sin(t * 2) * 0.08)))
  s.lamp(0, 6, SQUARE, '#ffd070', 34, 1.2)
  s.act(0, SQUARE + 7, 6, 'E: drop something into the well', () => { sound.pour(); s.later(1.3, () => { sound.thump(5); say(pick(['You wait for the splash. There is a puff', 'Something very far down says “ow”', 'A wish. It was granted to somebody else, but thank you'])) }) })
  // a table under the only tree, which is made of iron
  s.put(thing((q) => { bar(q, [0, 0, 0], [0.4, 11, 0], 1.1, INK); for (let i = 0; i < 7; i++) { const a = i * 0.9; bar(q, [0.3, 7 + i * 0.5, 0], [Math.cos(a) * 4.6, 11 + (i % 3), Math.sin(a) * 4.6], 0.35, INK); q.add(new T.IcosahedronGeometry(1.7, 0).scale(1, 0.55, 1).translate(Math.cos(a) * 4.6, 11.4 + (i % 3), Math.sin(a) * 4.6), i % 2 ? RUST : paint('#d9742c'), 20) } }), 24, SQUARE + 8, 0, 1.4)
  const player = s.someone('Fennel, with the lute', 'hood', '#e8b088', '#4a8f7c', -20, SQUARE + 8, 0, ['This one is about a man who went out at night. It is a very short song', 'I know nine songs. All of them are about the weather, and it is always the same weather'], Math.PI + 0.7)
  const lute = thing((q) => { q.add(new T.SphereGeometry(0.75, 12, 8).scale(1, 1.25, 0.5).translate(0, 0, 0), paint('#d98a3c'), 60); q.add(new T.CylinderGeometry(0.22, 0.22, 0.05, 10).rotateX(Math.PI / 2).translate(0, 0.05, -0.38), INK, 60); q.add(new T.BoxGeometry(0.22, 2.2, 0.16).translate(0, 1.7, -0.05), BEAM, 30); q.add(new T.BoxGeometry(0.4, 0.6, 0.14).rotateX(0.7).translate(0, 2.9, 0.12), BEAM, 30) })
  lute.position.set(0.1, 2.5, -1.75)
  lute.rotation.z = -1
  player.alien.root.add(lute)
  const SONG = [0, 4, 2, 4, 5, 4, 2, 0]
  s.act(-20, SQUARE + 3, 6, 'E: ask for a song, $1', buy(1, () => { SONG.forEach((n, i) => s.later(i * 0.27, () => (n > 3 ? sound.beep(false) : sound.tock(0.5)))); s.later(2.4, () => say(pick(['“O bright, O bright, O still quite bright.” There are forty verses', '“She said she’d meet me after dark. I’m waiting here since then”']))) }))

  // the castle. Whoever built it was asked for something modest, once
  const door = KEEP + 6
  const top: [x: number, z: number, r: number, high: number, roof: T.Color, steep: number][] = [[46, KEEP + 1, 11, 88, COVER, 4], [29, KEEP - 5, 7, 124, COVER, 4.6], [17, KEEP - 9, 4.6, 164, made('scales', RUST, { size: 2, wear: 2 }), 5]]
  s.put(thing((q) => {
    q.prism(rect(-46, KEEP - 14, 92, 20), 0, 54, RIM, HIGH); q.prism(rect(-47, KEEP - 14, 94, 21.6), 0, 9, PALE, HIGH_FOOT); q.prism(rect(-46, KEEP - 14, 92, 21.4), 50, 54, RIM, FOOT); corbels(q, -34, 34, KEEP + 6, 50, 3.4, 1.35, CUT); teeth(q, -36, 36, KEEP + 6.6, 54, 1.4)
    for (const k of [-1, 1]) { quoins(q, k * 17, KEEP - 3, [-k, -1], 96.2, 152, 2.6, CUT) }
    corbels(q, -28, 28, KEEP, 95.6, 3.4, 1.2, CUT); corbels(q, -16, 16, KEEP - 3, 151.6, 3, 1.2, CUT)
    q.prism(rect(-29, KEEP - 14, 58, 14), 54, 96, RIM, HIGH); teeth(q, -24, 24, KEEP - 0.8, 96, 1.4)
    q.prism(rect(-17, KEEP - 14, 34, 11), 96, 152, RIM, HIGH); teeth(q, -13, 13, KEEP - 3.8, 152, 1.4)
    for (const [x, z, r, high, roof, steep] of top) for (const k of [-1, 1]) tower(q, k * x, z, r, high, roof, steep)
    tower(q, 0, KEEP - 9, 6.5, 186, COVER, 6)
    for (const [x, z, r, high] of top) for (const k of [-1, 1]) frames(q, k * x, z, r, high)
    // stone arms that hold the middle up, or down
    for (const k of [-1, 1]) for (const [y, u] of [[86, 104], [112, 140]]) { const at = (n: number): [number, number, number] => [k * (y < 100 ? 45 - 17 * n : 29 - 12 * n), y + (u - y) * Math.sin((n * Math.PI) / 2), KEEP - 3]; for (let i = 0; i < 5; i++) bar(q, at(i / 5), at((i + 1) / 5), 2, SOOT) }
    // a door for somebody much bigger, and a door in the door
    q.prism(rect(-11, door - 0.2, 22, 1), 0, 24, GLOOM); wedges(q, 0, 24, door + 0.8, 11, 3, 0.9, 17, [PALE, CUT]); for (const k of [-1, 1]) quoins(q, k * 14, door + 1.6, [-k, -1], 0, 24, 2, PALE, 0); q.add(new T.CylinderGeometry(11, 11, 1, 22, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(0, 24, door + 0.3), SOOT, 30)
    q.prism(rect(-9.4, door + 0.7, 18.8, 0.5), 0, 24, BEAM); q.add(new T.CylinderGeometry(9.4, 9.4, 0.5, 22, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(0, 24, door + 0.95), BEAM, 30)
    for (const y of [3, 11, 19, 26]) { q.prism(rect(-9.2, door + 1.2, 18.4, 0.2), y, y + 0.9, INK); for (let i = -4; i <= 4; i++) if (i) q.add(new T.ConeGeometry(0.45, 1, 6).rotateX(Math.PI / 2).translate(i * 2, y + 0.45, door + 1.8), LIGHT, 40) }
    q.prism(rect(-0.12, door + 1.2, 0.24, 0.1), 0, 33, INK); q.prism(rect(3, door + 1.2, 3, 0.4), 0, 6, RUST); q.prism(rect(4, door + 1.6, 1, 0.1), 4.4, 5, INK)
    for (const k of [-1, 1]) { const x = k * 22; const p: [number, number, number][] = [[x - 4.4, 49, door + 0.8], [x + 4.4, 49, door + 0.8], [x + 4.4, 19, door + 0.8], [x, 13, door + 0.8], [x - 4.4, 19, door + 0.8]]; q.triangles([p[0], p[1], p[2], p[0], p[2], p[3], p[0], p[3], p[4]], RUST); q.line(...p, p[0]); crest(q, x, 37, door + 0.9, 2.6) }
  }), 0, 0)
  s.put(lit((q) => { for (const [x, z, r, high] of top) for (const k of [-1, 1]) slits(q, k * x, z, r, high); for (let i = -3; i <= 3; i++) if (i) q.prism(rect(i * 7 - 0.5, KEEP + 0.02, 1, 0.2), 66, 76 - Math.abs(i), paint('#ff7a1f')) }), 0, 0)
  s.wall(0, KEEP - 3, 94, 21, 190); for (const k of [-1, 1]) s.wall(k * 46, KEEP + 1, 24, 24, 136)
  // His Brightness: a face of gold on the tower. It is asleep. It has always been asleep
  const FACE = { y: 124, z: KEEP - 2.6, r: 13 }
  s.put(thing((q) => {
    for (let i = 0; i < 16; i++) { const [a, w, l] = [(i / 16) * Math.PI * 2, 0.16, i % 2 ? 1.34 : 1.62]; const at = (u: number, n: number): [number, number, number] => [Math.cos(u) * FACE.r * n, Math.sin(u) * FACE.r * n, 0.3]; const t = [at(a - w, 1), at(a, l), at(a + w, 1)]; q.triangles(t, i % 2 ? RUST : GOLD); q.line(...t, t[0]) }
    q.add(new T.CylinderGeometry(FACE.r, FACE.r * 1.04, 1.6, 30).rotateX(Math.PI / 2).translate(0, 0, 0.8), GOLD, 40)
    // a brow, a nose, and a mouth that has given orders
    for (const k of [-1, 1]) bar(q, [k * 1.8, 4.2, 1.9], [k * 9, 7, 1.7], 1.1, RUST)
    bar(q, [0, 3.6, 1.9], [0, -2.4, 2.2], 1.2, RUST)
    bar(q, [-5, -7.2, 1.8], [0, -6.2, 1.9], 0.8, INK); bar(q, [0, -6.2, 1.9], [5, -7.2, 1.8], 0.8, INK)
  }), 0, FACE.z, 0, 0, FACE.y)
  const lids = s.put(thing((q) => { for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { const at = (n: number): [number, number, number] => [k * 5.2 + (n / 3 - 1) * 3, 1.8 - (1 - (n / 3 - 1) ** 2) * 1.5, 1.8]; bar(q, at(i), at(i + 1), 0.6, INK) } }), 0, FACE.z, 0, 0, FACE.y)
  const eyes = s.put(lit((q) => { for (const k of [-1, 1]) { const p = ring(18, 1).map(([a, b]): [number, number, number] => [k * 5.2 + a * 3.1, 1.2 + b * 2, 1.72]); for (let i = 1; i < p.length - 1; i++) q.triangles([p[0], p[i], p[i + 1]], CREAM); q.line(...p, p[0]) } }), 0, FACE.z, 0, 0, FACE.y)
  const irises = s.put(lit((q) => { for (const k of [-1, 1]) { const p = ring(12, 1).map(([a, b]): [number, number, number] => [k * 5.2 + a * 0.75, 1.2 + b * 1.85, 1.86]); for (let i = 1; i < p.length - 1; i++) q.triangles([p[0], p[i], p[i + 1]], INK) } }), 0, FACE.z, 0, 0, FACE.y)
  let [awake, met] = [0, false]
  s.turns.push((dt) => {
    // the first time somebody sets foot on the square, it wants to know who
    if (!met && s.me.z < SQUARE + 38 && s.me.z > KEEP && Math.abs(s.me.x) < W) { met = true; awake = 6; sound.thump(24); s.later(1, () => say('High up on the castle, two eyes open. They look at you. They close again')) }
    awake = Math.max(0, awake - dt)
    eyes.visible = irises.visible = awake > 0
    lids.visible = !eyes.visible
    irises.position.x += (Math.max(-1.7, Math.min(1.7, s.me.x * 0.05)) - irises.position.x) * (1 - Math.exp(-5 * dt))
  })
  s.act(0, KEEP + 11, 8, 'E: knock at the castle', () => { ;[0, 0.35, 0.7].forEach((t) => s.later(t, () => sound.thump(14))); s.later(1.2, () => (awake = 5)); s.later(1.8, () => say(pick(['A flap opens. “You woke him. Nobody wakes him.” It has been like that since 1312', 'A flap opens. “Do you have an appointment?” Far above you, something opens its eyes']))) })

  // the lever: somebody has to, in the evening
  const LEVER = { x: 38, z: KEEP + 30 }
  s.put(thing((q) => {
    q.prism(rect(-3.4, -3.4, 6.8, 6.8), 0, 1.2, LIGHT, STONE)
    q.prism(rect(-1.6, -1, 3.2, 2), 1.2, 3.4, INK)
  }), LEVER.x, LEVER.z, 0, 4.4)
  const arm = s.put(thing((q) => { bar(q, [0, 0, 0], [0, 4.6, 0], 0.36, DARK); q.add(new T.SphereGeometry(0.7, 12, 8).translate(0, 4.8, 0), RUST, 60) }), LEVER.x, LEVER.z, 0, 0, 3)
  s.put(board('THE SUN', 1.5, '#2a1420', '#ffd23f'), LEVER.x, LEVER.z - 3, 0, 0, 11)
  s.put(board('ON                OFF', 1, '#fff3d6', '#2a1420'), LEVER.x, LEVER.z + 1.2, 0, 0, 2.1)
  /** What it looks like without it: everything goes dark, but for the edges of things. */
  const night = new T.Mesh(new T.SphereGeometry(3, 16, 10), still(new T.MeshBasicMaterial({ color: '#0a0613', transparent: true, opacity: 0, side: T.BackSide, depthTest: false, depthWrite: false, fog: false })))
  night.renderOrder = 40
  night.visible = false
  s.sky.push(night)
  let off = 0
  /** Eyes take a moment to get used to it: one comes out of the dark. */
  let arriving = 1.6
  s.turns.push((dt) => {
    off = Math.max(0, off - dt)
    arriving = Math.max(0, arriving - Math.min(dt, 0.05))
    const k = Math.max(arriving / 1.3, Math.min(1, off * 2.5, (5 - off) * 5))
    ;(night.material as T.MeshBasicMaterial).opacity = 0.97 * Math.max(0, Math.min(1, k))
    night.visible = k > 0.01
    arm.rotation.z += ((off > 0.6 ? -0.6 : 0.6) - arm.rotation.z) * (1 - Math.exp(-14 * dt))
  })
  s.act(LEVER.x, LEVER.z + 4, 8, () => (off ? 'You turned off the sun' : wants(story(), 'watch:shift') ? SHIFT[shift] : 'E: pull the lever'), () => {
    if (off) return
    if (wants(story(), 'watch:shift')) {
      if (shift === 'waits') return
      if (shift === 'asked') {
        shift = 'waits'
        return says(['I would look it up for you. But I have got the lever, and one can’t let go of it until somebody else has it. Would you?'], () => { hum(1); s.later(1.9, () => { shift = 'hers'; say('Dame Audley has hummed two notes. She looks at you, and waits') }) })
      }
      if (shift === 'yours') {
        shift = 'waits'
        hum(1.5)
        s.later(1.9, () => hum(0.75))
        return s.later(3.6, () => did('watch:shift'))
      }
      shift = 'waits'
      hum(1.5)
      return s.later(1.7, () => says(['That’s how one does it. Otherwise nobody knows that you’re there.'], () => { dark(); s.later(3, () => (left = true)); s.later(5.4, () => { shift = 'yours'; say('Dame Audley has gone up to the log. Wick is back, and would take the lever, and waits for something') }) }))
    }
    dark()
  })
  /** Where the handing over of the lever has got to: she says what it is about, hums, and waits. Afterwards one does the same with Wick. */
  let shift: 'asked' | 'waits' | 'hers' | 'yours' = 'asked'
  const SHIFT = { asked: 'E: talk to Dame Audley', waits: '', hers: 'E: hum them back', yours: 'E: hum two notes' }
  const hum = (pitch: number) => RELIEF.forEach((hz, i) => s.later(i * 0.55, () => sound.sing(hz * pitch, i ? 1 : 0.6, 0.9)))
  const dark = () => {
    off = 5
    s.later(4.6, () => (awake = 5))
    sound.clang(14)
    sound.warp('drop')
    if (!purse().feats.night) feat('night', 1)
    s.later(1.4, () => say(pick(['The whole town, in the dark: “AAAH.” Then, more quietly: “ooh”', 'Eight minutes from now, eight billion people will look up. Better put it back', 'Somebody whispers: “Is that what they look like? The little ones?”'])))
    s.later(4.4, () => { sound.clang(9); sound.chime(true) })
  }
  s.someone('Wick, who does nights', 'hood', '#8a5a40', '#2f3a5c', LEVER.x - 8, LEVER.z + 3, 0, ['On in the morning, off in the evening. Since 1741, and not one thank you', 'My relief was only getting milk. That was in 1741', 'Do not lean on it. I did, once, in 1859. Their telegraphs threw sparks. I have written to apologize, and have not sent it'], Math.PI)

  // a lamp for it, on a post. Somebody has to hold it up to the lever all the same
  s.put(thing((q) => { bar(q, [0, 0, 0], [0, 7.4, 0], 0.36, BEAM); bar(q, [0, 7.2, 0], [-1.4, 7.2, 0], 0.24, BEAM); q.prism(rect(-1.75, -0.35, 0.7, 0.7), 5.6, 6.8, GOLD, GOLD); q.prism(rect(-1.9, -0.5, 1, 1), 6.8, 7.05, INK) }), LEVER.x + 9, LEVER.z - 1, 0, 0.8)

  // the log: one line for every day since somebody first sat up by a fire down there. It is up on the wall, where one sees something
  const book = { hint: () => (wants(story(), 'watch:read') ? 'E: look for a day that you know' : wants(story(), 'watch:line') ? 'E: look up somebody small, with one shoe' : wants(story(), 'watch:last') ? 'E: read the last line' : 'E: read a line of the log'), do: () => read_() }
  const { audley, cheer, inView, ...upstairs } = watchRoom(s, around, { KEEP, H, book })
  // as long as nobody else does the lever, she stands next to it. She goes up while it is dark
  let left = false
  const stands = (x: number, z: number, y: number, turn: number) => { Object.assign(audley, { x, z, home: [x, z], to: [x, z] }); audley.alien.root.position.set(x, s.high(x, z) + y, z); audley.alien.root.rotation.y = turn }
  const below = () => !left && (wants(story(), 'watch:ask') || wants(story(), 'watch:shift'))
  s.turns.push(() => {
    const [down, is] = [below(), audley.alien.root.position.y < upstairs.up - 1]
    if (down === is) return
    if (down) { pose(audley.alien, null); stands(LEVER.x + 6.4, LEVER.z + 1.4, 0, Math.PI) } else stands(...upstairs.spot, upstairs.up, 0)
  })
  /** Days that somebody from the earth might know, and what else was possible. */
  const DAYS: { line: string; options: [string, string, string]; right: number; says: string }[] = [
    { line: '“They have finished the heap. It has a point. It took them some twenty years, with ropes. We had bets on the ropes.”', options: ['The Great Pyramid', 'A very large sandcastle', 'The Office building something'], right: 0, says: 'All by themselves. People keep saying that it was somebody from out here. We were here, and it was not' },
    { line: '“Fifty thousand of them have sat down in a ring, all at the same time. We sat down as well.”', options: ['A traffic circle', 'The opening of the Colosseum', 'Lunch'], right: 1, says: 'We did not care for what came after it. But they had thought of toilets' },
    { line: '“One of them has come out as far as the moon. We are not allowed to cheer. We cheered.”', options: ['January 1, 1900', 'The first kite', 'July 20, 1969'], right: 2, says: 'Somebody threw a glove. It is still up there. It was my glove' },
  ]
  let day = 0
  /** Whether one has read the day with two lines in it. */
  let lately = false
  const says = (lines: string[], then?: () => void) => { audley.talk = 3; sound.mumble(false); speak('Dame Audley', lines, then ?? null) }
  const look = (first?: string) => {
    const d = DAYS[day % DAYS.length]
    audley.talk = 3
    ask('Dame Audley', [...(first ? [first] : []), d.line, 'And which day was that, where you are from?'], [...d.options], (n) => (n === d.right ? says([d.says + '.'], () => { day++; did('watch:read') }) : look('No. I would have written that differently. Look again.')))
  }
  const read_ = () => {
    const now = story()
    if (been(now, 'chair') && !lately) { lately = true; return says(['“Relieved.”', '“Small wet world. Still lit. I think I’ll stay a bit.”']) }
    if (wants(now, 'watch:read')) return look()
    if (wants(now, 'watch:line')) return says(['Small. One shoe. That is under O, for “out”.', '“One visitor, small, one shoe. Came out where there was no door. Walked on.” I remember it, because we have a rule about people who come out where there is no door. We could not find it.', 'Outward. Past the big striped one. They were in no hurry.'], () => did('watch:line'))
    if (wants(now, 'watch:last')) return says(['That is today. I am not finished.', '“Small wet world. Still lit. One of them has come up to the wall, and asked. We are not allowed to cheer.”'], () => { did('watch:last'); ;[0, 0.15, 0.3, 0.5, 0.75, 1].forEach((t) => s.later(t, () => sound.clang(8 + t * 6))); s.later(1.2, () => sound.chime(true)); s.later(6, () => note('New comic pages: Still Lit. They are under Comics in the menu', 'comics')); awake = 7; cheer(7) })
    sound.tock(0.4)
    say(pick([`Today: ${inView() ? '“Small wet world. Still lit”' : '“Not in view. Presumably still lit”'}`, '“Small wet world. Still lit”', '“They have put wheels under things. It was about time”', '“Shutters closed.” The same line, for seventy years. Dame Audley turns the page', '“Very bright today, by accident. Somebody leaned on the lever. It will not happen again.” Wick looks at the floor', '“A great shadow over a large gray town. One of them had drawn a map of it beforehand, and all of them stood outside and looked up. We have opened the shutters”']))
  }

  // the Order, and what it says in the small print
  const DESK = { x: -38, z: SQUARE + 34 }
  s.put(thing((q) => {
    // a tent with the crest on it
    for (let i = 0; i < 10; i++) { const [a, b] = [i, i + 1].map((n) => (n / 10) * Math.PI * 2); const p = (u: number, r: number, y: number): [number, number, number] => [Math.cos(u) * r, y, Math.sin(u) * r]; const c = i % 2 ? CREAM : RUST; if (i !== 2) { q.triangles([p(a, 9, 0), p(b, 9, 0), p(b, 9, 9), p(a, 9, 0), p(b, 9, 9), p(a, 9, 9)], c); q.line(p(a, 9, 0), p(a, 9, 9)); q.line(p(b, 9, 0), p(b, 9, 9)) } q.triangles([p(a, 10, 8.8), p(b, 10, 8.8), [0, 18, 0]], c); q.line(p(a, 10, 8.8), p(b, 10, 8.8), [0, 18, 0]) }
    bar(q, [0, 0, 0], [0, 22, 0], 0.4, BEAM)
    q.triangles([[0, 21.6, 0], [0, 18.8, 0], [5, 20.2, 0]], GOLD); q.line([0, 21.6, 0], [0, 18.8, 0], [5, 20.2, 0], [0, 21.6, 0])
  }), DESK.x, DESK.z, Math.PI / 2 - 0.0)
  s.wall(DESK.x, DESK.z, 15, 15, 10)
  s.put(thing((q) => { q.prism(rect(-3, -1.2, 6, 2.4), 0, 3.1, LIGHT, BEAM); q.prism(rect(-1.4, -0.8, 2.8, 1.7), 3.12, 3.2, CREAM); for (let i = 0; i < 6; i++) q.line([-1.1, 3.22, -0.6 + i * 0.22], [1.1 - (i % 3) * 0.3, 3.22, -0.6 + i * 0.22]) }), DESK.x + 14, DESK.z, Math.PI / 2, 0)
  s.wall(DESK.x + 14, DESK.z, 2.4, 6, 4)
  s.put(board('THE ORDER OF THE LONG DAY: JOIN TODAY', 1.5, '#2a1420', '#ffd23f'), DESK.x + 10, DESK.z, Math.PI / 2, 0, 11)
  let read = 0
  s.act(DESK.x + 18, DESK.z, 7, () => (purse().feats.knight ? 'E: read the oath again' : ['E: read the oath', 'E: read the small print', 'E: sign it anyway'][read]), () => {
    if (purse().feats.knight) return say('“…and may wear the hat.” There was never a hat. You ask about the hat. They change the subject')
    if (read === 0) { read = 1; return say('“I will keep the day long, the light on and the gate shut.” That sounds reasonable') }
    if (read === 1) { read = 2; return say('“The undersigned gives up: sleeping in, the moon, and the right to complain about summer.” There is more, but it is on fire') }
    feat('knight', 1)
    ;[0, 0.2, 0.4, 0.7].forEach((t, i) => s.later(t, () => sound.chime(i === 3)))
    say('Sir or Madam You, of the Long Day. Everybody claps. You will find out about the meetings')
  })
  const sir = () => (purse().feats.knight ? 'colleague' : 'traveler')
  const knights: [string, number, number, number, number, string[]][] = [
    ['Sir Noon', -7, FRONT + 6, 0, Math.PI, ['Halt! Who goes there? Nobody ever does, so take your time', 'The walls? For the neighbors. We have no neighbors. You see how well it works', 'You came from outside? It is five and a half thousand degrees outside. In here it is only three and a half. It is a dry heat']],
    ['Dame Meridian', 7, FRONT + 6, 0, Math.PI, ['Welcome to Umbra, traveler. It is a sunspot. We say “old town”', 'The spot moves, and gets smaller every year. We do not talk about it at parties']],
    ['Sir Percival Glare', DESK.x + 11.6, DESK.z - 4, 0, -Math.PI / 2, ['Have you thought about your future? It is bright. That is a threat as much as a promise', 'Sign at the bottom. The rest is only words']],
    ['Sir Hugh Midday', -4, SQUARE - 14, 22, 0, ['I have sworn to fight the night. I have never met him', 'This armor? Yes. Yes, it is. Thank you for asking']],
    ['Dame Solstice', 10, KEEP + 24, 10, 0, ['The king sleeps with the curtains open. He is a madman, and we love him', 'I am here for the pension']],
  ]
  const guard = knights.map(([name, x, z, roam, face, lines]) => s.someone(name, 'knight', '#c3b8a8', name.startsWith('Dame') ? '#6b3a5c' : '#b8401f', x, z, roam, lines, face))
  if (been(story(), 'chair')) guard[0].lines = ['I have put it down. Over there. Very carefully. It had been in the same place for a while', 'Halt, who… No. Go on in. There is soup', 'A hundred million days on duty, and I never once sat down. I might, later']
  // none shall pass, and nobody has asked. Then somebody does
  s.turns.push(() => { guard[0].sells = wants(story(), 'watch:ask') ? { hint: 'E: ask about somebody small, with one shoe', do: () => speak('Sir Noon', ['Halt! Who goes… You are asking something?', 'In three hundred thousand years nobody has asked us anything. A tall gentleman with a wheel used to come, and wanted the gate opened. That is not the same. We said no. He was so nice about it.', 'Somebody small, with one shoe. Of course we have seen them. We see everybody. It is in the log. Dame Audley writes it. She is at the lever, behind the square.'], () => did('watch:ask')) } : undefined })
  const folk: [string, string, string][] = [['Old Tallow', '#f0c09a', '#7d6a3a'], ['Marigold', '#c98b6a', '#d98a3c'], ['The night watchman', '#8a5a40', '#3a3550'], ['A child with a kite', '#e8b088', '#4a8fa8'], ['Goodwife Ember', '#f0c09a', '#8a3c24']]
  const talk = ['They say there is a place where it gets dark by itself. Every day! Who pays for that?', 'I saw a cloud once. I kept it as long as I could', 'I have never seen a night. I watch for them. That is the job', 'It went up, and up, and then it was a very small light', 'My cousin moved to a planet. Eight minutes away, and never writes']
  folk.forEach(([name, skin, wear], i) => s.someone(name, 'hood', skin, wear, [-6, 7, -26, 22, 4][i], [GATE - 30, GATE - 54, SQUARE - 12, SQUARE - 8, SQUARE + 24][i], 12, [talk[i], i === 2 ? 'All clear. As ever' : `Mind the light, ${sir()}`]))

  // the country around it. Whatever way one comes from, everything out here points to the town
  type V = [number, number, number]
  const over = (x: number, z: number, y = 0): V => [x, s.high(x, z) + y, z]
  /** A strip along the ground, from spot to spot. */
  const strip = (q: Solid, way: Point[], wide: (n: number) => number, y: number, c: T.Color) => {
    const sides = way.map(([x, z], i): [V, V] => { const [a, b] = [way[Math.max(0, i - 1)], way[Math.min(way.length - 1, i + 1)]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const w = wide(i) / 2; const [u, v] = [(-(b[1] - a[1]) / l) * w, ((b[0] - a[0]) / l) * w]; return [over(x + u, z + v, y), over(x - u, z - v, y)] })
    for (let i = 1; i < sides.length; i++) { const [[a, b], [d, e]] = [sides[i - 1], sides[i]]; q.triangles([a, b, e, a, e, d], c) }
    q.line(...sides.map((p) => p[0])); q.line(...sides.map((p) => p[1]))
  }
  /** Out over the ground, a bit in front of it: from high up both would be as far away. */
  const laid = (o: T.Group, n: number) => { o.traverse((c) => { if (c instanceof T.Mesh) Object.assign(c.material, { polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n * 6 }) }); return o }
  const polar = (a: number, r: number): Point => [Math.sin(a) * r, SHADE.z + Math.cos(a) * r]
  // rivers of fire, from the shore to the moat
  s.root.add(laid(lit((q) => {
    for (let i = 0; i < SHADE.rivers; i++) {
      const way: Point[] = []
      for (let r = 5400; r > 120; r -= r > 900 ? 60 : 20) {
        const [x, z] = polar(riverAt(i, r), r)
        // those at the front end in a crack before they get to the road, and the others run into the moat
        if ((z > MOAT.out[3] && r < 300) || (Math.abs(x) < MOAT.out[2] + 1 && z > MOAT.out[1] - 1 && z < MOAT.out[3])) break
        way.push([x, z])
      }
      strip(q, way, (n) => 34 * (1 - n / way.length) ** 0.7 + 3 + (n % 3), 0.7, paint('#ff7a1f'))
      strip(q, way, (n) => 13 * (1 - n / way.length) ** 0.7 + 0.8, 1, GOLD)
    }
  }), 2))
  // the slopes: tongues of light between the dark, and every one of them points here
  s.root.add(laid(lit((q) => {
    const N = 58
    for (let i = 0; i < N; i++) {
      const [a, tip, wide] = [((i + s.roll() * 0.5) / N) * Math.PI * 2, 4700 + s.roll() * 3600, 0.034 + s.roll() * 0.022]
      for (const [k, c, y] of [[1, '#d9480f', 4], [0.5, '#ff9a2a', 7]] as const) {
        const from = tip + (1 - k) * 2600
        const side = (w: number) => Array.from({ length: 9 }, (_, n): V => { const u = n / 8; const [x, z] = polar(a + w * wide * k * u ** 0.6 * (1 + 0.14 * Math.sin(n * 2 + i)) + Math.sin(u * 3 + i) * 0.012, from + (SHADE.shore + 900 - from) * u); return over(x, z, y) })
        const [l, r] = [side(-1), side(1)]
        for (let n = 1; n < 9; n++) q.triangles([l[n - 1], r[n - 1], r[n], l[n - 1], r[n], l[n]], paint(c))
        q.line(...l); q.line(...r)
      }
    }
  }), 3))
  // and the sea
  s.root.add(laid(lit((q) => {
    const n = 120
    const at = (i: number, r: number): V => { const [x, z] = polar((i / n) * Math.PI * 2, r); return [x, SHADE.sea, z] }
    const shore = (i: number) => SHADE.shore + 700 * Math.sin((i % n) * 0.7) + 500 * Math.sin((i % n) * 2.1)
    for (let i = 0; i < n; i++) q.triangles([at(i, shore(i)), at(i + 1, shore(i + 1)), at(i + 1, 58_000), at(i, shore(i)), at(i + 1, 58_000), at(i, 58_000)], paint('#ff8f1f'))
    q.line(...Array.from({ length: n + 1 }, (_, i) => at(i, shore(i))))
    for (let i = 0; i < 260; i++) { const [a, r, w] = [s.roll() * 6.283, SHADE.shore + 2200 + s.roll() ** 1.6 * 34_000, 500 + s.roll() * 900]; const [x, z] = polar(a, r); const p = ring(9, 1).map(([u, v]): V => [x + u * w * 1.3, SHADE.sea + 5, z + v * w]); for (let k = 1; k < p.length - 1; k++) q.triangles([p[0], p[k], p[k + 1]], paint(i % 3 ? '#ffc93a' : '#f0661a')); q.line(...p, p[0]) }
  }), 1))
  // the one road
  s.root.add(thing((q) => {
    strip(q, Array.from({ length: 200 }, (_, i): Point => [Math.sin(i / 14) * Math.min(60, i * 0.9), 24 + i * 24]), () => 22, 0.35, made('cobbles', DARK, { size: 2, wear: 1 }))
    for (let i = 0; i < 90; i++) for (const k of [-1, 1]) { const z = 30 + i * 24; const n = (z - 24) / 24; const x = Math.sin(n / 14) * Math.min(60, n * 0.9) + k * 11; const y = s.high(x, z); q.prism(rect(x - 1, z - 1.6, 2, 3.2), y - 1, y + 1.6 + (i % 4 ? 0 : 1.4), PALE, CUT) }
  }))
  for (const [z, text] of [[150, 'UMBRA, STRAIGHT ON'], [430, 'YOU CANNOT MISS IT'], [820, 'SHIPS: FLY LOWER, WE LIKE A CHALLENGE'], [1500, 'TURN BACK. NO? THEN STRAIGHT ON'], [2600, 'UMBRA, HALF A MILE. MIND THE SUN']] as const) {
    s.put(board(text, 3, '#2a1420', '#f3dcb2'), 26, z, 0, 0, 9); s.put(thing((q) => { for (const k of [-3, 3]) bar(q, [k, -2, 0], [k, 8, 0], 0.7, BEAM) }), 26, z - 0.4)
  }
  // farms, where they grow shade. It has to be picked before noon, which is always
  for (const [i, [a, r]] of SHADE.farms.entries()) {
    const [x, z] = polar(a, r)
    s.put(thing((q) => house(q, 20, 17, 18, roofs[i % 4], plasters[(i + 1) % 4])), x, z, Math.atan2(-x, SHADE.z - z), 13)
    s.root.add(thing((q) => {
      for (let u = 0; u < 9; u++) for (let v = 0; v < 6; v++) {
        const [px, pz] = [x + 30 + u * 13, z - 34 + v * 13]
        const y = s.high(px, pz)
        const h = 4 + ((u * 7 + v * 3 + i) % 5) * 0.8
        q.add(new T.CylinderGeometry(0.2, 0.25, h, 6).translate(px, y + h / 2, pz), BEAM, 60); q.add(new T.ConeGeometry(4.4, 1.9, 8).translate(px, y + h + 0.5, pz), (u + v) % 3 ? SLATE : paint('#6b3a5c'), 30)
        const p = ring(8, 4.6).map(([b, c]): Point => [px + b, pz + c]); q.flat(p, () => y + 0.12, INK)
      }
      for (const [b, c] of [[20, -44], [146, -44], [146, 44], [20, 44]]) { const y = s.high(x + b, z + c); q.prism(rect(x + b - 1, z + c - 1, 2, 2), y - 1, y + 6, BEAM) }
    }))
    s.someone(['Farmer Dusk', 'Goody Gloam', 'Old Parasol', 'Young Parasol', 'Dimity', 'Farmer Dimmer', 'Aunt Eclipse', 'Uncle Blot'][i], 'hood', ['#c98b6a', '#8a5a40', '#f0c09a'][i % 3], ['#6b3a5c', '#7d6a3a', '#8a3c24'][i % 3], x + 24, z, 10, [['A good harvest. Black as anything. Feel the weight of it', 'You plant a small one, you water it with the light off, and you wait', 'Umbra? Walk toward the big frightening thing until it is in front of you', 'We had a cloud over the lower field once. My father cried'][i % 4], 'Everything out here belongs to the castle. The castle has never come to look'])
  }
  outskirts(s, (q, w, d, high, i) => house(q, w, d, high, roofs[i % 4], plasters[(i + 1) % 4]))
  // the outer ring: towers that see each other, and behind them the ones who do not blink
  for (let i = 0; i < 10; i++) {
    const [x, z] = polar(((i + 0.5) / 10) * Math.PI * 2, 1700 + (i % 3) * 120)
    s.put(thing((q) => { tower(q, 0, 0, 15, 120, made('scales', SLATE, { size: 5, wear: 1 })); q.prism(rect(-26, -26, 52, 52), -8, 14, stone(SOOT, 5), stone(BASALT, 5)) }), x, z, 0, 36)
    s.put(lit((q) => { for (const a of [0, 2.1, 4.2]) for (const u of [0.35, 0.6, 0.85]) q.add(new T.BoxGeometry(2, 8, 0.8).translate(0, 120 * u, 15.6).rotateY(a), paint('#ffb52a'), 90) }), x, z)
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2
    const [x, z] = polar(a, 3900)
    s.put(thing(colossus), x, z, a, 0, -14).scale.setScalar(9)
    s.put(lit((q) => { for (const e of [-1, 1]) q.prism(rect(e * 1.6 - 1.1, 3.5, 2.2, 0.6), 46, 46.9, GOLD) }), x, z, a, 0, -14).scale.setScalar(9)
    s.wall(x, z, 175, 165, 500, a)
  }
  // a lighthouse, the other way around: it shines dark, and one sees that from everywhere
  const beam = still(new T.MeshBasicMaterial({ color: '#2a0d18', transparent: true, opacity: 0.62, side: T.DoubleSide, fog: false, depthWrite: false }))
  const column = new T.Mesh(new T.CylinderGeometry(150, 3, 9000, 20, 1, true).translate(0, 4500 + 222, 0), beam)
  column.position.set(0, s.high(0, KEEP - 9), KEEP - 9)
  s.root.add(column)
  s.turns.push((_, t) => (beam.opacity = 0.62 + 0.08 * Math.sin(t * 1.1)))

  // the sky: tongues of fire that stand up behind the walls, bend over and fall back, as tall as planets
  const arcs = new T.Group()
  const loop = (a: number, wide: number, high: number, thick: number, color: string, far: number, lean: number) => {
    const m = still(new T.MeshBasicMaterial({ color, side: T.DoubleSide, fog: false, depthWrite: false }))
    const n = 46
    const p: number[] = []
    const index: number[] = []
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * Math.PI
      const w = thick * (0.25 + 0.75 * Math.sin(u) ** 0.6) * (0.8 + 0.2 * Math.sin(i * 1.9 + a * 7))
      const [x, y] = [-Math.cos(u) * wide + Math.sin(u) * lean, Math.sin(u) ** 0.8 * high]
      const [nx, ny] = [-Math.cos(u), Math.sin(u)]
      p.push(x + nx * w, y + ny * w, 0, x - nx * w, y - ny * w, 0)
      if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    }
    // the feet go on below, where the ground hides them, or they would hang in the air for whoever is high up
    for (const i of [1, 4, n * 6 + 1, n * 6 + 4]) p[i] -= 4000
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setIndex(index)
    const o = new T.Mesh(g, m)
    o.renderOrder = -49 - far / 10_000
    o.position.set(Math.sin(a) * far, -300, -Math.cos(a) * far)
    o.rotation.y = -a
    arcs.add(o)
    return o
  }
  const all: [T.Mesh, number][] = []
  for (const [a, w, h, k, l] of [[-0.5, 900, 2600, 120, 260], [0.32, 1300, 3300, 150, -420], [1.15, 800, 1900, 100, 200], [-1.5, 1200, 2700, 130, -300], [2.2, 1100, 2900, 140, 350], [3.1, 900, 2100, 110, 0], [-2.4, 1400, 3400, 150, 300]]) {
    all.push([loop(a, w * 1.12, h * 1.05, k * 2.1, '#ff7a1f', 7600, l), a], [loop(a, w, h, k, '#ffd62e', 7500, l), a])
    all.push([loop(a + 0.2, w * 0.45, h * 0.42, k * 0.7, '#ffb52a', 7400, -l * 0.3), a + 2])
  }
  s.sky.push(arcs)
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) s.turns.push((_, t) => all.forEach(([o, a]) => o.scale.set(1 + 0.03 * Math.sin(t * 0.21 + a * 3), 1 + 0.07 * Math.sin(t * 0.33 + a * 5), 1)))
}
