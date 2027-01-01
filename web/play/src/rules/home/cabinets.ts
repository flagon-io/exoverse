/**
 * How the cabinets on a wall go together. Each is a piece of its own that can be moved, but it knows what hangs beside it: molding
 * runs on to the next one or goes back to the wall, and a piece that comes close to another one falls into place at its side.
 *
 * A corner piece has its back in a corner: against the wall behind it and the one on its left. Its front runs across.
 */
import type { Item } from './layout'
import type { Point } from './plan'
import { turned } from './house'

/** Tall ones on the floor go with them. */
export const HUNG = ['uppers', 'uppercorner', 'glasscase', 'hood', 'valance', 'nook', 'pantry']
export const isHung = (kind: string) => HUNG.includes(kind)
/** What hangs on a side of a cabinet. top: how high it goes, from the foot of the first one. bend: how the front turns there, in degrees. deep: how far it stands out. */
export type Side = { top: number; bend: number; deep: number } | null
export type Beside = [left: Side, right: Side]

/** How deep a corner piece is where the next one begins. */
export const sideOf = (i: { kind: string; w: number; d: number }) => (i.kind === 'uppercorner' ? Math.min(i.w, i.d) / 2 : i.d)
type Edge = { back: Point; front: Point; deep: number; /** Which way out of the cabinet, and which way its front looks. */ out: Point; face: Point }
/** Both sides of a cabinet, on the plan. */
export function edges(i: Pick<Item, 'kind' | 'x' | 'z' | 'w' | 'd' | 'turn'>): [Edge, Edge] {
  const [u, v, deep] = [i.w / 2, i.d / 2, sideOf(i)]
  const at = (p: Point): Point => turned(i.x, i.z, i.turn, p)
  const way = (p: Point): Point => turned(0, 0, i.turn, p)
  const right: Edge = { back: at([u, -v]), front: at([u, -v + deep]), deep, out: way([1, 0]), face: way([0, 1]) }
  return i.kind === 'uppercorner'
    ? [{ back: at([-u, v]), front: at([-u + deep, v]), deep, out: way([0, 1]), face: way([1, 0]) }, right]
    : [{ back: at([-u, -v]), front: at([-u, -v + deep]), deep, out: way([-1, 0]), face: way([0, 1]) }, right]
}
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1]
const far = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
const fits = (a: Edge, b: Edge) => dot(a.out, b.out) < -0.98 && dot(a.face, b.face) > 0.98
const level = (a: Item, b: Item) => a.layer === b.layer && a.y < b.y + b.h && b.y < a.y + a.h

/** What hangs right beside something. */
export function besideOf(i: Item, all: readonly Item[]): Beside | undefined {
  if (!isHung(i.kind)) return undefined
  const near = all.filter((o) => o.key !== i.key && isHung(o.kind) && level(i, o))
  return edges(i).map((e): Side => {
    const o = near.find((n) => edges(n).some((b) => fits(e, b) && far(e.back, b.back) < 0.1))
    return o ? { top: o.y + o.h - i.y, deep: sideOf(o), bend: [i, o].some((c) => c.kind === 'uppercorner') ? 45 : 0 } : null
  }) as Beside
}
/** Where it goes if it is let go of here: right beside the cabinet whose side is the closest, if one is within reach. */
export function hangBeside<I extends Item>(i: I, all: readonly Item[], reach = 0.8): I {
  if (!isHung(i.kind)) return i
  let best: { far: number; to: I } | null = null
  const taken = (b: Edge, but: Item) => all.some((o) => o.key !== i.key && o !== but && isHung(o.kind) && edges(o).some((c) => fits(b, c) && far(b.back, c.back) < 0.1))
  for (const o of all) {
    if (o.key === i.key || o.layer !== i.layer || !isHung(o.kind)) continue
    for (const b of edges(o)) for (const k of [0, 1]) {
      // turned so that the two sides meet
      const own = edges(i)[k]
      const by = Math.round(((Math.atan2(-b.out[1], -b.out[0]) - Math.atan2(own.out[1], own.out[0])) * 180) / Math.PI)
      const spun = { ...i, turn: (((i.turn + by) % 360) + 360) % 360 }
      const e = edges(spun)[k]
      if (!fits(e, b)) continue
      const to = { ...spun, x: i.x + b.back[0] - e.back[0], z: i.z + b.back[1] - e.back[1], y: Math.abs(i.y - o.y) < 0.6 ? o.y : i.y }
      const d = Math.hypot(to.x - i.x, to.z - i.z)
      if (d < (best?.far ?? reach) && !taken(b, o)) best = { far: d, to }
    }
  }
  return best?.to ?? i
}
