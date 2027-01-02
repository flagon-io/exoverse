/**
 * The places off the earth, and the planets themselves, for somebody who only looks: lit as they are in the game, with everybody in them,
 * and nobody of one's own. Explore shows them (game/explore.ts), and the film studio takes its pictures there (tools/film/stage.ts).
 */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import { body, type BodyId, earthrise, indoors, type Site, siteNamed, type V3 } from '@/rules/space/planets'
import { rush, type Steps } from '@/engine/render/warm'
import { HALL } from '@/game/places/layover'
import { layTown } from '@/game/places/towns'
import { buildGlobe, earthSheet, type Globe } from '@/scene/earth/globe'
import { still } from '@/scene/earth/land'
import { BEHIND, GLOW, SISTERS } from '@/scene/kit/skies'
import { buildHeaven, sparks } from '@/scene/space/heaven'
import { buildHole, SEEN } from '@/scene/space/hole'
import { buildSurface, furnishSite, landOf, lookAt, scrap } from '@/scene/space/surface'
import { startWildlife } from '@/scene/space/wildlife'

/** Where whoever only looks is, for all that anybody there knows. */
const NOWHERE = 1e5

/** Whatever a place wants from the game: here nobody goes anywhere, and nothing makes a sound. */
export const mute = new Proxy({}, { get: () => () => 0 }) as never
export const disc = (c: string, o = 1) => new T.Mesh(new T.SphereGeometry(1, 32, 20), still(new T.MeshBasicMaterial({ color: c, fog: false, transparent: o < 1, opacity: o, depthWrite: o === 1 })))
/** The washes of the sky, and what shines in them. */
export function stars(seed = 77, many = 2600, washes = 1) {
  const roll = dice(seed)
  const root = new T.Group().add(sparks(260, seed))
  if (washes) { const h = buildHeaven(); h.set(new T.Vector3(), washes); root.add(h.mesh) }
  ;[['#8d8ac0', 2, 0.7], ['#d9d4f2', 3, 0.24], ['#fff6d8', 5, 0.06]].forEach(([color, size, share]) => {
    const p = Array.from({ length: many * (share as number) }, () => new T.Vector3().setFromSphericalCoords(9000, Math.acos(roll() * 2 - 1), roll() * Math.PI * 2))
    const o = new T.Points(new T.BufferGeometry().setFromPoints(p), still(new T.PointsMaterial({ color: color as string, size: size as number, sizeAttenuation: false, fog: false, depthTest: false, depthWrite: false })))
    o.renderOrder = -100
    o.frustumCulled = false
    root.add(o)
  })
  return root
}
/** A place off the earth, lit as it is in the game: see land() in voyage.ts. */
export function* layPlace(id: string | Site, { shade = 110, sunny, watched }: { /** How far around the middle of the picture shadows fall. */ shade?: number; sunny?: V3; /** Somebody looks at it from somewhere else, and is not there: nothing there happens because of them. */ watched?: true } = {}) {
  const site = typeof id === 'string' ? siteNamed(id)! : id
  const look = lookAt(site)
  const seed = [...site.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7)
  const land = landOf(site.on, seed, site.town && 240)
  yield
  const scene = new T.Scene()
  const color = new T.Color(look.sky ?? '#07060f')
  scene.background = color
  if (look.haze) scene.fog = new T.Fog(color, ...look.haze)
  const inside = indoors(site.on)
  const toSun = new T.Vector3(...(sunny ?? (site.on === 'diner' ? GLOW : look.way ? look.way : inside ? [0.22, 1, 0.3] : [0.7, look.sky ? 0.62 : 0.42, 0.55]))).normalize()
  const sun = new T.DirectionalLight(look.sun, Math.PI * (site.night ? 0.3 : 1.05))
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -shade, right: shade, top: shade, bottom: -shade, near: 10, far: 900 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.35
  const pocket = !!body(site.on).pocket
  scene.add(sun, sun.target, site.on === 'sun' ? new T.HemisphereLight('#ffb27a', '#ff8a4a', Math.PI * 0.62) : inside ? new T.HemisphereLight('#e4ecff', '#e8d6bc', Math.PI * 0.62) : look.air ? new T.HemisphereLight(...look.air, Math.PI * 0.62) : pocket ? new T.HemisphereLight('#cfdcff', '#b9a68c', Math.PI * 0.5) : new T.HemisphereLight(look.sky ?? '#7f86c0', look.low, Math.PI * (look.sky ? 0.5 : 0.24)))
  const ground = buildSurface(site.on, land, seed, (x, z) => pocket || Math.hypot(x, z + 90) < 190 || !!town?.swept(x, z))
  scene.add(ground.root)
  ground.root.visible = !inside && !body(site.on).hollow
  furnishSite(site, land, ground.root)
  const eyes = watched ? { x: NOWHERE, y: 5.4, z: NOWHERE, yaw: 0 } : { x: 0, z: 0, yaw: 0 }
  yield
  const town = yield* layTown(scene, site, land, { go: () => {}, home: () => {}, leave: () => {}, to: () => {}, sound: mute, eyes: () => eyes as never, who: 1, watched })
  yield
  const wildlife = body(site.on).world?.green ? startWildlife(scene, body(site.on), land, seed, () => false, new Set()) : null
  const [sky, globes]: [T.Object3D[], Globe[]] = [[], []]
  /** Hangs something in the sky. */
  const far = (o: T.Object3D, way: T.Vector3 | V3, r: number) => {
    const g = new T.Group().add(o)
    o.position.copy(way instanceof T.Vector3 ? way : new T.Vector3(...way).normalize()).multiplyScalar(8000)
    o.scale.setScalar(r)
    g.renderOrder = -50
    scene.add(g)
    sky.push(g)
    return o
  }
  const globe = (name: Parameters<typeof body>[0], way: V3, r: number) => {
    const g = buildGlobe(body(name))
    g.light(toSun)
    globes.push(g)
    far(g.root, way, r)
    return g
  }
  for (const o of town?.sky ?? []) scene.add(o), sky.push(o)
  if (!look.sky || site.on === 'plaza' || inside) { const s = stars(77, 2600, look.sky ? 0 : 1); scene.add(s); sky.push(s) }
  if (!pocket && !site.night && site.on !== 'diner' && site.on !== 'sun') far(disc('#fffbe6'), toSun, 150), look.sky && far(disc('#fff0b0', 0.25), toSun, 330)
  const pit = site.on === 'diner' ? buildHole() : null
  if (pit) scene.add(pit.mesh)
  if (site.on === 'plaza') for (const [x, y, z, r, c] of [[-0.45, 0.5, -0.74, 620, '#ff7ab5'], [0.5, 0.38, -0.78, 380, '#3cc8d8'], [-0.9, 0.22, -0.3, 260, '#ffb84a'], [0.9, 0.5, 0.2, 480, '#8a6bff']] as const) {
    const way = new T.Vector3(x, y, z).normalize()
    far(disc(c, 0.32), way, r)
    far(disc('#ffffff', 0.5), way.clone().add(new T.Vector3(-0.028, 0.032, 0).multiplyScalar(r / 480)).normalize(), r * 0.16)
  }
  if (id === 'layover') { const g = buildGlobe(body('moon')); g.light(new T.Vector3(-0.5, 0.35, 0.9).normalize()); globes.push(g); far(g.root, [...BEHIND], 2500) }
  if (site.on === 'twindunes') far(disc('#ffb27a'), toSun.clone().add(new T.Vector3(-0.16, -0.12, 0.1)).normalize(), 58), globe('keplerb', [-0.62, 0.34, -0.7], 1500)
  if (site.on === 'trappiste') for (const [x, y, z, r, c] of SISTERS) far(disc(c), [x, y, z], r * 1.6)
  if (site.on === 'moon') { const { up, way } = earthrise(site); globe('earth', [Math.sin(way) * Math.cos(up), Math.sin(up), -Math.cos(way) * Math.cos(up)], 430) }
  let laid = false
  return {
    scene, land, sun, town, far, globe, globes, toSun, ground,
    /** After the camera has moved. focus: where shadows are wanted. */
    tick(camera: T.PerspectiveCamera, seconds: number, focus: [number, number]) {
      const p = camera.position
      const [x, z] = focus
      ground.at(x, z, !laid)
      laid = true
      if (!watched) Object.assign(eyes, { x: p.x, z: p.z })
      town?.tick(eyes.x, eyes.z, seconds, false)
      wildlife?.tick(x, z, seconds, false)
      sun.target.position.set(x, land.height(x, z), z)
      sun.position.copy(sun.target.position).addScaledVector(toSun, 420)
      sun.target.updateMatrixWorld()
      for (const o of sky) o.position.copy(p)
      for (const g of globes) g.live(seconds, p), (g.mesh.rotation.y += seconds * 0.02)
      pit?.set(watched ? SEEN.low : SEEN.from, camera, seconds, SEEN.up, SEEN.lies)
    },
    dispose() {
      town?.dispose()
      wildlife?.dispose()
      for (const g of globes) g.dispose()
      sun.dispose()
      ;[...scene.children].forEach(scrap)
    },
  }
}

export const place = (id: string | Site, more?: Parameters<typeof layPlace>[1]) => rush(layPlace(id, more))

/** What is looked at. */
export type Outlook = {
  scene: T.Scene
  /** How dark it is, for the ink, and how far that goes. */ dark: number; reach: number
  /** Where one looks from first, and at what. */ from: V3; to: V3
  /** How close to it one gets, and how far off. */ least: number; most: number
  /** How far around it one gets to either side, and how far down, both in radians from where one looks first and from straight above. */ side?: number; lean?: number
  /** How far from its middle one can look at something. */ roam?: { x: number; z: number; r: number }
  /** Keeps whoever looks inside of it, where there is nothing to see from outside. */ room?: (p: T.Vector3) => void
  /** Where the ground is that one looks at. None: one flies about, up and down as well. fixed: one goes around it, and nowhere else. */ ground: ((x: number, z: number) => number) | null; fixed?: true
  tick: (camera: T.PerspectiveCamera, seconds: number, focus: T.Vector3) => void
  dispose: () => void
}
/** Into the hall of the Layover: under its vault, over its floor, and between its two ends. */
function hall(p: T.Vector3) {
  const { W, N, S, spring, top } = HALL
  p.y = Math.max(5, Math.min(top - 12, p.y))
  const half = (p.y > spring ? W * Math.sqrt(1 - ((p.y - spring) / (top - spring)) ** 2) : W) - 9
  p.x = Math.max(-half, Math.min(half, p.x))
  p.z = Math.max(N + 10, Math.min(S - 7, p.z))
}
/** Where one gets the best look at each of them. Whatever isn't here is seen from over its landing. */
type View = [from: V3, to: V3, most?: number, more?: Pick<Outlook, 'side' | 'lean' | 'room'> & { /** How far one can wander from there, in feet. */ far?: number }]
const VIEWS: Record<string, View> = {
  umbra: [[240, 150, 330], [0, 10, -120]], plaza: [[4, 46, 62], [0, 34, -112], 150, { side: 0.24, lean: 1.45, far: 50 }], dunes: [[150, 90, 60], [-10, 14, -110], 520, { lean: 1.36 }], thursday: [[14, 34, -34], [0, 20, -160], 620, { lean: 1.38, far: 330 }],
  laststop: [[30, 66, 206], [-26, 30, -60], 620, { lean: 1.5, far: 460 }], sugarfall: [[-190, 120, 40], [20, 14, -150], 620, { lean: 1.36, far: 360 }], draft: [[6, 40, 34], [0, 26, -130], 520, { lean: 1.38 }], exo: [[6, 50, 50], [0, 34, -120]],
  layover: [[0, 30, 6], [2, 18, -96], 150, { room: hall, lean: 1.75 }], lostfound: [[90, 74, 120], [-20, 14, -110], 760, { lean: 1.42, far: 760 }], downstairs: [[0, 14, 30], [0, -24, -130], 190, { side: 0.34, lean: 1.5, far: 40 }], weekend: [[96, 54, 190], [0, 20, 0], 620, { far: 160 }],
  tycho: [[-34, 20, 6], [0, 5, -46]], apollo11: [[34, 18, 30], [4, 4, -14]], trappiste: [[-62, 30, 34], [0, 12, -62]],
}
/** One of the places. */
export function* lookAtPlace(id: string): Steps<Outlook> {
  const site = siteNamed(id)!
  const p = yield* layPlace(site, { shade: 200, watched: true })
  const inside = indoors(site.on) || !!body(site.on).hollow
  const [from, to, most = inside ? 260 : 520, { far = 420, ...more } = {}] = VIEWS[id] ?? [[70, 46, 50], [0, 6, -50]]
  const up = inside ? 0 : p.land.height(to[0], to[2])
  return {
    scene: p.scene, dark: lookAt(site).sky ? 0.2 : 0.6, reach: 300, from: [from[0], from[1] + up, from[2]], to: [to[0], to[1] + up, to[2]], least: 14, most, ...more, roam: { x: to[0], z: to[2], r: far },
    ground: inside ? null : (x, z) => p.land.height(x, z), tick: (camera, seconds, { x, z }) => p.tick(camera, seconds, [x, z]), dispose: p.dispose,
  }
}
/** A planet or a star, as large as a hill, and what goes around it closest by. */
export function* lookAtGlobe(id: BodyId): Steps<Outlook> {
  const R = 100
  const scene = new T.Scene()
  const toSun = new T.Vector3(0.75, 0.32, 0.62).normalize()
  const sun = new T.DirectionalLight('#fff3dc', Math.PI * 1.05)
  sun.position.copy(toSun).multiplyScalar(500)
  scene.background = new T.Color('#07060f')
  const sky = stars(11, 3200)
  scene.add(sun, new T.AmbientLight('#8c94d8', Math.PI * 0.4), sky)
  yield
  const all = [[id, [0, 0, 0], R], ...(id === 'earth' ? [['moon', [-420, 60, -560], R * 0.27]] : [])] as [BodyId, V3, number][]
  let gone = false
  const globes = all.map(([id, at, r]) => {
    const g = buildGlobe(body(id))
    g.root.position.set(...at)
    g.root.scale.setScalar(r)
    g.root.rotation.z = -(Math.min(40, body(id).tilt % 90) * Math.PI) / 180
    g.light(toSun)
    g.near(1)
    if (id === 'earth') void earthSheet().then((c) => { if (c && !gone) g.redraw(c) })
    scene.add(g.root)
    return g
  })
  const wide = body(id).rings?.[1] ?? 1
  const off = wide > 1 ? 6.4 : body(id).star ? 5 : 3.1
  return {
    scene, dark: 1, reach: 9000, from: [R * off * 0.3, R * off * 0.24, R * off * 0.92], to: [0, 0, 0], least: R * 1.25, most: R * 12, ground: null, fixed: true,
    tick(camera, seconds) {
      sky.position.copy(camera.position)
      for (const g of globes) g.live(seconds, camera.position), (g.mesh.rotation.y += seconds * 0.02)
    },
    dispose() { gone = true; for (const g of globes) g.dispose(); [...scene.children].forEach(scrap) },
  }
}
