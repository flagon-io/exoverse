/**
 * Fences and hedges that somebody drew: a line with a kind, and the gates in it. The home file keeps them the way they were drawn, and what
 * stands there is worked out here, for whoever draws it, walks into it or goes around it. The `fences` of a site are plain lines, as a
 * house that is built from parts has them. Feet, on the plan of the lot; heights count from the ground right there, so that a fence goes along with a slope.
 */
import type { z } from '../base/zod'
import type { FENCE } from './blueprint.schema'
import type { Point } from './plan'

export type Fence = z.infer<typeof FENCE>
export type FenceGate = NonNullable<Fence['gates']>[number]
export type FenceKind = Fence['kind']
/** high: as it comes, in feet. wide: how much of the ground it takes. gate: what hangs in it. */
export const FENCES: Record<FenceKind, { name: string; high: number; wide: number; color: string; gate: Exclude<FenceKind, 'hedge'> }> = {
  picket: { name: 'Pickets', high: 3.5, wide: 0.24, color: '#fbf8f0', gate: 'picket' },
  panel: { name: 'Privacy', high: 6, wide: 0.24, color: '#fbfbf7', gate: 'panel' },
  boards: { name: 'Wood boards', high: 6, wide: 0.24, color: '#b98a5e', gate: 'boards' },
  rails: { name: 'Split rail', high: 3.8, wide: 0.24, color: '#9a7350', gate: 'rails' },
  iron: { name: 'Iron', high: 4.5, wide: 0.16, color: '#34343c', gate: 'iron' },
  hedge: { name: 'Hedge', high: 4, wide: 2.2, color: '#4fa05a', gate: 'picket' },
}
export const [LOWEST, HIGHEST] = [2, 8] // feet
/** What one looks like. */
export type FenceLook = { kind: FenceKind; high: number; color: string }
export const lookOf = (f: Pick<Fence, 'kind' | 'high' | 'color'>): FenceLook => ({ kind: f.kind, high: f.high ?? FENCES[f.kind].high, color: f.color ?? FENCES[f.kind].color })
/** The gate in one: a hedge gets a small white one. */
export const gateLook = (f: Fence): FenceLook => (f.kind === 'hedge' ? { kind: 'picket', high: Math.min(4, lookOf(f).high), color: FENCES.picket.color } : lookOf(f))

const far = (p: Point, q: Point) => Math.hypot(q[0] - p[0], q[1] - p[1])
/** How far along the line each corner is, and at last how long all of it is. */
export const cornersAt = (path: Point[]) => { let d = 0; return path.map((p, i) => (d += i ? far(path[i - 1], p) : 0)) }
/** A spot so far along the line, the way it runs there, and on which stretch that is. */
export function alongLine(path: Point[], d: number): { at: Point; dir: Point; i: number } {
  const marks = cornersAt(path)
  let i = 0
  while (i < path.length - 2 && marks[i + 1] <= d) i++
  const [a, b] = [path[i], path[i + 1]]
  const l = far(a, b) || 1
  const dir: Point = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  const k = Math.max(0, Math.min(l, d - marks[i]))
  return { at: [a[0] + dir[0] * k, a[1] + dir[1] * k], dir, i }
}
/** What stands between the gates, straight stretch by straight stretch. more: feet that are left out on either side of a gate. */
export function stretches(f: Fence, more = 0): [Point, Point][] {
  const marks = cornersAt(f.path)
  const gaps = (f.gates ?? []).map((g) => [g.at - g.width / 2 - more, g.at + g.width / 2 + more])
  return f.path.slice(1).flatMap((b, i) => {
    const a = f.path[i]
    let left = [[marks[i], marks[i + 1]]]
    for (const [from, to] of gaps) left = left.flatMap(([x, y]) => [[x, Math.min(y, from)], [Math.max(x, to), y]].filter(([u, v]) => v - u > 0.05))
    const l = marks[i + 1] - marks[i] || 1
    const on = (d: number): Point => [a[0] + ((b[0] - a[0]) * (d - marks[i])) / l, a[1] + ((b[1] - a[1]) * (d - marks[i])) / l]
    return left.map(([x, y]): [Point, Point] => [on(x), on(y)])
  })
}
/** A stretch of a hedge, which grows on around the corner it ends at. */
export function grown(f: Fence, [a, b]: [Point, Point]): [Point, Point] {
  const l = far(a, b) || 1
  const [x, z] = [((b[0] - a[0]) / l) * FENCES[f.kind].wide * 0.42, ((b[1] - a[1]) / l) * FENCES[f.kind].wide * 0.42]
  const n = f.path.length - 1
  const inner = far(f.path[0], f.path[n]) < 0.05 ? f.path : f.path.slice(1, n)
  const corner = (p: Point) => inner.some((c) => far(c, p) < 0.05)
  return [corner(a) ? [a[0] - x, a[1] - z] : a, corner(b) ? [b[0] + x, b[1] + z] : b]
}
/** A gate that hangs in one: from its hinge to its latch, and how far around it goes when it opens. */
export type Swing = { id: string; hinge: Point; latch: Point; turn: number; look: FenceLook }
export const swings = (f: Fence): Swing[] => (f.gates ?? []).filter((g) => !g.gap).map((g) => {
  const [a, b] = [alongLine(f.path, g.at - g.width / 2 + 1e-6).at, alongLine(f.path, g.at + g.width / 2 - 1e-6).at]
  return { id: `${f.id} ${g.id}`, hinge: a, latch: b, turn: g.swing === 'left' ? -90 : 90, look: gateLook(f) }
})
