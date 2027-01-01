/**
 * The blue stones that gates run on. They come in two halves, and whatever goes into one comes out of the other: each half sits at the top of a ring,
 * in a housing with two claws. An empty housing is a gate that somebody has shut for good. See docs/story.md, “The glass”.
 */
import * as T from 'three'
import type { Solid } from '@/engine/paint/solid'
import { thing } from '@/scene/space/surface'

const paint = (c: string) => new T.Color(c)
/** Half of one: round at the back, and flat where the other half was. r: how large it is. */
export function halfStone(s: Solid, r: number, at: [number, number, number] = [0, 0, 0], turn = 0) {
  const put = (g: T.BufferGeometry, c: string, sharp = 20) => s.add(g.rotateZ(turn).translate(...at), paint(c), sharp)
  put(new T.CylinderGeometry(r * 0.62, r, r * 0.7, 7).translate(0, r * 0.35, 0), '#2f7fe8')
  put(new T.ConeGeometry(r * 0.62, r * 0.55, 7).translate(0, r * 0.97, 0), '#6fc0ff')
  put(new T.CylinderGeometry(r * 0.86, r * 0.86, r * 0.08, 7).translate(0, -r * 0.03, 0), '#d6f1ff')
}
/** What holds one, at the top of a ring, with its foot at the origin. stone: what shows once there is one in it. */
export function housing(size: number) {
  const root = thing((s) => {
    s.add(new T.CylinderGeometry(size * 1.15, size * 1.35, size * 0.7, 10).translate(0, size * 0.35, 0), paint('#454c5a'), 30)
    s.add(new T.CylinderGeometry(size * 1.22, size * 1.22, size * 0.2, 10).translate(0, size * 0.72, 0), paint('#d9a441'), 30)
    for (const k of [-1, 1]) {
      s.add(new T.BoxGeometry(size * 0.28, size * 1.3, size * 0.5).rotateZ(k * 0.16).translate(k * size * 1.12, size * 1.3, 0), paint('#d9a441'), 30)
      s.add(new T.BoxGeometry(size * 0.5, size * 0.26, size * 0.5).rotateZ(k * -0.5).translate(k * size * 0.88, size * 1.96, 0), paint('#d9a441'), 30)
    }
  })
  const stone = thing((s) => halfStone(s, size * 0.86, [0, size * 0.8, 0]))
  root.add(stone)
  return { root, stone }
}
