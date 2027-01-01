/** What famous buildings share: a wall one can hang things on, windows with panes, balusters, half round heads. */
import * as T from 'three'
import type { Kit } from '@/scene/earth/landmarks'
import type { Corner } from '@/engine/paint/solid'

export const { cos, sin, PI, abs } = Math
export const paint = (c: string) => new T.Color(c)
/** A wall: along it, up, and out of it. */
export type Wall = (u: number, y: number, d?: number) => Corner
/** One that stands at a spot; way: 0 looks to the front, 1 to the right, 2 to the back, 3 to the left. u goes to the right as one looks at it. */
export const wallAt = (x: number, z: number, way: number): Wall => (u, y, d = 0) => (way === 0 ? [x + u, y, z + d] : way === 1 ? [x + d, y, z - u] : way === 2 ? [x - u, y, z - d] : [x - d, y, z + u])
export const pane = (k: Kit, at: Wall, u0: number, u1: number, y0: number, y1: number, d: number, c: T.Color, inked = false) => k.quad(at(u0, y0, d), at(u1, y0, d), at(u1, y1, d), at(u0, y1, d), c, inked)
/** A slab on a wall that stands out of it, with its sides. */
export function slab(k: Kit, at: Wall, u0: number, u1: number, y0: number, y1: number, d: number, c: T.Color, inked = true, from = 0) {
  pane(k, at, u0, u1, y0, y1, d, c, inked)
  k.quad(at(u0, y1, d), at(u1, y1, d), at(u1, y1, from), at(u0, y1, from), c); k.quad(at(u0, y0, from), at(u1, y0, from), at(u1, y0, d), at(u0, y0, d), c)
  k.quad(at(u0, y0, from), at(u0, y0, d), at(u0, y1, d), at(u0, y1, from), c); k.quad(at(u1, y0, d), at(u1, y0, from), at(u1, y1, from), at(u1, y1, d), c)
}
/** A window with panes in it, a frame and a sill, and a round head if one wants. */
export function sash(k: Kit, at: Wall, u: number, y: number, w: number, h: number, o: { glass: T.Color; trim: T.Color; panes?: [number, number]; round?: boolean; frame?: number; key?: boolean }) {
  const f = o.frame ?? 0.45
  const [a, b] = [u - w / 2, u + w / 2]
  pane(k, at, a - f, b + f, y - f, y + h + (o.round ? 0 : f), 0.18, o.trim, true)
  pane(k, at, a, b, y, y + h, 0.26, o.glass, true)
  if (o.round) for (let i = 0; i < 8; i++) {
    const p = (j: number, r: number, d: number) => at(u + cos((1 - j / 8) * PI) * r, y + h + sin((j / 8) * PI) * r, d)
    k.quad(p(i, w / 2, 0.18), p(i, w / 2 + f, 0.18), p(i + 1, w / 2 + f, 0.18), p(i + 1, w / 2, 0.18), o.trim); k.s.line(p(i, w / 2 + f, 0.18), p(i + 1, w / 2 + f, 0.18)); k.s.line(p(i, w / 2, 0.26), p(i + 1, w / 2, 0.26))
    k.s.triangles([at(u, y + h, 0.26), p(i + 1, w / 2, 0.26), p(i, w / 2, 0.26)], o.glass)
    if (i === 2 || i === 4 || i === 6) k.s.line(at(u, y + h, 0.3), p(i, w / 2, 0.3))
  }
  const [n, m] = o.panes ?? [3, 6]
  const t = 0.09
  for (let i = 1; i < n; i++) { const x = a + (w * i) / n; pane(k, at, x - t, x + t, y, y + h, 0.32, o.trim) }
  for (let j = 1; j < m; j++) { const z = y + (h * j) / m; pane(k, at, a, b, z - t * (j * 2 === m ? 2 : 1), z + t, 0.32, o.trim) }
  slab(k, at, a - f - 0.3, b + f + 0.3, y - f - 0.5, y - f, 0.6, o.trim)
  if (o.key) slab(k, at, u - 0.5, u + 0.5, y + h + (o.round ? w / 2 : 0), y + h + (o.round ? w / 2 : 0) + 1.5, 0.5, o.trim)
}
/** A row of balusters with posts, along a wall's line at some height. */
export function balustrade(k: Kit, at: Wall, u0: number, u1: number, y: number, high: number, c: T.Color, each = 1.4, d = 0) {
  const n = Math.max(1, Math.round((u1 - u0) / each))
  const strip = (a: number, b: number, lo: number, hi: number, thick: number) => { const q = [at(a, 0, d - thick), at(b, 0, d - thick), at(b, 0, d + thick), at(a, 0, d + thick)]; k.s.prism(q.map((p) => [p[0], p[2]]), lo, hi, c) }
  strip(u0, u1, y, y + high * 0.16, 0.4); strip(u0, u1, y + high * 0.84, y + high, 0.4)
  for (let i = 0; i < n; i++) { const u = u0 + ((i + 0.5) / n) * (u1 - u0); for (const s of [-1, 1]) { const w = each * 0.24; k.quad(at(u - w * s, y + high * 0.16, d), at(u + w * s, y + high * 0.16, d), at(u + w * s, y + high * 0.84, d), at(u - w * s, y + high * 0.84, d), c) } }
}
