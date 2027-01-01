'use client'
/** Models of real buildings that players would like to stand there for everybody. They wait here until an admin lets them in. */
import dynamic from 'next/dynamic'
import { useCallback, useState } from 'react'
import { type Building, call, PAGE } from '~/lib/api'
import { ago, ANSWER, faces, facing, measures, weight, when, workAt } from '~/lib/say'
import { Work } from './Models'
import { Act, Facts, Trouble, useAsked, useList } from './parts'
import { Shot } from './Shot'

const Stand = dynamic(() => import('./Stand'), { ssr: false, loading: () => <figure className="board"><div className="viewer" aria-busy /></figure> })

const whose = (b: Building) => (b.who && b.by ? <a href={`/players/${b.who}`}>{b.by}</a> : 'Somebody who is gone')
const author = (b: Building) => b.credit.by ?? b.by ?? 'somebody who is gone'
const Answer = ({ of }: { of: Building['state'] }) => <small className="mark" data-state={of === 'back' ? 'out' : of}>{ANSWER[of]}</small>

function Deeds({ of: b, then }: { of: Building; then: (say: string) => void }) {
  const [why, setWhy] = useState('')
  if (b.state !== 'waiting') return null
  return (
    <div className="deeds">
      <Act name="Let it in" path={`/api/buildings/${b.id}/in`} then={() => then('It stands there now, for everybody')} />
      <Act grave name="Send it back" path={`/api/buildings/${b.id}/back`} body={{ why: why.trim() }} then={() => then('Sent back')}>
        <label>A word to whoever brought it, if you like<input type="text" value={why} maxLength={300} autoFocus onChange={(e) => setWhy(e.target.value)} /></label>
      </Act>
    </div>
  )
}

export function Buildings({ changed }: { changed: () => Promise<void> }) {
  /** Whatever was done asks for the whole list again. */
  const [round, setRound] = useState(0)
  const { all, more, busy, error, next } = useList<Building>((have) => call('GET', `/api/buildings?skip=${have.length}`), `buildings ${round}`)
  const then = () => { setRound((n) => n + 1); void changed() }
  return (
    <>
      <h1>Buildings</h1>
      <p className="lead">Models of real buildings that players brought in Explore. Nobody sees one before you let it in. Then it stands there for everybody, and is among <a href="/works">our models</a>.</p>
      <Trouble say={error} />
      {all && (['waiting', 'in', 'back'] as const).map((state) => {
        const some = all.filter((b) => b.state === state)
        if (!some.length && state !== 'waiting') return null
        return (
          <section key={state}>
            <h2>{ANSWER[state]}{some.length > 0 && <small className="count">{some.length}{more && '+'}</small>}</h2>
            {!some.length && <p className="empty">Nothing is waiting for you.</p>}
            <ul className="lots">{some.map((b) => (
              <li key={b.id}>
                {b.model ? <a className="to" href={`/buildings/${b.id}`} aria-label={b.name}><Shot of={{ id: b.id, kind: 'added', model: b.model }} /></a> : <span className="shot gone">The file is gone</span>}
                <h3><a href={`/buildings/${b.id}`}>{b.name}</a></h3>
                <p>{b.near && <>{b.near}<br /></>}{whose(b)}, <time title={when(b.came)} dateTime={new Date(b.came).toISOString()}>{ago(b.came)}</time></p>
                <p>Made by {author(b)}{b.credit.license && <>, {b.credit.license}</>}</p>
                <Deeds of={b} then={then} />
              </li>
            ))}</ul>
          </section>
        )
      })}
      {more && <button disabled={busy} onClick={next}>{PAGE} more</button>}
    </>
  )
}

export function BuildingPage({ id, changed }: { id: string; changed: () => Promise<void> }) {
  const { data: b, error, load } = useAsked<Building>(`/api/buildings/${id}`)
  const [done, setDone] = useState('')
  const model = b?.model
  const shape = useCallback(async () => (await import('~/lib/works')).shapeOf({ id, kind: 'added', model }), [id, model])
  const back = <p className="back"><a href="/buildings">All buildings</a></p>
  if (!b) return <>{back}<Trouble say={error} /></>
  const [ins, backs] = b.before
  return (
    <>
      {back}
      <h1>{b.name} <Answer of={b.state} /></h1>
      <Trouble say={error} />
      {b.state === 'back' && <p className="shut">Sent back{b.why && `: ${b.why}`}</p>}
      {model && <Stand key={model} shape={shape} />}
      <Deeds of={b} then={(say) => { setDone(say); void load(); void changed() }} />
      <p className="done" role="status">{done}</p>
      <Work by={author(b)} of={b.credit} />
      <Facts of={[
        ['Brought by', <>{whose(b)}{ins + backs > 0 && <>. Of theirs, {ins} let in and {backs} sent back</>}</>],
        ['Came', when(b.came)],
        ...(b.near ? [['Near', b.near] as [string, string]] : []),
        ['Where', `${b.at.lat.toFixed(5)}, ${b.at.lon.toFixed(5)}`],
        ['Its front looks', facing(b.turn)],
        ...(model ? [['Size', measures(b.size!)], ['Triangles', faces(b.faces!).replace(' triangles', '')], ['File', weight(b.bytes!)]] as [string, string][] : [['File', 'Gone'] as [string, string]]),
        ...(b.state === 'in' ? [['Now', b.work ? <a href={workAt(b.work)}>Among our models</a> : 'It was taken away again'] as [string, React.ReactNode]] : []),
      ]} />
    </>
  )
}
