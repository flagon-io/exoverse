/** The hatch in homes that nobody lives in: in a shed, in a garage beside a car, and behind the house. It opens after a second. */
import * as T from 'three'
import { wayDown } from '@/rules/home/hatch'
import { raise } from '@/rules/home/house'
import { original } from '@/rules/home/layout'
import { addHole, addRoom, compile, empty } from '@/rules/home/craft'
import type { Plan, Point } from '@/rules/home/plan'
import { starter } from '@/rules/home/starters'
import { buildModel } from '@/scene/homes/model'
import { buildHatch } from '@/game/lab/hatchgate'
import { still } from '@/scene/earth/land'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import { pen, Solid } from '@/engine/paint/solid'
import { lens, type Shot } from './stage'

const box = (x0: number, z0: number, x1: number, z1: number): Point[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
function withShed(): Plan {
  const plan = starter('family')
  const [x, z, w, d, t] = [24, -40, 10, 8, 0.3]
  const wall = (a: number, b: number, c: number, e: number): Plan['site']['solids'][number] => ['siding', box(x + a, z + b, x + c, z + e), 0, 7.5]
  return { ...plan, site: { ...plan.site, shed: box(x, z, x + w, z + d), shed_door: [[x + 1, z + d - t / 2], [x + 4, z + d - t / 2]],
    solids: [...plan.site.solids, ['slab', box(x, z, x + w, z + d), 0, 0.2], wall(0, 0, w, t), wall(0, 0, t, d), wall(w - t, 0, w, d), wall(0, d - t, 1, d), wall(4, d - t, w, d)] } }
}
function withGarage(): Plan {
  let c = empty('Made up')
  c = addRoom(c, { floor: 'main', x: -12, z: -12, w: 24, d: 24, finish: 'plank' })
  c = addRoom(c, { floor: 'main', x: 12, z: -10, w: 20, d: 22, finish: 'slab' })
  for (const [x, z] of [[0, 12], [12, -6]]) c = addHole(c, 'door', 'main', x, z)!
  c = { ...c, openings: [...c.openings, { floor: 'main', along: 'x', line: 12, from: 17, to: 27, sill: 0, head: 7 }], things: [
    { floor: 'main', kind: 'perennial', x: 17, z: 2, w: 5.6, d: 14.9, h: 4.8, turn: 0, up: 1 }, { floor: 'main', kind: 'toolchest', x: 28, z: -8.5, w: 4.3, d: 2, h: 5.4, turn: 0, up: 1 }] }
  const plan = compile(c)
  return { ...plan, floors: { ...plan.floors, main: { ...plan.floors.main, devices: [{ id: 'cover.garage-1', kind: 'cover', name: 'Garage door', room: 'Garage', at: [22, 12], y: 8, turn: 0, span: [17, 12, 27, 12, 7] }] } } }
}
const HOMES = { shed: withShed, garage: withGarage, yard: () => starter('family') }

/** Just enough of a neighborhood for what stands in one house. */
const alone = () => {
  const [faces, lines] = [still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), still(pen(0.8))]
  const thing = (_: string, draw: (s: Solid) => void) => { const s = new Solid(); draw(s); const o = new T.Group().add(...s.build(faces, lines)); o.children[0].castShadow = o.children[0].receiveShadow = true; return o }
  return { home: () => ({ x: 0, z: 0, turn: 0 }), things: () => [], plot: () => null, built: () => false, thing } as unknown as Neighborhood
}
export const hatchIn = (which: keyof typeof HOMES, outside: (hour: number, ground: string, shade: number) => { scene: T.Scene; sky: { tick: (at: T.Vector3, s: number) => void }; flat: T.Object3D }) => async (): Promise<Shot> => {
  const { scene, sky, flat } = outside(10, '#8fbf5a', 60)
  flat.position.y = -0.2
  const house = raise(HOMES[which](), `film.${which}.`)
  const items = original(house.plan)
  const { item } = wayDown(house, items)
  const model = await buildModel(house, 'light', {})
  model.furnish(items, false)
  model.seenFrom(20)
  model.show({ ground: true, base: true, main: true, up: false, roofs: false })
  scene.add(model.root)
  const hatch = buildHatch(alone())
  hatch.put(item)
  scene.add(hatch.root)
  const camera = lens(50, 0.5, 5000)
  const [s, c] = [Math.sin((item.turn * Math.PI) / 180), Math.cos((item.turn * Math.PI) / 180)]
  const at = (u: number, y: number, v: number) => new T.Vector3(item.x + u * c - v * s, item.y + y, item.z + u * s + v * c)
  return { scene, camera, dark: 0, reach: 60, tick(t, step) {
    camera.position.copy(at(3.6 - t * 0.5, 9.5, 9 - t * 0.7))
    camera.lookAt(at(0.4, 0, 0))
    camera.updateMatrixWorld()
    hatch.open(Math.max(0, Math.min(1, (t - 0.8) / 0.7)))
    hatch.tick(step)
    sky.tick(camera.position, step)
  } }
}
