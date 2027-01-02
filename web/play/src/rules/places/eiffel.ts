/**
 * What the story has put into the Eiffel Tower: a hoist up the middle of it, a bench on the second platform, and where its bulbs are. In feet, in
 * the frame of the landmark. The tower itself is in scene/earth/landmarks.ts, and what is done here in story/stops.ts.
 */
import { rect } from '../home/house'
import type { Point } from '../home/plan'
import type { Bare } from '../play/walk'

/** How high one stands on the second platform. */
export const SECOND = 377
/** Whoever is taking the tower down has hung a hoist of their own into the hole in the middle, to let things down by. */
export const HOIST = { half: 4.4, low: 0.7, high: SECOND, takes: 24 }
/** The way from it to the platform, over the hole, on two sides. */
export const PLANKS = { half: 3, from: 4.4, to: 23 }
/** The hole in the second platform, from its middle. */
const HOLE = 22
/** Two crates and some boards by the rail on the side with the river, so that whoever sits on them sees over it. */
export const CRATES = { x0: -69.2, x1: -61.6, half: 6.4, high: 2, step: 1.7 }
/** The bench on them. Whoever sits on it looks to the left. */
export const BENCH = { x: -64, z: 0, long: 9, high: 1.85, floor: SECOND + CRATES.high }
/** Where Tilda sits on it, where one sits next to her, and where one stands once one has got up. */
export const [HERS, MINE, UP]: Point[] = [[BENCH.x, -2], [BENCH.x, 2], [CRATES.x1 + 3.4, 2.4]]

const ease = (k: number) => k * k * (3 - 2 * k)
/** How high it hangs so many seconds after somebody has pressed the button. */
export const hoistAt = (t: number, down = false) => { const k = ease(Math.max(0, Math.min(1, t / HOIST.takes))); return HOIST.low + (HOIST.high - HOIST.low) * (down ? 1 - k : k) }
const wall = (outline: Point[], low: number, high: number): Bare => ({ kind: 'wall', outline, low, high })
/** What is always there: the planks with their rails, the bench, and a step at the bottom. */
export function deckSolids(): Bare[] {
  const { half, from, to } = PLANKS
  return [
    ...[-1, 1].flatMap((e) => [
      wall(rect(e > 0 ? from : -to, -half, to - from, half * 2), SECOND - 0.6, SECOND),
      ...[-1, 1].map((k) => wall(rect(e > 0 ? from : -to, k * half - 0.15, to - from, 0.3), SECOND, SECOND + 4)),
    ]),
    // and nobody steps into the hole by mistake
    ...[-1, 1].flatMap((e) => [
      wall(rect(-HOLE, e * HOLE - 0.2, HOLE * 2, 0.4), SECOND, SECOND + 4),
      ...[-1, 1].map((k) => wall(rect(e * HOLE - 0.2, k > 0 ? half : -HOLE, 0.4, HOLE - half), SECOND, SECOND + 4)),
    ]),
    wall(rect(CRATES.x0, -CRATES.half, CRATES.x1 - CRATES.x0, CRATES.half * 2), SECOND, SECOND + CRATES.high),
    wall(rect(CRATES.x1, -CRATES.half + 1, CRATES.step, CRATES.half * 2 - 2), SECOND, SECOND + CRATES.high / 2),
    wall(rect(BENCH.x - 0.9, BENCH.z - BENCH.long / 2, 1.8, BENCH.long), BENCH.floor, BENCH.floor + BENCH.high),
    // the rail in front of it is no higher than it was, but nobody climbs over it
    wall(rect(CRATES.x0 - 1.2, -CRATES.half - 1, 0.4, CRATES.half * 2 + 2), SECOND + 4, SECOND + 9),
  ]
}
/** The floor of the hoist, its two closed sides, and what keeps one from stepping into the shaft while it is somewhere else, or out of it on the way. */
export function hoistSolids(y: number): Bare[] {
  const h = HOIST.half
  const still = y > HOIST.high - 0.05 || y < HOIST.low + 0.05
  return [
    wall(rect(-h, -h, h * 2, h * 2), y - 0.6, y),
    ...[-1, 1].map((k) => wall(rect(-h, k * h - 0.15, h * 2, 0.3), y, y + 8)),
    ...(still ? [] : [-1, 1].map((k) => wall(rect(k * h - 0.15, -h, 0.3, h * 2), y, y + 8))),
    ...(y > HOIST.high - 0.05 ? [] : [-1, 1].map((k) => wall(rect(k * (h + 0.3) - 0.15, -PLANKS.half, 0.3, PLANKS.half * 2), SECOND, SECOND + 4))),
  ]
}

/** How high, how wide, and how wide a leg is there, as the tower is drawn. */
export const SHAPE: [y: number, half: number, leg: number][] = [[0, 205, 82], [45, 178, 70], [90, 152, 62], [138, 128, 55], [187, 108, 48], [235, 93, 43], [283, 80, 39], [330, 70, 36], [377, 62, 33], [430, 53, 34], [490, 44.5, 34], [560, 37, 33], [640, 30, 30], [720, 25, 25], [800, 20.5, 20.5], [860, 17.5, 17.5], [905, 16, 16]]
const dice = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }
/** Where its bulbs are: all over its legs, on the outside. */
export function bulbs(many: number): [x: number, y: number, z: number][] {
  return Array.from({ length: many }, (_, n) => {
    const y = 24 + 870 * dice(n * 3) ** 1.25
    const i = Math.max(1, SHAPE.findIndex(([top]) => top >= y))
    const [[y0, h0, l0], [y1, h1, l1]] = [SHAPE[i - 1], SHAPE[i]]
    const k = (y - y0) / (y1 - y0)
    const [h, l] = [h0 + (h1 - h0) * k + 1.5, l0 + (l1 - l0) * k]
    const [u, side] = [h - dice(n * 3 + 1) * l, Math.floor(dice(n * 3 + 2) * 16)]
    const [a, b] = [side & 1 ? h : -h, side & 2 ? u : -u]
    return side & 4 ? [a, y, b] : [b, y, a]
  })
}
/** And around the second platform, where somebody may be sitting: on the inside of the legs there, and along the rail. */
export function near(many: number): [x: number, y: number, z: number][] {
  return Array.from({ length: many }, (_, n) => {
    const [p, q, r, e] = [5, 6, 7, 8].map((k) => dice(n * 4 + k + 0.5))
    const [a, b] = [e > 0.5 ? 1 : -1, (e * 2) % 1 > 0.5 ? 1 : -1]
    if (n % 3 === 0) { const [u, v] = [(p * 2 - 1) * 60, 68.6 * a]; return b > 0 ? [u, SECOND + 4.3, v] : [v, SECOND + 4.3, u] }
    const y = SECOND + 3 + 75 * q
    const k = Math.min(1, (y - SECOND) / 53)
    const [inner, leg] = [(62 - 33) + (53 - 34 - 29) * k - 1.2, 33 + k]
    return b > 0 ? [a * inner, y, (r > 0.5 ? 1 : -1) * (inner + p * leg)] : [(r > 0.5 ? 1 : -1) * (inner + p * leg), y, a * inner]
  })
}
/** For how many minutes it glitters, every hour, once it is dark. It does that in Paris as well. */
export const MINUTES = 5
/** Whether it glitters by itself at some time, in milliseconds. */
export const glitters = (now: number, dark: boolean) => dark && (now / 60_000) % 60 < MINUTES
/** And for how many seconds once one has been told something, as if it had waited for that. */
export const AFTERWARDS = 50
