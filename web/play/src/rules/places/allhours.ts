/** How far Allhours goes, in feet: along the backs of its houses, around the arena and the studio lot, and out onto the pier. What stands past it is only there to be seen. */
import type { Point } from '../home/plan'

/** The bowl around the Pit: straight on both sides, and round behind the stage. out: how far behind its front row. */
export const BOWL = { x: 172, from: -252, to: -420, round: 92, deep: 46, base: 20, rows: 9, row: 4.6, up: 3.2, first: 3 }
/** Along it, from the front right over the back to the front left. u: 0 to 1 on the right side, 1 to 2 around the back, 2 to 3 on the left. */
export function bowlAt(u: number, out = 0): Point {
  if (u <= 1) return [BOWL.x + out, BOWL.from + (BOWL.to - BOWL.from) * u]
  if (u >= 2) return [-BOWL.x - out, BOWL.to + (BOWL.from - BOWL.to) * (u - 2)]
  const a = (u - 1) * Math.PI
  return [Math.cos(a) * (BOWL.x + out), BOWL.to - Math.sin(a) * (BOWL.round + out)]
}
/** How far behind the front row a spot is, or null where there is no bowl. */
export function bowlOut(x: number, z: number): number | null {
  if (z > BOWL.from || Math.abs(x) > BOWL.x + BOWL.deep || z < BOWL.to - BOWL.round - BOWL.deep) return null
  if (z >= BOWL.to) return Math.abs(x) >= BOWL.x ? Math.abs(x) - BOWL.x : null
  const over = (o: number) => Math.hypot(x / (BOWL.x + o), (z - BOWL.to) / (BOWL.round + o)) - 1
  if (over(0) < 0 || over(BOWL.deep) > 0) return null
  let [a, b] = [0, BOWL.deep]
  for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (over(m) > 0) a = m; else b = m }
  return a
}
/** How high one stands up there. */
export function bowlHigh(x: number, z: number): number | null {
  const out = bowlOut(x, z)
  if (out === null) return null
  return BOWL.base + Math.max(0, Math.min(BOWL.rows - 1, Math.floor((out - BOWL.first) / BOWL.row))) * BOWL.up
}

/** The lot behind the sets, with a sky painted around it. */
export const LOT = { x: 160, from: 90, to: 212, corner: 34, high: 78 }
/** Where the fair ends, to both sides. */
export const FAIR = { north: -318, south: 110, west: 222 }

export const CITY: Point[] = [
  // the studio lot, and the avenue up to it
  [-96, 62], [-96, LOT.from], [-LOT.x, LOT.from], [-LOT.x, LOT.to - LOT.corner], [-LOT.x + LOT.corner, LOT.to], [LOT.x - LOT.corner, LOT.to], [LOT.x, LOT.to - LOT.corner], [LOT.x, LOT.from], [96, LOT.from], [96, 62],
  // the Lobby, and the south side of First Street
  [122, 62], [122, 38], [156, 38], [156, -32], [FAIR.west, -32],
  // the fair, its hotel, and the pier
  [FAIR.west, 118], [360, 118], [360, FAIR.south], [453, FAIR.south], [453, -79], [635, -79], [635, -60], [686, -60], [686, -132], [635, -132], [635, -113], [453, -113], [453, FAIR.north], [FAIR.west, FAIR.north],
  // the north side of First Street, and the avenue down to the Pit
  [FAIR.west, -161], [108, -161], [108, -230], [BOWL.x + BOWL.deep, -230],
  ...Array.from({ length: 33 }, (_, i): Point => bowlAt(1 + i / 32, BOWL.deep)),
  // the avenue and both sides of the Mile, up to the back of the hotel at its end
  [-BOWL.x - BOWL.deep, -230], [-108, -230], [-108, -193], [-350, -193], [-404, -188], [-404, -56], [-350, -52], [-108, -52], [-108, 62],
]
