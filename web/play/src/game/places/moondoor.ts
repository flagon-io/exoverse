/**
 * The Office's own gate on the moon, next to a ship that isn't ours: a frame, a cable, and a socket in a rock. Tilda pulled its plug in 1987, so
 * that nobody else would come and find the ship: it lies beside the rock, under the dust of all the years since. Once it runs it is the way home, and Tilda's door in the garage leads here.
 */
import * as T from 'three'
import type { Site } from '@/rules/space/planets'
import { past, plugged, TILDA, wants, WRECK } from '@/rules/story/story'
import { still } from '@/scene/earth/land'
import { board } from './towns'
import type { startSound } from '@/engine/sound/sound'
import { did, speak, story } from '@/state/story'
import { bar, type Land, scrap, thing } from '@/scene/space/surface'
import { housing } from '@/scene/things/bluestone'
import { startWayBack, type WayBack } from '@/game/wayback'

const paint = (c: string) => new T.Color(c)
const { sin, cos, hypot, PI, min, max } = Math
const ease = (k: number) => { const v = max(0, min(1, k)); return v * v * (3 - 2 * v) }
/** Where it stands, which way it looks, and the rock, in the frame of the site. */
const DOOR = { x: -2, z: -16, to: [30, 8] as [number, number] }
const ROCK = { x: 9.5, z: -9.5, r: 2 }
/** Seconds between the plug and the hum: long enough to think that it was for nothing. */
const NOTHING = 1.3
const BLUE = '#3f9dff'

export function startMoonDoor(scene: T.Scene, site: Site, land: Land, sound: ReturnType<typeof startSound>, home: () => void) {
  if (site.id !== WRECK.site) return null
  const root = new T.Group()
  scene.add(root)
  const turn = Math.atan2(DOOR.to[0] - DOOR.x, DOOR.to[1] - DOOR.z)
  const frame = new T.Group()
  frame.position.set(DOOR.x, land.height(DOOR.x, DOOR.z), DOOR.z)
  frame.rotation.y = turn
  const dusty = thing((s) => {
    const [steel, dark, dust, rust] = ['#6f7d8c', '#454c5a', '#c9c5c4', '#b4623a'].map(paint)
    for (const x of [-3.5, 3.5]) {
      s.add(new T.BoxGeometry(1.1, 9.8, 1.5).translate(x, 4.6, 0), steel, 30)
      s.add(new T.BoxGeometry(1.7, 0.9, 2.4).translate(x, 0.2, 0), dark, 30)
      s.add(new T.BoxGeometry(1.3, 0.22, 1.7).translate(x, 0.74, 0), dust, 30)
      for (const y of [2.4, 5.2, 8]) s.add(new T.CylinderGeometry(0.16, 0.16, 0.12, 8).rotateX(PI / 2).translate(x, y, 0.79), dark, 40)
    }
    s.add(new T.BoxGeometry(8.1, 1.3, 1.5).translate(0, 9.6, 0), steel, 30)
    s.add(new T.BoxGeometry(8.2, 0.2, 1.6).translate(0, 10.34, 0), dust, 30)
    s.add(new T.BoxGeometry(5.9, 0.16, 1.3).translate(0, 0.1, 0), dark, 30)
    // a box with a lamp on it, where the cable goes in
    s.add(new T.BoxGeometry(1.2, 1.7, 0.7).translate(4.3, 2.2, 0.5), rust, 30)
  })
  const words = board('STAFF ONLY', 1.12, '#3a4152', '#f6ead0')
  words.position.set(0, 9.6, 0.8)
  const lamp = (c: string) => { const o = new T.Mesh(new T.SphereGeometry(0.24, 12, 8), still(new T.MeshBasicMaterial({ color: c }))); o.position.set(4.3, 3.3, 0.5); return o }
  const [off, on] = [lamp('#4a3238'), lamp('#8fd0ff')]
  // at the top, what holds its stone. There is one the size of a pea in it, until somebody brings a proper one
  const crown = housing(1.1)
  crown.root.position.y = 10.4
  const worn = () => !past(story(), 'stones') && !wants(story(), 'door:stone')
  frame.add(dusty, words, off, on, crown.root)
  // a rock as there are thousands of them. One side of it has a socket
  const ground = land.height(ROCK.x, ROCK.z)
  const face = Math.atan2(DOOR.to[0] - ROCK.x, DOOR.to[1] - ROCK.z)
  const rock = thing((s) => {
    s.add(new T.IcosahedronGeometry(2.1, 0).scale(1.1, 0.95, 0.9).translate(0, 1, 0), paint('#a5a1a8'), 20)
    s.add(new T.BoxGeometry(1.25, 1.25, 0.6).translate(0, 1.5, 1.42), paint('#f6ead0'), 30)
    s.add(new T.CylinderGeometry(0.44, 0.44, 0.1, 20).rotateX(PI / 2).translate(0, 1.5, 1.72), paint('#d8ccb4'), 40)
    for (const x of [-0.17, 0.17]) s.add(new T.CylinderGeometry(0.06, 0.06, 0.06, 8).rotateX(PI / 2).translate(x, 1.5, 1.78), paint('#2b2532'), 40)
  })
  rock.position.set(ROCK.x, ground, ROCK.z)
  rock.rotation.y = face
  const plug = thing((s) => {
    s.add(new T.CylinderGeometry(0.4, 0.33, 0.62, 14).rotateX(PI / 2).translate(0, 0, 0.42), paint('#e8703a'), 40)
    s.add(new T.CylinderGeometry(0.14, 0.2, 0.4, 10).rotateX(PI / 2).translate(0, 0, 0.9), paint('#454c5a'), 40)
    for (const x of [-0.17, 0.17]) s.add(new T.CylinderGeometry(0.05, 0.05, 0.36, 8).rotateX(PI / 2).translate(x, 0, -0.04), paint('#c9ced4'), 40)
  })
  const spot = (up: number, out: number, side = 0) => new T.Vector3(ROCK.x + sin(face) * out + cos(face) * side, ground + up, ROCK.z + cos(face) * out - sin(face) * side)
  // the cable lies on the ground, in no hurry, and ends short of the rock: the last bit of it moves with the plug
  const rest = spot(0.3, 4)
  const start = new T.Vector3(4.3, 1.4, 0.5).applyAxisAngle(new T.Vector3(0, 1, 0), turn).add(frame.position)
  const cable = thing((s) => {
    const n = 18
    const at = (i: number): [number, number, number] => {
      const k = i / n
      const [x, z] = [start.x + (rest.x - start.x) * k + sin(k * PI * 3) * 1.5 * sin(k * PI), start.z + (rest.z - start.z) * k + cos(k * PI * 2.6) * 1.3 * sin(k * PI)]
      return [x, i === 0 ? start.y : land.height(x, z) + 0.16, z]
    }
    for (let i = 0; i < n; i++) bar(s, at(i), at(i + 1), 0.24, paint('#2f3446'))
  })
  const tail = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 1, 8).translate(0, 0.5, 0), still(new T.MeshLambertMaterial({ color: '#2f3446' })))
  root.add(frame, rock, plug, cable, tail)
  root.traverse((c) => { if (c instanceof T.Mesh) c.castShadow = c.receiveShadow = true })

  // the dust that has settled on the plug since it was pulled
  const pile = thing((s) => {
    s.add(new T.IcosahedronGeometry(1, 1).scale(1.15, 0.42, 0.95), paint('#b9b5ba'), 20)
    s.add(new T.IcosahedronGeometry(1, 1).scale(0.6, 0.3, 0.6).translate(0.8, -0.05, 0.5), paint('#b9b5ba'), 20)
  })
  pile.position.copy(spot(0.1, 3.5, 0.55))
  root.add(pile)
  pile.traverse((c) => { if (c instanceof T.Mesh) c.castShadow = c.receiveShadow = true })

  /** It lies in the dust until somebody digs it out, and stays out until it is pushed in. */
  const buried = (s = story()) => !plugged(s) && !wants(s, 'door:in')
  const loose = (s = story()) => pushed === null && (!plugged(s) || wants(s, 'door:in'))
  /** How far the plug is out, from 0 to 1, and since when it is back in. */
  let out = !plugged(story()) || wants(story(), 'door:in') ? 1 : 0
  let pushed: number | null = null
  let near: 'door' | 'rock' | null = null
  let back: WayBack | null = null
  const end = new T.Vector3()
  const up = new T.Vector3(0, 1, 0)
  const runs = () => pushed === null && plugged(story()) && !wants(story(), 'door:in')
  return {
    things: [{ o: rock, kind: 'rock', x: ROCK.x, z: ROCK.z, r: ROCK.r }],
    /** The way home, once it runs. */
    back: () => back,
    /** Where there is something to do about it. */
    where: () => (wants(story(), 'door:look') || wants(story(), 'stone:there') ? [DOOR] : wants(story(), 'door:out') || wants(story(), 'door:in') ? [ROCK] : []),
    hint(): string | null {
      const s = story()
      if (pushed !== null) return null
      if (near === 'rock') return wants(s, 'door:out') ? (plugged(s) ? 'E: pull the plug' : 'E: dig the plug out of the dust') : wants(s, 'door:in') ? 'E: push it in' : 'A rock with a socket in it. Nobody has an explanation'
      if (near !== 'door') return null
      if (wants(s, 'door:look')) return 'E: have a look at the door'
      if (wants(s, 'stone:there')) return 'E: put one half of the stone between the claws'
      return runs() ? null : wants(s, 'door:in') ? 'Still dead. The plug is at the rock' : 'It is dead. The cable goes to that rock'
    },
    use(): boolean {
      const s = story()
      if (pushed !== null) return !!near
      if (near === 'door' && wants(s, 'door:look')) {
        did('door:look')
        // that is the radio: nobody else is up there
        speak(TILDA, plugged(s) ? ['It works. I know that it works, you have been through it. The help desk would like you to do it anyway. For the file.', 'There is a cable. It goes into that rock. Pull, wait, push. I will write down that it was difficult.'] : [
          'You found it. Good. Now step back, and touch nothing. That is the most complicated machine that the Office has ever lost.',
          'You will want a torque wrench, a lead apron, and somebody who reads Latin. You have none of that? Then we improvise. Are you sitting down?',
          'There is a cable. It goes into a rock. The plug is next to the rock, under some dust. I had my reasons. Dig it out, and push it in. If anything turns purple, let go of it, and of everything else.',
        ], null, 'radio')
        return true
      }
      if (near === 'door' && wants(s, 'stone:there')) {
        did('stone:there')
        sound.clang(6)
        sound.sing(98, 5, 0.6); sound.sing(147, 4, 0.35)
        return true
      }
      if (near !== 'rock') return false
      if (wants(s, 'door:out')) { did('door:out'); sound.tock(1); sound.clang(3); return true }
      if (wants(s, 'door:in')) { pushed = 0; sound.tock(1); sound.clang(5); return true }
      return false
    },
    tick(x: number, z: number, seconds: number, afoot: boolean) {
      near = null
      if (afoot) {
        const [d, r] = [hypot(x - DOOR.x, z - DOOR.z), hypot(x - rock.position.x, z - rock.position.z)]
        // first the door, also for whoever stands closer to the rock
        const look = d < 13 && (wants(story(), 'door:look') || wants(story(), 'stone:there'))
        if (r < (wants(story(), 'door:out') || wants(story(), 'door:in') ? 10 : 5) && r < d && !look) near = 'rock'
        else if (look || d < 10) near = 'door'
      }
      if (pushed !== null && (pushed += seconds) > NOTHING) {
        pushed = null
        sound.sing(98, 5, 0.6); sound.sing(147, 4, 0.35)
        did('door:in')
        // whoever stands here has landed, whatever came first
        did(`land:${WRECK.site}`)
      }
      const to = loose() ? 1 : 0
      pile.visible = buried()
      out += (to - out) * (1 - Math.exp(-9 * seconds))
      plug.position.copy(spot(1.5, 1.78)).lerp(spot(0.45, 3.3, 0.5), ease(out))
      plug.rotation.set(0.5 * out, face + 0.9 * out, 0, 'YXZ')
      // the last bit of it, from the ground to the plug
      end.set(0, 0, 1.05).applyEuler(plug.rotation).add(plug.position)
      tail.position.copy(rest)
      end.sub(rest)
      tail.scale.set(1, max(0.01, end.length()), 1)
      tail.quaternion.setFromUnitVectors(up, end.normalize())
      const lit = runs()
      crown.stone.scale.setScalar(worn() ? 0.22 : 1)
      on.visible = lit; off.visible = !lit
      if (lit && !back) back = startWayBack(scene, land, [DOOR.x, DOOR.z], DOOR.to, { hint: 'E: back home, to where Tilda waits', color: BLUE, frame: [5.9, 8.76, 0.18], go: home })
      if (!lit && back) back.dispose(), (back = null)
      back?.tick(x, z, seconds, afoot)
    },
    dispose() { back?.dispose(); root.removeFromParent(); scrap(root) },
  }
}
