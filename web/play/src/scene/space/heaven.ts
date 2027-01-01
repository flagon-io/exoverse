/**
 * What is behind everything out there. Space isn't black: it lies in broad flat washes of violet, with teal where they are thickest, and here and there
 * a star has a color and four points. All of it is dim, so that whatever floats in front of it stands out.
 */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import { still } from '@/scene/earth/land'

/** The light that is left on whatever turns its back to the sun: every dark shape has an edge of it, or it would sink into the sky. */
export const COOL = '#4fc3e8'

export function buildHeaven() {
  const uniforms = { fade: { value: 1 }, dark: { value: new T.Color('#0b0820') } }
  const g = new T.SphereGeometry(8500, 24, 16)
  const m = still(new T.ShaderMaterial({
    uniforms, side: T.BackSide, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float fade; uniform vec3 dark; varying vec3 way;
      float grain(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float wash(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        vec2 e = vec2(0.0, 1.0);
        return mix(mix(mix(grain(i), grain(i + e.yxx), f.x), mix(grain(i + e.xyx), grain(i + e.yyx), f.x), f.y), mix(mix(grain(i + e.xxy), grain(i + e.yxy), f.x), mix(grain(i + e.xyy), grain(i + e.yyy), f.x), f.y), f.z);
      }
      void main() {
        vec3 w = normalize(way);
        // drawn out along one way, as if a wide brush had gone over it
        vec3 p = vec3(w.x * 1.7 + w.y * 0.5, w.y * 2.6, w.z * 1.7) + 11.0;
        float n = wash(p) * 0.74 + wash(p * 2.7 + 5.0) * 0.26;
        float e = fwidth(n) * 1.5 + 0.002;
        vec3 c = dark;
        c = mix(c, vec3(0.0100, 0.0052, 0.0420), smoothstep(0.40 - e, 0.40 + e, n));
        c = mix(c, vec3(0.0170, 0.0085, 0.0730), smoothstep(0.52 - e, 0.52 + e, n));
        c = mix(c, vec3(0.0150, 0.0230, 0.1050), smoothstep(0.63 - e, 0.63 + e, n));
        c = mix(c, vec3(0.0130, 0.0500, 0.1300), smoothstep(0.73 - e, 0.73 + e, n));
        gl_FragColor = vec4(mix(dark, c, fade), 1.0);
      }`,
  }))
  const mesh = new T.Mesh(g, m)
  mesh.renderOrder = -102
  mesh.frustumCulled = false
  return {
    mesh,
    /** fade: how much of it shows, for wherever there is air or a dark of its own. dark: what is there without it. */
    set(at: T.Vector3, fade: number, dark?: T.Color) {
      mesh.visible = fade > 0.01
      mesh.position.copy(at)
      uniforms.fade.value = fade
      if (dark) uniforms.dark.value.copy(dark)
    },
    dispose() { g.dispose(); m.dispose() },
  }
}

let drawn: T.CanvasTexture | null = null
/** Four points, long and thin, and a round middle. */
function spark() {
  if (drawn) return drawn
  const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 })
  const p = c.getContext('2d')!
  p.fillStyle = '#fff'
  p.beginPath()
  for (let i = 0; i < 8; i++) { const [a, r] = [(i * Math.PI) / 4, i % 2 ? 6 : 31]; p.lineTo(32 + Math.sin(a) * r, 32 - Math.cos(a) * r) }
  p.fill()
  p.beginPath()
  p.arc(32, 32, 9, 0, 7)
  p.fill()
  return (drawn = new T.CanvasTexture(c))
}
/** The few stars that have a color. */
export function sparks(many = 260, seed = 23) {
  const roll = dice(seed)
  const hues = ['#7fe6f2', '#7fe6f2', '#ff9a86', '#ffd66b', '#ffffff'].map((h) => new T.Color(h))
  const root = new T.Group()
  for (const [share, size] of [[0.6, 13], [0.28, 20], [0.12, 30]] as const) {
    const [at, paint] = [[] as T.Vector3[], [] as number[]]
    for (let i = 0; i < many * share; i++) {
      at.push(new T.Vector3().setFromSphericalCoords(8800, Math.acos(roll() * 2 - 1), roll() * Math.PI * 2))
      paint.push(...hues[Math.floor(roll() * hues.length)].toArray())
    }
    const o = new T.Points(new T.BufferGeometry().setFromPoints(at).setAttribute('color', new T.Float32BufferAttribute(paint, 3)), still(new T.PointsMaterial({ map: spark(), alphaTest: 0.4, vertexColors: true, size, sizeAttenuation: false, fog: false, depthTest: false, depthWrite: false })))
    o.renderOrder = -99.9
    o.frustumCulled = false
    root.add(o)
  }
  return root
}
