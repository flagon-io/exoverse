/**
 * Inside the red castle: a great hall under dust sheets, and far below it head office, where a whole floor works on a gate that is older than all of
 * them. The plan is in rules/places/sites.ts. Nothing of this is what is really in there.
 */
import * as T from 'three'
import { rect } from '@/rules/home/house'
import { CAGE, CASTLE, DEEP, GATE, SHEETS, TILDAS } from '@/rules/places/sites'
import type { Bare } from '@/rules/play/walk'
import { write } from '@/engine/paint/letters'
import type { Corner } from '@/engine/paint/solid'
import { type Mood, paint, Stage } from './set'

const { cos, sin, PI } = Math
const at = (id: string) => CASTLE.find((r) => r.id === id)!
const DUSK: Mood = { lit: '#ffeacb', shade: '#a98a92' }
const OFFICE: Mood = { lit: '#f6fbef', shade: '#a8b3a8' }
const CUPBOARD: Mood = { lit: '#d9c9b4', shade: '#7d6a78' }
const OLD: Mood = { lit: '#dfe6ff', shade: '#767aa6' }
type Blocker = (x: number, z: number, w: number, d: number, low: number, high: number) => void
const dot = (n: number) => { const v = sin(n * 12.9898) * 43758.5453; return v - Math.floor(v) }

export function castleIn(): { stage: Stage; solids: Bare[] } {
  const q = new Stage()
  const solids: Bare[] = []
  const block: Blocker = (x, z, w, d, low, high) => void solids.push({ kind: 'wall', outline: rect(x - w / 2, z - d / 2, w, d), low, high })
  hall(q, block)
  below(q, block)
  works(q, block)
  cellar(q, block)
  sills(q, block)
  return { stage: q, solids }
}
/** How thick a wall is where one walks through it: what is under one's feet there, over one's head, and on both sides. */
function sills(q: Stage, block: Blocker) {
  const through = (x0: number, x1: number, z0: number, z1: number, y: number, top: number, c: string) => {
    // the rooms have a floor of their own, and between two of them there is none
    block((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 + 0.4, z1 - z0 + 0.4, y - 1, y)
    q.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y - 0.3, y + 0.05, c); q.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y + top, y + top + 0.3, c)
    for (const e of [0, 1]) { if (x1 - x0 < z1 - z0) q.box((x0 + x1) / 2, e ? z1 + 0.1 : z0 - 0.1, x1 - x0, 0.2, y, y + top, c); else q.box(e ? x1 + 0.1 : x0 - 0.1, (z0 + z1) / 2, 0.2, z1 - z0, y, y + top, c) }
  }
  const up = at('hall').y
  q.light(DUSK); through(-10, -1, 16, 17, up, 12, '#8a473d'); through(-10, -1, 53, 54, up, 12, '#8a473d'); through(60, 61, -13, -5, up, 8.6, '#8f9aa0')
  q.light(OFFICE); through(60, 61, -13, -5, DEEP, 8.6, '#8f9aa0'); through(-1, 0, -13, -5, DEEP, 8.4, '#6f8079'); through(-63, -62, -13, -5, DEEP, 8.4, '#6f8079'); through(9, 15, -4, -3, DEEP, 7.6, '#6f8079')
}
/** A board with letters. way: 1 if it looks to the front, -1 if it looks to the back. */
const sign = (q: Stage, text: string, x: number, y: number, z: number, way: 1 | -1, size = 0.7, c = '#f4ecdc', ink = '#b3322a') => { q.box(x, z, text.length * size * 1.02 + 1, 0.14, y - size * 0.9, y + size * 0.9, c); write(q.s, text, size, paint(ink), (u, v) => [x + u * way, y + v, z + 0.1 * way]) }
/** The same on a wall that looks to the right, or to the left. */
const plate = (q: Stage, text: string, x: number, y: number, z: number, way: 1 | -1, size = 0.7, c = '#2f5f58', ink = '#fff6e2') => { q.box(x, z, 0.14, text.length * size * 1.02 + 1, y - size * 0.9, y + size * 0.9, c); write(q.s, text, size, paint(ink), (u, v) => [x + 0.1 * way, y + v, z - u * way]) }

/** A sheet over something: it falls in folds, and ends a little over the floor. */
function draped(q: Stage, x: number, z: number, y: number, rings: [r: number, high: number][], wide: number, c: string) {
  const N = 18
  const ring = ([r, h]: [number, number], i: number): Corner[] => Array.from({ length: N }, (_, j): Corner => { const a = (j / N) * PI * 2; const f = r * (1 + (j % 2 ? 0.09 : -0.07) * (1 - i / rings.length)); return [x + cos(a) * f * wide, y + h, z + sin(a) * f] })
  const all = rings.map(ring)
  for (let i = 0; i + 1 < all.length; i++) for (let j = 0; j < N; j++) { const n = (j + 1) % N; q.quad(all[i][j], all[i][n], all[i + 1][n], all[i + 1][j], j % 2 && !i ? '#ddd3c2' : c); if (!i && j % 2) q.s.line(all[i][j], all[i + 1][j]) }
  const top = all[all.length - 1]
  q.s.flat(top.map((p): [number, number] => [p[0], p[2]]), () => top[0][1], paint(c))
  q.s.line(...all[0], all[0][0]); q.s.line(...top, top[0])
}
function hall(q: Stage, block: Blocker) {
  const { s } = q
  const r = at('hall')
  const y = r.y
  q.light(DUSK)
  q.room(at('entry'), { wall: '#d3b596', foot: '#9c5548', trim: '#8a473d', floor: '#a8745c', ceiling: '#d8c3a5', dado: 4 })
  q.room(r, { wall: '#dcc19c', foot: '#a65c4d', trim: '#8f4a3f', floor: '#b98a66', ceiling: '#c9ad8c', upper: '#cfae88', dado: 5 })
  q.tiles(r.outline, y + 0.06, 4, (i, j) => ((i + j) % 2 ? '#c79a74' : '#9c5f4e'))
  // two rows of columns that carry arches, as if this were a church for umbrellas
  const X = Array.from({ length: 8 }, (_, i) => -59 + i * 16)
  for (const z of [-20, 2]) {
    for (const x of X) {
      q.box(x, z, 3.6, 3.6, y, y + 1.4, '#8f4a3f'); q.drum(x, z, 1.3, y + 1.4, y + 13, '#d8bd99', 14, 1.15); q.drum(x, z, 1.5, y + 13, y + 14.6, '#efdcb8', 10, 2.2); q.box(x, z, 4, 4, y + 14.6, y + 15.4, '#efdcb8')
      block(x, z, 3.4, 3.4, y, y + 15)
    }
    for (let i = 0; i + 1 < X.length; i++) {
      const [mid, half] = [(X[i] + X[i + 1]) / 2, 6.2]
      for (const d of [-1, 1]) {
        const p = (j: number): Corner => [mid - cos((j / 10) * PI) * half, y + 15.4 + sin((j / 10) * PI) * half, z + d]
        for (let j = 0; j < 10; j++) { const [a, b] = [p(j), p(j + 1)]; q.quad(a, b, [b[0], y + 24, b[2]], [a[0], y + 24, a[2]], '#e3c9a2'); s.line(a, b) }
        for (const e of [-1, 1]) q.quad([mid + e * half, y + 15.4, z + d], [mid + e * 8, y + 15.4, z + d], [mid + e * 8, y + 24, z + d], [mid + e * half, y + 24, z + d], '#e3c9a2')
      }
      for (let j = 0; j < 10; j++) { const p = (i: number, d: number): Corner => [mid - cos((i / 10) * PI) * half, y + 15.4 + sin((i / 10) * PI) * half, z + d]; q.quad(p(j, -1), p(j + 1, -1), p(j + 1, 1), p(j, 1), '#a65c4d') }
    }
    q.box(-3, z, 124, 2.4, y + 24, y + 25, '#8f4a3f')
  }
  // tall windows at the back, with boards over two of them, and evening in the others
  q.light(undefined, true)
  for (let i = 0; i < 7; i++) { const x = -51 + i * 16; if (i === 2 || i === 5) { q.box(x, -33.8, 6, 0.3, y + 7, y + 21, '#c9a878'); for (let j = 1; j < 5; j++) s.line([x - 3, y + 7 + j * 2.8, -33.6], [x + 3, y + 7 + j * 2.8, -33.6]) } else { q.box(x, -33.8, 6, 0.3, y + 7, y + 21, '#6a3a34'); for (const e of [-1, 1]) for (let j = 0; j < 4; j++) q.box(x + e * 1.35, -33.5, 2.3, 0.1, y + 7.6 + j * 3.3, y + 10.5 + j * 3.3, ['#ffb07a', '#f59a80', '#c98aa0', '#8f86b8'][j]) } }
  q.light(DUSK)
  // what is being renovated, under sheets
  const SHAPES: Record<string, [[number, number][], number]> = {
    step: [[[2.4, 0.3], [2.1, 1.6], [0.9, 1.9]], 1.3], touch: [[[2, 0.3], [1.7, 4], [1.5, 6.4], [0.5, 7.6]], 1], large: [[[3.4, 0.4], [3.1, 6], [2.6, 9.4], [0.7, 10.6]], 1.5],
    larger: [[[3.6, 0.4], [3.2, 7], [2.2, 12], [0.5, 15]], 1.5], back: [[[2, 0.3], [1.7, 2.4], [1.2, 3], [1, 4.6], [0.4, 5]], 1],
  }
  for (const o of SHEETS) {
    if (!(o.id in SHAPES)) continue
    const [rings, wide] = SHAPES[o.id]
    draped(q, o.x, o.z, y, rings, wide, '#f1e9da')
    block(o.x, o.z, rings[0][0] * 2 * wide, rings[0][0] * 2, y, y + 5)
    const way = o.z > 0 ? -1 : 1
    const z = o.z + way * (rings[0][0] + 0.5)
    q.box(o.x, z, 0.2, 0.2, y, y + 3.4, '#8a6a4a'); sign(q, o.board, o.x, y + 3.9, z + way * 0.14, way)
  }
  // poles and planks, a ladder, pots, and the one lamp that is on
  for (const x of [38, 52]) for (const z of [-32, -25]) q.box(x, z, 0.3, 0.3, y, y + 20, '#8a919c')
  for (const h of [8, 16]) { q.box(45, -28.5, 15, 7, y + h, y + h + 0.3, '#c9a878'); for (const z of [-32, -25]) q.box(45, z, 14, 0.2, y + h + 3, y + h + 3.2, '#8a919c') }
  for (const e of [-1, 1]) q.box(36.4, -28.5 + e, 0.2, 0.2, y, y + 12, '#b98a5a'); for (let i = 0; i < 8; i++) q.box(36.4, -28.5, 0.16, 2, y + 1.2 + i * 1.4, y + 1.4 + i * 1.4, '#b98a5a')
  block(45, -28.5, 15, 7.4, y, y + 8.3)
  for (const [x, z, c] of [[52, -3, '#b3322a'], [53.6, -2.2, '#f4ecdc'], [54, -4, '#3f7fd0']] as const) { q.drum(x, z, 0.6, y, y + 1.1, '#b9c0c8', 12); q.round(x, z, 0.5, y + 1.12, c, 12) }
  for (const a of [0, 2.1, 4.2]) s.line([48 + cos(a) * 1.4, y, -15 + sin(a) * 1.4], [48, y + 5.6, -15])
  q.drum(48, -15, 0.16, y + 1, y + 6, '#39424c', 6); q.light(undefined, true); q.box(48.3, -14.7, 1.6, 1.6, y + 5.8, y + 7, '#fff3c0'); q.round(50, -12, 7, y + 0.09, '#dcae82', 24, false); q.light(DUSK)
  q.light(OFFICE)
  q.room(at('cabin above'), { wall: '#9aa7ad', foot: '#7f8c92', trim: '#c4ccd2', floor: '#5d666c', ceiling: '#e8ecea', dado: 3 })
  q.light(undefined, true); q.box(CAGE.x, CAGE.z, 4, 4, y + 8.8, y + 8.95, '#fffbe6')
}
/** The corridor, the lift again, and the closet. */
function below(q: Stage, block: Blocker) {
  const { s } = q
  const y = DEEP
  q.light(OFFICE)
  q.room(at('cabin below'), { wall: '#9aa7ad', foot: '#7f8c92', trim: '#c4ccd2', floor: '#5d666c', ceiling: '#e8ecea', dado: 3 })
  const r = at('corridor')
  q.room(r, { wall: '#d5d8c8', foot: '#7f9a8f', trim: '#6f8079', floor: '#a9ada2', ceiling: '#e2e5d9', dado: 3.6 })
  // the third tile from the left is the one that squeaks: it has been walked on more carefully than the others
  q.tiles(r.outline, y + 0.06, 2, (i, j) => (j === -5 && i % 4 === 2 ? '#d9b86a' : (i + j) % 2 ? '#bcc0b3' : '#a5aa9e'))
  for (const [z, c, k] of [[-13, '#c0563f', 0.3], [-12.2, '#8a9490', 0.4]] as const) s.add(new T.CylinderGeometry(k, k, 60, 8).rotateZ(PI / 2).translate(30, y + 9.1, z), paint(c), 40)
  q.light(undefined, true)
  for (let x = 8; x < 60; x += 14) { q.box(x, -8, 4, 0.8, y + 9.5, y + 9.8, '#fbfff0'); q.floor(rect(x - 4, -11, 8, 6), y + 0.08, '#dbdfcf', false) }
  q.light(OFFICE)
  // the camera, over the door of the closet, and the picture for the guards
  q.box(17.6, -4.5, 0.3, 1, y + 8.3, y + 8.6, '#39424c'); s.add(new T.BoxGeometry(1, 0.9, 1.9).rotateY(0.9).rotateX(0.1).translate(17.6, y + 8, -5.4), paint('#39424c'), 30); q.ball(18.2, y + 7.9, -6.2, 0.3, '#b3322a')
  q.box(53, -13.7, 4.4, 0.3, y + 3.4, y + 8.4, '#5b3d31'); q.box(53, -13.5, 3.7, 0.2, y + 4.3, y + 8, '#cfe0dc')
  q.ball(53, y + 6.1, -13.35, 0.85, '#e0b08a', [0.85, 1.1, 0.2]); q.ball(53, y + 7, -13.3, 0.95, '#c4ccd2', [1, 0.55, 0.22]); for (const e of [-1, 1]) q.ball(53 + e * 0.34, y + 6.2, -13.15, 0.24, '#2f3440', [1, 1, 0.3]); q.ball(53, y + 4.7, -13.35, 1.5, '#8a6f9c', [1, 0.5, 0.15])
  sign(q, 'NOT THIS ONE', 53, y + 3, -13.7, 1, 0.5)
  // ---------- mops
  q.light(CUPBOARD)
  q.room(at('closet'), { wall: '#a8937c', foot: '#84705f', trim: '#6a574a', floor: '#7f6f62', ceiling: '#9a8874', dado: 3 })
  sign(q, 'BROOMS', 12, y + 8.4, -4.2, -1, 0.5, '#2f5f58', '#fff6e2')
  for (let j = 0; j < 4; j++) { q.box(8, 3.4, 1.8, 7.4, y + 1.4 + j * 1.9, y + 1.6 + j * 1.9, '#6a4a34'); for (let i = 0; i < 6; i++) q.box(8, 0.6 + i * 1.15, 0.9, 0.8, y + 1.6 + j * 1.9, y + 2.3 + j * 1.9 + dot(i + j * 7) * 0.6, ['#c9542f', '#3f7fd0', '#e8c25c', '#f1e6d2', '#4f8f6a'][(i * 3 + j) % 5]) }
  // into the corner: a slot too narrow for anybody lets one out through the wall
  block(7.8, 4, 2.4, 8.8, y, y + 8)
  for (const [x, z, a] of [[15.8, 6.4, 0.14], [14.4, 7.2, -0.08], [16.3, 4.6, 0.1]]) { s.add(new T.CylinderGeometry(0.1, 0.1, 6.6, 6).rotateZ(a).translate(x, y + 3.6, z), paint('#c9a878'), 40); q.drum(x + a * 3, z, 0.7, y, y + 0.9, '#efe6d2', 9, 0.2) }
  q.drum(11.4, 7, 0.8, y, y + 1.3, '#6f8aa8', 12, 1)
  q.light(undefined, true); q.ball(12, y + 7.6, 3, 0.32, '#fff0b0'); s.line([12, y + 7.9, 3], [12, y + 9, 3]); s.line([12.25, y + 7.6, 3], [12.25, y + 6.2, 3]); q.ball(12.25, y + 6.1, 3, 0.09, '#f4ecdc')
}
/** The floor where everybody works. */
function works(q: Stage, block: Blocker) {
  const { s } = q
  const r = at('floor')
  const y = DEEP
  q.light(OFFICE)
  q.room(r, { wall: '#dcdcc4', foot: '#8aa096', trim: '#6f8079', floor: '#9fa797', ceiling: '#eceadb', dado: 3.6 })
  q.tiles(r.outline, y + 0.06, 3, (i, j) => (j >= -5 && j < -1 ? ((i + j) % 2 ? '#c98a6a' : '#bd7c5e') : (i + j) % 2 ? '#aab2a1' : '#98a090'))
  q.light(undefined, true)
  for (const x of [-52, -33, -14]) for (const z of [-25, -9, 7]) q.box(x, z, 8, 1.4, y + 11.4, y + 11.7, '#fbfff0')
  q.light(OFFICE)
  const desk = (x: number, z: number, n: number, way: 1 | -1) => {
    q.box(x, z, 8, 3, y + 2.7, y + 3, '#c79a66'); for (const e of [-1, 1]) q.box(x + e * 3, z, 1.8, 2.7, y, y + 2.7, '#8a6a4a'); q.box(x, z + way * 1.3, 8, 0.2, y + 0.6, y + 2.7, '#a67c4e')
    block(x, z, 8, 3, y, y + 3)
    // a chair, but for those who are up because somebody has come to ask
    if (!STANDS.has(`${x} ${z}`)) { const c = z - way * 2.65; q.box(x + (n % 2 ? 0.6 : 0), c, 1.9, 1.7, y + 1.6, y + 1.85, '#7a5538'); q.box(x + (n % 2 ? 0.6 : 0), c - way * 0.85, 1.9, 0.2, y + 1.85, y + 3.7, '#8a6446'); for (const e of [-1, 1]) for (const f of [-1, 1]) q.box(x + (n % 2 ? 0.6 : 0) + e * 0.75, c + f * 0.65, 0.2, 0.2, y, y + 1.6, '#5f4230') }
    // paper, in heaps that lean; a lamp; a phone; something to write on
    for (let i = 0; i < 9 + (n % 4) * 3; i++) q.box(x - 2.9 + dot(n * 9 + i) * 0.3, z + dot(n + i * 3) * 0.3 - 0.2, 1.4, 1.8, y + 3 + i * 0.16, y + 3.14 + i * 0.16, i % 4 ? '#fffaf0' : ['#e8c25c', '#c9542f', '#7fa3ac'][(n + i) % 3])
    q.drum(x + 2.9, z, 0.5, y + 3, y + 3.15, '#2f5f58', 10); q.drum(x + 2.9, z, 0.08, y + 3.15, y + 4.6, '#c9a24e', 6); q.box(x + 2.9, z, 1.7, 0.8, y + 4.6, y + 5.1, '#3f8f6a')
    if (n % 2) { q.box(x + 0.6, z, 1.9, 1.5, y + 3, y + 3.6, '#39424c'); q.box(x + 0.6, z + way * 0.5, 1.3, 0.1, y + 3.6, y + 4.5, '#fffaf0') } else { q.box(x + 0.5, z, 1.1, 1, y + 3, y + 3.3, '#b3322a'); q.box(x + 0.5, z, 1.5, 0.3, y + 3.4, y + 3.65, '#8f2822') }
  }
  let n = 0
  for (const x of [-52, -33, -14]) { desk(x, -18.5, n++, 1); desk(x, 0, n++, -1); desk(x, -29, n++, 1); desk(x, 10.6, n++, -1) }
  for (const [t, x, z, way] of [['OPENINGS', -14, -17, 1], ['GLASS', -33, -1.5, -1], ['STONES', -52, -17, 1], ['HOW IT WORKS', -14, -1.5, -1], ['LOST PROPERTY', -33, -17, 1], ['MEETINGS', -52, -1.5, -1]] as const) { sign(q, t, x, y + 9.4, z, way, 0.75, '#2f5f58', '#fff6e2'); for (const e of [-1, 1]) s.line([x + e * 2, y + 10, z], [x + e * 2, y + 12, z]) }
  // cabinets along both walls, up to where one needs a ladder, and tubes that carry questions around in a circle
  for (const [z, way] of [[-33, 1], [15, -1]] as const) { for (let i = 0; i < 19; i++) for (let j = 0; j < 3; j++) { const x = -60 + i * 3.15; q.box(x, z, 2.9, 1.8, y + j * 2, y + 1.9 + j * 2, (i * 5 + j * 3) % 7 ? '#8fa39a' : '#a3b5ab'); q.box(x, z + way * 1, 0.9, 0.15, y + 0.9 + j * 2, y + 1.1 + j * 2, '#e8ecea') } block(-31.5, z, 60, 2, y, y + 6) }
  for (const z of [-26.5, 8.4]) s.add(new T.CylinderGeometry(0.34, 0.34, 60, 8).rotateZ(PI / 2).translate(-31.5, y + 10.7, z), paint('#d9a441'), 40)
  for (const x of [-60, -3]) s.add(new T.CylinderGeometry(0.34, 0.34, 35, 8).rotateX(PI / 2).translate(x, y + 10.7, -9), paint('#d9a441'), 40)
  plate(q, 'THE GATE', -61.9, y + 9.6, -9, 1, 0.8); plate(q, 'ASK NEXT DOOR', -1.1, y + 9.6, -9, -1, 0.6)
}
/** The desks of the three departments that one asks. */
const STANDS = new Set(['-14 -18.5', '-33 0', '-52 -18.5'])
/** What is older than the castle. */
function cellar(q: Stage, block: Blocker) {
  const { s } = q
  const r = at('cellar')
  const y = DEEP
  q.light(OLD)
  q.room(r, { wall: '#9a8a86', foot: '#85766f', trim: '#6b5d5a', floor: '#8a7a6c', ceiling: '#75696a', dado: 3, top: 14 })
  // old stones in the walls, big ones, and the ground as they found it
  for (const [x, way] of [[-103.8, 1], [-63.2, -1]] as const) for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) { const z = -32 + i * 4.1 + (j % 2) * 1.6; if (way < 0 && z > -16 && z < -2 && j < 3) continue; if (z < 14) q.box(x, z, 0.3, 3.6, y + 0.9 + j * 2.9, y + 3.5 + j * 2.9, ['#a3938c', '#8f807b', '#978780'][(i * 2 + j) % 3]) }
  q.floor(Array.from({ length: 22 }, (_, i): [number, number] => { const a = (i / 22) * PI * 2; const f = 10 + dot(i) * 2.4; return [GATE.x + 2 + cos(a) * f, GATE.z + sin(a) * f] }), y + 0.07, '#6f5b4c')
  const mid = y + GATE.r + 1.2
  const on = (a: number, r: number, x = 0): Corner => [GATE.x + x, mid + sin(a) * r, GATE.z + cos(a) * r]
  // the ring stands in the ground it was dug out of, and looks at the door
  const N = 14
  for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * PI * 2; const [x, h, z] = on(a, GATE.r); s.add(new T.BoxGeometry(2.3 + dot(i) * 0.3, 1.9 + dot(i + 5) * 0.3, 2.16).rotateX(-a).translate(x, h, z), paint(['#b7aca2', '#a79c94', '#c2b7ab'][i % 3]), 30) }
  q.box(GATE.x, GATE.z, 4.4, 7, y, y + 1.1, '#6f5b4c'); block(GATE.x, GATE.z, 4, 13, y, y + 12)
  // signs, very small, all the way around
  const inkOf = paint('#4f4a6a')
  for (let i = 0; i < 84; i++) { const a = (i / 84) * PI * 2; const g = (u: number, v: number) => on(a + u * 0.05, GATE.r + v, 1.36); const k = Math.floor(dot(i * 3) * 4); s.triangles([g(-0.35, -0.3), g(0.1, -0.34), g(-0.1, 0.34)], inkOf); if (k) s.line(g(0.3, -0.3), g(k === 1 ? -0.3 : 0.4, k === 2 ? 0 : 0.34)) }
  q.light(undefined, true)
  { const a = -0.28; const [x, h, z] = on(a, GATE.r, 0.9); s.add(new T.IcosahedronGeometry(1.15, 0).scale(1, 0.9, 1.1).translate(x, h, z), paint('#3f9dff'), 1); s.add(new T.IcosahedronGeometry(0.7, 0).translate(x + 0.62, h + 0.2, z - 0.1), paint('#a8dcff'), 1) }
  q.light(OLD)
  q.box(GATE.x + 1.5, GATE.z, 0.2, 3.4, y + 0.2, y + 1.1, '#c9a24e'); write(s, 'BUILT HERE 1951', 0.3, paint('#4a3a22'), (u, v) => [GATE.x + 1.64, y + 0.66 + v, GATE.z - u])
  // a bell, as next to a front door, on a post that somebody put up for it
  const [bx, bz] = [GATE.x + 6, GATE.z + 11.5]
  q.box(bx, bz, 0.5, 0.5, y, y + 5.4, '#6a4a34'); q.box(bx + 0.5, bz, 1.5, 0.4, y + 5.2, y + 5.5, '#6a4a34'); q.drum(bx + 1, bz, 0.66, y + 4.2, y + 4.5, '#d9a441', 14); q.drum(bx + 1, bz, 0.5, y + 4.5, y + 5.2, '#d9a441', 14, 0.2); q.ball(bx + 1, y + 4.1, bz, 0.2, '#8a6a3c'); q.box(bx + 0.3, bz, 0.1, 1.2, y + 3, y + 3.5, '#f4ecdc'); block(bx, bz, 0.8, 0.8, y, y + 5)
  // ropes, so that nobody gets too close to what they built
  for (const z of [-1, 1]) { q.drum(GATE.x + 9, GATE.z + z * 7, 0.2, y, y + 3, '#c9a24e', 8); q.ball(GATE.x + 9, y + 3.2, GATE.z + z * 7, 0.3, '#e8c25c'); s.line(...Array.from({ length: 9 }, (_, i): Corner => [GATE.x + 9 - i * 1.1, y + 2.9 - sin((i / 8) * PI) * 0.8, GATE.z + z * (7 + i * 0.25)])) }
  // lamps on stands, which make it look like a dig
  for (const [x, z] of [[GATE.x + 14, GATE.z - 14], [-84, 14]]) { q.drum(x, z, 0.12, y, y + 7, '#39424c', 6); q.light(undefined, true); q.box(x, z, 1.4, 1.4, y + 7, y + 8.4, '#f0f4ff'); q.light(OLD); block(x, z, 1, 1, y, y + 7) }
  sign(q, 'DUG UP 1951', GATE.x + 8, y + 9.6, -33.8, 1, 0.8, '#e8dfca', '#4a3a38'); sign(q, 'BUILT 1951', GATE.x + 8, y + 7.6, -33.8, 1, 0.8)
  for (let i = 0; i < 3; i++) { q.box(-84 + i * 5.4, -31.6, 4.4, 3, y, y + 2.6 + (i % 2), '#a67c4e'); q.box(-84 + i * 5.4, -30, 4.6, 0.2, y + 1, y + 1.3, '#7a5a34'); block(-84 + i * 5.4, -31.6, 4.4, 3, y, y + 3) }
  // ---------- and a desk in the corner, with the sheet half off
  const [dx, dz] = TILDAS
  q.light({ lit: '#fff0d6', shade: '#9a8296' })
  q.box(dx, dz, 8, 3.4, y + 2.7, y + 3, '#9a6f46'); for (const e of [-1, 1]) q.box(dx + e * 3, dz, 1.8, 3, y, y + 2.7, '#7a5538'); block(dx, dz, 8, 3.4, y, y + 3)
  // the cup, with one ring under it, the plant, and the reports
  q.round(dx - 2.5, dz - 0.9, 0.5, y + 3.02, '#7a5538', 14); q.drum(dx - 2.5, dz - 0.9, 0.38, y + 3, y + 3.9, '#f4ecdc', 14); q.round(dx - 2.5, dz - 0.9, 0.3, y + 3.91, '#6a4a34', 12)
  q.drum(dx + 2.8, dz - 0.6, 0.5, y + 3, y + 3.9, '#c0704a', 10, 0.64); for (let i = 0; i < 7; i++) { const a = i * 0.9; const p = (u: number): Corner => [dx + 2.8 + cos(a) * u * 1.1, y + 3.9 + sin(u * 2.5) * 1.3, dz - 0.6 + sin(a) * u * 1.1]; s.line(p(0), p(0.4), p(0.8), p(1.1)); s.triangles([p(0.7), p(1.15), [p(1)[0] + 0.2, p(1)[1] - 0.5, p(1)[2]]], paint('#a68a4a')) }
  for (let k = 0; k < 3; k++) for (let i = 0; i < 10 + k * 3; i++) q.box(dx - 1.1 + k * 1.15 + dot(i + k) * 0.1, dz - 0.5, 1, 1.4, y + 3 + i * 0.13, y + 3.11 + i * 0.13, i % 5 ? '#fffaf0' : '#e8dcc0')
  // the sheet, slipped to the back and down to the floor
  for (let i = 0; i < 12; i++) { const [a, b] = [dx - 4.6 + i * 0.77, dx - 4.6 + (i + 1) * 0.77]; const f = (k: number) => (k % 2 ? 0.3 : 0); const c = i % 2 ? '#f1e9da' : '#ddd3c2'; q.quad([a, y + 3.1, dz + 0.6], [b, y + 3.1, dz + 0.6], [b, y + 3.16, dz + 1.9], [a, y + 3.16, dz + 1.9], c); q.quad([a, y + 3.16, dz + 1.9], [b, y + 3.16, dz + 1.9], [b, y + 0.1, dz + 2.6 + f(i + 1)], [a, y + 0.1, dz + 2.6 + f(i)], c); s.line([a, y + 3.16, dz + 1.9], [a, y + 0.1, dz + 2.6 + f(i)]) }
  q.drum(dx, dz + 4.4, 0.9, y + 1.7, y + 1.9, '#5d3f30', 12); q.drum(dx, dz + 4.4, 0.14, y, y + 1.7, '#39424c', 6)
}
