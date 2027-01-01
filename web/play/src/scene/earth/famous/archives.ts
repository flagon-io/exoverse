/** The National Archives in Washington: seventy-two columns, a gable full of people made of stone, and under it all the way in and up. In feet, with the front to z. */
import * as T from 'three'
import { rect } from '@/rules/home/house'
import { ARCHIVES, UP, walls } from '@/rules/places/sites'
import { made } from '@/engine/paint/finishes'
import type { Kit } from '@/scene/earth/landmarks'
import { write } from '@/engine/paint/letters'
import { type Corner, LAMP_PAINT, roomPaint } from '@/engine/paint/solid'
import { corinthian } from './set'

const paint = (c: string) => new T.Color(c)
const { cos, sin, PI } = Math
/** Half as wide and as deep as it is, how high the columns go, the entablature on them, and the two blocks on top. */
const [W, D, TOP, FRIEZE, ATTIC, CROWN] = [165, 103, 76, 90, 116, 124]
const STEPS = 39

/** Somebody made of stone, in a robe with deep folds: seated, or leaning, or lying in a corner of the gable. */
function figure(k: Kit, x: number, y: number, z: number, size: number, c: T.Color, lean = 0, sits = false) {
  const s = k.s
  const [n, m] = sits ? [22, 7] : [10, 4]
  const at = (u: number, v: number, w: number): Corner => [x + (u * cos(lean) + v * sin(lean)) * size, y + (v * cos(lean) - u * sin(lean)) * size, z + w * size]
  const ball = (u: number, v: number, w: number, r: number, a = 1, b = 1, d = 1) => { const p = at(u, v, w); s.add(new T.SphereGeometry(r * size, sits ? 12 : 7, sits ? 9 : 5).scale(a, b, d).rotateZ(-lean).translate(...p), c, 80) }
  // from the hem up to the neck: how high, how far forward, how wide, how deep, how deep its folds are
  const robe: number[][] = sits
    ? [[-2.8, 2.25, 1.55, 0.95, 0.13], [-1.2, 2.3, 1.42, 0.85, 0.15], [0.45, 2.25, 1.5, 0.95, 0.1], [1.15, 1.95, 1.5, 1.1, 0.05], [1.45, 0.9, 1.4, 1.05, 0.02], [1.7, 0.2, 1.1, 0.8, 0.05], [2.7, 0.08, 1.15, 0.72, 0.05], [3.5, 0, 1.38, 0.68, 0.03], [3.95, 0, 0.95, 0.52, 0], [4.15, 0.05, 0.42, 0.4, 0]]
    : [[0, 0.3, 1.5, 0.8, 0.14], [1.2, 0.35, 1.15, 0.7, 0.12], [2.6, 0.1, 1.2, 0.6, 0.03], [3.2, 0, 0.4, 0.35, 0]]
  k.loft(robe.map(([v, w, rx, rz, deep]) => Array.from({ length: n }, (_, i): Corner => { const a = (i / n) * PI * 2; const f = 1 + (i % 2 ? deep : -deep); return at(cos(a) * rx * f, v, w + sin(a) * rz * f) })), c, false)
  const top = sits ? 4.75 : 3.7
  // a head, hair that is tied at the back, a nose
  ball(0, top, 0.22, 0.56, 0.86, 1.18, 0.95)
  ball(0, top + 0.2, -0.02, 0.66, 0.98, 1, 1)
  if (sits) { ball(0, top + 0.05, -0.62, 0.34); s.add(new T.ConeGeometry(0.1 * size, 0.34 * size, 5).rotateX(-0.35).translate(...at(0, top - 0.05, 0.78)), c, 50) }
  // sleeves that hang from the arms, and a book on the knees
  for (const e of [-1, 1]) {
    const sleeve = (p: Corner, q: Corner, r0: number, r1: number) => { const [a, b] = [new T.Vector3(...at(...p)), new T.Vector3(...at(...q))]; const way = b.clone().sub(a); s.add(new T.CylinderGeometry(r1 * size, r0 * size, way.length() * 1.12, m).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), c, 70) }
    if (sits) { sleeve([e * 1.2, 3.45, 0], [e * 1.5, 2.15, 0.75], 0.42, 0.5); sleeve([e * 1.5, 2.2, 0.6], [e * 0.95, 1.9, 1.75], 0.5, 0.36); ball(e * 0.8, 1.95, 2.05, 0.25, 1.1, 0.7, 1.2); ball(e * 0.7, -2.75, 3.1, 0.3, 1, 0.6, 1.7) } else sleeve([e * 1, 2.4, 0.1], [e * 1.2 - lean, 1.3, 1], 0.36, 0.26)
  }
  if (sits) { const b = (e: number): [Corner, Corner, Corner, Corner] => [at(0, 1.92, 2.9), at(e * 1.15, 2.1, 2.9), at(e * 1.15, 2.45, 1.7), at(0, 2.27, 1.7)]; for (const e of [-1, 1]) k.quad(...b(e), c, true) }
}
export function archives(k: Kit) {
  const [stone, smooth, trim, base, roof] = [made('ashlar', '#d9cfba', { size: 5 }), paint('#d9cfba'), paint('#efe7d6'), made('ashlar', '#c7bba4', { size: 5, wear: 1 }), paint('#a89d8b')]
  const [glass, bronze, pale] = [paint('#3b4a55'), paint('#7a5a34'), paint('#e6dcc8')]
  // the front of it is lit in the evening
  const [shine, glow, warm] = ['#efe7d6', '#e6dcc8', '#d9cfba'].map(roomPaint)
  // ---------- the foot of it, hollow, with a small door in it
  const [x0, x1] = [-124, -115]
  const outer = (z: number, from: number, to: number, low: number, high: number, c: T.Color) => { if (z > 0) k.quad([from, low, z], [to, low, z], [to, high, z], [from, high, z], c); else k.quad([to, low, z], [from, low, z], [from, high, z], [to, high, z], c) }
  outer(D + 3, -W - 3, x0, 0, UP, base); outer(D + 3, x1, W + 3, 0, UP, base); outer(D + 3, x0, x1, 9.5, UP, base); outer(-D - 3, -W - 3, W + 3, 0, UP, base)
  for (const e of [-1, 1]) { const x = e * (W + 3); k.quad([x, 0, D + 3], [x, 0, -D - 3], [x, UP, -D - 3], [x, UP, D + 3], base); k.s.line([x, 0, D + 3], [x, UP, D + 3]); k.s.line([x, 0, -D - 3], [x, UP, -D - 3]) }
  k.solid(rect(-W - 3, D, W + 3 + x0, 3), 0, UP); k.solid(rect(x1, D, W + 3 - x1, 3), 0, UP); k.solid(rect(x0, D, x1 - x0, 3), 9.5, UP)
  k.solid(rect(-W - 3, -D - 3, 2 * W + 6, 3), 0, CROWN); for (const e of [-1, 1]) k.solid(rect(e > 0 ? W : -W - 3, -D, 3, 2 * D), 0, CROWN)
  // its ledge, which the columns stand on
  k.s.flat([[-W - 4, -D - 4], [W + 4, -D - 4], [W + 4, D + 4], [-W - 4, D + 4]], () => UP, trim)
  for (const z of [-D - 4, D + 4]) k.box(0, z, 2 * W + 8, 0.8, UP - 1.6, UP, trim)
  for (const x of [-W - 4, W + 4]) k.box(x, 0, 0.8, 2 * D + 8, UP - 1.6, UP, trim)
  // the way out of the shop: an awning over it, and a lamp
  k.box(-119.5, D + 3.4, 11, 0.8, 9.2, 10.4, trim)
  k.s.triangles([[-126, 12.5, D + 3], [-113, 12.5, D + 3], [-113, 10.6, D + 9], [-126, 12.5, D + 3], [-113, 10.6, D + 9], [-126, 10.6, D + 9]], paint('#2f6f5f'))
  k.s.line([-126, 12.5, D + 3], [-126, 10.6, D + 9], [-113, 10.6, D + 9], [-113, 12.5, D + 3])
  write(k.s, 'SHOP', 1.5, trim, (u, v) => [-119.5 + u, 11.5 + v * 0.3, D + 6.1 - v * 0.94])
  // ---------- the walls behind the columns
  const [bw, bd] = [W - 11, D - 11]
  const wall = (a: Corner, b: Corner, c: T.Color) => k.quad(a, b, [b[0], TOP, b[2]], [a[0], TOP, a[2]], c, true)
  wall([bw, UP, -bd], [-bw, UP, -bd], stone); wall([-bw, UP, -bd], [-bw, UP, bd], stone); wall([bw, UP, bd], [bw, UP, -bd], stone)
  wall([-bw, UP, bd], [-90, UP, bd], stone); wall([90, UP, bd], [bw, UP, bd], stone)
  // the back of the portico goes in a little, around the bronze doors
  for (const e of [-1, 1]) { k.quad([e * 90, UP, bd], [e * 90, UP, 101], [e * 90, TOP, 101], [e * 90, TOP, bd], stone); const [a, b] = e < 0 ? [-90, -9] : [9, 90]; k.quad([a, UP, 101], [b, UP, 101], [b, TOP, 101], [a, TOP, 101], stone, true) }
  k.quad([-9, UP + 30, 101], [9, UP + 30, 101], [9, TOP, 101], [-9, TOP, 101], stone)
  for (const e of [-1, 1]) {
    k.box(e * 10.2, 101.6, 2.4, 1.6, UP, UP + 32, trim)
    // each of them is as high as a house, and stands open
    const leaf = rect(e > 0 ? 8.2 : -9, 91.5, 0.8, 9)
    k.s.prism(leaf, UP, UP + 29.6, bronze)
    k.solid(leaf, UP, UP + 30)
    for (let i = 0; i < 6; i++) for (const z of [94, 98]) k.box(e * 8.05, z, 0.3, 3, UP + 1.6 + i * 4.7, UP + 5.4 + i * 4.7, paint(i % 2 ? '#94703f' : '#5f4527'))
  }
  k.box(0, 101.8, 24, 2, UP + 30, UP + 33, trim)
  k.solid(rect(-90, 101, 81, 2), UP - 1, TOP); k.solid(rect(9, 101, 81, 2), UP - 1, TOP); k.solid(rect(-9, 101, 18, 2), UP + 30, TOP)
  k.solid([[-bw, -bd], [bw, -bd], [bw, -bd + 2], [-bw, -bd + 2]], UP, TOP)
  // tall windows with bronze in them
  const pane = (x: number, z: number, along: boolean, out: number) => {
    const w = 6.6
    const at = (u: number, y: number, d: number): Corner => (along ? [x + u, y, z + out * d] : [x + out * d, y, z + u])
    k.quad(at(-w / 2, UP + 8, 0.3), at(w / 2, UP + 8, 0.3), at(w / 2, TOP - 10, 0.3), at(-w / 2, TOP - 10, 0.3), glass, true)
    for (let i = 1; i < 7; i++) { const y = UP + 8 + i * 5.1; k.quad(at(-w / 2, y, 0.42), at(w / 2, y, 0.42), at(w / 2, y + 0.5, 0.42), at(-w / 2, y + 0.5, 0.42), bronze) }
    k.quad(at(-0.3, UP + 8, 0.44), at(0.3, UP + 8, 0.44), at(0.3, TOP - 10, 0.44), at(-0.3, TOP - 10, 0.44), bronze)
  }
  // ---------- seventy-two columns
  const post = (x: number, z: number, r: number) => { const front = z > 110; corinthian(k, x, z, r, UP, TOP, front ? glow : pale, front ? shine : trim, 12); k.solid(rect(x - r, z - r, 2 * r, 2 * r), UP, TOP) }
  for (let i = 0; i < 8; i++) for (const e of [-1, 1]) post(-77 + i * 22, e * 119, 3.7)
  for (const e of [-1, 1]) for (const f of [-1, 1]) for (let i = 0; i < 6; i++) { const x = f * (98 + i * 12.8); post(x, e * (D - 3), 2.7); if (i < 5) pane(x + f * 6.4, e * bd, true, e) }
  for (const e of [-1, 1]) for (let i = 0; i < 16; i++) { const z = -D + 12.5 + i * 12.07; post(e * (W - 3), z, 2.7); if (i < 15) pane(e * bw, z + 6, false, e) }
  // the light between them, in the evening
  for (let i = 0; i < 7; i++) if (i !== 3) { k.box(-66 + i * 22, 102.6, 1.4, 1.2, UP + 10, UP + 13, LAMP_PAINT); k.box(-66 + i * 22, 102.4, 1.8, 1, UP + 9.4, UP + 10, bronze) }
  // ---------- what they carry
  // hollow, since the round room reaches up into it
  const hoop = (hw: number, hd: number, low: number, high: number, c: T.Color) => {
    const ring = (y: number, o = 0): Corner[] => [[-hw + o, y, -hd + o], [hw - o, y, -hd + o], [hw - o, y, hd - o], [-hw + o, y, hd - o]]
    k.loft([ring(high, 30), ring(high), ring(low), ring(low, 30)].reverse(), c)
  }
  const ledge = (hw: number, hd: number, low: number, high: number, c: T.Color, out: number) => { hoop(hw, hd, low, high, c); hoop(hw + out, hd + out, high - 1.6, high, trim) }
  ledge(W, D, TOP, FRIEZE, smooth, 3)
  for (const e of [-1, 1]) { k.box(0, e * 112, 176, 25, TOP, FRIEZE - 1.4, e > 0 ? warm : smooth); k.box(0, e * 112, 182, 30, FRIEZE - 1.4, FRIEZE, trim); k.quad([-88, TOP - 0.02, e * 100], [88, TOP - 0.02, e * 100], [88, TOP - 0.02, e * 124], [-88, TOP - 0.02, e * 124], trim) }
  // teeth under the ledge
  for (const e of [-1, 1]) { for (let i = 0; i < 44; i++) k.box(-86 + i * 4, e * 125.4, 2, 1.6, FRIEZE - 3, FRIEZE - 1.4, trim); for (const f of [-1, 1]) for (let i = 0; i < 17; i++) k.box(f * (94 + i * 4.4), e * (D + 0.8), 2, 1.6, FRIEZE - 3.2, FRIEZE - 1.6, trim) }
  write(k.s, 'ARCHIVES OF THE UNITED STATES OF AMERICA', 3.8, paint('#8a7d69'), (u, v) => [u, TOP + 6.6 + v, 124.62])
  ledge(W - 26, D - 22, FRIEZE, ATTIC, stone, 3)
  for (const y of [100, 106]) for (const e of [-1, 1]) k.box(0, e * (D - 21.8), 2 * W - 52, 0.6, y, y + 0.8, trim)
  for (const e of [-1, 1]) for (const x of [-118, -98, 98, 118]) for (const [r, c] of [[4, trim], [3, pale]] as const) k.s.add(new T.CylinderGeometry(r, r, r === 4 ? 0.8 : 1.4, 20).rotateX(PI / 2).translate(x, 103, e * (D - 21.8)), c, 40)
  ledge(W - 52, D - 40, ATTIC, CROWN, stone, 2)
  k.s.flat(rect(-W + 52, -D + 40, 2 * W - 104, 2 * D - 80), () => CROWN + 0.05, roof)
  // ---------- the gables
  for (const e of [-1, 1]) {
    const [z, tip] = [e * 124, 119]
    k.s.triangles([[-87, FRIEZE, z - e * 2], [87, FRIEZE, z - e * 2], [0, tip - 2, z - e * 2]], e > 0 ? roomPaint('#a08c70') : paint('#b9ab93'))
    for (const f of [-1, 1]) {
      const p = (x: number, y: number, d: number): Corner => [f * x, y, e * d]
      k.quad(p(91, FRIEZE, 127.5), p(0, tip + 1.6, 127.5), p(0, tip - 2, 127.5), p(83, FRIEZE, 127.5), trim, true)
      k.quad(p(91, FRIEZE, 127.5), p(0, tip + 1.6, 127.5), p(0, tip + 1.6, 80), p(91, FRIEZE, 80), roof, true)
      k.quad(p(83, FRIEZE, 127.5), p(0, tip - 2, 127.5), p(0, tip - 2, 122), p(83, FRIEZE, 122), smooth)
      k.s.add(new T.ConeGeometry(1.6, 4.4, 6).translate(f * 89, FRIEZE + 2, e * 126), trim, 40)
    }
    k.s.add(new T.SphereGeometry(1.8, 8, 6).scale(1, 1.6, 0.7).translate(0, tip + 3.6, e * 126.4), trim, 60)
    if (e < 0) continue
    // the one who keeps the papers sits in the middle, people bring them from both sides, and whoever is at the ends has laid down
    k.box(0, 123.6, 11, 4, FRIEZE, FRIEZE + 5, trim)
    figure(k, 0, FRIEZE + 7, 124.4, 2.5, shine, 0, true)
    for (const f of [-1, 1]) {
      for (const [x, size, lean, y] of [[13, 2.9, 0.1, 0], [22, 2.7, -0.12, 0], [31, 2.3, 0.2, 0], [40, 2, 0.3, 0], [50, 1.8, 0.75, 0], [62, 1.35, 1, 0]] as const) figure(k, f * x, FRIEZE + y + 0.2, 124.2, size, x % 2 ? shine : glow, f * lean)
      // rolls and boxes, since that is what it is about
      for (const [x, h] of [[8.6, 3], [36, 2.4], [56, 1.6]]) k.box(f * x, 124.6, 3, 2, FRIEZE, FRIEZE + h, pale)
      k.quad([f * 1.6, FRIEZE + 9, 128.6], [f * 4.6, FRIEZE + 10, 128], [f * 4.6, FRIEZE + 13, 127.4], [f * 1.6, FRIEZE + 12, 128], trim, true)
    }
  }
  // ---------- up to it
  const step = made('ashlar', '#d6cbb6', { size: 8 })
  k.s.flat(rect(-89, 101, 178, 26), () => UP + 0.05, made('ashlar', '#d9cfbd', { size: 5 }))
  k.solid(rect(-89, 101, 178, 26), -1, UP)
  for (let i = 0; i < STEPS; i++) {
    const [y, z] = [UP - ((i + 1) * UP) / STEPS, 127 + i * 1.2]
    const h = UP / STEPS
    k.quad([-88, y, z], [88, y, z], [88, y + h, z], [-88, y + h, z], trim)
    k.quad([-88, y, z], [88, y, z], [88, y, z + 1.2], [-88, y, z + 1.2], step)
    if (y > 0.1) k.solid(rect(-88, z, 176, 1.2), -1, y)
  }
  for (const e of [-1, 1]) {
    // cheeks beside the steps, and somebody large on each, who has been sitting there since 1935
    for (const [a, b, high] of [[127, 142, UP], [142, 158, 15.4], [158, 176, 9]]) { k.box(e * 94, (a + b) / 2, 12, b - a, 0, high, stone, true); k.box(e * 94, (a + b) / 2, 13, b - a + 0.6, high - 1.2, high, trim) }
    k.box(e * 94, 167, 9.4, 10, 9, 17, trim, true)
    k.box(e * 94, 165, 8, 5, 17, 23, pale)
    figure(k, e * 94, 24.4, 166, 2.6, pale, 0, true)
    for (const x of [46, 16]) for (let i = 0; i < 6; i++) { const z = 130 + i * 8; const y = UP - ((z - 127) / 1.2) * (UP / STEPS); k.bar([e * x, y, z], [e * x, y + 3, z], 0.25, bronze); if (i < 5) k.bar([e * x, y + 3, z], [e * x, y + 3 - (8 / 1.2) * (UP / STEPS), z + 8], 0.3, bronze) }
    // lamps on the street
    for (const x of [106, 150]) { const z = 186; k.drum(e * x, z, 0.5, 0, 13, bronze, 8, 0.3); for (const [u, y] of [[0, 15.6], [-1.6, 13.8], [1.6, 13.8]]) k.s.add(new T.SphereGeometry(0.9, 8, 6).translate(e * x + u, y, z), LAMP_PAINT, 80); k.bar([e * x - 1.6, 12.8, z], [e * x + 1.6, 12.8, z], 0.25, bronze) }
    // on the left there is a gap in it, for whoever comes out of the shop
    if (e > 0) k.box(128, 130, 50, 1.4, 0, 3.4, base, true)
    else {
      k.box(-140, 130, 26, 1.4, 0, 3.4, base, true)
      k.box(-107, 130, 8, 1.4, 0, 3.4, base, true)
      k.quad([-126, 0.07, 106], [-112, 0.07, 106], [-112, 0.07, 173], [-126, 0.07, 173], made('ashlar', '#c9beab', { size: 5 }), true)
    }
    for (let i = 0; i < 5; i++) { const x = e * (108 + i * 11); if (Math.abs(x + 119) > 12) bush(k, x, 121 - (i % 2) * 4, 4 + (i % 3)) }
  }
  k.quad([-168, 0.08, 173], [168, 0.08, 173], [168, 0.08, 205], [-168, 0.08, 205], made('ashlar', '#c9beab', { size: 5 }), true)
  // two words for tonight, on cloth
  for (const e of [-1, 1]) { const x = e * 33; k.quad([x - 5, UP + 22, 123.4], [x + 5, UP + 22, 123.4], [x + 5, TOP - 9, 123.4], [x - 5, TOP - 9, 123.4], roomPaint('#8f2f35'), true); [...(e < 0 ? 'OPEN' : 'LATE')].forEach((c, i) => write(k.s, c, 4, roomPaint('#f3e6c4'), (u, v) => [x + u, TOP - 12.6 - i * 5.4 + v, 123.62])) }
  for (const r of ARCHIVES) k.blocks.push(...walls(r))
}
/** A round bush out of three. */
function bush(k: Kit, x: number, z: number, r: number) {
  for (const [u, w, q] of [[0, 0, 1], [0.7, 0.3, 0.7], [-0.6, 0.4, 0.75]]) k.s.add(new T.IcosahedronGeometry(r * q, 1).scale(1, 0.85, 1).translate(x + u * r, r * q * 0.7, z + w * r), paint(q === 1 ? '#4f7f45' : '#5c8f4c'), 80)
}
