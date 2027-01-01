/** Keeps a spot out of an outline: the camera out of a house. */
import type { Point } from '../home/plan'
import { inside } from '../home/house'

/** How far a spot is from an outline, less than nothing inside of it, and the nearest spot that is as far outside as it should be. */
export function clearOf(q: Point[], x: number, z: number, room: number): { off: number; to: Point } {
  let [best, bx, bz, ox, oz] = [Infinity, x, z, 0, 1]
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
    const [a, b] = [q[j], q[i]]
    const [ex, ez] = [b[0] - a[0], b[1] - a[1]]
    const long = ex * ex + ez * ez
    if (!long) continue
    const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / long))
    const [px, pz] = [a[0] + ex * t, a[1] + ez * t]
    const d = Math.hypot(x - px, z - pz)
    if (d >= best) continue
    ;[best, bx, bz, ox, oz] = [d, px, pz, ez / Math.sqrt(long), -ex / Math.sqrt(long)]
  }
  const within = inside(q, x, z)
  // away from the wall: the way one stands from it, or right out of it for whoever stands in it
  const [ux, uz] = best > 0.01 ? [((x - bx) / best) * (within ? -1 : 1), ((z - bz) / best) * (within ? -1 : 1)] : inside(q, bx + ox * 0.05, bz + oz * 0.05) ? [-ox, -oz] : [ox, oz]
  return { off: within ? -best : best, to: [bx + ux * room, bz + uz * room] }
}
