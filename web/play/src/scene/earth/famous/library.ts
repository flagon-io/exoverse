/** The Library of Congress in Washington, the old house of 1897, from the side of the Capitol. The stairs go up; one goes in under them, as carriages did. In feet. */
import * as T from 'three'
import { rect } from '@/rules/home/house'
import { LIBRARY, walls } from '@/rules/places/sites'
import { made } from '@/engine/paint/finishes'
import { type Kit, ringOf } from '@/scene/earth/landmarks'
import { LAMP_PAINT, roomPaint, windowPaint } from '@/engine/paint/solid'
import { balustrade, cos, paint, PI, pane, sash, sin, slab, type Wall, wallAt } from './build'
import { corinthian } from './set'
import { statue } from './statues'

const [GROUND, MAIN, TOP] = [20, 50, 68]
export function library(k: Kit) {
  const [rough, stone, trim, copper, ribs, gold, bronze] = [made('ashlar', '#cfc6b6', { size: 5 }), made('ashlar', '#ddd5c5', { size: 6 }), paint('#eee7d8'), paint('#7fb09c'), paint('#6a9a88'), paint('#e8b84c'), paint('#4f7466')]
  const shine = roomPaint('#e9e0cc')
  let lit = 0
  const glass = () => (lit++ % 4 ? windowPaint(17.4 + (lit % 6) * 0.4) : paint('#4a5661'))
  /** A piece of front: rough below, tall round windows over that, square ones under the eaves. n: how many. */
  const face = (at: Wall, half: number, n: number, columns = false, gap = false, fine = true) => {
    for (const [a, b] of gap ? [[-half, -6.7], [6.7, half]] : [[-half, half]]) pane(k, at, a, b, 0, GROUND, 0, rough)
    if (gap) pane(k, at, -6.7, 6.7, 15, GROUND, 0, rough)
    pane(k, at, -half, half, GROUND, TOP, 0, stone)
    k.s.line(at(-half, 0), at(-half, TOP)); k.s.line(at(half, 0), at(half, TOP))
    const each = (2 * half) / n
    for (let i = 0; i < n; i++) {
      const u = -half + each * (i + 0.5)
      if (!(gap && Math.abs(u) < 14)) sash(k, at, u, 6, 4.4, 8, { glass: glass(), trim, panes: [2, 3] })
      sash(k, at, u, GROUND + 5, 6, 13, { glass: glass(), trim, round: true, panes: fine ? [2, 4] : [2, 2], key: fine })
      sash(k, at, u, MAIN + 5, 4.4, 7, { glass: glass(), trim, panes: fine ? [2, 2] : [1, 2] })
      if (columns) for (const e of i === 0 ? [-1, 1] : [1]) { for (const o of [-1.6, 1.6]) { const q = at(u + (e * each) / 2 + o, 0, 2.6); corinthian(k, q[0], q[2], 1.2, GROUND + 2, MAIN, shine, shine, 9) } slab(k, at, u + (e * each) / 2 - 3.4, u + (e * each) / 2 + 3.4, GROUND, GROUND + 2, 4.6, trim) }
      else if (i) slab(k, at, u - each / 2 - 0.8, u - each / 2 + 0.8, GROUND + 1, TOP - 4, 0.6, trim)
    }
    slab(k, at, -half - 0.6, half + 0.6, GROUND - 1.4, GROUND, 1.2, trim); slab(k, at, -half - 0.6, half + 0.6, MAIN, MAIN + 1.8, columns ? 5 : 1.2, trim); slab(k, at, -half - 1.4, half + 1.4, TOP - 2.4, TOP, 2.4, trim)
    if (fine) for (let i = 0; i < half; i++) slab(k, at, -half + i * 2 + 0.5, -half + i * 2 + 1.4, TOP - 3.4, TOP - 2.4, 1.6, trim, false)
    balustrade(k, at, -half, half, TOP, 3.4, trim, fine ? 2.6 : 6, -0.4)
  }
  const roof = (x0: number, x1: number, z0: number, z1: number, y = TOP) => k.s.flat(rect(x0, z0, x1 - x0, z1 - z0), () => y, paint('#8f9a94'))
  const solid = (x0: number, x1: number, z0: number, z1: number, high = TOP) => k.solid(rect(x0, z0, x1 - x0, z1 - z0), 0, high)
  // ---------- four wings around the round room, and a pavilion at each corner
  const [hw, back, front] = [226, -166, 150]
  for (const e of [-1, 1]) {
    face(wallAt(e * 116, front, 0), 64, 8); face(wallAt(e * 116, back, 2), 64, 6, false, false, false)
    face(wallAt(e * hw, -8, e > 0 ? 1 : 3), 112, 12, false, false, false)
    for (const [z, way] of [[front + 7, 0], [back - 7, 2]] as const) {
      const cx = e * 206
      face(wallAt(cx, z, way), 27, 3, way === 0, false, way === 0); const s = way === 0 ? 1 : -1
      face(wallAt(cx + 27, z - s * 23, 1), 23, 2, false, false, false); face(wallAt(cx - 27, z - s * 23, 3), 23, 2, false, false, false)
      solid(cx - 27, cx + 27, Math.min(z, z - s * 46), Math.max(z, z - s * 46)); roof(cx - 27, cx + 27, Math.min(z, z - s * 46), Math.max(z, z - s * 46))
      // a low roof of copper on each
      const mz = z - s * 23
      k.loft([ringOf(4, 32, 27, TOP + 1, cx, mz, 0.5), ringOf(4, 28, 23, TOP + 10, cx, mz, 0.5), ringOf(4, 9, 8, TOP + 17, cx, mz, 0.5), ringOf(4, 0.1, 0.1, TOP + 18, cx, mz, 0.5)], copper)
    }
    solid(e > 0 ? 52 : -180, e > 0 ? 180 : -52, 96, front); solid(e > 0 ? 172 : -hw, e > 0 ? hw : -172, -120, 104)
    roof(Math.min(e * 52, e * 180), Math.max(e * 52, e * 180), 96, front); roof(Math.min(e * 172, e * hw), Math.max(e * 172, e * hw), -120, 104)
  }
  face(wallAt(0, back - 3, 2), 52, 5, false, false, false)
  solid(-180, 180, back, -112); roof(-180, 180, back - 3, -112)
  // what connects the round room to the front
  for (const e of [-1, 1]) { k.quad([e * 52, 0, 40], [e * 52, 0, 150], [e * 52, TOP, 150], [e * 52, TOP, 40], stone, true); solid(e > 0 ? 9 : -52, e > 0 ? 52 : -9, 58, 168) }
  roof(-52, 52, 40, 168); k.solid(rect(-9, 54, 18, 114), 17, TOP)
  // ---------- the middle of the front: seven arches, columns in pairs, and round windows with somebody looking out of each
  const mid = wallAt(0, 168, 0)
  face(mid, 52, 7, true, true)
  for (const e of [-1, 1]) { const at = wallAt(e * 52, 159, e > 0 ? 1 : 3); pane(k, at, -9, 9, 0, GROUND, 0, rough); pane(k, at, -9, 9, GROUND, TOP + 12, 0, stone); sash(k, at, 0, GROUND + 5, 6, 13, { glass: glass(), trim, round: true, panes: [2, 4] }) }
  pane(k, mid, -52, 52, TOP, TOP + 12, 0, stone, true); slab(k, mid, -53.5, 53.5, TOP + 11, TOP + 13, 2.4, trim); roof(-52, 52, 140, 168, TOP + 12)
  for (let i = 0; i < 7; i++) {
    const u = (i - 3) * 14.85
    const disc = (r: number, d: number, c: T.Color) => { for (let j = 0; j < 18; j++) { const p = (n: number) => mid(u + cos((n / 18) * PI * 2) * r, TOP + 5.6 + sin((n / 18) * PI * 2) * r, d); k.s.triangles([mid(u, TOP + 5.6, d), p(j), p(j + 1)], c); k.s.line(p(j), p(j + 1)) } }
    disc(3.8, 0.4, trim); disc(3, 0.5, glass())
    const [x, y, z] = mid(u, TOP + 4.4, 1.2)
    k.box(x, z, 2.2, 1.6, TOP + 1.6, TOP + 3.4, trim); k.s.add(new T.SphereGeometry(1.5, 9, 6).scale(1.1, 0.8, 0.6).translate(x, y - 0.4, z), trim, 80); k.s.add(new T.SphereGeometry(0.85, 9, 7).scale(0.85, 1.15, 1).translate(x, y + 1.6, z), trim, 80)
  }
  for (const [u, who] of [[-44, 'history'], [-15, 'art'], [15, 'law'], [44, 'poetry']] as const) statue(k, u, TOP + 13, 166, 1.7, 0, who, trim, trim)
  // ---------- the stairs: down to both sides from a landing, over the way in
  const [z0, z1, lx] = [168, 192, 36]
  const LAND = wallAt(0, z1, 0)
  k.s.flat(rect(-lx, z0, 2 * lx, z1 - z0), () => GROUND, trim)
  for (const e of [-1, 1]) {
    // the landing stands on three arches
    pane(k, LAND, Math.min(e * 6.7, e * lx), Math.max(e * 6.7, e * lx), 0, GROUND, 0, rough); k.solid(rect(e > 0 ? 6.7 : -lx, z0, lx - 6.7, z1 - z0), 0, GROUND)
    const n = 30
    for (let i = 0; i < n; i++) { const [a, y] = [lx + i * 1.5, GROUND - ((i + 1) * GROUND) / n]; const h = GROUND / n; const at = wallAt(e * a, (z0 + z1) / 2, e > 0 ? 1 : 3); pane(k, at, -12, 12, y, y + h, 0, trim); k.quad([e * a, y, z0], [e * (a + 1.5), y, z0], [e * (a + 1.5), y, z1], [e * a, y, z1], trim); k.quad([e * a, 0, z1], [e * (a + 1.5), 0, z1], [e * (a + 1.5), y, z1], [e * a, y, z1], rough); if (y > 0.1) k.solid(rect(Math.min(e * a, e * (a + 1.5)), z0, 1.5, z1 - z0), 0, y) }
    const end = lx + n * 1.5
    k.bar([e * lx, GROUND + 3, z1 - 0.6], [e * end, 3.2, z1 - 0.6], 1, trim); for (let i = 0; i < 16; i++) { const a = lx + ((i + 0.5) / 16) * (end - lx); const y = GROUND * (1 - (a - lx) / (end - lx)); k.box(e * a, z1 - 0.6, 0.7, 0.7, y, y + 3, trim) }
    k.s.line([e * lx, GROUND, z1], [e * end, 0, z1])
    for (const x of [lx, end]) { const y = x === lx ? GROUND : 0; k.box(e * x, z1 - 0.6, 3, 3, y, y + 5, trim, true); k.drum(e * x, z1 - 0.6, 0.3, y + 5, y + 10, bronze, 7); for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; k.s.add(new T.SphereGeometry(0.6, 8, 6).translate(e * x + (i ? cos(a) * 1.3 : 0), y + (i ? 10 : 11.6), z1 - 0.6 + (i ? sin(a) * 1.3 : 0)), LAMP_PAINT, 80) } }
  }
  pane(k, LAND, -6.7, 6.7, 15, GROUND, 0, rough); k.solid(rect(-6.7, z0, 13.4, z1 - z0), 15, GROUND)
  slab(k, LAND, -7.8, -6.7, 0, 15, 0.8, trim); slab(k, LAND, 6.7, 7.8, 0, 15, 0.8, trim); slab(k, LAND, -8.6, 8.6, 15, 16.4, 1.2, trim); slab(k, LAND, -lx, lx, GROUND - 1.2, GROUND, 0.8, trim); balustrade(k, LAND, -lx + 1.6, lx - 1.6, GROUND, 3.2, trim, 1.8, -0.6)
  // the way in, under it
  for (const e of [-1, 1]) { k.quad([e * 6.7, 0, 150], [e * 6.7, 0, z1], [e * 6.7, 15, z1], [e * 6.7, 15, 150], rough); for (const z of [174, 184]) k.box(e * 6.3, z, 0.8, 1.2, 8, 10, LAMP_PAINT) }
  k.quad([-6.7, 15, 150], [6.7, 15, 150], [6.7, 15, z1], [-6.7, 15, z1], trim); k.quad([-6.7, 0.08, 150], [6.7, 0.08, 150], [6.7, 0.08, z1], [-6.7, 0.08, z1], paint('#b9ad9a'))
  // ---------- the dome
  const oct = (r: number, y: number) => ringOf(8, r / cos(PI / 8), r / cos(PI / 8), y, 0, 0, 0.5)
  k.loft([oct(62, 60), oct(62, 82)], stone); k.loft([oct(64, 82), oct(64, 84)], trim)
  k.loft([oct(56, 84), oct(56, 112)], stone); k.loft([oct(59.5, 112), oct(59.5, 114.6), oct(57, 114.6)], trim)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2
    const at: Wall = (u, y, d = 0) => [cos(a) * (56 + d) + sin(a) * u, y, sin(a) * (56 + d) - cos(a) * u]
    // a half round window as wide as a street in each side
    const p = (j: number, r: number, d: number) => at(cos((1 - j / 12) * PI) * r, 87 + sin((j / 12) * PI) * r, d)
    const g = windowPaint(19.5)
    for (let j = 0; j < 12; j++) { k.s.triangles([at(0, 87, 0.4), p(j, 17, 0.4), p(j + 1, 17, 0.4)], g); k.quad(p(j, 17, 0.6), p(j + 1, 17, 0.6), p(j + 1, 19, 0.6), p(j, 19, 0.6), trim); k.s.line(p(j, 17, 0.6), p(j + 1, 17, 0.6)); k.s.line(p(j, 19, 0.6), p(j + 1, 19, 0.6)); if (j % 3 === 0 && j) k.quad(p(j - 0.12, 17, 0.55), p(j + 0.12, 17, 0.55), at(0.2, 87, 0.55), at(-0.2, 87, 0.55), trim) }
    slab(k, at, -19, 19, 85.6, 87, 1, trim)
    for (const e of [-1, 1]) slab(k, at, e * 21.4 - 1.4, e * 21.4 + 1.4, 84, 112, 1, trim)
  }
  const cap: [number, number][] = [[56, 114.6], [54, 121], [49.5, 129], [42, 137], [32, 143.5], [20, 148], [13, 149.6]]
  k.loft(cap.map(([r, y]) => oct(r, y)), copper)
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * PI * 2; cap.slice(1).forEach(([r, y], j) => { const [q, w] = cap[j]; const f = 1 / cos(PI / 8); k.bar([cos(a) * q * f, w, sin(a) * q * f], [cos(a) * r * f, y, sin(a) * r * f], 1.6, ribs) }) }
  k.loft([oct(13, 149.6), oct(13, 152), oct(11, 152)], trim)
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * PI * 2; k.drum(cos(a) * 9.6, sin(a) * 9.6, 1.1, 152, 166, trim, 8) }
  k.loft([oct(6, 152), oct(6, 166)], windowPaint(18), true); k.loft([oct(12, 166), oct(12, 168), oct(9, 171), oct(4, 176), oct(2, 181)], copper)
  // and the flame on top of it, which is gold
  k.loft([oct(2, 181), oct(3.4, 184), oct(2.6, 185)], gold); for (const [r, y, h, t] of [[2.6, 185, 7, 0], [1.6, 187, 8, 0.5]] as const) k.s.add(new T.ConeGeometry(r, h, 7).rotateY(t).translate(t, y + h / 2, 0), gold, 40)
  // ---------- the court in front, and a fountain with somebody from the sea who is out of a job
  k.quad([-232, 0.06, 157], [232, 0.06, 157], [232, 0.06, 268], [-232, 0.06, 268], made('ashlar', '#c4baa8', { size: 6 }), true)
  const fz = 236
  const pool = (r: number) => Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * PI; return [cos(a) * r, fz - 14 + sin(a) * r * 0.8] as [number, number] })
  k.s.prism(pool(28), 0, 2.2, trim); k.s.flat(pool(26), () => 2.3, paint('#6fb8c4')); k.s.line(...pool(26).map(([x, z]) => [x, 2.32, z] as [number, number, number])); k.solid(pool(28), 0, 2.4)
  k.box(0, fz - 16, 56, 4, 0, 13, rough, true); k.box(0, fz - 16, 58, 5, 13, 14.4, trim); balustrade(k, wallAt(0, fz - 16, 0), -28, 28, 14.4, 3, trim, 2)
  const wall = wallAt(0, fz - 14, 0)
  for (const u of [-18, 0, 18]) { const w = u ? 4 : 5.4; pane(k, wall, u - w, u + w, 2.2, 8, 0.1, paint('#8f8676')); for (let j = 0; j < 10; j++) { const p = (n: number, r: number) => wall(u + cos((n / 10) * PI) * r, 8 + sin((n / 10) * PI) * r * 0.86, 0.1); k.s.triangles([wall(u, 8, 0.1), p(j, w), p(j + 1, w)], paint('#8f8676')); k.s.line(p(j, w), p(j + 1, w)) } }
  for (const [x, z, r] of [[0, fz - 9, 3.6], [-11, fz - 3, 2.6], [11, fz - 3, 2.6]]) k.s.add(new T.IcosahedronGeometry(r, 1).scale(1.2, 0.7, 1).translate(x, 2.4, z), paint('#6f7a74'), 20)
  // he sits, with a beard, and has two horses that end as fish
  k.loft([ringOf(12, 2.2, 1.8, 4.4, 0, fz - 7.6), ringOf(12, 2, 1.8, 6, 0, fz - 7.8), ringOf(12, 1.3, 1, 7, 0, fz - 9), ringOf(12, 1.9, 1.1, 9.4, 0, fz - 9.2), ringOf(12, 0.6, 0.6, 10.3, 0, fz - 9)], bronze, false)
  k.s.add(new T.SphereGeometry(0.95, 12, 9).scale(0.9, 1.15, 1).translate(0, 11.3, fz - 8.8), bronze, 80); k.s.add(new T.ConeGeometry(0.8, 1.8, 8).rotateX(PI).translate(0, 10, fz - 8.1), bronze, 60)
  for (const e of [-1, 1]) {
    k.bar([e * 1.8, 9, fz - 9.2], [e * 3, 7, fz - 7.6], 0.8, bronze); k.bar([e * 0.9, 5.6, fz - 7], [e * 1.2, 3, fz - 5], 1.1, bronze)
    const pts: [number, number, number][] = [[e * 17, 2.6, fz - 4], [e * 14, 3.4, fz - 2], [e * 11.5, 5, fz - 1.4], [e * 10, 7.6, fz - 0.8], [e * 9.2, 9.4, fz + 0.4]]
    pts.slice(1).forEach((p, i) => { const [a, b] = [new T.Vector3(...pts[i]), new T.Vector3(...p)]; const way = b.clone().sub(a); k.s.add(new T.CylinderGeometry([0.9, 1.3, 1.1, 0.7][i], [0.4, 0.9, 1.3, 1.1][i], way.length() * 1.15, 9).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), bronze, 70) })
    k.s.add(new T.SphereGeometry(0.8, 9, 6).scale(0.8, 0.8, 1.7).rotateX(0.5).translate(e * 9.1, 9.7, fz + 1.4), bronze, 80); for (const o of [-1, 1]) { k.s.add(new T.ConeGeometry(0.2, 0.8, 5).translate(e * 9.1 + o * 0.35, 10.7, fz + 0.6), bronze, 40); k.bar([e * 10.4 + o * 0.7, 6, fz - 0.4], [e * 10 + o, 4.6, fz + 2.4], 0.5, bronze) }
  }
  for (const e of [-1, 1]) for (const [x, z] of [[96, 214], [150, 214], [96, 252], [204, 252]]) { k.drum(e * x, z, 0.35, 0, 12, bronze, 7, 0.24); k.s.add(new T.SphereGeometry(1, 9, 7).translate(e * x, 12.8, z), LAMP_PAINT, 80); k.solid(rect(e * x - 0.4, z - 0.4, 0.8, 0.8), 0, 12) }
  for (const r of LIBRARY) k.blocks.push(...walls(r))
}
