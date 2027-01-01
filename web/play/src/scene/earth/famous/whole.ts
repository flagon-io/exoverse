/**
 * The Colosseum on the morning it opened, for whoever stands in it: whole, plastered, painted and gilded, with a cloth over the seats. It is
 * drawn in ten pieces around, each of them with everything on it and once more plain (see colosseum.ts), and of those only what one could see
 * from where one is: so none of its corners has to go, and no picture has all of them in it.
 */
import * as T from 'three'
import { at, BAYS, DEEP, FLOOR, PITS, RINGS, whereIn } from '@/rules/places/colosseum'
import { CLOTH, light80, STAIR, STEPS_DOWN, SUN } from '@/rules/places/eighty'
import type { Point } from '@/rules/home/plan'
import { addGround, dropLot } from '@/rules/play/walk'
import { made } from '@/engine/paint/finishes'
import { still } from '@/scene/earth/land'
import { Kit } from '@/scene/earth/landmarks'
import { Site } from '@/scene/earth/roman/parts'
import { type Corner, meshOf } from '@/engine/paint/solid'
import { rush, type Steps } from '@/engine/render/warm'
import { type Coats, layColosseum, type Part } from './colosseum'
import { deep, dim } from './colosseum-deep'
import { Mason } from './mason'
import { roomy } from './roomy'

const { cos, sin, PI, abs, min, max, hypot, atan2, floor } = Math
const [A, B, ROUND] = [308, 256, 177 / 172]
export const [SECTORS, EACH] = [10, 8]
const up = (p: Point, y: number): Corner => [p[0], y, p[1]]
/** Nothing has faded yet: travertine as it comes from the quarry, and lime plaster inside. The red comes later, in the paint itself. */
export const FRESH = (): Partial<Coats> => {
  const plaster = made('plaster', '#f7ecd6', { size: 3 })
  return {
    stone: made('ashlar', '#f3e3c0', { size: 3 }), warm: made('ashlar', '#eddab2', { size: 3 }), pale: new T.Color('#fbf1d9'), trim: new T.Color('#ecd9b1'), shade: new T.Color('#d2b689'),
    brick: plaster, rough: made('ashlar', '#e8d5ae', { size: 2 }), vault: made('plaster', '#fbf4e4', { size: 3 }), floor: made('ashlar', '#e2cfa8', { size: 2 }), tuff: made('ashlar', '#c0a37e', { size: 1.5 }), cap: new T.Color('#e6d1a6'), sill: new T.Color('#dcc497'),
    slabs: made('ashlar', '#fbf6ea', { size: 3 }), lining: plaster, marble: new T.Color('#fbf4e6'), seat: new T.Color('#f3e6cb'), step: new T.Color('#e9d8b4'), riser: new T.Color('#cfb58a'), number: new T.Color('#b3261c'), within: plaster, dark: new T.Color('#6d5038'), sand: new T.Color('#f0d79a'),
  }
}
type Shown = 'fine' | 'plain'
/** Which piece it is: a part of the building, which of the ten, and how much is on it. */
export type Piece = { part: Part; n: number; how: Shown; k: Kit }
const GOLD = new T.Color('#e8b437')

/** Somebody in marble or in gold, for an arch forty feet up: they are looked at from below, and only from there. */
function figure(k: Kit, u: number, d: number, y: number, tall: number, c: T.Color, seed: number, fine: boolean) {
  const [x, z] = at(u, d)
  const [ox, oz] = at(u, d - 1)
  const g = atan2(ox - x, oz - z)
  const n = fine ? 7 : 5
  const p = (q: number, h: number, f: number): Corner => [x + (q * cos(g) + f * sin(g)) * tall, y + h * tall, z + (-q * sin(g) + f * cos(g)) * tall]
  const ring = (r: number, deep: number, h: number, off = 0): Corner[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2; return p(off - cos(a) * r, h, sin(a) * deep) })
  const lean = seed % 2 ? 0.02 : -0.02
  k.loft([ring(0.14, 0.11, 0), ring(0.115, 0.09, 0.3, lean), ring(0.12, 0.09, 0.55, lean), ring(0.15, 0.085, 0.76), ring(0.05, 0.05, 0.84)], c, false)
  k.s.add(new T.IcosahedronGeometry(0.075 * tall, fine ? 1 : 0).scale(0.9, 1.15, 1).translate(...p(0, 0.92, 0.01)), c, 180)
  if (!fine) return
  const s = seed % 2 ? 1 : -1
  k.bar(p(s * 0.14, 0.74, 0), p(s * 0.24, seed % 3 ? 0.56 : 0.86, 0.09), 0.05 * tall, c); k.bar(p(-s * 0.14, 0.74, 0), p(-s * 0.15, 0.5, 0.06), 0.05 * tall, c)
  if (seed % 3 === 0) k.bar(p(s * 0.24, 0.02, 0.1), p(s * 0.24, 1.08, 0.1), 0.018 * tall, GOLD)
}

/** What was on it besides stone. */
function* finery(to: (part: Part, bay: number) => Kit, fine: boolean): Steps {
  const wide = (d: number, i: number) => { const [a, b] = [at(i, d), at(i + 1, d)]; return hypot(b[0] - a[0], b[1] - a[1]) }
  const [marble, wood, tile] = [new T.Color('#fdf8ec'), new T.Color('#b07b47'), made('tiles', '#d07a4c', { size: 1.5 })]
  for (let i = 0; i < BAYS; i++) {
    if (!(i % 8)) yield
    const k = to('front', i)
    for (const [y, seed] of [[38.2, i], [77.4, i * 3 + 1]]) figure(k, i + 0.5, 2.6, y, 9.6, (i + seed) % 5 === 0 ? GOLD : marble, seed, fine)
    // the shields: in every bay that has no window
    if (!(i % 2)) {
      const [w, n, r] = [wide(0, i), fine ? 16 : 10, 5.4]
      const p = (g: number, q: number, o: number): Corner => up(at(i + 0.5 - (cos(g) * q) / w, -o), 132 + sin(g) * q)
      for (let j = 0; j < n; j++) {
        const [a, b] = [(j / n) * PI * 2, ((j + 1) / n) * PI * 2]
        k.quad(p(b, r, 0.5), p(a, r, 0.5), p(a, r * 0.8, 1), p(b, r * 0.8, 1), GOLD)
        k.s.triangles([p(b, r * 0.8, 0.8), p(a, r * 0.8, 0.8), p(0, 0, 1.9)], new T.Color('#f3cb5c'))
      }
      if (fine) k.s.line(...Array.from({ length: n + 1 }, (_, j) => p((j / n) * PI * 2, r, 0.52)))
    }
    // the poles that the cloth hangs from, on the stones that are there for that
    for (const s of fine ? [0.26, 0.5, 0.74] : [0.5]) k.bar(up(at(i + s, -1.9), 143), up(at(i + s, -1.9), 175 + (s === 0.5 ? 2.5 : 0)), 0.75, wood)
    // around the top a gallery of wood, for whoever got the last tickets
    const g = to('seats', i)
    const c = new Site(g, at(i + 0.02, 48.6), 0, false)
    c.drum(0, 0, 0.95, 74, 96, new T.Color('#f3e6cb'), 14); c.box(0, 0, 2.6, 2.6, 74, 75, marble); c.box(0, 0, 2.7, 2.7, 95, 96.4, GOLD)
    const m = new Mason(g)
    const q = (d0: number, d1: number): [Point, Point, Point, Point] => [at(i, d0), at(i + 1, d0), at(i, d1), at(i + 1, d1)]
    const [a, b, e, f] = q(27, 50.4)
    g.quad(up(b, 108), up(a, 108), up(e, 98.6), up(f, 98.6), tile); g.quad(up(e, 97.6), up(f, 97.6), up(b, 107), up(a, 107), wood)
    m.band([f, e, b, a], 96.4, 98.6, 0.2, new T.Color('#c23a27'))
    g.quad(up(a, 107), up(b, 107), up(b, 108), up(a, 108), wood)
    g.bar(up(at(i + 0.02, 29), 74), up(at(i + 0.02, 29), 107), 0.9, wood)
  }
}

/** All of it, in pieces. solids: what one bumps into, which is always that of the fine ones. */
export const buildWhole = () => rush(layWhole())
function* layWhole() {
  const coats = FRESH()
  const pieces: Piece[] = []
  const solids = new Kit()
  for (const how of ['fine', 'plain'] as const) {
    const own = new Map<string, Kit>()
    const to = (part: Part, bay: number) => {
      const n = part === 'arena' ? 0 : floor(((bay + BAYS) % BAYS) / EACH)
      const name = `${part} ${n}`
      let k = own.get(name)
      if (!k) { own.set(name, (k = new Kit())); if (how === 'fine' || part === 'front' || part === 'under') pieces.push({ part, n, how, k }) }
      return k
    }
    yield* layColosseum(new Kit(), { whole: true, coats, fine: how === 'fine', to })
    yield* finery(to, how === 'fine')
    if (how === 'fine') for (const k of own.values()) solids.blocks.push(...k.blocks)
  }
  yield
  const under = new Kit()
  // down there it was as white as upstairs, before anybody had lit a lamp in it
  deep(under, { whole: true, coats: { ...coats, tuff: coats.brick!, rough: coats.brick! }, school: STAIR.x0 })
  yield
  const steps = new Kit()
  stairs(steps, coats)
  under.blocks.push(...steps.blocks)
  return { pieces, under, steps, blocks: solids.blocks }
}
/** Up from the passage into the square. */
function stairs(k: Kit, coats: Partial<Coats>) {
  const m = new Mason(k)
  const { x0, x1, half } = STAIR
  const [step, wall, stone] = [coats.step!, coats.brick!, coats.pale!]
  m.stairs([[x0, -half], [x1, -half], [x0, half], [x1, half]], -22, 0, 0.733, step, coats.riser!)
  for (const s of [-1, 1]) {
    m.toward([x0, s * half], [x1, s * half], -22, 0.02, wall, [0, -s])
    k.solid([[x0, s * half], [x1, s * half], [x1, s * (half + 2)], [x0, s * (half + 2)]], -24, 3)
    k.s.prism([[x0 - 2, s * half - (s < 0 ? 2 : 0)], [x1, s * half - (s < 0 ? 2 : 0)], [x1, s * half + (s > 0 ? 2 : 0)], [x0 - 2, s * half + (s > 0 ? 2 : 0)]], 0, 3, stone, wall)
  }
  // over its lower end, where the square goes on
  k.s.prism([[x0 - 2, -half], [x0, -half], [x0, half], [x0 - 2, half]], -11.5, 3, stone, wall)
  k.solid([[x0 - 2, -half], [x0, -half], [x0, half], [x0 - 2, half]], -11.5, 3)
}

/** How close a piece of the front has to be to have everything on it. */
const NEAR = 300
const spots = Array.from({ length: SECTORS }, (_, n) => [0, 2, 4, 6, 8].map((i) => at(n * EACH + i, 0)))
/** Whether somebody is down in the passages. */
export const isBelow = (x: number, y: number, z: number) => y < -1.5 && x < STAIR.x0 - 6 && hypot(x / A, z / B) < 1.2
/** What there is to see of it from a spot. */
export function shows(x: number, y: number, z: number): (p: Pick<Piece, 'part' | 'n' | 'how'>) => boolean {
  const [u, d] = whereIn(x, z)
  // under the arena one sees its floor from below, and up the two stairs that lead out of there
  if (isBelow(x, y, z)) return ({ part, n, how }) => how === 'fine' && (part === 'arena' || ((n === 2 || n === 7) && part !== 'front' && d > 100))
  const mine = floor(u / EACH)
  const beside = (n: number) => { const o = abs(n - mine); return min(o, SECTORS - o) }
  return ({ part, n, how }) => {
    if (part === 'arena') return d > RINGS.first
    // from the square one sees none of the seats, and the dark behind the arches is painted on
    if (part === 'seats') return d > 6 || y > 30
    // on the terrace one stands on top of the corridors, and sees the front from behind
    const close = y > 73 ? part === 'front' && beside(n) <= 1 && d < 60 : part === 'front' ? d < 60 && spots[n].some(([a, b]) => hypot(a - x, b - z) < (d > 10 ? NEAR / 2 : NEAR)) : beside(n) <= 1 && d > -90
    return close === (how === 'fine')
  }
}

// ---------- its paint ----------
/** How far the last piece of the cloth is out, from 0 to 1. */
export const drawn = { value: 0 }
const f = (n: number) => n.toFixed(4)
const semi = (d: number) => `vec2(${f(A - d)}, ${f(B - d * ROUND)})`
/** The color of each piece of cloth, and what is left of the sun under it. */
export const STRIPES = ['#f6e9c8', '#d8452f', '#f6e9c8', '#f0b23a'] as const
const under = ['0.50, 0.44, 0.34', '0.62, 0.20, 0.13', '0.50, 0.44, 0.34', '0.68, 0.43, 0.12']
/** The cloth has a shadow of its own, as it is a city block away from what it falls on: no map of shadows reaches that far. */
export const SHADE = /* glsl */ `
  uniform float drawn80;
  vec3 cloth80(vec3 p) {
    // from outside the building stands in the sun itself, all of it at once
    vec2 g = p.xz / ${semi(0)};
    if (dot(g, g) > 1.03) {
      vec2 r = vec2(${f(SUN[0])}, ${f(SUN[2])}) / ${semi(0)};
      float a = dot(r, r), b = dot(g, r), s = b * b - a * (dot(g, g) - 1.0);
      if (b > 0.0 || s < 0.0) return vec3(1.0);
      return vec3(smoothstep(-0.4, 0.4, p.y + (-b - sqrt(s)) / a * ${f(SUN[1])} - 159.0));
    }
    float up = (160.0 - p.y) / ${f(SUN[1])};
    if (up <= 0.0) return vec3(1.0);
    vec2 q = p.xz + vec2(${f(SUN[0])}, ${f(SUN[2])}) * up;
    float e = length(q / ${semi(CLOTH.to)}), o = length(q / ${semi(CLOTH.from)});
    float w = min(0.05, fwidth(e) + 0.0005);
    vec2 k = q / ${semi(62)};
    float u = mod(atan(k.y, k.x) * ${f(80 / (PI * 2))} + 80.5, 80.0);
    if (u > ${f(CLOTH.last[0])} && u < ${f(CLOTH.last[1])}) {
      float d = mix(${f(CLOTH.from + 1)}, ${f(CLOTH.to)}, drawn80);
      e = length(q / vec2(${f(A)} - d, ${f(B)} - d * ${f(ROUND)}));
    }
    float on = smoothstep(1.0 - w, 1.0 + w, e) * (1.0 - smoothstep(1.0 - w, 1.0 + w, o));
    int s = int(mod(floor(u / 2.0), 4.0));
    vec3 c = s == 0 ? vec3(${under[0]}) : s == 1 ? vec3(${under[1]}) : s == 2 ? vec3(${under[2]}) : vec3(${under[3]});
    return mix(vec3(1.0), c, on);
  }`
/** Puts that shadow on something. painted: and the red along the walls inside, to the height of a shoulder. */
export function shaded<M extends T.Material>(m: M, painted = false): M {
  const [before, key] = [m.onBeforeCompile, m.customProgramCacheKey()]
  m.onBeforeCompile = (shader, r) => {
    before.call(m, shader, r)
    shader.uniforms.drawn80 = drawn
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 at80;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nat80 = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `varying vec3 at80;\n${SHADE}\nvoid main() {`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= cloth80(at80);')
    if (!painted) return
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_lambert_fragment>', `
      if (at80.y > 0.0 && vRoom.x < 0.93) {
        vec3 n80 = normalize(cross(dFdx(at80), dFdy(at80)));
        float h = at80.y < 34.9 ? at80.y - ${f(FLOOR)} : at80.y < 73.9 ? at80.y - 35.02 : 99.0;
        bool halls = length(at80.xz / ${semi(RINGS.third - 0.1)}) > 1.0 || (at80.y < 11.0 && length(at80.xz / ${semi(RINGS.low - 2.2)}) < 1.0 && length(at80.xz / ${semi(RINGS.lowEnd + 0.2)}) > 1.0);
        if (abs(n80.y) < 0.25 && halls && h < 4.9) diffuseColor.rgb = h < 4.55 ? vec3(0.46, 0.055, 0.032) : vec3(0.75, 0.43, 0.08);
      }
      if (at80.y < -0.5 && at80.y > ${f(DEEP + 0.05)} && dot(vColor.rgb, vec3(0.3, 0.6, 0.1)) > 0.7) {
        vec3 n80 = normalize(cross(dFdx(at80), dFdy(at80)));
        float h = at80.y - ${f(DEEP)};
        if (abs(n80.y) < 0.25 && h < 4.9) diffuseColor.rgb = h < 4.55 ? vec3(0.46, 0.055, 0.032) : vec3(0.75, 0.43, 0.08);
      }
      #include <lights_lambert_fragment>`)
  }
  m.customProgramCacheKey = () => `${key} shaded ${painted}`
  return m
}

/** The cloth: a strip for every bay, from the top edge down to the ring that all the ropes hold. */
function cloth() {
  const uniforms = { stripes: { value: STRIPES.map((c) => new T.Color(c)) } }
  const m = still(new T.ShaderMaterial({
    uniforms, side: T.DoubleSide,
    vertexShader: 'attribute vec2 weave; varying vec2 w; varying vec3 p; void main() { w = weave; p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform vec3 stripes[4]; varying vec2 w; varying vec3 p;
      void main() {
        vec3 c = stripes[int(mod(floor(w.x / 2.0), 4.0))];
        vec3 n = normalize(cross(dFdx(p), dFdy(p)));
        // from below the sun comes through it, and it is brightest where it hangs across it
        bool under = cameraPosition.y < p.y;
        c *= (under ? 0.78 : 0.86) + 0.3 * abs(dot(n, vec3(${SUN.map(f).join(', ')})));
        float seam = abs(fract(w.x + 0.5) - 0.5), far = fwidth(w.x);
        c *= 1.0 - 0.5 * (1.0 - smoothstep(0.012, 0.012 + far, seam)) * min(1.0, 0.03 / far);
        float hem = abs(fract(w.y * 6.0 + 0.5) - 0.5), wide = fwidth(w.y * 6.0);
        c *= 1.0 - 0.22 * (1.0 - smoothstep(0.02, 0.02 + wide, hem)) * min(1.0, 0.05 / wide);
        gl_FragColor = vec4(c, 1.0);
      }`,
  }))
  const STEPS = 8
  const high = (t: number, s: number) => CLOTH.high + (CLOTH.low - CLOTH.high) * t - 5 * sin(t * PI) - 2.2 * sin(s * PI) * (0.3 + t * 0.7)
  /** The bays from one to another, let out so far. */
  const strip = (from: number, to: number, out: number) => {
    const [p, w]: [number[], number[]] = [[], []]
    const spot = (u: number, t: number, s: number) => { const k = t * out; p.push(...up(at(u + s, CLOTH.from + (CLOTH.to - CLOTH.from) * k), high(k, s) - (out < 1 ? 3 * sin(t * PI) * (1 - out) : 0))); w.push(u + s, k) }
    for (let u = from; u < to; u++) for (let j = 0; j < STEPS; j++) for (const s of [0, 0.5]) for (const [e, g] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) spot(u, (j + g) / STEPS, s + e / 2)
    return [new Float32Array(p), new Float32Array(w)]
  }
  const mesh = (all: Float32Array[]) => { const o = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(all[0], 3)).setAttribute('weave', new T.BufferAttribute(all[1], 2)), m); o.frustumCulled = false; o.raycast = () => {}; return o }
  const [a, b] = CLOTH.last
  const rest = mesh([strip(0, a, 1), strip(b, BAYS, 1)].reduce((x, y) => x.map((v, i) => { const s = new Float32Array(v.length + y[i].length); s.set(v); s.set(y[i], v.length); return s })))
  const last = mesh(strip(a, b, 0.02))
  let was = -1
  return { root: new T.Group().add(rest, last), /** Draws the last piece as far out as it is by now. */ tick() { if (drawn.value === was) return; was = drawn.value; strip(a, b, max(0.02, was)).forEach((v, i) => { const t = last.geometry.getAttribute(i ? 'weave' : 'position') as T.BufferAttribute; t.array.set(v); t.needsUpdate = true }) } }
}
/** What holds it: a ring of rope, and one from every pole. */
function ropes(k: Kit) {
  const hemp = new T.Color('#c9a466')
  for (let i = 0; i < BAYS; i++) {
    k.bar(up(at(i, CLOTH.to), CLOTH.low), up(at(i + 1, CLOTH.to), CLOTH.low), 0.8, hemp)
    k.wire([up(at(i + 0.5, -1.9), 176), up(at(i + 0.5, 40), 164), up(at(i + 0.5, 80), 156), up(at(i + 0.5, CLOTH.to), CLOTH.low)], 0.36, hemp)
  }
}

/** What one bumps into is kept with that of today's earth (walk.ts), so it lies where nobody is. */
export const SPOT = { x: 500_000, z: 0, turn: 0 }
export type Paints = { faces: T.MeshLambertMaterial; lines: T.Material }
/** Puts it up. Everything that is static goes into the light by itself; tick says what is seen from where one looks. */
/** A little at a time. */
export function* startWhole(root: T.Object3D, { faces, lines }: Paints) {
  const { pieces, under, steps: up, blocks } = yield* layWhole()
  yield
  addGround('eighty', blocks, SPOT, PITS)
  addGround('eighty below', under.blocks, SPOT, STEPS_DOWN)
  yield
  const paint = shaded(roomy(faces), true)
  const add = (k: Kit) => {
    const all = k.s.arrays()
    const [body, ink] = meshOf(all, paint, lines) as [T.Mesh, T.LineSegments]
    body.geometry.setAttribute('room', new T.BufferAttribute(dim(all, light80, true), 2))
    const g = new T.Group().add(body, ink)
    root.add(g)
    return g
  }
  const drawnAs: { p: Piece; o: T.Group }[] = []
  for (const p of pieces) { drawnAs.push({ p, o: add(p.k) }); yield }
  const [below, steps] = [add(under), add(up)]
  yield
  const hung = new Kit()
  ropes(hung)
  const lines_ = add(hung)
  const sheet = cloth()
  root.add(sheet.root)
  return {
    paint,
    tick(x: number, y: number, z: number) {
      const see = shows(x, y, z)
      for (const { p, o } of drawnAs) o.visible = see(p)
      const down = isBelow(x, y, z)
      below.visible = down
      // and from the square one sees a little of it, down the steps
      steps.visible = down || (x > 180 && y < 90)
      lines_.visible = sheet.root.visible = !down
      sheet.tick()
      return down
    },
    dispose() { paint.dispose(); dropLot('eighty'); dropLot('eighty below') },
  }
}
