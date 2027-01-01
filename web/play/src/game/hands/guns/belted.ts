/** Tilda's gun, which she keeps: on her belt, muzzle down. And the one she has made for somebody else, held out across both her hands. */
import * as T from 'three'
import type { Body } from '@/rules/things/guns'
import { BLUE, TANK } from '@/rules/things/fluids'
import { buildGun, type Shown, shown } from '@/scene/things/guns/gun'
import { still } from '@/scene/earth/land'
import type { Person } from '@/scene/people/person'
import { pen } from '@/engine/paint/solid'
import { lie, lies } from './armed'

/** One that lies somewhere by itself. */
export function laid(now: () => Shown) {
  const paints = [new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), pen(0.9)] as const
  const gun = buildGun(...paints, now)
  gun.tick(0.01, 0, { calm: true })
  return { root: gun.root, tick: (seconds: number) => gun.tick(seconds, 0, { calm: true }), dispose() { gun.root.removeFromParent(); gun.dispose(); paints.forEach((p) => p.dispose()) } }
}
function held(who: Person, body: Body) {
  const paints = [new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), pen(0.9)] as const
  const on = lies(who)
  if (!on) paints.forEach(still)
  const gun = buildGun(...paints, shown(body, [], BLUE.color, TANK, 'Home'))
  gun.tick(0.01, 0, { calm: true })
  lie(gun.root, on)
  who.root.add(gun.root)
  return { root: gun.root, dispose() { gun.root.removeFromParent(); gun.dispose(); paints.forEach((p) => p.dispose()) } }
}

export function belted(who: Person) {
  const gun = held(who, 'old')
  gun.root.position.set(-0.5, 2.65, -0.62)
  gun.root.rotation.set(-1.4, 1.25, 0, 'YXZ')
  return gun
}
export type Belted = ReturnType<typeof belted>

/** Held out for somebody to take, and not quite still. Nobody hands over a gun with the front first. Call tick after a stride. */
export function offered(who: Person, body: Body) {
  const gun = held(who, body)
  const [grip, front] = [new T.Vector3(), new T.Vector3()]
  gun.root.rotation.set(0, Math.PI / 2, 0)
  let time = 0
  return {
    tick(seconds: number) {
      time += seconds
      const shake = Math.sin(time * 11) * 0.012
      gun.root.position.set(0.36, 3.7 + shake, -1.15)
      who.hand(1, grip.copy(gun.root.position))
      who.hand(0, front.copy(gun.root.position).add({ x: -0.75, y: 0.02, z: 0 } as T.Vector3))
    },
    dispose() { who.hand(0, null); who.hand(1, null); gun.dispose() },
  }
}
export type Offered = ReturnType<typeof offered>
