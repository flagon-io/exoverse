/** What the mall of all universes is put together from: shops, what they have in the window, and what somebody took for a tower. */
import * as T from 'three'
import { turned } from '@/rules/home/house'
import { dice } from '@/rules/base/rough'
import type { Corner, Solid } from '@/engine/paint/solid'
import { bar, ring } from '@/scene/space/surface'
import { can, orb } from '@/scene/kit/exoparts'
import { box, type Draw, frame, paint, poly, sheet } from '@/scene/kit/kit'

export const BRIGHT = ['#ff6fb4', '#3fd6e0', '#ffc93a', '#7be06a', '#ff8a4a', '#a98bff', '#ff5b6e', '#4f9bff']
const [WHITE, DARK, CREAM, METAL] = ['#fff6ff', '#2a2050', '#f2e4f6', '#a9a4cc'].map(paint)

/** What hangs over a door, for whoever can't read this alphabet. About six feet high, in the middle of itself. */
export const EMBLEMS: ((q: Solid, c: T.Color) => void)[] = [
  (q) => { orb(q, 0, 0, 0, 3, WHITE, 14); q.add(new T.SphereGeometry(1.6, 12, 8).scale(1, 1, 0.5).translate(0, 0, 2.6), paint('#3f8fd0'), 60); q.add(new T.SphereGeometry(0.8, 10, 6).scale(1, 1, 0.5).translate(0, 0, 3.2), DARK, 60) },
  (q) => { q.add(new T.SphereGeometry(2.4, 12, 8).scale(1, 0.9, 0.8).translate(0, 1, 0), WHITE, 60); for (const k of [-1, 1]) q.add(new T.ConeGeometry(1, 3.4, 8).rotateX(Math.PI).translate(k * 1.2, -1.8, 0), WHITE, 60) },
  (q, c) => { can(q, 0, -3, 0, 1.7, 3.6, c, 12); can(q, 0, 0.6, 0, 1.7, 1.2, c, 12, 0.6); can(q, 0, 1.8, 0, 0.6, 1.4, c, 10); can(q, 0, 3.2, 0, 0.8, 0.5, WHITE, 10); q.add(new T.CylinderGeometry(1.76, 1.76, 1.5, 12, 1, true).translate(0, -1.4, 0), WHITE, 60) },
  (q, c) => { orb(q, 0, -1, 0, 1.9, c, 10); for (let i = 0; i < 6; i++) { const a = -1.3 + i * 0.52; bar(q, [Math.sin(a) * 1.4, -1 + Math.cos(a) * 1.4, 0], [Math.sin(a) * 3.8, -1 + Math.cos(a) * 3.8, 0], 0.9, c) } },
  (q, c) => { q.add(new T.SphereGeometry(2, 12, 8).scale(1.5, 1, 0.6), c, 60); poly(q, [[-2.4, 0, 0], [-4.6, 1.9, 0], [-4, 0, 0], [-4.6, -1.9, 0]], c); orb(q, 1.8, 0.5, 1, 0.5, WHITE, 8); poly(q, [[-0.6, 1.8, 0], [0.9, 1.8, 0], [-0.8, 3.4, 0]], c) },
  (q, c) => { q.add(new T.SphereGeometry(2.2, 14, 10).scale(1, 1.35, 1), CREAM, 60); for (let i = 0; i < 7; i++) { const a = i * 2.4; const y = -1.8 + i * 0.6; const r = Math.sqrt(Math.max(0, 1 - (y / 3) ** 2)) * 2.15; orb(q, Math.cos(a) * r, y, Math.sin(a) * r, 0.5, c, 7) } },
  (q, c) => { can(q, 0, -1.8, 0, 3.6, 0.4, c, 16); can(q, 0, -1.4, 0, 1.9, 3.8, c, 14, 2.2); q.add(new T.CylinderGeometry(2, 2, 0.8, 14, 1, true).translate(0, -0.9, 0), WHITE, 60) },
  (q, c) => { q.add(new T.TorusGeometry(1.5, 0.45, 6, 14).translate(0, 1.8, 0), c, 60); bar(q, [0, 0.4, 0], [0, -3.4, 0], 0.8, c); for (const y of [-2, -3.2]) box(q, 0, y - 0.3, -0.3, 1.5, 0.6, 0.6, c) },
  (q, c) => { const p = Array.from({ length: 10 }, (_, i): Corner => { const [a, r] = [(i / 10) * 6.283, i % 2 ? 1.5 : 3.4]; return [Math.sin(a) * r, Math.cos(a) * r, 0.3] }); for (let i = 0; i < 10; i++) for (const z of [0.9, -0.9]) q.triangles([p[i], p[(i + 1) % 10], [0, 0, z + 0.3]], c); q.line(...p, p[0]) },
  (q, c) => { can(q, 0, -3, 0, 0.8, 3, CREAM, 10); q.add(new T.SphereGeometry(3, 14, 6, 0, 6.283, 0, 1.57).scale(1, 0.9, 1).translate(0, 0, 0), c, 40); for (let i = 0; i < 6; i++) orb(q, Math.cos(i * 1.05) * 2.1, 1.7, Math.sin(i * 1.05) * 2.1, 0.5, WHITE, 6) },
  (q, c) => { orb(q, 0, 0, 0, 2.1, c, 14); q.add(new T.RingGeometry(2.8, 4, 24).rotateX(-1.2).rotateZ(0.3), CREAM, 90) },
  (q, c) => { for (let i = 0; i < 4; i++) can(q, 0, -3 + i * 1.5, 0, 2.6 - i * 0.55, 1.5, i % 2 ? WHITE : c, 12, 2.4 - i * 0.55); orb(q, 0, 3.4, 0, 0.7, paint('#ff5b6e'), 8) },
]
/** What lies in a window of that width. z: 0 is the pane, and the back wall is at -4. */
const GOODS: ((q: Solid, w: number, c: T.Color[], roll: () => number) => void)[] = [
  // jars, with somebody in some of them
  (q, w, c, roll) => { for (let j = 0; j < 3; j++) { box(q, -w / 2, 2.4 + j * 2.7, -3.6, w, 0.2, 1.8, WHITE); for (let x = -w / 2 + 0.9; x < w / 2 - 0.4; x += 1.7) { const h = 1 + roll() * 0.9; can(q, x, 2.6 + j * 2.7, -2.7, 0.55, h, c[Math.floor(roll() * c.length)], 8); can(q, x, 2.6 + j * 2.7 + h, -2.7, 0.4, 0.25, DARK, 8) } } },
  // clothes, for people of different numbers of arms
  (q, w, c, roll) => { for (let x = -w / 2 + 1.8; x < w / 2 - 1; x += 3.4) { const a = c[Math.floor(roll() * c.length)]; can(q, x, 0.6, -2, 0.9, 0.2, METAL, 10); bar(q, [x, 0.8, -2], [x, 2.6, -2], 0.2, METAL); can(q, x, 2.4, -2, 1.5, 3.4, a, 9, 0.7); orb(q, x, 6.6, -2, 0.7 + roll() * 0.3, CREAM, 9); const n = 2 + Math.floor(roll() * 3); for (let i = 0; i < n; i++) for (const k of [-1, 1]) bar(q, [x + k * 0.8, 5.4 - i * 0.8, -2], [x + k * (1.7 + i * 0.1), 4.6 - i * 0.9, -1.6], 0.36, a) } },
  // tanks
  (q, w, c, roll) => { const n = Math.max(1, Math.round(w / 6)); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * (w / n); box(q, x - w / n / 2 + 0.3, 0.6, -3.4, w / n - 0.6, 1.8, 2.4, DARK); box(q, x - w / n / 2 + 0.4, 2.4, -3.3, w / n - 0.8, 4.4, 2.2, paint(i % 2 ? '#8fe0ea' : '#a8f0c8')); for (let k = 0; k < 4; k++) { const [u, y] = [x + (roll() - 0.5) * (w / n - 2.4), 3.2 + roll() * 2.8]; q.add(new T.SphereGeometry(0.5, 8, 6).scale(1.4, 0.8, 0.3).translate(u, y, -1.05), c[k % c.length], 60); poly(q, [[u - 0.6, y, -1], [u - 1.2, y + 0.4, -1], [u - 1.2, y - 0.4, -1]], c[k % c.length], false) } } },
  // screens, all of them on
  (q, w, c, roll) => { for (let y = 1.4; y < 8; y += 2.7) for (let x = -w / 2 + 0.4; x < w / 2 - 2.4; x += 3.2) { box(q, x, y, -3.6, 2.8, 2.3, 1.6, DARK); sheet(q, x + 0.3, y + 0.3, -1.95, 2.2, 1.7, c[Math.floor(roll() * c.length)]); if (roll() < 0.6) sheet(q, x + 0.6 + roll(), y + 0.6, -1.9, 0.7, 0.9, WHITE) } },
  // plants that look back
  (q, w, c, roll) => { for (let x = -w / 2 + 1.3; x < w / 2 - 0.8; x += 2.5) { const h = 2 + roll() * 4; const a = c[Math.floor(roll() * c.length)]; can(q, x, 0.6, -2.2, 0.7, 1.4, paint('#c8705a'), 9, 0.95); bar(q, [x, 2, -2.2], [x + 0.3, 2 + h, -2.2], 0.26, paint('#4f9a5a')); if (roll() < 0.5) { orb(q, x + 0.3, 2.4 + h, -2.1, 0.8, WHITE, 9); orb(q, x + 0.3, 2.4 + h, -1.5, 0.35, DARK, 6) } else for (let k = 0; k < 6; k++) { const t = k * 1.047; orb(q, x + 0.3 + Math.cos(t) * 0.7, 2.4 + h + Math.sin(t) * 0.7, -2.1, 0.42, a, 6) } for (const k of [-1, 1]) q.triangles([[x, 2.4, -2.1], [x + k * 1.2, 3.2, -1.9], [x + k * 0.6, 4.2, -2.2]], paint('#6fc06a')) } },
  // lamps
  (q, w, c, roll) => { for (let x = -w / 2 + 1.2; x < w / 2 - 0.6; x += 2.3) { const y = 4 + roll() * 3.4; bar(q, [x, y + 1, -2], [x, 10.8, -2], 0.1, DARK); if (roll() < 0.5) q.add(new T.ConeGeometry(1, 1.5, 10, 1, true).translate(x, y + 0.6, -2), c[Math.floor(roll() * c.length)], 40); else orb(q, x, y + 0.4, -2, 0.85, c[Math.floor(roll() * c.length)], 10); orb(q, x, y - 0.1, -2, 0.4, paint('#fff3b0'), 7) } },
  // food, by the heap
  (q, w, c, roll) => { box(q, -w / 2, 0.6, -2.2, w, 2.6, 2, c[0]); for (let x = -w / 2 + 1.4; x < w / 2 - 0.8; x += 2.8) { const a = c[1 + Math.floor(roll() * (c.length - 1))]; for (let k = 0; k < 6; k++) orb(q, x + (k % 3) * 0.75 - 0.75, 3.6 + (k > 2 ? 0.6 : 0), -1.2 + (k > 2 ? 0 : (k % 2) * 0.2), 0.5, a, 7) } for (let x = -w / 2 + 2; x < w / 2; x += 3.4) { can(q, x, 8, -2.6, 0.5, 2, c[2], 8, 0.3); bar(q, [x, 10, -2.6], [x, 11, -2.6], 0.1, DARK) } },
  // one thing, and it is expensive
  (q, w, c) => { can(q, 0, 0.6, -2, Math.min(2.6, w * 0.25), 1.6, WHITE, 18); q.add(new T.TorusKnotGeometry(1.5, 0.5, 48, 7, 2, 3).translate(0, 5, -2), c[0], 60); for (const k of [-1, 1]) poly(q, [[k * w * 0.46, 11, -3.8], [k * w * 0.2, 11, -3.8], [k * w * 0.42, 0.6, -3.8], [k * w * 0.46, 0.6, -3.8]], c[1], false) },
]
export type Unit = { w: number; seed: number; color: string; other: string; goods: number }
/** What a shop of that width has in the window, around the middle of it, which is 2.5 to the left of the middle of the shop. */
export const inside = ({ w, seed, color, other, goods }: Unit): Draw => (q) => GOODS[goods % GOODS.length](q, w - 9, [color, other, ...BRIGHT.slice(seed % 5, (seed % 5) + 3)].map(paint), dice(seed + 77))
/** Its other half: a door, and a sign over it. 16 feet high, and it looks to +z. */
export const unit = ({ w, seed, color, other }: Unit): Draw => (q, f) => {
  const [c, o] = [paint(color), paint(other)]
  const inn = o.clone().lerp(WHITE, 0.55)
  const h = w / 2
  // the room, open to the front
  sheet(q, -h, 0, -4, w, 12, inn); q.flat([[-h, 0.6], [h, 0.6], [h, -4], [-h, -4]], () => 0.55, o.clone().lerp(DARK, 0.4))
  const door = h - 3.4
  for (let x = -h + 2; x < h; x += 2.4) f.line([x, 0.6, -3.96], [x, 11, -3.96])
  for (const x of [-h, h - 1.2]) { box(q, x, 0, -4, 1.2, 16, 5, c); f.line([x + 0.6, 1, 1.02], [x + 0.6, 15, 1.02]) }
  box(q, door - 2.9, 0, -0.2, 0.6, 11, 0.8, c)
  box(q, -h + 1.2, 0, 0, door - 2.9 + h - 1.2, 1.5, 0.7, c); frame(q, -h + 1.2, 1.5, 0.3, door - 2.9 + h - 1.2, 9.5)
  // the door: a different shape for a different kind of customer
  const back = -3.9
  if (seed % 3 === 0) { q.add(new T.CircleGeometry(2.4, 20).translate(door - 0.2, 4, back), DARK, 90) } else if (seed % 3 === 1) sheet(q, door - 1.6, 0.6, back, 3, 8.4, DARK); else poly(q, [[door - 1.8, 0.6, back], [door + 1.4, 0.6, back], [door + 1, 7, back], [door - 0.2, 9, back], [door - 1.4, 7, back]], DARK)
  // the board, and what it says without words
  box(q, -h, 11, -0.6, w, 5, 2.2, c, true, o); box(q, -h - 0.2, 10.7, -0.4, w + 0.4, 0.6, 2.5, o)
  const n = Math.round(w / 2.6)
  if (seed % 2) for (let i = 0; i < n; i++) { const [a, b] = [-h + (i * w) / n, -h + ((i + 1) * w) / n]; const k = i % 2 ? WHITE : o; poly(q, [[a, 10.9, 2], [b, 10.9, 2], [b, 9, 5.6], [a, 9, 5.6]], k, false); poly(q, [[a, 9, 5.6], [b, 9, 5.6], [(a + b) / 2, 8, 5.6]], k, false) } else for (let i = 0; i < 9; i++) orb(q, -h + ((i + 0.5) * w) / 9, 10.4, 2, 0.34, paint('#fff3b0'), 6)
  if (seed % 2) q.line([-h, 9, 5.6], [h, 9, 5.6])
}

/** Towers, by people who had only been told about them. h: how high, and r: about how wide from the middle. */
export const folly = (kind: number, h: number, r: number, looks: string[], seed: number): Draw => (q, f) => {
  const roll = dice(seed)
  const [a, b, c] = looks.map(paint)
  const lamp = paint('#ffe58a')
  const panes = (y: number, rr: number, n: number, high: number, wide = 0.5) => { for (let i = 0; i < n; i++) { if (roll() < 0.2) continue; const [t, u] = [((i + 0.5 - wide / 2) / n) * 6.283, ((i + 0.5 + wide / 2) / n) * 6.283]; const at = (v: number, w: number): Corner => [Math.sin(v) * (rr + 0.3), w, Math.cos(v) * (rr + 0.3)]; q.triangles([at(t, y), at(u, y), at(u, y + high), at(t, y), at(u, y + high), at(t, y + high)], roll() < 0.6 ? lamp : c) } }
  if (kind === 0) { // plates on a stick
    can(q, 0, 0, 0, r * 0.32, h, a, 14, r * 0.22)
    const n = Math.round(h / 30)
    for (let i = 0; i < n; i++) { const y = 26 + (i * (h - 30)) / n; const w = r * (0.7 + 0.5 * Math.abs(Math.sin(i * 1.7 + seed))); can(q, 0, y, 0, w * 0.6, 5, b, 22, w); can(q, 0, y + 5, 0, w, 6, a, 22); panes(y + 6.4, w, 22, 3.2); can(q, 0, y + 11, 0, w, 4, b, 22, w * 0.5) }
    bar(q, [0, h, 0], [0, h + 34, 0], 1.6, c); orb(q, 0, h + 34, 0, 3, paint('#ff5b6e'), 10)
  } else if (kind === 1) { // an onion, on top of others
    let [y, w] = [0, r]
    for (let i = 0; i < 4; i++) { const s = (h * [0.36, 0.28, 0.2, 0.16][i]); can(q, 0, y, 0, w, s * 0.62, i % 2 ? b : a, 18, w * 0.94); for (let k = 0; k < Math.floor((s * 0.62) / 13); k++) panes(y + 4 + k * 13, w * 0.98, 14, 6, 0.4); q.add(new T.SphereGeometry(w * 1.16, 18, 8).scale(1, 0.5, 1).translate(0, y + s * 0.74, 0), i % 2 ? a : c, 60); y += s * 0.9; w *= 0.72 }
    q.add(new T.ConeGeometry(w * 0.9, h * 0.16, 14).translate(0, y + h * 0.07, 0), c, 40)
  } else if (kind === 2) { // a slab with a hole in it, for the wind
    const hole = r * 0.62; const y0 = h * 0.72
    const n = 24
    for (const z of [-r * 0.32, r * 0.32]) for (let i = 0; i < n; i++) { const p = (k: number, rr: number): Corner => { const t = (k / n) * 6.283; return [Math.cos(t) * rr, y0 + Math.sin(t) * rr, z] }; const e = (k: number): Corner => { const t = (k / n) * 6.283; const [x, y] = [Math.cos(t), Math.sin(t)]; const m = Math.max(Math.abs(x), Math.abs(y)); return [(x / m) * r, y0 + (y / m) * r, z] }; q.triangles([p(i, hole), e(i), e(i + 1), p(i, hole), e(i + 1), p(i + 1, hole)], a); q.line(p(i, hole), p(i + 1, hole)) }
    box(q, -r, 0, -r * 0.32, r * 2, y0 - r, r * 0.64, a); for (const k of [-1, 1]) sheetSide(q, k * r, y0 - r, y0 + r, r * 0.32, a); box(q, -r, y0 + r, -r * 0.32, r * 2, 4, r * 0.64, b)
    const g = new T.CylinderGeometry(hole, hole, r * 0.64, n, 1, true).rotateX(Math.PI / 2).translate(0, y0, 0); q.add(g, b, 60); orb(q, 0, y0, 0, hole * 0.4, c, 14)
    for (const z of [-r * 0.33, r * 0.33]) for (let y = 8; y < y0 - r - 8; y += 14) for (let x = -r + 4; x < r - 5; x += 8) if (roll() < 0.75) sheet(q, x, y, z, 5, 7, roll() < 0.5 ? lamp : c)
  } else if (kind === 3) { // boxes, by somebody in a hurry
    let y = 0
    for (let i = 0; y < h; i++) { const [w, s] = [r * (1.5 - (y / h) * 0.6), 22 + roll() * 16]; const [x, z, t] = [(roll() - 0.5) * r * 0.5, (roll() - 0.5) * r * 0.5, roll() * 90]; const base = [[-w / 2, -w / 2], [w / 2, -w / 2], [w / 2, w / 2], [-w / 2, w / 2]].map((p) => { const [u, v] = turned(x, z, t, p as [number, number]); return [u, v] as [number, number] }); q.prism(base, y, y + s, b, [a, b, c][i % 3]); for (let e = 0; e < 4; e++) { const [p0, p1] = [base[e], base[(e + 1) % 4]]; const l = 3; for (let k = 0; k < l; k++) { const P = (u: number, v: number): Corner => { const nx = (p1[1] - p0[1]) / w; const nz = -(p1[0] - p0[0]) / w; const out = (nx * (p0[0] - x) + nz * (p0[1] - z)) > 0 ? 0.3 : -0.3; return [p0[0] + (p1[0] - p0[0]) * u + nx * out, v, p0[1] + (p1[1] - p0[1]) * u + nz * out] }; q.triangles([P((k + 0.25) / l, y + s * 0.3), P((k + 0.75) / l, y + s * 0.3), P((k + 0.75) / l, y + s * 0.7), P((k + 0.25) / l, y + s * 0.3), P((k + 0.75) / l, y + s * 0.7), P((k + 0.25) / l, y + s * 0.7)], roll() < 0.6 ? lamp : WHITE) } } y += s }
  } else if (kind === 4) { // a mushroom, or a hat
    can(q, 0, 0, 0, r * 0.62, h * 0.8, a, 16, r * 0.4); for (let y = 12; y < h * 0.7; y += 16) panes(y, r * (0.62 - (0.22 * y) / (h * 0.8)) + 0.2, 10, 7, 0.4)
    q.add(new T.SphereGeometry(r * 1.6, 24, 8, 0, 6.283, 0, 1.45).scale(1, 0.62, 1).translate(0, h * 0.74, 0), b, 40); can(q, 0, h * 0.78, 0, r * 1.56, 3, c, 24)
    for (let i = 0; i < 9; i++) { const t = i * 2.4; const p = 0.5 + (i % 3) * 0.26; orb(q, Math.cos(t) * r * 1.6 * Math.sin(p * 1.2), h * 0.74 + r * 0.99 * Math.cos(p * 1.2), Math.sin(t) * r * 1.6 * Math.sin(p * 1.2), r * 0.2, WHITE, 8) }
    for (let i = 0; i < 10; i++) { const t = i * 0.628; const [x, z] = [Math.cos(t) * r * 1.4, Math.sin(t) * r * 1.4]; const l = 8 + (i % 3) * 7; f.line([x, h * 0.78, z], [x, h * 0.78 - l, z]); orb(q, x, h * 0.78 - l, z, 2, lamp, 7) }
  } else { // pills, stood on end
    for (const [x, z, k, w] of [[0, 0, 1, 0.6], [r * 0.8, r * 0.3, 0.72, 0.48], [-r * 0.6, r * 0.6, 0.56, 0.44], [-r * 0.3, -r * 0.8, 0.82, 0.46]]) { const m = k === 1 ? a : k > 0.7 ? b : c; can(q, x, 0, z, r * w, h * k, m, 16); q.add(new T.SphereGeometry(r * w, 16, 6, 0, 6.283, 0, 1.57).translate(x, h * k, z), k === 1 ? c : a, 40); for (let y = 14; y < h * k - 8; y += 15) for (let i = 0; i < 8; i++) if (roll() < 0.6) { const [t, u] = [(i / 8) * 6.283, ((i + 0.45) / 8) * 6.283]; const at = (v: number, s: number): Corner => [x + Math.sin(v) * (r * w + 0.3), s, z + Math.cos(v) * (r * w + 0.3)]; q.triangles([at(t, y), at(u, y), at(u, y + 6), at(t, y), at(u, y + 6), at(t, y + 6)], lamp) } }
  }
}
const sheetSide = (q: Solid, x: number, y0: number, y1: number, d: number, c: T.Color) => { poly(q, [[x, y0, -d], [x, y0, d], [x, y1, d], [x, y1, -d]], c) }

/** What one comes in. All of them stand on the ground, and look to -z. */
export const RIDES = {
  saucer: (c: string, d: string): Draw => (q, f) => { const [a, b] = [c, d].map(paint); can(q, 0, 2.4, 0, 4, 1.8, METAL, 20, 7.6); can(q, 0, 4.2, 0, 7.6, 0.9, b, 20); can(q, 0, 5.1, 0, 7.6, 1.6, a, 20, 4); q.add(new T.SphereGeometry(3.6, 16, 7, 0, 6.283, 0, 1.57).translate(0, 6.6, 0), paint('#b8f0f4'), 40); for (let i = 0; i < 8; i++) orb(q, Math.cos(i * 0.785) * 7.5, 4.6, Math.sin(i * 0.785) * 7.5, 0.5, paint('#fff3b0'), 6); for (let i = 0; i < 3; i++) { const [x, z] = turned(0, 0, i * 120, [0, 4]); bar(q, [x * 0.8, 2.8, z * 0.8], [x * 1.2, 0.2, z * 1.2], 0.4, METAL); can(q, x * 1.2, 0, z * 1.2, 0.9, 0.3, METAL, 8) } const p = ring(20, 5.8).map(([x, z]): Corner => [x, 5.94, z]); f.line(...p, p[0]) },
  rocket: (c: string, d: string): Draw => (q) => { const [a, b] = [c, d].map(paint); q.add(new T.CylinderGeometry(2, 2.4, 12, 14).rotateX(-Math.PI / 2).translate(0, 4, 1), a, 40); q.add(new T.ConeGeometry(2, 4.6, 14).rotateX(-Math.PI / 2).translate(0, 4, -7.3), b, 40); q.add(new T.SphereGeometry(1.7, 12, 7).scale(1, 0.9, 1.5).translate(0, 5.7, -2), paint('#b8f0f4'), 40); for (const k of [-1, 1]) { poly(q, [[k * 2, 4, 2], [k * 6, 2, 7.4], [k * 6, 2, 9], [k * 2, 4, 7]], b); bar(q, [k * 1.6, 2.4, -2], [k * 2.4, 0.2, -2], 0.4, METAL); bar(q, [k * 1.6, 2.4, 4], [k * 2.4, 0.2, 4], 0.4, METAL) } poly(q, [[0, 6, 3], [0, 10, 8.6], [0, 6, 7]], b); q.add(new T.CylinderGeometry(2, 1.4, 1.6, 12, 1, true).rotateX(-Math.PI / 2).translate(0, 4, 7.8), METAL, 40) },
  van: (c: string, d: string): Draw => (q, f) => { const [a, b] = [c, d].map(paint); box(q, -3.2, 1.8, -5.6, 6.4, 6, 12, a); box(q, -3.3, 4, -5.7, 6.6, 1, 12.2, b, false); poly(q, [[-2.7, 5.2, -5.72], [2.7, 5.2, -5.72], [2.7, 7.3, -5.72], [-2.7, 7.3, -5.72]], paint('#b8f0f4')); for (const k of [-3.24, 3.24]) for (const z of [-4, 0]) { poly(q, [[k, 5.3, z], [k, 5.3, z + 3], [k, 7.2, z + 3], [k, 7.2, z]], paint('#b8f0f4')) } for (const x of [-2.4, 2.4]) for (const z of [-3.6, 4.4]) { q.add(new T.SphereGeometry(1.1, 10, 6).scale(1, 0.6, 1).translate(x, 1.2, z), paint('#7af0ff'), 60) } box(q, -2.6, 7.8, -2, 5.2, 1.4, 6, b); for (const x of [-2, 0, 2]) f.line([x, 9.22, -2], [x, 9.22, 4]) },
} as const
