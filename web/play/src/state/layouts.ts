/** The saved layouts, which one is on, and the undo of the one being changed. Every change is saved by itself a moment later. */
import { useEffect, useSyncExternalStore } from 'react'
import type { SavedLayout } from '@/rules/base/answers'
import { EMPTY, type Layout } from '@/rules/home/layout'
import { type Owes, without } from '@/rules/home/priced'
import { call, onChanged } from './live'
import { hold, release, settle } from './unsent'

export type Store = {
  all: SavedLayout[]
  /** Whether the server has said what there is. */
  known: boolean
  /** The layout that is on; null for the house as it is. */
  active: string | null
  saving: boolean
  problem: string | null
  past: Layout[]
  future: Layout[]
}
/** How a home is furnished: that of the one somebody lives in, or of any other they have. */
function layoutsOf(home?: string) {
  const of = home ? `?home=${home}` : ''
  let s: Store = { all: [], known: false, active: null, saving: false, problem: null, past: [], future: [] }
  let pending: { id: string; data: Layout } | null = null
  /** What it all costs that isn't paid for, in the home somebody lives in. Nobody asks about a draft. */
  let costs: ((l: Layout) => Owes) | null = null
  /** With things in it that aren't paid for. It is only seen here, and the server gets the rest. */
  let trial: { id: string; data: Layout; saved: Layout } | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let queue: Promise<unknown> = Promise.resolve()
  const listeners = new Set<() => void>()
  const update = (change: Partial<Store>) => {
    s = { ...s, ...change }
    listeners.forEach((l) => l())
  }
  const say = (e: unknown) => update({ problem: e instanceof Error ? e.message : String(e) })
  const swap = (l: SavedLayout) => s.all.map((o) => (o.id === l.id ? l : o))
  /** What the server has, with what is not saved yet on top. */
  const withPending = (all: SavedLayout[]) => all.map((l) => {
    if (l.id === trial?.id) trial.saved = l.data
    const here = l.id === pending?.id ? pending : l.id === trial?.id ? trial : null
    return here ? { ...l, data: here.data } : l
  })
  /** As much of it as is paid for. */
  const paid = (data: Layout) => { const o = costs?.(data); return o?.total ? without(data, o) : data }

  const urlOf = (id: string) => `/api/layouts/${id}${of}`
  const mine = (url: string) => url.startsWith('/api/layouts/') && url.replace(/^[^?]*/, '') === of
  /** On its way out of here. Until the server has it, this browser remembers it. */
  const holding = ({ id, data }: { id: string; data: Layout }) => hold(urlOf(id), s.all.find((l) => l.id === id)?.revision ?? 0, { data: paid(data) })
  const load = () =>
    (s.saving ? Promise.resolve('') : settle(mine)).then((said) => call<SavedLayout[]>('GET', `/api/layouts${of}`).then((all) => {
      if (said) say(said)
      if (s.saving) return // an answer from before the change that is on its way
      update({ known: true, all: withPending(all), active: all.find((l) => l.on)?.id ?? null })
    })).catch(say)

  /** Sends what is waiting. One at a time, or the second would be refused for not knowing about the first. */
  function flush(keepalive = false) {
    clearTimeout(timer)
    const send = async () => {
      if (!pending) return
      const { id, data: all } = pending
      const change = holding(pending)
      const { data } = change as { data: Layout }
      trial = data === all ? null : { id, data: all, saved: data }
      pending = null
      try {
        const revision = s.all.find((l) => l.id === id)?.revision
        const saved = await call<SavedLayout>('PUT', urlOf(id), { revision, data }, { keepalive })
        release(urlOf(id), change, saved.revision)
        update({ all: withPending(swap(saved)), saving: !!pending, problem: null })
      } catch (e) {
        release(urlOf(id), change)
        trial = null
        say(e)
        update({ saving: false, past: [], future: [] })
        await load()
      }
    }
    return (queue = queue.then(send))
  }
  function write(data: Layout) {
    const id = s.active!
    pending = { id, data }
    update({ all: s.all.map((l) => (l.id === id ? { ...l, data } : l)), saving: true })
    clearTimeout(timer)
    timer = setTimeout(() => void flush(), 500)
  }

  const activeLayout = () => s.all.find((l) => l.id === s.active)
  /** Forgets what was only tried. */
  function dropTrial() {
    if (!trial) return
    const { id, saved } = trial
    trial = null
    update({ all: s.all.map((l) => (l.id === id ? { ...l, data: saved } : l)), past: [], future: [] })
  }
  /** Says what costs how much from now on, and saves what has been paid for meanwhile. Null: nobody is trying anything any more. */
  function pricing(of: typeof costs) {
    if (!of) {
      if (!costs) return
      void flush().then(() => { costs = null; dropTrial() })
      return
    }
    costs = of
    if (!trial || paid(trial.data).added.length === trial.saved.added.length) return
    pending ??= { id: trial.id, data: trial.data }
    update({ saving: true })
    void flush()
  }
  function choose(id: string | null) {
    void flush()
    dropTrial()
    // everyone who visits sees the house furnished the same
    void call('PUT', `/api/house${of}`, { layout: id }).catch((e: unknown) => load().then(() => say(e)))
    update({ all: s.all.map((l) => ({ ...l, on: l.id === id })), active: id, past: [], future: [], problem: null })
  }
  function edit(change: (l: Layout) => Layout) {
    const now = activeLayout()?.data
    if (!now) return
    update({ past: [...s.past.slice(-99), now], future: [] })
    write(change(now))
  }
  function undo() {
    const now = activeLayout()?.data
    const last = s.past.at(-1)
    if (!now || !last) return
    update({ past: s.past.slice(0, -1), future: [now, ...s.future] })
    write(last)
  }
  function redo() {
    const now = activeLayout()?.data
    const [next, ...future] = s.future
    if (!now || !next) return
    update({ past: [...s.past, now], future })
    write(next)
  }
  /** Makes a layout, from the one that is on or from the house as it is, and turns it on. */
  async function make(copy: boolean) {
    await flush()
    const from = copy ? activeLayout() : undefined
    const tried = trial && from?.id === trial.id ? trial.data : null
    const names = new Set(s.all.map((l) => l.name))
    let name = from ? `${from.name.slice(0, 50)} copy` : 'Idea 1'
    for (let n = 2; names.has(name); n++) name = from ? `${from.name.slice(0, 50)} copy ${n}` : `Idea ${n}`
    try {
      const made = await call<SavedLayout>('POST', `/api/layouts${of}`, { name, data: from ? paid(from.data) : EMPTY })
      update({ all: [...s.all.filter((l) => l.id !== made.id), made] })
      choose(made.id)
      if (tried) write(tried)
      return true
    } catch (e) {
      say(e)
      return false
    }
  }
  async function rename(id: string, name: string) {
    await flush()
    const l = s.all.find((o) => o.id === id)
    if (!l || !name.trim() || name === l.name) return
    await call<SavedLayout>('PUT', `/api/layouts/${id}${of}`, { revision: l.revision, name }).then((saved) => update({ all: swap(saved) }), say)
  }
  async function discard(id: string) {
    if (pending?.id === id) pending = null
    await queue
    await call('DELETE', `/api/layouts/${id}${of}`).then(() => {
      if (s.active === id) choose(null)
      update({ all: s.all.filter((l) => l.id !== id), saving: false })
    }, say)
  }

  const subscribe = (l: () => void) => {
    listeners.add(l)
    return () => void listeners.delete(l)
  }
  /** The store, kept up to date while a page shows it. */
  function use() {
    useEffect(() => {
      const leave = () => { if (pending) holding(pending), void flush(true) }
      addEventListener('pagehide', leave)
      const stop = onChanged('layouts', () => void load())
      void load()
      return () => {
        removeEventListener('pagehide', leave)
        stop()
        void flush()
      }
    }, [])
    return useSyncExternalStore(subscribe, () => s, () => s)
  }
  /** The same, for whoever only looks at what is there already. */
  const look = () => useSyncExternalStore(subscribe, () => s, () => s)
  return { use, look, activeLayout, pricing, choose, edit, undo, redo, make, rename, discard }
}
export type Layouts = ReturnType<typeof layoutsOf>
/** The home one lives in. */
export const HERE = layoutsOf()
export const { use: useLayouts, activeLayout, choose, edit, undo, redo, make, rename, discard } = HERE
/** Another one of one's homes. Whoever is done with it lets go of it: nothing here remembers it. */
export const layoutsIn = (home: string) => layoutsOf(home)
