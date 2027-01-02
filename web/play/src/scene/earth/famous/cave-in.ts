/**
 * What there is of the cave on Sulawesi only when somebody is near: the water that holds the towers upside down, the rice, the two rooms, and
 * the hands. Those come up for whoever puts out the large light and waits. The numbers are in rules/places/cave.ts.
 */
import * as T from 'three'
import { bones, CAVE, DARK, DAY, daylit, drift, HANDS, type Hand, type Hollow, inCave, inDark, lead, MAIN, MOUTH, mouthAt, onTower, painted, MARKED, MARKS, PASSAGE, PICTURE, PIT, PLOTS, roofAt, SHAPES, side, spread, strokes, through, TO_SEE, TUBE, WATER } from '@/rules/places/cave'
import { wants } from '@/rules/story/story'
import { daylight } from '@/scene/light/daylight'
import type { Set } from '@/game/work/hunt'
import { still } from '@/scene/earth/land'
import { LIGHTS } from '@/state/lights'
import { type Corner, pen, Solid } from '@/engine/paint/solid'
import { did, story } from '@/state/story'
import { scrap } from '@/scene/space/surface'
import { Kit } from '@/scene/earth/landmarks'
import { lay } from './carve'
import { marosFar } from './cave'

const { sin, cos, PI, abs, hypot, max, min, floor } = Math
const paint = (c: string) => new T.Color(c)
const dot = (n: number) => { const v = sin(n * 127.1) * 43758.5453; return v - floor(v) }

// ---------- light ----------
/** All that there is in there: what is left of the day, the large light, and the small one. In steps, as everywhere. */
const LIGHT = /* glsl */ `
uniform vec3 caveDay;
uniform float caveLarge, caveSmall;
varying vec3 vEye;
varying float vSky;
float stairs(float x) { float w = min(0.5, fwidth(x) * 0.9 + 0.001); return floor(x) + smoothstep(0.5 - w, 0.5 + w, fract(x)); }
vec3 caveLight() {
  vec3 facing = normalize(cross(dFdx(vEye), dFdy(vEye)));
  float far = length(vEye);
  float up = dot(facing, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  vec3 sum = vec3(0.030, 0.026, 0.046) + caveDay * (stairs(vSky * 6.0) / 6.0) * (0.86 + 0.14 * step(0.4, up));
  float toMe = 0.72 + 0.28 * step(0.45, dot(facing, -vEye / far));
  float middle = -vEye.z / far;
  float soft = fwidth(middle) + 0.0005;
  float beam = 0.32 * smoothstep(0.86 - soft, 0.86 + soft, middle) + 0.68 * smoothstep(0.915 - soft, 0.915 + soft, middle);
  sum += caveLarge * vec3(1.0, 0.97, 0.88) * beam * toMe * (stairs(5.0 / (1.0 + far * far / 1600.0)) / 5.0);
  // the small one is held low, on the right
  vec3 lamp = vEye - vec3(0.5, -0.9, -0.8);
  float close = 1.0 / (1.0 + dot(lamp, lamp) / 52.0);
  sum += caveSmall * vec3(1.0, 0.74, 0.46) * (stairs(close * 7.0) / 7.0) * (0.8 + 0.2 * step(0.35, dot(facing, -normalize(lamp))));
  return sum;
}
`
type Shine = { caveDay: { value: T.Color }; caveLarge: { value: number }; caveSmall: { value: number } }
function lit(m: T.MeshBasicMaterial, u: Shine, name: string, head = '', body = '') {
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u)
    shader.vertexShader = shader.vertexShader.replace('void main() {', `attribute float sky;\nvarying vec3 vEye;\nvarying float vSky;\n${head && 'attribute vec3 mark;\nvarying vec3 vMark;\nvarying vec2 vAt;\n'}void main() {\n  vSky = sky;${head && '\n  vMark = mark;\n  vAt = uv;'}`).replace('#include <project_vertex>', '#include <project_vertex>\n  vEye = mvPosition.xyz;')
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${LIGHT}${head}void main() {`).replace('#include <color_fragment>', `#include <color_fragment>\n${body}\n  diffuseColor.rgb *= caveLight();`)
  }
  m.customProgramCacheKey = () => `cave ${name}`
  return still(m)
}

// ---------- rock ----------
type Bit = { at: Corner; f: number }
/** A triangle without what lies below zero. */
function cut(s: Solid, three: Bit[], c: T.Color) {
  if (three.every((b) => b.f < 0)) return
  const out: Corner[] = []
  three.forEach((p, i) => {
    const q = three[(i + 1) % 3]
    if (p.f >= 0) out.push(p.at)
    if (p.f >= 0 !== q.f >= 0) { const k = p.f / (p.f - q.f); out.push([0, 1, 2].map((n) => p.at[n] + (q.at[n] - p.at[n]) * k) as Corner) }
  })
  for (let i = 1; i + 1 < out.length; i++) s.triangles([out[0], out[i], out[i + 1]], c)
}
const [ROCK, PALE, SMOOTH, SMOKED, SOOT, SOIL, SAND, CHALK] = ['#c2b69f', '#cfc3a9', '#c4b698', '#6b5f59', '#352f30', '#9a8564', '#b09b75', '#dcd4c1'].map(paint)
/** The angles that a room is drawn at: many along the wall that matters, as what is painted there has to lie on it. */
function angles(h: Hollow) {
  const even = (from: number, to: number, n: number) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / n)
  if (h.id === 'day') return even(0, 2 * PI, 66)
  return [...even(0, PI * 0.56, 16), ...Array.from({ length: 78 }, (_, i) => { const [x, , z] = painted(-27 + (54 * i) / 77, 5); return Math.atan2(x - h.x, z - h.z) }).map((a) => (a < 0 ? a + 2 * PI : a)), ...even(PI * 1.44, 2 * PI, 16)].sort((a, b) => a - b).filter((a, i, l) => !i || a - l[i - 1] > 0.004)
}
function room(s: Solid, h: Hollow) {
  const all = angles(h)
  const rows = h.id === 'dark' ? 15 : 11
  /** How it is painted, as two borders: over the first it is bare rock, under the second it is black, or chalk. */
  const tones = ([x, y, z]: Corner): [number, number] => {
    const n = drift(x / 6 + h.seed, y / 4 + z / 6) + 0.4 * drift(x / 2.2, y / 2 + z / 2.4)
    if (h.id === 'dark') return [0.5 - n, 0.85 - n]
    // somebody else's fire has made the roof black
    const black = (y - CAVE - 13) / 9 + 0.55 * n - hypot(x - 7, z + 263) / 46
    return [-black, 0.28 - black]
  }
  const paints = h.id === 'dark' ? [PALE, SMOOTH, CHALK] : [ROCK, SMOKED, SOOT]
  const angle = (i: number) => all[i % all.length]
  /** One surface of it, by rows. */
  const lay_ = (high: number, at: (i: number, j: number) => Corner, hole: (i: number, p: Corner) => number, color: (tone: number) => T.Color, tone: (p: Corner) => [number, number]) => {
    const spots: Corner[] = []
    for (let j = 0; j <= high; j++) for (let i = 0; i <= all.length; i++) spots.push(at(i, j))
    lay(s, { wide: all.length, high, at: spots, way: spots }, (_i, _j, _m, t, kind) => (kind ? null : color(t)), (p) => p, null, (n) => [...tone(spots[n]), hole(n % (all.length + 1), spots[n])])
  }
  const wall = (i: number, j: number) => side(h, angle(i), j / rows)
  lay_(rows, wall, (i, p) => through(h, angle(i), p[1] - CAVE), (t) => paints[t], tones)
  lay_(6, (i, j) => roofAt(h, angle(i), 1 - j / 6), () => 9, (t) => paints[t], tones)
  lay_(5, (i, j) => { const [x, , z] = side(h, angle(i), 0); const q = (5 - j) / 5; const k = q * (j ? 1 : 1.04); const [u, w] = [h.x + (x - h.x) * k, h.z + (z - h.z) * k]; return [u, CAVE + 0.07 + (j && j < 5 ? 0.06 * (1 + drift(u / 3, w / 3)) : 0), w] }, () => 9, (t) => (t ? SOIL : SAND), ([x, , z]) => [drift(x / 7, z / 7) + 0.2, 9])
  // where it stands on its floor
  for (let i = 0; i < all.length; i++) {
    const [p, q] = [wall(i, 0), wall(i + 1, 0)]
    if (through(h, angle(i), 0) > 0 && through(h, angle(i + 1), 0) > 0) s.line([p[0], CAVE + 0.12, p[2]], [q[0], CAVE + 0.12, q[2]])
  }
  // what hangs from the roof, and what grew up under it
  for (let i = 0; i < (h.id === 'dark' ? 26 : 20); i++) {
    const [a, q] = [dot(i * 3.3 + h.seed) * 2 * PI, 0.25 + 0.68 * Math.sqrt(dot(i * 7.7 + h.seed))]
    const [x, y, z] = roofAt(h, a, q)
    // nothing hangs in front of the wall that one has come for
    if (h.id === 'dark' && z < h.z - 3) continue
    const long = 0.8 + 2.6 * dot(i * 1.9) ** 2
    s.add(new T.ConeGeometry(0.22 + long * 0.1, long, 6).rotateX(PI).translate(x, y - long / 2 + 0.25, z), h.id === 'dark' ? CHALK : i % 3 ? SOOT : ROCK, 50)
  }
}
function passage(s: Solid) {
  // round corners
  const line = new T.CatmullRomCurve3(PASSAGE.map(([x, z]) => new T.Vector3(x, 0, z))).getSpacedPoints(16)
  const outside = ([x, y, z]: Corner) => min(...[DAY, DARK].map((h) => { const [u, w] = [x - h.x, z - h.z]; const k = max(0, min(1, (y - CAVE) / (h.high * 0.74))); const [p, , q] = side(h, Math.atan2(u, w), k); return hypot(u, w) - hypot(p - h.x, q - h.z) })) - 0.08
  const [half, high] = [TUBE.half + 0.5, TUBE.high + 0.5]
  const ring = (i: number, j: number): Bit => {
    const [a, b] = [line[max(0, i - 1)], line[min(line.length - 1, i + 1)]]
    const l = hypot(b.x - a.x, b.z - a.z)
    const [nx, nz] = [-(b.z - a.z) / l, (b.x - a.x) / l]
    const t = (j / 11) * PI
    const wide = half * (1 + 0.09 * drift(i * 0.8, j)) * Math.sign(cos(t)) * abs(cos(t)) ** 0.5
    const at: Corner = [line[i].x + nx * wide, CAVE + 0.05 + high * abs(sin(t)) ** 0.8 * (1 + 0.05 * drift(i, j * 0.9)), line[i].z + nz * wide]
    return { at, f: outside(at) }
  }
  for (let i = 0; i + 1 < line.length; i++) for (let j = 0; j < 12; j++) {
    const q = j < 11 ? [ring(i, j), ring(i + 1, j), ring(i + 1, j + 1), ring(i, j + 1)] : [ring(i, 11), ring(i + 1, 11), ring(i + 1, 0), ring(i, 0)]
    const c = j === 11 ? SOIL : ROCK
    cut(s, [q[0], q[1], q[2]], c), cut(s, [q[0], q[2], q[3]], c)
  }
}
/** The thickness of the rock at the mouth, from the outside to the first room. */
function lip(s: Solid) {
  const edge = Array.from({ length: 41 }, (_, i): [number, number] => {
    const t = -0.12 + ((PI + 0.24) * i) / 40
    let [a, b] = [0, 40]
    for (let n = 0; n < 18; n++) { const m = (a + b) / 2; if (mouthAt(-1.5 + cos(t) * m, CAVE + 1 + sin(t) * m) < 0.35) a = m; else b = m }
    return [-1.5 + cos(t) * a, CAVE + 1 + sin(t) * a]
  })
  const out = ([x, y]: [number, number]): Corner => { let a = Math.atan2(x, 100); for (let n = 0; n < 4; n++) a += (x - onTower(MAIN, a, y)[0]) / 100; return [x, y, onTower(MAIN, a, y)[2] - 0.05] }
  const back = ([x, y]: [number, number]): Corner => [x, y, DAY.z + DAY.b - 7]
  edge.slice(1).forEach((q, i) => { const p = edge[i]; const c = i % 3 ? ROCK : PALE; s.triangles([out(p), out(q), back(q), out(p), back(q), back(p)], c) })
}
/** What hangs in the mouth, where the water comes down: long ones at the sides, and none in the way of the view. */
function teeth(s: Solid) {
  for (let i = 0; i < 15; i++) {
    const x = -1.5 + (i % 2 ? 1 : -1) * (24 - 19 * dot(i * 3.7 + 1))
    let y = CAVE + 6
    while (mouthAt(x, y) < 0.5 && y < CAVE + 30) y += 0.4
    const long = 1.4 + 6 * dot(i * 4.3) ** 1.5
    s.add(new T.ConeGeometry(0.5 + long * 0.13, long + 3, 7).rotateX(PI).rotateY(i).translate(x, y - long / 2 + 1.5, MOUTH.z - 2 - dot(i * 2.3) * 4), i % 3 ? PALE : ROCK, 50)
  }
}
/** Stones around old ashes, shells that somebody ate the inside of, and rocks to sit on. */
function hearth(s: Solid) {
  const [x, z] = [7, -263]
  s.add(new T.CylinderGeometry(1.5, 1.7, 0.16, 12).translate(x, CAVE + 0.16, z), paint('#5a5352'), 60)
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI; s.add(new T.IcosahedronGeometry(0.42 + 0.16 * dot(i), 0).scale(1.2, 0.8, 1).rotateY(i).translate(x + cos(a) * 1.9, CAVE + 0.28, z + sin(a) * 1.9), i % 2 ? SOOT : ROCK, 30) }
  for (let i = 0; i < 4; i++) s.add(new T.CylinderGeometry(0.1, 0.13, 1.9, 6).rotateZ(PI / 2).rotateY(i * 0.8).translate(x, CAVE + 0.36, z), SOOT, 60)
  for (let i = 0; i < 60; i++) { const [a, r] = [dot(i * 1.7) * 2 * PI, 2.4 * Math.sqrt(dot(i * 3.1))]; s.add(new T.ConeGeometry(0.12, 0.34, 5).rotateZ(1.3).rotateY(i).translate(16.5 + cos(a) * r, CAVE + 0.16 + 0.34 * max(0, 1 - r / 2.4), -268 + sin(a) * r), i % 4 ? CHALK : SAND, 60) }
  for (const [u, w, r, n] of [[-15, -249, 2, 1], [17, -250, 1.6, 2], [1.5, -271, 1.3, 3], [-19, -260, 1.5, 4], [-88, -306, 1.8, 5], [-50, -304, 1.4, 6], [-92, -318, 1.2, 7]]) s.add(new T.IcosahedronGeometry(r, 0).scale(1.3, 0.75, 1).rotateY(n).translate(u, CAVE + r * 0.35, w), n % 2 ? ROCK : PALE, 40)
}
function rooms() {
  const s = new Solid()
  room(s, DAY)
  room(s, DARK)
  passage(s)
  hearth(s)
  lip(s)
  teeth(s)
  const m = s.arrays()
  const sky = new Float32Array(m.points.length / 3)
  for (let i = 0; i < sky.length; i++) {
    const [x, y, z] = [m.points[i * 3], m.points[i * 3 + 1], m.points[i * 3 + 2]]
    // the roof gets less than the floor
    sky[i] = daylit(x, z) * (1 - 0.3 * max(0, min(1, (y - CAVE - 9) / 18)) * +(z < MOUTH.z - 3))
  }
  return { faces: new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(m.points, 3)).setAttribute('color', new T.BufferAttribute(m.colors, 3)).setAttribute('sky', new T.BufferAttribute(sky, 1)), edges: new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(m.edges, 3)) }
}

// ---------- hands ----------
const CELL = 256
/** How far everything is from the edge of a hand, for eight kinds of them, from a stroke of the picture, and from one of the marks under it. */
function sheet() {
  const [wide, high] = [CELL * 8, CELL * 2]
  const all = new Uint8Array(wide * high)
  const code = (d: number) => max(0, min(255, Math.round(((d + 0.15) / 0.65) * 255)))
  const put = (d: Float32Array, n: number, x0: number, y0: number, by: number) => { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) all[(y0 + j) * wide + x0 + i] = code(d[j * n + i] * by) }
  const step = 2.1 / CELL
  SHAPES.forEach((shape, n) => put(spread(bones(shape), CELL, -1.05 + step / 2, -0.75 + step / 2, step, 0.5), CELL, (n % 4) * CELL, floor(n / 4) * CELL, 1))
  put(spread(strokes(), CELL * 2, -1 + 0.5 / CELL, -1 + 0.5 / CELL, 1 / CELL, 0.25), CELL * 2, CELL * 4, 0, 2)
  put(spread(strokes(MARKED), CELL * 2, -1 + 0.5 / CELL, -1 + 0.5 / CELL, 1 / CELL, 0.25), CELL * 2, CELL * 6, 0, 2)
  const t = new T.DataTexture(all, wide, high, T.RedFormat)
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}
const PAINTS: Record<Hand['paint'], string> = { rust: '#9c3f26', red: '#b5502f', dark: '#4a3230', old: '#8d6355' }
const N = 7
type Marked = { x: number; y: number; z: number; id?: string; up: number }
function wallOf() {
  const [at, uv, color, mark, index]: number[][] = [[], [], [], [], []]
  const all: Marked[] = []
  const lay = (s0: number, y0: number, wide: number, high: number, turn: number, flip: boolean, cell: [number, number, number, number], c: T.Color, kind: number, id?: string) => {
    const from = at.length / 3
    const [cs, sn] = [cos((turn * PI) / 180), sin((turn * PI) / 180)]
    const off = 0.06 + all.length * 0.0012
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const [u, v] = [(i / (N - 1) - 0.5) * wide, (j / (N - 1) - 0.5) * high]
      const y = max(0.15, y0 + v * cs - u * sn)
      const p = painted(s0 - (u * cs + v * sn), y)
      at.push(p[0], p[1], p[2] + off)
      const k = flip ? 1 - i / (N - 1) : i / (N - 1)
      uv.push(cell[0] + cell[2] * k, cell[1] + (cell[3] * j) / (N - 1))
      color.push(c.r, c.g, c.b)
      mark.push(0, kind, all.length * 3.7)
      if (i && j) { const n = from + j * N + i; index.push(n - N - 1, n - N, n, n - N - 1, n, n - 1) }
    }
    const [x, y, z] = painted(s0, y0)
    all.push({ x, y, z, id, up: 0 })
  }
  for (const h of HANDS) {
    const n = SHAPES.indexOf(h.shape)
    // its cell is 2.1 hands across, and the middle of that is 0.3 above the wrist
    const w = 2.1 * h.size
    lay(h.s, h.y, w, w, h.turn, !!h.left, [(n % 4) / 8, floor(n / 4) / 2, 1 / 8, 0.5], paint(PAINTS[h.paint]), 0, h.id)
  }
  lay(PICTURE.s, PICTURE.y, PICTURE.wide, PICTURE.high, 0, false, [4 / 8, 0, 2 / 8, 1], paint('#8f3823'), 1, 'picture')
  // only the middle quarter of its square is used
  lay(MARKS.s, MARKS.y, MARKS.wide, MARKS.high, 0, false, [6 / 8, 3 / 8, 2 / 8, 1 / 4], paint('#4a3230'), 2, 'marks')
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)).setAttribute('uv', new T.Float32BufferAttribute(uv, 2)).setAttribute('color', new T.Float32BufferAttribute(color, 3)).setAttribute('mark', new T.Float32BufferAttribute(mark, 3).setUsage(T.DynamicDrawUsage)).setAttribute('sky', new T.Float32BufferAttribute(new Float32Array(at.length / 3), 1))
  g.setIndex(index)
  return { g, all }
}
const SPRAY = /* glsl */ `
uniform sampler2D caveHands;
varying vec3 vMark;
varying vec2 vAt;
float grit(vec2 p) { return fract(sin(dot(floor(p), vec2(127.1, 311.7))) * 43758.5453); }
float cloudy(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(grit(i), grit(i + vec2(1.0, 0.0)), f.x), mix(grit(i + vec2(0.0, 1.0)), grit(i + vec2(1.0, 1.0)), f.x), f.y); }
`
/** A hand that somebody blew paint around, or a stroke of it; and what sixty thousand years have taken off again. */
const BLOWN = /* glsl */ `
  float away = texture2D(caveHands, vAt).r * 0.65 - 0.15;
  float wide = fwidth(away) * 0.8 + 0.0008;
  vec2 grain = vAt * vec2(24.0, 6.0) + vMark.z;
  float shown = clamp(vMark.x, 0.0, 1.0);
  float some;
  if (vMark.y < 0.5) {
    float reach = mix(0.02, 0.25, shown) + 0.2 * (cloudy(grain * 1.1) - 0.5) + 0.06 * (cloudy(grain * 4.0) - 0.5);
    some = smoothstep(-wide, wide, away) * (0.5 * (1.0 - smoothstep(reach - 0.012 - wide, reach + 0.012 + wide, away)) + 0.42 * (1.0 - smoothstep(reach * 0.62 - 0.01 - wide, reach * 0.62 + 0.01 + wide, away)));
    // single drops, further out
    vec2 cell = grain * 9.0;
    float drop = 1.0 - smoothstep(0.24, 0.34, length(fract(cell) - 0.5));
    some = max(some, drop * step(0.66 + (away - reach) * 2.4, grit(cell)) * step(0.0, away) * (1.0 - smoothstep(0.36, 0.44, away)) * 0.7 * shown);
  } else some = (1.0 - smoothstep(-wide, wide, away)) * 0.92;
  // water has come down over one side of the picture, and has taken half of the signs along
  if (vMark.y > 0.5 && vMark.y < 1.5) {
    vec2 p = vec2((vAt.x - 0.5) * 4.0, vAt.y);
    float edge = 0.05 * (cloudy(vec2(p.x * 30.0, p.y * 9.0)) - 0.5);
    float ran = smoothstep(0.7, 0.73, p.x + edge) * (1.0 - smoothstep(0.84, 0.88, p.x + edge)) * (1.0 - smoothstep(0.44, 0.5, p.y + edge)) * smoothstep(0.0, 0.1, p.y);
    some = mix(some, some * 0.1 + 0.16 + 0.1 * cloudy(vec2(p.x * 60.0, p.y * 7.0)), ran);
  }
  // flakes that have come off
  some *= 1.0 - 0.85 * smoothstep(0.70, 0.73, cloudy(grain * 1.1 + 40.0)) * (vMark.y < 0.5 ? 1.0 : 0.5);
  diffuseColor.a = some * smoothstep(0.0, 0.55, shown);
  if (diffuseColor.a < 0.01) discard;
`

// ---------- water ----------
/**
 * The towers a second time, for the water: not under it, but laid flat on it, each corner where one would see it in there. So nothing has to
 * be cut away, and what stands in front of the water hides it as it hides the water.
 */
function mirror(u: { waterAt: { value: number } }) {
  const k = new Kit()
  marosFar(k)
  // without the field: only what stands up is seen in it
  const m = k.s.arrays()
  const [at, color]: number[][] = [[], []]
  for (let i = 0; i < m.points.length; i += 9) {
    const p = Array.from(m.points.subarray(i, i + 9))
    if (max(p[1], p[4], p[7]) < 3) continue
    const [nx, ny, nz] = [m.normals[i], m.normals[i + 1], m.normals[i + 2]]
    const tone = 0.74 + 0.26 * (nx * 0.35 + ny * 0.5 + nz * 0.79 > 0.35 ? 1 : 0)
    for (let j = 0; j < 9; j += 3) { at.push(p[j], max(0, p[j + 1]), p[j + 2]); color.push(m.colors[i + j] * tone, m.colors[i + j + 1] * tone, m.colors[i + j + 2] * tone) }
  }
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)).setAttribute('color', new T.Float32BufferAttribute(color, 3))
  const paints = still(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false, transparent: true }))
  paints.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u)
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'uniform float waterAt;\nvoid main() {').replace('#include <project_vertex>', `
  vec4 stands = modelMatrix * vec4(transformed, 1.0);
  float over = max(0.2, cameraPosition.y - waterAt);
  vec3 under = vec3(stands.x, 2.0 * waterAt - stands.y, stands.z) - cameraPosition;
  float part = min(1.0, over / -under.y);
  // what is closer lies a hair higher
  part *= 1.0 - min(0.02, 0.22 / over) * (1.0 - length(under) / (length(under) + 500.0));
  vec4 mvPosition = viewMatrix * vec4(cameraPosition + under * part, 1.0);
  gl_Position = projectionMatrix * mvPosition;`)
  }
  paints.customProgramCacheKey = () => 'cave mirror'
  const mesh = new T.Mesh(g, paints)
  mesh.frustumCulled = false
  mesh.raycast = () => {}
  return { mesh, paints }
}
/** Rice in rows. Just planted it is a few blades with water around them, and half grown it closes over the water. */
function rice() {
  const paints = still(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }))
  const root = new T.Group()
  const both: T.InstancedMesh[] = []
  const kinds = [{ is: 'young', blades: 4, high: 1.5, out: 0.42, wide: 0.07, across: 3.2, along: 2.5 }, { is: 'tall', blades: 9, high: 2.1, out: 0.95, wide: 0.13, across: 2.3, along: 1.9 }] as const
  for (const k of kinds) {
    const s = new Solid()
    for (let i = 0; i < k.blades; i++) { const a = i * 2.4; const [c, d] = [cos(a), sin(a)]; const [h, r] = [k.high + 0.3 * dot(i), k.out * (0.6 + 0.4 * dot(i + 3))]; s.triangles([[-d * k.wide, 0, c * k.wide], [d * k.wide, 0, -c * k.wide], [c * r, h, d * r]], paint(['#9ccc55', '#7fb648', '#b4d968', '#6fa543'][i % 4])) }
    const m = s.arrays()
    const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(m.points, 3)).setAttribute('color', new T.BufferAttribute(m.colors, 3))
    const spots: [number, number, number][] = []
    for (const p of PLOTS) if (p.is === k.is) for (let x = p.x0 + 4; x < p.x1 - 3; x += k.across) for (let z = p.z0 + 5; z < p.z1 - 4; z += k.along) { const n = x * 3.1 + z * 7.3; if (dot(n) > 0.06) spots.push([x + (dot(n + 1) - 0.5) * 0.6, z + (dot(n + 2) - 0.5) * 0.5, n]) }
    const all = new T.InstancedMesh(g, paints, spots.length)
    const [o, at] = [new T.Object3D(), all.instanceMatrix]
    spots.forEach(([x, z, n], i) => { o.position.set(x, WATER - 0.15, z); o.rotation.y = dot(n) * 6.3; o.scale.setScalar(0.8 + 0.4 * dot(n + 5)); o.updateMatrix(); o.matrix.toArray(at.array, i * 16) })
    all.computeBoundingSphere()
    all.raycast = () => {}
    root.add(all)
    both.push(all)
  }
  return { mesh: root, all: both, paints }
}

// ---------- all of it ----------
const WAITS = 4
export function caveSet(): Set {
  const root = new T.Group()
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const shine: Shine = { caveDay: { value: new T.Color() }, caveLarge: { value: 0 }, caveSmall: { value: 0.5 } }
  const inside = new T.Group()
  const { faces, edges } = rooms()
  const stone = new T.Mesh(faces, lit(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }), shine, 'rock'))
  const ink = new T.LineSegments(edges, still(pen(0.8)))
  ink.raycast = () => {}
  const hands = sheet()
  const { g, all } = wallOf()
  const blown = new T.Mesh(g, lit(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false, transparent: true, depthWrite: false }), Object.assign({ caveHands: { value: hands } }, shine), 'hands', SPRAY, BLOWN))
  blown.renderOrder = 2
  inside.add(stone, ink, blown)
  root.add(inside)

  const level = { waterAt: { value: 0 } }
  const sky = still(new T.MeshBasicMaterial({ fog: false, transparent: true }))
  const flood = new T.Mesh(new T.ShapeGeometry(new T.Shape(PIT.map(([x, z]) => new T.Vector2(x, -z)))).rotateX(-PI / 2).translate(0, WATER, 0), sky)
  const [twin, green] = [mirror(level), rice()]
  flood.renderOrder = 1
  twin.mesh.renderOrder = 2
  root.add(flood, twin.mesh, green.mesh)

  const marks = g.getAttribute('mark') as T.BufferAttribute
  let [seen, waited, since, drip, told, dark] = [0, 0, 0, 3, false, false]
  const white = paint('#ffffff')
  return {
    root, own: [], use: () => false,
    within: (x, z, y) => inCave(x, z, y),
    via: () => null,
    // in the dark nothing points at anything: one looks
    quiet: () => dark,
    lead: (me, goals) => (goals.every(([x, z, y]) => inDark(me.x, me.z, me.y) && inDark(x, z, y ?? 0)) ? goals : goals.slice(0, 1).map((to) => lead([me.x, me.y, me.z], to))),
    shows: (id) => (!TO_SEE.includes(id) && id !== 'picture' && id !== 'marks') || (all.find((m) => m.id === id)?.up ?? 0) > 0.6,
    says() {
      if (!dark) return null
      if (LIGHTS.large) return { say: 'A few feet of plain wall, and nothing else', hint: 'F to put the large light out' }
      return waited < WAITS ? { say: 'The small one is still on. You don’t see much yet', hint: 'give your eyes a moment' } : !told && wants(story(), 'cave:hands') ? { say: 'Hands', hint: 'walk along the wall' } : null
    },
    tick(h, seconds, sounds) {
      root.position.y = h.ground
      const { x, y, z } = h.me
      const [near, light] = [hypot(x, z) < 1400, daylight()]
      dark = inDark(x, z, y)
      // ---------- out there
      level.waterAt.value = h.ground + WATER
      sky.color.copy(light.hue.low).lerp(light.hue.mid, 0.6).multiplyScalar(0.94)
      const far = max(0, min(1, (1250 - hypot(x, z)) / 300))
      sky.opacity = twin.paints.opacity = far
      twin.paints.color.copy(light.land)
      green.paints.color.copy(light.land)
      flood.visible = twin.mesh.visible = near && far > 0
      inside.visible = z < 420 && hypot(x, z) < 900
      // ---------- in there
      shine.caveDay.value.copy(light.land).lerp(white, 0.12 * light.day)
      const toward = (now: number, to: number, fast: number) => now + (to - now) * (1 - Math.exp(-seconds * fast))
      const cave = inCave(x, z, y)
      shine.caveLarge.value = toward(shine.caveLarge.value, LIGHTS.large ? 1.05 : 0, 14)
      waited = dark && !LIGHTS.large ? waited + seconds : 0
      seen = toward(seen, waited > WAITS ? 1 : 0, waited > WAITS ? 1.1 : 9)
      shine.caveSmall.value = cave && !LIGHTS.large ? 0.46 + 0.84 * seen + (calm ? 0 : 0.012 * sin(performance.now() / 310)) : 0
      if (waited > WAITS && wants(story(), 'cave:dark')) sounds.bell(), did('cave:dark')
      // one after the other, the closest first
      since += seconds
      let changed = false
      const next = waited > WAITS && since > 0.22 ? all.filter((m) => !m.up && abs(m.x - x) < 9 && z - m.z < 24).sort((a, b) => abs(a.x - x) - abs(b.x - x))[0] : null
      if (next) next.up = 0.001, since = 0
      for (const [i, m] of all.entries()) {
        const was = m.up
        if (waited <= WAITS) m.up = max(0, m.up - seconds * 3)
        else if (m.up) m.up = min(1, m.up + seconds / 1.5)
        if (m.up === was) continue
        changed = true
        for (let n = i * N * N; n < (i + 1) * N * N; n++) marks.setX(n, calm && m.up ? 1 : m.up)
      }
      if (changed) marks.needsUpdate = true
      told ||= all.some((m) => m.id && m.up > 0.9)
      if (!dark) told = false
      if (cave && (drip -= seconds) < 0) drip = 4 + 7 * Math.random(), sounds.drip?.()
    },
    dispose() {
      hands.dispose()
      for (const m of green.all) m.dispose()
      scrap(root)
    },
  }
}
