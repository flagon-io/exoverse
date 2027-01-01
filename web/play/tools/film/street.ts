/** A street that is nowhere: our starter homes next to each other on some morning, before anything has happened. */
import * as T from 'three'
import { type Item, original } from '@/rules/home/layout'
import { raise } from '@/rules/home/house'
import { type HOMES, starter } from '@/rules/home/starters'
import { rideOf } from '@/rules/things/vehicles'
import { bush, tree } from '@/scene/homes/foliage'
import { still } from '@/scene/earth/land'
import { buildModel } from '@/scene/homes/model'
import { buildPerson } from '@/scene/people/person'
import type { buildSky } from '@/scene/earth/sky'
import { pen, Solid } from '@/engine/paint/solid'
import { dolly, lens, type Shot, type V } from './stage'

const ROW: [keyof typeof HOMES, number][] = [['town', -118], ['bungalow', -62], ['family', 0], ['narrow', 48], ['bungalow', 100], ['family', 164], ['town', 222], ['narrow', 268]]
const parked = (kind: 'car', x: number, z: number, turn: number): Item => { const [w, d, h] = rideOf(kind).size; return { key: `film.${kind}.${x}`, layer: 'main', kind, x, y: 0, z, turn, w, d, h } }

export async function street({ scene, sky }: { scene: T.Scene; sky: ReturnType<typeof buildSky> }, seconds: number, from: V, to: V, look: V, onto: V): Promise<Shot> {
  const flat = (x: number, z: number, w: number, d: number, y: number, color: string) => {
    const m = new T.Mesh(new T.BoxGeometry(w, 0.3, d), still(new T.MeshLambertMaterial({ color })))
    m.position.set(x, y - 0.15, z)
    m.receiveShadow = true
    scene.add(m)
  }
  flat(80, 46, 900, 30, -0.3, '#6d7078')
  for (const z of [25, 67]) flat(80, z, 900, 5, 0.06, '#d8d2c6')
  for (const z of [30.4, 61.6]) flat(80, z, 900, 0.8, 0.1, '#efe9dc')
  for (let x = -340; x < 500; x += 26) flat(x, 46, 11, 0.55, -0.26, '#f4d35e')
  const all = await Promise.all(ROW.map(async ([id, x], i) => {
    const plan = starter(id)
    const model = await buildModel(raise(plan, `film.${i}.`), 'light', {})
    model.furnish([...original(plan), ...(id === 'family' ? [parked('car', 20, 26, 180)] : [])], false)
    model.seenFrom(70)
    model.show({ ground: false, base: true, main: true, up: true, roofs: true })
    const front = Math.max(...plan.site.house.map(([, z]) => z))
    model.root.position.set(x, 0, -front - (i % 3) * 2)
    scene.add(model.root)
    flat(x + (id === 'family' ? 20 : 0), (id === 'family' ? 14 : 12), id === 'family' ? 12 : 4, 22, 0.04, '#d8d2c6')
    return model
  }))
  void all
  const green = new Solid()
  const tints = ['#7cc36a', '#5fae74', '#8fce5c', '#4f9f6a'].map((c) => new T.Color(c))
  ;[[-92, 12], [-30, 14], [30, -4], [66, -24], [132, 12], [194, 14], [246, 10]].forEach(([x, z], i) => tree(green, x, z, 8 + (i % 3) * 1.6, 22 + (i % 4) * 3, tints[i % 4], 2))
  for (let i = 0; i < 26; i++) tree(green, -190 + i * 24, -78 - ((i * 37) % 46), 11 + (i % 4) * 2, 30 + ((i * 13) % 14), tints[(i * 3) % 4], 2)
  for (let i = 0; i < 9; i++) bush(green, -86 + i * 41, 19, 1.8, 2.8, tints[(i + 1) % 4], 2)
  const plants = green.build(still(new T.MeshLambertMaterial({ vertexColors: true })), still(pen(0.7)))
  for (const m of plants) m.castShadow = m.receiveShadow = true
  scene.add(...plants)
  const me = buildPerson('#fffdf5')
  me.root.position.set(51.5, 0.06, 22.4)
  me.root.rotation.y = 2.5
  me.root.traverse((o) => { if (o instanceof T.Mesh) o.castShadow = true })
  scene.add(me.root)
  const camera = lens(44, 1, 40_000)
  return { scene, camera, dark: 0, reach: 300, tick(t, s) {
    me.stride(s, 0, true)
    dolly(camera, t / seconds, from, to, look, onto)
    camera.updateMatrixWorld()
    sky.tick(camera.position, s)
  } }
}
