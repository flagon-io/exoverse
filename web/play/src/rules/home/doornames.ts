/**
 * What a door is called when one aims at it. Its name in the file of the home is the key that walks, layouts and copies know it by, so that stays
 * as it is. One that never got a real one, only "Door 3", is called after where it leads instead, by the rooms on both of its sides.
 */
import { areaOf, within } from '../base/cells'
import type { Plan, Point } from './plan'

type Floor = keyof Plan['floors']
/** Names that nobody chose: "Door 2", and "Door 2 2" for its copy. */
const NUMBERED = /^Door( \d+)+$/
/** What a room is by what stands in it, where nothing in it says so. */
const TELLS: [room: string, kinds: string[]][] = [
  ['Bathroom', ['toilet', 'tub', 'shower']], ['Bedroom', ['bed', 'bunk', 'crib']], ['Kitchen', ['range', 'fridge', 'dishwasher']],
  ['Laundry', ['washer', 'dryer']], ['Living room', ['sofa', 'television']], ['Study', ['desk', 'monitor']],
]
/** Rooms one only passes through. A door between one of these and any other belongs to the other one. */
const PASSED = [/hall|landing|corridor|foyer|entry|stair/i, /living|family|great/i, /dining|kitchen/i]
const SMALL = 30 // square feet; a room with nothing in it that is no bigger is a closet

const spot = (x: number, z: number, turn: number, u: number, v: number): Point => {
  const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)]
  return [x + u * c - v * s, z + u * s + v * c]
}
/** How far a spot is from a wall. */
const off = ([ax, az, bx, bz]: number[], [x, z]: Point) => {
  const [ex, ez] = [bx - ax, bz - az]
  const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)))
  return Math.hypot(x - ax - ex * t, z - az - ez * t)
}

/** What lies at a spot of a floor: every zone that no wall divides from that one, and what the room is called. Null outside. */
function roomAt(plan: Plan, floor: Floor, p: Point): { name?: string; area: number } | null {
  const zones = plan.house.zones[floor].map(([q]) => q)
  const first = zones.findIndex((q) => within(q, p))
  if (first < 0) return null
  const { walls, free = [], devices, things } = plan.floors[floor]
  const lines = [...walls, ...free].map((w) => w.slice(0, 4) as number[])
  const mine = new Set([first])
  for (const i of mine) {
    const q = zones[i]
    for (let k = 0; k < q.length; k++) {
      const [a, b] = [q[k], q[(k + 1) % q.length]]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      for (let t = 0.5; t < long; t += 1) {
        const m: Point = [a[0] + ((b[0] - a[0]) * t) / long, a[1] + ((b[1] - a[1]) * t) / long]
        const n: Point = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long]
        const over = zones.findIndex((o, j) => !mine.has(j) && [-0.2, 0.2].some((s) => within(o, [m[0] + n[0] * s, m[1] + n[1] * s])))
        if (over >= 0 && lines.every((l) => off(l, m) > 0.3)) mine.add(over)
      }
    }
  }
  const own = [...mine].map((i) => zones[i])
  const here = (p: Point) => own.some((q) => within(q, p))
  // the lamp of a room knows best
  const votes = new Map<string, number>()
  for (const d of devices) if (d.room && d.room !== 'Outdoors' && here(d.at)) votes.set(d.room, (votes.get(d.room) ?? 0) + (d.kind === 'light' ? 3 : 1))
  const kinds = new Set(things.filter(([, x, z]) => here([x, z])).map(([kind]) => kind))
  const name = [...votes].sort((a, b) => b[1] - a[1])[0]?.[0] ?? TELLS.find(([, all]) => all.some((k) => kinds.has(k)))?.[0]
  return { ...(name && { name }), area: own.reduce((s, q) => s + Math.abs(areaOf(q)), 0) }
}
const passed = (name: string) => { const i = PASSED.findIndex((r) => r.test(name)); return i < 0 ? PASSED.length : i }
const doorOf = (name: string) => (/closet|pantry|wardrobe/i.test(name) ? name : `${name} door`)

/** What to call the doors of a home that have only a number, by the names in its file. The two leaves of one door are called the same. */
export function doorNames(plan: Plan): Map<string, string> {
  const out = new Map<string, string>()
  const all = (Object.keys(plan.floors) as Floor[]).flatMap((floor) => plan.floors[floor].doors.map(([name, x, z, width, closed]) => ({ floor, name, x, z, width, closed, latch: spot(x, z, closed, width, 0) })))
  if (!all.some((d) => NUMBERED.test(d.name))) return out
  const taken = new Set(all.filter((d) => !NUMBERED.test(d.name)).map((d) => d.name))
  for (const d of all) {
    if (!NUMBERED.test(d.name)) continue
    const other = all.find((o) => o !== d && o.floor === d.floor && Math.hypot(o.latch[0] - d.latch[0], o.latch[1] - d.latch[1]) < 0.6)
    const known = other && (NUMBERED.test(other.name) ? out.get(other.name) : other.name)
    if (known) { out.set(d.name, known); continue }
    const sides = [-1.2, 1.2].map((v) => { const p = spot(d.x, d.z, d.closed, d.width / 2, v); return { p, room: roomAt(plan, d.floor, p) } })
    const [a, b] = sides.map((s) => s.room)
    let name = 'Door'
    if (a && b) {
      const [named, plain] = [[a, b].filter((r) => r.name).sort((p, q) => passed(q.name!) - passed(p.name!) || p.area - q.area), [a, b].filter((r) => !r.name).sort((p, q) => p.area - q.area)]
      if (plain[0] && plain[0].area <= SMALL) name = 'Closet'
      else if (named[0] && (!plain[0] || passed(named[0].name!) === PASSED.length)) name = doorOf(named[0].name!)
    } else if (a || b) {
      const [out_, in_] = a ? [sides[1], sides[0]] : [sides[0], sides[1]]
      const [dx, dz] = [out_.p[0] - in_.p[0], out_.p[1] - in_.p[1]]
      // the street is in front
      name = Math.abs(dz) < Math.abs(dx) ? 'Side door' : dz < 0 ? 'Back door' : taken.has('Front door') ? 'Side door' : 'Front door'
    }
    let shown = name
    for (let k = 2; taken.has(shown); k++) shown = `${name} ${k}`
    taken.add(shown)
    out.set(d.name, shown)
  }
  return out
}
