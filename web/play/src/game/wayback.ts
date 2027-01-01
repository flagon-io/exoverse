/** The door that stands behind whoever came to other ground without a ship: it stays open, and leads home. Nobody is ever stranded. */
import type * as T from 'three'
import type { Point } from '@/rules/home/plan'
import type { Land } from '@/scene/space/surface'
import { buildDoor, buildSheet } from '@/scene/things/door'

/** How close one walks up to it to be told, and to go through with a key. */
const NEAR = 9
/** How far behind somebody it stands: not so close that it has something to say right away. */
const FAR = 13
/** What is said at the way out of a place that no ship gets into. */
export const WAY_OUT = /^E: (go home|back to|climb back|go back|leave)/
/** Where it can stand: behind them if there is room, or else as close to that as there is. */
export function doorSpot(x: number, z: number, yaw: number, free: (x: number, z: number) => boolean): Point {
  for (const far of [FAR, FAR + 6, FAR + 14, FAR + 26, FAR + 44]) for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
    const at: Point = [x + Math.sin(yaw + a) * far, z + Math.cos(yaw + a) * far]
    if (free(...at)) return at
  }
  return [x + Math.sin(yaw) * FAR, z + Math.cos(yaw) * FAR]
}

/** hint: what it says, where it leads. go: takes one there. frame: how wide and high the frame is that it stands in, and how high over the ground that begins; it fills it then. */
export function startWayBack(root: T.Scene, land: Pick<Land, 'height'>, [x, z]: Point, to: Point, { hint, color, edge, frame, go }: { hint: string; color?: string; edge?: string | null; frame?: [wide: number, high: number, up?: number]; go: () => void }) {
  const sheet = frame && buildSheet(frame[0], frame[1], color)
  const door = sheet ?? buildDoor(color, edge)
  const half = frame ? frame[0] / 2 : 2.3
  // it looks at whoever it is for
  const turn = Math.atan2(to[0] - x, to[1] - z)
  door.root.position.set(x, land.height(x, z) + (frame?.[2] ?? 0), z)
  door.root.rotation.y = turn
  root.add(door.root)
  let [near, side, gone] = [false, 0, false]
  const use = () => (near && !gone ? ((gone = true), go(), true) : false)
  return {
    at: [x, z] as Point,
    tick(mx: number, mz: number, seconds: number, afoot: boolean) {
      door.tick(seconds)
      const [dx, dz] = [mx - x, mz - z]
      near = afoot && Math.hypot(dx, dz) < NEAR
      // through it, and not only past it
      const now = dx * Math.sin(turn) + dz * Math.cos(turn)
      const along = dx * Math.cos(turn) - dz * Math.sin(turn)
      const across = Math.abs(along)
      sheet?.feels(along, Math.hypot(dx, dz))
      if (near && across < half && (Math.abs(now) < 0.9 || (side && Math.sign(now) !== Math.sign(side) && Math.abs(side) < 4))) use()
      side = now
    },
    hint: () => (near ? hint : null),
    use,
    dispose: () => door.dispose(),
  }
}
export type WayBack = ReturnType<typeof startWayBack>
