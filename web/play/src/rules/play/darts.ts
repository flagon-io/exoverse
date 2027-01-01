/** Darts, as they are played by somebody who has had one: a mark that wanders over the board, and three throws. The board is one wide from its middle to its rim. */
import type { Point } from '../home/plan'

/** From the top around to the right. */
const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]
export const RINGS = { bull: 0.06, ring: 0.12, triple: [0.56, 0.63], double: [0.93, 1] } as const
export type Hit = { points: number; say: string }
/** What a dart is worth: to the right of the middle, and up from it. */
export function worth([u, v]: Point): Hit {
  const far = Math.hypot(u, v)
  if (far <= RINGS.bull) return { points: 50, say: 'Bullseye. You act as if you meant it' }
  if (far <= RINGS.ring) return { points: 25, say: 'Next to the bull. It noticed' }
  if (far > 1) return { points: 0, say: far > 1.18 ? 'The wall. It is used to it' : 'The rim. Very close to something' }
  const n = ORDER[Math.floor(((Math.atan2(u, v) / (Math.PI * 2) + 1 + 0.5 / 20) % 1) * 20)]
  const by = far >= RINGS.double[0] ? 2 : far >= RINGS.triple[0] && far <= RINGS.triple[1] ? 3 : 1
  return { points: n * by, say: `${by === 3 ? 'Triple ' : by === 2 ? 'Double ' : ''}${n}` }
}
/** Where the hand is after so many seconds. It never stands still, and it is worse after a drink: sway goes from 0 to 1. */
export function wander(t: number, seed: number, sway = 0): Point {
  const wide = 0.62 + sway * 0.5
  return [wide * (Math.sin(t * 1.9 + seed) * 0.62 + Math.sin(t * 3.1 + seed * 2) * 0.38), wide * (Math.sin(t * 2.3 + seed * 3) * 0.62 + Math.cos(t * 1.3 + seed) * 0.38)]
}
/** What they say about three of them. */
export const verdict = (sum: number) => (sum >= 150 ? 'Somebody has put down their glass' : sum >= 100 ? 'A nod from the end of the bar' : sum >= 60 ? 'You would not lose to a chair' : sum >= 26 ? 'It is mostly in the wrist. Yours isn’t' : 'The wall sends its regards')
