/**
 * Down the stairs of a gas station: a storeroom like any other, and through the one door that is lit, the counter for the public of an office
 * that nobody has heard of. It passes for tourist information, as long as nobody looks at the clerk for too long. Behind the counter is a
 * closet, and in there is a blue door. Where things are is in rules/places/bureau.ts.
 */
import * as T from 'three'
import type { Post } from '@/rules/base/answers'
import type { Point } from '@/rules/home/plan'
import { rect, turned } from '@/rules/home/house'
import { BENCH, ceilingAt, CLERK_AT, COUNTER, ENTRY, FOOT, FRAME, LEAF, OFFICE, STAFF, STAIRS, STEPS_OUT, STORE, WALLS } from '@/rules/places/bureau'
import { waitsFor } from '@/rules/people/voices'
import { BLUE } from '@/rules/things/fluids'
import { knows, LOST, open, past, stepOf, wants } from '@/rules/story/story'
import { lengthOf, write } from '@/engine/paint/letters'
import type { Solid } from '@/engine/paint/solid'
import { paint, say } from '@/scene/kit/kit'
import type { Place } from '@/scene/earth/signs'
import { bar, thing } from '@/scene/space/surface'
import { buildSheet } from '@/scene/things/door'
import { hud, setHud } from '@/state/game'
import { call } from '@/state/live'
import { ask, closed, did, hearFrom, speak, story } from '@/state/story'
import { byStairs, called, CLERK, clerkOf, comesUp, standAt, toShelves } from './bureaus'
import { board, lit, type Maker } from './towns'

const [CREAM, TRIM, TEAL, ORANGE, TILE, WOOD, PALE, INK, STEEL, CONCRETE, DAMP, BLOCK, CARD, LIGHT, NIGHT] = ['#f1e6cd', '#d9c9a4', '#2f9c95', '#e2603a', '#cbbd9d', '#b07a48', '#fff6e2', '#3a4152', '#aeb6bd', '#9a9ba3', '#7f818c', '#b4b2b6', '#c79a62', '#fff2d0', '#1b1530'].map(paint)
const PAPERS = ['#e2603a', '#2f9c95', '#f2b43c', '#6a7fd6', '#d9698f', '#7fae55'].map(paint)
/** A box from one corner to the other. */
const b = (q: Solid, x0: number, x1: number, z0: number, z1: number, low: number, high: number, c: T.Color, top = c) => q.prism(rect(x0, z0, x1 - x0, z1 - z0), low, high, top, c)
const wall = (q: Solid, from: Point, to: Point, low: number, high: number, c: T.Color) => q.side(from, to, [low, low], [high, high], c)
const flat = (q: Solid, x0: number, x1: number, z0: number, z1: number, y: number, c: T.Color) => q.triangles([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z0], [x1, y, z1], [x0, y, z1]], c)
/** On a wall that is looked at from the south, and from the north. */
const south = (x: number, y: number, z: number): Place => (u, v, off = 0) => [x + u, y + v, z + off]
const north = (x: number, y: number, z: number): Place => (u, v, off = 0) => [x - u, y + v, z - off]
/** Letters of neon, for a place where nothing but them is lit that way. */
const tubes = (q: Solid, text: string, high: number, color: string, at: Place) => {
  write(q, text, high, paint(color).multiplyScalar(0.34), (u, v) => at(u, v, 0.04), 0.95)
  write(q, text, high, paint(color), (u, v) => at(u, v, 0.09), 0.5)
}
const SIGN = 'VISITORS’ BUREAU'
const SIZE = 17.4 / lengthOf(SIGN)

/** What is down there before anybody thought of visitors: blocks, pipes, and what the shop upstairs has too much of. */
function store(q: Solid) {
  const [w, from, to, high] = [STORE.half, OFFICE.front + 1, STORE.back, STORE.high]
  flat(q, -w, w, from, to, 0, CONCRETE)
  for (const x of [-6, 0, 6]) q.line([x, 0.02, from], [x, 0.02, to])
  q.line([-w, 0.02, 23], [w, 0.02, 23])
  // where something has dripped since the day it was built
  q.triangles(Array.from({ length: 14 }, (_, i) => [[5.4, 0.015, 21.5], ...[i, i + 1].map((k) => [5.4 + Math.cos((k / 14) * 6.283) * (1.5 + (k % 14 % 3) * 0.25), 0.015, 21.5 + Math.sin((k / 14) * 6.283) * (1.1 + (k % 14 % 4) * 0.2)])] as [number, number, number][]).flat(), DAMP)
  // walls of blocks, painted up to where somebody could reach
  const side = (p: Point, r: Point) => {
    wall(q, p, r, 0, 4.2, DAMP); wall(q, p, r, 4.2, high, BLOCK)
    const [dx, dz] = [r[0] - p[0], r[1] - p[1]]
    for (const y of [1.4, 2.8, 5.6, 7, 8.4, 9.8, 11.2]) q.line([p[0], y, p[1]], [r[0], y, r[1]])
    const long = Math.hypot(dx, dz)
    for (let r_ = 0; r_ < 8; r_++) for (let u = r_ % 2 ? 1.4 : 2.8; u < long - 0.2; u += 2.8) { const [x, z] = [p[0] + (dx * u) / long, p[1] + (dz * u) / long]; q.line([x, r_ * 1.4 + (r_ > 2 ? 0 : 0), z], [x, r_ * 1.4 + 1.4, z]) }
  }
  side([-w, from], [-w, to]); side([w, to], [w, from])
  side([-w, to], [-STAIRS.half, to]); side([STAIRS.half, to], [w, to])
  side([-w, from], [-ENTRY, from]); side([ENTRY, from], [w, from])
  wall(q, [-ENTRY, from], [ENTRY, from], 8.4, high, BLOCK)
  // the stairs
  const { half, rise, steps, from: z0, to: z1 } = STAIRS
  const [h, d] = [rise / steps, (z1 - z0) / steps]
  for (let i = 0; i < steps; i++) b(q, -half, half, z0 + i * d, z0 + (i + 1) * d, Math.max(0, i * h - 0.6), (i + 1) * h, i % 2 ? CONCRETE : BLOCK, CONCRETE)
  for (const k of [-1, 1]) { wall(q, [k * half, z0], [k * half, z1], 0, rise + 8.6, BLOCK); bar(q, [k * (half - 0.35), 3, z0], [k * (half - 0.35), rise + 3, z1], 0.16, ORANGE) }
  wall(q, [-half, z1], [half, z1], rise - 1, rise + 8.6, BLOCK)
  wall(q, [-half, z0], [half, z0], high, rise + 8.6, BLOCK)
  b(q, -1.9, 1.9, z1 - 0.3, z1, rise, rise + 7.2, WOOD); q.add(new T.SphereGeometry(0.18, 10, 8).translate(1.4, rise + 3.4, z1 - 0.45), paint('#e8b23a'), 60)
  for (const k of [-1, 1]) b(q, k * 2.1 - 0.2, k * 2.1 + 0.2, z1 - 0.4, z1, rise, rise + 7.5, STEEL)
}
function stock(q: Solid) {
  const [w, from, to] = [STORE.half, OFFICE.front + 1, STORE.back]
  // pipes: one for what comes down, one for what goes up, and one that nobody has an answer for
  for (const [x, y, r, c] of [[-11.3, 11.6, 0.42, '#c9773f'], [-10.4, 12, 0.24, '#aeb6bd'], [11.2, 11.6, 0.5, '#33507f']] as const) { q.add(new T.CylinderGeometry(r, r, to - from, 12).rotateX(Math.PI / 2).translate(x, y, (from + to) / 2), paint(c), 40); for (let z = from + 2; z < to; z += 5) q.add(new T.CylinderGeometry(r + 0.14, r + 0.14, 0.4, 12).rotateX(Math.PI / 2).translate(x, y, z), STEEL, 40) }
  q.add(new T.CylinderGeometry(0.5, 0.5, 11.3, 12).translate(11.2, 5.65, to - 1), paint('#33507f'), 40)
  // shelves with boxes
  const [s0, s1] = [-w, -w + 2.6]
  for (const z of [16, 20, 24, 28]) for (const x of [s0 + 0.1, s1 - 0.1]) b(q, x - 0.1, x + 0.1, z - 0.1, z + 0.1, 0, 8, STEEL)
  for (const y of [0.5, 3, 5.5]) {
    b(q, s0, s1, 16, 28, y - 0.15, y, STEEL)
    for (let i = 0; i < 5; i++) { if ((i * 3 + y * 2) % 7 === 0) continue; const z = 16.4 + i * 2.35; const tall = 1.1 + ((i * 5 + y * 4) % 4) * 0.28; b(q, s0 + 0.3, s1 - 0.2, z, z + 1.9, y, y + tall, (i + y * 2) % 3 === 0 ? PAPERS[(i * 2 + y * 2) % 6] : CARD); b(q, s0 + 1.2, s1 - 0.18, z + 0.75, z + 1.1, y + tall - 0.02, y + tall + 0.02, PALE) }
  }
  // crates of something that fizzes, and a freezer that is off
  for (const [x, z, y, c] of [[9, 17.4, 0, 0], [9, 20.6, 0, 1], [9.1, 17.6, 1.9, 2], [9, 20.5, 1.9, 0], [9.2, 18.8, 3.8, 4]] as const) {
    b(q, x, x + 2.7, z, z + 2.8, y, y + 1.3, PAPERS[c])
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) q.add(new T.CylinderGeometry(0.15, 0.3, 0.7, 8).translate(x + 0.5 + i * 0.85, y + 1.5, z + 0.5 + j * 0.9), paint('#5b8f6a'), 40)
  }
  b(q, STORE.half - 2.4, STORE.half, 25.4, 30.4, 0, 3.6, PALE); b(q, STORE.half - 2.5, STORE.half, 25.3, 30.5, 3.6, 3.9, STEEL)
}
/** The office, which has done what it could with what there was. */
function office(q: Solid) {
  const { half: w, front, part, back, high } = OFFICE
  for (let x = -w; x < w; x += 4) for (let z = back; z < front + 1; z += 4) flat(q, x, x + 4, z, Math.min(z + 4, front + 1), 0, ((x + w) / 4 + (z - back) / 4) % 2 ? TILE : TRIM)
  for (let x = -w + 4; x < w; x += 4) q.line([x, 0.02, back], [x, 0.02, front])
  for (let z = back + 4; z < front; z += 4) q.line([-w, 0.02, z], [w, 0.02, z])
  // a stripe all around, as in the town offices of 1951
  const side = (p: Point, r: Point, low = 0) => { if (!low) { wall(q, p, r, 0, 0.5, INK); wall(q, p, r, 0.5, 3.2, CREAM); wall(q, p, r, 3.2, 3.9, TEAL) } wall(q, p, r, low || 3.9, high, CREAM) }
  for (const k of [-1, 1]) side([k * w, back], [k * w, front])
  side([-w, back], [w, back])
  side([-w, front], [-ENTRY, front]); side([ENTRY, front], [w, front]); side([-ENTRY, front], [ENTRY, front], 8.4)
  for (const k of [-1, 1]) b(q, Math.min(k * ENTRY, k * (ENTRY + 0.5)), Math.max(k * ENTRY, k * (ENTRY + 0.5)), front - 0.2, front + 1.2, 0, 8.4, TEAL)
  b(q, -ENTRY - 0.5, ENTRY + 0.5, front - 0.2, front + 1.2, 8.4, 8.9, TEAL)
  for (const z of [part - 0.3, part + 0.3]) { side([-w, z], [STAFF.from, z]); side([STAFF.to, z], [w, z]); side([STAFF.from, z], [STAFF.to, z], STAFF.high) }
  for (const u of [STAFF.from, STAFF.to]) b(q, u - 0.2, u + 0.2, part - 0.45, part + 0.45, 0, STAFF.high + 0.2, WOOD)
}
function furniture(q: Solid) {
  const { half: w, part, back } = OFFICE
  // a mat, so that nobody brings the storeroom in
  b(q, -3.6, 3.6, 8.2, 12, 0, 0.1, TEAL)
  // the counter
  const [c0, c1, cz, cd] = [COUNTER.x - COUNTER.w / 2, COUNTER.x + COUNTER.w / 2, COUNTER.z, COUNTER.d / 2]
  b(q, c0, c1, cz - cd, cz + cd, 0, 3.2, TEAL); b(q, c0 - 0.3, c1 + 0.3, cz - cd - 0.3, cz + cd + 0.3, 3.2, 3.5, WOOD)
  for (let u = c0 + 0.6; u < c1 - 1; u += 2.2) b(q, u, u + 1.6, cz + cd, cz + cd + 0.08, 0.6, 2.8, PALE)
  q.add(new T.SphereGeometry(0.4, 14, 8, 0, 6.3, 0, 1.57).translate(-8, 3.52, cz + 0.3), paint('#e8b23a'), 50)
  b(q, 2.6, 4, cz - 0.3, cz + 0.6, 3.5, 3.64, INK); q.add(new T.CylinderGeometry(0.13, 0.24, 0.8, 8).translate(3.3, 4.05, cz + 0.1), WOOD, 40)
  b(q, 0, 1.6, cz - 0.4, cz + 0.7, 3.5, 3.56, PALE)
  // a map of here, with one place on it that is not on any other map
  const m = south(-3, 7, part + 0.3)
  const sheet = (x0: number, x1: number, y0: number, y1: number, off: number, c: T.Color) => q.triangles([m(x0, y0, off), m(x1, y0, off), m(x1, y1, off), m(x0, y0, off), m(x1, y1, off), m(x0, y1, off)], c)
  b(q, -7.5, 1.5, part + 0.3, part + 0.42, 4.8, 9.2, WOOD)
  sheet(-4.2, 4.2, -1.9, 1.9, 0.14, paint('#a9cf8a'))
  for (const way of [[[-4.2, -1], [0, -0.5], [4.2, -1.2]], [[-2, -1.9], [-1.3, 0], [-2.2, 1.9]], [[2, -1.9], [2.4, 1.9]], [[-4.2, 1], [4.2, 0.6]]]) way.slice(1).forEach(([u, v], i) => {
    const [x, y] = way[i]
    const l = Math.hypot(u - x, v - y)
    const [dx, dy] = [(-(v - y) / l) * 0.09, ((u - x) / l) * 0.09]
    q.triangles([m(x + dx, y + dy, 0.17), m(x - dx, y - dy, 0.17), m(u - dx, v - dy, 0.17), m(x + dx, y + dy, 0.17), m(u - dx, v - dy, 0.17), m(u + dx, v + dy, 0.17)], PALE)
  })
  q.add(new T.SphereGeometry(0.2, 12, 8).translate(...m(2.9, 1.2, 0.24)), paint('#ff4a3a'), 60)
  // leaflets, in every color that sells
  b(q, -w, -w + 0.9, 1, 9, 0, 7, WOOD)
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) b(q, -w + 0.9, -w + 1.04, 1.5 + i * 1.22, 2.35 + i * 1.22, 0.9 + r * 1.5, 2 + r * 1.5, PAPERS[(r * 2 + i) % 6])
  // postcards, on a stand that squeaks
  const [px, pz] = [-12.7, 8.5]
  q.add(new T.CylinderGeometry(0.9, 0.9, 0.3, 14).translate(px, 0.15, pz), INK, 40); q.add(new T.CylinderGeometry(0.12, 0.12, 6.2, 8).translate(px, 3.2, pz), STEEL, 40)
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) q.prism(rect(-0.36, -0.04, 0.72, 0.08).map((p) => turned(...turned(px, pz, i * 60, [0, 0.75]), i * 60, p)), 1.5 + r * 1.15, 2.4 + r * 1.15, PAPERS[(r + i) % 6])
  // somewhere to wait, and something green that is not real
  b(q, BENCH.x - BENCH.w / 2, BENCH.x + BENCH.w / 2, BENCH.z - 1, BENCH.z + 1, 1.3, 1.6, WOOD); b(q, BENCH.x - BENCH.w / 2, BENCH.x + BENCH.w / 2, BENCH.z + 0.9, BENCH.z + 1.15, 1.9, 3.4, WOOD)
  for (const k of [-1, 1]) { b(q, BENCH.x + k * 3 - 0.2, BENCH.x + k * 3 + 0.2, BENCH.z - 0.9, BENCH.z + 1, 0, 1.3, INK); b(q, BENCH.x + k * 3 - 0.15, BENCH.x + k * 3 + 0.15, BENCH.z + 0.7, BENCH.z + 0.95, 1.6, 3.2, INK) }
  q.add(new T.CylinderGeometry(0.85, 0.65, 1.5, 14).translate(17.9, 0.75, 4.5), ORANGE, 40)
  for (let i = 0; i < 7; i++) { const a = i * 0.9; q.add(new T.ConeGeometry(0.34, 3.2 - (i % 3) * 0.5, 5).translate(0, 1.5, 0).rotateZ(0.5).rotateY(a).translate(17.9, 1.4, 4.5), paint(i % 2 ? '#6ba35a' : '#4f8a4e'), 40) }
  // a window. There is no outside down here, so they have brought their own
  const o = (x0: number, x1: number, y0: number, y1: number, off: number, c: T.Color) => b(q, w - 0.06 - off, w, x0, x1, y0, y1, c)
  o(-3.6, 2, 4.2, 9, 0.2, WOOD)
  // the back room: what they wear on the way to work
  bar(q, [2, 6.6, back + 1.4], [8, 6.6, back + 1.4], 0.16, STEEL)
  for (const u of [2.1, 7.9]) { b(q, u - 0.1, u + 0.1, back + 1.3, back + 1.5, 0, 6.7, STEEL); b(q, u - 0.12, u + 0.12, back + 0.7, back + 2.1, 0, 0.2, STEEL) }
  ;['#c9a873', '#5b6b8c', '#c9a873', '#7d5a4a'].forEach((c, i) => { const x = 2.9 + i * 1.3; b(q, x - 0.3, x + 0.3, back + 0.7, back + 2.1, 2.2, 6.1, paint(c)); bar(q, [x, 6.1, back + 1.4], [x, 6.6, back + 1.4], 0.1, INK) })
  b(q, 1.8, 8.2, back, back + 1.5, 7.3, 7.5, WOOD)
  for (const u of [3, 5, 7]) { q.add(new T.CylinderGeometry(0.62, 0.62, 0.1, 14).translate(u, 7.56, back + 0.8), INK, 40); q.add(new T.CylinderGeometry(0.34, 0.38, 0.6, 12).translate(u, 7.85, back + 0.8), INK, 40) }
  for (const [x, z, h] of [[-19.4, back + 0.8, 2.6], [-19.3, back + 3.2, 1.8]]) b(q, x, x + 2.5, z, z + 2.1, 0, h, CARD)
  // the mop, which has the whole corner to itself
  bar(q, [15.6, 0.5, back + 1], [16.2, 6, back + 0.3], 0.18, WOOD); q.add(new T.ConeGeometry(0.6, 1, 9).translate(15.6, 0.5, back + 1), PALE, 40)
  q.add(new T.CylinderGeometry(0.85, 0.65, 1.3, 14).translate(17.6, 0.65, back + 1.4), paint('#d9a13a'), 40)
  // the frame itself: four beams, bolted down, with cables as thick as an arm
  const [fx, fz] = FRAME
  const blue = paint('#33507f')
  for (const k of [-1, 1]) { b(q, fx + k * 3.4 - 0.5, fx + k * 3.4 + 0.5, fz - 0.65, fz + 0.65, 0, 8.5, blue); for (const y of [2, 5, 7.6]) b(q, fx + k * 3.4 - 0.25, fx + k * 3.4 + 0.25, fz + 0.65, fz + 0.77, y - 0.25, y + 0.25, paint('#7fd0ff')) }
  b(q, fx - 3.9, fx + 3.9, fz - 0.65, fz + 0.65, 8.5, 9.5, blue); b(q, fx - 3.9, fx + 3.9, fz - 0.9, fz + 0.9, 0, 0.3, blue)
  const cable: [number, number, number][] = [[fx + 3.8, 0.9, fz], [-2.4, 0.2, fz + 1], [0.6, 0.2, back + 0.6], [0.8, 11, back + 0.4]]
  cable.slice(1).forEach((c, i) => bar(q, cable[i], c, 0.32, INK))
}
/** They have their own mesh, as they must not keep the light out. */
function ceilings(q: Solid) {
  flat(q, -STORE.half, STORE.half, OFFICE.front + 1, STORE.back, STORE.high, DAMP)
  flat(q, -STAIRS.half, STAIRS.half, STAIRS.from, STAIRS.to, STAIRS.rise + 8.6, DAMP)
  flat(q, -OFFICE.half, OFFICE.half, OFFICE.back, OFFICE.front + 1, OFFICE.high, PALE)
  for (let x = -OFFICE.half + 4; x < OFFICE.half; x += 4) q.line([x, OFFICE.high - 0.02, OFFICE.back], [x, OFFICE.high - 0.02, OFFICE.front])
  for (let z = OFFICE.back + 3; z < OFFICE.front; z += 4) q.line([-OFFICE.half, OFFICE.high - 0.02, z], [OFFICE.half, OFFICE.high - 0.02, z])
}
/** All that is lit by itself. shy: as long as nobody knows better. */
const shine = (shy: boolean) => (q: Solid) => {
  for (const x of [-13, -3, 7, 15]) b(q, x - 0.3, x + 0.3, 1, 8, OFFICE.high - 0.3, OFFICE.high - 0.12, LIGHT)
  b(q, -3, -2.4, OFFICE.back + 3, OFFICE.part - 3, OFFICE.high - 0.3, OFFICE.high - 0.12, LIGHT)
  b(q, -0.3, 0.3, 20, 27, STORE.high - 0.4, STORE.high - 0.2, LIGHT)
  // its name, over the way in, as large as the budget was
  const name = south(0, 10.5, OFFICE.front + 1.12)
  const plate = (w: number, h: number, off: number, c: T.Color) => q.triangles([name(-w, -h, off), name(w, -h, off), name(w, h, off), name(-w, -h, off), name(w, h, off), name(-w, h, off)], c)
  plate(9.7, 1.35, 0, shy ? TEAL : ORANGE); plate(9.4, 1.08, 0.03, NIGHT)
  tubes(q, SIGN, SIZE, '#fff0c4', name)
  tubes(q, 'OPEN', 0.8, '#5dffb5', south(-8.4, 6.6, OFFICE.front + 1.05))
  // what is in the window
  const view = (z0: number, z1: number, y0: number, y1: number, c: string, off = 0.3) => q.triangles([[OFFICE.half - off, y0, z0], [OFFICE.half - off, y0, z1], [OFFICE.half - off, y1, z1], [OFFICE.half - off, y0, z0], [OFFICE.half - off, y1, z1], [OFFICE.half - off, y1, z0]], paint(c))
  view(-3.2, 1.6, 4.6, 8.6, '#9fdcf0'); view(-3.2, 1.6, 4.6, 5.8, '#8fc46a', 0.33); view(-0.9, -0.7, 4.6, 8.6, '#b07a48', 0.38)
  q.triangles(Array.from({ length: 12 }, (_, i) => [[OFFICE.half - 0.34, 7.7, 0.7], ...[i, i + 1].map((k) => [OFFICE.half - 0.34, 7.7 + Math.sin((k / 12) * 6.283) * 0.42, 0.7 + Math.cos((k / 12) * 6.283) * 0.42])] as [number, number, number][]).flat(), paint('#ffe27a'))
  const logo = north(0, 10.1, OFFICE.front - 0.08)
  if (shy) { tubes(q, 'BY PEOPLE, FOR PEOPLE', 0.62, '#ffb36b', logo); return }
  tubes(q, 'HUMANS WELCOME', 0.8, '#ff5fa2', logo)
}

const NO_STORY = ['Welcome, fellow person. How is the weather where you keep your house?', 'We have leaflets. They are about here. Here is very good.']
const CHAT = [
  ['The moustache is real. I have papers for it.'],
  ['People ask me for the best sandwich in town. I tell them upstairs, in the cooler, second from the left. I have only recently found out about sandwiches.'],
  ['I used to travel, like you. Then somebody gave me a chair.'],
  ['No, the restroom is upstairs, and you need the key with the large spoon on it. We have a room. You may rest in it.'],
]
/** One small wrong thing at a time, and each of them could be nothing. */
const ODD = [
  ['The glasses? It is bright in here. No? Then it is bright in here for me.'],
  ['I have been at this counter since the opening. In 1951. I eat a lot of fruit.'],
  ['Why under a gas station? Everybody passes one, and nobody has ever looked behind the coolers. We asked for a mountain. This was the budget.'],
  ['Whose visitors? That is a good question. It is not on the list of questions.'],
  ['I stamp with the left one. The right one is for waving. That is how it is done, I have watched.'],
]
/** And what they say once there is nothing left to hide. */
const OPEN = [['You have been to the Layover! Then I can take these off. Three. The middle one is for reading.'], ['Your Office? Very nice people. They dug something up, and filed it. I only keep the counter. And an eye on it. Several.']]
const LEAFLETS = ['TEN THINGS TO SEE WITHIN A MILE. Four of them are this gas station', 'YOUR STAY AND YOU. It asks how many you are, and leaves room for three digits', 'SO YOU HAVE A SHADOW. It is for visitors, and it is very encouraging', 'LOCAL WILDLIFE. Dogs are on the cover. Somebody has written “NOT IN CHARGE” under it, and crossed it out again']

/** id: which one of them it is. */
export const bureau = (id: string): Maker => function* (s, { sound, back, home, out, watched }) {
  // nobody here looks or talks like they are from elsewhere, before one knows better
  s.talk.ours = true
  const shy = !knows(story())
  let post: Post | null = null
  const step = (quest: string) => { const q = open(story()).find((o) => o.id === quest); return q ? stepOf(story(), q).i : -1 }

  s.put(thing(stock), 0, 0)
  s.put(thing(furniture), 0, 0)
  // walls keep no light from each other, or there would be a crooked line under every ceiling
  for (const o of [thing(store), thing(office)]) { o.traverse((c) => { if (c instanceof T.Mesh) { c.castShadow = false; c.receiveShadow = true } }); s.root.add(o) }
  const above = thing(ceilings)
  above.traverse((c) => void (c.castShadow = c.receiveShadow = false))
  s.root.add(above, lit(shine(shy)))
  yield
  for (const w of WALLS) s.wall(w.x, w.z, w.w, w.d, w.high, 0, w.low)
  s.floors.push({ x: 0, z: (STAIRS.from + STAIRS.to) / 2, w: STAIRS.half * 2, d: STAIRS.to - STAIRS.from, turn: 0, y: STAIRS.rise / 2, slope: STAIRS.rise / (STAIRS.to - STAIRS.from) })
  s.turns.push(() => s.roof(ceilingAt(s.me.z)))
  s.own.quiet = 'Not in here. There are forms all over, and they burn'
  s.own.keep = 'Not in here. They would want a form for it'
  for (const [x, y, z, c, far, much] of [[-8, 9.6, 5, '#fff0d4', 34, 1], [10, 9.6, 5, '#fff0d4', 34, 1], [0, 10.4, 24, '#dfe9ff', 30, 0.8], [0, 7, 16.5, '#ffd79a', 18, 0.8], [-8, 6, -11.4, '#8fc8ff', 24, 0.9], [0, STAIRS.rise + 6.5, 46, '#fff0d4', 24, 0.9]] as const) s.lamp(x, y, z, c, far, much)
  const sign = (text: string, high: number, x: number, y: number, z: number, way = 0, ink = '#3a4152', under: string | null = '#fff6e2', hand = false) => { const o = board(text, high, ink, under, hand); o.position.set(x, y, z); o.rotation.y = (-way * Math.PI) / 180; s.root.add(o); return o }

  // ---------- the closet ----------
  const leaf = { x: LEAF.x, z: LEAF.z, w: LEAF.w, d: LEAF.d, high: LEAF.high, turn: 0, low: 0 }
  const hinge = new T.Group()
  hinge.position.set(STAFF.to - 0.2, 0, OFFICE.part)
  const wide = STAFF.to - STAFF.from - 0.4
  hinge.add(thing((q) => { b(q, -wide, 0, -0.14, 0.14, 0.05, STAFF.high - 0.1, paint('#8a5a36')); for (const z of [-0.3, 0.3]) q.add(new T.SphereGeometry(0.2, 10, 8).translate(-wide + 0.6, 3.5, z), paint('#e8b23a'), 60) }))
  const plate = board('STAFF ONLY', 0.6, '#3a4152', '#fff6e2')
  plate.position.set(-wide / 2, 5.5, 0.2)
  hinge.add(plate)
  s.root.add(hinge)
  let ajar = false
  const unlock = (loud = true) => { if (ajar) return; ajar = true; const i = s.walls.indexOf(leaf); if (i >= 0) s.walls.splice(i, 1); if (loud) sound.clang(6) }
  s.walls.push(leaf)
  s.turns.push((dt) => void (hinge.rotation.y += ((ajar ? -1.75 : 0) - hinge.rotation.y) * (1 - Math.exp(-5 * dt))))
  const may = () => past(story(), 'bureau')
  s.act(LEAF.x, LEAF.z + 2.6, 4.6, () => (ajar ? '' : may() ? 'E: go in. The clerk looks the other way' : 'Staff only. Something hums behind it'), () => {
    if (ajar) return
    if (may()) return unlock()
    sound.rattle()
    say(step('bureau') === 1 ? 'The clerk coughs. Customers first, then closets' : 'Locked. It says staff only, and it means it')
  })
  const handle = s.acts.at(-1)!
  s.turns.push(() => { if (ajar) { const i = s.acts.indexOf(handle); if (i >= 0) s.acts.splice(i, 1) } })

  // ---------- the blue door ----------
  const [fx, fz] = FRAME
  const sheet = buildSheet(5.8, 8.2, BLUE.color)
  sheet.root.position.set(fx, 0.3, fz)
  s.root.add(sheet.root)
  sign('DEPARTURES', 0.8, fx, 9, fz + 0.72, 0, '#7fd0ff', null)
  /** Whoever is looking for the other sock goes right there. For everybody else the door has a list. */
  const depart = () => {
    if (wants(story(), `land:${LOST.site}`)) return toShelves()
    if (!post) return say('The door only hums. Try it again in a minute')
    standAt(post)
    document.exitPointerLock?.()
    setHud({ over: 'departures' })
  }
  s.act(fx, fz + 2.4, 5.5, 'E: see where the blue door goes', depart)
  let ready = false
  s.turns.push((dt) => {
    const [along, away] = [s.me.x - fx, Math.abs(s.me.z - fz)]
    sheet.feels(along, Math.hypot(along, away))
    sheet.tick(dt)
    if (Math.hypot(along, away) > 3.4) ready = true
    else if (ready && !hud().over && Math.abs(along) < 2.7 && away < 1.5) { ready = false; depart() }
  })

  // ---------- the way back up ----------
  sign('UP TO THE PUMPS', 0.66, 0, 10.4, STAIRS.from - 0.1, 180)
  const leaveBy = () => {
    sound.door()
    if (!post || !out) return back ? back({ kind: 'hatch' }) : home({ kind: 'hatch' })
    comesUp(id)
    out(post.at, 0, post.name || 'The gas station', { kind: 'hatch' })
  }
  s.act(0, STAIRS.from + 3, 5, 'E: leave by the stairs, back up to the shop', leaveBy)

  // ---------- where one begins ----------
  const stairs = byStairs() || !may()
  if (!stairs) unlock(false), (hinge.rotation.y = -1.75)
  s.own.begin = stairs ? { x: FOOT[0], y: 0, z: FOOT[1], yaw: 0 } : { x: STEPS_OUT[0], y: 0, z: STEPS_OUT[1], yaw: -1.75 }

  // ---------- the counter ----------
  const clerk = clerkOf(shy)
  clerk.root.position.set(CLERK_AT[0], 0, CLERK_AT[1])
  clerk.root.rotation.y = Math.PI
  s.root.add(clerk.root)
  let talking = 0
  s.turns.push((dt) => {
    // they look at whoever comes in, a little too long
    talking = Math.max(0, talking - dt)
    const to = s.me.z > COUNTER.z && s.me.z < OFFICE.front + 8 ? Math.max(-0.8, Math.min(0.8, Math.atan2(s.me.x - CLERK_AT[0], s.me.z - CLERK_AT[1]))) : 0
    clerk.root.rotation.y += (Math.PI + to - clerk.root.rotation.y) * (1 - Math.exp(-4 * dt))
    clerk.tick(dt, 0, talking > 0)
  })
  let asked = 0
  const talk = () => {
    talking = 6
    if (hearFrom(CLERK)) return
    if (step('bureau') === 1) return void ask(CLERK, ['Welcome, fellow person. Leaflet?', 'That is a sock. Lost property is through there.'], ['But I’ve got it'], () => speak(CLERK, ['Yes. It’s the other one that’s lost.', 'Through the closet, behind me. It hums because of the brooms. Take a number.'], () => { unlock(); did('bureau:ask') }))
    const all = [...(story().stamps.length > 1 ? [] : [NO_STORY]), ...(knows(story()) ? OPEN : ODD), ...CHAT]
    speak(CLERK, all[asked++ % all.length])
  }
  const [cx, cz] = [COUNTER.x, COUNTER.z + 2.8]
  s.act(cx, cz, 7, () => (waitsFor(story(), CLERK).length ? 'E: they have been waiting for you' : step('bureau') === 1 ? 'E: show them the sock' : 'E: ask for directions'), talk)
  sign('PLEASE TAKE A NUMBER', 0.42, -10.1, 3.74, COUNTER.z + 0.6)
  // what they pay for, and what they are looking for, on a board of its own
  s.put(thing((q) => { b(q, 14.4, 19.2, OFFICE.part + 0.3, OFFICE.part + 0.45, 3.6, 7.6, WOOD); [[14.9, 6], [16.5, 6.2], [17.8, 5.9], [15.2, 4.3], [16.9, 4.4]].forEach(([x, y], i) => b(q, x, x + 1.1, OFFICE.part + 0.45, OFFICE.part + 0.5, y, y + 1.3, [PALE, PAPERS[2], PALE, PAPERS[0], PAPERS[1]][i])) }), 0, 0)
  sign('WE ALSO BUY', 0.56, 16.8, 8.1, OFFICE.part + 0.4)
  s.act(16.8, OFFICE.part + 3, 4.6, () => (closed() ? 'E: read the board' : 'E: sell something, or take an order'), () => {
    if (closed()) return say('WANTED: ROCKS. NOT FROM HERE. The rest of the board is empty, and has been dusted')
    talking = 2
    document.exitPointerLock?.()
    setHud({ over: 'counter' })
  })

  // ---------- what there is to look at ----------
  sign('You are here. Probably', 0.46, -3, 9.6, OFFICE.part + 0.44)
  let read = 0
  s.act(-OFFICE.half + 3, 5, 5, 'E: take a leaflet', () => { sound.tock(0.3); say(LEAFLETS[read++ % LEAFLETS.length]) })
  s.act(OFFICE.half - 1.2, 1.6, 3.2, 'E: look out of the window', () => say('It is a picture of a window, with a lamp in it. Somebody has drawn very nice weather. It has been noon since 1951'))
  s.sits({ kind: 'bench', x: BENCH.x, y: 0, z: BENCH.z, w: BENCH.w, d: BENCH.d, h: BENCH.h, turn: 180 })
  // the letter that every traveler knows. Its dot is not fastened to anything, and later it looks back
  const [ix, iz] = [7.4, OFFICE.front + 2.2]
  s.put(thing((q) => { b(q, ix - 0.9, ix + 0.9, iz - 0.35, iz + 0.35, 0, 0.4, INK); b(q, ix - 0.5, ix + 0.5, iz - 0.25, iz + 0.25, 0.4, 4.6, TEAL) }), 0, 0)
  s.wall(ix, iz, 1.8, 0.8, 5)
  const dot = new T.Group().add(...([[0.62, 0, '#fff4dc'], [0.34, 0.37, '#3f9dff'], [0.18, 0.54, '#1b1530']] as const).slice(0, shy ? 1 : 3).map(([size, off, c]) => { const o = lit((q) => q.add(new T.SphereGeometry(size, 18, 12), paint(c), 60)); o.position.z = off; return o }))
  s.root.add(dot)
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  s.turns.push((_, t) => { dot.position.set(ix, 5.6 + (calm ? 0 : Math.sin(t * 1.6) * 0.12), iz); dot.rotation.y = Math.atan2(s.me.x - ix, s.me.z - iz) })
  s.act(-STORE.half + 4, 22, 4.6, 'E: read what it says on the boxes', () => say('CHIPS. MORE CHIPS. And one at the bottom, in another hand: MUSTACHES, ASSORTED'))
  sign('NOTHING DOWN HERE', 0.5, 7.9, 7.6, OFFICE.front + 1.1, 0, '#a8322a', '#fff6e2', true)

  s.own.marks = () => { const to = called(); return to === 'counter' ? [{ at: [cx, cz] as Point, name: 'The clerk' }] : to === 'door' ? [{ at: ajar ? ([fx, fz + 2] as Point) : ([LEAF.x, LEAF.z + 2] as Point), name: 'The closet' }] : [] }

  // ---------- which one it is, and the stamp ----------
  let gone = false
  const find = () => void call<Post[]>('GET', `/api/world/bureaus?of=${id}`).then(([p]) => { if (!gone && p) post = p }, () => { if (!gone) s.later(8, find) })
  if (!watched) find()
  let [stamped, since] = [false, 0]
  s.turns.push((dt) => {
    since += dt
    if (watched || stamped || since < 0.8 || s.me.z > OFFICE.front - 1) return
    stamped = true
    // who has been here before a quest asked for it gets another one
    const known = story().stamps.includes(id)
    if (known && !wants(story(), 'stamp')) return
    sound.tock(0.4)
    did(`stamp:${id}`)
    say(known ? 'Another stamp, on top of the first one. It has to be official' : 'A stamp on your hand. It does not wash off')
  })
  s.own.over = () => { gone = true; standAt(null); clerk.dispose?.(); sheet.dispose() }
}
