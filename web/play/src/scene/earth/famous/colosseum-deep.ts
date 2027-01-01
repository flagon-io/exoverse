/**
 * What is under the arena: two floors of passages between brick walls, open to the sky where there is no floor over them, and as dark as they
 * ever were where there is. Eighty lifts came up from here, with whatever was going to be a surprise. One of them works again.
 */
import * as T from 'three'
import { CROSS, DECK, DEEP, FLOOR, HALF, LANES, LIFT, light, LOW, oval, piece, PIECES, RAMP, RIM, STORE, TUNNEL } from '@/rules/places/colosseum'
import type { Point } from '@/rules/home/plan'
import type { Kit } from '@/scene/earth/landmarks'
import { write } from '@/engine/paint/letters'
import { type Corner, type Mesh, roomPaint } from '@/engine/paint/solid'
import { type Coats, COATS } from './colosseum'
import { type Coat, dot, type Foot, type Hole, Mason } from './mason'

const { cos, sin, PI, sqrt, max, min, abs } = Math
const up = (p: Point, y: number): Corner => [p[0], y, p[1]]
const box4 = (x0: number, x1: number, z0: number, z1: number): Point[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
/** How far a line across reaches inside the last ring wall. */
const reach = (z: number) => { const [a] = oval(0, LOW.second); const [, b] = oval(PI / 2, LOW.second); return abs(z) < b ? a * sqrt(1 - (z / b) ** 2) : 0 }
const openNow = (x: number) => x <= DECK.from && x >= DECK.west

/** The walls between the cells in the middle: each had a lift, and a few hold what is left of one. */
const CELLS = [-92, -78, -64, -50, -23, -9, 5, 33, 47, 63.5, 77, 91]
/** The posts that eight people walked around to wind one up. */
export const CAPSTANS: Point[] = [[-70, 22], [-12, 22], [50, 22], [-56, -22], [2, -22], [84, -22]]
/** What there is to look at down there, where one stands to do it, and what one makes of it. */
export const FINDS: { at: Point; y: number; hint: string; says: string }[] = [
  { at: [222, 0], y: DEEP, hint: 'Look at the helmet', says: 'Size 9. The name on the inside has been crossed out. Four times.' },
  { at: [-160, 1], y: DEEP, hint: 'Look at the bench', says: 'Three in a row, scratched into the marble. It has been somebody’s turn for 1,900 years.' },
  { at: [2, -20], y: DEEP, hint: 'Look at the marks', says: '23 rounds, counted on the wall. Under it, smaller: “My sister said office work.”' },
]

/** whole: on the morning of the opening. There is a floor over all of it, the walls reach up to that, the passage to the school goes on to its stairs, and nobody has put up a sign or left anything behind. */
export function deep(k: Kit, { whole: new_ = false, coats, school = TUNNEL.x1 }: { whole?: boolean; coats?: Partial<Coats>; /** How far the passage to the school goes. */ school?: number } = {}) {
  const c = { ...COATS(), ...coats }
  const roofed = (x: number) => new_ || !openNow(x)
  const m = new Mason(k)
  const wood = c.wood
  const [lit, plank, ink] = [roomPaint('#ffd98a'), new T.Color('#e9d6ab'), new T.Color('#4a3a30')]
  // blocks of tuff below, brick over them, with a course between the two; what is narrow is plain, as no block would fit on it
  const blocks: Coat = { front: c.tuff, back: c.tuff, jamb: c.sill, ends: c.tuff }
  const bricks: Coat = { front: c.brick, back: c.brick, jamb: c.sill, ends: c.brick }
  const both = (f: Foot): Foot => [f[3], f[2], f[1], f[0]]
  const course = (f: Foot, y: number) => { m.band(f, y - 0.35, y + 0.35, 0.16, c.cap); m.band(both(f), y - 0.35, y + 0.35, 0.16, c.cap) }
  // ---------- the ground, the outer passage, and its gallery ----------
  const whole = Array.from({ length: PIECES }, (_, i) => piece(i, RIM))
  m.flat(whole, DEEP, c.floor)
  k.solid(whole, DEEP - 2, DEEP)
  /** Where one gets through the outer wall: down the steps, to the school, and to the store. */
  const through = (n: number): Hole | null => (n === 10 || n === 30 ? { half: 5.2, foot: HALF, spring: -5, up: 3.6 } : n === 0 ? { half: TUNNEL.half, foot: DEEP, spring: -15.5, up: 4 } : n === 20 ? { half: 4.4, foot: DEEP, spring: -15.5, up: 3.4 } : null)
  for (let n = 0; n < PIECES; n++) {
    const ring = (d0: number, d1: number): Foot => [piece(n, d0), piece(n + 1, d0), piece(n, d1), piece(n + 1, d1)]
    const mid = piece(n + 0.5, LOW.first)
    const dark = roofed(mid[0])
    // up to the foot of the arena's wall: a gap here, however narrow, shows the lawn outside
    const rim = ring(RIM - 3, RIM)
    m.wall(rim, DEEP, HALF, n === 0 || n === 20 ? through(n) : null, { back: c.tuff, jamb: c.sill })
    m.wall(rim, HALF, -0.02, n === 10 || n === 30 ? through(n) : null, { back: c.brick, jamb: c.sill })
    if (n === 10 || n === 30) m.flat([rim[0], rim[1], rim[3], rim[2]], HALF, c.floor)
    if (!dark) m.band(both(rim), -1.1, 0.02, 0.22, c.cap)
    const g = ring(RIM, LOW.outer)
    const q = [g[0], g[1], g[3], g[2]]
    m.flat(q, HALF, wood); m.flat(q, HALF - 0.9, c.beam, true); k.solid(q, HALF - 0.9, HALF)
    for (const f of [0.25, 0.75]) { const [a, b] = [piece(n + f, RIM), piece(n + f, LOW.outer)]; k.bar(up(a, HALF - 1.5), up(b, HALF - 1.5), 1, c.beam) }
    const cross = CROSS.some((o) => (o.pieces as readonly number[]).includes(n))
    const top = dark ? -1.1 : -2 - dot(n) * 3
    for (const [j, d0, d1] of [[0, LOW.outer, LOW.first], [1, LOW.inner, LOW.second]] as const) {
      const f = ring(d0, d1)
      m.wall(f, DEEP, HALF, (n + j) % 2 === 0 || n === 0 || n === 20 ? { half: 3.6, foot: DEEP, spring: -16.6, up: 3.4 } : null, blocks, { arc: 7 })
      m.wall(f, HALF, dark ? top : cross || (n + j) % 2 === 0 ? max(-2.6, top) : top - j * 0.8, cross ? { half: 3.6, foot: HALF, spring: -5.6, up: 2.6 } : (n + j) % 2 === 0 ? { half: 2.6, foot: HALF + 3.4, spring: -5.6, up: 2.2 } : null, { ...bricks, ...(dark ? { top: c.cap } : { cope: c.cap }) }, { arc: 6 })
    }
  }
  // ---------- the straight walls ----------
  LANES.forEach(([z0, z1], lane) => {
    for (const s of [1, -1]) {
      const far = reach(z1) + 2
      const cuts = [-far, far]
      for (const { x } of CROSS) if (abs(x) < far) cuts.push(x - 2.7, x + 2.7)
      cuts.sort((a, b) => a - b)
      cuts.slice(1).forEach((x1, e) => {
        const x0 = cuts[e]
        const bridge = x1 - x0 < 5.5
        const parts = max(1, Math.round((x1 - x0) / 13))
        for (let j = 0; j < parts; j++) {
          const [a, b] = [x0 + ((x1 - x0) * j) / parts, x0 + ((x1 - x0) * (j + 1)) / parts]
          const [near, away] = s > 0 ? [z1, z0] : [-z1, -z0]
          const f: Foot = s > 0 ? [[b, near], [a, near], [b, away], [a, away]] : [[a, near], [b, near], [a, away], [b, away]]
          const mid = (a + b) / 2
          const n = lane * 31 + e * 7 + j + (s > 0 ? 0 : 50)
          // the lift has a door of its own
          const open = s > 0 && lane === 1 && LIFT.x > a && LIFT.x <= b
          const door: Hole | null = open ? { at: min(0.75, max(0.25, (b - LIFT.x) / (b - a))), half: 2.7, foot: DEEP, spring: -15.4, up: 2.7 } : !bridge && b - a > 8 && (j + lane + (s > 0 ? 0 : 1)) % 2 === 0 ? { half: 2.5, foot: DEEP, spring: -15.8, up: 2.5 } : null
          const under = s > 0 && lane === 1 && mid > DECK.west && mid < DECK.from
          const top = bridge ? HALF - 0.9 : under ? FLOOR - 1 : roofed(b) ? -1.1 : -1.6 - dot(n) * 3.6
          const open_ = !roofed(b) && !bridge && !under
          m.wall(f, DEEP, -12, door, blocks, { arc: 6 })
          m.wall(f, -12, top, null, { ...bricks, ...(open_ ? { cope: c.cap } : { top: c.cap }) })
          if (top > -11) course(f, -12)
        }
      })
    }
  })
  // ---------- two bridges on the upper floor, and the steps down from them ----------
  CROSS.forEach(({ x, pieces }, n) => {
    const r = abs(oval((pieces[0] / PIECES) * PI * 2, LOW.outer)[1]) + 1.5
    for (let z = -r; z < r - 0.1; z += r / 5) { const q = box4(x - 2.5, x + 2.5, z, z + r / 5); m.flat(q, HALF + 0.03, wood); m.flat(q, HALF - 0.8, c.beam, true); k.solid(q, HALF - 0.9, HALF); for (const e of [-2.5, 2.5]) m.toward([x + e, z], [x + e, z + r / 5], HALF - 0.8, HALF + 0.03, c.beam, [e, 0]) }
    // steps go down on one side, where the passage is wide enough
    const s = n ? 1 : -1
    const [z0, z1] = [LANES[2][1] + 0.4, LANES[2][1] + 5.8]
    const on = x + s * 2.5
    m.stairs([[on, s * z0], [on + s * 15.5, s * z0], [on, s * z1], [on + s * 15.5, s * z1]], HALF, DEEP, 0.733, wood, c.beam, 1.2)
    for (const z of [z0, z1]) {
      k.bar([on, HALF + 3.2, s * z], [on + s * 15.5, DEEP + 3.2, s * z], 0.24, c.iron)
      for (const e of [0.02, 0.35, 0.68, 0.98]) k.bar([on + s * 15.5 * e, DEEP + 11 * (1 - e), s * z], [on + s * 15.5 * e, DEEP + 11 * (1 - e) + 3.2, s * z], 0.24, c.iron)
    }
    for (const side of [-1, 1]) m.rail([x + side * 2.4, -r], [x + side * 2.4, r], HALF, c.iron, side === s ? [[(s > 0 ? z0 : -z1) + r, (s > 0 ? z1 : -z0) + r]] : [])
  })
  // ---------- cells, and what stood in them ----------
  for (const s of [1, -1]) CELLS.forEach((x, n) => {
    if (abs(x) > reach(15) || (s < 0 && x > RAMP.x0 - 2 && x < RAMP.x1 + 2)) return
    const [z0, z1] = [LANES[0][1], LANES[1][0]]
    const f: Foot = s > 0 ? [[x + 0.8, z0], [x + 0.8, z1], [x - 0.8, z0], [x - 0.8, z1]] : [[x + 0.8, -z1], [x + 0.8, -z0], [x - 0.8, -z1], [x - 0.8, -z0]]
    m.wall(f, DEEP, -12, null, blocks)
    m.wall(f, -12, roofed(x) ? -1.1 : -4 - dot(n + s * 9) * 7, null, { ...bricks, ...(roofed(x) ? { top: c.cap } : { cope: c.cap }) })
    course(f, -12)
  })
  /** Four posts, bars, a floor somewhere between them, and what it hangs from. */
  const cage = (x: number, z: number, y: number | null, head = -1.6) => {
    const [w, d] = [6.4, 4.8]
    for (const u of [-1, 1]) for (const v of [-1, 1]) k.box(x + (u * w) / 2, z + (v * d) / 2, 0.55, 0.55, DEEP, head, c.beam, true)
    for (const h of [-15, -8.4, head]) if (h <= head) { for (const v of [-1, 1]) k.bar([x - w / 2, h, z + (v * d) / 2], [x + w / 2, h, z + (v * d) / 2], 0.45, c.beam); for (const u of [-1, 1]) k.bar([x + (u * w) / 2, h, z - d / 2], [x + (u * w) / 2, h, z + d / 2], 0.45, c.beam) }
    if (y === null) return
    const q = box4(x - w / 2 + 0.4, x + w / 2 - 0.4, z - d / 2 + 0.2, z + d / 2 - 0.2)
    k.s.prism(q, y - 0.5, y, wood, c.beam); k.solid(q, y - 0.5, y)
    for (const u of [-1, 1]) k.bar([x + u * 2.6, y, z], [x + u * 0.4, head, z], 0.14, c.bolt)
  }
  cage(-57, 11.75, -14); cage(-2, 11.75, DEEP + 0.6); cage(40, 11.75, -19, -7); cage(-57, -11.75, -8.5); cage(40, -11.75, -16); cage(-16, -11.75, null, -7)
  // ---------- the posts to wind them ----------
  const round = (x: number, z: number, r: number, n: number) => Array.from({ length: n }, (_, i): Point => [x + cos((i / n) * PI * 2) * r, z + sin((i / n) * PI * 2) * r])
  for (const [x, z] of CAPSTANS) {
    k.drum(x, z, 1.7, DEEP, DEEP + 0.7, c.pale, 12); k.drum(x, z, 0.62, DEEP + 0.7, HALF + 1.4, c.beam, 10); k.drum(x, z, 1.05, DEEP + 4.6, DEEP + 6.4, c.bolt, 12)
    k.solid(round(x, z, 0.9, 8), DEEP, HALF + 1.4)
    for (let i = 0; i < 4; i++) { const g = (i / 4) * PI + dot(x) * 2; k.bar([x - cos(g) * 4, DEEP + 3.4, z - sin(g) * 4], [x + cos(g) * 4, DEEP + 3.4, z + sin(g) * 4], 0.3, wood) }
    // the path that they have worn
    const q = round(x, z, 4.4, 20)
    k.s.line(...[...q, q[0]].map((p) => up(p, DEEP + 0.05)))
  }
  // ---------- the ramp, with cleats for whoever has claws ----------
  if (!new_) {
    const { x0, x1, z0, z1 } = RAMP
    m.stairs([[x0, z0], [x1, z0], [x0, z1], [x1, z1]], DEEP, FLOOR, 0.85, wood, c.beam, 1.6)
    for (const z of [z0 + 0.1, z1 - 0.1]) k.bar([x0, DEEP - 0.6, z], [x1, FLOOR - 0.8, z], 1.1, c.beam)
    for (const x of [92, 100, 107]) for (const z of [z0 + 0.4, z1 - 0.4]) k.box(x, z, 0.7, 0.7, DEEP, DEEP + ((x - x0) / (x1 - x0)) * 22 - 1, c.beam)
    // the wall that its upper end lies on
    m.toward([x1, z0], [x1, z1], DEEP, -1, c.brick, [-1, 0]); m.toward([x1 + 1.5, z0], [x1 + 1.5, z1], DEEP, -1, c.brick, [1, 0])
    for (const [z, s] of [[z0, -1], [z1, 1]]) m.toward([x1, z], [x1 + 1.5, z], DEEP, -1, c.brick, [0, s])
    k.solid(box4(x1, x1 + 1.5, z0, z1), DEEP, FLOOR - 1.4)
  }
  // ---------- beams under the floor that has been laid again ----------
  for (let x = new_ ? DECK.from + 4 - 19 * 9.5 : DECK.from + 4; x < 134; x += 9.5) {
    if (abs(x - LIFT.x) < 4.4 || (!new_ && x > 97 && x < RAMP.x1)) continue
    const r = abs(oval(Math.acos(min(1, abs(x) / oval(0, RIM)[0])), RIM)[1])
    k.bar([x, -1.7, -r], [x, -1.7, r], 1.1, c.beam)
  }
  // ---------- the passage to the school ----------
  {
    const [x1, half] = [school, TUNNEL.half]
    const a = oval(0, RIM)[0] - 0.6
    const n = Math.round((x1 - a) / 10)
    for (let j = 0; j < n; j++) {
      const [p, q] = [a + ((x1 - a) * j) / n, a + ((x1 - a) * (j + 1)) / n]
      for (const s of [-1, 1]) { m.toward([p, s * half], [q, s * half], DEEP, -15.5, c.tuff, [0, -s]); k.solid(box4(p, q, min(s * half, s * (half + 2)), max(s * half, s * (half + 2))), DEEP, -11) }
      m.floor(box4(p, q, -half, half), DEEP, c.floor)
      m.vault([[p, -half], [q, -half], [p, half], [q, half]], [-15.5, -15.5], 4, c.vault, 7)
      k.solid(box4(p, q, -half, half), -11.5, -10)
      if (j) k.s.line(...Array.from({ length: 8 }, (_, i): Corner => [p, -15.5 + sin((i / 7) * PI) * 4, -cos((i / 7) * PI) * half]))
    }
    if (!new_) m.wall([[x1 - 0.5, half], [x1 - 0.5, -half], [x1 + 1.5, half], [x1 + 1.5, -half]], DEEP, -11, null, { front: c.tuff, jamb: c.sill })
  }
  // ---------- the store ----------
  {
    const { x0, half } = STORE
    const x1 = oval(PI, RIM)[0]
    const top = -10.6
    m.floor(box4(x0, x1 + 0.42, -half, half), DEEP, c.floor)
    m.flat(box4(x0, x1 + 0.42, -half, half), top, c.vault, true); k.solid(box4(x0, x1, -half, half), top, top + 1.5)
    for (const s of [-1, 1]) {
      m.toward([x0, s * half], [x1 + 0.6, s * half], DEEP, top, c.brick, [0, -s]); k.solid(box4(x0, x1, min(s * half, s * (half + 2)), max(s * half, s * (half + 2))), DEEP, top)
      m.toward([x1 - 1.2, s * half], [x1 - 1.2, s * 4.4], DEEP, top, c.brick, [-1, 0]); k.solid(box4(x1, x1 + 2, min(s * half, s * 4.4), max(s * half, s * 4.4)), DEEP, top)
      // two lamps that somebody has left on
      if (!new_) k.box(-150, s * (half - 0.4), 0.9, 0.5, -14, -12.8, lit), k.bar([-150, -12.8, s * (half - 0.4)], [-150, top, s * (half - 0.4)], 0.1, c.iron)
    }
    m.toward([x0, -half], [x0, half], DEEP, top, c.brick, [1, 0]); k.solid(box4(x0 - 2, x0, -half, half), DEEP, top)
    for (let x = x0 + 5; x < x1; x += 7) k.bar([x, top - 0.6, -half], [x, top - 0.6, half], 1, c.beam)
    // crates, for whatever had to be fed
    const crate = (x: number, z: number, w: number, y: number, h: number, turn: number) => { k.box(x, z, w, w, y, y + h, wood, true, turn); for (const e of [0.12, 0.88]) k.box(x, z, w + 0.16, w + 0.16, y + h * e - 0.2, y + h * e + 0.2, c.beam, false, turn) }
    crate(-166, -8, 4.4, DEEP, 4.2, 0); crate(-161, -8.6, 3.6, DEEP, 3.4, -9); crate(-165.6, -8, 3.2, DEEP + 4.2, 3, 20); crate(-167, 7.6, 4.6, DEEP, 4.4, 0); crate(-156, 8.6, 3.2, DEEP, 3, 14)
    if (!new_) write(k.s, 'NOT LIONS', 0.5, ink, (u, v) => [-166 + u, DEEP + 2.1 + v, -8 + 2.24], 0.6)
    if (!new_) write(k.s, 'LIONS', 0.8, ink, (u, v) => [-167 - u, DEEP + 2.2 + v, 7.6 - 2.34], 0.6)
  }
  if (new_) return
  // ---------- signs: on boards, by whoever looks after the place ----------
  const sign = ([x, y, z]: Corner, turn: number, lines: string[], high = 0.42) => {
    const [ca, sa] = [cos((turn * PI) / 180), sin((turn * PI) / 180)]
    const p = (u: number, v: number, o = 0.09): Corner => [x + u * ca + o * sa, y + v, z - u * sa + o * ca]
    const [w, h] = [max(...lines.map((l) => l.length)) * high * 0.47 + 0.5, lines.length * high * 1.7 + 0.35]
    k.quad(p(-w, -h / 2), p(w, -h / 2), p(w, h / 2), p(-w, h / 2), plank, true)
    k.quad(p(w, -h / 2, 0), p(-w, -h / 2, 0), p(-w, h / 2, 0), p(w, h / 2, 0), c.beam)
    lines.forEach((l, i) => write(k.s, l, high, ink, (u, v) => p(u, v + ((lines.length - 1) / 2 - i) * high * 1.7, 0.13), 0.5))
  }
  sign([LIFT.x + 7.5, -16.4, LANES[1][1]], 0, ['LIFT', '8 PEOPLE OR 1 BEAR', 'NOT BOTH'])
  sign([oval(0, RIM)[0] - 0.4, -10.2, 0], -90, ['TO THE SCHOOL', 'NO LIGHT. NO REFUNDS'], 0.36)
  sign([oval(PI, RIM)[0] + 0.4, -10.4, 0], 90, ['STORE'], 0.6)
  for (const [x, z] of [[62, LANES[1][1] + 0.25], [92, LANES[1][1] + 0.25], [104, -LANES[1][1] - 0.25]]) { k.box(x, z, 0.7, 0.5, -13.6, -12.5, lit); k.bar([x, -12.5, z], [x, -1.2, z], 0.1, c.iron) }
  // ---------- what one finds ----------
  { // at the end of the passage: a helmet that nobody has come back for
    const [x, z] = [FINDS[0].at[0] + 2.4, 0]
    k.box(x, z, 2.2, 2.6, DEEP, DEEP + 2.4, c.pale, true)
    k.drum(x, z, 0.78, DEEP + 2.4, DEEP + 3.3, c.bolt, 12, 0.7); k.drum(x, z, 1.3, DEEP + 2.75, DEEP + 2.9, c.bolt, 14); k.cone(x, z, 0.7, DEEP + 3.3, DEEP + 3.9, c.bolt, 12)
    k.box(x, z, 1.5, 0.14, DEEP + 3.5, DEEP + 4.5, new T.Color('#b8452f'))
  }
  { // in the store: a bench with a game scratched into it
    const [x, z] = [FINDS[1].at[0] + 3, FINDS[1].at[1]]
    k.box(x, z, 2.2, 5, DEEP, DEEP + 1.7, c.pale, true)
    for (let i = 0; i <= 3; i++) { const o = -0.75 + i * 0.5; k.s.line([x + o, DEEP + 1.73, z - 0.75], [x + o, DEEP + 1.73, z + 0.75]); k.s.line([x - 0.75, DEEP + 1.73, z + o], [x + 0.75, DEEP + 1.73, z + o]) }
    for (const [u, v, dark] of [[-0.5, 0, 1], [0, 0, 1], [0.5, -0.5, 0], [0, 0.5, 0]]) k.drum(x + u, z + v, 0.17, DEEP + 1.7, DEEP + 1.82, dark ? ink : plank, 8)
  }
  // by a post: strokes, one for each time around
  for (let i = 0; i < 23; i++) {
    const [u, v, z] = [FINDS[2].at[0] - 2.4 + (i % 12) * 0.42, i < 12 ? -17 : -17.9, -LANES[1][1] - 0.05]
    k.bar([u, v, z], i % 5 === 4 ? [u - 1.8, v + 0.55, z] : [u, v + 0.65, z], 0.06, c.pale)
  }
}

/** How much light gets to each face, as its material wants it: some sky, and sun or none. */
export function dim({ points }: Pick<Mesh, 'points'>, by: (x: number, y: number, z: number) => [number, number] = light, /** Both halves of a four-cornered face get the same: a wall in steps, instead of one in wedges. */ whole = false): Float32Array {
  const out = new Float32Array((points.length / 3) * 2)
  const same = (a: number, b: number) => points[a] === points[b] && points[a + 1] === points[b + 1] && points[a + 2] === points[b + 2]
  for (let i = 0, o = 0; i < points.length; i += 9, o += 6) {
    // the two are drawn right after each other, and share the line between them
    if (whole && i + 18 <= points.length && [0, 3, 6].filter((a) => [9, 12, 15].some((b) => same(i + a, i + b))).length === 2) {
      let [x, y, z] = [0, 0, 0]
      for (let j = i; j < i + 18; j += 3) { x += points[j] / 6; y += points[j + 1] / 6; z += points[j + 2] / 6 }
      const l = by(x, y, z)
      for (let j = 0; j < 12; j++) out[o + j] = l[j % 2]
      i += 9; o += 6
      continue
    }
    const [sky, sun] = by((points[i] + points[i + 3] + points[i + 6]) / 3, (points[i + 1] + points[i + 4] + points[i + 7]) / 3, (points[i + 2] + points[i + 5] + points[i + 8]) / 3)
    for (let j = 0; j < 6; j += 2) { out[o + j] = sky; out[o + j + 1] = sun }
  }
  return out
}
