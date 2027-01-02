/**
 * The red castle on the Mall in Washington: sandstone, round arches, and nine towers of which no two are alike. From the outline that the map has of
 * it, in feet, with the front to z: that is the north, so x goes to the west. What is under it is in castle-in.ts.
 */
import * as T from 'three'
import { rect } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { CASTLE, walls } from '@/rules/places/sites'
import { made } from '@/engine/paint/finishes'
import { write } from '@/engine/paint/letters'
import { type Corner, roomPaint, windowPaint } from '@/engine/paint/solid'
import { type Kit, ringOf } from '@/scene/earth/landmarks'
import { cos, paint, PI, pane, sash, sin, slab, type Wall, wallAt } from './build'

type Box = { x0: number; x1: number; z0: number; z1: number }
const box = (x0: number, x1: number, z0: number, z1: number): Box => ({ x0, x1, z0, z1 })
/** Its four walls, from the front around to the right: how one hangs something on it, and how far it goes to both sides. */
const around = ({ x0, x1, z0, z1 }: Box): [at: Wall, half: number][] => { const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2]; return [[wallAt(x, z1, 0), (x1 - x0) / 2], [wallAt(x1, z, 1), (z1 - z0) / 2], [wallAt(x, z0, 2), (x1 - x0) / 2], [wallAt(x0, z, 3), (z1 - z0) / 2]] }

export function castle(k: Kit) {
  const [stone, base, trim, light, slate, lead, dark, board, wood] = [made('ashlar', '#c96f5b', { size: 3 }), made('ashlar', '#a9574a', { size: 3, wear: 1 }), paint('#d98a72'), paint('#ecb295'), made('scales', '#5f6470', { size: 2 }), paint('#7b808a'), paint('#3a3038'), paint('#c9a878'), paint('#5b3d31')]
  let n = 0
  const glass = () => (n++ % 4 ? paint('#4a5568') : windowPaint(0.04 + (n % 5) * 0.08))
  const inked = (at: Wall, u0: number, u1: number, y0: number, y1: number, c = stone) => pane(k, at, u0, u1, y0, y1, 0, c, true)
  /** What most of its walls end in: a row of small teeth, a ledge on them, and battlements. */
  const teeth = (at: Wall, u0: number, u1: number, y: number) => {
    slab(k, at, u0, u1, y, y + 1, 0.9, trim)
    const many = Math.max(2, Math.round((u1 - u0) / 2.6))
    for (let i = 0; i < many; i++) { const u = u0 + ((i + 0.5) / many) * (u1 - u0); slab(k, at, u - 0.5, u + 0.5, y - 1.5, y, 0.6, trim, false) }
  }
  const merlons = (at: Wall, u0: number, u1: number, y: number, size = 2.6) => {
    slab(k, at, u0, u1, y, y + 1.2, 0.8, stone, true, -0.6)
    const many = Math.max(2, Math.round((u1 - u0 + size * 0.7) / (size * 1.7)))
    const step = (u1 - u0 - size) / (many - 1)
    for (let i = 0; i < many; i++) { const u = u0 + i * step; slab(k, at, u, u + size, y + 1.2, y + 3.6, 0.8, stone, true, -0.6); pane(k, at, u, u + size, y + 1.2, y + 3.6, -0.6, stone); slab(k, at, u - 0.2, u + size + 0.2, y + 3.6, y + 4.1, 1, light, false, -0.8) }
  }
  /** A window with a round head, as they all are. covered: with a board over it, since it is being renovated. */
  const window = (at: Wall, u: number, y: number, w: number, h: number, covered = false) => {
    if (!covered) return sash(k, at, u, y, w, h, { glass: glass(), trim: light, round: true, panes: [w > 3.4 ? 3 : 2, Math.max(2, Math.round(h / 3))], frame: 0.55 })
    slab(k, at, u - w / 2 - 0.6, u + w / 2 + 0.6, y - 0.6, y + h + w / 2 + 0.6, 0.5, board)
    for (let i = 1; i < 4; i++) { const v = y - 0.6 + ((h + w / 2 + 1.2) * i) / 4; k.s.line(at(u - w / 2 - 0.6, v, 0.52), at(u + w / 2 + 0.6, v, 0.52)) }
  }
  const pairs = (at: Wall, half: number, each: number, y: number, h: number, cover: (i: number) => boolean = () => false) => { const many = Math.max(1, Math.floor((half * 2 - 3) / each)); for (let i = 0; i < many; i++) { const u = (i - (many - 1) / 2) * each; for (const e of [-1, 1]) window(at, u + e * 1.9, y, 2.6, h, cover(i)) } }
  /** A part of the building, from the ground to the top of its walls, that nobody gets into. */
  const part = (b: Box, high: number) => {
    k.s.prism(rect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0), 0, high, stone)
    k.solid(rect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0), 0, high)
    for (const [at, l] of around(b)) slab(k, at, -l - 0.4, l + 0.4, 0, 3, 0.5, base)
  }
  /** Two slopes that lean on each other, and the walls under their ends. */
  const gable = (b: Box, low: number, high: number, along: 'x' | 'z', over = 1) => {
    const c = (u: number, y: number, v: number): Corner => (along === 'x' ? [u, y, v] : [v, y, u])
    const [a0, a1, b0, b1] = along === 'x' ? [b.x0, b.x1, b.z0, b.z1] : [b.z0, b.z1, b.x0, b.x1]
    const mid = (b0 + b1) / 2
    for (const e of [b0 - over, b1 + over]) k.quad(c(a0, low - 0.4, e), c(a1, low - 0.4, e), c(a1, high, mid), c(a0, high, mid), slate, true)
    for (const a of [a0, a1]) { k.s.triangles([c(a, low, b0), c(a, low, b1), c(a, high - 0.5, mid)], stone); for (const e of [b0, b1]) k.bar(c(a, low, e), c(a, high, mid), 1.3, light) }
  }
  /** One with eight sides, or round enough. */
  const turret = (x: number, z: number, r: number, low: number, high: number, sides = 8, solid = true) => {
    k.drum(x, z, r, low, high, stone, sides)
    if (solid) k.solid(Array.from({ length: 8 }, (_, i): Point => [x + cos((i / 8) * PI * 2) * r, z + sin((i / 8) * PI * 2) * r]), low, high)
  }
  const ledge = (x: number, z: number, r: number, y: number, sides = 8) => { k.drum(x, z, r + 0.5, y, y + 1, trim, sides); k.s.line(...[...ringOf(sides, r + 0.5, r + 0.5, y + 1, x, z), ringOf(sides, r + 0.5, r + 0.5, y + 1, x, z)[0]]) }
  /** Narrow slits around one of those. */
  const slits = (x: number, z: number, r: number, y: number, h: number, sides = 8, w = 1) => { const flat = r * cos(PI / sides); for (let i = 0; i < sides; i++) { const a = ((i + 0.5) / sides) * PI * 2; const p = (u: number, v: number): Corner => [x + cos(a) * (flat + 0.25) - sin(a) * u, v, z + sin(a) * (flat + 0.25) + cos(a) * u]; k.quad(p(-w / 2, y), p(w / 2, y), p(w / 2, y + h), p(-w / 2, y + h), dark, true); k.s.triangles([p(-w / 2, y + h), p(w / 2, y + h), p(0, y + h + w * 0.7)], dark) } }
  const finial = (x: number, y: number, z: number) => { k.drum(x, z, 0.16, y - 0.6, y + 4, lead, 5); k.s.add(new T.SphereGeometry(0.5, 8, 6).translate(x, y + 1, z), paint('#d9a441'), 80) }

  // ---------- the rooms in it, which have floors and walls of their own
  for (const r of CASTLE) k.blocks.push(...walls(r))

  // ---------- the long middle, with the great hall in it: hollow, so it is only walls
  const MAIN = box(-106, 102, -37, 18)
  const EAVES = 38
  const [[front], [right], [rear], [left]] = around(MAIN)
  const mid = (MAIN.x0 + MAIN.x1) / 2
  for (const [a, b] of [[-106, -39], [25, 102]]) {
    inked(front, a - mid, b - mid, 0, EAVES); slab(k, front, a - mid, b - mid, 0, 3, 0.5, base); teeth(front, a - mid, b - mid, EAVES); merlons(front, a - mid, b - mid, EAVES + 1)
    const many = Math.floor((b - a - 4) / 10.5)
    for (let i = 0; i < many; i++) { const u = (a + b) / 2 - mid + (i - (many - 1) / 2) * 10.5; for (const e of [-1, 1]) window(front, u + e * 1.9, 8, 2.6, 18, (i * 2 + +(a > 0)) % 5 === 1); if (i) slab(k, front, u - 5.25 - 0.9, u - 5.25 + 0.9, 3, EAVES - 1.5, 0.9, stone) }
  }
  inked(rear, -104, 104, 0, EAVES); slab(k, rear, -104, 104, 0, 3, 0.5, base); teeth(rear, -104, 104, EAVES); merlons(rear, -104, 104, EAVES + 1)
  for (let i = 0; i < 19; i++) { const u = (i - 9) * 10.6; if (Math.abs(u - 3.5) > 18) for (const e of [-1, 1]) window(rear, u + e * 1.9, 8, 2.6, 18, i % 6 === 2) }
  for (const at of [right, left]) inked(at, -27.5, 27.5, 0, EAVES)
  k.s.flat(rect(MAIN.x0, MAIN.z0, 208, 55), () => EAVES, lead)
  gable(box(-102, 98, -31, 12), EAVES + 1, EAVES + 15, 'x', 0)
  k.solid(rect(-106, -37, 208, 1), 0, EAVES); k.solid(rect(-106, 16, 93, 2), 0, EAVES); k.solid(rect(2, 16, 100, 2), 0, EAVES)
  k.solid(rect(-106, -37, 1, 55), 0, EAVES); k.solid(rect(101, -37, 1, 55), 0, EAVES); k.solid(rect(-106, -37, 208, 55), EAVES - 2, EAVES + 4)

  // ---------- the front door, between two towers that don't go together
  const DOOR = wallAt(-5.5, 54, 0)
  /** A round arch in a wall, and what is around it. */
  const arch = (at: Wall, half: number, spring: number, wide: number, top: number, deep: number) => {
    const p = (j: number, r: number, d: number) => at(-cos((j / 10) * PI) * r, spring + sin((j / 10) * PI) * r, d)
    for (const d of [0, -deep]) {
      for (const e of [-1, 1]) pane(k, at, e < 0 ? -wide : half, e < 0 ? -half : wide, 0, spring, d, stone)
      for (let j = 0; j < 10; j++) { const [a, b] = [p(j, half, d), p(j + 1, half, d)]; const u = (q: number) => Math.max(-wide, Math.min(wide, -cos((q / 10) * PI) * wide)); k.quad(a, b, at(u(j + 1), top, d), at(u(j), top, d), stone); if (!j) k.s.triangles([a, at(-wide, top, d), at(-wide, spring, d)], stone); if (j === 9) k.s.triangles([b, at(wide, spring, d), at(wide, top, d)], stone) }
    }
    for (let j = 0; j < 10; j++) { k.quad(p(j, half, 0), p(j + 1, half, 0), p(j + 1, half, -deep), p(j, half, -deep), light); k.quad(p(j, half, 0.3), p(j + 1, half, 0.3), p(j + 1, half + 1.1, 0.3), p(j, half + 1.1, 0.3), light); k.s.line(p(j, half, 0.3), p(j + 1, half, 0.3)); k.s.line(p(j, half + 1.1, 0.3), p(j + 1, half + 1.1, 0.3)) }
    for (const e of [-1, 1]) { k.quad(at(e * half, 0, 0), at(e * half, 0, -deep), at(e * half, spring, -deep), at(e * half, spring, 0), light); k.s.line(at(e * half, 0, 0), at(e * half, spring, 0)) }
    k.s.line(at(-wide, 0, 0), at(-wide, top, 0), at(wide, top, 0), at(wide, 0, 0))
  }
  const CENTER = 62
  arch(DOOR, 4.5, 8, 10.5, 15, 1)
  inked(DOOR, -10.5, 10.5, 15, CENTER); k.quad([-16, 0, 18], [-16, 0, 54], [-16, CENTER, 54], [-16, CENTER, 18], stone); k.quad([5, 0, 54], [5, 0, 18], [5, CENTER, 18], [5, CENTER, 54], stone)
  for (const u of [-5.2, 0, 5.2]) window(DOOR, u, 27, 3, 12)
  // a round window, as high as the gable lets it
  for (const [r, d, c] of [[5, 0.3, light], [4, 0.4, windowPaint(0.03)]] as const) k.s.triangles(Array.from({ length: 20 }, (_, i) => [DOOR(0, 50, d), DOOR(cos((i / 10) * PI) * r, 50 + sin((i / 10) * PI) * r, d), DOOR(cos(((i + 1) / 10) * PI) * r, 50 + sin(((i + 1) / 10) * PI) * r, d)]).flat(), c)
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI; k.bar(DOOR(-cos(a) * 4, 50 - sin(a) * 4, 0.5), DOOR(cos(a) * 4, 50 + sin(a) * 4, 0.5), 0.4, light) }
  gable(box(-16, 5, 18, 54), CENTER, CENTER + 12, 'z', 0.6)
  k.solid(rect(-16, 18, 3, 36), 0, CENTER); k.solid(rect(2, 18, 3, 36), 0, CENTER); k.solid(rect(-16, 18, 21, 36), 17.5, CENTER); k.solid(rect(-16, 52.9, 6, 1.1), 0, CENTER); k.solid(rect(-1, 52.9, 6, 1.1), 0, CENTER)
  // doors, and both of them open
  for (const e of [-1, 1]) { const q = rect(-5.5 + e * 4.9 - 0.3, 54.2, 0.6, 4); k.s.prism(q, 0.3, 11, wood); k.solid(q, 0, 11) }
  // and a porch for carriages, with an arch on three sides
  const PORCH = 22
  for (const [at, w, half] of [[wallAt(-5.5, 75, 0), 10.5, 6], [wallAt(5, 64.5, 1), 10.5, 6], [wallAt(-16, 64.5, 3), 10.5, 6]] as const) { arch(at, half, 9, w, PORCH, 2.4); teeth(at, -w, w, PORCH); merlons(at, -w, w, PORCH + 1, 2.2) }
  k.s.flat(rect(-16, 54, 21, 21), () => PORCH + 1, lead); k.s.flat(rect(-16, 54, 21, 21), () => PORCH - 1, trim, true)
  for (const x of [-16, 1.4]) for (const z of [71.4, 54]) k.solid(rect(x, z, 3.6, 3.6), 0, PORCH)
  k.solid(rect(-16, 54, 21, 21), PORCH - 3, PORCH + 3)
  // the way to it, and a sign that has been there longer than the work
  k.s.prism(rect(-12, 75, 13, 56), 0, 0.16, paint('#d8c3a5')); k.s.prism(rect(-16, 54, 21, 21), 0, 0.3, paint('#cbb294'))
  for (const x of [9, 21]) k.box(x, 91.3, 0.6, 0.6, 0, 8, wood, true)
  k.box(15, 92, 15, 0.5, 3.4, 8.6, paint('#f4ecdc'))
  ;['CLOSED', 'FOR RENOVATION', 'SINCE 1951'].forEach((t, i) => write(k.s, t, [1.5, 1.05, 0.7][i], paint(i ? '#3a3038' : '#b3322a'), (u, v) => [15 + u, 7.3 - i * 1.5 + v, 92.3]))

  // ---------- 1: the tall one, with a clock and a flag
  const TALL = box(-39, -16, 25, 54)
  part(box(-39, -16, 18, 25), 44); part(TALL, 118)
  for (const [at, l] of around(TALL)) {
    for (const y of [26, 50, 74, 96]) slab(k, at, -l - 0.4, l + 0.4, y, y + 1.1, 0.6, trim)
    for (const e of [-1, 1]) slab(k, at, e * (l - 1.2) - 1.2, e * (l - 1.2) + 1.2, 3, 118, 0.7, stone)
    window(at, 0, 7, 4.6, 11, true); window(at, 0, 32, 3.6, 10); for (const e of [-1, 1]) window(at, e * 3, 56, 2.6, 10)
    for (let i = 0; i < 24; i++) { const p = (j: number, r: number, d: number) => at(cos((j / 12) * PI) * r, 85.5 + sin((j / 12) * PI) * r, d); k.s.triangles([at(0, 85.5, 0.5), p(i, 6, 0.5), p(i + 1, 6, 0.5)], dark); k.s.triangles([at(0, 85.5, 0.7), p(i, 5.2, 0.7), p(i + 1, 5.2, 0.7)], roomPaint('#fbf3df')); k.s.line(p(i, 6, 0.5), p(i + 1, 6, 0.5)) }
    k.bar(at(0, 85.5, 1), at(-2.2, 88.4, 1), 0.5, dark); k.bar(at(0, 85.5, 1), at(3.9, 86.9, 1), 0.4, dark)
    for (const u of [-5, 0, 5]) { pane(k, at, u - 1.7, u + 1.7, 100, 110, 0.3, dark, true); k.s.triangles([at(u - 1.7, 110, 0.3), at(u + 1.7, 110, 0.3), at(u, 112.4, 0.3)], dark); for (let j = 0; j < 5; j++) pane(k, at, u - 1.7, u + 1.7, 101 + j * 1.9, 101.5 + j * 1.9, 0.4, lead) }
    teeth(at, -l, l, 118); merlons(at, -l - 0.6, l + 0.6, 119.2, 3)
  }
  for (const x of [-39, -16]) for (const z of [25, 54]) { turret(x, z, 2.5, 104, 130, 8, false); ledge(x, z, 2.5, 126); k.cone(x, z, 3, 130, 139, slate) }
  turret(-33, 31, 3.6, 118, 138, 8, false); ledge(-33, 31, 3.6, 137); slits(-33, 31, 3.6, 127, 6); k.drum(-33, 31, 0.24, 138, 160, paint('#e8e2d4'), 6); k.s.add(new T.SphereGeometry(0.7, 8, 6).translate(-33, 160.4, 31), paint('#d9a441'), 80)
  // a flag with nothing on it: it is being renovated as well
  for (let i = 0; i < 6; i++) { const p = (j: number, y: number): Corner => [-33 + j * 1.9, y - j * 0.35, 31 + sin(j * 1.2) * 0.7]; k.quad(p(i, 150), p(i + 1, 150), p(i + 1, 158.6), p(i, 158.6), paint('#e8b83c')); k.s.line(p(i, 158.6), p(i + 1, 158.6)); k.s.line(p(i, 150), p(i + 1, 150)) }

  // ---------- 2: its neighbor, slim and pointed
  const SLIM = box(5, 25, 18, 42)
  part(SLIM, 70); part(box(8, 22, 42, 50), 40)
  for (const [at, l] of around(SLIM)) { for (const y of [26, 48]) slab(k, at, -l - 0.4, l + 0.4, y, y + 1, 0.6, trim); window(at, 0, 30, 3.4, 9); for (const e of [-1, 1]) window(at, e * 3, 53, 2.4, 8); teeth(at, -l, l, 69) }
  window(wallAt(15, 50, 0), 0, 9, 3.6, 12); window(wallAt(15, 50, 0), 0, 28, 2.6, 6); teeth(wallAt(15, 50, 0), -7, 7, 39); gable(box(8, 22, 42, 50), 40, 47, 'z', 0.4)
  turret(15, 30, 8.6, 70, 93); ledge(15, 30, 8.6, 74); slits(15, 30, 8.6, 78, 9, 8, 2.2); ledge(15, 30, 8.6, 92); k.cone(15, 30, 10, 93, 121, slate); finial(15, 121, 30)
  for (const [x, z] of [[6.5, 19.5], [23.5, 19.5], [6.5, 40.5], [23.5, 40.5]]) { k.box(x, z, 2.6, 2.6, 70, 77, stone); k.cone(x, z, 2, 77, 82, slate, 4) }

  // ---------- 3: the bell tower in the corner, slender, with eight sides all the way up
  k.box(-114.5, 20, 17, 14, 0, 36, stone, true); turret(-114.5, 20, 6.6, 36, 98); for (const y of [36, 56, 76, 97]) ledge(-114.5, 20, 6.6, y)
  slits(-114.5, 20, 6.6, 42, 8); slits(-114.5, 20, 6.6, 62, 8); slits(-114.5, 20, 6.6, 80, 12, 8, 2); k.cone(-114.5, 20, 7.6, 98, 116, slate); finial(-114.5, 116, 20)
  window(wallAt(-114.5, 27, 0), 0, 8, 4, 14)

  // ---------- 4: the one at the back, broad, like a castle that means it
  const BACK = box(-21, 10, -81, -37)
  part(BACK, 86)
  for (const [at, l] of around(BACK)) { for (const y of [28, 58]) slab(k, at, -l - 0.4, l + 0.4, y, y + 1.2, 0.7, trim); pairs(at, l, 14, 8, 12, (i) => i === 1); pairs(at, l, 14, 35, 14); pairs(at, l, 14, 64, 10); teeth(at, -l, l, 86); merlons(at, -l - 0.5, l + 0.5, 87.2, 3.4) }
  for (const [x, z] of [[-21, -81], [10, -81]]) { turret(x, z, 4.4, 0, 95); ledge(x, z, 4.4, 60); ledge(x, z, 4.4, 94); slits(x, z, 4.4, 66, 7) }

  // ---------- the east range, where one could think of offices, and the wing at the end of it
  const EAST = box(-169, -106, -35, 13)
  part(EAST, 44); { const [[at, l], , [bt]] = around(EAST); for (const w of [at, bt]) { for (const [y, h] of [[6, 7], [19, 7], [31, 6]]) pairs(w, l, 10, y, h, (i) => (i * 3 + y) % 7 === 0); for (const y of [17, 29.4]) slab(k, w, -l, l, y, y + 0.8, 0.5, trim); teeth(w, -l, l, 43); merlons(w, -l, l, 44) } }
  gable(box(-169, -106, -31, 9), 44.5, 58, 'x', 0)
  const WING = box(-237, -169, -52, 30)
  part(WING, 50); for (const [at, l] of around(WING)) { for (const [y, h] of [[7, 9], [23, 8], [37, 6]]) pairs(at, l, 11, y, h, (i) => (i * 5 + y) % 8 === 0); for (const y of [20, 34.6]) slab(k, at, -l, l, y, y + 0.8, 0.5, trim); teeth(at, -l, l, 49) }
  gable(box(-237, -169, -52, 30), 50.5, 76, 'z', 1.4)
  { const at = wallAt(-203, 30, 0); for (const u of [-4, 0, 4]) window(at, u, 54, 2.6, u ? 5 : 8) }
  // ---------- 5: on its corner, square with a pyramid on it
  part(box(-245, -233, 20, 34), 66); for (const [at, l] of around(box(-245, -233, 20, 34))) { window(at, 0, 54, 2.6, 6); window(at, 0, 30, 2.6, 8); teeth(at, -l, l, 65) }
  k.loft([ringOf(4, 9.6, 9.6, 66, -239, 27, 0.5), ringOf(4, 0.3, 0.3, 82, -239, 27, 0.5)], slate); finial(-239, 82, 27)

  // ---------- the west range: a cloister, and the chapel with its round end
  const WEST = box(102, 155, -38, 12)
  part(WEST, 30); { const [[at, l], , [bt]] = around(WEST); for (const w of [at, bt]) { for (let i = 0; i < 6; i++) window(w, (i - 2.5) * 8.4, 6, 5, 12, i === 4); for (let i = 0; i < 7; i++) slab(k, w, (i - 3) * 8.4 - 0.8, (i - 3) * 8.4 + 0.8, 0, 27, 0.9, stone); teeth(w, -l, l, 29); merlons(w, -l, l, 30) } }
  gable(box(102, 155, -32, 6), 30.5, 42, 'x', 0)
  const CHAPEL = box(155, 198, -49, 33)
  part(CHAPEL, 40); for (const [at, l] of around(CHAPEL)) { pairs(at, l, 12, 8, 18); teeth(at, -l, l, 39) }
  gable(CHAPEL, 40.5, 68, 'z', 1.4)
  for (const at of [wallAt(176.5, 33, 0), wallAt(176.5, -49, 2)]) { for (const [r, d, c] of [[7, 0.4, light], [5.8, 0.6, windowPaint(0.1)]] as const) for (let i = 0; i < 20; i++) { const p = (j: number) => at(cos((j / 10) * PI) * r, 48 + sin((j / 10) * PI) * r, d); k.s.triangles([at(0, 48, d), p(i), p(i + 1)], c); k.s.line(p(i), p(i + 1)) } for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; k.bar(at(cos(a) * 1.4, 48 + sin(a) * 1.4, 0.8), at(cos(a) * 5.8, 48 + sin(a) * 5.8, 0.8), 0.45, light) } }
  turret(198, -8, 11, 0, 34, 16); ledge(198, -8, 11, 33, 16); k.cone(198, -8, 12, 34, 48, slate, 16); slits(198, -8, 11, 10, 14, 16, 1.8)
  // ---------- 6: in front of the chapel, low and stout, with a pointed hat
  turret(176, 33, 7, 0, 30); ledge(176, 33, 7, 29); slits(176, 33, 7, 9, 11, 8, 2); k.cone(176, 33, 8.2, 30, 42, slate); finial(176, 42, 33)
  // ---------- 7: where the two meet, a thin one, with teeth instead of a hat
  turret(155, 20, 4.2, 0, 76, 8); for (const y of [30, 52]) ledge(155, 20, 4.2, y); slits(155, 20, 4.2, 58, 10); k.drum(155, 20, 5.2, 74, 77, trim, 8); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * PI * 2; k.box(155 + cos(a) * 4.6, 20 + sin(a) * 4.6, 1.6, 1, 77, 80, stone, false, 90 - (a * 180) / PI) }
  // ---------- 8 and 9: two at the back, for the stairs: one with a dome, and one that somebody forgot to finish
  turret(92, -42, 6, 0, 56); for (const y of [28, 55]) ledge(92, -42, 6, y); slits(92, -42, 6, 36, 10); k.s.add(new T.SphereGeometry(6, 16, 6, 0, PI * 2, 0, PI / 2).scale(1, 1.1, 1).translate(92, 56, -42), paint('#7fa593'), 50); finial(92, 62.6, -42)
  turret(-111, -41, 5.4, 0, 48); ledge(-111, -41, 5.4, 30); slits(-111, -41, 5.4, 36, 8); k.drum(-111, -41, 5.6, 48, 48.8, board, 8); k.box(-111, -41, 3.6, 3.6, 48.8, 52, paint('#3f7fd0'))

  // ---------- they are at it: poles and planks in front of the west half
  const pole = (x: number, z: number) => k.bar([x, 0, z], [x, 41, z], 0.34, lead)
  for (let i = 0; i < 6; i++) { const x = 44 + i * 10; pole(x, 20.6); pole(x, 25); for (const y of [10, 20, 30, 40]) k.bar([x, y, 20.6], [x, y, 25], 0.28, lead); if (i < 5) k.bar([x, i % 2 ? 10 : 20, 25], [x + 10, i % 2 ? 20 : 10, 25], 0.26, lead) }
  for (const y of [10, 20, 30]) { k.s.prism(rect(43, 20.8, 52, 4), y, y + 0.4, board); k.bar([44, y + 3.4, 25], [94, y + 3.4, 25], 0.26, lead) }
  k.solid(rect(43, 20, 52, 5.4), 0, 9); k.solid(rect(43, 20, 52, 5.4), 9.6, 10.4)
}
