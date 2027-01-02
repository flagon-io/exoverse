/**
 * The front of a shop in a town: a painted frame around the glass, a name on a board over it, a sign that hangs out over the pavement, a
 * cloth against the rain, things in the window and things outside. What a trade has of all that is in src/rules/earth/fronts.ts. Bars have fronts of
 * their own: see barfront.ts. It only takes numbers, so the worker that draws the tiles can do it.
 */
import * as T from 'three'
import type { Brand, Trade } from '@/rules/earth/brands'
import { type Front, FRONTS, type Goods, type Out } from '@/rules/earth/fronts'
import { rect, turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { dice, doorOf, type Face } from '@/rules/base/rough'
import type { Bare } from '@/rules/play/walk'
import { easel, type Pen, penAt } from '@/scene/homes/barroom'
import { made } from '@/engine/paint/finishes'
import { lengthOf, write } from '@/engine/paint/letters'
import { closedCard, DIM, OPEN, wallIcon, windowText } from './signs'
import { mix, neon, roomPaint, type Solid, windowPaint } from '@/engine/paint/solid'

const lit = (c: string) => roomPaint(c)
const BRIGHT = ['#e2603a', '#2f9c95', '#f2b43c', '#6a7fd6', '#7fae55', '#f4efe0', '#d65a8c', '#59a8c8']
export type Placed = { kind: Out; u: number; v: number; w: number; d: number; high: number; /** For it to look its own way. */ n: number }
const SIZES: Record<Out, [w: number, d: number, high: number]> = { tables: [5.4, 3, 3], crates: [4.6, 2.2, 2.6], pots: [3.4, 1.8, 2.4], rail: [4, 1.6, 5], board: [1.9, 1.6, 3.4], bikes: [5.6, 1.4, 3.4], papers: [3, 1.6, 4], cards: [1.6, 1.6, 5.4], chairs: [2.2, 2.2, 3], cans: [1.6, 1.6, 2.6], urns: [1.8, 1.8, 3.6] }
/** What stands outside, on both sides of the door, as far as there is pavement. free: whether something may stand at a spot, u along the front and v out of it. */
export function outsideOf(trade: Trade, f: Face, id: number, free: (u: number, v: number) => boolean): Placed[] {
  const out = FRONTS[trade]?.out
  if (!out) return []
  const roll = dice(id + 13)
  const door = doorOf(f)
  const placed: Placed[] = []
  const first = roll() < 0.5 ? 1 : -1
  for (const side of [first, -first]) {
    const end = f.w / 2 - 0.6 - side * door.u
    let u = door.w / 2 + 1.2
    for (let n = 0; n < 7; n++) {
      const kind = out[Math.min(n, out.length - 1)]
      const [w, d, high] = SIZES[kind]
      if (u + w > end) break
      // one board, one stand with cards and one pair of urns are enough
      if (n >= out.length && !/^(tables|crates|pots|bikes)$/.test(kind)) break
      const [x, v] = [side * (u + w / 2) + door.u, kind === 'tables' ? 2.9 : 1.1 + d / 2]
      if ([-w / 2, w / 2].every((k) => free(x + k, v + d / 2 + 0.5) && free(x + k, 1)) && (kind === 'urns' || roll() < 0.86)) placed.push({ kind, u: x, v, w, d, high, n: Math.floor(roll() * 1000) })
      u += w + 0.9
    }
    if (out.length === 1 && out[0] === 'board') break
  }
  return placed
}
export const outsideSolids = (f: Face, all: Placed[]): Bare[] => all.map((o) => ({ kind: 'furniture', outline: rect(o.u - o.w / 2, o.v - o.d / 2, o.w, o.d).map((p) => turned(f.x, f.z, f.turn, p)), low: 0, high: o.high }))

/** What lies in a window: a row of flat shapes close behind the glass, darker than the light in there. */
function show(p: Pen, what: Goods, u: number, low: number, w: number, high: number, n: number) {
  const roll = dice(n)
  const off = 0.3
  const color = () => new T.Color(BRIGHT[Math.floor(roll() * BRIGHT.length)])
  const row = (each: number, draw: (x: number) => void) => { const many = Math.floor((w - 0.5) / each); for (let i = 0; i < many; i++) draw(u + ((i + 0.5) / many - 0.5) * (w - 0.5)) }
  const bit = (x: number, y: number, wide: number, tall: number, c: T.Color) => p.pane(x, low + y, wide, tall, off, c, false)
  const [bread, wood, dark] = ['#c98a45', '#7a4f2e', '#3a2d28'].map((c) => new T.Color(c))
  const shelf = (y: number) => bit(u, y - 0.12, w - 0.3, 0.12, wood)
  if (what === 'loaves') for (const y of [0.1, 1.5]) { shelf(y); row(1.1, (x) => { bit(x, y, 0.85, 0.32, bread); bit(x, y + 0.3, 0.55, 0.16, bread) }) }
  else if (what === 'bottles') for (const y of [0.1, 1.9]) { shelf(y); row(0.62, (x) => { const c = mix(color(), dark, 0.5); bit(x, y, 0.32, 0.8, c); bit(x, y + 0.8, 0.12, 0.35, c) }) }
  else if (what === 'books') for (const y of [0.1, 1.6]) { shelf(y); row(0.42, (x) => bit(x, y, 0.34, 0.8 + roll() * 0.4, color())) }
  else if (what === 'jars') for (const y of [0.1, 1.5]) { shelf(y); row(0.95, (x) => { bit(x, y, 0.6, 0.65, color()); bit(x, y + 0.65, 0.42, 0.14, dark) }) }
  else if (what === 'boxes' || what === 'shoes') for (const y of [0.1, 1.5]) { shelf(y); row(1.15, (x) => { if (what === 'shoes') { const c = color(); bit(x, y, 0.85, 0.2, c); bit(x - 0.25, y + 0.2, 0.34, 0.36, c) } else bit(x, y, 0.9, 0.55 + roll() * 0.55, color()) }) }
  else if (what === 'dolls') row(2.5, (x) => { const c = color(); bit(x, 0.1, 0.14, 1.5, dark); bit(x, 1.5, 1.15, 0.8, c); bit(x, 2.3, 0.9, 1.2, color()); bit(x, 3.6, 0.42, 0.5, new T.Color('#e8d7bf')) })
  else if (what === 'screens') row(1.5, (x) => { bit(x, 0.3, 0.7, 1.2, dark); p.pane(x, low + 0.42, 0.56, 0.94, off + 0.03, neon(BRIGHT[Math.floor(roll() * 8)], 0.8), false) })
  else if (what === 'gems') row(1.4, (x) => { bit(x, 0.1, 0.7, 1, new T.Color('#2a2440')); p.pane(x, low + 0.5, 0.24, 0.24, off + 0.03, neon('#ffe9a8', 0.9), false) })
  else if (what === 'flowers' || what === 'plants') row(1.3, (x) => { bit(x, 0.1, 0.6, 0.6, new T.Color('#b8694a')); bit(x, 0.7, 0.9, 0.7, new T.Color('#5f9448')); if (what === 'flowers') for (const k of [-0.35, 0, 0.35]) bit(x + k, 1.2 + roll() * 0.4, 0.32, 0.32, color()) })
  else if (what === 'fruit') for (const y of [0.1, 0.6, 1.1]) { const c = color(); row(0.55, (x) => bit(x, y, 0.44, 0.4, c)) }
  else if (what === 'plates') row(1.9, (x) => { bit(x, 0.1, 1.3, 0.14, new T.Color('#fbf6ea')); bit(x, 0.24, 0.8, 0.3, color()) })
  else if (what === 'lamps') row(2.2, (x) => { bit(x, high - 1.2, 0.06, 1.2, dark); p.pane(x, low + high - 1.7, 0.7, 0.55, off + 0.02, neon('#ffc96a', 0.9), false) })
  else if (what === 'drums') row(3, (x) => { bit(x, 0.1, 2.5, 3, new T.Color('#e9eef0')); bit(x, 0.8, 1.5, 1.5, new T.Color('#5d7f95')); bit(x, 1.1, 0.9, 0.7, color()) })
  else if (what === 'pins') row(1.7, (x) => { const [white, red] = [new T.Color('#fbf6ea'), new T.Color('#d8402f')]; bit(x, 0.1, 0.85, 1.3, white); bit(x, 1.4, 0.42, 0.25, white); bit(x, 1.65, 0.42, 0.16, red); bit(x, 1.81, 0.55, 0.6, white) })
  else if (what === 'frames') row(3, (x) => { const [wide, tall] = [1.3 + roll() * 0.9, 1.4 + roll() * 0.8]; bit(x, 1.1, wide, tall, dark); p.pane(x, low + 1.2, wide - 0.2, tall - 0.2, off + 0.02, new T.Color('#fbf6ea'), false); p.pane(x + 0.15, low + 1.4, wide * 0.4, tall * 0.4, off + 0.04, color(), false) })
  else if (what === 'poster') { bit(u - w * 0.2, 0.8, Math.min(2.2, w * 0.4), 2.8, color()); bit(u - w * 0.2, 1.7, Math.min(1.5, w * 0.26), 1, new T.Color('#fff6e0')) }
}
function awning(p: Pen, s: Solid, kind: Front['roof'], u: number, w: number, y: number, brand: Brand, deep: number) {
  const [a, b] = [new T.Color(brand.band), new T.Color('#f6eeda')]
  if (kind === 'ledge') return void p.box(u, 1.2, w, 2.4, y, y + 0.35, a)
  if (kind === 'curtain') { p.bar([u - w / 2, y, 0.5], [u + w / 2, y, 0.5], 0.14, new T.Color('#5e4632')); const n = Math.max(3, Math.round(w / 1.6)); for (let i = 0; i < n; i++) p.pane(u + ((i + 0.5) / n - 0.5) * w, y - 2, w / n - 0.12, 2, 0.55, i % 2 ? a : mix(a, b, 0.18)); return }
  const n = Math.max(3, Math.round(w / 1.7))
  const drop = 2.1
  for (let i = 0; i < n; i++) {
    const [l, r] = [u + (i / n - 0.5) * w, u + ((i + 1) / n - 0.5) * w]
    const c = i % 2 ? b : a
    p.k.quad(p.at(l, 0.4, y), p.at(r, 0.4, y), p.at(r, deep, y - drop), p.at(l, deep, y - drop), c)
    if (kind === 'scallops') s.triangles([p.at(l, deep, y - drop), p.at(r, deep, y - drop), p.at((l + r) / 2, deep, y - drop - 1)], c)
    else p.k.quad(p.at(l, deep, y - drop), p.at(r, deep, y - drop), p.at(r, deep, y - drop - 0.7), p.at(l, deep, y - drop - 0.7), c)
  }
  for (const e of [u - w / 2, u + w / 2]) { s.line(p.at(e, 0.4, y), p.at(e, deep, y - drop)); p.bar([e, y - drop + 0.1, deep - 0.1], [e, y - drop - 0.6, 0.4], 0.12, new T.Color('#3b3e46')) }
  s.line(p.at(u - w / 2, deep, y - drop), p.at(u + w / 2, deep, y - drop))
}
/** The doors of a shop one can walk into, as they are while nobody is near: glass in a frame, two of them where there is room. */
export function shutDoors(s: Solid, brand: Brand, f: Face) {
  const p = penAt(easel(s), f.x, f.z, f.turn, 0)
  const way = doorOf(f)
  const [frame, brass] = [made('wood', `#${mix(new T.Color(brand.band), new T.Color('#1c1622'), 0.45).getHexString()}`), new T.Color('#d9b25c')]
  const many = way.w > 4.4 ? 2 : 1
  const wide = way.w / many
  for (let i = 0; i < many; i++) {
    const u = way.u + (i - (many - 1) / 2) * wide
    p.box(u, 0, wide - 0.08, 0.24, 0.1, way.h, frame)
    p.pane(u, 1.1, wide - 1, way.h - 1.8, 0.18, windowPaint(0.3 + i * 0.03))
    // what one pulls at: beside each other where there are two of them
    p.box(u + (many === 2 ? (i ? -1 : 1) : 1) * (wide / 2 - 0.27), 0.24, 0.14, 0.24, 2.9, 4.5, brass)
  }
}
/** shut: what the note on the door says, where nobody gets in. tall: signs one above the other on the wall, up to so high. */
export function shopFront(s: Solid, trade: Trade, brand: Brand, f: Face, id: number, shut: string | null, tall = 0) {
  const roll = dice(id + 19)
  const p = penAt(easel(s), f.x, f.z, f.turn, 0)
  const own = FRONTS[trade] ?? { show: 'boxes' as const }
  const way = doorOf(f)
  const [l, r, end] = [way.u - way.w / 2, way.u + way.w / 2, f.w / 2 - 0.4]
  const wood = made('wood', brand.band)
  const dark = made('wood', `#${mix(new T.Color(brand.band), new T.Color('#1c1622'), 0.35).getHexString()}`)
  const head = way.h + 0.3
  const board = Math.max(1.2, Math.min(2.3, f.h - head - 0.5))
  // ---------- the frame ----------
  p.box((l - end) / 2, 0.15, l + end, 0.3, 0, head, wood)
  p.box((r + end) / 2, 0.15, end - r, 0.3, 0, head, wood)
  p.box(way.u, 0.15, way.w, 0.3, way.h, head, wood)
  for (const u of [-end + 0.35, l, r, end - 0.35]) p.box(u, 0.35, 0.7, 0.7, 0, head, dark)
  if (shut) { p.pane(way.u, 0, way.w - 0.4, way.h, 0.2, dark); p.pane(way.u, 2.6, way.w - 1.6, way.h - 3.4, 0.32, DIM); closedCard(s, shut, way.w - 1.8, (a, b, off = 0) => p.at(way.u + a, 0.42 + off, 5.2 + b)) }
  // ---------- the windows ----------
  const low = trade === 'greens' || trade === 'phones' || trade === 'clothes' ? 1.1 : 2.1
  let word = !!shut
  for (const [a, b] of [[-end + 0.8, l - 0.6], [r + 0.6, end - 0.8]]) {
    if (b - a < 2) continue
    const n = Math.max(1, Math.round((b - a) / 7.5))
    for (let i = 0; i < n; i++) {
      const [w, u] = [(b - a) / n - 0.4, a + ((i + 0.5) * (b - a)) / n]
      const high = way.h - low - 0.4
      p.pane(u, low, w, high, 0.34, shut ? DIM : windowPaint(0.04 + roll() * 0.1))
      show(penAt(p.k, ...((q) => [q[0], q[2]] as [number, number])(p.at(0, 0.06, 0)), f.turn, 0), own.show, u, low, w, high, id + i * 31 + (a > 0 ? 7 : 0))
      // a word on one of them
      if (!word && w > 3.4 && i === (a > 0 ? 0 : n - 1)) { word = true; const t = OPEN[id % OPEN.length]; windowText(s, t, Math.min(0.8, (w * 0.5) / lengthOf(t)), id % 2 ? '#ff5a7a' : '#6dffb0', (x, y, off = 0) => p.at(u + x, 0.48 + off, low + high - 1.3 + y)) }
    }
  }
  // ---------- the name ----------
  const mid = head + board / 2
  p.box(0, 0.45, end * 2, 0.9, head, head + board, wood)
  p.box(0, 0.55, end * 2 + 0.5, 1.3, head + board, head + board + 0.35, dark)
  const long = Math.max(lengthOf(brand.sign), 3)
  const high = Math.min(board * 0.56, (end * 1.7) / long)
  write(s, brand.sign, high, lit(brand.ink), (u, v) => p.at(u, 0.98, mid + v), 0.8)
  for (const u of end > 8 ? [-0.5, 0, 0.5] : [0]) { p.bar([u * end, head + board + 0.9, 0.8], [u * end, head + board + 0.9, 2.1], 0.1, dark); p.bit(u * end, 2.2, 0.8, 0.5, head + board + 0.6, head + board + 0.95, neon('#ffe9b0', 0.9)) }
  // ---------- against the rain ----------
  if (own.roof && f.h - head > 0.2) {
    const cloth = own.roof === 'cloth' || own.roof === 'scallops'
    if (own.roof === 'curtain') awning(p, s, 'curtain', way.u, way.w - 0.2, way.h, brand, 0)
    else if (!cloth || roll() < 0.85) for (const [a, b] of cloth && end > 14 ? [[-end + 0.5, l - 0.2], [r + 0.2, end - 0.5]] : [[-end + 0.3, end - 0.3]]) if (b - a > 3) awning(p, s, own.roof, (a + b) / 2, b - a, head + 0.1, brand, 4.6)
  }
  // ---------- what hangs out over the pavement ----------
  const side = roll() < 0.5 ? -1 : 1
  if (tall > 24 && f.w < 60) {
    // one above the other, all the way up: whoever is on the third floor wants to be found as well
    const q = p.on(side * (end - 1), 0.4, 90)
    const text = brand.sign.split(' ').filter((o) => o.length > 2)[0]?.slice(0, 7) ?? brand.sign.slice(0, 5)
    const size = 1.9
    const [w, h] = [3.2, text.length * size * 1.3 + 4]
    for (const k of [0, 180]) {
      const o = q.on(2.1, 0, k)
      o.pane(0, head + board + 1.6, w, h, 0.3, new T.Color(brand.band))
      ;[...text].forEach((c, i) => write(s, c, size, lit(brand.ink), (u, v) => o.at(u, 0.38, head + board + h - 2.6 - i * size * 1.3 + v), 0.8))
      wallIcon(s, trade, (u, v, off = 0) => o.at(u, 0.38 + off, head + board + h - 0.2 + v), 1.1)
    }
    p.k.quad(q.at(3.7, -0.3, head + board + 1.6), q.at(3.7, 0.3, head + board + 1.6), q.at(3.7, 0.3, head + board + 1.6 + h), q.at(3.7, -0.3, head + board + 1.6 + h), dark, true)
  } else {
    const y = Math.min(f.h + 3, head + board + 1.6)
    const q = p.on(side * (end - 0.8), 0.5, 90)
    const shape = id % 3
    q.bar([0, y + 1.6, 0], [3.4, y + 1.6, 0], 0.16, dark)
    for (const k of [0, 180]) {
      const o = q.on(2, 0, k)
      const n = shape === 0 ? 4 : shape === 1 ? 12 : 6
      const ring: Point[] = Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * Math.PI * 2; const by = shape === 0 ? 1.75 : 1.35; return [Math.cos(a) * by, Math.sin(a) * by] })
      const at = (by: number, off: number) => ring.map(([a, b]) => o.at(a * by, off, y + b))
      const [rim, face] = [at(1, 0.14), at(0.86, 0.17)]
      for (let i = 1; i + 1 < n; i++) { s.triangles([rim[0], rim[i], rim[i + 1]], new T.Color(brand.band)); s.triangles([face[0], face[i], face[i + 1]], new T.Color('#1b1530')) }
      s.line(...rim, rim[0])
      wallIcon(s, trade, (u, v, off = 0) => o.at(u, 0.2 + off, y + v), 0.8)
    }
  }
}
/** What was put outside. */
export function putOut(s: Solid, f: Face, brand: Brand, all: Placed[]) {
  const base = penAt(easel(s), f.x, f.z, f.turn, 0.1)
  const c = (v: string) => new T.Color(v)
  const [wood, metal, cloth] = [made('wood', '#a9713f'), c('#3b3e46'), c(brand.band)]
  for (const { kind, u, v, w, n } of all) {
    const p = base.on(u, v)
    const roll = dice(n)
    const bright = () => c(BRIGHT[Math.floor(roll() * BRIGHT.length)])
    if (kind === 'tables') {
      p.can(0, 0, 1.15, 2.4, 2.55, n % 2 ? wood : c('#f4ecd8'), { sides: 10 })
      p.bit(0, 0, 0.18, 0.18, 0, 2.4, metal)
      for (const k of [-1, 1]) { p.bit(k * 1.95, 0, 1.2, 1.2, 1.4, 1.55, cloth); p.bit(k * 2.5, 0, 0.14, 1.2, 1.55, 3, cloth); for (const e of [-0.45, 0.45]) p.bit(k * 1.95, e, 0.9, 0.1, 0, 1.4, metal) }
      p.bit(0.3, 0.2, 0.22, 0.22, 2.55, 2.95, bright())
    } else if (kind === 'crates') {
      for (const [k, high] of [[-0.6, 1.9], [0.6, 1.2]] as const) { p.box(0, k, w, 1.1, 0, high, wood); const own = [bright(), bright()]; for (let i = 0; i < 8; i++) p.bit((i / 7 - 0.5) * (w - 0.6), k, 0.46, 0.8, high, high + 0.32, own[i < 4 ? 0 : 1]) }
    } else if (kind === 'pots') {
      for (let i = 0; i < 3; i++) { const [a, b] = [(i - 1) * 1.1, i % 2 ? 0.35 : -0.3]; const tall = 0.8 + roll() * 0.4; p.can(a, b, 0.36, 0, tall, c('#8f98a3'), { sides: 7, top: 0.46 }); p.can(a, b, 0.4, tall, tall + 0.7, c('#5f9448'), { sides: 6, top: 0.6, rim: false }); const own = bright(); for (let j = 0; j < 4; j++) p.bit(a + Math.cos(j * 1.6) * 0.34, b + Math.sin(j * 1.6) * 0.34, 0.3, 0.3, tall + 0.65, tall + 0.95, own) }
    } else if (kind === 'rail') {
      for (const e of [-1.8, 1.8]) p.bit(e, 0, 0.14, 0.9, 0, 4.8, metal)
      p.bit(0, 0, 3.7, 0.12, 4.7, 4.85, metal)
      for (let i = 0; i < 8; i++) p.bit((i / 7 - 0.5) * 3.1, 0, 0.3, 1.1, 1.9 + roll() * 0.5, 4.6, bright())
    } else if (kind === 'board') {
      for (const k of [-1, 1]) { const q = [p.at(-0.9, k * 0.6, 0), p.at(0.9, k * 0.6, 0), p.at(0.9, 0, 3.2), p.at(-0.9, 0, 3.2)]; s.triangles([q[0], q[1], q[2], q[0], q[2], q[3]], wood); s.line(...q, q[0]) }
      p.pane(0, 0.9, 1.4, 1.9, 0.5, c('#2b3a36'), false)
      p.say(['TODAY', 'YES', 'SOUP', 'IN HERE', 'HALF OFF'][n % 5], 0, 2.2, 0.26, 0.53, c('#f4efe0'))
    } else if (kind === 'bikes') {
      const own = bright()
      for (const k of [-1.7, 1.7]) { const ring = Array.from({ length: 11 }, (_, i) => p.at(k + Math.cos((i / 5) * Math.PI) * 1.1, 0, 1.15 + Math.sin((i / 5) * Math.PI) * 1.1)); s.line(...ring); ring.slice(1).forEach((q, i) => p.k.bar(ring[i], q, 0.13, metal)) }
      for (const [a, b] of [[[-1.7, 1.15, 0], [-0.4, 2.7, 0]], [[-0.4, 2.7, 0], [0.2, 1.1, 0]], [[-0.4, 2.7, 0], [1.3, 2.7, 0]], [[0.2, 1.1, 0], [1.3, 2.7, 0]], [[1.7, 1.15, 0], [1.2, 3.2, 0]], [[-1.7, 1.15, 0], [0.2, 1.1, 0]]] as [[number, number, number], [number, number, number]][]) p.bar(a, b, 0.17, own)
      p.bit(-0.5, 0, 0.8, 0.3, 2.85, 3, metal); p.bit(1.15, 0, 0.14, 1.3, 3.15, 3.28, metal)
    } else if (kind === 'papers' || kind === 'cards') {
      const many = kind === 'papers' ? 3 : 4
      p.box(0, -0.2, w - 0.2, 0.7, 0, kind === 'papers' ? 1 : 0.4, metal)
      if (kind === 'cards') p.bit(0, -0.2, 0.2, 0.2, 0.4, 5.2, metal)
      for (let j = 0; j < many; j++) for (let i = 0; i < 3; i++) p.bit((i - 1) * ((w - 0.4) / 3), 0.1 - j * 0.12, (w - 0.8) / 3, 0.12, 1.1 + j, 1.95 + j, bright())
    } else if (kind === 'chairs') { p.box(0, 0, 1.7, 1.7, 1.2, 1.55, n % 2 ? cloth : bright()); p.box(0, -0.75, 1.7, 0.25, 1.55, 3.1, wood); for (const [a, b] of [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]]) p.bit(a, b, 0.18, 0.18, 0, 1.2, wood) }
    else if (kind === 'cans') { p.can(0, 0, 0.7, 0, 2.4, cloth, { sides: 9 }); p.can(0, 0, 0.72, 1.1, 1.4, c('#f4efe0'), { sides: 9, rim: false }) }
    else { p.can(0, 0, 0.55, 0, 1.6, c('#d9d0bf'), { sides: 8, top: 0.8 }); p.can(0, 0, 0.75, 1.6, 3.5, c('#4f7f42'), { sides: 7, top: 0.15, rim: false }) }
  }
}
