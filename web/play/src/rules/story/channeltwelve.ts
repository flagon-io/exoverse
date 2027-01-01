/**
 * Channel twelve, which plays by itself: there is somebody. A glove on the glass of the interpreter's crate, and then Gus, in the door behind one.
 * docs/progression.md says what it is for. game/places/assembly/twelve.ts plays it, and set.ts has the glove and Gus. What is said is what the story
 * says about that step, a piece at a time.
 */
import { placeAt, SPOTS } from '../places/hall'
import { type Moment, type Stood, type Spot, through, toward, turning } from './moments'
import type { Point } from '../home/plan'
import type { V3 } from '../space/planets'

export const SECONDS = 12
/** When one is at the glass, when the glove comes up behind it, when it is flat on it, and when it lets go. */
export const [CLOSE, RISES, LAYS, LEAVES] = [2.9, 3, 3.7, 5.1]
/** When somebody comes in at the door, when one turns around for them, when one sees them, when they say it, and when one goes back to where one was. */
export const [COMES, TURNS, SEES, SPEAKS, RETURNS] = [4.7, 5.8, 7.3, 7.7, 10.6]
/** How far the eyes are from the glove, and how far above it. */
export const [NEAR, ABOVE] = [3.4, 1.1]
/** Whoever sits at the table is as high as this with their hat on, in feet above the floor. */
export const HATS = 6.1
/** How far below its place the glove waits, where nobody sees it from in front. */
const BELOW = 2.3
const line = (...p: [number, number][]) => { const [t, v] = [p.map((o) => o[0]), p.map((o) => o[1])]; return (at: number) => through(t, v, at) }
const low = line([0, 0], [0.7, -BELOW], [RISES, -BELOW], [LAYS, 0.25], [LEAVES + 0.3, 0.25], [LEAVES + 1.2, 0])
const flat = line([LAYS - 0.25, 0], [LAYS, 1], [LEAVES, 1], [LEAVES + 0.25, 0])
const tips = line([LEAVES - 0.4, 0], [LEAVES, 1], [LEAVES + 0.25, 0.55], [LEAVES + 0.5, 1], [TURNS + 1, 1], [TURNS + 1.6, 0])
/** The glove: how far from its place it is, how flat it lies on the glass, and how far it leans toward the door, as if somebody should look there. */
export const gloveAt = (at: number) => ({ up: low(at), flat: flat(at), tips: tips(at) })

/** The three things that are said: what one hears, what is behind one, and what Gus says to it. */
export function told(all: string): [hears: string, behind: string, gus: string] {
  const [a = '', b = '', ...rest] = all.split(/(?<=[.?!]”?) (?=[“A-Z])/)
  return [a, b, rest.join(' ')]
}

export type Room = { glove: V3; /** The feet of whoever stands in the door. */ gus: V3; /** The middle of the table, at its height. */ table: V3; /** How high the floor is. */ floor: number }
/** Whether one is in the room, where there is no wall between one and the glass. */
export const roomFor = (s: Pick<Stood, 'x' | 'z'>, { table }: Pick<Room, 'table'>) => Math.hypot(s.x - table[0], s.z - table[2]) < 12.6
/** Where the eyes are when they are close: between the glass and the table. */
export function closeTo({ glove, table }: Pick<Room, 'glove' | 'table'>): V3 {
  const [x, z] = [table[0] - glove[0], table[2] - glove[2]]
  const l = Math.hypot(x, z) || 1
  return [glove[0] + (x / l) * NEAR, glove[1] + ABOVE, glove[2] + (z / l) * NEAR]
}
/** How far a line passes by a point. */
const passes = ([px, pz]: Point, [ax, az]: Point, [bx, bz]: Point) => {
  const [x, z] = [bx - ax, bz - az]
  const k = Math.max(0, Math.min(1, ((px - ax) * x + (pz - az) * z) / (x * x + z * z || 1)))
  return Math.hypot(ax + x * k - px, az + z * k - pz)
}
/**
 * Where somebody stops who comes in at the door, which is wherever that wall was put: as close to it as one can stand without a hat
 * in between. From the middle of the hall, like the eyes.
 */
export function comesTo(eye: Point, door: number): Point {
  const chairs = Array.from({ length: 9 }, (_, i): Point => { const { x, z } = placeAt(i, 7); return [x, z] })
  const out: { at: Point; far: number }[] = []
  for (let r = 12.4; r > 9; r -= 0.4) for (let aside = -5; aside <= 5; aside += 0.25) {
    const at: Point = [Math.sin(door) * r + Math.cos(door) * aside, Math.cos(door) * r - Math.sin(door) * aside]
    // not on somebody's lap, nor on the stove, nor in the wall
    if (Math.hypot(...at) > 12.4 || chairs.some((c) => Math.hypot(at[0] - c[0], at[1] - c[1]) < 2.4)) continue
    if ([SPOTS.stove, SPOTS.heater].some((c) => Math.hypot(at[0] - c[0], at[1] - c[1]) < 3)) continue
    // whoever sits right below one's eyes hides nobody
    if (chairs.every((c) => Math.hypot(c[0] - eye[0], c[1] - eye[1]) < 3 || passes(c, eye, at) > 1.8)) out.push({ at, far: 12.4 - r + Math.abs(aside) })
  }
  return out.reduce((a, b) => (b.far < a.far - 1e-6 ? b : a), out[0] ?? { at: [Math.sin(door) * 12.4, Math.cos(door) * 12.4], far: 0 }).at
}
export function channelTwelve(room: Room, all: string, does: Record<'knocks' | 'stamps' | 'speaks' | 'ends', () => void>): Moment {
  const { glove, gus, table, floor } = room
  const near = closeTo(room)
  const [glass, face]: V3[] = [[glove[0], glove[1] + 0.4, glove[2]], [gus[0], gus[1] + 5.1, gus[2]]]
  const spot = (p: V3): Spot => () => p
  // over the hats of whoever sits between the two
  const across = Math.hypot(face[0] - near[0], face[2] - near[2]) > 13 ? 1.3 : 0
  const up: V3 = [near[0], near[1] + across, near[2]]
  const over = (to: V3): Spot => (s) => {
    const away = Math.hypot(s.x - table[0], s.z - table[2]) > 5.8
    return [(s.x + to[0]) / 2, Math.max((s.y + to[1]) / 2, away ? floor + HATS + 0.8 : 0), (s.z + to[2]) / 2]
  }
  const [hears, behind, says] = told(all)
  // around on one's heels: the way the door is, and never straight through what one looks at
  const heels = turning(TURNS, SEES, spot(face)).map(([at, , to]): Moment['eyes'][number] => {
    const k = (at - TURNS) / (SEES - TURNS)
    const from: V3 = [near[0], near[1] + across * k, near[2]]
    const here: Stood = { x: from[0], y: from[1], z: from[2], ...toward(near, glass) }
    return [at, spot(from), () => to(here)]
  })
  return {
    id: 'channel-twelve', seconds: SECONDS, still: SPEAKS + 0.6, stills: [[0, LAYS + 0.6], [TURNS, SPEAKS + 0.6]],
    eyes: [
      ...turning(0, 1.2, spot(glass)),
      [2.05, over(near), spot(glass)], [CLOSE, spot(near), spot(glass)], [TURNS, spot(near), spot(glass)],
      ...heels,
      [RETURNS, spot(up), spot(face)], [(RETURNS + SECONDS) / 2, over(up), spot(face)],
    ],
    says: [[0.3, hears], [TURNS - 0.2, behind], [SPEAKS + 0.9, says]],
    cues: [[LAYS, does.knocks], [COMES + 0.3, does.stamps], [COMES + 0.75, does.stamps], [SPEAKS + 0.9, does.speaks], [SECONDS, does.ends]],
    faces: spot(face),
  }
}
