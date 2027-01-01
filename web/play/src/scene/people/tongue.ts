/**
 * What one sees of a language that one doesn't speak: whatever somebody says turns into script, and so do the signs of a place, until the
 * headset is tuned. Who speaks what is in rules/base/tongues.ts. As long as BUILT.headset is off, nothing of this is ever seen.
 */
import * as T from 'three'
import { hear, tongueOf, tuned } from '@/rules/base/tongues'
import { still } from '@/scene/earth/land'
import { story } from '@/state/story'
import { letter, type Sign } from '@/scene/kit/kit'

/** Those who speak ours, among people who don't. They have to: it is on the form, or they learned it from one. */
const OURS = ['The mechanic', 'A clerk on vacation']
/** Whatever is said in there, by what one understands of it. who: of which people they are, by its id. */
export const heard = (text: string, name = '', who = '') => (OURS.includes(name) ? text : text.replace(/“([^”]*)”/g, (_, line: string) => `“${hear(story(), line, tongueOf(who))}”`))

/** How far the words have come, in feet, from where somebody tuned the headset. */
const WIDE = 420
/** All the signs of a place. Untuned they are in script, and what comes back turns them into words, from some spot outward. */
export function signed(root: T.Object3D, signs: Sign[], from: [number, number, number], turns: ((seconds: number, time: number) => void)[]): () => void {
  if (tuned(story())) return letter(root, signs), () => {}
  const far = { value: 0 }
  const cut = (m: T.Mesh, inside: boolean) => {
    const o = still(m.material as T.MeshBasicMaterial)
    o.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { far, origin: { value: new T.Vector3(...from) } })
      shader.vertexShader = shader.vertexShader.replace('void main() {', 'uniform vec3 origin; varying float off;\nvoid main() {\noff = distance(position, origin);')
      shader.fragmentShader = shader.fragmentShader.replace('void main() {', `uniform float far; varying float off;\nvoid main() {\nif (off ${inside ? '>' : '<='} far) discard;`)
    }
    o.customProgramCacheKey = () => `tongue${inside}`
  }
  const [words, odd] = [letter(root, signs), letter(root, signs.map((s) => ({ ...s, odd: true })))]
  for (const m of words) { cut(m, true); m.visible = false }
  for (const m of odd) cut(m, false)
  let on = false
  turns.push((dt) => {
    if (!on || far.value >= WIDE) return
    // slowly at first, so that one sees it begin
    far.value = Math.min(WIDE, far.value + dt * (14 + far.value * 1.6))
    if (far.value >= WIDE) for (const m of odd) m.visible = false
  })
  return () => { on = true; for (const m of words) m.visible = true }
}
