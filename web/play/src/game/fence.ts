/**
 * The end of the road, for somebody who has gold in their gun: the ship stops, and one door goes out of its nose, as large as it gets. It opens outward, so all one
 * can do is wait for somebody on the other side. What is said is in rules/story/encore.ts.
 */
import * as T from 'three'
import { GOLD } from '@/rules/story/encore'
import { wants } from '@/rules/story/story'
import type { startSound } from '@/engine/sound/sound'
import { buildDoor, type Door } from '@/scene/things/door'
import { still } from '@/scene/earth/land'
import { note } from '@/state/game'
import { did, story } from '@/state/story'

const [AHEAD, LARGE, NOSE] = [420, 27, 12] // feet to where it stands, how much larger than one for people, and how far ahead of the ship it takes one in
/** When it flies, stands there, is heard by somebody, is opened by them, and takes the ship along. In seconds. */
const [FLIES, WAITS, STEPS, OPENS, GOES] = [1.1, 3.4, 5.4, 8.6, 2.6]
export const gilded = () => wants(story(), 'fence:gold')

export function startFence(sound: ReturnType<typeof startSound>) {
  const ball = new T.Mesh(new T.IcosahedronGeometry(3, 2), still(new T.MeshBasicMaterial({ color: GOLD, fog: false })))
  const frame = new T.Group()
  frame.scale.setScalar(LARGE)
  // the light that falls through as it opens: a slit first, and then all of it
  const light = new T.Mesh(new T.CircleGeometry(0.5, 40).translate(0, 0, 0.5), still(new T.MeshBasicMaterial({ color: '#fff6d8', fog: false, side: T.DoubleSide })))
  let [door, age, met] = [null as Door | null, -1, false]
  const said = new Set<number>()
  const clear = () => { ball.removeFromParent(); frame.removeFromParent(); light.removeFromParent(); door?.dispose(); [door, age] = [null, -1]; said.clear() }
  const once = (at: number, what: () => void) => { if (age >= at && !said.has(at)) { said.add(at); what() } }
  return {
    /** The ship has come to where the road bends. Says whether it stays there. */
    meets(): boolean {
      if (!gilded()) return false
      if (!met) { met = true; sound.thump(6); note('The end of the road. This is where it turns everybody around. Your gun lies very still', 'space') }
      return true
    },
    leaves: () => { if (age < 0) met = false },
    /** Whether it has been shot already. */
    runs: () => age >= 0,
    /** Whether the ship is held here, and by what. */
    holds: () => met && (gilded() || age >= 0),
    hint: () => (age < 0 ? 'E: shoot gold, straight ahead, as large as it will go' : age < WAITS ? 'It stands there, and hums' : age < STEPS ? 'It opens outward. One can only wait' : 'Somebody is on the other side'),
    shoot() {
      if (age >= 0) return
      age = 0
      sound.gun('charge')
    },
    /** One moment. Says when the ship has gone in. */
    tick(seconds: number, hull: T.Object3D | null): boolean {
      if (!hull) { if (age >= 0 || met) clear(), (met = false); return false }
      if (age < 0) return false
      age += seconds
      const k = Math.min(1, age / FLIES)
      if (k < 1) { if (ball.parent !== hull) hull.add(ball), sound.goo('shot'); ball.position.set(0, Math.sin(k * Math.PI) * 9, -NOSE - (AHEAD - NOSE) * k) }
      else if (!door) { ball.removeFromParent(); door = buildDoor(GOLD); frame.add(door.root); hull.add(frame); sound.goo('splat'); [196, 246.9, 293.7, 392].forEach((hz) => sound.sing(hz, 6, 0.35)) }
      door?.tick(seconds)
      once(WAITS, () => did('fence:gold'))
      for (const at of [STEPS, STEPS + 0.6, STEPS + 1.2, STEPS + 1.8]) once(at, () => sound.step(true, false))
      once(OPENS - 0.5, () => sound.click())
      once(OPENS, () => { sound.door(); frame.add(light) })
      const open = Math.max(0, Math.min(1, (age - OPENS) / 1.6))
      light.position.y = 4.1
      light.scale.set(0.05 + open * open * 3.9, 6.6 + open * 0.5, 1)
      const falls = Math.max(0, Math.min(1, (age - OPENS - 1.4) / GOES))
      frame.position.set(0, -3.1 * LARGE, -AHEAD + (AHEAD - NOSE) * falls ** 3)
      if (falls < 1) return false
      clear()
      met = false
      return true
    },
    dispose() { clear(); ball.geometry.dispose(); (ball.material as T.Material).dispose(); light.geometry.dispose(); (light.material as T.Material).dispose() },
  }
}
