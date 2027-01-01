/**
 * What the ground is made of when one looks down at it: turf in tufts and clumps, sand with ripples, dust with small pits, a crust with cracks in it.
 * Drawn by the graphics card from where a spot lies, in feet, like the finishes of walls (finishes.ts), and in the color that the ground has there. Every mark goes before it gets finer
 * than the screen, and larger ones take over: so there is something to see up close and from a hill, and nothing shimmers.
 */
import * as T from 'three'

export const SOILS = { turf: 1, sand: 2, dust: 3, crust: 4 } as const
export type SoilKind = keyof typeof SOILS

/**
 * Where a spot is in a pattern: the numbers have to stay small and above zero. Far out it folds back on itself. It never starts over, as mod() by itself would: that is a seam, and it runs right through
 * zero, which is where one lands, and where one lives.
 */
export const folded = (at: string, wide: number) => `(${wide.toFixed(1)} - abs(mod(${at} + ${(wide / 2).toFixed(1)}, ${(wide * 2).toFixed(1)}) - ${wide.toFixed(1)}))`

/** `vec3 soiled(vec3 color, vec2 spot, float finest)`: finest is how much of the ground one pixel is, in feet. */
export const soilGlsl = (kind: SoilKind) => /* glsl */ `
  float sHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float sWash(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(sHash(i), sHash(i + vec2(1, 0)), f.x), mix(sHash(i + vec2(0, 1)), sHash(i + vec2(1, 1)), f.x), f.y);
  }
  // how much of something that large is still to be seen
  float sSeen(float large, float finest) { return 1.0 - smoothstep(0.12, 0.4, finest / large); }
  float sLine(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)); }
  // a few small stones, lit from one side
  vec3 sStones(vec3 c, vec2 p, float finest, float wide, float often) {
    float seen = sSeen(wide * 0.3, finest);
    if (seen <= 0.0) return c;
    vec2 q = p / wide, i = floor(q);
    float id = sHash(i + 41.0);
    if (id > often) return c;
    vec2 o = q - i - 0.5 - 0.44 * (vec2(sHash(i + 3.0), sHash(i + 9.0)) - 0.5);
    float r = 0.09 + 0.14 * sHash(i + 17.0), e = finest / wide;
    o.x *= 0.7 + 0.5 * sHash(i + 23.0);
    c *= 1.0 - 0.42 * seen * smoothstep(r + e, r - e, length(o - vec2(-0.05, 0.05)));
    return c * (1.0 + 0.24 * seen * smoothstep(r * 0.86 + e, r * 0.86 - e, length(o)) * (1.0 + 0.9 * step(0.35, r * 6.0 - length(o))));
  }
  vec3 soiled(vec3 c, vec2 p, float finest) {
  ${{
    turf: `
    // patches as if somebody had dabbed them on, each with an edge
    float broad = sWash(p / 27.0) * 0.6 + sWash(p / 8.5) * 0.4, soft = 0.012 + finest / 24.0;
    c *= 1.0 + vec3(0.13, 0.1, 0.02) * smoothstep(0.57 - soft, 0.57 + soft, broad) - vec3(0.17, 0.12, 0.08) * smoothstep(0.42 + soft, 0.42 - soft, broad);
    float dab = sWash(p / 2.6) * 0.65 + sWash(p / 1.1 + 7.0) * 0.35, clump = sSeen(2.6, finest), e = 0.02 + finest * 0.35;
    c *= 1.0 - vec3(0.2, 0.14, 0.12) * clump * smoothstep(0.38 + e, 0.38 - e, dab) + vec3(-0.12, -0.1, 0.0) * clump * smoothstep(0.64 - e, 0.64 + e, dab);
    // tufts: three blades that part, a dark one and two in the light
    float tuft = sSeen(0.34, finest);
    if (tuft > 0.0) for (int k = 0; k < 2; k++) {
      vec2 q = p / (k == 0 ? 1.7 : 2.9) + float(k) * 13.7, i = floor(q);
      if (sHash(i + 5.0) > 0.62) continue;
      vec2 o = q - i - 0.5 - 0.36 * (vec2(sHash(i + 11.0), sHash(i + 19.0)) - 0.5);
      float a = (sHash(i + 29.0) - 0.5) * 1.3, w = 0.022, f = finest / 1.7;
      o = mat2(cos(a), -sin(a), sin(a), cos(a)) * o;
      float dark = min(sLine(o, vec2(0.0, 0.12), vec2(-0.15, -0.14)), sLine(o, vec2(0.0, 0.12), vec2(0.13, -0.17)));
      float lit = sLine(o, vec2(0.02, 0.12), vec2(0.01, -0.2));
      c *= 1.0 - vec3(0.34, 0.24, 0.24) * tuft * smoothstep(w + f, w - f * 0.4, dark);
      c *= 1.0 + vec3(0.2, 0.18, 0.06) * tuft * smoothstep(w + f, w - f * 0.4, lit);
    }
    return c;`,
    sand: `
    float broad = sWash(p / 34.0) * 0.65 + sWash(p / 11.0) * 0.35, soft = 0.012 + finest / 30.0;
    c *= 1.0 + 0.06 * smoothstep(0.58 - soft, 0.58 + soft, broad) - vec3(0.06, 0.08, 0.09) * smoothstep(0.4 + soft, 0.4 - soft, broad);
    // ripples the wind has made, which run into each other and stop
    vec2 along = mat2(0.93, -0.37, 0.37, 0.93) * p;
    for (int k = 0; k < 2; k++) {
      float wide = k == 0 ? 2.1 : 13.0, seen = sSeen(wide * 0.45, finest);
      if (seen <= 0.0) continue;
      float a = along.y / wide + 1.5 * sWash(along / (wide * 5.0)) + 0.5 * sWash(along / (wide * 1.7) + 5.0);
      float t = fract(a), e = 0.03 + finest / wide;
      float here = smoothstep(0.42, 0.54, sWash(along / vec2(wide * 9.0, wide * 4.0) + float(k) * 9.0 + floor(a) * 0.37)) * seen;
      c *= 1.0 - vec3(0.13, 0.16, 0.17) * here * smoothstep(0.0, e, t) * smoothstep(0.24 + e, 0.24 - e, t);
      c *= 1.0 + 0.075 * here * smoothstep(0.24, 0.24 + e, t) * smoothstep(0.46 + e, 0.46 - e, t);
    }
    return sStones(c, p, finest, 4.6, 0.22);`,
    dust: `
    float broad = sWash(p / 31.0) * 0.6 + sWash(p / 9.0) * 0.4, soft = 0.012 + finest / 26.0;
    c *= 1.0 + 0.055 * smoothstep(0.58 - soft, 0.58 + soft, broad) - 0.075 * smoothstep(0.4 + soft, 0.4 - soft, broad);
    // pits of three sizes, dark on one side and with a bright rim on the other
    for (int k = 0; k < 3; k++) {
      float wide = k == 0 ? 2.3 : k == 1 ? 7.0 : 23.0, seen = sSeen(wide * 0.3, finest);
      if (seen <= 0.0) continue;
      vec2 q = p / wide + float(k) * 7.3, i = floor(q);
      if (sHash(i + 2.0) > 0.42) continue;
      vec2 o = q - i - 0.5 - 0.3 * (vec2(sHash(i + 31.0), sHash(i + 37.0)) - 0.5);
      float r = 0.11 + 0.19 * sHash(i + 43.0), e = finest / wide + 0.008, l = length(o);
      float inside = smoothstep(r + e, r - e, l);
      c *= 1.0 - 0.17 * seen * inside * smoothstep(r * 0.72 - e, r * 0.72 + e, length(o - vec2(-0.3, 0.24) * r));
      c *= 1.0 + 0.13 * seen * smoothstep(r * 1.22 + e, r * 1.22 - e, l) * (1.0 - inside) * smoothstep(-0.2, 0.4, dot(o / max(l, 0.001), vec2(-0.78, 0.62)));
    }
    return sStones(c, p, finest, 3.1, 0.3);`,
    crust: `
    float broad = sWash(p / 37.0) * 0.6 + sWash(p / 10.0) * 0.4, soft = 0.012 + finest / 30.0;
    c *= 1.0 + vec3(0.1, 0.06, 0.04) * smoothstep(0.58 - soft, 0.58 + soft, broad) - vec3(0.13, 0.12, 0.08) * smoothstep(0.4 + soft, 0.4 - soft, broad);
    // slabs, with a crack between any two. Large ones, and most of them have broken again
    for (int k = 0; k < 2; k++) {
      float wide = k == 0 ? 26.0 : 7.0, seen = sSeen(wide * 0.12, finest);
      if (seen <= 0.0) continue;
      vec2 q = (p + wide * 0.3 * (vec2(sWash(p / (wide * 0.32)), sWash(p / (wide * 0.32) + 9.0)) - 0.5)) / wide, i = floor(q), f = q - i;
      float one = 9.0, two = 9.0, id = 0.0;
      for (int u = -1; u <= 1; u++) for (int v = -1; v <= 1; v++) {
        vec2 n = vec2(float(u), float(v)), m = i + n;
        float d = length(n + 0.15 + 0.7 * vec2(sHash(m + 7.0), sHash(m + 21.0)) - f);
        if (d < one) { two = one; one = d; id = sHash(m + 33.0); } else two = min(two, d);
      }
      if (k == 1 && sWash(p / 41.0 + 3.0) < 0.42) break;
      float gap = (two - one) * wide * 0.5, w = k == 0 ? 0.34 : 0.13;
      c *= 1.0 + (id - 0.5) * 0.15 * seen;
      c *= 1.0 + vec3(0.2, 0.13, 0.1) * seen * smoothstep(w * 3.4 + finest, w * 3.4 - finest, gap) * step(0.5, id);
      c *= 1.0 - 0.58 * seen * smoothstep(w + finest, w - finest * 0.5, gap);
    }
    return sStones(c, p, finest, 3.7, 0.3);`,
  }[kind]}
  }`

type Box = [x0: number, z0: number, x1: number, z1: number]
/** Lays it on a mesh whose corners say where they are, in feet. hole: where there is no ground, between one box and a smaller one in it. */
export function soil(m: T.Material, kind: SoilKind, hole?: [Box, Box]) {
  const within = (b: Box) => `(soilAt.x > ${b[0].toFixed(1)} && soilAt.y > ${b[1].toFixed(1)} && soilAt.x < ${b[2].toFixed(1)} && soilAt.y < ${b[3].toFixed(1)})`
  const [before, key] = [m.onBeforeCompile.bind(m), m.customProgramCacheKey.bind(m)]
  m.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer)
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec2 soilAt;\nvoid main() {\nsoilAt = position.xz;')
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `varying vec2 soilAt;\n${soilGlsl(kind)}\nvoid main() {${hole ? `\nif (${within(hole[0])} && !${within(hole[1])}) discard;` : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec2 w = fwidth(soilAt); diffuseColor.rgb = soiled(diffuseColor.rgb, ${folded('soilAt', 8192)}, max(w.x, w.y)); }`)
  }
  m.customProgramCacheKey = () => `${key()} soil ${kind} ${hole?.join() ?? ''}`
  return m
}
