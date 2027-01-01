/**
 * How colors get into the ring of the lab: six tubes as high as the ring, one for each color around the wheel, that fill as soon as somebody has made theirs, and a desk with a tap
 * for each. Whatever is open runs into the ring together. Where all of it stands is in machine.ts, and it is drawn by game/lab/tubes.ts.
 */
import { type Drop, hasDrop, mixes, type ShadeId } from '../things/palette'
import { POPS } from '../things/loose'
import type { Story } from '../story/story'
import { whole } from './ring'

/** What runs into the ring with these taps open, or nothing: nobody opens one of a color that they don't have, or into a ring with a gap in it. */
export const runs = (s: Story, taps: readonly Drop[]): ShadeId | null => (whole(s) ? mixes(s, taps.filter((d) => hasDrop(s, d))) : null)
/** Where the ring goes with that in it. moon: there, home, or to any gate that knows one, which is all that blue does. gun: as far as that color goes in one’s portal gun. Either way one says where to on the map. Everything else is no door, does what it does, and is gone. */
export const leads = (id: ShadeId | null): 'moon' | 'downstairs' | 'gun' | null => (id === 'blue' ? 'moon' : id === 'red' ? 'downstairs' : id === 'true-green' || id === 'true-purple' ? 'gun' : null)
/** Whether it stays. */
export const holdsOn = (id: ShadeId) => !POPS[id]
