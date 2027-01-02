/**
 * A village with a river, on the way home. One walks down the only street there is with Tilda, to the last house, and stands at the gate. Nobody in it ever finds out
 * that somebody was there. The words are in rules/story/encore.ts.
 */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { dice } from '@/rules/base/rough'
import { GARDEN, GATE, LULL, THEN, TILDA, VILLAGE, WALK } from '@/rules/story/encore'
import { wants } from '@/rules/story/story'
import type { Solid } from '@/engine/paint/solid'
import { still } from '@/scene/earth/land'
import { type Coat, tasting } from '@/scene/kit/coats'
import { can, orb } from '@/scene/kit/exoparts'
import { box, type Draw, paint, Pile, poly, posed, say, sheet, troupe } from '@/scene/kit/kit'
import { TILDA as HER } from '@/scene/people/cast'
import { buildPerson } from '@/scene/people/person'
import { bar, thing } from '@/scene/space/surface'
import { buildShip, STANDS } from '@/scene/vehicles/ship'
import { ask, did, speak, story } from '@/state/story'
import type { Around, Maker, Stage } from './towns'

const { PI, atan2, cos, hypot, max, min, sin } = Math
/** A dome over it, as the sky of a whole world would be far too large for one street: what is left of the sun in bands, the first stars, and hills. */
const EVENING = /* glsl */ `
  varying vec3 at;
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float hill(float a, float k) { return sin(a * 3.0 + k) * 0.5 + sin(a * 7.0 + k * 2.3) * 0.28 + sin(a * 13.0 - k) * 0.12; }
  void main() {
    vec3 d = normalize(at);
    float a = atan(d.x, -d.z), up = d.y, west = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(vec2(-0.5, -0.86)));
    float e = up + sin(a * 2.0 + 1.0) * 0.016 - west * 0.13, w = fwidth(e);
    vec3 c = vec3(0.066, 0.064, 0.186);
    c = mix(vec3(0.105, 0.088, 0.262), c, smoothstep(-w, w, e - 0.46));
    c = mix(vec3(0.187, 0.118, 0.325), c, smoothstep(-w, w, e - 0.26));
    c = mix(vec3(0.376, 0.165, 0.335), c, smoothstep(-w, w, e - 0.13));
    c = mix(vec3(0.680, 0.262, 0.270), c, smoothstep(-w, w, e - 0.04));
    c = mix(vec3(0.930, 0.480, 0.270), c, smoothstep(-w, w, e + 0.03));
    vec2 s = vec2(a * 15.0, asin(clamp(up, -1.0, 1.0)) * 17.0), i = floor(s);
    float r = length(fract(s) - 0.2 - 0.6 * vec2(hash(i + 3.0), hash(i + 9.0)));
    if (hash(i) > 0.62 && e > 0.2) c = mix(vec3(1.0, 0.91, 0.76), c, smoothstep(0.0, abs(dFdy(s.y)) + abs(dFdx(s.y)) + 0.01, r - 0.02 - 0.03 * hash(i + 5.0)));
    float h = 0.055 + hill(a, 1.0) * 0.022; c = mix(vec3(0.118, 0.090, 0.205), c, smoothstep(-w, w, up - h));
    h = 0.026 + hill(a * 1.0, 4.0) * 0.016; c = mix(vec3(0.060, 0.068, 0.128), c, smoothstep(-w, w, up - h));
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`
const LAMP = '#ffd27a'
const [WOOD, DARK, STONE, TILE, GRASS, PATH, WATER, SKY_] = ['#8a6248', '#4a3a48', '#8f8aa0', '#7a4a52', '#5f7a5a', '#a08f84', '#7f7fc0', '#ffb98a'].map(paint)
/** The way down the street, from the ship to the gate. */
const WAY: Point[] = [[6, 50], [3, 10], [-3, -40], [2, -95], [-4, -134], [VILLAGE.gate[0] + 4.6, VILLAGE.gate[1] - 0.6]]
/** Somebody older, who is only ever seen through a window. */
const OLD: Coat = { tall: 5.1, coat: '#7a5a6a', scarf: '#e8c9a0', hat: 'cloth', hatted: '#c98a5a', skin: '#c99a78', apron: true }
const lights = (c: string) => still(new T.MeshBasicMaterial({ color: c, fog: false, side: T.DoubleSide }))

/** A house with a steep roof: w along the street, d deep. Its front is to +z. */
const house = (w: number, d: number, high: number, wall: string, seed: number): Draw => (q, f) => {
  const [side, trim] = [paint(wall), paint('#efe2d0')]
  box(q, -w / 2 - 0.4, 0, -d / 2 - 0.4, w + 0.8, 1.2, d + 0.8, STONE)
  box(q, -w / 2, 1.2, -d / 2, w, high, d, side)
  const [e, t] = [high + 1.2, high + 1.2 + d * 0.62]
  for (const k of [-1, 1]) { q.triangles([[k * w / 2, e, -d / 2], [k * w / 2, e, d / 2], [k * w / 2, t, 0]], side); q.line([k * w / 2, e, -d / 2], [k * w / 2, t, 0], [k * w / 2, e, d / 2]); const [x, z] = [w / 2 + 1, d / 2 + 1.2]; poly(q, [[-x, e - 0.8, k * z], [x, e - 0.8, k * z], [x, t + 0.3, 0], [-x, t + 0.3, 0]], TILE); for (let i = 1; i < 5; i++) { const y = e - 0.8 + ((t + 1.1 - e) * i) / 5; const v = z * (1 - i / 5); f.line([-x, y + 0.06, k * v], [x, y + 0.06, k * v]) } }
  box(q, w * 0.24, t - d * 0.3, -1, 2.2, d * 0.3 + 3, 2.2, STONE)
  // beams, a door, and a bench next to it, where nobody sits at this hour
  for (const x of [-w / 2, w / 2 - 0.6]) box(q, x, 1.2, d / 2 - 0.1, 0.6, high, 0.3, DARK); box(q, -w / 2, high * 0.56 + 1.2, d / 2 - 0.1, w, 0.5, 0.3, DARK)
  const door = seed % 2 ? w * 0.28 : -w * 0.3
  box(q, door - 1.7, 1.2, d / 2, 3.4, 7.2, 0.24, trim); box(q, door - 1.4, 1.2, d / 2 + 0.1, 2.8, 6.8, 0.24, paint(['#3f6a78', '#8a4a3f', '#5f7a4a'][seed % 3])); box(q, door - 2, 0, d / 2, 4, 1.2, 1.8, STONE)
}
/** A window in a wall that looks to +z: the frame, and what shines out of it. */
const sash = (q: Solid, x: number, y: number, z: number, w: number, h: number) => { const t = paint('#efe2d0'); box(q, x - w / 2 - 0.3, y - 0.3, z, w + 0.6, 0.3, 0.5, t); box(q, x - w / 2 - 0.3, y + h, z, w + 0.6, 0.3, 0.4, t); for (const k of [-w / 2 - 0.3, -0.1, w / 2]) box(q, x + k, y, z, k === -0.1 ? 0.2 : 0.3, h, 0.3, t) }
const willow = (seed: number): Draw => (q) => {
  const roll = dice(seed)
  bar(q, [0, 0, 0], [0.8, 9, 0.4], 1.7, WOOD); bar(q, [0.8, 9, 0.4], [-1.6, 14, 0], 1, WOOD); bar(q, [0.8, 9, 0.4], [4, 13.6, 1], 0.9, WOOD)
  for (let i = 0; i < 5; i++) q.add(new T.IcosahedronGeometry(3.4 + roll() * 1.6, 1).scale(1.2, 0.72, 1.2).translate(cos(i * 1.3) * 4, 14.6 + roll() * 2, sin(i * 1.3) * 4), i % 2 ? GRASS : paint('#708a62'), 30)
  for (let i = 0; i < 17; i++) { const a = i * 0.37; const r = 5.6 + roll() * 2; bar(q, [cos(a) * r, 14.4, sin(a) * r], [cos(a) * (r + 1.2), 4.4 + roll() * 4, sin(a) * (r + 1.2)], 0.6, i % 2 ? GRASS : paint('#708a62')) }
}

export const river: Maker = (s: Stage, a: Around) => {
  const { sound } = a
  s.own.quiet = 'Not here'
  s.own.begin = { x: VILLAGE.ship[0] + 7, y: 0, z: VILLAGE.ship[1] - 10, yaw: 0 }
  const roll = dice(31)

  const dome = new T.Mesh(new T.SphereGeometry(1500, 48, 24), still(new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 at; void main() { at = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: EVENING })))
  dome.raycast = () => {}
  dome.renderOrder = -1
  s.root.add(dome)

  // ---------- the village ----------
  const all = new Pile()
  all.put((q, f) => {
    // the street, which isn't paved, and bends where somebody once had a tree
    const p = new T.CatmullRomCurve3(([[4, 90], ...WAY, [VILLAGE.house[0] + 5, VILLAGE.house[1] + 12]] as Point[]).map(([x, z]) => new T.Vector3(x, 0, z))).getPoints(60)
    for (let i = 1; i < p.length; i++) { const w = (k: number) => 5 * (k > 54 ? 0.42 : 1) + sin(k * 1.7) * 0.5; poly(q, [[p[i - 1].x - w(i - 1), 0.05, p[i - 1].z], [p[i - 1].x + w(i - 1), 0.05, p[i - 1].z], [p[i].x + w(i), 0.05, p[i].z], [p[i].x - w(i), 0.05, p[i].z]], PATH, false) }
    // the river, next to it all the way
    const bank = (z: number) => 46 + sin(z * 0.021) * 9
    for (let z = 220; z > -420; z -= 10) { const [u, v] = [bank(z), bank(z - 10)]; poly(q, [[u, 0.06, z], [u + 34, 0.06, z], [v + 34, 0.06, z - 10], [v, 0.06, z - 10]], WATER, false); q.line([u, 0.08, z], [v, 0.08, z - 10]); q.line([u + 34, 0.08, z], [v + 34, 0.08, z - 10]); if (z % 30 === 10) { const x = u + 8 + roll() * 18; f.line([x, 0.1, z], [x + 1, 0.1, z - 7]); poly(q, [[x + 3, 0.09, z], [x + 4.4, 0.09, z], [x + 4, 0.09, z - 8], [x + 3, 0.09, z - 8]], SKY_, false) } }
    for (let i = 0; i < 46; i++) { const z = 130 - i * 9.3; const x = bank(z) - 1.5 - roll() * 3; for (let k = 0; k < 4; k++) bar(q, [x + k * 0.4, 0, z + k * 0.3], [x + k * 0.6 - 0.5, 2.6 + roll() * 2.4, z + k * 0.3], 0.13, i % 3 ? GRASS : paint('#8a7f5a')) }
    // low walls of stone along the street, and a small bridge
    for (const [x, z, w, d] of [[-13, 8, 1.2, 26], [14, -26, 1.2, 30], [-14, -72, 1.2, 30], [14, -96, 1.2, 24]] as const) { box(q, x - w / 2, 0, z - d / 2, w, 2.4, d, STONE); box(q, x - w / 2 - 0.2, 2.4, z - d / 2, w + 0.4, 0.4, d, paint('#a9a3b4')) }
    for (let i = 0; i < 12; i++) { const k = i / 11; box(q, 42 + k * 44, 0.4 + sin(k * PI) * 3.4, -52, 4.2, 0.5, 7, WOOD); if (i % 2 === 0) for (const z of [-52, -45.3]) box(q, 43 + k * 44, 0.9 + sin(k * PI) * 3.4, z, 0.4, 3, 0.4, DARK) }
  })
  const pane = new T.Group()
  const HOUSES: [x: number, z: number, turn: number, w: number, d: number, high: number, wall: string, lit: boolean][] = [
    [-32, 34, PI / 2, 24, 20, 12, '#c9a58a', true], [30, 18, -PI / 2, 20, 17, 11, '#b8a8b0', false], [-31, -8, PI / 2, 21, 18, 14, '#a8b0a0', false], [29, -28, -PI / 2, 22, 17, 12, '#c9b090', true],
    [-33, -52, PI / 2, 26, 20, 12, '#b89a92', false], [28, -74, -PI / 2, 19, 16, 11, '#a5a8b8', false], [-31, -100, PI / 2, 22, 18, 12, '#c4ac8c', false],
  ]
  for (const [i, [x, z, turn, w, d, high, wall, on]] of HOUSES.entries()) {
    all.put(house(w, d, high, wall, i), x, 0, z, turn)
    all.put((q) => { for (const u of [-w * 0.06, w * 0.42 * (i % 2 ? -1 : 1)]) sash(q, u, 4.4, d / 2, 3, 3.4); sash(q, 0, 10, d / 2, 2.6, 2.6) }, x, 0, z, turn)
    for (const [u, y, ww, h] of [[-w * 0.06, 4.4, 3, 3.4], [w * 0.42 * (i % 2 ? -1 : 1), 4.4, 3, 3.4], [0, 10, 2.6, 2.6]] as const) { const o = new T.Mesh(new T.PlaneGeometry(ww, h).translate(u, y + h / 2, d / 2 + 0.06), lights(on && y < 9 ? LAMP : '#3a3a5c')); o.position.set(x, 0, z); o.rotation.y = turn; pane.add(o) }
    s.wall(x, z, w + 0.8, d + 0.8, high + 8, (-turn * 180) / PI)
  }
  s.root.add(pane)
  for (const [i, [x, z]] of ([[38, 56], [40, -120], [-44, -140], [33, -178], [-56, -210], [42, -236]] as Point[]).entries()) { all.put(willow(i + 3), x, 0, z, i); s.wall(x, z, 2.4, 2.4, 12) }

  // ---------- the last house ----------
  const [hx, hz] = VILLAGE.house
  const [W, D, H] = [34, 24, 13]
  all.put((q, f) => {
    const wall = paint('#cdb092')
    // as the others, but with a front one can look into: the window of a place where people used to sit down
    box(q, -W / 2 - 0.4, 0, -D / 2 - 0.4, W + 0.8, 1, D + 0.8, STONE)
    for (const [x, w] of [[-W / 2, 8], [3, W / 2 - 3]] as const) box(q, x, 1, D / 2 - 0.8, w, H, 0.8, wall)
    box(q, -9, 1, D / 2 - 0.8, 12, 2.6, 0.8, wall); box(q, -9, 10, D / 2 - 0.8, 12, H - 9, 0.8, wall)
    box(q, -W / 2, 1, -D / 2, W, H, 0.8, wall); for (const k of [-W / 2, W / 2 - 0.8]) box(q, k, 1, -D / 2, 0.8, H, D, wall); box(q, -W / 2, H + 1, -D / 2, W, 0.4, D, DARK)
    const [e, t] = [H + 1, H + 1 + D * 0.6]
    for (const k of [-1, 1]) { q.triangles([[(k * W) / 2, e, -D / 2], [(k * W) / 2, e, D / 2], [(k * W) / 2, t, 0]], wall); q.line([(k * W) / 2, e, -D / 2], [(k * W) / 2, t, 0], [(k * W) / 2, e, D / 2]); const [x, z] = [W / 2 + 1.4, D / 2 + 1.8]; poly(q, [[-x, e - 1.1, k * z], [x, e - 1.1, k * z], [x, t + 0.3, 0], [-x, t + 0.3, 0]], TILE); for (let i = 1; i < 6; i++) { const y = e - 1.1 + ((t + 1.4 - e) * i) / 6; f.line([-x, y + 0.06, k * z * (1 - i / 6)], [x, y + 0.06, k * z * (1 - i / 6)]) } }
    box(q, 9, t - 7, -2, 3, 11, 3, STONE)
    for (const x of [-9.3, -3.1, 2.7]) box(q, x, 3.6, D / 2 - 0.5, 0.5, 6.4, 0.7, DARK); box(q, -9.6, 3.2, D / 2 - 0.4, 13, 0.5, 1.4, WOOD); box(q, -9.4, 6.9, D / 2 - 0.4, 12.6, 0.3, 0.4, DARK)
    // the door, and over it an iron arm that a sign used to hang from
    box(q, 7.2, 1, D / 2, 4, 7.8, 0.3, WOOD); box(q, 7.6, 1, D / 2 + 0.16, 3.2, 7.3, 0.24, paint('#3f6a78')); orb(q, 10.2, 4.6, D / 2 + 0.6, 0.18, paint('#e0a549'), 9); box(q, 6.6, 0, D / 2, 5.2, 0.9, 2.6, STONE)
    bar(q, [5.4, 11.6, D / 2], [5.4, 11.6, D / 2 + 4.4], 0.3, DARK); bar(q, [5.4, 9.6, D / 2], [5.4, 11.4, D / 2 + 3], 0.2, DARK); for (const z of [1.6, 3.8]) bar(q, [5.4, 11.6, D / 2 + z], [5.4, 10.9, D / 2 + z], 0.1, DARK)
    // what one sees in there: a shelf, a stove with a pot on it, and far too many chairs
    box(q, -W / 2 + 0.8, 1, -D / 2 + 0.8, W - 1.6, 0.1, D - 1.6, WOOD); sheet(q, -9, 1, -D / 2 + 1, 12, H - 1, paint('#e0b07a')); for (const y of [7.4, 9.4]) { box(q, -8.6, y, -D / 2 + 1, 11, 0.3, 1.4, WOOD); for (let i = 0; i < 8; i++) can(q, -8 + i * 1.4, y + 0.3, -D / 2 + 1.7, 0.36, 0.8, paint(['#d9604a', '#efe2d0', '#3f8a88'][i % 3]), 10) }
    box(q, 0, 1, 1.6, 4.4, 3.4, 3.4, DARK); can(q, 1.4, 4.4, 3.2, 0.9, 1.1, paint('#c9744a'), 16)
    for (let i = 0; i < 5; i++) { box(q, -12 + i * 3, 1, -5, 1.7, 1.9, 1.7, WOOD); box(q, -12 + i * 3, 2.9, -5, 1.7, 2, 0.24, WOOD) }
  }, hx, 0, hz)
  s.wall(hx, hz, W + 1, D + 1, 24)
  // its garden. Somebody sees to it every day
  all.put((q) => {
    const flowers = ['#e8637a', '#ffd27a', '#c9a5e8', '#ff9a6a', '#fff3dc'].map(paint)
    for (let i = 0; i < 96; i++) { const [x, z] = [-30 + roll() * 46, -182 + roll() * 26]; if (Math.abs(x - VILLAGE.gate[0] - 2 + (z + 168) * 0.02) < 4.6) continue; const h = 0.8 + roll() * 1.9; bar(q, [x, 0, z], [x + 0.1, h, z], 0.1, GRASS); q.add(new T.SphereGeometry(0.3 + roll() * 0.16, 8, 6).scale(1, 0.7, 1).translate(x + 0.1, h, z), flowers[i % 5], 60) }
    for (let i = 0; i < 9; i++) q.add(new T.IcosahedronGeometry(1.5, 1).scale(1.3, 0.8, 1).translate(-29 + i * 5.6 + (i > 3 ? 4 : 0), 0.9, -183), GRASS, 30)
    // the fence around it, and the gate, which is not shut
    for (let x = -32; x <= 20; x += 1.5) { if (x > -11.4 && x < -4.6) continue; box(q, x, 0, -153.2, 0.5, 3.5, 0.3, paint('#efe2d0')) } for (const [x, w] of [[-32, 21], [-4, 24]] as const) for (const y of [1, 2.6]) box(q, x, y, -153.5, w, 0.3, 0.3, paint('#d8c8b8'))
    for (const x of [-11.4, -4.6]) box(q, x - 0.4, 0, -153.5, 0.8, 4.4, 0.8, paint('#d8c8b8'))
  })
  for (const [x, w] of [[-22, 22], [8, 25]] as const) s.wall(x, -153.3, w, 0.8, 4)
  // the gate is open, and one doesn't go in
  s.wall(-8, -154.6, 8, 1, 9)
  s.pushes.push((x, z) => [max(-70, min(41, x)), max(-215, min(96, z))])
  all.build(s.root, { near: [90, 300], far: [400, 1200] })

  // ---------- the light in the window ----------
  const glowing = new T.Mesh(new T.SphereGeometry(0.5, 14, 10), lights(LAMP))
  glowing.position.set(hx - 7.6, 5.1, hz + D / 2 - 2)
  const shine = new T.PointLight(LAMP, PI * 1.5, 46, 0.5)
  shine.position.set(hx - 5, 8, hz + D / 2 - 5)
  const beam = new T.Mesh(new T.PlaneGeometry(13, 17).rotateX(-PI / 2).translate(hx - 3, 0.12, hz + D / 2 + 9.5), still(new T.MeshBasicMaterial({ color: LAMP, transparent: true, opacity: 0.3, depthWrite: false })))
  const foot = thing((q) => { can(q, 0, 0, 0, 0.5, 0.5, DARK, 12); bar(q, [0, 0.4, 0], [0, 1, 0], 0.2, DARK) })
  foot.position.set(hx - 7.6, 3.7, hz + D / 2 - 2)
  s.root.add(glowing, shine, beam, foot)
  const crew = troupe(s.root, 2)
  const old = crew.add(posed(tasting(OLD, 0), tasting(OLD, 1)))
  crew.build()

  // ---------- who came along ----------
  const ship = buildShip()
  ship.root.position.set(VILLAGE.ship[0] - 13, STANDS, VILLAGE.ship[1] + 8)
  ship.root.rotation.y = 0.5
  s.root.add(ship.root)
  s.wall(VILLAGE.ship[0] - 13, VILLAGE.ship[1] + 8, 13, 15, 9)
  const WEAR = '#39405a'
  const [sx, sz] = VILLAGE.ship
  s.someone(LULL, 'angler', '#44506a', '#c9d4dc', sx - 3, sz + 13, 0, ['Who does the lights here? They’re very good', 'I had this street for nine years. I thought that it was larger'])
  const first = s.someone('The largest of the guards', 'keeper', '#8f7be0', WEAR, sx + 4, sz + 15, 0, ['We’ll wait here', 'I looked up the number. I have it now'])
  first.alien.root.scale.setScalar(1.22)
  s.someone('The second guard', 'stilt', '#8fc98a', WEAR, sx + 9, sz + 12, 0, ['She has been very quiet since the third star', 'It’s nobody’s birthday. I checked'])
  s.someone('The third guard', 'lug', '#e8a05c', WEAR, sx + 13, sz + 8, 0, ['I don’t mind the trash can', 'One can hear the river. I hadn’t known that they make a noise'])
  const her = buildPerson('#fff6e2', HER, undefined, undefined, { thrifty: true })
  s.root.add(her.root)
  const over = s.own.over
  s.own.over = () => { over?.(); her.dispose(); ship.dispose?.() }
  const paper = thing((q) => { box(q, -0.16, 0, -0.11, 0.32, 0.05, 0.22, paint('#fffdf5')) })

  // ---------- what there is to do, which isn't much ----------
  let [busy, talks, walked, out] = [false, 0, +(wants(story(), 'river:lamp') || wants(story(), 'river:back')), wants(story(), 'river:back') ? 1 : 0]
  const ends = WAY.map((_, i) => WAY.slice(0, i + 1).reduce((n, p, k, o) => (k ? n + hypot(p[0] - o[k - 1][0], p[1] - o[k - 1][1]) : 0), 0))
  const whole = ends.at(-1)!
  const along = (k: number) => { const m = max(0, min(1, k)) * whole; const i = max(1, ends.findIndex((e) => e >= m)); const t = (m - ends[i - 1]) / (ends[i] - ends[i - 1]); const [p, q] = [WAY[i - 1], WAY[i]]; return { x: p[0] + (q[0] - p[0]) * t, z: p[1] + (q[1] - p[1]) * t, yaw: atan2(-(q[0] - p[0]), -(q[1] - p[1])) } }
  const quiet = (text: string) => { talks = 1.5 + text.length / 24; sound.mumble(false); say(text) }
  const told = new Set<number>()
  const [gx, gz] = VILLAGE.gate
  const act = (on: string, [x, z]: readonly [number, number], r: number, hint: string, also: () => boolean, what: () => void, before = '') => {
    const now = () => !busy && wants(story(), on)
    s.due(x, z, r, () => (now() && also() ? hint : ''), () => { if (now() && also()) what() })
    if (before) s.act(x, z, r, () => (now() && !also() ? before : ''), () => {})
  }
  act('river:gate', [gx, gz], 7, 'E: stop next to her', () => walked > 0.97, () => did('river:gate'), 'She is on her way')
  act('river:lamp', [gx, gz], 9, 'E: stand with her', () => true, () => {
    busy = true
    talks = 3
    ask(TILDA, GATE.lines, GATE.options, (n) => {
      talks = 3
      speak(TILDA, [GATE.replies[n]], () => {
        // somebody has heard something, or only looks at the weather
        say('Somebody has come to the glass. They look out. Not at you')
        s.later(7, () => { out = 1; sound.tock(0.25) })
        s.later(11, () => { talks = 3; speak(TILDA, [THEN], () => { busy = false; did('river:lamp') }) })
      })
    })
  })
  act('river:back', [sx + 2, sz - 4], 11, 'E: get in', () => walked < 0.06, () => { busy = true; talks = 3; speak(TILDA, [GARDEN], () => { did('river:back'); sound.warp('charge'); s.later(1.4, () => a.home({ ship: true })) }) }, 'She is on her way')
  s.act(sx - 8, sz + 2, 6, () => (!busy && !wants(story(), 'river:back') && !wants(story(), 'river:gate') && !wants(story(), 'river:lamp') ? 'E: go home, with everybody' : ''), () => a.home())
  s.own.marks = () => (wants(story(), 'river:back') ? [{ at: [sx + 2, sz - 4], name: 'The ship' }] : wants(story(), 'river:gate') || wants(story(), 'river:lamp') ? [{ at: [gx, gz], name: 'The last house' }] : [])

  let near = 0
  const was = new T.Vector3()
  s.turns.push((dt, time) => {
    const [going, comes] = [wants(story(), 'river:gate'), wants(story(), 'river:back')]
    talks = max(0, talks - dt)
    dome.position.set(s.me.x, 0, s.me.z)
    // she goes as fast as one goes with her, and waits for whoever looks at the river
    const at = along(walked)
    const off = hypot(s.me.x - at.x, s.me.z - at.z)
    const ahead = comes ? s.me.z > at.z - 3 : s.me.z < at.z + 3
    const pace = (going && walked < 1) || (comes && walked > 0) ? (off < 16 || ahead ? 5.2 : 0) : 0
    walked = max(0, min(1, walked + ((comes ? -1 : 1) * pace * dt) / whole))
    if (going) WALK.forEach((text, i) => { if (!told.has(i) && walked > [0.16, 0.46, 0.76][i]) { told.add(i); quiet(text) } })
    const to = along(walked)
    her.root.position.set(to.x, 0, to.z)
    const yaw = pace ? to.yaw + (comes ? PI : 0) : walked > 0.97 ? atan2(to.x - hx, to.z - hz - D / 2) : talks || walked < 0.06 ? atan2(to.x - s.me.x, to.z - s.me.z) : her.root.rotation.y
    her.root.rotation.y += atan2(sin(yaw - her.root.rotation.y), cos(yaw - her.root.rotation.y)) * min(1, dt * 5)
    her.stride(dt, was.distanceTo(her.root.position) / max(dt, 1e-3), true)
    her.talk(talks > 0)
    was.copy(her.root.position)
    paper.visible = !comes

    // behind the window somebody stirs, tastes, and now and then comes to the glass
    const lit_ = !out
    near += max(-dt * 0.5, min(dt * 0.5, +(busy && lit_) - near))
    const k = near * near * (3 - 2 * near)
    const taste = max(0, min(1, 1.5 - Math.abs((time % 9) - 3)))
    crew.set(old, hx - 0.6 + k * 0.5, 1, hz + 5.8 + k * 3.8, PI + sin(time * 0.4) * 0.12 * (1 - k) - (1 - k) * 0.9, 1, (1 - k) * taste * taste * (3 - 2 * taste))
    crew.moved()
    glowing.visible = beam.visible = lit_
    shine.intensity = lit_ ? PI * (1.5 + sin(time * 1.7) * 0.05) : 0
  })
  her.carry(paper, 'palm')
}
