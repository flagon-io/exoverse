/**
 * Twin Dunes. Something very large lay down here once, and a town moved in: the market is between its ribs, with sails from one to the
 * next against the two suns, and clay houses go up on both sides of it to where the sand begins. At the end of the street there is water,
 * and behind the water tea.
 */
import * as T from 'three'
import { rect, turned } from '@/rules/home/house'
import { dice } from '@/rules/base/rough'
import type { Shape } from '@/scene/people/aliens'
import { made } from '@/engine/paint/finishes'
import type { Corner, Solid } from '@/engine/paint/solid'
import { bar, ring } from '@/scene/space/surface'
import { buy, type Maker, pick } from './towns'
import { can, orb } from '@/scene/kit/exoparts'
import { atDistance, box, crowd, type Draw, letter, loop, paint, Pile, poly, posed, say, type Sign, troupe, vivid } from '@/scene/kit/kit'
import { large } from '@/scene/kit/large'

const [CLAY, ROSE, RUST, SHADE, DARK, METAL, RED, GOLD, TEAL, BLUE, CREAM, BONE, PIT] = ['#f0dcb2', '#e9b48e', '#cf7f52', '#d8b47e', '#5b4030', '#a9a59a', '#c8442f', '#ffbf3f', '#2f9a94', '#3f6596', '#fff0d2', '#fbf0d8', '#4a3040'].map(paint)
const CLOTH = [RED, CREAM, GOLD, TEAL, paint('#e8784a'), BLUE]
const deg = (turn: number) => (-turn * 180) / Math.PI
/** Where the ribs stand, down the street, and how wide apart: its largest are in the middle. */
const RIBS = Array.from({ length: 10 }, (_, i) => { const u = i / 9; return { z: -22 - i * 20, wide: 40 + Math.sin(u * Math.PI) * 9, high: 58 + Math.sin(u * Math.PI * 0.9 + 0.25) * 24 } })
const TEA = { z: -300, w: 92, d: 40 }
const POOL = { z: -240, r: 17 }

/** A wall that leans in a little, since it was built by hand, from the bottom up. */
const block = (q: Solid, w: number, d: number, y: number, h: number, c: T.Color, top = c, lean = 0.05) => {
  const k = 1 - lean
  const at = (i: number, up: boolean): Corner => { const [u, v] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4]; return [(u * w * (up ? k : 1)) / 2, up ? y + h : y, (v * d * (up ? k : 1)) / 2] }
  for (let i = 0; i < 4; i++) { const [a, b, e, f] = [at(i, false), at(i + 1, false), at(i + 1, true), at(i, true)]; q.triangles([a, b, e, a, e, f], c); q.line(a, b, e, f, a) }
  poly(q, [0, 1, 2, 3].map((i) => at(i, true)), top, false)
}
/** An opening with a round top, in a wall that looks to +z. */
const arch = (q: Solid, x: number, y: number, z: number, w: number, h: number, c: T.Color, rim: T.Color | null = null) => {
  const shape = (r: number, deep: number): Corner[] => [[x - r, y, deep], [x + r, y, deep], ...Array.from({ length: 7 }, (_, i): Corner => { const a = (i / 6) * Math.PI; return [x + Math.cos(a) * r, y + h - w / 2 + Math.sin(a) * r, deep] })]
  if (rim) poly(q, shape(w / 2 + 0.5, z), rim, false)
  poly(q, shape(w / 2, z + 0.06), c)
}
type Clay = { w: number; d: number; h: number; seed: number; color: T.Color; top?: 'flat' | 'dome' | 'wind' | 'room'; door?: boolean; rich?: boolean }
/** A house. Its front is at +z, and somebody always hangs something out of the window. */
const clay = ({ w, d, h, seed, color, top = 'flat', door = true, rich = true }: Clay): Draw => (q, f) => {
  const roll = dice(seed)
  const own = made('plaster', `#${color.getHexString()}`, { size: 3, wear: 1 })
  const pale = color.clone().lerp(CREAM, 0.5)
  block(q, w, d, 0, h, rich ? own : color, pale, 0.04)
  const z = d / 2
  // a rim to sit on, beams that go right through, and a stripe that is meant to keep out scorpions
  for (const [x, y, a, b] of [[-w / 2, -d / 2, w, 1], [-w / 2, d / 2 - 1, w, 1], [-w / 2, -d / 2, 1, d], [w / 2 - 1, -d / 2, 1, d]]) box(q, x * 0.97, h, y * 0.97, a * 0.97, 1.6, b * 0.97, pale)
  if (rich) for (let x = -w / 2 + 2; x < w / 2 - 1; x += 2.6) bar(q, [x, h - 2, z * 0.94], [x, h - 2, z + 1.1], 0.5, DARK)
  const floors = Math.max(1, Math.floor(h / 11))
  for (let j = 0; j < floors; j++) for (let x = -w / 2 + 3.4; x < w / 2 - 2.4; x += 5.4) {
    if (!j && door && Math.abs(x) < 4.6) continue
    if (roll() < 0.22) continue
    const y = 3.6 + j * 10.6
    const dip = z - ((y + 3) / h) * d * 0.02 + 0.06
    const k = roll()
    if (k < 0.26 && rich && j) { box(q, x - 2, y - 0.6, dip - 0.4, 4, 6, 1.9, DARK, true, RUST); for (let i = 1; i < 5; i++) { f.line([x - 2 + i * 0.8, y - 0.4, dip + 1.56], [x - 2 + i * 0.8, y + 5.2, dip + 1.56]); f.line([x - 2, y - 0.6 + i * 1.2, dip + 1.56], [x + 2, y - 0.6 + i * 1.2, dip + 1.56]) } } else {
      arch(q, x, y, dip, 2.2, 4.6, k > 0.8 ? GOLD : PIT, pale)
      if (k > 0.55 && k < 0.8 && rich) { const c = CLOTH[Math.floor(roll() * 6)]; poly(q, [[x - 1.8, y - 0.2, dip + 0.4], [x + 1.8, y - 0.2, dip + 0.4], [x + 1.8, y - 4.4 - roll(), dip + 0.3], [x - 1.8, y - 4.4, dip + 0.3]], c); poly(q, [[x - 1.8, y - 1.6, dip + 0.42], [x + 1.8, y - 1.6, dip + 0.42], [x + 1.8, y - 2.5, dip + 0.4], [x - 1.8, y - 2.5, dip + 0.4]], CREAM, false) }
    }
  }
  if (door) { arch(q, 0, 0, z + 0.06, 4.4, 8.4, [TEAL, BLUE, RED][seed % 3], pale); f.line([0, 0, z + 0.16], [0, 8, z + 0.16]); orb(q, 0.7, 3.6, z + 0.3, 0.24, GOLD, 5); box(q, -3, 0, z, 6, 0.5, 2, pale) }
  if (top === 'dome') { const r = Math.min(w, d) * 0.36; can(q, 0, h, 0, r, 2.4, pale, 18); q.add(new T.SphereGeometry(r * 0.96, 18, 8, 0, 6.283, 0, 1.57).scale(1, 0.9, 1).translate(0, h + 2.4, 0), seed % 2 ? TEAL : ROSE, 40); can(q, 0, h + 2.4 + r * 0.84, 0, 0.5, 2.6, GOLD, 8, 0.1) } else if (top === 'wind') {
    // it catches whatever wind there is, and sends it down to the cellar
    const s = Math.min(w, d) * 0.36; const t = 14 + roll() * 16
    box(q, -s / 2, h, -s / 2, s, t, s, own, true, pale); box(q, -s / 2 - 0.5, h + t, -s / 2 - 0.5, s + 1, 1.2, s + 1, pale); for (const [a, turn] of [[1, 0], [-1, 0], [1, 1], [-1, 1]]) for (let i = 0; i < 3; i++) { const u = -s / 2 + ((i + 0.5) * s) / 3; const o = (a * s) / 2 + a * 0.05; const e = s / 9; poly(q, turn ? [[o, h + t * 0.45, u - e], [o, h + t * 0.45, u + e], [o, h + t - 1, u + e], [o, h + t - 1, u - e]] : [[u - e, h + t * 0.45, o], [u + e, h + t * 0.45, o], [u + e, h + t - 1, o], [u - e, h + t - 1, o]], PIT, false) }
    for (const y of [0.3, 0.7]) bar(q, [-s / 2 - 1.4, h + t * y, 0], [s / 2 + 1.4, h + t * y, 0], 0.4, DARK)
  } else if (top === 'room') { block2(q, -w * 0.18, h, -d * 0.12, w * 0.5, 9, d * 0.5, color, pale); arch(q, -w * 0.18, h, -d * 0.12 + d * 0.25 + 0.06, 2.6, 6, PIT, pale) }
  if (rich && top !== 'dome') { // what one keeps up there
    for (let i = 0; i < 3; i++) { const x = w * 0.2 + i * 2.1 - 1; can(q, x, h, -d * 0.3, 0.9, 1.8, RUST, 9, 0.7); can(q, x, h + 1.8, -d * 0.3, 0.5, 0.5, RUST, 9, 0.8) }
    bar(q, [w * 0.42, h, d * 0.36], [w * 0.42, h + 7, d * 0.36], 0.3, DARK); bar(q, [w * 0.42, h, -d * 0.36], [w * 0.42, h + 7, -d * 0.36], 0.3, DARK); q.line([w * 0.42, h + 6.6, d * 0.36], [w * 0.42, h + 6, 0], [w * 0.42, h + 6.6, -d * 0.36]); for (let i = 0; i < 4; i++) { const v = -d * 0.28 + (i * d) / 7; poly(q, [[w * 0.42, h + 6.1, v], [w * 0.42, h + 6.1, v + d * 0.1], [w * 0.42, h + 3.4 + roll(), v + d * 0.1], [w * 0.42, h + 3.4, v]], CLOTH[Math.floor(roll() * 6)]) }
  }
}
const block2 = (q: Solid, x: number, y: number, z: number, w: number, h: number, d: number, c: T.Color, top: T.Color) => box(q, x - w / 2, y, z - d / 2, w, h, d, c, true, top)

/** A rib: bone, in one bow from the ground up to the spine and down again. */
const rib = (wide: number, high: number): Draw => (q, f) => {
  const n = 16
  const at = (k: number): [number, number] => { const a = Math.PI * (k / n); return [Math.cos(a) * wide * (1 + 0.14 * Math.sin(a * 2) ** 2), Math.sin(a) ** 0.8 * high] }
  const thick = (k: number) => 1.5 + 1.5 * Math.sin((k / n) * Math.PI)
  const cut = (k: number): Corner[] => { const [x, y] = at(k); const [x0, y0] = at(Math.max(0, k - 0.5)); const [x1, y1] = at(Math.min(n, k + 0.5)); const l = Math.hypot(x1 - x0, y1 - y0); const [nx, ny] = [-(y1 - y0) / l, (x1 - x0) / l]; const t = thick(k); return Array.from({ length: 6 }, (_, i): Corner => { const a = (i / 6) * 6.283; return [x + nx * Math.cos(a) * t, y + ny * Math.cos(a) * t, Math.sin(a) * t * 1.35] }) }
  for (let k = 0; k < n; k++) { const [a, b] = [cut(k), cut(k + 1)]; for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; q.triangles([a[i], a[j], b[j], a[i], b[j], b[i]], (k * 7 + i) % 9 ? BONE : paint('#efdfbe')) } q.line(a[1], b[1]); q.line(a[5], b[5]); q.line(a[3], b[3]); if (k % 5 === 2) f.line(...a, a[0]) }
  for (const k of [0, n]) { const [x] = at(k); can(q, x, 0, 0, 4.4, 1.6, SHADE, 9, 2.6) }
}
/** Sand as the wind leaves it: long and easy on one side, and steep on the other, with an edge in between that wanders. */
const dune = (long: number, deep: number, high: number, seed: number): Draw => (q) => {
  const [n, m] = [22, 5]
  const [lit, lee, low] = ['#f3cb86', '#d59a58', '#ecbd74'].map(paint)
  const crest = Array.from({ length: n + 1 }, (_, i): Corner => { const u = i / n; const k = Math.sin(u * Math.PI); return [(u - 0.5) * long, high * k ** 1.1 * (0.8 + 0.2 * Math.sin(u * 9 + seed)), Math.sin(u * 5 + seed) * deep * 0.16 + k * deep * 0.12] })
  const foot = (i: number, e: number): Corner => { const u = i / n; const k = Math.sin(u * Math.PI); return [(u - 0.5) * long * 1.04, -1, e * deep * (e > 0 ? 0.34 : 0.62) * (0.2 + 0.8 * k) + crest[i][2]] }
  const mix = (a: Corner, b: Corner, k: number, bow: number): Corner => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * bow * a[1], a[2] + (b[2] - a[2]) * k]
  for (let i = 0; i < n; i++) {
    const [a, b, e, f] = [crest[i], crest[i + 1], foot(i + 1, 1), foot(i, 1)]
    q.triangles([a, b, e, a, e, f], lee)
    for (let j = 0; j < m; j++) { const p = (c: number, k: number) => mix(crest[c], foot(c, -1), k / m, 0.12); q.triangles([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j), p(i + 1, j + 1), p(i, j + 1)], j > 2 ? low : lit) }
    q.line(a, b)
  }
  for (let j = 1; j < 4; j++) q.line(...Array.from({ length: n - 3 }, (_, i) => mix(crest[i + 2], foot(i + 2, -1), (j + Math.sin(i * 0.9 + j) * 0.2) / 4.4, 0.12)))
}
const palm = (seed: number): Draw => (q, f) => {
  const r = dice(seed)
  const [h, lean, by] = [15 + r() * 9, (r() - 0.5) * 7, r() * 6.283]
  for (let i = 0; i < 6; i++) bar(q, [lean * (i / 6) ** 2, (h * i) / 6, 0], [lean * ((i + 1) / 6) ** 2, (h * (i + 1)) / 6, 0], 1.3 - i * 0.1, i % 2 ? DARK : paint('#8a6248'))
  for (let i = 0; i < 9; i++) { const [a, b] = turned(0, 0, i * 40 + by * 57, [0, 1]); const leaf = (o: number, y: number, k: number): Corner => [lean + a * o - b * k, h + y, b * o + a * k]; const [top, m, tip] = [leaf(0, 0, 0), leaf(5, 1.8, 0), leaf(9.6, -3, 0)]; for (const k of [-1, 1]) q.triangles([top, leaf(5, 1, k * 1.5), m, m, leaf(5, 1, k * 1.5), tip], paint((i + k) % 2 ? '#3f8f6a' : '#5fb07a')); f.line(top, m, tip) }
  for (let i = 0; i < 4; i++) orb(q, lean + Math.cos(i * 1.6) * 0.9, h - 0.8, Math.sin(i * 1.6) * 0.9, 0.6, RUST, 6)
}

export const dunes: Maker = function* (s, { sound }) {
  const roll = s.roll
  const signs: Sign[] = []
  const [ground, bones, west, east, end, far] = Array.from({ length: 6 }, () => new Pile())
  const live = troupe(s.root, 260, { dress: vivid(0.22) })
  yield

  // ---------- the ground ----------
  ground.put((q, f) => {
    q.flat(ring(64, 640).map(([x, z]) => [x, z - 120] as [number, number]), () => 0.03, paint('#eec27c'))
    q.flat([[-26, 40], [26, 40], [30, -214], [-30, -214]], () => 0.1, made('cobbles', '#e2bd8a', { size: 2.5 })); q.flat(ring(48, 46).map(([x, z]) => [x, z + POOL.z] as [number, number]), () => 0.12, made('ashlar', '#efd6a6', { size: 2.5, wear: 1 }))
    for (let i = 0; i < 90; i++) { const [x, z] = [(roll() - 0.5) * 760, 200 - roll() * 560]; if (Math.abs(x) < 34 && z < 40) continue; const l = 8 + roll() * 22; f.line(...Array.from({ length: 7 }, (_, k): Corner => [x + (k * l) / 6, 0.1, z + Math.sin(k * 1.1 + i) * 1.2])) }
    for (let i = 0; i < 34; i++) { const [x, z, r] = [(i % 2 ? -1 : 1) * (32 + roll() * 260), 190 - roll() * 180, 0.6 + roll() * 1.6]; q.add(new T.IcosahedronGeometry(r, 0).scale(1.3, 0.7, 1).translate(x, r * 0.3, z), paint(i % 3 ? '#c98e5c' : '#b97f4c'), 20) }
  })
  yield

  // ---------- whoever lay down here ----------
  for (const { z, wide, high } of RIBS) { bones.put(rib(wide, high), 0, 0, z); for (const k of [-1, 1]) s.wall(k * wide, z, 5.6, 6, 40) }
  bones.put((q, f) => {
    for (let i = 0; i < RIBS.length * 2 - 1; i++) { const [a, b] = [RIBS[Math.floor(i / 2)], RIBS[Math.min(RIBS.length - 1, Math.ceil(i / 2))]]; const [z, y] = [(a.z + b.z) / 2, (a.high + b.high) / 2 + 1]; q.add(new T.CylinderGeometry(4, 4.4, 7.6, 9).rotateX(Math.PI / 2).translate(0, y, z), BONE, 30); poly(q, [[0, y + 3, z - 2.6], [0, y + 3, z + 2.6], [0, y + 13, z + 0.4], [0, y + 12, z - 2]], paint('#efdfbe')); for (const k of [-1, 1]) q.add(new T.ConeGeometry(1.4, 7, 6).rotateZ(-k * 1.3).translate(k * 6, y + 1, z), BONE, 30); f.line([-3, y + 3, z - 3], [3, y + 3, z - 3]) }
    // its head is by the road, and looks at who comes in
    const [x, z] = [-68, 6]
    q.add(new T.SphereGeometry(21, 16, 10, 0, 6.283, 0, 1.75).scale(1.05, 1, 1.25).translate(x, 3, z), BONE, 34)
    q.add(new T.CylinderGeometry(9, 14, 30, 10, 1).rotateX(Math.PI / 2 - 0.12).scale(1, 0.72, 1).translate(x + 1, 8.6, z + 30), BONE, 30)
    for (const k of [-1, 1]) { q.add(new T.SphereGeometry(5.6, 14, 9).scale(0.7, 1, 1).translate(x + k * 17.4, 12, z + 9), PIT, 60); q.add(new T.SphereGeometry(1.5, 9, 6).translate(x + k * 21, 12.4, z + 10), GOLD, 60); q.add(new T.SphereGeometry(1.4, 8, 5).scale(1, 0.7, 1).translate(x + 1 + k * 4.4, 13.4, z + 43), PIT, 60); for (let i = 0; i < 6; i++) q.add(new T.ConeGeometry(1.3, 5.4, 6).rotateX(Math.PI).translate(x + 1 + k * (9.4 + i * 0.4), 2.4, z + 42 - i * 4.4), CREAM, 30); let p: Corner = [x + k * 13, 19, z - 9]; for (let i = 1; i < 7; i++) { const r: Corner = [x + k * (13 + i * 5 - i * i * 0.2), 19 + i * 6 - i * i * 0.25, z - 9 - i * i * 0.8]; bar(q, p, r, 6 - i * 0.8, i % 2 ? paint('#d8b98a') : paint('#c9a274')); p = r } }
  })
  s.walls.push({ x: -68, z: 6, w: 42, d: 50, turn: 0, high: 24 }, { x: -67, z: 38, w: 24, d: 26, turn: 0, high: 14 })
  s.act(-42, 8, 9, 'E: knock on it', () => { sound.tock(0.4); say(pick(['It sounds like a church with nobody in it', 'Somebody inside says: “Occupied”', 'Nothing. Then, from the far end of the street, a knock'])) })
  signs.push({ text: 'ROOMS TO LET', high: 2, ink: '#5b4030', under: '#fff0d2', at: [-46, 21, 6], turn: Math.PI / 2, hand: true })
  yield
  // sails from one rib to the next, and what the wind did with them
  RIBS.slice(1).forEach((b, i) => {
    const a = RIBS[i]
    bones.put((q) => {
      for (const k of i % 3 === 1 ? [-1] : i % 3 === 2 ? [1] : [-1, 1]) {
        const [c, d] = [CLOTH[(i * 2 + (k > 0 ? 1 : 0)) % 6], CREAM]
        const n = 8
        const p = (u: number, v: number): Corner => { const r = i % 2 ? 0.5 + 0.36 * u : 0.44 + 0.4 * u; const [w, h] = [a.wide + (b.wide - a.wide) * v, a.high + (b.high - a.high) * v]; const t = Math.acos(Math.min(0.97, r)); return [k * r * w, Math.sin(t) ** 0.8 * h * 0.8 - 6 - Math.sin(v * Math.PI) * 4.4, a.z + (b.z - a.z) * v] }
        for (let j = 0; j < n; j++) for (let m = 0; m < 4; m++) { const [u, w] = [j / n, (j + 1) / n]; const [g, h] = [m / 4, (m + 1) / 4]; q.triangles([p(u, g), p(w, g), p(w, h), p(u, g), p(w, h), p(u, h)], j % 2 ? d : c) }
        for (const v of [0, 1]) q.line(...Array.from({ length: n + 1 }, (_, j) => p(j / n, v))); for (const u of [0, 1]) q.line(...Array.from({ length: 5 }, (_, m) => p(u, m / 4)))
      }
      // and lamps on a line, for when both suns are down. That is in March
      const y = Math.min(a.high, b.high) * 0.42
      const l = (u: number): Corner => [(u - 0.5) * (a.wide + b.wide) * 0.92, y - Math.sin(u * Math.PI) * 6, (a.z + b.z) / 2]
      q.line(...Array.from({ length: 15 }, (_, j) => l(j / 14))); for (let j = 1; j < 14; j += 2) { const [x, w, z] = l(j / 14); can(q, x, w - 2.2, z, 0.7, 1.5, [GOLD, RED, TEAL][(j + i) % 3], 7, 1); can(q, x, w - 0.7, z, 0.9, 0.4, DARK, 7, 0.2) }
    })
  })
  yield

  // ---------- the market, between them ----------
  const stall = (i: number): Draw => (q, f) => {
    const [c, d] = [CLOTH[i % 6], CLOTH[(i + 1) % 6]]
    box(q, -5.4, 0, -1.6, 10.8, 3, 3.2, paint('#a8683a'), true, CLAY); for (let k = 0; k < 5; k++) f.line([-5 + k * 2.4, 0.1, 1.64], [-5 + k * 2.4, 2.9, 1.64])
    poly(q, [[-5.5, 3.1, 1.7], [5.5, 3.1, 1.7], [5.5, 1.6, 1.8], [3.6, 1, 1.8], [1.8, 1.6, 1.8], [0, 1, 1.8], [-1.8, 1.6, 1.8], [-3.6, 1, 1.8], [-5.5, 1.6, 1.8]], c)
    for (const x of [-5.6, 5.6]) { bar(q, [x, 0, -6], [x, 11, -6], 0.4, DARK); bar(q, [x, 0, 2], [x, 9.4, 2], 0.4, DARK) }
    const p = (u: number, v: number): Corner => [-6.4 + u * 12.8, 11.2 - v * 1.6 - Math.sin(u * Math.PI) * 1.4, -6.6 + v * 11]; for (let k = 0; k < 6; k++) for (const [g, h] of [[0, 0.5], [0.5, 1]]) q.triangles([p(k / 6, g), p((k + 1) / 6, g), p((k + 1) / 6, h), p(k / 6, g), p((k + 1) / 6, h), p(k / 6, h)], k % 2 ? CREAM : c); for (const v of [0, 1]) q.line(...Array.from({ length: 7 }, (_, k) => p(k / 6, v))); for (const u of [0, 1]) q.line(p(u, 0), p(u, 1))
    for (let k = 0; k < 6; k++) { const x = -4.4 + k * 1.76; const w = i % 6; if (w === 0) { q.add(new T.ConeGeometry(0.8, 1.7, 9).translate(x, 3.8, 0), [RED, GOLD, paint('#8a5a34'), TEAL][k % 4], 40); can(q, x, 2.95, 0, 1, 0.3, DARK, 9) } else if (w === 1) { can(q, x, 3, 0, 0.7, 1.4, k % 2 ? RUST : BLUE, 10, 0.5); can(q, x, 4.4, 0, 0.36, 0.7, k % 2 ? RUST : BLUE, 9, 0.6) } else if (w === 2) { q.add(new T.CylinderGeometry(0.55, 0.55, 2.8, 9).rotateX(Math.PI / 2).translate(x, 3.55 + (k % 2) * 0.1, 0), CLOTH[k], 40); q.add(new T.CylinderGeometry(0.5, 0.5, 2.6, 9).rotateX(Math.PI / 2).translate(x + 0.88, 4.4, 0), CLOTH[(k + 2) % 6], 40) } else if (w === 3) { for (let m = 0; m < 4; m++) orb(q, x + (m % 2) * 0.7 - 0.35, 3.5 + (m > 2 ? 0.6 : 0), Math.floor(m / 2) * 0.7 - 0.3, 0.46, [GOLD, paint('#e8784a'), paint('#8fbf5a')][k % 3], 6) } else if (w === 4) { bar(q, [x, 8.8, 1.4], [x, 7.4, 1.4], 0.1, DARK); q.add(new T.OctahedronGeometry(0.8, 0).scale(0.8, 1.2, 0.8).translate(x, 6.6, 1.4), CLOTH[k], 10); can(q, x, 3, 0, 0.6, 0.8, METAL, 8) } else { q.add(new T.ConeGeometry(1.4, 0.9, 10).translate(x, 6 + (k % 2) * 1.6, -3), CLOTH[k], 30); bar(q, [x, 3, -3], [x, 6 + (k % 2) * 1.6, -3], 0.14, DARK) } }
    for (let k = 0; k < 3; k++) { const x = -4 + k * 4; poly(q, [[x - 1.6, 10, -6.1], [x + 1.6, 10, -6.1], [x + 1.6, 3, -6.1], [x - 1.6, 3, -6.1]], k % 2 ? d : c); poly(q, [[x - 1, 8.8, -6], [x + 1, 8.8, -6], [x, 6.5, -6]], CREAM, false); poly(q, [[x - 1, 4.2, -6], [x + 1, 4.2, -6], [x, 6.5, -6]], GOLD, false) }
  }
  const sells: [title: string, who: string, shape: Shape, lines: string[], hint: string, cost: number, what: () => void][] = [
    ['PARASOLS, IN PAIRS', 'Sef, with the parasols', 'mushroom', ['One for each sun. I also sell singles, to people with one shadow', 'You burn on both sides here. It is efficient'], 'E: buy two parasols, $6', 6, () => say('You hold one in each hand, and can’t open the door to anything')],
    ['POTS, MOSTLY WHOLE', 'Old Bern', 'boulder', ['Two suns, and still nobody will do my roof', 'I sell parasols in pairs? No, that is Sef. I sell pots'], 'E: tap on a pot, $1', 1, () => { sound.tock(1); say(pick(['It rings like a bell. Somebody in it says: “Yes?”', 'It is the good one. She puts it back under the counter', 'It breaks. You both look at the sky for a while'])) }],
    ['RUGS (THEY STAY DOWN)', 'Miss Ora', 'fur', ['I iron my shirt by leaving it outside', 'The flying kind? We had those. We don’t have them any more. That is how it works'], 'E: sit down on a rug, $2', 2, () => say(pick(['It is lovely. You are three inches further north when you get up', 'It purrs. You had not expected that', 'You own a corner of it now, she says']))],
    ['WATER, YESTERDAY’S', 'Dunkel', 'jelly', ['Today’s is for tomorrow', 'My cousin sailed the whole flat in a bathtub. Good tub, too'], 'E: a glass of it, $2', 2, () => { sound.pour(); s.hurry(8); say('It tastes of a tin roof. You feel as if you could run to the next well') }],
  ]
  RIBS.slice(0, -1).forEach((r, i) => {
    for (const k of [-1, 1]) {
      const n = i * 2 + (k > 0 ? 1 : 0)
      const [x, z, turn] = [k * 24, r.z - 10, (-k * Math.PI) / 2]
      ;(k < 0 ? west : east).put(stall(n), x, 0.1, z, turn)
      s.wall(x, z, 10.8, 3.2, 3.4, deg(turn)); s.wall(x + k * 6.1, z, 11, 0.4, 11, deg(turn))
      const own = n % 4 === 1 ? sells[Math.floor(n / 4)] : undefined
      if (!own) continue
      signs.push({ text: own[0], high: 1.5, ink: '#fff0d2', under: '#5b4030', at: [x - k * 3.9, 11, z], turn, most: 12, both: true })
      s.someone(own[1], own[2], ['#d9a066', '#c98b6a', '#e8b48e', '#8fd0d8'][Math.floor(n / 4)], '#7a5a3a', x + k * 3.6, z, 0, own[3], turn + Math.PI)
      s.act(x - k * 4.6, z, 6, own[4], buy(own[5], () => { sound.click(); own[6]() }))
    }
  })
  yield
  // what was put down in the street, by people who meant to come back for it
  for (let i = 0; i < 16; i++) { const [x, z] = [(i % 2 ? 1 : -1) * (14 + roll() * 3), -36 - i * 10.4 - 4.4]; const o = i % 4; west.put((q, f) => { if (o === 0) { for (const [a, b, r] of [[0, 0, 1.2], [2.2, 0.6, 0.9], [0.8, 2, 0.7]]) { can(q, a, 0, b, r * 0.7, r * 1.4, RUST, 10, r); can(q, a, r * 1.4, b, r, r * 0.8, RUST, 10, r * 0.5); can(q, a, r * 2.2, b, r * 0.5, 0.4, CLAY, 10, r * 0.7) } } else if (o === 1) { box(q, -1.6, 0, -1.2, 3.2, 2.2, 2.4, paint('#a8683a')); box(q, -1.2, 2.2, -1, 2.2, 1.6, 2, paint('#c98a5a')); f.line([-1.6, 1.1, 1.24], [1.6, 1.1, 1.24]) } else if (o === 2) { for (let k = 0; k < 4; k++) { const [a, b] = turned(0, 0, k * 90, [0, 1.2]); q.add(new T.SphereGeometry(1.1, 9, 6).scale(1, 0.8, 1).translate(a, 0.8, b), k % 2 ? CLAY : SHADE, 60) } q.add(new T.SphereGeometry(1.1, 9, 6).scale(1, 0.8, 1).translate(0, 2, 0), CLAY, 60) } else { const c = CLOTH[i % 6]; q.flat([[-3.4, -2.2], [3.4, -2.2], [3.4, 2.2], [-3.4, 2.2]], () => 0.1, c); q.flat([[-2.6, -1.5], [2.6, -1.5], [2.6, 1.5], [-2.6, 1.5]], () => 0.13, CREAM); q.flat([[-1.6, 0], [0, -1.2], [1.6, 0], [0, 1.2]], () => 0.16, c); for (const [a, b] of [[-2, 0], [2, 0.4]]) q.add(new T.SphereGeometry(0.9, 9, 6).scale(1, 0.5, 1).translate(a, 0.5, b), CLOTH[(i + 2) % 6], 60) } }, x, 0.12, z, roll() * 0.6); if (o !== 3) s.wall(x, z, 3.4, 3, 3) }
  yield

  // ---------- the town, up both sides ----------
  const colors = [CLAY, ROSE, paint('#f3cf9a'), paint('#dfa07a'), paint('#fbeccb')]
  const roofs: { x0: number; x1: number; z0: number; z1: number; y: number }[] = []
  const home = (p: Pile, x: number, z: number, o: Clay, turn: number, base = 0) => {
    if (base) p.put((q) => block(q, o.w + 3, o.d + 3, 0, base, paint('#d9a870'), SHADE, 0.03), x, 0, z, turn)
    p.put(clay(o), x, base, z, turn)
    s.wall(x, z, o.w, o.d, base + o.h - (o.h === ROOF ? 2.4 : 0.3), deg(turn))
  }
  yield
  // the first row looks onto the market. Its roofs on the left are a street of their own
  const ROOF = 17
  let z = -20
  for (let i = 0; i < 9; i++) {
    const w = 18 + ((i * 5) % 4) * 1.6
    for (const k of [-1, 1]) {
      const h = k < 0 ? ROOF : 15 + ((i * 7) % 5) * 5
      const x = k * 74
      home(k < 0 ? west : east, x, z - w / 2, { w: w - 1, d: 20, h, seed: i * 3 + (k > 0 ? 50 : 7), color: colors[(i + (k > 0 ? 2 : 0)) % 5], top: k < 0 ? 'flat' : (['room', 'dome', 'flat', 'wind'] as const)[i % 4] }, (-k * Math.PI) / 2)
      if (k < 0) roofs.push({ x0: x - 9.8, x1: x + 9.8, z0: z - w, z1: z, y: ROOF })
    }
    if (i) { // from one roof to the next, over a plank or two
      west.put((q) => { for (let j = 0; j < 4; j++) box(q, -82 + j * 1.5, ROOF + 1.62, z - 2.4, 1.4, 0.3, 4.8, paint(j % 2 ? '#a8683a' : '#c98a5a')) }, 0, 0, 0)
      roofs.push({ x0: -82, x1: -76, z0: z - 2.4, z1: z + 2.4, y: ROOF + 1.92 })
    }
    z -= w
  }
  const LAST = z
  s.decks.push((x, z_) => { const out: number[] = []; for (const r of roofs) if (x > r.x0 && x < r.x1 && z_ > r.z0 && z_ < r.z1) out.push(r.y); return out })
  yield
  // up at one end, and down at the other
  for (const [z0, k] of [[-19.4, 1], [LAST - 0.4, -1]] as const) {
    const l = 26
    west.put((q, f) => { const n = 17; for (let i = 0; i < n; i++) { const y = ROOF * (1 - i / n); const v = z0 + k * ((i * l) / n); box(q, -78, 0, k > 0 ? v : v - l / n, 7, y, l / n, i % 2 ? CLAY : paint('#e6cc9c'), false); f.line([-78, y, v], [-71, y, v]) } for (const x of [-78.8, -71]) { poly(q, [[x, 0, z0], [x, ROOF + 2.6, z0], [x, 2.4, z0 + k * l], [x, 0, z0 + k * l]], ROSE); poly(q, [[x + 0.8, 0, z0], [x + 0.8, ROOF + 2.6, z0], [x + 0.8, 2.4, z0 + k * l], [x + 0.8, 0, z0 + k * l]], ROSE); poly(q, [[x, ROOF + 2.6, z0], [x + 0.8, ROOF + 2.6, z0], [x + 0.8, 2.4, z0 + k * l], [x, 2.4, z0 + k * l]], CREAM) } })
    west.put((q) => { for (let j = 0; j < 4; j++) box(q, -78 + j * 1.75, ROOF + 1.62, z0 - k * 1.4 - 1.2, 1.6, 0.3, 2.4, paint(j % 2 ? '#a8683a' : '#c98a5a')) })
    roofs.push({ x0: -78, x1: -71, z0: Math.min(z0 + k * 0.4, z0 - k * 2.6), z1: Math.max(z0 + k * 0.4, z0 - k * 2.6), y: ROOF + 1.92 })
    s.floors.push({ x: -74.5, z: z0 + (k * l) / 2, w: 7, d: l + 0.6, turn: 0, y: ROOF / 2, slope: (-k * ROOF) / l })
    for (const x of [-78.4, -70.6]) for (let i = 0; i < 5; i++) s.wall(x, z0 + k * ((i + 0.5) * l) / 5, 0.8, l / 5, ROOF * (1 - i / 5) + 2.4)
  }
  // rails on the roofs, low enough to sit on, and shade over two of them
  for (const [x, w, d, zz] of [[-64.6, 0.8, -LAST - 21, (LAST - 20) / 2], [-83.6, 0.8, -LAST - 21, (LAST - 20) / 2]]) s.walls.push({ x, z: zz, w, d, turn: 0, low: ROOF - 1, high: ROOF + 3 })
  for (const [i, c] of [[1, RED], [4, TEAL], [7, GOLD]] as const) { const r = roofs[i ? i * 2 - 1 : 0]; const m = (r.z0 + r.z1) / 2; west.put((q) => { for (const a of [-1, 1]) for (const b of [-1, 1]) bar(q, [a * 7, 0, b * 6], [a * 7, 9 + a, b * 6], 0.4, DARK); for (let j = 0; j < 6; j++) { const [u, v] = [-8 + j * 2.67, -8 + (j + 1) * 2.67]; poly(q, [[u, 9 + u / 7, -7], [v, 9 + v / 7, -7], [v, 8.2 + v / 7, 0], [u, 8.2 + u / 7, 0]], j % 2 ? c : CREAM, false); poly(q, [[u, 8.2 + u / 7, 0], [v, 8.2 + v / 7, 0], [v, 9 + v / 7, 7], [u, 9 + u / 7, 7]], j % 2 ? c : CREAM, false) } q.line([-8, 7.9, -7], [8, 10.1, -7]); q.line([-8, 7.9, 7], [8, 10.1, 7]); for (const [a, b] of [[-4, -2], [-4, 2.4]]) q.add(new T.SphereGeometry(1.2, 10, 6).scale(1, 0.5, 1).translate(a, 0.6, b), c, 60); can(q, -1, 0, 0, 1.6, 1.2, DARK, 12); can(q, -1, 1.2, 0, 0.5, 0.9, METAL, 9, 0.3) }, -74, ROOF, m) }
  s.act(-68, roofs[1 + 6].z0 + 8, 6, 'E: look at the horizon', () => say(pick(['Sand. Then more of it. Then, very small, somebody waving', 'The big sun is over the salt flat, and the little one is over the big one', 'From here one sees that the street has a spine'])), ROOF)
  s.act(-74, LAST + 10, 6, 'E: play the wind', () => { ;[2, 5, 7, 9, 7].forEach((n, i) => s.later(i * 0.3, () => sound.beep(n % 2 === 1))); say('The jars on the wall hum, each its own note. Down in the street somebody hums the next one') }, ROOF)
  west.put((q) => { for (let i = 0; i < 5; i++) { can(q, -80 + i * 2.6, ROOF, LAST + 3, 0.9, 2 + i * 0.5, i % 2 ? RUST : TEAL, 10, 0.6); can(q, -80 + i * 2.6, ROOF + 2 + i * 0.5, LAST + 3, 0.4, 0.6, CREAM, 9, 0.7) } })
  yield
  // the rows behind it stand on ground that was built up, each higher than the last
  for (let row = 1; row < 5; row++) for (let i = 0; i < 10; i++) for (const k of [-1, 1]) {
    const [w, d] = [17 + ((i * 3 + row) % 4) * 2, 18 + ((i + row) % 3) * 3]
    const [x, zz] = [k * (78 + row * 27 + ((i * 7) % 5)), -6 - i * 24 + (row % 2) * 9]
    const h = 13 + ((i * 5 + row * 3) % 6) * 4
    const p = k < 0 ? west : east
    const o: Clay = { w, d, h, seed: i * 11 + row * 5 + (k > 0 ? 3 : 0), color: colors[(i * 2 + row + (k > 0 ? 1 : 0)) % 5], top: (['dome', 'room', 'wind', 'flat', 'dome', 'wind'] as const)[(i * 5 + row * 2 + (k > 0 ? 3 : 0)) % 6], door: false, rich: row < 2 }
    home(p, x, zz, o, (-k * Math.PI) / 2 + ((i * 7) % 3 - 1) * 0.06, row * 11 - 4)
  }
  // one of them never stopped going up
  for (const [x, zz, h, c] of [[-150, -262, 128, ROSE], [168, -232, 104, CLAY], [-196, -120, 92, CLAY], [140, -300, 84, ROSE]] as const) { far.put((q, f) => { let [y, r] = [0, 13]; for (let i = 0; i < 4; i++) { const s_ = h * [0.4, 0.28, 0.2, 0.12][i]; can(q, 0, y, 0, r, s_, made('plaster', `#${c.getHexString()}`, { size: 3, wear: 1 }), 12, r * 0.86); can(q, 0, y + s_, 0, r * 1.16, 2.4, CREAM, 12); for (let j = 0; j < Math.floor(s_ / 11); j++) for (let m = 0; m < 6; m++) { const a = (m / 6) * 6.283 + j; const rr = r * (1 - (0.14 * (j * 11 + 6)) / s_) + 0.1; q.add(new T.CircleGeometry(1.3, 8).scale(0.8, 1.5, 1).translate(0, y + j * 11 + 6, rr).rotateY(a), (m + j) % 4 ? PIT : GOLD, 90) } f.line([-r, y, r * 0.2], [-r * 0.9, y + s_, r * 0.2]); y += s_ + 2.4; r *= 0.76 } q.add(new T.SphereGeometry(r * 1.3, 14, 8).scale(1, 1.15, 1).translate(0, y + r * 0.9, 0), TEAL, 40); can(q, 0, y + r * 2.2, 0, 0.6, 7, GOLD, 8, 0.1) }, x, 0, zz); s.wall(x, zz, 26, 26, h) }
  yield

  // ---------- water ----------
  end.put((q, f) => {
    const { r } = POOL
    q.add(new T.CylinderGeometry(r + 2, r + 2.4, 1.8, 36, 1, true).translate(0, 0.9, 0), RUST, 40); q.add(new T.RingGeometry(r, r + 2, 36).rotateX(-Math.PI / 2).translate(0, 1.8, 0), CLAY, 30); q.flat(ring(36, r + 0.1), () => 1.2, paint('#3fb8b4')); q.flat(ring(28, r * 0.62).map(([x, z_]) => [x + 2, z_ - 1] as [number, number]), () => 1.24, paint('#5fd0c4'))
    for (const k of [5, 9, 13]) { const p = ring(26, k).map(([x, z_]): Corner => [x, 1.3, z_]); f.line(...p.slice(0, 17)) }
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; const [x, z_] = [Math.cos(a) * (r + 1), Math.sin(a) * (r + 1)]; box(q, x - 0.7, 1.8, z_ - 0.7, 1.4, 0.4, 1.4, i % 2 ? TEAL : CREAM, false) }
    for (let i = 0; i < 9; i++) { const a = i * 2.4; const d = 4 + (i % 4) * 3; const p = ring(9, 1.4).map(([x, z_]): Corner => [Math.cos(a) * d + x, 1.32, Math.sin(a) * d + z_]); poly(q, p, paint('#5fb07a')); if (i % 3 === 0) orb(q, Math.cos(a) * d, 1.8, Math.sin(a) * d, 0.6, paint('#ff9ab8'), 7) }
  }, 0, 0.1, POOL.z)
  s.pushes.push((x, zz, y, wide) => { const [a, b] = [x, zz - POOL.z]; const d = Math.hypot(a, b); const r = POOL.r + 2.3 + wide; return y < 1.7 && d < r ? [(a / (d || 1)) * r, POOL.z + (b / (d || 1)) * r] : [x, zz] })
  for (let i = 0; i < 11; i++) { const a = 0.5 + i * 0.6; if (Math.abs(Math.sin(a)) < 0.3) continue; const [x, zz] = [Math.sin(a) * 27, POOL.z + Math.cos(a) * 24]; end.put(palm(i + 5), x, 0, zz, a); end.put((q) => can(q, 0, 0, 0, 2.6, 1, CLAY, 12), x, 0.1, zz); s.wall(x, zz, 4.4, 4.4, 12) }
  s.act(0, POOL.z + POOL.r + 5, 6, 'E: put your feet in', () => { sound.pour(); say(pick(['It is cold all the way up to the ears', 'Something small counts your toes, and comes back to check', 'It is the best thing that has happened to you on this moon'])) })
  yield

  // ---------- the tea house ----------
  const [W, D, TZ] = [TEA.w, TEA.d, TEA.z]
  end.put((q, f) => {
    const wall = made('plaster', '#f0dcb2', { size: 3, wear: 1 })
    q.prism(rect(-W / 2, -D / 2, W, D), 0.05, 0.4, made('checker', '#d98a5a', { size: 3 }), SHADE)
    box(q, -W / 2, 0.4, -D / 2, W, 22, 1.6, wall, true, CREAM); for (const x of [-W / 2, W / 2 - 1.6]) box(q, x, 0.4, -D / 2, 1.6, 22, D, wall, true, CREAM)
    // an arcade in front, each arch with its own pair of columns
    const n = 7; const step = W / n
    for (let i = 0; i <= n; i++) { const x = -W / 2 + i * step; can(q, x, 0.4, D / 2 - 1.4, 1.5, 1.2, RUST, 10); can(q, x, 1.6, D / 2 - 1.4, 0.9, 9.4, CREAM, 10); can(q, x, 11, D / 2 - 1.4, 0.9, 1.4, GOLD, 10, 1.8) }
    for (let i = 0; i < n; i++) { const m = -W / 2 + (i + 0.5) * step; const r = step / 2 - 1; const p = (k: number, rr = r): Corner => { const a = (k / 10) * Math.PI; return [m + Math.cos(a) * rr, 12.4 + Math.sin(a) * rr * 1.1, D / 2 - 0.6] }; for (let k = 0; k < 10; k++) { const [a, b] = [p(k), p(k + 1)]; q.triangles([a, b, [b[0], 22.4, b[2]], a, [b[0], 22.4, b[2]], [a[0], 22.4, a[2]]], wall); q.triangles([p(k), p(k + 1), [p(k + 1)[0], p(k + 1)[1], D / 2 - 2.4], p(k), [p(k + 1)[0], p(k + 1)[1], D / 2 - 2.4], [p(k)[0], p(k)[1], D / 2 - 2.4]], RUST) } q.line(...Array.from({ length: 11 }, (_, k) => p(k))); f.line(...Array.from({ length: 11 }, (_, k): Corner => { const c = p(k, r + 0.8); return [c[0], c[1], c[2] + 0.05] })); q.triangles([[m - step / 2, 12.4, D / 2 - 0.6], p(10), [p(10)[0], 22.4, D / 2 - 0.6], [m - step / 2, 12.4, D / 2 - 0.6], [p(10)[0], 22.4, D / 2 - 0.6], [m - step / 2, 22.4, D / 2 - 0.6]], wall); q.triangles([[m + step / 2, 12.4, D / 2 - 0.6], p(0), [p(0)[0], 22.4, D / 2 - 0.6], [m + step / 2, 12.4, D / 2 - 0.6], [p(0)[0], 22.4, D / 2 - 0.6], [m + step / 2, 22.4, D / 2 - 0.6]], wall) }
    box(q, -W / 2 - 0.8, 22.4, -D / 2 - 0.8, W + 1.6, 1.8, D + 1.6, CREAM, true, SHADE)
    for (let x = -W / 2 + 1; x < W / 2; x += 4) box(q, x, 24.2, D / 2 - 0.4, 2, 1.8, 1.2, CREAM)
    // upstairs, and what is on top of that
    block2(q, 0, 24.2, -4, W * 0.62, 17, D * 0.66, wall, CREAM); for (let i = 0; i < 7; i++) arch(q, -21 + i * 7, 26, -4 + D * 0.33 + 0.06, 4, 10, i % 2 ? GOLD : PIT, CREAM)
    box(q, -W * 0.33, 41.2, -4 - D * 0.35, W * 0.66, 1.6, D * 0.7, CREAM)
    can(q, 0, 42.8, -4, 13, 5, wall, 24); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; q.add(new T.CircleGeometry(1.2, 10).scale(0.8, 1.4, 1).translate(0, 45.4, 13.1).rotateY(a).translate(0, 0, -4), GOLD, 90) } q.add(new T.SphereGeometry(13.4, 28, 12, 0, 6.283, 0, 1.57).scale(1, 1.12, 1).translate(0, 47.8, -4), TEAL, 40); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; q.line(...Array.from({ length: 9 }, (_, k): Corner => { const t = (k / 8) * 1.5; return [Math.sin(a) * Math.cos(t) * 13.5, 47.8 + Math.sin(t) * 15.1, -4 + Math.cos(a) * Math.cos(t) * 13.5] })) } can(q, 0, 62.4, -4, 1, 1.6, GOLD, 10, 1.6); orb(q, 0, 65.4, -4, 1.7, GOLD, 12); q.add(new T.TorusGeometry(2.4, 0.4, 6, 18, 4.4).rotateZ(-2.2).translate(0, 69, -4), GOLD, 60)
    for (const k of [-1, 1]) { block2(q, k * W * 0.42, 24.2, -6, 10, 30, 10, paint('#e9b48e'), CREAM); for (let i = 0; i < 3; i++) for (const zz of [-0.94]) poly(q, [[k * W * 0.42 - 3.4 + i * 2.6, 40, zz], [k * W * 0.42 - 1.8 + i * 2.6, 40, zz], [k * W * 0.42 - 1.8 + i * 2.6, 52, zz], [k * W * 0.42 - 3.4 + i * 2.6, 52, zz]], PIT, false); can(q, k * W * 0.42, 54.2, -6, 5, 1.4, CREAM, 4) }
    // a teapot over the door that pours all day, and never gets anywhere
    q.add(new T.SphereGeometry(4.2, 18, 10).scale(1.15, 0.9, 1).translate(-30, 32, D / 2 - 5), RED, 60); can(q, -30, 35.4, D / 2 - 5, 2, 0.8, GOLD, 14, 1); orb(q, -30, 36.8, D / 2 - 5, 0.7, GOLD, 8); q.add(new T.TorusGeometry(2.6, 0.5, 6, 14).translate(-35, 32.4, D / 2 - 5), RED, 60); bar(q, [-26, 31, D / 2 - 5], [-21.6, 35, D / 2 - 5], 1.3, RED); bar(q, [-30, 24, D / 2 - 5], [-30, 29, D / 2 - 5], 0.8, DARK); q.add(new T.CylinderGeometry(2, 1.4, 2.2, 14, 1, true).translate(-19.4, 26.8, D / 2 - 5), CREAM, 60)
    // inside: a long counter, stools, low tables, and somewhere to play
    box(q, -22, 0.4, -8, 40, 3.6, 2.6, DARK, true, CLAY); box(q, -22.3, 4, -8.3, 40.6, 0.4, 3.2, CREAM); for (let i = 0; i < 12; i++) { const x = -21 + i * 3.4; if (i % 3) { can(q, x, 4.4, -6.8, 0.36, 0.8, [TEAL, GOLD, RED][i % 3], 8, 0.46) } else { q.add(new T.SphereGeometry(0.9, 10, 7).translate(x, 5.3, -7), METAL, 60); bar(q, [x + 0.8, 5.2, -7], [x + 1.8, 6, -7], 0.26, METAL) } }
    for (let j = 0; j < 3; j++) { box(q, -24, 6 + j * 3.4, -D / 2 + 1.6, 44, 0.4, 2, DARK); for (let i = 0; i < 20; i++) can(q, -23 + i * 2.2, 6.4 + j * 3.4, -D / 2 + 2.6, 0.7, 1.2 + ((i * 3 + j) % 3) * 0.4, CLOTH[(i * 5 + j) % 6], 8, 0.5) }
    for (let i = 0; i < 8; i++) { const x = -20 + i * 5; can(q, x, 0.4, -3.6, 0.3, 2.2, METAL, 8); can(q, x, 2.6, -3.6, 1, 0.5, RED, 12) }
    for (const [x, zz] of [[-34, 2], [-34, 12], [-16, 9], [-2, 11], [12, 9]]) { can(q, x, 0.4, zz, 2.4, 1.6, DARK, 14); can(q, x, 2, zz, 2.6, 0.2, CREAM, 16); orb(q, x + 0.4, 2.8, zz, 0.6, METAL, 8); for (let i = 0; i < 4; i++) { const [a, b] = turned(x, zz, i * 90 + 40, [0, 3.8]); q.add(new T.SphereGeometry(1.2, 10, 6).scale(1, 0.45, 1).translate(a, 0.9, b), CLOTH[(i + Math.round(x + 40)) % 6], 60) } }
    box(q, 24, 0.4, -14, 18, 1.4, 16, DARK, true, RED); for (const x of [25, 41]) { bar(q, [x, 1.8, -13], [x, 12, -13], 0.3, DARK) } for (let i = 0; i < 6; i++) poly(q, [[24.6 + i * 2.8, 13, -13.2], [27.4 + i * 2.8, 13, -13.2], [27 + i * 2.8, 2, -13.4], [25 + i * 2.8, 2, -13.4]], i % 2 ? GOLD : RED)
    for (let i = 0; i < 7; i++) { const x = -36 + i * 12; q.line([x, 22, 4], [x, 17.5, 4]); q.add(new T.OctahedronGeometry(1.5, 0).scale(0.8, 1.2, 0.8).translate(x, 16, 4), [GOLD, TEAL, RED][i % 3], 10) }
  }, 0, 0.05, TZ)
  s.floors.push({ x: 0, z: TZ, w: W, d: D, turn: 0, y: 0.45 }); s.floors.push({ x: 33, z: TZ - 6, w: 18, d: 16, turn: 0, y: 1.85 })
  s.wall(0, TZ - D / 2 + 0.8, W, 1.6, 40); for (const x of [-W / 2 + 0.8, W / 2 - 0.8]) s.wall(x, TZ, 1.6, D, 40); s.wall(-2, TZ - 6.7, 40, 2.8, 4.4)
  for (let i = 1; i < 7; i++) s.wall(-W / 2 + (i * W) / 7, TZ + D / 2 - 1.4, 2.6, 2.6, 12)
  for (const [x, zz] of [[-34, 2], [-34, 12], [-16, 9], [-2, 11], [12, 9]]) s.wall(x, TZ + zz, 4.6, 4.6, 2)
  signs.push({ text: 'TEA, BOTH SUNS UP', high: 5, ink: '#fff0d2', under: '#5b4030', at: [10, 29.4, TZ + D / 2 + 0.2], most: 52 })
  end.put((q) => { for (const x of [-10, 30]) bar(q, [x, 24, D / 2], [x, 27, D / 2], 0.5, DARK) }, 0, 0.05, TZ)
  for (const [x, c] of [[-26, '#ffc88a'], [22, '#ffb87a']] as const) s.lamp(x, 15, TZ - 2, c, 60, 1.4)
  s.act(-2, TZ - 2.6, 9, 'E: order a pot of whatever is hot, $3', buy(3, () => { sound.pour(); s.hurry(8); say(pick(['It tastes of smoke and oranges. You have a shadow on either side, and both of them have a cup too', 'The first cup is for the big sun, the second is for the small one. The third is yours', 'You are told not to stir it against the wind'])) }))
  const keeper = s.someone('Marrow, who pours', 'stilt', '#c98b6a', '#5b4030', -2, TZ - 11.4, 0, ['We close when both suns are down. That is in March', 'Sugar is two dollars. The spoon is a loan'], Math.PI)
  keeper.alien.root.position.y = 0.45
  const band = [0, 1, 2].map((i) => { const f = s.someone('The band', 'squid', ['#e8d9b0', '#d8c4e8', '#c4e8d8'][i], '#b8432f', 28 + i * 4.6, TZ - 6 - (i % 2) * 2.4, 0, ['This one is called “The Same One Again”', 'We take requests. We do not play them'], Math.PI); f.alien.root.position.y = 1.85; return f })
  s.turns.push((_, t) => band.forEach((f, i) => { f.alien.root.position.y = 1.85 + Math.abs(Math.sin(t * 4.2 + i)) * 0.4; f.alien.root.rotation.z = Math.sin(t * 4.2 + i) * 0.12 }))
  s.act(33, TZ + 4, 7, 'E: ask for another song', () => { ;[0, 2, 4, 5, 7, 4, 2].forEach((n, i) => s.later(i * 0.19, () => sound.beep(n % 2 === 0))); say('It is the same song') })
  yield

  // ---------- nets that catch the morning fog ----------
  for (const [x, zz, t] of [[58, 34, -0.5], [92, 44, -0.4], [124, 58, -0.4], [-126, 54, 0.4], [-160, 40, 0.4]] as const) {
    far.put((q, f) => { for (const k of [-9, 0, 9]) { bar(q, [k, 0, 0], [k, 21, 0], 0.7, DARK); bar(q, [k, 18, 0], [k, 0, -9], 0.24, DARK) } const c = paint('#bfe3e6'); for (const [a, b] of [[-9, 0], [0, 9]]) { poly(q, [[a, 20, 0], [b, 20, 0], [b, 7, 0.6], [a, 7, 0.6]], c); for (let i = 1; i < 6; i++) { f.line([a + i * 1.5, 7, 0.66], [a + i * 1.5, 20, 0.06]); f.line([a, 7 + i * 2.2, 0.62 - i * 0.1], [b, 7 + i * 2.2, 0.62 - i * 0.1]) } } box(q, -9, 5.6, 0, 18, 0.8, 1.4, RUST); bar(q, [7, 5.6, 0.8], [7, 3, 2.4], 0.4, RUST); can(q, 7, 0, 3, 1.8, 2.6, CLAY, 14, 2.1); can(q, 7, 2.2, 3, 1.8, 0.1, paint('#5fd0c4'), 14) }, x, 0, zz, t)
    s.wall(x, zz, 19, 1.4, 21, deg(t))
    const at = [x + 7 * Math.cos(t) + 4 * Math.sin(t), zz - 7 * Math.sin(t) + 4 * Math.cos(t)]
    s.act(at[0], at[1], 6, 'E: drink', () => { sound.pour(); say(pick(['Cold, and it tastes of metal and yesterday', 'Half a cup. That is a week’s wages around here'])) })
  }
  yield
  // ---------- something to go fast on ----------
  const cart = (c: T.Color): Draw => (q) => {
    for (const k of [-2.6, 2.6]) q.prism([[k - 0.3, 6], [k + 0.3, 6], [k + 0.3, -6.4], [k, -8], [k - 0.3, -6.4]], 0.3, 0.9, DARK)
    q.prism(rect(-3, -2.4, 6, 6.6), 1.4, 1.8, paint('#d98a4a'), SHADE)
    for (const v of [-2, 3.6]) for (const k of [-2.6, 2.6]) bar(q, [k, 0.6, v], [k, 1.5, v], 0.35, METAL)
    q.prism(rect(-1.6, 1.2, 3.2, 1.8), 1.8, 3, RED); q.prism(rect(-1.6, 2.8, 3.2, 0.5), 3, 5, RED); bar(q, [0, 1.8, -2], [0, 15, -1], 0.34, DARK)
    q.triangles([[0, 14.6, -1], [0, 4.4, -1.6], [3.4, 5.2, 5.4]], c); q.line([0, 14.6, -1], [0, 4.4, -1.6], [3.4, 5.2, 5.4], [0, 14.6, -1])
  }
  const own = new T.Group()
  new Pile().put(cart(paint('#ffd05c'))).build(own)
  s.put(own, 22, 26, -0.6, 0, 0, 'rover')
  for (const [x, zz, t, c] of [[38, 62, -0.5, RED], [52, 70, -0.7, TEAL], [66, 78, -0.6, CREAM]] as const) { far.put(cart(c), x, 0, zz, t); s.wall(x, zz, 6, 12, 5, deg(t)) }
  far.put((q) => { for (const x of [-7, 7]) bar(q, [x, 0, 0], [x, 9, 0], 0.5, DARK) }, 36, 0, 40, -0.4); signs.push({ text: 'SAIL CARTS. BRING IT BACK', high: 2, ink: '#fff0d2', under: '#c8442f', at: [36, 9, 40.2], turn: -0.4, both: true, most: 17 })
  yield

  // ---------- the sand, all around ----------
  for (const [x, zz, l, d, h, t] of [[-330, -150, 520, 300, 170, 1.35], [330, -170, 560, 320, 200, -1.4], [-40, -520, 700, 360, 210, 0.1], [330, -480, 500, 280, 250, -0.6], [-360, -470, 520, 300, 230, 0.7], [-300, 190, 420, 240, 90, 2.2], [320, 200, 460, 240, 110, -2.3], [0, 330, 520, 220, 80, 3.1]]) far.put(dune(l, d, h, x * 0.01 + zz * 0.02), x, 0, zz, t)
  s.pushes.push((x, zz, _, wide) => { const [a, b] = [x, zz + 130]; const d = Math.hypot(a / 0.86, b); const most = 296 - wide; return d > most ? [(a / d) * most, -130 + (b / d) * most] : [x, zz] })
  yield

  // ---------- who is about ----------
  const people = crowd(s, live, { seed: 73, many: 44, home: 'lizard' })
  people.walk([[-7, 0.15, 30], [-9, 0.15, -90], [-10, 0.15, -206], [-5, 0.15, -206], [-4, 0.15, -90], [-3, 0.15, 30]], 22); people.walk([[4, 0.15, -206], [5, 0.15, -90], [4, 0.15, 34], [9, 0.15, 34], [10, 0.15, -90], [10, 0.15, -206]], 22)
  people.walk([[56, 0, 10], [56, 0, -200], [50, 0, -200], [51, 0, 10]], 8); people.walk([[-56, 0, -40], [-56, 0, -200], [-50, 0, -200], [-51, 0, -40]], 7)
  people.walk(ring(18, 26).map(([x, z_]): Corner => [x * 0.86, 0.15, z_ * 0.86 + POOL.z]), 8)
  people.walk([[-70, ROOF, -34], [-79, ROOF, -40], [-79, ROOF + 0.3, LAST + 16], [-72, ROOF, LAST + 14]], 6)
  for (let i = 0; i < 18; i++) { const k = i % 2 ? 1 : -1; people.stand(k * (17.6 + roll()), 0.15, RIBS[Math.floor(i / 2)].z - 8 - roll() * 5, k > 0 ? -Math.PI / 2 : Math.PI / 2) }
  for (const [x, zz, a] of [[-34, 6.5, 0], [-30, 12, 1.57], [-16, 13, 0], [-6.4, 11, -1.57], [8, 9, -1.57], [-14, -2, 0], [6, -2, 0], [14, -2.2, 0.3], [30, 8, 0.2], [36, 9, -0.2], [24, 7, 0.4]]) people.stand(x, 0.5, TZ + zz, a)
  people.stand(-22, 0, 60, 2.4, 13); people.stand(30, 0, 20, 0.7); people.stand(40, 0, 52, 2.2)
  yield
  // houses that did not want to choose a street. They go around the town once a day
  const strider = (c: T.Color, d: T.Color): [Draw, Draw] => [0, 1].map((m): Draw => (q, f) => {
    const up = 17
    box(q, -6, up, -8, 12, 9, 16, c, true, CREAM); box(q, -6.6, up - 1.2, -8.6, 13.2, 1.2, 17.2, DARK); q.add(new T.SphereGeometry(4.6, 14, 7, 0, 6.283, 0, 1.57).translate(0, up + 9, 1), d, 40); for (const x of [-3, 3]) { poly(q, [[x - 1.1, up + 3, -8.06], [x + 1.1, up + 3, -8.06], [x + 1.1, up + 6.6, -8.06], [x - 1.1, up + 6.6, -8.06]], GOLD) } for (const k of [-6.06, 6.06]) for (const v of [-4, 3]) poly(q, [[k, up + 3, v], [k, up + 3, v + 2.4], [k, up + 6.4, v + 2.4], [k, up + 6.4, v]], PIT)
    bar(q, [4, up + 9, -5], [4, up + 14, -5], 0.8, RUST); f.line([-6, up + 1.4, -8.08], [6, up + 1.4, -8.08]); for (let i = 0; i < 4; i++) poly(q, [[6.4, up + 2 - i * 0.2, -6 + i * 3.4], [6.4, up + 2 - i * 0.2, -4 + i * 3.4], [6.6, up - 3, -4 + i * 3.4], [6.6, up - 3.4, -6 + i * 3.4]], CLOTH[i])
    for (const [x, z_, k] of [[-5, -7, 1], [5, -7, -1], [-5, 7, -1], [5, 7, 1]]) { const go = (m ? 1 : -1) * k * 4; const knee: Corner = [x * 1.9, up * 0.62, z_ + go * 0.4]; const foot: Corner = [x * 1.6, 0, z_ + go]; bar(q, [x, up - 0.6, z_], knee, 1.1, DARK); bar(q, knee, foot, 0.9, DARK); orb(q, ...knee, 0.9, RED, 7); can(q, foot[0], 0, foot[2], 1.6, 0.6, DARK, 8, 1) }
  }) as [Draw, Draw]
  const kinds = [posed(...strider(ROSE, TEAL)), posed(...strider(CLAY, RED))]
  const way = loop([[52, 0, 96], [130, 0, 96], [220, 0, 20], [232, 0, -120], [214, 0, -300], [90, 0, -372], [-90, 0, -372], [-226, 0, -300], [-240, 0, -120], [-226, 0, 24], [-130, 0, 96], [-20, 0, 104]], 0.5)
  const herd = Array.from({ length: 6 }, (_, i) => ({ i: live.add(kinds[i % 2]), at: i < 3 ? 60 + i * 34 : 900 + i * 40 }))
  yield
  // carts with a sail, a long way out, and kites that somebody holds on to
  const sailing = [RED, CREAM, TEAL].map((c) => posed(cart(c)))
  const flat = loop([[-160, 0, 150], [0, 0, 128], [180, 0, 160], [230, 0, 90], [60, 0, 112], [-120, 0, 100]], 0.6)
  const boats = Array.from({ length: 5 }, (_, i) => ({ i: live.add(sailing[i % 3]), at: (i / 5) * flat.long }))
  const kite = [RED, TEAL, GOLD].map((c) => posed((q) => { poly(q, [[0, 5, 0], [4, 0, 0.4], [0, -7, 0], [-4, 0, 0.4]], c); poly(q, [[0, 5, 0.1], [4, 0, 0.5], [0, 0, 0.6]], CREAM); for (let i = 0; i < 6; i++) { bar(q, [Math.sin(i) * 0.6, -7 - i * 2, 0], [Math.sin(i + 1) * 0.6, -9 - i * 2, 0], 0.12, DARK); poly(q, [[Math.sin(i + 1) * 0.6 - 1, -9.4 - i * 2, 0], [Math.sin(i + 1) * 0.6 + 1, -8.6 - i * 2, 0], [Math.sin(i + 1) * 0.6 + 1, -9.4 - i * 2, 0], [Math.sin(i + 1) * 0.6 - 1, -8.6 - i * 2, 0]], c) } }))
  const kites = [[-92, 82, -70], [104, 96, -120], [-60, 118, -190], [70, 108, -210], [130, 80, -30]].map((p, i) => ({ i: live.add(kite[i % 3]), p }))
  s.turns.push((dt, t) => {
    for (const h of herd) { h.at += dt * 7; const o = way.at(h.at); live.set(h.i, o.x, Math.abs(Math.sin(t * 1.1 + h.i)) * 0.5, o.z, o.yaw, 1, 0.5 + 0.5 * Math.sin(t * 1.1 + h.i), 0, Math.sin(t * 1.1 + h.i) * 0.03) }
    for (const b of boats) { b.at += dt * 26; const o = flat.at(b.at); live.set(b.i, o.x, 0, o.z, o.yaw, 1, 0, 0, Math.sin(t * 0.9 + b.i) * 0.08) }
    for (const { i, p } of kites) live.set(i, p[0] + Math.sin(t * 0.5 + i) * 7, p[1] + Math.sin(t * 0.8 + i * 2) * 4, p[2], Math.sin(t * 0.4 + i) * 0.4, 1.3, 0, -0.3, Math.sin(t * 0.7 + i) * 0.24)
  })
  const talk = ['Two suns, and still nobody will do my roof', 'One shadow is me. The other one, I am not so sure', 'My cousin sailed the whole flat in a bathtub. Good tub, too', 'I iron my shirt by leaving it outside', 'I sell parasols in pairs']
  ;([['Tash', 'stilt'], ['Wex', 'tripod'], ['The Quiet One', 'hood'], ['Rolo', 'wheel'], ['Ibb', 'spring']] as [string, Shape][]).forEach(([name, shape], i) => s.someone(name, shape, ['#d9a066', '#9ab86a', '#c98b6a', '#8fb8c8'][i % 4], ['#7a5a3a', '#efdcb4', '#5b4030'][i % 3], [6, -12, 12, -4, 0][i], [-30, -76, -128, -178, POOL.z + 26][i], 9, [talk[(i + 1) % talk.length], talk[(i + 3) % talk.length]]))
  yield

  ground.build(s.root, { shadow: false, dress: vivid(0.1), near: [60, 200] })
  yield
  bones.build(s.root, { dress: vivid(0.22) }); for (const p of [west, east, end]) p.build(s.root, { dress: vivid(0.2), near: [60, 190] }); far.build(s.root, { dress: vivid(0.12), strength: 0.7, far: [600, 2400] })
  yield
  letter(s.root, signs)
  atDistance(s, live)
  yield
  large(s, 'dunes')
  yield* live.ready()
  live.build()
}
