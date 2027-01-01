/** What there is to see when every screen says LOOK OUTSIDE: a small blue door opens in the air over the lawn, coughs out more leaves than fit into it, and pops. */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import type { Point } from '@/rules/home/plan'
import type { startSound } from '@/engine/sound/sound'
import { lift } from '@/scene/earth/land'
import { buildDoor } from '@/scene/things/door'

/** When it coughs, in seconds, and how much comes with each one. The last is a single leaf. */
const COUGHS: [at: number, leaves: number][] = [[1.5, 45], [2.4, 60], [3, 110], [4.6, 1]]
const [SMALL, SHUT, OVER] = [0.62, 5.5, 6.6]
/** Its middle is so far over the ground, in feet. */
const HIGH = 7.5
const DOOR = 4 * SMALL
const TONES = ['#e8b23a', '#d5402f', '#c97a2b', '#9a5a2a']

/** at: where it opens. heaps: where the leaves come down. */
export function startCough(root: T.Object3D, at: Point, heaps: Point[], sound: ReturnType<typeof startSound>) {
  const door = buildDoor()
  const own = new T.Group().add(door.root)
  own.scale.setScalar(SMALL)
  const ground = lift(...at)
  const roll = dice(51)
  const leaves = COUGHS.flatMap(([from, n], k) => Array.from({ length: n }, (_, i) => {
    const to = heaps.length ? heaps[(i + k) % heaps.length] : at
    const [a, l] = [roll() * Math.PI * 2, Math.sqrt(roll()) * 3]
    return { from: from + roll() * 0.25, long: n === 1 ? 1.7 : 1.1 + roll() * 0.8, to: n === 1 ? [at[0] + 1, at[1] + 1] : [to[0] + Math.cos(a) * l, to[1] + Math.sin(a) * l], up: n === 1 ? 0.5 : 3 + roll() * 6, spin: 4 + roll() * 9 }
  }))
  const shape = new T.CircleGeometry(0.2, 5).scale(1, 1.4, 1)
  const paint = new T.MeshLambertMaterial({ side: T.DoubleSide })
  const all = new T.InstancedMesh(shape, paint, leaves.length)
  leaves.forEach((_, i) => all.setColorAt(i, new T.Color(TONES[i % TONES.length])))
  all.frustumCulled = false
  root.add(own, all)
  const one = new T.Object3D()
  let [time, coughs, pushed] = [0, 0, 0]
  sound.warp('drop')
  return {
    at,
    over: () => time > OVER,
    tick(seconds: number, eyes: { x: number; z: number }) {
      time += seconds
      if (coughs < COUGHS.length && time > COUGHS[coughs][0]) { sound.thump(COUGHS[coughs][1] > 1 ? 7 : 1.5); if (COUGHS[coughs][1] > 1) sound.pour(); pushed = Math.min(1, COUGHS[coughs][1] / 60); coughs++ }
      pushed *= Math.exp(-7 * seconds)
      if (time > SHUT && door.root.visible) { door.open(false); if (door.gone()) { door.root.visible = false; sound.toy('burst') } }
      door.tick(seconds)
      // it swells before each cough, like anybody would
      const next = COUGHS[coughs]?.[0] ?? Infinity
      const swell = next - time < 0.35 ? (0.35 - next + time) * 0.5 : 0
      own.scale.set(SMALL * (1 + swell + pushed * 0.35), SMALL * (1 + swell - pushed * 0.22), SMALL)
      own.position.set(at[0], ground + HIGH - DOOR, at[1])
      own.rotation.y = Math.atan2(eyes.x - at[0], eyes.z - at[1])
      leaves.forEach((o, i) => {
        const k = (time - o.from) / o.long
        if (k <= 0) one.scale.setScalar(0)
        else {
          const m = Math.min(1, k)
          one.scale.setScalar(1)
          const out = 1 - (1 - m) ** 1.6
          const [x, z] = [at[0] + (o.to[0] - at[0]) * out, at[1] + (o.to[1] - at[1]) * out]
          one.position.set(x, lift(x, z) + 0.2 + HIGH * (1 - m * m) + Math.sin(m * Math.PI) * o.up, z)
          if (m < 1) one.rotation.set(time * o.spin, time * o.spin * 0.6 + i, 0)
          else one.rotation.set(-1.4, i, 0)
        }
        one.updateMatrix()
        all.setMatrixAt(i, one.matrix)
      })
      all.instanceMatrix.needsUpdate = true
    },
    /** The world has moved under it. */
    shift([x, z]: Point) { at[0] -= x; at[1] -= z; for (const o of leaves) { o.to[0] -= x; o.to[1] -= z } },
    dispose() { own.removeFromParent(); door.dispose(); all.removeFromParent(); all.dispose(); shape.dispose(); paint.dispose() },
  }
}
