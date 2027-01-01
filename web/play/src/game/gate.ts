/** The portal gun at the wheel of the ship, by way of its nose: a drop swells there, goes out ahead, and is a door there that a whole ship fits through. */
import * as T from 'three'
import { BLUE, FLUIDS, noPortal } from '@/rules/things/fluids'
import { calm, type Dial, dial, eager, narrow, pourNow, turned } from './dial'
import { buildDoor, type Door } from '@/scene/things/door'
import { hud, note, setHud } from '@/state/game'
import { still } from '@/scene/earth/land'
import type { startSound } from '@/engine/sound/sound'
import { sing, trim } from './opener'
import { story } from '@/state/story'

const [AHEAD, LARGE, NOSE] = [300, 9, 12] // feet to where it opens, how much larger than one for people, and how far ahead of the middle of the ship it swallows one
const [WARMS, SHOT, OPENS, COMES] = [0.34, 0.45, 0.55, 1.25] // seconds
const ROOM = 25 // feet over the ground; no door that large opens lower

export function startGate(sound: ReturnType<typeof startSound>) {
  const ball = new T.IcosahedronGeometry(2.2, 2)
  let shot: { age: number; glob: T.Mesh; door: Door | null; frame: T.Group; dial: Dial; color: string } | null = null
  let asked = -Infinity
  let ready = 0
  function clear() {
    if (!shot) return
    shot.glob.removeFromParent()
    ;(shot.glob.material as T.Material).dispose()
    shot.door?.dispose()
    shot.frame.removeFromParent()
    shot = null
  }
  function shoot(gap: number) {
    calm()
    if (shot) return
    const no = narrow(dial()) ?? (gap < ROOM ? 'Take off first: this will be a large door' : null)
    if (no) return note(no, 'dial')
    const pour = pourNow()
    if (!pour) return sound.blast('safe'), note(noPortal(story(), dial().reach ?? 'sun'), 'goods')
    shot = { age: -WARMS, glob: new T.Mesh(ball, still(new T.MeshBasicMaterial({ color: pour.color, fog: false }))), door: null, frame: new T.Group(), dial: dial(), color: pour.color }
    shot.frame.scale.setScalar(LARGE)
    sound.gun('charge')
  }
  return {
    /** A click at the wheel. The first one only says where it would go: nobody wants to be home because of a finger. */
    click(gap: number) {
      if (!story().kit.includes('portalgun')) return
      if (shot) return
      if (performance.now() - asked < 6000) return (asked = -Infinity), shoot(gap)
      asked = performance.now()
      const fluid = pourNow()?.fluid
      sound.click()
      note(`${fluid ? (fluid === 'blue' ? BLUE : FLUIDS[fluid]).name : 'An empty'} door${dial().to === 'ask' ? '. Where to, you say when you are in it' : ` to ${dial().name}`}. Click again to shoot, right click for the map`, 'dial')
    },
    /** Calls off the one ahead, or opens the map, to pick beforehand where the next one goes. Says whether that is open now. */
    turn(): boolean {
      if (!story().kit.includes('portalgun')) return false
      sound.click()
      if (shot) return clear(), false
      turned(true)
      setHud({ over: 'map' })
      return true
    },
    /** One moment. hull: the ship one flies, or null for whoever is not at the wheel. Gives the door it has just gone into. */
    tick(seconds: number, hull: T.Object3D | null, gap: number): { dial: Dial; color: string } | null {
      if (!hull) return clear(), null
      if (!hud().over) turned(false)
      if (eager() && seconds) {
        // whoever picks something else wants that door, and not the one on its way
        if ((ready += seconds) > 0.3) clear(), shoot(gap)
      } else ready = 0
      if (!shot) return null
      const s = shot
      if (s.age < 0 && s.age + seconds >= 0) sound.goo('shot')
      s.age += seconds
      if (s.glob.parent !== hull && !s.door) hull.add(s.glob)
      if (s.frame.parent !== hull) hull.add(s.frame)
      const flies = Math.max(0, Math.min(1, s.age / SHOT))
      s.glob.scale.setScalar(s.age < 0 ? Math.max(0.05, 1 + s.age / WARMS) * (1 + Math.sin(s.age * 60) * 0.08) : 1)
      s.glob.position.set(0, Math.sin(flies * Math.PI) * 6, -NOSE - (AHEAD - NOSE) * flies)
      if (flies === 1 && !s.door) {
        s.glob.removeFromParent()
        s.door = buildDoor(s.color, trim('edge'))
        s.frame.add(s.door.root)
        sound.goo('splat')
        sing()
      }
      s.door?.tick(seconds)
      // the ship falls into it, faster and faster, however quick it is by its own means
      const k = Math.max(0, Math.min(1, (s.age - SHOT - OPENS) / COMES))
      s.frame.position.set(0, -4 * LARGE, -AHEAD + (AHEAD - NOSE) * k * k * k)
      if (k < 1) return null
      const into = { dial: s.dial, color: s.color }
      clear()
      return into
    },
    clear,
    /** For whoever looks after it while this is being built. */
    state: () => shot && { age: shot.age, to: shot.dial.name },
    dispose() { clear(); ball.dispose() },
  }
}
