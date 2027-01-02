import { inside } from '../home/house'
import type { Point } from '../home/plan'

/** The box around each, one after the other: x0, z0, x1, z1. */
const boxes = new WeakMap<object, Float64Array>()
function boxesOf(all: readonly { outline: Point[] }[]) {
  let b = boxes.get(all)
  if (b?.length === all.length * 4) return b
  b = new Float64Array(all.length * 4)
  for (let i = 0; i < all.length; i++) {
    let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity]
    for (const [x, z] of all[i].outline) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z) }
    b.set([x0, z0, x1, z1], i * 4)
  }
  boxes.set(all, b)
  return b
}
/** The first of them that a spot is inside of. The same list is asked again and again, so what lies nowhere near is known by its box. None of their outlines may change. */
export function under<A extends { outline: Point[] }>(all: readonly A[], x: number, z: number): A | undefined {
  const b = boxesOf(all)
  for (let i = 0, k = 0; i < all.length; i++, k += 4) if (x >= b[k] && z >= b[k + 1] && x <= b[k + 2] && z <= b[k + 3] && inside(all[i].outline, x, z)) return all[i]
  return undefined
}
