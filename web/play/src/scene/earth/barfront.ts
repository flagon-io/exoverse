/**
 * The front of a bar: wood or tiles down at the street whatever the house over it is like, small panes with a light behind them, a name over all of
 * it, and a sign that hangs out over the pavement. It only takes numbers, so the worker that draws the tiles can do it. What stands outside comes
 * from pavementOf in src/rules/things/bars.ts.
 */
import * as T from 'three'
import type { Outside } from '@/rules/things/bars'
import type { Bar, Brand } from '@/rules/earth/brands'
import { turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { dice, doorOf, type Face } from '@/rules/base/rough'
import { barrel, easel, grain, longTable, type Pen, penAt, slate, strings } from '@/scene/homes/barroom'
import { lengthOf } from '@/engine/paint/letters'
import { arrow, bulbs, closedCard, neonText, type Place, slab, topper, tube, wallIcon, windowText } from './signs'
import { mix, neon, roomPaint, type Solid, windowPaint } from '@/engine/paint/solid'

const NIGHT = new T.Color('#1a1428')
const WORDS: Record<Bar, string[]> = {
  bar: ['OPEN-ISH', 'COLD BEER', 'LAST CALL?', 'NO DANCING', 'COCKTAILS', 'SIT DOWN', 'WHY NOT', 'ICE'],
  pub: ['ALES', 'PIES', 'DARTS', 'WARM INSIDE', 'QUIZ - SORRY', 'COLD FEET?', 'NO WIFI'],
  club: ['LOUD', 'LOUDER', 'NO', 'ALL NIGHT', 'DANCE'],
  garden: ['BENCHES', 'BIG BEER', 'BIGGER BEER', 'PRETZELS', 'SHADE'],
}
const TUBES = ['#ff5fa2', '#5dffb5', '#ffd84a', '#59c8ff', '#ff6a3d', '#b98bff']
const shade = (c: string, k: number, to = '#14101c') => mix(new T.Color(c), new T.Color(to), k)
/** So that lamps shine on it after dark. */
const lit = (c: T.Color | string) => roomPaint(typeof c === 'string' ? c : c.getHex(T.SRGBColorSpace))

/** How far to either side of the door a bar goes: a long house has other things in it. */
const reachOf = (f: Face) => Math.min(f.w / 2 - 0.35, 34)

/** shut: what the note on the door says, where nobody gets in. Somebody is in there all the same. */
export function barFront(s: Solid, kind: Bar, brand: Brand, f: Face, seed: number, shut: string | null) {
  const roll = dice(seed + 41)
  const p = penAt(easel(s), f.x, f.z, f.turn, 0)
  const way = doorOf(f)
  const [l, r] = [way.u - way.w / 2, way.u + way.w / 2]
  const end = reachOf(f)
  const tile = kind === 'bar' && roll() < 0.5
  const wood = kind === 'club' ? '#221b30' : kind === 'garden' ? '#a9713f' : brand.band
  const [own, dark, soft] = [wood, shade(wood, 0.42), mix(new T.Color(wood), new T.Color('#fff0d0'), 0.16)].map((c) => (kind === 'club' ? lit(c) : grain(lit(c))))
  const [gold, black] = [lit(kind === 'garden' ? '#fff3d6' : '#e0b25a'), lit('#241d2a')]
  const head = way.h + 0.35
  const board = Math.max(1.5, Math.min(kind === 'club' ? 4.2 : 2.8, f.h - head - 0.8))
  const sash = lit(kind === 'pub' ? '#f3e6c8' : kind === 'garden' ? '#fff3d6' : shade(wood, 0.55))

  // ---------- the wall down here, and over the door ----------
  p.box((l - end) / 2, 0.2, l + end, 0.4, 0, head, own)
  p.box((r + end) / 2, 0.2, end - r, 0.4, 0, head, own)
  p.box(way.u, 0.2, way.w, 0.4, way.h, head, own)
  for (const u of [l, r]) p.box(u, 0.25, 0.4, 0.9, 0, way.h, dark)
  if (shut) closedCard(s, shut, way.w - 0.9, (a, b, off = 0) => p.at(way.u + a, 0.6 + off, 5.4 + b))
  if (shut) for (const k of [-1, 1]) {
    p.box(way.u + (k * way.w) / 4, 0.3, way.w / 2 - 0.2, 0.3, 0.1, way.h, dark)
    p.pane(way.u + (k * way.w) / 4, 3.4, way.w / 2 - 1.1, way.h - 4.2, 0.48, windowPaint(0.08))
  }

  // ---------- windows ----------
  const words = [...WORDS[kind]].sort(() => roll() - 0.5)
  const tubes = [...TUBES].sort(() => roll() - 0.5)
  let shown = Math.floor(roll() * 2)
  const window = (u: number, w: number, i: number) => {
    const [low, top] = [kind === 'club' ? 3.4 : 2.7, way.h - 0.35]
    p.box(u, 0.46, w + 0.5, 0.34, low - 0.25, top + 0.25, sash)
    p.pane(u, low, w, top - low, 0.66, windowPaint(0.02 + roll() * 0.08))
    // whoever is in there, or at least their bottles
    if (kind !== 'club') {
      const own_ = new T.Color('#5a2f1c')
      const glow = neon('#ffc25a', 0.9)
      for (let x = -w / 2 + 0.5; x < w / 2 - 0.4; x += 0.36 + roll() * 0.3) {
        if (roll() < 0.45) { x += 0.9; continue }
        const [tall, wide] = [0.55 + roll() * 0.6, 0.2 + roll() * 0.12]
        p.pane(u + x, low, wide, tall, 0.68, own_, false)
        p.pane(u + x, low + tall, wide * 0.4, 0.28, 0.68, own_, false)
      }
      // somebody at a table, from behind, and a lamp over them
      if (w > 4 && roll() < 0.6) {
        const x = (roll() - 0.5) * (w - 2.6)
        p.pane(u + x, low, 1.7, 1, 0.67, own_, false)
        for (let j = 0; j < 5; j++) p.pane(u + x, low + 1.05 + j * 0.24, 1.15 * Math.sin(((j + 0.9) / 5.6) * Math.PI) + 0.2, 0.25, 0.67, own_, false)
      }
      const x = (roll() - 0.5) * w * 0.5
      p.pane(u + x, top - 2.3, 0.05, 2.3, 0.67, own_, false)
      for (let j = 0; j < 3; j++) p.pane(u + x, top - 2.5 + j * 0.16, 1.1 - j * 0.3, 0.17, 0.67, own_, false)
      p.pane(u + x, top - 2.6, 0.7, 0.1, 0.67, glow, false)
    }
    // a row of small panes on top, and bars between all of them
    const split = top - (top - low) * 0.26
    const n = Math.max(2, Math.round(w / (kind === 'pub' ? 1.25 : 1.9)))
    if (kind === 'pub') for (let k = 0; k < n; k++) p.pane(u + ((k + 0.5) / n - 0.5) * w, split, w / n - 0.06, top - split, 0.7, neon(['#e8a13a', '#3f8f6a', '#e8a13a', '#b8402f'][(k + i) % 4], 0.75), false)
    if (kind !== 'club') {
      p.bit(u, 0.72, w, 0.14, split - 0.09, split + 0.09, sash)
      for (let k = 1; k < n; k++) p.bit(u + (k / n - 0.5) * w, 0.72, 0.13, 0.14, kind === 'pub' || kind === 'garden' ? low : split, top, sash)
      if (kind === 'pub') p.bit(u, 0.72, w, 0.13, low + (split - low) * 0.5 - 0.06, low + (split - low) * 0.5 + 0.06, sash)
    }
    p.box(u, 0.72, w + 0.8, 0.7, low - 0.5, low - 0.25, dark)
    const on: Place = (a, b, off = 0) => p.at(u + a, 0.84 + off, low + (split - low) * 0.56 + b)
    const turn = shown++ % (kind === 'club' ? 1 : 3)
    if (w < 3.4 || kind === 'garden') { if (kind === 'garden') flowers(p, u, 1.1, low - 0.5, w, seed + i) }
    else if (turn === 0) { const t = words.pop() ?? 'YES'; windowText(s, t, Math.min(0.95, (w * 0.78) / lengthOf(t)), tubes[i % tubes.length], on) }
    else if (turn === 1) wallIcon(s, kind, (a, b, off) => on(a, b + 0.1, off), Math.min(1.5, w * 0.3))
  }
  const below = (u: number, w: number) => {
    if (tile) {
      // two rows of tiles, now light and now dark
      const n = Math.max(2, Math.round(w / 0.85))
      for (let j = 0; j < 2; j++) for (let k = 0; k < n; k++) p.pane(u + ((k + 0.5) / n - 0.5) * w, 0.35 + j * 0.85, w / n - 0.07, 0.78, 0.44, (k + j) % 2 ? soft : dark, false)
    } else if (kind === 'garden') for (let k = 0; k < Math.round(w); k++) p.pane(u + ((k + 0.5) / Math.round(w) - 0.5) * w, 0.2, w / Math.round(w) - 0.08, 2, 0.44, k % 3 ? soft : own, false)
    else if (kind !== 'club') { p.pane(u, 0.45, w - 0.2, 1.5, 0.43, dark); p.pane(u, 0.65, w - 0.7, 1.1, 0.45, own) }
  }
  for (const [a, b] of [[-end, l - 0.2], [r + 0.2, end]]) {
    if (b - a < 2.4) continue
    const n = Math.max(1, Math.round((b - a) / (kind === 'pub' ? 7 : kind === 'club' ? 12 : 9)))
    for (let i = 0; i < n; i++) {
      const [w, u] = [(b - a) / n, a + ((i + 0.5) * (b - a)) / n]
      below(u, w - 1)
      if (kind === 'club') pulse(p, u, w - 1.6, way.h, i, brand)
      else window(u, w - 1.7, i + (a > 0 ? 7 : 0))
    }
    if (kind !== 'club') for (let i = 0; i <= n; i++) {
      const u = a + 0.32 + ((b - a - 0.64) * i) / n
      p.box(u, 0.46, 0.64, 0.6, 0, head, dark)
      p.box(u, 0.5, 0.9, 0.8, head - 0.55, head, gold)
      p.box(u, 0.5, 0.86, 0.76, 0, 0.6, dark)
    }
  }

  // ---------- the name ----------
  const mid = head + board / 2
  const high = Math.min(board * 0.56, (end * 1.56) / lengthOf(brand.sign))
  const on: Place = (a, b, off = 0) => p.at(a, 1.1 + off, mid + b)
  if (kind === 'club') {
    slab(s, [[-end, -board / 2], [end, -board / 2], [end, board / 2], [-end, board / 2]], 1.05, lit('#120d1e'), on)
    neonText(s, brand.sign, Math.min(high, board * 0.5), brand.ink, (a, b, off = 0) => on(a, b, off + 0.05))
    for (const [k, c] of [[1, brand.ink], [0.9, '#59c8ff']] as const) tube(s, [c, ...([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]] as Point[]).map(([a, b]): Point => [a * (end - (1.1 - k) * 3), b * (board / 2) * (k - 0.1)])], 0.13, (a, b, off = 0) => on(a, b, off + 0.04))
    // around the door, one after the other, as if it went on in there
    for (const [i, c] of [brand.ink, '#59c8ff', '#b98bff'].entries()) {
      const w = way.w / 2 + 0.5 + i * 0.42
      const at: Place = (a, b, off = 0) => p.at(way.u + a, 0.75 + off, b)
      for (const k of [-1, 1]) tube(s, [c, [k * w, 0.2], [k * w, way.h - 0.4]], 0.12, at)
    }
  } else {
    p.box(0, 0.5, end * 2, 1, head, head + board, own)
    p.box(0, 0.66, end * 2 + 0.4, 1.35, head - 0.22, head, dark)
    p.box(0, 0.72, end * 2 + 0.6, 1.5, head + board, head + board + 0.32, dark)
    if (kind === 'bar') {
      const [w, h] = [(lengthOf(brand.sign) * high) / 2 + high * 0.9, board * 0.42]
      slab(s, [[-w, -h], [w, -h], [w, h], [-w, h]], 0.12, NIGHT, (a, b, off = 0) => on(a, b, off + 0.04))
      neonText(s, brand.sign, high * 0.9, brand.ink, (a, b, off = 0) => on(a, b, off + 0.08))
      for (const k of [-1, 1]) if (end - w > 3) for (const j of [-1, 0, 1]) tube(s, [brand.ink, [k * (w + 0.8), j * h * 0.6], [k * (Math.min(end - 0.8, w + 9) - Math.abs(j) * 1.2), j * h * 0.6]], 0.1, (a, b, off = 0) => on(a, b, off + 0.02))
    } else {
      p.pane(0, head + 0.2, end * 2 - 0.6, board - 0.4, 1.03, kind === 'garden' ? soft : own, true)
      p.say(brand.sign, 0, mid - 0.05, high, 1.1, lit('#241812'), 0.82)
      p.say(brand.sign, -0.05, mid, high, 1.14, lit(brand.ink), 0.62)
      // lamps on bent arms that shine on it
      const n = Math.max(2, Math.round((end * 2) / 9))
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n - 0.5) * end * 2
        p.k.wire(([[0.9, 0.3], [1.4, 1], [2.1, 1], [2.4, 0.62]] as Point[]).map(([v, h]) => p.at(u, v, head + board + h)), 0.1, black)
        p.can(u, 2.45, 0.42, head + board + 0.12, head + board + 0.62, lit(kind === 'garden' ? '#2f6b57' : '#2b2530'), { sides: 10, top: 0.14 })
        p.can(u, 2.45, 0.34, head + board + 0.05, head + board + 0.13, neon('#ffe2a0'), { sides: 10, rim: false })
      }
    }
  }
  // what holds the flowers, on either side of the door
  if (kind === 'pub') for (const u of [l - 0.05, r + 0.05]) basket(p, u + Math.sign(u - way.u) * 0.2, 1.5, way.h - 2.6, seed + Math.round(u))

  // ---------- and up above ----------
  const top = head + board + 0.4
  if (f.h - top > 8) {
    const n = Math.max(1, Math.round((f.w - 3) / 9))
    const trim = lit('#efe6d2')
    for (let y = top + 2.6; y + 6.4 < f.h; y += 11) for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * (f.w - 3)
      p.box(u, 0.1, 4.4, 0.24, y - 0.35, y + 6.1, trim)
      p.pane(u, y, 3.6, 5.6, 0.25, windowPaint(roll()))
      p.bit(u, 0.28, 3.6, 0.1, y + 2.72, y + 2.88, trim)
      p.box(u, 0.3, 4.9, 0.6, y - 0.6, y - 0.35, trim)
    }
  }
  hanging(p, kind, brand, (roll() < 0.5 ? -1 : 1) * Math.max(0, end - 1.2), Math.max(top - 3, 8.4), f.h, seed)
  if (f.h < 26 && f.w > 24) topper(s, kind, brand, p.at(Math.min(f.w * 0.28, 22) * (seed % 2 ? 1 : -1), -4.5, f.h), f.turn, Math.max(5.5, Math.min(10, f.w * 0.15)))
}
/** What a club has where others have windows: bars of light, as high as something is loud. */
function pulse(p: Pen, u: number, w: number, high: number, i: number, brand: Brand) {
  const roll = dice(i * 31 + Math.round(u * 7))
  p.pane(u, 1.2, w, high - 2, 0.5, lit('#120d1e'))
  const n = Math.max(3, Math.round(w / 0.9))
  for (let k = 0; k < n; k++) {
    const tall = 1 + Math.round(roll() * 6 * Math.sin(((k + 0.7) / n) * Math.PI) + 0.4)
    for (let j = 0; j < tall; j++) if (1.6 + j * 0.8 + 0.6 < high - 1) p.pane(u + ((k + 0.5) / n - 0.5) * (w - 0.6), 1.6 + j * 0.8, (w - 0.6) / n - 0.22, 0.55, 0.54, neon(j > 5 ? '#ffd84a' : j > 2 ? '#59c8ff' : brand.ink, 0.9), false)
  }
}
const PETALS = ['#ff7ab0', '#ffd34a', '#ff6a4a', '#fff3f6', '#c58bff']
/** A box of flowers under a window. */
function flowers(p: Pen, u: number, v: number, h: number, w: number, seed: number) {
  const roll = dice(seed)
  p.box(u, v, w, 0.7, h - 0.6, h, lit('#8a5a34'))
  for (let x = -w / 2 + 0.25; x < w / 2; x += 0.42) {
    const y = h + 0.15 + roll() * 0.35
    p.can(u + x, v + (roll() - 0.5) * 0.3, 0.3, h - 0.05, y + 0.1, lit(roll() < 0.5 ? '#4f8a3e' : '#6da548'), { sides: 6, rim: false, top: 0.18 })
    if (roll() < 0.7) p.can(u + x, v + 0.12, 0.15, y, y + 0.22, lit(PETALS[Math.floor(roll() * PETALS.length)]), { sides: 5, rim: false })
  }
}
/** One that hangs from the wall. */
function basket(p: Pen, u: number, v: number, h: number, seed: number) {
  const roll = dice(Math.abs(seed))
  p.k.bar(p.at(u, 0.4, h + 2.1), p.at(u, v, h + 2.1), 0.1, lit('#241d2a'))
  p.can(u, v, 0.03, h, h + 2.1, lit('#241d2a'), { sides: 4, rim: false })
  p.can(u, v, 0.35, h - 0.5, h, lit('#6b4427'), { sides: 9, top: 0.75 })
  p.can(u, v, 0.92, h - 0.1, h + 0.35, lit('#4f8a3e'), { sides: 9, rim: false, top: 1 })
  p.can(u, v, 1, h + 0.35, h + 0.8, lit('#6da548'), { sides: 9, rim: false, top: 0.5 })
  for (let i = 0; i < 16; i++) { const a = i * 2.4; const [q, y] = [0.35 + (i % 4) * 0.2, h + 0.95 - (i % 4) * 0.24]; p.can(u + Math.cos(a) * q, v + Math.sin(a) * q, 0.17, y - 0.12, y + 0.1, lit(PETALS[Math.floor(roll() * PETALS.length)]), { sides: 5, rim: false }) }
}
/** The sign that hangs out over the pavement, to be read by whoever comes along the street. */
function hanging(p: Pen, kind: Bar, brand: Brand, u: number, low: number, most: number, seed: number) {
  const s = p.k.s
  const black = lit('#241d2a')
  if (kind === 'club' && most - low > 9 || (kind === 'bar' && most - low > 15 && seed % 3)) {
    // one letter over the other, where the house is high enough
    const text = [...brand.sign.split(' ').sort((a, b) => b.length - a.length)[0]]
    const each = Math.min(2.5, (Math.min(most - low, 24) - 2) / text.length)
    const tall = each * text.length + 1.4
    for (const h of [low + 1.4, low + tall - 0.6]) p.box(u, 0.9, 0.3, 1.4, h, h + 0.25, black)
    p.box(u, 2.9, 0.9, 3, low + 0.4, low + 0.4 + tall, lit(kind === 'club' ? '#120d1e' : brand.band))
    for (const k of [-1, 1]) {
      const at: Place = (a, b, off = 0) => p.at(u + k * (0.47 + off), 2.9 + (k > 0 ? -a : a), low + 0.4 + tall / 2 + b)
      text.forEach((c, i) => neonText(s, c, each * 0.66, brand.ink, (a, b, off) => at(a, tall / 2 - 0.7 - each * (i + 0.5) + b, off)))
      bulbs(s, [[-1.32, -tall / 2 + 0.25], [1.32, -tall / 2 + 0.25], [1.32, tall / 2 - 0.25], [-1.32, tall / 2 - 0.25], [-1.32, -tall / 2 + 0.25]], 0.8, '#fff0b0', at)
    }
    return
  }
  const [w, h] = kind === 'pub' ? [3.4, 4] : [3.4, 3.4]
  const y = Math.min(Math.max(low, 8.6), Math.max(8.2, most - h - 0.9)) + h / 2
  p.k.bar(p.at(u, 0.3, y + h / 2 + 0.55), p.at(u, 4.8, y + h / 2 + 0.55), 0.2, black)
  p.k.wire(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI * 1.5; return p.at(u, 0.5 + 0.55 * (1 - Math.cos(a)), y + h / 2 + 0.62 + 0.55 * Math.sin(a)) }), 0.09, black)
  for (const v of [1.6, 4]) p.bit(u, v, 0.07, 0.07, y + h / 2, y + h / 2 + 0.5, black)
  // a shield for whoever has had one since always, and a coin for the others
  const outline: Point[] = kind === 'pub' ? [[-w / 2, h / 2], [-w / 2, -h * 0.2], [-w * 0.3, -h * 0.4], [0, -h / 2], [w * 0.3, -h * 0.4], [w / 2, -h * 0.2], [w / 2, h / 2]] : Array.from({ length: 20 }, (_, i): Point => [Math.cos((i / 10) * Math.PI) * w * 0.52, Math.sin((i / 10) * Math.PI) * h * 0.52])
  for (const k of [-1, 1]) {
    const at: Place = (a, b, off = 0) => p.at(u + k * (0.2 + off), 2.8 + (k > 0 ? -a : a), y + b)
    slab(s, outline, 0.2, lit(kind === 'bar' || kind === 'club' ? '#1a1428' : brand.band), at)
    tube(s, [kind === 'pub' || kind === 'garden' ? '#f2cf7a' : brand.ink, ...[...outline, outline[0]].map(([a, b]): Point => [a * 0.87, b * 0.87])], 0.11, (a, b, off = 0) => at(a, b, off + 0.03))
    wallIcon(s, kind, (a, b, off = 0) => at(a, b + (kind === 'pub' ? 0.22 : 0), off + 0.05), 1.02)
  }
  if (kind === 'bar' && most - y > 9 && seed % 2) arrow(s, (a, b, off = 0) => p.at(u + a, 1.2 + off, b), [0, y + 7], brand.ink)
}

/** What stands on the pavement, each on the land where it is, and light bulbs over the benches. */
export function barTerrace(s: Solid, kind: Bar, f: Face, all: Outside[], seed: number) {
  const k = easel(s)
  const own = penAt(k, f.x, f.z, f.turn, 0)
  const plain = (c: string) => roomPaint(c)
  all.forEach((o, i) => {
    const [x, z] = turned(f.x, f.z, f.turn, [o.u, o.v])
    s.stand([x, z])
    const p = penAt(k, x, z, f.turn, 0)
    if (o.kind === 'chalk') slate(p.on(0, 0, seed % 2 ? 12 : -14), plain, seed)
    else if (o.kind === 'barrel') barrel(p, plain, { seed: seed + i, mugs: (seed + i) % 3 })
    else if (o.kind === 'bench') longTable(p.on(0, 0, 90), o.w, plain, { seed: seed + i, legs: ['#3f7a5a', '#3a6fa0', '#b5452f'][seed % 3] })
    else if (o.kind === 'planter') { p.box(0, 0, 1.9, 1.9, 0, 1.7, lit('#8a5a34')); for (const [a, b, q, h] of [[0, 0, 0.9, 1.7], [0.1, 0.1, 0.66, 2.5], [-0.1, 0, 0.36, 3.2]]) p.can(a, b, q, h, h + 0.9, lit(h > 2 ? '#6da548' : '#4f8a3e'), { sides: 8, rim: false, top: q * 0.4 }) }
    else if (o.kind === 'rope') { p.can(0, 0, 0.55, 0, 0.14, lit('#c79a3f'), { sides: 12, top: 0.4 }); p.can(0, 0, 0.09, 0.14, 3, lit('#e0b25a'), { sides: 8, rim: false }); p.can(0, 0, 0.17, 3, 3.3, lit('#e0b25a'), { sides: 8, rim: false }) }
    else { p.box(0, 0, 0.5, 0.5, -1, o.h, lit('#8a5a34')); p.can(0, 0, 0.36, o.h, o.h + 0.3, lit('#8a5a34'), { sides: 8 }) }
    s.stand(null)
  })
  s.stand([f.x, f.z])
  const ropes = all.filter((o) => o.kind === 'rope').sort((a, b) => a.u - b.u)
  ropes.slice(1).forEach((o, i) => { const a = ropes[i]; if (o.u - a.u < 5) k.wire(Array.from({ length: 9 }, (_, n) => own.at(a.u + ((o.u - a.u) * n) / 8, a.v, 2.9 - Math.sin((n / 8) * Math.PI) * 0.8)), 0.2, lit('#b8203c')) })
  const posts = all.filter((o) => o.kind === 'post')
  const high = Math.min(11, f.h - 0.6)
  if (kind === 'garden') for (const o of posts) {
    const over = posts.find((q) => q.u > o.u)
    if (over) strings(k, own.at(o.u, o.v, o.h - 0.3), own.at(over.u, over.v, over.h - 0.3), plain, { sag: 0.035 })
    for (const u of [o.u, o.u * 0.2]) strings(k, own.at(o.u, o.v, o.h - 0.3), own.at(u, 1.2, high), plain, { sag: 0.05 })
  }
  s.stand(null)
}
/** What of it one walks into. */
export const barSolids = (f: Face, all: Outside[]) => all.map((o) => ({ kind: 'furniture', outline: ([[-o.w / 2, -o.d / 2], [o.w / 2, -o.d / 2], [o.w / 2, o.d / 2], [-o.w / 2, o.d / 2]] as Point[]).map(([u, v]) => turned(f.x, f.z, f.turn, [o.u + u, o.v + v])), low: 0, high: o.h }))
/** The light that falls out of it onto the pavement: shapes for the ground, one over the other where it is brightest. */
export function barLight(kind: Bar, f: Face, all: Outside[]): Point[][] {
  const way = doorOf(f)
  const end = reachOf(f)
  const at = (q: Point[]) => q.map((o) => turned(f.x, f.z, f.turn, o))
  const out: Point[][] = []
  const beam = (u: number, w: number, far: number, wide: number, much: number) => { for (let i = 0; i < much; i++) out.push(at([[u - w / 2, 0.4], [u + w / 2, 0.4], [u + w / 2 + wide, far], [u - w / 2 - wide, far]])) }
  for (const far of [19, 15, 12, 9.5, 7, 5]) beam(way.u, way.w - 0.4, far, far * 0.26, 3)
  for (const [a, b] of [[-end, way.u - way.w / 2], [way.u + way.w / 2, end]]) if (b - a > 3) for (const far of [12, 9.5, 7.5, 5.5, 3.5]) beam((a + b) / 2, b - a - 1.6, far, far * 0.18, kind === 'club' ? 1 : 2)
  // under every string of lights
  for (const o of all) if (o.kind === 'bench') for (const r of [8, 6.5, 5]) out.push(at(Array.from({ length: 20 }, (_, i): Point => [o.u + Math.cos((i / 10) * Math.PI) * r, o.v + Math.sin((i / 10) * Math.PI) * r])))
  return out
}
