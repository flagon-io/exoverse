/** What people do with their lots: a guess at fences, hedges and what stands about in a backyard. The same lot always gets the same. */
import { inside, turned } from './house'
import type { Point } from './plan'
import { dice, nearestRoad, off, type Rough } from '../base/rough'
import { around, pieces } from '../base/spots'
import { isPlain } from '../earth/styles'
import { area, type Building, clip, middle, type Road } from '../earth/tile'

import type { Public } from '../earth/places'

export type Plot = { id: string; outline: Point[]; /** What is there, where the ground is everybody's and nobody can have it. */ why?: Public }
export type Style = 'vinyl' | 'wood' | 'chain'
/** A straight run of fence from post to post. */
export type Fence = { a: Point; b: Point; style: Style }
export type Yard = { fences: Fence[]; bushes: [x: number, z: number, wide: number, high: number][]; things: { kind: 'trampoline' | 'table' | 'grill' | 'bed'; x: number; z: number; turn: number }[]; lawns: Point[][] }

const PANEL = 8 // feet
const LARGEST = 45_000 // square feet; more than that is a field
const seed = (id: string) => [...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261)
/** How far a point is from the edge of an outline. */
export function edge(q: Point[], x: number, z: number) {
  let best = Infinity
  q.forEach(([ax, az], i) => {
    const [bx, bz] = q[(i + 1) % q.length]
    const [ex, ez] = [bx - ax, bz - az]
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)))
    best = Math.min(best, Math.hypot(x - ax - ex * t, z - az - ez * t))
  })
  return best
}

/**
 * Lots for where nobody gives away a map of them: around each building as far as the street in front, halfway to the next house, and
 * a backyard deep. within: the outline of the tile, which they don't cross.
 */
export function guessed(buildings: Building[], roads: Road[], within: Point[]): { of: Point; outline: Point[] }[] {
  const all = buildings.filter((b) => b.kind === 'house' || b.kind === 'hall').map((b) => ({ at: middle(b.outline), b }))
  const open = roads.filter((r) => r.kind !== 'walk')
  return all.flatMap(({ at: [x, z], b }) => {
    const road = nearestRoad(open, x, z)
    const [u, v] = road && road.far > 1 ? [(road.x - x) / Math.hypot(road.x - x, road.z - z), (road.z - z) / Math.hypot(road.x - x, road.z - z)] : [0, 1]
    const reach = Math.max(...b.outline.map(([p, q]) => Math.hypot(p - x, q - z)))
    const [side, back] = [reach + 24, reach + 42]
    let q: Point[] = ([[-side, -back], [side, -back], [side, back], [-side, back]] as Point[]).map(([a, c]) => [x - v * a + u * c, z + u * a + v * c])
    if (area(q) < 0) q.reverse()
    /** Keeps what is no further than so many feet from the middle that way. */
    const cut = (dx: number, dz: number, far: number) => {
      const off = ([p, r]: Point) => (p - x) * dx + (r - z) * dz - far
      q = q.flatMap((p, i) => {
        const n = q[(i + 1) % q.length]
        const [s, t] = [off(p), off(n)]
        return [...(s <= 0 ? [p] : []), ...(s <= 0 !== t <= 0 ? [[p[0] + ((n[0] - p[0]) * s) / (s - t), p[1] + ((n[1] - p[1]) * s) / (s - t)] as Point] : [])]
      })
    }
    for (const o of all) {
      const d = Math.hypot(o.at[0] - x, o.at[1] - z)
      if (o.b !== b && d > 1 && d < back * 2.9) cut((o.at[0] - x) / d, (o.at[1] - z) / d, d / 2)
    }
    for (const r of open)
      for (let i = 0; i + 1 < r.line.length; i++) {
        const [[ax, az], [bx, bz]] = [r.line[i], r.line[i + 1]]
        const k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)))
        const [px, pz] = [ax + (bx - ax) * k - x, az + (bz - az) * k - z]
        const d = Math.hypot(px, pz)
        if (d > r.width / 2 + 8 && d < back * 1.5) cut(px / d, pz / d, d - r.width / 2 - 3)
      }
    q = q.length > 2 ? clip(q, within) : []
    return q.length > 2 && area(q) > 900 ? [{ of: [x, z] as Point, outline: q }] : []
  })
}

/** How many colors it takes for lots side by side to differ. */
export const TONES = 5
/** A color for each lot, by number, that none of its neighbors has. */
export function tones(plots: Plot[]): number[] {
  const boxes = plots.map(({ outline: q }) => [Math.min(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[0])), Math.max(...q.map((p) => p[1]))])
  const out: number[] = []
  plots.forEach(({ id, outline }, i) => {
    const used = new Set<number>()
    const [a, b, c, d] = boxes[i]
    for (let j = 0; j < i; j++) {
      const [e, f, g, h] = boxes[j]
      if (e > c + 3 || g < a - 3 || f > d + 3 || h < b - 3 || used.has(out[j])) continue
      if (outline.some((p) => edge(plots[j].outline, ...p) < 3) || plots[j].outline.some((p) => edge(outline, ...p) < 3)) used.add(out[j])
    }
    const first = seed(id) % TONES
    out.push([0, 1, 2, 3, 4].map((k) => (first + k) % TONES).find((k) => !used.has(k)) ?? first)
  })
  return out
}

export function yardsOf(plots: Plot[], buildings: Building[], built: Rough[], roads: Road[], free: (x: number, z: number) => boolean, /** Where the map has walls or fences of its own. */ fenced: (x: number, z: number) => boolean = () => false): Yard {
  const out: Yard = { fences: [], bushes: [], things: [], lawns: [] }
  const houses = around(buildings.filter((b) => b.kind !== 'roof'), (b) => b.outline)
  const middles = buildings.map((b) => middle(b.outline))
  const taken = new Set<string>() // neighbors share a fence
  const streets = around(pieces(roads), (p) => p.line, (p) => p.road.width / 2 + 8.5)
  /** by: up to 8 feet. */
  const clear = (x: number, z: number, by: number) => streets(x, z).every(({ road, line }) => off(line, x, z) > road.width / 2 + by) && free(x, z)
  const homes: { b: Building; r: Rough; at: Point }[][] = plots.map(() => [])
  const lots = around(plots.map((p, i) => ({ q: p.outline, i })), (p) => p.q)
  buildings.forEach((b, i) => { for (const p of lots(...middles[i])) if (inside(p.q, ...middles[i])) homes[p.i].push({ b, r: built[i], at: middles[i] }) })
  for (const [i, { id, outline }] of plots.entries()) {
    if (area(outline) > LARGEST) continue
    const near = homes[i]
    const main = near.filter(({ b }) => b.kind === 'house').sort((p, q) => area(q.b.outline) - area(p.b.outline))[0]
    if (!main) continue
    const roll = dice(seed(id))
    const own = roads.filter((r) => r.line.some(([x, z]) => Math.hypot(x - main.at[0], z - main.at[1]) < 700))
    const street = nearestRoad(own, ...main.at)
    const door = main.r.garage ?? main.r.door
    const front: Point | null = door ? turned(0, 0, door.turn, [0, 1]) : street ? [(street.x - main.at[0]) / (street.far || 1), (street.z - main.at[1]) / (street.far || 1)] : null
    if (!front) continue
    if (roll() < 0.4) out.lawns.push(outline)
    // nobody has moved in yet, so nobody has put anything there
    if (isPlain(main.b)) continue
    const ahead = ([x, z]: Point) => (x - main.at[0]) * front[0] + (z - main.at[1]) * front[1]
    // it begins a little behind the front of the house
    const from = Math.max(...main.b.outline.map(ahead)) - 9 - roll() * 10
    const kind = roll()
    const style: Style | null = kind < 0.36 ? 'vinyl' : kind < 0.66 ? 'wood' : kind < 0.8 ? 'chain' : null
    // made up only where people have yards like these, and the map says nothing
    if (style && !fenced(...main.at) && !main.b.joined && ['', 'american'].includes(main.b.look ?? ''))
      outline.forEach(([ax, az], i) => {
        const [bx, bz] = outline[(i + 1) % outline.length]
        const long = Math.hypot(bx - ax, bz - az)
        const n = Math.max(1, Math.round(long / PANEL))
        const at = (k: number): Point => [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]
        for (let k = 0; k < n; k++) {
          const [a, b, m] = [at(k), at(k + 1), at(k + 0.5)]
          // the same stretch from the other side has nearly the same middle
          const keys = [0, 1].flatMap((u) => [0, 1].map((v) => `${Math.floor(m[0] / 5 + u * 0.5)} ${Math.floor(m[1] / 5 + v * 0.5)} ${u}${v}`))
          if (ahead(m) > from || keys.some((q) => taken.has(q))) continue
          if (!clear(...m, 2.5) || !free(...a) || !free(...b) || [a, b, m].some((p) => houses(...p).some((o) => inside(o.outline, ...p)))) continue
          keys.forEach((q) => taken.add(q))
          out.fences.push({ a, b, style })
        }
      })
    // bushes under the windows of the front
    const { door: entry, garage, drive } = main.r
    for (const w of main.r.windows) {
      const facing = turned(0, 0, w.turn, [0, 1])
      if (w.y > 5 || facing[0] * front[0] + facing[1] * front[1] < 0.7 || roll() < 0.35) continue
      for (const side of [-1, 1]) {
        const [x, z] = turned(w.x, w.z, w.turn, [side * w.w * 0.36, 2.3])
        const wide = 1.1 + roll() * 0.7
        if ([entry, garage].some((o) => o && Math.hypot(o.x - x, o.z - z) < o.w / 2 + 2) || (drive && (inside(drive, x, z) || edge(drive, x, z) < 2)) || near.some(({ b: o }) => inside(o.outline, x, z)) || !clear(x, z, 2)) continue
        out.bushes.push([x, z, wide, wide * (1.2 + roll() * 0.5)])
      }
    }
    // and something to do at the back
    for (const [what, room, often] of [['trampoline', 8, 0.16], ['table', 5, 0.45], ['grill', 3, 0.35], ['bed', 5, 0.3]] as const) {
      if (roll() > often) continue
      for (let tries = 0; tries < 8; tries++) {
        const r = 24 + roll() * 34
        const a = Math.atan2(-front[1], -front[0]) + (roll() - 0.5) * 2
        const [x, z] = [main.at[0] + Math.cos(a) * r, main.at[1] + Math.sin(a) * r]
        if (!inside(outline, x, z) || edge(outline, x, z) < room || !clear(x, z, room) || near.some(({ b: o }) => inside(o.outline, x, z) || edge(o.outline, x, z) < room) || out.things.some((t) => Math.hypot(t.x - x, t.z - z) < room + 5)) continue
        out.things.push({ kind: what, x, z, turn: (Math.atan2(front[1], front[0]) * 180) / Math.PI })
        break
      }
    }
  }
  return out
}
