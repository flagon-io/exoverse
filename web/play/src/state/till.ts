/**
 * The counter of a shop: a list of what it sells, next to the game and not over it, so that whoever stands behind it stays in view. It is
 * open for as long as one stands there. What is on the list, and what comes of buying it, is up to whoever opens it: see stores.ts and
 * boutique.ts. How it looks is in AtTill.tsx.
 */
import { useSyncExternalStore } from 'react'
import type { Bought } from '@/rules/things/boutiques'
import type { ArticleId } from '@/rules/things/stock'
import type { Ride } from '@/rules/things/vehicles'
import { hud, letGo, resume } from './game'
import { once } from '@/engine/base/once'

/** What there is a picture of: something from the shops, from the stores on Exo, or one of the few that are neither. */
export type Shot = Bought | `a:${ArticleId | 'plug' | 'dog' | 'cat'}` | /** A drink in a bar: its color, and its glass. */ `d:${string}:${'mug' | 'short' | 'stem' | 'tall'}` | /** Something one drives. */ `r:${Ride}`
export type Row = {
  key: string
  name: string
  /** What it does, in one plain line. */
  say: string
  price: string
  /** What one of them costs, in dollars, and how many one could take. */
  each: number
  most: number
  shot?: Shot
  /** What is written over it, such as that this is what one came for. */
  mark?: string
  /** Why one can't have it, or nothing. */
  no: string
  /** Hands it over. says: what the keeper has to say about it. leave: the list goes away, since there is something to watch. */
  buy: (many: number) => { says?: string; leave?: boolean } | null
  /** Has a closer look at it. */
  look?: () => void
}
export type Counter = { name: string; band: string; ink: string; /** What the keeper says to begin with. */ says: string; rows: () => Row[]; /** Whether whoever opened it still stands at it. */ here: () => boolean; /** The sound of a list that is gone through, and of money that isn't there. */ tick?: (what: 'step' | 'no') => void }
type State = { open: Counter | null; at: number; many: number; says: string; /** Another number each time something was sold. */ sold: number }

const own = once('till', () => ({ state: { open: null, at: 0, many: 1, says: '', sold: 0 } as State, listeners: new Set<() => void>(), timer: 0, since: 0 }))
const set = (change: Partial<State>) => { own.state = { ...own.state, ...change }; own.listeners.forEach((l) => l()) }
const subscribe = (l: () => void) => (own.listeners.add(l), () => void own.listeners.delete(l))
export const till = () => own.state
export const useTill = () => useSyncExternalStore(subscribe, till, till)

const caught = () => { if (document.pointerLockElement) closeTill(false) }
export function openTill(open: Counter) {
  if (!open.rows().length) return
  clearInterval(own.timer)
  own.since = performance.now()
  set({ open, at: 0, many: 1, says: open.says })
  letGo()
  document.addEventListener('pointerlockchange', caught)
  // whoever walks off has left, and so has whoever opens a page or dies
  own.timer = window.setInterval(() => { if (!open.here()) closeTill(); else if (hud().over || hud().letter) closeTill(false) }, 200)
}
/** back: takes the mouse again. */
export function closeTill(back = true) {
  if (!own.state.open) return
  clearInterval(own.timer)
  document.removeEventListener('pointerlockchange', caught)
  set({ open: null })
  if (back && !hud().over) resume()
}
export function choose(at: number) {
  const all = own.state.open?.rows() ?? []
  if (!all.length) return
  const to = (at + all.length) % all.length
  if (to !== own.state.at) own.state.open!.tick?.('step'), set({ at: to, many: 1 })
}
export function count(by: number) {
  const { open, at, many } = own.state
  const row = open?.rows()[at]
  if (!row || row.most < 2) return
  // nobody has to count to what they can't pay
  const can = Math.max(1, row.most)
  open!.tick?.('step')
  set({ many: ((many - 1 + by + can) % can) + 1 })
}
export function buy() {
  const { open, at, many, sold } = own.state
  const row = open?.rows()[at]
  if (!open || !row) return
  if (row.no) return open.tick?.('no'), set({ says: row.no })
  const done = row.buy(Math.min(many, row.most))
  if (!done) return open.tick?.('no'), set({ says: 'That just went. Somebody was quicker.' })
  if (done.leave) return closeTill()
  set({ says: done.says ?? 'There you go.', sold: sold + 1, many: 1, at: Math.min(at, Math.max(0, open.rows().length - 1)) })
  if (!open.rows().length) closeTill()
}
/** How long somebody has been on their way out, by what their feet do and not by how far they get: there may be a wall behind them. */
let off = 0
export function tillWalk(forward: number, right: number, seconds: number) {
  if (!own.state.open) return void (off = 0)
  off = forward || right ? off + seconds * (forward < -0.3 ? 2 : 1) : 0
  if (off > 1) off = 0, closeTill()
}
/** A key, while the list is open. Returns whether it was meant for it: feet go on as they always do. */
export function tillKey(e: KeyboardEvent): boolean {
  const { open, at } = own.state
  if (!open || hud().over || hud().talk || e.ctrlKey || e.metaKey || e.altKey) return false
  const digit = /^Digit([1-9])$/.exec(e.code)
  const way = { ArrowUp: -1, ArrowDown: 1 }[e.code]
  const more = { ArrowLeft: -1, ArrowRight: 1 }[e.code]
  if (way) choose(at + way)
  else if (more) count(more)
  else if (digit) { if (+digit[1] <= open.rows().length) choose(+digit[1] - 1) }
  else if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'NumpadEnter') { if (!e.repeat && performance.now() - own.since > 450) buy() } // two quick presses are one wish, and not a golf club
  else if (e.code === 'KeyR') { if (!e.repeat) open.rows()[at]?.look?.() }
  else if (e.code === 'Escape' || e.code === 'KeyQ' || e.code === 'KeyX') { if (!e.repeat) closeTill() }
  else return false
  e.preventDefault()
  e.stopImmediatePropagation()
  return true
}
/** The wheel goes through the list. */
export const tillWheel = (by: number) => !!own.state.open && !hud().over && (choose(own.state.at + by), true)
