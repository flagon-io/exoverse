/**
 * Bridges. A road over a bridge doesn't follow the land: it goes straight from bank to bank, a little higher in the middle. The
 * two banks are all that is known here; how high they lie is only found out when it is drawn or walked on, since better heights
 * may come in at any time.
 */
import type { Point } from '../home/plan'
import type { Road } from './tile'

/** The bridge a piece of road is on. */
export type Over = {
  /** Where the bridge begins and ends. */
  ends: [Point, Point]
  /** How high over the land it is there already, where one bridge goes on into another. */
  high: [number, number]
  /** For each corner of the road, how much of the bridge lies behind it, from 0 to 1. */
  part: number[]
  /** How much higher the middle is, and how long all of it is. */
  rise: number
  long: number
}
/** A piece of bridge to stand on, with its railings. */
export type Deck = { line: Point[]; over: Over; half: number; rails: [Point, Point][]; /** A flight of stairs that stands on the ground, and nothing one could be under. It ends where its line does, and a turn between two of them is as round as it is wide. */ stairs?: 'flight' | 'turn' }

/** A road on a bridge as the map has it, before anybody knows which of them belong together. a, b: names of the spots where it ends. */
export type Way = { a: string; b: string; line: Point[]; /** Whether it was cut off at the edge of the map there. */ cut?: [boolean, boolean] }
const length = (line: Point[]) => line.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0)
const HIGH = 16 // feet over the ground where bridges meet in the air

/** Joins ways that go on into each other, and tells of each where on the whole bridge it lies. */
export function spans(ways: Way[]): Over[] {
  const at = new Map<string, number[]>()
  ways.forEach((w, i) => { for (const k of [w.a, w.b]) at.set(k, [...(at.get(k) ?? []), i]) })
  const out: Over[] = []
  const done = new Set<number>()
  /** Follows a bridge from one of its ways out over an end of it. */
  const follow = (from: number, end: 'a' | 'b') => {
    const all: { i: number; back: boolean }[] = []
    let [i, spot] = [from, ways[from][end]]
    for (;;) {
      const on = at.get(spot)!.filter((k) => k !== i)
      if (on.length !== 1 || on[0] === from || done.has(on[0]) || all.some((o) => o.i === on[0])) break
      i = on[0]
      const back = ways[i].b === spot
      all.push({ i, back })
      spot = back ? ways[i].a : ways[i].b
    }
    return { all, spot }
  }
  ways.forEach((_, i) => {
    if (done.has(i)) return
    const [before, after] = [follow(i, 'a'), follow(i, 'b')]
    // as seen from its beginning, so what comes before is turned around
    const chain = [...before.all.toReversed().map((o) => ({ i: o.i, back: !o.back })), { i, back: false }, ...after.all]
    const long = chain.reduce((sum, o) => sum + length(ways[o.i].line), 0) || 1
    const corner = (o: { i: number; back: boolean }, last: boolean) => { const { line } = ways[o.i]; return last !== o.back ? line.at(-1)! : line[0] }
    const cutAt = (o: { i: number; back: boolean }, last: boolean) => !!ways[o.i].cut?.[last !== o.back ? 1 : 0]
    const [first, last] = [chain[0], chain.at(-1)!]
    const air = (spot: string, cut: boolean) => (cut || at.get(spot)!.length > 1 ? Math.min(HIGH, long * 0.07) : 0)
    const high: [number, number] = [air(before.spot, cutAt(first, false)), air(after.spot, cutAt(last, true))]
    const over = { ends: [corner(first, false), corner(last, true)] as [Point, Point], high, rise: Math.min(14, long * 0.03) * (1 - Math.max(...high) / 24), long }
    let gone = 0
    for (const o of chain) {
      const { line } = ways[o.i]
      const own = length(line)
      let u = 0
      out[o.i] = { ...over, part: line.map((p, k) => {
        if (k) u += Math.hypot(p[0] - line[k - 1][0], p[1] - line[k - 1][1])
        return (gone + (o.back ? own - u : u)) / long
      }) }
      gone += own
      done.add(o.i)
    }
  })
  return out
}

/** How high the road is over the straight line from bank to bank. */
export const arch = ({ high, rise }: Over, part: number) => high[0] + (high[1] - high[0]) * part + rise * Math.sin(Math.PI * part) ** 2
/** The closest spot on a line: how much of the bridge is behind it, and how far to the right of it one is. */
export function along(line: Point[], part: number[], x: number, z: number) {
  let best = { part: 0, across: Infinity, far: Infinity, way: [0, 0] as Point }
  for (let i = 0; i + 1 < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i], line[i + 1]]
    const [ex, ez] = [bx - ax, bz - az]
    const l = Math.hypot(ex, ez) || 1
    const k = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (l * l)))
    const far = Math.hypot(ax + ex * k - x, az + ez * k - z)
    if (far < best.far) best = { part: part[i] + (part[i + 1] - part[i]) * k, across: ((z - az) * ex - (x - ax) * ez) / l, far, way: [ex / l, ez / l] }
  }
  return best
}
/** Whether a road goes up on a bridge. */
export const aloft = (r: Road): r is Road & { over: Over } => !!r.over
