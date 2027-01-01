/**
 * A house that is still being built. What the map has there stands in for it, and is the bar that fills meanwhile: dark at first, and green from
 * one corner to the other. So it can be told from the street and from far above, and nothing has to float over a roof.
 */
import * as T from 'three'
import { stands } from '@/scene/earth/land'

const [EMPTY, FILL] = ['#34325a', '#7fe04b'] // those of every bar that fills
/** How full it is while something is done, and how far it creeps on until that is over. */
const STEPS = { waits: [0.2, 0.4], comes: [0.4, 0.5], builds: [0.5, 0.95] } as const
export type Step = keyof typeof STEPS
/** Which way it fills: across and up at once, so that some of it is seen from every side. */
const WAY = new T.Vector3(1, 0.7, 1).normalize()

type Bar = { step: Step; share: number; full: { value: number }; faces: T.MeshLambertMaterial | null }
/** The paint of one of them. It goes from the lowest to the highest corner of what it is on. */
function paintOf(mesh: T.Mesh, full: Bar['full']) {
  const at = mesh.geometry.getAttribute('position')
  const p = new T.Vector3()
  let [from, to] = [Infinity, -Infinity]
  for (let i = 0; i < at.count; i++) { const k = p.fromBufferAttribute(at, i).dot(WAY); from = Math.min(from, k); to = Math.max(to, k) }
  const own = { full, barWay: { value: WAY }, barEnds: { value: new T.Vector2(from, Math.max(from + 1, to)) }, barFill: { value: new T.Color(FILL) } }
  const m = stands(new T.MeshLambertMaterial({ color: EMPTY, side: T.DoubleSide }), { on: 'foot' })
  m.onBeforeCompile = function (shader, renderer) {
    T.Material.prototype.onBeforeCompile.call(this, shader, renderer)
    Object.assign(shader.uniforms, own)
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'uniform vec3 barWay;\nvarying float barAt;\nvoid main() {\nbarAt = dot(position, barWay);')
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform float full;\nuniform vec2 barEnds;\nuniform vec3 barFill;\nvarying float barAt;\nvoid main() {')
      .replace('#include <color_fragment>', '#include <color_fragment>\n{ float k = (barAt - barEnds.x) / (barEnds.y - barEnds.x), f = max(fwidth(k), 1.0e-4); diffuseColor.rgb = mix(diffuseColor.rgb, barFill, clamp((full - k) / f + 0.5, 0.0, 1.0)); }')
  }
  m.customProgramCacheKey = () => 'pending'
  return m
}

export function startPending() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const all = new Map<string, Bar>()
  const end = (id: string) => { all.get(id)?.faces?.dispose(); all.delete(id) }
  return {
    begin(id: string, step: Step) { if (!all.has(id)) all.set(id, { step, share: 0, full: { value: STEPS[step][0] }, faces: null }) },
    /** What stands in for it is there. */
    dress(id: string, mesh: T.Mesh) {
      const bar = all.get(id)
      if (!bar) return
      bar.faces?.dispose()
      mesh.material = bar.faces = paintOf(mesh, bar.full)
    },
    step(id: string, step: Step) { const bar = all.get(id); if (bar) bar.step = step },
    end,
    tick(seconds: number) {
      for (const bar of all.values()) {
        const [from, to] = STEPS[bar.step]
        const least = Math.max(from, bar.share)
        bar.full.value = bar.share = still ? least : least + (to - least) * (1 - Math.exp(-seconds / 3))
      }
    },
    dispose() { for (const id of [...all.keys()]) end(id) },
  }
}
