/**
 * Where one can go along the streets, and how traffic and people do it. Streets come in pieces, one tile at a time; pieces meet
 * where their corners lie on the same spot, also from one tile to the next.
 */
import type { Point } from '../home/plan'
import { type Arm, shows } from './signals'
import type { Road } from './tile'

/** A tile of streets, and where its corner is now. */
export type Piece = { at: Point; roads: Road[]; ways: Map<string, [road: number, corner: number][]> }
export type Step = { to: Point; width: number; kind: Road['kind']; /** Up on a bridge. */ over?: boolean }
const CELL = 8
const SAME = 2 // feet; neighboring tiles never fit together exactly

export function piece(roads: Road[], at: Point): Piece {
  const ways: Piece['ways'] = new Map()
  roads.forEach(({ line }, r) =>
    line.forEach(([x, z], i) => {
      const key = `${Math.floor(x / CELL)} ${Math.floor(z / CELL)}`
      const cell = ways.get(key)
      if (cell) cell.push([r, i])
      else ways.set(key, [[r, i]])
    }),
  )
  return { at, roads, ways }
}

/** Every way to go on from a corner. law: not against a street that goes only one way. */
export function onward(pieces: Piece[], [x, z]: Point, may: (kind: Road['kind'], round?: true) => boolean, law = false): Step[] {
  const out: Step[] = []
  for (const { at, roads, ways } of pieces) {
    const [u, v] = [x - at[0], z - at[1]]
    for (let i = Math.floor((u - SAME) / CELL); i <= Math.floor((u + SAME) / CELL); i++)
      for (let j = Math.floor((v - SAME) / CELL); j <= Math.floor((v + SAME) / CELL); j++)
        for (const [r, c] of ways.get(`${i} ${j}`) ?? []) {
          const { line, width, kind, over, one, round } = roads[r]
          if (!may(kind, round) || Math.hypot(line[c][0] - u, line[c][1] - v) > SAME) continue
          for (const n of [line[c - 1], line[c + 1]]) {
            if (!n || (law && one && (n === line[c + 1]) !== (one > 0))) continue
            const to: Point = [n[0] + at[0], n[1] + at[1]]
            if (Math.hypot(to[0] - x, to[1] - z) > 1 && !out.some((o) => Math.hypot(o.to[0] - to[0], o.to[1] - to[1]) < SAME)) out.push({ to, width, kind, over: !!over })
          }
        }
  }
  return out
}

/**
 * Lays the sidewalk of the map where it was measured. Along `true_` it follows that line; past its ends, over so many feet, it leads
 * back to where the map has it, so that it meets everybody else's without a step.
 */
export function measured(line: Point[], true_: Point[], reach = 14, ease = 50): Point[] {
  const parts = true_.slice(1).map((b, i) => ({ a: true_[i], b, long: Math.hypot(b[0] - true_[i][0], b[1] - true_[i][1]) }))
  const whole = parts.reduce((n, p) => n + p.long, 0)
  const near = ([x, z]: Point) => {
    let [best, from] = [{ far: Infinity, at: [0, 0] as Point, along: 0 }, 0]
    for (const { a, b, long } of parts) {
      const k = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / (long * long || 1)))
      const at: Point = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
      const far = Math.hypot(at[0] - x, at[1] - z)
      if (far < best.far) best = { far, at, along: from + long * k }
      from += long
    }
    return best
  }
  const fine = line.flatMap((p, i): Point[] => {
    if (!i) return [p]
    const q = line[i - 1]
    const n = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 5)
    const bits = Array.from({ length: n }, (_, k): Point => [q[0] + ((p[0] - q[0]) * (k + 1)) / n, q[1] + ((p[1] - q[1]) * (k + 1)) / n])
    // only as many points as it takes: where nothing is close it stays one straight piece
    return bits.some((b) => near(b).far <= reach) ? bits : [p]
  })
  return fine.map((p): Point => {
    const { far, at, along } = near(p)
    if (far > reach) return p
    const k = Math.max(0, Math.min(1, Math.min(along, whole - along) / ease))
    const much = k * k * (3 - 2 * k)
    return [p[0] + (at[0] - p[0]) * much, p[1] + (at[1] - p[1]) * much]
  })
}
export const drivable = (kind: Road['kind']) => kind === 'street' || kind === 'main'
/** People keep to streets and sidewalks. The lanes of a parking lot are for cars. */
export const walkable = (kind: Road['kind']) => kind !== 'lane'
/** On their way somewhere they don't go around a circle either: where the street stops they turn back. */
const strolled = (kind: Road['kind'], round?: true) => walkable(kind) && !round

/** Someone on the way: a car keeps to its lane, a person beside the street. side: 1 for the right of it, -1 for the left. */
export type Goer = { x: number; z: number; yaw: number; speed: number; from: Point; way: Step; next: Step | null; side: 1 | -1; person: boolean; waited: number; steer: number; /** How much of the usual speed. */ haste: number; /** How far its front end is from its middle. */ front?: number; /** Seconds at a red light, or behind somebody who is. */ queued?: number; /** The stop sign it is at, and for how long; -1 once it may go on. */ rest?: { id: string; for: number } }
/** Something not to run into. player: never gives way, so it is waited for as long as it takes. */
export type Thing = { x: number; z: number; r: number; player?: boolean; /** Waits at a red light, so nobody drives around it. */ patient?: boolean }
/** Where a car has to stop, or has to look. mid: the middle of the crossing. */
export type Halt = Arm & { id: string; mid: Point }

/** How far from the middle of the street someone goes. */
const beside = (g: Goer, { width, kind }: Step) => (g.person ? (kind === 'walk' ? 0 : width / 2 + 3.5) * g.side : width / 4)
const heading = (from: Point, to: Point): Point => {
  const l = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1
  return [(to[0] - from[0]) / l, (to[1] - from[1]) / l]
}
const bend = (a: Point, b: Point) => Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]))
const turnBy = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

function choose(pieces: Piece[], from: Point, at: Point, person: boolean, roll: () => number): Step | null {
  const ways = onward(pieces, at, person ? strolled : drivable, !person)
  const on = ways.filter((w) => Math.hypot(w.to[0] - from[0], w.to[1] - from[1]) > SAME)
  if (!on.length) return ways[0] ?? null
  const d = heading(from, at)
  // mostly straight on, now and then around a corner
  const weight = on.map((w) => 0.25 + Math.max(0, Math.cos(bend(d, heading(at, w.to)))) * 1.6)
  let k = roll() * weight.reduce((a, b) => a + b, 0)
  return on.find((_, i) => (k -= weight[i]) <= 0) ?? on[0]
}

/** Puts someone on a stretch of street, or returns null where there is none to go along. */
export function setOff(pieces: Piece[], from: Point, person: boolean, roll: () => number): Goer | null {
  const ways = onward(pieces, from, person ? strolled : drivable, !person)
  if (!ways.length) return null
  const way = ways[Math.floor(roll() * ways.length)]
  const g: Goer = { x: 0, z: 0, yaw: 0, speed: 0, from, way, next: null, side: roll() < 0.5 ? 1 : -1, person, waited: 0, steer: 0, haste: person && roll() < 0.25 ? 2.3 : 0.85 + roll() * 0.3 }
  const [dx, dz] = heading(from, way.to)
  const off = beside(g, way)
  ;[g.x, g.z] = [from[0] - dz * off, from[1] + dx * off]
  g.yaw = Math.atan2(-dx, -dz)
  g.next = choose(pieces, from, way.to, person, roll)
  return g
}

const LIMIT = { main: 48, street: 34, lane: 14, walk: 14 } // feet a second
/** Goes on for a moment. Where the streets end because nothing further is loaded it turns around: nobody ever vanishes from a street. */
export function go(g: Goer, pieces: Piece[], things: Iterable<Thing>, seconds: number, roll: () => number, halts: Halt[] = [], clock = 0): void {
  const t = Math.min(seconds, 0.1)
  let d = heading(g.from, g.way.to)
  let long = Math.hypot(g.way.to[0] - g.from[0], g.way.to[1] - g.from[1])
  let along = (g.x - g.from[0]) * d[0] + (g.z - g.from[1]) * d[1]
  const reach = g.person ? 2.5 : Math.max(9, g.speed * 0.45)
  const angle = g.next ? bend(d, heading(g.way.to, g.next.to)) : 0
  // cuts the corner a little rather than driving through the middle of it
  const early = g.person ? 1 : Math.min(long / 2, angle > 2.4 ? 12 : angle > 0.5 ? g.way.width * 0.35 : 1)
  for (let n = 0; along > long - early && n < 6; n++) {
    const at = g.way.to
    ;[g.from, g.way] = [at, g.next ?? { ...g.way, to: g.from }]
    g.next = choose(pieces, at, g.way.to, g.person, roll)
    d = heading(g.from, g.way.to)
    long = Math.hypot(g.way.to[0] - g.from[0], g.way.to[1] - g.from[1])
    along = (g.x - g.from[0]) * d[0] + (g.z - g.from[1]) * d[1]
    if (long > 12) break
  }
  // out around something that stands in the lane and won't move
  const off = beside(g, g.way) - (!g.person && g.waited > 4 ? 9.5 : 0)
  const ahead = Math.min(long, Math.max(0, along) + reach)
  const [ax, az] = [g.from[0] + d[0] * ahead - d[1] * off, g.from[1] + d[1] * ahead + d[0] * off]
  const want = turnBy(g.yaw, Math.atan2(-(ax - g.x), -(az - g.z)))
  const most = g.person ? 5 * t : ((Math.max(g.speed, 3) / (Math.abs(want) > 2 ? 7 : g.speed < 16 ? 9 : 14)) * t)
  const turned = Math.max(-most, Math.min(most, want * Math.min(1, t * (g.person ? 6 : 5))))
  g.yaw += turned
  g.steer += ((t ? -turned / t / Math.max(g.speed, 4) : 0) * 9 - g.steer) * Math.min(1, t * 8)

  let speed = (g.person ? 4.2 : LIMIT[g.way.kind]) * g.haste
  if (!g.person) {
    if (angle > 0.5) speed = Math.min(speed, Math.sqrt(13 ** 2 + 2 * 9 * Math.max(0, long - early - along)))
    if (Math.abs(want) > 0.35) speed = Math.min(speed, 14)
  }
  const [fx, fz] = [-Math.sin(g.yaw), -Math.cos(g.yaw)]
  const [half, front] = g.person ? [0.8, 1.2] : [3.2, g.front ?? 8]
  let [held, behind] = [false, false]
  for (const o of things) {
    const [dx, dz] = [o.x - g.x, o.z - g.z]
    const far = dx * fx + dz * fz
    if (far <= 0 || far > 26 + g.speed * 1.7 || Math.abs(dz * fx - dx * fz) > half + o.r) continue
    if (!o.player && !o.patient && g.waited > 4) continue // two that wait for each other would wait forever
    const room = far - front - o.r - (g.person ? 0.5 : 5)
    const v = room <= 0 ? 0 : Math.sqrt(2 * 13 * room)
    if (v < speed) [speed, held, behind] = [v, true, !!o.patient]
  }
  if (!g.person) {
    let stop: string | null = null
    for (const h of halts) {
      const ahead = (h.at[0] - g.x) * h.way[0] + (h.at[1] - g.z) * h.way[1] - front
      const off = (g.z - h.at[1]) * h.way[0] - (g.x - h.at[0]) * h.way[1]
      if (ahead < -3 || ahead > 20 + g.speed * 2.2 || off < -h.left - 2 || off > h.right + 2 || fx * h.way[0] + fz * h.way[1] < 0.6) continue
      if (h.kind === 'stop') {
        stop = h.id
        if (g.rest?.id !== h.id) g.rest = { id: h.id, for: 0 }
        if (g.rest.for < 0) continue
        if (g.speed < 1.5 && ahead < 4) {
          g.rest.for += t
          let busy = false
          for (const o of things) if (Math.hypot(o.x - h.mid[0], o.z - h.mid[1]) < 24) busy = true
          if (g.rest.for > (busy ? 4 : 1.2)) { g.rest.for = -1; continue }
        }
      } else {
        const now = shows(h.late, clock)
        // whoever is too close to stop for amber drives on
        if (now === 'green' || (now === 'amber' && ahead < g.speed ** 2 / 22)) continue
        if (ahead < g.speed ** 2 / 60 - 1) continue
      }
      const v = ahead <= 0.6 ? 0 : Math.sqrt(2 * 11 * (ahead - 0.5))
      if (v < speed) [speed, held, behind] = [v, false, h.kind === 'lights']
    }
    if (g.rest && g.rest.id !== stop) g.rest = undefined
  }
  // a queue at a light is not in anybody's way, unless it never ends
  g.queued = behind && g.speed < 2 ? (g.queued ?? 0) + t : behind ? (g.queued ?? 0) : 0
  if (behind && g.queued < 60) held = false
  g.waited = held && g.speed < 1 ? g.waited + t : g.waited > 4 && g.waited < 8 ? g.waited + t : 0
  g.speed += Math.max(-30 * t, Math.min((g.person ? 8 : 9) * t, speed - g.speed))
  g.x += fx * g.speed * t
  g.z += fz * g.speed * t
}

/** Goes back the way it came. */
export function turnBack(g: Goer, pieces: Piece[], roll: () => number) {
  const at = g.way.to
  ;[g.from, g.way] = [at, { ...g.way, to: g.from }]
  g.next = choose(pieces, at, g.way.to, g.person, roll)
}

/** A corner of some street that is not too near and not too far, for someone to come from. */
export function somewhere(pieces: Piece[], [x, z]: Point, near: number, far: number, person: boolean, roll: () => number): Point | null {
  const may = person ? strolled : drivable
  for (let n = 0; n < 24 && pieces.length; n++) {
    const p = pieces[Math.floor(roll() * pieces.length)]
    const r = p.roads[Math.floor(roll() * p.roads.length)]
    if (!r || !may(r.kind, r.round)) continue
    const c = r.line[Math.floor(roll() * r.line.length)]
    const at: Point = [c[0] + p.at[0], c[1] + p.at[1]]
    const d = Math.hypot(at[0] - x, at[1] - z)
    if (d > near && d < far) return at
  }
  return null
}

/** The closest spot in the middle of a drivable street, and the corners on both sides of it. */
export function closest(pieces: Piece[], [x, z]: Point): { at: Point; ends: [Point, Point]; far: number } | null {
  let best: { at: Point; ends: [Point, Point]; far: number } | null = null
  for (const { at, roads } of pieces)
    for (const { line, kind } of roads)
      if (drivable(kind))
        for (let i = 0; i + 1 < line.length; i++) {
          const [a, b] = [line[i], line[i + 1]].map(([u, v]): Point => [u + at[0], v + at[1]])
          const [ex, ez] = [b[0] - a[0], b[1] - a[1]]
          const k = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1)))
          const on: Point = [a[0] + ex * k, a[1] + ez * k]
          const far = Math.hypot(on[0] - x, on[1] - z)
          if (!best || far < best.far) best = { at: on, ends: [a, b], far }
        }
  return best
}
const apart = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
/** How long a way is. */
export const longOf = (way: Point[]) => way.slice(1).reduce((n, p, i) => n + apart(way[i], p), 0)
/** What is left of a way for whoever is on it, or null for somebody who has left it. */
export function rest(way: Point[], [x, z]: Point, most = 130): Point[] | null {
  let [best, far, on] = [-1, most, [0, 0] as Point]
  for (let i = 0; i + 1 < way.length; i++) {
    const [a, [u, v]] = [way[i], way[i + 1]]
    const [ex, ez] = [u - a[0], v - a[1]]
    const k = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1)))
    const p: Point = [a[0] + ex * k, a[1] + ez * k]
    if (apart(p, [x, z]) < far) [best, far, on] = [i, apart(p, [x, z]), p]
  }
  return best < 0 ? null : [[x, z], on, ...way.slice(best + 1)]
}
/** The shortest way along the streets, as far as they are loaded. Empty when there is none. */
export function route(pieces: Piece[], from: Point, to: Point): Point[] {
  const [a, b] = [closest(pieces, from), closest(pieces, to)]
  if (!a || !b) return []
  if (a.ends.every((p, i) => apart(p, b.ends[i]) < SAME)) return [from, a.at, b.at, to]
  type Node = { at: Point; far: number; guess: number; by: Node | null; end?: boolean }
  const key = ([x, z]: Point) => `${Math.round(x / 3)} ${Math.round(z / 3)}`
  const open: Node[] = []
  const best = new Map<string, number>()
  const reach = (at: Point, by: Node | null, far: number) => {
    if (far >= (best.get(key(at)) ?? Infinity)) return
    best.set(key(at), far)
    open.push({ at, far, guess: far + apart(at, b.at), by })
  }
  for (const end of a.ends) reach(end, null, apart(a.at, end))
  for (let n = 0; open.length && n < 4000; n++) {
    let k = 0
    for (let i = 1; i < open.length; i++) if (open[i].guess < open[k].guess) k = i
    const [now] = open.splice(k, 1)
    if (now.end) {
      const line: Point[] = [to]
      for (let o: Node | null = now; o; o = o.by) line.unshift(o.at)
      return [from, a.at, ...line]
    }
    if (now.far > (best.get(key(now.at)) ?? Infinity)) continue
    if (b.ends.some((p) => apart(p, now.at) < SAME)) {
      const far = now.far + apart(now.at, b.at)
      open.push({ at: b.at, far, guess: far, by: now, end: true })
    }
    for (const { to: at } of onward(pieces, now.at, drivable)) reach(at, now, now.far + apart(at, now.at))
  }
  return []
}
