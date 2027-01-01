/** The shops, bars and the like that one has been in, the latest first. It stays in this browser, and goes when one moves, since spots are told from one's own front door. */
import type { Where } from '@/rules/base/answers'
import type { Trade } from '@/rules/earth/brands'
import { once } from '@/engine/base/once'
import { load, save } from '@/engine/base/storage'

export type Visited = { id: string; name: string; trade: Trade; at: Where }
const KEY = 'house:been'
const MOST = 60
const own = once('visited', () => ({ all: null as Visited[] | null }))
export const visited = (): Visited[] => (own.all ??= load<Visited[]>(KEY, localStorage) ?? [])
/** Somebody is in it now. */
export function visiting(o: Visited) {
  const all = visited()
  if (all[0]?.id === o.id) return
  own.all = [o, ...all.filter((v) => v.id !== o.id)].slice(0, MOST)
  save(KEY, own.all, localStorage)
}
