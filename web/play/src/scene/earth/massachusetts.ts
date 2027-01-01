/**
 * The State House of Massachusetts, in Boston. Its plan follows OpenStreetMap, where every wing of it is mapped; heights, columns, arches
 * and windows are counted off photographs. The brick front of 1798 looks south over the Common, with the marble wings of 1917 beside it
 * and the yellow brick of 1895 behind. South is +z, and the middle of the whole plan is the middle. In feet.
 */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { made } from '@/engine/paint/finishes'
import type { Kit } from './landmarks'

type V = [number, number, number]
const plain = (c: string) => new T.Color(c)
const [WHITE, SHADE, GLASS, SLATE, COPPER, GOLD, DEEP, IRON] = ['#f4f0e6', '#d3cdbf', '#3f5166', '#7d848b', '#8db5a3', '#e3ab2c', '#6f3328', '#3b3f45'].map(plain)
const BRICK = made('brick', '#b8573f', { wear: 1 })
const YELLOW = made('brick', '#dcc68c', { wear: 1 })
const MARBLE = made('ashlar', '#ece9df', { size: 3 })
const GRANITE = made('ashlar', '#a9a8a4', { size: 2 })
/** From the middle of the whole plan to the middle of the old house, where the dome stands. */
const FRONT = 180

export function massachusetts(k: Kit) {
  type Side = (u: number, out: number) => Point
  const wall = (x: number, z: number, way: 0 | 90 | 180 | 270): Side => (u, out) => (way === 0 ? [x + u, z + out] : way === 180 ? [x - u, z - out] : way === 90 ? [x + out, z - u] : [x - out, z + u])
  /** A pane on a wall, with a frame around it; round: with an arch on top. */
  const pane = (at: Side, u: number, w: number, low: number, high: number, round = false, frame: T.Color | null = WHITE, glass = GLASS, off = 0) => {
    const shape = (more: number, out: number): V[] => {
      const h = w / 2 + more
      const p = (v: number, y: number): V => { const [x, z] = at(u + v, off + out); return [x, y, z] }
      if (!round) return [p(-h, low - more), p(h, low - more), p(h, high + more), p(-h, high + more)]
      const up = high - w / 2
      return [p(-h, low - more), p(h, low - more), ...Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * Math.PI; return p(Math.cos(a) * h, up + Math.sin(a) * h) })]
    }
    const put = (q: V[], c: T.Color) => { for (let i = 1; i + 1 < q.length; i++) k.s.triangles([q[0], q[i], q[i + 1]], c); k.s.line(...q, q[0]) }
    if (frame) put(shape(0.9, 0.25), frame)
    put(shape(0, 0.45), glass)
  }
  const row = (at: Side, half: number, every: number, w: number, floors: [number, number][], frame: T.Color | null = WHITE) => {
    const n = Math.max(1, Math.floor((half * 2 - 6) / every))
    for (let i = 0; i < n; i++) for (const [low, high] of floors) pane(at, (i - (n - 1) / 2) * every, w, low, high, false, frame)
  }
  const block = (x0: number, x1: number, z0: number, z1: number, low: number, high: number, c: T.Color, solid = true) => k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, low, high, c, solid)
  /** A roof that slopes from all four sides, up to a ridge along the longer way or to a flat top. */
  const hip = (x0: number, x1: number, z0: number, z1: number, low: number, high: number, in_: number, c = SLATE) => {
    const a: V[] = [[x0, low, z0], [x1, low, z0], [x1, low, z1], [x0, low, z1]]
    const b: V[] = [[x0 + in_, high, z0 + in_], [x1 - in_, high, z0 + in_], [x1 - in_, high, z1 - in_], [x0 + in_, high, z1 - in_]]
    k.loft([a, b], c)
    k.quad(b[0], b[1], b[2], b[3], c)
  }
  /** Posts and a rail around a roof, on the sides that are named. */
  const rail = (at: Side, half: number, y: number, off = 0) => {
    const bar = (u0: number, u1: number, o0: number, o1: number, a: number, b: number, c: T.Color) => { const [p, q] = [at(u0, off + o0), at(u1, off + o1)]; k.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), a, b, c) }
    bar(-half, half, -0.8, -0.2, y, y + 2.8, SHADE)
    bar(-half, half, -1, 0, y + 2.8, y + 3.4, WHITE)
    const n = Math.max(2, Math.round((half * 2) / 11))
    for (let i = 0; i <= n; i++) { const u = -half + 1 + ((half * 2 - 2) * i) / n; bar(u - 1, u + 1, -1.2, 0.2, y, y + 3.7, WHITE) }
  }

  // ---------- behind: yellow brick, around two courtyards ----------
  const NORTH: [number, number][] = [[6, 13], [19, 28], [33, 42], [46, 52]]
  block(-81, 81, 32, 112, 0, 53, YELLOW)
  block(-85, 85, -233, -66, 0, 53, YELLOW)
  block(-84, 81, -66, 32, 0, 53, YELLOW)
  block(-46, 45, -254, -233, 0, 57, YELLOW)
  for (const [x0, x1, z0, z1] of [[-81, 81, 32, 112], [-85, 85, -233, -66], [-84, 81, -66, 32]]) block(x0 - 1.5, x1 + 1.5, z0 - 1.5, z1 + 1.5, 53, 55.5, WHITE, false)
  hip(-86, 86, -234, 112, 55.5, 71, 26)
  block(-48, 47, -256, -232, 57, 59.5, WHITE, false)
  for (const [z, d] of [[-150, 74], [-8, 46]]) { block(-31, 31, z - d / 2, z + d / 2, 70.8, 72.6, WHITE, false); hip(-27, 27, z - d / 2 + 4, z + d / 2 - 4, 72.6, 80, 13, plain('#9fc6d6')) }
  for (const s of [-1, 1] as const) {
    const side = s > 0 ? 90 : 270
    row(wall(s * 85, -150, side), 82, 13, 5.4, NORTH)
    row(wall(s * (s > 0 ? 81 : 84), 72, side), 38, 13, 5.4, NORTH)
    if (s > 0) row(wall(81, -17, side), 47, 13, 5.4, NORTH)
  }
  row(wall(0, -254, 180), 44, 12.5, 6, [[24, 40], [44, 52]])
  for (let i = 0; i < 8; i++) { const x = -40 + (i * 80) / 7; k.drum(x, -257, 1.9, 18, 53, WHITE, 10, 1.6); k.solid([[x - 2, -259], [x + 2, -259], [x + 2, -255], [x - 2, -255]], 0, 57) }
  block(-46, 46, -261, -254, 0, 18, YELLOW)
  block(-47, 47, -262, -253, 53, 57, WHITE, false)
  for (const u of [-33, -20, -7, 7, 20, 33]) pane(wall(0, -261, 180), u, 7, 1, 14, true)
  // the round hall that leans out to the west
  k.drum(-91, -22, 33, 0, 53, YELLOW, 24)
  k.solid(Array.from({ length: 12 }, (_, i): Point => [-91 + Math.cos((i / 6) * Math.PI) * 33, -22 + Math.sin((i / 6) * Math.PI) * 33]), 0, 53)
  k.drum(-91, -22, 34.5, 53, 56, WHITE, 24)
  k.cone(-91, -22, 33, 56, 68, SLATE, 24)
  k.drum(-91, -22, 8, 64, 71, WHITE, 14)
  k.cone(-91, -22, 8.6, 71, 75, SLATE, 14)
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.5 + ((i + 0.5) / 9)) * 1
    const at: Side = (u, out) => [-91 + Math.cos(a) * (33 + out) - Math.sin(a) * u, -22 + Math.sin(a) * (33 + out) + Math.cos(a) * u]
    for (const [low, high] of NORTH.slice(0, 3)) pane(at, 0, 5.4, low, high)
  }

  // ---------- the marble wings: out to the side, and forward to the street ----------
  const FLOORS: [number, number][] = [[4, 10], [15, 23.5], [28, 36.5], [41, 47.5]]
  for (const s of [-1, 1] as const) {
    const x = (v: number) => v * s
    const across = (a: number, b: number, z0: number, z1: number, low: number, high: number, c: T.Color, solid = true) => block(Math.min(x(a), x(b)), Math.max(x(a), x(b)), z0, z1, low, high, c, solid)
    const [near, inner, outer] = [84, 170, 229]
    for (const [a, b, z0, z1] of [[near, inner, 101, 160], [inner, outer, 81, 251]]) {
      across(a, b, z0, z1, 0, 12, GRANITE)
      across(a, b, z0, z1, 12, 50, MARBLE)
      across(a - 0.4, b + 0.5, z0 - 0.5, z1 + 0.5, 12, 13.2, WHITE, false)
      across(a - (a === near ? 0 : 1.6), b + 1.6, z0 - 1.6, z1 + 1.6, 50, 53.5, WHITE, false)
      if (a === inner) hip(Math.min(x(a), x(b)) + 4, Math.max(x(a), x(b)) - 4, z0 + 4, z1 - 4, 53.5, 60, 17)
      else hip(Math.min(x(a), x(b + 20)), Math.max(x(a), x(b + 20)), z0 + 4, z1 - 4, 53.5, 59.6, 16)
    }
    const [toward, away] = s > 0 ? [270, 90] as const : [90, 270] as const
    row(wall(x(127), 160, 0), 42, 12, 5, FLOORS, null)
    row(wall(x(127), 101, 180), 42, 12, 5, FLOORS, null)
    row(wall(x(inner), 206, toward), 44, 12, 5, FLOORS, null)
    row(wall(x(outer), 166, away), 84, 12.4, 5, FLOORS, null)
    row(wall(x(199.5), 81, 180), 28, 12, 5, FLOORS, null)
    // the ends at the street have four half columns between their windows
    const end = wall(x(199.5), 251, 0)
    row(end, 25, 14, 6, FLOORS, null)
    for (const u of [-24, -8, 8, 24]) { const [cx, cz] = end(u, 0.6); k.box(cx, cz, 2.8, 2, 13.2, 47, WHITE); k.box(cx, cz, 3.6, 2.8, 47, 50, WHITE) }
    rail(end, 29, 53.5, 1.4)
    rail(wall(x(inner), 206, toward), 44, 53.5, 1.4)
    rail(wall(x(outer), 166, away), 84, 53.5, 1.4)
    rail(wall(x(127), 160, 0), 42, 53.5, 1.4)
  }

  // ---------- the old house: brick, with white around everything ----------
  const [z0, z1] = [FRONT - 34, FRONT + 33]
  block(-86, 86, z0, z1, 0, 5, GRANITE)
  block(-86, 86, z0, z1, 5, 46, BRICK)
  block(-86.4, 86.4, z0 - 0.4, z1 + 0.4, 22.4, 23.6, WHITE, false)
  block(-87.4, 87.4, z0 - 1.4, z1 + 1.4, 46, 48.4, WHITE, false)
  block(-89, 89, z0 - 3, z1 + 3, 48.4, 50, WHITE, false)
  const south = wall(0, z1, 0)
  for (const s of [-1, 1]) {
    for (const u of [54.5, 66, 77.5]) {
      pane(south, s * u, 5.2, 8, 19)
      // in a shallow arch, so one sees a darker round of brick over each
      pane(south, s * u, 8, 27, 43, true, null, DEEP)
      pane(south, s * u, 5.2, 27, 40.6, true, WHITE, GLASS, 0.3)
    }
    const side = wall(s * 86, FRONT, s > 0 ? 90 : 270)
    for (const u of [-20, 0, 20]) { pane(side, u, 5.2, 8, 19); pane(side, u, 5.2, 27, 40.6, true) }
    rail(side, 33, 50, 1.5)
    rail(wall(s * 69, z1, 0), 18, 50, 1.5)
  }
  hip(-84, 84, z0 + 2, z1 - 2, 50, 63, 30)

  // seven arches, and twelve columns over them, two by two at the ends
  const porch = z1 + 15
  const arches: [number, number][] = [[-39, 7.6], [-23, 8.6], [-11.5, 8.6], [0, 8.6], [11.5, 8.6], [23, 8.6], [39, 7.6]]
  block(-50.5, 50.5, z1, porch, 0, 5, GRANITE)
  // the wall between and over the arches, with the dark of the hall behind them
  k.quad([-49, 5, porch - 5], [49, 5, porch - 5], [49, 26, porch - 5], [-49, 26, porch - 5], DEEP)
  let from = -50.5
  for (const [u, w] of [...arches, [50.5, 0] as [number, number]]) { block(from, u - w / 2, porch - 5, porch, 5, 26, BRICK); from = u + w / 2 }
  for (const s of [-1, 1]) block(Math.min(s * 50.5, s * 48.5), Math.max(s * 50.5, s * 48.5), z1, porch - 5, 5, 26, BRICK)
  const face = wall(0, porch, 0)
  for (const [u, w] of arches) {
    const [r, up] = [w / 2, 19 - w / 2 + 2]
    const p = (v: number, y: number, out = 0): V => { const [x, z] = face(u + v, out); return [x, y, z] }
    for (let i = 0; i < 8; i++) {
      const [a, b] = [(i / 8) * Math.PI, ((i + 1) / 8) * Math.PI]
      const [q, o] = [[Math.cos(a) * r, up + Math.sin(a) * r], [Math.cos(b) * r, up + Math.sin(b) * r]]
      k.quad(p(q[0], q[1]), p(q[0], 26), p(o[0], 26), p(o[0], o[1]), BRICK)
      k.quad(p(q[0], q[1]), p(o[0], o[1]), p(o[0], o[1], -5), p(q[0], q[1], -5), DEEP)
      k.s.line(p(q[0], q[1]), p(o[0], o[1]))
    }
    const door = wall(0, porch - 5, 0)
    pane(door, u, w - 3, u ? 9 : 5.2, 17.6, true)
    k.box(u, porch + 0.2, 1.5, 0.8, up + r - 0.3, up + r + 2, WHITE)
  }
  for (const u of [-46.6, -31, 31, 46.6]) pane(face, u, 2.6, 20, 22.6, true, WHITE, SHADE)
  block(-51.5, 51.5, z1, porch + 1, 26, 27.4, WHITE)
  for (const u of [-48.6, -44.6, -33, -29, -17.4, -5.8, 5.8, 17.4, 29, 33, 44.6, 48.6]) {
    k.box(u, porch - 2.6, 3.4, 3.4, 27.4, 28.3, WHITE)
    k.drum(u, porch - 2.6, 1.32, 28.3, 46, WHITE, 12, 1.12)
    k.drum(u, porch - 2.6, 1.15, 45.6, 48.6, SHADE, 8, 1.9)
    k.box(u, porch - 2.6, 3.9, 3.9, 48.6, 49.4, WHITE)
  }
  k.solid([[-50, porch - 4.5], [50, porch - 4.5], [50, porch], [-50, porch]], 27.4, 31)
  for (const [i, u] of [-39, -23.3, -11.6, 0, 11.6, 23.3, 39].entries()) { pane(south, u, 5, 29, 38.6); if (i % 6) pane(south, u, 4, 41.4, 44.4, false, WHITE, SHADE) }
  // an iron rail between the columns
  k.box(0, porch - 0.8, 98, 0.25, 30.4, 30.8, IRON)
  for (let i = 0; i <= 48; i++) k.box(-49 + (i * 98) / 48, porch - 0.8, 0.18, 0.18, 27.4, 30.4, IRON)
  block(-51, 51, z1 - 1, porch, 49.4, 53, WHITE, false)
  block(-53, 53, z1 - 1, porch + 2.4, 53, 55, WHITE, false)
  rail(face, 52, 55, 1.6)
  for (const s of [-1, 1]) rail(wall(s * 52, z1 + 8, s > 0 ? 90 : 270), 8, 55, 0.6)

  // the storey over it, and its gable
  const [a0, a1, half] = [FRONT - 32, FRONT + 30, 29.5]
  block(-half, half, a0, a1, 50, 66, BRICK)
  block(-half - 1.4, half + 1.4, a0 - 1.4, a1 + 1.4, 65, 67.6, WHITE, false)
  for (const s of [0, 180] as const) {
    const at = wall(0, s ? a0 : a1, s)
    for (const u of [-22, -11, 0, 11, 22]) { pane(at, u, 4.4, 57.4, 63.4, Math.abs(u) === 22); if (u < 22) { const [x, z] = at(u + 5.5, 0.2); k.box(x, z, 1.5, 0.9, 55.5, 65, WHITE) } }
    const p = (u: number, y: number, out: number): V => { const [x, z] = at(u, out); return [x, y, z] }
    k.s.triangles([p(-half, 67.6, 0.2), p(half, 67.6, 0.2), p(0, 78.4, 0.2)], BRICK)
    for (const e of [-1, 1]) {
      k.quad(p(e * (half + 3), 67.6, 2), p(0, 80.6, 2), p(0, 78.2, 2), p(e * (half - 3.4), 67.6, 2), WHITE, true)
      k.quad(p(e * (half - 3.4), 67.6, 2), p(0, 78.2, 2), p(0, 78.2, 0), p(e * (half - 3.4), 67.6, 0), SHADE)
      k.quad(p(e * (half + 3), 67.6, 2), p(0, 80.6, 2), p(0, 80.6, -31.4), p(e * (half + 3), 67.6, -31.4), COPPER, true)
    }
  }
  const sideOf = (s: number) => wall(s * half, FRONT - 1, s > 0 ? 90 : 270)
  for (const s of [-1, 1]) for (const u of [-20, -7, 7, 20]) pane(sideOf(s), u, 4.4, 57.4, 63.4)

  // ---------- gold ----------
  k.drum(0, FRONT, 26, 68, 79, WHITE, 32)
  k.drum(0, FRONT, 27, 79, 81, WHITE, 32)
  k.s.add(new T.SphereGeometry(25, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.12, 1).translate(0, 81, FRONT), GOLD, 60)
  k.drum(0, FRONT, 8, 107.4, 109, WHITE, 20)
  k.drum(0, FRONT, 8.4, 109, 111.6, SHADE, 20)
  k.drum(0, FRONT, 4.6, 111.6, 121, WHITE, 12)
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2
    k.drum(Math.cos(a) * 5.6, FRONT + Math.sin(a) * 5.6, 0.7, 111.6, 121, WHITE, 6)
    const b = (i / 8) * Math.PI * 2
    pane((u, out) => [Math.cos(b) * (4.5 + out) - Math.sin(b) * u, FRONT + Math.sin(b) * (4.5 + out) + Math.cos(b) * u], 0, 1.7, 112.6, 119.4, true, null)
  }
  k.drum(0, FRONT, 6.8, 121, 122.6, WHITE, 16)
  k.cone(0, FRONT, 5, 122.6, 127, GOLD, 12)
  k.drum(0, FRONT, 1.3, 126, 129, GOLD, 8, 1.7)
  k.cone(0, FRONT, 1.9, 129, 133, GOLD, 8)

  // up to the middle arch
  for (let i = 0; i < 8; i++) block(-15, 15, porch, porch + 24 - i * 2.6, (i * 5) / 8, ((i + 1) * 5) / 8, i % 2 ? SHADE : GRANITE)
  for (const s of [-1, 1]) { block(Math.min(s * 15, s * 18), Math.max(s * 15, s * 18), porch, porch + 23, 0, 6, GRANITE); k.box(s * 34, porch + 12, 7, 7, 0, 8, GRANITE, true); k.drum(s * 34, porch + 12, 1.7, 8, 15.5, IRON, 8, 1.2); k.drum(s * 34, porch + 12, 0.9, 15.5, 17.4, IRON, 8) }
}
