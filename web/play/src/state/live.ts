'use client'
/** The line to the server: what the devices do, and word of everything that changed. */
import { heardAt } from '@/rules/base/clock'
import { asking } from './ahead'
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import type { HouseEvent, Message, Said } from '@/rules/base/answers'
import type { Hub, States } from '@/rules/home/hub'

type Hello = { kind: 'hello'; real: boolean; states: States }
type What = 'followups' | 'layouts' | 'lab' | 'world' | 'people' | 'about' | 'outposts' | 'finds' | 'story' | 'offer' | 'unread' | 'brought'
export type Line = 'opening' | 'open' | 'lost'

let source: EventSource | null = null
let users = 0
let line: Line = 'opening'
let real = false
let known: States = {}
let report: (states: States) => void = () => {}
const lines = new Set<() => void>()
const changed = new Set<(what: What | 'all') => void>()
const events = new Set<(e: HouseEvent) => void>()
const ears = new Set<(l: Said) => void>()
let shown: () => void = () => {}
const setLine = (next: Line) => {
  if (next === line) return
  line = next
  lines.forEach((l) => l())
}

function open() {
  source = new EventSource('/api/stream')
  source.onmessage = ({ data }) => {
    const m = JSON.parse(data as string) as Message | Hello
    if (m.kind === 'hello') {
      real = m.real
      known = m.states
      setLine('open')
      report(m.states)
      changed.forEach((l) => l('all')) // whatever happened while the line was down
    } else if (m.kind === 'states') {
      known = { ...known, ...Object.fromEntries(Object.entries(m.states).map(([id, s]) => [id, { ...known[id], ...s }])) }
      report(m.states)
    } else if (m.kind === 'changed') changed.forEach((l) => l(m.what))
    else if (m.kind === 'said') ears.forEach((l) => l(m.said))
    else if (m.kind === 'out') shown()
    else events.forEach((l) => l(m.event))
  }
  source.onerror = () => {
    setLine('lost')
    // the browser tries again by itself, except after an answer that isn't a stream
    if (source?.readyState === EventSource.CLOSED) setTimeout(() => users && source?.readyState === EventSource.CLOSED && open(), 5000)
  }
}
/** Keeps the line open for as long as someone uses it. */
function use() {
  if (!users++) open()
  return () => {
    if (--users) return
    source?.close()
    source = null
    line = 'opening'
  }
}

/** The house's own hub, seen from a page. */
export const live: Hub = {
  get real() {
    return real
  },
  watch(tell) {
    report = tell
    if (Object.keys(known).length) tell(known)
    const stop = use()
    return () => {
      report = () => {}
      stop()
    }
  },
  set: (id, change) => call('POST', `/api/devices/${encodeURIComponent(id)}`, change),
}

const subscribeLine = (l: () => void) => {
  lines.add(l)
  return () => void lines.delete(l)
}
export const useLine = () => useSyncExternalStore(subscribeLine, () => line, () => 'opening' as Line)
export function useEvents(on: (e: HouseEvent) => void) {
  useEffect(() => {
    events.add(on)
    return () => void events.delete(on)
  }, [on])
}
/** Calls back for every line of the chat that one gets to hear, one's own included. */
export function onSaid(then: (l: Said) => void) {
  ears.add(then)
  const stop = use()
  return () => {
    ears.delete(then)
    stop()
  }
}
/** What to do when an admin signs one out. */
export const onShownOut = (then: () => void) => void (shown = then)
/** Calls back when something was changed, here or in another window. */
export function onChanged(what: What, then: () => void) {
  const l = (w: What | 'all') => (w === what || w === 'all') && then()
  changed.add(l)
  const stop = use()
  return () => {
    changed.delete(l)
    stop()
  }
}

/** Asks the server; throws with its reason when it says no. */
export async function call<T = void>(method: string, url: string, body?: unknown, more?: RequestInit): Promise<T> {
  const { r, asked } = await asking(url, { method, ...(body !== undefined && { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }), ...more })
  // an answer that the browser had kept says when it was written, and that may be long ago
  if (/no-store/.test(r.headers?.get('cache-control') ?? '')) heardAt(r.headers.get('date'), asked)
  if (!r.ok) {
    const no = (await r.json().catch(() => null)) as { error?: string; field?: string } | null
    // field: which part of a form it is about
    throw Object.assign(new Error(no?.error ?? `The server answered ${r.status}`), { status: r.status, field: no?.field })
  }
  return (r.status === 204 ? undefined : await r.json()) as T
}
/** Something from the server, fetched again when it changes. */
export function useServer<T>(url: string, what?: What) {
  const [state, set] = useState<{ data?: T; error?: string }>({})
  const load = useCallback(
    () =>
      call<T>('GET', url).then(
        (data) => set({ data }),
        (e: Error) => set((s) => ({ ...s, error: e.message })),
      ),
    [url],
  )
  useEffect(() => {
    void load()
    return what && onChanged(what, () => void load())
  }, [load, what])
  return { ...state, load }
}
