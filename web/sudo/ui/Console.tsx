'use client'
import { type MouseEvent, useEffect, useSyncExternalStore, useState } from 'react'
import type { Me, Model, Report } from '@/lib/api'
import { type Place, placeOf } from '@/lib/say'
import { Lot, Lots } from './Lots'
import { ModelPage, Models } from './Models'
import { Trouble, useAsked } from './parts'
import { Player, Players } from './Players'
import { Reports } from './Reports'

const MOVED = 'console:moved'
const moves = (f: () => void) => {
  addEventListener('popstate', f), addEventListener(MOVED, f)
  return () => { removeEventListener('popstate', f), removeEventListener(MOVED, f) }
}
/** A link to somewhere in here doesn't load the page anew. One that is opened in a tab of its own does, and the server knows its address. */
function follow(e: MouseEvent) {
  const a = (e.target as Element).closest('a')
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.origin !== location.origin) return
  e.preventDefault()
  if (a.pathname !== location.pathname) history.pushState(null, '', a.pathname), dispatchEvent(new Event(MOVED))
}

export function Console() {
  // what is built knows no address, so nothing of a place is drawn before the browser says which
  const path = useSyncExternalStore(moves, () => location.pathname, () => null)
  const place = path === null ? null : placeOf(path)
  const me = useAsked<Me>('/api/me')
  const reports = useAsked<Report[]>('/api/reports')
  const models = useAsked<Model[]>('/api/models')
  /** What is typed into the search, kept while one looks at a player and comes back. */
  const [find, setFind] = useState('')
  useEffect(() => { scrollTo(0, 0) }, [path])
  const tab = (at: Place['at'], name: string, n?: number) => <a href={`/${at}`} aria-current={place?.at === at ? 'page' : undefined}>{name}{!!n && <b aria-label={`${n} waiting`}>{n}</b>}</a>
  const id = place?.id
  return (
    <div className="console" onClick={follow}>
      <header>
        <p className="brand">Exoverse <span>sudo</span></p>
        <nav aria-label="The console">
          {tab('reports', 'Reports', reports.data?.length)}
          {tab('models', 'Models', models.data?.filter((m) => m.state === 'waiting').length)}
          {tab('lots', 'Lots')}
          {tab('players', 'Players')}
        </nav>
        <p className="me">{me.data ? <>You are <b>{me.data.name}</b></> : ' '}</p>
      </header>
      <main>
        <Trouble say={me.error} />
        {place?.at === 'reports' && <Reports all={reports.data} error={reports.error} again={reports.load} />}
        {place?.at === 'models' && (id ? <ModelPage key={id} id={id} changed={models.load} /> : <Models />)}
        {place?.at === 'lots' && (id ? <Lot key={id} id={id} /> : <Lots />)}
        {place?.at === 'players' && (id ? <Player key={id} id={id} changed={reports.load} /> : <Players find={find} setFind={setFind} />)}
      </main>
    </div>
  )
}
