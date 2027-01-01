/** What the ground out there is made of, once somebody takes it apart, and what it is good for. */
import type { Body } from '../space/planets'
import type { Plant } from '../space/species'
import type { Kind } from '../space/systems'

export type Good = 'rock' | 'fiber' | 'metal' | 'goo' | 'ice' | 'ember' | 'crystal' | 'oddium'
export const GOODS: Record<Good, { name: string; color: string; /** Dollars, delivered. */ worth: number; from: string }> = {
  rock: { name: 'Rock', color: '#a9a4ac', worth: 1, from: 'Stones, anywhere' },
  fiber: { name: 'Fiber', color: '#8fc45c', worth: 2, from: 'Whatever grows' },
  metal: { name: 'Metal', color: '#c98d5a', worth: 4, from: 'Stones on moons, Mars and dry worlds' },
  goo: { name: 'Goo', color: '#c46be0', worth: 3, from: 'Caps, bulbs, and toxic worlds' },
  ice: { name: 'Ice', color: '#8fdcf2', worth: 3, from: 'Frozen worlds, and Pluto' },
  ember: { name: 'Ember', color: '#ff7a2f', worth: 6, from: 'Lava worlds, Venus and Mercury' },
  crystal: { name: 'Crystal', color: '#6fb8ff', worth: 8, from: 'Crystal worlds, and large stones everywhere' },
  oddium: { name: 'Oddium', color: '#d9ff8f', worth: 60, from: 'The largest stones, if one is lucky. It hums' },
}
export const ALL_GOODS = Object.keys(GOODS) as Good[]
export type Load = Partial<Record<Good, number>>
export const none = (l: Load) => !Object.values(l).some((n) => n > 0)
export const plus = (a: Load, b: Load, k = 1): Load => Object.fromEntries(ALL_GOODS.map((g) => [g, Math.max(0, (a[g] ?? 0) + (b[g] ?? 0) * k)] as const).filter(([, n]) => n))
export const count = (l: Load) => ALL_GOODS.reduce((sum, g) => sum + (l[g] ?? 0), 0)
/** As much of something as there is room for, the rare things first. */
export function fits(what: Load, room: number): Load {
  const out: Load = {}
  for (const g of [...ALL_GOODS].sort((a, b) => GOODS[b].worth - GOODS[a].worth)) {
    const n = Math.min(what[g] ?? 0, Math.max(0, room))
    if (n) out[g] = n
    room -= n
  }
  return out
}
export const covers = (have: Load, cost: Load) => ALL_GOODS.every((g) => (have[g] ?? 0) >= (cost[g] ?? 0))
export const lacking = (have: Load, cost: Load): Load => Object.fromEntries(ALL_GOODS.map((g) => [g, Math.max(0, (cost[g] ?? 0) - (have[g] ?? 0))] as const).filter(([, n]) => n))
export const tellLoad = (l: Load) => ALL_GOODS.filter((g) => l[g]).map((g) => `${l[g]} ${GOODS[g].name.toLowerCase()}`).join(', ')
/**
 * What something costs whoever has a part of what it is made of: that is used up, and the rest is delivered for money.
 * A thing for $400 is $400 to somebody with empty pockets, and nothing to somebody with all of it.
 */
export function bill(have: Load, cost: Load, price: number): { uses: Load; cash: number } {
  const worth = (l: Load) => ALL_GOODS.reduce((sum, g) => sum + (l[g] ?? 0) * GOODS[g].worth, 0)
  const missing = lacking(have, cost)
  return { uses: plus(cost, missing, -1), cash: worth(cost) ? Math.ceil((price * worth(missing)) / worth(cost)) : price }
}

const SECOND: Record<Kind, Good> = { lush: 'crystal', ocean: 'crystal', desert: 'metal', ice: 'ice', lava: 'ember', toxic: 'goo', crystal: 'crystal', barren: 'metal', gas: 'rock' }
const KNOWN: Partial<Record<Body['id'], Good>> = { moon: 'metal', mercury: 'ember', mars: 'metal', venus: 'ember', pluto: 'ice', proximab: 'metal', trappiste: 'ice', twindunes: 'metal', thursday: 'metal', candy: 'goo', plaza: 'goo' }
/** What a stone holds. r: its size in feet; roll: from 0 to 1, always the same for the same stone. */
export function ofStone(b: Pick<Body, 'id' | 'world'>, r: number, roll: number): Load {
  const second = b.world ? SECOND[b.world.kind] : (KNOWN[b.id] ?? 'metal')
  const n = Math.max(1, Math.round(r * 3))
  // the small ones are stones and nothing else, where the ground isn't full of it
  const rich = second === 'crystal' && b.world?.kind !== 'crystal' ? r > 1.4 : r > 0.7
  return { rock: n, ...(rich && { [second]: Math.max(1, Math.round(r * (second === 'crystal' ? 1 : 1.6))) }), ...(r > 2 && roll < 0.22 && { oddium: 1 }) }
}
/** What a plant holds, by how tall it is. */
export function ofPlant(form: Plant['form'], tall: number): Load {
  const n = Math.max(1, Math.round(Math.sqrt(tall) * 1.6))
  return form === 'cap' || form === 'bulb' ? { fiber: Math.ceil(n / 2), goo: Math.max(1, Math.floor(n / 2)) } : form === 'spike' && tall > 6 ? { fiber: n, crystal: 1 } : { fiber: n }
}
/** Seconds it takes to come apart. By hand it takes far longer, and only the small ones do at all. */
export const cutting = (size: number, by: 'hand' | 'cutter' | 'fast') => (0.35 + Math.min(4, size) * 0.55) * { hand: 3.2, cutter: 1, fast: 0.42 }[by]
