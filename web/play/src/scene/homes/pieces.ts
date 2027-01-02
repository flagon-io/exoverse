/**
 * What the map has besides houses and streets: walls, fences, hedges and gates, the ground of parks, fields and squares, rails, benches and
 * fountains, and great buildings that it draws part by part.
 */
import * as T from 'three'
import { edge } from '@/rules/home/plots'
import type { Doorway, Panel, Standing } from '@/rules/earth/barriers'
import { along, inside, rect, turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { around, pieces } from '@/rules/base/spots'
import { type Area, area as square, type Building, middle, type Part, type Rail, type Road, type MapTile } from '@/rules/earth/tile'
import { tops } from '@/rules/earth/tops'
import type { Barrier, Cover, Matter, Thing } from '@/rules/earth/what'
import type { Bare } from '@/rules/play/walk'
import { made } from '@/engine/paint/finishes'
import { bush } from './foliage'
import { type Corner, LAMP_PAINT, latePaint, mix, Solid, type Theme, WORLD } from '@/engine/paint/solid'
import { onPaper } from '@/rules/earth/styles'
import { BLANK, cladding, type Paints, skin } from '@/engine/paint/tints'

// ---------- the ground ----------

/** What each looks like, and when it is painted: all of it before the streets. */
export const COVERED: Record<Exclude<Cover, 'lawn'>, [color: string, order: number]> = {
  meadow: ['#93bd52', -28.1], field: ['#c3b463', -27.95], orchard: ['#86b24c', -27.94], vineyard: ['#b3aa62', -27.93], scrub: ['#86a350', -27.92], wood: ['#5f8f3f', -27.9],
  graves: ['#86b35a', -27.85], rock: ['#a9a39a', -27.8], marsh: ['#7da377', -27.75], gravel: ['#bdb5a5', -26.5], ballast: ['#8d8791', -26.45], plaza: ['#cdc4b4', -25.6], track: ['#c0684f', -25.5], pier: ['#a88762', -25.4],
}
/** How much snow stays on it. */
export const SNOWED: Record<Exclude<Cover, 'lawn'>, number> = { meadow: 1.02, field: 1, orchard: 1, vineyard: 1, scrub: 1, wood: 0.95, graves: 1, rock: 0.8, marsh: 0.9, gravel: 0.85, ballast: 0.8, plaza: 0.75, track: 0.8, pier: 0.75 }
export const covers = () => Object.fromEntries(Object.keys(COVERED).map((k) => [k, []])) as unknown as Record<Exclude<Cover, 'lawn'>, number[]>
/** Where trees grow, and paths are of gravel. */
export const GREEN = new Set<Area['kind']>(['lawn', 'meadow', 'wood', 'scrub', 'orchard', 'graves'])
/** Where nothing grows and nothing is put. */
export const WET = new Set<Area['kind']>(['water', 'pool', 'court', 'sand', 'track', 'pier'])

const quad = (out: number[], q: Point[]) => { for (const i of [0, 1, 2, 0, 2, 3]) out.push(q[i][0], 0, q[i][1]) }
/** Goes along a line, and stops every so many feet. */
function every(line: Point[], step: number, stop: (at: Point, way: Point) => void) {
  let left = step / 2
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (long < 0.01) continue
    const way: Point = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
    for (; left < long; left += step) stop([a[0] + way[0] * left, a[1] + way[1] * left], way)
    left -= long
  }
}
/** The edges of steps. */
export function treads(out: number[], line: Point[], half: number) {
  every(line, 1.4, ([x, z], [u, v]) => quad(out, along([x - v * half, z + u * half], [x + v * half, z - u * half], 0.12)))
}
export function rails(flat: { ballast: number[]; tie: number[]; steel: number[] }, all: Rail[]) {
  const long = all.reduce((n, { line }) => n + line.slice(1).reduce((m, b, i) => m + Math.hypot(b[0] - line[i][0], b[1] - line[i][1]), 0), 0)
  for (const { line, kind } of all) {
    const beside = (by: number) => line.map((p, i): Point => {
      const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      return [p[0] - ((b[1] - a[1]) / l) * by, p[1] + ((b[0] - a[0]) / l) * by]
    })
    const strip = (out: number[], q: Point[], half: number) => q.slice(1).forEach((b, i) => quad(out, along(q[i], b, half)))
    if (kind === 'rail') {
      strip(flat.ballast, line, 5.5)
      // a yard full of them has more ties than anybody counts
      every(line, long > 15000 ? 8 : 4, ([x, z], [u, v]) => quad(flat.tie, along([x - v * 4.2, z + u * 4.2], [x + v * 4.2, z - u * 4.2], 0.7)))
    }
    for (const by of [-2.35, 2.35]) strip(flat.steel, beside(by), 0.2)
  }
}

/** Spots on a grid that is a little uneven, inside of some areas. */
function spread(areas: Area[], kind: Cover, step: number, most: number): Point[] {
  const out: Point[] = []
  for (const { outline } of areas.filter((a) => a.kind === kind)) {
    const [xs, zs] = [outline.map((p) => p[0]), outline.map((p) => p[1])]
    for (let i = Math.ceil(Math.min(...xs) / step); i * step < Math.max(...xs); i++) for (let j = Math.ceil(Math.min(...zs) / step); j * step < Math.max(...zs); j++) {
      const roll = Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1
      const at: Point = kind === 'wood' ? [(i + (roll - 0.5) * 0.8) * step, (j + (((roll * 10) % 1) - 0.5) * 0.8) * step] : [i * step, j * step]
      if (inside(outline, ...at)) out.push(at)
    }
  }
  // fewer everywhere, rather than none at one end
  const keep = most / out.length
  return keep >= 1 ? out : out.filter((_, i) => Math.floor((i + 1) * keep) > Math.floor(i * keep))
}
/** Trees for the woods and orchards of the map, where nobody has counted the real ones. */
export function woods(areas: Area[], ways: Road[], buildings: Building[], free: (x: number, z: number) => boolean): [number, number, number, number][] {
  const roads = around(pieces(ways), (p) => p.line, (p) => p.road.width / 2 + 6)
  const houses = around(buildings, (b) => b.outline, 6)
  const ok = ([x, z]: Point) => free(x, z) && !houses(x, z).some((b) => inside(b.outline, x, z) || edge(b.outline, x, z) < 6) && !roads(x, z).some(({ road, line }) => edge(line, x, z) < road.width / 2 + 5)
  return [...spread(areas, 'wood', 24, 220).filter(ok).map(([x, z]): [number, number, number, number] => [x, z, 7 + ((Math.abs(x * 7 + z * 3) | 0) % 4), 26 + ((Math.abs(x * 3 + z * 11) | 0) % 16)]), ...spread(areas, 'orchard', 18, 90).filter(ok).map(([x, z]): [number, number, number, number] => [x, z, 5, 12])]
}

// ---------- walls and fences ----------

const OF: Record<Matter, T.Color> = {
  stone: made('rubble', '#b3a994', { wear: 1 }), brick: made('brick', '#b06a50', { wear: 1 }), concrete: made('concrete', '#bcb9b2'), wood: made('planks', '#b98a5e', { wear: 2 }), metal: new T.Color('#8f999c'),
  chain: new T.Color('#9aa3a8'), iron: new T.Color('#3b4146'), ruin: made('rubble', '#b8a68a', { wear: 3, moss: true }), leaf: new T.Color('#5f9440'),
}
const CUT = made('ashlar', '#c9bda4', { wear: 1 })
const DEEP = 2.5 // feet a wall goes on under the ground, where it slopes
const at = (a: Point, b: Point, k: number): Point => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
/** A ruin isn't as high everywhere. */
const broken = ([x, z]: Point) => 0.45 + 0.55 * (Math.abs(Math.sin(Math.round(x) * 12.9898 + Math.round(z) * 78.233) * 43758.5453) % 1)

function panel(s: Solid, { a, b, of, ends }: Panel, ink: T.Color) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  const color = OF[of.of]
  if (of.kind === 'fence' || of.kind === 'rail') {
    if (of.of === 'stone' || of.of === 'brick' || of.of === 'concrete') return massive(s, a, b, of, color, ink, ends)
    const post = of.of === 'wood' ? 0.2 : 0.11
    s.prism(rect(a[0] - post, a[1] - post, post * 2, post * 2), -1, of.high + 0.1, color)
    if (ends?.[1]) s.prism(rect(b[0] - post, b[1] - post, post * 2, post * 2), -1, of.high + 0.1, color)
    if (of.kind === 'rail') return s.side(a, b, [of.high - 0.9, of.high - 0.9], [of.high - 0.1, of.high - 0.1], color)
    if (of.of === 'wood') return s.side(a, b, [0.1, 0.1], [of.high - 0.2, of.high - 0.2], color)
    for (const y of of.of === 'chain' ? [0.2, of.high / 2, of.high] : [0.5, of.high - 0.3]) s.side(a, b, [y - 0.08, y - 0.08], [y, y], color, false)
    const n = Math.max(1, Math.round(long / (of.of === 'chain' ? 1.1 : 0.9)))
    for (let k = 1; k < n; k++) { const [p, q] = [at(a, b, k / n), at(a, b, of.of === 'chain' ? (k + 0.5) / n : k / n)]; s.line([p[0], 0.2, p[1]], [q[0], of.high, q[1]]) }
    return
  }
  massive(s, a, b, of, color, ink, ends)
}
/** A wall one could sit on, or a hedge. */
function massive(s: Solid, a: Point, b: Point, of: Barrier, color: T.Color, ink: T.Color, ends?: [boolean, boolean]) {
  const [p, q, r, t] = along(a, b, of.wide / 2)
  const leaf = of.of === 'leaf'
  const [low, high] = of.of === 'ruin' ? [of.high * broken(a), of.high * broken(b)] : [of.high, of.high]
  for (const [u, v, k, l] of [[p, q, low, high], [r, t, high, low]] as [Point, Point, number, number][]) {
    s.side(u, v, [-DEEP, -DEEP], [k, l], color, false)
    s.line([u[0], k, u[1]], [v[0], l, v[1]])
  }
  if (ends?.[0]) s.side(t, p, [-DEEP, -DEEP], [low, low], color)
  if (ends?.[1]) s.side(q, r, [-DEEP, -DEEP], [high, high], color)
  const top = leaf ? mix(color, new T.Color('#ffffff'), 0.12) : of.of === 'ruin' ? color : mix(color, ink, 0.08)
  const c = (o: Point, y: number): Corner => [o[0], y, o[1]]
  s.triangles([c(p, low), c(r, high), c(q, high), c(p, low), c(t, low), c(r, high)], top)
  if (of.kind === 'city_wall' && of.of !== 'ruin') battlements(s, a, b, of.wide / 2, of.high)
}
function battlements(s: Solid, a: Point, b: Point, half: number, high: number) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  const [u, v] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
  for (let k = 1.5; k + 1.5 < long; k += 5) for (const side of [-1, 1]) {
    const [x, z] = [a[0] + u * k - v * (half - 0.6) * side, a[1] + v * k + u * (half - 0.6) * side]
    s.prism(along([x, z], [x + u * 2.6, z + v * 2.6], 0.6), high, high + 2.4, CUT)
  }
}
/** Two posts, and what closes the way between them standing open. */
function doorway(s: Solid, { at: [x, z], turn, wide, of }: Doorway) {
  const heavy = of.of === 'stone' || of.of === 'brick' || of.of === 'concrete' || of.of === 'ruin'
  const [half, high] = [heavy ? 0.8 : 0.25, Math.min(8, of.high) + 0.5]
  for (const k of [-1, 1]) {
    s.prism(rect(-half, -half, half * 2, half * 2).map((p) => turned(...turned(x, z, turn, [k * (wide / 2 + half), 0]), turn, p)), -DEEP, high, OF[of.of])
    if (wide < 6 && k > 0) continue
    const long = wide < 6 ? wide - 0.4 : wide / 2 - 0.3
    const hinge = turned(x, z, turn, [k * (wide / 2), 0.2])
    const tip = turned(...hinge, turn - k * 82, [-k * long, 0])
    const leaf = of.of === 'wood' ? OF.wood : OF.iron
    for (const y of [0.6, high - 1]) s.side(hinge, tip, [y, y], [y + 0.25, y + 0.25], leaf)
    for (let i = 0; i <= 5; i++) { const p = at(hinge, tip, i / 5); s.line([p[0], 0.6, p[1]], [p[0], high - 0.75, p[1]]) }
  }
}
export function drawPieces(block: (x: number, z: number) => Solid, { panels, slabs, doorways }: Standing, things: Thing[], theme: Theme) {
  const ink = new T.Color(WORLD[theme].ink)
  for (const p of panels) panel(block(...p.a), p, ink)
  for (const { outline, faces, of } of slabs) {
    const s = block(...middle(outline))
    const color = OF[of.of]
    outline.forEach((a, i) => {
      if (!faces[i]) return
      const b = outline[(i + 1) % outline.length]
      s.side(a, b, [-DEEP, -DEEP], [of.high, of.high], color, false)
      s.line([a[0], of.high, a[1]], [b[0], of.high, b[1]])
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (of.kind === 'city_wall' && of.of !== 'ruin' && l > 4) {
        // inwards from its edge
        const m = middle(outline)
        const way = Math.sign((b[0] - a[0]) * (m[1] - a[1]) - (b[1] - a[1]) * (m[0] - a[0])) || 1
        const [u, v] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
        for (let k = 1; k + 2.6 < l; k += 5) { const [x, z] = [a[0] + u * k - v * 0.6 * way, a[1] + v * k + u * 0.6 * way]; s.prism(along([x, z], [x + u * 2.6, z + v * 2.6], 0.6), of.high, of.high + 2.4, CUT) }
      }
    })
    s.flat(outline, () => of.high, of.of === 'leaf' ? mix(color, new T.Color('#ffffff'), 0.12) : mix(color, ink, 0.08))
  }
  for (const d of doorways) { const s = block(...d.at); s.stand(d.at); doorway(s, d); s.stand(null) }
  for (const t of things) { const s = block(...t.at); s.stand(t.at); thing(s, t); s.stand(null) }
}
const round = ([x, z]: Point, r: number, n = 12) => Array.from({ length: n }, (_, i): Point => [x + Math.cos((i / n) * Math.PI * 2) * r, z + Math.sin((i / n) * Math.PI * 2) * r])
const STONE = made('ashlar', '#cfc4ad')
const BRONZE = new T.Color('#6f8f7c')
function thing(s: Solid, { kind, at: p }: Thing) {
  const [x, z] = p
  if (kind === 'bench') {
    const turn = (Math.abs(Math.round(x * 3 + z * 5)) % 4) * 90
    // ink around the top of it only: on boards this thin it would be all there is
    const box = (u: number, v: number, w: number, d: number, low: number, high: number, color: T.Color, drawn = true) => {
      const q = rect(u, v, w, d).map((c) => turned(x, z, turn, c))
      s.prism(q, low, high, color, color, false)
      if (drawn) s.line(...[...q, q[0]].map(([a, b]): [number, number, number] => [a, high, b]))
    }
    s.near(() => {
      box(-2.7, -0.75, 5.4, 1.5, 1.35, 1.55, OF.wood)
      box(-2.7, 0.65, 5.4, 0.15, 1.9, 2.8, OF.wood)
      for (const u of [-2.3, 2.1]) box(u, -0.7, 0.2, 1.4, -0.5, 1.35, OF.iron, false)
    })
    // from further off its ink would run together into a black blot
    s.far(() => { box(-2.7, -0.75, 5.4, 1.5, 0.9, 1.55, OF.wood); box(-2.7, 0.65, 5.4, 0.15, 1.55, 2.8, OF.wood) })
  } else if (kind === 'fountain') {
    s.prism(round(p, 6.5, 16), -1, 1.7, STONE)
    s.flat(round(p, 5.7, 16), () => 1.74, new T.Color('#5bb9d8'))
    s.prism(round(p, 0.8, 8), 1.7, 5, STONE)
    s.prism(round(p, 2.3, 12), 5, 5.5, STONE)
  } else if (kind === 'statue') {
    s.prism(rect(x - 2, z - 2, 4, 4), -1, 1, STONE)
    s.prism(rect(x - 1.4, z - 1.4, 2.8, 2.8), 1, 6, STONE)
    // somebody in a long coat
    s.prism(round(p, 0.8, 8), 6, 10.2, BRONZE)
    s.prism(round(p, 1.05, 8), 8.6, 10.4, BRONZE)
    s.prism(round(p, 0.5, 8), 10.4, 11.7, BRONZE)
  } else {
    s.prism(round(p, 0.25, 6), -1, 13, OF.iron)
    s.prism(rect(x - 0.45, z - 0.45, 0.9, 0.9), 12.8, 13, OF.iron)
    s.prism(rect(x - 0.5, z - 0.5, 1, 1), 13, 14.3, LAMP_PAINT, LAMP_PAINT)
    s.prism(rect(x - 0.65, z - 0.65, 1.3, 1.3), 14.3, 14.6, OF.iron)
  }
}
/** What one can't walk through of all that. */
export function piecesSolids({ panels, slabs, doorways }: Standing, things: Thing[]): Bare[] {
  return [
    ...panels.map(({ a, b, of }) => ({ kind: 'wall', outline: along(a, b, Math.max(0.15, of.wide / 2)), low: 0, high: of.high * (of.of === 'ruin' ? Math.min(broken(a), broken(b)) : 1) })),
    ...slabs.map(({ outline, of }) => ({ kind: 'wall', outline, low: 0, high: of.high })),
    ...doorways.flatMap(({ at: [x, z], turn, wide, of }) => [-1, 1].map((k) => { const [u, v] = turned(x, z, turn, [k * (wide / 2 + 0.4), 0]); return { kind: 'post', outline: rect(u - 0.4, v - 0.4, 0.8, 0.8), low: 0, high: Math.min(8, of.high) } })),
    ...things.map(({ kind, at: p }) => ({ kind: 'furniture', outline: kind === 'fountain' ? round(p, 6.5, 10) : kind === 'statue' ? round(p, 2.2, 6) : round(p, kind === 'bench' ? 1.4 : 0.3, 6), low: 0, high: { bench: 1.55, fountain: 1.7, statue: 11, lamp: 14 }[kind] })),
  ]
}

/** What stands in rows: vines, and stones over graves. */
export function drawRows(block: (x: number, z: number) => Solid, map: Pick<MapTile, 'areas' | 'buildings'>, ways: Road[], free: (x: number, z: number) => boolean, _: Theme) {
  if (!map.areas.some((a) => a.kind === 'vineyard' || a.kind === 'graves')) return
  const roads = around(pieces(ways), (p) => p.line, (p) => p.road.width / 2 + 3)
  const houses = around(map.buildings, (b) => b.outline, 3)
  const ok = ([x, z]: Point) => free(x, z) && !houses(x, z).some((b) => inside(b.outline, x, z) || edge(b.outline, x, z) < 3) && !roads(x, z).some(({ road, line }) => edge(line, x, z) < road.width / 2 + 2)
  for (const [x, z] of spread(map.areas, 'vineyard', 9, 420)) if (ok([x, z])) { const s = block(x, z); s.stand([x, z]); s.prism(rect(x - 3.8, z - 0.8, 7.6, 1.6), 0.9, 4.6, OF.leaf); s.stand(null) }
  for (const [x, z] of spread(map.areas, 'graves', 10, 420)) {
    if (!ok([x, z])) continue
    const n = Math.abs(Math.round(x * 7 + z * 13))
    if (n % 5 === 0) continue
    const s = block(x, z)
    s.stand([x, z])
    const high = 1.8 + (n % 4) * 0.4
    s.prism(rect(x - 1, z - 0.25, 2, 0.5), -0.6, high, n % 3 ? STONE : OF.concrete)
    if (n % 11 === 0) bush(s, x + 2.6, z, 0.9, 1.4, OF.leaf, 0)
    s.stand(null)
  }
}

// ---------- buildings part by part ----------

const FLOOR = 12
/** What people build of stone, when nobody says otherwise. */
const GRAND = /^(castle|fort|church|chapel|cathedral|temple|mosque|synagogue|monument|tower|theater|museum|civic|university)$/
/** Draws a building out of its parts. The spot it stands on is set already. Says whether it did. */
export function drawParts(s: Solid, b: Building, paints: Paints): boolean {
  const all = b.parts ?? []
  if (!all.length) return false
  // a few of them carry the floors, and hundreds are ornaments
  const plain = all.length > 60
  const high = tops(all.map((p) => ({ ...p, pointed: pointed(p) })))
  all.forEach((p, i) => part(s, p.high === high[i] ? p : { ...p, high: high[i] }, b, paints, plain))
  return true
}
const pointed = (p: Part) => !!p.roof && p.roof !== 'flat' && !p.holes?.length
const COVER: Partial<Record<NonNullable<Building['wall']>, (c: string) => T.Color>> = {
  brick: (c) => made('brick', c, { wear: 1 }), stone: (c) => made('ashlar', c, { wear: 1 }), wood: (c) => made('planks', c, { wear: 1 }), concrete: (c) => made('concrete', c), plaster: (c) => made('plaster', c), glass: (c) => new T.Color(c), metal: (c) => made('plates', c),
}
const USUAL = { brick: '#b0674d', stone: '#d2c6ae', wood: '#a87f57', concrete: '#bdbab3', plaster: '#e4d5b8', glass: '#86b3c4', metal: '#a3adb1' }
function part(s: Solid, p: Part, b: Building, paints: Paints, plain: boolean) {
  const q = square(p.outline) < 0 ? [...p.outline].reverse() : p.outline
  const of = p.wall ?? b.wall
  const paint = p.paint ?? b.paint ?? (of ? USUAL[of] : onPaper(b) ? BLANK.wall : paints.wall)
  // what the map says nothing of is as blank as every other house that nobody has made
  const blank = !of && !p.paint && !b.paint && onPaper(b)
  const wall = blank ? new T.Color(BLANK.wall) : of ? COVER[of]!(paint) : !p.paint && !b.paint && GRAND.test(b.is ?? '') ? CUT : p.paint || b.paint ? cladding(paint) : skin(b.look ?? '', paints).wall
  // on a wall that is dark itself they catch the sky, or a tower would be one blank slab
  const { l: bright } = new T.Color(paint).getHSL({ h: 0, s: 0, l: 0 }, T.SRGBColorSpace)
  const panes = mix(new T.Color(paint), new T.Color(bright < 0.42 ? '#8fb6cf' : '#33506a'), of === 'glass' ? 0.35 : bright < 0.42 ? 0.4 : 0.6)
  const top = new T.Color(p.cover ?? b.cover ?? (onPaper(b) ? BLANK.roof : paints.roof))
  const from = p.from ?? 0
  const [xs, zs] = [q.map((c) => c[0]), q.map((c) => c[1])]
  const across = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs))
  const peaked = pointed(p)
  const rise = !peaked ? 0 : Math.min((p.high - from) * 0.8, p.roof === 'dome' || p.roof === 'onion' ? across / 2 : p.roof === 'pyramidal' ? across : Math.min(across * 0.4, (p.high - from) * 0.4, 32))
  const eave = p.high - rise
  const low = from || -48
  for (const ring of [q, ...(p.holes ?? [])]) ring.forEach((a, i) => {
    const c = ring[(i + 1) % ring.length]
    s.side(a, c, [low, low], [eave, eave], wall, false)
    s.line([a[0], eave, a[1]], [c[0], eave, c[1]])
    const long = Math.hypot(c[0] - a[0], c[1] - a[1])
    if (q.length < 13) s.line([a[0], Math.max(0, from), a[1]], [a[0], eave, a[1]])
    if (!plain && long > 9 && eave - from > 9) windows(s, a, c, Math.max(0, from), eave, ring === q ? 1 : -1, panes, of === 'glass' ? null : mix(new T.Color(paint), new T.Color('#fff6e2'), 0.45))
  })
  if (from) s.flat(q, () => from, wall, true)
  if (!peaked) {
    if (p.holes?.length) {
      const [o, ...rest] = [q, ...p.holes].map((r) => r.map(([x, z]) => new T.Vector2(x, z)))
      const corners = [q, ...p.holes].flat()
      for (const t of T.ShapeUtils.triangulateShape(o, rest)) s.triangles([t[0], t[2], t[1]].map((i): Corner => [corners[i][0], eave, corners[i][1]]), top)
    } else s.flat(q, () => eave, top)
    return
  }
  const m = middle(q)
  if (p.roof === 'dome' || p.roof === 'onion' || p.roof === 'pyramidal' || p.roof === 'round' || q.length !== 4) {
    // it draws together towards its middle, ring by ring
    const rings = p.roof === 'dome' || p.roof === 'onion' || p.roof === 'round' ? [0, 0.25, 0.5, 0.72, 0.9, 1] : [0, 1]
    const at_ = (o: Point, k: number): Corner => {
      const much = rings.length === 2 ? 1 - k : p.roof === 'onion' && k < 0.4 ? 1 + k * 0.4 : Math.sqrt(Math.max(0, 1 - k * k))
      return [m[0] + (o[0] - m[0]) * much, eave + rise * k, m[1] + (o[1] - m[1]) * much]
    }
    rings.slice(1).forEach((k, j) => q.forEach((o, i) => {
      const n = q[(i + 1) % q.length]
      const [c, d, e, f] = [at_(o, rings[j]), at_(n, rings[j]), at_(n, k), at_(o, k)]
      s.triangles(k === 1 ? [c, e, d] : [c, e, d, c, f, e], top)
      if (q.length < 13) s.line(c, f)
    }))
    return
  }
  // four corners: a ridge the long way
  const turn = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) < Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]) ? 1 : 0
  const [c0, c1, c2, c3] = [0, 1, 2, 3].map((i) => q[(i + turn) % 4])
  const c = (o: Point, y: number): Corner => [o[0], y, o[1]]
  if (p.roof === 'skillion') {
    s.triangles([c(c0, eave), c(c2, p.high), c(c1, eave), c(c0, eave), c(c3, p.high), c(c2, p.high)], top)
    s.side(c2, c3, [eave, eave], [p.high, p.high], wall)
    for (const [o, n, u] of [[c1, c2, c2], [c3, c0, c3]]) s.triangles([c(o, eave), c(n, eave), c(u, p.high)], wall)
    return
  }
  const [l, r] = [at(c3, c0, 0.5), at(c1, c2, 0.5)]
  const hip = p.roof === 'hipped' || p.roof === 'mansard' ? 0.22 : 0
  const [u, v] = [at(l, r, hip), at(l, r, 1 - hip)]
  s.triangles([c(c0, eave), c(v, p.high), c(c1, eave), c(c0, eave), c(u, p.high), c(v, p.high), c(c2, eave), c(u, p.high), c(c3, eave), c(c2, eave), c(v, p.high), c(u, p.high)], top)
  for (const t of [[c1, v, c2], [c3, u, c0]]) s.triangles([c(t[0], eave), c(t[1], p.high), c(t[2], eave)], hip ? top : wall)
  s.line(c(u, p.high), c(v, p.high))
  for (const [o, n] of [[c0, u], [c3, u], [c1, v], [c2, v]]) s.line(c(o, eave), c(n, p.high))
}
/**
 * One band for each floor, on the side that looks out: a tower has thousands of windows, and from the street one sees rows. frame: of
 * a masonry wall. As long as that has few floors each window is one of its own, tall and in a surround, since bands make a ministry
 * look like a parking garage.
 */
function windows(s: Solid, a: Point, b: Point, from: number, to: number, out: 1 | -1, glass: T.Color, frame: T.Color | null) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  const [nx, nz] = [((b[1] - a[1]) / long) * 0.12 * out, (-(b[0] - a[0]) / long) * 0.12 * out]
  const n = Math.min(110, Math.floor((to - from - 2) / FLOOR))
  if (n < 1) return
  const step = (to - from - 2) / n
  if (frame && n <= 8) {
    const count = Math.max(1, Math.min(24, Math.floor((long - 3) / 9.5)))
    const [apart, wide] = [long / count, Math.min(4, long / count / 2.2)]
    const pane = dark(glass)
    const spot = (u: number, off: number): Point => [a[0] + ((b[0] - a[0]) * u) / long + nx * off, a[1] + ((b[1] - a[1]) * u) / long + nz * off]
    for (let j = 0; j < count; j++) {
      const u = (j + 0.5) * apart
      for (let i = 0; i < n; i++) {
        const [low, high] = [from + 1 + (i + 0.26) * step, from + 1 + (i + 0.84) * step]
        const f = 0.55
        s.side(spot(u - wide / 2 - f, 1), spot(u + wide / 2 + f, 1), [low - 0.7, low - 0.7], [high + 0.7, high + 0.7], frame, false)
        s.side(spot(u - wide / 2, 2), spot(u + wide / 2, 2), [low, low], [high, high], pane, false)
      }
    }
    return
  }
  // bays with a pier between them, as many as a wide wall can bear. Behind some of them somebody works late
  const lit = latePaint(glass)
  const late = (x: number, z: number) => Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1 < 0.24
  const bays = Math.max(1, Math.min(n > 30 ? 3 : 6, Math.round(long / 22)))
  for (let j = 0; j < bays; j++) {
    const [p, q] = [(j * long) / bays + 1.6, ((j + 1) * long) / bays - 1.6].map((u): Point => [a[0] + ((b[0] - a[0]) * u) / long + nx, a[1] + ((b[1] - a[1]) * u) / long + nz])
    for (let i = 0; i < n; i++) { const y = from + 1 + i * step; s.side(p, q, [y + step * 0.3, y + step * 0.3], [y + step * 0.82, y + step * 0.82], late(p[0] + i * 7.31, p[1] - i * 3.17) ? lit : glass, false) }
  }
}
/** Looking in from a bright street a window is darker than the wall around it. */
const dark = (c: T.Color) => mix(c, new T.Color('#2b3f58'), 0.55)
