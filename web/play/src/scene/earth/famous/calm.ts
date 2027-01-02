/**
 * Water that nobody stirs, and what one sees in it. The obelisk, the memorial and the trees are there a second time, laid flat on the water, each corner
 * where one would see it from wherever one stands. So it is right from everywhere, costs one small drawing, and ends where the stone begins.
 */
import * as T from 'three'
import { rect } from '@/rules/home/house'
import { LINCOLN, OBELISK, POOL, SEEN } from '@/rules/places/mall'
import { Solid } from '@/engine/paint/solid'
import { daylight } from '@/scene/light/daylight'
import { still } from '@/scene/earth/land'
import { crown, elms, LEAVES } from './mall'

const paint = (c: string) => new T.Color(c)
/** What stands around it, with as few corners as it takes. */
function around(): Solid {
  const s = new Solid()
  s.stand([0, 0])
  const { foot, neck, shoulder, top, changed } = OBELISK
  const { z, up } = SEEN.obelisk
  const mid = foot + ((neck - foot) * changed) / shoulder
  for (const [a, b, y0, y1, c] of [[foot, mid, 0, changed, '#f0e8d8'], [mid, neck, changed, shoulder, '#ddd0ba'], [neck, 0.1, shoulder, top, '#efe6d4']] as const) {
    const q = (h: number, y: number): [number, number, number][] => [[-h, y + up, z - h], [h, y + up, z - h], [h, y + up, z + h], [-h, y + up, z + h]]
    const [l, h] = [q(a, y0), q(b, y1)]
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; s.triangles([l[i], h[j], l[j], l[i], h[i], h[j]], paint(c)) }
  }
  const { half, deep, floor, columns, eaves } = LINCOLN
  const [m, v] = [SEEN.lincoln.z, SEEN.lincoln.up]
  const box = (w: number, d: number, y0: number, y1: number, c: string) => s.prism(rect(-w / 2, m - d / 2, w, d), y0 + v, y1 + v, paint(c))
  box(256, 187, 0, 14, '#cfc5b2'); box(200, 132, 14, floor, '#f0e9da'); box(134, 80, floor, columns, '#8f8574'); box(2 * half, 2 * deep, columns, eaves, '#f0e9da'); box(143, 90, eaves, LINCOLN.top, '#ece4d4')
  for (let i = 0; i < 12; i++) s.prism(rect(-half + 1 + (i * 2 * (half - 4.6)) / 11, m + deep - 8, 7, 7), floor + v, columns + v, paint('#fbf5e8'))
  for (const [x, t, size, tone] of elms(true)) { s.prism(rect(x - 1.3, t - 1.3, 2.6, 2.6), 0, 20 * size, paint('#6f5a48')); s.add(crown(x, t, size, 1), paint(LEAVES[tone]), 60) }
  return s
}
export function calm(group: T.Group) {
  const level = { calmAt: { value: 0 }, calmSky: { value: new T.Color() }, calmIs: { value: new T.Vector2(POOL.half, POOL.long) } }
  const sky = still(new T.MeshBasicMaterial({ fog: false }))
  const flood = new T.Mesh(new T.PlaneGeometry(POOL.half * 2, POOL.long * 2).rotateX(-Math.PI / 2), sky)
  const m = around().arrays()
  const tones = new Float32Array(m.colors)
  // it has no lamps: whatever looks to the south is bright, and the rest a step deeper
  for (let i = 0; i < tones.length; i++) { const n = i - (i % 3); tones[i] *= m.normals[n] * 0.8 + m.normals[n + 1] * 0.5 + m.normals[n + 2] * 0.25 > 0.1 ? 0.96 : 0.74 }
  const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(m.points, 3)).setAttribute('color', new T.BufferAttribute(tones, 3))
  const faces = still(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }))
  faces.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, level)
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'uniform float calmAt;\nvarying vec2 calmOn;\nvoid main() {').replace('#include <project_vertex>', `
  vec4 stands = modelMatrix * vec4(transformed, 1.0);
  float over = max(0.2, cameraPosition.y - calmAt);
  vec3 under = vec3(stands.x, 2.0 * calmAt - max(stands.y, calmAt), stands.z) - cameraPosition;
  vec3 lies = cameraPosition + under * min(1.0, over / -under.y);
  calmOn = (inverse(modelMatrix) * vec4(lies, 1.0)).xz;
  // what is closer lies a hair higher
  lies = mix(lies, cameraPosition, min(0.02, 0.22 / over) * (1.0 - length(under) / (length(under) + 500.0)));
  vec4 mvPosition = viewMatrix * vec4(lies, 1.0);
  gl_Position = projectionMatrix * mvPosition;`)
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform vec2 calmIs;\nuniform vec3 calmSky;\nvarying vec2 calmOn;\nvoid main() {\n  if (abs(calmOn.x) > calmIs.x || abs(calmOn.y) > calmIs.y) discard;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n  // the water keeps a little of it\n  diffuseColor.rgb = mix(calmSky, diffuseColor.rgb, 0.78);')
  }
  faces.customProgramCacheKey = () => 'calm water'
  const twin = new T.Mesh(g, faces)
  twin.renderOrder = 2
  for (const o of [flood, twin]) { o.frustumCulled = false; o.raycast = () => {}; group.add(o) }
  return {
    /** ground: how high the land is there. */
    tick(ground: number) {
      const light = daylight()
      level.calmAt.value = group.position.y + ground + POOL.water + 0.12
      flood.position.y = ground + POOL.water + 0.12
      twin.position.y = ground
      sky.color.copy(light.hue.low).lerp(light.hue.mid, 0.6).multiplyScalar(0.9)
      level.calmSky.value.copy(sky.color)
      faces.color.copy(light.land)
    },
    dispose() { for (const o of [flood, twin]) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose() } },
  }
}
