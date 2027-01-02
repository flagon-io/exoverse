/** The story as a tree: the episodes that lead to the end down the trunk, and next to each of them what can wait. */
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { ACTS, chapterName, EPISODES, episodeOf, numberOf, over, rough } from '@/rules/story/episodes'
import { aim, soFar } from '@/rules/story/sofar'
import { askOf, open, past, type Quest, stepOf, type Story } from '@/rules/story/story'
import { type Branch, type Mark, markOf, type Stop, stopMark, trunkOf } from '@/rules/story/tree'
import { goTo } from '@/rules/people/voices'
import { A_DAY, PAYS, seasonAt, SEASONS } from '@/rules/season/calendar'
import { foundOf, giftAfter } from '@/rules/season/found'
import { BOUTIQUE } from '@/rules/things/boutiques'
import { serverNow } from '@/rules/base/clock'
import { wayTo } from '@/rules/space/range'
import { staged, useWishes, wish } from '@/engine/base/wishes'
import { god, mayBeGod } from '@/state/god'
import { note, useHud } from '@/state/game'
import { useMe } from '@/state/me'
import { clock, jump, paid, useStory } from '@/state/story'
import { putFirst, useFirst } from '@/state/track'
import { Icon, type Picture, Sticker } from '@/ui/icons'
import { ShipNews } from './ShipNews'

const FACES: Record<string, [Picture, string]> = { 'An ordinary day': ['home', '#ffd16b'], 'Unstable connection': ['eye', '#8dfc5a'], 'Tourist information': ['map', '#7cc8ff'], 'Sights to see': ['map', '#ffd16b'], 'Lost and Found': ['box', '#f3f0e6'], 'Two of a kind': ['portal', '#3f9dff'], 'The lab': ['bench', '#8dfc5a'], 'Thin spots': ['water', '#6dffb0'], 'The Layover': ['mug', '#7cc8ff'], 'The leaf blower': ['rake', '#ffb04d'], 'Your own green': ['portal', '#8dfc5a'], 'A second front door': ['door', '#b98cff'],
  'The good buildings': ['map', '#3f9dff'], 'A very polite burglary': ['eye', '#d9bd8a'], 'Four opinions': ['eye', '#b9ad94'], 'The tower that stayed': ['map', '#b98a5a'], 'Two stolen seconds': ['turn', '#d9a441'], 'Gate fifty-two': ['friend', '#e0a06a'], 'The souvenir': ['box', '#d9bd8a'], 'The copy': ['map', '#ff7a4a'], 'The bottom of the harbor': ['water', '#4fc3c0'], Hands: ['eye', '#c8643c'], 'To whom it may concern': ['friend', '#ff8a5a'], 'One orange': ['sun', '#ff9a3f'], 'The last pin': ['pin', '#ff5a7a'],
  'Somebody else’s rocket': ['rocket', '#ff8f45'], 'The ship': ['ship', '#c9d2e2'], 'Miles and miles': ['ball', '#ffffff'], 'Something alive': ['trowel', '#8dfc5a'], 'The car nobody could find': ['garage', '#8fb8e0'], 'The wrong side': ['sound', '#7f86c0'],
  'Full of robots': ['junk', '#e0784a'], 'The oven': ['sun', '#ffb04d'], 'A smaller trash can': ['trash', '#ff7a4a'], 'Walking with the evening': ['sun', '#ff8a5a'], 'All the way down': ['moon', '#e0b48a'], 'Still a planet': ['moon', '#c9b8a0'], 'Fifty-five hellos': ['sound', '#ffd16b'],
  Creases: ['stars', '#b98cff'], 'The pillars': ['stars', '#d99a5a'], 'The slow table': ['turn', '#ffb469'], 'The wheel': ['stars', '#8fb8ff'], 'The end of the road': ['turn', '#c9d2e2'],
  'The pointy bit': ['map', '#c9d2e2'], 'Size 879': ['box', '#7ce0d0'], 'Bus number 78': ['garage', '#ff5a4a'], 'Still wet': ['palette', '#ff7a4a'], 'The family photo': ['friend', '#f3f0e6'], 'At the same time': ['moon', '#c9d2e2'], 'Many happy returns': ['sound', '#ffd16b'], 'Sorry again': ['friend', '#ff9ac0'], Nice: ['sun', '#7cc8ff'],
  'Do not descale': ['mug', '#ffc83d'], Allhours: ['portal', '#ffc83d'], 'Everybody knows this one': ['sound', '#ffc83d'], 'After you': ['door', '#ffc83d'], 'The same room': ['friend', '#ffc83d'] }
/** What one is after, and the story so far in plain sentences: the last three, or all of it. */
function SoFar({ s }: { s: Story }) {
  const [all, setAll] = useState(false)
  const told = soFar(s)
  return (
    <section className="sofar">
      <h3>What you are after</h3>
      <p className="errand">{aim(s)}</p>
      {told.length > 0 && <>
        <h3>The story so far</h3>
        <ol>{(all ? told : told.slice(-3)).map((say) => <li key={say}>{say}</li>)}</ol>
        {told.length > 3 && <button className="quiet" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Only the last bit' : 'From the beginning'}</button>}
      </>}
    </section>
  )
}
/** For whoever looks after a world: puts one's story at the beginning of an episode or a chapter, past it, or before it. */
function Jump({ kind, which, name }: { kind: 'episode' | 'chapter'; which: number; name: string }) {
  const [busy, wait] = useState(false)
  const to = (where: 'start' | 'done' | 'undone') => {
    wait(true)
    jump(where, kind, which).catch((e: Error) => { note(e.message, 'no'); wait(false) })
  }
  return (
    <div className="jump" role="group" aria-label={`${name}, for admins`}>
      <button className="quiet" disabled={busy} onClick={() => to('start')} title="All before it is done, and nothing after it">Start here</button>
      <button className="quiet" disabled={busy} onClick={() => to('done')} title="With all that it gives, and what it needs">Mark done</button>
      <button className="quiet" disabled={busy} onClick={() => to('undone')} title="What it gave goes back. The others stay as they are">Mark not done</button>
    </div>
  )
}
/** What the time of the year has to do, as one more quest: it is there while it lasts, by the clock of whoever looks, and nobody has to. */
function Seasonal({ s }: { s: Story }) {
  const [me, { finds }] = [useMe(), useWishes()]
  const asked = staged(me?.dev).season
  const one = SEASONS.find((o) => o.id === asked)
  const is = one ? { season: one, of: `${one.id} staged` } : seasonAt(serverNow(), -new Date().getTimezoneOffset() * 60)
  if (!is || !s.begun) return null
  const { season, of } = is
  const { all, spots } = foundOf(s, of, clock())
  const next = giftAfter(season.id, all)
  const until = new Date(2000, season.to[0] - 1, season.to[1]).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
  return (
    <section className="act">
      <h3>Until {until}</h3>
      <ul className="quests">
        <li className="now">
          <b>{season.name}</b>
          <p>{season.say}. They are on any street.</p>
          <ol><li>{next ? `Find ${season.many}: ${all}/${all + next.left}` : `Find ${season.many}. You have ${all}, and there is nothing left to win`}{spots.length >= A_DAY && '. That was all for today'}</li></ol>
          <span className="tag">For ${PAYS} each{next && `, and ${BOUTIQUE[next.what].name.replace(/^./, (c) => c.toLowerCase())}`}</span>
          <button className="quiet" aria-pressed={finds} onClick={() => wish({ finds: !finds })}>{finds ? 'Take it off the compass' : 'Show on the compass'}</button>
        </li>
      </ul>
    </section>
  )
}
/** What the page knows about whoever looks: their story, what there is to do, and whether nothing is locked for them. */
type Seen = { s: Story; now: Quest[]; post: boolean; whole: boolean; moves: boolean }
/** One quest, with what it asks for. */
function One({ q, bare = false, of: { s, now, post, whole } }: { q: Quest; /** What it is called stands above it already. */ bare?: boolean; of: Seen }) {
  const first = useFirst()
  const done = past(s, q.id)
  const at = now.some((o) => o.id === q.id)
  const { i, now: have } = stepOf(s, q)
  const to = at ? goTo(s, q) : null
  const leads = first && wayTo(s, first)?.id === q.id
  // whoever works on the game can look ahead, one at a time
  if (whole && !done && !at) return <li className="far"><details open={bare}><summary><b>{q.name}</b><small>{q.soon ? 'Not in the game yet' : 'Not yet'}</small></summary><p>{q.say}</p><ol>{q.steps.map((t) => <li key={t.say}>{t.say}{(t.many ?? 1) > 1 && ` ×${t.many}`}</li>)}</ol></details></li>
  return (
    <li className={done ? 'done' : at ? 'now' : undefined}>
      <b>{q.name}{done && <Icon of="done" size={18} />}</b>
      {at && <p>{q.say}</p>}
      {to && <ol><li>{to}</li></ol>}
      {at && !to && <ol>{q.steps.slice(0, i + 1).map((t, n) => <li key={t.say} className={n < i ? 'done' : undefined}>{n < i ? t.say : askOf(s, t, post)}{n === i && (t.many ?? 1) > 1 && ` ${have}/${t.many}`}</li>)}</ol>}
      {at && <span className="foot">{paid(q) && <span className="tag">For {paid(q)}</span>}<button className="quiet" aria-pressed={!!leads} onClick={() => putFirst(leads ? null : q.id)}>{leads ? 'First on your list' : 'Put it first'}</button></span>}
    </li>
  )
}
/** Some quests in their order. What is still to come is only a number, as finding out is the best part of it. */
function Quests({ all, of, bare = false }: { all: Quest[]; of: Seen; bare?: boolean }) {
  const told = all.filter((q) => of.whole || past(of.s, q.id) || of.now.some((o) => o.id === q.id))
  return <ul className={bare ? 'quests bare' : 'quests'}>{told.map((q) => <One key={q.id} q={q} of={of} bare={bare} />)}{told.length < all.length && <li className="far"><b>{all.length - told.length} more to come</b></li>}</ul>
}
const KNOT: Record<Mark, string> = { done: 'Done', now: 'To do', far: 'Not yet' }
/** What branches off: a small card that opens by itself. */
function Side({ b, of, shown, show }: { b: Branch; of: Seen; shown: boolean; show: () => void }) {
  const mark = markOf(of.s, b.quests, of.now)
  const body = <>{mark === 'done' ? <Icon of="done" size={20} /> : mark === 'far' ? <Icon of="lock" size={18} /> : <i aria-hidden />}<span><b>{b.name}</b>{b.n && <small>Episode {b.n}</small>}</span></>
  return (
    <li className={mark}>
      {mark === 'done' && !b.n ? <div>{body}</div> : <button aria-expanded={shown} aria-label={`${b.name}. On the side. ${KNOT[mark]}`} onClick={show}>{body}</button>}
      {shown && (b.n || mark !== 'done') && <>{b.n && of.moves && <Jump kind="episode" which={b.n} name={b.name} />}<Quests all={b.quests} of={of} bare={!b.n} /></>}
    </li>
  )
}
/** Nobody hears of a branch before they get to it. */
const told = (of: Seen, all: Branch[]) => all.filter((b) => of.whole || markOf(of.s, b.quests, of.now) !== 'far')
function Twigs({ all, of, shown, show }: { all: Branch[]; of: Seen; shown: string | null; show: (id: string | null) => void }) {
  return all.length > 0 && <ul className="twigs">{all.map((b) => <Side key={b.id} b={b} of={of} shown={shown === b.id} show={() => show(shown === b.id ? null : b.id)} />)}</ul>
}
/** One stop on the trunk, and what branches off there. */
function Trunk({ t, of, here, shown, show, twig, twigs }: { t: Stop; of: Seen; /** Where one is. */ here: boolean; shown: boolean; show: () => void; twig: string | null; twigs: (id: string | null) => void }) {
  const mark = stopMark(of.s, t, of.now)
  const [is, color] = FACES[t.e.name] ?? ['jobs', '#7cc8ff']
  const own = useRef<HTMLLIElement>(null)
  useEffect(() => { if (here) own.current?.scrollIntoView({ block: 'start' }) }, [here])
  const has = t.main.length > 0
  const body: ReactNode = <>
    {mark !== 'done' && <Sticker of={is} size={46} color={color} />}
    <span><b>{t.e.name}</b>{mark !== 'done' && t.e.say}</span>
    <em>{t.e.soon ? 'Still being written' : mark === 'done' ? '' : mark === 'far' ? 'Not yet' : `${t.main.filter((q) => past(of.s, q.id)).length} of ${t.main.length}`}</em>
  </>
  return (
    <li ref={own} className={`stop ${mark}${here ? ' here' : ''}`}>
      <i className="knot" title={KNOT[mark]}>{mark === 'done' ? <Icon of="done" size={20} /> : t.n}</i>
      <article>
        {has ? <button aria-expanded={shown} onClick={show}>{body}</button> : <div>{body}</div>}
        {shown && has && <>{of.moves && <Jump kind="episode" which={t.n} name={t.e.name} />}<Quests all={t.main} of={of} /></>}
      </article>
      <Twigs all={told(of, t.sides)} of={of} shown={twig} show={twigs} />
    </li>
  )
}
export function StoryPage() {
  const s = useStory()
  const { post } = useHud()
  const { sides } = useWishes()
  const now = open(s)
  const at = episodeOf(s)
  const [shown, show] = useState<number | null>(null)
  const [twig, twigs] = useState<string | null>(null)
  const errands = now.filter((q) => !numberOf(q.chapter))
  const done = EPISODES.filter((e) => over(s, e)).length
  // nothing is locked on a server for working on the game, nor for an admin
  useMe()
  const whole = mayBeGod()
  const moves = whole && !god()
  const of: Seen = { s, now, post: !!post, whole, moves }
  return (
    <div className="episodes">
      <aside>
      <header>
        <h2>Episode {at} of {EPISODES.length}</h2>
        <ol aria-label={`${done} of ${EPISODES.length} episodes are over`}>{EPISODES.map((e, i) => <li key={e.name} className={over(s, e) ? 'done' : i + 1 === at ? 'now' : undefined} title={whole || over(s, e) || i + 1 === at ? `${i + 1}. ${e.name}` : `${i + 1}`} />)}</ol>
        {post && <p>There is mail in the box in front of your house.</p>}
        {rough(at) && <p className="works"><b>You are past what is finished</b>Chapter one is done. Everything after it is still being worked on: play on if you like, but some of it is rough, and some episodes are missing. What you have stays yours.</p>}
        <ShipNews bare />
        {whole && <p className="fine">{moves ? 'You are an admin: open an episode to begin it, or to mark it done or not done. What it gives comes and goes with it.' : 'In god mode the story waits. Type /god in the chat to turn it off, and move about in it here.'}</p>}
      </header>
      <SoFar s={s} />
      </aside>
      <div>
      <div className="legend">
        <p><i className="trunk" />Main story</p>
        <p><i className="twig" />On the side, whenever you like</p>
        <label><input type="checkbox" checked={sides} onChange={(e) => wish({ sides: e.target.checked })} /> Side quests on my screen while I play</label>
      </div>
      {errands.length > 0 && <section className="act"><h3>{errands[0].chapter}</h3><Quests all={errands} of={of} /></section>}
      {ACTS.map((act, k) => {
        const { stops, loose } = trunkOf(act)
        const all = stops.filter((t) => whole || stopMark(s, t, now) !== 'far')
        const off = told(of, loose)
        const more = act.side ? loose.length - off.length : stops.length - all.length
        const known = all.length + off.length > 0
        return (
          <section key={act.name} className="act">
            <h3><small>{chapterName(k)}{act.time && known && `, ${act.time}`}{!act.ready && <i>Still being worked on</i>}</small>{known ? act.name : '? ? ?'}</h3>
            {known && <p>{act.say}</p>}
            {moves && act.episodes.some((e) => now.length > 0 && !e.soon) && <Jump kind="chapter" which={k + 1} name={act.name} />}
            <ol className={act.side ? 'tree loose' : 'tree'}>
              {off.length > 0 && <li><Twigs all={off} of={of} shown={twig} show={twigs} /></li>}
              {all.map((t) => <Trunk key={t.n} t={t} of={of} here={t.n === at} shown={(shown ?? at) === t.n} show={() => show((shown ?? at) === t.n ? 0 : t.n)} twig={twig} twigs={twigs} />)}
              {more > 0 && <li className="stop far rest"><i className="knot"><Icon of="lock" size={18} /></i><article><div><span><b>{more} {known ? 'more ' : ''}{more === 1 ? 'episode' : 'episodes'}</b></span></div></article></li>}
            </ol>
          </section>
        )
      })}
      <Seasonal s={s} />
      </div>
    </div>
  )
}
