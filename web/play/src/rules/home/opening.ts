/**
 * Opens a blueprint: makes the form of it that can be edited. Nothing is ever lost or moved without a word: what comes out is built again
 * and held against what went in, and any part that isn't the same within half an inch stays as it was, listed in `kept` or as a shape of
 * its own, until somebody replaces it.
 */
import { apart, CLOSE, finishAt, groundAt, paintAt, pair, roofsApart, unlike, wallsOf } from './alike'
import { cells, holds, type Line, offEdge, round, spotIn, whole, within } from '../base/cells'
import type { Box } from './craft'
import type { Building, Form, Kept, Leaf, Level, Opening, Roof, Room, Stairs } from './form'
import { boxAround, cornersOf, FLOOR_NAMES, floorAt, form, railsOf, roofOver, roomsOn, stairsOver, wayOf } from './forming'
import { type Floor, FLOORS, type Plan, type Plane, type Point } from './plan'
import type { Hung } from './walks'

const NAME: Record<Floor, string> = { base: 'Basement', main: 'Main floor', up: 'Upstairs' }
/** What stayed as it was: a part of the house, on which level, and how many of them. */
export type Left = { what: string; level?: string; many: number }
type Faces = [Point[], Plane][]

const most = <T,>(all: [T, number][]): T | undefined => {
  const by = new Map<T, number>()
  for (const [k, n] of all) by.set(k, (by.get(k) ?? 0) + n)
  return [...by].sort((a, b) => b[1] - a[1])[0]?.[0]
}
const span = (q: Point[]) => { const b = boxAround(q); return (b[2] - b[0]) * (b[3] - b[1]) }

export function open(plan: Plan): { form: Form; left: Left[] } {
  const { house, floors, site } = plan
  const b: Building = { id: 'house', at: [0, 0], turn: 0, usual: { sill: house.sill, head: house.head, door: house.door }, levels: [], corners: {}, walls: [], lines: [], openings: [], rooms: [], stairs: [], roofs: [] }
  const kept = { house: {} as Record<string, unknown>, floors: {} as Record<string, Record<string, unknown>>, site: {} }
  const keep = (key: string, value: unknown, floor?: Floor) => void ((floor ? (kept.floors[floor] ??= {}) : kept.house)[key] = value)
  const here = FLOOR_NAMES.filter((k) => k === 'main' || house.zones[k].length || Object.values(floors[k]).some((v) => v.length) || house.flights.some((f) => f[0] === k) || house.rails.some((r) => r[0] === k))
  for (const k of here) {
    const zones = house.zones[k]
    const floor = most(zones.map((q) => [q[1], span(q[0])])) ?? { base: -8, main: 1, up: 11 }[k]
    b.levels.push({ id: k, name: NAME[k], floor: round(floor), height: round(most(zones.filter((q) => q[1] === floor).map((q) => [round(q[2] - q[1]), span(q[0])])) ?? 9), ...(k === 'base' && { basement: true }) })
  }
  const levelOf = (k: Floor) => b.levels.find((l) => l.id === k)!

  // ---------- stairs ----------
  const over: Record<Floor, Point[][]> = { base: [], main: [], up: [] }
  house.flights.forEach(([k, area, x0, from, x1, to, steps, way], i) => {
    const [low, high, box] = [house.levels[from], house.levels[to], boxAround(area)]
    const level = levelOf(k)
    const next = b.levels[b.levels.indexOf(level) + 1]
    const s: Stairs = {
      id: `stairs ${i + 1}`, level: k, to: next && Math.abs(next.floor - high) < 3 ? next.id : k,
      at: way ? [round((box[0] + box[2]) / 2), round(x0)] : [round(x0), round((box[1] + box[3]) / 2)], turn: way ? (x1 > x0 ? 180 : 0) : x1 > x0 ? 90 : 270, length: round(Math.abs(x1 - x0)), width: round(way ? box[2] - box[0] : box[3] - box[1]), steps,
    }
    if (Math.abs(low - level.floor) > 1e-3) s.low = round(low - level.floor)
    if (s.to === k || Math.abs(high - next.floor) > 1e-3) s.high = round(high - level.floor)
    // it cuts its own opening if there is neither a ceiling over it nor a floor
    const q = stairsOver(s)
    const inner = [0.1, 0.3, 0.5, 0.7, 0.9].flatMap((u) => [0.15, 0.5, 0.85].map((v): Point => [box[0] + (box[2] - box[0]) * u, box[1] + (box[3] - box[1]) * v]))
    if (s.to !== k && inner.every((p) => { const g = groundAt(plan, k, p); return g && g[1] === null && !groundAt(plan, s.to as Floor, p) })) { s.open = true; over[k].push(q); over[s.to as Floor].push(q) }
    b.stairs.push(s)
  })

  // ---------- walls ----------
  const names = new Set<string>()
  const called = (base: string) => { let i = 1; while (names.has(`${base} ${i}`)) i++; names.add(`${base} ${i}`); return `${base} ${i}` }
  const holes: { floor: Floor; opening: Opening; a: Point; u: Point; line: number; from: number }[] = []
  for (const k of here) corners(k)
  function corners(k: Floor) {
    const walls = wallsOf(plan, k).map((w) => { const long = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); return { ...w, long, u: [(w.b[0] - w.a[0]) / long, (w.b[1] - w.a[1]) / long] as Point } }).filter((w) => w.long > 0.02)
    const spots: { id: string; at: Point }[] = []
    const corner = (p: Point) => {
      const old = spots.find((s) => Math.hypot(s.at[0] - p[0], s.at[1] - p[1]) < 0.02)
      if (old) return old
      const id = `${k} ${spots.length + 1}`
      spots.push({ id, at: [round(p[0]), round(p[1])] })
      return spots.at(-1)!
    }
    /** Where the lines of two walls cross, along each of them. */
    const cross = (v: (typeof walls)[number], w: (typeof walls)[number]): [number, number] | null => {
      const c = v.u[0] * w.u[1] - v.u[1] * w.u[0]
      if (Math.abs(c) < 0.05) return null
      const [x, z] = [w.a[0] - v.a[0], w.a[1] - v.a[1]]
      return [(x * w.u[1] - z * w.u[0]) / c, (x * v.u[1] - z * v.u[0]) / c]
    }
    const ends = walls.map((v): [number, number] => {
      // where each end belongs: on the middle of the wall it runs into, even if it stops at its face
      const [first, last]: [number, number][] = [[Infinity, 0], [Infinity, v.long]]
      for (const w of walls) {
        const at = w === v ? null : cross(v, w)
        const reach = w === v ? 0 : w.thick / 2 + 0.2
        if (!at || at[1] < -v.thick / 2 - 0.2 || at[1] > w.long + v.thick / 2 + 0.2) continue
        if (Math.abs(at[0]) < Math.min(reach, first[0])) [first[0], first[1]] = [Math.abs(at[0]), at[0]]
        if (Math.abs(at[0] - v.long) < Math.min(reach, last[0])) [last[0], last[1]] = [Math.abs(at[0] - v.long), at[0]]
      }
      return last[1] - first[1] > 0.1 ? [first[1], last[1]] : [0, v.long]
    })
    const on = (i: number, d: number): Point => [walls[i].a[0] + walls[i].u[0] * d, walls[i].a[1] + walls[i].u[1] * d]
    walls.forEach((v, i) => { corner(on(i, ends[i][0])); corner(on(i, ends[i][1])); walls.forEach((w, j) => { const at = j > i ? cross(v, w) : null; if (at && at[0] > ends[i][0] - 0.02 && at[0] < ends[i][1] + 0.02 && at[1] > ends[j][0] - 0.02 && at[1] < ends[j][1] + 0.02) corner(on(i, at[0])) }) })

    // where a floor ends without a wall
    const lines: Line[] = walls.map((_, i) => [on(i, ends[i][0]), on(i, ends[i][1])])
    const edges = [...house.zones[k].flatMap(([q, , , u]) => [q, u ?? []]), ...floors[k].finishes.filter(([, q]) => house.zones[k].some(([z]) => q.some((p) => within(z, p)) || z.some((p) => within(q, p)))).map(([, q]) => q), ...(house.paint ?? []).filter(([f]) => f === k).map(([, q]) => q)].flatMap((q) => q.map((p, i): Line => [p, q[(i + 1) % q.length]]))
    const onward = new Set<Line>()
    const loose: Line[] = edges.flatMap(([p, q]): Line[] => {
      const long = Math.hypot(q[0] - p[0], q[1] - p[1])
      if (long < 0.05) return []
      const u: Point = [(q[0] - p[0]) / long, (q[1] - p[1]) / long]
      let free: [number, number][] = [[0, long]]
      const next: { s: number; e: number; off: number }[] = []
      walls.forEach((w, i) => {
        if (Math.abs(u[0] * w.u[1] - u[1] * w.u[0]) > 0.03) return
        const [s, e] = lines[i].map((c) => (c[0] - p[0]) * u[0] + (c[1] - p[1]) * u[1]).sort((a, c) => a - c)
        const off = (w.a[1] - p[1]) * u[0] - (w.a[0] - p[0]) * u[1]
        if (Math.abs(off) > w.thick / 2 + 0.35) return
        next.push({ s, e, off })
        free = free.flatMap(([a, c]): [number, number][] => (e <= a || s >= c ? [[a, c]] : ([[a, s], [e, c]] as [number, number][]).filter(([m, n]) => n - m > 0.02)))
      })
      return free.map(([a, c]) => {
        // past the end of a wall it goes on in the middle of it
        const off = next.filter((w) => a - w.e < 0.5 && w.s - c < 0.5).sort((v, w) => Math.abs(v.off) - Math.abs(w.off))[0]?.off
        const [x, z] = off === undefined ? [0, 0] : [-u[1] * off, u[0] * off]
        const line: Line = [[p[0] + u[0] * a + x, p[1] + u[1] * a + z], [p[0] + u[0] * c + x, p[1] + u[1] * c + z]]
        if (off !== undefined) onward.add(line)
        return line
      })
    })
    // they go on to the middle of the wall they end at, and what is left of the thickness of one is none
    const reached = loose.map((line): Line & { onward?: boolean } => {
      const [p, q] = line
      const long = Math.hypot(q[0] - p[0], q[1] - p[1])
      const u: Point = [(q[0] - p[0]) / long, (q[1] - p[1]) / long]
      const to = (from: Point, sign: number): Point => {
        let [best, far] = [from, 0.75]
        for (const [a, c] of [...lines, ...loose]) {
          const v: Point = [c[0] - a[0], c[1] - a[1]]
          const x = u[0] * v[1] - u[1] * v[0]
          if (Math.abs(x) < 0.05 * Math.hypot(...v)) continue
          const [m, n] = [((a[0] - from[0]) * v[1] - (a[1] - from[1]) * v[0]) / x, ((a[0] - from[0]) * u[1] - (a[1] - from[1]) * u[0]) / x]
          if (n > -0.02 && n < 1.02 && m * sign > -0.02 && Math.abs(m) < far) [best, far] = [[from[0] + u[0] * m, from[1] + u[1] * m], Math.abs(m)]
        }
        return best
      }
      return Object.assign([to(p, -1), to(q, 1)] as [Point, Point], { onward: onward.has(line) })
    }).filter(({ onward, 0: p, 1: q }) => onward || Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.8 || !lines.some(([a, c]) => [p, q].every((o) => offEdge([a, c], o) < 0.5)))
    const fine = cells([...lines, ...reached]).cells
    const about = fine.map((c) => {
      const p = spotIn(c)
      const above = over[k].some((q) => within(q, p))
      const zone = house.zones[k].find(([q]) => within(q, p))
      return { c, p, size: span(c.outline), wild: above, zone, says: zone ? JSON.stringify([round(zone[1]), round(zone[2]), above ? 0 : zone[3], finishAt(plan, k, p), paintAt(plan, k, p)]) : null }
    })
    // cells that nothing divides are one room
    const same = (i: number, j: number) => about[i].wild || about[j].wild || about[i].says === about[j].says
    const divides: Line[] = []
    const group = about.map((_, i) => i)
    const top = (i: number): number => (group[i] === i ? i : (group[i] = top(group[i])))
    const seen = new Set<string>()
    fine.forEach((c, i) => [c.outline, ...c.holes].forEach((ring) => ring.forEach((p, n) => {
      const q = ring[(n + 1) % ring.length]
      const marks = [...new Set([0, 1, ...[...fine.flatMap((o) => [o.outline, ...o.holes]), ...lines].flat().flatMap((o) => { const l2 = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; const t = ((o[0] - p[0]) * (q[0] - p[0]) + (o[1] - p[1]) * (q[1] - p[1])) / l2; return t > 0.0001 && t < 0.9999 && Math.hypot(p[0] + (q[0] - p[0]) * t - o[0], p[1] + (q[1] - p[1]) * t - o[1]) < 0.01 ? [t] : [] })])].sort((a, d) => a - d)
      marks.slice(1).forEach((t, m) => {
        const at = (v: number): Point => [round(p[0] + (q[0] - p[0]) * v), round(p[1] + (q[1] - p[1]) * v)]
        const [a, d] = [at(marks[m]), at(t)]
        const mid: Point = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2]
        if (lines.some((l) => offEdge([l[0], l[1]], mid) < 0.02)) return
        const l = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1
        const j = fine.findIndex((o, x) => x !== i && [-1, 1].some((s) => holds(o, [mid[0] - ((d[1] - a[1]) / l) * 0.01 * s, mid[1] + ((d[0] - a[0]) / l) * 0.01 * s])))
        if (j >= 0 && same(i, j)) return void (group[top(i)] = top(j))
        const key = [a, d].map((o) => o.map((v) => v.toFixed(2)).join()).sort().join(' ')
        if (seen.has(key) || (j < 0 && !about[i].says)) return
        seen.add(key)
        divides.push([a, d])
      })
    })))
    for (const [p, q] of divides) { corner(p); corner(q) }

    const between = (a: Point, c: Point) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); return spots.map((s) => ({ s, t: ((s.at[0] - a[0]) * (c[0] - a[0]) + (s.at[1] - a[1]) * (c[1] - a[1])) / l, off: Math.abs((s.at[0] - a[0]) * (c[1] - a[1]) - (s.at[1] - a[1]) * (c[0] - a[0])) / l })).filter((o) => o.off < 0.02 && o.t > -0.02 && o.t < l + 0.02).sort((p, q) => p.t - q.t) }
    walls.forEach((w, i) => {
      const [from, to] = ends[i]
      const path = between(on(i, from), on(i, to))
      const id = called('wall')
      const short: [number, number] = [round(-from), round(to - w.long)]
      b.walls.push({ id, level: k, path: path.map((p) => p.s.id), thick: round(w.thick), ...(w.high && { high: round(w.high) }), ...(short.some((v) => Math.abs(v) > 1e-3) && { short }) })
      for (const [p, q, sill, head, glass] of w.holes) {
        const kind = glass ? (sill === 0 && head > 6 ? 'slider' : 'window') : 'arch'
        const o: Opening = { id: called(kind === 'slider' ? 'window' : 'opening'), wall: id, at: round((p + q) / 2 - from), width: round(q - p), kind }
        if (glass && Math.abs(sill - (kind === 'slider' ? 0 : house.sill)) > 1e-6) o.sill = round(sill)
        if (Math.abs(head - (glass ? house.head : house.door)) > 1e-6) o.head = round(head)
        b.openings.push(o)
        holes.push({ floor: k, opening: o, a: on(i, (p + q) / 2), u: w.u, line: Math.abs(w.u[1]) < 1e-6 ? w.a[1] : w.a[0], from: Math.abs(w.u[1]) < 1e-6 ? w.a[0] + p : w.a[1] + p })
      }
    })
    for (const [p, q] of divides) { const path = between(p, q).map((o) => o.s.id); if (path.length > 1) b.lines.push({ id: called('line'), level: k, path }) }
    for (const s of spots) b.corners[s.id] = s.at

    // ---------- rooms ----------
    const parts = new Map<number, typeof about>()
    about.forEach((a, i) => parts.set(top(i), [...(parts.get(top(i)) ?? []), a]))
    for (const all of parts.values()) {
      const real = all.filter((a) => !a.wild && a.zone).sort((p, q) => q.size - p.size)[0] ?? all.find((a) => a.zone)
      if (!real?.zone) continue
      const [, y, high, under] = real.zone
      const level = levelOf(k)
      const mine = floors[k].devices.filter((d) => d.room && all.some((a) => holds(a.c, d.at)))
      const name = most(mine.map((d) => [d.room, d.kind === 'light' ? 3 : 1]))
      const finish = finishAt(plan, k, real.p)
      const r: Room = { id: called('room'), level: k, at: real.p, ...(name && { name }), ...(finish && { finish }) }
      if (Math.abs(y - level.floor) > 1e-6) r.floor = round(y - level.floor)
      if (Math.abs(high - y - level.height) > 1e-6) r.height = round(high - y)
      if (under && !real.wild) r.under = under
      const paint = paintAt(plan, k, real.p)
      if (paint) { r.paint = paint[0]; if (paint[1] !== (house.colors?.trim ?? null)) r.foot = paint[1] }
      b.rooms.push(r)
    }
  }

  // ---------- doors and arched windows ----------
  const spare: Record<Floor, Plan['floors']['main']['doors']> = { base: [], main: [], up: [] }
  const shapes = [...house.shaped]
  for (const o of holes) {
    const i = shapes.findIndex(([k, line, , ring, , way]) => k === o.floor && (way === 'x') === (Math.abs(o.u[0]) < 1e-6) && Math.abs(line - o.line) < 1e-3 && ring.some(([x]) => Math.abs(x - o.from) < 1e-3) && o.opening.kind !== 'arch')
    if (i < 0 || (Math.abs(o.u[0]) > 1e-6 && Math.abs(o.u[1]) > 1e-6)) continue
    const [[, , thick, ring, panes]] = shapes.splice(i, 1)
    const mid = o.from + o.opening.width / 2
    const local = ([x, h]: Point): Point => [round(x - mid), round(h - levelOf(o.floor).floor)]
    o.opening.shape = { thick, around: ring.map(local), panes: panes.map((q) => q.map(local)) }
  }
  if (shapes.length) keep('shaped', shapes)
  for (const k of here) for (const d of floors[k].doors) {
    const [name, x, z, width, closed, opened, up, shut, jammed] = d
    const found = holes.filter((h) => h.floor === k && h.opening.kind !== 'window' && h.opening.kind !== 'slider').map((h) => {
      const [p, q] = [(x - h.a[0]) * h.u[0] + (z - h.a[1]) * h.u[1], -(x - h.a[0]) * h.u[1] + (z - h.a[1]) * h.u[0]]
      const turn = (Math.atan2(h.u[1], h.u[0]) * 180) / Math.PI
      const side = Math.cos(((closed - turn) * Math.PI) / 180)
      return { h, p, q, side }
    }).filter(({ h, p, q, side }) => Math.abs(p) < h.opening.width / 2 + 0.6 && Math.abs(q) < 0.8 && Math.abs(side) > 0.99995).sort((m, n) => Math.abs(m.p) - Math.abs(n.p))[0]
    if (!found || (found.h.opening.doors?.length ?? 0) > 3) { spare[k].push(d); continue }
    const { h, p, q, side } = found
    const angle = ((((opened - closed + 180) % 360) + 360) % 360) - 180
    const leaf: Leaf = { name, hinge: side > 0 ? 'start' : 'end', swing: angle * side > 0 || (angle === -180 && side > 0) ? 'right' : 'left' }
    const inset = round(h.opening.width / 2 + p * side)
    if (Math.abs(inset - 0.08) > 1e-3) leaf.inset = inset
    if (Math.abs(q) > 1e-3) leaf.off = round(q)
    if (Math.abs(Math.abs(angle) - 90) > 1e-3) leaf.open = round(Math.abs(angle))
    if (!shut) leaf.shut = false
    if (jammed) leaf.jammed = true
    leaf.width = round(width)
    leaf.up = round(up - levelOf(k).floor)
    h.opening.kind = 'door'
    h.opening.doors = [...(h.opening.doors ?? []), leaf]
  }
  for (const k of here) if (spare[k].length) keep('doors', spare[k], k)
  // what goes without saying isn't said
  const shaped = new Map(b.levels.map((l) => [l.id, roomsOn(b, l).rooms]))
  // where a ceiling ends somewhere, each room has its own piece of it
  for (const { room, cell } of [...shaped.values()].flat()) if (room.under) {
    const [edges, over] = [(q: Point[]) => q.map((p, i): Line => [p, q[(i + 1) % q.length]]), room.under]
    const inside = cells([cell.outline, ...cell.holes, over].flatMap(edges)).cells.filter((c) => holds(cell, spotIn(c)))
    const covered = inside.filter((c) => within(over, spotIn(c)))
    if (covered.length === inside.length) delete room.under
    else if (covered.length < 2) room.under = covered.length ? whole(covered[0]).map(([x, z]) => [round(x), round(z)]) : []
  }
  for (const h of holes) for (const leaf of h.opening.doors ?? []) {
    const level = levelOf(h.floor)
    const s = leaf.swing === 'right' ? 1 : -1
    if (Math.abs(floorAt(level, shaped.get(level.id)!, [h.a[0] - h.u[1] * s, h.a[1] + h.u[0] * s]) - level.floor - leaf.up!) < 1e-3) delete leaf.up
    if (Math.abs((h.opening.width - 2 * (leaf.inset ?? 0.08)) / (h.opening.doors!.length > 1 ? 2 : 1) - leaf.width!) < 1e-3) delete leaf.width
  }

  // ---------- rails that come with stairs ----------
  let rails = [...house.rails]
  // from the top down: what goes on above has its say about the opening below
  for (const s of b.stairs.toSorted((p, q) => FLOORS.indexOf(q.level as Floor) - FLOORS.indexOf(p.level as Floor))) if (s.open) {
    const [from, to] = [s.level, s.to].map((id) => ({ level: b.levels.find((l) => l.id === id)!, floor: id as Floor, rooms: shaped.get(id)! }))
    const own = railsOf(boxAround(stairsOver(s)), s.turn === 90, to.level.floor + (s.high === undefined ? 0 : from.level.floor + s.high - to.level.floor) - from.level.floor - (s.low ?? 0), { from, to }, b, false, b.stairs.filter((o) => o.level === s.to).map((o) => wayOf({ ...o, over: stairsOver(o) })))
    const left = [...rails]
    if (own.length && own.every((r) => { const i = left.findIndex((o) => apart(o, r) < CLOSE); return i >= 0 && left.splice(i, 1) })) { s.rails = true; rails = left }
  }

  // ---------- roofs ----------
  let gables = [...house.gables]
  for (const [name, faces] of Object.entries(house.roofs)) {
    const found = roofFrom(b, faces, gables)
    if (!found) { if (faces.length) b.roofs.push({ id: called('roof'), name, level: b.levels.at(-1)!.id, kind: 'faces', faces }); continue }
    gables = found.gables
    for (const { box, level, ...r } of found.roofs) {
      const own = cornersOf(box).map(([x, z]) => {
        const old = Object.entries(b.corners).find(([id, p]) => id.startsWith(`${level.id} `) && Math.hypot(p[0] - x, p[1] - z) < 0.02)
        if (old) return old[0]
        const id = called(`${level.id} eave`)
        b.corners[id] = [round(x), round(z)]
        return id
      })
      b.roofs.push({ id: called('roof'), ...(name !== 'house' && { name }), level: level.id, ...r, corners: own })
    }
  }
  if (gables.length) keep('gables', gables)

  // ---------- everything that is only written down in another way ----------
  for (const key of ['basement', 'lowered', 'infill', 'wells', 'yard', 'cables', 'gutters', 'pipes', 'newels', 'sides', 'wider', 'skirts', 'trims', 'skins', 'facings', 'framed'] as const) if (house[key]?.length) keep(key, house[key])
  if (house.bay_window) keep('bay_window', house.bay_window)
  if (house.slider) keep('slider', house.slider)
  if (house.clipped) keep('clipped', house.clipped)
  const levels = Object.fromEntries(Object.entries(house.levels).filter(([k]) => !/^(craft (main|up)|stairs \d+ (from|to))$/.test(k)))
  if (Object.keys(levels).length > 2 || levels.basement || levels.garage) keep('levels', levels)
  for (const k of here) if (floors[k].stairs.length) keep('stairs', floors[k].stairs, k)
  const y = (k: Floor, p: Point) => floorAt(levelOf(k), shaped.get(k)!, p)
  const doors = new Set(b.openings.flatMap((o) => (o.doors ?? []).map((d) => d.name)))
  /** What the end of a walk hangs on, if that is still there. */
  const hung = (h: Hung | undefined) => (typeof h === 'object' && ('door' in h ? !doors.has(h.door) : h.gate >= site.gates.length) ? undefined : h)
  const f: Form = {
    format: 'exoverse-home', version: 1, name: plan.name, units: 'ft', buildings: [b], ...(house.colors && { colors: house.colors }), ...(house.model && { model: house.model }),
    things: here.flatMap((k) => floors[k].things.map(([kind, x, z, w, d, turn, up, h, part]) => { const over = round(up - y(k, [x, z])); return { level: k, kind, at: [x, z] as Point, size: [w, d, h] as [number, number, number], turn, ...(over && { up: over }), part } })),
    devices: here.flatMap((k) => floors[k].devices.map(({ y: up, ...d }) => ({ ...d, level: k, up: round(up - y(k, d.at)) }))),
    decks: house.outside.map(([outline, height, under, made], i) => ({ id: `deck ${i + 1}`, outline, height, ...(under !== undefined && { under }), ...(made && { made }) })),
    steps: house.steps.map(([outline, up, count, low, high], i) => ({ id: `steps ${i + 1}`, outline: outline as [Point, Point, Point, Point], up, count, low, high })),
    posts: house.posts.map(([at, low, high, tone]) => ({ at, low, high, ...(tone && { tone }) })),
    rails: rails.map(([k, from, to, low, high, climb, half]) => ({ level: k, from, to, low: round(low - levelOf(k).floor), high: round(high - levelOf(k).floor), climb, half })),
    solids: here.flatMap((k) => floors[k].solids.map(([outline, low, high, kind]) => ({ level: k, kind, outline, low: round(low - levelOf(k).floor), high: round(high - levelOf(k).floor) }))),
    site: {
      plants: ([['tree', site.trees], ['street', site.street], ['shrub', site.shrubs], ['spruce', site.spruces], ['juniper', site.junipers]] as const).flatMap(([kind, all]) => all.map(([x, z, radius]) => ({ kind, at: [x, z] as Point, radius }))),
      fences: site.fences, gates: site.gates.map(([from, to], i) => ({ from, to, ...(site.swing[i] && { swing: site.swing[i] }) })), solids: site.solids.map(([kind, outline, low, high]) => ({ kind, outline, low, high })),
      ...(site.grounds && { ground: site.grounds.map(([kind, outline]) => ({ kind, outline })) }), ...(site.shed.length && { shed: site.shed }), ...(site.planned.length && { planned: site.planned }),
      ...(site.shed_door && { shed_door: site.shed_door as [Point, Point] }), ...(site.lot && { lot: site.lot }), ...(site.sidewalk && { sidewalk: site.sidewalk }), ...(site.apron && { apron: site.apron }), ...(site.mailbox && { mailbox: site.mailbox }),
      ...(site.fencing && { fencing: site.fencing }),
      ...(site.walks && { walks: site.walks.map((w) => ({ ...w, from: hung(w.from), to: hung(w.to) })).map(({ from, to, ...w }) => ({ ...w, ...(from && { from }), ...(to && { to }) })) }),
    },
    start: { at: [house.start[0], house.start[1]], turn: house.start[2] },
  }
  const gone = here.flatMap((k) => (floors[k].gone ?? []).map(([kind, n]): [string, string, number] => [k, kind, n]))
  if (gone.length) f.gone = gone
  // what lies where there is no room, like the boards of a porch
  for (const k of here) {
    const outside = floors[k].finishes.filter(([, q]) => !house.zones[k].some(([z]) => q.some((p) => within(z, p)) || z.some((p) => within(q, p))))
    if (outside.length) keep('finishes', outside, k)
  }
  const pieces = () => { const { house: h, floors: g } = kept; if (Object.keys(h).length || Object.keys(g).length) f.kept = { ...(Object.keys(h).length && { house: h }), ...(Object.keys(g).length && { floors: g }) } as Kept; else delete f.kept }
  pieces()

  // ---------- held against what it was ----------
  let made = form(f).plan
  if (apart(made.site.house.map(key).sort(), site.house.map(key).sort()) !== 0) f.site.house = site.house
  if (apart(made.window, plan.window) > 1e-3) f.page = plan.window
  for (const k of here) {
    const lost = pair(wallsOf(plan, k), wallsOf(made, k), (p, q) => Math.max(apart([p.a, p.b, p.high, p.holes.map((o) => o.slice(0, 4))], [q.a, q.b, q.high, q.holes.map((o) => o.slice(0, 4))]), Math.abs(p.thick - q.thick)))
    if (lost.lost.length || lost.extra) throw new Error(`${NAME[k]}: ${lost.lost.length} walls don’t come out the same`)
    // a floor that isn't what the walls make of it keeps its own outline
    for (const once of [false, true]) {
      const wrong = [...unlike(plan, made, k)].filter((u) => u.what !== 'paint')
      if (!wrong.length) break
      const zones = house.zones[k].filter(([q]) => once || wrong.some((u) => within(q, u.at)))
      const own = zones.map(([outline, low, high, under]): Room => {
        const finish = finishAt(plan, k, spotIn({ outline, holes: [] }))
        return { id: called('room'), level: k, at: spotIn({ outline, holes: [] }), ...(finish && { finish }), floor: round(low - levelOf(k).floor), height: round(high - low), outline, ...(under && { under }) }
      })
      b.rooms = [...own, ...b.rooms.filter((r) => r.level !== k || (!once && !zones.some(([q]) => within(q, r.at))))]
      if (once) for (const s of b.stairs) if (s.open && (s.level === k || s.to === k)) delete s.open
      made = form(f).plan
    }
    if ([...unlike(plan, made, k)].some((u) => u.what === 'finishes')) {
      for (const r of b.rooms) if (r.level === k) delete r.finish
      keep('finishes', floors[k].finishes, k)
    }
    pieces()
  }
  made = form(f).plan
  // painted by outlines that aren't those of the rooms
  if (here.some((k) => [...unlike(plan, made, k)].some((u) => u.what === 'paint'))) {
    for (const r of b.rooms) { delete r.paint; delete r.foot }
    keep('paint', house.paint)
    pieces()
  }
  return { form: f, left: leftOver(f) }
}
const key = ([x, z]: Point) => `${x.toFixed(2)} ${z.toFixed(2)}`

const SAY: Record<string, string> = {
  shaped: 'windows with a shape of their own', gables: 'ends of roofs', bay_window: 'bay window', lowered: 'lowered walls', infill: 'walls under roofs', wells: 'openings between stairs', yard: 'things built on the house', cables: 'cables', gutters: 'gutters', pipes: 'downspouts',
  newels: 'posts of railings', trims: 'boards on the outside', skins: 'walls with a paint of their own', facings: 'walls with brick along their foot', framed: 'walls with wide frames', sides: 'sides of stairs', wider: 'wide steps', skirts: 'boards along stairs', paint: 'painted rooms', doors: 'doors without an opening', finishes: 'floors outside of rooms', basement: 'edge of the basement', stairs: 'stairs on the drawing',
}
/** What a home keeps the way it was, for the Editor to say so. */
export function leftOver(f: Form): Left[] {
  const count = (v: unknown) => (Array.isArray(v) && typeof v[0] !== 'number' ? v.length : 1)
  const out: Left[] = []
  for (const [k, v] of Object.entries(f.kept?.house ?? {})) if (SAY[k]) out.push({ what: SAY[k], many: ['bay_window', 'basement'].includes(k) ? 1 : count(v) })
  for (const [level, all] of Object.entries(f.kept?.floors ?? {})) for (const [k, v] of Object.entries(all ?? {})) if (SAY[k]) out.push({ what: SAY[k], level, many: count(v) })
  for (const b of f.buildings) {
    const roofs = b.roofs.filter((r) => r.kind === 'faces').length
    if (roofs) out.push({ what: 'roofs with a shape of their own', many: roofs })
    for (const l of b.levels) { const n = b.rooms.filter((r) => r.level === l.id && r.outline).length; if (n) out.push({ what: 'floors with an outline of their own', level: l.id, many: n }) }
  }
  return out
}

type Found = Omit<Roof, 'id' | 'name' | 'level' | 'corners'> & { box: Box; level: Level }
/** The kinds and pitches that make a roof, or null if none do. */
function roofFrom(b: Building, faces: Faces, gables: Plan['house']['gables']): { roofs: Found[]; gables: Plan['house']['gables'] } | null {
  if (!faces.length) return null
  const slopes = faces.map(([, [, u, v]]) => Math.hypot(u, v))
  const slope = slopes[0]
  if (slopes.some((s) => Math.abs(s - slope) > 1e-3)) return null
  const all = boxAround(faces.flatMap(([q]) => q))
  const tries: Found[][] = []
  /** The level it sits on: the highest whose ceiling is under it. */
  const levelFor = (base: number) => b.levels.filter((l) => l.floor + l.height < base + 0.6).at(-1)
  const add = (list: ((Omit<Found, 'level' | 'up'> & { base: number }) | null)[]) => {
    const done = list.map((r) => { if (!r) return null; const { base, ...rest } = r; const level = levelFor(base); if (!level) return null; const up = round(base - level.floor - level.height); return { ...rest, level, ...(Math.abs(up - 0.05) > 1e-3 && { up }) } })
    if (done.length && done.every((r) => r)) tries.push(done as Found[])
  }
  const eave = (box: Box, to: Box): Roof['eave'] => { const e = [box[1] - to[1], to[2] - box[2], to[3] - box[3], box[0] - to[0]].map((v) => round(Math.max(0, v))) as [number, number, number, number]; return e.every((v) => Math.abs(v - e[0]) < 1e-3) ? e[0] : e }
  const height = ([a, u, v]: Plane, [x, z]: Point) => a + u * x + v * z
  const pitch = round(slope * 12)

  // the ends that belong together: across from one another, and as high
  const ends = gables.map((g) => { const [line] = g; const q = line.map(([x, z]): Point => [x, z]); return { g, box: boxAround(q), low: Math.min(...line.map((p) => p[2])), top: Math.max(...line.map((p) => p[3])) } })
  const pairs: { box: Box; ridge: 'x' | 'z'; base: number; of: typeof ends }[] = []
  const free = new Set(ends)
  if (slope > 0) for (const p of ends) for (const q of ends) {
    if (p === q || !free.has(p) || !free.has(q) || Math.abs(p.low - q.low) > CLOSE || Math.abs(p.top - q.top) > CLOSE) continue
    const deep = Math.abs(p.box[0] - p.box[2]) < 1e-3
    const [i, j] = deep ? [1, 3] : [0, 2]
    if (Math.abs(q.box[i] - p.box[i]) > CLOSE || Math.abs(q.box[j] - p.box[j]) > CLOSE || Math.abs((p.top - p.low) / ((p.box[j] - p.box[i]) / 2) - slope) > 0.01) continue
    free.delete(p); free.delete(q)
    const box: Box = [Math.min(p.box[0], q.box[0]), Math.min(p.box[1], q.box[1]), Math.max(p.box[2], q.box[2]), Math.max(p.box[3], q.box[3])]
    pairs.push({ box, ridge: deep ? 'x' : 'z', base: p.low, of: [p, q] })
  }
  /** How far the faces of one go: those on its planes, and close to it. */
  const own = (box: Box, base: number, kind: Roof['kind'], ridge: 'x' | 'z') => {
    const planes = roofOver(box, base, { kind, pitch, ridge }).faces.map(([, p]) => p)
    const near = faces.filter(([q, p]) => planes.some((o) => apart(o, p) < 0.02) && q.every(([x, z]) => x > box[0] - 6 && x < box[2] + 6 && z > box[1] - 6 && z < box[3] + 6))
    return near.length ? boxAround(near.flatMap(([q]) => q)) : null
  }
  if (pairs.length) add(pairs.map(({ box, ridge, base: low }) => {
    // the walls at the ends may stop below the roof
    const back = faces.filter(([, [, u, v]]) => (ridge === 'x' ? v > 0.01 : u > 0.01)).map(([, p]) => height(p, [box[0], box[1]])).filter((h) => h > low - 0.01 && h < low + 2).sort((p, q) => p - q)[0]
    if (back === undefined) return null
    const to = own(box, back, 'gable', ridge)
    return to && { kind: 'gable', pitch, ridge, box, base: back, eave: eave(box, to), ...(back - low > 1e-3 && { gables: round(back - low) }) }
  }))
  // or one over a box of walls
  const xs = [...new Set(Object.values(b.corners).map((p) => p[0]))].sort((p, q) => p - q)
  const zs = [...new Set(Object.values(b.corners).map((p) => p[1]))].sort((p, q) => p - q)
  const box: Box = [xs.find((x) => x > all[0] - 0.05)!, zs.find((z) => z > all[1] - 0.05)!, xs.findLast((x) => x < all[2] + 0.05)!, zs.findLast((z) => z < all[3] + 0.05)!]
  if (box.every((v) => v !== undefined) && box[2] - box[0] > 2 && box[3] - box[1] > 2) {
    const e = eave(box, all)
    if (slope < 1e-6) add([{ kind: 'flat', box, base: faces[0][1][0], eave: e }])
    else for (const ridge of ['x', 'z'] as const) for (const kind of ['gable', 'hip'] as const) {
      const back = faces.find(([, [, u, v]]) => (ridge === 'x' ? v > 0.01 : u > 0.01))
      if (back) add([{ kind, pitch, ridge, box, base: height(back[1], [box[0], box[1]]), eave: e, ...(kind === 'gable' && { gables: false }) }])
    }
  }
  for (const roofs of tries) {
    const all: Roof[] = roofs.map((r, i) => ({ ...r, id: String(i), level: r.level.id, corners: cornersOf(r.box).map((_, k) => `${i} ${k}`) }))
    const trial: Building = { ...b, walls: [], lines: [], openings: [], rooms: [], stairs: [], roofs: all, corners: Object.fromEntries(roofs.flatMap((r, i) => cornersOf(r.box).map((p, k) => [`${i} ${k}`, p] as const))) }
    const made = form({ format: 'exoverse-home', version: 1, name: 'roof', units: 'ft', buildings: [trial], things: [], devices: [], decks: [], steps: [], posts: [], rails: [], solids: [], site: { plants: [], fences: [], gates: [], solids: [] }, start: { at: [0, 0], turn: 0 } }).plan
    if (roofsApart(faces, Object.values(made.house.roofs).flat()).wrong) continue
    const left = [...gables]
    for (const g of made.house.gables) { const i = left.findIndex((o) => apart(o, g) < CLOSE); if (i < 0) { left.length = 0; left.push(...gables, g); break } left.splice(i, 1) }
    if (left.length > gables.length) continue
    return { roofs, gables: left }
  }
  return null
}
