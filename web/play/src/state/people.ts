/** The others who live in this world, and whether they are about. */
import { useSyncExternalStore } from 'react'
import type { Somebody } from '@/rules/base/answers'
import { PARTY } from '@/rules/play/party'
import { call, onChanged } from './live'
import { fellow } from './party'

let all: Somebody[] = []
let stop: (() => void) | null = null
const listeners = new Set<() => void>()
const load = () => void call<Somebody[]>('GET', '/api/people').then((p) => ((all = p), listeners.forEach((l) => l())), () => {})
export const people = () => all
/** What a name over a head is written on: gold for whoever looks after this world, a color of its own for one's party, and white for everybody else. */
export const plate = (who: string) => (all.find((p) => p.id === who)?.admin ? '#ffd23f' : fellow(who) ? PARTY : '#ffffff')
/** Whether somebody is a friend, is in one's party, or lives in the same home as oneself. */
export function close(who: string, self: string | undefined) {
  const [they, one] = [all.find((p) => p.id === who), all.find((p) => p.id === self)]
  return fellow(who) || !!they && (they.tie === 'friend' || (!!one && (they.with ?? they.id) === (one.with ?? one.id)))
}
export function watchPeople(l: () => void) {
  listeners.add(l)
  load()
  if (!stop) {
    // everybody hears of it at once, and they needn't all ask at once
    let soon: ReturnType<typeof setTimeout> | undefined
    const later = () => void (soon ??= setTimeout(() => ((soon = undefined), load()), Math.random() * 1500))
    const off = [onChanged('people', load), onChanged('about', later)]
    stop = () => (clearTimeout(soon), off.forEach((f) => f()))
  }
  return () => {
    listeners.delete(l)
    if (listeners.size) return
    stop?.()
    stop = null
  }
}
export const usePeople = () => useSyncExternalStore(watchPeople, people, people)
