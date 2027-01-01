/**
 * Makes room in somebody's model for the home inside it: what lies in the rooms and their walls goes, and there is a hole wherever a door or a
 * window leads out. So one looks out of a real window, and the model stays the one thing that anybody sees from the street.
 */
import { ShapeUtils, Vector2 } from 'three'
import type { Part } from '../../base/glb'
import { type Block, type House, inside } from '../house'
import type { Point } from '../plan'

/** Something upright without dents, that nothing of the model stays in. */
type Prism = { q: Point[]; low: number; high: number; box: [number, number, number, number] }
const prism = (q: Point[], low: number, high: number): Prism => {
  const turn = q.reduce((s, [x, z], i) => { const [u, v] = q[(i + 1) % q.length]; return s + x * v - u * z }, 0)
  return { q: turn < 0 ? q.toReversed() : q, low, high, box: [Math.min(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[0])), Math.max(...q.map((p) => p[1]))] }
}
/** A door or a window that leads out. a, b: its ends on the outside of its wall, so that the way out is at the right of whoever goes from one to the other on the plan. deep: how far the outside of the model is from there. */
export type Hole = { a: Point; b: Point; out: Point; low: number; high: number; deep: number; layer: Block['layer'] }

/** Every way out of a house, and every window. */
export function holesOf(house: Pick<House, 'BLOCKS' | 'DOORWAYS' | 'zone' | 'ZONES'>): Omit<Hole, 'deep'>[] {
  const room = (p: Point, y: number) => house.ZONES.some((r) => y > r.y - 0.5 && y < r.ceiling + 0.5 && inside(r.outline, ...p))
  // over a flight of stairs there is no floor, and a window all the same
  const indoors = (p: Point) => house.ZONES.some((r) => inside(r.outline, ...p))
  return [...house.DOORWAYS, ...house.BLOCKS.filter((b) => b.kind === 'glass' && !b.pane && !b.hidden)].flatMap((d) => {
    if (d.layer === 'ground' || d.layer === 'roofs' || d.outline.length !== 4) return []
    const [p, q, r, t] = d.outline
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]) >= Math.hypot(t[0] - p[0], t[1] - p[1])
    const sides: [Point, Point, Point][] = long ? [[p, q, t], [r, t, q]] : [[q, r, p], [t, p, r]]
    const y = (d.low + d.high) / 2
    return sides.flatMap(([a, b, across]) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (l < 0.8 || d.high - d.low < 0.8) return []
      let out: Point = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]
      if (out[0] * (across[0] - a[0]) + out[1] * (across[1] - a[1]) > 0) out = [-out[0], -out[1]]
      const mid: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      if (room([mid[0] + out[0] * 0.9, mid[1] + out[1] * 0.9], y) || !indoors([mid[0] - out[0] * 1.2, mid[1] - out[1] * 1.2])) return []
      // a pane is thinner than its wall, so its hole begins a little further out
      return [{ a, b, out, low: d.low, high: d.high, layer: d.layer }]
    })
  })
}

/** How far out the model is in front of a hole, or 0 where there is nothing of it. */
function depth(parts: Pick<Part, 'corners' | 'triangles'>[], { a, b, out, low, high }: Omit<Hole, 'deep'>): number {
  const REACH = 4
  const found: number[] = []
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  const [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  const box = [Math.min(a[0], b[0]) - REACH, Math.min(a[1], b[1]) - REACH, Math.max(a[0], b[0]) + REACH, Math.max(a[1], b[1]) + REACH]
  // the model in the measures of the hole: along it, up, and out
  const near: number[] = []
  for (const { corners: c, triangles: t } of parts) for (let i = 0; i < t.length; i += 3) {
    const v = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3]
    if (v.every((o) => c[o] < box[0]) || v.every((o) => c[o] > box[2]) || v.every((o) => c[o + 2] < box[1]) || v.every((o) => c[o + 2] > box[3]) || v.every((o) => c[o + 1] < low) || v.every((o) => c[o + 1] > high)) continue
    for (const o of v) { const [x, z] = [c[o] - a[0], c[o + 2] - a[1]]; near.push(x * ux + z * uz, c[o + 1], x * out[0] + z * out[1]) }
  }
  for (const k of [0.12, 0.5, 0.88]) for (const m of [0.12, 0.5, 0.88]) {
    const [u, y] = [l * k, low + (high - low) * m]
    let first = Infinity
    for (let i = 0; i < near.length; i += 9) {
      const [p, q, d, r, s, e, w, h, f] = near.slice(i, i + 9)
      const area = (r - p) * (h - q) - (w - p) * (s - q)
      if (Math.abs(area) < 1e-6) continue
      const [n, o] = [((u - p) * (h - q) - (w - p) * (y - q)) / area, ((r - p) * (y - q) - (u - p) * (s - q)) / area]
      if (n < 0 || o < 0 || n + o > 1) continue
      const at = d + (e - d) * n + (f - d) * o
      if (at > -0.4 && at < first) first = at
    }
    if (first < REACH) found.push(first)
  }
  found.sort((p, q) => p - q)
  // one post or a flower box in front of it isn't the wall
  return found.length < 3 ? 0 : Math.max(0.05, found[Math.floor(found.length / 2)])
}

/** What has no place in the model, for it all to fit in: the rooms, their walls, and the way through every opening. */
export function room(house: House, parts: Pick<Part, 'corners' | 'triangles'>[]): { prisms: Prism[]; holes: Hole[] } {
  const holes = holesOf(house).map((h): Hole => ({ ...h, deep: depth(parts, h) }))
  const prisms: Prism[] = []
  for (const { outline, y, ceiling } of house.ZONES) {
    const at = outline.map(([x, z]) => new Vector2(x, z))
    for (const t of ShapeUtils.triangulateShape(at, [])) prisms.push(prism(t.map((i) => outline[i]), y - 0.9, ceiling + 0.2))
  }
  for (const b of house.BLOCKS) if (b.kind === 'wall' && b.outline.length === 4) prisms.push(prism(b.outline, b.low - 0.1, b.high + 0.1))
  for (const { a, b, out, low, high, deep } of holes) {
    if (!deep) continue
    const at = ([x, z]: Point, k: number): Point => [x + out[0] * k, z + out[1] * k]
    prisms.push(prism([at(a, -1), at(b, -1), at(b, deep + 0.7), at(a, deep + 0.7)], low, high))
  }
  return { prisms, holes }
}

type Poly = number[]
/** What is left of something flat beside a prism, in pieces without dents; it is x, y and z for each corner. each: 3 for faces, 2 for lines. */
function without(poly: Poly, { q, low, high, box }: Prism, line: boolean): Poly[] {
  let [x0, x1, y0, y1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity]
  for (let i = 0; i < poly.length; i += 3) { x0 = Math.min(x0, poly[i]); x1 = Math.max(x1, poly[i]); y0 = Math.min(y0, poly[i + 1]); y1 = Math.max(y1, poly[i + 1]); z0 = Math.min(z0, poly[i + 2]); z1 = Math.max(z1, poly[i + 2]) }
  if (x1 <= box[0] || x0 >= box[2] || z1 <= box[1] || z0 >= box[3] || y1 <= low || y0 >= high) return [poly]
  const out: Poly[] = []
  let left = poly
  const cut = (off: (x: number, y: number, z: number) => number) => {
    const n = left.length / 3
    const d = Array.from({ length: n }, (_, i) => off(left[i * 3], left[i * 3 + 1], left[i * 3 + 2]))
    if (d.every((v) => v <= 1e-6)) return true
    if (d.every((v) => v >= -1e-6)) return false
    const [keep, on]: [Poly, Poly] = [[], []]
    for (let i = 0; i < (line ? 1 : n); i++) {
      const j = (i + 1) % n
      const [a, b] = [left.slice(i * 3, i * 3 + 3), left.slice(j * 3, j * 3 + 3)]
      if (line) {
        const m = a.map((v, k) => v + ((b[k] - v) * d[i]) / (d[i] - d[j]))
        if (d[i] > 0) { keep.push(...a, ...m); on.push(...m, ...b) } else { on.push(...a, ...m); keep.push(...m, ...b) }
        break
      }
      ;(d[i] > 0 ? keep : on).push(...a)
      if (d[i] > 0 !== d[j] > 0) { const m = a.map((v, k) => v + ((b[k] - v) * d[i]) / (d[i] - d[j])); keep.push(...m); on.push(...m) }
    }
    const least = line ? 6 : 9
    if (keep.length >= least) out.push(keep)
    left = on
    return on.length >= least
  }
  // over it, under it, and beside each of its sides
  if (!cut((_, y) => y - high) || !cut((_, y) => low - y)) return [poly]
  for (let i = 0; i < q.length; i++) {
    const [a, b] = [q[i], q[(i + 1) % q.length]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (l < 1e-6) continue
    const [nx, nz] = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]
    if (!cut((x, _, z) => (x - a[0]) * nx + (z - a[1]) * nz)) return [poly]
  }
  return out
}

/** A part of a model as it is drawn: corners of triangles, and ends of lines, one after the other. */
export type Drawn = { color: string; faces: Float32Array; ink: Float32Array }
/** What is left of a model around all that. */
export function carved(parts: Pick<Part, 'color' | 'corners' | 'triangles' | 'lines'>[], prisms: Prism[]): Drawn[] {
  return parts.map(({ color, corners: c, triangles, lines }) => {
    const faces: number[] = []
    const ink: number[] = []
    const go = (poly: Poly, line: boolean) => {
      let all = [poly]
      for (const p of prisms) { if (!all.length) break; all = all.flatMap((o) => without(o, p, line)) }
      return all
    }
    for (let i = 0; i < triangles.length; i += 3) for (const p of go([0, 1, 2].flatMap((k) => { const v = triangles[i + k] * 3; return [c[v], c[v + 1], c[v + 2]] }), false))
      for (let k = 6; k + 2 < p.length; k += 3) faces.push(p[0], p[1], p[2], p[k - 3], p[k - 2], p[k - 1], p[k], p[k + 1], p[k + 2])
    if (lines) for (let i = 0; i < lines.length; i += 2) for (const p of go([0, 1].flatMap((k) => { const v = lines[i + k] * 3; return [c[v], c[v + 1], c[v + 2]] }), true)) ink.push(...p)
    return { color, faces: new Float32Array(faces), ink: new Float32Array(ink) }
  })
}

/** A model where its home wants it. */
export function placed<P extends Pick<Part, 'corners'>>(parts: P[], { at = [0, 0, 0], turn = 0 }: { at?: [number, number, number]; turn?: number }): P[] {
  if (!turn && !at.some(Boolean)) return parts
  const [cos, sin] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)]
  return parts.map((p) => {
    const corners = p.corners.slice()
    for (let i = 0; i < corners.length; i += 3) { const [x, z] = [corners[i], corners[i + 2]]; corners[i] = x * cos - z * sin + at[0]; corners[i + 1] += at[1]; corners[i + 2] = x * sin + z * cos + at[2] }
    return { ...p, corners }
  })
}
