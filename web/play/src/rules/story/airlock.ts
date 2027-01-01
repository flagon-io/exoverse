/**
 * The first look at the Layover, which plays by itself: the round door opens, there is the hall with everybody in it, and somebody with three eyes makes
 * room. docs/progression.md says what it is for, and game/places/layover.ts has the door and whoever it is. One looks to -z, and x is to the right.
 */
import { type Moment, type Spot, through } from './moments'
import type { V3 } from '../space/planets'

export const SECONDS = 12
const line = (...p: [number, number][]) => { const [t, v] = [p.map((o) => o[0]), p.map((o) => o[1])]; return (at: number) => through(t, v, at) }
/** How far the two halves of the door are apart. Behind one they close again. */
export const opens = line([0.9, 0], [1.3, 0.05], [1.8, 0.07], [3.2, 1], [6, 1], [7.6, 0])
/** From when on the door is behind one, and nobody sees the way in any more. */
export const INSIDE = 5
/** Somebody who stands in the way: how far they have turned around, and how far they have moved over. */
export const turns = line([7.9, 0], [8.7, 1])
export const moves = line([9, 0], [10.3, 1])
/** Where that is, how far to the left they go, and how far in front of whoever comes in. */
export const [ASIDE, BEFORE] = [4.6, 9]

/** What the story says about it is said while one sees it, one sentence at a time. The rest is left for when one can look around by oneself. */
export function told(all: string): { during: [string, string]; after: string } {
  const [a = '', b = '', ...rest] = all.split(/(?<=\.) /)
  return { during: [a, b], after: rest.join(' ') }
}

/** floor: how high the floor is that one comes in on. gate: where the door is, along z. all: what the story says about it. */
export function airlock({ floor, gate, all }: { floor: number; gate: number; all: string }, does: Record<'locks' | 'gives' | 'parts' | 'greets' | 'lands', () => void>): Moment {
  const at = (...p: V3): Spot => () => p
  const over = (up: number): Spot => (s) => [s.x, floor + up, s.z]
  const face: Spot = (s) => [s.x - ASIDE * 0.4, floor + 5.9, s.z - BEFORE]
  const { during } = told(all)
  return {
    id: 'layover', seconds: SECONDS, still: 11,
    // the hall, then somebody in the way, and then nobody
    stills: [[0, 6], [7.8, 8.9], [9.6, 11]],
    starts: [at(0, floor + 6.4, gate + 9), at(0, floor + 7.4, gate - 6)],
    eyes: [
      [1.5, at(0, floor + 6.4, gate + 8.6), at(0, floor + 7.4, gate - 6)],
      [3.1, at(0, floor + 7.4, gate + 5), at(0, floor + 9, gate - 60)],
      [4.6, at(0, floor + 10.5, gate - 9), at(0, floor + 11, gate - 100)],
      [6, over(14), (s) => [s.x, floor + 13, s.z - 130]],
      [7.2, over(13), (s) => [s.x, floor + 8, s.z - 100]],
      [8.5, (s) => [s.x, s.y, s.z], face],
      [10.8, (s) => [s.x, s.y, s.z], face],
    ],
    says: [[4.3, during[0]], [7.8, during[1]]],
    cues: [[0, does.locks], [0.9, does.gives], [1.8, does.parts], [7.9, does.greets], [SECONDS, does.lands]],
  }
}
