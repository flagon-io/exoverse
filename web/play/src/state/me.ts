/**
 * Who plays here, as whoever signed in with this browser. What a player owns is kept here and there, and the newer one counts.
 */
import { useSyncExternalStore } from 'react'
import type { Me } from '@/rules/base/answers'
import { CARRIED, type Carried, type Kept, LEFTOVERS, LOCAL, NOWHERE, startedOver, TOLD } from '@/rules/story/carried'
import type { Looks } from '@/rules/people/looks'
import { call, onChanged, onShownOut } from './live'
import { hush, load, onSaved, save } from '@/engine/base/storage'
import { forgetPostcard } from './postcard'
import { forgetSeen } from './seen'
import { forgetTracings } from './tracings'
import { tellLater } from './news'
import { resend } from './unsent'
import { wish } from '@/engine/base/wishes'

const [LAST, TIMES] = ['house:me', 'house:times']
let state: Me | null = null
const listeners = new Set<() => void>()
export const me = () => state
export const useMe = () => useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), me, me)
const set = (next: Me) => {
  state = next
  save(LAST, { ...next, kept: {}, email: undefined, minor: undefined }, localStorage)
  listeners.forEach((l) => l())
}
/** Where one lives, if that isn't the house one's own world is laid out from. */
export const nest = () => (state?.home && state.home.plot !== 'house' ? state.home : null)

// ---------- what goes along ----------
const times = () => load<Partial<Record<Carried, number>>>(TIMES, localStorage) ?? {}
let waiting: Kept = {}
let timer: ReturnType<typeof setTimeout> | undefined
const send = (keepalive = false) => {
  clearTimeout(timer)
  timer = undefined
  const what = waiting
  if (!state || !Object.keys(what).length) return Promise.resolve()
  waiting = {}
  // whatever came later stays on top of what could not be sent
  return call('PUT', '/api/me/kept', what, { keepalive }).then(() => {}).catch(() => void (waiting = { ...what, ...waiting }))
}
/** Newer than what the server had, also on a computer whose clock is behind. */
function hold(key: Carried, value: unknown, at = Math.max(Date.now(), (times()[key] ?? 0) + 1)) {
  waiting[key] = { value, at }
  save(TIMES, { ...times(), [key]: at }, localStorage)
  timer ??= setTimeout(send, 8000)
}

/** Has the server know everything one owns by now, before it is asked for something that costs money. */
export const flush = () => send()

/** Has this browser forget what is told from the front door of a home one doesn't live in any more. The server knows what belongs to the new one. */
export function forgetPlace() {
  const when = times()
  for (const k of LOCAL) localStorage.removeItem(k), delete when[k], delete waiting[k]
  localStorage.setItem(TIMES, JSON.stringify(when))
}
let moving = false
let leaving = false
/** Moves somewhere without being told that one has moved. */
export async function stayPut(work: () => Promise<unknown>) {
  moving = true
  await work().catch((e) => { moving = false; throw e })
}
/** What to say to somebody whose home has changed without them doing it. */
export const newsOf = (was: Me['household'], now: Me['household']) =>
  !was ? '' : was.mine ? ((now?.barred ?? 0) > (was.barred ?? 0) ? 'An admin took your home off the street. Another one stands there, and the Editor says why' : '') : now?.owner === was.owner ? `${was.name} has moved house, and you came along` : `You don’t live with ${was.name} any more`

/** Finds out who plays, and brings their things, before anything reads them. */
let brought: Promise<void> | null = null
let heard = false
/** Whether the server has said who this is, or it is only what this browser remembers: that leaves out the email. */
export const sure = () => heard
export const askAgain = async () => set(await call<Me>('GET', '/api/me'))
export const bringMe = () => (brought ??= bring())
async function bring() {
  const last = load<Me>(LAST, localStorage)
  const now = await call<Me>('GET', '/api/me', undefined, { signal: AbortSignal.timeout(10_000) }).catch(() => null)
  state = now ?? last
  if (!now) return
  heard = true
  // someone else played in this browser before
  if (last && last.id !== now.id) {
    for (const k of [...CARRIED, ...LEFTOVERS, TIMES]) localStorage.removeItem(k), sessionStorage.removeItem(k)
    void forgetTracings()
    void forgetPostcard()
    void forgetSeen()
  }
  // they live somewhere else since this browser was last here
  else if (last?.household !== undefined && last.household?.stands !== now.household?.stands) {
    forgetPlace()
    tellLater(newsOf(last.household, now.household))
  }
  const when = times()
  if (startedOver(now.kept, when)) {
    // where this browser last stood belongs to the game before, also if it told the server so a moment ago
    for (const k of LEFTOVERS) localStorage.removeItem(k), sessionStorage.removeItem(k)
    for (const key of CARRIED) if (key !== TOLD) now.kept[key] = { value: NOWHERE[key], at: Date.now() }
    wish({ god: false })
  }
  for (const key of CARRIED) {
    const [there, here] = [now.kept[key], localStorage.getItem(key)]
    if (key === TOLD) {
      // the server counts that one itself
      if (there) save(key, there.value, localStorage)
      else localStorage.removeItem(key)
    } else if (there && there.at > (when[key] ?? 0)) {
      save(key, there.value, localStorage)
      when[key] = there.at
      save(TIMES, when, localStorage)
    } else if (here && (when[key] ?? 1) > (there?.at ?? 0)) hold(key, JSON.parse(here), when[key])
  }
  set(now)
  onSaved((key, value) => key !== TOLD && (CARRIED as readonly string[]).includes(key) && hold(key as Carried, value))
  addEventListener('pagehide', () => send(true))
  void resend()
  const again = () => void call<Me>('GET', '/api/me').then(async (next) => {
    if (moving) return
    if (!state || next.household?.stands === state.household?.stands) return set(next)
    // the world on this page is laid out from a house that they don't live in any more
    moving = true
    const { rehomed } = await import('./reset')
    rehomed(location.pathname, newsOf(state.household, next.household))
  }, () => {})
  onChanged('people', again)
  onShownOut(() => { if (!leaving) leave('/login?out') })
}

// ---------- changes ----------
export async function changeMe(change: { name?: string; looks?: Looks; home?: string }) {
  await call('PATCH', '/api/me', change)
  if (state) set({ ...state, ...(change.name && { name: change.name }), ...(change.looks && { looks: change.looks }) })
  if (change.home) set(await call<Me>('GET', '/api/me'))
}
/** Signs this browser out. What was not sent yet goes first, and the next one who plays here finds nothing. */
export async function signOut() {
  await flush()
  await resend()
  await call('POST', '/api/signout')
  leave('/')
}
/** Deletes one's account. word: the password, or the username of whoever never had one. */
export async function leaveForGood(word: string) {
  // the server closes every line of theirs, and this page is to say why
  leaving = true
  try {
    await flush()
    const { until } = await call<{ until?: number }>('POST', '/api/me/leave', { word })
    leave(`/login?leaves=${until ?? ''}`)
  } catch (e) {
    leaving = false
    throw e
  }
}
/** Has this browser forget who was here. */
function leave(to: string) {
  hush()
  for (const k of Object.keys(localStorage)) if (k.startsWith('house:') && k !== 'house:wishes') localStorage.removeItem(k)
  sessionStorage.clear()
  // a browser that takes long over it keeps nobody here
  void Promise.race([Promise.all([forgetTracings(), forgetPostcard(), forgetSeen()]), new Promise((done) => setTimeout(done, 800))]).then(() => location.replace(to))
}
