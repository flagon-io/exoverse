'use client'
import dynamic from 'next/dynamic'
import { useState } from 'react'
import { call, type Credit, type Model, PAGE, type State as Stands } from '@/lib/api'
import { ago, author, faces, measures, STATE, weight, when } from '@/lib/say'
import { Act, Facts, Trouble, useAsked, useList } from './parts'

const Viewer = dynamic(() => import('./Viewer'), { ssr: false, loading: () => <div className="viewer" /> })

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

export function ModelTable({ all, mine }: { all: Model[]; mine?: boolean }) {
  return (
    <div className="wide"><table>
      <thead><tr><th>Model</th>{!mine && <th>Brought by</th>}<th>Made by</th><th>Size</th><th>Came</th></tr></thead>
      <tbody>{all.map((m) => (
        <tr key={m.id}>
          <td><a href={`/models/${m.id}`}>{m.credit.what || m.home || 'A model without a home'}</a> <State of={m.state} /></td>
          {!mine && <td>{m.who && m.by ? <a href={`/players/${m.who}`}>{m.by}</a> : 'Somebody who is gone'}</td>}
          <td>{m.home ? author(m.credit, m.by) : ''}{m.credit.license && <small>{m.credit.license}</small>}</td>
          <td className="one">{m.state === 'out' ? '' : weight(m.bytes)}<small>{faces(m)}</small></td>
          <td className="one"><time title={when(m.came)} dateTime={new Date(m.came).toISOString()}>{ago(m.came)}</time></td>
        </tr>
      ))}</tbody>
    </table></div>
  )
}

export function Models() {
  const { all, more, busy, error, next } = useList<Model>((have) => call('GET', `/api/models?skip=${have.length}`), 'models')
  const waiting = all?.filter((m) => m.state === 'waiting') ?? [], rest = all?.filter((m) => m.state !== 'waiting') ?? []
  return (
    <>
      <h1>Models</h1>
      <p className="lead">3D models that players put around their homes. Until you let one in, the street sees the house without it. After one that you let in, the next ones of the same player go straight in.</p>
      <Trouble say={error} />
      {all && <>
        <h2>Waiting for you</h2>
        {waiting.length ? <ModelTable all={waiting} /> : <p className="empty">Nothing. You are done here.</p>}
        {rest.length > 0 && <><h2>You had a look at</h2><ModelTable all={rest} /></>}
      </>}
      {more && <button disabled={busy} onClick={next}>{PAGE} more</button>}
    </>
  )
}

export function ModelPage({ id, changed }: { id: string; changed: () => Promise<void> }) {
  const { data: m, error, load } = useAsked<Model>(`/api/models/${id}`)
  const [done, setDone] = useState('')
  const back = <p className="back"><a href="/models">All models</a></p>
  if (!m) return <>{back}<Trouble say={error} /></>
  const then = (say: string) => () => { setDone(say); void load(); void changed() }
  return (
    <>
      {back}
      <h1>{m.credit.what || m.home || 'A model without a home'} <State of={m.state} /></h1>
      <Trouble say={error} />
      {m.state === 'out' ? <p className="shut">It was taken out of every home that had it. The file is gone, and nobody can bring the same one again.</p> : <Viewer id={m.id} />}
      {m.state !== 'out' && (
        <div className="deeds">
          {m.state === 'waiting' && <Act name="Let it in" path={`/api/models/${id}/in`} then={then('It is in. Everybody sees it now')} />}
          <Act grave name="Take it out" go="Take it out for good" path={`/api/models/${id}/out`} then={then('It is out')}>
            <p>It goes from every home that has it, and the file is deleted. This can’t be undone. The houses stay, without it.</p>
          </Act>
        </div>
      )}
      <p className="done" role="status">{done}</p>
      {m.home && <Work by={author(m.credit, m.by)} of={m.credit} />}
      <Facts of={[
        ['Brought by', m.who && m.by ? <a href={`/players/${m.who}`}>{m.by}</a> : 'Somebody who is gone'],
        ['Came', when(m.came)],
        ['Around', m.home ? <>{m.home}{m.lot ? <>. <a href={`/lots/${m.lot}`}>See the lot</a></> : ', a draft that stands nowhere yet'}</> : 'Nothing'],
        ['Size', measures(m)],
        ['Triangles', m.faces.toLocaleString('en-US')],
        ['File', m.state === 'out' ? 'Gone' : weight(m.bytes)],
      ]} />
    </>
  )
}
