/**
 * What somebody has changed and the server has not confirmed. It is sent all the time, but a browser only finishes 64 KB of it once a page is
 * left, all requests together, and one big home is more than that. So whatever is open then stays in this browser and is sent the next time.
 * Never over something newer: the server refuses whatever wasn't made from what it has.
 */
import { call } from './live'
import { me } from './me'
import { load, save } from '@/engine/base/storage'

type Change = Record<string, unknown>
/** revision: what the server had before the first of them. */
type Held = { who?: string; revision: number; changes: Change[] }
const AT = 'house:unsent:'
export const MOVED = 'This was changed somewhere else as well. What you did here last may be missing'
const held = new Map<string, Held>()
let going = false
const write = (url: string) => {
  const h = held.get(url)
  if (h) save(AT + url, h, localStorage)
  else localStorage.removeItem(AT + url)
}
// before anybody else hears of it: whatever they hold on the way out is written down at once
globalThis.addEventListener?.('pagehide', () => { going = true; for (const url of held.keys()) write(url) }, true)
globalThis.addEventListener?.('pageshow', () => void (going = false))

/** From the moment on that somebody has changed something, and before it is sent. Gives back what to let go of. */
export function hold(url: string, revision: number, change: Change): Change {
  const h = held.get(url) ?? { who: me()?.id, revision, changes: [] }
  const last = h.changes.at(-1)
  if (last && Object.keys({ ...last, ...change }).every((k) => last[k] === change[k])) return last
  h.changes.push(change)
  held.set(url, h)
  if (going) write(url)
  return change
}
/** The server has it, and this is its revision now; or, without one, it is not to be sent again. */
export function release(url: string, change: Change, revision?: number) {
  const h = held.get(url)
  // a request that breaks off because the page goes has not failed
  if (!h || (going && revision === undefined)) return
  h.changes = h.changes.filter((c) => c !== change)
  h.revision = revision ?? h.revision
  if (!h.changes.length) held.delete(url)
  if (going) write(url)
}

/** The same but for the order, and for what the server leaves out because it is empty. */
export function alike(a: unknown, b: unknown): boolean {
  const none = (v: unknown) => !v || (Array.isArray(v) && !v.length)
  if (a === b || (none(a) && none(b))) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false
  const [x, y] = [a as Change, b as Change]
  if (Array.isArray(a) && a.length !== (b as unknown[]).length) return false
  return Object.keys({ ...x, ...y }).every((k) => alike(x[k], y[k]))
}
type There = { revision: number; name?: string; off?: string[]; form?: unknown; data?: unknown; plan?: { craft?: unknown } }
/** What the server has now, or nothing if it is gone. */
async function there(url: string): Promise<There | null> {
  const layout = url.match(/^(\/api\/layouts)\/([^?]+)(.*)$/)
  if (layout) return (await call<(There & { id: string })[]>('GET', layout[1] + layout[3])).find((l) => l.id === layout[2]) ?? null
  return call<There>('GET', url).catch((e: { status?: number }) => { if (e.status === 404) return null; throw e })
}
const has = (t: There, c: Change) =>
  (!('form' in c) || alike(t.form, c.form)) && (!('craft' in c) || alike(t.plan?.craft, c.craft)) && (!('data' in c) || alike(t.data, c.data)) &&
  (!('off' in c) || alike([...(t.off ?? [])].sort(), [...(c.off as string[])].sort())) && (!('name' in c) || t.name === (c.name as string).trim())

/** Sends one of them. Says why if that can't be done any more, and throws if it can be tried again. */
async function deliver(url: string, h: Held): Promise<string> {
  for (let n = 0; n < 5; n++) {
    const now = await there(url)
    if (!now) return ''
    // what was on its way when the page went may have come through after all
    const came = now.revision - h.revision
    if (came > h.changes.length && has(now, Object.assign({}, ...h.changes) as Change)) return '' // and somebody went on from there
    if (came < 0 || came > h.changes.length || (came && !has(now, Object.assign({}, ...h.changes.slice(0, came)) as Change))) return MOVED
    let { revision } = now
    try {
      for (const c of h.changes.slice(came)) ({ revision } = await call<{ revision: number }>('PUT', url, { revision, ...c }))
      return ''
    } catch (e) {
      const { status = 0, message } = e as Error & { status?: number }
      if (status === 409) continue // the page that was left got there first, or somebody else did
      if ([400, 402, 404, 413, 422].includes(status)) return `What you did here last could not be saved. ${message}`
      throw e
    }
  }
  return MOVED
}
const busy = new Map<string, Promise<unknown>>()
/** Sends what this browser still has of that, before anybody reads it. Says what there is to know about it. */
export async function settle(of: (url: string) => boolean, tell = true): Promise<string> {
  let said = ''
  for (const key of Object.keys(localStorage).filter((k) => k.startsWith(AT) && of(k.slice(AT.length)))) {
    const url = key.slice(AT.length)
    await busy.get(url)?.catch(() => {})
    const raw = localStorage.getItem(key)
    const h = load<Held>(key, localStorage)
    if (!raw || !h) continue
    // it may have been written anew since, by another page that was left
    const forget = () => void (localStorage.getItem(key) === raw && localStorage.removeItem(key))
    if (h.who && me() && h.who !== me()!.id) { forget(); continue }
    const work = deliver(url, h)
    busy.set(url, work)
    try {
      const why = await work
      if (!why || tell) forget()
      said ||= why
    } finally {
      busy.delete(url)
    }
  }
  return said
}
/** As soon as the game is there. What can't be sent waits for whoever opens it, to be told. */
export const resend = () => settle(() => true, false).catch(() => '')
