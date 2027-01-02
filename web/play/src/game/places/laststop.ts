/**
 * The Last Stop: a diner at the edge of the hole in the middle of everything. Whatever isn't bolted down leaves, slowly, that way: napkins,
 * chairs, the road, and the coffee out of the sign. So the building is on chains, and so is everybody's ship.
 *
 *   Next to it is a fair, and across the road a lot for everybody who was expected: see lastlaugh.ts.
 *
 *   x: across. z: from the lot in the south (+) to the hole in the north (-). The room is from A to B along z, with its counter in the middle
 *   and all of its glass to the north, a round end in the west, and the kitchen in the east.
 */
import { tells, toldBy } from '@/state/learnt'
import * as T from 'three'
import { rect, turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { dice } from '@/rules/base/rough'
import { past, wants } from '@/rules/story/story'
import type { Shape } from '@/scene/people/aliens'
import { made } from '@/engine/paint/finishes'
import { giant } from '@/scene/people/giants'
import { still } from '@/scene/earth/land'
import type { Corner, Solid } from '@/engine/paint/solid'
import { bar, ring, thing } from '@/scene/space/surface'
import { did, story } from '@/state/story'
import { lastLaugh, MORE_LAMPS, taken } from './lastlaugh'
import { buy, type Maker, pick } from './towns'
import { can, orb } from '@/scene/kit/exoparts'
import { hull, type Kind, lathe } from '@/scene/kit/hulls'
import { atDistance, box, crowd, type Draw, letter, paint, Pile, poly, posed, say, sheet, type Sign, troupe, vivid } from '@/scene/kit/kit'

/** Its floor, its front and its back, its middle, how far out its round end goes, where its straight walls end in the west and in the east, where the kitchen begins, and how high the walls are and the roof. */
export const ROOM = { Y: 1.2, A: -46, B: -88, M: -67, R: 21, W: -46, E: 48, K: 30, wall: 15, top: 23 }
const { Y, A, B, M, R, W, E, K, wall: HIGH, top: TOP } = ROOM
const DOOR = 4.6
const [CHROME, STEEL, RED, WINE, CREAM, INK, TEAL, GOLD, TAR, WOOD] = ['#cfd9e0', '#8d99a8', '#e0413c', '#a82a3c', '#f6e8cc', '#241d30', '#3fb3a6', '#ffc24a', '#4a4062', '#9a5f3a'].map(paint)
const [WARM, PINK, MINT, AMBER, WHITE] = ['#ffe2a0', '#ff6f9c', '#7df0d0', '#ffab3d', '#fffaf0'].map(paint)
const COFFEE = paint('#7a4426')
const DARK = '#1d1526'

/** The way things go from here, by how far along they are, from 0 to 1. */
const PATH = new T.CatmullRomCurve3([[36, 2, -112], [44, 22, -190], [62, 74, -320], [88, 190, -520], [130, 420, -900]].map((p) => new T.Vector3(...(p as Corner))))
/** A chain from one spot to another, which hangs through by so much. Less than it should, out here. */
const chain = (q: Solid, a: Corner, b: Corner, sag = 1, size = 1, c = STEEL) => {
  const [p, r] = [new T.Vector3(...a), new T.Vector3(...b)]
  const n = Math.max(2, Math.round(p.distanceTo(r) / (1.5 * size)))
  const way = r.clone().sub(p).normalize()
  const lie = new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), way)
  for (let i = 0; i <= n; i++) { const u = i / n; const at = p.clone().lerp(r, u); q.add(new T.TorusGeometry(0.62 * size, 0.17 * size, 5, 9).scale(1.5, 1, 1).rotateX(i % 2 ? Math.PI / 2 : 0).applyQuaternion(lie).translate(at.x, at.y + Math.sin(u * Math.PI) * sag, at.z), c, 70) }
}
const anchor = (q: Solid, x: number, z: number, size = 1) => { can(q, x, 0, z, 2.2 * size, 0.9 * size, INK, 8, 1.7 * size); q.add(new T.TorusGeometry(0.9 * size, 0.28 * size, 6, 12).translate(x, 1.6 * size, z), STEEL, 60) }

export const laststop: Maker = function* (s, around) {
  const { sound } = around
  const [lot, shell, inner, far, neon, warm] = Array.from({ length: 6 }, () => new Pile())
  const signs: Sign[] = []
  const dress = vivid(0.2)
  yield

  // ---------- the outline of it: from the kitchen around to the kitchen ----------
  type Bit = { a: Point; b: Point; /** Out of the wall. */ out: Point; kind: 'glass' | 'door' | 'solid' }
  const rim: Point[] = []
  const STEP = 4.7
  for (let i = 0; i <= 20; i++) rim.push([E - i * STEP, A])
  for (let i = 1; i < 18; i++) { const a = (i / 18) * Math.PI; rim.push([W - Math.sin(a) * R, M + Math.cos(a) * R]) }
  for (let i = 0; i <= 20; i++) rim.push([W + i * STEP, B])
  const bits: Bit[] = rim.slice(1).map((b, i) => { const a = rim[i]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); const mid = (a[0] + b[0]) / 2; const south = a[1] === A && b[1] === A; return { a, b, out: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l].map((v) => -v) as Point, kind: south && Math.abs(mid) < DOOR ? 'door' : mid > K ? 'solid' : 'glass' } })
  /** Something along a bit of it, from u0 to u1, y0 to y1, and from so far out to so far out. */
  const slab = (q: Solid, { a, b, out }: Bit, y0: number, y1: number, d0: number, d1: number, c: T.Color, u0 = 0, u1 = 1, inked = false) => { const at = (u: number, d: number): Point => [a[0] + (b[0] - a[0]) * u + out[0] * d, a[1] + (b[1] - a[1]) * u + out[1] * d]; q.prism([at(u0, d0), at(u1, d0), at(u1, d1), at(u0, d1)], y0, y1, c, c, inked) }
  /** A line all around it, at a height and so far out. */
  const round = (q: Solid, y: number, d: number, thick: number, c: T.Color, skip = false) => { const at = (i: number): Corner => { const [p, r] = [bits[Math.max(0, i - 1)].out, bits[Math.min(bits.length - 1, i)].out]; const [x, z] = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2]; const l = Math.hypot(x, z) || 1; return [rim[i][0] + (x / l) * d, y, rim[i][1] + (z / l) * d] }; bits.forEach((o, i) => { if (!(skip && o.kind === 'door')) bar(q, at(i), at(i + 1), thick, c) }) }
  /** How high the roof is, so far from its middle. */
  const over = (r: number) => HIGH + (TOP - HIGH) * Math.cos((Math.min(R + 1.8, Math.abs(r)) / (R + 1.8)) * (Math.PI / 2))

  shell.put((q, f) => {
    // what it stands on, and the step up
    const slabs = made('concrete', '#8f86a2', { size: 3, wear: 2 })
    q.prism([[E + 2, A + 2], ...bits.map((o): Point => [o.b[0] + o.out[0] * 2, o.b[1] + o.out[1] * 2]), [E + 2, B - 2]], 0, Y - 0.35, slabs, slabs)
    q.prism(rect(-9, A + 1, 18, 8), 0, 0.6, slabs, slabs)
    const tile = made('tile', '#f3e2c4', { size: 1, wear: 1 })
    for (const o of bits) {
      if (o.kind === 'door') { slab(q, o, 11, HIGH, -0.5, 0.5, CHROME); continue }
      if (o.kind === 'solid') {
        slab(q, o, 0.4, HIGH, -0.5, 0.35, made('tile', '#f3e2c4', { size: 1.5, wear: 2 })); slab(q, o, 0.4, 3.6, 0.35, 0.6, RED); for (const y of [3.6, 10.8]) slab(q, o, y, y + 0.35, 0.3, 0.7, CHROME); continue
      }
      slab(q, o, 0.4, 4.6, 0, 0.5, RED); slab(q, o, 0.4, 4.6, -0.5, 0, tile)
      for (const y of [1.2, 2.1, 3]) slab(q, o, y, y + 0.3, 0.45, 0.72, CHROME)
      slab(q, o, 4.6, 5, -0.8, 0.9, CHROME, 0, 1, true); slab(q, o, 11.6, 12, -0.6, 0.7, CHROME, 0, 1, true); slab(q, o, 12, HIGH, -0.5, 0.5, WINE); for (let i = 0; i < 6; i++) slab(q, o, 12.2, 14.6, 0.5, 0.72, i % 2 ? CHROME : STEEL, i / 6 + 0.03, (i + 1) / 6 - 0.03)
      slab(q, o, 5, 11.6, -0.3, 0.45, CHROME, 0, 0.055); slab(q, o, 9.6, 9.85, -0.1, 0.25, CHROME); f.line([o.a[0], 5, o.a[1]], [o.a[0], 11.6, o.a[1]])
    }
    // the kitchen end
    q.prism(rect(E - 0.4, B, 0.9, A - B), 0.4, HIGH, tile, made('tile', '#f3e2c4', { size: 1.5, wear: 2 })); box(q, E + 0.5, 0.4, B, 0.25, 3.2, A - B, RED); box(q, E + 0.4, 0.4, -60, 0.6, 9.6, 5, STEEL); box(q, E + 0.9, 4.6, -56.4, 0.5, 0.4, 1, INK); for (const y of [3.6, 10.8]) box(q, E + 0.4, y, B, 0.45, 0.35, A - B, CHROME, false)
    round(q, HIGH, 1.4, 1.3, CHROME); round(q, HIGH + 1.1, 0.7, 0.8, RED)
    // chrome over the front half and the kitchen, and ribs over all of it
    const N = 12
    const panel = [made('plates', '#c3ced8', { size: 3, wear: 1 }), made('plates', '#d6dfe5', { size: 3, wear: 1 })]
    const at = (x: number, i: number): Corner => { const r = Math.cos((i / N) * Math.PI) * (R + 0.8); return [x, over(r), M + r] }
    for (let i = 0; i < N; i++) for (let k = 0; k < 20; k++) { const [x0, x1] = [W + k * STEP, W + (k + 1) * STEP]; if (i >= N / 2 - 1 && x0 < K - 2) continue; q.triangles([at(x0, i), at(x1, i), at(x1, i + 1), at(x0, i), at(x1, i + 1), at(x0, i + 1)], panel[(k + i) % 2]) }
    for (let k = 0; k <= 20; k += 1) for (let i = 0; i < N; i++) bar(q, at(W + k * STEP, i), at(W + k * STEP, i + 1), k % 4 ? 0.4 : 0.8, k % 4 ? STEEL : CHROME)
    const dome = (a: number, r: number): Corner => [W - Math.sin(a) * r, over(r), M + Math.cos(a) * r]
    for (let i = 0; i < 18; i++) { const [a, b] = [(i / 18) * Math.PI, ((i + 1) / 18) * Math.PI]; const rs = [R + 0.8, 17, 12, 7, 0.01]; for (let n = 0; n < 4; n++) { if (i < 9) q.triangles([dome(a, rs[n]), dome(b, rs[n]), dome(b, rs[n + 1]), dome(a, rs[n]), dome(b, rs[n + 1]), dome(a, rs[n + 1])], panel[(i + n) % 2]); bar(q, dome(a, rs[n]), dome(a, rs[n + 1]), i % 3 ? 0.4 : 0.8, i % 3 ? STEEL : CHROME); if (n) bar(q, dome(a, rs[n]), dome(b, rs[n]), 0.35, STEEL) } }
    for (const i of [5, 6, 8, 10]) bar(q, at(W, i), at(E, i), i === 6 ? 1.2 : 0.5, i === 6 ? RED : STEEL)
    // the gable over the kitchen
    for (let i = 0; i < N; i++) q.triangles([[E, HIGH, M], at(E, i), at(E, i + 1)], RED)
    // the porch: a round lip of chrome, on two posts that lean back
    q.prism([[-10, A], ...Array.from({ length: 13 }, (_, i): Point => [Math.cos(Math.PI - (i / 12) * Math.PI) * 10, A + 2 + Math.sin((i / 12) * Math.PI) * 8]), [10, A]], 11.6, 13, CHROME, RED); for (const k of [-1, 1]) bar(q, [k * 7, 0.6, A + 6.6], [k * 6, 11.6, A + 4], 0.6, CHROME)
    for (const k of [-1, 1]) { box(q, k * DOOR - 0.35, Y, A - 0.5, 0.7, 10, 1, CHROME); poly(q, [[k * DOOR, Y, A + 0.4], [k * (DOOR + 1.2), Y, A + 4], [k * (DOOR + 1.2), Y + 8.6, A + 4], [k * DOOR, Y + 8.6, A + 0.4]], RED); q.add(new T.CylinderGeometry(1.1, 1.1, 0.5, 14).rotateZ(Math.PI / 2).translate(k * (DOOR + 0.7), Y + 6.4, A + 2.2), WARM, 40) }
    // what is up there: pipes, a dish that listens for customers, and a chimney
    can(q, 40, 17, -72, 2, 15, STEEL, 14); can(q, 40, 31, -72, 2.8, 1, CHROME, 14); can(q, 34.6, 18, -78, 1.2, 9, STEEL, 12); box(q, 33, 19, -62, 5, 5, 6, made('plates', STEEL, { size: 2, wear: 2 }))
  })
  yield
  // chains, over the roof and down to the ground on both sides
  shell.put((q) => {
    for (const x of [-34, 22]) { const p = Array.from({ length: 9 }, (_, i): Corner => { const r = Math.cos((i / 8) * Math.PI) * (R + 1.4); return [x, over(r) + 0.9, M + r] }); for (let i = 1; i < 9; i++) chain(q, p[i - 1], p[i], 0, 0.95, WOOD); chain(q, p[0], [x + 2, 1.8, A + 20], 0.6, 0.95, WOOD); chain(q, p[8], [x, 1.8, B - 16], 0.6, 0.95, WOOD); anchor(q, x + 2, A + 20.6, 1.4); anchor(q, x, B - 16.6, 1.4) }
  })
  // light in tubes, three times around, and more of it over the door
  neon.put((q) => { round(q, HIGH - 0.5, 1.5, 0.42, PINK); round(q, HIGH + 0.7, 1.7, 0.42, AMBER); round(q, 4.8, 1.1, 0.26, MINT, true); for (let i = 0; i < 15; i++) { const a = Math.PI - (i / 14) * Math.PI; orb(q, Math.cos(a) * 9.6, 11.5, A + 2 + Math.sin(a) * 7.6, 0.4, WARM, 7) } })
  const pane = still(new T.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0.1, depthWrite: false, side: T.DoubleSide }))
  const glass = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(bits.filter((o) => o.kind === 'glass').flatMap(({ a, b }) => [a[0], 5, a[1], b[0], 5, b[1], b[0], 11.6, b[1], a[0], 5, a[1], b[0], 11.6, b[1], a[0], 11.6, a[1]])), 3))
  s.root.add(new T.Mesh(glass, pane))
  yield
  // walls, for whoever is not a napkin
  for (const { a, b, out, kind } of bits) if (kind !== 'door') s.wall((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, STEP + 0.3, 1, HIGH, (Math.atan2(out[0], out[1]) * -180) / Math.PI)
  s.wall(E, M, 1, A - B, HIGH)
  const indoors = (x: number, z: number) => (x > W && x < E + 1 && z > B - 1 && z < A + 1) || Math.hypot(x - W, z - M) < R + 1
  s.decks.push((x, z) => (indoors(x, z) ? [Y] : Math.abs(x) < 9 && z > A && z < A + 9 ? [0.6] : []))
  yield

  // ---------- the room ----------
  inner.put((q, f) => {
    const [light, dark] = [made('tile', '#f8ead0', { size: 2, wear: 1 }), made('tile', '#d8493f', { size: 2, wear: 1 })]
    for (let i = 0; i < 24; i++) for (let k = 0; k < 11; k++) { const [x, z] = [W + i * (76 / 19), B + k * (42 / 11)]; if (x < K - 0.1) q.flat(rect(x, z, 4, 42 / 11), () => Y, (i + k) % 2 ? light : dark) }
    // the round end has a star in it, as wide as it is
    const at = (r: number, a: number): Corner => [W - Math.sin(a) * r, Y, M + Math.cos(a) * r]
    for (let i = 0; i < 18; i++) for (let n = 0; n < 5; n++) { const [a, b, r0, r1] = [(i / 18) * Math.PI, ((i + 1) / 18) * Math.PI, n * 4.2, (n + 1) * 4.2]; q.triangles([at(r0, a), at(r1, a), at(r1, b), at(r0, a), at(r1, b), at(r0, b)], (i + n) % 2 ? made('tile', TEAL, { size: 2, wear: 1 }) : light) }
    q.flat(rect(K, B, E - K, A - B), () => Y, made('tile', '#c9d0cf', { size: 1, wear: 3 }))
    // the counter, forty-eight feet of it, and what has been put down on it
    const [c0, c1] = [-25, 23]
    box(q, c0, Y, -67.4, c1 - c0, 3.2, 2.8, made('tile', TEAL, { size: 1, wear: 1 })); for (let i = 0; i < 24; i++) box(q, c0 + 0.2 + i * 2, Y + 0.6, -64.6, 1.6, 2.2, 0.16, i % 2 ? CREAM : RED, false); box(q, c0 - 0.6, Y + 3.2, -68, c1 - c0 + 1.2, 0.4, 4.4, CREAM); box(q, c0 - 0.7, Y + 3.05, -68.1, c1 - c0 + 1.4, 0.3, 4.6, CHROME, false); box(q, c0, Y, -64.5, c1 - c0, 0.5, 1, CHROME, false)
    for (let i = 0; i < 11; i++) { const x = -23 + i * 4.4; can(q, x, Y, -61.6, 0.9, 0.2, CHROME, 12); can(q, x, Y, -61.6, 0.24, 2.2, CHROME, 8); can(q, x, Y + 2.1, -61.6, 1.2, 0.6, RED, 16); can(q, x, Y + 2, -61.6, 1.26, 0.2, CHROME, 16); const y = Y + 3.6; if (i % 3 === 0) { can(q, x, y, -65.6, 0.42, 0.75, WHITE, 12, 0.5); can(q, x, y + 0.7, -65.6, 0.44, 0.06, COFFEE, 12); q.add(new T.TorusGeometry(0.26, 0.09, 5, 9).translate(x + 0.55, y + 0.4, -65.6), WHITE, 60) } else if (i % 3 === 1) { can(q, x, y, -65.6, 1, 0.12, WHITE, 16, 1.1); for (let n = 0; n < 1 + (i % 4); n++) can(q, x, y + 0.12 + n * 0.2, -65.6, 0.8 - n * 0.05, 0.18, paint('#e0a254'), 12); box(q, x - 0.2, y + 0.3 + (i % 4) * 0.2, -65.8, 0.4, 0.2, 0.4, GOLD) } else { can(q, x - 0.3, y, -65.8, 0.22, 1, RED, 8, 0.16); can(q, x + 0.3, y, -65.8, 0.22, 0.9, GOLD, 8, 0.16); box(q, x - 0.9, y, -65, 0.8, 0.9, 0.4, CHROME) } }
    // under domes: a pie, half a pie, and a pie that has a look around
    for (const [x, n] of [[-15, 8], [-6, 4], [12, 8]]) { can(q, x, Y + 3.6, -66.8, 1.5, 0.2, CHROME, 18); for (let i = 0; i < n; i++) { const a = (i / 8) * Math.PI * 2; q.add(new T.CylinderGeometry(1.2, 1, 0.55, 3, 1, false, a, 0.72).translate(x, Y + 4.1, -66.8), i % 2 ? paint('#d98a4a') : paint('#e6a05c'), 30) } }
    for (const k of [-1, 1]) { orb(q, 12 + k * 0.4, Y + 4.8, -66.2, 0.32, WHITE); orb(q, 12 + k * 0.4, Y + 4.8, -65.94, 0.14, INK, 6) }
    // behind it, low enough that one sees the end over it: machines, cups by the dozen, and a till
    box(q, c0 + 3, Y, -75, 42, 3, 2.2, made('plates', CHROME, { size: 2, wear: 1 })); box(q, c0 + 2.8, Y + 3, -75.2, 42.4, 0.3, 2.6, STEEL)
    for (const x of [-18, 6]) { box(q, x, Y + 3.3, -74.8, 5, 2.6, 1.8, CHROME); for (let i = 0; i < 3; i++) { can(q, x + 0.9 + i * 1.6, Y + 5.9, -73.9, 0.6, 0.9, i ? COFFEE : STEEL, 12, 0.5); q.add(new T.SphereGeometry(0.62, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(x + 0.9 + i * 1.6, Y + 6.8, -73.9), CHROME, 50) } box(q, x + 0.3, Y + 4, -73, 4.4, 0.8, 0.1, INK, false) }
    for (let i = 0; i < 16; i++) can(q, -10 + (i % 8) * 1.1, Y + 3.3 + Math.floor(i / 8) * 0.7, -74, 0.42, 0.66, i % 5 ? WHITE : TEAL, 9, 0.48); box(q, 0.4, Y + 3.3, -74.8, 2.4, 1.6, 1.8, RED); poly(q, [[0.4, Y + 4.9, -73.2], [2.8, Y + 4.9, -73.2], [2.8, Y + 6.2, -74.4], [0.4, Y + 6.2, -74.4]], GOLD)
    // booths, along both sides
    const booth = (x: number, z: number, k: number) => { const [a, b] = k > 0 ? [z - 4.4, z] : [z, z + 4.4]; box(q, x - 1.5, Y + 2.5, a, 3, 0.35, 4.4, CREAM); box(q, x - 1.6, Y + 2.45, a - 0.1, 3.2, 0.2, 4.6, CHROME, false); can(q, x, Y, (a + b) / 2, 0.3, 2.5, CHROME, 8); for (const e of [-1, 1]) { box(q, x + e * 3 - 0.95, Y, a, 1.9, 1.6, 4.4, RED); box(q, x + e * 4.1 - 0.35, Y, a, 0.7, 4.8, 4.4, WINE); box(q, x + e * 4.1 - 0.45, Y + 4.7, a, 0.9, 0.3, 4.4, CHROME, false); for (let n = 1; n < 4; n++) f.line([x + e * 3.74, Y + 1.7, a + n * 1.1], [x + e * 3.74, Y + 4.6, a + n * 1.1]) } can(q, x, Y + 2.85, (a + b) / 2 + k, 0.18, 0.9, RED, 7); can(q, x + 0.6, Y + 2.85, (a + b) / 2, 0.36, 0.6, WHITE, 10, 0.42) }
    for (const x of SOUTH) booth(x, A - 1, 1); for (const x of NORTH) booth(x, B + 1, -1)
    // the wall of the kitchen, with a hole in it, and tickets
    const [t, l] = [made('tile', TEAL, { size: 1, wear: 1 }), K - 0.4]
    box(q, l, Y, B, 0.8, 3.4, A - B, t, false); box(q, l, 11, B, 0.8, 6, A - B, t, false); for (const [z, d] of [[B, 9], [-60, 3], [-52, 6]]) box(q, l, Y + 3.4, z, 0.8, 7, d, t, false); box(q, l - 0.9, Y + 3.3, -79, 2.4, 0.4, 19, CHROME); box(q, l - 0.2, 10.8, -79.2, 1.2, 0.5, 19.4, CHROME); for (let i = 0; i < 9; i++) q.triangles([[l - 0.3, 10.8, -77 + i * 1.8], [l - 0.3, 10.8, -76 + i * 1.8], [l - 0.3, 9.4 + (i % 3) * 0.3, -76 + i * 1.8], [l - 0.3, 10.8, -77 + i * 1.8], [l - 0.3, 9.4 + (i % 3) * 0.3, -76 + i * 1.8], [l - 0.3, 9.4 + (i % 3) * 0.3, -77 + i * 1.8]], i % 2 ? WHITE : paint('#ffd9c0')); for (const z of [-76, -72, -66]) { can(q, l - 0.2, Y + 3.7, z, 0.9, 0.12, WHITE, 14, 1); orb(q, l - 0.2, Y + 4, z, 0.55, z < -70 ? paint('#d98a4a') : paint('#8dc84a'), 9, 0.5) }
    // in there: a stove, a hood, and pans
    box(q, 37, Y, B + 0.6, 10, 3.4, 4, STEEL); box(q, 44, Y, -80, 3.4, 3.4, 16, STEEL); for (let i = 0; i < 4; i++) { can(q, 45.6, Y + 3.4, -78 + i * 4, 1.2, 0.3 + (i % 2) * 1.6, INK, 14); if (i % 2 === 0) bar(q, [44.6, Y + 3.7, -78 + i * 4], [42.4, Y + 4, -78 + i * 4], 0.24, INK) } poly(q, [[42.5, 11, -82], [42.5, 11, -62], [47.4, 13.6, -64], [47.4, 13.6, -80]], CHROME); bar(q, [36, 12, -80], [36, 12, -60], 0.2, CHROME); for (let i = 0; i < 7; i++) { bar(q, [36, 12, -79 + i * 2.9], [36, 10.6, -79 + i * 2.9], 0.14, STEEL); q.add(new T.CylinderGeometry(0.9, 0.7, 0.4, 12).rotateZ(Math.PI / 2).translate(36, 9.8, -79 + i * 2.9), i % 2 ? paint('#c97a4a') : INK, 40) }
    box(q, 33, Y, A - 5, 6, 9, 4, STEEL); f.line([36, Y, A - 5.05], [36, Y + 9, A - 5.05])
    // the jukebox, which was here first
    const [jx, jz] = JUKE
    q.prism(rect(jx - 1.4, jz - 2.6, 2.8, 5.2), Y, Y + 5.4, paint('#7a4ac0')); q.add(new T.CylinderGeometry(2.6, 2.6, 2.8, 24, 1, false, 0, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(jx, Y + 5.4, jz), paint('#7a4ac0'), 40); box(q, jx + 1.3, Y + 0.6, jz - 1.8, 0.3, 2, 3.6, INK); for (let i = 0; i < 6; i++) box(q, jx + 1.5, Y + 0.7, jz - 1.6 + i * 0.56, 0.12, 1.8, 0.24, GOLD, false); q.add(new T.CylinderGeometry(1.4, 1.4, 0.14, 20).rotateZ(Math.PI / 2).translate(jx + 1.44, Y + 5, jz), INK, 40); q.add(new T.CylinderGeometry(0.5, 0.5, 0.18, 14).rotateZ(Math.PI / 2).translate(jx + 1.46, Y + 5, jz), RED, 40)
    // hats and coats of those who only went out for a moment
    can(q, -8, Y, A - 3, 1, 0.2, WOOD, 10); bar(q, [-8, Y, A - 3], [-8, Y + 6.4, A - 3], 0.26, WOOD); for (let i = 0; i < 4; i++) { const a = i * 1.57; bar(q, [-8, Y + 5.6, A - 3], [-8 + Math.sin(a), Y + 6.3, A - 3 + Math.cos(a)], 0.16, WOOD); if (i < 3) q.add(new T.ConeGeometry(0.7, 2.8, 8, 1, true).scale(1, 1, 0.5).translate(-8 + Math.sin(a) * 1.1, Y + 4.8, A - 3 + Math.cos(a) * 1.1), [WINE, TEAL, GOLD][i], 40) } can(q, -8, Y + 6.3, A - 3, 0.6, 0.7, INK, 12); can(q, -8, Y + 6.2, A - 3, 1, 0.12, INK, 14)
  })
  warm.put((q) => { // lamps over the counter, each a bell with a bulb, and the arch of the jukebox
    for (let i = 0; i < 6; i++) orb(q, -20 + i * 8, 11.2, -66, 0.7, WARM, 10)
    for (const [r, c] of [[2.9, AMBER], [2.45, PINK], [2, MINT]] as const) for (let i = 0; i < 16; i++) { const p = (k: number): Corner => { const a = (k / 16) * Math.PI; return [JUKE[0] + 1.5, Y + 5.4 + Math.sin(a) * r, JUKE[1] + Math.cos(a) * r] }; bar(q, p(i), p(i + 1), 0.24, c) }
    for (const x of [...SOUTH, ...NORTH]) orb(q, x, 9.3, x === NORTH[3] || SOUTH.includes(x) ? (SOUTH.includes(x) ? A - 3.2 : B + 3.2) : B + 3.2, 0.5, WARM, 9)
    for (let i = 0; i < 3; i++) q.add(new T.ConeGeometry(0.5, 1.2, 6).translate(45.6, Y + 4.2, -78 + i * 8), AMBER, 40)
    sheet(q, 34, 12.6, B + 1, 12, 0.5, WHITE)
  })
  inner.put((q) => { for (let i = 0; i < 6; i++) { const x = -20 + i * 8; bar(q, [x, over(1), -66], [x, 12.6, -66], 0.14, INK); q.add(new T.ConeGeometry(1.9, 1.7, 16, 1, true).translate(x, 12, -66), i % 2 ? RED : TEAL, 40) } for (const [xs, z] of [[SOUTH, A - 3.2], [NORTH, B + 3.2]] as const) for (const x of xs) { bar(q, [x, 14, z], [x, 10.4, z], 0.12, INK); q.add(new T.ConeGeometry(1.3, 1.2, 14, 1, true).translate(x, 9.9, z), GOLD, 40) } })
  s.wall(-1, -66, 49.4, 4.4, 5); s.wall(-1, -74, 42.4, 2.6, 5); s.wall(K, (B - 60) / 2 - 0, 1, -B - 60, HIGH); s.wall(K, -49, 1, 6, HIGH); s.wall(K, -58.5, 1, 3, HIGH); s.wall(JUKE[0], JUKE[1], 3, 5.4, 9); s.wall(45.6, -72, 3.6, 16, 5); s.wall(42, B + 2.6, 10, 4.4, 5); s.wall(36, A - 3, 6, 4, 11); s.wall(-8, A - 3, 1.4, 1.4, 8)
  for (const x of SOUTH) s.wall(x, A - 3.2, 9, 4.6, 6); for (const x of NORTH) s.wall(x, B + 3.2, 9, 4.6, 6)
  for (const [x, z, c, reach, k] of [[-14, -62, '#ffdca0', 58, 0.85], [-52, M, '#ffb0c8', 40, 0.8], [39, -70, '#fff0d0', 34, 0.8]] as const) s.lamp(x, 12.6, z, c, reach, k)
  s.lamp(0, 17, A + 18, '#ffb07a', 90, 0.7)
  yield

  // ---------- who works here, and who has nowhere else to be ----------
  const up = <F extends { alien: { root: T.Object3D } }>(f: F) => { f.alien.root.position.y = Y; return f }
  const dolores = up(s.someone('Dolores', 'bowl', '#ff9a6a', '#53c4b4', -3, -70.4, 0, ['Coffee, hon? It is the last pot. It is always the last pot', 'Table four has the best view of the hole. Nobody looks at it after the pancakes', 'Take your time, hon. There is a lot of it here', 'The coffee on the sign? Real coffee. We refill it on Sundays'], Math.PI))
  const breakfast = buy(7, () => { sound.munch(); dolores.talk = 2; say(pick(['Two eggs, over the edge of everything. Very good', 'The pancake is as wide as the plate, and then somehow a little wider', 'You ask for the bill. It has been paid, says Dolores, by you, later'])) })
  s.act(-3, -60, 6, () => (wants(story(), 'spoon:ask') ? 'E: ask about somebody small, with one shoe' : tells('Dolores') ? 'E: ask about table four' : 'E: order breakfast, $7'), () => { if (!wants(story(), 'spoon:ask')) { const told = toldBy('Dolores'); if (!told) return breakfast(); dolores.talk = 4; return say(`Dolores: “${told}”`) } dolores.talk = 3; did('spoon:ask') })
  s.act(JUKE[0] + 4, JUKE[1], 5, 'E: put a coin in the jukebox, $1', buy(1, () => { ;[4, 4, 5, 7, 7, 5, 4, 2].forEach((n, i) => s.later(i * 0.24, () => (n > 4 ? sound.coin() : sound.beep(false)))); say(pick(['A slow one. Outside, a star goes over the edge, in time with it', 'One for walking: “…and left, and right.” The record begins in the middle. Nobody here knows the beginning'])) }))
  yield
  // a booking for four hundred, once there is reason to think that they are on their way
  const plates = thing((q) => { for (const [xs, z] of [[SOUTH, A - 3.2], [NORTH, B + 3.2]] as const) for (const x of xs) for (const k of [-1, 1]) { can(q, x + k * 0.8, Y + 2.86, z + k * 0.7, 0.62, 0.07, WHITE, 16); can(q, x + k * 0.8, Y + 2.92, z + k * 0.7, 0.4, 0.03, CREAM, 14); bar(q, [x + k * 0.8 - 0.35, Y + 2.9, z + k * 0.7 + 0.8], [x + k * 0.8 + 0.4, Y + 2.9, z + k * 0.7 + 0.8], 0.07, CHROME) } })
  const back = () => past(story(), 'slow') || (story().at.slow?.[3] ?? 0) > 0
  s.root.add(plates)
  s.turns.push(() => { plates.visible = back(); waiter.lines = back() ? COUNTED : MISSING })
  s.act(NORTH[3], B + 8, 5, () => (wants(story(), 'spoon:back') ? 'E: put the spoon down' : 'E: sit down at table four'), () => { if (wants(story(), 'spoon:back')) { sound.coin(); dolores.talk = waiter.talk = 3; return void did('spoon:back') } sound.tock(0.4); say(pick(['A whole sun goes over, without a sound. Somebody claps', 'You see the back of your own head, far off, at table four', 'It is very quiet. Then somebody asks for the ketchup', 'You sit for a minute. The clock says it was a week'])) })
  up(s.someone('The fry cook', 'squid', '#c98bff', '#fff6e0', 38, -70, 0, ['Six orders at once. That is what the arms are for', 'I flip it here, and it comes down when it wants to', 'Do not stand by the back door. The back door is not always there'], Math.PI / 2))
  yield
  // it counts the spoons, up and down, all night
  const waiter = up(s.someone('Clatterbox', 'waiter', '#cfd6dc', '#e8384f', 16, -56, 0, MISSING))
  s.turns.push((_, t) => { if (waiter.talk > 0) return; const x = Math.sin(t * 0.22) * 22; waiter.alien.root.rotation.y = x > waiter.x ? -Math.PI / 2 : Math.PI / 2; waiter.x = x; waiter.home = waiter.to = [x, waiter.z]; waiter.alien.root.position.x = x })
  const regulars: [string, Shape, string, number, string[]][] = [
    ['Somebody early', 'stilt', '#8fd66a', -18.6, ['I have been here before. I have been here after, too', 'Do not order the fish. You will not order the fish']],
    ['Somebody’s grandmother', 'block', '#7ac8ff', 7.8, ['I knit. Out there it gets longer by itself', 'Eat something. You look stretched']],
    ['The last accountant', 'squid', '#d98bff', 16.6, ['It all adds up in the end. I checked. That is what worries me']],
  ]
  for (const [name, shape, skin, x, lines] of regulars) up(s.someone(name, shape, skin, '#5a46a0', x, -59, 0, lines, 0))
  yield
  // she needs two seats and a low lamp
  const constance = giant('constance', { seed: 3 })
  constance.root.position.set(-48, Y, -78); constance.root.rotation.y = -0.5
  s.root.add(constance.root); s.pushes.push(constance.push)
  let [said, talks] = [0, 0]
  s.act(-44, -72, 6, `E: talk to ${constance.name}`, () => { talks = 3; const l = ['They gave me the large booth. It is the end of the room', 'I ordered in spring. Which spring, I could not say', ...constance.says]; say(`${constance.name}: “${l[said++ % l.length]}”`) })
  yield

  // ---------- the lot ----------
  lot.put((q, f) => {
    const [tar, worn] = [made('concrete', TAR, { size: 5, wear: 3 }), made('concrete', '#574c72', { size: 5, wear: 2 })]
    q.flat([[-118, -30], [-104, 44], [-60, 66], [70, 66], [112, 46], [122, -30], [104, -44], [-100, -44]], () => 0.06, tar)
    q.flat([[-15, A + 9], [-17, 40], [-13, 66], [15, 66], [17, 40], [13, A + 9]], () => 0.1, worn)
    // bays for every kind of ship: long, round, and one for whoever has no idea
    const line = (a: Point, b: Point, w = 0.5, c = CREAM) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); const [u, v] = [(-(b[1] - a[1]) / l) * w, ((b[0] - a[0]) / l) * w]; q.triangles([[a[0] + u, 0.15, a[1] + v], [b[0] + u, 0.15, b[1] + v], [b[0] - u, 0.15, b[1] - v], [a[0] + u, 0.15, a[1] + v], [b[0] - u, 0.15, b[1] - v], [a[0] - u, 0.15, a[1] - v]], c) }
    for (const k of [-1, 1]) { for (let i = 0; i < 4; i++) line([k * (24 + i * 27), -26], [k * (30 + i * 27), 6]); for (let i = 0; i < 4; i++) line([k * (24 + i * 24), 22], [k * (28 + i * 24), 52]) }
    for (const [x, z, r] of SHIPS.filter((o) => o[4] === 'round').map((o) => [o[2], o[3], 14])) for (let i = 0; i < 24; i++) { const [a, b] = [i, i + 0.7].map((v) => (v / 24) * Math.PI * 2); line([x + Math.sin(a) * r, z + Math.cos(a) * r], [x + Math.sin(b) * r, z + Math.cos(b) * r], 0.35) }
    // light that falls on it: out of every window, and under every lamp
    const [pool, more] = [made('concrete', '#8a6480', { size: 5, wear: 3 }), made('concrete', '#b98274', { size: 5, wear: 3 })]
    for (let i = 0; i < 18; i++) { const x = -44 + i * 4.7; if (Math.abs(x + 1.8) < 9) continue; q.flat([[x, A + 2.2], [x + 3.7, A + 2.2], [x * 1.12 + 4.4, A + 13], [x * 1.12, A + 13]], () => 0.12, pool) }
    q.flat([[-8, A + 9], [8, A + 9], [13, A + 24], [-13, A + 24]], () => 0.12, more)
    for (const [x, z] of LAMPS) q.flat(ring(18, 1).map(([a, b]): Point => [x + a * 9, z - 13 + b * 6.6]), () => 0.13, pool)
    // an arrow to the door, and one that is only honest
    for (const [z, c] of [[6, GOLD], [-10, GOLD], [-26, GOLD]] as const) q.flat([[-3.4, z + 1], [0, z - 4], [3.4, z + 1], [3.4, z + 3.4], [0, z - 1.4], [-3.4, z + 3.4]], () => 0.15, c)
    // cracks, all of them that way
    const roll = dice(12)
    for (let i = 0; i < 34; i++) { const [x, z] = [(roll() - 0.5) * 200, 50 - roll() * 84]; let p: Corner = [x, 0.17, z]; for (let n = 0; n < 4; n++) { const r: Corner = [p[0] + (roll() - 0.4) * 3, 0.17, p[2] - 1.5 - roll() * 3]; f.line(p, r); p = r } }
    // the road: in from the west behind the ships, past the kitchen, and away
    const way = new T.CatmullRomCurve3([[-250, 0, 78], [-120, 0, 76], [10, 0, 80], [120, 0, 64], [146, 0, 0], [122, 0, -60], [70, 0, -96], [36, 0, -118]].map((p) => new T.Vector3(...(p as Corner)))).getPoints(70)
    for (let i = 1; i < way.length; i++) { const side = (w: number, n: number): Corner => { const d = way[Math.min(way.length - 1, n + 1)].clone().sub(way[Math.max(0, n - 1)]).normalize(); return [way[n].x - d.z * w, 0.08, way[n].z + d.x * w] }; const band = (w0: number, w1: number, y: number, c: T.Color) => { const p = [side(w0, i - 1), side(w1, i - 1), side(w1, i), side(w0, i)].map(([x, , z]): Corner => [x, y, z]); q.triangles([p[0], p[1], p[2], p[0], p[2], p[3]], c) }; band(-10, 10, 0.12, tar); for (const k of [-1, 1]) band(k * 9.2, k * 8.6, 0.19, CREAM); if (i % 2) band(-0.4, 0.4, 0.19, GOLD) }
    // behind the house: a deck to stand on and think it over
    q.flat([[-70, B - 4], [26, B - 4], [20, -124], [-20, -132], [-62, -122]], () => 0.07, made('planks', '#9a7a68', { size: 1, wear: 2 }))
  })
  yield
  // the edge of the deck, a coin telescope, tables, and the last bin
  lot.put((q) => {
    const p: Point[] = [[-62, -122], [-41, -127], [-20, -132], [0, -128], [20, -124]]
    for (let i = 0; i < p.length; i++) { can(q, p[i][0], 0, p[i][1], 0.5, 4.2, CHROME, 8); if (i) for (const y of [2.2, 3.9]) bar(q, [p[i - 1][0], y, p[i - 1][1]], [p[i][0], y, p[i][1]], 0.36, y > 3 ? RED : CHROME) }
    can(q, -8, 0, -122, 1, 0.4, INK, 12); can(q, -8, 0.4, -122, 0.4, 3.6, CHROME, 10); q.add(new T.SphereGeometry(1.3, 14, 10).translate(-8, 5, -122), RED, 50); for (const k of [-0.6, 0.6]) q.add(new T.CylinderGeometry(0.36, 0.5, 2.2, 10).rotateX(Math.PI / 2 + 0.3).translate(-8 + k, 5.6, -123.2), CHROME, 40)
    for (const [x, z] of [[-44, -108], [-28, -114]]) { can(q, x, 0, z, 0.4, 3, CHROME, 8); can(q, x, 3, z, 2.6, 0.3, RED, 20); can(q, x, 3, z, 0.16, 6, WOOD, 7); q.add(new T.ConeGeometry(4.4, 1.8, 10, 1, true).rotateX(-0.28).translate(x, 9.4, z - 0.6), TEAL, 30); for (let i = 0; i < 3; i++) { const [a, b] = turned(x, z, i * 120, [0, 4]); can(q, a, 0, b, 0.9, 1.7, WOOD, 10) } }
  })
  s.wall(-41, -127, 43, 0.8, 5, 13.4); s.wall(0, -128, 41, 0.8, 5, -11.3); for (const [x, z] of [[-44, -108], [-28, -114]]) s.wall(x, z, 4, 4, 5); s.wall(-8, -122, 2, 2, 7)
  s.act(-8, -118, 6, 'E: put a coin in the telescope, $1', buy(1, () => { sound.coin(); say(pick(['A chair. A long way off, and still falling', 'Your own ship, arriving. You wave. You remember somebody waving', 'Spoons. Hundreds of them. So that is where', 'It shows only black, and then the black looks back'])) }))
  signs.push({ text: 'NO DIVING', high: 2, ink: '#fff6d8', under: '#a82a3c', at: [-41, 6, -126.4], turn: -0.23, both: true })
  yield

  yield* lastLaugh(s, around, lot, neon, signs)
  yield

  // where it ends: a chain on posts all the way around, for whoever isn't on one. It hangs towards the hole, like everything
  s.bound(ENDS, pick(['The chain is there for you. Everybody else has one of their own', 'Past the chain it is only downhill, in every direction']))
  const posts = ENDS.flatMap((a, i): Point[] => { const b = ENDS[(i + 1) % ENDS.length]; const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 26)); return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]) })
  lot.put((q) => posts.forEach(([x, z], i) => {
    const [u, w] = posts[(i + 1) % posts.length]
    can(q, x, 0, z, 1.5, 0.5, INK, 8); bar(q, [x, 0, z], [x, 5, z - 0.9], 0.8, i % 2 ? RED : CREAM)
    const at = (k: number) => new T.Vector3(x + (u - x) * k, 4.2 + Math.sin(k * Math.PI) * 0.4, z + (w - z) * k - 0.75 - Math.sin(k * Math.PI) * 2.2)
    for (let k = 0; k < 11; k++) { const [a, b] = [at(k / 11), at((k + 1) / 11)]; q.add(new T.TorusGeometry(0.62, 0.2, 4, 7).scale(1.75, 1, 1).rotateX(k % 2 ? Math.PI / 2 : 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), b.clone().sub(a).normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), STEEL, 60) }
  }))
  lot.put((q) => { for (const [x, z, half, high] of [[56, ENDS[0][1] + 0.6, 5.7, 9.4], [0, 331.4, 8.5, 8.8]]) for (const k of [-1, 1]) bar(q, [x + k * half, 0, z], [x + k * half, high, z], 0.6, WOOD) })
  neon.put((q) => posts.forEach(([x, z], i) => { if (i % 4 === 0) orb(q, x, 5.7, z - 1, 0.8, AMBER, 8) }))
  signs.push({ text: 'END OF THE CHAIN', high: 1.8, ink: '#241d30', under: '#ffc24a', at: [56, 8, ENDS[0][1] + 1], most: 22, both: true }, { text: 'NOT RESPONSIBLE FOR WHAT LEAVES', high: 1.4, ink: '#fff6d8', under: '#a82a3c', at: [0, 7.6, 331], turn: Math.PI, most: 26, both: true })
  yield

  // ---------- ships, each on its chain ----------
  for (const [kind, c, x, z, , turn, d, y] of SHIPS) {
    const h = hull(kind, c, d)
    if (y) continue
    lot.put(h.body, x, 0.1, z, turn); neon.put(h.lamps, x, 0.1, z, turn)
    s.things.push({ o: new T.Group(), kind: 'fixture', x, z, r: h.r * 0.72 })
    const [a, b] = [x + (x > 0 ? -1 : 1) * h.r * 0.6, z + h.r * 0.7]
    lot.put((q) => { anchor(q, a, b, 0.9); chain(q, [a, 1.8, b], [x, Math.min(5, h.high * 0.4), z], 0.5, 0.7) })
  }
  yield
  // two who took the chain at its word
  const loose = SHIPS.filter((o) => o[7])
  loose.forEach(([kind, c, x, z, , turn, d, y = 0, tip = 0], i) => {
    const h = hull(kind, c, d)
    const g = new T.Group()
    new Pile().put(h.body).build(g, { dress }); new Pile().put(h.lamps).build(g, { lit: true })
    g.rotation.set(tip, turn, 0, 'YXZ'); g.position.set(x, y, z)
    s.root.add(g)
    s.turns.push((_, t) => { g.position.y = y + Math.sin(t * 0.4 + i) * 0.35; g.rotation.x = tip + Math.sin(t * 0.31 + i) * 0.015 })
    lot.put((q) => { anchor(q, x, z + 13, 1.2); chain(q, [x, 2, z + 13], [x, y + 3, z + 3], 0, 0.9) })
    s.wall(x, z + 13, 3, 3, 3)
  })
  yield

  // ---------- gas, and a bus that waits for whoever is done ----------
  lot.put((q, f) => {
    const [gx, gz] = GAS
    q.prism(rect(gx - 9, gz - 2.4, 18, 4.8), 0, 0.5, CREAM, made('checker', RED, { size: 1 }))
    for (const k of [-5, 5]) { const x = gx + k; q.prism(ring(10, 1.7).map(([a, b]): Point => [x + a, gz + b * 0.7]), 0.5, 7, RED); box(q, x - 1.1, 4, gz + 1.1, 2.2, 2, 0.2, CREAM); f.line([x - 0.7, 5, gz + 1.34], [x + 0.5, 5.5, gz + 1.34]); can(q, x, 7, gz, 0.6, 0.6, CHROME, 10); box(q, x - 1.3, 1.6, gz + 1.1, 2.6, 0.4, 0.3, CHROME); const h = [[1.6, 5], [2.8, 3.4], [2.6, 1.6], [1.8, 2.6]].map(([a, b]): Corner => [x + a, b, gz + 0.4]); for (let i = 1; i < 4; i++) bar(q, h[i - 1], h[i], 0.28, INK) }
    for (const k of [-8, 8]) bar(q, [gx + k, 0.5, gz], [gx + k * 0.8, 15, gz - 2], 0.7, CHROME)
    q.prism([[gx - 13, gz - 9], [gx + 13, gz - 9], [gx + 11, gz + 6], [gx - 11, gz + 6]], 15, 16.2, CREAM, RED); for (const x of [-5, 5]) q.flat(ring(10, 0.9).map(([a, b]): Point => [gx + x + a, gz + b]), () => 14.96, WARM, true)
    // a stop for a bus, and a bench nobody has sat down on for long
    const [bx, bz] = BUS
    bar(q, [bx, 0, bz], [bx, 12, bz - 1], 0.4, CHROME); q.add(new T.CylinderGeometry(2, 2, 0.4, 20).rotateX(Math.PI / 2).translate(bx, 12, bz - 1), GOLD, 40); box(q, bx - 9, 1.6, bz - 1, 7, 0.4, 2, WOOD); for (const x of [-8, -3]) box(q, bx + x, 0, bz - 0.8, 0.5, 1.6, 1.6, INK)
  })
  neon.put((q) => { const [gx, gz] = GAS; for (const k of [-5, 5]) q.add(new T.SphereGeometry(1.5, 16, 11).translate(gx + k, 8.9, gz), k > 0 ? MINT : WARM, 60); for (let i = 0; i < 12; i++) orb(q, gx - 11 + i * 2, 15.2, gz + 6.2, 0.4, i % 2 ? PINK : WARM, 7) })
  s.wall(...GAS, 19, 5, 9); s.wall(BUS[0] - 5.5, BUS[1], 7, 2, 1.8)
  s.act(GAS[0], GAS[1] + 5, 6, 'E: fill it up, $12', buy(12, () => { sound.pour(); say(pick(['The pump counts backwards. It stops at the day you were born', 'It smells like gas. It is not gas', 'You ask what is in it. The pump says: PROBABLY'])) }))
  signs.push({ text: 'GAS. PROBABLY', high: 2.6, ink: '#ffe9b8', at: [GAS[0], 17.8, GAS[1] + 5.4], under: DARK }, { text: '9', high: 3.4, ink: '#241d30', at: [BUS[0], 12, BUS[1] - 0.7] }, { text: 'STOPS ON REQUEST. SO DOES TIME', high: 1.3, ink: '#241d30', under: '#f6e8cc', hand: true, at: [BUS[0], 7.6, BUS[1] - 0.4] })
  const nine = giant('nine', { seed: 2 })
  nine.root.position.set(BUS[0] + 6, 0, BUS[1] - 15); nine.root.rotation.y = 1.25
  s.root.add(nine.root); s.pushes.push(nine.push)
  let calls = 0
  s.act(BUS[0], BUS[1] + 3, 6, `E: ask ${nine.name}`, () => { calls = 3; const l = ['End of the line. Everybody out. No? Then nobody out', ...nine.says]; say(`${nine.name}: “${l[said++ % l.length]}”`) })
  s.turns.push((dt) => { talks = Math.max(0, talks - dt); calls = Math.max(0, calls - dt); constance.tick(dt, 0, talks > 0); nine.tick(dt, 0, calls > 0) })
  yield

  // ---------- the sign. One sees it from orbit, and it is a cup of coffee ----------
  const [sx, sz] = [-58, -99]
  shell.put((q) => {
    for (const [x, z] of [[-7, 0], [7, 0], [0, -7]]) { bar(q, [sx + x, 0, sz + z], [sx + x * 0.2, 86, sz + z * 0.2], 1.5, CHROME); anchor(q, sx + x, sz + z, 1.2) }
    for (let i = 1; i < 11; i++) { const k = (y: number) => 1 - (y / 86) * 0.8; const [a, b] = [i * 7.4, i * 7.4 + 7]; const p = (n: number, y: number): Corner => [sx + [-7, 7, 0][n % 3] * k(y), y, sz + [0, 0, -7][n % 3] * k(y)]; for (let n = 0; n < 3; n++) { bar(q, p(n, a), p(n + 1, a), 0.5, STEEL); bar(q, p(n, a), p(n + 1, b), 0.4, STEEL) } }
    // three boards, none of which was meant for the other two
    for (const [y, w, h, c, turn] of BOARDS) { const g = (x: number, v: number, z: number): Corner => { const [a, b] = [x * Math.cos(turn) - v * Math.sin(turn), x * Math.sin(turn) + v * Math.cos(turn)]; return [sx + a, y + b, sz + 3 + z] }; for (const [z, d, e] of [[0, 0, c], [-2.4, 0, c], [0.1, -1, WINE]] as const) if (d === 0) poly(q, [g(-w / 2, -h / 2, z), g(w / 2, -h / 2, z), g(w / 2, h / 2, z), g(-w / 2, h / 2, z)], e); for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]] as const) { poly(q, [g((a[0] * w) / 2, (a[1] * h) / 2, 0), g((b[0] * w) / 2, (b[1] * h) / 2, 0), g((b[0] * w) / 2, (b[1] * h) / 2, -2.4), g((a[0] * w) / 2, (a[1] * h) / 2, -2.4)], CHROME); bar(q, g((a[0] * w) / 2, (a[1] * h) / 2, 0), g((b[0] * w) / 2, (b[1] * h) / 2, 0), 0.9, CHROME) } }
    // the cup, tipped over the way everything tips here
    const tip = (g: T.BufferGeometry) => g.rotateZ(-0.66).rotateX(0.16).translate(sx, 88, sz)
    lathe(q, [[0, 0], [5, 0], [5.6, 0.8], [8.6, 5], [10.4, 10], [11, 15], [10.2, 15], [9.6, 10.4]], WHITE, 30, tip); lathe(q, [[10.62, 10.6], [10.98, 13.2], [11.06, 13.2]], RED, 30, tip); q.add(tip(new T.TorusGeometry(3.8, 1, 9, 20).translate(-12, 8, 0)), WHITE, 60); lathe(q, [[3, -0.8], [13, 0], [14.6, 1.2], [13, 0.9], [3, 0]], WHITE, 30, tip)
    q.add(tip(new T.CylinderGeometry(10.2, 10.2, 0.4, 30).translate(0, 13.6, 0)), COFFEE, 40)
  })
  neon.put((q) => {
    // arrow, down and around to the door
    const p: Corner[] = [[-15, 80, 4], [-24, 74, 5], [-27, 60, 5], [-26, 44, 5], [-19, 33, 6], [-4, 29.5, 7], [14, 28.5, 8]].map(([x, y, z]): Corner => [sx + x, y, sz + z])
    const way = new T.CatmullRomCurve3(p.map((v) => new T.Vector3(...v))).getPoints(26)
    way.forEach((v, i) => orb(q, v.x, v.y, v.z, 0.85, i % 2 ? AMBER : WARM, 8)); const e = way[way.length - 1]; for (const k of [-1, 1]) for (let i = 1; i < 5; i++) orb(q, e.x - i * 1.6, e.y + 0.3 + k * i * 1.4, e.z, 0.85, AMBER, 8)
    for (const [y, w, h, , turn] of BOARDS) for (const k of [-1, 1]) for (let i = 0; i <= w / 2.6; i++) { const [x, v] = [-w / 2 + i * 2.6, (k * h) / 2]; orb(q, sx + x * Math.cos(turn) - v * Math.sin(turn), y + x * Math.sin(turn) + v * Math.cos(turn), sz + 3.5, 0.5, i % 2 ? WARM : PINK, 6) }
  })
  s.wall(sx, sz - 2.4, 17, 12, 8)
  const words = ['THE', 'LAST', 'STOP']
  BOARDS.forEach(([y, , h], i) => { for (const back of [0, 1]) signs.push({ text: back ? ['WELL', 'THAT', 'WAS IT'][i] : words[i], high: h * 1.18, ink: ['#241d30', '#fff3cf', '#fff3cf'][i], at: [sx, y, sz + (back ? 0.3 : 3.3)], turn: back ? Math.PI : 0, most: BOARDS[i][1] - 2 }) })
  signs.push({ text: 'OPEN. THERE IS NO RUSH', high: 2.7, ink: '#7dfcb0', under: DARK, at: [-28, 17.6, A + 1.6] }, { text: 'EAT', high: 6, ink: '#ffcf6b', under: '#a82a3c', at: [0, 16.4, A + 9.4] }, { text: 'DELIVERIES. WE KNOW WHAT YOU ARE', high: 1.2, ink: '#241d30', under: '#f6e8cc', at: [39, 8.4, A + 0.8] }, { text: 'YOU ARE NOW LEAVING EVERYTHING. COME AGAIN', high: 2.4, ink: '#fff6d8', under: '#2f7f74', at: [64, 10, -84], turn: -0.5, both: true }, { text: 'PLEASE PAY BEFORE YOU ARE STRETCHED', high: 1.7, ink: '#ffcf6b', at: [K - 0.55, 13, -69.5], turn: -Math.PI / 2 }, { text: 'TODAY: YESTERDAY’S SPECIAL', high: 1.7, ink: '#241d30', under: '#f6e8cc', hand: true, at: [K - 0.6, 8, -50], turn: -Math.PI / 2, most: 5.6 }, { text: 'TABLE FOUR', high: 0.9, ink: '#fff6d8', under: '#a82a3c', at: [NORTH[3], Y + 5.8, B + 5.6] })
  lot.put((q) => { for (const k of [-1, 1]) { const [x, z] = turned(64, -84, 28.6, [k * 20, -0.4]); bar(q, [x, 0, z], [x, 11, z], 0.6, WOOD) } })
  const buzz = new T.Group()
  yield
  letter(buzz, [{ text: 'LAST CHANCE FOR PIE', high: 2.7, ink: '#ff8fb0', under: DARK, at: [19, 17.6, A + 1.6] }])
  s.root.add(buzz)
  s.turns.push((_, t) => (buzz.visible = Math.sin(t * 2.3) + Math.sin(t * 31) * 0.4 > -1.3))
  yield

  // ---------- the coffee, which goes up ----------
  const cup = new T.Vector3(sx + 14, 95, sz)
  const pour = new T.CatmullRomCurve3([cup, new T.Vector3(sx + 27, 99, sz - 14), new T.Vector3(-30, 130, -180), new T.Vector3(-92, 214, -330), new T.Vector3(-100, 330, -560), new T.Vector3(20, 420, -800), new T.Vector3(124, 420, -900)])
  far.put((q) => {
    const [n, m] = [90, 9]
    const f = pour.computeFrenetFrames(n, false)
    const at = (i: number, k: number): Corner => { const u = i / n; const p = pour.getPointAt(u); const a = (k / m) * Math.PI * 2; const r = (4.4 * (1 - u) ** 0.7 + 0.9) * (1 + 0.22 * Math.sin(i * 0.9)); const w = Math.min(1, i / 8) * 5; const c = i * 0.34; const o = f.normals[i].clone().multiplyScalar(Math.cos(a) * r + Math.cos(c) * w).addScaledVector(f.binormals[i], Math.sin(a) * r + Math.sin(c) * w); return [p.x + o.x, p.y + o.y, p.z + o.z] }
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const c = k < 2 ? paint('#a8683c') : k === 5 ? paint('#5a2f1c') : COFFEE; const [a, b, d, e] = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)]; q.triangles([a, b, d, a, d, e], c) }
    for (const k of [0, 4]) q.line(...Array.from({ length: n + 1 }, (_, i) => at(i, k)))
  })
  yield

  // ---------- the road goes on, in pieces ----------
  const bits3 = troupe(s.root, 30, { dress, near: [200, 900] })
  const slabs = Array.from({ length: 26 }, (_, i) => {
    const u = ((i + 0.6) / 26) ** 1.35
    const wide = 20
    const long = 13
    const roll = dice(i + 60)
    const draw: Draw = (q) => { const p: Point[] = [[-wide / 2 + roll() * 2, -long / 2 + roll() * 3], [roll() * 3, -long / 2 - 1 + roll() * 2], [wide / 2 - roll() * 2, -long / 2 + roll() * 3], [wide / 2 - roll(), long / 2 - roll() * 3], [roll() * 3, long / 2 - roll() * 2], [-wide / 2 + roll() * 2, long / 2 - roll() * 3]]; q.prism(p, 0, 1.4, paint('#5b5078'), INK); q.prism(rect(-0.5, -4, 1, 7), 1.4, 1.5, GOLD, GOLD, false); for (const k of [-1, 1]) q.prism(rect(k * 8 - 0.3, -3.4, 0.6, 6.8), 1.4, 1.5, CREAM, CREAM, false); q.add(new T.DodecahedronGeometry(4, 0).scale(1.5, 0.8, 1).translate(roll() * 4 - 2, -2, 0), paint('#6a4f74'), 20) }
    const p = PATH.getPointAt(u)
    const d = PATH.getTangentAt(u)
    return { n: bits3.add(posed(draw)), p, yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(d.y), size: 1 + u * 1.1, spin: (roll() - 0.5) * (0.2 + u * 1.6), roll: (roll() - 0.5) * (0.1 + u * 1.2), beat: roll() * 6, u }
  })
  s.turns.push((_, t) => { for (const o of slabs) bits3.set(o.n, o.p.x, o.p.y + Math.sin(t * 0.5 + o.beat) * (0.3 + o.u * 2), o.p.z, o.yaw + o.spin + Math.sin(t * 0.17 + o.beat) * 0.06, o.size, 0, o.pitch + Math.sin(t * 0.23 + o.beat) * 0.05, o.roll + Math.sin(t * 0.2 + o.beat) * 0.06); bits3.moved() })
  yield
  bits3.build()
  yield

  // ---------- whatever was not bolted down ----------
  const adrift = troupe(s.root, 150, { dress: vivid(0.3), near: [60, 260] })
  const kinds = DRIFT.map((d) => posed(d))
  const roll = dice(99)
  const drift = Array.from({ length: 140 }, (_, i) => {
    const near = i % 3 === 0
    // not out of the middle, where people walk
    const side = roll() - 0.5
    const from: Corner = near ? [Math.sign(side) * 18 + side * 150, 0, 40 - roll() * 80] : [(roll() - 0.5) * 120, 0, -96 - roll() * 60]
    return { n: adrift.add(kinds[Math.floor(roll() * (near ? 7 : kinds.length))]), from, at: roll(), pace: 1 / (110 + roll() * 70), a: roll() * 6.28, r: 10 + roll() * 34, turn: (roll() - 0.5) * 1.4, size: 1 + roll() * 0.7 }
  })
  const p = new T.Vector3()
  s.turns.push((dt, t) => {
    for (const o of drift) {
      o.at = (o.at + dt * o.pace) % 1
      const u = o.at
      const v = u * u
      PATH.getPointAt(Math.min(1, v), p)
      const k = Math.min(1, u * 1.8)
      const mix = k * k * (3 - 2 * k)
      const [a, r] = [o.a + u * 7, o.r * (1 - v * 0.7)]
      const y = u * 46 * (1 - mix) + (p.y + Math.sin(a) * r * 0.7 + 12) * mix
      const size = o.size * Math.min(1, u * 16) * Math.min(1, (1 - u) * 6) * (1 + v * 1.8)
      adrift.set(o.n, o.from[0] * (1 - mix) + (p.x + Math.cos(a) * r) * mix, Math.max(0.2, y), o.from[2] * (1 - mix) + p.z * mix, t * o.turn, size, 0, t * o.turn * 0.7 + o.a, t * o.turn * 0.4)
    }
    adrift.moved()
  })
  yield
  adrift.build()
  yield

  // ---------- everything around leans, as well ----------
  lot.put((q) => {
    const some = dice(31)
    const lean = (x: number, z: number, h: number, w: number, c: T.Color, n = 5) => q.add(new T.ConeGeometry(w, h, n).translate(0, h / 2, 0).applyMatrix4(new T.Matrix4().makeShear(0, 0, 0.1, -0.62, 0, 0)).translate(x, 0, z), c, 25)
    const free = (x: number, z: number) => !taken(x, z) && Math.hypot(x / 1.35, z + 10) > 104 && !(x > 20 && x < 160 && z < -20 && z > -130) && !(Math.abs(x) < 80 && z > -134 && z < 60) && Math.abs(z - 77) > 16
    for (let i = 0; i < 90; i++) { const [a, r] = [some() * 6.28, 96 + some() * 104]; const [x, z] = [Math.cos(a) * r * 1.1, -40 + Math.sin(a) * r]; if (!free(x, z)) continue; const h = 5 + some() ** 2 * 26; for (let k = 0; k < 3; k++) lean(x + (some() - 0.5) * h * 0.7, z + (some() - 0.5) * h * 0.7, h * (1 - k * 0.27), h * 0.17, [paint('#7a5a86'), paint('#5e4674'), paint('#94688a')][(i + k) % 3], 5 + (i % 3)) }
    for (let i = 0; i < 520; i++) { const [a, r] = [some() * 6.28, 60 + some() * 140]; const [x, z] = [Math.cos(a) * r * 1.2, -40 + Math.sin(a) * r]; if (!free(x, z)) continue; for (let k = 0; k < 3; k++) { const [u, w, h] = [x + (some() - 0.5) * 2.4, z + (some() - 0.5) * 2.4, 1.6 + some() * 2.2]; q.triangles([[u - 0.24, 0, w], [u + 0.24, 0, w], [u + 0.1, h * 0.75, w - h * 0.95]], [paint('#c9708a'), paint('#e08a7a'), paint('#a85a86')][k]) } }
    // lamps in the lot, bent over like grass
    for (const [x, z] of LAMPS) { can(q, x, 0, z, 1.1, 1, INK, 10); const l = Array.from({ length: 8 }, (_, i): Corner => { const u = i / 7; return [x, u * 22, z - u ** 2.4 * 11] }); for (let i = 1; i < 8; i++) bar(q, l[i - 1], l[i], 0.75 - i * 0.04, STEEL); q.add(new T.ConeGeometry(2.6, 1.8, 14, 1, true).rotateX(-0.7).translate(x, 21.6, z - 12), RED, 40) }
  })
  neon.put((q) => { for (const [x, z] of LAMPS) orb(q, x, 21, z - 12.2, 1.2, WARM, 10) })
  for (const [x, z] of LAMPS) s.wall(x, z, 2, 2, 20)
  yield

  // ---------- everybody else ----------
  const live = troupe(s.root, 90, { dress: vivid(0.26) })
  const all = crowd(s, live, { seed: 63, many: 24, home: 'seam', homely: 0.25 })
  for (const i of [0, 2, 4, 8, 10]) all.stand(-23 + i * 4.4, Y + 2.4, -61.6, 0, 4.4)
  SOUTH.forEach((x, i) => { all.stand(x - 3, Y + 1.5, A - 3.2, -Math.PI / 2, 4.2); if (i % 2) all.stand(x + 3, Y + 1.5, A - 3.2, Math.PI / 2, 4.2) })
  NORTH.forEach((x, i) => { if (i === 3) return; all.stand(x - 3, Y + 1.5, B + 3.2, -Math.PI / 2, 4.2); if (i % 2 === 0) all.stand(x + 3, Y + 1.5, B + 3.2, Math.PI / 2, 4.2) })
  for (const [x, z, f] of [[-13, -34, -1.2], [-16, -35, 1.8], [22, -18, 2.4], [-38, 18, 0.3], [-48, -108, 0], [-24, -115, 0.4], [-31, -110, 0], [-14, -126, 0], [4, -122, 0.2], [44, 14, -0.6], [BUS[0] - 6, BUS[1] - 0.2, 0]]) all.stand(x, 0, z, f)
  all.walk([[-19, 0, 44], [-19, 0, -32], [-24, 0, -36], [-52, 0, -30], [-52, 0, -26], [-22, 0, -28], [-22, 0, 44]], 5)
  all.walk([[19, 0, 40], [20, 0, -30], [52, 0, -36], [52, 0, -33], [23, 0, -26], [23, 0, 40]], 4)
  atDistance(s, live, 60)
  yield* live.ready()
  live.build()
  yield

  for (const o of [lot, shell, inner]) o.build(s.root, { dress, near: [60, 220], far: [260, 1200] })
  yield
  far.build(s.root, { dress: vivid(0.3), shadow: false, far: [600, 3000] })
  yield
  for (const o of [neon, warm]) o.build(s.root, { lit: true, near: [60, 160], far: [60, 240], strength: 0.5 })
  yield
  letter(s.root, signs)
}

/** Where people sit, the box with the music, the pumps, and the bus. */
const SOUTH = [-38, -28, -17, 12, 22]
const NORTH = [-38, -27, -16, -4, 8, 20]
/** What Clatterbox says, for as long as a spoon is out, and once it is back. */
const MISSING = [
  'CLATTERBOX! Head of Cutlery! It is a department. It is me',
  'Four hundred and eleven spoons! There ought to be four hundred and twelve! I am completely calm about it',
  'Do you want to hear me count? Nobody has ever said yes. ONE!',
  'What is in your pocket? No reason. I ask everybody. I ask everybody twice',
  'I threw a party for the four hundredth spoon. The spoons came',
  'I do not mind the end. I would like to have the spoons back first',
]
const COUNTED = [
  'Four hundred and TWELVE! I am going to say it again. Four hundred and TWELVE!',
  'I always knew that it would come back. I told the others every night, in the drawer',
  'You are my best friend! There is a list. It is short. It is you, and a spoon',
  'Breakfast is at eight! It has always been at eight! I have written a song about it. No? No',
]
const JUKE = [-62, M] as const
const GAS = [38, -34] as const
const BUS = [74, -22] as const
/** How far one gets: around the fair, the lot across the road and the ships, with its corners cut. */
const ENDS: Point[] = [[-318, -276], [176, -276], [236, -216], [236, 272], [178, 330], [-230, 330], [-380, 180], [-380, -214]]
const LAMPS: Point[] = [[-28, 17], [21, 8], [-66, 14], [70, 12], ...MORE_LAMPS]
const BOARDS: [y: number, w: number, h: number, c: T.Color, turn: number][] = [[78, 19, 9, GOLD, 0.08], [64, 34, 15, RED, -0.03], [47, 38, 15, paint('#2f7f86'), 0.05]]
const SHIPS: [Kind, string, x: number, z: number, 'round' | 'long', turn: number, string, y?: number, tip?: number][] = [
  ['boot', '#c9553c', -40, -8, 'long', 2.7, '#ffc24a'], ['whale', '#5a86b0', -76, -12, 'long', 2.6, '#cfe0e6'], ['crystal', '#8fd8d0', -104, 8, 'round', 0, '#d8fff4'], ['cottage', '#e9c37a', -42, 38, 'round', 0.5, '#a8483a'], ['hauler', '#d5402f', -84, 40, 'long', 2.5, '#e0a23c'],
  ['saucer', '#7a6ac0', 40, 4, 'round', 0.4, '#ffc24a'], ['rocket', '#e0413c', 96, -4, 'round', 0, '#2f8f8c'], ['shell', '#e8b08a', 42, 40, 'long', -2.6, '#c9705a'], ['galleon', '#b8653c', 82, 38, 'long', -2.4, '#e0a23c'],
  // across the road, where there is room
  ['hauler', '#4f8fd0', -132, 112, 'long', 0, '#ffc24a'], ['saucer', '#5fae7a', -36, 112, 'round', 0.9, '#f6e8cc'], ['cottage', '#8fb0d8', 68, 112, 'round', -0.3, '#7a4ac0'], ['boot', '#6a8a4a', 100, 144, 'long', Math.PI, '#e0413c'], ['whale', '#c97a9a', -68, 180, 'long', 0.1, '#f6e8cc'],
  ['rocket', '#ffc24a', 36, 180, 'round', 0, '#a82a3c'], ['crystal', '#d8a0e8', 164, 212, 'round', 0, '#fff4ff'], ['shell', '#9ad0c0', -164, 248, 'long', Math.PI, '#3f8f88'], ['galleon', '#5a6a9a', -36, 280, 'long', 0, '#e0a23c'],
  ['trailer', '#3fb3a6', -88, -60, 'long', 0.6, '#e0413c', 19, 0.5], ['carton', '#c99a5c', 70, -132, 'round', 0.5, '#e0413c', 30, 0.4],
]

const nib = (q: Solid, x: number, y: number, z: number, w: number, h: number, d: number, c: T.Color) => box(q, x - w / 2, y - h / 2, z - d / 2, w, h, d, c)
/** One of each. They were in the room this morning. */
const DRIFT: Draw[] = [
  (q) => poly(q, [[-0.8, 0, -0.8], [0.8, 0.3, -0.7], [0.7, -0.1, 0.8], [-0.7, 0.35, 0.7]], WHITE),
  (q) => { can(q, 0, -0.5, 0, 0.5, 1, WHITE, 12, 0.6); q.add(new T.TorusGeometry(0.32, 0.1, 5, 10).translate(0.7, 0, 0), WHITE, 60) },
  (q) => { can(q, 0, 0, 0, 1.2, 0.14, TEAL, 16, 1.4); can(q, 0, 0.14, 0, 0.9, 0.2, paint('#e0a254'), 14) },
  (q) => { nib(q, 0, 0, 0, 1.8, 0.24, 1.8, RED); nib(q, 0, 1.3, -0.8, 1.8, 1.5, 0.22, RED); for (const x of [-0.8, 0.8]) for (const z of [-0.8, 0.8]) bar(q, [x, 0, z], [x * 1.15, -1.7, z * 1.15], 0.16, CHROME) },
  (q) => { bar(q, [0, -0.9, 0], [0, 0.6, 0], 0.16, CHROME); q.add(new T.SphereGeometry(0.36, 9, 6).scale(1, 1.4, 0.4).translate(0, 0.9, 0), CHROME, 60) },
  (q) => { bar(q, [0, -0.9, 0], [0, 0.6, 0], 0.16, CHROME); q.add(new T.SphereGeometry(0.36, 9, 6).scale(1, 1.4, 0.4).translate(0, 0.9, 0), CHROME, 60) },
  (q) => { bar(q, [0, 1, 0], [0, -0.5, 0], 0.7, paint('#8dc84a')); bar(q, [0, -0.4, 0], [0.9, -0.7, 0], 0.66, paint('#8dc84a')); nib(q, 0, 0.9, 0, 0.8, 0.24, 0.8, CREAM) },
  (q) => q.add(new T.DodecahedronGeometry(0.9, 0).scale(1.4, 0.7, 1), paint('#7a5a86'), 20),
  (q) => q.add(new T.DodecahedronGeometry(1.5, 0).scale(1, 1.5, 0.8), paint('#5e4674'), 20),
  (q) => { can(q, 0, 0, 0, 1.2, 0.12, INK, 14); can(q, 0, 0.1, 0, 0.7, 0.9, INK, 12, 0.6); can(q, 0, 0.14, 0, 0.72, 0.2, WINE, 12) },
  (q) => { can(q, 0, -0.8, 0, 0.4, 1.2, RED, 9); can(q, 0, 0.4, 0, 0.36, 0.6, RED, 9, 0.12) },
  (q) => { can(q, 0, 0, 0, 1.2, 0.6, RED, 14); can(q, 0, -0.2, 0, 1.26, 0.24, CHROME, 14); bar(q, [0, -0.2, 0], [0, -2.4, 0], 0.4, CHROME) },
]
