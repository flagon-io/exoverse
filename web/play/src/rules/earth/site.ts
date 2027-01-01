/** A building of the map that somebody has a model of: where the model goes, which way it faces, and what makes room for it. */
import type { Point } from '../home/plan'

/** mid: the middle of the box around it. turn: degrees clockwise, with its front to the street. wide, deep and high: feet, as the map has them. */
export type Site = { mid: Point; turn: number; wide: number; deep: number; high: number }

/** front: where its street runs past, if the map knows. */
export function siteOf(outline: readonly Point[], high: number, front?: Point): Site {
  // its longest wall says how it lies
  let [long, way] = [0, 0]
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length]
    const l = Math.hypot(q[0] - p[0], q[1] - p[1])
    if (l > long + 0.01) [long, way] = [l, Math.atan2(q[1] - p[1], q[0] - p[0])]
  })
  const [cos, sin] = [Math.cos(way), Math.sin(way)]
  const [us, vs] = [outline.map(([x, z]) => x * cos + z * sin), outline.map(([x, z]) => z * cos - x * sin)]
  const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)]
  const [u, v] = [(u0 + u1) / 2, (v0 + v1) / 2]
  const mid: Point = [u * cos - v * sin, u * sin + v * cos]
  // of its four sides the one that looks most toward the street is the front
  const to = front ? Math.atan2(front[1] - mid[1], front[0] - mid[0]) : way + Math.PI / 2
  const k = Math.round((to - way) / (Math.PI / 2))
  const faces = way + (k * Math.PI) / 2
  const turn = (((faces * 180) / Math.PI - 90) % 360 + 360) % 360
  const [a, b] = [u1 - u0, v1 - v0]
  return { mid, turn: Math.round(turn * 10) / 10, wide: k % 2 ? a : b, deep: k % 2 ? b : a, high }
}

/** Circles along the longer way of something that is so wide and so deep, in which the map makes room: the same as RoomFor in internal/land. */
export function roomFor(wide: number, deep: number): [x: number, z: number, r: number][] {
  const [r, long] = [Math.min(wide, deep) / 2, Math.abs(wide - deep) / 2]
  const far = r * 1.15 + 12
  if (!long) return [[0, 0, far]]
  const n = Math.max(1, Math.ceil(long / Math.max(30, r)))
  return Array.from({ length: n * 2 + 1 }, (_, i) => { const at = -long + (long * i) / n; return wide < deep ? [0, at, far] : [at, 0, far] })
}
