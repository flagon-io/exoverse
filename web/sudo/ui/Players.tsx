'use client'
import { useEffect, useState } from 'react'
import { call, type Entry, type Person } from '~/lib/api'
import { ago, day, when } from '~/lib/say'
import { LotCards } from './Lots'
import { ModelCards } from './Models'
import { Act, Facts, Trouble, useAsked, useList } from './parts'
import { One } from './Reports'

const Marks = ({ of: p }: { of: Entry }) => <>{(p.host || p.admin) && <small className="mark">{p.host ? 'Host' : 'Admin'}</small>}{p.banned && <small className="mark bad">Banned</small>}</>

export function Players({ host, find, setFind }: { /** Whoever looks at it is the host. */ host: boolean; find: string; setFind: (v: string) => void }) {
  const [sure, setSure] = useState('')
  const [done, setDone] = useState('')
  const [asked, setAsked] = useState(find)
  useEffect(() => { const t = setTimeout(() => setAsked(find), 250); return () => clearTimeout(t) }, [find])
  const { all, more, busy, error, next } = useList<Entry>((have) => call('POST', '/api/players', { find: asked, skip: have.length }), asked)
  return (
    <>
      <h1>Players</h1>
      <form role="search" onSubmit={(e) => (e.preventDefault(), setAsked(find))}><label>Part of a name, or a whole email address<input type="search" maxLength={320} autoComplete="off" value={find} onChange={(e) => setFind(e.target.value)} /></label></form>
      <Trouble say={error} />
      {all && (all.length ? (
        <table>
          <thead><tr><th>Name</th><th>Here since</th><th>Last seen</th></tr></thead>
          <tbody>{all.map((p) => <tr key={p.id}><td><a href={`/players/${p.id}`}>{p.name}</a> <Marks of={p} /></td><td>{day(p.since)}</td><td>{p.seen ? ago(p.seen) : 'Signed out'}</td></tr>)}</tbody>
        </table>
      ) : <p className="empty">Nobody goes by that.</p>)}
      {more && <button disabled={busy} onClick={next}>More of them</button>}
      {host && <>
        <h2>If passwords got out</h2>
        <p>Everybody who has a password is signed out everywhere, you too, and has to choose a new one before they can do anything. Nothing of theirs is lost. Whoever only came by a link has none, and stays in.</p>
        <div className="deeds">
          <Act grave name="Make everybody change their password" go="Sign everybody out" path="/api/renew" body={{ sure: sure.trim().toLowerCase() }} then={() => { setSure(''); setDone('Done. Everybody has to choose a new password') }}>
            <label>Type “everybody” if you mean it<input type="text" autoComplete="off" value={sure} onChange={(e) => setSure(e.target.value)} /></label>
          </Act>
        </div>
        <p className="done" role="status">{done}</p>
      </>}
    </>
  )
}

const LONG = [['1h', 'An hour'], ['1d', 'A day'], ['7d', 'A week'], ['30d', 'A month'], ['forever', 'Until you let them in']] as const

export function Player({ id, host, changed }: { id: string; /** Whoever looks at it is the host. */ host: boolean; changed: () => Promise<void> }) {
  const at = `/api/players/${id}`
  const { data: p, error, load } = useAsked<Person>(at)
  const [long, setLong] = useState<string>('1d')
  const [why, setWhy] = useState('')
  const [done, setDone] = useState('')
  const back = <p className="back"><a href="/players">All players</a></p>
  if (!p) return <>{back}<Trouble say={error} /></>
  const then = (say: string) => () => { setDone(say); void load(); void changed() }
  const waiting = p.reports.filter((r) => !r.closed).length
  return (
    <>
      {back}
      <h1>{p.name} <Marks of={p} /></h1>
      <Trouble say={error} />
      {p.shut && <p className="shut"><b>Banned {p.shut.until ? `until ${when(p.shut.until)}` : 'until you let them in'}</b>{p.shut.why && <>. They read: {p.shut.why}</>}</p>}
      {p.leaves && <p className="shut">They deleted their account. It goes for good on {day(p.leaves)}, unless they sign in before that.</p>}
      <Facts of={[
        ['Email', p.email ? <>{p.email}{!p.confirmed && ' (not confirmed)'}</> : 'None. They came by a link'],
        ['Here since', day(p.since)],
        ['Last seen', p.seen ? ago(p.seen) : 'Signed out'],
        ...(p.renew ? [['Password', 'Has to choose a new one'] as [string, string]] : []),
        ['Signed in with', p.browsers === 1 ? '1 browser' : `${p.browsers} browsers`],
      ]} />
      <div className="deeds">
        {p.login && <Act name="Send a new password letter" path={`${at}/letter`} then={then('The letter is on its way')} />}
        {p.login && !p.renew && (host || (!p.host && !p.admin)) && <Act name="Make them change their password" go="Sign them out" path={`${at}/renew`} then={then(`${p.name} has to choose a new password`)}>
          <p>They are signed out everywhere, and their apps too. With the old password they can do nothing but choose another. If their address is confirmed, that takes a letter that goes there.</p>
        </Act>}
        {!p.host && !p.admin && <>
          <Act name="Sign out" path={`${at}/kick`} then={then(`${p.name} was signed out`)} />
          {p.banned
            ? <Act name="Let in again" path={`${at}/unban`} then={then(`${p.name} may come in again`)} />
            : <Act grave name="Ban" go="Ban them" path={`${at}/ban`} body={{ for: long, why }} then={then(`${p.name} is banned`)}>
              <label>For how long<select value={long} onChange={(e) => setLong(e.target.value)}>{LONG.map(([v, say]) => <option key={v} value={v}>{say}</option>)}</select></label>
              <label>What they read when they try to come in, if anything<input type="text" maxLength={300} value={why} onChange={(e) => setWhy(e.target.value)} /></label>
            </Act>}
        </>}
      </div>
      <p className="done" role="status">{done}</p>
      <h2>Where they live</h2>
      {p.lives && <p>With {p.lives}.</p>}
      {p.lots.length ? <LotCards all={p.lots} mine /> : !p.lives && <p className="empty">Nowhere yet.</p>}
      {p.models.length > 0 && <><h2>Their models</h2><ModelCards all={p.models} mine then={() => { void load(); void changed() }} /></>}
      <h2>Reports about {p.name}{waiting > 0 && <small>{waiting} open</small>}</h2>
      {p.reports.length ? <ul className="reports">{p.reports.map((r) => <One key={r.id} of={r} />)}</ul> : <p className="empty">None.</p>}
    </>
  )
}
