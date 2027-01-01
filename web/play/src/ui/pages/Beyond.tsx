/** Everywhere that is not on the earth, as lists of what one knows of: where one has been, where a quest leads, and what is in reach. The rest is counted and not named. */
import { Sides } from './Ladder'
import { useMemo, useState } from 'react'
import { type Glyph, fits } from '@/rules/earth/atlas'
import { beenTo } from '@/rules/story/achievements'
import { noPortal, reachTo } from '@/rules/things/fluids'
import { groundOf } from '@/rules/space/footing'
import { type How, howKnown, ledOff } from '@/rules/base/known'
import { heldBy, type Outpost } from '@/rules/space/outposts'
import { BODIES, body, type BodyId, siteNamed, SITES, sure } from '@/rules/space/planets'
import { past } from '@/rules/story/story'
import { VISITED, worksAt } from '@/rules/universes/works'
import { aimAt, isTurning, pourOf } from '@/game/dial'
import { Fold, Unfound } from '@/ui/Fold'
import { note, setHud, voyaging } from '@/state/game'
import { Gates } from './Gates'
import { useMe } from '@/state/me'
import { giveBack, rename, useOutposts } from '@/state/outposts'
import { ShipNews } from './ShipNews'
import { closed, openTo, running, useStory } from '@/state/story'

type Out = { name: string; say: string; space: BodyId; site?: string; above?: boolean }
const OVER: Out = { name: 'Over the galaxy', say: 'All of it at once, from 94,000 light years away', space: 'hole', above: true }
const landing = (id: string): Out => {
  const s = SITES.find((s) => s.id === id)!
  return { name: s.name, say: s.say, space: s.on, site: s.id }
}
/** The one place nobody goes to the first time: it is only known to whoever has been in it. */
const ward = (): Out => { const p = siteNamed('ward')!; return { name: p.name, say: p.say, space: p.on, site: p.id } }
/** One that is on the list of planets already, as a place to go to. */
const there = (id: BodyId): Out => ({ name: body(id).name, say: body(id).say, space: id })
const STARS: Out[] = (['alpha', 'proximab', 'sirius', 'betelgeuse', 'trappiste', 'keplerb', 'pillars', 'cliffs', 'ringnebula', 'andromeda', 'phantom', 'cartwheel', 'quintet'] as const).map(there)
const TOWNS: Out[] = SITES.filter((s) => s.town && s.on !== 'moon' && !worksAt(s.id)).map((s) => landing(s.id))
const SITES_TO_BE: Out[] = VISITED.map((w) => landing(w.id))
const OUT: Out[] = [{ name: 'Into orbit', say: 'The earth from above, and the planets from there', space: 'earth' }, landing('apollo11'), landing('apollo17'), landing('jezero'),
  { name: 'Jupiter', say: 'Mind the great red storm', space: 'jupiter' }, { name: 'Saturn', say: 'Through the rings, if you dare', space: 'saturn' }, { name: 'The Sun', say: 'Bring shades', space: 'sun' }, { name: 'Sagittarius A*', say: 'The black hole in the middle of the galaxy', space: 'hole' }, OVER, there('alpha'), there('andromeda'), ...TOWNS]
/** Where to, for whoever is off the earth already. */
const settled = (o: Outpost, own: boolean): Out => ({ name: o.name, say: `${own ? 'Yours' : `${o.owner}’s`}, on ${body(o.on).name.replace('The', 'the')}`, space: o.on, site: o.site })
/** The outpost one is standing in: another name for it, or back to nobody. */
function Settled({ post }: { post: Outpost }) {
  const [name, setName] = useState(post.name)
  const [sure, setSure] = useState(false)
  const oops = (e: Error) => note(e.message, 'space')
  return (
    <>
      <h2>Here</h2>
      <form
        className="settled"
        onSubmit={(e) => {
          e.preventDefault()
          if (name.trim()) void rename(post.site, name.trim()).then(() => note(`This is ${name.trim()} now`, 'space'), oops)
        }}
      >
        <input type="text" aria-label="The name of this outpost" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
        <button disabled={!name.trim() || name.trim() === post.name}>Rename</button>
        <button type="button" onClick={() => (sure ? void giveBack(post.site).then(() => note(`${post.name} is nobody’s now`, 'space'), oops) : setSure(true))}>{sure ? 'Take down everything?' : 'Give it up'}</button>
      </form>
    </>
  )
}
/** Whether a door could lead there for somebody on foot. */
const stands = (o: Out) => !!o.site || (!o.above && !!groundOf(o.space))
const keyOf = (o: Out) => o.site ?? o.name
/** How one knows of each of those, if one does. */
function useKnown() {
  const s = useStory()
  return useMemo(() => { const [been, led] = [beenTo(s), ledOff(s)]; return (o: Out) => howKnown(s, been, led, o) }, [s])
}
type Known = { rows: (Out & { how: How })[]; hidden: number }
function sift(all: Out[], how: (o: Out) => How | null): Known {
  const rows = all.flatMap((o) => { const h = how(o); return h ? [{ ...o, how: h }] : [] })
  return { rows, hidden: all.length - rows.length }
}

// ---------- on the map of the earth ----------
/** What of all that is on the list of somebody who still stands on the earth. */
export function useOut(): Known {
  const [how, mine] = [useKnown(), useMe()?.id]
  const posts = useOutposts()
  return useMemo(() => {
    if (closed() && !running()) return { rows: [], hidden: 0 }
    const known = sift(OUT, how)
    return { ...known, rows: [...posts.filter((o) => o.who === mine).map((o) => ({ ...settled(o, true), how: 'been' as const })), ...known.rows] }
  }, [how, posts, mine])
}
const FIRST: How[] = ['led', 'been', 'reach']
/** How many are listed before one asks for more. */
const FEW = 6
export function OffEarth({ out, find }: { out: Known; find: string }) {
  const s = useStory()
  const [most, setMost] = useState(FEW)
  // where a quest leads and where one has been come before what is only in reach
  const rows = out.rows.filter((o) => fits(find, o)).sort((a, b) => FIRST.indexOf(a.how) - FIRST.indexOf(b.how))
  const more = rows.length - most
  if (!rows.length && (find || !out.hidden)) return null
  return (
    <Fold id="off" name="Off the earth" glyph="ship" color="#c9f0ff" count={rows.length} forced={!!find}>
      {!closed() && noPortal(s, 'sun') && <p className="why">{noPortal(s, 'sun')}, and climb until the sky turns black.</p>}
      <ul>
        {rows.slice(0, most).map((o) => (
          <li key={keyOf(o)}>
            <button disabled={!!noPortal(s, reachTo(o.space, o.above)) || (!isTurning() && !stands(o))} onClick={() => aimAt({ name: o.name, reach: reachTo(o.space, o.above), to: { out: { space: o.space, site: o.site, above: o.above } } })}>
              <b>{o.name}</b>
              <span>{o.say}</span>
            </button>
          </li>
        ))}
      </ul>
      {more > 0 && <button className="more" onClick={() => setMost(most + 20)}>{more > 20 ? `20 more of ${more}` : `${more} more`}</button>}
      {!find && <Unfound many={out.hidden} why="farther out than you get" />}
    </Fold>
  )
}

// ---------- the map of whoever is out there ----------
const named = (b: (typeof BODIES)[number], posts: Outpost[], mine?: string): Out => ({ name: b.name, say: ((h) => (h ? `Held by ${h.who === mine ? 'you' : h.owner}` : b.say))(heldBy(b.id, posts)), space: b.id })
export function Beyond() {
  const [posts, mine] = [useOutposts(), useMe()?.id]
  const [find, setFind] = useState('')
  const looks = find.trim()
  const how = useKnown()
  const here = posts.find((o) => o.site === voyaging()?.site() && o.who === mine)
  const go = (to: () => void) => (setHud({ over: null }), to())
  const s = useStory()
  const wheel = !!voyaging()?.at().wheel && !isTurning()
  const ground = !!voyaging()?.site() || isTurning()
  /** How one gets somewhere from here: through a portal if there is one, or else with the ship. */
  const way = (o: Out) => (wheel && !o.above ? 'ship' : (!ground || isTurning() || stands(o)) && !noPortal(s, reachTo(o.space, o.above)) ? 'portal' : null)
  const open = (o: Out) => {
    const d = { name: o.name, reach: reachTo(o.space, o.above), to: { out: { space: o.space, site: o.site, above: o.above } } }
    if (ground) return void aimAt(d)
    // out there is nobody who could hold it, so it opens right ahead
    const tint = pourOf(s, d)?.color
    if (openTo(d.reach)) go(() => voyaging()?.go(d.to.out, { tint }))
  }
  const row = (o: Out) => (
    <li key={keyOf(o)}>
      <button disabled={!way(o)} onClick={() => { const by = way(o); if (by === 'ship') go(() => voyaging()?.setCourse(o.space)); else if (by) open(o) }}>
        <b>{o.name}</b>
        <span>{o.say}</span>
      </button>
    </li>
  )
  // each place is on one list: the first that it fits
  const lists: [id: string, name: string, glyph: Glyph, color: string, all: Out[]][] = [
    ['moon', 'On the moon', 'sight', '#d8dcf0', SITES.filter((o) => o.on === 'moon').map((o) => landing(o.id))],
    ['ground', 'On other ground', 'sight', '#ff9f6b', SITES.filter((o) => o.on !== 'moon' && !o.town).map((o) => landing(o.id))],
    ['towns', 'Where somebody lives', 'home', '#ffd45c', TOWNS],
    ['works', 'Under construction', 'tools', '#ffc93a', SITES_TO_BE],
    ['above', 'To look at from above', 'ship', '#9fb4ff', [...BODIES.filter((b) => (!b.at || b.id === 'sun' || b.id === 'hole') && !b.round).map((b) => named(b, posts, mine)), OVER]],
    ['craft', 'Up there, over our heads', 'ship', '#c9f0ff', BODIES.filter((b) => b.craft && b.round?.id === 'earth').map((b) => named(b, posts, mine))],
    ['farthest', 'The farthest we ever got', 'ship', '#c9a6ff', BODIES.filter((b) => b.craft && b.round?.id !== 'earth' && sure(b) !== 'made').map((b) => named(b, posts, mine))],
    ['stars', 'Other stars', 'sight', '#fff3b0', STARS],
  ]
  const known = lists.map(([id, name, glyph, color, all]) => ({ id, name, glyph, color, ...sift(all, how) }))
  const [led, been] = (['led', 'been'] as const).map((h) => known.flatMap((l) => l.rows.filter((o) => o.how === h && fits(looks, o))))
  if ((past(s, 'ward') || !!s.at.ward) && fits(looks, ward())) been.push({ ...ward(), how: 'been' })
  const hidden = known.reduce((n, l) => n + l.hidden, 0)
  const list = (id: string, name: string, glyph: Glyph, color: string, some: Out[]) => some.length > 0 && <Fold key={id} id={`beyond:${id}`} name={name} glyph={glyph} color={color} count={some.length} forced={!!looks}><ul>{some.map(row)}</ul></Fold>
  return (
    <div className="beyond where">
      <div>
        <Sides list />
        <input className="find" type="search" aria-label="Look for a place" placeholder="Find a place" value={find} onChange={(e) => setFind(e.target.value)} />
        <ul>
          <li><button onClick={() => (ground && s.kit.includes('portalgun') ? void aimAt({ name: 'Home', reach: null, to: 'home' }) : go(() => voyaging()?.goHome()))}><b>Home</b><span>Your front walk</span></button></li>
        </ul>
        {ground && <Gates />}
        <ShipNews />
        {here && <Settled key={here.site} post={here} />}
      </div>
      <div>
        {list('led', 'A quest leads there', 'quest', '#ffcf2e', led)}
        {list('been', 'Places you’ve been', 'been', '#c9a6ff', been)}
        {list('own', 'Your outposts', 'home', '#ff7a5c', posts.filter((o) => o.who === mine).map((o) => settled(o, true)).filter((o) => fits(looks, o)))}
        {list('others', 'Other people’s outposts', 'friend', '#7cc8ff', posts.filter((o) => o.who !== mine).map((o) => settled(o, false)).filter((o) => fits(looks, o)))}
      </div>
      <div>
        {known.map((l) => list(l.id, l.name, l.glyph, l.color, l.rows.filter((o) => o.how === 'reach' && fits(looks, o))))}
        {!looks && <Unfound many={hidden} why="farther out than you get" />}
      </div>
    </div>
  )
}
