/**
 * What somebody puts around a house: fences with their gates, hedges, trees, bushes and beds. These are steps of building.ts like the
 * others. Doors, driveways and the walks stay free: a fence that goes across one gets a gate there, or a gap where cars go through, and
 * whatever can't have one says why it can't stand there. All spots are on the plan of the lot.
 */
import { areaOf, offEdge, round, within } from '../base/cells'
import { alongLine, cornersAt, type Fence, type FenceGate, stretches } from './fencing'
import type { Building, Form } from './form'
import { boxAround, floorOf, form } from './forming'
import type { Point } from './plan'
import { named, ringsOf } from './storeys'
import { exits, garagesOf, longOf, pretended, rounded, usualWalks, wantsWalks } from './walks'

export type Plant = Form['site']['plants'][number]
export type BedKind = 'border' | 'garden'
type Rect = { at: Point; size: [number, number]; turn: number }
/** What can be planted, and how wide it is by itself: half of it, in feet. */
export const PLANTS: Record<Exclude<Plant['kind'], 'street'>, { name: string; radius: number; most: number }> = {
  tree: { name: 'Tree', radius: 7, most: 18 }, spruce: { name: 'Spruce', radius: 5, most: 10 }, shrub: { name: 'Bush', radius: 1.8, most: 5 }, juniper: { name: 'Juniper', radius: 1.6, most: 4 },
}
export const BEDS: Record<BedKind, { name: string; high: number; least: number; most: number }> = {
  border: { name: 'Flower bed', high: 2.2, least: 2, most: 40 }, garden: { name: 'Raised bed', high: 1, least: 2, most: 12 },
}
const OFF_LOT = 'That is not on the lot any more'
const AT_WALL = 0.8 // a fence that ends this close to a wall is tied to it
const INSET = 0.5 // feet from the line: it is one's own fence

const far = (p: Point, q: Point) => Math.hypot(q[0] - p[0], q[1] - p[1])
const tidy = (p: Point): Point => [round(p[0]), round(p[1])]
const plus = (p: Point, q: Point, k = 1): Point => [p[0] + q[0] * k, p[1] + q[1] * k]
const inOrOff = (q: Point[], p: Point) => (within(q, p) ? 0 : offEdge(q, p))
const lineOff = (line: Point[], p: Point) => line.slice(1).reduce((least, b, i) => Math.min(least, near(line[i], b, p).off), Infinity)
function near(a: Point, b: Point, p: Point) {
  const l = far(a, b) ** 2 || 1
  const k = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l))
  const at = plus(a, [b[0] - a[0], b[1] - a[1]], k)
  return { at, off: far(at, p), k }
}
/** Spots along a line, a quarter of a foot apart. */
const spots = (a: Point, b: Point) => { const n = Math.max(1, Math.ceil(far(a, b) * 4)); return Array.from({ length: n + 1 }, (_, i) => plus(a, [b[0] - a[0], b[1] - a[1]], i / n)) }
const boxFrom = (mid: Point, out: Point, half: number, deep: number): Point[] => { const s: Point = [-out[1], out[0]]; return [plus(mid, s, half), plus(mid, s, -half), plus(plus(mid, s, -half), out, deep), plus(plus(mid, s, half), out, deep)] }

/** What has to stay free around a house, and what stands there. */
type Around = { walls: Point[][]; doors: Point[][]; drives: Point[][]; /** Where cars still have to get through on their way to the street. */ lanes: Point[][]; walks: { line: Point[]; width: number }[] }
const known = new WeakMap<Form, Around>()
export function around(f: Form): Around {
  const had = known.get(f)
  if (had) return had
  const { plan } = form(f)
  const walls = [...f.buildings.flatMap(ringsOf), ...(f.site.shed && f.site.shed.length > 2 ? [f.site.shed] : [])]
  const garages = garagesOf(plan, walls)
  const apron = f.site.apron && f.site.apron.length > 2 ? [f.site.apron] : []
  const all: Around = {
    walls,
    doors: exits(plan).map((e) => boxFrom(e.mid, e.out, Math.max(e.wide, 3) / 2 + 0.2, far(e.mid, e.at) + 3)),
    drives: [...apron, ...garages.map((g) => boxFrom(g.mid, g.out, g.half, 18))],
    lanes: [...apron, ...garages.map((g) => boxFrom(g.mid, g.out, g.half, g.out[1] > 0.7 ? 60 : 12))],
    walks: (f.site.walks ?? (wantsWalks(plan) ? usualWalks(plan, pretended(plan)) : [])).map((w) => ({ line: rounded(w.path, w.round ?? 0).line, width: w.width })),
  }
  known.set(f, all)
  return all
}
const lotOf = (f: Form, lot: Point[] | null) => f.site.lot ?? lot
const beyond = (lot: Point[] | null | undefined, q: Point[]) => !!lot && q.some((p) => inOrOff(lot, p) > 0.3)

// ---------- fences ----------
const without = new WeakMap<Form, Form>()
/** The same home before any fence was drawn: its walks go where they would without one. */
export function unfenced(f: Form): Form {
  if (!f.site.fencing) return f
  const had = without.get(f)
  if (had) return had
  const { fencing: _, ...site } = f.site
  const next = { ...f, site }
  without.set(f, next)
  return next
}
const heart = (f: Form): Point => { const q = ringsOf(f.buildings[0]).flat(); if (!q.length) return [0, 0]; const [a, b, c, d] = boxAround(q); return [(a + c) / 2, (b + d) / 2] }
/** To the side where the house is. */
export function opensIn(f: Form, path: Point[], at: number): 'left' | 'right' {
  const { at: p, dir: [u, v] } = alongLine(path, at)
  const c = heart(f)
  return (c[0] - p[0]) * v - (c[1] - p[1]) * u > 0 ? 'left' : 'right'
}
/** Where a line goes over a walk or a driveway: from, to, and whether cars go through. */
export function crossings(f: Form, path: Point[]): { from: number; to: number; cars: boolean }[] {
  const { lanes, walks } = around(f)
  const long = longOf(path)
  const n = Math.max(1, Math.ceil(long * 4))
  const found: { from: number; to: number; cars: boolean }[] = []
  const go = (is: (p: Point) => boolean, cars: boolean, more: number) => {
    let from: number | null = null
    for (let i = 0; i <= n + 1; i++) {
      const d = Math.max(0, (long * (i - 0.5)) / n) // halfway between the last spot and this one
      const on = i <= n && is(alongLine(path, (long * i) / n).at)
      if (on) from ??= d
      else if (from !== null) { found.push({ from: Math.max(0, from - more), to: Math.min(long, d + more), cars }); from = null }
    }
  }
  for (const q of lanes) go((p) => within(q, p), true, 0.5)
  for (const w of walks) go((p) => lineOff(w.line, p) < w.width / 2, false, 0.25)
  // what lies side by side goes through one opening
  return found.sort((a, b) => a.from - b.from).reduce<typeof found>((all, c) => { const last = all.at(-1); if (last && c.from < last.to + 1) { last.to = Math.max(last.to, c.to); last.cars ||= c.cars } else all.push({ ...c }); return all }, [])
}
/** With a gate wherever a walk goes through, and a gap for a driveway. The ones it has already stay. */
export function opened(f: Form, fence: Fence): Fence {
  const gates = [...(fence.gates ?? [])]
  const marks = cornersAt(fence.path)
  for (const c of crossings(f, fence.path)) {
    if (gates.some((g) => g.at - g.width / 2 < c.from + 0.6 && g.at + g.width / 2 > c.to - 0.6)) continue
    for (let i = gates.length; i--; ) if (gates[i].at + gates[i].width / 2 > c.from && gates[i].at - gates[i].width / 2 < c.to) gates.splice(i, 1)
    const width = round(Math.max(3, c.to - c.from))
    const at = round((c.from + c.to) / 2)
    const gap = c.cars || width > 8 || marks.slice(1, -1).some((m) => Math.abs(m - at) < width / 2)
    gates.push({ id: named(gates.map((g) => g.id), 'gate'), at, width, ...(gap ? { gap } : { swing: opensIn(f, fence.path, at) }) })
  }
  return gates.length ? { ...fence, gates: gates.sort((a, b) => a.at - b.at) } : fence
}
/** Every fence of a home, let through where a walk has come since. */
export function clearedWays(f: Form): Form {
  const all = f.site.fencing
  if (!all?.length) return f
  const next = all.map((o) => opened(f, o))
  return next.every((o, i) => o === all[i] || JSON.stringify(o) === JSON.stringify(all[i])) ? f : { ...f, site: { ...f.site, fencing: next } }
}
/** Another line for the same fence. A gate stays on its stretch, as far from the corner before it as it was, or where it was if the stretches are others. */
export function along(fence: Fence, path: Point[]): Fence {
  const line = path.map(tidy)
  if (!fence.gates?.length) return { ...fence, path: line }
  const [was, now] = [cornersAt(fence.path), cornersAt(line)]
  const gates = fence.gates.flatMap((g): FenceGate[] => {
    const { at, i } = alongLine(fence.path, g.at)
    const k = line.length === fence.path.length ? i : line.slice(1).map((b, j) => ({ j, off: near(line[j], b, at).off })).sort((a, b) => a.off - b.off)[0].j
    const want = line.length === fence.path.length ? now[k] + g.at - was[i] : now[k] + near(line[k], line[k + 1], at).k * (now[k + 1] - now[k])
    if (g.gap) return [{ ...g, at: round(want) }]
    const width = Math.min(g.width, now[k + 1] - now[k] - 0.2)
    return width < 2 ? [] : [{ ...g, width: round(width), at: round(Math.max(now[k] + width / 2 + 0.1, Math.min(now[k + 1] - width / 2 - 0.1, want))) }]
  })
  const { gates: _, ...rest } = fence
  return { ...rest, path: line, ...(gates.length && { gates }) }
}
/** Whether a fence runs through a shape, and not only up to it. */
export const fenceIn = (f: Form, q: Point[]) => (f.site.fencing ?? []).some((o) => stretches(o).some(([a, b]) => spots(a, b).some((p) => within(q, p) && offEdge(q, p) > 0.6)))
/** Whether the trunk of a tree is in a shape. */
export const treeIn = (f: Form, q: Point[]) => f.site.plants.some((p) => (p.kind === 'tree' || p.kind === 'spruce') && within(q, p.at))
/** Why a fence can't stand there; null if it can. */
export function noFence(f: Form, fence: Fence, lot: Point[] | null): string | null {
  if (longOf(fence.path) < 1) return 'Make it longer'
  if (beyond(lotOf(f, lot), fence.path.slice(1).flatMap((b, i) => spots(fence.path[i], b)))) return OFF_LOT
  const { walls, doors, walks } = around(f)
  const all = stretches(fence).flatMap(([a, b]) => spots(a, b))
  if (all.some((p) => walls.some((q) => within(q, p) && offEdge(q, p) > 0.6))) return 'That goes through a building'
  if (crossings(f, fence.path).some((c) => !c.cars && c.to - c.from > 14) && walks.length) return 'That runs along the walk'
  if (all.some((p) => doors.some((q) => within(q, p)))) return 'That is right in front of a door'
  const others = [...f.site.fences.flatMap((l) => l.slice(1).map((b, i): [Point, Point] => [l[i], b])), ...(f.site.fencing ?? []).filter((o) => o.id !== fence.id).flatMap((o) => stretches(o))]
  if (others.length && all.filter((p) => others.some(([a, b]) => near(a, b, p).off < 0.4)).length > 10) return 'There is a fence already'
  return null
}
/** Fences that are tied to a wall go on to where that wall is now. */
export function tied(was: Form, now: Form, id: string): Form {
  const all = now.site.fencing
  if (!all?.length) return now
  const rings = (f: Form) => { const b = f.buildings.find((o) => o.id === id); return b ? ringsOf(b) : [] }
  const [old, next] = [rings(was), rings(now)]
  const end = (p: Point, before: Point): Point => {
    if (!old.some((q) => offEdge(q, p) < AT_WALL)) return p
    const l = far(before, p) || 1
    const dir: Point = [(p[0] - before[0]) / l, (p[1] - before[1]) / l]
    const hits = next.flatMap((q) => q.flatMap((a, i) => {
      const c = q[(i + 1) % q.length]
      const [u, w]: Point[] = [[c[0] - a[0], c[1] - a[1]], [a[0] - before[0], a[1] - before[1]]]
      const x = dir[0] * u[1] - dir[1] * u[0]
      if (Math.abs(x) < 1e-6) return []
      const [t, k] = [(w[0] * u[1] - w[1] * u[0]) / x, (w[0] * dir[1] - w[1] * dir[0]) / x]
      return t > 0.5 && k >= -1e-6 && k <= 1 + 1e-6 ? [t] : []
    }))
    return hits.length ? tidy(plus(before, dir, Math.min(...hits))) : p
  }
  const fencing = all.map((o) => {
    const q = o.path
    const [a, b] = [end(q[0], q[1]), end(q[q.length - 1], q[q.length - 2])]
    return a === q[0] && b === q[q.length - 1] ? o : along(o, [a, ...q.slice(1, -1), b])
  })
  return fencing.some((o, i) => o !== all[i]) ? { ...now, site: { ...now.site, fencing } } : now
}
/** A shape made smaller by as much on every side. */
export function inset(q: Point[], by: number): Point[] {
  const ring = q.filter((p, i) => far(p, q[(i + 1) % q.length]) > 0.05)
  const side = areaOf(ring) > 0 ? 1 : -1
  const lines = ring.map((a, i) => { const b = ring[(i + 1) % ring.length]; const l = far(a, b); const d: Point = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { p: plus(a, [-d[1] * side, d[0] * side], by), d } })
  return lines.map((m, i) => {
    const o = lines.at(i - 1)!
    const x = o.d[0] * m.d[1] - o.d[1] * m.d[0]
    if (Math.abs(x) < 0.05) return tidy(m.p)
    return tidy(plus(o.p, o.d, ((m.p[0] - o.p[0]) * m.d[1] - (m.p[1] - o.p[1]) * m.d[0]) / x))
  })
}
/** The line of a fence along the lot: all the way around, or only around what is behind the house, from one of its side walls to the other. */
export function lotLine(f: Form, lot: Point[] | null, back: boolean): Point[] | null {
  const outline = lotOf(f, lot)
  if (!outline || outline.length < 3) return null
  const q = inset(outline, INSET)
  if (!back) return [...q, q[0]]
  const rings = ringsOf(f.buildings[0])
  if (!rings.length) return null
  const [, z0, , z1] = boxAround(rings.flat())
  const z = round(z1 - Math.min(8, (z1 - z0) * 0.35))
  const cut = (ring: Point[]) => ring.flatMap((a, i) => { const b = ring[(i + 1) % ring.length]; return a[1] > z !== b[1] > z ? [{ x: a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]), i }] : [] }).sort((a, b) => a.x - b.x)
  const walls = rings.flatMap(cut).map((c) => c.x)
  const [low, high] = [Math.min(...walls), Math.max(...walls)]
  const sides = cut(q)
  const [left, right] = [sides.findLast((c) => c.x < low - 1), sides.find((c) => c.x > high + 1)]
  if (!left || !right) return null
  // from the left one to the right one, on the side of the garden
  const way = (step: 1 | -1) => { const out: Point[] = []; for (let i = step > 0 ? left.i + 1 : left.i, n = 0; n < q.length; i += step, n++) { const k = ((i % q.length) + q.length) % q.length; out.push(q[k]); if (k === (step > 0 ? right.i : (right.i + 1) % q.length)) break } return out }
  const behind = [way(1), way(-1)].find((all) => all.length && all.every((p) => p[1] <= z + 0.01))
  return behind ? [[low, z], [left.x, z], ...behind, [right.x, z], [high, z]].map((p) => tidy(p as Point)) : null
}
/** With a gate in the wider of its two ends beside the house, if nothing goes through there yet. */
export function withGate(f: Form, fence: Fence): Fence {
  const marks = cornersAt(fence.path)
  const [first, last] = [marks[1], marks.at(-1)! - marks.at(-2)!]
  const [from, long] = first >= last ? [0, first] : [marks.at(-2)!, last]
  const at = round(from + long / 2)
  if (long < 5 || fence.gates?.some((g) => Math.abs(g.at - at) < long)) return fence
  return { ...fence, gates: [...(fence.gates ?? []), { id: named((fence.gates ?? []).map((g) => g.id), 'gate'), at, width: 3.5, swing: opensIn(f, fence.path, at) }].sort((a, b) => a.at - b.at) }
}
/** Room for a gate on the stretch it is pointed at: its middle, or null. */
export function gateRoom(fence: Fence, at: number, width: number, but?: string): number | null {
  const marks = cornersAt(fence.path)
  const { i } = alongLine(fence.path, at)
  const taken = (fence.gates ?? []).filter((g) => g.id !== but).map((g) => [g.at - g.width / 2 - 0.5, g.at + g.width / 2 + 0.5])
  let free = [[marks[i] + 0.1, marks[i + 1] - 0.1]]
  for (const [a, b] of taken) free = free.flatMap(([x, y]) => [[x, Math.min(y, a)], [Math.max(x, b), y]].filter(([u, v]) => v > u))
  const fits = free.filter(([a, b]) => b - a >= width - 1e-6).map(([a, b]) => Math.max(a + width / 2, Math.min(b - width / 2, at))).sort((a, b) => Math.abs(a - at) - Math.abs(b - at))
  return fits.length ? round(fits[0]) : null
}

// ---------- plants and beds ----------
/** How much room something needs where it comes out of the ground. */
const foot = (p: Plant) => (p.kind === 'shrub' || p.kind === 'juniper' ? p.radius * 0.8 : 0.9)
/** Why something can't grow there; null if it can. */
export function noPlant(f: Form, p: Plant, lot: Point[] | null): string | null {
  if (beyond(lotOf(f, lot), [p.at])) return OFF_LOT
  const { walls, doors, drives, walks } = around(f)
  const r = foot(p)
  if (walls.some((q) => within(q, p.at))) return 'That is in a building'
  if (p.kind !== 'shrub' && p.kind !== 'juniper' && walls.some((q) => offEdge(q, p.at) < 4)) return 'A tree needs four feet to the wall'
  if (doors.some((q) => inOrOff(q, p.at) < r)) return 'That is right in front of a door'
  if (drives.some((q) => inOrOff(q, p.at) < r)) return 'That is on the driveway'
  if (walks.some((w) => lineOff(w.line, p.at) < w.width / 2 + r)) return 'That is on the walk'
  if ((f.site.fencing ?? []).some((o) => stretches(o).some(([a, b]) => near(a, b, p.at).off < Math.min(r, 0.9)))) return 'A fence is there'
  return null
}
const cornersOf = ({ at: [x, z], size: [w, d], turn }: Rect): Point[] => { const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)]; return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [x + (u * c - v * s) / 2, z + (u * s + v * c) / 2]) }
export const bedOutline = (t: Form['things'][number]) => cornersOf({ at: t.at, size: [t.size[0], t.size[1]], turn: t.turn })
export const isBed = (t: Form['things'][number]) => t.kind === 'border' || t.kind === 'garden'
/** Why a bed can't be there; null if it can. but: itself, among the things. */
export function noBed(f: Form, bed: Rect, lot: Point[] | null, but?: number): string | null {
  const q = cornersOf(bed)
  if (beyond(lotOf(f, lot), q)) return OFF_LOT
  const { walls, doors, drives, walks } = around(f)
  const [n, m] = bed.size.map((s) => Math.max(2, Math.ceil(s * 2)))
  const on = (k: number, l: number): Point => { const [a, b, , d] = q; return [a[0] + (b[0] - a[0]) * k + (d[0] - a[0]) * l, a[1] + (b[1] - a[1]) * k + (d[1] - a[1]) * l] }
  const all = Array.from({ length: (n + 1) * (m + 1) }, (_, i) => on((i % (n + 1)) / n, Math.floor(i / (n + 1)) / m))
  if (all.some((p) => walls.some((o) => within(o, p) && offEdge(o, p) > 0.4))) return 'That is in a building'
  if (all.some((p) => doors.some((o) => within(o, p)))) return 'That is right in front of a door'
  if (all.some((p) => drives.some((o) => within(o, p)))) return 'That is on the driveway'
  if (all.some((p) => walks.some((w) => lineOff(w.line, p) < w.width / 2))) return 'That is on the walk'
  if (f.things.some((t, i) => i !== but && isBed(t) && all.some((p) => { const o = bedOutline(t); return within(o, p) && offEdge(o, p) > 0.1 }))) return 'There is a bed already'
  return null
}
/** A bed over what was drawn from corner to corner, with its front turned away from the house. */
export function bedOver(f: Form, kind: BedKind, a: Point, b: Point): Rect {
  const { least, most } = BEDS[kind]
  const step = kind === 'garden' ? 1 : 0.5
  const side = (k: 0 | 1) => Math.max(least, Math.min(most, Math.round(Math.abs(b[k] - a[k]) / step) * step))
  const [w, d] = [side(0), side(1)]
  const at = tidy([a[0] + (Math.sign(b[0] - a[0]) || 1) * (w / 2), a[1] + (Math.sign(b[1] - a[1]) || 1) * (d / 2)])
  const wall = around(f).walls.flatMap((q) => q.map((p, i) => near(p, q[(i + 1) % q.length], at))).sort((p, q) => p.off - q.off)[0]
  const out: Point = wall && wall.off > 1e-6 ? [at[0] - wall.at[0], at[1] - wall.at[1]] : [0, 1]
  const across = Math.abs(out[0]) > Math.abs(out[1])
  return { at, size: across ? [d, w] : [w, d], turn: across ? (out[0] < 0 ? 90 : 270) : out[1] < 0 ? 180 : 0 }
}
const ground = (f: Form): { b: Building; level: string; up: number } => { const b = f.buildings[0]; const l = b.levels.find((o) => floorOf(b, o.id) === 'main') ?? b.levels[0]; return { b, level: l.id, up: round(-l.floor) } }
export function addBed(f: Form, kind: BedKind, bed: Rect): Form {
  const { level, up } = ground(f)
  return { ...f, things: [...f.things, { level, kind, at: tidy(bed.at), size: [round(bed.size[0]), round(bed.size[1]), BEDS[kind].high], turn: bed.turn, ...(up && { up }), part: 'fixture' }] }
}
/** Takes a thing off. The others of its kind keep their numbers, by which layouts know them. */
export function removeThing(f: Form, i: number): Form {
  const t = f.things[i]
  if (!t) return f
  const off = new Set((f.gone ?? []).filter(([l, k]) => l === t.level && k === t.kind).map(([, , n]) => n))
  let n = 0
  for (const o of f.things.slice(0, i + 1)) if (o.level === t.level && o.kind === t.kind) { n++; while (off.has(n)) n++ }
  return { ...f, things: f.things.toSpliced(i, 1), gone: [...(f.gone ?? []), [t.level, t.kind, n]] }
}

// ---------- falling into place ----------
/** Where somebody means a corner of a fence to be. prev: the corner before it. */
export function meantFence(f: Form, p: Point, lot: Point[] | null, prev: Point | null, reach: number, but?: string): { p: Point; guides: [Point, Point][] } {
  const others = (f.site.fencing ?? []).filter((o) => o.id !== but)
  const corner = [...others.flatMap((o) => [o.path[0], o.path[o.path.length - 1]]), ...(lotOf(f, lot) ? inset(lotOf(f, lot)!, INSET) : [])].map((c) => ({ c, off: far(c, p) })).sort((a, b) => a.off - b.off)[0]
  if (corner && corner.off < reach) return { p: corner.c, guides: [] }
  const outline = lotOf(f, lot)
  const lines = [...around(f).walls, ...(outline ? [inset(outline, INSET)] : [])].flatMap((q) => q.map((a, i): [Point, Point] => [a, q[(i + 1) % q.length]])).concat(others.flatMap((o) => stretches(o)))
  const line = lines.map(([a, b]) => ({ a, b, ...near(a, b, p) })).sort((a, b) => a.off - b.off)[0]
  const free: Point = [Math.round(p[0] * 2) / 2, Math.round(p[1] * 2) / 2]
  const square = ([0, 1] as const).map((k) => (prev && Math.abs(p[k] - prev[k]) < reach ? prev[k] : null))
  if (line && line.off < reach) {
    // onto the line, and straight from the last corner if that is close as well
    for (const k of [0, 1] as const) if (square[k] !== null && Math.abs(line.b[k] - line.a[k]) > 0.05) { const t = (square[k]! - line.a[k]) / (line.b[k] - line.a[k]); if (t >= 0 && t <= 1) { const at = plus(line.a, [line.b[0] - line.a[0], line.b[1] - line.a[1]], t); if (far(at, p) < reach * 1.6) return { p: tidy(at), guides: [[prev!, at]] } } }
    return { p: tidy(line.at), guides: [] }
  }
  const at: Point = [square[0] ?? free[0], square[1] ?? free[1]]
  return { p: at, guides: prev && (square[0] !== null || square[1] !== null) ? [[prev, at]] : [] }
}

