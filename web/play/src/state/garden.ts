/** The beds a player has put down, and what is meant to grow in them. It stays in this browser, and what really grows is part of the story. */
import { useSyncExternalStore } from 'react'
import type { Where } from '@/rules/base/answers'
import type { Planting } from '@/rules/things/garden'
import { load, save } from '@/engine/base/storage'

/** A bed that was put down while playing. */
export type Laid = { id: string; at: Where; turn: number; w: number; d: number }
export type Garden = { laid: Laid[]; seed: string; /** What is meant to grow where, by bed and by square. */ plan: Record<string, Record<number, Planting[]>> }
const KEY = 'house:garden'
let state: Garden = { laid: [], seed: 't', plan: {}, ...load<Partial<Garden>>(KEY, localStorage) }
const listeners = new Set<() => void>()
export const garden = () => state
export function tend(change: Partial<Garden>) {
  state = { ...state, ...change }
  save(KEY, state, localStorage)
  listeners.forEach((l) => l())
}
/** Says what is meant to grow in a square. */
export function mean(bed: string, square: number, what: Planting[]) {
  const { [square]: _, ...rest } = state.plan[bed] ?? {}
  tend({ plan: { ...state.plan, [bed]: what.length ? { ...rest, [square]: what } : rest } })
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
export const useGarden = () => useSyncExternalStore(subscribe, garden)
