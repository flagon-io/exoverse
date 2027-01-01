/** Whoever goes home without their car finds it on its way: it comes up the street by itself, and parks at the curb in front of the house. */
import type { Point } from '@/rules/home/plan'
import { type Piece, route, somewhere } from '@/rules/earth/roads'
import type { Car } from '@/rules/play/drive'

const [LANE, FAST, BRAKES] = [7, 38, 9] // feet from the middle of the street, feet a second, and feet a second every second
const LAST = 420 // feet: the end of the way is all one gets to see
const POLITE = [7, 13, 19, 26, 32] // feet ahead of it where nobody may stand

/** The end of a way along the middle of a street, on the right hand side of it. */
export function lane(way: Point[], most = LAST): Point[] {
  const line = way.filter((p, i) => !i || Math.hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1]) > 0.5)
  const out: Point[] = []
  let left = most
  for (let i = line.length - 1; i > 0 && left > 0; i--) {
    const [a, b] = [line[i - 1], line[i]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [u, v] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
    const k = Math.min(long, left)
    left -= k
    out.unshift([b[0] - u * k - v * LANE, b[1] - v * k + u * LANE], [b[0] - v * LANE, b[1] + u * LANE])
  }
  return out
}
/** Where one is after some feet of a way, and how long all of it is. */
export function along(way: Point[], feet: number): Point {
  let left = Math.max(0, feet)
  for (let i = 0; i + 1 < way.length; i++) {
    const [a, b] = [way[i], way[i + 1]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (left <= long && long > 0) return [a[0] + ((b[0] - a[0]) * left) / long, a[1] + ((b[1] - a[1]) * left) / long]
    left -= long
  }
  return way[way.length - 1]
}
const longOf = (way: Point[]) => way.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - way[i][0], p[1] - way[i][1]), 0)

/** From somewhere down the street, on the side it parks on: whoever comes the other way would have to turn around in front of the house. Nothing if there is none. */
function wayTo(roads: Piece[], { x, z, yaw }: { x: number; z: number; yaw: number }): Point[] {
  for (let n = 0; n < 16; n++) {
    const from = somewhere(roads, [x, z], 200, 700, false, Math.random)
    const way = from ? lane(route(roads, from, [x, z]).slice(1, -1)) : []
    const [a, b] = way.slice(-2)
    if (b && (b[0] - a[0]) * -Math.sin(yaw) + (b[1] - a[1]) * -Math.cos(yaw) > 0) return way
  }
  return []
}
type On = { car: Car; way: Point[]; long: number; done: number; speed: number; end: { x: number; z: number; yaw: number } }
/** o.curb puts a car where it will stand in the end, if there is a street by now. */
export function startComeback(cars: Car[], o: { roads: () => Piece[]; curb: (car: Car) => boolean; put: (car: Car) => void; there: (car: Car) => void }) {
  const waiting = [...cars]
  let now: On | null = null
  let rest = 2.5 // seconds until the next one turns up
  return {
    /** Whether that one is still on its way. */
    comes: (car: Car) => now?.car === car || waiting.includes(car),
    /** Somebody has got in, or had it brought: it is theirs to drive. */
    leave(car: Car) { if (now?.car === car) now = null; const i = waiting.indexOf(car); if (i >= 0) waiting.splice(i, 1) },
    shift([x, z]: Point) { if (now) { now.way = now.way.map(([a, b]) => [a - x, b - z]); now.end.x -= x; now.end.z -= z } },
    tick(seconds: number, me: { x: number; z: number }) {
      if (!now) {
        if (!waiting.length || (rest -= seconds) > 0) return
        const car = waiting[0]
        if (!o.curb(car)) return void (rest = 1)
        waiting.shift()
        const end = { x: car.x, z: car.z, yaw: car.yaw }
        const way = [...wayTo(o.roads(), end), [end.x, end.z] as Point]
        const long = longOf(way)
        if (long > 60) {
          now = { car, way, long, done: 0, speed: FAST, end }
          ;[car.x, car.z] = way[0]
          o.put(car)
        } else o.put(car), o.there(car)
        return
      }
      const { car, way, long } = now
      const [ahead, back] = [along(way, now.done + 7), along(way, now.done - 7)]
      const inWay = POLITE.some((k) => { const [x, z] = along(way, now!.done + k); return Math.hypot(x - me.x, z - me.z) < 6 })
      const want = inWay ? 0 : Math.min(FAST, Math.sqrt(2 * BRAKES * Math.max(0, long - now.done)) + 1.5)
      now.speed += Math.max(-40 * seconds, Math.min(BRAKES * seconds, want - now.speed))
      now.done += now.speed * seconds
      if (now.done >= long - 0.1) {
        Object.assign(car, now.end)
        now = null
        rest = 4
        o.put(car)
        return o.there(car)
      }
      ;[car.x, car.z] = along(way, now.done)
      const off = Math.atan2(back[0] - ahead[0], back[1] - ahead[1]) - car.yaw
      car.yaw += Math.atan2(Math.sin(off), Math.cos(off)) * (now.done < 1 ? 1 : 1 - Math.exp(-7 * seconds))
      o.put(car)
    },
  }
}
