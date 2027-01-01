/**
 * The country around Next Thursday: fields and woods that somebody still looks after, villages with a light in every window, and the road that all
 * of them came to town on. Some went up in a balloon, to be the first to see it.
 */
import { around, MID } from '@/rules/places/thursday'
import type { Point } from '@/rules/home/plan'
import { made } from '@/engine/paint/finishes'
import { horizon, shapes, strewn } from '@/scene/kit/afar'
import { can, orb } from '@/scene/kit/exoparts'
import { box, type Draw, paint, Pile, poly, vivid } from '@/scene/kit/kit'
import type { Stage } from './towns'

/** The town ends here, in feet from its middle. */
const EDGE = 262
const [CREAM, WOOD, RED, PANE] = ['#fdf0d2', '#7c5a4c', '#d9483b', '#ffe08a'].map(paint)
const LEAVES = ['#5f8f78', '#7fa566', '#c98a4a', '#a8607a', '#4f7f86'].map(paint)
const CROPS = ['#c9b45e', '#92ad5c', '#b98a5a', '#d8c884', '#79a06e', '#a87f98'].map(paint)
/** Where the villages are: which way, how far, and how many houses. */
const VILLAGES = [[34, 900, 11], [96, 1250, 9], [158, 820, 10], [-142, 1300, 12], [-88, 860, 9], [-34, 1500, 10], [60, 2300, 16], [-60, 2600, 18], [180, 2400, 15], [122, 2900, 18]] as const

const leaf = (i: number): Draw => (q) => {
  can(q, 0, 0, 0, 0.9, 9, WOOD, 5, 0.6)
  orb(q, 0, 15, 0, 7.4, LEAVES[i], 8, 1.1)
  orb(q, 4, 11.5, 2, 4.6, LEAVES[i], 7)
  orb(q, -3.6, 12, -2.6, 4.2, LEAVES[i], 7)
}
const poplar = (i: number): Draw => (q) => { can(q, 0, 0, 0, 0.8, 5, WOOD, 5); orb(q, 0, 17, 0, 4.4, LEAVES[i], 7, 3.4) }
const stack: Draw = (q) => { can(q, 0, 0, 0, 5, 6, paint('#e0c069'), 9, 4.4); can(q, 0, 6, 0, 5, 5, paint('#d1ac55'), 9, 0.5) }
const mill: Draw = (q) => {
  can(q, 0, 0, 0, 11, 46, CREAM, 10, 7); can(q, 0, 46, 0, 8, 9, RED, 10, 1)
  for (let i = 0; i < 4; i++) {
    const a = i * 1.5708 + 0.5
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const at = (u: number, v: number): [number, number, number] => [c * u - s * v, 44 + s * u + c * v, 9.4]
    poly(q, [at(3, 0), at(30, 0), at(30, 6), at(3, 6)], CREAM); poly(q, [at(0, -0.6), at(31, -0.6), at(31, 0.6), at(0, 0.6)], WOOD)
  }
}
const balloon = (a: number, b: number): Draw => (q) => {
  const cloth = [CROPS[0], RED, paint('#58ab9f'), paint('#a06fae'), CREAM]
  // gores, in turn
  const [n, rows] = [12, 8]
  const at = (i: number, k: number): [number, number, number] => { const [t, u] = [(k / rows) * Math.PI, (i / n) * Math.PI * 2]; const r = Math.sin(t) * 24 * (t > 1.9 ? 1 - (t - 1.9) * 0.24 : 1); return [Math.cos(u) * r, 34 + Math.cos(t) * 27, Math.sin(u) * r] }
  for (let i = 0; i < n; i++) for (let k = 0; k < rows; k++) q.triangles([at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k), at(i + 1, k + 1), at(i, k + 1)], cloth[i % 2 ? a : b])
  for (let i = 0; i < n; i += 2) q.line(...Array.from({ length: rows + 1 }, (_, k) => at(i, k)))
  box(q, -3, -4, -3, 6, 5, 6, WOOD); for (const [x, z] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) q.line([x, 1, z], [x * 1.4, 10, z * 1.4])
  q.line([0, -4, 0], [0, -400, 0])
}

export function* countryside(s: Stage, house: (i: number, floors: number) => Draw) {
  const all = horizon(s.high)
  const road: Point[] = [[0, 40], [6, 130], [60, 240], [180, 330], [330, 380], [470, 520], [560, 700], [640, 930], [900, 1160], [1180, 1500], [1300, 2000], [1700, 2700]]
  const byRoad = (x: number, z: number, wide: number) => road.some(([u, v], i) => { const [a, b] = road[i + 1] ?? [u, v]; const [dx, dz] = [a - u, b - v]; const t = Math.max(0, Math.min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - u - dx * t, z - v - dz * t) < wide })
  const homes = VILLAGES.map(([a, r, n]) => { const [x, z] = around(a, r); return { x, z, n, wide: 46 + n * 9 } })
  const lived = (x: number, z: number, more: number) => homes.some((h) => Math.hypot(h.x - x, h.z - z) < h.wide + more)

  // the fields, each a few strips wide, and following the ground
  const land = new Pile()
  const fields = strewn({ seed: 41, many: 260, from: EDGE + 110, to: 3000, middle: [MID.x, MID.z], apart: 150, thin: 1, free: (x, z) => !byRoad(x, z, 95) && !lived(x, z, 60) })
  for (const f of fields) land.put((q) => {
    const [w, d] = [105 + f.luck * 70, 80 + ((f.luck * 7) % 1) * 60]
    const [c, k] = [Math.cos(f.turn), Math.sin(f.turn)]
    const up = 0.8 + f.far / 420
    const at = (u: number, v: number): [number, number, number] => { const [x, z] = [f.x + c * u - k * v, f.z + k * u + c * v]; return [x, s.high(x, z) + up, z] }
    const [rows, bits] = [10, 5]
    const [one, two] = [CROPS[f.i % 6], CROPS[f.i % 6].clone().multiplyScalar(0.86)]
    for (let i = 0; i < rows; i++) for (let j = 0; j < bits; j++) {
      const [a, b, e, g] = [-w / 2 + (i * w) / rows, -w / 2 + ((i + 1) * w) / rows, -d / 2 + (j * d) / bits, -d / 2 + ((j + 1) * d) / bits]
      q.triangles([at(a, e), at(a, g), at(b, g), at(a, e), at(b, g), at(b, e)], i % 2 ? one : two)
    }
    q.line(...[[-w, -d], [w, -d], [w, d], [-w, d], [-w, -d]].flatMap(([u, v], i, o) => i ? [1, 2, 3, 4].map((n) => { const [a, b] = o[i - 1]; return at((a + ((u - a) * n) / 4) / 2, (b + ((v - b) * n) / 4) / 2) }) : [at(u / 2, v / 2)]))
  })
  land.put((q) => {
    const dust = made('cobbles', '#d9bca8', { size: 2 })
    const fine: Point[] = road.flatMap(([x, z], i) => { const n = road[i + 1]; if (!n) return [[x, z] as Point]; const m = Math.ceil(Math.hypot(n[0] - x, n[1] - z) / 28); return Array.from({ length: m }, (_, k): Point => [x + ((n[0] - x) * k) / m, z + ((n[1] - z) * k) / m]) })
    const side = (i: number, o: number): [number, number, number] => { const [a, b] = [fine[Math.max(0, i - 1)], fine[Math.min(fine.length - 1, i + 1)]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); const [x, z] = [fine[i][0] - ((b[1] - a[1]) / l) * o, fine[i][1] + ((b[0] - a[0]) / l) * o]; return [x, s.high(x, z) + 0.5 + Math.hypot(x, z) / 420, z] }
    for (let i = 1; i < fine.length; i++) q.triangles([side(i - 1, -8), side(i - 1, 8), side(i, 8), side(i - 1, -8), side(i, 8), side(i, -8)], dust)
    for (const o of [-8, 8]) q.line(...fine.map((_, i) => side(i, o)))
  })
  land.build(s.root, { shadow: false, strength: 0.5, far: [500, 2400], dress: vivid(0.14) })
  yield

  // villages: a ring of houses that look at each other, and a tower
  const cottages = shapes(...Array.from({ length: 6 }, (_, i) => house(i, 2 + (i % 2))))
  const [tower] = shapes((q) => { can(q, 0, 0, 0, 7, 58, CREAM, 8, 6); can(q, 0, 58, 0, 8.4, 24, RED, 8, 0.3); for (let i = 0; i < 4; i++) { const a = i * 1.571; box(q, Math.sin(a) * 6.4 - 1, 46, Math.cos(a) * 6.4 - 1, 2, 5, 2, PANE) } })
  for (const h of homes) {
    all.put(tower, h.x, h.z, 0, 1 + h.n / 40)
    for (let i = 0; i < h.n; i++) {
      const [a, r] = [(i / h.n) * Math.PI * 2 + 0.3, h.wide * (i % 2 ? 1 : 0.68)]
      const [x, z] = [h.x + Math.sin(a) * r, h.z + Math.cos(a) * r]
      all.put(cottages[(i * 5 + h.n) % 6], x, z, a + Math.PI + ((i * 7) % 3 - 1) * 0.2, 0.86 + (i % 3) * 0.1, -1.5)
    }
  }
  yield
  const clear = (x: number, z: number) => !byRoad(x, z, 24) && !lived(x, z, 22) && !fields.some((f) => Math.hypot(f.x - x, f.z - z) < 78)
  const trees = shapes(...LEAVES.map((_, i) => leaf(i)), poplar(0), poplar(4))
  // gardens right behind the last houses, and past them they stand in woods
  const groves = strewn({ seed: 43, many: 90, from: 440, to: 3000, middle: [MID.x, MID.z], apart: 130, thin: 1.2, free: clear })
  const spots = [
    ...strewn({ seed: 42, many: 74, from: EDGE, to: 420, middle: [MID.x, MID.z], apart: 24, thin: 1, free: (x, z) => clear(x, z) && !(Math.abs(x) < 90 && z > 0) }),
    ...groves.flatMap((g) => strewn({ seed: 50 + g.i, many: 8 + Math.floor(g.luck * 9), from: 0, to: 60 + g.luck * 40, middle: [g.x, g.z], apart: 17, thin: 0.7, free: clear })),
  ]
  for (const o of spots) all.put(trees[Math.floor(o.luck * trees.length)], o.x, o.z, o.turn, 0.9 + ((o.luck * 13) % 1) * 0.8, -1)
  yield
  const [hay, sails] = shapes(stack, mill)
  for (const f of fields) if (f.luck > 0.66) for (let i = 0; i < 3; i++) all.put(hay, f.x + (i - 1) * 24, f.z + ((i * 17) % 30) - 15, f.turn, 1, 0)
  for (const [a, r] of [[15, 560], [-52, 640], [132, 700], [-118, 1000], [76, 1650], [-20, 1900]]) { const [x, z] = around(a, r); all.put(sails, x, z, Math.atan2(-x, 200), 1.15) }
  all.build(s.root, { dress: vivid(0.2) })
  yield
  // those who wanted to see it first
  const up = shapes(balloon(0, 4), balloon(1, 4), balloon(2, 0), balloon(3, 4))
  const sky = [[52, 330, 210], [-40, 400, 280], [140, 360, 240], [-128, 480, 200], [96, 640, 330], [-84, 760, 260]].map(([a, r, y], i) => { const [x, z] = around(a, r); const p = new Pile(); p.put(up[i % 4]); const o = p.build(s.root, { dress: vivid(0.24), far: [600, 2600] }); o.position.set(x, s.high(x, z) + y, z); return { o, x, y: o.position.y, i } })
  s.turns.push((_, t) => { for (const { o, x, y, i } of sky) { o.position.x = x + Math.sin(t * 0.11 + i) * 9; o.position.y = y + Math.sin(t * 0.17 + i * 2) * 6; o.rotation.y = t * 0.02 + i } })
}
