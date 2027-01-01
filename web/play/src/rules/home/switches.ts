/**
 * Lights are turned on and off at a switch on the wall, so every light needs one. Few homes say where theirs are: each light that no switch
 * works gets one here, beside a door of its room, each time the home is raised. None of them is saved.
 */
import { within } from '../base/cells'
import { FIXTURES } from './fixtures'
import type { Device, Floor, Plan, Point } from './plan'

export const LIGHTS: readonly string[] = ['light', 'bulb', 'fan', ...FIXTURES]
const [UP, OFF, BESIDE, APART] = [3.8, 0.025, 0.55, 0.42] // feet: above the floor, in front of the wall, from the edge of a door, and from the next one
type Line = { a: Point; u: Point; long: number; half: number; gaps: [number, number][]; windows: [number, number][] }
type Spot = { at: Point; face: Point; out: Point; cost: number }

const far = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1])
const span = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a])
/** The walls of a floor, with the openings in them as feet from their start. */
function linesOf({ walls, free = [] }: Plan['floors'][Floor]): Line[] {
  const line = (x1: number, z1: number, x2: number, z2: number, thick: number, from: number, back: boolean, gaps: number[][], windows: number[][]): Line => {
    const long = Math.hypot(x2 - x1, z2 - z1) || 1
    const along = ([p, q]: number[]) => (back ? span(from - p, from - q) : span(p - from, q - from))
    return { a: [x1, z1], u: [(x2 - x1) / long, (z2 - z1) / long], long, half: thick / 24, gaps: gaps.map(along), windows: windows.map(along) }
  }
  return [
    ...walls.map(([x1, z1, x2, z2, gaps, windows, thick]) => { const flat = z1 === z2; return line(x1, z1, x2, z2, thick, flat ? x1 : z1, flat ? x2 < x1 : z2 < z1, gaps, windows) }),
    ...free.filter((w) => w[7] === undefined).map(([x1, z1, x2, z2, gaps, windows, thick]) => line(x1, z1, x2, z2, thick, 0, false, gaps, windows)),
  ]
}
/** How far along a wall the way from p to q goes through it, if it does. */
function through({ a, u, long }: Line, p: Point, q: Point): number | null {
  const side = ([x, z]: Point) => (x - a[0]) * -u[1] + (z - a[1]) * u[0]
  const [s, t] = [side(p), side(q)]
  if (s > 0 === t > 0) return null
  const k = s / (s - t)
  const along = (p[0] + (q[0] - p[0]) * k - a[0]) * u[0] + (p[1] + (q[1] - p[1]) * k - a[1]) * u[1]
  return along >= 0 && along <= long ? along : null
}

const done = new WeakMap<Plan['floors'][Floor], Omit<Device, 'floor'>[]>()
/** Everything on the walls and ceilings of a floor, with a switch for every light. */
export function wired(plan: Plan, layer: Floor): Omit<Device, 'floor'>[] {
  const floor = plan.floors[layer]
  let all = done.get(floor)
  if (!all) done.set(floor, (all = [...floor.devices, ...added(plan, layer)]))
  return all
}
function added(plan: Plan, layer: Floor): Omit<Device, 'floor'>[] {
  const floor = plan.floors[layer]
  const worked = new Set(floor.devices.flatMap((d) => d.works ?? []).concat(Object.values(plan.floors).flatMap((f) => f.devices.flatMap((d) => d.works ?? []))))
  const dark = floor.devices.filter((d) => LIGHTS.includes(d.kind) && !d.group && !worked.has(d.id))
  if (!dark.length) return []
  const zones = plan.house.zones[layer]
  const zone = (p: Point) => zones.find(([o]) => within(o, p))
  const lines = linesOf(floor)
  const doors = floor.doors.map(([, x, z, width, closed]) => { const c = (closed * Math.PI) / 180; return { hinge: [x, z] as Point, mid: [x + (Math.cos(c) * width) / 2, z + (Math.sin(c) * width) / 2] as Point, width } })
  const tall = floor.things.filter(([, , , , , , , high]) => high > 0.5)
  /** Whether furniture is at a spot, between two heights. */
  const full = ([px, pz]: Point, from: number, to: number) => tall.some(([, x, z, w, deep, turn, low, high]) => {
    const c = (-turn * Math.PI) / 180
    const [dx, dz] = [px - x, pz - z]
    return low < to && low + high > from && Math.abs(dx * Math.cos(c) - dz * Math.sin(c)) < w / 2 + 0.15 && Math.abs(dx * Math.sin(c) + dz * Math.cos(c)) < deep / 2 + 0.15
  })
  const taken: Point[] = floor.devices.filter((d) => d.y > 0).map((d) => d.at)

  /** Both sides of a wall at so many feet along it, where there is bare wall and room to stand. */
  const sides = (l: Line, d: number, cost: number): Spot[] => {
    if (d < 0.35 || d > l.long - 0.35 || [...l.gaps, ...l.windows].some(([p, q]) => d > p - 0.3 && d < q + 0.3)) return []
    const on: Point = [l.a[0] + l.u[0] * d, l.a[1] + l.u[1] * d]
    return [1, -1].flatMap((side): Spot[] => {
      const face: Point = [-l.u[1] * side, l.u[0] * side]
      const to = (n: number): Point => [on[0] + face[0] * n, on[1] + face[1] * n]
      const [at, out] = [to(l.half + OFF), to(l.half + 0.9)]
      const room = zone(out)
      if (!room || taken.some((t) => far(t, at) < APART)) return []
      // not behind another wall that ends there, and not behind a cupboard
      if (lines.some((o) => o !== l && through(o, at, out) !== null)) return []
      const y = room[1] + UP
      if (full(to(l.half + 0.25), y - 0.1, y + 0.5)) return []
      // and better where one can stand in front of it
      return [{ at, face, out, cost: cost + (full(to(l.half + 1.8), room[1] + 0.6, y) ? 4 : 0) }]
    })
  }
  const byDoors = () => lines.flatMap((l) => l.gaps.flatMap(([p, q]) => [p, q].flatMap((edge, end) => [0, 1, 2, 3].flatMap((n) => {
    const d = edge + (end ? 1 : -1) * (BESIDE + n * 0.5)
    const way: Point = [l.a[0] + l.u[0] * edge, l.a[1] + l.u[1] * edge]
    // the hand is where the door opens, and not where it hangs
    return sides(l, d, n + (doors.some((o) => far(o.hinge, way) < 0.7) ? 1.5 : 0))
  }))))
  const anywhere = () => lines.flatMap((l) => Array.from({ length: Math.max(0, Math.floor(l.long)) }, (_, i) => sides(l, i + 0.5, 6)).flat())
  /** Whether one sees the light from there without a wall or a door between. */
  const sees = (p: Point, q: Point) => lines.every((l) => {
    const d = through(l, p, q)
    if (d === null) return true
    const at: Point = [l.a[0] + l.u[0] * d, l.a[1] + l.u[1] * d]
    return l.gaps.some(([a, b]) => d > a && d < b) && !doors.some((o) => far(o.mid, at) < o.width / 2 + 0.3)
  })

  const rooms = new Map<string, typeof dark>()
  for (const d of dark) { const key = zone(d.at) ? `in ${d.room}` : d.id; rooms.set(key, [...(rooms.get(key) ?? []), d]) }
  const out: Omit<Device, 'floor'>[] = []
  for (const [key, lights] of rooms) {
    const indoors = key.startsWith('in ')
    const spots = lights.flatMap((d) => (d.spots ? [d.at, ...d.spots] : [d.at]))
    const best = (list: Spot[]) => list.filter((s) => !taken.some((t) => far(t, s.at) < APART) && (!indoors || spots.some((p) => sees(s.out, p))))
      .map((s) => ({ s, cost: s.cost + Math.min(...spots.map((p) => far(s.out, p))) * 0.4 })).sort((a, b) => a.cost - b.cost)[0]?.s
    const spot = best(byDoors()) ?? best(anywhere())
    if (!spot) continue
    taken.push(spot.at)
    const turn = (Math.round((Math.atan2(-spot.face[0], spot.face[1]) * 180) / Math.PI) + 360) % 360
    // the one for the porch hangs inside
    const here = zone(spot.out)
    const room = indoors ? lights[0].room : floor.devices.find((d) => d.room !== 'Outdoors' && LIGHTS.includes(d.kind) && zone(d.at) === here)?.room ?? 'Hall'
    out.push({ id: `wall.for.${lights[0].id}`, kind: 'wallswitch', name: 'Light switch', room, at: spot.at, y: here![1] + UP, turn, works: lights.map((d) => d.id) })
  }
  return out
}
