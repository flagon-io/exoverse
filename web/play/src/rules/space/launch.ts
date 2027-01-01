/**
 * Somebody else's rocket: where everything on the launch site stands, and how the flight goes, second by second. Rules only, no screen. Feet,
 * in the frame of the landmark: the rocket stands at the middle, x to its right, z to the front, which is where one comes from. What it
 * looks like is in game/places/launch/.
 */
import type { Point } from '../home/plan'
import { RADIUS } from '../base/ball'
import { rect } from '../home/house'
import { room, type Room, walls } from '../places/sites'
import type { Bare } from '../play/walk'

const { min, max, sin, cos, PI, floor, exp, acos, asin, hypot } = Math
const clamp = (v: number, a = 0, b = 1) => max(a, min(b, v))
export const ease = (k: number) => { const v = clamp(k); return v * v * (3 - 2 * v) }

// ---------- the ground ----------
/** The pavement, and the hill of concrete that the rocket stands on. */
export const [FLAT, TOP] = [1, 24]
/** The hill, and the ramp up to it. */
export const HILL = { x0: -104, x1: 104, z0: -104, z1: 104, ramp: 250, half: 34 }
/** The road from the stand to the crew's building, over land and water, always as high. */
export const ROAD = { from: 560, to: 6800, half: 13 }
/** Where one stands to watch: across the water. */
export const STAND = { x0: -90, x1: 90, z0: 6790, z1: 6930 }
/** Where the other rocket goes up: the one with nobody in it. */
export const FREIGHT = { x: -2300, z: -260 }
/** The building of the crew, and around it a yard. */
export const YARD = { x0: -130, x1: 130, z0: 250, z1: 640 }

// ---------- the rocket and its tower ----------
/** Heights over the ground, from the bells to the very top. r: how thick it is there. */
export const ROCKET = { bells: 24, foot: 32, one: 168, two: 258, neck: 274, lander: 306, capsule: 328, nose: 348, top: 366, r: 15, slim: 10 }
/** The floor of the cabin, the grating in front of it, and the top of the tower. */
export const HIGH = 312
export const TOWER = { x0: -66, x1: -30, z0: -18, z1: 18, top: 452, deck: 32 }
/** The cage: its middle, how wide it is, and its two floors. */
export const LIFT = { x: -48, z: 24, half: 4.6, low: TOP + 0.4, high: HIGH, takes: 27 }
/** The arm, and the white room at its end. */
export const ARM = { x0: -30, x1: -21, z0: 0, z1: 6 }
export const WHITE = { x0: -21, x1: -9.4, z0: -2, z1: 8 }

// ---------- the crew's building ----------
const F = FLAT + 0.1
export const HOUSE = { x0: -48, x1: 48, z0: 438, z1: 522, high: 17 }
export const ROOMS: Room[] = [
  room('front door', [-5, 5], [518, 522], F, 9, [['n', -5, 5, 9], ['s', -5, 5, 9]], 1),
  room('lobby', [-22, 24], [490, 518], F, 13, [['s', -5, 5, 9], ['n', -16, -10, 8.4]]),
  room('staff door', [-16, -10], [486, 490], F, 8.4, [['n', -16, -10, 8.4], ['s', -16, -10, 8.4]], 1),
  room('corridor', [-44, 44], [472, 486], F, 11, [['s', -16, -10, 8.4], ['w', 476, 482, 8.4], ['n', -36, -30, 8.4]]),
  room('side door', [-48, -44], [476, 482], F, 8.4, [['w', 476, 482, 8.4], ['e', 476, 482, 8.4]], 1),
  room('suit door', [-36, -30], [468, 472], F, 8.4, [['n', -36, -30, 8.4], ['s', -36, -30, 8.4]], 1),
  room('suits', [-44, 2], [442, 468], F, 13, [['s', -36, -30, 8.4], ['n', -14, -6, 9]]),
  room('way out', [-14, -6], [438, 442], F, 9, [['n', -14, -6, 9], ['s', -14, -6, 9]], 1),
]
/** Doors that somebody has to open, and which steps open them: any one of those will do. */
export const DOORS = [
  { id: 'staff', x: -13, z: 488, w: 6, d: 0.5, high: 8.4, by: ['pad:badge', 'pad:carry', 'pad:ask'] },
  { id: 'side', x: -46, z: 479, w: 0.5, d: 6, high: 8.4, by: ['pad:badge', 'pad:carry', 'pad:ask'] },
  { id: 'pad', x: -10, z: 440, w: 8, d: 0.5, high: 9, by: ['pad:suit'] },
] as const
/** The rail with the suits, from left to right, and the mirror next to it: whoever stands before it sees themselves as far behind it. */
export const RAIL = { z: 446.5, x: [-41, -37.6, -34.2, -30.8, -27.4] }
export const MIRROR = { x: 2, z: 455, half: 2.6, high: 8 }

/** Everything that one bumps into or stands on, as far as it doesn't move. */
export function solids(): Bare[] {
  const all: Bare[] = []
  const slab = (x0: number, x1: number, z0: number, z1: number, low: number, high: number) => void all.push({ kind: 'wall', outline: rect(x0, z0, x1 - x0, z1 - z0), low, high })
  // what is paved
  slab(YARD.x0, YARD.x1, YARD.z0, YARD.z1, -2, FLAT)
  slab(-ROAD.half, ROAD.half, ROAD.from, ROAD.to, -2, FLAT)
  slab(STAND.x0, STAND.x1, STAND.z0, STAND.z1, -2, FLAT)
  slab(HILL.x0 - 40, HILL.x1 + 40, HILL.z0 - 40, YARD.z0, -2, FLAT)
  // the hill with its trench, and the ramp
  slab(HILL.x0, HILL.x1, 16, HILL.z1, -2, TOP)
  slab(HILL.x0, HILL.x1, HILL.z0, -16, -2, TOP)
  slab(HILL.x0, -20, -16, 16, -2, TOP)
  slab(-20, 24, -16, 16, TOP - 3, TOP)
  for (const s of ramp()) slab(-HILL.half, HILL.half, s.z0, s.z1, -2, s.y)
  // the tower: its legs, the walls of the shaft at the foot, and the decks that one gets to
  for (const x of [TOWER.x0, TOWER.x1 - 2]) for (const z of [TOWER.z0, TOWER.z1 - 2]) slab(x, x + 2, z, z + 2, TOP, TOWER.top)
  slab(TOWER.x0, TOWER.x1, TOWER.z0, TOWER.z1, HIGH - 1, HIGH)
  const h = HIGH
  const rail = (x0: number, x1: number, z0: number, z1: number) => slab(x0, x1, z0, z1, h, h + 3.6)
  rail(TOWER.x0, TOWER.x1, TOWER.z0, TOWER.z0 + 0.4)
  rail(TOWER.x0, TOWER.x0 + 0.4, TOWER.z0, TOWER.z1)
  rail(TOWER.x0, LIFT.x - LIFT.half, TOWER.z1 - 0.4, TOWER.z1)
  rail(LIFT.x + LIFT.half, TOWER.x1, TOWER.z1 - 0.4, TOWER.z1)
  rail(TOWER.x1 - 0.4, TOWER.x1, TOWER.z0, ARM.z0)
  rail(TOWER.x1 - 0.4, TOWER.x1, ARM.z1, TOWER.z1)
  slab(ARM.x0, ARM.x1, ARM.z0, ARM.z1, h - 1, h)
  rail(ARM.x0, ARM.x1, ARM.z0, ARM.z0 + 0.3)
  rail(ARM.x0, ARM.x1, ARM.z1 - 0.3, ARM.z1)
  slab(WHITE.x0, WHITE.x1, WHITE.z0, WHITE.z1, h - 1, h)
  for (const [z0, z1] of [[WHITE.z0, WHITE.z0 + 0.4], [WHITE.z1 - 0.4, WHITE.z1]]) slab(WHITE.x0, WHITE.x1, z0, z1, h, h + 9)
  for (const x of [WHITE.x0, WHITE.x1 - 0.4]) { slab(x, x + 0.4, WHITE.z0, 0.4, h, h + 9); slab(x, x + 0.4, 5.6, WHITE.z1, h, h + 9) }
  // the skin of the rocket at the hatch, which one gets through sitting down
  slab(WHITE.x1, WHITE.x1 + 1, WHITE.z0, WHITE.z1, h, h + 9)
  // the building
  for (const r of ROOMS) all.push(...walls(r))
  slab(HOUSE.x0, HOUSE.x1, HOUSE.z0, HOUSE.z1, HOUSE.high, HOUSE.high + 1)
  return all
}
/** The ramp, in steps that nobody notices. */
export const ramp = (): { z0: number; z1: number; y: number }[] => { const n = 32; const long = HILL.ramp - HILL.z1; return Array.from({ length: n }, (_, i) => ({ z0: HILL.z1 + (i * long) / n, z1: HILL.z1 + ((i + 1) * long) / n, y: TOP - ((TOP - FLAT) * (i + 0.5)) / n })) }
/** How high the made ground is there, or null where there is only the land. */
export function floorAt(x: number, z: number): number | null {
  if (x > HILL.x0 && x < HILL.x1 && z > HILL.z0 && z < HILL.z1) return TOP
  if (Math.abs(x) < HILL.half && z >= HILL.z1 && z < HILL.ramp) return TOP - ((TOP - FLAT) * (z - HILL.z1)) / (HILL.ramp - HILL.z1)
  const on = (r: { x0: number; x1: number; z0: number; z1: number }) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1
  return on(YARD) || on(STAND) || (Math.abs(x) < ROAD.half && z >= ROAD.from && z <= ROAD.to) || on({ x0: HILL.x0 - 40, x1: HILL.x1 + 40, z0: HILL.z0 - 40, z1: YARD.z0 }) ? FLAT : null
}

// ---------- what moves on the ground ----------
/** The crew's bus: one end of its way, the other one, and how long it takes. */
export const BUS = { x: 0, far: 6740, near: 580, takes: 64, w: 8.6, d: 27 }
/** How far something has come that starts and stops gently, from 0 to 1, after a part of its time. */
export function along(k: number, soft = 0.12) {
  const v = clamp(k)
  const whole = 1 - soft
  return v < soft ? (v * v) / (2 * soft * whole) : v > 1 - soft ? 1 - ((1 - v) * (1 - v)) / (2 * soft * whole) : (v - soft / 2) / whole
}
export const busAt = (t: number, back = false) => { const k = along(t / BUS.takes); return BUS.far + (BUS.near - BUS.far) * (back ? 1 - k : k) }
export const liftAt = (t: number, down = false) => { const k = along(t / LIFT.takes, 0.16); return LIFT.low + (LIFT.high - LIFT.low) * (down ? 1 - k : k) }

/** Sound, in feet a second. */
export const SOUND = 1116
export const late = (feet: number) => feet / SOUND

/**
 * The other rocket, which carries oranges and has nobody in it. It goes up by the clock on the wall, so that everybody who is there sees the
 * same one: seconds since its engines were lit, below zero before that. Whoever comes for the first time gets one of their own.
 */
export const EVERY = 600
export const freightAt = (clock: number) => { const t = ((clock % EVERY) + EVERY) % EVERY; return t > EVERY - 60 ? t - EVERY : t }
/** From coming out of the door to its engines. */
export const HOLD = 24
/** How high it is that many seconds after its engines were lit, and how far it leans over. It holds on for three seconds. */
export const freightHigh = (t: number) => { const s = max(0, t - 3); return 3.2 * s * s + 0.09 * s * s * s }
export const freightLean = (t: number) => ease((t - 14) / 60) * 0.9
/** From when to when it can be seen at all. */
export const GONE = 95

// ---------- the flight ----------
/** The cabin has the frame of the site: the window and the hatch are on its left. Its floor is at 0. */
export const CABIN = { r: 7.6, high: 9.4 }
export const WINDOW = { x: -6.61, y: 4.6, z: -2.49, r: 2.1 }
/** The eyes of whoever sits next to the crate. */
export const SEAT = { x: -3.4, y: 4.45, z: 1.2 }
export const SWITCH = { x: 4.6, y: 6.2, z: -3.5 }

export type Phase =
  /** One has sat down, and the arm swings away. They ask around. Then it is one's own turn. */
  | 'poll' | 'ask' | 'count'
  /** The first stage, its light, and falling until the next one is lit. */
  | 'one' | 'light1' | 'drop1' | 'two' | 'light2' | 'drop2' | 'three'
  /** Quiet: one floats, sees the switch and the window, and after a while everybody sits down again. */
  | 'float' | 'sit' | 'cruise' | 'brake' | 'turn'
  /** From here on the ground is the real one: see voyage.ts. */
  | 'down' | 'dust' | 'landed'
export type Flight = {
  phase: Phase
  /** Seconds in this phase, and of the flight since the engines were lit. */
  t: number; clock: number
  /** Feet over the sea, feet a second, and how far around the earth, in feet. */
  high: number; speed: number; range: number
  /** How far the nose is from straight up, in radians. */
  lean: number
  /** How heavy one is: 1 is as at home. */
  g: number
  /** The way to the moon, from 0 to 1. */
  way: number
  /** Whether it is the short one, for whoever has been there. */
  short: boolean
  /** Whether the switch was looked at, and for how long the window. */
  switched: boolean; looked: number
  /** When in the quiet the pencil flipped it, because nobody else did. */
  nudged: number | null
  /** How many stages are gone. */
  dropped: 0 | 1 | 2
  /** Steps of the story that are done and that nobody has told yet. On the short one there are none. */
  owed: RideStep[]
}
export type RideStep = 'ride:go' | 'ride:stage' | 'ride:switch' | 'ride:window'
/** Nothing waits forever. Whoever presses the button is quicker than the crew, who do it themselves in the end. */
export const LONG: Record<Exclude<Phase, 'landed'>, number> = { poll: 25, ask: 10, count: 10, one: 66, light1: 10, drop1: 5, two: 38, light2: 9.5, drop2: 4.5, three: 15, float: 75, sit: 7, cruise: 52, brake: 16, turn: 9, down: 44, dust: 8 }
/** A minute, with the window. */
export const SHORT: Record<Exclude<Phase, 'landed'>, number> = { poll: 1.5, ask: 1.2, count: 4, one: 20, light1: 1.2, drop1: 1.5, two: 5, light2: 1.2, drop2: 1.5, three: 3, float: 0.1, sit: 1, cruise: 12, brake: 5, turn: 4, down: 22, dust: 4 }
const NEXT: Record<Phase, Phase> = { poll: 'ask', ask: 'count', count: 'one', one: 'light1', light1: 'drop1', drop1: 'two', two: 'light2', light2: 'drop2', drop2: 'three', three: 'float', float: 'sit', sit: 'cruise', cruise: 'brake', brake: 'turn', turn: 'down', down: 'dust', dust: 'landed', landed: 'landed' }
/** For how long it lasts at most, or nothing once it stands. */
export const lasts = (f: Pick<Flight, 'phase' | 'short'>) => (f.phase === 'landed' ? null : (f.short ? SHORT : LONG)[f.phase])
/** When the pencil gets to the switch, unless somebody has flipped it by then. */
export const NUDGE = 27
/** For how long one can stay in the seat once it stands. Then one is on one's way out. */
export const stays = (f: Pick<Flight, 'short'>) => (f.short ? 3.5 : 10)
export const boarding = (short = false): Flight => ({ phase: 'poll', t: 0, clock: 0, high: HIGH, speed: 0, range: 0, lean: 0, g: 1, way: 0, short, switched: false, looked: 0, nudged: null, dropped: 0, owed: [] })
/** What comes of pressing the one button there is. early: somebody clears their throat. */
export function pressed(f: Flight): 'go' | 'stage' | 'early' | null {
  if (f.phase === 'ask') return 'go'
  if (f.phase === 'light1' || f.phase === 'light2') return 'stage'
  return f.phase === 'one' || f.phase === 'two' ? 'early' : null
}
/** Whether the engines are lit, and how hard they push, from 0 to 1. */
export function push(f: Pick<Flight, 'phase' | 't' | 'short'>): number {
  const long = lasts(f) ?? 0
  if (f.phase === 'count') return ease((f.t - (long - 3)) / 1.6)
  if (f.phase === 'one' || f.phase === 'two') return 1
  if (f.phase === 'light1' || f.phase === 'light2') return 1 - ease(f.t / 0.8)
  if (f.phase === 'three') return min(ease(f.t / 0.5), ease((long - f.t) / 0.4)) * 0.6
  if (f.phase === 'brake') return ease(f.t / 0.8) * 0.5
  if (f.phase === 'down') return 0.3 + 0.25 * ease((f.t / long - 0.6) / 0.3)
  return 0
}
/** How hard it shakes, from 0 to 1: most where the air is thick and one is fast, and not at all where there is none. */
export function shakes(f: Pick<Flight, 'phase' | 't' | 'short' | 'high'>): number {
  const air = exp(-max(0, f.high - HIGH) / 42_000)
  const p = push(f)
  if (f.phase === 'count') return p * 0.75
  if (f.phase === 'one' || f.phase === 'light1') return p * (0.16 + 0.84 * air * (0.62 + 0.38 * sin(min(1, f.high / 40_000) * PI)))
  return p * (f.phase === 'down' ? 0.1 : 0.14)
}
/** What the way up is like: feet a second gained every second. It leaves slowly, and gets lighter and lighter. */
const gain = (k: number, short: boolean) => (short ? 26 + 520 * k : 7 + 92 * k)
/** Goes on with it. pressing: whether somebody has just pressed the button. Says what has just begun, if anything. */
export function fly(f: Flight, seconds: number, pressing = false): Phase | null {
  const was = f.phase
  const does = pressing ? pressed(f) : null
  const long = lasts(f)
  f.t += seconds
  if (f.phase !== 'poll' && f.phase !== 'ask' && f.phase !== 'landed' && !(f.phase === 'count' && f.t < (long ?? 0) - 3)) f.clock += seconds
  // the numbers, first
  const k = long ? clamp(f.t / long) : 0
  const p = push(f)
  let g = 1
  if (f.phase === 'one') { const a = gain(k, f.short); f.speed += a * seconds; f.high += f.speed * seconds; g = 1 + a / 32; f.lean = f.short ? ease(k) * 0.9 : ease((f.clock - 3 - 13) / 60) * 0.95 }
  else if (['light1', 'drop1', 'light2', 'drop2'].includes(f.phase)) { f.high += f.speed * seconds; g = p * 2 }
  else if (f.phase === 'two') { const a = f.short ? 900 : 46 + 60 * k; f.speed += a * seconds; f.high += f.speed * seconds; g = 1.3 + 0.9 * k; f.lean = 0.95 + 0.5 * ease(k) }
  else if (f.phase === 'three') { f.high *= exp((f.short ? 1.4 : 0.16) * p * seconds); g = 0.1 + p * 1.5 }
  else if (f.phase === 'float' || f.phase === 'sit') { f.high += (FAR - f.high) * (1 - exp(-seconds * (f.phase === 'sit' && f.short ? 0.9 : 0.09))) ; g = 0 }
  else if (f.phase === 'cruise') { f.way = ease(k); g = 0 }
  else if (f.phase === 'brake') { f.way = 1; g = p * 0.5 }
  else if (f.phase === 'turn') g = 0.1
  else if (f.phase === 'down' || f.phase === 'dust' || f.phase === 'landed') g = 0.17
  if (f.phase === 'one' || f.phase === 'two' || f.phase === 'three' || f.phase.startsWith('light') || f.phase.startsWith('drop')) f.range += f.speed * Math.tan(min(1.2, f.lean)) * seconds * 0.5
  f.g += (g - f.g) * (1 - exp(-6 * seconds))
  // and then what comes next
  if (does === 'go' || does === 'stage') f.phase = NEXT[f.phase]
  else if (f.phase === 'float') {
    if (!f.short && !f.switched && f.t >= NUDGE) flip(f), (f.nudged = f.t)
    if (f.t >= long! || (f.switched && f.looked >= LOOK)) f.phase = 'sit'
  }
  else if (long !== null && f.t >= long) f.phase = NEXT[f.phase]
  if (f.phase === was) return null
  f.t = 0
  if (f.phase === 'drop1') f.dropped = 1
  if (f.phase === 'drop2') f.dropped = 2
  // whoever did it, it is done
  if (was === 'ask') owe(f, 'ride:go')
  if (f.phase === 'drop1' || f.phase === 'drop2') owe(f, 'ride:stage')
  if (was === 'float') owe(f, 'ride:window')
  return f.phase
}
const owe = (f: Flight, step: RideStep) => void (f.short || f.owed.push(step))
const flip = (f: Flight) => { f.switched = true; owe(f, 'ride:switch') }
export type Aim = 'button' | 'switch' | 'window' | null
/** The same with somebody in the seat, who may do whatever they like, or nothing. Says what has begun, and what came of pressing. */
export function sat(f: Flight, seconds: number, presses: number, aim: Aim): { now: Phase | null; does: 'go' | 'stage' | 'early' | 'switch' | null } {
  let does: ReturnType<typeof sat>['does'] = null
  if (presses > 0) {
    if (f.phase === 'float' && aim === 'switch' && !f.switched) flip(f), (does = 'switch')
    else does = pressed(f)
  }
  if (f.phase === 'float' && f.switched && aim === 'window') f.looked += seconds
  return { now: fly(f, seconds, does === 'go' || does === 'stage'), does }
}

// ---------- from outside ----------
/** A few moments of it are seen from outside. Nothing is asked of anybody in one, and the flight goes on underneath as it always does. */
export type View = /** Low, in front of the hill, as the engines light. */ 'pad' | /** From where one stood to watch. */ 'water' | /** The first stage falls back. */ 'stage' | /** The ship, and all of the earth. */ 'earth' | /** The legs, over the moon. */ 'legs'
type Cut = { view: View; parts: [phase: Phase, from: number, till: number][] }
export const CUTS: Cut[] = [
  { view: 'pad', parts: [['count', 6.7, 10], ['one', 0, 1.2]] },
  { view: 'water', parts: [['one', 1.2, 9.4]] },
  { view: 'stage', parts: [['drop1', 0, 5]] },
  { view: 'earth', parts: [['float', 0, 6.2]] },
  { view: 'legs', parts: [['down', 6.8, 11.8]] },
]
/** Whoever has been there sees it leave, and that is all. */
const BRIEFLY: Cut[] = [{ view: 'pad', parts: [['count', 0.8, 4], ['one', 0, 2.6]] }]
/** Which of them it is at that moment, for how long already, and for how long in all. */
export function outside(f: Pick<Flight, 'phase' | 't' | 'short'>): { view: View; t: number; takes: number } | null {
  for (const { view, parts } of f.short ? BRIEFLY : CUTS) {
    let before = 0
    let now: number | null = null
    for (const [phase, from, till] of parts) { if (f.phase === phase && f.t >= from && f.t < till) now = before + f.t - from; before += till - from }
    if (now !== null) return { view, t: now, takes: before }
  }
  return null
}
/** How far up it is that many seconds after it was let go. */
export function rose(t: number, short = false) { const s = max(0, t); const long = (short ? SHORT : LONG).one; const [a, b] = [gain(0, short), gain(1, short) - gain(0, short)]; return (a * s * s) / 2 + (b * s * s * s) / (6 * long) }
/** Where one stands to see it leave, in the frame of the site: x, y and z. */
export const SPOTS = { pad: [44, 11, 246], water: [40, 26, 6850] } as const
/** What one hears of the engines from there: nothing yet, for as long as it takes to get there. */
export const roars = (clock: number, feet: number) => ease((clock - late(feet)) / 1.6)

// ---------- where one looks ----------
/** What there is to see at that moment, for whoever doesn't look around by themselves. */
export function gaze(f: Pick<Flight, 'phase' | 't' | 'short' | 'switched' | 'nudged'>): 'front' | 'crew' | 'window' | 'switch' {
  const { phase: p, t } = f
  // whoever is asked something, one looks at
  if (p === 'poll') return !f.short && t > 3 && t < 22.5 ? 'crew' : 'front'
  if (p === 'one') return f.short || (t > 13 && t < 26) || t > 50 ? 'window' : 'front'
  if (p === 'two') return t > 12 ? 'window' : 'front'
  if (p === 'float') return f.switched ? (f.nudged !== null && t - f.nudged < 2.5 ? 'switch' : 'window') : t > 14.5 ? 'switch' : 'window'
  if (p === 'cruise') return !f.short && t > 13 && t < 23 ? 'front' : 'window'
  return ['ask', 'count', 'light1', 'light2', 'three', 'sit'].includes(p) ? 'front' : 'window'
}
/** The front: between what the instruments say and the window, with both of them in sight. */
export const FRONT = { yaw: 0.34, pitch: 0.02 }
/** Between the four of them. */
export const THEM = { yaw: -0.42, pitch: -0.02 }
/** After how many seconds without anybody looking around their head turns by itself again. */
export const IDLE = 8
export type Head = { yaw: number; pitch: number; idle: number; vy: number; vp: number }
export const head = (look: { yaw: number; pitch: number }): Head => ({ ...look, idle: IDLE, vy: 0, vp: 0 })
/** Turns it, as gently as a neck does. Whoever looks around moves `look` themselves, and has it to themselves for a while. */
export function leads(h: Head, look: { yaw: number; pitch: number }, to: { yaw: number; pitch: number }, seconds: number, busy = false) {
  if (busy || hypot(look.yaw - h.yaw, look.pitch - h.pitch) > 1e-4) Object.assign(h, { idle: 0, vy: 0, vp: 0 })
  else h.idle += seconds
  if (h.idle >= IDLE) {
    const away = to.yaw - look.yaw
    const [dy, dp] = [Math.atan2(sin(away), cos(away)), to.pitch - look.pitch]
    const w = 1.5
    for (let left = seconds; left > 1e-6; left -= 0.03) {
      const s = min(left, 0.03)
      h.vy += (w * w * (dy - (look.yaw - h.yaw)) - 2 * w * h.vy) * s; h.vp += (w * w * (dp - (look.pitch - h.pitch)) - 2 * w * h.vp) * s
      look.yaw += h.vy * s; look.pitch += h.vp * s
    }
  }
  ;[h.yaw, h.pitch] = [look.yaw, look.pitch]
}
/** Which way that is, from there. */
export const toward = (from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }) => { const [x, y, z] = [to.x - from.x, to.y - from.y, to.z - from.z]; return { yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, hypot(x, z)) } }
/** From where the whole earth fits in a window, and for how many seconds nobody says anything. */
export const FAR = 5.2e7
export const LOOK = 10
/** Straight past all of it, for whoever has seen it: to the moon, in its black sky. */
export const skip = (f: Flight) => void Object.assign(f, { phase: 'turn', t: 0, way: 1, dropped: 2, high: FAR, lean: 1.45, speed: 0, g: 0.1 })

/** How large something looks from that far off, from its middle to its edge, in radians. */
export const wide = (radius: number, high: number) => asin(clamp(radius / (radius + max(0, high))))
/** The earth and the moon, on the way from the one to the other: how far off their ground is, in feet. */
export const MOON = { radius: 5_702_000, from: 1.05e9, to: 4_200_000, low: 260_000 }
export function between(way: number) {
  const k = clamp(way)
  // as if time went faster in the middle: most of the way is the middle of it
  return { earth: FAR * exp(k * Math.log(1.2e9 / FAR)), moon: MOON.from * exp(k * Math.log(MOON.to / MOON.from)) }
}
/** How far off the ground of the moon is, in feet. Braking brings one close, until there is nothing else in the window. */
export const moonFar = (f: Pick<Flight, 'phase' | 't' | 'way' | 'short'>) => (f.phase === 'brake' ? MOON.to * exp(ease(f.t / lasts(f)!) * Math.log(MOON.low / MOON.to)) : f.phase === 'turn' ? MOON.low : between(f.way).moon)
/** What day of the flight it is, for the clock in the cabin: three of them go by, and one sees the light go around. */
export const dayOf = (f: Flight) => (f.phase === 'cruise' ? 1 + f.way * 2.6 : ['brake', 'turn', 'down', 'dust', 'landed'].includes(f.phase) ? 3.6 : 1)
/** What it says there: the time until the engines are lit, or since then. */
export function clockOf(f: Flight): string {
  const two = (n: number) => String(floor(n)).padStart(2, '0')
  if (f.phase === 'poll' || f.phase === 'ask') return 'T-00:10'
  if (f.phase === 'count') return `T-00:${two(max(0, Math.ceil((lasts(f) ?? 0) - f.t)))}`
  if (dayOf(f) > 1) { const h = (dayOf(f) - 1) * 24; return `DAY ${floor(dayOf(f))} ${two(h % 24)}:${two((h * 60) % 60)}` }
  return `T+${two(f.clock / 60)}:${two(f.clock % 60)}`
}

// ---------- the last mile ----------
/** Where it comes down on the moon, on the pad of the crew's own site (moonbase.ts), turned so that the window looks at the tents. */
export const LANDING = { x: 1767, z: 7659, yaw: 0, high: 1500, legs: 9 }
export const TENTS = { x: LANDING.x - 22, z: LANDING.z - 60 }
LANDING.yaw = (() => {
  // whoever sits next to the crate looks through the middle of the window at it
  const out = Math.atan2(WINDOW.z - SEAT.z, WINDOW.x - SEAT.x)
  let yaw = 0
  for (let i = 0; i < 6; i++) { const [x, z] = [LANDING.x + SEAT.x * cos(yaw) + SEAT.z * sin(yaw), LANDING.z - SEAT.x * sin(yaw) + SEAT.z * cos(yaw)]; yaw = out - Math.atan2(TENTS.z - z, TENTS.x - x) }
  return yaw
})()
/** How high its floor is over the ground there, and how it leans, from having turned over to standing. k: from 0 to 1. */
export function descent(k: number) {
  const v = clamp(k)
  const left = 1 - v
  // fast at first, slower and slower, and the last few feet take a while
  const high = LANDING.legs + LANDING.high * left ** 2.35
  return { high, side: 760 * left ** 1.7, lean: 1.25 * (1 - ease(v / 0.42)) + 0.16 * sin(v * PI) * left }
}
/** What there is of the dust, from 0 to 1. */
export const dusty = (f: Pick<Flight, 'phase' | 't' | 'short'>) => (f.phase === 'down' ? ease((f.t / lasts(f)! - 0.8) / 0.16) : f.phase === 'dust' ? 1 - ease(f.t / (lasts(f)! * 0.8)) : 0)

// ---------- what they say ----------
export type Line = { at: number; who: string; say: string }
export const CREW = { boss: 'The commander', pilot: 'The pilot', nuts: 'The engineer', doc: 'The doctor', ground: 'Ground' } as const
export const SAID: Partial<Record<Phase, Line[]>> = {
  poll: [
    { at: 1, who: CREW.boss, say: 'Hatch is shut. Good morning, everybody.' },
    { at: 4.5, who: CREW.pilot, say: 'Who is that next to the crate?' },
    { at: 7.2, who: CREW.doc, say: 'The spare.' },
    { at: 9.4, who: CREW.pilot, say: 'We have a spare?' },
    { at: 11.8, who: CREW.ground, say: 'The arm is away. Going around the room. Engines?' },
    { at: 14.8, who: CREW.nuts, say: 'Go.' },
    { at: 16, who: CREW.ground, say: 'Steering?' },
    { at: 17.4, who: CREW.pilot, say: 'Go.' },
    { at: 18.6, who: CREW.ground, say: 'Everybody’s stomach?' },
    { at: 20.4, who: CREW.doc, say: 'Go. Mostly.' },
    { at: 22, who: CREW.boss, say: 'Commander is go.' },
    { at: 24, who: CREW.ground, say: 'And the seat next to the crate?' },
  ],
  ask: [{ at: 5, who: CREW.doc, say: 'The spare is nodding. I am writing down: go.' }],
  count: [{ at: 0.4, who: CREW.ground, say: 'Then that is everybody. Ten.' }, { at: 4.2, who: CREW.boss, say: 'It is going to be loud. That is what it is supposed to be.' }],
  one: [
    { at: 1.2, who: CREW.ground, say: 'It has let go.' },
    { at: 8.2, who: CREW.pilot, say: 'Past the tower.' },
    { at: 15, who: CREW.boss, say: 'Look left. That is the beach. That is all of the beach.' },
    { at: 27, who: CREW.nuts, say: 'It shakes most about now. It is only the air. We are nearly out of it.' },
    { at: 42, who: CREW.doc, say: 'Breathe with your stomach. Someone is sitting on the rest of you.' },
    { at: 55, who: CREW.pilot, say: 'The sky is going out. Have a look.' },
  ],
  light1: [{ at: 0.6, who: CREW.boss, say: 'That was the first one. The light is on your side. Would you?' }, { at: 6.4, who: CREW.pilot, say: 'I can reach it from here.' }],
  drop1: [{ at: 1, who: CREW.nuts, say: 'There it goes. A hundred and forty feet of it.' }],
  two: [{ at: 6, who: CREW.boss, say: 'Nobody has ever got used to this. I would worry about anybody who did.' }, { at: 20, who: CREW.ground, say: 'You are over the edge of the map. Everything looks fine from down here.' }],
  light2: [{ at: 0.6, who: CREW.boss, say: 'And the second one, please.' }, { at: 4.8, who: CREW.pilot, say: 'My arm is long enough for this one too.' }],
  drop2: [{ at: 1, who: CREW.pilot, say: 'Bye.' }],
  three: [{ at: 1.5, who: CREW.pilot, say: 'This is the one that takes us away. Somebody hold on to the pencil.' }],
  float: [{ at: 4, who: CREW.doc, say: 'Engine is off. You can get out of the straps. Slowly. No, slower.' }, { at: 14, who: CREW.nuts, say: 'Four hundred switches, and I know every one of them. Except for that one, over there on the right. It came with the ship.' }],
  sit: [{ at: 0.6, who: CREW.boss, say: 'Three days. Find a corner. That one is mine.' }],
  cruise: [
    { at: 5, who: CREW.doc, say: 'Day one. Soup, in a bag.' },
    { at: 14, who: CREW.nuts, say: 'What is in the crate? I don’t know. It is on the list. It has always been on the list.' },
    { at: 24, who: CREW.pilot, say: 'Day two. More soup.' },
    { at: 33, who: CREW.boss, say: 'It takes light one second. It takes us three days, and we are the fastest people there are.' },
    { at: 44, who: CREW.pilot, say: 'Day three. Would somebody look at that.' },
  ],
  brake: [{ at: 1, who: CREW.boss, say: 'Everybody sit down. We are slowing down now, and that is the whole trick.' }, { at: 8, who: CREW.doc, say: 'They have holes in their holes.' }],
  turn: [{ at: 0.8, who: CREW.pilot, say: 'Turning over. Feet first from here on.' }],
  down: [
    { at: 3, who: CREW.pilot, say: 'A thousand feet.' },
    { at: 13, who: CREW.nuts, say: 'There it is. Site B. Flat as a plate.' },
    { at: 18.5, who: CREW.boss, say: 'What was wrong with site A?' },
    { at: 22, who: CREW.doc, say: 'It was not flat as a plate.' },
    { at: 28, who: CREW.pilot, say: 'A hundred. Mind the tents, they say. I have hit one tent. Once.' },
    { at: 36, who: CREW.pilot, say: 'Dust. Ours, this time.' },
  ],
  dust: [{ at: 0.4, who: CREW.pilot, say: 'We are down. Engine off.' }, { at: 4, who: CREW.boss, say: 'Well done. Nobody clapped, but nobody lives here.' }],
  landed: [{ at: 0.8, who: CREW.boss, say: 'First the coffee, then the flag. The spare has the afternoon off. And don’t touch the rover, it is new.' }],
}
/** On the short one there is hardly time for it. */
const BRIEF: Partial<Record<Phase, Line[]>> = {
  poll: [{ at: 0.2, who: CREW.boss, say: 'Ah, the spare. Hold on.' }],
  one: [{ at: 1, who: CREW.pilot, say: 'Past the tower.' }],
  cruise: [{ at: 1.5, who: CREW.doc, say: 'Soup?' }],
  down: [{ at: 2, who: CREW.pilot, say: 'Site B. Flat as ever.' }],
  dust: [{ at: 0.4, who: CREW.pilot, say: 'We are down.' }],
  landed: [{ at: 0.4, who: CREW.boss, say: 'You know where the coffee is. Don’t touch the rover.' }],
}
/** Once the pencil has done it. */
export const PENCIL: Line = { at: 0.9, who: CREW.nuts, say: 'That was the pencil. Nobody touched it. I am writing that down.' }
/** Who says what at that moment. A line stays for as long as it takes to read. */
export function heard(f: Pick<Flight, 'phase' | 't' | 'short'> & { nudged?: number | null }): Line | null {
  if (f.phase === 'float' && f.nudged != null) { const t = f.t - f.nudged - PENCIL.at; if (t >= 0) return t < reads(PENCIL.say) ? PENCIL : null }
  const all = (f.short ? BRIEF : SAID)[f.phase] ?? []
  let last: Line | null = null
  for (const l of all) if (l.at <= f.t) last = l
  return last && f.t - last.at < reads(last.say) ? last : null
}
export const reads = (say: string) => 1.8 + say.length / 17
export const THROATS = ['Somebody clears their throat', 'Somebody clears their throat again', 'Nobody says anything, very politely']

// ---------- which way everything is ----------
export type V3 = [number, number, number]
/**
 * The frame of the ground under the rocket, once it has gone some way around the earth: it flies to its left, so that the window looks down
 * at where it is going. u and x: up and right where it stood, as the globe has them.
 */
export function under(u: V3, x: V3, range: number, high: number): { up: V3; right: V3; at: V3 } {
  const a = range / RADIUS
  const [c, s] = [cos(a), sin(a)]
  const up = u.map((n, i) => n * c - x[i] * s) as V3
  return { up, right: x.map((n, i) => n * c + u[i] * s) as V3, at: up.map((n) => n * (RADIUS + high)) as V3 }
}
/** How far below level the edge of the world is. */
export const dip = (high: number) => acos(clamp(RADIUS / (RADIUS + max(0, high))))
export const apart = (a: Point, b: Point) => hypot(a[0] - b[0], a[1] - b[1])
