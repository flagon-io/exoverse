/** The quest that somebody has put first, for the list at the edge of the screen. It is only a wish, so it stays in this browser. */
import { useSyncExternalStore } from 'react'
import { once } from '@/engine/base/once'
import { load, save } from '@/engine/base/storage'

const KEY = 'house:first'
const own = once('track', () => ({ id: load<string>(KEY, localStorage), listeners: new Set<() => void>() }))
/** Puts one first, or none. */
export function putFirst(id: string | null) {
  own.id = id
  save(KEY, id, localStorage)
  own.listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => (own.listeners.add(l), () => void own.listeners.delete(l))
export const useFirst = () => useSyncExternalStore(subscribe, () => own.id, () => null)
