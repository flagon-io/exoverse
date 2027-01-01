'use client'
/**
 * The page of achievements, and the word one gets when there is a new one. What there is, and when it counts, is in rules/story/achievements.ts; the
 * server works it out by the same list, and only what it has written down stays.
 */
import { type CSSProperties, useEffect, useState } from 'react'
import { type Achievement, ACHIEVEMENTS, beenTo, due, finished, type Group, GROUPS, progress, type Reached, type Reward, tallyOf, titles, told, WALKS, WONDERS } from '@/rules/story/achievements'
import type { Pages } from '@/rules/lore/compile'
import { SITES } from '@/rules/space/planets'
import { SHELF } from '@/rules/things/shop'
import { knows, open, past, QUESTS, type Story } from '@/rules/story/story'
import { useShelf } from './Comics'
import { hasPage } from './FieldGuide'
import { playing, setHud, useHud } from '@/state/game'
import { god } from '@/state/god'
import { type Picture, Sticker } from '@/ui/icons'
import { useMe } from '@/state/me'
import { look } from '@/state/places'
import { covered, travelling } from '@/game/portal'
import { openPlayers } from '@/ui/players'
import { chime, deed, useStory } from '@/state/story'

export const COLORS: Record<Group, string> = { story: '#8dfc5a', here: '#7cc8ff', up: '#b98cff', doors: '#3f9dff', people: '#ff8fb3', home: '#ffb04d', money: '#ffd16b', odd: '#ff785c' }
const day = (at: number) => new Date(at * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
const amount = (a: Achievement, n: number) => (a.of[0] === 'cash' || a.of[0] === 'tally:earned' ? `$${n.toLocaleString('en-US')}` : n.toLocaleString('en-US'))
const tell = (r?: Reward | null) => [r?.cash && `$${r.cash.toLocaleString('en-US')}`, ...(r?.things ?? []).map((t) => SHELF[t].name), r?.title && `Title: ${r.title}`].filter(Boolean).join(', ')
const Bar = ({ k, busy }: { k: number; busy?: boolean }) => <span className="meter" data-busy={busy || undefined} style={{ '--k': Math.min(1, k) } as CSSProperties} aria-hidden />

/** The places one of them is about, if it names them. */
type Place = { name: string; been: boolean; at?: { lat: number; lon: number } }
function placesOf(a: Achievement, been: Set<string>): Place[] {
  return a.of.flatMap((f): Place[] => {
    const id = f.split('|')[0].slice(5)
    if (id === 'seen:*') return WONDERS.map((l) => ({ name: l.name, been: been.has(`seen:${l.id}`), at: l }))
    if (id.startsWith('seen:')) return WONDERS.filter((l) => `seen:${l.id}` === id).map((l) => ({ name: l.name, been: been.has(id), at: l }))
    if (/^way:.+\/\*$/.test(id)) return WALKS.filter((w) => `way:${w.id}/*` === id).flatMap((w) => w.spots.map(([name, lat, lon], i) => ({ name, been: been.has(`way:${w.id}/${i}`), at: { lat, lon } })))
    if (id.startsWith('land:') && id !== 'land:*' && !f.includes('|')) return SITES.filter((s) => `land:${s.id}` === id).map((s) => ({ name: s.name, been: been.has(id) }))
    return []
  })
}

export function Achievements() {
  const s = useStory()
  const { space } = useHud()
  const me = useMe()
  /** All of them, those that are nearly done, or, once the story is over, only what is left. */
  const [show, setShow] = useState<'all' | 'near' | 'left'>(() => (finished(s) ? 'left' : 'all'))
  const near = show === 'near'
  const [opened, setOpened] = useState<string | null>(null)
  const [now, been, quests] = [progress(s), beenTo(s), open(s)]
  const whole = !!me?.dev
  const stepsOf = (a: Achievement) => Math.min(a.steps.length, s.won[a.id]?.length ?? 0)
  const share = (a: Achievement) => (stepsOf(a) >= a.steps.length ? 0 : Math.min(1, now.get(a.id)! / a.steps[stepsOf(a)]))
  const known = (a: Achievement) => told(s, a, quests)
  const latest = ACHIEVEMENTS.flatMap((a) => (s.won[a.id] ?? []).slice(0, a.steps.length).map((at, step) => ({ a, at, step }))).sort((x, y) => y.at - x.at || y.step - x.step).filter((x, i, all) => all.findIndex((o) => o.a === x.a) === i).slice(0, 6)
  const close = ACHIEVEMENTS.filter((a) => (known(a) || whole) && share(a) >= 0.5).sort((a, b) => share(b) - share(a))
  const card = (a: Achievement) => <Card key={a.id} {...{ a, s, now: now.get(a.id)!, has: stepsOf(a), known: known(a), whole, places: known(a) || whole ? placesOf(a, been) : [], maps: !space && !!playing(), open: opened === a.id, toggle: () => setOpened(opened === a.id ? null : a.id) }} />
  return (
    <div className="feats">
      <Whole s={s} />
      {latest.length > 0 && show === 'all' && (
        <section>
          <h3>Newest</h3>
          <ul className="latest">{latest.map(({ a, at }) => <li key={a.id}><Sticker of={a.icon as Picture} size={40} color={COLORS[a.group]} /><b>{a.name}</b><small>{day(at)}</small></li>)}</ul>
        </section>
      )}
      <div className="sorts" role="group" aria-label="Which ones">
        {finished(s) && <button aria-pressed={show === 'left'} onClick={() => setShow('left')}>What is left<small>{ACHIEVEMENTS.filter((a) => stepsOf(a) < a.steps.length).length}</small></button>}
        <button aria-pressed={show === 'all'} onClick={() => setShow('all')}>All of them</button>
        <button aria-pressed={near} onClick={() => setShow('near')}>Nearly there<small>{close.length}</small></button>
        {me && <button className="apart" onClick={() => openPlayers(me.name, 'feats')}>Next to everybody else’s</button>}
      </div>
      {near ? (
        close.length ? <ul className="cards">{close.map(card)}</ul> : <p className="empty">Nothing is nearly done. That is also a kind of freedom.</p>
      ) : (Object.keys(GROUPS) as Group[]).map((g) => {
        const every = ACHIEVEMENTS.filter((a) => a.group === g)
        const [has, all] = tallyOf(s, every)
        const of = show === 'left' ? every.filter((a) => stepsOf(a) < a.steps.length).sort((a, b) => share(b) - share(a)) : every
        if (!of.length) return null
        // what one can't be told yet is one line, however much of it there is
        const dark = whole ? 0 : of.filter((a) => !known(a)).length
        return (
          <section key={g}>
            <h3>{GROUPS[g]}<small>{has} of {all}</small></h3>
            <ul className="cards">
              {of.filter((a) => whole || known(a)).map(card)}
              {dark > 0 && <li className="dark"><Sticker of="lock" size={40} color="#5d5a80" /><div><b>Something you haven’t come across yet</b>{dark > 1 && <p>{dark} of them, in fact.</p>}</div></li>}
            </ul>
          </section>
        )
      })}
      <Titles s={s} name={me?.name} />
    </div>
  )
}
function Card({ a, s, now, has, known, whole, places, maps, open, toggle }: { a: Achievement; s: Story; now: number; has: number; known: boolean; whole: boolean; places: Place[]; maps: boolean; open: boolean; toggle: () => void }) {
  const done = has >= a.steps.length
  const next = a.steps[Math.min(has, a.steps.length - 1)]
  const pays = tell(a.pays?.[Math.min(has, a.steps.length - 1)])
  const show = (p: Place) => { look({ name: p.name, ...p.at! }); setHud({ over: 'map' }) }
  const first = places.length === 1 ? places[0] : null
  return (
    <li data-done={done || undefined} data-some={has > 0 || undefined}>
      <Sticker of={a.icon as Picture} size={46} color={has ? COLORS[a.group] : '#5d5a80'} />
      <div>
        <div><b>{a.name}{whole && !known && <small>Hidden so far</small>}</b>{a.steps.length > 1 && <span className="pips" role="img" aria-label={`${has} of ${a.steps.length} steps`}>{a.steps.map((n, i) => <i key={n} data-on={i < has || undefined} />)}</span>}</div>
        <p>{a.say}</p>
        {done ? <em>Done, {day(s.won[a.id].at(-1)!)}</em> : <em>{next > 1 && <>{amount(a, Math.min(now, next))} of {amount(a, next)}</>}{pays && <span>{pays}</span>}</em>}
        {!done && next > 1 && <Bar k={now / next} />}
        {first && !first.been && first.at && maps && <button onClick={() => show(first)}>Show on the map</button>}
        {places.length > 1 && <button aria-expanded={open} onClick={toggle}>{open ? 'Never mind' : 'Which ones'}</button>}
        {open && places.length > 1 && <ul>{places.map((p) => <li key={p.name} data-been={p.been || undefined}><span>{p.name}</span>{p.been ? <small>Been there</small> : p.at && maps && <button onClick={() => show(p)}>Show on the map</button>}</li>)}</ul>}
      </div>
    </li>
  )
}
/** All there is in this game, as four shares and one number. */
function Whole({ s }: { s: Story }) {
  const { data: shelf } = useShelf()
  const [pages, setPages] = useState<Pages | null>(null)
  useEffect(() => { let on = true; void import('@/rules/lore/guide.json').then((m) => { if (on) setPages(m.pages as unknown as Pages) }); return () => { on = false } }, [])
  const ready = QUESTS.filter((q) => !q.soon && !q.hush)
  const all = pages && Object.entries(pages)
  const sum = (of: { pages: number }[]) => of.reduce((n, o) => n + o.pages, 0)
  // an issue that nobody has told one of yet counts as well, only not how long it is
  const read = shelf?.reduce((n, i) => n + (i.scenes?.length ? sum(i.scenes.filter((o) => o.have)) / Math.max(1, sum(i.scenes)) : 0), 0)
  const parts: [string, [number, number] | null][] = [
    ['Story', [ready.filter((q) => past(s, q.id)).length, ready.length]],
    ['Achievements', tallyOf(s)],
    [knows(s) ? 'Field Guide' : 'Something for later', all && [knows(s) ? all.filter(([r, p]) => hasPage(r, p, s.lore)).length : 0, all.length]],
    ['Comics', shelf ? [read!, shelf.length] : null],
  ]
  const shares = parts.map(([, p]) => (p ? p[0] / Math.max(1, p[1]) : 0))
  const total = Math.floor((shares.reduce((a, b) => a + b, 0) / parts.length) * 100)
  const busy = parts.some(([, p]) => !p)
  return (
    <header>
      <h2 aria-label={busy ? 'Working it out' : `${total} percent of everything`}><b data-busy={busy || undefined}>{busy ? '00' : total}%</b> <span>of everything</span></h2>
      {finished(s) && <p>{total < 100 ? 'The story is behind you. This is all the rest, and nothing on it is hidden any more.' : 'That was all of it. There is nothing left to do but live here.'}</p>}
      <dl>{parts.map(([name, p], i) => <div key={name}><dt>{name}</dt><dd>{p ? `${Math.floor(shares[i] * 100)}%` : ' '}</dd><Bar k={shares[i]} busy={!p} /></div>)}</dl>
    </header>
  )
}
function Titles({ s, name }: { s: Story; name?: string }) {
  const all = titles(s)
  if (!all.length) return null
  return (
    <section>
      <h3>Titles<small>{s.title ? `${name ?? 'You'}, ${s.title}` : 'None on'}</small></h3>
      <div className="titles" role="group" aria-label="What you call yourself">{['', ...all].map((t) => <button key={t} aria-pressed={s.title === t} onClick={() => deed({ do: 'title', what: t })}>{t || 'No title'}</button>)}</div>
    </section>
  )
}

// ---------- a new one ----------
/** What was sent already. Should the server see it another way, nobody hears of it over and over. */
const sent = new Set<string>()
/** More at once than this is somebody who did it all long ago. */
const FEW = 3
type Card_ = { key: string; icon: Picture; color: string; name: string; say: string }
export function NewAchievements() {
  const s = useStory()
  const { film, talk, letter, over, big, place } = useHud()
  const [line, setLine] = useState<Card_[]>([])
  const [shown, setShown] = useState<Card_ | null>(null)
  const free = film === null && !talk && !letter && !over && !big && !place
  useEffect(() => {
    if (god()) return
    // a moment later, since one deed is often followed by the next
    const t = setTimeout(() => {
      const all = due(s).filter(({ of, step }) => !sent.has(`${of.id} ${step}`))
      if (!all.length || !deed({ do: 'award' })) return
      for (const { of, step } of all) sent.add(`${of.id} ${step}`)
      const card = ({ of, step }: Reached): Card_ => ({ key: `${of.id} ${step}`, icon: of.icon as Picture, color: COLORS[of.group], name: of.name, say: [of.steps.length > 1 && of.steps[step] > 1 && `${amount(of, of.steps[step])} so far`, tell(of.pays?.[step])].filter(Boolean).join('. ') })
      const cash = all.reduce((n, { of, step }) => n + (of.pays?.[step]?.cash ?? 0), 0)
      setLine((l) => [...l, ...(all.length > FEW ? [{ key: `all ${all.length}`, icon: 'done' as const, color: '#8dfc5a', name: `${all.length} achievements`, say: `For what you have done already${cash ? `. $${cash.toLocaleString('en-US')}` : ''}` }] : all.map(card))])
    }, 900)
    return () => clearTimeout(t)
  }, [s])
  useEffect(() => {
    if (shown || !line.length || !free) return
    // nor behind the curtain, while one is on the way somewhere
    const t = setInterval(() => { if (!travelling() && !covered()) clearInterval(t), setShown(line[0]), setLine((l) => l.slice(1)), chime(true) }, 700)
    return () => clearInterval(t)
  }, [line, shown, free])
  useEffect(() => { if (!shown) return; const t = setTimeout(() => setShown(null), 4600); return () => clearTimeout(t) }, [shown])
  return <div className="feat" role="status">{shown && free && <p key={shown.key}><Sticker of={shown.icon} size={48} color={shown.color} /><span><small>Achievement</small><b>{shown.name}</b>{shown.say}</span></p>}</div>
}
