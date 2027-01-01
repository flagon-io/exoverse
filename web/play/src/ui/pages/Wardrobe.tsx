/** What one looks like: a figure on a turntable, and everything there is to choose about it. */
import { type ReactNode, useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { BEARDS, BOTTOMS, BROWS, CLOTHES, CUTS, EARRINGS, EYEWEAR, FIRST, FOOTWEAR, FRAMES, HAIRS, HATS, HEADS, isDress, LASHES, LIPRINGS, LIPS, type Looks, METALS, NARROWEST, NOSES, PLAIN, RESTING, SHADOWS, SKINS, someone, TOPS, WIDEST } from '@/rules/people/looks'
import { useTheme } from '@/engine/base/hooks'
import { Icon, type Picture } from '@/ui/icons'
import { changeMe, useMe } from '@/state/me'
import { onStage } from '@/scene/earth/land'
import { startPen } from '@/engine/render/pen'
import { body, buildPerson, type Person } from '@/scene/people/person'
import { PALETTE } from '@/engine/paint/solid'
import { useWishes, wish } from '@/engine/base/wishes'

/** Turns a little from side to side until someone takes hold of it. */
type Near = 'all' | 'head' | 'face' | 'chest' | 'legs'
/** Where one looks from, for each part of a person: how high, and how far away. */
const VIEWS: Record<Near, [high: number, far: number]> = { all: [3.05, 14.5], head: [5.2, 7], face: [5.15, 4.6], chest: [3.35, 7.4], legs: [1.35, 7] }
/** What else somebody has on: key says when it is something else. */
export type Dress = { key: string; on: (who: Person) => { tick: (seconds: number) => void; dispose: () => void } }
export function Figure({ looks, near, dress, turn }: { looks: Looks; near: Near; dress?: Dress; /** Which way they turn to show it. */ turn?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const theme = useTheme()
  const shown = useRef(looks)
  const wanted = useRef(near)
  const dressed = useRef(dress)
  useEffect(() => { shown.current = looks; wanted.current = near; dressed.current = dress })
  const hold = useRef({ turn: 0.3, to: 0, x: 0, on: false, free: true })
  useEffect(() => { Object.assign(hold.current, { to: turn ?? 0, free: true }) }, [turn])
  useEffect(() => {
    const el = canvas.current!
    let renderer: T.WebGLRenderer
    try {
      renderer = new T.WebGLRenderer({ canvas: el, antialias: false })
    } catch {
      return // the names of things say enough
    }
    renderer.shadowMap.enabled = true
    const pen = startPen(renderer, { whole: true })
    const scene = new T.Scene()
    scene.background = new T.Color(theme === 'dark' ? '#25223f' : '#cdd6f6')
    const stage = new T.Group()
    const table = new T.Mesh(new T.CylinderGeometry(2.5, 2.6, 0.3, 48).translate(0, -0.15, 0), new T.MeshLambertMaterial({ color: theme === 'dark' ? '#4b4a86' : '#f1f2ff' }))
    table.receiveShadow = true
    stage.add(table)
    const sun = new T.DirectionalLight('#fff6e4', Math.PI * 0.75)
    sun.position.set(-7, 13, 10)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.normalBias = 0.04 // or they shade themselves in stripes
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 7, bottom: -3 })
    scene.add(new T.HemisphereLight('#ffffff', '#d8c6e6', Math.PI * 0.5), sun, stage)
    const camera = new T.PerspectiveCamera(26, 1, 1, 60)
    let on: { of: Looks; key?: string; person: Person; more?: ReturnType<Dress['on']> } | null = null
    const began = performance.now()
    let [last, stood] = [began, 0]
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const eye = [...VIEWS[wanted.current]]
    let id = requestAnimationFrame(function draw(now) {
      id = requestAnimationFrame(draw)
      const seconds = Math.max(0, Math.min(0.1, (now - last) / 1000)) // the first picture may be dated before the clock was read
      last = now
      const [w, h] = [el.clientWidth, el.clientHeight]
      if (!w || !h) return
      if (!on || on.of !== shown.current || on.key !== dressed.current?.key) {
        on?.more?.dispose()
        on?.person.root.removeFromParent()
        on?.person.dispose()
        const person = buildPerson(PALETTE.light.paper, shown.current)
        on = { of: shown.current, key: dressed.current?.key, person, more: dressed.current?.on(person) }
        stage.add(on.person.root)
        // it goes on standing as the one before it stood, or its head would jerk at every choice
        on.person.stride(Math.max(0, stood - 1), 0, true)
        for (let i = 0; i < 20; i++) on.person.stride(Math.min(stood, 1) / 20, 0, true)
      }
      const size = renderer.getSize(new T.Vector2())
      if (size.x !== w || size.y !== h) {
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
      }
      if (hold.current.free && !calm) hold.current.turn += (hold.current.to + Math.sin((now - began) / 1900) * 0.65 - hold.current.turn) * (1 - Math.exp(-seconds * 6))
      stage.rotation.y = hold.current.turn + Math.PI
      stood += seconds
      on.more?.tick(seconds)
      on.person.stride(seconds, 0, true) // stays put, whatever is picked: one compares
      const k = calm ? 1 : 1 - Math.exp(-seconds * 7)
      const tall = shown.current.tall / PLAIN.tall
      VIEWS[wanted.current].forEach((v, i) => (eye[i] += (v - eye[i]) * k))
      const far = eye[1] * Math.max(1, 0.6 / camera.aspect)
      camera.position.set(0, eye[0] * tall + far * 0.04, far)
      camera.lookAt(0, eye[0] * tall, 0)
      onStage(() => pen.draw(scene, camera, 0, 60))
    })
    return () => {
      cancelAnimationFrame(id)
      on?.more?.dispose()
      on?.person.dispose()
      pen.dispose()
      renderer.dispose()
    }
  }, [theme])
  return (
    <canvas
      ref={canvas}
      className="figure"
      aria-label="How you look. Drag to turn"
      onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), Object.assign(hold.current, { on: true, free: false, x: e.clientX }))}
      onPointerMove={(e) => {
        const h = hold.current
        if (!h.on) return
        h.turn += (e.clientX - h.x) * 0.012
        h.x = e.clientX
      }}
      onPointerUp={() => (hold.current.on = false)}
    />
  )
}
// ---------- small pictures of what there is to pick ----------
/** One small stage that all the pictures are taken on, one after the other, so that a page full of them never makes the game wait. */
function useFaces(all: { key: string; looks: Looks; near: Near }[]) {
  const [done, setDone] = useState<Record<string, string>>({})
  const theme = useTheme()
  const what = JSON.stringify(all)
  useEffect(() => {
    const list = JSON.parse(what) as typeof all
    let renderer: T.WebGLRenderer
    try {
      renderer = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true })
    } catch {
      return // the names of things say enough
    }
    renderer.setSize(150, 150, false)
    const pen = startPen(renderer, { whole: true })
    const scene = new T.Scene()
    scene.background = new T.Color(theme === 'dark' ? '#322f57' : '#e3e8fd')
    const sun = new T.DirectionalLight('#fff6e4', Math.PI * 0.75)
    sun.position.set(-7, 13, 10)
    scene.add(new T.HemisphereLight('#ffffff', '#d8c6e6', Math.PI * 0.5), sun)
    const camera = new T.PerspectiveCamera(26, 1, 1, 60)
    let id = 0
    const next = () => {
      if (pen.waiting()) return void (id = requestAnimationFrame(next))
      const one = list.shift()
      if (!one) return
      const who = buildPerson(PALETTE.light.paper, one.looks)
      who.root.rotation.y = Math.PI + 0.45
      scene.add(who.root)
      const tall = one.looks.tall / PLAIN.tall
      const [high, far] = VIEWS[one.near]
      camera.position.set(0, high * tall + 0.2, far * (one.near === 'all' ? 1 : 0.92))
      camera.lookAt(0, high * tall, 0)
      let whole = false
      onStage(() => { whole = pen.draw(scene, camera, 0, 60) })
      const url = whole ? renderer.domElement.toDataURL() : ''
      who.root.removeFromParent()
      who.dispose()
      if (!whole) return list.unshift(one), void (id = requestAnimationFrame(next)) // its shaders are still on their way
      setDone((d) => ({ ...d, [one.key]: url }))
      id = requestAnimationFrame(next)
    }
    const wait = setTimeout(next, 90)
    return () => {
      clearTimeout(wait)
      cancelAnimationFrame(id)
      pen.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }, [what, theme])
  return done
}

const Row = ({ name, children }: { name: string; children: ReactNode }) => <div className="wears"><b>{name}</b>{children}</div>
type Page = 'you' | 'hair' | 'glasses' | 'face' | 'makeup' | 'hat' | 'top' | 'legs'
const PAGES: [Page, string, Picture, Near][] = [['you', 'You', 'you', 'all'], ['hair', 'Hair', 'palette', 'head'], ['face', 'Face', 'beard', 'head'], ['makeup', 'Makeup', 'lips', 'face'], ['glasses', 'Extras', 'glasses', 'head'], ['hat', 'Hats', 'hat', 'head'], ['top', 'Top', 'shirt', 'chest'], ['legs', 'Below', 'trousers', 'legs']]
/** Some people to start from. They are always the same. */
const PEOPLE = [FIRST, ...[3, 341, 289, 367, 276, 107, 393].map(someone)]
/** What not everybody has. Whoever starts from somebody else starts without it. */
const NOTHING = { frame: undefined, beardColor: undefined, lashes: undefined, brows: undefined, lips: undefined, shadow: undefined, earrings: undefined, lipring: undefined, metal: undefined, footwear: undefined, head: undefined, nose: undefined, mood: undefined, wide: undefined, belly: undefined, stoop: undefined, shape: undefined, chest: undefined } satisfies Partial<Looks>
/** What is meant where nothing has been picked yet. */
const UNLESS: Partial<Looks> = { lashes: 'none', brows: 'usual', earrings: 'none', lipring: 'none', footwear: 'sneakers' }

/** Who one is, page by page. What leads on stays at the bottom, however much there is to pick from. */
export function Wardrobe({ onDone }: { onDone: () => void }) {
  const [page, setPage] = useState<Page>('you')
  const me = useMe()
  const { metric } = useWishes()
  const [looks, setLooks] = useState<Looks>(me?.looks ?? PLAIN)
  const [name, setName] = useState(me?.name ?? '')
  const [wrong, setWrong] = useState('')
  const now = useRef({ looks, name, /** Whoever takes the first one as it is has picked it as well. */ dirty: !me?.looks })
  now.current.looks = looks
  now.current.name = name
  const put = (change: Partial<Looks>) => {
    now.current.dirty = true
    // the body they have stays theirs, whatever else they change: without this another skin would come with another head
    setLooks({ ...body(looks), ...looks, ...change })
  }
  const send = async () => {
    const { looks, name, dirty } = now.current
    const other = name.trim() && name.trim() !== me?.name ? name.trim() : undefined
    if (!dirty && !other) return true
    now.current.dirty = false
    try {
      wish({ tall: looks.tall })
      await changeMe({ ...(dirty && { looks }), ...(other && { name: other }) })
      setWrong('')
      return true
    } catch (e) {
      now.current.dirty = dirty
      setWrong((e as Error).message)
      return false
    }
  }
  // kept a moment after the last change, and when the page is left
  useEffect(() => {
    if (!now.current.dirty || !me?.looks) return // the first time it counts once they say so
    const t = setTimeout(() => void send(), 700)
    return () => clearTimeout(t)
  })
  const last = useRef(send)
  last.current = send
  useEffect(() => () => void last.current(), [])
  const at = PAGES.findIndex(([p]) => p === page)
  const near = PAGES[at][3]
  const own = body(looks)
  /** What there is to pick on this page, each as it would look on oneself. */
  const picks: [keyof Looks, Record<string, string>][] = page === 'you' ? [] : page === 'hair' ? [['cut', CUTS]] : page === 'glasses' ? [['eyewear', EYEWEAR], ['earrings', EARRINGS], ['lipring', LIPRINGS]] : page === 'makeup' ? [['lashes', LASHES]] : page === 'face' ? [['head', HEADS], ['nose', NOSES], ['mood', RESTING], ['brows', BROWS], ['beard', BEARDS]] : page === 'hat' ? [['hat', HATS]] : page === 'top' ? [['top', TOPS]] : [['bottom', BOTTOMS], ['footwear', FOOTWEAR]]
  const faces = useFaces([
    ...picks.flatMap(([key, all]) => Object.keys(all).map((v) => ({ key: `${key} ${v}`, looks: { ...body(looks), ...looks, ...(page === 'hair' && { hat: 'none' as const }), ...(key === 'bottom' && isDress(looks.top) && { top: 'shirt' as const }), [key]: v } as Looks, near }))),
    ...(page === 'you' ? PEOPLE.map((o, n) => ({ key: `person ${n}`, looks: o, near: 'head' as const })) : []),
  ])
  const tile = (key: string, name: string, on: boolean, pick: () => void) => <button key={key} type="button" aria-pressed={on} onClick={pick}>{faces[key] ? <img src={faces[key]} alt="" /> : <i />}<span>{name}</span></button>
  const tiles = (n = 0) => { const [key, all] = picks[n]; return <div className="tiles" role="group">{Object.entries(all).map(([v, name]) => tile(`${key} ${v}`, name, (looks[key] ?? own[key as keyof typeof own] ?? UNLESS[key]) === v, () => put({ [key]: v } as Partial<Looks>)))}</div> }
  const paint = (key: 'skin' | 'hair' | 'hatColor' | 'topColor' | 'bottomColor' | 'shoes' | 'frame' | 'beardColor' | 'metal' | 'lips' | 'shadow', of: string, all: readonly string[], usual = all[0], none = false) => (
    <div className="paints" role="group" aria-label={of}>
      {none && <button type="button" className="bare" aria-label="None" aria-pressed={!looks[key]} onClick={() => put({ [key]: undefined })} />}
      {all.map((c) => <button key={c} type="button" aria-label={c} aria-pressed={(looks[key] ?? (none ? '' : usual)) === c} style={{ background: c }} onClick={() => put({ [key]: c })} />)}
      <input type="color" aria-label={`Any color: ${of}`} value={looks[key] ?? usual} onChange={(e) => put({ [key]: e.target.value })} />
    </div>
  )
  const inches = Math.round(looks.tall * 12)
  /** Something about the body, from one end to the other. */
  const slide = (key: 'wide' | 'belly' | 'stoop' | 'shape' | 'chest', name: string, [min, max]: [number, number], step: number, ends: [string, string]) => (
    <Row name={name}><label className="slide ends"><small>{ends[0]}</small><input type="range" aria-label={`${name}, from ${ends[0].toLowerCase()} to ${ends[1].toLowerCase()}`} {...{ min, max, step }} value={own[key]} onChange={(e) => put({ [key]: +(+e.target.value).toFixed(2) })} /><small>{ends[1]}</small></label></Row>
  )
  const done = () => void send().then((ok) => ok && onDone())
  return (
    <div className="wardrobe">
      <div className="steps" role="tablist">
        {PAGES.map(([p, text, of]) => <button key={p} type="button" role="tab" aria-selected={page === p} onClick={() => setPage(p)}><Icon of={of} size={28} />{text}</button>)}
      </div>
      <div className="wearing" key={page}>
        {page === 'you' && <>
          <Row name="Username"><input type="text" aria-label="Username" maxLength={24} value={name} onChange={(e) => setName(e.target.value)} onBlur={() => void (me?.looks && send())} /></Row>
          <Row name="Start from somebody"><div className="tiles small">{PEOPLE.map((o, n) => tile(`person ${n}`, '', false, () => put({ ...NOTHING, ...o, ...body(o), tall: looks.tall })))}</div></Row>
          <Row name="Skin">{paint('skin', 'Skin', SKINS)}</Row>
          {slide('wide', 'Build', [NARROWEST, WIDEST], 0.04, ['Slim', 'Broad'])}
          {slide('shape', 'Shape', [-1, 1], 0.1, ['Shoulders', 'Hips'])}
          {slide('chest', 'Chest', [0, 1], 0.1, ['Flat', 'Full'])}
          {slide('belly', 'Belly', [0, 1], 0.05, ['Flat', 'Round'])}
          {slide('stoop', 'Posture', [0, 1], 0.05, ['Upright', 'Bent'])}
          <Row name="Height"><label className="slide"><input type="range" aria-label="Height" min={4.5} max={7} step={1 / 12} value={looks.tall} onChange={(e) => put({ tall: Math.min(7, +(+e.target.value).toFixed(3)) })} /><output>{metric ? `${Math.round(looks.tall * 30.48)} cm` : `${Math.floor(inches / 12)}′${inches % 12}″`}</output></label></Row>
        </>}
        {page === 'hair' && <><Row name="Color">{paint('hair', 'Hair', HAIRS)}</Row><Row name="Cut">{tiles()}</Row></>}
        {page === 'glasses' && <><Row name="Glasses">{tiles()}</Row>{looks.eyewear !== 'none' && looks.eyewear !== 'goggles' && <Row name="Frame">{paint('frame', 'Frame', FRAMES)}</Row>}<Row name="Earrings">{tiles(1)}</Row><Row name="Lip rings">{tiles(2)}</Row>{((looks.earrings ?? 'none') !== 'none' || (looks.lipring ?? 'none') !== 'none') && <Row name="Metal">{paint('metal', 'Metal', METALS)}</Row>}</>}
        {page === 'makeup' && <><Row name="Lashes">{tiles()}</Row><Row name="Lipstick">{paint('lips', 'Lipstick', LIPS, LIPS[0], true)}</Row><Row name="Eye shadow">{paint('shadow', 'Eye shadow', SHADOWS, SHADOWS[0], true)}</Row></>}
        {page === 'face' && <><Row name="Head">{tiles()}</Row><Row name="Nose">{tiles(1)}</Row><Row name="Expression">{tiles(2)}</Row><Row name="Eyebrows">{tiles(3)}</Row><Row name="Beard">{tiles(4)}</Row>{looks.beard !== 'none' && <Row name="Beard color">{paint('beardColor', 'Beard', HAIRS, looks.hair)}{looks.beardColor && looks.beardColor !== looks.hair && <button type="button" onClick={() => put({ beardColor: undefined })}>Same as the hair</button>}</Row>}</>}
        {page === 'hat' && <><Row name="Color">{paint('hatColor', 'Hat, hair tie and goggles', CLOTHES)}</Row><Row name="Hat">{tiles()}</Row></>}
        {page === 'top' && <><Row name="Color">{paint('topColor', 'Top', CLOTHES)}</Row><Row name="Top">{tiles()}</Row></>}
        {page === 'legs' && <>
          {!isDress(looks.top) ? <><Row name="Color">{paint('bottomColor', 'Below', CLOTHES)}</Row><Row name="Below">{tiles()}</Row></> : <p>The dress goes all the way down.</p>}
          <Row name="Shoes">{tiles(1)}</Row>
          <Row name="Shoe color">{paint('shoes', 'Shoes', ['#f4f1e8', ...CLOTHES.slice(0, 13)])}</Row>
        </>}
      </div>
      <Figure looks={looks} near={near} />
      <footer>
        {wrong && <p role="alert" className="wrong">{wrong}</p>}
        <button type="button" onClick={() => { const o = someone(Math.random() * 1e6); put({ ...NOTHING, ...o, ...body(o), tall: looks.tall }) }}><Icon of="turn" />Surprise me</button>
        {at > 0 && <button type="button" onClick={() => setPage(PAGES[at - 1][0])}>Back</button>}
        {at < PAGES.length - 1 && <button type="button" onClick={() => setPage(PAGES[at + 1][0])}>Next: {PAGES[at + 1][1]}</button>}
        <button type="button" className="primary" disabled={!name.trim()} onClick={done}>That’s me</button>
      </footer>
    </div>
  )
}
