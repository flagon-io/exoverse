/** What people have sent to other ground and left there, drawn from the public measurements, in feet. Each with where it stands on its site. */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import type { Relic } from '@/rules/space/planets'
import type { Solid } from '@/engine/paint/solid'
import { bar, ring, thing } from '@/scene/space/surface'

const paint = (c: string) => new T.Color(c)
const [FOIL, WHITE, STEEL, DARK, CELLS, RUST] = ['#d9a441', '#f4f1e8', '#b9bfc8', '#33363f', '#2f4a86', '#8a5a44'].map(paint)
const around = (n: number, what: (a: number, i: number) => void, from = 0) => { for (let i = 0; i < n; i++) what(from + (i / n) * Math.PI * 2, i) }
const tube = (s: Solid, r0: number, r1: number, y0: number, y1: number, color: T.Color, n = 18, x = 0, z = 0) => s.add(new T.CylinderGeometry(r1, r0, y1 - y0, n).translate(x, (y0 + y1) / 2, z), color, 35)
const wheel = (s: Solid, x: number, z: number, r: number, wide: number) => { s.add(new T.CylinderGeometry(r, r, wide, 14).rotateZ(Math.PI / 2).translate(x, r, z), STEEL, 40); s.add(new T.CylinderGeometry(r * 0.3, r * 0.3, wide * 1.15, 8).rotateZ(Math.PI / 2).translate(x, r, z), DARK, 40) }
/** A dish that looks up and to the front. */
const dish = (s: Solid, x: number, y: number, z: number, r: number, color: T.Color) => { s.add(new T.SphereGeometry(r * 1.4, 16, 4, 0, Math.PI * 2, Math.PI * 0.74, Math.PI * 0.26).translate(0, r * 1.4, 0).rotateX(0.7).translate(x, y, z), color, 40); bar(s, [x, y + 0.1, z], [x, y + r * 0.8, z + r * 0.7], 0.07, DARK) }

/** Venera 13: a ball in a ring, under a disc that was its whole parachute. It lasted two hours and seven minutes. */
const venera = () => thing((s) => {
  // the ring it fell on, with a rim of teeth
  s.add(new T.TorusGeometry(3.3, 0.42, 8, 26).rotateX(Math.PI / 2).translate(0, 0.42, 0), STEEL, 60)
  around(20, (a) => s.add(new T.ConeGeometry(0.16, 0.5, 3).rotateX(Math.PI / 2).translate(0, 0.42, 3.86).rotateY(a), DARK, 40))
  around(8, (a) => bar(s, [Math.cos(a) * 3.2, 0.7, Math.sin(a) * 3.2], [Math.cos(a) * 1.5, 2.6, Math.sin(a) * 1.5], 0.16, STEEL), 0.2)
  s.add(new T.SphereGeometry(1.75, 18, 12).translate(0, 3.7, 0), RUST, 60)
  tube(s, 1.8, 1.8, 3.55, 3.85, STEEL)
  tube(s, 1.05, 1.05, 5, 6.6, STEEL); tube(s, 1.25, 1.25, 5.6, 5.8, DARK)
  tube(s, 3.4, 3.4, 6.6, 6.78, STEEL, 28); tube(s, 1.2, 0.9, 6.78, 8.2, STEEL)
  around(3, (a) => s.add(new T.TorusGeometry(0.34, 0.06, 5, 12).translate(Math.cos(a) * 0.7, 8.6, Math.sin(a) * 0.7), DARK, 80))
  // the two lens caps, and the arm that measured one of them instead of the ground
  tube(s, 0.42, 0.42, 0, 0.18, WHITE, 12, 1.2, 5.1); tube(s, 0.42, 0.42, 0, 0.18, WHITE, 12, -1.8, 4.8)
  bar(s, [1.6, 1, 2.6], [1.2, 0.3, 5], 0.14, WHITE)
})
/** Viking 1: the first one that worked for years up there. */
const viking = () => thing((s) => {
  const six: Point[] = ring(6, 1).map(([x, z], i) => [x * (i % 2 ? 3.6 : 3.1), z * (i % 2 ? 3.6 : 3.1)])
  s.prism(six, 1.6, 3.1, FOIL, STEEL)
  around(3, (a) => {
    const [x, z] = [Math.cos(a), Math.sin(a)]
    bar(s, [x * 2.8, 2.6, z * 2.8], [x * 4.6, 0.3, z * 4.6], 0.3, STEEL); bar(s, [x * 2.4, 1.7, z * 2.4], [x * 4.6, 0.3, z * 4.6], 0.16, DARK)
    tube(s, 0.55, 0.45, 0, 0.3, STEEL, 12, x * 4.6, z * 4.6)
    s.add(new T.SphereGeometry(0.72, 12, 8).translate(Math.cos(a + 1.05) * 3.2, 2.4, Math.sin(a + 1.05) * 3.2), WHITE, 60)
  })
  // two boxes that ran on plutonium, two cameras like tin cans, and the arm
  for (const k of [-1, 1]) { s.add(new T.BoxGeometry(1.5, 1, 1.5).translate(k * 1.7, 3.6, -1.1), WHITE, 30); tube(s, 0.34, 0.34, 3.1, 4.9, WHITE, 12, k * 1.4, 1.6); s.add(new T.BoxGeometry(0.2, 0.6, 0.1).translate(k * 1.4, 4.5, 1.95), DARK, 30) }
  bar(s, [0, 3.1, -0.6], [0, 5.6, -0.6], 0.2, STEEL); dish(s, 0, 5.6, -0.6, 1.25, WHITE)
  bar(s, [0.2, 3.2, 2.4], [0.6, 2.8, 8.2], 0.22, STEEL); s.add(new T.BoxGeometry(0.5, 0.4, 0.9).translate(0.6, 2.6, 8.4), DARK, 30)
  bar(s, [-2.6, 3.1, 1.4], [-3.8, 6.4, 2.2], 0.12, STEEL)
})
/** Pathfinder: it came down in airbags, bounced fifteen times, and opened like a flower. */
const pathfinder = () => thing((s) => {
  const tri = (r: number, x = 0, z = 0, turn = 0): Point[] => [0, 1, 2].map((i) => [x + Math.cos(turn + (i / 3) * Math.PI * 2) * r, z + Math.sin(turn + (i / 3) * Math.PI * 2) * r])
  s.prism(tri(2.7), 0.7, 0.95, CELLS, STEEL)
  around(3, (a) => {
    const [x, z] = [Math.cos(a + Math.PI / 3) * 2.75, Math.sin(a + Math.PI / 3) * 2.75]
    const p = tri(2.6, x, z, a + Math.PI)
    s.prism(p, 0.45, 0.6, CELLS, STEEL)
    for (const u of [0.35, 0.7]) s.line([x + (p[0][0] - x) * u, 0.63, z + (p[0][1] - z) * u], [x + (p[1][0] - x) * u, 0.63, z + (p[1][1] - z) * u], [x + (p[2][0] - x) * u, 0.63, z + (p[2][1] - z) * u])
    // the bags, out of air
    for (const u of [-1.2, 0, 1.2]) s.add(new T.IcosahedronGeometry(0.95, 1).scale(1.3, 0.38, 1).translate(Math.cos(a + Math.PI / 3) * 4.9 - Math.sin(a + Math.PI / 3) * u, 0.3, Math.sin(a + Math.PI / 3) * 4.9 + Math.cos(a + Math.PI / 3) * u), paint('#d8cdb6'), 30)
  })
  s.add(new T.BoxGeometry(1.5, 0.8, 1.2).translate(0, 1.35, 0), FOIL, 30)
  bar(s, [0.2, 1.7, 0], [0.2, 4.2, 0], 0.2, WHITE); s.add(new T.BoxGeometry(0.8, 0.5, 0.5).translate(0.2, 4.4, 0), WHITE, 30)
  dish(s, -0.7, 1.9, -0.3, 0.5, WHITE)
})
/** Sojourner, as large as a microwave oven, with its nose at a stone. */
const sojourner = () => thing((s) => {
  s.add(new T.BoxGeometry(1.1, 0.5, 1.6).translate(0, 0.72, 0), FOIL, 30)
  s.add(new T.BoxGeometry(1.5, 0.07, 2).translate(0, 1.02, 0), CELLS, 30)
  for (const x of [-0.75, 0.75]) { for (const z of [-0.8, 0, 0.8]) wheel(s, x, z, 0.22, 0.26); bar(s, [x * 0.85, 0.6, 0.4], [x, 0.25, -0.8], 0.07, STEEL) }
  bar(s, [-0.5, 1.05, 0.8], [-0.5, 3, 0.8], 0.04, DARK)
  s.add(new T.DodecahedronGeometry(1.1, 0).scale(1.2, 0.8, 1).translate(0.2, 0.45, -2.4), RUST, 20)
})
/** Lunokhod 1: the first thing with wheels anywhere but here. A bathtub with a lid, driven by five people from Crimea. */
const lunokhod = () => thing((s) => {
  s.add(new T.CylinderGeometry(3.3, 2.5, 2.3, 20).translate(0, 3.2, 0), STEEL, 35)
  tube(s, 3.4, 3.4, 4.35, 4.5, DARK, 20)
  // its lid, open to the sun, with the cells on the inside
  s.add(new T.CylinderGeometry(3.4, 3.4, 0.25, 20).translate(0, 0, -3.4).rotateX(0.95).translate(0, 4.6, 3.4 * 0).translate(0, 0, 3.3).rotateY(Math.PI), CELLS, 35)
  for (const x of [-2.7, 2.7]) for (const z of [-2.7, -0.9, 0.9, 2.7]) { wheel(s, x, z, 0.84, 0.66); bar(s, [x * 0.7, 2.3, z * 0.8], [x, 0.9, z], 0.16, DARK) }
  for (const x of [-0.7, 0.7]) { s.add(new T.CylinderGeometry(0.34, 0.4, 0.7, 12).rotateX(Math.PI / 2).translate(x, 3.4, -3.1), WHITE, 40); s.add(new T.CylinderGeometry(0.24, 0.24, 0.1, 12).rotateX(Math.PI / 2).translate(x, 3.4, -3.48), DARK, 40) }
  tube(s, 0.42, 0.1, 4.5, 6.3, FOIL, 12, 1.4, -2)
  bar(s, [-1.6, 4.5, -2.1], [-1.6, 6.2, -2.6], 0.1, DARK); s.add(new T.ConeGeometry(0.4, 0.7, 10).rotateX(Math.PI).translate(-1.6, 6.5, -2.7), WHITE, 40)
  // the mirror on its nose still answers when one shines a laser at it
  s.add(new T.BoxGeometry(1.5, 0.6, 0.4).rotateX(-0.4).translate(0, 4.5, -2.9), WHITE, 30)
})

export const RELICS: Record<Relic, { draw: () => T.Group; x: number; z: number; turn: number; r: number }[]> = {
  venera: [{ draw: venera, x: 0, z: -34, turn: 0.2, r: 4.4 }],
  viking: [{ draw: viking, x: 0, z: -34, turn: 0.4, r: 5 }],
  pathfinder: [{ draw: pathfinder, x: 0, z: -36, turn: 0.3, r: 5.6 }, { draw: sojourner, x: 11, z: -27, turn: 0.9, r: 1.6 }],
  lunokhod: [{ draw: lunokhod, x: 0, z: -34, turn: Math.PI + 0.5, r: 4 }],
}
