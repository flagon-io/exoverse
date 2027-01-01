/**
 * Welds solids that touch or run into each other into one skin. What lies inside another solid is cut away, two faces in the same
 * place become one, and a line is only drawn where the finished shape really has an edge: never along a seam between two pieces of
 * the same wall, and always where a roof runs into one. No drawing library in sight, so that it can be tested by itself.
 */
export type Spot = [x: number, y: number, z: number]
/** nx, ny, nz and how far out it lies. */
type Face = [number, number, number, number]
/** A convex solid. rank: whose paint shows where two of them end in the same plane; the higher one wins. */
export type Lump<K> = { faces: { ring: Spot[]; paint: K }[]; planes: Face[]; min: Spot; max: Spot; rank: number; layer: string; /** Small work, whose own edges nobody sees from afar: 1 where its outline against the rest still counts, 2 where not even that does. */ fine?: 0 | 1 | 2 }
export type Skin<K> = { layer: string; ring: Spot[]; paint: K; fine: 0 | 1 | 2 }
export type Edge = { layer: string; a: Spot; b: Spot; /** It belongs to small work. */ fine: boolean }

/** Closer than this, two faces are in the same place. */
const SAME = 0.02
const minus = (a: Spot, b: Spot): Spot => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: Spot, b: Spot): Spot => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const mix = (a: Spot, b: Spot, k: number): Spot => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
const off = (p: Face, q: Spot) => dot(p, q) - p[3]

/** The way a ring faces, whichever way around it runs. */
function facing(ring: Spot[]): Spot | null {
  const n: Spot = [0, 0, 0]
  for (let i = 1; i + 1 < ring.length; i++) {
    const c = cross(minus(ring[i], ring[0]), minus(ring[i + 1], ring[0]))
    for (const k of [0, 1, 2]) n[k] += c[k]
  }
  const l = Math.hypot(...n)
  return l < 1e-6 ? null : [n[0] / l, n[1] / l, n[2] / l]
}

/**
 * A solid between two rings with as many corners, one opposite the other. Both rings have to be convex, and what is between them too.
 * paint: of the first ring, of the second one, and of the sides in the order of their first corner.
 */
export function lump<K>(from: Spot[], to: Spot[], paint: (which: 'from' | 'to' | number) => K, layer: string, rank = 0): Lump<K> | null {
  const all = [...from, ...to]
  const middle = all.reduce<Spot>((m, p) => [m[0] + p[0] / all.length, m[1] + p[1] / all.length, m[2] + p[2] / all.length], [0, 0, 0])
  const faces: Lump<K>['faces'] = []
  const planes: Face[] = []
  const add = (ring: Spot[], which: 'from' | 'to' | number) => {
    const own = ring.filter((p, i) => Math.hypot(...minus(p, ring[(i + 1) % ring.length])) > 1e-4)
    const n = own.length > 2 && facing(own)
    if (!n) return
    const d = dot(n, own[0])
    const out = dot(n, middle) > d
    faces.push({ ring: out ? own.reverse() : own, paint: paint(which) })
    planes.push(out ? [-n[0], -n[1], -n[2], -d] : [n[0], n[1], n[2], d])
  }
  add(from, 'from')
  add(to, 'to')
  from.forEach((p, i) => {
    const j = (i + 1) % from.length
    add([p, from[j], to[j], to[i]], i)
  })
  if (faces.length < 4) return null
  const [min, max] = [Math.min, Math.max].map((f) => [0, 1, 2].map((k) => f(...all.map((p) => p[k]))) as Spot)
  return { faces, planes, min, max, rank, layer }
}

/** Cuts a ring along a plane: what lies inside of it and what lies outside. */
function cut(ring: Spot[], p: Face): [inside: Spot[], outside: Spot[]] {
  const [a, b]: [Spot[], Spot[]] = [[], []]
  const far = ring.map((q) => off(p, q))
  ring.forEach((q, i) => {
    const j = (i + 1) % ring.length
    if (far[i] <= 0) a.push(q)
    if (far[i] >= 0) b.push(q)
    if ((far[i] < 0 && far[j] > 0) || (far[i] > 0 && far[j] < 0)) {
      const m = mix(q, ring[j], far[i] / (far[i] - far[j]))
      a.push(m)
      b.push(m)
    }
  })
  return [a, b]
}
const spare = (ring: Spot[], p: Face) => ring.length < 3 || ring.every((q) => off(p, q) > -SAME)

/** What is left of a face once another solid has taken its part. */
function without<K>(ring: Spot[], own: Face, s: Lump<K>, wins: boolean): Spot[][] {
  for (const p of s.planes) {
    const way = dot(own, p)
    if (Math.abs(way) < 0.9995) continue
    const gap = off(p, ring[0])
    if (gap > SAME) return [ring]
    // two faces in one place that look the same way: only one of them stays
    if (gap > -SAME && way > 0 && wins) return [ring]
  }
  const across = s.planes.filter((p) => Math.abs(dot(own, p)) < 0.9995)
  let inner = ring
  for (const p of across) {
    inner = cut(inner, p)[0]
    if (spare(inner, p)) return [ring]
  }
  const out: Spot[][] = []
  inner = ring
  for (const p of across) {
    if (inner.every((q) => off(p, q) < SAME)) continue
    const [a, b] = cut(inner, p)
    if (b.length > 2) out.push(b)
    inner = a
  }
  return out
}

type Box = { min: Spot; max: Spot }
/** Finds what is near something without asking everything there is. It is asked thousands of times for one house, so it makes no more than it hands out. */
function finder<K>(lumps: Lump<K>[]) {
  const SIDE = 4
  const WIDE = 65536 // more squares than any lot has
  const cells = new Map<number, number[]>()
  const over = (o: Box, by: number, each: (key: number) => void) => {
    const [x1, z0, z1] = [Math.floor((o.max[0] + by) / SIDE), Math.floor((o.min[2] - by) / SIDE), Math.floor((o.max[2] + by) / SIDE)]
    for (let x = Math.floor((o.min[0] - by) / SIDE); x <= x1; x++) for (let z = z0; z <= z1; z++) each(x * WIDE + z)
  }
  lumps.forEach((l, i) => over(l, 0.1, (key) => { const c = cells.get(key); if (c) c.push(i); else cells.set(key, [i]) }))
  /** Which question each was last looked at for. */
  const asked = new Int32Array(lumps.length)
  let now = 0
  return ({ min, max }: Box, by: number) => {
    const out: number[] = []
    now++
    over({ min, max }, by, (key) => {
      for (const i of cells.get(key) ?? []) {
        if (asked[i] === now) continue
        asked[i] = now
        const b = lumps[i]
        if (min[0] < b.max[0] + by && max[0] > b.min[0] - by && min[1] < b.max[1] + by && max[1] > b.min[1] - by && min[2] < b.max[2] + by && max[2] > b.min[2] - by) out.push(i)
      }
    })
    return out
  }
}
function boxOf(ring: Spot[]): Box {
  const [min, max]: Spot[] = [[...ring[0]], [...ring[0]]]
  for (const p of ring) for (let k = 0; k < 3; k++) { if (p[k] < min[k]) min[k] = p[k]; if (p[k] > max[k]) max[k] = p[k] }
  return { min, max }
}

const AROUND = Array.from({ length: 32 }, (_, i) => [Math.cos(((i + 0.5) * Math.PI) / 16), Math.sin(((i + 0.5) * Math.PI) / 16)])
const CLOSE = 0.08
/** More steps of a twentieth of a foot than a lot is wide, in one number with two others. */
const WIDE = 131072
/** Whether the shape has an edge there: goes once around the spot and looks how much of the way leads through something solid. */
function bends<K>(p: Spot, u: Spot, v: Spot, solids: Lump<K>[]): boolean {
  // most of them end before the way around it, or go on past all of it: then there is nothing to walk around
  const at: Lump<K>[] = []
  for (const l of solids) {
    let most = -Infinity
    for (const f of l.planes) { const far = f[0] * p[0] + f[1] * p[1] + f[2] * p[2] - f[3]; if (far > most && (most = far) > CLOSE + 0.005) break }
    if (most < -CLOSE - 0.001) return false
    if (most <= CLOSE + 0.005) at.push(l)
  }
  if (!at.length) return false
  // of each of them, only the sides that one is ever outside of on that way: how far out its middle is, and how much further u and v go
  const sides = at.map(({ planes }) => {
    const own: number[] = []
    for (const f of planes) {
      const [far, a, b] = [f[0] * p[0] + f[1] * p[1] + f[2] * p[2] - f[3], (f[0] * u[0] + f[1] * u[1] + f[2] * u[2]) * CLOSE, (f[0] * v[0] + f[1] * v[1] + f[2] * v[2]) * CLOSE]
      if (far + Math.abs(a) + Math.abs(b) > 0.004) own.push(far, a, b)
    }
    return own
  })
  let [filled, turns, before] = [0, 0, false]
  for (let i = 0; i <= 32; i++) {
    const [c, s] = AROUND[i % 32]
    let full = false
    for (const own of sides) {
      let k = 0
      while (k < own.length && own[k] + own[k + 1] * c + own[k + 2] * s <= 0.004) k += 3
      if (k >= own.length) { full = true; break }
    }
    if (i && full !== before) turns++
    before = full
    if (i < 32 && full) filled++
  }
  return turns > 2 || (turns === 2 && Math.abs(filled - 16) > 2)
}

export function weld<K>(lumps: Lump<K>[]): { skins: Skin<K>[]; edges: Edge[] } {
  const around = finder(lumps)
  const skins: Skin<K>[] = []
  lumps.forEach((l, i) =>
    l.faces.forEach((f, k) => {
      let rest = [f.ring]
      for (const j of around(boxOf(f.ring), SAME)) {
        if (j === i) continue
        const o = lumps[j]
        rest = rest.flatMap((r) => without(r, l.planes[k], o, l.rank > o.rank || (l.rank === o.rank && i < j)))
        if (!rest.length) return
      }
      for (const ring of rest) skins.push({ layer: l.layer, ring, paint: f.paint, fine: l.fine ?? 0 })
    }),
  )

  // every edge there is runs along a side of one of those pieces
  type Run = { layer: string; from: Spot; way: Spot; spans: [number, number, 0 | 1 | 2][] }
  const runs = new Map<number, Map<number, Run[]>>() // by the way they go, and by where they pass
  const all: Run[][] = []
  for (const { layer, ring, fine } of skins)
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length]
      const long = Math.hypot(...minus(b, a))
      if (long < 0.03) return
      let way = minus(b, a).map((c) => c / long) as Spot
      const first = way.find((c) => Math.abs(c) > 1e-3)!
      if (first < 0) way = way.map((c) => -c) as Spot
      const t = dot(a, way)
      const from = a.map((c, k) => c - way[k] * t) as Spot
      // the same line is found again, even where two corners are a hair apart
      const [x, y, z] = [Math.round(from[0] / 0.05) + WIDE / 2, Math.round(from[1] / 0.05) + WIDE / 2, Math.round(from[2] / 0.05) + WIDE / 2]
      const along = ((Math.round(way[0] * 40) + 40) * 81 + Math.round(way[1] * 40) + 40) * 81 + Math.round(way[2] * 40) + 40
      let there = runs.get(along)
      if (!there) runs.set(along, (there = new Map()))
      let run: Run | undefined
      for (let k = 0; k < 27 && !run; k++) {
        const near = there.get(((x + Math.floor(k / 9) - 1) * WIDE + y + (Math.floor(k / 3) % 3) - 1) * WIDE + z + (k % 3) - 1)
        if (near) for (const r of near) if (dot(r.way, way) > 0.9999 && Math.hypot(r.from[0] - from[0], r.from[1] - from[1], r.from[2] - from[2]) < 0.012) { run = r; break }
      }
      if (!run) {
        run = { layer, from, way, spans: [] }
        const key = (x * WIDE + y) * WIDE + z
        const here = there.get(key)
        if (here) here.push(run)
        else { const first = [run]; there.set(key, first); all.push(first) }
      }
      const u = dot(b, way)
      run.spans.push([Math.min(t, u), Math.max(t, u), fine])
    })
  const edges: Edge[] = []
  for (const { layer, from, way, spans } of all.flat()) {
    const at = (t: number) => from.map((c, k) => c + way[k] * t) as Spot
    const u0 = cross(way, Math.abs(way[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])
    const l = Math.hypot(...u0)
    const u = u0.map((c) => c / l) as Spot
    const v = cross(way, u)
    // where a piece begins or ends, something may change
    const stops = [...new Set(spans.flatMap(([p, q]) => [p, q]))].sort((p, q) => p - q)
    const open: [number, number, boolean][] = []
    for (let i = 0; i + 1 < stops.length; i++) {
      const [s, e] = [stops[i], stops[i + 1]]
      const here = spans.filter(([p, q]) => p <= s + 0.002 && q >= e - 0.002)
      if (e - s < 0.004 || !here.length) continue
      const fine = here.every(([, , f]) => f) || here.some(([, , f]) => f === 2)
      const solids = around(boxOf([at(s), at(e)]), 0.08).map((j) => lumps[j])
      const is = (t: number) => bends(at(t), u, v, solids)
      const n = Math.max(1, Math.ceil((e - s) / 0.4))
      const found = Array.from({ length: n }, (_, k) => is(s + ((e - s) * (k + 0.5)) / n))
      const edge = (k: number) => {
        // between two spots that disagree, close in on where it stops
        let [p, q] = [s + ((e - s) * (k - 0.5)) / n, s + ((e - s) * (k + 0.5)) / n]
        for (let m = 0; m < 5; m++) {
          const mid = (p + q) / 2
          if (is(mid) === found[k - 1]) p = mid
          else q = mid
        }
        return (p + q) / 2
      }
      for (let k = 0, start = 0; k < n; k++) {
        if (!found[k]) continue
        if (!k || !found[k - 1]) start = k ? edge(k) : s
        if (k === n - 1 || !found[k + 1]) open.push([start, k === n - 1 ? e : edge(k + 1), fine])
      }
    }
    for (let i = 0; i < open.length; i++) {
      const [s, , fine] = open[i]
      let e = open[i][1]
      while (i + 1 < open.length && open[i + 1][0] - e < 0.05 && open[i + 1][2] === fine) e = open[++i][1]
      if (e - s > 0.04) edges.push({ layer, a: at(s), b: at(e), fine })
    }
  }
  return { skins, edges }
}
