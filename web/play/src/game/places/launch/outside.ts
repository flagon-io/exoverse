/**
 * The same flight from outside, for a few seconds at a time: where the eye is then, and what it looks at. Which moment it is follows from
 * outside() in rules/space/launch.ts. Everything here is in the frame of the cabin, whose floor is at 0 and whose nose is up.
 */
import * as T from 'three'
import { FAR, HIGH, rose, SPOTS, type View } from '@/rules/space/launch'

const { min, max, sign } = Math
const ease = (k: number) => { const v = max(0, min(1, k)); return v * v * (3 - 2 * v) }
type Lens = { fov: number; near: number; /** Up to where the ink is as dark as it gets. */ reach: number }
const LENS: Record<Exclude<View, 'legs'>, Lens> = { pad: { fov: 66, near: 1, reach: 700 }, water: { fov: 9, near: 60, reach: 9000 }, stage: { fov: 58, near: 5, reach: 1400 }, earth: { fov: 62, near: 8, reach: 900 } }
/** From where the whole ball fits in the picture. */
export const AWAY = FAR * 0.66
export type From = { view: Exclude<View, 'legs'>; t: number; takes: number }

export function buildOutside(camera: T.PerspectiveCamera) {
  const [eye, at, up, ahead, side, right] = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()]
  const m = new T.Matrix4()
  let on: View | null = null
  let lit = 1
  let [fov, near] = [0, 0]
  return {
    eye, look: at,
    lens: () => (on && on !== 'legs' ? LENS[on] : null),
    /** calm: the picture stands still. world: the frame of the site. down: to the middle of the earth. */
    set(from: From | null, o: { world: T.Object3D; down: T.Vector3; sun: T.Vector3; clock: number; calm: boolean }) {
      if (!from) { if (on) { on = null; Object.assign(camera, { fov, near }); camera.updateProjectionMatrix() } return }
      up.copy(o.down).negate()
      ahead.set(0, 1, 0).addScaledVector(up, -up.y)
      if (ahead.lengthSq() < 1e-6) ahead.set(-1, 0, 0)
      side.crossVectors(ahead.normalize(), up).normalize()
      if (on !== from.view) {
        if (!on) [fov, near] = [camera.fov, camera.near]
        on = from.view
        lit = sign(side.dot(o.sun)) || 1
        Object.assign(camera, { fov: LENS[from.view].fov, near: LENS[from.view].near }); camera.updateProjectionMatrix()
      }
      const k = o.calm ? 0.5 : ease(from.t / from.takes)
      const higher = rose(o.clock - 3)
      if (from.view === 'pad') { eye.set(...SPOTS.pad); at.set(0, o.calm ? 176 : 150 + 46 * k + higher * 0.5, 0) }
      else if (from.view === 'water') { eye.set(...SPOTS.water); at.set(0, o.calm ? 560 : 330 + higher * 0.86, 0) }
      if (from.view === 'pad' || from.view === 'water') { o.world.updateMatrixWorld(); o.world.localToWorld(eye); o.world.localToWorld(at) }
      else if (from.view === 'stage') {
        eye.set(0, -120, 0).addScaledVector(side, lit * 330).addScaledVector(up, 120 + 14 * k).addScaledVector(ahead, 70 - 30 * k)
        at.set(0, -150 - 46 * k, 0)
      } else {
        // the ship is close to the eye, and the ball is behind it
        eye.set(0, 0, 0).addScaledVector(up, 260 + 60 * k).addScaledVector(side, lit * 84).addScaledVector(ahead, -70 + 50 * k)
        at.copy(eye).addScaledVector(up, -1000)
      }
      // over the ball one has to say what is up
      right.copy(from.view === 'earth' ? ahead : up)
      camera.position.copy(eye)
      camera.quaternion.setFromRotationMatrix(m.lookAt(eye, at, right))
    },
  }
}
/** Where the floor of the cabin is when the engines are where they are. */
export const BELLS = HIGH - 288
