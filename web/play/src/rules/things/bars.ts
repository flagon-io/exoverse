/**
 * Bars: when they are open, how full they are, what they pour, and what stands in one. The room itself is a shop's, from stores.ts: x runs along
 * the front, z out of it, so inside is where z is below 0. Every bar is set up by its kind and its number, so two on a street are not the same.
 */
import type { Bar } from '../earth/brands'
import { inside, turned } from '../home/house'
import type { Point } from '../home/plan'
import { dice, doorOf, type Face } from '../base/rough'
import { type Area, type Building, EDGE, type Road } from '../earth/tile'
import type { Fixture, Store } from './stores'

// ---------- hours ----------
/** From when somebody mops, from when it is open, and until when. Past 24 is the next morning. */
const HOURS: Record<Bar, [mop: number, open: number, shut: number]> = { bar: [8, 13, 26], pub: [7, 11, 24], club: [11, 20, 28], garden: [8, 12, 24] }
/** When it is as full as it gets. */
const PEAK: Record<Bar, number> = { bar: 22, pub: 20, club: 25, garden: 18.5 }
export type Doing = 'open' | 'mopping' | 'shut'
/** seed: of the bar, since no two agree on when a day begins. hour: from 0 to 24. */
export function doingAt(kind: Bar, seed: number, hour: number): Doing {
  const [mop, open, shut] = HOURS[kind]
  const off = (dice(seed + 5)() - 0.5) * 1.5
  const late = hour + 24 < shut + off
  if (late || (hour >= open + off && hour < shut + off)) return 'open'
  return hour >= mop && hour < open + off ? 'mopping' : 'shut'
}
/** How full it is, from 0 to 1. */
export function crowdAt(kind: Bar, seed: number, hour: number): number {
  if (doingAt(kind, seed, hour) !== 'open') return 0
  const [, open, shut] = HOURS[kind]
  const at = hour < open - 2 ? hour + 24 : hour
  const k = at < PEAK[kind] ? (at - open) / (PEAK[kind] - open) : 1 - ((at - PEAK[kind]) / (shut + 1 - PEAK[kind])) * 0.6
  return Math.max(0.14, Math.min(1, k * k * 0.86 + 0.14))
}

// ---------- drinks ----------
export type Drink = { name: string; price: number; say: string; color: string; /** What it does to one: 0 for what a child may have. */ kick: 0 | 1 | 2; /** What it comes in. A mug is filled at the tap. */ glass: 'mug' | 'short' | 'stem' | 'tall' }
const HARD: Drink[] = [
  { name: 'Regret, Neat', price: 7, say: 'It burns, and then it asks how your mother is', color: '#c9742a', kick: 2, glass: 'short' },
  { name: 'The Usual', price: 5, say: 'You have never been here. It is still the usual', color: '#e0a83e', kick: 1, glass: 'short' },
  { name: 'Lawnmower', price: 8, say: 'Green, loud, and it starts on the third pull', color: '#7ec843', kick: 2, glass: 'stem' },
  { name: 'Small Talk', price: 6, say: 'Light, and over before it got anywhere', color: '#f2d98a', kick: 1, glass: 'tall' },
  { name: 'Wet Tuesday', price: 6, say: 'Grey. You feel understood', color: '#8fa3b5', kick: 1, glass: 'short' },
  { name: 'Ex on the Beach', price: 9, say: 'It comes with an umbrella and a long look', color: '#ff7a5c', kick: 2, glass: 'stem' },
  { name: 'Structural Damage', price: 9, say: 'There were four things in it. One was load-bearing', color: '#b8405e', kick: 2, glass: 'tall' },
]
const BEERS: Drink[] = [
  { name: 'Dark One', price: 5, say: 'You could stand a spoon in it. Somebody did', color: '#3a2118', kick: 1, glass: 'mug' },
  { name: 'Pale One', price: 5, say: 'It tastes of a field that means well', color: '#edbf4e', kick: 1, glass: 'mug' },
  { name: 'Cloudy One', price: 6, say: 'Forty percent chance of rain', color: '#e8a640', kick: 1, glass: 'mug' },
  { name: 'Warm One', price: 4, say: 'On purpose, they say', color: '#b5682c', kick: 1, glass: 'mug' },
]
const SOFT: Drink[] = [
  { name: 'Tap Water, Aged', price: 2, say: 'Notes of pipe', color: '#bfe6f0', kick: 0, glass: 'tall' },
  { name: 'Lemon Situation', price: 4, say: 'Your face makes a face', color: '#ffe066', kick: 0, glass: 'tall' },
  { name: 'Ginger Anything', price: 4, say: 'It bites. In a friendly way', color: '#d99a3e', kick: 0, glass: 'tall' },
  { name: 'Designated Fizz', price: 4, say: 'You are now responsible for everybody', color: '#ff8fb8', kick: 0, glass: 'stem' },
]
/** What is on the board: three that do something, and two that don't. */
export function menuOf(kind: Bar, seed: number): Drink[] {
  const roll = dice(seed + 17)
  const some = (all: Drink[], n: number) => { const left = [...all]; return Array.from({ length: n }, () => left.splice(Math.floor(roll() * left.length), 1)[0]) }
  const beers = kind === 'pub' || kind === 'garden' ? 2 : kind === 'bar' ? 1 : 0
  return [...some(BEERS, beers), ...some(HARD, 3 - beers), ...some(SOFT, 2)]
}
/** How long one of them lasts, in seconds, and how many one doesn't notice yet. */
const [LASTS, FINE] = [55, 2]
/** What is left of it after a while. */
export const sober = (had: number, seconds: number) => Math.max(0, had - seconds / LASTS)
/** How much of it shows, from 0 to 1. */
export const swayBy = (had: number) => Math.max(0, Math.min(1, (had - FINE) / 3))

// ---------- the room ----------
/** What somebody can walk through, in feet, with room for their elbows. */
const GAP = 2.6
/** From the wall behind the bottles to the stools: the shelves, whoever pours, the counter, the stools. */
const [SHELF, BEHIND, TOP, SIT] = [1.5, 3, 2.1, 2]
const DEEP = SHELF + BEHIND + TOP + SIT
/** How many stools there are along so much of a counter. The taps stand between them. */
export const stoolsAlong = (long: number) => Math.floor((long - 0.6) / 2.7)
type Box = [x0: number, z0: number, x1: number, z1: number]
const boxOf = (f: Pick<Fixture, 'x' | 'z' | 'w' | 'd'>, by = 0): Box => [f.x - f.w / 2 - by, f.z - f.d / 2 - by, f.x + f.w / 2 + by, f.z + f.d / 2 + by]
const meet = (a: Box, b: Box) => a[0] < b[2] - 1e-6 && b[0] < a[2] - 1e-6 && a[1] < b[3] - 1e-6 && b[1] < a[3] - 1e-6

/** The room of a bar. The counter comes first, and there is a way from the door to all of it. */
export function barroom(s: Store, kind: Bar, seed: number): Fixture[] {
  const roll = dice(seed)
  const [W, B, F] = [s.w / 2 - 0.6, -s.d + 0.6, -0.7]
  const area = s.w * s.d
  const out: Fixture[] = []
  /** What nothing else may stand in: the way in, whatever is there already, and the room that goes with it. */
  const entry = -Math.max(5.4, Math.min(8, s.d * 0.3))
  const taken: Box[] = [[s.door.u - s.door.w / 2 - 1.2, entry, s.door.u + s.door.w / 2 + 1.2, 9]]
  const free = (b: Box) => b[0] >= -W - 1e-6 && b[2] <= W + 1e-6 && b[1] >= B - 1e-6 && b[3] <= F + 1e-6 && !taken.some((t) => meet(b, t))
  const put = (f: Fixture, zone: Box = boxOf(f, GAP)) => { out.push(f); taken.push(zone); return f }

  // ---------- the counter ----------
  const wide = s.w > 44 && s.d > 42
  const side = s.door.u > 0.2 ? -1 : s.door.u < -0.2 ? 1 : roll() < 0.5 ? -1 : 1
  const choice = wide && kind !== 'club' && roll() < 0.5 ? 'island' : s.w > 22 && s.d > 24 && roll() < (kind === 'club' ? 0.65 : 0.4) ? 'back' : 'side'
  const stools = (from: number, to: number, at: (u: number) => Point, face: number) => {
    const n = stoolsAlong(to - from)
    for (let i = 0; i < n; i++) { const [x, z] = at(from + ((to - from) * (i + 0.5)) / n); out.push({ kind: 'stool', x, z, w: 1.3, d: 1.3, h: 2.55, face }) }
  }
  if (choice === 'island') {
    const [w, d] = [Math.min(26, s.w - 26), 10]
    const z = Math.max(B + d / 2 + 8, -s.d * 0.52)
    put({ kind: 'island', x: 0, z, w, d, h: 3.7 }, [-w / 2 - SIT - GAP, z - d / 2 - SIT - GAP, w / 2 + SIT + GAP, z + d / 2 + SIT + GAP])
    for (const k of [-1, 1]) {
      stools(-w / 2, w / 2, (u) => [u, z + k * (d / 2 + 1.1)], k > 0 ? 180 : 0)
      stools(-d / 2, d / 2, (u) => [k * (w / 2 + 1.1), z + u], k > 0 ? 90 : 270)
    }
  } else if (choice === 'back') {
    const long = Math.min(kind === 'club' ? 24 : 30, s.w - 2 * GAP - 1.2 - 0.6)
    const x = Math.max(-W + long / 2 + GAP, Math.min(W - long / 2 - GAP, (roll() - 0.5) * s.w * 0.3))
    put({ kind: 'counter', x, z: B + SHELF + BEHIND + TOP / 2, w: long, d: TOP, h: 3.7, face: 0 }, [x - long / 2 - GAP, B, x + long / 2 + GAP, B + DEEP + GAP])
    out.push({ kind: 'backbar', x, z: B + SHELF / 2, w: long, d: SHELF, h: Math.min(8, s.high - 1.2), face: 0 })
    stools(-long / 2, long / 2, (u) => [x + u, B + SHELF + BEHIND + TOP + 1.1], 180)
  } else {
    // it starts past the door, and there is a way around its far end
    const from = s.door.u * side + s.door.w / 2 + 1.2 > W - DEEP ? entry : Math.max(entry, -4)
    const long = Math.max(3.4, Math.min(28, from - B - (from - B > 12 ? 5 : 0.6)))
    const z = from - long / 2
    const at = (v: number) => side * (W - v)
    put({ kind: 'counter', x: at(SHELF + BEHIND + TOP / 2), z, w: TOP, d: long, h: 3.7, face: side > 0 ? 90 : 270 }, [Math.min(at(0), at(DEEP + GAP)), z - long / 2 - GAP, Math.max(at(0), at(DEEP + GAP)), z + long / 2 + 0.6])
    out.push({ kind: 'backbar', x: at(SHELF / 2), z, w: SHELF, d: long, h: Math.min(8, s.high - 1.2), face: side > 0 ? 90 : 270 })
    stools(-long / 2, long / 2, (u) => [at(SHELF + BEHIND + TOP + 1.1), z + u], side > 0 ? 270 : 90)
  }

  // ---------- along the walls ----------
  /** The first spot along a wall where something fits. w: along the wall. d: out of it. room: what has to stay free before it. */
  const walls = [90, 270, 0, 180] // which way one looks with one's back to it: from the right, the left, the back and the front
  const lean = (f: Omit<Fixture, 'x' | 'z' | 'face'>, room = GAP, order = walls, apart = GAP, last = false): Fixture | null => {
    for (const face of order) {
      const upright = face % 180 !== 0
      const [w, d] = upright ? [f.d, f.w] : [f.w, f.d]
      const [lo, hi] = upright ? [B + d / 2, F - d / 2] : [-W + w / 2, W - w / 2]
      const spots: number[] = []
      for (let u = hi; u >= lo - 1e-6; u -= 0.5) spots.push(u)
      if (last) spots.reverse()
      for (const u of spots) {
        const [x, z] = face === 90 ? [W - w / 2, u] : face === 270 ? [-W + w / 2, u] : face === 0 ? [u, B + d / 2] : [u, F - d / 2]
        const o: Fixture = { ...f, x, z, w, d, face }
        const a = boxOf(o)
        if (!free(a)) continue
        // the space before it is for whoever uses it, and may be shared with a way through
        const zone: Box = face === 90 ? [a[0] - room, a[1] - apart, a[2], a[3] + apart] : face === 270 ? [a[0], a[1] - apart, a[2] + room, a[3] + apart] : face === 0 ? [a[0] - apart, a[1], a[2] + apart, a[3] + room] : [a[0] - apart, a[1] - room, a[2] + apart, a[3]]
        const need: Box = face === 90 ? [a[0] - room, a[1], a[2], a[3]] : face === 270 ? [a[0], a[1], a[2] + room, a[3]] : face === 0 ? [a[0], a[1], a[2], a[3] + room] : [a[0], a[1] - room, a[2], a[3]]
        // in a corner, whatever stands along the other wall would shut it in
        if (out.some((t) => meet(need, boxOf(t)) || (t.face !== face && meet(boxOf(o, GAP), boxOf(t)))) || need[0] < -W - 1e-6 || need[2] > W + 1e-6 || need[1] < B - 1e-6) continue
        return put(o, zone)
      }
    }
    return null
  }
  const mixed = roll() < 0.5 ? walls : [270, 90, 0, 180]
  const stage = kind === 'club' || (kind !== 'garden' && area > 1500 && roll() < 0.6)
  if (stage) {
    const w = Math.min(kind === 'club' ? 18 : 14, s.w * 0.45)
    const f = w > 7 ? lean({ kind: 'stage', w, d: Math.min(8, s.d * 0.2 + 1), h: 1.5 }, 4, [0, ...mixed], GAP, true) : null
    if (f && kind === 'club') {
      // room to dance, right before whoever plays
      const [a, r] = [boxOf(f), Math.min(18, s.d * 0.4, s.w * 0.45)]
      for (let k = r; k > 6; k -= 2) {
        const z: Box = f.face === 0 ? [f.x - k / 2 - 1, a[3] + 0.4, f.x + k / 2 + 1, a[3] + 0.4 + k * 0.8] : f.face === 90 ? [a[0] - 0.4 - k * 0.8, f.z - k / 2, a[0] - 0.4, f.z + k / 2] : [a[2] + 0.4, f.z - k / 2, a[2] + 0.4 + k * 0.8, f.z + k / 2]
        if (z[0] < -W || z[2] > W || z[1] < B || z[3] > F || taken.some((t, i) => i && t !== taken.at(-1) && meet(z, t)) || meet(z, taken[0])) continue
        put({ kind: 'floor', x: (z[0] + z[2]) / 2, z: (z[1] + z[3]) / 2, w: z[2] - z[0], d: z[3] - z[1], h: 0.08 }, z)
        break
      }
    }
  }
  if (kind === 'pub' || (kind === 'bar' && roll() < 0.5)) lean({ kind: 'darts', w: 3.4, d: 0.4, h: 7.4 }, 9, [...mixed].reverse(), 0.6, true)
  if (kind !== 'club' && kind !== 'garden') lean({ kind: 'jukebox', w: 3, d: 1.7, h: 5.2 }, GAP, [...mixed].reverse(), 0.6)
  if (kind !== 'garden' && kind !== 'club' && area > 700 && roll() < 0.75) {
    // a cue needs room on every side
    const turn = roll() < 0.5
    const [w, d] = turn ? [8.4, 4.6] : [4.6, 8.4]
    spots: for (let z = B + d / 2 + 4; z < F - d / 2 - 3; z += 1.5) for (let x = -W + w / 2 + 4; x < W - w / 2 - 3.9; x += 1.5) {
      const f: Fixture = { kind: 'pool', x, z, w, d, h: 2.8, face: turn ? 90 : 0 }
      if (!free(boxOf(f, 3.4))) continue
      put(f, boxOf(f, 3.6))
      break spots
    }
  }
  if (kind !== 'garden') for (let i = 0; i < Math.min(9, area / 130); i++) if (!lean({ kind: 'booth', w: 6.6, d: 4.4, h: 4.4 }, GAP, mixed, 0)) break
  // ---------- and in the middle ----------
  const table: Omit<Fixture, 'x' | 'z'> = kind === 'garden' ? { kind: 'bench', w: 5.2, d: 8, h: 2.5 } : kind === 'bar' || kind === 'club' ? { kind: 'high', w: 4.8, d: 1.9, h: 3.6 } : { kind: 'low', w: 3, d: 6.2, h: 2.5 }
  const [w, d] = [table.w + GAP, table.d + GAP]
  for (let z = F - d / 2; z > B + d / 2; z -= d / 2) for (let x = -W + w / 2; x < W - w / 2; x += w / 2) if (out.length < 90) {
    const f = { ...table, x, z }
    if (free(boxOf(f, kind === 'garden' ? 1.2 : 0.8)) && roll() < (kind === 'garden' ? 0.82 : 0.95)) put(f, boxOf(f, kind === 'garden' ? GAP : 2))
  }
  return out
}

/** Where somebody could be: how high they sit, 0 for whoever stands, and which way they look, in degrees from the street around to the left. */
export type Seat = { x: number; z: number; y: number; face: number; at: Fixture['kind'] }
/** Turns [across, out of the wall] of something into a spot in the room. */
const from = (f: Fixture, u: number, v: number): Point => { const a = ((f.face ?? 0) * Math.PI) / 180; const [c, s] = [Math.cos(a), Math.sin(a)]; return [f.x + u * c - v * s, f.z + u * s + v * c] }
export function seatsOf(all: Fixture[]): Seat[] {
  return all.flatMap((f): Seat[] => {
    const turn = f.face ?? 0
    const at = (u: number, v: number, y: number, face: number): Seat => { const [x, z] = from(f, u, v); return { x, z, y, face: (turn + face) % 360, at: f.kind } }
    if (f.kind === 'stool') return [{ x: f.x, z: f.z, y: 2.55, face: turn, at: f.kind }]
    if (f.kind === 'booth') return [at(-2.35, 0.9, 1.75, 270), at(2.35, -0.7, 1.75, 90), at(2.35, 0.9, 1.75, 90), at(-2.35, -0.7, 1.75, 270)]
    if (f.kind === 'low') return [at(0, -2.1, 1.7, 0), at(0, 2.1, 1.7, 180)]
    if (f.kind === 'high') return [at(-1.75, 0, 2.55, 270), at(1.75, 0, 2.55, 90)]
    if (f.kind === 'bench') return [at(-1.95, -2, 1.6, 270), at(1.95, 0.3, 1.6, 90), at(-1.95, 1.8, 1.6, 270), at(1.95, 2.6, 1.6, 90)]
    // whoever dances does it in a heap
    if (f.kind === 'floor') return [[-0.2, -0.2], [0.24, 0.1], [-0.05, 0.28], [0.3, -0.3], [-0.34, 0.12], [0.08, -0.05]].map(([u, v], i) => ({ x: f.x + u * f.w, z: f.z + v * f.d, y: 0, face: i * 67, at: f.kind }))
    if (f.kind === 'stage') return [{ ...at(0, -0.6, 0, 0) }]
    return []
  })
}

// ---------- the pavement ----------
/** Something before the door. u along the front, v out of it, and as large as it stands there. */
export type Outside = { kind: 'chalk' | 'barrel' | 'bench' | 'post' | 'rope' | 'planter'; u: number; v: number; w: number; d: number; h: number }
/** What a bar puts out on the pavement, as far as there is any: open says whether nothing is in the way at a spot. */
export function terraceOf(kind: Bar, wide: number, door: { u: number; w: number }, seed: number, open: (u: number, v: number) => boolean): Outside[] {
  const roll = dice(seed + 29)
  const out: Outside[] = []
  const put = (o: Outside, gap = 1.6) => {
    if (Math.abs(o.u) + o.w / 2 > wide / 2 - 0.3) return false
    // nobody has to climb over anything to get in
    if (Math.abs(o.u - door.u) < door.w / 2 + o.w / 2 + 0.6) return false
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if (!open(o.u + (a * o.w) / 2, o.v + (b * o.d) / 2)) return false
    if (out.some((t) => Math.abs(t.u - o.u) < (t.w + o.w) / 2 + gap && Math.abs(t.v - o.v) < (t.d + o.d) / 2 + gap)) return false
    out.push(o)
    return true
  }
  const side = roll() < 0.5 ? -1 : 1
  if (kind === 'club') {
    // for a line that may or may not be there
    for (let i = 0; i < 4; i++) put({ kind: 'rope', u: door.u + side * (door.w / 2 + 1.6 + i * 4), v: 5.4, w: 0.7, d: 0.7, h: 3.2 }, 0.5)
    return out
  }
  put({ kind: 'chalk', u: door.u + side * (door.w / 2 + 2.6), v: 5.2, w: 2.3, d: 1.7, h: 3.7 })
  if (kind === 'garden') {
    for (let v = 6.4; v < 30; v += 8.4) for (let u = -wide / 2 + 5; u < wide / 2 - 4; u += 10.6) put({ kind: 'bench', u, v, w: 8, d: 5.2, h: 2.5 }, 2)
    if (out.some((o) => o.kind === 'bench')) {
      const deep = Math.max(...out.filter((o) => o.kind === 'bench').map((o) => o.v)) + 4.4
      for (const k of [-1, 1]) put({ kind: 'post', u: k * (wide / 2 - 0.9), v: open(k * (wide / 2 - 0.9), deep) ? deep : deep - 1.5, w: 0.8, d: 0.8, h: 11 }, 0)
    }
  }
  for (const k of [-side, side]) for (let u = door.w / 2 + 4; u < wide; u += 5.6) if (roll() < (kind === 'pub' ? 0.8 : 0.55)) put({ kind: roll() < 0.65 ? 'barrel' : 'planter', u: door.u + k * u, v: 2.4, w: 2.2, d: 2.2, h: 3.4 }, 1.4)
  return out
}

/** The number a building's bar goes by. */
export const seedOf = (id: number) => Math.abs(Math.round(id)) % 9973
/** Whether something may stand at a spot in front of a house, u along it and v out of it: not on the road, in the way of a sidewalk that the map knows, in water, or in another house. */
export function pavement(f: Face, map: { ways: Road[]; buildings: Building[]; areas: Area[] }): (u: number, v: number) => boolean {
  const far = Math.max(f.w, 60) + 60
  const by = (q: Point[]) => q.some(([x, z], i) => { const [u, v] = q[i - 1] ?? [x, z]; return Math.min(x, u) < f.x + far && Math.max(x, u) > f.x - far && Math.min(z, v) < f.z + far && Math.max(z, v) > f.z - far })
  const [ways, solid] = [map.ways.filter((r) => by(r.line)), [...map.buildings.filter((b) => b.kind !== 'roof').map((b) => b.outline), ...map.areas.filter((a) => a.kind === 'water' || a.kind === 'pool' || a.kind === 'court' || a.kind === 'sand').map((a) => a.outline)].filter(by)]
  const off = (line: Point[], x: number, z: number) => {
    let best = Infinity
    for (let i = 1; i < line.length; i++) {
      const [[a, b], [c, d]] = [line[i - 1], line[i]]
      const k = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1)))
      best = Math.min(best, Math.hypot(a + (c - a) * k - x, b + (d - b) * k - z))
    }
    return best
  }
  return (u, v) => {
    const [x, z] = turned(f.x, f.z, f.turn, [u, v])
    return !ways.some((r) => off(r.line, x, z) < r.width / 2 + (r.kind === 'walk' ? 0 : EDGE + 0.8)) && !solid.some((q) => inside(q, x, z))
  }
}
/** What a bar has outside on a real street. */
export const pavementOf = (kind: Bar, id: number, f: Face, map: { ways: Road[]; buildings: Building[]; areas: Area[] }): Outside[] => terraceOf(kind, Math.min(f.w, 72), doorOf(f), seedOf(id), pavement(f, map))

// ---------- what they say ----------
/** To whoever has it brought to their table. */
export const BROUGHT = ['There. Careful, the table has opinions.', 'I walked past four people who wanted this.', 'That is as far as I go. After you, it is stairs.', 'I spilled none of it. Write that down.', 'You could have waved. I like it when they wave.', 'Same again in ten minutes. I can always tell.']
export const LINES: Record<'pour' | 'mop' | 'dance' | 'sit' | 'out', string[]> = {
  pour: ['What will it be? Do not say “surprise me”.', 'Sit anywhere. Not there.', 'We have everything, except what is on the board. No, the other way around.', 'You look like a Tuesday. What can I get you?', 'The dart board is free. The wall behind it was not.', 'If you know the words, do not sing.'],
  mop: ['We are shut. The floor is wet. So am I.', 'Come back when the chairs are down.', 'Somebody lost a shoe. Is it you? Both feet, please.', 'You should see the ceiling.'],
  dance: ['WHAT?', 'I SAID, WHAT?', 'YES! Wait, what?', 'I have been in here since the first song. There was only one.'],
  sit: ['I only came in to ask for directions. In March.', 'This stool and I have an understanding.', 'He calls it “the usual”. I have never had the same thing twice.', 'My lawnmower did something last night. I would rather not say what.', 'If anybody calls, I am a coat.', 'I could leave at any time. I have done it before.', 'You hear a hum? No? Good. Me neither.', 'I bet on the seven ball. There is no seven ball.'],
  out: ['I am going home. After this one. And the walk back in.', 'It is quieter out here. That is not a compliment.', 'They moved the door. I am sure of it.', 'I am the line. All of it.'],
}
