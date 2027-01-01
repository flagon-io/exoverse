/**
 * Everything that can be done to a home: one list of operations on its form, for the hand of whoever draws, for undoing it and for
 * whatever else is going to build here one day. Each gives back a new form and leaves the old one as it was, so that undoing is no more
 * than taking the one before. What is attached follows: openings stay in their wall, rooms between theirs, furniture that leans on a wall
 * goes with it, and so do the floors above, the porch and the roof. The server checks what comes out: internal/form.
 *
 * Spots are on the plan of the building; `fromLot` turns one of the lot into those. Nothing here says no: what can't stand like that is
 * told by forming.ts, where it is.
 */
import { areaOf, beside, type Cell, cells, holds, type Line, round, spotIn, within } from '../base/cells'
import type { Building, Form, Level, OnRoof, Opening, Porch, Roof, Room, Skin, Stairs, Trim, Wall } from './form'
import { boxAround, floorOf, form, linesOn, placing, type Shaped, roomsOn, runs, uncovered } from './forming'
import type { Point } from './plan'
import { DEEPEST, frontOf, opensOut, sizeOf, TRIM, WIDEST } from './porches'
import { type Axis, copyBuilding, copyRoom, mirrorBuilding, mirrorRoom } from '../base/copies'
import { rest, ROOM_ON, roofed } from './roofs'
import { addLevel, around, blank, flight, type Kind, KINDS, middleOf, moveBuilding, pitless, removeBuilding, removeLevel, setLevel, sideStarts, WIDTHS } from './storeys'
import type { Fence, FenceGate } from './fencing'
import { addBed, along as fenceAlong, type BedKind, clearedWays, gateRoom, opened, opensIn, type Plant, removeThing, tied, unfenced } from './yard'
import { exits, moved, pretended, usualWalks, type Walk, wantsWalks } from './walks'

export type Hole = 'door' | 'double' | 'arch' | 'window' | 'wide' | 'slider' | 'garage'
/** What a new one is like until somebody changes it. */
export const HOLES: Record<Hole, { name: string; kind: Opening['kind']; width: number; sill?: number; head?: number }> = {
  door: { name: 'Door', kind: 'door', width: 3 },
  double: { name: 'Double door', kind: 'door', width: 5 },
  arch: { name: 'Doorway', kind: 'arch', width: 4 },
  window: { name: 'Window', kind: 'window', width: 3 },
  wide: { name: 'Wide window', kind: 'window', width: 6, sill: 1.5 },
  slider: { name: 'Sliding door', kind: 'slider', width: 6 },
  garage: { name: 'Garage door', kind: 'garage', width: 16 },
}
export const THICK = 0.4118 // four and a half inches of studs and board
/** The straight stretch of a wall from one of its corners to the next. */
export type Piece = { wall: string; i: number }
/** One side of it, for whoever goes along the wall. */
export type Face = { at: Piece; side: 'left' | 'right' }
export type WallLike = { thick?: number; high?: number | null }
/** null: as it would be by itself, or like the rest of the house. */
export type RoofLike = { kind?: 'gable' | 'hip' | 'shed' | 'flat' | 'none'; pitch?: number; eave?: number; ridge?: 'x' | 'z' | null; falls?: Roof['falls'] | null; up?: number | null; gutters?: boolean; color?: string | null; made?: Roof['made'] | null }
export type PorchLike = { [K in keyof Porch]?: Porch[K] | null }
type Of = { /** Which building. */ of: string }
export type Op = Of & (
  | { do: 'add_wall'; level: string; path: Point[]; like?: WallLike; finish?: string }
  | { do: 'add_room'; level: string; corners: Point[]; like?: WallLike; finish?: string; name?: string }
  | { do: 'move_wall'; at: Piece; by: Point; /** Only from one junction to the next, with a step where it leaves the rest. */ alone?: boolean; /** This level only. */ single?: boolean }
  | { do: 'move_corner'; corner: string; to: Point; /** Keeps nothing square: only this corner goes. */ free?: boolean; single?: boolean }
  | { do: 'move_room'; room: string; by: Point }
  | { do: 'split_wall'; at: Piece; from: number }
  | { do: 'set_wall'; at: Piece; to: WallLike & { open?: boolean } }
  | { do: 'remove_wall'; at: Piece }
  | { do: 'add_opening'; wall: string; from: number; hole: Hole }
  | { do: 'move_opening'; opening: string; wall: string; from: number }
  | { do: 'set_opening'; opening: string; to: { width?: number; sill?: number; head?: number; hole?: Hole; hinge?: boolean; swing?: boolean; jammed?: boolean } }
  | { do: 'remove_opening'; opening: string }
  | { /** What stands in front of a door. null: nothing. Whatever is null in it is as usual for its kind. */ do: 'set_porch'; opening: string; to: PorchLike | null }
  | { do: 'set_trim'; to: Trim }
  | { do: 'set_room'; room: string; to: { name?: string; finish?: string; paint?: string | null; floor?: number; height?: number | null } }
  | { do: 'remove_room'; room: string }
  | { do: 'paint_wall'; sides: Face[]; to: Skin | null }
  | { do: 'set_colors'; to: NonNullable<Form['colors']> }
  | { do: 'set_roof'; roof: string; to: RoofLike & { follow?: true } }
  | { do: 'part_roof'; level: string; /** Any spot in the part of the house that gets one. */ at: Point; like?: RoofLike }
  | { do: 'remove_roof'; roof: string }
  | { do: 'add_on'; roof: string; on: Omit<OnRoof, 'id'> }
  | { do: 'set_on'; on: string; to: Partial<Omit<OnRoof, 'id' | 'kind'>>; /** The one it stands on now. */ roof?: string }
  | { do: 'remove_on'; on: string }
  | { do: 'add_level'; where: 'above' | 'below'; /** With the rooms of the one below. */ copy?: boolean; name?: string }
  | { do: 'set_level'; level: string; to: { name?: string; height?: number } }
  | { do: 'remove_level'; level: string }
  | { do: 'add_stairs'; level: string; /** Their middle. */ at: Point; /** The way they climb: 0 to the back, 90 to the right. */ turn: number; width?: number; /** Around a corner, with a landing. */ bend?: 'left' | 'right' }
  | { do: 'set_stairs'; stairs: string; to: { at?: Point; turn?: number; width?: number; length?: number; /** null: straight again. */ bend?: Stairs['bend'] | null; rails?: boolean } }
  | { do: 'remove_stairs'; stairs: string }
  | { /** of: any of the others. */ do: 'add_building'; kind: Kind; at: Point; turn?: number }
  | { do: 'set_building'; to: { at?: Point; turn?: number; name?: string } }
  | { do: 'remove_building' }
  | { /** The room once more, with its middle there. */ do: 'copy_room'; room: string; level: string; at: Point; flip?: boolean; turn?: number }
  | { /** Between the walls it has. */ do: 'mirror_room'; room: string; across: Axis }
  | { do: 'copy_building'; at: Point; flip?: boolean; turn?: number }
  | { do: 'mirror_building'; across: Axis }
  | { do: 'add_walk'; walk: Omit<Walk, 'id'> }
  | { do: 'set_walk'; walk: string; to: Partial<Omit<Walk, 'id'>> }
  | { do: 'remove_walk'; walk: string }
  | { do: 'usual_walks' }
  | { /** With a gate where a walk goes through it, and a gap for a driveway. */ do: 'add_fence'; fence: Omit<Fence, 'id'> }
  | { do: 'set_fence'; fence: string; to: { path?: Point[]; kind?: Fence['kind']; high?: number | null; color?: string | null } }
  | { do: 'remove_fence'; fence: string }
  | { /** at: as far along the line as its middle is wanted. */ do: 'add_gate'; fence: string; at: number; width?: number; gap?: boolean }
  | { do: 'set_gate'; fence: string; gate: string; to: { at?: number; width?: number; gap?: boolean; swing?: 'left' | 'right' } }
  | { do: 'remove_gate'; fence: string; gate: string }
  | { do: 'add_plant'; plant: Plant }
  | { /** By its place in the list. */ do: 'set_plant'; plant: number; to: Partial<Plant> }
  | { do: 'remove_plant'; plant: number }
  | { do: 'add_bed'; kind: BedKind; at: Point; size: [number, number]; turn: number }
  | { /** By its place among the things. */ do: 'set_bed'; bed: number; to: { at?: Point; size?: [number, number]; turn?: number } }
  | { do: 'remove_bed'; bed: number }
)

const sub = (p: Point, q: Point): Point => [p[0] - q[0], p[1] - q[1]]
const plus = (p: Point, q: Point, k = 1): Point => [round(p[0] + q[0] * k), round(p[1] + q[1] * k)]
const dot = (p: Point, q: Point) => p[0] * q[0] + p[1] * q[1]
const cross = (p: Point, q: Point) => p[0] * q[1] - p[1] * q[0]
const far = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1])
const way = (p: Point, q: Point): Point => { const l = far(p, q) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l] }
const mean = (q: Point[]): Point => [q.reduce((s, p) => s + p[0], 0) / q.length, q.reduce((s, p) => s + p[1], 0) / q.length]
const ON = 0.05 // closer than this it is on the line
const LEAST = 1 // how close two walls come when one is pushed at the other

/** From the plan of the lot to that of a building. */
export function fromLot(b: Pick<Building, 'at' | 'turn'>, [x, z]: Point): Point {
  const [c, s] = [Math.cos((b.turn * Math.PI) / 180), Math.sin((b.turn * Math.PI) / 180)]
  const [u, v] = [x - b.at[0], z - b.at[1]]
  return [u * c + v * s, v * c - u * s]
}
export const freshId = (taken: Iterable<string>, kind: string) => {
  let most = 0
  for (const id of taken) if (id.startsWith(`${kind} `)) most = Math.max(most, Number(id.slice(kind.length + 1)) || 0)
  return `${kind} ${most + 1}`
}
const idsOf = (b: Building) => [...b.walls, ...b.lines, ...b.openings, ...b.rooms, ...b.stairs, ...b.roofs, ...b.roofs.flatMap((r) => r.on ?? [])].map((o) => o.id)
const fresh = (b: Building, kind: string) => freshId(idsOf(b), kind)

// ---------- what is there ----------
export type Edge = { a: string; b: string; of: string; i: number; open: boolean }
/** Every straight stretch of the walls of a level, and of the lines where rooms end without one. */
export const edgesOn = (b: Building, level: string): Edge[] => [...b.walls.map((w) => [w, false] as const), ...b.lines.map((w) => [w, true] as const)]
  .filter(([w]) => w.level === level).flatMap(([w, open]) => w.path.slice(1).map((c, i): Edge => ({ a: w.path[i], b: c, of: w.id, i, open })))
const wallOf = (b: Building, id: string) => b.walls.find((w) => w.id === id) ?? b.lines.find((w) => w.id === id)
/** How far along a wall each of its corners is. */
export const marks = (b: Building, path: string[]) => { let d = 0; return path.map((c, i) => (d += i ? far(b.corners[path[i - 1]], b.corners[c]) : 0)) }
/** The spot on a wall that far along it. */
export function onWall(b: Building, w: Pick<Wall, 'path'>, d: number): { at: Point; dir: Point; i: number } {
  const m = marks(b, w.path)
  let i = 0
  while (i < m.length - 2 && d > m[i + 1]) i++
  const [p, q] = [b.corners[w.path[i]], b.corners[w.path[i + 1]]]
  const dir = way(p, q)
  return { at: [p[0] + dir[0] * (d - m[i]), p[1] + dir[1] * (d - m[i])], dir, i }
}
/** How far along a wall the spot is that is closest to another one. */
export function alongWall(b: Building, w: Pick<Wall, 'path'>, p: Point): { from: number; off: number; i: number } {
  const m = marks(b, w.path)
  let best = { from: 0, off: Infinity, i: 0 }
  for (let i = 1; i < w.path.length; i++) {
    const [k, off] = beside(b.corners[w.path[i - 1]], b.corners[w.path[i]], p)
    if (off < best.off - 1e-9) best = { from: m[i - 1] + k * (m[i] - m[i - 1]), off, i: i - 1 }
  }
  return best
}
const inRooms = (all: Cell[], p: Point) => all.some((c) => holds(c, p))
/** Whether a stretch has the outdoors on one side, and on which: 1 to the right of whoever goes along it. */
export function outsideOf(b: Building, all: Cell[], e: Edge): number {
  const [p, q] = [b.corners[e.a], b.corners[e.b]]
  const [m, [u, v]] = [mean([p, q]), way(p, q)]
  const [left, right] = [inRooms(all, [m[0] + v * 0.3, m[1] - u * 0.3]), inRooms(all, [m[0] - v * 0.3, m[1] + u * 0.3])]
  return left === right ? 0 : left ? 1 : -1
}
/** Both sides of every wall of a level: which room each looks into, with null for the outdoors. way: where that side looks. */
export function facesOf(b: Building, level: Level): (Face & { room: string | null; way: Point })[] {
  const { rooms } = roomsOn(b, level)
  return edgesOn(b, level.id).filter((e) => !e.open).flatMap((e) => {
    const [p, q] = [b.corners[e.a], b.corners[e.b]]
    const [m, [u, v]] = [mean([p, q]), way(p, q)]
    const half = (wallOf(b, e.of) as Wall).thick / 2 + 0.2
    return (['left', 'right'] as const).map((side) => {
      const out: Point = side === 'left' ? [v, -u] : [-v, u]
      const at = plus(m, out, half)
      return { at: { wall: e.of, i: e.i }, side, way: out, room: rooms.find((r) => holds(r.cell, at))?.room.id ?? null }
    })
  })
}
/** A side of a wall, and with it all others that look into the same room, or everything that this floor shows to the street. */
export function allAround(b: Building, { at, side }: Face): Face[] {
  const level = b.levels.find((l) => l.id === wallOf(b, at.wall)?.level)
  const all = level ? facesOf(b, level) : []
  const own = all.find((o) => o.side === side && o.at.wall === at.wall && o.at.i === at.i)
  return own ? all.filter((o) => o.room === own.room).map((o) => ({ at: o.at, side: o.side })) : []
}
/** Everything on one straight line that hangs together, from a stretch of it on. It ends where a wall was split, or at the next junction if it goes alone. */
export function runOf(b: Building, level: string, at: Piece, alone = false, stops: Set<string> = new Set()): { corners: string[]; edges: Edge[] } {
  const all = edgesOn(b, level)
  const first = all.find((e) => e.of === at.wall && e.i === at.i)
  if (!first) return { corners: [], edges: [] }
  const u = way(b.corners[first.a], b.corners[first.b])
  const walk = (from: string, dir: Point) => {
    const [corners, edges]: [string[], Edge[]] = [[], []]
    for (let c = from, last = first; !alone && !stops.has(c); ) {
      const here = all.filter((e) => e !== last && (e.a === c || e.b === c))
      const next = here.find((e) => dot(way(b.corners[c], b.corners[e.a === c ? e.b : e.a]), dir) > 0.9999)
      if (!next || here.length === 1 || edges.includes(next)) break
      edges.push(next)
      corners.push((c = next.a === c ? next.b : next.a))
      last = next
    }
    return { corners, edges }
  }
  const [back, on] = [walk(first.a, [-u[0], -u[1]]), walk(first.b, u)]
  return { corners: [...back.corners.reverse(), first.a, first.b, ...on.corners], edges: [...back.edges.reverse(), first, ...on.edges] }
}

// ---------- the pieces that every operation is made of; they change the copy they are given ----------
const copyOf = (b: Building): Building => ({ ...b, corners: { ...b.corners }, walls: b.walls.map((w) => ({ ...w, path: [...w.path] })), lines: b.lines.map((w) => ({ ...w, path: [...w.path] })), openings: b.openings.map((o) => ({ ...o })), rooms: b.rooms.map((r) => ({ ...r })), stairs: b.stairs.map((s) => ({ ...s })), roofs: b.roofs.map((r) => ({ ...r })) })

/** Puts a corner into every wall of a level that it lies on. Openings count from the first corner of their wall, and stay where they are. */
function hook(b: Building, level: string, id: string) {
  const p = b.corners[id]
  for (const w of [...b.walls, ...b.lines]) if (w.level === level) for (let i = 1; i < w.path.length; i++) {
    const [a, c] = [w.path[i - 1], w.path[i]]
    if (a === id || c === id) continue
    const [k, off] = beside(b.corners[a], b.corners[c], p)
    const long = far(b.corners[a], b.corners[c])
    if (off < ON && k * long > ON && (1 - k) * long > ON) w.path.splice(i++, 0, id)
  }
}
/** The corner of a level at a spot, made if there is none. */
export function cornerAt(b: Building, level: string, p: Point): string {
  const used = new Set([...b.walls, ...b.lines].filter((w) => w.level === level).flatMap((w) => w.path))
  let id = [...used].find((c) => far(b.corners[c], p) < ON)
  if (!id) b.corners[(id = freshId(Object.keys(b.corners), level))] = [round(p[0]), round(p[1])]
  hook(b, level, id)
  return id
}
/** Makes two walls of one, at one of its corners. The first keeps its name; that of the second comes back. */
function cut(b: Building, id: string, k: number): string {
  const w = wallOf(b, id)!
  if (k <= 0 || k >= w.path.length - 1) return id
  const at = marks(b, w.path)[k]
  const second = { ...w, id: fresh(b, 'wall'), path: w.path.slice(k) }
  const short = (w as Wall).short
  w.path = w.path.slice(0, k + 1)
  if (short) { (w as Wall).short = [short[0], 0]; (second as Wall).short = [0, short[1]] }
  ;(b.walls.includes(w as Wall) ? b.walls : b.lines).push(second)
  for (const o of b.openings) if (o.wall === id && o.at > at) Object.assign(o, { wall: second.id, at: round(o.at - at) })
  return second.id
}
/** Makes a wall of its own of one stretch, which keeps the name. */
export function alone(b: Building, { wall, i }: Piece): Wall {
  cut(b, wall, i + 1)
  const id = cut(b, wall, i)
  const w = wallOf(b, wall)! as Wall
  if (id === wall) return w
  const own = wallOf(b, id)! as Wall
  for (const o of b.openings) o.wall = o.wall === wall ? id : o.wall === id ? wall : o.wall
  ;[w.id, own.id] = [id, wall]
  return own
}
/** What is on its sides, for a wall that goes the other way from now on. */
export function flip(w: Wall) {
  const { left, right } = w
  delete w.left
  delete w.right
  if (left) w.right = left
  if (right) w.left = right
}
/** A corner that nothing turns at any more says nothing, unless a wall was split there on purpose. */
export function mend(b: Building, level: string, id: string) {
  const all = edgesOn(b, level).filter((e) => e.a === id || e.b === id)
  if (all.length !== 2) return
  const [p, q] = all.map((e) => b.corners[e.a === id ? e.b : e.a])
  if (dot(way(p, b.corners[id]), way(b.corners[id], q)) < 0.9999) return
  let [w, o] = all.map((e) => wallOf(b, e.of)! as Wall)
  if (w !== o) {
    if (all[0].open !== all[1].open || w.thick !== o.thick || w.high !== o.high) return
    const alike = (s?: Skin, t?: Skin) => s?.color === t?.color && s?.made === t?.made
    const same = (w.path.at(-1) === id) === (o.path[0] === id)
    if (!alike(w.left, same ? o.left : o.right) || !alike(w.right, same ? o.right : o.left)) return
    // both have to go the same way, one after the other
    const turned = (t: Wall) => {
      const long = marks(b, t.path).at(-1)!
      t.path.reverse()
      if (t.short) t.short = [t.short[1], t.short[0]]
      flip(t)
      for (const h of b.openings) if (h.wall === t.id) { h.at = round(long - h.at); h.doors = h.doors?.map((d) => ({ ...d, hinge: d.hinge === 'start' ? 'end' : 'start', swing: d.swing === 'left' ? 'right' : 'left', ...(d.off && { off: -d.off }) })) }
    }
    if (w.path[0] === id && o.path.at(-1) === id) [w, o] = [o, w]
    if (w.path.at(-1) !== id) turned(w)
    if (o.path[0] !== id) turned(o)
    const long = marks(b, w.path).at(-1)!
    for (const h of b.openings) if (h.wall === o.id) Object.assign(h, { wall: w.id, at: round(h.at + long) })
    if (w.short || o.short) w.short = [w.short?.[0] ?? 0, o.short?.[1] ?? 0]
    w.path.push(...o.path.slice(1))
    b.walls = b.walls.filter((t) => t !== o)
    b.lines = b.lines.filter((t) => t.id !== o.id)
  }
  if (w.path.length > 2) w.path = w.path.filter((c) => c !== id)
}
/** Where a corner has come to lie on another they are one, and of two walls in one place one is enough. Its openings move over. */
function join(b: Building, level: string) {
  const own = () => [...b.walls, ...b.lines].filter((w) => w.level === level)
  const same = new Map<string, string>()
  const all = [...new Set(own().flatMap((w) => w.path))]
  all.forEach((c, i) => { const o = all.slice(0, i).find((k) => !same.has(k) && far(b.corners[k], b.corners[c]) < ON); if (o) same.set(c, o) })
  if (same.size) {
    for (const w of own()) w.path = w.path.map((c) => same.get(c) ?? c).filter((c, i, path) => c !== path[i - 1])
    for (const r of b.roofs) if (r.level === level) r.corners = r.corners?.map((c) => same.get(c) ?? c) as typeof r.corners
    const gone = new Set(own().filter((w) => w.path.length < 2).map((w) => w.id))
    b.walls = b.walls.filter((w) => !gone.has(w.id))
    b.lines = b.lines.filter((w) => !gone.has(w.id))
    b.openings = b.openings.filter((o) => !gone.has(o.wall))
  }
  for (;;) {
    const edges = edgesOn(b, level)
    const twice = edges.flatMap((e, i) => { const o = edges.slice(0, i).find((k) => (k.a === e.a && k.b === e.b) || (k.a === e.b && k.b === e.a)); return o ? [[o, e] as const] : [] })[0]
    if (!twice) return
    const [stays, goes] = twice
    const keeps = wallOf(b, stays.of)!
    const spots = b.openings.filter((o) => o.wall === goes.of).map((o) => [o, onWall(b, wallOf(b, goes.of)!, o.at)] as const).filter(([, s]) => s.i === goes.i)
    if (!stays.open) for (const [o, s] of spots) Object.assign(o, { wall: keeps.id, at: round(alongWall(b, keeps, s.at).from) })
    const w = alone(b, { wall: goes.of, i: goes.i })
    b.walls = b.walls.filter((o) => o !== w)
    b.lines = b.lines.filter((o) => o.id !== w.id)
    b.openings = b.openings.filter((o) => o.wall !== w.id)
  }
}
/** Forgets the corners that nothing goes to. */
function prune(b: Building) {
  const used = new Set([...b.walls, ...b.lines].flatMap((w) => w.path).concat(b.roofs.flatMap((r) => r.corners ?? [])))
  for (const c of Object.keys(b.corners)) if (!used.has(c)) delete b.corners[c]
}
/** Draws a wall, but only where there is none yet, with a corner wherever it meets another. */
export function draw(b: Building, level: string, p: Point, q: Point, like: WallLike = {}) {
  if (far(p, q) < ON) return
  const [from, to] = [cornerAt(b, level, p), cornerAt(b, level, q)]
  const [s, t] = [b.corners[from], b.corners[to]]
  const on = new Map<string, number>([[from, 0], [to, 1]])
  for (const e of edgesOn(b, level)) {
    const [c, d] = [b.corners[e.a], b.corners[e.b]]
    for (const k of [e.a, e.b]) { const [along, off] = beside(s, t, b.corners[k]); if (off < ON) on.set(k, on.get(k) ?? along) }
    const [u, v] = [sub(t, s), sub(d, c)]
    const x = cross(u, v)
    if (Math.abs(x) < 1e-6) continue
    const [j, k] = [cross(sub(c, s), v) / x, cross(sub(c, s), u) / x]
    if (j > 0 && j < 1 && k > 0 && k < 1) on.set(cornerAt(b, level, plus(s, u, j)), j)
  }
  const path = [...on].sort((a, c) => a[1] - c[1]).map(([id]) => id)
  let piece: string[] = []
  const end = () => {
    if (piece.length > 1) b.walls.push({ id: fresh(b, 'wall'), level, path: piece, thick: like.thick ?? THICK, ...(like.high && { high: like.high }) })
    piece = []
  }
  for (let i = 1; i < path.length; i++) {
    const [a, c] = [path[i - 1], path[i]]
    const there = edgesOn(b, level).find((e) => (e.a === a && e.b === c) || (e.a === c && e.b === a))
    if (there && !there.open) { end(); continue }
    if (there) { const w = alone(b, { wall: there.of, i: there.i }); b.lines = b.lines.filter((l) => l.id !== w.id) }
    piece = piece.length ? [...piece, c] : [a, c]
  }
  end()
}

/** Rooms after walls came or went. Where one was divided, the largest part stays that room, and the others begin as copies of it. */
function rerooms(was: Building, b: Building, level: string, { finish, name }: { finish?: string; name?: string } = {}) {
  const l = b.levels.find((o) => o.id === level)!
  const [old, now] = [roomsOn(was, l).rooms.filter((r) => !r.room.outline), cells(linesOn(b, level)).cells]
  const size = (c: Cell) => areaOf(c.outline) - c.holes.reduce((s, h) => s + Math.abs(areaOf(h)), 0)
  const homes = new Map<Shaped, Cell[]>()
  const none: Cell[] = []
  const taken = b.rooms.filter((r) => r.level === level && r.outline).map((r) => ({ outline: r.outline!, holes: [] }))
  for (const c of now) {
    const p = spotIn(c)
    const from = old.filter((o) => holds(o.cell, p) || holds(c, o.room.at)).sort((x, y) => size(y.cell) - size(x.cell))[0]
    if (from) homes.set(from, [...(homes.get(from) ?? []), c])
    else if (!inRooms(taken, p)) none.push(c)
  }
  const used: string[] = []
  const most = (of: string[]) => of.toSorted((x, y) => of.filter((o) => o === y).length - of.filter((o) => o === x).length)[0]
  for (const [{ room }, all] of homes) {
    all.sort((x, y) => size(y) - size(x))
    const mine = b.rooms.find((r) => r.id === room.id)!
    if (!holds(all[0], mine.at) || Math.min(...linesOn(b, level).map(([p, q]) => beside(p, q, mine.at)[1])) < 0.4) mine.at = spotIn(all[0])
    used.push(room.id)
    for (const c of all.slice(1)) {
      // a room that nothing closed yet is in there already
      if (b.rooms.some((r) => r.level === level && r.id !== room.id && !r.outline && holds(c, r.at))) continue
      b.rooms.push({ ...mine, id: fresh(b, 'room'), at: spotIn(c), name: 'New room', ...(mine.under && { under: undefined }) })
    }
  }
  for (const c of none) {
    if (b.rooms.some((r) => r.level === level && !r.outline && holds(c, r.at))) continue
    b.rooms.push({ id: fresh(b, 'room'), level, at: spotIn(c), name: name ?? 'New room', finish: finish ?? most(b.rooms.flatMap((r) => (r.level === level && r.finish ? [r.finish] : []))) ?? 'plank' })
  }
  // without a wall between them two rooms are one, and it is the larger one
  const inside = b.rooms.filter((r) => r.level === level && !r.outline)
  const lost = new Set(now.flatMap((c) => inside.filter((r) => holds(c, r.at)).sort((x, y) => sizeOf(y) - sizeOf(x)).slice(1).map((r) => r.id)))
  function sizeOf(r: Room) { const o = old.find((s) => s.room.id === r.id); return o ? size(o.cell) : 0 }
  if (lost.size) b.rooms = b.rooms.filter((r) => !lost.has(r.id))
}

// ---------- moving ----------
type Moves = Map<string, Point>
/** Where a shape between walls is once their corners have moved. Side by side, so that a step in a wall comes along. */
function carried(b: Building, moves: Moves, level: string, ring: Point[]): Point[] {
  const all = edgesOn(b, level).map((e) => { const [p, q] = [b.corners[e.a], b.corners[e.b]]; return { p, q, to: [moves.get(e.a) ?? p, moves.get(e.b) ?? q] as const } })
  return ring.flatMap((p, i) => {
    const q = ring[(i + 1) % ring.length]
    const [long, dir] = [far(p, q), way(p, q)]
    const parts = all.flatMap((e) => {
      if (Math.abs(cross(dir, sub(e.p, p))) > ON || Math.abs(cross(dir, sub(e.q, p))) > ON) return []
      const [s, t] = [dot(sub(e.p, p), dir), dot(sub(e.q, p), dir)]
      const [from, to] = [Math.max(0, Math.min(s, t)), Math.min(long, Math.max(s, t))]
      if (to - from < ON) return []
      const at = (d: number): Point => { const k = (d - s) / (t - s); return [e.to[0][0] + (e.to[1][0] - e.to[0][0]) * k, e.to[0][1] + (e.to[1][1] - e.to[0][1]) * k] }
      return [{ from, ends: [at(from), at(to)] }]
    }).sort((x, y) => x.from - y.from)
    return parts.length ? parts.flatMap((o) => o.ends) : [p, q]
  })
}
type Box = { at: Point; turn: number; w: number; d: number }
type Side = { a: Point; b: Point; to: [Point, Point]; half: number; level: string; outside: number }

/**
 * Moves corners, and everything that belongs to them. The names in both buildings are the same, and their walls go through the same
 * corners; only then can it be told what went where.
 */
function follow(f: Form, bi: number, b: Building, moves: Moves): Form {
  const next = copyOf(b)
  for (const [c, p] of moves) next.corners[c] = [round(p[0]), round(p[1])]
  const { put } = placing(b)
  const touched = new Set([...b.walls, ...b.lines].filter((w) => w.path.some((c) => moves.has(c))).map((w) => w.level))

  // openings stay where they are, or go along with their stretch
  for (const o of next.openings) {
    const w = b.walls.find((t) => t.id === o.wall)
    if (!w?.path.some((c) => moves.has(c))) continue
    const [was, now] = [marks(b, w.path), marks(next, w.path)]
    const { i } = onWall(b, w, o.at)
    const [p, q, p2, q2] = [b.corners[w.path[i]], b.corners[w.path[i + 1]], next.corners[w.path[i]], next.corners[w.path[i + 1]]]
    const d = o.at - was[i]
    const [stands, ends] = [far(p, p2) < 1e-6, far(q, q2) < 1e-6]
    const dir = way(p2, q2)
    const same = dot(way(p, q), dir) > 0.9999
    // on the same line it is where it was; on another it is as far from the corner that stayed
    const at = same ? dot(sub(onWall(b, w, o.at).at, p2), dir) : !stands && ends ? now[i + 1] - now[i] - (was[i + 1] - o.at) : d
    // and in it, if it still can
    const { corners } = runOf(next, w.level, { wall: w.id, i }, false)
    const m = w.path.map((c, k) => (corners.includes(c) ? now[k] : NaN)).filter((n) => !Number.isNaN(n))
    const [from, to] = [Math.min(...m) + o.width / 2 + 0.25, Math.max(...m) - o.width / 2 - 0.25]
    o.at = round(to > from ? Math.max(from, Math.min(to, now[i] + at)) : (Math.min(...m) + Math.max(...m)) / 2)
  }
  // rooms
  const shapes = new Map<string, { was: Cell; now: Cell }>()
  for (const level of b.levels) if (touched.has(level.id)) {
    const after = cells(linesOn(next, level.id)).cells
    for (const { room, cell } of roomsOn(b, level).rooms) {
      const mine = next.rooms.find((r) => r.id === room.id)!
      const go = (p: Point): Point => { const c = [...moves].find(([k]) => far(b.corners[k], p) < ON); return c ? c[1] : p }
      if (room.outline) { mine.outline = room.outline.map(go); mine.under = room.under?.map(go); continue }
      const now: Cell = { outline: carried(b, moves, level.id, cell.outline), holes: cell.holes.map((h) => carried(b, moves, level.id, h)) }
      shapes.set(room.id, { was: cell, now })
      if (room.under) mine.under = room.under.map(go)
      const home = after.find((c) => holds(c, room.at))
      const clear = home && holds(now, room.at) && Math.min(...[home.outline, ...home.holes].flatMap((q) => q.map((p, k) => beside(p, q[(k + 1) % q.length], room.at)[1]))) > 0.5
      if (!clear) mine.at = spotIn(now)
    }
  }

  // what leans on a wall
  const sides: Side[] = b.levels.filter((l) => touched.has(l.id)).flatMap((l) => {
    const all = cells(linesOn(b, l.id)).cells
    return edgesOn(b, l.id).filter((e) => !e.open).map((e): Side => {
      const w = wallOf(b, e.of) as Wall
      return { a: b.corners[e.a], b: b.corners[e.b], to: [next.corners[e.a], next.corners[e.b]], half: w.thick / 2, level: l.id, outside: outsideOf(b, all, e) }
    })
  })
  const moved = sides.filter((s) => far(s.a, s.to[0]) > 1e-6 || far(s.b, s.to[1]) > 1e-6)
  /** How far something has to go for the walls beside it: along with the one at its back, and out of the way of any other. */
  const shift = (box: Box, level: string, lean = 0.6, push = true): Point | null => {
    const out: { n: Point; by: number }[] = []
    const [cs, sn] = [Math.cos((box.turn * Math.PI) / 180), Math.sin((box.turn * Math.PI) / 180)]
    const back: Point = [sn, -cs]
    const touches = (s: Side) => {
      const [u, long] = [way(s.a, s.b), far(s.a, s.b)]
      const n: Point = [-u[1], u[0]]
      const [t, h] = [dot(sub(box.at, s.a), u), dot(sub(box.at, s.a), n)]
      const deep = Math.abs(dot([cs, sn], n)) * box.w / 2 + Math.abs(dot([-sn, cs], n)) * box.d / 2 + s.half
      const side = Math.abs(dot([cs, sn], u)) * box.w / 2 + Math.abs(dot([-sn, cs], u)) * box.d / 2
      return { n, h, long, gap: Math.abs(h) - deep, on: t > -side + 0.2 && t < long + side - 0.2, k: Math.max(0, Math.min(1, t / long)), backs: Math.abs(dot(back, n)) > 0.9 && dot(back, n) * h < 0 }
    }
    const all = sides.filter((s) => s.level === level).map((s) => ({ s, ...touches(s) })).filter((o) => o.on)
    const held = all.some((o) => o.backs && o.gap < lean && !moved.includes(o.s))
    for (const o of all) if (moved.includes(o.s)) {
      const [p, q] = [sub(o.s.to[0], o.s.a), sub(o.s.to[1], o.s.b)]
      const by = dot([p[0] + (q[0] - p[0]) * o.k, p[1] + (q[1] - p[1]) * o.k], o.n)
      if (Math.abs(by) < 1e-6) continue
      const towards = by * o.h > 0
      if (o.gap < lean && (o.backs || !held)) out.push({ n: o.n, by })
      else if (push && towards && Math.abs(by) > o.gap && o.gap > -0.5) out.push({ n: o.n, by: Math.sign(by) * (Math.abs(by) - Math.max(0, o.gap)) })
    }
    if (!out.length) return null
    // the farthest along each way, for two walls of one corner both pull
    out.sort((x, y) => Math.abs(y.by) - Math.abs(x.by))
    const [one] = out
    const two = out.find((o) => Math.abs(dot(o.n, one.n)) < 0.2)
    return [one.n[0] * one.by + (two ? two.n[0] * two.by : 0), one.n[1] * one.by + (two ? two.n[1] * two.by : 0)]
  }
  const turnOf = ([x, z]: Point): Point => { const [o, p] = [put([0, 0]), put([x, z])]; return [p[0] - o[0], p[1] - o[1]] }
  const own = (p: Point) => fromLot(b, p)
  const levels = new Set(b.levels.map((l) => l.id))
  const flat = (t: Form['things'][number]) => !!t.up || t.size[2] < 0.15 // a rug, or what stands on something
  const went: { box: Box; level: string; by: Point; flat: boolean }[] = []
  const things = f.things.map((t) => {
    if (!moved.length || !levels.has(t.level)) return t
    const box = { at: own(t.at), turn: t.turn - b.turn, w: t.size[0], d: t.size[1] }
    const by = shift(box, t.level)
    if (!by) return t
    went.push({ box, level: t.level, by, flat: flat(t) })
    return { ...t, at: plus(t.at, turnOf(by)) }
  })
  // what was pushed pushes what it would end up in, as far as the room goes
  const boxOf = (t: Form['things'][number]): Box => ({ at: own(t.at), turn: t.turn - b.turn, w: t.size[0], d: t.size[1] })
  for (let n = 0; n < went.length && n < 200; n++) {
    const { box, level, by } = went[n]
    if (went[n].flat) continue
    const there: Box = { ...box, at: plus(box.at, by) }
    f.things.forEach((t, i) => {
      if (things[i] !== t || t.level !== level || flat(t) || far(own(t.at), box.at) < 1e-6) return
      const mine = boxOf(t)
      if (!into(there, mine) || into(box, mine)) return
      let [low, high] = [0, 1]
      for (let k = 0; k < 12; k++) { const m = (low + high) / 2; if (into(there, { ...mine, at: plus(mine.at, by, m) })) low = m; else high = m }
      const goes: Point = [by[0] * high, by[1] * high]
      const room = [...shapes].find(([id, s]) => b.rooms.find((r) => r.id === id)!.level === level && holds(s.was, mine.at))?.[1].now
      if (room && !cornersOf({ ...mine, at: plus(mine.at, goes) }).every((p) => holds(room, p))) return
      went.push({ box: mine, level, by: goes, flat: false })
      things[i] = { ...t, at: plus(t.at, turnOf(goes)) }
    })
  }
  things.forEach((t, i) => {
    // and what stands on something that went
    if (t !== f.things[i] || !levels.has(t.level) || !t.up) return
    const on = went.find((o) => o.level === t.level && over(o.box, own(t.at)))
    if (on) things[i] = { ...t, at: plus(t.at, turnOf(on.by)) }
  })
  // what covers a floor from wall to wall goes on doing so
  things.forEach((t, i) => {
    if (t.size[2] >= 0.15 || !levels.has(t.level) || (t.turn - b.turn) % 90) return
    const at = own(f.things[i].at)
    const home = [...shapes].find(([id, s]) => b.rooms.find((r) => r.id === id)!.level === t.level && holds(s.was, at))?.[1]
    if (!home) return
    const across = (t.turn - b.turn) % 180 ? 1 : 0
    const half = [t.size[across] / 2, t.size[1 - across] / 2]
    const [p, q] = [boxAround(home.was.outline), boxAround(home.now.outline)]
    const [low, high] = [[0, 1].map((k) => at[k] - half[k] - p[k]), [0, 1].map((k) => p[k + 2] - at[k] - half[k])]
    if ([...low, ...high].some((n) => Math.abs(n) > 0.8) || p.every((n, k) => Math.abs(n - q[k]) < 1e-6)) return
    const size = [0, 1].map((k) => round(q[k + 2] - q[k] - low[k] - high[k]))
    if (size.some((n) => n < 1)) return
    const mid: Point = [0, 1].map((k) => (q[k] + low[k] + q[k + 2] - high[k]) / 2) as Point
    things[i] = { ...t, at: put(mid).map(round) as Point, size: [size[across], size[1 - across], t.size[2]] }
  })
  const devices = f.devices.map((d) => {
    if (!moved.length || !levels.has(d.level)) return d
    const at = own(d.at)
    const box = { at, turn: d.turn - b.turn, w: d.size?.[0] ?? 0.2, d: d.size?.[2] ?? 0.2 }
    let by = went.find((o) => o.level === d.level && over(o.box, at))?.by ?? shift(box, d.level, 0.6, d.kind !== 'light')
    if (d.span) {
      const go = (p: Point) => { const s = shift({ at: own(p), turn: 0, w: 0, d: 0 }, d.level); return s ? plus(p, turnOf(s)) : p }
      return { ...d, at: by ? plus(d.at, turnOf(by)) : d.at, span: [...go([d.span[0], d.span[1]]), ...go([d.span[2], d.span[3]]), d.span[4]] as typeof d.span }
    }
    if (!by && d.kind === 'light') {
      // a lamp in the middle of a room stays in the middle of it, and any other where it was between the walls
      const home = [...shapes].find(([id, s]) => b.rooms.find((r) => r.id === id)!.level === d.level && holds(s.was, at))?.[1]
      if (home) {
        const [p, q] = [boxAround(home.was.outline), boxAround(home.now.outline)]
        by = [0, 1].map((k) => q[k] + ((at[k] - p[k]) / (p[k + 2] - p[k])) * (q[k + 2] - q[k]) - at[k]) as Point
      }
    }
    return by && Math.hypot(...by) > 1e-6 ? { ...d, at: plus(d.at, turnOf(by)), ...(d.spots && { spots: d.spots.map((p) => plus(p, turnOf(by))) }) } : d
  })
  // stairs lean on walls as well
  for (const s of next.stairs) {
    const by = shift({ at: middleOf(s), turn: s.turn, w: s.width, d: s.bend ? s.width : s.length }, s.level, 0.5)
    if (by) s.at = plus(s.at, by)
  }
  let went_: Form = { ...f, things, devices }
  // with their boards and rails, which may have been pushed by the same wall
  for (const s of b.stairs) {
    const now = next.stairs.find((o) => o.id === s.id)!
    if (far(now.at, s.at) > 1e-6) { const kept_ = around({ ...f, things: f.things }, b, s, now); went_ = { ...went_, rails: went_.rails.map((r, i) => (kept_.rails[i] !== f.rails[i] ? kept_.rails[i] : r)), things: went_.things.map((t, i) => (kept_.things[i] !== f.things[i] ? kept_.things[i] : t)) } }
  }
  const out = outdoors({ ...went_, buildings: f.buildings.with(bi, next) }, moved.filter((s) => s.outside && far(sub(s.to[0], s.a), sub(s.to[1], s.b)) < ON), put, turnOf)
  // and what a porch or a step carries, or comes up against
  const laid = [...f.decks.map((o, i) => [o.outline, out.decks[i].outline]), ...f.steps.map((o, i) => [o.outline, out.steps[i].outline])].filter(([p, q]) => p.length === 4 && far(p[0], q[0]) > 1e-6)
  if (!laid.length) return out
  const boxed = ([a, c, d, e]: Point[]): Box => ({ at: mean([a, c, d, e]), turn: (Math.atan2(c[1] - a[1], c[0] - a[0]) * 180) / Math.PI, w: far(a, c), d: far(c, d) })
  // everywhere it has been on its way
  const swept = laid.map(([p, q]): Box => {
    const [from, by] = [boxed(p), sub(q[0], p[0])]
    return { at: plus(from.at, [by[0] / 2, by[1] / 2]), turn: from.turn, w: from.w + Math.abs(dot(by, way(p[0], p[1]))), d: from.d + Math.abs(dot(by, way(p[1], p[2]))) }
  })
  const main = b.levels.find((l) => floorOf(b, l.id) === 'main')
  const inHouse = main ? roomsOn(b, main).rooms : []
  return { ...out, things: out.things.map((t, i) => {
    const was = f.things[i]
    if (t.level !== main?.id || inHouse.some(({ cell }) => holds(cell, own(was.at)))) return t
    const box: Box = { at: was.at, turn: t.turn, w: t.size[0], d: t.size[1] }
    const hit = laid[swept.findIndex((o) => into(o, box))]
    return hit ? { ...t, at: plus(was.at, sub(hit[1][0], hit[0][0])) } : t
  }) }
}
const cornersOf = ({ at, turn, w, d }: Box): Point[] => {
  const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)]
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, k]) => [at[0] + (c * i * w - s * k * d) / 2, at[1] + (s * i * w + c * k * d) / 2])
}
/** Whether one thing stands in another, and not only against it. */
export function into(a: Box, b: Box) {
  const [p, q] = [cornersOf(a), cornersOf(b)]
  return [way(p[0], p[1]), way(p[1], p[2]), way(q[0], q[1]), way(q[1], q[2])].every((n) => {
    const [s, t] = [p.map((o) => dot(o, n)), q.map((o) => dot(o, n))]
    return Math.min(Math.max(...s), Math.max(...t)) - Math.max(Math.min(...s), Math.min(...t)) > 0.08
  })
}
function over({ at, turn, w, d }: Box, p: Point) {
  const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)]
  const [x, z] = sub(p, at)
  return Math.abs(x * c + z * s) < w / 2 + 0.1 && Math.abs(z * c - x * s) < d / 2 + 0.1
}
/** Porches, steps, railings, fences and shrubs go with the outer wall they are at. */
function outdoors(f: Form, walls: Side[], put: (p: Point) => Point, turnOf: (p: Point) => Point): Form {
  const all = walls.map((s) => ({ a: put(s.a), b: put(s.b), half: s.half, by: turnOf([(s.to[0][0] + s.to[1][0] - s.a[0] - s.b[0]) / 2, (s.to[0][1] + s.to[1][1] - s.a[1] - s.b[1]) / 2]), outside: s.outside })).map((s) => {
    const u = way(s.a, s.b)
    const n: Point = [-u[1] * s.outside, u[0] * s.outside]
    const k = dot(s.by, n)
    return { ...s, u, n, long: far(s.a, s.b), k, by: [n[0] * k, n[1] * k] as Point }
  }).filter((s) => Math.abs(s.k) > 1e-6)
  if (!all.length) return f
  /** The wall that a spot is at, on its outside. */
  const at = (p: Point, reach = 0.6) => all.find((s) => { const [t, h] = [dot(sub(p, s.a), s.u), dot(sub(p, s.a), s.n)]; return t > -0.3 && t < s.long + 0.3 && h > -0.4 && h < s.half + reach })
  const touching = (q: Point[]) => {
    for (const s of all) {
      const on = q.filter((p) => { const h = dot(sub(p, s.a), s.n); return h > -0.4 && h < s.half + 0.6 }).map((p) => dot(sub(p, s.a), s.u))
      if (on.length > 1 && Math.min(s.long, Math.max(...on)) - Math.max(0, Math.min(...on)) > 0.5) return s
    }
    return undefined
  }
  const near = (p: Point[], q: Point[]) => p.some((o) => within(q, o) || q.some((a, i) => beside(a, q[(i + 1) % q.length], o)[1] < 0.35)) || q.some((o) => p.length > 2 && within(p, o))
  type Part = { q: Point[]; by?: Point }
  const parts = { decks: f.decks.map((o): Part => ({ q: o.outline })), steps: f.steps.map((o): Part => ({ q: o.outline })), posts: f.posts.map((o): Part => ({ q: [o.at] })), rails: f.rails.map((o): Part => ({ q: [o.from, o.to] })) }
  const list = Object.values(parts).flat()
  for (const p of [...parts.decks, ...parts.steps]) p.by = touching(p.q)?.by
  // what is on a deck or at it goes with it
  for (let more = true; more; ) {
    more = false
    for (const p of list) if (!p.by) for (const o of [...parts.decks, ...parts.steps]) if (o.by && near(p.q, o.q)) { p.by = o.by; more = true; break }
  }
  const go = <T,>(items: T[], of: Part[], to: (o: T, by: Point) => T) => items.map((o, i) => (of[i].by ? to(o, of[i].by!) : o))
  const site = f.site
  const fence = (p: Point): Point => { const s = at(p, 0.8); return s ? plus(p, s.by) : p }
  const gates = site.gates.map((g) => { const by = (at(g.from, 0.8) ?? at(g.to, 0.8))?.by; return by ? { ...g, from: plus(g.from, by), to: plus(g.to, by), was: [g.from, g.to], by } : g })
  const along = (p: Point): Point => { for (const g of gates) if ('was' in g && g.was!.some((o) => far(o, p) < 0.3)) return plus(p, g.by!); return fence(p) }
  return {
    ...f,
    decks: go(f.decks, parts.decks, (o, by) => ({ ...o, outline: o.outline.map((p) => plus(p, by)) })),
    steps: go(f.steps, parts.steps, (o, by) => ({ ...o, outline: o.outline.map((p) => plus(p, by)) })),
    posts: go(f.posts, parts.posts, (o, by) => ({ ...o, at: plus(o.at, by) })),
    rails: go(f.rails, parts.rails, (o, by) => ({ ...o, from: plus(o.from, by), to: plus(o.to, by) })),
    site: {
      ...site,
      fences: site.fences.map((l) => (l.some((p) => far(p, along(p)) > 1e-6) ? l.map(along) : l)),
      ...(site.fencing && { fencing: site.fencing.map((o) => { const path = o.path.map(fence); return path.some((p, i) => p !== o.path[i]) ? fenceAlong(o, path) : o }) }),
      gates: gates.map(({ from, to, swing }) => ({ from, to, ...(swing && { swing }) })),
      plants: site.plants.map((o) => {
        const s = at(o.at, o.kind === 'shrub' || o.kind === 'juniper' ? 4 : 0)
        // a tree stays, unless the wall goes through it
        const wall = s ?? all.find((w) => { const [t, h] = [dot(sub(o.at, w.a), w.u), dot(sub(o.at, w.a), w.n)]; return t > -1 && t < w.long + 1 && h > 0 && h < w.k + 1.5 })
        return wall ? { ...o, at: plus(o.at, wall.by) } : o
      }),
    },
  }
}

// ---------- roofs ----------
const quad = (b: Building, r: Roof) => { const q = r.corners!.map((c) => b.corners[c]); const m = mean(q); return q.toSorted((p, o) => Math.atan2(p[1] - m[1], p[0] - m[0]) - Math.atan2(o[1] - m[1], o[0] - m[0])) }
const square = (q: Point[]) => q.every((p, i) => Math.abs(dot(way(p, q[(i + 1) % 4]), way(q[(i + 1) % 4], q[(i + 2) % 4]))) < 0.02)
/** How much of a roof is over nothing, and how much over the next level. */
function hangs(b: Building, r: Roof) {
  const [q, own] = [quad(b, r), linesOn(b, r.level)]
  const next = b.levels[b.levels.findIndex((l) => l.id === r.level) + 1]
  const above = next ? cells(linesOn(b, next.id)).cells : []
  const [here, sum] = [cells(own).cells, { out: 0, up: 0 }]
  for (const c of cells([...own, ...(next ? linesOn(b, next.id) : []), ...q.map((p, i): Line => [p, q[(i + 1) % q.length]])]).cells) {
    const p = spotIn(c)
    if (!within(q, p)) continue
    const size = areaOf(c.outline) - c.holes.reduce((s, h) => s + Math.abs(areaOf(h)), 0)
    if (!inRooms(here, p)) sum.out += size
    if (inRooms(above, p)) sum.up += size
  }
  return sum
}
/** Lets the roofs follow the walls. One over four corners stays that for as long as it fits; then it finds its way over whatever is there. */
function roofs(was: Building, b: Building) {
  if (was.walls.length + b.walls.length === 0) return
  const bare = !was.walls.length
  for (const level of b.levels) {
    const mine = b.roofs.filter((r) => r.level === level.id && r.kind !== 'faces' && r.name !== 'shed')
    for (const r of mine) if (r.corners) {
      const old = was.roofs.find((o) => o.id === r.id)
      if (!old && r.corners.every((c) => b.corners[c])) continue // somebody just put it there
      if (!old?.corners || r.corners.some((c) => !b.corners[c])) { delete r.corners; continue }
      const [then, now] = [hangs(was, old), hangs(b, r)]
      if (now.out > then.out + 1 || now.up > then.up + 1 || (square(quad(was, old)) && !square(quad(b, r)))) delete r.corners
    }
    if (mine.some((r) => !r.corners)) continue
    const before = was.levels.find((l) => l.id === level.id)
    const [open, had] = [uncovered(b, level) ?? [], (before && uncovered(was, before)) ?? []]
    const more = open.filter((o) => { const p = spotIn({ outline: o.outline, holes: [] }); return !had.some((h) => within(h.outline, p)) })
    if (!more.length || (!bare && !was.roofs.some((r) => r.name !== 'shed'))) continue
    // one roof over a house stays one roof over the house
    if (mine.length === 1 && !b.roofs.some((r) => r.level === level.id && r.kind === 'faces' && r.name !== 'shed')) delete mine[0].corners
    else {
      const like = b.roofs.filter((r) => r.kind !== 'faces' && r.name !== 'shed')[0]
      b.roofs.push({ id: fresh(b, 'roof'), level: level.id, kind: (like?.kind as 'hip') ?? 'gable', pitch: like?.pitch ?? 5, eave: like?.eave ?? 1.3 })
    }
  }
  const laid = roofed(b)
  attached(was, b, laid)
  if ([...laid.values()].some((l) => l.failed)) {
    const before = roofed(was)
    for (const r of b.roofs) if (laid.get(r.id)?.failed) {
      const old = before.get(r.id)
      const last = old && (old.failed ? old.roof.last : old.faces)
      if (last) r.last = last
    }
  }
  for (const r of b.roofs) if (r.last && !laid.get(r.id)?.failed) delete r.last
}
/** What stands on a roof goes with the walls under it, and keeps its distance to the nearer ones. */
function attached(was: Building, b: Building, laid: ReturnType<typeof roofed>) {
  const old = was.roofs.some((r) => r.on?.length) ? roofed(was) : null
  if (!old) return
  for (const r of b.roofs) {
    const [before, now] = [old.get(r.id)?.rings, laid.get(r.id)?.rings]
    if (!r.on?.length || !before || before.length !== now?.length) continue
    let went = false
    const on = r.on.map((o) => {
      const i = before.findIndex((q) => within(q, o.at))
      if (i < 0 || !was.roofs.some((e) => e.on?.some((u) => u.id === o.id && u.at === o.at))) return o
      const [p, q] = [boxAround(before[i]), boxAround(now[i])]
      const by = [0, 1].map((k) => (o.at[k] - p[k] < p[k + 2] - o.at[k] ? q[k] - p[k] : q[k + 2] - p[k + 2])) as Point
      if (Math.hypot(...by) < 1e-6) return o
      went = true
      return { ...o, at: plus(o.at, by) }
    })
    if (!went) continue
    r.on = on
    laid.set(r.id, roofed(b).get(r.id)!)
  }
}
/** The part of a house over a spot, as one roof can be over it: as far as the house stays equally wide. Null: all of it is one part already. */
function partAt(b: Building, level: Level, p: Point): Point[] | null {
  const ring = rest(b, level).find((q) => within(q, p))
  // with a slanted wall there is no telling where one part ends
  if (!ring || ring.some((q, i) => { const o = ring[(i + 1) % ring.length]; return Math.min(Math.abs(o[0] - q[0]), Math.abs(o[1] - q[1])) > 0.02 })) return null
  const all = [0, 1].map((k) => [...new Set(ring.map((q) => round(q[k])))].sort((x, y) => x - y))
  /** From where to where the house goes across, at some place along it. */
  const across = (k: number, at: number) => {
    const stops = ring.flatMap((q, i) => { const o = ring[(i + 1) % ring.length]; return q[k] > at !== o[k] > at ? [q[1 - k] + ((o[1 - k] - q[1 - k]) * (at - q[k])) / (o[k] - q[k])] : [] }).sort((x, y) => x - y)
    for (let i = 1; i < stops.length; i += 2) if (p[1 - k] >= stops[i - 1] && p[1 - k] <= stops[i]) return [stops[i - 1], stops[i]]
    return null
  }
  const found = [0, 1].flatMap((k): Point[][] => {
    const i = all[k].findLastIndex((n) => n <= p[k])
    const size = i < 0 || i === all[k].length - 1 ? null : across(k, (all[k][i] + all[k][i + 1]) / 2)
    if (!size) return []
    const same = (j: number) => { const o = across(k, (all[k][j] + all[k][j + 1]) / 2); return !!o && Math.abs(o[0] - size[0]) < ON && Math.abs(o[1] - size[1]) < ON }
    let [from, to] = [i, i + 1]
    while (from > 0 && same(from - 1)) from--
    while (to < all[k].length - 1 && same(to)) to++
    const at = (u: number, v: number): Point => (k ? [v, u] : [u, v])
    const [a, c] = [all[k][from], all[k][to]]
    const q = [at(a, size[0]), at(c, size[0]), at(c, size[1]), at(a, size[1])]
    // a side that isn't square to the house can't end a part of it
    return q.every((o, j) => within(ring, plus(o, sub(q[(j + 2) % 4], o), 0.01))) ? [q] : []
  })
  const size = (q: Point[]) => Math.abs(areaOf(q))
  /** Nothing is left beside it that would be too narrow for a roof. */
  const fits = (q: Point[]) => size(q) > 9 && size(q) < size(ring) - 1 && cells([...ring, ...q].map((o, i): Line => (i < ring.length ? [o, ring[(i + 1) % ring.length]] : [o, q[(i - ring.length + 1) % 4]]))).cells.every((c) => { const [x0, z0, x1, z1] = boxAround(c.outline); return Math.min(x1 - x0, z1 - z0) > 3 })
  const [least] = found.filter(fits).sort((x, y) => size(x) - size(y))
  if (least) return least
  // a house of one piece is divided by its rooms
  const room = roomsOn(b, level).rooms.find((r) => within(r.cell.outline, p))
  if (!room) return null
  const [x0, z0, x1, z1] = boxAround(room.cell.outline)
  const own: Point[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
  return Math.abs(size(own) - size(room.cell.outline)) < 0.5 && fits(own) && own.every((o, j) => within(ring, plus(o, sub(own[(j + 2) % 4], o), 0.01))) ? own : null
}
/** Whether a part of the house could have a roof of its own there. */
export const canPart = (b: Building, level: string, p: Point) => { const l = b.levels.find((o) => o.id === level); return !!l && !!partAt(b, l, p) }
function like(r: Roof, to: RoofLike) {
  for (const k of ['kind', 'pitch', 'eave'] as const) if (to[k] !== undefined) Object.assign(r, { [k]: to[k] })
  for (const k of ['ridge', 'falls', 'up', 'gutters', 'color', 'made'] as const) if (to[k] !== undefined) { if (to[k] === null || to[k] === false) delete r[k]; else Object.assign(r, { [k]: to[k] }) }
  if (r.kind !== 'flat' && r.kind !== 'none' && !r.pitch) r.pitch = 5
  r.eave ??= 1.3
}
/** From now on the roofs of a level are laid together. */
const joined = (b: Building, level: string) => { for (const r of b.roofs) if (r.level === level && r.kind !== 'faces' && r.name !== 'shed') r.meets = true }
const kept = (o: Pick<OnRoof, 'kind' | 'width' | 'high'>) => { const m = ROOM_ON[o.kind]; return { width: round(Math.min(m.width[1], Math.max(m.width[0], o.width))), high: round(Math.min(m.high[1], Math.max(m.high[0], o.high))) } }

/** Whether another wall ends in the middle of an opening. */
function struck(b: Building, id: string): boolean {
  const o = b.openings.find((e) => e.id === id)
  const w = o && b.walls.find((e) => e.id === o.wall)
  if (!o || !w) return false
  const m = marks(b, w.path)
  return w.path.some((c, i) => Math.abs(m[i] - o.at) < o.width / 2 - 0.05 && b.walls.some((e) => e !== w && e.level === w.level && e.path.includes(c)))
}
/** The spot closest to this one where a wall can be divided without cutting through a door or a window. */
export function whereToSplit(b: Building, w: Wall, from: number): number {
  const o = b.openings.find((e) => e.wall === w.id && Math.abs(e.at - from) < e.width / 2)
  return o ? round(o.at + (from < o.at ? -o.width / 2 : o.width / 2)) : from
}
/** The walks of a home: those that were drawn, or the ones it has by itself, which are there to be changed as well. */
export function walksIn(f: Form): Walk[] {
  if (f.site.walks) return [...f.site.walks]
  const { plan } = form(f)
  return wantsWalks(plan) ? usualWalks(plan, pretended(plan)) : []
}
/** A door that had stones to it keeps them if a wall was pushed, even if by now it is too far for a home to get some by itself. */
export function keepsWalks(before: Form, f: Form): Form {
  if (before.site.walks || f.site.walks || before === f) return f
  const [was, now] = [walksIn(before), walksIn(f)]
  const doorOf = (w: Walk) => (typeof w.from === 'object' && 'door' in w.from ? w.from.door : '')
  const gone = new Set(was.map(doorOf).filter((d) => d && !now.some((w) => doorOf(w) === d)))
  if (!gone.size || !now.length) return f
  const { plan } = form(f)
  const more = usualWalks(plan, pretended(plan), 110).filter((w) => gone.has(doorOf(w)))
  return more.length ? { ...f, site: { ...f.site, walks: [...now, ...more].map((w, i) => ({ ...w, id: `walk ${i + 1}` })) } } : f
}
/** Walks go with the doors and gates they hang on. What was there before is what counts, however often this is asked on the way. */
function hang(before: Form, f: Form): Walk[] | undefined {
  const walks = before.site.walks
  if (!walks?.some((w) => typeof w.from === 'object' || typeof w.to === 'object')) return walks
  const [was, now] = [exits(form(before).plan), exits(form(f).plan)]
  const names = new Set(f.buildings.flatMap((b) => b.openings.flatMap((o) => (o.doors ?? []).map((d) => d.name))))
  return walks.map((walk) => {
    let w = walk
    for (const end of ['from', 'to'] as const) {
      const h = walk[end]
      if (typeof h !== 'object') continue
      if ('gate' in h) {
        const [p, q] = [before, f].map((o) => o.site.gates[h.gate])
        if (p && q) w = moved(w, end, sub(mean([q.from, q.to]), mean([p.from, p.to])))
        continue
      }
      if (!names.has(h.door)) { w = { ...w }; delete w[end]; continue }
      const [p, q] = [was, now].map((all) => all.find((e) => e.name === h.door))
      if (p && q) w = moved(w, end, sub(q.at, p.at), [p.out, q.out])
    }
    return w
  })
}
/** After every operation: the roofs, and the outline of the house if it was known better than from its walls. */
function done(before: Form, f: Form, bi: number): Form {
  const [was, now] = [before.buildings[bi], copyOf(f.buildings[bi])]
  prune(now)
  // a door or a window makes room for a wall that came there
  for (const o of now.openings) if (struck(now, o.id) && !struck(was, o.id)) o.at = roomFor(now, now.walls.find((w) => w.id === o.wall)!, o.at, o.width, o.id) ?? o.at
  roofs(was, now)
  prune(now)
  const outer = (b: Building, floor = 'main') => { const l = b.levels.find((o) => floorOf(b, o.id) === floor); return l ? cells(linesOn(b, l.id)).around.flat().map((p) => p.map((n) => n.toFixed(2)).join()).sort().join(' ') : '' }
  const { house, ...site } = f.site
  const dug = outer(was, 'base') !== outer(now, 'base') ? pitless(f) : f
  const next = { ...dug, buildings: f.buildings.with(bi, now), ...(house && outer(was) !== outer(now) && { site }) }
  const walks = hang(before, next)
  return walks ? { ...next, site: { ...next.site, walks } } : next
}

/** What happens to a building when a wall is pushed: its corners in twos where a step comes in, and where all of them go. */
function pushed(was: Building, level: string, at: Piece, by: Point, single: boolean, only: boolean): { b: Building; moves: Moves; links: { level: string; from: string; to: string; like: Wall }[]; by: number; n: Point } | null {
  const b = copyOf(was)
  const all = edgesOn(b, level)
  const first = all.find((e) => e.of === at.wall && e.i === at.i)
  if (!first) return null
  const [p0, u] = [b.corners[first.a], way(b.corners[first.a], b.corners[first.b])]
  const n: Point = [-u[1], u[0]]
  const want = dot(by, n)
  const [t, h] = [(c: string) => dot(sub(b.corners[c], p0), u), (c: string) => dot(sub(b.corners[c], p0), n)]
  // the same wall on the other floors
  const runs = [{ level, ...runOf(b, level, at, only) }]
  const [t0, t1] = [t(runs[0].corners[0]), t(runs[0].corners.at(-1)!)]
  if (!single && runs[0].edges.some((e) => outsideOf(b, cells(linesOn(b, level)).cells, e))) for (const l of b.levels) if (l.id !== level) {
    const there = cells(linesOn(b, l.id)).cells
    const found = edgesOn(b, l.id).find((e) => !e.open && Math.abs(h(e.a)) < ON && Math.abs(h(e.b)) < ON && Math.min(t1, Math.max(t(e.a), t(e.b))) - Math.max(t0, Math.min(t(e.a), t(e.b))) > 0.5 && outsideOf(b, there, e))
    if (!found) continue
    // where this one ends in the middle of the other, that one is divided as well
    const stops = new Set<string>()
    for (const c of [runs[0].corners[0], runs[0].corners.at(-1)!]) {
      if (!all.some((e) => !runs[0].edges.includes(e) && (e.a === c || e.b === c) && Math.abs(cross(way(b.corners[e.a], b.corners[e.b]), u)) < 0.01)) continue
      if (edgesOn(b, l.id).some((e) => beside(b.corners[e.a], b.corners[e.b], b.corners[c])[1] < ON)) stops.add(cornerAt(b, l.id, b.corners[c]))
    }
    const piece = edgesOn(b, l.id).find((e) => !e.open && Math.abs(h(e.a)) < ON && Math.abs(h(e.b)) < ON && Math.min(t1, Math.max(t(e.a), t(e.b))) - Math.max(t0, Math.min(t(e.a), t(e.b))) > 0.5)
    if (piece) runs.push({ level: l.id, ...runOf(b, l.id, { wall: piece.of, i: piece.i }, false, stops) })
  }
  // how far it can go before it runs into the next one
  let most = Math.abs(want)
  const slides = new Map<string, Point>()
  for (const r of runs) {
    const [from, to] = [t(r.corners[0]), t(r.corners.at(-1)!)].sort((x, y) => x - y)
    const edges = edgesOn(b, r.level)
    for (const c of new Set(edges.flatMap((e) => [e.a, e.b]))) if (!r.corners.includes(c) && h(c) * want > 0 && Math.abs(h(c)) > ON && t(c) > from - ON && t(c) < to + ON) most = Math.min(most, Math.max(0, Math.abs(h(c)) - LEAST))
    for (const c of r.corners) {
      // whatever is attached keeps its angle: the corner goes along it
      const others = edges.filter((e) => !r.edges.some((o) => o.of === e.of && o.i === e.i) && (e.a === c || e.b === c)).map((e) => { const [p, q] = [b.corners[c], b.corners[e.a === c ? e.b : e.a]]; return { v: way(p, q), long: far(p, q) } }).filter((o) => Math.abs(dot(o.v, n)) > 0.17)
      const best = others.sort((x, y) => Math.abs(dot(y.v, n)) - Math.abs(dot(x.v, n)))[0]
      if (!best || others.some((o) => Math.abs(cross(o.v, best.v)) > 0.02)) continue
      const k = 1 / dot(best.v, n)
      slides.set(c, [best.v[0] * k, best.v[1] * k])
      for (const o of others) if (dot(o.v, n) * want > 0) most = Math.min(most, Math.max(0, (o.long - LEAST) * Math.abs(dot(o.v, n))))
    }
  }
  const go = Math.sign(want) * most
  const [moves, links]: [Moves, { level: string; from: string; to: string; like: Wall }[]] = [new Map(), []]
  for (const r of runs) for (const c of new Set(r.corners)) {
    let id = c
    const end = c === r.corners[0] || c === r.corners.at(-1)
    const own = r.edges.filter((e) => e.a === c || e.b === c)
    const rest = edgesOn(b, r.level).filter((e) => (e.a === c || e.b === c) && !r.edges.some((o) => (o.a === e.a && o.b === e.b)))
    if (end && rest.some((e) => Math.abs(cross(way(b.corners[e.a], b.corners[e.b]), u)) < 0.01)) {
      // the rest of it stays, and a step comes in between
      if (Math.abs(go) < ON) continue
      id = freshId(Object.keys(b.corners), r.level)
      b.corners[id] = b.corners[c]
      const mine = edgesOn(b, r.level).find((e) => own.some((o) => o.a === e.a && o.b === e.b))!
      const w = wallOf(b, mine.of)! as Wall
      const like = { ...w }
      const k = mine.a === c ? mine.i : mine.i + 1
      const second = cut(b, w.id, k)
      const part = second !== w.id && mine.a === c ? (wallOf(b, second)! as Wall) : w
      if (part.path[0] === c && mine.a === c) part.path[0] = id
      else part.path[part.path.length - 1] = id
      for (const e of own) { if (e.a === c) e.a = id; if (e.b === c) e.b = id }
      links.push({ level: r.level, from: c, to: id, like })
      moves.set(id, plus(b.corners[c], n, go))
      continue
    }
    moves.set(id, plus(b.corners[c], slides.get(c) ?? n, go))
  }
  // corners that only a roof goes to
  const used = new Set([...b.walls, ...b.lines].flatMap((w) => w.path))
  for (const [c, p] of Object.entries(b.corners)) if (!used.has(c)) {
    const same = [...moves].find(([k]) => far(b.corners[k], p) < ON)
    if (same) moves.set(c, same[1])
    else if (Math.abs(h(c)) < ON && t(c) > Math.min(t0, t1) - ON && t(c) < Math.max(t0, t1) + ON) moves.set(c, plus(p, n, go))
  }
  // and one that a roof shares with a wall that is divided now goes with the part that moves
  for (const l of links) for (const r of b.roofs) {
    if (!r.corners?.includes(l.from) || r.corners.filter((c) => moves.has(c)).length < 1) continue
    r.corners = r.corners.map((c) => (c === l.from ? l.to : c)) as typeof r.corners
  }
  return { b, moves, links, by: go, n }
}
function moveWall(f: Form, bi: number, level: string, at: Piece, by: Point, single = false, only = false): Form {
  const was = f.buildings[bi]
  const p = pushed(was, level, at, by, single, only)
  if (!p || !p.moves.size || Math.abs(p.by) < 1e-6) return f
  const out = follow(f, bi, p.b, p.moves)
  const b = copyOf(out.buildings[bi])
  for (const l of p.links) draw(b, l.level, b.corners[l.from], b.corners[l.to], { thick: l.like.thick, high: l.like.high })
  for (const l of b.levels) for (const c of p.moves.keys()) if (edgesOn(b, l.id).some((e) => e.a === c || e.b === c)) hook(b, l.id, c)
  for (const l of b.levels) join(b, l.id)
  // a step that is gone again leaves a wall as straight as it was
  for (const l of p.links) mend(b, l.level, l.from)
  return { ...out, buildings: out.buildings.with(bi, b) }
}

/** A wall that turns with one of its ends stays straight: whatever joins it in between slides along to where the wall is then, on every floor that goes along. */
function swing(b: Building, level: string, corner: string, e: Edge, to: Point, moves: Moves) {
  const run = runOf(b, level, { wall: e.of, i: e.i }).corners
  const k = run.indexOf(corner)
  const end = e.a === run[k + 1] || e.b === run[k + 1] ? run.at(-1)! : run[0]
  const [p, q] = [b.corners[corner], b.corners[end]]
  if (end === corner || moves.has(end) || far(to, q) < ON) return
  const now = way(to, q)
  for (const l of b.levels) {
    const edges = edgesOn(b, l.id)
    const there = [...new Set(edges.flatMap((o) => [o.a, o.b]))]
    if (l.id !== level && !there.some((c) => moves.has(c) && far(b.corners[c], p) < ON)) continue
    for (const c of l.id === level ? run : there) {
      const [t, off] = beside(p, q, b.corners[c])
      if (moves.has(c) || off > ON || t * far(p, q) < ON || (1 - t) * far(p, q) < ON) continue
      const v = edges.filter((o) => o.a === c || o.b === c).map((o) => way(b.corners[o.a], b.corners[o.b])).find((o) => Math.abs(cross(o, way(p, q))) > 0.2 && Math.abs(cross(o, now)) > 0.2)
      const along = v ? cross(sub(b.corners[c], to), v) / cross(now, v) : -1
      const share = along > LEAST && along < far(to, q) - LEAST ? along : t * far(to, q)
      moves.set(c, plus(to, now, share))
    }
  }
}

/** The ways that walls leave a corner, on its level. */
const waysFrom = (b: Building, level: string, c: string) => edgesOn(b, level).filter((e) => e.a === c || e.b === c).map((e) => ({ e, v: way(b.corners[c], b.corners[e.a === c ? e.b : e.a]) }))
const levelOf = (b: Building, corner: string) => [...b.walls, ...b.lines].find((w) => w.path.includes(corner))?.level

/** Does it. The form that comes back is the same one if there was nothing to do. */
export function apply(f: Form, op: Op): Form {
  const bi = f.buildings.findIndex((b) => b.id === op.of)
  const was = f.buildings[bi]
  if (!was) return f
  const b = copyOf(was)
  const finish = (level?: string, more: Parameters<typeof rerooms>[3] = {}, base = f) => {
    if (level) rerooms(was, b, level, more)
    return done(f, { ...base, buildings: f.buildings.with(bi, b) }, bi)
  }
  const fenced = (all: Fence[]): Form => { const { fencing: _, ...site } = f.site; return { ...f, site: { ...site, ...(all.length && { fencing: all }) } } }
  const planted = (plants: Plant[]): Form => ({ ...f, site: { ...f.site, plants } })
  switch (op.do) {
    case 'add_wall':
      op.path.slice(1).forEach((q, i) => draw(b, op.level, op.path[i], q, { thick: op.like?.thick, high: op.like?.high }))
      return firstDoor(f, finish(op.level, { finish: op.finish }), bi)
    case 'add_room':
      op.corners.forEach((p, i) => draw(b, op.level, p, op.corners[(i + 1) % op.corners.length], { thick: op.like?.thick, high: op.like?.high }))
      return firstDoor(f, finish(op.level, { finish: op.finish, name: op.name }), bi)
    case 'move_wall': {
      const level = wallOf(b, op.at.wall)?.level
      const out = level ? moveWall(f, bi, level, op.at, op.by, op.single, op.alone) : f
      return out === f ? f : done(f, out, bi)
    }
    case 'move_corner': {
      const level = levelOf(b, op.corner)
      const p = b.corners[op.corner]
      if (!level || !p || far(p, op.to) < 1e-6) return f
      const ways = waysFrom(b, level, op.corner)
      const lines = ways.filter((o, i) => !ways.slice(0, i).some((s) => Math.abs(cross(s.v, o.v)) < 0.01))
      if (!op.free && lines.length === 2 && Math.abs(dot(lines[0].v, lines[1].v)) < 0.02) {
        // both walls go, each its own way, and the corner stays square
        let out = f
        for (const { e, v } of lines) {
          const n: Point = [-v[1], v[0]]
          const now = out.buildings[bi]
          const at = edgesOn(now, level).find((o) => (o.a === e.a && o.b === e.b)) ?? edgesOn(now, level).find((o) => (o.a === op.corner || o.b === op.corner) && Math.abs(cross(way(now.corners[o.a], now.corners[o.b]), v)) < 0.01)
          const k = dot(sub(op.to, p), n)
          if (at && Math.abs(k) > 1e-6) out = moveWall(out, bi, level, { wall: at.of, i: at.i }, [n[0] * k, n[1] * k], op.single)
        }
        return out === f ? f : done(f, out, bi)
      }
      const moves: Moves = new Map([[op.corner, op.to]])
      const outer = ways.some(({ e }) => outsideOf(b, cells(linesOn(b, level)).cells, e))
      if (outer && !op.single) for (const [c, q] of Object.entries(b.corners)) if (far(p, q) < ON) moves.set(c, op.to)
      for (const { e } of ways) swing(b, level, op.corner, e, op.to, moves)
      const out = follow(f, bi, b, moves)
      const next = copyOf(out.buildings[bi])
      for (const c of moves.keys()) { const l = levelOf(next, c); if (l) hook(next, l, c) }
      for (const l of next.levels) join(next, l.id)
      return done(f, { ...out, buildings: out.buildings.with(bi, next) }, bi)
    }
    case 'move_room': {
      const room = b.rooms.find((r) => r.id === op.room)
      const level = b.levels.find((l) => l.id === room?.level)
      if (!room || !level || Math.hypot(...op.by) < 1e-6) return f
      return moveRoom(f, bi, level, room, op.by)
    }
    case 'split_wall': {
      const w = wallOf(b, op.at.wall)
      if (!w) return f
      cornerAt(b, w.level, onWall(b, w, b.walls.includes(w as Wall) ? whereToSplit(b, w as Wall, op.from) : op.from).at)
      return finish()
    }
    case 'set_wall': {
      if (!wallOf(b, op.at.wall)) return f
      const w = alone(b, op.at)
      if (op.to.thick !== undefined) w.thick = op.to.thick
      if (op.to.high !== undefined) { if (op.to.high) w.high = op.to.high; else delete w.high }
      if (op.to.open === true && b.walls.includes(w)) {
        b.walls = b.walls.filter((o) => o !== w)
        b.openings = b.openings.filter((o) => o.wall !== w.id)
        b.lines.push({ id: w.id, level: w.level, path: w.path })
      } else if (op.to.open === false && b.lines.some((o) => o.id === w.id)) {
        b.lines = b.lines.filter((o) => o.id !== w.id)
        b.walls.push({ id: w.id, level: w.level, path: w.path, thick: op.to.thick ?? THICK })
      }
      return finish()
    }
    case 'remove_wall': {
      if (!wallOf(b, op.at.wall)) return f
      const w = alone(b, op.at)
      b.walls = b.walls.filter((o) => o !== w)
      b.lines = b.lines.filter((o) => o.id !== w.id)
      b.openings = b.openings.filter((o) => o.wall !== w.id)
      for (const c of w.path) mend(b, w.level, c)
      return finish(w.level)
    }
    case 'add_opening': {
      const like = HOLES[op.hole]
      const w = b.walls.find((o) => o.id === op.wall)
      const at = w && roomFor(b, w, op.from, like.width)
      if (!w || at === null || at === undefined) return f
      const made: Opening = { id: fresh(b, 'opening'), wall: w.id, at, width: like.width, kind: like.kind, ...(like.sill !== undefined && { sill: like.sill }), ...leaves(f, b, w, at, op.hole) }
      const kind = porchFor(b, made)
      b.openings.push(kind ? { ...made, porch: { kind } } : made)
      return finish()
    }
    case 'move_opening': {
      const o = b.openings.find((e) => e.id === op.opening)
      const w = b.walls.find((e) => e.id === op.wall)
      const at = o && w && roomFor(b, w, op.from, o.width, o.id)
      if (!o || !w || at === null || at === undefined || (o.wall === w.id && Math.abs(o.at - at) < 1e-6)) return f
      Object.assign(o, { wall: w.id, at })
      return finish()
    }
    case 'set_opening': {
      const o = b.openings.find((e) => e.id === op.opening)
      const w = o && b.walls.find((e) => e.id === o.wall)
      if (!o || !w) return f
      const { hole, hinge, swing, jammed, ...sizes } = op.to
      if (hole) {
        const like = HOLES[hole]
        const names = o.doors
        for (const k of ['sill', 'head', 'doors', 'shape'] as const) delete o[k]
        Object.assign(o, { kind: like.kind, ...(like.sill !== undefined && { sill: like.sill }), ...leaves(f, b, w, o.at, hole) })
        // what is a door before and after is still the same door to whatever is connected with it
        if (names && o.doors) o.doors = o.doors.map((d, i) => ({ ...d, name: names[i]?.name ?? d.name }))
        if (!opensOut(o)) delete o.porch
        if (sizes.width === undefined && (hole === 'double' || like.width > o.width)) sizes.width = like.width
      }
      if (sizes.width !== undefined) {
        const at = roomFor(b, w, o.at, sizes.width, o.id)
        if (at !== null) Object.assign(o, { at, width: sizes.width })
      }
      if (sizes.sill !== undefined) o.sill = sizes.sill
      if (sizes.head !== undefined) o.head = sizes.head
      if (o.shape && (sizes.width ?? sizes.sill ?? sizes.head) !== undefined) delete o.shape
      if (jammed !== undefined) o.doors = o.doors?.map(({ jammed: _, ...d }) => ({ ...d, ...(jammed && { jammed }) }))
      if (hinge) o.doors = o.doors?.map((d) => ({ ...d, hinge: d.hinge === 'start' ? 'end' : 'start' }))
      if (swing) o.doors = o.doors?.map((d) => ({ ...d, swing: d.swing === 'left' ? 'right' : 'left', ...(d.off && { off: -d.off }) }))
      return finish()
    }
    case 'set_porch': {
      const o = b.openings.find((e) => e.id === op.opening)
      if (!o || (op.to && !facing(b, o))) return f
      if (!op.to) { if (!o.porch) return f; delete o.porch } else {
        // another kind begins with its own size
        const next = Object.fromEntries(Object.entries({ ...(op.to.kind && op.to.kind !== o.porch?.kind ? { down: o.porch?.down } : o.porch), ...op.to }).filter(([, v]) => v !== null && v !== undefined)) as Porch
        if (!next.kind) return f
        if (next.width !== undefined) next.width = Math.max(o.width, Math.min(WIDEST, next.width))
        if (next.depth !== undefined) next.depth = Math.max(DEEPEST[0], Math.min(DEEPEST[1], next.depth))
        o.porch = next
      }
      return finish()
    }
    case 'set_trim': b.trim = Object.fromEntries(Object.entries({ ...b.trim, ...op.to }).filter(([, v]) => v !== undefined)); return finish()
    case 'remove_opening':
      b.openings = b.openings.filter((o) => o.id !== op.opening)
      return b.openings.length === was.openings.length ? f : finish()
    case 'set_room': {
      const r = b.rooms.find((o) => o.id === op.room)
      if (!r) return f
      const { name, finish: floor, paint, height } = op.to
      if (name !== undefined) r.name = name
      if (floor !== undefined) r.finish = floor
      if (paint !== undefined) { if (paint) r.paint = paint; else { delete r.paint; delete r.foot } }
      if (op.to.floor !== undefined) { if (op.to.floor) r.floor = op.to.floor; else delete r.floor }
      if (height !== undefined) { if (height) r.height = height; else delete r.height }
      const old = f.buildings[bi].rooms.find((o) => o.id === op.room)?.name
      const at = name && name !== old && roomsOn(b, b.levels.find((l) => l.id === r.level)!).rooms.find((o) => o.room.id === r.id)?.cell
      // its lamps are in the room of that name as well, and its door is called after it
      return at ? { ...finish(), devices: f.devices.map((d) => (d.level === r.level && d.room === old && holds(at, fromLot(b, d.at)) ? { ...d, room: name } : d)) } : finish()
    }
    case 'remove_room': {
      // its own walls go, and those that it shares stay with the neighbors
      const level = b.levels.find((l) => l.id === b.rooms.find((r) => r.id === op.room)?.level)
      const mine = level && roomsOn(b, level).rooms.find((r) => r.room.id === op.room)
      if (!level || !mine) { b.rooms = b.rooms.filter((r) => r.id !== op.room); return b.rooms.length === was.rooms.length ? f : finish() }
      const others = cells(linesOn(b, level.id)).cells.filter((c) => !holds(c, mine.room.at))
      const goes = ringEdges(b, level.id, mine.cell.outline).filter((e) => { const [p, q] = [b.corners[e.a], b.corners[e.b]]; const [m, u] = [mean([p, q]), way(p, q)]; return !inRooms(others, [m[0] - u[1] * 0.3, m[1] + u[0] * 0.3]) && !inRooms(others, [m[0] + u[1] * 0.3, m[1] - u[0] * 0.3]) })
      const ends = new Set<string>()
      for (const e of goes) {
        const at = edgesOn(b, level.id).find((o) => o.a === e.a && o.b === e.b)!
        const w = alone(b, { wall: at.of, i: at.i })
        b.walls = b.walls.filter((o) => o !== w)
        b.lines = b.lines.filter((o) => o.id !== w.id)
        b.openings = b.openings.filter((o) => o.wall !== w.id)
        ends.add(e.a).add(e.b)
      }
      b.rooms = b.rooms.filter((r) => r.id !== op.room)
      for (const c of ends) mend(b, level.id, c)
      return finish()
    }
    case 'add_walk':
    case 'set_walk':
    case 'remove_walk': {
      const walks = walksIn(f)
      if (op.do === 'add_walk') walks.push({ id: freshId(walks.map((w) => w.id), 'walk'), ...op.walk })
      else {
        const i = walks.findIndex((w) => w.id === op.walk)
        if (i < 0) return f
        if (op.do === 'remove_walk') walks.splice(i, 1)
        else walks[i] = Object.fromEntries(Object.entries({ ...walks[i], ...op.to }).filter(([, v]) => v !== undefined)) as Walk
      }
      const next = { ...f, site: { ...f.site, walks } }
      return op.do === 'remove_walk' ? next : clearedWays(next)
    }
    case 'usual_walks': {
      const { walks, ...site } = f.site
      return walks ? { ...f, site } : f
    }
    case 'add_fence': {
      const all = f.site.fencing ?? []
      if (op.fence.path.length < 2) return f
      return fenced([...all, opened(f, fenceAlong({ ...op.fence, id: freshId(all.map((o) => o.id), 'fence') }, op.fence.path))])
    }
    case 'set_fence':
    case 'remove_fence':
    case 'add_gate':
    case 'set_gate':
    case 'remove_gate': {
      const all = f.site.fencing ?? []
      const i = all.findIndex((o) => o.id === op.fence)
      const old = all[i]
      if (!old) return f
      if (op.do === 'remove_fence') return fenced(all.toSpliced(i, 1))
      if (op.do === 'set_fence') {
        const { path, ...to } = op.to
        const next = Object.fromEntries(Object.entries({ ...old, ...to }).filter(([, v]) => v !== undefined && v !== null)) as Fence
        return fenced(all.with(i, path && path.length > 1 ? opened(unfenced(f), fenceAlong(next, path)) : next))
      }
      const gates = old.gates ?? []
      const hung = (list: FenceGate[]) => { const { gates: _, ...o } = old; return fenced(all.with(i, { ...o, ...(list.length && { gates: list.toSorted((a, c) => a.at - c.at) }) })) }
      if (op.do === 'add_gate') {
        const width = op.width ?? (op.gap ? 10 : 3.5)
        const at = gateRoom(old, op.at, width)
        return at === null ? f : hung([...gates, { id: freshId(gates.map((g) => g.id), 'gate'), at, width, ...(op.gap ? { gap: true } : { swing: opensIn(f, old.path, at) }) }])
      }
      const gate = gates.find((g) => g.id === op.gate)
      if (!gate) return f
      if (op.do === 'remove_gate') return hung(gates.filter((g) => g !== gate))
      const { gap, ...to } = { ...gate, ...op.to }
      const at = gateRoom(old, to.at, to.width, gate.id)
      return at === null ? f : hung(gates.map((g) => (g === gate ? { ...to, at, ...(gap && { gap }) } : g)))
    }
    case 'add_plant': return planted([...f.site.plants, { ...op.plant, at: plus(op.plant.at, [0, 0]) }])
    case 'set_plant': return f.site.plants[op.plant] ? planted(f.site.plants.with(op.plant, { ...f.site.plants[op.plant], ...op.to })) : f
    case 'remove_plant': return f.site.plants[op.plant] ? planted(f.site.plants.toSpliced(op.plant, 1)) : f
    case 'add_bed': return addBed(f, op.kind, op)
    case 'set_bed': {
      const t = f.things[op.bed]
      if (!t) return f
      const { at = t.at, size = [t.size[0], t.size[1]], turn = t.turn } = op.to
      return { ...f, things: f.things.with(op.bed, { ...t, at: plus(at, [0, 0]), size: [round(size[0]), round(size[1]), t.size[2]], turn }) }
    }
    case 'remove_bed': return removeThing(f, op.bed)
    case 'paint_wall': {
      const { color, made } = op.to ?? {}
      const skin = color || made ? { ...(color && { color }), ...(made && { made }) } : null
      // by their corners, for a wall comes apart where only a piece of it is painted
      const all = op.sides.flatMap(({ at, side }) => { const w = b.walls.find((o) => o.id === at.wall); return w && at.i < w.path.length - 1 ? [{ level: w.level, a: w.path[at.i], b: w.path[at.i + 1], side }] : [] })
      for (const s of all) {
        const e = edgesOn(b, s.level).find((o) => !o.open && ((o.a === s.a && o.b === s.b) || (o.a === s.b && o.b === s.a)))
        if (!e) continue
        const w = wallOf(b, e.of) as Wall
        const whole = w.path.slice(1).every((c, i) => all.some((o) => o.level === s.level && o.side === s.side && o.a === w.path[i] && o.b === c))
        const own = whole ? w : alone(b, { wall: e.of, i: e.i })
        if (skin) own[s.side] = skin; else delete own[s.side]
      }
      if (!all.length) return f
      return finish()
    }
    case 'set_colors':
      return { ...f, colors: op.to }
    case 'set_roof': {
      const r = b.roofs.find((o) => o.id === op.roof)
      if (!r) return f
      if (op.to.follow) { delete r.corners; delete r.faces; delete r.last; if (r.kind === 'faces') r.kind = 'gable'; r.pitch ??= 5; r.eave ??= 1.3 }
      const { follow: _, ...to } = op.to
      like(r, to)
      if (Object.keys(op.to).some((k) => k !== 'color' && k !== 'made')) joined(b, r.level)
      return finish()
    }
    case 'part_roof': {
      const level = b.levels.find((l) => l.id === op.level)
      const quad = level && partAt(b, level, op.at)
      if (!level || !quad) return f
      const whole = b.roofs.find((r) => r.level === level.id && !r.corners && r.kind !== 'faces')
      const { on, id: _, ...rest_ } = whole ?? { kind: 'gable' as const, pitch: 5, eave: 1.3, id: '' }
      const r: Roof = { ...rest_, id: fresh(b, 'roof'), level: level.id, corners: quad.map((p) => cornerAt(b, level.id, p)) as Roof['corners'] }
      delete r.ridge
      delete r.falls
      like(r, op.like ?? {})
      const [mine, others] = [on?.filter((o) => within(quad, o.at)) ?? [], on?.filter((o) => !within(quad, o.at)) ?? []]
      if (whole && mine.length) { r.on = mine; if (others.length) whole.on = others; else delete whole.on }
      b.roofs.push(r)
      joined(b, level.id)
      return finish()
    }
    case 'remove_roof': {
      // its part goes back to the roof of the house, and without that one there is none
      const r = b.roofs.find((o) => o.id === op.roof)
      if (!r || (r.kind === 'none' && !r.corners)) return f
      const whole = b.roofs.find((o) => o !== r && o.level === r.level && !o.corners && o.kind !== 'faces' && o.name !== 'shed')
      if (r.corners && whole) {
        b.roofs = b.roofs.filter((o) => o !== r)
        if (r.on) whole.on = [...(whole.on ?? []), ...r.on]
      } else if (r.kind === 'faces') b.roofs = b.roofs.filter((o) => o !== r)
      else { r.kind = 'none'; delete r.on; delete r.last }
      joined(b, r.level)
      return finish()
    }
    case 'add_on': {
      const r = b.roofs.find((o) => o.id === op.roof)
      if (!r || r.kind === 'faces') return f
      r.on = [...(r.on ?? []), { ...op.on, ...kept(op.on), at: plus(op.on.at, [0, 0]), id: fresh(b, op.on.kind) }]
      joined(b, r.level)
      return finish()
    }
    case 'set_on': {
      const from = b.roofs.find((r) => r.on?.some((o) => o.id === op.on))
      const o = from?.on?.find((e) => e.id === op.on)
      const to = op.roof ? b.roofs.find((r) => r.id === op.roof && r.kind !== 'faces') : from
      if (!from || !o || !to) return f
      const next = { ...o, ...op.to }
      Object.assign(next, kept(next), { at: plus(next.at, [0, 0]) })
      if (to === from) from.on = from.on!.map((e) => (e === o ? next : e))
      else { from.on = from.on!.filter((e) => e !== o); if (!from.on.length) delete from.on; to.on = [...(to.on ?? []), next]; joined(b, to.level) }
      return finish()
    }
    case 'add_level': {
      const next = addLevel(f, b, op.where, op.copy, op.name)
      if (!next) return f
      const made = op.where === 'above' ? b.levels.at(-1)! : b.levels[0]
      return finish(made.id, { name: made.name, finish: made.basement ? 'slab' : undefined }, next)
    }
    case 'set_level': {
      const next = setLevel(f, b, op.level, op.to)
      return next ? finish(undefined, {}, next) : f
    }
    case 'remove_level': {
      const next = removeLevel(f, b, op.level)
      return next ? finish(undefined, {}, next) : f
    }
    case 'add_stairs': {
      const made = flight(b, op.level, op.at, op.turn, { width: op.width, bend: op.bend })
      if (!made) return f
      const s: Stairs = { id: fresh(b, 'stairs'), ...made }
      const next = around(f, b, null, s)
      b.stairs.push(s)
      return finish(undefined, {}, next)
    }
    case 'set_stairs': {
      const old = b.stairs.find((o) => o.id === op.stairs)
      if (!old) return f
      const { at, turn = old.turn, rails } = op.to
      const [width, length] = [round(Math.max(WIDTHS[0], Math.min(WIDTHS[1], op.to.width ?? old.width))), round(Math.max(old.steps * 0.6, Math.min(old.steps * 1.4, op.to.length ?? old.length)))]
      const bend = op.to.bend === null ? undefined : op.to.bend ? { ...op.to.bend, after: Math.max(1, Math.min(old.steps - 1, op.to.bend.after)) } : old.bend
      const made = flight(b, old.level, at ?? middleOf(old), turn, { width, length, bend })
      const { bend: _, ...rest } = old
      const s: Stairs = { ...rest, turn, width, length, ...(bend && { bend }), at: made && old.to !== old.level ? made.at : old.at }
      if (at !== undefined || op.to.turn !== undefined || op.to.width !== undefined || op.to.length !== undefined || op.to.bend !== undefined) s.open = true
      if (rails !== undefined) { if (rails) s.rails = true; else delete s.rails }
      const next = around(f, b, old, s)
      b.stairs = b.stairs.map((o) => (o === old ? s : o))
      return finish(undefined, {}, next)
    }
    case 'remove_stairs': {
      const old = b.stairs.find((o) => o.id === op.stairs)
      if (!old) return f
      b.stairs = b.stairs.filter((o) => o !== old)
      return finish(undefined, {}, around(f, b, old, null))
    }
    case 'add_building': {
      const made = blank(f, op.kind, op.at, op.turn ?? 0)
      const from = sideStarts(op.kind)
      let next: Form = { ...f, buildings: [...f.buildings, made] }
      for (const [hole, side, at] of KINDS[op.kind].holes) next = apply(next, { of: made.id, do: 'add_opening', wall: 'wall 1', from: from[side] + at, hole })
      // a shed comes with the bench that makes it one
      if (op.kind === 'shed') next = { ...next, things: [...next.things, { level: made.levels[0].id, kind: 'shedbase', at: placing(made).put([-2, 1.35 - KINDS.shed.size[1] / 2]).map(round) as Point, size: [5, 2, 3], turn: made.turn, part: 'today' }] }
      return next
    }
    case 'set_building': {
      // the lot is laid out around the first one
      if (op.to.name) b.name = op.to.name
      if (bi && op.to.at) b.at = plus(op.to.at, [0, 0])
      if (bi && op.to.turn !== undefined) b.turn = round(((op.to.turn % 360) + 360) % 360)
      const next = { ...moveBuilding(f, was, b), buildings: f.buildings.with(bi, b) }
      const walks = hang(f, next)
      return walks ? { ...next, site: { ...next.site, walks } } : next
    }
    case 'copy_room': {
      const next = copyRoom(f, b, op.room, op.level, op.at, op)
      if (!next) return f
      const out = finish(op.level, {}, next)
      // where a wall is right before one of its doors nothing can stand there
      const wrong = new Set(form(out).problems.map((p) => p.at))
      const [now, had] = [out.buildings[bi], new Set(was.openings.map((o) => o.id))]
      return now.openings.some((o) => wrong.has(o.id) && o.porch && !had.has(o.id)) ? { ...out, buildings: out.buildings.with(bi, { ...now, openings: now.openings.map(({ porch, ...o }) => (porch && !(wrong.has(o.id) && !had.has(o.id)) ? { ...o, porch } : o)) }) } : out
    }
    case 'mirror_room': {
      const next = mirrorRoom(f, b, op.room, op.across)
      return next ? finish(undefined, {}, next) : f
    }
    case 'copy_building': return copyBuilding(f, b, op.at, op) ?? f
    case 'mirror_building': {
      const next = mirrorBuilding(f, b, op.across)
      return next ? clearedWays(tied(f, done(f, { ...next.f, buildings: f.buildings.with(bi, next.b) }, bi), op.of)) : f
    }
    case 'remove_building': {
      if (!bi) return f
      const next = removeBuilding(f, op.of)
      const walks = hang(f, next)
      return walks ? { ...next, site: { ...next.site, walks } } : next
    }
    case 'remove_on': {
      const r = b.roofs.find((e) => e.on?.some((o) => o.id === op.on))
      if (!r) return f
      r.on = r.on!.filter((o) => o.id !== op.on)
      if (!r.on.length) delete r.on
      return finish()
    }
  }
}
/** The stretches of wall around a shape. */
function ringEdges(b: Building, level: string, ring: Point[]): Edge[] {
  return edgesOn(b, level).filter((e) => ring.some((p, i) => { const q = ring[(i + 1) % ring.length]; return beside(p, q, b.corners[e.a])[1] < ON && beside(p, q, b.corners[e.b])[1] < ON }))
}
/** A room goes with its walls and all that is in it. Its neighbors get longer and shorter; where it leaves a wall that goes on, a step comes in. */
function moveRoom(f: Form, bi: number, level: Level, room: Room, by: Point): Form {
  const was = f.buildings[bi]
  const mine = roomsOn(was, level).rooms.find((r) => r.room.id === room.id)
  if (!mine) return f
  const ring = ringEdges(was, level.id, mine.cell.outline)
  const own = new Set(ring.flatMap((e) => [e.a, e.b]))
  const shared = edgesOn(was, level.id).some((e) => !ring.includes(e) && (own.has(e.a) || own.has(e.b)))
  let [out, went] = [f, by]
  if (!shared) out = follow(f, bi, was, new Map([...Object.entries(was.corners)].flatMap(([c, p]) => (own.has(c) || (was.roofs.some((r) => r.level === level.id && r.corners?.includes(c)) && [...own].some((o) => far(was.corners[o], p) < ON)) ? [[c, plus(p, by)] as const] : []))))
  else {
    // the walls ahead go first, or the ones behind would run into them
    const first = way(was.corners[ring[0].a], was.corners[ring[0].b])
    went = [0, 0]
    for (const u of [first, [-first[1], first[0]] as Point]) {
      let k = dot(by, u)
      if (Math.abs(k) < 1e-6) continue
      const lines: { p: Point; ahead: number }[] = []
      for (const e of ring) {
        const [p, q] = [was.corners[e.a], was.corners[e.b]]
        if (Math.abs(dot(way(p, q), u)) > 0.02) continue
        const ahead = dot(p, u) * Math.sign(k)
        lines.push({ p: mean([p, q]), ahead })
      }
      for (const { p } of lines.sort((x, y) => y.ahead - x.ahead)) {
        const now = out.buildings[bi]
        const at = edgesOn(now, level.id).find((e) => { const [on, off] = beside(now.corners[e.a], now.corners[e.b], plus(p, went)); return off < ON && on > 0 && on < 1 && Math.abs(dot(way(now.corners[e.a], now.corners[e.b]), u)) < 0.02 })
        if (!at) continue
        // a wall that is a side of this room from end to end goes in one piece, whatever joins it from behind
        const whole = runOf(now, level.id, { wall: at.of, i: at.i }).edges.every((e) => { const m = mean([now.corners[e.a], now.corners[e.b]]); return lines.some((l) => far(plus(l.p, went), m) < ON) })
        const next = moveWall(out, bi, level.id, { wall: at.of, i: at.i }, [u[0] * k, u[1] * k], false, !whole)
        const [c, d] = [now.corners[at.a], next.buildings[bi].corners]
        // no farther than the first one could go
        const now2 = edgesOn(next.buildings[bi], level.id).filter((e) => Math.abs(dot(way(d[e.a], d[e.b]), u)) < 0.02).map((e) => dot(sub(d[e.a], c), u)).filter((n) => n * k > 0 && Math.abs(n) <= Math.abs(k) + ON)
        const got = next === out ? 0 : now2.length ? Math.max(...now2.map(Math.abs)) : 0
        if (got < Math.abs(k) - ON) k = Math.sign(k) * got
        out = next
        if (!k) break
      }
      went = plus(went, u, k)
    }
  }
  if (out === f || Math.hypot(...went) < 1e-6) return f
  // whatever is in it goes exactly as far, whether it leans on something or not
  const { put } = placing(was)
  const [o, p] = [put([0, 0]), put(went)]
  const lot: Point = [p[0] - o[0], p[1] - o[1]]
  const inside = (l: string, at: Point) => l === level.id && holds(mine.cell, fromLot(was, at))
  out = {
    ...out,
    things: out.things.map((t, i) => (inside(f.things[i].level, f.things[i].at) ? { ...f.things[i], at: plus(f.things[i].at, lot) } : t)),
    devices: out.devices.map((d, i) => { const old = f.devices[i]; return inside(old.level, old.at) && !old.span ? { ...old, at: plus(old.at, lot), ...(old.spots && { spots: old.spots.map((s) => plus(s, lot)) }) } : d }),
  }
  const b = copyOf(out.buildings[bi])
  for (const s of b.stairs) { const old = was.stairs.find((e) => e.id === s.id)!; if (old.level === level.id && holds(mine.cell, middleOf(old))) s.at = plus(old.at, went) }
  for (const old of was.openings) {
    const w = was.walls.find((e) => e.id === old.wall)!
    const at = onWall(was, w, old.at)
    if (w.level !== level.id || !ring.some((e) => beside(was.corners[e.a], was.corners[e.b], at.at)[1] < ON)) continue
    const [to, mineNow] = [plus(at.at, went), b.openings.find((e) => e.id === old.id)!]
    const best = b.walls.filter((e) => e.level === level.id).map((e) => ({ e, ...alongWall(b, e, to) })).sort((x, y) => x.off - y.off)[0]
    if (best && best.off < ON && Math.abs(cross(onWall(b, best.e, best.from).dir, at.dir)) < 0.01) Object.assign(mineNow, { wall: best.e.id, at: round(best.from) })
  }
  return done(f, { ...out, buildings: out.buildings.with(bi, b) }, bi)
}

/** Why a room didn't go as far as it was pushed, and what to do instead. Null if it did. now: the form with it done. */
export function heldBack(f: Form, now: Form, of: string, id: string, by: Point): string | null {
  const [was, is] = [f, now].map((g) => {
    const b = g.buildings.find((o) => o.id === of)
    const level = b?.levels.find((l) => l.id === b.rooms.find((r) => r.id === id)?.level)
    const mine = level && roomsOn(b!, level).rooms.find((r) => r.room.id === id)
    return mine && { b: b!, level: level!, ...mine }
  })
  if (!was || !is) return null
  const side = (q: Point[], k: number, by: number) => (by > 0 ? Math.max : Math.min)(...q.map((p) => p[k]))
  const short = [0, 1].filter((k) => Math.abs(by[k]) > ON && Math.abs(side(is.cell.outline, k, by[k]) - side(was.cell.outline, k, by[k])) < Math.abs(by[k]) - ON)
  if (!short.length) return null
  const all = cells(linesOn(was.b, was.level.id)).cells
  const outer = ringEdges(was.b, was.level.id, was.cell.outline).filter((e) => !e.open && outsideOf(was.b, all, e))
  const across = short.find((k) => [-1, 1].every((s) => outer.some((e) => [e.a, e.b].every((c) => Math.abs(was.b.corners[c][k] - side(was.cell.outline, k, s)) < ON))))
  const name = was.room.name ?? 'This room'
  if (across !== undefined) return `${name} reaches from one outer wall to the other. Drag one of those walls instead`
  return `${name} has no more room that way. Drag the wall that is in its way first`
}

/** The closest spot along a wall that has room for an opening that wide; null if there is none. */
export function roomFor(b: Building, w: Wall, from: number, width: number, except?: string): number | null {
  const m = marks(b, w.path)
  const all = edgesOn(b, w.level)
  const { i } = onWall(b, w, from)
  // as far as it runs straight, and not across a wall that ends in it
  const taken: [number, number][] = b.openings.filter((o) => o.wall === w.id && o.id !== except).map((o) => [o.at - o.width / 2 - 0.15, o.at + o.width / 2 + 0.15])
  let [lo, hi] = [i, i + 1]
  const straight = (k: number) => dot(way(b.corners[w.path[k - 1]], b.corners[w.path[k]]), way(b.corners[w.path[k]], b.corners[w.path[k + 1]])) > 0.9999
  while (lo > 0 && straight(lo)) lo--
  while (hi < w.path.length - 1 && straight(hi)) hi++
  for (let k = lo; k <= hi; k++) {
    const there = all.filter((e) => (e.a === w.path[k] || e.b === w.path[k]) && !(e.of === w.id)).filter((e) => !e.open).map((e) => (wallOf(b, e.of) as Wall).thick / 2)
    if (there.length) taken.push([m[k] - Math.max(...there) - 0.05, m[k] + Math.max(...there) + 0.05])
  }
  taken.push([m[lo] - 1, m[lo] + (w.short?.[0] ?? 0) + 0.2], [m[hi] - (w.short?.[1] ?? 0) - 0.2, m[hi] + 1])
  taken.sort((x, y) => x[0] - y[0])
  let [best, at]: [number | null, number] = [null, m[lo]]
  for (const [p, q] of taken) {
    if (p - at >= width - 1e-6) { const spot = Math.max(at + width / 2, Math.min(p - width / 2, from)); if (best === null || Math.abs(spot - from) < Math.abs(best - from)) best = spot }
    at = Math.max(at, q)
  }
  return best === null ? null : round(best)
}
/** The leaves of a new door. It opens into the house, or into the smaller of two rooms, against the closer wall. */
/** A door on the ground floor that leads out, as its porch sees it: null for any other opening. */
export function facing(b: Building, o: Opening) {
  const w = b.walls.find((e) => e.id === o.wall)
  if (!w || !opensOut(o) || floorOf(b, w.level) !== 'main') return null
  const run = runs(w.path.map((c) => b.corners[c]), w.short).find((r) => o.at - o.width / 2 >= r.from - 0.02 && o.at + o.width / 2 <= r.to + 0.02)
  if (!run) return null
  const side = { from: run.from, to: run.to, dir: run.dir, half: w.thick / 2, on: (d: number): Point => [run.a[0] + run.dir[0] * (d - run.from), run.a[1] + run.dir[1] * (d - run.from)] }
  const front = frontOf(cells(linesOn(b, w.level)).around, side, o.at)
  return front && { ...front, half: side.half, ...sizeOf(o.porch ?? { kind: 'step' }, o.width, front.left, front.right_) }
}
/** What a new door gets in front of it: the first one of the house a porch if there is wall for it, every other one a step. */
function porchFor(b: Building, o: Opening): Porch['kind'] | null {
  const f = facing(b, o)
  if (!f) return null
  const first = b.id === 'house' && o.kind === 'door' && !b.openings.some((e) => e.kind === 'door' && facing(b, e))
  return first && f.left + f.right_ >= 16 ? 'porch' : 'step'
}
/** A house whose first walls were just drawn gets the usual boards on the outside, and a front door on the side of the street. */
function firstDoor(was: Form, f: Form, bi: number): Form {
  const b = f.buildings[bi]
  if (was.buildings[bi].walls.length || !b.walls.length) return f
  const next = b.trim ? f : { ...f, buildings: f.buildings.with(bi, { ...b, trim: TRIM }) }
  const level = b.levels.find((l) => floorOf(b, l.id) === 'main')
  if (!level || b.openings.length || !b.rooms.some((r) => r.level === level.id)) return next
  const all = cells(linesOn(b, level.id)).cells
  const turn = (b.turn * Math.PI) / 180
  const outer = edgesOn(b, level.id).filter((e) => !e.open).flatMap((e) => {
    const w = wallOf(b, e.of)!
    const [p, q, m] = [b.corners[e.a], b.corners[e.b], marks(b, w.path)]
    const side = outsideOf(b, all, e)
    const [u, long] = [way(p, q), far(p, q)]
    const front = side * (-u[1] * Math.sin(turn) + u[0] * Math.cos(turn))
    return side ? [{ wall: w.id, begin: m[e.i], long, good: front * 20 + Math.min(long, 20) / 2 + mean([p, q])[1] / 10 }] : []
  }).sort((x, y) => y.good - x.good)
  const put = (to: Form, wall: string, from: number, hole: Hole) => apply(to, { of: b.id, do: 'add_opening', wall, from, hole })
  const front = outer.find((o) => o.long > HOLES.door.width + 2)
  let out = front ? put(next, front.wall, front.begin + front.long / 2, 'door') : next
  // and a few windows, so that it is a house from the street and light inside: beside the door, and one or two in every other wall
  for (const o of outer) for (const k of o === front ? [0.5 - 0.25 - 0.75 / o.long, 0.5 + 0.25 + 0.75 / o.long] : o.long < 18 ? [0.5] : [0.27, 0.73]) {
    const free = o === front ? (o.long - HOLES.door.width) / 2 : o.long
    if (free >= HOLES.window.width + 2.5) out = put(out, o.wall, o.begin + o.long * k, 'window')
  }
  return out
}
function leaves(f: Form, b: Building, w: Wall, at: number, hole: Hole): { doors?: Opening['doors'] } {
  if (HOLES[hole].kind !== 'door') return {}
  const all = cells(linesOn(b, w.level)).cells
  const { at: p, dir: [u, v], i } = onWall(b, w, at)
  const m = marks(b, w.path)
  const sizeAt = (q: Point) => { const c = all.find((o) => holds(o, q)); return c ? areaOf(c.outline) : Infinity }
  const [left, right] = [sizeAt([p[0] + v * 0.5, p[1] - u * 0.5]), sizeAt([p[0] - v * 0.5, p[1] + u * 0.5])]
  const out = left === Infinity || right === Infinity
  const names = new Set(f.buildings.flatMap((o) => (o === f.buildings.find((e) => e.id === b.id) ? b : o).openings).flatMap((o) => (o.doors ?? []).map((d) => d.name)))
  const name = () => {
    if (out && !names.has('Front door')) return names.add('Front door'), 'Front door'
    for (let k = 1; ; k++) if (!names.has(`Door ${k}`)) return names.add(`Door ${k}`), `Door ${k}`
  }
  const swing = left < right ? 'left' : 'right'
  const hinge = at - m[i] <= m[i + 1] - at ? 'start' : 'end'
  return { doors: hole === 'double' ? [{ name: name(), hinge: 'start', swing }, { name: name(), hinge: 'end', swing }] : [{ name: name(), hinge, swing }] }
}

// ---------- lengths ----------
/** 12′ 6″ */
export function feet(n: number) {
  const all = Math.round(Math.abs(n) * 12 * 4) / 4
  const [f, i] = [Math.floor(all / 12), all % 12]
  const part = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[i % 1] ?? ''
  const inches = `${Math.floor(i) || (part ? '' : 0)}${part}″`
  return (n < 0 ? '−' : '') + (f ? `${f}′${i ? ` ${inches}` : ''}` : inches)
}
/** What somebody typed, in feet: 12, 12.5, 12' 6", 12 6, 6", 3.8 m, 380 cm. Null if it is no length. */
export function length(text: string): number | null {
  const t = text.trim().toLowerCase().replace(/[′’]/g, "'").replace(/[″”]|''/g, '"').replace(/¼/g, '.25').replace(/½/g, '.5').replace(/¾/g, '.75').replace(/,/g, '.').replace(/[−–]/g, '-')
  const metric = /^(-?\d*\.?\d+)\s*(m|cm|mm)$/.exec(t)
  if (metric) return (Number(metric[1]) * { m: 1, cm: 0.01, mm: 0.001 }[metric[2] as 'm']) / 0.3048
  const inches = /^(-?\d*\.?\d+)\s*(?:"|in)$/.exec(t)
  if (inches) return Number(inches[1]) / 12
  const both = /^(-?)(\d*\.?\d+)\s*(?:'|ft)?(?:[\s-]*(\d*\.?\d+)\s*(?:"|in)?)?$/.exec(t)
  if (!both || (both[3] === undefined ? false : !/['f\s]/.test(t))) return null
  return (both[1] ? -1 : 1) * (Number(both[2]) + Number(both[3] ?? 0) / 12)
}
