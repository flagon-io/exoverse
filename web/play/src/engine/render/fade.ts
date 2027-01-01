/**
 * Has something come and go by degrees. It is drawn twice meanwhile: first only how far away it is, and then its paint over what is behind it. So one
 * never sees through an arm to the chest, only through all of it at once. The pen finds its outline by how far away it is, and would have it in black
 * from the start: so how faint something is goes into the picture's alpha, as what is over 1, and the ink there is as faint (LINES in pen.ts).
 */
import * as T from 'three'

/** How many are on their way right now. While there are none the pen needn't look. */
export const GHOSTS = { value: 0 }
const SOLID = { transparent: false, opacity: 1, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.ZeroFactor } as const
const FAINT = { transparent: true, blending: T.CustomBlending, blendSrc: T.ConstantColorFactor, blendDst: T.OneMinusConstantColorFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor } as const

/** All of it has to have paints of its own. It stands there as a whole until it is told otherwise. */
export function fading(root: T.Object3D) {
  const meshes: T.Mesh[] = []
  const pens = new Map<T.Material, number>()
  const paints = new Map<T.Material, T.Material>()
  root.traverse((o) => {
    if (o instanceof T.LineSegments) { const m = o.material as T.Material; pens.set(m, m.opacity) }
    else if (o instanceof T.Mesh && !(o.material as T.Material).transparent) meshes.push(o)
  })
  // the same shader whether it is faint or not, or it would be gone for a moment while the other one is made ready
  for (const o of meshes) Object.assign(o.material, SOLID)
  let twins: T.Mesh[] = []
  let now = 1
  const begin = () => {
    GHOSTS.value++
    for (const o of meshes) {
      const m = o.material as T.Material
      if (!paints.has(m)) paints.set(m, Object.assign(m.clone(), { ...SOLID, transparent: true, colorWrite: false }))
      const paint = paints.get(m)!
      let twin: T.Mesh
      if (o instanceof T.SkinnedMesh) {
        const s = new T.SkinnedMesh(o.geometry, paint)
        s.boundingSphere = o.boundingSphere
        s.bind(o.skeleton, o.bindMatrix)
        twin = s
      } else twin = new T.Mesh(o.geometry, paint)
      twin.raycast = () => {}
      twin.renderOrder = 1
      o.renderOrder = 2
      o.add(twin)
      twins.push(twin)
      Object.assign(m, FAINT)
    }
  }
  const end = () => {
    if (!twins.length) return
    GHOSTS.value--
    for (const t of twins) t.removeFromParent()
    twins = []
    for (const o of meshes) { o.renderOrder = 0; Object.assign(o.material, SOLID) }
    for (const m of paints.values()) m.dispose()
    paints.clear()
  }
  return {
    /** How much of it is there, from 0 to 1. */
    get much() { return now },
    show(much: number) {
      now = Math.max(0, Math.min(1, much))
      if (now === 1) end()
      else if (!twins.length) begin()
      for (const [m, full] of pens) m.opacity = full * now
      if (now < 1) for (const o of meshes) {
        const m = o.material as T.Material
        m.blendColor.setScalar(now)
        // on top of the 1 that is there
        m.opacity = 1 - now
      }
      // half a shadow is none
      for (const o of meshes) o.castShadow = now > 0.5
    },
    dispose: end,
  }
}
export type Fading = ReturnType<typeof fading>
