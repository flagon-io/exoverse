/**
 * The hand of whoever works on what is around a house: takes hold of fences, gates, trees, bushes and beds, and puts new ones there. It is
 * part of builder.ts, and all that it knows to do is in rules/home/yard.ts. Every spot in here is on the plan of the lot.
 */
import * as T from 'three'
import { apply, feet } from '@/rules/home/building'
import { beside, offEdge, within } from '@/rules/base/cells'
import { alongLine, cornersAt, type Fence, FENCES, lookOf, stretches } from '@/rules/home/fencing'
import type { Form } from '@/rules/home/form'
import type { Point } from '@/rules/home/plan'
import { around, bedOutline, BEDS, type BedKind, bedOver, gateRoom, isBed, meantFence, noBed, noFence, noPlant, type Plant, PLANTS } from '@/rules/home/yard'

/** What is picked in the yard. point: a corner of a fence. plant, bed: its place in the list. */
export type Yards = { of: string } & ({ fence: string; gate?: string; point?: number } | { plant: number } | { bed: number })
export type YardTool = { do: 'fence' } | { do: 'gate'; gap?: boolean } | { do: 'plant'; kind: keyof typeof PLANTS } | { do: 'bed'; kind: BedKind }
/** What the hand is on. stretch: of a fence. side: of a bed, where 1 is to its right or its front. */
export type YardHit = { pick: Yards; y: number; at: Point; stretch?: number; side?: [number, number] }
export type Shape = { base: Point[]; low: number; high: number; color: T.Color; tops?: number[]; /** Seen through whatever is before it. */ through?: true }
export type Label = { at: [number, number, number]; text: string; kind?: 'wrong' | 'typed' | 'knob' }
export type Marked = { shapes: Shape[]; knobs: Shape[]; labels: Label[] }
type Env = { /** Where the pointer is, at a height. */ under: (y: number) => Point | null; perDot: (p: Point, y: number) => number; lot: () => Point[] | null }
type Keys = { altKey: boolean; shiftKey: boolean }

export const inYard = (p: object | null | undefined): p is Yards => !!p && ('fence' in p || 'plant' in p || 'bed' in p)
export const yardTool = (t: { do: string }): t is YardTool => ['fence', 'gate', 'plant', 'bed'].includes(t.do)
export const fenceOf = (f: Form, p: Yards) => ('fence' in p ? (f.site.fencing ?? []).find((o) => o.id === p.fence) : undefined)
export const highOf = (p: Plant) => (p.kind === 'spruce' ? p.radius * 4 : p.kind === 'shrub' ? Math.max(1.6, p.radius * 1.9) : p.kind === 'juniper' ? p.radius * 1.7 : 9 + p.radius * 1.7)
export const plantName = (p: Plant) => (p.kind === 'street' ? 'Tree at the street' : PLANTS[p.kind].name)
const far = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1])
const half = (n: number) => Math.round(n * 2) / 2
const closed = (o: Fence) => far(o.path[0], o.path[o.path.length - 1]) < 0.05
const round = (q: Point, r: number): Point[] => Array.from({ length: 14 }, (_, i) => [q[0] + Math.cos((i / 7) * Math.PI) * r, q[1] + Math.sin((i / 7) * Math.PI) * r])
const bar = (p: Point, q: Point, wide: number): Point[] => {
  const l = far(p, q) || 1
  const n: Point = [(-(q[1] - p[1]) / l) * wide, ((q[0] - p[0]) / l) * wide]
  return [[p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], [q[0] - n[0], q[1] - n[1]], [p[0] - n[0], p[1] - n[1]]]
}
/** A corner somewhere else. Where the line comes back to its beginning both of its ends go. */
const withCorner = (o: Fence, i: number, to: Point) => { const n = o.path.length - 1; const both = closed(o) && (i === 0 || i === n); return o.path.map((p, k) => (k === i || (both && (k === 0 || k === n)) ? to : p)) }

export function stillThere(f: Form, p: Yards): boolean {
  if ('plant' in p) return p.plant < f.site.plants.length
  if ('bed' in p) return !!f.things[p.bed] && isBed(f.things[p.bed])
  const o = fenceOf(f, p)
  return !!o && (p.point ?? 0) < o.path.length && (!p.gate || !!o.gates?.some((g) => g.id === p.gate))
}
export function takeAway(f: Form, p: Yards): Form {
  if ('plant' in p) return apply(f, { of: p.of, do: 'remove_plant', plant: p.plant })
  if ('bed' in p) return apply(f, { of: p.of, do: 'remove_bed', bed: p.bed })
  if (p.gate) return apply(f, { of: p.of, do: 'remove_gate', fence: p.fence, gate: p.gate })
  const o = fenceOf(f, p)
  // a corner only straightens it, as long as there is something left of it
  if (o && p.point !== undefined && o.path.length > 2) {
    const path = o.path.toSpliced(p.point, 1)
    if (closed(o) && (p.point === 0 || p.point === o.path.length - 1)) path.splice(p.point ? 0 : path.length - 1, 1)
    return apply(f, { of: p.of, do: 'set_fence', fence: p.fence, to: { path } })
  }
  return apply(f, { of: p.of, do: 'remove_fence', fence: p.fence })
}
/** Everything in the yard that can be picked. */
export const allOf = (f: Form): Yards[] => {
  const of = f.buildings[0].id
  return [...(f.site.fencing ?? []).flatMap((o): Yards[] => [{ of, fence: o.id }, ...(o.gates ?? []).map((g) => ({ of, fence: o.id, gate: g.id }))]), ...f.site.plants.map((_, plant) => ({ of, plant })), ...f.things.flatMap((t, bed) => (isBed(t) ? [{ of, bed }] : []))]
}
/** Why it can't be as it is now, as seen from before it was: a walk that goes around a tree by itself is still where the tree must not be. */
export function wrongIn(was: Form, now: Form, p: Yards, lot: Point[] | null): string | null {
  if ('plant' in p) return noPlant(was, now.site.plants[p.plant], lot)
  if ('bed' in p) { const t = now.things[p.bed]; return noBed(was, { at: t.at, size: [t.size[0], t.size[1]], turn: t.turn }, lot, p.bed) }
  const o = fenceOf(now, p)
  return o ? noFence(was, o, lot) : null
}

export function yarding({ under, perDot, lot }: Env) {
  const reach = (p: Point) => Math.max(0.8, perDot(p, 0) * 9)
  /** What the pointer touches first out there. trees: also by their crowns. */
  function touch(f: Form, coarse: boolean, picked: Yards | null, trees: boolean): YardHit | null {
    const of = f.buildings[0].id
    const mine = picked && 'fence' in picked ? fenceOf(f, picked) : undefined
    const beds = f.things.flatMap((t, bed) => (isBed(t) ? [{ t, bed, q: bedOutline(t) }] : []))
    const all = (f.site.fencing ?? []).map((o) => ({ o, high: lookOf(o).high, wide: FENCES[o.kind].wide / 2, runs: stretches(o) }))
    const most = Math.max(0, ...all.map((o) => o.high), ...beds.map(({ t }) => t.size[2]), ...f.site.plants.map((p) => (trees || p.kind === 'shrub' || p.kind === 'juniper' ? highOf(p) : 6)))
    const knobs = mine ? lookOf(mine).high + 0.36 : 0 // they lie on top of it
    for (let y = Math.max(most, knobs); y >= 0; y -= 0.25) {
      const p = under(y)
      if (!p) continue
      const more = perDot(p, y) * (coarse ? 14 : 5)
      if (mine && (y < 1 || Math.abs(y - knobs) < 0.2)) for (const [point, c] of mine.path.entries()) if (far(c, p) < Math.max(0.6, more * 1.6)) return { pick: { of, fence: mine.id, point }, y, at: p }
      for (const { o, high, wide, runs } of all) {
        if (y > high + 0.2) continue
        for (const g of o.gates ?? []) {
          const [a, b] = [alongLine(o.path, g.at - g.width / 2 + 1e-6).at, alongLine(o.path, g.at + g.width / 2 - 1e-6).at]
          const [k, off] = beside(a, b, p)
          if (k > 0 && k < 1 && off < more + (g.gap ? 0.5 : 0.1) && (!g.gap || y < 0.5)) return { pick: { of, fence: o.id, gate: g.id }, y, at: p }
        }
        const run = runs.find(([a, b]) => { const [k, off] = beside(a, b, p); return k >= 0 && k <= 1 && off < wide + more })
        if (run) { const at: Point = [(run[0][0] + run[1][0]) / 2, (run[0][1] + run[1][1]) / 2]; const stretch = o.path.slice(1).map((b, i) => ({ i, off: beside(o.path[i], b, at)[1] })).sort((a, b) => a.off - b.off)[0].i; return { pick: { of, fence: o.id }, y, at: p, stretch } }
      }
      for (const { t, bed, q } of beds) {
        if (y > t.size[2] + 0.1 || !(within(q, p) || offEdge(q, p) < more)) continue
        const own = picked && 'bed' in picked && picked.bed === bed
        const side = own ? [[1, 1, 2], [0, 2, 3], [-1, 3, 0], [0, 0, 1]].flatMap(([, i, j], n) => (beside(q[i], q[j], p)[1] < Math.max(0.35, more) ? [n] : []))[0] : undefined
        return { pick: { of, bed }, y, at: p, ...(side !== undefined && { side: ([[1, 0], [0, 1], [-1, 0], [0, -1]] as [number, number][])[side] }) }
      }
      for (const [plant, o] of f.site.plants.entries()) {
        const tree = o.kind === 'tree' || o.kind === 'street' || o.kind === 'spruce'
        const high = highOf(o)
        if (y > high) continue
        const bare = o.kind === 'spruce' ? high * 0.1 : Math.min(8, high * 0.34)
        const r = !tree ? o.radius : y < bare ? 0.7 : !trees ? 0 : o.kind === 'spruce' ? o.radius * (1.15 - (y / high) * 0.9) : o.radius * 0.8
        if (r && far(o.at, p) < r + (tree && y >= bare ? 0 : more)) return { pick: { of, plant }, y, at: p }
      }
    }
    return null
  }

  /** Marks something and says how large it is. own: it is the one that is picked. */
  function mark(f: Form, p: Yards, color: T.Color, own: boolean): Marked {
    if ('plant' in p) {
      const o = f.site.plants[p.plant]
      if (!o) return { shapes: [], knobs: [], labels: [] }
      return { shapes: [{ base: round(o.at, o.radius), low: 0.1, high: 0.12, color, through: true }], knobs: [{ base: round(o.at, Math.max(0.3, perDot(o.at, 0) * 5)), low: 0.14, high: 0.16, color }], labels: [{ at: [o.at[0], 0.4, o.at[1] + o.radius], text: feet(o.radius * 2) }] }
    }
    if ('bed' in p) {
      const t = f.things[p.bed]
      if (!t) return { shapes: [], knobs: [], labels: [] }
      const q = bedOutline(t)
      const between = (i: number): Point => { const j = (i + 1) % 4; return [(q[i][0] + q[j][0]) / 2, (q[i][1] + q[j][1]) / 2] }
      return { shapes: [{ base: q, low: 0.1, high: 0.3, color, through: true }], knobs: own ? [0, 1, 2, 3].map((i) => ({ base: round(between(i), Math.max(0.3, perDot(q[i], 0) * 5)), low: t.size[2] + 0.1, high: t.size[2] + 0.12, color })) : [], labels: [{ at: [between(2)[0], 0.5, between(2)[1]], text: feet(t.size[0]) }, { at: [between(1)[0], 0.5, between(1)[1]], text: feet(t.size[1]) }] }
    }
    const o = fenceOf(f, p)
    if (!o) return { shapes: [], knobs: [], labels: [] }
    const { high } = lookOf(o)
    const g = p.gate && o.gates?.find((e) => e.id === p.gate)
    if (g) {
      const [a, b] = [alongLine(o.path, g.at - g.width / 2 + 1e-6).at, alongLine(o.path, g.at + g.width / 2 - 1e-6).at]
      const marks = cornersAt(o.path)
      const { i } = alongLine(o.path, g.at)
      const ends = o.gates!.flatMap((q) => (q === g ? [] : [q.at - q.width / 2, q.at + q.width / 2]))
      const tell = (from: number, to: number): Label[] => { const { at } = alongLine(o.path, (from + to) / 2); return to - from > 1 ? [{ at: [at[0], high + 0.4, at[1]], text: feet(to - from) }] : [] }
      return { shapes: [{ base: bar(a, b, 0.25), low: 0.05, high: g.gap ? 0.1 : high, color, through: true }], knobs: [], labels: [...tell(g.at - g.width / 2, g.at + g.width / 2), ...tell(Math.max(marks[i], ...ends.filter((d) => d < g.at)), g.at - g.width / 2), ...tell(g.at + g.width / 2, Math.min(marks[i + 1], ...ends.filter((d) => d > g.at)))] }
    }
    return {
      shapes: stretches(o).map(([a, b]) => ({ base: bar(a, b, FENCES[o.kind].wide / 2 + 0.1), low: 0.02, high: high + 0.05, color, through: true })),
      knobs: own ? o.path.map((c, i) => ({ base: round(c, Math.max(0.35, perDot(c, high) * (i === p.point ? 7 : 5))), low: high + 0.35, high: high + 0.37, color })) : [],
      labels: o.path.slice(1).map((b, i): { long: number; l: Label } => ({ long: far(o.path[i], b), l: { at: [(o.path[i][0] + b[0]) / 2, high + 0.3, (o.path[i][1] + b[1]) / 2], text: feet(far(o.path[i], b)) } })).sort((a, b) => b.long - a.long).slice(0, 10).map((e) => e.l),
    }
  }

  /** What pulling at something has done by now. */
  function pulled(f: Form, hit: YardHit, from: Point, e: Keys): { f: Form; pick: Yards; guides: [Point, Point][]; wrong: string | null } | null {
    const p = under(hit.y)
    if (!p) return null
    const { pick } = hit
    const step = (n: number, to = 2) => (e.altKey ? n : Math.round(n * to) / to)
    const by: Point = [p[0] - from[0], p[1] - from[1]]
    const done = (now: Form, guides: [Point, Point][] = [], is: Yards = pick) => ({ f: now, pick: is, guides, wrong: wrongIn(f, now, is, lot()) })
    if ('plant' in pick) { const o = f.site.plants[pick.plant]; return done(apply(f, { of: pick.of, do: 'set_plant', plant: pick.plant, to: { at: [step(o.at[0] + by[0]), step(o.at[1] + by[1])] } })) }
    if ('bed' in pick) {
      const t = f.things[pick.bed]
      if (!hit.side) return done(apply(f, { of: pick.of, do: 'set_bed', bed: pick.bed, to: { at: [step(t.at[0] + by[0]), step(t.at[1] + by[1])] } }))
      // the side that is held goes along, and the other one stays
      const [c, s] = [Math.cos((t.turn * Math.PI) / 180), Math.sin((t.turn * Math.PI) / 180)]
      const own: Point = [by[0] * c + by[1] * s, by[1] * c - by[0] * s]
      const k = hit.side[0] ? 0 : 1
      const { least, most } = BEDS[t.kind as BedKind]
      const long = Math.max(least, Math.min(most, step(t.size[k] + own[k] * hit.side[k])))
      const move = ((long - t.size[k]) / 2) * hit.side[k]
      const off: Point = k ? [-s * move, c * move] : [c * move, s * move]
      return done(apply(f, { of: pick.of, do: 'set_bed', bed: pick.bed, to: { at: [t.at[0] + off[0], t.at[1] + off[1]], size: k ? [t.size[0], long] : [long, t.size[1]] } }))
    }
    const o = fenceOf(f, pick)
    if (!o) return null
    if (pick.gate) {
      const g = o.gates!.find((q) => q.id === pick.gate)!
      const marks = cornersAt(o.path)
      const [best] = o.path.slice(1).map((b, i) => { const [k, off] = beside(o.path[i], b, p); return { off: k < 0 || k > 1 ? Math.min(far(o.path[i], p), far(b, p)) : off, d: marks[i] + Math.max(0, Math.min(1, k)) * (marks[i + 1] - marks[i]) } }).sort((a, b) => a.off - b.off)
      const at = gateRoom(o, step(best.d), g.width, g.id)
      return { ...done(at === null ? f : apply(f, { of: pick.of, do: 'set_gate', fence: o.id, gate: g.id, to: { at } })), ...(at === null && { wrong: 'There is no room for it on that stretch' }) }
    }
    const put = (path: Point[], guides: [Point, Point][], is: Yards = { of: pick.of, fence: o.id }) => done(apply(f, { of: pick.of, do: 'set_fence', fence: o.id, to: { path } }), guides, is)
    const n = o.path.length - 1
    const bends = e.shiftKey && hit.stretch !== undefined
    if (pick.point !== undefined || bends) {
      const i = bends ? hit.stretch! + 1 : pick.point!
      const line = bends ? { ...o, path: o.path.toSpliced(i, 0, from) } : o
      const to: Point = [line.path[i][0] + by[0], line.path[i][1] + by[1]]
      const beside_ = [line.path[i - 1] ?? (closed(o) ? line.path[n - 1] : undefined), line.path[i + 1] ?? (closed(o) ? line.path[1] : undefined)].filter((q) => !!q)
      const s = e.altKey ? { p: to, guides: [] } : meantFence(f, to, lot(), beside_.sort((a, b) => Math.min(Math.abs(a[0] - to[0]), Math.abs(a[1] - to[1])) - Math.min(Math.abs(b[0] - to[0]), Math.abs(b[1] - to[1])))[0] ?? null, reach(to), o.id)
      return put(withCorner(line, i, s.p), s.guides, { of: pick.of, fence: o.id, point: i })
    }
    // a stretch goes to the side it is pushed to, with whatever is tied to its ends; one that is alone goes anywhere
    if (n === 1 || hit.stretch === undefined) return put(o.path.map((q) => [q[0] + step(by[0]), q[1] + step(by[1])]), [])
    const [a, b] = [o.path[hit.stretch], o.path[hit.stretch + 1]]
    const l = far(a, b) || 1
    const out: Point = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
    const k = step(by[0] * out[0] + by[1] * out[1])
    const goes = (q: Point): Point => [q[0] + out[0] * k, q[1] + out[1] * k]
    return put(withCorner({ ...o, path: withCorner(o, hit.stretch, goes(a)) }, hit.stretch + 1, goes(b)), [])
  }

  /** What is picked goes by so much. What it says instead is why it doesn't. */
  function nudged(f: Form, p: Yards, by: Point): Form | string {
    let now: Form
    if ('plant' in p) { const { at } = f.site.plants[p.plant]; now = apply(f, { of: p.of, do: 'set_plant', plant: p.plant, to: { at: [at[0] + by[0], at[1] + by[1]] } }) }
    else if ('bed' in p) { const { at } = f.things[p.bed]; now = apply(f, { of: p.of, do: 'set_bed', bed: p.bed, to: { at: [at[0] + by[0], at[1] + by[1]] } }) }
    else {
      const o = fenceOf(f, p)!
      const g = o.gates?.find((q) => q.id === p.gate)
      if (g) {
        const { dir } = alongLine(o.path, g.at)
        const go = by[0] * dir[0] + by[1] * dir[1]
        const at = gateRoom(o, g.at + go, g.width, g.id)
        if (Math.abs(go) < 0.02) return 'The other two arrows move it along the fence'
        if (at === null || Math.abs(at - g.at) < 0.005) return 'It goes no further that way'
        now = apply(f, { of: p.of, do: 'set_gate', fence: o.id, gate: g.id, to: { at } })
      } else {
        const goes = (q: Point): Point => [q[0] + by[0], q[1] + by[1]]
        now = apply(f, { of: p.of, do: 'set_fence', fence: o.id, to: { path: p.point === undefined ? o.path.map(goes) : withCorner(o, p.point, goes(o.path[p.point])) } })
      }
    }
    const [no, before] = [wrongIn(f, now, p, lot()), wrongIn(f, f, p, lot())]
    return no && no !== before ? no : now
  }
  /** R: a gate opens the other way, and a bed turns. */
  function spun(f: Form, p: Yards): Form | string | null {
    if ('fence' in p) {
      const g = fenceOf(f, p)?.gates?.find((q) => q.id === p.gate)
      return g && !g.gap ? apply(f, { of: p.of, do: 'set_gate', fence: p.fence, gate: g.id, to: { swing: g.swing === 'left' ? 'right' : 'left' } }) : null
    }
    if ('plant' in p) return null
    const now = apply(f, { of: p.of, do: 'set_bed', bed: p.bed, to: { turn: (f.things[p.bed].turn + 90) % 360 } })
    return wrongIn(f, now, p, lot()) ?? now
  }

  /** What a click with a tool would do. from: where a drag began. */
  function placed(f: Form, tool: Exclude<YardTool, { do: 'fence' }>, p: Point, from: Point | null, hit: YardHit | null, e: Keys): { f: Form; pick: Yards | null; wrong: string | null; say: string } {
    const of = f.buildings[0].id
    const at: Point = e.altKey ? p : [half(p[0]), half(p[1])]
    if (tool.do === 'gate') {
      const o = hit && fenceOf(f, hit.pick)
      if (!o) return { f, pick: null, wrong: null, say: f.site.fencing?.length ? 'Point at a fence' : 'Draw a fence first' }
      const marks = cornersAt(o.path)
      const [best] = o.path.slice(1).map((b, i) => { const [k, off] = beside(o.path[i], b, hit.at); return { off, d: marks[i] + Math.max(0, Math.min(1, k)) * (marks[i + 1] - marks[i]) } }).sort((a, b) => a.off - b.off)
      const now = apply(f, { of, do: 'add_gate', fence: o.id, at: e.altKey ? best.d : half(best.d), ...(tool.gap && { gap: true }) })
      if (now === f) return { f, pick: null, wrong: 'There is no room for it on that stretch', say: '' }
      const had = new Set(o.gates?.map((g) => g.id))
      const pick: Yards = { of, fence: o.id, gate: fenceOf(now, { of, fence: o.id })!.gates!.find((g) => !had.has(g.id))!.id }
      return { f: now, pick, wrong: null, say: tool.gap ? 'Click to leave it open there' : 'Click to hang it there' }
    }
    if (tool.do === 'plant') {
      const like = f.site.plants.findLast((o) => o.kind === tool.kind)
      const now = apply(f, { of, do: 'add_plant', plant: { kind: tool.kind, at, radius: like?.radius ?? PLANTS[tool.kind].radius } })
      const pick: Yards = { of, plant: now.site.plants.length - 1 }
      return { f: now, pick, wrong: wrongIn(f, now, pick, lot()), say: 'Click to plant it there' }
    }
    const { least } = BEDS[tool.kind]
    const drawn = from && (Math.abs(p[0] - from[0]) > least / 2 || Math.abs(p[1] - from[1]) > least / 2)
    const start: Point = from ? (e.altKey ? from : [half(from[0]), half(from[1])]) : at
    const bed = drawn ? bedOver(f, tool.kind, start, at) : bedOver(f, tool.kind, [at[0] - 4, at[1] - 1.5], [at[0] + 4, at[1] + (tool.kind === 'garden' ? 2.5 : 1.5)])
    const now = apply(f, { of, do: 'add_bed', kind: tool.kind, ...bed })
    const pick: Yards = { of, bed: now.things.length - 1 }
    return { f: now, pick, wrong: wrongIn(f, now, pick, lot()), say: drawn ? 'Let go to put it there' : 'Drag from corner to corner, or click for a small one' }
  }

  /** The next corner of a fence that is being drawn. ends: it came to a wall, or back to where it began. */
  function corner(f: Form, p: Point, chain: Point[], e: Keys): { p: Point; guides: [Point, Point][]; ends: boolean } {
    const prev = chain.at(-1) ?? null
    const first = chain[0]
    if (!e.altKey && chain.length > 2 && far(first, p) < reach(p)) return { p: first, guides: [], ends: true }
    const s = e.altKey ? { p, guides: [] } : meantFence(f, p, lot(), prev, reach(p))
    return { ...s, ends: !!prev && far(prev, s.p) > 0.5 && around(f).walls.some((q) => offEdge(q, s.p) < 0.03) }
  }
  /** The lot, for whoever works on what is on it. */
  const edge = (f: Form): [Point, Point][] => { const q = f.site.lot ?? lot(); return q ? q.map((p, i) => [p, q[(i + 1) % q.length]]) : [] }
  return { touch, mark, pulled, nudged, spun, placed, corner, edge }
}
export type Yarding = ReturnType<typeof yarding>
