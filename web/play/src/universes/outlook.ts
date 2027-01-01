/** Every universe there is, for somebody who only looks: see game/outlook.ts, which has the places in them. */
import * as T from 'three'
import { EDGE } from '@/rules/space/beyond'
import type { BodyId, V3 } from '@/rules/space/planets'
import { UNIVERSES } from '@/rules/universes/culdesac'
import type { Steps } from '@/engine/render/warm'
import type { Outlook } from '@/game/outlook'
import { buildUniverses, UNIT } from './universes'

/** All of the universes, from outside. but: those that whoever looks doesn't know of. */
export function* lookAtUniverses(but: BodyId[]): Steps<Outlook> {
  const scene = new T.Scene()
  scene.background = new T.Color('#0b0820')
  scene.add(new T.DirectionalLight('#fff3dc', Math.PI * 0.95), new T.AmbientLight('#8c94d8', Math.PI * 0.4))
  yield
  const all = buildUniverses(but)
  scene.add(all.root)
  all.ready()
  yield
  const mid = (id: BodyId) => new T.Vector3(...(UNIVERSES.find((u) => u.id === id)!.middle.map((v) => v / EDGE) as V3))
  const [plaza, draft] = [mid('plaza'), mid('draft')]
  const from = plaza.clone().normalize().add(draft.clone().normalize()).normalize().multiplyScalar(6).add(new T.Vector3(0, 1.35, 0)).addScaledVector(plaza, 0.08)
  return {
    scene, dark: 1, reach: 9000, from: from.multiplyScalar(UNIT).toArray(), to: [0, 0.15 * UNIT, 0], least: UNIT * 1.4, most: UNIT * 7, ground: null, fixed: true,
    tick(camera, seconds) {
      const { x, y, z } = camera.position
      all.set([(x / UNIT) * EDGE, (y / UNIT) * EDGE, (z / UNIT) * EDGE], camera.position, seconds, innerHeight / 2 / Math.tan((camera.fov * Math.PI) / 360))
    },
    dispose: () => all.dispose(),
  }
}
