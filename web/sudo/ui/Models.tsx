'use client'
import dynamic from 'next/dynamic'
import { useCallback, useState } from 'react'
import { call, type Credit, type Model, PAGE, type State as Stands } from '~/lib/api'
import { ago, author, day, measures, STATE, weight, when } from '~/lib/say'
import { Act, Facts, Trouble, useAsked, useList } from './parts'
import { Shot } from './Shot'

const Stand = dynamic(() => import('./Stand'), { ssr: false, loading: () => <figure className="board"><div className="viewer" aria-busy /></figure> })

export const State = ({ of, model }: { of: Stands; /** Where nothing else says what it is about. */ model?: boolean }) => <small className="mark" data-state={of}>{model && 'Model: '}{model ? STATE[of].toLowerCase() : STATE[of]}</small>

/** Whose work something is, all of it: this is what one checks. */
export function Work({ by, of: c }: { by: string; of: Credit }) {
  const page = c.at && /^https?:\/\//.test(c.at) ? c.at : ''
  return (
    <p className="work">
      Built by <b>{by}</b>{c.what && <>, “{c.what}”</>}{c.license && <>. License: <b>{c.license}</b></>}{!!c.with?.length && <>. Made with {c.with.join(', ')}</>}
      {c.changed && <>. Changed: {c.changed}</>}{page && <><br /><a href={page} target="_blank" rel="noreferrer nofollow">{page}</a></>}
    </p>
  )
}

/** What one does about a model, wherever it is shown. */
function Deeds({ of: m, then }: { of: Model; then: (say: string) => void }) {
  if (m.state === 'out') return m.until ? (
    <div className="deeds">
      <Act name="Bring it back" path={`/api/models/${m.id}/in`} then={() => then('It is back where it was')} />
      <Act grave name="Delete the file" go="Delete it for good" path={`/api/models/${m.id}/gone`} then={() => then('The file is gone')}>
        <p>For what may not be kept at all. This can’t be undone.</p>
      </Act>
    </div>
  ) : null
  return (
    <div className="deeds">
      {m.state === 'waiting' && <Act name="Approve" path={`/api/models/${m.id}/in`} then={() => then('Approved. Everybody sees it now')} />}
      <Act grave name="Remove" path={`/api/models/${m.id}/out`} then={() => then('Removed')}>
        <p>It goes from every home that has it, and the houses stay without it. For 60 days you can bring it back. Then the file is deleted.</p>
      </Act>
    </div>
  )
}
const called = (m: Model) => m.credit.what || m.home || 'A model without a home'
const whose = (m: Model) => (m.who && m.by ? <a href={`/players/${m.who}`}>{m.by}</a> : 'Somebody who is gone')

export function ModelCards({ all, mine, then }: { all: Model[]; /** All of them are of the player that it stands below. */ mine?: boolean; then: () => void }) {
  return (
    <ul className="lots">{all.map((m) => (
      <li key={m.id}>
        {m.state === 'out' && !m.until ? <span className="shot gone">The file is gone</span> : <a className="to" href={`/models/${m.id}`} aria-label={called(m)}><Shot of={{ id: m.id, kind: 'added', model: m.id }} /></a>}
        <h3><a href={`/models/${m.id}`}>{called(m)}</a>{mine && <> <State of={m.state} /></>}</h3>
        <p>{!mine && <>{whose(m)}, </>}<time title={when(m.came)} dateTime={new Date(m.came).toISOString()}>{ago(m.came)}</time></p>
        {m.until && <p>Kept until {day(m.until)}</p>}
        {m.home && <p>Made by {author(m.credit, m.by)}{m.credit.license && <>, {m.credit.license}</>}</p>}
        <Deeds of={m} then={then} />
      </li>
    ))}</ul>
  )
}

const NONE = { waiting: 'Nothing is waiting for you.', in: 'Nothing was approved yet.' } as const
export function Models({ changed }: { changed: () => Promise<void> }) {
  /** Whatever was done asks for the whole list again. */
  const [round, setRound] = useState(0)
  const { all, more, busy, error, next } = useList<Model>((have) => call('GET', `/api/models?skip=${have.length}`), `models ${round}`)
  const then = () => { setRound((n) => n + 1); void changed() }
  const of = (state: Stands) => all?.filter((m) => m.state === state) ?? []
  return (
    <>
      <h1>Models</h1>
      <p className="lead">3D models that players put around their homes. Until you approve one, the street sees the house without it. After one that you approve, the next ones of the same player go straight in.</p>
      <Trouble say={error} />
      {all && (['waiting', 'in', 'out'] as const).map((state) => {
        const some = of(state)
        if (state === 'out' && !some.length) return null
        return (
          <section key={state}>
            <h2>{STATE[state]}{some.length > 0 && <small className="count">{some.length}{more && state !== 'waiting' && '+'}</small>}</h2>
            {some.length || state === 'out' ? <ModelCards all={some} then={then} /> : <p className="empty">{NONE[state]}</p>}
          </section>
        )
      })}
      {more && <button disabled={busy} onClick={next}>{PAGE} more</button>}
    </>
  )
}

export function ModelPage({ id, changed }: { id: string; changed: () => Promise<void> }) {
  const { data: m, error, load } = useAsked<Model>(`/api/models/${id}`)
  const [done, setDone] = useState('')
  const shape = useCallback(async () => (await import('~/lib/works')).shapeOf({ id, kind: 'added', model: id }), [id])
  const back = <p className="back"><a href="/models">All models</a></p>
  if (!m) return <>{back}<Trouble say={error} /></>
  const then = (say: string) => { setDone(say); void load(); void changed() }
  return (
    <>
      {back}
      <h1>{called(m)} <State of={m.state} /></h1>
      <Trouble say={error} />
      {m.state === 'out' && <p className="shut">{m.until ? `Nobody but the console sees it, and nobody can bring the same one again. You can bring it back until ${day(m.until)}. Then the file is deleted.` : 'It was removed from every home that had it. The file is gone, and nobody can bring the same one again.'}</p>}
      {(m.state !== 'out' || m.until) && <Stand shape={shape} />}
      <Deeds of={m} then={then} />
      <p className="done" role="status">{done}</p>
      {m.home && <Work by={author(m.credit, m.by)} of={m.credit} />}
      <Facts of={[
        ['Brought by', whose(m)],
        ['Came', when(m.came)],
        [m.state === 'out' ? 'Was around' : 'Around', m.home ? <>{m.home}{m.lot ? <>. <a href={`/lots/${m.lot}`}>See the lot</a></> : ', a draft that stands nowhere yet'}</> : 'Nothing'],
        ['Size', measures(m.size)],
        ['Triangles', m.faces.toLocaleString('en-US')],
        ['File', !m.bytes ? 'Gone' : weight(m.bytes)],
      ]} />
    </>
  )
}
