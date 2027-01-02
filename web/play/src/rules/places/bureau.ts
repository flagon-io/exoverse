/**
 * Under every gas station: the storeroom at the foot of the stairs, the counter of the Visitors' Bureau, and the back room with the blue
 * door. All of them are the same, down to the stain on the floor. x is to the right of whoever comes down the stairs, and z is behind them.
 */
import type { Point } from '../home/plan'

/** What one is called, by its number. */
export const bureauSite = (id: string) => ({ space: 'bureau', site: `bureau ${id}` }) as const
const NAMED = /^bureau ([0-9a-f]{12})$/
export const bureauOf = (site: string) => NAMED.exec(site)?.[1] ?? null

/** Half the width of the office, the wall to the storeroom, the one behind the counter and the one behind everything, and how high it is. */
export const OFFICE = { half: 20, front: 13, part: -6, back: -17, high: 11.5 } as const
/** The storeroom. */
export const STORE = { half: 12, back: 32, high: 12.5 } as const
/** The stairs: up to the shop, from the wall of the storeroom. */
export const STAIRS = { half: 3.2, from: 32, to: 50, rise: 13.5, steps: 18 } as const
/** Half the width of the way in from the storeroom, and the door for the staff. */
export const ENTRY = 4.5
export const STAFF = { from: 9, to: 13, high: 7.6 } as const
/** The blue door, bolted to the floor of the back room. */
export const FRAME: Point = [-8, -14.6]
export const COUNTER = { x: -3, z: -0.8, w: 18, d: 2.2 } as const
export const CLERK_AT: Point = [-3, -3.7]
export const BENCH = { x: 13.2, z: 10.2, w: 7.6, d: 2.4, h: 3.4 } as const
/** Where one begins: at the foot of the stairs, or a step out of the blue door. */
export const FOOT: Point = [0, 29]
export const STEPS_OUT: Point = [-8, -10.5]

export type Block = { x: number; z: number; w: number; d: number; high: number; low?: number }
const span = (x0: number, x1: number, z0: number, z1: number, high = 30, low?: number): Block => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, high, low })
/** Everything one can't walk through, apart from the door for the staff. */
export const WALLS: Block[] = [
  // the office and the back room
  span(-OFFICE.half - 1, -OFFICE.half, OFFICE.back - 1, OFFICE.front), span(OFFICE.half, OFFICE.half + 1, OFFICE.back - 1, OFFICE.front), span(-OFFICE.half, OFFICE.half, OFFICE.back - 1, OFFICE.back),
  span(-OFFICE.half, STAFF.from, OFFICE.part - 0.3, OFFICE.part + 0.3), span(STAFF.to, OFFICE.half, OFFICE.part - 0.3, OFFICE.part + 0.3), span(STAFF.from, STAFF.to, OFFICE.part - 0.3, OFFICE.part + 0.3, 30, STAFF.high),
  // between it and the storeroom
  span(-OFFICE.half - 1, -ENTRY, OFFICE.front, OFFICE.front + 1), span(ENTRY, OFFICE.half + 1, OFFICE.front, OFFICE.front + 1), span(-ENTRY, ENTRY, OFFICE.front, OFFICE.front + 1, 30, 8.4),
  // the storeroom, and the stairs
  span(-STORE.half - 1, -STORE.half, OFFICE.front + 1, STORE.back + 1), span(STORE.half, STORE.half + 1, OFFICE.front + 1, STORE.back + 1),
  span(-STORE.half, -STAIRS.half, STORE.back, STORE.back + 1), span(STAIRS.half, STORE.half, STORE.back, STORE.back + 1),
  span(-STAIRS.half - 1, -STAIRS.half, STAIRS.from, STAIRS.to + 1), span(STAIRS.half, STAIRS.half + 1, STAIRS.from, STAIRS.to + 1), span(-STAIRS.half, STAIRS.half, STAIRS.to, STAIRS.to + 1),
  // what stands about
  { ...COUNTER, high: 3.6 },
  span(-OFFICE.half, -OFFICE.half + 1.4, 1, 9, 7), span(-13.6, -11.8, 7.6, 9.4, 6.4), { ...BENCH, high: BENCH.h }, span(17, 18.8, 3.6, 5.4, 5),
  span(FRAME[0] - 3.9, FRAME[0] - 2.9, FRAME[1] - 0.65, FRAME[1] + 0.65, 10), span(FRAME[0] + 2.9, FRAME[0] + 3.9, FRAME[1] - 0.65, FRAME[1] + 0.65, 10),
  span(2, 8, OFFICE.back + 0.4, OFFICE.back + 2.4, 8), span(-OFFICE.half + 0.4, -OFFICE.half + 3.2, OFFICE.back + 0.6, OFFICE.back + 5.6, 3),
  span(-STORE.half, -STORE.half + 2.6, 16, 28, 8), span(STORE.half - 3.4, STORE.half, 17, 23.6, 6), span(STORE.half - 2.4, STORE.half, 25.4, 30.4, 5),
]
export const LEAF: Block = span(STAFF.from, STAFF.to, OFFICE.part - 0.3, OFFICE.part + 0.3, STAFF.high)
/** How high the ceiling is over a spot. */
export const ceilingAt = (z: number) => (z > STAIRS.from ? STAIRS.rise + 8.6 : z > OFFICE.front + 0.5 ? STORE.high : OFFICE.high)
