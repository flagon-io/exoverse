/**
 * What buildings hide, seen from one spot: all around, how high up the view is taken by walls that are closer than something. What is completely
 * below that can't be seen and needn't be drawn. It only ever errs by drawing too much: a wall counts where it takes the whole of a slice of
 * the view, or shares it with the one next to it.
 *
 * Walls have to be given the closest first, and each thing is asked about after everything closer than it, and before the rest (`hiding`).
 */
/** Slices of the whole view around. One is some three dots wide. */
const SLICES = 1024
const TAU = Math.PI * 2
/** Two walls that leave no more of a slice open than this stand next to each other. */
const SLIT = 0.03
const [COS, SIN] = [Math.cos, Math.sin].map((f) => Float64Array.from({ length: SLICES + 1 }, (_, i) => f((i / SLICES - 0.5) * TAU)))
const mod = (i: number) => ((i % SLICES) + SLICES) % SLICES
/** Which slice a direction is in, with the part of it that lies behind. */
const sliceOf = (x: number, z: number) => (Math.atan2(z, x) / TAU + 0.5) * SLICES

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
      const n = q.length
      const first = sliceOf(q[0] + dx - ex, q[1] + dz - ez)
      let [a, b, farA, farB] = [first, first, 0, 0]
      farA = farB = Math.hypot(q[0] + dx - ex, q[1] + dz - ez)
      let at = first
      for (let i = 2; i < n; i += 2) {
        const [x, z] = [q[i] + dx - ex, q[i + 1] + dz - ez]
        let s = sliceOf(x, z)
        // on from the corner before, whichever way that is shorter
        s += Math.round((at - s) / SLICES) * SLICES
        if (s < a) { a = s; farA = Math.hypot(x, z) }
        if (s > b) { b = s; farB = Math.hypot(x, z) }
        at = s
      }
      // all around somebody, or too narrow to hide anything
      if (b - a > SLICES / 2 || b - a < 0.5) return
      const [lo, hi] = [Math.ceil(a), Math.floor(b)]
      if (lo > hi) return
      for (let i = lo; i <= hi; i++) hit[mod(i)] = Infinity
      for (let i = 0; i < n; i += 2) {
        const j = (i + 2) % n
        const [x0, z0, x1, z1] = [q[i] + dx - ex, q[i + 1] + dz - ez, q[j] + dx - ex, q[j + 1] + dz - ez]
        let [s, t] = [sliceOf(x0, z0), sliceOf(x1, z1)]
        s += Math.round((a + b - 2 * s) / (2 * SLICES)) * SLICES
        t += Math.round((s - t) / SLICES) * SLICES
        const cross = x0 * (z1 - z0) - z0 * (x1 - x0)
        for (let i = Math.max(lo, Math.ceil(Math.min(s, t))), e = Math.min(hi, Math.floor(Math.max(s, t))); i <= e; i++) {
          const k = mod(i)
          const d = cross / (COS[k] * (z1 - z0) - SIN[k] * (x1 - x0))
          if (d > 0 && d < hit[k]) hit[k] = d
        }
      }
      const up = high - ey
      for (let i = lo; i < hi; i++) {
        const [k, l] = [mod(i), mod(i + 1)]
        const h = Math.min(up / hit[k], up / hit[l])
        if (h > over[k]) over[k] = h
      }
      // what it takes of the slices that it doesn't fill
      if (lo > a) { const k = mod(lo - 1); const from = a - Math.floor(a); if (from <= right[k]) { right[k] = from; rightHigh[k] = Math.min(up / farA, up / hit[mod(lo)]); join(k) } }
      if (hi < b) { const k = mod(hi); const to = b - hi; if (to >= left[k]) { left[k] = to; leftHigh[k] = Math.min(up / farB, up / hit[k]); join(k) } }
    },
    /** Whether all of a box is behind what was put up so far. */
    hides({ x0, z0, x1, z1, high }: Box, dx: number, dz: number): boolean {
      const [ax, az, bx, bz] = [x0 + dx - ex, z0 + dz - ez, x1 + dx - ex, z1 + dz - ez]
      if (ax <= 0 && bx >= 0 && az <= 0 && bz >= 0) return false
      const up = high - ey
      const near = Math.hypot(Math.max(ax, 0, -bx), Math.max(az, 0, -bz))
      const far = Math.hypot(Math.max(-ax, bx), Math.max(-az, bz))
      const steep = up / (up > 0 ? near : far) + 0.002
      const first = sliceOf(ax, az)
      let [a, b] = [first, first]
      for (const [x, z] of [[bx, az], [bx, bz], [ax, bz]]) {
        let s = sliceOf(x, z)
        s += Math.round((first - s) / SLICES) * SLICES
        a = Math.min(a, s)
        b = Math.max(b, s)
      }
      for (let i = Math.floor(a); i <= Math.floor(b); i++) if (over[mod(i)] < steep) return false
      return true
    },
  }
}
