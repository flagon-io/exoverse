/** Independence Hall in Philadelphia, from the side of the lawn, which is the north: brick, white wood, and a tower behind it whose shadow falls into the yard. In feet. */
import * as T from 'three'
import { rect } from '@/rules/home/house'
import { BRICKS, HOURS, TOWER } from '@/rules/places/sites'
import { made } from '@/engine/paint/finishes'
import { type Kit, ringOf } from '@/scene/earth/landmarks'
import { write } from '@/engine/paint/letters'
import { type Corner, LAMP_PAINT, windowPaint } from '@/engine/paint/solid'
import { balustrade, cos, paint, PI, pane, sash, sin, slab, type Wall, wallAt } from './build'

export function independence(k: Kit) {
  const [brick, dark, white, cream, stone, slate, copper, wood] = [made('brick', '#b0573f', { size: 2.4 }), made('brick', '#9c4a37', { size: 2.4 }), paint('#f6f1e4'), paint('#ece2cc'), paint('#d9d2c4'), paint('#6f7480'), paint('#7fa593'), paint('#e8ddc6')]
  let lit = 0
  const glass = () => (lit++ % 3 ? windowPaint(17.5 + (lit % 5) * 0.4) : paint('#46525e'))
  const [hw, hd, high] = [53.5, 22.5, 36]
  /** Four walls and what they stand on. */
  const block = (x: number, z: number, w: number, d: number, top: number, c: T.Color) => { k.box(x, z, 2 * w, 2 * d, 0, top, c, true); k.box(x, z, 2 * w + 0.8, 2 * d + 0.8, 0, 2.6, stone); k.box(x, z, 2 * w + 0.6, 2 * d + 0.6, top * 0.5 - 0.4, top * 0.5 + 0.4, stone) }
  const eaves = (x: number, z: number, w: number, d: number, y: number) => { k.box(x, z, 2 * w + 1.6, 2 * d + 1.6, y - 1.4, y - 0.4, white); k.box(x, z, 2 * w + 3.4, 2 * d + 3.4, y - 0.4, y + 0.5, white); for (const [way, l, o] of [[0, w, d], [2, w, d], [1, d, w], [3, d, w]] as const) { const at = way % 2 ? wallAt(x + (way === 1 ? o : -o), z, way) : wallAt(x, z + (way === 0 ? o : -o), way); for (let u = -l + 1; u < l; u += 2) slab(k, at, u - 0.4, u + 0.4, y - 1.4, y - 0.4, 1.4, white, false) } }
  // ---------- the hall
  block(0, 0, hw, hd, high, brick); eaves(0, 0, hw, hd, high)
  const front = wallAt(0, hd, 0)
  const back = wallAt(0, -hd, 2)
  for (const at of [front, back]) for (let i = 0; i < 9; i++) {
    const u = (i - 4) * 11.6
    if (!(at === back && Math.abs(i - 4) < 2)) sash(k, at, u, 21.4, 4.6, 9.4, { glass: glass(), trim: white, panes: [4, 6], key: true })
    if (i !== 4) { sash(k, at, u, 5.4, 4.6, 9.6, { glass: glass(), trim: white, panes: [4, 6], key: true }); pane(k, at, u - 2.6, u + 2.6, 17.9 + 1.2, 17.9 + 2.6, 0.2, stone, true) }
  }
  for (const e of [-1, 1]) for (const at of [front, back]) for (let i = 0; i < 12; i++) slab(k, at, e * (hw - 1.2) - 1.2 - (i % 2 ? 0 : 0.3), e * (hw - 1.2) + 1.2 + (i % 2 ? 0 : 0.3), 2.8 + i * 2.65, 5 + i * 2.65, 0.35, stone, true)
  // the door that is on the money
  slab(k, front, -4.6, 4.6, 0, 16.4, 0.7, white); pane(k, front, -2.9, 2.9, 1.2, 12, 0.8, paint('#2f3f4c'), true)
  for (const e of [-1, 1]) for (let j = 0; j < 4; j++) pane(k, front, e * 1.45 - 1, e * 1.45 + 1, 1.9 + j * 2.5, 3.9 + j * 2.5, 0.86, paint('#3d5060'), true)
  for (let i = 0; i < 8; i++) k.s.triangles([front(0, 12.4, 0.86), front(cos((i / 8) * PI) * 2.9, 12.4 + sin((i / 8) * PI) * 2.6, 0.86), front(cos(((i + 1) / 8) * PI) * 2.9, 12.4 + sin(((i + 1) / 8) * PI) * 2.6, 0.86)], windowPaint(18))
  slab(k, front, -5.6, 5.6, 16.4, 17.6, 1.6, white)
  for (const [w, y, z] of [[13, 0.7, 25.4], [11, 1.2, 24.4]]) k.box(0, z, w, 5, 0, y, stone, true)
  // the roof, with a rail on top and chimneys that hold hands
  const ridge = high + 11
  const slope = (x: number, z: number, w: number, d: number, y0: number, y1: number, l: number, half: number) => { const q = (a: number, b: number, y: number): Corner => [x + a, y, z + b]; const [A, B, C, D] = [q(-w, d, y0), q(w, d, y0), q(w, -d, y0), q(-w, -d, y0)]; const [a, b, c, e] = [q(-l, half, y1), q(l, half, y1), q(l, -half, y1), q(-l, -half, y1)]; k.quad(A, B, b, a, slate, true); k.quad(B, C, c, b, slate, true); k.quad(C, D, e, c, slate, true); k.quad(D, A, a, e, slate, true); k.quad(a, b, c, e, slate, true) }
  slope(0, 0, hw + 1, hd + 1, high + 0.5, ridge, hw - 5, 8)
  for (const e of [-1, 1]) { balustrade(k, wallAt(0, e * 8, e > 0 ? 0 : 2), -hw + 8, hw - 8, ridge, 3, white, 1.7); for (const z of [-5.5, 5.5]) k.box(e * (hw - 2.6), z, 4.6, 5, 0, ridge + 9, dark, false); k.box(e * (hw - 2.6), 0, 4.2, 6.4, ridge - 8, ridge + 3, dark); k.box(e * (hw - 2.6), 0, 5.6, 17, ridge + 8, ridge + 9, stone) }
  // ---------- arcades, and a house at the end of each
  for (const e of [-1, 1]) {
    const [x0, x1] = [hw, 78]
    for (let i = 0; i < 3; i++) {
      const [a, w] = [x0 + ((x1 - x0) / 3) * (i + 0.5), (x1 - x0) / 3]
      for (const z of [4, -8]) {
        const at = wallAt(e * a, z, 0)
        const n = 8
        const p = (j: number, d: number) => at(cos((1 - j / n) * PI) * 2.9, 7.6 + sin((j / n) * PI) * 2.9, d)
        for (const d of [0, -1.6]) { pane(k, at, -w / 2, -2.9, 0, 13, d, brick); pane(k, at, 2.9, w / 2, 0, 13, d, brick); for (let j = 0; j < n; j++) k.quad(p(j, d), p(j + 1, d), at(cos((1 - (j + 1) / n) * PI) * 2.9, 13, d), at(cos((1 - j / n) * PI) * 2.9, 13, d), brick) }
        for (let j = 0; j < n; j++) { k.quad(p(j, 0), p(j + 1, 0), p(j + 1, -1.6), p(j, -1.6), cream); k.s.line(p(j, 0), p(j + 1, 0)) }
        for (const s of [-1, 1]) { k.quad(at(s * 2.9, 0, 0), at(s * 2.9, 0, -1.6), at(s * 2.9, 7.6, -1.6), at(s * 2.9, 7.6, 0), cream); k.s.line(at(s * 2.9, 0, 0), at(s * 2.9, 7.6, 0)); slab(k, at, s * 3.6 - 0.75, s * 3.6 + 0.75, 7, 7.7, 0.25, stone) }
        k.solid([[e * a - w / 2, z - 1.6], [e * a - 2.9, z - 1.6], [e * a - 2.9, z], [e * a - w / 2, z]], 0, 13); k.solid([[e * a + 2.9, z - 1.6], [e * a + w / 2, z - 1.6], [e * a + w / 2, z], [e * a + 2.9, z]], 0, 13)
      }
    }
    const m = (x0 + x1) / 2
    k.box(e * m, -2.6, x1 - x0, 14.6, 13, 13.9, white); slope(e * m, -2.6, (x1 - x0) / 2, 8, 13.9, 18, (x1 - x0) / 2, 0.4)
    const [cx, w, d] = [e * 103, 25, 33]
    block(cx, -10, w, d, 34, brick); eaves(cx, -10, w, d, 34); slope(cx, -10, w + 1, d + 1, 34.5, 46, 3, d - 20)
    for (const way of [0, 1, 2, 3]) { const at: Wall = way % 2 ? wallAt(cx + (way === 1 ? w : -w), -10, way) : wallAt(cx, -10 + (way === 0 ? d : -d), way); const [n, l] = way % 2 ? [6, d] : [5, w]; for (let i = 0; i < n; i++) { const u = -l + ((i + 0.5) / n) * 2 * l; if (way % 2 && way === (e > 0 ? 3 : 1) && Math.abs(-u - 0) < 20 && i > 0 && i < 5) { sash(k, at, u, 21, 4.2, 7.6, { glass: glass(), trim: white, round: true, panes: [3, 4] }); continue } if (way === 0 && i === 2) { slab(k, at, -3.6, 3.6, 0, 13, 0.6, white); pane(k, at, -2.4, 2.4, 0.6, 10.4, 0.7, paint('#5a3b32'), true); slab(k, at, -4.6, 4.6, 13, 14, 1.4, white) } else sash(k, at, u, 5.6, 4.2, 7.6, { glass: glass(), trim: white, round: true, panes: [3, 4] }); sash(k, at, u, 21, 4.2, 7.6, { glass: glass(), trim: white, round: true, panes: [3, 4] }) } }
    k.drum(cx, -10, 6, 44, 51, white, 8); k.drum(cx, -10, 7, 51, 51.8, white, 8); k.s.add(new T.SphereGeometry(6, 12, 6, 0, PI * 2, 0, PI / 2).translate(cx, 51.8, -10), copper, 40); k.drum(cx, -10, 0.2, 57, 63, paint('#c9a24e'), 5)
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * PI * 2; k.box(cx + cos(a) * 5.6, -10 + sin(a) * 5.6, 2, 0.4, 45, 50, paint('#46525e'), false, 90 - (a * 180) / PI) }
  }
  // ---------- the tower, behind it: brick, then wood, then eight sides, then a point
  const { x, z } = TOWER
  k.box(x, z, 31, 31, 0, 62, brick, true); for (const y of [2.6, 18.4, 36, 50]) k.box(x, z, 32, 32, y - 0.8, y, stone)
  const four = (half: number, f: (at: Wall) => void) => { for (const way of [0, 1, 2, 3]) f(way % 2 ? wallAt(x + (way === 1 ? half : -half), z, way) : wallAt(x, z + (way === 0 ? half : -half), way)) }
  four(15.5, (at) => { sash(k, at, 0, 39, 5.4, 6, { glass: glass(), trim: white, round: true, panes: [4, 4], key: true }); for (const u of [-9.6, 9.6]) sash(k, at, u, 39, 3.4, 6, { glass: glass(), trim: white, panes: [3, 4] }); for (const e of [-1, 1]) for (let i = 0; i < 22; i++) slab(k, at, e * 14.4 - 1.1, e * 14.4 + 1.1, 3 + i * 2.65, 5.2 + i * 2.65, 0.3, stone, i % 2 === 0) })
  { const south = wallAt(x, z - 15.5, 2); sash(k, south, 0, 21, 9, 8, { glass: glass(), trim: white, round: true, panes: [6, 5], key: true }); slab(k, south, -4.5, 4.5, 0, 14, 0.7, white); pane(k, south, -3, 3, 0.6, 11, 0.8, paint('#2f3f4c'), true) }
  k.box(x, z, 33.4, 33.4, 60.6, 62, white); k.box(x, z, 35, 35, 62, 63, white); four(16.6, (at) => balustrade(k, at, -15.6, 15.6, 63, 3, white))
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { k.box(x + a * 16, z + b * 16, 2, 2, 63, 67, white); k.s.add(new T.SphereGeometry(1, 8, 6).scale(1, 1.5, 1).translate(x + a * 16, 68.2, z + b * 16), white, 60) }
  // the wooden room of the bell
  k.box(x, z, 24, 24, 63, 84, white); four(12, (at) => { sash(k, at, 0, 67, 5, 9, { glass: glass(), trim: cream, round: true, panes: [4, 5], key: true }); for (const e of [-1, 1]) for (const u of [5.6, 10.4]) slab(k, at, e * u - 0.7, e * u + 0.7, 64, 82, 0.5, wood); slab(k, at, -12.6, 12.6, 82, 84, 0.9, white) })
  k.box(x, z, 27.6, 27.6, 84, 85.2, white)
  // four clocks, each in a gable of its own
  k.box(x, z, 20, 20, 85.2, 102, white)
  four(10, (at) => {
    slab(k, at, -7.6, 7.6, 85.2, 99, 1, white)
    const disc = (r: number, d: number, c: T.Color) => { for (let i = 0; i < 24; i++) { const p = (j: number) => at(cos((j / 24) * PI * 2) * r, 92.4 + sin((j / 24) * PI * 2) * r, d); k.s.triangles([at(0, 92.4, d), p(i), p(i + 1)], c); k.s.line(p(i), p(i + 1)) } }
    disc(6, 1.1, paint('#3a4048')); disc(5.3, 1.2, paint('#fbf6e6'))
    for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; const p = (r: number, s: number) => at(cos(a) * r - sin(a) * s, 92.4 + sin(a) * r + cos(a) * s, 1.3); k.quad(p(4, -0.18), p(5, -0.18), p(5, 0.18), p(4, 0.18), paint('#2b3038')) }
    // it says one, for as long as anybody can remember
    for (const [a, r, w] of [[PI / 2, 4.6, 0.16], [PI / 3, 3.2, 0.26]]) { const p = (q: number, s: number) => at(cos(a) * q - sin(a) * s, 92.4 + sin(a) * q + cos(a) * s, 1.4); k.quad(p(-0.8, -w), p(r, -w * 0.5), p(r, w * 0.5), p(-0.8, w), paint('#2b3038')) }
    k.s.triangles([at(-9, 99, 1.2), at(9, 99, 1.2), at(0, 104, 1.2)], white); k.s.line(at(-9, 99, 1.2), at(9, 99, 1.2), at(0, 104, 1.2), at(-9, 99, 1.2))
    for (const e of [-1, 1]) k.quad(at(e * 9, 99, 1.2), at(0, 104, 1.2), at(0, 104, -9), at(e * 9, 99, -9), slate, true)
  })
  // eight sides with openings, and the bell behind them
  const oct = (r: number, y: number, n = 8) => ringOf(n, r, r, y, x, z, 0.5)
  k.loft([oct(10.6, 102), oct(10.6, 104.5)], white)
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * PI * 2; k.box(x + cos(a) * 9, z + sin(a) * 9, 2, 2.6, 104.5, 118, white, false, 90 - (a * 180) / PI) }
  k.loft([oct(4.6, 104.5), oct(3.4, 107), oct(2.8, 111), oct(0.6, 112.6)].map((r) => r), paint('#8a6a3c'))
  k.loft([oct(10.2, 116), oct(10.2, 118.6), oct(11.6, 119), oct(11.6, 120), oct(9.4, 121)], white)
  k.loft([oct(9.2, 121), oct(8.4, 125), oct(6.4, 129), oct(5, 131)], copper)
  k.loft([oct(5, 131), oct(5, 132.4)], white); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * PI * 2; k.box(x + cos(a) * 4, z + sin(a) * 4, 0.9, 1, 132.4, 140, white, false, 90 - (a * 180) / PI) }
  k.loft([oct(3, 132.4), oct(3, 140)], paint('#46525e'), false)
  k.loft([oct(5, 140), oct(5.4, 141.4), oct(4.4, 142.4)], white); k.loft([oct(4.4, 142.4), oct(3.6, 145), oct(1.7, 148), oct(0.9, 154), oct(0.3, 163)], copper)
  k.s.add(new T.SphereGeometry(1, 10, 7).translate(x, 158, z), paint('#e0b45c'), 60); k.s.triangles([[x, 162.6, z], [x + 4.2, 164.4, z], [x, 166.2, z]], paint('#e0b45c')); k.drum(x, z, 0.25, 160, TOWER.high, paint('#e0b45c'), 5)
  // ---------- the yard: brick in a pattern, and a line of plates that the point of the shadow walks along
  k.quad([-128, 0.06, 23], [128, 0.06, 23], [128, 0.06, 214], [-128, 0.06, 214], made('brick', '#b9705a', { size: 2 }), true)
  for (const e of [-1, 1]) {
    k.quad([e * 74 - 52, 0.1, 172], [e * 74 + 52, 0.1, 172], [e * 74 + 52, 0.1, 210], [e * 74 - 52, 0.1, 210], paint('#8fae5e'), true)
    for (let i = 0; i < 4; i++) { const [tx, tz] = [e * (34 + i * 26), 182 + (i % 2) * 16]; k.drum(tx, tz, 0.9, 0, 11, paint('#6a4c3a'), 7, 0.6); k.solid(rect(tx - 0.8, tz - 0.8, 1.6, 1.6), 0, 11); for (const [a, b, c, r] of [[0, 15, 0, 6.4], [3.4, 13, 2, 4.4], [-3.6, 14, -1, 4.6], [0.4, 19.4, 0.6, 4.4]]) k.s.add(new T.IcosahedronGeometry(r, 1).scale(1, 0.86, 1).translate(tx + a, b, tz + c), paint(i % 2 ? '#c9863f' : '#d8a24a'), 80) }
    for (const lz of [40, 96, 166]) { const lx = e * 126; k.drum(lx, lz, 0.34, 0, 9, paint('#2f3a40'), 7, 0.22); k.drum(lx, lz, 0.5, 9, 11, LAMP_PAINT, 6, 0.8); k.cone(lx, lz, 1, 11, 12, paint('#2f3a40'), 6); k.solid(rect(lx - 0.4, lz - 0.4, 0.8, 0.8), 0, 10) }
    for (let i = 0; i < 3; i++) { const bz = 62 + i * 40; k.box(e * 124, bz, 1.8, 7, 1.4, 1.7, paint('#8a5a3a')); k.box(e * 124.8, bz, 0.3, 7, 1.9, 3, paint('#8a5a3a')); for (const o of [-3, 3]) k.box(e * 124, bz + o, 1.6, 0.3, 0, 1.4, paint('#2f3a40')); k.solid(rect(e * 124 - 0.9, bz - 3.5, 1.8, 7), 0, 1.7) }
  }
  // the first president in bronze, in front of the door
  { const c = paint('#5f7f74'); k.box(0, 44, 7, 7, 0, 1, stone, true); k.box(0, 44, 5, 5, 1, 7, stone, true); k.box(0, 44, 5.8, 5.8, 6.4, 7, stone)
    k.loft([ringOf(10, 1.1, 0.8, 7, 0, 44), ringOf(10, 1.35, 0.95, 9.4, 0, 44), ringOf(10, 1.05, 0.7, 11.4, 0, 44), ringOf(10, 1.35, 0.7, 13, 0, 44), ringOf(10, 0.45, 0.4, 13.8, 0, 44)], c, false)
    k.s.add(new T.SphereGeometry(0.62, 10, 7).scale(0.9, 1.15, 1).translate(0, 14.5, 44.1), c, 80); k.s.add(new T.CylinderGeometry(0.3, 0.42, 3, 7).rotateZ(0.5).translate(-1.7, 11.7, 44.3), c, 60); k.s.add(new T.CylinderGeometry(0.3, 0.42, 2.4, 7).rotateX(-1).translate(1.4, 12, 45), c, 60)
    write(k.s, 'HE STOOD HERE', 0.5, paint('#8a7d69'), (u, v) => [u, 4 + v, 46.54]) }
  for (const h of HOURS) { const [bx, bz] = BRICKS[h]; k.quad([bx - 1.7, 0.12, bz + 1.1], [bx + 1.7, 0.12, bz + 1.1], [bx + 1.7, 0.12, bz - 1.1], [bx - 1.7, 0.12, bz - 1.1], stone, true) }
}
