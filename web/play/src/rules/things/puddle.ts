/**
 * What a color does to whoever steps into a puddle of it, outside of the range. The same ones as in palette.ts, and each does to one's feet about what it
 * does to a teapot. It only ever pushes: walls, floors and ceilings are the business of whoever moves that person. Drawn and thrown by game/hands/puddles.ts.
 */
import { POPS } from './loose'
import type { ShadeId } from './palette'

export type Puddle = { of: ShadeId; x: number; y: number; z: number }
export type Feet = { x: number; y: number; z: number; vx: number; vy: number; vz: number; grounded: boolean }
/** Feet from the middle to the edge, feet from which red pulls, seconds one lies there, how many there are at once, and seconds between two throws. */
export const [ROUND, PULLS, STAYS, MOST, AGAIN] = [4, 15, 60, 4, 0.55]
/** How long one lies there: what isn’t a true color goes with the door that has come out of it. */
export const staysOf = (of: ShadeId) => POPS[of] ?? STAYS
/** Seconds that it goes on for whoever has stepped out again, or that it takes. 0 is only as long as one stands in it. */
export const TAKES: Record<ShadeId, number> = {
  red: 0, orange: 0, yellow: 0, green: 1.8, blue: 1.5, purple: 7, 'true-green': 0, 'true-purple': 7, vermilion: 0, amber: 0,
  lime: 0, teal: 5.2, indigo: 1.5, magenta: 5, nearly: 1.7, mud: 0.8, gold: 1, 'fake-red': 1.2, 'fake-yellow': 1.2, 'fake-blue': 1.2,
}
/** How much more one sees at once, in degrees: far away is a lot, close is little. */
const LENS: Partial<Record<ShadeId, number>> = { purple: 42, indigo: 24, 'true-purple': -40 }
/** What it says the first time one stands in it, in each world. */
export const FEELS: Record<ShadeId, string> = {
  red: 'It would like you to stay in the middle',
  orange: 'Up',
  yellow: 'You are staying, it seems',
  green: 'You wonder what is over there',
  blue: 'Straight on, and quickly',
  purple: 'Everything is a long way off. It will be back',
  'true-green': 'Nowhere to go. It wants a second one',
  'true-purple': 'There it is. You could touch it',
  vermilion: 'Up, and back to the middle, and up',
  amber: 'You hang there like something in a museum',
  lime: 'Your feet have an idea',
  teal: 'On your left, a puddle',
  indigo: 'Straight on, and it takes a while',
  magenta: 'You are a moon now',
  'fake-red': 'It would like you to come closer. Then it wouldn’t',
  'fake-yellow': 'You are staying. No, you aren’t',
  'fake-blue': 'Straight on, it says. Then it isn’t sure',
  nearly: 'One, two, three. What was it?',
  mud: 'It burped',
  gold: 'Everything at once. Then somebody sneezed',
}

type Now = { of: ShadeId; at: number; cx: number; cy: number; cz: number; /** Which way, as an angle. */ way: number }
/** pull: how hard the ground there pulls, in feet a second a second. yaw: which way one looks. */
export type Around = { yaw: number; pull: number }
/** One who walks through puddles. Keeps in mind what they have stepped into last. */
export function startWading() {
  let [now, was, seed]: [Now | null, Puddle | null, number] = [null, null, 1]
  const lens = () => (now && LENS[now.of]) || 0
  return {
    lens,
    of: () => now?.of ?? null,
    stop() { [now, was] = [null, null] },
    /** Comes out in one, instead of stepping into it. */
    outOf(p: Puddle) { [now, was] = [null, p] },
    /** The middle of the world has moved. */
    shift([x, z]: readonly [number, number]) { if (now) { now.cx -= x; now.cz -= z } },
    /** After one step of theirs. Returns the puddle they have only just stepped into. */
    step(w: Feet, all: readonly Puddle[], { yaw, pull }: Around, dt: number): Puddle | null {
      const off = (p: Puddle) => Math.hypot(w.x - p.x, w.z - p.z)
      const low = (p: Puddle) => w.grounded && Math.abs(w.y - p.y) < 0.9
      const here = all.findLast((p) => off(p) < ROUND && low(p)) ?? null
      const fresh = here && here !== was ? here : null
      // in the air one hasn't left it yet: whoever hops comes down in the same one
      if (here || (was && (w.grounded || off(was) > ROUND * 1.6 || !all.includes(was)))) was = here
      if (here && (fresh || !now || now.of !== here.of || (w.grounded && TAKES[here.of] === 0))) {
        seed = (seed * 16807) % 2147483647
        const drift = here.of === 'green' || here.of === 'mud' ? (seed / 2147483647) * Math.PI * 2 : here.of === 'teal' || here.of === 'magenta' ? Math.atan2(w.x - here.x, w.z - here.z) : yaw
        if (fresh || TAKES[here.of] === 0) now = { of: here.of, at: fresh || now?.of !== here.of ? 0 : now.at, cx: here.x, cy: here.y, cz: here.z, way: drift }
      }
      // red is felt from farther off than one gets one's feet wet
      const red = all.findLast((p) => p.of === 'red' && off(p) < PULLS && Math.abs(w.y - p.y) < 12)
      if (red && (!now || now.of === 'red')) {
        const d = off(red)
        const k = Math.min(1, d / 2) * (d < ROUND ? 5 : 11) * dt * 6
        if (d > 0.05) { w.vx -= ((w.x - red.x) / d) * k; w.vz -= ((w.z - red.z) / d) * k }
      }
      if (!now) return fresh
      now.at += dt
      if (TAKES[now.of] === 0 ? !was : now.at > TAKES[now.of]) return (now = null), fresh
      push(w, now, dt, pull)
      return fresh
    },
  }
}
/** As fast as gets one that high, wherever one is. */
const leap = (feet: number, pull: number) => Math.sqrt(2 * Math.max(1, pull) * feet)
function push(w: Feet, { of, at, cx, cy, cz, way }: Now, dt: number, pull: number) {
  const go = (a: number, fast: number) => { w.vx = -Math.sin(a) * fast; w.vz = -Math.cos(a) * fast }
  const up = (feet: number) => { if (w.grounded) { w.vy = leap(feet, pull); w.grounded = false } }
  const middle = (fast: number) => { w.vx = (cx - w.x) * fast; w.vz = (cz - w.z) * fast }
  /** Floats at a height over the puddle. */
  const hang = (feet: number, fast: number) => { w.vy = Math.max(-fast, Math.min(fast, (cy + feet - w.y) * 3)); w.grounded = false }
  /** Around it, at so many feet from the middle. */
  const around = (r: number, fast: number) => {
    const [dx, dz] = [w.x - cx, w.z - cz]
    const d = Math.hypot(dx, dz) || 1
    const out = (r - d) * 3
    w.vx = (dz / d) * fast + (dx / d) * out
    w.vz = (-dx / d) * fast + (dz / d) * out
  }
  switch (of) {
    case 'orange': return up(12)
    case 'yellow': { const v = Math.hypot(w.vx, w.vz); if (v > 1.4) { w.vx *= 1.4 / v; w.vz *= 1.4 / v } if (w.vy > 0) w.vy = 0; return }
    case 'green': return go(way + Math.sin(at * 3) * 0.7, 11)
    case 'blue': case 'indigo': return go(way, 34)
    // it lets go in the end, or nobody would ever get out of it
    case 'vermilion': if (at < 4) middle(1.6); return up(8)
    case 'amber': return hang(8, 9)
    case 'lime': if (w.grounded) { up(1.6); go(Math.floor(at * 2.4) * 2.2, 4) } return
    case 'teal': return around(8, 11)
    case 'magenta': return around(9, 15), hang(4 + Math.sin(at * 2.4) * 1.2, 9)
    // three steps, and then it has forgotten
    case 'nearly': return at < 1.1 ? go(way, 6) : go(way, 0)
    // it does as if, and then it is found out
    case 'fake-red': return at < 0.6 ? middle(3) : undefined
    case 'fake-yellow': return at < 0.6 ? go(way, 0) : undefined
    case 'fake-blue': return at < 0.6 ? go(way, 12) : undefined
    case 'mud': if (at <= dt * 1.5) up(4); return go(way, 9)
    case 'gold': return hang(5, 14)
  }
}
/** The other end of true green: the newest other puddle of it. */
export const otherEnd = (from: Puddle, all: readonly Puddle[]) => all.findLast((p) => p !== from && p.of === 'true-green') ?? null
