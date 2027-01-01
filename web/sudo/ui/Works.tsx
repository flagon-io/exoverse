'use client'
import dynamic from 'next/dynamic'
import { useCallback, useState } from 'react'
import { madeBy } from '@/scene/earth/models'
import { LANDS, type Mark } from '@/rules/earth/landmarks'
import type { Modeled } from '@/rules/earth/modeled'
import type { Work as Ours } from '~/lib/api'
import { faces, facing, KIND, measures, weight, when, workAt } from '~/lib/say'
import { Work } from './Models'
import { Act, Facts, goTo, Trouble, useAsked } from './parts'
import { Shot } from './Shot'

const empty = () => <figure className="board"><div className="viewer" aria-busy /></figure>
const Stand = dynamic(() => import('./Stand'), { ssr: false, loading: empty })
const Bring = dynamic(() => import('./Bring'), { ssr: false, loading: empty })

const SAYS = { new: 'Replaced', away: 'Put away' } as const
const Mark_ = ({ of: w }: { of: Ours }) => (w.kind === 'added' ? <small className="mark" data-state="added">Added</small> : w.state ? <small className="mark" data-state={w.state}>{SAYS[w.state]}</small> : null)

/** The town and the country it is in. */
const nearOf = (w: Ours) => w.near || (w.kind === 'landmark' ? LANDS[w.id as Mark].toReversed().join(', ') : '')
const KINDS = ['added', 'landmark', 'building', 'capitol'] as const
const MANY: Record<typeof KINDS[number], string> = { added: 'Added', landmark: 'Landmarks', building: 'Buildings', capitol: 'Capitols' }

export function Works() {
  const { data: all, error } = useAsked<Ours[]>('/api/works')
  const [kind, setKind] = useState<Ours['kind'] | 'changed' | null>(null)
  const [find, setFind] = useState('')
  const has = (w: Ours) => !find.trim() || `${w.name} ${nearOf(w)}`.toLowerCase().includes(find.trim().toLowerCase())
  const of = (k: typeof kind) => (all ?? []).filter((w) => !k || (k === 'changed' ? !!w.state : w.kind === k))
  const shown = of(kind).filter(has)
  const chip = (k: typeof kind, say: string) => { const n = of(k).length; return !!n && <button key={say} aria-pressed={kind === k} onClick={() => setKind(k)}>{say} {n}</button> }
  return (
    <>
      <div className="head-row">
        <h1>Our models</h1>
        <button className="primary" onClick={() => goTo('/works/new')}>Add a model</button>
      </div>
      <p className="lead">Everything that Exoverse itself stands in the world, for everybody.</p>
      <Trouble say={error} />
      {all && <>
        <div className="sift">
          {chip(null, 'All')}{KINDS.map((k) => chip(k, MANY[k]))}{chip('changed', 'Changed')}
          <input type="search" aria-label="Find one" placeholder="Find one" value={find} onChange={(e) => setFind(e.target.value)} />
        </div>
        {!shown.length && <p className="empty">Nothing goes by that.</p>}
        <ul className="lots">{shown.map((w) => (
          <li key={w.id} data-state={w.state}>
            <a className="to" href={workAt(w.id)} aria-label={w.name}><Shot of={w} /></a>
            <h3><a href={workAt(w.id)}>{w.name}</a> <Mark_ of={w} /></h3>
            <p>{nearOf(w) || KIND[w.kind]}</p>
          </li>
        ))}</ul>
      </>}
    </>
  )
}

const back = <p className="back"><a href="/works">All our models</a></p>
export function NewWork() {
  return (
    <>
      {back}
      <h1>Add a model</h1>
      <p className="lead">A landmark, a statue, a whole stadium: it stands where you say, for everybody, and on the list of places.</p>
      <Bring onDone={(id) => goTo(workAt(id))} onLeave={() => goTo('/works')} />
    </>
  )
}

/** Whose work ours are, before anybody brought another one. */
function Drawn({ of: w }: { of: Ours }) {
  const model = w.kind === 'landmark' ? madeBy(w.id as Mark) : undefined
  if (model) return <Work by={model.credit.by} of={model.credit} />
  const photos = w.kind === 'building' ? (w.draw as Modeled).credit : []
  return <p className="work">Drawn by <b>Exoverse</b>{photos.length > 0 && <>, after {photos.map((c, i) => <span key={c.at}>{i > 0 && ' and '}<a href={c.at} target="_blank" rel="noreferrer nofollow">a photo by {c.by}</a> ({c.license})</span>)}</>}.</p>
}

export function WorkPage({ id }: { id: string }) {
  const { data: all, error, load } = useAsked<Ours[]>('/api/works')
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState('')
  const w = all?.find((w) => workAt(w.id) === `/works/${id}`)
  const shape = useCallback(async () => (await import('~/lib/works')).shapeOf(w!), [w])
  if (!w) return <>{back}<Trouble say={error ?? (all ? 'It isn’t there any more' : '')} /></>
  const path = `/api${workAt(w.id)}`
  const then = (say: string) => () => { setOpen(false), setDone(say), void load() }
  const own = w.kind === 'added'
  return (
    <>
      {back}
      <h1>{w.name} <Mark_ of={w} /></h1>
      {open ? <Bring of={w} onDone={then('Saved. Whoever comes there from now on sees it')} onLeave={() => setOpen(false)} /> : <>
        {w.state === 'away' && <p className="shut">Nobody sees it. On its spot is what the map has there.</p>}
        <Stand key={`${w.id} ${w.model ?? ''}`} shape={shape} />
        {w.stays ? <p className="tip">This one stays as it is: the story goes inside of it, or a road goes over it.</p> : (
          <div className="deeds">
            {w.kind !== 'building' && <button className="primary" onClick={() => { setDone(''), setOpen(true) }}>{w.model ? 'Change it' : 'Replace it'}</button>}
            {own ? (
              <Act grave name="Remove it" go="Remove it for good" path={`${path}/away`} then={() => goTo('/works')}><p>It goes from the world, and its file is deleted. This can’t be undone.</p></Act>
            ) : <>
              {w.state === 'new' && <Act name="Back to ours" go="Put ours back" path={`${path}/back`} then={then('Ours stands there again')}><p>The model that stands there now is deleted. This can’t be undone.</p></Act>}
              {w.state === 'away' ? <Act name="Put it back" path={`${path}/back`} then={then('It stands there again')} /> : w.state === 'new' ?
                <Act grave name="Put it away" path={`${path}/away`} then={then('Nothing stands there now')}><p>The model that stands there now is deleted, and ours doesn’t come back by itself.</p></Act> :
                <Act grave name="Put it away" path={`${path}/away`} then={then('Nothing stands there now. You can put it back at any time')} />}
            </>}
          </div>
        )}
        <p className="done" role="status">{done}</p>
        {w.kind === 'building' && <p className="tip">To have another model there, put this one away and add yours on its spot.</p>}
        {w.model ? <Work by={w.credit.by ?? 'Exoverse'} of={w.credit} /> : <Drawn of={w} />}
        <Facts of={[
          ['What', KIND[w.kind]],
          ...(nearOf(w) ? [['Near', nearOf(w)] as [string, string]] : []),
          ...(w.at ? [['Where', `${w.at.lat.toFixed(5)}, ${w.at.lon.toFixed(5)}`], ['Its front looks', facing(w.turn)]] as [string, string][] : []),
          ...(w.size ? [['Size', measures(w.size)], ['Triangles', faces(w.faces!).replace(' triangles', '')], ['File', weight(w.bytes!)]] as [string, string][] : []),
          ...(w.since ? [[w.state === 'away' ? 'Put away' : 'Brought', `${when(w.since)}${w.by ? ` by ${w.by}` : ''}`] as [string, string]] : []),
        ]} />
      </>}
    </>
  )
}
