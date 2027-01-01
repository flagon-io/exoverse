/** What a shot is filmed with: the game's light, ground and towns, a camera that goes from one spot to another, and the pen over all of it. */
import * as T from 'three'
import type { V } from './studio'

export { disc, mute, place, stars } from '@/game/outlook'
export { type Shot, type Studio, studio, type V } from './studio'
export const lens = (fov = 50, near = 0.3, far = 60_000) => new T.PerspectiveCamera(fov, 16 / 9, near, far)
export const ease = (k: number) => { const v = Math.max(0, Math.min(1, k)); return v * v * (3 - 2 * v) }
const [a_, b_] = [new T.Vector3(), new T.Vector3()]
/** From one spot to another, always looking at something. */
export function dolly(c: T.PerspectiveCamera, k: number, from: V, to: V, look: V, onto: V = look) {
  c.position.copy(a_.set(...from)).lerp(b_.set(...to), k)
  c.lookAt(a_.set(...look).lerp(b_.set(...onto), k))
}
