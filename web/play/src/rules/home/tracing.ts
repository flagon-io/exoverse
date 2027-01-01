/** A picture that lies under the drawing, to draw a home after: where it lies, how large it is and which way around. It is no part of the home. */
import type { Floor, Point } from './plan'

export type Trace = {
  floor: Floor
  /** The picture in dots. */
  size: [number, number]
  /** Its middle on the lot, in feet. */
  at: Point
  /** How many feet a dot is. */
  feet: number
  /** Clockwise, in degrees. */
  turn: number
  /** How much of it one sees, from 0 to 1. */
  strong: number
}

/** The largest and the smallest that a picture can be, in feet across its longer side. */
export const [LEAST, MOST] = [4, 2000]
/** The longer side of what is kept of a picture, in dots. */
export const DOTS = 2400
/** A line shorter than this can't be aimed at well enough to go by. */
export const SHORT = 0.25

const round = (n: number, to: number) => Math.round(n * to) / to
const spin = ([x, z]: Point, degrees: number): Point => {
  const [c, s] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)]
  return [x * c - z * s, x * s + z * c]
}
const tidy = (t: Trace): Trace => ({ ...t, at: [round(t.at[0], 1000), round(t.at[1], 1000)], turn: round((((t.turn + 180) % 360) + 360) % 360 - 180, 100) })
const held = (t: Trace, feet: number) => Math.min(MOST / Math.max(...t.size), Math.max(LEAST / Math.max(...t.size), feet))

/** How large a picture of so many dots is kept. */
export function kept([w, h]: [number, number]): [number, number] {
  const k = Math.min(1, DOTS / Math.max(w, h))
  return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]
}
/** A new picture lies around a spot, and is 60 feet across until somebody says better. */
export const laid = (floor: Floor, size: [number, number], at: Point): Trace => tidy({ floor, size, at, feet: 60 / Math.max(...size), turn: 0, strong: 0.6 })
/** Its corners on the lot: that at the top left first, and on around. */
export const cornersOf = (t: Trace): Point[] => {
  const [u, v] = [(t.size[0] * t.feet) / 2, (t.size[1] * t.feet) / 2]
  return ([[-u, -v], [u, -v], [u, v], [-u, v]] as Point[]).map((p) => { const [x, z] = spin(p, t.turn); return [t.at[0] + x, t.at[1] + z] })
}
export const moved = (t: Trace, by: Point): Trace => tidy({ ...t, at: [t.at[0] + by[0], t.at[1] + by[1]] })
/** Another way around, about its own middle or about a spot that stays where it is. */
export function turned(t: Trace, to: number, about: Point = t.at): Trace {
  const [x, z] = spin([t.at[0] - about[0], t.at[1] - about[1]], to - t.turn)
  return tidy({ ...t, at: [about[0] + x, about[1] + z], turn: to })
}
/** Another size, about its own middle or about a spot that stays where it is. */
export function sized(t: Trace, to: number, about: Point = t.at): Trace {
  const feet = held(t, to)
  const k = feet / t.feet
  return tidy({ ...t, feet, at: [about[0] + (t.at[0] - about[0]) * k, about[1] + (t.at[1] - about[1]) * k] })
}
/** So large that a line on it is so long. The line stays where it is, and gets longer or shorter to both sides. */
export function scaled(t: Trace, [a, b]: [Point, Point], feet: number): Trace {
  const is = Math.hypot(b[0] - a[0], b[1] - a[1])
  return is < SHORT || !(feet > 0) ? t : sized(t, (t.feet * feet) / is, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])
}
/** Turned as little as it takes for a line on it to run straight, along the lot or across. */
export function straightened(t: Trace, [a, b]: [Point, Point]): Trace {
  if (Math.hypot(b[0] - a[0], b[1] - a[1]) < SHORT) return t
  const is = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
  return turned(t, t.turn + Math.round(is / 90) * 90 - is, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])
}
/** Where a spot of the lot goes when the picture under it is laid another way. */
export function along(from: Trace, to: Trace, p: Point): Point {
  const q = spin([p[0] - from.at[0], p[1] - from.at[1]], -from.turn)
  const [x, z] = spin([(q[0] * to.feet) / from.feet, (q[1] * to.feet) / from.feet], to.turn)
  return [to.at[0] + x, to.at[1] + z]
}
/** What was written down, if it still makes sense. */
export function traceOf(v: unknown): Trace | null {
  const t = v as Trace
  const fine = (n: unknown) => typeof n === 'number' && Number.isFinite(n)
  if (!t || !Array.isArray(t.size) || !Array.isArray(t.at) || ![...t.size, ...t.at, t.feet, t.turn, t.strong].every(fine) || t.size.length !== 2 || t.at.length !== 2 || !(t.feet > 0) || !(t.size[0] > 0 && t.size[1] > 0)) return null
  return { floor: t.floor, size: t.size, at: t.at, feet: held(t, t.feet), turn: t.turn, strong: Math.min(1, Math.max(0.1, t.strong)) }
}
