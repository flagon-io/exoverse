/**
 * Inside every capitol. Upstairs is the hall: a rotunda with four short wings, the front door in one of them and the stairs down in another.
 * Under it, with the glass of the rotunda's floor in its ceiling, is the counter of the state or country, with the blue door that all
 * closets lead to, and the machine that goes to the other capitols. Both are the same everywhere, as all of them were ordered from one
 * catalog; what differs is the stone, what is over the rotunda, the flags, the model and the words.
 */
import type { Style } from '../earth/capitals'
import type { Point } from '../home/plan'

/** What the place is called, by its region: one for every capital there is. */
export const capitolSite = (region: string) => ({ space: 'capitol', site: `capitol ${region}` }) as const
const NAMED = /^capitol ([A-Z]{2}(?:-[A-Z0-9]{1,3})?)$/
export const regionOf = (site: string) => NAMED.exec(site)?.[1] ?? null
/** What it is the counter of. */
export const kindOf = (region: string) => (region.includes('-') ? (region === 'US-DC' ? 'district' : 'state') : 'country')

/** What its city is called on signs. Nobody says Washington and leaves it at that, as there is a state as well. */
export const cityOf = (region: string, city: string) => (kindOf(region) === 'district' ? `${city} DC` : city)

/** How far it is from the middle to the wall and to the columns, and how large the glass in the ceiling is, in feet. */
export const ROOM = { wall: 42, high: 12.5, columns: 24, thick: 2.1, spring: 16.5, glass: 8.5, top: 19 } as const
/** A spot by its way from the middle, in degrees clockwise from the counter, and how far off it is. */
export const at = (way: number, far: number): Point => [Math.sin((way * Math.PI) / 180) * far, -Math.cos((way * Math.PI) / 180) * far]
export const COLUMNS: Point[] = Array.from({ length: 8 }, (_, i) => at(22.5 + i * 45, ROOM.columns))
/** The blue gate, the stairs, and the table with the model. */
export const [GATE, STAIRS, MODEL] = [{ way: 180, at: at(180, 38.6) }, { way: 90, at: at(90, ROOM.wall) }, { way: 270, at: at(270, 33) }]
/** The machine with the lever. Its front looks at the middle of the room, and the lever stands to the right of it. */
export const SWITCH = { way: 225, at: at(225, 36.4), lever: at(238, 32.5) }
/** The counter is straight, and the clerk stands behind it. */
export const COUNTER = { z: -30, half: 12, clerk: [0, -33.6] as Point }
/** Where one comes in: a step out of the gate, and past the columns there is the counter. */
export const COMES: Point = [0, 32]
/** Closets, all around what is left of the wall, and what is on the plate of each. */
export const CLOSETS: { way: number; plate: string; say: string }[] = [
  { way: 135, plate: 'BROOMS', say: 'Brooms. They all lean the same way, toward the blue door' },
  { way: 157.5, plate: 'MORE BROOMS', say: 'More brooms. One of them is still warm' },
  { way: 202.5, plate: 'CHAIRS', say: 'Folding chairs. Somebody has folded one the wrong way, and now it is a different chair' },
  { way: 247.5, plate: 'NOT A DOOR', say: 'It is a door. Behind it is a wall, and on the wall it says TOLD YOU' },
  { way: 315, plate: 'FORMS', say: 'Forms, up to the ceiling. The top one asks for a form' },
]
/**
 * The hall: how high its floor is, how far it is to the wall of the rotunda, half the width of a wing and how high one is, and how far each
 * of them goes. The stairs down begin where the east wing has a hole in its floor.
 */
export const HALL = { y: 21, wall: 34, half: 13, high: 16, south: 70, north: 50, east: 90, west: 64, rope: 42 } as const
export const FLIGHT = { from: 41.5, to: 71.5, half: 5, hole: 44.5, steps: 28 } as const
/** Where one comes in by the front door, and where that is. */
export const FRONT = { comes: [0, 62] as Point, at: [0, 69] as Point }
/** How high the stairs are, at some distance from the middle. */
const stair = (x: number) => (HALL.y * Math.min(FLIGHT.to - FLIGHT.from, Math.max(0, x - FLIGHT.from))) / (FLIGHT.to - FLIGHT.from)
/** The ones that stand around the rotunda, two next to each wing. */
export const PILLARS: Point[] = [0, 90, 180, 270].flatMap((w) => [at(w - 29, 30), at(w + 29, 30)])
/** Somebody in bronze between two of them. */
export const STATUES: Point[] = [45, 135, 225, 315].map((w) => at(w, 28.5))
const onStairs = (x: number, z: number, wide = 0) => x > FLIGHT.from && x < FLIGHT.to && Math.abs(z) < FLIGHT.half - wide
const wings = (w: number): [x0: number, x1: number, z0: number, z1: number][] => [
  [-HALL.half + w, HALL.half - w, -HALL.north + w, HALL.south - w],
  [-HALL.rope + w, HALL.east - w, -HALL.half + w, HALL.half - w],
]
/** Every floor there is at a spot, from below. */
export function floorsAt(x: number, z: number): number[] {
  if (onStairs(x, z)) return x < FLIGHT.hole ? [stair(x), HALL.y] : [stair(x)]
  const up = Math.hypot(x, z) < HALL.wall + 1 || wings(-1).some(([a, b, c, d]) => x > a && x < b && z > c && z < d)
  const down = Math.hypot(x, z) < ROOM.wall
  return [...(down ? [0] : []), ...(up ? [HALL.y] : [])]
}
function around(x: number, z: number, posts: Point[], r: number): Point {
  for (const [a, b] of posts) {
    const d = Math.hypot(x - a, z - b)
    if (d < r) [x, z] = d > 0.001 ? [a + ((x - a) / d) * r, b + ((z - b) / d) * r] : [a, b + r]
  }
  return [x, z]
}
/** Nobody walks through a wall, a column or a rail. y: how high their feet are. wide: how far one keeps off. */
export function kept(x: number, z: number, y: number, wide: number): Point {
  const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
  const most = ROOM.wall - 0.8 - wide
  // on the stairs, and in the gap of the wall that they begin in
  if (x > most - 1.5 && y < HALL.y - 0.4 && Math.abs(z) < FLIGHT.half + 1 && (x > ROOM.wall || Math.abs(z) < FLIGHT.half)) return [x, clamp(z, -FLIGHT.half + wide, FLIGHT.half - wide)]
  if (y < HALL.y - 4) {
    const far = Math.hypot(x, z)
    if (far > most) [x, z] = [(x / far) * most, (z / far) * most]
    return around(x, z, COLUMNS, ROOM.thick + 0.5 + wide)
  }
  // in the hall: the closest spot of the rotunda or of a wing
  const r = HALL.wall - 0.8 - wide
  const far = Math.hypot(x, z)
  const spots: Point[] = [far > r ? [(x / far) * r, (z / far) * r] : [x, z], ...wings(0.5 + wide).map(([a, b, c, d]): Point => [clamp(x, a, b), clamp(z, c, d)])]
  ;[x, z] = spots.reduce((p, q) => (Math.hypot(q[0] - x, q[1] - z) < Math.hypot(p[0] - x, p[1] - z) ? q : p))
  // the rail around the hole: one gets in at the top of the stairs only
  const [a, b] = [FLIGHT.hole - 0.6 - wide, FLIGHT.half + 0.6 + wide]
  if (x > a && x < FLIGHT.to && Math.abs(z) < b) {
    if (Math.abs(z) < FLIGHT.half && x > FLIGHT.to - 4) z = clamp(z, -FLIGHT.half + wide, FLIGHT.half - wide)
    else if (x - a < b - Math.abs(z)) x = a
    else z = Math.sign(z || 1) * b
  }
  return around(around(x, z, PILLARS, 1.8 + wide)[0], around(x, z, PILLARS, 1.8 + wide)[1], STATUES, 2.4 + wide)
}
/** How far a camera gets from p that way, up to most. */
export function clearTo([x, y, z]: readonly [number, number, number], [dx, dy, dz]: readonly [number, number, number], most: number): number {
  for (let far = 0.75; far < most; far += 0.75) {
    const [a, b] = [x + dx * far, z + dz * far]
    const all = floorsAt(a, b)
    const feet = y + dy * far
    const on = all.findLast((f) => f < feet)
    const over = all.find((f) => f > feet)
    if (on === undefined || (over !== undefined && feet > over - 2.2)) return far - 0.75
  }
  return most
}

/** What is over the rotunda, by what stands on the building: how high its wall goes up from the floor, and what closes it. */
export type Over = { wall: number; top: number; of: 'dome' | 'cone' | 'glass' | 'sky' | 'vault' | 'flat' }
export const overOf = (style: Style, high: number): Over => {
  const tall = Math.min(1.5, Math.max(0.8, high / 220))
  return ({
    dome: { wall: 44 * tall, top: 44 * tall + 30, of: 'dome' }, cupola: { wall: 36, top: 54, of: 'dome' }, drum: { wall: 44, top: 56, of: 'cone' }, tower: { wall: 78, top: 90, of: 'vault' },
    round: { wall: 36, top: 40, of: 'glass' }, open: { wall: 40, top: 40, of: 'sky' }, hall: { wall: 34, top: 58, of: 'vault' }, plain: { wall: 30, top: 32, of: 'flat' },
  } as const)[style]
}
/** Doors along the wings: whose they are, and what one hears through them. side: -1 is left as one walks away from the middle. */
export const OFFICES: { wing: 'south' | 'east' | 'west'; far: number; side: 1 | -1; plate: string; say: string }[] = [
  { wing: 'south', far: 44, side: 1, plate: 'COATS', say: 'Coats. One of them has been here since 1962, and has a parking spot' },
  { wing: 'south', far: 44, side: -1, plate: 'LOST TOURS', say: 'Locked. Somebody in there says “and on your left” over and over' },
  { wing: 'south', far: 58, side: 1, plate: 'SECURITY', say: 'Locked. That is the whole idea' },
  { wing: 'south', far: 58, side: -1, plate: 'GIFTS', say: 'Closed for lunch. The sign has a clock on it, and the clock has no hands' },
  { wing: 'east', far: 50, side: 1, plate: 'TREASURER', say: 'Locked, twice. You hear somebody count, stop, and begin again' },
  { wing: 'east', far: 64, side: 1, plate: 'AUDITOR', say: 'Locked. A slip under the door asks why you tried it' },
  { wing: 'east', far: 78, side: 1, plate: 'RECORDS', say: 'Locked. They have a record of you trying' },
  { wing: 'east', far: 50, side: -1, plate: 'GOVERNOR', say: 'Locked. A voice practices the same sentence, each time with a different smile' },
  { wing: 'east', far: 64, side: -1, plate: 'ALSO GOVERNOR', say: 'A cupboard with a flag in it. For emergencies' },
  { wing: 'east', far: 78, side: -1, plate: 'PRESS', say: 'You press. It does not open. You have been had' },
]
/** At the end of the north wing. */
export const CHAMBER: Point = [0, -HALL.north + 1]
