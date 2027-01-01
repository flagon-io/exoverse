/**
 * A border of ink all around a thing that one uses: the pen (pen.ts) only finds an outline where there is some air behind it, and a rake that hangs on a wall, or a mug on a table, has none.
 * It is the same thing once more, seen from the inside, black, and wider by as much as a stroke of the pen is on the screen. So every part of it has one, whatever it is in front of.
 */
import * as T from 'three'

/** How wide, as a share of how far away it is, where one sees 90 degrees up and down; and never more than so many feet, or it would be nothing but ink from afar. */
const [WIDE, MOST] = [0.0095, 0.085]
const PUSH = /* glsl */ `#include <project_vertex>
  vec3 rimOut = normalize(normalMatrix * normal);
  mvPosition.xy += rimOut.xy / max(length(rimOut.xy), 0.3) * min(-mvPosition.z * ${WIDE} / projectionMatrix[1][1], ${MOST});
  gl_Position = projectionMatrix * mvPosition;`

export function rimInk() {
  // it says nothing about how far away it is, or the pen would draw a second line around it, in dots
  const m = new T.MeshBasicMaterial({ color: '#0a070d', side: T.BackSide, depthWrite: false })
  m.onBeforeCompile = (shader, renderer) => {
    if (!shader.vertexShader.includes('#include <project_vertex>')) throw new Error('three.js draws in another way now: rim')
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', PUSH)
    T.Material.prototype.onBeforeCompile.call(m, shader, renderer)
  }
  // asked for only when it is drawn: whether it stands on the land or is held in front of one's eyes is said after this
  m.customProgramCacheKey = () => `rim ${T.Material.prototype.customProgramCacheKey.call(m)}`
  return m
}
/** Puts the border around everything in a group that has faces. The corners of a box have three sides each, which have to go the same way, or it would come apart there. */
export function rimmed<O extends T.Object3D>(o: O, ink: T.Material): O {
  const all: T.Mesh[] = []
  o.traverse((m) => { if (m instanceof T.Mesh) all.push(m) })
  for (const m of all) {
    const p = m.geometry.getAttribute('position')
    const out = new Map<string, T.Vector3>()
    const name = (i: number) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 2000)).join()
    const names = Array.from({ length: p.count }, (_, i) => name(i))
    const [a, b, c] = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
    for (let i = 0; i < p.count; i += 3) {
      const at = [a, b, c].map((v, k) => v.fromBufferAttribute(p, i + k).clone())
      const face = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
      // by the angle at each corner, so that it doesn't matter into how many triangles a side is cut
      at.forEach((v, k) => {
        const angle = at[(k + 1) % 3].clone().sub(v).angleTo(at[(k + 2) % 3].clone().sub(v))
        const n = names[i + k]
        out.set(n, (out.get(n) ?? new T.Vector3()).addScaledVector(face, Number.isFinite(angle) ? angle : 0))
      })
    }
    const normal = new Float32Array(p.count * 3)
    names.forEach((n, i) => { const v = out.get(n)!; const l = v.length() || 1; normal.set([v.x / l, v.y / l, v.z / l], i * 3) })
    const g = new T.BufferGeometry().setAttribute('position', p).setAttribute('normal', new T.BufferAttribute(normal, 3))
    const rim = new T.Mesh(g, ink)
    // after all else that is solid: whatever is behind it doesn't know that it is there
    rim.renderOrder = 5
    rim.raycast = () => {}
    rim.userData.rim = true
    m.add(rim)
  }
  return o
}
