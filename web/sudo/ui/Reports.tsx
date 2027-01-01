'use client'
import type { Report } from '~/lib/api'
import { ago, when } from '~/lib/say'
import { Act, Trouble } from './parts'

export function One({ of: r, children, linked }: { of: Report; children?: React.ReactNode; linked?: boolean }) {
  return (
    <li className="report" data-closed={!!r.closed || undefined}>
      <p className="head"><b>{r.who}</b> about {r.home && <><a href={`/lots/${r.home}`}>the home</a> of </>}{linked ? <a href={`/players/${r.of}`}>{r.whom}</a> : <b>{r.whom}</b>}<time title={when(r.at)} dateTime={new Date(r.at).toISOString()}>{ago(r.at)}{r.closed ? ', closed' : ''}</time></p>
      <p className="reason">{r.why}</p>
      {r.said.length > 0 && <details open={!r.closed}><summary>The last they heard from {r.whom}</summary><ol>{r.said.map((q, i) => <li key={i}><q>{q.text}</q><small>{q.to === 'whisper' ? 'whispered' : q.to === 'near' ? 'to whoever was near' : `to ${q.to}`}, {when(q.at)}</small></li>)}</ol></details>}
      {children}
    </li>
  )
}

export function Reports({ all, error, again }: { all?: Report[]; error?: string; again: () => Promise<void> }) {
  return (
    <>
      <h1>Reports</h1>
      <p className="lead">What players reported and nobody has looked into yet, the oldest first.</p>
      <Trouble say={error} />
      {all && (all.length ? (
        <ul className="reports">
          {all.map((r) => (
            <One key={r.id} of={r} linked>
              <div className="deeds">
                {r.home ? <a className="button" href={`/lots/${r.home}`}>Look at the home</a> : <a className="button" href={`/players/${r.of}`}>Look at {r.whom}</a>}
                <Act name="Done with it" path={`/api/reports/${r.id}/settle`} then={() => void again()} />
              </div>
            </One>
          ))}
        </ul>
      ) : <p className="empty">Nothing is open. Everybody behaves, or nobody looks.</p>)}
    </>
  )
}
