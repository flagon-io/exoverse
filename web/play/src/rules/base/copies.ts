/**
 * Copies of rooms and buildings, and both the other way around. These are steps of building.ts like the others: each makes a form of a form,
 * and what can't be done changes nothing. Whatever has a left and a right changes them: which way a door swings, the paint on the sides of
 * a wall, the slope of a roof, a porch beside its door. Furniture goes to the other side and turns with it, but a sofa stays the sofa it is.
 */
import { alongWall, alone, cornerAt, draw, type Edge, edgesOn, facing, flip, freshId, fromLot, into, mend, onWall, outsideOf, roomFor } from '../home/building'
import { beside, cells, holds, round, spotIn, within } from './cells'
import type { Building, Form, Opening, Roof, Room, Skin, Stairs, Wall } from '../home/form'
import { boxAround, floorOf, linesOn, placing, roomsOn } from '../home/forming'
import type { Point } from '../home/plan'
import { opensOut } from '../home/porches'
import { around, middleOf, named, over, piecesOf, pitless, removeLevel, ringsOf, stairsWrong, standsWrong } from '../home/storeys'
import { noFence } from '../home/yard'

/** The other way around first, right for left, and then turned, clockwise. */
export type Spin = { flip?: boolean; turn?: number }
/** What changes sides: 0 is right and left, 1 is front and back. */
export type Axis = 0 | 1
const ON = 0.05
const NEAR = 3 // what stands this close to a house belongs to it
const add = (p: Point, q: Point, k = 1): Point => [p[0] + q[0] * k, p[1] + q[1] * k]
const mid = (p: Point, q: Point): Point => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
const dot = (p: Point, q: Point) => p[0] * q[0] + p[1] * q[1]
const way = (p: Point, q: Point): Point => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l] }
const tidy = (p: Point): Point => [round(p[0]), round(p[1])]
/** A shape that a mirror turned inside out goes around the same way again, from the same corner. */
const around_ = ([p, ...q]: Point[]): Point[] => [p, ...q.reverse()]
const clean = (t: number) => round(((t % 360) + 360) % 360)
const middle = (q: Point[]): Point => { const [x0, z0, x1, z1] = boxAround(q); return [(x0 + x1) / 2, (z0 + z1) / 2] }
const other = { left: 'right', right: 'left' } as const
const turnedBy = ({ flip: f, turn = 0 }: Spin) => (t: number) => clean((f ? -t : t) + turn)
/** From around one spot to around another. */
function carry(from: Point, to: Point, { flip: f, turn = 0 }: Spin) {
  const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)]
  return ([x, z]: Point): Point => { const [u, v] = [(x - from[0]) * (f ? -1 : 1), z - from[1]]; return [to[0] + u * c - v * s, to[1] + u * s + v * c] }
}
/** Stairs that go around a corner go around the other one in a mirror. */
const bent = (s: Stairs, flipped: boolean): Pick<Stairs, 'bend'> => (s.bend && flipped ? { bend: { ...s.bend, to: s.bend.to === 'left' ? 'right' : 'left' } } : {})
const across = (k: Axis): Spin => (k ? { flip: true, turn: 180 } : { flip: true })

/** flipped: seen in a mirror. back: its wall runs the other way there. */
function opposite(o: Opening, flipped: boolean, back: boolean): Opening {
  const out = { ...o }
  if (o.doors) out.doors = o.doors.map((d) => ({ ...d, ...(back && { hinge: d.hinge === 'start' ? 'end' as const : 'start' as const }), ...(flipped !== back && { swing: other[d.swing], ...(d.off && { off: -d.off }) }) }))
  if (o.shape && back) out.shape = { ...o.shape, around: o.shape.around.map(([u, v]): Point => [-u || 0, v]), panes: o.shape.panes.map((q) => q.map(([u, v]): Point => [-u || 0, v])) }
  if (o.porch && flipped) out.porch = { ...o.porch, ...(o.porch.shift && { shift: -o.porch.shift }), ...(o.porch.down && o.porch.down !== 'front' && { down: other[o.porch.down] }) }
  return out
}

type Mine = { edge: Edge; /** Which of its sides look into the room. */ sides: { left: boolean; right: boolean } }
/** A room with every wall that it touches, on all sides and in the middle of it. */
function roomIn(b: Building, id: string) {
  const level = b.levels.find((l) => l.id === b.rooms.find((r) => r.id === id)?.level)
  const mine = level && roomsOn(b, level).rooms.find((r) => r.room.id === id)
  if (!level || !mine || mine.room.outline) return null
  const edges = edgesOn(b, level.id).flatMap((edge): Mine[] => {
    const [p, q] = [b.corners[edge.a], b.corners[edge.b]]
    const [m, [u, v]] = [mid(p, q), way(p, q)]
    const sides = { left: holds(mine.cell, add(m, [v, -u], 0.3)), right: holds(mine.cell, add(m, [-v, u], 0.3)) }
    return sides.left || sides.right ? [{ edge, sides }] : []
  })
  return { level, room: mine.room, cell: mine.cell, edges }
}
/** Whatever belongs to a level and lies in some place there goes somewhere else, or comes to stand there as well. */
type Goes = { is: (level: string, at: Point) => boolean; go: (p: Point) => Point; turn: (t: number) => number; level?: (id: string) => string }
const things = (all: Form['things'], { is, go, turn, level = (l) => l }: Goes, flipped: boolean) => all.map((t) => (is(t.level, t.at) ? { ...t, level: level(t.level), at: tidy(go(t.at)), turn: clean(turn(t.turn) + (flipped && t.kind === 'staircase' ? 180 : 0)) } : t)) // its boards climb to its right, not to its front
const devices = (all: Form['devices'], { is, go, turn, level = (l) => l }: Goes) => all.map((d) => (is(d.level, d.at) ? { ...d, level: level(d.level), at: tidy(go(d.at)), turn: turn(d.turn), ...(d.spots && { spots: d.spots.map((p) => tidy(go(p))) }), ...(d.span && { span: [...tidy(go([d.span[0], d.span[1]])), ...tidy(go([d.span[2], d.span[3]])), d.span[4]] as typeof d.span }) } : d))
const rails = (all: Form['rails'], { is, go, level = (l) => l }: Goes) => all.map((r) => (is(r.level, mid(r.from, r.to)) ? { ...r, level: level(r.level), from: tidy(go(r.from)), to: tidy(go(r.to)) } : r))
const solids = (all: Form['solids'], { is, go, level = (l) => l }: Goes) => all.map((s) => (is(s.level, middle(s.outline)) ? { ...s, level: level(s.level), outline: s.outline.map((p) => tidy(go(p))) } : s))
/** Only those that went, to be put beside the others. */
const fresh = <T,>(was: T[], now: T[]) => now.filter((o, i) => o !== was[i])
/** Names of their own for copied switches and lamps, which still know each other. What wasn't copied with them is still what it was. */
function renamed(f: Form, all: Form['devices'], doors: Map<string, string>): Form['devices'] {
  const taken = new Set(f.devices.map((d) => d.id))
  const ids = new Map(all.map((d) => { const id = named(taken, d.id); taken.add(id); return [d.id, id] }))
  return all.map((d) => ({ ...d, id: ids.get(d.id)!, ...(d.group && { group: ids.get(d.group) ?? d.group }), ...(d.works && { works: d.works.map((w) => ids.get(w) ?? w) }), ...(d.door && { door: doors.get(d.door) ?? d.door }) }))
}
const doorsIn = (f: Form, b?: Building) => new Set([...f.buildings.filter((o) => o.id !== b?.id), ...(b ? [b] : [])].flatMap((o) => o.openings.flatMap((e) => (e.doors ?? []).map((d) => d.name))))

// ---------- a room somewhere else ----------
/** Where the walls of a copy would be. at: its middle. */
export function shapeAt(b: Building, id: string, at: Point, spin: Spin): Point[] | null {
  const r = roomIn(b, id)
  return r && r.cell.outline.map(carry(middle(r.cell.outline), at, spin)).map(tidy)
}
/** Why a room can't be put there once more; null if it can. */
export function noRoomCopy(f: Form, b: Building, id: string, level: string, at: Point, spin: Spin): string | null {
  const to = b.levels.find((l) => l.id === level)
  const ring = shapeAt(b, id, at, spin)
  if (!to || !ring) return 'A room needs walls all around it to be copied'
  const lines = linesOn(b, to.id)
  const taken = cells(lines).cells
  const size = (q: Point[]) => { const [x0, z0, x1, z1] = boxAround(q); return Math.min(x1 - x0, z1 - z0) }
  if (cells([...lines, ...ring.map((p, i): [Point, Point] => [p, ring[(i + 1) % ring.length]])]).cells.some((c) => { const p = spotIn(c); return within(ring, p) && size(c.outline) > 0.3 && taken.some((o) => holds(o, p)) })) return 'There is a room already'
  const { put } = placing(b)
  const lot = f.site.lot
  if (lot && ring.some((p) => !within(lot, put(p)))) return 'That is not on the lot any more'
  // what stands beside the house counts as much as other houses
  const alone_ = { ...b, id: 'copy', walls: [{ id: 'w', level: to.id, path: ['0', ...ring.map((_, i) => `${(i + 1) % ring.length}`)], thick: 0.4 }], lines: [], corners: Object.fromEntries(ring.map((p, i) => [`${i}`, p])) }
  return floorOf(b, to.id) === 'main' ? standsWrong({ ...f, buildings: [...f.buildings.filter((o) => o.id !== b.id), alone_] }, 'copy') : null
}
/** Draws a room once more, with its doors and windows, its paint and all that is in it. Where walls are already they are shared. */
export function copyRoom(f: Form, b: Building, id: string, level: string, at: Point, spin: Spin): Form | null {
  const r = roomIn(b, id)
  if (!r || noRoomCopy(f, b, id, level, at, spin)) return null
  const [go, turn, flipped] = [carry(middle(r.cell.outline), at, spin), turnedBy(spin), !!spin.flip]
  const [before, had] = [edgesOn(b, level).map((e) => ({ open: e.open, p: b.corners[e.a], q: b.corners[e.b] })), cells(linesOn(b, level)).cells]
  /** What was there before the copy. */
  const old = (p: Point) => before.find((e) => beside(e.p, e.q, p)[1] < ON)
  const [corners, walls] = [{ ...b.corners }, new Map(b.walls.map((w) => [w.id, { ...w, path: [...w.path] }]))]
  const openings = b.openings.map((o) => ({ ...o }))
  const made = r.edges.map(({ edge, sides }) => { const [p, q] = [corners[edge.a], corners[edge.b]]; return { edge, sides, p: tidy(go(p)), q: tidy(go(q)), wall: walls.get(edge.of) } })
  for (const { p, q, wall, sides } of made) {
    const [m, [u, v]] = [mid(p, q), way(p, q)]
    // where there was no wall to the next room, there is one if nothing comes next
    const out: Point = sides.left !== flipped ? [-v, u] : [v, -u]
    if (wall || !had.some((c) => holds(c, add(m, out, 0.3)))) draw(b, level, p, q, { thick: wall?.thick, high: wall?.high })
    else if (!old(m)) b.lines.push({ id: freshId([...b.walls, ...b.lines, ...b.openings, ...b.rooms, ...b.stairs, ...b.roofs].map((o) => o.id), 'wall'), level, path: [cornerAt(b, level, p), cornerAt(b, level, q)] })
  }
  // paint: the side that looks in here, and the outside where it is the outside again
  const open = (p: Point) => !had.some((c) => holds(c, p))
  for (const { p, q, wall, sides, edge } of made) {
    if (!wall?.left && !wall?.right) continue
    const pieces = edgesOn(b, level).filter((e) => !e.open && [e.a, e.b].every((c) => beside(p, q, b.corners[c])[1] < ON)).map((e) => [e.a, e.b])
    for (const [a, c] of pieces) {
      const e = edgesOn(b, level).find((o) => !o.open && o.a === a && o.b === c)
      if (!e) continue
      const [here, was] = [mid(b.corners[a], b.corners[c]), mid(corners[edge.a], corners[edge.b])]
      const [u, v] = way(corners[edge.a], corners[edge.b])
      const along = dot(way(b.corners[a], b.corners[c]), way(p, q)) > 0
      for (const side of ['left', 'right'] as const) {
        const skin: Skin | undefined = wall[side]
        const beyond = add(was, side === 'left' ? [v, -u] : [-v, u], 0.3)
        if (!skin || (!sides[side] && (!!old(here) || !open(beyond) || !open(go(beyond))))) continue
        const now = edgesOn(b, level).find((o) => !o.open && o.a === a && o.b === c)!
        alone(b, { wall: now.of, i: now.i })[flipped === along ? other[side] : side] = skin
      }
    }
  }
  const [names, doors] = [doorsIn(f, b), new Map<string, string>()]
  for (const { edge, p, q, wall } of made) if (wall) for (const o of openings) {
    if (o.wall !== wall.id) continue
    const on = onWall({ ...b, corners }, wall, o.at)
    if (on.i !== edge.i) continue
    const spot = go(on.at)
    const e = edgesOn(b, level).find((t) => { const [k, off] = beside(b.corners[t.a], b.corners[t.b], spot); return !t.open && off < ON && k > 0 && k < 1 })
    const to = e && b.walls.find((w) => w.id === e.of)
    if (!e || !to) continue
    const there = old(spot)
    // the neighbor has its own doors to here, and no windows
    if (there && !there.open && (o.kind === 'window' || b.openings.some((t) => t.wall === to.id && onWall(b, to, t.at).i === e.i))) continue
    const from = alongWall(b, to, spot).from
    const place = roomFor(b, to, from, o.width)
    if (place === null || Math.abs(place - from) > 1) continue
    const next = { ...opposite(o, flipped, dot(way(p, q), way(b.corners[e.a], b.corners[e.b])) < 0), id: freshId([...b.walls, ...b.lines, ...b.openings, ...b.rooms, ...b.stairs, ...b.roofs].map((t) => t.id), 'opening'), wall: to.id, at: place }
    next.doors = next.doors?.map((d) => { const name = named(names, d.name); names.add(name); doors.set(d.name, name); return { ...d, name } })
    if (!next.doors) delete next.doors
    // a door to another room may lead outside now, and the other way around
    const outside = opensOut(next) && !!facing(b, next)
    if (!outside) delete next.porch
    else if (!next.porch) next.porch = { kind: 'step' }
    b.openings.push(next)
  }
  for (const c of new Set(made.flatMap(({ p, q }) => [p, q]).map((p) => Object.keys(b.corners).find((k) => edgesOn(b, level).some((e) => e.a === k || e.b === k) && Math.hypot(b.corners[k][0] - p[0], b.corners[k][1] - p[1]) < ON)))) if (c) mend(b, level, c)
  const room: Room = { ...r.room, id: freshId([...b.walls, ...b.lines, ...b.openings, ...b.rooms, ...b.stairs, ...b.roofs].map((t) => t.id), 'room'), level, at: tidy(go(r.room.at)), name: named(b.rooms.map((o) => o.name ?? ''), r.room.name ?? 'Room'), ...(r.room.under && { under: r.room.under.map((p) => tidy(go(p))) }) }
  b.rooms.push(room)
  let next = f
  const top = over(b, level)
  for (const s of b.stairs.filter((o) => o.level === r.level.id && holds(r.cell, middleOf(o)))) {
    const copy: Stairs = { ...s, id: freshId(b.stairs.map((o) => o.id), 'stairs'), level, to: top?.id ?? '', at: tidy(go(s.at)), turn: turn(s.turn), ...bent(s, flipped) }
    if (!top || stairsWrong(b, copy)) continue
    next = around(next, b, null, copy)
    b.stairs.push(copy)
  }
  const { put } = placing(b)
  const goes: Goes = { is: (l, p) => l === r.level.id && holds(r.cell, fromLot(b, p)), go: (p) => put(go(fromLot(b, p))), turn: (t) => clean(turn(t - b.turn) + b.turn), level: () => level }
  const loose = f.things.filter((t) => t.kind !== 'staircase')
  return {
    ...next, things: [...next.things, ...fresh(loose, things(loose, goes, flipped))], devices: [...next.devices, ...renamed(f, fresh(f.devices, devices(f.devices, goes)), doors)],
    solids: [...next.solids, ...fresh(f.solids, solids(f.solids, goes))],
  }
}

// ---------- a room the other way around ----------
/** Why a room can't change its sides where it is; null if it can. */
export function noRoomMirror(b: Building, id: string, k: Axis): string | null {
  const r = roomIn(b, id)
  if (!r) return 'A room needs walls all around it to be mirrored'
  const go = carry(middle(r.cell.outline), middle(r.cell.outline), across(k))
  if (![r.cell.outline, ...r.cell.holes].every((q) => q.map(go).every((p) => [r.cell.outline, ...r.cell.holes].some((o) => o.some((c, i) => beside(c, o[(i + 1) % o.length], p)[1] < ON))))) return 'Its walls aren’t the same on both sides. Copy it mirrored, or mirror the whole building'
  for (const s of b.stairs) if (s.level === r.level.id && holds(r.cell, middleOf(s))) {
    const wrong = stairsWrong(b, { ...s, at: tidy(go(s.at)), turn: turnedBy(across(k))(s.turn), ...bent(s, true) }, s.id)
    if (wrong) return `Its stairs can’t change sides. ${wrong}`
  }
  return slid(b, r, go, k) ? null : 'There is no room for its windows on the other side'
}
/** The openings in its outer walls that change places along them. Doors to other rooms stay, for those rooms do as well. */
function slid(b: Building, r: NonNullable<ReturnType<typeof roomIn>>, go: (p: Point) => Point, k: Axis): Opening[] | null {
  const all = cells(linesOn(b, r.level.id)).cells
  const outer = r.edges.filter(({ edge: e }) => !e.open && outsideOf(b, all, e) && Math.abs(way(b.corners[e.a], b.corners[e.b])[k]) > 0.999).map(({ edge }) => edge)
  const on = (w: string, i: number) => outer.some((e) => e.of === w && e.i === i)
  const mine = b.openings.filter((o) => { const w = b.walls.find((e) => e.id === o.wall)!; return w.level === r.level.id && on(w.id, onWall(b, w, o.at).i) })
  const now = { ...b, openings: b.openings.filter((o) => !mine.includes(o)) }
  for (const o of mine) {
    const w = b.walls.find((e) => e.id === o.wall)!
    const { at, dir } = onWall(b, w, o.at)
    const spot = go(at)
    const e = outer.find((t) => { const [n, off] = beside(b.corners[t.a], b.corners[t.b], spot); return off < ON && n > 0 && n < 1 })
    const to = e && b.walls.find((t) => t.id === e.of)
    if (!e || !to) return null
    const from = alongWall(b, to, spot).from
    const place = roomFor(now, to, from, o.width)
    if (place === null || Math.abs(place - from) > 1) return null
    // seen in the mirror its wall ran the other way
    now.openings = [...now.openings, { ...opposite(o, true, dot(dir, way(b.corners[e.a], b.corners[e.b])) > 0), wall: to.id, at: place }]
  }
  return b.openings.map((o) => now.openings.find((e) => e.id === o.id)!)
}
/** Changes the sides of a room between the walls that it has. */
export function mirrorRoom(f: Form, b: Building, id: string, k: Axis): Form | null {
  const r = roomIn(b, id)
  if (!r || noRoomMirror(b, id, k)) return null
  const c = middle(r.cell.outline)
  const [go, turn] = [carry(c, c, across(k)), turnedBy(across(k))]
  const openings = slid(b, r, go, k)!
  // the paint in here
  const skins = r.edges.filter(({ edge }) => !edge.open).flatMap(({ edge, sides }) => (['left', 'right'] as const).filter((s) => sides[s]).map((side) => ({ a: edge.a, b: edge.b, side, skin: (b.walls.find((w) => w.id === edge.of) as Wall)[side] })))
  const same = (p: Point, q: string) => Math.hypot(p[0] - b.corners[q][0], p[1] - b.corners[q][1]) < ON
  const swaps = skins.flatMap((s) => {
    const [p, q] = [go(b.corners[s.a]), go(b.corners[s.b])]
    const from = skins.find((o) => (same(p, o.a) && same(q, o.b) && o.side !== s.side) || (same(p, o.b) && same(q, o.a) && o.side === s.side))
    return from && JSON.stringify(from.skin) !== JSON.stringify(s.skin) ? [{ ...s, skin: from.skin }] : []
  })
  b.openings = openings
  for (const s of swaps) {
    const e = edgesOn(b, r.level.id).find((o) => o.a === s.a && o.b === s.b)!
    const w = alone(b, { wall: e.of, i: e.i })
    if (s.skin) w[s.side] = s.skin; else delete w[s.side]
  }
  const room = b.rooms.find((o) => o.id === id)!
  room.at = tidy(go(room.at))
  if (room.under) room.under = room.under.map((p) => tidy(go(p)))
  const { put } = placing(b)
  const goes: Goes = { is: (l, p) => l === r.level.id && holds(r.cell, fromLot(b, p)), go: (p) => put(go(fromLot(b, p))), turn: (t) => clean(turn(t - b.turn) + b.turn) }
  let next = f
  b.stairs = b.stairs.map((s) => {
    if (s.level !== r.level.id || !holds(r.cell, middleOf(s))) return s
    const now = { ...s, at: tidy(go(s.at)), turn: turn(s.turn), ...bent(s, true) }
    next = around(next, b, s, now)
    return now
  })
  const loose: Goes = { ...goes, is: (l, p) => goes.is(l, p) }
  return { ...next, things: next.things.map((t) => (t.kind === 'staircase' ? t : things([t], loose, true)[0])), devices: devices(next.devices, goes), solids: solids(next.solids, goes) }
}
/** The kinds of what stands in front of a door of a room, or on the stairs that come up into it, but didn't before. */
export function blocked(was: Form, now: Form, of: string, id: string): string[] {
  const [before, after] = [was, now].map((f) => {
    const b = f.buildings.find((o) => o.id === of)!
    const r = roomIn(b, id)
    if (!r) return new Set<number>()
    const free = [
      ...b.openings.filter((o) => o.kind !== 'window').flatMap((o) => {
        const w = b.walls.find((e) => e.id === o.wall)!
        const { at, dir, i } = onWall(b, w, o.at)
        const e = r.edges.find((m) => m.edge.of === w.id && m.edge.i === i)
        if (!e) return []
        const deep = 2.2
        return [e.sides.left ? 1 : 0, e.sides.right ? -1 : 0].filter((s) => s).map((s) => ({ at: add(at, [dir[1], -dir[0]], (s * deep) / 2), turn: (Math.atan2(dir[1], dir[0]) * 180) / Math.PI, w: o.width, d: deep }))
      }),
      ...b.stairs.filter((s) => s.to === r.level.id && holds(r.cell, middleOf(s))).flatMap(piecesOf).map((s) => ({ at: middleOf(s), turn: s.turn, w: s.width, d: s.length })),
    ]
    return new Set(f.things.flatMap((t, i) => (t.level !== r.level.id || t.up || t.size[2] < 0.15 || t.kind === 'staircase' || !holds(r.cell, fromLot(b, t.at)) || !free.some((q) => into(q, { at: fromLot(b, t.at), turn: t.turn - b.turn, w: t.size[0], d: t.size[1] })) ? [] : [i])))
  })
  return [...new Set([...after].filter((i) => !before.has(i)).map((i) => now.things[i].kind))]
}

// ---------- a whole building ----------
/** Its plan with right and left, or front and back, around a line through its middle. The roof of the shed, which a home that was opened from a plan has with the others, stays. */
function reflected(b: Building, k: Axis, c: Point): Building {
  const [go, turn] = [carry(c, c, across(k)), turnedBy(across(k))]
  const at = (p: Point) => tidy(go(p))
  const ring = (q: Point[]) => around_(q.map(at))
  const swap = (k ? { front: 'back', back: 'front', left: 'left', right: 'right' } : { left: 'right', right: 'left', front: 'front', back: 'back' }) as Record<string, Roof['falls']>
  const faces = (all?: Roof['faces']) => all?.map(([q, [a, x, z]]): (typeof all)[number] => [ring(q), k ? [round(a + 2 * c[1] * z), x, -z || 0] : [round(a + 2 * c[0] * x), -x || 0, z]])
  return {
    ...b,
    corners: Object.fromEntries(Object.entries(b.corners).map(([id, p]) => [id, at(p)])),
    walls: b.walls.map((w) => { const now = { ...w, path: [...w.path] }; flip(now); return now }),
    openings: b.openings.map((o) => opposite(o, true, false)),
    rooms: b.rooms.map((r) => ({ ...r, at: at(r.at), ...(r.outline && { outline: ring(r.outline) }), ...(r.under && { under: r.under.map(at) }) })),
    stairs: b.stairs.map((s) => ({ ...s, at: at(s.at), turn: turn(s.turn), ...bent(s, true) })),
    roofs: b.roofs.map((r) => (r.name === 'shed' ? r : {
      ...r, ...(r.falls && { falls: swap[r.falls] }), ...(r.faces && { faces: faces(r.faces) }), ...(r.last && { last: faces(r.last) }), ...(r.on && { on: r.on.map((o) => ({ ...o, at: at(o.at) })) }),
      ...(Array.isArray(r.eave) && { eave: (k ? [r.eave[2], r.eave[1], r.eave[0], r.eave[3]] : [r.eave[0], r.eave[3], r.eave[2], r.eave[1]]) as typeof r.eave }),
    })),
  }
}
/** The middle of a building on its own plan. */
export function heartOf(b: Building): Point {
  const level = b.levels.find((l) => floorOf(b, l.id) === 'main') ?? b.levels[0]
  const q = linesOn(b, level.id).flat()
  return q.length ? middle(q) : [0, 0]
}
const boxOf = ({ at: [x, z], turn, w, d }: { at: Point; turn: number; w: number; d: number }): Point[] => { const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)]; return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [x + (u * c - v * s) / 2, z + (u * s + v * c) / 2]) }
const gap = (p: Point[], q: Point[]) => {
  if (!p.length || !q.length) return Infinity
  if (p.some((o) => within(q, o)) || (p.length > 2 && q.some((o) => within(p, o)))) return 0
  const to = (a: Point[], o: Point[]) => Math.min(...a.flatMap((c) => o.map((e, i) => beside(e, o[(i + 1) % o.length], c)[1])))
  return Math.min(to(p, q), to(q, p))
}
/** What belongs to a building: everything on its floors. The first one shares them with the yard, so there it is what is in the house or at it. */
function belongs(f: Form, b: Building) {
  const levels = new Set(b.levels.map((l) => l.id))
  if (f.buildings[0].id !== b.id) return { box: (level: string | null, _: Point[]) => !!level && levels.has(level) }
  const rings = ringsOf(b)
  const others = [...f.buildings.slice(1).flatMap(ringsOf), ...(f.site.shed && f.site.shed.length > 2 ? [f.site.shed] : [])]
  const upper = new Set(b.levels.filter((l) => floorOf(b, l.id) !== 'main').map((l) => l.id))
  return { box: (level: string | null, q: Point[]) => (level !== null && !levels.has(level) ? false : level && upper.has(level) ? true : (() => { const own = Math.min(...rings.map((r) => gap(q, r))); return own < NEAR && others.every((r) => gap(q, r) >= own) })()) }
}
type Kept = NonNullable<Form['kept']>
/** What nobody can turn around in a home that was opened from a plan: the pieces of it that were kept. Those of its shed and its cellar don't count. */
export function drawnByHand(f: Form, b: Building): boolean {
  if (f.buildings[0].id !== b.id) return false
  const { house = {}, floors = {} } = (f.kept ?? {}) as Kept
  const { box } = belongs(f, b)
  const points = (o: unknown): Point[] => (Array.isArray(o) ? (o.length > 1 && typeof o[0] === 'number' && typeof o[1] === 'number' ? [[o[0], o[1]]] : o.flatMap(points)) : o && typeof o === 'object' ? Object.values(o).flatMap(points) : [])
  const hers = (all: unknown): boolean => (Array.isArray(all) ? all : [all]).some((o) => { const q = points(o); return q.length < 3 ? q.some((p) => box(null, [p])) : box(null, boxCorners(q)) })
  return Object.entries(house).some(([k, all]) => k !== 'basement' && k !== 'levels' && hers(all)) || Object.values(floors).some((l) => Object.values(l ?? {}).some((all) => Array.isArray(all) && all.length > 0))
}
const boxCorners = (q: Point[]): Point[] => { const [a, b, c, d] = boxAround(q); return [[a, b], [c, b], [c, d], [a, d]] }

/** Steps only know three ways up, so those to the left become slabs, one on the other. */
function stepsTo(s: Form['steps'][number], go: (p: Point) => Point): { step?: Form['steps'][number]; slabs?: Omit<Form['decks'][number], 'id'>[] } {
  const up: Point = { N: [0, -1], S: [0, 1], E: [1, 0] }[s.up] as Point
  const [o, p] = [go([0, 0]), go(up)]
  const to: Point = [Math.round(p[0] - o[0]), Math.round(p[1] - o[1])]
  const outline = s.outline.map((q) => tidy(go(q)))
  const square = Math.abs(p[0] - o[0] - to[0]) < 1e-3 && Math.abs(p[1] - o[1] - to[1]) < 1e-3
  const next = to[1] === -1 ? 'N' : to[1] === 1 ? 'S' : to[0] === 1 ? 'E' : null
  if (next && square) { const [a, b, c, d] = boxAround(outline); return { step: { ...s, up: next, outline: [[a, b], [c, b], [c, d], [a, d]] } } }
  const [x0, z0, x1, z1] = boxAround(s.outline)
  return {
    slabs: Array.from({ length: s.count }, (_, i) => {
      const [from, till] = [i / s.count, 1]
      const cut = (n: number) => (s.up === 'N' ? z1 - (z1 - z0) * n : s.up === 'S' ? z0 + (z1 - z0) * n : x0 + (x1 - x0) * n)
      const q: Point[] = s.up === 'E' ? [[cut(from), z0], [cut(till), z0], [cut(till), z1], [cut(from), z1]] : [[x0, cut(from)], [x1, cut(from)], [x1, cut(till)], [x0, cut(till)]]
      return { outline: q.map((e) => tidy(go(e))), height: round(s.low + ((s.high - s.low) * (i + 1)) / (s.count + 1)), under: s.low }
    }),
  }
}
/** What was laid by hand outside a building: decks, steps, posts and what grows at its walls. */
function outside(f: Form, b: Building) {
  const { box } = belongs(f, b)
  const first = f.buildings[0].id === b.id
  const hers = (q: Point[]) => first && box(null, q)
  return { decks: f.decks.filter((d) => hers(d.outline)), steps: f.steps.filter((s) => hers(s.outline)), posts: f.posts.filter((p) => hers([p.at])), plants: f.site.plants.filter((p) => (p.kind === 'shrub' || p.kind === 'juniper') && hers([p.at])) }
}
const boxed = (t: Form['things'][number]) => boxOf({ at: t.at, turn: t.turn, w: t.size[0], d: t.size[1] })

/** Why a building can't change its sides; null if it can. */
export const noMirror = (f: Form, b: Building): string | null => (!b.walls.length ? 'There is nothing here yet' : drawnByHand(f, b) ? 'Parts of this house are kept the way they were drawn, and can’t change sides' : null)
/** Changes right and left of a building, or front and back, where it stands. */
export function mirrorBuilding(f: Form, b: Building, k: Axis): { f: Form; b: Building } | null {
  if (noMirror(f, b)) return null
  const c = heartOf(b)
  const [go, turn, { put }] = [carry(c, c, across(k)), turnedBy(across(k)), placing(b)]
  const move = (p: Point) => put(go(fromLot(b, p)))
  const { box } = belongs(f, b)
  const goes: Goes = { is: (l, p) => box(l, [p]), go: move, turn: (t) => clean(turn(t - b.turn) + b.turn) }
  const own = outside(f, b)
  const steps = f.steps.map((s) => (own.steps.includes(s) ? stepsTo(s, move) : { step: s }))
  const ids = new Set(f.decks.map((d) => d.id))
  const slabs = steps.flatMap((s) => s.slabs ?? []).map((d) => { const id = named(ids, 'step'); ids.add(id); return { id, ...d } })
  const first = f.buildings[0].id === b.id
  const starts = first && ringsOf(b).some((q) => within(q, f.start.at))
  return {
    b: reflected(b, k, c),
    f: {
      ...pitless(f),
      things: f.things.map((t) => (box(t.level, boxed(t)) ? things([t], { ...goes, is: () => true }, true)[0] : t)), devices: devices(f.devices, goes), rails: rails(f.rails, goes), solids: solids(f.solids, goes),
      decks: [...f.decks.map((d) => (own.decks.includes(d) ? { ...d, outline: around_(d.outline.map((p) => tidy(move(p)))) } : d)), ...slabs],
      steps: steps.flatMap((s) => (s.step ? [s.step] : [])), posts: f.posts.map((p) => (own.posts.includes(p) ? { ...p, at: tidy(move(p.at)) } : p)),
      ...(starts && { start: { at: tidy(move(f.start.at)), turn: goes.turn(f.start.turn) } }),
      site: { ...f.site, plants: f.site.plants.map((p) => (own.plants.includes(p) ? { ...p, at: tidy(move(p.at)) } : p)), ...(first && f.site.house && { house: around_(f.site.house.map((p) => tidy(move(p)))) }) },
    },
  }
}
/** What came to stand in the way when a building changed its sides; null if nothing did. */
export function clash(was: Form, now: Form, id: string): string | null {
  const wrong = standsWrong(now, id)
  if (wrong && !standsWrong(was, id)) return wrong
  const runs = (f: Form) => { const b = f.buildings.find((o) => o.id === id)!; const others = [...f.buildings.filter((o) => o !== b).flatMap(ringsOf), ...(f.site.shed && f.site.shed.length > 2 ? [f.site.shed] : [])]; return outside(f, b).decks.some((d) => others.some((q) => gap(d.outline, q) < 0.01)) }
  if (runs(now) && !runs(was)) return 'Its deck runs into the building next to it now'
  const shut = (f: Form) => (f.site.fencing ?? []).some((o) => !!noFence(f, o, null))
  return shut(now) && !shut(was) ? 'A fence is in the way of a door now' : null
}
/** What isn't copied with a building, in words; null if all of it is. */
export function staysBehind(f: Form, b: Building): string | null {
  const all = [...(b.levels.some((l) => l.basement) ? ['its basement'] : []), ...(drawnByHand(f, b) ? ['what was drawn by hand'] : [])]
  return all.length ? `Without ${all.join(' and ')}` : null
}
export const noCopy = (f: Form, b: Building): string | null => (!b.walls.length ? 'There is nothing here yet' : f.buildings.length >= 20 ? 'Twenty buildings are as many as one lot can have' : null)
/** What leads to the street from the house, and nothing else does. */
const ONCE = new Set(['path', 'postbox', 'housenumber'])
/** Puts a building up once more, with everything in it. at: the middle of the new one. Only one building can have a basement. */
export function copyBuilding(f: Form, b: Building, at: Point, { flip: flipped, turn = 0 }: Spin): Form | null {
  if (noCopy(f, b)) return null
  const c = heartOf(b)
  const id = named(f.buildings.map((o) => o.id), b.id)
  const levels = new Map<string, string>()
  const taken = new Set(f.buildings.flatMap((o) => o.levels.map((l) => l.id)))
  for (const l of b.levels) { const name = named(taken, l.id); taken.add(name); levels.set(l.id, name) }
  const [names, doors] = [doorsIn(f), new Map<string, string>()]
  const to = (l: string) => levels.get(l) ?? l
  const seen = flipped ? reflected(b, 0, c) : b
  const spun = clean(b.turn + turn)
  const o = placing({ ...b, at: [0, 0], turn: spun }).put(c)
  const made: Building = {
    ...seen, id, name: named(f.buildings.map((e) => e.name ?? 'House'), b.name ?? 'House'), at: tidy([at[0] - o[0], at[1] - o[1]]), turn: spun, corners: { ...seen.corners }, levels: b.levels.map((l) => ({ ...l, id: to(l.id) })),
    walls: seen.walls.map((w) => ({ ...w, level: to(w.level), path: [...w.path] })), lines: seen.lines.map((w) => ({ ...w, level: to(w.level), path: [...w.path] })), rooms: seen.rooms.map((r) => ({ ...r, level: to(r.level) })),
    openings: seen.openings.map((e) => ({ ...e, ...(e.doors && { doors: e.doors.map((d) => { const name = named(names, d.name); names.add(name); doors.set(d.name, name); return { ...d, name } }) }) })),
    stairs: seen.stairs.map((s) => ({ ...s, level: to(s.level), to: to(s.to) })), roofs: seen.roofs.filter((r) => r.name !== 'shed').map((r) => ({ ...r, level: to(r.level) })),
  }
  const [mirror, { put }] = [flipped ? carry(c, c, { flip: true }) : (p: Point) => p, placing(made)]
  const go = (p: Point) => put(mirror(fromLot(b, p)))
  const { box } = belongs(f, b)
  const goes: Goes = { is: (l, p) => box(l, [p]), go, turn: (t) => clean((flipped ? -(t - b.turn) : t - b.turn) + spun), level: to }
  const own = outside(f, b)
  const ids = new Set(f.decks.map((d) => d.id))
  const called = <T extends object>(d: T, kind: string) => { const name = named(ids, kind); ids.add(name); return { ...d, id: name } }
  const steps = own.steps.map((s) => stepsTo(s, go))
  const walked = new Set(f.steps.map((s) => s.id))
  let next: Form = {
    ...f, buildings: [...f.buildings, made],
    things: [...f.things, ...f.things.filter((t) => !ONCE.has(t.kind) && box(t.level, boxed(t))).map((t) => things([t], { ...goes, is: () => true }, !!flipped)[0])],
    devices: [...f.devices, ...renamed(f, fresh(f.devices, devices(f.devices, goes)), doors)], rails: [...f.rails, ...fresh(f.rails, rails(f.rails, goes))], solids: [...f.solids, ...fresh(f.solids, solids(f.solids, goes))],
    decks: [...f.decks, ...own.decks.map((d) => called({ ...d, outline: d.outline.map((p) => tidy(go(p))) }, d.id)), ...steps.flatMap((s) => s.slabs ?? []).map((d) => called(d, 'step'))],
    steps: [...f.steps, ...steps.flatMap((s) => (s.step ? [s.step] : [])).map((s) => { const name = named(walked, s.id); walked.add(name); return { ...s, id: name } })],
    posts: [...f.posts, ...own.posts.map((p) => ({ ...p, at: tidy(go(p.at)) }))],
  }
  const cellar = made.levels.find((l) => l.basement)
  // its hole in the ground stays with the first one, which has it
  if (cellar) next = { ...removeLevel(next, made, cellar.id)!, ...(f.kept && { kept: f.kept }) }
  return next
}
