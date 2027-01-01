/**
 * Cuts a shape out of a block: whatever is hard to say in boxes, like a skull, or somebody asleep who is half a mile long. One says how far
 * every spot is from the skin, less than nothing inside of it, and gets a skin with as few faces as its grain allows.
 */
import * as T from 'three'
import type { Corner, Solid } from '@/engine/paint/solid'

export type Far = (x: number, y: number, z: number) => number
export type Skin = { points: Float32Array; normals: Float32Array; index: Uint32Array }
/** Two shapes grown into each other, over so many feet. */
export const melt = (a: number, b: number, k: number) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * 0.25 }
/** The first without the second. */
export const cut = (a: number, b: number, k = 0.01) => -melt(-a, b, k)
export const egg = (x: number, y: number, z: number, [a, b, c]: readonly [number, number, number], [w, h, d]: readonly [number, number, number]) => {
  const [p, q, r] = [(x - a) / w, (y - b) / h, (z - c) / d]
  const l = Math.hypot(p, q, r)
  return l < 1e-6 ? -Math.min(w, h, d) : (l * (l - 1)) / Math.hypot(p / w, q / h, r / d)
}
/** A limb: thick at one end, and as thick as said at the other. */
export const limb = (x: number, y: number, z: number, a: Corner, b: Corner, r: number, s = r) => {
  const [bx, by, bz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const u = Math.max(0, Math.min(1, ((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz)))
  return Math.hypot(x - a[0] - bx * u, y - a[1] - by * u, z - a[2] - bz * u) - (r + (s - r) * u)
}

/** cell: how large a face may be. */
export function carve(far: Far, low: Corner, high: Corner, cell: number): Skin {
  const [nx, ny, nz] = [0, 1, 2].map((i) => Math.ceil((high[i] - low[i]) / cell) + 1)
  const v = new Float32Array(nx * ny * nz)
  // where it is far off nothing has to be measured finely: the next few spots can't be on the skin
  for (let k = 0, o = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, o++) v[o] = far(low[0] + i * cell, low[1] + j * cell, low[2] + k * cell)
  const [sx, sy] = [1, nx]
  const sz = nx * ny
  const seat = new Int32Array(v.length).fill(-1)
  const points: number[] = []
  const corner = [0, sx, sy, sx + sy, sz, sz + sx, sz + sy, sz + sx + sy]
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = i + j * sy + k * sz
    let inside = 0
    for (let c = 0; c < 8; c++) if (v[o + corner[c]] < 0) inside++
    if (!inside || inside === 8) continue
    let [x, y, z, n] = [0, 0, 0, 0]
    for (const [a, b] of edges) {
      const [p, q] = [v[o + corner[a]], v[o + corner[b]]]
      if (p < 0 === q < 0) continue
      const u = p / (p - q)
      x += (a & 1) + ((b & 1) - (a & 1)) * u; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * u; z += (a >> 2) + ((b >> 2) - (a >> 2)) * u
      n++
    }
    seat[o] = points.length / 3
    points.push(low[0] + (i + x / n) * cell, low[1] + (j + y / n) * cell, low[2] + (k + z / n) * cell)
  }
  const index: number[] = []
  const quad = (a: number, b: number, c: number, d: number, turned: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (turned) index.push(a, c, b, b, c, d); else index.push(a, b, c, b, d, c) }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = i + j * sy + k * sz
    const s = v[o] < 0
    if (s !== v[o + sx] < 0) quad(seat[o - sy - sz], seat[o - sz], seat[o - sy], seat[o], !s)
    if (s !== v[o + sy] < 0) quad(seat[o - sx - sz], seat[o - sx], seat[o - sz], seat[o], !s)
    if (s !== v[o + sz] < 0) quad(seat[o - sx - sy], seat[o - sy], seat[o - sx], seat[o], !s)
  }
  const normals = new Float32Array(points.length)
  const e = cell * 0.4
  for (let i = 0; i < points.length; i += 3) {
    const [x, y, z] = [points[i], points[i + 1], points[i + 2]]
    const n = [far(x + e, y, z) - far(x - e, y, z), far(x, y + e, z) - far(x, y - e, z), far(x, y, z + e) - far(x, y, z - e)]
    const l = Math.hypot(...n) || 1
    normals.set([n[0] / l, n[1] / l, n[2] / l], i)
  }
  return { points: new Float32Array(points), normals, index: new Uint32Array(index) }
}
/** Puts it among everything else, in one color or in one for each spot. */
export function carved(q: Solid, s: Skin, color: T.Color | ((x: number, y: number, z: number) => T.Color)) {
  const [corners, colors, normals]: [Corner[], T.Color[], number[]] = [[], [], []]
  const flush = () => { if (corners.length) q.painted(corners.splice(0), colors.splice(0), normals.splice(0)) }
  for (let i = 0; i < s.index.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const o = s.index[i + k] * 3
      const p: Corner = [s.points[o], s.points[o + 1], s.points[o + 2]]
      corners.push(p)
      colors.push(typeof color === 'function' ? color(...p) : color)
      normals.push(s.normals[o], s.normals[o + 1], s.normals[o + 2])
    }
    // normals are kept by the triangle
    flush()
  }
}
