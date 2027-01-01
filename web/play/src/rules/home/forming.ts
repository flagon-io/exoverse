/**
 * From a home as somebody edits it to the blueprint that the game draws. What can't be built is left out and said where it is, so one can
 * go on working on it: a window that is wider than its wall, a room that nothing closes. internal/form does the same on the server, and a
 * test holds the two against each other.
 */
import { areaOf, type Cell, cells, holds, type Line, offEdge, round, spotIn, whole, within } from '../base/cells'
import { type Box, outside, without } from './craft'
import type { Building, Form, Level, Opening, Roof, Room, Stairs, Wall } from './form'
import { aroundCorner } from './landings'
import type { Floor, Plan, Plane, Point } from './plan'
import { dress, porch, type Side } from './porches'
import { eavesUnder, roofed, together } from './roofs'
import { type Cover, grown, slopes } from './slopes'

/** Something that has to be put right before anybody can live there, and what it is about. */
export type Problem = { at: string; say: string }
type Faces = [Point[], Plane][]
type Point3 = [number, number, number]

export const FLOOR_NAMES: Floor[] = ['base', 'main', 'up']
/** Which of the three floors of a blueprint a level is. The form has as many as one likes; the game, three for now. */
export function floorOf(b: Building, level: string): Floor | null {
  const l = b.levels.find((o) => o.id === level)
  if (!l) return null
  if (l.basement) return 'base'
  return (['main', 'up'] as const)[b.levels.filter((o) => !o.basement).indexOf(l)] ?? null
}
const clean = (v: number) => (Math.abs(v) < 1e-9 ? 0 : v)
const rad = (d: number) => (d * Math.PI) / 180
/** From the plan of a building to that of the lot. */
export function placing(b: Pick<Building, 'at' | 'turn'>) {
  const [c, s] = [Math.cos(rad(b.turn)), Math.sin(rad(b.turn))]
  const same = !b.turn && !b.at[0] && !b.at[1]
  const put = ([x, z]: Point): Point => (same ? [x, z] : [round(b.at[0] + x * c - z * s), round(b.at[1] + x * s + z * c)])
  const tip = ([a, p, q]: Plane): Plane => {
    if (same) return [a, p, q]
    const [u, v] = [clean(p * c - q * s), clean(p * s + q * c)]
    return [round(a - u * b.at[0] - v * b.at[1]), u, v]
  }
  return { put, tip }
}
/** The straight pieces of a wall, and how far along it each begins. */
export function runs(path: Point[], [first, last]: [number, number] = [0, 0]) {
  const out: { a: Point; dir: Point; from: number; to: number }[] = []
  let done = 0
  for (let i = 1; i < path.length; i++) {
    const [[ax, az], [bx, bz]] = [path[i - 1], path[i]]
    const long = Math.hypot(bx - ax, bz - az)
    if (long < 1e-6) continue
    const dir: Point = [(bx - ax) / long, (bz - az) / long]
    const before = out.at(-1)
    if (before && Math.abs(before.dir[0] * dir[1] - before.dir[1] * dir[0]) < 0.002 && before.dir[0] * dir[0] + before.dir[1] * dir[1] > 0) before.to = done + long
    else out.push({ a: [ax, az], dir, from: done, to: done + long })
    done += long
  }
  const [head, tail] = [out[0], out.at(-1)]
  if (head && tail) {
    head.a = [head.a[0] + head.dir[0] * first, head.a[1] + head.dir[1] * first]
    head.from += first
    tail.to -= last
  }
  return out
}
type Climb = { at: Point; turn: number; length: number; width: number; steps?: number; bend?: Stairs['bend'] }
const alongside = (s: Climb) => {
  const [u, v] = [Math.sin(rad(s.turn)), -Math.cos(rad(s.turn))]
  return (far: number, side: number): Point => [round(s.at[0] + u * far - v * side), round(s.at[1] + v * far + u * side)]
}
/** Whether stairs go around a corner. Two steps are the least that do. */
export const bends = (s: Climb) => !!s.bend && (s.steps ?? 0) > 1
/** The two flights of those that do, and their landing. after: how many steps come before it. */
export function bendOf(s: Climb) {
  const steps = s.steps!
  const after = Math.max(1, Math.min(steps - 1, s.bend!.after))
  const [long, at, k, w] = [round((s.length * after) / steps), alongside(s), s.bend!.to === 'right' ? 1 : -1, s.width / 2]
  return {
    after, landing: [at(long, -w), at(long + s.width, -w), at(long + s.width, w), at(long, w)],
    first: { at: s.at, turn: s.turn, length: long, width: s.width }, second: { at: at(long + w, k * w), turn: s.turn + 90 * k, length: round(s.length - long), width: s.width },
  }
}
/** The middle of stairs: of the landing, if they have one. */
export const middleOf = (s: Climb): Point => { const q = bends(s) ? bendOf(s).landing : stairsOver(s); return [q.reduce((n, p) => n + p[0], 0) / 4, q.reduce((n, p) => n + p[1], 0) / 4] }
/** The ground that stairs cover, from the left of their foot. The third side is where one steps off, if they go around a corner. */
export function stairsOver(s: Climb): Point[] {
  const at = alongside(s)
  if (bends(s)) {
    const [{ first: { length: a }, second: { length: b } }, w] = [bendOf(s), s.width / 2]
    return s.bend!.to === 'right' ? [at(0, -w), at(a + s.width, -w), at(a + s.width, w + b), at(a, w + b), at(a, w), at(0, w)] : [at(0, -w), at(a, -w), at(a, -w - b), at(a + s.width, -w - b), at(a + s.width, w), at(0, w)]
  }
  return [at(0, -s.width / 2), at(s.length, -s.width / 2), at(s.length, s.width / 2), at(0, s.width / 2)]
}
export const boxAround = (q: Point[]): Box => [Math.min(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[0])), Math.max(...q.map((p) => p[1]))]
export const cornersOf = ([a, b, c, d]: Box): Point[] => [[a, b], [c, b], [c, d], [a, d]]
export const eavesOf = (r: Pick<Roof, 'eave'>): [back: number, right: number, front: number, left: number] => (typeof r.eave === 'object' ? r.eave : [r.eave ?? 0, r.eave ?? 0, r.eave ?? 0, r.eave ?? 0])

/** The faces of a roof over a box, and the pieces of wall that close its ends. */
export function roofOver([x0, z0, x1, z1]: Box, base: number, r: Pick<Roof, 'kind' | 'pitch' | 'ridge' | 'eave' | 'gables'>): { faces: Faces; gables: Plan['house']['gables'] } {
  const [back, right, front, left] = eavesOf(r)
  const [X0, X1, Z0, Z1] = [x0 - left, x1 + right, z0 - back, z1 + front]
  if (r.kind === 'flat') return { faces: [[cornersOf([X0, Z0, X1, Z1]), [round(base), 0, 0]]], gables: [] }
  // worked out along x, and turned over for the other way
  const flat = r.ridge ? r.ridge === 'x' : x1 - x0 >= z1 - z0
  const slope = (r.pitch ?? 0) / 12
  const flip = ([u, v]: Point): Point => (flat ? [round(u), round(v)] : [round(v), round(u)])
  const plane = (a: number, b: number, c: number): Plane => (flat ? [round(a), b, c] : [round(a), c, b])
  const [u0, u1, v0, v1, U0, U1, V0, V1] = flat ? [x0, x1, z0, z1, X0, X1, Z0, Z1] : [z0, z1, x0, x1, Z0, Z1, X0, X1]
  const m = (v0 + v1) / 2
  const hip = r.kind === 'hip' ? Math.min(m - v0, (u1 - u0) / 2) : 0
  const [h0, h1] = hip ? [u0 + hip, u1 - hip] : [U0, U1]
  const faces: Faces = [
    [([[U0, V0], [U1, V0], [h1, m], [h0, m]] as Point[]).map(flip), plane(base - slope * v0, 0, slope)],
    [([[h0, m], [h1, m], [U1, V1], [U0, V1]] as Point[]).map(flip), plane(base + slope * v1, 0, -slope)],
  ]
  if (hip) {
    faces.push([([[U0, V0], [h0, m], [U0, V1]] as Point[]).map(flip), plane(base - slope * u0, slope, 0)])
    faces.push([([[U1, V0], [U1, V1], [h1, m]] as Point[]).map(flip), plane(base + slope * u1, -slope, 0)])
    return { faces, gables: [] }
  }
  const low = base - (typeof r.gables === 'number' ? r.gables : 0)
  const top = low + slope * (m - v0)
  return { faces, gables: r.gables === false ? [] : [u0, u1].map((u) => [([[u, v0], [u, m], [u, v1]] as Point[]).map((p, i) => [...flip(p), round(low), round(i === 1 ? top : low)] as [number, number, number, number]), [false, false]]) }
}
/** The box that a roof covers, on the plan of its building; null if its corners make none. */
export function boxOfRoof(b: Building, r: Roof): Box | null {
  const q = (r.corners ?? []).map((c) => b.corners[c])
  if (q.length !== 4 || q.some((p) => !p)) return null
  const box = boxAround(q)
  return box[2] - box[0] > 1 && box[3] - box[1] > 1 && cornersOf(box).every((c) => q.some((p) => Math.hypot(p[0] - c[0], p[1] - c[1]) < 0.05)) ? box : null
}

const edgesOf = (q: Point[]): Line[] => q.map((p, i) => [p, q[(i + 1) % q.length]])
export const linesOn = (b: Building, level: string): Line[] => [...b.walls, ...b.lines].filter((w) => w.level === level).flatMap((w) => w.path.slice(1).map((c, i): Line => [b.corners[w.path[i]], b.corners[c]]))
/** What a level has over it that is neither the next level nor a roof with corners of its own, and which edges of that are against one of those. Null: with something in the middle of it. */
export function uncovered(b: Building, level: Level, above = true): { outline: Point[]; leans: boolean[] }[] | null {
  const own = cells(linesOn(b, level.id)).around
  const next = b.levels[b.levels.indexOf(level) + 1]
  const taken = [
    ...(next && above ? cells(linesOn(b, next.id)).around : []),
    ...b.roofs.filter((r) => r.level === level.id && r.kind !== 'faces' && r.corners).map((r) => quadOf(b, r)),
  ]
  const within_ = (all: Point[][], p: Point) => all.some((q) => within(q, p))
  let rings = own
  if (taken.length) {
    const left = cells([...own, ...taken].flatMap(edgesOf)).cells.filter((c) => { const p = spotIn(c); return within_(own, p) && !within_(taken, p) })
    rings = cells(left.flatMap((c) => [c.outline, ...c.holes].flatMap(edgesOf))).around
    const size = (all: Point[][]) => all.reduce((s, q) => s + Math.abs(areaOf(q)), 0)
    if (size(rings) > size(left.map((c) => c.outline)) - size(left.flatMap((c) => c.holes)) + 0.5) return null
  }
  // a strip as narrow as a wall is nothing to put a roof on
  return rings.map((q) => q.toReversed()).filter((q) => areaOf(q) > 0.4 * q.reduce((s, p, i) => s + Math.hypot(q[(i + 1) % q.length][0] - p[0], q[(i + 1) % q.length][1] - p[1]), 0))
    .map((outline) => ({ outline, leans: outline.map((p, i) => { const q = outline[(i + 1) % outline.length]; return taken.some((t) => offEdge(t, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]) < 0.05) }) }))
}
/** The four corners of a roof, one after the other. */
export function quadOf(b: Building, r: Roof): Point[] {
  const q = r.corners!.map((c) => b.corners[c])
  const [x, z] = [0, 1].map((k) => q.reduce((s, p) => s + p[k], 0) / q.length)
  return q.toSorted((p, o) => Math.atan2(p[1] - z, p[0] - x) - Math.atan2(o[1] - z, o[0] - x))
}
/** What a roof is made of that has corners of its own and isn't laid together with the others; null if they have a shape that none can be worked out for. roofs.ts has those. */
export function roofing(b: Building, r: Roof): Cover | null {
  const level = b.levels.find((l) => l.id === r.level)!
  const [base, eave, pitch] = [level.floor + level.height + (r.up ?? 0.05), Math.max(...eavesOf(r)), r.pitch ?? 0]
  const over = (box: Box): Cover => { const { faces, gables } = roofOver(box, base, r); return { faces, ends: gables.map(([line]) => line) } }
  const box = boxOfRoof(b, r)
  if (box) return over(box)
  const q = quadOf(b, r)
  const out = q.map(() => eave)
  return areaOf(q) < 4 ? null : r.kind === 'flat' ? { faces: [[grown(q, out), [round(base), 0, 0]]], ends: [] } : slopes(q, base, pitch, out, q.map(() => false), false)
}

/** A room and the shape that the walls make of it. */
export type Shaped = { room: Room; cell: Cell }
/** Everything about the rooms of a level: their shapes, on the plan of its building. */
export function roomsOn(b: Building, level: Level, wrong: (at: string, say: string) => void = () => {}) {
  const lines = linesOn(b, level.id)
  const { cells: all, around } = cells(lines)
  const taken = new Map<Cell, string>()
  const rooms = b.rooms.filter((r) => r.level === level.id).flatMap((room): Shaped[] => {
    if (room.outline) return [{ room, cell: { outline: room.outline, holes: [] } }]
    const cell = all.find((c) => holds(c, room.at))
    if (!cell) return wrong(room.id, 'No walls close this room'), []
    if (taken.has(cell)) return wrong(room.id, 'There is no wall between this room and the next'), []
    taken.set(cell, room.id)
    return [{ room, cell }]
  })
  return { lines, cells: all, around, rooms }
}
export const floorAt = (level: Level, rooms: Shaped[], p: Point) => level.floor + (rooms.find((r) => holds(r.cell, p))?.room.floor ?? 0)

type Zone = Plan['house']['zones']['main'][number]
type Empty = Plan['floors']['main']
export function form(f: Form): { plan: Plan; problems: Problem[] } {
  const problems: Problem[] = []
  const wrong = (at: string, say: string) => void problems.push({ at, say })
  const none = (): Empty => ({ walls: [], diag: [], stairs: [], solids: [], things: [], doors: [], devices: [], finishes: [] })
  const kept = f.kept ?? {}
  const floors = Object.fromEntries(FLOOR_NAMES.map((k) => [k, { ...none(), ...structuredClone(kept.floors?.[k] ?? {}) }])) as Plan['floors']
  const { sill, head, door } = f.buildings[0].usual
  const h = structuredClone(kept.house ?? {})
  const house: Plan['house'] = {
    basement: [], lowered: [], infill: [], wells: [], shaped: [], yard: [], posts: [], cables: [], steps: [], flights: [], outside: [], gables: [], rails: [], ...h,
    levels: { basement: 0, garage: 0, ...h.levels }, zones: { base: [], main: [], up: [], ...h.zones }, roofs: { ...h.roofs }, sill, head, door, start: [...f.start.at, f.start.turn],
  }
  const paint = [...(house.paint ?? [])]
  const skins = [...(house.skins ?? [])]
  /** For things, which only know their level. */
  const known = new Map<string, { floor: Floor; at: (p: Point) => number }>()
  let outline: Point[] | null = null
  const more: Point[][] = []
  let [flights, own, rolled] = [0, 0, 0]

  for (const b of f.buildings) {
    const { put, tip } = placing(b)
    const flat: Building = { ...b, corners: Object.fromEntries(Object.entries(b.corners).map(([k, p]) => [k, put(p)])), rooms: b.rooms.map((r) => ({ ...r, at: put(r.at), ...(r.outline && { outline: r.outline.map(put) }) })) }
    const stairs = b.stairs.map((s) => ({ ...s, at: put(s.at), turn: s.turn + b.turn })).map((s) => ({ ...s, over: stairsOver(s) }))
    const all = b.levels.map((level) => ({ level, floor: floorOf(b, level.id), ...roomsOn(flat, level, wrong) }))
    for (const { level, floor, rooms, lines, around } of all) {
      if (!floor) { wrong(level.id, 'The game has room for a basement and two floors for now'); continue }
      known.set(level.id, { floor, at: (p) => floorAt(level, rooms, p) })
      if (floor === 'main') {
        const most: Point[] | undefined = (outline ? [] : [...around]).sort((p, q) => areaOf(p) - areaOf(q))[0]
        more.push(...around.filter((q) => q !== most).map((q) => q.toReversed()))
        if (most) {
          // from its corner at the back on the left
          const ring = most.toReversed()
          const first = ring.reduce((k, p, i) => (p[0] + p[1] < ring[k][0] + ring[k][1] - 1e-6 ? i : k), 0)
          outline = [...ring.slice(first), ...ring.slice(0, first)]
        }
      }
      const to = floors[floor]

      // ---------- walls and what is in them ----------
      for (const w of flat.walls) if (w.level === level.id) {
        const own = b.openings.filter((o) => o.wall === w.id).sort((p, q) => p.at - q.at)
        own.forEach((o, i) => { if (own[i + 1] && own[i + 1].at - own[i + 1].width / 2 < o.at + o.width / 2 - 0.01) wrong(own[i + 1].id, 'This is in the way of what is next to it') })
        const left = new Set(own)
        for (const run of runs(w.path.map((c) => flat.corners[c]), w.short)) {
          if (run.to - run.from < 0.02) continue
          const here = own.filter((o) => o.at - o.width / 2 >= run.from - 0.02 && o.at + o.width / 2 <= run.to + 0.02)
          for (const o of here) left.delete(o)
          wall(to, floor, level, w, run, here, (p) => floorAt(level, rooms, p))
          const [from, till]: Point[] = [run.from, run.to].map((d) => [round(run.a[0] + run.dir[0] * (d - run.from)), round(run.a[1] + run.dir[1] * (d - run.from))])
          if (w.left) skins.push([floor, from, till, w.left.color ?? null, w.left.made ?? null])
          if (w.right) skins.push([floor, till, from, w.right.color ?? null, w.right.made ?? null])
        }
        for (const o of left) wrong(o.id, 'This doesn’t fit into its wall')
      }

      // ---------- rooms ----------
      const [holes, under] = [stairs.filter((s) => s.open && s.to === level.id), stairs.filter((s) => s.open && s.level === level.id)]
      const cut = holes.length + under.length ? cells([...lines, ...[...holes, ...under].flatMap((s) => s.over.map((p, i): Line => [p, s.over[(i + 1) % s.over.length]]))]).cells : []
      for (const { room, cell } of rooms) {
        const y = level.floor + (room.floor ?? 0)
        const [low, high] = [round(y), round(y + (room.height ?? level.height))]
        const zone = (q: Point[], open?: Point[]): Zone => (open ? [q, low, high, open] : [q, low, high])
        const parts = room.outline || !cut.length ? [cell] : cut.filter((c) => holds(cell, spotIn(c)))
        for (const c of parts) {
          const p = spotIn(c)
          if (!room.outline && holes.some((s) => within(s.over, p))) continue
          house.zones[floor].push(zone(whole(c), !room.outline && under.some((s) => within(s.over, p)) ? [] : room.under?.map(put)))
          if (room.finish && floor === 'up') to.finishes.push([room.finish, whole(c)])
        }
        if (room.finish && floor !== 'up') to.finishes.push([room.finish, whole(cell)])
        if (room.paint) paint.push([floor, whole(cell), room.paint, room.foot === undefined ? (f.colors?.trim ?? null) : room.foot])
      }
    }

    // ---------- under the ground ----------
    const cellar = all.find((l) => l.floor === 'base')
    if (cellar && !house.basement.length) {
      const [most] = cellar.around.toSorted((p, q) => areaOf(p) - areaOf(q))
      if (most) { house.basement = most.toReversed(); house.levels.basement = cellar.level.floor }
    }

    // ---------- stairs ----------
    for (const s of stairs) {
      const [from, to] = [all.find((l) => l.level.id === s.level)!, all.find((l) => l.level.id === s.to)!]
      if (!from.floor || !to.floor) continue
      const [u, v] = [Math.sin(rad(s.turn)), -Math.cos(rad(s.turn))]
      if (Math.abs(u) > 0.001 && Math.abs(v) > 0.001) { wrong(s.id, 'Stairs can’t run at a slant yet'); continue }
      if (bends(s)) { aroundCorner(house, s, { from, to }, flat, () => [`stairs ${++flights} from`, `stairs ${flights} to`]); continue }
      const deep = Math.abs(v) > 0.5
      const box = boxAround(s.over)
      const [low, high] = [from.level.floor + (s.low ?? 0), s.high === undefined ? to.level.floor : from.level.floor + s.high]
      const [a, k] = [`stairs ${++flights} from`, `stairs ${flights} to`]
      house.levels[a] = round(low)
      house.levels[k] = round(high)
      const [foot, head_] = deep ? (v > 0 ? [box[1], box[3]] : [box[3], box[1]]) : u > 0 ? [box[0], box[2]] : [box[2], box[0]]
      house.flights.push(deep ? [from.floor, cornersOf(box), foot, a, head_, k, s.steps, 'z'] : [from.floor, cornersOf(box), foot, a, head_, k, s.steps])
      if (s.rails) house.rails.push(...railsOf(box, head_ > foot, high - low, { from, to }, flat, deep, stairs.filter((o) => o.level === s.to && !bends(o)).map(wayOf)))
    }

    // ---------- roofs ----------
    const laid = roofed(b)
    for (const r of b.roofs) {
      const name = r.color || r.made ? `${r.name ?? 'house'} ${(own += 1)}` : (r.name ?? 'house')
      if (r.color || r.made) (house.covers ??= {})[name] = { ...(r.color && { color: r.color }), ...(r.made && { made: r.made }) }
      const add = (faces: Faces) => (house.roofs[name] = [...(house.roofs[name] ?? []), ...faces.map(([q, p]): Faces[number] => [q.map(put), tip(p)])])
      if (r.kind === 'faces') { add(r.faces!); continue }
      const made = laid.get(r.id)!
      if (made.failed) {
        wrong(r.id, r.last ? 'The roof can’t follow these walls yet, and stays as it was' : 'No roof can be worked out over these walls yet')
        add(r.last ?? [])
        continue
      }
      for (const w of made.wrong) wrong(w.at, w.say)
      if (made.panes.length) (house.panes ??= []).push(...made.panes.map((q) => q.map(([x, z, y]): Point3 => [...put([x, z]), y])))
      if (r.gutters) (house.gutters ??= []).push(...eavesUnder(laid, r.id).map(([p, q, high, n]): NonNullable<Plan['house']['gutters']>[number] => ['roofs', put(p), put(q), high, ((at, to) => [round(to[0] - at[0]), round(to[1] - at[1])] as Point)(put([0, 0]), put(n))]))
      const box = r.corners && !together(b, r.level) ? boxOfRoof(b, r) : null
      // the eaves of one would hang in the rooms under the next
      const rooms = !box ? [] : b.roofs.filter((o) => o !== r && o.level === r.level && o.kind !== 'faces').flatMap((o) => { const q = boxOfRoof(b, o); return q ? without([q], [box]) : [] })
      add(made.faces.flatMap(([shape, p]): Faces => rooms.reduce((left, q) => left.flatMap((o) => outside(o, q)), [shape]).map((q) => [q.map(([x, z]): Point => [round(x), round(z)]), p])))
      house.gables.push(...made.ends.map((line): Plan['house']['gables'][number] => [line.map(([x, z, low, high]) => [...put([x, z]), low, high]), [false, false]]))
    }

    // ---------- in front of its doors, and boards on its walls ----------
    all.forEach(({ level, floor, rooms, around }, i) => {
      if (!floor) return
      const [next, under] = [all[i + 1], floor === 'up' ? all[i - 1] : undefined]
      const walls = flat.walls.filter((w) => w.level === level.id).flatMap((w) => runs(w.path.map((c) => flat.corners[c]), w.short).filter((r) => r.to - r.from >= 0.02).map((r) => ({
        wall: w, side: { from: r.from, to: r.to, dir: r.dir, half: w.thick / 2, on: (d: number): Point => [r.a[0] + r.dir[0] * (d - r.from), r.a[1] + r.dir[1] * (d - r.from)] } satisfies Side,
        openings: b.openings.filter((o) => o.wall === w.id && o.at - o.width / 2 >= r.from - 0.02 && o.at + o.width / 2 <= r.to + 0.02).sort((p, q) => p.at - q.at),
      })))
      if (floor === 'main') for (const { side, openings } of walls) for (const opening of openings) if (opening.porch) {
        const mid = side.on(opening.at)
        const inside_ = [1, -1].map((s): Point => [mid[0] - side.dir[1] * s, mid[1] + side.dir[0] * s]).find((p) => around.some((q) => within(q, p))) ?? mid
        porch({
          house, rings: around, side, opening, floor: floorAt(level, rooms, inside_), head: opening.head ?? (opening.kind === 'slider' ? head : door), top: level.floor + level.height,
          above: (p) => !!next?.around.some((q) => within(q, p)), sloped: b.roofs.some((r) => r.kind !== 'flat' && r.kind !== 'none'), wrong,
        })
      }
      if (b.trim) dress({ house, trim: b.trim, floor, level, rings: around, under: under?.around, below: under && under.level.floor + under.level.height, walls, floorAt: (p) => floorAt(level, rooms, p), usual: { sill, head, door } })
    })
  }

  // ---------- what stands there ----------
  for (const t of f.things) { const l = known.get(t.level); if (l) floors[l.floor].things.push([t.kind, ...t.at, t.size[0], t.size[1], t.turn, round(l.at(t.at) + (t.up ?? 0)), t.size[2], t.part]) }
  for (const { level, up, ...d } of f.devices) { const l = known.get(level); if (l) floors[l.floor].devices.push({ ...d, y: round(l.at(d.at) + up) } as Empty['devices'][number]) }
  for (const [level, kind, which] of f.gone ?? []) { const l = known.get(level); if (l) floors[l.floor].gone = [...(floors[l.floor].gone ?? []), [kind, which]] }
  const heightOf = new Map(f.buildings.flatMap((b) => b.levels.map((l) => [l.id, l.floor] as const)))
  for (const s of f.solids) { const l = known.get(s.level); const y = heightOf.get(s.level)!; if (l) floors[l.floor].solids.push([s.outline, round(y + s.low), round(y + s.high), s.kind]) }
  for (const r of f.rails) { const l = known.get(r.level); const y = heightOf.get(r.level)!; if (l) house.rails.push([l.floor, r.from, r.to, round(y + r.low), round(y + r.high), r.climb, r.half]) }
  house.outside.push(...f.decks.map((d): Plan['house']['outside'][number] => (d.made ? [d.outline, d.height, d.under ?? 0, d.made] : d.under === undefined ? [d.outline, d.height] : [d.outline, d.height, d.under])))
  house.steps.push(...f.steps.map((s): Plan['house']['steps'][number] => [s.outline, s.up, s.count, s.low, s.high]))
  house.posts.push(...f.posts.map((p): Plan['house']['posts'][number] => (p.tone ? [p.at, p.low, p.high, p.tone] : [p.at, p.low, p.high])))
  if (paint.length) house.paint = paint
  if (skins.length) house.skins = skins
  if (f.colors) house.colors = f.colors
  if (f.model?.id) { const { glb: _, id, ...where } = f.model; house.model = { id, ...where } }

  // ---------- around it ----------
  const s = f.site
  const plants = (kind: string) => s.plants.filter((p) => p.kind === kind).map((p): [number, number, number] => [...p.at, p.radius])
  const walls = s.house ?? outline ?? cornersOf([-12, -12, 12, 12])
  const [x0, z0, x1, z1] = boxAround(walls)
  const gates = [...s.gates.map((g): Point[] => [g.from, g.to])]
  return {
    problems,
    plan: {
      format: 'house-blueprint', version: 1, id: 'home', name: f.name, window: f.page ?? [round(x0 - 20), round(z0 - 20), round(Math.max(x1 - x0, z1 - z0) + 40)],
      site: {
        house: walls, shed: s.shed ?? [], planned: s.planned ?? [], fences: s.fences, gates, swing: s.gates.flatMap((g) => (g.swing ? [g.swing] : [])), solids: s.solids.map((o): Plan['site']['solids'][number] => [o.kind, o.outline, o.low, o.high]),
        trees: plants('tree'), street: plants('street'), shrubs: plants('shrub'), spruces: plants('spruce'), junipers: plants('juniper'),
        ...(s.ground && { grounds: s.ground.map((o): [typeof o.kind, Point[]] => [o.kind, o.outline]) }), ...(s.shed_door && { shed_door: s.shed_door }), ...(s.lot && { lot: s.lot }), ...(s.sidewalk && { sidewalk: s.sidewalk }), ...(s.apron && { apron: s.apron }), ...(s.mailbox && { mailbox: s.mailbox }), ...(s.walks && { walks: s.walks }), ...(s.fencing && { fencing: s.fencing }), ...(more.length && { more }),
      },
      house, floors,
    },
  }

  /** The door of a garage, which rolls up into its opening. */
  function rolls(to: Empty, level: Level, [ax, az]: Point, [bx, bz]: Point, top: number) {
    to.devices.push({ id: `cover.form ${++rolled}`, kind: 'cover', name: rolled > 1 ? `Garage door ${rolled}` : 'Garage door', room: 'Garage', at: [round((ax + bx) / 2), round((az + bz) / 2)], y: round(level.floor + 4), turn: 0, span: [round(ax), round(az), round(bx), round(bz), round(level.floor + top - house.levels.garage)] })
  }
  /** One straight piece of a wall with its openings, and the doors in them. */
  function wall(to: Empty, floor: Floor, level: Level, w: Wall, run: ReturnType<typeof runs>[number], here: Opening[], y: (p: Point) => number) {
    const [[ax, az], [dx, dz]] = [run.a, run.dir]
    const on = (d: number): Point => [ax + dx * (d - run.from), az + dz * (d - run.from)]
    const long = run.to - run.from
    const [flat, deep] = [Math.abs(dz * long) < 0.001, Math.abs(dx * long) < 0.001]
    const free = !!w.high || !(flat || deep)
    // the way along it that its openings count by: from one end if it runs any way, or else as on the plan
    const way = (d: number) => round(free ? d - run.from : flat ? on(d)[0] : on(d)[1])
    const [gaps, windows]: [number[][], number[][]] = [[], []]
    for (const o of here) {
      const [p, q] = [way(o.at - o.width / 2), way(o.at + o.width / 2)].sort((a, b) => a - b)
      const top = o.head ?? (o.kind === 'door' || o.kind === 'arch' || o.kind === 'garage' ? door : head)
      if (o.kind === 'garage') rolls(to, level, on(o.at - o.width / 2), on(o.at + o.width / 2), top)
      if (o.kind === 'door' || o.kind === 'arch' || o.kind === 'garage') gaps.push(top === door ? [p, q] : [p, q, top])
      else {
        const low = o.sill ?? (o.kind === 'slider' ? 0 : sill)
        windows.push(low === sill && top === head ? [p, q] : [p, q, low, top])
      }
      if (o.shape && !free) {
        const [mid, side] = [way(o.at), flat ? dx : dz]
        const at = ([u, v]: Point): Point => { const x = round(mid + side * u); return [Math.abs(x - p) < 0.002 ? p : x, round(level.floor + v)] }
        const ring = o.shape.around.map(at)
        const first = Math.max(0, ring.findIndex(([x]) => x === p))
        const panes = o.shape.panes.map((r) => r.map(at))
        const line = round(flat ? az : ax)
        const around = [...ring.slice(first), ...ring.slice(0, first)]
        house.shaped.push(flat ? [floor, line, o.shape.thick, around, panes] : [floor, line, o.shape.thick, around, panes, 'x'])
      } else if (o.shape) wrong(o.id, 'A window with an arch can’t be in a slanted or a half wall yet')
      const turn = (Math.atan2(dz, dx) * 180) / Math.PI
      for (const leaf of o.doors ?? []) {
        const inset = leaf.inset ?? 0.08
        const side = leaf.hinge === 'start' ? 1 : -1
        const hinge = on(o.at - side * (o.width / 2 - inset))
        const off = leaf.off ?? 0
        const closed = clean(round(turn + (side > 0 ? 0 : turn > 0 ? -180 : 180)))
        const swing = (leaf.swing === 'right' ? 1 : -1) * side * (leaf.open ?? 90)
        const room = on(o.at)
        const into: Point = leaf.swing === 'right' ? [room[0] - dz, room[1] + dx] : [room[0] + dz, room[1] - dx]
        to.doors.push([leaf.name, round(hinge[0] - dz * off), round(hinge[1] + dx * off), round(leaf.width ?? (o.width - 2 * inset) / (o.doors!.length > 1 ? 2 : 1)), closed, round(closed + swing), round(leaf.up === undefined ? y(into) : level.floor + leaf.up), leaf.shut ?? true, ...(leaf.jammed ? [true] as [true] : [] as [])])
      }
    }
    const order = (all: number[][]) => all.sort((p, q) => p[0] - q[0])
    order(gaps); order(windows)
    const thick = Math.round(w.thick * 1700) / 100 // a blueprint has 17 to the foot
    const [[ex, ez], [fx, fz]] = [on(run.from), on(run.to)]
    if (free) (to.free ??= []).push(w.high ? [round(ex), round(ez), round(fx), round(fz), gaps, windows, thick, w.high] : [round(ex), round(ez), round(fx), round(fz), gaps, windows, thick])
    else if (flat) to.walls.push([round(Math.min(ex, fx)), round(ez), round(Math.max(ex, fx)), round(ez), gaps, windows, thick])
    else to.walls.push([round(ex), round(Math.min(ez, fz)), round(ex), round(Math.max(ez, fz)), gaps, windows, thick])
  }
}

type On = { level: Level; floor: Floor | null; rooms: Shaped[] }
/** Which way stairs go: over what, along z or x, and up from its low end or its high one. */
export type Way = { box: Box; deep: boolean; east: boolean; rails?: boolean }
export const wayOf = (s: { over: Point[]; turn: number; rails?: boolean }): Way => {
  const [u, v] = [Math.sin(rad(s.turn)), -Math.cos(rad(s.turn))]
  return { box: boxAround(s.over), deep: Math.abs(v) > 0.5, east: (Math.abs(v) > 0.5 ? v : u) > 0, rails: s.rails }
}
/** The rails that come with stairs: around the opening upstairs, and up their open side for as far as there is room over it. next: the stairs that go on from there. */
export function railsOf(box: Box, east: boolean, climb: number, { from, to }: { from: On; to: On }, b: Building, deep = false, next: Way[] = []): Plan['house']['rails'] {
  // along z it is the same with both turned around
  const swap = ([x, z]: Point): Point => (deep ? [z, x] : [x, z])
  const [x0, z0, x1, z1] = [...swap([box[0], box[1]]), ...swap([box[2], box[3]])]
  const out: Plan['house']['rails'] = []
  if (!from.floor || !to.floor) return out
  const indoors = (p: Point) => to.rooms.some((r) => holds(r.cell, swap(p)))
  const y = to.level.floor
  // where the next stairs begin right over these, one has to get onto them: no rail before their foot, and none beside their own
  const flat = (w: Way) => [...swap([w.box[0], w.box[1]]), ...swap([w.box[2], w.box[3]])]
  const on = next.map((w) => ({ w, o: flat(w) })).find(({ w, o }) => w.deep === deep && w.east === east && Math.abs((east ? o[0] : o[2]) - (east ? x0 : x1)) < 1.5 && o[1] < (z0 + z1) / 2 && o[3] > (z0 + z1) / 2)
  const past = on ? (on.w.rails ? (on.o[2] - on.o[0]) * 0.62 : 2.6) : 0
  const [s0, s1] = on ? (east ? [on.o[0] + past, x1] : [x0, on.o[2] - past]) : [x0, x1]
  const edges: [Point, Point][] = [...(s1 - s0 > 0.5 ? [[[s0, z0], [s1, z0]], [[s0, z1], [s1, z1]]] as [Point, Point][] : []), ...(on ? [] : [east ? [[x0, z0], [x0, z1]] : [[x1, z0], [x1, z1]]] as [Point, Point][])]
  for (const [p, q] of edges) {
    const [x, z, dx, dz] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, p[0] === q[0] ? 0.6 : 0, p[1] === q[1] ? 0.6 : 0]
    // where the house ends there is a wall already
    if (indoors([x - dx, z - dz]) && indoors([x + dx, z + dz])) out.push([to.floor, swap([round(p[0]), p[1]]), swap([round(q[0]), q[1]]), round(y), round(y + 3), 0, 0.1])
  }
  const ways = b.walls.filter((w) => w.level === from.level.id).flatMap((w) => runs(w.path.map((c) => swap(b.corners[c])), w.short))
  for (const z of [z0, z1]) {
    if (ways.some((r) => Math.abs(r.dir[1]) < 0.01 && Math.abs(r.a[1] - z) < 0.6 && Math.min(r.a[0], r.a[0] + r.dir[0] * (r.to - r.from)) < x0 + 2 && Math.max(r.a[0], r.a[0] + r.dir[0] * (r.to - r.from)) > x1 - 2)) continue
    const [a, k] = [east ? x0 : x1, east ? 1 : -1]
    out.push([from.floor, swap([round(a + k * 0.4), z]), swap([round(a + k * (x1 - x0) * 0.62), z]), round(from.level.floor + 0.9), round(from.level.floor + 3.6), round(climb * 0.6), 0.08])
  }
  return out
}
