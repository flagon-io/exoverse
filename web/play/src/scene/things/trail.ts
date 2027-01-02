/**
 * Arrows along the way to wherever one is going. They float over the road, solid and with ink around them, so that they are as easy to see from a car as
 * from a jetpack: the higher one is, the larger they are, the fewer, and the farther they reach.
 */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { along, track } from '@/rules/play/race'

const COUNT = 48
const APART = 24 // feet
/** How large they are for somebody that many feet over the road. */
const large = (high: number) => 1 + Math.min(7, Math.max(0, high - 10) / 42)
/** Every how manieth of them is there: those that stay are where they were. */
const everyOf = (size: number) => 2 ** Math.round(Math.log2(Math.max(1, size * 0.9)))

/** An arrow with a notch in its back, pointing to -z. fat: how much more of it there is on every side, for the ink. */
function arrow(fat: number) {
  const k = 1 + fat / 2
  const shape = new T.Shape(([[0, 2.3 + fat * 0.9], [2.1 * k + fat * 0.3, -1.1 - fat * 0.5], [1.5 * k, -2 - fat], [0, -0.7 - fat * 0.7], [-1.5 * k, -2 - fat], [-2.1 * k - fat * 0.3, -1.1 - fat * 0.5]] as Point[]).map(([x, y]) => new T.Vector2(x, y)))
  return new T.ExtrudeGeometry(shape, { depth: 0.7 + fat * 2, bevelEnabled: false }).translate(0, 0, -0.35 - fat).rotateX(-Math.PI / 2)
}

/** What the way is drawn in, on the map as well. */
export const WAY = '#8dfc4a'

export function startTrail(scene: T.Object3D, calm: () => boolean) {
  const [face, hull] = [arrow(0), arrow(0.25)]
  const at = face.getAttribute('normal')
  // its top is bright and its sides are deeper, whatever the sun does
  const [top, side] = [new T.Color(WAY), new T.Color(WAY).multiplyScalar(0.5)]
  face.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: at.count }, (_, i) => (at.getY(i) > 0.5 ? top : side).toArray()).flat(), 3))
  const [paint, ink] = [new T.MeshBasicMaterial({ vertexColors: true, fog: false }), new T.MeshBasicMaterial({ color: '#14121f', side: T.BackSide, fog: false })]
  const all = [new T.InstancedMesh(hull, ink, COUNT), new T.InstancedMesh(face, paint, COUNT)]
  for (const mesh of all) { mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh) }
  const [m, q, turn, tilt, where, size] = [new T.Matrix4(), new T.Quaternion(), new T.Quaternion(), new T.Quaternion(), new T.Vector3(), new T.Vector3()]
  const [up, side_] = [new T.Vector3(0, 1, 0), new T.Vector3(1, 0, 0)]
  let t: ReturnType<typeof track> | null = null
  let time = 0
  let high = 0
  let every = 1
  return {
    show(way: Point[]) {
      t = way.length > 1 ? track(way) : null
      if (t && t.line.length < 2) t = null
    },
    /** me: where one is, and how high over the road. eye: what one looks from, which hangs behind a car: those just passed would stand right before it. */
    tick(seconds: number, me: { x: number; z: number; over: number }, eye: T.Vector3) {
      for (const mesh of all) mesh.visible = !!t
      if (!t) return
      time += calm() ? 0 : seconds
      high += (Math.max(0, me.over) - high) * (1 - Math.exp(-4 * seconds))
      const big = large(high)
      // not back and forth between two of them for somebody who hangs right in between
      if (Math.abs(Math.log2((big * 0.9) / every)) > 0.7) every = everyOf(big)
      const step = APART * every
      let n = 0
      // counted from the far end, so that they stay where they are while one comes closer
      for (let d = t.long - Math.floor((t.long - 10) / step) * step; d < t.long - 8 && n < COUNT; d += step) {
        const { at: [x, z], way: [dx, dz] } = along(t, d)
        where.set(x, 5.5 + big * 1.5, z)
        const far = Math.min(Math.hypot(x - me.x, z - me.z, me.over), where.distanceTo(eye))
        // right in front of one's nose it would be all there is to see
        const s = big * Math.min(1, Math.max(0, (far - 9) / 16))
        if (s < 0.02) continue
        // a wave runs along them, the way one is to go
        const wave = Math.sin(time * 4 - d / step * 0.9)
        where.y += wave * 0.35 * big
        // from the street one looks at them from behind, and from up there at their backs
        q.copy(turn.setFromAxisAngle(up, Math.atan2(-dx, -dz))).multiply(tilt.setFromAxisAngle(side_, 0.55 / big))
        m.compose(where, q, size.setScalar(s * (1 + Math.max(0, wave) * 0.12)))
        for (const mesh of all) mesh.setMatrixAt(n, m)
        n++
      }
      for (const mesh of all) { mesh.count = n; mesh.instanceMatrix.needsUpdate = true }
    },
    dispose() {
      for (const mesh of all) { mesh.removeFromParent(); mesh.dispose() }
      for (const g of [face, hull]) g.dispose()
      for (const o of [paint, ink]) o.dispose()
    },
  }
}
