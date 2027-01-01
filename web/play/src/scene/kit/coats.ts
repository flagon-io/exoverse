/**
 * Those who come in at the back door: a coat down to good shoes, a scarf, a hat, and hands. That is all of them that one ever sees, from the
 * front as well. Each stands on 0 and looks to -z, and is drawn twice, so that what is in between can be worked out while they walk (kit.ts).
 */
import * as T from 'three'
import type { Corner, Solid } from '@/engine/paint/solid'
import { bar } from '@/scene/space/surface'
import { can, orb } from './exoparts'
import { box, type Draw, paint } from './kit'

export type Coat = { tall: number; coat: string; scarf: string; hat: 'brim' | 'wool' | 'cloth'; hatted: string; skin: string; stick?: boolean; /** What is worn over it in a kitchen. */ apron?: boolean; /** One foot has no shoe on. */ bare?: boolean; /** A sheet of paper on a board, instead of a stick. */ list?: boolean }
const [INK, SHOE, SOLE, STICK, CREAM, STEEL, WOOD, SOUP, WHITE, TEAL, RED, ORANGE] = ['#23202b', '#6b3f2a', '#3a2620', '#8a5f3c', '#f1e4c8', '#aab3bc', '#9a6a45', '#f2a83c', '#fffdf5', '#35b8ab', '#d5402f', '#ff8a3d'].map(paint)

const shoe = (q: Solid, x: number, y: number, z: number, tip = 0) => {
  const at = (g: T.BufferGeometry) => g.rotateX(tip).translate(x, y, z)
  q.add(at(new T.SphereGeometry(0.3, 12, 8).scale(0.86, 0.72, 1.55).translate(0, 0.27, -0.16)), SHOE, 60)
  q.add(at(new T.CylinderGeometry(0.29, 0.29, 0.11, 14).scale(0.92, 1, 1.62).translate(0, 0.06, -0.16)), SOLE, 40)
}
/** What is worn from the shoulders down: how wide at which height. */
const cloth = (q: Solid, points: [r: number, y: number][], c: T.Color, x = 0, z = 0) => q.add(new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), 20).scale(1, 1, 0.8).translate(x, 0, z), c, 35)
/** A hand around something that stands up straight: four fingers that go around it, and a thumb that closes them. out: from which side the arm comes. */
export function fist(q: Solid, [x, y, z]: Corner, skin: T.Color, out: number, r = 0.09) {
  q.add(new T.SphereGeometry(0.17, 10, 8).scale(0.72, 1.35, 1).translate(x + out * (r + 0.1), y, z + 0.05), skin, 60)
  for (let i = 0; i < 4; i++) q.add(new T.TorusGeometry(r + 0.05, 0.062, 7, 12, Math.PI * 1.25).rotateX(Math.PI / 2).rotateY(out > 0 ? 0.35 : Math.PI * 0.75 - 0.35).translate(x, y + 0.19 - i * 0.12, z), skin, 60)
  bar(q, [x + out * (r + 0.12), y + 0.2, z + 0.06], [x - out * 0.06, y + 0.25, z + r + 0.07], 0.13, skin)
}
/** Both hands around a bowl, from the sides: the fingers lie along it, and a thumb is on the rim. */
function holding(q: Solid, [x, y, z]: Corner, r: number, skin: T.Color, coat: T.Color, elbows: number) {
  for (const k of [-1, 1]) {
    q.add(new T.SphereGeometry(0.19, 10, 8).scale(0.6, 0.85, 1.15).translate(x + k * (r + 0.09), y + 0.2, z + 0.16), skin, 60)
    for (let i = 0; i < 4; i++) q.add(new T.TorusGeometry(r + 0.05, 0.058, 6, 10, 0.92 - i * 0.07).rotateX(-Math.PI / 2).rotateY(k > 0 ? 0 : Math.PI - (0.92 - i * 0.07)).translate(x, y + 0.36 - i * 0.105, z), skin, 60)
    bar(q, [x + k * (r + 0.05), y + 0.3, z + 0.22], [x + k * (r - 0.1), y + 0.47, z + 0.13], 0.13, skin)
    bar(q, [k * 0.95, 2.85, elbows], [x + k * (r + 0.16), y + 0.24, z + 0.44], 0.44, coat)
    orb(q, k * 0.95, 2.85, elbows, 0.23, coat, 10)
    bar(q, [k * 0.74, 3.55, 0], [k * 0.95, 2.85, elbows], 0.46, coat)
  }
}
/** From the collar up. Nothing shows between the one and the other, from any side. bow: how far it is bent over a bowl. */
function top(q: Solid, o: Coat, bow = 0) {
  const [scarf, hat] = [paint(o.scarf), paint(o.hatted)]
  const dim = hat.clone().multiplyScalar(0.72)
  const lean = (g: T.BufferGeometry) => g.translate(0, -3.9, 0).rotateX(-bow).translate(0, 3.9, 0)
  q.add(lean(new T.SphereGeometry(0.6, 14, 10).scale(1, 1, 0.94).translate(0, 4.42, 0)), scarf, 60)
  for (const [y, r, w] of [[4.02, 0.56, 0.23], [4.3, 0.55, 0.22]] as const) q.add(lean(new T.TorusGeometry(r, w, 8, 20).rotateX(Math.PI / 2).scale(1, 1, 0.92).translate(0, y, 0)), scarf, 50)
  q.add(new T.BoxGeometry(0.4, 1.2, 0.12).rotateX(0.16).rotateZ(-0.1).translate(0.3, 3.3, -0.78), scarf, 30)
  if (o.hat === 'brim') {
    q.add(lean(new T.CylinderGeometry(1.0, 1.04, 0.1, 24).rotateX(-0.12).translate(0, 4.66, 0)), hat, 40)
    q.add(lean(new T.CylinderGeometry(0.5, 0.62, 0.62, 18).rotateX(-0.12).translate(0, 5.0, 0.03)), hat, 40)
    q.add(lean(new T.CylinderGeometry(0.625, 0.64, 0.17, 18).rotateX(-0.12).translate(0, 4.79, 0.01)), dim, 40)
  } else if (o.hat === 'wool') {
    q.add(lean(new T.SphereGeometry(0.69, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56).scale(1, 1.06, 1).translate(0, 4.6, 0)), hat, 50)
    q.add(lean(new T.TorusGeometry(0.64, 0.17, 8, 20).rotateX(Math.PI / 2 - 0.08).translate(0, 4.56, 0)), dim, 50)
    q.add(lean(new T.SphereGeometry(0.22, 9, 7).translate(0, 5.42, 0)), dim, 60)
  } else {
    // a cloth, tied at the back
    q.add(lean(new T.SphereGeometry(0.72, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6).translate(0, 4.56, 0)), hat, 50)
    q.add(lean(new T.TorusGeometry(0.66, 0.12, 7, 20).rotateX(Math.PI / 2 - 0.2).translate(0, 4.46, 0)), dim, 50)
    for (const k of [-1, 1]) q.add(lean(new T.ConeGeometry(0.16, 0.5, 6).rotateZ(k * 2.4).translate(k * 0.18, 4.32, 0.76)), hat, 30)
  }
}
const buttons = (q: Solid) => { q.line([0, 0.62, -0.95], [0, 1.6, -0.81], [0, 2.7, -0.67], [0, 3.4, -0.7]); for (let i = 0; i < 4; i++) orb(q, 0.16, 1.55 + i * 0.52, -0.82 + i * 0.035, 0.08, INK, 7) }
const sized = (o: Coat, draw: (q: Solid) => void): Draw => (q) => {
  // drawn at the size of most of them, and made smaller or larger at the end
  const k = o.tall / 5.4
  const s = new Proxy(q, { get: (_, key) => key === 'add' ? (g: T.BufferGeometry, c: T.Color, n: number) => q.add(g.scale(k, k, k), c, n) : key === 'line' ? (...p: Corner[]) => q.line(...p.map((c): Corner => [c[0] * k, c[1] * k, c[2] * k])) : (q as never)[key] })
  draw(s)
}
/** On the way somewhere. foot: which one is ahead, from -1 to 1. carries: a ladle in the hand that would have a stick. */
export const walking = (o: Coat, foot: number, carries = false): Draw => sized(o, (q) => {
  const [coat, skin] = [paint(o.coat), paint(o.skin)]
  for (const k of [-1, 1]) {
    const [x, y, z] = [k * 0.36, Math.max(0, k * foot) * 0.12, -0.05 - k * foot * 0.5]
    if (!o.bare || k < 0) { shoe(q, x, y, z); continue }
    // three heels, and it would rather not touch the floor
    q.add(new T.SphereGeometry(0.26, 12, 8).scale(0.9, 0.6, 1.5).translate(x, y + 0.2, z - 0.16), skin, 60)
    for (let i = 0; i < 5; i++) orb(q, x - 0.19 + i * 0.095, y + 0.14, z - 0.56, 0.085 - i * 0.006, skin, 7)
    for (const e of [-0.2, 0, 0.2]) orb(q, x + e, y + 0.17, z + 0.24, 0.13, skin, 8)
  }
  cloth(q, [[0.02, 0.46], [1.16, 0.46], [1.02, 1.6], [0.82, 2.7], [0.88, 3.35], [0.6, 3.95], [0.02, 4.0]], coat)
  buttons(q)
  if (o.apron) apron(q)
  // one hand in its pocket, and one that has something to do
  bar(q, [-0.76, 3.55, 0], [-1.06, 2.75, 0.12], 0.46, coat); orb(q, -1.06, 2.75, 0.12, 0.23, coat, 10); bar(q, [-1.06, 2.75, 0.12], [-0.6, 2.0, -0.36], 0.42, coat)
  const on: Corner = [0.95, 2.62, -0.92 - foot * 0.1]
  bar(q, [0.76, 3.55, 0], [1.12, 2.82, -0.14], 0.46, coat); orb(q, 1.12, 2.82, -0.14, 0.23, coat, 10)
  if (o.stick || carries || o.list) { bar(q, [1.12, 2.82, -0.14], [on[0] + 0.14, on[1], on[2] + 0.2], 0.42, coat); fist(q, on, skin, 1) } else bar(q, [1.12, 2.82, -0.14], [0.6, 2.0, -0.36], 0.42, coat)
  if (o.stick) { bar(q, [on[0], 0, on[2] - 0.05], [on[0], 3.7, on[2]], 0.17, STICK); q.add(new T.TorusGeometry(0.2, 0.085, 7, 12, Math.PI).rotateY(Math.PI / 2).translate(on[0], 3.7, on[2] + 0.2), STICK, 60) }
  // held by its edge: the board lies in the hand, with the thumb in front of it
  if (o.list) { box(q, on[0] - 1.02, on[1] - 0.42, on[2] - 0.05, 1.06, 1.36, 0.07, STICK); box(q, on[0] - 0.95, on[1] - 0.36, on[2] - 0.075, 0.92, 1.2, 0.03, WHITE); q.line([on[0] - 0.82, on[1] + 0.5, on[2] - 0.08], [on[0] - 0.2, on[1] + 0.5, on[2] - 0.08]); bar(q, [on[0] - 0.62, on[1] + 0.88, on[2] - 0.09], [on[0] - 0.34, on[1] + 0.88, on[2] - 0.09], 0.13, STEEL) }
  if (carries) ladle(q, [on[0], on[1] - 0.7, on[2]], [on[0], on[1] + 1.1, on[2]])
  top(q, o)
})
const apron = (q: Solid) => { q.add(new T.LatheGeometry([[1.2, 0.72], [1.05, 1.65], [0.87, 2.7]].map(([r, y]) => new T.Vector2(r, y)), 12, Math.PI * 0.68, Math.PI * 0.64).scale(1, 1, 0.82), CREAM, 35); q.add(new T.TorusGeometry(0.88, 0.06, 6, 20).rotateX(Math.PI / 2).scale(1, 1, 0.82).translate(0, 2.7, 0), CREAM, 50); for (const k of [-1, 1]) bar(q, [0, 2.7, 0.76], [k * 0.34, 2.1, 0.86], 0.1, CREAM) }
/** From the end of its handle down to what it holds. */
export const ladle = (q: Solid, low: Corner, high: Corner) => {
  bar(q, low, high, 0.11, STEEL)
  q.add(new T.SphereGeometry(0.3, 12, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(low[0], low[1] + 0.02, low[2] - 0.28), STEEL, 60)
  q.add(new T.TorusGeometry(0.3, 0.04, 6, 16).rotateX(Math.PI / 2).translate(low[0], low[1] + 0.02, low[2] - 0.28), STEEL, 60)
  q.add(new T.TorusGeometry(0.1, 0.04, 6, 10).translate(high[0], high[1] + 0.08, high[2]), STEEL, 60)
}
/** In front of a pot, with a ladle in it, or with the ladle where the scarf is. */
export const tasting = (o: Coat, up: number): Draw => sized(o, (q) => {
  const [coat, skin] = [paint(o.coat), paint(o.skin)]
  for (const k of [-1, 1]) shoe(q, k * 0.36, 0, -0.05)
  cloth(q, [[0.02, 0.46], [1.16, 0.46], [1.02, 1.6], [0.82, 2.7], [0.88, 3.35], [0.6, 3.95], [0.02, 4.0]], coat)
  if (o.apron) apron(q)
  bar(q, [-0.76, 3.55, 0], [-1.06, 2.75, 0.12], 0.46, coat); orb(q, -1.06, 2.75, 0.12, 0.23, coat, 10); bar(q, [-1.06, 2.75, 0.12], [-0.6, 2.0, -0.36], 0.42, coat)
  const mix = (u: number, v: number) => u + (v - u) * up
  const on: Corner = [mix(0.8, 0.62), mix(3.9, 3.95), mix(-1.9, -1.5)]
  const elbow: Corner = [1.2, mix(3, 3.15), -0.75]
  bar(q, [0.76, 3.55, 0], elbow, 0.46, coat); orb(q, ...elbow, 0.23, coat, 10); bar(q, elbow, [on[0] + 0.14, on[1], on[2] + 0.2], 0.42, coat)
  fist(q, on, skin, 1)
  // through the hand, down into the pot, or across to where the scarf is
  ladle(q, [mix(0.8, 0.08), mix(2.65, 4.2), mix(-1.9, -0.72)], [mix(0.8, 0.95), mix(4.5, 3.81), mix(-1.9, -1.98)])
  top(q, o, -up * 0.12)
})
/** On a chair whose seat is SEAT high, with both hands around a bowl on a table that is TABLE high. bow: how far down over it. */
export const [SEAT, TABLE] = [1.9, 2.95]
const seated = (q: Solid, coat: T.Color) => {
  cloth(q, [[0.02, 1.7], [1.0, 1.72], [0.98, 2.2], [0.82, 2.9], [0.86, 3.4], [0.6, 3.95], [0.02, 4.0]], coat)
  q.add(new T.SphereGeometry(1, 16, 9).scale(0.98, 0.42, 1.15).translate(0, 2.1, -0.7), coat, 60)
}
export const sitting = (o: Coat, bow: number, k = o.tall / 5.4): Draw => (q) => {
  // whoever is small sits on something, so that everybody gets to the table
  const by = { ...o, tall: 5.4 }
  const lift = SEAT * (1 - k)
  if (lift > 0.1) box(q, -0.95, SEAT, -0.85, 1.9, lift, 1.7, paint(o.scarf))
  const s = new Proxy(q, { get: (_, key) => key === 'add' ? (g: T.BufferGeometry, c: T.Color, n: number) => q.add(g.scale(k, k, k).translate(0, lift, 0), c, n) : key === 'line' ? (...p: Corner[]) => q.line(...p.map((c): Corner => [c[0] * k, c[1] * k + lift, c[2] * k])) : (q as never)[key] })
  const [coat, skin] = [paint(o.coat), paint(o.skin)]
  seated(s, coat)
  s.add(new T.CylinderGeometry(0.86, 0.94, 1.5, 16, 1, true).scale(1, 1, 0.34).translate(0, 1.3, -1.5), coat, 50)
  for (const e of [-1, 1]) shoe(s, e * 0.36, 0.02, -1.72)
  if (o.apron) apron(s)
  top(s, by, 0.06 + bow * 0.16)
  const at: Corner = [0, TABLE, -2.02]
  dish(q, at)
  holding(q, at, 0.47, skin, coat, -0.72)
}
export const dish = (q: Solid, [x, y, z]: Corner, c = CREAM) => { can(q, x, y, z, 0.3, 0.44, c, 18, 0.47); q.add(new T.TorusGeometry(0.46, 0.035, 6, 20).rotateX(Math.PI / 2).translate(x, y + 0.44, z), WHITE, 60); can(q, x, y + 0.4, z, 0.41, 0.05, SOUP, 18) }
/** The smallest of them, on a chair, with one shoe on, and the other foot held up. warm: with a sock on it. */
export const smallest = (o: Coat, up: number, warm: boolean): Draw => (q) => {
  const k = 0.62
  const lift = SEAT * (1 - k)
  const s = new Proxy(q, { get: (_, key) => key === 'add' ? (g: T.BufferGeometry, c: T.Color, n: number) => q.add(g.scale(k, k, k).translate(0, lift, 0), c, n) : key === 'line' ? (...p: Corner[]) => q.line(...p.map((c): Corner => [c[0] * k, c[1] * k + lift, c[2] * k])) : (q as never)[key] })
  const [coat, skin] = [paint(o.coat), paint(o.skin)]
  seated(s, coat)
  s.add(new T.CylinderGeometry(0.86, 0.98, 0.8, 16, 1, true).scale(1, 1, 0.34).translate(0, 1.68, -1.5), coat, 50)
  // the one with the shoe hangs down, and doesn't reach the floor
  bar(s, [-0.4, 1.6, -1.55], [-0.4, 0.72, -1.62], 0.3, INK); shoe(s, -0.4, 0.36, -1.66, 0.2)
  // and the other: a knee, and a foot with its toes to the ceiling
  const [y, z] = [2.15 + up * 0.28, -2.75]
  bar(s, [0.4, 1.95, -1.3], [0.42, y, z + 0.1], 0.36, skin)
  const foot = (g: T.BufferGeometry) => g.rotateX(-0.12).translate(0.42, y, z)
  const at = (r: number, x: number, h: number, d: number, c: T.Color, tall = 1) => s.add(foot(new T.SphereGeometry(r, 12, 9).scale(1, tall, 0.8).translate(x, h, d)), c, 60)
  if (warm) {
    s.add(foot(new T.CapsuleGeometry(0.27, 0.72, 5, 12).scale(1.05, 1, 0.8).translate(0, 0.42, -0.02)), ORANGE, 60)
    at(0.285, 0, 0.93, -0.03, RED, 0.8)
    for (const x of [-0.27, 0, 0.27]) at(0.2, x, -0.16 + Math.abs(x) * 0.5, 0.02, TEAL)
    const on = (u: number): Corner => [0.42 - u * 0.02, y + (1.95 - y) * u, z + 0.1 + (-1.4 - z) * u]
    for (let i = 0; i < 5; i++) bar(s, on(i * 0.17), on((i + 1) * 0.17), i > 3 ? 0.48 : 0.42, i > 3 ? RED : i % 2 ? CREAM : ORANGE)
  } else {
    s.add(foot(new T.CapsuleGeometry(0.22, 0.6, 5, 12).scale(1.05, 1, 0.72).translate(0, 0.38, -0.02)), skin, 60)
    // five toes, and three heels
    for (let i = 0; i < 5; i++) at([0.115, 0.09, 0.085, 0.08, 0.07][i], -0.2 + i * 0.1, 0.94 - i * i * 0.012, -0.04, skin)
    for (const x of [-0.25, 0, 0.25]) at(0.17, x, -0.14 + Math.abs(x) * 0.5, 0.02, skin)
  }
  // both hands hold on to the seat
  for (const e of [-1, 1]) { bar(s, [e * 0.74, 3.5, 0], [e * 1.12, 2.65, 0.05], 0.44, coat); orb(s, e * 1.12, 2.65, 0.05, 0.22, coat, 10); bar(s, [e * 1.12, 2.65, 0.05], [e * 1.08, 2.0, -0.3], 0.4, coat); for (let i = 0; i < 4; i++) bar(s, [e * 1.14, 1.96, -0.2 - i * 0.12], [e * 1.06, 1.62, -0.2 - i * 0.12], 0.115, skin) }
  top(s, o, up * 0.05)
}
/** Good for the back door and for a kitchen: seat, legs and a back. Its front is to -z. */
export const chair = (n: number): Draw => (q) => {
  const c = [WOOD, TEAL, RED, CREAM][n % 4]
  box(q, -0.95, SEAT - 0.2, -0.85, 1.9, 0.2, 1.8, c)
  for (const x of [-0.86, 0.7]) for (const z of [-0.76, 0.76]) box(q, x, 0, z, 0.17, z > 0 ? 4 : SEAT - 0.2, 0.17, c, false)
  if (n % 3) for (const y of [2.6, 3.4]) box(q, -0.86, y, 0.78, 1.72, 0.42, 0.13, c)
  else { for (let i = 0; i < 4; i++) box(q, -0.6 + i * 0.34, SEAT, 0.8, 0.12, 1.8, 0.1, c, false); box(q, -0.9, 3.6, 0.76, 1.8, 0.4, 0.17, c) }
}
export const loaf: Draw = (q) => { q.add(new T.SphereGeometry(0.5, 14, 9).scale(1.7, 0.72, 0.9).translate(0, 0.34, 0), paint('#c98a4a'), 60); for (let i = 0; i < 4; i++) q.add(new T.BoxGeometry(0.08, 0.06, 0.62).rotateY(0.5).translate(-0.5 + i * 0.32, 0.68 - Math.abs(i - 1.5) * 0.04, 0), paint('#f1d9a8'), 30) }
const WHOSE: [Coat['coat'], string, Coat['hat'], string, string][] = [
  ['#3f64a8', '#d5402f', 'brim', '#2c4a80', '#8f5a40'], ['#7a5a3c', '#f1c14a', 'wool', '#b8583a', '#6f4632'], ['#4f7a5a', '#f1e4c8', 'brim', '#3a5a44', '#b98f78'], ['#8a4a5c', '#8fd0c8', 'cloth', '#e0a23c', '#8f5a40'],
  ['#5a5468', '#ff8a5c', 'brim', '#3c3848', '#a5705a'], ['#b0763c', '#2f8f8c', 'wool', '#2f6f7c', '#6f4632'], ['#2f6f7c', '#ffc24a', 'cloth', '#d5402f', '#c9a088'],
]
export const guest = (i: number): Coat => { const [coat, scarf, hat, hatted, skin] = WHOSE[(i * 3) % 7]; return { coat, scarf, hat, hatted: i > 6 ? WHOSE[(i * 2 + 1) % 7][3] : hatted, skin, tall: [5.4, 4.9, 5.8, 5.1, 6, 4.6, 5.3][(i * 2) % 7], stick: i % 5 !== 4 } }
export const PIM: Coat = { tall: 4.3, coat: '#7a6ac0', scarf: '#f1e4c8', hat: 'cloth', hatted: '#d5402f', skin: '#8f5a40', apron: true }
export const SMALL: Coat = { tall: 2.9, coat: '#e0a23c', scarf: '#2f8f8c', hat: 'wool', hatted: '#ff8a5c', skin: '#a5705a', bare: true }
export const NELLA: Coat = { tall: 5.2, coat: '#4f7a5a', scarf: '#f1c14a', hat: 'brim', hatted: '#3a5a44', skin: '#f1e4c8', list: true }
