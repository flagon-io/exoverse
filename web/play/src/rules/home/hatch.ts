/**
 * Where the hatch, which is the way to the lab, would go in a home, as long as nobody has said so (dig.ts). A plan can have a hatch of its own, and then that is
 * the first suggestion. Everywhere else it is in the shed, or else in the garage, or else behind the house. It depends on nothing but the plan and
 * what stands in it, so it is the same every time.
 */
import { parts } from './furniture'
import { type Block, footprint, type House, inside, rect, turned } from './house'
import { blocks, type Item, outlineOf, overlap } from './layout'
import type { Floor, Point } from './plan'
import { drives } from '../things/vehicles'

/** house: somewhere in it that has no better name, which only a hatch of its own can be. */
export type Where = 'shed' | 'garage' | 'basement' | 'house' | 'yard'
export type Way = { where: Where; /** Whether it is in the plan, or somebody has put it there. */ own: boolean; item: Item }
/** What is known of the ground around a house once it stands somewhere, as its own plan has it: the lot, and whether a spot is free. */
export type Yard = { lot?: Point[]; clear?: (x: number, z: number) => boolean }
export const WAY = 'way down'
/** What every screen in the house says, a piece more of it with each one that is back online: LOOK…, LOOK OUT…, LOOK OUTSIDE. */
export const LOOK = ['LOOK', 'LOOK OUT', 'LOOK OUTSIDE'] as const

const [WIDE, HIGH] = [3.1, 0.09]
export const PAD = 0.1 // feet, what it lies on in the grass
/** What a suggestion leaves free around its middle, so that one can walk up to it. */
export const TAKES = rect(-1.65, -2.05, 3.8, 3.65)
/** Where one stands in front of it, and comes back out: in front of it, or if need be on its left. */
export const STAND: Point[][] = [rect(-1.5, 1.6, 3, 1.8), rect(-3.4, -1.3, 1.75, 2.6)]
export const HEAD = 6.2 // feet, what has to be free over it

type Box = Pick<Block, 'kind' | 'outline' | 'low' | 'high'>
type Way_ = { mid: Point; /** Along it, one foot. */ along: Point; wide: number; y: number }
export const middle = (q: Point[]): Point => [q.reduce((s, p) => s + p[0], 0) / q.length, q.reduce((s, p) => s + p[1], 0) / q.length]
const box = (q: Point[]) => [Math.min(...q.map((p) => p[0])), Math.max(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[1]))]
const near = (a: Point[], b: Point[]) => { const [p, q] = [box(a), box(b)]; return p[0] < q[1] && p[1] > q[0] && p[2] < q[3] && p[3] > q[2] }
export const hits = (a: Point[], b: Point[]) => near(a, b) && overlap(a, b)
/** Whether something overlaps any of some outlines, for asking about the same ones many times. */
export const any = (all: Point[][]) => {
  const known = all.map((q) => ({ q, at: box(q) }))
  return (a: Point[]) => { const [x0, x1, z0, z1] = box(a); return known.some(({ q, at }) => at[0] < x1 && at[1] > x0 && at[2] < z1 && at[3] > z0 && overlap(a, q)) }
}

/** How far it is to the first of some outlines, going one way. */
function ray([x, z]: Point, [dx, dz]: Point, all: Point[][], most: number) {
  let best = most
  for (const q of all) q.forEach(([ax, az], i) => {
    const [bx, bz] = q[(i + 1) % q.length]
    const [ex, ez] = [bx - ax, bz - az]
    const cross = dx * ez - dz * ex
    if (Math.abs(cross) < 1e-9) return
    const t = ((ax - x) * ez - (az - z) * ex) / cross
    const u = ((ax - x) * dz - (az - z) * dx) / cross
    if (t >= 0 && t < best && u >= 0 && u <= 1) best = t
  })
  return best
}

/** Everything there is to know about a house for this. */
export function look(house: House, items: Item[]) {
  const things = items.filter((i) => i.kind !== 'garagedoor')
  const still: Box[] = house.BLOCKS.filter((b) => !b.movable && b.kind !== 'door' && b.kind !== 'cover')
  const stuff: Box[] = things.flatMap((i) => (drives(i.kind) ? [{ kind: 'car', outline: outlineOf(i, -0.3), low: i.y, high: i.y + i.h }] : i.kind === 'worktop' ? blocks(i) : parts(i.kind, i.w, i.h, i.d, i.look, undefined, i.as).map((p) => ({ kind: 'thing', outline: footprint(p).map((q) => turned(i.x, i.z, i.turn, q)), low: i.y + p.y[0], high: i.y + p.y[1] }))))
  const across = ([a, b, c]: Point[], y: number): Way_ => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { mid: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], along: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], wide: l, y } }
  /** The wide doors that a car gets in by, with the floor they stand on. */
  const gates = [
    ...house.DEVICES.flatMap(({ span, floor }) => (span ? [{ ...across([[span[0], span[1]], [span[2], span[3]], [span[2], span[3]]], 0), layer: floor }] : [])),
    ...items.filter((i) => i.kind === 'garagedoor').map((i) => ({ ...across([turned(i.x, i.z, i.turn, [-i.w / 2, 0]), turned(i.x, i.z, i.turn, [i.w / 2, 0]), turned(i.x, i.z, i.turn, [i.w / 2, 0])], i.y), layer: i.layer })),
  ]
  const doors: Way_[] = [
    ...house.DOORS.filter((d) => !d.jammed).map((d): Way_ => { const wide = d.slide ? d.width * 2 : d.width; const to = turned(d.x, d.z, d.closed, [wide * (d.slide && d.slide < 0 ? -1 : 1), 0]); return across([[d.x, d.z], to, to], d.y) }),
    ...house.DOORWAYS.map((b) => across(b.outline, b.low)),
  ]
  return { still, stuff, doors, gates }
}
type Known = ReturnType<typeof look>

/** The room around a spot, up to its walls, its doors and the end of its floor. Null if that is no room, or half of the house. */
function room(house: House, { still }: Known, layer: Floor, from: Point) {
  const y = house.zone(layer, ...from)?.y
  if (y === undefined) return null
  const on = ([x, z]: Point) => Math.abs((house.zone(layer, x, z)?.y ?? 99) - y) < 0.05
  const shut = [...still.filter((b) => ['wall', 'glass', 'sill'].includes(b.kind)), ...house.DOORWAYS, ...house.BLOCKS.filter((b) => b.kind === 'door' || b.kind === 'cover')].filter((b) => b.low < y + 5 && b.high > y + 1).map((b) => b.outline)
  const cells = new Map<string, Point>()
  const todo: Point[] = [[0, 0]]
  while (todo.length) {
    const [i, j] = todo.pop()!
    const p: Point = [from[0] + i, from[1] + j]
    if (cells.has(`${i} ${j}`) || !on(p)) continue
    cells.set(`${i} ${j}`, p)
    if (cells.size > 1600) return null
    for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as Point[]) if (ray(p, [u, v], shut, 1) >= 1) todo.push([i + u, j + v])
  }
  const has = (x: number, z: number) => { const [u, v] = [x - from[0], z - from[1]]; return [Math.floor(u), Math.ceil(u)].some((i) => [Math.floor(v), Math.ceil(v)].some((j) => cells.has(`${i} ${j}`))) }
  return { layer, y, has, box: box([...cells.values()]), turn: 0, size: cells.size }
}
type Room = NonNullable<ReturnType<typeof room>>

/** The shed, if there is one. Its floor is whatever lies in it. */
export function shed(house: House): Room | null {
  const q = house.SITE.shed
  if (q.length < 3) return null
  const [x, z] = middle(q)
  const y = Math.max(0, house.zone('main', x, z)?.y ?? 0, ...house.BLOCKS.filter((b) => b.kind === 'slab' && b.low < 1 && b.high < 2.5 && inside(b.outline, x, z)).map((b) => b.high))
  const long = q.map((a, i) => [a, q[(i + 1) % q.length]]).sort(([a, b], [c, d]) => Math.hypot(d[0] - c[0], d[1] - c[1]) - Math.hypot(b[0] - a[0], b[1] - a[1]))[0]
  const [x0, x1, z0, z1] = box(q)
  return { layer: 'main', y, has: (u, v) => inside(q, u, v), box: [x0, x1, z0, z1], turn: (Math.atan2(long[1][1] - long[0][1], long[1][0] - long[0][0]) * 180) / Math.PI, size: (x1 - x0) * (z1 - z0) }
}
/** The rooms that are a garage: behind a wide door, around a car, or because something in there says so. */
function garages(house: House, items: Item[], known: Known): Room[] {
  const seeds: [Floor, Point][] = [
    ...known.gates.flatMap(({ mid, along: [a, b], layer }) => [-1.5, 1.5].map((k): [Floor, Point] => [layer, [mid[0] - b * k, mid[1] + a * k]])),
    ...items.filter((i) => drives(i.kind)).map((i): [Floor, Point] => [i.layer, [i.x, i.z]]),
    ...house.DEVICES.filter((d) => /garage/i.test(d.room)).map((d): [Floor, Point] => [d.floor, turned(d.at[0], d.at[1], d.turn, [0, 1.2])]),
  ]
  const out: Room[] = []
  for (const [layer, at] of seeds) {
    if (layer === 'up' || out.some((r) => r.layer === layer && r.has(...at))) continue
    const r = room(house, known, layer, at)
    if (r) out.push(r)
  }
  return out
}

/** Whether somebody can walk from a spot to where they want to be. Doors are no obstacle. Whoever gets very far is out. */
function leads(from: Point, y: number, all: Box[], there: (x: number, z: number) => boolean) {
  const [step, half] = [0.5, 0.55]
  const solid = all.filter((b) => !['tread', 'step', 'slab', 'sill'].includes(b.kind) && b.low < y + 5 && b.high > y + 1.1).map((b) => ({ q: b.outline, at: box(b.outline) }))
  const close = (x: number, z: number) => solid.filter(({ at: [x0, x1, z0, z1] }) => x > x0 - half && x < x1 + half && z > z0 - half && z < z1 + half)
  const free = (x: number, z: number, by: typeof solid) => !by.some(({ q }) => [[0, 0], [half, 0], [-half, 0], [0, half], [0, -half]].some(([a, b]) => inside(q, x + a, z + b)))
  const seen = new Set<string>()
  const todo: Point[] = [[0, 0]]
  while (todo.length) {
    const [i, j] = todo.pop()!
    const [x, z] = [from[0] + i * step, from[1] + j * step]
    if (seen.has(`${i} ${j}`)) continue
    const by = close(x, z)
    if (!free(x, z, by)) continue
    if (seen.size > 9000 || there(x, z)) return true
    seen.add(`${i} ${j}`)
    // and not through a wall that is thinner than a step
    for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as Point[]) if (ray([x, z], [u, v], by.map((s) => s.q), step) >= step) todo.push([i + u, j + v])
  }
  return false
}
export const before = ({ mid: [x, z], along: [a, b], wide }: Way_, deep: number, side = 0): Point[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as Point[]).map(([u, v]) => { const w = (side ? ((v + 1) / 2) * side : v) * deep; return [x + a * u * (wide / 2) - b * w, z + b * u * (wide / 2) + a * w] })
export const placed = (q: Point[], x: number, z: number, turn: number) => q.map((p) => turned(x, z, turn, p))
const hatch = (layer: Floor, x: number, y: number, z: number, turn: number): Item => ({ key: WAY, kind: 'hatch', layer, x, y, z, turn, w: WIDE, d: WIDE, h: HIGH })

/** The best free piece of floor in a room: its back to a wall, in a corner if there is one, and out of the way. */
function within(house: House, r: Room, items: Item[], known: Known): Item | null {
  const { y } = r
  const at = (all: Way_[]) => all.filter((d) => Math.abs(d.y - y) < 2.5)
  const [x0, x1, z0, z1] = r.box
  const here = rect(x0 - 5, z0 - 5, x1 - x0 + 10, z1 - z0 + 10)
  const all = [...known.still, ...known.stuff]
  const solid = all.filter((b) => b.low < y + HEAD && b.high > y + 0.15 && near(b.outline, here)).map((b) => b.outline)
  const taken = any(solid)
  const walls = known.still.filter((b) => b.low < y + 2 && b.high > y + 2 && near(b.outline, here)).map((b) => b.outline)
  const flat = items.filter((i) => i.y + i.h > y && i.y + i.h <= y + 0.15).map((i) => outlineOf(i))
  const lanes = known.gates.filter((g) => g.layer === r.layer).flatMap((g) => [-1, 1].filter((k) => { const [x, z] = [g.mid[0] - g.along[1] * k * 1.5, g.mid[1] + g.along[0] * k * 1.5]; return r.has(x, z) }).map((k) => ({ g, q: before(g, 18, k) })))
  const [mx, mz, reach] = [(x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2]
  const n = Math.ceil(reach / 0.5)
  // first the way it should be, then the way it can be
  for (const strict of [true, false]) {
    const doors = any([...at(known.doors).map((d) => before(d, strict ? 2.6 : 1.2)), ...known.gates.filter((g) => g.layer === r.layer).map((g) => before(g, strict ? 4 : 2.6))].filter((q) => near(q, here)))
    const fits = (x: number, z: number, turn: number) => {
      const q = placed(TAKES, x, z, turn)
      return q.every(([u, v]) => r.has(u + (x - u) * 0.12, v + (z - v) * 0.12)) && !taken(q) && !doors(q) && !(strict && r.layer !== 'base' && house.zone('base', x, z))
    }
    const stands = (x: number, z: number, turn: number) => STAND.slice(0, strict ? 1 : 2).map((s) => placed(s, x, z, turn)).find((q) => q.every(([u, v]) => r.has(u + (x - u) * 0.12, v + (z - v) * 0.12)) && !taken(q))
    const found: { x: number; z: number; turn: number; cost: number }[] = []
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const [x, z] = turned(mx, mz, r.turn, [i * 0.5, j * 0.5])
      if (!r.has(x, z)) continue
      for (const quarter of [0, 90, 180, 270]) {
        const turn = r.turn + quarter
        if (!fits(x, z, turn) || !stands(x, z, turn)) continue
        const to = (u: number, v: number) => ray([x, z], turned(0, 0, turn, [u, v]), walls, 6)
        const q = placed(TAKES, x, z, turn)
        const lane = lanes.filter((l) => hits(q, l.q)).reduce((s, { g }) => s + 6 + 6 * Math.max(0, 1 - Math.hypot(g.mid[0] - x, g.mid[1] - z) / 24), 0)
        const door = Math.min(9, ...at(known.doors).map((d) => Math.hypot(d.mid[0] - x, d.mid[1] - z)))
        const cost = 2 * to(0, -1) + to(1, 0) + lane + (9 - door) * 0.3 + (flat.some((f) => hits(q, f)) ? 3 : 0)
        found.push({ x, z, turn, cost: Math.round(cost * 100) / 100 })
      }
    }
    for (const o of found.sort((a, b) => a.cost - b.cost || a.z - b.z || a.x - b.x || a.turn - b.turn).slice(0, 40)) {
      // the last inches up to the wall
      let { x, z } = o
      for (const way of [[0, -0.1], [0.1, 0]] as Point[]) for (let k = 0; k < 6; k++) {
        const next = turned(x, z, o.turn, way)
        if (!fits(...next, o.turn) || !stands(...next, o.turn)) break
        ;[x, z] = next
      }
      if (leads(middle(stands(x, z, o.turn)!), y, all, (u, v) => !r.has(u, v))) return hatch(r.layer, x, y, z, ((o.turn % 360) + 360) % 360)
    }
  }
  return null
}

/** Behind the house, on its own ground, facing it. Or beside it, or in front, before there is none at all. */
function outside(house: House, known: Known, { lot = house.SITE.lot, clear }: Yard, picky: boolean): Item | null {
  const { SITE, PIT, ZONES, TRUNKS } = house
  const [x0, x1, z0, z1] = box(SITE.house)
  const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2]
  const all = [...known.still, ...known.stuff]
  const solid = all.filter((b) => b.low < HEAD && b.high > 0.15).map((b) => b.outline)
  const kept = [...ZONES.filter((q) => q.y < 7).map((q) => q.outline), SITE.house, SITE.shed, PIT, ...(picky ? [SITE.apron ?? [], ...(SITE.grounds ?? []).filter(([kind]) => kind !== 'grass').map(([, q]) => q)] : [])].filter((q) => q.length > 2)
  const paths = [...known.doors, ...known.gates].filter((d) => d.y < 2.5).map((d) => before(d, 4))
  const round = [...TRUNKS.map(([x, z, r]) => [x, z, r + 1] as const), ...SITE.shrubs]
  const good = (x: number, z: number, turn: number) => {
    // all of it, with where one stands, and a foot around that
    const q = placed(rect(-3, -3.1, 6.2, 7.5), x, z, turn)
    const spots = [...q, middle(q), [x, z] as Point]
    if (lot && lot.length > 2 && !spots.every((p) => inside(lot, ...p))) return false
    if (solid.some((s) => hits(q, s)) || paths.some((s) => hits(q, s))) return false
    if (kept.some((k) => spots.some((p) => inside(k, ...p)) || k.some((p) => inside(q, ...p)))) return false
    if (round.some(([u, v, r]) => inside(q, u, v) || q.some((p) => Math.hypot(p[0] - u, p[1] - v) < r) || Math.hypot(u - x, v - z) < r + 2)) return false
    if (clear && !clear(x, z)) return false
    return !picky || leads(turned(x, z, turn, [0, 2.6]), 0, all, (u, v) => [[house.HOUSE.start[0], house.HOUSE.start[1]] as Point, ...paths.map(middle)].some((p) => Math.hypot(p[0] - u, p[1] - v) < 3))
  }
  const [fars, sides] = [[7, 9, 11, 14, 17, 21, 26, 32, 40, 50], [0, 4, -4, 8, -8, 12, -12, 18, -18, 25, -25]]
  for (const [turn, at] of [[0, (f: number, s: number) => [mx + s, z0 - f]], [270, (f: number, s: number) => [x0 - f, mz + s]], [90, (f: number, s: number) => [x1 + f, mz + s]], [180, (f: number, s: number) => [mx + s, z1 + f]]] as [number, (f: number, s: number) => Point][])
    for (const f of fars) for (const s of sides) { const [x, z] = at(f, s); if (good(x, z, turn)) return hatch('main', x, PAD, z, turn) }
  return null
}

/** Whether something stands in a home's shed, its garage, below, or outside of it. */
export function whereabouts(house: House, items: Item[], i: Item): Where {
  if (house.SITE.shed.length > 2 && inside(house.SITE.shed, i.x, i.z)) return 'shed'
  if (garages(house, items, look(house, items)).some((r) => r.layer === i.layer && r.has(i.x, i.z))) return 'garage'
  return i.layer === 'base' ? 'basement' : house.zone(i.layer, i.x, i.z) ? 'house' : 'yard'
}
/** The way down in a home with these things in it. There always is one. */
export function wayDown(house: House, items: Item[], yard: Yard = {}): Way {
  const own = items.find((i) => i.kind === 'hatch')
  if (own) return { where: whereabouts(house, items, own), own: true, item: own }
  const known = look(house, items)
  const out = shed(house)
  const inShed = out && within(house, out, items, known)
  if (inShed) return { where: 'shed', own: false, item: inShed }
  for (const r of garages(house, items, known)) {
    const item = within(house, r, items, known)
    if (item) return { where: 'garage', own: false, item }
  }
  const [x0, x1, z0] = box(house.SITE.house)
  // where nothing is free, the map or the plan is wrong about something, and the story goes on all the same
  const item = outside(house, known, yard, true) ?? outside(house, known, yard, false) ?? outside(house, known, {}, false) ?? hatch('main', (x0 + x1) / 2, PAD, z0 - 7, 0)
  return { where: 'yard', own: false, item }
}

// ---------- the locker ----------
/**
 * Where one keeps what one brings home: a metal locker with STORAGE on it, against a wall, next to where one's tools are. In the shed, or else in the
 * garage, or else by the workbench, or else outside, at the back of the house. Like the hatch it turns up by itself, and nobody's plan has to know of it.
 */
export type Locker = { where: 'own' | 'shed' | 'garage' | 'bench' | 'shedside' | 'behind' | 'beside' | 'front'; item: Item }
export const LOCKER = { w: 3, d: 1.5, h: 6.2 } as const
/** Where there is no floor left for that one a small one hangs on the wall, over whatever stands there. up: how high its lower edge is. */
export const SMALL = { w: 1.8, d: 0.8, h: 2.8, up: 3.4 } as const
/** Where it stands, in words that go after "the locker" and after "It stands". */
export const LOCKER_AT: Record<Locker['where'], string> = {
  own: 'where you have put it', shed: 'in your shed', garage: 'in your garage', bench: 'in the room with your workbench', shedside: 'outside, against your shed',
  behind: 'outside, against the back of the house', beside: 'outside, against the side of the house', front: 'outside, against the front of the house',
}
const LOCKS = rect(-LOCKER.w / 2 - 0.1, -LOCKER.d / 2, LOCKER.w + 0.2, LOCKER.d)
/** Where one stands in front of it, and its doors swing. */
const OPENS = rect(-1.6, LOCKER.d / 2 + 0.05, 3.2, 2.5)
/** The small one: what it takes up, and where one stands to reach into it. */
const [HANGS, REACHES] = [rect(-SMALL.w / 2 - 0.1, -SMALL.d / 2, SMALL.w + 0.2, SMALL.d), rect(-0.9, SMALL.d / 2 + 0.05, 1.8, 2)]
const locker = (layer: Floor, x: number, y: number, z: number, turn: number): Item => ({ key: 'locker', kind: 'locker', layer, x, y, z, turn: ((turn % 360) + 360) % 360, w: LOCKER.w, d: LOCKER.d, h: LOCKER.h })
/** What one stands in front of to work, or to get one's tools. */
const WORKS = ['shedbase', 'plytables', 'garagedesk', 'workbench', 'worktable', 'toolrack', 'toolchest', 'mower']
/** What the hatch and whoever opens it need, and the front of whatever one works at. */
function kept(items: Item[], way: Item, y: number): Point[][] {
  const works = items.filter((i) => WORKS.includes(i.kind) && Math.abs(i.y - y) < 1).map((i) => rect(-i.w / 2, i.d / 2, i.w, 2.2).map((p) => turned(i.x, i.z, i.turn, p)))
  return Math.abs(way.y - y) < 1.5 ? [placed(TAKES, way.x, way.z, way.turn), ...STAND.slice(0, 1).map((q) => placed(q, way.x, way.z, way.turn)), ...works] : works
}
/** Against a wall of a room, as close as can be to a spot in it. */
function atWall(r: Room, items: Item[], known: Known, way: Item, to: Point, small = false): Item | null {
  const { y } = r
  const [locks, reach_, deep, low] = small ? [HANGS, REACHES, SMALL.d, SMALL.up] : [LOCKS, OPENS, LOCKER.d, 0.15]
  const [x0, x1, z0, z1] = r.box
  const here = rect(x0 - 5, z0 - 5, x1 - x0 + 10, z1 - z0 + 10)
  const all = [...known.still, ...known.stuff]
  const solid = all.filter((b) => b.low < y + LOCKER.h && b.high > y + 0.15 && near(b.outline, here))
  const [taken, stood] = [any(solid.filter((b) => b.high > y + low).map((b) => b.outline)), any(solid.map((b) => b.outline))]
  // a rug, a mat
  const free = any(kept(items, way, y))
  const walls = known.still.filter((b) => b.low < y + (small ? low : 1.5) && b.high > y + (small ? low + SMALL.h : 5) && b.kind !== 'glass' && near(b.outline, here)).map((b) => b.outline)
  const lanes = any(known.gates.filter((g) => g.layer === r.layer).flatMap((g) => [-1, 1].filter((k) => r.has(g.mid[0] - g.along[1] * k * 1.5, g.mid[1] + g.along[0] * k * 1.5)).map((k) => before(g, 18, k))))
  const [mx, mz, reach] = [(x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2]
  const n = Math.ceil(reach / 0.5)
  for (const strict of [true, false]) {
    const doors = any([...known.doors.filter((d) => Math.abs(d.y - y) < 2.5).map((d) => before(d, small ? 1.2 : strict ? 3 : 1.8)), ...known.gates.filter((g) => g.layer === r.layer).map((g) => before(g, small ? 1.2 : 3))].filter((q) => near(q, here)))
    const on = (q: Point[], x: number, z: number) => q.every(([u, v]) => r.has(u + (x - u) * 0.12, v + (z - v) * 0.12))
    const fits = (x: number, z: number, turn: number) => { const q = placed(locks, x, z, turn); return on(q, x, z) && !taken(q) && !doors(q) && (small || !free(q)) && !(strict && lanes(q)) }
    const opens = (x: number, z: number, turn: number) => { const q = placed(reach_, x, z, turn); return on(q, x, z) && !stood(q) }
    const found: { x: number; z: number; turn: number; cost: number }[] = []
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const [x, z] = turned(mx, mz, r.turn, [i * 0.5, j * 0.5])
      if (!r.has(x, z)) continue
      for (const quarter of [0, 90, 180, 270]) {
        const turn = r.turn + quarter
        const back = turned(0, 0, turn, [0, -1])
        // a wall behind all of it
        const far = (small ? [-0.8, 0, 0.8] : [-1.4, 0, 1.4]).map((u) => ray(turned(x, z, turn, [u, 0]), back, walls, 3))
        if (Math.max(...far) > deep / 2 + 0.7 || !fits(x, z, turn) || !opens(x, z, turn)) continue
        found.push({ x, z, turn, cost: Math.round(Math.hypot(x - to[0], z - to[1]) * 100) / 100 })
      }
    }
    for (const o of found.sort((a, b) => a.cost - b.cost || a.z - b.z || a.x - b.x || a.turn - b.turn).slice(0, 40)) {
      let { x, z } = o
      for (let k = 0; k < 8; k++) {
        const next = turned(x, z, o.turn, [0, -0.1])
        if (!fits(...next, o.turn)) break
        ;[x, z] = next
      }
      if (leads(middle(placed(reach_, x, z, o.turn)), y, all, (u, v) => !r.has(u, v))) return small ? { ...locker(r.layer, x, y + SMALL.up, z, o.turn), w: SMALL.w, d: SMALL.d, h: SMALL.h } : locker(r.layer, x, y, z, o.turn)
    }
  }
  return null
}
/** Outside, against one of the walls of a building: the back of it first, and close to a door. */
function atHouse(house: House, items: Item[], known: Known, way: Item, outline: Point[], { lot = house.SITE.lot, clear }: Yard, picky: boolean): { item: Item; side: 'behind' | 'beside' | 'front' } | null {
  const all = [...known.still, ...known.stuff]
  const solid = any(all.filter((b) => b.low < LOCKER.h && b.high > 0.15).map((b) => b.outline))
  const walls = known.still.filter((b) => b.low < 1.5 && b.high > 5 && b.kind !== 'glass').map((b) => b.outline)
  const doors = [...known.doors, ...known.gates].filter((d) => d.y < 4.5)
  const paths = any(doors.map((d) => before(d, 4.5)))
  const free = any(kept(items, way, 0))
  const rooms = house.ZONES.filter((q) => q.y < 7).map((q) => q.outline).filter((q) => q.length > 2)
  const hard = [house.PIT, ...(picky ? [house.SITE.apron ?? []] : [])].filter((q) => q.length > 2)
  const round = [...house.TRUNKS.map(([x, z, r]) => [x, z, r + 0.6] as const), ...house.SITE.shrubs]
  const good = (x: number, z: number, turn: number) => {
    const [q, o] = [placed(LOCKS, x, z, turn), placed(OPENS, x, z, turn)]
    const spots = [...q, ...o, [x, z] as Point]
    if (lot && lot.length > 2 && !spots.every((p) => inside(lot, ...p))) return false
    if (solid(q) || solid(o) || paths(q) || free(q) || Math.hypot(x - way.x, z - way.z) < 5.5) return false
    if ([...rooms, ...hard].some((k) => spots.some((p) => inside(k, ...p)))) return false
    if (round.some(([u, v, r]) => [...q, ...o].some((p) => Math.hypot(p[0] - u, p[1] - v) < r) || inside(q, u, v) || inside(o, u, v))) return false
    if (clear && !clear(...middle(o))) return false
    return !picky || leads(middle(o), 0, all, (u, v) => Math.hypot(house.HOUSE.start[0] - u, house.HOUSE.start[1] - v) < 3)
  }
  const [x0, x1, z0, z1] = box(outline)
  // a shed has its door where one comes from, and nobody looks behind it
  const entry = outline === house.SITE.shed && house.SITE.shed_door ? middle(house.SITE.shed_door) : null
  const found: { x: number; z: number; turn: number; side: 'behind' | 'beside' | 'front'; cost: number }[] = []
  for (const [side, turn, more] of [['behind', 180, 0], ['beside', 90, 25], ['beside', 270, 25], ['front', 0, 60]] as const) {
    // its back goes to the wall, wherever that is along here: a house is seldom a box
    const back = turned(0, 0, turn, [0, -1])
    for (let k = turn % 180 ? z0 + 2 : x0 + 2; k <= (turn % 180 ? z1 : x1) - 2; k += 1) {
      const from: Point = side === 'behind' ? [k, z0 - 8] : side === 'front' ? [k, z1 + 8] : turn === 90 ? [x0 - 8, k] : [x1 + 8, k]
      const far = [-1.4, 0, 1.4].map((u) => ray([from[0] + (turn % 180 ? 0 : u), from[1] + (turn % 180 ? u : 0)], back, walls, 40))
      if (Math.max(...far) > 39 || Math.max(...far) - Math.min(...far) > 0.25) continue
      const l = Math.min(...far) - LOCKER.d / 2 - 0.08
      const [x, z] = [from[0] + back[0] * l, from[1] + back[1] * l]
      const door = Math.min(30, ...doors.map((d) => Math.hypot(d.mid[0] - x, d.mid[1] - z)))
      found.push({ x, z, turn, side, cost: entry ? Math.hypot(entry[0] - x, entry[1] - z) + (Math.sign(turned(0, 0, turn, [0, 1])[1]) * (entry[1] - middle(outline)[1]) + Math.sign(turned(0, 0, turn, [0, 1])[0]) * (entry[0] - middle(outline)[0]) > 1 ? 0 : 12) : more + door })
    }
  }
  const o = found.sort((a, b) => a.cost - b.cost || a.x - b.x || a.z - b.z).find((f) => good(f.x, f.z, f.turn))
  return o ? { side: o.side, item: locker('main', o.x, 0, o.z, o.turn) } : null
}
/** Whether the small one is what there was room for. */
export const isSmall = (o: { h: number }) => o.h < LOCKER.h - 1
/**
 * Every locker in a home with these things in it, all of them with the same in them: one in the shed, one in the garage and one where the workbench is,
 * in each of those that there is. Only without any of them it stands outside, against the house. Somebody who has put up lockers of their own has those,
 * and nobody ever has none. way: where the hatch would go by itself, not where somebody has put it, so that they stay when that is moved.
 */
export function lockersOf(house: House, items: Item[], way: Way, yard: Yard = {}): Locker[] {
  const own = items.filter((i) => i.kind === 'locker')
  const known = look(house, items)
  const bench = items.filter((i) => ['garagedesk', 'workbench', 'worktable'].includes(i.kind)).sort((a, b) => a.y - b.y)[0]
  const out = shed(house)
  const rooms = garages(house, items, known)
  const isIn = (r: Room, i: Item) => r.layer === i.layer && r.has(i.x, i.z)
  if (own.length) return own.map((item) => ({ where: out && isIn(out, item) ? 'shed' as const : rooms.some((r) => isIn(r, item)) ? 'garage' as const : 'own' as const, item }))
  const at = (r: Room, to: Point) => atWall(r, items, known, way.item, to) ?? atWall(r, items, known, way.item, to, true)
  const all: Locker[] = []
  const tools = items.find((i) => ['shedbase', 'plytables'].includes(i.kind))
  if (out) {
    const item = at(out, tools && out.has(tools.x, tools.z) ? [tools.x, tools.z] : middle(house.SITE.shed_door ?? house.SITE.shed))
    const against = item ? null : atHouse(house, items, known, way.item, house.SITE.shed, yard, true)
    if (item) all.push({ where: 'shed', item })
    else if (against) all.push({ where: 'shedside', item: against.item })
  }
  for (const r of rooms) {
    const item = at(r, bench && isIn(r, bench) ? [bench.x, bench.z] : [(r.box[0] + r.box[1]) / 2, (r.box[2] + r.box[3]) / 2])
    if (!item) continue
    all.push({ where: 'garage', item })
    break
  }
  // without either, it is where one works on things
  if (bench && !all.length && !(out && isIn(out, bench)) && !rooms.some((r) => isIn(r, bench))) {
    const r = room(house, known, bench.layer, [bench.x, bench.z])
    const item = r && at(r, [bench.x, bench.z])
    if (item) all.push({ where: 'bench', item })
  }
  // one that stands comes first, those that only hang after it
  return all.length ? all.sort((a, b) => Number(isSmall(a.item)) - Number(isSmall(b.item))) : [outdoors(house, items, known, way, yard)]
}
/** The first of them, for whoever only needs one. */
export const lockerOf = (house: House, items: Item[], way: Way, yard: Yard = {}): Locker => lockersOf(house, items, way, yard)[0]
function outdoors(house: House, items: Item[], known: Known, way: Way, yard: Yard): Locker {
  for (const [y, picky] of [[yard, true], [yard, false], [{}, false]] as const) {
    const at = atHouse(house, items, known, way.item, house.SITE.house, y, picky)
    if (at) return { where: at.side, item: at.item }
  }
  // where nothing is free it stands next to the hatch, which always has a place
  const [x, z] = turned(way.item.x, way.item.z, way.item.turn, [-4.2, 0])
  return { where: 'behind', item: locker('main', x, 0, z, way.item.turn) }
}
