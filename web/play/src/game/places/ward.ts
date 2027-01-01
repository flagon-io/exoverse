/** The Ward, as it looks: the hall, its beds and who is in them, the corridor behind the wall, two nurses and a doctor. Where things are and who sees whom is in rules/places/ward.ts. */
import * as T from 'three'
import { past, stepOf } from '@/rules/story/story'
import { ALOFT, ARCH, ASIDE, ASKED, BAY, BAYS, BED, BEDS, type Bed, bed, between, BLUE, breath, CATCH, type Cough, COUGHS, CRAWL, DOCTOR, END, flies, GREEN, HALF, LONG, MINE, NEXT, type Nurse, NURSES, PASSING, PITCH, REST, round, sight, TUCKED, WHITE, WIDE } from '@/rules/places/ward'
import { WARD } from '@/rules/story/journey'
import type { V3 } from '@/rules/space/planets'
import { type Alien, buildAlien } from '@/scene/people/aliens'
import { buildSheet, type Sheet } from '@/scene/things/door'
import { still } from '@/scene/earth/land'
import { covered, shutEyes, travelling } from '@/game/portal'
import type { Corner, Solid } from '@/engine/paint/solid'
import { wear } from '@/scene/people/species/wardrobe'
import { did, speak, story } from '@/state/story'
import { bar, thing } from '@/scene/space/surface'
import { type Around, lit, pick, type Stage } from './towns'
import type { Steps } from '@/engine/render/warm'
import { can, orb } from '@/scene/kit/exoparts'
import { box, type Draw, letter, paint, Pile, poly, posed, say, type Sign, troupe } from '@/scene/kit/kit'

const [FLOOR, TILE, RUNNER, WALL, DADO, VAULT, RIB, IRON, SHEET, PILLOW, WOOD, DARK] = ['#5d678f', '#667099', '#7580a8', '#8791b8', '#4f8a8c', '#6d779e', '#565f86', '#efe6cf', '#f7f1e2', '#fffaf0', '#8a5f48', '#2a2f4a'].map(paint)
const [GLOW, BULB, POOL, HALO] = ['#ffd890', '#fff3c4', '#a39a92', '#c9b79c'].map(paint)
const BLANKETS = ['#c8584c', '#d79b3c', '#5f86bc', '#7f9c58', '#9a6da6', '#c97a52', '#4f9a94'].map(paint)
const DOORS = ['#e9c25a', '#6fae8e', '#d9705a', '#8fb2d6', '#b48ac0', '#e8a06a', '#9db36a', '#f0e2bc'].map(paint)
const RED = '#e8384f'
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// ---------- one bay of it ----------
const high = (x: number) => 9.5 + 8 * Math.sqrt(Math.max(0, 1 - (x / HALF) ** 2))
const PROFILE = Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (1 - i / 10); return [Math.cos(a) * HALF, 9.5 + 8 * Math.sin(a)] as const })
/** A wall along the hall, seen from the inside, with a way through it or without. */
function side(q: Solid, x: number, open: boolean) {
  const to = -BAY * PITCH
  const [a, b] = [-NEXT.at + NEXT.wide / 2, -NEXT.at - NEXT.wide / 2]
  for (const [y0, y1, c] of [[0, 4, DADO], [4, 9.5, WALL]] as const) for (const [z0, z1] of open ? [[0, a], [b, to]] : [[0, to]]) q.triangles([[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y0, z0], [x, y1, z1], [x, y1, z0]], c)
  for (const [z0, z1] of open ? [[0, a], [b, to]] : [[0, to]]) { q.line([x, 4, z0], [x, 4, z1]); q.line([x, 0, z0], [x, 0, z1]) }
  if (!open) return
  q.triangles([[x, 9, a], [x, 9, b], [x, 9.5, b], [x, 9, a], [x, 9.5, b], [x, 9.5, a]], WALL)
  q.line([x, 0, a], [x, 9, a], [x, 9, b], [x, 0, b])
}
/** Its head on the origin, its foot towards +x. */
const frame: Draw = (q) => {
  const { long, wide } = BED
  const w = wide / 2
  for (const z of [-w, w]) {
    bar(q, [0.15, 0, z], [0.15, 5.4, z], 0.28, IRON); bar(q, [long, 0, z], [long, 3.9, z], 0.28, IRON)
    orb(q, 0.15, 5.5, z, 0.22, IRON, 7); orb(q, long, 4, z, 0.22, IRON, 7)
  }
  for (const [x, tops] of [[0.15, [5.1, 3.4]], [long, [3.7, 2.4]]] as const) {
    for (const y of tops) bar(q, [x, y, -w], [x, y, w], 0.2, IRON)
    for (const z of [-1.25, 0, 1.25]) bar(q, [x, tops[1], z], [x, tops[0], z], 0.12, IRON)
  }
  box(q, 0.4, 1.5, -w + 0.1, long - 0.7, 0.95, wide - 0.2, SHEET)
  box(q, 0.55, 2.45, -1.9, 1.9, 0.5, 3.8, PILLOW)
}
const lamp: Draw = (q) => { bar(q, [0, 7.2, 0], [1.2, 7.5, 0], 0.14, IRON); q.add(new T.ConeGeometry(0.62, 0.6, 12, 1, true).translate(1.2, 7.35, 0), paint('#4f8a8c'), 40) }
/** What one bay is made of, from its front to 60 feet on. next: one of the halls next door, which nobody goes into. */
const bay = (next: boolean): Draw => (q, f) => {
  const to = -BAY * PITCH
  q.triangles([[-HALF, 0, 0], [HALF, 0, 0], [HALF, 0, to], [-HALF, 0, 0], [HALF, 0, to], [-HALF, 0, to]], FLOOR)
  q.triangles([[-3, 0.02, 0], [3, 0.02, 0], [3, 0.02, to], [-3, 0.02, 0], [3, 0.02, to], [-3, 0.02, to]], RUNNER)
  for (let i = 0; i < 10; i++) for (const k of [-1, 1]) { const [x, z] = [k * (i % 2 ? 4.2 : 6.2), -3 - i * 6]; q.triangles([[x - 1, 0.02, z + 3], [x + 1, 0.02, z + 3], [x + 1, 0.02, z - 3], [x - 1, 0.02, z + 3], [x + 1, 0.02, z - 3], [x - 1, 0.02, z - 3]], TILE) }
  for (const x of [-3, 3]) q.line([x, 0.03, 0], [x, 0.03, to])
  for (let z = 0; z > to; z -= 6) f.line([-HALF, 0.03, z], [HALF, 0.03, z])
  side(q, -HALF, next); side(q, HALF, true)
  for (let i = 0; i < 10; i++) { const [[x0, y0], [x1, y1]] = [PROFILE[i], PROFILE[i + 1]]; q.triangles([[x0, y0, 0], [x1, y1, 0], [x1, y1, to], [x0, y0, 0], [x1, y1, to], [x0, y0, to]], i % 2 ? VAULT : paint('#737da5')) }
  for (const z of [0, -30]) for (let i = 0; i < 10; i++) { const [[x0, y0], [x1, y1]] = [PROFILE[i], PROFILE[i + 1]]; bar(q, [x0, y0 - 0.2, z], [x1, y1 - 0.2, z], 0.7, RIB) }
  // through the wall to the next one: a short way with a rope across it
  {
    const [a, b] = [-NEXT.at + NEXT.wide / 2, -NEXT.at - NEXT.wide / 2]
    for (const z of [a, b]) q.triangles([[HALF, 0, z], [HALF + 10, 0, z], [HALF + 10, 9, z], [HALF, 0, z], [HALF + 10, 9, z], [HALF, 9, z]], WALL)
    q.triangles([[HALF, 0, a], [HALF + 10, 0, a], [HALF + 10, 0, b], [HALF, 0, a], [HALF + 10, 0, b], [HALF, 0, b]], TILE)
    q.triangles([[HALF, 9, a], [HALF + 10, 9, a], [HALF + 10, 9, b], [HALF, 9, a], [HALF + 10, 9, b], [HALF, 9, b]], VAULT)
    if (!next) for (const z of [a - 0.5, b + 0.5]) { can(q, HALF + 3.6, 0, z, 0.4, 0.2, IRON, 10); bar(q, [HALF + 3.6, 0, z], [HALF + 3.6, 3.2, z], 0.2, IRON) }
    if (!next) for (let i = 0; i < 6; i++) { const p = (k: number): Corner => [HALF + 3.6, 3 - Math.sin((k / 6) * Math.PI) * 0.8, a - 0.5 + ((b - a + 1) * k) / 6]; bar(q, p(i), p(i + 1), 0.22, paint(RED)) }
  }
}
/** What shines in it by itself: a bulb over each bed, what of it falls on the wall, and what of it falls on the floor. */
const shine: Draw = (q) => {
  for (let i = 0; i < BAY; i++) for (const k of [-1, 1]) {
    const z = -(i + 0.5) * PITCH
    orb(q, k * (HALF - 1.7), 7.1, z, 0.34, BULB, 8)
    const fan = (r: number, y: number, c: T.Color, x: number) => { for (let n = 0; n < 12; n++) { const p = (m: number): Corner => [x, y + Math.sin((m / 12) * Math.PI * 2) * r, z + Math.cos((m / 12) * Math.PI * 2) * r * 0.9]; q.triangles([[x, y, z], p(n), p(n + 1)], c) } }
    fan(1.7, 7, HALO, k * (HALF - 0.05)); fan(1.05, 7, GLOW, k * (HALF - 0.08))
    for (let n = 0; n < 16; n++) { const p = (m: number): Corner => [k * 7.6 + Math.cos((m / 16) * Math.PI * 2) * 3.6, 0.05, z + Math.sin((m / 16) * Math.PI * 2) * 4.4]; q.triangles([[k * 7.6, 0.05, z], p(n), p(n + 1)], POOL) }
  }
}

// ---------- who is in them ----------
const colorOf = (n: number) => BLANKETS[(n * 3 + (n >> 2)) % BLANKETS.length]
/** Somebody asleep: a door on its back, and a blanket up to the handle. full: how full of air. */
const sleeper = (n: number, full: number): Draw => (q, f) => {
  const c = DOORS[(n * 5 + 3) % DOORS.length]
  const dark = c.clone().multiplyScalar(0.8)
  const up = 0.16 * full
  box(q, 1.1, 2.95 + up, -1.75, 7.4, 0.32, 3.5, c)
  const [y, kind] = [3.28 + up, n % 4]
  // each has a face of its own, as doors do
  if (kind === 0) for (const z of [-1.3, 0.2]) box(q, 1.6, y, z, 1.9, 0.07, 1.1, dark)
  if (kind === 1) for (let i = 0; i < 3; i++) box(q, 1.5 + i * 0.85, y, -1.3, 0.55, 0.07, 2.6, dark)
  if (kind === 2) q.add(new T.CylinderGeometry(0.72, 0.72, 0.09, 18).translate(2.5, y + 0.03, 0), paint('#bfe4ea'), 30)
  if (kind === 3) { box(q, 1.5, y, -1.2, 2.1, 0.06, 2.4, dark); box(q, 2.1, y + 0.05, -0.5, 0.35, 0.1, 1, paint('#ffd84a')) }
  orb(q, 4.15, y + 0.14, 1.3, 0.2, paint('#ffd84a'), 8)
  blanket(colorOf(n), full)(q, f)
}
/** It hangs over both sides, and is highest in the middle. */
const blanket = (b: T.Color, full = 0): Draw => (q) => {
  const pale = b.clone().lerp(paint('#ffffff'), 0.32)
  const xs = [4.5, 5.2, 7, 8.4, 8.95]
  const across = [[-2.62, 1.9], [-2.4, 3], [-1.3, 3.55], [0, 3.72], [1.3, 3.55], [2.4, 3], [2.62, 1.9]] as const
  const at = (i: number, j: number): Corner => { const [z, h] = across[j]; const k = [0.75, 1, 1, 0.8, 0.1][i]; return [xs[i], h + (h > 2.5 ? (h - 2.6) * 0.55 * full * k - (1 - k) * 0.5 : 0), z] }
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < across.length - 1; j++) q.triangles([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1)], i ? b : pale)
  for (const i of [0, 1, 4]) q.line(...across.map((_, j) => at(i, j)))
  for (const j of [0, 6]) q.line(...xs.map((_, i) => at(i, j)))
}
/** Tight over nobody, or thrown back. */
const made = (color: T.Color, back: boolean): Draw => (q) => {
  const pale = color.clone().lerp(paint('#ffffff'), 0.32)
  if (!back) { box(q, 3.4, 2.45, -2.55, 5.5, 0.22, 5.1, color); box(q, 3.4, 2.67, -2.55, 0.9, 0.06, 5.1, pale); return }
  box(q, 6.4, 2.45, -2.55, 2.5, 0.5, 5.1, color); poly(q, [[6.4, 2.95, -2.5], [6.4, 2.95, 2.5], [5.2, 2.5, 3.1], [5, 2.5, -1.8]], pale)
}
/** One of the three that matter: a door that can lie, sit up, and stand. Built standing, with its front to +z. */
function patient(long: number, draw: (root: T.Group) => void) {
  const [root, body, inner] = [new T.Group(), new T.Group(), new T.Group()]
  // its head to the wall, its front to the ceiling
  inner.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 0, -1), new T.Vector3(-1, 0, 0), new T.Vector3(0, 1, 0)))
  draw(inner)
  // it has to fit under the blanket
  inner.scale.set(0.86, 1, 1)
  body.add(inner)
  root.add(body)
  return { root, inner, /** 0 lies flat, 1 leans against the head of the bed. air: how full it is. */ up(k: number, air: number) { body.position.set(1.2 + long - (long - 2.2) * k, 3 + 0.14 * air, 0); body.rotation.z = -1.2 * k } }
}
const leaf = (q: Solid, c: T.Color) => { for (const k of [-1, 1]) box(q, k * 1.75 - 0.2, 0, -0.16, 0.4, 7.2, 0.32, c); box(q, -1.95, 7, -0.16, 3.9, 0.4, 0.32, c); box(q, -1.95, 0, -0.16, 3.9, 0.3, 0.32, c) }

// ---------- what they cough up ----------
const CHINA = paint('#f4f6ff'), RIM = paint('#4a72c4')
const plate = (q: Solid, y: number, r: number) => { can(q, 0, y, 0, r * 0.7, 0.1, CHINA, 18, r); q.add(new T.TorusGeometry(r * 0.86, 0.05, 4, 20).rotateX(Math.PI / 2).translate(0, y + 0.1, 0), RIM, 40) }
/** A gull, or with a longer neck a goose. */
const bird = (neck: number, down: string): Draw => (q) => {
  q.add(new T.SphereGeometry(1, 12, 8).scale(0.55, 0.5, 1.1), paint(down), 60)
  bar(q, [0, 0.2, 0.8], [0, 0.35 + neck, 1.2 + neck * 0.5], 0.34, paint(down))
  orb(q, 0, 0.5 + neck, 1.3 + neck * 0.5, 0.3, paint(down), 9)
  q.add(new T.ConeGeometry(0.13, 0.5, 6).rotateX(Math.PI / 2).translate(0, 0.46 + neck, 1.75 + neck * 0.5), paint('#f0902f'), 40)
  for (const k of [-1, 1]) orb(q, k * 0.22, 0.6 + neck, 1.45 + neck * 0.5, 0.05, DARK, 5)
}
const wing: Draw = (q) => poly(q, [[0, 0, 0.6], [1.5, 0.1, 0.4], [2.3, 0, -0.5], [1.2, 0, -0.5], [0, 0, -0.6]], paint('#dfe4f0'))
const THINGS: Record<Cough, Draw> = {
  plates: (q) => { for (let i = 0; i < 6; i++) plate(q, i * 0.2 - 0.6, 1.1) },
  tureen: (q) => { can(q, 0, -0.8, 0, 0.5, 0.2, CHINA, 16, 0.4); q.add(new T.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1.15, 0.85, 0.85).translate(0, 0.2, 0), CHINA, 60); q.add(new T.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.15, 0.5, 0.85).translate(0, 0.24, 0), CHINA, 60); orb(q, 0, 0.85, 0, 0.17, RIM, 8); for (const k of [-1, 1]) orb(q, k * 1.25, 0.15, 0, 0.18, RIM, 8) },
  cup: (q) => { plate(q, -0.5, 0.8); can(q, 0, -0.35, 0, 0.3, 0.75, CHINA, 14, 0.52); q.add(new T.TorusGeometry(0.24, 0.06, 5, 12).translate(0.6, 0.05, 0), CHINA, 40); bar(q, [0, 0, 0], [-0.4, 0.95, 0.2], 0.09, IRON) },
  gravy: (q) => { can(q, 0, -0.55, 0, 0.45, 0.14, CHINA, 14); q.add(new T.SphereGeometry(1, 14, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.55, 0.5).translate(0, 0.15, 0), CHINA, 60); poly(q, [[0.6, 0.15, -0.35], [1.35, 0.42, 0], [0.6, 0.15, 0.35]], CHINA); can(q, 0, 0.08, 0, 0.46, 0.06, WOOD, 14) },
  sled: (q) => { for (const k of [-1, 1]) { bar(q, [k * 0.7, -0.4, -1.5], [k * 0.7, -0.4, 1.3], 0.13, paint(RED)); bar(q, [k * 0.7, -0.4, 1.3], [k * 0.7, 0.3, 1.8], 0.13, paint(RED)); for (const z of [-1, 0.7]) bar(q, [k * 0.7, -0.4, z], [k * 0.7, 0.05, z], 0.1, IRON) } for (const x of [-0.8, -0.25, 0.3]) box(q, x, 0.05, -1.5, 0.48, 0.12, 2.9, paint('#d9a066')); orb(q, 0, 0.2, -0.6, 0.42, PILLOW, 8, 0.5) },
  goose: bird(0.9, '#fbf6e8'),
  umbrella: (q) => { q.add(new T.ConeGeometry(1.5, 0.8, 8, 1, true).translate(0, 0.6, 0), paint('#5a7ad0'), 10); bar(q, [0, -1.2, 0], [0, 1.2, 0], 0.09, WOOD); q.add(new T.TorusGeometry(0.2, 0.05, 5, 10, Math.PI).rotateZ(Math.PI).translate(0.2, -1.2, 0), WOOD, 40) },
}

/** Something to do that is only there while it makes sense. */
function acts(s: Stage) {
  const all: { when: () => boolean; it: Stage['acts'][number] }[] = []
  return {
    add(when: () => boolean, ...act: Parameters<Stage['act']>) { s.act(...act); all.push({ when, it: s.acts.pop()! }) },
    look() { for (const { when, it } of all) { const [n, on] = [s.acts.indexOf(it), when()]; if (on && n < 0) s.acts.push(it); else if (!on && n >= 0) s.acts.splice(n, 1) } },
  }
}

export function* ward(s: Stage, { to, sound, wanted, home, eyes }: Around): Steps {
  const root = s.root
  const at = () => { const now = story(); return past(now, WARD.id) ? WARD.steps.length : now.at[WARD.id] ? stepOf(now, WARD).i : -1 }
  const step = (on: string) => WARD.steps.findIndex((t) => t.on.includes(on))
  /** Whether something is what comes next, and whether it is done. */
  const next = (on: string) => at() === step(on)
  const done = (on: string) => at() > step(on)
  const over = () => at() >= WARD.steps.length
  const settled = over()

  // ---------- the hall ----------
  const [here, there] = [new Pile().put(bay(false)), new Pile().put(bay(true))]
  const [beds, nextdoor] = [new Pile(), new Pile()]
  for (let i = 0; i < BAY; i++) for (const k of [-1, 1]) {
    const z = -(i + 0.5) * PITCH
    const [x, turn] = [k * (HALF - BED.gap), k < 0 ? 0 : Math.PI]
    for (const p of [beds, nextdoor]) p.put(frame, x, 0, z, turn).put(lamp, k * (HALF - 0.3), 0, z, turn)
    nextdoor.put(sleeper(i * 2 + (k > 0 ? 1 : 0), 0.4), x, 0, z, turn)
  }
  yield
  const store = new T.Group()
  const like = (p: Pile, o: Parameters<Pile['build']>[1] = {}) => p.build(store, o)
  const [hall, side_, stands, crowd, light] = [like(here, { shadow: false, pale: 0.045, near: [30, 120], far: [120, 230] }), like(there, { shadow: false, pale: 0.045, near: [30, 120], far: [120, 230] }), like(beds, { far: [90, 220] }), like(nextdoor, { shadow: false, far: [90, 220] }), like(new Pile().put(shine), { lit: true })]
  yield
  const rooms: { g: T.Group; x: number; z: number }[] = []
  const again = (x: number, z: number, all: T.Group[]) => { const g = new T.Group(); for (const o of all) g.add(o.clone()); g.position.set(x, 0, z); root.add(g); rooms.push({ g, x, z: z - (BAY * PITCH) / 2 }) }
  for (let i = 0; i < BAYS; i++) {
    again(0, -i * BAY * PITCH, [hall, stands, light])
    for (const k of [1, 2]) again(k * NEXT.every, -i * BAY * PITCH, [side_, crowd, light])
    yield
  }

  // ---------- both of its ends, and the arch in between ----------
  const signs: Sign[] = BEDS.map((b) => ({ text: String(b.n), high: 1.15, ink: '#2a2f4a', under: '#fff6e2', at: [b.head[0] - b.side * -0.35, 8.75, b.foot[1]] as V3, turn: (-b.side * Math.PI) / 2 }))
  const ends = new Pile()
  const wallTo = (z: number, color = WALL): Draw => (q) => { poly(q, [[-HALF, 0, z], [HALF, 0, z], ...[...PROFILE].reverse().map(([x, y]): Corner => [x, y, z])], color) }
  ends.put(wallTo(0.02)).put((q) => {
    // two wings that say what to do, and have never done it
    for (const k of [-1, 1]) { box(q, k * 2.6 - 2.5, 0, -0.3, 5, 9, 0.3, paint('#6fae8e')); box(q, k * 2.6 - 1.7, 5, -0.38, 3.4, 2.4, 0.1, paint('#bfe4ea')); box(q, k * 2.6 - 1.7, 3.2, -0.38, 3.4, 0.7, 0.1, paint('#ffd84a')) }
  })
  signs.push({ text: 'PUSH', high: 0.66, ink: '#2a2f4a', at: [-2.6, 3.55, -0.42], turn: Math.PI }, { text: 'PUSH', high: 0.66, ink: '#2a2f4a', at: [2.6, 3.55, -0.42], turn: Math.PI }, { text: 'VISITING HOURS: OVER', high: 1.1, ink: '#fff6e2', under: '#4f8a8c', at: [0, 11.2, -0.3], turn: Math.PI })
  ends.put((q) => {
    // seven feet to each side of the aisle, and a flat arch over it
    for (const k of [-1, 1]) { const x = [k * HALF, k * 7]; poly(q, [[x[0], 0, 0.5], [x[1], 0, 0.5], [x[1], 9.5, 0.5], [x[0], 9.5, 0.5]], WALL); poly(q, [[x[0], 0, -0.5], [x[1], 0, -0.5], [x[1], 9.5, -0.5], [x[0], 9.5, -0.5]], WALL); box(q, k * 7 - 0.5, 0, -0.9, 1, 11, 1.8, IRON) }
    for (const z of [0.5, -0.5]) poly(q, [[-HALF, 9.5, z], [-7, 9.5, z], [-7, 11, z], [7, 11, z], [7, 9.5, z], [HALF, 9.5, z], [12, high(12), z], [6, high(6), z], [0, high(0), z], [-6, high(-6), z], [-12, high(-12), z]].slice(0) as Corner[], WALL)
    box(q, -7.5, 11, -0.9, 15, 0.8, 1.8, IRON)
  }, 0, 0, ARCH)
  signs.push({ text: '1 – 60', high: 1.9, ink: '#2a2f4a', under: '#fff6e2', at: [0, 13.4, ARCH + 0.6] }, { text: '61 – 100', high: 1.9, ink: '#2a2f4a', under: '#fff6e2', at: [0, 13.4, ARCH - 0.6], turn: Math.PI })
  // the end of it, where there is no bed but a desk, a stove and soup
  const [front, back] = [-LONG, END]
  ends.put((q) => {
    q.triangles([[-HALF, 0, front], [HALF, 0, front], [HALF, 0, back], [-HALF, 0, front], [HALF, 0, back], [-HALF, 0, back]], FLOOR)
    for (const x of [-HALF, HALF]) for (const [y0, y1, c] of [[0, 4, DADO], [4, 9.5, WALL]] as const) q.triangles([[x, y0, front], [x, y0, back], [x, y1, back], [x, y0, front], [x, y1, back], [x, y1, front]], c)
    for (let i = 0; i < 10; i++) { const [[x0, y0], [x1, y1]] = [PROFILE[i], PROFILE[i + 1]]; q.triangles([[x0, y0, front], [x1, y1, front], [x1, y1, back], [x0, y0, front], [x1, y1, back], [x0, y0, back]], i % 2 ? VAULT : paint('#737da5')) }
    box(q, -7, 0.02, back + 5, 14, 0.05, 20, paint('#b8574c')); box(q, -6.2, 0.07, back + 5.8, 12.4, 0.04, 18.4, paint('#d9a066'))
  }).put(wallTo(back + 0.05))
  ends.put((q) => {
    box(q, -4, 2.7, -1.6, 8, 0.3, 3.2, WOOD); for (const k of [-1, 1]) box(q, k * 3.4 - 0.5, 0, -1.4, 1, 2.7, 2.8, WOOD)
    can(q, -2, 3, 0, 0.95, 1.05, paint('#c8584c'), 18, 1.05); can(q, -2, 4.02, 0, 0.95, 0.06, paint('#e0a040'), 18); for (const k of [-1, 1]) orb(q, -2 + k * 1.15, 3.75, 0, 0.2, IRON, 7); bar(q, [-1.9, 3.9, 0], [-1.3, 5.2, 0.3], 0.13, IRON)
    for (let i = 0; i < 3; i++) can(q, 0.4, 3 + i * 0.24, 0.3, 0.36, 0.3, PILLOW, 12, 0.6)
    for (let i = 0; i < 5; i++) box(q, 1.7 + (i % 2) * 0.12, 3 + i * 0.16, -0.8, 1.5, 0.15, 1.9, i % 2 ? PILLOW : paint('#e8d9b4'))
  }, -1, 0, back + 13)
  ends.put((q) => {
    // a stove, and clean blankets up to the ceiling on both sides of it
    box(q, -2, 0, -1.4, 4, 5, 2.8, DARK); box(q, -2.3, 5, -1.7, 4.6, 0.4, 3.4, IRON); can(q, 0, 5.4, -0.3, 0.55, 11, DARK, 12); box(q, -1.4, 1.2, 1.4, 2.8, 2.2, 0.1, paint('#ff9a4a')); for (const x of [-0.7, 0, 0.7]) box(q, x - 0.08, 1.2, 1.5, 0.16, 2.2, 0.08, DARK)
    for (const k of [-1, 1]) for (let r = 0; r < 3; r++) { box(q, k * 9.5 - 4.6, 1 + r * 2.7, -1.6, 9.2, 0.25, 2.9, WOOD); for (let i = 0; i < 5; i++) for (let j = 0; j < 3 + ((i + r) % 2); j++) box(q, k * 9.5 - 4.2 + i * 1.75, 1.25 + r * 2.7 + j * 0.48, -1.3, 1.5, 0.44, 2.3, BLANKETS[(i * 3 + j + r) % BLANKETS.length]) }
  }, 0, 0, back + 2)
  signs.push({ text: 'NINE HUNDRED, AND SOUP', high: 1.1, ink: '#fff6e2', under: '#4f8a8c', at: [0, 11.4, back + 2.6] })
  NEXT.name.slice(0, 1).forEach((text) => { for (let i = 0; i < BAYS; i++) signs.push({ text, high: 0.9, ink: '#fff6e2', under: '#4f8a8c', at: [HALF - 0.45, 10.35, -i * BAY * PITCH - NEXT.at], turn: -Math.PI / 2 }) })
  ends.build(root, { shadow: false, pale: 0.045, near: [30, 120], far: [120, 230] })
  letter(root, signs)
  new Pile().put((q) => { for (let n = 0; n < 24; n++) { const p = (m: number): Corner => [Math.cos((m / 24) * Math.PI * 2) * 6, 0.13, back + 8 + Math.sin((m / 24) * Math.PI * 2) * 4]; q.triangles([[0, 0.13, back + 8], p(n), p(n + 1)], paint('#f0b46a')) } }).build(root, { lit: true })
  yield

  // ---------- behind the wall ----------
  const low = new T.Group()
  const crawl = new Pile()
  const [w0, w1] = CRAWL.x
  crawl.put((q) => {
    const [a, b, mud, plank] = [CRAWL.from, CRAWL.to, paint('#6b5648'), paint('#9a7656')]
    q.triangles([[w0, 0, a], [w1, 0, a], [w1, 0, b], [w0, 0, a], [w1, 0, b], [w0, 0, b]], paint('#57463c'))
    q.triangles([[w0, CRAWL.high, a], [w1, CRAWL.high, a], [w1, CRAWL.high, b], [w0, CRAWL.high, a], [w1, CRAWL.high, b], [w0, CRAWL.high, b]], paint('#4a3b36'))
    for (const x of [w0, w1]) q.triangles([[x, 0, a], [x, 0, b], [x, CRAWL.high, b], [x, 0, a], [x, CRAWL.high, b], [x, CRAWL.high, a]], mud)
    for (const z of [a, b]) poly(q, [[w0, 0, z], [w1, 0, z], [w1, CRAWL.high, z], [w0, CRAWL.high, z]], mud)
    for (let z = a - 4; z > b; z -= 12) { for (const x of [w0 + 0.2, w1 - 0.2]) box(q, x - 0.2, 0, z - 0.25, 0.4, CRAWL.high, 0.5, plank); box(q, w0, CRAWL.high - 0.4, z - 0.25, w1 - w0, 0.4, 0.5, plank) }
    for (const n of CRAWL.by) { const z = bed(n).foot[1]; box(q, w1 - 0.12, 0, z - 1.6, 0.12, 3.6, 3.2, colorOf(n)) }
  })
  crawl.build(low, { shadow: false, near: [20, 70], far: [50, 150] })
  new Pile().put((q) => { for (let z = CRAWL.from - 10; z > CRAWL.to; z -= 24) orb(q, w0 + 0.7, 3.6, z, 0.24, BULB, 8); for (const n of CRAWL.by) { const z = bed(n).foot[1]; q.triangles([[w1 - 0.2, 0.04, z - 1.7], [w1 - 2.4, 0.04, z - 2.2], [w1 - 2.4, 0.04, z + 2.2], [w1 - 0.2, 0.04, z - 1.7], [w1 - 2.4, 0.04, z + 2.2], [w1 - 0.2, 0.04, z + 1.7]], POOL) } }).build(low, { lit: true })
  letter(low, CRAWL.by.map((n): Sign => ({ text: String(n), high: 0.7, ink: '#fff6e2', hand: true, at: [w1 - 0.16, 4, bed(n).foot[1]], turn: -Math.PI / 2 })))
  root.add(low)
  yield

  // ---------- who sleeps in here ----------
  const SEATS = 44
  const live = troupe(root, SEATS, { near: [40, 190] })
  const seats = Array.from({ length: SEATS }, (_, i) => live.add(posed(sleeper(i, 0), sleeper(i, 1))))
  yield* live.ready()
  live.build()
  const ill = new Set([MINE, BLUE, WHITE, GREEN])
  const put = (b: Bed, o: T.Object3D) => { o.position.set(b.head[0], 0, b.head[1]); o.rotation.y = b.side < 0 ? 0 : Math.PI; root.add(o); return o }

  // one's own bed, and what turns up in it
  const [tight, thrown] = [thing((q) => tucked(q)), thing((q) => made(BLANKETS[2], true)(q, q))]
  /** Tight over somebody who lies in it, down to their feet. */
  function tucked(q: Solid) {
    const c = BLANKETS[2]
    const rows = [[3.3, 0.4], [5.2, 0.6], [7.4, 0.5], [8.1, 1.05], [8.6, 0.9], [8.9, 0]] as const
    const zs = [-2.6, -2.35, -1, 0, 1, 2.35, 2.6]
    const p = (i: number, j: number): Corner => [rows[i][0], [1.9, 2.5, 2.7, 2.6, 2.7, 2.5, 1.9][j] + (j > 1 && j < 5 ? rows[i][1] * (j === 3 ? 0.7 : 1) : 0), zs[j]]
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < 6; j++) q.triangles([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j), p(i + 1, j + 1), p(i, j + 1)], c)
    for (const i of [0, 3]) q.line(...zs.map((_, j) => p(i, j)))
  }
  const mine = new T.Group().add(tight, thrown)
  const shoes = thing((q) => { for (const k of [-1, 1]) { box(q, 6.2, 0, k * 0.5 - 0.3, 1.3, 0.35, 0.6, paint('#d9503f')); box(q, 6.2, 0.35, k * 0.5 - 0.3, 0.7, 0.35, 0.6, paint('#d9503f')); box(q, 6.2, 0, k * 0.5 - 0.32, 1.32, 0.12, 0.64, PILLOW) } })
  const bottle = thing((q) => { q.add(new T.CapsuleGeometry(0.5, 0.7, 4, 10).rotateZ(Math.PI / 2).scale(1, 0.5, 1).translate(5.8, 3.3, 1.4), paint(RED), 40); can(q, 6.75, 3.2, 1.4, 0.16, 0.24, IRON, 8) })
  const book = thing((q) => { box(q, 4.8, 3.12, -1.9, 1.3, 0.3, 1, paint('#4f8a8c')); box(q, 4.85, 3.16, -1.86, 1.28, 0.22, 0.95, PILLOW); box(q, 5.7, 3.3, -1.5, 0.9, 0.05, 0.2, paint(RED)) })
  mine.add(shoes, bottle, book)
  put(bed(MINE), mine)
  letter(mine, [{ text: 'NAME: A DRAFT', high: 0.5, ink: '#2a2f4a', under: '#fff6e2', at: [BED.long + 0.2, 3.3, 0], turn: Math.PI / 2 }, { text: 'COMPLAINT: WALKS AROUND', high: 0.42, ink: '#2a2f4a', under: '#fff6e2', at: [BED.long + 0.2, 2.78, 0], turn: Math.PI / 2 }])

  // blue, and cold
  const blueSheet = buildSheet(3.3, 6.7, '#4a8ae8')
  const blue = patient(7.2, (o) => { blueSheet.root.position.set(0, 0.3, 0.02); o.add(thing((q) => leaf(q, paint('#3a62b0'))), blueSheet.root) })
  put(bed(BLUE), blue.root)
  const [coldBlanket, blueMade] = [thing((q) => blanket(BLANKETS[2])(q, q)), thing((q) => made(BLANKETS[2], false)(q, q))]
  const card = new T.Group()
  letter(card, [{ text: 'ONE FLIGHT UP, THIRD DOOR, 2 FT 4 IN TO THE LEFT', high: 0.9, most: 7, ink: '#fff6e2', under: '#3a62b0', at: [2.6, 9.3, 0], turn: Math.PI / 2 }])
  blue.root.add(coldBlanket, blueMade, card)
  { const o = new T.Group(); letter(o, [{ text: 'COLD. SAYS “HERE” TO EVERYTHING', high: 0.5, ink: '#2a2f4a', under: '#fff6e2', at: [BED.long + 0.2, 3, 0], turn: Math.PI / 2 }]); blue.root.add(o) }
  // with a trolley next to it, for whoever has nothing on them
  const trolley = thing((q) => { for (const x of [-1, 1]) for (const z of [-0.8, 0.8]) { bar(q, [x, 0.3, z], [x, 3.4, z], 0.12, IRON); orb(q, x, 0.2, z, 0.2, DARK, 7) } for (const y of [1.2, 3.1]) box(q, -1.1, y, -0.9, 2.2, 0.14, 1.8, IRON); for (let i = 0; i < 3; i++) can(q, -0.6 + i * 0.3, 1.34, 0.3, 0.22, 0.5, PILLOW, 9); box(q, 0.1, 3.24, -0.5, 0.8, 0.12, 1, PILLOW) })
  const spare = lit((q) => can(q, -0.4, 3.24, 0, 0.26, 0.75, paint('#6ff0ff'), 10))
  trolley.add(spare)
  s.put(trolley, 10.6, bed(BLUE).foot[1] - 5.6, 0, 1.3)

  // white, and very small
  const chalk = lit((q) => { half(q, 1) }), rest = lit((q) => { half(q, -1) })
  /** One half of a door that somebody has drawn, not quite straight. */
  function half(q: Solid, k: number) {
    const way: Corner[] = k > 0 ? [[0.1, 4.5, 0], [0.7, 4.55, 0], [1.25, 4.4, 0], [1.3, 3, 0], [1.22, 1.5, 0], [1.3, 0.1, 0]] : [[0.1, 4.5, 0], [-0.5, 4.6, 0], [-1.2, 4.35, 0], [-1.35, 2.9, 0], [-1.2, 1.4, 0], [-1.32, 0.1, 0]]
    way.slice(1).forEach((p, i) => bar(q, way[i], p, 0.13, PILLOW))
    if (k > 0) orb(q, 0.85, 2.2, 0.03, 0.15, PILLOW, 7)
  }
  const crack = lit((q) => poly(q, [[-1.15, 0.15, 0.01], [-0.75, 0.15, 0.01], [-0.8, 4.3, 0.01], [-1.1, 4.3, 0.01]], GLOW))
  const white = patient(4.9, (o) => { o.add(thing((q) => box(q, -1.6, 0, -0.3, 3.2, 4.9, 0.26, DARK)), chalk, rest, crack) })
  put(bed(WHITE), white.root)
  const [smallBlanket, whiteMade] = [thing((q) => blanket(BLANKETS[0])(q, q)), thing((q) => made(BLANKETS[0], false)(q, q))]
  white.root.add(smallBlanket, whiteMade)
  { const o = new T.Group(); letter(o, [{ text: 'WIPED. ASKS WHETHER IT IS LATE', high: 0.5, ink: '#2a2f4a', under: '#fff6e2', at: [BED.long + 0.2, 3, 0], turn: Math.PI / 2 }]); white.root.add(o) }

  // green, and one drop of red
  const greenSheet: Sheet = buildSheet(3.3, 6.7, '#3fd98a')
  const stain = lit((q) => { q.add(new T.TorusGeometry(1, 0.17, 6, 26).scale(1.5, 3.1, 0.35).translate(0, 3.6, 0.1), paint(RED), 40); for (const [x, y, r] of [[1.2, 5.6, 0.24], [-1.3, 1.6, 0.2], [1.35, 2.4, 0.16]] as const) orb(q, x, y, 0.06, r, paint(RED), 8, 1) })
  const scab = thing((q) => { for (let i = 0; i < 15; i++) { const a = (i / 15) * Math.PI * 2; q.add(new T.IcosahedronGeometry(0.4 + (i % 3) * 0.09, 0).scale(1, 1, 0.4).translate(Math.cos(a) * 1.5, 3.6 + Math.sin(a) * 3.1, 0.12), paint(i % 3 ? '#4a1a26' : '#6d2433'), 20) } })
  const green = patient(7.2, (o) => { greenSheet.root.position.set(0, 0.3, 0.02); o.add(thing((q) => leaf(q, paint('#2f8f5c'))), greenSheet.root, stain, scab) })
  put(bed(GREEN), green.root)
  const [warmBlanket, greenMade] = [thing((q) => blanket(BLANKETS[1], 0.5)(q, q)), thing((q) => made(BLANKETS[1], false)(q, q))]
  green.root.add(warmBlanket, greenMade)
  const chart = thing((q) => { box(q, BED.long + 0.1, 1.9, -1.1, 0.14, 2, 1.6, WOOD); box(q, BED.long + 0.22, 2, -1, 0.05, 1.7, 1.4, PILLOW) })
  letter(chart, [{ text: 'RED, 1 DROP', high: 0.34, ink: '#c4283a', hand: true, at: [BED.long + 0.3, 3.4, -0.3], turn: Math.PI / 2 }, { text: 'GIVEN BY: YOU', high: 0.26, ink: '#2a2f4a', at: [BED.long + 0.3, 2.95, -0.3], turn: Math.PI / 2 }, { text: 'same jug', high: 0.24, ink: '#2a2f4a', hand: true, at: [BED.long + 0.3, 2.4, -0.3], turn: Math.PI / 2 }])
  green.root.add(chart)
  yield
  const stool = thing((q) => { can(q, 0, 1.7, 0, 0.9, 0.25, WOOD, 14); for (let i = 0; i < 3; i++) bar(q, [Math.cos(i * 2.1) * 0.5, 1.7, Math.sin(i * 2.1) * 0.5], [Math.cos(i * 2.1) * 0.8, 0, Math.sin(i * 2.1) * 0.8], 0.16, WOOD) })
  const [gx, gz] = [bed(GREEN).foot[0], bed(GREEN).foot[1]]
  s.put(stool, gx - 1.6, gz - 4.6)

  // ---------- who works in here ----------
  const uniform = (b: Parameters<NonNullable<Parameters<typeof buildAlien>[4]>>[0]) => {
    if (!b.spots.hat) return
    const { on, at: [x, y, z], wide } = b.spots.hat
    b.part([x, y, z], (c) => c.put({ size: wide }, () => { c.add(new T.CylinderGeometry(0.62, 0.52, 0.34, 14).translate(0, 0.14, 0), PILLOW); c.add(new T.BoxGeometry(0.2, 0.3, 0.06).translate(0, 0.16, -0.58), paint('#4f8a8c')); c.add(new T.SphereGeometry(0.17, 10, 7).translate(0, 0.42, -0.42), BULB) }), on)
  }
  const nurses = NURSES().map((n, i): { n: Nurse; alien: Alien; fan: T.Mesh; told: number } => {
    const alien = buildAlien('hulk', ['#7f9bb0', '#8a94b4'][i], ['#eef1f6', '#e9eef4'][i], undefined, uniform)
    root.add(alien.root)
    // what her lamp falls on: a fan on the floor, one foot long until it is known how far she looks
    const g = new T.CircleGeometry(1, 14, Math.PI / 2 - ASIDE, ASIDE * 2).rotateX(-Math.PI / 2)
    const fan = new T.Mesh(g, still(new T.MeshBasicMaterial({ color: '#ffe9ae', transparent: true, opacity: 0.34, depthWrite: false })))
    fan.renderOrder = 2
    root.add(fan)
    return { n, alien, fan, told: i * 2 }
  })
  yield
  const doctor = buildAlien('burrower', '#a9785a', '#e6edf4', undefined, (b) => {
    wear(b, null, null, ['#fff', '#fff'])
    if (!b.spots.hat) return
    const { on, at: [x, y, z], wide } = b.spots.hat
    b.part([x, y, z], (c) => c.put({ size: wide }, () => {
      c.add(new T.TorusGeometry(0.56, 0.07, 6, 18).rotateX(Math.PI / 2).translate(0, -0.06, 0), WOOD); c.add(new T.SphereGeometry(0.17, 10, 7).translate(0, 0.02, -0.6), BULB)
      // four pairs of glasses: she has pushed three of them up
      for (let i = 0; i < 3; i++) for (const k of [-1, 1]) c.add(new T.TorusGeometry(0.15, 0.035, 5, 12).rotateX(-0.7).translate(k * 0.19, 0.16 + i * 0.16, -0.46 + i * 0.13), paint(['#d9503f', '#ffd84a', '#4f8a8c'][i]))
    }), on)
  }, 'aunt')
  const DOC = { x: gx - 1.4, z: gz + 5.4 }
  s.wall(DOC.x, DOC.z, 2.2, 2.2, 5)
  doctor.root.position.set(DOC.x, 0, DOC.z)
  root.add(doctor.root)
  yield

  // ---------- what flies ----------
  const pieces = COUGHS.map(({ what }) => { const o = thing((q) => THINGS[what](q, q)); if (what === 'goose') o.add(...wings()); o.traverse((c) => { if (c instanceof T.Mesh) (c.material as T.MeshLambertMaterial).emissive.set('#6a6480') }); o.visible = false; root.add(o); return o })
  function wings() { return [-1, 1].map((k) => { const o = thing((q) => wing(q, q)); o.scale.x = k; o.name = 'wing'; return o }) }
  const gull = thing((q) => bird(0.1, '#f7f7fb')(q, q))
  gull.add(...wings())
  gull.visible = false
  root.add(gull)
  const bits = Array.from({ length: 8 }, () => { const o = lit((q) => q.add(new T.IcosahedronGeometry(0.24, 0), BULB, 10)); o.visible = false; root.add(o); return { o, v: new T.Vector3(), left: 0 } })
  const flap = (o: T.Object3D, t: number) => o.children.forEach((c) => { if (c.name === 'wing') c.rotation.z = Math.sin(t * 13) * 0.75 * c.scale.x })

  // ---------- where one can go ----------
  s.wall(HALF - 34 - 2, (END + 10) / 2, 4, 10 - END, 17) // on the left, all along
  s.wall(HALF + 5.5, (END + 10) / 2, 3, 10 - END, 17)
  for (let i = 0; i <= BAYS; i++) { const [a, b] = [i ? -(i - 1) * BAY * PITCH - NEXT.at - NEXT.wide / 2 : 10, i < BAYS ? -i * BAY * PITCH - NEXT.at + NEXT.wide / 2 : END]; s.wall(HALF + 2, (a + b) / 2, 4, a - b, 17) }
  s.wall(0, 1.5, 34, 3, 17); s.wall(0, END - 1.5, 34, 3, 17)
  for (const k of [-1, 1]) s.wall(k * 12, ARCH, 10, 1.4, 17)
  s.wall(w0 - 1.5, (CRAWL.from + CRAWL.to) / 2, 3, CRAWL.from - CRAWL.to + 6, 9); s.wall((w0 + w1) / 2, CRAWL.from + 1.5, 5, 3, 9); s.wall((w0 + w1) / 2, CRAWL.to - 1.5, 5, 3, 9)
  for (const b of BEDS) s.wall((b.head[0] + b.foot[0]) / 2, b.foot[1], BED.long + 0.4, BED.wide + 0.2, 5)
  s.wall(-1, END + 13, 8, 3.2, 4); s.wall(0, END + 1.8, 30, 3.6, 17)

  // ---------- how one is ----------
  let lying = !settled
  /** Between two moments: one's eyes are shut, or one sits still. */
  let busy = false
  let [times, inside, sat] = [0, false, 0]
  const own = bed(MINE)
  const [bx, bz] = [own.head[0] + 2.1, own.foot[1]]
  const settle = () => {
    inside = !lying && s.me.x < -HALF - 2
    // from behind there would be nothing to see but a wall
    s.own.lies = lying || inside || sat > 0
    s.own.low = lying ? 1.7 : inside ? 2.4 : sat > 0 ? 1.7 : 0
    s.roof(lying || inside ? 6.4 : 16.5)
    tight.visible = lying; thrown.visible = !lying
    bottle.visible = times >= 2; book.visible = times >= 3; shoes.visible = lying && at() <= step('ward:up')
  }
  s.pushes.push((x, z, _y, wide) => (wide !== 0.9 ? [x, z] : lying ? [bx, bz] : sat > 0 ? [gx - 1.6, gz - 4.6] : [x, z]))
  s.own.begin = settled ? { x: 0, y: 0, z: REST - 4, yaw: 0 } : { x: bx, y: 0, z: bz, yaw: -Math.PI / 2 }
  s.own.quiet = 'Not in here. They have only just fallen asleep'
  s.own.keep = 'There is no room. There are nine hundred beds in here'
  const rise = () => { lying = false; to(own.foot[0] + 2, own.foot[1], 0); settle(); sound.serve('rustle'); did('ward:up') }
  function tuck() {
    if (busy) return
    busy = true
    times++
    sound.mumble(false)
    const lids = shutEyes(calm())
    s.later(0.45, () => {
      lying = true
      to(bx, bz, -Math.PI / 2)
      for (const o of nurses) { o.n.sure = 0; o.n.rest = 0 }
      settle()
      lids.open()
      say(TUCKED[Math.min(times, TUCKED.length) - 1])
      busy = false
    })
  }
  const can_ = acts(s)
  const free = () => !lying && !busy && !inside && sat <= 0
  can_.add(() => lying && !busy, bx, bz, 6, 'E: get out of bed', rise)
  for (const n of CRAWL.by) {
    const b = bed(n)
    can_.add(free, b.foot[0] - 1, b.foot[1] - 4.4, 3.6, `E: under bed ${n}, where the wall is loose`, () => { to(w1 - 1.6, b.foot[1], 0); settle(); sound.serve('rustle') })
    can_.add(() => inside, w1 - 1, b.foot[1], 3.4, `E: out under bed ${n}`, () => { to(b.foot[0] - 1, b.foot[1] - 4.4, -Math.PI / 2); settle(); sound.serve('rustle') })
  }
  // nobody has to stay: the way they came in leads home, and the Ward stays on the list of places
  s.act(0, -2, 5, 'E: go home', () => { if (!travelling() && !covered()) home() })
  can_.add(free, -1, END + 16.6, 5, 'E: take a bowl', () => { sound.serve('gulp'); say(pick(['It is soup. It is exactly what you needed, and you hadn’t known', 'Carrots, and something that isn’t. You have another', 'It is still warm. It is always still warm'])) })
  // blue
  const [ux, uz] = bed(BLUE).foot
  let [woke, drew, healed, stood] = [+done('ward:blue'), +done('ward:white'), +done('ward:green'), 0]
  can_.add(() => free() && next('ward:blue'), ux - 1.6, uz, 6, () => ((story().tank.charge ?? 0) > 0 ? 'E: give it a charge' : 'E: give it the charge from the trolley'), () => { sound.warp('charge'); did('ward:blue') })
  can_.add(() => free() && done('ward:blue') && !settled, ux - 1.6, uz, 4.5, 'E: listen', () => { sound.mumble(false); say('It says where it goes, to the inch. It says it again. It is very pleased') })
  // white
  const [vx, vz] = bed(WHITE).foot
  let drawing = false
  can_.add(() => free() && next('ward:white') && !drawing, vx - 1.6, vz, 6, 'E: draw the other half', () => {
    drawing = true
    for (const t of [0, 0.5, 1]) s.later(t, () => sound.scratch())
    s.later(1.9, () => { drawing = false; sound.mumble(false); did('ward:white') })
  })
  can_.add(() => free() && done('ward:white') && !settled, vx - 1.6, vz, 4.5, 'E: listen', () => say('Plates, and somebody who is not hungry, and then is. You leave it be'))
  // green
  can_.add(() => free() && next('ward:green'), gx - 1.6, gz - 4.6, 6.5, 'E: sit with it', () => { sat = 6; to(gx - 1.6, gz - 4.6, -2.3); settle() })
  can_.add(() => free() && next('ward:chart'), gx - 1.6, gz, 6, 'E: read the chart', () => { sound.serve('rustle'); did('ward:chart') })
  const talks = (all: string[], then: (() => void) | null = null) => { sound.mumble(false); doctor.feel('neutral', 6); speak(DOCTOR, all, then) }
  let word = 0
  const SMALL = ['“Sit. Not on that one, that one bites when it dreams.”', '“My aunt kept the last bed free, and hers before her. For whatever comes next, she said. Nothing ever came. We changed the sheets all the same.”', 'You: “Will it do that again?” “If you don’t rinse. Now and then if you do.”', '“I don’t ask what it is good for. I ask whether it is eating.”']
  can_.add(() => free() && !next('ward:chart') && !next('ward:green') && !coughing(), DOC.x - 1.4, DOC.z, 6, () => (next('ward:ask') ? `E: ask ${DOCTOR}` : `E: talk to ${DOCTOR}`), () => {
    if (next('ward:ask')) return talks(ASKED, () => did('ward:ask'))
    if (over()) return talks([['“Is it eating?”', '“Good.”'], ['“There is somebody in fourteen who asks after you. You haven’t met. It asks after everybody.”'], ['“Sit. There is soup.”']][word++ % 3])
    talks([SMALL[word++ % SMALL.length]])
  })
  // on its own feet it stands between the bed and the desk, and whoever wants to go home goes through it from then on
  const STAND = { x: 6.2, z: -LONG - 6 }
  const ready = () => next('ward:home') || over()
  can_.add(() => free() && ready() && stood > 0.98, STAND.x - 2.6, STAND.z, 6.5, () => (over() ? 'E: go through it' : 'E: check yourself out'), () => {
    if (travelling() || covered()) return
    did('ward:home')
    if (wanted) wanted('#3fd98a')
    else home({ tint: '#3fd98a' })
  })
  for (const b of [bed(11), bed(39)]) can_.add(() => free() && over(), b.foot[0] + 1.4, b.foot[1], 3, 'E: read the card', () => say(pick(['SQUEAKS. ONLY WHEN SOMEBODY COMES HOME', 'STUCK SINCE THE SUMMER. PROUD OF IT'])))

  // ---------- what the last bed has to be kept from ----------
  /** The one in the air: which, how far along, and how long until the next. */
  const air = { k: -1, wait: 2.5, got: false }
  const which = () => Math.min(COUGHS.length - 1, stepOf(story(), WARD).now)
  function coughing() { return next('ward:cough') && s.me.z < gz + 62 && !lying && !inside }
  const where = (): V3 => flies(COUGHS[which()].from, Math.max(0, air.k))
  function burst([x, y, z]: V3) { bits.forEach((b, i) => { const a = (i / bits.length) * Math.PI * 2; b.left = 0.6; b.o.position.set(x, y, z); b.v.set(Math.cos(a) * 6, 3 + (i % 3) * 2, Math.sin(a) * 6) }) }
  function caught() {
    const c = COUGHS[which()]
    burst(where())
    pieces[which()].visible = false
    Object.assign(air, { k: -1, wait: 1.5 })
    sound.chime(false)
    say(c.say)
    did('ward:cough')
  }
  const near = () => { if (air.k < 0) return false; const [x, , z] = where(); return Math.hypot(x - s.me.x, z - s.me.z) < CATCH }
  can_.add(() => coughing() && free() && near(), 0, 0, 0, 'E: catch it', caught)
  const catcher = () => s.acts.find((a) => a.hint === 'E: catch it')
  s.hints.push(() => (coughing() && free() ? 'Catch what is coming, or shoot it, before it lands on the last bed' : null))
  s.shots.push((p, d, most) => {
    if (!coughing() || air.k < 0) return null
    const [x, y, z] = where()
    const far = (x - p[0]) * d[0] + (y - p[1]) * d[1] + (z - p[2]) * d[2]
    if (far < 0 || far > most) return null
    const off = Math.hypot(p[0] + d[0] * far - x, p[1] + d[1] * far - y, p[2] + d[2] * far - z)
    return off < WIDE ? { far, hit: () => (caught(), 'weak') } : null
  })

  // ---------- one moment ----------
  const v = new T.Vector3()
  let [last, flown, jolt, hush, cough] = [{ x: s.me.x, z: s.me.z }, done('ward:hall') ? 9 : -1, 0, settled ? 0.55 : 0, 9]
  settle()
  s.turns.push((dt, t) => {
    settle()
    can_.look()
    const here_ = s.me
    const air_ = breath(t)
    const slow = calm()
    // every bed there is within sight, on as many seats as there are
    const from = Math.max(0, Math.min(BEDS.length - SEATS, Math.round((-here_.z / PITCH) * 2) - SEATS / 2))
    for (const i of seats) {
      const k = from + ((((i - from) % SEATS) + SEATS) % SEATS)
      const b = BEDS[k]
      const empty = b.n === MINE || ill.has(b.n)
      live.set(i, b.head[0], empty || inside ? -90 : 0, b.head[1], b.side < 0 ? 0 : Math.PI, 1, breath(t, b.n) * (slow ? 0.6 : 1))
    }
    live.moved()
    for (const { g, x, z } of rooms) g.visible = !inside && Math.abs(z - here_.z) < (x ? 120 : 275)
    low.visible = inside

    // ---------- the nurses
    const pace = Math.hypot(here_.x - last.x, here_.z - last.z) / Math.max(dt, 1e-3)
    last = { x: here_.x, z: here_.z }
    const quiet = settled || at() < 0
    const me = { x: here_.x, z: here_.z, pace: pace > 40 ? 0 : pace, gone: lying || inside || busy || sat > 0 || quiet || covered(), times }
    for (const o of nurses) {
      const what = round(o.n, dt, me)
      o.alien.root.position.set(0, 0, o.n.z)
      o.alien.root.rotation.y = o.n.yaw
      const far = Math.hypot(here_.x, here_.z - o.n.z)
      o.alien.root.visible = !inside && far < 250
      o.alien.look(far < 40 && o.n.sure > 0 ? v.set(here_.x, 5.4, here_.z) : null)
      if (far < 250) o.alien.tick(dt, o.n.pace, false)
      const r = sight(times)
      o.fan.visible = o.alien.root.visible
      o.fan.position.set(0, 0.09, o.n.z)
      o.fan.rotation.y = o.n.yaw
      o.fan.scale.set(r, 1, r)
      ;(o.fan.material as T.MeshBasicMaterial).opacity = 0.3 + 0.3 * o.n.sure
      if (what === 'wonders') { sound.mumble(false); say('A nurse: “There is a draft in here.”') }
      if (what === 'has') tuck()
      // what they say to each other, or to whoever is in the bed
      if (far < 26 && !lying && o.n.rest > 2.4 && o.n.sure === 0 && between(here_.x)) { const all = PASSING[o.told++ % PASSING.length]; sound.mumble(false); all.forEach((l, i) => s.later(0.2 + i * 2.2, () => say(`${i % 2 ? 'From a bed' : 'A nurse'}: “${l}”`))) }
    }

    // ---------- to the arch, where one of them coughs
    if (!lying && !busy && here_.z < ARCH + 8 && next('ward:hall')) { did('ward:hall'); flown = 0; sound.thump(3); sound.whistle() }
    if (flown >= 0 && flown < 5) {
      flown += dt
      gull.visible = flown < 5 && !inside
      const k = flown / 5
      gull.position.set(-8 + 14 * k, 4 + 7 * Math.sin(k * 2.2), ARCH - 6 - 74 * k)
      gull.rotation.y = Math.PI - 0.18
      flap(gull, slow ? 0 : t)
    } else gull.visible = false

    // ---------- the three that matter
    const ease = (now: number, goal: number, pace_: number) => now + (goal - now) * (1 - Math.exp(-pace_ * dt))
    woke = ease(woke, +done('ward:blue'), 2.4); drew = Math.min(1, done('ward:white') ? 1 : drawing ? drew + dt / 1.8 : 0); healed = ease(healed, +(done('ward:green') || sat > 0), sat > 0 ? 0.6 : 2)
    blueSheet.tick(dt * (0.08 + 0.92 * woke)); greenSheet.tick(dt)
    blue.up(woke, air_ * 0.4); card.visible = woke > 0.9 && !settled
    blue.inner.visible = !settled; coldBlanket.visible = !settled && woke < 0.4; blueMade.visible = settled || woke >= 0.4
    spare.visible = !done('ward:blue')
    white.up(0.75 * drew, air_ * 0.7); rest.visible = drew > 0; rest.scale.y = 1; rest.position.y = 0
    rest.traverse((o) => { if (o instanceof T.Mesh) { const n = o.geometry.getAttribute('position').count; o.geometry.setDrawRange(0, Math.floor((n * drew) / 3) * 3) } else if (o instanceof T.LineSegments) o.visible = drew > 0.98 })
    crack.visible = done('ward:white'); crack.scale.x = 1 + 0.06 * Math.sin(t * 3)
    white.inner.visible = !settled; smallBlanket.visible = !settled && drew < 0.4; whiteMade.visible = settled || drew >= 0.4
    // it gets up by itself, once it is well
    stood = settled ? 1 : ready() ? Math.min(1, stood + dt / 1.6) : 0
    jolt *= Math.exp(-5 * dt)
    if (stood > 0) {
      const b = bed(GREEN)
      const k = stood * stood * (3 - 2 * stood)
      const hop = slow ? 0 : Math.abs(Math.sin(stood * Math.PI * 3)) * 0.9 * (1 - stood)
      // out of the bed's own way of counting, into that of the hall
      green.up(0, 0)
      const body_ = green.inner.parent!
      body_.position.set(8.4 + (b.head[0] - STAND.x - 8.4) * k, 3 * (1 - k) + hop, (b.head[1] - STAND.z) * k)
      body_.rotation.z = (-Math.PI / 2) * k
      body_.rotation.y = 0
    } else { green.up(0, air_ * (1 + (1 - healed) * 0.8)); green.inner.parent!.position.y += jolt * 0.5 }
    warmBlanket.visible = stood === 0; greenMade.visible = stood > 0
    chart.visible = !settled
    const much = 1 - healed
    stain.visible = much > 0.02; stain.scale.set(1, 1, 1 + 0.5 * Math.sin(t * 2) * much)
    scab.visible = healed > 0.04 && !settled; scab.scale.set(1, 1, Math.max(0.01, healed))

    // ---------- sitting with it
    if (sat > 0 && (sat -= dt) <= 0) { sat = 0; did('ward:green'); settle() }

    // ---------- what is in the air
    if (coughing()) {
      const c = COUGHS[which()]
      const o = pieces[which()]
      if (air.k < 0) {
        if ((air.wait -= dt) < 0) { air.k = 0; cough = 0; const n = Math.hypot(here_.x - where()[0], here_.z - where()[2]); if (n < 90) sound.thump(3) }
      } else {
        air.k += dt / ALOFT
        const [x, y, z] = where()
        o.visible = true
        o.position.set(x, y, z)
        o.rotation.set(0, c.what === 'goose' ? Math.PI : slow ? 0.5 : t * 1.3, slow || c.what === 'goose' ? 0 : Math.sin(t * 2) * 0.3)
        flap(o, slow ? 0 : t)
        // it lands, and nothing is lost by it: it comes again
        if (air.k >= 1) { o.visible = false; jolt = 1; Object.assign(air, { k: -1, wait: 1.8 }); sound.clang(2); say('It lands on the last bed. The door shudders, and pulls the blanket up. Here it comes again') }
      }
    } else if (air.k >= 0) { pieces.forEach((o) => (o.visible = false)); Object.assign(air, { k: -1, wait: 1.5 }) }
    cough += dt
    const act = catcher()
    if (act) Object.assign(act, { x: here_.x, z: here_.z, r: 4 })
    for (const b of bits) { b.left -= dt; b.o.visible = b.left > 0; if (b.left > 0) { b.v.y -= 20 * dt; b.o.position.addScaledVector(b.v, dt); b.o.scale.setScalar(Math.max(0.01, b.left / 0.6)) } }

    // ---------- the doctor
    const near_ = Math.hypot(here_.x - DOC.x, here_.z - DOC.z)
    doctor.root.visible = !inside && near_ < 250
    if (near_ < 250) {
      const goal = near_ < 14 ? Math.atan2(-(here_.x - DOC.x), -(here_.z - DOC.z)) : Math.atan2(-(gx + 4 - DOC.x), -(gz - DOC.z))
      const o = doctor.root
      o.rotation.y += Math.atan2(Math.sin(goal - o.rotation.y), Math.cos(goal - o.rotation.y)) * (1 - Math.exp(-4 * dt))
      doctor.look(near_ < 16 ? v.set(here_.x, eyes().y ?? 5.4, here_.z) : null)
      doctor.tick(dt, 0, false)
    }

    // ---------- what one hears: all of them at once, and hardly anything once the last one sleeps
    hush = ease(hush, done('ward:green') || settled ? 0.62 : sat > 0 ? 0.9 : 0, 0.5)
    sound.ward({ breath: air_, near: inside ? 0.35 : Math.min(1, Math.max(0, (Math.abs(here_.x) - 3) / 6)), quiet: hush })
  })
  s.own.over = () => {
    for (const o of nurses) o.alien.dispose()
    doctor.dispose()
    // whoever goes away in between is not left with their eyes shut
    document.querySelectorAll('.lids:not(.open):not(.calm)').forEach((o) => busy && o.remove())
    // the bays are drawn many times from one set, and some of that is in none of them
    store.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.LineSegments) { o.geometry.dispose(); for (const m of [o.material].flat() as T.Material[]) m.dispose() } })
  }
}
