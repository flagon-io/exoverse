/** Everybody else, a page each: friends and the party, who lives with one, and what those look after who run this world. What belongs to one's account is on its own page. */
import { type ReactNode, useEffect, useState } from 'react'
import type { Around, Called, Noted, Report, Somebody } from '@/rules/base/answers'
import { body, type BodyId } from '@/rules/space/planets'
import { write } from '@/state/speech'
import { Doings, livesWith } from './Doings'
import { WhoLivesHere } from './Household'
import { call, useServer } from '@/state/live'
import { useMe } from '@/state/me'
import { openPlayers } from '@/ui/players'
import { useFreshParty, useParty, withParty } from '@/state/party'
import { among, placeOf, room, standing } from '@/rules/play/party'
import type { Plan } from '@/rules/home/plan'
import { Credit } from '@/ui/Credit'
import { Code, type Codes, Part, useWork } from '@/ui/door/Parts'
import type { Again } from '@/game/visiting'

const ROOMS = ['home', 'admin'] as const
type Room = (typeof ROOMS)[number]
/** again: there is a game to go on with, and to visit somebody in. part and onPart: where the address says which page is open. */
export function Social({ again, part, onPart }: { again?: Again; part?: string | null; onPart?: (to: Room | null) => void }) {
  const me = useMe()
  const [own, setOwn] = useState<Room | null>(null)
  const may = (r: Room) => (r === 'home' ? !!me?.household : !!me?.admin)
  const at = ROOMS.find((r) => r === (onPart ? part : own) && may(r)) ?? null
  const rooms = [null, ...ROOMS.filter(may)]
  const friends = useServer<Somebody[]>('/api/people', 'people')
  const asks = friends.data?.filter((p) => p.tie === 'asks').length ?? 0
  return (
    <div className="sheet social" data-room={at ?? 'friends'}>
      {rooms.length > 1 && (
        <nav aria-label="Social">
          {rooms.map((r) => <button key={r ?? ''} aria-current={at === r || undefined} onClick={() => (onPart ?? setOwn)(r)}>{r === 'home' ? 'Who lives with you' : r === 'admin' ? 'Admin' : 'Friends'}{!r && asks > 0 && <b>{asks}</b>}</button>)}
        </nav>
      )}
      {at === 'home' ? <div className="one"><WhoLivesHere /></div> : at === 'admin' ? <Admins /> : <><div><Friends again={again} all={friends.data ?? null} /></div><div><Together again={again} /><Invite /></div></>}
    </div>
  )
}

/** Where somebody is: what they are at, or the town for whoever may know that. */
function Whereabouts({ at }: { at: NonNullable<Somebody['at']> }) {
  const [town, setTown] = useState<string | null>(null)
  const { spot, out, apart } = at
  const [e, s] = [spot?.e, spot?.s]
  const place = placeOf(at)
  useEffect(() => {
    if (e === undefined || s === undefined) return
    let on = true
    call<Called>('GET', `/api/world/names?e=${e}&s=${s}`).then((c) => on && setTown(c.of ?? c.name), () => {})
    return () => void (on = false)
  }, [e, s])
  if (out) return <>Playing, by {body(out as BodyId)?.name.replace('The', 'the') ?? 'somewhere far off'}</>
  if (apart) return <>Close by, in another copy of the place. Get into one party to meet</>
  if (place) return <>{place}</>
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
          <p><b>{b.by.name}</b> asks you into a party{among(b)}.{id ? ' You would leave this one.' : ''} Everybody in it sees when you play, and whether you are at home or at a landmark, but not where you live.</p>
          <div className="row"><button className="primary" disabled={busy} onClick={() => act('PUT', `/bids/${b.party}`)}>Join</button><button disabled={busy} onClick={() => act('DELETE', `/bids/${b.party}`)}>No</button></div>
        </div>
      ))}
      <ul className="party">
        {id && people.map((p) => (
          <li key={p.id} data-here={!!p.at || p.id === me?.id || undefined}>
            <b>{p.id === me?.id ? 'You' : p.name}</b>{p.id === lead && <small>Leads</small>}
            {p.id !== me?.id && <span className="tag">{p.at ? <Whereabouts at={p.at} /> : 'Not playing'}</span>}
            {lead === me?.id && p.id !== me?.id && <button disabled={busy} onClick={() => act('DELETE', `/people/${p.id}`)}>Take out</button>}
          </li>
        ))}
        {!id && <li data-here><b>You</b></li>}
        {asked.map((p) => <li key={p.id}><b>{p.name}</b><span className="tag">Asked. No answer yet</span><button disabled={busy} onClick={() => act('DELETE', `/people/${p.id}`)}>Cancel</button></li>)}
        {Array.from({ length: Math.max(0, party.most - Math.max(1, people.length) - asked.length) }, (_, i) => <li key={i} className="free">Free</li>)}
      </ul>
      {id
        ? <div className="row">{again && people.length > 1 && <button onClick={() => write('/party ')}>Say something</button>}<button disabled={busy} onClick={() => act('DELETE')}>{people.length > 1 ? 'Leave the party' : 'Never mind'}</button></div>
        : <p>Invite a friend, or anybody from their page. A party has a chat of its own. You see each other at landmarks, in one ship and off the earth, and at home with a key.</p>}
      {said}
    </Part>
  )
}

/** How long ago something was. */
const days = (ms: number) => { const n = Math.floor(ms / 86_400_000); return n < 1 ? 'less than a day' : n === 1 ? 'a day' : `${n} days` }
/** How long is left, with the day that has begun. */
const left = (ms: number) => days(ms + 86_399_999)
function Friends({ again, all }: { again?: Again; all: Somebody[] | null }) {
  const me = useMe()
  const party = useParty()
  const { run, busy, said } = useWork()
  const [open, setOpen] = useState('')
  const [name, setName] = useState('')
  const [done, setDone] = useState('')
  const [now] = useState(Date.now)
  const others = (all ?? []).filter((p) => p.id !== me?.id)
  const near = livesWith(me)
  const by = (p: Somebody) => (p.at ? 0 : 1)
  const [asks, friends, pending, blocked] = [others.filter((p) => p.tie === 'asks'), others.filter((p) => p.tie === 'friend' || (near(p) && !p.tie)).sort((a, b) => by(a) - by(b)), others.filter((p) => p.tie === 'asked'), others.filter((p) => p.tie === 'blocked')]
  const act = (work: () => Promise<unknown>, then = '') => void run(async () => { setDone(''); await work(); setDone(then) })
  /** Whoever is asked needn't be there: it waits for them. */
  const ask = () => void run(async () => {
    setDone('')
    const to = await call<{ friends: boolean; name: string }>('POST', '/api/friends', { name: name.trim() })
    setName('')
    setDone(to.friends ? `You and ${to.name} are friends` : `${to.name} was asked. If they aren’t here they will see it when they are`)
  })
  const invited = (p: Somebody) => [...party.people, ...party.asked].some((m) => m.id === p.id)
  const one = (p: Somebody, say: ReactNode, quick?: ReactNode) => (
    <li key={p.id} data-here={!!p.at || undefined}>
      <div className="friend">
        <button className="somebody" aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? '' : p.id)}>
          <b>{p.name}</b>
          {(p.host || p.admin || p.banned) && <small>{p.host ? 'Host' : p.admin ? 'Admin' : 'Banned'}</small>}
          <span className="tag">{say}</span>
        </button>
        {quick}
      </div>
      {open === p.id && <Doings p={p} again={again} from="social" />}
    </li>
  )
  return (
    <Part title="Friends">
      <form className="byname" onSubmit={(e) => (e.preventDefault(), name.trim() && ask())}>
        <label>Add a friend<input type="text" value={name} maxLength={25} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="Their username" onChange={(e) => (setName(e.target.value), setDone(''))} /></label>
        <button className="primary" disabled={busy || !name.trim()}>Ask</button>
      </form>
      {said}
      {done && <p role="status">{done}</p>}
      {!all ? <p role="status">Looking who is around…</p> : (
        <>
          {asks.map((p) => (
            <div key={p.id} className="asks">
              <p><b>{p.name}</b> would like to be your friend. Friends see when you play, and whether you are at home or at a landmark. They don’t see where you live, unless you give them a key.{p.asked && <small>Asked {days(now - p.asked.at)} ago. Runs out in {left(p.asked.until - now)}</small>}</p>
              <div className="row"><button className="primary" disabled={busy} onClick={() => act(() => call('PUT', `/api/friends/${p.id}`), `You and ${p.name} are friends`)}>Yes</button><button disabled={busy} onClick={() => act(() => call('DELETE', `/api/friends/${p.id}`))}>No</button><button disabled={busy} onClick={() => act(() => call('PUT', `/api/blocks/${p.id}`))}>Block</button></div>
            </div>
          ))}
          {friends.length > 0
            ? <ul>{friends.map((p) => one(p, <>{p.at ? <Whereabouts at={p.at} /> : 'Not playing'}{near(p) && '. Lives with you'}</>, room(party) && !invited(p) && <button disabled={busy} onClick={() => act(() => withParty('PUT', `/people/${p.id}`), `${p.name} has ten minutes to say yes`)}>Invite</button>))}</ul>
            : pending.length + asks.length === 0 && <p className="none">Nobody yet. Ask somebody whose username you know. They don’t have to be online.</p>}
          {pending.length > 0 && (
            <>
              <h3>Pending</h3>
              <ul>{pending.map((p) => one(p, p.asked && <>Asked {days(now - p.asked.at)} ago. Runs out in {left(p.asked.until - now)}</>, <button disabled={busy} onClick={() => act(() => call('DELETE', `/api/friends/${p.id}`), `You no longer ask ${p.name}`)}>Cancel</button>))}</ul>
            </>
          )}
          {blocked.length > 0 && <details><summary>Blocked: {blocked.length}</summary><ul>{blocked.map((p) => one(p, '', <button disabled={busy} onClick={() => act(() => call('DELETE', `/api/blocks/${p.id}`))}>Unblock</button>))}</ul></details>}
        </>
      )}
      {me && <div className="row ends"><button onClick={() => openPlayers(me.name, 'social')}>Your page</button><button onClick={() => openPlayers('', 'social')}>Who is best</button></div>}
    </Part>
  )
}

function Invite() {
  const { run, busy, said } = useWork()
  const [codes, setCodes] = useState<Codes | null>(null)
  return (
    <Part title="Not playing yet?">
      <p>A link lets somebody new into this world, with a lot of their own to claim.</p>
      <button disabled={busy} onClick={() => void run(async () => setCodes(await call('POST', '/api/pairings', { friend: true })))}>{codes ? 'Make another link' : 'Make a link'}</button>
      {said}
      {codes && <Code key={codes.links[0]?.url} codes={codes} />}
    </Part>
  )
}

const DID: Record<string, string> = { op: 'made an admin of', deop: 'took admin away from', kick: 'signed out', ban: 'banned', unban: 'let in again', settle: 'closed a report about', god: 'turned god mode', story: 'moved the story of', remove: 'removed for good', place: 'put a home on a free lot:', clear: 'took a home off a free lot:', copy: 'copied a home of', rebuild: 'changed the home of', bar: 'took off the street the home of', unbar: 'allowed again a home of', load: 'loaded a saved world' }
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
            <p>It goes from all of its homes. The rooms stay.</p>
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
      <div><Part title="Reports">
        {!reports?.length ? <p>Nothing is open.</p> : (
          <ul>
            {reports.map((r) => (
              <li key={r.id} className="report">
                <p><b>{r.who}</b> about {r.home && 'the home of '}<b>{r.whom}</b>, {when(r.at)}</p>
                <p>{r.why}</p>
                {r.said.length > 0 && <ul>{r.said.map((q, i) => <li key={i}><q>{q.text}</q></li>)}</ul>}
                <button disabled={busy} onClick={() => void run(async () => { await call('DELETE', `/api/reports/${r.id}`); await Promise.all([load(), look()]) })}>Done with it</button>
              </li>
            ))}
          </ul>
        )}
        {said}
      </Part>
      <Models after={look} /></div>
      <div><Part title="What admins did">
        {!log?.length ? <p>Nothing yet.</p> : <ol className="log">{log.map((l) => <li key={l.id}><small>{when(l.at)}</small> <b>{l.who}</b> {DID[l.did] ?? l.did}{l.whom && ` ${l.whom}`}{l.note && l.did !== 'settle' && `${l.did === 'god' ? '' : ','} ${l.note}`}</li>)}</ol>}
        <p className="tag">Nobody can clear this.</p>
      </Part></div>
    </>
  )
}
