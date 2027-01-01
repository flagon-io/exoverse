/**
 * Carving: a shape is said as how far any spot is from it (below zero is inside), put together from a few balls and bars that melt into each
 * other, and then a skin is laid on it, spot by spot. For what no box or cylinder will do: faces, cloth, hills.
 */
import * as T from 'three'
import type { Corner, Solid } from '@/engine/paint/solid'

export type Shape = (x: number, y: number, z: number) => number
const { hypot, max, min, abs, sin, floor } = Math
/** A ball that is squeezed: how far, from how far off its middle, for its three radii. */
export function ell(x: number, y: number, z: number, a: number, b: number, c: number) {
  const k = hypot(x / a, y / b, z / c)
  return k < 1e-6 ? -min(a, b, c) : (k * (k - 1)) / hypot(x / (a * a), y / (b * b), z / (c * c))
}
/** A bar with round ends, from one spot to another, as thick as r at the first and s at the second. */
export function rod(x: number, y: number, z: number, [ax, ay, az]: Corner, [bx, by, bz]: Corner, r: number, s = r) {
  const [dx, dy, dz] = [bx - ax, by - ay, bz - az]
  const k = max(0, min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz || 1)))
  return hypot(x - ax - dx * k, y - ay - dy * k, z - az - dz * k) - r - (s - r) * k
}
/** A box with its edges taken off. */
export function block(x: number, y: number, z: number, a: number, b: number, c: number, r: number) {
  const [u, v, w] = [abs(x) - a + r, abs(y) - b + r, abs(z) - c + r]
  return hypot(max(u, 0), max(v, 0), max(w, 0)) + min(max(u, v, w), 0) - r
}
/** Both, melted into each other over so much. */
export const melt = (a: number, b: number, k: number) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25 }
/** The first without the second. */
export const dig = (a: number, b: number, k: number) => -melt(-a, b, k)
const hash = (i: number, j: number, k: number) => { const n = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return n - floor(n) }
/** Something between -1 and 1 that changes slowly. */
export function rough(x: number, y: number, z: number) {
  const [i, j, k] = [floor(x), floor(y), floor(z)]
  const f = (v: number) => v * v * (3 - 2 * v)
  const [u, v, w] = [f(x - i), f(y - j), f(z - k)]
  const e = (a: number, b: number, t: number) => a + (b - a) * t
  const side = (n: number) => e(e(hash(i, j, n), hash(i + 1, j, n), u), e(hash(i, j + 1, n), hash(i + 1, j + 1, n), u), v)
  return e(side(k), side(k + 1), w) * 2 - 1
}
/** Where one gets into it on the way from a spot, no farther than so much. The way has to be a unit long. */
export function hit(f: Shape, from: Corner, way: Corner, far: number, step: number): Corner | null {
  const at = (d: number): Corner => [from[0] + way[0] * d, from[1] + way[1] * d, from[2] + way[2] * d]
  let was = 0
  for (let d = 0; d <= far; ) {
    const h = f(...at(d))
    if (h < 0) {
      let [a, b] = [was, d]
      for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (f(...at(m)) < 0) b = m; else a = m }
      return at((a + b) / 2)
    }
    was = d
    d += max(step, h * 0.7)
  }
  return null
}
/** Which way it faces there. */
export function facing(f: Shape, [x, y, z]: Corner, e: number): Corner {
  const [a, b, c, d] = [f(x + e, y - e, z - e), f(x - e, y - e, z + e), f(x - e, y + e, z - e), f(x + e, y + e, z + e)]
  const n: Corner = [a - b - c + d, -a - b + c + d, -a + b - c + d]
  const l = hypot(...n) || 1
  return [n[0] / l, n[1] / l, n[2] / l]
}
/** A sheet of spots, in rows, with what each faces. */
export type Skin = { wide: number; high: number; at: Corner[]; way: Corner[] }
export function skin(f: Shape, wide: number, high: number, ray: (i: number, j: number) => { from: Corner; way: Corner; far: number }, e: number): Skin {
  const [at, way]: [Corner[], Corner[]] = [[], []]
  for (let j = 0; j <= high; j++) for (let i = 0; i <= wide; i++) {
    const r = ray(i, j)
    const p = hit(f, r.from, r.way, r.far, e * 2) ?? [r.from[0] + r.way[0] * r.far, r.from[1] + r.way[1] * r.far, r.from[2] + r.way[2] * r.far]
    at.push(p)
    way.push(facing(f, p, e))
  }
  return { wide, high, at, way }
}
/** How much of the light from there gets to a spot, below zero for none: whatever is in the way, and the spot looking elsewhere. */
export function sunlit(f: Shape, p: Corner, n: Corner, l: Corner, far: number, off: number) {
  const face = n[0] * l[0] + n[1] * l[1] + n[2] * l[2]
  let free = 1
  for (let t = off * 2; t < far; ) {
    const h = f(p[0] + n[0] * off + l[0] * t, p[1] + n[1] * off + l[1] * t, p[2] + n[2] * off + l[2] * t)
    free = min(free, (h * 5) / t)
    if (free < -0.5) break
    t += max(off, h * 0.8)
  }
  return min((face - 0.1) * 2, free)
}
/** How open it is around a spot: 1 on something round or flat, less in a corner, 0 in a hole. */
export const openness = (f: Shape, p: Corner, n: Corner, r: number) => [0.35, 0.7, 1].reduce((sum, k) => sum + min(1, max(0, f(p[0] + n[0] * r * k, p[1] + n[1] * r * k, p[2] + n[2] * r * k) / (r * k))) / 3, 0)

/** What was cut loose from a sheet: its corners in the finished thing, and the cut, a piece at a time. */
export type Loose = { corners: number[]; seam: [Corner, Corner][] }
type Cut = { at: Corner; way: Corner; tones: number[] }
const between = (p: Cut, q: Cut, k: number): Cut => {
  const e = (a: Corner, b: Corner) => [0, 1, 2].map((n) => a[n] + (b[n] - a[n]) * k) as Corner
  return { at: e(p.at, q.at), way: e(p.way, q.way), tones: p.tones.map((a, n) => a + (q.tones[n] - a) * k) }
}
/** The part of a face where a tone is above zero, and the part where it is below. */
function split(face: Cut[], n: number): [Cut[], Cut[]] {
  const [over, under]: [Cut[], Cut[]] = [[], []]
  face.forEach((p, i) => {
    const q = face[(i + 1) % face.length]
    ;(p.tones[n] >= 0 ? over : under).push(p)
    if (p.tones[n] >= 0 !== q.tones[n] >= 0) { const m = between(p, q, p.tones[n] / (p.tones[n] - q.tones[n])); over.push(m); under.push(m) }
  })
  return [over, under]
}
/**
 * Lays a sheet into a solid. move: from its own measure to where it is. turn: the same for which way it faces, for what is round; without it, it is in facets.
 * tones: for each spot how light it is, once for the shade and once for the depth of it, and maybe whether it is made of the first kind of thing or the second, and whether it stays (above zero) or can move by itself. Faces are cut where those pass zero, so that a shadow has a clean edge however wide the net is.
 */
export function lay(s: Solid, k: Skin, color: (i: number, j: number, mid: Corner, tone: number, kind: number) => T.Color | null, move: (p: Corner) => Corner = (p) => p, turn: ((n: Corner) => Corner) | null = null, tones?: (n: number) => number[]): Loose {
  const out: Loose = { corners: [], seam: [] }
  const all = k.at.map((p, n): Cut => ({ at: move(p), way: turn ? turn(k.way[n]) : k.way[n], tones: tones?.(n) ?? [] }))
  for (let j = 0; j < k.high; j++) for (let i = 0; i < k.wide; i++) {
    const q = [j * (k.wide + 1) + i, j * (k.wide + 1) + i + 1, (j + 1) * (k.wide + 1) + i + 1, (j + 1) * (k.wide + 1) + i]
    const mid = [0, 1, 2].map((n) => (k.at[q[0]][n] + k.at[q[2]][n]) / 2) as Corner
    // cut along its shorter diagonal, or noses get teeth
    const far = (a: number, b: number) => hypot(all[a].at[0] - all[b].at[0], all[a].at[1] - all[b].at[1], all[a].at[2] - all[b].at[2])
    const six = far(q[0], q[2]) <= far(q[1], q[3]) ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[1], q[3], q[1], q[2], q[3]]
    for (const three of [six.slice(0, 3), six.slice(3)]) {
      const face = three.map((v) => all[v])
      const [stays, loose] = face[0].tones.length > 3 ? split(face, 3) : [face, []]
      if (stays.length && loose.length) stays.forEach((p, n) => { const q = stays[(n + 1) % stays.length]; if (abs(p.tones[3]) < 1e-9 && abs(q.tones[3]) < 1e-9 && hypot(p.at[0] - q.at[0], p.at[1] - q.at[1], p.at[2] - q.at[2]) > 1e-4) out.seam.push([p.at, q.at]) })
      for (const whole of [stays, loose]) {
        const parts = (face[0].tones.length > 2 ? split(whole, 2) : [whole]).flatMap((some, kind) => {
          const [light, shade] = tones && some.length ? split(some, 0) : [some, []]
          const [dim, deep] = shade.length ? split(shade, 1) : [[], []]
          return [light, dim, deep].map((part, tone) => ({ part, tone, kind }))
        })
        parts.forEach(({ part, tone, kind }) => {
          const c = part.length > 2 && color(i, j, mid, tone, kind)
          if (!c) return
          for (let n = 1; n < part.length - 1; n++) {
            const own = [part[0], part[n], part[n + 1]]
            if (whole === loose) { const first = s.size * 3; out.corners.push(first, first + 1, first + 2) }
            if (turn) s.painted(own.map((o) => o.at), [c, c, c], own.flatMap((o) => o.way))
            else s.triangles(own.map((o) => o.at), c)
          }
        })
      }
    }
  }
  return out
}
