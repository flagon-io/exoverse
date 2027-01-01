/** What everything in the lab is put together with: parts of furniture as paint and as light, rows of lamps that wake up one after the other, and shapes that go around. */
import * as T from 'three'
import type { Part, Tone } from '@/rules/home/furniture'
import { polar } from '@/rules/lab/labplan'
import { LIT } from '@/rules/lab/labware'
import type { Item } from '@/rules/home/layout'
import type { Point } from '@/rules/home/plan'
import type { Corner, Solid } from '@/engine/paint/solid'
import { still } from '@/scene/earth/land'
import { fabric, stuff } from '@/engine/paint/tints'
import { type Draw, Pile } from '@/scene/kit/kit'

export const paint = (c: string) => new T.Color(c)
export const TAU = Math.PI * 2
export const rad = (d: number) => (d * Math.PI) / 180
/** On its way to something, the same at any number of pictures a second. */
export const ease = (from: number, to: number, by: number, dt: number) => from + (to - from) * (1 - Math.exp(-by * dt))
const [PAPER, INK] = [paint('#f3eee2'), paint('#2b2a2d')]
const NAMED: Partial<Record<Tone, string>> = { glow: '#ffd98a', screen: '#86ecff', red: '#d9503f', leaf: '#4f9e63' }
const COLORS = new Map<Tone, T.Color>()
const tint = (t: Tone) => { let c = COLORS.get(t); if (!c) COLORS.set(t, (c = typeof t === 'number' ? PAPER.clone().lerp(INK, t) : t in NAMED ? paint(NAMED[t]!) : (stuff(t) ?? paint('#ff00ff')))); return c }
const shines = (t: Tone) => LIT.has(t) || t === 'glow' || t === 'screen'
/** The parts of some furniture that are painted, or those that shine. */
export const drawParts = (all: Part[], lit = false, /** For what is in every home as well: the cloth it has there. */ kind = ''): Draw => (q) => { for (const p of all) if (p.tone !== 'none' && shines(p.tone) === lit) q.part(p, 0, 0, 0, 0, kind && !lit ? fabric('light', kind, p.tone, tint) : tint(p.tone)) }

/** Lamps in rows. How bright each row is: 0 dark, 1 on. */
export function buildRows(root: T.Object3D, many: number) {
  const rows = Array.from({ length: many }, () => ({ pile: new Pile() as Pile | null, mats: [] as T.MeshBasicMaterial[], now: 0, to: 0, late: 0 }))
  const show = (r: (typeof rows)[number]) => { for (const m of r.mats) m.color.setScalar(0.16 + 0.84 * r.now) }
  return {
    pile: (row: number) => rows[row].pile!,
    /** Something that shines and moves by itself belongs to a row as well. */
    join(row: number, o: T.Object3D) { o.traverse((c) => { if (c instanceof T.Mesh && c.material instanceof T.MeshBasicMaterial) rows[row].mats.push(c.material) }); show(rows[row]); return o },
    build() { for (const [i, r] of rows.entries()) { this.join(i, r.pile!.build(root, { lit: true, strength: 0.5 })); r.pile = null } },
    set(row: number, to: number, at = false) { const r = rows[row]; r.to = to; if (at) { r.now = to; show(r) } },
    at: (row: number) => rows[row].now,
    many,
    tick(dt: number) {
      for (const r of rows) {
        if (Math.abs(r.now - r.to) < 0.004) continue
        r.now = ease(r.now, r.to, 6, dt)
        show(r)
      }
    },
  }
}
export type Rows = ReturnType<typeof buildRows>

/** Something that shines, by itself. */
export const lamp = (color: string, o = 1) => still(new T.MeshBasicMaterial({ color, side: T.DoubleSide, transparent: o < 1, opacity: o, depthWrite: o === 1 }))

// ---------- shapes that go around the hall ----------
const on = (deg: number, r: number, y: number): Corner => { const [x, z] = polar(deg, r); return [x, y, z] }
/** Flat, between two distances from the middle and two angles. */
export function annulus(q: Solid, r0: number, r1: number, y: number, c: T.Color, { n = 72, from = 0, to = 360, inked = false } = {}) {
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n]
    const [p, u, v, w] = [on(a, r0, y), on(a, r1, y), on(b, r1, y), on(b, r0, y)]
    q.triangles(r0 > 0.01 ? [p, u, v, p, v, w] : [p, u, v], c)
    if (inked) q.line(p, w), q.line(u, v)
  }
}
/** Upright, around the middle. */
export function band(q: Solid, r: number, y0: number, y1: number, c: T.Color, { n = 72, from = 0, to = 360, r1 = r, inked = true, posts = false } = {}) {
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n]
    const [p, u, v, w] = [on(a, r, y0), on(b, r, y0), on(b, r1, y1), on(a, r1, y1)]
    // seen from the middle
    q.triangles([p, v, u, p, w, v], c)
    if (inked) q.line(p, u), q.line(w, v)
    if (posts) q.line(p, w)
  }
}
/** A piece of a ring with a thickness, as the floor of a gallery is. */
export function curb(q: Solid, r0: number, r1: number, y0: number, y1: number, c: T.Color, o: { n?: number; from?: number; to?: number; top?: T.Color } = {}) {
  annulus(q, r0, r1, y1, o.top ?? c, { ...o, inked: true })
  annulus(q, r0, r1, y0, c, o)
  band(q, r0, y0, y1, c, o)
  band(q, r1, y0, y1, c, o)
}
/** The outline of something round on the floor, kept inside of the hall. */
export const round = (x: number, z: number, r: number, most: number, n = 64): Point[] => Array.from({ length: n }, (_, i): Point => { const a = (i / n) * TAU; const [u, v] = [x + Math.cos(a) * r, z + Math.sin(a) * r]; const l = Math.hypot(u, v); return l > most ? [(u / l) * most, (v / l) * most] : [u, v] })
/** Stands a group where a thing of the plan is. */
export function seat<O extends T.Object3D>(o: O, i: Pick<Item, 'x' | 'y' | 'z' | 'turn'>): O {
  o.position.set(i.x, i.y, i.z)
  o.rotation.y = rad(-i.turn)
  return o
}
/** A tube along some points. */
export const tube = (points: Corner[], r: number, sides = 8, more = 6) => new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)), false, 'centripetal'), Math.max(4, points.length * more), r, sides)
export const noise = (k: number) => { const n = Math.sin(k * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n) }

// ---------- pipes ----------
const BLACK = paint('#1d1a2e')
const v3 = (c: Corner) => new T.Vector3(...c)
/** A pipe with straight pieces only, a round joint at every corner, and a collar wherever it begins or ends. */
export function run(q: Solid, at: Corner[], r: number, c: T.Color, joint: T.Color = BLACK, ends = true) {
  for (let i = 1; i < at.length; i++) {
    const [a, b] = [v3(at[i - 1]), v3(at[i])]
    const way = b.clone().sub(a)
    const long = way.length()
    const turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize())
    const piece = (from: number, to: number, wide: number, color: T.Color, crease: number) => { const m = a.clone().addScaledVector(way, (from + to) / 2); q.add(new T.CylinderGeometry(wide, wide, to - from, 16).applyQuaternion(turn).translate(m.x, m.y, m.z), color, crease) }
    piece(0, long, r, c, 60)
    if (ends && i === 1) piece(0, 0.3, r * 1.4, joint, 40)
    if (ends && i === at.length - 1) piece(long - 0.3, long, r * 1.4, joint, 40)
    if (i > 1) { q.add(new T.SphereGeometry(r * 1.32, 14, 10).translate(...at[i - 1]), joint, 80); piece(r * 1.1, r * 1.1 + 0.2, r * 1.4, joint, 40) }
    if (i < at.length - 1) piece(long - r * 1.1 - 0.2, long - r * 1.1, r * 1.4, joint, 40)
  }
}
/** A spot on a way, k of it along. */
export function along(at: Corner[], k: number, to: T.Vector3) {
  const long = at.slice(1).map((p, i) => v3(p).distanceTo(v3(at[i])))
  let left = Math.max(0, Math.min(1, k)) * long.reduce((a, b) => a + b, 0)
  for (const [i, l] of long.entries()) { if (left <= l || i === long.length - 1) return to.copy(v3(at[i])).lerp(v3(at[i + 1]), Math.min(1, left / l)); left -= l }
  return to
}
