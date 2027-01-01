/**
 * What a house wears on the outside, along lines that its plan draws: brick along the foot of a wall, and wide frames around the windows and
 * doors in it. As for skins.ts, a line runs along the middle of the wall, with the side it means at its left. In feet.
 */
import type { Plan, Point } from './plan'

export type Facing = NonNullable<Plan['house']['facings']>[number]
export type Framed = NonNullable<Plan['house']['framed']>[number]
/** No wall is thicker than this from its middle to its face. */
const FACE = 0.8

/** How a line lies along a side of a wall, whose ends are from left to right for whoever faces it: from where to where, or null. */
function along(line: [string, Point, Point, ...unknown[]], floor: string | null, u: Point, v: Point): [from: number, to: number] | null {
  const [f, a, b] = line
  const [long, far] = [Math.hypot(v[0] - u[0], v[1] - u[1]), Math.hypot(b[0] - a[0], b[1] - a[1])]
  if ((floor !== null && f !== floor) || long < 0.01 || far < 0.01) return null
  const [x, z] = [(v[0] - u[0]) / long, (v[1] - u[1]) / long]
  // the same way, and the face a little in front of the line
  if (((b[0] - a[0]) * x + (b[1] - a[1]) * z) / far < 0.999) return null
  const out = (u[0] - a[0]) * z - (u[1] - a[1]) * x
  if (out < -0.05 || out > FACE) return null
  const at = (p: Point) => (p[0] - u[0]) * x + (p[1] - u[1]) * z
  const [from, to] = [Math.max(0, at(a)), Math.min(long, at(b))]
  return to - from > 0.05 ? [from, to] : null
}
/** The two faces of a piece of wall, each from left to right for whoever faces it. */
export const sidesOf = ([p, q, r, t]: Point[]): [Point, Point][] => {
  const way = (q[0] - p[0]) * (t[1] - p[1]) - (q[1] - p[1]) * (t[0] - p[0]) > 0
  return way ? [[p, q], [r, t]] : [[q, p], [t, r]]
}
/** The pieces of one side of a wall: those with a facing, and those without. */
export function facedAlong(facings: Facing[] | undefined, floor: string, u: Point, v: Point): { from: number; to: number; facing: Facing | null }[] {
  const long = Math.hypot(v[0] - u[0], v[1] - u[1])
  const out: { from: number; to: number; facing: Facing | null }[] = []
  let done = 0
  for (const { facing, at: [from, to] } of (facings ?? []).flatMap((facing) => { const at = along(facing, floor, u, v); return at ? [{ facing, at }] : [] }).sort((p, q) => p.at[0] - q.at[0])) {
    if (to - done < 0.05) continue
    if (from - done > 0.05) out.push({ from: done, to: from, facing: null })
    out.push({ from: from - done > 0.05 ? from : done, to, facing })
    done = to
  }
  if (long - done > 0.05 || !out.length) out.push({ from: done, to: long, facing: null })
  else out[out.length - 1].to = long
  return out
}
/** Whether what is in a wall there has a wide frame on that side: the middle of an opening on the face, from left to right. floor: null for any, as under a roof. */
export function framedAt(framed: Framed[] | undefined, floor: string | null, u: Point, v: Point): Framed | undefined {
  const long = Math.hypot(v[0] - u[0], v[1] - u[1])
  return framed?.find((f) => { const at = along(f, floor, u, v); return at && at[0] < long / 2 && at[1] > long / 2 })
}
