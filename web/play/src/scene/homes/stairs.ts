/**
 * Flights of stairs out of doors, ramps with something to hold on to, and beams across a steep trail. Where they are is said in rules/home/stairs.ts.
 * Every flight is in one piece, so it goes up and down with the land under its middle, and its walls go down far enough to hold the ground.
 */
import * as T from 'three'
import type { Deck } from '@/rules/earth/bridges'
import { heightOn, type Lattice } from '@/rules/earth/grading'
import { along } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import type { Flight, Stretch } from '@/rules/home/stairs'
import type { Look } from '@/rules/earth/regions'
import type { Corner, Solid } from '@/engine/paint/solid'

/** Where towns are old their steps are of stone, and elsewhere of concrete. */
const OLD = new Set<Look>(['rome', 'paris', 'london', 'dutch', 'central', 'south'])
const paint = (tread: string, riser: string, wall: string) => ({ tread: new T.Color(tread), riser: new T.Color(riser), wall: new T.Color(wall) })
const [STONE, CONCRETE] = [paint('#d8cdb6', '#a99c82', '#c2b597'), paint('#cfccc4', '#a09d97', '#b9b6af')]
const [IRON, WOOD] = [new T.Color('#39404a'), new T.Color('#8f6a45')]
const WALL = 0.5 // feet, how thick the low walls beside them are
const [HOLD, POST] = [2.9, 7] // how high a rail is, and how far its posts are apart
const FEW = 4 // steps that nobody needs a rail for

export type How = { half: number; town: boolean; look?: Look; rail?: 1 | -1; slide?: true; /** Whether another way comes in there, so that nothing may stand in between. */ open: (x: number, z: number) => boolean }

/** Draws a stretch, and says what one stands on there. */
export function drawClimb(at: (x: number, z: number) => Solid, land: Lattice, { climb, flights, line, turns }: Stretch, how: How): Deck[] {
  const { half, town, look, rail, slide, open } = how
  if (climb === 'logs') {
    for (const { from, to } of flights) {
      const m: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]
      const s = at(...m)
      s.stand(m)
      s.prism(along(from, to, 0.22), -1, 0.24, WOOD)
      s.stand(null)
    }
    return []
  }
  if (climb === 'ramp') {
    if (rail !== -1) line.slice(1).forEach((b, i) => railing(at, line[i], b, half - 0.2, half > 3.5 ? [1, -1] : [1], open))
    return []
  }
  const colors = look && OLD.has(look) ? STONE : CONCRETE
  const many = flights.reduce((n, f) => n + f.steps, 0)
  const held = rail !== -1 && (rail === 1 || (town && many > FEW))
  // the outer side of a turn, which no flight covers
  for (const { at: p, high } of turns) {
    const s = at(...p)
    const round = Array.from({ length: 12 }, (_, i): Point => [p[0] + Math.cos((i / 6) * Math.PI) * (half + WALL), p[1] + Math.sin((i / 6) * Math.PI) * (half + WALL)])
    const y = high - heightOn(land, ...p)
    s.stand(p)
    s.prism(round, Math.min(0, ...round.map((q) => heightOn(land, ...q) - heightOn(land, ...p))) - 0.7, y - 0.03, colors.tread, colors.wall, false)
    s.stand(null)
  }
  const landings = turns.map(({ at: [x, z], high }): Deck => { const ends: [Point, Point] = [[x - 0.1, z], [x + 0.1, z]]; const h = high - heightOn(land, x, z); return { line: ends, over: { ends, high: [h, h], part: [0, 1], rise: 0, long: 0.2 }, half: half + WALL, rails: [], stairs: 'turn' } })
  return [...landings, ...flights.map((f, i) => flight(at, land, f, { ...how, colors, held, slide, first: !i, last: i === flights.length - 1 }))]
}

function flight(at: (x: number, z: number) => Solid, land: Lattice, f: Flight, { half, colors, held, slide, open, first, last }: How & { colors: typeof STONE; held: boolean; first: boolean; last: boolean }): Deck {
  const up = f.high >= f.low
  const [a, b, low, high] = up ? [f.from, f.to, f.low, f.high] : [f.to, f.from, f.high, f.low]
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const [dx, dz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
  const m: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const s = at(...m)
  const foot = heightOn(land, ...m)
  /** along it, and to its left or right */
  const on = (u: number, v: number): Point => [a[0] + dx * u - dz * v, a[1] + dz * u + dx * v]
  const y = (u: number) => low + ((high - low) * u) / long - foot
  const rise = f.steps ? (high - low) / f.steps : 0
  s.stand(m)
  if (f.steps) for (let i = 0; i < f.steps; i++) {
    const [u, w, h] = [(i / f.steps) * long, ((i + 1) / f.steps) * long, low - foot + i * rise]
    s.side(on(u, -half), on(u, half), [h, h], [h + rise, h + rise], colors.riser, false)
    s.flat([on(u, -half), on(u, half), on(w, half), on(w, -half)], () => h + rise, colors.tread)
  } else s.flat([on(0, -half), on(0, half), on(long, half), on(long, -half)], () => low - foot, colors.tread)
  const top = f.steps ? rise + 0.14 : 0
  for (const k of [-1, 1]) {
    const [inner, outer] = [k * half, k * (half + WALL)]
    // down to where the ground is beside it, wherever that is lowest
    let deep = 0
    for (let n = 0; n <= 4; n++) for (const v of [inner, outer]) deep = Math.max(deep, y((n / 4) * long) + foot - heightOn(land, ...on((n / 4) * long, v)))
    deep = Math.min(deep, 14) + 0.7
    const wall = (u: number, w: number, v: number, dir: number, down: number) => { const [p, q] = dir > 0 ? [w, u] : [u, w]; s.side(on(p, v), on(q, v), [y(p) - down, y(q) - down], [y(p) + top, y(q) + top], colors.wall, false) }
    wall(0, long, outer, k, deep)
    if (f.steps) wall(0, long, inner, -k, 0.1)
    s.flat([on(0, inner), on(0, outer), on(long, outer), on(long, inner)], (x, z) => y((x - a[0]) * dx + (z - a[1]) * dz) + top, colors.wall)
    // and the end of it, where one sees that
    const [p, q] = k > 0 ? [inner, outer] : [outer, inner]
    s.side(on(0, p), on(0, q), [y(0) - deep, y(0) - deep], [y(0) + top, y(0) + top], colors.wall, false)
    s.side(on(long, q), on(long, p), [y(long) - deep, y(long) - deep], [y(long) + top, y(long) + top], colors.wall, false)
    const edge = (u: number, v: number): Corner => { const [x, z] = on(u, v); return [x, y(u) + top, z] }
    s.line(edge(0, outer), edge(long, outer))
    if (f.steps) s.line(edge(0, inner), edge(long, inner))
  }
  if (first !== last || first) for (const u of [...((up ? first : last) ? [0] : []), ...((up ? last : first) ? [long] : [])]) {
    const [p, q] = u ? [on(u, half), on(u, -half)] : [on(0, -half), on(0, half)]
    s.side(p, q, [y(u) - 1.2, y(u) - 1.2], [y(u), y(u)], colors.riser, false)
  }
  if (slide && f.steps && half > 1.6) {
    const v = half - 1.5
    const q = [on(0, v), on(0, half), on(long, half), on(long, v)]
    const h = (x: number, z: number) => y((x - a[0]) * dx + (z - a[1]) * dz) + rise + 0.04
    s.flat(q, h, colors.wall)
    s.side(on(long, v), on(0, v), [y(long), y(0)], [y(long) + rise + 0.04, y(0) + rise + 0.04], colors.wall, false)
    s.side(on(0, v), on(0, half), [y(0), y(0)], [y(0) + rise + 0.04, y(0) + rise + 0.04], colors.wall, false)
  }
  if (held) for (const k of half > 3.5 ? [1, -1] : [1]) {
    const v = k * (half + WALL / 2)
    const n = Math.max(1, Math.round(long / POST))
    const free = Array.from({ length: n + 1 }, (_, i) => !open(...on((i / n) * long, v)))
    for (let i = 0; i <= n; i++) if (free[i]) { const u = Math.min(long - 0.1, Math.max(0.1, (i / n) * long)); s.prism(along(on(u, v - 0.07), on(u, v + 0.07), 0.07), y(u), y(u) + HOLD + 0.4, IRON, IRON, false) }
    for (let i = 0; i < n; ) {
      let j = i
      while (j < n && free[j] && free[j + 1]) j++
      if (j > i) for (const h of [HOLD + 0.4, HOLD / 2 + 0.3]) bar(s, (u) => { const w = (i / n) * long + u; const [x, z] = on(w, v); return [x, y(w) + h, z] }, ((j - i) / n) * long, [-dz, dx])
      i = Math.max(j, i + 1)
    }
  }
  s.stand(null)
  const over = (p: Point, h: number) => h + rise / 2 - heightOn(land, ...p)
  return { line: [a, b], over: { ends: [a, b], high: [over(a, low), over(b, high)], part: [0, 1], rise: 0, long }, half: half + 0.2, rails: [], stairs: 'flight' }
}

/** A square bar from one end to the other. */
function bar(s: Solid, on: (u: number) => Corner, long: number, [nx, nz]: Point) {
  const [w, h] = [0.09, 0.09]
  const at = (u: number, v: number, up: number): Corner => { const [x, y, z] = on(u); return [x + nx * v * w, y + up * h, z + nz * v * w] }
  const ring: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  ring.forEach(([v, up], i) => {
    const [v2, up2] = ring[(i + 1) % 4]
    const [a, b, c, d] = [at(0, v, up), at(long, v, up), at(long, v2, up2), at(0, v2, up2)]
    s.triangles([a, c, b, a, d, c], IRON)
  })
}
/** A handrail beside a slope: each post stands for itself, and what is between two of them goes from one to the other. */
function railing(at: (x: number, z: number) => Solid, a: Point, b: Point, half: number, sides: number[], open: How['open']) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  if (long < 3) return
  const [dx, dz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
  const n = Math.max(1, Math.round(long / POST))
  for (const k of sides) {
    const on = (i: number): Point => { const u = Math.min(long - 0.1, Math.max(0.1, (i / n) * long)); return [a[0] + dx * u - dz * k * half, a[1] + dz * u + dx * k * half] }
    for (let i = 0; i <= n; i++) {
      const p = on(i)
      if (open(...p)) continue
      const s = at(...p)
      s.stand(p)
      s.prism(along([p[0] - dx * 0.07, p[1] - dz * 0.07], [p[0] + dx * 0.07, p[1] + dz * 0.07], 0.07), -0.5, HOLD, IRON, IRON, false)
      const q = on(i + 1)
      if (i < n && !open(...q)) for (const [v, h, w, g, normal] of [[1, HOLD - 0.09, 1, HOLD + 0.09, [-dz, 0, dx]], [-1, HOLD - 0.09, -1, HOLD + 0.09, [dz, 0, -dx]], [-1, HOLD + 0.09, 1, HOLD + 0.09, [0, 1, 0]]] as [number, number, number, number, Corner][]) {
        const c = (o: Point, by: number, y: number): [Corner, Point] => [[o[0] - dz * by * 0.09, y, o[1] + dx * by * 0.09], o]
        const ring = [c(p, v, h), c(q, v, h), c(q, w, g), c(p, w, g)]
        const out = v === 1 && w === 1 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]
        s.hung(out.map((j) => ring[j]), IRON, normal)
      }
      s.stand(null)
    }
  }
}
