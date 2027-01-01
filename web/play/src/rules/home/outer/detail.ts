/**
 * What is only painted on a model becomes part of it: a clock on two large faces, or the windows of a tower. A face gets one color here,
 * so those whose picture changes over them are cut into smaller ones first. What they don't need goes again in thin.ts.
 */
import type { Worn } from '../../base/glb'
import type { Picture } from './bring'

/** A few spots all over a face: a large one shows more of the picture than its middle does. */
export const SPOTS = [[1, 1, 1], [4, 1, 1], [1, 4, 1], [1, 1, 4], [3, 3, 1], [3, 1, 3], [1, 3, 3]] as const
const DIFFERS = 30 // of 255, how far a spot is from the average before it counts
const ROUNDS = 8

/** small: the length of an edge that is never cut. most: how many faces there may be. */
export function detailed(parts: Worn[], pictures: (Picture | null)[], small: number, most: number): Worn[] {
  const count = parts.reduce((n, p) => n + p.triangles.length / 3, 0)
  if (count > most / 2 || !parts.some((p) => p.on && p.picture !== undefined && pictures[p.picture])) return parts
  // corners by where they are, so that two faces next to each other are cut at the same spot, or there would be a gap
  const spots: number[] = []
  const known = new Map<string, number>()
  const fine = small / 20
  let [v, of, on, shades]: number[][] = [[], [], [], []]
  parts.forEach((p, n) => {
    const to = Array.from({ length: p.corners.length / 3 }, (_, i) => {
      const at = [0, 1, 2].map((k) => p.corners[i * 3 + k])
      const key = at.map((x) => Math.round(x / fine)).join()
      let id = known.get(key)
      if (id === undefined) { known.set(key, (id = spots.length / 3)); spots.push(...at) }
      return id
    })
    for (let i = 0; i < p.triangles.length; i++) {
      const c = p.triangles[i]
      v.push(to[c])
      if (i % 3 === 0) of.push(n)
      on.push(p.on?.[c * 2] ?? 0, p.on?.[c * 2 + 1] ?? 0)
      for (let k = 0; k < 3; k++) shades.push(p.shades?.[c * 3 + k] ?? 1)
    }
  })
  const far = (a: number, b: number) => Math.hypot(spots[a * 3] - spots[b * 3], spots[a * 3 + 1] - spots[b * 3 + 1], spots[a * 3 + 2] - spots[b * 3 + 2])
  const edge = (a: number, b: number) => Math.min(a, b) * 2 ** 26 + Math.max(a, b)
  const busy = (f: number) => {
    const p = parts[of[f]]
    const look = p.on && p.picture !== undefined ? pictures[p.picture] : null
    if (!look) return false
    const at = [0, 1, 2, 3, 4, 5].map((k) => on[f * 6 + k])
    // one that repeats, such as bricks, is no drawing of anything
    if (Math.max(at[0], at[2], at[4]) - Math.min(at[0], at[2], at[4]) > 1.5 || Math.max(at[1], at[3], at[5]) - Math.min(at[1], at[3], at[5]) > 1.5) return false
    const all = SPOTS.map(([a, b, c]) => look((at[0] * a + at[2] * b + at[4] * c) / (a + b + c), (at[1] * a + at[3] * b + at[5] * c) / (a + b + c)))
    return [0, 1, 2].some((k) => { const mean = all.reduce((s, c) => s + c[k], 0) / all.length; return all.some((c) => Math.abs(c[k] - mean) > DIFFERS) })
  }
  let look = Array.from({ length: count }, (_, f) => f)
  for (let round = 0; round < ROUNDS && look.length; round++) {
    const cut = new Map<number, number>()
    for (const f of look) {
      const t = [v[f * 3], v[f * 3 + 1], v[f * 3 + 2]]
      const long = [0, 1, 2].map((k) => far(t[k], t[(k + 1) % 3]))
      const least = Math.max(small, Math.max(...long) * 0.55)
      if (!long.some((l) => l > least) || !busy(f)) continue
      for (let k = 0; k < 3; k++) if (long[k] > least) cut.set(edge(t[k], t[(k + 1) % 3]), -1)
    }
    if (!cut.size || of.length + cut.size * 2 > most) break
    for (const key of cut.keys()) {
      const [a, b] = [Math.floor(key / 2 ** 26), key % 2 ** 26]
      cut.set(key, spots.length / 3)
      for (let k = 0; k < 3; k++) spots.push((spots[a * 3 + k] + spots[b * 3 + k]) / 2)
    }
    const [v2, of2, on2, shades2]: number[][] = [[], [], [], []]
    look = []
    for (let f = 0; f < of.length; f++) {
      const mid = [0, 1, 2].map((k) => cut.get(edge(v[f * 3 + k], v[f * 3 + ((k + 1) % 3)])))
      const n = mid.filter((m) => m !== undefined).length
      // turned so that the first side is cut, and with two of them the last one isn't
      const first = n === 1 ? mid.findIndex((m) => m !== undefined) : n === 2 ? (mid.indexOf(undefined) + 1) % 3 : 0
      const [a, b, c] = [first, (first + 1) % 3, (first + 2) % 3]
      // a corner of it, or 3 and up: the middle of the side that begins at that one
      const [ab, bc, ca] = [3 + a, 3 + b, 3 + c]
      const into = n === 0 ? [[0, 1, 2]] : n === 1 ? [[a, ab, c], [ab, b, c]] : n === 2 ? [[ab, b, bc], [a, ab, bc], [a, bc, c]] : [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]
      for (const t of into) {
        if (n) look.push(of2.length)
        of2.push(of[f])
        for (const s of t) {
          const [p, q] = s < 3 ? [s, s] : [s - 3, (s - 2) % 3]
          v2.push(s < 3 ? v[f * 3 + s] : mid[p]!)
          for (let k = 0; k < 2; k++) on2.push((on[f * 6 + p * 2 + k] + on[f * 6 + q * 2 + k]) / 2)
          for (let k = 0; k < 3; k++) shades2.push((shades[f * 9 + p * 3 + k] + shades[f * 9 + q * 3 + k]) / 2)
        }
      }
    }
    ;[v, of, on, shades] = [v2, of2, on2, shades2]
  }
  if (of.length === count) return parts
  const faces: number[][] = parts.map(() => [])
  of.forEach((n, f) => void faces[n].push(f))
  return parts.map((p, n) => {
    const all = faces[n].flatMap((f) => [f * 3, f * 3 + 1, f * 3 + 2])
    return {
      name: p.name, mesh: p.mesh, color: p.color, ...(p.picture !== undefined && { picture: p.picture }),
      corners: Float32Array.from(all.flatMap((c) => [0, 1, 2].map((k) => spots[v[c] * 3 + k]))), triangles: Uint32Array.from(all, (_, i) => i),
      ...(p.on && { on: Float32Array.from(all.flatMap((c) => [on[c * 2], on[c * 2 + 1]])) }),
      ...(p.shades && { shades: Float32Array.from(all.flatMap((c) => [0, 1, 2].map((k) => shades[c * 3 + k]))) }),
    }
  })
}
