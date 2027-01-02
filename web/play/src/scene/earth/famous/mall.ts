/** The Washington Monument, the Lincoln Memorial and the pool between them. Their measurements are in rules/places/mall.ts, and what one sees in the water is in calm.ts. */
import * as T from 'three'
import { rect } from '@/rules/home/house'
import { dice } from '@/rules/base/rough'
import { LINCOLN, OBELISK, POOL } from '@/rules/places/mall'
import { made } from '@/engine/paint/finishes'
import { write } from '@/engine/paint/letters'
import { type Corner, LAMP_PAINT, roomPaint } from '@/engine/paint/solid'
import type { Kit } from '@/scene/earth/landmarks'

const paint = (c: string) => new T.Color(c)
const { cos, sin, PI } = Math
const square = (half: number, y: number): Corner[] => [[-half, y, -half], [half, y, -half], [half, y, half], [-half, y, half]]

// ---------- the obelisk ----------
export function obelisk(k: Kit) {
  const { foot, neck, shoulder, top, changed, flags, ring } = OBELISK
  const wide = (y: number) => foot + ((neck - foot) * y) / shoulder
  const [old, late] = [made('ashlar', '#f0e8d8', { size: 6 }), made('ashlar', '#ddd0ba', { size: 6 })]
  // they ran out of money a third of the way up, and the quarry had moved on
  k.loft([square(foot, 0), square(wide(changed), changed)], old); k.loft([square(wide(changed), changed), square(neck, shoulder)], late)
  k.loft([square(neck, shoulder), square(2.2, top - 7)], paint('#efe6d4')); k.loft([square(2.2, top - 7), square(0.05, top)], paint('#c3c8cc'))
  k.solid(rect(-foot, -foot, 2 * foot, 2 * foot), 0, shoulder)
  // two small windows on each side, and a red light over each pair of them
  for (let way = 0; way < 4; way++) {
    const at = (u: number, y: number, d: number): Corner => { const w = y > shoulder ? neck - ((y - shoulder) / (top - shoulder)) * neck : wide(y); return ([[u, y, w + d], [w + d, y, -u], [-u, y, -w - d], [-w - d, y, u]] as Corner[])[way] }
    for (const e of [-1, 1]) { k.quad(at(e * 5.6 - 1.5, 504, 0.3), at(e * 5.6 + 1.5, 504, 0.3), at(e * 5.6 + 1.5, 507, 0.3), at(e * 5.6 - 1.5, 507, 0.3), paint('#3b4450'), true); k.s.add(new T.SphereGeometry(0.7, 8, 6).translate(...at(e * 5.6, 509.4, 0.4)), roomPaint('#e0402f'), 80) }
    if (way) continue
    // the door, which looks at the Capitol
    k.quad(at(-5.4, 0, 0.5), at(5.4, 0, 0.5), at(5.4, 16.6, 0.5), at(-5.4, 16.6, 0.5), paint('#e2d8c4'), true); k.quad(at(-3.6, 0, 0.9), at(3.6, 0, 0.9), at(3.6, 13, 0.9), at(-3.6, 13, 0.9), paint('#5f4a34'), true); k.s.line(at(0, 0, 1), at(0, 13, 1))
    k.quad(at(-6.4, 16.6, 1.4), at(6.4, 16.6, 1.4), at(6.4, 18.2, 1.4), at(-6.4, 18.2, 1.4), paint('#efe6d4'), true)
  }
  // ---------- the plaza, and a flag for each state
  const circle = (r: number, n = 72): [number, number][] => Array.from({ length: n }, (_, i) => [cos((i / n) * PI * 2) * r, sin((i / n) * PI * 2) * r])
  k.s.flat(circle(ring + 22), () => 0.06, made('ashlar', '#d3cabb', { size: 7 })); k.s.flat(circle(ring - 4), () => 0.1, made('ashlar', '#e6ddcc', { size: 7 })); k.s.flat(circle(62), () => 0.14, made('ashlar', '#d3cabb', { size: 5 }))
  for (const r of [ring + 22, ring - 4, 62]) k.s.line(...[...circle(r), circle(r)[0]].map(([x, z]): Corner => [x, 0.18, z]))
  const [pole, red, white, blue] = ['#c3c8cc', '#c33a3a', '#fbf6ea', '#2f4a86'].map(paint)
  for (let i = 0; i < flags; i++) {
    const a = ((i + 0.5) / flags) * PI * 2
    const [x, z] = [cos(a) * ring, sin(a) * ring]
    k.drum(x, z, 0.9, 0, 0.9, paint('#b9ae9c'), 8); k.bar([x, 0.9, z], [x, 25, z], 0.36, pole); k.s.add(new T.SphereGeometry(0.42, 8, 6).translate(x, 25.3, z), paint('#e0b04a'), 80)
    // all of them in one wind, and none at the same moment of it
    const cloth = (u: number, v: number): Corner => [x + u * 0.94, 24.6 - v - u * 0.1, z + u * 0.34 + sin(u * 0.85 + i * 1.3) * 0.5 * (u / 8)]
    for (let n = 0; n < 4; n++) for (let m = 0; m < 7; m++) k.quad(cloth(n * 2, m * 0.75), cloth(n * 2 + 2, m * 0.75), cloth(n * 2 + 2, m * 0.75 + 0.75), cloth(n * 2, m * 0.75 + 0.75), n < 2 && m < 4 ? blue : m % 2 ? white : red)
    k.s.line(cloth(0, 0), cloth(2, 0), cloth(4, 0), cloth(6, 0), cloth(8, 0), cloth(8, 5.25), cloth(6, 5.25), cloth(4, 5.25), cloth(2, 5.25), cloth(0, 5.25), cloth(0, 0))
  }
  // benches of marble around it, with room to walk in between
  for (let i = 0; i < 16; i++) if (i % 4 !== 3) { const a = ((i + 0.5) / 16) * PI * 2; k.box(cos(a) * 74, sin(a) * 74, 20, 2.6, 0, 1.7, paint('#efe6d4'), true, (a * 180) / PI + 90) }
}

// ---------- the memorial ----------
/** He sits, 19 feet of him, and has been looking at the water since 1922. y: what he sits on; his front is +z. */
function seated(k: Kit, y: number, z: number) {
  const [marble, chair, deep] = [roomPaint('#fbf6ea'), roomPaint('#eee6d6'), roomPaint('#d6ccba')]
  const at = (u: number, v: number, w: number): Corner => [u, y + v, z + w]
  const ball = (u: number, v: number, w: number, r: number, a: number, b: number, d: number, c = marble, n = 14) => k.s.add(new T.SphereGeometry(r, n, Math.round(n * 0.7)).scale(a, b, d).translate(...at(u, v, w)), c, 80)
  const limb = (a: Corner, b: Corner, r0: number, r1: number, c = marble) => { const [p, q] = [new T.Vector3(...at(...a)), new T.Vector3(...at(...b))]; const way = q.clone().sub(p); k.s.add(new T.CylinderGeometry(r1, r0, way.length(), 12).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.clone().normalize())).translate(...(p.add(q).multiplyScalar(0.5).toArray() as Corner)), c, 60) }
  const body = (rings: [v: number, w: number, rx: number, rz: number][], c = marble, n = 18) => k.loft(rings.map(([v, w, rx, rz]) => Array.from({ length: n }, (_, i): Corner => { const a = (i / n) * PI * 2; return at(cos(a) * rx, v, w + sin(a) * rz) })), c, false)
  const block = (u: number, w: number, wide: number, long: number, v0: number, v1: number, c = chair) => k.box(u, z + w, wide, long, y + v0, y + v1, c)
  // the chair: a back with a flag over it, and arms that end in a bundle of rods
  block(0, -3.6, 11.4, 1.8, 0, 12.6); block(0, -3.6, 12.2, 2.4, 11.4, 12.9, deep); block(0, -0.4, 9, 7, 0, 6.2); block(0, 5.8, 13, 7.6, 0, 0.7, deep)
  for (const e of [-1, 1]) {
    block(e * 5.3, 0.6, 2.4, 9, 0, 7.7); block(e * 5.3, 0.8, 3, 10, 7.7, 8.5, deep)
    for (let i = 0; i < 4; i++) k.s.add(new T.CylinderGeometry(0.34, 0.34, 6.6, 8).translate(...at(e * 5.3 - 0.96 + i * 0.64, 4, 5.3)), marble, 60)
    for (const v of [2.2, 5.6]) block(e * 5.3, 5.3, 2.7, 1, v, v + 0.5, deep)
    // legs: the right one further forward, as somebody sits who is about to get up
    const f = e > 0 ? 0 : 1.1
    limb([e * 1.6, 7.3, 0], [e * 2, 7.7, 5.6 + f * 0.5], 1.75, 1.45); ball(e * 2, 7.7, 5.7 + f * 0.5, 1.5, 1, 0.95, 1); limb([e * 2, 7.6, 5.8 + f * 0.5], [e * 2, 1.6, 6 + f], 1.35, 1.0)
    ball(e * 2, 1.15, 7 + f, 1, 0.95, 0.75, 2, marble, 12); block(e * 2, 6.9 + f, 1.9, 3.7, 0.7, 1, deep)
    // the coat hangs over the seat
    k.quad(at(e * 2.9, 7.2, 4.6), at(e * 3.5, 2.6, 4.2), at(e * 3.9, 2.4, -0.4), at(e * 3.5, 7.6, -0.6), marble, true)
    // arms, along those of the chair: one hand is open, and the other a fist
    ball(e * 3.3, 14.2, -0.5, 1.45, 1, 1, 1); limb([e * 3.4, 14.1, -0.5], [e * 4.9, 10.1, -0.1], 1.35, 1.15); ball(e * 4.9, 10, -0.1, 1.2, 1, 1, 1); limb([e * 4.9, 10, 0], [e * 5.1, 9.5, 4.3], 1.15, 0.82)
    limb([e * 5.1, 9.5, 4.2], [e * 5.1, 9.45, 4.9], 0.9, 0.9, deep)
    if (e < 0) { ball(e * 5.1, 9.2, 5.6, 0.95, 0.95, 0.5, 1.1, marble, 12); for (let i = 0; i < 4; i++) limb([e * 5.1 - 0.66 + i * 0.44, 9.2, 6.2], [e * 5.1 - 0.7 + i * 0.46, 8.1, 7], 0.24, 0.17) } else { ball(e * 5.1, 9.3, 5.7, 0.95, 0.95, 0.85, 0.95, marble, 12); for (let i = 0; i < 4; i++) ball(e * 5.1 - 0.6 + i * 0.4, 9.2, 6.5, 0.3, 0.75, 1.4, 0.8, marble, 8) }
  }
  body([[6, -0.6, 2.9, 2.2], [8.4, -0.5, 2.75, 2.1], [11, -0.7, 3, 2], [13.4, -0.9, 3.5, 1.95], [14.9, -0.95, 3.1, 1.6], [15.5, -0.8, 1.5, 1.1], [15.9, -0.7, 0.95, 0.9]])
  // lapels, a waistcoat with its buttons, and a bow tie
  for (const e of [-1, 1]) k.s.triangles([at(e * 0.3, 9.4, 1.72), at(e * 1.1, 15, 0.52), at(e * 2.2, 13.2, 0.98)], deep), k.s.line(at(e * 0.3, 9.4, 1.76), at(e * 1.1, 15, 0.56), at(e * 2.2, 13.2, 1.02), at(e * 0.3, 9.4, 1.76)), ball(e * 0.45, 15.3, 0.46, 0.34, 1.3, 0.8, 0.6, deep, 8)
  for (let i = 0; i < 4; i++) ball(0, 10 + i * 1.1, 1.52 - i * 0.16, 0.14, 1, 1, 0.6, deep, 6)
  // the head, a little down: long, with a high forehead, a beard and no moustache
  limb([0, 15.4, -0.7], [0, 16.6, -0.5], 0.95, 0.9)
  ball(0, 17.9, -0.25, 1.3, 0.9, 1.25, 1); ball(0, 18.75, -0.72, 1.44, 1, 0.92, 1.04, deep); for (const e of [-1, 1]) ball(e * 0.75, 19.2, -0.1, 0.62, 1.2, 0.7, 1, deep, 8); ball(0, 16.75, 0.35, 0.92, 0.92, 0.95, 0.85, deep)
  for (const e of [-1, 1]) { ball(e * 1, 17.3, 0, 0.5, 0.5, 1.5, 0.9, deep, 8); ball(e * 1.22, 17.8, -0.3, 0.36, 0.5, 1.1, 0.8, marble, 8); limb([e * 0.2, 18.25, 0.95], [e * 0.85, 18.3, 0.74], 0.14, 0.12, deep); ball(e * 0.45, 17.95, 0.86, 0.17, 1.2, 0.7, 0.6, deep, 8) }
  k.s.add(new T.ConeGeometry(0.24, 0.95, 5).translate(...at(0, 17.6, 1.06)), marble, 40); k.s.line(at(-0.4, 17.02, 1.09), at(0, 17.06, 1.15), at(0.4, 17.02, 1.09))
}

/** As they came in, those that fit over the front. */
const STATES = ['DELAWARE', 'PENNSYLVANIA', 'NEW JERSEY', 'GEORGIA', 'CONNECTICUT', 'MASSACHUSETTS', 'MARYLAND', 'CAROLINA', 'NEW HAMPSHIRE', 'VIRGINIA', 'NEW YORK']
export function lincoln(k: Kit) {
  const { half, deep, floor: F, columns: C, eaves: E, top, steps, tread, stair, hall: [w, d], from } = LINCOLN
  const [stone, smooth, trim, base, shade] = [made('ashlar', '#ece4d4', { size: 5 }), paint('#f0e9da'), paint('#fbf5e8'), made('ashlar', '#cfc5b2', { size: 5 }), paint('#cabfab')]
  const [inner, dim] = [roomPaint('#ded4c0'), roomPaint('#cbbfa9')]
  // ---------- what it stands on: a terrace of granite, and three steps that are for no one's legs
  const T0 = 14
  k.box(0, -13.5, 256, 159, 0, T0, base, true); for (const e of [-1, 1]) k.box(e * ((128 + stair + 6) / 2), 79.5, 128 - stair - 6, 27, 0, T0, base, true)
  for (const e of [-1, 1]) k.box(e * ((129 + stair + 6) / 2), 93, 129 - stair - 6, 1.6, T0, T0 + 1.2, trim); for (const e of [-1, 1]) k.box(e * 128, -0.4, 1.6, 187, T0, T0 + 1.2, trim); k.box(0, -93, 257, 1.6, T0, T0 + 1.2, trim)
  k.s.flat(rect(-127, -92, 254, 158), () => T0 + 0.05, paint('#b6c08a'))
  for (let i = 0; i < 3; i++) k.box(0, 0, 2 * half + 13 + (2 - i) * 5, 2 * from + (2 - i) * (i < 2 ? 0 : 5) - 0.01 * i, T0 + (i * (F - T0)) / 3, T0 + ((i + 1) * (F - T0)) / 3, i === 2 ? trim : smooth, true)
  // ---------- the stairs, with a block on either side and a tripod on it, cut out of one piece
  const h = F / steps
  const tone = made('ashlar', '#e2d9c6', { size: 8 })
  for (let i = 0; i < steps; i++) {
    const [y, z] = [F - (i + 1) * h, from + i * tread]
    k.quad([-stair, y, z], [stair, y, z], [stair, y + h, z], [-stair, y + h, z], shade); k.quad([-stair, y, z], [stair, y, z], [stair, y, z + tread], [-stair, y, z + tread], tone)
    if (y > 0.1) k.solid(rect(-stair, z, 2 * stair, tread), -1, y)
  }
  for (const e of [-1, 1]) {
    for (const [a, b, high] of [[from, 92, F], [92, 110, T0], [110, 126, 6]]) { k.box(e * (stair + 3), (a + b) / 2, 6, b - a, 0, high, stone, true); k.box(e * (stair + 3), (a + b) / 2, 7, b - a + 0.8, high - 1, high, trim) }
    const [x, z] = [e * (stair + 3), 101]
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; k.bar([x + cos(a) * 2.4, T0, z + sin(a) * 2.4], [x + cos(a) * 1.7, T0 + 8, z + sin(a) * 1.7], 0.8, trim) }
    k.drum(x, z, 1.6, T0 + 2, T0 + 3, trim, 12); k.drum(x, z, 1.4, T0 + 7.6, T0 + 9, trim, 14, 2.8); k.drum(x, z, 3, T0 + 9, T0 + 9.8, trim, 14); k.solid(rect(x - 2.4, z - 2.4, 4.8, 4.8), T0, T0 + 10)
    // yews, and lamps down on the way to the water
    for (let i = 0; i < 7; i++) k.s.add(new T.SphereGeometry(5.4 + (i % 3), 9, 7).scale(1.1, 0.8, 1).translate(e * (64 + i * 10), 3, 101), paint(i % 2 ? '#3f6b45' : '#4b7a4c'), 80)
    for (let i = 0; i < 5; i++) { const z = 150 + i * 64; k.drum(e * 66, z, 0.6, 0, 11, paint('#4a4f55'), 8, 0.34); k.s.add(new T.SphereGeometry(1.2, 10, 8).translate(e * 66, 12, z), LAMP_PAINT, 80); k.solid(rect(e * 66 - 0.6, z - 0.6, 1.2, 1.2), 0, 11) }
  }
  k.quad([-60, 0.07, 124], [60, 0.07, 124], [60, 0.07, 428], [-60, 0.07, 428], made('ashlar', '#d3cabb', { size: 9 }), true)
  // ---------- thirty-six columns, one for each state there was when he died, and two more at the door
  const column = (x: number, z: number, r = 3.7) => {
    const ring = (y: number, q: number): Corner[] => Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * PI * 2; const f = i % 2 ? 0.93 : 1; return [x + cos(a) * q * f, y, z + sin(a) * q * f] })
    k.loft([ring(F, r), ring(F + 15, r * 0.985), ring(C - 3.2, r * 0.8)], trim, false)
    k.drum(x, z, r * 0.84, C - 3.2, C - 1.7, trim, 18, r * 1.16); k.box(x, z, r * 2.5, r * 2.5, C - 1.7, C, trim); k.solid(rect(x - r * 0.9, z - r * 0.9, r * 1.8, r * 1.8), F, C)
  }
  const [cx, cz] = [half - 4.6, deep - 4.6]
  for (let i = 0; i < 12; i++) for (const e of [-1, 1]) column(-cx + (i * 2 * cx) / 11, e * cz)
  for (let i = 1; i < 7; i++) for (const e of [-1, 1]) column(e * cx, -cz + (i * 2 * cz) / 7)
  // ---------- the hall: three rooms in one, open to the east
  const door = 23
  const wall = (x0: number, z0: number, x1: number, z1: number, low: number, high: number) => { k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, low, high, stone, true) }
  wall(-w, -d, w, -d + 3, F, C); for (const e of [-1, 1]) { wall(e > 0 ? w - 3 : -w, -d + 3, e > 0 ? w : -w + 3, d, F, C); wall(e > 0 ? door : -w + 3, d - 3, e > 0 ? w - 3 : -door, d, F, C) }
  for (const e of [-1, 1]) column(e * 8.4, d - 2, 3.5)
  k.s.flat(rect(-w + 3, -d + 3, 2 * w - 6, 2 * d - 3), () => F + 0.05, roomPaint('#d9c7bd')); k.s.flat(rect(-28, -d + 3, 56, 2 * d - 6), () => F + 0.08, roomPaint('#e6d8cc'))
  const lining = (a: Corner, b: Corner) => k.quad(a, b, [b[0], C, b[2]], [a[0], C, a[2]], inner)
  lining([-w + 3.1, F, -d + 3.1], [w - 3.1, F, -d + 3.1]); for (const e of [-1, 1]) lining([e * (w - 3.1), F, -d + 3], [e * (w - 3.1), F, d - 3])
  for (let i = 1; i < 6; i++) k.box(0, -d + (i * 2 * d) / 6, 2 * w - 6, 1.4, C - 2.2, C, dim)
  for (const e of [-1, 1]) {
    k.box(e * 30, 0, 3.4, 2 * d - 6, C - 6, C, inner)
    for (const z of [-22, -7.4, 7.4, 22]) { k.drum(e * 30, z, 1.9, F, F + 1, inner, 16); k.drum(e * 30, z, 1.6, F + 1, C - 7.6, inner, 16, 1.36); k.box(e * 30, z, 4.2, 3, C - 7.6, C - 6, inner); for (const f of [-1, 1]) k.s.add(new T.CylinderGeometry(0.8, 0.8, 3.1, 12).rotateX(PI / 2).translate(e * 30 + f * 1.9, C - 7.6, z), inner, 60); k.solid(rect(e * 30 - 1.7, z - 1.7, 3.4, 3.4), F, C) }
    // two speeches, one on each wall, and a painting over each of them
    const x = e * (w - 3.3)
    const on = (u: number, v: number): Corner => [x, v, u]
    k.quad(on(-15, F + 6), on(15, F + 6), on(15, F + 27), on(-15, F + 27), roomPaint('#efe6d4'), true)
    for (let n = 0; n < (e < 0 ? 1 : 3); n++) { const many = e < 0 ? 15 : 17; const [l, m] = e < 0 ? [-12, 24] : [-13.6 + n * 9.4, 8.4]; for (let i = 0; i < many; i++) { const y = F + 24.6 - i * (16.6 / many); const end = i === many - 1 ? 0.5 : 1 - ((i * 7) % 4) * 0.03; const p = (u: number, v: number): Corner => [x - e * 0.08, v, u]; k.quad(p(l, y), p(l + m * end, y), p(l + m * end, y + 0.5), p(l, y + 0.5), roomPaint('#a3957f')) } }
    k.quad(on(-28, F + 31), on(28, F + 31), on(28, C - 4), on(-28, C - 4), roomPaint('#c9b78f'), true)
    for (let i = 0; i < 9; i++) k.quad([x - e * 0.1, F + 31.4, -24 + i * 6 - 1], [x - e * 0.1, F + 31.4, -24 + i * 6 + 1], [x - e * 0.1, F + 36 + (i % 3) * 0.8, -24 + i * 6 + 0.6], [x - e * 0.1, F + 36 + (i % 3) * 0.8, -24 + i * 6 - 0.6], roomPaint(['#8a6a4a', '#5f7a6a', '#a8704a'][i % 3]))
  }
  k.box(0, -19, 17, 19, F, F + 1.2, dim, true); k.box(0, -19, 15.4, 17.4, F + 1.2, F + 9.6, inner, true); k.box(0, -19, 16.4, 18.4, F + 9.6, F + 10.6, dim)
  seated(k, F + 10.6, -19.5)
  ;['IN THIS TEMPLE', 'AS IN THE HEARTS OF THE PEOPLE', 'FOR WHOM HE SAVED THE UNION', 'THE MEMORY OF ABRAHAM LINCOLN', 'IS ENSHRINED FOREVER'].forEach((line, i) => write(k.s, line, 0.95, roomPaint('#8a7b66'), (u, v) => [u, F + 42.2 - i * 1.45 + v, -d + 3.3]))
  // ---------- what the columns carry: a frieze with wreaths on it, and a second story one never gets to
  k.box(0, 0, 2 * half, 2 * deep, C, C + 4.6, smooth, true); k.box(0, 0, 2 * half - 0.8, 2 * deep - 0.8, C + 4.6, E - 2.4, stone, true); k.box(0, 0, 2 * half + 5, 2 * deep + 5, E - 2.4, E, trim)
  for (let i = 0; i < 46; i++) for (const e of [-1, 1]) k.box(-half + 2 + i * 4.09, e * (deep + 0.9), 2, 1.8, E - 3.4, E - 2.4, trim)
  for (let i = 0; i < 29; i++) for (const e of [-1, 1]) k.box(e * (half + 0.9), -deep + 2 + i * 4.09, 1.8, 2, E - 3.4, E - 2.4, trim)
  const wreath = (x: number, y: number, z: number, turn: number, r = 1.5) => { for (const f of [-1, 1]) k.s.add(new T.TorusGeometry(r, 0.34, 4, 11).rotateY(turn).translate(x + f * cos(turn) * r * 0.66, y, z - f * sin(turn) * r * 0.66), trim, 80) }
  for (let i = 0; i < 12; i++) for (const e of [-1, 1]) wreath(-cx + (i * 2 * cx) / 11, C + 6.9, e * (deep - 0.2), 0)
  for (let i = 0; i < 8; i++) for (const e of [-1, 1]) wreath(e * (half - 0.2), C + 6.9, -cz + (i * 2 * cz) / 7, PI / 2)
  STATES.forEach((name, i) => write(k.s, name, 1.25, paint('#9a8d77'), (u, v) => [-cx + ((i + 0.5) * 2 * cx) / 11 + u * 0.86, C + 6.3 + v, deep - 0.3]))
  k.box(0, 0, 143, 90, E, top - 2.6, stone, true); k.box(0, 0, 146, 93, E, E + 1.6, trim); k.box(0, 0, 147, 94, top - 2.6, top - 1, trim); k.box(0, 0, 141, 88, top - 1, top, smooth)
  // festoons all around it, from one lion to the next
  const garland = (a: Corner, b: Corner) => { const at = (u: number): Corner => [a[0] + (b[0] - a[0]) * u, a[1] - sin(u * PI) * 3, a[2] + (b[2] - a[2]) * u]; for (let i = 0; i < 6; i++) k.bar(at(i / 6), at((i + 1) / 6), 0.9, trim) }
  for (const e of [-1, 1]) { for (let i = 0; i < 13; i++) garland([-69 + i * 10.6, top - 6, e * 45.4], [-69 + (i + 1) * 10.6, top - 6, e * 45.4]); for (let i = 0; i < 8; i++) garland([e * 71.9, top - 6, -42.4 + i * 10.6], [e * 71.9, top - 6, -42.4 + (i + 1) * 10.6]) }
}

// ---------- the pool ----------
/** Where the elms stand along it: two rows on either side. The inner ones are seen in the water as well. */
export const elms = (inner = false): [x: number, z: number, size: number, tone: number][] => {
  const roll = dice(1922)
  return [-1, 1].flatMap((e) => (inner ? [132] : [132, 178]).flatMap((x) => Array.from({ length: 33 }, (_, i): [number, number, number, number] => [e * (x + roll() * 5), -960 + i * 60 + (x > 150 ? 26 : 0) + roll() * 8, 0.85 + roll() * 0.35, Math.floor(roll() * 3)])))
}
export const LEAVES = ['#5d9447', '#6ba24e', '#528a45']
/** The crown of an elm: wide on top, as a vase is. */
export const crown = (x: number, z: number, size: number, fine: 0 | 1) => new T.IcosahedronGeometry(17, fine).scale(1.12, 0.86, 1.12).scale(size, size, size).rotateY(x + z).translate(x, 31 * size, z)
export function pool(k: Kit) {
  const { half, long, rim, high, water } = POOL
  const [stone, edge, path] = [made('ashlar', '#ddd3c0', { size: 6 }), paint('#efe6d4'), made('ashlar', '#cfc4b0', { size: 8 })]
  // the map has a lake here, and this lies over it
  k.s.flat(rect(-half - 1, -long - 1, 2 * half + 2, 2 * long + 2), () => water, paint('#7f9fae'))
  for (const e of [-1, 1]) {
    k.box(e * (half + rim / 2), 0, rim, 2 * (long + rim), -2, high, stone, true); k.box(0, e * (long + rim / 2), 2 * half, rim, -2, high, stone, true)
    k.box(e * (half + 0.5), 0, 1, 2 * long, -2, high + 0.14, edge); k.box(0, e * (long + 0.5), 2 * half + 2, 1, -2, high + 0.14, edge)
    k.quad([e * 104, 0.07, -long - 20], [e * 118, 0.07, -long - 20], [e * 118, 0.07, long + 20], [e * 104, 0.07, long + 20], path, true)
    for (let i = 0; i < 25; i++) { const z = -960 + i * 80; k.box(e * 120, z, 2, 7, 1.2, 1.7, paint('#8a6a4a')); k.box(e * 121, z, 0.4, 7, 1.7, 3.2, paint('#8a6a4a')); for (const f of [-2.8, 2.8]) k.box(e * 120.2, z + f, 2, 0.5, 0, 1.3, paint('#4a4f55')); k.solid(rect(e * 120 - 1.2, z - 3.5, 2.4, 7), 0, 1.7) }
  }
  const bark = paint('#6f5a48')
  for (const [x, z, size, tone] of elms()) {
    k.drum(x, z, 1.5 * size, 0, 20 * size, bark, 7, 1 * size); for (const a of [0.4, 2.5, 4.6]) k.bar([x, 15 * size, z], [x + cos(a) * 8 * size, 27 * size, z + sin(a) * 8 * size], 0.9 * size, bark)
    k.s.add(crown(x, z, size, 1), paint(LEAVES[tone]), 60); for (const e of [-1, 1]) k.s.add(new T.IcosahedronGeometry(10 * size, 0).rotateY(x).translate(x + e * 9 * size, (36 - e * 3) * size, z + e * 5), paint(LEAVES[(tone + 1) % 3]), 60)
    k.solid(rect(x - 1.3, z - 1.3, 2.6, 2.6), 0, 18)
  }
}
