/** The one green door that opens under somebody instead of in front of them. When that may happen is `falls` in rules/story/story.ts and `quietly` in rules/story/fall.ts; where it leads is rules/places/ward.ts. */
import * as T from 'three'
import { quietly } from '@/rules/story/fall'
import { falls } from '@/rules/story/story'
import { pourNow } from './dial'
import { buildDoor } from '@/scene/things/door'
import { still } from '@/scene/earth/land'
import { free } from './moments'
import { covered, travel, travelling } from './portal'
import type { startSound } from '@/engine/sound/sound'
import { clock, did, story } from '@/state/story'
import { take } from '@/game/hands/tools'

const FALLS = { tint: '#e8384f', name: 'Not where you were going' }
/** Seconds until the ground is open, and one is in it. */
const OPENS = 1.15
type Trip = Pick<Parameters<typeof travel>[0], 'go' | 'arrival'>

export function startFall(sound: ReturnType<typeof startSound>) {
  let now: { o: T.Group; door: ReturnType<typeof buildDoor>; rim: T.Mesh; age: number; go: Trip } | null = null
  const end = () => { if (now) { now.door.dispose(); now.rim.geometry.dispose(); (now.rim.material as T.Material).dispose(); now.o.removeFromParent(); now = null } }
  return {
    /** Instead of a shot. feet: where one stands, as it is drawn. calm: whether one is on foot, on firm ground, not in a shop, and nobody is with one. Says whether it has happened. */
    begin(scene: T.Object3D, feet: [number, number, number], calm: boolean, go: Trip): boolean {
      const s = story()
      if (now || !calm || !free() || travelling() || covered() || pourNow()?.fluid !== 'green' || !falls(s, clock()) || !quietly(s)) return false
      const door = buildDoor('#3fd98a')
      const rim = new T.Mesh(new T.TorusGeometry(1, 0.09, 6, 30).scale(2.5, 3.8, 1).translate(0, 4, -0.03), still(new T.MeshBasicMaterial({ color: FALLS.tint })))
      door.root.add(rim)
      // flat on the ground, with its middle under one's feet
      const o = new T.Group().add(door.root)
      o.rotation.x = -Math.PI / 2
      o.position.set(feet[0], feet[1] + 0.06, feet[2] + 4)
      scene.add(o)
      now = { o, door, rim, age: 0, go }
      sound.goo('splat')
      return true
    },
    /** One moment. pitch: how far up one looks. Says how far one has sunk into it, in feet, and where one looks by then, which is down; or null when nothing of the kind is going on. */
    tick(seconds: number, pitch: number): { down: number; pitch: number } | null {
      if (!now) return null
      now.age += seconds
      now.door.tick(seconds)
      const { age, go } = now
      if (age < OPENS) return matchMedia('(prefers-reduced-motion: reduce)').matches ? { down: 0, pitch } : { down: 5 * Math.max(0, (age - 0.65) / (OPENS - 0.65)) ** 2, pitch: pitch + (-1.3 - pitch) * (1 - Math.exp(-6 * seconds)) }
      end()
      did('ward:fall')
      // whoever wakes up in bed has nothing in their hand
      take('hands')
      travel({ name: FALLS.name, tint: FALLS.tint, inside: true, ...go, land: () => 'eyes' })
      return null
    },
    clear: end,
  }
}
