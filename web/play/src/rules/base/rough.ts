/**
 * A guess at a house nobody has looked at yet, from nothing but its outline on the map: wings, roofs, a garage on the side of
 * the street, windows. The same outline always gives the same house. A blueprint of the real one takes its place.
 */
import { BRANDS } from '../earth/brands'
import { dice } from './dice'
import { inside, turned } from '../home/house'
import type { Point } from '../home/plan'
import { around as sorted, pieces } from './spots'
import { STYLES } from '../earth/styles'
import { type Area, area, type Building, middle, type Road } from '../earth/tile'
import { deepAt, onGround, type Town, townOf } from '../home/townhouse'

export { dice } from './dice'

/** One wing: its middle, its size, its turn, how high the walls go, and the roof on it. */
export type Wing = { x: number; z: number; w: number; d: number; turn: number; eave: number; roof: 'gable' | 'hip' | 'flat'; ridge: number }
/** Something flat on a wall: the middle of its foot, the way it looks, and its size. */
export type Face = { x: number; y: number; z: number; turn: number; w: number; h: number }
export type Rough = { wings: Wing[]; corners: [x: number, z: number, high: number][]; windows: Face[]; garage?: Face; door?: Face; drive?: Point[]; /** The side a shop shows to the street, up to the next floor. */ shop?: Face; /** What there is behind it, for whoever walks in: as wide as its front, and how deep. */ room?: number; /** For a town house: all but its shop is in here, and it has no wings one could see. */ town?: Town }

/** The way most of an outline runs, in degrees. */
export function grain(q: Point[]) {
  let [s, c] = [0, 0]
  q.forEach(([x, z], i) => {
    const [u, v] = q[(i + 1) % q.length]
    const [a, l] = [Math.atan2(v - z, u - x) * 4, Math.hypot(u - x, v - z)]
    s += Math.sin(a) * l
    c += Math.cos(a) * l
  })
  return (Math.atan2(s, c) / 4) * (180 / Math.PI)
}

/** The fewest large rectangles that cover an outline, overlapping where wings meet. */
export function rectangles(q: Point[]): { turn: number; list: [x0: number, z0: number, x1: number, z1: number][] } {
  const turn = grain(q)
  const flat = q.map((p) => turned(0, 0, -turn, p))
  const marks = (k: 0 | 1) => {
    const all = flat.map((p) => p[k]).sort((a, b) => a - b)
    const groups: number[][] = []
    for (const v of all) (groups.length && v - groups.at(-1)![0] < 2.2 ? groups.at(-1)! : (groups.push([]), groups.at(-1)!)).push(v)
    return groups.map((g) => g.reduce((a, b) => a + b, 0) / g.length)
  }
  const [xs, zs] = [marks(0), marks(1)]
  const [nx, nz] = [xs.length - 1, zs.length - 1]
  const full = Array.from({ length: nx }, (_, i) => Array.from({ length: nz }, (_, j) => inside(flat, (xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)))
  const open = full.map((r) => [...r])
  const list: [number, number, number, number][] = []
  while (list.length < 6 && open.some((r) => r.some(Boolean))) {
    let best = [0, 0, 0, 0, 0, 0]
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++)
        for (let k = i, deep = nz; k < nx && full[k][j]; k++) {
          let d = j
          while (d < deep && full[k][d]) d++
          deep = d
          let fresh = 0
          for (let a = i; a <= k; a++) for (let b = j; b < deep; b++) if (open[a][b]) fresh += (xs[a + 1] - xs[a]) * (zs[b + 1] - zs[b])
          const size = (xs[k + 1] - xs[i]) * (zs[deep] - zs[j])
          if (fresh > 0 && fresh * 2 + size > best[4]) best = [i, j, k + 1, deep, fresh * 2 + size, fresh]
        }
    const [i, j, k, l, , fresh] = best
    if (!fresh) break
    for (let a = i; a < k; a++) for (let b = j; b < l; b++) open[a][b] = false
    if (fresh > 12 || !list.length) list.push([xs[i], zs[j], xs[k], zs[l]])
  }
  return { turn, list }
}

/** The closest point on any road that a house may face. */
export function nearestRoad(roads: Road[], x: number, z: number) {
  let best: { x: number; z: number; far: number; width: number } | null = null
  for (const r of roads) {
    if (r.kind === 'walk') continue
    for (let i = 0; i + 1 < r.line.length; i++) {
      const [[ax, az], [bx, bz]] = [r.line[i], r.line[i + 1]]
      const [ex, ez] = [bx - ax, bz - az]
      const k = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)))
      const [px, pz] = [ax + ex * k, az + ez * k]
      const far = Math.hypot(px - x, pz - z) * (r.kind === 'main' ? 1.6 : 1) // backs onto a main road rather than facing it
      if (!best || far < best.far) best = { x: px, z: pz, far, width: r.width }
    }
  }
  return best
}

/**
 * The same for whoever asks about many spots: only the streets around each are looked at. What isn't among them is further off than by,
 * in feet, and to a main road it is further still. So an answer from closer than that is the answer, and for any other all of them are asked.
 */
export function nearestOf(roads: Road[], by = 120) {
  const at = sorted(pieces(roads.filter((r) => r.kind !== 'walk')).map(({ road, line }) => ({ ...road, line })), (r) => r.line, by)
  return (x: number, z: number) => {
    const best = nearestRoad(at(x, z), x, z)
    return best && best.far < by - 0.01 ? best : nearestRoad(roads, x, z)
  }
}

/** How far a line is from a spot. */
export function off(line: Point[], x: number, z: number) {
  let best = Infinity
  for (let i = 1; i < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i - 1], line[i]]
    const [ex, ez] = [bx - ax, bz - az]
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)))
    best = Math.min(best, Math.hypot(x - ax - ex * t, z - az - ez * t))
  }
  return best
}
/** How far it is to a line when going straight ahead, if one gets there at all. */
function ahead(line: Point[], [x, z]: Point, [dx, dz]: Point) {
  let best = Infinity
  for (let i = 1; i < line.length; i++) {
    const [ax, az, bx, bz] = [line[i - 1][0] - x, line[i - 1][1] - z, line[i][0] - x, line[i][1] - z]
    const [s, t] = [ax * dz - az * dx, bx * dz - bz * dx]
    if (s > 0 === t > 0) continue
    const k = s / (s - t)
    const far = (ax + (bx - ax) * k) * dx + (az + (bz - az) * k) * dz
    if (far >= 0) best = Math.min(best, far)
  }
  return best
}
/** Where one walks into a shop: how far from the middle of its front, how wide and how high. The panes beside it are as wide. */
export function doorOf(f: Face): { u: number; w: number; h: number; panes: number; at: number; glass: number } {
  const wide = f.w - 3
  const glass = Math.min(8.6, f.h - Math.min(3.4, f.h * 0.24) - 1.4)
  const panes = Math.max(2, Math.round(wide / 7))
  const at = Math.floor(panes / 2)
  return { u: ((at + 0.5) / panes - 0.5) * wide, w: wide / panes - 0.25, h: glass + 1, panes, at, glass }
}
/** What stands around a building: the others, and the parking lots. A shop looks at those who come, and never at a wall. */
export type Around = { solid: Building[]; lots: Point[][]; /** The banks of every canal and river. */ water?: Point[][]; /** The same, by the spot one asks for. */ near?: (x: number, z: number) => Building[]; ways?: (x: number, z: number) => { road: Road; line: Point[] }[] }
export const aroundOf = (solid: Building[], areas: Area[]): Around => ({ solid, lots: areas.filter((a) => a.kind === 'parking').map((a) => a.outline), water: areas.filter((a) => a.kind === 'water').map(({ outline }) => [...outline, outline[0]]) })
/** For whoever asks about all the houses of a tile: everything in there sorted by where it is. */
export const sortedOf = (solid: Building[], areas: Area[], roads: Road[]): Around => ({ ...aroundOf(solid, areas), near: sorted(solid, (b) => b.outline, 4), ways: sorted(pieces(roads), (p) => p.line, (p) => p.road.width / 2 + 36) })
/**
 * Where somebody has mapped a way in: a path that ends at a wall, or a small roof that leans on one. Whoever drew those has been there, so
 * they count for more than any guess.
 */
export function waysIn(b: Building, around: Around | undefined, roads: Road[]): Point[] {
  const ring = [...b.outline, b.outline[0]]
  const spots = ring.slice(1).flatMap((q, i): Point[] => { const p = ring[i]; const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 40)); return Array.from({ length: n }, (_, k) => [p[0] + ((q[0] - p[0]) * (k + 0.5)) / n, p[1] + ((q[1] - p[1]) * (k + 0.5)) / n]) })
  const walks = around?.ways ? [...new Set(spots.flatMap((p) => around.ways!(...p).map((o) => o.road)))].filter((r) => r.kind === 'walk') : roads.filter((r) => r.kind === 'walk')
  const same = (p: Point, q: Point) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 0.3
  // where two paths meet next to a wall both of them go on
  const ends = walks.flatMap((r) => [r.line[0], r.line.at(-1)!].filter((p) => off(ring, ...p) < 8 && !walks.some((o) => o !== r && o.line.some((q) => same(p, q)))))
  const near = around?.near ? [...new Set(spots.flatMap((p) => around.near!(...p)))] : (around?.solid ?? [])
  const roofs = near.filter((o) => o.kind === 'roof' && !o.trade && Math.abs(area(o.outline)) < 420 && o.outline.some((p) => off(ring, ...p) < 3 || inside(b.outline, ...p)))
  return [...ends, ...roofs.map((o) => middle(o.outline))]
}
type Box = [x0: number, z0: number, x1: number, z1: number]
const boxOf = (line: Point[]): Box => line.reduce<Box>(([a, b, c, d], [x, z]) => [Math.min(a, x), Math.min(b, z), Math.max(c, x), Math.max(d, z)], [Infinity, Infinity, -Infinity, -Infinity])
const lineOf = (line: Point[]) => ({ line, box: boxOf(line) })
/** How far ahead a line is, without looking at each piece of one that lies to the side or behind. */
function seenFrom({ line, box: [a, b, c, d] }: { line: Point[]; box: Box }, from: Point, out: Point) {
  const x = (a + c) / 2 - from[0], z = (b + d) / 2 - from[1], w = (c - a) / 2, h = (d - b) / 2, [dx, dz] = out
  if (Math.abs(x * dz - z * dx) > w * Math.abs(dz) + h * Math.abs(dx) + 0.1 || x * dx + z * dz + w * Math.abs(dx) + h * Math.abs(dz) < -0.1) return Infinity
  return ahead(line, from, out)
}
/** Whether something may be as close as that at all. Most of a town is not, and its lines needn't be looked at. */
const within = ([a, b, c, d]: Box, [x, z]: Point, far: number) => x >= a - far && z >= b - far && x <= c + far && z <= d + far
/** How much of a front a shop takes in a building that is mostly something else, in feet. */
const TENANT = 48
export function rough(b: Building, roads: Road[], town_?: Around): Rough {
  const roll = dice(b.id)
  const size = area(b.outline)
  const { turn, list } = rectangles(b.outline)
  const biggest = Math.max(...list.map(([a, c, d, e]) => (d - a) * (e - c)))
  const guess = b.kind === 'house' && size < 3600 && roll() < 0.5 ? 2 : 1
  const hipped = roll() < 0.3
  // where it was measured nothing is left to chance: the roof as it is, and as many floors as fit below it
  const flat = b.kind === 'house' && b.roof === 'flat'
  const hip = b.roof ? b.roof === 'hipped' || b.roof === 'pyramidal' : hipped
  const loft = flat ? 0 : Math.min(...list.filter(([a, c, d, e]) => (d - a) * (e - c) === biggest).map(([a, c, d, e]) => Math.min(d - a, e - c))) * 0.225
  const storeys = b.levels ?? (b.kind === 'house' && b.high ? Math.max(1, Math.min(4, Math.round((b.high - loft - 1.2) / 9))) : guess)
  const wings = list.map(([x0, z0, x1, z1]): Wing => {
    const [x, z] = turned(0, 0, turn, [(x0 + x1) / 2, (z0 + z1) / 2])
    const [w, d] = [x1 - x0, z1 - z0]
    const eave = b.kind === 'hall' ? 13 * (b.levels ?? 1) + 3 : b.kind === 'shed' ? 7 : b.kind === 'roof' ? (b.trade === 'fuel' ? 17.5 : 9) : 1.2 + 9 * (w * d > biggest * 0.55 ? storeys : 1)
    const roof = flat || b.kind === 'hall' || (b.kind === 'roof' && b.trade === 'fuel') ? 'flat' : hip && w * d > biggest * 0.4 ? 'hip' : 'gable'
    // the ridge runs the long way
    return { x, z, ...(w >= d ? { w, d, turn } : { w: d, d: w, turn: turn + 90 }), eave, roof, ridge: eave + (roof === 'flat' ? 0 : Math.min(w, d) * 0.5 * 0.45) }
  })
  /** How high the walls are at a spot just inside them. */
  const wallAt = (x: number, z: number) => Math.max(0, ...wings.filter((w) => { const [u, v] = turned(0, 0, -w.turn, [x - w.x, z - w.z]); return Math.abs(u) <= w.w / 2 + 0.4 && Math.abs(v) <= w.d / 2 + 0.4 }).map((w) => w.eave))
  const out: Rough = { wings, corners: b.outline.map(([x, z], i, q) => { const [m, n] = [q[(i + q.length - 1) % q.length], q[(i + 1) % q.length]]; const [cx, cz] = [x * 0.98 + (m[0] + n[0]) * 0.01, z * 0.98 + (m[1] + n[1]) * 0.01]; return [x, z, wallAt(cx, cz) || wallAt(2 * x - cx, 2 * z - cz)] }), windows: [] }
  if (b.kind === 'roof') return out
  const town = townOf(b, town_?.near ?? (() => town_?.solid ?? []), town_?.ways ?? (() => pieces(roads)))
  if (town) {
    out.town = town
    out.wings = [{ ...wings[0], eave: town.eave, roof: 'flat', ridge: town.eave }]
  }

  // sides of the wings that are really outside, each facing away from its wing
  type Side = { x: number; z: number; out: Point; along: Point; long: number; eave: number; turn: number }
  const walls = town && (b.parts ? onGround(town.walls, b.parts) : town.walls)
  const sides: Side[] = walls ? walls.map((w) => ({ ...w, eave: town.ground })) : wings.flatMap((w) =>
    [0, 90, 180, 270].map((k): Side => {
      const [long, deep] = k % 180 ? [w.d, w.w] : [w.w, w.d]
      const t = w.turn + k
      const facing = turned(0, 0, t, [0, 1])
      return { x: w.x + (facing[0] * deep) / 2, z: w.z + (facing[1] * deep) / 2, out: facing, along: turned(0, 0, t, [1, 0]), long, eave: w.eave, turn: t }
    }),
  ).flatMap((s) => {
    // only the stretch that no other wing covers
    const n = Math.max(1, Math.round(s.long / 2))
    const free = Array.from({ length: n }, (_, i) => { const u = ((i + 0.5) / n - 0.5) * s.long; return !wallAt(s.x + s.along[0] * u + s.out[0], s.z + s.along[1] * u + s.out[1]) })
    const runs: Side[] = []
    for (let i = 0; i < n; i++) {
      if (!free[i]) continue
      let j = i
      while (j < n && free[j]) j++
      const u = ((i + j) / 2 / n - 0.5) * s.long
      runs.push({ ...s, x: s.x + s.along[0] * u, z: s.z + s.along[1] * u, long: ((j - i) / n) * s.long })
      i = j
    }
    return runs
  })
  const taken: { x: number; z: number; w: number }[] = []
  const onSide = (s: Side, u: number, y: number, w: number, h: number): Face => ({ x: s.x + s.along[0] * u, y, z: s.z + s.along[1] * u, turn: s.turn, w, h })
  const ways_ = b.kind === 'shed' ? [] : waysIn(b, town_, roads)
  /** The spot on a wall that a way in leads to, if it is close enough to that. */
  const ledTo = (s: Side, reach = 9) => ways_.map(([x, z]) => { const [dx, dz] = [x - s.x, z - s.z]; return { u: dx * s.along[0] + dz * s.along[1], v: Math.abs(dx * s.out[0] + dz * s.out[1]) } }).filter((o) => o.v < reach && Math.abs(o.u) < s.long / 2 + 5).sort((p, q) => p.v - q.v)[0]
  /** How far the building sticks out next to an end of a wall, or how far it steps back there, which is less than nothing. Nothing at all where it ends. */
  const beside = (s: Side, k: 1 | -1) => {
    const [x, z] = [s.x + s.along[0] * k * (s.long / 2 + 1.6), s.z + s.along[1] * k * (s.long / 2 + 1.6)]
    for (let v = 24; v > -24; v -= 1) if (wallAt(x + s.out[0] * v, z + s.out[1] * v)) return v
    return null
  }
  /** What a wall looks like from the street: a porch sticks out a little, and a nook is where the house steps back beside the garage. */
  const shape = (s: Side) => {
    const [l, r] = [beside(s, -1), beside(s, 1)]
    const back = (v: number | null) => v === null || (v < -2 && v > -13)
    if (s.long >= 4.5 && s.long < 18 && back(l) && back(r) && (l ?? r) !== null) return { is: 'porch' as const, k: 0 }
    const k = (l ?? 0) > 2.5 ? -1 : (r ?? 0) > 2.5 ? 1 : 0
    return k && s.long >= 4.5 ? { is: 'nook' as const, k: (l ?? 0) > 2.5 && (r ?? 0) > 2.5 && s.long < 20 ? 0 : k } : null
  }
  const street = b.kind === 'hall' ? null : b.front ? { x: b.front[0], z: b.front[1], far: Math.hypot(b.front[0] - middle(b.outline)[0], b.front[1] - middle(b.outline)[1]) } : nearestRoad(roads, ...middle(b.outline))
  if (!town && street) {
    const seen = (s: Side) => { const [dx, dz] = [street.x - s.x, street.z - s.z]; const l = Math.hypot(dx, dz) || 1; return { s, face: (dx * s.out[0] + dz * s.out[1]) / l, far: l } }
    const all = sides.map(seen)
    const front = all.filter((o) => o.face > 0.6).sort((p, q) => p.far - q.far)
    const shapes = new Map(front.map((o) => [o.s, shape(o.s)]))
    if (b.kind === 'house' && street.far < 220) {
      // at the end of its driveway, if the map has that, or else on the side to the street
      const d = b.drive
      const off = (s: Side) => { const [dx, dz] = [d![0] - s.x, d![1] - s.z]; return { u: dx * s.along[0] + dz * s.along[1], v: dx * s.out[0] + dz * s.out[1] } }
      const led = d && sides.filter((s) => s.long >= 11).map((s) => ({ s, ...off(s) })).filter((o) => o.v > -12 && Math.abs(o.u) < o.s.long / 2 + 8).sort((p, q) => Math.abs(p.v) + Math.max(0, Math.abs(p.u) - p.s.long / 2) * 2 - Math.abs(q.v) - Math.max(0, Math.abs(q.u) - q.s.long / 2) * 2)[0]
      const g = led ?? front.find((o) => o.s.long >= 11 && shapes.get(o.s)?.is !== 'porch')
      if (g) {
        const w = g.s.long >= 19 ? 16 : 9
        const most = g.s.long / 2 - w / 2 - 1
        const u = led ? Math.max(-most, Math.min(most, led.u)) : g.s.long > 34 ? (roll() < 0.5 ? -1 : 1) * (g.s.long / 2 - w / 2 - 2.5) : 0
        const f = (out.garage = onSide(g.s, u, 0, w, 7.2))
        taken.push({ ...f, w: w + 2 })
        const [ox, oz] = g.s.out
        const road = nearestRoad(roads, f.x + ox * 20, f.z + oz * 20) ?? { ...street, width: 30 }
        const reach = led ? Math.max(22, led.v + 4) : Math.max(8, (road.x - f.x) * ox + (road.z - f.z) * oz - road.width / 2 + 1.5)
        const half = w / 2 + 1
        const [ax, az] = g.s.along
        if (reach < 130) out.drive = ([[-half, 0], [half, 0], [half, reach], [-half, reach]] as Point[]).map(([p, q]) => [f.x + ax * p + ox * q, f.z + az * p + oz * q])
      }
    }
    // where a path of the map ends, or else on the porch, in the nook beside the garage, or wherever there is room to the street
    const led = all.map((o) => ({ ...o, to: ledTo(o.s) })).filter((o) => o.to && o.s.long > 4).sort((p, q) => q.face - p.face)
    const nice = (s: Side) => (shapes.get(s) ? 26 : 0)
    for (const { s, to } of [...led, ...[...front.sort((p, q) => p.far - nice(p.s) - q.far + nice(q.s)), ...all.filter((o) => o.face <= 0.6).sort((p, q) => q.face - p.face)].map((o) => ({ ...o, to: undefined }))]) {
      const edge = Math.max(0, s.long / 2 - 3)
      const k = shapes.get(s)?.k ?? 0
      const spots = [...(to ? [Math.max(-edge, Math.min(edge, to.u))] : []), ...(k ? [k * Math.max(0, edge - 1.5)] : []), 0, -edge, edge]
      const u = spots.find((v) => Math.abs(v) <= s.long / 2 - 2 && !taken.some((t) => Math.hypot(t.x - s.x - s.along[0] * v, t.z - s.z - s.along[1] * v) < t.w / 2 + 2))
      if (u === undefined) continue
      out.door = onSide(s, u, 0.6, 3.2, 6.9)
      taken.push({ ...out.door, w: 5 })
      break
    }
  }
  if (b.kind === 'shed') return out
  // which way a business looks. In a row of houses along a street that is the street, and out of town it is wherever one parks
  const sells = !!(b.trade && BRANDS[b.trade])
  let ranked: Side[] = []
  if (sells || (town && b.kind === 'hall' && STYLES[town.look].lots)) {
    // the shops of one building all look the same way, and so it is asked once for the whole row
    const { row } = b
    const [mx, mz] = row ? [(row.from[0] + row.to[0]) / 2, (row.from[1] + row.to[1]) / 2] : middle(b.outline)
    const with_ = (o: Building) => o === b || (!!row && Math.floor(o.id / 8) === Math.floor(b.id / 8))
    const SEEN = 900
    const by = <X>(list: X[], line: (o: X) => Point[]) => list.filter((o) => line(o).some(([x, z], i, q) => { const [u, v] = q[i - 1] ?? [x, z]; return Math.min(x, u) < mx + SEEN && Math.max(x, u) > mx - SEEN && Math.min(z, v) < mz + SEEN && Math.max(z, v) > mz - SEEN }))
    const near = by((town_?.solid ?? []).filter((o) => !with_(o) && o.kind !== 'roof'), (o) => o.outline).map((o) => lineOf([...o.outline, o.outline[0]]))
    const ways = by(roads.filter((r) => r.kind !== 'walk'), (r) => r.line)
    const streets = ways.filter((r) => r.kind !== 'lane').map((r) => ({ ...r, ...lineOf(r.line) }))
    const lanes = ways.filter((r) => r.kind === 'lane').map((r) => ({ ...r, box: boxOf(r.line) }))
    const lots = (town_?.lots ?? []).map((q) => ({ q, box: boxOf(q) }))
    const wet = by(town_?.water ?? [], (q) => q).map(lineOf)
    const facing = (s: Side, x: number, z: number) => { const [dx, dz] = [x - mx, z - mz]; return Math.max(0, (dx * s.out[0] + dz * s.out[1]) / (Math.hypot(dx, dz) || 1)) }
    /** The street that is nearest, which is what counts where nothing else is known. */
    const to = nearestRoad(streets, mx, mz) ?? nearestRoad(roads, mx, mz)
    /**
     * How good a side is, by what one sees from three spots along it: cars parked before it, and behind them a street, the bigger the
     * better. What lies past a canal or behind another building is no way for anybody to come.
     */
    const good = (s: Side) => {
      let sum = 0
      for (const k of [-0.32, 0, 0.32]) {
        const from: Point = [s.x + s.along[0] * s.long * k + s.out[0], s.z + s.along[1] * s.long * k + s.out[1]]
        const wall = Math.min(...near.map((q) => seenFrom(q, from, s.out)))
        const end = Math.min(SEEN, wall, ...wet.map((q) => seenFrom(q, from, s.out)))
        const spots = [25, 45, 65, 90, 120, 160, 200].map((v): [number, Point] => [v, [from[0] + s.out[0] * v, from[1] + s.out[1] * v]]).filter(([v]) => v < end)
        const cars = Math.min(1, spots.filter(([, p]) => lots.some(({ q, box }) => within(box, p, 1) && inside(q, ...p)) || lanes.some((r) => r.aisle && within(r.box, p, 28) && off(r.line, ...p) < 28)).length / 3)
        const lane = spots.some(([v, p]) => v < 50 && lanes.some((r) => within(r.box, p, 16) && off(r.line, ...p) < 16))
        const street = Math.max(0, ...streets.map((r) => { const v = seenFrom(r, from, s.out); return v < end ? (r.kind === 'main' ? 1 : 0.6) * (1 - v / SEEN / 1.4) : 0 }))
        sum += (wall < 5 ? 0.02 : wall < 12 ? 0.04 : wall < 20 ? 0.1 : wall < 29 ? 0.4 : 1) * (0.3 + cars * 2.4 + street + (lane ? 0.15 : 0) + (to ? facing(s, to.x, to.z) * 0.25 : 0))
      }
      return Math.min(s.long, 70) * (sum + (!row && ledTo(s) ? 2 : 0))
    }
    // whoever fills up walks from the pumps to the door
    ranked = sides.filter((s) => s.long > (town ? 7 : 12)).map((s) => ({ s, good: b.pumps ? Math.min(s.long, 70) * (0.35 + facing(s, ...b.pumps)) : good(s) })).sort((p, q) => q.good - p.good).map((o) => o.s)
    if (row) {
      const long = Math.hypot(row.to[0] - row.from[0], row.to[1] - row.from[1]) || 1
      const along: Point = [(row.to[0] - row.from[0]) / long, (row.to[1] - row.from[1]) / long]
      const faces = ([[along[1], -along[0]], [-along[1], along[0]]] as Point[]).map((out) => ({ out, good: good({ x: mx + (out[0] * row.deep) / 2, z: mz + (out[1] * row.deep) / 2, out, along, long, eave: 0, turn: 0 }) }))
      const { out: to_ } = faces[0].good >= faces[1].good ? faces[0] : faces[1]
      const turned_ = (s: Side) => (s.out[0] * to_[0] + s.out[1] * to_[1] > 0.9 ? 1 : 0)
      ranked.sort((p, q) => turned_(q) - turned_(p) || (turned_(p) ? q.long - p.long : 0))
    }
    const best = sells ? ranked[0] : undefined
    if (best) {
      // in a tall building it has a piece of the ground floor, by the way in if the map knows that, and never all of the wall
      const tall = town && town.floors > 2
      const w = Math.min(best.long, town ? STYLES[town.look].front : Infinity, tall ? TENANT : Infinity)
      const most = (best.long - w) / 2
      out.shop = onSide(best, tall ? Math.max(-most, Math.min(most, ledTo(best)?.u ?? 0)) : 0, 0, w, best.eave)
      const { shop: f } = out
      // what is drawn part by part has no hole in its wall, and so no room behind it
      if (town) out.room = b.parts ? 0 : Math.min(...[-0.46, -0.2, 0, 0.2, 0.46].map((k) => deepAt(town.outline, [f.x + best.along[0] * f.w * k, f.z + best.along[1] * f.w * k], [-best.out[0], -best.out[1]])), Math.max(110, f.w))
    }
  }
  if (town) {
    // whoever lives over the shops has a door as well
    const front = walls!.filter((w) => w.low < 9 && w.long > 7).sort((p, q) => +q.street - +p.street || q.long - p.long)
    // nobody lives over a school or an office out of town: there is one way in, and it looks at those who come
    const at = (w: Town['walls'][number]) => ranked.findIndex((s) => s.x === w.x && s.z === w.z)
    const rank = (w: Town['walls'][number]) => (ledTo({ ...w, eave: 0 }) ? 0 : 100) + (at(w) + 1 || 99)
    if (!sells && (ranked.length || ways_.length)) front.sort((p, q) => rank(p) - rank(q))
    for (const w of front) {
      const to = ledTo({ ...w, eave: 0 })
      const most = w.long / 2 - 3.4
      const u = [...(to && most > 0 ? [Math.max(-most, Math.min(most, to.u))] : []), 0, w.long / 2 - 3.4, 3.4 - w.long / 2].find((v) => { const f = onSide({ ...w, eave: 0 }, v, 0, 0, 0); return !out.shop || Math.hypot(f.x - out.shop.x, f.z - out.shop.z) > out.shop.w / 2 + 2.4 || out.shop.turn !== w.turn })
      if (u === undefined || w.long / 2 - Math.abs(u) < 3) continue
      out.door = onSide({ ...w, eave: 0 }, u, 0.6, 3.8, 7.6)
      break
    }
    return out
  }
  for (const s of sides) {
    if (out.shop && Math.hypot(out.shop.x - s.x, out.shop.z - s.z) < 0.1 && out.shop.turn === s.turn) continue
    const n = Math.floor((s.long - 3) / (b.kind === 'hall' ? 14 : 9.5))
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * (s.long - 3)
      const w = b.kind === 'hall' ? 7 : 3.4 + Math.round(roll() * 2)
      for (let y = 3.6; y + 5 < s.eave; y += 9) {
        const f = onSide(s, u, y, w, 4.2)
        if (y > 8 || !taken.some((t) => Math.hypot(t.x - f.x, t.z - f.z) < (t.w + w) / 2 + 0.6)) out.windows.push(f)
      }
    }
  }
  return out
}

/**
 * A tree that was measured from the air stands where its crown is, which can be over a sidewalk: its trunk goes next to it, on the side it leans to, away from the
 * street if that is right in the middle. Nothing where there is no room beside it either.
 */
export function offWalks([x, z]: Point, roads: Road[], trunk = 1.1): Point | null {
  for (let tries = 0; tries < 3; tries++) {
    let moved = false
    for (const r of roads) {
      if (r.kind !== 'walk') continue
      const room = r.width / 2 + trunk
      for (let i = 0; i + 1 < r.line.length; i++) {
        const [[ax, az], [bx, bz]] = [r.line[i], r.line[i + 1]]
        const [ex, ez] = [bx - ax, bz - az]
        const l = Math.hypot(ex, ez)
        if (!l) continue
        const k = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (l * l)))
        const [dx, dz] = [x - ax - ex * k, z - az - ez * k]
        const far = Math.hypot(dx, dz)
        if (far >= room - 0.01) continue
        let [nx, nz] = far > 0.3 ? [dx / far, dz / far] : [-ez / l, ex / l]
        if (far <= 0.3) {
          const street = nearestRoad(roads, x, z)
          if (street && (street.x - x) * nx + (street.z - z) * nz > 0) [nx, nz] = [-nx, -nz]
        }
        ;[x, z] = [ax + ex * k + nx * room, az + ez * k + nz * room]
        moved = true
      }
    }
    if (!moved) return [x, z]
  }
  return null
}

/** Street trees and garden trees, where there is room for them: x, z and how wide the crown is. */
export function plant(b: Building[], built: Rough[], roads: Road[], free: (x: number, z: number) => boolean): [number, number, number][] {
  const out: [number, number, number][] = []
  b.forEach((house) => {
    if (house.kind !== 'house') return
    const roll = dice(house.id + 7)
    const [mx, mz] = middle(house.outline)
    const reach = Math.max(...house.outline.map(([x, z]) => Math.hypot(x - mx, z - mz)))
    for (let n = Math.floor(roll() * 4); n > 0; n--) {
      const [a, r, wide] = [roll() * Math.PI * 2, reach + 5 + roll() * 22, 4 + roll() * 5]
      const [x, z] = [mx + Math.cos(a) * r, mz + Math.sin(a) * r]
      const clear = (q: Point[], by: number) => !inside(q, x, z) && q.every((p, k) => { const o = q[(k + 1) % q.length]; const [ex, ez] = [o[0] - p[0], o[1] - p[1]]; const t = Math.max(0, Math.min(1, ((x - p[0]) * ex + (z - p[1]) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(x - p[0] - ex * t, z - p[1] - ez * t) > by })
      const near = b.map((o, k) => [o, built[k]] as const).filter(([o]) => Math.hypot(o.outline[0][0] - x, o.outline[0][1] - z) < 140)
      if (!free(x, z) || near.some(([o, r_]) => !clear(o.outline, wide + 1) || (r_.drive && !clear(r_.drive, 3)))) continue
      if (roads.some((road) => road.line.some((p, k) => k > 0 && !clear([road.line[k - 1], p], road.width / 2 + 3)))) continue
      if (out.some(([u, v, w]) => Math.hypot(u - x, v - z) < w + wide)) continue
      out.push([x, z, wide])
    }
  })
  return out
}

/** Points along a line, a few feet apart. */
const along = (line: Point[]) => line.slice(1).flatMap((b, i) => { const a = line[i]; const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)); return Array.from({ length: n }, (_, k): Point => [a[0] + ((b[0] - a[0]) * (k + 1)) / n, a[1] + ((b[1] - a[1]) * (k + 1)) / n]) })
/**
 * What is paved in front of a house nobody has looked at: its drive as it was guessed, and a walk from the door to that, or to the
 * street where that is close. blocked: whether something else is there, like another building or a drive that the map does have.
 */
export function pavedBefore(b: Pick<Building, 'outline'>, r: Pick<Rough, 'door' | 'drive'>, roads: Road[], blocked: (x: number, z: number) => boolean): { drive?: Point[]; walk?: Point[] } {
  const free = (line: Point[]) => along(line).every(([x, z]) => !blocked(x, z) && !inside(b.outline, x, z))
  const half = (p: Point, q: Point): Point => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
  const drive = r.drive && free([half(r.drive[0], r.drive[1]), half(r.drive[2], r.drive[3])]) ? r.drive : undefined
  if (!r.door) return { drive }
  const { x, z, turn } = r.door
  const out = (u: number, v: number) => turned(x, z, turn, [u, v])
  const from = out(0, 0.6)
  if (drive) {
    const own = drive.map(([p, q]) => turned(0, 0, -turn, [p - x, q - z]))
    const [us, vs] = [own.map((p) => p[0]), own.map((p) => p[1])]
    const v = Math.max(5, Math.min(...vs) + 3)
    const u = Math.min(...us) > 0 ? Math.min(...us) : Math.max(...us)
    const line = [from, out(0, v), out(u, v)]
    if (Math.min(...us) * Math.max(...us) > 0 && Math.abs(u) < 45 && v < Math.min(40, Math.max(...vs)) && free(line)) return { drive, walk: line }
  }
  const street = nearestRoad(roads, ...out(0, 20))
  if (!street) return { drive }
  const [, far] = turned(0, 0, -turn, [street.x - x, street.z - z])
  const line = [from, out(0, far - street.width / 2 + 1)]
  return { drive, walk: far > street.width / 2 + 4 && far < 70 && free(line) ? line : undefined }
}
