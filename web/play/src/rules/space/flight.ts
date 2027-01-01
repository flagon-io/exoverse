/** Flying anywhere: from a spot on the plan to one on the ball of the earth and back, and how fast is fast at which height. */
import { latOf, lonOf, RADIUS, upAt } from '../base/ball'
import type { Tile } from '../base/geo'

export type V3 = [x: number, y: number, z: number]
/** The part of the earth the world is laid out from. high: of its ground over the sea, in feet. */
export type Stand = { tile: Tile; turn: number; high: number }
const N = 2 ** 16
const RAD = Math.PI / 180
/** Where some steps east and south of the home's tile are, with parts of a step. */
export function earthAt({ tile: [x, y] }: Stand, e: number, s: number) {
  const u = (((x + e) % N) + N) % N
  return { lat: latOf(Math.max(0, Math.min(N, y + s)), 16), lon: lonOf(u, 16) }
}
/** And the other way around, by the short way. */
export function stepsAt({ tile: [x, y] }: Stand, lat: number, lon: number): [e: number, s: number] {
  const u = ((lon + 180) / 360) * N
  const v = ((1 - Math.asinh(Math.tan(lat * RAD)) / Math.PI) / 2) * N
  return [((((u - x + N / 2) % N) + N) % N) - N / 2, v - y]
}
/** The ways right, up and down the plan at a spot of the globe, for a plan that is turned like the home's. */
export function basis(lat: number, lon: number, turn: number): { right: V3; up: V3; down: V3 } {
  const up = upAt(lat, lon)
  const [a, o] = [lat * RAD, lon * RAD]
  const east: V3 = [-Math.sin(o), 0, -Math.cos(o)]
  const south: V3 = [Math.sin(a) * Math.cos(o), -Math.cos(a), -Math.sin(a) * Math.sin(o)]
  const [c, s] = [Math.cos(turn * RAD), Math.sin(turn * RAD)]
  const of = (p: number, q: number): V3 => [0, 1, 2].map((i) => east[i] * p + south[i] * q) as V3
  // the plan has its east where the turn puts it
  return { right: of(c, -s), up, down: of(s, c) }
}
export const placeAt = (lat: number, lon: number, high: number): V3 => upAt(lat, lon).map((v) => v * (RADIUS + high)) as V3
/** How fast a ship goes, by how far the closest thing is: over a garden like a bike, and between planets like nothing else. Feet a second. boost: flat out, or for how many seconds already, as it keeps on gaining. */
export const speedAt = (gap: number, boost: boolean | number) => Math.max(gap < 60 ? 34 : 70, gap * 0.5) * (typeof boost === 'number' && boost > 0 ? 3.2 * Math.min(7, 1.32 ** (gap < 60 ? 0 : boost)) : boost ? 3.2 : 1)
/** How a ship keeps to its nose: what it does sideways is gone in a moment, and only what it does along the way it wants to go builds up slowly. Without that it slides through every bend like on ice. */
export function carve(pace: V3, want: V3, seconds: number): V3 {
  const fast = Math.hypot(...want)
  if (fast < 1e-9) return pace.map((v) => v * Math.exp(-4 * seconds)) as V3
  const way = want.map((v) => v / fast)
  const along = pace[0] * way[0] + pace[1] * way[1] + pace[2] * way[2]
  const next = along + (fast - along) * (1 - Math.exp(-(along < fast ? 2.4 : 4) * seconds))
  const left = Math.exp(-9 * seconds)
  return pace.map((v, i) => (v - way[i] * along) * left + way[i] * next) as V3
}
/** How fast A and D turn a ship that is under way, in radians a second. */
export const TURNS = 0.95
/** What the hand has asked for and the ship hasn't turned yet, in radians: a to the left, b up. And how fast it is turning, and for how long nobody has touched it. */
export type Wheel = { a: number; b: number; va: number; vb: number; idle: number }
export const wheel = (): Wheel => ({ a: 0, b: 0, va: 0, vb: 0, idle: 9 })
/** Pulls on it. A wild swing of the hand is worth no more than this much of a turn, or the ship would still be at it when the hand is done. */
export function pull(w: Wheel, a: number, b: number) {
  const most = 1.1
  ;[w.a, w.b, w.idle] = [Math.max(-most, Math.min(most, w.a + a)), Math.max(-most, Math.min(most, w.b + b)), 0]
}
/** How far the ship turns in this moment. It gets going softly, stops softly, and in the end has turned by just as much as the hand said. rudder: what A and D add, in radians a second. */
export function turning(w: Wheel, seconds: number, rudder = 0): [a: number, b: number] {
  w.idle = rudder ? 0 : w.idle + seconds
  const soft = 1 - Math.exp(-26 * seconds)
  w.va += (w.a * 12 - w.va) * soft
  w.vb += (w.b * 12 - w.vb) * soft
  // never past where it was told to go
  const step = (v: number, left: number) => (left > 0 ? Math.max(0, Math.min(left, v * seconds)) : Math.min(0, Math.max(left, v * seconds)))
  const [a, b] = [step(w.va, w.a), step(w.vb, w.b)]
  w.a -= a
  w.b -= b
  return [a + rudder * seconds, b]
}
/** How a hull shows a turn, by how fast it goes around: its nose goes first and it leans into it. In radians, for a turn to the left and up in radians a second. */
export const leans = (left: number, up: number) => ({ yaw: Math.max(-0.3, Math.min(0.3, left * 0.15)), pitch: Math.max(-0.22, Math.min(0.22, up * 0.12)), bank: Math.max(-0.85, Math.min(0.85, left * 0.5)) })
/** Some mice, or the browsers they talk to, now and then report half a screen in one go. Says whether a step of the mouse is one of those. usual: how large the ones before it were. */
export const jerk = (step: number, usual: number) => step > 180 && step > usual * 8
/** Between these heights over the sea one leaves the air, or comes back into it. */
export const [LEAVES, RETURNS] = [118_000, 96_000]
