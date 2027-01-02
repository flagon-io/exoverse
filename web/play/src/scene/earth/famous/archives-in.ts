/**
 * Inside the National Archives, in the evening: the round room with its half dome and two murals, a party next to it, and what is under all of
 * that. The plan is in rules/places/sites.ts. The murals are ours: people who hand each other papers, and agree.
 */
import * as T from 'three'
import { ARCHIVES, CASE, joints, LIFT, ROTUNDA, UP } from '@/rules/places/sites'
import { rect } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import type { Bare } from '@/rules/play/walk'
import { write } from '@/engine/paint/letters'
import type { Corner } from '@/engine/paint/solid'
import { adder, corinthian, type Mood, paint, Stage } from './set'

const { cos, sin, PI, sign } = Math
const at = (id: string) => ARCHIVES.find((r) => r.id === id)!
/** Low and golden, and blue under the dome: nobody shines a bright lamp at old ink. */
const EVENING: Mood = { lit: '#ffe6bd', shade: '#a07c78', from: UP + 37, above: '#8f8fc4' }
const PARTY: Mood = { lit: '#fff0d2', shade: '#b58a80' }
const BACK: Mood = { lit: '#f3fbf4', shade: '#a3b0ac' }
const WARM: Mood = { lit: '#fff3dc', shade: '#bfa08c' }
const dot = (n: number) => { const v = sin(n * 12.9898) * 43758.5453; return v - Math.floor(v) }

export function archivesIn(): { stage: Stage; solids: Bare[] } {
  const q = new Stage()
  const solids: Bare[] = []
  const block = (x: number, z: number, w: number, d: number, low: number, high: number) => void solids.push({ kind: 'wall', outline: rect(x - w / 2, z - d / 2, w, d), low, high })
  rotunda(q, block)
  gala(q, block)
  behind(q, block)
  shop(q, block)
  q.light(BACK)
  for (const j of joints(ARCHIVES).all) q.through(j.x, j.z, j.y, j.top, '#8f9aa0', block)
  return { stage: q, solids }
}
type Blocker = (x: number, z: number, w: number, d: number, low: number, high: number) => void

/** A spot on the wall of the half circle: u goes around it from the left to the right, from 0 to 1. */
const round = (u: number, y: number, off = 0): Corner => { const a = PI * (1 + u); return [cos(a) * (38 - off), UP + y, 22 + sin(a) * (38 - off)] }
function rotunda(q: Stage, block: Blocker) {
  const { s } = q
  q.light(EVENING)
  q.room(ROTUNDA, { wall: '#d8cbae', foot: '#c6b592', trim: '#e9dfc8', floor: '#d9ccb0', dado: 10, top: 38 })
  const [y0, n] = [UP + 38, 16]
  // the half dome over the case and the vault in front of it, with a sunk panel in each field
  const field = (a: Corner, b: Corner, c: Corner, d: Corner, into: Corner) => {
    q.quad(a, b, c, d, '#d3c4a4', true)
    const mid = [0, 1, 2].map((i) => (a[i] + b[i] + c[i] + d[i]) / 4)
    const inner = [a, b, c, d].map((p) => p.map((v, i) => v + (mid[i] - v) * 0.3 + into[i] * 0.4) as Corner)
    q.quad(...(inner as [Corner, Corner, Corner, Corner]), '#b59d79', true)
    s.add(new T.OctahedronGeometry(0.7).translate(mid[0] + into[0] * 0.5, mid[1] + into[1] * 0.5, mid[2] + into[2] * 0.5), paint('#e0b45c'), 60)
  }
  const dome = (i: number, j: number): Corner => { const [a, b] = [PI * (1 + i / n), (j / 7) * (PI / 2)]; return [cos(a) * cos(b) * 38, y0 + sin(b) * 38, 22 + sin(a) * cos(b) * 38] }
  for (let j = 0; j < 6; j++) for (let i = 0; i < n; i++) { const [a, b, c, d] = [dome(i, j), dome(i + 1, j), dome(i + 1, j + 1), dome(i, j + 1)]; field(a, b, c, d, [-a[0] / 38, (y0 - a[1]) / 38, (22 - a[2]) / 38]) }
  for (let i = 0; i < n; i++) q.s.triangles([dome(i, 6), dome(i + 1, 6), dome(i, 7)], paint('#cdbb97'))
  const vault = (i: number, k: number): Corner => { const a = PI * (1 - i / n); return [cos(a) * 38, y0 + sin(a) * 38, 22 + k * 11] }
  for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const [a, b, c, d] = [vault(i, k), vault(i + 1, k), vault(i + 1, k + 1), vault(i, k + 1)]; field(a, b, c, d, [-a[0] / 38, (y0 - a[1]) / 38, 0]) }
  // over the door: a half round window, dark by now
  for (let i = 0; i < n; i++) { const [a, b] = [vault(i, 4), vault(i + 1, 4)]; s.triangles([a, b, [0, y0, 66]], paint('#cbbd9d')); const m = (p: Corner): Corner => [p[0] * 0.62, y0 + (p[1] - y0) * 0.62 + 1, 65.8]; s.triangles([m(a), m(b), [0, y0 + 1, 65.8]], paint('#2b3358')); s.line(m(a), m(b)); if (i % 2 === 0) s.line(m(a), [0, y0 + 1, 65.7]) }
  // columns against the wall, dark red and as thick as somebody is wide
  for (const u of [0.02, 0.36, 0.64, 0.98]) { const [x, , z] = round(u, 0, 2.6); q.box(x, z, 5.6, 5.6, UP, UP + 7, '#cbbd9d'); q.box(x, z, 6.2, 6.2, UP + 6.4, UP + 7.2, '#e9dfc8'); corinthian(adder(q), x, z, 1.7, UP + 7.2, UP + 36.4, paint('#8f5a3c'), paint('#e6d3a4'), 14); block(x, z, 5.6, 5.6, UP, UP + 36) }
  for (const e of [-1, 1]) { corinthian(adder(q), e * 33.6, 62.4, 1.7, UP + 0.6, UP + 36.4, paint('#8f5a3c'), paint('#e6d3a4'), 14); block(e * 33.6, 62.4, 4, 4, UP, UP + 36) }
  // the gate in the middle, of dark stone, with a black slab in it
  const gz = -13.2
  q.box(0, gz - 0.9, 21, 2, UP, UP + 26, '#c9b994')
  q.box(0, gz + 0.3, 12, 0.6, UP + 7.6, UP + 22, '#a8854f'); q.box(0, gz + 0.62, 10, 0.3, UP + 8.6, UP + 21, '#262a2c')
  for (const e of [-1, 1]) { corinthian(adder(q), e * 8.4, gz + 1.6, 1.05, UP + 7.4, UP + 24, paint('#2f3532'), paint('#d8b76c'), 12); q.box(e * 8.4, gz + 1.4, 3.6, 3.4, UP, UP + 7.4, '#d9cbab') }
  q.box(0, gz + 0.9, 23, 4.4, UP + 24, UP + 26.4, '#cdbd98'); q.box(0, gz + 1.1, 24.4, 5.2, UP + 26.4, UP + 27.3, '#e9dfc8')
  for (let i = 0; i < 12; i++) { const a = (k: number, r: number): Corner => [cos(PI - (k / 12) * PI) * r, UP + 27.3 + sin((k / 12) * PI) * r * 0.42, gz + 3.4]; q.quad(a(i, 12), a(i + 1, 12), a(i + 1, 10.6), a(i, 10.6), '#e9dfc8', true); s.triangles([a(i, 10.6), a(i + 1, 10.6), [0, UP + 27.3, gz + 3.2]], paint('#5a4a3c')) }
  ;['IN CONGRESS', 'JULY 4', '1776'].forEach((t, i) => write(s, t, 1.05, paint('#d8b76c'), (u, v) => [u, UP + 17.4 - i * 2.6 + v, gz + 0.82]))
  block(0, gz, 23, 4.6, UP, UP + 27)
  // the block that the case comes out of, and goes down into
  q.box(CASE[0], CASE[1], 13, 6.4, UP, UP + 1.1, '#cbbd9d'); q.box(CASE[0], CASE[1], 11.4, 5.2, UP + 1.1, UP + 1.5, '#e9dfc8')
  block(CASE[0], CASE[1], 13, 6.4, UP, UP + 3.4)
  // tables of bronze and glass along the wall, for the other pages
  for (const u of [0.1, 0.18, 0.26, 0.74, 0.82, 0.9]) {
    const [p, a] = [round(u, 0, 3.6), PI * (1 + u)]
    const spot = (l: number, d: number, y: number): Corner => [p[0] - sin(a) * l - cos(a) * d, UP + y, p[2] + cos(a) * l - sin(a) * d]
    const [w, hi, lo] = [4.4, 4, 2.9]
    const [a0, b0, c0, d0] = [spot(-w, 1.4, lo), spot(w, 1.4, lo), spot(w, -1.4, hi), spot(-w, -1.4, hi)]
    q.quad(a0, b0, c0, d0, '#8a6a3c', true)
    q.quad(spot(-w + 0.5, 1.1, lo + 0.18), spot(w - 0.5, 1.1, lo + 0.18), spot(w - 0.5, -1.1, hi), spot(-w + 0.5, -1.1, hi), '#f0dcae', true)
    for (let i = 0; i < 5; i++) for (const e of [-1, 1]) { const [k, m] = [0.85 - i * 0.38, lo + 0.26 + (1.1 - (0.85 - i * 0.38)) * 0.41]; q.quad(spot(e * 2 - 1.5, k, m), spot(e * 2 + 1.5, k, m), spot(e * 2 + 1.5, k - 0.1, m + 0.04), spot(e * 2 - 1.5, k - 0.1, m + 0.04), '#9a7850') }
    q.quad(spot(-w, 1.4, 0), spot(w, 1.4, 0), b0, a0, '#a9966f', true); q.quad(spot(-w, -1.4, 0), spot(-w, 1.4, 0), a0, d0, '#a9966f', true); q.quad(spot(w, -1.4, 0), spot(w, 1.4, 0), b0, c0, '#a9966f', true)
    block(p[0], p[2], 6.4, 6.4, UP, UP + 3.6)
  }
  for (const e of [-1, 1]) flag(q, e * 13.6, UP, -8.4, 13)
  // the floor: bands of dark stone, and in every field between them a round one
  const y = UP + 0.06
  const cells: Point[] = []
  for (let i = -2; i <= 2; i++) for (let j = 0; j < 5; j++) { const [x, z] = [i * 14, 58 - j * 13]; if (Math.hypot(x, Math.min(0, z - 22)) < 30) cells.push([x, z]) }
  for (const [x, z] of cells) { q.floor(rect(x - 6, z - 5.4, 12, 10.8), y, '#a58a68'); q.floor(rect(x - 5.2, z - 4.6, 10.4, 9.2), y + 0.02, '#ece1c8'); q.round(x, z, 3.7, y + 0.04, dot(x + z) > 0.5 ? '#b98a62' : '#a8714e', 22) }
  mural(q, 0.075, 0.325, 1)
  mural(q, 0.675, 0.925, 2)
  // the way out to the street
  q.room(at('vestibule'), { wall: '#cdbf9f', foot: '#b7a683', trim: '#e9dfc8', floor: '#cfc09f', ceiling: '#b7a683', dado: 8, bare: [0] })
  q.floor(rect(-6, 68, 12, 30), y, '#8f2f35')
  // light that falls out of nowhere in particular, onto what matters
  q.light(undefined, true)
  for (const u of [0.2, 0.8]) for (const k of [-0.09, 0, 0.09]) { const p = round(u + k, 28.4, 1.4); q.box(p[0], p[2], 1.5, 1, p[1], p[1] + 0.5, '#fff1c4') }
}
/** A flag on a pole that stands in a room, where there is no wind. */
export function flag(q: Stage, x: number, y: number, z: number, high: number) {
  q.drum(x, z, 0.9, y, y + 0.4, '#8a6a3c', 14); q.drum(x, z, 0.12, y, y + high, '#c9a24e', 8); q.ball(x, y + high + 0.25, z, 0.3, '#e8c25c')
  const fold = (i: number, v: number): Corner => { const w = 0.35 + (1 - v) * 1.7; return [x + (i / 9) * w * (0.5 + (1 - v) * 0.5) + 0.1, y + high - 0.6 - (1 - v) * 6.2 - (i / 9) * 1.6 * v, z + (i % 2 ? 0.42 : -0.1)] }
  for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) {
    const [a, b] = [1 - j / 6, 1 - (j + 1) / 6]
    q.quad(fold(i, a), fold(i + 1, a), fold(i + 1, b), fold(i, b), j < 3 && i < 5 ? '#2f4377' : i % 2 ? '#f4ecdc' : '#b8353c')
  }
  q.s.line(...Array.from({ length: 7 }, (_, j) => fold(0, 1 - j / 6))); q.s.line(...Array.from({ length: 7 }, (_, j) => fold(9, 1 - j / 6))); q.s.line(...Array.from({ length: 10 }, (_, i) => fold(i, 0)))
}
/** A painting as wide as a bus is long, bent along with the wall. */
function mural(q: Stage, from: number, to: number, seed: number) {
  const [low, high] = [12, 28]
  const p = (u: number, v: number, off: number) => round(from + (to - from) * u, low + (high - low) * v, 0.5 + off)
  /** A shape of any outline, cut into upright strips so that it bends. */
  const shape = (pts: Point[], c: string, off: number, inked = true) => {
    const mid: Point = [pts.reduce((a, b) => a + b[0], 0) / pts.length, pts.reduce((a, b) => a + b[1], 0) / pts.length]
    pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; q.s.triangles([p(...a, off), p(...b, off), p(...mid, off)], paint(c)) })
    if (inked) q.s.line(...[...pts, pts[0]].map((a) => p(...a, off + 0.02)))
  }
  const strip = (v0: (u: number) => number, v1: (u: number) => number, c: string, off: number, line = true) => { const n = 18; for (let i = 0; i < n; i++) { const [a, b] = [i / n, (i + 1) / n]; q.quad(p(a, v0(a), off), p(b, v0(b), off), p(b, v1(b), off), p(a, v1(a), off), c); if (line) q.s.line(p(a, v1(a), off + 0.02), p(b, v1(b), off + 0.02)) } }
  // a deep frame
  strip(() => -0.07, () => 1.07, '#7a5a34', 0.1); strip(() => -0.045, () => 1.045, '#d8b76c', 0.16); strip(() => 0, () => 1, '#e9d9a8', 0.2)
  for (const u of [0, 1]) for (const v of [-0.07]) q.s.line(p(u, v, 0.2), p(u, 1.07, 0.2))
  strip(() => 0.5, (u) => 0.72 + 0.08 * sin(u * 9 + seed), '#f2cf95', 0.22, false)
  strip(() => 0.3, (u) => 0.5 + 0.06 * sin(u * 7 + seed * 2), '#8fa07a', 0.24); strip(() => 0.24, (u) => 0.4 + 0.04 * sin(u * 11 + seed), '#6f8a5c', 0.26); strip(() => 0, () => 0.27, '#b9975f', 0.28)
  // clouds, a tree at one side and a temple at the other
  for (let i = 0; i < 4; i++) { const [u, v] = [0.2 + i * 0.2, 0.84 + 0.05 * sin(i * 2 + seed)]; shape(Array.from({ length: 12 }, (_, k): Point => { const a = (k / 12) * PI * 2; return [u + cos(a) * (0.06 + 0.012 * (k % 3)), v + sin(a) * (0.04 + 0.02 * (k % 2))] }), '#fbf0d2', 0.24, false) }
  const side = seed === 1 ? 0.06 : 0.94
  shape([[side - 0.016, 0.2], [side + 0.016, 0.2], [side + 0.008, 0.9], [side - 0.008, 0.9]], '#5a4030', 0.3)
  for (let i = 0; i < 6; i++) shape(Array.from({ length: 10 }, (_, k): Point => { const a = (k / 10) * PI * 2; const r = 0.05 + 0.012 * (k % 2); return [Math.max(0.005, Math.min(0.995, side + (i % 3 - 1) * 0.06 + cos(a) * r)), Math.min(0.995, 0.8 + (i > 2 ? 0.1 : 0) + sin(a) * r * 1.6)] }), i % 2 ? '#5d7a48' : '#4c6a40', 0.32 + i * 0.01)
  const hall = 1 - side
  for (let i = 0; i < 5; i++) shape([[hall - 0.1 + i * 0.045, 0.3], [hall - 0.085 + i * 0.045, 0.3], [hall - 0.087 + i * 0.045, 0.7], [hall - 0.098 + i * 0.045, 0.7]].map(([a, b]): Point => [Math.max(0.01, Math.min(0.99, a)), b]), '#efe2c0', 0.3)
  // and all of them, in two rows, with one in the middle who holds out a paper
  const coats = ['#8f3f34', '#3f5a86', '#b98a3e', '#5c6f4c', '#6a4a6c', '#caa06a', '#3f4a52', '#a8603f']
  for (const back of [1, 0]) for (let i = 0; i < 11 - back; i++) {
    const u = 0.13 + (i + back * 0.5) * 0.074 + 0.012 * sin(i * 5 + seed)
    const [v, h, off] = [back ? 0.2 : 0.09 + 0.03 * dot(i + seed), 0.5 + 0.05 * dot(i * 3 + seed), back ? 0.36 : 0.42]
    const mine = i === 5 && !back
    const c = mine ? '#d8b76c' : coats[(i * 3 + seed + back * 2) % 8]
    const w = 0.024
    for (const e of [-1, 1]) shape([[u + e * 0.4 * w - 0.007, v], [u + e * 0.4 * w + 0.007, v], [u + e * 0.35 * w + 0.008, v + h * 0.4], [u + e * 0.35 * w - 0.008, v + h * 0.4]], '#efe2c8', off)
    shape([[u - w * 1.1, v + h * 0.28], [u + w * 1.1, v + h * 0.28], [u + w * 0.75, v + h * 0.55], [u + w, v + h * 0.8], [u + w * 0.4, v + h * 0.86], [u - w * 0.4, v + h * 0.86], [u - w, v + h * 0.8], [u - w * 0.75, v + h * 0.55]], c, off + 0.02)
    shape([[u - w * 0.3, v + h * 0.4], [u + w * 0.3, v + h * 0.4], [u + w * 0.34, v + h * 0.84], [u - w * 0.34, v + h * 0.84]], '#f3e8cf', off + 0.03, false)
    const way = mine ? 1 : sign(0.5 - u) * (dot(i * 7 + seed) > 0.4 ? 1 : 0)
    if (way) shape([[u + way * w * 0.7, v + h * 0.78], [u + way * w * 2.5, v + h * 0.6], [u + way * w * 2.4, v + h * 0.54], [u + way * w * 0.6, v + h * 0.64]], c, off + 0.04)
    if (mine) shape([[u + w * 2.2, v + h * 0.5], [u + w * 3.6, v + h * 0.56], [u + w * 3.5, v + h * 0.76], [u + w * 2.1, v + h * 0.7]], '#fffbe9', off + 0.05)
    const [hu, hv] = [u, v + h * 0.94]
    shape(Array.from({ length: 9 }, (_, k): Point => [hu + cos((k / 9) * PI * 2) * 0.0145, hv + 0.012 + sin((k / 9) * PI * 2) * 0.058]), '#e9e2d4', off + 0.04)
    shape(Array.from({ length: 8 }, (_, k): Point => [hu + sign(0.5 - u) * 0.003 + cos((k / 8) * PI * 2) * 0.0095, hv - 0.008 + sin((k / 8) * PI * 2) * 0.04]), ['#e0b08a', '#c98f6a', '#8a5a40', '#eec4a0'][(i + seed) % 4], off + 0.06)
  }
}
function gala(q: Stage, block: Blocker) {
  const { s } = q
  q.light(PARTY)
  q.room(at('arch'), { wall: '#cdbf9f', trim: '#e9dfc8', floor: '#b98a62', ceiling: '#b7a683', bare: [1, 3], dado: 2 })
  q.room(at('gala'), { wall: '#7f9c96', foot: '#e3d8c0', trim: '#f3ead6', floor: '#b57f52', ceiling: '#efe6d2', upper: '#8fada6' })
  // boards in a zigzag, long windows with curtains, and a chandelier that is mostly drops
  for (let i = 0; i < 29; i++) for (let j = 0; j < 8; j++) { const [x, z] = [46 + i * 2, 24.7 + j * 5.2]; const e = i % 2 ? 1 : -1; s.triangles([[x, UP + 0.05, z - e], [x + 2, UP + 0.05, z + e], [x + 2, UP + 0.05, z + e + 2.4], [x, UP + 0.05, z - e], [x + 2, UP + 0.05, z + e + 2.4], [x, UP + 0.05, z - e + 2.4]], paint(j % 2 ? '#a66f45' : '#c18f60')) }
  for (let i = 0; i < 3; i++) { const z = 30 + i * 14; q.box(103.8, z, 0.5, 6.4, UP + 3.6, UP + 16.6, '#f3ead6'); q.box(103.5, z, 0.4, 5.2, UP + 4.2, UP + 16, '#232c52'); for (const k of [-1, 0, 1]) q.box(103.3, z + k * 1.7, 0.2, 0.2, UP + 4.2, UP + 16, '#f3ead6'); q.box(103.3, z, 0.2, 5.2, UP + 10, UP + 10.2, '#f3ead6'); for (const e of [-1, 1]) for (let k = 0; k < 4; k++) q.drum(103, z + e * (3.1 + k * 0.5), 0.36, UP + 0.2, UP + 17.4, k % 2 ? '#8f2f35' : '#a83c40', 7); q.box(103, z, 0.8, 9.4, UP + 16.8, UP + 18.2, '#a83c40') }
  for (const [x, z] of [[62, 44], [88, 44]]) { q.light(undefined, true); q.drum(x, z, 0.12, UP + 15, UP + 20, '#c9a24e', 6); for (const [r, y, m] of [[2.6, 13.6, 12], [1.7, 15, 9]] as const) for (let i = 0; i < m; i++) { const a = (i / m) * PI * 2; q.ball(x + cos(a) * r, UP + y, z + sin(a) * r, 0.24, '#fff3c0', [1, 1.6, 1]); s.line([x + cos(a) * r, UP + y - 0.3, z + sin(a) * r], [x, UP + 12, z]) } q.drum(x, z, 2.6, UP + 13.1, UP + 13.3, '#c9a24e', 18); q.light(PARTY) }
  // a long table with too much on it, and small high ones
  q.box(75, 63.4, 26, 3.6, UP, UP + 2.9, '#f6efdf'); q.box(75, 63.4, 26.6, 4.2, UP + 2.9, UP + 3.1, '#fffaf0'); block(75, 63.4, 26.6, 4.2, UP, UP + 3.1)
  for (let i = 0; i < 12; i++) { const x = 64 + i * 2; if (i % 3 === 0) for (let k = 0; k < 6; k++) q.drum(x + (k % 3) * 0.45, 63 + Math.floor(k / 3) * 0.5, 0.14, UP + 3.1, UP + 3.9, '#ffe08a', 6, 0.18); else if (i % 3 === 1) { q.drum(x, 63.2, 0.9, UP + 3.1, UP + 3.2, '#c4ccd2', 14); for (let k = 0; k < 7; k++) q.ball(x + cos(k * 0.9) * 0.55, UP + 3.35, 63.2 + sin(k * 0.9) * 0.55, 0.2, ['#c9542f', '#6f9a4a', '#e8c25c'][k % 3]) } else { q.drum(x, 63.2, 0.7, UP + 3.1, UP + 4, '#f3ead6', 12, 0.5); q.ball(x, UP + 4.1, 63.2, 0.36, '#c0567a') } }
  for (const [x, z] of [[54, 56], [70, 34], [94, 36], [92, 55]]) { q.drum(x, z, 1.5, UP + 3.5, UP + 3.7, '#fffaf0', 18); q.drum(x, z, 1.4, UP + 1.6, UP + 3.5, '#f6efdf', 14, 1.5); q.drum(x, z, 0.5, UP, UP + 1.6, '#f6efdf', 8, 1.4); q.drum(x + 0.5, z, 0.14, UP + 3.7, UP + 4.4, '#ffe08a', 6); block(x, z, 2.4, 2.4, UP, UP + 3.6) }
  // the ones who play, on a low stage, have left their chairs for a moment
  q.box(52, 28, 9, 9, UP, UP + 0.9, '#8a5a3a'); block(52, 28, 9, 9, UP, UP + 0.9)
  for (let i = 0; i < 3; i++) { const [x, z] = [49.6 + i * 2.4, 27 + (i % 2) * 2]; q.box(x, z, 1.4, 1.4, UP + 2.2, UP + 2.4, '#5d3f30'); q.box(x, z - 0.6, 1.4, 0.16, UP + 2.4, UP + 4, '#5d3f30'); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) q.box(x + a * 0.6, z + b * 0.6, 0.14, 0.14, UP + 0.9, UP + 2.2, '#3f2c24') }
  q.ball(52, UP + 2.6, 30.4, 0.9, '#b5672f', [0.8, 1.3, 0.35]); q.ball(52, UP + 4, 30.4, 0.66, '#b5672f', [0.8, 1, 0.4]); q.box(52, 30.4, 0.2, 0.2, UP + 4.2, UP + 6.8, '#3f2c24')
  // pictures of people who paid for this
  for (const [x, c] of [[52, '#7a5a34'], [74, '#7a5a34'], [84, '#7a5a34'], [96, '#7a5a34']] as const) { q.box(x, 22.3, 5.4, 0.5, UP + 5, UP + 11.6, c); q.box(x, 22.6, 4.4, 0.3, UP + 5.5, UP + 11.1, '#4c5a48'); q.ball(x, UP + 9.2, 22.8, 0.8, '#e0b08a', [0.8, 1, 0.2]); q.ball(x, UP + 6.9, 22.8, 1.6, ['#2f3a5c', '#6a3a3c', '#3f3a38', '#5c6f4c'][x % 4], [1, 0.9, 0.12]) }
  label(q, 'STAFF ONLY', 63, UP + 9.6, 22.4)
}
const label = (q: Stage, text: string, x: number, y: number, z: number, c = '#8f2f35') => { q.box(x, z, text.length * 0.62 + 0.8, 0.12, y, y + 1, c); write(q.s, text, 0.6, paint('#fff6e2'), (u, v) => [x + u, y + 0.5 + v, z + 0.09]) }
/** What guests don't get to see. */
function behind(q: Stage, block: Blocker) {
  const { s } = q
  const [plain, foot] = ['#cfd4c6', '#8fa39a']
  q.light(BACK)
  for (const id of ['servicedoor', 'kitchendoor', 'labdoor', 'shopdoor']) q.room(at(id), { wall: plain, trim: '#8a9490', floor: '#9aa39a', ceiling: plain, bare: [0, 2], dado: 3 })
  for (const id of ['service', 'corridor']) {
    const r = at(id)
    q.room(r, { wall: plain, foot, trim: '#7a8784', floor: '#a9ada2', ceiling: '#dfe3d8', dado: 3.6 })
    const [x0, x1] = [r.outline[0][0], r.outline[1][0]]
    q.tiles(r.outline, r.y + 0.06, 2, (i, j) => ((i + j) % 2 ? '#b8bcb0' : '#a3a89d'))
    // pipes under the ceiling, and lamps in cages
    for (const [z, c, k] of [[9, '#c0563f', 0.3], [9.8, '#8a9490', 0.4], [17, '#c9a24e', 0.24]] as const) s.add(new T.CylinderGeometry(k, k, x1 - x0, 8).rotateZ(PI / 2).translate((x0 + x1) / 2, r.y + r.high - 0.9, z), paint(c), 40)
    q.light(undefined, true)
    for (let x = x0 + 8; x < x1; x += 16) { q.box(x, 13, 4, 0.8, r.y + r.high - 0.5, r.y + r.high - 0.2, '#fbfff0'); q.floor(rect(x - 4, 10, 8, 6), r.y + 0.08, '#d8dccc', false) }
    q.light(BACK)
  }
  const low = at('corridor').y
  // carts, crates, and a bucket for the leak that they have had since 1952
  for (const [x, z, c] of [[-40, 16, '#b58a5a'], [-34, 16.4, '#a67c4e'], [30, 9.6, '#8f9aa0']] as const) { q.box(x, z, 4.4, 2.6, low, low + 3, c); q.box(x, z, 4.6, 0.3, low + 1.2, low + 1.5, '#7a5a34'); block(x, z, 4.4, 2.6, low, low + 3) }
  q.drum(-70, 10, 0.8, low, low + 1.2, '#6f8aa8', 12, 1)
  for (const [t, x, z] of [['LAB', 0, 8.1], ['LIFT', 98, 8.1]] as const) label(q, t, x, low + 9.2, z, '#2f5f58')
  for (const [t, x] of [['CATERING', 63], ['GIFT SHOP', -100.5]] as const) { q.box(x, 17.9, t.length * 0.62 + 0.8, 0.12, low + 9.2, low + 10.2, '#2f5f58'); write(s, t, 0.6, paint('#fff6e2'), (u, v) => [x - u, low + 9.7 + v, 17.8]) }
  // the two cabins, which are the same
  for (const id of ['cabin above', 'cabin below']) { const r = at(id); q.room(r, { wall: '#9aa7ad', foot: '#7f8c92', trim: '#c4ccd2', floor: '#5d666c', ceiling: '#e8ecea', dado: 3 }); q.light(undefined, true); q.box(LIFT.x, LIFT.z, 4, 4, r.y + 8.8, r.y + 8.95, '#fffbe6'); q.light(BACK) }
  // ---------- the lab: a cool room under the case
  const lab = at('lab')
  q.light({ lit: '#e8f6ff', shade: '#8fa6bc' })
  q.room(lab, { wall: '#e3e9ea', foot: '#7fa3ac', trim: '#b9c6ca', floor: '#8c9ba2', ceiling: '#d5dfe2', dado: 3.6 })
  q.tiles(lab.outline, low + 0.06, 3, (i, j) => ((i + j) % 2 ? '#9babb1' : '#8c9ba2'))
  q.floor(rect(CASE[0] - 7, CASE[1] - 4, 14, 8), low + 0.09, '#e8b83c'); q.floor(rect(CASE[0] - 6.4, CASE[1] - 3.4, 12.8, 6.8), low + 0.1, '#5d666c')
  // the hole that it comes down through, with a lid
  q.box(CASE[0], CASE[1], 9.6, 6, low + 15.6, low + 15.9, '#4c565c'); q.box(CASE[0], CASE[1], 8.4, 4.8, low + 15.5, low + 15.62, '#232a30')
  for (const e of [-1, 1]) q.drum(CASE[0] + e * 5.8, CASE[1] - 3.4, 0.3, low, low + 16, '#c4ccd2', 10)
  for (const [x, z, w, d] of [[-22, -24, 14, 5], [22, -24, 14, 5], [-24, -4, 5, 12]]) { q.box(x, z, w, d, low, low + 2.9, '#c9d3d6'); q.box(x, z, w + 0.5, d + 0.5, low + 2.9, low + 3.1, '#f4f8f8'); block(x, z, w + 0.5, d + 0.5, low, low + 3.1) }
  // sheets under glass, brushes, a lamp on an arm and something under a microscope
  for (let i = 0; i < 4; i++) { q.box(-27 + i * 3.4, -24, 2.4, 3, low + 3.1, low + 3.16, '#efdcb0'); for (let k = 0; k < 5; k++) q.box(-27 + i * 3.4, -25 + k * 0.45, 1.7, 0.08, low + 3.16, low + 3.19, '#9a7850') }
  q.box(18, -24, 1.6, 2, low + 3.1, low + 3.4, '#39424c'); q.drum(18, -24.6, 0.3, low + 3.4, low + 5.4, '#39424c', 8); s.add(new T.CylinderGeometry(0.24, 0.3, 1.6, 10).rotateX(0.5).translate(18, low + 5.2, -23.9), paint('#c4ccd2'), 40)
  for (let i = 0; i < 5; i++) { q.drum(23 + i * 0.9, -25, 0.32, low + 3.1, low + 3.9, ['#c9542f', '#3f7fd0', '#e8c25c', '#6f9a4a', '#f4f8f8'][i], 10) }
  // drawers all along the back, thousands of them
  for (let i = 0; i < 18; i++) for (let j = 0; j < 7; j++) { const x = -27.6 + i * 3.25; q.box(x, -33.2, 3, 1.4, low + 0.8 + j * 1.6, low + 2.3 + j * 1.6, (i * 5 + j * 3) % 7 ? '#7fa3ac' : '#8fb3ba'); q.box(x, -32.4, 0.9, 0.2, low + 1.4 + j * 1.6, low + 1.6 + j * 1.6, '#e8ecea') }
  block(0, -33.2, 60, 1.6, low, low + 13)
  ;['55 DEGREES', 'DO NOT BREATHE ON IT'].forEach((t, i) => write(s, t, 1, paint('#4f6f78'), (u, v) => [u, low + 14.6 - i * 1.6 + v, -33.9]))
  // ---------- the kitchen, in the middle of a long evening
  const kitchen = at('kitchen')
  q.light(WARM)
  q.room(kitchen, { wall: '#f1ead9', foot: '#d8e0dc', trim: '#b7c0bc', floor: '#c9bfae', ceiling: '#f6f1e4', dado: 5 })
  q.tiles(kitchen.outline, low + 0.06, 2, (i, j) => ((i + j) % 2 ? '#d98f6a' : '#f1e6d2'))
  for (const [x, z, w, d] of [[65, 40, 20, 4.6], [47, 40, 4.6, 26], [83.4, 40, 4.4, 26]]) { q.box(x, z, w, d, low, low + 2.9, '#c4ccd2'); q.box(x, z, w + 0.4, d + 0.4, low + 2.9, low + 3.1, '#e8ecea'); block(x, z, w + 0.4, d + 0.4, low, low + 3.1) }
  for (let i = 0; i < 4; i++) { const z = 31 + i * 4.4; q.drum(83.4, z, 1.1, low + 3.1, low + 3.2, '#39424c', 16); if (i % 2) { q.drum(83.4, z, 1, low + 3.2, low + 5, '#9aa7ad', 16); q.drum(83.4, z, 1.1, low + 5, low + 5.2, '#c4ccd2', 16) } }
  q.box(83, 40, 5, 20, low + 7.4, low + 9.4, '#b9c4c8'); q.box(83, 40, 3.4, 16, low + 9.4, low + 11, '#a7b3b8')
  for (let i = 0; i < 4; i++) { const x = 60 + i * 2.2; q.drum(x, 40.6, 0.85, low + 3.1, low + 3.2, '#ffffff', 14); q.ball(x, low + 3.35, 40.6, 0.3, ['#c9542f', '#6f9a4a', '#e8c25c'][i % 3]) }
  for (let i = 0; i < 7; i++) { const x = 56 + i * 3; q.drum(x, 40, 0.05, low + 8.4, low + 9.6, '#39424c', 4); s.add(new T.CylinderGeometry(0.7, 0.7, 0.4, 14).rotateX(PI / 2).translate(x, low + 7.8, 40), paint(i % 2 ? '#b5643a' : '#9aa7ad'), 40) }
  q.box(65, 40, 22, 0.3, low + 9.5, low + 9.8, '#7a8784')
}
function shop(q: Stage, block: Blocker) {
  const { s } = q
  const r = at('shop')
  const low = r.y
  q.light(WARM)
  q.room(r, { wall: '#d7e0cf', foot: '#8a5a3a', trim: '#6b4632', floor: '#b98a5c', ceiling: '#f4eedd', dado: 3 })
  q.room(at('way out'), { wall: '#d7e0cf', trim: '#6b4632', floor: '#8f7a5c', ceiling: '#f4eedd', bare: [0, 2] })
  for (let i = 0; i < 27; i++) q.box(-145 + i * 2, 64, 0.05, 60, low + 0.05, low + 0.07, '#9a6f46')
  // shelves along the walls, full of things that nobody needs before they see them
  const shelf = (x: number, z: number, w: number, deep: number, side: number, seed: number) => {
    const long = side ? deep : w
    q.box(x, z, w, deep, low, low + 7.6, '#7a5038'); block(x, z, w, deep, low, low + 7.6)
    for (const face of z > 40 && !side ? [1, -1] : [1]) for (let j = 0; j < 4; j++) for (let i = 0; i < long / 1.1 - 1; i++) {
      const l = -long / 2 + 0.9 + i * 1.1
      const [px, pz] = side ? [x + side * (w / 2 + 0.2), z + l] : [x + l, z + face * (deep / 2 + 0.2)]
      const y = low + 0.6 + j * 1.8
      const k = dot(i * 3 + j * 7 + seed)
      const c = ['#c9542f', '#3f7fd0', '#e8c25c', '#f3e8cf', '#4f8f6a', '#8f2f35'][Math.floor(k * 6)]
      if (j === 1) s.add(new T.CylinderGeometry(0.2, 0.2, 1.3, 8).translate(px, y + 0.65, pz), paint('#efdcb0'), 40)
      else if (j === 2) { q.drum(px, pz, 0.34, y, y + 0.8, c, 10) } else q.box(px, pz, side ? 0.3 : 0.85, side ? 0.85 : 0.3, y, y + 0.9 + k * 0.4, c)
    }
    for (let j = 0; j < 5; j++) q.box(x + side * 0.4, z, w + 0.5, deep + (side ? 0.5 : 1.2), low + 0.3 + j * 1.8, low + 0.45 + j * 1.8, '#5d3c2b')
  }
  shelf(-145, 64, 1.6, 50, 1, 1); shelf(-93, 58, 1.6, 40, -1, 2); shelf(-128, 35, 26, 1.6, 0, 3)
  shelf(-119, 52, 14, 2, 0, 4); shelf(-119, 66, 14, 2, 0, 5)
  // the counter, next to the door, since that is how it is done
  q.box(-106, 84, 9, 3.4, low, low + 3.3, '#7a5038'); q.box(-106, 84, 9.6, 4, low + 3.3, low + 3.5, '#d9b27a'); block(-106, 84, 9.6, 4, low, low + 3.5)
  q.box(-103.6, 84.2, 1.8, 1.6, low + 3.5, low + 4.6, '#3a4660'); q.box(-103.6, 83.7, 1.4, 0.3, low + 4.6, low + 5.4, '#8fe0c0')
  q.drum(-108.6, 84, 0.9, low + 3.5, low + 5.6, '#c4ccd2', 12); for (let i = 0; i < 7; i++) s.add(new T.CylinderGeometry(0.16, 0.16, 2.4, 7).rotateZ((i - 3) * 0.09).translate(-108.6 + (i - 3) * 0.2, low + 6.2, 84 + (i % 2) * 0.3), paint('#efdcb0'), 40)
  write(s, 'EVERYTHING HERE IS A COPY', 1.3, paint('#6b4632'), (u, v) => [-119 - u, low + 11 + v, 93.8])
  q.light(undefined, true)
  for (const [x, z] of [[-130, 46], [-108, 46], [-130, 74], [-108, 74]]) { q.drum(x, z, 1.4, low + 10.4, low + 11.2, '#fff3c8', 14, 0.6); s.line([x, low + 11.2, z], [x, low + 13, z]) }
}
