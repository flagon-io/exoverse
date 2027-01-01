/**
 * Stairs that go around a corner: a flight, a landing as deep as they are wide, and a second flight to the left or right. The plan of a
 * home knows only flights, so they become two of those, with the landing and what closes them underneath as steps that lie beside them.
 * internal/form/landings.go does the same on the server.
 */
import { holds, round } from '../base/cells'
import type { Building, Level, Stairs } from './form'
import { bendOf, boxAround, cornersOf, runs, type Shaped, stairsOver } from './forming'
import type { Floor, Plan, Point } from './plan'

type On = { level: Level; floor: Floor | null; rooms: Shaped[] }
const CLOSED = 3 // feet; a lower step reaches the ground by itself
const RAIL = [0.9, 3.6] as const

/** names: what the heights are called. b: the building the way it stands on the lot. */
export function aroundCorner(house: Plan['house'], s: Stairs, { from, to }: { from: On; to: On }, b: Building, name: () => [string, string]) {
  if (!from.floor || !to.floor) return
  const floor = from.floor
  const ground = from.level.floor
  const [low, high] = [ground + (s.low ?? 0), s.high === undefined ? to.level.floor : ground + s.high]
  const { after, first, landing, second } = bendOf(s)
  const middle = low + ((high - low) * after) / s.steps
  const lie = (f: typeof first) => {
    const [u, v] = [Math.sin((f.turn * Math.PI) / 180), -Math.cos((f.turn * Math.PI) / 180)]
    return (far: number, side: number): Point => [round(f.at[0] + u * far - v * side), round(f.at[1] + v * far + u * side)]
  }
  const close = (q: Point[], top: number) => { (house.wider ??= []).push([floor, q, round(ground), round(top)]) }
  close(cornersOf(boxAround(landing)), middle)
  for (const [f, steps, a, k] of [[first, after, low, middle], [second, s.steps - after, middle, high]] as const) {
    const [start, end] = name()
    house.levels[start] = round(a)
    house.levels[end] = round(k)
    const box = boxAround(stairsOver(f))
    const at = lie(f)
    const [p, q] = [at(0, 0), at(f.length, 0)]
    const deep = Math.abs(q[1] - p[1]) > Math.abs(q[0] - p[0])
    house.flights.push(deep ? [floor, cornersOf(box), p[1], start, q[1], end, steps, 'z'] : [floor, cornersOf(box), p[0], start, q[0], end, steps])
    const [run, rise] = [f.length / steps, (k - a) / steps]
    for (let i = 0; i < steps; i++) {
      const top = a + (i + 0.5) * rise
      if (top - ground >= CLOSED) close(cornersOf(boxAround([at(i * run, -f.width / 2), at((i + 1) * run, f.width / 2)])), top - rise - 0.02)
    }
  }
  if (!s.rails) return

  // around the opening above, but not where one steps off
  const near = (level: string, p: Point, q: Point) => {
    const m: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
    const l = Math.hypot(q[0] - p[0], q[1] - p[1])
    return b.walls.some((w) => w.level === level && runs(w.path.map((c) => b.corners[c]), w.short).some((r) => {
      const [x, z] = [m[0] - r.a[0], m[1] - r.a[1]]
      const d = x * r.dir[0] + z * r.dir[1]
      return Math.abs(((q[0] - p[0]) * r.dir[1] - (q[1] - p[1]) * r.dir[0]) / l) < 0.01 && Math.abs(x * r.dir[1] - z * r.dir[0]) < 0.6 && d > 0 && d < r.to - r.from
    }))
  }
  const indoors = (p: Point) => to.rooms.some((r) => holds(r.cell, p))
  const y = to.level.floor
  const over = stairsOver(s)
  over.forEach((p, i) => {
    const q = over[(i + 1) % over.length]
    const l = Math.hypot(q[0] - p[0], q[1] - p[1])
    if (i === 2 || l < 0.3) return
    const [m, n]: Point[] = [[(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], [((q[1] - p[1]) / l) * 0.6, (-(q[0] - p[0]) / l) * 0.6]]
    if (indoors([m[0] + n[0], m[1] + n[1]]) && indoors([m[0] - n[0], m[1] - n[1]]) && !near(to.level.id, p, q)) house.rails.push([to.floor!, p, q, round(y), round(y + 3), 0, 0.1])
  })
  // and up along both flights, for as far as there is room under the floor above
  const room = high - low - RAIL[1]
  // a level one goes down to the landing. From 3.5 feet on it would be drawn as a wall
  const rail = (p: Point, q: Point, foot: number, climb: number) => { if (!near(from.level.id, p, q)) house.rails.push([floor, p, q, round(foot + (climb ? RAIL[0] : 0.15)), round(foot + RAIL[1]), round(climb), 0.08]) }
  const [one, two, w] = [lie(first), lie(second), s.width / 2]
  const [up, on] = [middle - low, high - middle]
  const far = first.length * Math.min(1, room / up)
  if (far > 1) for (const k of [-1, 1]) rail(one(0.4, k * w), one(far, k * w), low, (up * (far - 0.4)) / first.length)
  if (room < up) return
  const k = s.bend!.to === 'right' ? 1 : -1
  rail(one(first.length, -k * w), one(first.length + s.width, -k * w), middle, 0)
  rail(one(first.length + s.width, -k * w), one(first.length + s.width, k * w), middle, 0)
  const last = second.length * Math.min(1, (room - up) / on)
  if (last > 1) for (const e of [-1, 1]) rail(two(0, e * w), two(last, e * w), middle, (on * last) / second.length)
}
