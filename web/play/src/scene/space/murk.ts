/** What one sees in the clouds of a planet that is nothing but clouds: broad streaks rushing by, darker the deeper, and lightning. */
import * as T from 'three'
import { still } from '@/scene/earth/land'

export function buildMurk() {
  const uniforms = { lens: { value: new T.Matrix4() }, time: { value: 0 }, much: { value: 0 }, deep: { value: 0 }, tint: { value: new T.Color() }, flash: { value: 0 }, bolt: { value: new T.Vector2() } }
  const g = new T.PlaneGeometry(2, 2)
  const m = still(new T.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform mat4 lens; uniform float time; uniform float much; uniform float deep; uniform vec3 tint; uniform float flash; uniform vec2 bolt;
      varying vec2 at;
      float grain(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float wash(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        vec2 e = vec2(0.0, 1.0);
        return mix(mix(mix(grain(i), grain(i + e.yxx), f.x), mix(grain(i + e.xyx), grain(i + e.yyx), f.x), f.y), mix(mix(grain(i + e.xxy), grain(i + e.yxy), f.x), mix(grain(i + e.xyy), grain(i + e.yyy), f.x), f.y), f.z);
      }
      void main() {
        vec3 w = normalize((lens * vec4(at, 1.0, 1.0)).xyz);
        vec3 p = w * vec3(3.0, 9.0, 3.0) + vec3(time * 0.35, time * 0.05, 0.0);
        float n = wash(p) * 0.6 + wash(p * 2.3 + 7.0) * 0.3 + wash(p * 5.0) * 0.1;
        // light from over one, dark from under
        n += w.y * 0.28;
        float w_ = fwidth(n) + 0.004;
        vec3 c = tint * 0.42;
        c = mix(c, tint * 0.66, smoothstep(0.32 - w_, 0.32 + w_, n));
        c = mix(c, tint * 0.9, smoothstep(0.46 - w_, 0.46 + w_, n));
        c = mix(c, mix(tint, vec3(1.0, 0.95, 0.85), 0.45), smoothstep(0.6 - w_, 0.6 + w_, n));
        c = mix(c, c * vec3(0.24, 0.18, 0.3), deep);
        // a fork of lightning, and the clouds around it light up
        vec2 q = at - bolt;
        float bend = (wash(vec3(at.y * 5.0, bolt * 40.0)) - 0.5) * 0.5 + (wash(vec3(at.y * 17.0, bolt * 90.0)) - 0.5) * 0.14;
        float line = 1.0 - smoothstep(0.006, 0.012, abs(q.x - bend));
        c = mix(c, vec3(0.75, 0.7, 1.0), flash * 0.55 * exp(-dot(q, q) * 1.6));
        c = mix(c, vec3(1.0), line * step(0.25, flash) * step(-0.75, q.y) * step(q.y, 0.9));
        gl_FragColor = vec4(c, much * smoothstep(0.0, 1.0, much + (n - 0.4) * (1.0 - much)));
      }`,
  }))
  const mesh = new T.Mesh(g, m)
  mesh.renderOrder = -50
  mesh.frustumCulled = false
  mesh.visible = false
  let wait = 2
  return {
    mesh,
    /** much: how thick it is around one, and deep: how far down, both from 0 to 1. Says whether there was a bolt. */
    set(much: number, deep: number, tint: T.Color, eyes: T.PerspectiveCamera, seconds: number) {
      mesh.visible = much > 0.002
      if (!mesh.visible) return false
      const high = Math.tan((eyes.fov * Math.PI) / 360)
      uniforms.lens.value.makeRotationFromQuaternion(eyes.quaternion).multiply(new T.Matrix4().set(high * eyes.aspect, 0, 0, 0, 0, high, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1))
      uniforms.time.value += seconds
      uniforms.much.value = much
      uniforms.deep.value = deep
      uniforms.tint.value.copy(tint)
      uniforms.flash.value *= Math.exp(-5 * seconds)
      if (much < 0.8 || (wait -= seconds * (0.5 + deep)) > 0) return false
      wait = 1.5 + Math.random() * 5
      uniforms.flash.value = 1
      uniforms.bolt.value.set(Math.random() * 1.6 - 0.8, Math.random() * 0.8 - 0.2)
      return true
    },
    dispose() { g.dispose(); m.dispose() },
  }
}
