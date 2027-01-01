/** Living together: who lives in one's home, and being asked into that of somebody else. The server decides who may do what. */
import { useEffect, useState } from 'react'
import type { Household, Somebody } from '@/rules/base/answers'
import { note, useHud } from '@/state/game'
import { call, useServer } from '@/state/live'
import { useMe } from '@/state/me'
import { Code, type Codes, Part, useWork } from '@/ui/door/Parts'
import { moveInWith, moveOut, takeNews } from '@/state/reset'
import { Window } from '@/ui/Window'
import { Credit } from '@/ui/Credit'

/** Who lives here, and what the one it belongs to can do about that. */
export function WhoLivesHere() {
  const me = useMe()
  const { run, busy, said } = useWork()
  const { data: home } = useServer<Household | null>('/api/household', 'people')
  const { data: all } = useServer<Somebody[]>('/api/people', 'people')
  const [codes, setCodes] = useState<Codes | null>(null)
  const [sure, setSure] = useState('')
  const [who, setWho] = useState('')
  if (!me || !home) return null
  const others = (all ?? []).filter((p) => ![...home.people, ...home.asked].some((h) => h.id === p.id))
  const asking = others.find((p) => p.id === who) ?? others[0]
  const really = (id: string, ask: string, name: string, work: () => Promise<unknown>) => (
    <button disabled={busy} onBlur={() => setSure('')} onClick={() => (sure === id ? void run(work) : setSure(id))}>{sure === id ? ask : name}</button>
  )
  return (
    <Part title="Who lives here">
      {home.mine
        ? <p>Whoever lives with you has the run of the place: the lights, the furniture, all of it. Moving house and changing the building stay with you. Everybody keeps their own story and their own money.</p>
        : <p>This is {home.name}’s home, and yours to use. Furnish it, switch what you like. Moving it, changing the building and asking people in is up to {home.name}.</p>}
      {home.made && <Credit of={home.made} />}
      <ul>
        {home.people.map((p) => (
          <li key={p.id} className="line">
            <span>{p.name}{p.id === me.id && ' (you)'}<br /><span className="tag">{p.id !== home.owner ? 'Lives here' : home.mine ? 'It is your home' : 'It is their home'}</span></span>
            {home.mine && p.id !== me.id && really(p.id, 'Really? They have to leave', 'Show out', () => call('DELETE', `/api/household/people/${p.id}`))}
            {!home.mine && p.id === me.id && really(p.id, home.own ? 'Back to your own house?' : 'Really? You have no other house', 'Move out', moveOut)}
          </li>
        ))}
        {home.asked.map((p) => (
          <li key={p.id} className="line">
            <span>{p.name}<br /><span className="tag">Asked, no answer yet</span></span>
            <button disabled={busy} onClick={() => void run(() => call('DELETE', `/api/household/asked/${p.id}`))}>Take it back</button>
          </li>
        ))}
        {home.links > 0 && (
          <li className="line">
            <span>{home.links === 1 ? 'A link into your home' : `${home.links} links into your home`}<br /><span className="tag">Not used yet</span></span>
            <button disabled={busy} onClick={() => void run(async () => (await call('DELETE', '/api/household/links'), setCodes(null)))}>{home.links === 1 ? 'End it' : 'End them'}</button>
          </li>
        )}
      </ul>
      {home.mine && (
        <>
          <p><b>Whoever lives with you sees where the house stands.</b> If that is your real address, only ask people who may know it. Until they say yes they see your name, and nothing else.</p>
          <button className="primary" disabled={busy} onClick={() => void run(async () => setCodes(await call('POST', '/api/household/links')))}>{codes ? 'Make another link' : 'Invite somebody to live here'}</button>
          {codes && <Code key={codes.links[0]?.url} codes={codes} />}
          {asking && (
            <form onSubmit={(e) => (e.preventDefault(), void run(() => call('PUT', `/api/household/asked/${asking.id}`)))}>
              <label>
                Or ask somebody who plays here already
                <select value={asking.id} onChange={(e) => setWho(e.target.value)}>{others.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
              </label>
              <button disabled={busy}>Ask {asking.name}</button>
            </form>
          )}
        </>
      )}
      {said}
    </Part>
  )
}

/** Somebody asks one to move in, in the game or with a link: whose home it is, and what becomes of one's own, before anything happens. */
export function Asked({ afoot = false }: { afoot?: boolean }) {
  const me = useMe()
  const { over } = useHud()
  const { run, busy, said } = useWork()
  const [link, setLink] = useState<{ code: string; home: string } | null>(null)
  const [wrong, setWrong] = useState('')
  const [later, setLater] = useState<string[]>([])
  const [news, setNews] = useState(takeNews)
  useEffect(() => {
    const code = new URLSearchParams(location.hash.slice(1)).get('invite')
    if (!code) return
    history.replaceState(history.state, '', location.pathname + location.search)
    call<{ home: string }>('POST', '/api/invitation', { code }).then(({ home }) => home && setLink({ code, home }), (e: Error) => setWrong(e.message))
  }, [])
  useEffect(() => {
    if (!news) return
    const t = setTimeout(() => setNews(''), 12_000)
    return () => clearTimeout(t)
  }, [news])
  const asker = me?.asked?.find((a) => !later.includes(a.id))
  const name = link?.home ?? asker?.name
  // whoever walks around hears of it, and answers once the game waits
  const waits = afoot && !over
  useEffect(() => { if (waits && name) note(`${name} asks you to move in. Esc to answer`) }, [waits, name])
  if (wrong || (!name && news)) return <p className="note" role="status">{wrong || news}</p>
  if (!me || !name || waits || (afoot && over !== 'menu')) return null
  const close = () => (link ? setLink(null) : asker && setLater([...later, asker.id]))
  const living = me.household
  return (
    <Window name={`${name} asks you to move in`} kind="asked" onClose={close}>
      <p>It is {name}’s home, and you would live in it too: the same house, the same furniture, the same lights. It stays {name}’s, so moving it and changing the building is up to them.</p>
      <ul>
        <li>You wake up there from now on, and see where it stands.</li>
        <li>Your story, your money and your things come along.</li>
        {living?.mine && <li>Your own house stays where it is, with its lot, its furniture and the beds you dug. You can move back whenever you like.</li>}
        {living && !living.mine && <li>You move out at {living.name}’s.{living.own && ' Your own house still waits for you.'}</li>}
      </ul>
      {said}
      <div className="row">
        <button className="primary" disabled={busy} onClick={() => void run(() => moveInWith(link ? { code: link.code } : { with: asker!.id }))}>{busy ? 'Moving…' : 'Move in'}</button>
        <button disabled={busy} onClick={() => (link ? setLink(null) : void run(() => call('DELETE', `/api/household/asks/${asker!.id}`)))}>No, thanks</button>
        {!link && <button disabled={busy} onClick={close}>Later</button>}
      </div>
    </Window>
  )
}
