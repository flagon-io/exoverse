/**
 * Fewer faces for a model that somebody brings, without anybody noticing: whatever lies in one plane becomes a few large faces, and after
 * that goes what is seen least. It keeps the edges between two colors, for our look lives by them.
 */

/** Three numbers for each corner, three corners for each face, and what color each face has. */
export type Mesh = { corners: Float64Array; faces: Uint32Array; paint: Uint8Array }

/** Corners in the same place become one, and faces that are none go. fine: how far two may be apart. */
export function welded({ corners, faces, paint }: Mesh, fine: number): Mesh {
  const seen = new Map<string, number>()
  const spots: number[] = []
  const to = new Uint32Array(corners.length / 3)
  for (let i = 0; i < to.length; i++) {
    const at = [0, 1, 2].map((k) => Math.round(corners[i * 3 + k] / fine))
    const key = at.join()
    let n = seen.get(key)
    if (n === undefined) { seen.set(key, (n = spots.length / 3)); spots.push(at[0] * fine, at[1] * fine, at[2] * fine) }
    to[i] = n
  }
  const [out, colors]: [number[], number[]] = [[], []]
  // the same face twice, as in a model whose walls have two sides, is one
  const known = new Set<string>()
  for (let i = 0; i < faces.length; i += 3) {
    const t = [to[faces[i]], to[faces[i + 1]], to[faces[i + 2]]]
    if (t[0] === t[1] || t[1] === t[2] || t[2] === t[0]) continue
    const key = t.toSorted((a, b) => a - b).join()
    if (known.has(key)) continue
    known.add(key)
    out.push(...t)
    colors.push(paint[i / 3])
  }
  return { corners: Float64Array.from(spots), faces: Uint32Array.from(out), paint: Uint8Array.from(colors) }
}

/** What a face or an edge says about where a corner may go: the squares of how far it is from their planes, added up. */
const ZEROS = 10
function planeInto(q: Float64Array, v: number, a: number, b: number, c: number, d: number, w: number) {
  const o = v * ZEROS
  q[o] += a * a * w; q[o + 1] += a * b * w; q[o + 2] += a * c * w; q[o + 3] += a * d * w
  q[o + 4] += b * b * w; q[o + 5] += b * c * w; q[o + 6] += b * d * w
  q[o + 7] += c * c * w; q[o + 8] += c * d * w; q[o + 9] += d * d * w
}

/**
 * Takes corners away until there are so many faces left, and all those whose loss is less than anybody could see. small: a distance
 * nobody sees. rest: is waited for now and then, so that a page can go on.
 */
export async function thinned(mesh: Mesh, most: number, small: number, rest: () => Promise<unknown> = async () => {}): Promise<Mesh> {
  const corners = mesh.corners.slice()
  const faces = mesh.faces.slice()
  const paint = mesh.paint
  const count = corners.length / 3
  const q = new Float64Array(count * ZEROS)
  const alive = new Uint8Array(faces.length / 3).fill(1)
  const around: number[][] = Array.from({ length: count }, () => [])
  const normal = (a: number, b: number, c: number, out: number[], moved = -1, x = 0, y = 0, z = 0) => {
    const at = (v: number, k: number) => (v === moved ? (k ? (k === 1 ? y : z) : x) : corners[v * 3 + k])
    const [ax, ay, az] = [at(a, 0), at(a, 1), at(a, 2)]
    const [ux, uy, uz, vx, vy, vz] = [at(b, 0) - ax, at(b, 1) - ay, at(b, 2) - az, at(c, 0) - ax, at(c, 1) - ay, at(c, 2) - az]
    out[0] = uy * vz - uz * vy; out[1] = uz * vx - ux * vz; out[2] = ux * vy - uy * vx
    return (out[3] = Math.hypot(out[0], out[1], out[2]))
  }
  const n = [0, 0, 0, 0]
  /** The faces at each edge: one of them, and minus one more once there are two of the same color. */
  const edges = new Map<number, number>()
  for (let f = 0; f < alive.length; f++) {
    const t = [faces[f * 3], faces[f * 3 + 1], faces[f * 3 + 2]]
    const twice = normal(t[0], t[1], t[2], n)
    for (const v of t) around[v].push(f)
    if (twice < 1e-14) continue
    const [a, b, c] = [n[0] / twice, n[1] / twice, n[2] / twice]
    const d = -(a * corners[t[0] * 3] + b * corners[t[0] * 3 + 1] + c * corners[t[0] * 3 + 2])
    for (const v of t) planeInto(q, v, a, b, c, d, twice / 2)
    for (let k = 0; k < 3; k++) {
      const [u, v] = [t[k], t[(k + 1) % 3]]
      const key = Math.min(u, v) * count + Math.max(u, v)
      const other = edges.get(key)
      edges.set(key, other === undefined ? f : other >= 0 && paint[other] === paint[f] ? -1 : -2 - f)
    }
  }
  // an edge at the end of a surface or between two colors stays where it is
  for (const [key, f] of edges) {
    if (f === -1) continue
    const face = f >= 0 ? f : -2 - f
    const [u, v] = [Math.floor(key / count), key % count]
    const twice = normal(faces[face * 3], faces[face * 3 + 1], faces[face * 3 + 2], n)
    if (twice < 1e-14) continue
    const e = [0, 1, 2].map((k) => corners[v * 3 + k] - corners[u * 3 + k])
    const m = [e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]]
    const long = Math.hypot(...m) || 1
    const [a, b, c] = m.map((w) => w / long)
    const d = -(a * corners[u * 3] + b * corners[u * 3 + 1] + c * corners[u * 3 + 2])
    const w = (e[0] ** 2 + e[1] ** 2 + e[2] ** 2) * 4
    planeInto(q, u, a, b, c, d, w)
    planeInto(q, v, a, b, c, d, w)
  }

  const spot = [0, 0, 0]
  const lost = (u: number, v: number, x: number, y: number, z: number) => {
    let sum = 0
    for (const o of [u * ZEROS, v * ZEROS]) sum += q[o] * x * x + 2 * q[o + 1] * x * y + 2 * q[o + 2] * x * z + 2 * q[o + 3] * x + q[o + 4] * y * y + 2 * q[o + 5] * y * z + 2 * q[o + 6] * y + q[o + 7] * z * z + 2 * q[o + 8] * z + q[o + 9]
    return Math.max(0, sum)
  }
  /** What it costs to make one corner out of two, and where that goes: to one of them or between, so that what is sharp stays sharp. */
  const cost = (u: number, v: number) => {
    const long = Math.hypot(corners[u * 3] - corners[v * 3], corners[u * 3 + 1] - corners[v * 3 + 1], corners[u * 3 + 2] - corners[v * 3 + 2])
    let best = Infinity
    for (const k of [0, 1, 0.5]) {
      const [x, y, z] = [0, 1, 2].map((m) => corners[u * 3 + m] * (1 - k) + corners[v * 3 + m] * k)
      const c = lost(u, v, x, y, z) * (k === 0.5 ? 1.0001 : 1)
      if (c < best) { best = c; spot[0] = x; spot[1] = y; spot[2] = z }
    }
    // short ones first, where nothing else tells them apart
    return best + long * long * small * small * 1e-4
  }

  // a heap of all edges, the cheapest on top. What has changed since then is worked out anew when it comes up
  const now = new Uint32Array(count)
  let heap: [cost: number, u: number, v: number, when: number][] = []
  const up = (i: number) => { const e = heap[i]; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= e[0]) break; heap[i] = heap[p]; i = p } heap[i] = e }
  const down = (i: number) => {
    const e = heap[i]
    for (;;) {
      let c = i * 2 + 1
      if (c >= heap.length) break
      if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++
      if (heap[c][0] >= e[0]) break
      heap[i] = heap[c]
      i = c
    }
    heap[i] = e
  }
  const add = (u: number, v: number) => { heap.push([cost(u, v), u, v, now[u] + now[v]]); up(heap.length - 1) }
  heap = [...edges.keys()].map((key) => { const [u, v] = [Math.floor(key / count), key % count]; return [cost(u, v), u, v, 0] })
  for (let i = heap.length >> 1; i-- > 0; ) down(i)

  const gone = new Uint8Array(count)
  let left = alive.length
  const m = [0, 0, 0, 0]
  /** Whether a face would turn over, or become a splinter. */
  const folds = (u: number, v: number) => {
    for (const f of around[u]) {
      if (!alive[f]) continue
      const [a, b, c] = [faces[f * 3], faces[f * 3 + 1], faces[f * 3 + 2]]
      if (a === v || b === v || c === v) continue
      const was = normal(a, b, c, n)
      const is = normal(a, b, c, m, u, spot[0], spot[1], spot[2])
      if (was > 1e-14 && (is < was * 1e-4 || n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0.25 * was * is)) return true
    }
    return false
  }
  let done = 0
  while (heap.length) {
    const [c, u, v, when] = heap[0]
    const last = heap.pop()!
    if (heap.length) { heap[0] = last; down(0) }
    if (gone[u] || gone[v] || when !== now[u] + now[v]) continue
    // by the area it is seen on, what is lost is a square of a distance
    if (left <= most && c > small ** 4) break
    if (!(++done % 4000)) await rest()
    cost(u, v)
    const to = [...spot]
    if (folds(u, v) || folds(v, u)) continue
    for (let k = 0; k < 3; k++) corners[u * 3 + k] = to[k]
    for (let k = 0; k < ZEROS; k++) q[u * ZEROS + k] += q[v * ZEROS + k]
    gone[v] = 1
    for (const f of around[v]) {
      if (!alive[f]) continue
      const o = f * 3
      if (faces[o] === u || faces[o + 1] === u || faces[o + 2] === u) { alive[f] = 0; left--; continue }
      for (let k = 0; k < 3; k++) if (faces[o + k] === v) faces[o + k] = u
      around[u].push(f)
    }
    around[v] = []
    around[u] = around[u].filter((f) => alive[f])
    now[u]++
    const beside = new Set<number>()
    for (const f of around[u]) for (let k = 0; k < 3; k++) if (faces[f * 3 + k] !== u) beside.add(faces[f * 3 + k])
    for (const w of beside) add(u, w)
  }
  const [out, colors, spots, back]: [number[], number[], number[], Map<number, number>] = [[], [], [], new Map()]
  for (let f = 0; f < alive.length; f++) if (alive[f]) {
    for (let k = 0; k < 3; k++) {
      const v = faces[f * 3 + k]
      let w = back.get(v)
      if (w === undefined) { back.set(v, (w = back.size)); spots.push(corners[v * 3], corners[v * 3 + 1], corners[v * 3 + 2]) }
      out.push(w)
    }
    colors.push(paint[f])
  }
  return { corners: Float64Array.from(spots), faces: Uint32Array.from(out), paint: Uint8Array.from(colors) }
}

/** Something with more faces than anybody can go through one by one: its corners go to a grid first. */
export function coarse(mesh: Mesh, most: number, long: number): Mesh {
  let out = mesh
  for (let cells = 900; out.faces.length / 3 > most && cells > 60; cells *= 0.7) out = welded(mesh, long / cells)
  return out
}

/**
 * Specks of another color go into what surrounds them, for a picture on a model has shadows and dirt in it that nobody would paint.
 * least: the area from which on a patch stays one. keeps: the colors that are never touched.
 */
export function calmed({ corners, faces, paint }: Mesh, least: number, keeps: (color: number) => boolean): Mesh {
  const [count, n] = [paint.length, corners.length / 3]
  // who is next to whom, by the three sides of each face
  const beside = new Int32Array(count * 3).fill(-1)
  const open = new Map<number, number>()
  const sides = new Float64Array(count * 3)
  const areas = new Float64Array(count)
  const apart = (a: number, b: number) => Math.hypot(corners[a * 3] - corners[b * 3], corners[a * 3 + 1] - corners[b * 3 + 1], corners[a * 3 + 2] - corners[b * 3 + 2])
  for (let f = 0; f < count; f++) {
    for (let k = 0; k < 3; k++) {
      const [u, v] = [faces[f * 3 + k], faces[f * 3 + ((k + 1) % 3)]]
      const key = Math.min(u, v) * n + Math.max(u, v)
      const other = open.get(key)
      sides[f * 3 + k] = apart(u, v)
      if (other === undefined) open.set(key, f * 3 + k)
      else { beside[f * 3 + k] = Math.floor(other / 3); beside[other] = f; open.delete(key) }
    }
    const [a, b, c] = [sides[f * 3], sides[f * 3 + 1], sides[f * 3 + 2]]
    const s = (a + b + c) / 2
    areas[f] = Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c)))
  }
  const now = paint.slice()
  const stack: number[] = []
  // what two specks become together may be one again
  for (let pass = 0; pass < 6; pass++) {
    const seen = new Uint8Array(count)
    let moved = false
    for (let from = 0; from < count; from++) {
      if (seen[from]) continue
      const color = now[from]
      const patch = [from]
      const border = new Map<number, number>()
      let area = 0
      seen[from] = 1
      stack.push(from)
      while (stack.length) {
        const f = stack.pop()!
        area += areas[f]
        for (let k = 0; k < 3; k++) {
          const g = beside[f * 3 + k]
          if (g < 0) continue
          if (now[g] !== color) { if (!keeps(now[g])) border.set(now[g], (border.get(now[g]) ?? 0) + sides[f * 3 + k]) }
          else if (!seen[g]) { seen[g] = 1; patch.push(g); stack.push(g) }
        }
      }
      if (area >= least || keeps(color) || !border.size) continue
      const [to] = [...border].reduce((a, b) => (b[1] > a[1] ? b : a))
      for (const f of patch) now[f] = to
      moved = true
    }
    if (!moved) break
  }
  return { corners, faces, paint: now }
}
