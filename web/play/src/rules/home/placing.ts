/**
 * Where a chore puts what it needs in a home: next to the furniture that is there, wherever somebody has moved it, and never in a wall or in
 * front of a door. Nothing here knows the house. chores.ts draws all of it, and starters.quests.test.ts tries it in every home we give away.
 */
import { dice } from '../base/dice'
import { type House, turned } from './house'
import { TOPS } from './needs'
import type { Point } from './plan'
import { drives } from '../things/vehicles'
import { air, push, support, taken } from '../play/walk'

export type Thing = { kind: string; x: number; y: number; z: number; w: number; d: number; h: number; turn: number }
export type At = { x: number; y: number; z: number }
/** What says that somebody works on things there. */
export const TOOLS = ['garagedoor', 'mower', 'toolchest', 'toteshelf']
/** What makes a room a kitchen. */
export const COOKS = ['range', 'fridge', 'dishwasher', 'pantry', 'sink']
/** What each of these is put next to: the first of them that a home has. */
export const NEXT_TO = {
  pile: ['bed', 'sofa'], bag: ['pantry', 'fridge', 'range', 'dishwasher', 'sink'], wet: ['washer', 'tub', 'sink', 'vanity', 'faucet'], hose: ['dryer', 'washer', 'range', 'tub', 'sink'], board: ['washer', 'dryer', 'bed', 'sofa'], tools: ['shedbase', 'plytables'],
}
const NOBODY = { x: Infinity, z: Infinity }
export const one = (all: Thing[], ...kinds: string[]): Thing | undefined => kinds.flatMap((k) => all.filter((t) => t.kind === k))[0]

/** Whether somebody could stand at a spot on a floor. */
export function clear(x: number, y: number, z: number, wide: number) {
  const w = { x, y, z }
  push(w, () => false, wide)
  return !taken(x, y, z) && Math.hypot(w.x - x, w.z - z) < 0.04 && Math.abs(support(x, z, y + 0.4) - y) < 0.3
}
/** A free piece of floor close to something, at first where it is looked at from. from_: who has to be so far away from it. */
export function beside(t: Thing, wide: number, from = 1.2, away = 0, taken: At[] = [], from_: { x: number; z: number } = NOBODY): At | null {
  for (let off = from; off < 11; off += 0.8) for (const a of [0, 0.5, -0.5, 1, -1, 1.57, -1.57, 2.2, -2.2, 3.14]) {
    const [u, v] = [Math.sin(a) * (t.w / 2 + off), Math.cos(a) * (t.d / 2 + off)]
    const [x, z] = turned(t.x, t.z, t.turn, [u, v])
    if (!clear(x, t.y, z, wide) || Math.hypot(x - from_.x, z - from_.z) < away || taken.some((o) => Math.abs(o.y - t.y) < 3 && Math.hypot(o.x - x, o.z - z) < 2.5)) continue
    // on the same side of every wall
    const l = Math.hypot(x - t.x, z - t.z)
    let free = true
    for (let k = Math.max(t.w, t.d) / 2 + 0.3; k < l && free; k += 0.4) free = air(t.x + ((x - t.x) * k) / l, t.y + 3.9, t.z + ((z - t.z) * k) / l)
    if (free) return { x, y: t.y, z }
  }
  return null
}
/** A gap next to something, with a wall right behind it, and not only a cabinet: in nobody's way, and in front of no door. */
export function gap(t: Thing, wide: number): At | null {
  for (let off = wide + 0.1; off < 3; off += 0.4) for (const side of [1, -1]) {
    const spot = (back: number) => turned(t.x, t.z, t.turn, [side * (t.w / 2 + off), -t.d / 2 + back])
    const [x, z] = spot(wide + 0.15)
    const [p, q] = spot(-0.3)
    if (!clear(x, t.y, z, wide) || [1.5, 4.4].some((up) => air(p, t.y + up, q, () => true))) continue
    // not in the next room: from its side to there nothing is in between
    const from = turned(t.x, t.z, t.turn, [side * (t.w / 2 - 0.2), wide + 0.15 - t.d / 2])
    if ([t.h + 0.25, Math.max(5, t.h + 0.25)].some((up) => Array.from({ length: 9 }, (_, i) => i / 8).every((k) => air(from[0] + (x - from[0]) * k, t.y + up, from[1] + (z - from[1]) * k)))) return { x, y: t.y, z }
  }
  return null
}
/** Whether no wall is between two spots on the same floor. */
function open(a: { x: number; z: number }, b: { x: number; z: number }, y: number) {
  const l = Math.hypot(b.x - a.x, b.z - a.z)
  for (let k = 0; k < l; k += 0.2) if (!air(a.x + ((b.x - a.x) * k) / l, y, a.z + ((b.z - a.z) * k) / l)) return false
  return true
}
/** On the floor next to something, against the wall behind it, and not on the other side of the one beside it. */
export function against(t: Thing, free: (at: At) => boolean = () => true): At | null {
  for (const k of [1, -1]) for (const off of [0.6, 1.1]) {
    const [x, z] = turned(t.x, t.z, t.turn, [k * (t.w / 2 + off), 0.75 - t.d / 2])
    // with nothing behind it, it would stand there by itself
    const back = [0.2, 0.5, 0.9].some((by) => { const [p, q] = turned(t.x, t.z, t.turn, [k * (t.w / 2 + off), -t.d / 2 - by]); return [1.5, 4.4].every((up) => !air(p, t.y + up, q, () => true)) })
    if (back && free({ x, y: t.y, z }) && clear(x, t.y, z, 0.35) && open(t, { x, z }, t.y + 3.9)) return { x, y: t.y, z }
  }
  return null
}
const top = (t: Thing) => t.y + t.h
/** Whether something is more of a roof than a thing: all of the other one is under it, with room to stand. */
const covers = (o: Thing, t: Thing) => { const [p, q] = turned(0, 0, -o.turn, [t.x - o.x, t.z - o.z]); return top(o) > top(t) + 4 && Math.abs(p) + Math.min(t.w, t.d) / 2 <= o.w / 2 && Math.abs(q) + Math.min(t.w, t.d) / 2 <= o.d / 2 && o.w * o.d > 2 * t.w * t.d }
/** Room on top of something, where nothing stands yet. */
export function perch(t: Thing, all: Thing[], n = 0, room = 0.2): At | null {
  const spots: Point[] = [[0.3, 0.28], [-0.3, 0.28], [0.3, -0.2], [-0.32, -0.2], [0, 0.3], [0, 0]]
  for (let i = 0; i < spots.length; i++) {
    const [u, v] = spots[(i + n) % spots.length]
    const [x, z] = turned(t.x, t.z, t.turn, [u * t.w, v * t.d])
    const taken = all.some((o) => { if (o === t || covers(o, t) || o.y > top(t) + 1.2 || top(o) < top(t) + 0.05) return false; const [p, q] = turned(0, 0, -o.turn, [x - o.x, z - o.z]); return Math.abs(p) < o.w / 2 + room && Math.abs(q) < o.d / 2 + room })
    if (!taken) return { x, y: top(t), z }
  }
  return null
}
/** Right in front of something, at about the height of a hand. */
export const before = (t: Thing): At => { const [x, z] = turned(t.x, t.z, t.turn, [0, t.d / 2 + 0.05]); return { x, y: t.y, z } }
/** What is made to work on things. */
const BENCHES = ['garagedesk', 'workbench', 'worktable']
/** The workbench closest to the tools and whatever drives, or else the nearest table or desk: where one works on things. Without any tools it is no place at all. */
export function shop(all: Thing[]): Thing | undefined {
  const tools = all.filter((t) => TOOLS.includes(t.kind) || drives(t.kind))
  if (!tools.length) return undefined
  const near = (t: Thing) => Math.min(...tools.map((c) => Math.hypot(c.x - t.x, c.z - t.z) + Math.abs(c.y - t.y) * 9))
  const tops = all.filter((t) => TOPS.includes(t.kind) && near(t) < 34).sort((a, b) => near(a) - near(b))
  // the dining table may be closer, right behind the wall
  return tops.find((t) => BENCHES.includes(t.kind)) ?? tops[0]
}
/** Where one works on things, or whatever comes closest. */
export const bench = (all: Thing[]) => shop(all) ?? one(all, ...TOPS)
/** Where the rake hangs and the leaf blower lies: in the shed, or else where one works on things. */
export const toolsAt = (all: Thing[]) => one(all, ...NEXT_TO.tools) ?? bench(all)
/** Where the leaf blower lies: on whatever there is in the shed, or on the workbench, and on a crate next to it if that is full or folded up. all: with the gadgets on them. */
export function blowerAt(all: Thing[]): Lying | null {
  const cabinets = all.filter((o) => o.kind === 'shedbase')
  const desk = bench(all)
  const tops = [...cabinets, ...(desk && !cabinets.length && !all.some((o) => o.kind === 'plytables') ? [desk] : [])]
  // in plain sight and with room around it, or else wherever it fits
  for (const wide of [1.9, 1.35, 1]) for (const t of tops) { const at = along(t, all, wide); if (at) return at }
  // nothing of anybody's is moved for it: then it has a crate of its own
  const by = cabinets[0] ?? one(all, 'plytables') ?? desk
  const at = by && beside(by, 1, 1.1)
  return at ? { ...at, y: at.y + CRATE, turn: by.turn, crate: true } : null
}
/** Something long that lies along a top. turn: of what it lies on. crate: that it is on one of its own, on the floor. */
export type Lying = At & { turn: number; crate?: true }
/** How high that crate is. */
export const CRATE = 2
/** Room for something long on top of a cabinet, from the middle outwards, as long as somebody can stand in front of it. wide: half of what stays free. */
function along(t: Thing, all: Thing[], wide: number): Lying | null {
  const on = all.filter((o) => o !== t && !covers(o, t) && o.y < top(t) + 1.55 && top(o) > top(t) + 0.05)
  for (let u = 0; u <= t.w / 2 - 1; u += 0.25) for (const side of u ? [1, -1] : [1]) for (const v of [0.05, 0.2]) {
    const spot = (more: number, out: number) => turned(t.x, t.z, t.turn, [side * u + more, out])
    const taken = [-1, -0.5, 0, 0.5, 1].some((k) => { const [x, z] = spot(k * wide, v * t.d); return on.some((o) => { const [p, q] = turned(0, 0, -o.turn, [x - o.x, z - o.z]); return Math.abs(p) < o.w / 2 + 0.45 && Math.abs(q) < o.d / 2 + 0.45 }) })
    if (taken) continue
    const [sx, sz] = spot(0, t.d / 2 + 1.5)
    if (!clear(sx, t.y, sz, 0.9)) continue
    const [x, z] = spot(0, v * t.d)
    return { x, y: top(t), z, turn: t.turn }
  }
  return null
}
/** Where Tilda is met, at every home the same: outside, in front of the front door and a few steps to the side that has the driveway, so that one sees her from the
 * door. For a door in the air, and whoever steps out of it. at: from the plan to where the home stands. ok: whether a spot there may be used at all. */
export function meetAt({ SITE, DOORS, HOUSE }: House, at: (p: Point) => Point, ok: (p: Point) => boolean): At | null {
  const [x, z] = HOUSE.start
  const door = DOORS.filter((d) => !d.gate && d.y < 7).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0] ?? { x, z: z - 6 }
  const l = Math.hypot(x - door.x, z - door.z) || 1
  const [u, v] = [(x - door.x) / l, (z - door.z) / l]
  const way = SITE.apron ?? []
  const drive = way.reduce((n, [p, q]) => n + (p - x) * -v + (q - z) * u, 0) < 0 ? -1 : 1
  // a small piece of lawn in front of the house is still better than a large one somewhere else
  for (const wide of [4.5, 3, 2.2]) for (const far of [6, 9, 12, 3, 16, 20]) for (const side of [9, 12, 15, 7, 18, 22]) for (const k of [drive, -drive]) {
    const p = at([x + u * far - v * side * k, z + v * far + u * side * k])
    if (ok(p) && clear(p[0], 0, p[1], wide)) return { x: p[0], y: 0, z: p[1] }
  }
  return null
}
/** How well somebody looks at a thing: the cosine of how far off they are, or -1. The leaf blower is long, so whoever looks at any of it means it, whatever else is close by. way: where they look. */
export function aimedAt(p: At & { id: string; mid: number; idle?: boolean }, eyes: At, way: number[]): number {
  const [dx, dy, dz] = [p.x - eyes.x, p.y + p.mid - eyes.y, p.z - eyes.z]
  const far = Math.hypot(dx, dy, dz)
  const on = (dx * way[0] + dy * way[1] + dz * way[2]) / far
  if (p.id === 'blower') return far < 9 && on > 0 && far * Math.sqrt(Math.max(0, 1 - on * on)) < (p.idle ? 0.9 : 1.4) ? 2 : -1
  // what has nothing to do any more only answers when one looks right at it, and leaves the dishwasher next to it alone
  return far > (p.id === 'bin' ? 9 : 7) || (p.idle && on < 0.985) ? -1 : on
}
/** Where the rake leans: next to where the tools are, or to anything else in the same room that has a gap beside it, and never on a locker or in front of one. turn: of what it leans next to. */
export function rakeAt(all: Thing[], lockers: Thing[] = []): { at: At; turn: number; leans: boolean } | null {
  const t = toolsAt(all)
  if (!t) return null
  const free = (o: At) => lockers.every((l) => { const [u, v] = turned(0, 0, -l.turn, [o.x - l.x, o.z - l.z]); return Math.abs(l.y - o.y) > 6 || Math.abs(u) > l.w / 2 + 0.9 || v > l.d / 2 + 2.5 || v < -l.d })
  const far = (o: Thing) => Math.hypot(o.x - t.x, o.z - t.z)
  const others = all.filter((o) => o !== t && o.h > 2 && !covers(o, t) && !drives(o.kind) && Math.abs(o.y - t.y) < 0.5 && far(o) < 14 && open(t, o, t.y + 3.9)).sort((a, b) => far(a) - far(b))
  for (const o of [t, ...others]) { const at = against(o, free); if (at) return { at, turn: o.turn, leans: true } }
  const bare = atWall(t, free)
  if (bare) return bare
  const at = beside(t, 0.6, 0.8)
  return at && { at, turn: t.turn, leans: false }
}
/** The closest piece of bare wall in the same room that something can lean on, and never right in front of what one works at. */
function atWall(t: Thing, free: (at: At) => boolean): { at: At; turn: number; leans: true } | null {
  const spots: { at: At; turn: number; far: number }[] = []
  for (const more of [0, 90, 270, 180]) for (let u = -12; u <= 12; u += 0.5) for (let v = -12; v <= 12; v += 0.25) {
    const far = Math.hypot(u, v)
    if (far > 12 || (Math.abs(u) < t.w / 2 + 0.6 && Math.abs(v) < t.d / 2 + 4)) continue
    const [x, z] = turned(t.x, t.z, t.turn, [u, v])
    const turn = t.turn + more
    // a wall behind all of it, and no doorway
    const wall = [-0.6, 0, 0.6].every((k) => { const [p, q] = turned(x, z, turn, [k, -0.65]); return [1.5, 4.4].every((up) => !air(p, t.y + up, q, () => true)) })
    if (wall) spots.push({ at: { x, y: t.y, z }, turn, far })
  }
  const best = spots.sort((a, b) => a.far - b.far).find(({ at }) => free(at) && clear(at.x, at.y, at.z, 0.4) && open(t, at, t.y + 3.9))
  return best ? { at: best.at, turn: best.turn, leans: true } : null
}
/** Every house has a fern in the kitchen: in a gap along the wall, or else in a pot on the island or the table, or else wherever there is room. */
export function fern(all: Thing[]): { at: At | null; pot: boolean } {
  const kitchen = one(all, ...COOKS)
  const floor = all.filter((t) => COOKS.includes(t.kind)).map((t) => gap(t, 0.8)).find(Boolean)
  if (floor) return { at: floor, pot: false }
  const near = (t: Thing) => (kitchen ? Math.hypot(t.x - kitchen.x, t.z - kitchen.z) + Math.abs(t.y - kitchen.y) * 9 : 99)
  const on = all.filter((t) => TOPS.includes(t.kind) && t.h < 3.8 && near(t) < 16).sort((a, b) => near(a) - near(b)).map((t) => perch(t, all, 1)).find(Boolean)
  return on ? { at: on, pot: true } : { at: kitchen ? (beside(kitchen, 0.7, 1.6) ?? beside(kitchen, 0.5)) : null, pot: false }
}
/** Where dirty dishes are left: some on every floor, as far as there are tables. which: those that nobody has picked up yet. */
export function dishes(all: Thing[], which = [0, 1, 2]): { n: number; at: At }[] {
  const garage = shop(all)
  const others = TOPS.flatMap((k) => all.filter((t) => t.kind === k && t !== garage && t.h < 3.6))
  // whoever has only the one table eats where they work
  const tops = others.length || !garage ? others : [garage]
  const floors = new Map<number, Thing>()
  for (const t of tops) { const f = Math.round(t.y / 2); if (!floors.has(f)) floors.set(f, t) }
  const some = [...floors.values(), ...tops].filter((t, n, a) => a.indexOf(t) === n)
  const out: { n: number; at: At }[] = []
  for (const n of which) {
    // a plate wants more room than there is next to some lamps
    const at = [0.42, 0.2].flatMap((room) => some.map((_, k) => perch(some[(n + k) % some.length], all, n, room))).find((at) => at && !out.some((p) => Math.hypot(p.at.x - at.x, p.at.y - at.y, p.at.z - at.z) < 0.9))
    if (at) out.push({ n, at })
  }
  return out
}
/** What one can wake up in, the largest first. */
export function beds(all: Thing[]): Thing[] {
  const out = all.filter((t) => t.kind === 'bed').sort((a, b) => b.w * b.d - a.w * a.d || a.x - b.x || a.z - b.z)
  return out.length ? out : all.filter((t) => t.kind === 'sofa').slice(0, 1)
}
/** Next to the largest bed there is, or a sofa. place: whoever lives with somebody has the next largest, or the floor beside one. */
export function bedside(all: Thing[], place = 0): At | null {
  const some = beds(all)
  if (!some.length) return null
  const taken: At[] = []
  for (let n = 0; n <= place; n++) {
    const free = beside(some[n % some.length], 0.9, 1.3, 0, taken)
    if (free) taken.push(free)
  }
  return taken.at(-1) ?? null
}
/** Room for a door in the air next to where one works, and for whoever comes out of it. */
export const doorAt = (t: Thing, away = 0, from?: { x: number; z: number }) => beside(t, 1.6, 2, away, [], from)
/** Beside the way out of the front door, for what stands at a street where no map knows of one: never straight ahead. From where one stands in front of the house, turned as it is. wide: the room it takes. */
export function aside([x, z]: Point, turn: number, wide: number, taken: At[] = []): (At & { turn: number }) | null {
  for (const far of [14, 18, 10, 23, 28, 6, 34]) for (const side of [8, -8, 11, -11, 15, -15, 20, -20]) {
    const p = turned(x, z, turn, [side, far])
    if (clear(p[0], 0, p[1], wide) && !taken.some((t) => Math.hypot(t.x - p[0], t.z - p[1]) < wide + 3)) return { x: p[0], y: 0, z: p[1], turn }
  }
  return null
}
/** How far a spot is from the edge of something on the ground. */
export function awayFrom(t: Pick<Thing, 'x' | 'z' | 'w' | 'd' | 'turn'>, [x, z]: Point) {
  const [u, v] = turned(0, 0, -t.turn, [x - t.x, z - t.z])
  return Math.hypot(Math.max(0, Math.abs(u) - t.w / 2), Math.max(0, Math.abs(v) - t.d / 2))
}
/** Room around a heap of leaves, in feet from its middle: whoever wants to use something doesn't have to dig for it first. */
export const HEAP = 4
/** Where one can stand in front of a house and see it: at x, z, or a few steps from there if a tree or a fence is right ahead, which the map puts wherever it knows one.
 * turn: the way one looks. house: whether a spot is in the house. Null where nothing is any better. */
export function inSight([x, z]: Point, turn: number, house: (x: number, z: number) => boolean): Point | null {
  const from = (p: Point, side: number, on: number) => turned(p[0], p[1], turn, [side, -on])
  const sees = (p: Point) => {
    let far = 1
    while (far < 40 && !house(...from(p, 0, far))) far += 0.5
    // porches, steps and pots belong to it
    const free = far < 40 ? far - 7 : 12
    for (let on = 0.5; on < free; on += 0.5) for (const side of [-1.5, 0, 1.5]) {
      const [a, b] = from(p, side, on)
      const at = { x: a, y: 0, z: b }
      push(at, () => false, 0.7, 6, 2.5)
      if (Math.hypot(at.x - a, at.z - b) > 0.04) return false
    }
    return far > 5
  }
  const sides = [0, 3, -3, 6, -6, 9, -9, 12, -12]
  const spots = [0, 3, 6, -4, -8].flatMap((on) => sides.map((side) => ({ p: from([x, z], side, on), far: Math.hypot(side, on) }))).sort((a, b) => a.far - b.far)
  return spots.find(({ p }) => !house(...p) && clear(p[0], 0, p[1], 1) && sees(p))?.p ?? null
}
/** Where a few heaps of leaves lie around the front of a house: on no thing, and not on the way to the door. ok: where they may lie, the best first. The next
 * only counts where that leaves too few: somebody has to rake all of them, so there are always enough if there is any room at all. */
export function heapsAround([x, z]: Point, turn: number, things: Pick<Thing, 'x' | 'z' | 'w' | 'd' | 'turn'>[], ok: ((p: Point) => boolean)[], many = 5): Point[] {
  const spots: Point[] = []
  for (const fits of ok) for (let n = 0, roll = dice(7); n < 900 && spots.length < many; n++) {
    const [a, l] = [roll() * Math.PI * 2, 9 + roll() * (22 + n / 20)]
    const p: Point = [x + Math.cos(a) * l, z + Math.sin(a) * l]
    const [u, v] = turned(0, 0, -turn, [p[0] - x, p[1] - z])
    if (Math.abs(u) < HEAP && v < 14) continue
    if (!spots.some((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) < 9) && !things.some((t) => awayFrom(t, p) < HEAP) && clear(p[0], 0, p[1], 1.4) && fits(p)) spots.push(p)
  }
  return spots
}
/** In front of one's own door, for what is brought there: from where one stands in front of the house up to it, and a step to the side, so that nobody has to climb over it. side: away from the door. */
export function doorstep([x, z]: Point, turn: number): At & { side: number } {
  const put = (side: number, far: number) => turned(x, z, turn, [side, -far])
  const free = ([a, b]: Point, y: number, room: number) => { const at = { x: a, y, z: b }; push(at, () => false, room, 4); return Math.hypot(at.x - a, at.z - b) < 0.05 }
  // up to the door, over whatever steps there are, as whoever lives here would
  let [y, far] = [Math.max(0, support(x, z, 0.4)), 0]
  for (let next = 0.25; next < 60; next += 0.25) {
    const p = put(0, next)
    const up = support(...p, y)
    // a crack between two steps, or between the porch and the wall, is no way down: the floor goes on right behind it
    if (up < y - 0.1 && [0.25, 0.5, 0.75].some((k) => support(...put(0, next + k), y) > y - 0.1)) continue
    if (!Number.isFinite(up) || up < y - 1.1 || !free(p, up, 0.5)) break
    ;[y, far] = [up, next]
  }
  // and out of the way there, on the same floor
  for (const room of [0.95, 0.7]) for (let back = 0.8; back < Math.min(far, 9); back += 0.6) for (const side of [2.3, -2.3, 3, -3, 3.8, -3.8]) {
    const p = put(side, far - back)
    if (Math.abs(support(...p, y) - y) < 0.1 && free(p, y, room)) return { x: p[0], y, z: p[1], side: Math.sign(side) }
  }
  const p = put(0, Math.max(0, far - 2.5))
  return { x: p[0], y: Math.max(0, support(...p, y)), z: p[1], side: 1 }
}
