'use client'
import { useState } from 'react'
import { call, type Lot as Taken, PAGE } from '@/lib/api'
import { author, called, day, land, spot } from '@/lib/say'
import { State, Work } from './Models'
import { Facts, Trouble, useAsked, useList } from './parts'

const nobody = <i>Exoverse</i>
const whose = (l: Taken) => (l.who ? l.name ? <a href={`/players/${l.who}`}>{l.name}</a> : 'Somebody who is gone' : nobody)

/** The lot from above with the house on it, and north up. */
function Plan({ of: l, large }: { of: Taken; large?: boolean }) {
  const all = [...l.lot ?? [], ...l.home?.outline ?? []]
  if (!all.length) return null
  const most = Math.max(20, ...all.flatMap(([x, z]) => [Math.abs(x), Math.abs(z)])) * 1.08
  const path = (q: [number, number][]) => q.map((p) => p.join()).join(' ')
  return (
    <svg className="plan" viewBox={`${-most} ${-most} ${most * 2} ${most * 2}`} role={large ? 'img' : undefined} aria-label={large ? 'The lot from above, with north up' : undefined} aria-hidden={!large || undefined}>
      {l.lot && <polygon className="lot" points={path(l.lot)} />}
      {l.home && <polygon className="house" points={path(l.home.outline)} />}
    </svg>
  )
}

export function LotTable({ all, mine }: { all: Taken[]; /** All of them are of the player that it stands below. */ mine?: boolean }) {
  return (
    <div className="wide"><table>
      <thead><tr><th><span className="sr">Plan</span></th><th>Where</th>{!mine && <th>Whose</th>}<th>Home</th><th>Since</th></tr></thead>
      <tbody>{all.map((l) => (
        <tr key={l.id}>
          <td className="pic"><Plan of={l} /></td>
          <td><a href={`/lots/${l.id}`}>{called(l)}</a>{l.town && <small>{l.town}</small>}</td>
          {!mine && <td>{whose(l)}</td>}
          <td>{l.home ? <>{l.home.name}{l.home.state && <> <State of={l.home.state} model /></>}</> : 'Nothing yet'}</td>
          <td className="one">{day(l.since)}</td>
        </tr>
      ))}</tbody>
    </table></div>
  )
}

export function Lots() {
  const { all, more, busy, error, next } = useList<Taken>((have) => call('GET', `/api/lots?skip=${have.length}`), 'lots')
  return (
    <>
      <h1>Lots{all && <small className="count">{all.length}{more && '+'}</small>}</h1>
      <p className="lead">Every lot that is taken, the newest first, and the homes that Exoverse put somewhere itself.</p>
      <Trouble say={error} />
      {all && (all.length ? <LotTable all={all} /> : <p className="empty">Nobody lives anywhere yet.</p>)}
      {more && <button disabled={busy} onClick={next}>{PAGE} more</button>}
    </>
  )
}

export function Lot({ id }: { id: string }) {
  const { data: l, error } = useAsked<Taken>(`/api/lots/${id}`)
  const back = <p className="back"><a href="/lots">All lots</a></p>
  if (!l) return <>{back}<Trouble say={error} /></>
  return (
    <>
      {back}
      <h1>{called(l)}</h1>
      <Facts of={[
        ['Whose', whose(l)],
        ['Since', day(l.since)],
        ['Town', l.town ?? 'Not known'],
        ['Where', spot(l)],
        ['Size', l.square_feet ? land(l.square_feet) : l.who ? 'No lot on the map' : 'Nobody claimed it'],
        ['Lot', l.id],
      ]} />
      <div className="two">
        <figure><Plan of={l} large /><figcaption>From above, with north up</figcaption></figure>
        {l.home && <Drawing key={l.home.id} home={l.home.id} name={l.home.name} model={!!l.home.model} />}
      </div>
      {l.home ? <>
        <h2>{l.home.name}</h2>
        <Work by={author(l.home.made.credit, l.home.made.by)} of={l.home.made.credit} />
        {l.home.model && l.home.state && <p>It has a 3D model around it. <State of={l.home.state} /> <a href={`/models/${l.home.model}`}>Look at the model</a></p>}
      </> : <p className="empty">No home stands here yet.</p>}
    </>
  )
}

/** The server draws it (internal/sketch). It can't if the home only ever was a plan, and then there is no picture. */
function Drawing({ home, name, model }: { home: string; name: string; model: boolean }) {
  const [no, setNo] = useState(false)
  return <figure>{no ? <p className="empty">There is no drawing of this one.</p> : <img src={`/api/homes/${home}/drawing`} alt={`${name}, from the front`} onError={() => setNo(true)} />}<figcaption>From the front{model && ', without its model'}</figcaption></figure>
}
