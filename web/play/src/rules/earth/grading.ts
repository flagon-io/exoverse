/**
 * What people did to the land: a street lies level from one side to the other, with the hill cut away on one side of it and filled up on
 * the other, and where that leaves a drop too steep for a bank there is a wall.
 * The land is known every so many feet, at the corners of a lattice, and that is all there is of it: whoever walks, drives or draws goes
 * by the same corners. So a street is worked into the corners around it, and everything that stands on the land goes along by itself.
 * A tile works out its own corners, and nobody else's. So whatever is reckoned here goes by the land close to a spot and by nothing that
 * the next tile wouldn't know, or there would be a step between the two.
 */
import { type House, turned } from '../home/house'
import type { Point } from '../home/plan'
import type { Road } from './tile'

export const CELL = 16 // feet between two known heights
/** A piece of the lattice. at: its first corner. held: corners that stay as they are, as a house or a landmark stands there. */
export type Lattice = { at: Point; across: number; down: number; high: Float32Array; held?: Uint8Array; /** Whether it was measured from too far away to know a wall from a slope. */ guess?: true; /** Whether better heights are on their way: whatever would look different with them has to wait. */ early?: true }
/** What streets do to it: how high they lie at each corner, and how much of a say they have there, from 0 to 1. */
export type Grade = { level: Float32Array; much: Float32Array }

/** How high the land is there, over the same two triangles as everywhere else. Past the edge it goes on level. */
export function heightOn({ at, across, down, high }: Lattice, x: number, z: number) {
  const u = Math.max(0, Math.min(across - 1.001, (x - at[0]) / CELL))
  const v = Math.max(0, Math.min(down - 1.001, (z - at[1]) / CELL))
  const [i, j] = [Math.floor(u), Math.floor(v)]
  const [p, q, k] = [u - i, v - j, j * across + i]
  return p + q <= 1 ? high[k] * (1 - p - q) + high[k + 1] * p + high[k + across] * q : high[k + across + 1] * (p + q - 1) + high[k + 1] * (1 - q) + high[k + across] * (1 - p)
}

/** How steep it is around a corner: the steepest of the triangles that meet there, as feet up over feet along. An average would make a bank out of a wall that is one square wide. */
export function steepAt(high: ArrayLike<number>, across: number, down: number, i: number, j: number) {
  const k = j * across + i
  const [l, r, u, d] = [i > 0, i < across - 1, j > 0, j < down - 1]
  const h = high[k]
  const [w, e] = [l ? h - high[k - 1] : 0, r ? high[k + 1] - h : 0]
  const [n, s] = [u ? h - high[k - across] : 0, d ? high[k + across] - h : 0]
  let most = Math.max(e * e + s * s, w * w + n * n)
  if (r && u) { const o = high[k - across + 1]; most = Math.max(most, (o - high[k - across]) ** 2 + n * n, e * e + (high[k + 1] - o) ** 2) }
  if (l && d) { const o = high[k + across - 1]; most = Math.max(most, (high[k + across] - o) ** 2 + s * s, w * w + (o - high[k - 1]) ** 2) }
  return Math.sqrt(most) / CELL
}
/** The same for many corners at once, as a share of `most`, in bytes: a quarter of a million of them are asked for whenever the land moves. */
export function steepsIn(out: Uint8Array, high: Float32Array, across: number, down: number, [i0, j0, i1, j1]: readonly [number, number, number, number], most: number) {
  const by = 255 / most
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const k = j * across + i
    if (i === 0 || j === 0 || i === across - 1 || j === down - 1) { out[k] = Math.min(255, steepAt(high, across, down, i, j) * by); continue }
    const h = high[k], w = h - high[k - 1], e = high[k + 1] - h, n = h - high[k - across], s = high[k + across] - h
    const o = high[k - across + 1], p = high[k + across - 1]
    const a = o - high[k - across], b = high[k + 1] - o, c = high[k + across] - p, d = p - high[k - 1]
    out[k] = Math.min(255, (Math.sqrt(Math.max(e * e + s * s, w * w + n * n, a * a + n * n, e * e + b * b, c * c + s * s, w * w + d * d)) / CELL) * by)
  }
}
/** The same at any spot, running from corner to corner. */
export function steepOn({ at, across, down, high }: Lattice, x: number, z: number) {
  const u = Math.max(0, Math.min(across - 1.001, (x - at[0]) / CELL))
  const v = Math.max(0, Math.min(down - 1.001, (z - at[1]) / CELL))
  const [i, j] = [Math.floor(u), Math.floor(v)]
  const [p, q] = [u - i, v - j]
  const s = (a: number, b: number) => steepAt(high, across, down, a, b)
  return (s(i, j) * (1 - p) + s(i + 1, j) * p) * (1 - q) + (s(i, j + 1) * (1 - p) + s(i + 1, j + 1) * p) * q
}
/** From here on the ground is bare earth, and from there on it is rock: the same on the map one flies over (climate.ts). */
export const [EARTHY, ROCKY] = [0.52, 0.7]

/** Beside a street that is as level as itself, so that no triangle of the land that it lies on leans; and as much again to get back to the hill. */
const SIDE = { street: [23, 32], main: [23, 32], lane: [13, 22] } as const
/** Where the hills were measured from space nobody knows of a drop beside a street, so there is a long bank and never a short one. */
const LONG_BANK = 96
/** How steep a street gets before it takes the long way: as steep as the survey says, where there is one, and otherwise as steep as such a street is anywhere. */
const CLIMBS = { main: 0.09, street: 0.13, lane: 0.18 } as const
/** How far around it one has to know the land, in feet. */
export const AROUND = 288
const CLIMB = 0.2 // feet up a foot, for a street that has to get away from a landmark
const FAR = 8 // corners of the lattice that a street looks ahead
/** The street on its way up and down: bumps ironed out, and longer where it would climb like a wall. It goes by the land straight ahead and behind, not by where the line comes from. */
export function ironed(high: (x: number, z: number) => number, [x, z]: Point, [dx, dz]: Point, /** Whether the land stays as it is there, under a landmark. */ stays: (x: number, z: number) => boolean = () => false, steepest = 0.34) {
  const all = Array.from({ length: 2 * FAR + 1 }, (_, i) => high(x + dx * (i - FAR) * CELL, z + dz * (i - FAR) * CELL))
  const over = (n: number) => {
    let [sum, most] = [0, 0]
    for (let k = -n; k <= n; k++) { const w = n + 1 - Math.abs(k); sum += w * all[FAR + k]; most += w }
    return sum / most
  }
  let climb = 0
  for (let i = 2; i < all.length; i++) climb = Math.max(climb, Math.abs(all[i] - all[i - 2]) / (2 * CELL))
  const k = Math.max(0, Math.min(1, (climb - steepest) / (steepest * 0.7)))
  const short = over(2)
  const level = k ? short + (over(FAR) - short) * k * k * (3 - 2 * k) : short
  // where it comes from ground that nobody may touch it starts out as high as that, and climbs from there
  let [least, most] = [-Infinity, Infinity]
  all.forEach((h, i) => {
    const far = Math.abs(i - FAR)
    if (!stays(x + dx * (i - FAR) * CELL, z + dz * (i - FAR) * CELL)) return
    const room = far * CELL * CLIMB + 60 * (far / FAR) ** 4
    least = Math.max(least, h - room)
    most = Math.min(most, h + room)
  })
  return least <= most ? Math.max(least, Math.min(most, level)) : level
}

/** Works streets into a piece of the land. */
export function grade(land: Lattice, roads: Road[]): Grade {
  const { at: [ox, oz], across, down, held } = land
  const n = across * down
  const [sum, all, much] = [new Float32Array(n), new Float32Array(n), new Float32Array(n)]
  // for one street at a time: how far it is, and how high it lies there
  const [far, high, which] = [new Float32Array(n), new Float32Array(n), new Int32Array(n)]
  const [x1, z1] = [ox + (across - 1) * CELL, oz + (down - 1) * CELL]
  const base = (x: number, z: number) => heightOn(land, x, z)
  const stays = held && ((x: number, z: number) => { const [i, j] = [Math.round((x - ox) / CELL), Math.round((z - oz) / CELL)]; return i >= 0 && j >= 0 && i < across && j < down && !!held[j * across + i] })
  roads.forEach(({ line, width, kind, over }, r) => {
    if (kind === 'walk' || over) return
    const [side, short] = SIDE[kind]
    const soft = land.guess ? LONG_BANK : short
    const half = width / 2
    const reach = half + side + soft
    const near: number[] = []
    for (let i = 1; i < line.length; i++) {
      const [[a, b], [c, d]] = [line[i - 1], line[i]]
      const long = Math.hypot(c - a, d - b)
      if (long < 0.01 || Math.max(a, c) < ox - reach || Math.min(a, c) > x1 + reach || Math.max(b, d) < oz - reach || Math.min(b, d) > z1 + reach) continue
      const way: Point = [(c - a) / long, (d - b) / long]
      const steps = Math.max(1, Math.ceil(long / CELL))
      const levels = Array.from({ length: steps + 1 }, (_, k) => ironed(base, [a + ((c - a) * k) / steps, b + ((d - b) * k) / steps], way, stays, land.guess && CLIMBS[kind]))
      const from = (v: number) => Math.max(0, Math.ceil(v / CELL))
      const last = (v: number, most: number) => Math.min(most - 1, Math.floor(v / CELL))
      for (let j = from(Math.min(b, d) - reach - oz); j <= last(Math.max(b, d) + reach - oz, down); j++)
        for (let m = from(Math.min(a, c) - reach - ox); m <= last(Math.max(a, c) + reach - ox, across); m++) {
          const [x, z] = [ox + m * CELL, oz + j * CELL]
          const t = Math.max(0, Math.min(1, ((x - a) * way[0] + (z - b) * way[1]) / long))
          const gap = Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t)
          if (gap >= reach) continue
          const k = j * across + m
          if (which[k] !== r + 1) { which[k] = r + 1; far[k] = Infinity; near.push(k) }
          if (gap >= far[k]) continue
          const [s, f] = [Math.min(steps - 1, Math.floor(t * steps)), t * steps]
          far[k] = gap
          high[k] = levels[s] + (levels[s + 1] - levels[s]) * (f - s)
        }
    }
    for (const k of near) {
      const gap = Math.max(0, far[k] - half)
      // whichever street is closest, by its edge: where two of them run one above the other each keeps its own level
      const say = (land.guess ? 1 / (gap + 8) ** 3 : 1 / (gap + 4) ** 4) * (kind === 'main' ? 2 : kind === 'street' ? 1 : 0.1) * Math.max(0.001, 1 - gap / (side + soft))
      sum[k] += say * high[k]
      all[k] += say
      const t = Math.max(0, Math.min(1, (side + soft - gap) / soft))
      much[k] = Math.max(much[k], t * t * (3 - 2 * t))
    }
  })
  const level = new Float32Array(n)
  for (let k = 0; k < n; k++) {
    if (held?.[k]) much[k] = 0
    level[k] = all[k] ? sum[k] / all[k] : land.high[k]
  }
  return { level, much }
}
/** The land with its streets in it. */
export function worked(land: Lattice, { level, much }: Grade): Lattice {
  return { ...land, high: land.high.map((h, k) => h + (level[k] - h) * much[k]) }
}

/** A piece of retaining wall. foot: the line it stands on; crest: where the land behind it is as high as its top. Both have as many corners. */
export type Wall = { foot: Point[]; crest: Point[]; /** The height of the land at each of them. */ low: number[]; high: number[]; /** Whether the street is the one on top, so that people walk there. */ above: boolean }
const LONG = 6 // of those at least: a short one is a block that somebody forgot there
const EACH = 12 // feet from one corner of it to the next
const [LEAST, MOST] = [5, 58] // feet: lower ones are a bank, and what is higher is a cliff that nobody holds up
const STEEP = 0.72
const WIDE = 28 // feet from its foot to its crest: over a longer slope it would be a square in the air, and that is a hillside
/** Where the land beside a street falls or rises too steeply for a bank. free: whether nothing else stands there. */
export function walls(land: Lattice, roads: Road[], free: (x: number, z: number) => boolean): Wall[] {
  const out: Wall[] = []
  const at = (x: number, z: number) => heightOn(land, x, z)
  const [x1, z1] = [land.at[0] + (land.across - 1) * CELL, land.at[1] + (land.down - 1) * CELL]
  const streets = roads.filter((r) => (r.kind === 'street' || r.kind === 'main') && !r.over)
  const onStreet = (x: number, z: number, not: Road) => streets.some((r) => r !== not && r.line.some((q, i) => {
    if (!i) return false
    const [a, b] = r.line[i - 1]
    const [ex, ez] = [q[0] - a, q[1] - b]
    const t = Math.max(0, Math.min(1, ((x - a) * ex + (z - b) * ez) / (ex * ex + ez * ez || 1)))
    return Math.hypot(a + ex * t - x, b + ez * t - z) < r.width / 2 + 12
  }))
  type Found = { foot: number; crest: number; above: boolean }
  for (const road of streets) {
    const stops: { p: Point; way: Point }[] = []
    let left = 0
    road.line.slice(1).forEach(([c, d], i) => {
      const [a, b] = road.line[i]
      const long = Math.hypot(c - a, d - b)
      if (long < 0.01) return
      const way: Point = [(c - a) / long, (d - b) / long]
      for (; left <= long; left += EACH) stops.push({ p: [a + way[0] * left, b + way[1] * left], way })
      left -= long
    })
    for (const side of [1, -1]) {
      const start = road.width / 2 + 8
      const look = ({ p: [x, z], way: [dx, dz] }: (typeof stops)[number]): Found | null => {
        const on = (u: number): Point => [x - dz * side * u, z + dx * side * u]
        if (x < land.at[0] || z < land.at[1] || x > x1 || z > z1) return null
        const h = (u: number) => at(...on(u))
        const from = h(start)
        let u = start
        while (u < start + 44 && Math.abs(h(u + 4) - h(u)) < 4 * 0.5) u += 4
        if (u >= start + 44) return null
        const sign = Math.sign(h(u + 4) - h(u))
        const begin = u
        while (u < begin + WIDE + 4 && (h(u + 4) - h(u)) * sign > 4 * 0.5) u += 4
        if (u - begin > WIDE) return null
        // and the hill has to be done with it up there, or the top of the wall would run into the next slope
        const crest = sign > 0 ? u : begin
        if (Math.abs(h(crest + sign * 16) - h(crest)) > 16 * 0.3) return null
        const drop = h(u) - from
        if (Math.abs(drop) < LEAST || Math.abs(drop) > MOST || Math.abs(drop) / (u - begin) < STEEP) return null
        for (let v = begin - 2; v <= u + 3; v += 4) if (!free(...on(v))) return null
        // the one above builds it
        if (sign > 0 && onStreet(...on(u + 10), road)) return null
        if (onStreet(...on((begin + u) / 2), road)) return null
        return sign < 0 ? { foot: u + 1, crest: begin - 1, above: true } : { foot: begin - 1, crest: u + 1, above: false }
      }
      const all = stops.map(look)
      for (let i = 0; i < all.length; ) {
        let j = i
        while (j < all.length && all[j] && all[j]!.above === all[i]?.above) j++
        if (j - i > LONG) {
          const run = all.slice(i, j) as Found[]
          // the squares of the land make a saw of it: it keeps clear of the teeth and runs smoothly past them
          const past = (k: keyof Pick<Found, 'foot' | 'crest'>, out_: boolean) => {
            const pick = out_ ? Math.max : Math.min
            const wide = run.map((_, m) => pick(...run.slice(Math.max(0, m - 1), m + 2).map((f) => f[k])))
            return wide.map((_, m) => { const near = wide.slice(Math.max(0, m - 2), m + 3); return near.reduce((a, b) => a + b, 0) / near.length })
          }
          const { above } = run[0]
          const [f, c] = [past('foot', above), past('crest', !above)]
          const on = (m: number, u: number): Point => { const { p: [x, z], way: [dx, dz] } = stops[i + m]; return [x - dz * side * u, z + dx * side * u] }
          const [foot, crest] = [run.map((_, m) => on(m, f[m])), run.map((_, m) => on(m, c[m]))]
          out.push({ foot, crest, above, low: foot.map((p) => at(...p)), high: crest.map((p) => at(...p)) })
        }
        i = Math.max(j, i + 1)
      }
    }
  }
  return out
}

// ---------- level ground ----------
/** Where something stands, and the land is level under it. half, deep: how far, to its sides and its front. soft: how long it takes to get back to the hill. */
export type Flat = { x: number; z: number; half: number; deep: number; turn?: number; soft: number; high: number; /** What it takes to get up a hill to it, where that is more than down to it from one. */ up?: number; /** How long that may get for a gentle bank, where there is more to cut or to fill. */ easy?: number; /** What it is there for. */ key?: string; /** A home, which can stand on a foundation: next to a lower one the ground is as low as that. Nothing famous ever gives way. */ gives?: true }
/** How much further than itself the land has to be level around something that is turned so far, or one of the triangles it stands on would still lean: they lie square to the map, whichever way it looks. */
export const margin = (turn: number) => { const a = (turn * Math.PI) / 180; return CELL * (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a))) + 1 }
/** What of the land is level for a house: under its rooms, its decks, its steps and its shed. */
export function plotOf({ ZONES, HOUSE, SITE, PIT }: Pick<House, 'ZONES' | 'HOUSE' | 'SITE' | 'PIT'>, turn = 0): Pick<Flat, 'x' | 'z' | 'half' | 'deep'> {
  const all = [...ZONES.map((q) => q.outline), ...HOUSE.outside.map(([o]) => o), ...HOUSE.steps.map(([o]) => o), SITE.shed, PIT].flat()
  const [xs, zs] = [0, 1].map((k) => all.map((p) => p[k]))
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, half: (x1 - x0) / 2 + margin(turn), deep: (z1 - z0) / 2 + margin(turn) }
}
/** Something small that reaches into something large lies as high as that, or there would be a cliff through the floor of the large one. What was given its height keeps it, and so do shops in a row on a hill. */
export function agreed(all: Flat[]): Flat[] {
  const out: Flat[] = []
  for (const f of all) {
    const spots = [-1, -0.5, 0, 0.5, 1].flatMap((u) => [-1, -0.5, 0, 0.5, 1].map((v) => turned(f.x, f.z, f.turn ?? 0, [u * f.half, v * f.deep])))
    const on = f.up === undefined && out.find((o) => o.half * o.deep > 4 * f.half * f.deep && Math.hypot(o.x - f.x, o.z - f.z) < o.half + o.deep + f.half + f.deep && spots.some((p) => onFlat(o, ...p)))
    out.push(on ? { ...f, high: on.high } : f)
  }
  return out
}
/** Whether the level ground of two of them doesn't touch. */
export function apart(a: Flat, b: Flat): boolean {
  if (Math.hypot(a.x - b.x, a.z - b.z) > Math.hypot(a.half, a.deep) + Math.hypot(b.half, b.deep)) return true
  // two rectangles are apart if that shows along a side of either
  return [a.turn ?? 0, b.turn ?? 0].some((turn) => {
    const wide = (f: Flat) => { const t = (((f.turn ?? 0) - turn) * Math.PI) / 180; const [c, s] = [Math.abs(Math.cos(t)), Math.abs(Math.sin(t))]; return [f.half * c + f.deep * s, f.half * s + f.deep * c] }
    const [u, v] = turned(0, 0, -turn, [a.x - b.x, a.z - b.z])
    const [p, q] = [wide(a), wide(b)]
    return Math.abs(u) > p[0] + q[0] || Math.abs(v) > p[1] + q[1]
  })
}
const SHARED = 8 // feet: what two houses next to each other can be apart and still get one terrace
/**
 * Two houses so close that the level ground of one reaches into that of the other share one terrace, or the land would step up right at a
 * wall, and the wall with it. Whoever comes first says how high, and first of all whatever is level for good. Where the hill is too steep for
 * that each keeps its own height, or a whole street would end up on one: the lower one has the ground then, and the other a foundation (footing.ts).
 */
export function terraced(houses: Flat[], firm: Flat[]): Flat[] {
  const out: Flat[] = []
  for (const f of houses) {
    const by = [...firm, ...out].find((o) => Math.abs(o.high - f.high) <= SHARED && !apart(o, f))
    out.push(by ? { ...f, high: by.high } : f)
  }
  return out
}
/** Whether a spot is on the level part of it. */
export function onFlat(f: Flat, a: number, b: number) {
  const [u, v] = f.turn ? turned(0, 0, -f.turn, [a - f.x, b - f.z]) : [a - f.x, b - f.z]
  return Math.abs(u) <= f.half && Math.abs(v) <= f.deep
}
/** How far around it the land is another one. */
export const wayTo = (f: Flat) => Math.max(f.soft, f.up ?? 0, f.easy ?? 0)
/** Whether any of them has a say about the land at a spot. Most of it lies far from all of them. */
export function reaches(flat: Flat[], a: number, b: number): boolean {
  for (const f of flat) { const r = wayTo(f) + f.half + f.deep; if (Math.abs(a - f.x) < r && Math.abs(b - f.z) < r) return true }
  return false
}
const BANK = 7 // feet along for each foot up
/** Levels the land for some of them. sure: whether it is one of those itself there. much: how far they may go next to one. firm: what the land is level under already, which none of them may touch. */
export function flatten(h: number, flat: Flat[], a: number, b: number, much = 1, firm: Flat[] = []): { h: number; sure: boolean } {
  if (!reaches(flat, a, b)) return { h, sure: false }
  const from = (f: Flat) => {
    const [u, v] = f.turn ? turned(0, 0, -f.turn, [a - f.x, b - f.z]) : [a - f.x, b - f.z]
    return Math.hypot(Math.max(0, Math.abs(u) - f.half), Math.max(0, Math.abs(v) - f.deep))
  }
  const kept = firm.map(from)
  // two homes that are too close: what they both want lies as low as the lower one
  const lowest = (high: number) => flat.reduce((a, f) => (f.gives && f.high < a && from(f) === 0 ? f.high : a), high)
  if (kept.includes(0)) return { h: firm[kept.indexOf(0)].gives ? lowest(h) : h, sure: true }
  const near = flat.map((f) => {
    return { f, soft: f.up !== undefined ? f.soft + (f.up - f.soft) * Math.max(0, Math.min(1, (f.high - h) / 60)) : Math.max(f.soft, Math.min(f.easy ?? 0, Math.abs(f.high - h) * BANK)), far: from(f) }
  }).filter(({ far, soft }) => far < soft)
  // where two of them want to be level at once, the first gets it, and that is the home: its shed is a step from the house next door
  const sure = near.find((n) => n.far === 0)
  if (sure) return { h: sure.f.gives ? lowest(sure.f.high) : sure.f.high, sure: true }
  // each house keeps its own level, however close the next one is
  const wild = h
  for (const { f, far, soft } of near) {
    const k = far / soft
    h += much * (f.high - wild) * (1 - k * k * (3 - 2 * k)) * near.reduce((w, o) => (o.f === f ? w : w * (o.far / (o.far + far || 1))), kept.reduce((w, o) => w * (o / (o + far || 1)), 1))
  }
  return { h, sure: false }
}

/** Cuts a level shape along the squares of the land and their diagonals, so that it lies on the ground without a gap. Triangles in, triangles out. */
export function fitted(corners: number[], [ox, oz]: Point): number[] {
  const out: number[] = []
  const ways = [(x: number, _z: number) => (x - ox) / CELL, (_x: number, z: number) => (z - oz) / CELL, (x: number, z: number) => (x - ox + z - oz) / CELL]
  const cut = (q: Point[], way: number) => {
    if (way === 3) {
      for (let i = 1; i + 1 < q.length; i++) out.push(q[0][0], 0, q[0][1], q[i][0], 0, q[i][1], q[i + 1][0], 0, q[i + 1][1])
      return
    }
    const of = ways[way]
    let rest = q
    const last = Math.ceil(Math.max(...q.map((p) => of(...p))) - 1e-6) - 1
    for (let k = Math.floor(Math.min(...q.map((p) => of(...p))) + 1e-6) + 1; k <= last && rest.length > 2; k++) {
      const [low, high]: [Point[], Point[]] = [[], []]
      rest.forEach((p, i) => {
        const n = rest[(i + 1) % rest.length]
        const [s, t] = [of(...p) - k, of(...n) - k]
        if (s <= 0) low.push(p)
        if (s >= 0) high.push(p)
        if (s * t < 0) {
          const m: Point = [p[0] + ((n[0] - p[0]) * s) / (s - t), p[1] + ((n[1] - p[1]) * s) / (s - t)]
          low.push(m)
          high.push(m)
        }
      })
      if (low.length > 2) cut(low, way + 1)
      rest = high
    }
    if (rest.length > 2) cut(rest, way + 1)
  }
  for (let i = 0; i < corners.length; i += 9) cut([0, 3, 6].map((k): Point => [corners[i + k], corners[i + k + 2]]), 0)
  return out
}
