/** Finds what lies around a spot without asking everything there is: a downtown tile has a thousand houses and as many lots. */
import type { Point } from '../home/plan'

const CELL = 48 // feet

export type Box = [x0: number, z0: number, x1: number, z1: number]
/** What an outline fits into, and a hair more, for what a computer rounds off. */
export function boxOf(outline: Point[]): Box {
  let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const [x, z] of outline) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z) }
  return [x0 - 0.01, z0 - 0.01, x1 + 0.01, z1 + 0.01]
}

/** Sorts things by where they are. outline: of what; by: how many feet around it still count. Gives back a question: what could be at a spot. */
export function around<O>(all: O[], outline: (o: O) => Point[], by: number | ((o: O) => number) = 0): (x: number, z: number) => O[] {
  const cells = new Map<number, O[]>()
  const key = (i: number, j: number) => (i + 5000) * 10_000 + j + 5000
  for (const o of all) {
    const more = typeof by === 'number' ? by : by(o)
    let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity]
    for (const [x, z] of outline(o)) [x0, z0, x1, z1] = [Math.min(x0, x), Math.min(z0, z), Math.max(x1, x), Math.max(z1, z)]
    for (let i = Math.floor((x0 - more) / CELL); i <= Math.floor((x1 + more) / CELL); i++)
      for (let j = Math.floor((z0 - more) / CELL); j <= Math.floor((z1 + more) / CELL); j++) {
        const k = key(i, j)
        const own = cells.get(k)
        if (own) own.push(o)
        else cells.set(k, [o])
      }
  }
  const none: O[] = []
  return (x, z) => cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? none
}
/** The pieces of streets, each by itself: a long one would be around everywhere. */
export const pieces = <R extends { line: Point[] }>(roads: R[]) => roads.flatMap((road) => road.line.slice(1).map((b, i) => ({ road, line: [road.line[i], b] as Point[] })))
