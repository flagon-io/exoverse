/** What a roof is covered with and what stands on it, the same for the house one lives in and for the one on the table of the Editor. */
import * as T from 'three'
import type { Frame } from '@/rules/home/plan'
import type { House } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { type Laid, SKINS } from '@/rules/home/skins'
import { made } from '@/engine/paint/finishes'
import type { Solid } from '@/engine/paint/solid'
import { cladding, HOUSE as COLORS } from '@/engine/paint/tints'

type Spot = [x: number, y: number, z: number]
type Roofs = House['ROOFS']
/** The paint for each roof by its name: for one that is level, and for one with a slope. */
export function coversOf({ covers = {}, colors }: Frame) {
  const like = (color: string, kind = 'shingles') => {
    // larger than life, so that there is a roof from across the street as well
    const laid = kind === 'tiles' ? made('tiles', color, { wear: 1 }) : kind === 'metal' ? made('corrugated', color, { size: 5 }) : kind === 'planks' ? made('planks', color, { size: 1.5, wear: 1 }) : made('shingles', color, { size: 1.5, wear: 1 })
    return { level: new T.Color(color), laid }
  }
  const usual = like(colors?.roof ?? COLORS.roof)
  const own = new Map(Object.entries(covers).map(([name, c]) => [name, like(c.color ?? colors?.roof ?? COLORS.roof, c.made)]))
  return (name: string) => own.get(name) ?? usual
}
/** What decks, porches and steps are laid with, and what a foot of stone looks like. */
export const laidWith = (what: string) => {
  const [of, color] = what.split(':')
  return of === 'wood' ? made('planks', color ?? '#b58d66', { size: 0.5, turn: 90, wear: 1 }) : of === 'brick' ? made('brick', color ?? COLORS.brick, { wear: 1 }) : made('concrete', color ?? '#cfc7b8', { wear: 1 })
}
/** What one side of a wall shows. usual: the color it would have without. */
export function skinned([, , , color, kind]: Laid, usual: string, indoors: boolean): T.Color {
  const c = color ?? (kind && SKINS[kind].color) ?? usual
  if (!kind) return indoors ? made('plaster', c) : cladding(c)
  if (kind === 'paint') return new T.Color(c)
  const wear = indoors ? 0 : 1
  if (kind === 'boards') return made('clapboard', c)
  if (kind === 'stone') return made('ashlar', c, { wear, size: indoors ? 0.75 : 1 })
  if (kind === 'paper') return made('paper', c, { wear: 1 })
  return kind === 'plaster' || kind === 'tile' ? made(kind, c) : made(kind, c, { wear })
}
/** The lines where two slopes meet: ridges, hips and valleys. gentle: only those that bend too little to be seen by whoever looks for edges. */
export function creases(roofs: Roofs, gentle = false): [Spot, Spot][] {
  const faces = roofs.map(({ outline, height }) => { const o = height(0, 0); const [x, z] = [height(1, 0) - o, height(0, 1) - o]; return { outline, height, n: [x, 1, z].map((v) => v / Math.hypot(x, 1, z)) } })
  const out: [Spot, Spot][] = []
  faces.forEach((f, i) => { for (const g of faces.slice(i + 1)) {
    const same = f.n.reduce((s, v, k) => s + v * g.n[k], 0)
    if (same > 0.9999 || (gentle && same < 0.78)) continue
    f.outline.forEach((a, j) => {
      const b = f.outline[(j + 1) % f.outline.length]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (long < 0.05) return
      const [u, v] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
      const at = ([x, z]: Point) => [(x - a[0]) * u + (z - a[1]) * v, Math.abs((z - a[1]) * u - (x - a[0]) * v)]
      g.outline.forEach((c, k) => {
        const [[p, off], [q, far]] = [at(c), at(g.outline[(k + 1) % g.outline.length])]
        const [from, to] = [Math.max(0, Math.min(p, q)), Math.min(long, Math.max(p, q))]
        if (off > 0.03 || far > 0.03 || to - from < 0.05) return
        const [s, t] = [from, to].map((k): Point => [a[0] + u * k, a[1] + v * k])
        if (Math.abs(f.height(...s) - g.height(...s)) < 0.05 && Math.abs(f.height(...t) - g.height(...t)) < 0.05) out.push([[s[0], f.height(...s), s[1]], [t[0], f.height(...t), t[1]]])
      })
    })
  } })
  return out
}
/** A pane in its frame, on a slope or upright: the frame goes into the drawing, and the corners of the glass come back, by the triangle. */
export function framed(s: Solid, pane: number[][], paint: T.Color): number[] {
  const q = pane.map(([x, z, y]) => new T.Vector3(x, y, z))
  const [u, v] = [q[1].clone().sub(q[0]), q[3].clone().sub(q[0])]
  const [w, h] = [u.length(), v.length()]
  u.normalize(); v.normalize()
  const n = u.clone().cross(v).normalize()
  // out of the slope, or out of the wall
  if (n.y < -1e-3 || (Math.abs(n.y) <= 1e-3 && n.dot(new T.Vector3(0, 1, 0).cross(u)) > 0)) n.negate()
  const at = (a: number, b: number, c: number): Spot => { const p = q[0].clone().addScaledVector(u, a).addScaledVector(v, b).addScaledVector(n, c); return [p.x, p.y, p.z] }
  const bar = (a0: number, b0: number, a1: number, b1: number) => {
    const c = [[a0, b0, -0.2], [a1, b0, -0.2], [a1, b1, -0.2], [a0, b1, -0.2], [a0, b0, 0.1], [a1, b0, 0.1], [a1, b1, 0.1], [a0, b1, 0.1]].map(([a, b, c]) => at(a, b, c))
    for (const [i, j, k, l] of [[4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) { s.triangles([c[i], c[j], c[k], c[i], c[k], c[l]], paint); s.line(c[i], c[j], c[k], c[l], c[i]) }
  }
  const t = 0.16
  bar(-t, -t, w + t, 0); bar(-t, h, w + t, h + t); bar(-t, 0, 0, h); bar(w, 0, w + t, h)
  const many = Math.abs(n.y) > 0.1 ? 1 : Math.max(1, Math.round(w / 2.2))
  for (let i = 1; i < many; i++) bar((w * i) / many - 0.05, 0, (w * i) / many + 0.05, h)
  // what is behind it is an attic, which nobody has lit
  s.triangles([at(0, 0, -0.06), at(w, 0, -0.06), at(w, h, -0.06), at(0, 0, -0.06), at(w, h, -0.06), at(0, h, -0.06)], new T.Color('#5f8f9f'))
  return [at(0, 0, 0), at(w, 0, 0), at(w, h, 0), at(0, 0, 0), at(w, h, 0), at(0, h, 0)].flat()
}
