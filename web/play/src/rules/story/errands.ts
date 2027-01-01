/** A round of parcels: a few front doors nearby, in an order that makes sense. */
import { turned } from '../home/house'
import type { Point } from '../home/plan'
import { rough } from '../base/rough'
import type { Building, Road } from '../earth/tile'

export type Street = { at: Point; buildings: Building[]; roads: Road[] }
/** The spots in front of up to `count` doors around a place. */
export function round(tiles: Street[], from: Point, count: number, roll: () => number, far = 1200): Point[] {
  const all = tiles.flatMap((t) => t.buildings.filter((b) => b.kind === 'house').map((b) => ({ b, t, d: Math.hypot(b.outline[0][0] + t.at[0] - from[0], b.outline[0][1] + t.at[1] - from[1]) }))).filter((o) => o.d > 120 && o.d < far)
  const doors: Point[] = []
  while (doors.length < count && all.length) {
    const [{ b, t }] = all.splice(Math.floor(roll() * all.length), 1)
    const { door } = rough(b, t.roads)
    if (!door) continue
    const [x, z] = turned(door.x, door.z, door.turn, [0, 3])
    const at: Point = [x + t.at[0], z + t.at[1]]
    if (doors.every((o) => Math.hypot(o[0] - at[0], o[1] - at[1]) > 130)) doors.push(at)
  }
  // always on to the closest one that is left
  const out: Point[] = []
  for (let here = from; doors.length; here = out.at(-1)!) {
    doors.sort((a, b) => Math.hypot(a[0] - here[0], a[1] - here[1]) - Math.hypot(b[0] - here[0], b[1] - here[1]))
    out.push(doors.shift()!)
  }
  return out
}
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
