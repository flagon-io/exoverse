/** Every scene there is. Each is staged once and can then be drawn at any second of it, one after the other. */
import * as T from 'three'
import { body, type Site, siteNamed } from '@/rules/space/planets'
import { WEEK } from '@/rules/places/thursday'
import { FIRST } from '@/rules/story/story'
import { type Building, type Capital } from '@/rules/earth/capitals'
import { raise } from '@/rules/home/house'
import { original } from '@/rules/home/layout'
import { type HOMES, starter } from '@/rules/home/starters'
import { buildAlien, type Shape } from '@/scene/people/aliens'
import { drawCapitol } from '@/scene/earth/capitols'
import { type Looks } from '@/rules/people/looks'
import { daylight, frameAt, lightAt } from '@/scene/light/daylight'
import { buildGalaxy } from '@/scene/space/galaxy'
import { buildGlobe } from '@/scene/earth/globe'
import { still } from '@/scene/earth/land'
import { drawLandmark } from '@/scene/earth/landmarks'
import { buildModel } from '@/scene/homes/model'
import type { Habit } from '@/scene/people/habits'
import { BOWL, buildPerson, type Mood } from '@/scene/people/person'
import { meshOf, pen } from '@/engine/paint/solid'
import { buildShip } from '@/scene/vehicles/ship'
import { buildSky } from '@/scene/earth/sky'
import { buildHarbor } from '@/game/build/sightseeing'
import { splash, tickWater } from '@/scene/earth/water'
import { hatchIn } from './hatch'
import { stroll } from './goods'
import { hero, wall } from './guns'
import { firsthand } from './firsthand'
import { barShots } from './bars'
import { caperShots } from './capers'
import { launchShots } from './launch'
import { GUS, type Role, TILDA } from '@/scene/people/cast'
import type { Feeling } from '@/rules/people/faces'
import { street } from './street'
import { mark, rows, swatches } from './finishes'
import { earth, JOURNEYS } from './journeys'
import { UNIVERSE_SHOTS } from './universes'
import { dolly, ease, lens, place, type Shot, stars, type V } from './stage'

/** In a suit, as one wears it out there. */
function explorer() {
  const p = buildPerson('#fffdf5')
  const bowl = new T.Mesh(new T.SphereGeometry(BOWL, 24, 16), new T.MeshBasicMaterial({ color: '#bfefff', transparent: true, opacity: 0.22, depthWrite: false }))
  p.head.add(bowl)
  return p
}
/** A town, and a camera that goes through it. */
const visit = (id: string | Site, seconds: number, from: V, to: V, look: V, onto: V = look, more: { fov?: number; shade?: number; sunny?: V; focus?: [number, number]; reach?: number; /** Seconds until it is as bright there as it gets. */ warm?: number; with?: (at: ReturnType<typeof place>) => ((at: number, s: number) => void) | void } = {}) => async (): Promise<Shot> => {
  const camera = lens(more.fov ?? 52)
  const at = place(id, more)
  const also = more.with?.(at)
  dolly(camera, 0, from, to, look, onto)
  for (let t = 0; t < (more.warm ?? 0); t += 0.1) at.tick(camera, 0.1, more.focus ?? [look[0], look[2]])
  return { scene: at.scene, camera, reach: more.reach ?? 160, tick(t, s) {
    dolly(camera, t / seconds, from, to, look, onto)
    at.tick(camera, s, more.focus ?? [look[0], look[2]])
    also?.(t, s)
  } }
}

/** New York with the sun low, and somebody who has come to see the statue. */
async function harbor(): Promise<Shot> {
  const at = Date.UTC(2026, 5, 20, 23, 45)
  lightAt(at, 40.69, -74.04, frameAt(40.69, -74.04, 0))
  const { hue, key, keyColor, keyPower } = daylight()
  const scene = new T.Scene()
  const camera = lens(34, 20, 90_000)
  const sky = buildSky()
  sky.light(daylight())
  sky.cover(0.25)
  scene.background = hue.low.clone()
  scene.fog = new T.Fog(hue.low.clone(), 6000, 46_000)
  const sun = new T.DirectionalLight(keyColor, Math.PI * Math.max(0.75, keyPower))
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -330, right: 330, top: 330, bottom: -330, near: 30, far: 2000 })
  sun.shadow.bias = -0.0005
  sun.shadow.normalBias = 0.16
  sun.position.copy(key).multiplyScalar(990)
  for (const [x, y, z, k] of [[1, 0.15, 0, 0.12], [0, 0.15, 1, 0.07], [-1, 0.15, 0, 0.03]] as const) { const l = new T.DirectionalLight(hue.side, Math.PI * k); l.position.set(x, y, z); scene.add(l) }
  scene.add(sky.root, sun, sun.target, new T.HemisphereLight(hue.dome, hue.domeFoot, Math.PI * hue.domePower), new T.AmbientLight(hue.all, Math.PI * hue.allPower))
  const city = await buildHarbor(() => false)
  scene.add(city.root)
  const ship = buildShip()
  ship.show(99)
  ship.root.scale.setScalar(2.6)
  scene.add(ship.root)
  const way = new T.CatmullRomCurve3([[1500, 420, -2600], [620, 330, -900], [150, 262, -190], [-120, 214, 60], [-330, 196, 420], [-420, 205, 900]].map((p) => new T.Vector3(...(p as V))))
  const [p, q] = [new T.Vector3(), new T.Vector3()]
  return { scene, camera, dark: 0, reach: 1400, tick(t, s) {
    const k = t / 6
    const a = ((214 - 7 * k) * Math.PI) / 180
    const far = 900 - 60 * k
    camera.position.set(Math.sin(a) * far, 120 + 30 * k, -Math.cos(a) * far)
    camera.lookAt(120, 190, 0)
    camera.updateMatrixWorld()
    tickWater(s)
    if (Math.floor(t * 1.4) !== Math.floor((t - s) * 1.4)) splash(-160 + 90 * Math.sin(t * 5), 420 + 60 * Math.cos(t * 7), 1.6)
    const u = Math.max(0, Math.min(1, (t - 0.4) / 4.2))
    ship.root.visible = u < 1
    way.getPoint(u, p)
    way.getPoint(Math.min(1, u + 0.01), q)
    ship.root.position.copy(p)
    ship.root.rotation.set(Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z)), Math.atan2(-(q.x - p.x), -(q.z - p.z)), 0.5 * Math.sin(u * 5))
    ship.tick(s, { power: 1.6, legs: false, on: true })
    sky.tick(camera.position, s)
  } }
}

/** Out of doors at some moment of a day in June, far from anywhere, on a lawn. */
function outside(hour: number, ground: string, shade: number, cover = 0.2) {
  const [lat, lon] = [38, -98]
  lightAt(Date.UTC(2026, 5, 20, 0, 0) + (hour - lon / 15) * 3.6e6, lat, lon, frameAt(lat, lon, 0))
  const { hue, key, keyColor, keyPower } = daylight()
  const scene = new T.Scene()
  const sky = buildSky()
  sky.light(daylight())
  sky.cover(cover)
  scene.background = hue.low.clone()
  scene.fog = new T.Fog(hue.low.clone(), shade * 8, shade * 90)
  const sun = new T.DirectionalLight(keyColor, Math.PI * keyPower)
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -shade, right: shade, top: shade, bottom: -shade, near: 1, far: shade * 8 })
  sun.shadow.bias = -0.0005
  sun.shadow.normalBias = shade / 2048
  sun.position.copy(key).multiplyScalar(shade * 3)
  const flat = new T.Mesh(new T.CircleGeometry(shade * 90, 64).rotateX(-Math.PI / 2), still(new T.MeshLambertMaterial({ color: ground })))
  flat.position.y = -0.35
  flat.receiveShadow = true
  for (const [x, y, z, k] of [[1, 0.15, 0, 0.12], [0, 0.15, 1, 0.07], [-1, 0.15, 0, 0.03]] as const) { const l = new T.DirectionalLight(hue.side, Math.PI * k); l.position.set(x, y, z); scene.add(l) }
  scene.add(sky.root, sun, sun.target, flat, new T.HemisphereLight(hue.dome, hue.domeFoot, Math.PI * hue.domePower), new T.AmbientLight(hue.all, Math.PI * hue.allPower))
  return { scene, sky, flat }
}
/** One of our starter homes, which nobody lives in, with its roof coming off. */
const home = (id: keyof typeof HOMES, open: number, hour = 9) => async (): Promise<Shot> => {
  const { scene, sky, flat } = outside(hour, '#8fbf5a', 90)
  const plan = starter(id)
  const model = await buildModel(raise(plan, 'film.'), 'light', {})
  model.furnish(original(plan), false)
  model.seenFrom(70)
  flat.position.y = -0.6
  scene.add(model.root)
  const camera = lens(30, 1, 40_000)
  const box = new T.Box3().setFromPoints(plan.site.house.map(([x, z]) => new T.Vector3(x, 0, z)))
  const mid = box.getCenter(new T.Vector3())
  return { scene, camera, dark: 0, reach: 260, tick(t, s) {
    const k = t / 6
    model.show({ ground: true, base: true, main: true, up: t < open + 1.4, roofs: t < open })
    const a = 0.75 - 0.5 * k
    const far = 104 - 12 * k
    camera.position.set(mid.x + Math.sin(a) * far, 34 + 26 * ease(k), mid.z + Math.cos(a) * far)
    camera.lookAt(mid.x, 6, mid.z)
    camera.updateMatrixWorld()
    sky.tick(camera.position, s)
  } }
}
/** Something that stands somewhere on earth, without what is around it. */
const landmark = (what: 'liberty' | 'chrysler' | Building, hour: number, from: V, to: V, look: V, shade: number, trees = false) => async (): Promise<Shot> => {
  const { scene, sky } = outside(hour, '#7fae55', shade, 0.35)
  const { mesh } = typeof what === 'string' ? await drawLandmark(what) : drawCapitol(what)
  const both = meshOf(mesh, still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), still(pen(0.8)))
  for (const m of both) if (m instanceof T.Mesh) m.castShadow = m.receiveShadow = true
  scene.add(...both)
  void trees
  const camera = lens(36, 2, 90_000)
  return { scene, camera, dark: 0, reach: shade * 4, tick(t, s) { dolly(camera, t / 6, from, to, look); camera.updateMatrixWorld(); sky.tick(camera.position, s) } }
}
const CAPITAL = { name: 'Capitol', wide: 383, deep: 315, turn: 0, style: 'dome', dome: '#d9a93a' } as Capital['building'] & Building
/** Who there is, each by themselves. See portrait() in main.ts. */
/** Everybody that the site shows: who they are, and how they stand for it. turn: how far from us they look. talk: caught in the middle of a sentence. */
type Sitter = { who: Looks | Role | [shape: Shape, skin: string, wear: string, name?: string]; turn?: number; mood?: Mood; /** Another face than they usually have. */ feel?: Feeling; habit?: Habit; talk?: boolean; /** Seconds into whatever they do. */ at?: number }
export const CAST: Record<string, Sitter> = {
  tilda: { who: TILDA, turn: 0.3, at: 1.35 }, gus: { who: GUS, turn: -0.3, at: 1.7 },
  mechanic: { who: ['squid', '#ff8f5c', '#3c5a8a', 'The mechanic'], turn: 0.3 }, keeper: { who: ['keeper', '#a9c4b8', '#8a5a7a', 'The keeper'], turn: -0.25 }, cook: { who: ['stilt', '#8fd66a', '#fff3d6', 'The cook'], turn: 0.3 }, dolores: { who: ['bowl', '#ff9a6a', '#53c4b4', 'Dolores'], turn: 0.4 },
  dame: { who: ['knight', '#c3b8a8', '#6b3a5c', 'Dame Meridian'], turn: 0.35 }, wick: { who: ['hood', '#8a5a40', '#2f3a5c', 'Wick, who does nights'], turn: 0.65 }, waiter: { who: ['waiter', '#cfd6dc', '#e8384f', 'Clatterbox'], turn: -0.35 }, drop: { who: ['blob', '#7ac8ff', '#5a46a0', 'Bigger fan'], turn: 0.4, talk: true }, heavy: { who: ['block', '#d98bff', '#4f7a5a', 'The last accountant'], turn: 0.3 },
  commuter: { who: ['snail', '#e8c07a', '#c0432f'], turn: 0.75 }, adult: { who: ['coat', '#e8b86a', '#b89a6a'], turn: 0.25 }, supervisor: { who: ['bird', '#c87a8a', '#4f7a5a'], turn: 0.7, talk: true }, tenant: { who: ['chair', '#a0e0c0', '#b8577f'], turn: 0.5 }, both: { who: ['twins', '#8ad0a8', '#d9772f'], turn: 0.15 },
  aspic: { who: ['jelly', '#ff7aa8', '#4f7a5a'], turn: 0.2 }, quorum: { who: ['bouquet', '#c0a0ff', '#e0a52c'], turn: 0.3 }, hill: { who: ['boulder', '#9a96a8', '#d5402f'], turn: 0.4 }, listener: { who: ['horn', '#e8b84a', '#2f7f9a'], turn: 0.5 }, nobody: { who: ['nobody', '#fffdf4', '#4f7a5a'], turn: 0.3, talk: true },
  change: { who: ['vending', '#e8544a', '#3a4660'], turn: 0.3 }, minutes: { who: ['softboiled', '#fff4e0', '#4b8fe0'], turn: 0.35 }, owl: { who: ['candle', '#fff0d0', '#c0432f'], turn: 0.3 }, front: { who: ['cloud', '#dfe6f2', '#c0432f'], turn: 0.4 },
  private: { who: ['clam', '#d8a8c8', '#4f7a5a'], turn: 0.3 }, memo: { who: ['paper', '#f7f3e6', '#d5402f'], turn: 0.4 }, mop: { who: ['fur', '#c88a5a', '#2f7f9a'], turn: 0.3 }, drifter: { who: ['kite', '#ff7aa8', '#4b6fc0'], turn: 0.2 }, sidestepper: { who: ['crab', '#e8604a', '#3a4660'], turn: 0.25 }, hopper: { who: ['spring', '#ffd05c', '#2f8f8a'], turn: 0.3 },
  roller: { who: ['wheel', '#4a4a5e', '#35b8ae'], turn: 0.7 }, stool: { who: ['tripod', '#8a7ac8', '#e0a52c'], turn: 0.3 },
}
export function portrait(name: string, wide: number, high: number) {
  const { who, turn = 0.35, mood, feel, habit, talk = false, at: until = 1 } = CAST[name]
  const scene = new T.Scene()
  const sun = new T.DirectionalLight('#fff1d8', Math.PI * 1.05)
  sun.position.set(-40, 44, 80)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 10, bottom: -8, near: 1, far: 200 })
  sun.shadow.normalBias = 0.05
  const rim = new T.DirectionalLight('#8dfc5a', Math.PI * 0.35)
  rim.position.set(60, 20, -50)
  scene.add(sun, rim, new T.HemisphereLight('#c9c4ff', '#6a5a8a', Math.PI * 0.55))
  const moment = (tick: (s: number) => void) => { for (let t = 0; t < until; t += 0.05) tick(0.05) }
  const root = Array.isArray(who) ? (() => { const a = buildAlien(...who); if (feel) a.feel(feel); moment((s) => a.tick(s, 0, talk)); return a.root })() : (() => { const p = buildPerson('#fffdf5', who, mood, habit); if (feel) p.feel(feel); moment((s) => (p.stride(s, 0, true), talk && p.talk(true))); return p.root })()
  root.rotation.y = Math.PI + turn
  root.traverse((o) => { if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true })
  scene.add(root)
  const box = new T.Box3().setFromObject(root)
  const [mid, size] = [box.getCenter(new T.Vector3()), box.getSize(new T.Vector3())]
  const camera = lens(24, 0.5, 300)
  camera.aspect = wide / high
  const tan = Math.tan((12 * Math.PI) / 180)
  const far = Math.max(size.y / 2 / tan, size.x / 2 / tan / camera.aspect) * 1.12
  camera.position.set(mid.x, mid.y + size.y * 0.1, mid.z + far + size.z / 2)
  camera.lookAt(mid)
  return { scene, camera, dark: 0.5, reach: 300, tick: () => {} } as Shot
}
/** Past something large, close enough to see its shadow on the hull. */
const flyby = (what: Parameters<typeof body>[0], size: number, at: V, sunny: V, tilt: V, others: [Parameters<typeof body>[0], V, number][] = [], fuel = 0) => async (): Promise<Shot> => {
  const scene = new T.Scene()
  scene.background = new T.Color('#0b0820')
  const camera = lens(42, 0.5, 90_000)
  const toSun = new T.Vector3(...sunny).normalize()
  const sun = new T.DirectionalLight('#fff3dc', Math.PI * 1.05)
  sun.position.copy(toSun).multiplyScalar(500)
  scene.add(sun, new T.AmbientLight('#8c94d8', Math.PI * 0.4))
  const sky = stars(11, 3200)
  const galaxy = buildGalaxy()
  galaxy.set([0, 0, 0], 1, 1080)
  scene.add(sky, galaxy.root)
  const globes = [[what, at, size] as const, ...others].map(([id, where, r]) => {
    const g = buildGlobe(body(id))
    g.root.position.set(...where)
    g.root.scale.setScalar(r)
    if (id === what) g.root.rotation.set(...tilt)
    g.light(toSun)
    g.near(1)
    if (id === 'earth') void earth.then((c) => c && g.redraw(c))
    scene.add(g.root)
    return g
  })
  if ([what, ...others.map(([id]) => id)].includes('earth')) await earth
  const ship = buildShip()
  ship.show(99)
  scene.add(ship.root)
  return { scene, camera, dark: 1, reach: 9000, rush: 0.15, tick(t, s) {
    const k = t / 6
    ship.root.position.set(-9 + 15 * ease(k), 1.5 - 3.2 * k, -34 - 70 * k * k)
    ship.root.rotation.set(-0.06, -0.42 + 0.3 * k, 0.42 - 0.75 * ease(k))
    ship.tick(s, { power: 1.5 + 1.3 * k, legs: false, on: true, fuel })
    camera.position.set(2 * k, 4.5 - 1.5 * k, 0)
    camera.lookAt(-2 + 5 * k, 0, -60)
    camera.updateMatrixWorld()
    sky.position.copy(camera.position)
    for (const g of globes) g.live(s, camera.position), (g.mesh.rotation.y += s * 0.012)
  } }
}
const [BACK, DUNES, UMBRA, THURSDAY] = [siteNamed(FIRST.site)!, siteNamed('dunes')!, siteNamed('umbra')!, siteNamed('thursday')!]
/** The party is on whenever one films it. What comes after it isn't shown to anybody who hasn't been there. */
const atParty = (make: () => Promise<Shot>) => async (): Promise<Shot> => {
  // a frame takes as long as it takes, and the week there must not run on meanwhile
  const [now, begun] = [Date.now, (Math.floor(Date.now() / 1000 / WEEK) * WEEK + 200) * 1000]
  const shot = await make()
  return { ...shot, tick(t, s) { Date.now = () => begun + t * 1000; try { shot.tick(t, s) } finally { Date.now = now } } }
}
/** Somebody standing there with their back to us, so that one sees how large it is. */
const onlooker = (x: number, z: number, turn = 0) => (at: ReturnType<typeof place>) => {
  const p = explorer()
  p.root.position.set(x, at.land.height(x, z), z)
  p.root.rotation.y = turn
  at.scene.add(p.root)
  return (_: number, s: number) => p.stride(s, 0, true)
}

export const SHOTS: Record<string, { seconds: number; make: () => Promise<Shot> }> = {
  harbor: { seconds: 6, make: harbor },
  hatchshed: { seconds: 6, make: hatchIn('shed', outside) }, hatchgarage: { seconds: 6, make: hatchIn('garage', outside) }, hatchyard: { seconds: 6, make: hatchIn('yard', outside) },
  saturn: { seconds: 6, make: flyby('saturn', 330, [170, 40, -900], [-0.8, 0.5, 0.35], [0.42, 0, 0.36], [['moon', [-420, 150, -1200], 34]], 1) },
  neptune: { seconds: 6, make: flyby('neptune', 520, [-330, -190, -1000], [0.8, 0.45, 0.4], [0.2, 0, 0.3], [], 1) },
  earth: { seconds: 6, make: flyby('earth', 620, [60, -640, -760], [-0.45, 0.75, 0.62], [0.3, 1, 0.2], [['moon', [330, 190, -1500], 46]]) },
  jupiter: { seconds: 6, make: flyby('jupiter', 520, [260, 60, -1050], [-0.7, 0.4, 0.5], [0.2, 0, 0.1], [], 1) },
  street: { seconds: 6, make: async () => street(outside(8.4, '#8fbf5a', 170, 0.3), 6, [8, 9, 74], [24, 7, 58], [66, 10, -14], [78, 10, -14]) },
  home: { seconds: 6, make: home('family', 2.2) },
  finishes: { seconds: 6, make: async () => swatches(outside(9.5, '#8fbf5a', 90), 1)() }, worn: { seconds: 6, make: async () => swatches(outside(9.5, '#8fbf5a', 90), 3)() },
  rows: { seconds: 6, make: async () => rows(outside(9.5, '#8fbf5a', 200))() },
  colosseum: { seconds: 6, make: async () => mark(outside(9, '#c9b98a', 420), 'colosseum', [-180, 40, -460], [-90, 30, -400], [0, 70, -200])() }, pyramids: { seconds: 6, make: async () => mark(outside(9, '#d9bd84', 900), 'pyramids', [240, 30, 640], [200, 26, 520], [0, 170, 0])() },
  bigben: { seconds: 6, make: async () => mark(outside(9, '#8fbf5a', 420), 'bigben', [-160, 20, 120], [-120, 14, 90], [10, 130, 10])() }, tomes: { seconds: 6, make: async () => mark(outside(9, '#8fbf5a', 420), 'capitol', [-150, 16, 330], [-110, 14, 290], [0, 80, 60])() },
  bungalow: { seconds: 6, make: home('bungalow', 9) }, town: { seconds: 6, make: home('town', 9, 17.5) }, narrow: { seconds: 6, make: home('narrow', 9, 8) },
  capitol: { seconds: 6, make: landmark(CAPITAL, 18.4, [-330, 40, 560], [-190, 60, 470], [0, 120, 0], 420) },
  chrysler: { seconds: 6, make: landmark('chrysler', 18.2, [-420, 60, 900], [-260, 420, 760], [0, 640, 0], 700) },
  plaza: { seconds: 6, make: visit('plaza', 6, [0, 14, 60], [0, 15, 4], [0, 34, -112], [0, 44, -112], { shade: 230, reach: 230, fov: 62, focus: [0, -90] }) },
  'plaza-court': { seconds: 6, make: visit('plaza', 6, [32, 5.4, -58], [8, 5.4, -74], [-60, 16, -130], [-40, 22, -160], { shade: 150, reach: 180, fov: 66, focus: [-10, -100] }) },
  'plaza-above': { seconds: 6, make: visit('plaza', 6, [96, 63, -174], [70, 70, -206], [0, 52, -100], [-20, 56, -80], { shade: 230, reach: 230, fov: 66, focus: [0, -112] }) },
  umbra: { seconds: 6, make: visit(UMBRA, 6, [-15, 10, 60], [-5, 10, 12], [0, 50, -170], [0, 46, -170], { shade: 200, reach: 260, fov: 64, warm: 6 }) },
  'umbra-above': { seconds: 6, make: visit(UMBRA, 6, [240, 150, 330], [180, 130, 290], [0, 10, -120], [0, 10, -120], { shade: 260, reach: 420, fov: 60, warm: 6 }) },
  'umbra-out': { seconds: 6, make: visit(UMBRA, 6, [18, 6, 20], [30, 6.4, 40], [120, 12, 70], [120, 12, 60], { shade: 160, reach: 260, fov: 66, warm: 3 }) },
  'umbra-side': { seconds: 6, make: visit(UMBRA, 6, [0, 6, 90], [-6, 6, 80], [-260, 30, -200], [-240, 30, -220], { shade: 200, reach: 320, fov: 66, warm: 3 }) },
  'umbra-wreck': { seconds: 6, make: visit(UMBRA, 6, [-30, 14, 160], [-34, 14, 150], [-78, 5, 114], [-78, 5, 114], { shade: 100, reach: 200, fov: 60, warm: 3 }) },
  'umbra-dive': { seconds: 6, make: visit(UMBRA, 6, [60, 12, 250], [64, 12, 246], [104, 8, 212], [104, 8, 212], { shade: 100, reach: 200, fov: 60, warm: 3 }) },
  'umbra-moat': { seconds: 6, make: visit(UMBRA, 6, [14, 10, -26], [15, 9.5, -28], [74, -8, -54], [74, -8, -54], { shade: 100, reach: 200, fov: 66, warm: 3 }) },
  dunes: { seconds: 6, make: visit(DUNES, 6, [40, 13, 74], [6, 8, 24], [-26, 22, -40], [0, 32, -130], { shade: 210, reach: 220, fov: 62, focus: [0, -50] }) },
  thursday: { seconds: 6, make: atParty(visit(THURSDAY, 6, [12, 10, -52], [-10, 15, -72], [0, 14, -170], [0, 36, -205], { shade: 230, reach: 260, fov: 64, focus: [0, -140] })) },
  'thursday-table': { seconds: 6, make: atParty(visit(THURSDAY, 6, [-26, 7, -112], [-18, 7, -120], [6, 8, -150], [4, 14, -190], { shade: 150, reach: 190, fov: 60, focus: [0, -140] })) },
  'thursday-above': { seconds: 6, make: atParty(visit(THURSDAY, 6, [0, 192, 244], [0, 184, 232], [0, 20, -160], [0, 20, -160], { shade: 320, reach: 420, fov: 58, focus: [0, -120] })) },
  'dunes-market': { seconds: 6, make: visit(DUNES, 6, [1, 5.4, -40], [0, 5.4, -72], [-6, 17, -110], [4, 22, -170], { shade: 140, reach: 170, fov: 66, focus: [0, -90] }) },
  'dunes-tea': { seconds: 6, make: visit(DUNES, 6, [10, 5.4, -198], [3, 7, -212], [0, 24, -300], [0, 32, -300], { shade: 170, reach: 190, fov: 62, focus: [0, -250] }) },
  laststop: { seconds: 6, make: visit('laststop', 6, [-12, 7, 34], [-3, 6, 4], [-6, 27, -90], [2, 31, -90], { shade: 170, reach: 210, fov: 62, focus: [0, -50] }) },
  'laststop-in': { seconds: 6, make: visit('laststop', 6, [14, 7.8, -54], [-11, 7.2, -56.5], [0, 15, -90], [2, 17, -90], { shade: 70, reach: 90, fov: 72, focus: [-4, -68] }) },
  'laststop-lot': { seconds: 6, make: visit('laststop', 6, [66, 24, 18], [20, 9, 24], [-20, 22, -80], [-8, 24, -90], { shade: 170, reach: 210, fov: 60, focus: [0, -20] }) },
  'laststop-edge': { seconds: 6, make: visit('laststop', 6, [12, 5.4, -96], [2, 6.4, -117], [20, 40, -240], [28, 64, -260], { shade: 150, reach: 260, fov: 66, focus: [0, -140] }) },
  sugarfall: { seconds: 6, make: visit('sugarfall', 6, [10, 9, 60], [0, 13, 0], [0, 24, -60], [0, 38, -160], { shade: 220, reach: 220, fov: 60, focus: [0, -80] }) },
  'sugarfall-street': { seconds: 6, make: visit('sugarfall', 6, [0, 17, -128], [0, 14, -168], [0, 44, -290], [0, 58, -330], { shade: 150, reach: 190, fov: 62, focus: [0, -200] }) },
  'sugarfall-above': { seconds: 6, make: visit('sugarfall', 6, [-150, 84, 10], [-104, 66, -40], [40, 24, -210], [46, 34, -230], { shade: 260, reach: 260, fov: 58, focus: [0, -150] }) },
  downstairs: { seconds: 6, make: visit('downstairs', 6, [6, -406, -988], [3, -421, -1064], [0, -400, -1320], [0, -396, -1390], { shade: 200, reach: 300, fov: 70, focus: [0, -1060] }) },
  'downstairs-gate': { seconds: 6, make: visit('downstairs', 6, [0, 8, 6], [0, 8, -34], [0, -20, -420], [0, -50, -600], { shade: 200, reach: 300, fov: 72, focus: [0, -60] }) },
  'downstairs-queue': { seconds: 6, make: visit('downstairs', 6, [-12, -84, -218], [-34, -90, -232], [14, -76, -284], [30, -62, -290], { shade: 120, reach: 170, fov: 66, focus: [0, -250] }) },
  'downstairs-below': { seconds: 6, make: visit('downstairs', 6, [0, -60, -330], [0, -78, -440], [0, -330, -1250], [0, -360, -1500], { shade: 260, reach: 400, fov: 72, focus: [0, -480] }) },
  'downstairs-wood': { seconds: 6, make: visit('downstairs', 6, [294, -161, -517], [197, -163, -502], [61, -152, -496], [0, -150, -500], { shade: 130, reach: 170, fov: 70, focus: [147, -497] }) },
  'downstairs-river': { seconds: 6, make: visit('downstairs', 6, [57, -226, -587], [28, -231, -591], [-32, -236, -650], [-53, -232, -651], { shade: 130, reach: 180, fov: 70, focus: [0, -620] }) },
  'downstairs-wind': { seconds: 6, make: visit('downstairs', 6, [-20, -286, -720], [-79, -292, -739], [-291, -280, -779], [-321, -276, -783], { shade: 170, reach: 220, fov: 68, focus: [-174, -766] }) },
  'downstairs-feast': { seconds: 6, make: visit('downstairs', 6, [25, -360, -894], [-41, -364, -901], [-185, -362, -890], [-235, -356, -903], { shade: 120, reach: 170, fov: 70, focus: [-84, -884] }) },
  'downstairs-iron': { seconds: 6, make: visit('downstairs', 6, [15, -396, -950], [7, -424, -1020], [0, -400, -1320], [0, -396, -1390], { shade: 200, reach: 300, fov: 70, focus: [0, -1060] }) },
  'downstairs-bridge': { seconds: 6, make: visit('downstairs', 6, [0, -424, -1150], [0, -429, -1290], [0, -418, -1420], [0, -440, -1720], { shade: 200, reach: 300, fov: 74, focus: [0, -1400] }) },
  'downstairs-ice': { seconds: 6, make: visit('downstairs', 6, [51, -566, -1600], [-34, -570, -1659], [0, -566, -1866], [0, -568, -1866], { shade: 160, reach: 260, fov: 74, focus: [0, -1760] }) },
  draft: { seconds: 6, make: visit('draft', 6, [3, 7, 26], [0, 34, -70], [0, 26, -120], [0, 62, -312], { shade: 210, reach: 220, fov: 58, focus: [0, -120] }) },
  'draft-street': { seconds: 6, make: visit('draft', 6, [4, 5.4, -2], [2, 5.4, -28], [-22, 16, -80], [-14, 20, -130], { shade: 130, reach: 160, fov: 60, focus: [0, -70] }) },
  'draft-square': { seconds: 6, make: visit('draft', 6, [12, 5.4, -222], [6, 7, -244], [-4, 34, -312], [0, 46, -312], { shade: 190, reach: 220, fov: 62, focus: [0, -300] }) },
  exo: { seconds: 6, make: visit('exo', 6, [0, 6, 34], [0, 16, -22], [0, 46, -110], [0, 74, -300], { shade: 220, reach: 220, fov: 66, focus: [0, -80] }) },
  'exo-mile': { seconds: 6, make: visit('exo', 6, [-104, 5.4, -120], [-150, 5.4, -123], [-240, 17, -122], [-300, 22, -122], { shade: 130, reach: 170, fov: 64, focus: [-170, -122] }) },
  'exo-bar': { seconds: 6, make: visit('exo', 6, [0, 5.4, -92], [0, 5.8, -122], [0, 7, -140], [0, 7, -152], { shade: 90, reach: 100, fov: 70, focus: [0, -126] }) },
  'exo-pier': { seconds: 6, make: visit('exo', 6, [560, 11.4, -100], [476, 13, -92], [330, 44, -120], [310, 58, -130], { shade: 230, reach: 240, fov: 58, focus: [430, -100] }) },
  lostfound: { seconds: 6, make: visit('lostfound', 6, [-22, 23, 24], [-20, 17, -16], [-44, 22, -120], [-14, 24, -120], { shade: 170, reach: 220, fov: 62 }) },
  'lostfound-lake': { seconds: 6, make: visit('lostfound', 6, [44, 12, 0], [36, 11, -20], [80, 6, -60], [70, 10, -90], { shade: 170, reach: 220, fov: 62 }) },
  'lostfound-wood': { seconds: 6, make: visit('lostfound', 6, [0, 7, 20], [-6, 7, 0], [-70, 14, -50], [-60, 16, -60], { shade: 170, reach: 220, fov: 62 }) },
  layover: { seconds: 6, make: visit('layover', 6, [0, 27, 0], [-3, 22, -26], [2, 32, -150], [6, 38, -170], { shade: 170, reach: 230, fov: 66, focus: [0, -70] }) },
  'layover-hall': { seconds: 6, make: visit('layover', 6, [-8, 5.4, -40], [8, 5.6, -62], [34, 15, -100], [28, 26, -170], { shade: 130, reach: 190, fov: 68, focus: [10, -90] }) },
  'layover-above': { seconds: 6, make: visit('layover', 6, [60, 44, -36], [60, 45, -62], [-24, 10, -110], [-20, 22, -160], { shade: 170, reach: 230, fov: 66, focus: [0, -90] }) },
  'layover-dock': { seconds: 6, make: visit('layover', 6, [-30, 28.5, -151], [2, 28.5, -160], [40, 4, -300], [60, 14, -300], { shade: 120, reach: 260, fov: 68, focus: [0, -166] }) },
  'layover-food': { seconds: 6, make: visit('layover', 6, [-36, 5.6, -58], [-45, 5.8, -74], [-70, 7, -96], [-72, 8, -104], { shade: 90, reach: 120, fov: 66, focus: [-60, -88] }) },
  lab: { seconds: 6, make: visit('lab', 6, [0, 9, 26], [4, 8, 0], [0, 9, -60]) },
  tycho: { seconds: 6, make: visit('tycho', 6, [-22, 6, 10], [-10, 7, -22], [0, 14, -100]) },
  yard: { seconds: 6, make: visit(BACK, 6, [-14, 7, 30], [-4, 6, 6], [6, 9, -60], [6, 9, -60], { with: onlooker(2, -6, 0.2) }) },
  apollo: { seconds: 6, make: visit('apollo11', 6, [16, 4.5, 26], [4, 5, 12], [4, 9, -30], [0, 10, -30], { with: onlooker(7, 4, 0.5) }) },
  trappiste: { seconds: 6, make: visit('trappiste', 6, [-20, 8, 26], [-2, 8, 4], [6, 16, -90], [6, 18, -90], { with: onlooker(3, -8, 0.2) }) },
  ...barShots(outside),
  ...caperShots(outside),
  ...launchShots(outside),
  ...UNIVERSE_SHOTS, ...JOURNEYS,
  goods: { seconds: 12, make: async () => stroll() },
  // as one plays it: with one's own eyes
  firsthand: { seconds: 6, make: async () => { const s = await street(outside(8.4, '#8fbf5a', 170, 0.3), 6, [0, 6, 40], [0, 6, 40], [0, 6, 0], [0, 6, 0]); return firsthand({ ...s, camera: lens(62), at: [-26, 0.06, 24], to: [16, 6.4, 0], far: 15, tick: s.tick }) } },
  'firsthand-umbra': { seconds: 6, make: async () => { const p = place(UMBRA, { shade: 160 }); const camera = lens(62); camera.position.set(0, 6, 6); for (let i = 0; i < 50; i++) p.tick(camera, 0.1, [0, -20]); return firsthand({ scene: p.scene, camera, at: [0, 0, 6], to: [0, 14, -120], far: 15, name: 'Home', ground: (x, z) => p.land.height(x, z), tick: (_, sec) => p.tick(camera, sec, [0, -20]) }) } },
  gun: { seconds: 6, make: async () => hero() }, guns: { seconds: 6, make: async () => wall() },
}
