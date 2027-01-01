/** Where one lives: an address, one's house on the map, and what to put there. The first thing for whoever is new, and for whoever moves. */
import { lazy, type PointerEvent, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { Blueprint, Draft, Household, Picked } from '@/rules/base/answers'
import { bare, leftOut, ON_ROAD } from '@/rules/home/bare'
import { toEarth, toPlan } from '@/rules/base/geo'
import { inside } from '@/rules/home/house'
import { readHome } from '@/rules/base/explain'
import type { Form } from '@/rules/home/form'
import type { Layout } from '@/rules/home/layout'
import { lacks, landless, tell } from '@/rules/home/needs'
import type { Plan, Point } from '@/rules/home/plan'
import { Info, Waiting } from '@/ui/Info'
import { call, useServer } from '@/state/live'
import { flush, useMe } from '@/state/me'
import { addMissing, furnished, Lacking, layoutOn, Sure } from '@/ui/hud/Missing'
import { going } from '@/state/lots'
import { type Placed, type Placing, startPlacing, type Street } from '@/game/build/placing'
import { usePurse } from '@/state/purse'
import { settledIn } from '@/state/reset'
import { Whose } from '@/ui/editor/Whose'

const Editor = lazy(() => import('@/ui/editor/Editor').then((m) => ({ default: m.Editor })))

type Spot = { lat: number; lon: number }
type Found = { name: string; at: Spot; exact?: boolean; near?: string }
type Known = { of: Spot; street: Street }
type Starter = { id: string; name: string; say: string; plan: Plan }
const [CLOSE, WIDE] = [140, 1400] // feet across the picture, at least and at most
const AGAIN = 330 // feet from the middle of what is known from which on the next part is fetched

const path = (q: Point[]) => `M${q.map(([x, z]) => `${x.toFixed(1)} ${z.toFixed(1)}`).join('L')}`
const middle = (q: Point[]): Point => [q.reduce((n, p) => n + p[0], 0) / q.length, q.reduce((n, p) => n + p[1], 0) / q.length]

/** The house on the lot at a spot, or the spot itself where there is none: whoever picked a lot has rarely hit the house. */
function houseAt({ of, street }: Known, at: Spot): Spot {
  const p = toPlan({ ...of, turn: 0 }, at)
  const lot = street.lots.find((l) => inside(l.outline, ...p))
  const large = (q: Point[]) => Math.abs(q.reduce((s, [x, z], i) => { const [u, v] = q[(i + 1) % q.length]; return s + x * v - u * z }, 0))
  const house = lot && street.houses.filter((b) => inside(lot.outline, ...middle(b.outline))).sort((a, b) => large(b.outline) - large(a.outline))[0]
  return house ? toEarth({ ...of, turn: 0 }, middle(house.outline)) : at
}

/** The streets around a spot, to find one's house on. */
function Plat({ at, picked, known, setKnown, onPick }: { at: Spot; picked: Spot | null; known: Known | null; setKnown: (k: Known) => void; onPick: (at: Spot) => void }) {
  const [look, setLook] = useState({ mid: [0, 0] as Point, wide: 520 })
  const [wrong, setWrong] = useState('')
  const [asking, setAsking] = useState(true)
  const own = useRef<SVGSVGElement>(null)
  const hold = useRef<{ x: number; y: number; mid: Point; far: boolean } | null>(null)
  const last = useRef(0)
  const fetchAt = (of: Spot, from?: Spot) => {
    const mine = ++last.current
    setAsking(true)
    setWrong('')
    call<Street>('POST', '/api/settle/street', of).then(
      (street) => {
        if (mine !== last.current) return
        setKnown({ of, street })
        // the picture stays where it is while the middle of what is known moves on
        if (from) setLook((l) => { const [x, z] = toPlan({ ...of, turn: 0 }, toEarth({ ...from, turn: 0 }, l.mid)); return { ...l, mid: [x, z] } })
        else setLook({ mid: [0, 0], wide: 520 })
        setAsking(false)
      },
      (e: Error) => mine === last.current && (setWrong(e.message), setAsking(false)),
    )
  }
  // eslint-disable-next-line react-hooks/set-state-in-effect -- another place is another picture. Whoever comes back to it finds it as it was
  useEffect(() => { if (known) setAsking(false); else fetchAt(at) }, [at.lat, at.lon]) // eslint-disable-line react-hooks/exhaustive-deps
  const feet = () => look.wide / (own.current?.clientWidth || 1)
  const from = known?.of ?? at
  const zoom = (by: number) => setLook((l) => ({ ...l, wide: Math.min(WIDE, Math.max(CLOSE, l.wide * by)) }))
  useEffect(() => {
    const el = own.current
    const wheel = (e: WheelEvent) => (e.preventDefault(), zoom(e.deltaY > 0 ? 1.18 : 1 / 1.18))
    el?.addEventListener('wheel', wheel, { passive: false })
    return () => el?.removeEventListener('wheel', wheel)
  }, [])
  const down = (e: PointerEvent) => {
    hold.current = { x: e.clientX, y: e.clientY, mid: look.mid, far: false }
  }
  const move = (e: PointerEvent) => {
    const h = hold.current
    if (!h) return
    const [dx, dy] = [e.clientX - h.x, e.clientY - h.y]
    if (!h.far && Math.hypot(dx, dy) < 6) return
    if (!h.far) e.currentTarget.setPointerCapture(e.pointerId)
    h.far = true
    const k = feet()
    setLook((l) => ({ ...l, mid: [h.mid[0] - dx * k, h.mid[1] - dy * k] }))
  }
  const up = (e: PointerEvent) => {
    const h = hold.current
    hold.current = null
    if (!h || !known) return
    if (h.far) {
      if (Math.hypot(...look.mid) > AGAIN) fetchAt(toEarth({ ...from, turn: 0 }, look.mid), from)
      return
    }
    const box = own.current!.getBoundingClientRect()
    const p: Point = [look.mid[0] + (e.clientX - box.left - box.width / 2) * feet(), look.mid[1] + (e.clientY - box.top - box.height / 2) * feet()]
    const house = known.street.houses.find((b) => inside(b.outline, ...p))
    onPick(toEarth({ ...from, turn: 0 }, house ? middle(house.outline) : p))
  }
  const spot = picked && toPlan({ ...from, turn: 0 }, picked)
  const names = new Map<string, { at: Point; turn: number; long: number }>()
  for (const r of known?.street.roads ?? []) {
    if (!r.name || r.kind === 'walk') continue
    r.line.slice(1).forEach((b, i) => {
      const a = r.line[i]
      const [long, m] = [Math.hypot(b[0] - a[0], b[1] - a[1]), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as Point]
      if (Math.abs(m[0] - look.mid[0]) > look.wide * 0.4 || Math.abs(m[1] - look.mid[1]) > look.wide * 0.3) return
      if (long < (names.get(r.name!)?.long ?? 60)) return
      let turn = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
      if (turn > 90) turn -= 180
      if (turn <= -90) turn += 180
      names.set(r.name!, { at: m, turn, long })
    })
  }
  const high = look.wide // the picture is cut to the window, whichever way that is longer
  return (
    <div className="plat">
      <svg ref={own} data-point viewBox={`${look.mid[0] - look.wide / 2} ${look.mid[1] - high / 2} ${look.wide} ${high}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label="The streets around it. Click your house." onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => (hold.current = null)}>
        {known && <>
          {known.street.water.map((q, i) => <path key={i} d={`${path(q)}Z`} className="water" />)}
          {known.street.lots.map((l, i) => <path key={i} d={`${path(l.outline)}Z`} className={l.who ? 'lot taken' : l.why ? 'lot public' : 'lot'}>{l.who && <title>Claimed by {l.who}</title>}</path>)}
          {known.street.roads.map((r, i) => <path key={i} d={path(r.line)} className={r.kind === 'walk' ? 'path' : 'road'} strokeWidth={r.width} />)}
          {known.street.houses.map((b, i) => <path key={i} d={`${path(b.outline)}Z`} className={spot && inside(b.outline, ...spot) ? 'house picked' : 'house'} />)}
          {[...names].map(([name, n]) => <text key={name} x={n.at[0]} y={n.at[1]} transform={`rotate(${n.turn} ${n.at[0]} ${n.at[1]})`} fontSize={look.wide / 46} dy="0.35em">{name}</text>)}
          {spot && <circle cx={spot[0]} cy={spot[1]} r={look.wide / 70} className="pin" />}
        </>}
      </svg>
      <div className="zoom">
        <button aria-label="Zoom in" onClick={() => zoom(0.7)}>+</button>
        <button aria-label="Zoom out" onClick={() => zoom(1.4)}>−</button>
      </div>
      {asking && !known && <Blocks />}
      {asking && known && <p className="note" role="status">Drawing the next street…</p>}
      {wrong && <p className="note" role="alert">{wrong}<button onClick={() => fetchAt(from)}>Try again</button></p>}
      <small>North is up. Map © OpenStreetMap contributors</small>
    </div>
  )
}
/** What a street looks like before it is known: two of them, and houses along both. */
function Blocks() {
  return (
    <div className="blocks">
      <span className="sr" role="status">Drawing the street…</span>
      <svg viewBox="0 0 520 520" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <path d="M-300 262H820M392 -300V820" className="road" strokeWidth={34} />
        {[52, 132, 212, 292, 452].flatMap((x) => [96, 186, 304, 394].map((y, i) => <rect key={`${x} ${y}`} x={x} y={y} width={i % 2 ? 44 : 52} height={40} className="house" />))}
      </svg>
    </div>
  )
}

/** The house on its lot, to look at from all sides. */
function Preview({ known, picked, id, plan, placed }: { known: Known; picked: Spot; id: string; plan: Plan | null; placed: Placed | null }) {
  const [own, door, street] = [useRef<HTMLDivElement>(null), useRef<HTMLElement>(null), useRef<HTMLElement>(null)]
  const scene = useRef<Placing | null>(null)
  const [open, setOpen] = useState(false)
  const [flat, setFlat] = useState(false)
  useEffect(() => {
    scene.current = startPlacing(own.current!, known.street, toPlan({ ...known.of, turn: 0 }, picked), { door: door.current!, street: street.current! })
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only now is it known whether there is anything to draw with
    if (!scene.current) setFlat(true)
    return () => { scene.current?.stop(); scene.current = null }
  }, [known, picked])
  useEffect(() => { if (plan && placed) void scene.current?.put(id, plan, placed) }, [id, plan, placed, known, picked])
  useEffect(() => scene.current?.lift(open), [open, plan])
  return (
    <div className="plat stage">
      <div ref={own} data-point className="view" role="img" aria-label="Your house on its lot. Drag to look around it.">
        <b ref={street} className="tag street" />
        <b ref={door} className="tag door">Front door</b>
      </div>
      {flat && <p className="note">This browser can’t draw in 3D. The house goes where you clicked, with its front to the street.</p>}
      <div className="zoom">
        <button aria-label="Zoom in" onClick={() => scene.current?.zoom(0.8)}>+</button>
        <button aria-label="Zoom out" onClick={() => scene.current?.zoom(1.25)}>−</button>
        <button aria-pressed={open} onClick={() => setOpen(!open)}>{open ? 'Roof on' : 'Look inside'}</button>
      </div>
      <small>Drag to look around it. Map © OpenStreetMap contributors</small>
    </div>
  )
}

const SEARCHING = 'Looking for it…'
const LEAVING = 'Moving in…'
const PICKING = 'Picking a street…'
const READING = 'Reading the plan…'
const CARRYING = 'Carrying it in…'

/** onClose: whoever lives somewhere already may stay there. onYou: whoever is new may still change how they look. */
export function Moving({ onClose, onYou, onOut }: { onClose?: () => void; onYou?: () => void; onOut?: () => void }) {
  const me = useMe()
  const us = me?.homesIn === 'us'
  const minor = !!me?.minor
  const { cash } = usePurse()
  const { data: blueprints, load } = useServer<Blueprint[]>('/api/blueprints', 'world')
  const { data: household } = useServer<Household | null>('/api/household', 'people')
  const [text, setText] = useState('')
  const [found, setFound] = useState<Found[] | null>(null)
  // from the map of the game one comes with a lot in mind
  const [at, setAt] = useState<Spot | null>(minor ? null : going.to)
  const [picked, setPicked] = useState<Spot | null>(null)
  const { data: starters } = useServer<Starter[]>('/api/starters')
  const [chosen, setChosen] = useState<string | null>(null)
  const [fits, setFits] = useState<{ at: Spot; of: Record<string, Placed> } | null>(null)
  // the first one that fits, until somebody picks another
  const room = picked && fits?.at === picked ? fits.of : null
  const forced = minor && !!me?.household?.mine && !me.home // their house stands where they said, and comes along to where nobody knows them
  const plan = chosen ?? (forced ? blueprints?.find((b) => b.who === me?.id && b.home)?.id : undefined) ?? starters?.find((s) => room && room[s.id] && !room[s.id].why)?.id ?? 'starter:family'
  const setPlan = (id: string) => setChosen(id)
  const [known, setKnown] = useState<Known | null>(null)
  const [drawn, setDrawn] = useState<{ id: string; plan: Plan } | null>(null)
  const [quarters, setQuarters] = useState(0)
  const [placed, setPlaced] = useState<(Placed & { of: string }) | null>(null)
  const [wrong, setWrong] = useState('')
  const [busy, setBusy] = useState('')
  const own = blueprints?.find((b) => b.id === plan && b.who === me?.id)
  const [picking, setPicking] = useState(false)
  const start = starters?.find((s) => s.id === plan)?.plan
  const shed = !(placed ?? room?.[plan])?.shedless
  const shown = useMemo(() => (start ? (shed ? start : bare(start, ['shed'])) : drawn?.id === plan ? drawn.plan : null), [start, shed, drawn, plan])
  useEffect(() => {
    if (plan.startsWith('starter')) return
    let over = false
    call<Plan>('GET', `/api/blueprints/${plan}`).then((p) => over || setDrawn({ id: plan, plan: p }), (e: Error) => over || setWrong(e.message))
    return () => void (over = true)
  }, [plan])
  useEffect(() => {
    if (!picked) return
    let over = false
    call<Record<string, Placed>>('POST', '/api/settle/fits', picked).then((of) => over || setFits({ at: picked, of }), () => {}) // the server looks again before anybody moves in
    return () => void (over = true)
  }, [picked, blueprints])
  // one of their own is furnished already, maybe
  const mine = own?.id
  const [kept, setKept] = useState<{ id: string; n: number; data?: Layout } | null>(null)
  const [round, setRound] = useState(0)
  useEffect(() => {
    if (!mine) return
    let over = false
    layoutOn(mine).then((l) => over || setKept({ id: mine, n: round, data: l?.data }), () => {})
    return () => void (over = true)
  }, [mine, round])
  const missing = useMemo(() => (shown ? lacks(shown, furnished(shown, kept?.id === plan ? kept.data : undefined)) : []), [shown, kept, plan])
  const stops = missing.some((l) => l.stops)
  const [asks, setAsks] = useState(false)
  useEffect(() => setAsks(false), [plan])
  const high = useMemo(() => (shown ? landless(shown) : null), [shown])
  const wish = picked && { at: picked, plan, quarters }
  const asked = JSON.stringify(wish)
  useEffect(() => {
    if (!wish) return
    let over = false
    call<Placed>('POST', '/api/settle/try', wish).then(
      // the same plan stays the same object, so that nothing is built again when it is only turned
      (p) => over || (setPlaced((was) => ({ ...p, of: plan, ...(p.plan && { plan: was?.plan && JSON.stringify(was.plan) === JSON.stringify(p.plan) ? was.plan : p.plan }) })), setWrong('')),
      (e: Error) => over || (setPlaced(null), setWrong(e.message)),
    )
    return () => void (over = true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked])
  const step = !at ? 0 : !picked ? 1 : 2
  const run = async (say: string, work: () => Promise<unknown>) => {
    setWrong('')
    setBusy(say)
    await work().catch((e: Error) => setWrong(e.message))
    setBusy('')
  }
  /** For whoever is under 18 there is no address to type: the server picks the street, and takes no other. */
  const [offer, setOffer] = useState<Picked<Street> | null>(null)
  const pick = (another = false) => run(PICKING, async () => {
    const o = await call<Picked<Street>>('POST', '/api/settle/offer', { another })
    going.to = null
    setOffer(o)
    setKnown({ of: o.at, street: o.street })
    setAt(o.at)
    setPicked(o.at)
    setPlaced(null)
    setQuarters(0)
  })
  // eslint-disable-next-line react-hooks/set-state-in-effect -- there is nothing to choose before it is there
  useEffect(() => { if (minor) void pick() }, [minor]) // eslint-disable-line react-hooks/exhaustive-deps
  const go = (f: Found) => {
    setAt(f.at)
    setKnown(null)
    setPicked(f.exact ? f.at : null)
    setPlaced(null)
    setQuarters(0)
  }
  const search = (text: string) => run(SEARCHING, async () => {
    const all = await call<Found[]>('POST', '/api/settle/search', { text })
    setFound(all)
    if (all.length && all[0].exact) go(all[0])
    else setAt(null)
  })
  /** A home that was brought as a file, until it is said whose work it is. With an address in it there is nothing to search for. */
  const [brought, setBrought] = useState<Form | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const read = (one?: File) => one && run(READING, async () => {
    const is = readHome(await one.text())
    if ('wrong' in is) throw new Error(is.wrong[0])
    setBrought(is.form)
  })
  const bring = async (form: Form) => {
    await run(READING, async () => {
      const d = await call<Draft>('POST', '/api/drafts', { form })
      await load()
      setPlan(d.id)
      setBrought(null)
      if (form.address?.trim() && !minor) setText(form.address)
    })
    if (form.address?.trim() && !minor) await search(form.address)
  }
  /** A copy without its yard. The one with everything on it stays as it is. */
  const strip = () => run(READING, async () => {
    if (!shown) return
    const d = await call<Draft>('POST', '/api/drafts', { from: plan, name: `${(own?.name ?? shown.name).slice(0, 50)}, no yard` })
    await call('PUT', `/api/drafts/${d.id}`, { revision: d.revision, off: ['yard'], plan: bare(d.plan) })
    await load()
    setPlan(d.id)
  })
  const terms = placed?.why ? undefined : placed?.terms
  const price = terms?.price ?? 0
  const poor = price > cash
  const small = (id: string) => (room?.[id]?.why ? (room[id].yard ? 'Its yard is too big for this lot' : 'Too big for this lot') : null)
  const moveIn = () => run(LEAVING, async () => {
    await flush() // what was just earned counts as well
    await call('POST', '/api/settle', { ...wish, price })
    await settledIn()
  })
  return (
    <>
      {picking && <Suspense><Editor onClose={() => (setPicking(false), void load())} pick={{ fits: room, use: (id) => { void load(); setPlan(id); setQuarters(0); setPicking(false) } }} /></Suspense>}
      {at && (!minor || offer) && (picked && known ? <Preview known={known} picked={picked} id={plan} plan={placed?.of === plan ? placed.plan ?? shown : null} placed={placed} /> : <Plat key={`${at.lat} ${at.lon}`} at={at} picked={picked} known={known} setKnown={(k) => { setKnown(k); if (going.to) setPicked(houseAt(k, going.to)); going.to = null }} onPick={(p) => (setPicked(p), setPlaced(null), setQuarters(0))} />)}
      <div className="title moving">
        <ol className="way" aria-label="Steps">
          {!minor && ['Address', 'Lot', 'House'].map((s, i) => <li key={s} aria-current={i === step ? 'step' : undefined} data-done={i < step || undefined}>{s}</li>)}
        </ol>
        <header>
          <h1>{minor ? 'Your new street' : [onClose ? 'Where to?' : 'Where do you live?', 'Which one is yours?', 'What stands there?'][step]}</h1>
          <Info key={step} about={['your address', 'finding your lot', 'your house'][step]}>
            {step === 0 && !minor && <>
              <p>The house stands where it stands on the real earth, with your street around it. Not your real street? Any other one{us ? ' in the country' : ' on earth'} will do.</p>
              <p>Only the street and the town are looked up elsewhere. The number stays on this server.</p>
              <p>Everybody can see the outside of your house, as they can of any other, and not whose it is. Who lives there, and what it looks like inside, is for whoever lives with you, whoever you give a key, and the admins of this server.</p>
            </>}
            {step === 1 && <p>Drag to look around, scroll to zoom. Next you see your lot in 3D, and choose what stands on it.</p>}
            {step === 2 && <p>It stands where the house on the map stands, with its front door to the street. If the map has that wrong, turn it. You can furnish and change it later.</p>}
            {onClose && <p>Your things and your money come along. Everybody has one lot. The first is free, and so is another one for a day after that, in case it was the wrong one.</p>}
          </Info>
        </header>
        {minor && <>
          <p>{offer ? <><b>{offer.name || 'A street'}, near {offer.town}.</b> </> : ''}You’re under 18, so we pick the street: that way nobody can find your real home through the game.</p>
          {forced && <p>Your house, your things and your money come along, and it costs nothing.</p>}
          {busy === PICKING && !offer && <Waiting say={busy} />}
          <button disabled={!!busy} onClick={() => void pick(!!offer)}>{busy === PICKING ? busy : offer ? 'Another street' : 'Try again'}</button>
        </>}
        {!minor && !at && <p>Your story starts at your own front door. The house number never leaves this server.</p>}
        {!minor && !at && us && !brought && <p className="hint">Homes are in the United States for now, and we are working on the rest of the world. You can travel all of it already.</p>}
        {!minor && step < 2 && !brought && <form onSubmit={(e) => (e.preventDefault(), void search(text))}>
          <label>Address<input type="text" autoFocus autoComplete="off" enterKeyHint="search" placeholder="Number, street, town" value={text} onChange={(e) => setText(e.target.value)} /></label>
          <button disabled={!!busy || text.trim().length < 2}>Search</button>
        </form>}
        {!minor && step === 0 && !brought && <>
          <button disabled={!!busy} onClick={() => file.current?.click()}>Bring your house as a file</button>
          <input ref={file} type="file" hidden accept=".json,application/json" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = '' }} />
          <p className="hint">If it has its address in it, there is nothing to search for.</p>
        </>}
        {brought && <Whose name={brought.name} was={brought.credit ?? {}} me={me?.name ?? ''} busy={!!busy} onDone={(credit) => void bring({ ...brought, credit })} onLeave={() => setBrought(null)} />}
        {step < 2 && own && <p className="hint">{own.name} goes there.</p>}
        {busy === SEARCHING && <div className="found"><Waiting say={busy} /></div>}
        {busy !== SEARCHING && step < 2 && found && !(at && found[0]?.exact && found.length === 1) && (
          <div className="found" role="group" aria-label="What was found">
            {found.map((f) => <button key={f.name} aria-pressed={at === f.at} onClick={() => go(f)}><b>{f.name}</b><small>{f.exact ? 'This very number' : f.near ? `The map doesn’t have your number. The closest is ${f.near}` : 'Find your house on the map'}</small></button>)}
            {!found.length && <p>Nothing by that name{us && ' in the United States'}. Try only the street and the town, or just the town.</p>}
          </div>
        )}
        {at && !picked && <p><b>Click your house on the map.</b></p>}
        {picked && (
          <>
            <fieldset>
              <legend>Pick a house</legend>
              {!starters && <Waiting say="Getting the houses…" />}
              {starters?.map((s) => <button key={s.id} aria-pressed={plan === s.id} onClick={() => (setPlan(s.id), setQuarters(0))}>{s.name}<small className={small(s.id) ? 'no' : undefined}>{small(s.id) ?? s.say}</small></button>)}
              {own && <button aria-pressed onClick={() => setPicking(true)}>{own.name}<small className={small(own.id) ? 'no' : undefined}>{small(own.id) ?? 'One of yours'}</small></button>}
              {busy === READING && <Waiting say={busy} rows={1} />}
              <button disabled={!!busy} onClick={() => setPicking(true)}>One of your own<small>Those in your Editor, or a home you bring as a file</small></button>
            </fieldset>
            {onClose && terms?.leaves && <p className="terms">
              {price > 0 && <><b>This lot costs ${price.toLocaleString('en-US')}.</b> {poor && `You have $${cash.toLocaleString('en-US')}. `}</>}
              The lot you have now becomes free for others, and {own?.home ? 'your house comes along' : 'your house goes into the Editor with its furniture'}. You can go back only while nobody has taken it.
            </p>}
            <div className="row">
              <button disabled={!placed} onClick={() => setQuarters((quarters + 1) % 4)}>Turn it</button>
              <button className="primary" disabled={!placed || !!placed.why || !!high || !!busy || poor} onClick={() => (stops ? setAsks(true) : void moveIn())}>{busy === LEAVING ? 'Moving…' : price ? `Move in for $${price.toLocaleString('en-US')}` : 'Move in'}</button>
            </div>
            {high && <div className="toobig" role="alert"><p><b>{high}</b> Pick one of the houses above, or bring another one.</p></div>}
            {!high && placed?.why && (
              <div className="toobig" role="alert">
                <p><b>{placed.why}</b> {placed.yard ? 'Leave the yard behind, or pick another lot.' : room && Object.values(room).some((p) => !p.why) ? 'Pick one of the smaller ones, turn it, or pick another lot.' : 'Nothing you have fits here. Pick another lot.'}</p>
                {placed.yard && !own?.craft && <button disabled={!!busy} onClick={() => void strip()}>Use a copy without its yard</button>}
              </div>
            )}
            {!minor && placed && !placed.why && !plan.startsWith('starter') && placed.share > 0 && placed.share < 0.6 && <p className="hint">The plan covers {Math.round(placed.share * 100)}% of the house on the map. Is it the right one, and the right way around?</p>}
            {start && !shed && !placed?.why && <p className="hint">There is no room behind it for the shed. The hatch goes in the yard.</p>}
            {placed?.road && !placed.why && <p className="hint"><b>{ON_ROAD}</b> Turn it, or pick another lot, if you don’t want cars in the hall.</p>}
            {placed?.left && !placed.why && <p className="hint">{leftOut(placed.left)}</p>}
            {asks && stops ? <Sure all={missing} busy={!!busy} onFill={mine && shown ? () => void run(CARRYING, async () => { const left = await addMissing(mine, shown); setRound((n) => n + 1); if (left.some((l) => l.stops)) throw new Error('There was no room for the rest. Make some in the Editor') }) : undefined} onBack={() => setAsks(false)} onAnyway={() => void moveIn()} />
              : missing.length > 0 && <div className="short" data-stops={stops || undefined}><p><b>{tell(missing)}</b></p><Lacking all={missing} /></div>}
            {!minor && <button onClick={() => (setPicked(null), setPlaced(null), setQuarters(0))}>Not my lot: back to the map</button>}
          </>
        )}
        {onClose && step === 2 && <p className="hint">The beds you dug and the pins on your map stay behind.{household && household.people.length > 1 && ' Whoever lives with you comes along.'}</p>}
        <p role="alert" className="wrong">{wrong}</p>
        {onClose && <button onClick={onClose}>Stay where I am</button>}
        {onYou && (!at || minor) && <button onClick={onYou}>Back to how you look</button>}
        {onOut && (!at || minor) && <button type="button" className="plain" onClick={onOut}>Sign out</button>}
      </div>
    </>
  )
}
