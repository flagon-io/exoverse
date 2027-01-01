/** Where a door goes that somebody shoots: flat on a wall, or upright on the ground in front of them. In feet, and it knows the place only by what a line meets in it. */
import type { V3 } from '../space/planets'

export type Doorway = { x: number; y: number; z: number; /** Around the vertical, as three.js counts: at 0 it looks to +z. */ turn: number; /** On a wall there is no other side. */ wall: boolean }
type Place = {
  /** How far it is to the first solid thing that way, or null. */
  meets: (p: V3, way: V3, most: number) => number | null
  /** How high the ground is at a spot, for somebody whose feet are that high. */
  floor: (x: number, z: number, feet: number) => number
}
export const SHOT = 60 // feet it goes, and no further
const AHEAD = 17 // where it opens when nothing is in the way
const MOST = 26 // on open ground, however far one aims: nobody wants to run after their own door
const OFF = 0.14 // from a wall, or the two would be drawn in one place
export const HALF = 2.4 // of how wide it is

export function doorway(from: V3, feet: number, yaw: number, pitch: number, { meets, floor }: Place): Doorway {
  const way: V3 = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)]
  const [u, v] = [-Math.sin(yaw), -Math.cos(yaw)]
  const hit = meets(from, way, SHOT)
  const flat = Math.hypot(way[0], way[2])
  const on = (x: number, z: number) => { const y = floor(x, z, feet); return y < feet - 14 ? feet : y }
  if (hit !== null && flat > 0.6) {
    const at: V3 = [from[0] + way[0] * hit, from[1] + way[1] * hit, from[2] + way[2] * hit]
    const y = on(at[0] - u * 0.8, at[2] - v * 0.8)
    // a wall, and not the ground: what is left and right of it has to be in one line with it
    if (at[1] > y + 0.8) {
      const side = (k: number) => { const f = meets([from[0] - v * k, Math.min(from[1], y + 4), from[2] + u * k], [u, 0, v], SHOT); return f === null ? null : ([from[0] - v * k + u * f, from[2] + u * k + v * f] as const) }
      const [l, m, r] = [side(-0.9), side(0), side(0.9)]
      if (l && m && r) {
        const [a, b] = [r[0] - l[0], r[1] - l[1]]
        const long = Math.hypot(a, b)
        const bent = Math.abs((m[0] - l[0]) * b - (m[1] - l[1]) * a) / long
        if (bent < 0.12 && long < 5) {
          let [p, q] = [-b / long, a / long]
          if (p * u + q * v > 0) [p, q] = [-p, -q]
          return { x: m[0] + p * OFF, y: on(m[0] + p, m[1] + q), z: m[1] + q * OFF, turn: Math.atan2(p, q), wall: true }
        }
      }
    }
  }
  // upright in front of whoever shoots, looking at them
  let far = hit === null ? AHEAD : Math.min(MOST, Math.max(5, hit * flat - 1.5))
  const stop = meets([from[0], feet + 3, from[2]], [u, 0, v], far + 2.4)
  if (stop !== null) far = Math.min(far, Math.max(2.2, stop - 2.4))
  const [x, z] = [from[0] + u * far, from[2] + v * far]
  return { x, y: on(x, z), z, turn: Math.atan2(-u, -v), wall: false }
}

/** Whether somebody who was at one spot and is at another now has gone into it. */
export function entered(d: Doorway, was: V3, now: V3): boolean {
  const [n, m] = [Math.sin(d.turn), Math.cos(d.turn)]
  const off = ([x, , z]: V3) => (x - d.x) * n + (z - d.z) * m
  const across = (now[0] - d.x) * m - (now[2] - d.z) * n
  if (Math.abs(across) > HALF || now[1] < d.y - 4 || now[1] > d.y + 7) return false
  const [a, b] = [off(was), off(now)]
  return Math.abs(b) < (d.wall ? 1.7 : 0.9) || a * b < 0
}
