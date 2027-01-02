/** The ground of another world: craters and hills made up on the way, always the same ones at the same place, and what was left there. */
import * as T from 'three'
import { body, type BodyId, indoors, type Site } from '@/rules/space/planets'
import type { Look } from '@/rules/space/systems'
import { bottom } from '@/rules/places/downstairs'
import { SUN } from '@/rules/places/eighty'
import { BUILT } from '@/rules/story/journey'
import { bodyIdOf } from '@/rules/lore/homes'
import { dice } from '@/rules/base/rough'
import { rect, turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { still } from '@/scene/earth/land'
import { type Corner, meshOf, pen, Solid } from '@/engine/paint/solid'
import { soil, type SoilKind } from '@/engine/paint/soil'

export const LOOKS: Partial<Record<BodyId, Look>> = {
  moon: { ground: '#b9b7b4', low: '#8d8b94', light: '#dedbd3', sky: null, craters: 1, hills: 5, mountains: 900, rocks: '#96949a', sun: '#fff8ea' },
  // the dark middle of a sunspot, and fire all around it
  sun: { ground: '#6e2b24', low: '#46181f', light: '#8c3a26', sky: '#f0561c', haze: [900, 16000], craters: 0, hills: 10, mountains: 0, rocks: '#33131a', sun: '#fff0c4' },
  mercury: { ground: '#a59485', low: '#7d6e68', light: '#cbb9a3', sky: null, craters: 1.15, hills: 8, mountains: 700, rocks: '#857469', sun: '#fff1cf' },
  mars: { ground: '#cf6e3f', low: '#a64f2f', light: '#e59a62', sky: '#e8a877', haze: [500, 9000], craters: 0.35, hills: 9, mountains: 1300, rocks: '#8f452b', sun: '#ffe9d0' },
  venus: { ground: '#c98a3c', low: '#93602c', light: '#e2ad57', sky: '#e8a63e', haze: [60, 1500], craters: 0.1, hills: 6, mountains: 500, rocks: '#7d5226', sun: '#ffd08a' },
  pluto: { ground: '#e6d6c4', low: '#a97f69', light: '#fffaf0', sky: '#1c2438', haze: [2500, 30000], craters: 0.5, hills: 12, mountains: 2200, rocks: '#c9b8b0', sun: '#dfe6ff' },
  proximab: { ground: '#8f4a3c', low: '#5a2e33', light: '#c47252', sky: '#7a3230', haze: [900, 14000], craters: 0.3, hills: 11, mountains: 1900, rocks: '#4c2a30', sun: '#ff9a6a' },
  trappiste: { ground: '#7fa89a', low: '#4d7a80', light: '#b9cfa8', sky: '#e8a98a', haze: [700, 12000], craters: 0.12, hills: 12, mountains: 1500, rocks: '#566f74', sun: '#ffb08a' },
  twindunes: { ground: '#eec27c', low: '#d79a58', light: '#ffe0a0', sky: '#f7cf9e', haze: [700, 11000], craters: 0, hills: 14, mountains: 700, rocks: '#b97f4c', sun: '#ffe2ae' },
  // an evening that is always about to be the last one
  thursday: { ground: '#7d9a72', low: '#5a7a68', light: '#a3b57e', sky: '#6a5a9e', haze: [700, 9000], craters: 0, hills: 13, mountains: 1100, rocks: '#7a6a8c', sun: '#ffd3a0', way: [0.62, 0.6, 0.52], air: ['#cfc4ff', '#d8a08a'] },
  diner: { ground: '#6a5a78', low: '#4a3f60', light: '#8d7a92', sky: null, craters: 0.9, hills: 6, mountains: 700, rocks: '#574a6b', sun: '#ffb469' },
  plaza: { ground: '#5fb8a0', low: '#3d8c93', light: '#94dba0', sky: '#5b2a8c', haze: [500, 8000], craters: 0.15, hills: 9, mountains: 1400, rocks: '#7f5cc0', sun: '#ffe6ff' },
  exo: { ground: '#8fa86a', low: '#5f8564', light: '#c2cc82', sky: '#7cc4cf', haze: [900, 16000], craters: 0, hills: 9, mountains: 900, rocks: '#7d5a7a', sun: '#fff2d0' },
  candy: { ground: '#ffc2dc', low: '#ff9dc6', light: '#fff0f6', sky: '#ffb0d4', haze: [500, 7000], craters: 0, hills: 15, mountains: 1000, rocks: '#a98bff', sun: '#fff4e0' },
  // under construction: bare ground, no sky but the one that somebody is painting, and light from everywhere, as on a film set
  offkey: { ground: '#b78f86', low: '#94706f', light: '#cfaa9c', sky: null, craters: 0, hills: 4, mountains: 300, rocks: '#8d6a6c', sun: '#ffe2c4', way: [0.55, 0.8, 0.62], air: ['#ffd9ee', '#a87a9a'] },
  checkout: { ground: '#7f8794', low: '#626b7c', light: '#9aa3ae', sky: null, craters: 0, hills: 4, mountains: 300, rocks: '#5f6878', sun: '#fff0cf', way: [-0.5, 0.8, 0.66], air: ['#cfdcff', '#7d86a8'] },
  onfoot: { ground: '#a9a08c', low: '#8a8272', light: '#c2b9a2', sky: null, craters: 0, hills: 4, mountains: 300, rocks: '#857c6c', sun: '#fff4d8', way: [0.6, 0.85, 0.5], air: ['#e4f0ff', '#b8a98c'] },
  yours: { ground: '#c9c5bb', low: '#aca89f', light: '#dedacf', sky: null, craters: 0, hills: 4, mountains: 300, rocks: '#a5a198', sun: '#fff8ea', way: [-0.6, 0.85, 0.5], air: ['#eef0ff', '#c8bfae'] },
  // chalk dust, and a sky like a blackboard
  lost: { ground: '#cfc6b4', low: '#a79f97', light: '#ece5d6', sky: '#22313a', haze: [900, 6200], craters: 0, hills: 3, mountains: 0, rocks: '#9fb4b8', sun: '#fff4dc' },
  // inside of something: only the light of it counts, since the floors are somebody's work
  stopover: { ground: '#6b7280', low: '#4b5563', light: '#aab3bc', sky: '#0b0a1a', craters: 0, hills: 0, mountains: 0, rocks: '#6b7280', sun: '#fff4dc' },
  adrift: { ground: '#6b7280', low: '#4b5563', light: '#aab3bc', sky: '#0b0a1a', craters: 0, hills: 0, mountains: 0, rocks: '#6b7280', sun: '#e8f0ff' },
  under: { ground: '#7d8a80', low: '#2b3d36', light: '#a9b5a6', sky: '#0d1512', craters: 0, hills: 0, mountains: 0, rocks: '#5f6a70', sun: '#e6f2dc' },
  // black all the way up, and red from below
  below: { ground: '#4a1620', low: '#7a2418', light: '#8a2a2a', sky: '#9a2f18', haze: [700, 8200], craters: 0, hills: 0, mountains: 0, rocks: '#33131a', sun: '#c86a48', way: [-0.42, 0.62, -0.66], air: ['#8f78c0', '#ff7a3c'] },
  // a morning in summer
  ward: { ground: '#56608a', low: '#3b4468', light: '#7a84ac', sky: '#7683b6', haze: [80, 250], craters: 0, hills: 0, mountains: 0, rocks: '#56608a', sun: '#d8d0e4', way: [0.24, 1, 0.16], air: ['#b2b6dc', '#b0948a'] },
  // lamps on old stone, and a little daylight from upstairs
  capitol: { ground: '#8d8272', low: '#5f564c', light: '#b9ab94', sky: '#2b2a33', craters: 0, hills: 0, mountains: 0, rocks: '#8d8272', sun: '#ffe9c8', way: [0.2, 1, 0.16], air: ['#f3dfc0', '#9a8272'] },
  // tubes under a ceiling, and no day at all
  bureau: { ground: '#b9ad95', low: '#4a4552', light: '#d8ccb0', sky: '#241f2b', craters: 0, hills: 0, mountains: 0, rocks: '#b9ad95', sun: '#fff0d4', way: [0.14, 1, 0.2], air: ['#f6ead2', '#a08f88'] },
  // lamps behind canvas, and snow outside
  sameroom: { ground: '#8fa3cf', low: '#4a4552', light: '#d8ccb0', sky: '#131a3a', craters: 0, hills: 0, mountains: 0, rocks: '#8fa3cf', sun: '#ffe6c4', way: [0.2, 1, 0.3], air: ['#d8d2e6', '#8a7a86'] },
  // the last of the light, over a river
  river: { ground: '#4f6a5c', low: '#39505a', light: '#6b8468', sky: '#4a4a86', haze: [260, 1900], craters: 0, hills: 0, mountains: 0, rocks: '#55566e', sun: '#ffb98a', way: [-0.72, 0.34, -0.6], air: ['#a8a4dc', '#6a5a78'] },
  eighty: { ground: '#d9bf8f', low: '#c0a37e', light: '#ead7ae', sky: '#cfe9f0', haze: [900, 3600], craters: 0, hills: 0, mountains: 0, rocks: '#c0a37e', sun: '#fff1d2', way: [...SUN], air: ['#dcecff', '#dcbb8c'] },
  draft: { ground: '#fbf6e8', low: '#efe7d2', light: '#fffdf6', sky: '#f6f0df', haze: [500, 6000], craters: 0, hills: 6, mountains: 900, rocks: '#f3ecd9', sun: '#ffffff' },
}
/** How the ground of something looks, whether somebody drew it or a star's number made it up. */
export const lookOf = (on: BodyId): Look => LOOKS[on] ?? body(on).world!.look
/** The same for one spot on it, which may be on the side that the sun never gets to. */
export const lookAt = (site: Site): Look => (site.night ? { ...lookOf(site.on), sky: null, haze: undefined, sun: '#7f8ad8' } : lookOf(site.on))

const hash = (i: number, j: number, k: number) => { const n = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return n - Math.floor(n) }
const noise = (x: number, z: number, k: number) => {
  const [i, j] = [Math.floor(x), Math.floor(z)]
  const [a, b] = [x - i, z - j]
  const [u, v] = [a * a * (3 - 2 * a), b * b * (3 - 2 * b)]
  return (hash(i, j, k) * (1 - u) + hash(i + 1, j, k) * u) * (1 - v) + (hash(i, j + 1, k) * (1 - u) + hash(i + 1, j + 1, k) * u) * v - 0.5
}
/** Craters of one size, one in most squares of a sheet. Returns how much they raise the land and how dark they are. */
function pits(x: number, z: number, size: number, many: number, k: number): [high: number, dark: number] {
  let [high, dark] = [0, 0]
  const [ci, cj] = [Math.floor(x / size), Math.floor(z / size)]
  for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) {
    if (hash(i, j, k + 3) > many * 0.62) continue
    const r = size * (0.12 + hash(i, j, k + 2) * 0.27)
    const d = Math.hypot(x - (i + 0.2 + hash(i, j, k) * 0.6) * size, z - (j + 0.2 + hash(i, j, k + 1) * 0.6) * size) / r
    if (d > 1.9) continue
    // a bowl with a rim that slopes away outside
    high += d < 1 ? r * (0.3 * d * d - 0.23) : r * 0.07 * Math.max(0, 1 - (d - 1) / 0.9) ** 2
    dark += d < 0.86 ? 1 : d < 1.12 ? -1 : 0
  }
  return [high, dark]
}
/** Where the ground is made level for something: around a spot, as wide as that. */
export type Pad = { x: number; z: number; r: number }
export type Land = { height: (x: number, z: number) => number; dark: (x: number, z: number) => number }
/** The land around Umbra, in feet from the town: dark crust, then slopes that the fire runs down, and past the shore only the sea. */
type Bank = [x0: number, z0: number, x1: number, z1: number]
export const SHADE = { z: -90, land: 5000, shore: 14_500, sea: -80, /** Where the farms lie: the way there from the town, and how far. */ farms: [[0.62, 520], [-0.7, 640], [1.7, 560], [-1.75, 520], [2.75, 700], [-2.6, 620], [0.3, 1250], [-0.35, 1500]] as const, rivers: 11 }
/** The moat around the town, from the outer bank to the inner one: from and to, across and along. There is no ground in it. */
export const MOAT: { out: Bank; in: Bank } = { out: [-122, -288, 122, -42], in: [-98, -264, 98, -59] }
/** Which way one of the rivers of fire lies, that far from the town. Each has a valley. */
export const riverAt = (i: number, r: number) => (i / SHADE.rivers) * Math.PI * 2 + 0.29 + 0.07 * Math.sin(r / 420 + i * 2) + 0.025 * Math.sin(r / 130 + i * 5)
/** The crags around Umbra: how high they stand there, which is nothing in the town, on the road, along the rivers and where something is grown. */
function crags(x: number, z: number, off: number, seed: number) {
  const all = ease((off - 330) / 420) * (1 - ease((off - 2900) / 900)) * (z > SHADE.z ? ease((Math.abs(x) - 90) / 240) : 1)
  if (!all) return 0
  const turn = Math.PI * 2 / SHADE.rivers
  const a = Math.atan2(x, z - SHADE.z)
  const by = Math.abs(a - riverAt(Math.round((a - 0.29) / turn), off)) * off
  let free = ease((by - 80) / 260)
  for (const [b, r] of SHADE.farms) free = Math.min(free, ease((Math.hypot(x - Math.sin(b) * r, z - SHADE.z - Math.cos(b) * r) - 170) / 160))
  const edge = Math.max(0, 1 - 2.3 * Math.abs(noise(x / 470, z / 470, seed + 7)))
  return all * free * (46 + 90 * noise(x / 900, z / 900, seed + 8) + 250 * edge ** 1.6 + 60 * Math.max(0, 1 - 3 * Math.abs(noise(x / 120, z / 120, seed + 9))) * edge)
}
/** The Lost and Found, in feet: an island in nothing, with hills of socks and a lake. */
export const HEAPS = { z: -80, edge: 1050, /** The mountains further off: where, how wide, how high, and of what. */ far: [[-420, -300, 120, 62, 0], [390, -420, 140, 84, 1], [-250, 420, 110, 55, 2], [330, 480, 130, 70, 3], [-20, -640, 170, 104, 4], [640, -20, 120, 66, 5], [-740, 60, 150, 92, 1], [-560, 620, 120, 60, 3], [700, 620, 130, 74, 0], [660, -700, 150, 88, 2], [-330, -850, 110, 58, 5], [130, 830, 100, 48, 4]] as const, hills: [[-90, -56, 40, 20], [-146, -98, 48, 28], [-92, -132, 32, 13], [-178, -40, 34, 16], [-44, -154, 22, 8]] as const, lake: { x: 112, z: -34, r: 44 } }
const ease = (v: number) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k) }
/** Worlds with more in them than a town needs: how far around the middle their ground is level, in feet. */
export const WIDE: Partial<Record<BodyId, number>> = { draft: 760, exo: 2600, plaza: 520, twindunes: 700, thursday: 620, candy: 620, /* the fair next to it, and the lot for both */ diner: 460, /* a row that goes on for a mile */ ...(BUILT.fallow ? { [bodyIdOf('fallow')!]: 420 } : {}) }
/** calm: feet around the middle where things stand, and the ground is nearly level. */
export function landOf(on: BodyId, seed: number, calm = 60): Land & { level: (pads: Pad[]) => void } {
  const look = lookOf(on)
  if (calm > 100) calm = Math.max(calm, WIDE[on] ?? 0)
  const both = (x: number, z: number): [number, number] => {
    const far = Math.hypot(x, z)
    const free = Math.min(1, Math.max(0, (far - calm) / 160))
    let high = noise(x / 210, z / 210, seed) * look.hills * 3 + noise(x / 64, z / 64, seed + 1) * look.hills * 0.7 + noise(x / 17, z / 17, seed + 2) * 0.7
    let dark = 0
    if (on === 'sun') {
      const off = Math.hypot(x, z - SHADE.z)
      return [high * free * (1 - ease((off - 3400) / 1400)) + crags(x, z, off, seed) - 60 * ease((off - 4200) / 2500) - 160 * ease((off - 13_000) / 3500), 0]
    }
    if (indoors(on)) return [0, 0]
    // all there is to stand on is built, and there is something under it
    if (on === 'ward' || on === 'capitol' || on === 'bureau' || on === 'sameroom' || on === 'river') return [0, 0]
    if (on === 'eighty') return [far > 0.001 ? -60 : 0, 0]
    if (on === 'below') return [bottom(x, z), 0]
    if (on === 'lost') {
      high = noise(x / 90, z / 90, seed) * 3 * Math.min(1, Math.max(0, (far - 90) / 80))
      high += noise(x / 230, z / 230, seed + 2) * 26 * ease((Math.hypot(x, z - HEAPS.z) - 300) / 200)
      for (const [a, b, r, up] of [...HEAPS.hills, ...HEAPS.far]) high += up * ease(1 - Math.hypot(x - a, z - b) / r)
      high -= 2.4 * ease((HEAPS.lake.r - Math.hypot(x - HEAPS.lake.x, z - HEAPS.lake.z)) / 9)
      const over = Math.hypot(x, z - HEAPS.z) - HEAPS.edge - noise(x / 40, z / 40, seed + 4) * 34
      return [over > 0 ? high - Math.min(2600, over * 2.6) : high, 0]
    }
    for (const [n, size] of [38, 170, 900].entries()) {
      const [h, d] = pits(x, z, size, look.craters, seed + 10 + n * 7)
      high += h
      dark = d || dark
    }
    // mountains keep their distance
    const m = Math.max(0, Math.min(1, (far - 2600) / 7000))
    if (m) high += Math.max(0, noise(x / 5200, z / 5200, seed + 5) + 0.12) * look.mountains * 2 * m + Math.abs(noise(x / 1500, z / 1500, seed + 6)) * look.mountains * 0.3 * m
    // a town has level streets, a landing place only nearly
    return [high * (calm > 100 ? free : 0.12 + free * 0.88), free > 0.4 ? dark : 0]
  }
  const zero = both(0, 0)[0]
  let pads: (Pad & { high: number; slope: number })[] = []
  const height = (x: number, z: number) => {
    const wild = both(x, z)[0] - zero
    // closest to a pad it is that one's height, and in between two it is a bit of both
    let [sum, all, most] = [0, 0, 0]
    for (const p of pads) {
      const off = Math.hypot(x - p.x, z - p.z) - p.r
      if (off <= 0) return p.high
      if (off >= p.slope) continue
      const k = 1 - off / p.slope
      const w = k * k * (3 - 2 * k)
      const pull = w / (1 - w + 1e-6)
      ;[sum, all, most] = [sum + p.high * pull, all + pull, Math.max(most, w)]
    }
    return all ? wild + (sum / all - wild) * most : wild
  }
  return {
    height, dark: (x, z) => both(x, z)[1],
    /** Digs away and fills up, so that what is built stands level. The steeper it was, the longer the slope around it. */
    level(next) {
      pads = next.map((p) => {
        const high = both(p.x, p.z)[0] - zero
        const off = Math.max(...Array.from({ length: 8 }, (_, i) => Math.abs(both(p.x + Math.cos(i * 0.785) * p.r, p.z + Math.sin(i * 0.785) * p.r)[0] - zero - high)))
        return { ...p, high, slope: Math.min(40, 6 + off * 2.5) }
      })
    },
  }
}

const RINGS: [cell: number, drop: number][] = [[3.2, 0], [12.8, 0.35], [64, 3], [320, 14], [1600, 90]]
const HALF = 44
/** How many cells off the middle one may be, before a ring is laid out anew. The smallest waits longest, since it would have to so often. */
const SLACK = RINGS.map((_, r) => (r ? 1.5 : 6))
/** Half the hole in a ring, in cells. The ring inside has to reach over its edge, wherever each of them was laid last. */
export const holeOf = (r: number) => (r ? Math.floor((HALF * RINGS[r - 1][0]) / RINGS[r][0] - (SLACK[r - 1] * RINGS[r - 1][0]) / RINGS[r][0] - SLACK[r] + 1e-6) : 0)
/** Where a ring lies for somebody at a spot: where it lay, or else on the grid close by. */
export function seatOf(r: number, x: number, z: number, old: Point): Point {
  const cell = RINGS[r][0]
  if (Math.max(Math.abs(x - old[0]), Math.abs(z - old[1])) <= SLACK[r] * cell) return old
  const step = cell * (r ? 2 : 4)
  return [Math.round(x / step) * step, Math.round(z / step) * step]
}
export const reachOf = (r: number) => HALF * RINGS[r][0]
export const cellOf = (r: number) => RINGS[r][0]
export const RING_COUNT = RINGS.length
/** What a ring has at a spot, given in its cells, on the very triangle that lies there. */
export function onCoarser<D extends number[]>(u: number, v: number, corner: (a: number, b: number) => D): D {
  // a spot on a line may come out a hair beside it
  const near = (t: number) => (Math.abs(t - Math.round(t)) < 1e-6 ? Math.round(t) : t)
  ;[u, v] = [near(u), near(v)]
  const [a, b] = [Math.floor(u), Math.floor(v)]
  const [s, t] = [u - a, v - b]
  if (!s && !t) return corner(a, b)
  const mix = (o: D, p: D, q: D, k: number, l: number) => o.map((n, i) => n + (p[i] - n) * k + (q[i] - n) * l) as D
  if ((a + b) % 2) return s + t <= 1 ? mix(corner(a, b), corner(a + 1, b), corner(a, b + 1), s, t) : mix(corner(a + 1, b + 1), corner(a, b + 1), corner(a + 1, b), 1 - s, 1 - t)
  return t >= s ? mix(corner(a, b + 1), corner(a, b), corner(a + 1, b + 1), 1 - t, s) : mix(corner(a + 1, b), corner(a, b), corner(a + 1, b + 1), 1 - s, t)
}
/** How far from whoever walks a ring lies all the way on the one around it, as a share of its reach: before its edge, wherever it was laid. */
export const settledAt = (r: number) => (HALF - SLACK[r]) / HALF
/** How much less being high up counts than being far away. */
const HIGH = 0.8
/**
 * A finer ring gives way to the coarser one around it, corner by corner, further out and higher up, or one would see a square of small
 * facets in the middle of large ones. Once all of it has, the two are the same, and only the coarser one is drawn.
 */
function settling(m: T.MeshLambertMaterial, r: number, who: T.Vector2) {
  const uniforms = { who: { value: who }, seat: { value: new T.Vector3() } }
  const end = (reachOf(r) * settledAt(r)).toFixed(1)
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'attribute vec4 coarse;\nuniform vec2 who;\nuniform vec3 seat;\nvoid main() {')
      .replace('#include <color_vertex>', `#include <color_vertex>
        vec2 aside = abs(position.xz - who), within = abs(position.xz - seat.xy);
        float settled = smoothstep(${end} * 0.8, ${end}, max(max(aside.x, aside.y), abs(cameraPosition.y - position.y) * ${HIGH.toFixed(1)}));
        settled = max(settled, smoothstep(0.96, 1.0, max(within.x, within.y) / seat.z));
        vColor.rgb = mix(vColor.rgb, coarse.rgb, settled);`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y = mix(transformed.y, coarse.a, settled);')
  }
  m.customProgramCacheKey = () => `settling ${end}`
  return uniforms.seat.value
}
/** What it is underfoot, where nobody has laid a floor. */
const SOIL: Partial<Record<BodyId, SoilKind | null>> = { sun: 'crust', venus: 'crust', below: 'crust', proximab: 'crust', mars: 'sand', twindunes: 'sand', trappiste: 'turf', thursday: 'turf', plaza: 'turf', exo: 'turf', lost: 'turf', draft: null, candy: 'sand' }
const soilOf = (on: BodyId): SoilKind | null => (on in SOIL ? SOIL[on]! : indoors(on) || !lookOf(on).hills ? null : 'dust')
/** Squares around whoever walks, larger further out. */
export function buildSurface(on: BodyId, land: Land, seed: number, swept: (x: number, z: number) => boolean = () => false, /** Stones that were cut away. */ gone: Set<string> = new Set()) {
  const look = lookOf(on)
  const root = new T.Group()
  const colors = [look.ground, look.low, look.light].map((c) => new T.Color(c))
  const who = new T.Vector2()
  const n = HALF * 2 + 1
  const rings = RINGS.map(([cell], r) => {
    const g = new T.BufferGeometry()
    const at = new Float32Array(n * n * 3)
    const [index, middle]: number[][] = [[], []]
    const hole = holeOf(r)
    for (let j = -HALF; j < HALF; j++) for (let i = -HALF; i < HALF; i++) {
      const to = i >= -hole && i < hole && j >= -hole && j < hole ? middle : index
      const a = (j + HALF) * n + i + HALF
      if ((i + j) % 2) to.push(a, a + n, a + 1, a + 1, a + n, a + n + 1)
      else to.push(a, a + n, a + n + 1, a, a + n + 1, a + 1)
    }
    // what a finer ring covers comes last, so that it can be left out
    g.setIndex([...index, ...middle])
    g.setAttribute('position', new T.BufferAttribute(at, 3))
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(at.length).map((_, i) => +(i % 3 === 1)), 3))
    g.setAttribute('color', new T.BufferAttribute(new Float32Array(at.length), 3))
    const material = still(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }))
    const seat = r < RINGS.length - 1 ? settling(material, r, who) : null
    const soil_ = soilOf(on)
    if (soil_) soil(material, soil_, on === 'sun' ? [MOAT.out, MOAT.in] : undefined)
    if (seat) g.setAttribute('coarse', new T.BufferAttribute(new Float32Array(n * n * 4), 4))
    const mesh = new T.Mesh(g, material)
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    mesh.onBeforeRender = (_, __, camera) => {
      const y = camera.matrixWorld.elements[13]
      g.setDrawRange(0, covered(r, y) ? 0 : covered(r - 1, y) ? Infinity : index.length)
    }
    root.add(mesh)
    return { g, material, seat, x: NaN, z: NaN, cell, r, top: Infinity }
  })
  /** Whether somebody is so high up that all of a ring lies on the one around it, and that one can do without it. */
  const covered = (r: number, y: number) => r >= 0 && r < RINGS.length - 1 && (y - rings[r].top) * HIGH > reachOf(r) * settledAt(r)
  /** A ring that is being laid out, a few rows at a time: it is only seen once all of it is there. */
  let half: { ring: (typeof rings)[number]; rows: Generator<void, void, void> } | null = null
  function* lay(ring: (typeof rings)[number], x: number, z: number) {
    const [p, c] = [ring.g.getAttribute('position'), ring.g.getAttribute('color')].map((a) => new T.BufferAttribute(new Float32Array(a.array.length), 3))
    const tint = new T.Color()
    let top = -Infinity
    type Dot = [r: number, g: number, b: number, y: number]
    const dot = (u: number, v: number, drop: number): Dot => {
      const d = land.dark(u, v)
      const patch = noise(u / 130, v / 130, seed + 30) + noise(u / 31, v / 31, seed + 31) * 0.5
      tint.copy(colors[0]).lerp(d > 0 || patch < -0.2 ? colors[1] : colors[2], d ? 0.55 : Math.abs(patch) > 0.2 ? 0.35 : 0)
      return [tint.r, tint.g, tint.b, land.height(u, v) - drop]
    }
    const [wide, drop] = RINGS[ring.r + 1] ?? [0, 0]
    const corners = new Map<string, Dot>()
    const corner = (a: number, b: number) => corners.get(`${a} ${b}`) ?? corners.set(`${a} ${b}`, dot(a * wide, b * wide, drop)).get(`${a} ${b}`)!
    const outer = ring.seat && new T.BufferAttribute(new Float32Array(n * n * 4), 4)
    for (let j = 0, k = 0; j < n; j++, yield) for (let i = 0; i < n; i++, k++) {
      const [u, v] = [x + (i - HALF) * ring.cell, z + (j - HALF) * ring.cell]
      const own = dot(u, v, RINGS[ring.r][1])
      p.setXYZ(k, u, own[3], v)
      c.setXYZ(k, own[0], own[1], own[2])
      top = Math.max(top, own[3])
      if (outer) {
        const over = onCoarser(u / wide, v / wide, corner)
        outer.setXYZW(k, ...over)
        top = Math.max(top, over[3])
      }
    }
    Object.assign(ring, { x, z, top })
    ring.seat?.set(x, z, reachOf(ring.r))
    for (const [name, a] of [['position', p], ['color', c], ...(outer ? [['coarse', outer] as const] : [])] as const) { const to = ring.g.getAttribute(name) as T.BufferAttribute; to.array.set(a.array); to.needsUpdate = true }
  }
  // stones, a new handful for every square of the ground
  const ROCKS = 420
  const stone = new T.IcosahedronGeometry(1, 0)
  const stoneMaterial = still(new T.MeshLambertMaterial({ color: look.rocks, flatShading: true }))
  const rocks = new T.InstancedMesh(stone, stoneMaterial, ROCKS)
  rocks.castShadow = rocks.receiveShadow = true
  rocks.frustumCulled = false
  root.add(rocks)
  let strewn = ''
  let lying: { id: string; x: number; y: number; z: number; r: number; roll: number }[] = []
  function strew(x: number, z: number) {
    const S = 26
    const [i0, j0] = [Math.round(x / S), Math.round(z / S)]
    if (strewn === `${i0} ${j0}`) return
    strewn = `${i0} ${j0}`
    let k = 0
    lying = []
    const m = new T.Matrix4()
    const q = new T.Quaternion()
    for (let i = i0 - 10; i <= i0 + 10; i++) for (let j = j0 - 10; j <= j0 + 10; j++) {
      if (k >= ROCKS || hash(i, j, seed + 40) > 0.8) continue
      const [u, v] = [(i + hash(i, j, seed + 41)) * S, (j + hash(i, j, seed + 42)) * S]
      if (Math.hypot(u, v) < 26 || swept(u, v) || gone.has(`r ${i} ${j}`)) continue
      const r = 0.18 + hash(i, j, seed + 43) ** 5 * 3.4
      q.setFromEuler(new T.Euler(hash(i, j, 1) * 6, hash(i, j, 2) * 6, 0))
      const y = land.height(u, v) + r * 0.25
      if (r > 0.3) lying.push({ id: `r ${i} ${j}`, x: u, y, z: v, r, roll: hash(i, j, seed + 44) })
      rocks.setMatrixAt(k++, m.compose(new T.Vector3(u, y, v), q, new T.Vector3(r * 1.3, r * 0.8, r)))
    }
    rocks.count = k
    rocks.instanceMatrix.needsUpdate = true
  }
  return {
    root,
    /** Lays the ground out around a spot: one ring at a time unless all of it is needed now. ms: how long that may take in one picture, for whoever only looks. True once all of it lies there. */
    at(x: number, z: number, all = false, ms = Infinity): boolean {
      who.set(x, z)
      if (half) {
        const from = performance.now()
        while (!half.rows.next().done) if (!all && performance.now() - from > ms) return false
        half = null
        if (!all) return strew(x, z), false
      }
      // the one that is furthest behind goes first
      const late = (r: (typeof rings)[number]) => (Number.isNaN(r.x) ? Infinity : Math.max(Math.abs(r.x - x), Math.abs(r.z - z)) / r.cell)
      for (const ring of [...rings].sort((a, b) => late(b) - late(a))) {
        const old: Point = Number.isNaN(ring.x) ? [Infinity, Infinity] : [ring.x, ring.z]
        const now = seatOf(ring.r, x, z, old)
        if (now === old) continue
        const rows = lay(ring, ...now)
        if (!all && ms < Infinity) { half = { ring, rows }; return false }
        for (const _ of rows);
        if (!all) return strew(x, z), false
      }
      strew(x, z)
      return true
    },
    /** The stones that lie about, large enough to be worth it. */
    stones: () => lying,
    color: look.rocks,
    /** Lays it out anew, since somebody has dug in it. */
    again: () => { half = null; rings.forEach((r) => void (r.x = r.z = NaN)) },
    /** Looks again at where there may be stones. */
    sweep: () => void (strewn = ''),
    dispose() {
      rings.forEach(({ g }) => g.dispose())
      for (const m of [...rings.map((r) => r.material), stone, stoneMaterial, rocks]) m.dispose()
    },
  }
}

// ---------- what was left there ----------
const paint = (c: string) => new T.Color(c)
/** A solid drawn by hand, with materials that know nothing of the hills at home. */
export function thing(draw: (s: Solid) => void) {
  const s = new Solid()
  draw(s)
  const faces = still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  const lines = still(pen(0.8))
  return new T.Group().add(...meshOf(s.arrays(), faces, lines))
}
export const scrap = (o: T.Object3D) => {
  o.removeFromParent()
  o.traverse((c) => {
    if (c instanceof T.Mesh || c instanceof T.LineSegments || c instanceof T.Points) {
      c.geometry.dispose()
      for (const m of [c.material].flat() as T.Material[]) m.dispose()
    }
  })
}
export const bar = (s: Solid, a: Corner, b: Corner, thick: number, color: T.Color) => {
  const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const g = new T.CylinderGeometry(thick / 2, thick / 2, d.length(), 6).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
  s.add(g, color, 80)
}
export const ring = (n: number, r: number, from = 0.5): Point[] => Array.from({ length: n }, (_, i) => [Math.cos(((i + from) / n) * Math.PI * 2) * r, Math.sin(((i + from) / n) * Math.PI * 2) * r])
/** The lander: gold foil on legs, and the gray cabin that took its crew back up. */
export const lander = () => thing((s) => {
  const [gold, foil, gray, dark, white, black] = ['#f0b52c', '#d48f1f', '#c9ced2', '#7f8790', '#f4f4ef', '#23202b'].map(paint)
  s.prism(ring(8, 7.2), 4.2, 9.4, gold, foil)
  s.prism(ring(8, 7.35), 6.4, 6.9, black)
  for (let i = 0; i < 4; i++) {
    const at = (u: number, y: number): Corner => { const [x, z] = turned(0, 0, i * 90, [0, u]); return [x, y, z] }
    const [foot, top] = [at(15.4, 0.6), at(7, 9)]
    bar(s, top, foot, 0.7, gold)
    for (const k of [-1, 1]) { const [x, z] = turned(0, 0, i * 90, [k * 3.4, 6.6]); bar(s, [x, 4.6, z], at(12.2, 4), 0.4, foil) }
    s.add(new T.CylinderGeometry(1.6, 1.3, 0.5, 12).translate(foot[0], 0.35, foot[2]), gold, 40)
  }
  s.add(new T.CylinderGeometry(1, 2.5, 3, 12, 1, true).translate(0, 2.8, 0), dark, 40)
  // the ladder, on the leg to the front
  for (const x of [-0.8, 0.8]) bar(s, [x, 9.2, 7.9], [x, 1.9, 13.9], 0.16, white)
  for (let i = 0; i < 9; i++) bar(s, [-0.8, 2.4 + i * 0.76, 13.5 - i * 0.63], [0.8, 2.4 + i * 0.76, 13.5 - i * 0.63], 0.13, white)
  s.prism([[-1.9, 6], [1.9, 6], [1.9, 9], [-1.9, 9]], 9.4, 9.7, gray)
  // the cabin
  s.prism([[-3.4, -5], [3.4, -5], [5.4, -1.5], [5.4, 2], [3, 5.4], [-3, 5.4], [-5.4, 2], [-5.4, -1.5]], 9.9, 17, gray)
  s.prism([[-2.4, -4], [2.4, -4], [3.6, 2], [-3.6, 2]], 17, 19.6, white, gray)
  s.prism(rect(-1.5, 5.4, 3, 0.25), 10.2, 13.2, dark)
  for (const k of [-1, 1]) {
    s.triangles([[k * 1.1, 15.8, 5.55], [k * 2.8, 15.8, 5.55], [k * 2.4, 14, 5.55]], black)
    s.line([k * 1.1, 15.8, 5.6], [k * 2.8, 15.8, 5.6], [k * 2.4, 14, 5.6], [k * 1.1, 15.8, 5.6])
    s.add(new T.SphereGeometry(2, 10, 7).translate(k * 5.6, 12.4, -1.4), foil, 60)
    for (const z of [-4.6, 3.6]) { bar(s, [k * 4.4, 14, z * 0.8], [k * 6.6, 14, z], 0.3, gray); for (const y of [-1, 1]) s.add(new T.ConeGeometry(0.5, 1, 8).rotateZ(y > 0 ? Math.PI : 0).translate(k * 6.6, 14 + y * 0.9, z), dark, 40) }
  }
  bar(s, [0, 19.6, -2], [0, 23.4, -2], 0.2, white)
  s.add(new T.SphereGeometry(1.5, 12, 6, 0, Math.PI * 2, 0, 1.1).rotateX(-0.9).translate(2, 20.6, 2), white, 60)
})
export const flag = () => thing((s) => {
  const [pole, red, white, blue] = ['#e9e9e2', '#d5402f', '#fbf8ee', '#33489c'].map(paint)
  bar(s, [0, -1, 0], [0, 7.6, 0], 0.14, pole)
  bar(s, [0, 7.5, 0], [4.9, 7.5, 0], 0.1, pole)
  // held out by a rod, and still creased from the trip
  const wave = (u: number) => Math.sin(u * 2.6) * 0.16
  for (let i = 0; i < 13; i++) for (let j = 0; j < 10; j++) {
    const [u0, u1] = [j * 0.48, (j + 1) * 0.48]
    const [y0, y1] = [7.4 - i * 0.2, 7.4 - (i + 1) * 0.2]
    const c = i < 7 && j < 4 ? blue : i % 2 ? white : red
    s.triangles([[u0, y0, wave(u0)], [u1, y0, wave(u1)], [u1, y1, wave(u1)], [u0, y0, wave(u0)], [u1, y1, wave(u1)], [u0, y1, wave(u0)]], c)
  }
  for (let i = 0; i < 9; i++) { const [u, y] = [0.3 + (i % 3) * 0.6, 7.1 - Math.floor(i / 3) * 0.42]; for (const z of [-0.03, 0.03]) s.triangles([[u, y, wave(u) + z], [u + 0.2, y, wave(u + 0.2) + z], [u + 0.1, y + 0.2, wave(u + 0.1) + z]], white) }
  s.line([0, 7.4, 0], [0, 4.8, 0])
})
export const experiments = () => thing((s) => {
  const [gold, white, dark, glass] = ['#e8b23a', '#f3f1e8', '#4a4d5b', '#6fb3cf'].map(paint)
  // a tray of mirrors: a laser from the earth still finds it
  s.prism(rect(-1.1, -1.1, 2.2, 2.2), 0.4, 0.75, white)
  for (let i = 0; i < 25; i++) s.prism(rect(-0.95 + (i % 5) * 0.4, -0.95 + Math.floor(i / 5) * 0.4, 0.28, 0.28), 0.75, 0.86, glass)
  s.prism(ring(8, 0.8).map(([x, z]): Point => [x + 7, z + 2]), 0, 1.3, gold)
  for (const k of [-1, 1]) s.prism(rect(7 + k * 2.6 - 1.5, 1, 3, 2), 1.3, 1.45, dark)
  // the camera that showed it to everyone
  for (let i = 0; i < 3; i++) { const [x, z] = turned(-9, 12, i * 120, [0, 1.6]); bar(s, [x, -0.3, z], [-9, 4, 12], 0.12, white) }
  s.prism(rect(-9.5, 11.3, 1, 1.6), 4, 5, white)
})
/** The car: two seats, four wire wheels, and an umbrella of an antenna. */
export const rover = () => thing((s) => {
  const [frame, seat, dark, gold, orange] = ['#d8dadb', '#f2efe4', '#3f4250', '#e8b23a', '#e87a32'].map(paint)
  s.prism(rect(-2, -4.6, 4, 9.2), 1.5, 1.8, frame)
  for (const x of [-1, 1]) {
    s.prism(rect(x * 1 - 0.8, -0.2, 1.6, 1.6), 2.4, 2.65, seat)
    s.prism(rect(x * 1 - 0.8, 1.3, 1.6, 0.2), 2.6, 4.4, seat)
    for (const z of [-3.6, 3.6]) {
      s.add(new T.CylinderGeometry(1.35, 1.35, 0.8, 16).rotateZ(Math.PI / 2).translate(x * 3, 1.35, z), dark, 40)
      s.add(new T.CylinderGeometry(0.7, 0.7, 0.86, 10).rotateZ(Math.PI / 2).translate(x * 3, 1.35, z), frame, 40)
      s.prism(rect(x * 3 - 0.6, z - 1.7, 1.2, 3.4), 2.9, 3, orange)
    }
  }
  s.prism(rect(-0.4, -2.2, 0.8, 0.5), 1.8, 3.4, frame)
  s.prism(rect(-1.9, 2.4, 3.8, 1.9), 1.8, 3.3, gold)
  s.prism(rect(-1.6, -4.4, 3.2, 1.2), 1.8, 2.7, gold)
  bar(s, [1.5, 2.7, -4], [1.5, 6.4, -4], 0.14, frame)
  s.add(new T.ConeGeometry(1.7, 0.8, 12, 1, true).rotateX(Math.PI - 0.5).translate(1.5, 6.8, -4), gold, 60)
  bar(s, [-1.4, 2.7, -4.2], [-1.4, 4.4, -4.2], 0.12, frame)
  s.prism(rect(-1.8, -4.7, 0.8, 0.9), 4.4, 5, dark)
})
/** Prints in the dust, the oldest of which give way. Nothing blows them away here. */
export function buildPrints(land: Land, color: string, most = 900) {
  const g = new T.ShapeGeometry(new T.Shape(Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return new T.Vector2(Math.cos(a) * (0.2 + 0.03 * Math.sin(a)), Math.sin(a) * 0.52) }))).rotateX(-Math.PI / 2)
  const m = still(new T.MeshBasicMaterial({ color, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, depthWrite: false }))
  const mesh = new T.InstancedMesh(g, m, most)
  mesh.count = 0
  mesh.frustumCulled = false
  let n = 0
  const one = (x: number, z: number, yaw: number, scale = 1) => {
    const e = 0.5
    const up = new T.Vector3(land.height(x - e, z) - land.height(x + e, z), 2 * e, land.height(x, z - e) - land.height(x, z + e)).normalize()
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), up).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw))
    mesh.setMatrixAt(n % most, new T.Matrix4().compose(new T.Vector3(x, land.height(x, z) + 0.05, z), q, new T.Vector3(scale, 1, scale)))
    mesh.count = Math.min(most, ++n)
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, one, dispose: () => { g.dispose(); m.dispose(); mesh.dispose() } }
}
/** Where a site's things stand, in feet from where one lands. */
/** relics: how those that have no other maker look, and where they stand. */
export function furnishSite(site: Site, land: Land, root: T.Group, relics: Partial<Record<string, { draw: () => T.Group; x: number; z: number; turn: number; r: number }[]>> = {}) {
  const roll = dice(site.id.length * 7 + Math.round(site.lon * 10 + 4000))
  const made: { o: T.Group; kind: string; x: number; z: number; r: number }[] = []
  const put = (kind: string, o: T.Group, x: number, z: number, turn: number, r: number) => {
    o.position.set(x, land.height(x, z), z)
    o.rotation.y = turn
    o.traverse((c) => { if (c instanceof T.Mesh) c.castShadow = c.receiveShadow = true })
    root.add(o)
    made.push({ o, kind, x, z, r })
  }
  const left = site.left ?? []
  if (left.includes('lander')) put('lander', lander(), 0, -40, 0.2, 8), put('experiments', experiments(), 34, -62, 0.7, 0)
  if (left.includes('flag')) put('flag', flag(), -19, -26, -0.35, 0)
  if (left.includes('rover')) put('rover', rover(), 24, -20, 0.8, 0)
  for (const what of left) for (const { draw, x, z, turn, r } of relics[what] ?? []) put(what, draw(), x, z, turn, r)
  return { made, roll }
}
