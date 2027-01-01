/**
 * The ring in the lab: a door that is built once and stands still. Two sides, a dial and the stone
 * at the top are missing, in that order. The stone is the third one from the moon. From then on it opens for nothing, and stays
 * open until somebody shuts it.
 */
import type { Load } from '../things/goods'
import { covers } from '../things/goods'
import { owned, spend, type Story, wants } from '../story/story'

export type Segment = 'left' | 'right' | 'face' | 'stone'
/** What is missing, one after the other. */
export const RING: { id: Segment; name: string; say: string; cost: Load }[] = [
  { id: 'left', name: 'The left side', say: 'A gap as long as you are', cost: { metal: 20, rock: 10 } },
  { id: 'right', name: 'The right side', say: 'The same gap, facing the other way', cost: { metal: 20, crystal: 3 } },
  { id: 'face', name: 'The dial', say: 'A round hole with a cable in it', cost: { crystal: 4, oddium: 2 } },
  { id: 'stone', name: 'A blue stone', say: 'Two claws at the top, and nothing between them', cost: {} },
]
export const whole = (s: Story) => s.ring >= RING.length
/** What comes next, or nothing once it is whole. */
export const gap = (s: Story) => RING[s.ring] ?? null
/** Closes the next gap, while a quest asks for it. */
export function fit(s: Story, what: Segment): Story | null {
  const r = gap(s)
  if (r?.id !== what || !wants(s, `ring:${what}`) || !covers(owned(s), r.cost)) return null
  return spend({ ...s, ring: s.ring + 1 }, r.cost)
}
/** Opens it. It costs nothing. */
export const dial = (s: Story): Story | null => (whole(s) ? s : null)
