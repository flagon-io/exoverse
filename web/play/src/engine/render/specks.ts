/** What is too small to see from where one stands, and what has nothing in it: a lamp three houses on costs as much to hand over as the house it is in. */
import * as T from 'three'

/** In dots of the screen, from its middle to its rim: what is smaller than that comes and goes without anybody seeing it. */
const SPECK = 0.9
const eye = new T.Vector3()
/** How many dots something of one foot takes up, a foot away. 0: nobody has said from where they look, and everything counts. */
let dots = 0
/** Draws a world as it is seen by a camera, on a picture that is so many dots high. */
export function seenBy(camera: T.PerspectiveCamera, high: number, draw: () => void) {
  camera.getWorldPosition(eye)
  dots = high / 2 / Math.tan((camera.getEffectiveFOV() * Math.PI) / 360)
  try { draw() } finally { dots = 0 }
}
/** Whether something in the world is no more than a speck. */
export const speck = ({ center, radius }: T.Sphere) => radius <= 0 || (dots > 0 && radius * dots < SPECK * center.distanceTo(eye))
