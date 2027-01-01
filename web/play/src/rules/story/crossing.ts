/**
 * The first time over the river of ink Downstairs, which plays by itself: what happens when, and from where one sees it. All of it is told as from the boat:
 * x to the right, y up from the ink, z to where it is going. docs/progression.md says what it is for, and game/places/downstairs/crossing.ts draws it.
 */
import { bottom, RIVER, spot } from '../places/downstairs'
import { type Moment, through } from './moments'
import type { V3 } from '../space/planets'

/** Which way it goes: 1 is away from where one arrived. */
export type Way = 1 | -1
/** Where the boat lies at either bank, how far from the middle of everything. */
export const [NEAR_BANK, FAR_BANK] = [RIVER.to - 12, RIVER.from + 12]
/** Where one is put down, on either side. */
export const LANDS = { near: 1131, far: 1064 }
/** Which way one looks who looks where it is going. */
export const yawOf = (way: Way) => RIVER.ferry.a + (way > 0 ? 0 : Math.PI)
/** The boat, so far over: 0 is the bank one came from, and 1 the other one, whichever way it goes. */
export function boatAt(over: number, way: Way): V3 {
  const u = way > 0 ? over : 1 - over
  const [x, z] = spot(RIVER.ferry.a, NEAR_BANK + (FAR_BANK - NEAR_BANK) * u)
  return [x, RIVER.y, z]
}
/** From the boat into the world, only turned. */
export function turnedBy([x, y, z]: V3, way: Way): V3 {
  const yaw = yawOf(way)
  return [x * Math.cos(yaw) - z * Math.sin(yaw), y, -x * Math.sin(yaw) - z * Math.cos(yaw)]
}

export const SECONDS = 20
const line = (...p: [number, number][]) => { const [t, v] = [p.map((o) => o[0]), p.map((o) => o[1])]; return (at: number) => through(t, v, at) }
/** How far over it is. In the middle the oar stops. */
export const over = line([1.2, 0], [6.4, 0.46], [15.2, 0.46], [18.9, 1])
/** How much of everything around has gone into the dark. */
export const dark = line([1.8, 0], [4.8, 1], [16.8, 1], [18.6, 0])
/** How much the ink has closed over the river: it has to be all of it before there is anything in it. */
export const ink = line([4.4, 0], [5.4, 1], [16.6, 1], [17.2, 0])
/** Between these there is nothing but the boat, and what is in the ink. */
export const ALONE = [5.5, 16.5] as const
/** How clearly the ink shows what is above it. */
export const shows = line([6.4, 0], [8.4, 1], [15.2, 1], [16.4, 0])
/** Whoever is asleep: from under the edge of all of it to right below the boat, and away again. */
export const comes = line([9.8, 0], [12.2, 1], [15.2, 1], [16.6, 0.55])
/** How far the eye opens. It doesn't get far. */
export const opens = line([12.2, 0], [12.8, 0.3], [13.1, 0.2], [13.7, 0.7], [14.3, 0.62], [15, 0])
/** The hand over the lamp. */
export const covers = line([12.5, 0], [13, 1], [15.3, 1], [16, 0])
/** How loud it breathes. */
export const breathes = line([12, 1], [12.7, 0], [15, 0], [16.4, 1])
/** Morrow, from the end where one gets on to the other one, with the lamp: -1 to 1. */
export const walks = line([0.5, -1], [2.9, 1])

/** Where one stands in it, with one's feet. */
export const SEAT: V3 = [0.4, 0.9, -5.6]
const EYES = 5.4
/** The bell. It is on the left on the way there. */
export const BELL: V3 = [4.9, 5.2, 0]

export type Does = Record<'coin' | 'pushes' | 'stops' | 'stirs' | 'wakes' | 'settles' | 'bumps' | 'lands', () => void>
export function crossing(way: Way, does: Does): Moment {
  const at = (x: number, y: number, z: number) => () => turnedBy([x, y, z], way)
  const seat = at(SEAT[0], SEAT[1] + EYES, SEAT[2])
  const bell = at(-BELL[0] * way, BELL[1] - 0.6, BELL[2])
  return {
    id: 'crossing', seconds: SECONDS, still: 13.8,
    eyes: [
      [1.4, at(3.4, 9.4, -13), at(0.6, 6, 4)],
      [2.7, seat, at(0, 5.6, 8)],
      [5.2, seat, at(0, 5.2, 11)],
      [6.4, at(2, 6.8, -6), at(2, 3, 9)],
      [8.8, at(30, 27, -7), at(3, -5, 2)],
      [11, at(34, 32, -5), at(5, -6, 1)],
      [14, at(32, 29, -2), at(6, -8, 1)],
      [15.8, at(5, 7.6, -8), at(0, 5.2, 7)],
      [16.7, seat, at(0, 5.4, 7)],
      [17.7, seat, bell],
      [18.5, seat, bell],
      [19.2, at(8, 10.6, 8), at(3, 6, 26)],
    ],
    says: [
      [0.2, 'Morrow counts it. It is exact. Morrow is a little disappointed'],
      [6.7, 'The oar stops. The ink lies flat'],
      [10.4, 'That is not the bottom'],
      [13, 'Nobody breathes'],
      [15.6, 'We do not ring the bell on this boat', 'Morrow'],
      [18, 'There is a bell on this boat'],
    ],
    cues: [[0, does.coin], [1.2, does.pushes], [6.4, does.stops], [10, does.stirs], [12.4, does.wakes], [15, does.settles], [18.7, does.bumps], [SECONDS, does.lands]],
    rides: (t) => boatAt(over(t), way),
    ends: () => { const [x, z] = spot(RIVER.ferry.a, way > 0 ? LANDS.far : LANDS.near); return [x, bottom(x, z) + EYES, z] },
    faces: yawOf(way),
    // not while one gets in, or one would climb over oneself
    stands: (t) => { if (t < 4 || t > 18.5) return null; const [b, s] = [boatAt(over(t), way), turnedBy(SEAT, way)]; return [b[0] + s[0], b[1] + s[1], b[2] + s[2], yawOf(way)] },
  }
}
