/**
 * Where the parts of the big machine and of its tubes are, on their own plans and in feet: u to the right, z to the front. For whoever draws it, here (labware.ts, for the Editor) and in the lab itself
 * (game/lab/tubes.ts, labring.ts). It asks nobody anything, since furniture is known before the story is.
 */
import type { Drop } from '../things/palette'

// ---------- the bank of tubes, on a plan of its own: it stands at the wall of the hall, next to the niche (labtubes in labplan.ts) ----------
const across = (i: number) => (i - 2.9) * 1.75
/** Next to each other, in the order of the wheel. Nothing says which is which before it is full. */
export const TUBES: { of: Drop; u: number }[] = (['red', 'orange', 'yellow', 'green', 'blue', 'purple'] as const).map((of, i) => ({ of, u: across(i) }))
export const TUBE = { z: -1.55, r: 0.76, from: 2.2, to: 11.6 } as const
/** The desk in front of them: its middle, how wide and deep it is, how high its top. Each tap is in front of its tube. */
export const DESK = { u: 0, z: 1.65, w: 11.7, d: 1.7, top: 3.3 } as const
export const tapAt = across
/** The round glass at the end of them, in which one sees what comes of it. */
export const BOWL = { u: 5.05, r: 0.56 } as const

export const STILL = { u: -10.9, z: 1.7, k: 0.5 } as const
export const CASK = { u: -5.9, z: 2.4 } as const
export const FUNNEL_AT = { u: -5.9, z: 5.7 } as const
