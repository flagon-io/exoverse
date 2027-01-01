/**
 * Draws the walks of a home: concrete with its joints, bricks, stones. rules/home/walks.ts says where they run. What they are made of is worked out
 * by the graphics card from how far along and across the walk a spot is, so joints follow every curve and bricks stay as large as bricks are.
 * It lies on the land like the paint of a street does, and where that climbs too steeply there are steps.
 */
import * as T from 'three'
import { kerbsOf } from '@/rules/home/clearing'
import { CELL, fitted, type Lattice } from '@/rules/earth/grading'
import { HOME, type House, turned } from '@/rules/home/house'
import { patchesOf } from '@/rules/home/paved'
import type { Plan, Point } from '@/rules/home/plan'
import { climbs } from '@/rules/home/stairs'
import { addDecks, addGround, dropLot, housesHere, moveLot } from '@/rules/play/walk'
import { type Edging, far, type Kerb, type Made, pretended, shapeOf, type Walk, walksOf } from '@/rules/home/walks'
import { GROUND } from '@/scene/earth/grass'
import { detailed, footShadow, landFrom, lift, snowy, stands } from '@/scene/earth/land'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import { meshOf, pen, Solid } from '@/engine/paint/solid'
import { YARD } from '@/engine/paint/tints'
import { drawClimb } from './stairs'

export const TINTS: Record<Made, string> = { concrete: '#d3cec6', brick: '#b8674c', herringbone: '#b8674c', flagstone: '#a7adb0', pavers: '#bdb3a4', gravel: '#cbbd9d', stones: '#b3b2aa' }
const RIM: Record<Edging, string> = { none: '#000000', brick: '#a65a42', stone: '#c2bcb0', steel: '#4b484c' }
const BAND: Record<Edging, number> = { none: 0, brick: 0.62, stone: 0.55, steel: 0.12 }
const KIND: Record<Made, number> = { concrete: 0, brick: 1, herringbone: 2, flagstone: 3, pavers: 4, gravel: 5, stones: 6 }

const PAVING = /* glsl */ `
  varying vec4 lane;
  uniform vec3 paveRim;
  uniform float paveSlab;
  float pvHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float pvWave(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(pvHash(i), pvHash(i + vec2(1, 0)), f.x), mix(pvHash(i + vec2(0, 1)), pvHash(i + vec2(1, 1)), f.x), f.y);
  }
  // how much of a pixel is under a line, d from its middle
  float pvLine(float d, float w, float f) { f = max(f, 1.0e-4); return clamp((min(d + f * 0.5, w * 0.5) - max(d - f * 0.5, -w * 0.5)) / f, 0.0, 1.0); }
  // and under one at every whole number
  float pvPulse(float x, float w, float f) {
    f = max(f, 1.0e-4);
    float a = x + w * 0.5 - f * 0.5, b = a + f;
    return mix(((floor(b) - floor(a)) * w + min(fract(b), w) - min(fract(a), w)) / f, w, smoothstep(0.35, 0.8, f));
  }
  vec3 pvInk(vec3 c, float k) { return mix(c, c * vec3(0.24, 0.2, 0.3), k); }
  vec3 pvDeep(vec3 c, float k) { return c * mix(vec3(1.0), vec3(0.62, 0.57, 0.68), k); }
  // one among its neighbors: most are plain, some darker, a few lighter
  vec3 pvOne(vec3 c, float one) { return one < 0.15 ? pvDeep(c, 0.42) : one < 0.36 ? pvDeep(c, 0.18) : one > 0.88 ? c * 1.16 + 0.015 : one > 0.72 ? c * 1.07 : c; }
  vec3 pvBricks(vec3 c, vec2 p, float f) {
    // p: along and across, in bricks
    float row = floor(p.x);
    float t = p.y + 0.5 * mod(row, 2.0);
    vec3 own = pvOne(c, pvHash(vec2(row, floor(t)) + 3.0));
    own = mix(own, c * 0.98, smoothstep(0.45, 0.9, f / 0.345));
    float line = max(pvPulse(p.x, 0.11, f / 0.345), pvPulse(t, 0.055, f / 0.69));
    return mix(own, pvDeep(c, 0.95), line * 0.85);
  }
  // cells of no regular shape. x: how far it is to the next one, yz: which one it is
  vec3 pvCells(vec2 p, float loose) {
    vec2 n = floor(p), f = fract(p), mg = vec2(0.0), mr = vec2(0.0);
    float best = 8.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = 0.5 + loose * (vec2(pvHash(n + g), pvHash(n + g + 57.0)) - 0.5);
      vec2 r = g + o - f;
      float d = dot(r, r);
      if (d < best) { best = d; mr = r; mg = g; }
    }
    float side = 8.0;
    for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
      vec2 g = mg + vec2(float(i), float(j));
      vec2 o = 0.5 + loose * (vec2(pvHash(n + g), pvHash(n + g + 57.0)) - 0.5);
      vec2 r = g + o - f;
      if (dot(mr - r, mr - r) > 1.0e-4) side = min(side, dot(0.5 * (mr + r), normalize(r - mr)));
    }
    return vec3(side, n + mg);
  }
  vec4 pave(vec3 c) {
    float u = lane.x, v = lane.y, h = lane.z;
    vec2 wide = vec2(length(vec2(dFdx(u), dFdy(u))), length(vec2(dFdx(v), dFdy(v))));
    float f = max(wide.x, wide.y);
    // the line on a miter
    if (h < 0.0) return vec4(pvInk(c, 0.8), 1.0 - 0.5 * smoothstep(0.1, 0.5, f));
    float side = h - abs(v), tip = min(u, lane.w - u);
    float fine = 1.0 - smoothstep(0.03, 0.12, f);
    float wash = pvWave(vec2(u, v) * 0.21 + 7.0) * 0.65 + pvWave(vec2(u, v) * 0.83) * 0.35;
    #if PAVE == 6
      float s = u / 2.05, n = floor(s);
      vec2 mid = vec2((n + 0.5) * 2.05 + (pvHash(vec2(n, 3.0)) - 0.5) * 0.18, (pvHash(vec2(n, 9.0)) - 0.5) * 0.22);
      if (mid.x < 0.95 || mid.x > lane.w - 0.8) return vec4(c, 0.0);
      vec2 r = (vec2(u, v) - mid) / vec2(0.8, h * 0.9);
      float turn = atan(r.y, r.x), one = pvHash(vec2(n, 21.0)) * 6.28;
      float d = pow(pow(abs(r.x), 2.7) + pow(abs(r.y), 2.7), 1.0 / 2.7) - (0.95 + 0.055 * sin(turn * 3.0 + one) + 0.035 * sin(turn * 5.0 + one * 2.0));
      float edge = max(fwidth(d), 1.0e-3);
      vec3 stone = pvOne(c, pvHash(vec2(n, 40.0))) * (0.95 + 0.1 * wash);
      stone *= 1.0 - 0.1 * fine * step(0.62, pvWave(vec2(u * 2.1 + n, v * 7.0)));
      stone = pvInk(stone, smoothstep(-0.075 - edge, -0.075, d) * 0.85);
      return vec4(stone, 1.0 - smoothstep(-edge * 0.5, edge * 0.5, d));
    #else
      vec3 own = c;
      float rim = side - BAND;
      if (rim < 0.0) {
        #if RIM == 1
          float s = u / 0.345;
          own = mix(pvOne(paveRim, pvHash(vec2(floor(s), sign(v) + 5.0))), paveRim, smoothstep(0.45, 0.9, wide.x / 0.345));
          own = mix(own, pvDeep(paveRim, 0.95), pvPulse(s, 0.11, wide.x / 0.345) * 0.85);
        #elif RIM == 2
          float s = u / 1.35 + 0.31 * sign(v);
          own = pvOne(paveRim, pvHash(vec2(floor(s), sign(v) + 5.0))) * (0.96 + 0.08 * wash);
          own = pvInk(own, pvPulse(s, 0.05, wide.x / 1.35) * 0.6);
        #else
          own = paveRim;
        #endif
      } else {
        #if PAVE == 0
          float s = u / paveSlab, n = floor(s);
          float d = (s - floor(s + 0.5)) * paveSlab;
          float last = min(abs(d), min(rim, tip));
          own *= (0.975 + 0.05 * pvHash(vec2(n, 2.0))) * (0.965 + 0.07 * wash);
          // the broom went across it, and the trowel along every edge
          float broom = pvWave(vec2(u * 17.0, v * 0.7 + n * 13.0)) * 0.65 + pvWave(vec2(u * 41.0, v * 1.7 + n * 5.0)) * 0.35;
          float inner = smoothstep(0.24 - f, 0.24 + f, last);
          own *= mix(1.045, 1.0 + (step(0.56, broom) * 0.055 - step(broom, 0.42) * 0.075) * (1.0 - smoothstep(0.02, 0.075, wide.x)), inner);
          own = pvDeep(own, pvLine(last - 0.24, 0.022, f) * 0.35);
          own = pvInk(own, pvLine(d, 0.055, wide.x) * 0.72);
          own += pvLine(d - 0.055, 0.045, wide.x) * 0.06;
        #elif PAVE == 1
          own = pvBricks(c, vec2(u / 0.345, v / 0.69), f) * (0.96 + 0.08 * wash);
        #elif PAVE == 2
          vec2 p = vec2(u + v, u - v) * 0.70711 / 0.345;
          vec2 q = floor(p), a = p - q;
          float m = mod(q.x - q.y, 4.0);
          vec2 id = q, at;
          if (m < 1.5) { id.x -= step(0.5, m); at = vec2(a.x + step(0.5, m), a.y); }
          else { float up = 1.0 - step(2.5, m); id.y -= up; at = vec2(a.y + up, a.x); }
          float g = f / 0.345;
          float gap = min(min(at.x, 2.0 - at.x), min(at.y, 1.0 - at.y));
          own = mix(pvOne(c, pvHash(id + 11.0)), c * 0.98, smoothstep(0.45, 0.9, g));
          own = mix(own, pvDeep(c, 0.95), mix(1.0 - smoothstep(0.055 - g * 0.5, 0.055 + g * 0.5, gap), 0.16, smoothstep(0.35, 0.9, g)) * 0.85);
          own *= 0.96 + 0.08 * wash;
        #elif PAVE == 3
          vec3 k = pvCells(vec2(u, v) / 1.45, 0.86);
          float one = pvHash(k.yz + 31.0), g = f / 1.45;
          own = pvOne(c, pvHash(k.yz + 5.0));
          own = mix(own, own * vec3(1.09, 1.0, 0.9), step(0.7, one));
          own *= 0.95 + 0.1 * wash;
          own *= 1.0 - 0.09 * fine * step(0.6, pvWave(vec2(u * 1.7 + one * 40.0, v * 6.0)));
          // moss in the joints, and ink along the stones
          float gap = min(k.x, rim / 1.45);
          float ink = 1.0 - smoothstep(0.052 - g * 0.5, 0.052 + g * 0.5, gap);
          own = pvInk(own, ink * mix(0.85, 0.4, smoothstep(0.1, 0.5, g)));
          own = mix(own, vec3(0.2, 0.27, 0.1), (1.0 - smoothstep(0.026 - g * 0.5, 0.026 + g * 0.5, gap)) * fine);
        #elif PAVE == 4
          float t = u / 1.7, n = floor(t), a = fract(t) * 1.7;
          float low = step(1.0, a);
          float tall = mix(1.0, 0.7, low), y = a - low;
          float s = v / mix(1.0, 1.4, low) + mix(0.5, 0.18, low) + 0.37 * mod(n, 3.0);
          own = mix(pvOne(c, pvHash(vec2(n * 2.0 + low, floor(s)) + 17.0)), c, smoothstep(0.3, 0.9, f)) * (0.96 + 0.08 * wash);
          float line = max(1.0 - smoothstep(0.022 - wide.x * 0.5, 0.022 + wide.x * 0.5, min(y, tall - y)), pvPulse(s, 0.045, wide.y / mix(1.0, 1.4, low)));
          own = pvInk(own, line * mix(0.72, 0.35, smoothstep(0.08, 0.4, f)));
        #else
          vec3 k = pvCells(vec2(u, v) * 7.5, 0.9);
          float one = pvHash(k.yz + 3.0), g = f * 7.5;
          float near = 1.0 - smoothstep(0.35, 1.1, g);
          own = mix(c * 0.94, pvOne(c, one) * (0.98 + 0.12 * step(0.55, pvHash(k.yz + 70.0))), near);
          own = pvInk(own, (1.0 - smoothstep(0.03, 0.03 + g, k.x)) * near * 0.5);
          own *= 0.93 + 0.14 * wash;
        #endif
      }
      if (BAND > 0.0) own = pvInk(own, pvLine(rim, 0.05, f) * 0.8);
      float line = max(0.075, f * 1.15);
      own = pvInk(own, (1.0 - smoothstep(line - f, line, min(side, tip))) * mix(0.86, 0.35, smoothstep(0.12, 0.6, f)));
      return vec4(own, 1.0);
    #endif
  }`

/** Everything walks are drawn with. Those of the same kind share a material; all of it goes when the last picture of it does. */
export function paving() {
  const kept = new Map<string, T.MeshLambertMaterial>()
  function material(w: Walk) {
    const edge: Edging = w.made === 'stones' ? 'none' : (w.edge ?? (w.made === 'gravel' ? 'steel' : 'none'))
    const color = w.color ?? TINTS[w.made]
    const inner = w.width - 2 * BAND[edge]
    const slab = Math.round(Math.max(2.5, Math.min(5, inner)) * 4) / 4
    const name = `${w.made} ${edge} ${color} ${slab}`
    const known = kept.get(name)
    if (known) return known
    const stones = w.made === 'stones'
    const m = new T.MeshLambertMaterial({ color, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -20, transparent: stones })
    m.defines = { PAVE: KIND[w.made], RIM: ['none', 'brick', 'stone', 'steel'].indexOf(edge), BAND: BAND[edge].toFixed(3) }
    stands(snowy(m, 0.78), { lies: true })
    const own = { paveRim: { value: new T.Color(RIM[edge]) }, paveSlab: { value: slab } }
    m.onBeforeCompile = function (shader, renderer) {
      T.Material.prototype.onBeforeCompile.call(this, shader, renderer)
      Object.assign(shader.uniforms, own)
      shader.vertexShader = shader.vertexShader.replace('void main() {', 'attribute vec4 way;\nvarying vec4 lane;\nvoid main() {\nlane = way;')
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', `${PAVING}\nvoid main() {`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec4 paved = pave(diffuseColor.rgb); ${stones ? 'if (paved.a < 0.004) discard; ' : ''}diffuseColor = vec4(paved.rgb, ${stones ? 'paved.a' : '1.0'}); }`)
    }
    m.customProgramCacheKey = () => 'walk'
    kept.set(name, m)
    return m
  }
  const ACROSS = 8 // enough for a joint to stay straight around a curve
  /** One walk, lying flat. place: from the plan to where it is drawn. out: the way out of its door. */
  function lay(w: Walk, end: Kerb | null, place: (p: Point) => Point, order: number, out?: Point): T.Mesh | null {
    const { strips, miters, long } = shapeOf(w, end)
    const [points, ways]: [number[], number[]] = [[], []]
    const tri = (...c: { p: Point; w: [number, number, number, number] }[]) => {
      const q = c.map((o) => place(o.p))
      // seen from above, whichever way around it came
      const up = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) < 0
      for (const i of up ? [0, 1, 2] : [0, 2, 1]) { points.push(q[i][0], 0, q[i][1]); ways.push(...c[i].w) }
    }
    const total = end ? 1e4 : long
    const quads = (cuts: { at: Point; dir: Point; u: number; half: number; a: Point; b: Point }[], total: number) => {
      const row = (c: (typeof cuts)[number]) => Array.from({ length: ACROSS + 1 }, (_, i) => {
        const k = i / ACROSS
        const p: Point = [c.a[0] + (c.b[0] - c.a[0]) * k, c.a[1] + (c.b[1] - c.a[1]) * k]
        return { p, w: [c.u + (p[0] - c.at[0]) * c.dir[0] + (p[1] - c.at[1]) * c.dir[1], c.half * (1 - 2 * k), c.half, total] as [number, number, number, number] }
      })
      for (let i = 1; i < cuts.length; i++) {
        const [p, q] = [row(cuts[i - 1]), row(cuts[i])]
        for (let k = 0; k < ACROSS; k++) { tri(p[k], q[k], q[k + 1]); tri(p[k], q[k + 1], p[k + 1]) }
      }
    }
    for (const s of strips) quads(s.cuts, total)
    for (const [a, b] of miters) {
      const l = far(a, b) || 1
      const n: Point = [(-(b[1] - a[1]) / l) * 0.035, ((b[0] - a[0]) / l) * 0.035]
      const v = (p: Point, k: number) => ({ p: [p[0] + n[0] * k, p[1] + n[1] * k] as Point, w: [0, 0, -1, 0] as [number, number, number, number] })
      if (w.made !== 'stones') { tri(v(a, 1), v(b, 1), v(b, -1)); tri(v(a, 1), v(b, -1), v(a, -1)) }
    }
    // where one comes out of the door there is room to turn around
    if (out && w.made !== 'stones' && w.made !== 'gravel' && w.width < 6 && far(w.path[0], w.path[1]) > 4.6) {
      const [o] = w.path
      // square to the door, whichever way the walk goes on
      const d = out
      const half = Math.max(w.width / 2 + 0.7, 2.6)
      const deep = 3.4
      quads(Array.from({ length: 4 }, (_, i) => { const u = (deep * i) / 3; const at: Point = [o[0] + d[0] * u, o[1] + d[1] * u]; return { at, dir: d, u, half, a: [at[0] - d[1] * half, at[1] + d[0] * half] as Point, b: [at[0] + d[1] * half, at[1] - d[0] * half] as Point } }), deep)
    }
    if (!points.length) return null
    const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3)).setAttribute('way', new T.Float32BufferAttribute(ways, 4))
    const normals = new Float32Array(points.length)
    for (let i = 1; i < normals.length; i += 3) normals[i] = 1
    g.setAttribute('normal', new T.BufferAttribute(normals, 3))
    const mesh = new T.Mesh(g, material(w))
    mesh.renderOrder = order
    mesh.receiveShadow = true
    return mesh
  }
  return { lay, dispose() { for (const m of kept.values()) m.dispose(); kept.clear() } }
}
export type Paving = ReturnType<typeof paving>

/** The walks of a house on a drawing board, and a sidewalk where the street is only thought. */
export function walksOn(own: Paving, plan: Plan, order: number): T.Group {
  const root = new T.Group()
  const kerbs = pretended(plan)
  const all = walksOf(plan, kerbs)
  if (!plan.site.sidewalk && all.length) for (const { a, b } of kerbs) { const mesh = own.lay({ id: 'street', path: [[a[0], a[1] + 2.4], [b[0], b[1] + 2.4]], width: 5, made: 'concrete' }, null, (p) => p, order - 1); if (mesh) root.add(mesh) }
  for (const { walk, end, out } of all) { const mesh = own.lay(walk, end, (p) => p, order, out); if (mesh) root.add(mesh) }
  return root
}

const NEAR = 700 // feet from which on a home has its walks
const AGAIN = 1.5 // seconds between two looks at whether anything has changed
const SOON = 0.15 // and after the first walks of a home, until the next home's
/** The edges of the sidewalks and streets around a home, on its plan. */
function kerbsAt(hood: Neighborhood, spot: { x: number; z: number; turn: number }, house: House): Kerb[] {
  const back = (p: Point): Point => turned(0, 0, -spot.turn, [p[0] - spot.x, p[1] - spot.z])
  return kerbsOf(house.plan, hood.charts().flatMap((c) => c.ways.map((r) => ({ ...r, line: r.line.map(([x, z]) => back([x + c.at[0], z + c.at[1]])) }))))
}
/** The middle lines of all walks of the homes around a spot, in the scene, and how far each of them goes to its sides. */
export function walksNear(hood: Neighborhood, [x, z]: Point, near: number): { line: Point[]; half: number }[] {
  return housesHere().filter(({ id, spot }) => !id.startsWith('in ') && Math.hypot(spot.x - x, spot.z - z) < near).flatMap(({ house, spot }) =>
    walksOf(house.plan, kerbsAt(hood, spot, house)).map(({ walk, end }) => ({ line: shapeOf(walk, end).line.map((p) => turned(spot.x, spot.z, spot.turn, p)), half: walk.width / 2 })))
}
type Up = { root: T.Group; key: string; samples: Point[]; heights: number[]; spot: { x: number; z: number }; decks: boolean }

/** The walks of every home around. */
export function startWalks(scene: T.Object3D, hood: Neighborhood) {
  const own = paving()
  const faces = detailed(snowy(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 1), 'wall')
  const [lines, shadow] = [pen(0.8), footShadow()]
  for (const m of [faces, lines]) stands(m, { on: 'foot' })
  const grounds = new Map<string, T.MeshLambertMaterial>()
  /** The drive is of the same concrete as what takes it over the sidewalk. */
  const groundOf = (kind: keyof typeof YARD | 'drive') => {
    let m = grounds.get(kind)
    if (!m) grounds.set(kind, m = stands(snowy(new T.MeshLambertMaterial({ color: kind === 'drive' ? TINTS.concrete : YARD[kind], side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -16 }), 0.78), { lies: true }))
    return m
  }
  /** Lays what a yard is made of on the land. One's own is painted together with the house (model.ts). */
  function bed(root: T.Group, { plan }: House, spot: { x: number; z: number }, place: (p: Point) => Point, order: number) {
    const from = landFrom().toArray()
    patchesOf(plan).forEach(([kind, outline], i) => {
      const flat = new T.ShapeGeometry(new T.Shape(outline.map((p) => new T.Vector2(...place(p))))).toNonIndexed().getAttribute('position')
      const corners = Array.from({ length: flat.count }, (_, k) => [flat.getX(k), 0, flat.getY(k)]).flat()
      // cut along the squares of the land, or it would dive under every fold of it
      const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(fitted(corners, [from[0] - spot.x, from[1] - spot.z]), 3))
      const at = g.getAttribute('position') as T.BufferAttribute
      for (let k = 0; k < at.count; k += 3) {
        const [a, b, c] = [0, 1, 2].map((n): Point => [at.getX(k + n), at.getZ(k + n)])
        if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) at.setXYZ(k + 1, c[0], 0, c[1]), at.setXYZ(k + 2, b[0], 0, b[1]) // seen from above
      }
      g.setAttribute('normal', new T.Float32BufferAttribute(Array.from({ length: at.count }, () => [0, 1, 0]).flat(), 3))
      const mesh = new T.Mesh(g, groundOf(outline === plan.site.apron ? 'drive' : kind))
      mesh.renderOrder = order - 0.5 + i / 1000
      mesh.receiveShadow = true
      mesh.layers.enable(GROUND)
      root.add(mesh)
    })
  }
  const up = new Map<string, Up>()
  let since = AGAIN
  const down = (id: string) => {
    const u = up.get(id)
    if (!u) return
    u.root.removeFromParent()
    u.root.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.LineSegments) o.geometry.dispose() })
    if (u.decks) dropLot(`walks ${id}`)
    up.delete(id)
  }
  function put(id: string, house: House, spot: { x: number; z: number; turn: number }, kerbs: Kerb[], key: string) {
    down(id)
    const root = new T.Group()
    root.position.set(spot.x, 0, spot.z)
    const place = (p: Point) => turned(0, 0, spot.turn, p)
    const { site } = house.plan
    // over a yard that was drawn by hand, which lies on everything the map has there
    const order = site.lot || site.grounds ? 1.5 : -17.9
    const samples: Point[] = []
    if (house !== HOME) bed(root, house, spot, place, order)
    const steps = new Solid()
    const decks: ReturnType<typeof drawClimb> = []
    for (const { walk, end, out } of walksOf(house.plan, kerbs)) {
      const mesh = own.lay(walk, end, place, order, out)
      if (!mesh) continue
      mesh.layers.enable(GROUND)
      root.add(mesh)
      const line = shapeOf(walk, end).line.map(place)
      line.forEach((p, i) => { if (i % 4 === 0 || i === line.length - 1) samples.push(p) })
      // the land under it, and what of it nobody would walk up without steps
      const high = (x: number, z: number) => lift(x + spot.x, z + spot.z)
      const all = walk.made === 'stones' ? [] : climbs(high, line, walk.width / 2, { town: true })
      if (!all.length) continue
      const [xs, zs] = [line.map((p) => p[0]), line.map((p) => p[1])]
      const [x0, z0] = [Math.min(...xs) - CELL * 2, Math.min(...zs) - CELL * 2]
      const land = latticeAt(high, spot, x0, z0, Math.max(...xs) + CELL * 2, Math.max(...zs) + CELL * 2)
      for (const s of all) decks.push(...drawClimb(() => steps, land, s, { half: walk.width / 2, town: true, open: () => false }))
    }
    if (steps.size) {
      const [mesh, ink] = meshOf(steps.arrays(), faces, lines, true)
      mesh.customDepthMaterial = shadow
      root.add(mesh, ink)
      addGround(`walks ${id}`, [], { x: spot.x, z: spot.z, turn: 0 })
      addDecks(`walks ${id}`, decks)
    }
    scene.add(root)
    up.set(id, { root, key, samples, heights: samples.map(([x, z]) => lift(x + spot.x, z + spot.z)), spot, decks: steps.size > 0 })
  }
  const ids = new WeakMap<object, number>()
  let last = 0
  const idOf = (o: object) => ids.get(o) ?? (ids.set(o, ++last), last)
  return {
    /** Looks after the walks around somebody, now and then. */
    around(me: { x: number; z: number }, seconds: number) {
      if ((since += seconds) < AGAIN) return
      since = 0
      const near = new Set<string>()
      const charts = hood.charts()
      const nearest = housesHere().map((h) => ({ ...h, away: Math.hypot(h.spot.x - me.x, h.spot.z - me.z) })).sort((a, b) => a.away - b.away)
      for (const { id, house, spot, away } of nearest) {
        // those the map only sketches have none, whoever has walked into them
        if (id.startsWith('in ')) continue
        if (away > NEAR + (up.has(id) ? 120 : 0)) continue
        near.add(id)
        const u = up.get(id)
        const key = `${idOf(house)} ${charts.filter((c) => Math.hypot(c.at[0] - spot.x, c.at[1] - spot.z) < 2600).map((c) => `${c.name}/${c.ways.length}`).sort().join()}`
        const settled = u && u.key === key && u.samples.every(([x, z], i) => Math.abs(lift(x + spot.x, z + spot.z) - u.heights[i]) < 0.2)
        // one at a time, and a house that has none yet doesn't stand in bare grass for long
        if (!settled) { put(id, house, spot, kerbsAt(hood, spot, house), key); if (!u) since = AGAIN - SOON; break }
      }
      for (const id of [...up.keys()]) if (!near.has(id) && !housesHere().some((h) => h.id === id && Math.hypot(h.spot.x - me.x, h.spot.z - me.z) < NEAR + 120)) down(id)
    },
    shift([x, z]: Point) {
      for (const [id, u] of up) {
        u.spot = { x: u.spot.x - x, z: u.spot.z - z }
        u.root.position.set(u.spot.x, 0, u.spot.z)
        if (u.decks) moveLot(`walks ${id}`, { ...u.spot, turn: 0 })
      }
    },
    dispose() {
      for (const id of [...up.keys()]) down(id)
      own.dispose()
      for (const o of [faces, lines, shadow, ...grounds.values()]) o.dispose()
    },
  }
}
/** The land around a walk as the lattice that stairs are built on: the same corners the ground is drawn with. */
function latticeAt(high: (x: number, z: number) => number, spot: { x: number; z: number }, x0: number, z0: number, x1: number, z1: number): Lattice {
  const from = landFrom().toArray()
  const [ax, az] = [Math.floor((x0 + spot.x - from[0]) / CELL) * CELL + from[0] - spot.x, Math.floor((z0 + spot.z - from[1]) / CELL) * CELL + from[1] - spot.z]
  const [across, down] = [Math.ceil((x1 - ax) / CELL) + 1, Math.ceil((z1 - az) / CELL) + 1]
  const heights = new Float32Array(across * down)
  for (let n = 0; n < heights.length; n++) heights[n] = high(ax + (n % across) * CELL, az + Math.floor(n / across) * CELL)
  return { at: [ax, az], across, down, high: heights }
}
