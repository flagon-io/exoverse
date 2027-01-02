/**
 * What every universe under construction begins with: a round film set whose sky is a wall, painted only up to where somebody stands on a
 * ladder, and on it a large sign, scaffolds, cones that float off, a crew on its lunch break, a mailbox for ideas and two doors. A place
 * gives what is its own, and `set` puts up the rest. How to add one: docs/worlds.md, "Under construction".
 */
import { round as around } from '@/rules/places/bounds'
import { BLUE } from '@/rules/things/fluids'
import * as T from 'three'
import { rect } from '@/rules/home/house'
import { dice } from '@/rules/base/rough'
import { nextTo, PURPOSES, type Works } from '@/rules/universes/works'
import { made } from '@/engine/paint/finishes'
import { ideaBox } from '@/ui/ideas'
import type { Shape } from '@/scene/people/aliens'
import type { Corner, Solid } from '@/engine/paint/solid'
import { type Around, pick, type Stage } from './towns'
import { can, orb } from '@/scene/kit/exoparts'
import { box, crowd, type Draw, letter, paint, Pile, poly, posed, say, sheet, type Sign, troupe, vivid } from '@/scene/kit/kit'

/** Where the wall of the sky stands, in feet: its middle, how far off it is, and how high. One arrives at 0, 14. */
export const SET = { z: -90, r: 146, high: 112 }
export const [BLACK, YELLOW, STEEL, PLANK, PLY, ORANGE, CHALK] = ['#2a2733', '#ffc93a', '#9aa0ae', '#d9ab6c', '#d8bd8e', '#ff7a2e', '#fff8ea'].map(paint)
const dress = vivid(0.28)

// ---------- small parts, each to be put into a Pile ----------
/** A pole of four sides: a scaffold is made of hundreds. */
export function rod(q: Solid, a: Corner, b: Corner, thick: number, c: T.Color) {
  const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const g = new T.CylinderGeometry(thick * 0.6, thick * 0.6, d.length(), 4, 1, true).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
  q.add(g, c, 80)
}
/** Black and yellow, slanted, in a frame that stands at z. */
export function stripes(q: Solid, x: number, y: number, z: number, w: number, h: number) {
  sheet(q, x, y, z, w, h, YELLOW)
  const step = h * 1.5
  for (let u = -h; u < w; u += step) {
    // cut off at both ends, so that nothing sticks out
    const at = (k: number, v: number): Corner => [x + Math.max(0, Math.min(w, k)), y + v, z + 0.04]
    const [a, b] = [u, u + step / 2]
    if (a + h <= 0 || a >= w) continue
    const p: Corner[] = [at(a, a < 0 ? -a : 0), at(b, 0), at(b + h, b + h > w ? w - b : h), at(a + h, a + h > w ? w - a : h)]
    if (b + h > w && b < w) p.splice(3, 0, at(w, h))
    poly(q, p, BLACK, false)
  }
  q.line([x, y, z + 0.05], [x + w, y, z + 0.05], [x + w, y + h, z + 0.05], [x, y + h, z + 0.05], [x, y, z + 0.05])
}
/** A scaffold, seen from its front: so many fields wide and high, with planks to stand on. */
export const scaffold = (bays: number, lifts: number, { bay = 8, lift = 7.4, deep = 4.6 }: { bay?: number; lift?: number; deep?: number } = {}): Draw => (q, f) => {
  const w = bays * bay
  const wood = made('planks', '#d9ab6c', { wear: 1 })
  for (let i = 0; i <= bays; i++) for (const z of [0, -deep]) {
    const x = i * bay - w / 2
    rod(q, [x, 0, z], [x, lifts * lift + 3.4, z], 0.34, STEEL)
    box(q, x - 0.6, 0, z - 0.6, 1.2, 0.2, 1.2, BLACK)
  }
  for (let j = 1; j <= lifts; j++) {
    const y = j * lift
    box(q, -w / 2 - 0.5, y, -deep - 0.2, w + 1, 0.24, deep + 0.4, wood)
    for (const z of [0, -deep]) for (const up of [-0.2, 3.2]) rod(q, [-w / 2, y + up, z], [w / 2, y + up, z], 0.26, STEEL)
    for (let i = 0; i <= bays; i++) rod(q, [i * bay - w / 2, y - 0.2, 0], [i * bay - w / 2, y - 0.2, -deep], 0.26, STEEL)
  }
  for (let j = 0; j < lifts; j++) for (let i = j % 2; i < bays; i += 2) { const x = i * bay - w / 2; rod(q, [x, j * lift, 0.2], [x + bay, (j + 1) * lift, 0.2], 0.2, ORANGE); f.line([x, j * lift, 0.3], [x + bay, (j + 1) * lift, 0.3]) }
}
export const ladder = (long: number): Draw => (q) => {
  for (const x of [-0.8, 0.8]) rod(q, [x, 0, 0], [x, long, 0], 0.26, ORANGE)
  for (let y = 1; y < long; y += 1.15) rod(q, [-0.8, y, 0], [0.8, y, 0], 0.16, STEEL)
}
export const cone: Draw = (q) => {
  box(q, -0.75, 0, -0.75, 1.5, 0.18, 1.5, BLACK)
  q.add(new T.CylinderGeometry(0.42, 0.58, 0.8, 12, 1, true).translate(0, 0.58, 0), ORANGE, 40)
  q.add(new T.CylinderGeometry(0.27, 0.42, 0.75, 12, 1, true).translate(0, 1.35, 0), CHALK, 40)
  q.add(new T.CylinderGeometry(0.1, 0.27, 0.8, 12).translate(0, 2.12, 0), ORANGE, 40)
}
/** What is put in front of a hole. It looks to the front. */
export const barrier = (w: number): Draw => (q) => {
  for (const x of [-w / 2 + 0.7, w / 2 - 0.7]) { rod(q, [x, 0, 1.1], [x, 3.8, 0], 0.3, PLANK); rod(q, [x, 0, -1.1], [x, 3.8, 0], 0.3, PLANK) }
  box(q, -w / 2, 2.5, -0.1, w, 1.1, 0.3, YELLOW)
  stripes(q, -w / 2, 2.5, 0.24, w, 1.1)
}
/** A lamp on three legs, and what of it is bright. */
export const spot: Draw = (q) => {
  for (let i = 0; i < 3; i++) rod(q, [0, 5, 0], [Math.sin(i * 2.1) * 2, 0, Math.cos(i * 2.1) * 2], 0.24, BLACK)
  rod(q, [0, 5, 0], [0, 8.6, 0], 0.3, STEEL)
  for (const x of [-1.2, 1.2]) box(q, x - 1, 8.4, -0.5, 2, 1.6, 0.9, ORANGE)
}
export const spotLight: Draw = (q) => { for (const x of [-1.2, 1.2]) sheet(q, x - 0.8, 8.55, 0.44, 1.6, 1.3, paint('#fff6cf')) }
/** A wooden frame for a house that isn't there yet: floors, posts, and what the next floor will hang on. */
export const skeleton = (w: number, d: number, floors: number, step = 13, c = '#c9bfb4'): Draw => (q, f) => {
  const [slab, iron] = [made('concrete', c, { wear: 1 }), paint('#a8604a')]
  const n = Math.max(2, Math.round(w / 12))
  for (let j = 0; j <= floors; j++) {
    const y = j * step
    box(q, -w / 2, y ? y - 1 : 0, -d, w, y ? 1 : 0.4, d, slab)
    for (let i = 0; i <= n; i++) for (const z of [-0.7, -d + 0.7]) {
      const x = -w / 2 + 0.7 + ((w - 1.4) * i) / n
      if (j < floors) box(q, x - 0.6, y, z - 0.6, 1.2, step - 1, 1.2, slab)
      else for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [0.3, 0.3], [-0.3, 0.3]]) { const up = 2.6 + ((i * 7 + j) % 3) * 0.6; q.line([x + a, y, z + b], [x + a, y + up, z + b]); rod(q, [x + a, y, z + b], [x + a, y + up, z + b], 0.12, iron) }
    }
    f.line([-w / 2, y + 0.05, 0.02], [w / 2, y + 0.05, 0.02])
  }
}
/** A stack of boards, a heap of sand, sacks: something for a corner. */
export const boards: Draw = (q) => { for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) box(q, -5 + (j % 2) * 0.5, j * 0.5 + 0.5, -1.8 + i * 0.92, 10 - (i % 2) * 0.7, 0.4, 0.8, PLANK); for (const x of [-3.4, 2.8]) box(q, x, 0, -2, 0.6, 0.5, 4, BLACK) }
export const sacks: Draw = (q) => { const c = ['#e6dcc4', '#d9ccb0'].map(paint); for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - j; i++) for (const z of [-1.1, 1.1]) q.add(new T.SphereGeometry(1, 8, 5).scale(1.7, 0.55, 1).translate((i - (2 - j) / 2) * 3.2, 0.5 + j * 0.95, z), c[(i + j) % 2], 70) }
export const buckets = (...colors: string[]): Draw => (q) => colors.forEach((c, i) => { const [x, z] = [(i % 3) * 1.7, Math.floor(i / 3) * 1.6]; can(q, x, 0, z, 0.56, 1.2, STEEL, 12, 0.66); can(q, x, 1.12, z, 0.56, 0.1, paint(c), 12) })
/** Where the foreman would be, if the foreman were ever in the office. Its door is at the front. */
const office: Draw = (q, f) => {
  const [wall, dark, glass] = [made('corrugated', '#4f8fb0', { wear: 1 }), paint('#33596e'), paint('#ffe9b0')]
  box(q, -11, 1, -4, 22, 9, 8, wall); for (const y of [0.9, 9.8]) box(q, -11.3, y, -4.3, 22.6, 0.6, 8.6, dark)
  for (const x of [-10, 8.6]) box(q, x, 0, -3.6, 1.4, 1, 7.2, PLANK)
  box(q, 4, 1.6, 4, 4.4, 7.6, 0.2, CHALK); f.line([7.6, 5, 4.24], [7.9, 5, 4.24]); box(q, 3.4, 0, 4.3, 5.6, 0.8, 2.6, PLANK)
  for (const x of [-8.6, -2.6]) { box(q, x - 0.3, 4.2, 4, 5, 4, 0.2, CHALK); sheet(q, x, 4.5, 4.24, 4.4, 3.4, glass); q.line([x + 2.2, 4.5, 4.26], [x + 2.2, 7.9, 4.26]) }
}
/** A cupboard that everybody on a site knows. */
const privy: Draw = (q) => { box(q, -2, 0.3, -2, 4, 7.6, 4, paint('#3d8f8a')); box(q, -2.3, 7.9, -2.3, 4.6, 0.6, 4.6, CHALK); box(q, -1.5, 0.6, 2, 3, 6.8, 0.15, paint('#4fb0a8')); box(q, 0.8, 3.8, 2.15, 0.4, 0.5, 0.1, paint('#d5402f')) }
/** Pipes, and more of what a site has too much of. */
const pipes: Draw = (q) => { const c = paint('#c98a5c'); for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) { q.add(new T.CylinderGeometry(1.1, 1.1, 13, 12, 1, true).rotateX(Math.PI / 2).translate((i - (3 - j) / 2) * 2.24, 1.1 + j * 1.94, 0), c, 40); for (const z of [-6.5, 6.5]) q.add(new T.RingGeometry(0.8, 1.1, 12).translate((i - (3 - j) / 2) * 2.24, 1.1 + j * 1.94, z), BLACK, 40) } }
const blocks: Draw = (q) => { const c = ['#c9705a', '#b8604c'].map(paint); box(q, -3.4, 0, -2.6, 6.8, 0.6, 5.2, PLANK); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) if (j < 3 || i + k < 2) box(q, -3.2 + i * 2.14, 0.6 + j * 1.1, -2.4 + k * 2.4, 2.1, 1.08, 2.36, c[(i + j + k) % 2]) }
/** Lunch, on the drum of a cable. */
const lunch: Draw = (q) => {
  const wood = made('planks', '#c98f56', { wear: 1 })
  can(q, 0, 0, 0, 3.1, 0.35, wood, 18); can(q, 0, 0.35, 0, 1.5, 2, paint('#4a4a58'), 14); can(q, 0, 2.35, 0, 3.1, 0.35, wood, 18)
  can(q, -1.2, 2.7, -0.8, 0.32, 1.5, paint('#3d8f8a'), 10); can(q, -1.2, 4.2, -0.8, 0.26, 0.36, CHALK, 10)
  for (const [x, z, c] of [[0.6, 0.8, '#ffd9a0'], [1.5, -0.6, '#f2c078'], [-0.9, 1.2, '#ffd9a0']] as const) { poly(q, [[x - 0.6, 2.75, z + 0.5], [x + 0.6, 2.75, z + 0.5], [x + 0.6, 2.75, z - 0.6]], paint(c)); poly(q, [[x - 0.6, 3.1, z + 0.5], [x + 0.6, 3.1, z + 0.5], [x + 0.6, 3.1, z - 0.6]], paint(c)); poly(q, [[x - 0.6, 2.75, z + 0.5], [x + 0.6, 2.75, z + 0.5], [x + 0.6, 3.1, z + 0.5], [x - 0.6, 3.1, z + 0.5]], paint('#7dbb6a')) }
  for (const [x, z] of [[-5.4, 0.6], [5.2, 1.4], [1, -5.6]]) { box(q, x - 1.1, 0, z - 1.1, 2.2, 1.9, 2.2, PLANK); for (const y of [0.6, 1.2]) q.line([x - 1.1, y, z + 1.12], [x + 1.1, y, z + 1.12]) }
}

// ---------- the sky ----------
export type Paint = {
  /** From the ground up: a color, and how much of what is painted it goes up to, from 0 to 1. */
  bands: [color: string, to: number][]
  /** How high it is painted at an angle, in feet. 0 is straight ahead for whoever arrives, and more is to the right. */
  until: (a: number) => number
  /** What it is painted on, and the coat under the color. */
  bare?: string; coat?: string
  /** Whatever is painted on top. */
  more?: (q: Solid, on: typeof onWall) => void
}
/** A spot on the inside of the wall, some feet in front of it. */
export const onWall = (a: number, y: number, off = 0.5): Corner => [Math.sin(a) * (SET.r - off), y, SET.z - Math.cos(a) * (SET.r - off)]
/** Something round on the wall, or as much of it as somebody has painted so far. */
export function round(q: Solid, a: number, y: number, r: number, c: T.Color, { off = 0.6, high = Infinity, flat = 1 } = {}) {
  const at = (t: number): Corner => onWall(a + (Math.cos(t) * r) / SET.r, Math.min(high, y + Math.sin(t) * r * flat), off)
  const p = Array.from({ length: 28 }, (_, i) => at((i / 28) * Math.PI * 2))
  poly(q, p, c)
  // the rest of it is a line of pencil
  if (high < y + r) { const l = Array.from({ length: 29 }, (_, i) => onWall(a + (Math.cos((i / 28) * Math.PI * 2) * r) / SET.r, y + Math.sin((i / 28) * Math.PI * 2) * r * flat, off + 0.1)); q.line(...l) }
}
/** A fat cloud. */
const PUFFS = [[-1.3, -0.1, 0.7], [1.35, -0.12, 0.62], [0.5, 0.3, 0.86], [-0.45, 0.2, 1]]
/** c: null for only the outline of one. There is a line around all of it, and none across. */
export function cloud(q: Solid, a: number, y: number, r: number, c: T.Color | null, off = 0.8) {
  const FLAT = 0.62
  const spot = ([k, v, s]: number[], i: number) => { const t = (i / 36) * Math.PI * 2; return [k + Math.cos(t) * s, v + Math.sin(t) * s * FLAT] as const }
  const on = ([u, v]: readonly number[], out: number) => onWall(a + (u * r) / SET.r, y + v * r, out)
  PUFFS.forEach((p, n) => {
    if (c) poly(q, Array.from({ length: 36 }, (_, i) => on(spot(p, i), off)), c, false)
    const free = (at: readonly number[]) => PUFFS.every(([k, v, s], m) => m === n || Math.hypot(at[0] - k, (at[1] - v) / FLAT) >= s - 0.01)
    for (let i = 0; i < 36; i++) { const [u, w] = [spot(p, i), spot(p, i + 1)]; if (free(u) && free(w)) q.line(on(u, off + 0.1), on(w, off + 0.1)) }
  })
}
function wall(s: Stage, root: T.Object3D, { bands, until, bare = '#d8bd8e', coat = '#f4ecdc', more }: Paint) {
  const COLUMNS = 168
  const roll = dice(41)
  const [ply, primer] = [bare, coat].map(paint)
  const colors = bands.map(([c]) => paint(c))
  const p = new Pile()
  p.put((q) => {
    const high = Array.from({ length: COLUMNS }, (_, i) => until(((i + 0.5) / COLUMNS) * Math.PI * 2) + (roll() - 0.5) * 7)
    for (let i = 0; i < COLUMNS; i++) {
      const [a, b] = [i, i + 1].map((k) => (k / COLUMNS) * Math.PI * 2)
      const quad = (c: T.Color, u0: number, u1: number, v0: number, v1: number) => q.triangles([onWall(a, u0, 0), onWall(b, u1, 0), onWall(b, v1, 0), onWall(a, u0, 0), onWall(b, v1, 0), onWall(a, v0, 0)], c)
      // the bands lie smoothly, and only the last strokes end wherever the arm did
      const edge = (at: number, to: number) => to * until(at) * (1 + 0.05 * Math.sin(at * 7 + to * 9) + 0.03 * Math.sin(at * 17 + to * 4))
      const top = high[i]
      let [l0, l1] = [0, 0]
      bands.forEach(([, to], k) => {
        const last = k === bands.length - 1
        const [h0, h1] = last ? [top, top] : [Math.min(top, edge(a, to)), Math.min(top, edge(b, to))]
        if (h0 > l0 || h1 > l1) quad(colors[k], l0, l1, h0, h1)
        ;[l0, l1] = [h0, h1]
      })
      const dry = Math.min(SET.high, top + 5 + roll() * 7)
      quad(primer, top, top, dry, dry)
      if (dry < SET.high) quad(ply, dry, dry, SET.high, SET.high)
      if (i % 4 === 0) q.line(onWall(a, dry, 0.1), onWall(a, SET.high, 0.1))
      for (const y of [48, 82]) if (dry < y) q.line(onWall(a, y, 0.1), onWall(b, y, 0.1))
      q.line(onWall(a, SET.high, 0), onWall(b, SET.high, 0))
    }
    more?.(q, onWall)
  })
  p.build(root, { lit: true })
  // what holds it up, for whoever comes from above
  new Pile().put((q) => {
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2
      // none in front of the stage door
      const door = i === 21
      rod(q, onWall(a, door ? 12 : 0, -1.4), onWall(a, SET.high + 1, -1.4), 1.6, PLANK)
      if (i % 2 && !door) rod(q, onWall(a, 0, -34), onWall(a, SET.high * 0.72, -1.6), 1.4, PLANK)
      for (const y of [30, 66, SET.high]) rod(q, onWall(a, y, -1.8), onWall(((i + 1) / 42) * Math.PI * 2, y, -1.8), 1.2, PLANK)
    }
  }).build(root, { dress, shadow: false })
  // one stays on the side one is on, up to where a jetpack gets over it
  s.pushes.push((x, z, y, wide) => {
    const [dx, dz] = [x, z - SET.z]
    const far = Math.hypot(dx, dz)
    const room = wide + 1
    if (y > SET.high || Math.abs(far - SET.r) > room) return [x, z]
    const to = far < SET.r ? SET.r - room : SET.r + room + 2
    return [(dx / far) * to, SET.z + (dz / far) * to]
  })
}

// ---------- all of it ----------
export type Mate = { name: string; shape: Shape; skin: string; wear: string; lines: string[] }
export type Setting = {
  sky: Paint
  /** Where the sign stands, and how it is turned. */ sign: [x: number, z: number, turn: number]
  /** Where they have their lunch, and who has it. */ lunch: [x: number, z: number]; crew: Mate[]
  /** Where the painter is, as an angle on the wall. */ painter: number
  /** Where cones stand. Those that float off are others. */ cones: [x: number, z: number][]
  scaffolds?: [x: number, z: number, turn: number, bays: number, lifts: number][]
  heaps?: [what: Draw, x: number, z: number, turn: number, r: number][]
  spots?: [x: number, z: number, turn: number][]
}
/** The foreman is at all of them. It is a small company. */
export const foreman = (...lines: string[]): Mate => ({ name: 'Odder, the foreman', shape: 'hulk', skin: '#c9a27c', wear: '#ffc93a', lines })
const FLOAT = 7
/** Puts up what all of them have. Gives back what the place itself goes into: still things, what shines, signs, and whatever moves. Call `done` when it is all in there. */
export function set(s: Stage, a: Around, w: Works, o: Setting) {
  // on a building site everybody understands everybody
  s.talk.ours = true
  const [still, shine] = [new Pile(), new Pile()]
  const signs: Sign[] = []
  const live = troupe(s.root, 60, { dress })
  const people = crowd(s, live, { seed: 7 + w.id.length })
  wall(s, s.root, o.sky)
  s.bound(around(0, SET.z, SET.r, 48), 'The sky is painted on. It is still wet, too')

  // the painter, as far up as the sky goes
  const top = o.sky.until(o.painter)
  const [px, , pz] = onWall(o.painter, 0, 4.4)
  const face = -o.painter
  still.put((q) => {
    box(q, -8, 0, -2, 16, 0.4, 4, PLANK)
    for (const y of [1.8, 3.4]) rod(q, [-8, y, 2], [8, y, 2], 0.2, STEEL)
    for (const x of [-7.8, 7.8]) { rod(q, [x, 0, 2], [x, 3.6, 2], 0.24, STEEL); rod(q, [x, 0, -1.8], [x, SET.high - top + 9, -1.8], 0.16, BLACK) }
  }, px, top - 9, pz, face)
  still.put(buckets(o.sky.bands.at(-1)![0], o.sky.bands[0][0]), px + Math.cos(face) * 3.4, top - 8.6, pz - Math.sin(face) * 3.4, face)
  people.stand(px - Math.cos(face) * 2, top - 8.6, pz + Math.sin(face) * 2, face, 5.6)
  // and the ladder that is too short for it, against the wall
  const [lx, , lz] = onWall(o.painter + 0.16, 0, 12)
  const lean = Math.atan2(11, top - 14)
  const steps = new T.Group()
  new Pile().put(ladder((top - 14) / Math.cos(lean))).build(steps, { dress })
  steps.position.set(lx, 0, lz)
  steps.rotation.set(-lean, face - 0.16, 0, 'YXZ')
  s.root.add(steps)

  // ---------- the sign ----------
  const [sx, sz, turn] = o.sign
  const WIDE = 38
  still.put((q) => {
    for (const x of [-14, 14]) { box(q, x - 0.7, 0, -1.9, 1.4, 34, 1.4, PLANK); rod(q, [x, 22, -1.6], [x, 0, -11], 1, PLANK) }
    box(q, -WIDE / 2, 6, -0.6, WIDE, 28, 0.6, CHALK)
    stripes(q, -WIDE / 2 + 0.3, 31.4, 0.06, WIDE - 0.6, 2.3); stripes(q, -WIDE / 2 + 0.3, 6.3, 0.06, WIDE - 0.6, 1)
    sheet(q, -WIDE / 2 + 0.3, 23.2, 0.05, WIDE - 0.6, 7.6, BLACK)
    box(q, -WIDE / 2 - 0.4, 34, -1, WIDE + 0.8, 0.6, 1.8, PLANK)
  }, sx, 0, sz, turn)
  /** On the board: feet to the right of its middle, and up. */
  const on = (u: number, y: number, off = 0.12): [number, number, number] => [sx + u * Math.cos(turn) + off * Math.sin(turn), y, sz - u * Math.sin(turn) + off * Math.cos(turn)]
  const write = (text: string, u: number, y: number, high: number, ink = '#2a2733', more: Partial<Sign> = {}, off = 0.12) => void signs.push({ text, high, ink, at: on(u, y, off), turn, most: WIDE - 3, ...more })
  write(w.name.toUpperCase(), 0, 27, 6.4, '#ffc93a')
  write(`COMING HERE: ${PURPOSES[w.is].toUpperCase()}`, 0, 21.8, 1.9, '#d5402f')
  w.coming.forEach((line, i) => write(line, 0, 19.4 - i * 2.2, 2.5))
  write(`Built by ${w.by}`, 0, 12.7, 1.5, '#6d6878')
  write('OPENS', -14.4, 9.7, 1.8)
  // each date on a patch of its own, over the one before it
  const over = w.dates.slice(0, -1)
  over.forEach((d, i) => write(d, -7.4 + i * 3.1, 10.5 - (i % 2) * 1.5, 1.7, '#a39c8e', { under: ['#f1e8d4', '#fdf9ef', '#ebe2cf'][i % 3], frame: null, hand: true }, 0.16 + i * 0.05))
  still.put((q) => over.forEach((_, i) => { const [u, y] = [-7.4 + i * 3.1, 10.5 - (i % 2) * 1.5]; box(q, u - 2, y - 0.1, 0.36 + i * 0.02, 3.6, 0.22, 0.04, paint('#d5402f'), false) }), sx, 0, sz, turn)
  write(w.dates.at(-1)!, 9, 9.8, 2.9, '#d5402f', { under: '#fffdf6', hand: true, frame: null, most: 17 }, 0.5)
  s.wall(sx, sz, WIDE - 6, 1.6, 34, (-turn * 180) / Math.PI)
  s.act(sx + Math.sin(turn) * 7, sz + Math.cos(turn) * 7, 9, 'E: scratch at the date', () => { a.sound.scratch(); say(`Under “${w.dates.at(-1)}” it says “${pick(over)}”. Under that there is more paint`) })

  // ---------- lunch ----------
  const [ex, ez] = o.lunch
  still.put(lunch, ex, 0, ez)
  s.put(new T.Group(), ex, ez, 0, 3.4)
  o.crew.forEach((m, i) => {
    const at = -0.5 + (i / Math.max(1, o.crew.length)) * 5.4
    const [x, z] = [ex + Math.sin(at) * 8, ez + Math.cos(at) * 8]
    const f = s.someone(m.name, m.shape, m.skin, m.wear, x, z, 0, m.lines, Math.atan2(x - ex, z - ez))
    // they look at their lunch, and only up from it for whoever talks to them
    f.alien.root.rotation.y = Math.atan2(x - ex, z - ez)
  })

  // ---------- the mailbox ----------
  s.put(new T.Group(), 13, -4, 0, 1.6)
  still.put((q) => {
    rod(q, [0, 0, 0], [0, 3.4, 0], 0.6, PLANK)
    box(q, -1.5, 3.2, -1, 3, 2.6, 2, paint('#3d8f8a')); q.add(new T.CylinderGeometry(1, 1, 3, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, 5.8, 0), paint('#3d8f8a'), 40)
    box(q, -1, 5, 1, 2, 0.3, 0.06, BLACK); box(q, 1.5, 4.4, -0.2, 0.16, 2.4, 0.4, ORANGE)
  }, 13, 0, -4, -0.35)
  signs.push({ text: 'IDEAS', high: 1.1, ink: '#fff8ea', at: [13 - Math.sin(0.35) * 1.08, 4.1, -4 + Math.cos(0.35) * 1.08], turn: -0.35, most: 2.7 })
  s.act(12, -1.4, 5.5, 'E: put an idea into the mailbox', () => ideaBox(w.id))

  // ---------- the doors: home, which stays where it was put, and on to the next, for which nobody asks anything ----------
  const next = nextTo(w.id)
  s.portal(-20, 44, Math.PI, BLUE.color, 'Home', (how) => a.home(how), 0, { of: 'home', color: '#2fc4b2' })
  if (next) s.portal(20, 44, Math.PI, BLUE.color, next.name, (how) => a.go({ space: next.id, site: next.id }, how), 0, { of: 'works', color: '#ffffff' })
  if (next) signs.push({ text: 'STAFF, AND WHOEVER ELSE', high: 1.3, ink: '#2a2733', under: '#ffc93a', at: [20, 1.4, 42.8], turn: Math.PI, most: 11 })

  // ---------- the stage door: a ship comes down outside of the sky, and whoever was in it wants in ----------
  const back = SET.z + SET.r
  still.put((q) => {
    box(q, -3.4, 0, -2.4, 6.8, 9.2, 3.3, PLANK)
    for (const z of [-2.5, 0.92]) { box(q, -2.6, 0.2, z, 5.2, 8.2, 0.08, paint('#3d8f8a')); box(q, z < 0 ? -2 : 1.6, 3.8, z < 0 ? z - 0.2 : z + 0.08, 0.4, 0.4, 0.2, YELLOW) }
  }, 0, 0, back)
  for (const [z, turn] of [[-2.66, Math.PI], [1.16, 0]] as const) signs.push({ text: 'STAGE DOOR', high: 0.9, ink: '#2a2733', under: '#ffc93a', at: [0, 6.2, back + z], turn, most: 4.6 })
  s.act(0, back, 8, 'E: through the stage door', () => { const out = s.me.z < back; a.sound.click(); a.to(0, back + (out ? 11 : -11), out ? Math.PI : 0) })

  // ---------- whatever else stands about ----------
  const about = (what: Draw, x: number, z: number, t: number, w: number, d: number, high: number) => { still.put(what, x, 0, z, t); s.wall(x, z, w, d, high, (-t * 180) / Math.PI) }
  about(office, -86, -4, 0.95, 23, 9, 10); about(privy, -68, 22, 0.7, 4.6, 4.6, 8); about(pipes, 88, -14, -0.7, 9, 13, 6); about(blocks, 74, 10, 0.4, 7, 5.4, 5); about(blocks, 82, 14, -0.5, 7, 5.4, 5)
  for (const [x, z] of o.cones) { still.put(cone, x, 0, z, x); s.put(new T.Group(), x, z, 0, 0.8) }
  for (const [x, z, t, bays, lifts] of o.scaffolds ?? []) { still.put(scaffold(bays, lifts), x, 0, z, t); s.wall(x - Math.sin(t) * 2.3, z - Math.cos(t) * 2.3, bays * 8 + 1, 5.6, lifts * 7.4, (-t * 180) / Math.PI) }
  for (const [what, x, z, t, r] of o.heaps ?? []) { still.put(what, x, 0, z, t); s.put(new T.Group(), x, z, 0, r) }
  for (const [x, z, t] of o.spots ?? []) { still.put(spot, x, 0, z, t); shine.put(spotLight, x, 0, z, t); s.put(new T.Group(), x, z, 0, 1.6) }

  // cones that nobody has told about gravity: one stands there, shakes, and is off
  const roll = dice(w.id.length * 13 + 5)
  const loose = Array.from({ length: FLOAT }, (_, i) => { const [x, z] = o.cones[(i * 3) % o.cones.length]; return { i: live.add(posed(cone)), x: x + 2 + roll() * 2, z: z + 2 + roll() * 2, at: -roll() * 6 - i * 5, from: -99, spin: roll() - 0.5 } })
  s.turns.push((dt, time) => {
    for (const c of loose) {
      c.at += dt
      const t = c.at
      if (t > 34) c.at = c.from = -6 - roll() * 9
      const up = t < 0 ? 0 : t * t * 0.32 + t * 0.3
      const shake = t > -1.6 && t < 0.6 ? Math.sin(time * 38) * 0.06 : 0
      // gone once it is over the wall, and a new one grows where it stood
      const size = up > 190 ? Math.max(0, 1 - (up - 190) / 40) : Math.min(1, Math.max(0, t - c.from) / 0.5)
      live.set(c.i, c.x + Math.sin(t * 0.3) * Math.min(4, up * 0.05), up, c.z + shake, t < 0 ? c.x : c.x + t * c.spin, size, 0, t < 0 ? shake : t * c.spin * 0.7, shake)
    }
  })
  return { still, shine, signs, live, people, done() { still.build(s.root, { dress }); shine.build(s.root, { lit: true }); live.build(); letter(s.root, signs) } }
}
export type Built = ReturnType<typeof set>
/** A slab to stand on, level with the ground but for a hand's width. */
export const slab = (x: number, z: number, w: number, d: number, c: T.Color, up = 0.12): Draw => (q) => q.prism(rect(x - w / 2, z - d / 2, w, d), -0.6, up, c)
export { can, orb }
