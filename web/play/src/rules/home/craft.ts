/**
 * A house someone is building: walls, doors, floors and furniture as they were put down, on a grid of feet with the street towards
 * the front (z goes up that way). compile() makes a blueprint of it, so whatever is built is a house like any other: it can be
 * walked through, and stands in the world. One can also begin with a copy of the home; what has no tool here comes along as it is.
 */
import { z } from '../base/zod'
import { inside, rect } from './house'
import { type Floor, HOME_PLAN, type Plan, type Plane, type Point } from './plan'

const n = z.number().min(-400).max(400)
const size = z.number().min(0).max(200)
const floor = z.enum(['base', 'main', 'up'])
const color = z.string().regex(/^#[0-9a-f]{6}$/i)
/** Along x or along z, on a line, from one end to the other. */
const run = { floor, along: z.enum(['x', 'z']), line: n, from: n, to: n }
const WALL = z.strictObject({ ...run, thick: size })
const OPENING = z.strictObject({ ...run, sill: size, head: size, /** What hangs in it, if anything. */ door: z.strictObject({ name: z.string().max(60), x: n, z: n, width: size, closed: z.number(), open: z.number(), y: n, shut: z.boolean(), jammed: z.boolean().optional() }).optional() })
const ROOM = z.strictObject({ floor, x: n, z: n, w: size, d: size, finish: z.string().max(20), /** What its walls are painted, if not like the outside. */ paint: color.optional() })
const THING = z.strictObject({ floor, name: z.string().max(80).optional(), kind: z.string().max(700), x: n, z: n, w: size, d: size, h: size, turn: z.number().min(-720).max(720), up: n, fixed: z.boolean().optional() })
const STAIRS = z.strictObject({ x: n, z: n, up: z.enum(['E', 'W']) })
const PLANT = z.strictObject({ kind: z.enum(['tree', 'spruce', 'bush']), x: n, z: n, r: size })
const SOLID = z.strictObject({ floor, outline: z.array(z.tuple([n, n])).min(3).max(60), low: n, high: n, kind: z.string().max(40) })
const many = <T extends z.ZodType>(of: T) => z.array(of).max(3000)
export const CRAFT = z.strictObject({
  base: z.literal('home').optional(),
  name: z.string().trim().min(1).max(60),
  walls: many(WALL), openings: many(OPENING), rooms: many(ROOM), things: many(THING), stairs: z.array(STAIRS).max(1), plants: many(PLANT), solids: many(SOLID),
  fences: many(z.tuple([z.tuple([n, n]), z.tuple([n, n])])), decks: many(z.strictObject({ x: n, z: n, w: size, d: size })),
  roof: z.enum(['gable', 'hip', 'flat', 'none']),
  colors: z.strictObject({ wall: color, roof: color, trim: color, door: color, /** What covers its sofas and beds. */ cloth: z.array(color).max(12).optional(), /** What its furniture is made of: see STYLES in fittings.ts. */ style: z.number().int().min(0).max(8).optional() }),
})
/** The home that a copy goes on from: the one somebody lived in when they began it, which needn't be where they live now. */
let from = HOME_PLAN
export const goOnFrom = (plan: Plan | null) => void (from = plan ?? HOME_PLAN)
export type Craft = z.infer<typeof CRAFT>
export type Wall = Craft['walls'][number]
export type Opening = Craft['openings'][number]
export type Room = Craft['rooms'][number]
export type Placed = Craft['things'][number]

export const TALL = 9 // feet from floor to ceiling
export const LEVELS: Record<Floor, number> = { base: -8, main: 1, up: 11 }
export const STAIR = { long: 12.5, wide: 3.6, steps: 15 }
export const COLORS = { wall: '#f4e6ca', roof: '#7d6455', trim: '#fffaf0', door: '#2f8f8c' }
/** What can be put in a wall: its width, sill and head. */
export const HOLES = {
  door: { name: 'Door', wide: 3, sill: 0, head: 6.8 }, slider: { name: 'Sliding door', wide: 6, sill: 0, head: 6.8 }, arch: { name: 'Open doorway', wide: 5, sill: 0, head: 6.8 },
  window: { name: 'Window', wide: 4, sill: 2.8, head: 6.8 }, picture: { name: 'Picture window', wide: 7, sill: 1.4, head: 7.2 }, high: { name: 'High window', wide: 3, sill: 4.8, head: 6.8 },
} as const
export type Hole = keyof typeof HOLES

export const empty = (name = 'New house'): Craft => ({ name, walls: [], openings: [], rooms: [], things: [], stairs: [], plants: [], solids: [], fences: [], decks: [], roof: 'gable', colors: { ...COLORS } })

// ---------- walls ----------
const on = (a: { floor: Floor; along: string; line: number }, b: { floor: Floor; along: string; line: number }) => a.floor === b.floor && a.along === b.along && Math.abs(a.line - b.line) < 0.05
const tidy = (c: Craft): Craft => ({ ...c, openings: c.openings.filter((o) => c.walls.some((w) => on(w, o) && w.from <= o.from + 0.02 && w.to >= o.to - 0.02)) })
/** Takes a stretch out of the walls on a line, with what was in it. */
export function cutWall(c: Craft, gone: Omit<Wall, 'thick'>): Craft {
  const walls = c.walls.flatMap((w) => {
    if (!on(w, gone) || w.to <= gone.from + 0.01 || w.from >= gone.to - 0.01) return [w]
    return [{ ...w, to: gone.from }, { ...w, from: gone.to }].filter((p) => p.to - p.from > 0.3)
  })
  return tidy({ ...c, walls })
}
/** Puts up a wall. Where there is one already, it stays; ends that meet become one wall. */
export function addWall(c: Craft, wall: Omit<Wall, 'thick'>, thick = 7): Craft {
  let [from, to] = [Math.min(wall.from, wall.to), Math.max(wall.from, wall.to)]
  if (to - from < 0.5) return c
  const same = c.walls.filter((w) => on(w, wall))
  const touching = same.filter((w) => w.thick === thick && w.from <= to + 0.01 && w.to >= from - 0.01)
  const others = same.filter((w) => !touching.includes(w))
  ;[from, to] = [Math.min(from, ...touching.map((w) => w.from)), Math.max(to, ...touching.map((w) => w.to))]
  let pieces: [number, number][] = [[from, to]]
  for (const o of others) pieces = pieces.flatMap(([a, b]): [number, number][] => (o.to <= a || o.from >= b ? [[a, b]] : ([[a, o.from], [o.to, b]] as [number, number][]).filter(([p, q]) => q - p > 0.3)))
  return { ...c, walls: [...c.walls.filter((w) => !touching.includes(w)), ...pieces.map(([a, b]) => ({ floor: wall.floor, along: wall.along, line: wall.line, from: a, to: b, thick }))] }
}
export const sidesOf = ({ floor, x, z, w, d }: Omit<Room, 'finish'>): Omit<Wall, 'thick'>[] => [{ floor, along: 'x', line: z, from: x, to: x + w }, { floor, along: 'x', line: z + d, from: x, to: x + w }, { floor, along: 'z', line: x, from: z, to: z + d }, { floor, along: 'z', line: x + w, from: z, to: z + d }]
export const addRoom = (c: Craft, room: Room): Craft => sidesOf(room).reduce((now, w) => addWall(now, w), { ...c, rooms: [...c.rooms, room] })
/** The wall closest to a spot, and the stretch of it between the walls that cross it. */
export function wallAt(c: Craft, floor: Floor, x: number, z: number, reach = 1) {
  let best: { wall: Wall; u: number; far: number } | null = null
  for (const wall of c.walls) {
    if (wall.floor !== floor) continue
    const [u, v] = wall.along === 'x' ? [x, z] : [z, x]
    const far = Math.hypot(v - wall.line, Math.max(0, wall.from - u, u - wall.to))
    if (far < reach && (!best || far < best.far)) best = { wall, u, far }
  }
  if (!best) return null
  const { wall, u } = best
  const cuts = c.walls.filter((w) => w.floor === floor && w.along !== wall.along && w.from <= wall.line + 0.1 && w.to >= wall.line - 0.1).map((w) => w.line).filter((v) => v > wall.from + 0.1 && v < wall.to - 0.1)
  return { wall, u, from: Math.max(wall.from, ...cuts.filter((v) => v <= u)), to: Math.min(wall.to, ...cuts.filter((v) => v > u)) }
}
const roomAt = (c: Craft, floor: Floor, x: number, z: number) => c.rooms.findLast((r) => r.floor === floor && x > r.x && x < r.x + r.w && z > r.z && z < r.z + r.d)
/** Whether there is a floor to stand on. */
const indoors = (c: Craft, floor: Floor, x: number, z: number) => !!roomAt(c, floor, x, z) || (!!c.base && from.house.zones[floor].some(([q]) => inside(q, x, z)))
export const floorHeight = (c: Craft, floor: Floor, x: number, z: number): number | null => {
  const old = c.base && from.house.zones[floor].find(([q]) => inside(q, x, z))
  return old ? old[1] : roomAt(c, floor, x, z) || floor === 'up' ? LEVELS[floor] : null
}

/** Puts a door or window in the wall at a spot, in the middle of what is free there; null if it doesn't fit. */
export function addHole(c: Craft, kind: Hole, floor: Floor, x: number, z: number): Craft | null {
  const hit = wallAt(c, floor, x, z, 1.6)
  if (!hit) return null
  const { wide, sill, head } = HOLES[kind]
  const { wall, u } = hit
  const half = Math.min(wide, hit.to - hit.from - 0.8) / 2
  if (half < 0.9) return null
  const mid = Math.max(hit.from + half + 0.4, Math.min(hit.to - half - 0.4, Math.round(u * 2) / 2))
  const [from, to] = [mid - half, mid + half]
  if (c.openings.some((o) => on(o, wall) && o.from < to + 0.2 && o.to > from - 0.2)) return null
  const at = (side: number): Point => (wall.along === 'x' ? [mid, wall.line + side] : [wall.line + side, mid])
  const opening: Opening = { floor, along: wall.along, line: wall.line, from, to, sill, head }
  if (kind === 'door') {
    // it opens into the house, and into the room behind when it is indoors
    const [low, high] = [indoors(c, floor, ...at(-1)), indoors(c, floor, ...at(1))]
    const way = high && !low ? 1 : -1
    const names = new Set(c.openings.map((o) => o.door?.name))
    const first = low !== high && floor === 'main' && !names.has('Front door') ? 'Front door' : null
    let i = 1
    while (names.has(`Door ${i}`)) i++
    const [hx, hz] = wall.along === 'x' ? [from + 0.08, wall.line] : [wall.line, from + 0.08]
    opening.door = { name: first ?? `Door ${i}`, x: hx, z: hz, width: to - from - 0.16, closed: wall.along === 'x' ? 0 : 90, open: wall.along === 'x' ? (way > 0 ? 90 : -90) : way > 0 ? 0 : 180, y: floorHeight(c, floor, ...at(way * 1)) ?? LEVELS[floor], shut: true }
  }
  return { ...c, openings: [...c.openings, opening] }
}

/** What is at a spot, the smallest first: this is what a click picks up or knocks down. */
export type Hit = { what: 'things' | 'plants' | 'openings' | 'solids' | 'decks' | 'stairs' | 'fences' | 'rooms'; index: number } | { what: 'wall'; wall: Omit<Wall, 'thick'> }
export function hitAt(c: Craft, floor: Floor, x: number, z: number): Hit | null {
  const within = (p: { x: number; z: number; w: number; d: number }, turn = 0) => {
    const [cos, sin] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)]
    const [u, v] = [(x - p.x) * cos + (z - p.z) * sin, -(x - p.x) * sin + (z - p.z) * cos]
    return Math.abs(u) < p.w / 2 && Math.abs(v) < p.d / 2
  }
  const opening = c.openings.findIndex((o) => o.floor === floor && (o.along === 'x' ? x > o.from && x < o.to && Math.abs(z - o.line) < 0.8 : z > o.from && z < o.to && Math.abs(x - o.line) < 0.8))
  if (opening >= 0) return { what: 'openings', index: opening }
  const things = c.things.map((t, index) => ({ t, index })).filter(({ t }) => t.floor === floor && within(t, t.turn)).sort((a, b) => b.t.up - a.t.up || a.t.w * a.t.d - b.t.w * b.t.d)
  if (things[0]) return { what: 'things', index: things[0].index }
  const plant = c.plants.findIndex((p) => Math.hypot(p.x - x, p.z - z) < Math.max(1.5, p.r * 0.5))
  if (plant >= 0) return { what: 'plants', index: plant }
  const hit = wallAt(c, floor, x, z, 0.7)
  if (hit) return { what: 'wall', wall: { floor, along: hit.wall.along, line: hit.wall.line, from: hit.from, to: hit.to } }
  const fence = c.fences.findIndex(([a, b]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / (l * l))); return Math.hypot(x - a[0] - (b[0] - a[0]) * t, z - a[1] - (b[1] - a[1]) * t) < 0.8 })
  if (fence >= 0) return { what: 'fences', index: fence }
  const solid = c.solids.findIndex((s) => s.floor === floor && inside(s.outline, x, z))
  if (solid >= 0) return { what: 'solids', index: solid }
  if (c.stairs[0] && inside(stairArea(c.stairs[0]), x, z)) return { what: 'stairs', index: 0 }
  const room = c.rooms.findLastIndex((r) => r.floor === floor && x > r.x && x < r.x + r.w && z > r.z && z < r.z + r.d)
  if (room >= 0) return { what: 'rooms', index: room }
  const deck = c.decks.findIndex((d) => x > d.x && x < d.x + d.w && z > d.z && z < d.z + d.d)
  return deck >= 0 ? { what: 'decks', index: deck } : null
}
export function knock(c: Craft, hit: Hit): Craft {
  if (hit.what === 'wall') return cutWall(c, hit.wall)
  return { ...c, [hit.what]: (c[hit.what] as unknown[]).filter((_, i) => i !== hit.index) }
}
export const stairArea = ({ x, z }: Craft['stairs'][number]) => rect(x, z, STAIR.long, STAIR.wide)

// ---------- a copy of the home, to take apart ----------
export function homeCraft(name = 'Copy of my house'): Craft {
  const c: Craft = { ...empty(name), base: 'home' }
  for (const f of ['base', 'main', 'up'] as const) {
    const p = HOME_PLAN.floors[f]
    const doors = [...p.doors]
    for (const [x1, z1, x2, z2, gaps, windows, thick] of p.walls) {
      const along = z1 === z2 ? 'x' : 'z'
      const line = along === 'x' ? z1 : x1
      const [from, to] = along === 'x' ? [x1, x2] : [z1, z2]
      c.walls.push({ floor: f, along, line, from: Math.min(from, to), to: Math.max(from, to), thick })
      for (const [a, b, head] of gaps) {
        const i = doors.findIndex(([, x, z]) => (along === 'x' ? Math.abs(z - line) < 0.6 && x > a - 0.6 && x < b + 0.6 : Math.abs(x - line) < 0.6 && z > a - 0.6 && z < b + 0.6))
        const [d] = i < 0 ? [] : doors.splice(i, 1)
        c.openings.push({ floor: f, along, line, from: a, to: b, sill: 0, head: head ?? HOME_PLAN.house.door, ...(d && { door: { name: d[0], x: d[1], z: d[2], width: d[3], closed: d[4], open: d[5], y: d[6], shut: d[7], ...(d[8] && { jammed: true }) } }) })
      }
      for (const [a, b, sill = HOME_PLAN.house.sill, head = HOME_PLAN.house.head] of windows) c.openings.push({ floor: f, along, line, from: a, to: b, sill, head })
    }
    for (const [kind, x, y, w, d, turn, up, h, part] of p.things) c.things.push({ floor: f, kind, x, z: y, w, d, h, turn, up, ...(part === 'fixture' && { fixed: true }) })
    for (const [outline, low, high, kind] of p.solids) c.solids.push({ floor: f, outline, low, high, kind })
  }
  for (const [kind, list] of [['tree', HOME_PLAN.site.trees], ['spruce', HOME_PLAN.site.spruces], ['bush', HOME_PLAN.site.shrubs]] as const) for (const [x, y, r] of list) c.plants.push({ kind, x, z: y, r })
  return c
}

// ---------- from what was built to a blueprint ----------
export type Box = [x0: number, z0: number, x1: number, z1: number]
export const boxOf = (r: { x: number; z: number; w: number; d: number }): Box => [r.x, r.z, r.x + r.w, r.z + r.d]
/** What is left of a box without another one. */
function minus([a, b, c, d]: Box, [p, q, r, s]: Box): Box[] {
  if (p >= c || r <= a || q >= d || s <= b) return [[a, b, c, d]]
  const [u, v] = [Math.max(b, q), Math.min(d, s)]
  return ([[a, b, c, q], [a, s, c, d], [a, u, p, v], [r, u, c, v]] as Box[]).filter(([k, l, m, o]) => m - k > 0.05 && o - l > 0.05)
}
export const without = (all: Box[], gone: Box[]) => gone.reduce((left, g) => left.flatMap((b) => minus(b, g)), all)
/** The fewest large boxes over the same ground, for the roofs. */
function wings(all: Box[]): Box[] {
  const marks = (k: number) => [...new Set(all.flatMap((b) => [b[k], b[k + 2]]))].sort((p, q) => p - q)
  const [xs, zs] = [marks(0), marks(1)]
  const full = xs.slice(1).map((_, i) => zs.slice(1).map((_, j) => all.some((b) => b[0] <= xs[i] + 0.01 && b[2] >= xs[i + 1] - 0.01 && b[1] <= zs[j] + 0.01 && b[3] >= zs[j + 1] - 0.01)))
  const open = full.map((r) => [...r])
  const out: Box[] = []
  while (out.length < 40 && open.some((r) => r.some(Boolean))) {
    let best = { score: 0, i: 0, j: 0, k: 0, l: 0 }
    for (let i = 0; i < full.length; i++) for (let j = 0; j < zs.length - 1; j++)
      for (let k = i, deep = zs.length - 1; k < full.length && full[k][j]; k++) {
        let l = j
        while (l < deep && full[k][l]) l++
        deep = l
        let fresh = 0
        for (let a = i; a <= k; a++) for (let b = j; b < l; b++) if (open[a][b]) fresh += (xs[a + 1] - xs[a]) * (zs[b + 1] - zs[b])
        const score = fresh ? fresh * 2 + (xs[k + 1] - xs[i]) * (zs[l] - zs[j]) : 0
        if (score > best.score) best = { score, i, j, k: k + 1, l }
      }
    for (let a = best.i; a < best.k; a++) for (let b = best.j; b < best.l; b++) open[a][b] = false
    out.push([xs[best.i], zs[best.j], xs[best.k], zs[best.l]])
  }
  return out
}
/** What is left of a convex shape without a box, in convex pieces. */
export function outside(shape: Point[], [x0, z0, x1, z1]: Box): Point[][] {
  const out: Point[][] = []
  let rest = shape
  for (const far of [(p: Point) => x0 - p[0], (p: Point) => p[0] - x1, (p: Point) => z0 - p[1], (p: Point) => p[1] - z1]) {
    const [keep, inner]: [Point[], Point[]] = [[], []]
    rest.forEach((p, i) => {
      const q = rest[(i + 1) % rest.length]
      const [a, b] = [far(p), far(q)]
      if (a >= 0) keep.push(p)
      if (a <= 0) inner.push(p)
      if (a * b < 0) { const m: Point = [p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]; keep.push(m); inner.push(m) }
    })
    if (wide(keep)) out.push(keep)
    if (!wide(inner)) return out.length ? out : [shape]
    rest = inner
  }
  return out
}
/** Whether a shape is more than a sliver. */
const wide = (q: Point[]) => q.length > 2 && Math.abs(q.reduce((s, [x, z], i) => { const [u, v] = q[(i + 1) % q.length]; return s + x * v - u * z }, 0)) > 0.02
const SLOPE = 0.45
type Faces = [Point[], Plane][]
type Gable = Plan['house']['gables'][number]
function roofOver([x0, z0, x1, z1]: Box, eave: number, kind: Craft['roof'], taken: Box[]): { faces: Faces; gables: Gable[] } {
  const r2 = (v: number) => Math.round(v * 1000) / 1000
  // no eaves where the wall of a higher storey is
  const over = (x: number, z: number) => (taken.some((b) => x > b[0] && x < b[2] && z > b[1] && z < b[3]) ? 0 : 1.3)
  const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2]
  const [l, r, b, f] = [over(x0 - 0.5, mz), over(x1 + 0.5, mz), over(mx, z0 - 0.5), over(mx, z1 + 0.5)]
  const [X0, X1, Z0, Z1] = [x0 - l, x1 + r, z0 - b, z1 + f]
  if (kind === 'flat') return { faces: [[[[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]], [eave + 0.3, 0, 0]]], gables: [] }
  const wide = x1 - x0 >= z1 - z0
  // worked out along x, and turned over for the other way
  const flip = ([u, v]: Point): Point => (wide ? [r2(u), r2(v)] : [r2(v), r2(u)])
  const plane = (a: number, bu: number, cv: number): Plane => (wide ? [r2(a), bu, cv] : [r2(a), cv, bu])
  const [u0, u1, v0, v1, U0, U1, V0, V1] = wide ? [x0, x1, z0, z1, X0, X1, Z0, Z1] : [z0, z1, x0, x1, Z0, Z1, X0, X1]
  const m = (v0 + v1) / 2
  const up = (v: number) => eave + SLOPE * (v - v0)
  const hip = kind === 'hip' ? m - v0 : 0
  const [h0, h1] = [hip ? u0 + hip : U0, hip ? u1 - hip : U1]
  const faces: Faces = [
    [[[U0, V0], [U1, V0], [h1, m], [h0, m]].map((p) => flip(p as Point)), plane(eave - SLOPE * v0, 0, SLOPE)],
    [[[h0, m], [h1, m], [U1, V1], [U0, V1]].map((p) => flip(p as Point)), plane(eave + SLOPE * v1, 0, -SLOPE)],
  ]
  if (hip) {
    faces.push([[[U0, V0], [h0, m], [U0, V1]].map((p) => flip(p as Point)), plane(eave - SLOPE * u0, SLOPE, 0)])
    faces.push([[[U1, V0], [U1, V1], [h1, m]].map((p) => flip(p as Point)), plane(eave + SLOPE * u1, -SLOPE, 0)])
    return { faces, gables: [] }
  }
  const gables = [u0, u1].map((u): Gable => [([[u, v0], [u, m], [u, v1]] as Point[]).map((p, i) => [...flip(p), r2(eave), r2(i === 1 ? up(m) : eave)] as [number, number, number, number]), [false, false]])
  return { faces, gables }
}

export function compile(c: Craft): Plan {
  const old = c.base ? from : null
  const none = () => ({ base: [], main: [], up: [] }) as Record<Floor, never[]>
  const stairs = c.stairs[0]
  const hole = stairs && boxOf({ ...stairs, w: STAIR.long, d: STAIR.wide })
  // rooms put down later lie over earlier ones
  const flat: Record<Floor, { box: Box; finish: string; paint?: string }[]> = { base: [], main: [], up: [] }
  for (const r of c.rooms.toReversed()) for (const box of without([boxOf(r)], flat[r.floor].map((o) => o.box))) flat[r.floor].push({ box, finish: r.finish, paint: r.paint })
  const corners = ([a, b, p, q]: Box): Point[] => [[a, b], [p, b], [p, q], [a, q]]
  type Zones = Plan['house']['zones']['main']
  const zones: Record<Floor, Zones> = { ...(none() as Record<Floor, Zones>), ...old?.house.zones }
  const finishes: Plan['floors']['main']['finishes'][] = []
  const floors = Object.fromEntries((['base', 'main', 'up'] as const).map((f) => {
    const shown = f === 'base' ? [] : flat[f].flatMap(({ box, finish }) => (f === 'up' && hole ? without([box], [hole]) : [box]).map((b) => ({ box: b, finish })))
    const fresh = shown.flatMap(({ box }): Zones => {
      const y = LEVELS[f]
      if (f !== 'main' || !hole) return [[corners(box), y, y + TALL]]
      const under = without([box], [hole])
      const over = hole && ([Math.max(box[0], hole[0]), Math.max(box[1], hole[1]), Math.min(box[2], hole[2]), Math.min(box[3], hole[3])] as Box)
      return [...under.map((b): Zones[number] => [corners(b), y, y + TALL]), ...(over[2] - over[0] > 0.05 && over[3] - over[1] > 0.05 ? [[corners(over), y, y + TALL, []] as Zones[number]] : [])]
    })
    zones[f] = [...(old?.house.zones[f] ?? []), ...fresh]
    finishes.push([...(old?.floors[f].finishes ?? []), ...shown.map(({ box, finish }): [string, Point[]] => [finish, corners(box)])])
    const own = c.openings.filter((o) => o.floor === f)
    const walls = c.walls.filter((w) => w.floor === f).map((w): Plan['floors']['main']['walls'][number] => {
      const here = own.filter((o) => on(o, w) && w.from <= o.from + 0.02 && w.to >= o.to - 0.02).sort((a, b) => a.from - b.from)
      const gaps = here.filter((o) => !o.sill && (o.door || o.to - o.from < 5.5 || !slides(o))).map((o) => (o.head === (old?.house.door ?? 6.8) ? [o.from, o.to] : [o.from, o.to, o.head]))
      const windows = here.filter((o) => o.sill || (!o.door && slides(o) && o.to - o.from >= 5.5)).map((o) => [o.from, o.to, o.sill, o.head])
      return [...(w.along === 'x' ? [w.from, w.line, w.to, w.line] : [w.line, w.from, w.line, w.to]), gaps, windows, w.thick] as Plan['floors']['main']['walls'][number]
    })
    const doors = own.flatMap(({ door: d }): Plan['floors']['main']['doors'] => (d ? [[d.name, d.x, d.z, d.width, d.closed, d.open, d.y, d.shut, ...(d.jammed ? [true] as [true] : [] as [])]] : []))
    const things = c.things.filter((t) => t.floor === f).map((t): Plan['floors']['main']['things'][number] => [t.kind, t.x, t.z, t.w, t.d, t.turn, t.up, t.h, t.fixed ? 'fixture' : 'today'])
    const solids = c.solids.filter((s) => s.floor === f).map((s): Plan['floors']['main']['solids'][number] => [s.outline, s.low, s.high, s.kind])
    return [f, { walls, diag: old?.floors[f].diag ?? [], stairs: old?.floors[f].stairs ?? [], solids, things, doors, devices: old?.floors[f].devices ?? [], finishes: finishes.at(-1)! }]
  })) as unknown as Plan['floors']

  const [low, high] = [flat.main.map((r) => r.box), flat.up.map((r) => r.box)]
  const roofs: Faces = []
  const gables: Gable[] = []
  if (c.roof !== 'none') {
    const put = (boxes: Box[], eave: number, taken: Box[]) => {
      const all = wings(boxes)
      for (const w of all) {
        const { faces, gables: ends } = roofOver(w, eave, c.roof, taken)
        // the eaves of one wing would hang in the rooms of the next
        const rooms = all.filter((o) => o !== w).flatMap((o) => without([o], [w]))
        roofs.push(...faces.flatMap(([shape, p]): Faces => rooms.reduce((left, r) => left.flatMap((q) => outside(q, r)), [shape]).map((q) => [q, p])))
        gables.push(...ends)
      }
    }
    put(without(low, high), LEVELS.main + TALL + 0.05, high)
    put(high, LEVELS.up + TALL + 0.05, [])
  }
  const all = [...low, ...high]
  const bounds: Box = all.length ? [Math.min(...all.map((b) => b[0])), Math.min(...all.map((b) => b[1])), Math.max(...all.map((b) => b[2])), Math.max(...all.map((b) => b[3]))] : [-12, -12, 12, 12]
  // a stoop in front of every door that leads out
  const stoops = c.openings.filter((o) => o.floor === 'main' && !o.sill && !old).flatMap((o) => {
    const mid = (o.from + o.to) / 2
    return [-1, 1].flatMap((side): Point[][] => {
      const [x, z] = o.along === 'x' ? [mid, o.line + side] : [o.line + side, mid]
      const back: Point = o.along === 'x' ? [mid, o.line - side] : [o.line - side, mid]
      if (indoors(c, 'main', x, z) || !indoors(c, 'main', ...back)) return []
      const half = (o.to - o.from) / 2 + 1
      return [o.along === 'x' ? rect(mid - half, side > 0 ? o.line : o.line - 4, half * 2, 4) : rect(side > 0 ? o.line : o.line - 4, mid - half, 4, half * 2)]
    })
  })
  const rails: Plan['house']['rails'] = hole && high.some((b) => b[0] < hole[2] && b[2] > hole[0] && b[1] < hole[3] && b[3] > hole[1])
    ? ([[[hole[0], hole[1]], [hole[2], hole[1]]], [[hole[0], hole[3]], [hole[2], hole[3]]], stairs.up === 'E' ? [[hole[0], hole[1]], [hole[0], hole[3]]] : [[hole[2], hole[1]], [hole[2], hole[3]]]] as [Point, Point][])
      // where the house ends there is a wall already
      .filter(([a, b]) => { const [x, z, dx, dz] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[0] === b[0] ? 0.6 : 0, a[1] === b[1] ? 0.6 : 0]; return indoors(c, 'up', x - dx, z - dz) && indoors(c, 'up', x + dx, z + dz) })
      .map(([a, b]) => ['up', a, b, LEVELS.up, LEVELS.up + 3, 0, c.colors.style ? 0.05 : 0.1])
    : []
  // and a rail up the open side of the stairs, for as far as there is room over it
  if (hole) for (const z of [hole[1], hole[3]]) {
    if (c.walls.some((w) => w.floor === 'main' && w.along === 'x' && Math.abs(w.line - z) < 0.6 && w.from < hole[0] + 2 && w.to > hole[2] - 2)) continue
    const [a, k, up] = [stairs.up === 'E' ? hole[0] : hole[2], stairs.up === 'E' ? 1 : -1, LEVELS.up - LEVELS.main]
    rails.push(['main', [a + k * 0.4, z], [a + k * STAIR.long * 0.62, z], LEVELS.main + 0.9, LEVELS.main + 3.6, up * 0.6, c.colors.style ? 0.05 : 0.08])
  }
  const plants = (kind: string) => c.plants.filter((p) => p.kind === kind).map((p): [number, number, number] => [p.x, p.z, p.r])
  const have = (o: { line: number; from: number }, floor: string) => c.openings.some((q) => q.floor === floor && Math.abs(q.line - o.line) < 0.05 && Math.abs(q.from - o.from) < 0.05)
  const frame: Plan['house'] = {
    ...(old?.house ?? { levels: {}, basement: [], lowered: [], infill: [], wells: [], shaped: [], yard: [], posts: [], cables: [], steps: [], sill: 2.8, head: 6.8, door: 6.8, start: [0, bounds[3] + 14, 0] }),
    levels: { basement: 0, garage: 0, ...old?.house.levels, 'craft main': LEVELS.main, 'craft up': LEVELS.up },
    zones,
    flights: [...(old?.house.flights ?? []), ...(stairs ? [['main', stairArea(stairs), stairs.up === 'E' ? stairs.x : stairs.x + STAIR.long, 'craft main', stairs.up === 'E' ? stairs.x + STAIR.long : stairs.x, 'craft up', STAIR.steps] as Plan['house']['flights'][number]] : [])],
    outside: [...(old?.house.outside ?? []), ...stoops.map((o): [Point[], number] => [o, 0.55]), ...c.decks.map((d): [Point[], number] => [rect(d.x, d.z, d.w, d.d), 0.95])],
    roofs: { ...(old && c.roof !== 'none' ? old.house.roofs : {}), ...(roofs.length && { house: roofs }) },
    gables: [...(old && c.roof !== 'none' ? old.house.gables : []), ...gables],
    rails: [...(old?.house.rails ?? []), ...rails],
    ...(old && { shaped: old.house.shaped.filter(([layer, line, , wall]) => layer === 'roofs' || have({ line, from: wall[0][0] }, layer) || layer === 'main' && line === 29) }),
    colors: c.colors,
    ...(c.rooms.some((r) => r.paint) && { paint: [...(old?.house.paint ?? []), ...(['base', 'main', 'up'] as const).flatMap((f) => flat[f].flatMap(({ box, paint }): NonNullable<Plan['house']['paint']> => (paint ? [[f, corners(box), paint, c.colors.trim]] : [])))] }),
  }
  return {
    format: 'house-blueprint', version: 1, id: 'craft', name: c.name, window: old?.window ?? [bounds[0] - 20, bounds[1] - 20, Math.max(bounds[2] - bounds[0], bounds[3] - bounds[1]) + 40],
    site: { ...(old?.site ?? { shed: [], planned: [], swing: [], gates: [], solids: [], street: [], junipers: [], fences: [], house: corners(bounds) }), ...(old && { street: [], shed: old.site.shed }), trees: plants('tree'), spruces: plants('spruce'), shrubs: plants('bush'), fences: [...(old?.site.fences ?? []), ...c.fences] },
    house: frame, floors, craft: c,
  }
}
const slides = (o: Opening) => o.head > 6 && o.to - o.from >= 5.5

// ---------- something to begin with ----------
const thing = (kind: string, x: number, z: number, w: number, d: number, h: number, turn = 0, floor: Floor = 'main'): Placed => ({ floor, kind, x, z, w, d, h, turn, up: LEVELS[floor] })
/** A desk with a screen and the router on it, and a chair at it. */
const computer = (x: number, z: number, turn = 0): Placed[] => {
  const [sin, cos] = [Math.round(Math.sin((turn * Math.PI) / 180)), Math.round(Math.cos((turn * Math.PI) / 180))]
  return [thing('desk', x, z, 5, 2.5, 2.45, turn), { ...thing('monitor', x + sin * 0.7, z - cos * 0.7, 2.3, 0.7, 1.8, turn), up: LEVELS.main + 2.45 }, { ...thing('router', x + cos * 1.85 + sin * 0.8, z + sin * 1.85 - cos * 0.8, 0.9, 0.6, 0.2, turn), up: LEVELS.main + 2.45 }, thing('chair', x - sin * 2.1, z + cos * 2.1, 1.5, 1.6, 3, (turn + 180) % 360)]
}
/** A night stand with a clock on it. */
const bedside = (x: number, z: number, floor: Floor = 'main'): Placed[] => [thing('nightstand', x, z, 1.5, 1.4, 2, 0, floor), { ...thing('smartclock', x + 0.3, z + 0.3, 0.5, 0.35, 0.34, 0, floor), up: LEVELS[floor] + 2 }]
export const STARTERS: Record<string, { name: string; make: () => Craft }> = {
  empty: { name: 'An empty lot', make: () => empty() },
  home: { name: 'A copy of my house', make: () => homeCraft() },
  cabin: {
    name: 'A small cabin',
    make() {
      let c: Craft = { ...empty('Cabin'), colors: { wall: '#a8744a', roof: '#3f5a52', trim: '#f4e6ca', door: '#b5452f' } }
      c = addRoom(c, { floor: 'main', x: -16, z: -11, w: 32, d: 22, finish: 'wide' })
      c = addRoom(c, { floor: 'main', x: 4, z: -11, w: 12, d: 12, finish: 'carpet' })
      c = addRoom(c, { floor: 'main', x: 4, z: 1, w: 12, d: 10, finish: 'tile' })
      for (const [k, x, z] of [['door', -3, 11], ['picture', -11, 11], ['window', 7, 11], ['window', -9, -11], ['window', 11.5, -11], ['door', 4, -2], ['door', 4, 5], ['high', 16, 6]] as [Hole, number, number][]) c = addHole(c, k, 'main', x, z) ?? c
      const things = [
        thing('fridge', -14, -9.4, 3, 2.6, 5.9), thing('dishwasher', -11.5, -9.6, 2, 2, 2.9), thing('sink', -9, -9.6, 3, 2.1, 3), thing('range', -6.2, -9.5, 2.5, 2.2, 3), thing('cabinet', -3.4, -9.6, 3, 2.1, 3),
        thing('table', -7.5, -3, 6, 3.3, 2.5), ...[-9, -6].flatMap((x) => [thing('chair', x, -5.3, 1.5, 1.6, 3), thing('chair', x, -0.7, 1.5, 1.6, 3, 180)]), thing('fireplace', -14.9, -3, 5, 1.5, 4.5, 270),
        thing('television', -15.3, 5.2, 3.6, 0.65, 2.5, 270), thing('sofa', -8, 5.2, 7, 3, 2.8, 90), thing('table', -11.8, 5.2, 4, 2, 1.4, 90), thing('lamp', -8, 9.6, 1.4, 1.4, 5),
        ...computer(1, -9.4), thing('bed', 11.5, -7.2, 5.1, 6.8, 4), ...bedside(8, -10), thing('dresser', 11.5, -0.2, 5, 1.6, 2.8, 180),
        thing('washer', 11, 2.5, 2.3, 2.3, 3.6), thing('dryer', 13.6, 2.5, 2.3, 2.3, 3.6), thing('tub', 13, 9.4, 5, 2.6, 1.6, 180), thing('toilet', 9, 9.5, 1.5, 2.3, 2.5, 180), thing('vanity', 6.2, 9.8, 3, 1.8, 2.8, 180),
      ]
      return { ...c, decks: [{ x: -16, z: 11, w: 32, d: 7 }], plants: [{ kind: 'spruce', x: -24, z: -6, r: 5 }, { kind: 'spruce', x: 23, z: -12, r: 6 }, { kind: 'bush', x: 19, z: 7, r: 2 }], things }
    },
  },
  family: {
    name: 'Two floors and a stair',
    make() {
      let c: Craft = { ...empty('Family house'), colors: { wall: '#dfe6e2', roof: '#4a5560', trim: '#ffffff', door: '#c9542f' } }
      c = addRoom(c, { floor: 'main', x: -20, z: -14, w: 40, d: 28, finish: 'plank' })
      c = addRoom(c, { floor: 'main', x: -20, z: -14, w: 16, d: 13, finish: 'tile' })
      c = addRoom(c, { floor: 'up', x: -20, z: -14, w: 40, d: 28, finish: 'carpet' })
      c = addRoom(c, { floor: 'up', x: -20, z: -14, w: 17, d: 14, finish: 'plank' })
      c = addRoom(c, { floor: 'up', x: 4, z: -14, w: 16, d: 14, finish: 'plank' })
      c = addRoom(c, { floor: 'up', x: -3, z: -14, w: 7, d: 10, finish: 'tile' })
      c = addRoom(c, { floor: 'up', x: 10, z: 5, w: 10, d: 9, finish: 'tile' })
      c = { ...c, stairs: [{ x: -6, z: 1, up: 'E' }] }
      for (const [k, x, z] of [['door', 0, 14], ['picture', -12, 14], ['picture', 12, 14], ['slider', 10, -14], ['window', -12.7, -14], ['arch', -10, -1], ['window', -20, -10], ['window', 20, 0]] as [Hole, number, number][]) c = addHole(c, k, 'main', x, z) ?? c
      for (const [k, x, z] of [['window', -12, 14], ['window', 0, 14], ['window', 14, 14], ['window', -13, -14], ['high', 0.5, -14], ['window', 13, -14], ['door', -8, 0], ['door', 7, 0], ['door', 0.5, -4], ['door', 10, 9]] as [Hole, number, number][]) c = addHole(c, k, 'up', x, z) ?? c
      const things = [
        thing('cabinet', -17.9, -12.6, 3, 2.1, 3), thing('dishwasher', -15.3, -12.6, 2, 2, 2.9), thing('sink', -12.7, -12.6, 3, 2.1, 3), thing('range', -9.8, -12.5, 2.5, 2.2, 3), thing('cabinet', -7, -12.6, 3, 2.1, 3), thing('fridge', -18.3, -5.5, 3, 2.6, 5.9, 270), thing('counter', -11.5, -7, 5, 2.6, 3),
        thing('table', 12, -4, 7, 3.4, 2.5), ...[9.7, 12, 14.3].flatMap((x) => [thing('chair', x, -6.4, 1.5, 1.6, 3), thing('chair', x, -1.6, 1.5, 1.6, 3, 180)]),
        thing('television', -19.3, 7, 3.6, 0.65, 2.5, 270), thing('sofa', -12, 7, 7, 3, 2.8, 90), thing('table', -15.8, 7, 4, 2, 1.4, 90), thing('lamp', -12, 11.6, 1.4, 1.4, 5), ...computer(18.4, 9, 90),
        thing('bed', -13, -10.2, 6.4, 6.8, 4, 0, 'up'), ...bedside(-8.8, -13, 'up'), thing('dresser', -18.8, -3.6, 5, 1.6, 2.8, 270, 'up'), thing('bed', 13, -10.2, 5.1, 6.8, 4, 0, 'up'), ...bedside(16.8, -13, 'up'),
        thing('tub', 0.5, -12.3, 5, 2.6, 1.6, 0, 'up'), thing('toilet', 2.5, -8.8, 1.5, 2.3, 2.5, 90, 'up'), thing('vanity', -1.7, -8.8, 3, 1.8, 2.8, 270, 'up'), thing('washer', 18.4, 7.6, 2.3, 2.3, 3.6, 90, 'up'), thing('dryer', 18.4, 10.3, 2.3, 2.3, 3.6, 90, 'up'),
      ]
      return { ...c, decks: [{ x: 4, z: -26, w: 14, d: 12 }], plants: [{ kind: 'tree', x: -28, z: 20, r: 7 }, { kind: 'bush', x: -15, z: 16.5, r: 1.8 }, { kind: 'bush', x: -9, z: 16.5, r: 1.8 }, { kind: 'bush', x: 9, z: 16.5, r: 1.8 }, { kind: 'bush', x: 15, z: 16.5, r: 1.8 }], things }
    },
  },
}
