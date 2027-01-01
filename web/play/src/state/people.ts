/** Those whom one has something to do with, and whether they are about; and what whoever one runs into looks like. Nobody gets a list of everybody. */
import { useSyncExternalStore } from 'react'
import type { Face, Somebody } from '@/rules/base/answers'
import { PARTY } from '@/rules/play/party'
import { call, onChanged } from './live'
import { fellow } from './party'

let all: Somebody[] = []
let stop: (() => void) | null = null
const listeners = new Set<() => void>()
const load = () => void call<Somebody[]>('GET', '/api/people').then((p) => ((all = p), listeners.forEach((l) => l())), () => {})
/** Somebody changed, and nobody says who. */
const again = () => (load(), want(faces.keys()))
export const people = () => all

/** Who has been seen here, by their ids. null: the server knows nobody like that. */
const faces = new Map<string, Face | null>()
const wanted = new Set<string>()
let asking: ReturnType<typeof setTimeout> | undefined
/** As many as the server tells of at once, and as many as are remembered. */
const [AT_ONCE, KEPT] = [100, 600]
function want(ids: Iterable<string>) {
  for (const id of ids) wanted.add(id)
  // whoever comes around a corner comes with others
  if (wanted.size) asking ??= setTimeout(ask, 60)
}
/** One question at a time: those who draw look for a face in every picture, so it is wanted again until it is there. */
function ask() {
  const some = [...wanted].slice(0, AT_ONCE)
  call<Face[]>('GET', `/api/faces?who=${some.join()}`).then((got) => {
    if (faces.size > KEPT) faces.clear()
    for (const id of some) {
      faces.set(id, got.find((f) => f.id === id) ?? null)
      wanted.delete(id)
    }
    asking = undefined
    want([])
    listeners.forEach((l) => l())
  }, () => void (asking = setTimeout(ask, 10_000)))
}
/** What is known of somebody by seeing them. If that is nothing yet it is asked for, and those who watch people hear of it. */
export function face(who: string): Face | undefined {
  const known = all.find((p) => p.id === who) ?? faces.get(who)
  if (known === undefined) want([who])
  return known ?? undefined
}
/** The names of those one has to do with or has seen here. */
export const names = () => [...new Map([...[...faces.values()].filter((f) => f !== null), ...all].map((p) => [p.id, p])).values()]
/** What a name over a head is written on: gold for whoever looks after this world, a color of its own for one's party, and white for everybody else. */
export const plate = (who: string) => (face(who)?.admin ? '#ffd23f' : fellow(who) ? PARTY : '#ffffff')
/** Whether somebody is a friend, is in one's party, or lives in the same home as oneself. */
export const close = (who: string, self: string | undefined) => fellow(who) || all.find((p) => p.id === who)?.tie === 'friend' || housemate(who, self)
/** Whether somebody lives in the same home as oneself. */
export function housemate(who: string, self: string | undefined) {
  const [they, one] = [all.find((p) => p.id === who), all.find((p) => p.id === self)]
  return !!they && !!one && (they.with ?? they.id) === (one.with ?? one.id)
}
export function watchPeople(l: () => void) {
  listeners.add(l)
  load()
  if (!stop) {
    // everybody hears of it at once, and they needn't all ask at once
    let soon: ReturnType<typeof setTimeout> | undefined
    const later = () => void (soon ??= setTimeout(() => ((soon = undefined), again()), Math.random() * 1500))
    const off = [onChanged('people', again), onChanged('about', later)]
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
