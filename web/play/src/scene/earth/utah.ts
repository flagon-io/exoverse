/**
 * The capitol of Utah, as it stands on its hill. Outline, heights and roofs follow OpenStreetMap, where every part of it is mapped; what
 * nobody mapped is counted off photographs. South is +z, and the middle of the dome is the middle of the plan. In feet.
 *
 * There are 52 columns, as there should be: 8 under the gable to the south, 10 on each side of it, and 12 on each end.
 */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { finishOf } from '@/engine/paint/finishes'
import { type Kit, ringOf } from './landmarks'

type V = [number, number, number]
const [STONE, SHADE, PALE, DARK, ROOF, COPPER, SEAM, IRON] = ['#d9d9d6', '#bcbdbc', '#eeeeea', '#43536a', '#a3a5a4', '#5c6663', '#6e7976', '#3b4244'].map((c) => new T.Color(c))
// granite from the canyon next door
Object.assign(STONE, { of: finishOf('ashlar', { size: 2 }) })
Object.assign(SHADE, { of: finishOf('ashlar', { size: 3, wear: 1 }) })
const FLOOR = 24 // on top of the basement, where the columns stand
const EAVES = 62 // where the beam lies on them
const CORNICE = 72
const RAIL = 82

export function utah(k: Kit) {
  /** Something drawn as if it were on the south side, put on any of the four. */
  const facing = (side: 'south' | 'north' | 'east' | 'west') => (u: number, out: number): Point => (side === 'south' ? [u, out] : side === 'north' ? [-u, -out] : side === 'east' ? [out, -u] : [-out, u])
  type Side = ReturnType<typeof facing>
  /** A block on a side, from one spot along it to another, and from the inside out. */
  const block = (at: Side, u0: number, u1: number, in_: number, out: number, low: number, high: number, c: T.Color, solid = false) => {
    const [a, b] = [at(u0, in_), at(u1, out)]
    k.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), low, high, c, solid)
  }
  const pane = (at: Side, u: number, out: number, w: number, low: number, high: number, c = DARK) => {
    const p = (v: number, y: number): V => { const [x, z] = at(v, out + 0.3); return [x, y, z] }
    k.quad(p(u - w / 2, low), p(u + w / 2, low), p(u + w / 2, high), p(u - w / 2, high), c, true)
  }
  const three = (at: Side, u: number, out: number, w = 6.4) => { for (const [low, high] of [[29, 38], [41.5, 50], [53, 60]]) pane(at, u, out, w, low, high) }
  const column = (at: Side, u: number, out: number) => {
    const [x, z] = at(u, out)
    k.box(x, z, 6.4, 6.4, FLOOR, FLOOR + 4, PALE)
    k.drum(x, z, 2.5, FLOOR + 4, FLOOR + 5.2, PALE, 12)
    k.drum(x, z, 1.95, FLOOR + 5.2, EAVES - 4.4, PALE, 12, 1.65)
    // the leaves on top, as far as they can be seen from the lawn
    k.drum(x, z, 1.7, EAVES - 4.4, EAVES - 1, STONE, 8, 2.9)
    k.box(x, z, 5.6, 5.6, EAVES - 1, EAVES, PALE)
    k.solid([[x - 2.4, z - 2.4], [x + 2.4, z - 2.4], [x + 2.4, z + 2.4], [x - 2.4, z + 2.4]], FLOOR, EAVES)
  }
  /** The beam over the columns, the cornice, and the railing on top, whose posts stand where there are any. */
  const beam = (at: Side, u0: number, u1: number, in_: number, out: number, rail = true) => {
    block(at, u0, u1, in_, out, EAVES, CORNICE, STONE)
    block(at, u0 - 1, u1 + 1, in_, out + 0.8, EAVES + 3.4, EAVES + 4.2, SHADE)
    block(at, u0 - 2, u1 + 2, in_, out + 2.6, CORNICE, CORNICE + 3, PALE)
    if (!rail) return
    block(at, u0, u1, out - 3, out, CORNICE + 3, CORNICE + 4.6, PALE)
    block(at, u0, u1, out - 2, out - 1, CORNICE + 4.6, RAIL - 1.6, SHADE, true)
    block(at, u0, u1, out - 3, out, RAIL - 1.6, RAIL, PALE)
    const n = Math.max(1, Math.round((u1 - u0) / 15))
    for (let i = 0; i <= n; i++) { const u = u0 + 1.8 + ((u1 - u0 - 3.6) * i) / n; block(at, u - 1.8, u + 1.8, out - 3.2, out + 0.2, CORNICE + 3, RAIL + 0.3, STONE) }
  }
  const gable = (at: Side, half: number, in_: number, out: number, low: number, rise: number) => {
    const p = (u: number, y: number, o: number): V => { const [x, z] = at(u, o); return [x, y, z] }
    k.quad(p(-half, low, out - 2), p(half, low, out - 2), p(0, low + rise, out - 2), p(0, low + rise, out - 2), STONE, true)
    for (const s of [-1, 1]) {
      // the slanted cornice stands out from the field of the gable, and carries the roof
      k.quad(p(s * (half + 3), low, out + 2), p(0, low + rise + 3.4, out + 2), p(0, low + rise + 3.4, in_), p(s * (half + 3), low, in_), ROOF, true)
      k.quad(p(s * (half + 3), low, out + 2), p(0, low + rise + 3.4, out + 2), p(0, low + rise, out + 2), p(s * (half - 6), low, out + 2), PALE, true)
      k.quad(p(s * (half - 6), low, out + 2), p(0, low + rise, out + 2), p(0, low + rise, out - 2), p(s * (half - 6), low, out - 2), SHADE)
    }
  }
  const [south, north, east, west] = (['south', 'north', 'east', 'west'] as const).map(facing)

  // ---------- the basement, of rough stone, and the house on it ----------
  k.box(0, 0, 396, 166, 0, 3, SHADE, true)
  k.box(0, 0, 392, 163, 3, FLOOR - 1.6, SHADE, true)
  k.box(0, 0, 395, 166, FLOOR - 1.6, FLOOR, PALE, true)
  k.box(0, -7, 362, 148, FLOOR, CORNICE, STONE, true)
  k.box(0, 0, 388, 160, CORNICE, CORNICE + 3.4, ROOF, true)
  for (const c of [8, 13, 18]) k.box(0, 0, 392.6, 163.6, c, c + 0.35, STONE)

  // ---------- south: the wings with their columns, and the porch between ----------
  for (const s of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const u = s * (64 + i * 12.6)
      column(south, u, 77)
      three(south, u + s * 6.3, 67)
      pane(south, u + s * 6.3, 81.5, 6.4, 8, 18)
      if (i < 9) { const [a, b] = [u + s * 3.2, u + s * 9.4].sort((x, y) => x - y); block(south, a, b, 76, 78, FLOOR, FLOOR + 3.4, SHADE, true) }
    }
    block(south, Math.min(s * 184, s * 194), Math.max(s * 184, s * 194), 72, 81.5, FLOOR, EAVES, STONE, true)
    beam(south, Math.min(s * 56, s * 196), Math.max(s * 56, s * 196), 60, 81)
  }
  block(south, -54, 54, 67, 98, 0, FLOOR - 1.6, SHADE, true)
  block(south, -55.5, 55.5, 67, 99, FLOOR - 1.6, FLOOR, PALE, true)
  block(south, -54, 54, 60, 80, FLOOR, EAVES, STONE, true)
  for (let i = 0; i < 8; i++) column(south, -48 + i * (96 / 7), 93)
  for (let i = 0; i < 7; i++) {
    const u = -48 + (i + 0.5) * (96 / 7)
    if (i > 1 && i < 5) { pane(south, u, 80, 7, FLOOR, 36, IRON); pane(south, u, 80, 6.4, 41.5, 50); pane(south, u, 80, 6.4, 53, 60) } else three(south, u, 80)
  }
  beam(south, -54, 54, 60, 97, false)
  gable(south, 54, 40, 97, CORNICE + 3, 19.5)
  // steps up to the second floor, which is where one comes in
  const STEPS = 24 // a foot each, which is as much as anybody can climb
  for (let i = 0; i < STEPS; i++) block(south, -44, 44, 97, 158 - i * 2.5, (i * FLOOR) / STEPS, ((i + 1) * FLOOR) / STEPS, i % 2 ? PALE : STONE, true)
  for (const s of [-1, 1]) {
    const [a, b] = [Math.min(s * 44, s * 55), Math.max(s * 44, s * 55)]
    block(south, a, b, 98, 128, 0, 14, SHADE, true)
    block(south, a - 0.8, b + 0.8, 98, 129, 14, 16, PALE, true)
    block(south, a, b, 128, 160, 0, 4, SHADE, true)
    block(south, a - 0.8, b + 0.8, 128, 161, 4, 5.4, PALE, true)
    block(south, s * 9 - 0.3, s * 9 + 0.3, 100, 156, 0, 0.1, IRON)
  }

  // ---------- the two ends, each with a porch as wide as the one in front ----------
  for (const at of [east, west]) {
    block(at, -52, 52, 180, 203, 0, FLOOR - 1.6, SHADE, true)
    block(at, -53.5, 53.5, 180, 205, FLOOR - 1.6, FLOOR, PALE, true)
    block(at, -50, 50, 176, 187, FLOOR, EAVES, STONE, true)
    for (let i = 0; i < 8; i++) column(at, -46.5 + i * (93 / 7), 200)
    for (let i = 0; i < 7; i++) {
      const u = -46.5 + (i + 0.5) * (93 / 7)
      three(at, u, 187)
      if (i > 1 && i < 5) { pane(at, u, 203, 6.4, 0.4, 13, IRON); pane(at, u, 203, 6.4, 14, 17) } else pane(at, u, 203, 6.4, 8, 18)
      block(at, u - 3.4, u + 3.4, 199, 201, FLOOR, FLOOR + 3.4, SHADE, true)
    }
    for (const s of [-1, 1]) {
      for (const u of [57.5, 67]) column(at, s * u, 191)
      three(at, s * 62.3, 181, 5)
      pane(at, s * 63, 196, 6.4, 8, 18)
      beam(at, Math.min(s * 52, s * 81), Math.max(s * 52, s * 81), 176, 195)
    }
    beam(at, -52, 52, 176, 204, false)
    gable(at, 52, 150, 204, CORNICE + 3, 18.5)
    // two lions on each side look after the door
    for (const s of [-1, 1]) lion(k, at, s * 34, 224)
    block(at, -26, 26, 203, 209, 0, 0.7, PALE, true)
  }
  // the corners to the back are closed
  for (const at of [east, west]) { const u = at === east ? 1 : -1; block(at, Math.min(u * 72, u * 81), Math.max(u * 72, u * 81), 176, 195, FLOOR, EAVES, STONE, true) }

  // ---------- north: no columns, only what is left of them on the wall ----------
  block(north, -196, 196, 60, 81, FLOOR, EAVES, STONE, true)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const u = s * (71 + i * 14.4)
      three(north, u, 81)
      pane(north, u, 82, 6.4, 8, 18)
      block(north, u + 7.2 - 1.8, u + 7.2 + 1.8, 80, 82, FLOOR, EAVES, PALE)
    }
    beam(north, Math.min(s * 62, s * 196), Math.max(s * 62, s * 196), 60, 82)
  }
  k.box(0, -100, 123, 44, 0, FLOOR - 1.6, SHADE, true)
  k.box(0, -100, 126, 47, FLOOR - 1.6, FLOOR, PALE, true)
  k.box(0, -100, 122, 43, FLOOR, EAVES, STONE, true)
  k.box(0, -98, 118, 44, CORNICE, CORNICE + 3.4, ROOF, true)
  beam(north, -61, 61, 80, 122, false)
  for (const s of [-1, 1]) {
    beam(north, Math.min(s * 43, s * 61), Math.max(s * 43, s * 61), 80, 122)
    for (const [at, side] of [[east, 1], [west, -1]] as const) if (side === s) { for (const u of [91, 106]) { three(at, side * u, 61, 6); pane(at, side * u, 61.6, 6.4, 8, 18) } }
  }
  for (let i = 0; i < 7; i++) {
    const u = -51 + i * 17
    three(north, u, 121.6, 7.4)
    if (i > 1 && i < 5) pane(north, u, 122, 8, 0.4, 15, IRON)
    else pane(north, u, 122, 7, 8, 18)
    if (i < 6) { block(north, u + 8.5 - 2.4, u + 8.5 + 2.4, 120, 123.4, FLOOR, EAVES - 3, PALE); block(north, u + 8.5 - 3, u + 8.5 + 3, 120, 124, EAVES - 3, EAVES, STONE) }
  }
  gable(north, 44, 96, 124, CORNICE + 3, 15)

  // ---------- the roofs behind the railing, which let light into the halls ----------
  const ridge = (at: Side, half: number, from: number, to: number, low: number, high: number) => {
    block(at, -half, half, from, to, CORNICE + 3, low, STONE, true)
    const p = (u: number, y: number, o: number): V => { const [x, z] = at(u, o); return [x, y, z] }
    k.quad(p(-half, low, to), p(half, low, to), p(0, high, to), p(0, high, to), STONE, true)
    for (const s of [-1, 1]) k.quad(p(s * half, low, to), p(0, high, to), p(0, high, from), p(s * half, low, from), ROOF, true)
  }
  for (const at of [east, west]) { ridge(at, 56, 54, 129, 88, 107); ridge(at, 36, 129, 172, 86, 99) }
  ridge(north, 41, 54, 100, 82, 101)

  // ---------- what the dome stands on ----------
  k.box(0, 0, 108, 108, CORNICE + 3, 98, STONE, true)
  k.box(0, 0, 111, 111, 98, 100.4, PALE, true)
  k.box(0, 0, 103, 103, 100.4, 111, STONE, true)
  k.box(0, 0, 106, 106, 111, 113.6, PALE, true)
  k.drum(0, 0, 51.5, 113.6, 117, PALE, 48)
  k.drum(0, 0, 50.5, 117, 128, STONE, 48)
  k.drum(0, 0, 51.5, 128, 130, PALE, 48)
  k.solid(ringOf(16, 51, 51, 0).map(([x, , z]): Point => [x, z]), 113, 130)

  // ---------- the drum: 24 columns around a wall with tall windows ----------
  const round = (r: number, a: number, y: number): V => [Math.sin(a) * r, y, Math.cos(a) * r]
  const bent = (r: number, a: number, w: number, low: number, high: number, c = DARK) => k.quad(round(r, a - w, low), round(r, a + w, low), round(r, a + w, high), round(r, a - w, high), c, true)
  k.drum(0, 0, 39, 130, 163, STONE, 48)
  k.solid(ringOf(16, 40, 40, 0).map(([x, , z]): Point => [x, z]), 130, 250)
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) / 24) * Math.PI * 2
    const [x, , z] = round(46.6, a, 0)
    k.drum(x, z, 2.7, 130, 132, PALE, 10)
    k.drum(x, z, 1.9, 132, 157.6, PALE, 10, 1.6)
    k.drum(x, z, 1.7, 157.6, 161, STONE, 8, 2.8)
    const b = (i / 24) * Math.PI * 2
    if (i % 2) bent(39.4, b, 0.05, 137, 156, SHADE)
    else { bent(39.4, b, 0.062, 134, 152); bent(39.5, b, 0.074, 152.6, 154.4, PALE) }
  }
  k.drum(0, 0, 49.6, 161, 167, STONE, 48)
  k.drum(0, 0, 52, 167, 169.6, PALE, 48)
  k.drum(0, 0, 49.4, 169.6, 173, SHADE, 48)
  k.drum(0, 0, 50, 173, 174.2, PALE, 48)
  for (let i = 0; i < 24; i++) { const [x, , z] = round(49.2, ((i + 0.5) / 24) * Math.PI * 2, 0); k.box(x, z, 2.6, 2.6, 169.6, 175, PALE, false, (-(i + 0.5) / 24) * 360) }
  // over it a second, lower one with a ring of small windows
  k.drum(0, 0, 42.4, 169.6, 179, STONE, 48)
  k.drum(0, 0, 41.6, 179, 193, STONE, 48)
  for (let i = 0; i < 24; i++) bent(42, (i / 24) * Math.PI * 2, 0.056, 181.5, 189.5)
  k.drum(0, 0, 43.8, 193, 196, PALE, 48)
  k.drum(0, 0, 41, 196, 200, STONE, 48)
  for (let i = 0; i < 24; i++) { const [x, , z] = round(41.4, ((i + 0.5) / 24) * Math.PI * 2, 0); k.cone(x, z, 1.5, 199, 204.5, PALE, 6) }

  // ---------- the dome of copper, long since dark, and its lantern ----------
  const N = 48
  k.loft(Array.from({ length: 10 }, (_, i) => { const t = (i / 9) * 1.3; return ringOf(N, Math.cos(t) * 39.6, Math.cos(t) * 39.6, 200 + Math.sin(t) * 50) }), (_, i) => (i % 4 ? COPPER : SEAM), false)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2
    k.wire(Array.from({ length: 8 }, (_, j) => { const t = (j / 7) * 1.3; return round(Math.cos(t) * 40, a, 200 + Math.sin(t) * 50.4) }), 0.9, SEAM)
  }
  k.drum(0, 0, 12.4, 246.6, 250, IRON, 24)
  k.drum(0, 0, 10.6, 250, 253.4, COPPER, 24)
  k.drum(0, 0, 4.4, 253.4, 266, DARK, 12)
  for (let i = 0; i < 8; i++) { const [x, , z] = round(6.6, (i / 8) * Math.PI * 2, 0); k.drum(x, z, 0.95, 253.4, 265, PALE, 8) }
  k.drum(0, 0, 8.6, 265, 267.4, PALE, 24)
  k.loft(Array.from({ length: 5 }, (_, i) => { const t = (i / 4) * 1.4; return ringOf(16, Math.cos(t) * 7.2, Math.cos(t) * 7.2, 267.4 + Math.sin(t) * 8) }), IRON, false)
  k.drum(0, 0, 1.6, 275, 279, IRON, 8, 1.1)
  k.s.add(new T.SphereGeometry(2, 10, 8).translate(0, 280.4, 0), IRON, 40)
  k.cone(0, 0, 0.7, 282, 285.4, IRON, 6)

  // ---------- around it: the railing of the terrace, and the flags ----------
  for (const s of [-1, 1]) {
    const run = (x: number, z: number, w: number, d: number) => {
      k.box(x, z, w, d, 0, 1, PALE, true)
      k.box(x, z, Math.max(1, w - 1), Math.max(1, d - 1), 1, 2.8, SHADE, true)
      k.box(x, z, w, d, 2.8, 3.6, PALE, true)
      const n = Math.round(Math.max(w, d) / 24)
      for (let i = 0; i <= n; i++) k.box(x + (w > d ? (i / n - 0.5) * w : 0), z + (d >= w ? (i / n - 0.5) * d : 0), 3.4, 3.4, 0, 4.4, STONE, true)
    }
    run(s * 145, 126, 174, 2)
    run(s * 232, 86, 2, 80)
    run(s * 232, -62, 2, 60)
    flag(k, s * 20 + 0, 0, s * 176, s > 0)
  }
}

function lion(k: Kit, at: (u: number, out: number) => Point, u: number, out: number) {
  const box = (v: number, o: number, w: number, d: number, low: number, high: number, c: T.Color, solid = false) => {
    const [a, b] = [at(v - w / 2, o - d / 2), at(v + w / 2, o + d / 2)]
    k.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), low, high, c, solid)
  }
  box(u, out, 7, 17, 0, 5.4, SHADE, true)
  box(u, out, 8, 18, 5.4, 6.2, PALE, true)
  // lying down with the head up, and the front paws over the edge
  const ball = (v: number, o: number, y: number, w: number, high: number, d: number, c: T.Color) => {
    const [x, z] = at(u + v, out + o)
    const [p, q] = at(0, 1)
    k.s.add(new T.IcosahedronGeometry(1, 1).scale(w, high, d).rotateY(Math.atan2(p, q)).translate(x, y, z), c, 50)
  }
  ball(0, -2.2, 8.4, 2.3, 2.3, 6, PALE)
  for (const s of [-1, 1]) {
    ball(s * 1.9, -5, 7.9, 1.3, 1.9, 2.8, PALE)
    ball(s * 1.5, 5, 6.9, 0.85, 0.75, 3.8, PALE)
    ball(s * 1.3, 5.2, 14.4, 0.6, 0.7, 0.4, SHADE)
  }
  ball(0, 2.8, 9.6, 2.5, 3.6, 2.8, SHADE)
  ball(0, 3.8, 12.4, 2.9, 3, 2.4, SHADE)
  ball(0, 5.4, 12.7, 1.8, 2, 1.8, PALE)
  ball(0, 7, 11.9, 1, 0.9, 1.1, PALE)
}

/** A flag on the roof, blown to the east: the stars and stripes, or the beehive of the state. */
function flag(k: Kit, x: number, z: number, over: number, country: boolean) {
  const [X, foot] = [x + over - Math.sign(over) * 20, RAIL]
  k.drum(X, z + 40, 0.55, CORNICE, foot + 48, IRON, 6, 0.3)
  const at = (u: number, y: number): V => [X + u, y + Math.sin(u / 3.4) * 0.5 - u * 0.05, z + 40 + Math.sin(u / 2.6) * 1.1]
  const patch = (u0: number, u1: number, y0: number, y1: number, c: string, off = 0) => {
    const n = 5
    for (let i = 0; i < n; i++) {
      const [a, b] = [u0 + ((u1 - u0) * i) / n, u0 + ((u1 - u0) * (i + 1)) / n]
      for (const s of off ? [-off, off] : [0]) {
        const p = (u: number, y: number): V => { const q = at(u, y); return [q[0], q[1], q[2] + s] }
        k.quad(p(a, y0), p(b, y0), p(b, y1), p(a, y1), new T.Color(c))
      }
    }
  }
  const top = foot + 47
  if (country) {
    for (let i = 0; i < 13; i++) patch(0.4, 19, top - (i + 1) * 0.77, top - i * 0.77, i % 2 ? '#f4f1ea' : '#b5393c')
    patch(0.4, 8, top - 5.4, top, '#33456f', 0.3)
  } else {
    patch(0.4, 19, top - 3.4, top, '#1f3a63')
    patch(0.4, 19, top - 6.7, top - 3.4, '#f4f1ea')
    patch(0.4, 19, top - 10, top - 6.7, '#a3322f')
    patch(7.4, 12, top - 7, top - 3, '#f0b13c', 0.3)
  }
}
