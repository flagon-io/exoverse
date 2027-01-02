/** What a piece of map says about a neighborhood, in the feet of its own tile. */
import { ShapeUtils, Vector2 } from 'three'
import { inside } from '../home/house'
import { type Over, spans, type Way } from './bridges'
import { circleAt, type Ends, into } from './circles'
import { dice } from '../base/dice'
import { ANCHORS, BRANDS, FILLERS, HOMELY, isBar, type Trade, tradeOf } from './brands'
import type { Point } from '../home/plan'
import type { Modeled } from './modeled'
import { manyOf } from './names'
import { type Look, lookAt } from './regions'
import { type Barrier, barrierOf, type Cover, coverOf, feetOf, GATE, type Gate, HOMELY as LIVED, isWall, type Looks, looksOf, shapeOf, type Sure, type Thing, thingOf, usesOf, type What, whatOf } from './what'
import { signsOf, spotOf, tradeAt } from './whose'
import type { WorldTile } from '../base/answers'

export type Building = { /** Where the pumps of its gas station are: that is where its door is. */ pumps?: Point; id: number; outline: Point[]; kind: 'house' | 'shed' | 'roof' | 'hall'; levels?: number; /** Where the street of its address runs past it. */ front?: Point; /** Where its driveway ends, if the map has it. */ drive?: Point; /** What is sold there. */ trade?: Trade; /** What it says over the door: see whose.ts. */ sign?: number; /** The number of the Bureau under it, for a gas station. Only the server knows it. */ bureau?: string; /** How people build around there. */ look?: Look; /** It shares a corner with another one. */ joined?: true; /** It is one of several shops in a building. */ row?: Row; /** What it really is, and how sure that is: see what.ts. */ is?: What; sure?: Sure; /** Courtyards. */ holes?: Point[][]; /** What stands there, where the outline is only the ground all of it covers. */ parts?: Part[]; /** The real one, from its file: see modeled.ts. */ made?: Modeled } & Looks
/** The whole row of shops that one is part of: the ends of the line through the middle of it, and how deep it is. */
export type Row = { from: Point; to: Point; deep: number }
/** A piece of a building with a height of its own. */
export type Part = Looks & { outline: Point[]; holes?: Point[][]; high: number }
export type Road = { line: Point[]; width: number; kind: 'street' | 'main' | 'lane' | 'walk'; /** On a bridge. */ over?: Over; /** Gravel or bare earth. */ soft?: true; /** What it is called. */ name?: string; /** For cars only one way: 1 along its line, -1 against it. */ one?: 1 | -1; /** The circle at the end of a street, where cars turn around. */ round?: true; /** Between the stalls of a parking lot. */ aisle?: true; steps?: true; /** How long each of them is, where the map has counted. */ tread?: number; /** Whether they have a handrail: 1 if the map says so, -1 if it says no. */ rail?: 1 | -1; /** A ramp beside them. */ slide?: true; /** For bicycles or wheelchairs: never stairs, however steep it is. */ rolls?: true }
/** What runs in a bed of its own: a canal, a river, a ditch. width: of the water. dry: only after rain. */
export type Channel = { line: Point[]; width: number; dry?: true }
export type Area = { kind: 'water' | 'pool' | 'court' | 'sand' | 'parking' | Cover; outline: Point[] }
export type Rail = { line: Point[]; kind: 'rail' | 'tram' }
export type MapTile = { buildings: Building[]; roads: Road[]; areas: Area[]; /** The water of these is among the areas too, piece by piece. */ channels: Channel[]; trees: Point[]; /** The driveways the map has, from the street to a house. */ drives?: Point[][]; /** Streets of the tiles around it that come close: nothing is drawn of them here, but whatever stands at the edge has to know. */ beside?: Road[]; /** Walls, fences and hedges, cut off at the edge of the tile, and the ways through them. */ barriers?: Barrier[]; gates?: Gate[]; rails?: Rail[]; things?: Thing[] }
/** Where the home's own tile has its corner on the home's plan, and how far it is to the next tile, to the east and to the south. */
export type Grid = { corner: Point; east: Point; south: Point }

/** An element of OpenStreetMap, as Overpass gives it with `out geom`. */
export type Element = { type: string; id: number; lat?: number; lon?: number; tags?: Record<string, string>; geometry?: { lat: number; lon: number }[]; members?: { role: string; geometry?: { lat: number; lon: number }[] }[] }

export const area = (q: Point[]) => q.reduce((sum, [x, z], i) => sum + x * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * z, 0) / 2
export function middle(q: Point[]): Point {
  const a = area(q) * 6 || 1
  let [mx, mz] = [0, 0]
  q.forEach(([x, z], i) => {
    const [u, v] = q[(i + 1) % q.length]
    const k = x * v - u * z
    mx += (x + u) * k
    mz += (z + v) * k
  })
  return [mx / a, mz / a]
}
const WIDTHS: Record<string, [number, Road['kind']]> = { motorway: [60, 'main'], trunk: [56, 'main'], primary: [52, 'main'], secondary: [46, 'main'], tertiary: [38, 'main'], residential: [30, 'street'], unclassified: [30, 'street'], living_street: [24, 'street'], service: [14, 'lane'], track: [10, 'lane'], footway: [5, 'walk'], path: [5, 'walk'], cycleway: [8, 'walk'], pedestrian: [10, 'walk'], steps: [6, 'walk'], bridleway: [6, 'walk'], motorway_link: [24, 'main'], trunk_link: [24, 'main'], primary_link: [22, 'main'], secondary_link: [20, 'main'], tertiary_link: [20, 'main'] }
const RURAL = 24
const RAILS: Record<string, Rail['kind']> = { rail: 'rail', narrow_gauge: 'rail', light_rail: 'rail', funicular: 'rail', tram: 'tram' }

const RUNS: Record<string, number> = { river: 44, canal: 20, stream: 8, ditch: 5, drain: 5 }
const SOFT = /^(unpaved|gravel|fine_gravel|compacted|dirt|earth|ground|grass|sand|pebblestone|woodchips|mud|rock)/
/** Beside a street, in feet: the gutter and the curb, the grass behind them, and half a sidewalk. */
export const EDGE = 1.6
const VERGE = 5
const WALK = 2.5
const ALONG = 75 // feet from the middle of the water, for a way that goes with it

/** The water along a line, a piece for each stretch, which meet at the corners without a gap. */
export function ribbon(line: Point[], half: number): Point[][] {
  const way = line.slice(1).map(([x, z], i): Point => { const l = Math.hypot(x - line[i][0], z - line[i][1]) || 1; return [(x - line[i][0]) / l, (z - line[i][1]) / l] })
  const out = line.map((_, i): Point => {
    const [[a, b], [c, d]] = [way[Math.max(0, i - 1)], way[Math.min(way.length - 1, i)]]
    const [x, z, l] = [a + c, b + d, Math.hypot(a + c, b + d)]
    if (l < 0.8) return [-d * half, c * half] // it all but turns around
    return [(-z / l) * half * (2 / l), (x / l) * half * (2 / l)]
  })
  return line.slice(1).map((p, i) => {
    const o = line[i]
    const q: Point[] = [[o[0] + out[i][0], o[1] + out[i][1]], [p[0] + out[i + 1][0], p[1] + out[i + 1][1]], [p[0] - out[i + 1][0], p[1] - out[i + 1][1]], [o[0] - out[i][0], o[1] - out[i][1]]]
    return area(q) < 0 ? q.reverse() : q
  })
}

/** How wide a big road is, by its lanes if the map has them. */
function wide(t: Record<string, string>): number {
  const [usual, kind] = WIDTHS[t.highway]
  const own = parseFloat(t.width ?? '') * 3.28084
  if (t.highway === 'steps' && own >= 3 && own <= 60) return own
  const lanes = +t.lanes
  if (kind !== 'main' || !(lanes > 0 && lanes < 13)) return usual
  const by = lanes * 11.5 + (t.oneway === 'yes' ? 7 : 10)
  return Math.abs(by - usual) > 4 ? by : usual
}
/** What stairs.ts has to know of a walkway to say whether it is a flight of stairs. all: the whole of it, as the map has it. */
function climb(t: Record<string, string>, all: Point[]): Pick<Road, 'tread' | 'rail' | 'slide' | 'rolls'> {
  const yes = /^(yes|designated)$/
  if (t.highway !== 'steps') return t.highway === 'cycleway' || WIDTHS[t.highway][1] === 'lane' || yes.test(t.wheelchair ?? '') || yes.test(t.bicycle ?? '') ? { rolls: true } : {}
  const long = all.slice(1).reduce((n, [x, z], i) => n + Math.hypot(x - all[i][0], z - all[i][1]), 0)
  const tread = Math.round((long / +t.step_count) * 100) / 100
  const rail = t.handrail === 'no' ? -1 : t.handrail || ['left', 'right', 'center'].some((k) => t[`handrail:${k}`] === 'yes') ? 1 : 0
  const slide = ['ramp', 'ramp:stroller', 'ramp:bicycle', 'ramp:wheelchair'].some((k) => t[k] === 'yes')
  return { ...(+t.step_count >= 2 && long > 0 && { tread }), ...(rail && { rail }), ...(slide && { slide }) }
}
/** Whether cars may only go one way along a street, and which. */
const oneWay = (t: Record<string, string>): 1 | -1 | undefined =>
  /^(-1|reverse)$/.test(t.oneway ?? '') ? -1 : /^(yes|true|1)$/.test(t.oneway ?? '') || (!t.oneway && (/^(roundabout|circular)$/.test(t.junction ?? '') || t.highway === 'motorway')) ? 1 : undefined
const nearestOn = (line: Point[], [x, z]: Point): { at: Point; far: number } =>
  line.slice(1).reduce((best: { at: Point; far: number }, [bx, bz], i) => {
    const [ax, az] = line[i]
    const [ex, ez] = [bx - ax, bz - az]
    const k = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)))
    const at: Point = [ax + ex * k, az + ez * k]
    const far = Math.hypot(at[0] - x, at[1] - z)
    return far < best.far ? { at, far } : best
  }, { at: line[0], far: Infinity })
const around = (q: Point[]) => [...q, q[0]]
const nameOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

/** Joins pieces of an outline end to end. What doesn't close is left out. */
export function rings<P extends { lat: number; lon: number }>(pieces: P[][]): P[][] {
  const same = (a: P, b: P) => a.lat === b.lat && a.lon === b.lon
  const left = pieces.filter((p) => p.length > 1).map((p) => [...p])
  const out: P[][] = []
  while (left.length) {
    const ring = left.pop()!
    for (let found = true; found && !same(ring[0], ring.at(-1)!); ) {
      const i = left.findIndex((p) => same(p[0], ring.at(-1)!) || same(p.at(-1)!, ring.at(-1)!))
      found = i >= 0
      if (!found) continue
      const [p] = left.splice(i, 1)
      ring.push(...(same(p[0], ring.at(-1)!) ? p : p.reverse()).slice(1))
    }
    if (ring.length > 3 && same(ring[0], ring.at(-1)!)) out.push(ring)
  }
  return out
}
/** The part of an outline inside a convex one that runs clockwise on the plan. */
export function clip(q: Point[], to: Point[]): Point[] {
  let out = q
  to.forEach(([ax, az], i) => {
    const [bx, bz] = to[(i + 1) % to.length]
    const side = ([x, z]: Point) => (bx - ax) * (z - az) - (bz - az) * (x - ax)
    const from = out
    out = []
    from.forEach((p, k) => {
      const n = from[(k + 1) % from.length]
      const [s, t] = [side(p), side(n)]
      if (s >= 0) out.push(p)
      if (s >= 0 !== t >= 0) out.push([p[0] + ((n[0] - p[0]) * s) / (s - t), p[1] + ((n[1] - p[1]) * s) / (s - t)])
    })
  })
  return out
}

/** The parts of a line inside a convex outline that runs clockwise on the plan. */
export function cutLine(line: Point[], to: Point[]): Point[][] {
  const out: Point[][] = []
  let run: Point[] = []
  for (let i = 1; i < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i - 1], line[i]]
    let [lo, hi] = [0, 1]
    to.forEach(([px, pz], k) => {
      const [qx, qz] = to[(k + 1) % to.length]
      const [s, t] = [(qx - px) * (az - pz) - (qz - pz) * (ax - px), (qx - px) * (bz - pz) - (qz - pz) * (bx - px)]
      if (s < 0 && t < 0) hi = -1
      else if (s < 0) lo = Math.max(lo, s / (s - t))
      else if (t < 0) hi = Math.min(hi, s / (s - t))
    })
    if (lo >= hi) { if (run.length) out.push(run); run = []; continue }
    if (!run.length || lo > 0) { if (run.length) out.push(run); run = [[ax + (bx - ax) * lo, az + (bz - az) * lo]] }
    run.push([ax + (bx - ax) * hi, az + (bz - az) * hi])
    if (hi < 1) { out.push(run); run = [] }
  }
  if (run.length) out.push(run)
  return out
}

/** An outline with holes in it as triangles. A shore is cut up before it is cut off at the edge of a tile: the other way around it would run along that edge again and again, and end up on dry land. */
export function cutUp(outline: Point[], holes: Point[][]): Point[][] {
  if (outline.length < 3) return []
  const at = (q: Point[]) => q.map(([x, z]) => new Vector2(x, z))
  const all = [outline, ...holes].flat()
  return ShapeUtils.triangulateShape(at(outline), holes.map(at)).map((t) => {
    const q = t.map((i) => all[i])
    return area(q) < 0 ? q.reverse() : q
  })
}

type Tenant = { trade: Trade; p: Point; /** What it says over the door: see whose.ts. */ sign?: number }
type Signs = ReturnType<typeof signsOf>
/** What is everybody's, or too small: nobody has a shop in one of those. */
const NO_SHOP = /^(house|detached|semidetached_house|terrace|garages?|shed|roof|carport|barn|church|chapel|cathedral|mosque|temple|synagogue|school|kindergarten|college|university|hospital|civic|public|government|train_station|stadium)$/
/** Homes with room for a shop under them. */
const FLATS = /^(apartments|residential)$/
/** Where not even a bar would be. Under apartments there often is one. */
const NO_BAR = /^(garages?|shed|roof|carport|barn|church|chapel|cathedral|mosque|temple|synagogue|school|kindergarten|college|university|hospital|government|stadium)$/
/** How far, in feet, the point of a shop may be off the wall of the building it is in: people draw it at the door, or on the pavement. */
const OFF = 30
/** How much ground a building of flats covers at least: what is smaller and only called residential is somebody's house. */
const FLATS_FROM = 2600
/**
 * Whether a building may have a shop of some trade in it. What people do at home is no shop where a building is likely to be one: a small
 * one without a kind, and in America also one with flats. Except where they are all in a row over the shops.
 */
function holds(b: string, size: number, look: string): (trade: Trade) => boolean {
  const shop = !NO_SHOP.test(b) && (b !== 'residential' || size >= FLATS_FROM)
  const quiet = (look === 'american' && FLATS.test(b)) || ((look === '' || look === 'american') && b === 'yes' && size < 4500)
  return (trade) => isBar(trade) || (shop && (!quiet || !HOMELY.includes(trade)))
}
const outerOf = (e: Element) => (e.geometry ? [e.geometry] : rings((e.members ?? []).flatMap((m) => (m.role === 'outer' && m.geometry ? [m.geometry] : []))))
/** Shops that are only a point on the map, somewhere in a building that says nothing about itself: it is theirs. Several of them share it. By the number of a building, which is that of an outline of something on the map. */
function tenants(elements: Element[], at: (p: { lat: number; lon: number }) => Point, sold: ReturnType<typeof stations>, signs: Signs) {
  const out = new Map<number, Tenant[]>()
  const add = (id: number, s: Tenant) => { const own = out.get(id); if (own) own.push(s); else out.set(id, [s]) }
  // far: how far off the closest wall is so far, of those that may have it. id: whose that is. in: it is in some building
  const shops = elements.flatMap((e) => { const trade = e.type === 'node' && e.lat !== undefined ? tradeAt(e) : null; return trade && BRANDS[trade] ? [{ s: { trade, p: at(e as { lat: number; lon: number }), sign: signs.get(e) } as Tenant, far: OFF, id: 0, in: false }] : [] })
  if (!shops.length) return out
  for (const e of elements) {
    const t = e.tags
    if (!t?.building || e.type === 'node') continue
    const taken = !!t.amenity || sold.has(e.id) || !!tradeOf(t) || NO_BAR.test(t.building)
    for (const [k, g] of outerOf(e).entries()) {
      if (g.length < 4) continue
      const q = g.map(at)
      const [xs, zs] = [q.map((p) => p[0]), q.map((p) => p[1])]
      const [x0, z0, x1, z1] = [Math.min(...xs) - OFF, Math.min(...zs) - OFF, Math.max(...xs) + OFF, Math.max(...zs) + OFF]
      const may = holds(t.building, Math.abs(area(q)), lookAt(g[0].lat, g[0].lon))
      const id = e.id * 8 + k
      for (const o of shops) {
        const [x, z] = o.s.p
        if (x < x0 || x > x1 || z < z0 || z > z1) continue
        if (inside(q, x, z)) {
          o.in = true
          if (!taken && may(o.s.trade)) add(id, o.s)
        } else if (!o.in && !taken && may(o.s.trade)) {
          const { far } = nearestOn(q, o.s.p)
          if (far < o.far) Object.assign(o, { far, id })
        }
      }
    }
  }
  for (const o of shops) if (!o.in && o.id) add(o.id, o.s)
  return out
}
/** Whether it can be a row of shops at all. A tower with a bank and a café at its foot is one building. */
const isRow = (high = 0, levels?: string) => high <= 45 && !(parseInt(levels ?? '') > 3)
/** Whether it may be a strip mall, which has more shops in it than the map knows: low, and built for shops or for nobody knows what. */
const isStrip = (building: string, look: string, levels?: string) => (look === '' || look === 'american') && /^(yes|retail|commercial|shop)$/.test(building) && !(parseInt(levels ?? '') > 1)
/** How wide a shop in a strip mall is at most, by what it sells, and the narrowest one that is there for nobody's sake. In feet. */
const [UNIT, ANCHOR, GAP, LONGEST] = [50, 140, 18, 480]
type Unit = { outline: Point[]; trade: Trade; sign?: number; row?: Row }
/**
 * A row of shops: a building cut up along its longest side, halfway between one shop and the next. At most eight, as that is how many
 * numbers a building has. In a strip mall none is wider than such a shop is, and what is left over is for lease, or some other shop.
 */
function units(q: Point[], shops: Tenant[], id: number, strip: boolean): Unit[] {
  let [dx, dz, long] = [1, 0, 0]
  q.forEach(([x, z], i) => { const [u, v] = q[(i + 1) % q.length]; const l = Math.hypot(u - x, v - z); if (l > long + 0.05) [dx, dz, long] = [(u - x) / l, (v - z) / l, l] })
  const along_ = ([x, z]: Point) => x * dx + z * dz
  const across = ([x, z]: Point) => z * dx - x * dz
  const [us, vs] = [q.map(along_), q.map(across)]
  const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs) - 9, Math.max(...vs) + 9]
  const [wide, deep] = [u1 - u0, v1 - v0 - 18]
  const least = Math.max(24, wide / 8.01)
  const row: { u: number; trade: Trade; sign?: number }[] = []
  for (const s of shops.map(({ p, trade, sign }) => ({ u: along_(p), trade, sign })).sort((a, b) => a.u - b.u)) if (!row.length || s.u - row.at(-1)!.u >= least) row.push(s)
  const most = (t: Trade) => (ANCHORS.includes(t) ? ANCHOR : UNIT)
  strip &&= wide <= LONGEST
  // one shop alone is only part of a building that is long and shallow
  if (row.length < 2 && !(strip && wide >= 110 && wide >= deep * 2 && wide > most(shops[0].trade) * 1.8)) return [{ outline: q, trade: shops[0].trade, sign: shops[0].sign }]
  const spans = row.map(({ u, trade, sign }, i) => {
    const [lo, hi] = [i ? (row[i - 1].u + u) / 2 : u0, i + 1 < row.length ? (u + row[i + 1].u) / 2 : u1]
    const w = strip ? Math.min(hi - lo, most(trade)) : hi - lo
    const a = Math.max(lo, Math.min(hi - w, u - w / 2))
    return { a, b: a + w, trade, sign }
  })
  const all: typeof spans = []
  const roll = dice(id)
  const used = new Set(row.map((s) => s.trade))
  const gaps = Array.from({ length: spans.length + 1 }, (_, i) => (spans[i]?.a ?? u1) - (spans[i - 1]?.b ?? u0))
  let [room, left] = [8 - spans.length, gaps.filter((g) => g >= GAP).length]
  gaps.forEach((g, i) => {
    const [before, after] = [spans[i - 1], spans[i]]
    const from = before?.b ?? u0
    const n = g < GAP ? 0 : Math.min(Math.ceil(g / 60), Math.max(1, room - left + 1), room)
    if (g >= GAP) left--
    room -= n
    for (let k = 0; k < n; k++) {
      let trade: Trade = 'vacant'
      let sign = 0
      const [free, which, name] = [roll(), roll(), roll()]
      if (free >= 0.35 || all.at(-1)?.trade === 'vacant') {
        let at = Math.floor(which * FILLERS.length)
        while (used.has(FILLERS[at])) at = (at + 1) % FILLERS.length
        trade = FILLERS[at]
        used.add(trade)
        sign = 1 + Math.floor(name * manyOf(trade))
      }
      all.push({ a: from + (g * k) / n, b: from + (g * (k + 1)) / n, trade, sign })
    }
    if (!n) {
      // too narrow for anybody: the ones beside it have it
      const mid = !before ? u0 : !after ? u1 : from + g / 2
      if (before) before.b = mid
      if (after) after.a = mid
    }
    if (after) all.push(after)
  })
  const at = (a: number, b: number): Point => [dx * a - dz * b, dz * a + dx * b]
  const tenths = (p: Point) => p.map((v) => Math.round(v * 10) / 10) as Point
  const out = all.flatMap(({ a, b, trade, sign }, i): Unit[] => {
    const [lo, hi] = [i ? a : a - 9, i + 1 < all.length ? b : b + 9]
    const cut = clip(q, [at(lo, v0), at(hi, v0), at(hi, v1), at(lo, v1)]).map(tenths)
    return cut.length > 2 && area(cut) > 300 ? [{ outline: cut, trade, sign }] : []
  })
  if (out.length > 1) for (const u of out) u.row = { from: tenths(at(u0, (v0 + v1) / 2)), to: tenths(at(u1, (v0 + v1) / 2)), deep: Math.round(deep * 10) / 10 }
  return out
}
/**
 * The gas stations, by the number of whatever is part of one. The map often has no more than a roof there, and says nothing about it:
 * a large one that stands free beside a big road, with a small building across from it, is over pumps.
 */
function stations(elements: Element[], at: (p: { lat: number; lon: number }) => Point, signs: Signs): Map<number, { trade: Trade; pumps?: Point; sign: number }> {
  const out: ReturnType<typeof stations> = new Map()
  const roofs = elements.filter((e) => e.tags?.building === 'roof' && e.geometry && e.geometry.length > 3 && (e.tags.amenity === 'fuel' || !(e.tags.amenity || e.tags.shop || e.tags.leisure || e.tags.shelter_type)))
  if (!roofs.length) return out
  const near = (line: Point[], p: Point, by: number) => Math.abs(line[0][0] - p[0]) < 1500 && Math.abs(line[0][1] - p[1]) < 1500 && nearestOn(line, p).far < by
  const big = elements.filter((e) => e.geometry && WIDTHS[e.tags?.highway ?? '']?.[1] === 'main').map((e) => e.geometry!.map(at))
  const pumps = elements.flatMap((e) => { const spot = signs.has(e) && tradeOf(e.tags) === 'fuel' && spotOf(e); return spot ? [{ p: at(spot), sign: signs.get(e)! }] : [] })
  const all = elements.filter((e) => e.tags?.building && e.tags.building !== 'roof' && e.geometry && e.geometry.length > 3).map((e) => ({ e, q: e.geometry!.map(at) }))
  for (const r of roofs) {
    const q = r.geometry!.map(at)
    const m = middle(q.slice(0, -1))
    const known = r.tags!.amenity === 'fuel'
    const size = Math.abs(area(q))
    if (!known && (size < 1200 || size > 6500 || !big.some((l) => near(l, m, 240)))) continue
    const next = all.filter(({ q: o }) => near(o, m, 170)).map(({ e, q: o }) => ({ e, size: Math.abs(area(o)), far: nearestOn(o, m).far })).sort((a, b) => a.far - b.far)
    const store = next.find((o) => o.size > 700 && o.size < 9000 && (/^(fuel|corner)$/.test(tradeOf(o.e.tags) ?? '') || (!tradeOf(o.e.tags) && !o.e.tags!.amenity && !/^(house|detached|terrace|apartments|residential|garages?|shed)$/.test(o.e.tags!.building))))
    // what hangs on a building keeps the rain off its door
    if (!known && (!store || next[0].far < 35)) continue
    // all of it is one shop: that of whoever sells gas around here
    const { sign } = pumps.reduce((best, { p, sign }) => { const far = Math.hypot(p[0] - m[0], p[1] - m[1]); return far < best.far ? { sign, far } : best }, { sign: -1, far: 200 })
    out.set(r.id, { trade: 'fuel', sign })
    if (store) out.set(store.e.id, { trade: 'fuel', pumps: m, sign })
  }
  return out
}

/** Reads the map. whole: the outline of the tile, which lakes and rivers are cut to. here: whether a point belongs to this tile, since what crosses an edge is in both. */
export function readTile(elements: Element[], place: (p: { lat: number; lon: number }) => Point, here: (p: Point) => boolean, whole?: Point[]): MapTile {
  const out: MapTile = { buildings: [], roads: [], areas: [], channels: [], trees: [] }
  const round = (p: { lat: number; lon: number }) => place(p).map((v) => Math.round(v * 10) / 10) as Point
  const ring = (g: { lat: number; lon: number }[]) => {
    const q = g.map(round)
    if (q.length > 1 && q[0][0] === q.at(-1)![0] && q[0][1] === q.at(-1)![1]) q.pop()
    return area(q) < 0 ? q.reverse() : q
  }
  const bridges = elements.filter((e) => e.geometry && e.geometry.length > 1 && WIDTHS[e.tags?.highway ?? ''] && !/^(no|abandoned|)$/.test(e.tags?.bridge ?? ''))
  const over = new Map(spans(bridges.map(({ geometry, tags }): Way => {
    const name = (p: { lat: number; lon: number }) => `${p.lat} ${p.lon}`
    return { a: name(geometry![0]), b: name(geometry!.at(-1)!), line: geometry!.map(round), cut: tags!.cut ? [tags!.cut !== 'end', tags!.cut !== 'start'] : undefined }
  })).map((o, i) => [bridges[i], o]))
  /** Piece by piece, so that what is long is shared out over the tiles it crosses. */
  const shared = (g: Point[], keep: (line: Point[], from: number) => void) => {
    let from = -1
    for (let i = 0; i < g.length; i++) {
      const mine = i + 1 < g.length && here([(g[i][0] + g[i + 1][0]) / 2, (g[i][1] + g[i + 1][1]) / 2])
      if (mine && from < 0) from = i
      if (mine || from < 0) continue
      keep(g.slice(from, i + 1), from)
      from = -1
    }
  }
  // water that runs in a pipe under a street still tells which way goes with it
  const runs = elements.filter((e) => RUNS[e.tags?.waterway ?? ''] && e.geometry && e.geometry.length > 1).map((e) => ({ t: e.tags!, line: e.geometry!.map(round) }))
  for (const { t, line } of runs) {
    if (t.tunnel && t.tunnel !== 'no') continue
    const width = parseFloat(t.width) > 0 ? Math.max(3, Math.min(400, parseFloat(t.width) * (/'|ft/.test(t.width) ? 1 : 3.28))) : RUNS[t.waterway]
    const dry = /^(yes|1|dry)$/.test(t.intermittent ?? t.seasonal ?? '') && t.waterway !== 'canal'
    shared(line, (part) => {
      out.channels.push({ line: part, width, ...(dry && { dry }) })
      for (const outline of ribbon(part, width / 2)) if (area(outline) > 0.5) out.areas.push({ kind: dry ? 'sand' : 'water', outline })
    })
  }
  /** A track on the bank of a canal: closed to cars, and where everybody goes for a walk. */
  const towpath = (g: Point[]) => {
    const marks = g.slice(1).flatMap(([x, z], i) => { const n = Math.max(1, Math.ceil(Math.hypot(x - g[i][0], z - g[i][1]) / 60)); return Array.from({ length: n }, (_, k): Point => [g[i][0] + ((x - g[i][0]) * (k + 0.5)) / n, g[i][1] + ((z - g[i][1]) * (k + 0.5)) / n]) }).filter(here)
    return marks.filter((p) => runs.some((r) => nearestOn(r.line, p).far < ALONG + (parseFloat(r.t.width) || 0) * 1.64)).length > Math.max(0, marks.length * 0.6 - 0.01)
  }
  const walks = elements.filter((e) => e.geometry && e.geometry.length > 1 && WIDTHS[e.tags?.highway ?? '']?.[1] === 'walk' && !/^(crossing|no)$/.test(e.tags?.footway ?? '')).map((e) => e.geometry!.map(round))
  /** Out in the country a road is as wide as its two lanes, and has no room for a third. Whoever asks for streets alone doesn't know what stands beside them. */
  const country = elements.some((e) => !e.tags?.highway) && elements.filter((e) => e.tags?.building).length < 8
  /** How wide a street is, by the sidewalks along it: the map knows where those are, and hardly ever the width. */
  const between = (g: Point[], usual: number, kind: Road['kind']) => {
    if (kind !== 'street' && kind !== 'main') return usual
    const most = usual / 2 + 24
    const seen: number[] = []
    let count = 0
    g.slice(1).forEach(([x, z], i) => {
      const [a, b] = g[i]
      const l = Math.hypot(x - a, z - b)
      const [dx, dz] = [(x - a) / (l || 1), (z - b) / (l || 1)]
      for (let u = 25; u < l; u += 50) {
        const p: Point = [a + dx * u, b + dz * u]
        if (!here(p)) continue
        count++
        let best = Infinity
        for (const w of walks) for (let k = 1; k < w.length; k++) {
          const [[c, d], [e, f]] = [w[k - 1], w[k]]
          const long = Math.hypot(e - c, f - d)
          // only what runs beside it, and is level with this spot
          if (long < 1 || Math.abs(((e - c) * dx + (f - d) * dz) / long) < 0.95) continue
          const at = ((p[0] - c) * (e - c) + (p[1] - d) * (f - d)) / long
          if (at < 0 || at > long) continue
          const far = Math.abs((p[0] - c) * (f - d) - (p[1] - d) * (e - c)) / long
          if (far > usual / 2 - 4 && far < best) best = far
        }
        if (best < most) seen.push(best)
      }
    })
    if (!seen.length || seen.length < count * 0.4) return usual
    const far = seen.sort((p, q) => p - q)[Math.floor(seen.length / 2)]
    return Math.max(Math.min(Math.round(usual * 0.72), 22), Math.min(Math.round(usual * 1.3), Math.round(far - EDGE - VERGE - WALK) * 2))
  }
  let stops: Ends | null = null
  const endsOf = (): Ends => {
    const at = elements.find((e) => e.geometry?.length)?.geometry![0]
    const out: Ends = { streets: [], walks: [], houses: [], even: !!at && lookAt(at.lat, at.lon) === 'american' }
    for (const { tags: t = {}, geometry } of elements) {
      if (!geometry) continue
      const g = geometry.map(round)
      if (t.building) { if (g.length > 3 && Math.abs(area(g)) >= 420) out.houses.push([...g, g[0]]); continue }
      if (!WIDTHS[t.highway] || t.service === 'driveway' || /^(crossing|no)$/.test(t.footway ?? '')) continue
      for (let k = 1; k < g.length; k++) out[WIDTHS[t.highway][1] === 'walk' ? 'walks' : 'streets'].push([g[k - 1], g[k]])
    }
    return out
  }
  const homes: { b: Building; street?: string }[] = []
  const signs = signsOf(elements, place)
  const sold = stations(elements, round, signs)
  const rented = tenants(elements, round, sold, signs)
  const around_ = groundOf(elements, ring)
  const pieces = partsOf(elements)
  const tenth = (q: Point[]) => q.map((p) => p.map((v) => Math.round(v * 10) / 10) as Point)
  const inners = (e: Element) => rings((e.members ?? []).flatMap((m) => (m.role === 'inner' && m.geometry ? [m.geometry] : []))).map(ring).filter((q) => q.length > 2)
  const [barriers, gates, rails, things]: [Barrier[], Gate[], Rail[], Thing[]] = [[], [], [], []]
  const private_: Point[][] = [] // driveways, which nobody passes through
  for (const e of elements) {
    const t = e.tags ?? {}
    if (e.type === 'node') {
      if (t.natural === 'tree' && here(round(e as { lat: number; lon: number }))) out.trees.push(round(e as { lat: number; lon: number }))
      const kind = thingOf(t)
      if ((kind || GATE.test(t.barrier ?? '')) && here(round(e as { lat: number; lon: number }))) {
        const at = round(e as { lat: number; lon: number })
        if (kind) things.push({ kind, at })
        else if (t.barrier !== 'stile') gates.push({ at, ...(/^(entrance|sally_port)$/.test(t.barrier) && { open: true }) })
      }
      continue
    }
    if (t['building:part'] && !t.building) continue
    const outer = outerOf(e)
    if (!t.building && whole) {
      const lines = e.geometry ? [e.geometry] : (e.members ?? []).flatMap((m) => (m.role !== 'inner' && m.geometry ? [m.geometry] : []))
      const fenced = barrierOf(t)
      if (fenced) for (const g of lines) {
        const line = g.map(round)
        const closed = line.length > 3 && line[0][0] === line.at(-1)![0] && line[0][1] === line.at(-1)![1]
        const s = closed && shapeOf(ring(g))
        // drawn as thick as it is
        if (s && s.thick < 14 && s.around > s.thick * 14 && fenced.kind !== 'fence' && fenced.kind !== 'rail') {
          const outline = ring(g)
          if (here(middle(outline))) barriers.push({ ...fenced, wide: Math.round(s.thick * 10) / 10, outline })
        } else for (const part of cutLine(line, whole)) barriers.push({ ...fenced, line: tenth(part) })
      }
      if (t.natural === 'tree_row') for (const g of lines) for (const p of marksOn(g.map(round), 26)) if (here(p)) out.trees.push(p)
      if (RAILS[t.railway] && e.geometry && !t.tunnel && !t.bridge) for (const part of cutLine(e.geometry.map(round), whole)) rails.push({ line: tenth(part), kind: RAILS[t.railway] })
      const cover = coverOf(t)
      if (cover && (!t.highway || t.area === 'yes')) {
        const lay = (q: Point[]) => { if (q.length > 2 && area(q) > 2) out.areas.push({ kind: cover, outline: tenth(q) }) }
        for (const g of outer) {
          if (g.length > 3 && g[0].lat === g.at(-1)!.lat && g[0].lon === g.at(-1)!.lon) {
            const outline = ring(g)
            if (outline.length < 3) continue
            const holes = inners(e).filter((q) => inside(outline, ...q[0]))
            if (!holes.length && outline.every((p) => inside(whole, ...p))) lay(outline)
            else for (const part of cutUp(outline, holes)) lay(clip(part, whole))
          } else if (cover === 'pier') for (const q of ribbon(g.map(round), 4)) if (here(middle(q))) lay(q)
        }
        continue
      }
    }
    if (t.building || t.natural === 'water' || t.leisure === 'swimming_pool' || t.leisure === 'pitch' || t.leisure === 'playground' || /^(sand|beach)$/.test(t.natural ?? '') || (t.amenity === 'parking' && !/underground|multi-storey/.test(t.parking ?? ''))) {
      const inner = (whole && t.natural === 'water') || t.building ? inners(e) : []
      for (const [i, g] of outer.entries()) {
        const outline = ring(g)
        if (whole && t.natural === 'water') {
          for (const part of cutUp(outline, inner.filter((q) => q.length > 2 && inside(outline, ...q[0])))) {
            const kept = clip(part, whole)
            if (kept.length > 2 && area(kept) > 0.5) out.areas.push({ kind: 'water', outline: kept })
          }
          continue
        }
        if (outline.length < 3 || !here(middle(outline))) continue
        if (t.building) {
          // what is under the ground isn't seen, and a wall is no house
          if (t.building === 'no' || t.location === 'underground' || (+t.layer < 0 && !/^(roof|bridge)$/.test(t.building))) continue
          const holes = inner.filter((q) => inside(outline, ...q[0]))
          const shape = shapeOf(outline, holes)
          const on = around_(middle(outline))
          if (isWall(t, shape)) {
            barriers.push({ kind: t.building === 'city_wall' ? 'city_wall' : 'wall', of: on('ruins') || /^(ruins?|castle|fort|historic)$/.test(t.building) || t.historic ? 'ruin' : 'stone', high: feetOf(t.height) || 7, wide: Math.round(shape.thick * 10) / 10, outline })
            continue
          }
          const { lat, lon } = g[0]
          const [is, look, shops] = [whatOf(t, shape, on), lookAt(lat, lon), rented.get(e.id * 8 + i)]
          const same = { ...(look && { look }), ...is, ...looksOf(t), ...(holes.length && { holes }) }
          if (shops) {
            const row: Unit[] = outer.length === 1 && isRow(same.high, t['building:levels']) ? units(outline, shops, e.id, isStrip(t.building, look ?? '', t['building:levels'])) : [{ outline, trade: shops[0].trade, sign: shops[0].sign }]
            const stands = row.length > 1 ? [] : piecesOn(pieces, t, outline, ring, same.high)
            for (const [k, u] of row.entries()) out.buildings.push({ ...same, ...(row.length > 1 ? { holes: undefined } : stands.length && { parts: stands }), id: e.id * 8 + i + k, outline: u.outline, trade: u.trade, ...(u.sign && { sign: u.sign }), ...(u.row && { row: u.row }), kind: 'hall', ...(parseInt(t['building:levels']) > 0 && { levels: parseInt(t['building:levels']) }) })
            continue
          }
          const size = area(outline)
          const known = sold.get(e.id)
          const trade = known?.trade ?? tradeAt(e)
          const sign = trade && (known?.sign ?? signs.get(e))
          const what = is?.is ?? ''
          const parts = piecesOn(pieces, t, outline, ring, same.high)
          const kind = /roof|carport/.test(t.building) || what === 'canopy' ? 'roof' : size < 420 || (size < 1000 && /^(garage|shed|service|toilets|kiosk|hut)$/.test(what)) ? 'shed' : size > 7000 || trade || (what && !LIVED.test(what)) ? 'hall' : 'house'
          const b: Building = { ...same, id: e.id * 8 + i, outline, ...(trade && { trade }), ...(sign && { sign }), ...(known?.pumps && { pumps: known.pumps }), kind, levels: +t['building:levels'] || undefined, ...(parts.length && { parts }) }
          out.buildings.push(b)
          if (b.kind === 'house') homes.push({ b, street: t['addr:street'] && nameOf(t['addr:street']) })
        }
        else out.areas.push({ kind: t.natural === 'water' ? 'water' : t.natural || t.leisure === 'playground' ? 'sand' : t.amenity ? 'parking' : t.leisure === 'pitch' ? 'court' : 'pool', outline })
      }
    } else if (t.highway && WIDTHS[t.highway] && e.geometry && !/^(crossing|no)$/.test(t.footway ?? '') && !t.tunnel && t.area !== 'yes') {
      const soft = SOFT.test(t.surface ?? '') || (t.highway === 'track' && !t.surface)
      const lane = WIDTHS[t.highway][1] === 'lane'
      if (t.service === 'driveway') {
        private_.push(e.geometry.map(round))
        continue
      }
      let g = e.geometry.map(round)
      const strolled = lane && (t.motor_vehicle === 'no' || (soft && (/\b(trail|canal|path|greenway|towpath)\b/i.test(t.name ?? '') || towpath(g))))
      const [width, kind]: [number, Road['kind']] = strolled ? [10, 'walk'] : [Math.min(between(g, wide(t), WIDTHS[t.highway][1]), country && !(+t.lanes > 0) && /^(primary|secondary|tertiary|residential|unclassified)$/.test(t.highway) ? RURAL : Infinity), WIDTHS[t.highway][1]]
      const high = over.get(e)
      const one = kind === 'walk' ? undefined : oneWay(t)
      if (kind === 'street' && !high && g.length > 1) for (let n = 0; n < 2; n++) {
        g = g.toReversed()
        const c = circleAt((stops ??= endsOf()), g, width, t.name)
        // the tile that it stops in has the whole circle
        const led = c && here(g.at(-1)!) && into(c, g)
        if (!led) continue
        g = led.line
        out.roads.push({ line: led.ring, width: c.round, kind, ...(t.name && { name: t.name }), ...(soft && { soft }), one: 1, round: true })
      }
      shared(g, (line, from) => out.roads.push({ line, width, kind, ...(t.name && { name: t.name }), ...(soft && { soft }), ...(one && { one }), ...(lane && kind === 'lane' && t.service === 'parking_aisle' && { aisle: true as const }), ...(t.highway === 'steps' && { steps: true as const }), ...(kind === 'walk' && climb(t, g)), ...(high && high.long > 25 && { over: { ...high, part: high.part.slice(from, from + line.length).map((v) => Math.round(v * 1e4) / 1e4) } }) }))
    }
  }
  // a driveway belongs to the house at its end; without one it is a way like any other
  for (const line of private_) {
    const ends = [line[0], line.at(-1)!].map((p) => homes.map(({ b }) => ({ b, p, far: nearestOn(around(b.outline), p).far })).sort((a, b) => a.far - b.far)[0]).filter((o) => o && o.far < 30).sort((a, b) => a.far - b.far)
    if (ends[0]) {
      ends[0].b.drive ??= ends[0].p
      ;(out.drives ??= []).push(line)
    } else if (here(line[Math.floor(line.length / 2)])) out.roads.push({ line, width: WIDTHS.service[0], kind: 'lane' })
  }
  // a house looks at the street in its address, which on a corner isn't always the closest
  const streets = elements.flatMap((e) => (e.tags?.highway && e.geometry && WIDTHS[e.tags.highway] && WIDTHS[e.tags.highway][1] !== 'walk' ? [{ names: [e.tags.name, e.tags['name:full'], e.tags.alt_name, e.tags['alt_name:full']].flatMap((n) => (n ? n.split(';').map(nameOf) : [])), line: e.geometry.map(round) }] : []))
  for (const { b, street } of homes) {
    if (!street) continue
    const c = middle(b.outline)
    const [best] = streets.filter((s) => s.names.includes(street)).map((s) => nearestOn(s.line, c)).sort((p, q) => p.far - q.far)
    if (best && best.far < 250) b.front = best.at.map((v) => Math.round(v * 10) / 10) as Point
  }
  // the same one twice, or a small one that somebody drew inside a large one: only what sticks out of it is seen
  const boxes = out.buildings.map(({ outline: q }) => [Math.min(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[0])), Math.max(...q.map((p) => p[1]))])
  const sizes = out.buildings.map((b) => area(b.outline))
  out.buildings = out.buildings.filter((b, i) => {
    const [x0, z0, x1, z1] = boxes[i]
    return b.trade || !out.buildings.some((o, j) => {
      const q = boxes[j]
      if (j === i || q[0] > x0 + 2 || q[1] > z0 + 2 || q[2] < x1 - 2 || q[3] < z1 - 2 || sizes[j] < sizes[i] || (sizes[j] === sizes[i] && j > i) || (o.kind === 'roof') !== (b.kind === 'roof')) return false
      if ((b.high ?? 0) > (o.high ?? 0) + 6 || o.from || o.holes?.some((h) => inside(h, ...middle(b.outline)))) return false
      const edge = around(o.outline)
      return b.outline.every((p) => inside(o.outline, ...p) || nearestOn(edge, p).far < 2)
    })
  })
  const corners = new Map<string, number>()
  for (const b of out.buildings) for (const p of new Set(b.outline.map((p) => p.join()))) corners.set(p, (corners.get(p) ?? 0) + 1)
  for (const b of out.buildings) if (b.outline.some((p) => corners.get(p.join())! > 1)) b.joined = true
  amidst(out.buildings)
  if (barriers.length) out.barriers = barriers
  if (gates.length) out.gates = gates
  if (rails.length) out.rails = rails
  if (things.length) out.things = things
  return out
}
/**
 * What stands between others, such as the hall in a courtyard, and has no height on the map: as high as the lowest of those around it. As
 * a house of one floor it would lie at the bottom of a shaft.
 */
function amidst(all: Building[]): void {
  const highs = all.map((b) => b.high ?? (b.levels ? b.levels * 11.6 + 4 : 0))
  const known = all.flatMap((b, i) => (highs[i] > 30 && b.kind !== 'roof' && !b.from ? [{ high: highs[i], lines: [b.outline, ...(b.holes ?? [])].map(around) }] : []))
  if (known.length) all.forEach((b, i) => {
    if (highs[i] || b.kind === 'roof' || b.kind === 'shed' || b.parts) return
    const spots = marksOn(around(b.outline), 6)
    const next = known.filter((o) => o.lines.some((l) => near(l, b.outline[0], 400)))
    let [touching, least] = [0, Infinity]
    for (const p of spots) {
      const by = next.filter((o) => o.lines.some((l) => nearestOn(l, p).far < 2))
      if (!by.length) continue
      touching++
      least = Math.min(least, ...by.map((o) => o.high))
    }
    if (touching > spots.length * 0.6) b.high = least
  })
}
/** Whether a closed line may come as close to a spot as that: most of a town does not. */
const near = (l: Point[], [x, z]: Point, far: number) => l.some(([u, v]) => Math.abs(u - x) < far && Math.abs(v - z) < far)
/** Spots along a line, so far apart. */
function marksOn(line: Point[], apart: number): Point[] {
  const out: Point[] = []
  let left = apart / 2
  for (let i = 1; i < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i - 1], line[i]]
    const long = Math.hypot(bx - ax, bz - az)
    for (; left < long; left += apart) out.push([Math.round((ax + ((bx - ax) * left) / long) * 10) / 10, Math.round((az + ((bz - az) * left) / long) * 10) / 10])
    left -= long
  }
  return out
}
/** What the ground is used for at a spot. */
function groundOf(elements: Element[], ring: (g: { lat: number; lon: number }[]) => Point[]) {
  const all = elements.flatMap((e) => {
    const use = e.type !== 'node' && !e.tags?.building && usesOf(e.tags ?? {})
    if (!use) return []
    return (e.geometry ? [e.geometry] : rings((e.members ?? []).flatMap((m) => (m.role === 'outer' && m.geometry ? [m.geometry] : [])))).map(ring).filter((q) => q.length > 2).map((q) => ({ use, q }))
  })
  return (p: Point) => { const here = new Set<string>(); for (const { use, q } of all) if (!here.has(use) && inside(q, ...p)) here.add(use); return (use: string) => here.has(use) }
}
/** The pieces of buildings, by the building they say they are of. Those that say nothing belong to whoever is around them. */
function partsOf(elements: Element[]) {
  const out = new Map<string, Element[]>()
  for (const e of elements) if (e.tags?.['building:part'] && !e.tags.building && e.tags['building:part'] !== 'no') { const of = e.tags.part_of ?? ''; const own = out.get(of); if (own) own.push(e); else out.set(of, [e]) }
  return out
}
function piecesOn(all: ReturnType<typeof partsOf>, t: Record<string, string>, outline: Point[], ring: (g: { lat: number; lon: number }[]) => Point[], tall?: number): Part[] {
  const out: Part[] = []
  let ground = 0
  for (const e of (t.parts && all.get(t.parts)) || all.get('') || []) {
    const own = e.tags!
    if (own.location === 'underground' || +own.layer < 0) continue
    const inner = rings((e.members ?? []).flatMap((m) => (m.role === 'inner' && m.geometry ? [m.geometry] : []))).map(ring).filter((q) => q.length > 2)
    for (const g of e.geometry ? [e.geometry] : rings((e.members ?? []).flatMap((m) => (m.role === 'outer' && m.geometry ? [m.geometry] : [])))) {
      const q = ring(g)
      if (q.length < 3 || area(q) < 4 || (!own.part_of && !inside(outline, ...middle(q)))) continue
      const looks = looksOf(own)
      const from = looks.from ?? 0
      const high = looks.high ?? Math.max(from + 9, +own['building:levels'] > 0 ? +own['building:levels'] * 11 : (tall ?? 20))
      const holes = inner.filter((h) => inside(q, ...h[0]))
      out.push({ ...looks, outline: q, high, ...(holes.length && { holes }) })
      if (from < 10) ground += area(q)
    }
  }
  // where they leave out what the rest stands on
  if (out.length && ground < area(outline) * 0.5) {
    const low = out.reduce((least, p) => (p.from ? Math.min(least, p.from) : least), Infinity)
    out.push({ outline, high: Number.isFinite(low) ? low : Math.min(tall ?? 14, 14) })
  }
  return out
}

/** What a tile is drawn from, in short. Whether more is on its way and whose the lots are says nothing about how it looks. */
export const fingerprint = ({ more: _, held: __, ...map }: WorldTile) => { let h = 5381; const text = JSON.stringify(map, (k, v) => (k === 'mark' ? undefined : v)); for (let i = 0; i < text.length; i++) h = (Math.imul(h, 33) ^ text.charCodeAt(i)) | 0; return `${h} ${text.length}` }
