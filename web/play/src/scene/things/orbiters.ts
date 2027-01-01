/** How the things in orbit look: our own drawings, as large as the real ones, in meters. What flies where is in rules/space/orbiters.ts. */
import * as T from 'three'
import { type CraftId, type Elements, SWARMS, trackOf } from '@/rules/space/orbiters'
import type { V3 } from '@/rules/space/planets'
import { still } from '@/scene/earth/land'
import type { Solid } from '@/engine/paint/solid'
import { bar, scrap, thing } from '@/scene/space/surface'

const c = (hex: string) => new T.Color(hex)
const [WHITE, PALE, GRAY, DARK, FOIL, AMBER, BLUE, NAVY, RED] = ['#f2f1ea', '#d3d8da', '#8f979c', '#3a4046', '#e9b949', '#c98a34', '#3563a8', '#22386b', '#d8503f'].map(c)
const box = (s: Solid, x: number, y: number, z: number, w: number, h: number, d: number, color: T.Color) => s.add(new T.BoxGeometry(w, h, d).translate(x, y, z), color, 30)
const turned = (s: Solid, g: T.BufferGeometry, x: number, y: number, z: number, color: T.Color) => s.add(g.translate(x, y, z), color, 40)
/** A can that lies along x, with caps that are a little narrower, like every room up there. */
function room(s: Solid, a: T.Vector3Tuple, b: T.Vector3Tuple, wide: number, color: T.Color, rings = 2) {
  const way = new T.Vector3(...b).sub(new T.Vector3(...a))
  const [at, l, q] = [new T.Vector3(...a).addScaledVector(way, 0.5), way.length(), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.clone().normalize())]
  const r = wide / 2
  const tip = Math.min(l * 0.14, r * 0.6)
  const side = [[0, -l / 2], [r * 0.55, -l / 2], [r, -l / 2 + tip], [r, l / 2 - tip], [r * 0.55, l / 2], [0, l / 2]].map(([x, y]) => new T.Vector2(x, y))
  s.add(new T.LatheGeometry(side, 14).applyQuaternion(q).translate(at.x, at.y, at.z), color, 26)
  for (let i = 1; i <= rings; i++) {
    const m = new T.Vector3(...a).addScaledVector(way, i / (rings + 1))
    s.add(new T.CylinderGeometry(r * 1.03, r * 1.03, 0.25, 14).applyQuaternion(q).translate(m.x, m.y, m.z), PALE, 40)
  }
}
/** A sheet of cells between two corners, with the lines between them. up: the way it faces. */
function panel(s: Solid, at: T.Vector3Tuple, u: T.Vector3Tuple, v: T.Vector3Tuple, cells: [number, number], color: T.Color, other = color) {
  const p = (i: number, j: number): T.Vector3Tuple => [0, 1, 2].map((n) => at[n] + u[n] * (i / cells[0] - 0.5) + v[n] * (j / cells[1] - 0.5)) as T.Vector3Tuple
  for (let i = 0; i < cells[0]; i++) for (let j = 0; j < cells[1]; j++) {
    const [a, b, d, e] = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]
    s.triangles([a, b, d, a, d, e], (i + j) % 2 ? color : other)
    s.line(a, b, d, e, a)
  }
}
function wing(s: Solid, at: T.Vector3Tuple, along: 'x' | 'y', long: number, wide: number, color: T.Color, other: T.Color) {
  const u: T.Vector3Tuple = along === 'x' ? [long, 0, 0] : [0, long, 0]
  panel(s, [at[0], at[1], at[2] - wide * 0.27], u, [0, 0, wide * 0.44], [12, 2], color, other)
  panel(s, [at[0], at[1], at[2] + wide * 0.27], u, [0, 0, wide * 0.44], [12, 2], color, other)
  bar(s, [at[0] - u[0] / 2, at[1] - u[1] / 2, at[2]], [at[0] + u[0] / 2, at[1] + u[1] / 2, at[2]], 0.5, PALE)
}
/** Somebody in a suit, who has seen you. */
function walker(s: Solid, x: number, y: number, z: number, suit = WHITE) {
  box(s, x, y + 1.05, z, 0.5, 0.7, 0.62, suit)
  box(s, x - 0.35, y + 1.1, z, 0.3, 0.8, 0.55, PALE)
  turned(s, new T.SphereGeometry(0.33, 10, 8), x, y + 1.68, z, suit)
  turned(s, new T.SphereGeometry(0.26, 10, 8), x + 0.12, y + 1.68, z, AMBER)
  for (const side of [-1, 1]) bar(s, [x, y + 0.75, z + side * 0.18], [x, y, z + side * 0.24], 0.24, suit)
  bar(s, [x, y + 1.25, z + 0.3], [x + 0.1, y + 1.95, z + 0.72], 0.2, suit)
  bar(s, [x, y + 1.25, z - 0.3], [x + 0.25, y + 0.8, z - 0.5], 0.2, suit)
}
/** A dish that looks along -y, back to where it came from. */
function dish(s: Solid, wide: number, y: number, color: T.Color) {
  const side = [[wide * 0.06, 0], [wide * 0.22, -wide * 0.03], [wide * 0.38, -wide * 0.1], [wide * 0.5, -wide * 0.19]].map(([x, z]) => new T.Vector2(x, z))
  s.add(new T.LatheGeometry(side, 24).translate(0, y, 0), color, 30)
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; bar(s, [Math.cos(a) * wide * 0.36, y - wide * 0.09, Math.sin(a) * wide * 0.36], [0, y - wide * 0.42, 0], 0.05, PALE) }
  turned(s, new T.CylinderGeometry(wide * 0.09, wide * 0.06, wide * 0.06, 12), 0, y - wide * 0.42, 0, PALE)
}
/** A beam of thin rods, as they fold out once nobody can step on them any more. */
function lattice(s: Solid, a: T.Vector3Tuple, b: T.Vector3Tuple, thick: number, n: number) {
  const at = (i: number, k: number): T.Vector3Tuple => { const t = i / n; const w = (k / 3) * Math.PI * 2; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.cos(w) * thick, a[2] + (b[2] - a[2]) * t + Math.sin(w) * thick] }
  for (let k = 0; k < 3; k++) {
    bar(s, at(0, k), at(n, k), 0.035, PALE)
    for (let i = 0; i < n; i++) s.line(at(i, k), at(i + 1, (k + 1) % 3))
  }
}
function voyager(s: Solid) {
  dish(s, 3.7, 0.2, WHITE)
  s.add(new T.CylinderGeometry(0.92, 0.92, 0.47, 10, 1).translate(0, 0.6, 0), DARK, 20)
  for (let i = 0; i < 10; i++) { const a = ((i + 0.5) / 10) * Math.PI * 2; s.add(new T.BoxGeometry(0.44, 0.36, 0.05).rotateY(Math.PI / 2 - a).translate(Math.cos(a) * 0.9, 0.6, Math.sin(a) * 0.9), i % 3 ? PALE : FOIL, 30) }
  // the golden record, on the side of it, for whoever finds it
  s.add(new T.CylinderGeometry(0.22, 0.22, 0.05, 24).rotateX(Math.PI / 2).translate(0, 0.6, 0.95), FOIL, 30)
  s.add(new T.CylinderGeometry(0.05, 0.05, 0.07, 10).rotateX(Math.PI / 2).translate(0, 0.6, 0.96), AMBER, 30)
  // where it feels which way the magnets of the galaxy point: 43 feet of rods
  lattice(s, [-0.7, 0.8, 0.4], [-9.6, 3.2, 5.6], 0.13, 26)
  // the arm with the cameras
  lattice(s, [0.8, 0.7, 0], [2.9, 0.9, 0], 0.12, 6)
  box(s, 3.2, 0.9, 0, 0.6, 0.5, 0.7, PALE)
  s.add(new T.CylinderGeometry(0.13, 0.13, 0.9, 12).rotateZ(Math.PI / 2).translate(3.5, 1.3, 0.2), WHITE, 30)
  s.add(new T.CylinderGeometry(0.1, 0.1, 0.5, 12).rotateZ(Math.PI / 2).translate(3.4, 1.3, -0.2), DARK, 30)
  // and the other one, with what keeps it warm
  bar(s, [-0.8, 0.6, -0.4], [-1.8, 0.6, -1], 0.08, PALE)
  for (let i = 0; i < 3; i++) s.add(new T.CylinderGeometry(0.2, 0.2, 0.52, 8).rotateX(Math.PI / 2).rotateY(Math.PI / 3).translate(-2 - i * 0.5, 0.6, -1.15 - i * 0.29), DARK, 30)
  // two whips to listen with
  for (const k of [-1, 1]) bar(s, [0.3, 0.9, k * 0.5], [3.6, 5.6, k * 7], 0.03, PALE)
}
function pioneer(s: Solid) {
  dish(s, 2.74, 0.2, WHITE)
  s.add(new T.CylinderGeometry(0.71, 0.71, 0.36, 6).translate(0, 0.5, 0), FOIL, 20)
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4
    const at = (r: number, y = 0.5): T.Vector3Tuple => [Math.cos(a) * r, y, Math.sin(a) * r]
    if (i) { for (const o of [-0.12, 0.12]) bar(s, at(0.7, 0.5 + o), at(3, 0.5 + o), 0.05, PALE); for (const r of [3.1, 3.5]) s.add(new T.CylinderGeometry(0.17, 0.17, 0.3, 6).translate(...at(r)), DARK, 20) } else { bar(s, at(0.7), at(6.6), 0.04, PALE); s.add(new T.BoxGeometry(0.2, 0.2, 0.2).translate(...at(6.6)), WHITE, 30) }
  }
  // the plate with the drawing of us
  s.add(new T.BoxGeometry(0.3, 0.2, 0.03).translate(0, 0.52, 0.66), FOIL, 30)
}
const MODELS: Record<CraftId, (s: Solid) => void> = {
  voyager1: voyager,
  voyager2: voyager,
  pioneer10: pioneer,
  pioneer11: pioneer,
  // a grand piano wrapped in gold
  newhorizons(s) {
    dish(s, 2.1, -0.2, WHITE)
    const flat = new T.Shape([[-1, -0.75], [0.9, -0.4], [0.9, 0.4], [-1, 0.75]].map(([x, y]) => new T.Vector2(x, y)))
    s.add(new T.ExtrudeGeometry(flat, { depth: 0.7, bevelEnabled: false }).rotateX(-Math.PI / 2), FOIL, 30)
    s.add(new T.CylinderGeometry(0.2, 0.2, 1.1, 8).rotateZ(Math.PI / 2).translate(1.5, 0.3, 0), DARK, 20)
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; s.add(new T.BoxGeometry(1, 0.22, 0.03).translate(1.5, 0.3, 0).applyMatrix4(new T.Matrix4().makeTranslation(0, 0.3 + Math.cos(a) * 0.26, Math.sin(a) * 0.26).multiply(new T.Matrix4().makeRotationX(a)).multiply(new T.Matrix4().makeTranslation(0, -0.3, 0))), DARK, 30) }
    turned(s, new T.CylinderGeometry(0.14, 0.14, 0.5, 10), -0.4, 0.9, 0.3, PALE)
    box(s, -0.6, 0.85, -0.25, 0.4, 0.3, 0.4, PALE)
  },
  // it holds its shield to the sun, which is down from here
  parker(s) {
    s.add(new T.CylinderGeometry(1.15, 1.15, 0.115, 24).translate(0, -1, 0), WHITE, 30)
    s.add(new T.CylinderGeometry(1.12, 1.12, 0.03, 24).translate(0, -0.92, 0), DARK, 30)
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; bar(s, [Math.cos(a) * 0.85, -0.92, Math.sin(a) * 0.85], [Math.cos(a) * 0.48, 0.1, Math.sin(a) * 0.48], 0.05, PALE) }
    s.add(new T.CylinderGeometry(0.5, 0.5, 1.4, 6).translate(0, 0.8, 0), FOIL, 20)
    for (const k of [-1, 1]) panel(s, [k * 0.95, 0.25, 0], [0.65, 0.5 * k, 0], [0, 0, 0.7], [3, 3], NAVY, BLUE)
    for (let i = 0; i < 4; i++) { const a = ((i + 0.5) / 4) * Math.PI * 2; bar(s, [Math.cos(a) * 0.9, -0.8, Math.sin(a) * 0.9], [Math.cos(a) * 2.6, -0.2, Math.sin(a) * 2.6], 0.035, PALE) }
    bar(s, [0, 1.5, 0], [0, 3.6, 0], 0.05, PALE)
    box(s, 0, 2.6, 0, 0.16, 0.16, 0.16, WHITE)
  },
  juno(s) {
    s.add(new T.CylinderGeometry(1.7, 1.7, 1.2, 6), FOIL, 20)
    box(s, 0, 0.95, 0, 0.9, 0.7, 0.9, PALE)
    dish(s, 2.5, -0.75, WHITE)
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2
      const [u, w]: T.Vector3Tuple[] = [[Math.cos(a), 0, Math.sin(a)], [-Math.sin(a), 0, Math.cos(a)]]
      for (let j = 0; j < 4; j++) if (i || j < 3) panel(s, u.map((v) => v * (3.1 + j * 2.2)) as T.Vector3Tuple, u.map((v) => v * 2.1) as T.Vector3Tuple, w.map((v) => v * 2.7) as T.Vector3Tuple, [3, 4], NAVY, BLUE)
      bar(s, u.map((v) => v * 1.6) as T.Vector3Tuple, u.map((v) => v * 2.1) as T.Vector3Tuple, 0.2, GRAY)
      if (!i) { bar(s, u.map((v) => v * 8.6) as T.Vector3Tuple, u.map((v) => v * 10.6) as T.Vector3Tuple, 0.3, PALE); s.add(new T.BoxGeometry(0.4, 0.4, 1.2).translate(10.6, 0, 0), WHITE, 30) }
    }
    // three little figures of metal, who came along for the view
    for (const z of [-0.25, 0, 0.25]) { box(s, 0.6, 1.4, z, 0.1, 0.2, 0.1, PALE); turned(s, new T.CylinderGeometry(0.05, 0.05, 0.09, 8), 0.6, 1.55, z, PALE) }
  },
  // a small open car, with somebody who has been out for a drive for years
  roadster(s) {
    const red = c('#c22b2b')
    const deck = [[-1.95, 0.35], [-1.9, 0.72], [-0.9, 0.86], [-0.75, 0.8], [0.55, 0.8], [0.75, 0.84], [1.7, 0.66], [1.97, 0.45], [1.95, 0.25], [-1.9, 0.25]].map(([x, y]) => new T.Vector2(x, y))
    s.add(new T.ExtrudeGeometry(new T.Shape(deck), { depth: 1.66, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 }).translate(0, 0, -0.83), red, 30)
    box(s, -0.1, 0.84, 0, 1.15, 0.06, 1.36, DARK)
    for (const z of [-0.36, 0.36]) { box(s, -0.6, 1.02, z, 0.18, 0.5, 0.5, DARK); box(s, -0.6, 1.33, z, 0.14, 0.16, 0.3, DARK) }
    for (const x of [-1.25, 1.22]) for (const z of [-0.86, 0.86]) {
      s.add(new T.CylinderGeometry(0.33, 0.33, 0.2, 18).rotateX(Math.PI / 2).translate(x, 0.33, z), DARK, 30)
      s.add(new T.CylinderGeometry(0.2, 0.2, 0.22, 10).rotateX(Math.PI / 2).translate(x, 0.33, z), PALE, 30)
    }
    s.triangles([[0.72, 0.84, -0.7], [0.72, 0.84, 0.7], [0.4, 1.2, 0.6], [0.72, 0.84, -0.7], [0.4, 1.2, 0.6], [0.4, 1.2, -0.6]], c('#9fd4e0'))
    s.line([0.72, 0.84, -0.7], [0.72, 0.84, 0.7], [0.4, 1.2, 0.6], [0.4, 1.2, -0.6], [0.72, 0.84, -0.7])
    for (const z of [-0.6, 0.6]) box(s, 1.86, 0.55, z, 0.16, 0.14, 0.26, WHITE)
    // one hand at the wheel, one arm over the door
    box(s, -0.42, 1.08, 0.36, 0.28, 0.52, 0.42, WHITE)
    turned(s, new T.SphereGeometry(0.17, 12, 10), -0.4, 1.5, 0.36, WHITE)
    turned(s, new T.SphereGeometry(0.13, 12, 10), -0.32, 1.51, 0.36, DARK)
    bar(s, [-0.38, 1.24, 0.16], [0.2, 1.06, 0.3], 0.11, WHITE)
    bar(s, [-0.38, 1.24, 0.56], [-0.1, 1, 0.86], 0.11, WHITE)
    s.add(new T.TorusGeometry(0.16, 0.025, 6, 16).rotateY(Math.PI / 2 - 0.3).translate(0.26, 1.06, 0.36), DARK, 60)
  },
  // it flies along x, and the long beam lies across
  iss(s) {
    for (const [y, z] of [[1.4, 0], [-1.4, 1.4], [-1.4, -1.4]] as const) bar(s, [z, y + 5, -48], [z, y + 5, 48], 0.5, PALE)
    for (let i = -16; i < 16; i++) {
      const [a, b] = [i * 3, (i + 1) * 3]
      bar(s, [0, 6.4, a], [1.4, 3.6, b], 0.26, GRAY)
      bar(s, [0, 6.4, a], [-1.4, 3.6, b], 0.26, GRAY)
      bar(s, [1.4, 3.6, a], [-1.4, 3.6, b], 0.26, GRAY)
    }
    for (const z of [-48, -34, 34, 48]) for (const side of [-1, 1]) wing(s, [side * 19.5, 5, z], 'x', 34, 11.5, AMBER, c('#f0b862'))
    // what gets rid of the heat
    for (const z of [-13, 13]) panel(s, [-9, 5, z], [13, 0, 0], [0, 0, 7], [6, 2], WHITE, PALE)
    room(s, [-36, 0, 0], [-23, 0, 0], 4.1, c('#cfd2c4'))
    room(s, [-22.5, 0, 0], [-10, 0, 0], 4.1, c('#dcdccf'))
    room(s, [-9.6, 0, 0], [-4.2, 0, 0], 4.5, WHITE, 1)
    room(s, [-3.8, 0, 0], [4.8, 0, 0], 4.3, WHITE)
    room(s, [5.2, 0, 0], [12, 0, 0], 4.5, WHITE, 1)
    room(s, [8.6, 0, 2.4], [8.6, 0, 13.6], 4.4, WHITE)
    room(s, [8.6, 0, -2.4], [8.6, 0, -9.4], 4.5, WHITE)
    room(s, [-7, 0, 2.4], [-7, 0, 8], 4.5, WHITE, 1)
    room(s, [-7, 0, -2.4], [-7, 0, -8.8], 4.5, WHITE, 1)
    wing(s, [-29, 0, 9], 'x', 4, 13, BLUE, NAVY)
    wing(s, [-29, 0, -9], 'x', 4, 13, BLUE, NAVY)
    // the window everybody takes pictures from
    turned(s, new T.CylinderGeometry(1.5, 0.9, 1.5, 7), -7, -2.9, -5.6, PALE)
    turned(s, new T.CylinderGeometry(0.88, 0.8, 0.1, 7), -7, -3.7, -5.6, c('#9fe0f0'))
    // the arm, and somebody at the end of it who is meant to be working
    bar(s, [3, 2.2, 1], [9, 9, 5], 0.5, WHITE)
    bar(s, [9, 9, 5], [16, 7.5, 9], 0.5, WHITE)
    box(s, 16.4, 7.4, 9, 1.4, 0.2, 1.4, GRAY)
    walker(s, 16.4, 7.5, 9)
  },
  tiangong(s) {
    room(s, [-9, 0, 0], [7.6, 0, 0], 4.2, WHITE, 3)
    turned(s, new T.SphereGeometry(1.5, 12, 9), 9, 0, 0, WHITE)
    room(s, [9, 0, 1.4], [9, 0, 19], 4.2, WHITE, 3)
    room(s, [9, 0, -1.4], [9, 0, -19], 4.2, WHITE, 3)
    for (const z of [-24, 24]) for (const y of [-1, 1]) wing(s, [9, y * 15.5, z], 'y', 27, 4.6, c('#8d6b9c'), c('#6f5384'))
    for (const z of [-20.5, 20.5]) bar(s, [9, 0, z - 2 * Math.sign(z)], [9, 0, z + 5 * Math.sign(z)], 1, PALE)
    for (const z of [-1, 1]) wing(s, [-5.5, 0, z * 8.5], 'x', 3.4, 12, BLUE, NAVY)
    room(s, [10.6, 0, 0], [19, 0, 0], 3, PALE)
    box(s, -2, 2.2, 0, 3, 0.3, 0.9, RED)
    walker(s, 4, 2.1, 0)
  },
  hubble(s) {
    turned(s, new T.CylinderGeometry(1.5, 1.5, 7.6, 18).rotateZ(Math.PI / 2), 2.4, 0, 0, PALE)
    turned(s, new T.CylinderGeometry(2.1, 2.1, 5, 18).rotateZ(Math.PI / 2), -3.9, 0, 0, c('#c9cdd0'))
    turned(s, new T.CylinderGeometry(1.35, 1.35, 0.1, 18).rotateZ(Math.PI / 2), 6.25, 0, 0, DARK)
    for (const x of [-5.5, -3, -1.4, 1, 3.4]) turned(s, new T.CylinderGeometry(x < -1.2 ? 2.16 : 1.56, x < -1.2 ? 2.16 : 1.56, 0.14, 18).rotateZ(Math.PI / 2), x, 0, 0, FOIL)
    // the lid, which has been open since 1990
    s.add(new T.CylinderGeometry(1.5, 1.5, 0.14, 18).rotateZ(-0.5).translate(7.3, 2.4, 0), PALE, 40)
    for (const z of [-1, 1]) {
      bar(s, [-0.6, 0, z * 1.4], [-0.6, 0, z * 3], 0.2, GRAY)
      panel(s, [-0.6, 0, z * 4.4], [7.1, 0, 0], [0, 0, 2.6], [6, 3], NAVY, BLUE)
      bar(s, [0, 0, 0], [0, z * 3.6, 0], 0.12, GRAY)
      turned(s, new T.CylinderGeometry(0.65, 0.2, 0.3, 12), 0, z * 3.7, 0, FOIL)
    }
  },
  chandra(s) {
    turned(s, new T.CylinderGeometry(1.1, 1.5, 8, 14).rotateZ(Math.PI / 2), 0.5, 0, 0, c('#c7ccd2'))
    box(s, -4.6, 0, 0, 2.4, 3, 3, FOIL)
    turned(s, new T.CylinderGeometry(2, 2, 1.8, 8).rotateZ(Math.PI / 2), 5, 0, 0, FOIL)
    s.add(new T.CylinderGeometry(1.7, 1.7, 0.16, 16).rotateZ(-0.7).translate(6.8, 1.9, 0), WHITE, 40)
    for (const z of [-1, 1]) {
      bar(s, [5, 0, z * 1.8], [5, 0, z * 3], 0.2, GRAY)
      panel(s, [5, 0, z * 6.3], [2.2, 0, 0], [0, 0, 6.6], [2, 6], NAVY, BLUE)
    }
  },
  // up is away from the sun: the shade below, the mirrors in its dark
  webb(s) {
    const kite = (y: number, k: number): T.Vector3Tuple[] => [[10.4, 0], [5.4, 6.8], [-6, 6.4], [-10.6, 0], [-6, -6.4], [5.4, -6.8]].map(([x, z]) => [x * k, y + Math.abs(z) * 0.02 * k, z * k])
    const tones = ['#e7c3e0', '#dcb0d8', '#cfa0d2', '#c391cb', '#efe3f0'].map(c)
    tones.forEach((tone, i) => {
      const p = kite(-i * 0.42, 1 - i * 0.012)
      for (let n = 1; n < 5; n++) s.triangles([p[0], p[n], p[n + 1]], tone)
      s.line(...p, p[0])
    })
    box(s, 0, -2.6, 0, 3.4, 1.3, 3.4, FOIL)
    panel(s, [3.6, -2.8, 0], [4.2, 0, 0], [0, 0, 2.4], [5, 2], NAVY, BLUE)
    bar(s, [0, 0, 0], [-0.6, 3.4, 0], 0.7, DARK)
    // eighteen six-sided mirrors, around where the nineteenth would be
    const R = 0.74
    for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) {
      if (Math.abs(q + r) > 2 || (!q && !r)) continue
      const [z, y] = [R * 1.52 * q, 4.4 + R * Math.sqrt(3) * 1.02 * (r + q / 2)]
      s.add(new T.CylinderGeometry(R, R, 0.14, 6).rotateY(Math.PI / 6).rotateZ(Math.PI / 2).translate(0.06 * (q * q + r * r + q * r), y, z), (q + r * 2) % 3 ? FOIL : c('#f2cb62'), 40)
    }
    const eye: T.Vector3Tuple = [6.8, 4.4, 0]
    for (const [y, z] of [[7.6, 0], [2, 2.6], [2, -2.6]] as const) bar(s, [0.2, y, z], eye, 0.12, DARK)
    s.add(new T.CylinderGeometry(0.42, 0.42, 0.2, 10).rotateZ(Math.PI / 2).translate(...eye), FOIL, 40)
  },
  gps(s) {
    box(s, 0, 0, 0, 2.2, 1.9, 2.2, FOIL)
    for (let i = 0; i < 12; i++) turned(s, new T.CylinderGeometry(0.14, 0.2, 0.7, 7), -0.7 + (i % 4) * 0.47, -1.3, -0.5 + Math.floor(i / 4) * 0.5, WHITE)
    for (const z of [-1, 1]) { bar(s, [0, 0, z * 1.1], [0, 0, z * 2.2], 0.16, GRAY); panel(s, [0, 0, z * 5], [2, 0, 0], [0, 0, 5.6], [2, 6], NAVY, BLUE) }
  },
  starlink(s) {
    box(s, 0, 0, 0, 2.8, 0.22, 1.5, PALE)
    for (const x of [-0.9, 0, 0.9]) box(s, x, -0.14, 0, 0.7, 0.06, 1.2, WHITE)
    bar(s, [0, 0, 0.6], [0, 0.7, 0.6], 0.12, GRAY)
    panel(s, [0, 5, 0.6], [2.8, 0, 0], [0, 8.6, 0], [2, 10], NAVY, BLUE)
  },
  // a wheel that is older than the wheel, with everything on it that anybody has ever needed on a long drive
  layover(s) {
    const [red, teal, cream, gold, ink] = ['#d5402f', '#2f8f8c', '#efe6d2', '#ffb84a', '#23202b'].map(c)
    s.add(new T.TorusGeometry(96, 13, 12, 44).rotateX(Math.PI / 2), cream, 26)
    s.add(new T.TorusGeometry(96, 13.6, 6, 44).rotateX(Math.PI / 2).scale(1, 0.32, 1), teal, 26)
    for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2; box(s, Math.cos(a) * 109, 3.4, Math.sin(a) * 109, 3, 3, 3, i % 3 ? gold : ink) }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; bar(s, [Math.cos(a) * 20, 0, Math.sin(a) * 20], [Math.cos(a) * 86, 0, Math.sin(a) * 86], 7, i % 2 ? PALE : GRAY) }
    s.add(new T.CylinderGeometry(24, 30, 34, 20), cream, 26)
    s.add(new T.CylinderGeometry(25, 25, 5, 20).translate(0, 5, 0), red, 26)
    s.add(new T.SphereGeometry(23, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 17, 0), teal, 26)
    turned(s, new T.CylinderGeometry(9, 15, 40, 12), 0, -34, 0, GRAY)
    // the sign, which can be read from half the way to the earth: an arrow, and what one wants to know
    bar(s, [0, 38, 0], [0, 118, 0], 4, PALE)
    const flat = new T.Shape([[-46, 74], [22, 74], [22, 62], [52, 88], [22, 114], [22, 102], [-46, 102]].map(([x, y]) => new T.Vector2(x, y)))
    s.add(new T.ExtrudeGeometry(flat, { depth: 5, bevelEnabled: false }).translate(0, 0, -2.5), red, 20)
    const stroke = (a: [number, number], b: [number, number]) => { for (const z of [-3.4, 3.4]) bar(s, [z > 0 ? a[0] : -24 - a[0], a[1], z], [z > 0 ? b[0] : -24 - b[0], b[1], z], 3, cream) }
    for (const [x, all] of [[-38, [[0, 0, 0, 16], [0, 16, 10, 16], [0, 8, 8, 8], [0, 0, 10, 0]]], [-20, [[0, 0, 6, 16], [6, 16, 12, 0], [3, 6, 9, 6]]], [-1, [[0, 16, 12, 16], [6, 16, 6, 0]]]] as const) for (const [p, q, u, v] of all) stroke([x + p, 80 + q], [x + u, 80 + v])
    // who is in: a tanker, somebody's camper, and the one that never left
    room(s, [128, 0, -20], [128, 0, 26], 16, GRAY, 3)
    bar(s, [109, 0, 0], [122, 0, 0], 6, gold)
    room(s, [-124, 0, -9], [-124, 0, 9], 11, FOIL, 1)
    bar(s, [-109, 0, 0], [-119, 0, 0], 5, gold)
    room(s, [-52, 0, -138], [56, 0, -138], 24, cream, 6)
    for (const x of [-24, 0]) turned(s, new T.CylinderGeometry(4, 5, 12, 12), x, 16, -138, red)
    bar(s, [0, 0, -109], [0, 0, -128], 7, gold)
  },
  teapot(s) {
    const china = c('#7fc4c0')
    const side = [[0, -1.6], [1.2, -1.6], [2, -0.8], [2.25, 0], [1.9, 0.9], [1.15, 1.45], [0, 1.45]].map(([x, y]) => new T.Vector2(x, y))
    s.add(new T.LatheGeometry(side, 20), china, 32)
    s.add(new T.CylinderGeometry(0.35, 1.2, 0.4, 16).translate(0, 1.6, 0), WHITE, 32)
    turned(s, new T.SphereGeometry(0.3, 10, 8), 0, 2.05, 0, RED)
    bar(s, [1.8, -0.5, 0], [3, 0.4, 0], 0.7, china)
    bar(s, [2.9, 0.3, 0], [3.5, 1.4, 0], 0.5, china)
    s.add(new T.TorusGeometry(1.05, 0.2, 8, 16, Math.PI * 1.15).rotateZ(Math.PI * 0.42).translate(-1.9, 0.05, 0), china, 60)
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; turned(s, new T.SphereGeometry(0.22, 8, 6), Math.cos(a) * 2.16, 0.1, Math.sin(a) * 2.16, i % 2 ? WHITE : FOIL) }
  },
}
/** Everything that was built and flies by itself. Each is drawn once somebody is close enough to see its shape. */
export function startFleet(space: T.Object3D) {
  const made = new Map<CraftId, T.Group>()
  const [up, ahead, side, m] = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Matrix4()]
  // ---------- the ones without a name ----------
  /** Of each: how it leans, where it crosses the equator, how far along it was at the start of the century, all in radians; how high, and how many times a day it goes around. */
  type Dot = { lean: number; node: number; from: number; km: number; rounds: number }
  let all: Dot[] = SWARMS.flatMap((w, n) => Array.from({ length: w.planes * w.each }, (_, at) => {
    const [i, j] = [Math.floor(at / w.each), at % w.each]
    // neighbors are a little ahead of each other, or they would all meet over the equator
    return { lean: (w.lean * Math.PI) / 180, node: (i / w.planes) * Math.PI * 2 + n * 0.4, from: ((j + (i * 0.37) % 1) / w.each) * Math.PI * 2, km: w.km, rounds: 1 / w.days }
  }))
  const g = new T.BufferGeometry()
  const fill = () => {
    g.setAttribute('position', new T.Float32BufferAttribute(all.flatMap((d) => [d.lean, d.node, 0]), 3))
    g.setAttribute('shell', new T.Float32BufferAttribute(all.map((d) => d.km), 1))
  }
  fill()
  const uniforms = { eye: { value: new T.Vector3() }, unit: { value: 1 }, much: { value: 0 }, big: { value: 2 } }
  const dots = new T.Points(g, still(new T.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
      uniform vec3 eye; uniform float unit; uniform float big;
      attribute float shell; varying float on;
      void main() {
        float a = position.z, n = position.y, i = position.x;
        vec3 p = shell * vec3(cos(a) * cos(n) - sin(a) * cos(i) * sin(n), sin(a) * sin(i), -(cos(a) * sin(n) + sin(a) * cos(i) * cos(n)));
        vec3 to = p - eye;
        float d = length(to);
        // the earth is in the way of about half of them
        float along = -dot(eye, to) / d;
        bool behind = along > 0.0 && along < d && dot(eye, eye) - along * along < 6371.0 * 6371.0;
        on = behind ? 0.0 : mix(0.95, 0.4, smoothstep(300.0, 9000.0, d));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(to / d * min(d / unit, 600.0), 1.0);
        gl_PointSize = big * mix(1.7, 1.0, smoothstep(100.0, 3000.0, d));
      }`,
    fragmentShader: 'uniform float much; varying float on; void main() { if (on <= 0.0 || length(gl_PointCoord - 0.5) > 0.5) discard; gl_FragColor = vec4(0.82, 0.95, 1.0, on * much); }',
  })))
  dots.frustumCulled = false
  dots.quaternion.setFromAxisAngle(new T.Vector3(1, 0, 0), (-23.44 * Math.PI) / 180)
  const back = dots.quaternion.clone().invert()
  space.add(dots)
  return {
    /** from: where one looks from, in kilometers from the middle of the earth. unit: kilometers to one of space's own. much: how dark the sky is. */
    swarm(eyes: T.PerspectiveCamera, from: V3, unit: number, days: number, much: number, tall: number) {
      dots.visible = much > 0.3
      if (!dots.visible) return
      dots.position.copy(eyes.position)
      uniforms.eye.value.set(...from).applyQuaternion(back)
      uniforms.unit.value = unit
      uniforms.much.value = much
      uniforms.big.value = Math.max(1.6, tall / 420)
      const at = g.getAttribute('position') as T.BufferAttribute
      // worked out here and not on the card, which can't tell one second of this century from the next
      all.forEach((d, i) => at.setZ(i, d.from + ((days * d.rounds) % 1) * Math.PI * 2))
      at.needsUpdate = true
    },
    /** Has them fly where they really are, by what radar said. Those that are nearly round are drawn as if they were. */
    real(seen: Elements[], days: number) {
      if (!seen.length) return
      const rad = Math.PI / 180
      all = seen.map((e) => {
        const { km, days: round, track } = trackOf(e, days)
        return { lean: track.lean * rad, node: track.node * rad, from: (track.low + track.from) * rad - ((days / round) % 1) * Math.PI * 2, km, rounds: 1 / round }
      })
      fill()
    },
    /** meter: how long one is there. from: the way from what it goes around, and from the sun. */
    put(id: CraftId, at: T.Vector3, meter: number, seen: boolean, from: V3, sun: V3) {
      let o = made.get(id)
      if (!seen) return void (o && (o.visible = false))
      if (!o) {
        o = thing(MODELS[id])
        made.set(id, o)
        space.add(o)
      }
      o.visible = true
      o.position.copy(at)
      o.scale.setScalar(meter)
      // on its belly over the earth, and Webb with its back to the sun
      up.set(...(id === 'webb' ? sun : from)).normalize()
      if (id === 'teapot' || id === 'roadster') up.set(0.35, 1, 0.2).normalize()
      ahead.set(0, 1, 0).cross(up).normalize()
      side.copy(ahead).cross(up)
      o.quaternion.setFromRotationMatrix(m.makeBasis(ahead, up, side))
    },
    dispose() {
      for (const o of made.values()) scrap(o)
      scrap(dots)
    },
  }
}
