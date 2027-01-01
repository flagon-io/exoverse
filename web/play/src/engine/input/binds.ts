/** The keys somebody has picked for themselves. A key of theirs is told to the rest of the game as the usual one, before anything else hears of it. */
import { useSyncExternalStore } from 'react'
import { bind, type Binds, capOf, keyed, keyFor, meant } from '@/rules/base/binds'
import { load, save } from '@/engine/base/storage'

const KEY = 'house:keys'
let binds: Binds = typeof window === 'undefined' ? {} : (load<Binds>(KEY, localStorage) ?? {})
const none: Binds = {}
const listeners = new Set<() => void>()
const put = (b: Binds) => { binds = b; save(KEY, b, localStorage); listeners.forEach((l) => l()) }
export const rebind = (usual: string, code: string) => put(bind(binds, usual, code))
export const usualKeys = () => put({})
export const useBinds = () => useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), () => binds, () => none)
/** What to press for something, by its usual key. */
export const useCap = (usual: string) => capOf(keyFor(useBinds(), usual))
/** A hint, with the keys that somebody uses. */
export const useKeyed = () => { const b = useBinds(); return (text: string) => keyed(b, text) }

/** While a key is being picked, the next one goes there and nowhere else. */
let picking: ((code: string) => void) | null = null
export function pickKey(then: (code: string) => void) {
  picking = then
  return () => { if (picking === then) picking = null }
}
function hear(e: KeyboardEvent) {
  if (!e.isTrusted) return
  if (picking) {
    e.preventDefault()
    e.stopImmediatePropagation()
    if (e.type === 'keydown' && !e.repeat) picking(e.code)
    return
  }
  // with Ctrl, Alt and the like it is a word to the browser, and whoever writes means the letter
  if (e.metaKey || e.altKey || (e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return
  const code = meant(binds, e.code)
  if (code === e.code) return
  e.stopImmediatePropagation()
  if (!code) return
  const { key, repeat, shiftKey, ctrlKey } = e
  if (!(e.target ?? window).dispatchEvent(new KeyboardEvent(e.type, { code, key, repeat, shiftKey, ctrlKey, bubbles: true, cancelable: true }))) e.preventDefault()
}
if (typeof window !== 'undefined') for (const type of ['keydown', 'keyup'] as const) addEventListener(type, hear, true)
