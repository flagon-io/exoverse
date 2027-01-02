/**
 * Draws a tile of the map: what lies on the ground, and a sketch in soft ink of every house nobody has looked at yet.
 * Only numbers go in and come out, so all of it happens in a worker while the page goes on.
 */
import { type Corner as Crossing, corners } from '@/rules/earth/streets'
import { drawBays, pennants, TIRE } from './bays'
import { arrow, bulbs, closedCard, DIM, neonText, OPEN, shopSign, signHalf, topper, windowText } from './signs'
import * as T from 'three'
import { shared } from '@/engine/paint/share'
import { type Square, squared } from '@/engine/paint/squares'
import { type Arm, type Crossing as Halting, crossings } from '@/rules/earth/signals'
import type { WorldTile } from '@/rules/base/answers'
import { type Car, PARKED, parked } from '@/rules/play/drive'
import { along, inside, rect, turned } from '@/rules/home/house'
import { DRAWING, HOME_PLAN, type Point } from '@/rules/home/plan'
import { dice, doorOf, type Face, nearestOf, nearestRoad, offWalks, pavedBefore, plant, type Rough, rough, sortedOf } from '@/rules/base/rough'
import { EARTHY, fitted, type Grade, grade, heightOn, type Lattice, steepOn, type Wall, walls, worked } from '@/rules/earth/grading'
import { edge, type Fence, tones, yardsOf } from '@/rules/home/plots'
import { area as square, type Building, EDGE, middle, type Road } from '@/rules/earth/tile'
import { sunken } from '@/rules/earth/tops'
import { type Outside, pavement, pavementOf, seedOf } from '@/rules/things/bars'
import { baysAt, officeOf, type Workshop } from '@/rules/earth/bays'
import { type Bar, type Brand, brandOf, BRANDS, isBar, signOf } from '@/rules/earth/brands'
import { type Fun, funOf } from '@/rules/earth/fun'
import { type Guess, guess, lay, outsideOf, type Stall, stripe, taken } from '@/rules/earth/parking'
import { around, pieces } from '@/rules/base/spots'
import { type Standin, STONY, kindOf, standins } from '@/rules/earth/standins'
import { roomIn, whyShut } from '@/rules/things/closed'
import { isPlain, onPaper, STYLES } from '@/rules/earth/styles'
import type { Bare } from '@/rules/play/walk'
import type { Deck } from '@/rules/earth/bridges'
import { drawModeled, solidsOf } from './faced'
import { barFront, barLight, barSolids, barTerrace } from './barfront'
import { drawBridges, type Drawn as Bridge } from './bridge'
import { hipped, ruin, ruinOf, townhouse, walls as walls_ } from '@/scene/homes/facade'
import { type Aside, aside, bulksOf } from '@/scene/homes/aside'
import { bush, spruce, tree as grow } from '@/scene/homes/foliage'
import { lengthOf, write } from '@/engine/paint/letters'
import { outsideOf as goodsOf, outsideSolids, type Placed, putOut, shopFront, shutDoors } from './shopfront'
import { capped, dress } from '@/scene/homes/standin'
import { type Corner, type Mesh, mix, Solid, type Theme, WORLD, LAMP_PAINT, signalPaint, windowPaint } from '@/engine/paint/solid'
import type { Size } from '@/engine/render/slim'
import { made, madeOf } from '@/engine/paint/finishes'
import { covers, drawParts, drawPieces, drawRows, GREEN, piecesSolids, rails, treads, WET, woods } from '@/scene/homes/pieces'
import { drawClimb } from '@/scene/homes/stairs'
import { climbs, rest } from '@/rules/home/stairs'
import { inTheWay, kerbsOf } from '@/rules/home/clearing'
import { fenced, standing } from '@/rules/earth/barriers'
import type { Cover } from '@/rules/earth/what'
import { BLANK as PAPER, FRONTS, HOUSE, LEAVES, NEEDLES, type Paints, paintsOn, pick, skin as skinned, tint } from '@/engine/paint/tints'

const BLOCK = 420 // feet; one mesh for this much ground, so that what is out of sight costs nothing
const SLOPE = 0.45
/** What is of wood in a yard. */
const WOODS = new Set(['#b07b4c', '#a06d40'])

/** Everything flat, in the order it is painted. */
export type Paint = 'grass' | 'lawn' | 'rim' | 'bound' | 'line' | 'lot0' | 'lot1' | 'lot2' | 'lot3' | 'lot4' | 'sand' | 'parking' | 'verge' | 'bank' | 'brink' | 'water' | 'court' | 'drive' | 'edge' | 'trail' | 'tie' | 'walk' | 'joint' | 'kerb' | 'road' | 'dash' | 'mark' | 'care' | 'glow' | 'steel' | Cover
/** yard: the corner of the home's own drawing on this tile, where nothing else is drawn. */
export type Order = { e: number; s: number; map: WorldTile; theme: Theme; yard: Point | null; /** The number of whoever looks at it, so that their own lots stand out. */ mine?: string; /** A corner of the squares of the land, from the corner of the tile. */ lattice: Point; /** The land it lies on, as it was before there were streets. */ land?: Lattice | null }
/** Level triangles with their corners in the order that faces the sky; from the other side the sun would light them from below. */
function facingUp(corners: number[], lattice: Point) {
  const { points, squares } = squared(new Float32Array(fitted(corners, lattice)))
  for (let i = 0; i < points.length; i += 9) {
    const [ax, , az, bx, , bz, cx, , cz] = points.subarray(i, i + 9)
    if ((bx - ax) * (cz - az) - (bz - az) * (cx - ax) > 0) points.set([cx, points[i + 7], cz, bx, points[i + 4], bz], i + 3)
  }
  // cut along the hills, every corner of it belongs to six triangles
  const list = { of: points, each: 3 }
  const { only, index } = shared(points.length / 3, [list])
  return { points: only(list), index, squares }
}
/** What a building hides: its outline as x, z, x, z, and how high up it is nothing but wall, from the spot it stands on. */
export type Hull = { id: number; outline: number[]; high: number; foot: Point }
/** Higher up a tower may step back, and nothing is hidden by more than this. */
const HIDES = 60
/** Which part of a block is one house: the first and last of its numbers. */
export type Share = { block: number; faces: [number, number]; lines: [number, number] }
export type Drawn = { /** The color of each plot, by its number. */ tones: number[]; flat: Record<Paint, { points: Float32Array; index: Uint16Array | Uint32Array; /** Stretches of the index that lie close together. */ squares: Square[]; /** How large it is, and its normals: what a worker has ready (tile.worker.ts). */ ready?: { size: Size; normals: Int8Array } }>; blocks: Mesh[]; /** By the number of the building. */ shares: Map<number, Share>; /** The doors of those one can walk into, which are there while no room is. */ shut: Map<number, Share>; /** What the map has where homes stand, each home's in a block of its own. */ before: { id: string; block: number }[]; solids: Bare[]; cars: Car[]; fun: Fun; bridges: Bridge[]; decks: Deck[]; crossings: Halting[]; /** What its streets do to the land. */ grade: Grade | null; hulls: Hull[]; /** What its map looks like (`fingerprint`), which a worker has ready. */ looks?: string }

/** The walls of a building that go around it without a gap. Those one can walk into have a way through, and what is a model or a ruin may have anything. */
function hullsOf(b: Building, r: Rough): Hull[] {
  if (b.kind === 'roof' || b.is === 'ruin' || b.made || b.parts || roomIn(b.trade, r)) return []
  const door = r.shop ?? r.garage ?? r.door // where `sketch` puts its foot
  const foot: Point = door ? [door.x, door.z] : middle(b.outline)
  // the roof of a church begins lower than the map's height for it, see `shape`
  if (r.town) return [{ id: b.id, outline: r.town.outline.flat(), high: Math.min(HIDES, r.town.eave * 0.7), foot }]
  return r.wings.map((w) => ({ id: b.id, outline: [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([u, v]) => turned(w.x, w.z, w.turn, [(u * w.w) / 2, (v * w.d) / 2])), high: w.eave - (w.roof === 'flat' ? 1 : 0), foot }))
}

const area = (out: number[], q: Point[]) => {
  for (const t of T.ShapeUtils.triangulateShape(q.map(([x, z]) => new T.Vector2(x, z)), [])) for (const i of t) out.push(q[i][0], 0, q[i][1])
}
/** A strip along a line, round at every corner and at its ends. */
const strip = (out: number[], line: Point[], half: number) => {
  const each = (Math.PI * 2) / (half > 11 ? 24 : half > 4 ? 14 : 8)
  /** A slice of a circle, from one direction to another. */
  const slice = (x: number, z: number, from: number, wide: number) => {
    const n = Math.max(1, Math.ceil(Math.abs(wide) / each - 0.01))
    for (let k = 0; k < n; k++) for (const [a, r] of [[0, 0], [from + (wide * k) / n, half], [from + (wide * (k + 1)) / n, half]]) out.push(x + Math.cos(a) * r, 0, z + Math.sin(a) * r)
  }
  const way = (i: number) => { for (let k = i; k > 0; k--) { const [[a, b], [c, d]] = [line[k - 1], line[k]]; if (Math.hypot(c - a, d - b) > 0.01) return Math.atan2(d - b, c - a) } return null }
  const next = (i: number) => { for (let k = i; k + 1 < line.length; k++) { const [[a, b], [c, d]] = [line[k], line[k + 1]]; if (Math.hypot(c - a, d - b) > 0.01) return Math.atan2(d - b, c - a) } return null }
  line.forEach(([x, z], i) => {
    // half a circle at both ends, and at a corner only the slice that its two sides leave open: all of it would be cut up along the land as well
    const [from, to] = [way(i), next(i)]
    if (from === null || to === null) { if (i === 0 || i === line.length - 1) slice(x, z, (from ?? (to === null ? 0 : to + Math.PI)) - Math.PI / 2, from === null && to === null ? Math.PI * 2 : Math.PI) } else {
      const bend = Math.atan2(Math.sin(to - from), Math.cos(to - from))
      if (Math.abs(bend) > 0.015) slice(x, z, from - Math.sign(bend) * (Math.PI / 2), bend)
    }
    if (!i) return
    const [a, b] = line[i - 1]
    const l = Math.hypot(x - a, z - b) || 1
    const [nx, nz] = [(-(z - b) / l) * half, ((x - a) / l) * half]
    area(out, [[a + nx, b + nz], [x + nx, z + nz], [x - nx, z - nz], [a - nx, b - nz]])
  })
}

/** The line down the middle of a big street. not: where it stops for others. Two or three between two of those are strewn over a square, and tell nobody where to drive. */
function dashes(out: number[], line: Point[], not: (x: number, z: number, way: Point) => boolean) {
  let run: Point[][] = []
  let from = true // whether it goes on from another street
  const end = (on: boolean) => { if (run.length > 3 || from || on) for (const q of run) area(out, q); run = []; from = false }
  for (let i = 0; i + 1 < line.length; i++) {
    const [[a, b], [c, d]] = [line[i], line[i + 1]]
    const l = Math.hypot(c - a, d - b)
    const [x, z] = [(c - a) / l, (d - b) / l]
    for (let u = 5; u + 10 < l; u += 30) {
      if (not(a + x * (u + 5), b + z * (u + 5), [x, z])) { end(false); continue }
      run.push([[a + x * u - z * 0.2, b + z * u + x * 0.2], [a + x * (u + 10) - z * 0.2, b + z * (u + 10) + x * 0.2], [a + x * (u + 10) + z * 0.2, b + z * (u + 10) - x * 0.2], [a + x * u + z * 0.2, b + z * u - x * 0.2]])
    }
  }
  end(true)
}
export const LAMP = 17 // feet high
const FOOTING = 48 // feet that the walls of a house go on under the ground
type Lamp = { x: number; z: number; turn: number }
/** The lines across a sidewalk, one for every slab. */
function joints(out: number[], line: Point[], half: number) {
  let left = 5
  line.slice(1).forEach((q, i) => {
    const p = line[i]
    const long = Math.hypot(q[0] - p[0], q[1] - p[1])
    if (long < 0.1) return
    const [x, z] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long]
    for (; left < long; left += 5.5) {
      const at = (u: number, v: number): Point => [p[0] + x * (left + u) - z * v, p[1] + z * (left + u) + x * v]
      area(out, [at(-0.06, -half), at(0.06, -half), at(0.06, half), at(-0.06, half)])
    }
    left -= long
  })
}
/** How far along the street a lamp goes to get out of a driveway, the least first. */
const ASIDE = [0, 10, -10, 20, -20, 30, -30]
/** Whether cars go through there on their way to a home. way: away from the street, as a driveway often ends at the lot and still goes on over the sidewalk. */
type Drives = (x: number, z: number, way: Point) => boolean
function drivesOf(all: Point[][]): Drives {
  const near = around(all, (q) => q, 3)
  return (x, z, [dx, dz]) => Array.from({ length: 9 }, (_, i): Point => [x + dx * i * 2, z + dz * i * 2]).some((p) => near(...p).some((q) => inside(q, ...p) || edge(q, ...p) < 2.5))
}
/** Street lamps, now on one side and now on the other, where there is room for them. */
function lamps(map: WorldTile, built: Rough[], drives: Drives, free: (x: number, z: number) => boolean): Lamp[] {
  const out: Lamp[] = []
  for (const { line, width, kind } of map.roads) {
    if (kind !== 'street' && kind !== 'main') continue
    const ends = line.reduce<number[]>((s, p, i) => [...s, i ? s[i - 1] + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0], [])
    const long = ends[ends.length - 1]
    let side = 1
    /** A spot beside the street, so many feet along it. */
    const beside = (far: number) => {
      const i = Math.max(1, ends.findIndex((u) => u > far))
      const [[a, b], [x, z]] = [line[i - 1], line[i]]
      const l = ends[i] - ends[i - 1]
      const [dx, dz] = [(x - a) / l, (z - b) / l]
      const way: Point = [-dz * side, dx * side]
      const off = width / 2 + 3.6
      return { x: a + dx * (far - ends[i - 1]) + way[0] * off, z: b + dz * (far - ends[i - 1]) + way[1] * off, way, turn: (Math.atan2(-dz * side, -dx * side) * 180) / Math.PI }
    }
    for (let next = 60; next < long; next += 165, side = -side) {
      const at = ASIDE.flatMap((by) => (next + by > 0 && next + by < long ? [beside(next + by)] : [])).find((o) => !drives(o.x, o.z, o.way))
      if (!at) continue
      const { x: u, z: v, turn } = at
      const near = (o: Point[]) => Math.abs(o[0][0] - u) < 200 && inside(o, u, v)
      if (!free(u, v) || map.buildings.some((q) => near(q.outline)) || built.some((r) => r.drive && near(r.drive)) || out.some((o) => Math.hypot(o.x - u, o.z - v) < 70) || map.roads.some((r) => r.kind !== 'walk' && edge0(r.line, u, v) < r.width / 2 + EDGE)) continue
      out.push({ x: u, z: v, turn })
    }
  }
  return out
}

/**
 * The streets as they are drawn. One that ends at a narrower one stops a little earlier: its round end would bulge out on the far side of that, and
 * take the curb away in front of somebody's lawn.
 */
export function stopped(ways: Road[]): (road: Road) => Road {
  const streets = ways.filter((r) => r.kind !== 'walk' && !r.over && r.line.length > 1)
  const near = around(pieces(streets), (p) => p.line, 1)
  const known = new Map<Road, Road>()
  const back = (road: Road, line: Point[]): Point[] => {
    const [[x, z], [u, v]] = line
    const l = Math.hypot(u - x, v - z)
    if (l < 0.5) return line
    const on: Point = [(u - x) / l, (v - z) / l]
    /** Where the others go from here, and how wide they are. */
    const arms = near(x, z).filter((p) => p.road !== road && edge0(p.line, x, z) < 0.5).flatMap(({ road: { width }, line: own }) => own.flatMap(([a, b]) => { const d = Math.hypot(a - x, b - z); return d > 0.5 ? [{ width, way: [(a - x) / d, (b - z) / d] as Point }] : [] }))
    const dot = (p: Point, q: Point) => p[0] * q[0] + p[1] * q[1]
    if (arms.some((a) => dot(a.way, on) < -0.6)) return line // it goes on behind it
    const across = arms.flatMap((a, i) => arms.slice(i + 1).filter((b) => dot(a.way, b.way) < -0.85).map((b) => Math.min(a.width, b.width)))
    const by = (road.width - Math.max(0, ...across)) / 2 + 0.1
    return across.length && by > 0.1 && by < l - 0.5 ? [[x + on[0] * by, z + on[1] * by], ...line.slice(1)] : line
  }
  return (road) => {
    if (road.kind === 'walk' || road.over || road.line.length < 2) return road
    let cut = known.get(road)
    if (!cut) {
      const line = back(road, back(road, road.line).toReversed()).toReversed()
      known.set(road, (cut = line.every((q, i) => q === road.line[i]) ? road : { ...road, line }))
    }
    return cut
  }
}

/** wing: how many steps it takes to come down to where a car gets over it. low: how high it still is there, before it is flush with the street. */
const CURB = { from: EDGE - 0.55, high: 0.5, low: 0.02, step: 1.25, long: 14, wing: 2 }
/** How far the roofs of houses nobody has looked at hang out over their walls. */
const OVER = 1.3
type Kerb = { a: Point; b: Point; /** Away from the street. */ out: Point; /** At both ends. */ high: [number, number]; /** Whether one sees its ends. */ ends: [boolean, boolean] }
/**
 * The curbs along the streets, piece by piece: gone where another way comes in, and let down to the ground where a car has to get over them.
 * Nothing is left there, not even a low one: its ink would come and go in the concrete.
 * ways: every street there is, with those of the next tiles.
 */
export function curbs(roads: Road[], ways: Road[], ramp: (x: number, z: number) => boolean): Kerb[] {
  const out: Kerb[] = []
  const near = around(pieces(ways.filter((r) => r.kind !== 'walk')), (p) => p.line, (p) => p.road.width / 2 + 6)
  for (const { line, width, kind } of roads) {
    if (kind !== 'street' && kind !== 'main') continue
    line.slice(1).forEach(([x, z], i) => {
      const [a, b] = line[i]
      const l = Math.hypot(x - a, z - b)
      if (l < 0.5) return
      const [dx, dz] = [(x - a) / l, (z - b) / l]
      /** How much further this side goes before it meets that of the next stretch: on the outside of a bend it is longer, and on the inside shorter. */
      const bend = (p: Point | undefined, q: Point, r: Point | undefined, side: number) => {
        if (!p || !r) return null
        const [u, v] = [Math.hypot(q[0] - p[0], q[1] - p[1]), Math.hypot(r[0] - q[0], r[1] - q[1])]
        if (u < 0.5 || v < 0.5) return null
        const [ex, ez, fx, fz] = [(q[0] - p[0]) / u, (q[1] - p[1]) / u, (r[0] - q[0]) / v, (r[1] - q[1]) / v]
        const by = ((ex * fz - ez * fx) / (1 + ex * fx + ez * fz)) * (width / 2 + CURB.from)
        // around a sharp corner, or where there is less of it than that to take away, each keeps its own end
        return ex * fx + ez * fz > 0.5 && by * side < Math.min(u, v) / 2 ? by : null
      }
      const closed = line.length > 3 && line[0][0] === line.at(-1)![0] && line[0][1] === line.at(-1)![1]
      for (const side of [1, -1]) {
        const [first, last] = [bend(line[i - 1] ?? (closed ? line.at(-2) : undefined), [a, b], [x, z], side), bend([a, b], [x, z], line[i + 2] ?? (closed ? line[1] : undefined), side)]
        const off = width / 2 + CURB.from
        const way: Point = [-dz * side, dx * side]
        const [start, end] = [(first ?? 0) * side, l - (last ?? 0) * side]
        const at = (u: number): Point => [a + dx * (start + (u / l) * (end - start)) + way[0] * off, b + dz * (start + (u / l) * (end - start)) + way[1] * off]
        const n = Math.max(1, Math.round(Math.max(l, end - start) / CURB.step))
        const kindAt = (k: number) => {
          const [p, q] = at(((k + 0.5) / n) * l)
          for (const { road: r, line: own } of near(p, q)) if (edge0(own, p, q) < r.width / 2 + (r.kind === 'lane' ? 0.4 : CURB.from) - 0.05) return 0
          return ramp(p + way[0] * 0.6, q + way[1] * 0.6) ? CURB.low : CURB.high
        }
        // a little past both ends of this stretch as well, since a driveway can begin right after a bend
        const kinds = Array.from({ length: n + 2 * CURB.wing }, (_, k) => kindAt(k - CURB.wing))
        const kind_ = (k: number) => kinds[k + CURB.wing] ?? CURB.high
        /** How high it is where the piece k begins: it comes down on the way to a driveway, and not in one step. */
        const top = (k: number) => {
          for (let by = 0; by < CURB.wing; by++) if (kind_(k + by) === CURB.low || kind_(k - 1 - by) === CURB.low) return CURB.low + ((CURB.high - CURB.low) * by) / CURB.wing
          return CURB.high
        }
        let from = 0
        for (let k = 1; k <= n; k++) {
          const was = kind_(from)
          const same = k < n && kind_(k) === was
          if (same && top(from) === top(k) && top(k) === top(k + 1) && ((k - from) * l) / n < CURB.long) continue
          if (was === CURB.high) out.push({ a: at((from / n) * l), b: at((k / n) * l), out: way, high: [top(from), top(k)], ends: [from === 0 ? first === null : !kind_(from - 1), k === n ? last === null : !kind_(k)] })
          from = k
        }
      }
    })
  }
  return out
}
/** How far a spot is from a line that doesn't close. */
const edge0 = (line: Point[], x: number, z: number) => {
  let best = Infinity
  for (let i = 1; i < line.length; i++) {
    const [[a, b], [c, d]] = [line[i - 1], line[i]]
    const [ex, ez] = [c - a, d - b]
    const k = Math.max(0, Math.min(1, ((x - a) * ex + (z - b) * ez) / (ex * ex + ez * ez || 1)))
    best = Math.min(best, Math.hypot(a + ex * k - x, b + ez * k - z))
  }
  return best
}
/** Where the pumps of a gas station stand under its roof: on islands across the long way, with a post of the roof on each. */
function islands(w: Rough['wings'][number]): { at: Point; turn: number }[] {
  const n = Math.max(1, Math.min(6, Math.round(w.w / 26)))
  const rows = w.d > 44 ? [-0.24, 0.24] : [0]
  return rows.flatMap((v) => Array.from({ length: n }, (_, i) => ({ at: turned(w.x, w.z, w.turn, [((i + 0.5) / n - 0.5) * w.w, v * w.d]), turn: w.turn })))
}

/** What the band around a strip mall is painted in. */
const STRIP = ['#c9a27a', '#8f9c86', '#b5765c', '#7f93a3', '#cdb98f'] as const
/** The list of shops by the street before one. low: where it starts, each: how high a board is, w: how wide. In feet. */
const LIST = { low: 5, each: 2.6, w: 14 }
/** How high the poles at a car dealer are, in feet. */
const FLAGS = 17
type Listed = { at: Point; turn: number; brands: Brand[]; band: string }
/** The pens for one theme. */
function pens(theme: Theme) {
  const palette = WORLD[theme]
  const ink = new T.Color(palette.ink)
  const board = new T.Color('#fbf6ea')
  function face(s: Solid, f: Face, off: number, color: T.Color, bars: number) {
    const at = (u: number, y: number): Corner => {
      const [x, z] = turned(f.x, f.z, f.turn, [u, off])
      return [x, y, z]
    }
    const [l, r, b, t] = [-f.w / 2, f.w / 2, f.y, f.y + f.h]
    s.triangles([at(l, b), at(r, b), at(r, t), at(l, b), at(r, t), at(l, t)], color)
    s.line(at(l, b), at(r, b), at(r, t), at(l, t), at(l, b))
    for (let i = 1; i <= bars; i++) s.line(at(l, b + ((t - b) * i) / (bars + 1)), at(r, b + ((t - b) * i) / (bars + 1)))
  }
  const [steel, grey, dark_, white] = ['#c7ccd1', '#d6d1c4', '#3b3e46', '#fbf8ef'].map((c) => new T.Color(c))
  /** A board with the name of a shop on it, facing one way. */
  function board_(s: Solid, brand: Brand, [x, z]: Point, turn: number, y: number, w: number, h: number, deep = 0.5) {
    const put = (u: number, v: number) => turned(x, z, turn, [u, v])
    s.prism([put(-w / 2, -deep), put(w / 2, -deep), put(w / 2, 0), put(-w / 2, 0)], y - h / 2, y + h / 2, new T.Color(brand.band))
    const high = Math.min(h * 0.62, (w * 0.88) / lengthOf(brand.sign))
    neonText(s, brand.sign, high, brand.ink, (u, v, off = 0) => { const [p, q] = put(u, 0.1 + off); return [p, y + v, q] })
  }
  /** The roof over the pumps, as thin as a board and as bright as its brand, and what stands under it. */
  function station(s: Solid, r: Rough, brand: Brand) {
    const [band, bright] = [brand.band, brand.ink].map((c) => new T.Color(c))
    for (const w of r.wings) {
      const on = (u: number, v: number): Point => turned(w.x, w.z, w.turn, [u, v])
      const [U, V] = [w.w / 2, w.d / 2]
      const box = (by: number) => [on(-U - by, -V - by), on(U + by, -V - by), on(U + by, V + by), on(-U - by, V + by)]
      s.prism(box(0), w.eave - 3, w.eave, steel, band)
      box(0.12).forEach((p, i, q) => s.side(p, q[(i + 1) % 4], [w.eave - 2.95, w.eave - 2.95], [w.eave - 2.45, w.eave - 2.45], bright, false))
      s.flat(box(-0.3), () => w.eave - 3.05, white, true)
      for (const [k, half] of [[0, V], [90, U], [180, V], [270, U]] as const) {
        const [x, z] = turned(w.x, w.z, w.turn + k, [0, half + 0.14])
        neonText(s, brand.sign, 1.9, brand.ink, (u, v, off = 0) => { const [p, q] = turned(x, z, w.turn + k, [u, 0.03 + off]); return [p, w.eave - 1.15 + v, q] })
      }
      for (const { at: [x, z], turn } of islands(w)) {
        const put = (u: number, v: number, a: number, b: number) => rect(u - a / 2, v - b / 2, a, b).map((p) => turned(x, z, turn, p))
        s.prism(put(0, 0, 3.4, 14), 0, 0.55, grey)
        s.prism(put(0, 0, 1.3, 1.3), 0.55, w.eave - 3, white)
        for (const v of [-4.2, 4.2]) {
          s.prism(put(0, v, 1.7, 2.7), 0.55, 6.4, white)
          s.prism(put(0, v, 1.9, 2.9), 6.4, 7.4, band)
          for (const i of [-1, 1]) {
            s.prism(put(i * 0.9, v, 0.12, 1.7), 4.5, 6, dark_)
            s.prism(put(i * 0.9, v - 0.6, 0.12, 0.5), 3.1, 4.1, bright)
            s.prism(put(i * 0.95, v + 0.65, 0.3, 0.3), 2.6, 4.2, dark_)
          }
        }
        for (const v of [-6.6, 6.6]) s.add(new T.CylinderGeometry(0.28, 0.28, 3.2, 8).translate(...((p: Point): Corner => [p[0], 1.6, p[1]])(turned(x, z, turn, [0, v]))), bright, 60)
      }
    }
  }
  /** The front of a shop: glass from post to post, a door in the middle, a band in its color around all of it, and its name. */
  /** Where among the numbers of its block the doors of a shop are. */
  const doors = new Map<number, Pick<Share, 'faces' | 'lines'>>()
  function front(s: Solid, b: Building, r: Rough, brand: Brand) {
    frontage(s, b, r, brand)
    if (!roomIn(b.trade, r)) return
    const [f, l] = s.ends
    shutDoors(s, brand, r.shop!)
    doors.set(b.id, { faces: [f, s.ends[0]], lines: [l, s.ends[1]] })
  }
  function frontage(s: Solid, b: Building, r: Rough, brand: Brand) {
    const f = r.shop!
    const shut = roomIn(b.trade, r) ? null : whyShut(b.trade!, b.id)
    if (isBar(b.trade)) return barFront(s, b.trade, brand, f, seedOf(b.id), shut)
    // a strip mall has one band around all of it, and each shop its own board on that
    const shared = b.row && STRIP[Math.floor(b.id / 8) % STRIP.length]
    const [band, bright] = [shared ?? brand.band, brand.ink].map((c) => new T.Color(c))
    const tall = Math.min(3.4, f.h * 0.24)
    // in a street where every shop has a board of its own over the window. Large neon is for whoever drives by
    const { sign } = STYLES[b.look ?? '']
    const low_ = !r.town || r.town.floors < 2
    if (sign !== 'neon' || !low_) return shopFront(s, b.trade!, brand, f, seedOf(b.id), shut, sign === 'stack' && r.town ? r.town.eave : 0)
    if (r.town) for (const w of r.town.walls) {
      if (w.low > r.town.eave - tall) continue
      const [p, n] = [w.a, w.b].map(([x, z]): Point => [x + w.out[0] * 0.2, z + w.out[1] * 0.2])
      s.side(p, n, [f.h - tall, f.h - tall], [f.h + 0.1, f.h + 0.1], band, false)
      s.line([p[0], f.h - tall, p[1]], [n[0], f.h - tall, n[1]])
    } else for (const w of r.wings) {
      const [U, V] = [w.w / 2 + 0.2, w.d / 2 + 0.2]
      const q = ([[-U, -V], [U, -V], [U, V], [-U, V]] as Point[]).map((p) => turned(w.x, w.z, w.turn, p))
      q.forEach((p, i) => { const n = q[(i + 1) % 4]; s.side(p, n, [w.eave - tall, w.eave - tall], [w.eave + 0.1, w.eave + 0.1], band, false); s.line([p[0], w.eave - tall, p[1]], [n[0], w.eave - tall, n[1]]) })
    }
    // next to doors for cars there is only an office, and all that is of glass is on that
    const bays = baysAt(b, r)
    const g = bays ? officeOf(f, bays) : f
    const wide = g.w - 3
    const way = doorOf(g)
    const { glass, panes: n } = way
    const open = !shut
    const pane = (u: number, y: number, w: number, h: number, off: number, color: T.Color) => { const [x, z] = turned(g.x, g.z, g.turn, [u, 0]); face(s, { x, z, turn: f.turn, y, w, h }, off, color, 0) }
    if (!open) pane(0, 0.9, wide + 0.5, glass + 0.4, 0.12, dark_)
    else {
      // around the way in
      const [l, r_] = [way.u - way.w / 2, way.u + way.w / 2]
      const end = wide / 2 + 0.25
      pane((l - end) / 2, 0.9, l + end, glass + 0.4, 0.12, dark_)
      pane((r_ + end) / 2, 0.9, end - r_, glass + 0.4, 0.12, dark_)
      for (const u of [l, r_]) { const [x, z] = turned(f.x, f.z, f.turn, [u, 0.1]); s.prism(rect(-0.14, -0.3, 0.28, 0.6).map((p) => turned(x, z, f.turn, p)), 0, way.h, dark_) }
    }
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * wide
      const way_in = i === way.at
      if (way_in && open) continue
      if (way_in) for (const k of [-1, 1]) pane(u + (k * wide) / n / 4, 0.1, wide / n / 2 - 0.25, glass + 0.9, 0.3, DIM)
      else pane(u, 2, wide / n - 0.35, glass - 0.9, 0.24, shut ? DIM : windowPaint(0.35 + ((b.id + i) % 5) * 0.02))
    }
    // a roof over the door that keeps off the rain. In a strip mall one walks under it from door to door
    const [half, deep, thick] = shared ? [f.w / 2, 6.5, 1.1] : [wide / 2, 3, 0.4]
    const over_ = shared ? f : g
    const over = [[-half, 0.1], [half, 0.1], [half, deep], [-half, deep]].map((p) => turned(over_.x, over_.z, f.turn, p as Point))
    s.prism(over, glass + 1.7, glass + 1.7 + thick, shared ? band : bright, shared ? band : bright)
    const on = (u: number, v: number, off = 0): Corner => { const [p, q] = turned(f.x, f.z, f.turn, [u, off]); return [p, v, q] }
    // in a row nobody's sign is twice as large as that of the next one
    const most = shared ? 2.5 : 3.8
    // on a low building it stands on the edge of the roof, and not behind the one over the door
    const mid = Math.max(f.h - tall * 0.42, glass + 2.1 + thick + signHalf(brand, f.w, most))
    shopSign(s, b.trade!, brand, (u, v, off) => on(u, mid + v, 0.8 + (off ?? 0)), f.w, most)
    // something in the window to say so
    const door = Math.floor(n / 2)
    if (bays) drawBays(s, b.trade as Workshop, brand, f, bays)
    if (shut) closedCard(s, shut, wide / n - 0.8, (u, v, off = 0) => on((bays?.office.u ?? 0) + way.u + u, 5.2 + v, 0.4 + off))
    else if (n > 2) windowText(s, OPEN[b.id % OPEN.length], Math.min(1.1, (wide / n) * 0.72 / lengthOf(OPEN[b.id % OPEN.length])), b.id % 2 ? '#ff5a7a' : '#6dffb0', (u, v, off = 0) => on(((door - 0.5) / n - 0.5) * wide + u, Math.min(6.4, glass) + v, 0.36 + off))
    // and something on the roof, where it is flat enough to stand on
    if (r.wings.some((w) => w.roof === 'flat' && w.w * w.d > 700)) topper(s, b.trade!, brand, on(Math.min(f.w * 0.3, 26) * (b.id % 2 ? 1 : -1), f.h, -4.5), f.turn, Math.max(5.5, Math.min(12, f.w * 0.16)))
  }
  /** What stands by the street before a strip mall: who is in there, one under the other, and the ones who left. */
  function list(s: Solid, { at: [x, z], turn, brands, band }: Listed) {
    s.stand([x, z])
    const high = LIST.low + brands.length * LIST.each
    for (const u of [-1, 1]) { const [p, q] = turned(x, z, turn, [u * (LIST.w / 2 + 0.45), 0]); s.prism(rect(-0.45, -0.7, 0.9, 1.4).map((o) => turned(p, q, turn, o)), -2, high + 0.5, steel) }
    s.prism(rect(-LIST.w / 2 - 0.9, -0.8, LIST.w + 1.8, 1.6).map((o) => turned(x, z, turn, o)), high + 0.5, high + 2, new T.Color(band))
    s.prism(rect(-LIST.w / 2 - 2, -1.5, LIST.w + 4, 3).map((o) => turned(x, z, turn, o)), -2, 1.2, grey)
    for (const k of [0, 180]) brands.forEach((brand, i) => board_(s, brand, turned(x, z, turn + k, [0, 0.55]), turn + k, high - (i + 0.5) * LIST.each + 0.25, LIST.w, LIST.each - 0.25, 0.54))
    s.stand(null)
  }
  /** The sign on a pole that can be seen from down the road. */
  function pole(s: Solid, brand: Brand, [x, z]: Point, turn: number) {
    s.stand([x, z])
    for (const u of [-2.6, 2.6]) { const [p, q] = turned(x, z, turn, [u, 0]); s.prism(rect(p - 0.3, q - 0.3, 0.6, 0.6), -2, u < 0 ? 26 : 17, dark_) }
    for (const k of [0, 180]) {
      const on = (u: number, v: number, off = 0): Corner => { const [p, q] = turned(x, z, turn + k, [u, 0.5 + off]); return [p, v, q] }
      board_(s, brand, turned(x, z, turn + k, [0, 0.55]), turn + k, 18, 13, 5.6, 0.55)
      bulbs(s, [[-6.3, -2.6], [6.3, -2.6], [6.3, 2.6], [-6.3, 2.6], [-6.3, -2.6]], 1.05, '#fff0b0', (u, v, off) => on(u, 18 + v, (off ?? 0) + 0.06))
      board_(s, { ...brand, sign: '$3.99', band: '#24262b', ink: '#ffd23f' }, turned(x, z, turn + k, [0, 0.45]), turn + k, 13.4, 8, 2.6, 0.45)
      board_(s, { ...brand, sign: 'ICE, SORT OF'.replace(',', ' -'), band: '#f4efe0', ink: '#d8432f' }, turned(x, z, turn + k, [0, 0.45]), turn + k, 11, 8, 1.7, 0.45)
      // this way
      if (!k) arrow(s, on, [-7.4, 22.6], brand.ink)
    }
    topper(s, 'fuel', brand, [x, 20.8, z], turn, 7)
    s.stand(null)
  }
  const BLANK = { wall: tint(theme, PAPER.wall), roof: tint(theme, PAPER.roof) }
  /** A pen in the hand of somebody quick: every stroke is a little off, and goes on a little past its end. The same for the same building. */
  function scribble(s: Solid, id: number) {
    const roll = dice(id + 41)
    const off = (by: number) => (roll() - 0.5) * 2 * by
    /** on: from left to right along a wall and up, to a spot just in front of it. */
    const stroke = (on: (u: number, y: number) => Corner, u: number, y: number, u2: number, y2: number, by = 0.16) => {
      const l = Math.hypot(u2 - u, y2 - y) || 1
      const past = Math.min(0.35, l * 0.06)
      const [e, f] = [((u2 - u) / l) * past, ((y2 - y) / l) * past]
      s.line(on(u - e + off(by), y - f + off(by)), on(u2 + e + off(by), y2 + f + off(by)))
    }
    const wall = (x: number, z: number, turn: number) => (u: number, y: number): Corner => { const [p, q] = turned(x, z, turn, [u, 0.1]); return [p, y, q] }
    type On = ReturnType<typeof wall>
    const frame = (on: On, u: number, y: number, w: number, h: number) => {
      const [l, r] = [u - w / 2, u + w / 2]
      for (const [a, b, c, d] of [[l, y, l, y + h], [l, y + h, r, y + h], [r, y + h, r, y], [r, y, l, y]]) stroke(on, a, b, c, d)
    }
    return {
      wall, stroke, roll,
      /** A window: a frame, and one bar if it feels like it. */
      pane(on: On, u: number, y: number, w: number, h: number, drawn = true) {
        // a window from afar as well, where the ink ends, and one with a light in it after dark
        const [a, b, c, d] = [on(u - w / 2, y), on(u + w / 2, y), on(u + w / 2, y + h), on(u - w / 2, y + h)]
        s.triangles([a, b, c, a, c, d], windowPaint(roll()))
        if (!drawn) return
        frame(on, u, y, w, h)
        if (roll() < 0.6) stroke(on, u, y, u, y + h)
      },
      /** What one goes in by. planks: a door that rolls up. cross: that of a barn. */
      door(on: On, u: number, y: number, w: number, h: number, as?: 'planks' | 'cross') {
        frame(on, u, y, w, h)
        if (as === 'planks') for (let k = 1; k < 4; k++) stroke(on, u - w / 2, y + (h * k) / 4, u + w / 2, y + (h * k) / 4)
        else if (as === 'cross') for (const m of [-1, 1]) stroke(on, u - (m * w) / 2, y, u + (m * w) / 2, y + h)
        else stroke(on, u + w * 0.24, y + h * 0.45, u + w * 0.34, y + h * 0.45, 0.04)
      },
    }
  }
  /** What a small house has, or whatever else is that small. */
  function doodle(s: Solid, b: Building, r: Rough, shop = false) {
    const { wall, pane, door } = scribble(s, b.id)
    const barn = /^(barn|stable)$/.test(b.is ?? '')
    if (r.garage) door(wall(r.garage.x, r.garage.z, r.garage.turn), 0, 0, r.garage.w, r.garage.h, barn ? 'cross' : 'planks')
    if (r.door && !shop) door(wall(r.door.x, r.door.z, r.door.turn), 0, r.door.y, r.door.w, r.door.h, barn ? 'cross' : undefined)
    if (!barn) for (const f of r.windows) pane(wall(f.x, f.z, f.turn), 0, f.y, f.w, f.h)
  }
  /** A bigger one: its outline as high as it is, and on that what its kind has. What is unknown gets a line at every floor. */
  function shape(s: Solid, b: Building, r: Rough, cover: T.Color, hole: Face | null = null) {
    const { walls, outline, ground, floors } = r.town!
    const is = b.is ?? ''
    const prays = /^(church|mosque|temple|synagogue|shrine)$/.test(is)
    // what the map calls its height goes up to the ridge
    const leans = prays || (floors < 3 && /^(school|civic|theater|station)$/.test(is) && Math.abs(square(outline)) < 14_000)
    const eave = leans ? Math.max(9, r.town!.eave * 0.7) : r.town!.eave
    const ridge = leans ? hipped(s, outline, eave, cover) : 0
    if (!ridge) s.flat(outline, () => eave, cover)
    const { wall, stroke, pane, door } = scribble(s, b.id)
    const goods = /^(warehouse|factory|service|garage|barn|stable|boathouse)$/.test(is)
    const step = floors > 1 ? (eave - ground) / (floors - 1) : 0
    // a shop has a front there, and an open door in it
    const shop = b.trade ? r.shop : undefined
    if (hole) walls_(s, { ...r.town!, eave }, hole, BLANK.wall, null)
    for (const w of walls) {
      if (w.low >= eave) continue
      // right against another one nobody sees it
      const foot = w.low > 1 ? Math.max(-FOOTING, w.low - 14) : -FOOTING
      if (!hole) s.side(w.a, w.b, [foot, foot], [eave, eave], BLANK.wall, false)
      s.line([w.a[0], eave, w.a[1]], [w.b[0], eave, w.b[1]])
      if (w.long < 7) continue
      const on = wall(w.x, w.z, w.turn)
      const half = w.long / 2 - 1.2
      if (goods) {
        // where the front of the shop is there is that
        if (shop && Math.hypot(shop.x - w.x, shop.z - w.z) < 1) continue
        const n = w.low < 1 ? Math.min(6, Math.floor(w.long / 26)) : 0
        for (let i = 0; i < n; i++) door(on, ((i + 0.5) / n - 0.5) * w.long, 0, 12, Math.min(12, eave - 3), is === 'barn' || is === 'stable' ? 'cross' : 'planks')
        continue
      }
      // each window of a house, and of a tower a few broad ones on every floor without ink around them, which would only be a grey smudge from afar
      const tower = floors >= 8
      const few = tower ? Math.max(1, Math.min(7, Math.floor(w.long / 20))) : Math.min(12, Math.floor((w.long - 2) / 12))
      const wide = tower ? Math.min(13, ((w.long - 2) / few) * 0.7) : 4
      for (let k = 0; k < floors; k++) {
        const y = k ? ground + (k - 1) * step : 0
        if (y < w.low - 1) continue
        if (k) stroke(on, -half, y, half, y, 0.1)
        for (let i = 0; i < few; i++) {
          const u = ((i + 0.5) / few - 0.5) * (w.long - 2)
          if (!k && shop?.turn === w.turn) continue
          if (!k && r.door?.turn === w.turn && Math.hypot(...[0, 2].map((o) => on(u, 0)[o] - [r.door!.x, 0, r.door!.z][o])) < 5) continue
          pane(on, u, y + (k ? step * 0.25 : 3.6), wide, Math.min(5.4, (k ? step : ground) * 0.5), !tower)
        }
      }
    }
    if (!r.door || goods || shop) return
    const front = wall(r.door.x, r.door.z, r.door.turn)
    door(front, 0, r.door.y, r.door.w, r.door.h)
    hint(s, is, r.door, Math.max(ridge, eave), front, stroke, cover)
  }
  /** One small thing that says what it is, as one would add it to a drawing. */
  function hint(s: Solid, is: string, f: Face, high: number, on: (u: number, y: number) => Corner, stroke: ReturnType<typeof scribble>['stroke'], cover: T.Color) {
    const at = (u: number, v: number): Point => turned(f.x, f.z, f.turn, [u, v])
    if (is === 'church') {
      // a steeple over the door
      const box = [at(-3.2, -9), at(3.2, -9), at(3.2, -2.6), at(-3.2, -2.6)]
      const [low, tip] = [high + 7, at(0, -5.8)]
      s.prism(box, 0, low, BLANK.wall)
      box.forEach((p, i) => { const q = box[(i + 1) % 4]; const top: Corner = [tip[0], low + 17, tip[1]]; s.triangles([[p[0], low, p[1]], [q[0], low, q[1]], top], cover); s.line([p[0], low, p[1]], top) })
    } else if (is === 'hospital') {
      for (const [a, b, c, d] of [[-3, 0, -3, 8], [3, 0, 3, 8], [-3, 4, 3, 4]]) stroke(on, a + 12, b + f.h + 3, c + 12, d + f.h + 3, 0.1)
    } else if (/^(school|university|civic|museum)$/.test(is)) {
      // a pole with a flag, which is nobody's
      const [[x, z], [u, w]] = [at(f.w / 2 + 7, 9), at(f.w / 2 + 13, 9)]
      const y = Math.min(34, high + 8)
      s.prism(rect(x - 0.15, z - 0.15, 0.3, 0.3), -2, y, BLANK.wall)
      const flag: Corner[] = [[x, y - 0.4, z], [u, y - 0.9, w], [u, y - 4.4, w], [x, y - 4, z]]
      s.triangles([flag[0], flag[1], flag[2], flag[0], flag[2], flag[3], flag[0], flag[2], flag[1], flag[0], flag[3], flag[2]], BLANK.roof)
      s.line(...flag, flag[0])
    }
  }
  function sketch(s: Solid, b: Building, r: Rough, paints: Paints, standin?: Standin, /** Where east and south are on the tile. */ sides?: [Point, Point]) {
    if (b.is === 'ruin' && b.kind !== 'roof') {
      s.stand(middle(b.outline))
      ruin(s, b.outline, b.id, b.look ?? '')
      return s.stand(null)
    }
    const brand = b.trade && brandOf(b.trade, signOf(b))
    const roll = dice(b.id + 3)
    const paper = onPaper(b)
    // the color of the roof is the one of the far map, which comes from the same place (rules/earth/roofing.ts)
    if (b.cover) paints = { ...paints, roof: b.cover }
    const own = paper ? { wall: BLANK.wall, roof: b.cover ? tint(theme, b.cover) : BLANK.roof } : skinned(b.look ?? '', paints)
    const cover = Object.assign(mix(own.roof, ink, roll() * 0.05), { of: madeOf(own.roof) })
    const wall = own.wall
    // it stands level, by the land where one goes in, and its foundation goes down as far as it has to
    const door = r.shop ?? r.garage ?? r.door
    const hole = b.kind !== 'roof' && roomIn(b.trade, r) ? r.shop! : null
    s.stand(door ? [door.x, door.z] : middle(b.outline))
    if (brand && b.kind === 'roof' && b.trade === 'fuel') {
      station(s, r, brand)
      return s.stand(null)
    }
    if (b.made) {
      drawModeled(s, b.made, b.outline, sides ?? [[1, 0], [0, 1]])
      return s.stand(null)
    }
    if (b.parts && drawParts(s, b, paints)) {
      if (brand && r.shop) front(s, b, r, brand)
      return s.stand(null)
    }
    if (r.town && paper) {
      shape(s, b, r, own.roof, hole)
      if (brand && r.shop) front(s, b, r, brand)
      return s.stand(null)
    }
    if (r.town) {
      const kind = kindOf(b) ?? ''
      const { skin } = townhouse(s, b, r, paints, { hole, glassy: standin?.id === 'glass office' || (kind === 'office' && r.town.floors > 8), bare: capped(standin), stone: STONY.has(kind) })
      if (standin) dress(s, b, r, standin, skin, kind)
      if (brand && r.shop) front(s, b, r, brand)
      return s.stand(null)
    }
    for (const w of r.wings) {
      const on = (u: number, v: number): Point => turned(w.x, w.z, w.turn, [u, v])
      const [U, V] = [w.w / 2, w.d / 2]
      const box = [on(-U, -V), on(U, -V), on(U, V), on(-U, V)]
      // a hill can fall away a long way behind a house whose door is on the street
      const foot = b.kind === 'roof' ? w.eave - 0.5 : -FOOTING
      box.forEach((p, i) => {
        const q = box[(i + 1) % 4]
        const wide = Math.hypot(q[0] - p[0], q[1] - p[1])
        const on_ = (o: Point) => ((o[0] - p[0]) * (q[0] - p[0]) + (o[1] - p[1]) * (q[1] - p[1])) / wide
        if (!hole || Math.abs((hole.x - p[0]) * (q[1] - p[1]) - (hole.z - p[1]) * (q[0] - p[0])) / wide > 0.2 || on_([hole.x, hole.z]) < 0 || on_([hole.x, hole.z]) > wide) return s.side(p, q, [foot, foot], [w.eave, w.eave], wall, false)
        // the wall with the way in
        const { u, w: gap, h } = doorOf(hole)
        const [m, n_] = [u - gap / 2, u + gap / 2].map((v) => on_(turned(hole.x, hole.z, hole.turn, [v, 0]))).sort((a, c) => a - c)
        const at = (k: number): Point => [p[0] + ((q[0] - p[0]) * k) / wide, p[1] + ((q[1] - p[1]) * k) / wide]
        s.side(p, at(m), [foot, foot], [w.eave, w.eave], wall, false)
        s.side(at(n_), q, [foot, foot], [w.eave, w.eave], wall, false)
        s.side(at(m), at(n_), [h, h], [w.eave, w.eave], wall, false)
        s.side(at(m), at(n_), [foot, foot], [0.1, 0.1], wall, false)
        s.flat(box, () => 0.1, grey)
      })
      if (b.kind === 'roof') for (const [x, z] of box) s.prism(rect(x - 0.25, z - 0.25, 0.5, 0.5), -6, foot, wall)
      if (w.roof === 'flat') {
        s.flat(box, () => w.eave - 1, cover.clone())
        box.forEach((p, i) => s.line([p[0], w.eave, p[1]], [box[(i + 1) % 4][0], w.eave, box[(i + 1) % 4][1]]))
        continue
      }
      const over = OVER
      const [O, P] = [U + over, V + over]
      const low = w.eave - over * SLOPE
      const end = w.roof === 'hip' ? Math.max(0, U - V) : O
      const c = (u: number, v: number, y: number): Corner => { const [x, z] = on(u, v); return [x, y, z] }
      const slope = (q: [u: number, v: number, y: number][]) => {
        const k = q.map((p) => c(...p))
        for (let i = 1; i + 1 < k.length; i++) s.triangles([k[0], k[i], k[i + 1]], cover)
        s.line(...k, k[0])
        // the boards along its edges, which catch the light under every roof
        for (const [i, j] of w.roof === 'gable' ? [[0, 1], [1, 2], [k.length - 1, 0]] : [[0, 1]]) {
          const [p, q, drop] = [k[i], k[j], 0.62]
          const [p2, q2]: Corner[] = [[p[0], p[1] - drop, p[2]], [q[0], q[1] - drop, q[2]]]
          s.triangles([p, q, q2, p, q2, p2], board)
          s.line(p2, q2)
        }
      }
      for (const m of [-1, 1]) {
        slope([[-O, m * P, low], [O, m * P, low], [end, 0, w.ridge], [-end, 0, w.ridge]])
        if (w.roof === 'hip') slope([[m * O, -P, low], [m * O, P, low], [m * end, 0, w.ridge]])
        else s.triangles([c(m * U, -V, w.eave), c(m * U, V, w.eave), c(m * U, 0, w.ridge)], wall)
      }
    }
    if (b.kind !== 'roof') for (const [x, z, high] of r.corners) s.line([x, -FOOTING, z], [x, high, z])
    // far enough out of the wall that its corner lines never run through them
    const trim = tint(theme, HOUSE.trim, 0.4)
    const framed = (f: Face, color: T.Color, bars: number) => {
      face(s, { ...f, w: f.w + 0.6, y: f.y - 0.3, h: f.h + 0.6 }, 0.12, trim, 0)
      face(s, f, 0.24, color, bars)
    }
    if (paper) doodle(s, b, r, !!brand && !!r.shop)
    else for (const f of r.windows) framed(f, windowPaint(Math.abs(Math.sin(f.x * 12.9898 + f.z * 78.233 + f.y * 3.7) * 43758.5453) % 1), f.h > 3 ? 1 : 0)
    if (brand && r.shop) front(s, b, r, brand)
    if (r.garage && !paper) face(s, r.garage, 0.15, trim, 3)
    if (r.door && !paper) framed(r.door, made('wood', pick(FRONTS, b.id + 2)), 0)
    s.stand(null)
  }
  function tree(s: Solid, x: number, z: number, wide: number, high = 0, detail = 1, by?: Aside) {
    s.stand([x, z])
    const key = Math.abs(Math.round(x * 7 + z * 13))
    if (key % 5 === 0) spruce(s, x, z, wide * 0.8, high || wide * 3.4, new T.Color(pick(NEEDLES, key)), by)
    else grow(s, x, z, wide, high || 9 + wide * 1.5, new T.Color(pick(LEAVES, key)), detail, by)
    s.stand(null)
  }

  const [vinyl, cedar, wire] = [new T.Color('#fbfbf7'), made('planks', '#b98a5e', { wear: 2 }), new T.Color('#9aa3a8')]
  /** A panel and the post it starts at. It goes along with the land, so every corner stands by itself. */
  function fence(s: Solid, { a, b, style }: Fence) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const [nx, nz] = [(-(b[1] - a[1]) / l) * 0.1, ((b[0] - a[0]) / l) * 0.1]
    const high = style === 'chain' ? 4 : 5.8
    const color = style === 'vinyl' ? vinyl : style === 'wood' ? cedar : wire
    const post = style === 'chain' ? 0.1 : 0.2
    if (style === 'chain') {
      for (const y of [0.2, 2, high]) s.side(a, b, [y - 0.07, y - 0.07], [y, y], color, false)
      for (let k = 1; k < 8; k++) { const at = (u: number): Point => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; s.line([...at(k / 8)].flatMap((v, i) => (i ? [0.2, v] : [v])) as Corner, [...at((k + 0.5) / 8)].flatMap((v, i) => (i ? [high, v] : [v])) as Corner) }
    } else {
      s.side(a, b, [0.1, 0.1], [high - 0.25, high - 0.25], color, false)
      const rail = [a, b, [b[0] + nx, b[1] + nz], [a[0] + nx, a[1] + nz]] as Point[]
      s.prism(rail, high - 0.45, high - 0.15, style === 'vinyl' ? vinyl : mix(cedar, ink, 0.12))
    }
    s.prism(rect(a[0] - post, a[1] - post, post * 2, post * 2), 0, high + 0.15, color)
  }
  function thing(s: Solid, { kind, x, z, turn }: { kind: string; x: number; z: number; turn: number }) {
    s.stand([x, z])
    const put = (outline: Point[], low: number, high: number, color: string) => s.prism(outline.map((p) => turned(x, z, turn, p)), low, high, WOODS.has(color) ? made('wood', color, { wear: 1 }) : new T.Color(color))
    const disc = (r: number, n: number) => Array.from({ length: n }, (_, i): Point => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r])
    if (kind === 'trampoline') {
      put(disc(6, 14), 2.5, 2.8, '#4a86c5')
      put(disc(5, 14), 2.8, 2.86, '#33363f')
      for (const [u, v] of disc(5.6, 6)) put(rect(u - 0.1, v - 0.1, 0.2, 0.2), 0, 2.5, '#9aa3a8')
    } else if (kind === 'table') {
      put(rect(-3, -1.2, 6, 2.4), 2.3, 2.5, '#b07b4c')
      for (const v of [-2.4, 1.6]) put(rect(-3, v, 6, 0.8), 1.35, 1.5, '#a06d40')
      for (const u of [-2.2, 2]) put(rect(u, -2.2, 0.2, 4.4), 0, 1.35, '#8a5c36')
    } else if (kind === 'grill') {
      // a kettle on three legs: a dark bowl, a lid with a handle, and a board at its side to put things down on
      const [dark, steel] = ['#3b3e46', '#9aa3a8']
      const half = (from: number, tall: number, color: string) => s.add(new T.SphereGeometry(1.05, 12, 5, 0, Math.PI * 2, from, Math.PI / 2).scale(1, tall, 1).translate(x, 2.45, z), new T.Color(color), 60)
      half(Math.PI / 2, 0.75, dark)
      half(0, 0.8, pick(['#b5452f', '#2f3238', '#3f6f8f'], Math.abs(Math.round(x * 7 + z * 3))))
      put(disc(1.1, 12), 2.4, 2.48, steel)
      put(rect(-0.3, -0.05, 0.6, 0.1), 3.28, 3.42, dark)
      for (const [u, v] of disc(0.68, 3)) put(rect(u - 0.06, v - 0.06, 0.12, 0.12), 0, 1.95, steel)
      put(disc(0.55, 10), 0.75, 0.82, steel)
      put(rect(1.08, -0.55, 1.1, 1.1), 2.36, 2.46, '#b07b4c')
    } else {
      put(rect(-4, -2, 8, 4), 0, 1, '#a87a4f')
      put(rect(-3.7, -1.7, 7.4, 3.4), 0.9, 1.05, '#5b4030')
      for (let i = 0; i < 6; i++) { const [u, v] = turned(x, z, turn, [-2.8 + (i % 3) * 2.8, i < 3 ? -0.8 : 0.8]); bush(s, u, v, 0.6, 1.9, new T.Color(['#5f9b3e', '#7fae45', '#4f8a4a'][i % 3]), 0) }
    }
    s.stand(null)
  }
  function shrub(s: Solid, x: number, z: number, wide: number, high: number, by?: Aside) {
    s.stand([x, z])
    bush(s, x, z, wide, high, new T.Color(pick(LEAVES, Math.abs(Math.round(x * 3 + z * 11)))), 0, by)
    s.stand(null)
  }

  function lamp(s: Solid, { x, z, turn }: Lamp) {
    const metal = tint(theme, '#3f4a55')
    s.stand([x, z])
    s.add(new T.CylinderGeometry(0.16, 0.26, LAMP, 6).translate(x, LAMP / 2, z), metal, 80)
    const [ax, az] = turned(x, z, turn, [0, 5])
    const across = turned(0, 0, turn, [0.14, 0])
    s.prism([[x - across[0], z - across[1]], [x + across[0], z + across[1]], [ax + across[0], az + across[1]], [ax - across[0], az - across[1]]], LAMP - 0.25, LAMP, metal)
    const head = rect(-0.5, 3.6, 1, 2.2).map((p) => turned(x, z, turn, p))
    s.prism(head, LAMP - 0.35, LAMP + 0.1, metal)
    s.flat(head, () => LAMP - 0.4, LAMP_PAINT)
    s.stand(null)
  }
  /** What ends a row of stalls: a curb around some green. */
  function island(s: Solid, { x, z, turn, w, d }: Stall) {
    s.stand([x, z])
    const round = (by: number) => { const [a, b, r] = [w / 2 - by, d / 2 - by, 2.4]; return ([[-a + r, -b], [a - r, -b], [a, -b + r], [a, b - r], [a - r, b], [-a + r, b], [-a, b - r], [-a, -b + r]] as Point[]).map((p) => turned(x, z, turn, p)) }
    s.prism(round(0.5), -0.4, 0.5, new T.Color(grey))
    s.prism(round(1.1), 0.5, 0.62, tint(theme, '#7cb043'))
    s.stand(null)
  }
  /** Where the carts are left, by those who do. */
  function carts(s: Solid, { x, z, turn, w, d }: Stall) {
    s.stand([x, z])
    const put = (u: number, v: number, wide: number, deep: number, low: number, high: number, color: string) => s.prism(rect(u - wide / 2, v - deep / 2, wide, deep).map((p) => turned(x, z, turn, p)), low, high, tint(theme, color))
    for (const k of [-1, 1]) {
      const u = (k * (w - 1)) / 2
      for (const high of [1.4, 3]) put(u, 0, 0.16, d - 2, high, high + 0.16, '#8f98a3')
      for (const v of [-1, 0, 1]) put(u, (v * (d - 2.2)) / 2, 0.18, 0.18, 0, 3, '#8f98a3')
    }
    const many = 2 + (Math.abs(Math.round(x + z)) % 5)
    for (let i = 0; i < many; i++) {
      const v = -d / 2 + 3 + i * 1.5
      put(-1.6, v, 1.8, 2.4, 1.6, 3, i % 2 ? '#c3cad0' : '#aeb7bf')
      put(-1.6, v + 1.3, 1.8, 0.14, 3, 3.3, '#e2603a')
      put(-1.6, v, 1.5, 2.2, 0.4, 0.55, '#8f98a3')
    }
    s.stand(null)
  }
  /** One piece of curb. It goes along with the land, so every corner stands by itself. */
  function curb(s: Solid, { a, b, out, high, ends }: Kerb) {
    const [c, d] = [[b[0] + out[0] * 0.55, b[1] + out[1] * 0.55], [a[0] + out[0] * 0.55, a[1] + out[1] * 0.55]] as Point[]
    const [from, to] = high
    s.side(a, b, [-0.4, -0.4], high, grey, false)
    s.side(d, c, [-0.4, -0.4], high, grey, false)
    if (ends[0]) s.side(a, d, [-0.4, -0.4], [from, from], grey, false)
    if (ends[1]) s.side(b, c, [-0.4, -0.4], [to, to], grey, false)
    s.flat([a, b, c, d], (x, z) => ((x === a[0] && z === a[1]) || (x === d[0] && z === d[1]) ? from : to), white)
    // on the side of the street and a hair below the top: along the very edge, whoever stands behind it would see a dot of it here and there
    const on = ([x, z]: Point, y: number): Corner => [x - out[0] * 0.03, y - 0.06, z - out[1] * 0.03]
    s.line(on(a, from), on(b, to))
  }
  const grassy = new T.Color('#7cb043') // as the lawns are
  const [block, coping, pavers] = [made('ashlar', '#b9ab95', { size: 1.4, wear: 2 }), new T.Color('#d9d0bd'), new T.Color('#cfc5b4')]
  /** What holds up a street, or the hill beside one. Its foot goes along with the land below and its top with that above, and between the two it is paved. */
  function retaining(s: (x: number, z: number) => Solid, { foot, crest, low, high, above }: Wall) {
    let along = 0
    const top = above ? 1.1 : 0.7
    const on = ([x, z]: Point, y: number, stands: Point): [Corner, Point] => [[x, y, z], stands]
    const quad = (o: Solid, q: [Corner, Point][], color: T.Color, normal: Corner, at?: [number, number][]) => o.hung([0, 1, 2, 0, 2, 3].map((i) => q[i]), color, normal, at && ((i) => at[[0, 1, 2, 0, 2, 3][i]]))
    for (let i = 0; i + 1 < foot.length; i++) {
      const o = s(...foot[i])
      const [a, b, c, d] = [foot[i], foot[i + 1], crest[i + 1], crest[i]]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (long < 0.5) continue
      const l = Math.hypot(a[0] - d[0], a[1] - d[1]) || 1
      const [nx, nz] = [(a[0] - d[0]) / l, (a[1] - d[1]) / l]
      const out: Corner = [nx, 0, nz]
      const [u, v] = [along, (along += long)]
      quad(o, [on(a, -3, a), on(b, -3, b), on(b, top - 0.5, c), on(a, top - 0.5, d)], block, out, [[u, low[i] - 3], [v, low[i + 1] - 3], [v, high[i + 1] + top - 0.5], [u, high[i] + top - 0.5]])
      const by = ([x, z]: Point, k: number): Point => [x + nx * k, z + nz * k]
      // the coping sticks out over it, and throws a line of shade
      for (const [k, dir] of [[0.35, 1], [-1.15, -1]] as const) quad(o, [on(by(a, k), dir > 0 ? top - 0.5 : -0.2, d), on(by(b, k), dir > 0 ? top - 0.5 : -0.2, c), on(by(b, k), top, c), on(by(a, k), top, d)], coping, [nx * dir, 0, nz * dir])
      quad(o, [on(by(a, 0.35), top, d), on(by(b, 0.35), top, c), on(by(b, -1.15), top, c), on(by(a, -1.15), top, d)], coping, [0, 1, 0])
      for (const y of [top - 0.5, top]) o.hungLine(on(by(a, 0.35), y, d), on(by(b, 0.35), y, c))
      quad(o, [on(a, 0.05, d), on(b, 0.05, c), on(by(c, -3), 0.05, c), on(by(d, -3), 0.05, d)], above ? pavers : grassy, [0, 1, 0])
      if (above) {
        const m = (p: Point) => by(p, -0.4)
        for (const y of [2.2, 3.5]) {
          for (const k of [-0.08, 0.08]) quad(o, [on(by(m(a), k), y, d), on(by(m(b), k), y, c), on(by(m(b), k), y + 0.16, c), on(by(m(a), k), y + 0.16, d)], dark_, [nx * Math.sign(k), 0, nz * Math.sign(k)])
          quad(o, [on(by(m(a), -0.08), y + 0.16, d), on(by(m(b), -0.08), y + 0.16, c), on(by(m(b), 0.08), y + 0.16, c), on(by(m(a), 0.08), y + 0.16, d)], dark_, [0, 1, 0])
        }
        o.stand(d)
        const [x, z] = m(a)
        o.prism(rect(x - 0.12, z - 0.12, 0.24, 0.24), top, 3.75, dark_)
        o.stand(null)
      }
    }
    // and back into the hill at both ends
    for (const i of [0, foot.length - 1]) {
      const [a, d] = [foot[i], crest[i]]
      const [p, q] = [foot[Math.abs(i - 1)], foot[i]]
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
      const wide = Math.hypot(a[0] - d[0], a[1] - d[1])
      quad(s(...a), [on(a, -3, a), on(d, -3, d), on(d, top, d), on(a, top, d)], block, [(q[0] - p[0]) / l, 0, (q[1] - p[1]) / l], [[0, low[i] - 3], [wide, high[i] - 3], [wide, high[i] + top], [0, high[i] + top]])
      s(...a).hungLine(on(a, -1, a), on(a, top, d))
    }
  }
  /** The names of two streets on a post at their corner, to be read from either side. */
  function streetSign(s: Solid, { at: [x, z], names }: Crossing) {
    const [metal, green, pale] = [tint(theme, '#8f979c'), new T.Color('#1f6b4a'), new T.Color('#f4f1e6')]
    s.stand([x, z])
    s.add(new T.CylinderGeometry(0.1, 0.1, 10.6, 6).translate(x, 5.3, z), metal, 80)
    names.forEach(([text, turn], i) => {
      const [low, high] = [8.7 + i * 1, 9.6 + i * 1]
      const long = Math.max(1.6, lengthOf(text) * 0.52 + 0.7) / 2
      s.prism(rect(-long, -0.05, long * 2, 0.1).map((p) => turned(x, z, turn, p)), low, high, green)
      for (const k of [0, 180]) write(s, text, 0.52, pale, (u, v) => { const [p, q] = turned(x, z, turn + k, [u, 0.09]); return [p, (low + high) / 2 + v, q] })
    })
    s.stand(null)
  }
  const [yellow, stopRed, black] = ['#e8b32c', '#c4281f', '#2b2d33'].map((c) => new T.Color(c))
  /** A traffic light on its arm over the street, or a stop sign, for whoever comes in along one street. */
  function signal(s: Solid, { kind, pole: [x, z], way, right, left, late }: Arm) {
    // u to the right of whoever comes, v towards them
    const at = (u: number, v: number): Point => [x - way[1] * u - way[0] * v, z + way[0] * u - way[1] * v]
    const box = (u0: number, u1: number, v0: number, v1: number) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]
    const metal = tint(theme, '#7d868c')
    /** Something round that faces whoever comes. */
    const disc = (u: number, y: number, v: number, r: number, n: number, color: T.Color, first = 0) => {
      const p = Array.from({ length: n }, (_, i): Corner => { const a = first + (i / n) * Math.PI * 2; const [p, q] = at(u + Math.cos(a) * r, v); return [p, y + Math.sin(a) * r, q] })
      for (let i = 1; i + 1 < n; i++) s.triangles([p[0], p[i], p[i + 1]], color)
      return p
    }
    s.stand([x, z])
    if (kind === 'stop') {
      s.prism(box(-0.09, 0.09, -0.09, 0.09), 0, 8.6, metal)
      disc(0, 7.4, 0.3, 1.36, 8, white, Math.PI / 8)
      const rim = disc(0, 7.4, 0.34, 1.22, 8, stopRed, Math.PI / 8)
      s.line(...rim, rim[0])
      disc(0, 7.4, 0.26, 1.36, 8, metal, Math.PI / 8)
      write(s, 'STOP', 0.86, white, (u, y) => { const [p, q] = at(u * 0.66, 0.38); return [p, 7.4 + y, q] })
      return s.stand(null)
    }
    // as far as the middle of the lanes that come in
    const lanes = left + right
    const long = Math.min(40, lanes / 2 + 4.5)
    s.add(new T.CylinderGeometry(0.28, 0.42, 20, 8).translate(x, 10, z), metal, 80)
    s.prism(box(-0.8, 0.8, -0.8, 0.8), 0, 0.7, grey)
    s.prism(box(-long - 1, 0, -0.18, 0.18), 18.6, 19, metal)
    const heads = lanes > 21 ? [-long - lanes / 5, -long + lanes / 5] : [-long]
    if (heads.length > 1) s.prism(box(heads[0] - 1, -long, -0.18, 0.18), 18.6, 19, metal)
    for (const u of heads) {
      s.prism(box(u - 0.95, u + 0.95, 0.2, 0.3), 15.4, 20.2, black)
      s.prism(box(u - 0.62, u + 0.62, 0.3, 1), 15.8, 19.8, yellow)
      s.prism(box(u - 0.6, u + 0.6, 1, 1.03), 15.82, 19.78, black, black, false)
      ;[19.1, 17.8, 16.5].forEach((y, i) => {
        disc(u, y, 1.07, 0.52, 14, signalPaint(i as 0 | 1 | 2, late))
        // a hood over each, against the sun
        s.prism(box(u - 0.58, u + 0.58, 1, 1.6), y + 0.5, y + 0.6, yellow, yellow, false)
      })
    }
    s.stand(null)
  }
  return { sketch, doors, tree, island, carts, lamp, fence, thing, shrub, curb, pole, list, streetSign, signal, retaining }
}

export function drawTile({ e, s, map, theme, yard: corner, mine, lattice, land: plain }: Order): Drawn {
  const { sketch, doors: entries, tree, island, carts, lamp, fence, thing, shrub, curb, pole, list, streetSign, signal, retaining } = pens(theme)
  const at_ = (q: Point[]) => q.map(([x, z]): Point => [x + corner![0] - DRAWING.x, z + corner![1] - DRAWING.y])
  const own = corner && at_(HOME_PLAN.site.lot ?? (HOME_PLAN.site.grounds ? rect(DRAWING.x, DRAWING.y, DRAWING.width, DRAWING.width) : HOME_PLAN.site.house))
  const yard = (x: number, z: number, by = 0) => !!corner && !!own && x > corner[0] - by && x < corner[0] + DRAWING.width + by && z > corner[1] - by && z < corner[1] + DRAWING.width + by && (inside(own, x, z) || (by > 0 && edge(own, x, z) < by))
  const ways = [...map.roads, ...(map.beside ?? [])]
  // whoever lives here gets to their door, whatever the map has growing there
  const [hx, hz] = corner ? [corner[0] - DRAWING.x, corner[1] - DRAWING.y] : [0, 0]
  const stops = corner && inTheWay(HOME_PLAN, kerbsOf(HOME_PLAN, ways.map((r) => ({ ...r, line: r.line.map(([x, z]): Point => [x - hx, z - hz]) }))))
  const doorway = (x: number, z: number) => !!stops && Math.hypot(x - hx, z - hz) < 400 && stops([x - hx, z - hz])
  // the streets first: everything else stands on the land as they leave it
  const done = plain ? grade(plain, ways) : null
  const land = plain && done ? worked(plain, done) : null
  /** Whether somebody could put something there, and it would stay. most: how steep it may be. */
  const holds = (x: number, z: number, most = EARTHY) => !land || steepOn(land, x, z) < most
  const mapped = map.areas.filter((a) => a.kind === 'parking').map((a) => a.outline)
  const sorted = sortedOf(map.buildings, map.areas, ways)
  /** The walks to the doors of houses that nobody has drawn. */
  const paths: Point[][] = []
  const known = around(map.drives ?? [], (l) => l, 9)
  const built = map.buildings.map((b) => {
    const r = rough(b, ways, sorted)
    if (!isPlain(b)) return r
    if (b.kind !== 'house' || r.town) return { ...r, drive: b.drive && r.drive }
    const { drive, walk } = pavedBefore(b, r, ways, (x, z) => yard(x, z) || sorted.near!(x, z).some((o) => o !== b && inside(o.outline, x, z)) || (!b.drive && known(x, z).some((l) => edge0(l, x, z) < 9)))
    if (walk) paths.push(walk)
    return { ...r, drive: b.drive ? r.drive : drive }
  })
  const flats = built.flatMap((r, i) => (r.town && !map.buildings[i].parts && !map.buildings[i].made ? [{ r, town: r.town, outline: map.buildings[i].outline, high: r.town.eave }] : []))
  sunken(flats).forEach((less, i) => { const { r, town } = flats[i]; if (!less) return; town.eave -= less; r.wings = r.wings.map((w) => ({ ...w, eave: town.eave, ridge: town.eave })) })
  const stands = standins(map.buildings, built.map((r) => r.town), (b) => Math.abs(square(b.outline)))
  // what the bars have put out on the pavement
  const bars = map.buildings.flatMap((b, i): { kind: Bar; id: number; f: Face; out: Outside[] }[] => { const f = built[i].shop; return isBar(b.trade) && f && b.kind !== 'roof' ? [{ kind: b.trade, id: b.id, f, out: pavementOf(b.trade, b.id, f, { ways, buildings: map.buildings, areas: map.areas }) }] : [] })
  // and what the other shops have, where a front stands in a street
  const wares = map.buildings.flatMap((b, i): { f: Face; brand: Brand; out: Placed[] }[] => {
    const f = built[i].shop
    const brand = b.trade && !isBar(b.trade) && brandOf(b.trade, signOf(b))
    if (!f || !brand || b.kind === 'roof' || STYLES[b.look ?? ''].sign === 'neon') return []
    const out = goodsOf(b.trade!, f, seedOf(b.id), pavement(f, { ways, buildings: map.buildings, areas: map.areas }))
    return out.length ? [{ f, brand, out }] : []
  })
  const seats = [...bars, ...wares].flatMap(({ f, out }) => (out as { u: number; v: number; w: number; d: number }[]).map((o) => ({ at: turned(f.x, f.z, f.turn, [o.u, o.v]), room: Math.max(o.w, o.d) / 2 + 1.6 })))
  const served = (x: number, z: number) => seats.some(({ at: [u, v], room }) => Math.hypot(u - x, v - z) < room)
  const flat: Record<Paint, number[]> = { grass: [], lawn: [], rim: [], bound: [], line: [], lot0: [], lot1: [], lot2: [], lot3: [], lot4: [], sand: [], parking: [], verge: [], bank: [], brink: [], water: [], court: [], drive: [], edge: [], trail: [], tie: [], walk: [], joint: [], kerb: [], road: [], dash: [], mark: [], care: [], glow: [], steel: [], ...covers() }
  for (const a of map.areas) { const q = (flat as Record<string, number[]>)[a.kind === 'pool' ? 'water' : a.kind]; if (q) area(q, a.outline) }
  rails(flat, map.rails ?? [])
  const parkland = around(map.areas.filter((a) => GREEN.has(a.kind)), (a) => a.outline)
  // whoever drives to a shop ends up on one of these
  const lots = [...mapped]
  const outlines = map.buildings.map((b) => b.outline)
  const doors = map.buildings.flatMap((b, i): Point[] => { const f = built[i].shop ?? (b.trade ? built[i].door : undefined); return f ? [[f.x, f.z]] : [] })
  const through = [...ways, ...(map.drives ?? []).map((line): Road => ({ line, width: 12, kind: 'lane' }))]
  // aisles without a lot around them on the map, which are most: the pavement is wherever a car can stand beside one
  const loose = map.roads.filter((r) => r.aisle && !mapped.some((q) => inside(q, ...r.line[r.line.length >> 1])))
  const spots = loose.flatMap((r) => r.line)
  const [x0, z0, x1, z1] = [0, 1, 2, 3].map((k) => (k < 2 ? Math.min : Math.max)(...spots.map((p) => p[k % 2])) + (k < 2 ? -40 : 40))
  const parks = loose.length ? [{ q: null as Point[] | null, near: doors, ...lay(rect(x0, z0, x1 - x0, z1 - z0), through, outlines, doors, true) }] : []
  for (const r of loose) strip(flat.parking, r.line, r.width / 2 + 3)
  for (const s of parks.flatMap((p) => p.stalls)) area(flat.parking, rect(-s.w / 2 - 1.5, -s.d / 2 - 2, s.w + 3, s.d + 5).map((p) => turned(s.x, s.z, s.turn, p)))
  const paved = (x: number, z: number) => parks.some((o) => !o.q && o.stalls.some((s) => Math.abs(s.x - x) < 26 && Math.abs(s.z - z) < 26 && Math.hypot(s.x - x, s.z - z) < 14))
  // which buildings stand on which plot, in their order
  const plotsAt = around(map.plots, (p) => p.outline, 1)
  const standsOn = new Map(map.plots.map((p): [typeof p, number[]] => [p, []]))
  map.buildings.forEach((b, i) => { const [x, z] = middle(b.outline); for (const p of plotsAt(x, z)) if (inside(p.outline, x, z)) standsOn.get(p)!.push(i) })
  // around shops all of it is paved, up to a green edge along the street
  const centers = map.plots.filter((p) => !p.why && !standsOn.get(p)!.some((i) => map.buildings[i].kind === 'house') && (standsOn.get(p)!.some((i) => built[i].shop) || loose.some((r) => r.line.filter((q) => inside(p.outline, ...q)).length * 2 > r.line.length))).map((p) => p.outline)
  const centersAt = around(centers, (q) => q, 1)
  const wide = (x: number, z: number) => centersAt(x, z).some((q) => inside(q, x, z))
  for (const q of centers) {
    area(flat.parking, q)
    const way = Math.sign(square(q)) || 1
    q.forEach((a, i) => {
      const b = q[(i + 1) % q.length]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (long < 0.5) return
      const [nx, nz] = [(-(b[1] - a[1]) / long) * way, ((b[0] - a[0]) / long) * way]
      const n = Math.ceil(long / 12)
      for (let k = 0; k < n; k++) {
        const [p, o] = [k / n, (k + 1) / n].map((t): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
        const m: Point = [(p[0] + o[0]) / 2, (p[1] + o[1]) / 2]
        if (wide(m[0] - nx * 6, m[1] - nz * 6) || paved(m[0] + nx * 5, m[1] + nz * 5) || lots.some((l) => inside(l, m[0] + nx * 5, m[1] + nz * 5))) continue
        area(flat.verge, [p, o, [o[0] + nx * 9, o[1] + nz * 9], [p[0] + nx * 9, p[1] + nz * 9]])
      }
    })
  }
  // most of them aren't on the map, but no shop is without one
  const guesses: Guess[] = []
  map.buildings.forEach((b, i) => {
    const f = built[i].shop
    if (!f || !b.trade || !STYLES[b.look ?? ''].lots || b.pumps || b.trade === 'garden' || lots.some((q) => inside(q, f.x, f.z) || edge(q, f.x, f.z) < 90)) return
    const before = turned(f.x, f.z, f.turn, [0, 50])
    if (loose.some((r) => edge0(r.line, ...before) < f.w / 2 + 60)) return
    const [mx, mz] = middle(b.outline)
    const g = guess(f, plotsAt(mx, mz).find((p) => inside(p.outline, mx, mz))?.outline ?? null, [...outlines, ...guesses.map((o) => o.outline)], ways, (x, z) => map.areas.some((a) => inside(a.outline, x, z)))
    if (g) guesses.push(g)
  })
  for (const g of guesses) area(flat.parking, g.outline)
  const inways = guesses.flatMap((g) => (g.way ? [g.way] : []))
  lots.push(...guesses.map((g) => g.outline))
  parks.push(...lots.map((q) => { const near = doors.filter(([x, z]) => inside(q, x, z) || edge(q, x, z) < 140); return { q, near, ...lay(q, [...through, ...inways.map((line): Road => ({ line, width: 20, kind: 'lane' }))], outlines, near) } }))
  const stalls = parks.flatMap((p) => p.stalls)
  // a car dealer that has no lot on the map shows a row of them before the door all the same
  const shown = map.buildings.flatMap((b, i): { x: number; z: number; turn: number }[] => {
    const f = built[i].shop
    if (!f || b.trade !== 'dealer' || b.kind === 'roof' || !STYLES[b.look ?? ''].lots) return []
    if (stalls.filter((o) => o.kind === 'stall' && Math.hypot(o.x - f.x, o.z - f.z) < f.w / 2 + 70).length > 5) return []
    const free = ([x, z]: Point) => !yard(x, z, 4) && holds(x, z, 0.4) && ways.every((r) => edge0(r.line, x, z) > r.width / 2 + 2) && !outlines.some((q) => inside(q, x, z)) && !stalls.some((o) => Math.hypot(o.x - x, o.z - z) < 14) && !map.areas.some((a) => a.kind === 'water' && inside(a.outline, x, z))
    const n = Math.min(12, Math.floor(f.w / 11.5))
    const row = Array.from({ length: n }, (_, k) => ((k + 0.5) / n - 0.5) * f.w).filter((u) => Math.abs(u) > 5 && [[-4, 13], [4, 13], [-4, 33], [4, 33], [0, 23]].every(([a, v]) => free(turned(f.x, f.z, f.turn, [u + a, v]))))
    for (const u of row) area(flat.parking, rect(u - 6.5, 9, 13, 26).map((p) => turned(f.x, f.z, f.turn, p)))
    return row.map((u) => { const [x, z] = turned(f.x, f.z, f.turn, [u, 23]); return { x, z, turn: f.turn + 25 } })
  })
  for (const { q, lines, stalls } of parks) {
    if (q) strip(flat.kerb, [...q, q[0]], 0.4)
    for (const l of lines) area(flat.mark, stripe(l))
    for (const s of stalls) if (s.kind === 'care') area(flat.care, rect(-s.w / 2 + 0.3, -s.d / 2 + 0.3, s.w - 0.6, s.d - 0.6).map((p) => turned(s.x, s.z, s.turn, p)))
  }
  // a bed cut into the ground: bare earth on both sides, and a dark edge where it goes down to the water
  for (const { line, width } of map.channels) {
    strip(flat.bank, line, width / 2 + Math.min(7, 1.5 + width * 0.22))
    strip(flat.brink, line, width / 2 + Math.min(1.6, 0.5 + width * 0.05))
  }
  for (const r of built) if (r.drive) area(flat.drive, r.drive)
  const level_ = ways.filter((r) => !r.over)
  // nothing grows under a shop, and there is a sidewalk along its front
  map.buildings.forEach((b, i) => {
    const f = built[i].shop
    if (!b.trade || !f) return
    area(flat.drive, b.outline)
    if (!b.pumps) area(flat.drive, rect(-f.w / 2, -1, f.w, 10).map((p) => turned(f.x, f.z, f.turn, p)))
  })
  // the yards behind them are paved as well, but not a park with a castle in it
  const greens = map.areas.filter((a) => GREEN.has(a.kind) || WET.has(a.kind))
  for (const p of map.plots) {
    if (p.why || Math.abs(square(p.outline)) > 15000 || greens.some((a) => a.outline.some((q) => inside(p.outline, ...q)) || inside(a.outline, ...p.outline[0]))) continue
    const on = standsOn.get(p)!.flatMap((i) => (map.buildings[i].kind !== 'shed' && map.buildings[i].kind !== 'roof' ? [built[i].town] : []))
    if (on.length && on.every((t) => t && !STYLES[t.look].lots)) area(flat.drive, p.outline)
  }
  // between a town house and its street there is pavement, and no lawn
  const streetAt = nearestOf(level_)
  built.forEach((r, i) => {
    if (!r.town || STYLES[r.town.look].lots || map.buildings[i].is === 'ruin') return
    for (const w of r.town.walls) {
      if (!w.street) continue
      const road = streetAt(w.x, w.z)
      const deep = Math.min(30, Math.max(5, road ? road.far - road.width / 2 : 5))
      area(flat.drive, rect(-w.long / 2, -0.5, w.long, deep + 0.5).map((p) => turned(w.x, w.z, w.turn, p)))
    }
  })
  // one fills up on concrete, and walks over more of it to the door
  map.buildings.forEach((b, i) => {
    if (b.trade !== 'fuel') return
    if (b.kind === 'roof') for (const w of built[i].wings) area(flat.drive, rect(-w.w / 2 - 14, -w.d / 2 - 14, w.w + 28, w.d + 28).map((p) => turned(w.x, w.z, w.turn, p)))
    const f = built[i].shop
    if (!f || !b.pumps) return
    const deep = Math.min(80, Math.max(14, Math.hypot(b.pumps[0] - f.x, b.pumps[1] - f.z) - 20))
    area(flat.drive, rect(-f.w / 2, -1, f.w, deep + 1).map((p) => turned(f.x, f.z, f.turn, p)))
  })
  for (const line of map.drives ?? []) strip(flat.drive, line, 6)
  for (const line of paths) strip(flat.walk, line, 1.8)
  if (corner && HOME_PLAN.site.apron) area(flat.drive, at_(HOME_PLAN.site.apron))
  const level = map.roads.filter((r) => !r.over)
  const cut = stopped(ways)
  const big = ways.filter((r) => (r.kind === 'main' || r.kind === 'street') && !r.over && !r.soft)
  const bigAt = around(pieces(big), (p) => p.line, (p) => p.road.width / 2 + 12)
  // where the asphalt is that of another street as well there is no middle of it, only a square. What goes on in the same line is the same street
  const crossed = (x: number, z: number, [dx, dz]: Point) => bigAt(x, z).some(({ road, line: [p, q] }) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1])
    if (l < 0.1) return false
    const across = Math.abs(((q[0] - p[0]) * dz - (q[1] - p[1]) * dx) / l)
    const far = edge0([p, q], x, z)
    if (across > 0.35) return far < road.width / 2 + 6
    return Math.abs((x - p[0]) * dz - (z - p[1]) * dx) > 3 && far < road.width / 2 + 1
  })
  // a walkway that climbs too steeply to walk up is stairs. What the map says is known at once; the rest waits for the good heights, and is decided once
  const settled = map.buildings.length > 7
  const homes = around(map.buildings, (b) => b.outline, 110)
  const beside = ([x, z]: Point, [dx, dz]: Point) => bigAt(x, z).some(({ road, line: [p, q] }) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
    const far = edge0([p, q], x, z)
    return far < road.width / 2 + 2 || (far < road.width / 2 + 11 && Math.abs(((q[0] - p[0]) * dz - (q[1] - p[1]) * dx) / l) < 0.35)
  })
  const street = ([x, z]: Point) => bigAt(x, z).some(({ road, line }) => edge0(line, x, z) < road.width / 2)
  const climbing = land ? level.flatMap((r) => {
    if (r.kind !== 'walk' || r.line.length < 2 || (land.early && !r.steps)) return []
    const [x, z] = r.line[r.line.length >> 1]
    const town = settled && homes(x, z).length > 0 && (r.steps || (!r.soft && !parkland(x, z).some((a) => inside(a.outline, x, z))))
    const all = climbs((u, v) => heightOn(land, u, v), r.line, r.width / 2, { town, guess: land.guess, beside, street, steps: r.steps, rolls: r.rolls, tread: r.tread })
    return all.length ? [{ road: r, town, all }] : []
  }) : []
  const waysAt = around(climbing.length ? pieces(level) : [], (p) => p.line, (p) => p.road.width / 2 + 2)
  const climbsOf = new Map(climbing.map((c) => [c.road, c.all]))
  const flightsAt = around(climbing.flatMap(({ road, all }) => all.filter((s) => s.climb === 'stairs').map((s) => ({ road, line: s.line }))), (s) => s.line, 8)
  for (const road of level) {
    const { line, width, kind, soft, aisle, steps } = road
    const own = climbsOf.get(road)
    if (own?.some((s) => s.climb === 'stairs')) {
      // nothing grows under stairs, and between them it is the walkway it was
      for (const s of own) if (s.climb === 'stairs') strip(flat.walk, s.line, width / 2 - 0.2)
      for (const part of rest(line, own)) {
        strip(flat.edge, part, width / 2 + 0.12)
        strip(flat[soft ? 'trail' : 'walk'], part, width / 2)
        if (!soft) joints(flat.joint, part, width / 2)
      }
      continue
    }
    // in a park, among ruins and out in the country one walks on gravel
    if (soft || (kind === 'walk' && !steps && !settled && !road.rolls) || (kind === 'walk' && !steps && line.slice(1).every(([x, z], i) => { const [u, v] = [(x + line[i][0]) / 2, (z + line[i][1]) / 2]; return parkland(u, v).some((a) => inside(a.outline, u, v)) }))) {
      strip(flat.edge, line, width / 2 + 0.2)
      strip(flat.trail, line, width / 2)
      continue
    }
    if (aisle && loose.length) { strip(flat.parking, line, width / 2 + 2); continue }
    const drawn = cut(road).line
    if (kind === 'lane') for (const part of outsideOf(drawn, [...lots, ...centers])) strip(flat.kerb, part, width / 2 + 0.45)
    else strip(flat[kind === 'walk' ? 'edge' : 'kerb'], drawn, width / 2 + (kind === 'walk' ? 0.12 : EDGE))
    if (kind === 'lane') for (const part of outsideOf(drawn, lots)) strip(flat.road, part, width / 2)
    else strip(flat[kind === 'walk' ? 'walk' : 'road'], drawn, width / 2)
    if (steps) treads(flat.joint, line, width / 2)
    else if (kind === 'walk') joints(flat.joint, line, width / 2)
  }
  for (const line of inways) for (const part of outsideOf(line, lots)) {
    strip(flat.kerb, part, 10.45)
    strip(flat.road, part, 10)
  }
  const over = map.east[0] * map.south[1] - map.east[1] * map.south[0]
  const halts = crossings(ways, map.signs ?? [], ([x, z]) => { const [u, v] = [(x * map.south[1] - z * map.south[0]) / over, (z * map.east[0] - x * map.east[1]) / over]; return u >= 0 && u < 1 && v >= 0 && v < 1 })
  const arms = halts.flatMap((c) => c.arms)
  const floors = halts.flatMap((c) => (c.floor ? [c.floor] : []))
  for (const q of floors) area(flat.road, q)
  // none on a crossing, also not between its halves, and white between lanes that go the same way
  for (const { line, kind, one, soft } of level) if (kind === 'main' && !soft) dashes(one ? flat.mark : flat.dash, line, (x, z, way) => crossed(x, z, way) || floors.some((q) => inside(q, x, z) || edge0([...q, q[0]], x, z) < 4))
  // the line one stops at
  for (const { at: [x, z], way: [dx, dz], left, right } of arms) area(flat.mark, ([[-left + 0.8, -0.75], [right - 1, -0.75], [right - 1, 0.75], [-left + 0.8, 0.75]] as Point[]).map(([u, v]): Point => [x - dz * u + dx * v, z + dx * u + dz * v]))
  const grounds = around(map.areas.filter((a) => WET.has(a.kind)), (a) => a.outline)
  const wet = (x: number, z: number) => grounds(x, z).some((a) => inside(a.outline, x, z))
  // how many corners a tree may have goes by how many of them there are
  const [MANY, FULL] = [280, 70]
  const lotsAt = around(lots, (q) => q, 5)
  const drivesAt = around(map.drives ?? [], (l) => l, 8)
  // who lives somewhere has the fences they want, so nobody next door is given one along their line
  const lived = map.lots.flatMap((l) => map.plots.filter((p) => inside(p.outline, ...middle(l.outline))).map((p) => p.outline))
  const yards = yardsOf(map.plots, map.buildings, built, map.roads, (x, z) => !lived.some((q) => inside(q, x, z) || edge(q, x, z) < 3) && !yard(x, z, 3) && !wet(x, z) && !lotsAt(x, z).some((q) => inside(q, x, z) || edge(q, x, z) < 4) && !paved(x, z) && !wide(x, z) && !drivesAt(x, z).some((l) => edge(l, x, z) < 7) && !map.lots.some((l) => inside(l.outline, x, z) || edge(l.outline, x, z) < 3), fenced(map))
  // a fence can follow a bank, a trampoline can't
  Object.assign(yards, { fences: yards.fences.filter((f) => holds(...f.a, 0.8) && holds(...f.b, 0.8)), things: yards.things.filter((t) => holds(t.x, t.z, 0.35)), bushes: yards.bushes.filter(([x, z]) => holds(x, z)) })
  for (const q of yards.lawns) if (!q.some((p) => yard(...p))) area(flat.lawn, q)
  const which = tones(map.plots)
  map.plots.forEach(({ outline }, i) => area(flat[`lot${which[i]}` as Paint], outline))
  // the light line is for when the lots are told apart. One's own has an edging all the time, which is as wide as a brick is long and doesn't fall apart far away
  const ours = new Set(map.held.filter((h) => h.home || h.who === mine).map((h) => h.plot))
  for (const { id, outline } of map.plots) if (ours.has(id)) for (const [what, half] of [['rim', 0.62], ['bound', 0.38]] as const) strip(flat[what], [...outline, outline[0]], half)
  for (const { outline } of map.plots) outline.forEach((p, i) => {
    const half = 0.16
    const q = outline[(i + 1) % outline.length]
    const l = Math.hypot(q[0] - p[0], q[1] - p[1])
    if (l < 1 || yard(...p) || yard(...q)) return
    const [nx, nz] = [(-(q[1] - p[1]) / l) * half, ((q[0] - p[0]) / l) * half]
    area(flat.line, [[p[0] + nx, p[1] + nz], [q[0] + nx, q[1] + nz], [q[0] - nx, q[1] - nz], [p[0] - nx, p[1] - nz]])
  })
  const real = (map.grown ?? []).flatMap(([x, z, high]): [number, number, number][] => { const at = offWalks([x, z], ways); return at ? [[...at, high]] : [] }).filter(([x, z, high]) => {
    if (yard(x, z, 2) || doorway(x, z) || wet(x, z) || served(x, z) || !holds(x, z, 0.62)) return false
    // the ones on a lot are those of its islands
    if (paved(x, z) || lots.some((q) => inside(q, x, z)) || inways.some((l) => edge0(l, x, z) < 11)) return false
    const wide = Math.min(4, high * 0.1)
    return !map.buildings.some((b) => Math.abs(b.outline[0][0] - x) < 260 && inside(b.outline, x, z)) && ways.every((r) => r.kind === 'walk' || !!r.over || edge0(r.line, x, z) > r.width / 2 + wide * 0.5) && !built.some((r) => r.drive && Math.abs(r.drive[0][0] - x) < 160 && inside(r.drive, x, z))
  }).sort((p, q) => q[2] - p[2]).slice(0, MANY).map(([x, z, high]): Tree => [x, z, Math.max(2.4, Math.min(13, high * 0.29)), high])
  // a tree in the middle of all that pavement has a bed of its own
  for (const [x, z] of real) if (wide(x, z)) {
    const bed = Array.from({ length: 16 }, (_, i): Point => [x + Math.cos((i / 8) * Math.PI) * 4.4, z + Math.sin((i / 8) * Math.PI) * 4.4])
    area(flat.verge, bed)
    strip(flat.kerb, [...bed, bed[0]], 0.35)
  }
  type Tree = [x: number, z: number, wide: number, high?: number]
  const isles = stalls.filter((s) => s.kind === 'island' && holds(s.x, s.z, 0.4))
  // every third one has the light, and the others a tree
  const lit = (i: number) => i % 3 === 1
  const trees: Tree[] = map.grown ? real : [...plant(map.buildings, built, map.roads, (x, z) => !yard(x, z, 8) && !served(x, z) && holds(x, z) && !map.areas.some((a) => !GREEN.has(a.kind) && inside(a.outline, x, z))), ...woods(map.areas, ways, map.buildings, (x, z) => !yard(x, z, 8) && !wet(x, z) && holds(x, z)), ...map.trees.flatMap((p): Tree[] => { const at = yard(...p) || served(...p) || !holds(...p) ? null : offWalks(p, ways); return at ? [[...at, 7]] : [] })].filter(([x, z]) => offWalks([x, z], ways)?.[0] === x && !doorway(x, z))
  // those that the map has are dots, and many of them lie in the middle of the asphalt: they go to the side they are closer to
  const streets_ = ways.filter((r) => r.kind !== 'walk' && !r.over)
  const drives = drivesOf([...(map.paved ?? []), ...(corner && HOME_PLAN.site.apron ? [at_(HOME_PLAN.site.apron)] : [])])
  const poled = (map.things ?? []).flatMap((t) => {
    if (t.kind !== 'lamp') return []
    const by = nearestRoad(streets_, ...t.at)
    const away = by ? Math.hypot(t.at[0] - by.x, t.at[1] - by.z) : 0
    if (drives(...t.at, by && away > 0.1 && away < 60 ? [(t.at[0] - by.x) / away, (t.at[1] - by.z) / away] : [0, 0])) return []
    const in_ = streets_.find((r) => edge0(r.line, ...t.at) < r.width / 2 + EDGE)
    if (!in_) return [t]
    const on = nearestRoad([in_], ...t.at)!
    const far = Math.hypot(t.at[0] - on.x, t.at[1] - on.z)
    if (far < 1) return []
    const out = (in_.width / 2 + 3.6) / far
    const at: Point = [on.x + (t.at[0] - on.x) * out, on.z + (t.at[1] - on.z) * out]
    return streets_.some((r) => edge0(r.line, ...at) < r.width / 2 + EDGE) ? [] : [{ ...t, at }]
  })
  // what the next tile has in store isn't known at once, and nothing is put where it could have a street
  const inner = (x: number, z: number) => { if (!map.more) return true; const [u, v] = [(x * map.south[1] - z * map.south[0]) / over, (z * map.east[0] - x * map.east[1]) / over]; const [m, n] = [34 / Math.hypot(...map.east), 34 / Math.hypot(...map.south)]; return u > m && u < 1 - m && v > n && v < 1 - n }
  const posts = lamps({ ...map, roads: level }, built, drives, (x, z) => inner(x, z) && !poled.some(({ at: [u, v] }) => Math.hypot(u - x, v - z) < 90) && !yard(x, z, 6) && !served(x, z) && holds(x, z) && !map.beside?.some((r) => edge0(r.line, x, z) < r.width / 2 + EDGE) && !trees.some(([u, v]) => Math.hypot(u - x, v - z) < 5) && !arms.some(({ pole: [u, v] }) => Math.hypot(u - x, v - z) < 7))
  isles.forEach((s, i) => { if (lit(i)) posts.push({ x: s.x, z: s.z, turn: s.turn }); else trees.push([s.x, s.z, 5, 15]) })
  for (const l of posts) {
    const [x, z] = turned(l.x, l.z, l.turn, [0, 4.7])
    for (const r of [21, 12]) area(flat.glow, Array.from({ length: 24 }, (_, i): Point => [x + Math.cos((i / 12) * Math.PI) * r, z + Math.sin((i / 12) * Math.PI) * r]))
  }
  for (const { kind, f, out } of bars) for (const q of barLight(kind, f, out)) area(flat.glow, q)
  const names = corners(level, ways).filter(({ at: [x, z] }) => !yard(x, z, 2) && !map.buildings.some((b) => Math.abs(b.outline[0][0] - x) < 260 && inside(b.outline, x, z)) && !ways.some((r) => r.kind !== 'walk' && edge0(r.line, x, z) < r.width / 2 + 1))
  // every gas station has its name on a pole by the street
  const poles = map.buildings.flatMap((b): { at: Point; turn: number; brand: Brand }[] => {
    if (b.trade !== 'fuel' || b.kind !== 'roof') return []
    const [x, z] = middle(b.outline)
    const road = nearestRoad(ways.filter((r) => r.kind === 'main' || r.kind === 'street'), x, z)
    if (!road) return []
    const far = Math.hypot(road.x - x, road.z - z) || 1
    const [dx, dz] = [(road.x - x) / far, (road.z - z) / far]
    const reach = far - road.width / 2 - 13
    if (reach < 25 || reach > 260) return []
    const at: Point = [x + dx * reach - dz * 16, z + dz * reach + dx * 16]
    if (ways.some((r) => edge0(r.line, ...at) < r.width / 2 + 5) || map.buildings.some((o) => inside(o.outline, ...at))) return []
    // read by whoever comes along the street
    return [{ at, turn: (Math.atan2(-dx, dz) * 180) / Math.PI + 90, brand: brandOf('fuel', signOf(b)) ?? BRANDS.fuel! }]
  })
  // and a strip mall has a list of who is in there
  const rows = new Map<number, number[]>()
  map.buildings.forEach((b, i) => { if (b.row && built[i].shop) { const k = Math.floor(b.id / 8); rows.set(k, [...(rows.get(k) ?? []), i]) } })
  const lists = [...rows].flatMap(([k, all]): Listed[] => {
    const [{ row, look }, f] = [map.buildings[all[0]], built[all[0]].shop!]
    if (!row || all.length < 3 || !STYLES[look ?? ''].lots) return []
    const [dx, dz] = turned(0, 0, f.turn, [0, 1])
    const [x, z] = [(row.from[0] + row.to[0]) / 2 + (dx * row.deep) / 2, (row.from[1] + row.to[1]) / 2 + (dz * row.deep) / 2]
    const road = nearestRoad(ways.filter((r) => r.kind === 'main' || r.kind === 'street'), x + dx * 60, z + dz * 60)
    if (!road) return []
    const far = Math.hypot(road.x - x, road.z - z) || 1
    const [ux, uz] = [(road.x - x) / far, (road.z - z) / far]
    const reach = far - road.width / 2 - 12
    // only before it: what has its back to the street has no list there either
    if (reach < 30 || reach > 420 || ux * dx + uz * dz < 0.3) return []
    const water = map.areas.filter((a) => a.kind === 'water')
    for (const u of [0, 24, -24, 48, -48, 80, -80]) {
      const at: Point = [x + ux * reach - uz * u, z + uz * reach + ux * u]
      const clear = (r: number, q: Point[]) => !inside(q, ...at) && edge(q, ...at) > r
      if (yard(...at, 6) || ways.some((r) => edge0(r.line, ...at) < r.width / 2 + 4) || !map.buildings.every((o) => clear(4, o.outline)) || stalls.some((s) => Math.hypot(s.x - at[0], s.z - at[1]) < 13) || !water.every((a) => clear(4, a.outline))) continue
      // on the other bank of a creek nobody would know whose it is
      if (Array.from({ length: 20 }, (_, k) => k / 20).some((k) => water.some((a) => inside(a.outline, x + (at[0] - x) * k, z + (at[1] - z) * k)))) continue
      return [{ at, turn: (Math.atan2(-ux, uz) * 180) / Math.PI + 90, band: STRIP[k % STRIP.length], brands: all.map((i) => brandOf(map.buildings[i].trade!, signOf(map.buildings[i]))!) }]
    }
    return []
  })
  // whoever sells cars has little flags over all of them, from the roof to poles at the end of the lot
  const flagged = map.buildings.flatMap((b, i): { f: Face; poles: Point[] }[] => {
    const f = built[i].shop
    if (!f || b.trade !== 'dealer' || STYLES[b.look ?? ''].sign !== 'neon') return []
    const free = ([x, z]: Point) => !yard(x, z, 4) && !posts.some((l) => Math.hypot(l.x - x, l.z - z) < 7) && ways.every((r) => edge0(r.line, x, z) > r.width / 2 + 3) && map.buildings.every((o) => !inside(o.outline, x, z) && edge(o.outline, x, z) > 3) && !stalls.some((s) => { const [u, v] = turned(0, 0, -s.turn, [x - s.x, z - s.z]); return Math.abs(u) < s.w / 2 + 0.2 && Math.abs(v) < s.d / 2 + 0.2 }) && !map.areas.some((a) => a.kind === 'water' && inside(a.outline, x, z))
    for (const v of [76, 70, 64, 58, 52, 46, 40, 34]) {
      const n = Math.max(2, Math.min(4, Math.round(f.w / 40)))
      const poles = Array.from({ length: n }, (_, k) => [0, 3, -3, 6, -6].map((by) => turned(f.x, f.z, f.turn, [(k / (n - 1) - 0.5) * f.w * 0.96 + by, v])).find(free))
      if (poles.every((p): p is Point => !!p)) return [{ f, poles: poles as Point[] }]
    }
    return []
  })
  const open = (x: number, z: number) => !yard(x, z, 3) && !map.lots.some((l) => inside(l.outline, x, z) || edge(l.outline, x, z) < 3)
  const walled = standing(map, ways, open, !!land && !land.guess)
  const about = [...(map.things ?? []).filter((t) => t.kind !== 'lamp'), ...poled].filter(({ at: [x, z] }) => open(x, z) && !wet(x, z) && !served(x, z))
  for (const { kind, at: [x, z] } of about) if (kind === 'lamp') for (const r of [17, 10]) area(flat.glow, Array.from({ length: 24 }, (_, i): Point => [x + Math.cos((i / 12) * Math.PI) * r, z + Math.sin((i / 12) * Math.PI) * r]))
  const solids: Bare[] = [
    ...bars.flatMap(({ f, out }) => barSolids(f, out)),
    ...wares.flatMap(({ f, out }) => outsideSolids(f, out)),
    ...poles.flatMap(({ at, turn }) => [-2.6, 2.6].map((u) => { const [x, z] = turned(...at, turn, [u, 0]); return { kind: 'post', outline: rect(x - 0.4, z - 0.4, 0.8, 0.8), low: 0, high: 13 } })),
    ...map.buildings.flatMap((b, i) => (b.kind === 'roof' && b.trade === 'fuel' ? built[i].wings.flatMap(islands).flatMap(({ at, turn }) => [{ kind: 'furniture', outline: rect(-0.9, -5.7, 1.8, 11.4).map((p) => turned(...at, turn, p)), low: 0, high: 7.4 }]) : [])),
    ...map.buildings.flatMap((b, i) => {
      const [bays, f] = [baysAt(b, built[i]), built[i].shop]
      if (!bays || !f) return []
      const post = (u: number, v: number, r: number, high: number, kind: string) => ({ kind, outline: rect(u - r, v - r, r * 2, r * 2).map((p) => turned(f.x, f.z, f.turn, p)), low: 0, high })
      return [...bays.posts.map(([u, v]) => post(u, v, 0.34, 3.2, 'post')), ...bays.stacks.map(({ u, v, many }) => post(u, v, TIRE.r * 0.9, many * TIRE.high, 'furniture'))]
    }),
    ...flagged.flatMap(({ poles }) => poles.map(([x, z]) => ({ kind: 'post', outline: rect(x - 0.25, z - 0.25, 0.5, 0.5), low: 0, high: FLAGS }))),
    ...lists.map(({ at, turn, brands }) => ({ kind: 'furniture', outline: rect(-LIST.w / 2 - 2, -1.5, LIST.w + 4, 3).map((p) => turned(...at, turn, p)), low: 0, high: LIST.low + brands.length * LIST.each + 2 })),
    ...names.map(({ at: [x, z] }) => ({ kind: 'post', outline: rect(x - 0.12, z - 0.12, 0.24, 0.24), low: 0, high: 10.6 })),
    ...arms.map(({ kind, pole: [x, z] }) => ({ kind: 'post', outline: kind === 'stop' ? rect(x - 0.12, z - 0.12, 0.24, 0.24) : rect(x - 0.4, z - 0.4, 0.8, 0.8), low: 0, high: kind === 'stop' ? 8.6 : 20 })),
    ...posts.map(({ x, z }) => ({ kind: 'post', outline: rect(x - 0.25, z - 0.25, 0.5, 0.5), low: 0, high: LAMP })),
    ...map.buildings.filter((b) => b.is === 'ruin' && b.kind !== 'roof').flatMap((b) => { const { pieces, stumps } = ruinOf(b.outline, b.id); return [...pieces.map((p) => ({ kind: 'wall', outline: p.outline, low: 0, high: p.high })), ...stumps.map(({ at: [x, z], r, high }) => ({ kind: 'furniture', outline: rect(x - r, z - r, 2 * r, 2 * r), low: 0, high: high + 0.5 }))] }),
    ...map.buildings.flatMap((b, i) => (b.is === 'ruin' && b.kind !== 'roof' ? [] : b.made ? solidsOf(b.made, b.outline, [map.east, map.south]).map((o) => ({ kind: 'wall', ...o, own: b.id })) : b.parts?.length ? b.parts.map((p) => ({ kind: 'wall', outline: p.outline, low: p.from ?? 0, high: p.high, own: b.id })) : [{ kind: 'wall', outline: b.outline, low: b.kind === 'roof' ? (b.trade === 'fuel' ? 14.4 : 8.5) : 0, high: Math.max(...built[i].wings.map((w) => w.ridge)), own: b.id }])),
    ...yards.fences.map(({ a, b, style }) => ({ kind: 'wall', outline: along(a, b, 0.15), low: 0, high: style === 'chain' ? 4 : 5.8 })),
    ...piecesSolids(walled, about),
    ...yards.things.map(({ kind, x, z }) => ({ kind: 'furniture', outline: kind === 'trampoline' ? rect(x - 4, z - 4, 8, 8) : rect(x - 1.5, z - 1.5, 3, 3), low: 0, high: kind === 'trampoline' ? 2.85 : 2.5 })),
    ...stalls.filter((s) => s.kind === 'carts').flatMap((s) => [-1, 1].map((k) => ({ kind: 'furniture', outline: rect((k * (s.w - 1)) / 2 - 0.15, -s.d / 2 + 1, 0.3, s.d - 2).map((p) => turned(s.x, s.z, s.turn, p)), low: 0, high: 3.2 }))),
    ...trees.map(([x, z]) => ({ kind: 'post', outline: rect(x - 0.6, z - 0.6, 1.2, 1.2), low: 0, high: 9 })),
  ]
  // some of the neighbors are at home
  const cars = built.flatMap((r, i): Car[] => {
    const roll = dice(map.buildings[i].id + 11)
    if (!r.garage || !r.drive || roll() > 0.4) return []
    const [x, z] = turned(r.garage.x, r.garage.z, r.garage.turn, [r.garage.w > 12 ? (roll() < 0.5 ? -4 : 4) : 0, 11 + roll() * 4])
    if (!inside(r.drive, x, z) || yard(x, z, 10) || !holds(x, z, 0.4)) return []
    return [parked(`car ${map.buildings[i].id}`, x, 0, z, r.garage.turn + (roll() < 0.8 ? 0 : 180), PARKED[Math.floor(roll() * PARKED.length)])]
  })
  // and some people are at the shops
  parks.forEach(({ stalls, near }, i) => {
    for (const o of taken(stalls, near, Math.ceil(24 / parks.length), e * 31 + s * 17 + i)) {
      if (!holds(o.x, o.z, 0.4)) continue
      const roll = dice(Math.abs(Math.round(o.x * 13 + o.z * 7 + e * 101 + s * 57)))
      const kind = PARKED[Math.floor(roll() * PARKED.length)]
      // along the street they stand one behind the other
      const turn = o.w > o.d ? 90 : (roll() < 0.75 ? 0 : 180) + (roll() - 0.5) * 4
      cars.push(parked(`lot ${e} ${s} ${i} ${Math.round(o.x)} ${Math.round(o.z)}`, o.x + (roll() - 0.5) * 0.6, 0, o.z + (roll() - 0.5) * 0.6, o.turn + turn, kind))
    }
  })
  // and a car dealer has as many as fit before the door
  for (const o of shown) cars.push(parked(`sale ${e} ${s} ${Math.round(o.x)} ${Math.round(o.z)}`, o.x, 0, o.z, o.turn, PARKED[Math.floor(dice(Math.abs(Math.round(o.x * 19 + o.z * 5 + e * 71 + s * 23)))() * PARKED.length)]))
  // no more on one tile than a laptop likes, and every dealer has a share of those
  const sells = map.buildings.filter((b, i) => b.trade === 'dealer' && built[i].shop && b.kind !== 'roof').length
  map.buildings.forEach((b, i) => {
    const f = built[i].shop
    if (b.trade !== 'dealer' || !f || b.kind === 'roof') return
    const near = stalls.filter((o) => o.kind === 'stall').map((o) => ({ o, far: Math.hypot(o.x - f.x, o.z - f.z) })).filter(({ far }) => far < f.w / 2 + 90).sort((p, q) => p.far - q.far)
    let many = Math.max(3, Math.min(12, Math.floor(40 / sells)))
    for (const { o } of near) {
      if (!many) break
      if (!holds(o.x, o.z, 0.4) || cars.some((c) => Math.hypot(c.x - o.x, c.z - o.z) < 6)) continue
      const roll = dice(Math.abs(Math.round(o.x * 19 + o.z * 5 + e * 71 + s * 23)))
      cars.push(parked(`sale ${e} ${s} ${Math.round(o.x)} ${Math.round(o.z)}`, o.x, 0, o.z, o.turn + (o.w > o.d ? 90 : 0), PARKED[Math.floor(roll() * PARKED.length)]))
      many--
    }
  })
  const fun = funOf(e * 7907 + s * 6101 + 17, { ...map, roads: level }, built, (x, z) => !yard(x, z, 30) && !served(x, z) && holds(x, z, 0.4) && !trees.some(([u, v]) => Math.hypot(u - x, v - z) < 3) && !posts.some((l) => Math.hypot(l.x - x, l.z - z) < 3))
  if (corner && HOME_PLAN.site.mailbox) {
    const [[x, z]] = at_([HOME_PLAN.site.mailbox])
    // it stands on one tile only
    const [u, v] = [(x * map.south[1] - z * map.south[0]) / (map.east[0] * map.south[1] - map.east[1] * map.south[0]), (z * map.east[0] - x * map.east[1]) / (map.east[0] * map.south[1] - map.east[1] * map.south[0])]
    if (u >= 0 && u < 1 && v >= 0 && v < 1) fun.props.push({ kind: 'mailbox', x, z, turn: 0, side: -1 })
  }
  const { drawn: bridges, decks } = drawBridges(map, (x, z) => map.areas.some((a) => a.kind === 'water' && inside(a.outline, x, z)), new T.Color(WORLD[theme].ink))
  // only where people live: out in the hills a cut through the rock is rock
  const houses = around(map.buildings, (b) => b.outline, 3)
  const held = land && !land.guess && map.buildings.length > 7 ? walls(land, level, (x, z) => !flightsAt(x, z).some((s) => edge0(s.line, x, z) < s.road.width / 2 + 3) && !yard(x, z, 6) && !wet(x, z) && !houses(x, z).some((b) => inside(b.outline, x, z) || edge(b.outline, x, z) < 3)) : []
  for (const { foot, crest, low, high, above } of held) for (let i = 0; i + 1 < foot.length; i++) {
    const [a, b, c, d] = [foot[i], foot[i + 1], crest[i + 1], crest[i]]
    const wide = Math.max(1, (Math.hypot(a[0] - d[0], a[1] - d[1]) + Math.hypot(b[0] - c[0], b[1] - c[1])) / 2)
    // one stands on top of it as on a bridge, whose banks are both up there
    const [p, q]: Point[] = [[(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2]]
    decks.push({ line: [p, q], over: { ends: [d, c], high: [0, 0], part: [0, 1], rise: 0, long: Math.hypot(q[0] - p[0], q[1] - p[1]) }, half: wide / 2 + 0.3, rails: [] })
    solids.push({ kind: 'wall', outline: along(a, b, 0.6), low: 0, high: Math.max(high[i], high[i + 1]) - Math.min(low[i], low[i + 1]) + (above ? 3.7 : 0.7) })
  }
  const blocks = new Map<string, Solid>()
  const at = (x: number, z: number) => {
    const key = `${Math.floor(x / BLOCK)} ${Math.floor(z / BLOCK)}`
    const s = blocks.get(key) ?? new Solid(true)
    blocks.set(key, s)
    return s
  }
  const [shares, shut] = [new Map<number, Share>(), new Map<number, Share>()]
  const hulls: Hull[] = []
  map.buildings.forEach((b, i) => {
    const s = at(...middle(b.outline))
    const [f, l] = s.ends
    sketch(s, b, built[i], paintsOn([map.east, map.south], b.outline, b.look), stands.get(b.id), [map.east, map.south])
    hulls.push(...hullsOf(b, built[i]))
    const block = [...blocks.values()].indexOf(s)
    shares.set(b.id, { block, faces: [f, s.ends[0]], lines: [l, s.ends[1]] })
    const door = entries.get(b.id)
    if (door) shut.set(b.id, { block, ...door })
  })
  for (const { kind, id, f, out } of bars) barTerrace(at(f.x, f.z), kind, f, out, seedOf(id))
  for (const { f, brand, out } of wares) {
    const s = at(f.x, f.z)
    s.stand([f.x, f.z])
    putOut(s, f, brand, out)
    s.stand(null)
  }
  for (const w of held) retaining(at, w)
  if (land) for (const { road, town, all } of climbing) {
    const open = (x: number, z: number) => waysAt(x, z).some((p) => p.road !== road && edge0(p.line, x, z) < p.road.width / 2 - 0.2)
    for (const s of all) decks.push(...drawClimb(at, land, s, { half: road.width / 2, town, look: map.buildings[0]?.look, rail: road.rail, slide: road.slide, open }))
  }
  for (const l of posts) lamp(at(l.x, l.z), l)
  for (const s of isles) island(at(s.x, s.z), s)
  for (const s of stalls) if (s.kind === 'carts') carts(at(s.x, s.z), s)
  for (const c of names) streetSign(at(...c.at), c)
  for (const a of arms) signal(at(...a.pole), a)
  for (const p of poles) pole(at(...p.at), p.brand, p.at, p.turn)
  for (const l of lists) list(at(...l.at), l)
  for (const { f, poles } of flagged) {
    const s = at(f.x, f.z)
    s.stand([f.x, f.z])
    const tops = poles.map(([x, z]): Corner => [x, FLAGS, z])
    for (const [x, z] of poles) s.prism(rect(x - 0.18, z - 0.18, 0.36, 0.36), -4, FLAGS + 0.3, new T.Color('#c7ccd1'))
    tops.forEach((p, i) => {
      const [x, z] = turned(f.x, f.z, f.turn, [(i / (tops.length - 1) - 0.5) * f.w * 0.96, 0.4])
      pennants(s, [x, f.h + 0.3, z], p)
      if (i) pennants(s, tops[i - 1], p)
    })
    s.stand(null)
  }
  const apron = corner && HOME_PLAN.site.apron ? at_(HOME_PLAN.site.apron) : null
  const ramps = built.flatMap((r) => (r.drive ? [r.drive] : []))
  const rampsAt = around(ramps, (q) => q)
  const homesAt = around(map.paved ?? [], (q) => q)
  const walks = around(pieces(map.roads.filter((r) => r.kind === 'walk')), (p) => p.line, (p) => p.road.width / 2 + 1)
  const ramp = (x: number, z: number) => (!!apron && inside(apron, x, z)) || homesAt(x, z).some((q) => inside(q, x, z)) || rampsAt(x, z).some((q) => Math.abs(q[0][0] - x) < 170 && inside(q, x, z)) || drivesAt(x, z).some((l) => edge0(l, x, z) < 6.5) || inways.some((l) => edge0(l, x, z) < 11) || walks(x, z).some(({ road, line }) => edge0(line, x, z) < road.width / 2)
  for (const c of curbs(level.map(cut), ways.filter((r) => !r.over).map(cut), ramp)) if (!floors.some((q) => inside(q, ...c.a) && inside(q, ...c.b))) curb(at(...c.a), c)
  // no crown grows through a house, and next to one it gives way
  const bulky = around(built.filter((_, i) => map.buildings[i].kind !== 'roof').flatMap((r) => bulksOf(r, OVER)), (b) => b.outline, 20)
  trees.forEach(([x, z, wide, high], i) => tree(at(x, z), x, z, wide, high, i < FULL ? 1 : 0, aside(bulky(x, z))))
  for (const f of yards.fences) fence(at(...f.a), f)
  drawPieces(at, walled, about, theme)
  drawRows(at, map, ways, open, theme)
  for (const t of yards.things) thing(at(t.x, t.z), t)
  for (const [x, z, wide, high] of yards.bushes) shrub(at(x, z), x, z, wide, high, aside(bulky(x, z)))
  const made = [...blocks.values()].map((b) => b.arrays())
  const before = map.lots.flatMap((l): Drawn['before'] => {
    if (!l.before?.length) return []
    const s = new Solid(true)
    for (const b of l.before) sketch(s, b, rough(b, ways, sorted), paintsOn([map.east, map.south], b.outline, b.look), undefined, [map.east, map.south])
    return [{ id: l.id, block: made.push(s.arrays()) - 1 }]
  })
  /** Where they are once every corner is in there once. */
  const handed = (all: Map<number, Share>) => new Map([...all].map(([id, q]): [number, Share] => { const at = [...blocks.values()][q.block].begins; return [id, { ...q, faces: [at(q.faces[0]), at(q.faces[1])] }] }))
  return {
    flat: Object.fromEntries(Object.entries(flat).map(([k, v]) => [k, facingUp(v, lattice)])) as Drawn['flat'],
    blocks: made,
    shares: handed(shares),
    shut: handed(shut),
    before,
    solids,
    cars,
    fun,
    bridges,
    decks,
    crossings: halts, tones: which,
    grade: done,
    hulls,
  }
}
