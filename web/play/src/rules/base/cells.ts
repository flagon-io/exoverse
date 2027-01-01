/**
 * The rooms that lines make: lines that cross and touch go in, and every closed shape between them comes out. This is why a room of a
 * home needs no outline of its own: whoever moves a wall moves the rooms beside it. internal/form does the same, in the same order.
 */
import type { Point } from '../home/plan'

export type Line = readonly [Point, Point]
/** A closed shape. holes: what stands inside of it by itself. */
export type Cell = { outline: Point[]; holes: Point[][] }

/** Closer than this is the same spot: an eighth of an inch. */
export const NEAR = 0.01
export const round = (v: number) => Math.floor(v * 1e4 + 0.5) / 1e4
export const areaOf = (q: Point[]) => q.reduce((s, [x, z], i) => { const [u, v] = q[(i + 1) % q.length]; return s + x * v - u * z }, 0) / 2

/** How far along a line a spot is, from 0 to 1, and how far off it. */
export function beside([ax, az]: Point, [bx, bz]: Point, [x, z]: Point): [along: number, off: number] {
  const [u, v] = [bx - ax, bz - az]
  const k = Math.max(0, Math.min(1, ((x - ax) * u + (z - az) * v) / (u * u + v * v || 1)))
  return [k, Math.hypot(x - ax - u * k, z - az - v * k)]
}
export function within(q: Point[], [x, z]: Point) {
  let odd = false
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
    const [[a, b], [c, d]] = [q[i], q[j]]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) odd = !odd
  }
  return odd
}
export const holds = (c: Cell, p: Point) => within(c.outline, p) && !c.holes.some((h) => within(h, p))
export const offEdge = (q: Point[], p: Point) => q.reduce((least, a, i) => Math.min(least, beside(a, q[(i + 1) % q.length], p)[1]), Infinity)

/** Corners that lie on a straight line say nothing. */
export function tidy(q: Point[]): Point[] {
  const out = [...q]
  for (let i = 0; i < out.length && out.length > 3; ) {
    const [a, b, c] = [out[(i + out.length - 1) % out.length], out[i], out[(i + 1) % out.length]]
    if (Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) < 1e-6 && (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) > 0) out.splice(i, 1)
    else i++
  }
  return out
}

/** Every closed shape between lines, and around: the outline of all that hangs together. */
export function cells(lines: readonly Line[]): { cells: Cell[]; around: Point[][] } {
  const spots: Point[] = []
  const spot = (p: Point) => {
    const i = spots.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < NEAR)
    return i < 0 ? spots.push(p) - 1 : i
  }
  for (const [a, b] of lines) { spot(a); spot(b) }
  lines.forEach(([a, b], i) => {
    for (const [c, d] of lines.slice(i + 1)) {
      const [ux, uz, vx, vz] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]]
      const cross = ux * vz - uz * vx
      if (Math.abs(cross) < 1e-9) continue
      const [s, t] = [((c[0] - a[0]) * vz - (c[1] - a[1]) * vx) / cross, ((c[0] - a[0]) * uz - (c[1] - a[1]) * ux) / cross]
      if (s > 0 && s < 1 && t > 0 && t < 1) spot([round(a[0] + ux * s), round(a[1] + uz * s)])
    }
  })
  const next: number[][] = spots.map(() => [])
  for (const [a, b] of lines) {
    const on = spots.map((p, i) => [i, ...beside(a, b, p)]).filter(([, , off]) => off < NEAR).sort((p, q) => p[1] - q[1] || p[0] - q[0])
    for (let k = 1; k < on.length; k++) {
      const [i, j] = [on[k - 1][0], on[k][0]]
      if (!next[i].includes(j)) { next[i].push(j); next[j].push(i) }
    }
  }
  // what leads nowhere closes nothing
  for (let i = 0; i < next.length; i++) for (let at = i; next[at].length === 1; ) {
    const [to] = next[at]
    next[at] = []
    next[to] = next[to].filter((o) => o !== at)
    at = to
  }
  next.forEach((all, i) => all.sort((p, q) => Math.atan2(spots[p][1] - spots[i][1], spots[p][0] - spots[i][0]) - Math.atan2(spots[q][1] - spots[i][1], spots[q][0] - spots[i][0])))
  const seen = new Set<string>()
  const [closed, around]: [Point[][], Point[][]] = [[], []]
  next.forEach((all, from) => {
    for (const to of all) {
      if (seen.has(`${from} ${to}`)) continue
      const ring: Point[] = []
      for (let [a, b] = [from, to]; !seen.has(`${a} ${b}`); ) {
        seen.add(`${a} ${b}`)
        ring.push(spots[a])
        const ways = next[b]
        ;[a, b] = [b, ways[(ways.indexOf(a) + ways.length - 1) % ways.length]]
      }
      const size = areaOf(ring)
      if (Math.abs(size) > 0.05) (size > 0 ? closed : around).push(tidy(ring))
    }
  })
  const out = closed.map((outline): Cell => ({ outline, holes: [] }))
  for (const ring of around) {
    const p = spotIn({ outline: ring, holes: [] })
    const [home] = out.filter((c) => areaOf(c.outline) > -areaOf(ring) + 0.05 && within(c.outline, p)).sort((a, b) => areaOf(a.outline) - areaOf(b.outline))
    // one that is only a part of the same shape has a side in common with it, and no room between
    if (home && ring.every((q) => offEdge(home.outline, q) > NEAR || within(home.outline, q))) home.holes.push(ring)
  }
  return { cells: out, around }
}

/** A spot in the middle of a shape, as far from its sides as it gets. */
export function spotIn(c: Cell): Point {
  const rings = [c.outline, ...c.holes]
  const zs = [...new Set(rings.flatMap((q) => q.map((p) => p[1])))].sort((a, b) => a - b)
  let [best, far]: [Point, number] = [c.outline[0], -1]
  for (let i = 1; i < zs.length; i++) {
    if (zs[i] - zs[i - 1] < 1e-6) continue
    const z = (zs[i] + zs[i - 1]) / 2
    const xs = rings.flatMap((q) => q.flatMap(([a, b], k) => { const [d, e] = q[(k + 1) % q.length]; return b > z !== e > z ? [a + ((d - a) * (z - b)) / (e - b)] : [] })).sort((a, b) => a - b)
    for (let k = 1; k < xs.length; k += 2) {
      const p: Point = [(xs[k] + xs[k - 1]) / 2, z]
      const off = Math.min(...rings.map((q) => offEdge(q, p)))
      if (off > far + 1e-9) [best, far] = [p, off]
    }
  }
  return [round(best[0]), round(best[1])]
}

/** One outline for a shape with holes, with a cut from its edge to each of them. */
export function whole(c: Cell): Point[] {
  let ring = c.outline
  const left = [...c.holes]
  while (left.length) {
    let best = { far: Infinity, hole: 0, i: 0, j: 0 }
    left.forEach((h, hole) => ring.forEach((p, i) => h.forEach((q, j) => {
      const far = Math.hypot(p[0] - q[0], p[1] - q[1])
      if (far < best.far - 1e-9 && [ring, ...left].every((r) => r.every((a, k) => !crosses(p, q, a, r[(k + 1) % r.length])))) best = { far, hole, i, j }
    })))
    if (best.far === Infinity) return ring
    const [h] = left.splice(best.hole, 1)
    ring = [...ring.slice(0, best.i + 1), ...h.slice(best.j), ...h.slice(0, best.j + 1), ...ring.slice(best.i)]
  }
  return ring
}
/** Whether two lines cross other than at their ends. */
function crosses(a: Point, b: Point, c: Point, d: Point) {
  const [ux, uz, vx, vz] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]]
  const cross = ux * vz - uz * vx
  if (Math.abs(cross) < 1e-9) return false
  const [s, t] = [((c[0] - a[0]) * vz - (c[1] - a[1]) * vx) / cross, ((c[0] - a[0]) * uz - (c[1] - a[1]) * ux) / cross]
  return s > 1e-6 && s < 1 - 1e-6 && t > -1e-6 && t < 1 + 1e-6
}
