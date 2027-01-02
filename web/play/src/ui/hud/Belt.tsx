/** How the story looks: what there is to do, what somebody says, a letter, the belt at the bottom of the screen, and the pages for what one owns. */
import { type CSSProperties, type DragEvent, type ReactNode, useEffect, useMemo, useState } from 'react'
import type { Letter } from '@/rules/story/mail'
import { ALL_GOODS, count, covers, type Good, GOODS, type Load, tellLoad } from '@/rules/things/goods'
import { askOf, BINS, carried, DRAWERS, errandNeeds, GEAR, open, owned, type Made, PARTS, past, POCKETS, type Quest, roomAtHome, stepOf, type Story, THINGS, TILDA } from '@/rules/story/story'
import { knownOf } from '@/rules/things/gear'
import { ACTS, chapterName, type Episode, EPISODES, episodeOf, numberOf, over, questsOf, rough } from '@/rules/story/episodes'
import { aim, soFar } from '@/rules/story/sofar'
import { ENGINES } from '@/rules/space/warp'
import { ON_PACK, spent } from '@/rules/things/pack'
import { note, press, setHud, useHud } from '@/state/game'
import { ShipNews } from '@/ui/pages/ShipNews'
import { Icon, type Picture, Sticker } from '@/ui/icons'
import { usePurse } from '@/state/purse'
import { god, mayBeGod } from '@/state/god'
import { clock, deed, did, jump, paid, stow, useStory } from '@/state/story'
import { useFirst } from '@/state/track'
import { wayTo } from '@/rules/space/range'
import { ALL_FLUIDS, BLUE, FLUIDS, noPortal, TANK } from '@/rules/things/fluids'
import { pourOf, useDial } from '@/game/dial'
import { endless } from '@/rules/lab/mine'
import { has, lay, PLACES, rowOf, type Tool, TOOLS, useTools } from '@/game/hands/tools'
import { Heard } from '@/ui/Heard'
import { HOME } from '@/rules/home/house'
import { lackFor, lacks } from '@/rules/home/needs'
import { goTo } from '@/rules/people/voices'
import { HERE } from '@/state/layouts'
import { nest, useMe } from '@/state/me'
import { furnished } from './Missing'
import { Cap, Said } from './Said'
import { staged, useWishes, wish } from '@/engine/base/wishes'
import { BOUTIQUE, boutiqueOf } from '@/rules/things/boutiques'
import { SHADES } from '@/rules/things/palette'
import { useLoaded } from '@/state/palette'
import { serverNow } from '@/rules/base/clock'
import { A_DAY, PAYS, seasonAt, SEASONS } from '@/rules/season/calendar'
import { foundOf, giftAfter } from '@/rules/season/found'
import { bodyOf, isGun, ON_CUTTER } from '@/rules/things/guns'
import { Belongings, Carried } from '@/ui/pages/Shopkeep'
import { KeyRing } from '@/ui/pages/Keyring'
import { Kept, useKept } from './Kept'

const PICTURE: Record<Tool, Picture> = { hands: 'hand', cutter: 'cutter', portalgun: 'portalgun', ball: 'ball', club: 'club', rake: 'rake', light: 'light', blaster: 'blaster', jet: 'jetpack', fob: 'fob', moonjar: 'moonjar', tuesday: 'tuesday' }

/** The belt: what the keys from 1 on hold. */
export function Belt() {
  const s = useStory()
  const { jetpack } = usePurse()
  const { armed, space, cut, lift } = useHud()
  const { hand, on, used, ball } = useTools()
  const arranged = useWishes()
  const dialed = useDial()
  const filled = useLoaded()
  const [, again] = useState(0)
  // a gadget that is ready again says so without anybody pressing anything
  useEffect(() => { const t = setInterval(() => again((n) => n + 1), 500); return () => clearInterval(t) }, [])
  if (!armed) return null
  const row = rowOf(s, jetpack, ball && !space, arranged)
  const load = count(s.goods)
  const with_ = carried(s)
  const all = load + with_.reduce((n, t) => n + t.many, 0)
  return (
    <>
      {lift && <Height {...lift} />}
      {cut !== null && <div className="cutting" style={{ '--k': cut } as CSSProperties} role="progressbar" aria-label={hand === 'club' ? 'Swing' : 'Cutting'} aria-valuenow={Math.round(cut * 100)} />}
      {hand === 'portalgun' && <Dialed key={`${dialed.name} ${s.tank.green} ${s.tank.purple} ${filled?.id} ${filled?.on}`} place={(row.indexOf('portalgun') + 1) % 10} />}
      <div className="belt" role="toolbar" aria-label="What is in your hands">
        {Array.from({ length: PLACES }, (_, i) => {
          const t = row[i]
          const key = (i + 1) % 10
          if (!t) return <span key={i} className="free" aria-hidden><kbd>{key}</kbd></span>
          const { name, how } = TOOLS[t]
          const wait = t === 'moonjar' || t === 'tuesday' ? used[t] : undefined
          const long = t === 'moonjar' ? 45 : 60
          const past = wait === undefined ? Infinity : (performance.now() - wait) / 1000
          return (
            <button key={t} className={how} aria-label={name} aria-pressed={how === 'hold' ? hand === t : how === 'flip' ? on.includes(t) : undefined} onClick={() => press(`Digit${key}`, true)}>
              <Icon of={PICTURE[t]} size={34} />
              <kbd>{key}</kbd>
              {past < long && <i style={{ '--left': 1 - past / long } as CSSProperties}>{Math.ceil(long - past)}</i>}
              {how === 'hold' && hand === t && <b>{name}</b>}
            </button>
          )
        })}
        {<button className="pockets" aria-label="Your bag" onClick={() => setHud({ over: 'bag' })}><Icon of="bag" size={34} /><Cap of="KeyB" /><i style={{ '--left': load / POCKETS } as CSSProperties} />{all > 0 && <small key={all}>{all}</small>}</button>}
      </div>
    </>
  )
}

/** How high the jetpack has got, of how high it gets. */
function Height({ over, high }: { over: number; high: number }) {
  const { metric } = useWishes()
  const say = (n: number) => (metric ? `${Math.round(n * 0.3048)} m` : `${n.toLocaleString('en-US')} ft`)
  return (
    <div className={spent(over, high) ? 'height most' : 'height'} role="meter" aria-label="Height" aria-valuemin={0} aria-valuemax={high} aria-valuenow={Math.min(over, high)} style={{ '--k': Math.min(1, over / high) } as CSSProperties}>
      <small>{say(high)}</small><i /><b>{say(over)}</b>
    </div>
  )
}

/** Where the portal gun shoots a door to, and what that is made of. The gun says so itself, so this is only there for a moment after something has changed, and for as long as the tank is empty. */
function Dialed({ place }: { /** The key it is on. */ place: number }) {
  const [d, s, l] = [useDial(), useStory(), useLoaded()]
  const pour = pourOf(s, d)
  if (l?.on) return (
    <p className="dialed" role="status" style={{ '--of': SHADES[l.id].color } as CSSProperties}>
      <i aria-hidden />
      <span><b>{SHADES[l.id].name}</b>Click to shoot it. {place} again for doors</span>
    </p>
  )
  return (
    <p className={pour ? 'dialed' : 'dialed empty'} role="status" style={{ '--of': pour?.color ?? '#ff6b57' } as CSSProperties}>
      <i aria-hidden />
      <span><b>{d.name}</b>{pour ? <Said>{`${d.to === 'ask' ? 'Click to shoot a door, and pick where to as you walk in. Right click closes it' : 'Click to shoot, right click for somewhere else'}${l ? `. ${place} again for ${SHADES[l.id].name.toLowerCase()}` : ''}`}</Said> : noPortal(s, d.reach!)}</span>
    </p>
  )
}

/** What leads on comes first, and what can wait after it. */
const sorted = (all: Quest[]) => [...all.filter((q) => !q.spare), ...all.filter((q) => q.spare)]
/** What there is to do, at the edge of the screen. */
export function Tracker({ out }: { /** Off the earth, where the name of the place stands above it. */ out: boolean }) {
  const s = useStory()
  const { post } = useHud()
  const first = useFirst()
  // what somebody has put first, or what leads there, stands first
  const top = first ? wayTo(s, first) : null
  const all = [...(top ? [top] : []), ...sorted(open(s).filter((q) => q.id !== top?.id))].slice(0, 4)
  // on another world one lives in something else
  const layout = HERE.look()
  const on = layout.all.find((l) => l.id === layout.active)?.data
  const missing = useMemo(() => (nest() ? [] : lacks(HOME.plan, furnished(HOME.plan, on))), [on])
  if (!all.length) return null
  return (
    <div className={out ? 'tracker out' : 'tracker'} role="status">
      <h2>{numberOf(all[0].chapter) && <small>Episode {numberOf(all[0].chapter)}{rough(numberOf(all[0].chapter)!) && <i>In the works</i>}</small>}{all[0].chapter}</h2>
      <ul>
        {all.map((q) => {
          const { step, now, many } = stepOf(s, q)
          // whoever asks for it tells one to one's face
          const to = goTo(s, q)
          if (to) return <li key={q.id}><b>{q.name}</b><span key={to}>{to}</span></li>
          const lack = step && lackFor(missing, q.id, step.on)
          return <li key={q.id} data-stops={lack ? '' : undefined}><b>{q.name}{q.spare && <small>Whenever you like</small>}</b><span key={step && askOf(s, step, post)}>{step && askOf(s, step, post)}{many > 1 && ` ${now}/${many}`}</span>{lack && <em>This needs {lack.what}, and your home has none. {lack.add ? 'Add one in the Editor, under Furnish.' : 'Put one in with the Editor.'}</em>}</li>
        })}
      </ul>
    </div>
  )
}

/** Somebody says something. */
export function TalkBox() {
  const { talk } = useHud()
  if (!talk) return null
  return (
    <div className="talk" data-by={talk.by} role="dialog" aria-label={talk.who || undefined}>
      {talk.who && <b style={{ '--who': talk.who === TILDA ? '#ffb04d' : '#7cc8ff' } as CSSProperties}>{talk.who}</b>}
      <p key={talk.say}><Heard plain>{talk.say}</Heard></p>
      {talk.options ? <div className="answers">{talk.options.map((o, i) => <button key={o} onClick={() => press(`Digit${i + 1}`, true)}><kbd>{i + 1}</kbd>{o}</button>)}</div> : !talk.plays && <button onClick={() => press('KeyE', true)}><Cap of="KeyE" />{talk.more ? 'Go on' : 'All right'}</button>}
    </div>
  )
}
/** The copies that come by mail, to be looked at. */
const ENCLOSED: Record<NonNullable<Letter['shows']>, ReactNode> = {
  knots: <svg className="enclosed" viewBox="0 0 200 92" role="img" aria-label="A cord with strings on it. One has one knot, one has three, and the last one is long and loose">
    <path d="M8 16C60 8 140 24 192 12" stroke="#8a5a34" strokeWidth="6" />
    <path d="M42 14C44 34 38 48 42 70M92 15C88 36 95 50 91 72" stroke="#c23b2a" strokeWidth="4" /><path d="M148 17C158 40 132 52 146 68S178 82 190 74" stroke="#d99a2b" strokeWidth="4" />
    <g fill="#c23b2a"><ellipse cx="41" cy="46" rx="7" ry="5.5" /><ellipse cx="91" cy="34" rx="7" ry="5.5" /><ellipse cx="92" cy="46" rx="7" ry="5.5" /><ellipse cx="92" cy="58" rx="7" ry="5.5" /></g>
  </svg>,
  lead: <svg className="enclosed" viewBox="0 0 200 92" role="img" aria-label="A sheet of lead with a crooked edge, and marks scratched into it">
    <path d="M30 10 62 14 78 8 104 15 128 9 168 13 172 78 140 82 118 76 84 84 58 78 32 82Z" fill="#98a1aa" /><path d="M30 10 62 14 78 8 104 15 128 9 168 13 169 24 30 22Z" fill="#b9c1c8" stroke="none" />
    <path d="M50 38h9M70 34v11M66 40h9M88 36l8 8M96 36l-8 8M110 40h12M116 34v5M134 36c8 0 8 10 0 10M52 58l6 8M64 58v9M78 62h10M100 57c-7 0-7 10 0 10M114 58v9M110 62h9M132 58l8 9" stroke="#3b444d" strokeWidth="2.5" />
  </svg>,
  clay: <svg className="enclosed" viewBox="0 0 200 92" role="img" aria-label="A small clay tablet. Under the marks is a line to sign on, and nobody has">
    <path d="M58 14C80 8 124 9 142 14 150 34 149 62 141 78 118 84 80 84 58 78 50 60 50 34 58 14Z" fill="#c98f5c" /><path d="M141 78 126 80 146 62Z" fill="#fbf6e6" stroke="none" />
    <path d="m68 24 8 4-8 4zM84 24l8 4-8 4zM100 24l8 4-8 4zM118 24l8 4-8 4zM68 40l8 4-8 4zM88 40l8 4-8 4zM112 40l8 4-8 4z" fill="#5e3a20" stroke="none" /><path d="M66 66H128" stroke="#5e3a20" strokeWidth="2.5" />
  </svg>,
  cave: <svg className="enclosed" viewBox="0 0 200 110" role="img" aria-label="A dark cave wall with outlines of hands, and next to them two small feet: one in a shoe, one bare, with three heels">
    <path d="M4 6 60 3 120 7 196 4 193 104 130 107 62 103 6 106Z" fill="#6b3a2a" />
    {[[24, 30, 1, -8], [62, 24, 0.8, 10], [40, 66, 0.62, -20]].map(([x, y, k, a]) => <g key={x} transform={`translate(${x} ${y}) rotate(${a}) scale(${k})`} fill="#e9c9a2" stroke="none"><ellipse cx="12" cy="22" rx="19" ry="25" fill="#c4633a" /><path d="M4 22 1 8q2-4 4 0l2 8V3q2-4 4 0v12l2-13q3-3 4 1l-1 13 4-9q3-2 4 1l-4 14 5-3q4 0 2 4l-8 10q-7 8-13 0z" /></g>)}
    <g transform="translate(118 26)" stroke="#e9c9a2" strokeWidth="3.4"><path d="M10 6C12 26 10 34 10 40q-1 10 8 12h16q6-2 2-8L24 38V6Z" fill="#e9c9a2" stroke="none" /><path d="M6 6h22" /></g>
    <g transform="translate(152 26)" fill="#e9c9a2" stroke="none"><path d="M8 4h13v28q12 8 14 16l-28 4z" /><circle cx="6" cy="38" r="4.6" /><circle cx="4" cy="45" r="4.6" /><circle cx="7" cy="51" r="4.6" />{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={20 + i * 4} cy={52 - i * 0.8} r={2.6} />)}</g>
  </svg>,
}
export function LetterCard() {
  const { letter } = useHud()
  if (!letter) return null
  return (
    <article className="letter" aria-label={letter.title}>
      <header><span>From</span><b>{letter.from}</b><svg viewBox="0 0 60 60" aria-hidden><path d="M4 4H56V56H4Z" strokeDasharray="5 4" /><path d="M14 44 26 24 34 36 40 28 48 44Z" /><circle cx={42} cy={17} r={5} /></svg></header>
      <h2>{letter.title}</h2>
      {letter.shows && ENCLOSED[letter.shows]}
      {letter.text.map((t) => <p key={t}>{t}</p>)}
      {(letter.cash || letter.goods) && <p className="with">With it: {[letter.cash && `$${letter.cash}`, letter.goods && tellLoad(letter.goods)].filter(Boolean).join(' and ')}</p>}
      <button onClick={() => press('KeyE', true)}><Cap of="KeyE" />Put it away</button>
    </article>
  )
}

// ---------- pages ----------
const FACES: Record<string, [Picture, string]> = { 'An ordinary day': ['home', '#ffd16b'], 'Unstable connection': ['eye', '#8dfc5a'], 'Tourist information': ['map', '#7cc8ff'], 'Sights to see': ['map', '#ffd16b'], 'Lost and Found': ['box', '#f3f0e6'], 'Two of a kind': ['portal', '#3f9dff'], 'The lab': ['bench', '#8dfc5a'], 'Thin spots': ['water', '#6dffb0'], 'The Layover': ['mug', '#7cc8ff'], 'The leaf blower': ['rake', '#ffb04d'], 'Your own green': ['portal', '#8dfc5a'], 'A second front door': ['door', '#b98cff'],
  'The good buildings': ['map', '#3f9dff'], 'A very polite burglary': ['eye', '#d9bd8a'], 'Four opinions': ['eye', '#b9ad94'], 'The tower that stayed': ['map', '#b98a5a'], 'Two stolen seconds': ['turn', '#d9a441'], 'Gate fifty-two': ['friend', '#e0a06a'], 'The souvenir': ['box', '#d9bd8a'], 'The copy': ['map', '#ff7a4a'], 'One orange': ['sun', '#ff9a3f'], 'The last pin': ['pin', '#ff5a7a'],
  'Somebody else’s rocket': ['rocket', '#ff8f45'], 'The ship': ['ship', '#c9d2e2'], 'Miles and miles': ['ball', '#ffffff'], 'Something alive': ['trowel', '#8dfc5a'], 'The car nobody could find': ['garage', '#8fb8e0'], 'The wrong side': ['sound', '#7f86c0'],
  'Full of robots': ['junk', '#e0784a'], 'The oven': ['sun', '#ffb04d'], 'A smaller trash can': ['trash', '#ff7a4a'], 'Walking with the evening': ['sun', '#ff8a5a'], 'All the way down': ['moon', '#e0b48a'], 'Still a planet': ['moon', '#c9b8a0'], 'Fifty-five hellos': ['sound', '#ffd16b'],
  Creases: ['stars', '#b98cff'], 'The pillars': ['stars', '#d99a5a'], 'The slow table': ['turn', '#ffb469'], 'The wheel': ['stars', '#8fb8ff'], 'The end of the road': ['turn', '#c9d2e2'],
  'The pointy bit': ['map', '#c9d2e2'], 'Size 879': ['box', '#7ce0d0'], 'Bus number 78': ['garage', '#ff5a4a'], 'Still wet': ['palette', '#ff7a4a'], 'The family photo': ['friend', '#f3f0e6'], 'At the same time': ['moon', '#c9d2e2'], 'Many happy returns': ['sound', '#ffd16b'], 'Sorry again': ['friend', '#ff9ac0'], Nice: ['sun', '#7cc8ff'] }
/** The quests of an episode, for whoever is in it or has been. whole: with all that is still to come, for whoever works on the game. */
function Quests({ all, s, post, whole = false }: { all: Quest[]; s: Story; post: boolean; whole?: boolean }) {
  const now = open(s)
  return (
    <ul>
      {all.map((q) => {
        const done = past(s, q.id)
        const at = now.some((o) => o.id === q.id)
        const { i } = stepOf(s, q)
        return (
          <li key={q.id} className={done ? 'done' : at ? 'now' : 'far'}>
            <b>{done || at || whole ? q.name : '? ? ?'}{done && <Icon of="done" size={18} />}{whole && !done && !at && <small>{q.soon ? 'Not in the game yet' : 'Not yet'}</small>}{q.spare && !done && (at || whole) && <small>Whenever you like</small>}</b>
            {(at || whole) && <p>{q.say}</p>}
            {whole && !at && <ol>{q.steps.map((t) => <li key={t.say} className={done ? 'done' : undefined}>{t.say}{(t.many ?? 1) > 1 && ` ×${t.many}`}</li>)}</ol>}
            {at && goTo(s, q) && <ol><li>{goTo(s, q)}</li></ol>}
            {at && !goTo(s, q) && <ol>{q.steps.slice(0, i + 1).map((t, n) => <li key={t.say} className={n < i ? 'done' : undefined}>{n < i ? t.say : askOf(s, t, post)}{n === i && (t.many ?? 1) > 1 && ` ${stepOf(s, q).now}/${t.many}`}</li>)}</ol>}
            {at && paid(q) && <span className="tag">For {paid(q)}</span>}
          </li>
        )
      })}
    </ul>
  )
}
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
      <ul>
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
/** The whole story, episode by episode, with everything that is still to come. */
export function StoryPage() {
  const s = useStory()
  const { post } = useHud()
  const now = open(s)
  const at = episodeOf(s)
  const [shown, show] = useState<number | null>(null)
  const errands = now.filter((q) => !numberOf(q.chapter))
  const seen = (e: Episode) => questsOf(e).some((q) => past(s, q.id) || now.some((o) => o.id === q.id))
  const open_ = shown ?? at
  const done = EPISODES.filter((e) => over(s, e)).length
  // nothing is locked on a server for working on the game, nor for an admin
  useMe()
  const whole = mayBeGod()
  const moves = whole && !god()
  return (
    <div className="episodes">
      <aside>
      <header>
        <h2>Episode {at} of {EPISODES.length}</h2>
        <ol aria-label={`${done} of ${EPISODES.length} episodes are over`}>{EPISODES.map((e, i) => <li key={e.name} className={over(s, e) ? 'done' : i + 1 === at || seen(e) ? 'now' : undefined} title={whole || seen(e) ? `${i + 1}. ${e.name}` : `${i + 1}`} />)}</ol>
        {post && <p>There is mail in the box in front of your house.</p>}
        {rough(at) && <p className="works"><b>You are past what is finished</b>Chapter one is done. Everything after it is still being worked on: play on if you like, but some of it is rough, and some episodes are missing. What you have stays yours.</p>}
        <ShipNews bare />
        {whole && <p className="fine">{moves ? 'You are an admin: open an episode to begin it, or to mark it done or not done. What it gives comes and goes with it.' : 'In god mode the story waits. Type /god in the chat to turn it off, and move about in it here.'}</p>}
      </header>
      <SoFar s={s} />
      </aside>
      <div>
      {errands.length > 0 && <section className="act"><h3>{errands[0].chapter}</h3><Quests {...{ s, post: !!post }} all={errands} /></section>}
      {ACTS.map((act, k) => {
        // what is still to come is a lock and a number, and no more than that: finding out is the best part of it
        const all_ = act.episodes.filter((e) => whole || seen(e))
        const more = act.episodes.length - all_.length
        return (
        <section key={act.name} className="act">
          <h3><small>{chapterName(k)}{act.time && all_.length > 0 && `, ${act.time}`}{!act.ready && <i>Still being worked on</i>}</small>{all_.length ? act.name : '? ? ?'}</h3>
          {all_.length > 0 && <p>{act.say}</p>}
          {moves && act.episodes.some((e) => questsOf(e).length > 0) && <Jump kind="chapter" which={k + 1} name={act.name} />}
          {all_.map((e) => {
            const n = EPISODES.indexOf(e) + 1
            const all = questsOf(e)
            const [been, ended] = [seen(e), over(s, e)]
            const opens = been || (whole && all.length > 0)
            const [of, color] = FACES[e.name] ?? ['jobs', '#7cc8ff']
            const body = <><i>{n}</i>{opens ? <Sticker of={of} size={46} color={color} /> : <Icon of="lock" size={30} />}<span><b>{e.name}</b>{e.say}</span><em>{e.soon ? 'Still being written' : ended ? 'Done' : been ? `${all.filter((q) => past(s, q.id)).length} of ${all.length}` : 'Not yet'}</em></>
            return (
              <article key={e.name} className={ended ? 'done' : been ? 'now' : 'far'}>
                {opens ? <button aria-expanded={open_ === n} onClick={() => show(open_ === n ? 0 : n)}>{body}</button> : <div>{body}</div>}
                {opens && open_ === n && moves && <Jump kind="episode" which={n} name={e.name} />}
                {opens && open_ === n && <Quests {...{ all, s, post: !!post, whole }} />}
              </article>
            )
          })}
          {more > 0 && <article className="far"><div><i /><Icon of="lock" size={30} /><span><b>{more} {all_.length ? 'more ' : ''}{more === 1 ? 'episode' : 'episodes'}</b></span><em>Not yet</em></div></article>}
        </section>
        )
      })}
      <Seasonal s={s} />
      </div>
    </div>
  )
}
/** The title of an episode, for a moment, when one gets to it. */
export function TitleCard() {
  const at = episodeOf(useStory())
  const [was, set] = useState(at)
  const [card, show] = useState<number | null>(null)
  if (at !== was) {
    set(at)
    if (at > was) show(at)
  }
  useEffect(() => { if (!card) return; const t = setTimeout(() => show(null), rough(card) && !rough(card - 1) ? 9000 : 5200); return () => clearTimeout(t) }, [card])
  if (!card) return null
  return <div className={rough(card) && !rough(card - 1) ? 'titlecard long' : 'titlecard'} role="status" key={card}><small>Episode {card}</small><b>{EPISODES[card - 1].name}</b><span>{EPISODES[card - 1].say}</span>{rough(card) && <em>{rough(card - 1) ? 'Still being worked on' : 'That was chapter one. From here on it is still being worked on, so expect a few rough edges'}</em>}</div>
}

/** One kind of stuff, as a lump of it. */
export const Lump = ({ of }: { of: Good }) => <svg className="lump" viewBox="0 0 48 48" style={{ '--of': GOODS[of].color } as CSSProperties} aria-hidden><path d="M9 20 20 7 36 10 43 24 36 40 17 42 6 32Z" /><path className="lit" d="M9 20 20 7 27 20 17 27Z" /><path className="dim" d="M27 20 43 24 36 40 24 33Z" /><path className="edge" d="M9 20 20 7 36 10 43 24 36 40 17 42 6 32ZM20 7 27 20 43 24M27 20 17 27 9 20M17 27 24 33 27 20M24 33 36 40M24 33 17 42" /></svg>
const Heap = ({ load, room, name, to, say }: { load: Load; room: number; name: string; /** Where a click takes it, if anywhere. */ to?: 'stash' | 'goods'; say: string }) => {
  const some = ALL_GOODS.filter((g) => load[g])
  return (
    <section className="heap">
      <header><h2>{name}</h2><span>{count(load)} of {room}</span></header>
      <div className="fill" style={{ '--k': Math.min(1, count(load) / room) } as CSSProperties} />
      <ul>
        {some.map((g) => <li key={g}><button disabled={!to} title={GOODS[g].from} onClick={(e) => to && stow({ [g]: e.shiftKey ? 10 : load[g] }, to)}><Lump of={g} /><b>{load[g]}</b><span>{GOODS[g].name}</span></button></li>)}
        {Array.from({ length: Math.max(0, (to ? 12 : 8) - some.length) }, (_, i) => <li key={i} className="bare" />)}
      </ul>
      <p>{say}</p>
      {to && some.length > 0 && <button className={to === 'stash' ? 'primary' : undefined} onClick={() => stow(load, to)}>{to === 'stash' ? 'Put it all in' : 'Take what fits'}</button>}
    </section>
  )
}
const inShip = (k: string) => (ENGINES as readonly string[]).includes(k)
const [onPack, onCutter] = [ON_PACK, ON_CUTTER].map((all) => (k: string) => (all as readonly string[]).includes(k))
export function BagPage() {
  const s = useStory()
  const { locker } = useHud()
  const things = carried(s)
  const held = useKept().length > 0
  const gear = GEAR.filter((k) => k !== 'starter' && s.kit.includes(k))
  return (
    <div className="bags">
      <div>
        <section className="heap things">
          <header><h2>Picked up</h2></header>
          {things.length || held ? <ul>{held && <Kept />}{things.map(({ kind, many }) => <li key={kind}><Sticker of={kind} size={58} color={{ dish: '#7cc8ff', laundry: '#ffb04d', wet: '#6fb8ff', trash: '#8a8fa8', piece: '#35b3a8', junk: '#c3c9cf', hubcap: '#d5dade' }[kind]} /><div><b>{many > 1 && `${many} × `}{THINGS[kind].name}</b><p>{THINGS[kind].say}</p></div></li>)}</ul> : <><ul className="slots" aria-hidden>{Array.from({ length: 8 }, (_, i) => <li key={i} className="bare" />)}</ul><p>Nothing. Whatever you pick up goes in here until you bring it where it belongs.</p></>}
        </section>
        {s.kit.includes('cutter') && <Heap load={s.goods} room={POCKETS} name="Pockets" say={`What you cut goes in here first. At home, put it in your storage: the locker ${locker ?? 'with STORAGE on it'}.`} />}
      </div>
      <div>
        <KeyRing />
        <Carried />
        {gear.length > 0 && <section className="gear"><h2>In your luggage</h2><ul>{gear.map((k) => <li key={k}><Icon of="bag" size={38} /><div><b>{PARTS[k].name}</b><p>{PARTS[k].say}</p></div></li>)}</ul></section>}
      </div>
      <Belongings />
    </div>
  )
}
export function StoragePage() {
  const s = useStory()
  return (
    <div className="bags">
      <Heap load={s.goods} room={POCKETS} name="Pockets" to="stash" say={matchMedia('(pointer: coarse)').matches ? 'Tap something to put it away.' : 'Click something to put it away. With Shift, ten at a time.'} />
      <Heap load={s.stash} room={roomAtHome(s)} name="Storage" to="goods" say={count(s.stash) ? 'Your lockers at home and the wall of drawers in your lab hold the same things. Nobody has asked how.' : 'Empty. It looks tidy, which is new.'} />
      {past(s, 'bench') && s.drawers < DRAWERS.most && (
        <section className="heap">
          <header><h2>Another row of drawers</h2></header>
          <p>Room for {BINS} more. The wall doesn’t get any longer.</p>
          <Cost cost={DRAWERS.cost} have={owned(s)} />
          <button disabled={!covers(owned(s), DRAWERS.cost)} onClick={() => deed({ do: 'drawers' }) && note('One more row. It must have been there all along', 'lab')}>{covers(owned(s), DRAWERS.cost) ? 'Add a row' : 'Not enough'}</button>
        </section>
      )}
    </div>
  )
}
/** Which gun that is, and the way back from one that was bought: that is put on further down. */
export function Whose() {
  const s = useStory()
  if (!s.kit.includes('portalgun')) return null
  const now = bodyOf(s)
  if (now === 'own' || now === 'old') return <p>Your own. Tilda built it on your bench, around half a splinter of blue glass. She has the other half.</p>
  return (
    <>
      <p>In your hand right now: {boutiqueOf(now).name.replace('Gun: ', '')}. Same parts, other clothes.</p>
      <div className="choice"><button onClick={() => bare(s)}><Icon of="portalgun" />Back to your own</button></div>
    </>
  )
}
/** Puts away whatever one has bought for it. */
const bare = (s: Story) => { const on = s.on.find(isGun); if (on) void deed({ do: 'wear', what: on, on: false }) }
/** What is in the gun: one tube for each fluid it takes. */
export function Tank() {
  const s = useStory()
  const all = ALL_FLUIDS.filter((f) => s.kit.includes(FLUIDS[f].needs) && !FLUIDS[f].soon)
  const blue = s.kit.includes('portalgun')
  if (!all.length && !blue) return null
  return <div className="tank">{blue && <span title={BLUE.say} style={{ '--of': BLUE.color, '--k': 1 } as CSSProperties}><i /><b>∞</b>{BLUE.name}</span>}{all.map((f) => <span key={f} title={FLUIDS[f].say} style={{ '--of': FLUIDS[f].color, '--k': f === 'charge' && endless(s) ? 1 : Math.min(1, (s.tank[f] ?? 0) / TANK) } as CSSProperties}><i /><b>{f === 'charge' && endless(s) ? '∞' : s.tank[f] ?? 0}</b>{FLUIDS[f].name}</span>)}</div>
}
/** The belt, to be put in order: with the mouse from place to place, or by picking one and then a place. */
export function BeltPlaces() {
  const s = useStory()
  const { jetpack } = usePurse()
  const { ball } = useTools()
  const arranged = useWishes()
  const [picked, pick] = useState<Tool | null>(null)
  const row = rowOf(s, jetpack, ball, arranged)
  const rest = has(s, jetpack, ball).filter((t) => !row.includes(t))
  const drop = (to: number | null, t: Tool | null = picked) => { if (t) lay(row, t, to); pick(null) }
  const grip = (t: Tool) => ({ draggable: true, onDragStart: (e: DragEvent) => { e.dataTransfer.setData('text/plain', t); e.dataTransfer.effectAllowed = 'move'; pick(t) }, onDragEnd: () => pick(null) })
  const over = (to: number | null) => ({ onDragOver: (e: DragEvent) => { e.preventDefault(); e.currentTarget.classList.add('over') }, onDragLeave: (e: DragEvent) => e.currentTarget.classList.remove('over'), onDrop: (e: DragEvent) => { e.preventDefault(); e.currentTarget.classList.remove('over'); drop(to, e.dataTransfer.getData('text/plain') as Tool) } })
  return (
    <div className="places">
      <ol>
        {row.map((t, i) => (
          <li key={i} {...over(i)}>
            <button type="button" className={t ? undefined : 'bare'} aria-label={`${t ? TOOLS[t].name : 'Free'}, key ${(i + 1) % 10}`} aria-pressed={!!t && picked === t} onClick={() => (picked && picked !== t ? drop(i) : pick(picked ? null : t))} {...(t && grip(t))}>
              <kbd>{(i + 1) % 10}</kbd>
              {t && <><Icon of={PICTURE[t]} size={40} /><small>{TOOLS[t].name}</small></>}
            </button>
          </li>
        ))}
      </ol>
      <div className="off" {...over(null)} onClick={() => picked && row.includes(picked) && drop(null)}>
        {rest.map((t) => <button key={t} type="button" aria-pressed={picked === t} onClick={(e) => (e.stopPropagation(), pick(picked === t ? null : t))} {...grip(t)}><Icon of={PICTURE[t]} size={30} />{TOOLS[t].name}</button>)}
        <p>{picked ? `${TOOLS[picked].name}: ${TOOLS[picked].say}. Now pick a place, or drop it here to take it off.` : rest.length ? 'These are not on your belt.' : 'Drag things from place to place. Drop one here to take it off your belt.'}</p>
      </div>
      {(arranged.belt || arranged.off.length > 0) && <button type="button" onClick={() => (pick(null), wish({ belt: null, off: [] }))}>Put it back the way it was</button>}
    </div>
  )
}
export const COLORS: Record<Made, string> = { flame: '#ff9a3c', torch: '#7fd8ff', fins: '#e0a63c', vanes: '#e8544a', starter: '#35b8ae', blade: '#7cc8ff', reach: '#ffb04d', ears: '#b98cff', moonjar: '#e9ecff', tuesday: '#ff785c', coil: '#b25cff', lens: '#c9d8f2', near: '#ff6b4a', mid: '#9fe8ff', burner: '#ff785c', fold: '#7cc8ff', throat: '#ffc93a', camp: '#ff9a5c', crate: '#8d96f0' }
export const Cost = ({ cost, have, mine = false }: { cost: Load; have: Load; mine?: boolean }) => <div className="cost">{ALL_GOODS.filter((g) => cost[g]).map((g) => <span key={g} className={(have[g] ?? 0) >= cost[g]! || mine ? undefined : 'short'} title={GOODS[g].from}><Lump of={g} />{mine ? cost[g] : `${Math.min(have[g] ?? 0, cost[g]!)}/${cost[g]}`}</span>)}</div>
/** What one can’t make yet: that there is something, and not what. */
const Unthought = ({ many }: { many: number }) => many > 0 && <li className="far"><Icon of="lock" size={52} /><h2>{many} more</h2><p>You haven’t thought of {many === 1 ? 'it' : 'them'} yet.</p></li>
export function BenchPage() {
  const s = useStory()
  const [at, setAt] = useState<'parts' | 'fluids'>('parts')
  const have = owned(s)
  const wants = open(s).find((q) => q.id.startsWith('errand'))
  const needs = wants && errandNeeds(s.errands)
  const parts = (Object.keys(PARTS) as Made[]).filter((k) => knownOf(s, k))
  const fluids = ALL_FLUIDS.filter((f) => !FLUIDS[f].soon && s.kit.includes(FLUIDS[f].needs))
  useEffect(() => did('bench:look'), [])
  return (
    <div className="bench">
      {wants && needs && (
        <div className="panel">
          <h2>The clerk wants {wants.name}</h2>
          <p>{wants.say}</p>
          <button className="primary" disabled={!covers(have, needs)} onClick={() => deed({ do: 'errand' })}>Hand it over</button>
        </div>
      )}
      <div className="choice" role="group" aria-label="What to make">
        <button aria-pressed={at === 'parts'} onClick={() => setAt('parts')}><Icon of="cutter" />Parts</button>
        <button aria-pressed={at === 'fluids'} onClick={() => setAt('fluids')}><Icon of="portal" />Portal fluids</button>
      </div>
      {at === 'parts' ? (
        <ul>
          {parts.map((k) => {
            const { name, say, cost, hers } = PARTS[k]
            const [mine, able] = [s.kit.includes(k), covers(have, cost)]
            return (
              <li key={k} className={mine ? 'mine' : undefined}>
                <Sticker of={k === 'moonjar' || k === 'tuesday' ? k : inShip(k) ? 'ship' : onPack(k) ? 'jetpack' : onCutter(k) ? 'cutter' : 'portalgun'} size={72} color={COLORS[k]} />
                <h2>{name}</h2>
                <p>{say}</p>
                <Cost {...{ cost, have, mine }} />
                <button disabled={mine || hers || !able} onClick={() => deed({ do: 'make', part: k }) && note((ENGINES as readonly Made[]).includes(k) ? `${name}: made. Have a look at your map` : `${name}: made`)}>{mine ? 'You have it' : hers ? 'Only Tilda makes these' : able ? 'Make it' : 'Not enough'}</button>
              </li>
            )
          })}
          <Unthought many={Object.keys(PARTS).length - parts.length} />
        </ul>
      ) : (
        <ul>
          {fluids.map((f) => {
            const { name, say, color, cost, makes } = FLUIDS[f]
            const [able, left] = [covers(have, cost), s.tank[f] ?? 0]
            const never = f === 'charge' && endless(s)
            const full = never || left + makes > TANK
            return (
              <li key={f}>
                <Sticker of="portal" size={72} color={color} />
                <h2>{name}{left > 0 && ` · ${left}`}</h2>
                <p>{say}</p>
                <Cost {...{ cost, have }} />
                <button disabled={!able || full} onClick={() => deed({ do: 'brew', fluid: f }) && note(`${makes} portals’ worth of ${name.toLowerCase()}`)}>{never ? 'Your mine makes them' : full ? 'The tank is full' : able ? `Brew ${makes}` : 'Not enough'}</button>
              </li>
            )
          })}
          <Unthought many={ALL_FLUIDS.length - fluids.length} />
        </ul>
      )}
    </div>
  )
}
