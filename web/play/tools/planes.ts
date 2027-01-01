/**
 * Makes a drawing of a scan. What we draw ourselves is made of a few clean planes, each in one tone, with ink where two of them meet at an
 * edge that matters. A scan is the opposite: thousands of little faces, each in a tone of its own. So the small stuff is ironed out, the
 * faces are sorted into planes, each plane is lit as one, folds get a deeper shade of the same color, and only long edges get a line.
 */
import { MeshoptSimplifier } from 'meshoptimizer'

export type Drawing = {
  /** How many planes there are in all of it. Fewer is bolder. */
  planes: number
  /** How often the small stuff is ironed out before anything else. */
  iron: number
  /** From how many degrees between two planes there is a line, and how many feet of it there have to be. */
  ink: [degrees: number, feet: number]
  /** The deeper shade, and how far in (in feet) a plane has to lie to get it. */
  fold?: [color: string, feet: number]
}
export type Mesh = { corners: Float32Array; triangles: Uint32Array }
type V = [number, number, number]
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
const at = (c: Float32Array, i: number): V => [c[i * 3], c[i * 3 + 1], c[i * 3 + 2]]

/** Every corner goes some of the way to the middle of its neighbors, and then most of the way back, so that nothing shrinks. */
function iron({ corners, triangles }: Mesh, times: number, shrink = false) {
  const n = corners.length / 3
  let now = Float32Array.from(corners)
  for (let t = 0; t < times * (shrink ? 1 : 2); t++) {
    const [sum, count] = [new Float32Array(n * 3), new Uint16Array(n)]
    for (let i = 0; i < triangles.length; i += 3) for (let k = 0; k < 3; k++) {
      const [a, b] = [triangles[i + k], triangles[i + ((k + 1) % 3)]]
      for (let j = 0; j < 3; j++) sum[a * 3 + j] += now[b * 3 + j], sum[b * 3 + j] += now[a * 3 + j]
      count[a]++, count[b]++
    }
    const by = shrink || t % 2 === 0 ? 0.5 : -0.52
    const next = now.slice()
    for (let i = 0; i < n; i++) if (count[i]) for (let j = 0; j < 3; j++) next[i * 3 + j] += (sum[i * 3 + j] / count[i] - now[i * 3 + j]) * by
    now = next
  }
  return now
}

/** The faces in planes: grown from seeds, each taking the face next to it that fits it best, over and over from the middle of what it became. */
function sorted(ways: V[], sizes: number[], next: number[][], planes: number) {
  const n = ways.length
  let seeds = Array.from({ length: planes }, (_, i) => Math.floor(((i + 0.5) * n) / planes))
  let means = seeds.map((s) => ways[s])
  let of = new Int32Array(n).fill(-1)
  for (let round = 0; round < 24; round++) {
    of = new Int32Array(n).fill(-1)
    // by how badly they fit, in drawers: near enough, and quick
    const drawers: [number, number][][] = Array.from({ length: 401 }, () => [])
    const put = (f: number, p: number) => { const e = 1 - dot(ways[f], means[p]); drawers[Math.min(400, Math.floor(e * 200))].push([f, p]) }
    seeds.forEach((s, p) => { of[s] = p; for (const f of next[s]) put(f, p) })
    for (let d = 0; d <= 400; d++) while (drawers[d].length) {
      const [f, p] = drawers[d].pop()!
      if (of[f] >= 0) continue
      of[f] = p
      for (const g of next[f]) if (of[g] < 0) { put(g, p); const e = Math.min(400, Math.floor((1 - dot(ways[g], means[p])) * 200)); if (e < d) d = e }
    }
    const sums: V[] = means.map(() => [0, 0, 0])
    for (let f = 0; f < n; f++) if (of[f] >= 0) for (let k = 0; k < 3; k++) sums[of[f]][k] += ways[f][k] * sizes[f]
    means = sums.map((s, p) => (Math.hypot(...s) ? unit(s) : means[p]))
    const best = means.map(() => [Infinity, -1])
    for (let f = 0; f < n; f++) if (of[f] >= 0) { const e = 1 - dot(ways[f], means[of[f]]); if (e < best[of[f]][0]) best[of[f]] = [e, f] }
    seeds = best.map(([, f], p) => (f < 0 ? seeds[p] : f))
  }
  return { of, means }
}

/** Draws it. Every plane has corners of its own; planes in a fold come back separately. */
export async function draw(scan: Mesh, faces: number, { planes, iron: times, ink: [degrees, feet], fold }: Drawing) {
  await MeshoptSimplifier.ready
  const smooth = iron(scan, times)
  const triangles = MeshoptSimplifier.simplify(scan.triangles, smooth, 3, faces * 3, 0.05, ['Prune'])[0]
  // how far in each corner lies: behind what is left when much more is ironed out
  const round = iron({ corners: smooth, triangles: scan.triangles }, times * 6, true)
  const n = triangles.length / 3
  const cross = (c: Float32Array, f: number): V => {
    const [a, b, d] = [0, 1, 2].map((k) => at(c, triangles[f * 3 + k]))
    const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]]]
    return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  }
  const raw = Array.from({ length: n }, (_, f) => cross(smooth, f))
  const [ways, sizes] = [raw.map(unit), raw.map((v) => Math.hypot(...v) / 2)]
  const sides = new Map<string, number[]>()
  const key = (a: number, b: number) => (a < b ? `${a} ${b}` : `${b} ${a}`)
  for (let f = 0; f < n; f++) for (let k = 0; k < 3; k++) { const s = key(triangles[f * 3 + k], triangles[f * 3 + ((k + 1) % 3)]); sides.set(s, [...(sides.get(s) ?? []), f]) }
  const next: number[][] = Array.from({ length: n }, () => [])
  for (const fs of sides.values()) for (const a of fs) for (const b of fs) if (a !== b) next[a].push(b)
  const { of, means } = sorted(ways, sizes, next, planes)
  // loose bits that no plane got to are lit as they are
  for (let f = 0; f < n; f++) if (of[f] < 0) of[f] = means.push(ways[f]) - 1

  // the edges between planes, drawn straight instead of from face to face
  const edges = [...sides].filter(([, fs]) => fs.length === 2 && of[fs[0]] !== of[fs[1]]).map(([s, [f, g]]) => ({ ends: s.split(' ').map(Number), turn: (Math.acos(Math.min(1, dot(means[of[f]], means[of[g]]))) * 180) / Math.PI, pair: key(of[f], of[g]) }))
  const along = new Map<number, number[]>()
  for (const { ends: [a, b] } of edges) along.set(a, [...(along.get(a) ?? []), b]), along.set(b, [...(along.get(b) ?? []), a])
  const corners = Float32Array.from(smooth)
  for (let t = 0; t < 8; t++) {
    const was = corners.slice()
    for (const [v, [a, b, more]] of along) if (b !== undefined && more === undefined) for (let k = 0; k < 3; k++) corners[v * 3 + k] = was[v * 3 + k] * 0.5 + (was[a * 3 + k] + was[b * 3 + k]) * 0.25
  }

  // ink: what hangs together and is long enough
  const inked = edges.filter((e) => e.turn >= degrees)
  const root = new Map<number, number>()
  const find = (v: number): number => { const r = root.get(v) ?? v; if (r === v) return v; const top = find(r); root.set(v, top); return top }
  for (const { ends: [a, b] } of inked) root.set(find(a), find(b))
  const long = new Map<number, number>()
  const span = ([a, b]: number[]) => { const [p, q] = [at(corners, a), at(corners, b)]; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) }
  for (const { ends } of inked) long.set(find(ends[0]), (long.get(find(ends[0])) ?? 0) + span(ends))
  const lines = inked.filter(({ ends }) => long.get(find(ends[0]))! >= feet)

  const depth = means.map(() => [0, 0])
  for (let f = 0; f < n; f++) {
    const far = [0, 1, 2].reduce((s, k) => { const v = triangles[f * 3 + k]; const [p, q] = [at(smooth, v), at(round, v)]; return s + dot([q[0] - p[0], q[1] - p[1], q[2] - p[2]], means[of[f]]) / 3 }, 0)
    depth[of[f]][0] += far * sizes[f]
    depth[of[f]][1] += sizes[f]
  }
  const deep = depth.map(([d, a]) => !!fold && !!a && d / a > fold[1])
  const pieces = [false, true].map((inside) => {
    const [seen, points, normals, list, ink] = [new Map<string, number>(), [] as number[], [] as number[], [] as number[], [] as number[]]
    const corner = (v: number, p: number) => {
      const k = `${v} ${p}`
      let i = seen.get(k)
      if (i === undefined) seen.set(k, (i = points.length / 3)), points.push(...at(corners, v)), normals.push(...means[p])
      return i
    }
    for (let f = 0; f < n; f++) if (deep[of[f]] === inside) for (let k = 0; k < 3; k++) list.push(corner(triangles[f * 3 + k], of[f]))
    // each line belongs to the first of its two planes
    for (const { ends, pair } of lines) { const p = Number(pair.split(' ')[0]); if (deep[p] === inside) ink.push(...ends.map((v) => corner(v, p))) }
    return { corners: new Float32Array(points), normals: new Float32Array(normals), triangles: new Uint32Array(list), lines: new Uint32Array(ink) }
  })
  return { out: pieces[0], folds: pieces[1] }
}
