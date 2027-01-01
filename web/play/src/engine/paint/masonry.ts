/** What a mason adds to a wall that finishes.ts has already put the stones on: an arch with its wedges, corners of cut stone, a row of corbels, soot. */
import type * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { rect } from '@/rules/home/house'
import type { Corner, Solid } from './solid'

/** Wedges around a half circle, with a larger one on top. It looks to the front, and its middle is at x and y. cuts: two paints that take turns. */
export function wedges(q: Solid, x: number, y: number, z: number, r: number, wide: number, deep: number, many: number, cuts: [T.Color, T.Color], up = 1) {
  for (let i = 0; i < many; i++) {
    const key = i === (many - 1) / 2
    const [a, b] = [i / many, (i + 1) / many].map((k) => Math.PI * k + (key ? 0 : 0.004))
    const out = r + wide * (key ? 1.22 : i % 2 ? 1 : 0.88)
    const at = (u: number, l: number, d: number): Corner => [x + Math.cos(u) * l, y + Math.sin(u) * l * up, z + d]
    const far = deep * (key ? 1.35 : 1)
    const [front, back] = [far, 0].map((d) => [at(a, r, d), at(a, out, d), at(b, out, d), at(b, r, d)])
    const paint = cuts[i % 2]
    q.triangles([front[0], front[1], front[2], front[0], front[2], front[3]], paint)
    for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; q.triangles([back[k], back[n], front[n], back[k], front[n], front[k]], paint) }
    q.line(...front, front[0])
  }
}
/** A wall with a round way through it: from one side to the other, from where the arch begins up to the top, and as deep as the wall. */
export function archway(q: Solid, x: number, y: number, z0: number, z1: number, r: number, half: number, top: number, wall: T.Color, under: T.Color) {
  const n = 18
  const on = (i: number): Point => [x - Math.cos((i / n) * Math.PI) * r, y + Math.sin((i / n) * Math.PI) * r]
  for (let i = 0; i < n; i++) {
    const [[a, b], [c, d]] = [on(i), on(i + 1)]
    for (const z of [z0, z1]) q.triangles([[a, b, z], [c, d, z], [c, top, z], [a, b, z], [c, top, z], [a, top, z]], wall)
    q.triangles([[a, b, z0], [c, d, z0], [c, d, z1], [a, b, z0], [c, d, z1], [a, b, z1]], under)
  }
  for (const z of [z0, z1]) q.line(...Array.from({ length: n + 1 }, (_, i): Corner => [...on(i), z] as Corner))
  for (const [a, b] of [[x - half, x - r], [x + r, x + half]]) if (b - a > 0.05) q.prism(rect(a, z0, b - a, z1 - z0), y, top, wall, wall, false)
}
/** Stones along an upright corner, long and short in turns, a hand in front of the wall. in_: which way the wall goes from there, along x and along z. */
export function quoins(q: Solid, x: number, z: number, [ix, iz]: Point, low: number, high: number, step: number, paint: T.Color, out = 0.14) {
  const n = Math.max(1, Math.round((high - low) / step))
  for (let i = 0; i < n; i++) {
    const [a, b] = [i % 2 ? step * 1.9 : step * 1.15, i % 2 ? step * 1.15 : step * 1.9]
    const [x0, x1, z0, z1] = [x - ix * out, x + ix * a, z - iz * out, z + iz * b]
    const [y0, y1] = [low + ((high - low) * i) / n + 0.05, low + ((high - low) * (i + 1)) / n - 0.05]
    q.prism(rect(Math.min(x0, x1), Math.min(z0, z1), Math.abs(x1 - x0), Math.abs(z1 - z0)), y0, y1, paint)
  }
}
/** Stones that stick out and carry something, in a row along x. */
export function corbels(q: Solid, x0: number, x1: number, z: number, y: number, every: number, out: number, paint: T.Color) {
  const n = Math.max(1, Math.round((x1 - x0) / every))
  for (let i = 0; i < n; i++) {
    const [x, w] = [x0 + ((i + 0.5) * (x1 - x0)) / n, every * 0.2]
    const side = (k: number): Corner[] => [[x + k * w, y, z], [x + k * w, y, z + out], [x + k * w, y - out * 0.55, z + out], [x + k * w, y - out * 1.5, z]]
    const [l, r] = [side(-1), side(1)]
    for (const s of [l, r]) { q.triangles([s[0], s[1], s[2], s[0], s[2], s[3]], paint); q.line(...s, s[0]) }
    for (const k of [1, 2]) { q.triangles([l[k], r[k], r[k + 1], l[k], r[k + 1], l[k + 1]], paint); q.line(l[k], r[k]) }
  }
}
/** What a torch has done to the wall above it in six hundred years. It has a clean edge, as everything here. paint: that of the wall, only darker, so that its stones go on. */
export function soot(q: Solid, x: number, y: number, z: number, wide: number, high: number, paint: T.Color) {
  const n = 9
  const at = (i: number, k: number): Corner => {
    const u = i / n
    const w = wide * (0.32 + 0.68 * Math.sin(Math.PI * Math.min(1, u * 1.25 + 0.12)) ** 0.8) * (1 - u ** 3) * (1 + 0.24 * Math.sin(i * 2.7 + x + k))
    return [x + k * w * 0.5 + Math.sin(i * 1.3 + x) * wide * 0.07, y + high * u, z]
  }
  for (let i = 0; i < n; i++) q.triangles([at(i, -1), at(i, 1), at(i + 1, 1), at(i, -1), at(i + 1, 1), at(i + 1, -1)], paint)
}
