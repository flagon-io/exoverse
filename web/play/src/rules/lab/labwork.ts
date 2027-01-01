/**
 * What somebody makes of the lab in the Editor: a layout on top of the seed, and what may not be done to it. The server goes by the same rules before
 * it keeps one: internal/content/lab.go. labwork.test.ts writes down what both have to agree on.
 */
import { DOOR, FIXED, GALLERY, HALL, KEEP, LAB, labProblem, NICHE, REACH, ROOMS, STAGE, STAIR, type StationId, STATIONS } from './labplan'
import { type Item, type Layout, original } from '../home/layout'

export const SEED: readonly Item[] = original(LAB)
/** What stands in the lab with these changes. What a layout says about things that the seed has no more is passed over. */
export function laid(l: Layout | null): Item[] {
  if (!l) return [...SEED]
  const gone = new Set(l.removed)
  return [...SEED.filter((i) => !gone.has(i.key)).map((i) => (l.moved[i.key] ? { ...i, ...l.moved[i.key] } : i)), ...l.added]
}
const HELD = new Map(Object.entries(KEEP).map(([id, why]) => [STATIONS[id as StationId] as string, why]))
/** Why something can't be taken out of the lab, or nothing if it can. */
export const keeps = (key: string): string | null => HELD.get(key) ?? null
/** How high up a thing can hang. */
export const HANG = 20
/** What is wrong with where something stands, in a few words, or nothing. */
export const labWrong = (items: readonly Item[], i: Item): string | null => (i.layer !== 'main' || i.y < -0.5 || i.y > HANG ? 'Outside the lab' : labProblem(items, i))
/** Everything that is in the way of putting it into the lab. */
export function labWrongs(l: Layout | null): { key: string; why: string }[] {
  const items = laid(l)
  return [...l?.removed.flatMap((key) => { const why = keeps(key); return why ? [{ key, why }] : [] }) ?? [], ...items.flatMap((i) => { const why = labWrong(items, i); return why ? [{ key: i.key, why }] : [] })]
}

/** All of it that the server has to know. */
export const labRules = () => ({
  items: SEED.map(({ key, kind, x, y, z, turn, w, d, h }) => ({ key, kind, x, y, z, turn, w, d, h })),
  keep: Object.entries(KEEP).map(([id, why]) => ({ key: STATIONS[id as StationId], why, reach: REACH[id as StationId] })),
  gate: STATIONS.gate, hang: HANG, hall: HALL, stage: STAGE, gallery: GALLERY, stair: STAIR, niche: NICHE, door: DOOR,
  rooms: ROOMS.map(({ at, half, long }) => ({ at, half, long })), fixed: FIXED,
})
