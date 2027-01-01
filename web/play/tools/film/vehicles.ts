/**
 * Everything on wheels, to judge it by: next to a person of 5 feet 10 and a front door, from the side, from the front and from behind. In the console
 * of the film studio: `const v = await import('/vehicles.ts')`, then `await v.sheet()`, `await v.sheet(['van'])`. Nothing of it is saved.
 */
import * as T from 'three'
import { onWheels } from '@/rules/things/cars'
import { type Ride, RIDES, STREET } from '@/rules/things/vehicles'
import { still } from '@/scene/earth/land'
import { buildPerson } from '@/scene/people/person'
import { finePen, mix, Solid } from '@/engine/paint/solid'
import { type Shot, studio } from './studio'

type One = { name: string; kind: string; size: [w: number, d: number, h: number]; paint: string }
const PAINT = ['#4f8fc4', '#7fa352', '#d9a441', '#e07f3a', '#4aa38c', '#8d86a0', '#34566f']
const OWN: Partial<Record<Ride, string>> = { cart: '#f7f3e6', moto: '#e7c06f', sport: '#8fc0d8', van: '#f4f0e4', monster: '#a8cf9d' }
export const ALL: One[] = [
  ...(Object.keys(RIDES) as Ride[]).map((kind): One => ({ name: RIDES[kind].name, kind, size: RIDES[kind].size, paint: OWN[kind] ?? '#cf5a45' })),
  ...Object.entries(STREET).map(([name, { size }], i): One => ({ name: `Street: ${name}`, kind: 'car', size, paint: PAINT[i % PAINT.length] })),
]
const color = (t: unknown, paint: string) => (typeof t === 'string' && t.startsWith('#') ? new T.Color(t) : t === 0.03 ? new T.Color(paint) : typeof t === 'number' ? mix(new T.Color('#f6f1e6'), new T.Color('#2b2a3a'), t) : new T.Color('#2b2a3a'))
const paints = () => [still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), still(finePen(0.8, [35, 105]))] as const
export function draw(o: One, far = false) {
  const s = new Solid()
  const [w, d, h] = o.size
  for (const p of onWheels(o.kind, w, h, d, far)) s.part(p, 0, 0, 0, 0, color(p.tone, o.paint))
  const g = new T.Group().add(...s.build(...paints()))
  g.traverse((m) => { if (m instanceof T.Mesh) m.castShadow = m.receiveShadow = true })
  return { root: g, triangles: Math.round(s.size) }
}
/** One picture: a row for each, seen from three sides. */
export async function sheet(kinds?: string[], { cell = [620, 330], views = [[Math.PI / 2, 0.04], [0.62, 0.22], [Math.PI - 0.62, 0.22]], close = 1, far = false }: { cell?: [number, number]; views?: number[][]; close?: number; far?: boolean } = {}) {
  const all = ALL.filter((o) => !kinds || kinds.includes(o.kind) || kinds.includes(o.name))
  const cam = studio(cell[0], cell[1])
  const c = Object.assign(document.createElement('canvas'), { width: cell[0] * views.length, height: cell[1] * all.length })
  const p = c.getContext('2d')!
  for (const [i, o] of all.entries()) {
    const { root, triangles } = draw(o, far)
    const scene = new T.Scene()
    scene.background = new T.Color('#c3cdf0')
    const sun = new T.DirectionalLight('#fff3dc', Math.PI * 0.95)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 120 })
    Object.assign(sun.shadow, { bias: -0.0006, normalBias: 0.05 })
    const floor = new T.Mesh(new T.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), still(new T.MeshLambertMaterial({ color: '#a9adb8' })))
    floor.receiveShadow = true
    const me = buildPerson('#fffdf5')
    const tall = new T.Box3().setFromObject(me.root)
    me.root.scale.setScalar(5.83 / (tall.max.y - tall.min.y))
    const door = new Solid()
    door.prism([[-1.7, -0.2], [1.7, -0.2], [1.7, 0.1], [-1.7, 0.1]], 0, 6.95, new T.Color('#f4ecdc'))
    door.prism([[-1.5, 0], [1.5, 0], [1.5, 0.16], [-1.5, 0.16]], 0, 6.67, new T.Color('#9c4a3c'))
    const frame = new T.Group().add(...door.build(...paints()))
    scene.add(sun, sun.target, new T.HemisphereLight('#dfe2ff', '#a08fb0', Math.PI * 0.55), floor, root, me.root, frame)
    for (const [k, [turn, up]] of views.entries()) {
      const camera = new T.PerspectiveCamera(14, cell[0] / cell[1], 1, 400)
      const far = 88 / close
      const [sx, sz] = [Math.sin(turn), Math.cos(turn)]
      camera.position.set(sx * far * Math.cos(up), 3.4 + far * Math.sin(up), sz * far * Math.cos(up))
      camera.lookAt(0, 3.4, 0)
      sun.position.set(sx * 20 - sz * 14, 34, sz * 20 + sx * 14)
      // both stand at the left and right ends of the picture, beside it
      const beside = Math.abs(Math.sin(turn)) * o.size[1] / 2 + Math.abs(Math.cos(turn)) * o.size[0] / 2
      me.root.position.set(-sz * (beside + 1.8), 0, sx * (beside + 1.8))
      frame.position.set(sz * (beside + 2.6), 0, -sx * (beside + 2.6))
      me.root.rotation.y = turn + Math.PI
      frame.rotation.y = turn
      cam.draw({ scene, camera, dark: 0, reach: 200, tick: () => {} } as Shot, 0, 0)
      p.drawImage(cam.canvas, k * cell[0], i * cell[1])
    }
    p.font = '20px sans-serif'
    p.fillStyle = '#1d1526'
    p.fillText(`${o.name}: ${o.size.join(' x ')} ft, ${triangles} triangles`, 10, i * cell[1] + 24)
    me.dispose()
    scene.traverse((m) => { if ('geometry' in m) (m as T.Mesh).geometry.dispose() })
  }
  cam.renderer.dispose()
  cam.renderer.forceContextLoss()
  document.getElementById('sheet')!.replaceChildren(c)
  return c
}
/** Each as it is up close, and as it is from afar, in the size at which one becomes the other in the game: nobody should find the difference. zoom: how much larger it is shown. */
export async function swap({ feet = 170, zoom = 3 } = {}) {
  const [w, h] = [1920, 1080]
  const cam = studio(w, h)
  const c = Object.assign(document.createElement('canvas'), { width: 1500, height: Math.ceil(ALL.length / 2) * 170 })
  const p = c.getContext('2d')!
  p.imageSmoothingEnabled = false
  for (const [i, o] of ALL.entries()) for (const far of [false, true]) {
    const { root } = draw(o, far)
    const scene = new T.Scene()
    scene.background = new T.Color('#a9adb8')
    const sun = new T.DirectionalLight('#fff3dc', Math.PI * 0.95)
    sun.position.set(30, 40, 20)
    scene.add(sun, new T.HemisphereLight('#dfe2ff', '#a08fb0', Math.PI * 0.55), root)
    const camera = new T.PerspectiveCamera(60, w / h, 1, 400)
    const turn = 0.8 + (i % 4) * 0.8
    camera.position.set(Math.sin(turn) * feet, 12, Math.cos(turn) * feet)
    camera.lookAt(0, 3, 0)
    cam.draw({ scene, camera, dark: 0, reach: 90, tick: () => {} } as Shot, 0, 0)
    const [cw, ch] = [360 / zoom, 165 / zoom]
    p.drawImage(cam.canvas, w / 2 - cw / 2, h / 2 - ch / 2, cw, ch, (i % 2) * 750 + (far ? 370 : 0), Math.floor(i / 2) * 170, 360, 165)
  }
  cam.renderer.dispose()
  cam.renderer.forceContextLoss()
  document.getElementById('sheet')!.replaceChildren(c)
  return c
}
/** What each costs: its triangles up close and from afar. */
export const cost = () => ALL.map((o) => [o.name, draw(o).triangles, draw(o, true).triangles] as const)
