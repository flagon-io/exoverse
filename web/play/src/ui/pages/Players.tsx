'use client'
/**
 * A player's page: who they are, what they have got up to, and how that compares. What is counted is in rules/story/records.ts, and the server
 * says in which place somebody is. What the one who looks has yet to come across is not told here either.
 */
import { type CSSProperties, type ReactNode, useEffect, useState } from 'react'
import type { Best, Profile, Somebody } from '@/rules/base/answers'
import { PLAIN } from '@/rules/people/looks'
import { ACHIEVEMENTS, type Group, GROUPS, tallyOf, told } from '@/rules/story/achievements'
import { numbers, type RecordOf, RECORDS, toldOf } from '@/rules/story/records'
import { open, type Story } from '@/rules/story/story'
import { onStepBack } from '@/state/game'
import { call, useServer } from '@/state/live'
import { useMe } from '@/state/me'
import { atPlayers, backFromPlayers, leftPlayers, openPlayers } from '@/ui/players'
import { useStory } from '@/state/story'
import { useWork } from '@/ui/door/Parts'
import { type Picture, Sticker } from '@/ui/icons'
import type { Again } from '@/game/visiting'
import { COLORS } from './Achievements'
import { Doings } from './Doings'
import { Figure } from './Wardrobe'

const MEDALS = ['#ffd16b', '#d5dbea', '#e59a5c']
const count = (n: number) => n.toLocaleString('en-US')
const amount = (r: RecordOf, n: number) => (r.money ? `$${count(n)}` : count(n))
const nth = (n: number) => `${count(n)}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? 'th'}`
const day = (at: number, year = false) => new Date(at).toLocaleDateString('en-US', { month: year ? 'long' : 'short', day: 'numeric', ...(year && { year: 'numeric' }) })
const tint = (color: string) => ({ '--tint': color }) as CSSProperties

/** whom: a username, "by/…" for who is best at something, or nothing for where one looks for either. */
export function Players({ whom, again }: { whom: string; again?: Again }) {
  useEffect(() => onStepBack(backFromPlayers), [])
  useEffect(() => atPlayers(whom), [whom])
  useEffect(() => leftPlayers, [])
  const stat = whom === '' ? RECORDS[0].id : whom.startsWith('by/') ? whom.slice(3) : null
  return stat === null ? <Page key={whom.toLowerCase()} name={whom} again={again} /> : <Boards stat={stat} />
}

/** What the one who looks may hear of: nothing here gives away what they have yet to come across. */
function useTold(s: Story) {
  const quests = open(s)
  return { record: (r: RecordOf) => toldOf(s, r, quests), feat: (a: (typeof ACHIEVEMENTS)[number]) => told(s, a, quests) }
}

function Page({ name, again }: { name: string; again?: Again }) {
  const s = useStory()
  const me = useMe()
  const may = useTold(s)
  const { data: p, error } = useServer<Profile>(`/api/players/${encodeURIComponent(name)}`)
  const { data: known } = useServer<Somebody>(`/api/people?name=${encodeURIComponent(name)}`, 'people')
  if (!p) return <div className="players">{error ? <div className="nobody"><Sticker of="friend" size={72} color="#5d5a80" /><h2>{error}</h2><p>They may have another name by now. People do.</p><button onClick={() => openPlayers('')}>Look for somebody</button></div> : <p role="status">Looking them up…</p>}</div>
  const mine = p.id === me?.id
  const [has, of] = tallyOf(p)
  const own = mine ? null : numbers(s)
  const [shown, dark] = [RECORDS.filter(may.record), RECORDS.filter((r) => !may.record(r) && p.numbers[r.id]).length]
  const title = ACHIEVEMENTS.find((a) => a.pays?.some((x) => x?.title === p.title))
  const latest = ACHIEVEMENTS.flatMap((a) => (p.won[a.id] ?? []).slice(0, a.steps.length).map((at, step) => ({ a, at, step }))).sort((x, y) => y.at - x.at || y.step - x.step)
  const best = shown.filter((r) => p.numbers[r.id]).sort((a, b) => p.numbers[a.id].place - p.numbers[b.id].place || p.numbers[b.id].of - p.numbers[a.id].of)[0]
  return (
    <div className="players">
      <header>
        <div className="stand"><Figure looks={p.looks ?? PLAIN} near="all" /></div>
        <div>
          <h1>{p.name}</h1>
          <p className="chips">
            {title && may.feat(title) && <b style={tint('#ffd16b')}>{p.title}</b>}
            {(p.host || p.admin) && <b style={tint('#b98cff')}>{p.host ? 'Host' : 'Admin'}</b>}
            {known?.at && <b style={tint('#7cc8ff')}>Playing now</b>}
          </p>
          <p>Here since {day(p.since, true)}{mine && '. This is what others see of you'}</p>
          <div className="whole">
            <b>{Math.floor((has * 100) / of)}%</b>
            <span>of all achievements<small>{count(has)} of {count(of)} steps</small></span>
            <i className="meter" style={{ '--k': has / of } as CSSProperties} aria-hidden />
          </div>
          {best && <p className="proud">Best at <button onClick={() => openPlayers(`by/${best.id}`)}>{best.name}</button>: {nth(p.numbers[best.id].place)} of {count(p.numbers[best.id].of)}</p>}
          <div className="row">
            {!mine && known && <Tie who={known} />}
            {!mine && me && <button onClick={() => openPlayers(me.name)}>Your page</button>}
            <button onClick={() => openPlayers('')}>Who is best</button>
          </div>
        </div>
      </header>
      {!mine && known && <details><summary>Invite, block or report</summary><Doings p={known} again={again} /></details>}
      <section>
        <h3>In numbers</h3>
        <ul className="numbers">
          {shown.map((r) => {
            const n = p.numbers[r.id]
            const yours = own?.get(r.id) ?? 0
            return (
              <li key={r.id} style={tint(COLORS[r.group])} data-none={!n || undefined}>
                <button onClick={() => openPlayers(`by/${r.id}`)} title={r.say}>
                  <Sticker of={r.icon as Picture} size={38} color={n ? COLORS[r.group] : '#5d5a80'} />
                  <span>{r.name}</span>
                  <b>{n ? amount(r, n.n) : r.money ? '$0' : '0'}</b>
                  <em>{n ? <Place {...n} /> : 'None yet'}{own && <small data-up={yours > (n?.n ?? 0) || undefined}>You: {amount(r, yours)}</small>}</em>
                </button>
              </li>
            )
          })}
          {dark > 0 && <li className="dark"><Sticker of="lock" size={38} color="#5d5a80" /><p>{dark === 1 ? 'Something' : `${dark} things`} you haven’t come across yet</p></li>}
        </ul>
      </section>
      <div className="halves">
        <section>
          <h3>By kind</h3>
          <ul className="kinds">
            {(Object.keys(GROUPS) as Group[]).map((g) => {
              const every = ACHIEVEMENTS.filter((a) => a.group === g)
              const [n, most] = tallyOf(p, every)
              const [you] = tallyOf(s, every)
              return <li key={g} style={tint(COLORS[g])}><b>{GROUPS[g]}</b><small>{n} of {most}{!mine && `. You: ${you}`}</small><i className="meter" style={{ '--k': n / most, '--you': mine || !you ? undefined : you / most } as CSSProperties} aria-hidden /></li>
            })}
          </ul>
        </section>
        <section>
          <h3>Lately</h3>
          {latest.length ? (
            <ol className="lately">
              {latest.slice(0, 8).map(({ a, at, step }) => may.feat(a)
                ? <li key={`${a.id} ${step}`}><Sticker of={a.icon as Picture} size={34} color={COLORS[a.group]} /><span><b>{a.name}</b><small>{a.say}{a.steps.length > 1 && `. Step ${step + 1} of ${a.steps.length}`}</small></span><time>{day(at * 1000)}</time></li>
                : <li key={`${a.id} ${step}`} className="dark"><Sticker of="lock" size={34} color="#5d5a80" /><span>Something you haven’t come across yet</span><time>{day(at * 1000)}</time></li>)}
            </ol>
          ) : <p>{mine ? 'Nothing so far. The day is young.' : 'Nothing so far. They may be busy living.'}</p>}
        </section>
      </div>
    </div>
  )
}
/** In which place that is. */
function Place({ place, of }: { place: number; of: number }) {
  const top = Math.ceil((place / of) * 100)
  return <span className="rank" style={place <= 3 && of > 1 ? tint(MEDALS[place - 1]) : undefined} data-medal={(place <= 3 && of > 1) || undefined}>{of === 1 ? 'The only one' : of >= 20 && place > 3 && top <= 50 ? `Top ${top}%` : `${nth(place)} of ${count(of)}`}</span>
}
/** What one has to do with them, and whether one would like to. The rest is in Doings. */
function Tie({ who }: { who: Somebody }) {
  const { run, busy, said } = useWork()
  const ask = (text: string) => <button className="primary" disabled={busy} onClick={() => void run(() => call('PUT', `/api/friends/${who.id}`))}>{text}</button>
  return <>{who.tie === 'friend' ? <b className="tied">You are friends</b> : who.tie === 'asked' ? <><b className="tied">Request pending</b><button disabled={busy} onClick={() => void run(() => call('DELETE', `/api/friends/${who.id}`))}>Cancel it</button></> : ask(who.tie === 'asks' ? 'Be friends too' : 'Be friends')}{said}</>
}

/** Who is best at what, and where one looks for somebody. */
function Boards({ stat }: { stat: string }) {
  const s = useStory()
  const me = useMe()
  const may = useTold(s)
  const [name, setName] = useState('')
  const shown = RECORDS.filter(may.record)
  const r = shown.find((o) => o.id === stat)
  return (
    <div className="players boards">
      <form role="search" onSubmit={(e) => (e.preventDefault(), name.trim() && openPlayers(name.trim()))}>
        <label>Look for somebody<input type="search" value={name} maxLength={24} autoComplete="off" spellCheck={false} placeholder="Their username" onChange={(e) => setName(e.target.value)} /></label>
        <button disabled={!name.trim()}>Look them up</button>
        {me && <button type="button" onClick={() => openPlayers(me.name)}>Your page</button>}
      </form>
      <div className="best">
        <nav aria-label="Best at what">
          {shown.map((o) => <button key={o.id} aria-current={o.id === stat || undefined} style={tint(COLORS[o.group])} onClick={() => openPlayers(`by/${o.id}`)}><Sticker of={o.icon as Picture} size={28} color={COLORS[o.group]} />{o.name}</button>)}
        </nav>
        {r ? <Board key={r.id} r={r} me={me?.name} /> : <Empty>That is something you haven’t come across yet.</Empty>}
      </div>
    </div>
  )
}
const Empty = ({ children }: { children: ReactNode }) => <section><p>{children}</p></section>
function Board({ r, me }: { r: RecordOf; me?: string }) {
  const { data, error } = useServer<Best[]>(`/api/records/${r.id}`)
  const { data: own } = useServer<Profile>(`/api/players/${encodeURIComponent(me ?? '')}`)
  const [most, mine] = [data?.[0]?.n ?? 1, own?.numbers[r.id]]
  return (
    <section style={tint(COLORS[r.group])}>
      <h2>{r.name}<small>{r.say}</small></h2>
      {error ? <p role="alert" className="wrong">{error}</p> : !data ? <p role="status">Counting…</p> : !data.length ? <p>Nobody yet. It could be you.</p> : (
        <ol>
          {data.map((b) => (
            <li key={b.name} data-me={b.name === me || undefined} data-medal={b.place <= 3 || undefined} style={b.place <= 3 ? ({ '--medal': MEDALS[b.place - 1] } as CSSProperties) : undefined}>
              <button onClick={() => openPlayers(b.name)}><i>{b.place}</i><b>{b.name}</b><span className="meter" style={{ '--k': b.n / most } as CSSProperties} aria-hidden /><em>{amount(r, b.n)}</em></button>
            </li>
          ))}
        </ol>
      )}
      {data && mine && !data.some((b) => b.name === me) && <p>You are {nth(mine.place)} of {count(mine.of)}, with {amount(r, mine.n)}.</p>}
    </section>
  )
}
