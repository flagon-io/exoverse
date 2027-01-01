import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Sight } from '@/ui/hud/Sight'
import { AmbientLight, DirectionalLight, Fog, HemisphereLight, MOUSE, PCFShadowMap, PerspectiveCamera, Scene, SpotLight, TOUCH, Vector3, WebGLRenderer } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { Blueprint, Where } from '@/rules/base/answers'
import { controls, describe, switchable, toggle, useDevices, works } from '@/rules/home/devices'
import { doorCalled, isDoor, openDoors, swing, watchDoors } from '@/rules/home/doors'
import { bared } from '@/rules/home/dig'
import { DOORS, HOME } from '@/rules/home/house'
import { settled } from '@/rules/home/settle'
import { drives } from '@/rules/things/vehicles'
import { blocks, type Item } from '@/rules/home/layout'
import { DEVICES, LAYERS } from '@/rules/home/plan'
import { type Grid, middle } from '@/rules/earth/tile'
import { onRound, roundOf, vantage } from '@/rules/home/vantage'
import { air, furnishWalk } from '@/rules/play/walk'
import { pcOn, watchPcs } from '@/scene/homes/pc'
import { type Daylight, daylight } from '@/scene/light/daylight'
import { letGo, useHud } from '@/state/game'
import { Said } from '@/ui/hud/Said'
import { lift } from '@/scene/earth/land'
import { useServer, onChanged } from '@/state/live'
import { me as myself, nest } from '@/state/me'
import { cardOf, keepPostcard } from '@/state/postcard'
import { shineIn } from '@/scene/light/lamplight'
import { buildModel, type Model } from '@/scene/homes/model'
import type { Coming } from './Dawn'
import { startRising } from '@/scene/homes/rising'
import { buildNeighborhood, type Neighborhood } from '@/scene/earth/neighborhood'
import { leadWithFirst } from '@/engine/render/lead'
import { startMeter } from '@/engine/render/meter'
import { type Pen, startPen } from '@/engine/render/pen'
import { ask, goOn, type Steps } from '@/engine/render/warm'
import { type Aim, play } from '@/game/play'
import { goOn as goOnTurning, startTurntable, type Turning } from '@/game/turntable'
import { GROUND } from '@/scene/earth/grass'
import { WORLD } from '@/engine/paint/solid'
import { thinShadow } from '@/engine/render/shade'
import { spaceBound } from '@/engine/base/start'
import { onQuality, quality } from '@/engine/render/quality'
import { useWishes, wishes } from '@/engine/base/wishes'

export type Mode = 'look' | 'walk'
type Props = {
  mode: Mode
  trip: number
  /** Something else is shown over it, so there is nothing to draw yet. */
  veiled: boolean
  /** How far one's own street is, for whoever tells them while they wait. */
  coming: { current: Coming }
  /** One's own lot, away from the first house, is there to be looked at. */
  onThere: () => void
  /** Everything that stands in the house, and whether that is how it really is. */
  items: Item[]
  /** Shows the controls of a device. */
  onPick: (id: string) => void
  onStop: () => void
  /** Starts the game over, somewhere else. */
  onTrip: () => void
  onFail: () => void
  /** Somebody looks at the world without being in it, and moves the camera themselves: see game/explore.ts. */
  exploring: boolean
  /** What they need for that, once it is there. */
  onStage: (stage: Stage | null) => void
}
export type Stage = { v: View; hood: Neighborhood; model: Model }
export type View = {
  renderer: WebGLRenderer
  /** Draws the picture, with ink along the edges and shade in the corners. */
  pen: Pen
  camera: PerspectiveCamera
  eyes: PerspectiveCamera
  controls: OrbitControls
  scene: Scene
  /** Headlights, or a flashlight. It hangs there from the beginning, turned off, since every shader is made anew for another number of lights. */
  torch: SpotLight
  draw: () => void
  /** Where the title goes from here, or null where it stays. It begins once the picture for the next time is taken. */
  round: Turning | null
  /** Moves the sun along with someone, in steps; says whether it did. */
  light: (x: number, z: number) => boolean; /** Says how many dots of the picture there are for one of the screen. */ sharpen: (ratio: number) => void; /** Lights everything the way it is at that hour. */ shine: (d: Readonly<Daylight>, cloud?: number) => void
}
const FROM = new Vector3(0.62, 0.72, 1).normalize() // from the street, a little to the right, looking down
/** What is out in the open around the house at a spot, which doesn't hide itself. Heights are over the ground there. */
const clear = (u: number, w: number) => (x: number, y: number, z: number) => air(x, Math.max(0.5, y + lift(u, w) - lift(x, z)), z, undefined, [u, w])
/** Feet of the street that the title waits for, and draws. Its camera looks down on the house and sees no further. The rest comes once that stands. */
const AROUND = 330
const HIGH = 226 // feet from what it shines on to where the sun hangs
const DOT = 230 / 4096 // feet across a dot of the picture of the shadows
const EVERYTHING = Object.fromEntries(LAYERS.map((k) => [k, true]))
/** The house and yard as one model: turning slowly behind the title, or walked through and driven away from. */
export function Stack({ mode, trip, veiled, coming, onThere, items: all, onPick, onStop, onTrip, onFail, exploring, onStage }: Props) {
  const theme = 'light' // the world is painted once; the hour only changes the light on it
  const states = useDevices()
  const open = useSyncExternalStore(watchDoors, openDoors)
  const { data: world } = useServer<{ grid: Grid | null }>('/api/world', 'world')
  const { data: blueprints } = useServer<Blueprint[]>('/api/blueprints', 'world')
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<View>(null)
  const [model, setModel] = useState<Model | null>(null)
  const rising = useRef<ReturnType<typeof startRising> | null>(null)
  const [hood, setHood] = useState<Neighborhood | null>(null)
  const [aim, setAim] = useState<Aim>(null)
  const walking = mode === 'walk'
  /** What stands there. The hatch is no part of the house: it is where it was put, see rules/home/dig.ts. */
  const items = useMemo(() => bared(settled(all, HOME.plan)).filter((i) => !drives(i.kind)), [all]) // cars drive off by themselves
  const latest = useRef({ mode, trip, veiled, theme, model, hood, items, onStop, use, exploring })
  useEffect(() => {
    latest.current = { mode, trip, veiled, theme, model, hood, items, onStop, use, exploring }
  })
  /** The obvious thing to do with something: swing a door, flip a light, or else, in the game, show its controls. */
  function use(pressed: string, show = false) {
    const id = works(pressed)
    if (isDoor(id)) return swing(id)
    const d = DEVICES.find((o) => o.id === id)
    if (!d) return // in someone else's house
    if (switchable(d) && !show) return toggle(id)
    letGo()
    onPick(d.group ?? id)
  }

  /** The menu covers the left of the title screen: what one looks at is in the middle of what is left. */
  function aside({ camera }: View) {
    const { clientWidth: w, clientHeight: h } = host.current!
    const covered = latest.current.mode === 'look' && !latest.current.exploring && w > 760 ? Math.min(450, w / 2) : 0
    if (covered) camera.setViewOffset(w, h, -covered / 2, 0, w, h)
    else camera.clearViewOffset()
  }
  /** Looks at one's own house and yard, from outside. */
  function fit() {
    const v = view.current
    // in Explore the camera is not ours, nor is what turns it. This can come late, since it waits for the streets
    if (!v || latest.current.exploring) return
    // whoever lives somewhere else looks at that, and not at the first house
    const [own, { hood }] = [nest(), latest.current]
    const [x, z] = own && hood ? hood.dwelling(own.at) : middle(HOME.plan.site.house)
    v.controls.target.set(x, 4, z)
    aside(v)
    // it only turns, by itself and by hand (game/turntable.ts): whoever wants to look about has Explore for that
    v.controls.enabled = false
    const across = 158
    const reach = Math.max(across / Math.min(1.35, v.camera.aspect * 1.05), (across * 0.62 + 24) * 0.95)
    const [far, t] = [(reach / 2 / Math.tan((v.camera.fov * Math.PI) / 360)) * 1.08, v.controls.target]
    // in a city there may be neighbors or a tower between the street and the house: then from beside them, or over them
    const free = clear(t.x, t.z)
    const from = vantage([t.x, 4, t.z], [FROM.x, FROM.y, FROM.z], far, free)
    const round = hood && myself()?.home ? roundOf([t.x, 4, t.z], from, far, free) : null
    v.round = round && { at: t.clone(), from, far, way: round, gone: 0, pace: 0, to: 1, held: false }
    const way = round ? onRound(round, from, 0) : from
    v.camera.position.set(t.x + way[0] * far, t.y + way[1] * far, t.z + way[2] * far)
    v.controls.update()
    v.draw()
  }
  // ---------- the renderer, and looking at the model from outside ----------
  useEffect(() => {
    const el = host.current!
    let renderer: WebGLRenderer
    try {
      renderer = new WebGLRenderer({ antialias: false, reversedDepthBuffer: true, alpha: true, powerPreference: 'high-performance' })
    leadWithFirst(renderer)
    } catch {
      return onFail()
    }
    renderer.setPixelRatio(wishes().sharp ? Math.min(devicePixelRatio, 2) : Math.min(devicePixelRatio, 1) * 0.75)
    // little ever moves, so the shadows are only drawn again when something does
    renderer.localClippingEnabled = true
    // asking for them makes the page wait for the graphics card at every new material
    renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production'
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = PCFShadowMap
    renderer.shadowMap.autoUpdate = false
    const pen = startPen(renderer)
    el.append(renderer.domElement)
    const camera = new PerspectiveCamera(26, 1, 8, 6000)
    const eyes = new PerspectiveCamera(58, 1, 0.2, 40_000)
    eyes.rotation.order = 'YXZ'
    const scene = new Scene()
    const sun = new DirectionalLight('#ffffff', 1)
    sun.castShadow = true
    sun.shadow.mapSize.set(4096, 4096)
    thinShadow(renderer, sun)
    Object.assign(sun.shadow.camera, { left: -115, right: 115, top: 115, bottom: -115, near: 20, far: 460 })
    sun.shadow.bias = -0.0005
    let lit = ''
    const from = daylight().key.clone()
    const [across, up] = [new Vector3(), new Vector3()]
    const light = (x: number, z: number) => {
      // it wanders over the sky a hair at a time, or every shadow would crawl
      const turned = from.angleTo(daylight().key) > 0.004
      if (turned) from.copy(daylight().key)
      across.set(0, 1, 0).cross(from).normalize()
      up.copy(from).cross(across).normalize()
      const [u, w] = [x, z].map((n) => Math.round(n / 6) * 6)
      const high = lift(u, w)
      const now = [u, w, Math.round(high * 2)].join()
      if (now === lit && !turned) return false
      lit = now
      sun.target.position.set(u, high, w)
      // moved by whole dots of the shadow picture, or every shadow's edge would shift a little
      for (const way of [across, up]) {
        const at = sun.target.position.dot(way) / DOT
        sun.target.position.addScaledVector(way, (Math.round(at) - at) * DOT)
      }
      sun.position.copy(sun.target.position).addScaledVector(from, HIGH)
      return true
    }
    light(14, 12)
    // each way a wall can face gets a tone of its own, also where the sun never comes
    const sides = ([[1, 0.15, 0, 0.12], [0, 0.15, 1, 0.07], [-1, 0.15, 0, 0.03]] as const).map(([x, y, z, k]) => {
      const l = new DirectionalLight('#ffffff', Math.PI * k)
      l.position.set(x, y, z).multiplyScalar(100)
      return l
    })
    const [dome, all] = [new HemisphereLight(), new AmbientLight()]
    /** A warm sun and a blue sky, or the moon; what the sun doesn't reach takes the color of the sky. */
    const shine = ({ hue, keyColor, keyPower }: Readonly<Daylight>, cloud = 0.2) => {
      const dull = Math.max(0, Math.min(1, (cloud - 0.35) * 1.5))
      sun.color.copy(keyColor)
      sun.intensity = Math.PI * keyPower * (1 - dull * 0.32)
      dome.color.copy(hue.dome)
      dome.groundColor.copy(hue.domeFoot)
      dome.intensity = Math.PI * hue.domePower * (1 + dull * 0.4)
      all.color.copy(hue.all)
      all.intensity = Math.PI * hue.allPower
      for (const l of sides) l.color.copy(hue.side)
    }
    shine(daylight())
    const torch = new SpotLight('#fff3dc', 0, 150, 0.5, 0.12, 0)
    for (const l of [dome, all, sun, ...sides, torch]) l.layers.enable(GROUND)
    scene.add(dome, all, sun, sun.target, ...sides, torch, torch.target)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.maxPolarAngle = Math.PI * 0.46
    controls.screenSpacePanning = false
    controls.minDistance = 25
    controls.maxDistance = 2600
    controls.mouseButtons = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.ROTATE }
    controls.touches = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_ROTATE }
    let frame = 0
    let before = 0
    /** Until when it is drawn again and again. The title is a still picture, but hills and houses take a moment to settle in it. */
    let until = 0
    /** Whether there is a picture of it as it is now. */
    let taken = false
    /** Keeps what is on the screen for the next time: see state/postcard.ts. It has to be asked for right after it was drawn. */
    const take = () => {
      taken = true
      const of = cardOf(myself())
      if (of) renderer.domElement.toBlob((picture) => picture && void keepPostcard(of, picture), 'image/webp', 0.86)
    }
    /** The house, once somebody could turn it: not before its picture is taken, and not behind the curtain. */
    const turnable = () => (latest.current.mode === 'look' && !latest.current.exploring && taken && !latest.current.veiled ? (view.current?.round ?? null) : null)
    const table = startTurntable(renderer.domElement, turnable, () => draw())
    /** Whether what is there was drawn once, so that all of its shaders are asked for. */
    let drawn = false
    const again = () => {
      frame ||= requestAnimationFrame((now) => {
        frame = 0
        const { mode, model, hood } = latest.current
        const turned = turnable()
        table.show(!!turned)
        // the game draws by itself, as soon as there is something to walk into
        if ((mode === 'walk' || latest.current.exploring) && model && hood) return
        const rises = rising.current?.tick(Math.min(0.05, (now - before) / 1000))
        const { round } = view.current ?? {}
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches
        const turns = !!turned && !still
        if (round && turned) {
          goOnTurning(round, Math.min(0.05, (now - before) / 1000), still)
          const way = onRound(round.way, round.from, round.gone)
          controls.target.copy(round.at)
          camera.position.set(way[0], way[1], way[2]).multiplyScalar(round.far).add(round.at)
        }
        const moved = model?.tick(Math.min(0.05, (now - before) / 1000)) || rises
        shineIn(model?.lamplit ?? null, model?.root)
        before = now
        // one looks at the ground and never from under it, whatever hill one drags the view over
        const [t, c] = [controls.target, camera.position]
        if (mode === 'look') {
          const by = lift(t.x, t.z) + 4 - t.y
          t.y += by
          c.y += by
        }
        c.y = Math.max(c.y, lift(c.x, c.z) + Math.max(7, round ? 0 : (hood?.roof(c.x, c.z, 12) ?? 0) + 6))
        camera.lookAt(t)
        hood?.at(controls.target.x, controls.target.z)
        hood?.land(controls.target.x, controls.target.z)
        const far = camera.position.distanceTo(controls.target)
        // the further off, the less there is right in front of it; depth is only as fine as it has to be
        camera.near = Math.max(4, far * 0.22)
        camera.updateProjectionMatrix()
        if (scene.fog instanceof Fog) Object.assign(scene.fog, { near: far + 500, far: far + 2400 })
        if (light(controls.target.x, controls.target.z) || moved) renderer.shadowMap.needsUpdate = true
        // behind the curtain as well, until every shader is there
        const whole = latest.current.veiled && mode === 'look' && !pen.waiting() && drawn ? true : pen.draw(scene, camera, daylight().dark, 260)
        drawn ||= !!hood && !!model
        const { veiled } = latest.current
        if (moved || !whole || veiled) until = now + 1500
        if (now < until) again()
        else if (!taken && mode === 'look' && drawn) { take(); again() }
        else if (turns) again()
      })
    }
    const draw = () => { until = performance.now() + 1500; if (!view.current?.round?.gone) taken = false; again() }
    controls.addEventListener('change', draw)
    /** How sharp the screen or the player wants it. Slow graphics get less than that. */
    let wanted = renderer.getPixelRatio()
    const sharpen = (ratio = wanted) => {
      wanted = ratio
      if (Math.abs(renderer.getPixelRatio() - ratio * quality.ratio) > 1e-3) renderer.setPixelRatio(ratio * quality.ratio)
    }
    sharpen()
    const unquality = onQuality(() => sharpen())
    // The card may forget everything, after sleep or with a new driver. The page keeps no copy of most of it, so it begins again, right where one stood.
    const lost = (e: Event) => {
      e.preventDefault()
      const before = Number(sessionStorage.getItem('house:lost') ?? 0)
      if (Date.now() - before < 60_000) return console.error('The graphics gave up twice in a minute') // or it would go round and round
      sessionStorage.setItem('house:lost', String(Date.now()))
      if (document.hidden) document.addEventListener('visibilitychange', () => location.reload(), { once: true })
      else location.reload()
    }
    renderer.domElement.addEventListener('webglcontextlost', lost)
    const unmeter = new URLSearchParams(location.search).has('perf') ? startMeter(renderer, el) : null
    view.current = { renderer, pen, camera, eyes, controls, scene, torch, round: null, draw, light, sharpen, shine }
    if (process.env.NODE_ENV !== 'production') Object.assign(window, { view: view.current, quality })

    let placed = false
    const resize = new ResizeObserver(([{ contentRect: r }]) => {
      if (!r.width || !r.height) return
      renderer.setSize(r.width, r.height)
      for (const c of [camera, eyes]) {
        c.aspect = r.width / r.height
        c.updateProjectionMatrix()
      }
      if (view.current) aside(view.current)
      if (!placed) {
        placed = true
        fit()
      }
      draw()
    })
    resize.observe(el)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      table.stop()
      controls.dispose()
      pen.dispose()
      renderer.domElement.removeEventListener('webglcontextlost', lost)
      unquality()
      unmeter?.()
      renderer.dispose()
      // at once, and not whenever the browser gets to it
      renderer.forceContextLoss()
      renderer.domElement.remove()
      view.current = null
    }
    // the renderer lives as long as the view; what changes is read from `latest`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // until the house is there, a paper one goes up in its place
  useEffect(() => {
    const v = view.current
    // that belongs to the menu: whoever is out there already doesn't see their house go up
    if (!v || model || latest.current.mode === 'walk' || myself()?.home) return
    const r = (rising.current = startRising(HOME, theme))
    v.scene.add(r.root)
    v.draw()
    return () => {
      rising.current = null
      r.dispose()
    }
  }, [model, theme])

  useEffect(() => {
    let built: Model | null = null
    let gone = false
    void buildModel(HOME, theme, {}).then(
      async (m) => {
        // whoever goes right in finds everything in its place. The title shows the house closed, so there the rest of it comes later
        if (!gone && latest.current.mode === 'walk') {
          await m.moveIn(latest.current.items)
          await m.light()
        } else m.mow(latest.current.items)
        if (gone) return m.dispose()
        built = m
        setModel(m)
      },
      (e: unknown) => {
        console.error(e)
        onFail()
      },
    )
    return () => {
      gone = true
      setModel(null)
      built?.dispose()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const placedAs = JSON.stringify([world?.grid ?? null])
  const lots = JSON.stringify(blueprints?.flatMap((b) => (b.at ? [[b.id, { ...b.at, turn: b.turn }]] : [])) ?? [])
  useEffect(() => {
    if (!world || !blueprints) return
    const [grid] = JSON.parse(placedAs) as [Grid | null]
    const h = buildNeighborhood(theme, grid, () => {
      const v = view.current
      if (!v) return
      v.renderer.shadowMap.needsUpdate = true
      v.draw()
    })
    if (latest.current.mode === 'look' && !latest.current.exploring) h.only(AROUND)
    setHood(h)
    return () => {
      setHood(null)
      h.dispose()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, placedAs, !world || !blueprints])

  // one's own lot comes into view once everything around it stands, or after a while with what there is
  useEffect(() => {
    if (!hood || !model || mode !== 'look') return
    if (!myself()?.home) return
    const own = nest()
    if (own) fit()
    const began = performance.now()
    let asking: Steps | null = null
    let inks = 1
    const t = setInterval(() => {
      const { share, say, safe } = own ? hood.arrival(...hood.scene(own.at), AROUND) : hood.arrival(hood.home().x, hood.home().z, AROUND)
      coming.current = { share, say }
      if (share < 1 && !(safe && performance.now() - began > 12_000)) return
      // every shader of it, also of what only comes by later
      const v = view.current
      if (v && inks) {
        asking ??= ask(v.renderer, v.scene, v.camera)
        inks = goOn(asking, 20) ? v.pen.waiting() : 1
        if (inks && performance.now() - began < 40_000) return
      }
      clearInterval(t)
      fit() // now that it is known where on it the house is
      onThere()
    }, 50)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hood, model, mode])
  // the rest of the street comes while one looks at the title, so that nobody waits for it after Play; at once for whoever is out there
  useEffect(() => {
    if (!hood) return
    if (mode !== 'look' || exploring) return hood.only(Infinity)
    if (veiled) return
    const t = setTimeout(() => { hood.only(Infinity); view.current?.draw() }, 4000)
    return () => clearTimeout(t)
  }, [hood, mode, exploring, veiled])
  useEffect(() => view.current?.draw(), [veiled])

  useEffect(() => (hood ? onChanged('world', () => void hood.asked()) : undefined), [hood])

  // where a house was put or taken away, only that part of the world is drawn again
  const before = useRef<{ hood: Neighborhood | null; lots: string }>({ hood: null, lots: '[]' })
  useEffect(() => {
    const was = before.current
    before.current = { hood, lots }
    if (!hood || was.hood !== hood) return
    type Lots = [string, Where][]
    const [a, b] = [JSON.parse(was.lots), JSON.parse(lots)] as [Lots, Lots]
    const only = (p: Lots, q: Lots) => p.filter((l) => !q.some((o) => JSON.stringify(o) === JSON.stringify(l)))
    const tiles = new Map([...only(a, b), ...only(b, a)].map(([, { e, s }]) => [`${e} ${s}`, { e, s }]))
    for (const { e, s } of tiles.values()) hood.redo(e, s)
  }, [hood, lots])

  useEffect(() => {
    const v = view.current
    if (!v || !model) return
    v.scene.add(model.root)
    model.show(EVERYTHING)
    model.within(walking)
    v.renderer.shadowMap.needsUpdate = true
    v.draw()
    return () => void v.scene.remove(model.root)
  }, [model, walking])

  useEffect(() => {
    const v = view.current
    if (!v) return
    v.shine(daylight())
    const sky = daylight().hue.low.clone()
    v.scene.background = sky
    v.scene.fog = walking ? new Fog(sky, 380, 2700) : new Fog(sky, 1000, 4000)
    if (hood) v.scene.add(hood.root)
    v.renderer.shadowMap.needsUpdate = true
    v.draw()
    return () => {
      v.scene.background = v.scene.fog = null
      if (hood) v.scene.remove(hood.root)
      v.draw()
    }
  }, [hood, walking, theme])

  useEffect(() => {
    const v = view.current
    if (!v || !model) return
    if (walking) model.furnish(items, false)
    else model.mow(items)
    furnishWalk(items.flatMap(blocks))
    v.renderer.shadowMap.needsUpdate = true
    v.draw()
  }, [model, items, walking])
  // behind its walls it is furnished while one looks at the title, so that it is done when somebody goes in
  useEffect(() => {
    if (model && !walking && !veiled) void model.moveIn(items).then(model.light).catch(console.error)
  }, [model, items, walking, veiled])

  const { sharp } = useWishes()
  useEffect(() => {
    const v = view.current
    if (!v) return
    let of = 0
    const set = () => {
      if (of === devicePixelRatio) return
      of = devicePixelRatio
      v.sharpen(sharp ? Math.min(of, 2) : Math.min(of, 1) * 0.75)
      v.renderer.shadowMap.needsUpdate = true
      v.draw()
    }
    set()
    // the window may move to another screen, or somebody zooms
    addEventListener('resize', set)
    return () => removeEventListener('resize', set)
  }, [sharp])

  useEffect(() => {
    if (!walking) fit()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walking])

  useEffect(() => {
    const v = view.current
    if (!v || !model) return
    model.devices(states)
    v.renderer.shadowMap.needsUpdate = true
    v.draw()
  }, [model, states, open])

  useEffect(() => {
    if (!view.current || !model || !hood || !walking) return
    const { paper, ink, main, up } = WORLD[theme]
    const stop = play(view.current, model, hood, { items: latest.current.items, paper, ink, theme, marks: { main, up }, use: (id, show) => latest.current.use(id, show), onAim: setAim, onStop: () => latest.current.onStop(), onTrip })
    // in other colors everything is drawn anew, but the game isn't over
    return () => stop(document.documentElement.isConnected && latest.current.mode === 'walk' && latest.current.trip === trip)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walking, model, hood, theme, trip])

  useEffect(() => {
    model?.shell(mode === 'look')
    for (const m of hood?.models() ?? []) m.shell(mode === 'look')
    view.current?.draw()
  }, [model, hood, mode])
  useEffect(() => {
    if (!view.current || !model || !hood || !exploring) return
    view.current.controls.enabled = true
    onStage({ v: view.current, hood, model })
    return () => {
      onStage(null)
      // whoever moved the camera has put everything back by then
      setTimeout(() => { fit(); if (view.current) view.current.renderer.shadowMap.needsUpdate = true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exploring, model, hood])

  const paging = useHud().over
  const device = DEVICES.find((d) => d.id === (aim?.id && works(aim.id)))
  const door = DOORS.find((d) => d.id === aim?.id) ?? (aim?.id && isDoor(aim.id) ? { id: aim.id, name: doorCalled(aim.id) } : undefined)
  const lit = useSyncExternalStore(watchPcs, () => !!device && pcOn(device.id), () => false)
  const pc = device?.kind === 'computer' && walking
  const readout = !walking ? null : pc ? `${device.name}: ${lit ? 'on' : 'off'}` : device ? describe(device, states[device.id]) : door ? `${door.name}: ${open[door.id] ? 'open' : 'closed'}` : aim?.pet ? (aim.pet === 'dog' ? 'Your dog' : 'Your cat') : aim?.car ? aim.car : (aim?.say ?? null)
  const hint = aim?.hint ? aim.hint : aim?.pet ? 'E to pet' : aim?.car ? 'E to drive' : door || (device && switchable(device)) ? (door || !device || controls(device).length < 2 ? 'E' : 'E, or Q for more') : pc ? `E to turn it ${lit ? 'off' : 'on'}` : device && controls(device).length ? 'Q to set it' : 'Q for details'
  return (
    <div ref={host} className="model" role="img" aria-label="Model of the house and yard" aria-busy={!model || (walking && !hood)}>
      {readout && !paging && <output className="sees">{readout !== hint && <b>{readout}</b>}{hint && <span><Said>{hint}</Said></span>}</output>}
      {walking && <Sight />}
      {world?.grid && !(walking && spaceBound()) && <small className="credit">Map: © OpenStreetMap contributors</small>}
    </div>
  )
}
