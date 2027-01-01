/** The inn that stands wherever the bridge comes down. The same one from close by and from far away, so it is a model of its own. */
import * as T from 'three'
import type { Mark } from '@/scene/kit/marks'
import { flowers, smoke } from './scenic'
import { build, halo, v } from './scarf'
import type { V } from './studio'

const [INK, STONE] = ['#2b2438', '#c9c4b8']
type Look = { k?: number; /** Its windows are lit. */ lit?: boolean; wall?: string; upper?: string; beam?: string; tile?: string; barn?: string; smokes?: boolean; blooms?: boolean }
const round = (x: number, y: number, r: number, n = 28) => Array.from({ length: n }, (_, i): [number, number] => { const a = (i / n) * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r] })
/** The inn: it has been built on twice, and has a round door, as people came in all sizes. Its front is at +z. */
export function hostel(scene: T.Object3D, at: V, turn = 0, { k = 1, lit = true, wall = '#fbe6bc', upper = '#ffd99a', beam = '#8a5438', tile = '#d8583f', barn = '#a8d8c8', smokes = lit, blooms = true }: Look = {}) {
  const pane = lit ? '#ffe2a0' : '#4a4468'
  const root = new T.Group()
  root.position.set(...at)
  root.rotation.y = turn
  root.scale.setScalar(k)
  scene.add(root)
  const window_ = (m: Mark, x: number, y: number, w: number) => (lit ? m.box(x, y, 6.2, w + 0.9, 4, 0.5, beam, true).shine(x, y + 0.45, 6.35, w, 3.1, 0.3, pane) : m.box(x, y, 6.2, w + 0.9, 4, 0.5, beam, true).box(x, y + 0.45, 6.35, w, 3.1, 0.3, pane, true)).box(x, y + 0.4, 6.7, 0.24, 3.2, 0.1, beam, true).box(x, y - 0.7, 7, w + 1.4, 0.9, 1.1, '#a8644a', true)
  build(root, (m) => {
    m.box(0, -2, 0, 20, 10, 12, wall, true).box(-1, 8, 0, 19, 7, 12, upper, true).cut([[-12, 14.6], [10, 14.6], [6, 23], [-8, 23]], 0, 14.4, tile).box(-1, 7.7, 6.2, 20, 0.7, 0.6, beam, true).box(5, 19, -2, 2.6, 8.6, 2.6, '#b0674a', true).box(5, 27, -2, 3.3, 0.8, 3.3, beam, true)
    m.box(14, -2, -1, 9, 9, 9, barn, true).cut([[8.6, 7], [19.6, 7], [14, 13]], -1, 10.6, '#3f9a98')
    for (const x of [-10, -4.6, 2.2, 8.3]) m.box(x, 8, 6.2, 0.7, 7, 0.5, beam, true)
    m.bar([-10, 8.4, 6.3], [-4.8, 14.6, 6.3], 0.5, beam).bar([8.2, 8.4, 6.3], [2.4, 14.6, 6.3], 0.5, beam)
    m.cut(round(-4, 3.2, 3.3), 6.2, 0.6, beam)
    if (lit) m.sheen(round(-4, 3.2, 2.6), 6.56, '#ffd98a'); else m.cut(round(-4, 3.2, 2.6), 6.3, 0.6, '#5a3a42')
    m.box(-4, -0.3, 7.4, 7, 0.6, 3, STONE, true)
    for (const [x, y, w] of [[4.8, 2.6, 4.4], [-1.2, 9.6, 3.6], [5.3, 9.6, 3.2], [-7.3, 9.6, 3.2]] as const) window_(m, x, y, w)
    // its sign has a bowl on it
    m.bar([10.2, 13, 6.4], [10.2, 13, 11], 0.4, INK).box(10.2, 9.4, 9.2, 0.4, 3.2, 3.6, '#fff6e0', true)
    m.can(-10, 0, 9.4, 0.3, 1.8, beam, 0.3, 8).can(-10, 1.8, 9.4, 2.1, 0.35, '#c98a54', 2.1, 18).can(-13, 0, 10, 0.8, 1.2, '#c98a54', 0.8, 12).can(-7.2, 0, 10.6, 0.8, 1.2, '#c98a54', 0.8, 12)
    // and there is soup, always
    if (lit) m.can(-10, 2.15, 9.4, 0.7, 0.5, '#d8402f', 0.95, 14)
  })
  if (blooms) for (const [x, y] of [[4.8, 2.6], [-1.2, 9.6], [5.3, 9.6], [-7.3, 9.6]]) flowers(root, [-1.5, -0.5, 0.5, 1.5].map((d, i): [number, number, number, number] => [x + d, y + 0.1, 7.2, 0.7 + (i % 2) * 0.2]), ['#ff6a8a', '#ffffff', '#ffb03a'])
  if (smokes) smoke(root, [5, 28.4, -2], 1.1, '#ffffff', 5, 0.6)
  return root
}
/** The inn on a round world, seen from out on the bridge: it stands on the curve of it, with its lamp in front. up: which way is up there. */
export function lodge(scene: T.Object3D, middle: V, r: number, up: V, tile?: string) {
  const g = new T.Group()
  const y = v(up).normalize()
  const x = new T.Vector3(0, 0, 1).cross(y).multiplyScalar(-1).normalize().negate()
  const z = x.clone().cross(y).normalize()
  g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z))
  g.position.copy(v(middle)).addScaledVector(y, r * 1.006)
  const k = r * 0.0125
  g.scale.setScalar(k)
  scene.add(g)
  hostel(g, [0, 0, 0], 0, { smokes: false, blooms: false, ...(tile ? { tile } : {}) })
  build(g, (m) => m.lamp(0, 0, 9, '#ffd98a', true), [-19, -1, 5]).scale.setScalar(1.7)
  g.updateMatrixWorld()
  return halo(scene, g.localToWorld(v([-19, 17, 9])).toArray() as V, 9 * k, '#ffd060', 0.36)
}
