/**
 * Storeys, the stairs between them, and more than one building on a lot. These are steps of building.ts like the others: each makes a form
 * of a form, and what can't be done changes nothing. Whether something fits is asked here as well, so that the Editor can say why not.
 */
import { edgesOn, fromLot, type Hole, outsideOf } from './building'
import { beside, cells, holds, round, within } from '../base/cells'
import type { Building, Form, Level, Stairs, Wall } from './form'
import { bendOf, bends, boxAround, floorOf, linesOn, middleOf, placing, stairsOver } from './forming'
import type { Point } from './plan'
import { TRIM } from './porches'
import { fenceIn, treeIn } from './yard'

const far = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1])
type Box = ReturnType<typeof boxAround>
/** What lies between a ceiling and the floor over it. */
const BETWEEN = 1
export const named = (taken: Iterable<string>, id: string) => { const all = new Set(taken); let k = 1; while (all.has(k > 1 ? `${id} ${k}` : id)) k++; return k > 1 ? `${id} ${k}` : id }
const levelsOf = (f: Form) => f.buildings.flatMap((b) => b.levels.map((l) => l.id))
const own = (r: Building['roofs'][number]) => r.name !== 'shed' // the roof of what stands in the yard, which a home that was opened from a plan has with the others
const higher = (faces: NonNullable<Building['roofs'][number]['faces']>, by: number) => faces.map(([q, [a, x, z]]): (typeof faces)[number] => [q, [round(a + by), x, z]])

// ---------- storeys ----------
/** Why a building can't get another storey there; null if it can. */
export function noLevel(f: Form, of: string, where: 'above' | 'below'): string | null {
  const b = f.buildings.find((o) => o.id === of)
  if (!b) return 'There is no such building'
  if (where === 'below') return b.levels[0].basement ? 'It has a basement already' : f.buildings.some((o) => o.levels.some((l) => l.basement)) ? 'Only one building can have a basement for now' : null
  return b.levels.filter((l) => !l.basement).length > 1 ? 'The game has room for a basement and two floors for now' : null
}
/** Puts a storey on top, or a basement under it. It gets the outer walls of the one next to it with their windows, and with copy its rooms too. The roof goes up with it. */
export function addLevel(f: Form, b: Building, where: 'above' | 'below', copy = false, name?: string): Form | null {
  if (noLevel(f, b.id, where)) return null
  const next = where === 'above' ? b.levels.at(-1)! : b.levels[0]
  const id = named(levelsOf(f), where === 'above' ? 'up' : 'base')
  const level: Level = where === 'above' ? { id, name: name ?? 'Upstairs', floor: round(next.floor + next.height + BETWEEN), height: next.height } : { id, name: name ?? 'Basement', floor: round(next.floor - BETWEEN - 8), height: 8, basement: true }
  const all = cells(linesOn(b, next.id)).cells
  const corners = new Map<string, string>()
  const taken = new Set(Object.keys(b.corners))
  const over = (c: string) => corners.get(c) ?? (() => { let k = 1; while (taken.has(`${id} ${k}`)) k++; const made = `${id} ${k}`; taken.add(made); corners.set(c, made); b.corners[made] = b.corners[c]; return made })()
  const count = { wall: 0, opening: 0, room: 0 }
  const ids = new Set([...b.walls, ...b.lines, ...b.openings, ...b.rooms].map((o) => o.id))
  const fresh = (kind: keyof typeof count) => { do count[kind]++; while (ids.has(`${kind} ${count[kind]}`)); return `${kind} ${count[kind]}` }
  const doors = new Set(f.buildings.flatMap((o) => o.openings.flatMap((e) => (e.doors ?? []).map((d) => d.name))))
  const door = () => { for (let k = 1; ; k++) if (!doors.has(`Door ${k}`)) return doors.add(`Door ${k}`), `Door ${k}` }
  const edges = edgesOn(b, next.id).map((e) => ({ ...e, out: outsideOf(b, all, e) !== 0 }))
  const [walls, openings] = [[...b.walls], [...b.openings]]
  for (const w of walls) if (w.level === next.id) {
    // a wall goes along in pieces where only a part of it is on the outside
    let path: string[] = []
    let from = 0
    const m = w.path.reduce<number[]>((s, c, i) => [...s, i ? s[i - 1] + far(b.corners[w.path[i - 1]], b.corners[c]) : 0], [])
    const end = (i: number) => {
      if (path.length > 1) {
        const [first, last] = [from === 0, i === w.path.length - 1]
        const made: Wall = { id: fresh('wall'), level: id, path: path.map(over), thick: w.thick, ...(w.high && copy && { high: w.high }), ...(copy && w.left && { left: w.left }), ...(copy && w.right && { right: w.right }), ...(w.short && (first || last) && { short: [first ? w.short[0] : 0, last ? w.short[1] : 0] as [number, number] }) }
        b.walls.push(made)
        if (where === 'above') for (const o of openings) if (o.wall === w.id && o.at > m[from] && o.at < m[i]) {
          const out = edges.some((e) => e.of === w.id && e.out && o.at > m[e.i] && o.at < m[e.i + 1])
          // nobody walks out of the house up there
          const window = out && o.kind !== 'window'
          const { doors: leaves, shape, sill, head, ...rest } = o
          b.openings.push({ ...rest, id: fresh('opening'), wall: made.id, at: round(o.at - m[from]), ...(window ? { kind: 'window' as const, width: Math.min(o.width, 4) } : { ...(shape && { shape }), ...(sill !== undefined && { sill }), ...(head !== undefined && { head }), ...(leaves && { doors: leaves.map((d) => ({ ...d, name: door() })) }) }) })
        }
      }
      path = []
    }
    for (let i = 0; i < w.path.length - 1; i++) {
      const goes = copy || edges.some((e) => e.of === w.id && e.i === i && e.out && !e.open)
      if (!goes) { end(i); continue }
      if (!path.length) { path = [w.path[i]]; from = i }
      path.push(w.path[i + 1])
    }
    end(w.path.length - 1)
  }
  if (copy) for (const l of b.lines.filter((o) => o.level === next.id)) b.lines.push({ id: fresh('wall'), level: id, path: l.path.map(over) })
  if (copy) for (const r of b.rooms.filter((o) => o.level === next.id && !o.outline)) b.rooms.push({ id: fresh('room'), level: id, at: r.at, name: r.name ?? 'Room', ...(r.finish && { finish: r.finish }), ...(r.paint && { paint: r.paint }) })
  if (where === 'below') { b.levels = [level, ...b.levels]; return f }
  b.levels = [...b.levels, level]
  const up = level.height + BETWEEN
  for (const r of b.roofs) if (r.level === next.id && own(r)) {
    r.level = id
    r.corners = r.corners?.map(over) as typeof r.corners
    if (r.faces) r.faces = higher(r.faces, up)
    if (r.last) r.last = higher(r.last, up)
  }
  return f
}
/** Why a storey has to stay; null if it can go. */
export function keepsLevel(b: Building, id: string): string | null {
  const ground = b.levels.filter((l) => !l.basement)
  return ground[0]?.id === id ? 'Everything else stands on this one' : b.levels.some((l) => l.id === id) ? null : 'There is no such floor'
}
/** Takes a storey away with everything on it. Its roof comes down onto the one below. */
export function removeLevel(f: Form, b: Building, id: string): Form | null {
  if (keepsLevel(b, id)) return null
  const k = b.levels.findIndex((l) => l.id === id)
  const [gone, below] = [b.levels[k], b.levels[k - 1]]
  const walls = new Set(b.walls.filter((w) => w.level === id).map((w) => w.id))
  const held = b.roofs.some((r) => below && r.level === below.id && own(r) && r.kind !== 'faces')
  b.roofs = b.roofs.filter((r) => r.level !== id || !own(r) || (!held && below)).map((r) => {
    if (r.level !== id) return r
    if (!own(r)) return { ...r, level: (below ?? b.levels[k + 1]).id }
    const by = -(gone.height + gone.floor - below.floor - below.height)
    // it stays with its four corners as far as the walls below have the same ones
    const same = r.corners?.map((c) => b.walls.filter((w) => w.level === below.id).flatMap((w) => w.path).find((o) => far(b.corners[o], b.corners[c]) < 0.05))
    const { corners: _, ...rest } = r
    return { ...rest, level: below.id, ...(same?.every((c) => c) && { corners: same as typeof r.corners }), ...(r.faces && { faces: higher(r.faces, by) }), ...(r.last && { last: higher(r.last, by) }) }
  })
  b.openings = b.openings.filter((o) => !walls.has(o.wall))
  b.walls = b.walls.filter((w) => w.level !== id)
  b.lines = b.lines.filter((w) => w.level !== id)
  b.rooms = b.rooms.filter((r) => r.level !== id)
  let next = f
  for (const s of b.stairs) if (s.level === id || s.to === id) next = around(next, b, s, null)
  b.stairs = b.stairs.filter((s) => s.level !== id && s.to !== id)
  b.levels = b.levels.filter((l) => l.id !== id)
  return without(gone.basement ? pitless(next) : next, new Set([id]))
}
/** The form without anything that stands on some levels. */
function without(f: Form, ids: Set<string>): Form {
  const stays = <T extends { level: string }>(all: T[]) => all.filter((o) => !ids.has(o.level))
  return { ...f, things: stays(f.things), devices: stays(f.devices), rails: stays(f.rails), solids: stays(f.solids), ...(f.gone && { gone: f.gone.filter(([l]) => !ids.has(l)) }) }
}
/** The hole in the ground is worked out from the walls of a basement, unless the plan that a home was opened from brought one along. */
export function pitless(f: Form): Form {
  if (!f.kept?.house?.basement) return f
  const { basement: _, levels, ...house } = f.kept.house
  return { ...f, kept: { ...f.kept, house: { ...house, ...(levels && { levels: { ...levels, basement: 0 } }) } } }
}
export const HIGH = [7, 16] as const
/** Another name, or another height. What is over it goes up or down with its ceiling, and so do lamps and stairs. */
export function setLevel(f: Form, b: Building, id: string, to: { name?: string; height?: number }): Form | null {
  const k = b.levels.findIndex((l) => l.id === id)
  const was = b.levels[k]
  if (!was) return null
  const height = to.height === undefined ? was.height : round(Math.max(HIGH[0], Math.min(HIGH[1], to.height)))
  const by = round(height - was.height)
  // a basement gets deeper instead
  b.levels = b.levels.map((l, i) => ({ ...l, ...(i === k && { height, ...(to.name && { name: to.name }) }), floor: was.basement ? (i === k ? round(l.floor - by) : l.floor) : i > k ? round(l.floor + by) : l.floor }))
  if (!by) return f
  for (const r of b.roofs) if (own(r) && !was.basement && b.levels.findIndex((l) => l.id === r.level) >= k) {
    if (r.faces) r.faces = higher(r.faces, by)
    if (r.last) r.last = higher(r.last, by)
  }
  let next = f
  b.stairs = b.stairs.map((s) => {
    if (s.level !== id || s.high !== undefined) return s
    const rise = (l: Level[]) => l.find((o) => o.id === s.to)!.floor - l.find((o) => o.id === s.level)!.floor - (s.low ?? 0)
    const made = { ...s, steps: stepsFor(rise(b.levels)) }
    next = around(next, b, s, made)
    return made
  })
  // what hangs from the ceiling stays there
  const hangs = (o: { level: string; up?: number }) => o.level === id && (o.up ?? 0) > was.height * 0.68
  return { ...next, devices: next.devices.map((d) => (hangs(d) ? { ...d, up: round(d.up + by) } : d)), things: next.things.map((t) => (hangs(t) ? { ...t, up: round((t.up ?? 0) + by) } : t)), ...(was.basement && { kept: pitless(next).kept }) }
}

// ---------- stairs ----------
const [RISE, GOING, WIDE] = [2 / 3, 5 / 6, 3.6] // of one step, and how wide a flight is until somebody says so
export const stepsFor = (rise: number) => Math.max(1, Math.round(rise / RISE))
export const WIDTHS = [2.6, 8] as const
/** The storey that stairs from this one lead to. */
export const over = (b: Building, level: string): Level | undefined => { const k = b.levels.findIndex((l) => l.id === level); return k < 0 ? undefined : b.levels[k + 1] }
const facing = (turn: number): Point => [round(Math.sin((turn * Math.PI) / 180)), round(-Math.cos((turn * Math.PI) / 180))]
/** What new stairs take from others. */
export type Like = { width?: number; length?: number; bend?: 'left' | 'right' | Stairs['bend'] }
export const like = ({ width, length, bend }: Pick<Stairs, 'width' | 'length' | 'bend'>): Like => ({ width, length, bend })
/** The two pieces of stairs around a corner, each with the landing; or the one of all others. */
export const piecesOf = (s: Omit<Stairs, 'id'>): Omit<Stairs, 'id' | 'bend'>[] => {
  const { bend: _, ...straight } = s
  if (!bends(s)) return [straight]
  const { first, second } = bendOf(s)
  const [u, v] = facing(second.turn)
  return [{ ...straight, ...first, length: first.length + s.width }, { ...straight, ...second, at: [round(second.at[0] - u * s.width), round(second.at[1] - v * s.width)], length: second.length + s.width }]
}
/** Stairs around a spot, from one floor to the next. */
export function flight(b: Building, level: string, middle: Point, turn: number, like: Like = {}): Omit<Stairs, 'id'> | null {
  const [from, to] = [b.levels.find((l) => l.id === level), over(b, level)]
  if (!from || !to) return null
  const steps = stepsFor(to.floor - from.floor)
  const length = like.length ?? round(steps * GOING)
  const [u, v] = facing(turn)
  if (like.bend && steps > 1) {
    const bend = typeof like.bend === 'string' ? { to: like.bend, after: Math.ceil(steps / 2) } : { ...like.bend, after: Math.min(like.bend.after, steps - 1) }
    const made = { level, to: to.id, at: [0, 0] as Point, turn, length, width: like.width ?? WIDE, steps, bend, open: true, rails: true }
    const m = middleOf(made)
    return { ...made, at: [round(middle[0] - m[0]), round(middle[1] - m[1])] }
  }
  return { level, to: to.id, at: [round(middle[0] - (u * length) / 2), round(middle[1] - (v * length) / 2)], turn, length, width: like.width ?? WIDE, steps, open: true, rails: true }
}
export { middleOf }
/** What keeps stairs from being there, in words; null if nothing does. */
export function stairsWrong(b: Building, s: Omit<Stairs, 'id'>, id?: string, rooms: (level: string) => ReturnType<typeof cells>['cells'] = (l) => cells(linesOn(b, l)).cells): string | null {
  const [from, to] = [b.levels.find((l) => l.id === s.level), b.levels.find((l) => l.id === s.to)]
  if (!from || !to || from === to) return 'There is no floor for them to go to'
  if (s.turn % 90) return 'They can’t run at a slant yet'
  const boxes = piecesOf(s).map((p) => boxAround(stairsOver(p)))
  const [low, high] = [rooms(from.id), rooms(to.id)]
  const spots = boxes.flatMap((box) => [0.02, 0.25, 0.5, 0.75, 0.98].flatMap((i) => [0.1, 0.5, 0.9].map((k): Point => [box[0] + (box[2] - box[0]) * i, box[1] + (box[3] - box[1]) * k])).concat([0.1, 0.5, 0.9].flatMap((i) => [0.02, 0.98].map((k): Point => [box[0] + (box[2] - box[0]) * i, box[1] + (box[3] - box[1]) * k]))))
  const inside = (all: typeof low, p: Point) => all.some((c) => holds(c, p))
  if (!spots.every((p) => inside(low, p))) return 'They would go out through a wall'
  if (!spots.every((p) => inside(high, p))) return 'There is no floor above all of them'
  /** Whether a wall goes through the box, leaving out what only touches its side. */
  const crossed = (level: Level, [x0, z0, x1, z1]: Box) => edgesOn(b, level.id).some((e) => {
    if (e.open) return false
    const [p, q] = [b.corners[e.a], b.corners[e.b]]
    const n = Math.max(2, Math.ceil(far(p, q) / 0.25))
    return Array.from({ length: n + 1 }, (_, i) => i / n).some((k) => { const [x, z] = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; return x > x0 + 0.3 && x < x1 - 0.3 && z > z0 + 0.3 && z < z1 - 0.3 })
  })
  if (boxes.some((q) => crossed(to, q))) return `A wall is in their way ${to.basement ? 'below' : 'upstairs'}`
  /** Whether one can stand in front of an end of them, and not only against a wall. */
  const free = (level: Level, all: typeof low, [x, z]: Point, turn: number, way: number) => {
    const [u, v] = facing(turn)
    const [a, c]: [Point, Point] = [[x - v * (s.width / 2 - 0.3), z + u * (s.width / 2 - 0.3)], [x + v * (s.width / 2 - 0.3) + u * way * 2.2, z - u * (s.width / 2 - 0.3) + v * way * 2.2]]
    const ahead: Box = [Math.min(a[0], c[0]) - 0.3, Math.min(a[1], c[1]) - 0.3, Math.max(a[0], c[0]) + 0.3, Math.max(a[1], c[1]) + 0.3]
    return inside(all, [x + u * way * 2, z + v * way * 2]) && inside(all, [x + u * way * 0.5, z + v * way * 0.5]) && !crossed(level, ahead)
  }
  if (!free(from, low, s.at, s.turn, -1)) return 'There is no room in front of the first step'
  const last = piecesOf(s).at(-1)!
  const [u, v] = facing(last.turn)
  if (!free(to, high, [last.at[0] + u * last.length, last.at[1] + v * last.length], last.turn, 1)) return 'There is no room to step off at the top'
  for (const o of b.stairs) if (o.id !== id) {
    const over_ = piecesOf(o).map((p) => boxAround(stairsOver(p))).some((q) => boxes.some((box) => Math.min(box[2], q[2]) - Math.max(box[0], q[0]) > 0.1 && Math.min(box[3], q[3]) - Math.max(box[1], q[1]) > 0.1))
    // one flight over another is how it is mostly done, if both go the same way
    if (over_ && (bends(s) || bends(o) || o.level === s.level || o.turn !== s.turn || far(middleOf(o), middleOf(s)) > 1)) return 'Other stairs are in their way'
  }
  return null
}
/** Where stairs are meant to go: against the walls beside them, and the way around that works. The way they climb is only changed if nobody chose one. */
export function meantStairs(b: Building, level: string, p: Point, turn: number | null, like: Like = {}, id?: string, free = false): { stairs: Omit<Stairs, 'id'>; wrong: string | null } | null {
  let best: { stairs: Omit<Stairs, 'id'>; wrong: string | null; off: number } | null = null
  const next = over(b, level)
  if (!next) return null
  const walls = [level, next.id].flatMap((l) => edgesOn(b, l).filter((e) => !e.open).map((e) => ({ p: b.corners[e.a], q: b.corners[e.b], half: (b.walls.find((w) => w.id === e.of) as Wall).thick / 2 })))
  const known = new Map<string, ReturnType<typeof cells>['cells']>()
  const rooms = (l: string) => { const all = known.get(l) ?? cells(linesOn(b, l)).cells; known.set(l, all); return all }
  for (const way of turn === null ? [90, 270, 0, 180] : [turn]) {
    const deep = way % 180 === 0
    const k = deep ? 0 : 1 // across the flight
    const made = flight(b, level, p, way, like)
    if (!made) return null
    const box = boxAround(stairsOver(made))
    const against = (k: number) => {
      const [low, high, a, c] = [box[k], box[k + 2], box[1 - k], box[3 - k]]
      return free ? [] : walls.flatMap(({ p: s, q: t, half }) => {
      if (Math.abs(s[k] - t[k]) > 0.02 || Math.min(Math.max(s[1 - k], t[1 - k]), c) - Math.max(Math.min(s[1 - k], t[1 - k]), a) < 2) return []
        return [s[k] + half - low, s[k] - half - high]
      }).filter((n) => Math.abs(n) < 2.5).sort((x, y) => Math.abs(x) - Math.abs(y)).slice(0, 3)
    }
    // around a corner they go into one
    const ahead = bends(made) ? [...against(1 - k), 0] : [0]
    for (const [by, on] of [...against(k), 0].flatMap((by) => ahead.map((on) => [by, on]))) {
      const at: Point = [...p]
      at[k] = round(at[k] + by)
      if (on) at[1 - k] = round(at[1 - k] + on)
      else if (!free) at[1 - k] = Math.round(at[1 - k] * 4) / 4
      const stairs = flight(b, level, at, way, like)!
      const wrong = stairsWrong(b, stairs, id, rooms)
      const off = Math.abs(by) + Math.abs(on) + (wrong ? 100 : 0)
      if (!best || off < best.off) best = { stairs, wrong, off }
      if (!wrong) break
    }
  }
  return best
}
/** What was made for a flight goes with it: its boards, and the rails around its opening. now: null, if the flight goes. */
export function around(f: Form, b: Building, was: Stairs | null, now: Stairs | null): Form {
  const { put } = placing(b)
  let { things, rails } = f
  const q = was && boxAround(stairsOver(was))
  const at = (p: Point) => { const [x, z] = fromLot(b, p); return !!q && x > q[0] - 0.6 && x < q[2] + 0.6 && z > q[1] - 0.6 && z < q[3] + 0.6 }
  const levels = was ? [was.level, was.to] : []
  const boards = (t: Form['things'][number]) => t.kind === 'staircase' && levels[0] === t.level && at(t.at)
  const mine = (r: Form['rails'][number]) => levels.includes(r.level) && at(r.from) && at(r.to)
  const had = things.some(boards)
  if (was && now && was.turn === now.turn && was.length === now.length && was.width === now.width && was.steps === now.steps && was.bend?.to === now.bend?.to && was.bend?.after === now.bend?.after) {
    const [p, o] = [put(was.at), put(now.at)]
    const go = ([x, z]: Point): Point => [round(x + o[0] - p[0]), round(z + o[1] - p[1])]
    return { ...f, things: things.map((t) => (boards(t) ? { ...t, at: go(t.at) } : t)), rails: rails.map((r) => (mine(r) ? { ...r, from: go(r.from), to: go(r.to) } : r)) }
  }
  const railed = rails.some(mine)
  things = things.filter((t) => !boards(t))
  rails = rails.filter((r) => !mine(r))
  if (now) {
    if (railed) now.rails = true
    const [from, to] = [b.levels.find((l) => l.id === now.level)!, b.levels.find((l) => l.id === now.to)!]
    // it would close off whatever goes down under it
    const open = b.stairs.some((s) => s.to === now.level && within(stairsOver(s), middleOf(now)))
    if ((had || !was || was.bend) && !now.bend && !open && !now.low && now.high === undefined) things = [...things, { level: now.level, kind: 'staircase', at: put(middleOf(now)).map(round) as Point, size: [now.length, now.width, round(to.floor - from.floor)], turn: (((now.turn - 90 + b.turn) % 360) + 360) % 360, part: 'fixture' }]
  }
  return { ...f, things, rails }
}

// ---------- more than one building ----------
export type Kind = 'garage' | 'shed' | 'cabin'
export const KINDS: Record<Kind, { name: string; size: Point; floor: number; height: number; finish: string; pitch: number; holes: [Hole, side: 0 | 1 | 2 | 3, from: number, width?: number][] }> = {
  // sides: the back, the right, the front and the left, each from its first corner on, clockwise
  garage: { name: 'Garage', size: [22, 22], floor: 0.3, height: 9, finish: 'slab', pitch: 5, holes: [['garage', 2, 11], ['door', 1, 6], ['window', 3, 11], ['window', 0, 6], ['window', 0, 16]] },
  shed: { name: 'Shed', size: [12, 10], floor: 0.4, height: 7.6, finish: 'wide', pitch: 6, holes: [['double', 2, 6], ['window', 1, 5], ['window', 3, 5]] },
  cabin: { name: 'Guest house', size: [24, 18], floor: 0.6, height: 8.6, finish: 'plank', pitch: 7, holes: [['door', 2, 12], ['window', 2, 5], ['window', 2, 19], ['window', 0, 6], ['window', 0, 18], ['window', 1, 9], ['window', 3, 9]] },
}
/** The shell of a new building. Its openings are put in by the steps for those. */
export function blank(f: Form, kind: Kind, at: Point, turn: number): Building {
  const { name, size: [w, d], floor, height, finish, pitch } = KINDS[kind]
  const [id, level] = [named(f.buildings.map((b) => b.id), kind), named(levelsOf(f), `${kind} floor`)]
  const { sill, head, door } = f.buildings[0].usual
  const most = height - 0.5
  return {
    id, name: named(f.buildings.map((b) => b.name ?? ''), name), at: [round(at[0]), round(at[1])], turn, usual: { sill, head: Math.min(head, most), door: Math.min(door, most) }, levels: [{ id: level, name: 'Ground floor', floor, height }],
    corners: { a: [-w / 2, -d / 2], b: [w / 2, -d / 2], c: [w / 2, d / 2], d: [-w / 2, d / 2] },
    walls: [{ id: 'wall 1', level, path: ['a', 'b', 'c', 'd', 'a'], thick: 0.5 }], lines: [], openings: [], rooms: [{ id: 'room 1', level, at: [0, 0], name, finish }], stairs: [], roofs: [{ id: 'roof 1', level, kind: 'gable', pitch, eave: 1, meets: true }], trim: TRIM,
  }
}
export const sideStarts = (kind: Kind): number[] => { const [w, d] = KINDS[kind].size; return [0, w, w + d, 2 * w + d] }
/** The outer walls of a building on the plan of the lot. */
export function ringsOf(b: Building): Point[][] {
  const level = b.levels.find((l) => floorOf(b, l.id) === 'main')
  return level ? cells(linesOn(b, level.id)).around.map((q) => q.map(placing(b).put)) : []
}
/** What is wrong with where a building stands; null if nothing is. */
export function standsWrong(f: Form, id: string): string | null {
  const b = f.buildings.find((o) => o.id === id)
  if (!b) return null
  const mine = ringsOf(b)
  const edges = (q: Point[]) => q.map((p, i): [Point, Point] => [p, q[(i + 1) % q.length]])
  const side = (a: Point, c: Point, p: Point) => (c[0] - a[0]) * (p[1] - a[1]) - (c[1] - a[1]) * (p[0] - a[0])
  const meet = (q: Point[], o: Point[]) => q.some((p) => within(o, p)) || o.some((p) => within(q, p)) || edges(q).some(([a, c]) => edges(o).some(([s, t]) => side(a, c, s) * side(a, c, t) < 0 && side(s, t, a) * side(s, t, c) < 0))
  const others = [...f.buildings.filter((o) => o !== b).flatMap(ringsOf), ...(f.site.shed && f.site.shed.length > 2 ? [f.site.shed] : [])]
  // eaves need their room as well
  const near = (q: Point[], o: Point[]) => q.some((p) => edges(o).some(([a, c]) => beside(a, c, p)[1] < 2)) || o.some((p) => edges(q).some(([a, c]) => beside(a, c, p)[1] < 2))
  if (mine.some((q) => others.some((o) => meet(q, o)))) return 'Something stands there already'
  if (mine.some((q) => others.some((o) => near(q, o)))) return 'It needs two feet to the next one'
  if (mine.some((q) => fenceIn(f, q))) return 'A fence goes through there'
  if (mine.some((q) => treeIn(f, q))) return 'A tree stands there'
  const lot = f.site.lot
  if (lot && mine.some((q) => q.some((p) => !within(lot, p)))) return 'That is not on the lot any more'
  return null
}
/** How far a building has to step aside to stand well, if that is not far: whoever points a little too close to the house means beside it. */
export function aside(f: Form, id: string, most = 12): Point | null {
  if (!standsWrong(f, id)) return [0, 0]
  const at = (dx: number, dz: number) => standsWrong({ ...f, buildings: f.buildings.map((o) => (o.id === id ? { ...o, at: [o.at[0] + dx, o.at[1] + dz] as Point } : o)) }, id)
  for (let k = 0.5; k <= most; k += 0.5) for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!at(u * k, w * k)) return [u * k, w * k]
  return null
}
/** Takes a building somewhere else, with everything in it. */
export function moveBuilding(f: Form, was: Building, now: Building): Form {
  const [{ put }, levels, turn] = [placing(now), new Set(was.levels.map((l) => l.id)), now.turn - was.turn]
  const go = (p: Point): Point => put(fromLot(was, p)).map(round) as Point
  const spin = (t: number) => round((((t + turn) % 360) + 360) % 360)
  const mine = (o: { level: string }) => levels.has(o.level)
  return {
    ...f, things: f.things.map((t) => (mine(t) ? { ...t, at: go(t.at), turn: spin(t.turn) } : t)),
    devices: f.devices.map((d) => (mine(d) ? { ...d, at: go(d.at), turn: spin(d.turn), ...(d.spots && { spots: d.spots.map(go) }), ...(d.span && { span: [...go([d.span[0], d.span[1]]), ...go([d.span[2], d.span[3]]), d.span[4]] as typeof d.span }) } : d)),
    rails: f.rails.map((r) => (mine(r) ? { ...r, from: go(r.from), to: go(r.to) } : r)), solids: f.solids.map((s) => (mine(s) ? { ...s, outline: s.outline.map(go) } : s)),
  }
}
export const removeBuilding = (f: Form, id: string): Form => without({ ...f, buildings: f.buildings.filter((b) => b.id !== id) }, new Set(f.buildings.find((b) => b.id === id)!.levels.map((l) => l.id)))
