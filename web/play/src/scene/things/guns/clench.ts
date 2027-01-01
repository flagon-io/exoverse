/** A hand that is closed around the grip of something: the same one for whoever looks out of their own eyes, and for whoever is looked at. */
import * as T from 'three'
import { loft, worm } from '@/engine/paint/clay'

type P = [x: number, y: number, z: number]
/** Where the wrist is, measured from what the hand is around: in feet, with the front to -z. */
export const WRIST: P = [0.06, -0.31, 0.24]
/** Where the second handle of a large gun is, as seen from the first one. */
export const SECOND: P = [0, 0.08, -0.335]
/** How far below the origin of a gun the hand is. */
export const MIDDLE = -0.24
/** Where the left hand is on the bar over the front of the cutter, and the way that goes from there, down and to the left: one's hand lies over it from above. */
export const BAR: P = [-0.4, 0.215, -0.38]
export const SLOPE: P = [-0.942, -0.336, 0]
/** The right one. k: -1 for the left. */
export function clench(add: (g: T.BufferGeometry | T.BufferGeometry[]) => void, k = 1, at: P = [0, 0, 0]) {
  const limb = (points: P[], thick: number[]) => add(worm(points.map(([x, u, f]): P => [k * x + at[0], u + at[1], at[2] - f]), thick, { sides: 10 }))
  // the back of it, and three fingers that go all the way around: nobody misses the fourth
  add(loft([[-0.15, 0.05, 0.085], [-0.1, 0.07, 0.115], [0.04, 0.074, 0.115], [0.12, 0.06, 0.09]], { sides: 16 }).map((g) => g.rotateX(0.16).translate(k * 0.045 + at[0], at[1] - 0.225, at[2] + 0.125)))
  for (const [i, u] of [-0.185, -0.262, -0.335].entries()) {
    const b = -0.03 - i * 0.022
    limb([[0.085, u, b - 0.08], [0.088, u - 0.002, b + 0.02], [0.045, u, b + 0.075], [-0.03, u, b + 0.078], [-0.082, u, b + 0.03], [-0.084, u, b - 0.03]], [0.037, 0.041, 0.04, 0.039, 0.036, 0.026])
  }
  // one on the trigger, and the thumb over the top
  limb([[0.08, -0.13, -0.11], [0.09, -0.108, -0.01], [0.07, -0.092, 0.07], [0.018, -0.086, 0.09]], [0.038, 0.038, 0.034, 0.024])
  limb([[0.06, -0.12, -0.2], [0.0, -0.075, -0.2], [-0.072, -0.07, -0.13], [-0.09, -0.078, -0.03]], [0.046, 0.046, 0.04, 0.026])
  // down to the wrist, and a round end to turn on
  limb([[0.045, -0.23, -0.12], [WRIST[0], WRIST[1], -WRIST[2]]], [0.07, 0.066])
  add(new T.SphereGeometry(0.068, 10, 8).translate(k * WRIST[0] + at[0], WRIST[1] + at[1], WRIST[2] + at[2]))
}

/** Where the wrist of a hand is that is around a long handle. */
const HEEL: P = [0.29, 0, 0.055]
/** A hand around a long handle, as that of a rake: the handle goes through it along y, its heel is at +x, and the back of it at +z. k: 1 is the right one, whose thumb is at -y. */
export function wrap(add: (g: T.BufferGeometry | T.BufferGeometry[]) => void, k = 1) {
  const limb = (points: P[], thick: number[]) => add(worm(points.map(([x, y, z]): P => [x, k * y, z]), thick, { sides: 12 }))
  add(new T.SphereGeometry(1, 20, 14).scale(0.165, 0.158, 0.068).rotateY(0.2).translate(0.1, 0, 0.096))
  for (const [i, y] of [0.126, 0.043, -0.041, -0.121].entries()) {
    const long = [-0.012, 0.004, 0.012, 0][i]
    limb([[0.1, y * 0.9, 0.104], [0, y, 0.128], [-0.072 - long, y, 0.106], [-0.112 - long, y, 0.03], [-0.096 - long, y, -0.052], [-0.04, y, -0.09], [0.02, y, -0.086]], [0.04, 0.047, 0.047, 0.045, 0.042, 0.038, 0.028])
  }
  limb([[0.21, -0.05, 0.05], [0.16, -0.14, 0.01], [0.1, -0.185, -0.045], [0.03, -0.185, -0.09], [-0.04, -0.165, -0.1]], [0.058, 0.056, 0.049, 0.042, 0.031])
  limb([[0.08, 0, 0.085], [0.19, 0, 0.074], HEEL], [0.1, 0.085, 0.07])
  add(new T.SphereGeometry(0.07, 12, 10).translate(...HEEL))
}
/**
 * How a hand is turned that holds a long handle, and where its wrist is: never against its own arm. The hand goes on where the forearm ends,
 * both thumbs point up to the near end, and the backs of the hands look out: from photos of people with rakes and brooms.
 * along: to the far end. from: from the hand to its elbow. bend: how far the wrist has to give way aside, in radians. No wrist does more than about half of one.
 */
export function holds(k: number, along: T.Vector3, from: T.Vector3) {
  const [s, e] = [along.clone().normalize(), from.clone().normalize()]
  const y = s.clone().multiplyScalar(k)
  const x = e.clone().addScaledVector(s, -e.dot(s)).normalize()
  const turn = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, x.clone().cross(y)))
  // the handle lies across the palm at a slant, and that is half of it
  const off = Math.asin(Math.max(-1, Math.min(1, e.dot(y))))
  turn.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.max(-0.4, Math.min(0.4, off / 2))))
  return { turn, wrist: new T.Vector3(...HEEL).applyQuaternion(turn), bend: Math.abs(off / 2) }
}
