/** What Allhours is built out of: houses for any hour, what stands on their roofs, and tubes full of light. */
import * as T from 'three'
import { turned } from '@/rules/home/house'
import { dice } from '@/rules/base/rough'
import { type Finish, made } from '@/engine/paint/finishes'
import { bar, ring } from '@/scene/space/surface'
import type { Corner, Solid } from '@/engine/paint/solid'
import type { Stage } from '@/game/places/towns'
import { glow, pane } from './hours'
import { box, type Draw, frame, paint, type Pile, poly, sheet } from './kit'

export const can = (q: Solid, x: number, y: number, z: number, r: number, h: number, c: T.Color, n = 10, top = r) => q.add(new T.CylinderGeometry(top, r, h, n).translate(x, y + h / 2, z), c, 40)
export const orb = (q: Solid, x: number, y: number, z: number, r: number, c: T.Color, n = 10, flat = 1) => q.add(new T.SphereGeometry(r, n, Math.round(n * 0.7)).scale(1, flat, 1).translate(x, y, z), c, 60)
/** Bent glass with something bright in it. */
export const tube = (q: Solid, points: Corner[], c: string, thick = 0.26) => { const g = glow(c); points.slice(1).forEach((p, i) => bar(q, points[i], p, thick, g)) }
export const hoop = (q: Solid, x: number, y: number, z: number, r: number, c: string, thick = 0.26, from = 0, to = 1, n = 22) => tube(q, Array.from({ length: n + 1 }, (_, i): Corner => { const a = (from + ((to - from) * i) / n) * Math.PI * 2; return [x + Math.sin(a) * r, y + Math.cos(a) * r, z] }), c, thick)

export type Look = { wall: string; trim: string; base: string; metal: string; accent: string; /** What its walls are of. */ of?: Finish }
export type Front = { w: number; from: number; floors: number; step: number; win: [number, number]; gap: number; style: 'grid' | 'bands' | 'arch' | 'fins' | 'bay'; look: Look; seed: number; rich?: boolean }
/** One side of a house, from a height on. rich: for a street one walks in, or else for whoever sees it from the next one. */
export const front = ({ w, from, floors, step, win: [ww, wh], gap, style, look, seed, rich = false }: Front): Draw => (q, f) => {
  const roll = dice(seed)
  const [trim, metal, accent, wall] = [look.trim, look.metal, look.accent, look.wall].map(paint)
  const n = Math.max(1, Math.floor((w - 2.4) / gap))
  const at = (i: number) => (i - (n - 1) / 2) * gap
  for (let j = 0; j < floors; j++) {
    const y = from + j * step + (step - wh) * 0.45
    if (style === 'bands') {
      const l = n * gap - 1
      sheet(q, -l / 2 - 0.4, y - 0.4, 0.06, l + 0.8, wh + 0.8, trim)
      for (let i = 0; i < n; i++) sheet(q, at(i) - gap / 2 + 0.2, y, 0.12, gap - 0.4, wh, pane(roll()))
      frame(q, -l / 2, y, 0.14, l, wh)
      if (rich) box(q, -l / 2 - 0.8, y - 1.1, 0, l + 1.6, 0.7, 1, trim)
      continue
    }
    if (rich) box(q, -w / 2, from + j * step - 0.5, 0, w, 0.55, 0.45, trim, false), f.line([-w / 2, from + j * step, 0.47], [w / 2, from + j * step, 0.47])
    for (let i = 0; i < n; i++) {
      const x = at(i)
      const out = style === 'bay' && i % 2 === 0 && rich ? 2 : 0
      if (out) box(q, x - ww / 2 - 0.8, y - 1.6, 0, ww + 1.6, wh + 2.8, out, wall)
      const l = x - ww / 2
      sheet(q, l - 0.4, y - 0.4, out + 0.07, ww + 0.8, wh + 0.8, trim)
      const lit = roll()
      if (style === 'arch') { const p: Corner[] = [[l, y, out + 0.12], [l + ww, y, out + 0.12], ...Array.from({ length: 6 }, (_, k): Corner => { const a = (k / 5) * Math.PI; return [x + Math.cos(a) * ww * 0.5, y + wh - ww * 0.35 + Math.sin(a) * ww * 0.5, out + 0.12] })]; poly(q, p, pane(lit), rich); if (!rich) f.line(...p, p[0]) } else { sheet(q, l, y, out + 0.12, ww, wh, pane(lit)); frame(rich ? q : f, l, y, out + 0.13, ww, wh) }
      if (!rich) continue
      f.line([x, y, out + 0.15], [x, y + wh, out + 0.15]); f.line([l, y + wh * 0.6, out + 0.15], [l + ww, y + wh * 0.6, out + 0.15])
      box(q, l - 0.5, y - 0.8, out, ww + 1, 0.4, 0.8, trim, false)
      const extra = roll()
      if (lit < 0.5 && extra < 0.16) { // somebody is in
        const c = paint('#221a3a'); orb(q, x + 0.6, y + wh * 0.5, out + 0.2, 0.5, c, 7); sheet(q, x - 0.2, y, out + 0.22, 1.6, wh * 0.36, c)
      } else if (extra < 0.3) { // cold air, for a price
        box(q, x - 1.1, y - 0.4, out, 2.2, 1.6, 1.7, metal); for (let k = 1; k < 5; k++) f.line([x - 0.9, y - 0.4 + k * 0.3, out + 1.72], [x + 0.9, y - 0.4 + k * 0.3, out + 1.72])
      } else if (extra < 0.5) { // a balcony, and what one keeps on it
        box(q, l - 0.7, y - 1.2, 0, ww + 1.4, 0.4, 3.2, metal)
        bar(q, [l - 0.6, y + 1.6, 3.1], [l + ww + 0.6, y + 1.6, 3.1], 0.16, metal)
        for (let k = 0; k <= 5; k++) f.line([l - 0.6 + ((ww + 1.2) * k) / 5, y - 0.8, 3.1], [l - 0.6 + ((ww + 1.2) * k) / 5, y + 1.6, 3.1])
        if (roll() < 0.5) { bar(q, [l, y + wh * 0.8, 2.6], [l + ww, y + wh * 0.8, 2.6], 0.08, metal); for (let k = 0; k < 3; k++) sheet(q, l + 0.3 + k * ww * 0.32, y + wh * 0.8 - 1.7 - (k % 2) * 0.6, 2.6, ww * 0.26, 1.7 + (k % 2) * 0.6, paint(['#e8637a', '#5fc4c0', '#f2d36a', '#f4efe2'][Math.floor(roll() * 4)])) } else for (let k = 0; k < 3; k++) q.add(new T.IcosahedronGeometry(0.55, 0).translate(l + 0.6 + k * 1.3, y - 0.3, 2.5), paint(k % 2 ? '#4f9a5a' : '#79b95e'), 20)
      } else if (extra < 0.58) poly(q, [[l - 0.3, y + wh + 0.6, 0.2], [l + ww + 0.3, y + wh + 0.6, 0.2], [l + ww + 0.3, y + wh - 0.6, 2.6], [l - 0.3, y + wh - 0.6, 2.6]], accent)
    }
  }
  if (style === 'fins') for (let i = 0; i <= n; i++) box(q, at(i) - gap / 2 - 0.45, from - 1, 0, 0.9, floors * step + (i % 2 ? 1 : 5), rich ? 1.6 : 0.8, trim)
}

const fan = (q: Solid, f: Solid, x: number, y: number, z: number, c: T.Color) => { box(q, x - 2, y, z - 2, 4, 3, 4, c); const p = ring(12, 1.6).map(([a, b]): Corner => [x + a, y + 3.04, z + b]); q.line(...p, p[0]); for (let i = 0; i < 3; i++) f.line(p[i], p[i + 6]) }
export const ROOFS: Draw[] = [
  (q, f) => { const [m, w] = ['#6d6a7c', '#a8744f'].map(paint); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bar(q, [a * 3, 0, b * 3], [a * 2.6, 7, b * 2.6], 0.5, m); can(q, 0, 7, 0, 4.2, 8.5, w, 14, 4); q.add(new T.ConeGeometry(4.8, 3.4, 14).translate(0, 17.2, 0), m, 40); for (const y of [9, 11.5, 14]) { const p = ring(14, 4.24).map(([x, z]): Corner => [x, y, z]); f.line(...p, p[0]) } },
  (q, f) => { const m = paint('#9aa0ae'); fan(q, f, -4, 0, 0, m); fan(q, f, 1, 0, -2, m); box(q, 4, 0, -4, 5, 7, 6, paint('#b07a68')); sheet(q, 5, 0, 2.05, 2.6, 6, paint('#4a4f6a')); bar(q, [-6, 0.8, 3], [6, 0.8, 3], 0.8, m) },
  (q) => { const m = paint('#c9cdd8'); bar(q, [0, 0, 0], [0, 4, 0], 0.7, m); q.add(new T.SphereGeometry(4.4, 14, 6, 0, Math.PI * 2, 0, 1.1).rotateX(2.3).translate(0, 6.4, 1.6), m, 60); bar(q, [0, 5, 0], [0, 8.4, 4.6], 0.24, m); orb(q, 0, 8.6, 4.8, 0.5, glow('#ff5b5b'), 8) },
  (q, f) => { // a garden, with a tent, and a light that somebody left on
    const [soil, a, b] = ['#8a5f48', '#4f9a5a', '#86c268'].map(paint); for (const [x, z] of [[-6, -3], [-6, 2], [4, -4]]) { box(q, x, 0, z, 5, 1.4, 3, soil); for (let i = 0; i < 6; i++) q.add(new T.IcosahedronGeometry(0.9 + (i % 3) * 0.25, 0).translate(x + 0.6 + (i % 3) * 1.8, 2, z + 0.8 + (i % 2) * 1.4), i % 2 ? a : b, 20) }
    poly(q, [[0, 0, 5], [5, 0, 5], [2.5, 4.4, 5]], glow('#ffb95a')); for (const k of [0, 5]) poly(q, [[k, 0, 5], [2.5, 4.4, 5], [2.5, 4.4, 0], [k, 0, 0]], paint('#e2703a')); f.line([2.5, 4.4, 5], [2.5, 0, 5]) },
  (q) => { const m = paint('#8d92a4'); for (const [x, h] of [[-3, 22], [0, 30], [2.6, 17]]) { bar(q, [x, 0, 0], [x, h, 0], 0.3, m); for (let i = 1; i < 4; i++) bar(q, [x - 1.6 + i * 0.3, h - i * 1.8, 0], [x + 1.6 - i * 0.3, h - i * 1.8, 0], 0.16, m) } orb(q, 0, 30.4, 0, 0.6, glow('#ff5b5b'), 8) },
  (q, f) => { const m = paint('#6d6a7c'); q.add(new T.SphereGeometry(5, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1, 0), glow('#ffe9a8', 0.96), 20); can(q, 0, 0, 0, 5.3, 1, m, 14); for (let i = 0; i < 6; i++) { const [a, b] = turned(0, 0, i * 60, [0, 6.6]); q.add(new T.ConeGeometry(0.8, 2.4, 5).translate(a, 1.2, b), paint('#4f9a5a'), 20) } f.line([-5, 1, 0], [5, 1, 0]) },
]

/** What a house has at the bottom of it: a door, panes to look into, and a color of its own. late: lit, for whoever is still up. */
export const shop = (w: number, neon: string, late: boolean): Draw => (q, f) => {
  const c = paint(neon).lerp(paint(late ? '#3a2f58' : '#fff6e8'), 0.35)
  box(q, -w / 2, 0, 0, w, 2.2, 0.8, c); box(q, -w / 2 - 0.4, 11.4, 0, w + 0.8, 3.8, 1.4, late ? paint('#2f2648') : c); box(q, -w / 2 - 0.6, 15, 0, w + 1.2, 0.7, 2, paint('#fff3dc'))
  const n = Math.max(2, Math.round(w / 9))
  for (let i = 0; i < n; i++) { const [a, b] = [-w / 2 + (i * w) / n + 0.7, -w / 2 + ((i + 1) * w) / n - 0.7]; if (i === Math.floor(n / 2)) { box(q, (a + b) / 2 - 2.4, 0, 0, 4.8, 9.6, 0.5, c); sheet(q, (a + b) / 2 - 1.8, 0.6, 0.6, 3.6, 8.4, late ? glow('#ffdf9a', 0.9) : pane(0.7)); frame(q, (a + b) / 2 - 1.8, 0.6, 0.64, 3.6, 8.4); continue } sheet(q, a, 2.2, 0.2, b - a, 8.8, late ? glow(['#ffcf8a', '#ff9ac0', '#9ae0ff'][i % 3], 0.85) : pane(0.6 + i * 0.05)); frame(q, a, 2.2, 0.24, b - a, 8.8); f.line([a, 9, 0.26], [b, 9, 0.26]); for (let k = 0; k < 4; k++) { const [x, h] = [a + 1 + k * 1.9, 1 + ((i * 3 + k * 5) % 7) * 0.4]; if (x > b - 0.8) break; if (k % 2) can(q, x, 2.2, 0.8, 0.6, h, paint(['#e8637a', '#f2d36a', '#5fc4c0', '#8f7be0'][(i + k) % 4]), 8, 0.4); else box(q, x - 0.6, 2.2, 0.4, 1.2, h, 0.8, paint(['#5fc4c0', '#8f7be0', '#e8637a'][(i + k) % 3])) } }
  if (late) { tube(q, [[-w / 2 + 0.6, 11.7, 1.6], [w / 2 - 0.6, 11.7, 1.6], [w / 2 - 0.6, 14.7, 1.6], [-w / 2 + 0.6, 14.7, 1.6], [-w / 2 + 0.6, 11.7, 1.6]], neon, 0.24); hoop(q, 0, 28, 3, 5, neon, 0.6); hoop(q, 0, 28, 3, 3.6, '#fff3dc', 0.3); box(q, -0.5, 24, 0, 1, 1, 3, paint('#5a5670')) } else for (let i = 0; i < 16; i++) { const [a, b] = [-w / 2 + (i * w) / 16, -w / 2 + ((i + 1) * w) / 16]; const k = i % 2 ? paint('#fffaf0') : paint(neon); poly(q, [[a, 11.4, 1], [b, 11.4, 1], [b, 9.2, 6.4], [a, 9.2, 6.4]], k, false); poly(q, [[a, 9.2, 6.4], [b, 9.2, 6.4], [(a + b) / 2, 8.2, 6.4]], k, false) }
}

export type House = Omit<Front, 'w' | 'from'> & { x: number; z: number; turn: number; w: number; d: number; /** How high its ground floor is. */ base?: number; /** Left, right and back, as one looks at it. */ sides?: [boolean, boolean, boolean]; roof?: number[]; closed?: boolean; /** Another, narrower one on top of it. */ more?: { floors: number; in: number; style?: Front['style'] }; crown?: 'flat' | 'dome' | 'spike' | 'none' }
export const topOf = (h: Pick<House, 'base' | 'floors' | 'step'>) => (h.base ?? 16) + h.floors * h.step
/** A whole house: it has its walls, and one can stand on it. */
export function house(s: Stage, p: Pile, o: House) {
  const own = (): T.Color => (o.look.of ? made(o.look.of, o.look.wall, { wear: 1, size: 1.5 }) : paint(o.look.wall))
  const { x, z, turn, w, d, base = 16, sides = [true, true, true], roof = [], look, more, crown = 'flat', closed = true } = o
  const high = topOf(o)
  const at = (u: number, v: number): [number, number] => [x + u * Math.cos(turn) + v * Math.sin(turn), z - u * Math.sin(turn) + v * Math.cos(turn)]
  const roll = dice(o.seed + 5)
  p.put((q) => {
    const [wall, trim, low] = [own(), paint(look.trim), paint(look.base)]
    if (closed) box(q, -w / 2, 0, -d, w, base, d, low)
    box(q, -w / 2, base, -d, w, high - base, d, wall, true, trim)
    if (crown !== 'none') for (const [a, b, c, e] of [[-w / 2 - 0.7, -0.6, w + 1.4, 1.4], [-w / 2 - 0.7, -d - 0.7, w + 1.4, 1.4], [-w / 2 - 0.7, -d, 1.4, d], [w / 2 - 0.7, -d, 1.4, d]]) box(q, a, high - 1.6, b, c, 2.4, e, trim)
  }, x, 0, z, turn)
  p.put(front({ ...o, w, from: base }), x, 0, z, turn)
  const plain = { ...o, rich: false, from: base }
  const face = (on: boolean, u: number, v: number, wide: number, by: number, k: number) => { if (!on) return; const [a, b] = at(u, v); p.put(front({ ...plain, w: wide, seed: o.seed + k }), a, 0, b, turn + by) }
  face(sides[0], -w / 2, -d / 2, d, -Math.PI / 2, 1); face(sides[1], w / 2, -d / 2, d, Math.PI / 2, 2); face(sides[2], 0, -d, w, Math.PI, 3)
  roof.forEach((r, i) => { const [a, b] = at((i - (roof.length - 1) / 2) * (w / roof.length) + (roll() - 0.5) * 3, -d * (0.4 + roll() * 0.25)); p.put(ROOFS[r % ROOFS.length], a, high, b, turn + (roll() - 0.5) * 0.6) })
  const c = at(0, -d / 2)
  if (more) {
    const [a, b] = [w - more.in * 2, d - more.in * 2]
    p.put((q) => box(q, -a / 2, 0, -b / 2, a, more.floors * o.step, b, own(), true, paint(look.trim)), c[0], high, c[1], turn)
    for (let i = 0; i < 4; i++) { const t = turn + (i * Math.PI) / 2; const out = i % 2 ? a / 2 : b / 2; p.put(front({ ...plain, style: more.style ?? o.style, w: i % 2 ? b : a, from: 0, floors: more.floors, seed: o.seed + 9 + i }), c[0] + Math.sin(t) * out, high, c[1] + Math.cos(t) * out, t) }
  }
  const up = high + (more ? more.floors * o.step : 0)
  if (crown === 'dome') p.put((q) => { const r = Math.min(w, d) * 0.36; can(q, 0, 0, 0, r, 4, paint(look.trim), 20); q.add(new T.SphereGeometry(r * 0.94, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 4, 0), paint(look.accent), 16); bar(q, [0, r + 2, 0], [0, r + 14, 0], 0.5, paint(look.metal)); orb(q, 0, r + 14, 0, 0.9, glow('#ffd45c'), 8) }, c[0], up, c[1])
  if (crown === 'spike') p.put((q) => { const r = Math.min(w, d) * 0.3; for (let i = 0; i < 3; i++) box(q, -r * (1 - i * 0.28), i * 7, -r * (1 - i * 0.28), r * 2 * (1 - i * 0.28), 7, r * 2 * (1 - i * 0.28), paint(i % 2 ? look.accent : look.trim)); q.add(new T.ConeGeometry(r * 0.36, 26, 6).translate(0, 34, 0), paint(look.metal), 20); orb(q, 0, 47.4, 0, 0.9, glow('#ff5b5b'), 8) }, c[0], up, c[1], turn)
  const deg = (-turn * 180) / Math.PI
  s.walls.push({ x: c[0], z: c[1], w, d, turn: deg, high: high - 0.2, low: closed ? undefined : base })
  // laid as a deck: a floor would lift whoever is below it
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
  if (closed) s.decks.push((a, b) => { const [u, v] = [a - c[0], b - c[1]]; return Math.abs(u * cos - v * sin) < w / 2 && Math.abs(u * sin + v * cos) < d / 2 ? [high] : [] })
  if (more) s.wall(c[0], c[1], w - more.in * 2, d - more.in * 2, up, deg, high)
}
/** Far off, and only there to be a skyline. */
export const tower = (w: number, d: number, h: number, look: Look, seed: number, kind: number): Draw => (q) => {
  const roll = dice(seed)
  const [wall, trim] = [look.wall, look.trim].map(paint)
  const part = (y: number, high: number, a: number, b: number) => {
    box(q, -a / 2, y, -b / 2, a, high, b, wall, true, trim)
    const rows = Math.max(2, Math.floor(high / 17))
    for (let t = 0; t < 4; t++) {
      const [l, out] = t % 2 ? [b, a / 2 + 0.5] : [a, b / 2 + 0.5]
      const n = Math.max(2, Math.floor(l / 13))
      const put = (u: number, v: number): Corner => { const [x, z] = turned(0, 0, t * 90, [u, out]); return [x, v, z] }
      for (let j = 0; j < rows; j++) {
        const [lo, hi] = [y + ((j + 0.25) * high) / rows, y + ((j + 0.75) * high) / rows]
        const one = (c: number, e: number) => q.triangles([put(c, lo), put(e, lo), put(e, hi), put(c, lo), put(e, hi), put(c, hi)], pane(roll()))
        if (kind % 3 === 0) one(-l / 2 + 2, l / 2 - 2); else for (let i = 0; i < n; i++) one(-l / 2 + ((i + 0.22) * l) / n, -l / 2 + ((i + 0.78) * l) / n)
      }
    }
  }
  if (kind % 4 === 1) { part(0, h * 0.6, w, d); part(h * 0.6, h * 0.28, w * 0.7, d * 0.7); part(h * 0.88, h * 0.12, w * 0.4, d * 0.4); bar(q, [0, h, 0], [0, h * 1.25, 0], 2, trim); orb(q, 0, h * 1.25, 0, 2.4, glow('#ff5b5b'), 8) } else if (kind % 4 === 2) { part(0, h * 0.86, w, d); q.add(new T.SphereGeometry(w * 0.5, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, h * 0.86, 0), paint(look.accent), 18) } else if (kind % 4 === 3) { part(0, h, w, d * 0.5); part(0, h * 0.7, w * 0.6, d) } else { part(0, h, w, d); q.prism([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], h, h + 5, trim) }
}
