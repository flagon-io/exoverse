/**
 * A bar one walks into: the room from src/rules/things/bars.ts, drawn bit by bit so that no picture has to wait for it, somebody who pours, and whoever is
 * there at that hour. In the morning the chairs are on the tables and somebody mops. stores.ts says when one is close enough to have all that.
 */
import * as T from 'three'
import { barroom, BROUGHT, crowdAt, type Doing, doingAt, LINES, menuOf, type Outside, type Seat, seatsOf, seedOf } from '@/rules/things/bars'
import type { Bar, Brand } from '@/rules/earth/brands'
import { verdict, wander, worth } from '@/rules/play/darts'
import { turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { dice } from '@/rules/base/rough'
import type { Fixture, Store } from '@/rules/things/stores'
import { blocks, HATCH, type Place as TableSeat, placesOf, type Ways, waysIn, wayTo } from '@/rules/people/waiter'
import type { Bare } from '@/rules/play/walk'
import { type Eyes, lookedAt } from '@/scene/homes/around'
import { tapsAlong, barLamp, booth, bottle, counter, danceFloor, DARTS, dartBoard, type Decor, grain, highTable, jukebox, longTable, lowTable, of, pendant, mirrorBall, penAt, poolTable, shelves, stage, stool, strings } from '@/scene/homes/barroom'
import { daylight, hourHere } from '@/scene/light/daylight'
import { note } from '@/state/game'
import type { Habit } from '@/scene/people/habits'
import { SHELF, TUNES } from '@/engine/sound/jukebox'
import { Kit } from '@/scene/earth/landmarks'
import { buildPerson, type Person } from '@/scene/people/person'
import { feat, pay, purse } from '@/state/purse'
import { neonText, type Place, slab, wallIcon } from '@/scene/earth/signs'
import { type Bench, glassFor, past, startServing } from '@/game/work/serving'
import { openTill, type Row } from '@/state/till'
import { lift } from '@/scene/earth/land'
import { type Corner, meshOf, mix, neon, roomPaint, Solid } from '@/engine/paint/solid'
import type { Sound } from '@/engine/sound/sound'
import { speak } from '@/state/story'
import { tipsy } from '@/game/hands/tipsy'

type Look = Decor & { wall: string; panel: string; ceiling: string; floor: string; shade: string; cloth: string }
/** What a room is painted in. Every bar has one of those of its kind. */
const LOOKS: Record<Bar, Look[]> = {
  bar: [
    { wood: '#7a4526', dark: '#42231a', top: '#d0924f', seat: '#b0342f', metal: '#e0b25a', glow: '#ffdf9a', wall: '#2f5a5c', panel: '#5c3322', ceiling: '#3a2a30', floor: '#a87447', shade: '#d8432f', cloth: '#2f7f8f' },
    { wood: '#5a3a52', dark: '#2f2036', top: '#c98a5a', seat: '#2f8a80', metal: '#d9a878', glow: '#ffb0d0', wall: '#7a3048', panel: '#40263e', ceiling: '#2c2032', floor: '#8a5f48', shade: '#e0a83e', cloth: '#8a3a5c' },
    { wood: '#8a5a30', dark: '#4a2e1c', top: '#e0b070', seat: '#3a5f8f', metal: '#c7ccd1', glow: '#ffdf9a', wall: '#a34f33', panel: '#6a3d22', ceiling: '#4a3428', floor: '#b58455', shade: '#2f6b8f', cloth: '#2f8f6a' },
  ],
  pub: [
    { wood: '#6b3a22', dark: '#3a2016', top: '#b87840', seat: '#7a2530', metal: '#e0b25a', glow: '#ffdf9a', wall: '#2f5c42', panel: '#5a3220', ceiling: '#e2cfa4', floor: '#8f5f3c', shade: '#2f6b57', cloth: '#2f8f5a' },
    { wood: '#5c3420', dark: '#321d14', top: '#c08448', seat: '#2f5a48', metal: '#e0b25a', glow: '#ffdf9a', wall: '#7f2a30', panel: '#4e2c1c', ceiling: '#ead9b0', floor: '#9a6a44', shade: '#b8402f', cloth: '#a03040' },
    { wood: '#74492a', dark: '#40271a', top: '#cf9a58', seat: '#33507a', metal: '#d9b46a', glow: '#ffdf9a', wall: '#d9b26a', panel: '#64402a', ceiling: '#f0e4c4', floor: '#a37650', shade: '#33507a', cloth: '#2f6f8f' },
  ],
  club: [
    { wood: '#3a2a5c', dark: '#1c1430', top: '#6a4fa0', seat: '#ff5fa2', metal: '#8f98b8', glow: '#ff5fc4', wall: '#2c1d52', panel: '#1f1538', ceiling: '#150e26', floor: '#33285a', shade: '#1c1430', cloth: '#2f8f8f' },
    { wood: '#1f3f5c', dark: '#101f30', top: '#3f7fa0', seat: '#4dfff0', metal: '#8fa8b8', glow: '#4dfff0', wall: '#15304a', panel: '#102438', ceiling: '#0c1828', floor: '#22405c', shade: '#101f30', cloth: '#8f2f6f' },
  ],
  garden: [
    { wood: '#a8703c', dark: '#5f3f24', top: '#dcae6a', seat: '#3f7a4a', metal: '#d9b46a', glow: '#ffe2a0', wall: '#f0e2bc', panel: '#7f9a58', ceiling: '#d8b880', floor: '#c79a64', shade: '#3f7a4a', cloth: '#2f8f5a' },
    { wood: '#96653a', dark: '#54391f', top: '#e0b878', seat: '#3a6fa0', metal: '#d9b46a', glow: '#ffe2a0', wall: '#f4ead0', panel: '#5a8ab0', ceiling: '#e0c698', floor: '#c09058', shade: '#3a6fa0', cloth: '#2f8f5a' },
  ],
}
const FRAMES = ['#5f8f8a', '#d0a04a', '#7a5f8f', '#8f4a3a', '#4a6a8f', '#8fa05a']
/** What is up on the walls. */
const NEON: Record<Bar, string[]> = { bar: ['WHY NOT', 'ONE MORE', 'BE NICE', 'YOU AGAIN'], pub: ['MIND YOUR HEAD', 'NO SINGING'], club: ['LOUDER', 'WHAT?', 'AGAIN'], garden: ['SIT ANYWHERE', 'PROST-ISH'] }
/** How far the wall at the back is from the outside, as in stores.ts, and how high the floor is. */
const [BACK, FLOOR] = [2.8, 0.3]
/** How high somebody who sits has their seat: see sit in person.ts. */
const SEAT = 2.1
/** Triangles in one piece of a room: more than that at once, and a picture would wait for it. */
const PIECE = 6000
/** From how far away people are there, inside and out on the pavement. */
const [SEEN, STREET] = [75, 130]
/** The street behind a pane, seen from a lit room: a window that never has a light on. */
const OUT = new T.Color(3, 2, 0)

/** A lamp over a counter. */
function lamp(k: Kit, [x, , z]: Corner, high: number, d: Look, paint: (c: string) => T.Color) {
  if (high > 8.6) pendant(penAt(k, x, z, 0, FLOOR), 0, 0, Math.min(7, high - 2.4), high - FLOOR, paint, { shade: d.shade, glow: d.glow, r: 0.66 })
}
/** Draws the room, and lets go of it every now and then. up: the chairs are on the tables. */
function* draw(k: Kit, s: Store, kind: Bar, all: Fixture[], seed: number, up: boolean, stands: [number[], number[]]): Generator<'shell' | void> {
  const roll = dice(seed + 77)
  const d = LOOKS[kind][Math.floor(roll() * LOOKS[kind].length)]
  const paint = (c: string) => roomPaint(c)
  const [W, D, H] = [s.w / 2 - 0.35, s.d - BACK, s.high]
  const { u, w: gap, h } = s.door
  const [l, r] = [u - gap / 2, u + gap / 2]
  const [wall, panel, gold] = [d.wall, d.panel, d.metal].map(paint)
  const [dark, wood] = [d.dark, d.wood].map((c) => grain(paint(c)))

  // ---------- floor and ceiling ----------
  const tiled = kind === 'bar' && seed % 2
  const made = (c: string | T.Color) => { const p = roomPaint(c); return tiled ? of(p, 'tile', { size: 3, wear: 1 }) : of(p, 'planks', { turn: 90, wear: kind === 'club' ? 0 : 1 }) }
  const floor = made(tiled ? '#b8704c' : d.floor)
  /** The light under a lamp: the same floor, a little warmer, as round as the shade over it. */
  const bright = made(mix(new T.Color(tiled ? '#b8704c' : d.floor), new T.Color(d.glow), 0.3))
  const pool = ([x, , z]: Corner, r: number, wide = 0, turn = 0) => {
    const q = Array.from({ length: 28 }, (_, i): Point => { const a = (i / 14) * Math.PI; const [p, o] = turned(x, z, turn, [Math.cos(a) * r, Math.sin(a) * r + (Math.sin(a) > 0 ? wide : -wide)]); return [Math.max(-W + 0.05, Math.min(W - 0.05, p)), Math.max(-D + 0.05, Math.min(-0.4, o))] })
    k.s.flat(q, () => FLOOR + 0.025, bright)
  }
  k.quad([-W, FLOOR, -0.1], [W, FLOOR, -0.1], [W, FLOOR, -D], [-W, FLOOR, -D], floor)
  k.quad([-W, H, -0.1], [W, H, -0.1], [W, H, -D], [-W, H, -D], paint(d.ceiling))
  if (kind !== 'club') for (let z = -4; z > -D + 1; z -= 7) k.box(0, z, W * 2, 0.7, H - 0.65, H - 0.02, wood)
  // bars of light in no order at all
  else for (let i = 0; i < Math.round((W * D) / 55); i++) { const [x, z, a] = [(roll() - 0.5) * (W * 2 - 9), -D * (0.12 + roll() * 0.76), roll() * Math.PI]; const [dx, dz] = [Math.cos(a) * 3.4, Math.sin(a) * 3.4]; k.bar([x - dx, H - 0.35, z - dz], [x + dx, H - 0.35, z + dz], 0.16, neon([d.glow, '#8a5cff', '#59c8ff'][i % 3])) }
  yield

  // ---------- walls ----------
  const skirt = kind === 'club' ? 1.2 : 3.6
  /** From its left end to its right one, as somebody in the room sees it. */
  const run = (a: Point, b: Point, from = FLOOR) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (long < 0.3) return
    const [ex, ez] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
    const at = (t: number, y: number, off: number): Corner => [a[0] + ex * t - ez * off, y, a[1] + ez * t + ex * off]
    const sheet = (t0: number, t1: number, low: number, high: number, off: number, color: T.Color) => k.quad(at(t0, low, off), at(t1, low, off), at(t1, high, off), at(t0, high, off), color)
    sheet(0, long, from, H, 0, wall)
    k.s.line(at(0, H, 0), at(long, H, 0))
    if (kind !== 'club') sheet(0, long, H - 1.5, H - 1.25, 0.08, wood)
    else for (const y of [H - 1.4, H - 2]) sheet(0, long, y, y + 0.13, 0.08, neon(y > H - 1.5 ? d.glow : '#8a5cff'))
    if (from > FLOOR) return
    sheet(0, long, FLOOR, skirt, 0.05, grain(paint(d.panel)))
    sheet(0, long, skirt, skirt + 0.24, 0.12, wood)
    sheet(0, long, FLOOR, FLOOR + 0.5, 0.1, dark)
    for (const [y, off] of [[skirt + 0.24, 0.12], [FLOOR, 0.1]]) k.s.line(at(0, y, off), at(long, y, off))
    for (const t of [0, long]) k.s.line(at(t, FLOOR, 0), at(t, H, 0))
    const n = Math.max(1, Math.round(long / 3))
    if (skirt > 2) for (let i = 0; i < n; i++) {
      const [p, q] = [(i / n) * long + 0.35, ((i + 1) / n) * long - 0.35]
      sheet(p, q, FLOOR + 0.85, skirt - 0.35, 0.08, dark)
      sheet(p + 0.12, q - 0.12, FLOOR + 0.97, skirt - 0.47, 0.1, panel)
    }
  }
  run([-W, -D], [W, -D]); run([W, -D], [W, -0.35]); run([-W, -0.35], [-W, -D]); run([W, -0.35], [r, -0.35]); run([l, -0.35], [-W, -0.35]); run([r, -0.35], [l, -0.35], h)
  for (const x of [l, r]) { k.quad([x, FLOOR, 0.1], [x, FLOOR, -0.35], [x, h, -0.35], [x, h, 0.1], dark); k.box(x, -0.4, 0.4, 0.24, FLOOR, h + 0.3, wood) }
  k.box(u, -0.4, gap + 0.8, 0.24, h, h + 0.4, wood)
  yield 'shell'
  // the windows to the street, in small panes
  if (kind !== 'club') for (const [a, b] of [[-W + 1.2, l - 1], [r + 1, W - 1.2]]) for (let n = b - a < 3 ? 0 : Math.max(1, Math.round((b - a) / 8)), i = 0; i < n; i++) {
    const [w, x] = [(b - a) / n - 1, a + ((i + 0.5) * (b - a)) / n]
    if (all.some((f) => f.z + f.d / 2 > -2 && Math.abs(f.x - x) < (f.w + w) / 2 && f.h > 5)) continue
    const p = penAt(k, x, -0.47, 180, 0)
    const top = Math.min(h - 0.4, H - 1.8)
    p.box(0, 0, w + 0.5, 0.2, 3.9, top + 0.3, wood)
    p.pane(0, 4.15, w, top - 4.15, 0.11, OUT)
    const m = Math.max(2, Math.round(w / 1.4))
    for (let j = 1; j < m; j++) p.bit((j / m - 0.5) * w, 0.14, 0.1, 0.1, 4.15, top, wood)
    p.bit(0, 0.14, w, 0.1, (4.15 + top) / 2 - 0.05, (4.15 + top) / 2 + 0.05, wood)
    p.box(0, 0.25, w + 0.7, 0.6, 3.7, 3.9, wood)
  }
  k.box(u, -3, gap * 0.8, 3.4, FLOOR, FLOOR + 0.05, paint(d.seat))
  yield

  // ---------- what stands in it ----------
  const block = (f: Pick<Fixture, 'x' | 'z' | 'w' | 'd' | 'h'>) => k.solid([[f.x - f.w / 2, f.z - f.d / 2], [f.x + f.w / 2, f.z - f.d / 2], [f.x + f.w / 2, f.z + f.d / 2], [f.x - f.w / 2, f.z + f.d / 2]], 0, FLOOR + f.h)
  for (const [i, f] of all.entries()) {
    const [w, deep] = (f.face ?? 0) % 180 ? [f.d, f.w] : [f.w, f.d]
    const p = penAt(k, f.x, f.z, f.face ?? 0, FLOOR)
    if (f.kind === 'counter') {
      counter(p, w, deep, paint, d, { seed: seed + i, bare: up, stands: stands[0] })
      for (let a = -w / 2 + 2; a <= w / 2 - 1.5; a += 4.4) lamp(k, p.at(a, 0.2, 0), H, d, paint)
      pool(p.at(0, deep / 2 + 0.6, 0), 3.4, Math.max(0, w / 2 - 2), (f.face ?? 0) + 90)
      // one steps in behind it only to work there
      for (const e of [-1, 1]) p.on(e * (w / 2 - 0.1), -deep / 2 - 1.5).solid(0.2, 3, 3)
    } else if (f.kind === 'island') {
      const [a, b] = [f.w, f.d]
      for (const [n, turn] of [0, 180].entries()) counter(p.on(0, (n ? -1 : 1) * (b / 2 - 1.05), turn), a, 2.1, paint, d, { seed: seed + i + n * 9, bare: up, stands: stands[n] })
      counter(p.on(1.05 - a / 2, 0, 90), b - 4.2, 2.1, paint, d, { bare: true })
      // the right one is shorter, and next to it is the way out for whoever serves: see hatch()
      counter(p.on(a / 2 - 1.05, (HATCH[0] - b / 2 + 2.1) / 2, -90), b / 2 - 2.1 + HATCH[0], 2.1, paint, d, { bare: true })
      // a tower of bottles in the middle, to be seen from every side
      const tower = p.on(0, -0.9)
      tower.box(0, 0, a - 7.5, 1.5, 0, 3, wood)
      for (const [n, y] of [3, 4.35, 5.6].entries()) {
        const long = a - 7.5 - n * 1.6
        tower.box(0, 0, long, 1.4 - n * 0.2, y, y + 0.14, wood)
        for (let v = -long / 2 + 0.35; v < long / 2 - 0.3; v += 0.5) for (const e of [-1, 1]) if (roll() < 0.85) bottle(tower, v, e * (0.36 - n * 0.06), y + 0.14, paint, roll)
        yield
      }
      tower.box(0, 0, a - 11.6, 1.1, 6.9, 7.05, wood)
      for (const e of [-1, 1]) tower.bit((e * (a - 11.6)) / 2, 0, 0.14, 0.14, 0, 7, gold)
      for (let v = -a / 2 + 2; v <= a / 2 - 1.5; v += 4.6) for (const e of [-1, 1]) lamp(k, p.at(v, e * (b / 2 - 0.9), 0), H, d, paint)
      pool(p.at(0, 0, 0), b / 2 + 3, a / 2 - b / 2, 90)
    } else if (f.kind === 'backbar') yield* shelves(p, w, f.h, deep, paint, d, { seed: seed + i, mirror: kind === 'club' ? '#5a4a8f' : '#8fb8bd' })
    else if (f.kind === 'stool') stool(p, paint, d)
    else if (f.kind === 'booth') {
      booth(p, w, deep, paint, d, { seed: seed + i, up })
      if (H > 8) pendant(p, 0, 0, 6.2, H - FLOOR, paint, { shade: d.shade, glow: d.glow, r: 0.62 })
      pool(p.at(0, deep / 2, 0), 2.6)
    } else if (f.kind === 'low' || f.kind === 'high') {
      if (f.kind === 'low') lowTable(p, paint, d, { seed: seed + i, up })
      else highTable(p, paint, d, { seed: seed + i, up })
      if (H > 8 && kind !== 'club') pendant(p, 0, 0, 6.5, H - FLOOR, paint, { shade: d.shade, glow: d.glow, r: 0.55 })
      pool(p.at(0, 0, 0), 3.1)
    }
    else if (f.kind === 'bench') longTable(p, f.d, paint, { wood: d.top, legs: d.seat, seed: seed + i, mugs: !up })
    else if (f.kind === 'pool') {
      poolTable(p, Math.min(f.w, f.d), Math.max(f.w, f.d), paint, d, { cloth: d.cloth, seed: seed + i })
      if (H > 8.5) barLamp(p, 5.6, 6.5, H - FLOOR, paint, { shade: d.shade, glow: d.glow })
      pool(p.at(0, 0, 0), 4.6, 2, (f.face ?? 0))
    } else if (f.kind === 'darts') dartBoard(p, paint, d)
    else if (f.kind === 'jukebox') jukebox(p, w, deep, paint, { body: d.seat })
    else if (f.kind === 'stage') stage(p, w, deep, f.h, paint, d, { club: kind === 'club', glow: [d.glow, kind === 'club' ? '#8a5cff' : '#ffd84a'], tall: H - FLOOR })
    else if (f.kind === 'floor') {
      if (kind === 'club') mirrorBall(p, H - FLOOR)
      danceFloor(p, f.w, f.d, kind === 'club' ? [d.glow, '#8a5cff', '#3a5cff', '#2a1c52'] : ['#c98a4b', '#b87a3f'], seed)
    }
    if (f.kind !== 'floor' && f.kind !== 'darts') block(f)
    yield
  }

  // ---------- on the walls ----------
  const signs = [...NEON[kind]].sort(() => roll() - 0.5)
  for (const [x, z, face, long] of [[-W, -D / 2, 270, D], [W, -D / 2, 90, D], [0, -D, 0, W * 2]]) {
    const p = penAt(k, x, z, face, 0)
    /** Whether something as high as that stands before it already. */
    const taken = (a: number, w: number, low: number) => { const [px, pz] = turned(x, z, face, [a, 0.6]); return all.some((f) => FLOOR + f.h > low && Math.abs(px - f.x) < f.w / 2 + (face ? 0.8 : w / 2) && Math.abs(pz - f.z) < f.d / 2 + (face ? w / 2 : 0.8)) }
    let sign = false
    if (H > 9) for (let a = -long / 2 + 3; a < long / 2 - 2.4; a += 3 + roll() * 1.6) {
      const y = 5 + roll() * 0.8
      if (kind === 'club' && roll() < 0.5) continue
      const half = (signs[0]?.length ?? 0) * 0.42 + 0.5
      if (!sign && signs[0] && a + half * 2 < long / 2 - 1 && roll() < 0.6 && !taken(a + half - 1, half * 2, 5.2)) {
        sign = true
        const mid = a + half - 1
        const at: Place = (q, v, off = 0) => p.at(mid + q, 0.16 + off, Math.min(H - 2.6, 7.6) + v)
        slab(k.s, [[-half, -0.8], [half, -0.8], [half, 0.8], [-half, 0.8]], 0.1, paint('#1d1628'), at)
        neonText(k.s, signs.shift()!, 0.86, ['#ff6fb0', '#ffd84a', '#5dffb5', '#59c8ff'][Math.floor(roll() * 4)], (q, v, off = 0) => at(q, v, off + 0.04))
        a = mid + half
        continue
      }
      const [w, tall] = [1.3 + roll() * 1.3, 1.2 + roll() * 1.2]
      if (taken(a, w, y - 0.6) || roll() < 0.15) continue
      if (roll() < 0.14) { wallIcon(k.s, kind, (q, v, off = 0) => p.at(a + q, 0.12 + off, y + 1 + v), 1); continue }
      p.box(a, 0.1, w + 0.3, 0.14, y - 0.15, y + tall + 0.15, roll() < 0.5 ? gold : dark)
      const c = Math.floor(roll() * FRAMES.length)
      p.pane(a, y, w, tall, 0.19, paint(FRAMES[c]), false)
      // a hill with a sun, or somebody important from the shoulders up
      if (roll() < 0.5) { p.pane(a, y, w, tall * 0.4, 0.21, paint(FRAMES[(c + 3) % 6]), false); p.pane(a + w * 0.18, y + tall * 0.58, w * 0.2, w * 0.2, 0.21, paint('#ffe9b0'), false) }
      else for (const [wide, low, high, color] of [[0.66, 0, 0.34, '#2a2430'], [0.32, 0.32, 0.36, '#e8bc94'], [0.4, 0.64, 0.14, '#2a2430']] as const) p.pane(a, y + tall * low, w * wide, tall * high, 0.21 + low * 0.03, paint(color), false)
    }
    yield
  }
  if (kind === 'garden' || (kind === 'bar' && seed % 3 === 0)) for (let z = -4; z > -D + 2; z -= 8) strings(k, [-W, H - 0.9, z], [W, H - 0.9, Math.max(-D + 0.5, z - 5)], paint, { sag: 0.02 })

  // what is solid of the building itself, as in stores.ts
  const part = (x: number, z: number, x1: number, z1: number, low: number, high: number) => k.solid([[x, z], [x1, z], [x1, z1], [x, z1]], low, high)
  part(-s.w / 2, -s.d, s.w / 2, 0, -0.5, FLOOR)
  part(-s.w / 2, -s.d, s.w / 2, 0, H, s.top)
  part(-s.w / 2, -s.d, s.w / 2, -D, 0, s.top)
  part(-s.w / 2, -s.d, -W, 0, 0, s.top)
  part(W, -s.d, s.w / 2, 0, 0, s.top)
  part(-s.w / 2, -0.45, l, 0.1, 0, s.top)
  part(r, -0.45, s.w / 2, 0.1, 0, s.top)
  part(l, -0.45, r, 0.1, h, s.top)
  for (const o of s.rest) k.solid(o.outline, 0, o.high)
}
/** The door of a bar that isn't open: two leaves, and a word about it. */
function shutters(k: Kit, { u, w, h }: Store['door'], kind: Bar, brand: Brand) {
  const p = penAt(k, u, 0, 0, 0)
  const wood = grain(roomPaint(mix(new T.Color(brand.band), new T.Color('#14101c'), 0.3)))
  const dark = grain(roomPaint('#241d2a'))
  for (const e of [-1, 1]) {
    p.box((e * w) / 4, -0.1, w / 2 - 0.06, 0.24, 0.1, h, wood)
    p.pane((e * w) / 4, 0.7, w / 2 - 1, 2.4, 0.04, dark)
    p.pane((e * w) / 4, 3.8, w / 2 - 1, h - 5, 0.04, OUT)
    p.box(e * 0.35, 0.1, 0.14, 0.2, 3, 3.9, roomPaint('#e0b25a'))
  }
  const at: Place = (a, b, off = 0) => p.at(a - w / 4, 0.12 + off, 5.4 + b)
  slab(k.s, [[-1.1, -0.45], [1.1, -0.45], [1.1, 0.45], [-1.1, 0.45]], 0.06, roomPaint('#fff3d6'), at)
  p.say(kind === 'club' ? 'TOO EARLY' : 'NOT YET', -w / 4, 5.4, kind === 'club' ? 0.24 : 0.3, 0.17, roomPaint('#b8302a'))
}
/** The piece of a counter that folds up, with its hinge at 0 and the rest of it towards -z. */
function hatch(faces: T.Material, lines: T.Material, look: Look) {
  const k = new Kit()
  k.box(0, (HATCH[0] - HATCH[1]) / 2, 2.28, HATCH[1] - HATCH[0], -0.26, 0, grain(roomPaint(look.top)))
  k.box(0, -0.14, 1.7, 0.16, -0.32, -0.26, roomPaint(look.metal))
  return new T.Group().add(...meshOf(k.s.arrays(), faces, lines, true))
}
function mop() {
  const g = new T.Group()
  const made = (color: string, shape: T.BufferGeometry) => g.add(new T.Mesh(shape, new T.MeshLambertMaterial({ color })))
  made('#c98a4b', new T.CylinderGeometry(0.05, 0.05, 4.6, 6).translate(0, 2.3, 0))
  made('#f1ead6', new T.CylinderGeometry(0.2, 0.62, 0.5, 9).translate(0, 0.2, 0))
  g.position.set(0.62, 0, -2.5)
  g.rotation.x = 0.28
  return g
}

const SEATS: Partial<Record<Fixture['kind'], string>> = { booth: 'A booth', low: 'A chair', high: 'A high stool', bench: 'A bench' }
type Guest = { person: Person; /** What to look for them under, once they have left. */ sort: string; at: Seat | null; kind: 'pour' | 'mop' | 'dance' | 'sit' | 'out'; x: number; z: number; face: number; said: number; talk: number; off: number }
type Aim = { x: number; y: number; z: number; mid: number; reach: number; in?: boolean; what: 'pour' | 'guest' | 'jukebox' | 'darts' | 'stool'; guest?: Guest; seat?: Seat }
export type BarNow = { /** In the scene. */ spot: Point; eyes: Eyes; /** The same in the feet of the bar. */ u: number; v: number; inside: boolean; /** Inside of another one: there is no telling who is in here. */ walled: boolean; seconds: number }
/** Who left a bar and may turn up in the next one, by what they do: nobody takes as long to draw as people. */
const between = new Map<string, Person[]>()
export type BarRoom = ReturnType<typeof openBar>
type Order = {
  id: number; kind: Bar; brand: Brand; s: Store
  /** What it has out on the pavement, and where on it the door is. */
  outside: Outside[]; door: number
  paper: string; sound: Sound; group: T.Group; live: T.Group; faces: T.Material; lines: T.Material; shadow: T.Material
  /** Called with what is solid of it, or with nothing while it is shut. */
  solid: (blocks: Bare[] | null) => void
}
export function openBar({ id, kind, brand, s: whole, outside, door, paper, sound, group, live, faces, lines, shadow, solid }: Order) {
  // a low ceiling, whatever the house is like
  const s = { ...whole, high: Math.min(whole.high, kind === 'club' ? 13 : 11.2) }
  const seed = seedOf(id)
  const roll = dice(seed + 101)
  const all = barroom({ ...s, d: s.d - BACK + 0.35 }, kind, seed)
  const menu = menuOf(kind, seed)
  const [bar, juke, board] = [all[0], all.find((f) => f.kind === 'jukebox'), all.find((f) => f.kind === 'darts')]
  let doing: Doing | null = null
  let [made, work, kit, ready]: [T.Mesh[], ReturnType<typeof draw> | null, Kit, boolean] = [[], null, new Kit(), false]
  let [look, crowd, said, t] = [0, 0, seed, roll() * 100]
  let tune = SHELF[kind][seed % SHELF[kind].length]
  let aim: Aim | null = null
  /** Where along the counter something stands, on either side of it. */
  let stands: [number[], number[]] = [[], []]
  const serving = startServing(live, sound)
  let sat: Seat | null = null
  /** Where whoever pours steps back to, once it is poured. */
  let stood: Point | null = null
  const stools: (Seat | TableSeat)[] = [...seatsOf(all).filter((q) => q.at === 'stool'), ...placesOf(all)]
  /** The table one sits at, if it is one. */
  const tabled = () => (sat && 'spot' in sat ? (sat as TableSeat) : null)
  let ways: Ways | null = null
  /** Whether something is on its way to a table. */
  let bringing = false
  const flap = bar.kind === 'island' ? hatch(faces, lines, LOOKS[kind][Math.floor(dice(seed + 77)() * LOOKS[kind].length)]) : null
  if (flap) { flap.position.set(bar.x + bar.w / 2 - 1.05, FLOOR + bar.h, bar.z + HATCH[1]); group.add(flap) }
  const guests: Guest[] = []
  /** Whoever is still to come, and from how far away. */
  let wanted: [from: number, () => Guest][] = []
  let wait = 0
  const lit = new Set<T.MeshLambertMaterial>()
  /** What of the next room is drawn already. */
  let pieces: T.Mesh[] = []
  const scrap = (m: T.Mesh) => { m.geometry.dispose(); m.removeFromParent() }
  /** How much higher the floor is than the middle of what moves: people are put on the land by the graphics card, and everything else isn't. */
  let rise = FLOOR

  // ---------- darts ----------
  const game = { left: 0, sum: 0 }
  const shapes = [new T.TorusGeometry(0.1, 0.02, 6, 20), new T.CylinderGeometry(0.018, 0.018, 0.42, 6).rotateX(Math.PI / 2).translate(0, 0, 0.21), new T.ConeGeometry(0.07, 0.16, 4).rotateX(-Math.PI / 2).translate(0, 0, 0.42)]
  const paints = ['#ffd84a', '#c7ccd1', '#ff5fa2'].map((color) => new T.MeshBasicMaterial({ color }))
  const mark = new T.Mesh(shapes[0], paints[0])
  mark.visible = false
  live.add(mark)
  const turn = board ? (-(board.face ?? 0) * Math.PI) / 180 : 0
  /** On the board, for a spot as wide as it is. */
  const onBoard = ([a, b]: Point, off: number) => { const [x, z] = turned(board!.x, board!.z, board!.face ?? 0, [a * DARTS.r, off]); return new T.Vector3(x, DARTS.high + b * DARTS.r + rise, z) }
  const thrown: T.Object3D[] = []
  const wipe = () => { game.left = 0; mark.visible = false; for (const d of thrown.splice(0)) d.removeFromParent() }

  // ---------- who is there ----------
  const clear = () => { serving.finish(); wanted = []; for (const m of lit) if (m.userData.own) m.color.copy(m.userData.own as T.Color); lit.clear(); for (const { person, sort, kind: what } of guests.splice(0)) {
    person.root.removeFromParent()
    const those = between.get(sort) ?? []
    if (what === 'mop' || those.length > 7) person.dispose()
    else between.set(sort, [...those, person])
  } }
  const tower: Bench['block'] = bar.kind === 'island' ? [bar.x, bar.z - 0.9, (bar.w - 7.5) / 2 + 0.4, 1.15] : undefined
  /** The piece of the counter somebody is at, and how far along it. */
  function bench(u: number, v: number, front = false): { bench: Bench; me: number; stands: number[] } {
    const isle = bar.kind === 'island'
    // whatever goes to a table is made in front of the taps, where the way out is
    if (front && isle) [u, v] = [Math.max(bar.x - bar.w / 2 + 3, Math.min(bar.x + bar.w / 2 - 3, u)), bar.z + bar.d / 2 + 2]
    const [a, b] = [u - bar.x, v - bar.z]
    const end = isle && Math.abs(a) - bar.w / 2 > Math.abs(b) - bar.d / 2
    const face = !isle ? bar.face ?? 0 : end ? (a > 0 ? 270 : 90) : b > 0 ? 0 : 180
    const [x, z] = !isle ? [bar.x, bar.z] : end ? [bar.x + Math.sign(a) * (bar.w / 2 - 1.05), bar.z] : [bar.x, bar.z + (b > 0 ? 1 : -1) * (bar.d / 2 - 1.05)]
    const long = !isle ? Math.max(bar.w, bar.d) : end ? bar.d - 4.2 : bar.w
    const behind = isle && !end && b < 0
    return {
      bench: {
        at: (p, q) => turned(x, z, face, [p, q]), turn: homeOf(face), high: FLOOR + bar.h, floor: FLOOR, rear: -1.05, front: 1.05, from: -long / 2 + 0.5, to: long / 2 - 0.5,
        // on the far side of a tower there is just room for whoever pours, and none to turn around
        stand: behind ? -1.7 : -1.9, shelf: behind ? undefined : { v: end ? -1.75 : -3, high: FLOOR + (isle ? 4.49 : 4.7) }, taps: end ? [] : tapsAlong(long), block: tower,
      },
      me: turned(0, 0, -face, [u - x, v - z])[0], stands: end ? [] : stands[behind ? 1 : 0],
    }
  }
  const homeOf = (face: number) => Math.PI - (face * Math.PI) / 180
  function guest(what: Guest['kind'], at: Seat | null, [x, z]: Point, face: number, n: number): Guest {
    const habit: Habit | undefined = what === 'pour' ? { does: 'polish', wears: 'apron', color: brand.band } : (what === 'sit' || what === 'out') && n % 3 ? { does: 'sip', color: ['#e0a83e', '#d2405c', '#fff3d6'][(n % 5) % 3] } : undefined
    const sort = [paper, habit?.does, habit?.color].join()
    const person = (what !== 'mop' && between.get(sort)?.shift()) || buildPerson(paper, (((seed * 7 + n * 31) % 89) + 1) / 91, undefined, habit)
    person.root.traverse((m) => {
      if (!(m instanceof T.Mesh)) return
      // the house has its shadow on everybody in it already
      m.castShadow = (m.userData.casts ??= m.castShadow) && what === 'out'
      // the rest of them stand in the light of the room: see litRoom in land.ts
      if (what === 'out') for (const c of [m.material].flat()) if (c instanceof T.MeshLambertMaterial) lit.add(c)
    })
    person.root.rotation.y = homeOf(face)
    live.add(person.root)
    return { person, sort, at, kind: what, x, z, face, said: (seed + n) % 7, talk: 0, off: (n * 1.7) % 6.28 }
  }
  /** Where whoever pours can be: along the counter, on the side of the bottles. */
  const post = (k: number): Point => (bar.kind === 'island' ? [bar.x + k * (bar.w / 2 - 3.4), bar.z + 1.6] : turned(bar.x, bar.z, bar.face ?? 0, [k * (Math.max(bar.w, bar.d) / 2 - 1.6), -2.5]))
  function people() {
    clear()
    if (doing === 'shut') return
    if (doing === 'mopping') return void wanted.push([SEEN, () => { const g = guest('mop', null, [s.door.u, -4], 0, 3); g.person.root.add(mop()); return g }])
    wanted.push([SEEN, () => guest('pour', null, post(0), bar.face ?? 0, 1)])
    const mixed = <X>(q: X[]) => q.map((o) => ({ o, k: roll() })).sort((a, b) => a.k - b.k).map(({ o }) => o)
    const seats = mixed(seatsOf(all))
    const others = seats.filter((q) => q.at !== 'floor' && q.at !== 'stage')
    // nobody sits down next to a stranger as long as there is another stool
    const chosen: Seat[] = []
    const many = Math.max(1, Math.round(crowd * Math.min(kind === 'club' ? 6 : 11, others.length * 0.7)))
    for (const gap of [3.2, 0]) for (const q of others) if (chosen.length < many && !chosen.includes(q) && !chosen.some((c) => Math.hypot(c.x - q.x, c.z - q.z) < gap)) chosen.push(q)
    if (kind === 'club') chosen.push(...seats.filter((q) => q.at === 'floor').slice(0, Math.round(crowd * 6)), ...seats.filter((q) => q.at === 'stage').map((q) => ({ ...q, y: 1.5 })))
    chosen.forEach((q, i) => wanted.push([SEEN, () => guest(q.at === 'floor' || q.at === 'stage' ? 'dance' : 'sit', q, [q.x, q.z], q.face, i + 5)]))
    // and some have gone outside, to be able to hear each other
    const spots = outside.flatMap((a): [Point, face: number, high: number][] => (a.kind === 'barrel' ? [[[a.u + 1.9, a.v + 0.4], 80, 0], [[a.u - 1.8, a.v + 0.8], 285, 0]] : a.kind === 'bench' ? [[[a.u - 1.6, a.v - 1.95], 0, 1.6], [[a.u + 2, a.v + 1.95], 180, 1.6]] : a.kind === 'rope' ? [[[a.u + 1.9, a.v - 1.6], 270, 0]] : []))
    mixed(spots).slice(0, Math.round((kind === 'garden' ? 6 : 3) * Math.max(0.25, crowd))).forEach(([[a, b], face, y], i) => {
      const x = a + s.door.u - door
      wanted.unshift([STREET, () => guest('out', y ? { x, z: b, y, face, at: 'bench' } : null, [x, b], face, i + 40)])
    })
  }

  // ---------- a new hour ----------
  function change(next: Doing) {
    doing = next
    // what was there stays until all of the next one is
    for (const m of pieces) scrap(m)
    ;[pieces, kit, ready, work] = [[], new Kit(), false, null]
    wipe()
    if (next === 'shut') { shutters(kit, s.door, kind, brand); cut(); finish(null) } else work = draw(kit, s, kind, all, seed, next === 'mopping', (stands = [[], []]))
    people()
  }
  /** Makes a mesh of what is drawn by now. Only the first piece has a shadow, the one with the walls: nothing in a house adds to that. */
  function cut() {
    const next = meshOf(kit.s.arrays(), faces, lines, true) as T.Mesh[]
    next[0].customDepthMaterial = shadow
    next[0].castShadow = !pieces.length
    for (const m of next) { m.frustumCulled = false; m.visible = !made.length }
    group.add(...next)
    pieces.push(...next)
    kit.s = new Solid()
  }
  function finish(blocks: Bare[] | null) {
    for (const m of made) scrap(m)
    ;[made, pieces] = [pieces, []]
    for (const m of made) m.visible = true
    solid(blocks)
    ready = true
  }
  function move(g: Guest, u: number, v: number, seconds: number, beat: number) {
    const { person: p, kind: what, at } = g
    g.talk = Math.max(0, g.talk - seconds)
    const near = (to: number, now: number) => Math.atan2(Math.sin(to - now), Math.cos(to - now))
    const facing = (to: number) => { p.root.rotation.y += near(to, p.root.rotation.y) * Math.min(1, seconds * 4) }
    const [home, toMe] = [homeOf(g.face), Math.atan2(g.x - u, g.z - v)]
    const close = Math.hypot(u - g.x, v - g.z) < 9
    let y = what === 'out' ? 0 : FLOOR
    const pace_ = what === 'pour' ? serving.walk(seconds) : null
    if (pace_ !== null) {
      // busy with somebody's drink
      ;[g.x, g.z] = [p.root.position.x, p.root.position.z]
      p.stride(seconds, pace_, true)
      p.root.position.y = FLOOR - low(g.x, g.z)
      return serving.tick()
    }
    if (what === 'pour' || what === 'mop') {
      // to and fro, with time to stand about
      const want: Point = what === 'mop' ? [s.door.u + Math.sin(t * 0.21) * 1.6, -5 + Math.sin(t * 0.5) * 2.4] : sat && stood ? stood : close ? stood ?? [g.x, g.z] : post(Math.max(-1, Math.min(1, Math.sin(t * 0.23 + seed) * 1.6)))
      const [nx, nz] = what === 'pour' ? past([g.x, g.z], want, tower) : want
      const [dx, dz] = [nx - g.x, nz - g.z]
      const d = Math.hypot(dx, dz)
      const pace = Math.min(d * 2, what === 'pour' ? (sat && !close ? 6 : 2.6) : 1.4)
      if (d > 0.05) { g.x += (dx / d) * pace * seconds; g.z += (dz / d) * pace * seconds }
      p.stride(seconds, pace > 0.3 ? pace : 0, true)
      facing(close ? toMe : pace > 0.6 ? Math.atan2(-dx, -dz) : home)
      if (what === 'mop') p.hold(-0.5 + Math.sin(t * 3) * 0.16)
    } else if (what === 'dance') {
      p.stride(seconds, 1.6, true)
      y += Math.abs(Math.sin(beat * Math.PI + g.off * 0.2)) * 0.32 + (at?.y ?? 0)
      p.root.rotation.y = home + Math.sin(beat * 0.5 * Math.PI + g.off) * 0.5
    } else if (at?.y) {
      p.stride(seconds, 0, true)
      p.sit()
      y += at.y - SEAT
      if (at.at === 'stool' || at.at === 'high') facing(home + Math.sin(t * 0.3 + g.off) * 0.3 + (g.talk && close ? near(toMe, home) * 0.7 : 0))
    } else { p.stride(seconds, 0, true); facing(g.talk && close ? toMe : home) }
    // now and then somebody has something to say to somebody
    if (g.talk || (what !== 'mop' && what !== 'dance' && Math.sin(t * 0.37 + g.off * 5) > 0.82)) p.talk(true)
    p.root.position.set(g.x, y - low(g.x, g.z), g.z)
  }
  const aims = (): Aim[] => {
    const out: Aim[] = guests.map((g) => ({ x: g.x, y: 0, z: g.z, mid: g.at?.y ? g.at.y + 2.6 : 4.4, reach: g.kind === 'pour' ? 11 : 7.5, what: g.kind === 'pour' ? 'pour' : 'guest', guest: g }))
    if (doing !== 'open') return out
    if (juke) out.push({ x: juke.x, y: 0, z: juke.z, mid: 3.6, reach: 8, what: 'jukebox' })
    if (!sat) for (const q of stools) if (!guests.some((g) => g.at === q)) out.push({ x: q.x, y: 0, z: q.z, mid: q.y + 0.1, reach: 7, what: 'stool', seat: q, in: true })
    if (board) out.push({ x: board.x, y: 0, z: board.z, mid: DARTS.high + FLOOR, reach: 12, what: 'darts' })
    return out
  }
  /** Whoever stands behind the counter. */
  const pours = () => guests.find((g) => g.kind === 'pour')
  let [mu, mv] = [0, 0]
  let at_: Point = [0, 0]
  /** How high the land is there: the house stands level on it, and the graphics card lifts people by what is under their own feet. */
  const low = (x: number, z: number) => lift(...turned(at_[0], at_[1], s.turn, [x, z]))
  const broke = (price: number) => { sound.tock(0.4); note(`That is $${price}, and you have $${purse().cash}`, 'coin') }
  return {
    /** What is heard of it from there, if anything. */
    tick({ spot, eyes, u, v, inside, walled, seconds }: BarNow): { near: number; open: number; tune: number; crowd: number } | null {
      t += seconds
      at_ = spot
      if (!inside) sat = null, serving.finish()
      // whoever sits is where their stool is, not where they walked up to it
      if (sat) [u, v] = [sat.x, sat.z]
      ;[mu, mv] = [u, v]
      const far = Math.hypot(Math.max(0, Math.abs(u) - s.w / 2), Math.max(0, v, -s.d - v))
      // the clock is looked at now and then, and nothing changes around somebody who is in there, unless they woke up in it
      if ((look -= seconds) < 0) {
        look = 1
        const [next, full] = [doingAt(kind, seed, hourHere()), crowdAt(kind, seed, hourHere())]
        if (next !== doing && (!inside || !doing)) { crowd = full; change(next) } else if (!inside && far > 60 && Math.abs(full - crowd) > 0.3) { crowd = full; people() }
      }
      if (work) for (const from = performance.now(); performance.now() - from < 2; ) {
        const { done, value } = work.next()
        if (done || value || kit.s.size > PIECE) cut()
        if (done) { work = null; break }
        if (value || !kit.s.size) break
      } else if (pieces.length && !ready) finish(kit.blocks as Bare[])
      // one after the other, and never two in a row
      else if (ready && !walled && wanted.length && far < wanted[0][0] && (wait = (wait + 1) % 10) === 0) guests.push(wanted.shift()![1]())
      rise = FLOOR - live.position.y
      // lamps are warmer than the night
      const { dark } = daylight()
      for (const m of lit) { const own = (m.userData.own ??= m.color.clone()) as T.Color; m.color.setRGB(own.r * (1 + 2.9 * dark), own.g * (1 + 2.1 * dark), own.b * (1 + 1.3 * dark), T.LinearSRGBColorSpace) }
      const beat = (t * TUNES[tune].bpm) / 60
      for (const g of guests) if ((g.person.root.visible = !walled && far < (g.kind === 'out' ? 170 : SEEN + 25))) move(g, u, v, seconds, beat)

      aim = null
      if (ready && eyes.afoot && far < 14) aim = lookedAt(eyes, aims().filter((a) => inside || a.guest?.kind === 'out').map((a) => { const [x, z] = turned(...spot, s.turn, [a.x, a.z]); return { ...a, x, z } }), 11, () => true, sat ? 0.95 : 0.86)
      // whoever sits at the bar is looked after, wherever they look
      if (sat && !aim && doing === 'open') {
        const g = pours()
        if (g) aim = { x: g.x, y: 0, z: g.z, mid: 4.4, reach: 14, what: 'pour', guest: g }
      }
      if (board && thrown.length + game.left) {
        const [a, b] = turned(0, 0, -(board.face ?? 0), [u - board.x, v - board.z])
        if (!inside || b > 15 || Math.abs(a) > 6) wipe()
      }
      if (flap) {
        const g = pours()
        flap.visible = doing !== 'shut'
        const through = !!g && Math.hypot(g.x - flap.position.x, g.z - flap.position.z + 1.25) < 3.4
        flap.rotation.x += ((through ? 1.75 : 0) - flap.rotation.x) * (1 - Math.exp(-9 * seconds))
      }
      // once it stands there, there is something to say about it
      if (bringing && !serving.busy()) {
        bringing = false
        const g = pours()
        if (g && tabled()) { g.talk = 2.4; sound.mumble(false); note(`“${BROUGHT[said++ % BROUGHT.length]}”`, 'drink') }
      }
      if ((mark.visible = game.left > 0)) { mark.position.copy(onBoard(wander(t, seed, tipsy()), 0.16)); mark.rotation.y = turn }
      if (doing !== 'open') return null
      // muffled from outside, and it opens up on the way through the door
      const near = inside ? 1 : Math.max(0, 1 - far / 95) ** 1.6 * 0.75
      const open = inside ? 1 : Math.max(0, 1 - Math.hypot(u - s.door.u, Math.max(0, v)) / 26) * 0.55
      return near > 0.01 ? { tune, near, open, crowd } : null
    },
    aimed: () => !!aim || !!serving.busy() || !!serving.near(mu, mv),
    /** Where one sits, in the feet of the bar, and up again. */
    seat: () => sat,
    rise() { sat = null },
    /** What stands on the counter for whoever is there, and takes it. */
    ready: () => (aim && aim.what !== 'pour' && aim.what !== 'stool' ? null : serving.near(mu, mv)),
    take: serving.take,
    /** The list of what they pour: see till.ts. */
    list(): Row[] {
      return menu.map((d) => {
        const { cash } = purse()
        return {
          key: d.name, name: d.name, price: `$${d.price}`, each: d.price, most: 1, shot: `d:${d.color}:${d.glass}`, no: cash < d.price ? `$${d.price - cash} short` : '',
          say: ['Nothing in it that you would notice.', 'Not for whoever drives.', 'Strong. The room will lean a little.'][d.kick],
          buy() {
            const who = pours()
            if (!who || !pay(d.price)) return null
            sound.coin()
            note(`${d.name}  -$${d.price}`, 'coin')
            const place = tabled()
            const at = bench(mu, mv, !!place)
            if (place) {
              const me = Math.max(at.bench.from, Math.min(at.bench.to, at.me))
              const path = wayTo((ways ??= waysIn({ w: s.w, d: s.d - BACK + 0.35 }, blocks(all))), at.bench.at(me, -2.5), place)
              bringing = !!path
              serving.order(glassFor(d), who.person, at.bench, me, at.stands, path ? { path, spot: place.spot, high: FLOOR + place.high } : undefined)
              return { leave: true }
            }
            stood = at.bench.at(at.me, at.bench.shelf ? -2.5 : at.bench.stand)
            serving.order(glassFor(d), who.person, at.bench, at.me, at.stands)
            return { leave: true }
          },
        }
      })
    },
    hint(): { say: string; hint: string } | null {
      const [made_, waits] = [serving.busy(), this.ready()]
      if (made_) return { say: made_.name, hint: 'On its way. E to have it now' }
      if (waits) return { say: waits.name, hint: 'E to pick it up' }
      if (!aim) return null
      if (aim.what === 'stool') return { say: SEATS[aim.seat!.at] ?? 'A stool', hint: aim.seat!.at === 'stool' ? 'E to sit down' : 'E to sit down. They bring it to you' }
      if (aim.what === 'pour') return { say: brand.name, hint: tabled() ? 'E to order' : 'E to see what there is' }
      if (aim.what === 'jukebox') return { say: TUNES[tune].name, hint: 'E for another song, $1' }
      if (aim.what === 'darts') return game.left ? { say: game.left < 3 ? `${game.sum} so far` : 'Three darts', hint: 'E to throw. The hand has its own ideas' } : { say: 'Darts', hint: 'E for three darts' }
      return { say: { mop: 'Somebody with a mop', dance: 'Somebody who knows this one', sit: 'A regular', out: 'Somebody who came out for some air', pour: '' }[aim.guest!.kind], hint: 'E to say something' }
    },
    key(code: string): boolean {
      if (code !== 'KeyE') return false
      if (serving.busy()) return serving.finish(), true
      if (!aim) return false
      if (aim.what === 'stool') {
        sat = aim.seat!
        if (tabled()) return (stood = null), sound.click(), true
        // whoever pours comes over, from the other end if need be
        const { bench: b, me } = bench(sat.x, sat.z)
        stood = b.at(me, b.stand)
        return sound.click(), true
      }
      if (aim.what === 'jukebox') {
        if (!pay(1)) return broke(1), true
        sound.coin()
        tune = SHELF[kind][(SHELF[kind].indexOf(tune) + 1) % SHELF[kind].length]
        note(`${TUNES[tune].name}  -$1`, 'coin')
        return true
      }
      if (aim.what === 'darts') {
        if (!game.left) { wipe(); Object.assign(game, { left: 3, sum: 0 }); sound.click(); return true }
        const at = wander(t, seed, tipsy())
        const hit = worth(at)
        const dart = new T.Group().add(new T.Mesh(shapes[1], paints[1]), new T.Mesh(shapes[2], paints[2]))
        dart.position.copy(onBoard(at, 0.05))
        dart.rotation.set(-0.12, turn, 0, 'YXZ')
        thrown.push(dart)
        live.add(dart)
        sound.tock(hit.points ? 0.8 : 0.3)
        game.sum += hit.points
        note(--game.left ? hit.say : `${game.sum} with three darts. ${verdict(game.sum)}`, 'darts')
        if (!game.left) { feat('darts', game.sum, true); if (game.sum >= 60) sound.chime(game.sum >= 100) }
        return true
      }
      const g = aim.guest!
      g.talk = 4
      sound.mumble(false)
      if (g.kind !== 'pour') return speak(g.kind === 'mop' ? 'Somebody with a mop' : 'A regular', [LINES[g.kind][g.said++ % LINES[g.kind].length]]), true
      openTill({
        name: brand.name, band: brand.band, ink: brand.ink, says: LINES.pour[said++ % LINES.pour.length], rows: () => this.list(),
        here: () => doing === 'open' && !!pours() && (!!sat || Math.hypot(g.x - mu, g.z - mv) < 14),
        tick: (what) => (what === 'no' ? sound.tock(0.4) : sound.click()),
      })
      return true
    },
    dispose() {
      work = null
      serving.dispose()
      clear()
      for (const m of [...made, ...pieces]) scrap(m)
      flap?.traverse((m) => { if (m instanceof T.Mesh || m instanceof T.LineSegments) m.geometry.dispose() })
      wipe()
      for (const m of [...shapes, ...paints]) m.dispose()
    },
  }
}
