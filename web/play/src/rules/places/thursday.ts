/**
 * Next Thursday: a town whose end has been announced for next Thursday, for four hundred years. A week has two days there, as the other five were
 * given away, and it goes by the clock of the server, so everybody who is there sees the same minute of it. All of this follows from the time
 * alone: who dances where, who carries which chair home, and where the bus is. What it looks like is in game/places/thursday.ts.
 */
import type { V3 } from '../space/planets'

/** What a week consists of, in seconds. */
export const PARTS = [
  /** Wednesday, early: the chairs come out again. */ ['setting', 45],
  ['party', 495],
  /** The last minute, for everybody together. */ ['count', 60],
  /** Thursday. What was announced comes down, opens its door, waits, and goes. */ ['bus', 90],
  /** Nobody looks at anybody, and the chairs go home. */ ['after', 90],
] as const
export type Part = (typeof PARTS)[number][0]
export const WEEK = PARTS.reduce((sum, [, s]) => sum + s, 0)
/** How many weeks there had been when our own count of time began, so that it comes to four hundred years by now. */
const BEFORE = 13_877_000
export type Now = { part: Part; /** Seconds since that part began, and how much of it is over. */ at: number; done: number; /** Seconds since the week began. */ week: number; /** Until Thursday, or 0 once it is. */ left: number; /** Which farewell this is. */ nth: number }
export function weekAt(ms: number): Now {
  const all = ms / 1000
  const nth = Math.floor(all / WEEK)
  const week = all - nth * WEEK
  let from = 0
  for (const [part, long] of PARTS) {
    if (week < from + long) return { part, at: week - from, done: (week - from) / long, week, left: Math.max(0, MIDNIGHT - week), nth: BEFORE + nth }
    from += long
  }
  return { part: 'after', at: 90, done: 1, week, left: 0, nth: BEFORE + nth }
}
/** When Thursday begins, in seconds of the week. */
export const MIDNIGHT = PARTS.slice(0, 3).reduce((sum, [, s]) => sum + s, 0)

// ---------- the square ----------
export const RAD = Math.PI / 180
/** The middle of the square. One arrives at 0, 14, and looks to -z. */
export const MID = { x: 0, z: -130 }
/** The dance floor, where the tables stand, how far one gets in the square, and where the houses begin. */
export const [FLOOR, TABLES, SQUARE, DOORS] = [25, 40, 78, 88]
/** Ways around the middle, in degrees: 0 is where one comes from, 180 the hall, and 90 is to the right. */
export const around = (deg: number, r: number): [x: number, z: number] => [MID.x + Math.sin(deg * RAD) * r, MID.z + Math.cos(deg * RAD) * r]
export const TABLE_AT = [26, 52, 78, 104, 130, -26, -52, -128]
export const LONG = 16
export const EACH = 5

export type Regular = { table: number; /** Their place at it, on the outer side. */ seat: [number, number]; face: number; /** Between two tables, on both sides of them. */ gap: [[number, number], [number, number]]; door: [number, number]; /** With whom they dance: the same number for both. */ pair: number }
/** Whoever lives here, five to a table. They sit with their backs to their own houses. */
export const REGULARS: Regular[] = TABLE_AT.flatMap((deg, table) => Array.from({ length: EACH }, (_, i): Regular => {
  const across = (i - (EACH - 1) / 2) * 3.1
  const [x, z] = around(deg, TABLES + 3.4)
  const by = deg * RAD
  const beside = deg + 13 * Math.sign(deg)
  const n = table * EACH + i
  return { table, seat: [x + Math.cos(by) * across, z - Math.sin(by) * across], face: by, gap: [around(beside, FLOOR + 6), around(beside, TABLES + 9)], door: around(deg + (i - 2) * 3.4, DOORS - 3.5), pair: n % 20 }
}))
export type Pose = {
  x: number; z: number
  /** Which way they look: 0 is to -z. */ yaw: number
  walks: boolean
  /** How far they lean back to look up, or forward to look at their shoes. */ lean: number
  /** How much they bob to the music, from 0 to 1. */ bob: number
  /** Where their chair is, or 'head' while they carry it. */ chair: 'seat' | 'head' | 'home'
  /** Whether they are at home, behind the door. */ gone?: true
}
const yawTo = (from: [number, number], to: [number, number]) => Math.atan2(-(to[0] - from[0]), -(to[1] - from[1]))
/** So far along a way of several legs, from 0 to 1, at one pace. */
function along(way: [number, number][], k: number): { x: number; z: number; yaw: number } {
  const legs = way.slice(1).map((p, i) => Math.hypot(p[0] - way[i][0], p[1] - way[i][1]))
  let left = Math.max(0, Math.min(1, k)) * legs.reduce((a, b) => a + b, 0)
  for (let i = 0; i < legs.length; i++) {
    if (left > legs[i] && i < legs.length - 1) { left -= legs[i]; continue }
    const u = legs[i] ? Math.min(1, left / legs[i]) : 1
    return { x: way[i][0] + (way[i + 1][0] - way[i][0]) * u, z: way[i][1] + (way[i + 1][1] - way[i][1]) * u, yaw: yawTo(way[i], way[i + 1]) }
  }
  return { x: way[0][0], z: way[0][1], yaw: 0 }
}
/** Where a pair is on the floor after so many seconds of music: around it slowly, and around each other a little faster. */
function dancing(r: Regular, second: boolean, t: number): { x: number; z: number; yaw: number } {
  const lane = [9, 15.5, 21.5][r.pair % 3]
  const a = (r.pair / 20) * 2 * Math.PI + (t * 1.5) / lane
  const own = t * 0.5 + r.pair + (second ? Math.PI : 0)
  const [x, z] = [MID.x + Math.sin(a) * lane, MID.z + Math.cos(a) * lane]
  const [dx, dz] = [Math.sin(own) * 1.5, Math.cos(own) * 1.5]
  // each looks at the other one
  return { x: x + dx, z: z + dz, yaw: yawTo([dx, dz], [-dx, -dz]) }
}
/** Everybody is early or late by a little. */
const late = (n: number) => ((n * 7) % 11) / 11
/** Where somebody is, and what they do there. n: their number in REGULARS. */
export function regularAt(n: number, now: Now): Pose {
  const r = REGULARS[n]
  const second = n >= 20
  const [inside, outside] = r.gap
  const at = (t: number) => dancing(r, second, t)
  if (now.part === 'setting') {
    // out of the door with a chair on their head, and onto the floor without one
    const t = now.at - late(n) * 5
    if (t < 1) return { x: r.door[0], z: r.door[1], yaw: r.face, walks: false, lean: 0, bob: 0, chair: 'home', gone: true }
    if (t < 16) return { ...along([r.door, r.seat], (t - 1) / 15), walks: true, lean: 0, bob: 0, chair: 'head' }
    if (t < 20) return { x: r.seat[0], z: r.seat[1], yaw: r.face, walks: false, lean: 0, bob: 0, chair: 'seat' }
    const first = at(0)
    const k = (t - 20) / 19
    if (k < 1) return { ...along([r.seat, outside, inside, [first.x, first.z]], k), walks: true, lean: 0, bob: 0, chair: 'seat' }
    return { ...first, walks: false, lean: 0, bob: 0, chair: 'seat' }
  }
  if (now.part === 'party') return { ...at(now.at), walks: false, lean: 0, bob: Math.min(1, now.at / 2), chair: 'seat' }
  const stood = at(PARTS[1][1])
  const spot: [number, number] = [stood.x, stood.z]
  const up = yawTo(spot, [BUS.x, BUS.z])
  const turned = (k: number) => stood.yaw + Math.atan2(Math.sin(up - stood.yaw), Math.cos(up - stood.yaw)) * Math.max(0, Math.min(1, k))
  if (now.part === 'count') return { x: spot[0], z: spot[1], yaw: turned((now.at - 4 - late(n) * 8) / 1.5), walks: false, lean: Math.max(0, Math.min(1, (now.at - 8 - late(n) * 8) / 3)) * 0.42, bob: 0, chair: 'seat' }
  if (now.part === 'bus') {
    // it comes down, and so do their chins; and once more when it goes
    const low = Math.max(0, Math.min(1, (now.at - 8) / 12)) - Math.max(0, Math.min(1, (now.at - LEAVES - 4) / 6)) * 0.8
    return { x: spot[0], z: spot[1], yaw: up, walks: false, lean: 0.42 * (1 - low), bob: 0, chair: 'seat' }
  }
  const t = now.at - 9 - late(n) * 12
  if (t < 0) return { x: spot[0], z: spot[1], yaw: up, walks: false, lean: -0.24 * Math.min(1, now.at / 2), bob: 0, chair: 'seat' }
  if (t < 22) return { ...along([spot, inside, outside, r.seat], t / 21), walks: t < 21, lean: -0.12, bob: 0, chair: 'seat' }
  if (t < 25) return { x: r.seat[0], z: r.seat[1], yaw: r.face, walks: false, lean: -0.24, bob: 0, chair: 'seat' }
  if (t < 48) return { ...along([r.seat, r.door], (t - 25) / 22), walks: t < 47, lean: 0, bob: 0, chair: 'head' }
  return { x: r.door[0], z: r.door[1], yaw: r.face, walks: false, lean: 0, bob: 0, chair: 'home', gone: true }
}

// ---------- line 41 ----------
/** Where it stops: along the steps of the hall, with its door to the square. */
export const BUS = { x: 0, z: -195, long: 58, wide: 11 }
/** When it stands, when it closes its door, and when it is off, in seconds of Thursday. */
export const [STANDS, SHUTS, LEAVES] = [20, 66, 69]
/** Where in the sky it comes from, seen from the middle of the square: beside the clock, and above the roofs. */
const FROM: V3 = [-0.35, 0.77, -0.53]
const [FAR, CLOSE] = [9000, 330]
const smooth = (v: number) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k) }
/** Once around the square and a bit more, lower and closer all the time. `p` is how much of it is still to come. */
const winding = (p: number): V3 => { const [x, z] = around(180 + 393 * p, 65 + 144 * p ** 3); return [x, 254 * p ** 1.7, z] }
/** And off again: three quarters of the way around and up, and then away past the clock. `v` is how much of it is done. */
const rising = (v: number): V3 => { const [x, z] = around(180 - 270 * v, 65 + 45 * v ** 4); return [x, 170 * v ** 2, z] }
const ROUND = 9
const place = (t: number): V3 => {
  if (t < 0) { const far = CLOSE + (FAR - CLOSE) * (-t / 60) ** 1.6; return [MID.x + FROM[0] * far, FROM[1] * far, MID.z + FROM[2] * far] }
  if (t < STANDS) return winding(1 - smooth((t / STANDS) ** 0.8))
  const v = (t - LEAVES) / ROUND
  if (v <= 1) return rising(Math.max(0, v) ** 2)
  const [p, q, s] = [rising(0.99), rising(1), (v - 1) * ROUND]
  return [0, 1, 2].map((i) => q[i] + (q[i] - p[i]) * 100 * (2 / ROUND) * (s + s ** 3 / 60)) as V3
}
export type Bus = { at: V3; yaw: number; pitch: number; /** How far it leans into the turn. */ roll: number; /** How much of a comet it is just now, from 0 to 1: that is only its brakes. */ tail: number; /** How far its door is open. */ door: number }
/** Where it is, once it is close enough to be seen as anything but a light. */
export function busAt(now: Now): Bus | null {
  if (now.part !== 'count' && now.part !== 'bus') return null
  // it is there for the whole of the last minute, and gets bigger. At midnight it is above the square, holds still, and looks for where to stop
  const t = now.part === 'count' ? now.at - PARTS[2][1] : now.at
  if (t >= STANDS && t < LEAVES) return { at: [BUS.x, 0, BUS.z], yaw: -Math.PI / 2, pitch: 0, roll: 0, tail: 0, door: Math.max(0, Math.min(1, t - STANDS - 1.5)) * Math.max(0, Math.min(1, SHUTS - t)) }
  const unit = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l] }
  const [p, q] = t < STANDS ? [place(Math.max(0, t - 0.05)), place(Math.min(STANDS, Math.max(0, t) + 0.05))] : [place(Math.max(LEAVES, t - 0.05)), place(t + 0.05)]
  // one would only see the front of it, if it didn't come a little sideways
  const side = Math.min(1, Math.max(0, -t) / 8) * 1.7
  const [come, go] = [unit([-FROM[0] + side, -FROM[1] - side * 0.35, -FROM[2]]), unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]])]
  const turned = smooth(t / 3)
  const [x, y, z] = unit([0, 1, 2].map((i) => come[i] * (1 - turned) + go[i] * turned) as V3)
  const still = t < STANDS ? 1 - Math.max(0, t) / STANDS : (t - LEAVES) / ROUND
  return { at: place(t), yaw: Math.atan2(-x, -z), pitch: Math.asin(y), roll: t < 0 ? 0 : -0.5 * Math.sin(Math.PI * Math.min(1, still)), tail: Math.min(1, still * (t < STANDS ? 1.25 : 1)), door: 0 }
}
export const standsNow = (now: Now) => now.part === 'bus' && now.at >= STANDS && now.at < LEAVES

/** What is up on the clock of the hall. */
export function boardAt(now: Now): string {
  const two = (n: number) => String(n).padStart(2, '0')
  if (now.part === 'setting') return 'WEDNESDAY AGAIN'
  if (now.left > 0) { const s = Math.ceil(now.left); return `THE END IN ${Math.floor(s / 60)}:${two(s % 60)}` }
  if (now.part === 'bus') return now.at < STANDS ? 'THURSDAY' : 'ONE MOMENT PLEASE'
  return now.at < 45 ? 'WE DO APOLOGIZE' : 'NEW DATE: NEXT THURSDAY'
}

// ---------- what there is to do ----------
/** What is written down of it: the five things one does on a last evening. */
export const FAREWELL = ['given', 'forgiven', 'danced', 'midnight', 'timetable'] as const
export type Farewell = (typeof FAREWELL)[number]
export const FAREWELLS = FAREWELL.map((f) => `farewell:${f}`)
