/** What a player owns. Money, and what was bought with it, is counted by the server along with the story; what one is proud of stays here. */
import { useSyncExternalStore } from 'react'
import { type Ware, WARES, type Work } from '@/rules/story/money'
import type { Ride } from '@/rules/things/vehicles'
import { note } from './game'
import { god } from './god'
import { once } from '@/engine/base/once'
import { load, save } from '@/engine/base/storage'
import { deed, onStory, story } from './story'

type Own = { best: Record<string, number>; /** Knocked over, longest flight in seconds, rides given. */ feats: Record<string, number> }
export type Purse = Own & { cash: number; rides: Ride[]; jetpack: boolean }
const KEY = 'house:purse'
const { best = {}, feats = {} } = load<Partial<Own>>(KEY, localStorage) ?? {}
let own: Own = { best, feats }
let all: Purse | null = null
export const purse = (): Purse => {
  const { cash, rides, jetpack } = story()
  if (all?.cash !== cash || all.rides !== rides || all.jetpack !== jetpack) all = { ...own, cash, rides, jetpack }
  return all
}
const listeners = once('purse', () => new Set<() => void>())
export function setPurse(change: Partial<Own>) {
  own = { ...own, ...change }
  all = null
  if (!god()) save(KEY, own, localStorage)
  listeners.forEach((l) => l())
}
/** Money for something one did. Says so if that was too much of it for an hour, and returns whether it was paid. */
export function earn(by: Work, cash: number): boolean {
  if (deed({ do: 'earn', by, cash: Math.round(cash) })) return true
  note('That is all the money there is around here for now. Come back in an hour', 'coin')
  return false
}
/** Pays for something that is gone afterwards. False if there is not enough. */
export const pay = (cash: number): boolean => !!deed({ do: 'pay', cash })
export const buy = (ware: Ware): boolean => !!deed({ do: 'buy', ware })
export const priceOf = (ware: Ware) => WARES[ware]
export const feat = (name: string, value: number, most = false) => setPurse({ feats: { ...own.feats, [name]: most ? Math.max(own.feats[name] ?? 0, value) : (own.feats[name] ?? 0) + value } })
const subscribe = (l: () => void) => {
  listeners.add(l)
  const stop = onStory(l)
  return () => (listeners.delete(l), stop())
}
export const usePurse = () => useSyncExternalStore(subscribe, purse)
