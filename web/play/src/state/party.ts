/** One's party: who is in it and where they are, and who asks one into theirs. */
import { useEffect, useSyncExternalStore } from 'react'
import type { Party } from '@/rules/base/answers'
import { call, onChanged } from './live'

/** How often to ask where they are, in milliseconds. Whoever is close by is seen anyway. */
const OFTEN = 8000
const NONE: Party = { people: [], asked: [], bids: [], most: 8 }
let state: Party = NONE
let stop: (() => void) | null = null
const listeners = new Set<() => void>()
export const party = () => state
let asked = 0
const load = () => {
  // an answer that was overtaken by a newer one is old
  const n = ++asked
  return call<Party>('GET', '/api/party').then((p) => { if (n === asked) (state = p, listeners.forEach((l) => l())) }, () => {})
}
/** Whether somebody is in one's party. */
export const fellow = (who: string) => state.people.length > 1 && state.people.some((p) => p.id === who)
/** How far off the others of it are who are off the earth like oneself, by account: who draws them knows that sooner than the server says it. */
let offs = new Map<string, number | 'aboard'>()
export const offOf = (who: string) => offs.get(who)
export const tellOffs = (all: typeof offs) => void (offs = all)
const watch = (l: () => void) => {
  listeners.add(l)
  if (!stop) {
    const off = [onChanged('people', () => void load()), onChanged('about', () => void (state.id && load()))]
    const t = setInterval(() => { if (!document.hidden && (state.people.length > 1 || state.bids.length)) void load() }, OFTEN)
    stop = () => (clearInterval(t), off.forEach((f) => f()))
    void load()
  }
  return () => {
    listeners.delete(l)
    if (listeners.size) return
    stop?.()
    stop = null
  }
}
export const useParty = () => useSyncExternalStore(watch, party, party)
/** For whoever draws the world. */
export const watchParty = watch
/** Has something happen to it, and looks at what came of it. */
export const withParty = async (method: 'PUT' | 'DELETE', path = '') => { await call(method, `/api/party${path}`); await load() }
/** Looks again when a page opens that shows it. */
export const useFreshParty = () => { useEffect(() => void load(), []); return useParty() }
