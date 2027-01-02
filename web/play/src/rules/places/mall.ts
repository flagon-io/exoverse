/**
 * The west end of the Mall in Washington: a memorial, a pool and an obelisk, all three on one line that leaves due east by a degree. In feet, each on a
 * plan of its own whose front (+z) looks along that line, to the east. The measurements are public.
 */
export const LINE = -91
/** Half as wide and as long as the water is, how wide the stone around it, and how high that stands. */
export const POOL = { half: 83.5, long: 1011.5, rim: 9, high: 0.9, water: 0.55 }
/** Where the other two stand on the plan of the pool, for what one sees of them in it. up: how much higher their foot is. */
export const SEEN = { obelisk: { z: 2674, up: 22 }, lincoln: { z: -1562, up: 4 } }
/** Half as wide at the foot and below the tip, how high each is, and where they went on with another stone, after twenty-five years. */
export const OBELISK = { foot: 27.6, neck: 17.2, shoulder: 500, top: 555, changed: 152, flags: 50, ring: 130 }
/** floor: of the hall, and of the walk around it. steps: how many go up to that. */
export const LINCOLN = { half: 94, deep: 59, floor: 22.3, columns: 66.3, eaves: 78.6, top: 99, steps: 39, tread: 1.5, stair: 46, hall: [67, 40] as [number, number], from: 66 }
