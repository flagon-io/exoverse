/**
 * Sugarfall. One road goes through all of it: under a doughnut, over the square, and up a street of gingerbread to a lake, where soda has
 * been coming down off a cliff of cake for longer than anybody can remember. To the right of that they built a castle, out of what was left.
 */
import * as T from 'three'
import { turned } from '@/rules/home/house'
import { dice } from '@/rules/base/rough'
import type { Shape } from '@/scene/people/aliens'
import { made } from '@/engine/paint/finishes'
import type { Corner, Solid } from '@/engine/paint/solid'
import { bar, ring } from '@/scene/space/surface'
import { buy, type Maker, pick } from '@/game/places/towns'
import { can, orb } from '@/scene/kit/exoparts'
import { atDistance, box, crowd, type Draw, letter, loop, paint, Pile, poly, posed, say, type Sign, troupe, vivid } from '@/scene/kit/kit'
import { large } from '@/scene/kit/large'
import { country } from './country'
import { edges } from './sugaredge'

const [PINK, WHITE, RED, MINT, GINGER, CHOCO, LEMON, LILAC, SKY, SODA, FOAM, CREAM, WAFER] = ['#ff7ab5', '#fffaf2', '#e8384f', '#7fe8c4', '#c07a42', '#6e3b28', '#ffd05c', '#a98bff', '#7ac8ff', '#4fd8e4', '#e6fdff', '#ffe9c8', '#e8b878'].map(paint)
const CANDY = [RED, PINK, MINT, LEMON, LILAC, SKY]
const deg = (turn: number) => (-turn * 180) / Math.PI
const [SQUARE, LAKE] = [{ z: -104, r: 40 }, { z: -286, r: 56 }]
/** Where the soda goes from the lake, down behind the houses and out to the left. */
const RIVER: [number, number][] = [[-44, -262], [-78, -236], [-88, -190], [-80, -140], [-84, -90], [-78, -46], [-96, -4], [-150, 34], [-230, 70]]
const [WIDE, BRIDGES] = [9, [-140, -46]]
/** Where the cliff begins and ends, around the lake. */
const CUT = [1.75, -1.3]

/** Icing, along an edge: it ran down a little before it set. From a to b, high above whatever is under it. */
const icing = (q: Solid, a: Corner, b: Corner, drop: number, seed: number, out: [number, number] = [0, 0.3], c = WHITE) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const n = Math.max(2, Math.round(l / 1.7))
  const roll = dice(seed)
  const at = (u: number, y: number): Corner => [a[0] + (b[0] - a[0]) * u + out[0], a[1] + (b[1] - a[1]) * u - y, a[2] + (b[2] - a[2]) * u + out[1]]
  for (let i = 0; i < n; i++) { const [u, v] = [i / n, (i + 1) / n]; const d = drop * (0.45 + roll() * 0.75); const m = (k: number) => u + (v - u) * k; poly(q, [at(u, -0.2), at(v, -0.2), at(v, drop * 0.3), at(m(0.84), d * 0.8), at(m(0.5), d), at(m(0.16), d * 0.8), at(u, drop * 0.3)], c, false); q.line(at(u, drop * 0.3), at(m(0.16), d * 0.8), at(m(0.5), d), at(m(0.84), d * 0.8), at(v, drop * 0.3)) }
  q.line(at(0, -0.2), at(1, -0.2))
}
const cane = (q: Solid, x: number, y: number, z: number, h: number, r = 0.5, c = RED) => { const n = Math.max(3, Math.round(h / 1.6)); for (let i = 0; i < n; i++) can(q, x, y + (i * h) / n, z, r, h / n, i % 2 ? c : WHITE, 9) }
/** A house, front to +z, with its gable over the street. */
type Bake = { w: number; d: number; h: number; seed: number; wall: T.Color; roof: T.Color; rich?: boolean }
const baked = ({ w, d, h, seed, wall, roof, rich = true }: Bake): Draw => (q, f) => {
  const roll = dice(seed)
  const own = rich ? made('plaster', `#${wall.getHexString()}`, { size: 2.5 }) : wall
  const peak = h + w * 0.72
  const [z, r] = [d / 2, w / 2]
  box(q, -r, 0, -z, w, h, d, own, true); for (const k of [-1, 1]) poly(q, [[-r, h, k * z], [r, h, k * z], [0, peak, k * z]], own)
  // the roof is two wafers, and stands out over everything
  const o = 1.6
  const slope = (peak - h) / r
  for (const k of [-1, 1]) {
    const [low, top] = [[k * (r + o), h - slope * o], [0, peak + 0.4]]
    q.triangles([[low[0], low[1], -z - o], [low[0], low[1], z + o], [top[0], top[1], z + o], [low[0], low[1], -z - o], [top[0], top[1], z + o], [top[0], top[1], -z - o]], roof)
    q.line([low[0], low[1], -z - o], [low[0], low[1], z + o]); q.line([top[0], top[1], -z - o], [top[0], top[1], z + o])
    for (let i = 1; i < 6; i++) { const [x, y] = [low[0] * (1 - i / 6), low[1] + (top[1] - low[1]) * (i / 6) + 0.06]; f.line([x, y, -z - o], [x, y, z + o]) }
    for (let v = -z; v < z; v += 2.6) f.line([low[0], low[1] + 0.06, v], [top[0], top[1] + 0.06, v])
    icing(q, [low[0], low[1], z + o], [top[0], top[1], z + o], 2.6, seed + k, [0, 0.12]); if (rich) icing(q, [low[0], low[1], -z - o], [low[0], low[1], z + o], 2.2, seed + 4 + k, [k * 0.1, 0])
  }
  for (let v = -z; v <= z + 1; v += 3.2) q.add(new T.SphereGeometry(0.95, 8, 6).scale(1, 1.1, 1).translate(0, peak + 1, v), CANDY[Math.floor((v + 90) * 1.3 + seed) % 6], 60)
  // windows of boiled sugar, and a door
  const floors = Math.max(1, Math.floor(h / 11))
  const glass = [MINT, LEMON, SKY, paint('#ffc4dc')]
  for (let j = 0; j <= floors; j++) {
    const y = 3.6 + j * 11
    const n = j === floors ? 1 : Math.max(2, Math.floor((w - 2) / 6.4))
    for (let i = 0; i < n; i++) {
      const x = j === floors ? 0 : (i - (n - 1) / 2) * (w / n)
      if (!j && rich && Math.abs(x) < 3.4) continue
      if (j === floors) { const c = ring(12, 2.1).map(([a, b]): Corner => [x + a, h + 4 + b, z + 0.12]); poly(q, ring(12, 2.7).map(([a, b]): Corner => [x + a, h + 4 + b, z + 0.06]), WHITE); poly(q, c, glass[seed % 4]); f.line([x, h + 1.9, z + 0.16], [x, h + 6.1, z + 0.16]); f.line([x - 2.1, h + 4, z + 0.16], [x + 2.1, h + 4, z + 0.16]); continue }
      poly(q, [[x - 2, y - 0.5, z + 0.05], [x + 2, y - 0.5, z + 0.05], [x + 2, y + 5.4, z + 0.05], [x, y + 6.6, z + 0.05], [x - 2, y + 5.4, z + 0.05]], WHITE); poly(q, [[x - 1.5, y, z + 0.1], [x + 1.5, y, z + 0.1], [x + 1.5, y + 5, z + 0.1], [x, y + 5.9, z + 0.1], [x - 1.5, y + 5, z + 0.1]], glass[Math.floor(roll() * 4)]); f.line([x, y, z + 0.14], [x, y + 5.9, z + 0.14]); f.line([x - 1.5, y + 2.6, z + 0.14], [x + 1.5, y + 2.6, z + 0.14])
      if (!rich) continue
      box(q, x - 2.2, y - 1.6, z, 4.4, 1, 1.4, CHOCO); for (let k = 0; k < 4; k++) q.add(new T.SphereGeometry(0.5, 7, 5).translate(x - 1.5 + k, y - 0.4, z + 0.8), CANDY[(k + i + seed) % 6], 60)
    }
    if (rich && j) icing(q, [-r, y - 2.6, z], [r, y - 2.6, z], 1.1, seed + j * 3, [0, 0.16])
  }
  // and a back, for whoever goes around
  for (let i = 0; i < 2; i++) for (let y = 4; y < h - 6; y += 11) { const x = (i - 0.5) * w * 0.5; poly(q, [[x - 2, y - 0.5, -z - 0.05], [x + 2, y - 0.5, -z - 0.05], [x + 2, y + 5.5, -z - 0.05], [x - 2, y + 5.5, -z - 0.05]], WHITE); poly(q, [[x - 1.5, y, -z - 0.1], [x + 1.5, y, -z - 0.1], [x + 1.5, y + 5, -z - 0.1], [x - 1.5, y + 5, -z - 0.1]], glass[(i + seed) % 4]); f.line([x, y, -z - 0.14], [x, y + 5, -z - 0.14]) }
  for (const k of [-1, 1]) icing(q, [k * (r + o), h - slope * o, -z - o], [0, peak + 0.4, -z - o], 2.4, seed + 8 + k, [0, -0.12])
  for (const k of [-1, 1]) for (let v = -z + 4; v < z - 2; v += 6) { const x = k * (r + 0.08); poly(q, [[x, 4, v - 1.4], [x, 4, v + 1.4], [x, 8.6, v + 1.4], [x, 10, v], [x, 8.6, v - 1.4]], glass[Math.floor(roll() * 4)]) }
  if (!rich) return
  box(q, -2.2, 0, z, 4.4, 8, 0.4, [RED, MINT, LILAC][seed % 3]); poly(q, [[-2.2, 8, z + 0.4], [2.2, 8, z + 0.4], [0, 10, z + 0.4]], WHITE); orb(q, 1.3, 3.8, z + 0.7, 0.36, LEMON, 7); for (const k of [-3, 3]) cane(q, k, 0, z + 0.8, 9, 0.42, [RED, PINK, paint('#3fae8a')][seed % 3]); box(q, -4, 0, z, 8, 0.6, 2.4, CREAM)
  for (const k of [-r, r]) for (let y = 1; y < h - 1; y += 2.2) q.add(new T.SphereGeometry(0.62, 7, 5).translate(k, y, z), CANDY[(Math.floor(y) + seed) % 6], 60)
  // a chimney of licorice, and what comes out of it is for sale at the fair
  const [cx, cz] = [r * 0.5, -z * 0.3]
  box(q, cx - 1.2, h, cz - 1.2, 2.4, w * 0.6, 2.4, CHOCO, true, WHITE); for (let i = 0; i < 3; i++) q.add(new T.IcosahedronGeometry(1.3 + i * 0.6, 1).translate(cx + i * 1.1, h + w * 0.6 + 2 + i * 2.6, cz), i % 2 ? paint('#ffd6e8') : WHITE, 60)
}
const lolly = (c: T.Color, h: number, r = 4, swirl = WHITE): Draw => (q, f) => {
  can(q, 0, 0, 0, 0.36, h, WHITE, 8); q.add(new T.CylinderGeometry(r, r, 1.2, 28).rotateX(Math.PI / 2).translate(0, h + r - 1, 0), c, 60)
  for (const k of [-0.62, 0.62]) { const n = 26; const p = (i: number, o: number): Corner => { const a = i * 0.42; const g = Math.max(0, (i / n) * r * 0.94 + o); return [Math.cos(a) * g, h + r - 1 + Math.sin(a) * g, k] }; for (let i = 0; i < n; i++) q.triangles([p(i, 0), p(i + 1, 0), p(i + 1, -r * 0.13), p(i, 0), p(i + 1, -r * 0.13), p(i, -r * 0.13)], swirl); f.line(...Array.from({ length: n + 1 }, (_, i) => p(i, 0.02))) }
}
const drop = (c: T.Color, r: number): Draw => (q, f) => { q.add(new T.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.15, 1), c, 60); for (let i = 0; i < 22; i++) { const a = i * 2.4; const t = 0.3 + (i % 6) * 0.2; const [x, y, z] = [Math.sin(t) * Math.cos(a) * r, Math.cos(t) * r * 1.15, Math.sin(t) * Math.sin(a) * r]; f.line([x, y, z], [x * 1.01, y - 0.5, z * 1.01]); q.triangles([[x * 1.01 - 0.24, y * 1.01, z * 1.01], [x * 1.01 + 0.24, y * 1.01, z * 1.01], [x * 1.01, y * 1.01 + 0.4, z * 1.01]], WHITE) } }
/** Three scoops or so, as high as a hill. */
const sundae = (r: number, colors: T.Color[], seed: number): Draw => (q, f) => {
  const roll = dice(seed)
  let y = 0
  colors.forEach((c, i) => { const k = r * (1 - i * 0.22); q.add(new T.SphereGeometry(k, 22, 12).scale(1, 0.82, 1).translate((roll() - 0.5) * r * 0.2, y + k * 0.5, (roll() - 0.5) * r * 0.2), c, 60); const p = Array.from({ length: 25 }, (_, j): Corner => { const a = (j / 24) * 6.283; const o = k * (1.02 + (j % 2) * 0.08); return [Math.cos(a) * o, y + k * 0.16 - (j % 3) * k * 0.07, Math.sin(a) * o] }); for (let j = 0; j < 24; j++) q.triangles([p[j], p[j + 1], [0, y + k * 0.9, 0]], c); q.line(...p); y += k * 0.92 })
  const top = y + r * 0.1
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; const l = r * (0.4 + roll() * 0.5); bar(q, [Math.cos(a) * r * 0.2, top + r * 0.04, Math.sin(a) * r * 0.2], [Math.cos(a) * r * 0.56, top - l * 0.7, Math.sin(a) * r * 0.56], r * 0.12, CHOCO) }
  orb(q, 0, top + r * 0.16, 0, r * 0.17, RED, 12); f.line([0, top + r * 0.3, 0], [r * 0.1, top + r * 0.6, 0])
}
/** A cake, or one layer of it: with icing that ran over the edge. */
const layer = (q: Solid, r: number, y: number, h: number, c: T.Color, top: T.Color, seed: number, n = 30) => {
  const roll = dice(seed)
  can(q, 0, y, 0, r, h, c, n); can(q, 0, y + h * 0.46, 0, r + 0.12, h * 0.1, WHITE, n); can(q, 0, y + h, 0, r + 0.8, 1.6, top, n)
  for (let i = 0; i < n * 1.4; i++) { const [a, b] = [(i / (n * 1.4)) * 6.283, ((i + 1) / (n * 1.4)) * 6.283]; const d = h * (0.12 + roll() * 0.28); const m = (a + b) / 2; const p = (t: number, v: number): Corner => [Math.cos(t) * (r + 0.7), y + h - v, Math.sin(t) * (r + 0.7)]; poly(q, [p(a, 0), p(b, 0), p(b, d * 0.4), p(m + (b - a) * 0.3, d * 0.9), p(m, d), p(m - (b - a) * 0.3, d * 0.9), p(a, d * 0.4)], top, false); q.line(p(a, d * 0.4), p(m - (b - a) * 0.3, d * 0.9), p(m, d), p(m + (b - a) * 0.3, d * 0.9), p(b, d * 0.4)) }
}

export const sugarfall: Maker = function* (s, { sound }) {
  const roll = s.roll
  const signs: Sign[] = []
  const [ground, west, east, falls, far, shine] = Array.from({ length: 6 }, () => new Pile())
  const candied = (c: T.Color) => { const h = { h: 0, s: 0, l: 0 }; c.getHSL(h); if (h.l > 0.1 && h.s > 0.06) c.lerp(CANDY[Math.floor(h.h * 11.99) % 6], 0.55) }
  const live = troupe(s.root, 260, { dress: vivid(0.24) })
  const fizz = troupe(s.root, 150, { lit: true, near: [200, 700] })
  yield

  // ---------- the ground ----------
  ground.put((q, f) => {
    q.flat(ring(64, 600).map(([x, z]) => [x, z - 130] as [number, number]), () => 0.03, paint('#ffc2dc'))
    const road = made('cobbles', '#ffe6f0', { size: 2.5 })
    q.flat([[-13, 60], [13, 60], [13, -232], [-13, -232]], () => 0.1, road); q.flat(ring(48, SQUARE.r).map(([x, z]) => [x, z + SQUARE.z] as [number, number]), () => 0.13, made('hex', '#fff0dc', { size: 4 })); for (const r of [SQUARE.r, SQUARE.r - 1.4]) { const p = ring(48, r).map(([x, z]): Corner => [x, 0.16, z + SQUARE.z]); q.line(...p, p[0]) }
    q.flat(ring(48, LAKE.r + 13).map(([x, z]) => [x, z + LAKE.z] as [number, number]), () => 0.12, made('planks', '#e8b878', { size: 2 }))
    for (const x of [-13, 13]) for (let z = 58; z > -230; z -= 5) if (Math.abs(z - SQUARE.z) > SQUARE.r) q.add(new T.SphereGeometry(0.8, 8, 5).translate(x, 0.3, z), CANDY[Math.floor(Math.abs(z) / 5 + (x > 0 ? 3 : 0)) % 6], 60)
    // the river, with its foam on both sides
    const at = (i: number, o: number): Corner => { const [a, b, c] = [RIVER[Math.max(0, i - 1)], RIVER[i], RIVER[Math.min(RIVER.length - 1, i + 1)]]; const [dx, dz] = [c[0] - a[0], c[1] - a[1]]; const l = Math.hypot(dx, dz); return [b[0] - (dz / l) * o, 0, b[1] + (dx / l) * o] }
    const lift = (c: Corner, y: number): Corner => [c[0], y, c[2]]
    for (let i = 0; i < RIVER.length - 1; i++) { const strip = (a: number, b: number, y: number, c: T.Color) => q.triangles([lift(at(i, a), y), lift(at(i + 1, a), y), lift(at(i + 1, b), y), lift(at(i, a), y), lift(at(i + 1, b), y), lift(at(i, b), y)], c); strip(-WIDE - 1.6, WIDE + 1.6, 0.13, WHITE); strip(-WIDE, WIDE, 0.17, SODA); strip(-WIDE * 0.3, WIDE * 0.1, 0.2, paint('#8feaf0')); for (const o of [-WIDE, WIDE]) q.line(lift(at(i, o), 0.22), lift(at(i + 1, o), 0.22)); for (const o of [-5, 4, 6.4]) f.line(lift(at(i, o), 0.22), lift(at(i + 1, o), 0.22)) }
    // sprinkles, wherever nobody swept
    for (let i = 0; i < 260; i++) { const [x, z, a] = [(roll() - 0.5) * 420, 120 - roll() * 420, roll() * 3.14]; if (Math.abs(x) < 15) continue; const [u, v] = [Math.cos(a), Math.sin(a)]; q.flat([[x - u + v * 0.24, z - v - u * 0.24], [x + u + v * 0.24, z + v - u * 0.24], [x + u - v * 0.24, z + v + u * 0.24], [x - u - v * 0.24, z - v + u * 0.24]], () => 0.09, CANDY[i % 6]) }
  })
  s.pushes.push((x, z, y, wide) => {
    if (y > 1 || BRIDGES.some((b) => Math.abs(z - b) < 5 && x < -60 && x > -110)) return [x, z]
    for (let i = 0; i < RIVER.length - 1; i++) { const [a, b] = [RIVER[i], RIVER[i + 1]]; const [dx, dz] = [b[0] - a[0], b[1] - a[1]]; const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); const [ex, ez] = [x - a[0] - dx * u, z - a[1] - dz * u]; const d = Math.hypot(ex, ez); if (d < WIDE + wide) { const k = (WIDE + wide) / (d || 1); return [a[0] + dx * u + ex * k, a[1] + dz * u + ez * k] } }
    const [ax, az] = [x, z - LAKE.z]; const d = Math.hypot(ax, az)
    return d < LAKE.r + wide ? [(ax / (d || 1)) * (LAKE.r + wide), LAKE.z + (az / (d || 1)) * (LAKE.r + wide)] : [x, z]
  })
  yield
  // over it, on wafers
  for (const z of BRIDGES) {
    const x = z === -140 ? -80 : -78
    west.put((q, f) => {
      const n = 12; const y = (u: number) => Math.sin(u * Math.PI) * 3.4 + 0.3
      for (let i = 0; i < n; i++) { const [a, b] = [i / n, (i + 1) / n]; const [u, v] = [(a - 0.5) * 32, (b - 0.5) * 32]; q.triangles([[u, y(a), -4.4], [v, y(b), -4.4], [v, y(b), 4.4], [u, y(a), -4.4], [v, y(b), 4.4], [u, y(a), 4.4]], i % 2 ? WAFER : paint('#d89a58')); for (const k of [-4.4, 4.4]) { poly(q, [[u, y(a) - 1.2, k], [v, y(b) - 1.2, k], [v, y(b), k], [u, y(a), k]], CHOCO, false); q.line([u, y(a), k], [v, y(b), k]) } f.line([u, y(a) + 0.04, -4.4], [u, y(a) + 0.04, 4.4]) }
      for (const k of [-4.4, 4.4]) { for (let i = 0; i <= 6; i++) cane(q, (i / 6 - 0.5) * 32, y(i / 6), k, 3.4, 0.3); for (let i = 0; i < 6; i++) bar(q, [(i / 6 - 0.5) * 32, y(i / 6) + 3.4, k], [((i + 1) / 6 - 0.5) * 32, y((i + 1) / 6) + 3.4, k], 0.5, PINK) }
    }, x, 0, z)
    s.decks.push((a, b) => { const u = (a - x) / 32 + 0.5; return u > 0 && u < 1 && Math.abs(b - z) < 4.4 ? [Math.sin(u * Math.PI) * 3.4 + 0.3] : [] })
    for (const k of [-4.6, 4.6]) s.wall(x, z + k, 32, 0.5, 7)
  }
  yield

  // ---------- a doughnut to walk through ----------
  // so large that its lower side stays under the road, and one walks over it on the level
  east.put((q) => {
    q.add(new T.TorusGeometry(30, 9, 16, 40).translate(0, 19, 0), paint('#e2a15e'), 60); q.add(new T.TorusGeometry(30, 8.7, 16, 40).scale(1.01, 1.01, 0.8).translate(0, 19, 2.4), PINK, 60)
    for (let i = 0; i < 130; i++) { const [a, b] = [roll() * 6.28, (roll() - 0.5) * 2.2]; const r = 30 + Math.sin(b) * 8.8; if (19 + Math.sin(a) * r < 1) continue; q.add(new T.CylinderGeometry(0.28, 0.28, 2, 5).rotateZ(roll() * 3).translate(Math.cos(a) * r, 19 + Math.sin(a) * r, 2.7 + Math.cos(b) * 7), CANDY[i % 6], 90) }
  }, 0, 0, -44)
  for (const k of [-1, 1]) s.wall(k * 24, -44, 29, 16, 45)
  signs.push({ text: 'SUGARFALL', high: 6.4, ink: '#fffaf2', under: '#e8384f', at: [0, 62, -42], most: 46 }, { text: 'Please do not eat the gate', high: 1.8, ink: '#6e3b28', hand: true, under: '#fff0dc', at: [0, 56.6, -41.6] })
  east.put((q) => { for (const x of [-18, 18]) cane(q, x, 47, -43, 16, 0.8) })
  yield

  // ---------- the street ----------
  const walls = [GINGER, paint('#ffb8d4'), CREAM, CHOCO, paint('#a8ecd4'), paint('#d99a5a'), paint('#d8c4ff'), paint('#ffe08a')]
  const roofs = [CHOCO, RED, paint('#ff9ac4'), paint('#5fc8a8'), GINGER, LILAC]
  const shops: Record<number, { title: string; who: string; shape: Shape; lines: string[]; hint: string; cost: number; what: () => void }> = {
    0: { title: 'DENTIST (CLOSED)', who: 'The dentist', shape: 'stilt', lines: ['I retired. There was nothing to do, and then there was everything to do', 'Open wide. Sorry. Habit'], hint: 'E: have a look taken, $4', cost: 4, what: () => say(pick(['“Hm,” they say, and then “hm” again, but higher', '“You have thirty-one, and one that is a mint”', 'They faint. You take that as a no'])) },
    3: { title: 'SALT (ASK QUIETLY)', who: 'Somebody with a long coat', shape: 'coat', lines: ['I don’t know you. How much?', 'It is not for eating. It is for knowing that one could'], hint: 'E: buy a grain of it, $7', cost: 7, what: () => { sound.munch(); say('It is the best thing you have ever tasted. A curtain moves across the street') } },
    6: { title: 'PANTS, WATERPROOF', who: 'Truffle', shape: 'mushroom', lines: ['It rained soda again. The good pants are ruined', 'These ones are licorice. They stretch, and then they don’t'], hint: 'E: try some on, $5', cost: 5, what: () => { s.hurry(12); say('They are too tight to walk in. You find out that one can run in them') } },
    9: { title: 'SOAP, IMPORTED', who: 'Sherbet', shape: 'jelly', lines: ['You smell of soap. How brave', 'We only sell it for the wrapper'], hint: 'E: smell it, $1', cost: 1, what: () => say(pick(['It smells of home, a bit. Somebody screams', 'Lavender. Two people leave the shop'])) },
  }
  let n = 0
  for (const zz of [-72, -148, -168, -188, -208]) for (const k of [-1, 1]) {
    const w = 18
    const o: Bake = { w, d: 20, h: 21 + ((n * 7) % 4) * 6, seed: n * 5 + 2, wall: walls[(n * 3) % 8], roof: roofs[(n * 5 + 1) % 6] }
    const x = k * 26
    const turn = (-k * Math.PI) / 2
    const p = k < 0 ? west : east
    p.put(baked(o), x, 0, zz, turn)
    s.wall(x, zz, w, 20, o.h, deg(turn))
    const own = shops[n]
    const title = own?.title ?? ['TOOTH MUSEUM', 'CAKE (THE BUILDING)', '', 'UNCLES, REMELTED', 'NOT A SHOP', '', 'BEDS OF NOUGAT', 'HATS OF ICING', '', 'POST'][n]
    if (title) { signs.push({ text: title, high: 1.9, ink: '#fffaf2', under: ['#e8384f', '#6e3b28', '#3fae8a'][n % 3], at: [x - k * 12.6, 12.4, zz], turn, most: 15 }); p.put((q) => bar(q, [0, 13.6, 10], [0, 13.6, 12.6], 0.4, CHOCO), x, 0, zz, turn) }
    if (own) { s.someone(own.who, own.shape, ['#fffaf2', '#a98bff', '#8ff0cf', '#7ac8ff'][n / 3], '#e8384f', x - k * 13, zz + 5.4, 0, own.lines, turn + Math.PI); s.act(x - k * 15, zz + 0.4, 5.6, own.hint, buy(own.cost, own.what)) }
    n++
  }
  yield
  // around the square, all of them looking at the machine in the middle of it
  for (const [i, a] of [0.62, 0.98, 1.34, 1.8, 2.16, 2.52].entries()) { for (const k of [-1, 1]) { const [x, z] = [k * Math.sin(a) * (SQUARE.r + 12), SQUARE.z + Math.cos(a) * (SQUARE.r + 12)]; if (Math.abs(x) < 27) continue; const turn = k * a + Math.PI; const o: Bake = { w: 15, d: 16, h: 18 + ((i * 5 + (k > 0 ? 2 : 0)) % 4) * 7, seed: i * 7 + (k > 0 ? 60 : 30), wall: walls[(i * 3 + (k > 0 ? 1 : 4)) % 8], roof: roofs[(i * 5 + (k > 0 ? 3 : 0)) % 6] }; (k < 0 ? west : east).put(baked(o), x, 0, z, turn); s.wall(x, z, o.w, o.d, o.h, deg(turn)) } }
  // the rest of the town, further up on both sides, on layers of sponge
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
    const [x, z] = [58 + row * 27, -40 - i * 21 + (row % 2) * 9]
    if (Math.hypot(x, z - SQUARE.z) < SQUARE.r + 26 || (row > 0 && z < -120)) continue
    const o: Bake = { w: 15 + (i % 3) * 2, d: 16, h: 18 + ((i * 5 + row * 3) % 5) * 5, seed: i * 3 + row * 17 + 100, wall: walls[(i * 5 + row) % 8], roof: roofs[(i + row * 2) % 6], rich: row < 1 }
    const up = 5 + row * 7
    east.put((q) => { box(q, -o.w / 2 - 2, 0, -o.d / 2 - 2, o.w + 4, up, o.d + 4, CREAM, true, WHITE); box(q, -o.w / 2 - 2.1, up * 0.4, -o.d / 2 - 2.1, o.w + 4.2, 1.2, o.d + 4.2, PINK, false); icing(q, [-o.w / 2 - 2, up, o.d / 2 + 2], [o.w / 2 + 2, up, o.d / 2 + 2], 2, i + row) }, x, 0, z, -Math.PI / 2)
    east.put(baked(o), x, up, z, -Math.PI / 2); s.wall(x, z, o.d + 4, o.w + 4, up + o.h)
  }
  for (let i = 0; i < 9; i++) { const [x, z] = [-118 - (i % 3) * 25, -60 - Math.floor(i / 3) * 34 - (i % 2) * 7]; const o: Bake = { w: 15, d: 15, h: 15 + (i % 4) * 5, seed: i * 9 + 200, wall: walls[(i * 3 + 2) % 8], roof: roofs[(i * 5) % 6], rich: i % 3 === 0 }; const turn = Math.PI / 2 - 0.2 + (i % 3) * 0.2; west.put(baked(o), x, 0, z, turn); s.wall(x, z, 15, 15, o.h, deg(turn)) }
  yield

  // ---------- the machine in the square ----------
  east.put((q, f) => {
    can(q, 0, 0, 0, 12, 1.4, WHITE, 30); can(q, 0, 1.4, 0, 9, 4, RED, 28, 7.6); can(q, 0, 5.4, 0, 6.4, 11, RED, 26, 5); can(q, 0, 16.4, 0, 8.6, 2.6, LEMON, 28, 10)
    for (let i = 0; i < 4; i++) { const a = i * 1.571; q.add(new T.CylinderGeometry(2, 2, 0.8, 18).rotateX(Math.PI / 2).translate(0, 10.6, 6).rotateY(a), LEMON, 40); q.add(new T.BoxGeometry(3, 0.8, 0.8).rotateZ(0.5).translate(0, 10.6, 6.6).rotateY(a), WHITE, 20); q.add(new T.BoxGeometry(3.4, 2.6, 2).translate(0, 5, 7.4).rotateY(a), CHOCO, 20) }
    // what is in it. The glass is only there where the light catches it
    const c = (i: number): Corner => { const a = i * 2.39996; const y = 1 - (2 * (i + 0.5)) / 210; const r = Math.sqrt(1 - y * y); return [Math.cos(a) * r * 13.2, 33 + y * 13.2, Math.sin(a) * r * 13.2] }
    q.add(new T.SphereGeometry(12.4, 16, 10).translate(0, 33, 0), paint('#ff9ac4'), 90)
    for (let i = 0; i < 210; i++) { const [x, y, z] = c(i); if (y > 41.5) continue; q.add(new T.IcosahedronGeometry(1.75, 1).translate(x, y, z), [...CANDY, WHITE][(i * 5) % 7], 60) }
    for (const y of [24, 33, 42]) { const r = Math.sqrt(Math.max(1, 15.2 ** 2 - (y - 33) ** 2)); const p = ring(36, r).map(([x, z]): Corner => [x, y, z]); f.line(...p, p[0]) }
    can(q, 0, 46.4, 0, 8, 2.4, RED, 26, 7); can(q, 0, 48.8, 0, 7, 3, RED, 26, 2.6); orb(q, 0, 53.4, 0, 2, LEMON, 12)
  }, 0, 0.1, SQUARE.z)
  s.pushes.push((x, z, y, wide) => { const d = Math.hypot(x, z - SQUARE.z); return y < 30 && d < 12 + wide ? [(x / (d || 1)) * (12 + wide), SQUARE.z + ((z - SQUARE.z) / (d || 1)) * (12 + wide)] : [x, z] })
  signs.push({ text: '1 TURN $1', high: 1.8, ink: '#e8384f', under: '#fffaf2', at: [0, 14.6, SQUARE.z + 6.6] })
  for (const [x, z] of [[0, 15], [0, -15]]) s.act(x, SQUARE.z + z, 6, 'E: turn the handle, $1', buy(1, () => { sound.tock(1); s.later(0.7, () => { sound.munch(); if (Math.random() < 0.2) s.hurry(12); say(pick(['Red. It tastes of red', 'Green. It tastes of somebody’s birthday', 'It is the size of a head. You carry it for a while', 'Blue. For a moment you know what everybody here is called', 'It says SORRY on it, in small letters'])) }) }))
  yield

  // ---------- the cliff, and what comes down it ----------
  const [R0, TALL] = [LAKE.r + 14, 152]
  falls.put((q, f) => {
    // it goes around the back of the lake, in three steps, and is cut like something one is given a slice of
    const steps: [number, number, number, T.Color, T.Color][] = [[R0, 0, 52, paint('#f2c07a'), WHITE], [R0 + 16, 52, 48, paint('#ff9ac4'), CREAM], [R0 + 34, 100, 52, paint('#8a4a30'), WHITE]]
    const bits = 40
    const at = (r: number, i: number, y: number): Corner => { const a = CUT[0] + (i / bits) * (Math.PI * 2 + CUT[1] - CUT[0]); const o = r * (1 + 0.05 * Math.sin(i * 1.9) + 0.03 * Math.sin(i * 0.7 + r)); return [Math.sin(a) * o, y, Math.cos(a) * o] }
    const r_ = dice(88)
    steps.forEach(([r, y, h, c, top], m) => {
      const back = m === 2 ? r + 110 : steps[m + 1][0]
      for (let i = 0; i < bits; i++) {
        const w = (o: number, a: number, b: number, color: T.Color) => q.triangles([at(r + o, i, a), at(r + o, i + 1, a), at(r + o, i + 1, b), at(r + o, i, a), at(r + o, i + 1, b), at(r + o, i, b)], color)
        w(0, y, y + h, i % 5 === 2 ? c.clone().lerp(WHITE, 0.12) : c); w(-0.3, y + h * 0.3, y + h * 0.38, m === 1 ? RED : WHITE); w(-0.3, y + h * 0.62, y + h * 0.7, m === 1 ? WHITE : PINK)
        for (const v of [0.3, 0.38, 0.62, 0.7]) f.line(at(r - 0.36, i, y + h * v), at(r - 0.36, i + 1, y + h * v))
        q.triangles([at(r - 1, i, y + h), at(r - 1, i + 1, y + h), at(back, i + 1, y + h), at(r - 1, i, y + h), at(back, i + 1, y + h), at(back, i, y + h)], top)
        const d = 5 + r_() * 11; const [a, b] = [at(r - 1, i, y + h), at(r - 1, i + 1, y + h)]; const p = (u: number, v: number): Corner => [a[0] + (b[0] - a[0]) * u, y + h - v, a[2] + (b[2] - a[2]) * u]; poly(q, [p(0, -0.8), p(1, -0.8), p(1, 3), p(0.8, d * 0.8), p(0.5, d), p(0.2, d * 0.8), p(0, 3)], top, false); q.line(p(0, 3), p(0.2, d * 0.8), p(0.5, d), p(0.8, d * 0.8), p(1, 3)); q.line(p(0, -0.8), p(1, -0.8))
        if (i % 4 === 1 && m < 2) { const g = at(r + 7, i + 0.5, y + h); q.add(new T.SphereGeometry(4.4, 12, 8).scale(1, 1.1, 1).translate(g[0], g[1] + 3.6, g[2]), RED, 60); f.line([g[0], g[1] + 8, g[2]], [g[0] + 2, g[1] + 13, g[2]]) }
      }
      // where it was cut, one sees what is in it
      const cut = m === 2 ? [CHOCO, WHITE, paint('#8a4a30'), PINK, CHOCO, WHITE, paint('#8a4a30')] : [c, WHITE, c, m ? RED : PINK, c, WHITE, c]
      const parts = [0, 0.2, 0.27, 0.46, 0.54, 0.74, 0.8, 1]
      for (const i of [0, bits]) {
        cut.forEach((k, j) => poly(q, [at(r, i, y + h * parts[j]), at(back, i, y + h * parts[j]), at(back, i, y + h * parts[j + 1]), at(r, i, y + h * parts[j + 1])], k, j % 2 === 0))
        if (m === 2) [paint('#f2c07a'), WHITE, paint('#f2c07a'), PINK, paint('#ff9ac4'), WHITE, paint('#ff9ac4')].forEach((k, n) => poly(q, [at(r, i, (y * n) / 7), at(back, i, (y * n) / 7), at(back, i, (y * (n + 1)) / 7), at(r, i, (y * (n + 1)) / 7)], k, false))
        const [a, b] = [at(r, i, y + h + 0.8), at(back, i, y + h + 0.8)]; const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 9); const e = i ? -1 : 1; const l = Math.hypot(b[0] - a[0], b[2] - a[2]); const o: [number, number] = [(-(b[2] - a[2]) / l) * 0.5 * e, ((b[0] - a[0]) / l) * 0.5 * e]
        for (const s_ of [1, -1]) for (let j = 0; j < n; j++) { const p = (u: number, v: number): Corner => [a[0] + ((b[0] - a[0]) * (j + u)) / n + o[0] * s_, a[1] - v, a[2] + ((b[2] - a[2]) * (j + u)) / n + o[1] * s_]; const d = 5 + r_() * 11; poly(q, [p(0, 0), p(1, 0), p(1, 3), p(0.8, d * 0.8), p(0.5, d), p(0.2, d * 0.8), p(0, 3)], top, false); q.line(p(0, 3), p(0.2, d * 0.8), p(0.5, d), p(0.8, d * 0.8), p(1, 3)) }
      }
      if (m === 2) for (let i = 0; i < bits; i++) { const b = (y0: number, y1: number, k: T.Color) => { q.triangles([at(back, i, y0), at(back, i + 1, y0), at(back, i + 1, y1), at(back, i, y0), at(back, i + 1, y1), at(back, i, y1)], k); q.line(at(back, i, y1), at(back, i + 1, y1)) }; b(0, 46, steps[0][3]); b(46, 54, WHITE); b(54, 96, steps[1][3]); b(96, 104, WHITE); b(104, 152, c) }
    })
    for (let i = 0; i < 9; i++) { const a = 1.84 + i * 0.375; if (Math.abs(a - Math.PI) < 0.4) continue; const [x, z] = [Math.sin(a) * (R0 + 58), Math.cos(a) * (R0 + 58)]; can(q, x, TALL, z, 2.4, 22, i % 2 ? PINK : SKY, 10); for (let k = 0; k < 4; k++) can(q, x, TALL + 2 + k * 5, z, 2.5, 1.6, WHITE, 10); q.add(new T.ConeGeometry(2, 6, 9).translate(x, TALL + 25.4, z), LEMON, 40) }
  }, 0, 0, LAKE.z)
  // it comes out up here, and nobody knows of what. Around it: whatever goes on top of a cake
  const [BACK, SPRING] = [R0 + 144, R0 + 82]
  falls.put((q, f) => {
    const pond = (r: number, y: number, c: T.Color) => q.flat(ring(26, r).map(([x, z], i): [number, number] => [x * (1 + 0.1 * Math.sin(i * 1.7)), z * (1 + 0.1 * Math.sin(i * 1.7)) - SPRING]), () => TALL + y, c)
    pond(30, 0.5, FOAM); pond(27, 0.8, SODA)
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; q.add(new T.IcosahedronGeometry(2.4 + (i % 3), 1).translate(Math.sin(a) * 9, TALL + 2 + (i % 2) * 2, -SPRING + Math.cos(a) * 9), i % 3 ? WHITE : FOAM, 60) }
    const free = (x: number, z: number, r: number) => Math.hypot(x, z + SPRING) > 36 + r && (Math.abs(x) > 24 + r || z > 0)
    for (let i = 0; i < 24; i++) { const a = CUT[0] + 0.1 + (i / 23) * (Math.PI * 2 + CUT[1] - CUT[0] - 0.2); q.add(new T.ConeGeometry(8, 15, 10).translate(Math.sin(a) * (BACK - 14), TALL + 7, Math.cos(a) * (BACK - 14)), i % 2 ? PINK : CREAM, 50); orb(q, Math.sin(a) * (BACK - 14), TALL + 15.5, Math.cos(a) * (BACK - 14), 3.4, RED, 10) }
    const r_ = dice(89)
    for (let i = 0; i < 150; i++) {
      const [a, r] = [CUT[0] + 0.08 + r_() * (Math.PI * 2 + CUT[1] - CUT[0] - 0.16), R0 + 46 + r_() * (BACK - R0 - 74)]
      const [x, z, w] = [Math.sin(a) * r, Math.cos(a) * r, r_() * 3.14]
      if (!free(x, z, 6)) continue
      // sprinkles as long as a car, and here and there half a strawberry
      if (i % 9) { bar(q, [x, TALL + 1.4, z], [x + Math.cos(w) * 9, TALL + 1.4, z + Math.sin(w) * 9], 2.6, CANDY[i % 6]); continue }
      q.add(new T.SphereGeometry(8, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.3, 1).translate(x, TALL + 0.6, z), RED, 60)
      for (let k = 0; k < 8; k++) { const [t, u] = [k * 2.4, 0.5 + (k % 3) * 0.3]; const p: Corner = [x + Math.sin(u) * Math.cos(t) * 8.1, TALL + 0.6 + Math.cos(u) * 10.6, z + Math.sin(u) * Math.sin(t) * 8.1]; f.line(p, [p[0], p[1] - 1.4, p[2]]) }
    }
  }, 0, 0, LAKE.z)
  shine.put((q) => {
    // down over all three steps, wider every time
    const rows: [number, number, number][] = [[-(R0 + 60), TALL + 1.6, 15], [-(R0 + 30), TALL + 1.4, 17], [-(R0 + 25), TALL - 12, 18], [-(R0 + 22), 102, 20], [-(R0 + 12), 100, 21], [-(R0 + 7), 88, 22], [-(R0 + 4), 54, 25], [-(R0 - 4), 52, 26], [-(R0 - 9), 40, 27], [-(R0 - 13), 2, 31]]
    const strip = (a: number, b: number, c: T.Color, o: number) => { for (let i = 0; i < rows.length - 1; i++) { const [[z0, y0, w0], [z1, y1, w1]] = [rows[i], rows[i + 1]]; q.triangles([[a * w0, y0 + o, z0 + o], [b * w0, y0 + o, z0 + o], [b * w1, y1 + o, z1 + o], [a * w0, y0 + o, z0 + o], [b * w1, y1 + o, z1 + o], [a * w1, y1 + o, z1 + o]], c) } }
    strip(-1, 1, SODA, 0); for (const [a, b, c] of [[-1, -0.9, FOAM], [0.9, 1, FOAM], [-0.66, -0.52, FOAM], [-0.3, -0.24, FOAM], [0.02, 0.2, FOAM], [0.44, 0.5, FOAM], [0.66, 0.72, FOAM], [-0.84, -0.74, paint('#2fbfd0')], [-0.14, -0.06, paint('#2fbfd0')], [0.3, 0.38, paint('#2fbfd0')], [0.78, 0.86, paint('#2fbfd0')]] as const) strip(a, b, c, 0.3)
    q.flat(ring(48, LAKE.r), () => 0.26, SODA)
    for (const [r, o, w] of [[30, -26, 1.3], [40, -22, 1], [51, -14, 0.8]]) { const [a, b] = [ring(40, r), ring(40, r - w)]; for (let i = 0; i < 40; i++) { const j = (i + 1) % 40; const ok = [a[i], a[j]].every(([x, z]) => Math.hypot(x, z + o) < LAKE.r - 1); if (ok) q.triangles([[a[i][0], 0.3, a[i][1] + o], [a[j][0], 0.3, a[j][1] + o], [b[j][0], 0.3, b[j][1] + o], [a[i][0], 0.3, a[i][1] + o], [b[j][0], 0.3, b[j][1] + o], [b[i][0], 0.3, b[i][1] + o]], FOAM) } }
  }, 0, 0, LAKE.z)
  falls.put((q) => { for (let i = 0; i < 26; i++) { const x = -34 + i * 2.7; q.add(new T.IcosahedronGeometry(3 + (i % 4) * 1.2, 1).translate(x, 1 + (i % 3), -(R0 - 14) + (i % 5) * 2.2), i % 3 ? WHITE : FOAM, 60) } }, 0, 0, LAKE.z)
  const blob = [2.2, 1.4, 0.9].map((r) => posed((q) => q.add(new T.IcosahedronGeometry(r, 1), WHITE, 60)))
  const drops = Array.from({ length: 84 }, (_, i) => ({ i: fizz.add(blob[i % 3]), x: roll() * 2 - 1, at: roll(), v: 0.16 + roll() * 0.05 }))
  yield
  // and it goes up again, in small round bits. It is soda
  const bubbles = Array.from({ length: 50 }, (_, i) => { const [a, r] = [roll() * 6.283, Math.sqrt(roll()) * (LAKE.r - 6)]; return { i: fizz.add(blob[1 + (i % 2)]), x: Math.sin(a) * r, z: LAKE.z + Math.cos(a) * r, at: roll(), v: 0.1 + roll() * 0.1 } })
  s.turns.push((_, t) => {
    for (const d of drops) { const u = (d.at + t * d.v) % 1; const y = TALL + 1 - u * u * TALL; const w = 17 + (1 - y / TALL) * 14; const z = y > 101 ? -(R0 + 27 - (TALL - y) * 0.1) : y > 53 ? -(R0 + 10 - (100 - y) * 0.13) : -(R0 - 5 - (52 - y) * 0.15); fizz.set(d.i, d.x * w * 0.92, y, LAKE.z + z + 1.4, 0, 0.7 + u * 0.6) }
    for (const b of bubbles) { const u = (b.at + t * b.v) % 1; fizz.set(b.i, b.x + Math.sin(t + b.i) * 0.6, 0.4 + u * 22, b.z, 0, Math.min(1, (1 - u) * 3) * 0.8) }
    fizz.moved()
  })
  s.pushes.push((x, z, _, wide) => {
    const [a, b] = [x, z - LAKE.z]
    const [d, t, r, out] = [Math.hypot(a, b), Math.atan2(a, b), R0 * 0.94 - wide, R0 + 158 + wide]
    const [over, end] = t > 0 ? [t - CUT[0], CUT[0]] : [CUT[1] - t, CUT[1]]
    if (d < r || d > out || over * d < -wide) return [x, z]
    if (d < R0 + 8) return [(a / d) * r, LAKE.z + (b / d) * r]
    if (over * d < 8) { const u = end - (Math.sign(end) * wide) / d; return [Math.sin(u) * d, LAKE.z + Math.cos(u) * d] }
    return [(a / d) * out, LAKE.z + (b / d) * out]
  })
  s.act(0, LAKE.z + LAKE.r + 4, 9, 'E: put out your tongue', () => { sound.pour(); say(pick(['It is cream soda. It has always been cream soda', 'It gets up your nose, and says sorry', 'You burp. Far off, on the other shore, somebody applauds'])) })
  yield
  // a jetty, and boats made of what boats are made of here
  falls.put((q, f) => { for (let i = 0; i < 10; i++) { box(q, -4, 1.2, -i * 2.4 - 2.4, 8, 0.6, 2.2, i % 2 ? WAFER : paint('#d89a58')); f.line([-4, 1.84, -i * 2.4], [4, 1.84, -i * 2.4]) } for (const z of [0, -12, -23]) for (const x of [-4, 4]) cane(q, x, 0, z, 5, 0.4) }, 30, 0, LAKE.z + 48, 0.55)
  const hull = CANDY.slice(1, 5).map((c) => posed((q) => { for (const k of [-1, 1]) poly(q, [[0, 2.2, -6], [k * 2.6, 1.8, -1], [k * 2.4, 1.8, 5], [k * 1.6, 0, 4], [k * 1.6, 0, -1.6], [0, 0, -4.4]], WAFER); poly(q, [[-2.4, 1.8, 5], [2.4, 1.8, 5], [1.6, 0, 4], [-1.6, 0, 4]], WAFER); poly(q, [[0, 1.6, -5], [2.4, 1.5, -1], [2.2, 1.5, 4.8], [-2.2, 1.5, 4.8], [-2.4, 1.5, -1]], CHOCO); bar(q, [0, 1.6, 0], [0, 12, 0], 0.34, WHITE); poly(q, [[0, 11.6, 0.2], [0, 3.4, 0.2], [0.6, 3.4, 5.6]], c); poly(q, [[0, 10.4, -0.2], [0, 3.4, -0.2], [0.3, 3, -4.6]], WHITE) }))
  const tour = loop([[-30, 0.4, LAKE.z + 24], [6, 0.4, LAKE.z + 34], [36, 0.4, LAKE.z + 12], [28, 0.4, LAKE.z - 14], [-8, 0.4, LAKE.z - 12], [-38, 0.4, LAKE.z - 6]], 0.6)
  const boats = hull.map((h, i) => ({ i: live.add(h), at: (i / 4) * tour.long }))
  yield

  // ---------- a castle, out of what was left ----------
  const [KX, KZ] = [148, -206]
  east.put((q, f) => {
    layer(q, 62, 0, 26, paint('#ffb8d4'), WHITE, 1, 40); layer(q, 47, 27.6, 24, CREAM, PINK, 2, 34); layer(q, 32, 53.2, 24, paint('#a8ecd4'), WHITE, 3, 28)
    const spire = (x: number, y: number, z: number, r: number, h: number, c: T.Color, d: T.Color) => { can(q, x, y, z, r, h, c, 14); can(q, x, y + h, z, r * 1.24, 2, WHITE, 14); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.4; const [u, v] = [Math.cos(a), Math.sin(a)]; const p = (o: number, k: number): Corner => [x + u * (r + 0.1) - v * o, y + k, z + v * (r + 0.1) + u * o]; for (let k = h * 0.3; k < h - 5; k += 11) poly(q, [p(-1, k), p(1, k), p(1, k + 4), p(0, k + 5.4), p(-1, k + 4)], (i + Math.round(k)) % 3 ? LEMON : CHOCO) } q.add(new T.ConeGeometry(r * 1.3, r * 3.6, 14, 1).translate(x, y + h + 2 + r * 1.8, z), d, 40); for (let i = 0; i < 4; i++) { const k = i / 4; const e = r * 1.3 * (1 - k) + 0.1; const m = ring(14, e).map(([a, b]): Corner => [x + a, y + h + 2 + r * 3.6 * k, z + b]); f.line(...m, m[0]) } orb(q, x, y + h + 2.8 + r * 3.6, z, r * 0.34, RED, 9); bar(q, [x, y + h + 3 + r * 3.6, z], [x, y + h + 10 + r * 3.6, z], 0.3, CHOCO); poly(q, [[x, y + h + 10 + r * 3.6, z], [x, y + h + 6.6 + r * 3.6, z], [x - 6, y + h + 8.6 + r * 3.6, z]], d) }
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.26; spire(Math.cos(a) * 54, 27, Math.sin(a) * 54, 5, 24 + (i % 2) * 8, [WHITE, PINK][i % 2], [RED, LILAC, SKY][i % 3]) }
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.7; spire(Math.cos(a) * 38, 53, Math.sin(a) * 38, 5, 30 + (i % 2) * 10, [paint('#ffe08a'), WHITE][i % 2], [LILAC, RED][i % 2]) }
    spire(0, 78, 0, 13, 44, WHITE, PINK); spire(-15, 78, 8, 5.4, 34, paint('#d8c4ff'), RED); spire(13, 78, 12, 5, 26, PINK, SKY); spire(6, 78, -16, 6, 58, CREAM, LILAC)
    // candles, one for each year they can agree on
    for (let i = 0; i < 14; i++) { const a = i * 0.449; const [x, z] = [Math.cos(a) * 58, Math.sin(a) * 58]; can(q, x, 27, z, 0.8, 8, CANDY[i % 6], 8); q.add(new T.ConeGeometry(0.8, 2.4, 7).translate(x, 36.6, z), LEMON, 40) }
    // the gate, which is for guests, and has a bell that nobody answers
    const g = (r: number, y: number, c: T.Color, o: number) => poly(q, [[-62.6 - o, 0, -r], [-62.6 - o, 0, r], ...Array.from({ length: 9 }, (_, i): Corner => { const a = (i / 8) * Math.PI; return [-62.6 - o, y + Math.sin(a) * r, Math.cos(a) * r] })], c); g(9, 10, WHITE, 0.4); g(7, 10, CHOCO, 0.8); for (const z of [-4, 0, 4]) f.line([-63.6, 0, z], [-63.6, 15, z]); for (const z of [-11, 11]) { can(q, -63, 0, z, 2, 20, WHITE, 10); for (let i = 0; i < 5; i++) can(q, -63, 1 + i * 4, z, 2.1, 1.8, RED, 10); orb(q, -63, 22, z, 2.6, LEMON, 10) }
  }, KX, 0, KZ, -0.35)
  s.pushes.push((x, z, _, wide) => { const [a, b] = [x - KX, z - KZ]; const d = Math.hypot(a, b); return d < 64.6 + wide ? [KX + (a / (d || 1)) * (64.6 + wide), KZ + (b / (d || 1)) * (64.6 + wide)] : [x, z] })
  { const [x, z] = [KX - Math.cos(0.35) * 68, KZ - Math.sin(0.35) * 68]; s.act(x, z, 9, 'E: ring the bell', () => { sound.chime(true); say(pick(['A window opens, a long way up. “We gave at the office,” it says, and closes', 'It is a chocolate bell. It goes “thup”', 'Somebody lets down their hair. It is licorice, and does not reach'])) }) }
  yield

  // ---------- lollipops, and what else grows here ----------
  const busy = (x: number, z: number) => Math.abs(x) < 20 || Math.hypot(x, z - SQUARE.z) < 66 || (z < -36 && z > -232 && x > -70 && x < 130) || Math.hypot(x, z - LAKE.z) < R0 + 6 || (z < -200 && Math.abs(x) < 240) || Math.hypot(x - KX, z - KZ) < 74 || RIVER.some(([a, b]) => Math.hypot(x - a, z - b) < 24) || (x < -100 && x > -186 && z < -44 && z > -150)
  let licked = 0
  for (let i = 0; i < 130; i++) {
    const [x, z] = [(roll() - 0.5) * 400, 130 - roll() * 330]
    if (busy(x, z)) continue
    const h = 9 + roll() * 17
    if (i % 4) {
      const r = 3.2 + roll() * 3
      far.put(lolly(CANDY[i % 6], h, r, i % 3 ? WHITE : CANDY[(i + 3) % 6]), x, 0, z, (roll() - 0.5) * 1.6); s.wall(x, z, 1.4, 1.4, h)
      if (licked++ < 26) s.act(x, z, 5, 'E: lick it', () => { sound.munch(); s.hurry(9); say(pick(['Strawberry, and a little regret', 'Your teeth hum. You feel very fast', 'It tastes like being seven years old'])) })
    } else { const r = 3 + h * 0.2; far.put(drop(CANDY[i % 6], r), x, 0, z); s.wall(x, z, r * 1.7, r * 1.7, r * 1.1) }
  }
  for (const [x, z, i] of [[-20, 6, 0], [20, 2, 1], [-19, -16, 2], [22, -18, 3], [27, 22, 4], [-28, 26, 5]] as const) { far.put(lolly(CANDY[i], 11 + i * 1.7, 4.6, i % 2 ? WHITE : CANDY[(i + 3) % 6]), x, 0, z, x > 0 ? -0.4 : 0.4); s.wall(x, z, 1.4, 1.4, 12); s.act(x, z, 5, 'E: lick it', () => { sound.munch(); s.hurry(9); say(pick(['Strawberry, and a little regret', 'Your teeth hum. You feel very fast', 'It tastes like being seven years old'])) }) }
  yield
  // canes that are lamps, all along the road
  const lamp: Draw = (q) => { cane(q, 0, 0, 0, 12, 0.55); q.add(new T.TorusGeometry(2, 0.55, 8, 12, Math.PI).translate(2, 12, 0), WHITE, 60); bar(q, [4, 12, 0], [4, 10.6, 0], 0.2, CHOCO); q.add(new T.IcosahedronGeometry(1.3, 1).translate(4, 9.6, 0), LEMON, 60) }
  for (const z of [34, 10, -20, -60, -148, -178, -208, -228]) for (const k of [-1, 1]) { (k < 0 ? west : east).put(lamp, k * 14.6, 0, z, k > 0 ? Math.PI : 0); s.wall(k * 14.6, z, 1.6, 1.6, 12) }
  // tables on the square, and a cart
  for (let i = 0; i < 6; i++) { const a = 0.52 + i * 1.047; const [x, z] = [Math.sin(a) * 27, SQUARE.z + Math.cos(a) * 27]; if (Math.abs(x) < 12) continue; east.put((q) => { can(q, 0, 0, 0, 0.6, 2.8, WHITE, 8); q.add(new T.CylinderGeometry(2.6, 2.6, 0.6, 18).translate(0, 3, 0), CHOCO, 40); q.add(new T.CylinderGeometry(2.4, 2.4, 0.3, 18).translate(0, 3.4, 0), PINK, 40); for (let k = 0; k < 3; k++) { const [u, v] = turned(0, 0, k * 120, [0, 4]); can(q, u, 0, v, 1.1, 1.9, CANDY[(k + i) % 6], 12) } bar(q, [0, 3, 0], [0, 10, 0], 0.24, WHITE); q.add(new T.ConeGeometry(5, 2.4, 10).translate(0, 10.8, 0), CANDY[i], 30) }, x, 0.1, z); s.wall(x, z, 4, 4, 9) }
  yield
  // hills of ice cream, all around, that never quite melt
  const HILLS = [[-250, -210, 74, [PINK, CREAM, MINT]], [-300, -70, 60, [CREAM, CHOCO, PINK]], [280, -60, 66, [MINT, PINK, WHITE]], [300, -230, 84, [CREAM, PINK, LILAC]], [-240, 130, 50, [LILAC, WHITE]], [250, 120, 56, [PINK, LEMON]], [-190, -420, 90, [WHITE, MINT, CHOCO]], [220, -430, 96, [PINK, WHITE, CREAM]], [30, 222, 56, [MINT, WHITE]]] as const
  for (const [x, z, r, c] of HILLS) { far.put(sundae(r, [...c], r), x, -4, z); s.pushes.push((a, b, _, wide) => { const [u, v] = [a - x, b - z]; const d = Math.hypot(u, v); return d < r + wide ? [x + (u / (d || 1)) * (r + wide), z + (v / (d || 1)) * (r + wide)] : [a, b] }) }
  yield

  yield* edges(s, far, signs, (x, z, r) => !HILLS.some(([a, b, k]) => Math.hypot(a - x, b - z) < k + r + 4) && !(z < -214 && Math.hypot(x, z + 286) < 285 + r) && !(Math.abs(x) < 96 + r && z < 96 + r)
    && !(x > 90 && x < 220 + r && Math.abs(z + 206) < 80 + r) && !RIVER.slice(1).some((b, i) => { const a = RIVER[i]; return Array.from({ length: 9 }, (_, k) => k / 8).some((k) => Math.hypot(a[0] + (b[0] - a[0]) * k - x, a[1] + (b[1] - a[1]) * k - z) < r + 16) }))
  yield

  // ---------- who is about ----------
  const people = crowd(s, live, { seed: 121, many: 34, tint: candied, home: 'tick', homely: 0.25 })
  people.walk([[-5, 0.15, 40], [-6, 0.15, -72], [-22, 0.15, -90], [-24, 0.15, -118], [-6, 0.15, -140], [-6, 0.15, -222], [-2, 0.15, -222], [-2, 0.15, -140], [-19, 0.15, -112], [-19, 0.15, -92], [-2, 0.15, -72], [-2, 0.15, 40]], 20); people.walk([[3, 0.15, -224], [3, 0.15, -138], [20, 0.15, -116], [20, 0.15, -92], [3, 0.15, -70], [4, 0.15, 40], [8, 0.15, 40], [8, 0.15, -68], [23, 0.15, -90], [23, 0.15, -118], [8, 0.15, -140], [8, 0.15, -224]], 20)
  people.walk(Array.from({ length: 12 }, (_, i): Corner => { const a = -1 + (i / 11) * 2; return [Math.sin(a) * (LAKE.r + 7), 0.15, LAKE.z + Math.cos(a) * (LAKE.r + 7)] }).concat(Array.from({ length: 12 }, (_, i): Corner => { const a = 1 - (i / 11) * 2; return [Math.sin(a) * (LAKE.r + 10), 0.15, LAKE.z + Math.cos(a) * (LAKE.r + 10)] })), 12)
  for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.22; people.stand(Math.sin(a) * (LAKE.r + 3), 0.15, LAKE.z + Math.cos(a) * (LAKE.r + 3), a, i === 4 ? 12 : undefined) }
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2; people.stand(Math.sin(a) * (15.4 + (i % 3)), 0.15, SQUARE.z + Math.cos(a) * (15.4 + (i % 3)), a) }
  for (const [x, z, a] of [[-15, -146, 1.57], [14, -166, -1.57], [-15, -190, 1.2], [15, -209, -1.4], [-24, 4, 2], [21, 8, -2.4], [16, -26, 0.6], [-13, -57, 0.3]]) people.stand(x, 0.15, z, a)
  yield
  // clouds one can buy on a stick, and birds that are only wrappers
  const cloud = [0, 1, 2].map((i) => posed((q) => { for (let k = 0; k < 6; k++) q.add(new T.IcosahedronGeometry(8 + ((k * 5 + i) % 4) * 2.4, 2).scale(1.3, 0.8, 1).translate((k - 2.5) * 9, ((k * 3 + i) % 3) * 3, ((k * 7) % 5) * 2), k % 2 ? WHITE : paint(['#ffd6e8', '#d8f4ff', '#ffeec8'][i]), 60) }))
  const clouds = Array.from({ length: 9 }, (_, i) => ({ i: live.add(cloud[i % 3]), x: -330 + i * 78, y: 150 + (i % 4) * 26, z: [-60, -200, -380, 60][i % 4] }))
  const wrap = [RED, LEMON, LILAC].map((c) => posed(...[0, 1].map((m): Draw => (q) => { q.add(new T.SphereGeometry(1, 8, 6).scale(1, 0.8, 1.3), c, 60); for (const k of [-1, 1]) poly(q, [[k * 0.8, 0.2, 0], [k * 3, m ? 1.6 : -1, -0.9], [k * 3, m ? 1.6 : -1, 0.9]], c) }) as [Draw, Draw]))
  const sweep = loop([[-120, 60, -20], [0, 74, -60], [110, 66, -40], [90, 84, -190], [0, 70, -230], [-110, 80, -170]], 0.6)
  const birds = Array.from({ length: 14 }, (_, i) => ({ i: live.add(wrap[i % 3]), at: (i % 7) * 7 + Math.floor(i / 7) * 330, o: (i % 3) * 4 - 4 }))
  s.turns.push((dt, t) => {
    for (const b of boats) { b.at += dt * 5; const o = tour.at(b.at); live.set(b.i, o.x, o.y + Math.sin(t * 1.3 + b.i) * 0.3, o.z, o.yaw, 1, 0, 0, Math.sin(t * 1.1 + b.i) * 0.06) }
    for (const c of clouds) live.set(c.i, ((c.x + t * 3 + 400) % 800) - 400, c.y + Math.sin(t * 0.2 + c.i) * 4, c.z, 0)
    for (const b of birds) { const o = sweep.at(b.at + t * 22); live.set(b.i, o.x + b.o, o.y + b.o * 0.7, o.z, o.yaw, 1, 0.5 + 0.5 * Math.sin(t * 11 + b.i)) }
  })
  const talk = ['Please do not lick the mayor', 'It rained soda again. The good pants are ruined', 'You smell of soap. How brave', 'My uncle melted. He is a puddle now, but he is happy', 'We have a word for people like you. It is “dentist”', 'I have never once been hungry. It would be awkward']
  ;([['Mayor Fudge', 'blob', 0, -86], ['Jelly', 'jelly', -26, -84], ['Old Humbug', 'block', 10, -128], ['Bonnie Bon', 'bouquet', 26, -122], ['Nougat', 'boulder', -8, 2], ['Tart', 'bowl', 9, -20], ['Sir Toffee', 'block', 4, -170], ['Marsha', 'cloud', -7, -200]] as [string, Shape, number, number][]).forEach(([name, shape, x, z], i) => s.someone(name, shape, ['#ff7ab5', '#8ff0cf', '#ffd05c', '#a98bff', '#e8384f', '#7ac8ff'][i % 6], '#fffaf2', x, z, 10, [talk[i % talk.length], talk[(i + 2) % talk.length]]))
  yield

  ground.build(s.root, { shadow: false, dress: vivid(0.14), near: [60, 200] })
  yield
  for (const p of [west, east]) p.build(s.root, { dress: vivid(0.3), near: [60, 200] })
  yield
  falls.build(s.root, { dress: vivid(0.3) }); far.build(s.root, { dress: vivid(0.24), strength: 0.7 }); shine.build(s.root, { lit: true })
  yield
  yield* country(s, {
    lolly: (i) => lolly(CANDY[i], 16 + (i % 3) * 4, 5.4, i % 2 ? WHITE : CANDY[(i + 3) % 6]), drop: (i) => drop(CANDY[i + 1], 6),
    sundae: (i) => sundae(66, ([[PINK, CREAM, MINT], [CREAM, CHOCO, PINK], [LILAC, WHITE], [MINT, PINK, WHITE]] as T.Color[][])[i], i + 5),
    cake: (i) => (q) => { const c = [paint('#8a4a30'), paint('#ff9ac4'), GINGER]; for (let k = 0; k < 3; k++) layer(q, 128 - k * 32, k * 46, 45, c[(i + k) % 3], k % 2 ? CREAM : WHITE, i * 9 + k, 22); for (let k = 0; k < 7; k++) { const a = k * 0.8976; q.add(new T.ConeGeometry(9, 17, 9).translate(Math.sin(a) * 46, 146, Math.cos(a) * 46), i % 2 ? PINK : WHITE, 50); orb(q, Math.sin(a) * 46, 156, Math.cos(a) * 46, 5, RED, 9) } },
    house: (i) => baked({ w: 15 + (i % 2) * 3, d: 16, h: 15 + (i % 3) * 3, seed: i + 40, wall: [GINGER, CHOCO, WAFER, GINGER][i], roof: [RED, MINT, PINK, LILAC][i], rich: false }),
  })
  letter(s.root, signs)
  atDistance(s, live)
  yield
  large(s, 'sugarfall')
  yield* live.ready()
  live.build(); fizz.build()
}
