/**
 * How the roofs of a level come together. Each part of a house has its own: gabled, hipped, lean-to, flat or none. Where two of them meet the
 * higher one shows and there is a valley; where one stands above the other a piece of wall closes the gap; and none is steeper than the
 * storey beside it leaves room for. Then what stands on them: dormers and skylights. internal/form/roofs.go does the same, in the same order.
 */
import { areaOf, type Cell, cells, holds, type Line, offEdge, round, spotIn, whole, within } from '../base/cells'
import type { Building, Level, Roof } from './form'
import { boxAround, cornersOf, eavesOf, linesOn, quadOf, roofing, roofOver, roomsOn, uncovered } from './forming'
import type { Plane, Point } from './plan'
import { type Cover, grown, slopes } from './slopes'

export type Faces = [Point[], Plane][]
/** A pane on a roof or in a dormer: its four corners, from the lowest on the left around. */
export type Pane = [x: number, z: number, y: number][]
/** What one roof is made of. least: the pitch it got, where the storey beside it leaves no room for the one that was asked for. wrong: what on it can't stand there. */
export type Laid = { roof: Roof; faces: Faces; ends: Cover['ends']; panes: Pane[]; base: number; rings: Point[][]; least?: number; wrong: { at: string; say: string }[]; failed?: boolean }

const OUT: Point[] = [[0, -1], [1, 0], [0, 1], [-1, 0]]
const SIDES = ['back', 'right', 'front', 'left'] as const
const EDGE = 0.45 // from the shingles down to the underside of an eave, with some air
const CLEAR = 0.4 // closer than this an eave would lie on the roof under it
const on = ([a, p, q]: Plane, [x, z]: Point) => a + p * x + q * z
const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
const edges = (q: Point[]): Line[] => q.map((p, i) => [p, q[(i + 1) % q.length]])
const far = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
/** The way out over an edge. */
const outOf = ([a, b]: Line): Point => { const l = far(a, b) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] }
const step = (p: Point, v: Point, k: number): Point => [p[0] + v[0] * k, p[1] + v[1] * k]
const squareOf = (q: Point[]) => { const c = cornersOf(boxAround(q)); return q.length === 4 && c.every((p) => q.some((o) => far(p, o) < 0.05)) ? c : null }

type Part = { roof: Roof; ring: Point[]; base: number; /** What each edge is against. */ against: ('storey' | 'part' | null)[]; /** How far it goes on past an edge that it has in common with the next one. */ reach: number[] }

/** Whether the roofs of a level are laid together. Those of a home that was opened from a plan each stay as they were drawn, until somebody works on them. */
export const together = (b: Building, level: string) => b.roofs.some((r) => r.level === level && r.kind !== 'faces' && r.name !== 'shed' && (!r.corners || r.meets || r.on || r.kind === 'shed' || r.kind === 'none'))

/** Every roof of a level, laid together; not the ones that were drawn by hand. */
export function lay(b: Building, level: Level, above = true): Laid[] {
  const all = b.roofs.filter((r) => r.level === level.id && r.kind !== 'faces' && r.name !== 'shed')
  const next = b.levels[b.levels.indexOf(level) + 1]
  const storey = next ? cells(linesOn(b, next.id)).around.map((q) => q.toReversed()) : []
  const over = (p: Point) => storey.some((q) => within(q, p))
  const top = level.floor + level.height
  const tall = b.rooms.some((r) => r.level === level.id && (r.floor ?? 0) + (r.height ?? level.height) > level.height + 0.01) ? roomsOn(b, level).rooms : []

  // ---------- which part of the house each of them is over ----------
  const parts: Part[] = []
  for (const roof of all) {
    const rings = roof.corners ? [quadOf(b, roof)].filter((q) => areaOf(q) > 4) : roof === all.find((r) => !r.corners) ? rest(b, level, above) : []
    for (const q of rings) {
      const ring = squareOf(q) ?? q
      // over a room with a high ceiling it begins higher up
      const more = tall.reduce((h, { room, cell }) => (within(ring, spotIn(cell)) ? Math.max(h, (room.floor ?? 0) + (room.height ?? level.height) - level.height) : h), 0)
      parts.push({ roof, ring, base: top + more + Math.max(0.05, roof.up ?? 0), against: [], reach: [] })
    }
  }
  for (const p of parts) for (const [i, e] of edges(p.ring).entries()) {
    const [m, n] = [mid(...e), outOf(e)]
    // only partly beside it, a slope goes on past its corner and there has to be an end to it
    if (over(step(m, n, 0.06)) && [0.06, 0.94].every((k) => over(step([e[0][0] + (e[1][0] - e[0][0]) * k, e[0][1] + (e[1][1] - e[0][1]) * k], n, 0.06)))) { p.against.push('storey'); p.reach.push(0); continue }
    const o = parts.find((o) => o !== p && within(o.ring, step(m, n, 0.06)))
    const all_ = !!o && [0.06, 0.3, 0.7, 0.94].every((k) => within(o.ring, step([e[0][0] + (e[1][0] - e[0][0]) * k, e[0][1] + (e[1][1] - e[0][1]) * k], n, 0.06)))
    const long = (k: number) => far(p.ring[(i + k + p.ring.length) % p.ring.length], p.ring[(i + k + 1 + p.ring.length) % p.ring.length])
    // the long side of a house slopes down to whatever is built on to it
    const joins = !!o && all_ && ['gable', 'hip'].includes(o.roof.kind) && ['gable', 'hip'].includes(p.roof.kind) && p.base < o.base + 0.5 && (p.ring.length !== 4 || p.roof.ridge !== undefined || long(0) <= Math.min(long(1), long(-1)) + 0.01 || sharesOne(p, parts))
    p.against.push(joins ? 'part' : null)
    p.reach.push(joins ? Math.max(...o!.ring.map((q) => (q[0] - m[0]) * n[0] + (q[1] - m[1]) * n[1])) / 2 : 0)
  }

  // ---------- each by itself, and as steep as the storey beside it lets it be ----------
  const made = parts.map((p) => {
    const asked = p.roof.pitch ?? 0
    const first = alone(p, asked)
    if (!first || !next || !asked || p.roof.kind === 'flat' || p.roof.kind === 'none') return { p, c: first, pitch: asked }
    const above = b.roofs.filter((r) => r.level === next.id && r.kind !== 'faces' && r.name !== 'shed')
    const eave = Math.max(0, ...above.map((r) => Math.max(...eavesOf(r))))
    const low = next.floor + next.height + 0.05 - Math.max(0, ...above.map((r) => ((r.kind === 'flat' || r.kind === 'none' ? 0 : (r.pitch ?? 0)) / 12) * Math.max(...eavesOf(r))))
    const slope = asked / 12
    const run = (q: Point) => first.faces.reduce((d, [f, pl]) => (within(f, q) || offEdge(f, q) < 0.05 ? Math.max(d, (on(pl, q) - p.base) / slope) : d), 0)
    let most = asked
    for (const e of storey.flatMap(edges)) {
      const spots = [e[0], e[1], mid(...e), ...first.faces.flatMap(([f]) => edges(f)).flatMap((l) => { const s = crossing(e, l); return s ? [s] : [] })]
      for (const s of spots) { const d = run(s); if (d > 0.01) most = Math.min(most, (12 * (low - EDGE - p.base)) / (d + eave)) }
    }
    // and below the windows up there, if that leaves a roof
    let sills = most
    for (const o of b.openings) {
      const w = b.walls.find((w) => w.id === o.wall)
      const sill = o.sill ?? (o.kind === 'window' ? b.usual.sill : 0)
      if (w?.level !== next.id || o.kind !== 'window' || sill < 0.6) continue
      for (const s of [o.at - o.width / 2, o.at, o.at + o.width / 2]) { const d = run(onPath(w.path.map((c) => b.corners[c]), s)); if (d > 0.01) sills = Math.min(sills, (12 * (next.floor + sill - EDGE - p.base)) / d) }
    }
    if (sills >= Math.min(2, most)) most = sills
    const pitch = most < asked - 1e-6 ? Math.max(0.5, Math.floor(most * 100) / 100) : asked
    return { p, c: pitch === asked ? first : alone(p, pitch), pitch }
  })

  // what is left beside a storey may have no roof of its own, and then the one of the whole house goes on around it
  if (above && next && made.some((m) => !m.c && !m.p.roof.corners)) return lay(b, level, false)

  // ---------- all of them together ----------
  const near = parts.some((p, i) => parts.some((o, j) => j > i && touches(boxAround(p.ring), boxAround(o.ring)))) || (storey.length > 0 && parts.some((p) => covered(p.ring, storey)))
  const laid = near ? meet(made.flatMap(({ p, c }) => (c ? [{ p, c }] : [])), storey, parts, top) : null
  return all.map((roof): Laid => {
    const mine = made.filter((m) => m.p.roof === roof)
    const out: Laid = { roof, faces: [], ends: [], panes: [], base: mine[0]?.p.base ?? top, rings: mine.map((m) => m.p.ring), wrong: [] }
    if (mine.some((m) => !m.c) || (roof.corners && !mine.length)) return { ...out, failed: true }
    const least = Math.min(...mine.map((m) => m.pitch))
    if (least < (roof.pitch ?? 0)) out.least = least
    for (const { p, c } of mine) {
      out.faces.push(...(laid ? laid.faces.get(p)! : c!.faces))
      // the walls go up to where it begins
      const knee = p.base > top + 0.3
      const ends = c!.ends.map((line) => line.map(([x, z, low, high]): [number, number, number, number] => [x, z, knee && Math.abs(low - round(p.base)) < 1e-3 ? round(top) : low, high]))
      out.ends.push(...ends)
      if (knee) for (const [i, [q, r]] of edges(p.ring).entries()) {
        const same = (l: Cover['ends'][number]) => [q, r].every((c) => l.some(([x, z]) => far([x, z], c) < 0.02))
        if (p.against[i] !== 'storey' && !ends.some(same)) out.ends.push([q, r].map(([x, z]) => [round(x), round(z), round(top), round(p.base)]))
      }
      if (laid) out.ends.push(...laid.ends.get(p)!)
    }
    return out
  })
}
/** A part that goes with all of one side against another one turns its ridge to it, whichever way it is longer. */
const sharesOne = (p: Part, all: Part[]) => {
  const [short, long] = [0, 1].map((k) => far(p.ring[k], p.ring[k + 1])).sort((a, b) => a - b)
  const own = edges(p.ring).filter((e) => { const [m, n] = [mid(...e), outOf(e)]; return all.some((o) => o !== p && within(o.ring, step(m, n, 0.06))) })
  return own.length === 1 && long < short * 1.6
}
const touches = (a: number[], b: number[]) => a[0] < b[2] + 3 && b[0] < a[2] + 3 && a[1] < b[3] + 3 && b[1] < a[3] + 3
/** Whether a storey stands in the middle of a shape, and not only beside it. */
const covered = (ring: Point[], storey: Point[][]) => storey.some((s) => cells([...edges(ring), ...edges(s)]).cells.some((c) => { const p = spotIn(c); return within(ring, p) && within(s, p) }))
/** Where two lines cross. */
function crossing([a, b]: Line, [c, d]: Line): Point | null {
  const [ux, uz, vx, vz] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]]
  const x = ux * vz - uz * vx
  if (Math.abs(x) < 1e-9) return null
  const [s, t] = [((c[0] - a[0]) * vz - (c[1] - a[1]) * vx) / x, ((c[0] - a[0]) * uz - (c[1] - a[1]) * ux) / x]
  return s >= 0 && s <= 1 && t >= 0 && t <= 1 ? [a[0] + ux * s, a[1] + uz * s] : null
}
function onPath(q: Point[], d: number): Point {
  for (let i = 1; i < q.length; i++) {
    const l = far(q[i - 1], q[i])
    if (d <= l || i === q.length - 1) return step(q[i - 1], [(q[i][0] - q[i - 1][0]) / (l || 1), (q[i][1] - q[i - 1][1]) / (l || 1)], d)
    d -= l
  }
  return q[0]
}
/** What no other roof of the level is over. A storey in the middle of it only stands in the way, and the roof goes around. */
export function rest(b: Building, level: Level, above = true): Point[][] {
  const left = (above ? uncovered(b, level) : null) ?? uncovered(b, level, false)
  return left ? left.map((o) => o.outline) : cells(linesOn(b, level.id)).around.map((q) => q.toReversed())
}

/** A part as if it stood by itself. Null: its walls have a shape that no roof can be worked out for. */
function alone({ roof: r, ring, base, against, reach }: Part, pitch: number): Cover | null {
  const eave = Math.max(...eavesOf(r))
  const own = eavesOf(r)
  const box = squareOf(ring)
  const out = ring.map((_, i) => (against[i] === 'storey' ? 0 : against[i] === 'part' ? reach[i] : box ? own[i] : eave))
  if (r.kind === 'none') return { faces: [], ends: [] }
  if (r.kind === 'flat') return { faces: [[grown(ring, out), [round(base), 0, 0]]], ends: [] }
  const slope = pitch / 12
  if (r.kind === 'shed') {
    // away from what it leans on
    const lean = against.findIndex((a) => a === 'storey')
    const away = lean < 0 ? OUT[2] : outOf(edges(ring)[lean])
    const falls = r.falls ? OUT[SIDES.indexOf(r.falls)] : lean < 0 ? away : ([-away[0], -away[1]] as Point)
    const [u, v] = [round(falls[0]), round(falls[1])]
    const low = Math.max(...ring.map((p) => p[0] * u + p[1] * v))
    const plane: Plane = [round(base + slope * low), -slope * u, -slope * v]
    const ends = edges(ring).flatMap(([a, b], i): Cover['ends'] => {
      const [h, k] = [on(plane, a), on(plane, b)]
      return against[i] === 'storey' || Math.max(h, k) < base + 0.02 ? [] : [[[...a, h], [...b, k]].map(([x, z, high]) => [round(x), round(z), round(base), round(high)])]
    })
    return { faces: [[grown(ring, out), plane]], ends }
  }
  const joins = against.map((a) => a === 'part')
  if (box && !against.includes('storey')) {
    // its ridge runs to the one it is built on to
    const shared = joins.flatMap((j, i) => (j ? [i] : []))
    const ridge = (r.kind === 'gable' ? r.ridge : undefined) ?? (shared.length && shared.every((i) => i % 2 === shared[0] % 2) ? (shared[0] % 2 ? 'x' : 'z') : undefined)
    const [x0, z0, x1, z1] = boxAround(ring)
    const ends = (ridge ? ridge === 'x' : x1 - x0 >= z1 - z0) ? [3, 1] : [0, 2]
    if (r.kind === 'gable' || !shared.length) {
      const eaves = own.map((e, i) => (joins[i] && ends.includes(i) ? reach[i] : e)) as [number, number, number, number]
      const { faces, gables } = roofOver([x0, z0, x1, z1], base, { ...r, pitch, ridge, eave: eaves })
      return { faces, ends: gables.map(([l]) => l).filter((_, k) => !joins[ends[k]]) }
    }
  }
  const leans = against.map((a) => a !== null)
  if (!leans.includes(false)) for (const [i, a] of against.entries()) if (a === 'part') [leans[i], out[i]] = [false, eave]
  return slopes(ring, base, pitch, out, leans, r.kind === 'gable') ?? slopes(ring, base, pitch, out, leans, false)
}

type Piece = { o: number; k: number; f: number; cell: Cell; spot: Point; high: number; /** Over its own part, or going on over the next. */ inside: boolean }
/** Lays them over each other: the highest shows, but an eave may hang over a lower roof. */
function meet(all: { p: Part; c: Cover }[], storey: Point[][], parts: Part[], top: number) {
  const flat = all.flatMap(({ c }, k) => c.faces.map(([shape, plane], f) => ({ k, f, shape, plane, box: boxAround(shape) })))
  const lines: Line[] = [...flat.flatMap((o) => edges(o.shape)), ...parts.flatMap((p) => edges(p.ring)), ...storey.flatMap(edges)]
  // where one goes through another
  flat.forEach((o, i) => { for (const u of flat.slice(i + 1)) if (u.k !== o.k) {
    const l = through(o.plane, u.plane, [Math.max(o.box[0], u.box[0]), Math.max(o.box[1], u.box[1]), Math.min(o.box[2], u.box[2]), Math.min(o.box[3], u.box[3])])
    if (l) lines.push(l)
  } })
  const kept: Piece[] = []
  for (const cell of cells(lines).cells) {
    const spot = spotIn(cell)
    if (storey.some((q) => within(q, spot))) continue
    const here = flat.flatMap((o, at): Piece[] => {
      if (!within(o.shape, spot)) return []
      const p = all[o.k].p
      const past = edges(p.ring).some((e, i) => p.against[i] === 'part' && within(p.ring, step(spot, outOf(e), -reachOf(spot, e) - 0.01)) && reachOf(spot, e) > 0)
      return [{ o: at, k: o.k, f: o.f, cell, spot, high: on(o.plane, spot), inside: within(p.ring, spot) || (past && parts.some((q) => q !== p && within(q.ring, spot))) }]
    })
    // an eave ends where it would come down on another roof, or into a room without one
    const lowest = Math.max(-Infinity, ...parts.filter((q) => within(q.ring, spot)).map((q) => q.base))
    kept.push(...here.filter((a, i) => !(!a.inside && a.high < lowest + 0.02) && !here.some((o, j) => (!a.inside && o.inside && Math.max(...cell.outline.map((p) => on(flat[a.o].plane, p) - on(flat[o.o].plane, p))) < CLEAR) || (o.high > a.high + 1e-6 || (o.high > a.high - 1e-6 && j < i)) && (o.inside || (!a.inside && o.high - a.high < CLEAR)))))
  }
  const faces = new Map(parts.map((p): [Part, Faces] => [p, []]))
  const ends = new Map(parts.map((p): [Part, Cover['ends']] => [p, []]))
  const inHouse = (p: Point) => parts.some((o) => within(o.ring, p))
  flat.forEach((o) => {
    const mine = kept.filter((c) => c.k === o.k && c.f === o.f)
    if (!mine.length) return
    const size = mine.reduce((s, { cell: c }) => s + areaOf(c.outline) + c.holes.reduce((h, q) => h - Math.abs(areaOf(q)), 0), 0)
    const { cells: rooms, around } = cells(mine.flatMap(({ cell: c }) => [c.outline, ...c.holes].flatMap(edges)))
    const inner = (q: Point[]) => { const p = spotIn({ outline: q, holes: [] }); return around.some((o) => o !== q && Math.abs(areaOf(o)) > Math.abs(areaOf(q)) && within(o, p)) }
    const rings = around.filter((q) => !inner(q)).map((q) => q.toReversed())
    // one that goes around something is cut open from there to its edge
    const gaps = rings.reduce((s, q) => s + areaOf(q), 0) < size + 0.05 ? [] : rooms.filter((c) => { const p = spotIn(c); return !mine.some((m) => holds(m.cell, p)) }).map((c) => c.outline)
    const one = rings.map((outline) => whole({ outline, holes: gaps.filter((q) => within(outline, spotIn({ outline: q, holes: [] }))).map((q) => q.toReversed()) }))
    faces.get(all[o.k].p)!.push(...one.map((q): Faces[number] => [q.map(([x, z]): Point => [round(x), round(z)]), o.plane]))
    // what is left open where it ends above another one
    for (const e of one.flatMap(edges)) {
      const n = outOf(e)
      const stops = [0, 1, ...flat.flatMap((u) => u.shape).concat(parts.flatMap((p) => p.ring), lines.flatMap((l) => { const c = crossing(e, l); return c ? [c] : [] })).flatMap((p) => { const [k, off] = alongOf(e, p); return off < 0.02 && k > 0.001 && k < 0.999 ? [k] : [] })].sort((a, b) => a - b)
      for (let i = 1; i < stops.length; i++) {
        const [s, t] = [stops[i - 1], stops[i]].map((k): Point => [e[0][0] + (e[1][0] - e[0][0]) * k, e[0][1] + (e[1][1] - e[0][1]) * k])
        if (far(s, t) < 0.05) continue
        const m = mid(s, t)
        const [here, there] = [step(m, n, -0.04), step(m, n, 0.04)]
        if (!mine.some((c) => c.inside && holds(c.cell, here)) || !inHouse(there) || storey.some((q) => within(q, there))) continue
        const other = kept.filter((c) => holds(c.cell, there))
        const most = other.toSorted((a, b) => b.high - a.high)[0]
        const under = (p: Point) => (most ? on(all[most.k].c.faces[most.f][1], p) : top)
        const [h, k] = [on(o.plane, s), on(o.plane, t)]
        if (Math.max(h - under(s), k - under(t)) < 0.04 || Math.min(h - under(s), k - under(t)) < -0.02) continue
        ends.get(all[o.k].p)!.push([[...s, under(s), h], [...t, under(t), k]].map((v) => v.map(round) as [number, number, number, number]))
      }
    }
  })
  return { faces, ends }
}
/** How far past an edge a spot is. */
const reachOf = (p: Point, e: Line) => { const n = outOf(e); return (p[0] - e[0][0]) * n[0] + (p[1] - e[0][1]) * n[1] }
function alongOf([a, b]: Line, p: Point): [number, number] {
  const [u, v] = [b[0] - a[0], b[1] - a[1]]
  const k = ((p[0] - a[0]) * u + (p[1] - a[1]) * v) / (u * u + v * v || 1)
  return [k, Math.hypot(p[0] - a[0] - u * k, p[1] - a[1] - v * k)]
}
/** The line where two planes are as high as each other, as much of it as is in a box. */
function through(a: Plane, b: Plane, [x0, z0, x1, z1]: number[]): Line | null {
  if (x1 - x0 < 0.01 || z1 - z0 < 0.01) return null
  const [c, p, q] = [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
  if (Math.hypot(p, q) < 1e-6) return null
  const spots: Point[] = []
  if (Math.abs(q) > 1e-9) for (const x of [x0, x1]) { const z = -(c + p * x) / q; if (z >= z0 - 1e-6 && z <= z1 + 1e-6) spots.push([round(x), round(z)]) }
  if (Math.abs(p) > 1e-9) for (const z of [z0, z1]) { const x = -(c + q * z) / p; if (x >= x0 - 1e-6 && x <= x1 + 1e-6) spots.push([round(x), round(z)]) }
  const [s] = spots
  const t = spots.toSorted((u, v) => far(v, s) - far(u, s))[0]
  return s && far(s, t) > 0.02 ? [s, t] : null
}

// ---------- what stands on them ----------
/** The least and the most that a dormer or a skylight can be. */
export const ROOM_ON = { dormer: { width: [2.5, 20], high: [2.5, 9] }, skylight: { width: [1, 12], high: [1, 14] } } as const
type On = NonNullable<Roof['on']>[number]
/** The shape of something on a slope, on the plan: what it covers there, its roof, its walls and its panes. Null: this has no slope for it. */
export function standing(o: On, plane: Plane): { covers: Point[]; faces: Faces; ends: Cover['ends']; panes: Pane[]; high: number; /** Where it stands, which has to be over the house. */ feet: Point[] } | null {
  const s = Math.hypot(plane[1], plane[2])
  const up: Point = s < 0.02 ? [0, -1] : [plane[1] / s, plane[2] / s]
  const side: Point = [-up[1], up[0]]
  const at = (u: number, v: number): Point => [o.at[0] + side[0] * u + up[0] * v, o.at[1] + side[1] * u + up[1] * v]
  const h = (u: number, v: number) => on(plane, at(u, v))
  const w = o.width / 2
  const to = ([x, z]: Point): Point => [round(x), round(z)]
  if (o.kind === 'skylight') {
    const l = o.high / Math.hypot(1, s) / 2
    const q: [number, number][] = [[-w, -l], [w, -l], [w, l], [-w, l]]
    return { covers: q.map(([u, v]) => at(u * 1.08, v * 1.08)), faces: [], ends: [], panes: [q.map(([u, v]) => [...to(at(u, v)), round(h(u, v) + 0.18)])], high: h(0, l) + 0.3, feet: [o.at] }
  }
  if (s < 0.12) return null
  // its front stands at `at`, its sides run back into the slope, and its own roof goes on until it meets that
  const [front, over] = [on(plane, o.at), 0.6]
  const eave = front + o.high
  const foot = -0.3 * s - 0.15
  const lit = (top: number): Pane[] => [[[-w + 0.45, front + 0.55], [w - 0.45, front + 0.55], [w - 0.45, top], [-w + 0.45, top]].map(([u, y]) => [...to(at(u, -0.3)), round(y)])]
  const planeOf = (base: number, du: number, dv: number): Plane => {
    // base at the middle of the front, rising by du to the side and by dv up the slope
    const [p, q] = [side[0] * du + up[0] * dv, side[1] * du + up[1] * dv]
    return [round(base - p * o.at[0] - q * o.at[1]), p, q]
  }
  const wall = (q: [u: number, v: number, high: number][]): Cover['ends'][number] => q.map(([u, v, high]) => [...to(at(u, v)), round(Math.min(high, h(u, v) + foot)), round(high)])
  if (o.top === 'shed') {
    const own = Math.min(s * 0.3, 0.25)
    const back = o.high / (s - own)
    return {
      covers: [at(-w - over, -over), at(w + over, -over), at(w + over, back), at(-w - over, back)],
      faces: [[[at(-w - over, -over), at(w + over, -over), at(w + over, back), at(-w - over, back)].map(to), planeOf(eave, 0, own)]],
      ends: [wall([[-w, 0, eave], [w, 0, eave]]), ...[-w, w].map((u) => wall([[u, 0, eave], [u, back, eave + own * back]]))], panes: lit(eave - 0.4), high: eave + own * back, feet: [at(-w, 0), at(w, 0)],
    }
  }
  const own = Math.max(0.4, Math.min(1, s))
  const [ridge, back] = [eave + own * w, (o.high + own * w) / s]
  const low = (o.high - own * over) / s
  return {
    covers: [at(-w - over, -over), at(w + over, -over), at(w + over, low), at(0, back), at(-w - over, low)],
    faces: [-1, 1].map((k): Faces[number] => [(k < 0 ? [at(-w - over, -over), at(0, -over), at(0, back), at(-w - over, low)] : [at(0, -over), at(w + over, -over), at(w + over, low), at(0, back)]).map(to), planeOf(ridge, -k * own, 0)]),
    ends: [wall([[-w, 0, eave], [0, 0, ridge], [w, 0, eave]]), ...[-w, w].map((u) => wall([[u, 0, eave], [u, o.high / s, eave]]))], panes: lit(eave - 0.25), high: ridge, feet: [at(-w, 0), at(w, 0)],
  }
}
/** All roofs of a building by their names, except for the ones that were drawn by hand. */
export function roofed(b: Building): Map<string, Laid> {
  const out = new Map<string, Laid>()
  const over: Faces = []
  for (const level of b.levels.toReversed()) {
    const mine = b.roofs.filter((r) => r.level === level.id)
    const laid = together(b, level.id) ? lay(b, level) : []
    for (const roof of mine) if (roof.kind !== 'faces' && !laid.some((l) => l.roof === roof)) {
      const c = roofing(b, roof)
      laid.push({ roof, faces: c?.faces ?? [], ends: c?.ends ?? [], panes: [], base: level.floor + level.height + (roof.up ?? 0.05), rings: [quadOf(b, roof)], wrong: [], ...(!c && { failed: true }) })
    }
    for (const l of laid) out.set(l.roof.id, furnish(l, over))
    over.push(...mine.flatMap((r) => (r.kind === 'faces' ? r.faces! : (out.get(r.id)?.faces ?? []))))
  }
  return out
}
/** Puts everything on a roof that was laid. over: the roofs above it, which it must not reach. */
export function furnish(laid: Laid, over: Faces) {
  const taken: Point[][] = []
  const more: Faces = []
  for (const o of laid.roof.on ?? []) {
    const wrong = (say: string) => void laid.wrong.push({ at: o.id, say })
    const face = laid.faces.find(([q]) => within(q, o.at))
    if (!face || !laid.rings.some((q) => within(q, o.at))) { wrong('There is no roof under this any more'); continue }
    const made = standing(o, face[1])
    if (!made) { wrong('A dormer needs a roof with a slope'); continue }
    const spots = made.covers.flatMap((p, i) => [p, mid(p, made.covers[(i + 1) % made.covers.length])])
    if (!spots.every((p) => within(face[0], p)) || !made.feet.every((p) => laid.rings.some((q) => within(q, p)))) { wrong('This doesn’t fit on the roof here'); continue }
    if (taken.some((q) => spots.some((p) => within(q, p)) || q.some((p) => within(made.covers, p)) || within(q, o.at))) { wrong('This is in the way of what is next to it'); continue }
    if (spots.some((p) => over.some(([q, pl]) => within(q, p) && on(pl, p) < made.high + EDGE && on(pl, p) > on(face[1], p)))) { wrong('The roof above is in the way of this'); continue }
    taken.push(made.covers.flatMap((p, i) => [p, mid(p, made.covers[(i + 1) % made.covers.length])]))
    more.push(...made.faces)
    laid.ends.push(...made.ends)
    laid.panes.push(...made.panes)
  }
  laid.faces.push(...more)
  return laid
}

/** Where the rain comes off a roof: the lowest edges of its slopes, if they hang over the ground. Each with its height, and the way out from it. */
export function eavesUnder(all: Map<string, Laid>, id: string): [Point, Point, high: number, out: Point][] {
  const own = all.get(id)!
  const rings = [...all.values()].filter((l) => l.roof.level === own.roof.level).flatMap((l) => l.rings)
  return own.faces.flatMap(([q, p]) => {
    const steep = Math.hypot(p[1], p[2])
    if (steep < 0.02) return []
    const low = Math.min(...q.map((c) => on(p, c)))
    return edges(q).flatMap((e): [Point, Point, number, Point][] => {
      const n = outOf(e)
      return far(...e) < 1.5 || e.some((c) => on(p, c) > low + 0.02) || rings.some((r) => within(r, step(mid(...e), n, -0.02)) && within(r, step(mid(...e), n, 0.1))) ? [] : [[e[0], e[1], round(low), [round(n[0]), round(n[1])]]]
    })
  })
}
