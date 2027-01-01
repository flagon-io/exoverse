/**
 * The blaster: how fast it fires, how hot it gets, how steady it is, and what a bolt meets on its way. A bolt takes its time, so whoever
 * moves has to be led, and a spot that is hard to hit counts for more than one that isn't.
 */
import type { V3 } from '../space/planets'

/** Seconds between two shots, how much of its heat one gives, how fast that goes away, how long it is shut when it was too much, and feet a second and feet for a bolt. */
export const GUN = { every: 0.18, warms: 0.13, cools: 0.42, shut: 1.7, pace: 150, reach: 130 }
export type Gun = { heat: number; wait: number; /** Seconds until it works again after it got too hot. */ shut: number }
export const cold = (): Gun => ({ heat: 0, wait: 0, shut: 0 })
/** Pulls the trigger. Says what came of it: a bolt, the last one before it has to cool, or nothing. */
export function pull(g: Gun): 'bolt' | 'last' | null {
  if (g.wait > 0 || g.shut > 0) return null
  g.wait = GUN.every
  g.heat += GUN.warms
  if (g.heat < 1) return 'bolt'
  ;[g.heat, g.shut] = [1, GUN.shut]
  return 'last'
}
export function cool(g: Gun, seconds: number) {
  g.wait = Math.max(0, g.wait - seconds)
  if (g.shut > 0) {
    g.shut = Math.max(0, g.shut - seconds)
    g.heat = g.shut / GUN.shut
  } else if (!g.wait) g.heat = Math.max(0, g.heat - GUN.cools * seconds)
}
/** How far off a bolt may go, in radians. moving: feet a second. aimed: from 0 to 1, how much somebody looks along it. */
export const spread = (g: Gun, moving: number, aimed: number) => (0.003 + 0.03 * g.heat * g.heat + 0.02 * Math.min(1, moving / 14)) * (1 - 0.75 * aimed)

/** How far it is from a spot along a way to a box, or null where it goes past. 0 inside of it. */
export function toBox(p: V3, d: V3, low: V3, high: V3, most: number): number | null {
  let [from, to] = [0, most]
  for (const i of [0, 1, 2]) {
    if (Math.abs(d[i]) < 1e-9) { if (p[i] < low[i] || p[i] > high[i]) return null; continue }
    const [a, b] = [(low[i] - p[i]) / d[i], (high[i] - p[i]) / d[i]]
    from = Math.max(from, Math.min(a, b))
    to = Math.min(to, Math.max(a, b))
  }
  return from < to ? from : null
}
/** The same for a ball. d has a length of 1. */
export function toBall(p: V3, d: V3, c: V3, r: number, most: number): number | null {
  const o = [0, 1, 2].map((i) => c[i] - p[i])
  const along = o[0] * d[0] + o[1] * d[1] + o[2] * d[2]
  const off = o[0] ** 2 + o[1] ** 2 + o[2] ** 2 - along * along
  if (off > r * r) return null
  const half = Math.sqrt(r * r - off)
  if (along + half < 0) return null
  const t = Math.max(0, along - half)
  return t <= most ? t : null
}
/** And for a post that stands on the floor. */
export function toPost(p: V3, d: V3, x: number, z: number, r: number, low: number, high: number, most: number): number | null {
  const [ox, oz] = [p[0] - x, p[2] - z]
  const a = d[0] ** 2 + d[2] ** 2
  const c = ox * ox + oz * oz - r * r
  let [from, to] = [0, most]
  if (a < 1e-9) { if (c > 0) return null } else {
    const b = ox * d[0] + oz * d[2]
    const q = b * b - a * c
    if (q <= 0) return null
    from = Math.max(from, (-b - Math.sqrt(q)) / a)
    to = Math.min(to, (-b + Math.sqrt(q)) / a)
  }
  if (Math.abs(d[1]) < 1e-9) { if (p[1] < low || p[1] > high) return null } else {
    const [e, f] = [(low - p[1]) / d[1], (high - p[1]) / d[1]]
    from = Math.max(from, Math.min(e, f))
    to = Math.min(to, Math.max(e, f))
  }
  return from < to ? from : null
}
