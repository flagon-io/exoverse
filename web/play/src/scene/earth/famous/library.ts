/** The Library of Congress in Washington, the old house of 1897, from the side of the Capitol. The stairs go up; one goes in under them, as carriages did. In feet. */
import * as T from 'three'
import { rect } from '@/rules/home/house'
import { LIBRARY, walls } from '@/rules/places/sites'
import { made } from '@/engine/paint/finishes'
import { type Kit, ringOf } from '@/scene/earth/landmarks'
import { type Corner, LAMP_PAINT, roomPaint, windowPaint } from '@/engine/paint/solid'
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
  const lead = paint('#8f9a94')
  const roof = (x0: number, x1: number, z0: number, z1: number, y = TOP) => k.s.flat(rect(x0, z0, x1 - x0, z1 - z0), () => y, lead)
  /** Copper that leans from all four sides to a ridge, with its seams. light: a long lantern of glass on the ridge, from and to. */
  const hip = (x0: number, x1: number, z0: number, z1: number, y: number, high: number, light?: [number, number]) => {
    const long = x1 - x0 >= z1 - z0
    const [l0, l1, w0, w1] = long ? [x0, x1, z0, z1] : [z0, z1, x0, x1]
    const at = (l: number, w: number, h: number): Corner => (long ? [l, h, w] : [w, h, l])
    const [half, mid] = [(w1 - w0) / 2, (w0 + w1) / 2]
    const [a, b] = [l0 + half, l1 - half]
    const up = (...q: Corner[]) => { const [[ax, , az], [bx, , bz], [cx, , cz]] = q; const way = (bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 0 ? q : q.toReversed(); k.s.triangles(way.slice(2).flatMap((c, i) => [way[0], way[i + 1], c]), copper) }
    const top = y + high
    for (const w of [w0, w1]) {
      up(at(l0, w, y), at(l1, w, y), at(b, mid, top), at(a, mid, top))
      k.s.line(at(l0, w, y), at(l1, w, y))
      // a seam every so often, which ends at the ridge or where the corner comes down
      const n = Math.round((l1 - l0) / 9)
      for (let i = 1; i < n; i++) { const l = l0 + ((l1 - l0) * i) / n; const far = Math.min(1, (l - l0) / half, (l1 - l) / half); k.s.line(at(l, w, y + 0.05), at(l, w + (mid - w) * far, y + high * far + 0.05)) }
    }
    for (const [l, r] of [[l0, a], [l1, b]]) { up(at(l, w0, y), at(l, w1, y), at(r, mid, top)); k.s.line(at(l, w0, y), at(l, w1, y)); for (const w of [w0, w1]) k.s.line(at(l, w, y), at(r, mid, top)) }
    k.s.line(at(a, mid, top), at(b, mid, top))
    if (!light) return
    const [m, n] = [(light[0] + light[1]) / 2, light[1] - light[0]]
    const pan = (w: number, d: number, lo: number, hi: number, c: T.Color) => (long ? k.box(m, mid, n + w, d, lo, hi, c, true) : k.box(mid, m, d, n + w, lo, hi, c, true))
    pan(0, 8, top - 3.6, top + 2.4, windowPaint(18)); pan(1.4, 9.4, top + 2.4, top + 3.2, copper)
    for (let i = 0, c = Math.round(n / 12); i <= c; i++) { const l = light[0] + (n * i) / c; if (long) k.box(l, mid, 0.7, 8.6, top - 3.6, top + 2.4, trim); else k.box(mid, l, 8.6, 0.7, top - 3.6, top + 2.4, trim) }
  }
  /** A wall to a court: brick of a lighter kind, and plain windows. */
  const pale = made('brick', '#e2d8c2')
  const inner = (at: Wall, half: number, n: number, high = TOP) => {
    pane(k, at, -half, half, 0, high, 0, pale)
    k.s.line(at(-half, 0), at(-half, high)); k.s.line(at(half, 0), at(half, high))
    for (let i = 0; i < n; i++) for (const [y, h] of [[7, 9], [25, 13], [47, 9]]) {
      const u = ((i + 0.5) / n - 0.5) * 2 * half
      pane(k, at, u - 3, u + 3, y - 0.6, y + h + 0.6, 0.15, trim, true); pane(k, at, u - 2.4, u + 2.4, y, y + h, 0.25, glass(), true)
      pane(k, at, u - 3.5, u + 3.5, y - 1.3, y - 0.6, 0.4, trim, true)
    }
    slab(k, at, -half, half, 20, 21, 0.5, trim); slab(k, at, -half, half, high - 1.6, high, 1, trim)
  }
  const solid = (x0: number, x1: number, z0: number, z1: number, high = TOP) => k.solid(rect(x0, z0, x1 - x0, z1 - z0), 0, high)
  // ---------- four wings around the round room, and a pavilion at each corner
  const [hw, back, front] = [226, -166, 150]
  for (const e of [-1, 1]) {
    face(wallAt(e * 116, front, 0), 64, 8); face(wallAt(e * 116, back, 2), 64, 6, false, false, false)
    face(wallAt(e * hw, -8, e > 0 ? 1 : 3), 120, 12, false, false, false)
    for (const [z, way] of [[front + 7, 0], [back - 7, 2]] as const) {
      const cx = e * 206
      face(wallAt(cx, z, way), 27, 3, way === 0, false, way === 0); const s = way === 0 ? 1 : -1
      face(wallAt(cx + 27, z - s * 23, 1), 23, 2, false, false, false); face(wallAt(cx - 27, z - s * 23, 3), 23, 2, false, false, false)
      solid(cx - 27, cx + 27, Math.min(z, z - s * 46), Math.max(z, z - s * 46)); roof(cx - 27, cx + 27, Math.min(z, z - s * 46), Math.max(z, z - s * 46))
      // a low roof of copper on each
      const mz = z - s * 23
      k.loft([ringOf(4, 32, 27, TOP + 1, cx, mz, 0.5), ringOf(4, 28, 23, TOP + 10, cx, mz, 0.5), ringOf(4, 9, 8, TOP + 17, cx, mz, 0.5), ringOf(4, 0.1, 0.1, TOP + 18, cx, mz, 0.5)], copper)
    }
    const both = (from: number, to: number): [number, number] => (e > 0 ? [from, to] : [-to, -from])
    solid(...both(52, 180), 96, front); solid(...both(172, hw), -128, 112)
    roof(...both(52, 172), 96, front); roof(...both(172, hw), -128, 112); roof(...both(172, 180), 112, front); roof(...both(172, 180), back - 3, -128)
    hip(...both(58, 220), 102, 144, TOP, 9, both(84, 150)); hip(...both(178, 220), -161, 144, TOP, 9, [-84, 66])
    // what one sees of it from the courts
    inner(wallAt(e * 112, 96, 2), 60, 7); inner(wallAt(e * 97, -112, 0), 75, 9)
    const way = e > 0 ? 3 : 1
    inner(wallAt(e * 172, 60, way), 36, 4); inner(wallAt(e * 172, -68, way), 44, 5)
    pane(k, wallAt(e * 172, 0, way), -24, 24, 60, TOP, 0, pale)
    // where the books are: a wing of them from the round room to each side
    for (const [z, to] of [[24, 0], [-24, 2]] as const) inner(wallAt(e * 117, z, to), 55, 7, 62)
    solid(...both(62, 172), -24, 24, 62); roof(...both(58, 172), -24, 24, 62); hip(...both(50, 168), -19, 19, 62, 8, both(86, 148))
    inner(wallAt(e * 22, -87, e > 0 ? 1 : 3), 25, 3, 62)
    // the courts: paved around a bed, with a basin in the middle of it, and two benches nobody is told about
    const court = (q: [number, number][], x0: number, x1: number, z0: number, z1: number) => {
      const on = (p: [number, number][]) => (e > 0 ? p : p.map(([x, z]): [number, number] => [-x, z]).reverse())
      k.s.flat(on(q), () => 0.08, made('ashlar', '#c9c0ae', { size: 5 }))
      const [x, z] = [(e * (x0 + x1)) / 2, (z0 + z1) / 2]
      k.box(x, z, x1 - x0, z1 - z0, 0, 0.9, trim, true); k.box(x, z, x1 - x0 - 1.6, z1 - z0 - 1.6, 0.9, 1.15, paint('#8fc24a'))
      k.drum(x, z, 6.5, 0.9, 2.6, trim, 16); k.drum(x, z, 5.7, 2.6, 2.7, paint('#6fb8c4'), 16); k.drum(x, z, 0.9, 2.6, 6, trim, 8, 0.5); k.drum(x, z, 2.4, 6, 6.6, trim, 12)
      for (const i of [-1, 1]) for (const j of [-1, 1]) { const [a, c] = [x + (i * (x1 - x0)) / 3.2, z + (j * (z1 - z0)) / 3.6]; k.drum(a, c, 0.5, 1, 7, paint('#7a5a3c'), 7); k.s.add(new T.IcosahedronGeometry(4.6, 1).scale(1, 0.95, 1).translate(a, 9.6, c), paint(i * j > 0 ? '#4f9a4a' : '#5fae4e'), 30) }
      for (const i of [-1, 1]) { k.box(x + i * 16, z1 + 4, 7, 1.8, 1.5, 1.9, paint('#a8713f'), true); for (const o of [-2.6, 2.6]) k.box(x + i * 16 + o, z1 + 4, 0.5, 1.5, 0, 1.5, bronze) }
    }
    court([[52, 36], [62, 26], [62, 24], [172, 24], [172, 96], [52, 96]], 80, 152, 40, 80)
    court([[22, -112], [172, -112], [172, -24], [62, -24], [62, -26], [26, -62], [22, -62]], 76, 152, -92, -46)
  }
  face(wallAt(0, back - 3, 2), 52, 5, false, false, false)
  solid(-180, 180, back, -112); roof(-172, 172, back - 3, -112); hip(-220, 220, -161, -119, TOP, 9, [-60, 60])
  pane(k, wallAt(0, -112, 0), -22, 22, 60, TOP, 0, pale)
  solid(-22, 22, -112, -62, 62); roof(-22, 22, -112, -58, 62); hip(-17, 17, -110, -50, 62, 7)
  // the round room, as one sees it from the courts: eight sides of stone, and light from high up
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2
    const at: Wall = (u, y, d = 0) => [cos(a) * (62 + d) + sin(a) * u, y, sin(a) * (62 + d) - cos(a) * u]
    const w = 62 * Math.tan(PI / 8)
    if (i === 2) { pane(k, at, -w, -6.7, 0, 60, 0, stone); pane(k, at, 6.7, w, 0, 60, 0, stone); pane(k, at, -6.7, 6.7, 15, 60, 0, stone); continue }
    pane(k, at, -w, w, 0, GROUND, 0, rough); pane(k, at, -w, w, GROUND, 60, 0, stone); k.s.line(at(w, 0), at(w, 60))
    if (i % 2 === 0) continue
    for (const u of [-15, 0, 15]) { sash(k, at, u, 6, 5, 8, { glass: glass(), trim, panes: [2, 2] }); sash(k, at, u, GROUND + 6, 7.5, 20, { glass: glass(), trim, round: true, panes: [2, 4], key: true }) }
    for (const u of [-w + 1.4, -7.5, 7.5, w - 1.4]) slab(k, at, u - 1, u + 1, GROUND + 1, 58, 0.7, trim)
    slab(k, at, -w, w, GROUND - 1.2, GROUND, 0.9, trim); slab(k, at, -w, w, 58, 60, 1.2, trim)
  }
  // what connects the round room to the front
  for (const e of [-1, 1]) { inner(wallAt(e * 52, 66, e > 0 ? 1 : 3), 30, 4); solid(e > 0 ? 9 : -52, e > 0 ? 52 : -9, 58, 168) }
  k.s.flat([[-52, 35.7], [-25.7, 62], [25.7, 62], [52, 35.7], [52, 140], [-52, 140]], () => TOP, lead); hip(-46, 46, 48, 138, TOP, 11, [66, 92]); k.solid(rect(-9, 54, 18, 114), 17, TOP)
  // ---------- the middle of the front: seven arches, columns in pairs, and round windows with somebody looking out of each
  const mid = wallAt(0, 168, 0)
  face(mid, 52, 7, true, true)
  for (const e of [-1, 1]) { const at = wallAt(e * 52, 159, e > 0 ? 1 : 3); pane(k, at, -9, 9, 0, GROUND, 0, rough); pane(k, at, -9, 9, GROUND, TOP + 12, 0, stone); sash(k, at, 0, GROUND + 5, 6, 13, { glass: glass(), trim, round: true, panes: [2, 4] }) }
  pane(k, mid, -52, 52, TOP, TOP + 12, 0, stone, true); slab(k, mid, -53.5, 53.5, TOP + 11, TOP + 13, 2.4, trim); roof(-52, 52, 140, 168, TOP + 12); hip(-45, 45, 145, 161, TOP + 12, 4); pane(k, wallAt(0, 140, 2), -52, 52, TOP, TOP + 12, 0, stone, true)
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
  k.loft([oct(62, 60), oct(62, 82)], stone); k.loft([oct(64, 82), oct(64, 84), oct(55, 84)], trim)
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
