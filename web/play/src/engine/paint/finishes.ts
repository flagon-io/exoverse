/**
 * What things are made of: brick, stone, wood, tiles, metal. The geometry stays as simple as it is, and the surface is drawn on it by the
 * graphics card, the way somebody with a good pen does a wall: not every brick but clusters of them, a few in another shade, some lines
 * broken, more of it towards the foot. No pictures: all of it is worked out from where a spot is on its face, in feet, so a brick is a brick.
 *
 *   s.prism(rect(0, 0, 20, 8), 0, 12, made('ashlar', '#94705a', { wear: 2 }))   // a color that says what it is of, wherever a color goes
 *   s.finish('brick'); s.side(…); s.add(…); s.finish()                           // or everything from here to there
 *   made('shingles', roof, { size: 1.5 })                                        // larger than life, for what is seen from afar
 *
 * It works in every mesh out of `Solid` or `meshOf`; whoever builds a mesh from `Mesh.points` by hand calls `facesOf(mesh)` instead. A mesh
 * without a finish costs nothing. A window, a lamp or neon (see windowPaint) has none, whatever is asked for.
 *
 *   masonry  brick · ashlar (cut blocks in courses) · rubble (as they were found) · cobbles (streets) · strata (rock in layers) · concrete
 *   wood     planks (boards side by side, upright on a wall) · clapboard (lapped, level) · wood (one beam: the grain runs along it) · bark
 *   roofs    shingles · scales (round ends, for towers) · tiles (clay, in waves) · thatch
 *   walls    plaster (with wear there is brick under it) · tile (bathrooms) · checker · hex
 *            paper (its wear is no wear, but which print: 0 stars, 1 sprigs, 2 stripes, 3 fans)
 *   metal    plates (with rivets) · corrugated (with wear it rusts)
 *
 *   size     times as large as in life: one of SIZES, the closest is taken
 *   wear     0 new, 1 lived in, 2 old, 3 six hundred years
 *   moss     out of the joints near the foot
 *   turn     degrees by which it is turned on its face: 90 lays boards on a floor along x
 *
 * How it lies: on a wall and on a slope across and up, with every course as high as on the wall next to it; on what is level along x and z.
 * Around a prism, a cylinder or a cone it goes on around the corner. `side` and `triangles` go by where they are in the world, so that a wall
 * in pieces is one wall.
 *
 * It never flickers: a line is as dark as the part of the pixel that it covers, and once bricks are too small to tell apart all that is left
 * is their average. Whoever adds one: cover() and pulse() for lines, and `near` for whatever differs from one brick to the next.
 */
import * as T from 'three'

/** The number of each in the shader below, and how wide one repeat of it is, in feet: around a tower goes a whole number of them. */
export const FINISHES = {
  brick: [1, 0.667], ashlar: [2, 2.2], rubble: [3, 0], cobbles: [4, 0.72], planks: [5, 0.55], clapboard: [6, 0], shingles: [7, 0.56], scales: [8, 0.8], tiles: [9, 0.8],
  plaster: [10, 0.667], checker: [11, 2], hex: [12, 0.5], plates: [13, 4], corrugated: [14, 0.3], bark: [15, 0], thatch: [16, 0], strata: [17, 0], tile: [18, 0.5], concrete: [19, 4], wood: [20, 0], paper: [21, 2],
} as const
export type Finish = keyof typeof FINISHES
export const SIZES = [1, 0.5, 0.75, 1.5, 2, 3, 5, 8]
export type How = { size?: number; wear?: 0 | 1 | 2 | 3; moss?: boolean; turn?: number }
/** A finish as one number, for a corner to carry, and the way it lies. */
export type Made = { code: number; turn: number; /** The width of a repeat, in feet. */ wide: number; along: boolean }
export function finishOf(name: Finish, { size = 1, wear = 0, moss = false, turn = 0 }: How = {}): Made {
  const s = SIZES.reduce((best, v, i) => (Math.abs(Math.log(v / size)) < Math.abs(Math.log(SIZES[best] / size)) ? i : best), 0)
  const [kind, wide] = FINISHES[name]
  return { code: kind + 32 * s + 256 * wear + 1024 * +moss, turn: (turn * Math.PI) / 180, wide: wide * SIZES[s], along: name === 'wood' }
}
/** A paint that says what it is on. It goes wherever a color goes, through the welder as well. */
export function made(name: Finish, color: T.ColorRepresentation, how?: How): T.Color {
  return Object.assign(new T.Color(color), { of: finishOf(name, how) })
}
export const madeOf = (color: T.Color) => (color as T.Color & { of?: Made }).of ?? null

/** Where numbers go. */
type Sink = { push: (...v: number[]) => unknown }
/** Where the corners of a triangle are on the face it belongs to, across and up, in feet. Two pieces of one wall agree about it. */
export function lie(p: ArrayLike<number>, o: number, how: Made, to: Sink) {
  const [ax, ay, az] = [p[o + 3] - p[o], p[o + 4] - p[o + 1], p[o + 5] - p[o + 2]]
  const [bx, by, bz] = [p[o + 6] - p[o], p[o + 7] - p[o + 1], p[o + 8] - p[o + 2]]
  const [nx, ny, nz] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx]
  if (how.along) return beam(p, o, [ax, ay, az], [bx, by, bz], to)
  const flat = Math.hypot(nx, nz)
  const steep = flat / (Math.hypot(flat, ny) || 1)
  // across, whichever way around the triangle goes
  let [ux, uz] = steep > 0.15 ? [nz / flat, -nx / flat] : [1, 0]
  if (Math.abs(ux) > Math.abs(uz) ? ux < 0 : uz < 0) [ux, uz] = [-ux, -uz]
  const [c, s] = [Math.cos(how.turn), Math.sin(how.turn)]
  for (let i = 0; i < 9; i += 3) {
    const [x, y, z] = [p[o + i], p[o + i + 1], p[o + i + 2]]
    const [u, v] = [x * ux + z * uz, steep > 0.15 ? y / steep : z]
    to.push(u * c + v * s, v * c - u * s)
  }
}
/** The grain runs along the long side: in half a rectangle that is the second longest edge. */
function beam(p: ArrayLike<number>, o: number, a: number[], b: number[], to: Sink) {
  const all = [a, b, [b[0] - a[0], b[1] - a[1], b[2] - a[2]]].map((d) => ({ d, l: Math.hypot(...d) })).sort((q, r) => r.l - q.l)
  let [vx, vy, vz] = all[1].d.map((v) => v / (all[1].l || 1))
  if (vx + vy + vz < 0) [vx, vy, vz] = [-vx, -vy, -vz]
  const [ux, uy, uz] = (() => { const d = all[2].d; const k = d[0] * vx + d[1] * vy + d[2] * vz; const u = [d[0] - vx * k, d[1] - vy * k, d[2] - vz * k]; const l = Math.hypot(...u) || 1; const w = u[0] + u[1] + u[2] < 0 ? -l : l; return u.map((q) => q / w) })()
  for (let i = 0; i < 9; i += 3) { const [x, y, z] = [p[o + i], p[o + i + 1], p[o + i + 2]]; to.push(x * ux + y * uy + z * uz, x * vx + y * vy + z * vz) }
}
/** Around a cylinder or a cone, wherever it was moved to: across is along its edge, and up is up, or along its axis when it lies. Nothing for anything else. */
export function around(g: T.BufferGeometry, how: Made): ((corner: number) => [number, number]) | null {
  if (g.type !== 'CylinderGeometry' && g.type !== 'ConeGeometry') return null
  const { radiusTop = 0, radiusBottom, radius, radialSegments: n, heightSegments: m, thetaLength } = (g as T.CylinderGeometry & { parameters: { radius?: number } }).parameters
  const p = g.getAttribute('position')
  const uv = g.getAttribute('uv')
  const [a, b] = [new T.Vector3().fromBufferAttribute(p, 0), new T.Vector3().fromBufferAttribute(p, m * (n + 1))]
  const axis = a.clone().sub(b)
  // it may have been squeezed as well
  const long = axis.length()
  const upright = Math.abs(axis.y) > long * 0.5
  const round = Math.max(radiusTop, radius ?? radiusBottom) * thetaLength
  const whole = how.wide && !how.turn && !how.along ? Math.max(1, Math.round(round / how.wide)) * how.wide : round
  const sides = (n + 1) * (m + 1)
  // its lids are as level as any floor
  return (i) => (i < sides ? [uv.getX(i) * whole, upright && !how.along ? p.getY(i) * (long / Math.max(1e-6, Math.abs(axis.y))) : uv.getY(i) * long] : [NaN, 0])
}

const PARS = /* glsl */ `
  #ifdef USE_COLOR_ALPHA
    // for whoever asks (land.ts): a shape that only fades has a fourth number to its colors as well, and no finish
    #define HAS_FINISH
    flat varying int finishCode;
    varying vec2 finishAt;
  #endif`
export const FINISH_VERTEX = [`${PARS}
  #ifdef USE_COLOR_ALPHA
    attribute vec2 grain;
  #endif`, /* glsl */ `
  #ifdef USE_COLOR_ALPHA
    finishCode = int(color.a + 0.5) - 2;
    finishAt = grain;
  #endif`]
const COURSES = /* glsl */ `
  float fHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  // four of them at once: a compiler writes out every call in full, and nothing is called as often as this
  vec4 fHash4(vec4 x, vec4 y) { x = fract(x * 0.1031); y = fract(y * 0.1030); vec4 d = 2.0 * x * y + 33.33 * (x + y); x += d; return fract((x + y + d) * x); }
  float fWave(vec2 p) {
    vec2 i = floor(p), f = p - i;
    f = f * f * (3.0 - 2.0 * f);
    vec4 h = fHash4(i.x + vec4(0, 1, 0, 1), i.y + vec4(0, 0, 1, 1));
    vec2 low = mix(h.xz, h.yw, f.x);
    return mix(low.x, low.y, f.y);
  }
  // how much of a pixel is under a line at every whole number. w: how wide the line is, f: how wide the pixel is
  float pulse(float x, float w, float f) {
    f = max(f, 1.0e-4);
    float a = x + w * 0.5 - f * 0.5, b = a + f;
    float some = (floor(b) - floor(a)) * w + min(fract(b), w) - min(fract(a), w);
    return mix(some / f, w, smoothstep(0.35, 0.8, f));
  }
  // the same for a single line, d from its middle
  float cover(float d, float w, float f) { f = max(f, 1.0e-4); return clamp((min(d + f * 0.5, w * 0.5) - max(d - f * 0.5, -w * 0.5)) / f, 0.0, 1.0); }
  // a clean edge, as soft as a pixel. more: how many units one foot is
  float cut(float v, float at, float f) { return smoothstep(at - f, at + f, v); }
  vec3 deeper(vec3 c, float k) { return c * mix(vec3(1.0), vec3(0.62, 0.57, 0.68), k); }
  vec3 paler(vec3 c, float k) { return mix(c, c * 1.26 + 0.022, k); }
  vec3 inked(vec3 c, float k) { return mix(c, c * vec3(0.24, 0.2, 0.3), k); }
  // a stone among its neighbors: most are plain, some a step darker, a few a step lighter
  vec3 oneOf(vec3 c, float one, float much) { return paler(deeper(c, (one < 0.16 ? 0.62 : one < 0.36 ? 0.27 : 0.0) * much), (one > 0.9 ? 0.95 : one > 0.74 ? 0.42 : 0.0) * much); }
  // short strokes, as somebody makes who doesn't want to leave a face empty. wide: how long, high: how far apart
  float ticks(vec2 at, vec2 px, vec2 cell, float many, float thick) {
    vec2 q = at / cell, i = floor(q), o = (fract(q) - 0.5) * cell;
    vec4 h = fHash4(i.x + vec4(3, 11, 23, 41), i.y + vec4(3, 11, 23, 41));
    o += (h.yz - 0.5) * cell * vec2(0.3, 0.7);
    float long_ = cell.x * (0.16 + 0.2 * h.w);
    return step(h.x, many) * cover(o.y, thick, px.y) * (1.0 - smoothstep(long_ - px.x, long_ + px.x, abs(o.x))) * (1.0 - smoothstep(0.12, 0.4, px.y / cell.y));
  }`
/**
 * at: where on the face, in feet as large as it is drawn. px: how much of that a pixel takes in, across and up. near: 1 where one stone can be told from
 * the next, and 0 where they are too small.
 */
const KINDS: Record<Finish, string> = {
  brick: /* glsl */ `
  vec3 fBrick(vec3 b, vec2 at, vec2 px, float wear) {
    vec2 S = vec2(0.667, 0.222);
    vec2 q = at / S, f = px / S;
    float row = floor(q.y);
    q.x += 0.5 * mod(row, 2.0);
    vec2 id = vec2(floor(q.x), row);
    float near = 1.0 - smoothstep(0.16, 0.5, max(f.x, f.y));
    // where somebody took the trouble: a cluster ends with a brick, not in the middle of one
    float heap = fWave(id * vec2(0.17, 0.12)) * 0.68 + fHash(id + 5.0) * 0.32 + 0.22 * exp(-max(at.y, 0.0) * 0.55) + wear * 0.045;
    float there = smoothstep(0.5, 0.56, heap);
    vec3 c = mix(b, oneOf(b, fHash(id), 0.55 + 0.45 * there), near);
    // two bricks share a joint, so what it is like goes by the joint
    float level = floor(q.y + 0.5);
    float run = smoothstep(0.44, 0.52, fWave(vec2(at.x * 0.85, level * 0.62)) * 0.6 + fWave(vec2(at.x * 0.13, level * 0.12)) * 0.4 + 0.2 * exp(-max(at.y, 0.0) * 0.55) + wear * 0.05);
    float lay = pulse(q.y, 0.15, f.y), stand = pulse(q.x, 0.05, f.x);
    float soft = max(lay, stand);
    c = mix(c, deeper(c, 0.85), soft);
    c = inked(c, 0.8 * near * max(lay * run, stand * there));
    // light on the upper edge
    return paler(c, 0.6 * near * there * pulse(q.y + 0.17, 0.1, f.y) * (1.0 - soft));
  }`,
  ashlar: /* glsl */ `
  vec3 fAshlar(vec3 b, vec2 at, vec2 px, float wear) {
    // courses of four heights, over and over
    float all = floor(at.y / 4.4), y = at.y - all * 4.4;
    vec4 up = vec4(1.2, 2.15, 3.45, 4.4);
    float k = y < up.x ? 0.0 : y < up.y ? 1.0 : y < up.z ? 2.0 : 3.0;
    vec2 ends = y < up.x ? vec2(0.0, up.x) : y < up.y ? up.xy : y < up.z ? up.yz : up.zw;
    float row = all * 4.0 + k;
    float x = at.x / 2.2 + 0.5 * mod(row, 2.0) + 0.16 * (fHash(vec2(k, 7.0)) - 0.5);
    float i = floor(x);
    float a = i + (fHash(vec2(i, row)) - 0.5) * 0.42, e = i + 1.0 + (fHash(vec2(i + 1.0, row)) - 0.5) * 0.42;
    if (x < a) { e = a; i -= 1.0; a = i + (fHash(vec2(i, row)) - 0.5) * 0.42; }
    else if (x > e) { a = e; i += 1.0; e = i + 1.0 + (fHash(vec2(i + 1.0, row)) - 0.5) * 0.42; }
    vec2 id = vec2(i, row);
    float one = fHash(id + 2.0);
    float near = 1.0 - smoothstep(0.12, 0.42, max(px.x / 2.2, px.y));
    vec2 side = vec2(min(x - a, e - x) * 2.2, min(y - ends.x, ends.y - y));
    // corners wear round, on some more than on others
    float r = 0.05 + (0.07 + 0.09 * wear) * fHash(id + 9.0);
    vec2 in_ = max(r - side, 0.0);
    float d = in_.x > 0.0 && in_.y > 0.0 ? r - length(in_) : min(side.x, side.y);
    float p = side.x < side.y ? px.x : px.y;
    // the pen presses harder here than there
    float hand = fWave(at * 1.7 + 40.0);
    float w = 0.075 + 0.07 * hand + 0.02 * wear;
    float line = mix(0.13, cover(d, w, p), near);
    float heap = smoothstep(0.34, 0.44, fWave(id * vec2(0.31, 0.27) + 3.0) * 0.7 + 0.3 * one + 0.22 * exp(-max(at.y, 0.0) * 0.3) + wear * 0.05);
    vec3 c = mix(b, oneOf(b, one, 0.62 + 0.38 * heap), near);
    // cut stone catches the light on its upper edge, and has a dark one below
    float rim = 0.17;
    c = paler(c, near * heap * 0.75 * cut(ends.y - y, 0.03, px.y) * (1.0 - cut(ends.y - y, rim, px.y)) * cut(side.x, rim * 0.8, px.x));
    c = deeper(c, near * heap * 0.7 * (1.0 - cut(y - ends.x, rim, px.y)));
    // marks of the chisel, and here and there a crack all the way through
    c = deeper(c, 0.8 * near * heap * ticks(at, px, vec2(0.7, 0.34), 0.3, 0.03));
    if (one > 0.62 && one < 0.62 + 0.05 * wear) {
      float v = (y - ends.x) / (ends.y - ends.x);
      float way = mix(a, e, 0.35 + 0.3 * fHash(id + 4.0)) + 0.12 * (abs(fract(v * 1.5 + one * 9.0) * 2.0 - 1.0) - 0.5) + 0.07 * v;
      line = max(line, 0.85 * cover((x - way) * 2.2, 0.05, px.x) * near);
    }
    return mix(deeper(c, line * 0.75), inked(c, 0.9 * line), near * (0.35 + 0.65 * heap));
  }`,
  rubble: /* glsl */ `
  // to: from here to the stone it belongs to. Tells how far it is to its edge, with the stones' own measure
  float stones(vec2 q, float loose, out vec2 id, out vec2 to) {
    vec2 i = floor(q), f = fract(q), near_ = vec2(0.0);
    float best = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(x, y), r = g + 0.5 + (vec2(fHash(i + g), fHash(i + g + 17.0)) - 0.5) * loose - f;
      float d = dot(r, r);
      if (d < best) { best = d; to = r; near_ = g; }
    }
    id = i + near_;
    float edge = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = near_ + vec2(x, y), r = g + 0.5 + (vec2(fHash(i + g), fHash(i + g + 17.0)) - 0.5) * loose - f;
      vec2 o = r - to;
      if (dot(o, o) > 1.0e-4) edge = min(edge, dot(0.5 * (to + r), normalize(o)));
    }
    return edge;
  }
  vec3 fRubble(vec3 b, vec2 at, vec2 px, float wear) {
    vec2 S = vec2(1.45, 0.95), id, to;
    float near = 1.0 - smoothstep(0.12, 0.42, max(px.x / S.x, px.y / S.y));
    if (near <= 0.0) return deeper(b, 0.16);
    float d = stones(at / S, 0.86, id, to), p = max(px.x, px.y);
    float one = fHash(id + 2.0), heap = smoothstep(0.3, 0.42, fWave(id * 0.31) * 0.7 + 0.3 * one + wear * 0.06);
    vec3 c = oneOf(b, one, 0.9);
    c = paler(c, 0.7 * heap * (1.0 - cut(d, 0.17, p)) * cut(-to.y - 0.35 * to.x, 0.12, p));
    c = deeper(c, 0.6 * heap * (1.0 - cut(d, 0.15, p)) * cut(to.y, 0.1, p));
    c = deeper(c, 0.8 * heap * ticks(at, px, vec2(0.6, 0.3), 0.24, 0.03));
    float line = cover(d, 0.1 + 0.09 * fWave(at * 1.9), p);
    return mix(deeper(b, 0.16), inked(c, line * (0.62 + 0.3 * heap)), near);
  }`,
  cobbles: /* glsl */ `
  vec3 fCobbles(vec3 b, vec2 at, vec2 px, float wear) {
    // set in rows by somebody on their knees: round heads, dark in between, and none quite like the next
    vec2 S = vec2(0.72, 0.56);
    float row = floor(at.y / S.y);
    vec2 q = vec2(at.x / S.x + 0.5 * mod(row, 2.0) + 0.3 * (fHash(vec2(row, 3.0)) - 0.5), at.y / S.y);
    vec2 id = floor(q), f = fract(q) - 0.5;
    float one = fHash(id + 2.0);
    vec2 half_ = vec2(0.43 - 0.05 * fHash(id + 6.0), 0.42 - 0.06 * fHash(id + 8.0)) * S, o = f * S - (vec2(fHash(id + 12.0), fHash(id + 15.0)) - 0.5) * 0.035;
    float near = 1.0 - smoothstep(0.1, 0.45, max(px.x / S.x, px.y / S.y));
    float d = -(length(max(abs(o) - half_ + 0.16, 0.0)) - 0.16), p = max(px.x, px.y);
    float heap = smoothstep(0.32, 0.46, fWave(id * vec2(0.13, 0.11)) * 0.75 + 0.25 * one + wear * 0.04);
    vec3 c = oneOf(b, one, 0.6 + 0.4 * heap);
    float light = dot(normalize(o + 1.0e-4), vec2(-0.5, -0.86));
    c = paler(c, 0.75 * heap * cut(d, 0.03, p) * (1.0 - cut(d, 0.085, p)) * cut(light, 0.35, 0.12));
    c = deeper(c, 0.6 * heap * (1.0 - cut(d, 0.08, p)) * cut(-light, 0.2, 0.12));
    vec3 gap = mix(deeper(b, 1.0), inked(b, 0.78), 0.3 + 0.7 * heap);
    return mix(deeper(b, 0.24), mix(gap, c, cut(d, 0.0, p * 0.6)), near);
  }`,
  planks: /* glsl */ `
  vec3 fPlanks(vec3 b, vec2 at, vec2 px, float wear) {
    float S = 0.55, q = at.x / S, i = floor(q), f = px.x / S;
    float len = at.y / 7.0 + fHash(vec2(i, 5.0)), j = floor(len);
    vec2 id = vec2(i, j);
    float one = fHash(id), near = 1.0 - smoothstep(0.16, 0.5, f);
    vec3 c = mix(b, oneOf(b, one, 0.62 + 0.12 * wear), near);
    // the grain, long strokes that thin out, and now and then a knot
    vec2 turned_ = vec2(at.y + one * 13.0, at.x + 0.05 * sin(at.y * 0.9 + one * 40.0));
    c = deeper(c, near * (0.75 + 0.1 * wear) * ticks(turned_, px.yx, vec2(2.6, 0.092), 0.34 + 0.08 * wear, 0.014));
    if (one > 0.7) {
      vec2 o = vec2((fract(q) - 0.5) * S - 0.05, (fract(len) - 0.25 - 0.5 * fHash(id + 3.0)) * 7.0 * 0.42);
      float r = length(o), p = max(px.x, px.y * 0.42);
      c = deeper(c, near * 0.9 * max(1.0 - cut(r, 0.035, p), cover(r - 0.075, 0.018, p)));
    }
    float gap = pulse(q, 0.045 + 0.012 * wear, f), butt = pulse(len, 0.0032, px.y / 7.0) * near;
    // two nails at either end of a board
    float v = (abs(fract(len) - 0.5) - 0.5) * 7.0 + 0.16, u = (abs(fract(q) - 0.5) - 0.28) * S;
    float nail = 1.0 - cut(length(vec2(u, v)), 0.02, max(px.x, px.y));
    float run = smoothstep(0.3, 0.42, fWave(vec2(floor(q + 0.5) * 3.7, at.y * 0.23)) + 0.12 * wear);
    c = deeper(c, 0.7 * gap);
    return inked(c, max(max(gap * mix(0.35, 0.85, run), butt * 0.8), nail * near * 0.7));
  }`,
  clapboard: /* glsl */ `
  vec3 fClapboard(vec3 b, vec2 at, vec2 px, float wear) {
    float S = 0.46, q = at.y / S, f = px.y / S, row = floor(q);
    float near = 1.0 - smoothstep(0.16, 0.5, f);
    float seam = at.x / 11.0 + fHash(vec2(row, 3.0));
    float one = fHash(vec2(row, floor(seam)));
    vec3 c = mix(b, one < 0.14 + 0.06 * wear ? deeper(b, 0.2) : one > 0.9 ? paler(b, 0.5) : b, near);
    // each lies over the one below, and throws a shadow on it
    float shade = pulse(q + 0.1, 0.2, f), line = pulse(q, 0.075, f);
    float run = smoothstep(0.4, 0.5, fWave(vec2(at.x * 0.19, floor(q + 0.5) * 0.43)) * 0.75 + 0.25 * fWave(vec2(at.x * 0.6, floor(q + 0.5) * 3.1)) + 0.2 * exp(-max(at.y, 0.0) * 0.4) + 0.05 * wear);
    c = deeper(c, 0.42 * shade);
    c = inked(c, line * mix(0.3, 0.78, run));
    return inked(c, 0.6 * near * pulse(seam, 0.0022, px.x / 11.0));
  }`,
  shingles: /* glsl */ `
  vec3 fShingles(vec3 b, vec2 at, vec2 px, float wear) {
    vec2 S = vec2(0.56, 0.48), q = at / S, f = px / S;
    float row = floor(q.y), near = 1.0 - smoothstep(0.14, 0.48, max(f.x, f.y));
    float x = q.x + 0.5 * mod(row, 2.0) + 0.22 * (fHash(vec2(row, 1.0)) - 0.5);
    // their lower ends were never cut to one length: below its own end one sees the next row
    float cutAt = (0.05 + 0.05 * wear) * fHash(vec2(floor(x), row + 60.0)), y = fract(q.y);
    if (y < cutAt) { row -= 1.0; y += 1.0; x = q.x + 0.5 * mod(row, 2.0) + 0.22 * (fHash(vec2(row, 1.0)) - 0.5); cutAt = 1.0; }
    vec2 id = vec2(floor(x), row);
    float one = fHash(id + 2.0), heap = smoothstep(0.42, 0.5, fWave(id * vec2(0.14, 0.17) + 8.0) * 0.7 + 0.3 * fHash(id + 5.0) + 0.05 * wear);
    vec3 c = mix(b, oneOf(b, one, 0.42 + 0.5 * heap), near);
    float d = cutAt < 1.0 ? y - cutAt : y - 1.0;
    float line = mix(0.1, cover(cutAt < 1.0 ? d : 9.0, 0.17, f.y) + 0.5 * pulse(q.y, 0.05, f.y), near);
    float shade = mix(0.24, cut(y, 0.76, f.y), near);
    float slit = pulse(x, 0.075, f.x) * near;
    c = deeper(c, 0.55 * shade);
    c = inked(c, min(1.0, line) * mix(0.42, 0.85, heap));
    return mix(c, inked(c, 0.75), slit * mix(0.22, 1.0, heap));
  }`,
  scales: /* glsl */ `
  vec3 fScales(vec3 b, vec2 at, vec2 px, float wear) {
    vec2 q = at / 0.8;
    float p = max(px.x, px.y) / 0.8, near = 1.0 - smoothstep(0.12, 0.42, p);
    if (near <= 0.0) return deeper(b, 0.3);
    vec2 id = vec2(0.0), o = vec2(0.0);
    // the upper row lies on the lower one
    for (int i = 1; i >= -1; i--) {
      float row = floor(q.y * 2.0) + float(i), off = 0.5 * mod(row, 2.0);
      o = vec2(fract(q.x + off) - 0.5, q.y - (row * 0.5 + 0.5));
      id = vec2(floor(q.x + off), row);
      if (o.y > 0.0 || dot(o, o) < 0.25) break;
    }
    float d = o.y > 0.0 ? 0.5 - abs(o.x) : 0.5 - length(o), one = fHash(id + 2.0);
    float heap = smoothstep(0.36, 0.46, fWave(id * vec2(0.17, 0.12)) * 0.7 + 0.3 * fHash(id + 5.0) + 0.05 * wear);
    vec3 c = oneOf(b, one, 0.45 + 0.5 * heap);
    c = deeper(c, 0.6 * cut(o.y, -0.02, p));
    c = paler(c, 0.7 * heap * cut(d, 0.07, p) * (1.0 - cut(d, 0.15, p)) * (1.0 - cut(o.y, -0.12, p)));
    float line = cover(d, 0.09, p);
    return mix(deeper(b, 0.3), inked(c, line * mix(0.5, 0.88, heap)), near);
  }`,
  tiles: /* glsl */ `
  vec3 fTiles(vec3 b, vec2 at, vec2 px, float wear) {
    vec2 S = vec2(0.8, 1.05), f = px / S;
    float x = at.x / S.x, u = fract(x), near = 1.0 - smoothstep(0.14, 0.46, max(f.x, f.y));
    // every one is a wave, and its lower end is one too
    float y = at.y / S.y + 0.1 * sin(u * 6.2832), row = floor(y);
    vec2 id = vec2(floor(x), row);
    float one = fHash(id + 2.0), v = fract(y), heap = smoothstep(0.32, 0.42, fWave(id * vec2(0.15, 0.2)) * 0.7 + 0.3 * one + 0.05 * wear);
    vec3 c = mix(b, oneOf(b, one, 0.55 + 0.4 * heap), near);
    float light = cut(u, 0.14, f.x) * (1.0 - cut(u, 0.3, f.x)), dark = cut(u, 0.55, f.x) * (1.0 - cut(u, 0.97, f.x));
    c = paler(c, 0.85 * mix(0.16, light, near));
    c = deeper(c, 0.72 * mix(0.42, dark, near));
    c = deeper(c, 0.5 * mix(0.18, cut(v, 0.84, f.y), near));
    float seam = cover(v - 0.03, 0.09, f.y) + cover(v - 1.0, 0.03, f.y), valley = pulse(x + 0.03, 0.05, f.x);
    return inked(c, max(mix(0.09, min(1.0, seam), near) * mix(0.55, 0.9, heap), valley * mix(0.35, 0.8, heap)));
  }`,
  plaster: /* glsl */ `
  vec3 fPlaster(vec3 b, vec2 at, vec2 px, float wear) {
    float p = max(px.x, px.y);
    // the trowel, in two tones that are nearly the same
    float sweep = fWave(at * vec2(0.17, 0.26) + 20.0) * 0.72 + fWave(at * vec2(0.9, 1.3)) * 0.28;
    vec3 c = mix(b, deeper(b, 0.13), cut(sweep, 0.56, 0.02 + p * 0.3));
    // indoors, where one stands close to it all day, there is less of it
    c = deeper(c, 0.5 * ticks(at, px, wear < 0.5 ? vec2(2.6, 1.9) : vec2(1.7, 1.15), wear < 0.5 ? 0.14 : 0.26, 0.035));
    if (wear < 0.5) return c;
    float v = fWave(at * vec2(0.2, 0.24) + 70.0) * 0.62 + fWave(at * vec2(0.62, 0.8) + 9.0) * 0.27 + fWave(at * 2.6) * 0.11 + 0.1 * exp(-max(at.y, 0.0) * 0.3);
    float least = 0.8 - 0.055 * wear, gone = cut(v, least, 0.006 + p * 0.24);
    if (gone > 0.0) {
      vec3 wall = fBrick(mix(b * vec3(0.5, 0.3, 0.24), vec3(0.4, 0.16, 0.09), 0.5), at, px, 3.0);
      // it is as thick as a finger, so its edge has a shadow
      wall = deeper(wall, 0.9 * (1.0 - cut(v, least + 0.022, 0.006 + p * 0.24)));
      c = mix(c, wall, gone);
    }
    float rim = (1.0 - smoothstep(0.004 + p * 0.1, 0.009 + p * 0.3, abs(v - least))) * (1.0 - smoothstep(0.08, 0.3, p));
    // cracks run off from the holes
    float way = fWave(at * vec2(0.5, 0.42) + 31.0) * 0.8 + fWave(at * 2.1) * 0.2;
    float crack = (1.0 - smoothstep(0.005, 0.008 + p * 0.55, abs(way - 0.5))) * cut(v, least - 0.13, 0.03) * (1.0 - smoothstep(0.03, 0.14, p));
    return inked(c, 0.8 * max(rim, crack * 0.8));
  }`,
  checker: /* glsl */ `
  // light and dark in turns, as much of either as there is in a pixel
  float squares(float x, float f) { f = max(f, 1.0e-4); vec2 q = vec2(x - f * 0.5, x + f * 0.5) * 0.5; vec2 s = abs(fract(q) - 0.5); return mix((s.x - s.y) * 4.0 / f, 0.0, smoothstep(0.5, 1.0, f)); }
  vec3 fChecker(vec3 b, vec2 at, vec2 px, float wear) {
    float k = 0.5 + 0.5 * squares(at.x, px.x) * squares(at.y, px.y), near = 1.0 - smoothstep(0.14, 0.45, max(px.x, px.y));
    float one = fHash(floor(at));
    vec3 c = mix(deeper(b, 1.0) * 0.72, paler(b, 0.35), k);
    c = mix(c, one < 0.14 ? deeper(c, 0.25) : one > 0.9 ? paler(c, 0.4) : c, near);
    vec2 o = fract(at);
    float p = max(px.x, px.y), glint = one > 0.55 && one < 0.72 ? cover((o.x - o.y * 0.6 - 0.3) * 0.86, 0.045, p) * cut(o.y, 0.55, p) * (1.0 - cut(o.y, 0.8, p)) : 0.0;
    c = paler(c, 1.4 * glint * near);
    return inked(c, 0.55 * max(pulse(at.x, 0.028, px.x), pulse(at.y, 0.028, px.y)));
  }`,
  hex: /* glsl */ `
  vec3 fHex(vec3 b, vec2 at, vec2 px, float wear) {
    float S = 0.5, p = max(px.x, px.y) / S, near = 1.0 - smoothstep(0.12, 0.42, p);
    vec2 q = at / S, r = vec2(1.0, 1.7320508), a = mod(q, r) - r * 0.5, e = mod(q + r * 0.5, r) - r * 0.5;
    vec2 o = dot(a, a) < dot(e, e) ? a : e, id = floor((q - o) * 2.0 / r + 0.5);
    float d = 0.5 - max(abs(o.x), dot(abs(o), vec2(0.5, 0.8660254))), one = fHash(id + 2.0);
    vec3 c = mod(id.x + 3.0 * id.y, 12.0) < 1.0 ? deeper(b, 0.9) : one < 0.14 ? deeper(b, 0.24) : one > 0.88 ? paler(b, 0.7) : b;
    return mix(deeper(b, 0.2), inked(c, 0.62 * cover(d, 0.07, p)), near);
  }`,
  tile: /* glsl */ `
  vec3 fTile(vec3 b, vec2 at, vec2 px, float wear) {
    vec2 q = at / 0.5, f = px / 0.5, id = floor(q), o = fract(q);
    float p = max(f.x, f.y), one = fHash(id + 2.0), near = 1.0 - smoothstep(0.14, 0.45, p);
    vec3 c = mix(b, one < 0.1 ? deeper(b, 0.26) : one > 0.86 ? paler(b, 0.7) : b, near);
    // glazed: a few of them have the window in them
    float d = (o.x - (1.0 - o.y) * 0.62 - 0.02) * 0.85;
    if (fWave(id * 0.21) + 0.4 * one > 0.72) c = paler(c, 1.6 * near * max(cover(d, 0.1, p), cover(d - 0.14, 0.035, p)) * cut(o.y, 0.24, p) * (1.0 - cut(o.y, 0.82, p)));
    return mix(c, deeper(b, 1.0) * 0.8, 0.8 * max(pulse(q.x, 0.06, f.x), pulse(q.y, 0.06, f.y)));
  }`,
  paper: /* glsl */ `
  // printed in one ink on wallpaper, a tone away from the ground
  vec3 fPaper(vec3 b, vec2 at, vec2 px, float wear) {
    float p = max(px.x, px.y), near = 1.0 - smoothstep(0.1, 0.4, p);
    if (wear > 1.5 && wear < 2.5) return deeper(paler(b, 0.35 * pulse(at.x / 0.9, 0.5, px.x / 0.9)), 0.6 * max(pulse(at.x / 0.9 + 0.31, 0.03, px.x / 0.9), pulse(at.x / 0.9 - 0.31, 0.03, px.x / 0.9)));
    if (wear > 2.5) {
      // rows of fans, each over the seam of two below it
      vec2 q = at / vec2(1.0, 0.5);
      float row = floor(q.y), best = 9.0;
      for (int i = 0; i < 3; i++) {
        float r = row - float(i);
        vec2 o = vec2(fract(q.x + 0.5 * mod(r, 2.0)) - 0.5, (q.y - r) * 0.5);
        float l = length(o);
        if (l < 0.5) best = l;
      }
      float ink_ = max(max(cover(best - 0.49, 0.035, p), cover(best - 0.36, 0.022, p)), max(cover(best - 0.24, 0.022, p), 1.0 - cut(best, 0.1, p)));
      return mix(b, deeper(b, 1.0), 0.75 * mix(0.16, ink_, near));
    }
    vec2 S = vec2(0.9, 1.1);
    float col = floor(at.x / S.x);
    vec2 q = vec2(at.x / S.x, at.y / S.y + 0.5 * mod(col, 2.0)), id = floor(q), o = (fract(q) - 0.5) * S;
    if (wear < 0.5) {
      // stars of two sizes, and a dot between them
      float r = fHash(id + 3.0) > 0.45 ? 0.19 : 0.11, d = sqrt(abs(o.x)) + sqrt(abs(o.y)) - sqrt(r);
      vec2 dot_ = o - vec2(0.27, 0.3) * sign(fHash(id + 8.0) - 0.5);
      float on = max(1.0 - smoothstep(-p * 1.4, p * 1.4, d), 1.0 - cut(length(dot_), 0.028, p));
      return mix(b, vec3(1.0, 0.93, 0.7) * max(0.75, max(b.r, max(b.g, b.b))), 0.85 * mix(0.05, on, near));
    }
    // a sprig: a stem that bends, three pairs of leaves and a bud
    float x = o.x - 0.05 * sin(o.y * 6.0 + 3.0 * mod(col, 2.0)), on = cover(x, 0.022, px.x) * (1.0 - cut(abs(o.y), 0.36, p));
    for (int i = 0; i < 3; i++) {
      vec2 l = vec2(abs(x) - 0.12 + 0.02 * float(i), o.y + 0.2 - 0.2 * float(i));
      l = vec2(l.x * 0.78 + l.y * 0.62, l.y * 0.78 - l.x * 0.62);
      on = max(on, 1.0 - cut(length(l * vec2(1.0, 2.3)), 0.125 - 0.018 * float(i), p));
    }
    vec3 c = mix(b, deeper(b, 1.0) * 0.86, 0.8 * mix(0.14, on, near));
    return mix(c, vec3(0.88, 0.52, 0.4), 0.8 * near * (1.0 - cut(length(vec2(x, o.y - 0.4)), 0.055, p)));
  }`,
  plates: /* glsl */ `
  vec3 fPlates(vec3 b, vec2 at, vec2 px, float wear) {
    vec2 S = vec2(4.0, 2.6);
    float row = floor(at.y / S.y), x = at.x / S.x + 0.5 * mod(row, 2.0), p = max(px.x, px.y);
    vec2 id = vec2(floor(x), row), o = vec2(fract(x), fract(at.y / S.y)) * S, side = min(o, S - o);
    float one = fHash(id + 2.0), near = 1.0 - smoothstep(0.3, 1.0, p);
    vec3 c = mix(b, one < 0.24 ? deeper(b, 0.3) : one > 0.8 ? paler(b, 0.55) : b, near);
    // a sheen that runs across all of them
    float sheen = fract((at.x + at.y * 0.8) / 9.0 + 0.1 * fHash(vec2(row, 4.0)));
    c = paler(c, 0.5 * (cut(sheen, 0.2, p / 9.0) * (1.0 - cut(sheen, 0.34, p / 9.0)) + cut(sheen, 0.38, p / 9.0) * (1.0 - cut(sheen, 0.41, p / 9.0))));
    c = deeper(c, 0.6 * ticks(at, px, vec2(1.9, 0.8), 0.14 + 0.1 * wear, 0.02));
    // rivets, a hand's width apart
    vec2 n = (S - 0.32) / floor((S - 0.32) / 0.52), g = abs(fract((o - 0.16) / n + 0.5) - 0.5) * n;
    vec2 w = (fract((o - 0.16) / n + 0.5) - 0.5) * n;
    float on = side.x < 0.3 || side.y < 0.3 ? 1.0 : 0.0, r = length(g), seen = on * (1.0 - smoothstep(0.03, 0.1, p));
    c = mix(c, w.y > 0.0 ? paler(b, 1.2) : deeper(b, 0.4), seen * (1.0 - cut(r, 0.055, p)));
    c = inked(c, 0.7 * seen * cover(r - 0.062, 0.024, p) * (w.y > 0.02 ? 0.4 : 1.0));
    if (wear > 0.5) c = mix(c, vec3(0.32, 0.1, 0.035), near * cut(fWave(at * vec2(1.1, 0.28)) * 0.7 + 0.3 * fWave(at * 2.4) + 0.3 * exp(-side.y * 3.0), 1.02 - 0.12 * wear, 0.02 + p * 0.4));
    float seam = max(cover(side.x, 0.055, px.x), cover(side.y, 0.055, px.y));
    c = paler(c, 0.8 * near * cover(S.y - o.y - 0.06, 0.05, px.y));
    return inked(c, 0.85 * seam * (0.4 + 0.6 * near));
  }`,
  corrugated: /* glsl */ `
  vec3 fCorrugated(vec3 b, vec2 at, vec2 px, float wear) {
    float S = 0.3, q = at.x / S, u = fract(q), f = px.x / S, near = 1.0 - smoothstep(0.14, 0.46, f);
    float col = floor(at.x / 2.7 + 1.0e-4), over = at.y / 7.0 + 0.5 * fHash(vec2(col, 2.0)), one = fHash(vec2(col, floor(over)));
    vec3 c = one < 0.22 ? deeper(b, 0.26) : one > 0.8 ? paler(b, 0.4) : b;
    if (wear > 0.5) {
      float v = fWave(vec2(at.x * 2.4, at.y * 0.34) + 5.0) * 0.6 + fWave(at * vec2(0.3, 0.4)) * 0.4 + 0.24 * exp(-fract(over) * 9.0);
      c = mix(c, mix(vec3(0.4, 0.135, 0.045), b, 0.16), cut(v, 0.92 - 0.12 * wear, 0.03 + px.x * 0.6));
    }
    c = paler(c, 0.8 * mix(0.2, cut(u, 0.12, f) * (1.0 - cut(u, 0.34, f)), near));
    c = deeper(c, 0.85 * mix(0.36, cut(u, 0.58, f) * (1.0 - cut(u, 0.94, f)), near));
    float seam = pulse(over, 0.012, px.y / 7.0);
    return inked(c, max(0.5 * pulse(q, 0.07, f), 0.8 * seam));
  }`,
  bark: /* glsl */ `
  vec3 fBark(vec3 b, vec2 at, vec2 px, float wear) {
    float q = (at.x + 0.34 * (fWave(at * vec2(0.7, 0.55)) - 0.5) + 0.1 * fWave(at * 2.2)) / 0.42, f = px.x / 0.42 + px.y * 0.2, i = floor(q + 0.5);
    float near = 1.0 - smoothstep(0.14, 0.46, f), press = fWave(vec2(i * 5.3, at.y * 0.55));
    vec3 c = mix(b, oneOf(b, fHash(vec2(floor(q), floor(at.y * 0.4 + fHash(vec2(floor(q), 1.0))))), 0.6), near);
    c = paler(c, 0.6 * near * pulse(q - 0.2, 0.12, f) * step(0.45, press));
    c = deeper(c, 0.6 * ticks(at, px, vec2(0.36, 0.5), 0.3, 0.03));
    return inked(c, 0.85 * mix(0.08, pulse(q, 0.06 + 0.2 * press, f) * smoothstep(0.24, 0.36, press), near));
  }`,
  thatch: /* glsl */ `
  vec3 fThatch(vec3 b, vec2 at, vec2 px, float wear) {
    float near = 1.0 - smoothstep(0.1, 0.4, max(px.x / 0.5, px.y / 1.5));
    float y = at.y / 1.5 + 0.1 * fHash(vec2(floor(at.x / 0.13), 3.0)) + 0.16 * fWave(vec2(at.x * 0.9, 2.0)), row = floor(y), v = fract(y);
    vec3 c = mix(b, oneOf(b, fHash(vec2(floor(at.x / 0.4 + row * 0.37), row)), 0.55), near);
    c = deeper(c, near * ticks(at.yx + vec2(row * 0.7, 0.0), px.yx, vec2(1.3, 0.07), 0.45, 0.014));
    c = paler(c, 0.6 * near * ticks(at.yx + vec2(4.0 + row, 0.03), px.yx, vec2(1.1, 0.13), 0.2, 0.022));
    c = deeper(c, 0.75 * mix(0.2, cut(v, 0.8, px.y / 1.5), near));
    return inked(c, 0.75 * mix(0.05, cover(v - 0.02, 0.055, px.y / 1.5), near));
  }`,
  strata: /* glsl */ `
  vec3 fStrata(vec3 b, vec2 at, vec2 px, float wear) {
    float y = at.y + 2.3 * fWave(vec2(at.x * 0.055, at.y * 0.06)) + 0.35 * fWave(at * vec2(0.4, 0.5)), all = floor(y / 5.6), v = y - all * 5.6;
    vec4 up = vec4(1.9, 2.6, 4.7, 5.6);
    float k = v < up.x ? 0.0 : v < up.y ? 1.0 : v < up.z ? 2.0 : 3.0, id = all * 4.0 + k;
    vec2 ends = v < up.x ? vec2(0.0, up.x) : v < up.y ? up.xy : v < up.z ? up.yz : up.zw;
    float one = fHash(vec2(id, 3.0)), p = px.y + 0.1 * px.x, near = 1.0 - smoothstep(0.25, 0.9, p), d = min(v - ends.x, ends.y - v);
    vec3 c = one < 0.3 ? deeper(b, 0.55) : one < 0.55 ? b * vec3(1.06, 0.9, 0.82) : one > 0.8 ? paler(b, 0.9) : b;
    c = mix(b, c, 0.35 + 0.65 * near);
    c = deeper(c, 0.55 * near * (1.0 - cut(ends.y - v, 0.2, p)));
    c = deeper(c, 0.7 * near * ticks(at, px, vec2(2.6, 0.5), 0.3, 0.035));
    float press = fWave(vec2(at.x * 0.23, floor(id + (v - ends.x < ends.y - v ? 0.0 : 1.0)) * 2.7));
    return inked(c, 0.85 * near * cover(d, 0.03 + 0.13 * press, p) * smoothstep(0.34, 0.44, press));
  }`,
  concrete: /* glsl */ `
  vec3 fConcrete(vec3 b, vec2 at, vec2 px, float wear) {
    vec2 S = vec2(4.0, 2.7), q = at / S, id = floor(q), o = fract(q) * S, side = min(o, S - o);
    float p = max(px.x, px.y), one = fHash(id + 2.0), near = 1.0 - smoothstep(0.3, 1.0, p);
    vec3 c = mix(b, one < 0.24 ? deeper(b, 0.2) : one > 0.78 ? paler(b, 0.45) : b, near);
    // what the boards left behind, and where the rods went through
    c = deeper(c, 0.4 * ticks(at, px, vec2(2.4, 0.42), 0.3, 0.022));
    vec2 w = vec2(abs(o.x - S.x * 0.5) - 1.1, o.y - S.y * 0.5);
    float r = length(w), seen = 1.0 - smoothstep(0.05, 0.16, p);
    c = inked(c, seen * 0.7 * (1.0 - cut(r, 0.06, p)));
    c = deeper(c, seen * 0.42 * (1.0 - cut(abs(w.x), 0.035 + 0.03 * fHash(id), p)) * step(w.y, 0.0) * (1.0 - cut(-w.y, 0.3 + 0.7 * fHash(id + 7.0), p)));
    if (wear > 0.5) {
      float way = fWave(at * vec2(0.24, 0.3) + 11.0) * 0.8 + fWave(at * 1.3) * 0.2;
      c = inked(c, 0.7 * (1.0 - smoothstep(0.003, 0.006 + p * 0.3, abs(way - 0.5))) * cut(fWave(at * 0.11 + 4.0), 0.78 - 0.12 * wear, 0.03) * (1.0 - smoothstep(0.06, 0.25, p)));
    }
    float seam = max(cover(side.x, 0.05, px.x), cover(side.y, 0.05, px.y));
    c = paler(c, 0.6 * near * cover(side.y - 0.06, 0.05, px.y));
    return mix(c, inked(c, 0.6), seam);
  }`,
  wood: /* glsl */ `
  vec3 fWood(vec3 b, vec2 at, vec2 px, float wear) {
    float near = 1.0 - smoothstep(0.03, 0.14, px.x), wavy = at.x + 0.06 * sin(at.y * 0.7) + 0.05 * fWave(at * vec2(0.8, 0.6));
    vec3 c = deeper(b, 0.5 * near * cut(fWave(vec2(wavy * 3.4, at.y * 0.13)), 0.6, 0.02 + px.x * 2.0));
    c = deeper(c, 0.85 * near * ticks(vec2(at.y, wavy), px.yx, vec2(2.3, 0.12), 0.36 + 0.06 * wear, 0.02));
    c = paler(c, 0.7 * near * ticks(vec2(at.y + 9.0, wavy + 0.05), px.yx, vec2(3.1, 0.2), 0.2, 0.022));
    return inked(c, 0.75 * near * ticks(vec2(at.y + 5.0, wavy), px.yx, vec2(3.7, 0.42), 0.16 + 0.12 * wear, 0.035));
  }`,
}
/** What is done to each of them afterwards. */
const finished = (kinds: readonly Finish[]) => /* glsl */ `
  vec3 finished(vec3 b, vec2 at, vec2 dx, vec2 dy, int code) {
    float size = ${`float[${SIZES.length}](${SIZES.map((v) => v.toFixed(2)).join(', ')})`}[(code >> 5) & 7], wear = float((code >> 8) & 3);
    int kind = code & 31;
    vec2 foot = at;
    at /= size;
    vec2 px = max(vec2(length(vec2(dx.x, dy.x)), length(vec2(dx.y, dy.y))) / size, 1.0e-4);
    vec3 c = b;
    ${kinds.map((k) => `if (kind == ${FINISHES[k][0]}) c = f${k[0].toUpperCase()}${k.slice(1)}(b, at, px, wear);`).join('\n    else ')}
    // what years do to a wall: patches that one still sees from the next hill, and streaks that run down from them
    float p = max(px.x, px.y);
    if (wear > 0.5 && kind != 21) {
      float old = fWave(at * vec2(0.085, 0.12) + 50.0) * 0.7 + fWave(at * vec2(0.36, 0.24)) * 0.3, soft = 0.008 + p * 0.12;
      c = deeper(c, (0.1 + 0.09 * wear) * cut(old, 0.62 - 0.03 * wear, soft));
      c = paler(c, 0.3 * (1.0 - cut(old, 0.3, soft)));
      if (wear > 1.5) c = deeper(c, 0.3 * cut(fWave(vec2(at.x * 0.8, at.y * 0.055) + 13.0) * 0.75 + fWave(vec2(at.x * 2.9, at.y * 0.16)) * 0.25, 0.68, 0.02 + p * 0.4));
    }
    if (code >= 1024) {
      float m = fWave(foot * 0.42 + 90.0) * 0.55 + fWave(foot * vec2(1.7, 2.1)) * 0.3 + fWave(foot * 5.0) * 0.15 - 0.05 - 0.075 * max(foot.y, 0.6), soft = 0.012 + p * 0.3;
      vec3 green = mix(vec3(0.17, 0.27, 0.06), b, 0.12);
      c = mix(c, green * (m > 0.52 ? 1.3 : 0.86), cut(m, 0.44, soft));
      c = inked(c, 0.55 * (1.0 - smoothstep(0.008 + p * 0.1, 0.02 + p * 0.4, abs(m - 0.435))) * (1.0 - smoothstep(0.08, 0.3, p)));
    }
    return c;
  }`
/** What comes before `main`. */
const before = (kinds: readonly Finish[]) => `${PARS}
  #ifdef USE_COLOR_ALPHA
  ${COURSES}
  ${kinds.map((k) => KINDS[k]).join('')}
  ${finished(kinds)}
  #endif`
/** What goes where the color is known. It takes the light of a lit room along with it, and leaves alone what shines. */
const PAINTED = /* glsl */ `
  #ifdef USE_COLOR_ALPHA
    if (finishCode >= 0) diffuseColor.a = opacity;
    {
      vec2 finishX = dFdx(finishAt), finishY = dFdy(finishAt);
      if (finishCode > 0 && (vColor.r < 2.0 || vColor.r > 10.0) && vColor.r < 14.5) {
        vec3 finishFrom = diffuseColor.rgb;
        diffuseColor.rgb = finished(finishFrom, finishAt, finishX, finishY, finishCode);
        FINISH_GLOW
      }
    }
  #endif`
/**
 * Which finishes one shader knows. All twenty in one took Chrome on Windows four seconds to make ready, since it takes four times as long for one that is
 * twice as long; a sixth of that for one of these. What is often on the same mesh is in the same one, as each of them is drawn by itself (programs.ts).
 */
export const FAMILIES: readonly (readonly Finish[])[] = [
  ['brick', 'plaster', 'clapboard', 'shingles'], // houses
  ['ashlar', 'rubble', 'concrete', 'cobbles'], // what is built of stone
  ['planks', 'wood', 'tile', 'checker', 'hex'], // rooms
  ['tiles', 'scales', 'plates', 'corrugated'], // other roofs, and metal
  ['bark', 'thatch', 'strata', 'paper'], // what grows, and wallpaper
]
const FAMILY = new Uint8Array(32)
for (const [i, all] of FAMILIES.entries()) for (const k of all) FAMILY[FINISHES[k][0]] = i
/** The one that knows a finish, by its number. */
export const familyOf = (code: number) => FAMILY[code & 31]
/** Puts a finish on whatever a material draws. It does nothing in a mesh without one. family: the only ones that it will come across, or else it has to know all of them. */
export function finish(shader: { vertexShader: string; fragmentShader: string }, family = -1) {
  if (!shader.vertexShader.includes('#include <color_vertex>') || !shader.fragmentShader.includes('#include <color_fragment>')) return
  const glows = shader.fragmentShader.includes('totalEmissiveRadiance')
  shader.vertexShader = shader.vertexShader.replace('void main() {', `${FINISH_VERTEX[0]}\nvoid main() {`).replace('#include <color_vertex>', `#include <color_vertex>\n${FINISH_VERTEX[1]}`)
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${before(FAMILIES[family] ?? FAMILIES.flat())}\nvoid main() {`)
    .replace('#include <color_fragment>', `#include <color_fragment>\n${PAINTED.replace('FINISH_GLOW', glows ? 'totalEmissiveRadiance *= diffuseColor.rgb / max(finishFrom, vec3(0.002));' : '')}`)
}
