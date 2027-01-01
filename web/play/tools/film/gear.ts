/**
 * What one gets on the way, for the story page of the site: gear-<id>.webp, each by itself and with nothing behind it. film.gear(id) takes one.
 * The ids are those of `gets` in rules/story/episodes.ts, as far as web/www/lib/story.ts has no other picture for them.
 */
import * as T from 'three'
import { buildBlaster } from '@/game/hands/guns/blaster'
import { buildCutter } from '@/game/hands/guns/cutter'
import { pen } from '@/engine/paint/solid'
import { still } from '@/scene/earth/land'
import { buildGun, shown } from '@/scene/things/guns/gun'
import { buildModule } from '@/scene/things/modules'
import { buildPack } from '@/scene/things/pack'
import { buildShip } from '@/scene/vehicles/ship'
import { BLUE } from '@/rules/things/fluids'
import type { Shot } from './studio'

const paint = () => [still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), still(pen(0.9))] as const
/** Each as it hangs there: what it is, and how it is turned, x, y and z. A gun points to the left. */
const ALL: Record<string, () => { root: T.Object3D; turn: [number, number, number] }> = {
  cutter: () => { const o = buildCutter(...paint(), () => ({ kit: [] })); o.tick(1, 0, {}); return { root: o.root, turn: [0.05, Math.PI / 2 + 0.38, 0.16] } },
  gun: () => { const o = buildGun(...paint(), shown('own', ['blade'], BLUE.color, 17)); for (let i = 0; i < 40; i++) o.tick(1 / 30, 0); return { root: o.root, turn: [0.05, Math.PI / 2 + 0.38, 0.16] } },
  blaster: () => { const o = buildBlaster(...paint()); o.tick(1); return { root: o.root, turn: [0.05, Math.PI / 2 + 0.38, 0.16] } },
  jetpack: () => ({ root: buildPack({ flames: 0, fins: 0 }).root, turn: [0.22, 0.6, 0] }),
  ship: () => { const o = buildShip(); o.show(99); o.tick(0.1, { power: 0, legs: true, on: true }); return { root: o.root, turn: [0.16, Math.PI - 0.75, 0] } },
  camp: () => ({ root: buildModule('dome').o, turn: [0.2, 0.5, 0] }),
}
export const GEAR = Object.keys(ALL)
export function gear(id: string, wide: number, high: number): Shot {
  const { root, turn } = ALL[id]()
  const scene = new T.Scene()
  const sun = new T.DirectionalLight('#fff1d8', Math.PI * 1.05)
  sun.position.set(-4, 7, 8)
  const rim = new T.DirectionalLight('#8dfc5a', Math.PI * 0.35)
  rim.position.set(6, 2, -5)
  scene.add(sun, rim, new T.HemisphereLight('#dfe2ff', '#8a7ab8', Math.PI * 0.55))
  const hang = new T.Group().add(root)
  hang.rotation.set(...turn, 'ZYX')
  scene.add(hang)
  scene.updateMatrixWorld(true)
  // as large as it goes, and all of them at the same size to the camera, so that the ink is equally thick
  const box = new T.Box3()
  // only what is seen, to the last corner: flames that are off would push it out of the middle
  hang.traverseVisible((o) => { if (o instanceof T.Mesh && o.geometry.getAttribute('position')?.count) box.union(new T.Box3().setFromObject(o, true)) })
  const [mid, size] = [box.getCenter(new T.Vector3()), box.getSize(new T.Vector3())]
  const camera = new T.PerspectiveCamera(22, wide / high, 0.05, 400)
  const far = Math.max(size.y, (size.x * high) / wide) / 2 / Math.tan((11 * Math.PI) / 180) * 1.1 + size.z / 2
  camera.position.set(mid.x, mid.y, mid.z + far)
  camera.lookAt(mid)
  return { scene, camera, dark: 0, reach: 300, tick: () => {} }
}
