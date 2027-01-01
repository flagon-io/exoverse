/** What stands in Downstairs: bones of somebody far too large, iron, trees with telephones in them, a buffet without an end, and what an office needs. All of it looks to +z. */
import * as T from 'three'
import { bottom, SPINE, spineAt, spot, WELL } from '@/rules/places/downstairs'
import { dice } from '@/rules/base/rough'
import { made } from '@/engine/paint/finishes'
import { type Corner, Solid } from '@/engine/paint/solid'
import { bar, ring } from '@/scene/space/surface'
import { carve, carved, cut, egg, limb, melt, type Skin } from '@/scene/kit/carve'
import { can, orb } from '@/scene/kit/exoparts'
import { box, type Draw, frame, paint, type Pile, poly, sheet } from '@/scene/kit/kit'
import { horn } from './sleeper'

export const [RED, OX, PLUM, COAL, IRON, BRASS, CREAM, COLD, LAVA, HOT, PAPER] = ['#c4283a', '#7d1a2a', '#451a30', '#24101c', '#5a3a48', '#dba544', '#f4dfc0', '#cdf1ff', '#ff5a1a', '#ffc93a', '#fff6e4'].map(paint)
/** g: what shines by itself. */
export type Both = (q: Solid, f: Solid, g: Solid) => void
export function raise(p: Pile, glow: Pile, draw: Both, x = 0, y = 0, z = 0, turn = 0) {
  const [q, f, g] = [new Solid(), new Solid(), new Solid()]
  draw(q, f, g)
  p.put({ q: q.arrays(), fine: f.arrays().edges }, x, y, z, turn)
  const l = g.arrays()
  if (l.points.length) glow.put({ q: l, fine: new Float32Array(0) }, x, y, z, turn)
}
const shade = (c: T.Color, k: number) => c.clone().multiplyScalar(k)
/** The front of a drawer, at a corner of a wall that looks to +z. */
const drawer = (q: Solid, f: Solid, x: number, y: number, z: number, w: number, h: number, c: T.Color, near: boolean) => {
  sheet(q, x + 0.5, y + 0.5, z + 0.12, w - 1, h - 1, c); (near ? frame(q, x + 0.5, y + 0.5, z + 0.14, w - 1, h - 1) : frame(f, x + 0.5, y + 0.5, z + 0.14, w - 1, h - 1))
  const m = x + w / 2
  sheet(q, m - w * 0.2, y + h * 0.56, z + 0.2, w * 0.4, h * 0.22, CREAM); f.line([m - w * 0.14, y + h * 0.67, z + 0.24], [m + w * 0.12, y + h * 0.67, z + 0.24])
  if (near) box(q, m - w * 0.14, y + h * 0.3, z + 0.2, w * 0.28, h * 0.09, 0.8, BRASS, false); else sheet(q, m - w * 0.14, y + h * 0.3, z + 0.22, w * 0.28, h * 0.09, BRASS)
}
/** One that nobody pushed back in, with what is in it. */
const pulled = (q: Solid, x: number, y: number, z: number, w: number, h: number, out: number, c: T.Color, roll: () => number) => {
  box(q, x + 0.6, y + 0.6, z, w - 1.2, h * 0.62, out, c); drawer(q, q, x, y, z + out, w, h, c, true)
  for (let i = 0; i < 6; i++) { const at = z + out * (0.12 + i * 0.14); const u = h * (0.72 + roll() * 0.34); sheet(q, x + 1.2, y + 0.8, at, w - 2.4, u, PAPER); const t = x + 1.4 + roll() * (w - 5); sheet(q, t, y + 0.8 + u, at, 2, h * 0.09, [RED, BRASS, COLD][i % 3]); q.line([x + 1.2, y + 0.8 + u, at], [x + w - 1.2, y + 0.8 + u, at]) }
}
/** A roof with a gable, and a point on it that was made for bills. */
const spire = (q: Solid, x: number, y: number, z: number, r: number, h: number, c: T.Color) => { box(q, x - r, y, z - r, r * 2, r * 1.6, r * 2, c); q.add(new T.ConeGeometry(r * 1.3, h, 4, 1).rotateY(Math.PI / 4).translate(x, y + r * 1.6 + h / 2, z), c, 20); bar(q, [x, y + r * 1.6 + h, z], [x, y + r * 1.6 + h * 1.3, z], 0.3, BRASS) }

export const cabinet = (w: number, d: number, h: number, c: T.Color, seed: number, near = true): Both => (q, f, g) => {
  const roll = dice(seed)
  const base = near ? 10 : 0
  const n = Math.max(2, Math.round(w / (near ? 11 : 15)))
  const rows = Math.round((h - base) / (near ? 8.6 : 12))
  const [dw, dh, z] = [(w - 3) / n, (h - base) / rows, d / 2]
  box(q, -w / 2, 0, -z, w, h, d, shade(c, 0.72), true, shade(c, 0.6))
  for (const k of [-1, 1]) box(q, k * (w / 2 - 0.6) - 1.4, 0, z - 1, 2.8, h + 3, 2.6, c)
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const [x, y, t] = [-w / 2 + 1.5 + i * dw, base + j * dh, roll()]
    if (near && t < 0.07 && j > 0) pulled(q, x, y, z, dw, dh, 5 + roll() * 6, c, roll)
    else if (t > 0.95) { sheet(q, x + 0.6, y + 0.6, z + 0.1, dw - 1.2, dh - 1.2, COAL); sheet(g, x + 1.1, y + 1.1, z + 0.16, dw - 2.2, dh - 2.2, roll() < 0.5 ? HOT : LAVA) } // somebody works in there
    else drawer(q, f, x, y, z, dw, dh, t < 0.5 ? c : shade(c, 0.86), near && j < 4)
  }
  if (near) { // a door for those who can't reach the drawers
    for (const x of n > 2 ? [-w / 4, w / 4] : [0]) { const p: Corner[] = [[x - 3.4, 0, z + 0.2], [x + 3.4, 0, z + 0.2], [x + 3.4, 6, z + 0.2], [x, 9.4, z + 0.2], [x - 3.4, 6, z + 0.2]]; poly(q, p, COAL); poly(g, p.map(([a, b, e]): Corner => [x + (a - x) * 0.72, b * 0.8, e + 0.1]), COLD, false); f.line([x, 0, z + 0.4], [x, 7.4, z + 0.4]) }
    box(q, -w / 2 - 0.6, base - 0.8, z - 1, w + 1.2, 1.2, 3, BRASS)
  }
  // the gable is a card out of a card index, tab and all
  const top = h + w * 0.55
  poly(q, [[-w / 2, h, z + 0.4], [w / 2, h, z + 0.4], [w * 0.14, top, z + 0.4], [-w * 0.14, top, z + 0.4]], c); poly(q, [[-w / 2, h, z - 5], [w / 2, h, z - 5], [w * 0.14, top, z - 5], [-w * 0.14, top, z - 5]], shade(c, 0.6))
  for (const k of [-1, 1]) q.triangles([[k * w / 2, h, z + 0.4], [k * w * 0.14, top, z + 0.4], [k * w * 0.14, top, z - 5], [k * w / 2, h, z + 0.4], [k * w * 0.14, top, z - 5], [k * w / 2, h, z - 5]], shade(c, 0.8))
  poly(g, ring(14, w * 0.13).map(([a, b]): Corner => [a, h + w * 0.2 + b, z + 0.7]), HOT, false); q.line(...ring(14, w * 0.13).map(([a, b]): Corner => [a, h + w * 0.2 + b, z + 0.8])); for (const a of [0, 1.05, 2.1]) q.line([Math.cos(a) * w * 0.13, h + w * 0.2 + Math.sin(a) * w * 0.13, z + 0.8], [-Math.cos(a) * w * 0.13, h + w * 0.2 - Math.sin(a) * w * 0.13, z + 0.8])
  for (const k of [-1, 1]) spire(q, k * (w / 2 - 1), h + 2, z - 2, 2.6, w * 0.6, shade(c, 0.9))
}
/** It has a mouth, two windows over it, and a temper. */
export const furnace = (r: number, h: number, seed: number, near = true): Both => (q, f, g) => {
  const roll = dice(seed)
  const c = seed % 2 ? IRON : PLUM
  const n = near ? 22 : 14
  can(q, 0, 0, 0, r * 1.08, 4, COAL, n); can(q, 0, 4, 0, r, h * 0.6, c, n); q.add(new T.SphereGeometry(r, n, 8, 0, 6.2832, 0, Math.PI / 2).scale(1, 0.7, 1).translate(0, 4 + h * 0.6, 0), c, 40)
  for (const y of [6, h * 0.34, h * 0.56]) { can(q, 0, y, 0, r + 0.7, 2.4, OX, n); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.3; orb(q, Math.sin(a) * (r + 0.8), y + 1.2, Math.cos(a) * (r + 0.8), 0.6, BRASS, 6) } }
  const face = (x: number, y: number, o = 0.4): Corner => { const a = x / r; return [Math.sin(a) * (r + o), y, Math.cos(a) * (r + o)] }
  // the mouth, wide enough for a truck full of forms
  const [mw, my, mh] = [r * 0.62, h * 0.09 + 3, h * 0.17]
  for (let i = 0; i < 12; i++) { const [a, b] = [-mw + (i / 12) * mw * 2, -mw + ((i + 1) / 12) * mw * 2]; const y = (x: number) => mh * Math.sqrt(Math.max(0, 1 - (x / mw) ** 2)); const s = (o: Solid, k: number, off: number, m: T.Color) => o.triangles([face(a * k, my - (k - 1) * 3, off), face(b * k, my - (k - 1) * 3, off), face(b * k, my + y(b) * k, off), face(a * k, my - (k - 1) * 3, off), face(b * k, my + y(b) * k, off), face(a * k, my + y(a) * k, off)], m); s(q, 1.16, 0.9, BRASS); s(g, 1, 1.1, i % 3 ? LAVA : HOT) }
  for (let i = 1; i < 8; i++) { const x = -mw + (i / 8) * mw * 2; const y = mh * Math.sqrt(1 - (x / mw) ** 2); bar(q, face(x, my - 0.5, 1.6), face(x, my + y, 1.6), 0.7, COAL) }
  for (const k of [-1, 1]) { const [x, y] = [k * r * 0.4, h * 0.46]; const o = (m: Solid, w: number, off: number, z: T.Color) => { const p = ring(12, w).map(([a, b]): Corner => face(x + a, y + (k * a > w * 0.2 ? Math.min(b, w * 0.7) : b), off)); poly(m, p, z, m === q) }; o(q, r * 0.2, 0.9, BRASS); o(g, r * 0.14, 1.2, HOT); bar(q, face(x - r * 0.24, y + r * (0.2 + k * 0.05), 1.6), face(x + r * 0.24, y + r * (0.2 - k * 0.05), 1.6), 0.9, OX) }
  const many = near ? 3 : 2
  for (let i = 0; i < many; i++) { const [x, l] = [(i - (many - 1) / 2) * r * 0.62, h * (0.5 + roll() * 0.5)]; can(q, x, h * 0.62, -r * 0.2, r * 0.17, l, shade(c, 0.8), 12); can(q, x, h * 0.62 + l, -r * 0.2, r * 0.22, 3, BRASS, 12); can(g, x, h * 0.62 + l + 3, -r * 0.2, r * 0.13, 1, HOT, 10); for (let k = 0; k < 3; k++) q.add(new T.IcosahedronGeometry(r * (0.2 + k * 0.1), 1).translate(x + k * r * 0.16, h * 0.62 + l + 8 + k * r * 0.4, -r * 0.2), shade(OX, 0.7 + k * 0.12), 60) }
  if (near) for (const k of [-1, 1]) { bar(q, [k * r * 0.9, 5, r * 0.6], [k * r * 1.4, 5, r * 0.9], 1.4, BRASS); bar(q, [k * r * 1.4, 0, r * 0.9], [k * r * 1.4, h * 0.4, r * 0.9], 1.4, BRASS); f.line([k * r * 1.4 - 1, 8, r * 0.9 + 1.4], [k * r * 1.4 + 1, 8, r * 0.9 + 1.4]) }
}
/** Floors and floors of it, all lit, since nobody may switch off the light before everybody has gone. */
export const office = (w: number, d: number, h: number, seed: number, near = true): Both => (q, _, g) => {
  const roll = dice(seed)
  const [c, z, step] = [[OX, PLUM, IRON][seed % 3], d / 2, near ? 14 : 18]
  box(q, -w / 2, 0, -z, w, h, d, c, true, shade(c, 0.7))
  const cold = seed % 4 !== 1
  for (let j = near ? 1 : 0; j < Math.floor(h / step); j++) {
    const y = j * step + 3
    if (roll() < 0.12) continue
    const n = Math.round(w / 7)
    for (let i = 0; i < n; i++) {
      const [x, t] = [-w / 2 + 2 + (i * (w - 4)) / n, roll()]
      const l = (w - 4) / n
      sheet(t < 0.16 ? q : g, x + 0.3, y, z + 0.1, l - 0.6, step - 6, t < 0.16 ? COAL : cold ? (t < 0.6 ? COLD : shade(COLD, 0.82)) : t < 0.6 ? HOT : LAVA)
      if (near && t > 0.45) { // a head with horns, over a desk
        const m = x + l / 2
        sheet(q, m - 2, y, z + 0.2, 4, 2.6, COAL); poly(q, ring(8, 1.1).map(([a, b]): Corner => [m + a, y + 4 + b, z + 0.2]), COAL, false); sheet(q, m - 1.5, y + 2, z + 0.22, 3, 1.4, COAL); for (const k of [-1, 1]) q.triangles([[m + k * 0.4, y + 4.8, z + 0.2], [m + k * 1.1, y + 4.5, z + 0.2], [m + k * 1.3, y + 6.2, z + 0.2]], COAL)
      }
    }
    box(q, -w / 2 - 0.4, y - 1.6, z, w + 0.8, 1.2, 1.2, shade(c, 1.25), near)
  }
  if (near) { sheet(g, -6, 0.4, z + 0.3, 12, 8, COLD); for (const x of [-6, 0, 6]) box(q, x - 0.4, 0, z, 0.8, 9, 1, BRASS); box(q, -8, 9, z, 16, 1.4, 5, RED) }
  for (let i = 0; i < 3; i++) box(q, -w / 2 + 3 + i * w * 0.3, h, -z + 3, w * 0.16, 6 + roll() * 14, d * 0.4, shade(c, 0.8))
}
/** Links, from one place to another. They hang a little. */
export const chain = (q: Solid, a: Corner, b: Corner, sag: number, size: number, c: T.Color) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const n = Math.round(l / (size * 1.5))
  const at = (u: number) => new T.Vector3(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (b[2] - a[2]) * u)
  for (let i = 0; i < n; i++) { const [p, r] = [at(i / n), at((i + 1) / n)]; const m = new T.Matrix4().compose(p.clone().lerp(r, 0.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), r.sub(p).normalize()).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), i % 2 ? Math.PI / 2 : 0)), new T.Vector3(1, 1, 1)); q.add(new T.TorusGeometry(size * 0.62, size * 0.16, 5, 10).scale(1.5, 1, 1).applyMatrix4(m), c, 70) }
}
/** Whoever works here: two horns, a tie, and a stack of something. m: the other foot. */
export const clerk = (kind: number, m = 0): Draw => (q, f) => {
  const skin = [RED, paint('#e0564a'), paint('#8a2f6a'), paint('#e88a4a')][kind % 4]
  const [shirt, pants] = [[PAPER, COLD, paint('#ffd9c8')][kind % 3], [COAL, paint('#33304a')][kind % 2]]
  const k = m ? -1 : 1
  for (const s of [-1, 1]) { const o = s * k * 0.75; bar(q, [s * 0.55, 2.1, 0], [s * 0.55, 0.3, o], 0.42, pants); box(q, s * 0.55 - 0.45, 0, o - 0.9, 0.9, 0.5, 1.4, COAL); bar(q, [s * 1.25, 3.7, 0], [s * 1.35, 2.5, kind % 2 ? -1 : -o], 0.32, shirt); orb(q, s * 1.35, 2.4, kind % 2 ? -1.2 : -o * 1.1, 0.36, skin, 7) }
  q.add(new T.CylinderGeometry(0.95, 1.25, 2.3, 10).translate(0, 3, 0), shirt, 50); poly(q, [[-0.3, 4, -1.02], [0.3, 4, -1.02], [0.36, 2.6, -1.22], [0, 2.2, -1.26], [-0.36, 2.6, -1.22]], kind % 3 === 2 ? BRASS : OX)
  orb(q, 0, 5.1, 0, 1.15, skin, 12, 0.95)
  for (const s of [-1, 1]) { q.add(new T.ConeGeometry(0.3, 1.2, 7).rotateZ(-s * 0.45).translate(s * 0.75, 6.35, 0), CREAM, 40); orb(q, s * 0.42, 5.25, -0.92, 0.34, PAPER, 8); orb(q, s * 0.42, 5.2, -1.22, 0.13, COAL, 5); if (kind % 4 === 1) q.line(...ring(10, 0.46).map(([a, b]): Corner => [s * 0.42 + a, 5.25 + b, -1.3])) }
  f.line([-0.4, 4.55, -1.04], [0, 4.62, -1.1], [0.4, 4.55, -1.04])
  bar(q, [0, 2.2, 1.1], [0, 1.5, 1.9], 0.14, skin); bar(q, [0, 1.5, 1.9], [0, 2.4, 2.5], 0.14, skin); q.triangles([[0, 3, 2.6], [0, 2.3, 2.2], [0, 2.3, 2.9]], skin)
  if (kind % 2) for (let i = 0; i < 3 + kind; i++) box(q, -1 + ((i * 7) % 3) * 0.08, 2.5 + i * 0.34, -2.1, 2, 0.3, 1.3, i % 3 ? PAPER : [BRASS, COLD][i % 2])
  else box(q, 1.1, 1, -0.9, 0.5, 1.3, 1.8, OX)
}

export const [BONE, OLD_BONE, STEEL, BARK, ICE, FROST, INK] = ['#d8b996', '#a5806c', '#4a3a4c', '#2f2029', '#8fd6f0', '#e2f7ff', '#1a1226'].map(paint)

const beasts: Skin[] = []
/** The head of something that had a bad temper and a very long face. About 100 wide and 120 high without its horns, and its jaw is at y 0. way: one can walk in at its mouth and out at the back. */
export const skull = (q: Solid, jaw = true, way = false) => {
  const beast = (beasts[+way] ??= carve((x, y, z) => {
    const a = Math.abs(x)
    let d = egg(a, y, z, [0, 88, -6], [43, 34, 40])
    d = melt(d, egg(a, y, z, [0, 52, 22], [25, 40, 30]), 22)
    d = melt(d, limb(a, y, z, [38, 66, 14], [17, 34, 34], 10, 7), 10)
    d = melt(d, limb(a, y, z, [7, 92, 34], [40, 84, 22], 9, 8), 9)
    d = cut(d, egg(a, y, z, [22, 74, 34], [12.5, 10, 22]), 4)
    d = cut(d, egg(a, y, z, [7, 40, 52], [4.6, 11, 12]), 3)
    d = cut(d, egg(a, y, z, [46, 50, -4], [16, 26, 18]), 8)
    if (way) d = cut(d, Math.max(a - 13.4, y - 30), 5)
    return cut(d, y - 13, 6)
  }, [-60, 6, -56], [60, 130, 66], 2.7))
  carved(q, beast, (_, y) => (y < 30 ? OLD_BONE : BONE))
  for (const k of [-1, 1]) for (let i = way ? 2 : 0; i < 5; i++) horn(q, [[k * (4 + i * 5), 17, 45 - i * 5], [k * (4.6 + i * 5.4), 8, 47 - i * 5], [k * (4.6 + i * 5.2), i === 3 ? -14 : -2, 46 - i * 5]], i === 3 ? 4 : 2.7, CREAM, undefined, 7)
  if (jaw) for (const k of [-1, 1]) horn(q, [[k * 34, 30, -8], [k * 33, 2, 4], [k * 20, -14, 30], [k * 1, -17, 41]], 7, OLD_BONE, undefined, 9, 0.7)
}
/** Two pillars, a lintel of bone, and doors that were left open the last time somebody important came. open: half as wide as the way through. */
export const gate = (open: number, wide: number): Both => (q, f, g) => {
  const [stone, dark] = [made('ashlar', '#3c2430', { size: 5, wear: 3 }), made('ashlar', '#2b1a24', { size: 8, wear: 3 })]
  for (const k of [-1, 1]) {
    const x = k * (open + 17)
    // each pillar has a back like a buttress, ribs up its front, and somebody's horn on top
    for (const [w, d, y, h] of [[36, 38, 0, 14], [29, 30, 14, 118], [34, 34, 132, 9], [24, 25, 141, 42], [30, 30, 183, 7]]) q.prism([[x - w / 2, -d / 2], [x + w / 2, -d / 2], [x + w / 2, d / 2], [x - w / 2, d / 2]], y, y + h, stone, y ? stone : dark)
    for (let i = 0; i < 9; i++) horn(q, [[x - k * 15, 22 + i * 12.5, 8], [x - k * 9, 24 + i * 12.5, 18.5], [x + k * 6, 24 + i * 12.5, 18.5], [x + k * 15, 18 + i * 12.5, 12]], 2.3, i % 3 ? BONE : OLD_BONE, undefined, 6, 0.5)
    horn(q, [[x, 188, 0], [x + k * 26, 214, 0], [x + k * 30, 262, 4], [x + k * 4, 298, 12]], 11, BONE, IRON)
    for (const y of [40, 88]) { const u = x + k * 0; box(q, u - 3, y, 15.4, 6, 3, 8, STEEL); can(q, u, y + 3, 25, 4.4, 5, STEEL, 8, 6); for (let i = 0; i < 3; i++) g.add(new T.ConeGeometry(3.8 - i, 9 + i * 3, 6).translate(u + (i - 1) * 1.6, y + 12, 25 + (i % 2)), i ? HOT : LAVA, 60) }
    // a door, half open: plates of iron, spikes, and a letter slot
    const [c, d] = [Math.cos(1.33), Math.sin(1.33)]
    const at = (u: number, y: number, o = 0): Corner => [k * (open - u * c + o * d), y, 10 + u * d + o * c]
    const plate = made('plates', '#4b3441', { size: 5, wear: 1 })
    const W = open - 1
    for (const o of [0, 2.4]) q.triangles([at(0, 0.5, o), at(W, 0.5, o), at(W, 138, o), at(0, 0.5, o), at(W, 138, o), at(0, 152, o)], plate)
    q.triangles([at(W, 0.5, 0), at(W, 0.5, 2.4), at(W, 138, 2.4), at(W, 0.5, 0), at(W, 138, 2.4), at(W, 138, 0)], STEEL); q.line(at(W, 0.5, 2.4), at(W, 138, 2.4), at(0, 152, 2.4), at(0, 0.5, 2.4))
    for (let j = 0; j < 7; j++) { bar(q, at(0.4, 14 + j * 20, 2.8), at(W - 0.4, 13 + j * 19, 2.8), 1.7, BRASS); for (let i = 0; i < 4; i++) { const p = at(8 + i * 16, 23 + j * 19.4, 2.6); q.add(new T.ConeGeometry(1.5, 5, 6).rotateX(Math.PI / 2).rotateY(k * 1.33).translate(p[0] + k * 2 * d, p[1], p[2] + 2 * c), STEEL, 30) } }
    // the wall to both sides, which has teeth
    const [x0, x1] = [open + 32, wide]
    for (let i = 0; i < 9; i++) { const [a, b] = [x0 + ((x1 - x0) * i) / 9, x0 + ((x1 - x0) * (i + 1)) / 9]; const h = 84 - i * 3 + (i % 2) * 7; q.prism([[k * a, -9], [k * b, -9], [k * b, 9], [k * a, 9]], 0, h, dark, i % 3 ? stone : dark); q.add(new T.ConeGeometry(5, 30, 4).rotateY(Math.PI / 4).translate((k * (a + b)) / 2, h + 15, 0), STEEL, 20) }
    for (let i = 0; i < 3; i++) { const u = k * (x0 + 12 + i * 26); for (let j = 0; j < 2; j++) sheet(g, u - 3, 26 + j * 26, 9.2, 6, 11, j ? LAVA : HOT); f.line([u, 26, 9.3], [u, 63, 9.3]) }
  }
  // across the top: two bones, and the one they came from
  horn(q, [[-open - 22, 156, 4], [-open * 0.5, 178, 10], [0, 184, 12], [open * 0.5, 178, 10], [open + 22, 156, 4]], 10, OLD_BONE, undefined, 10, 0.98)
  const head = new Solid()
  skull(head, false)
  const { points, normals, colors, edges } = head.arrays()
  const [k, y, z] = [1.12, 158, 4]
  for (let i = 0; i < points.length; i += 9) q.painted([0, 3, 6].map((o): Corner => [points[i + o] * k, points[i + o + 1] * k + y, points[i + o + 2] * k + z]), [0, 3, 6].map((o) => new T.Color(colors[i + o], colors[i + o + 1], colors[i + o + 2])), [...normals.subarray(i, i + 9)])
  for (let i = 0; i < edges.length; i += 6) q.line([edges[i] * k, edges[i + 1] * k + y, edges[i + 2] * k + z], [edges[i + 3] * k, edges[i + 4] * k + y, edges[i + 5] * k + z])
  for (const e of [-1, 1]) { horn(q, [[e * 38, y + 106, -6], [e * 84, y + 116, -8], [e * 126, y + 160, 2], [e * 112, y + 216, 18]], 16, BONE, IRON); orb(g, e * 24.8, y + 83, 29, 9, LAVA, 12); orb(g, e * 24.4, y + 82.4, 34.6, 5.1, HOT, 10) }
  // over the way through, where one can't miss it
  box(q, -25, 136, 13, 50, 17, 3, IRON); for (const u of [-20, 20]) for (let i = 0; i < 3; i++) q.add(new T.TorusGeometry(2.4, 0.7, 5, 10).rotateY(i % 2 ? 1.57 : 0).translate(u, 155 + i * 4, 14.5), STEEL, 70)
}
/** From the last ring to the well: a back that was once inside of somebody, its ribs still up, and the head, through which one has to go. */
export const spine = (q: Solid, f: Solid, g: Solid) => {
  const at = (x: number, y: number, r: number): Corner => [x, y, -1720 + r]
  const plate = made('plates', '#46323c', { size: 3, wear: 1 })
  const [n, w] = [44, SPINE.wide]
  for (let i = 0; i < n; i++) {
    const [r0, r1] = [SPINE.from - ((SPINE.from - SPINE.to) * i) / n, SPINE.from - ((SPINE.from - SPINE.to) * (i + 1)) / n]
    const [y0, y1, m] = [spineAt(r0), spineAt(r1), (r0 + r1) / 2]
    q.triangles([at(-w, y0, r0), at(w, y0, r0), at(w, y1, r1), at(-w, y0, r0), at(w, y1, r1), at(-w, y1, r1)], plate)
    for (const k of [-1, 1]) { q.triangles([at(k * w, y0, r0), at(k * w, y1, r1), at(k * w, y1 - 2.4, r1), at(k * w, y0, r0), at(k * w, y1 - 2.4, r1), at(k * w, y0 - 2.4, r0)], STEEL); q.line(at(k * w, y0, r0), at(k * w, y1, r1)); bar(q, at(k * w, y0, r0), at(k * w, y0 + 3.8, r0), 0.5, IRON); bar(q, at(k * w, y0 + 3.8, r0), at(k * w, y1 + 3.8, r1), 0.5, BRASS) }
    // one bone for every ten feet, and each has a horn below
    const y = spineAt(m)
    q.add(new T.CylinderGeometry(6.6, 6.6, 7.4, 10).rotateX(Math.PI / 2).translate(0, y - 8.6, -1720 + m), i % 2 ? BONE : OLD_BONE, 40); q.add(new T.ConeGeometry(3.4, 17, 5).rotateX(Math.PI).translate(0, y - 21, -1720 + m), OLD_BONE, 30)
    if (i % 3 === 1 && m > SPINE.skull + 62) { const u = Math.sin(((m - SPINE.skull) / (SPINE.from - SPINE.skull)) * 2.7); const [a, h] = [17 + 24 * u, 26 + 44 * u]; for (const k of [-1, 1]) horn(q, [at(k * 6, y - 8, m), at(k * a, y + 4, m + 2), at(k * a * 1.1, y + h * 0.6, m + 5), at(k * a * 0.62, y + h, m + 7), at(k * 5, y + h + 5 - (i % 2) * 4, m + 8)], 3.6, i % 2 ? BONE : CREAM, undefined, 8, 0.4) }
  }
  void f; void g
}
/** Where the cold is kept: a tower in the lava, hollow, with a way down around the inside of it. */
export const well = (q: Solid, f: Solid, g: Solid) => {
  const n = 72
  const p = (i: number, r: number, y: number): Corner => { const [x, z] = spot((i / n) * Math.PI * 2, r); return [x, y, z] }
  const [stone, ice, tread] = [made('ashlar', '#4a4358', { size: 5, wear: 3 }), made('strata', '#7cc3e2', { size: 5 }), made('ashlar', '#b8e6f6', { size: 2, wear: 1 })]
  const quad = (a: Corner, b: Corner, c: Corner, d: Corner, m: T.Color, to = q) => to.triangles([a, b, c, a, c, d], m)
  for (let i = 0; i < n; i++) {
    const j = i + 1
    // outside black, with frost that comes over the edge
    quad(p(i, WELL.rim + 12, -530), p(j, WELL.rim + 12, -530), p(j, WELL.rim, WELL.y), p(i, WELL.rim, WELL.y), stone)
    const drip = (k: number) => WELL.y - 5 - ((k * 37) % 11) * 1.4
    quad(p(i, WELL.rim + 0.7, WELL.y), p(j, WELL.rim + 0.7, WELL.y), p(j, WELL.rim + 1.6, drip(j % n)), p(i, WELL.rim + 1.6, drip(i)), FROST)
    quad(p(i, WELL.r, WELL.y), p(j, WELL.r, WELL.y), p(j, WELL.rim, WELL.y), p(i, WELL.rim, WELL.y), i % 6 ? tread : ICE)
    q.line(p(i, WELL.rim, WELL.y), p(j, WELL.rim, WELL.y)); q.line(p(i, WELL.r, WELL.y), p(j, WELL.r, WELL.y))
    quad(p(i, WELL.r, WELL.ice), p(j, WELL.r, WELL.ice), p(j, WELL.r, WELL.y), p(i, WELL.r, WELL.y), i % 3 ? ice : ICE)
    const a = ((i + 0.5) / n) * Math.PI * 2
    // the rail around the hole, but not where one goes down
    if (a > WELL.a + 0.03 || a < WELL.a - WELL.landing - 0.03) { q.add(new T.ConeGeometry(0.9, 6, 4).translate(...p(i, WELL.r + 1.2, WELL.y + 3)), ICE, 30); bar(q, p(i, WELL.r + 1.2, WELL.y + 3.6), p(j, WELL.r + 1.2, WELL.y + 3.6), 0.5, FROST) }
    if (Math.min(a, Math.PI * 2 - a) > 0.08) { bar(q, p(i, WELL.rim - 1.4, WELL.y), p(i, WELL.rim - 1.4, WELL.y + 4), 0.5, IRON); bar(q, p(i, WELL.rim - 1.4, WELL.y + 4), p(j, WELL.rim - 1.4, WELL.y + 4), 0.6, IRON) }
  }
  q.flat(ring(n, WELL.r).map(([x, z]) => [x, z - 1720]), () => WELL.ice, made('hex', '#8ccbe6', { size: 8 }))
  // light in the ice, straight from below, in lines that go to the middle
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2; const l = (r: number, w: number): Corner => { const [x, z] = spot(a + w / r, r); return [x, WELL.ice + 0.12, z] }; quad(l(18, -0.7), l(18, 0.7), l(126, 1.6), l(126, -1.6), COLD, g) }
  const m = 46
  const way = (u: number, r: number, y = 0): Corner => { const [x, z] = spot(WELL.a + WELL.long * u, r); return [x, WELL.y + (WELL.ice - WELL.y) * Math.max(0, u) + y, z] }
  const first = -WELL.landing / WELL.long
  quad(way(first, WELL.floor), way(first, WELL.r), way(0, WELL.r), way(0, WELL.floor), tread)
  for (let i = 0; i < m; i++) {
    const [u, v] = [i / m, (i + 1) / m]
    const y = -((u - (i + 0.5) / m) * (WELL.ice - WELL.y))
    const [a, b, c, d] = [way(u, WELL.floor, y), way(u, WELL.r, y), way(v, WELL.r, -y), way(v, WELL.floor, -y)]
    quad(a, b, c, d, tread); quad(d, c, [c[0], c[1] - 2.2, c[2]], [d[0], d[1] - 2.2, d[2]], ICE); q.line(c, d)
    quad(a, d, [d[0], WELL.ice, d[2]], [a[0], WELL.ice, a[2]], i % 2 ? ice : ICE); bar(q, way(u, WELL.floor), way(u, WELL.floor, 4), 0.4, FROST); bar(q, way(u, WELL.floor, 4), way(v, WELL.floor, 4), 0.5, FROST)
  }
  const [a, b] = [way(first, WELL.floor), way(0, WELL.floor)]
  quad(a, b, [b[0], WELL.ice, b[2]], [a[0], WELL.ice, a[2]], ice); const c = way(first, WELL.r); quad(a, c, [c[0], WELL.ice, c[2]], [a[0], WELL.ice, a[2]], ice)
  // it drips upwards here, or did, before it froze
  for (let i = 0; i < 60; i++) { const [s, r] = [0.0 + i * 0.1047, i % 2 ? WELL.r - 4 : WELL.r - 9]; if (s > 0.05 && s < 1.95) continue; const h = 8 + ((i * 31) % 17) * 1.6; const [x, z] = spot(s, r); q.add(new T.ConeGeometry(1.6 + (i % 3) * 0.6, h, 5).rotateX(i % 3 ? Math.PI : 0).translate(x, i % 3 ? WELL.y - h / 2 - 1 : WELL.ice + h / 2, z), i % 4 ? ICE : FROST, 30) }
  void f
}
/** It had leaves once, or so it says. phones: how many hang in it. */
export const deadTree = (h: number, seed: number, phones = 0): Both => (q, f, g) => {
  const roll = dice(seed)
  const grow = (a: Corner, way: T.Vector3, l: number, r: number, left: number) => {
    const b: Corner = [a[0] + way.x * l, a[1] + way.y * l, a[2] + way.z * l]
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
    q.add(new T.CylinderGeometry(left ? r * 0.66 : 0.05, r, l * 1.03, left > 2 ? 7 : 5, 1, true).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d)).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), left % 2 ? BARK : paint('#3d2932'), 50)
    if (!left) return
    if (left === 2 && phones > 0) { phones--; const y = b[1] - 5 - roll() * 6; f.line(b, [b[0], y + 1.6, b[2]]); handset(q, b[0], y, b[2]); if (roll() < 0.4) orb(g, b[0], y + 0.9, b[2] + 0.7, 0.34, HOT, 6) }
    const n = left > 2 ? 2 : 1 + Math.round(roll())
    for (let i = 0; i < n + 1; i++) { const t = roll() * 6.28; grow(b, way.clone().multiplyScalar(0.9).add(new T.Vector3(Math.cos(t) * 0.75, 0.12 + roll() * 0.3, Math.sin(t) * 0.75)).normalize(), l * (0.6 + roll() * 0.22), r * 0.62, left - 1) }
  }
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + roll(); horn(q, [[0, h * 0.09, 0], [Math.cos(a) * h * 0.06, h * 0.03, Math.sin(a) * h * 0.06], [Math.cos(a) * h * 0.15, -0.6, Math.sin(a) * h * 0.15]], h * 0.035, BARK, undefined, 5) }
  grow([0, 0, 0], new T.Vector3((roll() - 0.5) * 0.24, 1, (roll() - 0.5) * 0.24).normalize(), h * 0.4, h * 0.05, 3)
}
/** A receiver, off the hook. Somebody is still on the line. */
export const handset = (q: Solid, x: number, y: number, z: number, c = OX) => { bar(q, [x, y - 1, z], [x, y + 1, z], 0.45, c); for (const k of [-1, 1]) q.add(new T.CylinderGeometry(0.62, 0.52, 0.5, 9).rotateX(Math.PI / 2).translate(x, y + k * 1.05, z + 0.35), c, 40) }
/** One on a post, so that one can be reached. */
export const telephone: Both = (q, f, g) => {
  bar(q, [0, 0, 0], [0, 7.6, 0], 0.7, BARK); box(q, -1.7, 3.6, 0.2, 3.4, 4, 1.4, RED); box(q, -2.2, 7.6, -0.4, 4.4, 0.7, 3, IRON)
  poly(g, ring(14, 1.05).map(([a, b]): Corner => [a, 5.2 + b, 1.66]), HOT); for (let i = 0; i < 9; i++) { const a = i * 0.6; orb(q, Math.cos(a) * 0.72, 5.2 + Math.sin(a) * 0.72, 1.7, 0.14, COAL, 5) }
  bar(q, [-1.7, 7.1, 1.4], [1.7, 7.1, 1.4], 0.55, OX); for (const k of [-1, 1]) orb(q, k * 1.7, 7, 1.4, 0.6, OX, 8); f.line([1.7, 4, 1], [2.6, 2.6, 1], [2.2, 1.8, 1], [1.4, 3.6, 1])
}
/** Flat, black, and the same at both ends, so that nobody ever has to turn it around. A hook at either of them, a till, and a bell. */
export const ferry: Both = (q, f) => {
  const hull: [number, number][] = [[0, -12], [4.6, -8.5], [6.4, 0], [4.6, 8.5], [0, 12], [-4.6, 8.5], [-6.4, 0], [-4.6, -8.5]]
  const wood = made('planks', '#4a3038', { size: 1.5, wear: 2 })
  q.prism(hull, -1.6, 0.9, wood, COAL); hull.forEach((a, i) => { const b = hull[(i + 1) % hull.length]; bar(q, [a[0], 2.2, a[1]], [b[0], 2.2, b[1]], 0.5, OLD_BONE); bar(q, [a[0], 0.9, a[1]], [a[0], 2.2, a[1]], 0.5, OLD_BONE) })
  for (const k of [-1, 1]) { horn(q, [[0, 0, k * 10.6], [0, 6, k * 13], [0, 11.6, k * 12], [0, 13, k * 9.2]], 1.3, BONE); bar(q, [0, 12.9, k * 9.5], [0, 10.2, k * 9.5], 0.14, IRON) }
  // the till is bolted down
  box(q, -5.2, 0.9, -4.6, 2.6, 2.6, 2.4, RED); box(q, -4.9, 3.5, -4.2, 2, 1, 1.4, BRASS); sheet(q, -4.9, 1.8, -2.15, 1.9, 0.8, PAPER); f.line([-4.7, 2.1, -2.1], [-3.2, 2.1, -2.1])
  // and so is the bell
  bar(q, [5.9, 2, 0], [5.9, 6.7, 0], 0.4, IRON); bar(q, [6, 6.6, 0], [4.7, 6.6, 0], 0.34, IRON)
  can(q, 4.9, 5.5, 0, 0.42, 0.75, BRASS, 14, 0.26); can(q, 4.9, 4.75, 0, 0.84, 0.78, BRASS, 14, 0.46); can(q, 4.9, 4.6, 0, 0.98, 0.18, paint('#c99a2e'), 14); orb(q, 4.9, 4.45, 0, 0.24, IRON, 8); bar(q, [4.9, 4.4, 0], [4.9, 3.4, 0], 0.1, PAPER)
}
/** The lamp, from what it hangs on down. covered: how little of it is left, from 0 to 1. */
export const lantern = (covered: number) => (q: Solid) => {
  const [glass, core] = [paint('#ff9a34'), paint('#ffe6a0')].map((c) => c.multiplyScalar(1 - 0.72 * covered))
  bar(q, [0, 0, 0], [0, -0.5, 0], 0.14, IRON); q.add(new T.ConeGeometry(1.3, 0.8, 8).translate(0, -0.8, 0), IRON, 30)
  box(q, -0.8, -3, -0.8, 1.6, 1.9, 1.6, glass); for (const [x, z] of [[-0.85, -0.85], [0.85, -0.85], [0.85, 0.85], [-0.85, 0.85]]) bar(q, [x, -3, z], [x, -1.1, z], 0.2, IRON)
  for (const k of [-1, 1]) { sheet(q, -0.35, -2.7, k * 0.86, 0.7, 1.2, core); q.triangles([[k * 0.86, -2.7, -0.35], [k * 0.86, -2.7, 0.35], [k * 0.86, -1.5, 0.35], [k * 0.86, -2.7, -0.35], [k * 0.86, -1.5, 0.35], [k * 0.86, -1.5, -0.35]], core) }
  box(q, -1.05, -3.3, -1.05, 2.1, 0.3, 2.1, IRON)
}
/** An arm in a wide sleeve, and the hand at the end of it. It reaches to z: none of it, or as far as a lamp that hangs there. */
export const cover = (reach: number) => (q: Solid) => {
  const m = (a: number, b: number) => a + (b - a) * reach
  const [y, z] = [m(3.2, 8.9), m(0.9, 4.4)]
  const [cloth, skin] = [paint('#33202e'), paint('#d8b996')]
  horn(q, [[0, 4.2, 0.2], [0, m(3.6, 5.6), m(0.7, 2)], [0, y - 0.6 * reach, z - 1]], 0.75, cloth, undefined, 10, 0.9)
  q.add(new T.SphereGeometry(1.15, 12, 8).scale(1.1, 0.55, 1.15).translate(0, y, z), skin, 40)
  for (const [i, x] of [-0.95, -0.32, 0.32, 0.95].entries()) { q.add(new T.CapsuleGeometry(0.29, 1.3, 3, 8).rotateX(-0.12).translate(x, y - 0.85, z + 0.95), skin, 40); if (i % 3 === 0) q.add(new T.CapsuleGeometry(0.29, 0.9, 3, 8).translate(x * 1.15, y - 0.7, z), skin, 40) }
}
/** What a place at the front desk looks like when the whole desk has been moved up to the cliff. */
export const copier: Both = (q, _, g) => { box(q, -3.4, 0, -2.4, 6.8, 4.2, 4.8, paint('#cbb6b0')); box(q, -3.4, 4.2, -2.4, 6.8, 0.5, 4.8, IRON); sheet(g, -2.6, 3.6, 2.45, 5.2, 0.4, COLD); box(q, 3.4, 2.2, -1.6, 2.6, 0.3, 3.2, IRON); for (let i = 0; i < 5; i++) box(q, 3.5 + i * 0.05, 2.5 + i * 0.13, -1.4, 2.2, 0.1, 2.8, PAPER, i === 4); for (let i = 0; i < 3; i++) { box(q, -2.9, 0.5 + i, 2.4, 5.8, 0.8, 0.2, paint('#a8908e')); box(q, -0.7, 0.8 + i, 2.6, 1.4, 0.2, 0.2, COAL, false) } }
/** A wall as high as one's shoulders, so that everybody can hear everybody. Out here it is all there is against the wind. */
export const cubicle = (w: number, d: number, seed: number): Both => (q, f, g) => {
  const felt = made('plaster', ['#6a4a58', '#5a4660', '#74504e'][seed % 3], { wear: 1 })
  for (const [x, z, a, b] of [[-w / 2, -d / 2, w, 0.7], [-w / 2, -d / 2, 0.7, d], [w / 2 - 0.7, -d / 2, 0.7, d]]) { box(q, x, 0, z, a, 7.6, b, felt); box(q, x - 0.1, 7.6, z - 0.1, a + 0.2, 0.4, b + 0.2, STEEL) }
  box(q, -w / 2 + 1, 3, -d / 2 + 0.9, w - 2, 0.35, 3.6, OLD_BONE); for (const x of [-w / 2 + 1.4, w / 2 - 1.8]) box(q, x, 0, -d / 2 + 1.4, 0.4, 3, 2.6, STEEL)
  box(q, -1.5, 3.35, -d / 2 + 1.4, 3, 2.3, 0.7, COAL); sheet(g, -1.25, 3.6, -d / 2 + 2.14, 2.5, 1.8, seed % 2 ? COLD : LAVA); for (let i = 0; i < 4; i++) { const [x, y] = [-w / 2 + 1.6 + i * 1.7, 4.6 + ((i * 7 + seed) % 3) * 0.7]; if (Math.abs(x) > 1.7) { sheet(q, x, y, -d / 2 + 0.76, 1.1, 1.3, i % 2 ? BRASS : PAPER); f.line([x + 0.2, y + 0.6, -d / 2 + 0.8], [x + 0.9, y + 0.6, -d / 2 + 0.8]) } }
}
/** Lungs of leather, with a nozzle. open: from 0 to 1. */
export const bellows = (open: number): Draw => (q) => {
  const [l, w] = [86, 34]
  const at = (u: number, k: number): Corner => { const h = (8 + open * 40) * (u / l); return [0, 26 + k * h, u] }
  for (const k of [-1, 1]) { const [a, b] = [at(0, k), at(l, k)]; const side = (o: number): [Corner, Corner] => [[o * 5, a[1] + k * 2, 0], [o * w / 2, b[1] + k * 2, l]]; const [p, r] = [side(-1), side(1)]; q.triangles([p[0], r[0], r[1], p[0], r[1], p[1]], OX); q.line(p[0], p[1], r[1], r[0], p[0]); q.triangles([p[0], r[0], r[1], p[0], r[1], p[1]].map(([x, y, z]): Corner => [x, y - k * 2.4, z]), COAL); bar(q, [0, b[1] + k * 2, l - 10], [0, b[1] + k * 3, l + 24], 3, BRASS) }
  const folds = 9
  for (const s of [-1, 1]) for (let i = 0; i < folds * 2; i++) { const [u, v] = [(i / (folds * 2)) * l, ((i + 1) / (folds * 2)) * l]; const x = (o: number, j: number) => s * ((5 + ((w / 2 - 5) * o) / l) - (j % 2 ? 0 : 3.4)); const [a, b, c, d]: Corner[] = [[x(u, i), at(u, -1)[1], u], [x(v, i + 1), at(v, -1)[1], v], [x(v, i + 1), at(v, 1)[1], v], [x(u, i), at(u, 1)[1], u]]; q.triangles([a, b, c, a, c, d], i % 2 ? PLUM : paint('#5a2636')); q.line(a, d) }
  { const c = folds; for (let i = 0; i < c; i++) { const y = (k: number) => at(l, -1)[1] + ((at(l, 1)[1] - at(l, -1)[1]) * k) / c; const z = (k: number) => l + (k % 2 ? 4 : 0); const p: Corner[] = [[-w / 2 + 1, y(i), z(i)], [w / 2 - 1, y(i), z(i)], [w / 2 - 1, y(i + 1), z(i + 1)], [-w / 2 + 1, y(i + 1), z(i + 1)]]; q.triangles([p[0], p[1], p[2], p[0], p[2], p[3]], i % 2 ? PLUM : OX); q.line(p[0], p[1]) } }
  q.add(new T.CylinderGeometry(4.4, 7, 24, 12).rotateX(-Math.PI / 2).translate(0, 26, -12), BRASS, 40)
}
/** Something to eat, as large as it looks. */
export const dish = (kind: number, k = 1): Draw => (q) => {
  const [pie, meat, jelly, leaf, cream, cherry] = ['#d9913e', '#a8452e', '#c22a52', '#7da03a', '#ffe9c4', '#e2213a'].map(paint)
  can(q, 0, 0, 0, 4.6 * k, 0.5 * k, PAPER, 18, 5.2 * k)
  const at = 0.5 * k
  if (kind === 0) { can(q, 0, at, 0, 3.6 * k, 1.9 * k, pie, 16, 4.4 * k); q.add(new T.SphereGeometry(4.3 * k, 16, 6, 0, 6.29, 0, 1.57).scale(1, 0.42, 1).translate(0, at + 1.9 * k, 0), paint('#eab05a'), 50); for (let i = 0; i < 3; i++) box(q, (i - 1) * 1.6 * k - 0.3 * k, at + 3.2 * k, -k, 0.5 * k, 0.6 * k, 2 * k, OX, false) }
  else if (kind === 1) { q.add(new T.SphereGeometry(3.4 * k, 14, 10).scale(1.2, 0.86, 0.9).translate(0, at + 2.6 * k, 0), meat, 60); for (const s of [-1, 1]) { bar(q, [s * 3.2 * k, at + 3 * k, 0], [s * 6 * k, at + 5 * k, 0], 0.9 * k, BONE); orb(q, s * 6.2 * k, at + 5.3 * k, 0, 0.9 * k, BONE, 7) } for (let i = 0; i < 9; i++) orb(q, Math.cos(i * 0.7) * 4 * k, at + 0.6 * k, Math.sin(i * 0.7) * 3.6 * k, 0.8 * k, i % 3 ? leaf : cherry, 6) }
  else if (kind === 2) { for (let i = 0; i < 4; i++) can(q, 0, at + i * 1.7 * k, 0, (3.8 - i * 0.7) * k, 1.7 * k, i % 2 ? jelly : paint('#e0567a'), 14, (3.5 - i * 0.7) * k); orb(q, 0, at + 7.6 * k, 0, 0.9 * k, cherry, 8) }
  else if (kind === 3) { for (let i = 0; i < 5; i++) { can(q, 0, at + i * 2.3 * k, 0, (4.2 - i * 0.72) * k, 1.8 * k, i % 2 ? pie : paint('#7a4632'), 16); can(q, 0, at + (i * 2.3 + 1.8) * k, 0, (4.4 - i * 0.72) * k, 0.5 * k, cream, 16) } horn(q, [[0, at + 11.4 * k, 0], [k, at + 13 * k, 0], [0, at + 14.5 * k, 0]], 0.7 * k, cherry, undefined, 7) }
  else { for (let i = 0; i < 26; i++) { const [a, r, y] = [i * 2.4, (3.6 - (i / 26) * 3.4) * k, at + (0.8 + (i / 26) * 5.4) * k]; orb(q, Math.cos(a) * r, y, Math.sin(a) * r, 1.25 * k, i % 3 ? pie : paint('#c9772c'), 7) } }
}
/** For those who sit at that table: nine feet long. One can reach everybody's mouth with it but one's own. */
export const fork: Draw = (q) => { bar(q, [0, 0, 0], [0, 0, -7.4], 0.26, BRASS); box(q, -0.8, -0.13, -8, 1.6, 0.26, 0.6, BRASS); for (const x of [-0.7, -0.25, 0.25, 0.7]) bar(q, [x, 0, -8], [x, 0.1, -9.4], 0.16, BRASS) }
/** Head office has many. A black tower with a fire in it, and a crown that hurts. */
export const ironTower = (w: number, h: number, seed: number, near = true): Both => (q, f, g) => {
  const roll = dice(seed)
  const skin = made(seed % 3 ? 'plates' : 'corrugated', ['#3c2a36', '#33242f', '#4a2e34'][seed % 3], { size: near ? 5 : 8, wear: 2 })
  let [y, r] = [0, w / 2]
  const levels = 2 + Math.floor(roll() * 3)
  for (let i = 0; i < levels; i++) {
    const t = i === levels - 1 ? h - y : (h / levels) * (0.8 + roll() * 0.4)
    const s = r * 0.93
    const base: [number, number][] = [[-r, -r * 0.8], [r, -r * 0.8], [r, r * 0.8], [-r, r * 0.8]]
    q.prism(base, y, y + t, STEEL, skin); q.prism(base.map(([a, b]) => [a * 1.07, b * 1.07]), y + t - 3, y + t, STEEL)
    for (const k of [-1, 1]) { box(q, k * r - 1.1, y, r * 0.8 - 1, 2.2, t, 2.2, STEEL); if (near && i) q.add(new T.ConeGeometry(1.6, 9, 4).rotateZ(k * -1.2).translate(k * (r + 4), y + 3, r * 0.8), STEEL, 30) }
    // windows: narrow, and all of them lit. Nobody goes home before anybody
    const rows = Math.floor((t - 8) / (near ? 11 : 17))
    const n = Math.max(1, Math.floor((s * 2 - 4) / (near ? 6 : 10)))
    for (let j = 0; j < rows; j++) for (let k = 0; k < n; k++) { if (roll() < 0.35) continue; const [a, l] = [-s + 3 + (k + 0.5) * ((s * 2 - 6) / n), near ? 2.2 : 4]; const v = y + 5 + j * (near ? 11 : 17); for (const e of [1, -1]) sheet(g, a - l / 2, v, e * (r * 0.8 + 0.14), l, near ? 6.4 : 9, roll() < 0.24 ? HOT : LAVA) }
    y += t; r *= 0.66 + roll() * 0.16
  }
  if (seed % 2) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) horn(q, [[a * r, y, b * r * 0.8], [a * r * 1.5, y + w * 0.3, b * r], [a * r * 0.9, y + w * 0.75, b * r * 0.6]], w * 0.07, STEEL, undefined, 6)
  else { can(q, 0, y, 0, r * 0.7, w * 0.6, IRON, 12, r * 0.55); can(q, 0, y + w * 0.6, 0, r * 0.72, 3, BRASS, 12); can(g, 0, y + w * 0.6 + 3, 0, r * 0.5, 0.8, HOT, 10) }
  if (near) { sheet(g, -3.4, 0.3, w * 0.4 + 0.2, 6.8, 10, LAVA); box(q, -5, 10.4, w * 0.4, 10, 1.4, 4, RED) }
  void f
}
export const cog = (r: number, deep: number, teeth: number): Draw => (q) => { q.add(new T.CylinderGeometry(r, r, deep, 30).rotateX(Math.PI / 2), STEEL, 40); q.add(new T.CylinderGeometry(r * 0.3, r * 0.3, deep * 1.4, 14).rotateX(Math.PI / 2), BRASS, 40); for (let i = 0; i < teeth; i++) q.add(new T.BoxGeometry(r * 0.17, r * 0.24, deep).translate(0, r * 1.08, 0).rotateZ((i / teeth) * Math.PI * 2), IRON, 40); for (let i = 0; i < 5; i++) q.add(new T.CylinderGeometry(r * 0.17, r * 0.17, deep * 1.06, 12).rotateX(Math.PI / 2).translate(Math.cos(i * 1.257) * r * 0.62, Math.sin(i * 1.257) * r * 0.62, 0), COAL, 40) }
/** Something that hangs on four chains, a long way over the fire, and has a department on it. */
export const platform = (r: number, seed: number): Both => (q, _, g) => {
  q.add(new T.CylinderGeometry(r, r * 0.9, 9, 10).translate(0, -4.5, 0), made('plates', '#46303a', { size: 5, wear: 3 }), 30); q.add(new T.ConeGeometry(r * 0.8, r * 0.9, 10).rotateX(Math.PI).translate(0, -9 - r * 0.45, 0), PLUM, 30); orb(g, 0, -12 - r * 0.9, 0, 5, HOT, 10)
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; chain(q, [Math.cos(a) * r * 0.92, 0, Math.sin(a) * r * 0.92], [Math.cos(a) * r * 1.9, 640, Math.sin(a) * r * 1.9], 0, 27, i % 2 ? STEEL : IRON) }
  const inner = (d: Both, x: number, z: number) => { const [a, b, c] = [new Solid(), new Solid(), new Solid()]; d(a, b, c); for (const [from, to] of [[a, q], [c, g]] as const) { const m = from.arrays(); for (let i = 0; i < m.points.length; i += 9) to.triangles([0, 3, 6].map((o): Corner => [m.points[i + o] + x, m.points[i + o + 1], m.points[i + o + 2] + z]), new T.Color(m.colors[i], m.colors[i + 1], m.colors[i + 2])); for (let i = 0; i < m.edges.length; i += 6) to.line([m.edges[i] + x, m.edges[i + 1], m.edges[i + 2] + z], [m.edges[i + 3] + x, m.edges[i + 4], m.edges[i + 5] + z]) } void b }
  inner(office(r * 0.8, r * 0.6, r * 1.5, seed, false), 0, -r * 0.2)
}
/** The only thing down here that anybody ever wanted to keep: it is small, and it is warm. */
export const caseOf: Both = (q) => { box(q, -2.6, 0, -2.2, 5.2, 3, 4.4, IRON); box(q, -2.9, 3, -2.5, 5.8, 0.5, 5, BRASS); for (const x of [-2.4, 2.4]) for (const z of [-2, 2]) bar(q, [x, 3.5, z], [x, 7.6, z], 0.24, BRASS); box(q, -2.6, 7.6, -2.2, 5.2, 0.4, 4.4, BRASS); }
export const groundOf = (a: number, r: number) => bottom(...spot(a, r))
