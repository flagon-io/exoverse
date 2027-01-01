/**
 * What red runs on: something one would rather keep. Whoever closes a complaint Downstairs leaves one thing of their own on the shelf
 * there, for good. It stands there with a card, and can be visited. The server has the same rule in leaving.go.
 */
import { ALL_BOUGHT, type Bought, boutiqueOf, isHomely } from '../things/boutiques'
import { SHELF, type Trinket, TRINKETS } from '../things/shop'
import type { Story } from './story'

/** Everybody has one of these, and nobody else would want it. So nobody ever has nothing to leave. */
export const MUG = 'mug'
export type Leaving = Trinket | Bought | typeof MUG
export const ALL_LEAVING: Leaving[] = [MUG, ...TRINKETS, ...ALL_BOUGHT]
export const leftName = (what: Leaving): string => (what === MUG ? 'The mug from under your bed' : what in SHELF ? SHELF[what as Trinket].name : boutiqueOf(what as Bought).name)

/** What of somebody's things they could leave: what stands at home or is in its box, and what they wear or hold. What was only given to them is not theirs to give. */
export function leavable(s: Story): Leaving[] {
  const home = [...Object.keys(s.things), ...s.decor.map((d) => d.what)] as (Trinket | Bought)[]
  const all = [...new Set([...home, ...s.bought.filter((id) => !isHomely(id))])].filter((what) => !(what in SHELF && 'given' in SHELF[what as Trinket]))
  const worth = (what: Trinket | Bought) => (what in SHELF ? SHELF[what as Trinket].price : (boutiqueOf(what as Bought).price ?? 2000))
  return [...all.sort((a, b) => worth(b) - worth(a)), MUG]
}
/** Leaves it there: out of its box first, or else from where it stands, or off one's head. */
export function leave(s: Story, what: Leaving): Story | null {
  if (s.left || !leavable(s).includes(what)) return null
  const next: Story = { ...s, left: what }
  if (what === MUG) return next
  const { [what as Trinket]: many = 0, ...rest } = s.things
  if (many > 0) return { ...next, things: many > 1 ? { ...rest, [what]: many - 1 } : rest }
  const n = s.decor.findIndex((d) => d.what === what)
  if (n >= 0) return { ...next, decor: s.decor.filter((_, i) => i !== n) }
  return { ...next, bought: s.bought.filter((id) => id !== what), on: s.on.filter((id) => id !== what) }
}
