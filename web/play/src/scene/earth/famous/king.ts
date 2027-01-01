/** The white monument to a king behind the Capitol: stairs as wide as a street, a curved row of columns over them, and two chariots on top. One sees it from everywhere in Rome, like it or not. */
import * as T from 'three'
import { FORUM } from '@/rules/places/forum'
import { Site } from '@/scene/earth/roman/parts'
import type { Draw } from './ruins'
import type { Corner } from '@/engine/paint/solid'

const WHITE = new T.Color('#f6f1e6')
const TRIM = new T.Color('#e4dccb')
const SIDE = new T.Color('#ddd4c2')
const WARM = new T.Color('#d8b48f')
const GREEN = new T.Color('#5b7a6a')
const GOLD = new T.Color('#c89a45')

/** A horse on the move, looking to the front. tall: to its back, in feet. */
function horse(o: Site, u: number, y: number, w: number, tall: number, c: T.Color) {
  const at = (q: number, h: number, d: number): Corner => [u + q * tall, y + h * tall, w + d * tall]
  o.bar(at(0, 0.8, -0.55), at(0, 0.84, 0.5), 0.42 * tall, c)
  o.bar(at(0, 0.9, 0.42), at(0, 1.45, 0.78), 0.27 * tall, c)
  o.bar(at(0, 1.46, 0.7), at(0, 1.26, 1.14), 0.2 * tall, c)
  for (const [q, d, up] of [[-0.14, -0.5, 0], [0.14, -0.62, 0], [-0.14, 0.42, 0], [0.14, 0.62, 0.34]]) o.bar(at(q, 0.72, d * 0.9), at(q, up, d), 0.13 * tall, c)
  o.bar(at(0, 0.9, -0.6), at(0, 0.36, -0.84), 0.11 * tall, c)
}
export const king: Draw = (k, _, fine) => {
  const o = new Site(k, FORUM.king.at, FORUM.king.turn, fine)
  // it goes by the square in front of it: the hill at its back is much higher
  const foot = o.p(0, 185)
  k.s.stand(foot)
  // two blocks over each other, and the stairs in the middle of them
  o.slab(-221, 221, -213, 20, -60, 58, WHITE, SIDE)
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [-221, -76] : [76, 221]
    o.slab(a, b, 20, 128, -60, 32, WHITE, SIDE)
    o.box(s * 148, 129, 149, 3, 29, 33, TRIM)
    o.box(s * 148, 21, 149, 3, 54, 59, TRIM)
    // two that keep watch at the bottom
    o.plinth(s * 92, 160, 18, 22, 0, WHITE, TRIM)
    if (fine) o.statue(s * 92, 160, 22, 17, 0, GREEN)
  }
  o.slab(-76, 76, 20, 52, -60, 58, WHITE, SIDE)
  if (fine) {
    // three flights, with a landing after each
    o.steps(-72, 72, 52, 58, 39, WHITE, 1.3, TRIM); o.slab(-72, 72, 87, 98, -6, 39, WHITE, TRIM)
    o.steps(-72, 72, 98, 39, 19, WHITE, 1.3, TRIM); o.slab(-72, 72, 134, 145, -6, 19, WHITE, TRIM)
    o.steps(-72, 72, 145, 19, 0, WHITE, 1.3, TRIM)
  }
  else o.quad([-72, 0, 180], [72, 0, 180], [72, 58, 52], [-72, 58, 52], TRIM, true)
  for (const s of [-1, 1]) o.slab(s < 0 ? -80 : 72, s < 0 ? -72 : 80, 52, 150, -60, 34, WHITE, SIDE)
  o.slab(-206, 206, -213, -24, 58, 120, WHITE, SIDE)
  o.box(0, -23, 414, 3, 115, 121, TRIM)
  if (fine) for (let i = 0; i < 17; i++) o.box(-192 + i * 24, -23.4, 5, 2.4, 58, 115, TRIM)
  // the king himself
  o.plinth(0, 14, 26, 38, 58, WHITE, TRIM)
  horse(o, 0, 96, 12, 23, GOLD)
  o.statue(0, 12, 112, 23, 0, GOLD)
  // the row of columns bends away from whoever climbs up to it
  const bend = (u: number) => -92 + 34 * (u / 150) ** 2
  const n = fine ? 15 : 5
  for (let i = 0; i < n; i++) {
    const [u0, u1] = [-150 + (300 * i) / n, -150 + (300 * (i + 1)) / n]
    const strip = (from: number, to: number, low: number, high: number, c: T.Color) => o.shape([[u0, bend(u0) + from], [u1, bend(u1) + from], [u1, bend(u1) + to], [u0, bend(u0) + to]], low, high, c, c)
    strip(-44, -38, 120, 172, WARM)
    strip(-46, 6, 172, 184, WHITE); strip(-47, 8.5, 184, 187, TRIM); strip(-44, 4, 187, 203, WHITE); strip(-45, 6, 203, 205.5, TRIM)
  }
  for (let i = 0; i < 16; i++) {
    const u = -150 + i * 20
    o.column(u, bend(u), { r: 3.5, low: 120, high: 172, shaft: WHITE, stone: TRIM, sides: 12 })
    if (fine) o.statue(u, bend(u) + 6.2, 187, 13.5, 0, TRIM)
  }
  // a porch at either end, with four horses, a chariot and somebody with wings on it
  for (const s of [-1, 1]) {
    const u = s * 181
    const w = -58
    o.box(u, w - 10, 42, 66, 120, 172, WARM, true)
    for (let i = 0; i < 4; i++) o.column(u - 21 + i * 14, w + 32, { r: 3.3, low: 120, high: 172, shaft: WHITE, stone: TRIM, sides: 12 })
    const e = new Site(k, o.p(u, w), o.turn, fine)
    k.s.stand(foot)
    e.beam(-26, 26, -2, 78, 172, 187, WHITE)
    e.gable(27, 36, 187, 200, 5, TRIM, WARM)
    o.box(u, w - 6, 50, 70, 187, 206, WHITE)
    o.box(u, w - 6, 53, 73, 206, 209, TRIM)
    for (let i = 0; i < 4; i++) horse(o, u - 12 + i * 8, 209, w + 12, 14, GREEN)
    o.box(u, w - 10, 14, 12, 212, 222, GREEN)
    o.statue(u, w - 10, 222, 25, 0, GREEN)
    for (const q of [-1, 1]) o.quad([u + q * 2, 240, w - 12], [u + q * 13, 256, w - 18], [u + q * 11, 244, w - 18], [u + q * 2, 232, w - 13], GREEN, true), o.quad([u + q * 2, 232, w - 13.2], [u + q * 11, 244, w - 18.2], [u + q * 13, 256, w - 18.2], [u + q * 2, 240, w - 12.2], GREEN)
  }
}
/** The palace of the senators. What holds it up is seventeen hundred years older than the palace is. */
export const senate: Draw = (k, s, fine) => {
  const o = new Site(k, FORUM.senate.at, FORUM.senate.turn, fine)
  o.slab(-120, 120, -66, 52, -60, 48, s.trim, s.tuff)
  // the walk behind the arches, with its half columns
  const each = 20
  for (let i = 0; i < 11; i++) {
    const u = -110 + i * each
    const hole = { half: 6, foot: 12, spring: 30, up: 6 }
    const f = o.foot(u + each, 69, u, 69, 4)
    o.m.wall(f, -60, 46, hole, { front: s.tuff, back: s.tuff, jamb: s.core, top: s.trim, ends: s.tuff }, { arc: fine ? 9 : 4 })
    if (fine) { o.m.ring(f, hole, 1.8, 0.2, s.travertine, 9); o.box(u, 69.4, 3, 1.6, 12, 42, s.travertine) }
  }
  o.box(0, 68.5, 226, 6, 42, 48, s.travertine)
  o.slab(-110, 110, 50, 66, 6, 11.5, s.paving, s.tuff)
  o.lay([[-110, 50], [-110, 69], [110, 69], [110, 50]], 46, s.dark)
  o.house(0, -4, 226, 104, 104, s.ochre, s, { storeys: 6, low: 0, pitch: 0.3 })
  for (const q of [-1, 1]) o.house(q * 101, 40, 38, 40, 122, s.ochre, s, { storeys: 7, low: 0, pitch: 0.4 })
  // its bell tower
  o.box(0, -20, 26, 26, 100, 150, s.cream); o.box(0, -20, 29, 29, 148, 151, s.trim)
  o.box(0, -20, 21, 21, 151, 176, s.cream); o.box(0, -20, 24, 24, 175, 178, s.trim)
  o.drum(0, -20, 8, 178, 188, s.cream, 8, 6)
  o.bar([0, 188, -20], [0, 200, -20], 0.7, s.iron)
  if (fine) for (const [u, w, a, b] of [[0, -6.8, 7, 0.4], [0, -33.2, 7, 0.4], [13.2, -20, 0.4, 7], [-13.2, -20, 0.4, 7]]) { o.box(u, w, a, b, 126, 142, s.pale); o.box(u * 0.82, -20 + (w + 20) * 0.82, a, b, 156, 171, s.dark) }
}
/** A big plain church of brick, at the top of a hundred and twenty-four steps. */
export const altar: Draw = (k, s, fine) => {
  const o = new Site(k, FORUM.altar.at, FORUM.altar.turn, fine)
  o.slab(-52, 52, -110, 100, -40, 38, s.tiles, s.brick)
  o.slab(-27, 27, -120, 100, 0, 66, s.trim, s.brickPale)
  o.roof(27, -120, 97, 66, 82, s.tiles)
  o.gable(27, -119, 66, 81, 2, s.trim, s.brickPale)
  for (const q of [-1, 1]) for (let i = 0; i < 9; i++) o.box(q * 27.1, -98 + i * 22, 0.5, 6, 46, 60, s.glass)
  // the front is a flat wall that is higher than what stands behind it
  o.box(0, 102, 104, 6, -40, 42, s.brick, true); o.box(0, 102, 58, 6, 42, 92, s.brick, true); o.box(0, 102.4, 62, 8, 90, 94, s.trim)
  for (const [u, r, y] of [[0, 6, 72], [-38, 4, 28], [38, 4, 28]]) {
    const ring = (q: number, d: number) => Array.from({ length: 16 }, (_, i): Corner => { const g = (i / 16) * Math.PI * 2; return [u + Math.cos(g) * q, y + Math.sin(g) * q, d] })
    for (const [q, d, c] of [[r + 1.2, 105.2, s.trim], [r, 105.4, s.glass]] as const) { const e = ring(q, d); for (let i = 1; i < 15; i++) k.s.triangles([e[0], e[i], e[i + 1]].map((v) => o.c(...v)), c) }
  }
  for (const [u, h] of [[0, 17], [-38, 11], [38, 11]]) { o.box(u, 105.3, h * 0.62 + 3, 1, 0, h + 2, s.trim); o.box(u, 105.9, h * 0.62, 0.4, 0, h, s.wood) }
  // five flights of twelve, with a landing after each
  if (fine) for (let i = 0; i < 60; i++) { const w = 105 + i * 1.45 + Math.floor(i / 12) * 4; o.slab(-24, 24, w, w + (i % 12 === 11 ? 5.45 : 1.45), -60, -i * 0.72, s.travertine, s.trim) }
  else o.quad([-24, -43, 212], [24, -43, 212], [24, 0, 105], [-24, 0, 105], s.travertine)
}
