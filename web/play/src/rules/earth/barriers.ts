/**
 * Where a wall, a fence or a hedge of the map really stands: along its own line, open where a street, a path or a gate goes through, and
 * never through a house. The map draws streets as lines, and we give them a width: a wall that would end up on the asphalt moves aside.
 */
import type { Point } from '../home/plan'
import { inside, along } from '../home/house'
import { edge } from '../home/plots'
import { around, pieces } from '../base/spots'
import { clip, cutUp, middle, type Building, type MapTile, type Road } from './tile'
import type { Barrier, Gate } from './what'

/** A straight stretch of it: short enough to go along with the land. */
export type Panel = { a: Point; b: Point; of: Barrier; /** Nothing goes on past this end. */ ends?: [boolean, boolean] }
/** A piece of one that is as thick as the map draws it. faces: which of its sides one can see. */
export type Slab = { outline: Point[]; faces: boolean[]; of: Barrier }
export type Doorway = { at: Point; turn: number; wide: number; of: Barrier }
export type Standing = { panels: Panel[]; slabs: Slab[]; doorways: Doorway[] }

const STEP = 3 // feet between the spots that are asked about
const LONG = 12 // feet; a longer one would hang over a hollow
const ROOM = 1 // feet between a wall and the asphalt
const BESIDE = 12 // feet: as far from a street a retaining wall is the business of the street
const CELL = 24

const size = (q: Point[]) => (q.length < 3 ? 0 : Math.abs(q.reduce((s, [x, z], i) => s + x * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * z, 0)) / 2)

/** free: whether something may stand there at all. known: whether the land there is measured, so that streets come with their own retaining walls. */
export function standing(map: Pick<MapTile, 'barriers' | 'gates' | 'buildings'>, ways: Road[], free: (x: number, z: number) => boolean = () => true, known = false): Standing {
  const out: Standing = { panels: [], slabs: [], doorways: [] }
  if (!map.barriers?.length) return out
  const level = pieces(ways.filter((r) => !r.over))
  const roads = around(level, (p) => p.line, (p) => p.road.width / 2 + BESIDE + 1)
  const houses = around<Building>(map.buildings.filter((b) => b.kind !== 'roof'), (b) => b.outline)
  const gates = around(map.gates ?? [], (g) => [g.at], 8)
  /** One that cars go through is wider: it is on a street. */
  const gateWide = (g: Gate) => (g.wide || roads(...g.at).some(({ road, line }) => road.kind !== 'walk' && near(line, g.at).far < 4) ? 12 : 4.5)
  const near = (line: Point[], [x, z]: Point) => {
    const [[ax, az], [bx, bz]] = line
    const k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)))
    const at: Point = [ax + (bx - ax) * k, az + (bz - az) * k]
    return { at, far: Math.hypot(x - at[0], z - at[1]) }
  }
  /** One walks along the top of a city wall, and not through it. */
  const onTop = (road: Road, [a, b]: Point[], wide: number, [dx, dz]: Point) => wide > 4 && road.kind === 'walk' && Math.abs((b[0] - a[0]) * dz - (b[1] - a[1]) * dx) < 0.35 * Math.hypot(b[0] - a[0], b[1] - a[1])
  /** Where the spot of a wall ends up, or nothing if there can't be one. */
  const spot = (p: Point, wide: number, [dx, dz]: Point): Point | null => {
    let q = p
    for (const { road, line } of roads(...p)) {
      const { at, far } = near(line, q)
      const half = road.width / 2
      if (far < wide && onTop(road, line, wide, [dx, dz])) continue
      if (far >= half + wide / 2 + (road.kind === 'walk' ? 0.4 : ROOM)) continue
      // in the middle of it, somebody walks or drives through
      if (far < half * 0.45 || far < 0.5) return null
      const k = (half + wide / 2 + ROOM + 0.05) / far
      q = [at[0] + (q[0] - at[0]) * k, at[1] + (q[1] - at[1]) * k]
    }
    // moved out of one street, it can be on the next
    if (q !== p && roads(...q).some(({ road, line }) => near(line, q).far < road.width / 2)) return null
    if (gates(...p).some((g) => Math.hypot(g.at[0] - p[0], g.at[1] - p[1]) < gateWide(g) / 2)) return null
    if (houses(...q).some((b) => inside(b.outline, ...q) && !b.holes?.some((h) => inside(h, ...q)))) return null
    return free(...q) ? q : null
  }
  const beside = (p: Point) => known && roads(...p).some(({ road, line }) => road.kind !== 'walk' && near(line, p).far < road.width / 2 + BESIDE)
  /** Whether a street goes across between two spots that are both all right. */
  const through = (a: Point, b: Point, wide: number, way: Point) => roads((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).some(({ road, line: [c, d] }) => {
    if (onTop(road, [c, d], wide, way)) return false
    const side = (p: Point, q: Point, r: Point) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
    return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0
  })

  for (const of of map.barriers) {
    if (of.outline) {
      out.slabs.push(...slabsOf(of, of.outline, map.buildings, level, free))
      continue
    }
    if (!of.line) continue
    let run: Point[] = []
    const done = () => {
      if (run.length > 1) {
        // back to as few corners as it has
        const line = [run[0]]
        for (let i = 1; i < run.length; i++) {
          const [a, b, c] = [line[line.length - 1], run[i], run[i + 1]]
          const far = Math.hypot(b[0] - a[0], b[1] - a[1])
          const bent = c && Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) > 0.06 * far * Math.hypot(c[0] - b[0], c[1] - b[1])
          if (!c || bent || far + STEP > LONG) line.push(b)
        }
        const all = line.slice(1).map((b, i): Panel => ({ a: line[i], b, of })).filter(({ a, b }) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.4)
        all.forEach((p, i) => { if (!i || i === all.length - 1) p.ends = [!i, i === all.length - 1] })
        out.panels.push(...all)
      }
      run = []
    }
    for (let i = 1; i < of.line.length; i++) {
      const [a, b] = [of.line[i - 1], of.line[i]]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const way: Point = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
      const n = Math.max(1, Math.ceil(long / STEP))
      for (let k = i > 1 ? 1 : 0; k <= n; k++) {
        const p: Point = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]
        const q = of.kind === 'retaining' && beside(p) ? null : spot(p, of.wide, way)
        if (!q) { done(); continue }
        const last = run[run.length - 1]
        if (last && (through(last, q, of.wide, way) || Math.hypot(last[0] - q[0], last[1] - q[1]) > STEP * 4)) done()
        const end = run[run.length - 1]
        if (!end || Math.hypot(end[0] - q[0], end[1] - q[1]) > 0.3) run.push(q)
      }
    }
    done()
  }
  // the map draws one wall in many pieces: where the next one goes on there is no end to see
  const tips = out.panels.flatMap((p) => (p.ends ? [...(p.ends[0] ? [{ p, at: p.a }] : []), ...(p.ends[1] ? [{ p, at: p.b }] : [])] : []))
  const tipAt = around(tips, (t) => [t.at], 1)
  for (const { p, at } of tips) if (tipAt(...at).some((o) => (o.p !== p || o.at !== at) && o.p.of.kind === p.of.kind && Math.hypot(o.at[0] - at[0], o.at[1] - at[1]) < 0.8)) p.ends = [at === p.a ? false : p.ends![0], at === p.b ? false : p.ends![1]]
  // a gate stands in the wall that is closest to it
  const lines = around(map.barriers.flatMap((of) => (of.line && of.kind !== 'hedge' && of.kind !== 'rail' ? pieces([{ line: of.line }]).map(({ line }) => ({ of, line })) : [])), (o) => o.line, 3)
  for (const g of map.gates ?? []) {
    if (g.open || !free(...g.at)) continue
    const best = lines(...g.at).map((o) => ({ ...o, ...near(o.line, g.at) })).filter((o) => o.far < 3).sort((p, q) => p.far - q.far)[0]
    if (best) out.doorways.push({ at: best.at, turn: (Math.atan2(best.line[1][1] - best.line[0][1], best.line[1][0] - best.line[0][0]) * 180) / Math.PI, wide: gateWide(g), of: best.of })
  }
  return out
}

/** What is left of a convex shape beside another one. */
export function without(q: Point[], hole: Point[]): Point[][] {
  const out: Point[][] = []
  let rest = q
  const way = hole.reduce((s, [x, z], i) => s + x * hole[(i + 1) % hole.length][1] - hole[(i + 1) % hole.length][0] * z, 0) < 0 ? [...hole].reverse() : hole
  for (let i = 0; i < way.length && rest.length > 2; i++) {
    const [[ax, az], [bx, bz]] = [way[i], way[(i + 1) % way.length]]
    const side = ([x, z]: Point) => (bx - ax) * (z - az) - (bz - az) * (x - ax)
    const [within, beyond]: [Point[], Point[]] = [[], []]
    rest.forEach((p, k) => {
      const n = rest[(k + 1) % rest.length]
      const [s, t] = [side(p), side(n)]
      if (s >= 0) within.push(p)
      if (s <= 0) beyond.push(p)
      if (s * t < 0) { const m: Point = [p[0] + ((n[0] - p[0]) * s) / (s - t), p[1] + ((n[1] - p[1]) * s) / (s - t)]; within.push(m); beyond.push(m) }
    })
    if (size(beyond) > 0.5) out.push(beyond)
    rest = within
  }
  return size(rest) > 0.5 ? out : [q]
}

function slabsOf(of: Barrier, outline: Point[], buildings: Building[], level: { road: Road; line: Point[] }[], free: (x: number, z: number) => boolean): Slab[] {
  const box = (q: Point[]) => [0, 1].flatMap((k) => [Math.min(...q.map((p) => p[k])), Math.max(...q.map((p) => p[k]))])
  const [x0, x1, z0, z1] = box(outline)
  const touches = (q: Point[], by = 0) => { const [a, b, c, d] = box(q); return b > x0 - by && a < x1 + by && d > z0 - by && c < z1 + by }
  const cuts: Point[][] = []
  for (const { road, line: [a, b] } of level) {
    if (!touches([a, b], road.width)) continue
    // only what goes through it: a path on top of a wall, or along its foot, leaves it whole
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const n = Math.max(2, Math.ceil(l / 4))
    const on = Array.from({ length: n + 1 }, (_, i) => inside(outline, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)).filter(Boolean).length
    if (!on || (on * l) / n > Math.max(30, road.width * 2.5)) continue
    const [u, v] = [((b[0] - a[0]) / l) * 2, ((b[1] - a[1]) / l) * 2]
    cuts.push(along([a[0] - u, a[1] - v], [b[0] + u, b[1] + v], road.width / 2 + ROOM))
  }
  for (const b of buildings) if (b.kind !== 'roof' && touches(b.outline) && inside(outline, ...middle(b.outline))) cuts.push(...cutUp(b.outline, []))
  // small enough pieces to go along with the land
  let all: Point[][] = []
  for (const t of cutUp(outline, [])) {
    const [a, c, b, d] = box(t)
    for (let i = Math.floor(a / CELL); i * CELL < c; i++) for (let j = Math.floor(b / CELL); j * CELL < d; j++) {
      const q = clip(t, [[i * CELL, j * CELL], [(i + 1) * CELL, j * CELL], [(i + 1) * CELL, (j + 1) * CELL], [i * CELL, (j + 1) * CELL]])
      if (size(q) > 0.3) all.push(q)
    }
  }
  for (const c of cuts) all = all.flatMap((q) => without(q, c))
  return all.filter((q) => size(q) > 0.5 && free(...middle(q))).map((q) => {
    const m = middle(q)
    return {
      outline: q, of,
      faces: q.map((a, i) => {
        const b = q[(i + 1) % q.length]
        const [x, z, l] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1])]
        if (l < 0.05) return false
        let [nx, nz] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
        if ((m[0] - x) * nx + (m[1] - z) * nz > 0) [nx, nz] = [-nx, -nz]
        const [u, v] = [x + nx * 0.15, z + nz * 0.15]
        return !inside(outline, u, v) || cuts.some((c) => inside(c, u, v))
      }),
    }
  })
}

/** Whether the map has walls or fences of its own around a spot: then nobody has to make some up. */
export function fenced(map: Pick<MapTile, 'barriers'>): (x: number, z: number) => boolean {
  const all = around((map.barriers ?? []).filter((b) => b.kind !== 'rail').flatMap((b) => pieces([{ line: b.line ?? [...b.outline!, b.outline![0]] }])), (p) => p.line, 60)
  return (x, z) => all(x, z).some(({ line }) => edge(line, x, z) < 60)
}
