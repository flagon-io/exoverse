/**
 * The Ward: a hall of a hundred beds with a door in each, eight more halls like it next door, and a low corridor behind the wall that is on
 * no plan. Where things are in there, who can see whom, and how what gets coughed up flies. What it looks like is in
 * game/places/ward.ts, and what the story has to do with it is `WARD` in journey.ts.
 */
import type { Point } from '../home/plan'

export const PLACE = { space: 'ward', site: 'ward' } as const
/** How far it is from one bed to the next, how many stand on each side, how many in one bay, and how wide the hall is to each side. */
export const [PITCH, ROWS, BAY, HALF] = [12, 50, 5, 17]
export const LONG = PITCH * ROWS
export const BAYS = ROWS / BAY
/** A bed: how long, how wide, and how high one lies in it. Its head is against the wall. */
export const BED = { long: 9, wide: 5, high: 2.7, gap: 0.5 }
/** Behind this many rows the hall goes on under an arch, and there the numbers begin with one. */
export const FIRST = 20
export const ARCH = -FIRST * PITCH
export type Bed = { n: number; row: number; /** -1 on the left, 1 on the right, as one comes in. */ side: -1 | 1; /** Where its foot is, at the edge of the aisle. */ foot: Point; /** And its head. */ head: Point }
/** Every bed of this hall, from the door on: 61 to 100, and then 1 to 60. Odd ones are on the left. */
export const BEDS: Bed[] = Array.from({ length: ROWS * 2 }, (_, i) => {
  const [row, side] = [i >> 1, i % 2 ? 1 : -1] as const
  const z = -(row + 0.5) * PITCH
  const x = side * (HALF - BED.gap)
  return { n: ((i + FIRST * 2 + 20) % 100) + 1, row, side, head: [x, z], foot: [x - side * BED.long, z] }
})
export const bed = (n: number) => BEDS.find((b) => b.n === n)!
/** The three that matter, and one's own. The last one is the last one there is. */
export const [MINE, BLUE, WHITE, GREEN] = [63, 12, 40, 60]
/** The corridor somebody dug between the two that are on the plan: from where to where, how high, and the beds one gets into it by. */
export const CRAWL = { x: [-26, -21] as Point, high: 4.8, from: bed(65).foot[1] + 5, to: bed(55).foot[1] - 5, by: [65, 83, 97, 11, 37, 55] }
/** Where nobody looks for anybody any more: at the desk, and around the last bed. */
export const REST = bed(55).foot[1]
export const END = -LONG - 42
/** Where the ways into the halls next door begin: one to each bay, on the right, between two beds. */
export const NEXT = { at: 2 * PITCH, wide: 6, every: 44, name: ['HALL 2', 'HALL 3', 'HALL 4', 'HALL 5', 'HALL 6', 'HALL 7', 'HALL 8', 'HALL 9'] }

// ---------- breathing ----------
/** How long all of them take for one breath, in seconds. */
export const BREATH = 5.2
/** How full somebody is with air, from 0 to 1. All of them breathe together, or nearly. In takes less long than out. */
export function breath(time: number, n = 0): number {
  const k = (((time / BREATH + ((n * 7) % 11) * 0.008) % 1) + 1) % 1
  const up = k < 0.4 ? k / 0.4 : 1 - (k - 0.4) / 0.6
  return up * up * (3 - 2 * up)
}

// ---------- the nurses ----------
export type Nurse = { z: number; /** Between which two rows she walks her round. */ round: Point; /** -1 goes further in, 1 comes back. */ way: -1 | 1; /** Which way she looks: 0 is further in, and it grows to the left. */ yaw: number; /** Seconds she still stands there. */ rest: number; /** Until her next stop, in feet. */ left: number; /** How sure she is that there is a draft, from 0 to 1. */ sure: number; pace: number; /** How many she has looked at. */ seen: number }
export const NURSES = (): Nurse[] => [
  { z: -150, round: [ARCH + 14, -66], way: 1, yaw: Math.PI, rest: 0, left: 30, sure: 0, pace: 0, seen: 0 },
  { z: -330, round: [REST + 12, ARCH - 14], way: -1, yaw: 0, rest: 0, left: 24, sure: 0, pace: 0, seen: 1 },
]
/** How far the lamp on her cap reaches, by how often one has been tucked in already: she doesn't want to wake anybody. And how far it shines to each side. */
export const sight = (times: number) => Math.max(26, 46 - times * 6)
export const ASIDE = 0.42
/** Seconds one may stand in it, since everybody would look twice. */
const TWICE = 1.1
const WALK = 4.2
/** Whether somebody is out of the aisle: between two beds, or in the way to the next hall. */
export const between = (x: number) => Math.abs(x) > HALF - BED.gap - BED.long + 0.8
const turnTo = (from: number, to: number, most: number) => { const d = Math.atan2(Math.sin(to - from), Math.cos(to - from)); return from + Math.max(-most, Math.min(most, d)) }
export type Draft = { x: number; z: number; /** Feet a second. */ pace: number; /** In bed, or behind the wall. */ gone: boolean; times: number }
/** Whether what is there is in the light of her lamp. */
export function sees(n: Nurse, me: Draft): boolean {
  if (me.gone || between(me.x) || me.z < REST) return false
  const far = Math.hypot(me.x, me.z - n.z)
  if (far > sight(me.times)) return false
  const at = Math.atan2(-me.x, -(me.z - n.z))
  return far < 3 || Math.abs(Math.atan2(Math.sin(at - n.yaw), Math.cos(at - n.yaw))) < ASIDE
}
/** One moment of her round. Says whether she has begun to wonder, and whether she has somebody. */
export function round(n: Nurse, dt: number, me: Draft): 'wonders' | 'has' | null {
  const there = sees(n, me)
  const before = n.sure
  n.sure = Math.max(0, Math.min(1, n.sure + (there ? dt / TWICE : -dt / 2)))
  const ahead = n.way < 0 ? 0 : Math.PI
  n.pace = 0
  if (there) n.yaw = turnTo(n.yaw, Math.atan2(-me.x, -(me.z - n.z)), 2.4 * dt)
  // whoever runs is heard, wherever they run
  else if (!me.gone && me.pace > 9 && Math.abs(me.z - n.z) < 24) { n.yaw = turnTo(n.yaw, me.z < n.z ? 0 : Math.PI, 2.6 * dt); n.rest = Math.max(n.rest, 0.8) }
  else if (n.rest > 0) {
    n.rest -= dt
    // she looks at a bed on the one side, and next time at one on the other
    n.yaw = turnTo(n.yaw, ahead + (n.rest > 0.7 ? (n.seen % 2 ? 1 : -1) * 1.15 : 0), 1.7 * dt)
  } else {
    n.yaw = turnTo(n.yaw, ahead, 1.7 * dt)
    if (Math.abs(Math.sin((n.yaw - ahead) / 2)) < 0.12) {
      n.pace = WALK
      n.z += n.way * WALK * dt
      if ((n.left -= WALK * dt) <= 0) { n.left = PITCH * (2 + (n.seen % 3)); n.rest = 2.6; n.seen++ }
      if (n.z <= n.round[0]) n.way = 1
      else if (n.z >= n.round[1]) n.way = -1
    }
  }
  return n.sure >= 1 ? 'has' : there && before === 0 ? 'wonders' : null
}

// ---------- what gets coughed up ----------
export type Cough = 'plates' | 'tureen' | 'cup' | 'gravy' | 'sled' | 'goose' | 'umbrella'
/** One after the other, and out of which bed. What lands comes again. */
export const COUGHS: { what: Cough; from: number; /** What there is to say about it when it is caught. */ say: string }[] = [
  { what: 'plates', from: 57, say: 'Six plates, and they are still warm' },
  { what: 'cup', from: 56, say: 'A cup, with a spoon in it' },
  { what: 'tureen', from: 53, say: 'A tureen. Somebody will miss that' },
  { what: 'sled', from: 58, say: 'A sled. There is snow on it' },
  { what: 'goose', from: 51, say: 'A goose. It has an opinion' },
  { what: 'gravy', from: 54, say: 'A gravy boat, and the gravy' },
  { what: 'goose', from: 59, say: 'Another goose. It is with the first one' },
  { what: 'umbrella', from: 52, say: 'An umbrella. It opens by itself, which is bad luck, but not yours' },
]
/** Seconds each is in the air. */
export const ALOFT = 5
/** How close one has to be to catch something, and how much larger than it is it counts for whoever shoots. */
export const [CATCH, WIDE] = [9, 2.1]
/** Where it is, from 0 when it is coughed up to 1 when it lands on the last bed. */
export function flies(from: number, k: number): [number, number, number] {
  const [a, b] = [bed(from), bed(GREEN)]
  const [x0, z0] = [a.foot[0] + a.side * 3, a.foot[1]]
  const [x1, z1] = [b.foot[0] + b.side * 3, b.foot[1]]
  return [x0 + (x1 - x0) * k, 3.8 + Math.sin(Math.PI * k) * 5, z0 + (z1 - z0) * k]
}

// ---------- tucked in ----------
/** What one wakes up to, the first time, the second, the third, and from then on. */
export const TUCKED = [
  'You are in bed again. The blanket is tight, all the way around',
  'You are in bed again. There is a hot-water bottle at your feet',
  'You are in bed again. Somebody has read to you. There is a bookmark in it, on page nineteen',
  'You are in bed again. The bookmark is a chapter further on',
]
export const PASSING = [['There is a draft in here.'], ['Did it eat? It has to eat.'], ['Mind the hinges. They get cold first.'], ['Visiting hours are over.', 'When were they?', 'Over.']]
export const DOCTOR = 'Aunt Burdock'
export const ASKED = [
  '“Sit. Not on that one, that one bites when it dreams.”',
  '“I have had nine hundred of them, and nine hundred were blue. One was white, and that was a child. What is this?”',
  '“It isn’t ill. It got a drop of red, and it was tired. So it went where there are beds. I would call that sensible.”',
  'You: “Where did the red come from?”',
  '“Did you make the two of them in the same glass?” You did.',
  '“You didn’t rinse. They never do.”',
]
