/** What the stores on Exo sell, to judge it by. In the page of the film studio: `const g = await import('/goods.ts'); await g.shelf('trim')`, and the shot `goods` for all of it in use. Nothing of it is ever saved. */
import * as T from 'three'
import { ALL_BOUGHT, type Bought, BOUTIQUE, type StoreId } from '@/rules/things/boutiques'
import { GODLY, type Story } from '@/rules/story/story'
import { PLAIN } from '@/rules/people/looks'
import { siteNamed } from '@/rules/space/planets'
import { fair, startPerks } from '@/game/hands/perks'
import { buildPerson } from '@/scene/people/person'
import { buildShip } from '@/scene/vehicles/ship'
import { story } from '@/state/story'
import { creatureOf, IDLE, type Now, showpiece, wornOf } from '@/scene/things/wares'
import { still } from '@/scene/earth/land'
import { place, type Shot, studio, lens } from './stage'

const lights = () => {
  const sun = new T.DirectionalLight('#fff3dc', Math.PI * 0.95)
  sun.position.set(-40, 62, 70)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 16, bottom: -14, near: 1, far: 220 })
  sun.shadow.normalBias = 0.05
  return [sun, new T.HemisphereLight('#dfe2ff', '#a08fb0', Math.PI * 0.55)]
}
type Made = { root: T.Object3D; tick: (s: number) => void; dispose?: () => void }
/** Pictures of something at a few moments. at: seconds. */
export async function shots(all: { name: string; make: () => Made; high: number; far?: number; look?: number; turn?: number; up?: number }[], at: number[], { size = [300, 300], columns = 8 } = {}) {
  const cam = studio(size[0] * 1.5, size[1] * 1.5)
  const sheet = document.getElementById('sheet')!
  sheet.replaceChildren()
  sheet.style.gridTemplateColumns = `repeat(${columns}, 1fr)`
  for (const o of all) {
    const m = o.make()
    const scene = new T.Scene()
    scene.background = new T.Color('#b9c4ee')
    const floor = new T.Mesh(new T.CircleGeometry(60, 32).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#b9c4ee' }))
    floor.receiveShadow = true
    const table = new T.Group().add(m.root)
    table.rotation.y = Math.PI + (o.turn ?? 0.45)
    scene.add(...lights(), floor, table)
    const camera = new T.PerspectiveCamera(26, 1, 0.5, 400)
    camera.position.set(0, (o.look ?? o.high / 2) + o.high * (o.up ?? 0.35), o.high / 2 / Math.tan((13 * Math.PI) / 180) * 1.1)
    camera.lookAt(0, o.look ?? o.high / 2, 0)
    let t = 0
    for (const until of at) {
      for (; t < until; t += 1 / 30) m.tick(1 / 30)
      cam.draw({ scene, camera, dark: 0, reach: 200, tick: () => {} } as Shot, 0, 0)
      const c = Object.assign(document.createElement('canvas'), { width: size[0] * 1.5, height: size[1] * 1.5, title: o.name })
      const p = c.getContext('2d')!
      p.drawImage(cam.canvas, 0, 0)
      p.font = '20px sans-serif'
      p.fillStyle = '#1d1526'
      p.fillText(`${o.name} ${until}`, 10, 26)
      sheet.append(c)
    }
    m.dispose?.()
  }
  cam.renderer.dispose()
  cam.renderer.forceContextLoss()
  return all.length
}
/** One store, or everything, as it lies on the counter. */
export const shelf = (store?: string, at = [0.5, 2.5]) => shots(ALL_BOUGHT.filter((id) => !store || BOUTIQUE[id].store === store).map((id) => ({ name: id, make: () => { const p = showpiece(id); return { ...p, tick: (s: number) => p.tick(s, IDLE) } }, high: 3 })), at)
/** Worn, standing and running. turn: half a circle is from behind. */
export const worn = (ids: Bought[], now: Partial<Now> = {}, at = [0.6, 1.1], turn = 0.45) => shots(ids.map((id) => ({ name: id, high: 9, look: 3.6, turn, make: () => {
  const p = buildPerson('#fffdf5', { ...PLAIN })
  const w = wornOf(id)!
  ;(BOUTIQUE[id].slot === 'head' ? p.head : p.back).add(w.root)
  return { root: p.root, tick(s) { p.stride(s, now.speed ?? 0, now.grounded ?? true); w.tick(s, { ...IDLE, ...now }) } }
} })), at)
export const pets = (ids: Bought[], speed = 0, at = [0.6, 1.4, 5], turn = 0.45) => shots(ids.map((id) => ({ name: id, high: 7.5, look: 2.6, turn, make: () => { const p = creatureOf(id)!; let t = 0; return { root: p.root, tick(s) { t += s; p.tick(s, { ...IDLE, speed, still: speed ? 0 : t, to: new T.Vector3(2, 0, -4) }) } } } })), at, { size: [420, 380], columns: 3 })
export const ships = (sets: Bought[][], power = 0.6, at = [0.5, 2], turn = 2.5) => shots(sets.map((ids) => ({ name: ids.join(' '), high: 22, look: 3.7, turn, make: () => { const s = buildShip(); s.wear(ids); s.root.position.y = 3.7; const g = new T.Group().add(s.root); return { root: g, tick: (n) => s.tick(n, { power, legs: true, on: true }) } } })), at, { size: [600, 440], columns: 2 })

/** The ship by itself from all sides, once for each fuel. up: how high one looks from, sun: how much of it there is. */
export const turnaround = (fuels = [0, 3], turns = [0.5, 1.6, 2.6, Math.PI, 4.2, 5.4], up = 0.7, sun = 1) => shots(fuels.flatMap((fuel) => turns.map((turn) => ({ name: `${fuel}: ${turn.toFixed(1)}`, high: 21, look: 4.4, turn, up, make: () => { const s = buildShip(); s.root.position.y = 3.7; return { root: new T.Group().add(s.root), tick: (n) => s.tick(n, { power: 0.5, legs: true, on: true, fuel, sun }) } } }))), [1.5], { size: [620, 460], columns: 3 })

/** What comes out of the ship with one fuel: just idling, at two moments of a cruise, and with everything open. */
export const burn = (fuel: number) => shots([0, 1, 1.02, 2.9].map((power) => ({ name: `${fuel}: ${power}`, high: 26, look: 3, turn: 2.2, up: 0.4, make: () => { const s = buildShip(); s.root.position.set(0, 3.7, -7); return { root: new T.Group().add(s.root), tick: (n) => s.tick(n, { power, legs: false, on: true, fuel, sun: 1 }) } } })), [1.5], { size: [480, 350], columns: 4 })

/** Somebody who has bought far too much, on a walk. Which of it is on: `window.on = [...]` before the shot is made. */
export function stroll(): Shot {
  const ids = ((window as { on?: Bought[] }).on ?? ['corner', 'weather', 'queue', 'hole', 'blob', 'star', 'pebble', 'scarf', 'teapot', 'bloom', 'orbit', 'shadow', 'echo']) as Bought[]
  Object.assign(story(), { bought: [...ALL_BOUGHT], on: ids })
  fair(false)
  const at = place('dunes')
  const camera = lens(52)
  const p = buildPerson('#fffdf5', { ...PLAIN })
  p.root.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.LineSegments) for (const m of [o.material].flat() as T.Material[]) still(m) })
  at.scene.add(p.root)
  const perks = startPerks(false)
  const me = { x: -60, y: 0, z: 60, vx: 0, vy: 0, vz: 0, facing: 0, grounded: true }
  Object.assign(window, { perks_: perks, me_: me })
  return { scene: at.scene, camera, reach: 160, tick(t, s) {
    for (let left = s; left > 0; left -= 1 / 60) {
      const n = Math.min(left, 1 / 60)
      // a walk, a stop, a jump off something, and on
      const k = t % 12
      const speed = k < 4 ? 7 : k < 7.5 ? 0 : 13
      const way = 0.4 + Math.sin(t * 0.5) * 0.7
      if (speed) me.facing = way
      Object.assign(me, { vx: -Math.sin(way) * speed, vz: -Math.cos(way) * speed })
      me.x += me.vx * n; me.z += me.vz * n
      const floor = at.land.height(me.x, me.z)
      if (k > 9 && k < 9.15 && me.grounded) { me.vy = 22; me.grounded = false }
      const was = { vy: me.vy, grounded: me.grounded }
      if (!me.grounded) { me.vy -= 32 * n; me.y += me.vy * n; if (me.y < floor) Object.assign(me, { y: floor, vy: 0, grounded: true }) } else me.y = floor
      perks.bend(me, was, { jump: k > 9, run: false, jet: false })
      p.root.position.set(me.x, me.y, me.z)
      p.root.rotation.y = me.facing
      p.stride(n, speed, me.grounded)
      const side = (window as { side?: number }).side ?? 2.4
      camera.position.set(me.x + Math.sin(me.facing + side) * 15, me.y + ((window as { up?: number }).up ?? 8), me.z + Math.cos(me.facing + side) * 15)
      camera.lookAt(me.x, me.y + 3, me.z)
      perks.tick(n, { ...me, scene: at.scene, person: p, looks: PLAIN, yaw: me.facing, afoot: true, seen: true, size: 1, eyes: camera.position, gaze: camera.rotation.y, floor: (x, z) => at.land.height(x, z) })
    }
    at.tick(camera, s, [me.x, me.z])
  } }
}

/** The server is not told, and answers nothing. */
function alone() {
  const asked = window.fetch
  window.fetch = (what, how) => (String(what).startsWith('/api') ? new Promise(() => {}) : asked(what, how))
}
/** Out there for real, with the keys and all, and a story of one's own: `await g.out('exo', { on: ['corner'], cash: 9000 })`. */
export async function out(site: string, more: Partial<Story> = {}, /** In the ship, in the air over it. */ wheel = false, /** Or on foot, just there: x, height, z, and which way. */ at?: [number, number, number, number]) {
  alone()
  const [{ voyage }, { startPen }] = await Promise.all([import('@/game/voyage'), import('@/engine/render/pen')])
  Object.assign(story(), GODLY, { bought: [...ALL_BOUGHT] }, more)
  const canvas = Object.assign(document.createElement('canvas'), { tabIndex: 0 })
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:15'
  document.body.append(canvas)
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, reversedDepthBuffer: true, powerPreference: 'high-performance' })
  renderer.setSize(innerWidth, innerHeight, false)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const eyes = new T.PerspectiveCamera(70, innerWidth / innerHeight, 0.3, 60_000)
  const trip = voyage({ renderer, pen: startPen(renderer), eyes, camera: eyes, controls: null, scene: new T.Scene(), draw() {}, light: () => false, coarser() {}, finer() {}, shine() {} } as never, { paper: '#fffdf5', again() {}, onStop() {} })
  trip.start({ space: siteNamed(site)!.on, site, ...(wheel && { wheel }), ...(at && { stood: { me: [at[0], at[1], at[2]], yaw: at[3], pitch: 0, aboard: false, craft: null } }) })
  return trip
}
/** A bare floor at home with everything out of Overdue on it, and somebody who walks up to it. Keys go to `window.decor_`, and `window.eye_` is where one stands. */
export async function home(up: Bought[]) {
  alone()
  const [{ startDecor, unbox }, { startPen }] = await Promise.all([import('@/scene/things/decor'), import('@/engine/render/pen')])
  Object.assign(story(), GODLY, { bought: [...ALL_BOUGHT], things: Object.fromEntries(up.map((id) => [id, 1])), decor: [] })
  const canvas = document.createElement('canvas')
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:15'
  document.body.append(canvas)
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, reversedDepthBuffer: true })
  renderer.setSize(innerWidth, innerHeight, false)
  renderer.shadowMap.enabled = true
  const pen = startPen(renderer)
  const scene = new T.Scene()
  scene.background = new T.Color('#e9dcc4')
  const floor = new T.Mesh(new T.CircleGeometry(60, 32).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#c9a878' }))
  floor.receiveShadow = true
  scene.add(...lights(), floor)
  const eyes = new T.PerspectiveCamera(70, innerWidth / innerHeight, 0.3, 500)
  const eye = { x: 0, y: 5.4, z: 12, yaw: 0, pitch: -0.08, afoot: true }
  const decor = startDecor(scene, { home: () => ({ x: 0, z: 0, turn: 0 }), within: () => true, scene: () => [0, 0], thing: () => new T.Group() } as never, { thump() {}, click() {} } as never, () => {})
  Object.assign(window, { decor_: decor, eye_: eye, unbox_: unbox, story_: story })
  let last = performance.now()
  requestAnimationFrame(function draw(now) {
    requestAnimationFrame(draw)
    const s = Math.min(0.1, (now - last) / 1000)
    last = now
    eyes.position.set(eye.x, eye.y, eye.z)
    eyes.rotation.set(eye.pitch, eye.yaw, 0, 'YXZ')
    decor.tick(eye, s)
    pen.draw(scene, eyes, 0, 80)
  })
}
/** A page of the menus with a story of one's own, which goes nowhere: `await g.page('boutique', 'swap', { cash: 5000 })`, or `'bag'`. */
export async function page(over: 'boutique' | 'bag', store: StoreId | null, more: Partial<Story> = {}) {
  await import('@/app/globals.css')
  const [{ createElement: h }, { createRoot }, { Pause }, { setHud, useHud }] = await Promise.all([import('react'), import('react-dom/client'), import('@/ui/pages/Pause'), import('@/state/game')])
  alone()
  Object.assign(story(), more)
  const Page = () => { const { over } = useHud(); return over && h(Pause, { tab: over, onLeave() {}, again() {} }) }
  document.documentElement.style.cssText += `;--loud:"Game ${(window as { loud?: number }).loud ?? 0}";--font:"Game ${(window as { font?: number }).font ?? 1}"`
  let at = document.getElementById('page')
  if (!at) { at = Object.assign(document.createElement('div'), { id: 'page' }); at.style.cssText = 'position:fixed;inset:0;z-index:20;background:#8a9ad8'; document.body.append(at); createRoot(at).render(h(Page)) }
  setHud({ over, store })
}
