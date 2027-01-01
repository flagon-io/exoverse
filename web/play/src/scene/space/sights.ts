/**
 * The places that Webb made famous. They are clouds and not pictures: light is followed through them step by step, past dust that hides
 * what is behind it and gas that glows, so one can fly in, around and out the other side. What comes out is then laid on in flat tones with
 * ink around the thick parts, like everything else. From outside it is a view, held together by its own edge in a black sky; from within,
 * the glow of the whole is gone and there are only walls of dust, wisps and the dark between them. Stars are points: the spikes and the
 * bloom in the photographs come from the telescope. The photograph itself can be held up where the place is. The stars are real places
 * too (systems.ts), and dust dims each of them.
 */
import * as T from 'three'
import { AIMS, BEYOND } from '@/rules/space/beyond'
import type { V3 } from '@/rules/space/planets'
import { type Eye, HUB, isSight, layOf, lieOf, PAINTS, type SightId, SIGHTS, starsOf, TOWERS, WHIRLS } from '@/rules/space/sights'
import { NESTS } from '@/rules/space/systems'
import { still } from '@/scene/earth/land'
import { programsOf } from '@/engine/render/programs'

/** What each eye makes of it: how thick dust is, how much gas glows, and how bright stars are. */
const LOOKS: Record<Eye, [thick: number, glow: number, stars: number]> = { plain: [1.35, 0.75, 0.6], near: [0.8, 1, 1.1], mid: [1, 1.05, 0.42] }
/** From how many radii away it is only a view, and from where on one is in it. */
const [VIEW, WITHIN] = [1.7, 0.95]
/** At most this many pixels are followed through the cloud; the rest is filled in. */
const MOST = 720_000
const SHAPES = ['pillars', 'cliffs', 'ring', 'spiral', 'wheel', 'quintet']
const f = (n: number) => n.toFixed(4)
const v = (a: readonly number[]) => `vec${a.length}(${a.map(f).join(', ')})`

/** A block of noise that repeats without a seam. r: clouds, g: threads, b: fine grain, a: bubbles. */
const TILE = 96
const NOISE = /* glsl */ `
  precision highp float;
  uniform float slice; varying vec2 at;
  vec3 hash(vec3 p, float n) { p = mod(p, n); p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return -1.0 + 2.0 * fract(sin(p) * 43758.5453); }
  float smoothed(vec3 p, float n) {
    p *= n; vec3 i = floor(p), k = p - i, u = k * k * k * (k * (k * 6.0 - 15.0) + 10.0);
    #define C(a, b, c) dot(hash(i + vec3(a, b, c), n), k - vec3(a, b, c))
    return mix(mix(mix(C(0,0,0), C(1,0,0), u.x), mix(C(0,1,0), C(1,1,0), u.x), u.y), mix(mix(C(0,0,1), C(1,0,1), u.x), mix(C(0,1,1), C(1,1,1), u.x), u.y), u.z);
  }
  float cells(vec3 p, float n) {
    p *= n; vec3 i = floor(p), k = p - i; float d = 9.0;
    for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int c = -1; c <= 1; c++) { vec3 o = vec3(a, b, c); vec3 q = o + 0.5 + 0.45 * hash(i + o, n) - k; d = min(d, dot(q, q)); }
    return sqrt(d);
  }
  void main() {
    vec3 p = vec3(at, slice);
    float clouds = 0.0, threads = 0.0, fine = 0.0, w = 0.5;
    for (int o = 0; o < 4; o++) { float n = 4.0 * exp2(float(o)); float s = smoothed(p, n); clouds += s * w; threads += (1.0 - min(1.0, abs(smoothed(p + 0.37, n)) * 2.6)) * w; fine += smoothed(p + 0.71, n * 2.0) * w; w *= 0.5; }
    gl_FragColor = vec4(0.5 + clouds * 0.95, threads, 0.5 + fine * 0.95, clamp(cells(p, 5.0), 0.0, 1.0));
  }`

const GAS = /* glsl */ `
  uniform sampler3D tile; uniform vec3 paint[6]; uniform vec3 looks; uniform float inside;
  const vec3 SUN = ${v([0.55, 0.72, -0.42])};
  vec4 N(vec3 p) { return texture(tile, p); }
  #if SHAPE == 0
  float tower(vec3 p, vec3 a, vec3 b, float wide, float tip, float bend) {
    vec3 ab = b - a;
    float k = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
    vec3 c = a + ab * k; c.x += bend * sin(k * 5.0);
    return length(p - c) - mix(wide, tip, k) * (1.0 + 0.3 * smoothstep(0.84, 0.95, k) + 0.12 * sin(k * 21.0 + a.x * 9.0));
  }
  float edge(vec3 p) {
    vec3 q = p * vec3(1.0, 0.5, 1.0);
    float big = N(q * 0.33 + 0.1).r - 0.5, mid = N(q * 0.95).r - 0.5, small = N(q * 2.6 + 0.4).b - 0.5;
    float d = 9.0;
    ${TOWERS.map((t) => `d = min(d, tower(p, ${v(t.foot)}, ${v(t.top)}, ${f(t.wide)}, ${f(t.tip)}, ${f(t.bend)}));`).join('\n    ')}
    float ground = p.y + 1.0 + 0.34 * p.x + 0.1 * sin(p.x * 3.0 + 1.0) + 0.06 * sin(p.z * 5.0);
    ground = max(ground, length(p.xz) - 1.25);
    float h = clamp(0.5 + 0.5 * (ground - d) / 0.22, 0.0, 1.0);
    d = mix(ground, d, h) - 0.22 * h * (1.0 - h);
    return d + big * 0.34 + mid * 0.24 + small * 0.085;
  }
  #elif SHAPE == 1
  float edge(vec3 p) {
    float big = N(p * vec3(0.4, 0.25, 0.4)).r - 0.5, mid = N(p * vec3(1.0, 0.7, 1.0) + 0.3).r - 0.5, small = N(p * 2.7).b - 0.5;
    float top = 0.02 + 0.2 * sin(p.x * 3.1 + 0.7) + 0.13 * sin(p.x * 7.3 + p.z * 2.2) - 0.32 * p.z;
    // peaks where something hard stands in the wind
    top += 0.3 * pow(max(0.0, N(vec3(p.x * 0.62, 0.3, p.z * 0.5)).r - 0.42) * 2.0, 1.6);
    return (p.y - top) * 0.72 + big * 0.46 + mid * 0.32 + small * 0.1;
  }
  #endif
  #ifdef WHIRLS_
  uniform mat3 lay[WHIRLS_]; uniform vec4 where_[WHIRLS_]; uniform vec2 turn[WHIRLS_];
  void whirls(vec3 p, inout float s, inout vec3 e, inout float d) {
    for (int i = 0; i < WHIRLS_; i++) {
      vec3 q = transpose(lay[i]) * (p - where_[i].xyz) / where_[i].w;
      float r = length(q.xy);
      if (r > 1.25 || abs(q.z) > 0.5) { d = min(d, max(r - 1.2, abs(q.z) - 0.4) * where_[i].w + 0.03); continue; }
      float R = where_[i].w;
      float big = N(vec3(q.xy * 0.9, 0.2 + float(i) * 0.31)).r - 0.5;
      float high = q.z + big * 0.03;
      float thin = 0.016 + 0.02 * exp(-r * 5.0);
      float flat_ = exp(-high * high / (thin * thin)) * smoothstep(1.1, 0.55, r + big * 0.5);
      d = min(d, (abs(q.z) * 0.7 + 0.006) * R);
      vec4 n = N(vec3(q.xy * 1.9 + big * 0.12, 0.6 + q.z)), m = N(vec3(q.xy * 5.2, 0.1 + q.z * 2.0));
      float phase = atan(q.y, q.x) * turn[i].y - r * turn[i].x * 6.28318 + (n.r - 0.5) * 1.1;
      float arm = pow(0.5 + 0.5 * cos(phase * 2.0), 2.2), lane = pow(0.5 + 0.5 * cos((phase + 0.42) * 2.0), 3.0);
      float holes = smoothstep(0.18, 0.62, n.a) * smoothstep(0.1, 0.5, m.a);
      float threads = pow(n.g, 2.4) * 0.8 + pow(m.g, 2.6) * 0.6;
      float knots = smoothstep(0.62, 0.8, m.r) * smoothstep(0.5, 0.64, n.b);
      vec3 c = paint[3] * (arm * (0.35 + 1.5 * n.r * m.r) + 0.05) * mix(1.0, holes, 0.55) + paint[1] * threads * (0.22 + arm) * holes * 0.9 + paint[2] * knots * arm * 7.0;
      c += paint[4] * exp(-r * 6.5) * 1.6;
      float heart = exp(-dot(q, q * vec3(1.0, 1.0, 2.6)) * 130.0) + 0.16 * exp(-dot(q, q * vec3(1.0, 1.0, 3.0)) * 22.0);
      e += (c * flat_ * 13.0 + paint[4] * heart * 26.0) / R;
      s += flat_ * lane * smoothstep(0.35, 0.75, n.g) * 42.0 * looks.x * smoothstep(0.05, 0.2, r) / R;
    }
  }
  #endif
  /** s: how much light is stopped there. e: how much is added. d: about how far it is to where something changes. */
  void gas(vec3 p, out float s, out vec3 e, out float d) {
    s = 0.0; e = vec3(0.0); d = 0.09;
    float out_ = length(p);
    #if SHAPE < 2
      float g = edge(p);
      float body = smoothstep(0.03, -0.05, g);
      vec4 n = N(p * 0.8 + vec3(0.0, 0.0, 0.2)), m = N(p * 2.1 + n.rgb * 0.12);
      s = body * (18.0 + 46.0 * m.g) * looks.x * smoothstep(1.55, 1.15, out_);
      // the edge boils off into the light, in threads that lead away from it
      float boil = exp(-max(g, 0.0) * 24.0) * smoothstep(-0.05, 0.02, g);
      e += paint[2] * boil * (0.18 + 1.6 * m.g * m.g * m.r) * 3.2;
      float far_ = smoothstep(1.55, 0.35, out_);
      // thin gas everywhere, thicker behind
      float veil = smoothstep(0.16, 0.75, pow(n.r, 2.0) * (0.5 + 1.1 * m.g) * far_) * mix(0.62, 0.13, inside);
      #if SHAPE == 0
        float low = smoothstep(0.5, -0.9, p.y + (n.b - 0.5) * 0.8);
        e += mix(paint[3], paint[4], low) * veil * (0.55 + 0.9 * smoothstep(0.2, -0.9, p.z)) * 1.5 * looks.y;
        s += veil * low * 0.7 * looks.x;
      #else
        float up_ = max(0.0, g);
        e += mix(paint[3], paint[4], smoothstep(0.1, 1.1, up_ + (n.b - 0.5) * 0.7)) * veil * (0.7 + 2.0 * exp(-up_ * 4.0)) * 1.5 * looks.y;
      #endif
      d = max(abs(g) * 0.5, 0.0);
    #elif SHAPE == 2
      // a barrel of glowing gas, seen down its length: hot and blue inside, green and gold, then red
      vec2 q = p.xy * vec2(0.93, 1.07);
      float r = length(q), a = atan(q.y, q.x);
      vec3 spokes = vec3(cos(a) * 0.55, sin(a) * 0.55, r * 0.22);
      vec4 n = N(p * 0.75 + 0.2), m = N(spokes * 2.0 + vec3(0.0, 0.0, p.z * 0.25)), k = N(p * 2.6);
      float rr = r + (n.r - 0.5) * 0.24 + (k.b - 0.5) * 0.06;
      float long_ = exp(-p.z * p.z * 8.0);
      float ring = exp(-pow((rr - 0.56) / 0.105, 2.0)) * long_, inner = exp(-pow((rr - 0.43) / 0.07, 2.0)) * long_;
      float hole = exp(-pow(r / 0.36, 4.0)) * exp(-p.z * p.z * 4.0);
      float halo = smoothstep(0.55, 0.68, rr) * smoothstep(1.15, 0.6, rr) * exp(-p.z * p.z * 7.0);
      float clumps = pow(k.g, 2.5);
      e += paint[3] * hole * (0.55 + 0.7 * n.g) * 1.5;
      e += mix(paint[3], paint[2], 0.62) * inner * (0.35 + 1.9 * clumps) * 3.6;
      e += mix(paint[1], paint[0], smoothstep(0.52, 0.68, rr)) * ring * (0.4 + 2.3 * clumps * n.r * 1.6) * 3.6;
      e += mix(paint[0], paint[4], smoothstep(0.65, 1.0, rr)) * halo * (0.12 + pow(m.g, 3.0) * 1.7) * (0.75 + 0.25 * sin(rr * 92.0)) * 1.6;
      e *= 0.7 + 0.5 * looks.y;
      s = (ring * clumps * 2.6 + inner * clumps * 1.2) * looks.x;
      d = 0.05;
    #elif SHAPE == 3
      whirls(p, s, e, d);
    #elif SHAPE == 4
      whirls(p, s, e, d);
      const mat3 hub = mat3(${HUB.map(v).join(', ')});
      vec3 q = transpose(hub) * p;
      float r = length(q.xy);
      vec4 n = N(vec3(q.xy * 1.5, 0.3 + q.z)), m = N(vec3(q.xy * 4.4, 0.7 + q.z));
      float wob = (n.r - 0.5) * 0.13, a = atan(q.y, q.x) + (n.b - 0.5) * 0.34;
      float flat_ = exp(-q.z * q.z / 0.0016);
      if (r < 1.25) d = min(d, abs(q.z) * 0.7 + 0.006);
      float rim = exp(-pow((r + wob - 0.86) / 0.062, 2.0)), nave = exp(-pow((r + wob * 0.5 - 0.24) / 0.04, 2.0));
      float spokes = pow(0.5 + 0.5 * cos((a - r * 1.1) * 11.0), 5.0) * smoothstep(0.2, 0.34, r) * smoothstep(0.9, 0.7, r);
      float knots = smoothstep(0.58, 0.76, m.r) * smoothstep(0.45, 0.6, n.b);
      vec3 c = paint[3] * rim * (0.3 + 2.0 * m.r * n.g) + paint[2] * rim * knots * 5.0 + paint[1] * (rim * pow(m.g, 2.5) + spokes * (0.15 + 1.5 * pow(m.g, 2.0)) * 0.8 + nave * (0.4 + m.g)) + paint[0] * spokes * n.g * 0.5;
      c += (paint[3] * 0.5 + paint[1] * 0.5) * 0.05 * smoothstep(1.0, 0.8, r) * n.r;
      e += c * flat_ * 11.0 + paint[4] * (exp(-dot(q, q) * 110.0) * 15.0 + exp(-dot(q, q) * 24.0) * 1.8);
      s += flat_ * (spokes * pow(m.g, 2.0) * 9.0 + nave * m.g * 14.0) * looks.x;
    #else
      whirls(p, s, e, d);
      // where one of them runs into the others, and what gets pulled out behind
      vec4 n = N(p * 1.3), m = N(p * 3.4);
      vec3 q = p - vec3(0.04 + 0.1 * cos(p.y * 3.2) + (n.r - 0.5) * 0.2, 0.0, 0.05);
      float shock = exp(-(q.x * q.x + q.z * q.z) * 190.0) * smoothstep(0.62, 0.3, abs(p.y - 0.1));
      e += (paint[2] * (0.3 + 3.2 * pow(m.g, 3.0)) + paint[1] * m.r * 0.5) * shock * 11.0;
      float k = clamp((-0.3 - p.x) / 0.85, 0.0, 1.0);
      vec3 t = p - vec3(p.x, 0.05 - 0.7 * k * k + (n.b - 0.5) * 0.12, 0.0);
      float tail = exp(-dot(t, t) * 420.0) * smoothstep(-0.25, -0.4, p.x) * smoothstep(-1.2, -0.8, p.x);
      e += paint[3] * tail * (0.3 + 1.6 * m.g) * 7.0;
      e += paint[3] * exp(-dot(p, p) * 3.4) * n.r * n.r * 0.55;
      d = min(d, 0.035 + 0.3 * length(q.xz));
    #endif
  }`

const FRAGMENT = /* glsl */ `
  precision highp float; precision highp sampler3D;
  uniform vec3 from; uniform mat3 lie; uniform mat4 lens; uniform float round_;
  varying vec2 at;
  ${GAS}
  float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  void main() {
    vec3 way = normalize(transpose(lie) * (mat3(lens) * vec3(at, -1.0)));
    float b = dot(from, way), c = dot(from, from) - round_ * round_, h = b * b - c;
    if (h < 0.0) { gl_FragColor = vec4(0.0); return; }
    h = sqrt(h);
    float t = max(0.0, -b - h), end = -b + h;
    if (end < 0.0) { gl_FragColor = vec4(0.0); return; }
    vec3 light = normalize(SUN), sum = vec3(0.0);
    float through = 1.0, jump = 0.5 + 0.5 * grain(gl_FragCoord.xy);
    t += 0.012 * jump;
    for (int i = 0; i < 130; i++) {
      vec3 p = from + way * t;
      float s, d; vec3 e;
      gas(p, s, e, d);
      float step_ = clamp(d * 0.8, 0.006 + 0.0055 * t, 0.075) * (i == 0 ? jump : 1.0);
      if (s > 1.0) {
        #if SHAPE < 2
          // how much of the light gets here, and how much of the sky one sees from here
          float shade = smoothstep(0.03, -0.05, edge(p + light * 0.045)) * 1.1 + smoothstep(0.03, -0.05, edge(p + light * 0.13)) * 1.5 + smoothstep(0.05, -0.08, edge(p + light * 0.3)) * 1.1;
          float lit = exp(-shade * (1.15 + 0.4 * looks.x));
          // folds that run the way the wind blows, and never as strong as light and shadow
          float skin = N(p * vec3(1.7, 0.6, 1.7) + 0.15).g;
          // the hollows are nearly black, and what sticks out of them takes a little light from everywhere
          float open_ = smoothstep(0.0, 0.11, edge(p - way * 0.1));
          #if SHAPE == 1
            // the light sits over the ridge, and further down it gets dark
            lit *= mix(0.25, 1.0, smoothstep(-0.6, 0.15, p.y + (skin - 0.5) * 0.3)); open_ *= 0.6;
          #endif
          e += s * (paint[0] * (0.1 + 0.42 * open_) * (0.6 + 0.5 * skin) + paint[1] * (lit * (0.62 + 0.3 * skin) + 0.1 * open_ * open_) + paint[2] * lit * lit * lit * 0.8);
        #else
          e += s * paint[0] * 0.25;
        #endif
      }
      float left = exp(-s * step_);
      sum += through * e * (s > 0.001 ? (1.0 - left) / s : step_);
      through *= left;
      t += step_;
      if (through < 0.015 || t > end) break;
    }
    // bright things burn toward white instead of going flat
    sum = 1.0 - exp(-max(sum - 0.02, 0.0) * 1.1);
    gl_FragColor = vec4(sum, 1.0 - through);
  }`
const PAGE = 'varying vec2 at; uniform vec2 wide; void main() { at = position.xy * wide; gl_Position = vec4(position.xy, 0.0, 1.0); }'
const SHOWN = /* glsl */ `
  uniform sampler2D page; uniform vec2 dot_; uniform float fade; varying vec2 at;
  float light(vec3 c) { return dot(c, vec3(0.3, 0.55, 0.15)); }
  void main() {
    vec2 q = at * 0.5 + 0.5;
    vec4 a = texture2D(page, q + dot_ * vec2(1.0, 0.4)), b = texture2D(page, q + dot_ * vec2(-0.4, 1.0)), c = texture2D(page, q + dot_ * vec2(-1.0, -0.4)), d = texture2D(page, q + dot_ * vec2(0.4, -1.0));
    vec4 all = texture2D(page, q) * 0.36 + (a + b + c + d) * 0.16;
    // flat tones, but not so few that the shape goes: most of the way to the nearest step, and the rest left as it was
    float l = light(all.rgb), root = sqrt(max(l, 0.0)) * 7.0, step_ = floor(root) + smoothstep(0.36, 0.64, fract(root));
    float flat_ = step_ * step_ / 49.0;
    vec3 tone = all.rgb * mix(1.0, flat_ / max(l, 0.002), 0.72);
    tone = max(vec3(0.0), mix(vec3(light(tone)), tone, 1.14));
    // ink where something thick ends
    vec4 e = texture2D(page, q + dot_ * vec2(1.6, 0.0)), g = texture2D(page, q - dot_ * vec2(1.6, 0.0)), h = texture2D(page, q + dot_ * vec2(0.0, 1.6)), i = texture2D(page, q - dot_ * vec2(0.0, 1.6));
    float ink = smoothstep(0.22, 0.6, length(vec2(e.a - g.a, h.a - i.a))) * 0.8;
    gl_FragColor = vec4(tone * (1.0 - ink), max(all.a, ink)) * fade;
  }`
/** What the telescope saw, where the place is: turned to whoever looks, without an edge, and with its black gone over into the black of space, or it would be a poster. */
const PRINT = /* glsl */ `
  uniform vec3 from; uniform mat3 lie; uniform vec2 card; varying vec2 q;
  void main() { q = position.xy; vec3 home = normalize(from), side = normalize(cross(vec3(0.0, 1.0, 0.0), home)); vec3 rel = lie * (side * q.x * card.x + cross(home, side) * q.y * card.y - from); gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + rel * 900.0 / length(from), 1.0); }`
const PRINTED = /* glsl */ `
  uniform sampler2D photo; uniform vec2 card; uniform float fade; varying vec2 q;
  void main() {
    vec3 c = texture2D(photo, q * 0.5 + 0.5).rgb;
    float l = dot(c, vec3(0.3, 0.55, 0.15));
    // bright things reach further out than the dark between them, so that the edge is ragged and nowhere straight
    vec2 edge = (1.0 - abs(q)) * card / min(card.x, card.y);
    float k = 1.0 - length(max(vec2(0.0), 0.5 - edge)) * 2.0;
    k = smoothstep(0.0, 0.75, k + (sqrt(l) - 0.35) * 0.35 * smoothstep(0.0, 0.3, k)) * smoothstep(0.0, 0.12, min(edge.x, edge.y));
    c = max(vec3(0.0), c - 0.012) * k;
    gl_FragColor = vec4(c, smoothstep(0.0, 0.12, l) * k) * fade;
    #include <colorspace_fragment>
  }`

/** The stars: points with a clean edge, and nothing around them. */
const STAR = /* glsl */ `
  precision highp float; precision highp sampler3D;
  attribute vec4 star; attribute float young;
  uniform vec3 from; uniform mat3 lie; uniform float tall; uniform float fade;
  varying vec2 q; varying vec3 tint; varying float much; varying float soft;
  ${GAS}
  void main() {
    q = position.xy;
    vec3 rel = star.xyz - from;
    float far = max(length(rel), 1e-6);
    vec3 way = rel / far;
    float shine = (0.2 + 1.6 * pow(star.w, 7.0)) * looks.z;
    // closer by they get brighter, and next to one the real star takes its place
    float close_ = clamp(0.55 / (far + 0.25), 0.35, 1.9);
    float size = (0.8 + 2.6 * pow(star.w, 9.0)) * sqrt(looks.z) * close_ * tall / 900.0;
    float through = 1.0;
    #if SHAPE < 3
      float span = min(far, 1.7), stop = span / 16.0;
      for (int i = 0; i < 16; i++) { float s, d; vec3 e; gas(star.xyz - way * (stop * (float(i) + 0.5)), s, e, d); through *= exp(-s * stop * 0.55); }
    #endif
    much = min(1.6, shine * close_ * 1.7) * through * smoothstep(1e-7, 4e-6, far) * fade;
    // never less than a pixel, only fainter
    much *= min(1.0, size * size);
    size = max(size, 1.0) + 0.7;
    soft = 1.4 / size;
    tint = mix(paint[5], young > 0.5 ? vec3(0.62, 0.78, 1.0) : vec3(1.0, 0.72, 0.45), 0.4);
    vec4 seen = viewMatrix * vec4(cameraPosition + lie * way * 9000.0, 1.0);
    seen.xy += q * size * 9000.0 / tall;
    gl_Position = much < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * seen;
  }`
const STARLIGHT = /* glsl */ `
  varying vec2 q; varying vec3 tint; varying float much; varying float soft;
  void main() {
    float r = length(q);
    if (r > 1.0) discard;
    gl_FragColor = vec4(mix(tint, vec3(1.0), 0.55) * smoothstep(1.0, 1.0 - soft, r) * much, 0.0);
  }`
const OVER = { depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor } as const

export function buildSights() {
  const root = new T.Group()
  const page = new T.PlaneGeometry(2, 2)
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const alone = new T.Scene()
  const sheet = new T.Mesh(page)
  sheet.frustumCulled = false
  alone.add(sheet)
  const target = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false })
  const shown = new T.Mesh(page, still(new T.ShaderMaterial({ uniforms: { page: { value: target.texture }, wide: { value: new T.Vector2(1, 1) }, dot_: { value: new T.Vector2() }, fade: { value: 1 } }, vertexShader: PAGE, fragmentShader: SHOWN, ...OVER })))
  shown.frustumCulled = false
  shown.renderOrder = -100.5
  shown.visible = false
  root.add(shown)
  const print = new T.Mesh(page, still(new T.ShaderMaterial({ uniforms: { from: { value: new T.Vector3() }, lie: { value: new T.Matrix3() }, card: { value: new T.Vector2(1, 1) }, photo: { value: null as T.Texture | null }, fade: { value: 0 } }, vertexShader: PRINT, fragmentShader: PRINTED, side: T.DoubleSide, ...OVER })))
  print.frustumCulled = false
  print.renderOrder = -100.3
  print.visible = false
  root.add(print)
  const photos = new Map<SightId, T.Texture | 'coming' | 'none'>()
  /** The photograph comes from our own server, and only once somebody asks to see it. */
  function photo(id: SightId) {
    const got = photos.get(id)
    if (got) return got
    photos.set(id, 'coming')
    new T.TextureLoader().load(`/api/sights/${id}`, (t) => { if (gone) return t.dispose(); t.colorSpace = T.SRGBColorSpace; photos.set(id, t) }, undefined, () => void photos.set(id, 'none'))
    return 'coming'
  }
  let [gone, held] = [false, 0]
  let tile: T.WebGL3DRenderTarget | null = null
  /** Painted by the graphics card, one slice after another, the first time anybody comes close to any of them. */
  let mixer: T.ShaderMaterial | null = null
  function noise(renderer: T.WebGLRenderer) {
    if (tile && !mixer) return tile.texture
    tile ??= new T.WebGL3DRenderTarget(TILE, TILE, TILE, { depthBuffer: false })
    Object.assign(tile.texture, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, wrapR: T.RepeatWrapping, minFilter: T.LinearFilter, magFilter: T.LinearFilter })
    const m = mixer ??= new T.ShaderMaterial({ uniforms: { slice: { value: 0 }, wide: { value: new T.Vector2(1, 1) } }, vertexShader: PAGE.replace('position.xy * wide', 'position.xy * 0.5 + 0.5'), fragmentShader: NOISE, depthTest: false })
    const was = renderer.getRenderTarget()
    sheet.material = m
    for (let i = 0; i < TILE; i++) {
      m.uniforms.slice.value = (i + 0.5) / TILE
      renderer.setRenderTarget(tile, i)
      // its shader is on its way
      if (!programsOf(renderer).draw(() => renderer.render(alone, flat))) return renderer.setRenderTarget(was), null
    }
    renderer.setRenderTarget(was)
    m.dispose()
    mixer = null
    return tile.texture
  }
  const colors = (id: SightId, eye: Eye) => PAINTS.map((s) => new T.Color(SIGHTS[id].paint[eye][s]))
  const all = NESTS.filter(isSight).map((id) => {
    const { at, radius } = BEYOND.find((b) => b.id === id)!
    const lie = new T.Matrix4().makeBasis(...(lieOf(...AIMS[id]).map((a) => new T.Vector3(...a)) as [T.Vector3, T.Vector3, T.Vector3]))
    const whirls = WHIRLS[id] ?? []
    const uniforms = {
      from: { value: new T.Vector3() }, lie: { value: new T.Matrix3().setFromMatrix4(lie) }, looks: { value: new T.Vector3(...LOOKS.plain) }, paint: { value: colors(id, 'plain') }, tile: { value: null as T.Texture | null },
      lay: { value: whirls.map((w) => new T.Matrix3().setFromMatrix4(new T.Matrix4().makeBasis(...(layOf(w).map((a) => new T.Vector3(...a)) as [T.Vector3, T.Vector3, T.Vector3])))) },
      where_: { value: whirls.map((w) => new T.Vector4(...w.at, w.r)) }, turn: { value: whirls.map((w) => new T.Vector2(w.winds, w.spin)) },
      tall: { value: 900 }, inside: { value: 0 }, fade: { value: 1 }, lens: { value: new T.Matrix4() }, wide: { value: new T.Vector2(1, 1) }, round_: { value: whirls.length ? 1.5 : 1.55 },
    }
    const defines: Record<string, number> = { SHAPE: SHAPES.indexOf(SIGHTS[id].shape), ...(whirls.length && { WHIRLS_: whirls.length }) }
    return { id, at: at!, radius, back: lie.clone().invert(), uniforms, defines, cloud: null as T.ShaderMaterial | null, stars: null as T.Mesh | null, made: [] as { dispose: () => void }[], colors: { plain: colors(id, 'plain'), near: colors(id, 'near'), mid: colors(id, 'mid') } }
  })
  type One = (typeof all)[number]
  /** Only once somebody is close enough for it to be more than a dot. */
  function build(s: One) {
    s.cloud = new T.ShaderMaterial({ uniforms: s.uniforms, defines: s.defines, vertexShader: PAGE, fragmentShader: FRAGMENT, depthTest: false, depthWrite: false, blending: T.NoBlending })
    const stars = starsOf(s.id)
    const g = new T.InstancedBufferGeometry()
    g.index = page.index
    g.setAttribute('position', page.attributes.position)
    g.setAttribute('star', new T.InstancedBufferAttribute(new Float32Array(stars.flatMap((p) => [...p.at, p.big])), 4))
    g.setAttribute('young', new T.InstancedBufferAttribute(new Float32Array(stars.map((p) => +p.young)), 1))
    g.instanceCount = stars.length
    const m = still(new T.ShaderMaterial({ uniforms: s.uniforms, defines: s.defines, vertexShader: STAR, fragmentShader: STARLIGHT, ...OVER }))
    s.stars = new T.Mesh(g, m)
    s.stars.frustumCulled = false
    s.stars.renderOrder = -100.4
    root.add(s.stars)
    s.made.push(s.cloud, g, m)
  }
  const [p, size] = [new T.Vector3(), new T.Vector2()]
  return {
    root,
    /** Whether the photograph can be held up from here: it was taken from home, and there is nothing to hold it up against from within. */
    front: (id: SightId, at: V3) => { const s = all.find((o) => o.id === id)!; p.set(...at.map((n, i) => (n - s.at[i]) / s.radius) as V3).applyMatrix4(s.back); return p.length() > VIEW && p.z > p.length() * 0.35 },
    /** That there is no photograph to be had now. Asking again tries again. */
    lost: (id: SightId) => photos.get(id) === 'none' && photos.delete(id),
    /** at: kilometers from the sun. tall: pixels from the middle of the screen to its top, at a lens of a right angle. */
    set(renderer: T.WebGLRenderer, eyes: T.PerspectiveCamera, at: V3, eye: Eye, show: boolean, tall: number, seconds: number, real = false) {
      let [best, least] = [null as One | null, 160]
      for (const s of all) {
        const far = Math.hypot(...at.map((n, i) => (n - s.at[i]) / s.radius))
        if (show && far < least) [best, least] = [s, far]
        if (s.stars) s.stars.visible = false
      }
      shown.visible = !!best
      print.visible = false
      if (!best) return
      if (!best.cloud) build(best)
      const u = best.uniforms
      u.tile.value ??= noise(renderer)
      best.stars!.visible = true
      u.from.value.copy(p.set(...at.map((n, i) => (n - best!.at[i]) / best!.radius) as V3).applyMatrix4(best.back))
      u.tall.value = tall
      const far = u.from.value.length()
      u.inside.value = 1 - T.MathUtils.smoothstep(far, WITHIN, VIEW)
      const t = real ? photo(best.id) : photos.get(best.id)
      const ready = t instanceof T.Texture
      held += ((real && ready && far > VIEW && u.from.value.z > far * 0.35 ? 1 : 0) - held) * (1 - Math.exp(-7 * seconds))
      if (held < 0.004 || !ready) held = 0
      if (held && ready) {
        const { width, height } = t.image as HTMLImageElement
        const k = 1.2 / Math.max(width, height)
        const m = print.material.uniforms
        print.visible = true
        m.photo.value = t
        m.fade.value = held
        m.card.value.set(width * k, height * k)
        m.from.value.copy(u.from.value)
        m.lie.value.copy(u.lie.value)
      }
      u.fade.value = shown.material.uniforms.fade.value = 1 - held
      // another eye comes on like a lens that finds its focus
      const k = 1 - Math.exp(-3 * seconds)
      u.looks.value.lerp(p.set(...LOOKS[eye]), k)
      u.paint.value.forEach((c, i) => c.lerp(best!.colors[eye][i], k))
      eyes.updateMatrixWorld()
      u.lens.value.copy(eyes.matrixWorld)
      const high = Math.tan((eyes.fov * Math.PI) / 360) / eyes.zoom
      u.wide.value.set(high * eyes.aspect, high)
      renderer.getDrawingBufferSize(size)
      const share = Math.min(1, Math.sqrt(MOST / (size.x * size.y)))
      const [w, h] = [Math.round(size.x * share), Math.round(size.y * share)]
      if (target.width !== w || target.height !== h) target.setSize(w, h)
      shown.material.uniforms.dot_.value.set(1 / w, 1 / h)
      const was = renderer.getRenderTarget()
      sheet.material = best.cloud!
      renderer.setRenderTarget(target)
      shown.visible = programsOf(renderer).draw(() => renderer.render(alone, flat)) && !!u.tile.value
      renderer.setRenderTarget(was)
    },
    dispose() { gone = true; for (const t of photos.values()) if (t instanceof T.Texture) t.dispose(); print.material.dispose(); page.dispose(); target.dispose(); tile?.dispose(); shown.material.dispose(); for (const s of all) for (const m of s.made) m.dispose() },
  }
}
