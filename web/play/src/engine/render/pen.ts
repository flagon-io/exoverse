/**
 * The last pass over every picture, which is what makes it a cartoon: flat paint, and black ink around it. The ink comes from two places.
 * Creases are drawn as hairlines that only leave a mark in the picture's alpha, and here they swell into strokes; whatever stands in
 * front of something else gets a bolder one, by how far away things are. A stroke is made from everything around a pixel, never from
 * one spot next to it: that way it glides over the screen when someone walks, instead of hopping from pixel to pixel.
 *
 * And it prints the shade as old comic books did, in dots. They lie on the things themselves and not on the screen, so they stay where
 * they are when someone walks past; how large they are goes by how far away they are, in steps that melt into each other.
 */
import * as T from 'three'
import { programsOf } from './programs'
import type { Arrival } from '@/game/portal'
import { ask, rush } from './warm'
import { wishes } from '@/engine/base/wishes'
import { GHOSTS } from './fade'
import { quality } from './quality'
import { seenBy } from './specks'

const VERTEX = 'varying vec2 page; void main() { page = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'
/** How far away what is in the picture is, and where. */
const DEEP = /* glsl */ `uniform highp sampler2D depth;
  uniform vec2 size;
  uniform vec2 lens; // the tangent of half the view, across and up
  uniform vec2 range; // near and far
  uniform float flip; // 1 where the depth runs from the far end to the near one
  float away(vec2 at) {
    float d = texture2D(depth, at).x;
    return flip > 0.5 ? range.x * range.y / (range.x + d * (range.y - range.x)) : range.x * range.y / (range.y - d * (range.y - range.x));
  }
  // how many feet a stroke that is three pixels wide covers: over a city it would be as wide as a car, and small houses would be nothing but ink
  float broad(float far) { return smoothstep(1.2, 9.0, far * 6.0 * lens.y / size.y); }
  vec3 place(vec2 at) { float z = away(at); return vec3((at * 2.0 - 1.0) * lens * z, -z); }`
/**
 * Which way the surface at each dot faces, written down once. The ink looks at that around every dot, up to fifteen times: worked out anew each time, it cost a
 * laptop's graphics more than all the paint on the houses.
 */
const WAYS = /* glsl */ `
  precision highp float;
  varying vec2 page;
  ${DEEP}
  // the side of a pixel on which the surface goes on: depth runs straight across a flat face, so it is the side that points here
  float off(vec2 at, vec2 way, float here) { return abs(2.0 * texture2D(depth, at + way).x - texture2D(depth, at + way * 2.0).x - here); }
  // sure: whether there is a surface at all. At the tip of a leaf both sides of a pixel are something else, and any direction would be made up
  vec3 facing(vec2 at, vec3 p, out float sure) {
    vec2 x = vec2(1.0 / size.x, 0.0), y = vec2(0.0, 1.0 / size.y);
    float here = texture2D(depth, at).x;
    float r = off(at, x, here), l = off(at, -x, here), u = off(at, y, here), d = off(at, -y, here);
    vec3 a = r < l ? place(at + x) - p : p - place(at - x);
    vec3 b = u < d ? place(at + y) - p : p - place(at - y);
    sure = 1.0 - smoothstep(0.002, 0.006, max(min(r, l), min(u, d)) / max(abs(flip > 0.5 ? here : 1.0 - here), 1.0e-7));
    return normalize(cross(a, b));
  }
  void main() { float sure; vec3 way = facing(page, place(page), sure); gl_FragColor = vec4(way, sure); }`
/** How many dots across a square of SPOTS is. */
const SQUARE = 8
/**
 * In which squares of the picture there may be ink at all. Most of a picture is a wall, a street or the sky, where nothing bends for a long way. How steeply
 * depth runs there stays the same from dot to dot, whichever way a flat face is turned, so that is all it has to look at, and the next pass skips the rest.
 * The limits are well below what LINES takes for an edge: where it is in doubt there is a square too many, and never a stroke too few.
 */
const SPOTS = /* glsl */ `
  precision highp float;
  uniform highp sampler2D depth;
  uniform vec2 size, lens, range;
  uniform float flip, reach;
  float steep(ivec2 at) { // one over how far away it is, but for a factor
    float d = texelFetch(depth, clamp(at, ivec2(0), ivec2(size) - 1), 0).x * (range.y - range.x);
    return flip > 0.5 ? range.x + d : range.y - d;
  }
  float bend(float a, float b, float c) {
    float most = max(a, max(b, c));
    float fine = clamp(size.y / 950.0, 0.8, 2.0);
    // an inside corner gets its line from how the faces are turned, but only close by
    float least = min(0.0015, 0.0017 / (fine * fine));
    if (range.x * range.y < most * reach * 0.8) least = min(least, 0.25 * lens.y / size.y);
    return step(least, abs(a + c - 2.0 * b) / most);
  }
  void main() {
    ivec2 from = ivec2(gl_FragCoord.xy) * ${SQUARE};
    float any = 0.0;
    for (int i = 0; i < ${SQUARE}; i++) {
      float a = steep(from + ivec2(-1, i)), b = steep(from + ivec2(0, i));
      float d = steep(from + ivec2(i, -1)), e = steep(from + ivec2(i, 0));
      for (int j = 1; j <= ${SQUARE}; j++) {
        float c = steep(from + ivec2(j, i)), f = steep(from + ivec2(i, j));
        any = max(any, max(bend(a, b, c), bend(d, e, f)));
        a = b; b = c; d = e; e = f;
      }
    }
    gl_FragColor = vec4(any);
  }`
/** What both passes begin with: the hand that draws, which is never quite the same twice. */
const HAND = /* glsl */ `
  uniform float boil; // which drawing of the few that take turns, or none when it is less than 0
  float grain(vec2 p) { p = fract(p * vec2(0.1031, 0.1030) + boil * 0.317); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  vec2 wander(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = mix(mix(grain(i), grain(i + vec2(1, 0)), f.x), mix(grain(i + vec2(0, 1)), grain(i + vec2(1, 1)), f.x), f.y);
    float b = mix(mix(grain(i + 71.0), grain(i + vec2(72, 71)), f.x), mix(grain(i + vec2(71, 72)), grain(i + 72.0), f.x), f.y);
    return vec2(a, b) - 0.5;
  }
  vec2 hand() {
    if (boil < 0.0) return page;
    return page + (wander(gl_FragCoord.xy / 46.0) * 2.6 + wander(gl_FragCoord.xy / 13.0) * 0.9) * size.y / 950.0 / size;
  }`
/** Where things end and where they bend: how dark the ink is there. A pass of its own, as graphics in a laptop take a program that knows this and the printing at once at half the speed. */
const LINES = /* glsl */ `
  precision highp float;
  uniform sampler2D ways;
  uniform sampler2D spots; // see SPOTS
  uniform sampler2D picture;
  uniform float ghosts; // whether something is only half there: fade.ts
  uniform float reach; // feet at which it starts to fade
  uniform mat4 stand; // from the eyes to the world
  varying vec2 page;
  ${DEEP}
  ${HAND}
  // which way it faces there, and how sure that is: see WAYS
  vec3 facing(vec2 at, out float sure) { vec4 v = texture2D(ways, at); sure = v.a; return v.xyz; }
  vec3 facing(vec2 at) { return texture2D(ways, at).xyz; }
  void main() {
    vec2 px = 1.0 / size;
    float fine = clamp(size.y / 950.0, 0.8, 2.0);
    // at the rim of the picture there is nothing beyond to compare with
    vec2 spot = clamp(hand(), px * 6.0 * fine, 1.0 - px * 6.0 * fine);
    // four looks halfway between squares take in all that are closer than one of them is wide
    vec2 tile = vec2(textureSize(spots, 0)) * ${SQUARE}.0;
    vec2 lies = spot * size, by_ = vec2(${SQUARE}.0 * 0.5), to = vec2(by_.x, -by_.y);
    if (texture2D(spots, (lies + by_) / tile).r + texture2D(spots, (lies - by_) / tile).r + texture2D(spots, (lies + to) / tile).r + texture2D(spots, (lies - to) / tile).r <= 0.0) { gl_FragColor = vec4(0.0); return; }
    float raw = texture2D(depth, spot).x;
    bool sky = flip > 0.5 ? raw <= 0.0 : raw > 0.99999;
    float far = sky ? 1.0e6 : away(spot);
    float thick = mix(2.5, 1.35, smoothstep(5.0, 130.0, far)) * fine * (1.0 - 0.35 * broad(far));
    float bold = 0.0;
    vec3 n = vec3(0.0, 0.0, 1.0);
    vec2 by = spot;
    if (sky) {
      float close = 1.0e6;
      for (int i = 0; i < 16; i++) {
        float a = float(i) * 0.3926991;
        vec2 at = spot + vec2(cos(a), sin(a)) * (i % 2 == 0 ? 1.0 : 0.55) * 2.6 * fine * px;
        float there = away(at);
        if (there < close) { close = there; by = at; }
        // more sky next to it is no edge, however far off the sky is
        bold += there > range.y * 0.98 ? 0.0 : 1.0 - smoothstep(reach * 2.0, reach * 14.0, there);
      }
      bold = smoothstep(0.02, 0.32, bold / 16.0);
    } else {
      vec3 p = place(spot);
      float sure;
      n = facing(spot, sure);
      vec3 lies = n;
      // then only what is clearly nearer counts, seen from here
      n = normalize(mix(-normalize(p), n, sure));
      float close = far;
      for (int i = 0; i < 16; i++) {
        float a = float(i) * 0.3926991;
        vec2 at = spot + vec2(cos(a), sin(a)) * (i % 2 == 0 ? 1.0 : 0.55) * thick * px;
        float there = away(at);
        if (there < close) { close = there; by = at; }
        // what lies in front draws its line over what is behind it, but a floor seen flat is no edge
        bold += smoothstep(0.35, 0.9, abs(dot(place(at) - p, n))) * smoothstep(0.2, 0.5, far - there) * smoothstep(0.02, 0.06, (far - there) / there);
      }
      bold = smoothstep(0.02, 0.32, bold / 16.0);
      // two faces in one plane with a hair between them are one surface
      if (bold > 0.0) for (int i = 0; i < 2; i++) {
        vec2 o = i == 0 ? vec2(px.x, 0.0) : vec2(0.0, px.y);
        vec2 s = spot + o * 4.0, t = spot - o * 4.0;
        vec3 q = place(s), v = place(t);
        vec3 m = facing(s);
        if (dot(m, facing(t)) > 0.985 && abs(dot(q - v, m)) < 0.02 + 0.0015 * far && dot(p - q, m) < -0.05) bold = 0.0;
      }
      // seen at a slant, a row of the picture is many feet of a lawn, and a swell in it of a foot hides some of what is behind: ground against ground only is an edge when it is a hill with a long way behind it
      if (bold > 0.0 && far > 12.0) {
        vec3 q = place(by);
        vec3 m = facing(by);
        float flatly = smoothstep(0.94, 0.97, dot(m, lies)) * smoothstep(0.7, 0.82, (mat3(stand) * lies).y);
        float slant = min(abs(dot(m, normalize(q))), abs(dot(lies, normalize(p))));
        // nor is a leaf or a step in it, no taller than a stroke of the pen, with ground above it and below it
        for (int i = 1; i < 3; i++) {
          vec2 o = vec2(0.0, px.y * 3.0 * float(i) * fine);
          vec3 foot = place(spot - o);
          vec3 above = facing(spot + o), below = facing(spot - o);
          flatly = max(flatly, smoothstep(0.7, 0.82, min((mat3(stand) * above).y, (mat3(stand) * below).y)));
          slant = min(slant, abs(dot(below, normalize(foot))));
        }
        flatly *= (1.0 - smoothstep(0.16, 0.3, slant)) * smoothstep(12.0, 25.0, far);
        bold *= 1.0 - flatly * (1.0 - smoothstep(2.0, 6.0, (far - close) / close));
      }
      bold *= (1.0 - smoothstep(reach * 2.0, reach * 10.0, far)) * (1.0 - 0.45 * broad(far));
      // where a wall meets the floor nobody drew a line, so close by it comes from the bend
      float soon = 1.0 - smoothstep(reach * 0.35, reach * 0.8, far);
      if (soon > 0.0) {
        float bend = 0.0;
        for (int i = 0; i < 4; i++) {
          vec2 o = (i < 2 ? vec2(px.x, 0.0) : vec2(0.0, px.y)) * (i % 2 == 0 ? 1.0 : 1.9) * fine;
          vec3 q = place(spot + o), v = place(spot - o);
          float one, two;
          vec3 a = facing(spot + o, one), b = facing(spot - o, two);
          float gap = max(abs(dot(q - p, n)), abs(dot(v - p, n)));
          // only inside corners: what bulges is either round or has its edges drawn
          bend += step(0.0, dot(q + v - p * 2.0, n)) * smoothstep(0.12, 0.4, 1.0 - dot(a, b)) * (1.0 - smoothstep(0.02, 0.06, gap / far)) * sure * one * two;
        }
        bold = max(bold, smoothstep(0.1, 0.6, bend / 2.0) * soon * 0.9);
      }
    }
    // the line is as faint as whatever is in front
    if (ghosts > 0.0 && bold > 0.0) bold *= 1.0 - clamp(texture2D(picture, by).a - 1.0, 0.0, 1.0);
    gl_FragColor = vec4(bold);
  }`
const FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D picture;
  uniform sampler2D ways;
  uniform sampler2D lines;
  uniform float reach; // feet at which it starts to fade
  uniform vec3 ink;
  uniform vec3 gain; // eyes get used to the dark of a room
  uniform float rush; // how fast it goes, in strokes along the edges
  uniform float dots; // how much of a comic book it is, from 0 to 1
  uniform float air; // whether there is a sky to print
  uniform mat4 stand; // from the eyes to the world
  varying vec2 page;
  ${DEEP}
  ${HAND}
  // which way it faces there, and how sure that is: see WAYS
  vec3 facing(vec2 at, out float sure) { vec4 v = texture2D(ways, at); sure = v.a; return v.xyz; }
  vec3 facing(vec2 at) { return texture2D(ways, at).xyz; }
  // one sheet of dots, turned as a printer turns it; wide: how many pixels from one to the next
  float sheet(vec2 q, float big, float wide) {
    q = mat2(0.7071, 0.7071, -0.7071, 0.7071) * q;
    float soft = 0.9 / wide;
    return 1.0 - smoothstep(big - soft, big + soft, length(fract(q) - 0.5));
  }
  float mark(vec2 at) { return clamp(1.0 - texture2D(picture, at).a, 0.0, 1.0); }
  void main() {
    vec2 spot = hand();
    vec3 color = texture2D(picture, spot).rgb;
    vec2 px = 1.0 / size;
    float fine = clamp(size.y / 950.0, 0.8, 2.0);
    spot = clamp(spot, px * 6.0 * fine, 1.0 - px * 6.0 * fine);
    float raw = texture2D(depth, spot).x;
    bool sky = flip > 0.5 ? raw <= 0.0 : raw > 0.99999;
    float far = sky ? 1.0e6 : away(spot);

    // ---------- creases ----------
    // a bell curve over what the hairlines left: the same wherever between two pixels a line runs
    vec2 r = px * 1.2 * fine;
    float left = mark(spot) * 0.140625
      + (mark(spot + vec2(r.x, 0.0)) + mark(spot - vec2(r.x, 0.0)) + mark(spot + vec2(0.0, r.y)) + mark(spot - vec2(0.0, r.y))) * 0.1171875
      + (mark(spot + r) + mark(spot - r) + mark(spot + vec2(r.x, -r.y)) + mark(spot + vec2(-r.x, r.y))) * 0.09765625;
    // a broad pen close by, a finer one further off
    float gone = smoothstep(6.0, 130.0, sky ? 130.0 : far);
    float wide = broad(sky ? reach : far);
    float low = mix(0.045, 0.1, gone) + 0.1 * wide;
    float line = smoothstep(low, low + 0.13, left) * (1.0 - 0.75 * smoothstep(reach * 1.2, reach * 9.0, sky ? reach : far)) * (1.0 - 0.55 * wide);

    if (dots > 0.0) {
      vec3 look = vec3((spot * 2.0 - 1.0) * lens, -1.0);
      float l = dot(max(color * gain, 0.0), vec3(0.2126, 0.7152, 0.0722));
      if (sky) {
        // lighter towards the horizon, dot by dot
        vec3 way = normalize(mat3(stand) * look);
        float up = asin(clamp(way.y, -1.0, 1.0));
        float big = 0.52 * (1.0 - smoothstep(0.02, 0.6, up)) * step(0.0, up);
        float cell = 0.011 * fine;
        float wide = cell * size.y / (2.0 * lens.y);
        if (air > 0.0 && big > 0.03) color = mix(color, color * 1.1 + 0.035 * l, dots * air * sheet(vec2(atan(way.x, way.z), up) / cell, big, wide));
      } else {
        float sure;
        vec3 at = place(spot);
        vec3 n = facing(spot, sure);
        // where nobody can tell, it looks this way
        n = normalize(mix(-normalize(at), n, sure));
        vec3 w = (stand * vec4(at, 1.0)).xyz;
        vec3 m = abs(mat3(stand) * n);
        vec2 q = m.y > max(m.x, m.z) ? w.xz : m.x > m.z ? w.zy : w.xy;
        float cell = 8.5 * fine * far * 2.0 * lens.y / size.y;
        float step_ = log2(cell), part = fract(step_), low = exp2(floor(step_));
        // none in the full light, and on dark paint they would only be dirt
        float big = 0.42 * smoothstep(0.36, 0.1, l) * smoothstep(0.075, 0.17, l);
        float flatly = smoothstep(0.2, 0.6, abs(dot(n, normalize(look))));
        float wide = 8.5 * fine;
        float ink_ = mix(sheet(q / low, big, wide * low / cell), sheet(q / (low * 2.0), big, wide * 2.0 * low / cell), smoothstep(0.25, 0.75, part));
        color *= 1.0 - dots * 0.2 * ink_ * flatly * smoothstep(0.06, 0.16, big) * (1.0 - smoothstep(reach * 4.0, reach * 14.0, far));
      }
    }
    color = mix(color, color * 0.05 + ink * 0.35, min(0.97, max(line, texture2D(lines, page).r)));

    // ---------- the finish: flat and friendly, warm where it is light and cool where it is not ----------
    {
      vec3 c = max(color * gain, 0.0);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c *= mix(vec3(0.95, 0.97, 1.1), vec3(1.02, 1.0, 0.96), smoothstep(0.03, 0.6, l));
      // bright colors run into each other gently instead of all at once into white
      // all of a color at once, so that it stays that color
      float most = max(c.r, max(c.g, c.b));
      if (most > 0.7) {
        float held = 0.7 + 0.3 * (1.0 - exp(-(most - 0.7) / 0.42));
        c = mix(c * held / most, vec3(held), smoothstep(1.4, 5.0, most) * 0.8);
      }
      color = max(c, 0.0);
    }
    if (rush > 0.0) {
      vec2 c = (page - vec2(0.5, 0.52)) * vec2(size.x / size.y, 1.0);
      float ray = (atan(c.y, c.x) + 3.14159265) * 34.0;
      float id = floor(ray), one = grain(vec2(id, 3.0)), two = grain(vec2(id, 9.0));
      float from = 0.42 + one * 0.34 + (1.0 - rush) * 0.32;
      float r = length(c);
      float thin = 0.34 * smoothstep(from, from + 0.4, r) * step(0.52, two);
      float line = step(abs(fract(ray) - 0.5), thin * 0.5) * step(from, r);
      color = mix(color, one > 0.5 ? ink : vec3(1.0), line * 0.75);
    }
    // as a screen has it, since the next pass looks at how bright things seem
    color = mix(color * 12.92, 1.055 * pow(max(color, 0.0031308), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, color));
    gl_FragColor = vec4(color, dot(color, vec3(0.299, 0.587, 0.114)));
  }`
/** Takes the stairs out of slanted edges: along an edge, a pixel takes on some of what is on the other side of it. */
const SMOOTH = /* glsl */ `
  precision highp float;
  uniform sampler2D picture;
  uniform vec2 size;
  varying vec2 page;
  void main() {
    vec2 px = 1.0 / size;
    vec4 m = texture2D(picture, page);
    float nw = texture2D(picture, page + vec2(-1.0, 1.0) * px).a, ne = texture2D(picture, page + px).a;
    float sw = texture2D(picture, page - px).a, se = texture2D(picture, page + vec2(1.0, -1.0) * px).a;
    float low = min(m.a, min(min(nw, ne), min(sw, se))), high = max(m.a, max(max(nw, ne), max(sw, se)));
    if (high - low < max(0.03, high * 0.08)) { gl_FragColor = vec4(m.rgb, 1.0); return; }
    vec2 way = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se)) * vec2(1.0, -1.0);
    float ease = max((nw + ne + sw + se) * 0.03125, 0.0078);
    way = clamp(way / (min(abs(way.x), abs(way.y)) + ease), -8.0, 8.0) * px;
    vec3 a = 0.5 * (texture2D(picture, page - way / 6.0).rgb + texture2D(picture, page + way / 6.0).rgb);
    vec3 b = a * 0.5 + 0.25 * (texture2D(picture, page - way * 0.5).rgb + texture2D(picture, page + way * 0.5).rgb);
    float l = dot(b, vec3(0.299, 0.587, 0.114));
    gl_FragColor = vec4(l < low || l > high ? a : b, 1.0);
  }`

const INK = ['#1d1526', '#0b0a1e'].map((c) => new T.Color(c))
/** For how long the last picture of one place stays when the first of another isn't whole yet, in milliseconds. */
const STAYS = 4000
/** whole: for a small window, in which nothing is ever seen by halves. It stays as it was until all of a picture is there. */
export function startPen(renderer: T.WebGLRenderer, { whole = false } = {}) {
  const programs = programsOf(renderer)
  /** Whole pictures since one got here, and when that was. */
  let [good, since] = [0, performance.now()]
  // or it would be black until then
  if (whole) renderer.domElement.style.opacity = '0'
  const target = new T.WebGLRenderTarget(4, 4, { samples: 4, type: T.HalfFloatType, /** For holes in the floor, see using.ts. Nobody asks for it once all is drawn, and on many cards it would go to the plain picture by way of the processor: 30 ms of it in a large window. */ stencilBuffer: true, resolveStencilBuffer: false, depthTexture: new T.DepthTexture(4, 4, T.FloatType, undefined, undefined, undefined, undefined, undefined, undefined, T.DepthStencilFormat) })
  const inked = new T.WebGLRenderTarget(4, 4, { depthBuffer: false })
  const ways = new T.WebGLRenderTarget(4, 4, { depthBuffer: false, type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter })
  const material = new T.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { picture: { value: target.texture }, ways: { value: ways.texture }, depth: { value: target.depthTexture }, size: { value: new T.Vector2() }, lens: { value: new T.Vector2() }, range: { value: new T.Vector2() }, reach: { value: 60 }, ink: { value: new T.Color() }, flip: { value: 0 }, gain: { value: new T.Vector3(1, 1, 1) }, boil: { value: -1 }, rush: { value: 0 }, dots: { value: 1 }, air: { value: 0 }, stand: { value: new T.Matrix4() } },
    depthTest: false,
    depthWrite: false,
    blending: T.NoBlending,
  })
  const edges = new T.WebGLRenderTarget(4, 4, { depthBuffer: false, format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter })
  const bent = new T.WebGLRenderTarget(1, 1, { depthBuffer: false, format: T.RedFormat })
  const { depth, size: dots, lens, range, flip, boil, reach: fades, stand } = material.uniforms
  material.uniforms.lines = { value: edges.texture }
  const lines = new T.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: LINES, uniforms: { spots: { value: bent.texture }, ways: { value: ways.texture }, picture: { value: target.texture }, ghosts: GHOSTS, depth, size: dots, lens, range, flip, boil, reach: fades, stand }, depthTest: false, depthWrite: false, blending: T.NoBlending })
  const spots = new T.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: SPOTS, uniforms: { depth, size: dots, lens, range, flip, reach: fades }, depthTest: false, depthWrite: false, blending: T.NoBlending })
  const faces = new T.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: WAYS, uniforms: { depth, size: dots, lens, range, flip }, depthTest: false, depthWrite: false, blending: T.NoBlending })
  const smooth = new T.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: SMOOTH, uniforms: { picture: { value: inked.texture }, size: { value: new T.Vector2() } }, depthTest: false, depthWrite: false, blending: T.NoBlending })
  const page = new T.Mesh(new T.PlaneGeometry(2, 2), material as T.ShaderMaterial)
  page.frustumCulled = false
  const scene = new T.Scene().add(page)
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const size = new T.Vector2()
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  return {
    /** Prepares a scene to be drawn, on the side. */
    async ready(world: T.Scene, camera: T.PerspectiveCamera) {
      rush(ask(renderer, world, camera))
      while (programs.waiting()) await new Promise((r) => setTimeout(r, 30))
    },
    /** How many shaders aren't ready yet. What they draw isn't there until then. */
    waiting: () => programs.waiting(),
    /** Another place begins: what is on the screen stays there until the first picture of it is whole. */
    anew() { good = 0; since = performance.now(); programs.anew() },
    /** What a curtain waits for that has only pictures to wait for. */
    arrival: (say: string): Arrival => (good > 1 && !programs.waiting() ? { share: 1, say, safe: true } : { share: 0.8, say, safe: false }),
    /** Says whether all of it was there. air: 1 under a sky that can be printed. dark: from 0 by day to 1. reach: how far things are, in feet, where the ink starts to fade. */
    draw(world: T.Scene, camera: T.PerspectiveCamera, dark: number, reach: number, rush = 0, inside = 0, air = 0) {
      renderer.getDrawingBufferSize(size)
      if (target.samples !== quality.samples) { target.samples = quality.samples; target.dispose() }
      if (target.width !== size.x || target.height !== size.y) for (const t of [target, ways, edges, inked]) t.setSize(size.x, size.y)
      if (bent.width !== Math.ceil(size.x / SQUARE) || bent.height !== Math.ceil(size.y / SQUARE)) bent.setSize(Math.ceil(size.x / SQUARE), Math.ceil(size.y / SQUARE))
      const u = material.uniforms
      u.size.value.copy(size)
      smooth.uniforms.size.value.copy(size)
      u.flip.value = +renderer.capabilities.reversedDepthBuffer
      u.lens.value.set(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect, Math.tan((camera.fov * Math.PI) / 360))
      u.range.value.set(camera.near, camera.far)
      u.reach.value = reach
      u.boil.value = wishes().boil && !still.matches ? Math.floor(performance.now() / 150) % 4 : -1
      u.dots.value = +wishes().dots
      u.air.value = air
      u.stand.value.copy(camera.matrixWorld)
      u.rush.value = still.matches ? 0 : rush
      u.ink.value.copy(INK[0]).lerp(INK[1], dark)
      u.gain.value.set(1 + 0.16 * inside, 1 + 0.1 * inside, 1)
      const all = programs.draw(() => {
        renderer.setRenderTarget(target)
        seenBy(camera, size.y, () => renderer.render(world, camera))
        page.material = faces
        renderer.setRenderTarget(ways)
        renderer.render(scene, flat)
        page.material = spots
        renderer.setRenderTarget(bent)
        renderer.render(scene, flat)
        page.material = lines
        renderer.setRenderTarget(edges)
        renderer.render(scene, flat)
        page.material = material
        renderer.setRenderTarget(inked)
        renderer.render(scene, flat)
        page.material = smooth
        renderer.setRenderTarget(null)
        if (programs.lacks() && (whole || (!good && performance.now() - since < STAYS))) return void renderer.compile(scene, flat)
        renderer.render(scene, flat)
      })
      if (all && !good++ && whole) renderer.domElement.style.opacity = ''
      return all
    },
    dispose() {
      target.depthTexture?.dispose()
      target.dispose()
      inked.dispose()
      ways.dispose()
      bent.dispose()
      spots.dispose()
      edges.dispose()
      material.dispose()
      faces.dispose()
      lines.dispose()
      smooth.dispose()
      page.geometry.dispose()
    },
  }
}
export type Pen = ReturnType<typeof startPen>
