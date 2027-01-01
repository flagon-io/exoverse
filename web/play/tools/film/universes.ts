/** Out past the edge of everything: universes, as they look to whoever left one. */
import * as T from 'three'
import { EDGE } from '@/rules/space/beyond'
import { UNIVERSES } from '@/rules/universes/culdesac'
import type { BodyId, V3 } from '@/rules/space/planets'
import { VISITED } from '@/rules/universes/works'
import { buildShip } from '@/scene/vehicles/ship'
import { buildUniverses } from '@/universes/universes'
import { ease, lens, type Shot, type V } from './stage'

const middle = (id: BodyId) => { const u = UNIVERSES.find((u) => u.id === id)!; return { at: new T.Vector3(...u.middle.map((v) => v / EDGE) as V3), wide: u.wide / EDGE } }
/** Where one is at k from 0 to 1, in the measure of the void, what is in the middle of the picture, and where the ship is in it: right, up and away, in feet. */
type Way = { at: (k: number, into: T.Vector3) => void; look: (k: number, into: T.Vector3) => void; ship: [from: V, to: V]; /** Whether the one that nobody should know of yet may be seen. */ all?: boolean; turn?: [from: V, to: V]; fov?: number }
const drift = ({ at, look, ship: [a, b], turn: [c, d] = [[0, 0, 0], [0, 0, 0]], fov = 50, all = false }: Way) => async (): Promise<Shot> => {
  const scene = new T.Scene()
  scene.background = new T.Color('#0b0820')
  const camera = lens(fov, 0.8, 60_000)
  const [key, rim] = [new T.DirectionalLight('#fff3dc', Math.PI * 0.95), new T.DirectionalLight('#8f7bff', Math.PI * 0.7)]
  scene.add(key, key.target, rim, rim.target, new T.AmbientLight('#8c94d8', Math.PI * 0.4))
  const universes = buildUniverses(all ? [] : ['exo'])
  universes.ready()
  const ship = buildShip()
  ship.show(99)
  // its legs take a moment to fold
  for (let i = 0; i < 40; i++) ship.tick(0.1, { power: 1.4, legs: false, on: true, fuel: 3 })
  const rig = new T.Group().add(ship.root)
  scene.add(universes.root, rig)
  const [from, to, p, q] = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()]
  return { scene, camera, dark: 1, reach: 9000, rush: 0, tick(t, s) {
    const k = t / 6
    at(k, from)
    look(k, to)
    camera.position.set(0, 0, 0)
    camera.up.set(0, 1, 0)
    camera.lookAt(p.copy(to).sub(from))
    camera.updateMatrixWorld()
    rig.quaternion.copy(camera.quaternion)
    ship.root.position.set(...a).lerp(p.set(...b), ease(k))
    ship.root.rotation.setFromVector3(p.set(...c).lerp(q.set(...d), ease(k)))
    ship.tick(s, { power: 1.4, legs: false, on: true, fuel: 3 })
    key.position.set(-60, 70, 50).applyQuaternion(camera.quaternion)
    rim.position.set(70, -10, -60).applyQuaternion(camera.quaternion)
    universes.set([from.x * EDGE, from.y * EDGE, from.z * EDGE], camera.position, s, window.innerHeight / 2 / Math.tan((camera.fov * Math.PI) / 360))
  } }
}
/** Around one of them, in its own size: how far to the right of the way it looks, how far up and how far off, from there to there. aim: what is in the middle of the picture, likewise. */
const near = (id: BodyId, a: V, b: V, ship: Way['ship'], turn?: Way['turn'], aim: V = [0, 0, 0], fov = 42) => () => {
  const { at, wide } = middle(id)
  const z = at.lengthSq() ? at.clone().normalize().negate() : new T.Vector3(0, 0, 1)
  const x = new T.Vector3(0, 1, 0).cross(z).normalize()
  const y = z.clone().cross(x)
  const put = (v: T.Vector3, [r, u, o]: V) => v.copy(at).addScaledVector(x, r * wide).addScaledVector(y, u * wide).addScaledVector(z, o * wide)
  const [p, q] = [put(new T.Vector3(), a), put(new T.Vector3(), b)]
  const c = put(new T.Vector3(), aim)
  return drift({ at: (k, into) => into.copy(p).lerp(q, k), look: (_, into) => into.copy(c), ship, turn, fov, all: id === 'exo' })()
}
/** All of them, from a little outside of where the road bends. */
const several = () => {
  const [plaza, draft] = [middle('plaza').at, middle('draft').at]
  const side = plaza.clone().normalize().add(draft.clone().normalize()).normalize()
  const over = new T.Vector3(0, 1, 0)
  return drift({
    at: (k, into) => into.copy(side).multiplyScalar(5.1 - 0.4 * k).addScaledVector(over, 1.35 - 0.5 * k).addScaledVector(plaza, 0.08 - 0.1 * k),
    look: (k, into) => into.set(0, 0.42 + 0.06 * k, 0),
    ship: [[-25, -13, -52], [-7, -15, -86]], turn: [[0.05, -0.5, 0.35], [0.05, -0.1, -0.12]], fov: 63,
  })()
}
/** What is still being built, one after the other: only at worlds.localhost for as long as it isn't ready, see src/rules/universes/works.ts. */
const built = Object.fromEntries(VISITED.map(({ id }) => [`from-${id}`, { seconds: 6, make: near(id, [-0.5, 0.3, 3.5], [0.4, 0.15, 3.1], [[16, -9, -50], [15, -8, -76]]) }]))
export const UNIVERSE_SHOTS: Record<string, { seconds: number; make: () => Promise<Shot> }> = {
  ...built,
  universes: { seconds: 6, make: several },
  'from-ours': { seconds: 6, make: near('earth', [0.5, 0.3, 1.5], [-0.5, 0.2, 2.9], [[10, -5, -44], [16, -7, -70]], [[0.05, 0.6, -0.3], [0.05, 0.3, 0.1]], [0, 0, 0], 48) },
  'from-plaza': { seconds: 6, make: near('plaza', [-0.7, -0.35, 2.7], [0.35, 0.1, 2.15], [[-16, -8, -50], [-11, -7, -64]], [[0.1, -0.5, 0.3], [0.05, -0.25, -0.05]]) },
  'from-candy': { seconds: 6, make: near('candy', [1.9, 0.75, 1.5], [1.2, 0.55, 1.62], [[-19, -9, -54], [-15, -8, -70]], [[0, -0.5, 0.3], [0.05, -0.2, 0]], [0, -0.02, 0], 54) },
  'from-draft': { seconds: 6, make: near('draft', [-1.5, 0.35, 1.75], [-0.75, 0.15, 1.75], [[19, -11, -52], [18, -11, -70]], [[0.05, 0.55, -0.25], [0.05, 0.3, 0.05]]) },
  'from-exo': { seconds: 6, make: near('exo', [2.4, 0.1, 0.9], [1.1, 0.12, 0.72], [[16, -9, -50], [15, -8, -76]], [[0, 0.3, -0.2], [0.03, 0.1, 0.05]], [0, 0, 0], 60) },
}
