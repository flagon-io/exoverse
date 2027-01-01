/**
 * Traffic lights and stop signs. The map has them as dots, now in the middle of a crossing and now where one stops before it, and says
 * nothing about whom they are for. In here the dots become crossings: who has to stop where, and who has green when.
 */
import { serverNow } from '../base/clock'
import type { Point } from '../home/plan'
import type { Road } from './tile'

/** A dot on the map. all: everybody has to stop there. */
export type Sign = { at: Point; kind: 'lights' | 'stop'; all?: true }
/** One way into a crossing. */
export type Arm = {
  kind: Sign['kind']
  /** Where one stops, in the middle of the street, and which way one goes there. */
  at: Point
  way: Point
  /** How far the lanes that come in reach to the left and to the right of that. */
  left: number
  right: number
  /** Where the pole stands. */
  pole: Point
  /** For lights: how much later than others they turn green, from 0 to 1 of a round. */
  late: number
}
export type Crossing = { at: Point; arms: Arm[]; /** What lies between the halves of its streets: pavement too, whatever the map leaves open there. */ floor?: Point[] }

/** Seconds from one green to the next, and how much of that is what. */
export const ROUND = 40
export const [GREEN, AMBER] = [0.4, 0.475]
/** What the lights show at a time in seconds. In land.ts the graphics card comes to the same. */
export function shows(late: number, seconds: number): 'green' | 'amber' | 'red' {
  const at = (((seconds / ROUND + late) % 1) + 1) % 1
  return at < GREEN ? 'green' : at < AMBER ? 'amber' : 'red'
}
/** The time that all lights go by: everybody sees the same ones green. */
export const lightTime = () => (serverNow() / 1000) % ROUND

const REACH = { lights: 130, stop: 100 } // feet from a crossing to a dot that belongs to it
const STEP = 2
const SIDEWALK = 9 // feet between a street and whoever stops before it
const apart = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1]
const offLine = (line: Point[], p: Point) => {
  let best = Infinity
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    const d: Point = [b[0] - a[0], b[1] - a[1]]
    const k = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (dot(d, d) || 1)))
    best = Math.min(best, Math.hypot(a[0] + d[0] * k - p[0], a[1] + d[1] * k - p[1]))
  }
  return best
}

type Way = { to: Node; road: Road; /** 1 to go there with the line of the street, -1 against it. */ along: 1 | -1 }
type Node = { at: Point; ways: Way[] }
/** The corners of all streets that cars use, and how they hang together. */
function net(roads: Road[]): Node[] {
  const nodes = new Map<string, Node>()
  const node = (at: Point) => { const key = at.map((v) => Math.round(v * 2)).join(); const n = nodes.get(key) ?? { at, ways: [] }; nodes.set(key, n); return n }
  for (const road of roads) {
    if (road.kind === 'walk' || road.over || road.soft) continue
    for (let i = 1; i < road.line.length; i++) {
      const [a, b] = [node(road.line[i - 1]), node(road.line[i])]
      if (a === b || a.ways.some((w) => w.to === b)) continue
      a.ways.push({ to: b, road, along: 1 })
      b.ways.push({ to: a, road, along: -1 })
    }
  }
  return [...nodes.values()]
}
const isStreet = (w: Way) => w.road.kind !== 'lane'
const closest = (nodes: Node[], p: Point) => nodes.reduce((best, n) => { const far = apart(n.at, p); return far < best.far ? { n, far } : best }, { n: null as Node | null, far: Infinity })

/** Out along a street from a crossing, straight on wherever there is a choice. */
function outward(from: Node, first: Way, long: number): { line: Point[]; nodes: Node[] } {
  const nodes = [from, first.to]
  let far = apart(from.at, first.to.at)
  while (far < long) {
    const [a, b] = nodes.slice(-2)
    const l = apart(a.at, b.at) || 1
    const d: Point = [(b.at[0] - a.at[0]) / l, (b.at[1] - a.at[1]) / l]
    const on = b.ways.filter((w) => !nodes.includes(w.to)).map((w) => { const m = apart(b.at, w.to.at) || 1; return { w, straight: dot(d, [(w.to.at[0] - b.at[0]) / m, (w.to.at[1] - b.at[1]) / m]) } }).sort((p, q) => q.straight - p.straight)[0]
    if (!on || on.straight < 0.5) break
    nodes.push(on.w.to)
    far += apart(b.at, on.w.to.at)
  }
  return { line: nodes.map((n) => n.at), nodes }
}
/** A spot some feet along a line, and which way the line goes there. */
function walk(line: Point[], feet: number): { at: Point; way: Point } | null {
  let left = feet
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    const l = apart(a, b)
    if (l < 0.01) continue
    const way: Point = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
    if (left <= l) return { at: [a[0] + way[0] * left, a[1] + way[1] * left], way }
    left -= l
  }
  return null
}

/** Who knows the best spot for a pole around here: to the right of a line, beside every street, and no further to the side or on than it has to be. */
const spots = (roads: Road[]) => (at: Point) => {
  const close = roads.filter((r) => r.kind !== 'walk' && !r.over && offLine(r.line, at) < 300)
  return (side: (v: number, u: number) => Point, from: number, near: number, far: number): Point | null => {
    let best = { q: null as Point | null, cost: Infinity }
    for (let v = 0; v <= 40; v += STEP) for (let u = near; u < far; u += STEP) {
      const cost = v * 2.5 + u - near
      if (cost >= best.cost) break
      const q = side(from + v, u)
      if (close.every((r) => offLine(r.line, q) > r.width / 2 + 3.4)) best = { q, cost }
    }
    return best.q
  }
}

/**
 * The crossings that have lights or signs. mine: whether this piece of the map answers for one at a spot, so that none is there twice.
 * roads: with those of the next tiles.
 */
export function crossings(roads: Road[], signs: Sign[], mine: (p: Point) => boolean): Crossing[] {
  if (!signs.length) return []
  const free = spots(roads)
  const nodes = net(roads)
  const strong = nodes.filter((n) => n.ways.filter(isStreet).length > 2)
  const any = nodes.filter((n) => n.ways.length > 2)
  // whichever crossing is closest to a dot, and of a street and a parking lot only if there is no real one
  const found = new Set<Node>()
  const alone: Sign[] = []
  const of = signs.map((s) => {
    const [a, b] = [closest(strong, s.at), closest(any, s.at)]
    const best = b.far < a.far * 0.4 ? b : a
    if (best.far <= REACH[s.kind]) { found.add(best.n!); return best.n! }
    if (b.far <= REACH[s.kind]) { found.add(b.n!); return b.n! }
    alone.push(s)
    return null
  })
  // where the two halves of a wide street are crossed, it is one crossing for all that
  const split = (n: Node) => n.ways.some((w) => w.road.one)
  const goes = (n: Node, d: Point) => n.ways.some((w) => { const l = apart(n.at, w.to.at) || 1; return isStreet(w) && dot(d, [(w.to.at[0] - n.at[0]) / l, (w.to.at[1] - n.at[1]) / l]) > 0.94 })
  /** Whether a street runs straight through both, side by side. No two streets are that close, so it is one, also if the map says nothing of the kind. */
  const halves = (n: Node, o: Node) => {
    const l = apart(n.at, o.at)
    const d: Point = [-(o.at[1] - n.at[1]) / l, (o.at[0] - n.at[0]) / l]
    return n.ways.some((w) => w.to === o || apart(w.to.at, o.at) < 30 || w.to.ways.some((q) => q.to === o)) && [n, o].every((x) => goes(x, d) && goes(x, [-d[0], -d[1]]))
  }
  const groups: Node[][] = []
  const seen = new Set<Node>()
  for (const first of found) {
    if (seen.has(first)) continue
    const group = [first]
    seen.add(first)
    for (const n of group) for (const o of new Set([...strong, ...found])) if (!seen.has(o)) {
      const far = apart(n.at, o.at)
      if (far < 30 || (far < 90 && split(n) && split(o)) || (far < 120 && halves(n, o))) { seen.add(o); group.push(o) }
    }
    groups.push(group)
  }
  const out: Crossing[] = []
  for (const group of groups) {
    const at: Point = [group.reduce((n, g) => n + g.at[0], 0) / group.length, group.reduce((n, g) => n + g.at[1], 0) / group.length]
    if (!mine(at)) continue
    const own = signs.filter((_, i) => of[i] && group.includes(of[i]!))
    const lit = own.some((s) => s.kind === 'lights')
    const ways = group.flatMap((n) => n.ways.map((w) => ({ w, ...outward(n, w, 170) }))).filter((o) => {
      // what only leads from one half of the crossing to the other is inside of it
      const back = o.nodes.findIndex((n, i) => i > 0 && group.includes(n))
      return back < 0 || o.line.slice(1, back + 1).reduce((n, p, i) => n + apart(p, o.line[i]), 0) > 110
    })
    const paths = ways.map((o) => ({ ...o, way: walk(o.line, 12)?.way ?? walk(o.line, 0)!.way }))
    const widest = paths.reduce((a, b) => (b.w.road.width > a.w.road.width + 0.5 ? b : a), paths[0])
    if (!widest) continue
    const inner = group.flatMap((n) => n.ways.map((w) => ({ line: [n.at, w.to.at], road: w.road })))
    const all = [...paths.map((p) => ({ line: p.line, road: p.w.road })), ...inner]
    // the street that goes straight through has the right of way, if somebody has
    const through = (o: (typeof paths)[number]) => o.w.road.width >= widest.w.road.width - 4 && paths.some((p) => p !== o && p.w.road.width >= widest.w.road.width - 4 && dot(p.way, o.way) < -0.85)
    const minor = paths.some((p) => !through(p))
    const stops = new Set<(typeof paths)[number]>()
    if (!lit) for (const s of own) {
      const near = paths.map((p) => ({ p, far: offLine(p.line, s.at) })).sort((a, b) => a.far - b.far)[0]
      if (s.all) paths.forEach((p) => stops.add(p))
      else if (group.some((n) => apart(n.at, s.at) < 4)) paths.filter((p) => !minor || !through(p)).forEach((p) => stops.add(p))
      else if (near.far < 12) stops.add(near.p)
    }
    const main = widest.way
    const beside = free(at)
    // the same for everybody who sees it, and not the same at the next crossing
    const some = Math.round((Math.abs(Math.sin(Math.round(at[0] / 8) * 12.9898 + Math.round(at[1] / 8) * 78.233) * 43758.5453) % 1) * 8) / 8
    const arms = paths.flatMap((o): Arm[] => {
      const { road, along } = o.w
      if (!lit && !stops.has(o)) return []
      if (road.one && road.one === along) return [] // one only gets out here
      const cross = all.filter((p) => { const d = walk(p.line, 1)?.way ?? [0, 0]; return Math.abs(d[0] * o.way[1] - d[1] * o.way[0]) > 0.35 })
      const half = road.width / 2
      // of two halves that the map doesn't tell apart, one comes in on the right one
      const others = road.one ? [] : paths.filter((p) => p !== o && dot(p.way, o.way) > 0.94 && offLine([[p.line[0][0] - p.way[0] * 200, p.line[0][1] - p.way[1] * 200], [p.line[0][0] + p.way[0] * 200, p.line[0][1] + p.way[1] * 200]], o.line[0]) > 25)
      if (others.some((p) => (p.line[0][0] - o.line[0][0]) * o.way[1] - (p.line[0][1] - o.line[0][1]) * o.way[0] > 0)) return []
      const [left, right] = [road.one || others.length ? half : 0, half]
      for (let far = 8; far < 100; far += STEP) {
        const p = walk(o.line, far)
        if (!p) return []
        const way: Point = [-p.way[0], -p.way[1]]
        const side = (v: number, u = 0): Point => [p.at[0] - way[1] * v + way[0] * u, p.at[1] + way[0] * v + way[1] * u]
        if (cross.some((c) => [-left, right].some((v) => offLine(c.line, side(v)) < c.road.width / 2 + SIDEWALK))) continue
        // beside every street, also where one gets wider or another comes in. Lights hang on the far side, or one couldn't see them from the line
        const pole = beside(side, right + 4.5, lit ? far : 0, lit ? far + 110 : 14)
        if (!pole) return []
        const straight = Math.abs(dot(main, o.way)) > 0.707
        return [{ kind: lit ? 'lights' : 'stop', at: p.at, way, left, right, pole, late: lit ? (some + (straight ? 0 : 0.5)) % 1 : 0 }]
      }
      return []
    })
    const floor = group.length > 3 ? group.map((n) => n.at).sort((a, b) => Math.atan2(a[1] - at[1], a[0] - at[0]) - Math.atan2(b[1] - at[1], b[0] - at[0])) : undefined
    if (arms.length) out.push({ at, arms, ...(floor && { floor }) })
  }
  // and lights with no crossing at all, for people who want to get over the street
  for (const s of alone) {
    if (s.kind !== 'lights' || !mine(s.at) || out.some((c) => apart(c.at, s.at) < 60)) continue
    const road = roads.filter((r) => r.kind !== 'walk' && !r.over && offLine(r.line, s.at) < 4).sort((a, b) => b.width - a.width)[0]
    if (!road) continue
    const i = road.line.slice(1).map((p, k) => offLine([road.line[k], p], s.at)).reduce((best, far, k, q) => (far < q[best] ? k : best), 0)
    const [a, b] = [road.line[i], road.line[i + 1]]
    const l = apart(a, b) || 1
    const half = road.width / 2
    const arms = ([1, -1] as const).filter((k) => !road.one || road.one === k).flatMap((k): Arm[] => {
      const way: Point = [((b[0] - a[0]) / l) * k, ((b[1] - a[1]) / l) * k]
      const pole = free(s.at)((v, u) => [s.at[0] + way[0] * u - way[1] * v, s.at[1] + way[1] * u + way[0] * v], half + 4.5, 14, 60)
      if (!pole) return []
      return [{ kind: 'lights', at: [s.at[0] - way[0] * 10, s.at[1] - way[1] * 10], way, left: road.one ? half : 0, right: half, pole, late: 0 }]
    })
    if (arms.length) out.push({ at: s.at, arms })
  }
  return out
}
