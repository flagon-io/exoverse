/** A ship that lands by itself: it brakes over the spot, sinks quickly from high up and slowly at the end, and only goes down where there is room. In feet. */
import type { Point } from '../home/plan'
import type { V3 } from './planets'

/** From here on down it can be told to land. */
export const LOW = 2500
/** How fast it comes down at some height over the ground. */
export const sinks = (gap: number) => Math.min(260, 3.2 + gap * 0.62)
/** How far aside it may still be from its spot at some height, before it waits there. */
const strays = (gap: number) => 6 + gap * 0.5

/** One moment of it. off: how far it still has to go aside. Gives the pace for the next one. */
export function sink([vx, vy, vz]: V3, [dx, dz]: Point, gap: number, seconds: number): V3 {
  // as on a spring that never swings past where it ends
  const w = 1.5
  const s = Math.min(seconds, 0.1)
  const aside = (v: number, d: number) => { const e = Math.exp(-w * s); return (v - w * (v - w * d) * s) * e }
  const [a, b] = [aside(vx, dx), aside(vz, dz)]
  const want = Math.hypot(dx, dz) < strays(gap) ? -sinks(gap) : gap < 60 ? 4 : 0
  return [a, vy + (want - vy) * (1 - Math.exp(-3.2 * s)), b]
}

/** The closest spot around one where a ship finds room, in rings that get wider. */
export function berth(x: number, z: number, free: (x: number, z: number) => boolean, most = 220): Point | null {
  if (free(x, z)) return [x, z]
  for (let far = 14; far <= most; far *= 1.3) {
    const n = Math.max(8, Math.round((far * Math.PI * 2) / 16))
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + far; const [u, v] = [x + Math.cos(a) * far, z + Math.sin(a) * far]; if (free(u, v)) return [u, v] }
  }
  return null
}
/** Where all of a ship stands, from the middle of it. */
export const PADS: Point[] = [[0, 0], [11, 0], [-11, 0], [0, 11], [0, -11], [8, 8], [-8, 8], [8, -8], [-8, -8]]
