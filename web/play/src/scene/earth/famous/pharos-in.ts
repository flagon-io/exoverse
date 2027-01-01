/**
 * What there is of Alexandria only when somebody is near: the floor of the sea with the stones of the lighthouse on it, the light and the murk
 * down there, fish, the way in under the fort, three mirrors to turn, and the jars. The numbers are in rules/places/pharos.ts.
 */
import * as T from 'three'
import { inside, rect } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { beam, BLOCKS, BREATH, breathe, CLIFF, COLUMN, DEEP, DOORWAY, dot, DRUMS, facing, FLOOR, HALL, HIGH, inRock, JAR, lead, lost, MIRRORS, NOTCHES, PIT, POOL, QUAY, ROOF, SHELVES, SLAB, SLOT, SPHINX, STAIR, wet, YARDSPOT } from '@/rules/places/pharos'
import { QUESTS, stepOf, wants } from '@/rules/story/story'
import { addGround, dropLot, moveLot } from '@/rules/play/walk'
import { daylight } from '@/scene/light/daylight'
import type { Set } from '@/game/work/hunt'
import { detailed, still } from '@/scene/earth/land'
import { LIGHTS } from '@/state/lights'
import { type Corner, Solid } from '@/engine/paint/solid'
import { did, story } from '@/state/story'
import { scrap } from '@/scene/space/surface'
import { OUTSIDE } from '@/engine/paint/tints'
import { along, cubes } from './pharos'

const { sin, cos, PI, abs, hypot, min, atan2 } = Math
const paint = (c: string) => new T.Color(c)
const [SAND, SAND2, ROCK, ROCK2, GRANITE, ROSE, PALE, WEEDY] = ['#c9b98c', '#b8a97e', '#8d8a72', '#a09a7e', '#a08f86', '#b88a7c', '#cfc3a0', '#7f8f62'].map(paint)
const [CUT, CUT2, INKY] = ['#c6a878', '#b7976a', '#3a3032'].map(paint)

// ---------- light ----------
type U = Record<string, { value: unknown }>
/** The light under water, in the passage, and what is between: all of it by where a spot is in the frame of the place. */
const LIGHT = /* glsl */ `
uniform mat4 harborHome;
uniform vec3 harborDay, harborBeam;
uniform vec3 harborLine[5];
uniform float harborTime, harborLarge, harborEnds;
varying vec3 vAt;
varying vec3 vEye;
float hGrain(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float hWash(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hGrain(i), hGrain(i + vec2(1, 0)), f.x), mix(hGrain(i + vec2(0, 1)), hGrain(i + vec2(1, 1)), f.x), f.y); }
float hSteps(float x, float n) { float s = x * n, w = min(0.5, fwidth(s) * 0.9 + 0.001); return (floor(s) + smoothstep(0.5 - w, 0.5 + w, fract(s))) / n; }
/** Nets of light, as the waves throw them on whatever is under them. */
float hNet(vec2 p, float t) {
  vec2 q = p / 7.0;
  float a = hWash(q + vec2(t * 0.23, t * 0.11)) + 0.5 * hWash(q * 2.1 - vec2(t * 0.17, 0.0));
  float b = hWash(q * 1.13 + vec2(31.0 - t * 0.16, 17.0 + t * 0.2)) + 0.5 * hWash(q * 1.9 + vec2(5.0, t * 0.24));
  float w = fwidth(a - b);
  return (1.0 - smoothstep(0.05, 0.05 + w * 1.2 + 0.004, abs(a - b))) * (1.0 - smoothstep(0.1, 0.3, w));
}
/** What the sea is where one can't see any further. */
vec3 harborMurk(vec3 way) { return mix(vec3(0.035, 0.21, 0.25), vec3(0.20, 0.62, 0.58), smoothstep(-0.7, 0.8, way.y)) * harborDay; }
vec3 harborLight(vec3 own, bool drawn) {
  vec3 eye = (harborHome * vec4(cameraPosition, 1.0)).xyz;
  vec3 to = vAt - eye;
  float far = length(to);
  vec3 way = to / max(far, 0.001);
  vec3 n = drawn ? vec3(0.0, 1.0, 0.0) : normalize(cross(dFdx(vAt), dFdy(vAt)));
  if (!drawn && dot(n, way) > 0.0) n = -n;
  float open_ = smoothstep(134.0, 146.0, vAt.x); // how much of the sky gets there
  float below = smoothstep(0.05, -0.05, vAt.y);
  vec3 sea = harborDay * (0.62 + 0.24 * step(0.3, n.y) + 0.14 * step(0.25, dot(n, vec3(0.5, 0.3, 0.8))) - 0.16 * step(n.y, -0.4));
  sea *= mix(vec3(0.62, 0.93, 0.86), vec3(0.9, 1.0, 0.94), smoothstep(-24.0, -1.0, vAt.y));
  if (!drawn && n.y > 0.25) sea += harborDay * vec3(0.5, 0.62, 0.46) * hNet(vAt.xz + vAt.y * 0.3, harborTime) * 0.62;
  // what light there is under the rock: a small lamp, a large one, and what comes off the bar of light
  float up = 0.8 + 0.2 * step(0.35, n.y);
  vec3 dry = vec3(0.10, 0.085, 0.12) * up;
  float close = 1.0 / (1.0 + far * far / 90.0);
  dry += vec3(1.0, 0.76, 0.48) * hSteps(close, 7.0) * 0.72 * (0.78 + 0.22 * step(0.4, dot(n, -way)));
  float glow = 0.0;
  for (int i = 0; i < 4; i++) {
    if (float(i) >= harborEnds) break;
    vec3 a = harborLine[i], ab = harborLine[i + 1] - a;
    vec3 d = vAt - a - ab * clamp(dot(vAt - a, ab) / max(dot(ab, ab), 0.01), 0.0, 1.0);
    glow = max(glow, 1.0 / (1.0 + dot(d, d) / 16.0));
    if (float(i) + 1.0 >= harborEnds) { vec3 e = vAt - harborLine[i + 1]; glow = max(glow, 1.5 / (1.0 + dot(e, e) / 26.0)); }
  }
  dry += harborBeam * hSteps(min(glow, 1.0), 8.0) * 0.8 * up;
  vec3 light = mix(dry, sea, open_);
  float middle = -vEye.z / max(length(vEye), 0.001), soft = fwidth(middle) + 0.0005;
  float torch = 0.35 * smoothstep(0.88 - soft, 0.88 + soft, middle) + 0.65 * smoothstep(0.94 - soft, 0.94 + soft, middle);
  light += harborLarge * vec3(1.0, 0.96, 0.86) * torch * hSteps(1.0 / (1.0 + far * far / 1500.0), 6.0) * (1.0 - 0.6 * harborDay.g * open_);
  vec3 lit = own * light;
  // how much of the way there goes through water
  float through = vAt.y > 0.02 ? 0.0 : eye.y > 0.0 ? far * (-vAt.y) / (eye.y - vAt.y) : far;
  float gone = (1.0 - exp(-pow(through / 92.0, 1.5))) * below;
  return mix(lit, harborMurk(way) * mix(0.2, 1.0, max(open_, smoothstep(30.0, 60.0, far) * open_)), gone);
}
`
/** Courses of blocks where somebody has built, a wash of green where nobody has for a long time. */
const STONE = /* glsl */ `
{
  vec3 m = normalize(cross(dFdx(vAt), dFdy(vAt)));
  vec2 on = abs(m.y) > 0.6 ? vAt.xz : vec2(abs(m.x) > abs(m.z) ? vAt.z : vAt.x, vAt.y);
  float px = max(fwidth(on.x), fwidth(on.y));
  if (vAt.x < 141.9 && (vAt.y > -1.0 || vAt.x < 141.0)) {
    float row = floor((on.y - 1.5) / 2.5);
    vec2 cell = vec2(on.x / 5.2 + 0.5 * mod(row, 2.0), (on.y - 1.5) / 2.5);
    vec2 edge = min(fract(cell), 1.0 - fract(cell)) * vec2(5.2, 2.5);
    float joint = 1.0 - smoothstep(0.05, 0.05 + px * 1.3, min(edge.x, edge.y));
    diffuseColor.rgb *= 0.92 + 0.14 * hGrain(floor(cell) + 3.0);
    diffuseColor.rgb *= 1.0 - 0.45 * joint * (1.0 - smoothstep(0.12, 0.5, px));
  } else {
    float patch_ = hWash(on / 6.5) * 0.65 + hWash(on / 2.3 + 9.0) * 0.35, w = fwidth(patch_) + 0.01;
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.72, 0.9, 0.66), smoothstep(0.56 - w, 0.56 + w, patch_));
    diffuseColor.rgb *= 1.0 + 0.1 * smoothstep(0.38 + w, 0.38 - w, patch_);
    // a few strokes of a chisel, or of time
    vec2 c = floor(on * vec2(0.4, 0.75)), f = fract(on * vec2(0.4, 0.75)) - 0.5;
    diffuseColor.rgb *= 1.0 - 0.3 * step(hGrain(c), 0.35) * (1.0 - smoothstep(0.035, 0.035 + px, abs(f.y + f.x * (hGrain(c + 5.0) - 0.5)))) * step(abs(f.x), 0.3) * (1.0 - smoothstep(0.06, 0.2, px));
  }
}`
type How = { name: string; stone?: boolean; drawn?: boolean; /** Moves to and fro with the water, the more the higher it is. */ sways?: boolean; after?: string }
function lit<M extends T.Material>(m: M, u: U, how: How): M {
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u)
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'uniform mat4 harborHome;\nuniform float harborTime;\nvarying vec3 vAt;\nvarying vec3 vEye;\nvoid main() {')
      .replace('#include <project_vertex>', `${how.sways ? 'float free = max(0.0, transformed.y - color.a) * 0.055;\ntransformed.x += sin(harborTime * 1.1 + transformed.z * 0.35 + transformed.y * 0.2) * free * 2.0;\ntransformed.z += cos(harborTime * 0.8 + transformed.x * 0.3) * free;' : ''}
#include <project_vertex>
vec4 stood = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  stood = instanceMatrix * stood;
#endif
vAt = (harborHome * modelMatrix * stood).xyz;
vEye = mvPosition.xyz;`)
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${LIGHT}void main() {`).replace('#include <color_fragment>', `#include <color_fragment>${how.stone ? STONE : ''}${how.sways ? '\ndiffuseColor.a = 1.0;' : ''}
  diffuseColor.rgb = harborLight(diffuseColor.rgb, ${!!how.drawn});${how.after ?? ''}`)
  }
  m.customProgramCacheKey = () => `harbor ${how.name}`
  return still(m)
}
const FROM_BELOW = /* glsl */ `
{
  vec3 eye = (harborHome * vec4(cameraPosition, 1.0)).xyz;
  vec3 to = vAt - eye;
  float far = length(to), dark = 1.0 - smoothstep(134.0, 146.0, vAt.x);
  float t = harborTime;
  float net = hNet(vAt.xz * 0.8, t * 1.3), broad = hWash(vAt.xz / 26.0 + t * 0.08), w = fwidth(broad) + 0.01;
  // straight up is the sky, and further off it is a mirror
  float window = smoothstep(0.42, 0.62, to.y / max(far, 0.01) + (broad - 0.5) * 0.25);
  vec3 c = mix(vec3(0.16, 0.56, 0.55), vec3(0.46, 0.86, 0.84), window) * (0.92 + 0.14 * smoothstep(0.5 - w, 0.5 + w, broad)) + net * vec3(0.3, 0.32, 0.26);
  c *= harborDay;
  c = mix(c, harborMurk(to / max(far, 0.01)), 1.0 - exp(-pow(far / 120.0, 1.5)));
  vec3 lamp = vec3(0.05, 0.15, 0.16) + vec3(0.12, 0.24, 0.22) * hSteps(1.0 / (1.0 + far * far / 90.0), 6.0) + net * vec3(0.16, 0.2, 0.16) + harborBeam * 0.05;
  diffuseColor.rgb = mix(c, lamp, dark);
}`

// ---------- what is drawn ----------
const quad = (s: Solid, a: Corner, b: Corner, c: Corner, d: Corner, color: T.Color, inked = false) => { s.triangles([a, b, c, a, c, d], color); if (inked) s.line(a, b, c, d, a) }
/** A block with sides that are not quite straight any more. */
function block(s: Solid, w: number, h: number, d: number, at: (g: T.BufferGeometry) => T.BufferGeometry, color: T.Color, worn: number, n: number) {
  const g = new T.BoxGeometry(w, h, d, 1, 1, 1)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; const k = (x > 0 ? 1 : 0) + (y > 0 ? 2 : 0) + (z > 0 ? 4 : 0) + n * 9; p.setXYZ(i, x * (1 - worn * dot(k)), y * (1 - (y > 0 ? worn * dot(k + 3) : 0)), z * (1 - worn * dot(k + 6))) }
  s.add(at(g), color, 20)
}
function bottom(s: Solid) {
  const high = (x: number, z: number) => DEEP + 0.35 + 0.35 * sin(x * 0.09 + z * 0.05) + 0.3 * sin(z * 0.13 - x * 0.04)
  const C = 14
  for (let x = 66; x < 460; x += C) for (let z = -350; z < 24; z += C) {
    const [mx, mz] = [x + C / 2, z + C / 2]
    if (![[0, 0], [-C, 0], [C, 0], [0, C], [0, -C]].some(([u, v]) => inside(PIT, mx + u, mz + v)) || (x < 142 && abs(mz - DOORWAY.z) < 20)) continue
    const at = (u: number, v: number): Corner => [u, high(u, v), v]
    const c = dot(x * 0.7 + z * 1.3) > 0.6 ? SAND2 : SAND
    s.triangles([at(x, z), at(x, z + C), at(x + C, z + C), at(x, z), at(x + C, z + C), at(x + C, z)], c)
  }
  s.triangles([[128, DEEP, -140], [128, DEEP, -82], [156, DEEP, -82], [128, DEEP, -140], [156, DEEP, -82], [156, DEEP, -140]], SAND)
  // the rock that the fort stands on
  for (const [n, line] of CLIFF.entries()) {
    const all = along(line, 7)
    const ends: { x: number; z: number; out: Point }[] = [{ ...all[0], x: line[0][0], z: line[0][1] }, ...all, { ...all.at(-1)!, x: line.at(-1)![0], z: line.at(-1)![1] }]
    const at = (i: number, j: number): Corner => { const p = ends[i]; const r = i % (ends.length - 1) === 0 ? 0 : (dot(i * 3.1 + j * 5.7 + n * 9) - 0.25) * 3; return [p.x + p.out[0] * r, DEEP - 1 + (-DEEP + 1.4) * (j / 5), p.z + p.out[1] * r] }
    for (let i = 0; i + 1 < ends.length; i++) for (let j = 0; j < 5; j++) { quad(s, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), dot(i * 2.3 + j + n) > 0.55 ? ROCK2 : ROCK); if (dot(i * 1.7 + j * 2.9) > 0.45) s.line(at(i, j), at(i + 1, j)); if (dot(i * 4.1 + j) > 0.5) s.line(at(i, j), at(i, j + 1)) }
    for (const [i, p] of all.entries()) if (abs(p.z - DOORWAY.z) > 11) { const r = 2.5 + 3 * dot(i * 2.7 + n); s.add(new T.IcosahedronGeometry(r, 0).scale(1.2, 0.8, 1).rotateY(i).translate(p.x - p.out[0] * 0.6, DEEP + r * 0.3, p.z - p.out[1] * 0.6), i % 2 ? ROCK : ROCK2, 40) }
  }
  for (let i = 0; i < STAIR.steps; i++) { const y = QUAY.high - (i + 1) * STAIR.rise; if (y < 0.05) quad(s, [STAIR.x + i * STAIR.run, y, STAIR.z - STAIR.half], [STAIR.x + (i + 1) * STAIR.run, y, STAIR.z - STAIR.half], [STAIR.x + (i + 1) * STAIR.run, y, STAIR.z + STAIR.half], [STAIR.x + i * STAIR.run, y, STAIR.z + STAIR.half], PALE, true); if (y < 0.8) quad(s, [STAIR.x + (i + 1) * STAIR.run, y, STAIR.z - STAIR.half], [STAIR.x + (i + 1) * STAIR.run, y, STAIR.z + STAIR.half], [STAIR.x + (i + 1) * STAIR.run, y - STAIR.rise, STAIR.z + STAIR.half], [STAIR.x + (i + 1) * STAIR.run, y - STAIR.rise, STAIR.z - STAIR.half], ROCK2) }
  const end = STAIR.x + STAIR.steps * STAIR.run
  s.prism(rect(STAIR.x - 6, STAIR.z - STAIR.half, end - STAIR.x + 5.9, STAIR.half * 2).map(([x, z]): Point => [x, z]), DEEP, QUAY.high - (STAIR.steps + 1) * STAIR.rise, ROCK)
  for (const e of [-1, 1]) { const z = STAIR.z + e * STAIR.half; s.triangles([[STAIR.x - 2, 0, z], [end, QUAY.high - STAIR.steps * STAIR.rise, z], [end, -10, z], [STAIR.x - 2, 0, z], [end, -10, z], [STAIR.x - 2, -10, z]], ROCK2) }
}
function stones(s: Solid) {
  for (const [i, b] of BLOCKS.entries()) {
    const put = (g: T.BufferGeometry) => g.translate(0, b.h / 2, 0).rotateZ(b.lean).rotateY(-b.turn).translate(b.x, b.y, b.z)
    block(s, b.w, b.h, b.d, put, b.cut ? PALE : [GRANITE, ROSE, ROCK2][i % 3], b.cut ? 0.015 : 0.13, i)
    if (!b.cut) continue
    // what a mason left: a groove along it, and the hole that held a post
    s.add(put(new T.BoxGeometry(b.w * 0.94, 0.5, 0.6).translate(0, b.h / 2, b.d * 0.22)), ROCK2, 20)
    s.add(put(new T.BoxGeometry(1.4, 0.3, 1.4).translate(-b.w * 0.36, b.h / 2 + 0.05, -b.d * 0.18)), INKY, 20)
  }
  for (const [i, [x, z, long, r, turn]] of DRUMS.entries()) s.add(new T.CylinderGeometry(r * 0.94, r, long, 12).rotateZ(PI / 2).rotateY(-turn).translate(x, DEEP + r * 0.8, z), i % 2 ? ROSE : GRANITE, 40)
  // the column that still stands: a bundle of stalks, and a bud that is open
  const { x, z, r, high } = COLUMN
  s.add(new T.CylinderGeometry(r * 1.5, r * 1.6, 1.4, 14).translate(x, DEEP + 0.7, z), ROCK2, 40)
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; s.add(new T.CylinderGeometry(r * 0.36, r * 0.4, high - 4.6, 7).translate(x + cos(a) * r * 0.62, DEEP + 1.2 + (high - 4.6) / 2, z + sin(a) * r * 0.62), i % 2 ? ROSE : GRANITE, 50) }
  for (let i = 0; i < 3; i++) s.add(new T.TorusGeometry(r * 1.02, 0.22, 5, 16).rotateX(PI / 2).translate(x, DEEP + high - 5.2 + i * 0.5, z), PALE, 60)
  s.add(new T.CylinderGeometry(r * 1.7, r * 0.95, 3.4, 16).translate(x, DEEP + high - 1.9, z), ROSE, 40)
  s.add(new T.BoxGeometry(r * 2.1, 1, r * 2.1).translate(x, DEEP + high + 0.1, z), GRANITE, 20)
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI; s.line([x + cos(a) * r * 0.98, DEEP + high - 3.5, z + sin(a) * r * 0.98], [x + cos(a) * r * 1.74, DEEP + high - 0.3, z + sin(a) * r * 1.74]) }
  // the end of an obelisk, with its lines
  s.add(new T.CylinderGeometry(2.4, 3.6, 30, 4, 1).rotateY(PI / 4).rotateZ(PI / 2 - 0.09).rotateY(-0.35).translate(318, DEEP + 3.4, -72), ROSE, 20)
  s.add(new T.ConeGeometry(2.4, 5, 4).rotateY(PI / 4).rotateZ(-PI / 2 - 0.09).rotateY(-0.35).translate(334.2, DEEP + 1.9, -66), ROSE, 20)
}
/** A lion that lies, with the head of somebody. Its nose is gone, and it has kept its composure. */
function sphinx(s: Solid) {
  const { x, z } = SPHINX
  const ball = (px: number, y: number, pz: number, a: number, b: number, c: number, color = ROSE, tilt = 0, n = 10) => s.add(new T.SphereGeometry(1, n, 7).scale(a, b, c).rotateX(tilt).translate(x + px, DEEP + y, z + pz), color, 50)
  s.prism(rect(x - 5.2, z - 14.4, 10.4, 26.6), DEEP - 1, DEEP + 1.3, GRANITE)
  ball(0, 4.6, -3.6, 3.5, 3.7, 8.4); ball(0, 5.6, 1.8, 3.4, 4, 3.6)
  for (const e of [-1, 1]) {
    ball(e * 3, 3.9, -8.4, 1.8, 3, 3.5); ball(e * 3.5, 2, -5.6, 1.1, 0.9, 3.2)
    s.add(new T.CapsuleGeometry(1.12, 6.6, 3, 8).rotateX(PI / 2).scale(1, 0.92, 1).translate(x + e * 2.9, DEEP + 2.3, z + 6.2), ROSE, 50)
    for (let i = -1; i < 2; i++) s.add(new T.CapsuleGeometry(0.34, 0.9, 2, 6).rotateX(PI / 2).translate(x + e * 2.9 + i * 0.66, DEEP + 1.95, z + 10.3), GRANITE, 60)
  }
  s.add(new T.TorusGeometry(2.2, 0.36, 5, 12, 3).rotateY(PI / 2).rotateX(0.4).translate(x + 3.4, DEEP + 3, z - 11.6), ROSE, 50)
  // the cloth on its head: wide at the shoulders, with stripes
  const cloth: [number, number, number][] = [[8.2, 3.5, 1.5], [9.6, 3.35, 1.9], [11.4, 2.7, 2.1], [12.8, 2, 1.9], [13.6, 1, 1.1]]
  const ring = ([y, a, b]: [number, number, number]) => Array.from({ length: 12 }, (_, i): Corner => { const t = (i / 12) * 2 * PI; return [x + cos(t) * a, DEEP + y, z + 3.2 + sin(t) * b - 0.3] })
  for (let j = 0; j + 1 < cloth.length; j++) { const [p, q] = [ring(cloth[j]), ring(cloth[j + 1])]; for (let i = 0; i < 12; i++) quad(s, p[i], p[(i + 1) % 12], q[(i + 1) % 12], q[i], j % 2 ? GRANITE : ROSE); s.line(...q, q[0]) }
  s.triangles(ring(cloth[4]).flatMap((p, i, all): Corner[] => [[x, DEEP + 13.8, z + 2.9], all[(i + 1) % 12], p]), ROSE)
  for (const e of [-1, 1]) { s.add(new T.BoxGeometry(1.2, 4.2, 0.9).rotateX(-0.1).translate(x + e * 2.05, DEEP + 7.5, z + 5), GRANITE, 20); for (let i = 0; i < 5; i++) s.line([x + e * 2.05 - 0.6, DEEP + 5.9 + i * 0.75, z + 5.52], [x + e * 2.05 + 0.6, DEEP + 5.9 + i * 0.75, z + 5.52]) }
  ball(0, 10.6, 4.7, 1.62, 2.05, 1.35, ROSE, 0, 12)
  for (const e of [-1, 1]) { s.add(new T.SphereGeometry(0.3, 8, 5).scale(1.35, 0.6, 0.5).translate(x + e * 0.62, DEEP + 11, z + 5.92), GRANITE, 60); s.line([x + e * 0.2, DEEP + 11.5, z + 6], [x + e * 0.7, DEEP + 11.62, z + 5.94], [x + e * 1.12, DEEP + 11.42, z + 5.72]) }
  s.line([x - 0.28, DEEP + 10.5, z + 6.08], [x, DEEP + 10.36, z + 6.12], [x + 0.28, DEEP + 10.5, z + 6.08]); s.line([x - 0.6, DEEP + 9.78, z + 5.94], [x, DEEP + 9.7, z + 6.02], [x + 0.6, DEEP + 9.84, z + 5.94])
}
/** Under the fort: cut out of the rock, by people with time. */
function rooms(s: Solid) {
  const D = DOORWAY
  const [z0, z1] = [D.z - D.half, D.z + D.half]
  // the door: posts and a lintel, as large as those that were lifted out of the water there
  for (const e of [-1, 1]) block(s, 4, -DEEP + D.high + 0.4, 3.4, (g) => g.translate(D.x + 0.6, (DEEP + D.high) / 2, D.z + e * (D.half + 1.7)), PALE, 0.01, 4 + e)
  block(s, 4.6, 4, D.half * 2 + 9, (g) => g.translate(D.x + 0.7, D.high + 2, D.z), PALE, 0.01, 7)
  s.add(new T.BoxGeometry(0.5, 0.9, D.half * 2 + 9.4).translate(D.x + 3, D.high + 4.2, D.z), CUT, 20)
  quad(s, [D.x + 0.4, D.high, z0 - 5], [D.x + 0.4, D.high, z1 + 5], [D.x + 0.4, 0.4, z1 + 5], [D.x + 0.4, 0.4, z0 - 5], ROCK)
  s.prism(rect(D.x - 1, z0 - 1, 9, D.half * 2 + 2), DEEP - 1, D.low, PALE)
  const box = (x0: number, x1: number, a: number, b: number, y0: number, y1: number, skip: string) => {
    if (!skip.includes('n')) quad(s, [x0, y0, a], [x1, y0, a], [x1, y1, a], [x0, y1, a], CUT); if (!skip.includes('s')) quad(s, [x1, y0, b], [x0, y0, b], [x0, y1, b], [x1, y1, b], CUT)
    if (!skip.includes('e')) quad(s, [x1, y0, a], [x1, y0, b], [x1, y1, b], [x1, y1, a], CUT); if (!skip.includes('w')) quad(s, [x0, y0, b], [x0, y0, a], [x0, y1, a], [x0, y1, b], CUT)
    if (!skip.includes('u')) quad(s, [x0, y1, a], [x1, y1, a], [x1, y1, b], [x0, y1, b], CUT2); if (!skip.includes('d')) quad(s, [x0, y0, a], [x0, y0, b], [x1, y0, b], [x1, y0, a], CUT2)
    for (const y of [y0, y1]) for (const z of [a, b]) s.line([x0, y, z], [x1, y, z])
  }
  box(POOL.x1, D.x + 0.4, z0, z1, D.low, D.high, 'ew')
  // the shaft with its steps, and the wall over the way in
  const { x0, x1 } = POOL
  for (let i = 0; i < POOL.steps; i++) { const [a, y] = [x0 + i * POOL.run, FLOOR - (i + 1) * 0.75]; quad(s, [a, y, POOL.z0], [a, y, POOL.z1], [a + POOL.run, y, POOL.z1], [a + POOL.run, y, POOL.z0], CUT, true); quad(s, [a, y, POOL.z0], [a, y, POOL.z1], [a, y + 0.75, POOL.z1], [a, y + 0.75, POOL.z0], CUT2) }
  const [foot, low] = [x0 + POOL.steps * POOL.run, FLOOR - POOL.steps * 0.75]
  quad(s, [foot, D.low, POOL.z0], [foot, D.low, POOL.z1], [foot, low, POOL.z1], [foot, low, POOL.z0], CUT, true)
  quad(s, [foot, D.low, POOL.z0], [x1, D.low, POOL.z0], [x1, D.low, POOL.z1], [foot, D.low, POOL.z1], CUT2)
  for (const z of [POOL.z0, POOL.z1]) quad(s, [x0, D.low, z], [x1, D.low, z], [x1, FLOOR, z], [x0, FLOOR, z], CUT)
  for (const [a, b, y0, y1] of [[POOL.z0, z0, D.low, FLOOR], [z1, POOL.z1, D.low, FLOOR], [z0, z1, D.high, FLOOR]]) quad(s, [x1, y0, a], [x1, y0, b], [x1, y1, b], [x1, y1, a], CUT)
  s.line([x1, D.low, z0], [x1, D.high, z0], [x1, D.high, z1], [x1, D.low, z1]); s.line([x0, FLOOR, POOL.z0], [x1, FLOOR, POOL.z0], [x1, FLOOR, POOL.z1], [x0, FLOOR, POOL.z1], [x0, FLOOR, POOL.z0])
  // the passage: its floor is in three pieces around the water
  const H = HALL
  box(H.x0, H.x1, H.z0, H.z1, FLOOR, ROOF, 'dw')
  for (const [a, b, c, d] of [[H.x0, x0, H.z0, H.z1], [x0, x1, H.z0, POOL.z0], [x0, x1, POOL.z1, H.z1]]) quad(s, [a, FLOOR, c], [a, FLOOR, d], [b, FLOOR, d], [b, FLOOR, c], CUT2)
  for (const [a, b] of [[H.z0, SLAB.z0], [SLAB.z1, H.z1]]) quad(s, [H.x0, FLOOR, a], [H.x0, FLOOR, b], [H.x0, ROOF, b], [H.x0, ROOF, a], CUT)
  const top = FLOOR + SLAB.high
  quad(s, [H.x0, top, SLAB.z0], [H.x0, top, SLAB.z1], [H.x0, ROOF, SLAB.z1], [H.x0, ROOF, SLAB.z0], CUT)
  box(SLAB.x0, SLAB.x1, SLAB.z0, SLAB.z1, FLOOR, top, 'ew')
  for (const x of [SLAB.x1 + 0.03]) { for (const e of [SLAB.z0 - 0.9, SLAB.z1 + 0.9]) s.add(new T.BoxGeometry(0.7, SLAB.high, 1.8).translate(x + 0.3, FLOOR + SLAB.high / 2, e), PALE, 20); s.add(new T.BoxGeometry(0.9, 1.5, SLAB.z1 - SLAB.z0 + 4.6).translate(x + 0.4, top + 0.7, (SLAB.z0 + SLAB.z1) / 2), PALE, 20) }
  // posts along its walls, and beams from one to the other
  for (const x of [96, 82, 57, 33, 14]) { for (const e of [H.z0 + 0.7, H.z1 - 0.7]) s.add(new T.BoxGeometry(2, ROOF - FLOOR, 1.4).translate(x, (ROOF + FLOOR) / 2, e), CUT, 20); s.add(new T.BoxGeometry(2, 1.1, H.z1 - H.z0).translate(x, ROOF - 0.5, (H.z0 + H.z1) / 2), CUT2, 20) }
  // the slot in the wall that the light comes through
  s.add(new T.BoxGeometry(3.4, 1.8, 0.5).translate(SLOT[0], SLOT[1] - 0.6, SLOT[2] + 0.1), PALE, 20)
  // the room with the jars
  const S = SHELVES
  box(S.x0, SLAB.x0, S.z0, S.z1, FLOOR, ROOF, 'e')
  for (const [a, b] of [[S.z0, SLAB.z0], [SLAB.z1, S.z1]]) quad(s, [S.x1, FLOOR, a], [S.x1, FLOOR, b], [S.x1, ROOF, b], [S.x1, ROOF, a], CUT)
  quad(s, [S.x1, top, SLAB.z0], [S.x1, top, SLAB.z1], [S.x1, ROOF, SLAB.z1], [S.x1, ROOF, SLAB.z0], CUT)
}
const [CEDAR, CLAY, CLAY2, LABEL, WAX] = ['#8a5e3c', '#c9794c', '#b4633c', '#f1e4c0', '#8f2f2a'].map(paint)
/** A jar with two handles, a lid that is sealed, and a label that hangs on it. way: where the label looks. */
function jar(s: Solid, x: number, y: number, z: number, k: number, way: number, n: number) {
  const line = [[0.32, 0], [0.62, 0.25], [0.86, 0.95], [0.8, 1.5], [0.42, 1.95], [0.36, 2.25], [0.5, 2.36]].map(([r, h]) => new T.Vector2(r * k, h * k))
  s.add(new T.LatheGeometry(line, 10).translate(x, y, z), n % 3 ? CLAY : CLAY2, 50)
  s.add(new T.CylinderGeometry(0.4 * k, 0.46 * k, 0.24 * k, 8).translate(x, y + 2.44 * k, z), WAX, 40)
  const at = (u: number, h: number, d: number): Corner => [x + cos(way) * d - sin(way) * u, y + h * k, z + sin(way) * d + cos(way) * u]
  for (const e of [-1, 1]) s.line(at(e * 0.4 * k, 2.2, 0), at(e * 0.86 * k, 2, 0), at(e * 0.8 * k, 1.4, 0))
  quad(s, at(-0.42 * k, 0.72, 0.93 * k), at(0.42 * k, 0.72, 0.93 * k), at(0.42 * k, 1.3, 0.93 * k), at(-0.42 * k, 1.3, 0.93 * k), LABEL, true)
  for (let i = 0; i < 3; i++) s.line(at(-0.3 * k, 1.16 - i * 0.15, 0.95 * k), at((0.1 + 0.2 * dot(n + i)) * k, 1.16 - i * 0.15, 0.95 * k))
}
function library(s: Solid) {
  const S = SHELVES
  for (const e of [-1, 1]) {
    const back = e < 0 ? S.z0 : S.z1
    for (let row = 0; row < 3; row++) {
      const y = FLOOR + 0.5 + row * 3.05
      s.add(new T.BoxGeometry(32, 0.3, 3).translate(S.x0 + 17, y - 0.15, back - e * 1.6), CEDAR, 20)
      for (let i = 0; i < 14; i++) { const n = i * 3.1 + row * 17 + e * 5; if (dot(n) > 0.9) continue; jar(s, S.x0 + 2.4 + i * 2.2, y, back - e * (1.5 + 0.3 * dot(n + 2)), 0.95 + 0.14 * dot(n + 4), e < 0 ? PI / 2 : -PI / 2, floorOf(n)) }
    }
    for (const x of [S.x0 + 1, S.x0 + 11.5, S.x0 + 22, S.x0 + 33]) s.add(new T.BoxGeometry(0.4, 9.6, 3.1).translate(x, FLOOR + 4.8, back - e * 1.6), CEDAR, 20)
  }
  // the one that all of it is about stands by itself
  s.prism(rect(S.x0, JAR[1] - 3, 3.6, 6), FLOOR, FLOOR + 3, PALE)
  jar(s, JAR[0], FLOOR + 3, JAR[1], 1.25, 0, 5)
}
const floorOf = (n: number) => Math.floor(abs(n))
function weeds() {
  const [at, color, idx]: number[][] = [[], [], []]
  const blade = (x: number, y: number, z: number, high: number, a: number, c: T.Color) => { const n = at.length / 3; const w = 0.35; for (let i = 0; i <= 4; i++) { const k = i / 4; const wide = w * (1 - k * 0.85); const bend = k * k * high * 0.12; at.push(x + cos(a) * wide + sin(a) * bend, y + k * high, z + sin(a) * wide - cos(a) * bend, x - cos(a) * wide + sin(a) * bend, y + k * high, z - sin(a) * wide - cos(a) * bend); for (let j = 0; j < 2; j++) color.push(c.r * (0.7 + 0.5 * k), c.g * (0.7 + 0.5 * k), c.b * (0.7 + 0.5 * k), y); if (i) idx.push(n + i * 2 - 2, n + i * 2 - 1, n + i * 2, n + i * 2 - 1, n + i * 2 + 1, n + i * 2) } }
  const greens = ['#5f9a4a', '#7fb155', '#4a7f4f', '#a8a24a'].map(paint)
  for (let i = 0; i < 95; i++) {
    const [x, z] = [150 + 280 * dot(i * 3.3), -320 + 320 * dot(i * 5.9 + 1)]
    if (!inside(PIT, x, z) || hypot(x - SPHINX.x, z - SPHINX.z) < 17 || (z > -30 && x < 225)) continue
    for (let j = 0; j < 7; j++) blade(x + (dot(i + j * 3) - 0.5) * 4, DEEP, z + (dot(i * 2 + j * 5) - 0.5) * 4, 3 + 7 * dot(i * 7 + j), dot(i + j) * 6.3, greens[(i + j) % 4])
  }
  for (let i = 0; i < 46; i++) { const a = i * 2.4; const r = COLUMN.r * 1.25 * Math.sqrt(dot(i)); blade(COLUMN.x + cos(a) * r, DEEP + COLUMN.high + 0.5, COLUMN.z + sin(a) * r, 2.4 + 4 * dot(i * 3), a, greens[i % 4]) }
  return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)).setAttribute('color', new T.Float32BufferAttribute(color, 4)).setIndex(idx)
}
/** Fish: three kinds, each in its own colors, and each school on a way of its own. */
const SCHOOLS = [
  // around the paws, and in and out between them
  { n: 16, x: SPHINX.x, y: DEEP + 3.4, z: SPHINX.z + 8, a: 4.6, b: 4.4, turns: 2, up: 1.1, pace: 0.42, size: 0.75, color: '#ffb52e' },
  { n: 26, x: COLUMN.x, y: DEEP + 12, z: COLUMN.z, a: 11, b: 9, turns: 1, up: 2.4, pace: 0.24, size: 0.9, color: '#bfe3ea' },
  { n: 34, x: 280, y: DEEP + 14, z: -170, a: 46, b: 30, turns: 1, up: 4, pace: 0.1, size: 1.15, color: '#6fb4d8' },
  { n: 14, x: 190, y: DEEP + 6, z: -112, a: 17, b: 9, turns: 2, up: 2, pace: 0.2, size: 0.85, color: '#ff8a5c' },
] as const
function fishes() {
  const s = new Solid()
  const body: Corner[] = [[0, 0, -1], [0.17, 0, -0.35], [0, 0.4, -0.2], [-0.17, 0, -0.35], [0, -0.36, -0.2], [0, 0, 0.7]]
  const [white, belly, dark] = [paint('#ffffff'), paint('#dcdcdc'), paint('#5a6a7a')]
  for (const [a, b, c, k] of [[0, 1, 2, 0], [0, 2, 3, 0], [0, 4, 1, 1], [0, 3, 4, 1], [5, 2, 1, 0], [5, 3, 2, 0], [5, 1, 4, 1], [5, 4, 3, 1]]) s.triangles([body[a], body[b], body[c]], k ? belly : white)
  s.triangles([[0, 0, 0.6], [0, 0.42, 1.15], [0, 0, 0.98], [0, 0, 0.6], [0, 0, 0.98], [0, -0.4, 1.15]], dark)
  for (const e of [-1, 1]) s.triangles([[e * 0.12, 0.1, -0.72], [e * 0.13, 0.19, -0.64], [e * 0.14, 0.1, -0.56]], dark)
  const m = s.arrays()
  return new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(m.points, 3)).setAttribute('color', new T.BufferAttribute(m.colors, 3))
}
const geometryOf = (s: Solid) => { const m = s.arrays(); return { faces: new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(m.points, 3)).setAttribute('color', new T.BufferAttribute(m.colors, 3)), edges: new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(m.edges, 3)) } }

// ---------- all of it ----------
let made = 0
export function pharosSet(): Set {
  const root = new T.Group()
  const id = `pharos ${++made}`
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const line = Array.from({ length: 5 }, () => new T.Vector3())
  const u = { harborHome: { value: new T.Matrix4() }, harborDay: { value: new T.Color() }, harborBeam: { value: new T.Color() }, harborLine: { value: line }, harborTime: { value: 0 }, harborLarge: { value: 0 }, harborEnds: { value: 1 } }
  const stone = lit(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }), u, { name: 'stone', stone: true })
  const plain = lit(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }), u, { name: 'plain' })
  const ink = lit(new T.LineBasicMaterial({ color: '#2a2430', fog: false }), u, { name: 'ink', drawn: true })
  const piece = (draw: (s: Solid) => void, m: T.Material = stone) => {
    const s = new Solid()
    draw(s)
    const { faces, edges } = geometryOf(s)
    const l = new T.LineSegments(edges, ink)
    l.raycast = () => {}
    return new T.Group().add(new T.Mesh(faces, m), l)
  }
  const sea = piece((s) => { bottom(s); stones(s); sphinx(s); cubes(s, false, [ROCK2, WEEDY, ROCK]) })
  const dry = piece(rooms)
  const jars = piece(library, plain)
  const grass = new T.Mesh(weeds(), lit(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false }), u, { name: 'weeds', sways: true }))
  const slab = piece((s) => { s.add(new T.BoxGeometry(3, SLAB.high, SLAB.z1 - SLAB.z0).translate((SLAB.x0 + SLAB.x1) / 2 + 0.3, FLOOR + SLAB.high / 2, (SLAB.z0 + SLAB.z1) / 2), PALE, 20); for (let i = 0; i < 3; i++) s.add(new T.TorusGeometry(1.2 + i * 0.95, 0.12, 4, 28).rotateY(PI / 2).translate(SLAB.x1 - 0.1, HIGH, -107.6), CUT2, 60) }, plain)

  // ---------- fish
  const shoal = fishes()
  const swarm = SCHOOLS.map((o) => { const all = new T.InstancedMesh(shoal, plain, o.n); all.raycast = () => {}; all.frustumCulled = false; for (let i = 0; i < o.n; i++) all.setColorAt(i, paint(o.color).multiplyScalar(0.85 + 0.3 * dot(i))); return { o, all } })
  const dummy = new T.Object3D()
  const swim = (time: number) => {
    for (const { o, all } of swarm) {
      for (let i = 0; i < o.n; i++) {
        const at = (t: number): Corner => { const a = t * o.pace + (i / o.n) * (o.n > 30 ? 2.2 : 2 * PI) + dot(i) * 0.5; const k = 0.72 + 0.5 * dot(i * 3.1); return [o.x + sin(a) * o.a * k, o.y + sin(a * 1.7 + i) * o.up * 0.5 + (dot(i * 5.3) - 0.5) * o.up, o.z + (o.turns === 2 ? sin(a * 2) * 0.62 : cos(a)) * o.b * k] }
        const [p, q] = [at(time), at(time + 0.12)]
        dummy.position.set(...p)
        dummy.rotation.set(0, atan2(p[0] - q[0], p[2] - q[2]) + 0.16 * sin(time * 9 + i * 2), 0)
        dummy.scale.setScalar(o.size * (0.8 + 0.4 * dot(i * 7.7)))
        dummy.updateMatrix()
        all.setMatrixAt(i, dummy.matrix)
      }
      all.instanceMatrix.needsUpdate = true
    }
  }
  swim(0)

  // ---------- the surface, from above and from below
  const flat = (all: Point[]) => new T.ShapeGeometry(new T.Shape(all.map(([x, z]) => new T.Vector2(x, -z)))).rotateX(-PI / 2)
  const shore = PIT.filter(([x], i) => x >= 142 || i > 11)
  const over = detailed(still(new T.MeshLambertMaterial({ color: OUTSIDE.light.water, transparent: true, opacity: 0.8, depthWrite: false })), 'water')
  const top = new T.Mesh(flat(shore), over)
  const roof = new T.Mesh(flat(shore), lit(new T.MeshBasicMaterial({ fog: false, side: T.BackSide }), u, { name: 'surface', after: FROM_BELOW }))
  const pool = new T.Mesh(flat(rect(POOL.x0, POOL.z0, POOL.x1 - POOL.x0, POOL.z1 - POOL.z0)), lit(new T.MeshBasicMaterial({ fog: false, side: T.DoubleSide, transparent: true, opacity: 0.72, depthWrite: false }), u, { name: 'surface', after: FROM_BELOW }))
  top.renderOrder = pool.renderOrder = 1

  // ---------- the mirrors, and the bar of light
  const bronze = MIRRORS.map((m, i) => {
    const g = piece((s) => {
      s.add(new T.CylinderGeometry(m.r, m.r, 0.24, 24).rotateZ(PI / 2), paint('#d9a050'), 40)
      s.add(new T.CylinderGeometry(m.r * 0.86, m.r * 0.86, 0.06, 24).rotateZ(PI / 2).translate(0.13, 0, 0), paint('#ffe0a0'), 40)
      s.add(new T.TorusGeometry(m.r, 0.16, 6, 28).rotateY(PI / 2), paint('#8f5f2c'), 60)
      for (const e of [-1, 1]) s.add(new T.BoxGeometry(0.3, m.r + 1, 0.34).translate(0, -(m.r + 1) / 2, e * (m.r + 0.3)), paint('#8f5f2c'), 20)
      s.add(new T.BoxGeometry(0.4, 0.34, m.r * 2 + 0.94).translate(0, -m.r - 1, 0), paint('#8f5f2c'), 20)
      s.add(new T.CylinderGeometry(0.3, 0.3, 0.9, 8).translate(0, -m.r - 1.4, 0), paint('#8f5f2c'), 40)
    }, plain)
    g.position.set(m.x, HIGH, m.z)
    const foot = piece((s) => { s.add(new T.CylinderGeometry(1.4, 1.7, 0.6, 12).translate(m.x, FLOOR + 0.3, m.z), PALE, 40); for (let n = 0; n < NOTCHES; n++) { const a = facing(i, n); s.line([m.x + cos(a) * 1, FLOOR + 0.63, m.z + sin(a) * 1], [m.x + cos(a) * 1.4, FLOOR + 0.63, m.z + sin(a) * 1.4]) } }, plain)
    root.add(g, foot)
    return g
  })
  const bar = new T.CylinderGeometry(1, 1, 1, 8, 1, true).rotateX(PI / 2).translate(0, 0, 0.5)
  const [wide, core] = [0.2, 0.42].map((opacity) => still(new T.MeshBasicMaterial({ transparent: true, opacity, depthWrite: false, fog: false, side: T.DoubleSide })))
  const bars = Array.from({ length: 4 }, () => { const g = new T.Group().add(new T.Mesh(bar, wide), new T.Mesh(bar, core)); g.children[0].scale.set(0.85, 0.85, 1); g.children[1].scale.set(0.42, 0.42, 1); for (const c of g.children) c.renderOrder = 3; root.add(g); return g })
  // ---------- light that comes down in shafts
  const [ray, tone]: number[][] = [[], []]
  for (let i = 0; i < 13; i++) {
    const [x, z] = [172 + 220 * dot(i * 3.7 + 2), -300 + 270 * dot(i * 5.3 + 1)]
    if (!inside(PIT, x, z) || !inside(PIT, x + 8, z + 10)) continue
    const [w, a] = [1.6 + 3.4 * dot(i * 2.9), 0.07 + 0.07 * dot(i * 8.3)]
    for (const turn of [0.6, 2.2]) {
      const [c, d] = [cos(turn) * w, sin(turn) * w]
      const p: [Corner, number][] = [[[x - c, -0.1, z - d], a], [[x + c, -0.1, z + d], a], [[x + 8 + c * 1.7, DEEP + 5, z + 10 + d * 1.7], 0], [[x + 8 - c * 1.7, DEEP + 5, z + 10 - d * 1.7], 0]]
      for (const n of [0, 1, 2, 0, 2, 3]) ray.push(...p[n][0]), tone.push(1, 1, 1, p[n][1])
    }
  }
  const shafts = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(ray, 3)).setAttribute('color', new T.Float32BufferAttribute(tone, 4)), still(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: T.DoubleSide })))
  shafts.renderOrder = 2
  root.add(shafts, sea, dry, jars, slab, grass, ...swarm.map((o) => o.all), top, roof, pool)

  // ---------- how far somebody has got
  const quest = QUESTS.find((q) => q.id === 'borrowed')!
  const count = () => { const s = story(); if (s.done.includes('borrowed')) return 3; const { i, now } = stepOf(s, quest); return i > 2 ? 3 : i === 2 ? now : 0 }
  const had = count()
  const [notch, shown] = [MIRRORS.map((m, i) => (i < had ? 0 : m.notch)), MIRRORS.map((m, i) => (i < had ? 0 : m.notch))]
  let [right, open, laid, shut, last, breath, drip] = [had, had === 3 ? 1 : 0, false, null as boolean | null, '', BREATH, 5]
  const own: Set['own'] = []
  const offer = () => { own.length = 0; MIRRORS.forEach((m, i) => { if (i >= right) own.push({ id: m.id, name: i ? 'Another mirror of bronze' : 'A mirror of bronze', hint: 'E to turn it by a notch', x: m.x, z: m.z, y: FLOOR }) }) }
  offer()
  const me = { x: 0, y: 99, z: 0 }
  let clunk = false
  const block_ = { kind: 'wall' as const, outline: rect(SLAB.x0, SLAB.z0, SLAB.x1 - SLAB.x0, SLAB.z1 - SLAB.z0), low: FLOOR, high: FLOOR + SLAB.high }
  const [warm, silver, white] = [paint('#fff0c4'), paint('#ffd08a'), paint('#ffffff')]
  const [from, least_] = [new T.Vector3(), new T.Color()]
  /** Out of breath, and on the way to some air. */
  let floating = false
  return {
    root, own,
    use(what) {
      const i = MIRRORS.findIndex((m) => m.id === what)
      if (i < right) return false
      notch[i] -= 1
      clunk = true
      return true
    },
    within: (x, z, y) => inRock(x, z, y) || (y < -5 && !!wet(x, z, y)),
    via: () => null,
    lead: (at, goals) => goals.slice(0, inRock(at.x, at.z, at.y) ? 9 : 1).map((to) => lead([at.x, at.y, at.z], right < 3 && wants(story(), 'pharos:light') ? [MIRRORS[right].x, MIRRORS[right].z, FLOOR] : to)),
    shows: () => open > 0.9,
    wet(x, z, y) { const w = wet(x, z, y); return w && { ...w, out: breath <= 0 || (floating && me.y < -4.8) } },
    says() {
      if (wet(me.x, me.z, me.y) && me.y < -5.5) return { say: breath <= 0 ? 'Up you go' : `Breath for ${Math.ceil(breath)} seconds`, hint: 'you swim where you look, and Space takes you up' }
      if (inRock(me.x, me.z, me.y) && wants(story(), 'pharos:light') && hypot(me.x - MIRRORS[right].x, me.z - MIRRORS[right].z) > 7) return { say: daylight().dark < 0.6 ? 'Sun comes in through a slot under the roof' : 'The fort has its lamps on, and some of that comes in through a slot', hint: right ? 'the next mirror passes it on' : 'it falls on a mirror' }
      return null
    },
    tick(h, seconds, sounds) {
      root.position.y = h.ground
      root.updateWorldMatrix(true, false)
      u.harborHome.value.copy(root.matrixWorld).invert()
      Object.assign(me, { x: h.me.x, y: h.me.y, z: h.me.z })
      if (lost(me.x, me.z, me.y)) {
        const [a, b] = [root.localToWorld(new T.Vector3(me.x, 0, me.z)), root.localToWorld(new T.Vector3(YARDSPOT[0], 0, YARDSPOT[2]))]
        return h.ride(YARDSPOT[1] - me.y + 0.1, [b.x - a.x, b.z - a.z])
      }
      const light = daylight()
      const near = hypot(me.x - 150, me.z + 60) < 1100
      root.visible = near
      if (!laid) laid = true
      const spot = `${h.spot.x} ${h.spot.z} ${h.spot.turn}`
      if (spot !== last) last = spot, moveLot(id, h.spot)
      u.harborTime.value += seconds * (calm ? 0.25 : 1)
      u.harborDay.value.copy(light.land).lerp(white, 0.1 * light.day)
      // it is never so dark down there that one can't find the way
      const least = 0.2 - 0.299 * u.harborDay.value.r - 0.587 * u.harborDay.value.g - 0.114 * u.harborDay.value.b
      if (least > 0) u.harborDay.value.add(least_.set(least * 0.8, least, least * 1.25))
      u.harborLarge.value += ((LIGHTS.large ? 0.95 : 0) - u.harborLarge.value) * (1 - Math.exp(-14 * seconds))
      u.harborBeam.value.copy(light.dark < 0.6 ? warm : silver).multiplyScalar(light.dark < 0.6 ? 1 : 0.8)
      wide.color.copy(core.color.copy(light.dark < 0.6 ? warm : silver))
      if (near && !calm) swim(u.harborTime.value)
      const rock = inRock(me.x, me.z, me.y)
      dry.visible = near
      // only from below: from above the water hides them
      shafts.visible = me.y < -5
      shafts.material.color.copy(u.harborDay.value)
      jars.visible = slab.visible = rock
      // ---------- breath
      const under = !!wet(me.x, me.z, me.y) && me.y < -5.2
      const was = breath
      breath = breathe(breath, under, seconds)
      if (breath <= 0) floating = true
      if (!under) floating = false
      if (under && breath < 10 && Math.floor(breath) !== Math.floor(was)) sounds.hum()
      if ((rock || under) && (drip -= seconds) < 0) drip = 3 + 6 * Math.random(), sounds.drip?.()
      if (under && me.y < -14 && hypot(me.x - SPHINX.x, me.z - SPHINX.z - 8) < 17 && wants(story(), 'pharos:dive')) sounds.bell(), did('pharos:dive')
      // ---------- mirrors
      shown.forEach((n, i) => { const d = notch[i] - n; shown[i] = abs(d) < 0.01 ? notch[i] : n + Math.sign(d) * min(abs(d), seconds * 3.2) })
      if (clunk) clunk = false, sounds.rock()
      const b = beam(shown, open < 0.4)
      if (b.right > right && notch[right] === shown[right] && wants(story(), 'pharos:light')) {
        right++
        offer()
        did('pharos:light')
        sounds.bell()
        if (right === 3) sounds.rock()
      }
      bronze.forEach((g, i) => { g.rotation.y = -facing(i, shown[i]) })
      open = min(1, open + (right === 3 ? seconds / 3.4 : 0))
      slab.position.y = -open * (SLAB.high + 0.4)
      if (shut !== open < 0.85) { shut = open < 0.85; if (shut) addGround(id, [block_], h.spot); else dropLot(id) }
      b.line.forEach((p, i) => line[i].set(...p))
      u.harborEnds.value = b.line.length - 1
      bars.forEach((g, i) => {
        g.visible = rock && i < b.line.length - 1
        if (!g.visible) return
        from.copy(line[i + 1]).sub(line[i])
        g.position.copy(line[i])
        g.scale.set(1, 1, from.length())
        g.rotation.set(0, 0, 0)
        g.quaternion.setFromUnitVectors(FORWARD, from.normalize())
      })
    },
    dispose() {
      dropLot(id)
      for (const { all } of swarm) all.dispose()
      scrap(root)
    },
  }
}
const FORWARD = new T.Vector3(0, 0, 1)
