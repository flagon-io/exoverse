/**
 * Whether two blueprints are the same house: every wall, opening, step, roof and floor in the same place, however it is written down.
 * A home that is turned into the form is held against what it was before anybody gets to see it.
 */
import { beside, offEdge, within } from '../base/cells'
import type { Floor, Plan, Plane, Point } from './plan'

/** Half an inch. */
export const CLOSE = 0.5 / 12
export type Part = 'walls' | 'openings' | 'doors' | 'floors' | 'finishes' | 'stairs' | 'steps' | 'decks' | 'roofs' | 'gables' | 'rails' | 'paint' | 'things' | 'devices' | 'around' | 'more'
/** of: how many there were. off: how far the worst of those that were found is from where it was, in feet. lost, new: what is only in one of the two. */
export type Tally = { of: number; off: number; lost: number[]; extra: number }
const NAMES: Floor[] = ['base', 'main', 'up']
const flatten = (v: unknown): (number | string)[] => (Array.isArray(v) ? [v.length, ...v.flatMap(flatten)] : v && typeof v === 'object' ? Object.entries(v).filter(([, o]) => o !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).flatMap(([k, o]) => [k, ...flatten(o)]) : typeof v === 'number' ? [v] : [String(v)])
/** The largest difference of any number in two things, or Infinity if they aren't of a kind. */
export function apart(a: unknown, b: unknown): number {
  const [p, q] = [flatten(a), flatten(b)]
  if (p.length !== q.length) return Infinity
  let most = 0
  for (let i = 0; i < p.length; i++) {
    const [u, v] = [p[i], q[i]]
    if (typeof u === 'number' && typeof v === 'number') most = Math.max(most, Math.abs(u - v))
    else if (u !== v) return Infinity
  }
  return most
}
/** Pairs each of the one with the closest of the other. */
export function pair<A>(old: A[], now: A[], far: (a: A, b: A) => number): Tally {
  const left = new Set(now)
  const out: Tally = { of: old.length, off: 0, lost: [], extra: 0 }
  old.forEach((a, i) => {
    let [best, off]: [A | undefined, number] = [undefined, CLOSE]
    for (const b of left) { const d = far(a, b); if (d < off) [best, off] = [b, d] }
    if (best === undefined) return void out.lost.push(i)
    left.delete(best)
    out.off = Math.max(out.off, off)
  })
  out.extra = left.size
  return out
}

/** Every wall as the line it stands on, whichever list it is in, with its openings from its first end. */
export function wallsOf(plan: Plan, floor: Floor) {
  const { door, sill, head } = plan.house
  const f = plan.floors[floor]
  const holes = (gaps: number[][], windows: number[][], from: number) => [...gaps.map(([p, q, top = door]) => [p - from, q - from, 0, top, 0]), ...windows.map(([p, q, low = sill, top = head]) => [p - from, q - from, low, top, 1])].sort((p, q) => p[0] - q[0])
  type One = { a: Point; b: Point; thick: number; high: number; holes: number[][] }
  const one = (a: Point, b: Point, thick: number, high: number, all: number[][]): One => {
    if (a[0] < b[0] - 1e-3 || (Math.abs(a[0] - b[0]) < 1e-3 && a[1] <= b[1])) return { a, b, thick, high, holes: all }
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    return { a: b, b: a, thick, high, holes: all.map(([p, q, ...r]) => [long - q, long - p, ...r]).reverse() }
  }
  return [
    ...f.walls.map(([x1, z1, x2, z2, gaps, windows, thick]) => one([x1, z1], [x2, z2], thick / 17, 0, holes(gaps, windows, z1 === z2 ? x1 : z1))),
    // a wall reaches half of what it is thick past its ends, and one of these doesn't
    ...f.diag.map(([x1, z1, x2, z2, p, q]) => { const l = Math.hypot(x2 - x1, z2 - z1); const [u, v] = [((x2 - x1) / l) * 0.15, ((z2 - z1) / l) * 0.15]; return one([x1 + u, z1 + v], [x2 - u, z2 - v], 0.3, 0, q > p ? [[p - 0.15, q - 0.15, 0, door, 0]] : []) }),
    ...(f.free ?? []).map(([x1, z1, x2, z2, gaps, windows, thick, high = 0]) => one([x1, z1], [x2, z2], thick / 17, high, holes(gaps, windows, 0))),
  ]
}
const turnOff = (a: number, b: number) => Math.abs(((((a - b + 180) % 360) + 360) % 360) - 180) / 60 // a foot from the hinge, about
const heights = (faces: [Point[], Plane][], [x, z]: Point) => faces.filter(([q]) => within(q, [x, z])).map(([, [a, b, c]]) => a + b * x + c * z).sort((p, q) => p - q)
const boundsOf = (all: Point[][]) => { const q = all.flat(); return q.length ? [Math.min(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[0])), Math.max(...q.map((p) => p[1]))] : null }
/** Spots all over some shapes, and not on their edges. */
function* spots(all: Point[][], step: number): Generator<Point> {
  const box = boundsOf(all)
  if (!box) return
  for (let x = box[0] + 0.137; x < box[2]; x += step) for (let z = box[1] + 0.173; z < box[3]; z += step) yield [x, z]
}

/** Which faces of the one roof aren't there in the other: looked at from above, spot by spot. */
export function roofsApart(a: [Point[], Plane][], b: [Point[], Plane][]): { off: number; wrong: number } {
  let [off, wrong] = [0, 0]
  const all = [...a, ...b].map(([q]) => q)
  for (const p of spots(all, 0.43)) {
    if (all.some((q) => offEdge(q, p) < CLOSE)) continue
    const [u, v] = [heights(a, p), heights(b, p)]
    if (u.length !== v.length) { wrong++; continue }
    const d = u.reduce((m, h, i) => Math.max(m, Math.abs(h - v[i])), 0)
    if (d > CLOSE) wrong++
    else off = Math.max(off, d)
  }
  return { off, wrong }
}
/** What there is to stand on at a spot of a floor, and over it. */
export function groundAt(plan: Plan, floor: Floor, p: Point): [floor: number, ceiling: number | null] | null {
  const z = plan.house.zones[floor].find(([q]) => within(q, p))
  return z ? [z[1], !z[3] || within(z[3], p) ? z[2] : null] : null
}
export const finishAt = (plan: Plan, floor: Floor, p: Point) => plan.floors[floor].finishes.findLast(([, q]) => within(q, p))?.[0]
/** What the walls are painted beside a spot, and the board along their foot. Of two that lie over each other, the one at its height. */
export function paintAt(plan: Plan, floor: Floor, p: Point): [color: string, foot: string | null] | null {
  const here = plan.house.paint?.filter(([f, q]) => f === floor && within(q, p)) ?? []
  const y = groundAt(plan, floor, p)?.[0]
  const middle = (q: Point[]): Point => [0, 1].map((k) => (Math.min(...q.map((o) => o[k])) + Math.max(...q.map((o) => o[k]))) / 2) as Point
  const one = here.length > 1 ? (here.find(([, q]) => groundAt(plan, floor, middle(q))?.[0] === y) ?? here[0]) : here[0]
  return one ? [one[2], one[3] ?? null] : null
}
/** The spots of a floor where the two aren't the same. What is under a wall is nobody's concern. */
export function* unlike(a: Plan, b: Plan, floor: Floor): Generator<{ at: Point; what: 'floors' | 'finishes' | 'paint' }> {
  const walls = wallsOf(a, floor)
  const edges = [...a.house.zones[floor], ...b.house.zones[floor]].flatMap(([q, , , u]) => [q, u ?? []]).filter((q) => q.length)
  const more = [...a.floors[floor].finishes, ...b.floors[floor].finishes].map(([, q]) => q)
  const painted = [a, b].flatMap((o) => o.house.paint?.filter(([f]) => f === floor).map(([, q]) => q) ?? [])
  for (const p of spots([...edges, ...more], 0.47)) {
    if (walls.some((w) => beside(w.a, w.b, p)[1] < w.thick / 2 + 0.4) || edges.some((q) => offEdge(q, p) < CLOSE * 2)) continue
    const [u, v] = [groundAt(a, floor, p), groundAt(b, floor, p)]
    if (apart(u ?? 'none', v ?? 'none') > CLOSE) yield { at: p, what: 'floors' }
    if (!more.some((q) => offEdge(q, p) < CLOSE * 2) && finishAt(a, floor, p) !== finishAt(b, floor, p)) yield { at: p, what: 'finishes' }
    if (painted.length && u && !painted.some((q) => offEdge(q, p) < CLOSE * 2) && apart(paintAt(a, floor, p) ?? 'none', paintAt(b, floor, p) ?? 'none') > 0) yield { at: p, what: 'paint' }
  }
}

export function compare(a: Plan, b: Plan): Record<Part, Tally> {
  const add = (all: Tally[]): Tally => ({ of: all.reduce((s, t) => s + t.of, 0), off: Math.max(0, ...all.map((t) => t.off)), lost: all.flatMap((t) => t.lost), extra: all.reduce((s, t) => s + t.extra, 0) })
  const plain = <T,>(p: T[] | undefined, q: T[] | undefined) => pair(p ?? [], q ?? [], apart)
  const each = (of: (f: Floor) => Tally) => add(NAMES.map(of))
  const tagged = (plan: Plan, floor: Floor) => wallsOf(plan, floor).flatMap((w) => { const l = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1; const on = (d: number) => [w.a[0] + ((w.b[0] - w.a[0]) * d) / l, w.a[1] + ((w.b[1] - w.a[1]) * d) / l]; return w.holes.map(([p, q, ...r]) => [on(p), on(q), r]) })
  const unseen = NAMES.map((f) => { const n = { floors: 0, finishes: 0, paint: 0 }; for (const u of unlike(a, b, f)) n[u.what]++; return n })
  const [h, i] = [a.house, b.house]
  const steps = (p: Plan) => p.house.flights.map(([f, area, x0, from, x1, to, n, way]) => [way ?? 'x', f, [...area].sort((u, v) => u[0] - v[0] || u[1] - v[1]), x0, p.house.levels[from], x1, p.house.levels[to], n])
  const roofs = [...new Set([...Object.keys(h.roofs), ...Object.keys(i.roofs)])].map((k) => roofsApart(h.roofs[k] ?? [], i.roofs[k] ?? []))
  const { solids: _s, ...site } = a.site
  const { solids: _t, ...now } = b.site
  const rest = (p: Plan['house']): unknown[] => [p.basement, p.bay_window, p.lowered, p.slider, p.infill, p.wells, p.yard, p.cables, p.gutters, p.pipes, p.newels, p.sides, p.wider, p.skirts, p.facings, p.framed, p.model, p.clipped, [p.start], p.colors && [p.colors]].map((v, i): unknown => (v && (!Array.isArray(v) || v.length) ? [i, v] : null)).filter((v) => v)
  return {
    walls: each((f) => pair(wallsOf(a, f), wallsOf(b, f), (p, q) => Math.max(apart([p.a, p.b, p.high], [q.a, q.b, q.high]), Math.abs(p.thick - q.thick)))),
    openings: each((f) => pair(tagged(a, f), tagged(b, f), apart)),
    doors: each((f) => pair(a.floors[f].doors, b.floors[f].doors, ([n, x, z, w, c, o, y, s, j], [m, u, v, r, d, p, t, k, l]) => (n === m && s === k && !j === !l ? Math.max(Math.hypot(x - u, z - v), Math.abs(w - r), Math.abs(y - t), turnOff(c, d), turnOff(o, p)) : Infinity))),
    floors: { of: NAMES.reduce((s, f) => s + h.zones[f].length, 0), off: 0, lost: [], extra: unseen.reduce((s, u) => s + u.floors, 0) },
    finishes: { of: NAMES.reduce((s, f) => s + a.floors[f].finishes.length, 0), off: 0, lost: [], extra: unseen.reduce((s, u) => s + u.finishes, 0) },
    stairs: pair(steps(a), steps(b), apart), steps: plain(h.steps, i.steps), decks: plain<unknown>(h.outside, i.outside),
    roofs: { of: Object.values(h.roofs).flat().length, off: Math.max(0, ...roofs.map((r) => r.off)), lost: [], extra: roofs.reduce((s, r) => s + r.wrong, 0) },
    gables: plain(h.gables, i.gables), rails: plain(h.rails.map(tidyRail), i.rails.map(tidyRail)), 
    paint: { of: h.paint?.length ?? 0, off: 0, lost: [], extra: unseen.reduce((s, u) => s + u.paint, 0) },
    things: each((f) => plain<unknown>(a.floors[f].things, b.floors[f].things)),
    devices: each((f) => plain<unknown>(a.floors[f].devices, b.floors[f].devices)),
    around: add([plain(a.site.solids, b.site.solids), plain<unknown>(Object.entries(site).filter(([, v]) => v?.length), Object.entries(now).filter(([, v]) => v?.length)), plain(h.posts, i.posts)]),
    more: add([plain<unknown>(rest(h), rest(i)), plain(h.shaped.map(begun), i.shaped.map(begun)), each((f) => plain<unknown>([...a.floors[f].solids, ...a.floors[f].stairs, ...(a.floors[f].gone ?? [])], [...b.floors[f].solids, ...b.floors[f].stairs, ...(b.floors[f].gone ?? [])]))]),
  }
}
/** A window with a shape, with both of its outlines from the same corner on: which one they were begun at says nothing. */
const begun = ([layer, line, thick, ring, panes, way]: Plan['house']['shaped'][number]) => {
  const from = (q: Point[]) => { const k = q.reduce((m, p, i) => (p[1] < q[m][1] - 1e-3 || (p[1] < q[m][1] + 1e-3 && p[0] < q[m][0]) ? i : m), 0); return [...q.slice(k), ...q.slice(0, k)] }
  return [layer, line, thick, from(ring), panes.map(from), way ?? '']
}
const tidyRail = ([f, a, b, ...r]: Plan['house']['rails'][number]) => (a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]) ? [f, a, b, ...r] : [f, b, a, ...r])
export const same = (t: Tally) => !t.lost.length && !t.extra
