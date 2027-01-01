/**
 * Doors that aren't ready. A color that isn't a true one opens all the same, right over where it was spilled, and does what it does until it pops. The ones
 * that hold are red and blue, which are doors by themselves, and what has some of the old in it. In feet, seen by whoever has thrown it: u to the
 * right, y up from the ground to the middle of it, v away. Drawn by game/hands/puddles.ts; the site has the same at /guide/doors.
 */
import type { ShadeId } from './palette'

/** Seconds until it pops. What isn't in here doesn't. */
export const POPS: Partial<Record<ShadeId, number>> = {
  yellow: 13, green: 9, orange: 14, purple: 12, vermilion: 14, amber: 15, lime: 13, teal: 16, indigo: 14, magenta: 15, nearly: 6, mud: 5, gold: 4, 'fake-red': 7, 'fake-yellow': 7, 'fake-blue': 7,
}
/** How many of them come at once. */
const MANY: Partial<Record<ShadeId, number>> = { vermilion: 2, teal: 3, indigo: 3, magenta: 2 }
export const many = (of: ShadeId) => (POPS[of] ? (MANY[of] ?? 1) : 0)
/** From the middle to the edge of one that is as large as it gets, and how high its middle is then. */
export const [HALF, MIDDLE] = [3.1, 3.7]
export type Loose = { u: number; y: number; v: number; /** 1 is as large as it gets. */ size: number; /** Leaning to one side. */ roll: number; /** Thinner than it is high, if less than 1. */ thin: number }
const { sin, cos, abs, min, max, PI } = Math
const clamp = (k: number) => max(0, min(1, k))
const HOW: Partial<Record<ShadeId, (n: number, t: number, k: number) => Partial<Loose>>> = {
  // gets curious, looks left and right, and is gone
  green: (_, t, k) => { const o = clamp((k - 0.22) / 0.78); return { u: 12 * o * sin(t * 1.7), y: MIDDLE + 30 * o * o, v: 46 * o * o, roll: 0.45 * sin(t * 2.6) * min(1, o * 4), size: 1 - 0.35 * o } },
  // it opens a crack, and that is how it stays
  yellow: (_, t) => ({ thin: 0.23 + 0.04 * sin(t * 1.2) }),
  orange: (_, t) => { const j = abs(sin(t * 3.1)); return { y: MIDDLE + 5.5 * j, thin: 0.86 + 0.2 * (1 - j) } },
  // always as far away as before, and looks it
  purple: (_, _t, k) => ({ v: 26 * clamp(k * 5), y: MIDDLE + 1.6 * clamp(k * 5), size: 1 - 0.7 * clamp(k * 3) }),
  vermilion: (n, t) => { const a = t * 1.9 + n * PI; return { y: MIDDLE + 2.2 + 2.6 * sin(a), v: 0.7 * cos(a), size: 0.62, roll: 0.14 * cos(a) } },
  amber: (_, t) => ({ y: 11 + 0.4 * sin(t * 1.2), size: 0.8, roll: 0.09 * sin(t * 1.2) }),
  lime: (_, t) => ({ u: 0.5 * sin(t * 6.4), y: MIDDLE + 0.5 * abs(sin(t * 6.4)), roll: 0.26 * sin(t * 6.4), size: 0.88 }),
  // in at the first, out at the third
  teal: (n, t) => { const k = (t / 5.4 + n / 3) % 1; return { u: (k - 0.5) * 17, y: MIDDLE - 0.6, size: 0.6 * min(1, k * 9, (1 - k) * 9) } },
  indigo: (n, t) => ({ u: -1.2 + n * 2, y: MIDDLE + n * 0.5 + 0.12 * sin(t * 2 + n), v: n * 5.5, size: 0.9 - n * 0.27 }),
  magenta: (n, t) => { const a = t * 1.3 + n * PI; return { u: 5.2 * cos(a), y: MIDDLE + 0.9 * sin(a * 2), v: 3.4 * sin(a), size: 0.58 } },
  // three steps, and then it has forgotten
  nearly: (_, t) => { const step = min(3, t / 0.75); return { u: step * 1.3, y: MIDDLE - 0.5 + (step < 3 ? 0.5 * abs(sin(step * PI)) : 0), size: 0.72, roll: step < 3 ? 0 : 0.2 * sin(t * 2) } },
  mud: (_, t) => ({ size: 0.72 + 0.16 * abs(sin(t * 2.4)), thin: 1 + 0.25 * sin(t * 4.8), y: MIDDLE - 1 }),
  gold: (_, t, k) => ({ y: MIDDLE + 0.5 * k, size: 0.9 + 0.2 * k, roll: 0.05 * sin(t * 40) * k }),
}
/** It looks right, and holds its breath for as long as it can. */
const fake = (t: number, k: number): Partial<Loose> => ({ y: MIDDLE + 0.9 * k * k, size: 0.8 + 0.34 * k * k, thin: 1 + 0.12 * k * sin(t * 3), roll: 0.09 * k * k * sin(t * 34) })
/** Where the nth of them is, that long after it was spilled. Nothing before that, and nothing once it has popped. */
export function drift(of: ShadeId, n: number, t: number): Loose | null {
  const life = POPS[of]
  if (!life || t < 0 || t >= life) return null
  const it = { u: 0, y: MIDDLE, v: 0, size: 1, roll: 0, thin: 1, ...(HOW[of]?.(n, t, t / life) ?? fake(t, t / life)) }
  const comes = clamp(t / 0.35)
  // it swells once more before it goes
  const goes = clamp((t - life + 0.25) / 0.25)
  return { ...it, size: it.size * comes * comes * (3 - 2 * comes) * (1 + 0.35 * goes) }
}
