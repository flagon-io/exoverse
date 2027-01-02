/** The counter of a store on Exo: the thing itself, turning, as large as there is room for, and what it costs. And in one's bag, everything one has bought, to put on and to take off. */
import { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { ALL_ARTICLES, type ArticleId, articleOf, ARTICLES, BAG, inBag, type Use } from '@/rules/things/stock'
import { ALL_BOUGHT, askedOn, backIn, type Bought, BOUTIQUE, boutiqueOf, isHomely, noSale, SLOTS, type Slot, stockOf, type StoreId, STORES } from '@/rules/things/boutiques'
import { ALL_GOODS, GOODS, tellLoad } from '@/rules/things/goods'
import { PLAIN } from '@/rules/people/looks'
import { dayOf } from '@/rules/story/money'
import { SHELF, type Trinket } from '@/rules/things/shop'
import { owned } from '@/rules/story/story'
import { Lump } from '@/ui/hud/Belt'
import { drinkOf, fitted, pictured } from '@/scene/things/articles'
import type { Ride } from '@/rules/things/vehicles'
import { nameOf, unbox } from '@/scene/things/decor'
import { note, resume, useHud } from '@/state/game'
import { rideModel } from '@/game/places/showroom'
import { lookedCloser } from '@/game/work/boutique'
import { useTheme } from '@/engine/base/hooks'
import { me } from '@/state/me'
import { onStage } from '@/scene/earth/land'
import { startPen } from '@/engine/render/pen'
import { play } from '@/engine/sound/noises'
import { buildPerson } from '@/scene/people/person'
import { PALETTE } from '@/engine/paint/solid'
import { clock, deed, useStory } from '@/state/story'
import type { Shot } from '@/state/till'
import { useArticle } from '@/game/hands/treats'
import { creatureOf, IDLE, showpiece, wornOf } from '@/scene/things/wares'

const dollars = (n: number) => `$${n.toLocaleString('en-US')}`
/** What one can have on, or next to oneself, before it is paid for. */
const tries = (id: Bought) => ({ head: 'Try it on', back: 'Try it on', pet: 'See it next to you' } as Partial<Record<Slot, string>>)[BOUTIQUE[id].slot]

/** What one can listen to there. */
const HEARD = ['doorbell', 'choir', 'quack', 'goose', 'bell'] as const
const heard = (id: Bought) => HEARD.find((h) => h === id)

type Shown = { root: T.Object3D; tick: (s: number) => void; dispose: () => void; look: number; far: number; wide: number }
const alone = (id: Bought): Shown => { const p = showpiece(id, 3.4); return { root: p.root, tick: (s) => p.tick(s, IDLE), dispose: p.dispose, look: p.high / 2, far: BOUTIQUE[id].store === 'warranty' ? 9 : 10.6, wide: 1 } }
/** On whoever looks at it, who stands for a while and then runs. */
function onMe(id: Bought): Shown {
  const looks = me()?.looks ?? PLAIN
  const who = buildPerson(PALETTE.light.paper, looks)
  const root = new T.Group().add(who.root)
  let time = 0
  const { slot } = BOUTIQUE[id]
  if (slot !== 'pet') {
    const it = wornOf(id)!
    ;(slot === 'head' ? who.head : who.back).add(it.root)
    return { root, look: 3.2 * (looks.tall / PLAIN.tall), far: 16.5, wide: 1, dispose() { it.dispose(); who.dispose() }, tick(s) {
      time += s
      const k = time % 9
      const [speed, grounded] = [k > 4 && k < 7 ? 12 : 0, k < 7.6 || k > 8.3]
      who.root.position.y = grounded ? 0 : Math.sin(((k - 7.6) / 0.7) * Math.PI) * 0.9
      who.stride(s, speed, grounded)
      it.tick(s, { speed, grounded, vy: 0, turn: Math.sin(time) * 0.6 })
    } }
  }
  const it = creatureOf(id)!
  root.add(it.root)
  who.root.position.x = -1.9
  const at = new T.Vector3(id === 'corner' || id === 'hole' ? 2.4 : 2, 0, id === 'queue' ? -0.6 : 0.4)
  return { root, look: 3, far: 20, wide: 1.7, dispose() { it.dispose(); who.dispose() }, tick(s) {
    time += s
    if (time % 11 > 8.6) who.wave(s); else who.stride(s, 0, true)
    if (id === 'star') { at.set(-1.9 + Math.cos(time * 1.1) * 2.4, 4.4 + Math.sin(time * 1.9) * 0.5, Math.sin(time * 1.1) * 2.4) }
    it.root.position.copy(at)
    it.tick(s, { ...IDLE, speed: id === 'blob' && time % 6 < 2 ? 3 : 0, still: time % 9, to: new T.Vector3(-3.9, 0, -0.4) })
  } }
}
/** Turns by itself until somebody takes hold of it. */
function Stage({ id, on, cheer }: { id: Bought; on: boolean; /** Another number, and it jumps for joy. */ cheer: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const theme = useTheme()
  const wanted = useRef({ id, on, cheer })
  useEffect(() => { wanted.current = { id, on, cheer } }, [id, on, cheer])
  const hold = useRef({ turn: 0.4, x: 0, on: false, rest: 0 })
  useEffect(() => {
    const el = canvas.current!
    let renderer: T.WebGLRenderer
    try {
      renderer = new T.WebGLRenderer({ canvas: el, antialias: false })
    } catch {
      return // the words next to it say enough
    }
    renderer.shadowMap.enabled = true
    const pen = startPen(renderer, { whole: true })
    const scene = new T.Scene()
    scene.background = new T.Color(theme === 'dark' ? '#25223f' : '#cdd6f6')
    const table = new T.Mesh(new T.CylinderGeometry(3, 3.1, 0.3, 56).translate(0, -0.16, 0), new T.MeshLambertMaterial({ color: theme === 'dark' ? '#4b4a86' : '#f1f2ff' }))
    table.receiveShadow = true
    const stage = new T.Group().add(table)
    const sun = new T.DirectionalLight('#fff6e4', Math.PI * 0.75)
    sun.position.set(-7, 13, 10)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.normalBias = 0.04
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 8, bottom: -5 })
    scene.add(new T.HemisphereLight('#ffffff', '#d8c6e6', Math.PI * 0.5), sun, stage)
    const camera = new T.PerspectiveCamera(26, 1, 1, 90)
    let shown: { key: string; is: Shown } | null = null
    let [last, hop, cheered] = [performance.now(), 1, wanted.current.cheer]
    const eye = { look: 1.6, far: 11, wide: 1 }
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    let id_ = requestAnimationFrame(function draw(now) {
      id_ = requestAnimationFrame(draw)
      const seconds = Math.min(0.1, (now - last) / 1000)
      last = now
      const [w, h] = [el.clientWidth, el.clientHeight]
      if (!w || !h) return
      const { id, on, cheer } = wanted.current
      if (shown?.key !== `${id} ${on}`) {
        shown?.is.root.removeFromParent()
        shown?.is.dispose()
        shown = { key: `${id} ${on}`, is: on ? onMe(id) : alone(id) }
        stage.add(shown.is.root)
        hop = 0
        // what is on one's back is seen from there
        if (on) Object.assign(hold.current, { turn: BOUTIQUE[id].slot === 'back' ? 2.5 : 0.4, rest: 1 })
      }
      if (cheer !== cheered) { cheered = cheer; hop = 0 }
      const size = renderer.getSize(new T.Vector2())
      if (size.x !== w || size.y !== h) {
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
      }
      const held = hold.current
      held.rest = held.on ? 0 : held.rest + seconds
      if (!calm && held.rest > 2.5) held.turn += seconds * 0.42
      stage.rotation.y = held.turn + Math.PI
      hop = Math.min(1, hop + seconds * 2.4)
      shown.is.root.position.y = calm ? 0 : Math.sin(hop * Math.PI) * 0.4
      shown.is.tick(seconds)
      const k = calm ? 1 : 1 - Math.exp(-seconds * 8)
      for (const part of ['look', 'far', 'wide'] as const) eye[part] += (shown.is[part] - eye[part]) * k
      const table_ = 0.72 + eye.far * 0.026
      table.scale.set(table_, 1, table_)
      const far = eye.far * Math.max(1, (0.95 * eye.wide) / camera.aspect)
      camera.position.set(0, eye.look + far * 0.17, far)
      camera.lookAt(0, eye.look, 0)
      onStage(() => pen.draw(scene, camera, 0, 80))
    })
    return () => {
      cancelAnimationFrame(id_)
      shown?.is.dispose()
      pen.dispose()
      // not forced to lose its context: the next one, in another theme for instance, draws on the same canvas
      renderer.dispose()
    }
  }, [theme])
  return (
    <canvas
      ref={canvas}
      aria-label={`${BOUTIQUE[id].name}. Drag to turn it`}
      onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), Object.assign(hold.current, { on: true, x: e.clientX }))}
      onPointerMove={(e) => {
        const h = hold.current
        if (!h.on) return
        h.turn += (e.clientX - h.x) * 0.012
        h.x = e.clientX
      }}
      onPointerUp={() => (hold.current.on = false)}
      onPointerCancel={() => (hold.current.on = false)}
    />
  )
}

/** Pictures that have been taken, for as long as the page is open: the things don't change. */
const taken: Record<string, string> = {}
/** Small pictures of things, taken one after the other, so that a page full of them never makes the game wait. */
export function usePictures(ids: Shot[]) {
  const theme = useTheme()
  const [, again] = useState(0)
  const what = ids.join()
  useEffect(() => {
    const left = (what ? (what.split(',') as Shot[]) : []).filter((id) => !taken[`${theme} ${id}`])
    if (!left.length) return
    let renderer: T.WebGLRenderer
    try {
      renderer = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true })
    } catch {
      return
    }
    renderer.setSize(200, 200, false)
    renderer.shadowMap.enabled = true
    const pen = startPen(renderer, { whole: true })
    const scene = new T.Scene()
    scene.background = new T.Color(theme === 'dark' ? '#322f57' : '#e3e8fd')
    const sun = new T.DirectionalLight('#fff6e4', Math.PI * 0.75)
    sun.position.set(-7, 13, 10)
    scene.add(new T.HemisphereLight('#ffffff', '#d8c6e6', Math.PI * 0.5), sun)
    const camera = new T.PerspectiveCamera(26, 1, 1, 60)
    let frame = 0
    const next = () => {
      if (pen.waiting()) return void (frame = requestAnimationFrame(next))
      const id = left.shift()
      if (!id) return
      // what comes from the earth is small, and a good part of it dark
      scene.background = new T.Color(theme !== 'dark' ? '#e3e8fd' : /^[adr]:/.test(id) ? '#6660a6' : '#322f57')
      const [kind, color, glass] = id.split(':')
      const p = kind === 'a' ? pictured(id.slice(2) as ArticleId, 3) : kind === 'd' ? fitted(drinkOf(color, glass as 'mug'), 3) : kind === 'r' ? fitted(rideModel(color as Ride), 3) : showpiece(id as Bought, 3)
      p.root.rotation.y = Math.PI + 0.5
      scene.add(p.root)
      for (let t = 0; t < 3.9; t += 0.06) p.tick(0.06, IDLE)
      camera.position.set(0, p.high / 2 + 1.6, 9.6)
      camera.lookAt(0, p.high / 2, 0)
      let whole = false
      onStage(() => { whole = pen.draw(scene, camera, 0, 60) })
      if (whole) taken[`${theme} ${id}`] = renderer.domElement.toDataURL()
      p.root.removeFromParent()
      p.dispose()
      if (!whole) return left.unshift(id), void (frame = requestAnimationFrame(next)) // its shaders are still on their way
      again((n) => n + 1)
      frame = requestAnimationFrame(next)
    }
    const wait = setTimeout(next, 60)
    return () => {
      clearTimeout(wait)
      cancelAnimationFrame(frame)
      pen.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }, [what, theme])
  return (id: Shot) => taken[`${theme} ${id}`]
}
export const Photo = ({ src }: { src?: string }) => (src ? <img src={src} alt="" draggable={false} /> : <i className="blank" aria-hidden />)
const days = (n: number) => (n === 1 ? 'Back tomorrow' : `Back in ${n} days`)
/** What is on instead of it, of what there is only one place for. */
const instead = (on: Bought[], id: Bought) => (SLOTS[BOUTIQUE[id].slot].many ? undefined : on.find((o) => o !== id && BOUTIQUE[o].slot === BOUTIQUE[id].slot))
export const flick = (id: Bought, on: boolean) => { if (!deed({ do: 'wear', what: id, on })) note('Not now', 'perk') }

export function Boutique({ store }: { store: StoreId }) {
  const s = useStory()
  const { space } = useHud()
  const [now, setNow] = useState(clock)
  useEffect(() => { const t = setInterval(() => setNow(clock()), 15_000); return () => clearInterval(t) }, [])
  const out = stockOf(store, now)
  const all = [...out, ...ALL_BOUGHT.filter((id) => BOUTIQUE[id].store === store && !out.includes(id))]
  const [picked, pick] = useState<Bought>(() => out.find((id) => id === lookedCloser()) ?? out.find((id) => !s.bought.includes(id)) ?? out[0])
  const [on, setOn] = useState(false)
  const [cheer, setCheer] = useState(0)
  const picture = usePictures(all)
  const tray = useRef<HTMLUListElement>(null)
  const till = useRef<HTMLButtonElement>(null)
  const { name, say, use, cost, slot } = boutiqueOf(picked)
  const [why, asked, full] = [noSale(s, picked, now), askedOn(picked, dayOf(now)), boutiqueOf(picked).price ?? 0]
  const [mine, worn, other] = [s.bought.includes(picked), s.on.includes(picked), instead(s.on, picked)]
  const have = owned(s)
  const missing = cost && ALL_GOODS.filter((g) => cost[g] && (have[g] ?? 0) < cost[g]!)
  const choose = (id: Bought) => { pick(id); if (!tries(id)) setOn(false) }
  const buy = () => {
    if (why) return
    if (!deed({ do: 'get', what: picked })) return setNow(clock()), note('It has just gone back into the drawer', 'perk')
    setCheer((n) => n + 1)
    note(`${name}: yours`, 'coin')
  }
  const key = useRef<(e: KeyboardEvent) => void>(() => {})
  key.current = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const step = { ArrowRight: 1, ArrowDown: 1, KeyD: 1, ArrowLeft: -1, ArrowUp: -1, KeyA: -1 }[e.code]
    if (step) {
      e.preventDefault()
      const to = (all.indexOf(picked) + step + all.length) % all.length
      choose(all[to])
      tray.current?.querySelectorAll('button')[to]?.focus()
    } else if (e.code === 'KeyT' && !e.repeat) { const noise = heard(picked); if (noise) play(noise); else if (tries(picked)) setOn(!on) }
  }
  useEffect(() => { const f = (e: KeyboardEvent) => key.current(e); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  const hours = Math.ceil((86_400 - (now % 86_400)) / 3600)
  return (
    <div className="boutique">
      <div className="stage">
        <Stage id={picked} on={on && !!tries(picked)} cheer={cheer} />
        <blockquote>{STORES[store].says}</blockquote>
        {tries(picked) && <button aria-pressed={on} onClick={() => setOn(!on)}><kbd>T</kbd>{on ? 'Just the thing' : tries(picked)}</button>}
        {heard(picked) && <button onClick={() => play(heard(picked)!)}><kbd>T</kbd>Hear it</button>}
      </div>
      <article aria-live="polite">
        <small>{SLOTS[slot].name}</small>
        <h3>{name}</h3>
        <p className="say">{say}</p>
        <p className="use"><b>{mine ? 'It is yours' : 'Once it is yours'}</b>{use}</p>
        {!mine && (cost
          ? <div className="cost">{ALL_GOODS.filter((g) => cost[g]).map((g) => <span key={g} className={missing!.includes(g) ? 'short' : undefined} title={GOODS[g].from}><Lump of={g} />{Math.min(have[g] ?? 0, cost[g]!)}/{cost[g]} {GOODS[g].name.toLowerCase()}</span>)}</div>
          : <p className="price">{asked < full && <s>{dollars(full)}</s>}<b>{dollars(asked)}</b>{asked < full && <em>Today only</em>}</p>)}
        {!mine && <button ref={till} className="primary" disabled={!!why} onClick={buy}>{why === 'gone' ? days(backIn(picked, now)) : why === 'cash' ? `${dollars(asked - s.cash)} short` : why === 'goods' ? 'Bring more of it' : why === 'shut' ? 'Not yet' : cost ? 'Swap it' : 'Buy it'}</button>}
        {!mine && why === 'cash' && <p className="after">A Visitors’ Bureau pays for what is not from here.</p>}
        {!mine && why === 'goods' && <p className="after">{missing!.map((g) => GOODS[g].from).join('. ')}</p>}
        {!mine && !why && other && <p className="after">It takes the place of: {BOUTIQUE[other].name.toLowerCase()}. You keep that.</p>}
        {mine && (isHomely(picked)
          ? <p className="after">{s.things[picked] ? space ? 'It waits in its box, at home. Unpack it out of your bag when you are there.' : 'It is in its box. Unpack it out of your bag, at home.' : 'It stands at home.'}</p>
          : <><button aria-pressed={worn} onClick={() => flick(picked, !worn)}>{worn ? 'It is on. Take it off' : 'Put it on'}</button><p className="after">On and off, later: in your bag.</p></>)}
      </article>
      <ul ref={tray} aria-label={`Out today. New things in ${hours} ${hours === 1 ? 'hour' : 'hours'}`}>
        {all.map((id) => {
          const [there, price] = [out.includes(id), askedOn(id, dayOf(now))]
          const own = s.bought.includes(id)
          return (
            <li key={id} className={there ? undefined : 'later'}>
              <button aria-pressed={id === picked} aria-label={BOUTIQUE[id].name} onClick={(e) => (id === picked && !e.detail ? till.current?.focus() : choose(id))}>
                <Photo src={picture(id)} />
                <small>{own ? 'Yours' : !there ? days(backIn(id, now)) : boutiqueOf(id).cost ? tellLoad(boutiqueOf(id).cost!) : dollars(price)}</small>
                {!own && there && id === out[0] && !boutiqueOf(id).cost && <em>−20%</em>}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** What one has bought out there, in the bag: a click puts it on or takes it off. What is for the home waits here in its box. */
export function Belongings() {
  const s = useStory()
  const { space } = useHud()
  const boxes = (Object.keys(s.things) as (Trinket | Bought)[]).filter((id) => s.things[id as Trinket] && (isHomely(id) || id in SHELF)) as Trinket[]
  // what the shops on the earth have as well, there is a picture of
  const shot = (id: Trinket | Bought): Shot[] => (isHomely(id) ? [id as Bought] : id in ARTICLES ? [`a:${id as ArticleId}`] : [])
  const picture = usePictures(boxes.flatMap(shot))
  const [at, look] = useState<Bought | null>(null)
  if (!boxes.length) return null
  return (
    <section className="gear belongings">
      <header><h2>In boxes, for your home</h2><p role="status">{at ? `${BOUTIQUE[at].use}.` : space ? 'You can unpack them once you are back there.' : 'Click something to unpack it.'}</p></header>
      <ul>
        {boxes.map((id) => <li key={id}><button disabled={!!space} onPointerEnter={() => look(isHomely(id) ? id : null)} onClick={() => (unbox(id), resume())}><Photo src={shot(id).map(picture)[0]} /><span>{nameOf(id)}{s.things[id]! > 1 && ` × ${s.things[id]}`}</span></button></li>)}
      </ul>
    </section>
  )
}

const USES: Record<Use, string> = { eat: 'Eat it', drink: 'Drink it', give: 'Give it away', pet: 'Give it to them', map: 'Unfold it', sober: 'Take one', read: 'Read on', bubbles: 'Blow', confetti: 'Pull it', noise: 'Make a noise', glow: 'Crack it' }
/** What one carries from the shops: a click uses it, back in the game. */
export function Carried() {
  const s = useStory()
  const mine = ALL_ARTICLES.filter((id) => s.bag[id])
  const picture = usePictures(mine.map((id): Shot => `a:${id}`))
  const [at, look] = useState<ArticleId | null>(null)
  if (!mine.length) return null
  return (
    <section className="gear belongings">
      <header><h2>From the shops</h2><p role="status">{at ? `${articleOf(at).say}.` : `${inBag(s)} of ${BAG}. Click something to use it.`}</p></header>
      <div>
        <ul>
          {mine.map((id) => { const a = articleOf(id); return <li key={id}><button onPointerEnter={() => look(id)} onFocus={() => look(id)} onClick={() => useArticle(id)}><Photo src={picture(`a:${id}`)} /><span>{a.name}{s.bag[id]! > 1 && ` × ${s.bag[id]}`}</span><small>{a.kind === 'bag' && USES[a.use]}</small></button></li> })}
        </ul>
      </div>
    </section>
  )
}
