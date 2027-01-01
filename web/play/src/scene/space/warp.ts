/** What it looks like to go faster than light: stars drawn out into strokes of a pen, ribbons of whatever space is made of, and a flash at either end. */
import * as T from 'three'
import { dice } from '@/rules/base/rough'
import { still } from '@/scene/earth/land'

const STROKES = 620
const LONG = 2400 // feet from the first stroke to the last
/** In its own turn, behind everything solid. */
const BLEND = { depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor } as const

export function buildWarp() {
  const root = new T.Group()
  const uniforms = { gone: { value: 0 }, level: { value: 0 }, breath: { value: 0 }, flash: { value: 0 } }
  const roll = dice(41)
  // ---------- the strokes ----------
  const g = new T.BufferGeometry()
  const [seed, corner, index] = [[] as number[], [] as number[], [] as number[]]
  for (let i = 0; i < STROKES; i++) {
    const own = [roll() * Math.PI * 2, roll() ** 0.7, roll(), roll()]
    for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) seed.push(...own), corner.push(u, v, 0)
    const k = i * 4
    index.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(corner, 3)).setAttribute('seed', new T.Float32BufferAttribute(seed, 4)).setIndex(index)
  const strokes = new T.Mesh(g, still(new T.ShaderMaterial({
    uniforms, ...BLEND, side: T.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec4 seed; uniform float gone; uniform float level; uniform float breath;
      varying vec3 tint; varying float much; varying float end;
      void main() {
        float r = 26.0 + 420.0 * seed.y;
        float z = mod(seed.z * ${LONG.toFixed(1)} + gone * (0.7 + 0.6 * seed.w), ${LONG.toFixed(1)}) - ${(LONG - 250).toFixed(1)};
        // while it takes a breath they creep the other way, as short as dots
        float len = mix(3.0, 90.0 + 520.0 * seed.w, level * level);
        float wide = (0.32 + 0.6 * pow(seed.w, 3.0)) * (0.6 + r * 0.004);
        vec2 way = vec2(cos(seed.x), sin(seed.x));
        vec3 p = vec3(way * r, z) + vec3(-way.y, way.x, 0.0) * position.x * wide - vec3(0.0, 0.0, position.y * len);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        float kind = fract(seed.w * 17.3);
        tint = kind < 0.5 ? vec3(0.93, 0.96, 1.0) : kind < 0.72 ? vec3(0.42, 0.95, 1.0) : kind < 0.88 ? vec3(0.78, 0.55, 1.0) : vec3(1.0, 0.85, 0.45);
        much = max(level, breath * 0.6) * smoothstep(${(-LONG + 250).toFixed(1)}, ${(-LONG + 900).toFixed(1)}, z);
        end = position.y;
      }`,
    fragmentShader: 'varying vec3 tint; varying float much; varying float end; void main() { gl_FragColor = vec4(tint, much * (1.0 - end * end)); }',
  })))
  strokes.renderOrder = -92
  // ---------- the ribbons ----------
  const tube = new T.CylinderGeometry(520, 60, LONG, 48, 1, true).rotateX(Math.PI / 2).translate(0, 0, -LONG / 2 + 260)
  const ribbons = new T.Mesh(tube, still(new T.ShaderMaterial({
    uniforms, ...BLEND, side: T.BackSide,
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float gone; uniform float level; varying vec2 at;
      float grain(vec2 p) { p = fract(p * vec2(0.1031, 0.1197)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      // goes around: the last square is next to the first
      float wash(vec2 p, float n) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        float a = mod(i.x, n), b = mod(i.x + 1.0, n);
        return mix(mix(grain(vec2(a, i.y)), grain(vec2(b, i.y)), f.x), mix(grain(vec2(a, i.y + 1.0)), grain(vec2(b, i.y + 1.0)), f.x), f.y);
      }
      void main() {
        float along = at.y; // 1 next to one
        float run = gone * 0.0022 + along * 2.4;
        float n = wash(vec2(at.x * 14.0 + sin(run * 1.3) * 0.7, run * 1.1), 14.0) * 0.62 + wash(vec2(at.x * 38.0, run * 2.7), 38.0) * 0.38;
        float w = fwidth(n) + 0.004;
        float a = smoothstep(0.55 - w, 0.55 + w, n);
        vec3 c = mix(vec3(0.27, 0.12, 0.62), vec3(0.48, 0.2, 0.86), smoothstep(0.62 - w, 0.62 + w, n));
        c = mix(c, vec3(0.2, 0.82, 0.86), smoothstep(0.7 - w, 0.7 + w, n));
        c = mix(c, vec3(0.86, 1.0, 0.98), smoothstep(0.78 - w, 0.78 + w, n));
        // clear ahead, or one would not see where one is going
        gl_FragColor = vec4(c, a * level * 0.62 * smoothstep(0.12, 0.6, along));
      }`,
  })))
  ribbons.renderOrder = -93
  // ---------- the flash ----------
  const page = new T.PlaneGeometry(2, 2)
  const flash = new T.Mesh(page, still(new T.ShaderMaterial({
    uniforms, ...BLEND,
    vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform float flash; varying vec2 at; void main() { gl_FragColor = vec4(0.86, 0.95, 1.0, flash * (1.0 - 0.45 * min(1.0, length(at)))); }',
  })))
  flash.renderOrder = -91
  root.add(strokes, ribbons, flash)
  root.traverse((o) => void (o.frustumCulled = false))
  root.visible = false
  let burst = 0
  return {
    root,
    /** One jumps, or drops out of it. */
    bang: (how: number) => void (uniforms.flash.value = how),
    /** charge: how far along the breath is, from 0 to 1. Lets nothing be seen of it to whoever would rather have it calm. */
    tick(eyes: T.Camera, way: T.Quaternion, level: number, charge: number, seconds: number, calm: boolean) {
      uniforms.flash.value *= Math.exp(-5.5 * seconds)
      root.visible = !calm && (level > 0.01 || charge > 0 || uniforms.flash.value > 0.01)
      strokes.visible = level > 0.01 || charge > 0
      ribbons.visible = level > 0.03
      flash.visible = uniforms.flash.value > 0.01
      uniforms.level.value = level
      uniforms.breath.value = charge
      // it wraps around where nobody can see it: a whole number of times the length of it all, at every stroke's own pace
      burst += seconds * (level * 3400 - charge * 60)
      uniforms.gone.value = burst % (LONG * 1000)
      root.position.copy(eyes.position)
      root.quaternion.copy(way)
    },
    dispose() { for (const m of [strokes, ribbons, flash]) { m.geometry.dispose(); (m.material as T.Material).dispose() } },
  }
}
