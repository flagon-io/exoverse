/** Explore: the whole world and what is past it, without being anybody in it. The camera is game/explore.ts; this is what one reads and presses. */
import { type CSSProperties, type FormEvent, Fragment, useCallback, useEffect, useRef, useState } from 'react'
import type { Sight, Where } from '@/rules/base/answers'
import { LANDMARKS, LANDS } from '@/rules/earth/landmarks'
import { EAST } from '@/rules/base/pad'
import { globe, isBall, type Look, outlooks, placesOn, type Region, REGIONS, unseen } from '@/rules/space/outlooks'
import { body, type BodyId, siteNamed } from '@/rules/space/planets'
import { lookAtGlobe, lookAtPlace } from '@/game/outlook'
import { lookAtUniverses } from '@/universes/outlook'
import { useStory } from '@/state/story'
import { type Exploring, type Shown, startExploring } from '@/game/explore'
import { acres, lotName } from '@/state/lots'
import { call, useServer } from '@/state/live'
import { useWishes } from '@/engine/base/wishes'
import type { Stage } from '@/ui/Stack'
import { Icon } from '@/ui/icons'
import { readyEarth } from '@/scene/space/chart'
import { Cap } from '@/ui/hud/Said'
import { Credit } from '@/ui/Credit'
import { Postcard, usePostcard } from '@/ui/Postcard'
import type { Blueprint } from '@/rules/base/answers'
import { Bring, Brought, type Site } from '@/ui/pages/Bring'
import { Help } from '@/ui/pages/Help'
import { Report } from '@/ui/pages/Report'
import { type Looking, StarChart } from '@/ui/pages/StarChart'
import { recent, Unclaimed } from '@/ui/pages/Unclaimed'
import { nest, useMe } from '@/state/me'

type Found = { name: string; at: { lat: number; lon: number }; near?: string; exact?: boolean }
/** From how far one looks at the great ones: some of them don't fit into a picture of a house. */
const FAR: Partial<Record<string, number>> = { obelisk: 1900, lincoln: 800, pool: 2000, goldengate: 3300, harbour: 2600, pyramids: 2900, peters: 2200, eiffel: 2300, empire: 3300, chrysler: 2700, bigben: 1700, towerbridge: 1700, transamerica: 1900, rushmore: 1500, launchpad: 2200, christ: 700, shuttle: 600, henge: 420 }
/** Where the story hasn't sent anybody yet, or what nobody should find in a list. */
const SECRET = new Set(['chair', 'concern', 'maros', 'pharos', 'launchpad'])
/** By country, and the tour goes the same way: one country after the other. */
const PLACES = LANDMARKS.filter((l) => !SECRET.has(l.id)).map((l) => ({ ...l, country: LANDS[l.id][0], near: LANDS[l.id][1] }))
/** What was added since comes first, wherever it is. */
const NEW = 'New'
const SAYS: Record<Shown['as'], [title: string, text: string]> = {
  made: ['Modeled', 'Its shape and its front are the real ones.'],
  kept: ['Claimed', ''],
  drawn: ['Drawn', 'It is really there. Its front is one of ours.'],
  sketch: ['Sketched', 'The shape is real, the rest is a guess. It gets a face once somebody claims it or builds a model.'],
  land: ['Open ground', 'Nothing is built here yet.'],
}
const dayOf = (at: number) => new Date(at * 1000).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
const clock = (h: number) => `${((Math.floor(h) + 11) % 12) + 1}:${String(Math.round((h % 1) * 60)).padStart(2, '0')} ${h < 12 || h >= 24 ? 'AM' : 'PM'}`

export function Explore({ stage, onClose, onMove }: { /** Nothing for as long as the street isn't built, which it is once: what one presses by then happens when it is. */ stage: Stage | null; onClose: () => void; /** Starts a move to a lot. */ onMove?: (at: { lat: number; lon: number }) => void }) {
  const at = useRef<Exploring | null>(null)
  const early = useRef<{ move?: (e: Exploring) => void; hour?: number; lots?: boolean }>({})
  const [late] = useState(!stage) // whoever comes straight here has seen nothing yet that could be waited in front of
  const card = usePostcard()
  const [shown, setShown] = useState<Shown | null>(null)
  /** The building that somebody brings a model of. */
  const [brings, setBrings] = useState<Site | null>(null)
  /** How many times one is done with that, after which the list of them is another. */
  const [sent, setSent] = useState(0)
  const exploring = useCallback(() => at.current, [])
  const [coming, setComing] = useState({ share: 0, say: 'Reading the map' })
  const [drawing, setDrawing] = useState(1)
  const [sights, setSights] = useState<Sight[] | null>(null)
  const [here, setHere] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [found, setFound] = useState<Found[] | null>(null)
  const [wrong, setWrong] = useState('')
  const [hour, setHour] = useState(13.5)
  const [lots, setLots] = useState(false)
  const { metric } = useWishes()
  const [region, setRegion] = useState<Region | null>(null)
  /** Where one is instead of on the earth. */
  const [off, setOff] = useState<Look | null>(null)
  /** The chart of everything past the earth. going: it stays there until what comes next is ready. */
  const [sky, setSky] = useState<{ begin: Looking['begin']; key: number; going?: true } | null>(null)
  /** The spot of the earth that one left. */
  const ground = useRef({ lat: 40, lon: -100 })
  const beyond = useRef<(way: 'out' | 'in', over: { lat: number; lon: number } | null) => void>(() => {})
  const [s, me] = [useStory(), useMe()]
  const last = useRef('')
  const needle = useRef<HTMLElement>(null)
  const behind = useRef<HTMLDivElement>(null)
  const rows = useRef<HTMLDivElement>(null)
  // the tour takes the list along
  useEffect(() => { void rows.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'center' }) }, [here])
  useEffect(() => void call<Sight[]>('GET', '/api/world/sights').then(setSights, () => setWrong('The list of places can’t be read right now.')), [])
  useEffect(() => {
    if (!stage) return
    let first = late
    readyEarth()
    const e = (at.current = startExploring(stage.v, stage.hood, stage.model, {
      shown: setShown,
      past: (way, over) => beyond.current(way, over),
      drawing: (share) => setDrawing((was) => (Math.abs(was - share) < 0.02 && share < 1 ? was : share)),
      left: (picture) => { if (!first) behind.current?.replaceChildren(picture); first = false },
      north: (a) => needle.current?.style.setProperty('rotate', `${a}rad`),
      coming: (share, say) => { const now = `${share.toFixed(2)}${say}`; if (now !== last.current) (last.current = now), setComing({ share, say }); if (share >= 1) setSky((was) => (was?.going ? null : was)) },
    }, late))
    if (process.env.NODE_ENV !== 'production') Object.assign((window as unknown as { explore_: object }).explore_, { place: (id: string) => e.leave(lookAtPlace(id)) })
    const { move, hour, lots } = early.current
    early.current = {}
    if (hour !== undefined) e.hour(hour)
    if (lots) e.lots(true)
    move?.(e)
    return () => { at.current = null; e.stop() }
  }, [stage, late])
  const move = (to: (e: Exploring) => void) => { if (at.current) to(at.current); else early.current.move = to }
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      if (brings) return // what was put together there isn't lost to one key
      if (shown) return setShown(null), at.current?.drop()
      close.current()
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [shown, brings])
  const go = (name: string | null, to: Where, far?: number, open?: boolean) => { setHere(name); setOff(null); setSky(null); setRegion(null); setFound(null); move((e) => e.go(to, far, open)); (document.activeElement as HTMLElement | null)?.blur() }
  const list = (sights ?? []).flatMap((s) => {
    if (s.gone) return []
    const far = s.size ? Math.max(260, s.size * 2.6) : FAR[s.id]
    if (s.name) return [{ id: s.id, name: s.name, country: NEW, near: [s.near, s.country].filter(Boolean).join(', '), at: s.at, far }]
    const l = PLACES.find((l) => l.id === s.id)
    return l ? [{ id: l.id as string, name: l.name, country: l.country, near: l.near, at: s.at, far }] : []
  }).sort((a, b) => +(b.country === NEW) - +(a.country === NEW) || a.country.localeCompare(b.country) || a.name.localeCompare(b.name))
  const { open, shut } = region ? outlooks(region, s, !!me?.admin) : { open: [], shut: 0 }
  const leave = (l: Look) => {
    setHere(null); setOff(l); setFound(null); setWrong('')
    setSky((was) => was && { ...was, going: true })
    move((e) => e.leave(l.how === 'place' ? lookAtPlace(l.id) : l.how === 'globe' ? lookAtGlobe(l.id as BodyId) : lookAtUniverses(unseen(s, !!me?.admin))))
    ;(document.activeElement as HTMLElement | null)?.blur()
  }
  const toSky = (begin: Looking['begin']) => { setHere(null); setOff(null); setFound(null); setSky({ begin, key: performance.now() }); move((e) => e.rest()) }
  const toUniverses = () => { setRegion('next'); leave(outlooks('next', s).open.find((l) => l.how === 'all')!) }
  const toEarth = (over = ground.current) => { setRegion(null); setOff(null); setSky(null); move((e) => e.descend(over)) }
  /** Whoever zooms on at the end of one goes on in the other: the map, the chart, and all of the universes. */
  const goOn = (way: 'out' | 'in', over: { lat: number; lon: number } | null) => {
    if (!off) { if (way === 'out' && over) (ground.current = over), toSky({ on: 'earth', over, from: 'ball' }); return }
    if (way === 'in') return off.how === 'all' ? toSky({ on: 'earth', from: 'all' }) : off.id === 'earth' ? toEarth() : undefined
    if (off.how === 'all') return
    const on = off.how === 'globe' ? (off.id as BodyId) : siteNamed(off.id)!.on
    if (body(on).sky) return toUniverses()
    toSky({ on: isBall(on) && !body(on).craft ? on : 'earth', from: 'ball' })
  }
  useEffect(() => { beyond.current = goOn })
  const pickTab = (to: Region | null) => {
    if (!to) return off || sky ? toEarth() : setRegion(null)
    if (to === 'next') return toUniverses()
    setRegion(to)
    toSky({ on: 'earth', from: to })
  }
  const step = (by: number) => {
    if (region) {
      const i = open.findIndex((l) => l.id === off?.id)
      return leave(open[(i < 0 ? (by > 0 ? 0 : open.length - 1) : i + by + open.length) % open.length])
    }
    if (!list.length) return
    const i = list.findIndex((l) => l.id === here)
    const next = list[(i < 0 ? (by > 0 ? 0 : -1) + list.length : i + by + list.length) % list.length]
    go(next.id, next.at, next.far)
  }
  const search = async (e: FormEvent) => {
    e.preventDefault()
    setWrong('')
    if (text.trim().length < 2) return
    try {
      const all = await call<Found[]>('POST', '/api/settle/search', { text })
      setFound(all)
      if (!all.length) setWrong('Nothing found by that name.')
    } catch (e) { setWrong((e as Error).message) }
  }
  const visit = async (f: Found) => {
    try {
      const to = await call<Where>('POST', '/api/world', f.at)
      go(f.name, to)
      if (f.exact) move((e) => { e.go(to); e.call(to) })
    } catch (e) { setWrong((e as Error).message) }
  }
  /** One's homes that say which lot they are meant for. */
  const { data: homes } = useServer<Blueprint[]>('/api/blueprints', 'world')
  const meant = (me?.minor ? [] : homes ?? []).filter((b) => b.who === me?.id && b.address && !b.home)
  const toLot = async (b: Blueprint) => {
    setWrong('')
    try {
      const [f] = await call<Found[]>('POST', '/api/settle/search', { text: b.address })
      if (!f) return setWrong(`The map doesn’t have the address of ${b.name}.`)
      recent.draft = b.id
      go(f.name, await call<Where>('POST', '/api/world', f.at), f.exact ? 260 : undefined, f.exact)
      if (!f.exact) setWrong('The map has the street, and not that number. Click the lot.')
    } catch (e) { setWrong((e as Error).message) }
  }
  const own = nest()
  const free = !!shown?.lot && shown.lot.whose === 'empty' && !shown.lot.why && !!shown.at
  const named = off?.name ?? list.find((l) => l.id === here)?.name
  return (
    <div className="explore" data-off={!!off || !!sky || undefined}>
      <div className="coming" role="status" data-on={coming.share < 1 || undefined}><div ref={behind} aria-hidden>{late && (card ? <Postcard of={card} /> : <div className="dawn" />)}</div>{coming.share < 1 && <p>{coming.say}…<i style={{ '--k': coming.share } as CSSProperties} /></p>}</div>
      {sky && <StarChart key={sky.key} only={{
        begin: sky.begin, all: !!me?.admin, close: isBall, past: toUniverses,
        into: (id, over) => { if (id === 'earth') { if (over) ground.current = over; toEarth() } else leave(globe(id)) },
        places: (id) => placesOn(id, s, !!me?.admin).map((l) => ({ id: l.id, name: l.name, go: () => leave(l) })),
        step: (to) => setRegion(to === 'ball' || to === 'sun' ? 'sun' : 'stars'),
      }} />}
      <aside className="side" aria-label="Explore">
        <header><h1>Explore</h1><button className="back" aria-label="Back to the menu" onClick={onClose}><Cap of="Escape" button={EAST} /></button></header>
        <div className="where" role="group" aria-label="Where">
          <button aria-pressed={!region} onClick={() => pickTab(null)}>Earth</button>
          {REGIONS.map(([id, name]) => <button key={id} aria-pressed={region === id} onClick={() => pickTab(id)}>{name}</button>)}
        </div>
        {region ? <>
          <ul className="places">
            {open.map((l) => <li key={l.id}><button aria-pressed={l.id === off?.id} onClick={() => leave(l)}>{l.name}</button></li>)}
            {shut > 0 && <li className="shut">{shut === 1 ? 'One more place' : `${shut} more places`}, once you have been there</li>}
          </ul>
        </> : <>
        {!me?.minor && <form onSubmit={(e) => void search(e)} role="search">
          <input type="search" aria-label="A street or a town" placeholder="A street or a town" autoComplete="off" enterKeyHint="search" value={text} onChange={(e) => { setText(e.target.value); setFound(null) }} />
          <button>Go</button>
        </form>}
        {wrong && <p role="alert">{wrong}</p>}
        {found && found.length > 0 && <ul>{found.map((f, i) => <li key={i}><button onClick={() => void visit(f)}>{f.name}{f.near && <small>{f.near}</small>}</button></li>)}</ul>}
        {own && <button className="home" onClick={() => go(null, own.at)}>Your street</button>}
        <Brought key={sent} onGo={(to, name) => go(name, to)} />
        {meant.length > 0 && <><h2>Homes with an address</h2><ul>{meant.map((b) => <li key={b.id}><button onClick={() => void toLot(b)}>{b.name}<small>{b.address}</small></button></li>)}</ul></>}
        <h2>Worth a look</h2>
        <div className="places" ref={rows}>{[...Map.groupBy(list, (l) => l.country)].map(([country, all]) => <section key={country}>
          <h3>{country}</h3>
          <ul>{all.map((l) => <li key={l.id}><button aria-pressed={l.id === here} onClick={() => go(l.id, l.at, l.far)}>{l.name}<small>{l.near}</small></button></li>)}</ul>
        </section>)}</div>
        </>}
      </aside>
      {!off && !sky && coming.share >= 1 && <p className="drawing" role="status" data-on={drawing < 1 || undefined}>Drawing the streets<i style={{ '--k': drawing } as CSSProperties} /></p>}
      <div className="tour" role="group" aria-label="Tour">
        <button aria-label="The place before" disabled={!list.length && !region} onClick={() => step(-1)}>‹</button>
        <b>{named ?? 'Take the tour'}</b>
        <button aria-label="The next place" disabled={!list.length && !region} onClick={() => step(1)}>›</button>
      </div>
      {!off && !sky && <div className="set">
        <label><span>{clock(hour)}</span><input type="range" min={0} max={23.75} step={0.25} value={hour} aria-label="Time of day" onChange={(e) => { const h = +e.target.value; setHour(h); if (at.current) at.current.hour(h); else early.current.hour = h }} /></label>
        <button aria-pressed={lots} onClick={() => { setLots(!lots); if (at.current) at.current.lots(!lots); else early.current.lots = !lots }}>Lots</button>
      </div>}
      {off && !sky && coming.share >= 1 && <section className="about" aria-live="polite"><h2>{off.name}</h2><p>{off.say}.</p></section>}
      {brings && <div hidden={!!off || !!sky}><Bring key={`${brings.at.e} ${brings.at.s} ${brings.at.x} ${brings.at.z}`} site={brings} explore={exploring} onLeave={() => { setBrings(null), setSent((n) => n + 1) }} /></div>}
      {shown && !off && !sky && !brings && (
        <section className="about" aria-live="polite" data-as={shown.as}>
          <h2>{shown.name}</h2>
          {shown.as === 'kept' && shown.lot ? <p className="as"><b>Claimed by {shown.lot.of || (shown.lot.whose === 'mine' ? me?.name : 'a neighbor')}</b>{shown.lot.since && <> on {dayOf(shown.lot.since)}</>}</p> : <p className="as"><b>{SAYS[shown.as][0]}</b> {!shown.brought && SAYS[shown.as][1]}</p>}
          {shown.lot?.made && <Credit of={shown.lot.made} />}
          {shown.brought && <><Credit of={shown.brought} /><p>Added{shown.brought.by && <> by <b>{shown.brought.by}</b></>} on {dayOf(shown.brought.since / 1000)}</p></>}
          {shown.added && <p>Added by <b>{shown.added.by}</b> on {dayOf(Date.parse(`${shown.added.on}T12:00`) / 1000)}</p>}
          {shown.of?.say && <p>{shown.of.say}</p>}
          {shown.lot?.whose === 'mine' && <p className="mine"><Icon of="home" />This is your lot</p>}
          <dl>
            {shown.feet > 0 && <><dt>Height</dt><dd>{metric ? `${Math.round(shown.feet * 0.3048)} m` : `${shown.feet} ft`}, {shown.floors > 1 ? `${shown.floors} floors` : 'one floor'}</dd></>}
            {shown.lot && <><dt>{shown.as === 'kept' ? 'Lot' : lotName(shown.lot)}</dt><dd>{acres(shown.lot.acres, metric)}</dd></>}
            {shown.of?.year && <><dt>Built</dt><dd>{shown.of.year}</dd></>}
          </dl>
          {shown.of && <p className="after">Built in Exoverse, after {shown.of.credit.map((c, i) => <Fragment key={c.at}>{i > 0 && ' and '}<a href={c.at} target="_blank" rel="noreferrer">a photo by {c.by}</a> ({c.license})</Fragment>)}. Height from the laser scans of the USGS.</p>}
          {shown.as === 'made' && !shown.of && !shown.work && !shown.brought && !shown.lot?.made && <p className="after">Built in Exoverse.</p>}
          {shown.work && <p className="after"><a href={shown.work.at} target="_blank" rel="noreferrer">{shown.work.what}</a> by {shown.work.by} ({shown.work.license}). Changed: {shown.work.changed[0].toLowerCase()}{shown.work.changed.slice(1)}.</p>}
          {me?.admin && shown.at && shown.lot && shown.lot.of === null && shown.lot.whose !== 'mine' && !shown.lot.why && <Unclaimed key={shown.lot.id} at={shown.at} there={shown.lot.unclaimed} onDone={() => setShown(null)} />}
          {me?.admin && shown.at && shown.lot && shown.lot.of !== null && shown.lot.whose !== 'mine' && <Help key={shown.lot.id} at={shown.at} onDone={() => setShown(null)} />}
          {shown.at && shown.as === 'kept' && shown.lot && shown.lot.of !== null && shown.lot.whose !== 'mine' && <Report key={`report ${shown.lot.id}`} at={shown.at} />}
          {shown.site && me && <button onClick={() => setBrings(shown.site!)}>Bring a model of it</button>}
          {free && onMove && <button className="primary" onClick={() => onMove(shown.at!)}>Live here</button>}
        </section>
      )}
      {!sky && <div className="dial" role="group" aria-label="Compass">
        <button className="n" aria-label="North up" onClick={() => at.current?.north()}><i ref={needle}><b>N</b></i></button>
        <button aria-label="Closer" onClick={() => at.current?.zoom(-0.7)}>+</button>
        <button aria-label="Further off" onClick={() => at.current?.zoom(0.7)}>−</button>
        <button aria-label="Turn left" onClick={() => at.current?.turn(-Math.PI / 4)}>↺</button>
        <button aria-label="Turn right" onClick={() => at.current?.turn(Math.PI / 4)}>↻</button>
        <button aria-label="Look from above" onClick={() => at.current?.tilt(-0.35)}>▴</button>
        <button aria-label="Look across" onClick={() => at.current?.tilt(0.35)}>▾</button>
      </div>}
      <p className="how">{sky ? 'Drag to turn · scroll to zoom · click a star or a planet' : off && off.how !== 'place' ? 'Drag to turn · scroll to zoom' : `Drag to move · scroll to zoom · right-drag or Ctrl-drag to turn and tilt${off ? '' : ' · click a building'}`}</p>
    </div>
  )
}
