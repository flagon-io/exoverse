/**
 * What one bumps into at a model that nobody drew walls for: wherever its faces stand in the way of somebody on the ground, and all that
 * they go around. Where there is a way in, it stays open.
 */
import type { Part } from '../base/glb'
import type { Point } from '../home/plan'

/** As high over the ground as the middle of whoever walks there, in feet. */
const MIDDLE = 3.5
const LEAST = 2.5
const ACROSS = 150 // cells, at most
const STEP = 4 // feet: roofs that differ by less are one

export function wallsOf(parts: Pick<Part, 'corners' | 'triangles'>[]): { outline: Point[]; low: number; high: number }[] {
  const box = [Infinity, Infinity, -Infinity, -Infinity]
  for (const { corners: c } of parts) for (let i = 0; i < c.length; i += 3) { box[0] = Math.min(box[0], c[i]); box[1] = Math.min(box[1], c[i + 2]); box[2] = Math.max(box[2], c[i]); box[3] = Math.max(box[3], c[i + 2]) }
  const long = Math.max(box[2] - box[0], box[3] - box[1])
  if (!(long > 0)) return []
  const cell = Math.max(LEAST, long / ACROSS)
  // and a row all around it that is open
  const [x0, z0] = [box[0] - cell, box[1] - cell]
  const [nx, nz] = [Math.ceil((box[2] - x0) / cell) + 2, Math.ceil((box[3] - z0) / cell) + 2]
  const [wall, top] = [new Uint8Array(nx * nz), new Float32Array(nx * nz)]
  const on = (x: number, z: number) => Math.floor((z - z0) / cell) * nx + Math.floor((x - x0) / cell)
  for (const { corners: c, triangles: t } of parts) for (let i = 0; i < t.length; i += 3) {
    const p = [0, 1, 2].map((k) => { const v = t[i + k] * 3; return [c[v], c[v + 1], c[v + 2]] })
    // how high it is over each cell, from as many spots as it takes to miss none
    const n = Math.ceil(Math.max(...[0, 1, 2].map((k) => Math.hypot(p[k][0] - p[(k + 1) % 3][0], p[k][2] - p[(k + 1) % 3][2]))) / cell * 1.5) + 1
    for (let a = 0; a <= n; a++) for (let b = 0; a + b <= n; b++) {
      const [u, v, w] = [a / n, b / n, (n - a - b) / n]
      const k = on(p[0][0] * u + p[1][0] * v + p[2][0] * w, p[0][2] * u + p[1][2] * v + p[2][2] * w)
      top[k] = Math.max(top[k], p[0][1] * u + p[1][1] * v + p[2][1] * w)
    }
    const cut: Point[] = []
    for (let k = 0; k < 3; k++) {
      const [a, b] = [p[k], p[(k + 1) % 3]]
      if (a[1] < MIDDLE === b[1] < MIDDLE) continue
      const s = (MIDDLE - a[1]) / (b[1] - a[1])
      cut.push([a[0] + (b[0] - a[0]) * s, a[2] + (b[2] - a[2]) * s])
    }
    if (cut.length < 2) continue
    const m = Math.ceil(Math.hypot(cut[1][0] - cut[0][0], cut[1][1] - cut[0][1]) / cell * 3) + 1
    for (let k = 0; k <= m; k++) wall[on(cut[0][0] + (cut[1][0] - cut[0][0]) * (k / m), cut[0][1] + (cut[1][1] - cut[0][1]) * (k / m))] = 1
  }
  // whoever comes from outside gets this far
  const out = new Uint8Array(nx * nz)
  const go = [0]
  out[0] = 1
  while (go.length) {
    const k = go.pop()!
    const x = k % nx
    for (const [n, ok] of [[k - 1, x > 0], [k + 1, x < nx - 1], [k - nx, k >= nx], [k + nx, k < nx * (nz - 1)]] as const) if (ok && !out[n] && !wall[n]) { out[n] = 1; go.push(n) }
  }
  const high = (k: number) => (out[k] ? 0 : Math.max(MIDDLE * 2, Math.ceil(top[k] / STEP) * STEP))
  // as few boxes as it takes: along a row, and then down as far as the next rows are the same
  const done = new Uint8Array(nx * nz)
  const all: { outline: Point[]; low: number; high: number }[] = []
  for (let k = 0; k < nx * nz; k++) {
    const h = high(k)
    if (!h || done[k]) continue
    const same = (n: number) => !done[n] && high(n) === h
    let w = 1
    while ((k + w) % nx && same(k + w)) w++
    let d = 1
    while (k + d * nx < nx * nz && Array.from({ length: w }, (_, i) => k + d * nx + i).every(same)) d++
    for (let j = 0; j < d; j++) done.fill(1, k + j * nx, k + j * nx + w)
    const [a, b] = [x0 + (k % nx) * cell, z0 + Math.floor(k / nx) * cell]
    all.push({ outline: [[a, b], [a + w * cell, b], [a + w * cell, b + d * cell], [a, b + d * cell]], low: -2, high: h })
  }
  return all
}
