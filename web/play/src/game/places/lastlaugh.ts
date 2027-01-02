/**
 * The Last Laugh, next to the Last Stop: a fair at the edge of the hole. Everything in it hangs, swings and leans the way that everything goes from
 * there, which is north and a little up. And the overflow lot across the road, which was full once.
 *
 *   The gate is in the east, at the end of the lot of the diner. The wheel stands across the back, with the railway behind it.
 */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { dice } from '@/rules/base/rough'
import { made } from '@/engine/paint/finishes'
import type { Corner, Solid } from '@/engine/paint/solid'
import { can, orb } from '@/scene/kit/exoparts'
import { box, type Draw, loop, paint, Pile, poly, posed, say, type Sign, troupe, vivid } from '@/scene/kit/kit'
import { bar, ring } from '@/scene/space/surface'
import type { Steps } from '@/engine/render/warm'
import { type Around, buy, pick, type Stage } from './towns'

const [CREAM, RED, WINE, TEAL, GOLD, INK, STEEL, CHROME, WOOD, PLUM] = ['#f6e8cc', '#e0413c', '#a82a3c', '#3fb3a6', '#ffc24a', '#241d30', '#8d99a8', '#cfd9e0', '#9a5f3a', '#6a4a92'].map(paint)
const [WARM, PINK, MINT, AMBER] = ['#ffe2a0', '#ff6f9c', '#7df0d0', '#ffab3d'].map(paint)
const DARK = '#1d1526'
const TAU = Math.PI * 2
/** How far everything that hangs is pulled out of the upright, in radians. */
const LEAN = 0.52

const WHEEL = { x: -212, z: -92, high: 58, r: 46, many: 12, /** The cup that came loose. */ gone: 4 }
const CUPS = { x: -166, z: -22, r: 19 }
const SWINGS = { x: -262, z: -20, high: 36, r: 13 }
const TENT = { x: -312, z: -92, r: 27 }
const TEST = { x: -142, z: 4 }
const GATE = { x: -130, from: 18, to: 50 }
/** The lot across the road: its rows, and how far they go to either side. */
const ROWS = [128, 196, 264]
const WIDE = 180

const stripes = (q: Solid, n: number, make: (a: number, b: number) => Corner[], a: T.Color, b: T.Color) => { for (let i = 0; i < n; i++) poly(q, make(i / n, (i + 1) / n), i % 2 ? b : a, false) }
/** A flag on a pole, which points where everything goes. */
const pennant = (q: Solid, x: number, y: number, z: number, c: T.Color, long = 7) => { bar(q, [x, y - 5, z], [x, y + 1, z], 0.3, CHROME); poly(q, [[x, y + 1, z], [x, y - 2, z], [x, y + 0.6, z - long]], c) }
/** Light bulbs on a wire from one spot to another, blown out of line. */
const bulbs = (q: Solid, lit: Solid, a: Corner, b: Corner, n: number) => {
  const at = (u: number): Corner => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * 1.6, a[2] + (b[2] - a[2]) * u - Math.sin(u * Math.PI) * 4]
  q.line(...Array.from({ length: n + 1 }, (_, i) => at(i / n)))
  for (let i = 1; i < n; i++) { const p = at(i / n); orb(lit, p[0], p[1], p[2], 0.5, [WARM, PINK, MINT, AMBER][i % 4], 6) }
}
/** A cup from the diner, as large as a car. Its bottom is where it stands. */
const cup = (c: T.Color): Draw => (q) => {
  q.add(new T.CylinderGeometry(3.3, 2.3, 4, 18, 1, true).translate(0, 2.4, 0), CREAM, 40); can(q, 0, 0.3, 0, 2.3, 0.3, CREAM, 18); q.add(new T.CylinderGeometry(3.36, 3.08, 1, 18, 1, true).translate(0, 3.6, 0), c, 40)
  can(q, 0, 0, 0, 3.9, 0.3, c, 18); q.add(new T.TorusGeometry(1.2, 0.34, 6, 12).translate(3.6, 2.6, 0), CREAM, 60); can(q, 0, 0.6, 0, 1, 2.6, STEEL, 10); can(q, 0, 3.1, 0, 1.3, 0.24, c, 14)
}
/** A booth, with its front where z goes up. */
const booth = (c: T.Color, goods: (q: Solid) => void): Draw => (q, f) => {
  box(q, -7, 0, -2, 14, 3.5, 2.4, c); box(q, -7.3, 3.5, -2.3, 14.6, 0.35, 3, CREAM); box(q, -7, 0, -9, 14, 10.4, 0.5, made('planks', '#8a5a44', { size: 2, wear: 2 }))
  for (let i = 0; i < 7; i++) f.line([-6.6 + i * 2.1, 0.2, 0.45], [-6.6 + i * 2.1, 3.3, 0.45])
  for (const x of [-6.8, 6.8]) { bar(q, [x, 0, 0], [x, 10.4, 0], 0.44, CREAM); box(q, x - 0.2, 0, -9, 0.4, 10.4, 9, c, true) }
  stripes(q, 10, (u, v) => [[-8 + u * 16, 10.4, -9.6], [-8 + v * 16, 10.4, -9.6], [-8 + v * 16, 13, -4], [-8 + u * 16, 13, -4]], c, CREAM)
  stripes(q, 10, (u, v) => [[-8 + u * 16, 13, -4], [-8 + v * 16, 13, -4], [-8 + v * 16, 10, 3], [-8 + u * 16, 10, 3]], c, CREAM)
  stripes(q, 10, (u, v) => [[-8 + u * 16, 10, 3], [-8 + v * 16, 10, 3], [-8 + (u + v) * 8, 8.8, 3]], c, CREAM)
  q.line([-8, 13, -4], [8, 13, -4]); q.line([-8, 10, 3], [8, 10, 3]); q.line([-8, 10.4, -9.6], [8, 10.4, -9.6])
  goods(q)
}

/** Where more lamps stand: in the overflow lot, and in the fair. */
export const MORE_LAMPS: Point[] = [...ROWS.flatMap((z): Point[] => [[-150, z], [-50, z], [50, z], [150, z]]), [-188, 30], [-236, 34]]
/** Whether it is taken, for whatever grows or lies around. */
export const taken = (x: number, z: number) => (z > 86 && z < 306 && Math.abs(x) < WIDE + 24) || (x < -118 && x > -356 && z > -256 && z < 68)

export function* lastLaugh(s: Stage, { sound, eyes, to }: Around, lot: Pile, neon: Pile, signs: Sign[]): Steps {
  const dress = vivid(0.24)
  const live = troupe(s.root, 60, { dress })

  // ---------- across the road: room for everybody ----------
  lot.put((q, f) => {
    const [tar, worn] = [made('concrete', '#463c5e', { size: 5, wear: 3 }), made('concrete', '#574c72', { size: 5, wear: 2 })]
    q.flat([[-WIDE - 16, 92], [WIDE + 16, 92], [WIDE + 22, 288], [WIDE - 30, 304], [-WIDE + 24, 302], [-WIDE - 24, 284]], () => 0.05, tar)
    // the way in, from the road
    q.flat([[-15, 84], [15, 84], [13, 290], [-13, 290]], () => 0.08, worn)
    const line = (x0: number, z0: number, x1: number, z1: number, w = 0.45, c = CREAM) => { const l = Math.hypot(x1 - x0, z1 - z0); const [u, v] = [(-(z1 - z0) / l) * w, ((x1 - x0) / l) * w]; q.flat([[x0 + u, z0 + v], [x1 + u, z1 + v], [x1 - u, z1 - v], [x0 - u, z0 - v]], () => 0.13, c) }
    for (const z of ROWS) for (const k of [-1, 1]) { line(k * 20, z, k * WIDE, z); for (let i = 0; i <= 5; i++) line(k * (20 + i * 32), z - 25, k * (20 + i * 32), z + 25) }
    // arrows: in, and that is all of them
    for (const z of [112, 164, 232]) q.flat([[-3.4, z - 1], [-3.4, z - 3.4], [0, z + 1.4], [3.4, z - 3.4], [3.4, z - 1], [0, z + 4]], () => 0.14, GOLD)
    const roll = dice(44)
    for (let i = 0; i < 60; i++) { let p: Corner = [(roll() - 0.5) * 2 * WIDE, 0.15, 296 - roll() * 190]; for (let n = 0; n < 5; n++) { const r: Corner = [p[0] + (roll() - 0.5) * 3, 0.15, p[2] - 1.5 - roll() * 4]; f.line(p, r); p = r } }
    // where somebody had parked. The chain still knows which way they went
    for (const [x, z] of [[-100, 182], [68, 278], [132, 142]]) { can(q, x, 0, z, 2, 0.8, INK, 8, 1.5); for (let i = 0; i < 11; i++) q.add(new T.TorusGeometry(0.6, 0.17, 5, 9).scale(1.5, 1, 1).rotateY(Math.PI / 2).rotateZ(i % 2 ? Math.PI / 2 : 0).translate(x, 1.4 + i * 0.8, z - i * 1.25), STEEL, 70); box(q, x - 3, 10, z - 15, 6, 1, 0.7, CHROME); box(q, x - 1, 10.2, z - 14.2, 2, 0.7, 0.1, GOLD) }
    // somebody sits in there, or did
    box(q, 20, 0, 98, 7, 9, 7, made('planks', '#3f8f88', { size: 2, wear: 2 })); box(q, 21, 4, 104.9, 5, 3.4, 0.3, INK); box(q, 19.4, 9, 97.4, 8.2, 0.8, 8.2, CREAM); bar(q, [18, 0, 101.6], [18, 4, 101.6], 1, INK); for (let i = 0; i < 9; i++) bar(q, [18 - i * 0.9, 4 + i * 2.4, 101.6], [18 - (i + 1) * 0.9, 4 + (i + 1) * 2.4, 101.6], 0.6, i % 2 ? RED : CREAM)
    for (const z of ROWS) for (const k of [-1, 1]) { bar(q, [k * 20, 0, z], [k * 20, 13, z - 2], 0.5, STEEL); can(q, k * 20, 0, z, 1, 0.8, INK, 8) }
    for (const x of [-62, 62]) bar(q, [x, 0, 90.6], [x, 17, 88], 0.8, STEEL)
  })
  s.wall(23.5, 101.5, 7, 7, 9)
  ROWS.forEach((z, i) => [-1, 1].forEach((k, j) => signs.push({ text: [['ROW A', 'ROW B'], ['ROW 4,000', 'ROW 4,001'], ['YOU PARKED', 'NEAR HERE']][i][j], high: 2.4, ink: '#241d30', under: '#ffc24a', at: [k * 20, 13, z - 1.4], both: true })))
  signs.push({ text: 'OVERFLOW PARKING. IT WAS FULL ONCE', high: 3.6, ink: '#fff3cf', under: '#2f7f86', at: [0, 17, 88], both: true, most: 120 }, { text: 'PARKING FREE. LEAVING EXTRA', high: 1, ink: '#241d30', under: '#f6e8cc', at: [23.5, 8.4, 105.2], most: 7 })
  s.act(17, 108, 6, 'E: take a ticket', () => { sound.coin(); say(pick(['The ticket says you came in tomorrow', 'PLEASE PAY WHEN YOU LEAVE. Nobody ever has', 'It is number two. Number one is still on the floor'])) })
  yield

  // ---------- the gate ----------
  lot.put((q, f) => {
    q.flat([[-102, 18], [-102, 46], [-130, 52], [-340, 60], [-352, -120], [-330, -140], [-128, -136], [-126, 14]], () => 0.07, made('planks', '#7d6152', { size: 2, wear: 3 }))
    // a carpet, for the ones who were expected
    q.flat([[-104, 30], [-104, 38], [-250, 40], [-250, 32]], () => 0.12, WINE)
    for (const z of [GATE.from, GATE.to]) { can(q, GATE.x, 0, z, 1.9, 27, CREAM, 12); for (let i = 0; i < 6; i++) q.add(new T.TorusGeometry(2.05, 0.42, 6, 14).rotateX(Math.PI / 2 + 0.3).translate(GATE.x, 3 + i * 4.4, z), RED, 60) }
    // a face over it, which has heard it before
    const mid = (GATE.from + GATE.to) / 2
    q.add(new T.CylinderGeometry(11, 11, 2, 30).rotateZ(Math.PI / 2).translate(GATE.x, 31, mid), GOLD, 40)
    for (const k of [-1, 1]) { q.add(new T.CylinderGeometry(2, 2, 0.5, 16).rotateZ(Math.PI / 2).scale(1, 1.25, 1).translate(GATE.x + 1.2, 35, mid + k * 4), CREAM, 40); q.add(new T.CylinderGeometry(0.8, 0.8, 0.5, 12).rotateZ(Math.PI / 2).translate(GATE.x + 1.5, 35, mid + k * 4 - 1), INK, 40); q.add(new T.ConeGeometry(4, 11, 10).rotateX(k * 1).translate(GATE.x, 43, mid + k * 9), k > 0 ? RED : TEAL, 40); orb(q, GATE.x, 46.4, mid + k * 14, 1.3, GOLD) }
    const arc = (r: number, n: number): Corner[] => Array.from({ length: n + 1 }, (_, i) => { const a = (0.12 + (0.76 * i) / n) * Math.PI; return [GATE.x + 1.3, 31.5 - Math.sin(a) * r, mid + Math.cos(a) * r] })
    poly(q, arc(7.4, 14), INK); const teeth = arc(6.2, 7); for (let i = 1; i < 7; i++) { const [a, b] = [teeth[i], teeth[i + 1] ?? teeth[i]]; if (i % 2) poly(q, [[GATE.x + 1.5, 29, a[2]], [GATE.x + 1.5, 29, b[2]], [GATE.x + 1.5, 27.6, b[2]], [GATE.x + 1.5, 27.6, a[2]]], CREAM) }
    box(q, GATE.x - 1, 17.4, GATE.from, 2, 6.4, GATE.to - GATE.from, WINE)
    for (const z of [GATE.from, GATE.to]) pennant(q, GATE.x, 32, z, z > 30 ? RED : TEAL)
    // a fence, as far as it goes
    for (const [z0, z1] of [[-60, GATE.from - 3]] as const) for (let z = z0; z < z1; z += 4) { bar(q, [GATE.x, 0, z], [GATE.x, 5, z - 0.9], 0.5, CREAM); f.line([GATE.x, 3.4, z - 0.6], [GATE.x, 3.4, z + 3.4]) }
  })
  neon.put((q) => { const mid = (GATE.from + GATE.to) / 2; for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU; orb(q, GATE.x + 1.3, 31 + Math.sin(a) * 11, mid + Math.cos(a) * 11, 0.55, i % 2 ? WARM : PINK, 6) } for (let i = 0; i < 12; i++) for (const y of [17.6, 23.6]) orb(q, GATE.x + 1.2, y, GATE.from + 2.5 + i * 2.5, 0.45, i % 2 ? AMBER : WARM, 6) })
  for (const z of [GATE.from, GATE.to]) s.wall(GATE.x, z, 4, 4, 30)
  s.wall(GATE.x, (GATE.from - 60) / 2 - 1, 1, GATE.from + 57, 5)
  signs.push({ text: 'THE LAST LAUGH', high: 4.6, ink: '#fff3cf', at: [GATE.x + 1.2, 20.6, (GATE.from + GATE.to) / 2], turn: Math.PI / 2, most: 29 }, { text: 'AMUSEMENTS, FOR NOW', high: 1.9, ink: '#241d30', under: '#ffc24a', hand: true, at: [GATE.x + 1.3, 15.6, (GATE.from + GATE.to) / 2], turn: Math.PI / 2, most: 22 })
  yield

  // ---------- the wheel ----------
  const spin = new T.Group()
  const rim = (r: number, a: number, z = 3): Corner => [Math.sin(a) * r, Math.cos(a) * r, z]
  new Pile().put((q, f) => {
    const { r: R, many } = WHEEL
    for (const [r, t, c] of [[R, 1.1, RED], [R - 7, 0.6, CREAM], [16, 0.6, GOLD]] as const) for (let i = 0; i < many * 4; i++) bar(q, rim(r, (i / many / 4) * TAU), rim(r, ((i + 1) / many / 4) * TAU), t, c)
    for (let i = 0; i < many; i++) { const [a, b] = [(i / many) * TAU, ((i + 0.5) / many) * TAU]; bar(q, rim(3, a), rim(R, a), 0.7, i % 2 ? CREAM : TEAL); bar(q, rim(R - 7, b), rim(R, a), 0.3, STEEL); bar(q, rim(R - 7, b), rim(R, a + TAU / many), 0.3, STEEL); bar(q, rim(R, a), rim(R, a, -5), 0.7, GOLD); f.line(rim(16, a), rim(R - 7, b), rim(16, a + TAU / many)) }
    q.add(new T.CylinderGeometry(4.4, 4.4, 3, 20).rotateX(Math.PI / 2).translate(0, 0, 3.4), GOLD, 40); q.add(new T.CylinderGeometry(1.5, 1.5, 24, 12).rotateX(Math.PI / 2).translate(0, 0, -3), STEEL, 40)
  }).build(spin, { dress, far: [400, 1500] })
  new Pile().put((q) => { const { r: R, many } = WHEEL; for (let i = 0; i < many * 4; i++) { const p = rim(R - 3.5, ((i + 0.5) / many / 4) * TAU, 3.4); orb(q, ...p, 0.7, [WARM, PINK, MINT, AMBER][i % 4], 6) } for (let i = 0; i < many; i++) for (let k = 0; k < 3; k++) orb(q, ...rim(21 + k * 6, (i / many) * TAU, 3.7), 0.6, i % 2 ? WARM : AMBER, 6) }).build(spin, { lit: true, strength: 0.4 })
  spin.position.set(WHEEL.x, WHEEL.high, WHEEL.z)
  s.root.add(spin)
  lot.put((q) => {
    for (const z of [9, -17]) { for (const k of [-1, 1]) { bar(q, [k * 27, 0, z + Math.sign(z) * 4], [0, WHEEL.high, z], 2.2, PLUM); box(q, k * 27 - 3.4, 0, z + Math.sign(z) * 4 - 3.4, 6.8, 2, 6.8, CREAM) } bar(q, [-17, 21.4, z + Math.sign(z) * 2.6], [17, 21.4, z + Math.sign(z) * 2.6], 1, PLUM) }
    // steps up to it, and a lever with one setting
    box(q, -8, 0, -11, 16, 2, 16, made('planks', '#a87a5c', { size: 2, wear: 2 })); box(q, 13, 0, 14, 5, 8, 5, TEAL); box(q, 12.4, 8, 13.4, 6.2, 0.7, 6.2, CREAM); bar(q, [15.5, 3, 19.2], [16.6, 6.4, 20.4], 0.4, RED); orb(q, 16.6, 6.6, 20.4, 0.6, RED, 8)
  }, WHEEL.x, 0, WHEEL.z)
  s.floors.push({ x: WHEEL.x, z: WHEEL.z - 3, w: 16, d: 16, turn: 0, y: 2 })
  for (const z of [13, -21]) for (const k of [-1, 1]) s.wall(WHEEL.x + k * 27, WHEEL.z + z, 7, 7, 20)
  s.wall(WHEEL.x + 15.5, WHEEL.z + 16.5, 5.4, 5.4, 9)
  const hung = (c: T.Color): Draw => (q, f) => { for (const a of [0, 1, 2, 3]) { const [u, v] = [Math.cos(a * 1.571 + 0.785) * 3.1, Math.sin(a * 1.571 + 0.785) * 3.1]; bar(q, [0, 0, 0], [u, -5, v], 0.24, CHROME) } q.add(new T.ConeGeometry(4.3, 2, 14, 1, true).translate(0, -0.6, 0), c, 30); q.add(new T.CylinderGeometry(3.3, 2.4, 3.8, 18, 1, true).translate(0, -6.8, 0), CREAM, 40); q.add(new T.CylinderGeometry(3.38, 3.1, 1, 18, 1, true).translate(0, -5.5, 0), c, 40); can(q, 0, -8.8, 0, 3.8, 0.34, c, 18); q.add(new T.TorusGeometry(1.1, 0.32, 6, 12).translate(3.7, -6.8, 0), CREAM, 60); f.line([-3.3, -5, 0], [3.3, -5, 0]) }
  const TINTS = [RED, TEAL, GOLD, PLUM]
  const cabs = Array.from({ length: WHEEL.many }, (_, i) => live.add(posed(hung(TINTS[i % 4]))))
  const loose = live.add(posed((q) => { hung(TINTS[WHEEL.gone % 4])(q, q); for (let i = 0; i < 15; i++) q.add(new T.TorusGeometry(0.5, 0.15, 5, 8).scale(1.5, 1, 1).rotateZ(Math.PI / 2).rotateY(i % 2 ? Math.PI / 2 : 0).translate(0, 0.6 + i * 1.2, 0), STEEL, 70) }))
  let by = 0
  let on: { from: number; i: number } | null = null
  const seat = (i: number): Corner => { const a = by + (i / WHEEL.many) * TAU; return [WHEEL.x + Math.sin(a) * WHEEL.r, WHEEL.high + Math.cos(a) * WHEEL.r, WHEEL.z - 5] }
  const pad = { x: 0, z: 0, w: 5.4, d: 5.4, turn: 0, y: -99 }
  s.floors.push(pad)
  s.turns.push((dt, t) => {
    by += (dt * TAU) / 84
    spin.rotation.z = -by
    cabs.forEach((c, i) => { const [x, y, z] = seat(i); const sway = Math.sin(t * 0.8 + i) * 0.05; if (i === WHEEL.gone) live.set(c, 0, -400, 0); else live.set(c, x, y, z, 0, 1, 0, LEAN + sway) })
    // it is still coming along, on a longer chain
    const [x, y, z] = seat(WHEEL.gone)
    live.set(loose, x, y + 6 + Math.sin(t * 0.5) * 0.8, z - 19, 0, 1, 0, Math.PI / 2 - 0.2 + Math.sin(t * 0.37) * 0.06 - Math.PI)
    if (!on) return
    const [u, v, w] = seat(on.i)
    Object.assign(pad, { x: u, z: w - Math.sin(LEAN) * 8.6, y: v - Math.cos(LEAN) * 8.6 })
    if (by - on.from > TAU - 0.14) { on = null; pad.y = -99; to(WHEEL.x, WHEEL.z + 12, Math.PI); return say(pick(['Once around. Down here it is a little later than it was', 'You left a cup of something up there. It is on its way', 'From the top one sees the whole bridge. Or where it was'])) }
    to(pad.x, pad.z, eyes().yaw, pad.y)
  })
  s.act(WHEEL.x, WHEEL.z + 11, 7, 'E: once around, $5', buy(5, () => { let [best, low] = [0, Infinity]; for (let i = 0; i < WHEEL.many; i++) { const y = seat(i)[1]; if (i !== WHEEL.gone && y < low) [best, low] = [i, y] } on = { from: by, i: best }; sound.coin() }), 0)
  signs.push({ text: 'ONCE AROUND. HOLD ON TO YOUR CUP', high: 1.3, ink: '#241d30', under: '#f6e8cc', at: [WHEEL.x + 15.5, 10.4, WHEEL.z + 19.2], most: 15 })
  s.someone('Mirth, who pulls the lever', 'stilt', '#8fd66a', '#a82a3c', WHEEL.x + 9, WHEEL.z + 18, 2, ['Keep your arms inside. They come along better that way', 'Cup five went on ahead. It sends its love', 'We were going to be open for one weekend. It is still that weekend', 'Everybody laughs on the way up. It is the way up that is the problem'], 0)
  yield

  // ---------- cups that turn in a saucer ----------
  const plate = new T.Group()
  new Pile().put((q) => { can(q, 0, 0.2, 0, CUPS.r, 0.8, CREAM, 36, CUPS.r + 0.6); can(q, 0, 1, 0, 12, 0.06, TEAL, 30); can(q, 0, 1.04, 0, 8.4, 0.06, CREAM, 30); can(q, 0, 1, 0, 3, 5, RED, 18, 2.2); q.add(new T.ConeGeometry(4, 3.4, 16).translate(0, 7.6, 0), GOLD, 40) }).build(plate, { dress })
  plate.position.set(CUPS.x, 0, CUPS.z)
  s.root.add(plate)
  s.decks.push((x, z) => (Math.hypot(x - CUPS.x, z - CUPS.z) < CUPS.r ? [1] : []))
  s.things.push({ o: new T.Group(), kind: 'fixture', x: CUPS.x, z: CUPS.z, r: 3 })
  const cups = [RED, TEAL, GOLD, PLUM, WINE].map((c) => live.add(posed(cup(c))))
  s.turns.push((_, t) => { plate.rotation.y = t * 0.22; cups.forEach((c, i) => { const a = t * 0.22 + (i / 5) * TAU; live.set(c, CUPS.x + Math.sin(a) * 12.6, 1.1, CUPS.z + Math.cos(a) * 12.6, t * (i % 2 ? 0.9 : -0.7) + i, 1.25, 0, 0) }) })
  s.act(CUPS.x, CUPS.z + CUPS.r + 2, 7, 'E: sit in a cup, $2', buy(2, () => { sound.pour(); say(pick(['You go around. The coffee doesn’t', 'Somebody stirs. You are not sure who', 'It stops. You don’t, for about a minute'])) }))
  signs.push({ text: 'NO SUGAR ON THE RIDE', high: 1.2, ink: '#241d30', under: '#f6e8cc', at: [CUPS.x + 12, 5.4, CUPS.z + 22] })
  lot.put((q) => bar(q, [CUPS.x + 12, 0, CUPS.z + 21.8], [CUPS.x + 12, 5, CUPS.z + 21.8], 0.4, WOOD))
  yield

  // ---------- swings. They have not hung down since it opened ----------
  const top = new T.Group()
  new Pile().put((q) => {
    const { r } = SWINGS
    const at = (i: number, k: number, y: number): Corner => { const a = (i / 16) * TAU; return [Math.sin(a) * k, y, Math.cos(a) * k] }
    for (let i = 0; i < 16; i++) { const c = i % 2 ? RED : CREAM; q.triangles([at(i, r, 0), at(i + 1, r, 0), [0, 6, 0]], c); q.triangles([at(i, r, 0), at(i + 1, r, 0), at(i + 1, r, -2.4), at(i, r, 0), at(i + 1, r, -2.4), at(i, r, -2.4)], i % 2 ? GOLD : WINE); q.line(at(i, r, -2.4), at(i + 1, r, -2.4)); q.line(at(i, r, 0), at(i + 1, r, 0)) }
    orb(q, 0, 6.6, 0, 1.4, GOLD)
  }).build(top, { dress })
  new Pile().put((q) => { for (let i = 0; i < 32; i++) { const a = (i / 32) * TAU; orb(q, Math.sin(a) * (SWINGS.r + 0.2), -2.5, Math.cos(a) * (SWINGS.r + 0.2), 0.42, i % 2 ? WARM : PINK, 6) } }).build(top, { lit: true })
  top.position.set(SWINGS.x, SWINGS.high, SWINGS.z)
  s.root.add(top)
  lot.put((q) => { can(q, 0, 0, 0, 7, 1.4, CREAM, 20, 6.4); can(q, 0, 1.4, 0, 2.4, SWINGS.high, PLUM, 14, 1.7); for (let i = 0; i < 7; i++) q.add(new T.TorusGeometry(2.3, 0.3, 6, 16).rotateX(Math.PI / 2 + 0.25).translate(0, 5 + i * 4.3, 0), GOLD, 60); for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; if (Math.cos(a) > 0.86) continue; bar(q, [Math.sin(a) * 25, 0, Math.cos(a) * 25], [Math.sin(a) * 25, 3.6, Math.cos(a) * 25], 0.4, CREAM) } }, SWINGS.x, 0, SWINGS.z)
  s.things.push({ o: new T.Group(), kind: 'fixture', x: SWINGS.x, z: SWINGS.z, r: 7 })
  const chairs = Array.from({ length: 10 }, (_, i) => live.add(posed((q) => { const c = TINTS[i % 4]; for (const k of [-1, 1]) for (const v of [-0.8, 0.8]) bar(q, [k * 0.3, 0, v * 0.3], [k * 1.3, -17, v], 0.14, CHROME); box(q, -1.4, -17.6, -1, 2.8, 0.5, 2.2, c); box(q, -1.4, -17.2, -1.2, 2.8, 2.6, 0.4, c) })))
  s.turns.push((_, t) => { top.rotation.y = t * 0.5; chairs.forEach((c, i) => { const a = t * 0.5 + (i / 10) * TAU; live.set(c, SWINGS.x + Math.sin(a) * (SWINGS.r - 1), SWINGS.high - 2, SWINGS.z + Math.cos(a) * (SWINGS.r - 1), 0, 1, 0, 0.98 + Math.sin(t * 1.1 + i) * 0.05 + Math.cos(a) * 0.1, Math.sin(a) * 0.28) }) })
  yield

  // ---------- a railway that goes up, and some of it that kept on going ----------
  const track = loop([[-158, 9, -158], [-206, 9, -154], [-256, 32, -158], [-304, 66, -170], [-332, 56, -196], [-322, 22, -226], [-284, 13, -240], [-242, 36, -242], [-206, 46, -232], [-178, 24, -238], [-150, 13, -226], [-137, 9, -194], [-141, 8, -168]], 0.5)
  const side = (o: { x: number; y: number; z: number; yaw: number }, k: number): Corner => [o.x + Math.cos(o.yaw) * k, o.y, o.z - Math.sin(o.yaw) * k]
  lot.put((q, f) => {
    const n = 150
    const pt = Array.from({ length: n + 1 }, (_, i) => track.at((i / n) * track.long))
    for (let i = 0; i < n; i++) {
      const [a, b] = [pt[i], pt[i + 1]]
      for (const k of [-1.7, 1.7]) bar(q, side(a, k), side(b, k), 0.36, TEAL)
      bar(q, side(a, -2.4), side(a, 2.4), 0.3, CREAM)
      if (i % 3) continue
      for (const k of [-2, 2]) { const [x, y, z] = side(a, k); bar(q, [x, 0, z + y * 0.1], [x, y, z], 0.5, CREAM) }
      const [c, d] = [side(a, -2), side(a, 2)]
      for (let h = 6; h + 8 < a.y; h += 10) { bar(q, [c[0], h, c[2]], [d[0], h + 8, d[2]], 0.24, CREAM); f.line([c[0], h, c[2]], [d[0], h, d[2]]) }
    }
  })
  yield
  const strays = Array.from({ length: 9 }, () => live.add(posed((q) => { for (const k of [-1.7, 1.7]) bar(q, [k, 0, -5], [k, 0, 5], 0.36, TEAL); for (let i = 0; i < 4; i++) bar(q, [-2.4, 0, -4 + i * 2.7], [2.4, 0, -4 + i * 2.7], 0.3, CREAM) })))
  const off = new T.CatmullRomCurve3([[-316, 68, -182], [-330, 84, -226], [-318, 116, -290], [-270, 168, -390], [-190, 240, -540]].map((p) => new T.Vector3(...(p as Corner))))
  s.turns.push((_, t) => strays.forEach((c, i) => { const u = ((i + 0.3) / 9) ** 1.5; const [p, d] = [off.getPointAt(u), off.getTangentAt(u)]; live.set(c, p.x, p.y + Math.sin(t * 0.4 + i * 2) * (0.5 + i * 0.4), p.z, Math.atan2(-d.x, -d.z) + Math.sin(t * 0.2 + i) * 0.05 * i, 1 + u * 0.6, 0, Math.asin(d.y) + Math.sin(t * 0.25 + i) * 0.04 * i, Math.sin(i * 7) * 0.12 * i + Math.sin(t * 0.18 + i) * 0.05) }))
  const carts = [RED, GOLD, TEAL, PLUM].map((c, i) => live.add(posed((q) => { box(q, -1.7, 0.3, -2.6, 3.4, 1.9, 5.2, c); box(q, -1.4, 1.6, 0.6, 2.8, 2.4, 0.5, CREAM); if (i === 0) { q.add(new T.ConeGeometry(1.5, 2.4, 10).rotateX(-Math.PI / 2).translate(0, 1.3, -3.7), GOLD, 40); for (const k of [-0.7, 0.7]) orb(q, k, 2.5, -2.4, 0.5, CREAM, 8) } })))
  let [mile, fast] = [0, 20]
  s.turns.push((dt) => { const o = track.at(mile); fast = Math.max(11, Math.min(60, fast + (Math.sin(o.pitch) * -32 - (fast - 26) * 0.35) * dt)); mile += fast * dt; carts.forEach((c, i) => { const a = track.at(mile - i * 6); live.set(c, a.x, a.y + 0.2, a.z, a.yaw, 1, 0, a.pitch) }); live.moved() })
  s.wall(-240, -148, 220, 1, 4)
  lot.put((q, f) => { for (let x = -348; x < -132; x += 9) { bar(q, [x, 0, -148], [x, 4, -148.8], 0.5, CREAM); f.line([x, 3.4, -148.7], [x + 9, 3.4, -148.7]) } })
  signs.push({ text: 'THE TRAIN GOES ONCE. IT HAS NOT FINISHED', high: 2, ink: '#fff3cf', under: '#a82a3c', at: [-176, 6.6, -147.4] })
  yield

  // ---------- a tent, booths, and how strong one is ----------
  lot.put((q, f) => {
    const { r } = TENT
    const n = 20
    const at = (i: number, k: number, y: number): Corner => { const a = (i / n) * TAU; return [Math.sin(a) * k, y, Math.cos(a) * k] }
    const tip: Corner = [0, 46, -7]
    for (let i = 0; i < n; i++) { const c = i % 2 ? CREAM : WINE; poly(q, [at(i, r, 0), at(i + 1, r, 0), at(i + 1, r, 14), at(i, r, 14)], c, false); q.triangles([at(i, r + 2, 13), at(i + 1, r + 2, 13), tip], i % 2 ? RED : CREAM); f.line(at(i, r, 0), at(i, r, 14)); q.line(at(i, r + 2, 13), at(i + 1, r + 2, 13)); if (i % 4 === 0) { const p = at(i, r + 13, 0); bar(q, at(i, r + 2, 13), p, 0.16, WOOD); can(q, p[0], 0, p[2], 0.5, 1, WOOD, 6) } }
    bar(q, tip, [0, 55, -7.6], 0.4, WOOD); pennant(q, 0, 54, -7.6, GOLD, 12)
    // it stands open, and it is dark in there
    poly(q, [[-4.4, 0, r + 0.3], [4.4, 0, r + 0.3], [1, 11, r + 0.4], [-1, 11, r + 0.4]], INK)
  }, TENT.x, 0, TENT.z, 0.9)
  s.things.push({ o: new T.Group(), kind: 'fixture', x: TENT.x, z: TENT.z, r: TENT.r + 1 })
  signs.push({ text: 'TONIGHT: YESTERDAY’S SHOW', high: 2.2, ink: '#fff3cf', under: DARK, at: [TENT.x + Math.sin(0.9) * 28.4, 15, TENT.z + Math.cos(0.9) * 28.4], turn: 0.9, most: 24 })
  const stands: [x: number, c: T.Color, title: string, what: string, cost: number, goods: (q: Solid) => void, lines: string[]][] = [
    [-160, TEAL, 'RINGS. THEY DO NOT COME BACK', 'three rings', 3, (q) => { for (let i = 0; i < 5; i++) { can(q, -5 + i * 2.5, 3.9, -5, 0.5, 1.7, [RED, GOLD, CREAM][i % 3], 9, 0.2) } for (let i = 0; i < 3; i++) q.add(new T.TorusGeometry(0.8, 0.14, 6, 16).rotateX(Math.PI / 2).translate(3.6, 4 + i * 0.3, -1), GOLD, 60) }, ['You throw it. It thinks about it, and goes north', 'Three in a row! All of them past the edge', 'You win a smaller ring']],
    [-184, WINE, 'GUESS YOUR AGE', 'somebody’s guess', 2, (q) => { q.add(new T.CylinderGeometry(2.1, 2.1, 0.5, 20).rotateX(Math.PI / 2).translate(0, 7, -7.6), CREAM, 40); bar(q, [0, 7, -7.2], [1.1, 8.1, -7.2], 0.2, INK); bar(q, [0, 7, -7.2], [-0.5, 5.6, -7.2], 0.2, RED) }, ['“Older than when you came in.” That is right', '“Your feet, or the rest of you?” It is a fair question, out here', '“Three weeks.” You ask since when']],
    [-208, PLUM, 'FLOSS', 'some floss', 2, (q) => { can(q, 0, 3.9, -1, 2, 1, CHROME, 18, 2.3); for (let i = 0; i < 4; i++) { bar(q, [-5.4 + i * 1.2, 3.9, -1], [-5.4 + i * 1.2, 5.6, -1.2], 0.14, WOOD); orb(q, -5.4 + i * 1.2, 6.4, -2, 0.8, [PINK, MINT][i % 2], 9) } }, ['It is all stretched out one way', 'Pink, and gone before you get to it', 'It tastes like a sound']],
  ]
  for (const [x, c, title, what, cost, goods, lines] of stands) {
    lot.put(booth(c, goods), x, 0, 62, Math.PI)
    s.wall(x, 63, 14.6, 3.4, 4); s.wall(x, 70.8, 14, 1, 11); for (const k of [-1, 1]) s.wall(x + k * 6.8, 66, 0.6, 9, 11)
    signs.push({ text: title, high: 1.6, ink: '#fff3cf', under: DARK, at: [x, 14.4, 60.6], turn: Math.PI, most: 15 }, { text: 'THIS SIDE IS CLOSED', high: 1.3, ink: '#f6e8cc', hand: true, at: [x, 7, 71.4] })
    s.act(x, 56.6, 6, `E: buy ${what}, $${cost}`, buy(cost, () => { sound.coin(); say(pick(lines)) }))
  }
  lot.put((q) => {
    box(q, -4, 0, -3, 8, 1.2, 6, WOOD); can(q, 0, 1.2, 1.6, 1.5, 0.9, RED, 14); box(q, -1.6, 1, -2.4, 3.2, 31, 1, CREAM); for (let i = 0; i < 7; i++) box(q, -1.5, 3 + i * 4, -1.42, 3, 3.4, 0.1, [TEAL, GOLD, AMBER, RED][i % 4], false)
    // the bell is gone. So is the roof of its little house
    for (const k of [-1, 1]) bar(q, [k * 1.5, 32, -2], [k * 2.6, 36, -3], 0.4, GOLD); bar(q, [3, 1.2, 1.6], [6.4, 4.2, 2.4], 0.4, WOOD); can(q, 6.6, 3.6, 2.4, 1, 1.9, INK, 10)
  }, TEST.x, 0, TEST.z)
  s.wall(TEST.x, TEST.z, 8, 6, 30)
  s.act(TEST.x, TEST.z + 7, 6, 'E: hit it, $1', buy(1, () => { sound.tock(0.2); s.later(0.5, () => sound.coin()); say(pick(['It goes up. It goes on going up', 'No bell. A long way off, somebody says ow', 'STRONGER THAN A SPOON, says the board'])) }))
  signs.push({ text: 'HOW STRONG WERE YOU?', high: 1.2, ink: '#241d30', under: '#ffc24a', at: [TEST.x, 7.4, TEST.z - 1.2], most: 8 })
  yield

  // lights from pole to pole, and a few who stayed
  const poles: Point[] = [[-142, 54], [-172, 20], [-206, 54], [-236, 18], [-270, 52], [-300, 16]]
  lot.put((q) => { for (const [x, z] of poles) { bar(q, [x, 0, z], [x, 17, z - 1.4], 0.5, WOOD); pennant(q, x, 20, z - 1.4, x % 4 ? RED : TEAL, 5) } })
  neon.put((lit, fine) => { for (let i = 1; i < poles.length; i++) { const [a, b] = [poles[i - 1], poles[i]]; bulbs(fine, lit, [a[0], 17, a[1] - 1.4], [b[0], 17, b[1] - 1.4], 11) } })
  for (const [x, z] of poles) s.wall(x, z, 1, 1, 17)
  s.lamp(-180, 20, 20, '#ffb07a', 110, 0.7)
  s.lamp(WHEEL.x, 30, WHEEL.z + 30, '#ff9ab8', 110, 0.6)
  lot.put((q) => { for (const [x, z, r] of [[-180, 34, 16], [-236, 30, 15]] as const) q.flat(ring(20, 1).map(([a, b]): Point => [x + a * r, z + b * r * 0.5]), () => 0.1, made('planks', '#a87f66', { size: 2, wear: 3 })) })
  yield
  live.build()
}
