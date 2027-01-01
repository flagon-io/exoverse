/** Arrows on the road, along the way to wherever one is going. */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { along, track } from '@/rules/play/race'

const COUNT = 26
const APART = 22 // feet

export function startTrail(scene: T.Object3D, color: string) {
  const shape = new T.Shape(([[0, 2], [1.9, -0.6], [1.9, -1.9], [0, 0.7], [-1.9, -1.9], [-1.9, -0.6]] as Point[]).map(([x, y]) => new T.Vector2(x, y)))
  const geometry = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2)
  const material = new T.MeshBasicMaterial({ color, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
  const mesh = new T.InstancedMesh(geometry, material, COUNT)
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.renderOrder = -20
  scene.add(mesh)
  const [m, q, up, one] = [new T.Matrix4(), new T.Quaternion(), new T.Vector3(0, 1, 0), new T.Vector3(1, 1, 1)]
  return {
    show(way: Point[]) {
      mesh.visible = way.length > 1
      if (!mesh.visible) return
      const t = track(way)
      if (t.line.length < 2) return void (mesh.visible = false)
      // counted from the far end, so that they stay where they are while one comes closer
      const first = t.long - Math.floor((t.long - 14) / APART) * APART
      let n = 0
      for (let d = first; d < t.long - 8 && n < COUNT; d += APART) {
        const { at, way: [dx, dz] } = along(t, d)
        mesh.setMatrixAt(n++, m.compose(new T.Vector3(at[0], 0.1, at[1]), q.setFromAxisAngle(up, Math.atan2(-dx, -dz)), one))
      }
      mesh.count = n
      mesh.instanceMatrix.needsUpdate = true
    },
    dispose() {
      mesh.removeFromParent()
      mesh.dispose()
      geometry.dispose()
      material.dispose()
    },
  }
}
