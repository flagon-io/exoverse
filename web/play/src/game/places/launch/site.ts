/**
 * The launch site of the Altitude Administration, as it stands there for everybody: the hill with its trench, the tower, the rocket, the road
 * over the water and the building of the crew. All of it is where rules/space/launch.ts says. What moves there is in set.ts.
 */
import * as T from 'three'
import { ARM, FLAT, FREIGHT, HIGH, HILL, HOUSE, LIFT, MIRROR, ROAD, ROCKET, ROOMS, STAND, TOP, TOWER, ramp, solids, WHITE, WINDOW, YARD } from '@/rules/space/launch'
import type { Point } from '@/rules/home/plan'
import { sides } from '@/rules/places/sites'
import { made } from '@/engine/paint/finishes'
import type { Kit } from '@/scene/earth/landmarks'
import type { Corner } from '@/engine/paint/solid'
import { LAMP_PAINT } from '@/engine/paint/solid'

const { cos, sin, PI, min } = Math
const paint = (c: string) => new T.Color(c)
export const [WHITE_, APRICOT, TEAL, STEEL, DARK, RUST, SAND, GLASS] = ['#f6f2e8', '#ff8f45', '#1f5f6b', '#aeb6bd', '#2f3340', '#b4533a', '#d8cdb8', '#27465c']
/** What wears a place out that has a rocket on it every few weeks. */
const FINISH = {
  hill: made('concrete', '#cbc3b4', { size: 3, wear: 1 }), pave: made('concrete', '#d6cfc2', { size: 5 }), road: paint('#5c5f6a'), hull: made('plates', WHITE_, { size: 3 }), slim: made('plates', WHITE_, { size: 2 }),
  steel: made('plates', '#98a2ab', { size: 2, wear: 1 }), deck: made('corrugated', '#7f8a94', { size: 2 }), wall: made('corrugated', '#efe9dc', { size: 5 }), roof: made('corrugated', '#5d7f86', { size: 5 }), sand: made('cobbles', '#c9b48c', { size: 5 }),
}
const RED = paint('#c5523c')
const ring = (n: number, r: number, y: number, x = 0, z = 0, from = 0): Corner[] => Array.from({ length: n }, (_, i) => { const a = ((i + from) / n) * PI * 2; return [x + cos(a) * r, y, z + sin(a) * r] })
type V = Corner

/** The mark of the Altitude Administration: a small arrow that points up, and nothing else. On something round, at an angle from the right around to the front. */
export function mark(k: Kit, r: number, y: number, high: number, angle: number, color: T.Color, x = 0, z = 0) {
  const at = (u: number, v: number): V => { const a = angle + u / r; return [x + cos(a) * r, y + v, z + sin(a) * r] }
  const [w, h] = [high * 0.13, high * 0.52]
  const parts = 6
  // its shaft, and its head in slices, so that it lies on what is round
  for (let i = 0; i < 2; i++) { const [a, b] = [-w + i * w, i * w]; k.quad(at(a, 0), at(b, 0), at(b, h), at(a, h), color) }
  const wide = high * 0.42
  for (let i = 0; i < parts; i++) {
    const [a, b] = [-wide + (i * 2 * wide) / parts, -wide + ((i + 1) * 2 * wide) / parts]
    const top = (u: number) => h + (high - h) * (1 - Math.abs(u) / wide)
    k.quad(at(a, h), at(b, h), at(b, top(b)), at(a, top(a)), color)
  }
  k.s.line(at(-w, 0), at(w, 0), at(w, h), at(wide, h), at(wide / 2, h + (high - h) / 2), at(0, high), at(-wide / 2, h + (high - h) / 2), at(-wide, h), at(-w, h), at(-w, 0))
}
/** The same on something flat that looks to the front. */
export function flatMark(k: Kit, x: number, y: number, z: number, high: number, color: T.Color) {
  const [w, h, wide] = [high * 0.13, high * 0.52, high * 0.42]
  k.quad([x - w, y, z], [x + w, y, z], [x + w, y + h, z], [x - w, y + h, z], color)
  k.s.triangles([[x - wide, y + h, z], [x + wide, y + h, z], [x, y + high, z]], color)
  k.s.line([x - w, y, z], [x + w, y, z], [x + w, y + h, z], [x + wide, y + h, z], [x, y + high, z], [x - wide, y + h, z], [x - w, y + h, z], [x - w, y, z])
}

// ---------- the rocket ----------
const N = 32
/** A skin from ring to ring. skip: which piece of it is left open. */
function skin(k: Kit, rows: [y: number, r: number][], color: T.Color, x = 0, z = 0, skip?: (side: number) => boolean, n = N) {
  for (let j = 0; j + 1 < rows.length; j++) {
    const [low, high] = [ring(n, rows[j][1], rows[j][0], x, z), ring(n, rows[j + 1][1], rows[j + 1][0], x, z)]
    for (let i = 0; i < n; i++) if (!skip?.(i)) k.quad(low[i], low[(i + 1) % n], high[(i + 1) % n], high[i], color)
  }
}
const line = (k: Kit, r: number, y: number, x = 0, z = 0) => { const q = ring(N, r, y, x, z); k.s.line(...q, q[0]) }
function bell(k: Kit, x: number, z: number, r: number, low: number, high: number) {
  skin(k, [[low, r], [low + (high - low) * 0.4, r * 0.8], [low + (high - low) * 0.75, r * 0.5], [high, r * 0.42]], made('plates', '#7d848f'), x, z, undefined, 14)
  const q = ring(14, r, low, x, z)
  k.s.line(...q, q[0])
  // what one sees when one looks up into it
  k.s.flat(ring(14, r * 0.46, 0, x, z).map(([a, , b]): Point => [a, b]), () => low + (high - low) * 0.7, paint('#3a2f36'), true)
}
/** The first stage: five bells, four fins, and most of the rocket. */
export function first(k: Kit) {
  const { bells, foot, one, r } = ROCKET
  for (const [x, z] of [[0, 0], [8, 8], [-8, 8], [8, -8], [-8, -8]]) bell(k, x, z, 4.6, bells, foot + 3)
  k.s.flat(ring(N, r - 0.2, 0).map(([a, , b]): Point => [a, b]), () => foot + 1, paint('#4a4650'), true)
  skin(k, [[foot, r + 0.8], [foot + 16, r + 0.5], [foot + 17, r]], FINISH.steel)
  skin(k, [[foot + 17, r], [foot + 76, r]], FINISH.hull)
  skin(k, [[foot + 76, r + 0.15], [foot + 88, r + 0.15]], paint(APRICOT))
  skin(k, [[foot + 88, r], [one, r]], FINISH.hull)
  for (const y of [foot, foot + 17, foot + 76, foot + 88, one]) line(k, r + 0.2, y)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + PI / 4
    const at = (out: number, y: number, w: number): V => [cos(a) * out - sin(a) * w, y, sin(a) * out + cos(a) * w]
    const shape: [number, number][] = [[r + 0.3, foot + 40], [r + 11, foot + 12], [r + 11, foot - 1], [r + 0.3, foot + 4]]
    for (const w of [-0.7, 0.7]) { const q = shape.map(([o, y]) => at(o, y, w)); k.quad(q[0], q[1], q[2], q[3], paint(TEAL), true) }
    shape.forEach(([o, y], j) => { const [p, v] = shape[(j + 1) % 4]; k.quad(at(o, y, -0.7), at(o, y, 0.7), at(p, v, 0.7), at(p, v, -0.7), paint(APRICOT)) })
    // the pipes that run up the outside
    const b = a + PI / 4
    k.bar([cos(b) * (r + 0.6), foot + 18, sin(b) * (r + 0.6)], [cos(b) * (r + 0.6), one - 4, sin(b) * (r + 0.6)], 1.1, paint(i % 2 ? STEEL : WHITE_))
  }
  for (const a of [PI * 0.36, PI * 1.36]) mark(k, r + 0.3, foot + 96, 34, a, paint(TEAL))
}
export function second(k: Kit) {
  const { one, two, neck, r, slim } = ROCKET
  for (const [x, z] of [[0, 5], [4.4, -2.6], [-4.4, -2.6]]) bell(k, x, z, 3.2, one + 1, one + 10)
  skin(k, [[one, r], [one + 12, r]], paint(TEAL))
  skin(k, [[one + 12, r], [two, r]], FINISH.hull)
  skin(k, [[two, r], [neck, slim]], FINISH.hull)
  for (const y of [one + 12, two]) line(k, r + 0.1, y)
  line(k, slim + 0.1, neck)
  k.s.flat(ring(N, r - 0.2, 0).map(([a, , b]): Point => [a, b]), () => one + 8, paint('#4a4650'), true)
  // numbers in the way that ships have them: a ladder of ticks
  for (let i = 0; i < 14; i++) k.quad(...([[r + 0.2, 0], [r + 0.2, i % 5 ? 0.12 : 0.24], [r + 0.2, i % 5 ? 0.12 : 0.24], [r + 0.2, 0]].map(([q, a], j): V => [cos(a + 1.9) * q, one + 18 + i * 4 + (j > 1 ? 0.8 : 0), sin(a + 1.9) * q]) as [V, V, V, V]), paint(DARK))
}
/** The hatch, by which pieces of the skin it is, counted from the right around over the front. */
const HATCH = (i: number) => i === 14 || i === 15
const LOOKS = (i: number) => i === 16 || i === 17
/** What gets to the moon: the part with the legs folded in, the cabin on it, and the nose. open: the hatch. */
export function third(k: Kit, open = true) {
  const { neck, lander, capsule, nose, top, slim } = ROCKET
  skin(k, [[neck, slim], [lander - 2, slim]], made('plates', '#e9b84a', { size: 2 }))
  for (const y of [neck + 1, lander - 2]) line(k, slim + 0.1, y)
  for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2 + PI / 4; k.bar([cos(a) * (slim + 0.7), neck + 4, sin(a) * (slim + 0.7)], [cos(a) * (slim + 0.7), lander - 4, sin(a) * (slim + 0.7)], 1.6, paint(STEEL)) }
  skin(k, [[lander - 2, slim], [HIGH, slim]], FINISH.slim)
  skin(k, [[HIGH, slim], [HIGH + 7.4, slim]], FINISH.slim, 0, 0, open ? HATCH : undefined)
  skin(k, [[HIGH + 7.4, slim], [capsule, slim]], FINISH.slim)
  skin(k, [[capsule, slim + 0.1], [capsule + 2, slim - 0.3]], paint(APRICOT))
  skin(k, [[capsule + 2, slim - 0.3], [nose - 8, slim * 0.72], [nose, slim * 0.3], [nose + 3, 0.9]], FINISH.slim)
  for (const y of [lander - 2, capsule, capsule + 2]) line(k, slim + 0.1, y)
  k.bar([0, nose + 2, 0], [0, top, 0], 0.7, paint(RUST))
  k.s.add(new T.SphereGeometry(1, 10, 8).translate(0, top, 0), paint(APRICOT), 60)
  // the one round window
  const a = ((LOOKS(16) ? 17 : 16) / N) * PI * 2
  const [c, s] = [cos(a), sin(a)]
  const disc = (r: number, out: number, color: T.Color) => { const q = Array.from({ length: 20 }, (_, i): V => { const b = (i / 20) * PI * 2; const u = cos(b) * r; return [c * (slim + out) - s * u, HIGH + 4.6 + sin(b) * r, s * (slim + out) + c * u] }); q.slice(2).forEach((p, i) => k.s.triangles([q[0], q[i + 1], p], color)); k.s.line(...q, q[0]) }
  disc(2.8, 0.15, paint(STEEL)); disc(2.1, 0.3, paint(GLASS))
  mark(k, slim + 0.15, HIGH - 0.5 + 9, 6, PI * 0.36, paint(TEAL))
}

/** The same on its legs, as it stands on the moon: its floor is at 0, and the ground so far under that. The hatch and the window are where they are inside. */
export function landerOutside(k: Kit, legs: number) {
  const r = 8.4
  const [gold, h, w] = [made('plates', '#e9b84a', { size: 2 }), PI - 0.3, Math.atan2(WINDOW.z, WINDOW.x)]
  skin(k, [[-1, r], [9.6, r]], FINISH.slim); skin(k, [[9.6, r + 0.1], [10.8, r - 0.2]], paint(APRICOT)); skin(k, [[10.8, r - 0.2], [14.4, r * 0.55], [15.6, 1.4], [15.8, 0.1]], FINISH.slim)
  for (const y of [-1, 9.6, 10.8]) line(k, r + 0.1, y)
  // what carries it: eight corners, wrapped in gold
  skin(k, [[-6.4, 8.2], [-5.6, 9.4], [-1.6, 9.4], [-1, r]], gold, 0, 0, undefined, 8)
  k.s.flat(ring(8, 8.2, 0).map(([a, , b]): Point => [a, b]), () => -6.4, paint('#6d5a34'), true)
  for (const y of [-5.6, -1.6]) { const q = ring(8, 9.45, y); k.s.line(...q, q[0]) }
  bell(k, 0, 0, 2.6, -8.2, -5.8)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + PI / 4 + 0.25
    const at = (out: number, y: number, s = 0): V => [cos(a) * out - sin(a) * s, y, sin(a) * out + cos(a) * s]
    k.bar(at(8.8, -1.8), at(14.6, 0.5 - legs), 0.7, paint(STEEL)); for (const s of [-3, 3]) k.bar(at(8, -5.4, s), at(13, 2 - legs), 0.4, paint(STEEL))
    const [x, , z] = at(14.8, 0); k.drum(x, z, 1.9, -0.1 - legs, 0.45 - legs, gold, 12)
  }
  // the hatch, a porch, and a ladder that is always one step too short
  const out = (d: number, y: number, s = 0): V => [cos(h) * d - sin(h) * s, y, sin(h) * d + cos(h) * s]
  const oval = (a: number, b: number, d: number, c: T.Color) => { const q = Array.from({ length: 20 }, (_, i): V => out(r + d, 3.7 + sin((i / 20) * PI * 2) * b, cos((i / 20) * PI * 2) * a)); q.slice(2).forEach((p, i) => k.s.triangles([q[0], q[i + 1], p], c)); k.s.line(...q, q[0]) }
  oval(2.8, 3.75, 0.12, paint(APRICOT)); oval(2.35, 3.3, 0.22, paint('#d8d0bf'))
  k.quad(out(r - 0.4, 0, -2), out(r - 0.4, 0, 2), out(r + 2.2, 0, 2), out(r + 2.2, 0, -2), paint(STEEL), true)
  for (const s of [-1, 1]) { k.bar(out(r + 2, 3.2, s * 1.9), out(r + 4.6, 0.6 - legs, s * 1.1), 0.24, paint('#ffd35a')); k.bar(out(r, 3.2, s * 1.9), out(r + 2, 3.2, s * 1.9), 0.24, paint('#ffd35a')) }
  for (let i = 1; i < 9; i++) { const v = i / 9; const [d, y, s] = [r + 2.3 + 2.3 * v, -(legs - 0.6) * v + 0.4, 1.7 - 0.6 * v]; k.bar(out(d, y, -s), out(d, y, s), 0.22, paint(STEEL)) }
  // the window
  const round = (rr: number, d: number, c: T.Color) => { const q = Array.from({ length: 20 }, (_, i): V => { const b = (i / 20) * PI * 2; const u = cos(b) * rr; return [cos(w) * (r + d) - sin(w) * u, WINDOW.y + sin(b) * rr, sin(w) * (r + d) + cos(w) * u] }); q.slice(2).forEach((p, i) => k.s.triangles([q[0], q[i + 1], p], c)); k.s.line(...q, q[0]) }
  round(2.6, 0.15, paint(STEEL)); round(2.05, 0.28, paint(GLASS))
  mark(k, r + 0.12, 3, 5, PI * 0.42, paint(TEAL)); mark(k, r + 0.12, 3, 5, PI * 1.6, paint(TEAL))
}

// ---------- the tower ----------
/** A mast of four legs that lean in, with crosses between them. */
function mast(k: Kit, x: number, z: number, low: number, high: number, foot: number, head: number, each: number, color: T.Color, thick = 0.9) {
  const half = (y: number) => foot + ((head - foot) * (y - low)) / (high - low)
  const corner = (i: number, y: number): V => { const h = half(y); return [x + (i === 0 || i === 3 ? -h : h), y, z + (i < 2 ? -h : h)] }
  const n = Math.max(1, Math.round((high - low) / each))
  for (let i = 0; i < 4; i++) {
    k.bar(corner(i, low), corner(i, high), thick, color)
    for (let j = 0; j < n; j++) { const [a, b] = [low + ((high - low) * j) / n, low + ((high - low) * (j + 1)) / n]; k.bar(corner(i, a), corner((i + 1) % 4, b), thick * 0.55, color); k.bar(corner(i, b), corner((i + 1) % 4, b), thick * 0.55, color) }
  }
}
export function tower(k: Kit) {
  const { x0, x1, z0, z1, top, deck } = TOWER
  const [steel, dark] = [RED, paint('#8d3f34')]
  for (const x of [x0 + 1, x1 - 1]) for (const z of [z0 + 1, z1 - 1]) k.box(x, z, 2, 2, TOP, top, steel)
  const levels: number[] = []
  for (let y = HIGH; y > TOP + 12; y -= deck) levels.unshift(y)
  for (let y = HIGH + deck; y < top; y += deck) levels.push(y)
  levels.push(top)
  let last = TOP
  levels.forEach((y, n) => {
    // a floor, a rail around it, and crosses down to the one below
    const main = y === HIGH
    k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y - 0.8, y, main ? FINISH.deck : paint(n % 2 ? '#7f8a94' : '#8b959e'))
    const rail = (a: V, b: V) => { for (const h of [1.8, 3.6]) k.bar([a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], 0.22, paint(main ? '#ffd35a' : '#c9ccd0')); const m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 6)); for (let i = 0; i <= m; i++) { const [x, z] = [a[0] + ((b[0] - a[0]) * i) / m, a[2] + ((b[2] - a[2]) * i) / m]; k.bar([x, y, z], [x, y + 3.6, z], 0.22, paint(main ? '#ffd35a' : '#c9ccd0')) } }
    const c: V[] = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]
    if (y < top) {
      rail(c[0], c[1]); rail(c[0], c[3])
      if (main) { rail(c[1], [x1, y, ARM.z0]); rail([x1, y, ARM.z1], c[2]) } else rail(c[1], c[2])
      rail(c[3], [LIFT.x - LIFT.half, y, z1]); rail([LIFT.x + LIFT.half, y, z1], c[2])
    }
    const cross = (a: Point, b: Point) => { k.bar([a[0], last, a[1]], [b[0], y - 0.8, b[1]], 0.8, dark); k.bar([b[0], last, b[1]], [a[0], y - 0.8, a[1]], 0.8, dark) }
    cross([x0 + 1, z0 + 1], [x1 - 1, z0 + 1])
    cross([x0 + 1, z0 + 1], [x0 + 1, z1 - 1])
    // where the arms are nothing is in the way
    if (n % 2 === 0 && y !== HIGH && y !== HIGH + deck) cross([x1 - 1, z0 + 1], [x1 - 1, z1 - 1])
    last = y
  })
  // the rails of the lift, outside on the front, and its wheel
  for (const s of [-1, 1]) for (const d of [-1, 1]) k.box(LIFT.x + s * (LIFT.half + 0.5), LIFT.z + d * (LIFT.half + 0.3), 0.7, 0.7, TOP, HIGH + 20, paint(STEEL))
  for (let y = TOP + 16; y < HIGH + 20; y += 16) for (const s of [-1, 1]) k.bar([LIFT.x + s * (LIFT.half + 0.5), y, LIFT.z - LIFT.half], [LIFT.x + s * (LIFT.half + 0.5), y, LIFT.z + LIFT.half], 0.4, paint(STEEL))
  k.box(LIFT.x, LIFT.z, 12, 11, HIGH + 20, HIGH + 25, paint(APRICOT))
  // the crane on top, and what lightning is asked to hit instead
  k.box(-48, 0, 12, 12, top, top + 10, paint('#ffd35a'))
  k.bar([-48, top + 9, 0], [14, top + 15, 0], 2.2, paint('#ffd35a')); k.bar([-48, top + 9, 0], [-72, top + 11, 0], 2.2, paint('#ffd35a'))
  mast(k, -48, 0, top + 10, top + 58, 3, 0.7, 12, paint(STEEL), 0.7)
  // pipes from the ground to the rocket, which fall away when it leaves
  for (const [y, z] of [[HIGH - 2 * deck, -8], [HIGH - 4 * deck, 8], [HIGH - 7 * deck, -8]]) { k.box(-22, z, 17, 5, y - 1, y, FINISH.deck); for (const h of [0.6, 1.8]) k.bar([-31, y + h, z], [-15.5, y + h, z], 1, paint(h > 1 ? APRICOT : WHITE_)) }
}
/** The arm that swings away, with the white room on its end. The hinge is at the tower. */
export function arm(k: Kit) {
  const h = HIGH
  const [mid, long] = [(ARM.x0 + ARM.x1) / 2, ARM.x1 - ARM.x0]
  k.box(mid, 3, long, 6, h - 1, h, FINISH.deck)
  for (const z of [ARM.z0 + 0.15, ARM.z1 - 0.15]) {
    for (const y of [1.8, 3.6, 9]) k.bar([ARM.x0, h + y, z], [ARM.x1, h + y, z], 0.26, paint('#ffd35a'))
    for (let i = 0; i <= 3; i++) k.bar([ARM.x0 + (long * i) / 3, h, z], [ARM.x0 + (long * i) / 3, h + 9, z], 0.3, paint('#ffd35a'))
    k.bar([ARM.x0, h - 7, z], [ARM.x1, h - 1, z], 0.7, RED)
  }
  const { x0, x1, z0, z1 } = WHITE
  const wall = made('tile', '#fbf8f0', { size: 3 })
  const clean = paint('#f7f3ea')
  k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, h - 1, h, paint('#e6e0d2'))
  k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 + 0.6, z1 - z0 + 0.6, h + 9, h + 9.8, clean)
  for (const z of [z0 + 0.2, z1 - 0.2]) k.box((x0 + x1) / 2, z, x1 - x0, 0.4, h, h + 9, wall)
  for (const x of [x0 + 0.2, x1 - 0.2]) { k.box(x, (z0 + 0.4) / 2, 0.4, 0.4 - z0, h, h + 9, clean); k.box(x, (z1 + 5.6) / 2, 0.4, z1 - 5.6, h, h + 9, clean); k.box(x, 3, 0.4, 5.2, h + 7.6, h + 9, clean) }
  // a lamp, a clock without hands, and shoes that somebody has to leave here
  k.box((x0 + x1) / 2, 3, 6, 1.4, h + 8.8, h + 9, LAMP_PAINT)
  k.box(x0 + 3, z0 + 1.2, 4, 1.4, h, h + 1.6, paint(TEAL))
  for (let i = 0; i < 4; i++) k.box(x0 + 1.7 + i * 0.9, z0 + 1.2, 0.36, 0.9, h + 1.6, h + 2, paint(i % 2 ? '#8a5a3a' : DARK))
  // the soft end that lies on the rocket
  for (const z of [z0 + 0.1, z1 - 0.1]) k.box(x1 + 0.2, z, 0.8, 0.8, h - 0.6, h + 9.4, paint(APRICOT))
}

// ---------- the ground ----------
/** A plate of ground whose sides slope down into the water, or into the grass. */
function island(k: Kit, x0: number, x1: number, z0: number, z1: number, high: number, top: T.Color, side: T.Color, out = 16) {
  const y = -9
  const a: V[] = [[x0, high, z0], [x1, high, z0], [x1, high, z1], [x0, high, z1]]
  const b: V[] = [[x0 - out, y, z0 - out], [x1 + out, y, z0 - out], [x1 + out, y, z1 + out], [x0 - out, y, z1 + out]]
  k.quad(a[0], a[1], a[2], a[3], top)
  a.forEach((p, i) => k.quad(p, a[(i + 1) % 4], b[(i + 1) % 4], b[i], side))
  k.s.line(...a, a[0])
}
const truck = (k: Kit, x: number, z: number, turn: number, body: string) => {
  const at = (u: number, v: number): Point => { const a = (turn * PI) / 180; return [x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a)] }
  const b = (u: number, v: number, w: number, d: number, low: number, high: number, c: T.Color, solid = false) => { const [p, q] = at(u, v); k.box(p, q, w, d, FLAT + low, FLAT + high, c, solid, turn) }
  b(0, -7.4, 7.6, 5.4, 1.4, 7.8, paint(body)); b(0, -10.15, 6.6, 0.12, 4.2, 7, paint(GLASS)); b(0, 3.4, 7.8, 15, 1.8, 9.4, made('corrugated', '#f1ece0', { size: 3 })); b(0, 0, 7.8, 22, 0, 9, paint(body), false)
  k.solid([[-4, -10], [4, -10], [4, 11], [-4, 11]].map(([u, v]) => at(u, v)), 0, FLAT + 9)
}
function lampPost(k: Kit, x: number, z: number, high: number, towards: number) {
  k.bar([x, 0, z], [x, high, z], 0.9, paint(STEEL)); k.bar([x, high - 0.4, z], [x + towards * 7, high, z], 0.5, paint(STEEL)); k.box(x + towards * 6.5, z, 3.4, 1.2, high - 0.9, high - 0.2, LAMP_PAINT)
}
/** Lamps in rows on a mast, that all look at the rocket. */
function floodlight(k: Kit, x: number, z: number, high: number) {
  mast(k, x, z, FLAT, high, 7, 3, 20, paint('#8b959e'), 0.9)
  const to = new T.Vector3(-x, 150 - high, -z).normalize()
  const across = new T.Vector3(-to.z, 0, to.x).normalize()
  const up = across.clone().cross(to)
  const at = (u: number, v: number, w: number): V => [x + across.x * u + up.x * v + to.x * w, high + 6 + across.y * u + up.y * v + to.y * w, z + across.z * u + up.z * v + to.z * w]
  const plate = (u: number, v: number, hw: number, hh: number, w: number, c: T.Color) => k.quad(at(u - hw, v - hh, w), at(u + hw, v - hh, w), at(u + hw, v + hh, w), at(u - hw, v + hh, w), c, true)
  plate(0, 0, 10, 7, 0, paint(DARK))
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) plate(-7.2 + i * 4.8, -4.4 + j * 4.4, 1.9, 1.7, 0.5, LAMP_PAINT)
}
function ground(k: Kit) {
  const [sand, grass] = [paint('#cdb98d'), paint('#8fa862')]
  island(k, HILL.x0 - 40, HILL.x1 + 40, HILL.z0 - 40, YARD.z0, FLAT, FINISH.pave, sand)
  island(k, YARD.x0, YARD.x1, YARD.z0 - 0.5, YARD.z1, FLAT + 0.03, FINISH.pave, sand)
  // the hill: four walls of concrete with a trench through them
  const { x0, x1, z0, z1 } = HILL
  const block = (a: number, b: number, c: number, d: number, low = 0) => k.s.prism([[a, c], [b, c], [b, d], [a, d]], low, TOP, FINISH.pave, FINISH.hill)
  block(x0, x1, 16, z1); block(x0, x1, z0, -16); block(x0, -20, -16, 16); block(-20, 24, -16, 16, TOP - 3)
  k.quad([-19.9, FLAT + 0.1, -16], [x1, FLAT + 0.1, -16], [x1, FLAT + 0.1, 16], [-19.9, FLAT + 0.1, 16], made('concrete', '#4d4a50', { size: 3, wear: 3 }))
  // what sends the fire to the side: a ramp of iron that has seen it all
  k.s.triangles([[-19.8, TOP - 3, -15.8], [30, FLAT + 0.2, -15.8], [30, FLAT + 0.2, 15.8], [-19.8, TOP - 3, -15.8], [30, FLAT + 0.2, 15.8], [-19.8, TOP - 3, 15.8]], made('plates', '#6b5650', { size: 3, wear: 3 }))
  for (const z of [-16, 16]) k.quad([24, TOP + 0.05, z - 0.8], [x1, TOP + 0.05, z - 0.8], [x1, TOP + 0.05, z + 0.8], [24, TOP + 0.05, z + 0.8], paint('#ffc53d'))
  // what holds it down until it is time
  for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2 + PI / 4; const [x, z] = [cos(a) * 21, sin(a) * 21]; k.box(x, z, 6, 6, TOP, TOP + 9, FINISH.steel, true, 45); k.bar([x, TOP + 9, z], [cos(a) * 16, ROCKET.foot + 3, sin(a) * 16], 2, paint('#ffc53d')) }
  k.s.flat(ring(28, 13, 0).map(([a, , b]): Point => [a, b]), () => TOP + 0.08, paint('#37333b'))
  // the ramp, and the two tracks on it: something very heavy came this way, slowly
  const long = ramp()
  const slope = (z: number) => TOP + ((FLAT - TOP) * (z - z1)) / (HILL.ramp - z1) + 0.12
  const [a, b, h] = [long[0].z0, long.at(-1)!.z1, HILL.half]
  k.quad([-h, slope(a), a], [h, slope(a), a], [h, slope(b), b], [-h, slope(b), b], FINISH.hill, true)
  for (const s of [-1, 1]) {
    k.s.triangles([[s * h, 0, a], [s * h, slope(a), a], [s * h, slope(b), b]], FINISH.hill)
    k.quad([s * 26, slope(a) + 0.06, a], [s * 11, slope(a) + 0.06, a], [s * 11, slope(b) + 0.06, b], [s * 26, slope(b) + 0.06, b], FINISH.sand)
    for (const z of [z1, -z1]) if (z > 0) k.quad([s * 26, TOP + 0.06, 30], [s * 11, TOP + 0.06, 30], [s * 11, TOP + 0.06, z], [s * 26, TOP + 0.06, z], FINISH.sand)
  }
  // on they go, to the hall where rockets are put together
  const y = FLAT + 0.1
  island(k, 130, 760, 268, 352, FLAT, paint('#b9ac8c'), sand)
  for (const s of [0, 1]) k.quad([-26 + s * 37, y, 250], [-11 + s * 37, y, 250], [-11 + s * 37, y, 336 - s * 37], [-26 + s * 37, y, 336 - s * 37], FINISH.sand), k.quad([-26 + s * 37, y + 0.02, 321 - s * 37], [760, y + 0.02, 321 - s * 37], [760, y + 0.02, 336 - s * 37], [-26 + s * 37, y + 0.02, 336 - s * 37], FINISH.sand)
  // the road, which knows only one direction
  const r = ROAD.half
  island(k, -r, r, ROAD.from, ROAD.to, FLAT, FINISH.road, sand, 13)
  for (const s of [-1, 1]) k.quad([s * (r - 1), y, ROAD.from], [s * (r - 1.5), y, ROAD.from], [s * (r - 1.5), y, ROAD.to], [s * (r - 1), y, ROAD.to], paint('#f0eadb'))
  for (let z = ROAD.from + 20; z < ROAD.to; z += 60) k.quad([-0.35, y, z], [0.35, y, z], [0.35, y, z + 24], [-0.35, y, z + 24], paint('#ffd35a'))
  for (let z = ROAD.from + 160, i = 0; z < ROAD.to - 100; z += 300, i++) lampPost(k, (i % 2 ? 1 : -1) * (r + 1), z, 26, i % 2 ? -1 : 1)
  // the stand across the water: a lawn, and benches in five rows
  island(k, STAND.x0, STAND.x1, STAND.z0, STAND.z1, FLAT, grass, sand)
  k.quad([-60, y, STAND.z0 + 3], [60, y, STAND.z0 + 3], [60, y, STAND.z0 + 46], [-60, y, STAND.z0 + 46], FINISH.pave)
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { k.box(s * 48, STAND.z0 + 62 + i * 4.4, 50, 4.4, FLAT, FLAT + 0.9 + i * 0.95, paint(i % 2 ? '#c9d0d4' : '#b9c1c7'), true); k.box(s * 48, STAND.z0 + 62.8 + i * 4.4, 50, 1.3, FLAT + 0.9 + i * 0.95, FLAT + 2.2 + i * 0.95, made('planks', '#c98d52', { turn: 90 }), true) }
  for (let x = -56; x <= 56; x += 8) k.bar([x, FLAT, STAND.z0 + 4], [x, FLAT + 3.5, STAND.z0 + 4], 0.3, paint(STEEL))
  for (const h of [1.8, 3.5]) k.bar([-56, FLAT + h, STAND.z0 + 4], [-14, FLAT + h, STAND.z0 + 4], 0.3, paint(STEEL)), k.bar([14, FLAT + h, STAND.z0 + 4], [56, FLAT + h, STAND.z0 + 4], 0.3, paint(STEEL))
  for (const s of [-1, 1]) k.solid([[s * 14, STAND.z0 + 3.6], [s * 56, STAND.z0 + 3.6], [s * 56, STAND.z0 + 4.4], [s * 14, STAND.z0 + 4.4]], FLAT, FLAT + 3.6)
  // the frame of the clock that counts down; its numbers are in set.ts
  k.box(-36, STAND.z0 + 1.4, 26, 1.6, FLAT, FLAT + 2, paint(TEAL)); k.box(-36, STAND.z0 + 1.4, 26, 1.4, FLAT + 2, FLAT + 9, paint('#1c2430'), true); k.box(-36, STAND.z0 + 1.4, 27, 2, FLAT + 9, FLAT + 9.8, paint(APRICOT))
  // a place that sells coffee, and a bunker with a slit for whoever would rather not
  k.box(70, STAND.z0 + 26, 18, 14, FLAT, FLAT + 10, made('planks', '#4f9aa3'), true); k.box(70, STAND.z0 + 26, 20, 17, FLAT + 10, FLAT + 10.8, paint(APRICOT)); k.box(60.9, STAND.z0 + 26, 0.3, 9, FLAT + 3.6, FLAT + 8, paint(GLASS)); k.box(59.6, STAND.z0 + 26, 2.6, 9.6, FLAT + 3.2, FLAT + 3.6, made('wood', '#c98d52', { turn: 90 }))
  k.box(-72, STAND.z0 + 26, 22, 18, FLAT, FLAT + 8, FINISH.hill, true); k.box(-72, STAND.z0 + 16.9, 15, 0.3, FLAT + 4.6, FLAT + 6, paint(DARK)); k.box(-72, STAND.z0 + 26, 25, 21, FLAT + 8, FLAT + 9.4, FINISH.hill)
  for (const x of [-18, 18]) { k.bar([x, 0, STAND.z0 + 8], [x, 34, STAND.z0 + 8], 0.6, paint(WHITE_)) }
}
/** The hall, the tanks, the tower full of water and the masts around it. */
function around(k: Kit) {
  // the hall: 30 stories, with doors as high as itself
  island(k, 700, 1130, 90, 520, FLAT, FINISH.pave, paint('#cdb98d'))
  const [x, z, w, d, high] = [920, 300, 330, 300, 400]
  k.box(x, z, w, d, FLAT, high, made('corrugated', '#efe9dc', { size: 8 })); k.solid([[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]], 0, high)
  k.box(x, z, w + 6, d + 6, high, high + 6, paint('#5d7f86'))
  for (let i = 0; i < 9; i++) k.quad([x - w / 2 - 0.6, FLAT + i * 42, z - 40], [x - w / 2 - 0.6, FLAT + i * 42, z + 40], [x - w / 2 - 0.6, FLAT + i * 42 + 38, z + 40], [x - w / 2 - 0.6, FLAT + i * 42 + 38, z - 40], made('corrugated', i % 2 ? '#c3cdd0' : '#d0d9db', { size: 8, turn: 90 }), true)
  flatMark(k, x, 120, z + d / 2 + 0.8, 220, paint(APRICOT)); for (const s of [-1, 1]) k.box(x + s * 120, z + d / 2, 20, 2, FLAT, high - 20, paint(TEAL))
  k.box(x + 190, z + 60, 60, 160, FLAT, 90, made('plaster', '#d8cdb8')); k.box(x + 190, z + 60, 62, 162, 90, 94, paint('#5d7f86'))
  // what it drinks: two balls that are colder than anything around, and the pipes from there
  for (const [a, b, r, c] of [[-215, -70, 27, WHITE_], [-215, 20, 22, '#ffe2bd']] as const) {
    island(k, a - 40, a + 40, b - 40, b + 40, FLAT, FINISH.pave, paint('#cdb98d'), 10)
    k.s.add(new T.SphereGeometry(r, 26, 18).translate(a, r + 14, b), made('plates', c, { size: 5 }), 60)
    for (let i = 0; i < 8; i++) { const t = (i / 8) * PI * 2; k.bar([a + cos(t) * r * 0.95, 0, b + sin(t) * r * 0.95], [a + cos(t) * r * 0.95, r + 12, b + sin(t) * r * 0.95], 1.6, paint(STEEL)) }
    k.solid([[a - r, b - r], [a + r, b - r], [a + r, b + r], [a - r, b + r]], 0, 60)
    k.bar([a + r, 6, b], [HILL.x0, 6, b], 2.2, paint(c)); k.bar([a + r, 6, b + 4], [HILL.x0, 6, b + 4], 1.2, paint(APRICOT))
  }
  // water, for the noise: it is let go under the engines, or they would shake themselves to pieces
  const [u, v] = [150, -70]
  for (let i = 0; i < 6; i++) { const t = (i / 6) * PI * 2; k.bar([u + cos(t) * 24, 0, v + sin(t) * 24], [u + cos(t) * 15, 210, v + sin(t) * 15], 2.4, paint(WHITE_)); for (const y of [60, 120, 175]) { const o = (yy: number) => 24 - (9 * yy) / 210; const s = ((i + 1) / 6) * PI * 2; k.bar([u + cos(t) * o(y), y, v + sin(t) * o(y)], [u + cos(s) * o(y), y, v + sin(s) * o(y)], 1.1, paint(WHITE_)) } }
  k.drum(u, v, 4, 0, 212, paint(TEAL), 12)
  k.loft([[204, 6], [212, 22], [226, 28], [244, 28], [258, 21], [266, 5]].map(([y, r]) => ring(24, r, y, u, v)), made('plates', WHITE_, { size: 5 }), false)
  mark(k, 28.3, 226, 18, PI * 0.55, paint(TEAL), u, v); line(k, 28.1, 226, u, v); line(k, 28.1, 244, u, v)
  k.solid([[u - 22, v - 22], [u + 22, v - 22], [u + 22, v + 22], [u - 22, v + 22]], 0, 260)
  // three masts that catch the lightning
  for (const [a, b] of [[-150, 150], [150, 150], [30, -150]]) { mast(k, a, b, 0, 430, 11, 2.4, 36, paint('#a7b0b7'), 1.3); k.bar([a, 430, b], [a, 520, b], 1.4, paint(WHITE_)); k.solid([[a - 11, b - 11], [a + 11, b - 11], [a + 11, b + 11], [a - 11, b + 11]], 0, 30) }
  for (const [a, b] of [[-122, 60], [122, 60], [122, -122], [-122, -122]]) floodlight(k, a, b, 92)
}
/** Where the other one goes up. */
function other(k: Kit) {
  const { x, z } = FREIGHT
  island(k, x - 110, x + 110, z - 110, z + 110, FLAT, FINISH.pave, paint('#cdb98d'))
  k.s.prism(([[-60, -60], [60, -60], [60, 60], [-60, 60]] as Point[]).map(([a, b]): Point => [x + a, z + b]), 0, 20, FINISH.pave, FINISH.hill)
  mast(k, x - 34, z, 20, 270, 10, 8, 26, RED, 1.6)
  for (const y of [90, 160, 225]) k.box(x - 20, z, 22, 5, y, y + 1.4, FINISH.deck)
  for (const [a, b] of [[-90, 90], [90, -90]]) { mast(k, x + a, z + b, 0, 300, 9, 2, 34, paint('#a7b0b7'), 1.2); k.bar([x + a, 300, z + b], [x + a, 360, z + b], 1.2, paint(WHITE_)) }
}

// ---------- the building of the crew ----------
function house(k: Kit) {
  const { x0, x1, z0, z1, high } = HOUSE
  /** One side of it, with the ways through its rooms cut out. */
  const wall = (a: Point, b: Point, holes: [number, number, number][]) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [u, v] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
    const at = (l: number, y: number): V => [a[0] + u * l, y, a[1] + v * l]
    const piece = (from: number, to: number, low: number, top: number) => { if (to - from > 0.01) for (const [p, q, c] of [[0, FLAT + 3, paint(TEAL)], [FLAT + 3, high, FINISH.wall]] as const) { const [m, n] = [Math.max(low, p), min(top, q)]; if (n > m) k.quad(at(from, m), at(to, m), at(to, n), at(from, n), c) } }
    let last = 0
    for (const [from, to, top] of [...holes].sort((p, q) => p[0] - q[0])) { piece(last, from, 0, high); piece(from, to, top, high); last = to }
    piece(last, long, 0, high)
    k.s.line(at(0, 0), at(0, high), at(long, high), at(long, 0))
  }
  const gap = (id: string, side: number) => { const r = ROOMS.find((o) => o.id === id)!; const g = sides(r)[side].gaps[0]; const p = sides(r)[side]; return { x: p.a[0] + p.u * g.from, z: p.a[1] + p.v * g.from, x2: p.a[0] + p.u * g.to, z2: p.a[1] + p.v * g.to, top: r.y + g.top } }
  const [f, s, w] = [gap('front door', 2), gap('side door', 3), gap('way out', 0)]
  wall([x0, z1], [x1, z1], [[min(f.x, f.x2) - x0, Math.max(f.x, f.x2) - x0, f.top]])
  wall([x0, z0], [x1, z0], [[min(w.x, w.x2) - x0, Math.max(w.x, w.x2) - x0, w.top]])
  wall([x0, z0], [x0, z1], [[min(s.z, s.z2) - z0, Math.max(s.z, s.z2) - z0, s.top]])
  wall([x1, z0], [x1, z1], [])
  k.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 + 5, z1 - z0 + 5, high, high + 1.6, FINISH.roof)
  // windows that only look like it, where there is no room behind them
  const pane = (x: number, z: number, w_: number, out: number) => { k.box(x, z, w_, 0.3, FLAT + 4.4, FLAT + 9.4, paint(GLASS)); k.box(x, z + out * 0.12, w_ + 1, 0.24, FLAT + 3.8, FLAT + 4.4, paint(WHITE_)) }
  for (const x of [-38, -28, 32, 42]) pane(x, z1 + 0.2, 6, 1)
  for (const x of [14, 26, 38]) pane(x, z0 - 0.2, 7, -1)
  k.box(0, z1 + 5, 22, 10, FLAT + 11, FLAT + 12, paint(APRICOT)); for (const x of [-10, 10]) k.box(x, z1 + 9, 0.7, 0.7, FLAT, FLAT + 11, paint(STEEL), true)
  flatMark(k, 24, FLAT + 10.4, z1 + 0.4, 5, paint(APRICOT))
  // dishes and boxes on the roof, as on every roof where something is measured
  k.box(20, 470, 12, 9, high + 1.6, high + 6, FINISH.steel); k.box(-20, 490, 8, 8, high + 1.6, high + 5, FINISH.steel); k.s.add(new T.SphereGeometry(6, 18, 6, 0, PI * 2, 0, PI * 0.34).rotateX(2.2).translate(30, high + 12, 500), paint(WHITE_), 30); k.bar([30, high, 500], [30, high + 10, 500], 1, paint(STEEL))
  // the yard: trucks, barrels, a bench and a bush in a pot
  truck(k, 74, 470, 8, APRICOT); truck(k, 92, 466, 2, TEAL); truck(k, -96, 330, -80, '#e0b23a')
  for (const [x, z, c] of [[60, 420, '#d9503c'], [64, 424, '#3f7fd0'], [58, 426, '#e8b83c']] as const) { k.drum(x, z, 1.5, FLAT, FLAT + 4, paint(c), 14); k.solid([[x - 1.5, z - 1.5], [x + 1.5, z - 1.5], [x + 1.5, z + 1.5], [x - 1.5, z + 1.5]], FLAT, FLAT + 4) }
  for (const x of [-14, 14]) { k.drum(x, z1 + 4, 1.6, FLAT, FLAT + 2.4, made('plaster', '#c98d52'), 14, 2); k.s.add(new T.IcosahedronGeometry(2.2, 1).translate(x, FLAT + 4, z1 + 4), paint('#5f8f4f'), 60); k.solid([[x - 1.8, z1 + 2.2], [x + 1.8, z1 + 2.2], [x + 1.8, z1 + 5.8], [x - 1.8, z1 + 5.8]], FLAT, FLAT + 4) }
  // where the bus stops
  k.quad([-13, FLAT + 0.12, 556], [13, FLAT + 0.12, 556], [13, FLAT + 0.12, 604], [-13, FLAT + 0.12, 604], FINISH.road); k.s.line([-13, FLAT + 0.14, 556], [13, FLAT + 0.14, 556])
  void MIRROR
}

export function launchpad(k: Kit) {
  ground(k); around(k); other(k); house(k); tower(k); arm(k)
  first(k); second(k); third(k)
  k.blocks.push(...solids())
  k.solid(ring(12, ROCKET.r + 1, 0).map(([x, , z]): Point => [x, z]), TOP, HIGH - 8)
}
/** From across the water: the same outline, and a tenth of it. */
export function launchpadFar(k: Kit) {
  const lat = (x: number, z: number, low: number, high: number, a: number, b: number, c: T.Color, thick = 1.6) => mast(k, x, z, low, high, a, b, 46, c, thick)
  ground(k)
  const { bells, foot, one, two, neck, lander, capsule, nose, top, r, slim } = ROCKET
  const body = (x: number, z: number, y: number, s: number, rows: [number, number, string][]) => rows.slice(1).forEach(([v, q], i) => { const [p, o, c] = rows[i]; const [a, b] = [ring(16, o * s, y + p * s, x, z), ring(16, q * s, y + v * s, x, z)]; for (let j = 0; j < 16; j++) k.quad(a[j], a[(j + 1) % 16], b[(j + 1) % 16], b[j], paint(c)) })
  body(0, 0, 0, 1, [[bells, 10, '#7d848f'], [foot, r, STEEL], [foot + 17, r, WHITE_], [foot + 76, r, APRICOT], [foot + 88, r, WHITE_], [one, r, TEAL], [one + 12, r, WHITE_], [two, r, WHITE_], [neck, slim, '#e9b84a'], [lander, slim, WHITE_], [capsule, slim, APRICOT], [capsule + 2, slim, WHITE_], [nose, 3, WHITE_], [top, 0.4, WHITE_]])
  lat(-48, 0, TOP, TOWER.top, 18, 18, RED, 2.4)
  for (let y = HIGH; y > TOP; y -= TOWER.deck * 2) k.box(-48, 0, 36, 36, y - 1.4, y, paint('#8b959e'))
  k.box((ARM.x0 + WHITE.x1) / 2, 3, WHITE.x1 - ARM.x0, 8, HIGH - 1, HIGH + 9, paint(WHITE_)); k.bar([-72, TOWER.top + 11, 0], [14, TOWER.top + 15, 0], 2.6, paint('#ffd35a'))
  const [x, z, w, d, high] = [920, 300, 330, 300, 400]
  k.box(x, z, w, d, 0, high + 6, paint('#efe9dc')); flatMark(k, x, 120, z + d / 2 + 1.5, 220, paint(APRICOT)); for (const s of [-1, 1]) k.box(x + s * 120, z + d / 2, 20, 4, FLAT, high - 20, paint(TEAL))
  k.s.add(new T.SphereGeometry(28, 14, 10).translate(150, 235, -70), paint(WHITE_), 60); k.box(150, -70, 10, 10, 0, 210, paint(WHITE_))
  for (const [a, b, q] of [[-215, -70, 27], [-215, 20, 22]]) k.s.add(new T.SphereGeometry(q, 14, 10).translate(a, q + 14, b), paint(WHITE_), 60)
  for (const [a, b] of [[-150, 150], [150, 150], [30, -150]]) k.bar([a, 0, b], [a, 520, b], 4, paint('#a7b0b7'))
  k.box(0, 480, 96, 84, FLAT, HOUSE.high + 1.6, paint('#e9e3d6'))
  const f = FREIGHT
  k.box(f.x, f.z, 120, 120, 0, 20, paint('#cbc3b4')); lat(f.x - 34, f.z, 20, 270, 10, 8, RED, 2.2); for (const [a, b] of [[-90, 90], [90, -90]]) k.bar([f.x + a, 0, f.z + b], [f.x + a, 360, f.z + b], 3, paint('#a7b0b7'))
}
/** The one with the oranges: smaller, fatter, and nobody has written anything on it. It stands at 0. */
export const FREIGHTER = 212
export function freighter(k: Kit) {
  const r = 12
  for (const [x, z] of [[0, 6], [5.4, -3], [-5.4, -3]]) bell(k, x, z, 4, -7, 3)
  skin(k, [[0, r + 0.5], [10, r]], FINISH.steel); skin(k, [[10, r], [96, r]], FINISH.hull); skin(k, [[96, r + 0.1], [106, r + 0.1]], paint(APRICOT)); skin(k, [[106, r], [150, r]], FINISH.hull); skin(k, [[150, r], [158, r + 3], [184, r + 3], [204, 6], [FREIGHTER, 0.6]], paint('#f0b35c'))
  for (const y of [0, 10, 96, 106, 150]) line(k, r + 0.2, y)
  line(k, r + 3.1, 158); line(k, r + 3.1, 184)
  for (const s of [-1, 1]) { const x = s * (r + 5); skin(k, [[2, 5], [80, 5], [90, 1]], paint(TEAL), x, 0, undefined, 16); bell(k, x, 0, 3.4, -6, 3) }
  mark(k, r + 0.3, 40, 30, PI * 0.5, paint(TEAL))
}
/** All of it but what leaves: for whoever sits in it, and for whoever sees the arm swing away. */
export function launchpadBare(k: Kit) { ground(k); around(k); other(k); house(k); tower(k) }
