/**
 * What must never be wrong in a picture with another world in it, and is easily overlooked: a world hangs in the sky, so there is no land behind it
 * or in front of it, and the bridge comes down on top of one, and never goes into it. Answers what is wrong, in words.
 */
import * as T from 'three'

/** How far off the top of a world the bridge may come down, in radians. */
const TOP = 0.42
export function faults(scene: T.Scene, camera: T.Camera): string[] {
  scene.updateMatrixWorld(true)
  camera.updateMatrixWorld(true)
  const [worlds, bridges, land]: [{ at: T.Vector3; r: number }[], T.Mesh[], T.Object3D[]] = [[], [], []]
  scene.traverse((o) => {
    if (o.userData.world) worlds.push({ at: o.getWorldPosition(new T.Vector3()), r: o.userData.world * o.getWorldScale(new T.Vector3()).x })
    if (o.userData.bridge) bridges.push(o as T.Mesh)
    const g = (o as T.Mesh).geometry
    if (o.userData.land || (g instanceof T.PlaneGeometry && g.parameters.width > 300) || (g instanceof T.CircleGeometry && g.parameters.radius > 300)) land.push(o)
  })
  const all = new Set<string>()
  const eye = camera.getWorldPosition(new T.Vector3())
  const seen = (p: T.Vector3) => { const q = p.clone().project(camera); return q.z < 1 && Math.abs(q.x) < 1 && Math.abs(q.y) < 1 }
  worlds.forEach(({ at, r }, n) => {
    const name = `world ${n + 1}`
    // around its edge, as it is seen from here
    const way = at.clone().sub(eye).normalize()
    const side = new T.Vector3().crossVectors(way, new T.Vector3(0, 1, 0)).normalize()
    const up = new T.Vector3().crossVectors(side, way)
    let low = 0
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2
      const p = at.clone().addScaledVector(side, Math.cos(a) * r * 1.05).addScaledVector(up, Math.sin(a) * r * 1.05)
      if (land.length && seen(p) && new T.Raycaster(eye, p.sub(eye).normalize(), 0, 20_000).intersectObjects(land, false).length) low++
    }
    if (low) all.add(`${name} touches the land (${low} of 32)`)
    for (const b of bridges) {
      const p = b.geometry.getAttribute('position')
      const q = new T.Vector3()
      let deep = 0
      for (let i = 0; i < p.count; i++) if (q.fromBufferAttribute(p, i).applyMatrix4(b.matrixWorld).distanceTo(at) < r * 0.985) {
        // where it lies on the top it may sink in a little
        if (q.sub(at).angleTo(new T.Vector3(0, 1, 0)) > TOP || q.length() < r * 0.93) deep++
      }
      if (deep) all.add(`the bridge cuts into ${name} (${deep} of ${p.count})`)
      // and it doesn't go past the face of it either
      let over = 0
      for (let i = 0; i < p.count; i += 6) { const s = q.fromBufferAttribute(p, i).applyMatrix4(b.matrixWorld).clone(); const d = s.clone().sub(eye); const far = d.length(); if (far < at.distanceTo(eye) && seen(s) && d.normalize().angleTo(way) < Math.asin(r / at.distanceTo(eye)) * 0.8) over++ }
      if (over > p.count / 6 / 10) all.add(`the bridge crosses the face of ${name} (${Math.round((over * 600) / p.count)} in 100)`)
      const end = q.fromBufferAttribute(p, p.count - 1).clone().add(new T.Vector3().fromBufferAttribute(p, p.count - 2)).multiplyScalar(0.5).applyMatrix4(b.matrixWorld)
      if (end.distanceTo(at) < r * 1.3 && end.clone().sub(at).angleTo(new T.Vector3(0, 1, 0)) > TOP) all.add(`the bridge ends on the side of ${name}`)
    }
  })
  return [...all]
}
