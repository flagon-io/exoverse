/**
 * Water, as a cartoon has it: flat tones with clean edges, and all of them on the move. Three things go on at once, each at a pace of its
 * own: broad patches of deeper and lighter water that wander, a breeze that comes in gusts, and where it blows, thin strokes of light. The
 * strokes are where two fields that drift apart are equal, so they join, part and close up as they do on real water, and nothing ever
 * comes around again. Whoever goes through it leaves rings, and those bend everything they pass.
 * Each part is gone before it gets so small that it could flicker.
 */
import { Vector2, Vector4 } from 'three'

const RINGS = 10
const LASTS = 6 // seconds
const rings = Array.from({ length: RINGS }, () => new Vector4(0, 0, -99, 0))
const from = new Vector2()
export const WATER = {
  waterTime: { value: 0 },
  /** Where the water's own 0, 0 is: the scene moves its middle along, and the waves must not jump. */
  waterFrom: { value: from },
  /** Where each ring began, when, and how strong it was. */
  waterRings: { value: rings },
  waterRain: { value: 0 },
}
let last = 0
export function tickWater(seconds: number, rain = 0) {
  WATER.waterTime.value += seconds
  WATER.waterRain.value += (rain - WATER.waterRain.value) * Math.min(1, seconds)
}
export function shiftWater(x: number, z: number) {
  from.x -= x
  from.y -= z
}
/** Something touches the water there. */
export function splash(x: number, z: number, strong = 1) {
  rings[last++ % RINGS].set(x - from.x, z - from.y, WATER.waterTime.value, strong)
}

type Shader = { vertexShader: string; fragmentShader: string; uniforms: Record<string, { value: unknown }> }
export function flow(shader: Shader, grain: string) {
  Object.assign(shader.uniforms, WATER)
  shader.vertexShader = shader.vertexShader
    .replace('void main() {', 'uniform vec2 waterFrom;\nvarying vec2 waterAt;\nvoid main() {')
    .replace('#include <project_vertex>', '#include <project_vertex>\nwaterAt = (modelMatrix * vec4(transformed, 1.0)).xz - waterFrom;')
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', `uniform float waterTime, waterRain;
      uniform vec4 waterRings[${RINGS}];
      varying vec2 waterAt;
      ${grain}
      /** One where v is over the edge, and as soft as a pixel is wide. */
      float over(float edge, float v) { float w = fwidth(v) * 0.9 + 1e-4; return smoothstep(edge - w, edge + w, v); }
      /** How much is left of something this many feet wide. */
      float kept(float size, float pixel) { return 1.0 - smoothstep(0.12, 0.34, pixel / size); }
      /** Strokes of light: where two fields are equal that drift apart. They lie across the wind. */
      float strokes(vec2 p, float size, float t, float pen) {
        vec2 q = p / size * vec2(0.55, 1.0);
        float a = brushStroke(q + vec2(t * 0.11, t * 0.07)) + 0.5 * brushStroke(q * 2.1 - vec2(t * 0.09, 0.0));
        float b = brushStroke(q * 1.13 + vec2(31.0 - t * 0.08, 17.0 + t * 0.1)) + 0.5 * brushStroke(q * 1.9 + vec2(5.0, t * 0.12));
        float d = abs(a - b), w = fwidth(a - b);
        // each is broad in its middle and runs out to nothing, as if a brush had been lifted
        float press = smoothstep(0.42, 0.72, brushStroke(q * 0.8 + vec2(t * 0.06, 50.0)));
        return (1.0 - smoothstep(pen * press, pen * press + w * 1.1 + 1e-4, d)) * smoothstep(0.02, 0.2, press);
      }
      void main() {`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec2 at = waterAt;
        // across the view a foot is far smaller than along it: what is thin goes by the worse of the two, what is broad by both
        vec2 px = vec2(length(dFdx(at)), length(dFdy(at)));
        float worst = max(px.x, px.y), both = sqrt(px.x * px.y);
        // it never goes at the same pace for long
        float t = waterTime + 1.4 * sin(waterTime * 0.31) + 0.9 * sin(waterTime * 0.47 + 1.3);

        float ring = 0.0;
        for (int i = 0; i < ${RINGS}; i++) {
          vec4 r = waterRings[i];
          float age = waterTime - r.z;
          if (age > ${LASTS}.0) continue;
          vec2 to = at - r.xy;
          float far = length(to) + 1e-3;
          float size = mix(1.0, 5.0, clamp(r.w - 1.0, 0.0, 1.0));
          float left = (1.0 - age / ${LASTS}.0) * min(r.w, 1.0);
          // quick at first, and slower as it gets wider
          float edge = size * 5.2 * pow(age, 0.72);
          float off = (far - edge) / size;
          at += to / far * exp(-off * off * 0.5) * left * size * 0.9;
          float wide = (0.16 + 0.1 * age) * left;
          float soft = worst / size * 0.8;
          ring = max(ring, (1.0 - smoothstep(wide, wide + soft + 0.02, abs(off))) * left);
          ring = max(ring, (1.0 - smoothstep(wide * 0.6, wide * 0.6 + soft + 0.02, abs(off + 1.5))) * left * 0.7 * step(1.5, edge / size));
        }

        // everything lies in the swell, which pushes it to and fro
        vec2 swell = vec2(brushStroke(at / 46.0 + t * 0.06), brushStroke(at / 46.0 + 9.0 - t * 0.05)) - 0.5;
        vec2 q = at + swell * 22.0;

        // far out only the widest patches are left, and near by the narrow ones
        vec2 wide = q * vec2(0.45, 1.0);
        float deep = brushStroke(wide / 420.0 + vec2(t * 0.012, -t * 0.008)) * 0.65 + brushStroke(wide / 170.0 - vec2(t * 0.02, t * 0.011)) * 0.35;
        float near = brushStroke(wide / 44.0 + vec2(-t * 0.05, t * 0.035)) * 0.6 + brushStroke(wide / 19.0 + vec2(t * 0.06, t * 0.05)) * 0.4;
        float tone = mix(0.5, deep, kept(170.0, both)) + (near - 0.5) * 0.55 * kept(44.0, both);
        vec3 plain = diffuseColor.rgb;
        vec3 water = mix(plain, plain * vec3(0.72, 0.86, 0.93), over(0.56, tone));
        water = mix(water, mix(plain, vec3(0.38, 0.8, 0.86), 0.34), over(0.57, 1.0 - tone));

        // gusts, and the light on what they stir up
        float gust = brushStroke(q / 210.0 + vec2(-t * 0.045, t * 0.03)) * 0.7 + brushStroke(q / 60.0 - vec2(t * 0.07, 0.0)) * 0.3;
        float lit = strokes(q, 90.0, t, 0.016) * kept(60.0, worst) * smoothstep(0.5, 0.58, gust) * 0.7;
        lit = max(lit, strokes(q + 40.0, 26.0, t * 1.4, 0.03) * kept(15.0, worst) * smoothstep(0.44, 0.52, gust));
        lit = max(lit, strokes(q + 90.0, 8.0, t * 1.9, 0.04) * kept(4.0, worst) * smoothstep(0.38, 0.5, gust) * 0.7);

        if (waterRain > 0.01) {
          for (int k = 0; k < 2; k++) {
            vec2 cells = waterAt / 3.4 + float(k) * 7.3, cell = floor(cells);
            float beat = waterTime * 1.1 + brushGrain(cell + 3.0) * 9.0, one = brushGrain(cell + floor(beat) * 1.7);
            vec2 mid = 0.3 + 0.4 * vec2(brushGrain(cell + floor(beat) + 11.0), brushGrain(cell - floor(beat) + 23.0));
            float age = fract(beat), d = abs(length(fract(cells) - mid) - age * 0.28);
            lit = max(lit, step(one, waterRain * 0.7) * (1.0 - smoothstep(0.02, 0.03 + worst / 3.4, d)) * (1.0 - age) * kept(3.4, worst));
          }
        }
        water = mix(water, vec3(0.78, 0.95, 0.98), max(lit * 0.62, ring * 0.9));
        diffuseColor.rgb = water;
      }`)
}
