/**
 * What stands around the Colosseum on the morning it opened, and who has come: the paved square with its boundary stones, the porticus and
 * the town behind it, the gilded giant, the fountain that sweats, a temple on its hill, and fifty thousand people. All of it is in the frame of
 * the building (rules/places/colosseum.ts). Those one can touch are drawn; the rest of the crowd is painted, one strip of cloth for each row.
 */
import * as T from 'three'
import { at, BAYS, isGate, bayOf, DOWN, lower, RINGS, upper, whereIn } from '@/rules/places/colosseum'
import { SQUARE, STAIR, SUN, YARD } from '@/rules/places/eighty'
import type { Point } from '@/rules/home/plan'
import { made } from '@/engine/paint/finishes'
import { still } from '@/scene/earth/land'
import { Kit } from '@/scene/earth/landmarks'
import { cypress, pine, Site, STONES } from '@/scene/earth/roman/parts'
import type { Corner } from '@/engine/paint/solid'
import { rush, type Steps } from '@/engine/render/warm'
import type { Draw } from '@/scene/kit/kit'
import { dot, Mason } from './mason'
import { drawn, SHADE } from './whole'

const { cos, sin, PI, atan2, hypot, floor, round } = Math
const up = (p: Point, y: number): Corner => [p[0], y, p[1]]
const paint = (c: string) => new T.Color(c)
/** Which way something at a spot looks whose front is to the arena, as the plan has it: degrees clockwise. */
export const inward = (u: number, d: number) => { const [a, b] = [at(u, d), at(u, d + 1)]; return (atan2(-(b[0] - a[0]), b[1] - a[1]) * 180) / PI }
/** The same for somebody who walks: which way they face who go from one spot to the other. */
export const facing = (a: Point, b: Point) => atan2(-(b[0] - a[0]), -(b[1] - a[1]))

// ---------- people ----------
export type Wear = { tunic: string; /** What is thrown over it, and its hem. */ wrap?: string; hem?: string; skin: string; hair: string; long?: boolean; bun?: boolean; tall?: number }
const SKIN = ['#f0c9a6', '#e8bd98', '#d09f78', '#c08a62', '#a97650', '#7c5238']
const HAIR = ['#2f2a2b', '#4a3528', '#6d4630', '#8a5a3c', '#b8b0a2']
const [WOOL, WRAPS] = [['#fbf4e2', '#f3e6c8', '#d9b98a', '#b9603f', '#8f3d34', '#5f7f9a', '#7d8f5a', '#d9a441', '#c98f9a'], ['#fffaf0', '#f7efdc', '#a8443a', '#3f6f8a', '#5f7f4f', '#c98a3c', '#8a5f7a']]
const of = <V>(all: readonly V[], n: number) => all[floor(dot(n) * all.length) % all.length]
/** Somebody out of the crowd: always the same one for the same number. */
export function citizen(n: number): Wear {
  const long = dot(n * 1.7 + 3) < 0.42
  // whoever has the right to a toga has put it on today
  const toga = !long && dot(n * 2.3 + 9) < 0.4
  return { tunic: toga ? '#fbf4e2' : of(WOOL, n * 3.1 + 1), wrap: toga ? '#fffaf0' : dot(n + 0.4) < 0.6 ? of(WRAPS, n * 1.3 + 5) : undefined, hem: toga && dot(n * 5.1) < 0.3 ? '#8a2f4a' : undefined, skin: of(SKIN, n * 4.3 + 2), hair: of(HAIR, n * 6.1 + 7), long, bun: long, tall: 0.93 + dot(n * 7.7) * 0.13 }
}
/** How high the seat is under somebody who sits. */
const SEAT = 1.5
/** Five and a half feet of somebody, who looks to -z. step: which foot is in front, or 0. */
export const roman = (o: Wear, step: -1 | 0 | 1 = 0, how: 'stands' | 'sits' | 'cheers' = 'stands'): Draw => (q) => {
  const k = Object.assign(new Kit(), { s: q })
  const [tunic, wrap, skin, hair, leather] = [o.tunic, o.wrap ?? o.tunic, o.skin, o.hair, '#7a4a30'].map(paint)
  const sits = how === 'sits'
  // everything over the hips comes down as far as the seat is lower than the hips are
  const h = sits ? -1.32 : 0
  const N = 7
  const ring = (rx: number, rz: number, y: number, z = 0): Corner[] => Array.from({ length: N }, (_, i) => [cos((i / N) * PI * 2) * rx, y + h, sin((i / N) * PI * 2) * rz + z])
  const body = [ring(0.5, 0.36, 2.72), ring(0.47, 0.33, 3.3), ring(0.62, 0.36, 4.1), ring(0.52, 0.32, 4.52), ring(0.17, 0.17, 4.72)]
  if (sits) {
    // a lap, with the cloth over it
    k.loft([[[-0.62, SEAT + 0.42, 0.3], [0.62, SEAT + 0.42, 0.3], [0.62, SEAT, 0.3], [-0.62, SEAT, 0.3]], [[-0.62, SEAT + 0.38, -1.3], [0.62, SEAT + 0.38, -1.3], [0.62, SEAT - 0.1, -1.3], [-0.62, SEAT - 0.1, -1.3]]], tunic, false)
    k.quad([-0.62, SEAT + 0.38, -1.3], [0.62, SEAT + 0.38, -1.3], [0.6, o.long ? 0.3 : 0.9, -1.36], [-0.6, o.long ? 0.3 : 0.9, -1.36], tunic)
    for (const s of [-1, 1]) { if (!o.long) k.bar([s * 0.3, 1, -1.2], [s * 0.3, 0.1, -1.24], 0.26, skin); k.box(s * 0.3, -1.4, 0.3, 0.7, 0, 0.2, leather) }
    k.loft(body, tunic, false)
  } else {
    k.loft([o.long ? ring(0.72, 0.56, 0.24) : ring(0.68, 0.5, 1.75), ...body], tunic, false)
    for (const s of [-1, 1]) {
      const z = -s * step * 0.62
      if (!o.long) k.bar([s * 0.26, 2, z * 0.35], [s * 0.26, 0.2, z], 0.28, skin)
      k.box(s * 0.26, z - 0.14, 0.32, 0.78, 0, 0.2, leather)
    }
  }
  if (o.wrap) {
    // over one shoulder, around the back, and down over the arm
    const y = (n: number) => n + h
    k.loft([ring(0.78, 0.52, sits ? 2.9 : o.long ? 1.5 : 1.15), ring(0.6, 0.46, 3.0), ring(0.55, 0.42, 3.36)], wrap, false)
    k.loft([[[-0.7, y(3.0), -0.3], [-0.42, y(4.66), -0.24], [-0.34, y(4.66), 0.34], [-0.7, y(3.0), 0.4]], [[0.5, y(2.95), -0.44], [-0.06, y(4.68), -0.3], [-0.06, y(4.66), 0.38], [0.5, y(2.95), 0.44]]], wrap, false)
    k.quad([-0.56, y(4.5), -0.36], [0.02, y(4.6), -0.38], [0.62, y(3.1), -0.52], [0.36, y(2.8), -0.56], wrap)
    if (o.hem) k.quad([0.02, y(4.61), -0.4], [0.12, y(4.56), -0.4], [0.72, y(3.1), -0.52], [0.6, y(3.06), -0.55], paint(o.hem))
  }
  for (const s of [-1, 1]) {
    const z = s * step * 0.5
    const [a, b, c]: Corner[] = how === 'cheers' ? [[s * 0.62, 4.36, 0], [s * 0.86, 5.2, -0.16], [s * 0.72, 6.05, -0.2]] : sits ? [[s * 0.64, 4.3 + h, 0], [s * 0.78, 3.4 + h, -0.2], [s * 0.4, SEAT + 0.52, -0.86]] : [[s * 0.64, 4.3, 0], [s * 0.8, 3.36, z * 0.5], [s * 0.76, 2.6, z - 0.14]]
    k.bar(a, [(a[0] * 1 + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], 0.38, tunic); k.bar([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b, 0.25, skin); k.bar(b, c, 0.22, skin)
  }
  const y = 5.12 + h
  q.add(new T.SphereGeometry(0.42, 7, 6).scale(0.88, 1.08, 0.96).translate(0, y, -0.02), skin, 180)
  q.add(new T.SphereGeometry(0.47, 7, 4, 0, PI * 2, 0, PI * 0.52).scale(0.92, 1.05, 1).rotateX(0.5).translate(0, y + 0.05, 0.05), hair, 180)
  if (o.bun) q.add(new T.SphereGeometry(0.2, 5, 4).translate(0, y + 0.12, 0.52), hair, 180)
  const ink = paint('#2a1d22')
  for (const s of [-1, 1]) k.quad([s * 0.14 - 0.05, y + 0.08, -0.42], [s * 0.14 + 0.05, y + 0.08, -0.42], [s * 0.14 + 0.05, y - 0.06, -0.425], [s * 0.14 - 0.05, y - 0.06, -0.425], ink)
  q.triangles([[-0.06, y - 0.12, -0.41], [0.06, y - 0.12, -0.41], [0, y - 0.1, -0.56], [-0.06, y - 0.12, -0.41], [0, y + 0.06, -0.41], [0, y - 0.1, -0.56], [0.06, y - 0.12, -0.41], [0, y + 0.06, -0.41], [0, y - 0.1, -0.56]], skin)
}

// ---------- the crowd on the seats ----------
/** What a row of them is: which bay, how far in, how high its seat, from where to where in the bay, and whether they stand. */
export type Row = { bay: number; d: number; y: number; from: number; to: number; stands?: boolean }
/** How much room each of them has, which is what they got. */
const ROOM = 1.75
const wide = (i: number, d: number) => { const [a, b] = [at(i, d), at(i + 1, d)]; return hypot(b[0] - a[0], b[1] - a[1]) }
/** Next to where one walks they are real: so many of them on each side of these. */
const BESIDE = 3
export function crowd(): { rows: Row[]; real: { x: number; y: number; z: number; yaw: number; n: number }[] } {
  const rows: Row[] = []
  const real: ReturnType<typeof crowd>['real'] = []
  const put = (row: Row) => {
    const { bay, d, y } = row
    const w = wide(bay, d)
    let { from, to } = row
    const sit = (u: number) => { const [x, z] = at(u, d); real.push({ x, y, z, yaw: facing([x, z], at(u, d + 4)), n: real.length + 11 }) }
    // the aisle down to block VII, and the stairs up to the sailors
    const cut = !row.stands && ((bay === 73 && d > 100) || ((bay === 69 || bay === 71) && d < 100)) ? (BESIDE * ROOM) / w : 0
    if (cut && (bay === 71 || (bay === 73 && from > 0.5))) { for (let i = 0; i < BESIDE && from < to - 0.05; i++) sit((from += ROOM / w) - ROOM / 2 / w + bay) }
    else if (cut) for (let i = 0; i < BESIDE && to > from + 0.05; i++) sit((to -= ROOM / w) + ROOM / 2 / w + bay)
    // and the two lowest rows, where one walks along
    if (d > 147 && bay >= 71 && bay <= 77) { for (let u = from + ROOM / 2 / w; u < to - ROOM / 3 / w; u += ROOM / w) sit(u + bay); return }
    if (to - from > 0.04) rows.push({ ...row, from, to })
  }
  const tiers = (bay: number, d0: number, d1: number, n: number, high: (d: number) => number) => {
    const each = (d1 - d0) / n
    const drop = (high(d0) - high(d1)) / n
    for (let j = 0; j < n; j++) {
      const row = { bay, d: d0 + each * (j + 0.42), y: high(d0) - drop * (j + 1) }
      if (bay % 4 === 1) { put({ ...row, from: 0.02, to: 0.35 }); put({ ...row, from: 0.65, to: 0.98 }) } else put({ ...row, from: 0.02, to: 0.98 })
    }
  }
  for (let i = 0; i < BAYS; i++) {
    if (bayOf(i) !== 'top') tiers(i, RINGS.third, RINGS.landing, 16, upper)
    if (isGate(i)) tiers(i, RINGS.edge, RINGS.lowEnd, 4, lower)
    else if (DOWN.includes(i)) tiers(i, RINGS.edge, RINGS.lowEnd + 9, 6, (d) => lower(d) + 0.2)
    else tiers(i, RINGS.edge, RINGS.podium, 14, lower)
    // who came late stands up in the gallery, but for where the sailors have to get through
    if (i < 68 || i > 74) for (const d of [43, 46.6]) rows.push({ bay: i, d, y: 74, from: 0.08, to: 0.96, stands: true })
  }
  return { rows, real }
}
/** 0: they sit and talk. 1: somebody has put a roof on it. */
export const cheer = { value: 0 }
const list = (all: string[]) => all.map((c) => { const { r, g, b } = paint(c); return `vec3(${r.toFixed(4)}, ${g.toFixed(4)}, ${b.toFixed(4)})` }).join(', ')
const CLOTHS = ['#fffaf0', '#fbf4e2', '#fffaf0', '#f3e6c8', '#d9b98a', '#b9603f', '#8f3d34', '#5f7f9a', '#7d8f5a', '#d9a441', '#fbf4e2', '#c98f9a']
export function buildCrowd(rows: Row[]) {
  const [place, cell, way]: number[][] = [[], [], []]
  rows.forEach(({ bay, d, y, from, to, stands }, n) => {
    const w = wide(bay, d)
    const high = stands ? 6.6 : 4.9
    const [a, b, o] = [at(bay + from, d), at(bay + to, d), at(bay + 0.5, d + 9)]
    const [mx, mz] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    const l = hypot(o[0] - mx, o[1] - mz)
    const c = [[a, 0, 0], [b, 1, 0], [b, 1, 1], [a, 0, 0], [b, 1, 1], [a, 0, 1]] as const
    const many = Math.max(1, round(((to - from) * w) / ROOM))
    for (const [p, e, t] of c) { place.push(p[0], y + t * high, p[1]); cell.push(e * many, t * high, n, stands ? 1 : 0); way.push((o[0] - mx) / l, (o[1] - mz) / l) }
  })
  const uniforms = { time: { value: 0 }, cheer, drawn80: drawn }
  const m = still(new T.ShaderMaterial({
    uniforms, side: T.DoubleSide,
    vertexShader: 'attribute vec4 cell; attribute vec2 way; varying vec4 c; varying vec2 w; varying vec3 at80; void main() { c = cell; w = way; at80 = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float time, cheer; varying vec4 c; varying vec2 w; varying vec3 at80;
      ${SHADE}
      float any80(float n) { return fract(sin(n * 127.1 + 311.7) * 43758.5453); }
      const vec3 CLOTHS[${CLOTHS.length}] = vec3[](${list(CLOTHS)});
      const vec3 SKINS[${SKIN.length}] = vec3[](${list(SKIN)});
      const vec3 HAIRS[${HAIR.length}] = vec3[](${list(HAIR)});
      void main() {
        float i = floor(c.x), id = i + floor(c.z + 0.5) * 41.0;
        float a = any80(id), b = any80(id + 0.37), e = any80(id + 0.71), s = any80(id + 0.13);
        // on tiptoe, all of them at their own time
        float up = c.w * 1.55 + (s - 0.5) * 0.34 + cheer * 0.5 * abs(sin(time * (4.0 + b * 1.6) + a * 6.3));
        vec2 p = vec2((fract(c.x) - 0.5) * ${ROOM.toFixed(2)} + (b - 0.5) * 0.24 + 0.05 * sin(time * (0.5 + a * 0.7) + b * 6.3), c.y - up);
        bool front = dot(w, cameraPosition.xz - at80.xz) > 0.0;
        float fine = 1.0 - smoothstep(0.35, 1.1, fwidth(c.x) * ${ROOM.toFixed(2)});
        vec3 cloth = CLOTHS[int(a * ${CLOTHS.length}.0)], skin = SKINS[int(b * ${SKIN.length}.0)], hair = HAIRS[int(e * ${HAIR.length}.0)];
        vec2 h = (p - vec2(0.0, 3.52)) / vec2(0.37, 0.46);
        float head = length(h);
        float shoulders = 0.76 - max(0.0, p.y - 2.62) * 1.5 - max(0.0, 1.6 - p.y) * 0.1;
        bool on = head < 1.0 || (p.y < 3.12 && abs(p.x) < shoulders);
        // an arm in the air, or both
        float arms = step(0.35, e) * smoothstep(0.1, 0.6, cheer);
        vec2 r = vec2(abs(p.x) - 0.62 - (p.y - 2.8) * 0.06, p.y);
        bool arm = arms > 0.0 && r.y > 2.5 && r.y < 4.5 + a * 0.3 && abs(r.x) < 0.13 && (s < 0.6 || p.x > 0.0);
        if (!on && !arm) discard;
        vec3 color = cloth;
        if (e < 0.42 && p.y < 3.12) color = mix(color, CLOTHS[int(e * 28.0)], step(p.x * 0.9 + 2.5, p.y));
        if (arm && !on) color = skin;
        if (head < 1.0) color = front && h.y < 0.32 + 0.3 * h.x * h.x ? skin : hair;
        if (front && head < 1.0 && abs(abs(h.x) - 0.36) < 0.13 && abs(h.y - 0.02) < 0.15) color = mix(color, vec3(0.03, 0.02, 0.025), fine);
        // a line around everybody, for as long as one can tell them apart
        float rim = min(abs(head - 1.0) * 0.37, head < 1.0 ? 9.0 : abs(abs(p.x) - shoulders));
        color *= 1.0 - 0.62 * fine * (1.0 - smoothstep(0.02, 0.045 + fwidth(p.x), rim));
        color *= p.y < 1.0 + c.w ? 0.8 : 1.0;
        gl_FragColor = vec4(color * (0.36 + 0.74 * cloth80(at80)), 1.0);
      }`,
  }))
  const g = new T.BufferGeometry()
  for (const [name, all, n] of [['position', place, 3], ['cell', cell, 4], ['way', way, 2]] as const) g.setAttribute(name, new T.Float32BufferAttribute(all, n))
  const mesh = new T.Mesh(g, m)
  mesh.frustumCulled = false
  mesh.raycast = () => {}
  return { mesh, tick(seconds: number) { uniforms.time.value += seconds } }
}

// ---------- the square, and the town ----------
/** The road down to the Forum, the way up to the temple, and the yard of the stone cutters: no porticus in front of those. */
export const [ROAD, CLIMB, CUTTERS] = [[38, 42], [18, 22], [75, 77]] as const
const open = (i: number) => [ROAD, CLIMB, CUTTERS].some(([a, b]) => i >= a && i <= b)
export const COLOSSUS: Point = [-290, -206]
export const META: Point = [-292, 208]
/** Where the hill to the south has its temple. */
const HILL = { u: 20.5, d: -286, high: 30 }
const tones = () => ({
  ...STONES(), travertine: made('ashlar', '#f0dfba', { size: 3, wear: 1 }), marble: made('ashlar', '#fbf3e2', { size: 3, wear: 0 }), white: paint('#fdf8ec'), trim: paint('#ecd9b1'), paving: made('ashlar', '#ead7ae', { size: 5, wear: 1 }), band: made('ashlar', '#d5b98a', { size: 3, wear: 1 }),
  tiles: made('tiles', '#cf7547', { size: 1.5, wear: 0 }), red: made('plaster', '#b23a26', { size: 3, wear: 0 }), plaster: made('plaster', '#f7ead0', { size: 3, wear: 0 }), wood: paint('#a9713f'), gold: paint('#e8b437'), shine: paint('#f6d46a'), dark: paint('#4c3230'), water: paint('#7cc3cf'), foam: paint('#d3eef0'), glass: paint('#6b4a3a'), dust: paint('#d9bf8f'), grass: paint('#a3b45f'),
})
type Tones = ReturnType<typeof tones>
/** One side of a house, with a shop below and windows over it. Its front is at w 0. */
function front(s: Site, c: Tones, half: number, high: number, seed: number) {
  const storeys = Math.max(1, round((high - 14) / 10.5))
  s.quad([-half, 13, 0.1], [half, 13, 0.1], [half, 14, 0.1], [-half, 14, 0.1], c.trim)
  const n = 3 + (seed % 2)
  for (let j = 0; j < storeys; j++) {
    const y = 16.6 + j * 10.5
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * half * 2
      s.quad([u - 1.5, y, 0.12], [u + 1.5, y, 0.12], [u + 1.5, y + 5.2, 0.12], [u - 1.5, y + 5.2, 0.12], c.glass, true)
      s.quad([u - 2, y + 5.2, 0.16], [u + 2, y + 5.2, 0.16], [u + 2, y + 5.8, 0.16], [u - 2, y + 5.8, 0.16], c.white)
    }
    // some have a balcony along all of a floor
    if (dot(seed * 3 + j) > 0.66) { s.box(0, 1.5, half * 1.7, 3, y - 1.2, y - 0.7, c.wood); s.box(0, 2.9, half * 1.7, 0.25, y + 1.5, y + 1.8, c.wood); for (let i = 0; i <= 6; i++) s.bar([(i / 6 - 0.5) * half * 1.7, y - 0.8, 2.9], [(i / 6 - 0.5) * half * 1.7, y + 1.6, 2.9], 0.2, c.wood) }
  }
}
/** Everything that stands outside, in parts that one sees or doesn't see together. */
export const buildTown = () => rush(layTown())
/** The same, a little at a time. */
export function* layTown(): Steps<{ kits: Kit[]; blocks: Kit['blocks'] }> {
  const c = tones()
  const kits = Array.from({ length: 5 }, () => new Kit())
  const near = (u: number) => kits[floor((((u % BAYS) + BAYS) % BAYS) / 20)]
  const walls = [c.plaster, made('plaster', '#e8b46a', { size: 3 }), made('plaster', '#dc9a68', { size: 3 }), made('plaster', '#f0dcb0', { size: 3 }), made('plaster', '#c9654a', { size: 3 })]
  // ---------- what one walks on ----------
  const ground = kits[4]
  const m = new Mason(ground)
  const sector = (i: number, d0: number, d1: number, y: number, color: T.Color) => m.flat([at(i, d0), at(i + 1, d0), at(i + 1, d1), at(i, d1)], y, color)
  const EDGES = [3, -20, -24, -58, -61, -98, -102, -SQUARE - 1]
  for (let i = 0; i < BAYS; i++) {
    if (i === 0) continue
    for (let j = 0; j + 1 < EDGES.length; j++) sector(i, EDGES[j], EDGES[j + 1], 0.02, j % 2 ? c.band : c.paving)
  }
  {
    // around the steps that come up out of the passage
    const [z, x0, x1] = [STAIR.half + 1.9, STAIR.x0 - 2, STAIR.x1]
    const [a, b, e, f] = [at(0, 3), at(1, 3), at(1, -SQUARE - 1), at(0, -SQUARE - 1)]
    m.flat([a, [x0, a[1]], [x0, b[1]], b], 0.02, c.paving)
    for (const s of [-1, 1]) { const q = s < 0 ? [a, f] : [b, e]; const on = (x: number): Point => [x, q[0][1] + ((q[1][1] - q[0][1]) * (x - q[0][0])) / (q[1][0] - q[0][0])]; m.flat([[x0, s * z], [x1, s * z], on(x1), on(x0)], 0.02, c.paving) }
    const on = (q: [Point, Point], x: number): Point => [x, q[0][1] + ((q[1][1] - q[0][1]) * (x - q[0][0])) / (q[1][0] - q[0][0])]
    m.flat([on([a, f], x1), f, e, on([b, e], x1)], 0.02, c.paving)
  }
  for (let i = 0; i < BAYS; i += 2) {
    const far: Point[] = [at(i, -SQUARE + 0.5), at(i + 2, -SQUARE + 0.5)]
    m.flat([far[0], far[1], ...[at(i + 2, -900), at(i, -900)]], -0.12, c.dust)
  }
  // the stones that say where the square begins, with a bar from one to the other
  for (let i = 1; i < BAYS; i++) { const s = new Site(near(i), at(i, -59.5), inward(i, -59)); s.box(0, 0, 1.9, 1.5, 0, 4.6, c.travertine, true); s.k.drum(...s.p(0, 0), 0.8, 4.6, 5.1, c.trim, 6, 0.2) }

  yield
  // ---------- all around ----------
  for (let i = 0; i < BAYS; i++) {
    if (open(i)) continue
    const k = near(i)
    const [d0, d1] = [-SQUARE - 1, -SQUARE - 17]
    const q = (a: number, b: number): [Point, Point, Point, Point] => [at(i, a), at(i + 1, a), at(i, b), at(i + 1, b)]
    // two columns for each bay, a beam, and a roof that leans on what is behind
    for (const u of [0, 0.5]) { const [x, z] = at(i + u, d0); k.drum(x, z, 1.05, 0.7, 14.4, u ? c.white : c.trim, 8, 0.88); k.box(x, z, 2.8, 2.8, 0, 0.8, c.trim, true, inward(i + u, d0)); k.box(x, z, 2.6, 2.6, 14.3, 15.2, c.white, false, inward(i + u, d0)) }
    const [a, b, e, f] = q(d0 + 1.2, d1)
    const [a1, b1] = q(d0 - 1.2, d1)
    k.quad(up(b, 15.2), up(a, 15.2), up(a, 17.4), up(b, 17.4), c.white, true); k.quad(up(a1, 15.2), up(b1, 15.2), up(b1, 17.4), up(a1, 17.4), c.white); k.quad(up(a, 15.2), up(b, 15.2), up(b1, 15.2), up(a1, 15.2), c.trim)
    const lip = q(d0 + 3, d1)
    k.quad(up(lip[1], 17.2), up(lip[0], 17.2), up(e, 24), up(f, 24), c.tiles, true); k.quad(up(a, 17), up(b, 17), up(f, 23.2), up(e, 23.2), c.wood)
    // its back wall: red as high as a shoulder, and between the shops a painted panel
    k.quad(up(f, 0), up(e, 0), up(e, 5.4), up(f, 5.4), c.red); k.quad(up(f, 5.4), up(e, 5.4), up(e, 24), up(f, 24), c.plaster)
    k.solid([e, f, at(i + 1, d1 - 2), at(i, d1 - 2)], 0, 24)
    const s = new Site(k, at(i + 0.5, d1), inward(i + 0.5, d1), false)
    if (i % 3) {
      s.quad([-4.6, 0, 0.15], [4.6, 0, 0.15], [4.6, 10.4, 0.15], [-4.6, 10.4, 0.15], c.dark, true); s.quad([-5.2, 10.4, 0.2], [5.2, 10.4, 0.2], [5.2, 11.4, 0.2], [-5.2, 11.4, 0.2], c.wood)
      s.box(i % 2 ? 2 : -2, 1.2, 5, 2.2, 0, 3.4, i % 2 ? c.trim : c.wood); for (let j = 0; j < 3; j++) s.drum((i % 2 ? 0.6 : -3.4) + j * 1.4, 1.2, 0.42, 3.4, 4.7, j % 2 ? c.brick : c.ochre, 6, 0.2)
    } else { s.quad([-5, 7, 0.12], [5, 7, 0.12], [5, 12.6, 0.12], [-5, 12.6, 0.12], c.ochre, true); s.quad([-4.2, 7.8, 0.16], [4.2, 7.8, 0.16], [4.2, 11.8, 0.16], [-4.2, 11.8, 0.16], i % 2 ? c.red : c.water, true) }
  }
  yield
  // the houses behind it: as high as they dared, which was too high
  for (let i = 0; i < BAYS; i += 1) {
    if (open(i) || (i >= 15 && i <= 25)) continue
    const w = wide(i, -SQUARE - 17)
    const [h, wall] = [36 + floor(dot(i * 5.3) * 3) * 10.5, walls[floor(dot(i * 3.7) * walls.length)]]
    const s = new Site(near(i), at(i + 0.5, -SQUARE - 17.5), inward(i + 0.5, -SQUARE - 17), false)
    s.house(0, -17, w + 0.6, 34, h, wall, c, { low: 0, storeys: 1, bays: [0, 0] })
    front(new Site(near(i), at(i + 0.5, -SQUARE - 17.5), inward(i + 0.5, -SQUARE - 17), true), c, w / 2, h - 2, i)
  }
  for (let i = 0; i < BAYS; i += 2) {
    if ((i >= 14 && i <= 26) || (i >= 32 && i <= 46)) continue
    for (const [d, n] of [[-228, 0], [-300, 1], [-390, 2]] as const) {
      const s = new Site(near(i), at(i + (n % 2 ? 1 : 0.2), d), inward(i + 0.5, d) + (dot(i * 3 + n) - 0.5) * 16, false)
      const h = 34 + dot(i * 2.9 + n * 7) * 34 + n * 9
      s.house(0, 0, 46 + dot(i + n) * 22, 40 + dot(i * 7 + n) * 16, h, walls[floor(dot(i * 1.9 + n * 3) * walls.length)], c, { low: 0 })
      if (dot(i * 4.4 + n) > 0.72) s.box(6, 0, 14, 14, h, h + 15, walls[n], false)
    }
  }

  yield
  // ---------- the giant ----------
  {
    const k = near(whereIn(...COLOSSUS)[0])
    const turn = 118
    const s = new Site(k, COLOSSUS, turn)
    s.slab(-17, 17, -14, 14, 0, 2.4, c.trim, c.travertine); s.slab(-14, 14, -11.5, 11.5, 2.4, 22, c.marble); s.slab(-15.6, 15.6, -13, 13, 22, 24.4, c.trim, c.marble)
    s.quad([-10, 8, 11.6], [10, 8, 11.6], [10, 18, 11.6], [-10, 18, 11.6], c.red, true)
    const g = c.gold
    const N = 12
    const ring = (u: number, w: number, y: number, a: number, b: number): Corner[] => Array.from({ length: N }, (_, i) => s.c(u + cos((i / N) * PI * 2) * a, y, w + sin((i / N) * PI * 2) * b))
    // his weight is on one leg
    for (const [e, z] of [[-1, 0], [1, 2.4]]) { k.loft([ring(e * 5, z, 24.4, 2.4, 2.8), ring(e * 4.9, z, 36, 3, 3.2), ring(e * 4.6, z * 0.6 + 0.5, 47, 3.1, 3.3), ring(e * 4.2, 0, 61, 4.4, 4.6), ring(e * 3, 0, 67, 5, 5)], g, false); s.box(e * 5, z + 2, 4.4, 9, 24.4, 26.6, g) }
    k.loft([ring(0, 0, 62, 7.6, 5.4), ring(0, 0, 74, 6.8, 4.8), ring(0, 0, 84, 8.4, 5.4), ring(0, 0, 93, 10.4, 5.8), ring(0, 0, 98, 8, 4.6), ring(0, 0, 100, 3.1, 3)], g, false)
    // a cloak behind, over one shoulder and down to the ground
    k.loft([[s.c(-9, 97, -3), s.c(9, 97, -3), s.c(9, 97, -5), s.c(-9, 97, -5)], [s.c(-11, 60, -6), s.c(8, 60, -6), s.c(8, 60, -8), s.c(-11, 60, -8)], [s.c(-12, 25, -7), s.c(4, 25, -7), s.c(4, 25, -9), s.c(-12, 25, -9)]], c.shine, true)
    s.bar([9.4, 94, 0], [14, 76, 2], 4.6, g); s.bar([14, 76, 2], [15, 62, 9], 4, g)
    s.bar([-9.4, 94, 0], [-14.6, 78, 2], 4.6, g); s.bar([-14.6, 78, 2], [-15.4, 88, 11], 4, g)
    // one hand on a rudder, and a globe in the other
    s.bar([15.4, 80, 10], [16.4, 25, 13], 1.8, c.shine); s.slab(13.6, 18.6, 11.4, 14.4, 24.4, 42, c.shine)
    k.s.add(new T.SphereGeometry(4.2, 14, 10).translate(...s.c(-15.6, 93, 12)), c.shine, 60)
    k.s.add(new T.SphereGeometry(5.2, 14, 11).scale(0.88, 1.12, 0.95).translate(...s.c(0, 106, 0.6)), g, 180)
    k.s.add(new T.SphereGeometry(5.7, 14, 7, 0, PI * 2, 0, PI * 0.5).scale(0.92, 1, 1).translate(...s.c(0, 106.8, -0.5)), c.shine, 60)
    for (const e of [-1, 1]) s.quad([e * 2 - 0.8, 106.4, 5.3], [e * 2 + 0.8, 106.4, 5.3], [e * 2 + 0.8, 107.3, 5.3], [e * 2 - 0.8, 107.3, 5.3], c.dark)
    s.bar([0, 107, 5.2], [0, 104.8, 6.4], 1, g)
    for (let i = 0; i < 7; i++) { const t = ((i - 3) / 3) * 1.25; const [u, y] = [sin(t), cos(t)]; const [p, o] = [[u * 5.2, 108.5 + y * 4.2, 0.4], [u * 15, 109 + y * 14, 0.4]] as Corner[]; k.loft([[s.c(p[0] - y * 0.8, p[1] + u * 0.8, 1), s.c(p[0] + y * 0.8, p[1] - u * 0.8, 1), s.c(p[0] + y * 0.8, p[1] - u * 0.8, -0.2), s.c(p[0] - y * 0.8, p[1] + u * 0.8, -0.2)], Array.from({ length: 4 }, () => s.c(...o))], c.shine, true) }
    k.solid(([[-17, -14], [17, -14], [17, 14], [-17, 14]] as Point[]).map((p) => s.p(...p)), 0, 24)
  }
  yield
  // ---------- the fountain ----------
  {
    const k = near(whereIn(...META)[0])
    const [x, z] = META
    const ring = (r: number, y: number, n = 20): Corner[] => Array.from({ length: n }, (_, i) => [x + cos((i / n) * PI * 2) * r, y, z + sin((i / n) * PI * 2) * r])
    k.loft([ring(27, 0), ring(27, 3.2), ring(25, 3.2), ring(25, 1.6)], c.marble, false); k.s.line(...ring(27, 3.2), ring(27, 3.2)[0]); k.s.line(...ring(25, 3.2), ring(25, 3.2)[0])
    m.flat(ring(25.2, 0).map(([a, , b]): Point => [a, b]), 2.4, c.water)
    for (const r of [13, 17.5, 22]) k.s.line(...ring(r, 2.44), ring(r, 2.44)[0])
    k.drum(x, z, 10.5, 1.6, 10, c.marble, 16); k.drum(x, z, 11.4, 10, 11.4, c.trim, 16)
    const cone = (t: number) => 9.4 * (1 - t) ** 0.8 + 1.6 * t
    k.loft(Array.from({ length: 7 }, (_, j) => ring(cone(j / 6), 11.4 + (j / 6) * 40, 16)), c.white, false)
    k.s.add(new T.SphereGeometry(2.5, 10, 8).translate(x, 53.4, z), c.gold, 180)
    // it does not spout: it sweats, all the way down
    for (let i = 0; i < 16; i += 1) { const w = 0.1 + dot(i * 3.3) * 0.08; const p = (t: number, e: number): Corner => { const g = (i / 16) * PI * 2 + e; const r = cone(t) + 0.12; return [x + cos(g) * r, 11.4 + t * 40, z + sin(g) * r] }; for (let j = 0; j < 3; j++) k.quad(p(j / 3, -w), p(j / 3, w), p((j + 1) / 3, w), p((j + 1) / 3, -w), i % 3 ? c.water : c.foam) }
    for (let i = 0; i < 8; i++) { const g = (i / 8) * PI * 2; const [u, v] = [cos(g), sin(g)]; k.box(x + u * 10.6, z + v * 10.6, 3.4, 3.4, 2, 9, c.red, false, (g * 180) / PI); k.bar([x + u * 11.6, 7.4, z + v * 11.6], [x + u * 13.6, 2.6, z + v * 13.6], 0.7, c.foam) }
    k.solid(ring(27, 0, 12).map(([a, , b]): Point => [a, b]), 0, 12)
  }
  yield
  // ---------- to the south: a temple on its own hill ----------
  {
    const k = near(HILL.u)
    const s = new Site(k, at(HILL.u, HILL.d), inward(HILL.u, HILL.d))
    const y = HILL.high
    s.slab(-150, 150, -150, 62, 0, y, c.grass, c.travertine)
    // arches in what holds the hill up, on both sides of the stairs
    for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { const u = e * (36 + i * 19); const arc = Array.from({ length: 7 }, (_, j): Corner => { const g = PI - (j / 6) * PI; return [u + cos(g) * 5.6, 14 + sin(g) * 5.6, 62.15] }); s.quad([u - 5.6, 0, 62.15], [u + 5.6, 0, 62.15], [u + 5.6, 14, 62.15], [u - 5.6, 14, 62.15], c.dark); for (let j = 0; j < 6; j++) k.s.triangles([s.c(u, 14, 62.15), s.c(...arc[j + 1]), s.c(...arc[j])], c.dark); k.s.line(s.c(u - 5.6, 0, 62.2), ...arc.map((p) => s.c(...p)), s.c(u + 5.6, 0, 62.2)); s.box(u + e * 9.5, 62.4, 2.6, 1.4, 0, y - 1.6, c.white) }
    s.box(0, 62.6, 302, 2.6, y - 1.6, y + 0.4, c.trim)
    s.steps(-22, 22, 62, y, 0, c.travertine, 1.15)
    for (const e of [-1, 1]) s.slab(e * 24 - 2.4, e * 24 + 2.4, 58, 108, 0, 9, c.trim, c.marble)
    // six columns wide
    const [w, f] = [31, 8]
    s.slab(-w - 5, w + 5, -78, f + 6, y, y + 7, c.trim, c.marble); s.steps(-20, 20, f + 6, y + 7, y, c.marble, 1.1)
    for (let i = 0; i < 6; i++) s.column(-w + 2 + (i * (w * 2 - 4)) / 5, f, { r: 2.1, low: y + 7, high: y + 45, order: 'ionic', shaft: c.white, stone: c.trim, sides: 12, solid: false })
    for (const e of [-1, 1]) for (let i = 1; i < 6; i++) s.column(e * (w - 2), f - i * 13.4, { r: 2.1, low: y + 7, high: y + 45, order: 'doric', shaft: c.white, stone: c.trim, sides: 8, solid: false })
    s.slab(-w + 7, w - 7, -70, -12, y + 7, y + 45, c.plaster); s.quad([-6, y + 7, -11.8], [6, y + 7, -11.8], [6, y + 34, -11.8], [-6, y + 34, -11.8], c.gold, true)
    s.beam(-w, w, f, 5, y + 45, y + 53, c.white, c.red); for (const e of [-1, 1]) s.box(e * (w - 2), -34, 5, 84, y + 45, y + 53, c.white)
    s.gable(w + 2, f, y + 53, y + 67, 3, c.white, c.red); s.roof(w + 2, -76, f, y + 53, y + 67, c.tiles)
    for (const [u, v] of [[-34, f], [34, f], [0, f]] as const) s.statue(u, v, u ? y + 53 : y + 67, 9, 0, c.gold)
    for (let i = 0; i < 16; i++) { const e = i % 2 ? 1 : -1; const [x, z] = s.p(e * (58 + (i >> 2) * 24), 44 - (i % 4) * 44); const t = new Kit(); if (i % 3) cypress(t, x, z, 44 + dot(i) * 14); else pine(t, x, z, 58 + dot(i) * 14, 21); lifted(k, t, y) }
  }
  yield
  // ---------- to the west: the road to the Forum, between the hill with the palace and the next one ----------
  {
    const k = near(40)
    const s = new Site(k, at(40.5, -SQUARE), inward(40.5, -SQUARE), false)
    s.slab(-26, 26, -760, 1, -1, 0.06, c.band)
    for (let i = 0; i < 9; i++) for (const e of [-1, 1]) { const h = 34 + dot(i * 3 + e) * 22; s.house(e * (52 + dot(i * 5 + e) * 5), -40 - i * 52, 46, 48, h, walls[floor(dot(i * 7.1 + e) * walls.length)], c, { low: 0 }) }
    // an arch over it
    const f = s.foot(27, -84, -27, -84, 14)
    s.m.wall(f, 0, 58, { half: 11, foot: 0, spring: 30, up: 11 }, { front: c.marble, back: c.marble, jamb: c.trim, top: c.trim }, { arc: 10 })
    s.box(0, -77, 60, 18, 58, 61, c.trim); s.box(0, -77, 50, 14, 61, 72, c.marble); for (const u of [-8, -3, 3, 8]) s.statue(u, -77, 72, 13, 0, c.gold); s.box(0, -73, 14, 7, 72, 80, c.gold)
    // the hill of the palaces
    const h = new Site(k, [-820, 420], -60, false)
    const mound = (site: Site, u: number, w: number, a: number, b: number, high: number, color: T.Color) => { const n = 18; const ring = (t: number, y: number): Corner[] => Array.from({ length: n }, (_, i) => { const g = (i / n) * PI * 2; const r = t * (1 + 0.08 * sin(i * 2.3)); return site.c(u + cos(g) * a * r, y, w + sin(g) * b * r) }); k.loft([ring(1, 0), ring(0.86, high * 0.6), ring(0.72, high * 0.95), ring(0.02, high)], color, false) }
    mound(h, 0, 0, 380, 230, 92, c.grass)
    for (const [u, w, a, b, y0, y1] of [[-120, 60, 210, 90, 60, 118], [90, 40, 190, 110, 70, 142], [-10, -40, 130, 90, 90, 166]]) {
      h.box(u, w, a, b, y0, y1, c.plaster); h.box(u, w, a + 5, b + 5, y1, y1 + 4, c.trim);
      const n = round(a / 18)
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const x = u + ((i + 0.5) / n - 0.5) * a; const y = y1 - 24 - j * 26; h.quad([x - 5, y, w + b / 2 + 0.4], [x + 5, y, w + b / 2 + 0.4], [x + 5, y + 16, w + b / 2 + 0.4], [x - 5, y + 16, w + b / 2 + 0.4], c.shade, true) }
    }
    const far = new Site(k, [-1500, -60], 90, false)
    mound(far, 0, 0, 420, 200, 120, c.grass); far.box(0, 0, 120, 100, 100, 176, c.white); far.gable(66, 52, 176, 206, 4, c.gold, c.gold)
    for (const [x, z, y] of [[-640, 330, 50], [-690, 372, 60], [-610, 420, 46], [-740, 330, 74], [-900, 300, 80]]) { const t = new Kit(); pine(t, x, z, 62, 23, false); lifted(k, t, y) }
  }
  yield
  // ---------- to the north: the new baths, which open today as well ----------
  {
    const s = new Site(near(60), at(60.5, -470), inward(60.5, -470), false)
    s.slab(-170, 170, -90, 60, 0, 26, c.trim, c.travertine)
    for (const [u, a, h] of [[0, 120, 104], [-108, 90, 78], [108, 90, 78]]) { s.box(u, -20, a, 86, 26, h, c.plaster); s.box(u, -20, a + 4, 90, h - 3, h, c.trim); s.roof(a / 2, -62, 24, h, h + 20, c.tiles); s.gable(a / 2, 24, h, h + 20, 2, c.white, c.ochre); for (const e of [-0.28, 0, 0.28]) { const x = u + e * a; const r = a * 0.1; const arc = Array.from({ length: 7 }, (_, j): Corner => { const g = PI - (j / 6) * PI; return [x + cos(g) * r, h - 26 + sin(g) * r, 23.4] }); for (let j = 0; j < 6; j++) s.k.s.triangles([s.c(x, h - 26, 23.4), s.c(...arc[j + 1]), s.c(...arc[j])], c.glass); s.k.s.line(...arc.map((p) => s.c(...p)), s.c(...arc[0])) } }
  }
  yield
  // ---------- to the southeast: water, on arches ----------
  {
    const k = near(6)
    const mk = new Mason(k)
    const [a, b]: Point[] = [[640, 60], [430, 560]]
    const n = 17
    const on = (t: number, off = 0): Point => { const l = hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t - ((b[1] - a[1]) / l) * off, a[1] + (b[1] - a[1]) * t + ((b[0] - a[0]) / l) * off] }
    for (let i = 0; i < n; i++) { const [p, q] = [i / n, (i + 1) / n]; for (const [y0, y1, sp] of [[0, 52, 34], [52, 92, 76]]) mk.wall([on(p), on(q), on(p, 12), on(q, 12)], y0, y1, { half: 11, foot: y0, spring: sp, up: 11 }, { front: c.brickPale, back: c.brickPale, jamb: c.trim }, { arc: 5, solid: false }); mk.wall([on(p, -1), on(q, -1), on(p, 13), on(q, 13)], 92, 101, null, { front: c.trim, back: c.trim, jamb: c.trim, top: c.shade }, { solid: false }) }
  }
  yield
  stalls(near, c)
  yard(near(76), c)
  return { kits, blocks: kits.flatMap((k) => k.blocks) }
}
/** Puts what was drawn on the ground onto something high. */
function lifted(to: Kit, from: Kit, y: number) {
  const { points, colors, edges } = from.s.arrays()
  const c = new T.Color()
  const v = (a: Float32Array, i: number): Corner => [a[i], a[i + 1] + y, a[i + 2]]
  for (let i = 0; i < points.length; i += 9) to.s.triangles([v(points, i), v(points, i + 3), v(points, i + 6)], c.setRGB(colors[i], colors[i + 1], colors[i + 2]).clone())
  for (let i = 0; i < edges.length; i += 6) to.s.line(v(edges, i), v(edges, i + 3))
}
/** Where they stand: bay, and how far in, which out here is less than nothing. */
export const STALLS: Point[] = [[70.4, -84], [71.8, -40], [78.4, -44], [3.4, -80], [6.2, -46], [9.4, -88], [13, -50], [56, -50], [60, -84], [64.6, -44], [66.4, -88], [26, -60], [45, -50]]
/** Whoever has something to sell: cushions, nuts, water, and small clay lamps with a gladiator on them. */
function stalls(near: (u: number) => Kit, c: Tones) {
  const stripes = [['#c23a27', '#fbf1d9'], ['#e0a53a', '#fbf1d9'], ['#4f7f96', '#fbf1d9'], ['#8a9a4f', '#fbf1d9']].map((o) => o.map(paint))
  for (const [i, [u, d]] of STALLS.entries()) {
    const s = new Site(near(u), at(u, d), inward(u, d) + (i % 2 ? 180 : 0) + (dot(i) - 0.5) * 30)
    const cloth = stripes[i % 4]
    for (const [a, b] of [[-5, -3], [5, -3], [-5, 3], [5, 3]]) s.box(a, b, 0.36, 0.36, 0, b < 0 ? 9.6 : 8, c.wood)
    for (let j = 0; j < 6; j++) { const [a, b] = [-5.6 + j * 1.87, -3.73 + j * 1.87]; s.quad([a, 7.8, 4], [b, 7.8, 4], [b, 9.8, -3.6], [a, 9.8, -3.6], cloth[j % 2]); s.quad([a, 6.9, 4.05], [b, 6.9, 4.05], [b, 7.8, 4], [a, 7.8, 4], cloth[j % 2]) }
    s.k.s.line(s.c(-5.6, 7.8, 4), s.c(5.6, 7.8, 4), s.c(5.6, 9.8, -3.6), s.c(-5.6, 9.8, -3.6), s.c(-5.6, 7.8, 4))
    s.box(0, 1.6, 9.6, 2.6, 0, 3.2, c.wood, true); s.box(0, 1.6, 10, 3, 3.2, 3.5, c.trim)
    for (let j = 0; j < 7; j++) { const x = -4.1 + j * 1.36; if (i % 3 === 0) s.box(x, 1.7, 1.1, 1.6, 3.5, 3.9 + (j % 3) * 0.35, stripes[j % 4][0]); else if (i % 3 === 1) s.drum(x, 1.7, 0.5, 3.5, 4.3 + (j % 2) * 0.5, j % 2 ? c.brick : c.ochre, 7, 0.24); else { s.drum(x, 1.7, 0.62, 3.5, 3.9, c.wood, 7, 0.7); s.drum(x, 1.7, 0.56, 3.9, 4.3, j % 2 ? c.rust : c.shutter, 7, 0.1) } }
    for (let j = 0; j < 3; j++) s.drum(-6.6 + (j % 2) * 1.1, -1.4 + j * 1.3, 0.62, 0, 2.6, c.brick, 7, 0.3)
  }
}
/** Where the stone is cut: blocks as they came from the ship, something to lift them with, and a roof over whoever works. */
function yard(k: Kit, c: Tones) {
  const s = new Site(k, YARD.at, YARD.turn)
  for (const [u, w] of [[-15, -13], [15, -13], [-15, 5], [15, 5]]) s.box(u, w, 0.9, 0.9, 0, w < 0 ? 24 : 21, c.wood)
  s.quad([-16.4, 20.6, 7.4], [16.4, 20.6, 7.4], [16.4, 24.8, -14.6], [-16.4, 24.8, -14.6], c.tiles, true)
  s.box(0, -13.6, 34, 1, 0, 24, c.plaster, true); s.box(0, -13, 34, 0.2, 0, 5.4, c.red)
  for (const [u, w, a, b, y0, y1] of [[-11, -7, 6, 4, 0, 4], [-10.6, -7.2, 5, 3.4, 4, 7.4], [11.4, -8, 5, 5, 0, 5.4], [12, 3, 4, 3, 0, 2.6]]) s.box(u, w, a, b, y0, y1, c.marble, true)
  // three poles, a wheel and a rope
  for (const [u, w] of [[-9, -9], [9, -9], [0, 3]]) s.bar([u, 0, w - 1], [0, 20, -5], 0.7, c.wood)
  s.k.s.add(new T.CylinderGeometry(1.1, 1.1, 0.5, 10).rotateX(PI / 2).translate(...s.c(0, 18.6, -5)), c.wood, 40)
  // the ones who had their portrait made before, and a table with what it takes
  for (const [i, u] of [-7, -4.6, 4.8].entries()) { s.box(u, -11.4, 1.7, 1.5, 0, 4.4, c.trim, true); s.k.loft([0.72, 0.8, 0.3, 0.26].map((r, j) => Array.from({ length: 7 }, (_, n) => s.c(u + cos((n / 7) * PI * 2) * r, 4.4 + j * 0.44, -11.4 + sin((n / 7) * PI * 2) * r * 0.6))), c.white, false); s.k.s.add(new T.IcosahedronGeometry(0.62, 1).scale(0.88, 1.16, 1).translate(...s.c(u, 6.4, -11.4)), i % 2 ? c.trim : c.white, 180) }
  for (let i = 0; i < 26; i++) s.box((dot(i * 3.1) - 0.5) * 22, (dot(i * 5.7) - 0.5) * 15 - 3, 0.3 + dot(i) * 0.6, 0.3 + dot(i * 2) * 0.5, 0, 0.12 + dot(i * 7) * 0.3, c.white)
}
/** What lies on the sand: the marks of a rake, around and around, and an altar for the morning. */
export function buildSand(k: Kit) {
  const c = tones()
  const ink = new T.Color('#d9b878')
  for (const e of [0.93, 0.78, 0.63, 0.48, 0.33]) {
    const n = 64
    const p = (i: number, r: number): Point => { const g = (i / n) * PI * 2; const w = 1 + 0.006 * sin(i * 1.7); return [cos(g) * 134 * r * w, sin(g) * 77 * r * w] }
    for (let i = 0; i < n; i++) for (const o of [0, 0.022, 0.044]) k.quad(up(p(i, e + o), 0.16), up(p(i + 1, e + o), 0.16), up(p(i + 1, e + o + 0.009), 0.16), up(p(i, e + o + 0.009), 0.16), ink)
  }
  const s = new Site(k, [0, 0], 0)
  s.slab(-9, 9, -6, 6, 0.1, 1.4, c.trim, c.marble); s.slab(-7.4, 7.4, -4.6, 4.6, 1.4, 2.6, c.white, c.marble); s.box(0, 0, 4, 3, 2.6, 7, c.marble, true); s.box(0, 0, 4.8, 3.8, 7, 7.6, c.trim)
  for (const u of [-6, 6]) { for (let i = 0; i < 3; i++) { const g = (i / 3) * PI * 2; s.bar([u + cos(g) * 1.1, 2.6, sin(g) * 1.1], [u + cos(g) * 0.7, 6.4, sin(g) * 0.7], 0.2, c.gold) } s.drum(u, 0, 0.7, 6.4, 7.2, c.gold, 9, 1.4) }
  // a garland from one to the other
  for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9; k.s.add(new T.IcosahedronGeometry(0.4, 0).translate(-1.9 + t * 3.8, 6.6 - sin(t * PI) * 1.2, 1.6), i % 3 ? c.shutter : c.rust, 180) }
}
/** The sun as the shadows have it. */
export const TO_SUN = new T.Vector3(...SUN).normalize()
