/**
 * The drawing board of the Editor: a house by itself on a piece of grass, to look at and to work on. The pictures of all the others are made without it (scene/homes/cards.ts).
 * There is one of these for as long as the Editor is open, with one renderer, and whatever it made is gone with it.
 */
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { type House, inside, raise } from '@/rules/home/house'
import { FIXED, HALL, LAB, STAGE } from '@/rules/lab/labplan'
import { type Item, original } from '@/rules/home/layout'
import type { Floor, Plan, Point } from '@/rules/home/plan'
import { FLOORS } from '@/rules/home/plan'
import { AFTERNOON } from '@/scene/light/daylight'
import { onStage, still } from '@/scene/earth/land'
import { buildModel, type Model } from '@/scene/homes/model'
import { leadWithFirst } from '@/engine/render/lead'
import { startPen } from '@/engine/render/pen'
import { thinShadow } from '@/engine/render/shade'
import { mix, pen, Solid, WORLD } from '@/engine/paint/solid'
import { fabric, YARD } from '@/engine/paint/tints'
import { paving, walksOn } from '@/scene/homes/walks'
import { wishes } from '@/engine/base/wishes'
import { type Bench, EVERYTHING, floorsOf, HEAD_HIGH, type Site, slice } from './workbench'

const SUN = new T.Vector3(-70, 150, 95).normalize()
const mid = (q: Point[]): Point => [q.reduce((n, p) => n + p[0], 0) / q.length, q.reduce((n, p) => n + p[1], 0) / q.length]
/** The house and every other building of it, for whoever wants to see all of them. */
const allOf = ({ site }: Plan): Point[] => [...site.house, ...(site.more ?? []).flat(), ...site.shed]
const centre = (q: Point[]): Point => { const [xs, zs] = [q.map((p) => p[0]), q.map((p) => p[1])]; return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2] }
type Shown = { house: House; model: Model; yard: Yard }
type Yard = ReturnType<typeof lay>

/** The ground around a house, which its model leaves to whoever knows where it stands. */
function lay(plan: Plan) {
  const { site, house } = plan
  const root = new T.Group()
  const made: { dispose: () => void }[] = []
  const flat = (q: Point[], color: string, order: number, high: number) => {
    const shape = new T.Shape(q.map(([x, z]) => new T.Vector2(x, -z)))
    const g = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2)
    // one over the other as they were painted: only the grass is really there
    const m = still(new T.MeshLambertMaterial({ color, side: T.DoubleSide, depthWrite: !order }))
    const o = new T.Mesh(g, m)
    o.position.y = high
    o.renderOrder = order - 100
    o.receiveShadow = true
    made.push(g, m)
    return o
  }
  const [x, z] = mid(site.house)
  const round = Array.from({ length: 48 }, (_, i): Point => [x + Math.cos((i / 24) * Math.PI) * 1400, z + Math.sin((i / 24) * Math.PI) * 1400])
  const lab = plan.id === LAB.id
  const grass = flat(round, lab ? '#2b3158' : '#a9cf74', 0, -0.12)
  root.add(grass)
  const over = new T.Group()
  if (site.lot) over.add(flat(site.lot, '#c0e67f', 1, -0.08))
  site.grounds?.forEach(([kind, q], i) => over.add(flat(q, YARD[kind], i + 2, -0.08)))
  root.add(over)
  // nothing goes where the lab has to stay clear, so that is to be seen, and so is the landing under the gate
  if (lab) {
    const mark = still(new T.MeshLambertMaterial({ color: '#c9a878', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
    const step = still(new T.MeshLambertMaterial({ color: '#efe3cb' }))
    made.push(mark, step)
    const add = (g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; made.push(g); root.add(o) }
    for (const q of FIXED.slice(1)) add(new T.ShapeGeometry(new T.Shape(q.map(([x, z]) => new T.Vector2(x, -z)))).rotateX(-Math.PI / 2), mark, 0, 0.03, 0)
    const rise = STAGE.y / STAGE.steps
    for (let i = 0; i < STAGE.steps; i++) {
      // as far as the wall, which it stands against
      const edge = Array.from({ length: 72 }, (_, k) => { const [a, r] = [(k / 36) * Math.PI, STAGE.r + i * STAGE.tread]; const p = new T.Vector2(STAGE.x + Math.cos(a) * r, STAGE.z + Math.sin(a) * r); return p.clampLength(0, HALL.r - 0.4).setY(-p.y) })
      add(new T.ExtrudeGeometry(new T.Shape(edge), { depth: rise, bevelEnabled: false }).rotateX(-Math.PI / 2), step, 0, STAGE.y - rise * (i + 1), 0)
    }
  }
  const own = paving()
  const walks = walksOn(own, plan, -40)
  over.add(walks)
  if (site.lot) {
    const line = new T.LineBasicMaterial({ color: '#4c7a2e' })
    const g = new T.BufferGeometry().setFromPoints(site.lot.map(([u, v]) => new T.Vector3(u, 0.1, v)))
    over.add(new T.LineLoop(g, line))
    made.push(line, g)
  }
  return {
    root,
    /** Its walks, unless somebody else draws them. */
    walks,
    /** A cellar is under all of it, so the ground goes down to its floor. deep: how low that is, if it was dug since. */
    open(on: boolean, deep = 0) { over.visible = !on; grass.position.y = on ? Math.min(0, deep, ...house.zones.base.map(([, y]) => y)) - 0.6 : -0.12 },
    dispose() { root.removeFromParent(); for (const m of made) m.dispose(); for (const o of walks.children) (o as T.Mesh).geometry.dispose(); own.dispose() },
  }
}

/** How much of the walls of the lab is left when they are cut: enough to see the gate, which stands higher than all the rest. */
const LAB_HIGH = 11
/** Null where nothing can be drawn. onLost: the graphics card forgot everything, and all of this has to begin again. */
export function startDrafting(onLost: () => void) {
  let renderer: T.WebGLRenderer
  try {
    renderer = new T.WebGLRenderer({ antialias: false, reversedDepthBuffer: true, powerPreference: 'high-performance' })
    leadWithFirst(renderer)
  } catch {
    return null
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const sharp = () => (wishes().sharp ? Math.min(devicePixelRatio, 2) : 1)
  renderer.localClippingEnabled = true
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const canvas = renderer.domElement
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', 'The house. Drag to look around it, or use the arrow keys')
  const [ink, scene, camera] = [startPen(renderer, { whole: true }), new T.Scene(), new T.PerspectiveCamera(30, 1.6, 1, 3000)]
  const { hue, keyColor, keyPower } = AFTERNOON
  scene.background = hue.low.clone()
  scene.fog = new T.Fog(hue.low.clone(), 500, 1300)
  const sun = new T.DirectionalLight(keyColor, Math.PI * keyPower)
  sun.castShadow = true
  // the sticks of a rail are an inch wide, and on a coarse map their shadow is a smear. A phone does without
  const fine = !matchMedia('(pointer: coarse)').matches && renderer.capabilities.maxTextureSize >= 8192 ? 4096 : 2048
  sun.shadow.mapSize.set(fine, fine)
  thinShadow(renderer, sun)
  sun.shadow.bias = -0.0005
  sun.shadow.normalBias = 0.1
  Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 10, far: 700 })
  scene.add(sun, sun.target, new T.HemisphereLight(hue.dome, hue.domeFoot, Math.PI * hue.domePower), new T.AmbientLight(hue.all, Math.PI * hue.allPower))
  const controls = new OrbitControls(camera, canvas)
  controls.screenSpacePanning = false
  controls.mouseButtons = { LEFT: T.MOUSE.ROTATE, MIDDLE: T.MOUSE.PAN, RIGHT: T.MOUSE.PAN }
  controls.touches = { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN }
  controls.autoRotateSpeed = 0.6

  let on: Shown | null = null
  let [gone, asked, frame, before] = [false, 0, 0, 0]
  /** floor: only up to there, or the whole house. building: somebody else says what is shown. */
  let look: { floor: Floor | null; cut: boolean; near: boolean; building: boolean; deep?: number } = { floor: null, cut: true, near: false, building: false }

  const settle = (s: Shown) => {
    const [x, z] = centre(allOf(s.house.plan))
    sun.target.position.set(x, 0, z)
    sun.position.copy(sun.target.position).addScaledVector(SUN, 350)
  }
  /** Whether all of it was ready to be drawn. */
  const paint = () => {
    camera.near = Math.max(0.5, (camera.position.distanceTo(controls.target) - 45) * 0.4)
    camera.updateProjectionMatrix()
    let whole = false
    onStage(() => { whole = ink.draw(scene, camera, 0, 260) })
    if (!whole) draw()
    return whole
  }
  const draw = () => {
    if (gone || !on || !canvas.isConnected) return
    frame ||= requestAnimationFrame((now) => {
      frame = 0
      const turning = controls.autoRotate && !calm.matches && !look.floor && !look.building
      if (turning) controls.update(Math.min(0.05, (now - before) / 1000))
      before = now
      if (!on) return
      paint()
      if (turning) draw()
    })
  }
  controls.addEventListener('change', draw)
  const shadows = () => { renderer.shadowMap.needsUpdate = true; draw() }

  /** Lifts the roof off and cuts the walls, so that one can look into the rooms; the yard is left whole. */
  const cut = () => {
    if (!on || look.building) return
    const { floor } = look
    on.model.show(floor ? { ground: floor !== 'base', ...Object.fromEntries(FLOORS.slice(0, FLOORS.indexOf(floor) + 1).map((k) => [k, true])) } : EVERYTHING)
    on.yard.open(floor === 'base')
    const all = on.house.ZONES.flatMap((q) => q.outline)
    const [xs, zs] = [all.map((p) => p[0]), all.map((p) => p[1])]
    slice(on.model, floor && look.cut ? [
      new T.Plane(new T.Vector3(0, -1, 0), on.house.plan.id === LAB.id ? LAB_HIGH : Math.max(...floorsOf(on.house, floor)) + HEAD_HIGH),
      new T.Plane(new T.Vector3(-1, 0, 0), Math.min(...xs) - 3), new T.Plane(new T.Vector3(1, 0, 0), -Math.max(...xs) - 3), new T.Plane(new T.Vector3(0, 0, -1), Math.min(...zs) - 3), new T.Plane(new T.Vector3(0, 0, 1), -Math.max(...zs) - 3),
    ] : null, true)
    shadows()
  }
  async function build(plan: Plan, items?: Item[], apart = false): Promise<Shown | null> {
    const house = raise(plan, 'draft.')
    const model = await buildModel(house, 'light', {})
    await model.light()
    if (gone) return model.dispose(), null
    model.furnish(items ?? original(plan), apart)
    model.spread(0)
    model.seenFrom(120)
    return { house, model, yard: lay(plan) }
  }
  const clear = (s: Shown | null) => {
    if (!s) return
    s.model.root.removeFromParent()
    s.model.dispose()
    s.yard.dispose()
  }
  const add = (s: Shown) => { scene.add(s.model.root, s.yard.root); settle(s) }

  // ---------- the one on the board ----------
  /** Puts a house on the board in the place of the one that is there. */
  async function open(plan: Plan, items?: Item[], apart = false) {
    const mine = ++asked
    const s = await build(plan, items, apart)
    if (!s) return false
    if (mine !== asked) return clear(s), false
    const first = !on
    clear(on)
    on = s
    s.model.root.visible = s.yard.walks.visible = !hidden
    add(s)
    if (first) fit()
    cut()
    shadows()
    return true
  }
  function close() {
    asked++
    clear(on)
    on = null
    for (const [mesh, lines] of drawings.values()) mesh.dispose(), lines.dispose()
    drawings.clear()
    look = { floor: null, cut: true, near: false, building: false }
  }
  /** Hides the finished house while another drawing of it stands there. */
  let hidden = false
  const hide = (yes: boolean) => { hidden = yes; if (on) on.model.root.visible = on.yard.walks.visible = !yes; shadows() }
  const height = () => { const all = on && look.floor ? floorsOf(on.house, look.floor) : null; return all ? (Math.min(...all) + Math.max(...all)) / 2 + 1 : 5 }
  /** Back to the whole of it. */
  function fit(plan = on?.house.plan, above = false) {
    if (!on || !plan) return
    const house = allOf(plan)
    const [x, z] = centre(house)
    const wide = Math.max(16, ...house.map((p) => Math.hypot(p[0] - x, p[1] - z)))
    controls.target.set(x, height(), z)
    camera.position.copy(controls.target).addScaledVector((above ? new T.Vector3(0, 1, 0.001) : look.floor ? new T.Vector3(0.12, 1.25, 1) : new T.Vector3(0.5, 0.42, 1)).normalize(), (wide * (look.floor ? 2.9 : 3.7) + 24) * Math.max(1, 1.2 / camera.aspect))
    controls.update()
    draw()
  }
  const limits = () => {
    Object.assign(controls, look.near ? { zoomToCursor: true, minDistance: 13, maxDistance: 400, maxPolarAngle: Math.PI * 0.4 } : { zoomToCursor: false, minDistance: 25, maxDistance: 500, maxPolarAngle: Math.PI * 0.46 })
  }
  limits()

  // ---------- what the tools need ----------
  const palette = WORLD.light
  const [paper, black] = [new T.Color(palette.paper), new T.Color(palette.ink)]
  const tone = (k: number) => mix(paper, black, k)
  const [faces, lines] = [still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), still(pen(0.8))]
  const drawings = new Map<string, [T.BufferGeometry, T.BufferGeometry]>()
  const bench: Bench = { renderer, scene, camera, controls, draw }
  const site: Site = {
    lot: () => on && { spot: { x: 0, z: 0, turn: 0 }, high: 0, model: on.model, house: on.house },
    rebuild: (_, plan) => open(plan),
    color: (k, shade) => fabric('light', '', k, (t) => (t === 'screen' ? new T.Color(palette.screen) : t === 'red' ? new T.Color(palette.red) : t === 'leaf' ? new T.Color(palette.leaf) : typeof t === 'number' ? shade(t) : black)),
    thing(name, form) {
      if (!drawings.has(name)) {
        const s = new Solid()
        form(s, tone)
        drawings.set(name, (s.build(faces, lines) as T.Mesh[]).map((m) => m.geometry) as [T.BufferGeometry, T.BufferGeometry])
      }
      const [solid, edges] = drawings.get(name)!
      return new T.Group().add(new T.Mesh(solid, faces), new T.LineSegments(edges, lines))
    },
  }

  const resize = new ResizeObserver(([{ contentRect: r }]) => {
    if (!r.width || !r.height || gone) return
    renderer.setPixelRatio(sharp())
    renderer.setSize(r.width, r.height)
    const shape = camera.aspect
    camera.aspect = r.width / r.height
    camera.updateProjectionMatrix()
    if (Math.abs(shape - camera.aspect) > 0.3) fit()
    draw()
  })
  const halt = () => { controls.autoRotate = false }
  /** Turns the view by so many degrees around the house, and up. */
  const turn = (by: number, up: number) => {
    halt()
    const s = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
    s.theta += (by * Math.PI) / 180
    s.phi = Math.max(0.05, Math.min(controls.maxPolarAngle, s.phi - (up * Math.PI) / 180))
    camera.position.copy(controls.target).add(new T.Vector3().setFromSpherical(s))
    controls.update()
    draw()
  }
  const key = (e: KeyboardEvent) => {
    const by = ({ ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] } as Record<string, [number, number]>)[e.key]
    if (!by || look.building || look.near) return
    e.preventDefault()
    turn(...by)
  }
  const lost = (e: Event) => { e.preventDefault(); onLost() }
  canvas.addEventListener('pointerdown', halt)
  canvas.addEventListener('wheel', halt, { passive: true })
  canvas.addEventListener('keydown', key)
  canvas.addEventListener('webglcontextlost', lost)

  return {
    open, close, fit, hide, turn, bench, site,
    zoom(by: number) {
      halt()
      camera.position.sub(controls.target).multiplyScalar(by).clampLength(controls.minDistance, controls.maxDistance).add(controls.target)
      controls.update()
      draw()
    },
    /** Shows it in there; returns the way to take it out again. */
    into(el: HTMLElement) {
      el.prepend(canvas)
      resize.observe(el)
      controls.autoRotate = true
      return () => { resize.unobserve(el); canvas.remove() }
    },
    show(next: Partial<typeof look>) {
      const was = look
      look = { ...look, ...next }
      if (look.near !== was.near) limits()
      if (was.floor !== look.floor && !look.building) {
        halt()
        if (!was.floor || !look.floor) fit()
        else { const by = height() - controls.target.y; controls.target.y += by; camera.position.y += by; controls.update() }
      }
      if (look.building) { on?.yard.open(look.floor === 'base', look.deep); shadows() }
      cut()
    },
    furnish(items: Item[], apart: boolean) { on?.model.furnish(items, apart); cut() },
    mark(item: Item | null, wrong: boolean) { on?.model.mark(item, wrong); draw() },
    model: () => on?.model ?? null,
    /** The spot in the middle of the view, on the floor that is shown. */
    middle: (): Point => {
      const at = [controls.target.x, controls.target.z] as Point
      return on && inside(on.house.plan.site.house, ...at) ? at : on ? mid(on.house.plan.site.house) : at
    },
    /** For whoever looks after the memory. */
    info: () => ({ ...renderer.info.memory, programs: renderer.info.programs?.length ?? 0 }),
    stop() {
      close()
      gone = true
      cancelAnimationFrame(frame)
      resize.disconnect()
      controls.dispose()
      canvas.removeEventListener('pointerdown', halt)
      canvas.removeEventListener('wheel', halt)
      canvas.removeEventListener('keydown', key)
      canvas.removeEventListener('webglcontextlost', lost)
      faces.dispose()
      lines.dispose()
      sun.dispose()
      ink.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}
export type Drafting = NonNullable<ReturnType<typeof startDrafting>>
