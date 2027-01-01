/** Everybody else: friends, who else plays in this world, who lives with whom, and what those have to look after who run it. What belongs to one's account is on its own page. */
import { useEffect, useState } from 'react'
import type { Around, Called, Noted, Report, Somebody } from '@/rules/base/answers'
import { body, type BodyId } from '@/rules/space/planets'
import { write } from '@/state/speech'
import { Doings, livesWith } from './Doings'
import { WhoLivesHere } from './Household'
import { call, useServer } from '@/state/live'
import { useMe } from '@/state/me'
import { openPlayers } from '@/ui/players'
import { useFreshParty, withParty } from '@/state/party'
import { among, room, standing } from '@/rules/play/party'
import type { Plan } from '@/rules/home/plan'
import { Credit } from '@/ui/Credit'
import { Code, type Codes, Part, useWork } from '@/ui/door/Parts'
import type { Again } from '@/game/visiting'

/** again: there is a game to go on with, and to visit somebody in. */
export function Social({ again }: { again?: Again }) {
  const me = useMe()
  return (
    <div className="sheet social">
      <div>
        <Together again={again} />
        <Friends again={again} />
      </div>
      <div>
        <Invite />
        <WhoLivesHere />
        {me?.admin && <Admins />}
      </div>
    </div>
  )
}

/** Where a friend is, by the name of the town. */
function Whereabouts({ at }: { at: NonNullable<Somebody['at']> }) {
  const [town, setTown] = useState<string | null>(null)
  const { e, s, out, apart } = at
  useEffect(() => {
    if (out) return
    let on = true
    call<Called>('GET', `/api/world/names?e=${e}&s=${s}`).then((c) => on && setTown(c.of ?? c.name), () => {})
    return () => void (on = false)
  }, [e, s, out])
  if (out) return <>Playing, by {body(out as BodyId)?.name.replace('The', 'the') ?? 'somewhere far off'}</>
  if (apart) return <>Close by, in another copy of the place. Get into one party to meet</>
  return <>Playing{town ? `, in ${town}` : ' right now'}</>
}

/** Who plays together, and whoever asks one to. */
function Together({ again }: { again?: Again }) {
  const me = useMe()
  const { run, busy, said } = useWork()
  const party = useFreshParty()
  const { id, lead, people, asked, bids } = party
  const act = (method: 'PUT' | 'DELETE', path?: string) => void run(() => withParty(method, path))
  return (
    <Part title="Your party">
      {standing(bids, Date.now()).map((b) => (
        <div key={b.party} className="asks">
          <p><b>{b.by.name}</b> asks you into a party{among(b)}.{id ? ' You would leave this one.' : ''} Everybody in it sees on the map where you are, but not where you live.</p>
          <div className="row"><button className="primary" disabled={busy} onClick={() => act('PUT', `/bids/${b.party}`)}>Join</button><button disabled={busy} onClick={() => act('DELETE', `/bids/${b.party}`)}>No</button></div>
        </div>
      ))}
      {id ? (
        <>
          <ul className="party">
            {people.map((p) => (
              <li key={p.id} data-here={!!p.at || p.id === me?.id || undefined}>
                <b>{p.id === me?.id ? 'You' : p.name}</b>{p.id === lead && <small>Leads</small>}
                {p.id !== me?.id && <span className="tag">{p.at ? <Whereabouts at={p.at} /> : 'Not playing'}</span>}
                {lead === me?.id && p.id !== me?.id && <button disabled={busy} onClick={() => act('DELETE', `/people/${p.id}`)}>Take out</button>}
              </li>
            ))}
            {asked.map((p) => <li key={p.id}><b>{p.name}</b><span className="tag">Asked. No answer yet</span><button disabled={busy} onClick={() => act('DELETE', `/people/${p.id}`)}>Take it back</button></li>)}
          </ul>
          <div className="row">{again && people.length > 1 && <button onClick={() => write('/party ')}>Say something</button>}<button disabled={busy} onClick={() => act('DELETE')}>{people.length > 1 ? 'Leave the party' : 'Never mind'}</button></div>
          {!room(party) && <p className="tag">{party.most} is as many as there can be, with those you asked.</p>}
        </>
      ) : <p>You are in none. Pick a friend below and invite them, or anybody from their page. A party stays together, however full a place is, and has a chat of its own.</p>}
      {said}
    </Part>
  )
}

function Friends({ again }: { again?: Again }) {
  const me = useMe()
  const { run, busy, said } = useWork()
  const { data: all } = useServer<Somebody[]>('/api/people', 'people')
  const [open, setOpen] = useState('')
  const [name, setName] = useState('')
  const [done, setDone] = useState('')
  const others = (all ?? []).filter((p) => p.id !== me?.id)
  const called = (id?: string) => (id === me?.id ? 'you' : all?.find((p) => p.id === id)?.name)
  const near = livesWith(me)
  const by = (p: Somebody) => (p.at ? 0 : 1)
  const [asks, friends, mine, asked, blocked] = [others.filter((p) => p.tie === 'asks'), others.filter((p) => p.tie === 'friend').sort((a, b) => by(a) - by(b)), others.filter((p) => near(p) && p.tie !== 'friend'), others.filter((p) => p.tie === 'asked' && !near(p)), others.filter((p) => p.tie === 'blocked')]
  const act = (work: () => Promise<unknown>) => void run(async () => { setDone(''); await work() })
  /** Whoever is asked needn't be there: it waits for them. */
  const ask = () => act(async () => {
    const to = await call<{ friends: boolean; name: string }>('POST', '/api/friends', { name: name.trim() })
    setName('')
    setDone(to.friends ? `You and ${to.name} are friends` : `${to.name} was asked. If they aren’t here they will see it when they are`)
  })
  const list = (people: Somebody[]) => (
    <ul>
      {people.map((p) => (
        <li key={p.id} data-here={!!p.at || undefined}>
          <button className="somebody" aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? '' : p.id)}>
            <b>{p.name}</b>
            {(p.host || p.admin || p.banned) && <small>{p.host ? 'Host' : p.admin ? 'Admin' : 'Banned'}</small>}
            <span className="tag">{p.at ? <Whereabouts at={p.at} /> : p.tie === 'asked' ? 'You asked. No answer yet' : p.tie === 'friend' || near(p) ? 'Not playing' : p.with && called(p.with) ? `Lives with ${called(p.with)}` : ''}</span>
          </button>
          {open === p.id && <Doings p={p} again={again} from="social" />}
        </li>
      ))}
    </ul>
  )
  return (
    <Part title="Friends">
      {!all ? <p role="status">Looking who is around…</p> : (
        <>
          {asks.map((p) => (
            <div key={p.id} className="asks">
              <p><b>{p.name}</b> would like to be your friend. Friends see where you are, and where you live.</p>
              <div className="row"><button className="primary" disabled={busy} onClick={() => act(() => call('PUT', `/api/friends/${p.id}`))}>Yes</button><button disabled={busy} onClick={() => act(() => call('DELETE', `/api/friends/${p.id}`))}>No</button><button disabled={busy} onClick={() => act(() => call('PUT', `/api/blocks/${p.id}`))}>Block</button></div>
            </div>
          ))}
          <form className="byname" onSubmit={(e) => (e.preventDefault(), name.trim() && ask())}>
            <label>Add a friend<input type="text" value={name} maxLength={25} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="Their username" onChange={(e) => (setName(e.target.value), setDone(''))} /></label>
            <button className="primary" disabled={busy || !name.trim()}>Ask</button>
          </form>
          {said}
          {done && <p role="status">{done}</p>}
          {friends.length ? list(friends) : <p>None yet. Ask somebody whose username you know, or send a link.</p>}
          {mine.length > 0 && <><h3>You live together</h3>{list(mine)}</>}
          {asked.length > 0 && <><h3>Waiting for an answer</h3>{list(asked)}</>}
          {blocked.length > 0 && <><h3>Blocked</h3>{list(blocked)}</>}
          {me && <div className="row"><button onClick={() => openPlayers(me.name, 'social')}>Your page</button><button onClick={() => openPlayers('', 'social')}>Who is best</button></div>}
        </>
      )}
    </Part>
  )
}

function Invite() {
  const { run, busy, said } = useWork()
  const [codes, setCodes] = useState<Codes | null>(null)
  return (
    <Part title="Invite a friend">
      <p>A link makes your friend a player in this world, with a lot of their own to claim. Where you live they see once you are friends in here as well.</p>
      <button className="primary" disabled={busy} onClick={() => void run(async () => setCodes(await call('POST', '/api/pairings', { friend: true })))}>{codes ? 'Make another link' : 'Make a link'}</button>
      {said}
      {codes && <Code key={codes.links[0]?.url} codes={codes} />}
    </Part>
  )
}

const DID: Record<string, string> = { op: 'made an admin of', deop: 'took admin away from', kick: 'signed out', ban: 'banned', unban: 'let in again', settle: 'closed a report about', god: 'turned god mode', story: 'moved the story of', remove: 'removed for good', place: 'put a home on a free lot:', clear: 'took a home off a free lot:', copy: 'copied a home of', rebuild: 'changed the home of', load: 'loaded a saved world' }
const when = (at: number) => new Date(at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
/** The models around people's homes. One of somebody new waits until an admin had a look at it. */
function Models({ after }: { after: () => Promise<unknown> }) {
  const { run, busy, said } = useWork()
  const { data: all, load } = useServer<Around[]>('/api/models', 'world')
  const [sure, setSure] = useState('')
  const [why, setWhy] = useState('')
  const decide = (m: Around, state: 'in' | 'out') => void run(async () => { await call('POST', `/api/models/${m.id}`, { state, why }); setSure(''); setWhy(''); await Promise.all([load(), after()]) })
  const [waiting, seen] = [(all ?? []).filter((m) => m.state === 'waiting'), (all ?? []).filter((m) => m.state === 'in')]
  const one = (m: Around) => (
    <li key={`${m.id} ${m.home}`} className="amodel">
      <Pictured home={m.home} of={m.id} name={m.name} />
      <div>
        <p><b>{m.name}</b>, brought by <b>{m.who || 'nobody any more'}</b> {when(m.came)}</p>
        <Credit of={{ by: m.who, credit: m.credit }} />
        {sure === m.id ? (
          <form onSubmit={(e) => { e.preventDefault(); decide(m, 'out') }}>
            <label>Why? It stays in the log<input type="text" maxLength={160} required autoFocus value={why} onChange={(e) => setWhy(e.target.value)} /></label>
            <p>The model is deleted here, from all of its homes. The rooms stay.</p>
            <div className="row"><button className="danger" disabled={busy}>Take it out</button><button type="button" onClick={() => setSure('')}>Never mind</button></div>
          </form>
        ) : <div className="row">
          {m.state === 'waiting' && <button className="primary" disabled={busy} onClick={() => decide(m, 'in')}>Let it in</button>}
          <button disabled={busy} onClick={() => { setSure(m.id); setWhy('') }}>Take it out</button>
        </div>}
      </div>
    </li>
  )
  return (
    <Part title="Models of homes">
      {waiting.length ? <ul>{waiting.map(one)}</ul> : <p>None is waiting.</p>}
      {waiting.length > 0 && <p className="tag">Until then the street sees the house inside of it. After one of somebody’s, the next ones are seen at once.</p>}
      {seen.length > 0 && <details><summary>Seen by everybody: {seen.length}</summary><ul>{seen.map(one)}</ul></details>}
      {said}
    </Part>
  )
}
/** What a home looks like from the street, with its model. */
function Pictured({ home, of, name }: { home: string; of: string; name: string }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let on = true
    void import('@/scene/homes/cards').then(({ keptCard }) => keptCard(`model ${home}`, of, () => call<Plan>('GET', `/api/blueprints/${home}`))).then((u) => on && setUrl(u), () => {})
    return () => void (on = false)
  }, [home, of])
  // eslint-disable-next-line @next/next/no-img-element
  return <span className="shot">{url && <img src={url} alt={name} />}</span>
}

/** What was reported, and what admins did about it and otherwise. */
function Admins() {
  const { run, busy, said } = useWork()
  const { data: reports, load } = useServer<Report[]>('/api/reports')
  const { data: log, load: look } = useServer<Noted[]>('/api/log', 'people')
  return (
    <>
      <Part title="Reports">
        {!reports?.length ? <p>Nothing is open.</p> : (
          <ul>
            {reports.map((r) => (
              <li key={r.id} className="report">
                <p><b>{r.who}</b> about <b>{r.whom}</b>, {when(r.at)}</p>
                <p>{r.why}</p>
                {r.said.length > 0 && <ul>{r.said.map((q, i) => <li key={i}><q>{q.text}</q></li>)}</ul>}
                <button disabled={busy} onClick={() => void run(async () => { await call('DELETE', `/api/reports/${r.id}`); await Promise.all([load(), look()]) })}>Done with it</button>
              </li>
            ))}
          </ul>
        )}
        {said}
      </Part>
      <Models after={look} />
      <Part title="What admins did">
        {!log?.length ? <p>Nothing yet.</p> : <ol className="log">{log.map((l) => <li key={l.id}><small>{when(l.at)}</small> <b>{l.who}</b> {DID[l.did] ?? l.did}{l.whom && ` ${l.whom}`}{l.note && l.did !== 'settle' && `${l.did === 'god' ? '' : ','} ${l.note}`}</li>)}</ol>}
        <p className="tag">Nobody can clear this.</p>
      </Part>
    </>
  )
}
