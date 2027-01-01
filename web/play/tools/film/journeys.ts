/**
 * How far each fuel goes, as a flight: the ship from behind, burning what it burns, and what lies along the way comes up and goes by. For the site's page
 * about fuels. Nothing is written into the picture: what goes by when stands in web/www/lib/fuels.ts, so that the page can say it.
 */
import * as T from 'three'
import { EDGE, AIMS, BEYOND } from '@/rules/space/beyond'
import { dice } from '@/rules/base/rough'
import { body, type BodyId, type V3 } from '@/rules/space/planets'
import { lieOf, type SightId } from '@/rules/space/sights'
import { UNIVERSES } from '@/rules/universes/culdesac'
import { buildGlobe, paintEarth } from '@/scene/earth/globe'
import { still } from '@/scene/earth/land'
import { buildGalaxy } from '@/scene/space/galaxy'
import { COOL } from '@/scene/space/heaven'
import { buildHole, SEEN } from '@/scene/space/hole'
import { buildSights } from '@/scene/space/sights'
import { buildWarp } from '@/scene/space/warp'
import { buildShip } from '@/scene/vehicles/ship'
import { buildUniverses } from '@/universes/universes'
import { lens, type Shot, stars, type V } from './stage'

type Pilot = { /** How much it burns, from 0 to 1.4 or so. */ power: number; fuel: number }
/** What all of them have: the ship in front of the camera, and the light that goes along with both. */
function cockpit(fov = 46) {
  const scene = new T.Scene()
  scene.background = new T.Color('#0b0820')
  const camera = lens(fov, 0.8, 90_000)
  const [key, rim] = [new T.DirectionalLight('#fff3dc', Math.PI), new T.DirectionalLight(COOL, Math.PI * 0.45)]
  const ship = buildShip()
  ship.show(99)
  for (let i = 0; i < 40; i++) ship.tick(0.1, { power: 1.4, legs: false, on: true })
  const rig = new T.Group().add(ship.root, key, key.target, rim, rim.target)
  key.position.set(-60, 70, 50)
  rim.position.set(80, -10, -40)
  scene.add(rig, new T.AmbientLight('#8c94d8', Math.PI * 0.4))
  return { scene, camera, /** t: seconds into the whole flight, whichever part of it this is, so that the ship doesn't jump where one goes over into the next. */ fly(t: number, s: number, { power, fuel }: Pilot) {
    // its nose always points where it goes: it leans and turns only as much as it drifts to the side
    const [sway, drift] = [Math.sin(t * 0.62), Math.cos(t * 0.62)]
    ship.root.position.set(sway * 3.4, -7 + Math.sin(t * 0.9) * 0.9, -38 - power * 3)
    ship.root.rotation.set(Math.cos(t * 0.9) * 0.04, -drift * 0.09, -drift * 0.2)
    ship.tick(s, { power, legs: false, on: power > 0.05, fuel })
    camera.updateMatrixWorld()
    rig.position.copy(camera.position)
    rig.quaternion.copy(camera.quaternion)
  } }
}

/** A world on the way: when one goes by it, to which side and how high, how large, and how it is turned. */
type By = { id: BodyId; at: number; side: number; high: number; size: number; tilt?: V }
const PACE = 520
/** The land on the globe, once the server has handed it out. */
export const earth = fetch('/api/world/globe').then(async (r) => (r.ok ? paintEarth(new Int16Array(await r.arrayBuffer())) : null)).catch(() => null)
/** Rocks, near enough to go by like a hedge: how far along they lie, in seconds, from where to where. */
const rubble = (from: number, to: number, many: number, seed = 5) => {
  const roll = dice(seed)
  const paint = still(new T.MeshLambertMaterial({ color: '#6d5f86', flatShading: true }))
  const shapes = Array.from({ length: 7 }, () => {
    const g = new T.IcosahedronGeometry(1, 1)
    const p = g.getAttribute('position')
    const [a, b, c] = [roll() * 9, roll() * 9, roll() * 9]
    const v = new T.Vector3()
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(0.8 + 0.26 * Math.sin(v.x * 3.1 + a) * Math.sin(v.y * 2.7 + b) + 0.16 * Math.sin(v.z * 5.3 + c)); p.setXYZ(i, v.x, v.y * 0.8, v.z) }
    g.computeVertexNormals()
    return g
  })
  return Array.from({ length: many }, () => {
    const mesh = new T.Mesh(shapes[Math.floor(roll() * shapes.length)], paint)
    const [turn, off] = [roll() * Math.PI * 2, 46 + roll() ** 1.6 * 420]
    mesh.scale.setScalar(4 + roll() ** 3 * 34 * Math.min(1, off / 160))
    // none in the way of whoever looks
    return { mesh, x: Math.cos(turn) * off * 1.5, y: Math.sin(turn) * off * 0.8, at: from + roll() * (to - from), spin: new T.Vector3(roll() - 0.5, roll() - 0.5, roll() - 0.5) }
  })
}
/** Past one world after the other, along one line. halt: when the ship gives up. */
const along = (all: By[], fuel: number, halt: number, rocks: [from: number, to: number, many: number], sunny: V = [-0.75, 0.42, 0.5]) => async (): Promise<Shot> => {
  const { scene, camera, fly } = cockpit()
  const toSun = new T.Vector3(...sunny).normalize()
  const [sky, galaxy] = [stars(11, 3200), buildGalaxy()]
  galaxy.set([0, 0, 0], 1, 1080)
  scene.add(sky, galaxy.root)
  /** How far one has got: at full speed until it can't, and then it rolls out. */
  const gone = (t: number) => { const left = 1.6; return PACE * (t < halt ? t : halt + left * (1 - Math.exp(-(t - halt) / left))) }
  const globes = all.map((o) => {
    const g = buildGlobe(body(o.id))
    g.root.scale.setScalar(o.size)
    g.root.rotation.set(...(o.tilt ?? [0.2, 0, 0.15]))
    g.light(toSun)
    g.near(1)
    if (o.id === 'earth') void earth.then((c) => c && g.redraw(c))
    scene.add(g.root)
    return { ...o, g }
  })
  const stones = rubble(...rocks)
  for (const { mesh } of stones) scene.add(mesh)
  if (all.some((o) => o.id === 'earth')) await earth
  return { scene, camera, dark: 1, reach: 9000, rush: 0.12, tick(t, s) {
    const far = gone(t)
    camera.position.set(0, 0, 0)
    camera.rotation.set(0, Math.sin(t * 0.4) * 0.03, 0)
    fly(t, s, { power: t < halt ? 1.4 : 1.4 * Math.max(0, 1 - (t - halt) * 1.6) * (Math.sin(t * 40) > -0.4 ? 1 : 0.2), fuel })
    for (const { g, at, side, high } of globes) {
      g.root.position.set(side, high, far - PACE * at)
      g.root.visible = g.root.position.z < 900
      g.live(s, camera.position)
      g.mesh.rotation.y += s * 0.05
    }
    for (const { mesh, x, y, at, spin } of stones) {
      mesh.position.set(x, y, far - PACE * at)
      mesh.visible = mesh.position.z < 20
      mesh.rotation.set(spin.x * t * 3, spin.y * t * 3, spin.z * t * 3)
    }
  } }
}

/** One picture after the other, and between them the ship folds the way: strokes, and a flash. each: how long every one of them stays. */
const folds = (parts: ((hold: ReturnType<typeof cockpit>) => (k: number, s: number) => void)[], fuel: number, each: number, halt = Infinity) => async (): Promise<Shot> => {
  const all = parts.map((make) => {
    const hold = cockpit()
    const warp = buildWarp()
    hold.scene.add(warp.root)
    return { hold, warp, tick: make(hold) }
  })
  let now = -1
  return { get scene() { return all[Math.max(0, now)].hold.scene }, get camera() { return all[Math.max(0, now)].hold.camera }, dark: 1, reach: 9000, rush: 0, tick(t, s) {
    const n = Math.floor(t / each) % all.length
    const k = (t % each) / each
    const { hold, warp, tick } = all[n]
    if (n !== now && now >= 0) warp.bang(0.85)
    now = n
    const last = t > halt
    const level = last ? 0 : Math.max(1 - k * 5, (k - 0.86) / 0.14, 0)
    tick(k, s)
    hold.fly(t, s, { power: last ? 1.4 * Math.max(0, 1 - (t - halt) * 1.6) : 1.4, fuel })
    warp.tick(hold.camera, hold.camera.quaternion, Math.min(1, level), 0, s, false)
  } } as Shot
}
/** Toward one of the clouds: from there to there, in its own measure, to the right, up, and toward home. */
const cloud = (id: SightId, a: V, b: V) => ({ scene, camera }: ReturnType<typeof cockpit>) => {
  const { at, radius } = BEYOND.find((o) => o.id === id)!
  const [right, up, home] = lieOf(...AIMS[id]).map((v) => new T.Vector3(...v))
  const sights = buildSights()
  scene.add(sights.root)
  camera.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right, up, home))
  const sky = stars(23, 1500)
  scene.add(sky)
  const [p, q] = [new T.Vector3(...a), new T.Vector3(...b)]
  scene.userData.before = (renderer: T.WebGLRenderer, s: number) => sights.set(renderer, camera, at!.map((v, i) => v + (right.getComponent(i) * p.x + up.getComponent(i) * p.y + home.getComponent(i) * p.z) * radius) as V3, 'plain', true, window.innerHeight / 2 / Math.tan((camera.fov * Math.PI) / 360), s)
  const from = p.clone()
  return (k: number) => void p.copy(from).lerp(q, k)
}
/** A sun, or two, with worlds around it. z: how far off it is to begin with, and how much of that is left in the end. */
const suns = (all: { id: BodyId; at: V; size: number }[], close: number) => ({ scene, camera }: ReturnType<typeof cockpit>) => {
  const [sky, galaxy] = [stars(31, 3200), buildGalaxy()]
  galaxy.set([0, 0, 0], 1, 1080)
  scene.add(sky, galaxy.root)
  const lit = new T.Vector3()
  const globes = all.map((o) => {
    const g = buildGlobe(body(o.id))
    g.root.position.set(...o.at)
    g.root.scale.setScalar(o.size)
    g.root.rotation.set(0.25, 0, 0.12)
    g.light(lit.set(...all[0].at).sub(g.root.position).normalize().clone())
    g.near(1)
    scene.add(g.root)
    return { g, z: o.at[2] }
  })
  return (k: number, s: number) => {
    // each by itself, and not all in a group: the fire of a star looks for its place by its own
    for (const { g, z } of globes) g.root.position.z = z + close * k, g.live(s, camera.position), (g.mesh.rotation.y += s * 0.06)
  }
}
/** The one in the middle of a galaxy, or the one outside of all of them. a, b: from where to where, in its own measure. */
const drain = (a: V, b: V) => ({ scene, camera }: ReturnType<typeof cockpit>) => {
  const hole = buildHole()
  scene.add(hole.mesh)
  const [p, q, at] = [new T.Vector3(...a), new T.Vector3(...b), new T.Vector3()]
  return (k: number, s: number) => {
    at.copy(p).lerp(q, k)
    camera.position.set(0, 0, 0)
    camera.up.copy(SEEN.up)
    camera.lookAt(-at.x, -at.y - at.length() * 0.05, -at.z)
    hole.set(at, camera, s, SEEN.up, SEEN.lies)
  }
}
/** Outside of everything, from there to there, in the measure of our own universe; look: what is in the middle of the picture. */
const outside = (from: (k: number, into: T.Vector3) => void, look: (k: number, into: T.Vector3) => void) => ({ scene, camera }: ReturnType<typeof cockpit>) => {
  const all = buildUniverses(['exo'])
  all.ready()
  scene.add(all.root)
  const [p, q] = [new T.Vector3(), new T.Vector3()]
  return (k: number, s: number) => {
    from(k, p)
    look(k, q)
    camera.position.set(0, 0, 0)
    camera.up.set(0, 1, 0)
    camera.lookAt(q.sub(p))
    all.set([p.x * EDGE, p.y * EDGE, p.z * EDGE], camera.position, s, window.innerHeight / 2 / Math.tan((camera.fov * Math.PI) / 360))
  }
}
const middle = (id: BodyId) => new T.Vector3(...UNIVERSES.find((u) => u.id === id)!.middle.map((v) => v / EDGE) as V3)
const between = () => {
  const [plaza, draft] = [middle('plaza'), middle('draft')]
  const side = plaza.clone().normalize().add(draft.clone().normalize()).normalize()
  return outside((k, into) => into.copy(side).multiplyScalar(5.6 - 1.5 * k).add(new T.Vector3(0, 1.5 - 0.7 * k, 0)), (k, into) => into.set(0, 0.5 + 0.1 * k, 0))
}
const toward = (id: BodyId, far: [number, number]) => {
  const at = middle(id)
  const z = at.clone().normalize().negate()
  const x = new T.Vector3(0, 1, 0).cross(z).normalize()
  return outside((k, into) => into.copy(at).addScaledVector(z, far[0] + (far[1] - far[0]) * k).addScaledVector(x, 0.5 - 0.3 * k).add(new T.Vector3(0, 0.25, 0)), (_, into) => into.copy(at).addScaledVector(x, -0.12))
}

export const JOURNEYS: Record<string, { seconds: number; make: () => Promise<Shot> }> = {
  'fuel-sunlight': { seconds: 14, make: along([
    { id: 'earth', at: 1.7, side: -520, high: -260, size: 420, tilt: [0.3, 1, 0.2] },
    { id: 'moon', at: 4.4, side: 300, high: 120, size: 130 },
    { id: 'venus', at: 7.2, side: -430, high: 90, size: 260 },
    { id: 'mars', at: 11.6, side: 420, high: -60, size: 240 },
  ], 0, 10.4, [10.2, 13.5, 26]) },
  'fuel-metal': { seconds: 15, make: along([
    { id: 'jupiter', at: 3.4, side: 760, high: 120, size: 560 },
    { id: 'saturn', at: 6.6, side: -620, high: -40, size: 330, tilt: [0.42, 0, 0.36] },
    { id: 'neptune', at: 9.4, side: 500, high: 60, size: 290 },
    { id: 'pluto', at: 13, side: -250, high: 70, size: 110, tilt: [0.2, -0.9, 0.1] },
  ], 1, 11.6, [-0.5, 5, 150]) },
  'fuel-frost': { seconds: 15, make: folds([
    suns([{ id: 'trappist', at: [330, 130, -1500], size: 170 }, { id: 'trappiste', at: [-300, -40, -760], size: 120 }], 420),
    cloud('pillars', [0.1, 0.05, 2.5], [0.16, 0.12, 1.75]),
    suns([{ id: 'kepler', at: [-420, 190, -2100], size: 210 }, { id: 'keplertwin', at: [-60, 300, -1900], size: 80 }, { id: 'twindunes', at: [390, -60, -900], size: 190 }], 380),
    cloud('ringnebula', [0.2, -0.1, 3], [0.1, -0.05, 1.95]),
    drain([-4, 7, 40], [-3, 5, 26]),
  ], 2, 3, 14) },
  'fuel-oddium': { seconds: 15, make: folds([
    cloud('phantom', [0.3, -0.2, 2.9], [0.16, -0.1, 1.9]),
    cloud('cartwheel', [-0.1, 0.1, 3.1], [0, 0, 2]),
    (h) => between()(h),
    (h) => toward('candy', [2.9, 2.1])(h),
    drain([3, 5, 34], [2, 3.4, 15]),
  ], 3, 3, 14) },
}
/** At what second each of them stands still, for whoever would rather that nothing moves. */
export const JOURNEY_STILLS: Record<string, number> = { 'fuel-sunlight': 6.2, 'fuel-metal': 5.4, 'fuel-frost': 5, 'fuel-oddium': 7.6 }
