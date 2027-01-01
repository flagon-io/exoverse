/**
 * Flesh: one skin over many bones. Tubes stuck into each other have an edge wherever they meet, and the pen draws a line there, so a thumb
 * looked screwed on. Here what belongs together runs into each other, and only what merely touches keeps its line.
 */
import * as T from 'three'
import type { Corner } from '@/engine/paint/solid'

/** A bone with flesh on it: from one joint to the next, and how thick it is at both. */
export type Bone = [a: Corner, b: Corner, ra: number, rb: number]
/** How far a spot is from it, and below 0 inside. */
function far(x: number, y: number, z: number, [a, b, ra, rb]: Bone) {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const [px, py, pz] = [x - a[0], y - a[1], z - a[2]]
  const long = dx * dx + dy * dy + dz * dz || 1e-9
  const t = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / long))
  return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - (ra + (rb - ra) * t)
}
/** The nearer of two, and where they are about as near they run into each other. */
const melt = (a: number, b: number, k: number) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * 0.25 }
/** root: the first bone of it grows out of the body, that softly. The rest of it only touches. */
export type Limb = { bones: Bone[]; root: number; joint?: number }
/** How far a spot is from a body and what grows out of it. The body is made of chains: the bones of one only touch, so that it is even all along, and the chains run into each other. */
export function fleshOf(body: Bone[][], soft: number, limbs: Limb[]) {
  const trunk = (x: number, y: number, z: number) => { let d = Infinity; for (const chain of body) { let near = Infinity; for (const b of chain) near = Math.min(near, far(x, y, z, b)); d = d === Infinity ? near : melt(d, near, soft) } return d }
  const limb = (x: number, y: number, z: number, { bones, joint = 0.03 }: Limb) => { let d = far(x, y, z, bones[0]); for (let i = 1; i < bones.length; i++) d = melt(d, far(x, y, z, bones[i]), joint); return d }
  return {
    at(x: number, y: number, z: number) {
      const t = trunk(x, y, z)
      let d = t
      for (const l of limbs) d = Math.min(d, melt(t, far(x, y, z, l.bones[0]), l.root), limb(x, y, z, l))
      return d
    },
    /** Whether a spot belongs to one of the limbs, and not to the body. */
    outer: (x: number, y: number, z: number) => limbs.some((l) => limb(x, y, z, l) < trunk(x, y, z)),
  }
}
/** A skin over it. step: how fine. It only looks where there can be a skin, so that a long arm costs no more than its surface. */
export function skin(at: (x: number, y: number, z: number) => number, low: Corner, high: Corner, step: number): T.BufferGeometry {
  const B = 6
  const n = low.map((l, i) => Math.ceil((high[i] - l) / step / B) * B)
  const points: number[] = []
  const index: number[] = []
  const known = new Map<number, number>()
  const key = (i: number, j: number, k: number) => (i * (n[1] + 2) + j) * (n[2] + 2) + k
  const value = (i: number, j: number, k: number) => { const q = key(i, j, k); let d = known.get(q); if (d === undefined) { d = at(low[0] + i * step, low[1] + j * step, low[2] + k * step); known.set(q, d) } return d }
  const corner = new Map<number, number>()
  /** The corner of the skin in this small cube: the middle of where it cuts the edges. */
  const vertex = (i: number, j: number, k: number) => {
    const q = key(i, j, k)
    const had = corner.get(q)
    if (had !== undefined) return had
    const v = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => value(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1)))
    const sum = [0, 0, 0]
    let many = 0
    for (let c = 0; c < 8; c++) for (const bit of [1, 2, 4]) {
      if (c & bit || v[c] < 0 === v[c | bit] < 0) continue
      const t = v[c] / (v[c] - v[c | bit])
      sum[0] += (c & 1) + (bit === 1 ? t : 0); sum[1] += ((c >> 1) & 1) + (bit === 2 ? t : 0); sum[2] += ((c >> 2) & 1) + (bit === 4 ? t : 0)
      many++
    }
    const id = points.length / 3
    points.push(low[0] + (i + sum[0] / many) * step, low[1] + (j + sum[1] / many) * step, low[2] + (k + sum[2] / many) * step)
    corner.set(q, id)
    return id
  }
  const reach = step * B * 0.9
  for (let bi = 0; bi < n[0]; bi += B) for (let bj = 0; bj < n[1]; bj += B) for (let bk = 0; bk < n[2]; bk += B) {
    if (Math.abs(at(low[0] + (bi + B / 2) * step, low[1] + (bj + B / 2) * step, low[2] + (bk + B / 2) * step)) > reach) continue
    for (let i = Math.max(1, bi); i < bi + B; i++) for (let j = Math.max(1, bj); j < bj + B; j++) for (let k = Math.max(1, bk); k < bk + B; k++) {
      const inside = value(i, j, k) < 0
      const quad = (a: number, b: number, c: number, d: number, turned: boolean) => (turned ? index.push(a, c, b, a, d, c) : index.push(a, b, c, a, c, d))
      if (inside !== value(i + 1, j, k) < 0) quad(vertex(i, j - 1, k - 1), vertex(i, j, k - 1), vertex(i, j, k), vertex(i, j - 1, k), !inside)
      if (inside !== value(i, j + 1, k) < 0) quad(vertex(i - 1, j, k - 1), vertex(i - 1, j, k), vertex(i, j, k), vertex(i, j, k - 1), !inside)
      if (inside !== value(i, j, k + 1) < 0) quad(vertex(i - 1, j - 1, k), vertex(i, j - 1, k), vertex(i, j, k), vertex(i - 1, j, k), !inside)
    }
  }
  const normals = new Float32Array(points.length)
  const e = step * 0.6
  for (let p = 0; p < points.length; p += 3) {
    const [x, y, z] = [points[p], points[p + 1], points[p + 2]]
    const [a, b, c] = [at(x + e, y, z) - at(x - e, y, z), at(x, y + e, z) - at(x, y - e, z), at(x, y, z + e) - at(x, y, z - e)]
    const l = Math.hypot(a, b, c) || 1
    normals.set([a / l, b / l, c / l], p)
  }
  return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3)).setAttribute('normal', new T.BufferAttribute(normals, 3)).setIndex(index)
}
/** Those faces of a skin for which that holds of their middle, and the others. */
export function parted(g: T.BufferGeometry, is: (x: number, y: number, z: number) => boolean): [T.BufferGeometry, T.BufferGeometry] {
  const [p, all] = [g.getAttribute('position'), g.getIndex()!]
  const two: [number[], number[]] = [[], []]
  for (let i = 0; i < all.count; i += 3) {
    const t = [all.getX(i), all.getX(i + 1), all.getX(i + 2)]
    const mid = (f: 'getX' | 'getY' | 'getZ') => (p[f](t[0]) + p[f](t[1]) + p[f](t[2])) / 3
    two[is(mid('getX'), mid('getY'), mid('getZ')) ? 0 : 1].push(...t)
  }
  return two.map((index) => g.clone().setIndex(index)) as [T.BufferGeometry, T.BufferGeometry]
}
