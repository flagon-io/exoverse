/**
 * Bowling: how ten frames are counted, what a game pays, how a hall is laid out, and what a ball does to ten pins. All of it without a
 * screen. The counting and the pay are in internal/story/bowling.go as well, since the server looks at every ball before it pays.
 *
 * Feet of a lane: x across it, to the right of whoever throws, y down the lane from the foul line. Seconds.
 */
import type { Point } from '../home/plan'
import { dice } from '../base/rough'
import type { Fixture, Store } from '../things/stores'

// ---------- counting ----------
export const [PINS, FRAMES] = [10, 10]
export type Frame = { rolls: number[]; /** With everything up to here in it. Not known while a strike or a spare waits for the balls after it. */ total: number | null; over: boolean }
/** Where a frame begins among the balls, for as many frames as were begun. Null if somebody knocked over pins that weren't there. */
function begun(rolls: readonly number[]): number[] | null {
  if (rolls.some((n) => !Number.isInteger(n) || n < 0 || n > PINS)) return null
  const at: number[] = []
  let i = 0
  while (i < rolls.length && at.length < FRAMES - 1) {
    at.push(i)
    if (rolls[i] === PINS) i++
    else if ((rolls[i] ?? 0) + (rolls[i + 1] ?? 0) > PINS) return null
    else i += 2
  }
  if (i >= rolls.length) return at
  at.push(i)
  // the last one has a third ball, for whoever cleared the lane in it
  const [a, b, c, more] = rolls.slice(i)
  if (more !== undefined || (a < PINS && a + (b ?? 0) > PINS) || (a === PINS && b < PINS && b + (c ?? 0) > PINS)) return null
  if (c !== undefined && a + b < PINS) return null
  return at
}
/** All ten frames, however many balls there have been. Null if that can't be. */
export function framesOf(rolls: readonly number[]): Frame[] | null {
  const at = begun(rolls)
  if (!at) return null
  let sum: number | null = 0
  return Array.from({ length: FRAMES }, (_, n): Frame => {
    const i = at[n]
    if (i === undefined) return { rolls: [], total: null, over: false }
    const last = n === FRAMES - 1
    const [a, b] = [rolls[i], rolls[i + 1]]
    const cleared = a === PINS || (b !== undefined && a + b === PINS)
    const mine = last ? rolls.slice(i) : a === PINS ? [a] : rolls.slice(i, i + 2)
    const over = last ? mine.length === (cleared ? 3 : 2) : a === PINS || mine.length === 2
    const counts = rolls.slice(i, i + (cleared ? 3 : 2))
    sum = sum === null || !over || counts.length < (cleared ? 3 : 2) ? null : sum + counts.reduce((p, q) => p + q, 0)
    return { rolls: mine, total: sum, over }
  })
}
/** What a game that is over came to, or null for one that isn't. */
export function totalOf(rolls: readonly number[]): number | null {
  const all = framesOf(rolls)
  return all?.[FRAMES - 1].over ? all[FRAMES - 1].total : null
}
/** What the next ball is thrown at: which frame it is, and how many pins it finds. */
export function nextOf(rolls: readonly number[]): { frame: number; ball: number; pins: number } | null {
  const all = framesOf(rolls)
  const n = all?.findIndex((f) => !f.over) ?? -1
  if (n < 0) return null
  const own = all![n].rolls
  let pins: number = PINS
  for (const k of own) pins = pins === k ? PINS : pins - k
  return { frame: n, ball: own.length, pins }
}
/** How a ball is written down: X for all ten, / for the rest, - for nothing. */
export function markOf(own: readonly number[], i: number): string {
  let [pins, fresh]: [number, boolean] = [PINS, true]
  for (let k = 0; k < i; k++) (fresh = pins === own[k]) ? (pins = PINS) : (pins -= own[k])
  return own[i] === pins ? (fresh ? 'X' : '/') : own[i] ? String(own[i]) : '-'
}

/** What a game costs, and how many of one day are paid for. After that one plays for the honor. */
export const [GAME, PAID] = [6, 5]
/** What a game pays, by what it came to. */
export const paysFor = (total: number) => Math.floor(total / 10) + (total >= 100 ? 5 : 0) + (total >= 150 ? 10 : 0) + (total >= 200 ? 25 : 0) + (total === 300 ? 200 : 0)

// ---------- the hall ----------
/** Half as wide as a lane, how wide a gutter is, and from one lane to the next. */
export const [HALF, GUTTER, PITCH] = [1.75, 0.78, 5.8]
/** From the head pin to the last row, and how far behind that the floor ends. */
export const [ROW, EDGE] = [Math.sqrt(3) / 2, 3.5]
/** Behind the pins: where they fall to, and what sets them up again. Then what is walked on before the line. */
const [PIT, RUN, FRONT] = [3.2, 13, 15]
export type Hall = { /** Middle of each lane, in the feet of the shop. */ lanes: number[]; /** Where the foul line is, and how long a lane is from there to the head pin. */ foul: number; long: number; /** Where the approach begins. */ run: number; /** Between each two lanes: where the balls come back. */ racks: Point[]; all: Fixture[] }
/** What fits into a room, or null where it doesn't fit: then it is a shop with a lot of shoes. d: how deep it is inside. */
export function hallOf(s: Pick<Store, 'w' | 'd' | 'door'>): Hall | null {
  const long = Math.min(60, Math.round((s.d - PIT - EDGE - RUN - FRONT) * 2) / 2)
  const many = Math.min(12, Math.floor((s.w - 1.6) / PITCH))
  if (long < 22 || many < 2) return null
  const lanes = Array.from({ length: many }, (_, i) => (i - (many - 1) / 2) * PITCH)
  const foul = -(s.d - PIT - EDGE - long)
  const run = foul + RUN
  const racks = lanes.slice(0, -1).flatMap((x, i): Point[] => (i % 2 ? [] : [[x + PITCH / 2, foul + RUN - 4]]))
  // the counter is on the side of the door where there is more room, and the tables along the rest of it
  const side = s.door.u > 0 ? -1 : 1
  const w = Math.min(9, s.w * 0.34)
  const till = side * Math.min(Math.abs(s.door.u + side * (s.door.w / 2 + 4 + w / 2)), s.w / 2 - w / 2 - 1.6)
  const all: Fixture[] = [{ kind: 'till', x: till, z: -6.4, w, d: 2, h: 3 }]
  // no more than whoever plays could sit at
  const wide = Math.min(s.w / 2 - 3, (many * PITCH) / 2 + 9)
  for (let x = -wide + 0.4; x < wide; x += 8.5) for (let n = 0, z = run + 5.5; n < 3 && z < -4.5; n++, z += 8) if (Math.abs(x - s.door.u) > s.door.w / 2 + 2.6 && (z < -15.5 || Math.abs(x - till) > w / 2 + 3)) all.push({ kind: 'table', x, z, w: 3, d: 3, h: 2.5 })
  return { lanes, foul, long, run, racks, all }
}

// ---------- the ball and the pins ----------
/** Round, and heavy; a pin where it is thickest and at its head, how high it is, and where a ball finds it. */
export const [BALL, BELLY, HEAD, TALL] = [0.354, 0.198, 0.1, 1.25]
const [HEAVY, LIGHT, PULL] = [14, 3.4, 32.2]
/** How far a pin leans before it can't come back. */
const LEAN = 0.17
/** How fast a ball goes, from the softest to the hardest throw, and how far to the side all of the spin takes it. */
const [SLOW, FAST, HOOK] = [15, 30, 1.9]
/** A moment of the simulation: the same on every computer, however many pictures it draws. */
export const TICK = 1 / 240

export type Ball = { x: number; y: number; vx: number; vy: number; spin: number; /** Which gutter it is in, if any. */ gutter: -1 | 0 | 1; /** Fell off the end. */ gone: boolean; /** How far it has turned. */ rolled: number }
/** tx, ty: which way it leans, and how much, in radians. wx, wy: how fast that changes. */
export type Pin = { n: number; x: number; y: number; vx: number; vy: number; tx: number; ty: number; wx: number; wy: number; /** Not on the lane any more: in the pit, or taken away. */ gone: boolean }
export type Alley = { long: number; ball: Ball | null; pins: Pin[]; time: number; /** Seconds since anything touched a pin or fell, and since the ball met the first one. */ quiet: number; since: number; /** What was heard in the last moment: how hard, from 0 to 1. */ knock: number }

/** The ten spots, in feet from the head pin. */
export const SPOTS: Point[] = [0, 1, 2, 3].flatMap((row) => Array.from({ length: row + 1 }, (_, i): Point => [i - row / 2, row * ROW]))
/** Pins on their spots. up: which of them, or all. */
export const rack = (long: number, up: readonly number[] = SPOTS.map((_, i) => i)): Pin[] => up.map((n) => ({ n, x: SPOTS[n][0], y: long + SPOTS[n][1], vx: 0, vy: 0, tx: 0, ty: 0, wx: 0, wy: 0, gone: false }))
export const alley = (long: number, up?: readonly number[]): Alley => ({ long, ball: null, pins: rack(long, up), time: 0, quiet: 0, since: -1, knock: 0 })
/** x: where on the line it is let go. turn: which way, in radians to the right. power: from 0 to 1. spin: from -1 to the left to 1. */
export type Throw = { x: number; turn: number; power: number; spin: number }
export function send(a: Alley, { x, turn, power, spin }: Throw) {
  const v = SLOW + (FAST - SLOW) * Math.max(0, Math.min(1, power))
  a.ball = { x: Math.max(-HALF + BALL, Math.min(HALF - BALL, x)), y: 0, vx: Math.sin(turn) * v, vy: Math.cos(turn) * v, spin: Math.max(-1, Math.min(1, spin)), gutter: 0, gone: false, rolled: 0 }
  Object.assign(a, { time: 0, quiet: 0, since: -1 })
}
export const leans = (p: Pin) => Math.hypot(p.tx, p.ty)
export const stands = (p: Pin) => !p.gone && leans(p) < LEAN
export const standing = (a: Alley) => a.pins.filter(stands).map((p) => p.n)

/** The closest two spots of two pins as seen from above, and how far up each of them that is, from 0 to 1. */
function meet(p: Pin, q: Pin): [s: number, t: number] {
  const [a, b] = [leans(p), leans(q)]
  if (a < 0.05 && b < 0.05) return [0, 0]
  // looking at five spots of each is plenty for something as long as a hand
  let [best, s, t] = [Infinity, 0, 0]
  const at = (o: Pin, tilt: number, k: number): Point => { const far = tilt > 0.001 ? (TALL * k * Math.sin(tilt)) / tilt : 0; return [o.x + o.tx * far, o.y + o.ty * far] }
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
    const [u, v] = [at(p, a, i / 4), at(q, b, j / 4)]
    // one that lies is not touched by the head of one that stands
    const high = Math.abs(Math.cos(a) * i - Math.cos(b) * j) * (TALL / 4)
    const far = Math.hypot(u[0] - v[0], u[1] - v[1]) + Math.max(0, high - 0.28) * 3
    if (far < best - 1e-9) [best, s, t] = [far, i / 4, j / 4]
  }
  return [s, t]
}
const thick = (k: number) => (k < 0.45 ? BELLY : BELLY + ((HEAD - BELLY) * (k - 0.45)) / 0.55)
/** A push, somewhere up a pin: it goes off, and leans that way. */
function push(p: Pin, x: number, y: number) {
  p.vx += x; p.vy += y
  p.wx += x * 1.9; p.wy += y * 1.9
}

const idle = (p: Pin) => p.vx === 0 && p.vy === 0 && p.wx === 0 && p.wy === 0
/** One moment. */
export function step(a: Alley) {
  a.time += TICK
  a.knock = 0
  a.quiet += TICK
  if (a.since >= 0) a.since += TICK
  const { ball: b, long } = a
  const end = long + SPOTS[9][1] + 1.2
  if (b && !b.gone) {
    const way = b.y / long
    // oil first, and nothing for it to hold on to. Then it remembers how it was thrown
    if (!b.gutter && way < 1) { const dry = Math.max(0, way - 0.55) / 0.45; b.vx += b.spin * HOOK * 2 * (b.vy / (long * 0.45)) ** 2 * (0.06 + dry * 1.3) * TICK }
    b.x += b.vx * TICK
    b.y += b.vy * TICK
    b.rolled += (b.vy * TICK) / BALL
    if (!b.gutter && Math.abs(b.x) > HALF) b.gutter = b.x > 0 ? 1 : -1
    if (b.gutter) { b.x += (b.gutter * (HALF + GUTTER / 2) - b.x) * Math.min(1, TICK * 14); b.vx = 0 }
    if (b.y > end + BALL) b.gone = true
    a.quiet = 0
  }
  for (const p of a.pins) {
    if (p.gone) continue
    const lean = leans(p)
    if (b && !b.gone && !b.gutter && Math.abs(p.y - b.y) < 1.8) {
      // where it leans to, up to as high as the ball is
      const far = lean > 0.001 ? Math.sin(lean) / lean : 0
      const up = Math.min(TALL, (BALL * 1.2) / Math.max(0.2, Math.cos(lean)))
      const [px, py] = [p.x + p.tx * far * up * 0.5, p.y + p.ty * far * up * 0.5]
      const [dx, dy] = [px - b.x, py - b.y]
      const d = Math.hypot(dx, dy)
      if (d < BALL + BELLY && d > 1e-6) {
        const [nx, ny] = [dx / d, dy / d]
        const into = (b.vx - p.vx) * nx + (b.vy - p.vy) * ny
        if (into > 0) {
          const j = (1.6 * into) / (1 / HEAVY + 1 / LIGHT)
          push(p, (j / LIGHT) * nx, (j / LIGHT) * ny)
          b.vx -= (j / HEAVY) * nx; b.vy -= (j / HEAVY) * ny
          a.knock = Math.max(a.knock, Math.min(1, into / 26))
          if (a.since < 0) a.since = 0
        }
        const out = BALL + BELLY - d
        p.x += nx * out; p.y += ny * out
      }
    }
  }
  for (let i = 0; i < a.pins.length; i++) for (let k = i + 1; k < a.pins.length; k++) {
    const [p, q] = [a.pins[i], a.pins[k]]
    if (p.gone || q.gone || (idle(p) && idle(q))) continue
    // as far as each of them reaches, the way it leans
    const reach = 2 * BELLY + TALL * (Math.sin(Math.min(1.57, leans(p))) + Math.sin(Math.min(1.57, leans(q))))
    if (Math.abs(p.x - q.x) > reach || Math.abs(p.y - q.y) > reach) continue
    const [s, t] = meet(p, q)
    const [lp, lq] = [leans(p), leans(q)]
    const [fp, fq] = [lp > 0.001 ? (TALL * s * Math.sin(lp)) / lp : 0, lq > 0.001 ? (TALL * t * Math.sin(lq)) / lq : 0]
    const [dx, dy] = [q.x + q.tx * fq - p.x - p.tx * fp, q.y + q.ty * fq - p.y - p.ty * fp]
    const d = Math.hypot(dx, dy)
    const near = thick(s) + thick(t)
    if (d >= near || d < 1e-6 || Math.abs(Math.cos(lp) * s - Math.cos(lq) * t) * TALL > 0.28) continue
    const [nx, ny] = [dx / d, dy / d]
    const into = (p.vx + p.wx * s * TALL * 0.4 - q.vx - q.wx * t * TALL * 0.4) * nx + (p.vy + p.wy * s * TALL * 0.4 - q.vy - q.wy * t * TALL * 0.4) * ny
    if (into > 0) {
      const j = (1.42 * into) / 2
      push(p, -j * nx, -j * ny)
      push(q, j * nx, j * ny)
      if (into > 1) a.knock = Math.max(a.knock, Math.min(1, into / 26))
    }
    const out = (near - d) / 2
    p.x -= nx * out; p.y -= ny * out; q.x += nx * out; q.y += ny * out
  }
  for (const p of a.pins) {
    if (p.gone) continue
    let lean = leans(p)
    const speed = Math.hypot(p.vx, p.vy)
    if (lean > 1e-4 || Math.hypot(p.wx, p.wy) > 1e-4) {
      // it falls the way it leans once it leans enough, and comes back if it doesn't
      if (lean > 1e-4) { const pull = ((1.5 * PULL) / TALL) * (lean > LEAN ? Math.sin(lean - LEAN * 0.6) : -Math.sin(LEAN) * Math.min(1, lean * 12)); p.wx += (p.tx / lean) * pull * TICK; p.wy += (p.ty / lean) * pull * TICK }
      const calm = 1 - (lean > LEAN ? 0.3 : 2.4) * TICK
      p.wx *= calm; p.wy *= calm
      p.tx += p.wx * TICK; p.ty += p.wy * TICK
      lean = leans(p)
      if (lean >= Math.PI / 2) { const k = Math.PI / 2 / lean; p.tx *= k; p.ty *= k; p.wx = p.wy = 0 }
      else if (lean < 0.004 && Math.hypot(p.wx, p.wy) < 0.06) p.tx = p.ty = p.wx = p.wy = 0
    }
    if (speed > 1e-4) {
      const slower = Math.max(0, 1 - ((lean > 1.2 ? 16 : 13) * TICK) / speed)
      p.vx *= slower; p.vy *= slower
      p.x += p.vx * TICK; p.y += p.vy * TICK
    }
    // boards on both sides of the pins, which send some of them back
    const side = HALF + GUTTER - 0.15
    if (Math.abs(p.x) > side) { p.x = Math.sign(p.x) * side; p.vx *= -0.35 }
    if (p.y > end + 0.3) p.gone = true
    if (speed > 0.25 || (lean > LEAN && lean < Math.PI / 2 - 0.01) || Math.hypot(p.wx, p.wy) > 0.35) a.quiet = 0
  }
}
/** Whether there is nothing left to happen. */
export const settled = (a: Alley) => !!a.ball?.gone && (a.quiet > 0.5 || a.since > 5)
/** All of it at once, for whoever nobody is looking at. How many fell. */
export function played(a: Alley): number {
  const before = a.pins.length
  for (let i = 0; i < 240 * 14 && !settled(a); i++) step(a)
  return before - standing(a).length
}
/** Those that still stand go back to their spots, and what lies about is gone. */
export const swept = (a: Alley) => void (a.pins = rack(a.long, standing(a)), a.ball = null)

/** How somebody throws who comes here on Thursdays: at the pocket, or at whatever is left, and about as good as they are. good: from 0 to 1. */
export function regular(a: Alley, good: number, seed: number): Throw {
  const roll = dice(seed)
  const off = () => (roll() + roll() - 1) * (1.15 - good)
  const up = standing(a)
  const spin = up.length === PINS ? 0.25 + good * 0.5 : 0
  const at = up.length === PINS ? 0.27 : SPOTS[up[0]][0]
  const x = up.length === PINS ? 0.55 : -at * 0.3
  return { x: x + off() * 0.3, turn: Math.atan2(at - spin * -0.95 * HOOK * 0.55 - x, a.long) + off() * 0.02, power: 0.45 + good * 0.3 + off() * 0.1, spin: -spin }
}
