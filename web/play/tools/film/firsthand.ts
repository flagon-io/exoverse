/** Out of one's own eyes, as the game is played: the gun comes up, shoots, a door tears open, and one walks through it. It ends in the color it begins in, so that it can go on forever. */
import * as T from 'three'
import { buildDoor } from '@/scene/things/door'
import { shown } from '@/scene/things/guns/gun'
import { startOpener } from '@/game/opener'
import { startHand } from '@/game/hands/tools'
import type { Body } from '@/rules/things/guns'
import type { Part } from '@/rules/story/story'
import { ease, mute, type Shot, type V } from './stage'

type Walk = {
  scene: T.Scene; camera: T.PerspectiveCamera
  /** The feet: where one starts, and the way one looks from there. far: feet to where the door will be. */
  at: V; to: V; far: number
  body?: Body; kit?: Part[]; color?: string; name?: string
  ground?: (x: number, z: number) => number
  tick: (at: number, seconds: number) => void
}
export const EYES = 5.4
/** When what happens, in seconds. */
const [UP, SHOT, GO, DOWN, OVER] = [0.35, 1.45, 2.35, 5.7, 6]
export function firsthand({ scene, camera, at, to, far, body = 'own', kit = ['blade', 'door', 'coil'], color = '#7bff4a', name = 'Umbra', ground = () => at[1], tick }: Walk): Shot {
  const now = shown(body, kit, color, 19, name)
  const yaw = Math.atan2(at[0] - to[0], at[2] - to[2])
  const rise = Math.atan2(to[1] - at[1] - EYES, Math.hypot(at[0] - to[0], at[2] - to[2]))
  const ahead = new T.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw))
  let hand = startHand(() => scene, undefined, now)
  let opener = startOpener(mute, undefined, () => now().pour)
  let from: ReturnType<typeof buildDoor> | null = null
  let [was, gone, fired] = [Infinity, 0, false]
  const reset = () => {
    hand.dispose()
    opener.dispose()
    from?.dispose()
    hand = startHand(() => scene, undefined, now)
    opener = startOpener(mute, undefined, () => now().pour)
    // the door one has just come out of
    from = buildDoor(color)
    scene.add(from.root)
    for (let i = 0; i < 60; i++) from.tick(0.05)
    ;[gone, fired] = [0, false]
  }
  return { scene, camera, dark: 0.35, reach: 160, tick(t, s) {
    if (t < was) reset()
    was = t
    tick(t, s)
    // up to the door, and through it
    const long = far - 0.34
    const before = gone
    gone = t < GO ? 0 : long * (0.12 * ease((t - GO) / 0.6) + 0.88 * ((t - GO) / (OVER - GO)) ** 1.35)
    const speed = s ? Math.min(9, (gone - before) / s) : 0
    const [x, z] = [at[0] + ahead.x * gone, at[2] + ahead.z * gone]
    const step = Math.abs(Math.sin(gone * 1.15)) * 0.07 * Math.min(1, speed / 3)
    const turn = yaw + Math.sin(t * 1.1) * 0.012 + (1 - ease(t / 0.9)) * 0.16
    const tilt = rise * (1 - ease((t - GO) / 2.4)) - 0.22 * ease((t - 4.4) / 1.5) + Math.sin(t * 0.9) * 0.008 - (1 - ease(t / 0.9)) * 0.05
    camera.position.set(x, ground(x, z) + EYES + step, z)
    camera.rotation.set(tilt, turn, 0, 'YXZ')
    camera.updateMatrixWorld()
    if (from) {
      if (t > 0.05) from.open(false)
      from.root.position.copy(camera.position).add(new T.Vector3(-Math.sin(turn) * 1.05, -4.2, -Math.cos(turn) * 1.05))
      from.root.rotation.y = turn
      from.tick(s)
      from.root.visible = t < 0.8
    }
    hand.tick(s, t < UP || t > DOWN ? 'hands' : 'portalgun', { x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw: turn, pitch: tilt }, true, null, speed)
    if (t >= SHOT && !fired) {
      fired = true
      hand.charge(() => {
        if (opener.shoot(scene, { from: camera.position.toArray(), feet: ground(x, z), yaw: turn, pitch: tilt, tip: hand.tip }, { meets: () => far + 0.6, floor: (a, b) => ground(a, b) })) hand.fire()
      })
    }
    opener.tick(s, null)
  } }
}
