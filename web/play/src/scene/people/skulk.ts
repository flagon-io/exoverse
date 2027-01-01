/** A Skulk, as much of it as anybody has seen: two long ears, two large eyes, and the tips of its fingers over the edge of something round. It looks to the front, which is +z. */
import * as T from 'three'
import { still } from '@/scene/earth/land'
import { ball, loft, worm } from '@/engine/paint/clay'
import { c, lump, scrapped } from '@/scene/things/wares'

const [FUR, DARK, PALE, WHITE, INK] = ['#5f8f86', '#3f6a6a', '#b8dcc8', '#ffffff', '#1d1526'].map(c)
/** What it stands behind: all of them round, so that it can always be on the other side. high: up to where it is covered. */
const COVERS = [
  // a plant that somebody has put out
  { high: 2.7, wide: 1.25, make: () => lump((k) => {
    k.add(loft([[0, 0.8, 0.8], [1.55, 1.1, 1.1]], { soft: 2, sides: 24 }), c('#d8643f')).add(loft([[1.5, 1.24, 1.24], [1.9, 1.24, 1.24]], { soft: 2, sides: 24 }), c('#e8805a')).add(loft([[1.9, 1.05, 1.05], [1.94, 1.0, 1.0]], { soft: 2, sides: 24 }), c('#4a3428'))
    for (let i = 0; i < 13; i++) { const [a, r] = [i * 2.4, 0.5 + (i % 3) * 0.32]; const [u, v] = [Math.sin(a), Math.cos(a)]; k.add(worm([[u * 0.2, 1.85, v * 0.2], [u * r * 0.8, 2.4 + (i % 2) * 0.16, v * r * 0.8], [u * r * 1.8, 2.12 + (i % 3) * 0.12, v * r * 1.8]], [0.07, 0.19, 0.02], { sides: 7, steps: 7 }), c(['#4fa85a', '#6cc46a', '#3f8f52'][i % 3])) }
  }) },
  // a bin, on the day after it was emptied
  { high: 2.75, wide: 1.1, make: () => lump((k) => {
    k.add(loft([[0, 0.9, 0.9], [2.5, 1.08, 1.08]], { soft: 2, sides: 24 }), c('#8fa0ae')).add(loft([[2.46, 1.2, 1.2], [2.7, 1.2, 1.2], [2.95, 0.5, 0.5]], { soft: 2, sides: 24 }), c('#6f8290'))
    k.add(new T.TorusGeometry(0.22, 0.06, 6, 14, Math.PI).translate(0, 2.92, 0), c('#4f606c'))
    for (const y of [0.7, 1.5]) k.add(loft([[y, 0.9 + y * 0.075, 0.9 + y * 0.075], [y + 0.14, 0.91 + y * 0.075, 0.91 + y * 0.075]], { soft: 2, sides: 24, open: true }), c('#6f8290'))
  }) },
  // tires that nobody has come back for
  { high: 2.7, wide: 1.3, make: () => lump((k) => {
    for (let i = 0; i < 4; i++) { const [x, z] = [Math.sin(i * 2.2) * 0.09, Math.cos(i * 2.9) * 0.09]; k.add(new T.TorusGeometry(0.86, 0.36, 10, 26).rotateX(Math.PI / 2).translate(x, 0.36 + i * 0.66, z), c(i % 2 ? '#3a3850' : '#2c2a40')) }
    k.add(loft([[2.5, 0.6, 0.6], [2.52, 0.55, 0.55]], { soft: 2, sides: 18 }), c('#17152a'))
  }) },
]
export type Peeking = ReturnType<typeof buildSkulk>
export function buildSkulk(n: number) {
  const cover = COVERS[n % COVERS.length]
  const root = new T.Group()
  const thing = cover.make()
  /** Turns around the middle of what it hides behind. */
  const around = new T.Group()
  const body = lump((k) => {
    k.add(loft([[-2.2, 0.75, 0.6], [-0.9, 0.98, 0.72], [0.1, 0.92, 0.66], [0.62, 0.5, 0.4], [0.74, 0.12, 0.1]], { soft: 2.1, sides: 20 }), FUR)
    for (const s of [-1, 1]) {
      k.add(worm([[s * 0.52, 0.4, 0], [s * 0.86, 1.35, -0.05], [s * 1.35, 1.55, 0.1]], [0.26, 0.21, 0.03], { sides: 10, steps: 12 }), FUR)
      k.add(worm([[s * 0.56, 0.55, 0.16], [s * 0.86, 1.28, 0.13], [s * 1.18, 1.46, 0.17]], [0.12, 0.12, 0.02], { sides: 8, steps: 10 }), PALE)
    }
  })
  const eyes = lump((k) => { for (const s of [-1, 1]) k.add(ball(0.66, 0.7, 0.56, [s * 0.35, 0.22, 0.52], 16), WHITE) }, false)
  const pupils = lump((k) => { for (const s of [-1, 1]) k.add(ball(0.29, 0.33, 0.16, [s * 0.35, 0.22, 0.76], 12), INK).add(ball(0.09, 0.09, 0.06, [s * 0.35 + 0.06, 0.31, 0.83], 6), WHITE) }, false)
  // over the edge, and that is all one ever gets to see of the rest
  const fingers = lump((k) => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.add(ball(0.17, 0.42, 0.24, [s * (0.72 + i * 0.17), 0, 0], 8), DARK) })
  body.add(eyes, pupils)
  around.add(body, fingers)
  root.add(thing, around)
  // whoever is only this large needs no light of its own
  eyes.traverse((o) => { if (o instanceof T.Mesh) { o.material = still(new T.MeshBasicMaterial({ vertexColors: true })); o.castShadow = false } })
  let blink = Math.random() * 4
  return {
    root,
    /** up: how far it is out. to: the way somebody is, around the upright axis. wide: it has been seen. */
    tick(seconds: number, up: number, to: number, wide: boolean) {
      blink += seconds
      around.rotation.y = to
      around.visible = up > -0.3
      const y = cover.high - 1.75 + up * 1.62
      body.position.set(0, y, -cover.wide * 0.86 - 0.35)
      fingers.position.set(0, cover.high - 0.42 + Math.min(1, up * 2.4) * 0.36, -cover.wide * 0.94)
      fingers.visible = up > 0.1
      const shut = !wide && blink % 3.7 < 0.13 ? 0.1 : 1
      eyes.scale.set(wide ? 1.12 : 1, (wide ? 1.22 : 1) * shut, 1)
      pupils.scale.set(wide ? 0.62 : 1, (wide ? 0.62 : 1) * shut, 1)
      pupils.position.set(0, wide ? 0.09 : 0, wide ? 0.32 : 0)
      thing.rotation.z = wide ? Math.sin(blink * 46) * 0.02 : 0
    },
    dispose() { scrapped(root) },
  }
}
