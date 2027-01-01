/**
 * How a parking lot is laid out. The map knows the outline of most of them and the aisles in many, but nobody ever maps the stalls. So
 * they go where a painter would put them: square to both sides of every aisle, and in rows of their own where the map has no aisles.
 */
import { boxOf } from '../base/spots'
import { along, inside, rect, turned } from '../home/house'
import type { Point } from '../home/plan'
import { edge } from '../home/plots'
import { dice, off } from '../base/rough'
import type { Road } from './tile'

/** In feet. Aisle: how wide one is at least, for a car to back out into it. */
export const [WIDE, DEEP, AISLE] = [9, 18, 22]
/** Islands are curbs with something green on them, at both ends of a long row. */
export type Stall = { x: number; z: number; /** Its back is to the aisle, and that is this way. */ turn: number; w: number; d: number; kind: 'stall' | 'care' | 'island' | 'carts' }
export type Lot = { stalls: Stall[]; /** What is painted, each a line from here to there. */ lines: [Point, Point][] }

export const cornersOf = (s: Pick<Stall, 'x' | 'z' | 'turn' | 'w' | 'd'>, less = 0) => rect(-s.w / 2 + less, -s.d / 2 + less, s.w - 2 * less, s.d - 2 * less).map((p) => turned(s.x, s.z, s.turn, p))
/** Whether two of them share any ground: no line can be drawn between them along a side of either. */
function meet(a: Point[], b: Point[]) {
  for (const q of [a, b]) for (let i = 0; i < 2; i++) {
    const [nx, nz] = [q[i + 1][1] - q[i][1], q[i][0] - q[i + 1][0]]
    const [p, r] = [a, b].map((o) => o.map(([x, z]) => x * nx + z * nz))
    if (Math.max(...p) <= Math.min(...r) || Math.max(...r) <= Math.min(...p)) return false
  }
  return true
}
/** The pieces of a line that are straight, however many points the map has on them. */
function straights(line: Point[]) {
  const out: [Point, Point][] = []
  for (let i = 1; i < line.length; i++) {
    const last = out.at(-1)
    const [a, b] = [line[i - 1], line[i]]
    const way = ([p, q]: [Point, Point]) => Math.atan2(q[1] - p[1], q[0] - p[0])
    const bend = last ? way(last) - way([a, b]) : 9
    if (last && Math.abs(Math.atan2(Math.sin(bend), Math.cos(bend))) < 0.05) last[1] = b
    else out.push([a, b])
  }
  return out
}

/**
 * Fills a lot. roads: whatever drives or walks through it. solid: the buildings around. doors: where people want to go, so that those
 * who have it hard to walk get the stalls close by. alone: the outline is only about where to look, and what counts are the aisles.
 */
export function lay(outline: Point[], roads: Road[], solid: Point[][], doors: Point[], alone = false): Lot {
  const xs = outline.map((p) => p[0])
  const zs = outline.map((p) => p[1])
  const box = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]
  const close = (q: Point[], by: number) => q.some(([x, z]) => x > box[0] - by && x < box[2] + by && z > box[1] - by && z < box[3] + by) || q.some((p, i) => { const o = q[i - 1] ?? p; return Math.min(p[0], o[0]) < box[2] + by && Math.max(p[0], o[0]) > box[0] - by && Math.min(p[1], o[1]) < box[3] + by && Math.max(p[1], o[1]) > box[1] - by })
  const ways = roads.filter((r) => !r.over && close(r.line, 40))
  const all_ = ways.filter((r) => r.kind === 'lane' && !r.soft)
  // where the map says which ways have stalls beside them, the others don't
  const aisles = all_.filter((r) => r.aisle && r.line.some((p) => inside(outline, ...p)))
  const lanes = aisles.length || alone ? aisles : all_
  const walls = solid.filter((q) => close(q, 10)).map((w) => ({ w, box: boxOf(w) }))
  const grid = new Map<string, Point[][]>()
  const cell = (n: number) => Math.floor(n / 30)
  const fits = (s: Stall) => {
    const q = cornersOf(s, 0.4)
    const marks: Point[] = [...q, ...q.map(([x, z], i): Point => [(x + q[(i + 1) % 4][0]) / 2, (z + q[(i + 1) % 4][1]) / 2]), [s.x, s.z]]
    if (!marks.every((p) => inside(outline, ...p))) return false
    if (ways.some((r) => marks.some((p) => off(r.line, ...p) < (r.kind === 'lane' ? Math.max(r.width, AISLE) / 2 - 1 : r.width / 2)))) return false
    const [x0, z0, x1, z1] = boxOf(q)
    if (walls.some(({ w, box }) => x0 < box[2] && x1 > box[0] && z0 < box[3] && z1 > box[1] && (marks.some((p) => inside(w, ...p)) || w.some((p) => inside(q, ...p))))) return false
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (grid.get(`${cell(s.x) + i} ${cell(s.z) + j}`)?.some((o) => meet(o, q))) return false
    return true
  }
  const rows: Stall[][] = []
  const keep = (s: Stall) => { const key = `${cell(s.x)} ${cell(s.z)}`; grid.set(key, [...(grid.get(key) ?? []), cornersOf(s, 0.4)]) }
  /** A row along a line, on the side n points to: that is where the cars are, and the aisle is behind them. */
  function row([ax, az]: Point, [bx, bz]: Point, [nx, nz]: Point, far: number, w = WIDE, d = DEEP) {
    const long = Math.hypot(bx - ax, bz - az)
    const many = Math.floor(long / w)
    const [ux, uz] = [(bx - ax) / long, (bz - az) / long]
    const turn = (Math.atan2(nx, -nz) * 180) / Math.PI
    let now: Stall[] = []
    const done = () => { if (now.length > 2 || (w > d && now.length)) { rows.push(now); now.forEach(keep) } now = [] }
    for (let i = 0; i < many; i++) {
      const u = (long - many * w) / 2 + (i + 0.5) * w
      const s: Stall = { x: ax + ux * u + nx * (far + d / 2), z: az + uz * u + nz * (far + d / 2), turn, w, d, kind: 'stall' }
      if (fits(s)) now.push(s)
      else done()
    }
    done()
  }
  for (const r of lanes) for (const [a, b] of straights(r.line)) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (long < 27) continue
    const n: Point = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long]
    for (const side of [1, -1]) row(a, b, [n[0] * side, n[1] * side], Math.max(r.width, AISLE) / 2)
  }
  const size = Math.abs(outline.reduce((sum, [x, z], i) => { const [u, v] = outline[(i + 1) % outline.length]; return sum + x * v - u * z }, 0) / 2)
  if (!alone && rows.flat().length * WIDE * DEEP < size * 0.12) {
    // nobody mapped how one drives here: rows along its longest side, two of them back to back
    const sides = outline.map((p, i): [Point, Point] => [p, outline[(i + 1) % outline.length]]).sort(([a, b], [c, d]) => Math.hypot(d[0] - c[0], d[1] - c[1]) - Math.hypot(b[0] - a[0], b[1] - a[1]))
    const [a, b] = sides[0]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const [ux, uz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
    const m: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    const side = inside(outline, m[0] - uz * 2, m[1] + ux * 2) ? 1 : -1
    const n: Point = [-uz * side, ux * side]
    const back: Point = [-n[0], -n[1]]
    const [us, vs] = [outline.map(([x, z]) => (x - a[0]) * ux + (z - a[1]) * uz), outline.map(([x, z]) => (x - a[0]) * n[0] + (z - a[1]) * n[1])]
    const at = (u: number, v: number): Point => [a[0] + ux * u + n[0] * v, a[1] + uz * u + n[1] * v]
    const [u0, u1, deep] = [Math.min(...us), Math.max(...us), Math.max(...vs)]
    if (deep < DEEP + 4) row(at(u0, 0), at(u1, 0), n, 0.6, 22, Math.min(9, deep - 1))
    else for (let v = 0.6; v < deep; v += 2 * DEEP + AISLE + 2) {
      row(at(u0, v + DEEP), at(u1, v + DEEP), back, 0)
      row(at(u0, v + DEEP + AISLE + 2), at(u1, v + DEEP + AISLE + 2), n, 0)
    }
  }
  const all = rows.flat()
  for (const r of rows) if (r.length > 8) r[0].kind = r.at(-1)!.kind = 'island'
  const free = all.filter((s) => s.kind === 'stall' && s.w < s.d)
  const walk = (s: Stall) => Math.min(...doors.map(([x, z]) => Math.hypot(x - s.x, z - s.z)))
  if (doors.length && free.length > 7) {
    const near = [...free].sort((a, b) => walk(a) - walk(b))
    for (const s of near.slice(0, Math.max(1, Math.min(8, Math.round(free.length / 25))))) s.kind = 'care'
    // and somewhere to leave a cart, not too far out
    if (free.length > 40) for (const k of [0.25, 0.5]) near[Math.floor(near.length * k)].kind = 'carts'
  }
  const lines: Lot['lines'] = []
  for (const r of rows) r.forEach((s, i) => {
    const side = (k: number): [Point, Point] => [turned(s.x, s.z, s.turn, [(k * s.w) / 2, -s.d / 2]), turned(s.x, s.z, s.turn, [(k * s.w) / 2, s.d / 2])]
    // which way a row runs goes by the side of the aisle it is on
    const first = r.length > 1 ? Math.sign((r[1].x - r[0].x) * Math.cos((s.turn * Math.PI) / 180) + (r[1].z - r[0].z) * Math.sin((s.turn * Math.PI) / 180)) || 1 : 1
    // the curb of an island is line enough
    if (s.kind === 'island') return
    if (r[i - 1]?.kind !== 'island') lines.push(side(-first))
    if (i === r.length - 1) lines.push(side(first))
    if (s.kind === 'care') for (let v = -s.d / 2 + 3; v < s.d / 2 - 2; v += 3) lines.push([turned(s.x, s.z, s.turn, [first * (s.w / 2 - 0.2), v]), turned(s.x, s.z, s.turn, [first * (s.w / 2 - 2.6), v + 2])])
  })
  return { stalls: all, lines }
}
/** Which stalls are taken: more of them close to a door, every door getting its share, and never so many that the street has to draw a crowd. */
export function taken(stalls: Stall[], doors: Point[], most: number, seed: number) {
  const roll = dice(seed)
  const crowds = new Map<number, { s: Stall; k: number }[]>()
  for (const s of stalls) {
    if (s.kind !== 'stall') continue
    const [luck, want] = [0.5 + roll() * 1.6, roll()]
    if (want >= 0.4) continue
    const far = doors.map(([x, z]) => Math.hypot(x - s.x, z - s.z))
    const [door, k] = far.reduce((best, v, i): [number, number] => (v < best[1] ? [i, v] : best), [-1, Infinity] as [number, number])
    crowds.set(door, [...(crowds.get(door) ?? []), { s, k: (door < 0 ? 200 : k) * luck }])
  }
  return [...crowds.values()].flatMap((c) => c.sort((a, b) => a.k - b.k).map((o, turn) => ({ ...o, turn }))).sort((a, b) => a.turn - b.turn || a.k - b.k).slice(0, most).map(({ s }) => s)
}
/** The pieces of a way that are not on a lot: there it is all one pavement, without a curb of its own. */
export function outsideOf(line: Point[], lots: Point[][]): Point[][] {
  const near = lots.filter((q) => line.some((p) => edge(q, ...p) < 400))
  if (!near.length) return [line]
  const fine = line.flatMap((p, i): Point[] => { const o = line[i - 1]; if (!o) return [p]; const n = Math.ceil(Math.hypot(p[0] - o[0], p[1] - o[1]) / 10); return Array.from({ length: n }, (_, k): Point => [o[0] + ((p[0] - o[0]) * (k + 1)) / n, o[1] + ((p[1] - o[1]) * (k + 1)) / n]) })
  const on = fine.map((p) => near.some((q) => inside(q, ...p)))
  if (!on.includes(true)) return [line]
  const out: Point[][] = []
  let now: Point[] = []
  fine.forEach((p, i) => {
    // one step into the lot, so that no gap is left at its edge
    if (!on[i] || on[i - 1] === false || on[i + 1] === false) now.push(p)
    else { if (now.length > 1) out.push(now); now = [] }
  })
  if (now.length > 1) out.push(now)
  return out
}
export const stripe = ([a, b]: [Point, Point]) => along(a, b, 0.17)

/** A lot that isn't on the map, and how one gets onto it. */
export type Guess = { outline: Point[]; way: Point[] | null }
/**
 * Where a shop has its parking if the map doesn't say: before its front, as far as there is room up to the street and to the next
 * building. plot: the land that belongs to it, if that is known, which it keeps to.
 */
export function guess(front: { x: number; z: number; turn: number; w: number }, plot: Point[] | null, solid: Point[][], roads: Road[], wet: (x: number, z: number) => boolean): Guess | null {
  const at = (u: number, v: number) => turned(front.x, front.z, front.turn, [u, v])
  const streets = roads.filter((r) => !r.over && (r.kind === 'street' || r.kind === 'main') && off(r.line, front.x, front.z) < 500)
  const walls = solid.filter((q) => q.some(([x, z]) => Math.hypot(x - front.x, z - front.z) < 500))
  const free = (u: number, v: number) => {
    const [x, z] = at(u, v)
    return (!plot || (inside(plot, x, z) && edge(plot, x, z) > 1)) && !wet(x, z) && !walls.some((q) => inside(q, x, z) || edge(q, x, z) < 5) && streets.every((r) => off(r.line, x, z) > r.width / 2 + 14)
  }
  const line = (from: Point, to: Point) => { const n = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 6)); for (let i = 0; i <= n; i++) if (!free(from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n)) return false; return true }
  // the sidewalk is ten feet, and cars begin behind it
  const START = 10
  const half = Math.min(front.w / 2, 150)
  let [a, b, deep] = [-half + 1, half - 1, START]
  while (deep < 135 && line([a, deep + 3], [b, deep + 3])) deep += 3
  if (deep - START < DEEP + 6) return null
  while (a > -half - 70 && line([a - 4, START + 1], [a - 4, deep])) a -= 4
  while (b < half + 70 && line([b + 4, START + 1], [b + 4, deep])) b += 4
  if (b - a < 34) return null
  const outline = ([[a, START], [b, START], [b, deep], [a, deep]] as Point[]).map(([u, v]) => at(u, v))
  // a lane that is on the map already leads here, or a new one does, by the shortest way from either end
  if (roads.some((r) => r.kind === 'lane' && off(r.line, ...at((a + b) / 2, (START + deep) / 2)) < Math.min(b - a, deep - START) / 2)) return { outline, way: null }
  let best: { way: Point[]; far: number } | null = null
  for (const u of [a + 13, b - 13]) for (const r of streets) for (let i = 1; i < r.line.length; i++) {
    const p = at(u, deep - 2)
    const [[ax, az], [bx, bz]] = [r.line[i - 1], r.line[i]]
    const [ex, ez] = [bx - ax, bz - az]
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * ex + (p[1] - az) * ez) / (ex * ex + ez * ez || 1)))
    const q: Point = [ax + ex * t, az + ez * t]
    const far = Math.hypot(q[0] - p[0], q[1] - p[1])
    if (far > 170 || (best && far >= best.far)) continue
    if (walls.some((w) => { for (let k = 0; k <= 10; k++) if (inside(w, p[0] + ((q[0] - p[0]) * k) / 10, p[1] + ((q[1] - p[1]) * k) / 10)) return true; return false })) continue
    best = { way: [at(u, START + Math.min(20, (deep - START) / 2)), p, q], far }
  }
  return { outline, way: best?.way ?? null }
}
