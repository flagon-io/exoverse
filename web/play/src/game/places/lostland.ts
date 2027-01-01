/**
 * The rest of the Lost and Found. Behind the counter it goes on for as long as people have been losing things: mountains of one kind of thing each, what was
 * too large for the shelves, and more islands, further out in the nothing, for whatever nobody will ever ask for.
 */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { rect } from '@/rules/home/house'
import type { Solid } from '@/engine/paint/solid'
import { horizon, shapes, strewn } from '@/scene/kit/afar'
import { can, orb } from '@/scene/kit/exoparts'
import { box, type Draw, drawn, paint, Pile, poly } from '@/scene/kit/kit'
import { bar, HEAPS, ring } from '@/scene/space/surface'
import type { Stage } from './towns'

const [SAND, ROCK, LOW, CREAM, INK, RED, BLUE, GOLD, WOOD, STEEL, TEAL] = ['#d6cdbb', '#8d877f', '#6c6b70', '#fff3d6', '#23202b', '#d5402f', '#4f6fc0', '#ffc24a', '#a87a55', '#aeb8c0', '#2f7f86'].map(paint)
const BRIGHT = ['#d5402f', '#ffb84a', '#35b8ae', '#7cc8ff', '#b98cff', '#ff7ab5', '#8fd66a', '#f4efe2', '#4f6fc0', '#ff8a3d'].map(paint)

/** One of each, seven feet or so, since nobody sees smaller ones from the counter. In white: each gets a color of its own. */
const [ONE, EDGE] = [new T.Color(1, 1, 1), new T.Color(0.45, 0.42, 0.5)]
const KINDS: Draw[] = [
  // left shoes
  (q) => { box(q, -1.2, 0, -3.4, 2.4, 0.7, 6.8, EDGE); box(q, -1.1, 0.7, -3.2, 2.2, 2.6, 3, ONE); q.add(new T.SphereGeometry(1.25, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.95, 1.2, 2.5).translate(0, 0.7, 0.2), ONE, 50) },
  // keys
  (q) => { q.add(new T.TorusGeometry(1.6, 0.45, 5, 10).rotateX(Math.PI / 2).translate(0, 0.5, -3), ONE, 50); box(q, -0.4, 0.1, -1.4, 0.8, 0.8, 5.6, ONE); box(q, 0.4, 0.1, 2.6, 1.4, 0.8, 0.6, ONE); box(q, 0.4, 0.1, 3.6, 1.1, 0.8, 0.6, ONE) },
  // books that were lent to somebody
  (q) => { box(q, -2, 0, -2.8, 4, 1.4, 5.6, ONE); box(q, -1.7, 0.2, -2.9, 3.8, 1, 5.8, CREAM, false) },
  // balls, over the fence
  (q) => { orb(q, 0, 1.4, 0, 1.9, ONE, 9); q.line(...ring(12, 1.93).concat([[0, 1.93]]).map(([x, z]): [number, number, number] => [x, 1.4 + z * 0.3, z * 0.95])) },
  // suitcases
  (q) => { box(q, -3, 0, -1, 6, 4.2, 2, ONE); for (const x of [-1.9, 1.5]) box(q, x, -0.1, -1.1, 0.5, 4.4, 2.2, EDGE, false); bar(q, [-0.8, 4.7, 0], [0.8, 4.7, 0], 0.3, EDGE) },
  // pens
  (q) => { q.add(new T.CylinderGeometry(0.5, 0.5, 6, 6).rotateX(Math.PI / 2).translate(0, 0.5, 0), ONE, 40); q.add(new T.ConeGeometry(0.5, 1.4, 6).rotateX(Math.PI / 2).translate(0, 0.5, 3.7), EDGE, 40) },
]
const ship: Draw = (q) => {
  const hull = (k: number): Point[] => [[-11 * k, -70], [11 * k, -70], [15 * k, -30], [15 * k, 30], [9 * k, 62], [0, 84], [-9 * k, 62], [-15 * k, 30], [-15 * k, -30]]
  q.prism(hull(0.8), -6, 6, RED); q.prism(hull(1), 6, 22, INK, INK); q.prism(hull(1.02), 22, 25, CREAM)
  box(q, -10, 25, -46, 20, 10, 70, CREAM); box(q, -8, 35, -38, 16, 9, 50, CREAM); box(q, -9, 44, 0, 18, 9, 10, CREAM)
  for (const z of [-28, -10]) { can(q, 0, 44, z, 4.6, 24, RED, 12); can(q, 0, 62, z, 4.8, 6, INK, 12) }
  for (const k of [-1, 1]) for (let i = 0; i < 9; i++) { box(q, k > 0 ? 10 : -10.3, 28, -42 + i * 7, 0.3, 3.6, 3, i % 4 ? BLUE : GOLD, false); q.add(new T.CylinderGeometry(1.5, 1.5, 0.6, 10).rotateZ(Math.PI / 2).translate(k * 15, 15, -32 + i * 7.4), GOLD, 60) }
  bar(q, [0, 25, 58], [0, 66, 54], 1, WOOD)
}
/** It never came out of the clouds. Everybody got off long ago, and complained. */
const plane: Draw = (q) => {
  q.add(new T.CylinderGeometry(7, 7, 84, 14).rotateX(Math.PI / 2), CREAM, 40); q.add(new T.SphereGeometry(7, 14, 9).scale(1, 1, 1.7).translate(0, 0, 42), CREAM, 60); q.add(new T.ConeGeometry(7, 30, 14).rotateX(-Math.PI / 2).translate(0, 0, -57), CREAM, 60)
  for (const k of [-1, 1]) { q.prism([[k * 5, 14], [k * 66, -20], [k * 66, -28], [k * 5, -8]], -3, -1.4, STEEL); q.prism([[k * 2, -56], [k * 25, -68], [k * 25, -73], [k * 2, -67]], 2, 3, STEEL); q.add(new T.CylinderGeometry(3.4, 3, 13, 10).rotateX(Math.PI / 2).translate(k * 28, -6, 3), RED, 40); for (let i = 0; i < 17; i++) box(q, k > 0 ? 6.7 : -7, 1.4, -34 + i * 4.2, 0.3, 2, 1.7, BLUE, false) }
  poly(q, [[0, 5, -46], [0, 28, -70], [0, 28, -78], [0, 4, -68]], RED); box(q, -5, 2.4, 44.5, 10, 3, 5, BLUE)
}
const lighthouse: Draw = (q) => { for (let i = 0; i < 5; i++) can(q, 0, i * 17, 0, 14 - i * 1.7, 17, i % 2 ? CREAM : RED, 14, 12.3 - i * 1.7); can(q, 0, 85, 0, 9, 2, INK, 14); can(q, 0, 87, 0, 5, 10, GOLD, 10); can(q, 0, 97, 0, 7, 8, RED, 12, 0.4) }
const car = (c: T.Color): Draw => (q) => { box(q, -3.2, 1.2, -7.4, 6.4, 2.6, 14.8, c); q.prism(rect(-2.8, -4, 5.6, 7.4), 3.8, 5.9, c, BLUE); for (const x of [-3, 3]) for (const z of [-4.6, 4.6]) q.add(new T.CylinderGeometry(1.4, 1.4, 1, 10).rotateZ(Math.PI / 2).translate(x, 1.4, z), INK, 40) }
const brolly = (a: T.Color, b: T.Color): Draw => (q) => {
  const p = (i: number, l: number, y: number): [number, number, number] => [Math.cos(i * 0.7854) * l, y, Math.sin(i * 0.7854) * l]
  for (let i = 0; i < 8; i++) { q.triangles([[0, 20, 0], p(i, 10, 15), p(i + 1, 10, 15)], i % 2 ? a : b); q.line([0, 20, 0], p(i, 10, 15), p(i + 1, 10, 15)) }
  bar(q, [0, -2, 0], [0, 22, 0], 0.5, INK)
}
const cabinets = (n: number): Draw => (q) => { for (let i = 0; i < 7; i++) { const [x, h] = [(i - 3) * 9.4, 34 + ((i * 5 + n * 3) % 4) * 17]; box(q, x - 4.4, 0, -5, 8.8, h, 10, [TEAL, STEEL, WOOD][(i + n) % 3]); for (let y = 2; y < h - 6; y += 8.5) for (const z of [5, -5.4]) { box(q, x - 3.7, y, z, 7.4, 7, 0.4, [TEAL, STEEL, WOOD][(i + n) % 3].clone().lerp(CREAM, 0.25)); box(q, x - 1.2, y + 3.4, z > 0 ? 5.4 : -5.8, 2.4, 0.8, 0.4, INK, false) } } }

export function* lostland(s: Stage, many: (draw: (q: Solid) => void, count: number, at: (i: number, m: T.Matrix4, c: T.Color) => void) => T.InstancedMesh) {
  const high = s.high
  const up = new T.Vector3(0, 1, 0)
  for (const [kind, draw] of KINDS.entries()) {
    const here = HEAPS.far.filter((h) => h[4] === kind)
    const all = here.reduce((n, [, , r]) => n + r * r, 0)
    const count = Math.round(all / (draw === KINDS[1] || draw === KINDS[5] ? 8 : 15))
    s.root.add(many((q) => draw(q, q), count, (i, m, c) => {
      let [k, h] = [((i + 0.5) / count) * all, 0]
      while (k > here[h][2] ** 2) k -= here[h++][2] ** 2
      const [x0, z0, r] = here[h]
      const [a, l] = [s.roll() * 6.283, Math.sqrt(s.roll()) * r * 1.02]
      const [x, z] = [x0 + Math.cos(a) * l, z0 + Math.sin(a) * l]
      const slope = new T.Vector3(high(x - 3, z) - high(x + 3, z), 6, high(x, z - 3) - high(x, z + 3)).normalize()
      const q = new T.Quaternion().setFromUnitVectors(up, slope).multiply(new T.Quaternion().setFromEuler(new T.Euler((s.roll() - 0.5) * 0.8, s.roll() * 6.283, (s.roll() - 0.5) * 0.8, 'YXZ')))
      m.compose(new T.Vector3(x, high(x, z) - 0.3 + s.roll(), z), q, new T.Vector3().setScalar(1 + s.roll() * 0.7))
      if (kind === 1) c.set(s.roll() < 0.6 ? GOLD : STEEL).lerp(INK, s.roll() * 0.25)
      else c.copy(BRIGHT[Math.floor(s.roll() * 10)]).lerp(CREAM, s.roll() * 0.4)
    }))
    yield
  }

  const heaped = (x: number, z: number, more: number) => HEAPS.far.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + more)
  const free = (x: number, z: number) => Math.hypot(x, z - HEAPS.z) > 290 && !heaped(x, z, 14)
  const all = horizon(high)
  const [boat, jet, light, ...rest] = shapes(ship, plane, lighthouse, ...[0, 1, 2].map((i) => cabinets(i)), ...[0, 1, 2, 3].map((i) => car(BRIGHT[i * 2])), ...[0, 1, 2, 3, 4].map((i) => brolly(BRIGHT[i * 2], BRIGHT[(i * 2 + 7) % 10])))
  const [files, cars, brollies] = [rest.slice(0, 3), rest.slice(3, 7), rest.slice(7)]
  const taken: Point[] = [[-430, 330], [520, 250], [-640, -560], [300, -760], [-60, 560], [660, -340]]
  all.put(boat, -430, 330, 0.8, 1.25, -2); all.put(jet, 520, 250, -0.7, 1.2, 8); all.put(light, 300, -760, 0, 1.4, -3)
  // a parking lot. Each of them is on the level that somebody was sure of
  for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) if ((i * 7 + j * 5) % 9) all.put(cars[(i * 3 + j) % 4], -60 + (i - 4) * 11, 560 + (j - 2.5) * 24, j % 2 ? Math.PI : 0)
  // files, in rows, of all of it
  for (let i = 0; i < 5; i++) all.put(files[i % 3], -640 + (i % 2) * 12, -560 + (i - 2) * 34, 0.5, 1)
  const clear = (x: number, z: number) => free(x, z) && taken.every(([a, b]) => Math.hypot(a - x, b - z) > 120)
  for (const g of strewn({ seed: 31, many: 9, from: 380, to: 900, middle: [0, HEAPS.z], apart: 220, thin: 0.9, free: clear })) for (const o of strewn({ seed: 32 + g.i, many: 13, from: 0, to: 78, middle: [g.x, g.z], apart: 19, thin: 0.7, free: clear })) all.put(brollies[(g.i + (o.i % 2)) % 5], o.x, o.z, o.turn, 0.8 + o.luck * 0.8)
  // and in between, one at a time, whatever fell off a truck. It was larger than one remembers it
  const loose = KINDS.map((draw) => [0, 3, 5, 8].map((k) => { const d = drawn((q) => draw(q, q)); const c = BRIGHT[k]; d.q.colors = d.q.colors.map((v, i) => v * [c.r, c.g, c.b][i % 3]); return d }))
  for (const o of strewn({ seed: 34, many: 190, from: 300, to: 1000, middle: [0, HEAPS.z], apart: 52, thin: 0.8, free: clear })) all.put(loose[o.i % 6][Math.floor(o.luck * 4)], o.x, o.z, o.turn, 1.6 + ((o.luck * 11) % 1) * 3.4, -0.6)
  all.build(s.root, { strength: 0.8, far: [700, 3000] })
  yield

  // more of it, further out. Nothing holds them up, and nobody has asked
  const isle = (r: number, i: number): Draw => (q) => {
    const at = (a: number, k: number, y: number): [number, number, number] => { const o = r * k * (1 + 0.13 * Math.sin(a * 3 + i) + 0.07 * Math.sin(a * 7 + i * 2)); return [Math.cos(a) * o, y, Math.sin(a) * o] }
    const n = 22
    const rows: [number, number, T.Color][] = [[0.001, 5, SAND], [0.7, 3, SAND], [1, 0, SAND], [0.9, -r * 0.18, ROCK], [0.6, -r * 0.5, ROCK], [0.24, -r * 0.92, LOW], [0.001, -r * 1.2, LOW]]
    for (let k = 1; k < rows.length; k++) for (let j = 0; j < n; j++) { const [a, b] = [(j / n) * 6.283, ((j + 1) / n) * 6.283]; const [[k0, y0], [k1, y1, c]] = [rows[k - 1], rows[k]]; q.triangles([at(a, k0, y0), at(b, k0, y0), at(b, k1, y1), at(a, k0, y0), at(b, k1, y1), at(a, k1, y1)], (j + k) % 3 ? c : c.clone().multiplyScalar(0.92)) }
    q.line(...Array.from({ length: n + 1 }, (_, j) => at((j / n) * 6.283, 1, 0.2)))
  }
  const islands = strewn({ seed: 33, many: 15, from: HEAPS.edge + 420, to: 3600, middle: [0, HEAPS.z], apart: 520, thin: 0.9 })
  const afloat = islands.map((o) => {
    const [r, p] = [110 + o.luck * 170, new Pile()]
    p.put(isle(r, o.i))
    p.put(o.i % 5 === 0 ? light : o.i % 5 === 1 ? boat : o.i % 5 === 2 ? jet : files[o.i % 3], 0, o.i % 5 === 2 ? 12 : 3, 0, o.turn, 0.9 + o.luck * 0.5)
    for (let i = 0; i < 12; i++) { const [a, l] = [i * 2.4, r * (0.35 + (i % 4) * 0.13)]; p.put(i % 3 ? brollies[(i + o.i) % 5] : cars[i % 4], Math.cos(a) * l, 3.4, Math.sin(a) * l, a, i % 3 ? 1.2 : 1) }
    const g = p.build(s.root, { shadow: false, strength: 0.7, far: [900, 3800] })
    const y = ((o.i * 5) % 7 - 3) * 90 - 40
    g.position.set(o.x, y, o.z)
    return { g, y, i: o.i }
  })
  s.turns.push((_, t) => { for (const { g, y, i } of afloat) { g.position.y = y + Math.sin(t * 0.1 + i * 1.7) * 9; g.rotation.y = Math.sin(t * 0.03 + i) * 0.12 } })
}
