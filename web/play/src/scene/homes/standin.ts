/**
 * What a hotel, a church or a school has that a house hasn't: the parts of the stand-ins in src/rules/earth/standins.ts, each drawn onto the front
 * of a town house or on top of it. A new part needs a word in Part there and a line in here.
 */
import * as T from 'three'
import { type Brand, brandOf, signOf } from '@/rules/earth/brands'
import { rect, turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { dice, type Rough } from '@/rules/base/rough'
import type { Part, Standin } from '@/rules/earth/standins'
import { area, type Building, middle } from '@/rules/earth/tile'
import { easel, type Pen, penAt } from './barroom'
import { inset, type Skin } from './facade'
import { made } from '@/engine/paint/finishes'
import { lengthOf } from '@/engine/paint/letters'
import { neonText, slab } from '@/scene/earth/signs'
import { type Corner, mix, neon, type Solid, windowPaint } from '@/engine/paint/solid'

const [PALE, DARK, STEEL, BRASS, GREEN] = ['#efe6d2', '#33363f', '#b9c0c6', '#e0b25a', '#7fa58f'].map((c) => new T.Color(c))
/** Those that take the place of the roof. */
const CAPS = new Set<Part>(['gable', 'eaves', 'tiers', 'sawtooth', 'vault', 'dome', 'domes'])
export const capped = (o?: Standin) => !!o?.parts.some((p) => CAPS.has(p))

type At = { s: Solid; b: Building; r: Rough; skin: Skin; brand: Brand | null; says?: string; /** At the middle of its front, on the ground. */ p: Pen; wide: number; /** The same for the box around all of it. */ box: { x: number; z: number; turn: number; w: number; d: number }; eave: number; seed: number }
/** A roof with a ridge from front to back over a box. */
function saddle({ s, box, eave, skin }: At, rise: number, from = eave) {
  const { x, z, turn, w, d } = box
  const c = (u: number, v: number, y: number): Corner => { const [p, q] = turned(x, z, turn, [u, v]); return [p, y, q] }
  const [U, V] = [w / 2, d / 2]
  for (const k of [-1, 1]) {
    const q = [c(k * (U + 1.4), -V - 1, from - 0.9), c(k * (U + 1.4), V + 1, from - 0.9), c(0, V + 1, from + rise), c(0, -V - 1, from + rise)]
    s.triangles([q[0], q[1], q[2], q[0], q[2], q[3]], skin.roof)
    s.line(...q, q[0])
    s.triangles([c(-U, k * V, from), c(U, k * V, from), c(0, k * V, from + rise - 0.5)], skin.wall)
  }
}
/** How high a gable goes over the walls: steep on a chapel, and on something wide no pyramid. */
const ridge = ({ box, eave }: Pick<At, 'box' | 'eave'>) => Math.min(box.w * 0.42, eave * 0.6, 26)
function round(s: Solid, [x, z]: Point, r: number, low: number, color: T.Color, tall = 1) {
  s.prism(Array.from({ length: 12 }, (_, i): Point => [x + Math.cos((i / 6) * Math.PI) * r, z + Math.sin((i / 6) * Math.PI) * r]), low, low + r * 0.4, PALE)
  s.add(new T.SphereGeometry(r, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, tall, 1).translate(x, low + r * 0.4, z), color, 60)
  s.add(new T.CylinderGeometry(r * 0.1, r * 0.13, r * 0.4, 8).translate(x, low + r * (0.55 + tall), z), PALE, 60)
}
/** A tower beside the front, square, with a roof on it. */
function tower({ s, p, wide, skin, eave }: At, size: number, high: number, top: 'spike' | 'low', side: number) {
  const u = side * Math.max(0, wide / 2 - size / 2)
  const v = -size / 2 + 0.6
  p.box(u, v, size, size, -10, eave + high, skin.wall)
  for (const y of [eave + high - 0.2, eave + high * 0.45]) p.box(u, v, size + 1, size + 1, y, y + 0.9, PALE)
  for (const k of [0, 90, 180, 270]) { const q = p.on(u, v, k); q.pane(0, eave + high * 0.56, size * 0.4, high * 0.32, size / 2 + 0.1, DARK) }
  const [x, , z] = p.at(u, v, 0)
  const rise = top === 'spike' ? size * 2.6 : size * 0.5
  s.add(new T.ConeGeometry(size * 0.74, rise, 4).rotateY(Math.PI / 4 - (Math.atan2(p.at(1, 0, 0)[2] - p.at(0, 0, 0)[2], p.at(1, 0, 0)[0] - p.at(0, 0, 0)[0]))).translate(x, eave + high + 0.7 + rise / 2, z), skin.roof, 20)
  return { u, v, y: eave + high }
}
const PARTS: Record<Part, (o: At) => void> = {
  canopy({ p, brand }) {
    const cloth = new T.Color(brand?.band ?? '#7a2f3f')
    p.box(0, 3.6, 11, 7.2, 9.4, 9.9, cloth)
    // it hangs in front of the board over the door, so the name is on its edge as well
    p.box(0, 7.2, 12, 0.4, 9, 11.2, cloth)
    p.box(0, 7.2, 12.4, 0.6, 11.2, 11.5, BRASS)
    if (brand) p.say(brand.sign, 0, 10.1, Math.min(1.3, 10.8 / lengthOf(brand.sign)), 7.45, new T.Color(brand.ink))
    for (const u of [-5.4, 5.4]) p.can(u, 6.9, 0.16, 0, 9.4, BRASS, { sides: 8 })
    p.sheet(0, 3.6, 5, 7, 0.12, new T.Color('#a8322f'), true)
    // what the doorman stands under
    for (const u of [-6.6, 6.6]) { p.can(u, 0.9, 0.34, 7.4, 8.8, neon('#ffe9b0', 0.9), { sides: 6, top: 0.5 }); p.bit(u, 0.45, 0.2, 0.9, 7.2, 7.4, BRASS) }
  },
  slab({ p, wide }) { const w = Math.min(wide * 0.6, 26); p.box(0, 3.6, w, 7.2, 10.4, 11.2, PALE); for (const u of [-w / 2 + 0.7, w / 2 - 0.7]) p.can(u, 6.4, 0.25, 0, 10.4, STEEL, { sides: 8 }) },
  portico({ p, wide, eave, skin, s }) {
    const w = Math.min(wide * 0.7, 54)
    const high = Math.min(eave - 1, 34)
    const n = Math.max(2, Math.min(4, Math.round(w / 18))) * 2
    p.box(0, 4, w + 3, 9, -4, 0.7, PALE)
    for (let i = 0; i < n; i++) { const u = ((i / (n - 1)) - 0.5) * (w - 2.4); p.can(u, 7, Math.min(1.5, high * 0.06), 0.7, high - 2.4, PALE, { sides: 10, top: Math.min(1.25, high * 0.05) }) }
    p.box(0, 4.2, w + 1.4, 8.6, high - 2.4, high, PALE)
    const rise = w * 0.17
    const c = (u: number, y: number, v: number) => p.at(u, v, y)
    const [l, r, m] = [-w / 2 - 1, w / 2 + 1, 0]
    s.triangles([c(l, high, 8.5), c(r, high, 8.5), c(m, high + rise, 8.5)], PALE)
    for (const e of [l, r]) { const q = [c(e, high, 8.9), c(m, high + rise + 0.5, 8.9), c(m, high + rise + 0.5, -0.4), c(e, high, -0.4)]; s.triangles([q[0], q[1], q[2], q[0], q[2], q[3]], skin.roof); s.line(...q, q[0]) }
  },
  steps({ p, wide }) { const w = Math.min(wide * 0.5, 30); for (let i = 0; i < 4; i++) p.box(0, 1 + (4 - i) * 0.9, w - i * 1.2, 2 + (4 - i) * 1.8, -3, 0.2 + i * 0.35, PALE) },
  clock(o) {
    const { u, v, y } = tower(o, Math.min(16, o.wide * 0.3), Math.max(16, o.eave * 0.5), 'low', o.wide > 60 ? 0 : 1)
    const r = Math.min(4.4, o.wide * 0.09)
    for (const k of [0, 90, 180, 270]) {
      const q = o.p.on(u, v, k)
      const at = (a: number, h: number, off = 0): Corner => q.at(a, Math.min(16, o.wide * 0.3) / 2 + 0.3 + off, y - r * 1.3 + h)
      const ring = Array.from({ length: 14 }, (_, i) => at(Math.cos((i / 7) * Math.PI) * r, Math.sin((i / 7) * Math.PI) * r))
      for (let i = 1; i < 13; i++) o.s.triangles([ring[0], ring[i], ring[i + 1]], neon('#fff3d6', 0.85))
      o.s.line(...ring, ring[0])
      for (const [a, l] of [[0.5, r * 0.55], [2.3, r * 0.8]]) o.s.triangles([at(-0.2, 0, 0.06), at(0.2, 0, 0.06), at(Math.cos(a) * l, Math.sin(a) * l, 0.06)], DARK)
    }
  },
  steeple(o) { tower(o, Math.min(17, Math.max(9, o.wide * 0.34)), Math.max(18, o.eave * 0.6), 'spike', o.seed % 3 ? 0 : 1) },
  campanile(o) { tower(o, Math.min(15, Math.max(9, o.wide * 0.22)), Math.max(26, o.eave * 0.8), 'low', o.seed % 2 ? 1 : -1) },
  dome({ s, box, eave }) { round(s, [box.x, box.z], Math.min(box.w, box.d) * 0.3, eave, GREEN) },
  domes({ s, box, eave }) {
    const r = Math.min(box.w, box.d)
    round(s, [box.x, box.z], r * 0.26, eave, GREEN)
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) round(s, turned(box.x, box.z, box.turn, [u * box.w * 0.34, v * box.d * 0.34]), r * 0.11, eave, GREEN)
  },
  minaret({ s, p, wide, eave }) {
    const [x, , z] = p.at(wide / 2 - 4, -4, 0)
    const high = Math.max(54, eave * 2.1)
    s.add(new T.CylinderGeometry(2.1, 2.7, high, 10).translate(x, high / 2, z), PALE, 60)
    s.add(new T.CylinderGeometry(3.4, 2.6, 1.6, 10).translate(x, high * 0.8, z), PALE, 60)
    s.add(new T.ConeGeometry(2.4, 8, 10).translate(x, high + 4, z), GREEN, 60)
  },
  gable(o) { saddle(o, ridge(o)) },
  eaves({ s, box, eave, skin }) { pagoda(s, box, eave, skin, 6, 0.36) },
  tiers({ s, box, eave, skin }) {
    pagoda(s, box, eave, skin, 6, 0.2)
    const up = { ...box, w: box.w * 0.6, d: box.d * 0.6 }
    const base = eave + Math.min(box.w, box.d) * 0.1
    s.prism(rect(-up.w / 2, -up.d / 2, up.w, up.d).map((q) => turned(box.x, box.z, box.turn, q)), base, base + 11, skin.wall)
    pagoda(s, up, base + 11, skin, 5, 0.4)
  },
  sawtooth({ s, box, eave, skin }) {
    const n = Math.max(2, Math.min(9, Math.round(box.w / 26)))
    const c = (u: number, v: number, y: number): Corner => { const [x, z] = turned(box.x, box.z, box.turn, [u, v]); return [x, y, z] }
    for (let i = 0; i < n; i++) {
      const [a, b, V, y] = [(i / n - 0.5) * box.w, ((i + 1) / n - 0.5) * box.w, box.d / 2, eave + 9]
      const slope = [c(a, -V, eave), c(a, V, eave), c(b, V, y), c(b, -V, y)]
      s.triangles([slope[0], slope[1], slope[2], slope[0], slope[2], slope[3]], skin.roof)
      s.line(...slope, slope[0])
      const glass = [c(b, -V, eave), c(b, V, eave), c(b, V, y), c(b, -V, y)]
      s.triangles([glass[0], glass[1], glass[2], glass[0], glass[2], glass[3]], windowPaint(0.4))
      for (const v of [-V, V]) s.triangles([c(a, v, eave), c(b, v, eave), c(b, v, y)], skin.wall)
    }
  },
  vault({ s, box, eave, skin }) {
    const c = (u: number, v: number, y: number): Corner => { const [x, z] = turned(box.x, box.z, box.turn, [u, v]); return [x, y, z] }
    const [N, V, rise] = [10, box.d / 2, Math.min(28, box.w * 0.3)]
    const at = (i: number): Point => [-Math.cos((i / N) * Math.PI) * (box.w / 2), eave + Math.sin((i / N) * Math.PI) * rise]
    for (let i = 0; i < N; i++) {
      const [[a, y], [b, h]] = [at(i), at(i + 1)]
      s.triangles([c(a, -V, y), c(a, V, y), c(b, V, h), c(a, -V, y), c(b, V, h), c(b, -V, h)], i % 3 === 1 ? windowPaint(0.5) : skin.roof)
      for (const v of [-V, V]) { s.triangles([c(0, v, eave), c(a, v, y), c(b, v, h)], windowPaint(0.3)); s.line(c(a, v, y), c(b, v, h)); s.line(c(0, v, eave), c(b, v, h)) }
      s.line(c(a, -V, y), c(a, V, y))
    }
  },
  lantern({ s, box, eave, skin }) {
    const r = Math.min(7, box.w * 0.1)
    const low = eave + ridge({ box, eave }) * 0.8
    s.prism(rect(-r, -r, 2 * r, 2 * r).map((q) => turned(box.x, box.z, box.turn, q)), eave, low + r * 2.4, PALE)
    s.add(new T.ConeGeometry(r * 1.6, r * 1.8, 4).rotateY(Math.PI / 4 - (box.turn * Math.PI) / 180).translate(box.x, low + r * 3.3, box.z), skin.roof, 20)
  },
  battlements({ s, r, skin }) {
    const t = r.town!
    for (const w of t.walls) for (let u = 2.5; u < w.long - 1; u += 5) s.prism([0, 1, 2, 3].map((i): Point => { const [a, b] = [[u - 1.3, 0.5], [u + 1.3, 0.5], [u + 1.3, -1.1], [u - 1.3, -1.1]][i]; return [w.a[0] - w.along[0] * a + w.out[0] * b, w.a[1] - w.along[1] * a + w.out[1] * b] }), t.eave - 0.5, t.eave + 3, skin.wall)
  },
  turrets({ s, r, skin, eave }) {
    const q = r.town!.outline
    // at its four furthest corners
    for (const [x, z] of [...q].sort((a, b) => Math.hypot(b[0] - q[0][0], b[1] - q[0][1]) - Math.hypot(a[0] - q[0][0], a[1] - q[0][1])).filter((p, i, all) => all.slice(0, i).every((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) > 24)).slice(0, 4)) {
      s.add(new T.CylinderGeometry(7, 7.6, eave + 24, 12).translate(x, (eave + 24) / 2 - 10, z), skin.wall, 60)
      s.add(new T.CylinderGeometry(8, 8, 3, 12).translate(x, eave + 3.5, z), skin.wall, 60)
    }
  },
  flags({ p, wide, eave, brand, seed }) {
    const n = Math.min(4, Math.max(1, Math.floor(wide / 24)))
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * wide * 0.8
      p.bar([u, eave * 0.62, 0], [u, eave * 0.62 + 6, 6.4], 0.22, BRASS)
      p.k.quad(p.at(u, 1.8, eave * 0.62 + 1.6), p.at(u, 6.2, eave * 0.62 + 5.8), p.at(u, 6.2, eave * 0.62 + 1), p.at(u, 1.8, eave * 0.62 - 3), new T.Color(brand?.band ?? ['#c9a24a', '#3f69a8', '#5f8f7d'][seed % 3]), true)
    }
  },
  helipad({ s, box, eave }) {
    const r = Math.min(26, Math.min(box.w, box.d) * 0.36)
    const ring = (k: number) => Array.from({ length: 16 }, (_, i): Point => [box.x + Math.cos((i / 8) * Math.PI) * k, box.z + Math.sin((i / 8) * Math.PI) * k])
    s.prism(ring(r), eave, eave + 4, new T.Color('#7d8790'))
    s.flat(ring(r * 0.86), () => eave + 4.05, PALE)
    s.flat(ring(r * 0.76), () => eave + 4.1, new T.Color('#7d8790'))
  },
  marquee({ p, wide, seed }) {
    const w = Math.min(wide * 0.8, 40)
    p.box(0, 4, w, 8, 11, 14.6, new T.Color('#8c2433'))
    p.pane(0, 11.4, w - 1, 2.8, 8.12, neon('#fff3d6', 0.9))
    const say = ['TONIGHT: THE SAME', 'SOLD OUT. ALMOST', 'ONE NIGHT ONLY - AGAIN'][seed % 3]
    p.say(say, 0, 12.8, Math.min(1.7, (w * 0.86) / lengthOf(say)), 8.3, DARK)
    for (let i = 0; i < w / 2; i++) p.bit(-w / 2 + 1 + i * 2, 8, 0.4, 0.4, 10.7, 11, neon('#ffe08a'))
  },
  gallery({ p, wide, eave, r, skin }) {
    // a walk along all the doors on every floor
    const t = r.town!
    const n = Math.max(2, Math.floor(wide / 13))
    const each = t.floors > 1 ? (eave - t.ground) / (t.floors - 1) || 11 : eave
    const doors = ['#c2602c', '#2f8f8c', '#d0a02c']
    for (let k = 0; k < Math.min(3, t.floors); k++) {
      const y = k ? t.ground + (k - 1) * each : 0.3
      if (k) { p.box(0, 2.6, wide, 5.2, y - 0.5, y, PALE); p.pane(0, y + 3, wide, 0.2, 5.1, DARK); for (let i = 0; i <= n * 3; i++) p.pane((i / (n * 3) - 0.5) * wide, y, 0.12, 3.1, 5.1, DARK, false) }
      for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * wide; p.pane(u - 2.6, y, 3.4, 7, 0.34, made('wood', doors[(i + k) % 3])); p.pane(u + 2.4, y + 2.6, 4.8, 4.2, 0.34, windowPaint(((i * 7 + k * 3) % 10) / 10)) }
    }
    p.box(0, 2.6, wide + 1, 6, eave - 0.4, eave + 0.4, skin.roof)
    for (let i = 0; i <= n; i += 2) p.can((i / n - 0.5) * wide * 0.98, 5, 0.2, 0, eave - 0.4, PALE, { sides: 6 })
  },
  bays({ p, wide }) { const n = Math.max(1, Math.min(8, Math.floor(wide / 17))); for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * wide * 0.92; p.pane(u, 0, 11.4, 12.4, 0.3, PALE); p.pane(u, 0, 10.4, 11.8, 0.42, made('corrugated', '#9aa7b0', { size: 3, turn: 90 })); for (const e of [-1, 1]) p.bit(u + e * 5.9, 0.8, 0.8, 0.8, 0, 3.4, new T.Color('#e0b23a')) } },
  arches({ p, wide, eave, s }) {
    const n = Math.max(3, Math.min(13, Math.floor(wide / 13)))
    const [w, h] = [Math.min(8, (wide / n) * 0.62), Math.min(14, eave * 0.62)]
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * wide * 0.96
      for (const [by, off, color] of [[0.8, 0.32, PALE], [0, 0.42, windowPaint(((i * 3) % 10) / 10)]] as const) {
        const q = [p.at(u - w / 2 - by, off, 0.4), p.at(u + w / 2 + by, off, 0.4), ...Array.from({ length: 9 }, (_, k) => p.at(u + Math.cos((k / 8) * Math.PI) * (w / 2 + by), off, h - w / 2 + Math.sin((k / 8) * Math.PI) * (w / 2 + by)))]
        for (let k = 1; k + 1 < q.length; k++) s.triangles([q[0], q[k], q[k + 1]], color)
        s.line(...q, q[0])
      }
    }
  },
  glass({ p, wide }) { const w = Math.min(wide * 0.4, 30); p.pane(0, 0.3, w, 12, 0.5, windowPaint(0.2)); for (let i = 0; i <= 5; i++) p.pane((i / 5 - 0.5) * w, 0.3, 0.3, 12, 0.56, STEEL, false) },
  decks({ p, wide, eave, r }) {
    const n = Math.max(1, Math.round(eave / 11))
    for (const w of r.town!.walls) {
      if (w.low >= eave - 6) continue
      const q = penAt(p.k, w.x, w.z, w.turn, 0)
      for (let i = 0; i < n; i++) { const y = (i * eave) / n; q.pane(0, y + 4, w.long, eave / n - 4.6, 0.3, DARK); q.pane(0, y + (i ? 0 : 3), w.long, i ? 4 : 1, 0.4, new T.Color('#c9c6bd')) }
      for (let u = -w.long / 2; u <= w.long / 2; u += 18) q.box(u, 0.3, 1.4, 0.8, 0, eave, new T.Color('#b9b6ad'))
    }
    p.pane(0, 0, Math.min(22, wide * 0.5), 9, 0.9, DARK)
    p.box(0, 1.6, Math.min(18, wide * 0.45), 0.3, 6.6, 7, new T.Color('#e0b23a'))
  },
  rose({ p, eave, s, wide }) {
    const r = Math.min(6, wide * 0.12)
    for (const [k, off, color] of [[r + 0.8, 0.3, PALE], [r, 0.42, windowPaint(0.12)]] as const) { const q = Array.from({ length: 16 }, (_, i) => p.at(Math.cos((i / 8) * Math.PI) * k, off, eave * 0.74 + Math.sin((i / 8) * Math.PI) * k)); for (let i = 1; i < 15; i++) s.triangles([q[0], q[i], q[i + 1]], color); s.line(...q, q[0]) }
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; p.bar([Math.cos(a) * r, eave * 0.74 + Math.sin(a) * r, 0.5], [-Math.cos(a) * r, eave * 0.74 - Math.sin(a) * r, 0.5], 0.24, PALE) }
  },
  gate({ p, eave }) { const h = Math.min(18, eave * 0.7); p.box(0, 0.5, 15, 2.4, 0, h + 3, PALE); p.pane(0, 0, 10, h, 1.8, made('planks', '#5e4632', { wear: 2 })); for (let i = -2; i <= 2; i++) p.pane(i * 2, 0, 0.25, h, 1.9, DARK, false) },
  blade({ p, wide, eave, s, brand, says }) {
    const text = (brand?.sign ?? says ?? 'ROOMS').split(' ').sort((a, b) => b.length - a.length)[0].slice(0, 9)
    const q = p.on(wide / 2 - 2.5, 0.3, 90)
    const high = Math.min(2.2, (Math.max(12, eave - 14) * 0.9) / (text.length * 1.35))
    const [w, h] = [high * 1.7, text.length * high * 1.35 + 1]
    const low = Math.min(12, Math.max(9.6, eave - h - 1))
    for (const k of [0, 180]) {
      const o = q.on(k ? 2.4 : 2.4, 0, k)
      const at = (u: number, v: number, off = 0): Corner => o.at(u, 0.25 + off, low + h / 2 + v)
      slab(s, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], 0.25, new T.Color(brand?.band ?? '#24476b'), at)
      ;[...text].forEach((c, i) => neonText(s, c, high, brand?.ink ?? '#fff3d6', (u, v, off = 0) => at(u, h / 2 - 0.5 - high * 0.68 - i * high * 1.35 + v, off + 0.05)))
    }
  },
  letters({ p, wide, eave, s, brand, says }) {
    const text = brand?.sign ?? says ?? ''
    const high = Math.min(4.6, (wide * 0.7) / lengthOf(text || 'ABC'))
    const ink = brand && new T.Color(brand.ink).getHSL({ h: 0, s: 0, l: 0 }).l > 0.4 ? brand.ink : '#fff3d6'
    neonText(s, text, high, ink, (u, v, off = 0) => p.at(u, 0.7 + off, eave > 40 ? eave - 2.4 - high + v : Math.max(12.6, eave - 2 - high) + v))
  },
  pole({ p, wide, s, brand, says }) {
    const q = p.on(-wide / 2 + 6, 26)
    for (const u of [-3, 3]) q.box(u, 0, 0.7, 0.7, -3, 24, DARK)
    const text = brand?.sign ?? says ?? 'ROOMS'
    for (const k of [0, 180]) {
      const o = q.on(0, 0, k)
      const at = (u: number, v: number, off = 0): Corner => o.at(u, 0.5 + off, 21 + v)
      const high = Math.min(2, 15 / lengthOf(text))
      slab(s, [[-9, -2.4], [8, -2.4], [10.5, 0.4], [8, 3], [-9, 3]], 0.5, new T.Color(brand?.band ?? '#c2602c'), at)
      neonText(s, text, high, brand?.ink ?? '#fff2cf', (u, v, off = 0) => at(u, 0.3 + v, off + 0.06))
      o.box(0, 0.2, 9, 0.5, 14.6, 17, PALE)
      o.say('VACANCY-ISH', 0, 15.8, 1, 0.55, DARK)
    }
  },
}
function pagoda(s: Solid, box: At['box'], eave: number, skin: Skin, over: number, steep: number) {
  const { x, z, turn, w, d } = box
  const by = Math.min(over, w * 0.2)
  const q = rect(-w / 2 - by, -d / 2 - by, w + 2 * by, d + 2 * by)
  const rise = Math.min(w, d) * steep
  const [a, b] = w > d ? [(w - d) / 2 + d * 0.12, d * 0.05] : [w * 0.05, (d - w) / 2 + w * 0.12]
  const [mid, cap] = [rect(-w / 2 + w * 0.12, -d / 2 + d * 0.12, w * 0.76, d * 0.76), rect(-a, -b, 2 * a, 2 * b)]
  const c = (p: Point, y: number): Corner => { const [u, v] = turned(x, z, turn, p); return [u, y, v] }
  // flat at its edge, and steeper the further up
  for (const [from, low, to, high] of [[q, eave - 0.8, mid, eave + rise * 0.34], [mid, eave + rise * 0.34, cap, eave + rise]] as const) from.forEach((p, i) => { const j = (i + 1) % 4; const f = [c(p, low), c(from[j], low), c(to[j], high), c(to[i], high)]; s.triangles([f[0], f[1], f[2], f[0], f[2], f[3]], skin.roof); s.line(f[0], f[3]); s.line(f[0], f[1]) })
  s.prism(rect(-a - 0.6, -b - 0.6, 2 * a + 1.2, 2 * b + 1.2).map((p) => turned(x, z, turn, p)), eave + rise - 0.3, eave + rise + 1, mix(skin.roof, DARK, 0.4))
}
/** What stands in front of a door, and would hide the shop that is there. */
const DOORS = new Set<Part>(['canopy', 'slab', 'glass', 'portico', 'steps', 'marquee', 'arches', 'bays', 'gate'])
/** Trades that are all of the house, so that its door is theirs. */
const HOUSES = new Set(['hotel', 'theater', 'cinema'])
/** Everything a stand-in has on top of the house that was drawn already. */
export function dress(s: Solid, b: Building & { sign?: number }, r: Rough, o: Standin, skin: Skin, kind: string) {
  const t = r.town!
  const front = t.walls.filter((w) => w.low < 9).sort((p, q) => +q.street - +p.street || q.long - p.long)[0] ?? t.walls[0]
  const own = r.shop && kind === 'hotel' ? t.walls.find((w) => w.turn === r.shop!.turn && Math.hypot(w.x - r.shop!.x, w.z - r.shop!.z) < 1) ?? front : front
  // the box around it, along its front; what goes on top of a crooked house is a little smaller than that
  const flat = t.outline.map((p) => turned(0, 0, -own.turn, [p[0] - own.x, p[1] - own.z]))
  const [x0, x1, z0, z1] = [Math.min(...flat.map((p) => p[0])), Math.max(...flat.map((p) => p[0])), Math.min(...flat.map((p) => p[1])), Math.max(...flat.map((p) => p[1]))]
  const full = Math.sqrt(Math.min(1, Math.abs(area(t.outline)) / ((x1 - x0) * (z1 - z0) || 1)))
  const [mx, mz] = full > 0.93 ? turned(own.x, own.z, own.turn, [(x0 + x1) / 2, (z0 + z1) / 2]) : middle(inset(t.outline, 1) ?? t.outline)
  const seed = Math.floor(dice(b.id + 71)() * 1000)
  const brand = kind === 'hotel' ? brandOf('hotel', signOf(b)) ?? null : null
  const at: At = { s, b, r, skin, brand, says: o.says, p: penAt(easel(s), own.x, own.z, own.turn, 0), wide: own.long, box: { x: mx, z: mz, turn: own.turn, w: (x1 - x0) * (full > 0.93 ? 1 : full * 0.94), d: (z1 - z0) * (full > 0.93 ? 1 : full * 0.94) }, eave: t.eave, seed }
  // whoever rents the front has the door there: the house has its own on another street, or none that anybody sees
  const [u, v] = r.shop ? turned(0, 0, -own.turn, [r.shop.x - own.x, r.shop.z - own.z]) : [0, 0]
  const taken = r.shop && !HOUSES.has(b.trade!) && r.shop.turn === own.turn && Math.abs(v) < 1 && Math.abs(u) < r.shop.w / 2 + 15
  const other = taken ? t.walls.filter((w) => w !== own && w.street && w.low < 9 && w.long > 30).sort((p, q) => q.long - p.long)[0] : own
  const door = other === own ? at : other && { ...at, p: penAt(easel(s), other.x, other.z, other.turn, 0), wide: other.long }
  for (const part of o.parts) { const to = DOORS.has(part) ? door : at; if (to) PARTS[part](to) }
}
