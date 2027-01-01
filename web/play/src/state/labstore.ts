/** One's own lab: what stands in it now, for the game, and the way to put something new into it, for the Editor. What is tried out is kept with the layouts, and is nobody's business here. */
import { useSyncExternalStore } from 'react'
import { laid } from '@/rules/lab/labwork'
import type { Item, Layout } from '@/rules/home/layout'
import { call, onChanged } from './live'

let now: Layout | null = null
let items: Item[] = laid(null)
let raw = 'null'
let asked: Promise<void> | null = null
const listeners = new Set<() => void>()

function take(data: Layout | null) {
  const next = JSON.stringify(data)
  if (next === raw) return
  ;[raw, now, items] = [next, data, laid(data)]
  for (const l of [...listeners]) l()
}
const load = () => call<{ data: Layout | null }>('GET', '/api/lab').then((l) => take(l.data), () => {}) // as it was last seen, then
/** Gets it from the server, once. Whoever is about to go there is glad to have it by then. */
export const loadLab = () => (asked ??= load())
/** Everything that stands in one's lab. The same list until something changes. */
export const labItems = () => items
/** Tells whoever shows it when it changes, here or on another screen. Returns the way to stop. */
export function watchLab(then: () => void): () => void {
  listeners.add(then)
  const stop = onChanged('lab', () => void (asked = load()))
  void loadLab()
  return () => { listeners.delete(then); stop() }
}
/** Puts it into the lab. Null is for the way it came. */
export async function putIntoLab(data: Layout | null) {
  await call('PUT', '/api/lab', { data })
  take(data)
}
/** What is different about it now, for a page that shows it. */
export const useLab = () => useSyncExternalStore(watchLab, () => now, () => now)
