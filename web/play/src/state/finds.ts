'use client'
/** What everybody has found on other worlds, and writing down something new. */
import { useSyncExternalStore } from 'react'
import type { Found } from '@/rules/base/answers'
import { bodyNamed } from '@/rules/space/planets'
import { ALL_OF_IT, type Find, findsOn } from '@/rules/space/species'
import { note } from './game'
import { call, onChanged } from './live'
import { feat } from './purse'
import { recount } from './story'

let state = new Map<string, Found>()
const listeners = new Set<() => void>()
const load = () => call<Found[]>('GET', '/api/finds').then((all) => { state = new Map(all.map((f) => [f.id, f])); listeners.forEach((l) => l()) }, (e: Error) => console.warn('No finds:', e.message))
let users = 0
let stop = () => {}
export function watchFinds(l: () => void) {
  listeners.add(l)
  if (!users++) {
    void load()
    stop = onChanged('finds', () => void load())
  }
  return () => {
    listeners.delete(l)
    if (!--users) stop()
  }
}
export const finds = () => state
const NONE = new Map<string, Found>()
export const useFinds = () => useSyncExternalStore(watchFinds, finds, () => NONE)
/** On their way to the server, so that nothing is sent twice. */
const sent = new Set<string>()
const SAYS = { world: 'New world', plant: 'New plant', beast: 'New animal' } as const

/** Writes down what one sees, if nobody has yet, and pays for it. */
export function record(all: Find[], first: () => void) {
  const fresh = all.filter((f) => !state.has(f.id) && !sent.has(f.id))
  if (!fresh.length) return
  for (const f of fresh) sent.add(f.id)
  call<Find[]>('POST', '/api/finds', fresh.map((f) => f.id)).then(async (made) => {
    await load()
    if (!made.length) return
    first()
    void recount()
    for (const f of made) {
      feat('found', 1)
      note(`${SAYS[f.what]}: ${f.name}  +$${f.worth}`)
    }
    const b = bodyNamed(made[0].id.split('/')[0])!
    if (findsOn(b).every((f) => state.has(f.id))) {
      note(`Everything on ${b.name} is written down  +$${ALL_OF_IT}`)
    }
  }).catch((e: Error) => note(`Not written down: ${e.message}`, 'space')).finally(() => fresh.forEach((f) => sent.delete(f.id)))
}
