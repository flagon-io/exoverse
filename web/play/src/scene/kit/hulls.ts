/**
 * What people get about in, out there: a dozen makes, none of which was drawn by whoever drew the next one. They stand in lots and hang at docks.
 * In feet, as large as somebody parks them, with their feet at 0 and their nose to the front. For a dock they are taken larger.
 *
 *   const h = hull('boot', '#d5402f'); pile.put(h.body, x, y, z, turn, size); shine.put(h.lamps, x, y, z, turn, size)
 */
import * as T from 'three'
import { rect, turned } from '@/rules/home/house'
import { made } from '@/engine/paint/finishes'
import { bar } from '@/scene/space/surface'
import type { Corner, Solid } from '@/engine/paint/solid'
import { can, orb } from './exoparts'
import { box, type Draw, paint, poly, sheet } from './kit'

const [CHROME, STEEL, INK, CREAM, GOLD, PANE, BRASS, WOOD] = ['#cdd6dc', '#8d97a6', '#2a2433', '#f4ead2', '#ffc24a', '#7fc4d6', '#d99a3a', '#8a5636'].map(paint)
const [WARM, COOL, HOT] = ['#ffe3a0', '#9af0e0', '#ff8a4a'].map(paint)
/** Turned on a lathe: how far out, and how high. */
export const lathe = (q: Solid, side: [r: number, y: number][], c: T.Color, n = 22, at: (g: T.BufferGeometry) => T.BufferGeometry = (g) => g, creases = 32) => q.add(at(new T.LatheGeometry(side.map(([r, y]) => new T.Vector2(r, y)), n)), c, creases)
const lying = (y: number, z = 0) => (g: T.BufferGeometry) => g.rotateX(Math.PI / 2).translate(0, y, z)
/** Three or four feet, with a plate under each. */
const legs = (q: Solid, n: number, r: number, high: number, c = STEEL, from = 45) => { for (let i = 0; i < n; i++) { const [x, z] = turned(0, 0, from + (i * 360) / n, [0, r]); bar(q, [x * 0.62, high, z * 0.62], [x, 0.3, z], 0.5, c); can(q, x, 0, z, 1.1, 0.35, INK, 10, 0.8) } }
const flame = (q: Solid, x: number, y: number, z: number, r: number) => q.add(new T.CylinderGeometry(r, r, 0.3, 14).rotateX(Math.PI / 2).translate(x, y, z), HOT, 40)

type Make = { /** How far around its middle it reaches. */ r: number; high: number; body: (c: T.Color, d: T.Color) => Draw; lamps: Draw }
export const MAKES = {
  /** Somebody’s good car: washed every Sunday. */
  saucer: { r: 12, high: 11, lamps: (q) => { for (let i = 0; i < 12; i++) { const [x, z] = turned(0, 0, i * 30, [0, 11.5]); orb(q, x, 5, z, 0.5, i % 2 ? WARM : COOL, 7) } can(q, 0, 3.1, 0, 2.6, 0.2, COOL, 14) },
    body: (c, d) => (q) => {
      lathe(q, [[2.6, 3.2], [7, 3.6], [11, 4.6], [11.6, 5], [11, 5.5], [6.6, 7], [5.2, 7.4]], c, 28)
      lathe(q, [[11.2, 4.5], [11.9, 5], [11.2, 5.5]], CHROME, 28); lathe(q, [[5.4, 7.2], [5.6, 7.7], [5, 7.9]], CHROME, 24)
      q.add(new T.SphereGeometry(4.9, 18, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.72, 1).translate(0, 7.7, 0), PANE, 40); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; bar(q, [Math.sin(a) * 4.9, 7.7, Math.cos(a) * 4.9], [Math.sin(a) * 3.4, 10.3, Math.cos(a) * 3.4], 0.3, CHROME) } orb(q, 0, 11.3, 0, 0.5, d, 8)
      for (const k of [-1, 1]) poly(q, [[k * 5, 6.6, -4], [k * 5.6, 11.6, -10.6], [k * 5.6, 9, -12], [k * 6, 5.2, -9.4]], d); legs(q, 3, 8, 3.8)
    } },
  /** Eleven light years of mattresses. */
  hauler: { r: 25, high: 17, lamps: (q) => { for (const k of [-1, 1]) { orb(q, k * 3.4, 5, 24.3, 0.9, WARM, 9); for (let i = 0; i < 3; i++) orb(q, k * 5.6, 14.4, 6 - i * 12, 0.45, HOT, 6) } for (let i = -2; i <= 2; i++) orb(q, i * 1.7, 15.1, 18.6, 0.4, WARM, 6); flame(q, -3, 7, -25.7, 2); flame(q, 3, 7, -25.7, 2) },
    body: (c, d) => (q) => {
      box(q, -4.6, 2.4, -24, 9.2, 2, 44, INK)
      for (let i = 0; i < 3; i++) { const z = -8 - i * 1 - i * 11; const t = i === 1 ? d : c; q.prism(rect(-5.6, z + 2, 11.2, 11.4), 4.4, 14.6, t, made('corrugated', t, { size: 3, wear: 2 })); for (const y of [4.4, 13.8]) box(q, -5.8, y, z + 1.8, 11.6, 0.8, 0.8, CHROME); box(q, -5.8, 13.8, z + 12.6, 11.6, 0.8, 0.8, CHROME) }
      // the cab, which has a face, and knows it
      const side: [number, number][] = [[6, 2.6], [24, 2.6], [24.6, 6], [23, 8.6], [19.4, 14.6], [8, 15.4], [6, 14]]
      q.add(new T.ExtrudeGeometry(new T.Shape(side.map(([z, y]) => new T.Vector2(-z, y))), { depth: 11, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-5.5, 0, 0), c, 20)
      poly(q, [[-4.8, 9.2, 22.75], [4.8, 9.2, 22.75], [4.4, 13.8, 20], [-4.4, 13.8, 20]], PANE); q.line([0, 9.2, 22.8], [0, 13.8, 20.05])
      for (let i = 0; i < 5; i++) box(q, -3.6, 3 + i * 0.8, 24.2, 7.2, 0.4, 0.7, CHROME); box(q, -6, 2, 24, 12, 1, 1.3, CHROME); for (const k of [-1, 1]) { sheet(q, k * 5.56, 9, 12, 0.01, 0.01, PANE); poly(q, [[k * 5.56, 9, 12], [k * 5.56, 9, 19.6], [k * 5.56, 12.8, 17.6], [k * 5.56, 12.8, 12]], PANE); bar(q, [k * 6.2, 4, 7], [k * 6.2, 19, 7], 0.8, CHROME); q.add(new T.CylinderGeometry(2.4, 2.8, 5, 14).rotateX(Math.PI / 2).translate(k * 3, 7, -23), STEEL, 40) }
      for (const z of [-18, -4, 14]) for (const k of [-1, 1]) { can(q, k * 5, 0, z, 1.7, 2.6, INK, 10, 1.2) }
    } },
  /** They took the house along. */
  cottage: { r: 13, high: 25, lamps: (q) => { sheet(q, -6, 8.4, 7.1, 3.2, 3.4, WARM); sheet(q, 3, 8.4, 7.1, 3.2, 3.4, WARM); q.add(new T.CircleGeometry(1.1, 12).translate(0, 17.4, 7.12), WARM, 40); for (const [x, z] of [[-7, -5], [7, -5], [-7, 5], [7, 5]]) can(q, x, 1.7, z, 1.5, 0.3, HOT, 10); orb(q, 2.6, 11.4, 8.2, 0.4, WARM, 7) },
    body: (c, d) => (q) => {
      lathe(q, [[4, 3], [10.4, 3], [12, 4.4], [10.8, 5.6], [4, 5.6]], STEEL, 20); for (const [x, z] of [[-7, -5], [7, -5], [-7, 5], [7, 5]]) can(q, x, 0, z, 1.6, 1.7, INK, 10, 1), can(q, x, 1.9, z, 1.9, 1.6, CHROME, 12, 1.2)
      q.prism(rect(-7.4, -7, 14.8, 14), 5.6, 13.6, c, made('clapboard', c, { wear: 1 }))
      const g: Corner[] = [[-7.4, 13.6, 7], [7.4, 13.6, 7], [0, 21, 7]]; poly(q, g, c); poly(q, g.map(([x, y, z]): Corner => [x, y, -z]), c)
      for (const k of [-1, 1]) poly(q, [[k * 8.8, 12.4, 8.4], [0, 21.4, 8.4], [0, 21.4, -8.4], [k * 8.8, 12.4, -8.4]], made('shingles', d, { size: 1.5, wear: 2 }))
      box(q, 3.4, 15, -4, 2.4, 9, 2.4, made('brick', '#b5573f', { wear: 1 })); box(q, 3, 23.6, -4.4, 3.2, 0.8, 3.2, CREAM)
      box(q, -1.6, 5.6, 6.9, 3.2, 6.4, 0.4, d); orb(q, 1, 8.6, 7.5, 0.2, GOLD, 6); box(q, -3, 5.2, 7, 6, 0.5, 3.4, WOOD); for (const [x, w] of [[-6.4, 4], [2.6, 4]]) { box(q, x, 7.6, 7, w, 0.6, 1.2, WOOD); for (let i = 0; i < 4; i++) q.add(new T.IcosahedronGeometry(0.5, 0).translate(x + 0.6 + i, 8.6, 7.7), paint(i % 2 ? '#e8637a' : '#6fae4e'), 20) }
      bar(q, [10.4, 5.6, 5], [10.4, 9.6, 5], 0.3, WOOD); box(q, 9.8, 9.4, 4, 1.2, 1.2, 2, d)
    } },
  /** It is not a ship. It gives them a lift. */
  whale: { r: 24, high: 19, lamps: (q) => { for (const k of [-1, 1]) for (let i = 0; i < 4; i++) q.add(new T.CylinderGeometry(0.75, 0.75, 0.3, 10).rotateZ(Math.PI / 2).translate(k * 3.7, 16.4, 5 - i * 3), WARM, 40); orb(q, 0, 18.6, 14.6, 1.1, WARM, 9) },
    body: (c, d) => (q) => {
      q.add(new T.SphereGeometry(8, 22, 14).scale(1, 0.86, 2.1).translate(0, 7.4, 2), c, 60); q.add(new T.SphereGeometry(7.4, 20, 10).scale(1, 0.7, 2.06).translate(0, 5.6, 2.8), d, 60)
      for (let i = 0; i < 6; i++) q.line(...Array.from({ length: 11 }, (_, n): Corner => { const [u, z] = [(n / 10) * 2 - 1, 15.4 - i * 3.4]; const w = Math.sqrt(Math.max(0, 1 - ((z - 2.8) / 15.3) ** 2)); return [u * 6.6 * w, 5.6 - Math.sqrt(Math.max(0, 1 - (u * 0.89) ** 2)) * 5.24 * w, z] }))
      for (const k of [-1, 1]) {
        q.add(new T.SphereGeometry(1.5, 12, 9).translate(k * 6.7, 8.6, 11), CREAM, 60); q.add(new T.SphereGeometry(0.7, 9, 7).translate(k * 7.7, 8.5, 11.9), INK, 60); q.add(new T.SphereGeometry(1.7, 12, 5, 0, Math.PI * 2, 0, 1.25).rotateZ(k * -0.4).translate(k * 6.6, 8.9, 11), c, 60)
        poly(q, [[k * 7, 4, 7], [k * 16, 1, 1], [k * 17, 1.4, -3], [k * 7, 4.6, 0]], c); poly(q, [[0, 8.6, -15], [k * 9, 12, -23], [k * 8, 11.6, -26], [0, 10.4, -21]], c); bar(q, [k * 5.8, 12, 2], [k * 3.6, 14.6, 2], 0.7, WOOD)
      }
      // a saddle, with a room on it
      q.add(new T.CylinderGeometry(8.2, 8.2, 3, 22, 1, true, -1.1, 2.2).rotateZ(0).rotateX(-Math.PI / 2).translate(0, 6.6, 2), WOOD, 40); q.prism([[-3.6, -7], [3.6, -7], [3.6, 7], [2, 9], [-2, 9], [-3.6, 7]], 13.6, 18.4, WOOD, made('planks', '#c98f56', { wear: 1 })); q.prism([[-4.3, -7.8], [4.3, -7.8], [4.3, 7.6], [2.4, 10], [-2.4, 10], [-4.3, 7.6]], 18.4, 19.2, paint('#d5402f'))
      bar(q, [0, 13, 15], [0, 18.2, 14.6], 0.3, c); bar(q, [0, 13, 13], [0, 13, 15.4], 0.4, c)
    } },
  /** The way they were always meant to look. */
  rocket: { r: 9, high: 47, lamps: (q) => { orb(q, 0, 47.4, 0, 0.7, HOT, 8); q.add(new T.CylinderGeometry(1.5, 1.5, 0.3, 14).rotateX(Math.PI / 2).translate(0, 29, 5.35), WARM, 40); can(q, 0, 4.7, 0, 2.6, 0.2, HOT, 14) },
    body: (c, d) => (q) => {
      lathe(q, [[2.8, 5], [3.4, 7], [4.4, 11], [5.1, 18]], CREAM, 20); lathe(q, [[5.1, 18], [5.35, 24]], c, 20); lathe(q, [[5.35, 24], [5, 31], [4.7, 33]], CREAM, 20); lathe(q, [[4.7, 33], [3.4, 38.6], [1.7, 43], [0.3, 46.4]], c, 20); lathe(q, [[2.4, 4.4], [3.6, 5.2], [2.8, 6]], INK, 16)
      for (let i = 0; i < 3; i++) { const at = (r: number, y: number, e = 0): Corner => { const [x, z] = turned(0, 0, i * 120 + 60, [e, r]); return [x, y, z] }; for (const e of [-0.3, 0.3]) poly(q, [at(4.2, 17, e), at(8, 9, e), at(9.2, 0.2, e), at(7.2, 0.2, e), at(5.6, 6, e), at(3.3, 8, e)], d); poly(q, [at(4.2, 17, -0.3), at(8, 9, -0.3), at(8, 9, 0.3), at(4.2, 17, 0.3)], d, false); poly(q, [at(8, 9, -0.3), at(9.2, 0.2, -0.3), at(9.2, 0.2, 0.3), at(8, 9, 0.3)], d, false) }
      q.add(new T.TorusGeometry(1.7, 0.35, 8, 18).translate(0, 29, 5.2), BRASS, 40); for (let i = 0; i < 9; i++) bar(q, [-0.9, 1.4 + i * 1.6, 7.4 - i * 0.26], [0.9, 1.4 + i * 1.6, 7.4 - i * 0.26], 0.2, STEEL); for (const k of [-0.9, 0.9]) bar(q, [k, 0, 7.6], [k, 15, 5.1], 0.24, STEEL); q.add(new T.CylinderGeometry(1.6, 1.6, 0.5, 14).rotateX(Math.PI / 2).translate(0, 17, 5), d, 40)
    } },
  /** Polished, and in no hurry. */
  trailer: { r: 14, high: 13, lamps: (q) => { for (const z of [-6, 0.4, 6.8]) box(q, 5.05, 6.4, z - 1.5, 0.2, 2.6, 3, WARM, false); for (let i = 0; i < 9; i++) orb(q, 6 + (i % 2 ? 6 : 5.6), 10.2 - (i % 2) * 0.3, -7 + i * 1.7, 0.26, i % 3 ? WARM : HOT, 5) },
    body: (c, d) => (q) => {
      lathe(q, [[0.2, -13], [2.6, -12.6], [4.4, -11], [5.1, -8.6], [5.1, 8.6], [4.4, 11], [2.6, 12.6], [0.2, 13]], made('plates', CHROME, { size: 1 }), 18, lying(7), 40)
      for (const z of [-8.6, 0, 8.6]) q.add(new T.TorusGeometry(5.12, 0.14, 5, 26).translate(0, 7, z), STEEL, 60)
      for (const z of [-6, 0.4, 6.8]) box(q, 4.7, 5.9, z - 2, 0.4, 3.6, 4, c); box(q, 4.4, 2.6, -11 + 1, 0.8, 0.01, 0.01, c); poly(q, [[4.8, 10.8, -9], [4.8, 10.8, 8], [12.4, 9.6, 8], [12.4, 9.6, -9]], c); for (let i = 0; i < 8; i += 2) poly(q, [[4.8, 10.84, -9 + i * 2.125], [4.8, 10.84, -6.9 + i * 2.125], [12.4, 9.64, -6.9 + i * 2.125], [12.4, 9.64, -9 + i * 2.125]], CREAM, false); for (const z of [-8.8, 7.8]) bar(q, [12.2, 0, z], [12.2, 9.7, z], 0.24, STEEL)
      for (const [x, z] of [[9, -4], [9.6, 2]]) { box(q, x, 1.4, z, 2.2, 0.2, 2.2, d); poly(q, [[x, 1.6, z], [x, 4.4, z - 1], [x + 2.2, 4.4, z - 1], [x + 2.2, 1.6, z]], d); for (const [a, b] of [[0.1, 0.1], [2.1, 0.1], [0.1, 2.1], [2.1, 2.1]]) bar(q, [x + a, 0, z + b], [x + a, 1.5, z + b], 0.14, STEEL) }
      for (const z of [-8, 8]) for (const k of [-1, 1]) can(q, k * 3.4, 0, z, 1.5, 2.4, INK, 10, 1.1); q.add(new T.ConeGeometry(2, 3, 14, 1, true).rotateX(-Math.PI / 2).translate(0, 7, -14), INK, 40); bar(q, [0, 12, 6], [0, 17, 7], 0.16, STEEL)
    } },
  /** Grown, not built. The door was somebody’s idea. */
  shell: { r: 14, high: 21, lamps: (q) => { q.add(new T.CircleGeometry(1.4, 14).translate(8.4, 5.2, 8.7), WARM, 40); for (let i = 0; i < 5; i++) orb(q, -5.4 + i * 0.6, 16.6 - i * 2.4, 5.5 + (i % 2), 0.55, COOL, 7) },
    body: (c, d) => (q) => {
      let [a, r] = [-0.5, 6.4]
      for (let i = 0; i < 17; i++) { const l = 1.42 * r; const [x, y] = [Math.cos(a) * l * 0.86, 10.4 + Math.sin(a) * l]; q.add(new T.SphereGeometry(r, 14, 10).scale(1, 1, 1.06).translate(x - 0.4, y - 0.6, 0), i % 2 ? c : d, 60); a += 0.52; r *= 0.9 }
      q.add(new T.CylinderGeometry(6.6, 4.8, 8, 16).rotateX(Math.PI / 2).translate(7, 5.4, 4.4), d, 40); q.add(new T.TorusGeometry(5.8, 1.1, 8, 20).translate(7, 5.6, 8.2), CREAM, 60); q.add(new T.CircleGeometry(5.2, 18).translate(7, 5.6, 8.3), WOOD, 40); box(q, 5.4, 0.8, 8.3, 3.4, 6.6, 0.3, d); legs(q, 4, 9, 4)
    } },
  /** Two people, one wheel, no steering. */
  hoop: { r: 15, high: 31, lamps: (q) => { for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; for (const k of [-1, 1]) orb(q, Math.cos(a) * 13, 16 + Math.sin(a) * 13, k * 1.8, 0.4, i % 4 ? COOL : HOT, 5) } q.add(new T.SphereGeometry(2.5, 12, 8).translate(0, 16.4, 1.6), WARM, 60) },
    body: (c, d) => (q) => {
      q.add(new T.TorusGeometry(13, 1.8, 12, 36).translate(0, 16, 0), c, 34); q.add(new T.TorusGeometry(14.7, 0.4, 6, 36).translate(0, 16, 0), CHROME, 60)
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.26; bar(q, [Math.cos(a) * 3.4, 16 + Math.sin(a) * 3.4, 0], [Math.cos(a) * 11.6, 16 + Math.sin(a) * 11.6, 0], 0.7, d) }
      q.add(new T.SphereGeometry(4, 18, 12).translate(0, 16, 0), d, 60); q.add(new T.TorusGeometry(3, 0.4, 8, 20).translate(0, 16.4, 2.7), CHROME, 60); for (const k of [-1, 1]) { bar(q, [k * 5, 3.4, 0], [k * 7, 0.3, 5], 0.6, STEEL); bar(q, [k * 5, 3.4, 0], [k * 7, 0.3, -5], 0.6, STEEL); for (const z of [-5, 5]) can(q, k * 7, 0, z, 1.1, 0.4, INK, 10) }
    } },
  /** Size four hundred. The other one is at the Lost and Found. */
  boot: { r: 16, high: 27, lamps: (q) => { for (const [x, y] of [[-2.4, 19], [2.4, 19]]) q.add(new T.CylinderGeometry(1, 1, 0.3, 10).rotateZ(Math.PI / 2).translate(5.2, y, x), WARM, 40); for (const k of [-1, 1]) flame(q, k * 2.4, 5, -9.6, 1.5); sheet(q, -2, 16, 5, 4, 4.4, WARM) },
    body: (c, d) => (q) => {
      const foot = (w: number, y0: number, y1: number, t: T.Color, more = 0) => { const p = Array.from({ length: 20 }, (_, i): [number, number] => { const a = (i / 20) * Math.PI * 2; const z = Math.sin(a); return [Math.cos(a) * (w + (z > 0 ? 1.2 : -0.2)) + more * Math.cos(a), z * (z > 0 ? 14 : 8.6) + more * z] }); q.prism(p, y0, y1, t) }
      foot(5, 0, 1.6, INK, 0.5); foot(5, 1.6, 2.6, CREAM, 0.7); box(q, -5.2, 0, -8.8, 10.4, 3, 6, INK)
      q.add(new T.SphereGeometry(6.4, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.98, 1.05, 1.24).translate(0, 2.4, 6), c, 50); q.add(new T.CylinderGeometry(5.6, 5.9, 21, 20).scale(0.94, 1, 1).translate(0, 13, -2.4), c, 40); q.add(new T.TorusGeometry(5.4, 0.8, 8, 22).rotateX(Math.PI / 2).scale(0.94, 1, 1).translate(0, 23.6, -2.4), d, 60); q.add(new T.SphereGeometry(4.8, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 23.6, -2.4), PANE, 40)
      poly(q, [[-2.4, 7, 8], [2.4, 7, 8], [2.2, 23, 3.3], [-2.2, 23, 3.3]], d); for (let i = 0; i < 6; i++) { const [y, z] = [8 + i * 2.1, 8.2 - i * 0.72]; bar(q, [-2.6, y, z], [2.6, y + 1.5, z - 0.5], 0.36, CREAM); bar(q, [2.6, y, z], [-2.6, y + 1.5, z - 0.5], 0.36, CREAM) } for (const k of [-1, 1]) { q.add(new T.TorusGeometry(1.4, 0.24, 6, 12).scale(1.3, 0.8, 1).translate(k * 1.9, 21.6, 4.4), CREAM, 60); q.add(new T.CylinderGeometry(1.8, 2.1, 3, 12).rotateX(Math.PI / 2).translate(k * 2.4, 5, -8.2), STEEL, 40) }
      poly(q, [[-1.4, 23, -8], [1.4, 23, -8], [1.4, 27, -9.4], [-1.4, 27, -9.4]], d)
    } },
  /** From a world that never found out about metal. */
  galleon: { r: 24, high: 40, lamps: (q) => { for (let i = 0; i < 5; i++) for (const k of [-1, 1]) box(q, k * 6.35 - 0.1, 6.4, -11 + i * 5.2, 0.2, 1.7, 1.7, WARM, false); orb(q, 0, 17.6, -17, 1, WARM, 8); for (const x of [-3, 0, 3]) box(q, x - 0.9, 10, -17.7, 1.8, 2.6, 0.2, WARM, false) },
    body: (c, d) => (q) => {
      const hull = made('planks', WOOD, { size: 1.5, wear: 2, turn: 90 }); const rib = (z: number, w: number, low: number, top: number): Corner[] => [[-w, top, z], [-w * 1.02, (low + top) * 0.55, z], [-w * 0.6, low + 0.9, z], [0, low, z], [w * 0.6, low + 0.9, z], [w * 1.02, (low + top) * 0.55, z], [w, top, z]]
      const all = [rib(-17, 5.4, 4.6, 14.6), rib(-11, 6.4, 2.8, 14), rib(-10.9, 6.4, 2.8, 10.6), rib(4, 6.3, 2.2, 10.4), rib(12, 4.4, 3, 11), rib(19, 0.4, 7, 12.6)]
      for (let i = 1; i < all.length; i++) { const [a, b] = [all[i - 1], all[i]]; for (let k = 1; k < 7; k++) q.triangles([a[k - 1], a[k], b[k], a[k - 1], b[k], b[k - 1]], hull); q.line(a[0], b[0]); q.line(a[6], b[6]); q.triangles([a[0], b[0], b[6], a[0], b[6], a[6]], WOOD) } poly(q, all[0], hull); poly(q, [all[1][0], all[1][6], all[2][6], all[2][0]], WOOD)
      for (const k of [-1, 1]) for (let i = 2; i < all.length; i++) bar(q, [k * Math.abs(all[i - 1][6][0]), all[i - 1][6][1] + 0.3, all[i - 1][6][2]], [k * Math.abs(all[i][6][0]), all[i][6][1] + 0.3, all[i][6][2]], 0.8, GOLD)
      bar(q, [0, 12, 18], [0, 17.6, 27], 0.8, WOOD); for (const [z, h, w] of [[7, 32, 11], [-5, 38, 14]] as const) { bar(q, [0, 9, z], [0, h + 3, z], 0.9, WOOD); for (const [y0, y1, k] of [[13, 13 + (h - 13) * 0.62, 1], [13 + (h - 13) * 0.66, h, 0.68]] as const) { bar(q, [-w * k, y1, z + 0.6], [w * k, y1, z + 0.6], 0.5, WOOD); const n = 6; for (let i = 0; i < n; i++) { const at = (u: number, v: number): Corner => [(u * 2 - 1) * w * k * (1 - v * 0.05), y1 + (y0 - y1) * v, z + 0.8 + Math.sin(Math.PI * v) * 2.6 * (1 - (u * 2 - 1) ** 2 * 0.4)]; for (let j = 0; j < 4; j++) poly(q, [at(i / n, j / 4), at((i + 1) / n, j / 4), at((i + 1) / n, (j + 1) / 4), at(i / n, (j + 1) / 4)], i % 2 ? c : CREAM, false) } q.line([-w * k, y1, z + 0.9], [-w * k * 0.95, y0, z + 0.9], [w * k * 0.95, y0, z + 0.9], [w * k, y1, z + 0.9]) } poly(q, [[0, h + 3, z], [0, h + 1, z], [0, h + 2, z - 5]], d) }
      for (const z of [-10, 6]) for (const k of [-1, 1]) { bar(q, [k * 4.4, 4.6, z], [k * 7.4, 0.2, z], 0.8, INK); can(q, k * 7.4, 0, z, 1.2, 0.4, INK, 9) }
    } },
  /** They found it like that, and tied a seat to it. */
  crystal: { r: 12, high: 25, lamps: (q) => { orb(q, 0, 8, 8.4, 0.6, WARM, 7); orb(q, -4.4, 6.4, 6.4, 0.5, WARM, 7) },
    body: (c, d) => (q) => {
      for (const [x, z, h, r, a, b] of [[0, 0, 24, 3.6, 0.05, 0], [3.4, 1, 17, 2.6, -0.42, 0.1], [-3.6, -1, 19, 2.8, 0.36, -0.1], [1, -4, 14, 2.3, 0, -0.5], [-1.4, 4, 12, 2.2, 0.1, 0.5], [5, -3, 10, 1.9, -0.7, -0.3], [-5.6, 3, 9, 1.8, 0.8, 0.2]]) for (const [g, t] of [[new T.CylinderGeometry(r, r * 0.62, h * 0.8, 6).translate(0, h * 0.4, 0), c], [new T.ConeGeometry(r, h * 0.2, 6).translate(0, h * 0.9, 0), d]] as const) q.add(g.rotateZ(a).rotateX(b).translate(x, 1, z), t, 20)
      q.add(new T.TorusGeometry(6, 0.4, 6, 18).rotateX(Math.PI / 2).translate(0, 6.6, 0.8), WOOD, 60); box(q, -2, 5.4, 7, 4, 0.6, 3, WOOD); box(q, -2, 6, 7, 4, 3, 0.5, paint('#d5402f')); legs(q, 4, 8, 5, WOOD)
    } },
  /** Drawn by somebody aged six. It flies. */
  carton: { r: 11, high: 17, lamps: (q) => { for (let i = 0; i < 3; i++) q.add(new T.CircleGeometry(0.7, 9).translate(-3 + i * 2.2, 4, 7.12), [HOT, WARM, COOL][i], 40); for (const x of [-3, 3]) flame(q, x, 5, -7.6, 1.6) },
    body: (c, d) => (q) => {
      const card = paint('#c99a62'); q.prism(rect(-6, -7, 12, 14), 1.4, 11, INK, card); for (const [a, b] of [[[-6, 7, -9, 12], [-6, -7]], [[6, 7, 9, 12], [6, -7]]] as const) poly(q, [[a[0], 11, a[1]], [a[2], a[3], a[1] - 1], [a[2], a[3], b[1] + 1], [b[0], 11, b[1]]], card); poly(q, [[-6, 11, -7], [-5, 15.6, -9], [5, 15.6, -9], [6, 11, -7]], card)
      for (const s of [[[-4.6, 6.6], [-1.4, 6.8], [-1.6, 9.6], [-4.4, 9.4], [-4.6, 6.6]], [[1.2, 7], [4.4, 6.6], [4.2, 9.6], [1.4, 9.4], [1.2, 7]], [[1, 5], [2.4, 3.4], [4.2, 5.2]]]) q.line(...s.map(([x, y]): Corner => [x, y, 7.1]))
      for (const k of [-1, 1]) { poly(q, [[k * 6.1, 4, 2], [k * 11, 2.6, -5], [k * 11, 2.6, -8], [k * 6.1, 4, -6]], c); q.add(new T.CylinderGeometry(1.9, 1.9, 2.4, 12).rotateX(Math.PI / 2).translate(k * 3, 5, -8), d, 40); box(q, k * 4 - 0.9, 0, 3.6, 1.8, 1.4, 1.8, card); box(q, k * 4 - 0.9, 0, -5.4, 1.8, 1.4, 1.8, card) } bar(q, [0, 11, -4], [0, 16, -4], 0.2, WOOD); poly(q, [[0, 16, -4], [0, 13.6, -4], [3.4, 14.8, -4]], c)
    } },
} satisfies Record<string, Make>
export type Kind = keyof typeof MAKES
export const KINDS = Object.keys(MAKES) as Kind[]
export const hull = (kind: Kind, color: string, other = '#f4ead2') => { const m: Make = MAKES[kind]; return { body: m.body(paint(color), paint(other)), lamps: m.lamps, r: m.r, high: m.high } }
/** Small, and gone in a moment: what fills a sky. Some 60 faces each. */
export const passing = (n: number, color: string): Draw => (q) => {
  const [c, k] = [paint(color), n % 5]
  if (k === 0) { q.add(new T.SphereGeometry(5, 10, 5).scale(1, 0.34, 1), c, 50); orb(q, 0, 1.6, 0, 2.2, WARM, 7) } else if (k === 1) { box(q, -2, -1.6, -6, 4, 3.6, 9, c); box(q, -1.7, -1.4, 3.4, 3.4, 3, 3.4, CREAM); sheet(q, -1.4, 0, 6.9, 2.8, 1.2, WARM) } else if (k === 2) { q.add(new T.ConeGeometry(2, 11, 7).rotateX(Math.PI / 2), c, 50); for (const s of [-1, 1]) poly(q, [[s * 1, 0, -1], [s * 5, 0, -6], [s * 1, 0, -5]], CREAM) } else if (k === 3) { q.add(new T.TorusGeometry(4, 0.9, 5, 12), c, 50); orb(q, 0, 0, 0, 1.7, WARM, 7) } else { for (let i = 0; i < 4; i++) box(q, -1.8, -1.6, 4 - i * 4.4, 3.6, 3.2, 3.8, i ? c : CREAM) }
  const back = k === 1 || k === 4 ? -10 : -6
  q.add(new T.ConeGeometry(0.8, 7, 6).rotateX(-Math.PI / 2).translate(0, 0, back - 3), HOT, 90)
}
