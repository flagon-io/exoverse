/**
 * The fort at the end of the harbor of Alexandria, as far as it is over the water: walls and towers the color of honey, the keep in the
 * middle of them, the rocks around it, and the blocks of concrete that keep the waves off. It is drawn after the real one, and it is not a
 * copy of it. All of its numbers are in rules/places/pharos.ts, and what is under water and under the fort in pharos-in.ts.
 */
import * as T from 'three'
import { BASE, BREAKWATER, CLIFF, dot, GATE, KEEP, keepAt, pharosSolids, QUAY, round, STAIR, TOWERS, WALL, WALLS, YARD } from '@/rules/places/pharos'
import { rect } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { made } from '@/engine/paint/finishes'
import type { Kit } from '@/scene/earth/landmarks'
import { type Corner, LAMP_PAINT, type Solid, windowPaint } from '@/engine/paint/solid'

const { sin, cos, PI, hypot, round: near } = Math
const paint = (c: string) => new T.Color(c)
const HONEY = made('ashlar', '#e0bb7e', { size: 2, wear: 2 })
const [LIGHT, TRIM, SHADE, DARK, WOOD, GRANITE] = ['#ecd09b', '#f0d9a8', '#b98f58', '#3b3640', '#7a4d30', '#b4705c'].map(paint)
const PAVED = made('ashlar', '#d9c08f', { size: 5, wear: 1 })
const ROCKS = ['#c4ad83', '#b39c76', '#d2bd94'].map(paint)
const CONCRETE = [made('concrete', '#b9b7ad', { wear: 2 }), made('concrete', '#a9a89f', { wear: 2 })]

/** One stone on top of a wall, round at its head. */
function merlon(k: Kit, x: number, z: number, way: number, y: number, fine: boolean) {
  const [w, h, d] = [3.2, 3.8, 1.8]
  if (!fine) return
  const side: [number, number][] = [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.62], [w * 0.3, h * 0.92], [0, h], [-w * 0.3, h * 0.92], [-w / 2, h * 0.62]]
  k.s.add(new T.ExtrudeGeometry(new T.Shape(side.map(([u, v]) => new T.Vector2(u, v))), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2).rotateY(-way).translate(x, y, z), LIGHT, 35)
}
/** A piece of wall, wider at its foot, with a ledge near its top and slits to look out of. */
function curtain(k: Kit, [a, b]: [Point, Point], fine: boolean) {
  const l = hypot(b[0] - a[0], b[1] - a[1])
  const [u, v] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  const at = (t: number, y: number, d: number): Corner => [a[0] + u * t + v * d, y, a[1] + v * t - u * d]
  const h = WALL.thick / 2
  const skin: [number, number][] = [[-1, h + 2.6], [9, h], [WALL.high, h]]
  for (let i = 0; i < 2; i++) k.quad(at(0, skin[i][0], skin[i][1]), at(l, skin[i][0], skin[i][1]), at(l, skin[i + 1][0], skin[i + 1][1]), at(0, skin[i + 1][0], skin[i + 1][1]), HONEY)
  k.quad(at(l, YARD, -h), at(0, YARD, -h), at(0, WALL.high, -h), at(l, WALL.high, -h), HONEY)
  k.quad(at(0, WALL.high, h), at(l, WALL.high, h), at(l, WALL.high, -h), at(0, WALL.high, -h), PAVED)
  k.s.line(at(0, WALL.high, h), at(l, WALL.high, h)); k.s.line(at(0, WALL.high, -h), at(l, WALL.high, -h)); k.s.line(at(0, 9, h), at(l, 9, h))
  if (!fine) return
  // a ledge under the stones on top
  k.quad(at(0, 23.4, h), at(l, 23.4, h), at(l, 24.2, h + 0.7), at(0, 24.2, h + 0.7), SHADE)
  k.quad(at(0, 24.2, h + 0.7), at(l, 24.2, h + 0.7), at(l, 25, h), at(0, 25, h), TRIM)
  k.s.line(at(0, 24.2, h + 0.7), at(l, 24.2, h + 0.7))
  const way = Math.atan2(v, u)
  for (let i = 0, n = near(l / 6.2); i < n; i++) { const [x, , z] = at(((i + 0.5) / n) * l, 0, h - 1); merlon(k, x, z, way, WALL.high, true) }
  // lamps on the wall, for the ships and for whoever has lost their way
  for (let i = 0, n = near(l / 60); i < n; i++) { const [x, , z] = at(((i + 0.5) / n) * l, 0, h + 0.7); k.box(x, z, 0.9, 0.9, 20, 21.7, LAMP_PAINT, false, (way * 180) / PI) }
  for (let i = 1, n = near(l / 26); i < n; i++) { const t = (i / n) * l; k.quad(at(t - 0.45, 13.5, h + 0.06), at(t + 0.45, 13.5, h + 0.06), at(t + 0.45, 18.5, h + 0.06), at(t - 0.45, 18.5, h + 0.06), DARK, true) }
}
function drum(k: Kit, x: number, z: number, r: number, low: number, high: number, fine: boolean, foot = 1.12) {
  const n = fine ? near(12 + r) : 10
  const ring = (rr: number, y: number) => round(x, z, rr, n).map(([p, q]): Corner => [p, y, q])
  k.loft([ring(r * foot, low), ring(r, low + 9), ring(r, high)], HONEY, false)
  k.s.triangles(ring(r, high).flatMap((p, i, all): Corner[] => [[x, high, z], all[(i + 1) % n], p]), PAVED)
  k.s.line(...ring(r, high), ring(r, high)[0])
  if (!fine) return
  k.loft([ring(r, high - 4), ring(r + 0.8, high - 3), ring(r, high - 2)], (j) => (j ? TRIM : SHADE), false)
  k.s.line(...ring(r + 0.8, high - 3), ring(r + 0.8, high - 3)[0])
  const m = near((2 * PI * r) / 6)
  for (let i = 0; i < m; i++) { const a = (i / m) * 2 * PI; merlon(k, x + cos(a) * (r - 1), z + sin(a) * (r - 1), a + PI / 2, high, true) }
}
/** An opening with a pointed head. at: along the wall, up, and out of it. */
function arch(k: Kit, at: (u: number, y: number, d: number) => Corner, u: number, y: number, w: number, h: number, d: number, c: T.Color) {
  const head: [number, number][] = [[-1, 0], [1, 0], [1, 0.62], [0.72, 0.82], [0, 1], [-0.72, 0.82], [-1, 0.62]]
  const p = head.map(([a, b]) => at(u + (a * w) / 2, y + b * h, d))
  k.s.triangles(p.slice(1, -1).flatMap((q, i): Corner[] => [p[0], q, p[i + 2]]), c)
  k.s.line(...p, p[0])
}
function keep(k: Kit, fine: boolean) {
  const [h, top] = [KEEP.half, YARD + KEEP.high]
  for (let way = 0; way < 4; way++) {
    // the four sides, each with its front towards whoever looks at it
    const at = (u: number, y: number, d: number): Corner => { const [p, q] = way === 0 ? [u, h + d] : way === 1 ? [h + d, -u] : way === 2 ? [-u, -h - d] : [-h - d, u]; const [x, z] = keepAt(p, q); return [x, y, z] }
    k.quad(at(-h, YARD, 0), at(h, YARD, 0), at(h, top, 0), at(-h, top, 0), HONEY)
    k.s.line(at(-h, top, 0), at(h, top, 0))
    if (!fine) continue
    for (const y of [YARD + 20, YARD + 39, top - 5]) { k.quad(at(-h, y, 0), at(h, y, 0), at(h, y + 0.9, 0.8), at(-h, y + 0.9, 0.8), SHADE); k.quad(at(-h, y + 0.9, 0.8), at(h, y + 0.9, 0.8), at(h, y + 1.8, 0), at(-h, y + 1.8, 0), TRIM); k.s.line(at(-h, y + 0.9, 0.8), at(h, y + 0.9, 0.8)) }
    for (let i = 0; i < 13; i++) { const [x, , z] = at(-34 + (68 * i) / 12, 0, -1); merlon(k, x, z, ((KEEP.turn * PI) / 180) + (way % 2 ? PI / 2 : 0), top, true) }
    for (const [y, all] of [[YARD + 7, way ? [-24, 0, 24] : [-26, 26]], [YARD + 26, [-26, -9, 9, 26]], [YARD + 44, [-26, -9, 9, 26]]] as const) for (const u of all) {
      arch(k, at, u, y - 0.8, 4.6, 9.4, 0.1, TRIM); arch(k, at, u, y, 2.9, 7.6, 0.2, windowPaint(0.2 + 0.6 * dot(u + y + way)))
      for (const e of [-0.7, 0, 0.7]) k.s.line(at(u + e, y, 0.24), at(u + e, y + 6, 0.24))
    }
    if (way) continue
    // the door, between posts of red granite that stood somewhere else before
    arch(k, at, 0, YARD, 19, 25, 0.3, TRIM); arch(k, at, 0, YARD, 15, 22, 0.45, SHADE)
    for (const e of [-1, 1]) { const m = keepAt(e * 5, h + 1.1); k.box(m[0], m[1], 2, 1.4, YARD, YARD + 11, GRANITE, false, KEEP.turn) }
    const [mx, mz] = keepAt(0, h + 1.1)
    k.box(mx, mz, 13, 1.6, YARD + 11, YARD + 13, GRANITE, false, KEEP.turn)
    k.quad(at(-4, YARD, 0.55), at(4, YARD, 0.55), at(4, YARD + 11, 0.55), at(-4, YARD + 11, 0.55), WOOD, true)
    k.s.line(at(0, YARD, 0.6), at(0, YARD + 11, 0.6))
    for (const y of [2.4, 5.4, 8.4]) k.quad(at(-3.7, YARD + y, 0.6), at(3.7, YARD + y, 0.6), at(3.7, YARD + y + 0.5, 0.6), at(-3.7, YARD + y + 0.5, 0.6), DARK)
    // and over it a bay to look down from
    const [bx, bz] = keepAt(0, h + 1.8)
    k.box(bx, bz, 13, 3.6, YARD + 39, YARD + 49, HONEY, false, KEEP.turn)
    for (const e of [-4.4, 0, 4.4]) { const [cx, cz] = keepAt(e, h + 1.4); k.box(cx, cz, 1.6, 2.6, YARD + 36, YARD + 39, SHADE, false, KEEP.turn); arch(k, at, e, YARD + 41, 2, 5, 3.66, DARK) }
  }
  k.s.flat([[-h, -h], [h, -h], [h, h], [-h, h]].map(([u, v]) => keepAt(u, v)), () => top, PAVED)
  for (const u of [-1, 1]) for (const v of [-1, 1]) {
    const [x, z] = keepAt(u * h, v * h)
    drum(k, x, z, KEEP.corner, YARD - 1, top + 8, fine, 1.06)
    if (fine) for (const y of [YARD + 14, YARD + 34, YARD + 50]) for (const t of [0.25, 1.1, -0.6]) { const a = Math.atan2(v, u) + t; const o = (e: number, yy: number): Corner => [x + cos(a) * (KEEP.corner + 0.12) - sin(a) * e, yy, z + sin(a) * (KEEP.corner + 0.12) + cos(a) * e]; k.quad(o(-0.45, y), o(0.45, y), o(0.45, y + 5), o(-0.45, y + 5), DARK, true) }
  }
}
function gate(k: Kit) {
  const { x, z, half, steps, run } = GATE
  for (let i = 0; i < steps; i++) k.box(x, z + (i + 0.5) * run, half * 2, run, -1, YARD - (i + 1) * (YARD / (steps + 1)), i % 2 ? PAVED : LIGHT)
  k.box(x, z - 2, half * 2, 5, YARD - 2, YARD, PAVED)
  for (const e of [-1, 1]) {
    k.box(x + e * (half + 1), z + (steps * run) / 2, 2, steps * run + 1, -1, YARD * 0.5, HONEY)
    k.box(x + e * (half + 5), z - 0.4, 10, 13, -1, WALL.high + 7, HONEY, true)
    for (let i = 0; i < 2; i++) merlon(k, x + e * (half + 2.6 + i * 4.6), z + 5, 0, WALL.high + 7, true)
    k.box(x + e * (half + 1.6), z + 6.6, 0.8, 0.8, YARD + 7, YARD + 8.6, LAMP_PAINT)
  }
  // the wall over the way through, on an arch
  const at = (u: number, y: number, d: number): Corner => [x + u, y, z + d]
  for (const d of [4.2, -4.2]) for (let i = 0; i < 8; i++) {
    const p = (j: number): [number, number] => [-half + (half * 2 * j) / 8, YARD + 10 + 5.4 * (1 - Math.abs(j / 4 - 1) ** 1.7)]
    const [a, b] = [p(i), p(i + 1)]
    k.quad(at(a[0], a[1], d), at(b[0], b[1], d), at(b[0], WALL.high + 4, d), at(a[0], WALL.high + 4, d), HONEY); k.s.line(at(...a, d), at(...b, d))
    if (d > 0) k.quad(at(a[0], a[1], 4.2), at(b[0], b[1], 4.2), at(b[0], b[1], -4.2), at(a[0], a[1], -4.2), SHADE)
  }
  k.quad(at(-half, WALL.high + 4, 4.2), at(half, WALL.high + 4, 4.2), at(half, WALL.high + 4, -4.2), at(-half, WALL.high + 4, -4.2), PAVED, true)
}
function palm(s: Solid, x: number, y: number, z: number, high: number, n: number) {
  const [bark, leaves] = [paint('#94744e'), ['#5b8a45', '#6f9c4b', '#4a7a42'].map(paint)]
  const lean = (dot(n * 2.1) - 0.5) * 3
  for (let i = 0; i < 4; i++) s.add(new T.CylinderGeometry(0.85 - i * 0.06, 0.95 - i * 0.06, high / 4, 7).translate(x + (lean * (i + 0.5)) / 4, y + (high * (i + 0.5)) / 4, z), bark, 40)
  for (let i = 0; i < 13; i++) {
    const [a, l] = [(i / 13) * 2 * PI + n, 9 + 2 * dot(i + n)]
    const on = (t: number, w: number): Corner => [x + lean + cos(a) * l * t - sin(a) * w, y + high + 4.6 * t - 9 * t * t, z + sin(a) * l * t + cos(a) * w]
    s.triangles([on(0, 0), on(0.4, 1.1), on(0.4, -1.1), on(0.4, 1.1), on(1, 0), on(0.4, -1.1)], leaves[i % 3])
    s.line(on(0, 0), on(0.4, 0), on(1, 0))
  }
}
/** Points every so many feet along a line, each with the way out of it to the left. */
export const along = (line: Point[], each: number) => line.slice(1).flatMap((b, i) => { const a = line[i]; const l = hypot(b[0] - a[0], b[1] - a[1]); const n = Math.max(1, near(l / each)); return Array.from({ length: n }, (_, j) => { const t = (j + 0.5) / n; return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, out: [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] as Point, way: Math.atan2(b[1] - a[1], b[0] - a[0]) } }) })
/** The blocks that keep the waves off: those over the water, or those under it. */
export function cubes(s: Solid, over: boolean, paints: T.Color[]) {
  for (const [i, p] of along(BREAKWATER, 10.5).entries()) for (let row = 0; row < (over ? 1 : 3); row++) {
    const n = i * 3.7 + row * 11
    const [size, y, d] = [9.6, over ? 0 : -26 + row * 8.7, 4.6 - (over ? 0 : (2 - row) * 1.6) + dot(n) * 1.6]
    const g = new T.BoxGeometry(size, over ? 4.2 + dot(n + 2) * 1.6 : 8.7, size).translate(0, over ? 2.1 : 4.3, 0)
    if (over) { const at = g.getAttribute('position'); for (let v = 0; v < at.count; v++) if (at.getY(v) < 0.3) at.setY(v, 0.1) }
    s.add(g.rotateY(-p.way + (dot(n + 1) - 0.5) * 0.5).translate(p.x + p.out[0] * d, y, p.z + p.out[1] * d), paints[(i + row) % paints.length], 30)
  }
}
function rocks(k: Kit, fine: boolean) {
  k.s.flat(QUAY.outline, () => QUAY.high, made('rubble', '#cbb48a', { size: 3, wear: 1 }))
  QUAY.outline.forEach((a, i) => { const b = QUAY.outline[(i + 1) % QUAY.outline.length]; k.quad([a[0], -0.3, a[1]], [b[0], -0.3, b[1]], [b[0], QUAY.high, b[1]], [a[0], QUAY.high, a[1]], ROCKS[1]); k.s.line([a[0], QUAY.high, a[1]], [b[0], QUAY.high, b[1]]) })
  for (const [n, y] of [[0, 1.5], [1, 0.75]] as const) k.s.prism(rect(152, 92 + n * 1.6, 60, 1.7), -0.5, y, LIGHT, SHADE)
  if (!fine) return
  // lumps along the edge, and nothing where the stairs go down
  const edge = [...along([[212, 92], [207, 45], [198, 12]], 8), ...along(CLIFF[0].slice(0, -1), 7), ...along([[142, -98], [142, -124]], 7), ...along(CLIFF[1].slice(1), 7), ...along([[75, -240], [48, -236], [30, -160]], 9)]
  for (const [i, p] of edge.entries()) {
    if (Math.abs(p.z - STAIR.z) < STAIR.half + 3) continue
    const r = 2 + 2.4 * dot(i * 1.7)
    const g = new T.IcosahedronGeometry(r, 0).scale(1.25, 0.6, 1).rotateY(i * 1.9).translate(p.x + p.out[0] * -0.4, 0.75 + 0.5 * dot(i * 2.3), p.z + p.out[1] * -0.4)
    // what is under water is drawn with the sea
    const at = g.getAttribute('position')
    for (let v = 0; v < at.count; v++) at.setY(v, Math.max(0.1, at.getY(v)))
    k.s.add(g, ROCKS[i % 3], 40)
  }
  k.box(STAIR.x - 2.5, STAIR.z, 5, STAIR.half * 2, -0.2, QUAY.high + 0.03, LIGHT)
  for (let i = 0; i < 2; i++) k.box(STAIR.x + (i + 0.5) * STAIR.run, STAIR.z, STAIR.run, STAIR.half * 2, -0.02, QUAY.high - (i + 1) * STAIR.rise, i ? SHADE : TRIM)
  // iron rings and a pole with a lamp, for whoever comes with a boat
  for (const e of [-1, 1]) { k.drum(STAIR.x - 1.4, STAIR.z + e * (STAIR.half + 1.2), 0.45, QUAY.high, QUAY.high + 2.4, DARK, 8); k.solid(round(STAIR.x - 1.4, STAIR.z + e * (STAIR.half + 1.2), 0.45, 6), QUAY.high, QUAY.high + 2.4) }
  k.drum(STAIR.x - 6, STAIR.z + 9, 0.28, QUAY.high, QUAY.high + 11, DARK, 7); k.box(STAIR.x - 6, STAIR.z + 9, 1.2, 1.2, QUAY.high + 11, QUAY.high + 12.6, LAMP_PAINT)
}
function fort(k: Kit, fine: boolean) {
  k.s.flat(BASE, () => YARD, PAVED)
  for (const w of WALLS) curtain(k, w, fine)
  for (const [x, z, r, high] of TOWERS) drum(k, x, z, r, -1, high, fine)
  keep(k, fine)
  rocks(k, fine)
  cubes(k.s, true, CONCRETE)
}
export function pharos(k: Kit) {
  fort(k, true)
  gate(k)
  // rooms with vaults along the wall in the west, and palms in the yard
  for (let i = 0; i < 5; i++) {
    const [x, z] = [-196, 60 + i * 34]
    k.box(x, z, 30, 32, YARD, YARD + 12, HONEY, true)
    k.s.add(new T.CylinderGeometry(15, 15, 32, 14, 1, false, -PI / 2, PI).scale(1, 1, 0.42).rotateX(-PI / 2).rotateY(0).translate(x, YARD + 12, z), LIGHT, 40)
    arch(k, (u, y, d) => [x + 15 + d, y, z - u], 0, YARD, 10, 10.5, 0.12, DARK)
  }
  for (const [i, [x, z, h]] of ([[-120, 140, 30], [-96, 172, 25], [-20, 210, 32], [30, 176, 27], [70, 236, 30], [90, 110, 26], [-140, 236, 28], [20, 268, 24]] as const).entries()) { palm(k.s, x, YARD, z, h, i + 3); k.solid(round(x, z, 1, 6), YARD, YARD + h) }
  k.blocks.push(...pharosSolids())
}
/** The same for whoever is a mile away. */
export function pharosFar(k: Kit) { fort(k, false) }
