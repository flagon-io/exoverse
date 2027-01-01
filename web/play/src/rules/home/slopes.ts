/**
 * A roof over any outline: every edge sends a slope up over the house, all as steep as each other, and where they meet there are ridges,
 * hips and valleys. Found by moving the edges in at the same pace and watching where corners meet (the straight skeleton). An edge can
 * stand still instead: that makes a gable of it, or the side where a lower roof leans against a higher wall.
 * internal/form does the same, in the same order.
 */
import { areaOf, beside, cells, type Line, NEAR, offEdge, round, tidy } from '../base/cells'
import type { Plane, Point } from './plan'

/** Closer than this, corners have met. */
const MET = 1e-3
type Corner = { p: Point; /** The edge that begins here. */ e: number }
const add = (p: Point, v: Point, k: number): Point => [p[0] + v[0] * k, p[1] + v[1] * k]
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1]
const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]]
const far = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** The way each edge runs, and the way in from it. The outline goes around as cells() has them. */
const waysOf = (q: Point[]) => q.map((a, i) => { const b = q[(i + 1) % q.length]; const l = far(a, b); const d: Point = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { d, n: [-d[1], d[0]] as Point } })
type Ways = ReturnType<typeof waysOf>

/** What each edge covers, and nothing for one that stands still. Null: this one can't be worked out. */
export function skeleton(q: Point[], moves: boolean[]): { faces: (Point[] | null)[]; bones: Line[] } | null {
  const ways = waysOf(q)
  const pace = moves.map((m) => (m ? 1 : 0))
  const bones: Line[] = q.map((a, i) => [a, q[(i + 1) % q.length]])
  let loops: Corner[][] = [q.map((p, e) => ({ p, e }))]
  for (let round_ = 0; loops.length; round_++) {
    if (round_ > q.length * 6 + 12) return null
    let soon = Infinity
    const speeds: Point[][] = []
    for (const loop of loops) {
      const n = loop.length
      const v: Point[] = []
      for (let i = 0; i < n; i++) {
        const [a, b] = [loop[(i + n - 1) % n].e, loop[i].e]
        const [m, k] = [ways[a].n, ways[b].n]
        const cross = m[0] * k[1] - m[1] * k[0]
        if (Math.abs(cross) < 1e-6) {
          if (dot(m, k) < 0 || pace[a] !== pace[b]) return null
          v.push([m[0] * pace[a], m[1] * pace[a]])
        } else v.push([(pace[a] * k[1] - pace[b] * m[1]) / cross, (pace[b] * m[0] - pace[a] * k[0]) / cross])
      }
      speeds.push(v)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n
        const { d, n: into } = ways[loop[i].e]
        // an edge that is used up
        const less = dot(sub(v[j], v[i]), d)
        if (less < -1e-9) { const t = dot(sub(loop[j].p, loop[i].p), d) / -less; if (t > 1e-7) soon = Math.min(soon, t) }
        // a corner that runs into it
        for (let k = 0; k < n; k++) {
          if (k === i || k === j) continue
          const off = dot(sub(loop[k].p, loop[i].p), into)
          const by = dot(v[k], into) - pace[loop[i].e]
          if (by > -1e-9) continue
          const t = off / -by
          if (t < 1e-7 || t >= soon) continue
          const along = dot(sub(add(loop[k].p, v[k], t), add(loop[i].p, v[i], t)), d)
          if (along > -MET && along < dot(sub(add(loop[j].p, v[j], t), add(loop[i].p, v[i], t)), d) + MET) soon = t
        }
      }
    }
    if (soon === Infinity) return null
    loops = loops.flatMap((loop, l) => part(loop.map(({ p, e }, i) => {
      const to = add(p, speeds[l][i], soon)
      if (far(p, to) > 1e-9) bones.push([p, to])
      return { p: to, e }
    }), bones))
  }
  const all = cells(bones).cells
  if (all.length !== moves.filter(Boolean).length || all.some((c) => c.holes.length)) return null
  const faces = q.map((a, i) => {
    if (!moves[i]) return null
    const b = q[(i + 1) % q.length]
    const own = all.filter((c) => offEdge(c.outline, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) < NEAR)
    return own.length === 1 ? own[0].outline : null
  })
  return faces.some((f, i) => moves[i] && !f) || new Set(faces.filter(Boolean)).size !== all.length ? null : { faces, bones }
}
/** Takes a shape apart where it touches itself. What has no room left in it is a ridge. */
function part(loop: Corner[], bones: Line[]): Corner[][] {
  const n = loop.length
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (far(loop[i].p, loop[j].p) < MET) return [...part(loop.slice(i, j), bones), ...part([...loop.slice(j), ...loop.slice(0, i)], bones)]
  if (n > 2) for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
    const j = (k + 1) % n
    if (i === k || i === j || beside(loop[k].p, loop[j].p, loop[i].p)[1] > MET) continue
    return part([...loop.slice(0, k + 1), { p: loop[i].p, e: loop[k].e }, ...loop.slice(k + 1)], bones)
  }
  if (n > 2 && Math.abs(areaOf(loop.map((c) => c.p))) > 1e-4) return [loop]
  loop.forEach((c, i) => { const to = loop[(i + 1) % n].p; if (far(c.p, to) > 1e-9) bones.push([c.p, to]) })
  return []
}

/** Where two edges meet once both were moved out. */
function meeting(q: Point[], ways: Ways, out: number[], i: number): Point {
  const h = (i + q.length - 1) % q.length
  const [p, a, b] = [q[i], ways[h].n, ways[i].n]
  const cross = a[0] * b[1] - a[1] * b[0]
  if (Math.abs(cross) < 1e-6) return add(p, b, -out[i])
  const by: Point = [(-out[h] * b[1] + out[i] * a[1]) / cross, (-out[i] * a[0] + out[h] * b[0]) / cross]
  // a sharp corner would reach across the yard
  const [long, most] = [Math.hypot(...by), 3 * Math.max(out[h], out[i])]
  return add(p, by, long > most && long > 0 ? most / long : 1)
}
/** An outline with each of its edges moved out. */
export function grown(q: Point[], out: number[]): Point[] {
  const ways = waysOf(q)
  return q.map((_, i) => meeting(q, ways, out, i)).map(([x, z]) => [round(x), round(z)])
}

/** out: how far it hangs over at each edge. leans: edges against something higher. ends: the pieces of wall that close its gables, as x, z, foot and top. */
export type Cover = { faces: [Point[], Plane][]; ends: [number, number, number, number][][] }
/** The roof over an outline, from the height where it sits on the walls. Null: not this outline. */
export function slopes(outline: Point[], base: number, pitch: number, out: number[], leans: boolean[], gabled: boolean): Cover | null {
  const q = outline
  const n = q.length
  const ways = waysOf(q)
  let moves = leans.map((l) => !l)
  if (!moves.includes(true)) return null
  let made = skeleton(q, moves)
  if (gabled && made) {
    // where a slope ends in a point there can be a gable, but not at both sides of one corner
    const long = (i: number) => far(q[i], q[(i + 1) % n])
    const some = [...q.keys()].filter((i) => made!.faces[i] && tidy(made!.faces[i]!).length === 3).sort((a, b) => round(long(a)) - round(long(b)) || a - b)
    const ends = new Set<number>()
    for (const i of some) if (![i + n - 1, i + 1].some((k) => ends.has(k % n) || leans[k % n])) ends.add(i)
    const next = moves.map((m, i) => m && !ends.has(i))
    const better = ends.size && next.includes(true) ? skeleton(q, next) : null
    if (better) [made, moves] = [better, next]
  }
  if (!made) return null
  const slope = pitch / 12
  const planes = q.map((p, i): Plane => [base - slope * dot(ways[i].n, p), slope * ways[i].n[0], slope * ways[i].n[1]])
  const on = (i: number, p: Point) => beside(q[i], q[(i + 1) % n], p)[1] < NEAR
  const corner = (p: Point) => q.findIndex((c) => far(c, p) < NEAR)
  const faces = made.faces.flatMap((f, i): Cover['faces'] => {
    if (!f) return []
    const ring = f.flatMap((p, k): Point[] => {
      const c = corner(p)
      if (c === i) return [moves[(i + n - 1) % n] ? p : [], meeting(q, ways, out, c)].filter((o) => o.length) as Point[]
      if (c === (i + 1) % n) return [meeting(q, ways, out, c), moves[c] ? p : []].filter((o) => o.length) as Point[]
      const still = q.findIndex((_, e) => !moves[e] && out[e] > 0 && on(e, p))
      if (still < 0 || c >= 0) return [p]
      // the ridge goes on past the gable
      const from = [f[(k + 1) % f.length], f[(k + f.length - 1) % f.length]].find((o) => !on(still, o))
      if (!from) return [p]
      const way = sub(p, from)
      const by = dot(way, ways[still].n)
      return [Math.abs(by) < 1e-6 ? p : add(p, way, out[still] / -by)]
    })
    return [[tidy(ring).map(([x, z]) => [round(x), round(z)]), [round(planes[i][0]), planes[i][1], planes[i][2]]]]
  })
  const ends = q.flatMap((a, i): Cover['ends'] => {
    if (moves[i] || leans[i]) return []
    const b = q[(i + 1) % n]
    const spots = made!.faces.flatMap((f, e) => (f ?? []).filter((p) => on(i, p)).map((p) => ({ p, high: planes[e][0] + planes[e][1] * p[0] + planes[e][2] * p[1] })))
    const line = [{ p: a, high: base }, ...spots.filter(({ p }) => far(p, a) > NEAR && far(p, b) > NEAR).sort((u, v) => far(u.p, a) - far(v.p, a)), { p: b, high: base }]
    return [line.filter(({ p }, k) => !k || far(p, line[k - 1].p) > NEAR).map(({ p, high }) => [round(p[0]), round(p[1]), round(base), round(high)])]
  })
  return { faces, ends }
}
