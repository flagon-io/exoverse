/** What one has found out: whom one has met and how often, where one has been, what one has read. The server counts it, by the same rule. */
import { PEOPLES } from '../people/peoples'
import { HOMES, KNOWN } from './homes'
import { MOMENTS, seenAs } from '../story/moments'
import { READINGS } from './readings'
import { TOLD } from './tellers'
import { KEPT } from '../space/inns'

/** Places that have a page and are nobody's home, by their id in planets.ts. */
const MORE = ['laststop', 'plaza', 'sugarfall', 'draft', 'dunes', 'weekend', 'thursday']
/** Everything there is to find out, and how often it counts. It is named as in content/lore. */
export const LEARN: Record<string, number> = Object.fromEntries([
  ...PEOPLES.map((p) => [`people/${p.id}`, 3]),
  ...[...HOMES.filter((h) => h.spot), ...KNOWN].map((h) => [`place/${h.id}`, 1]), ...MORE.map((id) => [`place/${id}`, 1]),
  ...READINGS.map((r) => [`note/${r.id}`, 1]),
  // what has played by itself, so that it only does once
  ...MOMENTS.map((id) => [seenAs(id), 1]),
  // soup, and lamps that somebody has lit
  ...KEPT,
  ...Object.entries(TOLD).map(([id, chapters]) => [id, chapters.length]),
])
export type Learnt = Record<string, number>
/** What one knows after that, or null where it is nothing new. */
export const learn = (had: Learnt, what: string): Learnt | null => ((had[what] ?? 0) < (LEARN[what] ?? 0) ? { ...had, [what]: (had[what] ?? 0) + 1 } : null)
