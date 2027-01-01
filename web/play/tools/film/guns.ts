/**
 * Portal guns, to judge them by and for the site: the shots `guns` (all of them) and `gun` (one's own, close). In the console of the film studio:
 * `const g = await import('/guns.ts')`, then `g.sides('own')`, `g.steps()`, `g.all()`, `g.eyes('old')`. Nothing of those is saved.
 */
import * as T from 'three'
import { BODIES, type Body, ON_CUTTER, ON_GUN } from '@/rules/things/guns'
import { PLAIN } from '@/rules/people/looks'
import type { Part } from '@/rules/story/story'
import { buildGun, type Shown, shown } from '@/scene/things/guns/gun'
import { buildBlaster } from '@/game/hands/guns/blaster'
import { buildCutter } from '@/game/hands/guns/cutter'
import { fist } from '@/game/hands/guns/hold'
import type { Role } from '@/scene/people/cast'
import { startGather } from '@/game/hands/gather'
import { still } from '@/scene/earth/land'
import { buildPerson, type Person } from '@/scene/people/person'
import { pen } from '@/engine/paint/solid'
import { startHand } from '@/game/hands/tools'
import { mute } from './stage'
import { type Shot, studio } from './studio'

const paint = () => [still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), still(pen(0.9))] as const
export const ALL: Part[] = [...ON_GUN, ...ON_CUTTER]
type Drawn = Body | 'blaster' | 'cutter'
type One = { root: T.Object3D; tick: (s: number) => void; dispose: () => void; gun?: ReturnType<typeof buildGun> }
const of = (body: Drawn, kit: Part[], color?: string, left?: number): One => {
  const [faces, lines] = paint()
  if (body === 'blaster') { const b = buildBlaster(faces, lines); return { root: b.root, tick: b.tick, dispose: b.dispose } }
  if (body === 'cutter') { const b = buildCutter(faces, lines, () => ({ kit })); return { root: b.root, tick: (s) => b.tick(s, 0, { cutting: left === 1 }), dispose: b.dispose } }
  const gun = buildGun(faces, lines, shown(body, kit, color, left))
  return { root: gun.root, tick: (s) => gun.tick(s, 0), dispose: gun.dispose, gun }
}
const lights = (scene: T.Scene) => { const sun = new T.DirectionalLight('#fff3dc', Math.PI * 0.95); sun.position.set(-3, 6, 5); scene.add(sun, new T.HemisphereLight('#dfe2ff', '#a08fb0', Math.PI * 0.55)) }
/** From the left side, as one holds it: 0 is from the side, a quarter turn from behind. */
export async function sheet(all: { name: string; make: () => One; turn?: number; up?: number; charge?: number; close?: number }[], { columns = 3, size = [960, 640] } = {}) {
  const cam = studio(size[0], size[1])
  const page = document.getElementById('sheet')!
  page.replaceChildren()
  page.style.gridTemplateColumns = `repeat(${columns}, 1fr)`
  for (const o of all) {
    const m = o.make()
    const scene = new T.Scene()
    scene.background = new T.Color('#b9c4ee')
    lights(scene)
    const hang = new T.Group().add(m.root)
    m.root.position.set(0, 0.02, 0.22)
    scene.add(hang)
    const camera = new T.PerspectiveCamera(24, size[0] / size[1], 0.05, 50)
    const a = -Math.PI / 2 + (o.turn ?? 0)
    camera.position.set(Math.sin(a) * 3.1 * (o.close ?? 1), 0.1 + (o.up ?? 0.35) * 2.6, Math.cos(a) * 3.1 * (o.close ?? 1))
    camera.lookAt(0, 0.0, 0)
    for (let t = 0; t < 1.2; t += 1 / 30) m.tick(1 / 30)
    if (o.charge) { m.gun?.charge(o.charge); for (let i = 0; i < 9; i++) m.tick(1 / 30) }
    cam.draw({ scene, camera, dark: 0, reach: 20, tick: () => {} } as Shot, 0, 0)
    const c = Object.assign(document.createElement('canvas'), { width: size[0], height: size[1], title: o.name })
    const p = c.getContext('2d')!
    p.drawImage(cam.canvas, 0, 0)
    p.font = '24px sans-serif'; p.fillStyle = '#1d1526'; p.fillText(o.name, 12, 30)
    page.append(c)
    m.dispose()
  }
  cam.renderer.dispose()
  cam.renderer.forceContextLoss()
  return all.length
}
export const sides = (body: Drawn, kit: Part[] = ALL) => sheet([['left', 0, 0.2], ['three quarters', 0.75, 0.4], ['front', -0.9, 0.25], ['right', Math.PI, 0.2], ['behind', 1.3, 0.55], ['charging', -0.5, 0.2]].map(([name, turn, up]) => ({ name: `${body}, ${name}`, turn: turn as number, up: up as number, charge: name === 'charging' ? 1 : 0, make: () => of(body, kit) })))
/** Tilda's, from the first day on. */
export const steps = (body: Body = 'old', turn = 0.35) => sheet([[], ...ON_GUN.map((_, i) => ON_GUN.slice(0, i + 1) as Part[])].map((kit) => ({ name: kit.length ? `and ${kit.at(-1)}` : body, turn, make: () => of(body, kit) })))
export const all = (turn = 0.3, kit = ALL) => sheet([...BODIES, 'blaster' as const, 'cutter' as const].map((b) => ({ name: b, turn, make: () => of(b, kit) })))
export const bare = (turn = 0.3) => all(turn, ['door'])
/** As one sees it out of one's own eyes. */
export async function eyes(bodies: (Drawn)[] = ['old', 'own'], kit: Part[] = ALL, looks: Partial<typeof PLAIN> = {}, size = [1280, 720], color?: string, left?: number, at_: [number, number, number] = [0.27, -0.36, -0.72], turn_: [number, number, number] = [0, 0.2, 0.03]) {
  const cam = studio(size[0], size[1])
  const page = document.getElementById('sheet')!
  page.replaceChildren()
  page.style.gridTemplateColumns = 'repeat(2, 1fr)'
  for (const b of bodies) {
    const scene = new T.Scene()
    scene.background = new T.Color('#b9c4ee')
    lights(scene)
    const m = of(b, kit, color, left)
    m.root.add(fist({ ...PLAIN, ...looks }, ...paint(), b === 'cutter' ? 'bar' : false))
    m.root.scale.setScalar(0.5)
    if (b === 'cutter') m.root.position.set(...at_)
    else m.root.position.set(0.285, -0.25, -0.68)
    m.root.rotation.set(...turn_, 'YXZ')
    scene.add(m.root)
    for (let t = 0; t < 1.2; t += 1 / 30) m.tick(1 / 30)
    const camera = new T.PerspectiveCamera(58, size[0] / size[1], 0.3, 50)
    cam.draw({ scene, camera, dark: 0, reach: 20, tick: () => {} } as Shot, 0, 0)
    const c = Object.assign(document.createElement('canvas'), { width: size[0], height: size[1], title: b })
    c.getContext('2d')!.drawImage(cam.canvas, 0, 0)
    page.append(c)
    m.dispose()
  }
  cam.renderer.dispose()
  cam.renderer.forceContextLoss()
}
/** The cutter at work, as one sees it: taken in hand, idle, walking, and through a stone until that comes loose. at: the seconds of each picture. */
export async function cuts(at: number[], kit: Part[] = [], size = [1280, 720]) {
  const cam = studio(size[0], size[1])
  const page = document.getElementById('sheet')!
  page.replaceChildren()
  page.style.gridTemplateColumns = 'repeat(3, 1fr)'
  const scene = new T.Scene()
  scene.background = new T.Color('#b9c4ee')
  lights(scene)
  const stone = new T.Mesh(new T.IcosahedronGeometry(1.1, 1), new T.MeshLambertMaterial({ color: '#8d93a8', flatShading: true }))
  stone.position.set(0.2, 4.6, -8)
  scene.add(stone)
  const camera = new T.PerspectiveCamera(58, size[0] / size[1], 0.3, 50)
  camera.position.set(0, 5.4, 0)
  camera.lookAt(stone.position)
  const [yaw, pitch] = [camera.rotation.y, new T.Euler().setFromQuaternion(camera.quaternion, 'YXZ').x]
  const hand = startHand(() => scene, undefined, shown('old', kit))
  const gather = startGather(scene, mute)
  const way = camera.getWorldDirection(new T.Vector3())
  let done = false
  for (let t = 0, i = 0; i < at.length; t += 1 / 60) {
    const moving = t > 0.8 && t < 1.4 ? 9 : 0
    hand.tick(1 / 60, 'cutter', { ...camera.position, yaw, pitch }, true, null, moving)
    const on = gather.tick(1 / 60, { tip: hand.tip, eye: camera.position, way, reach: 14, fast: false, calm: false, on: t > 1.6 && !done }, done ? [] : [{ id: 'stone', x: stone.position.x, y: stone.position.y, z: stone.position.z, r: 1.1, size: 2.4, gives: {}, color: '#8d93a8', name: 'Stone' }], () => { done = true; stone.visible = false })
    hand.cuts(on)
    if (t < at[i]) continue
    i++
    cam.draw({ scene, camera, dark: 0, reach: 20, tick: () => {} } as Shot, 0, 0)
    const c = Object.assign(document.createElement('canvas'), { width: size[0], height: size[1], title: String(t) })
    c.getContext('2d')!.drawImage(cam.canvas, 0, 0)
    page.append(c)
  }
  hand.dispose(); gather.dispose()
  cam.renderer.dispose()
  cam.renderer.forceContextLoss()
}
export type { Shown }

// ---------- in somebody's hand ----------
type How = 'stand' | 'walk' | 'run' | 'up' | 'down' | 'shot' | 'sit' | 'wave' | 'talk'
const HOWS: Record<How, (p: Person) => void> = {
  stand: (p) => { for (let i = 0; i < 6; i++) p.stride(0.1, 0, true); p.hold(0) },
  walk: (p) => { for (let i = 0; i < 13; i++) p.stride(0.05, 5, true); p.hold(0) },
  run: (p) => { for (let i = 0; i < 16; i++) p.stride(0.05, 16, true); p.hold(0) },
  up: (p) => { p.stride(0.4, 0, true); p.hold(0.9) },
  down: (p) => { p.stride(0.4, 0, true); p.hold(-0.8) },
  shot: (p) => { p.stride(0.4, 0, true); p.hold(0, 1.6) },
  sit: (p) => p.sit(), wave: (p) => { for (let i = 0; i < 7; i++) p.wave(0.05) }, talk: (p) => { for (let i = 0; i < 9; i++) p.stride(0.1, 0, true), p.talk(true) },
}
/** Each in a hand, large: how it is held, from where, and by whom. */
export async function held(all: { body: Drawn; how?: How; turn?: number; who?: Partial<typeof PLAIN> | Role; up?: number; close?: number; kit?: Part[]; at?: number }[], columns = 4, size: [number, number] = [640, 640]) {
  const cam = studio(...size)
  const page = document.getElementById('sheet')!
  page.replaceChildren()
  page.style.gridTemplateColumns = `repeat(${columns}, 1fr)`
  for (const o of all) {
    const scene = new T.Scene()
    scene.background = new T.Color('#b9c4ee')
    lights(scene)
    const p = buildPerson('#fffdf5', o.who && 'looks' in o.who ? (o.who as Role) : { ...PLAIN, ...(o.who as object) })
    const m = of(o.body, o.kit ?? ALL)
    m.tick(1)
    p.carry(m.root, o.body === 'cutter' ? 'bar' : o.body === 'haul' ? 'two' : 'grip')
    HOWS[o.how ?? 'stand'](p)
    scene.add(p.root)
    m.tick(0.03)
    const camera = new T.PerspectiveCamera(24, size[0] / size[1], 0.05, 80)
    const [a, far] = [Math.PI + (o.turn ?? 0), 9 * (o.close ?? 1)]
    const y = o.at ?? 3.9
    camera.position.set(Math.sin(a) * far, y + (o.up ?? 0.12) * far, Math.cos(a) * far)
    camera.lookAt(Math.sin(a) * -0.0, y, -0.55)
    cam.draw({ scene, camera, dark: 0, reach: 20, tick: () => {} } as Shot, 0, 0)
    const c = Object.assign(document.createElement('canvas'), { width: size[0], height: size[1], title: o.body })
    const g = c.getContext('2d')!
    g.drawImage(cam.canvas, 0, 0)
    g.font = '22px sans-serif'; g.fillStyle = '#1d1526'; g.fillText(`${o.body}, ${o.how ?? 'stand'}`, 10, 28)
    page.append(c)
    p.dispose(); m.dispose()
  }
  cam.renderer.dispose()
  cam.renderer.forceContextLoss()
}
/** From the front, both sides and behind. */
export const around = (body: Drawn, how: How = 'stand', who?: Partial<typeof PLAIN> | Role) => [0.35, Math.PI / 2, -Math.PI / 2, Math.PI - 0.5].map((turn) => ({ body, how, who, turn }))

// ---------- for the site ----------
/** A room with nothing in it but light, in the colors of a comic book: a wall in dots, and a floor. */
function stage(tone: string, dot: string) {
  const scene = new T.Scene()
  scene.background = new T.Color(tone)
  const sun = new T.DirectionalLight('#fff3dc', Math.PI)
  sun.position.set(-4, 7, 6)
  scene.add(sun, new T.HemisphereLight('#dfe2ff', '#8a7ab8', Math.PI * 0.5))
  const spots = new T.InstancedMesh(new T.CircleGeometry(0.05, 14), still(new T.MeshBasicMaterial({ color: dot })), 60 * 34)
  const [m, s] = [new T.Matrix4(), new T.Vector3()]
  // larger toward the lower right, as a printer would do it
  for (let i = 0; i < 60; i++) for (let k = 0; k < 34; k++) spots.setMatrixAt(i * 34 + k, m.compose(s.set((i - 30) * 0.2 + (k % 2) * 0.1, (k - 17) * 0.17, -3), new T.Quaternion(), new T.Vector3().setScalar(Math.max(0.01, 0.35 + (i - 30) * 0.02 - (k - 17) * 0.035))))
  scene.add(spots)
  return scene
}
const hang = (scene: T.Scene, o: One, x: number, y: number, z: number, size: number) => { const g = new T.Group().add(o.root); o.root.position.set(0, 0.02, 0.2); g.position.set(x, y, z); g.scale.setScalar(size); scene.add(g); return g }
/** One's own, close: it turns a little, takes a breath, and shoots. */
export function hero(): Shot {
  const scene = stage('#ffb52e', '#e9a01c')
  const o = of('own', ['blade', 'door', 'coil'], '#7bff4a', 19)
  const g = hang(scene, o, 0.02, 0.09, 0, 1)
  const camera = new T.PerspectiveCamera(26, 16 / 9, 0.05, 60)
  camera.position.set(0, 0.12, 2.6)
  camera.lookAt(0, 0.0, 0)
  let shot = false
  return { scene, camera, dark: 0, reach: 20, tick(at, s) {
    const t = at % 6
    // it points to the left
    g.rotation.set(0.05, Math.PI / 2 + 0.32 * Math.cos((t / 6) * Math.PI * 2) + 0.1, 0.12 + Math.sin((t / 6) * Math.PI * 2) * 0.05, 'ZYX')
    const k = t > 3.6 && t < 4.4 ? (t - 3.6) / 0.8 : 0
    if (k) (shot = true), o.gun!.charge(k)
    else if (shot) (shot = false), o.gun!.fire()
    o.tick(s)
  } }
}
/** All of them on one wall, each on its own hook. */
export function wall(): Shot {
  const scene = stage('#241d4a', '#30275f')
  const all: [Drawn, number, number, string][] = [['heron', -1.5, 0.8, '#7bff4a'], ['old', 0, 0.8, '#5fe6c0'], ['exact', 1.5, 0.8, '#b25cff'], ['clause', -1.5, 0, '#ffc93a'], ['own', 0, 0, '#7bff4a'], ['haul', 1.5, 0, '#7bff4a'], ['taffy', -0.8, -0.8, '#b25cff'], ['blaster', 0.8, -0.8, '']]
  const ones = all.map(([b, x, y, color], i) => { const o = of(b, b === 'old' ? ['blade'] : ['blade', 'door', ...(i % 2 ? ['lens' as const] : ['coil' as const])], color, 17); const g = hang(scene, o, x, y, 0, 1); return { o, g, i } })
  const camera = new T.PerspectiveCamera(32, 16 / 9, 0.05, 60)
  return { scene, camera, dark: 0, reach: 20, tick(at, s) {
    camera.position.set(Math.sin((at / 6) * Math.PI * 2) * 0.25, 0.1, 5.2)
    camera.lookAt(0, 0, 0)
    for (const { o, g, i } of ones) { g.rotation.set(0.04, Math.PI / 2 + 0.22 * Math.sin((at / 6) * Math.PI * 2 + i * 0.8) + 0.18, 0.1, 'ZYX'); o.tick(s) }
  } }
}
