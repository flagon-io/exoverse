/** The quest that somebody has put first, for the list at the edge of the screen. It is only a wish, so it stays in this browser. */
import { useSyncExternalStore } from 'react'
import { once } from '@/engine/base/once'
import { load, save } from '@/engine/base/storage'
import { wishes } from '@/engine/base/wishes'
import { wayTo } from '@/rules/space/range'
import { QUESTS } from '@/rules/story/story'
import { isSide } from '@/rules/story/tree'
import { story } from './story'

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
/** Whether a quest can wait for the main story, and is not the one that whoever plays has put first. */
export function waits(id: string) {
  const q = QUESTS.find((o) => o.id === id)
  return !!q && isSide(q) && !(own.id && wayTo(story(), own.id)?.id === id)
}
/** Whether a quest stays off the screen: it can wait, and whoever plays would rather not see those. What they have put first always shows. */
export const quiet = (id: string) => !wishes().sides && waits(id)
