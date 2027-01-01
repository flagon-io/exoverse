/** The air as one climbs out of it: blue all around at first, then a thin bright rim along the edge of the world, and black over it. The same on both sides of where the sky ends. */
import * as T from 'three'
import { RADIUS } from '@/rules/base/ball'
import { still } from './land'

export const SPACE = '#0b0820'
export type Air = ReturnType<typeof buildAir>
/** size: how far off it is drawn. fill: whether it also paints the black behind it. */
export function buildAir(size: number, fill: boolean) {
  const u = { over: { value: new T.Vector3(0, 1, 0) }, high: { value: 0 }, day: { value: 1 }, on: { value: 0 }, fill: { value: +fill }, space: { value: new T.Color(SPACE) }, haze: { value: new T.Color('#b9f0dc') }, blue_: { value: new T.Color(0.06, 0.28, 0.72) }, R: { value: RADIUS } }
  const m = still(new T.ShaderMaterial({
    uniforms: u, side: T.BackSide, depthTest: false, depthWrite: false, transparent: false, // or it would come after everything solid, and so over it
    blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec3 way; void main() { way = mat3(modelMatrix) * position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform vec3 over; uniform float high; uniform float day; uniform float on; uniform float fill; uniform vec3 space; uniform vec3 haze; uniform vec3 blue_; uniform float R;
      varying vec3 way;
      const float H = 260000.0;
      void main() {
        float dip = acos(clamp(R / (R + max(high, 0.0)), -1.0, 1.0));
        float e = asin(clamp(dot(normalize(way), over), -1.0, 1.0)) + dip;
        // how broad the rim is: the whole sky from below, a thread from far away
        float broad = high > H ? dip - acos((R + H) / (R + high)) : mix(1.5, acos(R / (R + H)), smoothstep(0.0, H, high));
        float k = max(e, 0.0) / broad;
        float thin = exp(-high / 52000.0);
        // three clean steps and a soft end, as if it was painted; but only once it is thin, or they would sweep over the whole sky as broad arcs
        float rim = exp(-k * 3.2);
        float steps = smoothstep(0.62, 0.66, rim) * 0.34 + smoothstep(0.3, 0.34, rim) * 0.3 + smoothstep(0.1, 0.14, rim) * 0.2 + rim * 0.16;
        float much = max(mix(rim, steps, smoothstep(170000.0, 420000.0, high)), thin * exp(-e * 0.25));
        much *= smoothstep(-0.004, 0.0, e) * (1.0 - smoothstep(9.0e7, 2.6e8, high));
        // the haze is as dark as the hour already
        vec3 blue = mix(mix(vec3(0.07, 0.06, 0.24), blue_, day), haze, smoothstep(0.25, 0.95, rim));
        // at night the stars stay where they are
        gl_FragColor = fill > 0.5 ? vec4(mix(space, blue, much), on * mix(0.15 + 0.6 * rim, 1.0, day)) : vec4(blue, much * on);
      }`,
  }))
  const g = new T.SphereGeometry(size, 40, 30)
  const mesh = new T.Mesh(g, m)
  mesh.frustumCulled = false
  mesh.visible = false
  return {
    mesh,
    /** over: the way up there, high: feet over the sea, day: from 0 to 1, on: how much of it there is. other: another world than the earth, how large it is in feet and the color of its sky. */
    set(at: T.Vector3, over: T.Vector3, high: number, day: number, on: number, haze: T.Color, other?: { radius: number; sky: T.Color }) {
      mesh.visible = on > 0.002
      mesh.position.copy(at)
      u.over.value.copy(over)
      u.haze.value.copy(haze)
      u.R.value = other?.radius ?? RADIUS
      if (other) u.blue_.value.copy(other.sky)
      else u.blue_.value.setRGB(0.06, 0.28, 0.72)
      Object.assign(u.high, { value: high })
      Object.assign(u.day, { value: day })
      Object.assign(u.on, { value: on })
    },
    dispose() {
      mesh.removeFromParent()
      g.dispose()
      m.dispose()
    },
  }
}
