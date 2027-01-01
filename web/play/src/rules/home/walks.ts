/**
 * The walks of a home: from its doors to the street. One that somebody drew is in the file of the home and hangs on the door it starts at.
 * A home without any gets good ones by itself, worked out here: straight out from the door, around whatever stands in the way, and square
 * onto the sidewalk. Everything is in feet on the plan of the home; walks.ts in components draws it.
 */
import { FENCES, stretches } from './fencing'
import { inside } from './house'
import type { Plan, Point } from './plan'
import { edge } from './plots'

export const MADE = { concrete: 'Concrete', brick: 'Brick', herringbone: 'Brick, herringbone', flagstone: 'Flagstone', pavers: 'Pavers', gravel: 'Gravel', stones: 'Stepping stones' } as const
export type Made = keyof typeof MADE
export const EDGES = { none: 'None', brick: 'Brick', stone: 'Stone', steel: 'Steel' } as const
export type Edging = keyof typeof EDGES
/** What the end of a walk hangs on: a door by its name, a gate by its place in the list, the driveway, or the street, which it finds by itself. */
export type Hung = { door: string } | { gate: number } | 'drive' | 'street'
/** round: how far from a corner it begins to turn; 0 for a mitered one. */
export type Walk = { id: string; path: Point[]; width: number; made: Made; edge?: Edging; round?: number; color?: string; from?: Hung; to?: Hung }

export const [NARROW, WIDE, ROUND] = [1, 16, 5] // feet
const LANDING = 3.6 // feet out from a door before anybody turns
const CLEAR = 0.7 // feet between a walk and what it goes around

const sub = (p: Point, q: Point): Point => [p[0] - q[0], p[1] - q[1]]
const dot = (p: Point, q: Point) => p[0] * q[0] + p[1] * q[1]
export const far = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1])
const way = (p: Point, q: Point): Point => { const l = far(p, q) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l] }
const on = (p: Point, d: Point, k: number): Point => [p[0] + d[0] * k, p[1] + d[1] * k]
const tidy = (p: Point): Point => [Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 1000) / 1000]
export const longOf = (q: Point[]) => q.slice(1).reduce((s, p, i) => s + far(q[i], p), 0)
/** The closest spot on a stretch, and how far that is. */
export function onto(a: Point, b: Point, p: Point): { at: Point; off: number; k: number } {
  const [u, l] = [sub(b, a), far(a, b) ** 2]
  const k = l ? Math.max(0, Math.min(1, dot(sub(p, a), u) / l)) : 0
  const at = on(a, u, k)
  return { at, off: far(at, p), k }
}
const crossing = (a: Point, b: Point, c: Point, d: Point): number | null => {
  const [u, v, w] = [sub(b, a), sub(d, c), sub(c, a)]
  const x = u[0] * v[1] - u[1] * v[0]
  if (Math.abs(x) < 1e-9) return null
  const [s, t] = [(w[0] * v[1] - w[1] * v[0]) / x, (w[0] * u[1] - w[1] * u[0]) / x]
  return s >= 0 && s <= 1 && t >= 0 && t <= 1 ? s : null
}

// ---------- where a walk may begin ----------
/** Where one is on the grass who goes out of a door: past the step, the porch and the deck. covers: whatever lies there. */
export function outOf(mid: Point, out: Point, covers: Point[][]): Point {
  let k = 0.35
  for (let n = 0; n < 200 && covers.some((q) => inside(q, ...on(mid, out, k + 0.02))); n++) k += 0.25
  // and exactly at its edge
  let [low, high] = [Math.max(0.35, k - 0.25), k]
  if (k > 0.35) for (let n = 0; n < 9; n++) { const m = (low + high) / 2; if (covers.some((q) => inside(q, ...on(mid, out, m + 0.001)))) low = m; else high = m }
  return tidy(on(mid, out, high))
}
export type Exit = { name: string; at: Point; out: Point; wide: number; mid: Point }
/** Every door of the main floor that leads outside. */
export function exits({ site, house, floors }: Plan): Exit[] {
  const rooms = house.zones.main.map(([q]) => q)
  const indoors = (p: Point) => rooms.some((q) => inside(q, ...p)) || inside(site.house, ...p) || !!site.more?.some((q) => inside(q, ...p))
  const covers = [...house.outside.map(([q]) => q), ...house.steps.map(([q]) => q)]
  const all = floors.main.doors.flatMap(([name, x, z, width, closed]): Exit[] => {
    const u: Point = [Math.cos((closed * Math.PI) / 180), Math.sin((closed * Math.PI) / 180)]
    const mid = on([x, z], u, width / 2)
    const sides = ([[-u[1], u[0]], [u[1], -u[0]]] as Point[]).filter((n) => !indoors(on(mid, n, 1.2)))
    if (sides.length !== 1) return []
    const [out] = sides
    return [{ name, mid: tidy(mid), out: tidy(out), wide: width, at: outOf(mid, out, covers) }]
  })
  // the two leaves of one door are one door
  return all.filter((e, i) => !all.slice(0, i).some((o) => far(o.mid, e.mid) < (o.wide + e.wide) / 2 + 0.6 && dot(o.out, e.out) > 0.99))
}
export const frontOf = (all: Exit[], start: Point) => all.find((e) => /front/i.test(e.name)) ?? all.toSorted((p, q) => far(p.at, start) - far(q.at, start))[0]

/** The front door, and the way out of it, also where a roof or a wall around it hides that it leads outside. */
export function frontDoor(plan: Plan): Pick<Exit, 'mid' | 'out'> | undefined {
  const all = exits(plan)
  const start: Point = [plan.house.start[0], plan.house.start[1]]
  const own = plan.floors.main.doors.find(([name]) => /front/i.test(name))
  if (!own || all.some((e) => e.name === own[0])) return frontOf(all, start)
  const [, x, z, width, closed] = own
  const u: Point = [Math.cos((closed * Math.PI) / 180), Math.sin((closed * Math.PI) / 180)]
  const mid = on([x, z], u, width / 2)
  const n: Point = [-u[1], u[0]]
  return { mid: tidy(mid), out: tidy(dot(sub(start, mid), n) > 0 ? n : [-n[0], -n[1]]) }
}

// ---------- finding the way ----------
/** The edge of a sidewalk or a street, as the walk meets it. */
export type Kerb = { a: Point; b: Point; kind: 'walk' | 'road' }
type Block = { near: (p: Point) => number }
/** What is left of a run of fence without its gates. */
function standing(a: Point, b: Point, gates: { a: Point; b: Point }[]): [Point, Point][] {
  let left: [number, number][] = [[0, 1]]
  for (const g of gates) {
    const [p, q] = [onto(a, b, g.a), onto(a, b, g.b)]
    if (p.off > 0.4 || q.off > 0.4 || Math.abs(p.k - q.k) < 1e-6) continue
    const [from, to] = [Math.min(p.k, q.k), Math.max(p.k, q.k)]
    left = left.flatMap(([x, y]): [number, number][] => [[x, Math.min(y, from)], [Math.max(x, to), y]].filter(([u, v]) => v - u > 1e-4) as [number, number][])
  }
  return left.map(([x, y]) => [on(a, sub(b, a), x), on(a, sub(b, a), y)])
}
/** What a walk goes around. It goes through a gate even if that is hardly wider. */
function blocks({ site, house }: Plan): Block[] {
  const solid = (q: Point[]): Block => ({ near: (p) => (inside(q, ...p) ? -1 : edge(q, ...p)) })
  const gates = site.gates.map(([a, b]) => ({ a, b }))
  return [
    ...[site.house, site.shed, ...(site.more ?? []), ...house.zones.main.map(([q]) => q), ...house.outside.map(([q]) => q), ...house.steps.map(([q]) => q), ...site.solids.map(([, q]) => q)].filter((q) => q.length > 2).map(solid),
    ...[...site.trees, ...site.street, ...site.spruces].map(([x, z, r]): Block => ({ near: (p) => far(p, [x, z]) - Math.min(3, Math.max(1.2, r * 0.4)) })),
    ...[...site.shrubs, ...site.junipers].map(([x, z, r]): Block => ({ near: (p) => far(p, [x, z]) - r })),
    ...site.fences.flatMap((l) => l.slice(1).flatMap((b, i) => standing(l[i], b, gates))).map(([a, b]): Block => ({ near: (p) => onto(a, b, p).off })),
    ...(site.fencing ?? []).flatMap((f) => stretches(f, 1).map(([a, b]): Block => ({ near: (p) => onto(a, b, p).off - (f.kind === 'hedge' ? FENCES.hedge.wide / 2 : 0) }))),
  ]
}
/** The shortest way over the grass from one spot to any of the others, a foot at a time and pulled tight. Null if there is none. */
export function route(from: Point, goals: Point[], half: number, stops: Block[], /** Feet after which nobody looks any further. */ most = Infinity): Point[] | null {
  if (!goals.length) return null
  const all = [from, ...goals]
  const [x0, z0, x1, z1] = [0, 1, 2, 3].map((k) => (k < 2 ? Math.min : Math.max)(...all.map((p) => p[k % 2])) + (k < 2 ? -24 : 24))
  const cell = Math.max(1, Math.max(x1 - x0, z1 - z0) / 150)
  const [w, h] = [Math.ceil((x1 - x0) / cell) + 1, Math.ceil((z1 - z0) / cell) + 1]
  const spot = (i: number): Point => [x0 + (i % w) * cell, z0 + Math.floor(i / w) * cell]
  const cellAt = (p: Point) => Math.round((p[1] - z0) / cell) * w + Math.round((p[0] - x0) / cell)
  const room = new Float32Array(w * h).fill(NaN)
  const roomAt = (i: number) => (Number.isNaN(room[i]) ? (room[i] = Math.min(9, ...stops.map((b) => b.near(spot(i))))) : room[i])
  const free = (p: Point) => stops.every((b) => b.near(p) > half + CLEAR * 0.5)
  const cost = new Float32Array(w * h).fill(Infinity)
  const back = new Int32Array(w * h).fill(-1)
  const ends = new Map(goals.map((g) => [cellAt(g), g]))
  const guess = (i: number) => { const p = spot(i); let best = Infinity; for (const g of goals) best = Math.min(best, far(p, g)); return best }
  const first = cellAt(from)
  cost[first] = 0
  // a heap by what it takes to get there and what it takes at least from there on
  const heap: [number, number][] = [[guess(first), first]]
  const push = (v: [number, number]) => { heap.push(v); for (let i = heap.length - 1; i; ) { const j = (i - 1) >> 1; if (heap[j][0] <= heap[i][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j } }
  const pop = () => { const top = heap[0]; const end = heap.pop()!; if (heap.length) { heap[0] = end; for (let i = 0; ; ) { let m = i; for (const j of [2 * i + 1, 2 * i + 2]) if (j < heap.length && heap[j][0] < heap[m][0]) m = j; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m } } return top }
  let last = -1
  const done = new Uint8Array(w * h)
  while (heap.length) {
    const [least, i] = pop()
    if (least > most) return null
    if (done[i]) continue
    done[i] = 1
    if (ends.has(i)) { last = i; break }
    const [x, y] = [i % w, Math.floor(i / w)]
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if ((!dx && !dy) || x + dx < 0 || y + dy < 0 || x + dx >= w || y + dy >= h) continue
      const j = (y + dy) * w + x + dx
      const r = roomAt(j) - half
      if (done[j] || (r < CLEAR * 0.6 && far(spot(j), from) > 1.5)) continue
      // rather a little away from things than along them
      const c = cost[i] + Math.hypot(dx, dy) * cell * (1 + Math.max(0, 2.2 - r) * 0.35)
      if (c < cost[j]) { cost[j] = c; back[j] = i; push([c + guess(j), j]) }
    }
  }
  if (last < 0) return null
  const cells: Point[] = []
  for (let i = last; i >= 0; i = back[i]) cells.unshift(spot(i))
  cells[0] = from
  cells[cells.length - 1] = ends.get(last)!
  // pulled tight, as a string would be
  const open = (a: Point, b: Point) => { const n = Math.ceil(far(a, b) / 0.7); for (let i = 1; i < n; i++) { const p = on(a, sub(b, a), i / n); if (far(p, from) > 1.5 && !free(p)) return false } return true }
  const out = [cells[0]]
  for (let i = 0; i < cells.length - 1; ) {
    let j = cells.length - 1
    while (j > i + 1 && !open(cells[i], cells[j])) j--
    out.push(cells[j])
    i = j
  }
  return out
}
/** Leaves out corners that hardly are any. */
const eased = (q: Point[]) => q.filter((p, i) => !i || i === q.length - 1 || onto(q[i - 1], q[i + 1], p).off > 0.35)
/** The spots of a kerb where a walk can end, and a foot or three before it, so that it comes in square. */
function landings(k: Kerb, from: Point): { at: Point; before: Point }[] {
  const [u, long] = [way(k.a, k.b), far(k.a, k.b)]
  let n: Point = [-u[1], u[0]]
  if (dot(sub(from, k.a), n) < 0) n = [-n[0], -n[1]]
  const { k: best } = onto(k.a, k.b, from)
  const mid = best * long
  const out: { at: Point; before: Point }[] = []
  for (let t = Math.max(0, mid - 42); t <= Math.min(long, mid + 42); t += 1) { const at = on(k.a, u, t); out.push({ at, before: on(at, n, 3.5) }) }
  const at = on(k.a, u, mid)
  return [{ at, before: on(at, n, 3.5) }, ...out]
}
const REACH = 260 // feet; a longer one would be a road
/** The way from a door to whichever kerb is closest: out, around, and square onto it. */
export function toStreet(plan: Plan, from: Point, out: Point, kerbs: Kerb[], width: number): { path: Point[]; end: Kerb } | null {
  const near = kerbs.filter((k) => far(k.a, k.b) > 0.5 && onto(k.a, k.b, from).off < REACH)
  if (!near.length) return null
  const stops = blocks(plan)
  const step = on(from, out, LANDING)
  // straight ahead is what everybody would do
  const ahead = near.flatMap((k) => { const t = crossing(from, on(from, out, REACH), k.a, k.b); return t === null ? [] : [{ k, t: t * REACH, square: Math.abs(dot(way(k.a, k.b), out)) < 0.26 }] }).sort((a, b) => a.t - b.t)[0]
  const closest = Math.min(...near.map((k) => onto(k.a, k.b, from).off))
  const clear = (a: Point, b: Point) => { const n = Math.ceil(far(a, b)); for (let i = 1; i <= n; i++) { const p = on(a, sub(b, a), i / n); if (far(p, from) > 1.5 && stops.some((s) => s.near(p) < width / 2 + CLEAR * 0.5)) return false } return true }
  if (ahead?.square && ahead.t < closest * 1.35 + 6) { const end = on(from, out, ahead.t); if (clear(from, end)) return { path: [from, end].map(tidy), end: ahead.k } }
  if (closest < LANDING + 3.5) {
    const [k] = near.toSorted((a, b) => onto(a.a, a.b, from).off - onto(b.a, b.b, from).off)
    return { path: [from, onto(k.a, k.b, from).at].map(tidy), end: k }
  }
  const spots = near.filter((k) => onto(k.a, k.b, from).off < closest * 1.6 + 30).flatMap((k) => landings(k, step).map((l) => ({ ...l, k }))).filter((l) => stops.every((s) => s.near(l.before) > width / 2 + 0.3))
  const path = route(step, spots.map((s) => s.before), width / 2, stops)
  if (!path) return null
  const last = path[path.length - 1]
  const end = spots.find((s) => far(s.before, last) < 0.01)!
  return { path: eased([from, ...path, end.at]).map(tidy), end: end.k }
}

// ---------- the ones a home has by itself ----------
/** What suits a house, by what it is painted: warm walls get brick, gray ones stone, and all others plain concrete with an edge. */
export function suits(plan: Plan): Pick<Walk, 'made' | 'edge' | 'width'> {
  const hex = plan.house.colors?.wall
  const [r, g, b] = hex ? [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) : [0.9, 0.87, 0.8]
  const [most, least] = [Math.max(r, g, b), Math.min(r, g, b)]
  const [light, strong] = [(most + least) / 2, most - least]
  const width = plan.site.house.length && Math.max(...plan.site.house.map((p) => p[0])) - Math.min(...plan.site.house.map((p) => p[0])) < 26 ? 3.5 : 4
  if (r > b + 0.12 && light < 0.62) return { made: 'herringbone', edge: 'brick', width }
  if (b >= r && light < 0.75) return { made: 'flagstone', edge: 'stone', width }
  if (strong < 0.09 && light < 0.8) return { made: 'pavers', edge: 'stone', width }
  return { made: 'concrete', edge: r > b + 0.09 && light < 0.86 ? 'brick' : 'none', width }
}
/** Whether a home says nothing about its walks, and hasn't had its yard drawn with some in it either. */
export const wantsWalks = ({ site }: Plan) => !site.walks && !site.grounds?.some(([kind]) => kind === 'walk' || kind === 'joint')
/** The far end of a piece of walk that is among the things of a home, if it lies before this door. */
function pathAt({ floors }: Plan, at: Point, out: Point): { begin: Point; end: Point; width: number } | null {
  for (const [kind, x, z, w, d, turn] of floors.main.things) {
    if (kind !== 'path') continue
    const [s, c] = [Math.sin((turn * Math.PI) / 180), Math.cos((turn * Math.PI) / 180)]
    const along = Math.abs(-s * out[0] + c * out[1])
    if (along < 0.9) continue // it lies across
    const [ahead, beside] = [dot(sub([x, z], at), out), Math.abs(dot(sub([x, z], at), [-out[1], out[0]]))]
    if (beside < w / 2 + 1.5 && ahead > 0 && ahead < d / 2 + 5) return { begin: on([x, z], out, -d / 2), end: on([x, z], out, d / 2 - 0.1), width: w }
  }
  return null
}
/** The walks of a home that nobody drew any for. kerbs: the edges of the sidewalks and streets around it. */
export function usualWalks(plan: Plan, kerbs: Kerb[], /** Feet from another door that are no journey yet. */ most = 60): Walk[] {
  const all = exits(plan)
  const front = frontOf(all, [plan.house.start[0], plan.house.start[1]])
  if (!front) return []
  const like = suits(plan)
  // it runs under the piece of walk that a house has at its door, and goes on where that ends
  const stops = blocks(plan)
  const piece = pathAt(plan, front.at, front.out)
  const past = piece && toStreet(plan, piece.end, front.out, kerbs, piece.width - 0.3)
  // unless a fence or a tree stands on it: then the walk finds its own way from the door
  const laid = piece && past && [...Array(1 + Math.ceil(far(piece.begin, piece.end))).keys()].map((i) => on(piece.begin, front.out, i)).every((p) => stops.every((s) => s.near(p) > 1)) ? piece : null
  if (laid) like.width = Math.round((laid.width - 0.3) * 10) / 10
  const main = laid ? past : toStreet(plan, front.at, front.out, kerbs, like.width)
  if (!main) return []
  if (laid) main.path = [tidy(on(laid.begin, front.out, dot(sub(front.at, laid.begin), front.out))), ...main.path]
  const walks: Walk[] = [{ id: 'walk 1', path: main.path, ...like, round: ROUND, from: { door: front.name }, to: 'street' }]
  // the other doors lead onto it, over stones in the grass, if that is no journey
  for (const e of all) {
    if (e === front) continue
    const from = on(e.at, e.out, 2.4)
    const goals = walks[0].path.slice(1).flatMap((b, i) => { const a = main.path[i]; const n = Math.max(1, Math.round(far(a, b))); return Array.from({ length: n }, (_, k) => on(a, sub(b, a), k / n)) })
    const path = route(from, goals, 1, stops.filter((s) => s.near(from) > 0), most)
    if (!path || longOf(path) > most) continue
    // up to the edge of the other one
    const end = path[path.length - 1]
    const before = path[path.length - 2] ?? from
    path[path.length - 1] = on(end, way(end, before), Math.min(far(end, before) - 0.1, like.width / 2 + 0.3))
    walks.push({ id: `walk ${walks.length + 1}`, path: eased([e.at, ...path]).map(tidy), width: 2, made: 'stones', round: ROUND, from: { door: e.name } })
  }
  return walks
}
// ---------- the drive ----------
export type Garage = { mid: Point; out: Point; half: number }
/** Every door that cars go through, and which way that is. walls: what is no outside. */
export function garagesOf({ floors }: Plan, walls: Point[][]): Garage[] {
  return Object.values(floors).flatMap((l) => l.devices).flatMap(({ span }) => {
    if (!span) return []
    const [a, b]: Point[] = [[span[0], span[1]], [span[2], span[3]]]
    const mid: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    const [u, v] = way(a, b)
    const out = ([[-v, u], [v, -u]] as Point[]).find((o) => !walls.some((q) => inside(q, ...on(mid, o, 1.5))))
    return out ? [{ mid, out, half: far(a, b) / 2 + 0.5 }] : []
  })
}
/** Whether a home says itself where it is paved for cars. */
export const tellsDrive = ({ site }: Plan) => (site.apron?.length ?? 0) > 2 || !!site.grounds?.some(([kind]) => kind === 'walk' || kind === 'road' || kind === 'joint') || !!site.walks?.some((w) => w.from === 'drive' || w.to === 'drive')
const DRIVE = 130 // feet from a garage after which nobody would pour concrete straight on
const LANE = 11 // feet, one car wide
/** Where there are roads, a drive goes on over the sidewalk. */
const forCars = (kerbs: Kerb[]) => { const roads = kerbs.filter((k) => k.kind === 'road'); return roads.length ? roads : kerbs }
/** The drives of a home that says nothing about any: from each garage door to the street, straight if that works, and else around whatever stands there. */
export function usualDrives(plan: Plan, kerbs: Kerb[]): { walk: Walk; end: Kerb | null }[] {
  const { site, house } = plan
  if (tellsDrive(plan) || site.walks?.length === 0) return []
  const walls = [site.house, site.shed, ...(site.more ?? []), ...house.zones.main.map(([q]) => q)].filter((q) => q.length > 2)
  const goals = forCars(kerbs)
  return garagesOf(plan, walls).flatMap(({ mid, out, half }, i) => {
    const from = on(mid, out, 0.3)
    const lane = (path: Point[], width: number, end: Kerb) => [{ walk: { id: `drive ${i + 1}`, path, width, made: 'concrete' as const, to: 'street' as const }, end }]
    const ahead = goals.flatMap((k) => { const t = crossing(from, on(from, out, DRIVE), k.a, k.b); return t === null ? [] : [{ k, t: t * DRIVE }] }).sort((p, q) => p.t - q.t)[0]
    const free = ahead && Array.from({ length: Math.ceil(ahead.t) }, (_, k) => on(from, out, k + 1)).every((p) => !walls.some((q) => inside(q, ...p)))
    if (free) return lane([from, on(from, out, ahead.t)].map(tidy), 2 * half + 1, ahead.k)
    const around = toStreet(plan, from, out, goals, LANE)
    return around ? lane(around.path, LANE, around.end) : []
  })
}
/** Takes a walk that somebody drew to where the street really is: cut off at the first kerb it comes to, or on to the closest one. */
export function finished(plan: Plan, w: Walk, kerbs: Kerb[]): { walk: Walk; end: Kerb | null } {
  if (w.to !== 'street' || w.path.length < 2) return { walk: w, end: null }
  for (let i = 1; i < w.path.length; i++) {
    const [a, b] = [w.path[i - 1], w.path[i]]
    const hit = kerbs.flatMap((k) => { const t = crossing(a, b, k.a, k.b); return t === null ? [] : [{ k, t }] }).sort((p, q) => p.t - q.t)[0]
    if (hit) return { walk: { ...w, path: [...w.path.slice(0, i), tidy(on(a, sub(b, a), hit.t))] }, end: hit.k }
  }
  const [a, b] = w.path.slice(-2)
  const d = way(a, b)
  const near = kerbs.map((k) => ({ ...onto(k.a, k.b, b), k })).sort((p, q) => p.off - q.off)[0]
  if (!near || near.off > REACH) return { walk: w, end: null }
  // straight on, if that is no detour
  const ahead = kerbs.flatMap((k) => { const t = crossing(b, on(b, d, REACH), k.a, k.b); return t === null ? [] : [{ k, t: t * REACH }] }).sort((p, q) => p.t - q.t)[0]
  if (ahead && ahead.t < near.off * 1.25 + 2) return { walk: { ...w, path: [...w.path.slice(0, -1), tidy(on(b, d, ahead.t))] }, end: ahead.k }
  const more = toStreet(plan, b, d, kerbs, w.width)
  return more ? { walk: { ...w, path: eased([...w.path, ...more.path.slice(1)]) }, end: more.end } : { walk: { ...w, path: [...w.path, tidy(near.at)] }, end: near.k }
}
/** Where the street is in front of a house that stands nowhere yet: the sidewalk of its plan, or thirty feet from its front. */
export function pretended({ site, house }: Plan): Kerb[] {
  if (site.sidewalk && site.sidewalk.length > 1) {
    const mid = site.house.reduce<Point>((s, p) => [s[0] + p[0] / site.house.length, s[1] + p[1] / site.house.length], [0, 0])
    return site.sidewalk.slice(1).map((b, i) => { const a = site.sidewalk![i]; const u = way(a, b); const n: Point = [-u[1], u[0]]; const k = (dot(sub(mid, a), n) < 0 ? -1 : 1) * PAVED; return { a: on(a, n, k), b: on(b, n, k), kind: 'walk' } })
  }
  const all = [...site.house, ...house.outside.flatMap(([q]) => q)]
  const [xs, z] = [all.map((p) => p[0]), Math.max(...all.map((p) => p[1])) + 26]
  return [{ a: [Math.min(...xs) - 90, z], b: [Math.max(...xs) + 90, z], kind: 'walk' }]
}
const PAVED = 2.5 // feet, half of a sidewalk
/** Everything there is to draw of a home, its drives last. */
export function walksOf(plan: Plan, kerbs: Kerb[]): { walk: Walk; end: Kerb | null; /** The way out of its door. */ out?: Point }[] {
  const doors = exits(plan)
  const out = ({ from }: Walk) => (typeof from === 'object' && 'door' in from ? doors.find((e) => e.name === from.door)?.out : undefined)
  const drives = usualDrives(plan, kerbs)
  if (wantsWalks(plan)) return [...usualWalks(plan, kerbs).map((walk) => ({ ...finished(plan, walk, walk.to === 'street' ? kerbs : []), out: out(walk) })), ...drives]
  return [...(plan.site.walks ?? []).filter((w) => w.path.length > 1).map((w) => ({ ...finished(plan, w, w.from === 'drive' ? forCars(kerbs) : kerbs), out: out(w) })), ...drives]
}

// ---------- its shape ----------
/** A cut across a walk. u: feet along it. half: how wide it is there to either side. a, b: its ends, at the left and at the right. */
export type Cut = { at: Point; dir: Point; u: number; half: number; a: Point; b: Point }
/** A stretch between two mitered corners, or all of it. */
export type Strip = { cuts: Cut[] }
export type Shape = { strips: Strip[]; /** Where two stretches meet at a mitered corner. */ miters: [Point, Point][]; long: number; /** The line in the middle, with its curves. */ line: Point[] }
const EACH = 1.2 // feet between two cuts
/** How much wider it gets where it meets the street, and over how many feet. */
export const FLARE = { more: 1.3, long: 3 }

/** Rounds the corners of a line. Where there is no room for as much, less is taken. */
export function rounded(path: Point[], round: number): { line: Point[]; sharp: number[] } {
  const line: Point[] = [path[0]]
  const sharp: number[] = []
  for (let i = 1; i < path.length - 1; i++) {
    const [p, q, r] = [path[i - 1], path[i], path[i + 1]]
    const [u, v] = [way(p, q), way(q, r)]
    const turn = Math.acos(Math.max(-1, Math.min(1, dot(u, v))))
    if (turn < 0.02) { line.push(q); continue }
    const back = Math.min(round, far(p, q) * (i > 1 ? 0.5 : 0.92), far(q, r) * (i < path.length - 2 ? 0.5 : 0.92))
    if (back < 0.25) { sharp.push(line.length); line.push(q); continue }
    const [a, b] = [on(q, u, -back), on(q, v, back)]
    const side = Math.sign(u[0] * v[1] - u[1] * v[0])
    const radius = back / Math.tan(turn / 2)
    const c = on(a, [-u[1] * side, u[0] * side], radius)
    const n = Math.max(2, Math.ceil(turn / 0.07))
    for (let k = 0; k <= n; k++) {
      const t = (side * turn * k) / n
      const [x, z] = sub(a, c)
      line.push(k === n ? b : [c[0] + x * Math.cos(t) - z * Math.sin(t), c[1] + x * Math.sin(t) + z * Math.cos(t)])
    }
  }
  line.push(path[path.length - 1])
  return { line: line.filter((p, i) => !i || far(p, line[i - 1]) > 1e-4 || sharp.includes(i)), sharp }
}
/** Cuts a walk into the pieces it is drawn of. end: the kerb it comes to, along which its last cut lies. */
export function shapeOf(w: Walk, end: Kerb | null): Shape {
  const { line, sharp } = rounded(w.path, w.round ?? 0)
  const half = w.width / 2
  const long = longOf(line)
  // the more askew it comes in, the less it widens
  const [last, before] = [line[line.length - 1], line[line.length - 2]]
  const askew = end ? Math.abs(dot(way(before, last), way(end.a, end.b))) : 0
  const more = end ? FLARE.more * Math.max(0, 1 - askew * 1.6) : 0
  const flare = end ? Math.min(FLARE.long, long * 0.4) : 0
  const wide = (u: number) => { const t = flare ? Math.max(0, (u - long + flare) / flare) : 0; return half + more * (1 - Math.sqrt(Math.max(0, 1 - t * t))) }
  const strips: Strip[] = [{ cuts: [] }]
  const miters: [Point, Point][] = []
  const put = (at: Point, dir: Point, u: number, across: Point = [-dir[1], dir[0]], k = 1) => { const h = wide(u); strips[strips.length - 1].cuts.push({ at, dir, u, half: h, a: on(at, across, h * k), b: on(at, across, -h * k) }) }
  let u = 0
  for (let i = 0; i < line.length; i++) {
    const [p, q, r] = [line[i - 1], line[i], line[i + 1]]
    const [d0, d1] = [p && way(p, q), r && way(q, r)]
    if (p) {
      const l = far(p, q)
      const near = flare && u + l > long - flare ? 0.3 : EACH
      const n = Math.ceil(l / near)
      for (let k = 1; k < n; k++) put(on(p, d0, (l * k) / n), d0, u + (l * k) / n)
      u += l
    }
    if (!p) put(q, d1, 0)
    else if (!r) put(q, d0, u)
    else {
      const m = way([0, 0], [d0[0] + d1[0], d0[1] + d1[1]])
      const k = 1 / Math.max(0.35, dot(m, d0))
      const across: Point = [-m[1], m[0]]
      if (!sharp.includes(i)) { put(q, m, u, across, k); continue }
      // each side keeps its own joints square, and they meet on the miter
      put(q, d0, u, across, k)
      const last = strips[strips.length - 1].cuts.at(-1)!
      miters.push([last.a, last.b])
      strips.push({ cuts: [] })
      put(q, d1, u, across, k)
    }
  }
  if (end) {
    // the end lies along the kerb, however askew that is
    const cuts = strips[strips.length - 1].cuts
    const last = cuts[cuts.length - 1]
    const e = way(end.a, end.b)
    const x = last.dir[0] * e[1] - last.dir[1] * e[0]
    if (Math.abs(x) > 0.3) {
      const slide = (p: Point): Point => { const s = sub(end.a, p); return on(p, last.dir, (s[0] * e[1] - s[1] * e[0]) / x) }
      Object.assign(last, { a: slide(last.a), b: slide(last.b) })
      // and nothing before it reaches past that
      for (const c of cuts.slice(0, -1)) for (const k of ['a', 'b'] as const) if (dot(sub(last[k], c[k]), last.dir) < 0 && far(c.at, last.at) < 8) c[k] = last[k]
    }
  }
  return { strips, miters, long, line }
}
/** The outline of a walk, for whoever wants to know what is on it. */
export const outlineOf = (s: Shape): Point[] => { const all = s.strips.flatMap((o) => o.cuts); return [...all.map((c) => c.a), ...all.map((c) => c.b).toReversed()] }

// ---------- what hangs on it ----------
/** A walk after what it hangs on went from one spot to another: its end goes along, and stays as square as it was. */
export function moved(w: Walk, end: 'from' | 'to', by: Point, /** The way out of its door, before and now. */ out?: [Point, Point]): Walk {
  const turned = out && dot(...out) < 0.999
  if (Math.hypot(...by) < 1e-6 && !turned) return w
  const path = end === 'from' ? [...w.path] : w.path.toReversed()
  const d = way(path[0], path[1])
  if (turned) {
    // the first stretch turns with the door, and the rest finds its way from there
    const [c, s] = [dot(...out), out[0][0] * out[1][1] - out[0][1] * out[1][0]]
    const l = far(path[0], path[1])
    path[0] = tidy([path[0][0] + by[0], path[0][1] + by[1]])
    const next = tidy(on(path[0], [d[0] * c - d[1] * s, d[0] * s + d[1] * c], path.length > 2 ? l : Math.min(l, LANDING)))
    path.splice(1, path.length > 2 ? 1 : 0, next)
    return { ...w, path: end === 'from' ? path : path.toReversed() }
  }
  const along = dot(by, d)
  const aside: Point = [by[0] - d[0] * along, by[1] - d[1] * along]
  path[0] = tidy([path[0][0] + by[0], path[0][1] + by[1]])
  // the next corner goes sideways with it; a straight one to the street goes as a whole
  if (path.length > 2 || w[end === 'from' ? 'to' : 'from'] === 'street' || !w[end === 'from' ? 'to' : 'from']) path[1] = tidy([path[1][0] + aside[0], path[1][1] + aside[1]])
  return { ...w, path: end === 'from' ? path : path.toReversed() }
}

// ---------- taking hold of it ----------
export type Grip = { walk: string; /** A corner of it, or one of its ends. */ point?: number; /** The stretch before that corner, which bends where it is held. */ bend?: number; /** Its edge, for the width. */ side?: true }
/** What of the walks is at a spot. more: how far beside it still counts, in feet. */
export function gripOf(walks: Walk[], p: Point, more: number): Grip | null {
  for (const w of walks.toReversed()) {
    const half = w.width / 2
    const i = w.path.findIndex((q) => far(q, p) < Math.max(0.7, more * 1.6))
    if (i >= 0) return { walk: w.id, point: i }
    const line = rounded(w.path, w.round ?? 0).line
    const off = Math.min(...line.slice(1).map((b, k) => onto(line[k], b, p).off))
    if (off > half + more) continue
    if (off > half - Math.min(0.5, half * 0.3)) return { walk: w.id, side: true }
    const all = w.path.slice(1).map((b, k) => onto(w.path[k], b, p).off)
    return { walk: w.id, bend: all.indexOf(Math.min(...all)) + 1 }
  }
  return null
}
/** Where a corner is meant to be: in front of a door, on the street, square to its neighbors, or on half a foot. */
export function meant(path: Point[], i: number, p: Point, doors: Exit[], kerbs: Kerb[], reach: number): { p: Point; hung?: Hung; guides: [Point, Point][] } {
  const end = i === 0 || i === path.length - 1
  if (end) {
    const door = doors.filter((e) => far(e.at, p) < Math.max(2, reach)).sort((a, b) => far(a.at, p) - far(b.at, p))[0]
    if (door) return { p: door.at, hung: { door: door.name }, guides: [[door.mid, door.at]] }
  }
  const q: Point = [Math.round(p[0] * 2) / 2, Math.round(p[1] * 2) / 2]
  const guides: [Point, Point][] = []
  const lined = [path[i - 1], path[i + 1], ...doors.map((d) => d.at)].filter((o) => !!o)
  for (const k of [0, 1] as const) {
    const o = lined.filter((c) => Math.abs(c[k] - p[k]) < reach * 0.6).sort((a, b) => Math.abs(a[k] - p[k]) - Math.abs(b[k] - p[k]))[0]
    if (o) { q[k] = o[k]; guides.push([o, q]) }
  }
  if (end) for (const k of kerbs) {
    const o = onto(k.a, k.b, q)
    if (o.off < Math.max(1.5, reach)) return { p: tidy(o.at), hung: 'street', guides }
  }
  return { p: tidy(q), guides }
}
/** A new walk from a door, or from wherever, to a spot: out first, then square across. */
export function begun(start: Point, out: Point | null, to: Point): Point[] {
  const from = tidy(start)
  const by = sub(to, from)
  const d = out ?? (Math.abs(by[0]) > Math.abs(by[1]) ? [Math.sign(by[0]), 0] : [0, Math.sign(by[1])] as Point)
  const ahead = dot(by, d)
  const corner = on(from, d, ahead)
  if (far(corner, to) < 0.4) return [from, tidy(corner)]
  // to the side or backwards it needs room to turn
  if (ahead < 2) { const first = on(from, d, LANDING); return [from, tidy(first), tidy(on(first, sub(by, [d[0] * ahead, d[1] * ahead]), 1)), ...(ahead < -1 ? [to] : [])] }
  return [from, tidy(corner), to]
}
