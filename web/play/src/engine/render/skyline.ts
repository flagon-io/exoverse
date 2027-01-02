/**
 * What buildings hide, seen from one spot: all around, how high up the view is taken by walls that are closer than something. What is completely
 * below that can't be seen and needn't be drawn. It only ever errs by drawing too much: a wall counts where it takes the whole of a slice of
 * the view, or shares it with the one next to it.
 *
 * It is asked thousands of times in a picture, so no pairs of numbers are made in here that would be thrown away at once.
 *
 * Walls have to be given the closest first, and each thing is asked about after everything closer than it, and before the rest (`hiding`).
 */
/** Slices of the whole view around. One is some three dots wide. */
const SLICES = 1024
const TAU = Math.PI * 2
/** Two walls that leave no more of a slice open than this stand next to each other. */
const SLIT = 0.03
const [COS, SIN] = [Math.cos, Math.sin].map((f) => Float64Array.from({ length: SLICES + 1 }, (_, i) => f((i / SLICES - 0.5) * TAU)))
const mod = (i: number) => i & (SLICES - 1) // also for less than 0, as there are a power of two
/** Which slice a direction is in, with the part of it that lies behind. */
const sliceOf = (x: number, z: number) => (Math.atan2(z, x) / TAU + 0.5) * SLICES

/** How much of the world somebody can see, from above: between two lines that start at their eyes. Each points away from what is beyond it. */
export type Wedge = { lx: number; lz: number; rx: number; rz: number }
/** Further to a side than this, counted from straight ahead, and it is as good as all around. */
const WIDE = Math.cos(1.4)
/**
 * What a camera sees of the world from above, a little more rather than less. Nothing: it may see what is behind it, as it looks far up or down.
 * across, up: how far the corners of the picture are to each side, at one foot from the eyes. turn: the camera's matrix in the world.
 */
export function wedgeOf([left, right]: readonly [number, number], [low, top]: readonly [number, number], turn: ArrayLike<number>): Wedge | null {
  const long = Math.sqrt(turn[8] * turn[8] + turn[10] * turn[10])
  if (long < 0.2) return null
  const [ax, az] = [-turn[8] / long, -turn[10] / long]
  // how far each corner is to the right, for a foot ahead
  let [least, most] = [0, 0]
  for (const x of [left, right]) for (const y of [low, top]) {
    const [u, v] = [turn[0] * x + turn[4] * y - turn[8], turn[2] * x + turn[6] * y - turn[10]]
    const [ahead, aside] = [u * ax + v * az, v * ax - u * az]
    if (ahead < WIDE * Math.sqrt(u * u + v * v)) return null
    least = Math.min(least, aside / ahead)
    most = Math.max(most, aside / ahead)
  }
  ;[least, most] = [least - 0.03, most + 0.03]
  const [l, r] = [Math.sqrt(1 + least * least), Math.sqrt(1 + most * most)]
  return { lx: (-az - least * ax) / l, lz: (ax - least * az) / l, rx: (most * ax + az) / r, rz: (most * az - ax) / r }
}
/** Whether any of what lies around a spot may be in it. x, z: from the eyes. */
export const within = (w: Wedge | null, x: number, z: number, far: number) => !w || (x * w.lx + z * w.lz > -far && x * w.rx + z * w.rz > -far)

/** A box that stands upright. */
export type Box = { x0: number; z0: number; x1: number; z1: number; high: number }

export function startSkyline() {
  /** How steep one has to look up to see over it. */
  const over = new Float64Array(SLICES)
  /** What is taken of a slice from either end, and how high. */
  const [left, leftHigh, right, rightHigh] = [0, 1, 2, 3].map(() => new Float64Array(SLICES))
  /** How far it is to the wall that is just being put up, along each line between two slices. */
  const hit = new Float64Array(SLICES)
  let [ex, ey, ez] = [0, 0, 0]
  /** The corners of the wall that is just being put up, from the eyes, and the slice each is in. */
  let [xs, zs, ss] = [0, 1, 2].map(() => new Float64Array(64))
  const join = (b: number) => { if (left[b] >= right[b] - SLIT) over[b] = Math.max(over[b], Math.min(leftHigh[b], rightHigh[b])) }
  return {
    /** Begins anew, from these eyes. */
    from(x: number, y: number, z: number) {
      ;[ex, ey, ez] = [x, y, z]
      over.fill(-Infinity)
      left.fill(0)
      right.fill(1)
      leftHigh.fill(-Infinity)
      rightHigh.fill(-Infinity)
    },
    /** Puts up a building. Nobody may stand in it. dx, dz: where it was moved to. */
    wall(q: ArrayLike<number>, high: number, dx: number, dz: number) {
      const n = q.length / 2
      if (n > xs.length) [xs, zs, ss] = [0, 1, 2].map(() => new Float64Array(n * 2))
      const ox = dx - ex, oz = dz - ez
      let a = 0, b = 0, atA = 0, atB = 0, at = 0
      for (let i = 0; i < n; i++) {
        const x = (xs[i] = q[i * 2] + ox)
        const z = (zs[i] = q[i * 2 + 1] + oz)
        let s = (ss[i] = sliceOf(x, z))
        if (!i) { a = b = at = s; continue }
        // on from the corner before, whichever way that is shorter
        s += Math.round((at - s) / SLICES) * SLICES
        if (s < a) { a = s; atA = i }
        if (s > b) { b = s; atB = i }
        at = s
      }
      // all around somebody, or too narrow to hide anything
      if (b - a > SLICES / 2 || b - a < 0.5) return
      const lo = Math.ceil(a), hi = Math.floor(b)
      if (lo > hi) return
      const up = high - ey
      // most of a city stands behind something that is higher already, and then none of it counts
      if (up > 0) {
        let near = Infinity
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const ux = xs[i] - xs[j], uz = zs[i] - zs[j]
          const k = Math.max(0, Math.min(1, -(xs[j] * ux + zs[j] * uz) / (ux * ux + uz * uz || 1)))
          const x = xs[j] + ux * k, z = zs[j] + uz * k
          near = Math.min(near, x * x + z * z)
        }
        const most = up / Math.sqrt(near)
        let i = lo - 1
        while (i <= hi && over[mod(i)] >= most) i++
        if (i > hi) return
      }
      for (let i = lo; i <= hi; i++) hit[mod(i)] = Infinity
      for (let i = 0; i < n; i++) {
        const j = i + 1 < n ? i + 1 : 0
        const x0 = xs[i], z0 = zs[i], x1 = xs[j], z1 = zs[j]
        let s = ss[i], t = ss[j]
        s += Math.round((a + b - 2 * s) / (2 * SLICES)) * SLICES
        t += Math.round((s - t) / SLICES) * SLICES
        const cross = x0 * (z1 - z0) - z0 * (x1 - x0)
        for (let i = Math.max(lo, Math.ceil(Math.min(s, t))), e = Math.min(hi, Math.floor(Math.max(s, t))); i <= e; i++) {
          const k = mod(i)
          const d = cross / (COS[k] * (z1 - z0) - SIN[k] * (x1 - x0))
          if (d > 0 && d < hit[k]) hit[k] = d
        }
      }
      for (let i = lo; i < hi; i++) {
        const k = mod(i), l = mod(i + 1)
        const h = Math.min(up / hit[k], up / hit[l])
        if (h > over[k]) over[k] = h
      }
      // what it takes of the slices that it doesn't fill
      const farA = Math.sqrt(xs[atA] * xs[atA] + zs[atA] * zs[atA]), farB = Math.sqrt(xs[atB] * xs[atB] + zs[atB] * zs[atB])
      if (lo > a) { const k = mod(lo - 1); const from = a - Math.floor(a); if (from <= right[k]) { right[k] = from; rightHigh[k] = Math.min(up / farA, up / hit[mod(lo)]); join(k) } }
      if (hi < b) { const k = mod(hi); const to = b - hi; if (to >= left[k]) { left[k] = to; leftHigh[k] = Math.min(up / farB, up / hit[k]); join(k) } }
    },
    /** Whether all of a box is behind what was put up so far. */
    hides({ x0, z0, x1, z1, high }: Box, dx: number, dz: number): boolean {
      const ax = x0 + dx - ex, az = z0 + dz - ez, bx = x1 + dx - ex, bz = z1 + dz - ez
      if (ax <= 0 && bx >= 0 && az <= 0 && bz >= 0) return false
      const up = high - ey
      const u = up > 0 ? Math.max(ax, 0, -bx) : Math.max(-ax, bx), v = up > 0 ? Math.max(az, 0, -bz) : Math.max(-az, bz)
      const steep = up / Math.sqrt(u * u + v * v) + 0.002
      const first = sliceOf(ax, az)
      // what can be seen mostly shows at its first corner
      if (over[mod(Math.floor(first))] < steep) return false
      let a = first, b = first
      for (let i = 1; i < 4; i++) {
        let s = sliceOf(i < 3 ? bx : ax, i > 1 ? bz : az)
        s += Math.round((first - s) / SLICES) * SLICES
        a = Math.min(a, s)
        b = Math.max(b, s)
      }
      for (let i = Math.floor(a); i <= Math.floor(b); i++) if (over[mod(i)] < steep) return false
      return true
    },
  }
}
