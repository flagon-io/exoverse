/**
 * The Editor: all the homes somebody has, and the place to work on any of them. One of them is where they live; the others are drafts, which
 * stand nowhere, and nothing that is done to them changes anything in the world until one is put on their land.
 */
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Blueprint, Change, Draft, Version } from '@/rules/base/answers'
import { bare, has, type Off, OFF, leftOut, ON_ROAD } from '@/rules/home/bare'
import { carried } from '@/rules/home/backed'
import { compile, STARTERS } from '@/rules/home/craft'
import type { Credit as Of } from '@/rules/home/credit'
import { SITE } from '@/rules/base/servers'
import { Credit } from '@/ui/Credit'
import { Outside } from './Outside'
import { Whose } from './Whose'
import { readHome } from '@/rules/base/explain'
import { form } from '@/rules/home/forming'
import { HOME, raise } from '@/rules/home/house'
import { CATALOGUE, changes, EMPTY, type Item, rulesOf, OWN } from '@/rules/home/layout'
import { type Lack, lacks } from '@/rules/home/needs'
import { fill, outfit, placed as placing } from '@/rules/home/fill'
import type { Form } from '@/rules/home/form'
import { leftOver, open as formOf } from '@/rules/home/opening'
import { type Floor, FLOORS, NAMES, type Plan, type Point } from '@/rules/home/plan'
import { arrange } from '@/game/build/arrange'
import { Build, Layouts } from './Build'
import { CraftPanel, type Saver } from './Craft'
import { download as keep } from '@/engine/base/download'
import { type Drafting, startDrafting } from '@/game/build/drafting'
import { useStored } from '@/engine/base/hooks'
import { opens } from '@/game/lab/hatchgate'
import { HATCH, useHatch } from '@/game/build/hatchplan'
import { GoodsBar, useGoods } from './Goods'
import { Icon, Sticker } from '@/ui/icons'
import { Info, Waiting } from '@/ui/Info'
import { LabBoard, LabMap } from './LabBoard'
import { useLab } from '@/state/labstore'
import { HERE, layoutsIn } from '@/state/layouts'
import { call, useServer } from '@/state/live'
import { flush, stayPut, useMe } from '@/state/me'
import { rehomed } from '@/state/reset'
import { useStory } from '@/state/story'
import { addMissing, countOf, furnished, layoutOn, Missing, Sure } from '@/ui/hud/Missing'
import { dropTracings, sweepTracings } from '@/state/tracings'
import { type Book, Walls } from './Walls'
import { hold, release, settle } from '@/state/unsent'
import { workbench } from '@/game/build/workbench'
import { asText } from '@/scene/homes/bringing'
import { card, cardOf, keptCard } from '@/scene/homes/cards'

type Starter = { id: string; name: string; say: string; plan: Plan }
/** Which home is about to become the one somebody lives in. */
type Wanted = { id: string; name: string; revision: number; home: boolean }
/** Whether a home fits a lot. */
export type Fit = { why?: string; yard?: boolean; /** What has no room there and is left out. */ left?: string[] }
type Props = { onClose: () => void; /** Which of one's homes is open from the start. */ first?: string; /** For whoever picks one for a lot that isn't theirs yet: what fits there, and what to do with it. */ pick?: { fits: Record<string, Fit> | null; use: (id: string) => void } }

const planFrom = form
/** One of ours, with what is missing in it to live there. */
function lived(plan: Plan): Form {
  const house = raise(plan, 'draft.')
  return { ...formOf(plan).form, furniture: { ...EMPTY, added: outfit(house, rulesOf(house).ORIGINAL) } }
}
const planOf = (d: Draft) => (d.craft ? d.plan : bare(d.plan, d.off))
const shape = (q: Point[]) => q.map((p) => p.map((n) => n.toFixed(1)).join()).join(' ')
const about = (at: number) => new Date(at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
/** What somebody made in another program. Only GLB has all of it in one file; a glTF says so itself. */
const MODEL = /\.(glb|gltf|obj|fbx|stl|dae|3ds|blend|skp)$/i
const fileOf = (name: string) => `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'home'}.home.json`

/** What the server says about a home that somebody has brought. */
type Brought = { name: string; missing?: string[] }
type Shot = { of: string; url: string | null }
/** Pictures of homes, all at once. One that was drawn before is there right away. */
function usePictures(wanted: { id: string; of: string; plan: () => Promise<Plan> }[], idle: boolean) {
  const [all, setAll] = useState<Record<string, Shot>>({})
  const asked = useRef(new Set<string>())
  const here = useRef(true)
  useEffect(() => { here.current = true; return () => void (here.current = false) }, [])
  useEffect(() => {
    if (!idle) return
    for (const { id, of, plan } of wanted) {
      const key = `${id} ${of}`
      if (cardOf(id)?.of === of || asked.current.has(key)) continue
      asked.current.add(key)
      void keptCard(id, of, plan).catch((e: unknown) => (console.error(e), null)).then((url) => here.current && setAll((a) => ({ ...a, [id]: { of, url } })))
    }
  })
  return Object.fromEntries(wanted.map(({ id, of }) => [id, all[id]?.of === of ? all[id] : (cardOf(id) ?? all[id])])) as Record<string, Shot | undefined>
}

/** A picture, and what stands there until it is taken. */
const Shown = ({ shot, name }: { shot?: Shot; name: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  shot?.url ? <img src={shot.url} alt={name} /> : <span className={shot ? 'nothing' : 'nothing waits'}>{shot && <Icon of="home" size={54} />}</span>
)

export function Editor({ onClose, pick, first }: Props) {
  const me = useMe()
  const [stage, setStage] = useState<Drafting | null>(null)
  const [flat, setFlat] = useState(false)
  const [round, setRound] = useState(0) // how often the graphics had to begin again
  useEffect(() => {
    let losses = 0
    const s = startDrafting(() => { if (!losses++) setRound((n) => n + 1) })
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only now is it known whether there is anything to draw with
    setStage(s)
    setFlat(!s)
    if (process.env.NODE_ENV !== 'production') Object.assign(window, { drafting: s })
    return () => { s?.stop(); setStage(null); if (process.env.NODE_ENV !== 'production') Object.assign(window, { drafting: null }) }
  }, [round])

  const { data: blueprints, load } = useServer<Blueprint[]>('/api/blueprints', 'world')
  const { data: starters } = useServer<Starter[]>('/api/starters')
  const { data: ours, load: refit } = useServer<Record<string, Fit>>('/api/drafts/fits', 'world')
  const fits = pick ? pick.fits : ours
  // a home can be deleted on another computer, and what lay under it here has no use any more
  const swept = useRef(false)
  useEffect(() => { if (blueprints && me && !swept.current) { swept.current = true; void sweepTracings(me.id, blueprints.map((b) => b.id)) } }, [blueprints, me])
  const mine = useMemo(() => (blueprints ?? []).filter((b) => b.who === me?.id).toSorted((a, b) => Number(!!b.home) - Number(!!a.home) || (b.updated ?? 0) - (a.updated ?? 0)), [blueprints, me?.id])
  /** Whoever lives with somebody furnishes that home as well. */
  const host = me?.household && !me.household.mine ? me.household : null
  const [open, setOpen] = useState<string | null>(first ?? null)
  const [wanted, setWanted] = useState<Wanted | null>(null)
  const [busy, setBusy] = useState('')
  const [wrong, setWrong] = useState<string[]>([])
  const [short, setShort] = useState<{ name: string; says: string[] }[]>([]) // what a home lacks that was just brought
  const [asking, setAsking] = useState<Form[]>([]) // homes that were just brought, until it is said whose work they are
  const [models, setModels] = useState<File[]>([]) // 3D models that are to become homes, one after the other
  const [over, setOver] = useState(false) // a file is held over it
  const [sure, setSure] = useState<string | null>(null)
  /** The lab is the same in every home. There is none to change before one has been given it. */
  const lab = useLab()
  const hasLab = opens(useStory()) && !pick
  const pictures = usePictures([
    ...(host ? [{ id: 'shared', of: 'home', plan: async () => HOME.plan }] : []),
    ...mine.map((b) => ({ id: b.id, of: `${b.revision}`, plan: () => call<Draft>('GET', `/api/drafts/${b.id}`).then(planOf) })),
    ...(starters ?? []).map((s) => ({ id: s.id, of: '1', plan: async () => s.plan })),
    ...OPEN.map(([k, s]) => ({ id: `craft:${k}`, of: '1', plan: async () => compile(s.make()) })),
  ], !open)

  const run = async (say: string, work: () => Promise<unknown>) => {
    setBusy(say)
    setWrong([])
    setShort([])
    await work().catch((e: Error) => setWrong([e.message]))
    await Promise.all([load(), refit()])
    setBusy('')
  }
  const bring = (files: Iterable<File>) => run('Reading the plan…', async () => {
    const bad: string[] = []
    const good: Form[] = []
    const all = [...files].filter((f) => !MODEL.test(f.name))
    const shapes = [...files].filter((f) => MODEL.test(f.name))
    if (shapes.length && !stage) bad.push('This browser can’t draw in 3D, so a model can’t become a home here.')
    else setModels((was) => [...was, ...shapes])
    for (const f of all) {
      const read = readHome(await f.text())
      if ('wrong' in read) bad.push(...read.wrong.map((s) => (all.length > 1 ? `${f.name}: ${s}` : s)))
      else good.push(read.form)
    }
    setWrong(bad)
    setAsking((was) => [...was, ...good])
  })
  /** One of them comes in, once it is said whose work it is. */
  const take = (form: Form, credit: Of) => run('Bringing it in…', async () => {
    const b = await call<Brought>('POST', '/api/drafts', { form: { ...form, credit } })
    if (b.missing?.length) setShort([{ name: b.name, says: b.missing }])
    setAsking(([, ...rest]) => rest)
  })
  const start = (what: { from: string; name?: string } | { form: Form; begun: 'new' | 'shared' }) => run('Drawing it…', async () => setOpen((await call<Draft>('POST', '/api/drafts', what)).id))
  const copy = (b: Blueprint) => run('Copying…', () => call('POST', '/api/drafts', { from: b.id, name: `${b.name.slice(0, 50)} copy` }))
  const done = (form?: Form) => { if (form) setAsking((was) => [...was, form]); setModels(([, ...rest]) => rest) }
  const back = () => { setOpen(null); void load(); void refit() }

  // step by step out of it again
  const own = useRef<HTMLDivElement>(null)
  useEffect(() => { if (!open) own.current?.focus({ preventScroll: true }) }, [open])
  const leave = useRef(() => {})
  leave.current = () => (wanted ? setWanted(null) : open || models.length ? undefined : onClose())
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && !e.defaultPrevented && !/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName) && leave.current()
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])

  const state = (b: Blueprint) => (b.home ? (host ? 'Your own house' : 'Home') : b.placed ? 'On another lot' : b.craft ? 'Built in the game' : 'Draft')
  const card = (b: Blueprint) => {
    const fit = fits?.[b.id]
    return (
      <li key={b.id} className="homecard" data-home={b.home || undefined}>
        <button className="shot" aria-label={pick ? `Use ${b.name}` : `Open ${b.name}`} disabled={!!pick && (!!fit?.why || b.barred !== undefined)} onClick={() => (pick ? pick.use(b.id) : setOpen(b.id))}><Shown shot={pictures[b.id]} name="" /><span className="state">{state(b)}</span></button>
        <h3>{b.name}</h3>
        <p>{b.size && `${Math.round(b.size[0])} × ${Math.round(b.size[1])} feet, `}{b.floors === 1 ? 'one floor' : `${b.floors ?? 1} floors`}</p>
        <Credit of={b} />
        {b.barred !== undefined ? <p className="fits no">An admin took it off the street{b.barred && `: ${b.barred.replace(/\.$/, '')}`}. Nobody can live in it.</p>
          : b.ahead ? <p className="fits">Your changes are not on your land yet.</p>
          : b.home ? <p className="fits">{host ? 'It waits for you until you move out.' : 'You live here.'}</p>
          : fit ? <p className={fit.why ? 'fits no' : 'fits'}>{fit.why ? fit.why : `Fits ${pick ? 'this' : 'your'} lot${fit.left ? ', with less of its yard' : ''}.`}</p>
          : b.placed ? <p className="fits">To live in it, make a copy.</p> : null}
        {pick ? <div className="acts"><button disabled={!!fit?.why || b.barred !== undefined} onClick={() => pick.use(b.id)}>Use this one</button></div> : (
          <div className="acts">
            <button onClick={() => setOpen(b.id)}>Open</button>
            {!host && !b.home && b.barred === undefined && fit && !fit.why && <button onClick={() => setWanted({ id: b.id, name: b.name, revision: b.revision!, home: false })}>Make this my home</button>}
            {!host && b.home && b.ahead && <button onClick={() => setWanted({ id: b.id, name: b.name, revision: b.revision!, home: true })}>Put it on my land</button>}
            <button disabled={!!busy} onClick={() => void copy(b)}>Copy</button>
            <button disabled={!!busy} title="Save it as a file, for another server or a friend" onClick={() => void run('Packing it…', () => toFile(b.id))}>Export</button>
            {!b.home && <button disabled={!!busy} onBlur={() => setSure(null)} onClick={() => (sure === b.id ? (setSure(null), void run('Deleting…', async () => { await call('DELETE', `/api/blueprints/${b.id}`); if (me) void dropTracings(me.id, b.id) })) : setSure(b.id))}>{sure === b.id ? 'Really delete?' : 'Delete'}</button>}
          </div>
        )}
      </li>
    )
  }
  const fresh = (id: string, name: string, say: string, go: () => void) => (
    <li key={id} className="homecard small">
      <button className="shot" disabled={!!busy} onClick={go}><Shown shot={pictures[id]} name="" /><b>{name}</b><small>{say}</small></button>
    </li>
  )
  const bringing = (
    <>
      <label className="picker bring"><span><Icon of="box" size={54} /><b>Bring a home</b><small>A .home.json, or a 3D model (.glb) to live in. Drop it here, or pick it</small></span>
        <input type="file" multiple accept="application/json,.json,model/gltf-binary,.glb" disabled={!!busy} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) void bring(f) }} /></label>
      <a href={`${SITE}/docs/bring-a-home`} target="_blank" rel="noreferrer">How do I get one?</a>
    </>
  )
  /** One of ours to build on. The empty lot has no picture, so it goes first and not in the middle of those that do. */
  const blank = ([k, s]: (typeof OPEN)[number]) => fresh(`craft:${k}`, s.name, k === 'empty' ? 'Grass, and you draw the first room' : k === 'cabin' ? 'One floor, one bedroom, and a porch' : 'Two bedrooms, and room for more', () => void start({ form: k === 'empty' ? formOf(compile(s.make())).form : lived(compile(s.make())), begun: 'new' }))
  return (
    <div className="editor" role="dialog" aria-modal="true" aria-label="Editor" ref={own} tabIndex={-1} data-over={over || undefined}
      onDragOver={(e) => { if (open || models.length || !e.dataTransfer.types.includes('Files')) return; e.preventDefault(); setOver(true) }}
      onDragLeave={(e) => e.currentTarget.contains(e.relatedTarget as Node | null) || setOver(false)}
      onDrop={(e) => { if (open || models.length) return; e.preventDefault(); setOver(false); if (e.dataTransfer.files.length) void bring(e.dataTransfer.files) }}>
      {models[0] && stage ? <Outside key={`${models.length} ${models[0].name}`} file={models[0]} stage={stage} onDone={done} onLeave={() => done()} /> : open === 'lab' && stage ? <LabBoard stage={stage} onBack={back} /> : open && stage ? (
        <Workshop key={open} {...{ id: open, stage, host: host?.name ?? null, listed: mine.find((b) => b.id === open)?.revision }} onBack={back} onWant={setWanted} />
      ) : (
        <div className="shelf">
          <header>
            <h1><Sticker of="build" size={52} color="#ffb84d" />{pick ? 'Pick one of your homes' : 'Editor'}</h1>
            <Info about="the Editor">
              <p>Have as many homes as you like, and live in one of them. The others are drafts: nobody else sees them, and whatever you do to them changes nothing outside.</p>
              <p>Your things, your money and your lab stay with you when you change homes. The furniture belongs to its home. The house you leave comes back here, just as it was.</p>
              <p><b>Moving to another server?</b> Export a home here, and bring the file into the Editor there. What you bought in the shop comes along in the file, and is paid for on each server.</p>
            </Info>
            <button className="tall out" onClick={onClose}>{pick ? 'Back to the lot' : 'Done'}</button>
          </header>
          {flat && <p className="toobig" role="alert">This browser can’t draw in 3D, so homes can’t be opened here.</p>}
          <p role="status" className={busy ? 'busy' : 'sr'}>{busy}</p>
          {wrong.length > 0 && <div className="toobig" role="alert">{wrong.map((w) => <p key={w}>{w}</p>)}</div>}
          {asking[0] && me && <Whose key={asking.length} name={asking[0].name} was={asking[0].credit ?? {}} me={me.name} busy={!!busy} onDone={(c) => void take(asking[0], c)} onLeave={() => setAsking(asking.slice(1))} />}
          {short.map((s) => <div key={s.name} className="toobig" role="status"><p><b>{s.name} is here. For the story it still needs a few things,</b> and you can add them when you open it:</p>{s.says.map((w) => <p key={w}>{w}</p>)}</div>)}
          <ul className="homes">
            {host && !pick && (
              <li className="homecard" data-home>
                <button className="shot" aria-label={`Furnish the home of ${host.name}`} onClick={() => setOpen('shared')}><Shown shot={pictures.shared} name="" /><span className="state">Home</span></button>
                <h3>With {host.name}</h3>
                <p>You live here. Everybody who does can furnish it; {host.name} changes the house itself.</p>
                <div className="acts"><button onClick={() => setOpen('shared')}>Furnish</button></div>
              </li>
            )}
            {!blueprints && [0, 1, 2].map((i) => <li key={i} className="homecard"><span className="shot"><Shown name="" /></span><Waiting say="Getting your homes…" rows={1} /></li>)}
            {mine.filter((b) => b.home).map(card)}
            {hasLab && (
              <li className="homecard">
                <button className="shot" aria-label="Open your lab" onClick={() => setOpen('lab')}><LabMap of={lab} /><span className="state">Lab</span></button>
                <h3>Your lab</h3>
                <p>There is one of it, whichever home you live in. Everything in it can be moved.</p>
                <div className="acts"><button onClick={() => setOpen('lab')}>Open</button></div>
              </li>
            )}
            {mine.filter((b) => !b.home).map(card)}
            {pick && <li className="homecard">{bringing}</li>}
          </ul>
          {host && !pick && mine.length > 0 && <p className="hint">You live with {host.name}. To live in one of your own, move out first: that is under <a href="/social/home">Social</a>.</p>}
          {!pick && <>
            <h2>Start another one</h2>
            <ul className="homes less">
              <li className="homecard small">{bringing}</li>
              {OPEN.filter(([k]) => k === 'empty').map(blank)}
              {starters?.map((s) => fresh(s.id, s.name, s.say, () => void start({ from: s.id })))}
              {OPEN.filter(([k]) => k !== 'empty').map(blank)}
              {host && fresh('shared', `A copy of ${host.name}’s house`, 'A draft of your own, to change as you like', () => void start({ form: formOf(HOME.plan).form, begun: 'shared' }))}
            </ul>
          </>}
        </div>
      )}
      {wanted && <Swap {...wanted} now={mine.find((b) => b.home)?.id ?? null} onClose={() => setWanted(null)} />}
    </div>
  )
}

/** Before and after, and one question. */
function Swap({ id, name, revision, home, now, onClose }: Wanted & { now: string | null; onClose: () => void }) {
  const me = useMe()
  const [change, setChange] = useState<Change | null>(null)
  const [wrong, setWrong] = useState('')
  const [busy, setBusy] = useState(false)
  const [shots, setShots] = useState<(string | null)[]>([])
  const own = useRef<HTMLDivElement>(null)
  useEffect(() => own.current?.focus({ preventScroll: true }), [])
  useEffect(() => {
    let over = false
    const urls: string[] = []
    const will = call<Change>('GET', `/api/drafts/${id}/home`)
    will.then((c) => over || setChange(c), (e: Error) => over || setWrong(e.message))
    void (async () => {
      await Promise.all([() => call<Plan>('GET', `/api/blueprints/${now}`), () => will.then((c) => c.plan, () => undefined).then((p) => p ?? call<Draft>('GET', `/api/drafts/${id}`).then(planOf))].map(async (plan, i) => {
        if (over || (!i && !now)) return
        const url = await plan().then(card).catch(() => null)
        if (over) return void (url && URL.revokeObjectURL(url))
        if (url) urls.push(url)
        setShots((s) => { const all = [...s]; all[i] = url; return all })
      }))
    })()
    return () => { over = true; for (const u of urls) URL.revokeObjectURL(u) }
  }, [id, now])
  const all = change ? [...(change.lot ?? []), ...change.was, ...change.will, ...[change.had, change.more].flatMap((l) => l?.flat() ?? [])] : []
  const [x0, z0, x1, z1] = all.length ? [Math.min(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[0])), Math.max(...all.map((p) => p[1]))] : [0, 0, 1, 1]
  // what is missing in it, with the furniture it has
  const here = home && !(me?.household && !me.household.mine)
  const [missing, setMissing] = useState<Lack[]>([])
  const [asks, setAsks] = useState(false)
  /** All that stands in it. The big things have to be paid for before anybody lives with them. */
  const [inside, setInside] = useState<Item[]>([])
  const goods = useGoods(here ? undefined : id)
  const count = async () => {
    const [plan, on] = await Promise.all([call<Draft>('GET', `/api/drafts/${id}`).then(planOf), layoutOn(id, here)])
    const all = lacks(plan, furnished(plan, on?.data))
    setMissing(all)
    setInside(furnished(plan, on?.data))
    return { plan, all }
  }
  const counting = useRef(count)
  counting.current = count
  useEffect(() => { void counting.current().catch((e: Error) => setWrong(e.message)) }, [id])
  const carry = async () => {
    setBusy(true)
    setWrong('')
    try {
      const left = await addMissing(id, (await count()).plan, here)
      setMissing(left)
      if (left.some((l) => l.stops)) setWrong('There was no room for the rest. Make some in the Editor')
      else setAsks(false)
    } catch (e) { setWrong((e as Error).message) }
    setBusy(false)
  }
  const go = async () => {
    setBusy(true)
    setWrong('')
    try {
      // what lies around is told from the front door, and the server has to have all of it before the door moves
      await flush()
      await stayPut(() => call('POST', `/api/drafts/${id}/home`, { revision }))
      rehomed('/', home ? `${name} is as you left it in the Editor` : `You live in ${name} now`)
    } catch (e) {
      setWrong((e as Error).message)
      setBusy(false)
    }
  }
  const picture = (i: number, say: string) => <figure><figcaption>{say}</figcaption><span className="shot"><Shown shot={shots[i] === undefined ? undefined : { of: '', url: shots[i] }} name={say} /></span></figure>
  const others = me?.household && me.household.place > 1
  return (
    <div className="shade" onPointerDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div className="window" data-page="swap" role="dialog" aria-modal="true" aria-label={home ? 'Put it on my land' : 'Make this my home'} tabIndex={-1} ref={own}>
        <header className="bar"><div className="tabs"><h2>{home ? 'Put it on your land' : `Live in ${name}?`}</h2></div></header>
        <section>
          <div className="beforeafter">
            {picture(0, 'Now')}
            {picture(1, 'Then')}
            <figure>
              <figcaption>On your lot</figcaption>
              <span className="shot">{change ? (
                <svg className="swapplan" viewBox={`${x0 - 6} ${z0 - 6} ${x1 - x0 + 12} ${z1 - z0 + 12}`} role="img" aria-label="The outline of both houses on your lot, north up">
                  {change.lot && <polygon className="lot" points={shape(change.lot)} />}
                  {[change.will, ...(change.more ?? [])].map((q, i) => <polygon key={i} className="will" points={shape(q)} />)}
                  {change.was.length > 0 && [change.was, ...(change.had ?? [])].map((q, i) => <polygon key={i} className="was" points={shape(q)} />)}
                </svg>
              ) : !wrong && <Shown name="" />}</span>
            </figure>
          </div>
          <p className="keyto">{!change || change.was.length > 0 ? <><i className="was" />How it stands now </> : 'This is the other lot you picked. The one you leave stays yours. '}<i className="will" />How it will stand</p>
          {change?.why ? (
            <div className="toobig" role="alert"><p><b>{change.why}</b> {change.yard ? 'The house alone would fit: open it and leave the yard out.' : 'Pick a smaller one, or move to a larger lot.'}</p></div>
          ) : (
            <p>{home ? 'The house as it stands now is kept as a version, so you can go back.' : 'The house you leave goes back into the Editor with its furniture, and you can put it back whenever you like.'} Your things, your money and your lab stay as they are.{others && ' Whoever lives with you wakes up in it too.'}</p>
          )}
          {change?.road && !change.why && <p><b>{ON_ROAD}</b></p>}
          {change?.left && !change.why && <p>{leftOut(change.left)}</p>}
          <GoodsBar goods={goods} items={inside} />
          <p role="alert" className="wrong">{wrong}</p>
          {asks ? <Sure all={missing} busy={busy} onFill={() => void carry()} onBack={() => setAsks(false)} onAnyway={() => void go()} /> : <div className="row">
            <button className="primary" disabled={!change || !!change.why || busy || goods.owes(inside).total > 0} onClick={() => (missing.some((l) => l.stops) ? setAsks(true) : void go())}>{busy ? 'Moving walls…' : home ? 'Put it there' : 'Make it my home'}</button>
            <button className="tall" disabled={busy} onClick={onClose}>Not now</button>
          </div>}
        </section>
      </div>
    </div>
  )
}

type Room = { id: string; stage: Drafting; /** Whose home one lives in, if not one's own. */ host: string | null; /** What the list says about how often it was changed. */ listed?: number; onBack: () => void; onWant: (w: Wanted) => void }
/** One home on the board. It has to be here before there is anything to work on. */
function Workshop(props: Room) {
  const { id, onBack } = props
  const shared = id === 'shared'
  const [draft, setDraft] = useState<Draft | null>(shared ? { id, name: `With ${props.host}`, revision: 0, off: [], craft: false, home: true, placed: true, ahead: false, plan: HOME.plan } : null)
  const [wrong, setWrong] = useState('')
  const [said, setSaid] = useState('')
  useEffect(() => {
    if (shared) return
    let over = false
    settle((url) => url === `/api/drafts/${id}`).then((s) => { if (!over) setSaid(s); return call<Draft>('GET', `/api/drafts/${id}`) }).then((d) => over || setDraft(d), (e: Error) => over || setWrong(e.message))
    return () => void (over = true)
  }, [id, shared])
  if (draft) return <Board {...props} first={draft} shared={shared} said={said} />
  return (
    <div className="workshop">
      <div className="easel"><span className="nothing waits" /></div>
      <aside><button onClick={onBack}><Icon of="back" />All homes</button>{wrong ? <p role="alert" className="wrong">{wrong}</p> : <Waiting say="Getting the plans…" />}</aside>
    </div>
  )
}

/** The ones to build on. They start in the one form there is; what was built with the first tools keeps them. */
const OPEN = Object.entries(STARTERS).filter(([k]) => k !== 'home')
const noHouse = (p: Plan) => FLOORS.every((f) => !p.house.zones[f]?.length)

/** look: from outside, and what is to be left out. furnish: with the tools of the house one lives in. walls: everything about the house itself. build: the first tools, for what was built with them. */
type Tab = 'look' | 'furnish' | 'walls' | 'build'
const TABS: Record<Tab, string> = { look: 'Look', furnish: 'Furnish', walls: 'Build', build: 'First tools' }

function Board({ id, stage, host, listed, onBack, onWant, first, shared, said }: Room & { first: Draft; shared: boolean; /** What there is to know about the last time. */ said: string }) {
  const [d, setD] = useState(first)
  const [tab, setTab] = useState<Tab>(shared ? 'furnish' : first.form && noHouse(first.plan) ? 'walls' : 'look') // on an empty lot there is nothing to look at
  const [saving, setSaving] = useState<'saved' | 'saving' | 'wrong'>('saved')
  const [wrong, setWrong] = useState(said)
  const revision = useRef(first.revision)
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const saver = useRef<Saver | null>(null)

  // the home one lives in is furnished for everybody in it, wherever that is done
  const here = shared || (d.home && !host)
  const keeper = useMemo(() => (here ? HERE : layoutsIn(id)), [here, id])
  const store = keeper.use()
  const goods = useGoods(here ? undefined : id)
  const plan = useMemo(() => planOf(d), [d])
  const house = useMemo(() => (shared ? HOME : raise(plan, 'draft.')), [plan, shared])
  const plain = useMemo(() => (shared ? OWN : rulesOf(house)), [house, shared])
  const layout = store.all.find((l) => l.id === store.active)?.data
  const furniture = useMemo(() => plain.furnish(layout ?? EMPTY), [plain, layout])
  const there = FLOORS.filter((f) => house.ZONES.some((q) => q.layer === f))
  const [storey, setStorey] = useState<Floor | null>(null)
  const [floor, setFloor] = useState<Floor>('main')
  const [cut, setCut] = useStored('house:cut', true)
  const [selected, select] = useState<string | null>(null)
  const [made, setMade] = useState(0) // counts the houses that were put on the board
  const furnishing = tab === 'furnish'
  // the lot it stands on, or would, for whoever puts a fence around it. Without any land there is none
  const [land, setLand] = useState<Point[] | null>(null)
  const building = tab === 'walls' && !shared
  const { items, rules, take } = useHatch(here && !building, house, furniture, plain, land)
  const measured = building || (furnishing && here && !shared)
  useEffect(() => {
    if (!measured) return
    let over = false
    call<{ land?: Point[] }>('GET', `/api/drafts/${id}/home`).then((c) => over || setLand(c.land ?? null), () => {})
    return () => void (over = true)
  }, [measured, id])
  const latest = useRef({ items, selected, furnishing })
  latest.current = { items, selected, furnishing }

  // ---------- saving ----------
  const again = async () => {
    const now = await call<Draft>('GET', `/api/drafts/${id}`)
    revision.current = now.revision
    setD(now)
    return now
  }
  /** Its walls, with every step since it was opened, and what of them is not on the server yet. */
  const book = useRef<Book | null>(tab === 'walls' && first.form ? { now: { ...first.form, name: first.name }, past: [], future: [], revision: first.revision } : null)
  const unsaved = useRef<Form | null>(null)
  const later = useRef(0)
  const [reread, setReread] = useState(0)
  const saveWalls = () => {
    clearTimeout(later.current)
    const f = unsaved.current
    unsaved.current = null
    if (f) void save({ form: f, ...(d.off.length > 0 && { off: d.off, plan: bare(form(f).plan, d.off) }) })
  }
  const saving_ = useRef(saveWalls)
  const away = useRef(false)
  saving_.current = saveWalls
  useEffect(() => {
    const leaving = () => saving_.current()
    // the browser finishes what is small enough, also when the page is gone
    const closing = () => { away.current = true; leaving(); void queue.current.then(() => (away.current = false)) }
    addEventListener('pagehide', closing)
    return () => { removeEventListener('pagehide', closing); leaving() }
  }, [])
  const save = (change: { name?: string; off?: Off[]; plan?: Plan; form?: Form }) => {
    setSaving('saving')
    setWrong('')
    const url = `/api/drafts/${id}`
    hold(url, revision.current, change)
    return (queue.current = queue.current.then(async () => {
      try {
        revision.current = (await call<{ revision: number }>('PUT', url, { revision: revision.current, ...change }, away.current && JSON.stringify(change).length < 60_000 ? { keepalive: true } : undefined)).revision
        release(url, change, revision.current)
        if (change.form && book.current) book.current.revision = revision.current
        if (d.home) { const { ahead } = await call<Draft>('GET', `/api/drafts/${id}`); setD((o) => ({ ...o, ahead })) }
        setSaving(unsaved.current ? 'saving' : 'saved')
      } catch (e) {
        release(url, change)
        setWrong((e as Error).message)
        setSaving('wrong')
        // nobody's work is thrown away because the line was bad: it goes along with the next step
        if (change.form && (e as { status?: number }).status !== 409) return void (unsaved.current ??= change.form)
        await again().then((now) => { if (tab === 'walls') { unsaved.current = null; book.current = reading(now); setReread((n) => n + 1) } }, () => {})
      }
    }))
  }
  /** Until everything is on the server. */
  const settled = async () => {
    if (tab === 'build' && saver.current) revision.current = await saver.current.flush()
    saveWalls()
    await queue.current
  }
  // somebody works on it in another window
  useEffect(() => {
    if (shared || tab === 'build' || tab === 'walls' || saving === 'saving' || !listed || listed <= revision.current) return
    void again().catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listed, saving])

  // ---------- the board ----------
  const host_ = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const out = stage.into(host_.current!)
    return () => { out(); stage.close() }
  }, [stage])
  useLayoutEffect(() => {
    if (tab === 'build' || tab === 'walls') stage.show({ building: true, near: false })
    else stage.show(furnishing ? { building: false, near: true, floor, cut } : { building: false, near: false, floor: storey, cut: true })
  }, [stage, tab, furnishing, floor, cut, storey])
  useEffect(() => {
    if ((tab === 'build' || tab === 'walls') && latest.current && stage.model()) return // the tools put up what they build by themselves
    let over = false
    stage.open(plan, latest.current.items, latest.current.furnishing).then((is) => !over && is && setMade((n) => n + 1), (e: Error) => over || setWrong(e.message))
    return () => void (over = true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, plan])
  useEffect(() => { if (made && tab !== 'build' && tab !== 'walls') stage.furnish(items, furnishing) }, [stage, made, items, furnishing, tab])
  useEffect(() => {
    const it = furnishing ? items.find((i) => i.key === selected) : undefined
    stage.mark(it ?? null, !!it && !!rules.problem(it, items))
  }, [stage, made, items, furnishing, selected, rules])
  const change = async (item: Item) => { if (take(item)) return; if (store.active || (await keeper.make(false))) keeper.edit((l) => carried(items.find((i) => i.key === item.key), item, items).filter((i) => i.key !== HATCH).reduce((o, i) => rules.put(o, i), l)) }
  const changing = useRef(change)
  changing.current = change
  useEffect(() => {
    const model = stage.model()
    if (!furnishing || !made || !model) return
    return arrange(stage.bench, model, { items: () => latest.current.items, selected: () => latest.current.selected, select, put: (i) => void changing.current(i), rules, house })
  }, [stage, furnishing, made, rules, house])
  const tools = useMemo(() => {
    const w = workbench(() => stage.bench, () => stage.site)
    return { craft: w.craft, crafted: (now: Parameters<typeof w.crafted>[0]) => { if (now.floor) stage.show({ floor: now.floor }); w.crafted(now) } }
  }, [stage])
  const handle = useRef(tools)
  handle.current = tools

  // ---------- around it ----------
  const go = async (to: Tab) => {
    if (to === tab) return
    select(null)
    await settled()
    if (tab === 'build') await again().catch((e: Error) => setWrong(e.message))
    if (tab === 'walls' && unsaved.current) return // it says what is wrong, and one can try once more
    if (tab === 'walls') {
      const now = await again().catch((e: Error) => (setWrong(e.message), null))
      // the house is finished before the drawing of it goes, so that nobody sees the one before
      if (now) { const next = planOf(now); await stage.open(next, rulesOf(raise(next, 'draft.')).furnish(layout ?? EMPTY), to === 'furnish') }
    }
    if (to === 'walls' && book.current?.revision !== revision.current) book.current = reading(d)
    setSeen(null)
    setTab(to)
  }
  const reading = (now: Draft): Book => ({ now: { ...(now.form ?? formOf(now.plan).form), name: now.name }, past: [], future: [], revision: now.revision })
  const leave = async () => { await settled(); if (!unsaved.current) onBack() }
  const leaving = useRef(leave)
  leaving.current = leave
  useEffect(() => {
    // in the other two it lets go of the tool or of the piece
    if (tab !== 'look') return
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName) || document.querySelector('.editor .shade')) return
      e.preventDefault()
      void leaving.current()
    }
    addEventListener('keydown', key, true)
    return () => removeEventListener('keydown', key, true)
  }, [tab])
  const want = async () => { await settled(); onWant({ id, name: d.name, revision: revision.current, home: d.home }) }
  const parts = d.craft ? [] : has(d.plan)
  const toggle = (what: Off, on: boolean) => {
    const off = on ? d.off.filter((o) => o !== what) : [...d.off, what]
    setD({ ...d, off })
    void save({ off, ...(off.length && { plan: bare(d.plan, off) }) })
  }
  const [bareModel, setBareModel] = useState(false)
  const unmodel = async () => {
    setBareModel(false)
    try {
      await settled()
      await call('POST', `/api/drafts/${id}/versions`)
      const { model: _, ...form } = d.form!
      await save({ form, ...(d.off.length > 0 && { off: d.off, plan: bare(planFrom(form).plan, d.off) }) })
      await again()
    } catch (e) { setWrong((e as Error).message) }
  }
  // while the walls change only they know of a new door, and with the old tools of the furniture as well
  const [seen, setSeen] = useState<Plan | null>(null)
  const missing = useMemo(() => (!store.known ? [] : seen ? lacks(seen, furnished(seen, layout)) : lacks(plan, items)), [store.known, seen, plan, layout, items])
  /** What to put down as soon as the furniture is there: one thing, or all that is missing. */
  const [wish, setWish] = useState<Lack | 'all' | null>(null)
  const grant = async (what: Lack | 'all') => {
    setSeen(null)
    if (what !== 'all' && !what.add) return go(d.craft ? 'build' : 'walls')
    if (tab !== 'furnish') await go('furnish')
    setWish(what)
  }
  const granting = useRef(async (_: Lack | 'all') => {})
  granting.current = async (what) => {
    setWish(null)
    if (what === 'all') {
      const { added } = fill(house, items)
      if (added.length && (store.active || (await keeper.make(false)))) keeper.edit((l) => added.reduce((o, i) => rules.put(o, i), l))
      return
    }
    // where it would go by itself, or in the middle of the view, for whoever has another idea
    const some = placing(house, items, what.add!)
    if (!some.length) some.push(rules.create(CATALOGUE.find((m) => m.name === what.add)!, floor, ...stage.middle()))
    if (store.active || (await keeper.make(false))) keeper.edit((l) => some.reduce((o, i) => rules.put(o, i), l))
    setFloor(some.at(-1)!.layer)
    select(some.at(-1)!.key)
  }
  useEffect(() => { if (wish && tab === 'furnish') void granting.current(wish) }, [wish, tab, house])
  const blank = noHouse(seen ?? plan)
  const wrongs = useMemo(() => (d.form ? form(d.form).problems : []), [d.form])
  const stays = useMemo(() => (d.form ? leftOver(d.form) : []), [d.form])
  const can: Tab[] = shared ? ['furnish'] : ['look', ...(!d.craft || here || store.all.length ? ['furnish' as const] : []), 'walls', ...(d.craft ? ['build' as const] : [])]
  const head: ReactNode = (
    <>
      <button className="backto" onClick={() => void leave()}><Icon of="back" />All homes</button>
      {shared || tab === 'build' || tab === 'walls' ? <h1>{d.name}</h1> : <input key={d.name} type="text" className="called" aria-label="Name of this home" defaultValue={d.name} maxLength={60} onBlur={(e) => { const name = e.target.value.trim(); if (name && name !== d.name) { setD({ ...d, name }); void save({ name }) } }} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />}
      {!shared && <p role="status" className="saved">{wrong ? <span className="wrong">{wrong}</span> : saving === 'saving' ? 'Saving…' : d.home ? (host ? 'Your own house. Nobody lives in it now.' : d.ahead ? 'Saved. Your changes are not on your land yet.' : 'You live here.') : 'Saved. A draft that nobody else sees.'}</p>}
      {can.length > 1 && <div className="choice tabbed" role="group" aria-label="What to do">{can.map((t) => <button key={t} aria-pressed={t === tab} onClick={() => void go(t)}>{TABS[t]}{t === 'furnish' && !blank && missing.length > 0 && <small className="short-of" data-stops={missing[0].stops || undefined} aria-label={`, ${countOf(missing)} missing`}>{countOf(missing)}</small>}</button>)}</div>}
    </>
  )
  return (
    <div className="workshop">
      <div className="easel" ref={host_} data-point>
        {!made && <span className="nothing waits" role="status"><span className="sr">Putting it on the board…</span></span>}
        <Missing all={blank ? [] : missing} onAdd={(l) => void grant(l)} onFill={() => void grant('all')} />
        <div className="zoom">
          <button aria-label="Zoom in" onClick={() => stage.zoom(0.75)}>+</button>
          <button aria-label="Zoom out" onClick={() => stage.zoom(1.33)}>−</button>
          <button aria-label="Turn it" onClick={() => stage.turn(45, 0)}><Icon of="turn" /></button>
          <button onClick={() => stage.fit(tab === 'walls' && book.current ? form(book.current.now).plan : undefined)}>All of it</button>
        </div>
      </div>
      {tab === 'build' ? <CraftPanel id={id} stack={handle} head={head} saver={saver} onSaving={(s) => { if (s === 'saved') void call<Draft>('GET', `/api/drafts/${id}`).then((now) => setSeen(planOf(now)), () => {}); if (d.home && s === 'saved') setD((o) => ({ ...o, ahead: true })) }} /> : tab === 'walls' && book.current ? (
        <Walls key={reread} {...{ id, stage, head }} lot={land} rearranged={!!layout && changes(layout) > 0} book={book.current} items={(h) => rulesOf(h).furnish(layout ?? EMPTY)} onChange={(f) => { setSeen(bare(form(f).plan, d.off)); unsaved.current = f; setSaving('saving'); clearTimeout(later.current); later.current = window.setTimeout(() => saving_.current(), 700) }} />
      ) : (
        <aside>
          {head}
          {tab === 'look' && (
            <>
              {there.length > 0 && <>
                <h2>Look inside</h2>
                <div className="choice" role="group" aria-label="How much of it to show">
                  <button aria-pressed={!storey} onClick={() => setStorey(null)}>Outside</button>
                  {there.toReversed().map((f) => <button key={f} aria-pressed={storey === f} onClick={() => setStorey(f)}>{NAMES[f]}</button>)}
                </div>
              </>}
              {parts.length > 0 && <>
                <h2>What stands outside</h2>
                {parts.filter((p) => p === 'yard' || !d.off.includes('yard')).map((p) => <label key={p}><input type="checkbox" checked={!d.off.includes(p)} onChange={(e) => toggle(p, e.target.checked)} />{OFF[p]}</label>)}
              </>}
              {d.form?.model && <>
                <h2>The model around it</h2>
                <p>It is all one sees from outside. {bareModel ? 'Without it, the house stands there as the rooms are drawn. A version is kept, so you can go back.' : 'Neighbors see it once an admin of this world had a look at it.'}</p>
                <button onBlur={() => setBareModel(false)} onClick={() => (bareModel ? void unmodel() : setBareModel(true))}>{bareModel ? 'Really take it off?' : 'Take it off'}</button>
              </>}
              {wrongs.length > 0 && <div className="toobig" role="alert"><p><b>To put right before anybody can live in it:</b></p>{wrongs.map((w) => <p key={w.at + w.say}>{w.at}: {w.say}</p>)}</div>}
              {stays.length > 0 && <p className="hint"><b>Stays as it was drawn,</b> until it is replaced: {stays.map((l) => l.what + (l.many > 1 ? ` (${l.many})` : '')).join(', ')}.</p>}
              {!d.home && !d.placed && (host ? <p className="hint">You live with {host}. To live in this one, move out first.</p> : blank ? <p className="hint">There is no house here yet. Draw one under Build.</p> : <button className="primary wide" disabled={wrongs.length > 0} onClick={() => void want()}>Make this my home</button>)}
              {!d.home && d.placed && <p className="hint">It stands on another lot. To live in it, make a copy.</p>}
              {d.home && d.ahead && !host && <button className="primary wide" disabled={wrongs.length > 0} onClick={() => void want()}>Put it on my land</button>}
              <Versions id={id} revision={revision} settled={settled} onBack={(now) => { revision.current = now.revision; setD(now) }} say={setWrong} />
              <h2>Take it along</h2>
              <p>One file with the house and all its furniture. Bring it into the Editor on another server, keep it, or give it to a friend. {d.home && 'It says nothing about where you live, but everything about what it looks like inside.'}</p>
              <button onClick={() => void settled().then(() => toFile(id)).catch((e: Error) => setWrong(e.message))}>Export</button>
            </>
          )}
          {furnishing && (
            <>
              <GoodsBar goods={goods} items={items} {...(here && { keeper, rules: plain })} />
              <Layouts store={store} keeper={keeper} />
              <Build {...{ store, keeper, rules, house, items, floors: there, floor, setFloor, cut, setCut, selected, select, change, goods }} middle={stage.middle} />
            </>
          )}
        </aside>
      )}
    </div>
  )
}

/** With its 3D model in it, so that one file is all there is to a home. */
async function whole(form: Form): Promise<Form> {
  if (!form.model?.id) return form
  const r = await fetch(`/api/models/${form.model.id}`)
  if (!r.ok) throw new Error('The model of this home can’t be read right now. Try again')
  return { ...form, model: { ...form.model, glb: asText(new Uint8Array(await r.arrayBuffer())) } }
}

/** A home as a file: the way it is drawn, and how it is furnished now. */
async function toFile(id: string, here?: boolean) {
  const [d, on] = await Promise.all([call<Draft>('GET', `/api/drafts/${id}`), layoutOn(id, here)])
  const drawn: Form = { ...(d.form && !d.off.length ? d.form : formOf(planOf(d)).form), name: d.name, ...(on && { furniture: on.data }), credit: d.credit?.by ? d.credit : { ...d.credit, ...(d.by && { by: d.by }), with: d.credit?.with ?? ['Exoverse'] } }
  const form = await whole(drawn)
  keep(new Blob([JSON.stringify(form, null, 1)], { type: 'application/json' }), fileOf(d.name))
}

/** What a home was before, and the way back. */
function Versions({ id, revision, settled, onBack, say }: { id: string; revision: React.RefObject<number>; settled: () => Promise<void>; onBack: (now: Draft) => void; say: (wrong: string) => void }) {
  const { data, load } = useServer<Version[]>(`/api/drafts/${id}/versions`, 'world')
  const [busy, setBusy] = useState(false)
  const [kept, setKept] = useState(false)
  const run = async (work: () => Promise<unknown>) => {
    setBusy(true)
    say('')
    await settled()
    await work().catch((e: Error) => say(e.message))
    await load()
    setBusy(false)
  }
  return (
    <>
      <h2>Versions <Info about="versions"><p>A version is the home with its furniture at one moment. One is kept by itself before you go back to another, and whenever a home comes off your land. The last twenty stay.</p></Info></h2>
      <button disabled={busy} onClick={() => void run(async () => { await call('POST', `/api/drafts/${id}/versions`); setKept(true) })}>Keep this version</button>
      {kept && <p role="status" className="hint">Kept, if anything was new about it.</p>}
      {!data ? <Waiting say="Getting the versions…" rows={1} /> : (
        <ul className="versions">
          {data.map((v) => <li key={v.n}><span><b>{v.note}</b><small>{about(v.at)}</small></span><button disabled={busy} onClick={() => void run(async () => onBack(await call<Draft>('POST', `/api/drafts/${id}/versions/${v.n}`, { revision: revision.current })))}>Go back to it</button></li>)}
        </ul>
      )}
    </>
  )
}
