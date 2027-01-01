/** Shows where to go: a thin line up into the sky, an arrow, and a ring on the ground. */
import * as T from 'three'

export function buildMarker(color: string, radius: number) {
  const root = new T.Group()
  const plain = { color, fog: false }
  const face = new T.MeshBasicMaterial({ ...plain, side: T.DoubleSide })
  const beam = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 160, 6).translate(0, 92, 0), face)
  const arrow = new T.Mesh(new T.ConeGeometry(0.9, 1.7, 4).rotateX(Math.PI), face)
  const ring = new T.Mesh(new T.RingGeometry(radius - 0.3, radius, 40).rotateX(-Math.PI / 2).translate(0, 0.12, 0), face)
  root.add(beam, arrow, ring)
  root.visible = false
  let time = 0
  return {
    root,
    tick(seconds: number, far: number) {
      time += seconds
      arrow.position.y = 9.5 + Math.sin(time * 3) * 0.7
      arrow.rotation.y = time * 1.5
      // from far off a thin line would vanish
      beam.scale.x = beam.scale.z = Math.max(0.5, far / 170)
    },
    dispose() {
      root.removeFromParent()
      for (const m of [beam, arrow, ring]) m.geometry.dispose()
      face.dispose()
    },
  }
}
