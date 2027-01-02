/** What Sugarfall is a town in: hills that nobody has finished yet, cakes as high as mountains, a wood of lollipops, and a sea that never goes flat. */
import type { Corner } from '@/engine/paint/solid'
import * as T from 'three'
import type { Stage } from '@/game/places/towns'
import { horizon, shapes, strewn } from '@/scene/kit/afar'
import { can, orb } from '@/scene/kit/exoparts'
import { type Draw, paint, Pile, vivid } from '@/scene/kit/kit'
import { ring } from '@/scene/space/surface'

const [WHITE, SODA, CREAM] = ['#fffaf2', '#4fd8e4', '#ffe9c8'].map(paint)
/** The sea that the river goes to, and ponds that nobody has found the source of. */
const POOLS = [[-980, 330, 520], [760, 700, 210], [1250, -520, 260], [-900, -1150, 300], [420, -1450, 230], [-200, 1250, 280]] as const
const VILLAGES = [[-620, -420, 9], [700, -160, 11], [560, 1150, 10], [-420, 780, 9], [1150, 420, 12], [-1500, -520, 12], [760, -1050, 12]] as const

/** A rosette, as it comes out of the bag. */
export const rosette = (c: T.Color): Draw => (q) => { can(q, 0, 0, 0, 6, 3.4, c, 10, 5); can(q, 0, 3.4, 0, 4.4, 3, c, 10, 3); can(q, 0, 6.4, 0, 2.4, 3.4, c, 8, 0.2) }
const cone: Draw = (q) => { q.add(new T.ConeGeometry(16, 44, 12).rotateX(Math.PI).translate(0, 18, 0), paint('#d9a05c'), 40); orb(q, 0, 44, 0, 18, paint('#ffb0d0'), 12); orb(q, 0, 64, 0, 13, CREAM, 10) }

export function* country(s: Stage, make: { lolly: (i: number) => Draw; drop: (i: number) => Draw; sundae: (i: number) => Draw; cake: (i: number) => Draw; house: (i: number) => Draw }) {
  const all = horizon(s.high)
  const wet = (x: number, z: number, more: number) => POOLS.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + more)
  const lived = (x: number, z: number, more: number) => VILLAGES.some(([a, b, n]) => Math.hypot(a - x, b - z) < 40 + n * 9 + more)
  /** Past the railway around the town, and the back of the cliff. */
  const out = (x: number, z: number, more = 0) => Math.hypot(x, z + 120) > 448 + more && !(z < -200 && Math.hypot(x, z + 286) < 280 + more)

  const flat = new Pile()
  for (const [x, z, r] of POOLS) {
    // as low as the lowest of its shore, or it would stand on it
    const y = Math.min(...ring(20, r).map(([a, b]) => s.high(x + a, z + b)))
    const up = 1.2 + Math.hypot(x, z) / 300
    const shore = ring(44, r).map(([a, b], i): [number, number] => { const k = 1 + 0.09 * Math.sin(i * 0.86 + r) + 0.05 * Math.sin(i * 2.1); return [a * k, b * k] })
    const at = (k: number, i: number, o: number): Corner => { const [a, b] = shore[i % 44]; return [x + a * k, Math.max(y, s.high(x + a * k, z + b * k)) + up + o, z + b * k] }
    flat.put((q) => {
      const rows: [number, number, T.Color][] = [[1.05, 1, WHITE], [1, 0.8, SODA], [0.8, 0.78, WHITE], [0.78, 0.5, SODA], [0.5, 0.485, WHITE], [0.485, 0.001, SODA]]
      for (const [a, b, c] of rows) for (let i = 0; i < 44; i++) q.triangles([at(a, i, 0), at(b, i, 0), at(b, i + 1, 0), at(a, i, 0), at(b, i + 1, 0), at(a, i + 1, 0)], c)
      q.line(...Array.from({ length: 45 }, (_, i) => at(1.05, i, 0.2)))
    })
  }
  flat.build(s.root, { lit: true, strength: 0.6, far: [600, 2600] })
  yield

  const homes = shapes(...[0, 1, 2, 3].map((i) => make.house(i)))
  for (const [x, z, n] of VILLAGES) for (let i = 0; i < n; i++) { const [a, r] = [(i / n) * 6.283, (i % 2 ? 40 : 26) + n * 4]; all.put(homes[(i * 3 + n) % 4], x + Math.sin(a) * r, z + Math.cos(a) * r, a + Math.PI + (i % 3) * 0.14, 1 + (i % 3) * 0.12, -1) }
  yield
  const hills = shapes(...[0, 1, 2, 3].map((i) => make.sundae(i)))
  const mountains = strewn({ seed: 71, many: 26, from: 640, to: 3000, apart: 330, thin: 1, free: (x, z) => out(x, z, 190) && !wet(x, z, 90) && !lived(x, z, 90) })
  for (const o of mountains) all.put(hills[o.i % 4], o.x, o.z, o.turn, 0.7 + o.luck * 0.9 + o.far / 2600, -8)
  const busy = (x: number, z: number, more: number) => mountains.some((o) => Math.hypot(o.x - x, o.z - z) < 66 * (0.7 + o.luck * 0.9 + o.far / 2600) + more)
  yield
  const cakes = shapes(make.cake(0), make.cake(1), make.cake(2))
  const tables = strewn({ seed: 72, many: 13, from: 900, to: 3200, apart: 460, thin: 0.9, free: (x, z) => out(x, z, 260) && !wet(x, z, 150) && !lived(x, z, 150) && !busy(x, z, 130) })
  for (const o of tables) all.put(cakes[o.i % 3], o.x, o.z, o.turn, 1 + o.luck * 0.8 + o.far / 3200, -10)
  const clear = (x: number, z: number) => out(x, z) && !wet(x, z, 14) && !lived(x, z, 10) && !busy(x, z, 8) && !tables.some((o) => Math.hypot(o.x - x, o.z - z) < 190)
  yield
  // woods: each of a color or two, as they were planted
  const [sticks, drops] = [shapes(...[0, 1, 2, 3, 4, 5].map((i) => make.lolly(i))), shapes(...[0, 1, 2, 3].map((i) => make.drop(i)))]
  for (const g of strewn({ seed: 73, many: 60, from: 380, to: 2600, apart: 150, thin: 1.3, free: clear }))
    for (const o of strewn({ seed: 90 + g.i, many: 7, from: 0, to: 60, middle: [g.x, g.z], apart: 20, thin: 0.7, free: clear })) all.put(sticks[(g.i + (o.i % 3 ? 0 : 1)) % 6], o.x, o.z, o.luck - 0.5, 1 + o.luck * 0.9)
  for (const o of strewn({ seed: 74, many: 150, from: 340, to: 2400, apart: 60, free: clear })) all.put(drops[o.i % 4], o.x, o.z, o.turn, 0.8 + o.luck * 2.4)
  const [cones] = shapes(cone)
  for (const o of strewn({ seed: 75, many: 16, from: 520, to: 2400, apart: 200, free: clear })) all.put(cones, o.x, o.z, o.turn, 0.9 + o.luck)
  yield
  all.build(s.root, { dress: vivid(0.26) })
}
