import type { Where } from '@/rules/base/answers'
import { PUBLIC } from '@/rules/earth/places'
import { note } from './game'
import { call } from './live'
import type { Owned } from '@/scene/earth/neighborhood'
import { recount, settled } from './story'

/** What to call a lot. of: null if nobody has it, and empty if only their friends know who. */
export const lotName = ({ whose, of, why }: Pick<Owned, 'whose' | 'of' | 'why'>) => (why && !of && whose !== 'mine' ? PUBLIC[why] : whose === 'mine' ? 'Your lot' : of ? `${of}’s lot` : whose === 'empty' ? 'An empty lot' : of === null ? 'A free lot' : 'A neighbor’s lot')
export const acres = (n: number, metric: boolean) => (metric ? `${(Math.round((n * 4046.9) / 10) * 10).toLocaleString('en-US')} m²` : `${n.toFixed(2)} acres`)
/** A spot on earth that somebody picked on the map to move to, until they are asked what to put there. */
export const going: { to: { lat: number; lon: number } | null } = { to: null }
/** Takes the lot at a spot, for whoever has no house yet. The server says whether it can be had, and what it costs. */
export async function claimLot(at: Where) {
  await settled()
  const { price } = await call<{ price: number }>('POST', '/api/claims', at)
  if (price) await recount()
  note(price ? `This land is yours now  −$${price}` : 'This land is yours now')
}
