/** What a season leaves lying around, drawn: each stands on the origin. And what it wears itself out with, a ring on the ground that says one can have it. */
import * as T from 'three'
import type { Find } from '@/rules/season/calendar'
import { rect } from '@/rules/home/house'
import { ball, loft, plate, worm } from '@/engine/paint/clay'
import { c, glow, lump, scrapped } from '@/scene/things/wares'

const PAPERS = [['#e8544a', '#ffd23e'], ['#3f9dff', '#fff6dc'], ['#4fc46a', '#ff6fa0'], ['#8f6bd6', '#ffd23e']] as const
const DRAW: Record<Find, (n: number) => T.Object3D> = {
  // in a bottle, as one does
  rocket: (n) => lump((k) => {
    const [body, band] = PAPERS[n % PAPERS.length].map(c)
    k.add(loft([[0, 0.34, 0.34], [0.95, 0.36, 0.36], [1.25, 0.15, 0.15], [1.62, 0.14, 0.14]], { soft: 2, sides: 16 }), c('#5f9a6c'))
    k.add(loft([[0.3, 0.37, 0.37], [0.78, 0.375, 0.375]], { soft: 2, sides: 16, open: true }), c('#fff6dc'))
    k.put({ y: 1.2, turn: [0, 0, -0.1] }, () => {
      k.add(new T.BoxGeometry(0.07, 2.1, 0.07).translate(0, 0.5, 0), c('#c99b5f'))
      k.add(loft([[0.9, 0.24, 0.24], [2.0, 0.24, 0.24]], { soft: 2, sides: 14 }), body)
      k.add(loft([[1.2, 0.255, 0.255], [1.42, 0.255, 0.255]], { soft: 2, sides: 14, open: true }), band)
      k.add(loft([[1.96, 0.36, 0.36], [2.6, 0.02, 0.02]], { soft: 2, sides: 14 }), band)
      k.add(worm([[0.05, 0.92, 0], [0.16, 0.7, 0.05], [0.4, 0.62, 0.1]], [0.035, 0.03], { sides: 5 }), c('#2c2a44'))
    })
  }),
  present: (n) => lump((k) => {
    const [paper, bow] = PAPERS[n % PAPERS.length].map(c)
    const box = (x: number, z: number, w: number, d: number, low: number, high: number, color: T.Color) => k.add(new T.BoxGeometry(w, high - low, d).translate(x, (low + high) / 2, z), color)
    box(0, 0, 1.7, 1.4, 0, 1.1, paper); box(0, 0, 1.84, 1.54, 1.1, 1.36, paper)
    box(0, 0, 0.3, 1.58, 0, 1.4, bow); box(0, 0, 1.88, 0.3, 0, 1.4, bow)
    for (const s of [-1, 1]) k.put({ x: s * 0.34, y: 1.62, turn: [0, 0, s * -0.5] }, () => k.add(new T.TorusGeometry(0.25, 0.09, 6, 14).scale(1.3, 0.9, 1), bow))
    k.add(ball(0.14, 0.14, 0.14, [0, 1.52, 0], 8), bow)
    const o = rect(-0.85, -0.7, 1.7, 1.4)
    k.ink([...o, o[0]].map(([x, z]) => [x, 0.02, z] as [number, number, number]))
  }),
  // it looks like any other, which is the point of it
  cushion: () => lump((k) => {
    k.add(loft([[0, 0.7, 0.7], [0.12, 0.98, 0.98], [0.3, 1.02, 1.02], [0.46, 0.78, 0.78], [0.52, 0.3, 0.3]], { soft: 2.3, sides: 24 }), c('#ff7fa6'))
    k.put({ z: -1.12, y: 0.24 }, () => k.add(plate(0.5, 0.16, [0, 0, 0], { soft: 2.4, deep: 0.5 }), c('#ff7fa6')))
    k.ink(Array.from({ length: 33 }, (_, i): [number, number, number] => [Math.sin(i * 0.19635) * 1.03, 0.22, Math.cos(i * 0.19635) * 1.03]))
  }),
}
export type Lying = { root: T.Group; tick: (time: number, near: boolean) => void; dispose: () => void }
export function drawFind(find: Find, n: number, color: string): Lying {
  const it = DRAW[find](n)
  const [hoop, spark] = [new T.Mesh(new T.RingGeometry(1.5, 1.78, 32).rotateX(-Math.PI / 2), glow(color, 0.9)), new T.Mesh(new T.OctahedronGeometry(0.34, 0), glow(color))]
  hoop.position.y = 0.09
  const root = new T.Group().add(it, hoop, spark)
  it.rotation.y = n * 1.7
  return {
    root,
    tick(time, near) {
      const k = 0.5 + 0.5 * Math.sin(time * 2.6 + n)
      hoop.scale.setScalar(0.9 + 0.12 * k)
      spark.position.y = (find === 'rocket' ? 4.6 : 2.7) + 0.25 * k
      spark.rotation.y = time * 1.8
      // up close it says itself what it is
      spark.visible = !near
    },
    dispose() { scrapped(root) },
  }
}
