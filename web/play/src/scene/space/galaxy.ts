/** A galaxy as one flies through it: from inside a band across the sky, and from outside a wheel. Its points are where they are, in light years. */
import * as T from 'three'
import { HEART, LIGHT_YEAR, POLE, specks, TO_MIDDLE } from '@/rules/space/galaxy'
import { pinned, STAR_COUNT, starfield } from '@/rules/space/systems'
import type { V3 } from '@/rules/space/planets'
import { still } from '@/scene/earth/land'

const VERTEX = /* glsl */ `
  attribute vec3 paint; attribute float wide;
  uniform vec3 from; uniform mat4 turn; uniform float tall; uniform float dots; uniform float inside;
  varying vec3 tint; varying float much; varying float own;
  void main() {
    own = fract(sin(dot(position, vec3(12.99, 78.23, 37.72))) * 437.5) * 40.0;
    vec3 rel = position - from;
    float far = max(length(rel), 1.0);
    vec4 seen = viewMatrix * vec4(cameraPosition + mat3(turn) * (rel / far) * 9000.0, 1.0);
    gl_Position = projectionMatrix * seen;
    // a cloud is as large as it is; a star is a dot, a little larger where it is close
    float size = wide / far * tall;
    gl_PointSize = dots > 0.5 ? clamp(wide * (1.0 + 2600.0 / far), 1.0, 4.5) * (tall / 900.0) : clamp(size, 2.0, tall * 0.34);
    // up close there is a real star in its place
    if (dots > 0.5 && length(rel) < 1.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    tint = paint;
    much = dots > 0.5 ? clamp(pow(260000.0 / far, 0.85), 0.05, 1.0) : clamp(tall * 0.34 / size, 0.0, 1.0) * smoothstep(300.0, 2600.0, far) * (1.0 - 0.96 * inside);
  }`
const FRAGMENT = /* glsl */ `
  uniform float fade; uniform float dots;
  varying vec3 tint; varying float much; varying float own;
  void main() {
    vec2 q = gl_PointCoord - 0.5;
    float r = length(q) * 2.0;
    if (r > 1.0) discard;
    float a = 1.0;
    if (dots < 0.5) {
      // a wisp, no two alike, that thins out toward its ragged edge
      float t = atan(q.y, q.x);
      r *= 1.22 + 0.13 * sin(t * 2.0 + own) + 0.08 * sin(t * 5.0 - own * 1.7) + 0.06 * sin(t * 9.0 + own * 2.9 + r * 5.0);
      float k = clamp(1.0 - r, 0.0, 1.0);
      // in flat tones with an edge to each, like everything that is drawn here
      k = k * k * (3.0 - 2.0 * k) * 3.0;
      a = 0.15 * (floor(k) + smoothstep(0.38, 0.62, fract(k))) / 3.0;
    }
    gl_FragColor = vec4(tint, a * much * fade);
  }`
const PAINTS = [['#ffe3ae', '#ffc98a'], ['#cfdcff', '#9db8ff'], ['#ff8fc4', '#ff6fae']].map((q) => q.map((c) => new T.Color(c)))
const CLOUDS = ['#c98a66', '#6d74d8', '#e0609e'].map((c) => new T.Color(c))

/** middle: kilometers from the sun. x: what the ends of its bar are measured from; y: what is up from the disc. */
type Dot = { at: V3; color: T.Color; wide: number }
/** own: what it is painted with, instead of a likeness of ours, in units of so many light years, of which it is 52,000 to its edge. */
export type Lie = { middle: V3; x: V3; y: V3; stars: number; clouds: number; seed: number; own?: { dots: Dot[]; clouds: Dot[]; per: number } }
export const OURS: Lie = { middle: HEART, x: TO_MIDDLE.map((v) => -v) as V3, y: POLE, stars: STAR_COUNT, clouds: 1500, seed: 9 }
export function buildGalaxy({ middle, x: long, y: over, stars, clouds, seed, own }: Lie = OURS) {
  const unit = LIGHT_YEAR * (own?.per ?? 1)
  const root = new T.Group()
  const [x, y] = [new T.Vector3(...long), new T.Vector3(...over)]
  const turn = new T.Matrix4().makeBasis(x, y, new T.Vector3().crossVectors(x, y))
  const back = turn.clone().invert()
  const common = { from: { value: new T.Vector3() }, turn: { value: turn }, tall: { value: 900 }, fade: { value: 1 }, inside: { value: 0 } }
  const made: { dispose: () => void }[] = []
  const layer = (all: Dot[], dots: boolean, order: number) => {
    const [at, paint, wide] = [new Float32Array(all.length * 3), new Float32Array(all.length * 3), new Float32Array(all.length)]
    all.forEach((s, i) => { at.set(s.at, i * 3); s.color.toArray(paint, i * 3); wide[i] = s.wide })
    const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(at, 3)).setAttribute('paint', new T.BufferAttribute(paint, 3)).setAttribute('wide', new T.BufferAttribute(wide, 1))
    const m = still(new T.ShaderMaterial({
      vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { ...common, dots: { value: +dots } }, depthTest: false, depthWrite: false,
      blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
    }))
    const o = new T.Points(g, m)
    o.frustumCulled = false
    o.renderOrder = order
    root.add(o)
    made.push(g, m)
  }
  layer(own?.clouds ?? specks(clouds, seed - 5).map((s) => ({ at: s.at, color: CLOUDS[s.kind], wide: [10_500, 6400, 1700][s.kind] * (0.55 + s.big * 0.9) })), false, -100.7)
  layer(own?.dots ?? (middle === HEART ? [...starfield(), ...pinned] : specks(stars, seed)).map((s) => ({ at: s.at, color: PAINTS[s.kind][s.big > 0.5 ? 1 : 0].clone().multiplyScalar(0.45 + s.big * 0.55), wide: 0.9 + s.big ** 6 * 1.5 })), true, -100.6)
  const p = new T.Vector3()
  return {
    root,
    /** What is up in it. */
    up: y,
    /** at: kilometers from the sun. fade: how much of it shows through the air. tall: pixels from the top of the screen to its foot, at a lens of a right angle. */
    set(at: V3, fade: number, tall: number) {
      root.visible = fade > 0.01
      common.fade.value = fade
      common.tall.value = tall
      common.from.value.copy(p.set(...at.map((v, i) => (v - middle[i]) / unit) as V3).applyMatrix4(back))
      // from outside its clouds make the wheel. From within the sky is black, with a band of stars across it and next to nothing in between
      common.inside.value = 1 - T.MathUtils.smoothstep(Math.hypot(p.x, p.y * 2.5, p.z), 38_000, 85_000)
    },
    dispose() { for (const m of made) m.dispose() },
  }
}
