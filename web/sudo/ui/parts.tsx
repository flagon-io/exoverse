'use client'
import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from 'react'
import { call, PAGE } from '~/lib/api'

export const MOVED = 'console:moved'
/** To another place in here. */
export const goTo = (path: string) => { history.pushState(null, '', path); dispatchEvent(new Event(MOVED)) }

/** Something the server knows, and how to ask it again. What was there stays until the new answer is. */
export function useAsked<T>(path: string) {
  const [got, setGot] = useState<{ path: string; data?: T; error?: string } | null>(null)
  const last = useRef(0)
  const load = useCallback(async () => {
    const n = ++last.current
    const now = await call<T>('GET', path).then((data) => ({ path, data }), (e: Error) => ({ path, error: e.message }))
    if (n === last.current) setGot(now)
  }, [path])
  useEffect(() => { void load(); return () => void last.current++ }, [load])
  const own = got?.path === path ? got : null
  return { data: own?.data, error: own?.error, load }
}

/** A list that goes on. */
export function useList<T>(ask: (have: T[]) => Promise<T[]>, key: string) {
  const [all, setAll] = useState<T[] | null>(null)
  const [more, setMore] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const turn = useRef(0)
  const asks = useRef(ask)
  useEffect(() => { asks.current = ask })
  const go = useCallback(async (have: T[]) => {
    const n = ++turn.current
    setBusy(true)
    try {
      const next = await asks.current(have)
      if (n !== turn.current) return
      setAll([...have, ...next]), setMore(next.length === PAGE), setError('')
    } catch (e) {
      if (n === turn.current) setError((e as Error).message)
    }
    if (n === turn.current) setBusy(false)
  }, [])
  useEffect(() => { void go([]) }, [go, key])
  return { all, more, error, busy, next: () => void go(all ?? []) }
}

export const Trouble = ({ say }: { say?: string }) => (say ? <p className="trouble" role="alert">{say}</p> : null)

/** Something that is done with one click. With children it opens up first, and asks what there is to ask. */
export function Act({ name, go, grave, path, body, then, children }: {
  name: string; /** What the button says that does it, once it is open. */ go?: string; grave?: boolean; path: string; body?: object; then: () => void; children?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const shut = () => { setOpen(false); setError(''); button.current?.focus() }
  const act = async () => {
    setBusy(true), setError('')
    try {
      await call('POST', path, body)
      setOpen(false), then()
    } catch (e) { setError((e as Error).message) }
    setBusy(false)
  }
  return (
    <>
      <button ref={button} className={grave ? 'grave' : undefined} disabled={busy && !open} aria-expanded={children ? open : undefined} aria-controls={open ? id : undefined} onClick={() => (!children ? void act() : open ? shut() : setOpen(true))}>{name}</button>
      {open && (
        <form id={id} className="ask" onKeyDown={(e) => e.key === 'Escape' && shut()} onSubmit={(e) => { e.preventDefault(); void act() }}>
          {children}
          <div className="row"><button className={grave ? 'danger' : 'primary'} disabled={busy}>{go ?? name}</button><button type="button" onClick={shut}>Never mind</button></div>
        </form>
      )}
      {error && <div className="ask-trouble"><Trouble say={error} /></div>}
    </>
  )
}

export const Facts = ({ of }: { of: [name: string, what: ReactNode][] }) => <dl className="facts">{of.map(([name, what]) => <div key={name}><dt>{name}</dt><dd>{what}</dd></div>)}</dl>
