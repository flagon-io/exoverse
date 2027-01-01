/** What the chores are done with, and on: drawn like the guns are, with round edges and ink around all of it. In feet, and every one of them stands on the ground at 0. */
import * as T from 'three'
import { c, type Cut, type Metal, swung } from '@/scene/things/guns/kit'
import { deep, hem, loft, skinOf } from '@/engine/paint/clay'
import { teeth } from '@/game/hands/raking'

const [ORANGE, DARK, SOFT, STEEL, CREAM] = ['#f0803c', '#3a3d4b', '#5a5f70', '#c6ccd6', '#f3ead6'].map(c)

/** Runs on gas, in theory. It lies on its tank, its nose to the front. */
function blower(m: Metal) {
  const up = (all: Cut[], by: number): Cut[] => all.map(([f, u, r]) => [f, u + by, r])
  // the tank, with what is left in it, and its cap
  m.cut(up(swung([[-0.62, 0], [-0.1, -0.04], [0.32, 0.04], [0.36, 0.24], [0.1, 0.34], [-0.5, 0.34], [-0.7, 0.2]]), 0.06), 0.3, CREAM)
  m.cut(up(swung([[-0.56, 0.02], [-0.1, 0], [0.26, 0.06], [0.28, 0.12], [-0.62, 0.12]]), 0.06), 0.306, c('#e8b23a'))
  m.wheel([[0, 0], [0.11, 0], [0.12, 0.03], [0.12, 0.09], [0.1, 0.12], [0, 0.12]], DARK, [0.29, 0.26, -0.42], 14)
  // the engine under its hood, and a stripe on it
  m.cut(up(swung([[-0.86, 0.42], [-0.8, 0.98], [-0.4, 1.2], [0.1, 1.16], [0.4, 0.92], [0.44, 0.52], [0.1, 0.34], [-0.6, 0.32]]), 0.04), 0.36, ORANGE)
  m.cut(up([[-0.8, 0.62], [0.42, 0.62], [0.42, 0.72], [-0.82, 0.72]], 0.04), 0.368, CREAM)
  // the fan on one side: a dark ring, and slats across it
  m.wheel([[0.44, 0.3], [0.46, 0.4], [0.4, 0.45], [0.35, 0.42], [0.35, 0.36], [0, 0.36]], DARK, [0, 0.76, 0.02], 26)
  for (let i = -3; i <= 3; i++) { const h = Math.sqrt(0.35 ** 2 - (i * 0.09) ** 2); m.box([0.03, 0.035, h * 2], [0.4, 0.76 + i * 0.09, 0.02], SOFT) }
  // the cord on the other, that one pulls and pulls
  m.wheel([[0, -0.46], [0.24, -0.46], [0.3, -0.42], [0.32, -0.34]], DARK, [0, 0.76, -0.1], 22)
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; m.box([0.02, 0.05, 0.13], [-0.465, 0.76 + Math.sin(a) * 0.15, -0.1 + Math.cos(a) * 0.15], SOFT, [a, 0, 0]) }
  m.hose([[-0.42, 1.02, -0.3], [-0.5, 1.12, -0.42], [-0.46, 1.1, -0.55]], 0.018, CREAM)
  m.rod([-0.58, 1.12, -0.58], [-0.34, 1.12, -0.58], 0.045, DARK)
  // the plug, which is older than the house: a boot, a wire, a bit of white
  m.turn([[0, 0], [0.05, 0], [0.05, 0.1], [0.032, 0.12], [0.032, 0.2], [0, 0.2]], c('#fffdf5'), [0.12, 1.06], 12)
  m.hose([[0.12, 1.06, 0.02], [0.14, 1.2, -0.08], [0.2, 1.16, -0.3], [0.24, 0.98, -0.42]], 0.026, c('#d5402f'))
  m.drop(0.075, [0.12, 1.07, 0.0], c('#d5402f'), [1, 1, 1.3])
  // the handle, a loop from the back to the front, with something soft around it and a trigger under it
  m.hose([[0, 1.02, -0.72], [0, 1.4, -0.72], [0, 1.56, -0.42], [0, 1.55, 0.04], [0, 1.34, 0.26], [0, 1.02, 0.3]], 0.075, DARK, { sides: 12, steps: 40 })
  m.hose([[0, 1.55, -0.44], [0, 1.575, -0.2], [0, 1.55, 0.02]], 0.098, SOFT, { sides: 12, steps: 14 })
  m.cut([[-0.12, 1.47], [0.02, 1.47], [0.0, 1.34], [-0.05, 1.34]], 0.035, ORANGE)
  // the pipe: a collar, two pieces, and a mouth that is wide and flat
  const y = 0.74
  m.turn([[0.24, 0.34], [0.27, 0.38], [0.27, 0.5], [0.23, 0.54]], DARK, [0, y])
  m.turn([[0.205, 0.5], [0.185, 1.32], [0, 1.32]], DARK, [0, y])
  m.turn([[0.21, 1.2], [0.225, 1.23], [0.225, 1.36], [0.205, 1.39]], ORANGE, [0, y])
  m.turn([[0.175, 1.36], [0.15, 1.96], [0, 1.96]], DARK, [0, y])
  const mouth = new T.CylinderGeometry(0.15, 0.17, 0.52, 20, 3, true)
  const p = mouth.getAttribute('position')
  for (let i = 0; i < p.count; i++) { const k = 0.5 + p.getY(i) / 0.52; p.setX(i, p.getX(i) * (1 + k * 0.75)); p.setZ(i, p.getZ(i) * (1 - k * 0.42)) }
  m.hard(mouth.rotateX(-Math.PI / 2).translate(0, y, -2.2), ORANGE, 40)
  m.hard(new T.CircleGeometry(0.15, 20).scale(1.66, 0.55, 1).rotateY(Math.PI).translate(0, y, -2.4), c('#1d1526'), null)
}
/** It leans on whatever is behind it, teeth up. */
function rake(m: Metal) {
  m.put({ y: 0.38 }, () => teeth(m))
}
/** Dirty, all of it: somebody has eaten off it. A plate with what was left, its rim a little higher than its middle. */
function dinner(m: Metal, r: number, y: number, color: string, left?: string) {
  const k = c(color)
  m.hard(new T.LatheGeometry([[0, 0], [r * 0.6, 0], [r * 0.68, 0.015], [r, 0.062], [r * 0.985, 0.078], [r * 0.7, 0.036], [0, 0.03]].map(([q, h]) => new T.Vector2(q, h)), 34).translate(0, y, 0), k, 40)
  m.hard(new T.RingGeometry(r * 0.8, r * 0.88, 34).rotateX(-Math.PI / 2).translate(0, y + 0.062, 0), deep(k, 0.72), null)
  if (!left) return
  // sauce, wiped around with a bit of bread
  const s = c(left)
  for (const [x, z, w, d] of [[-0.06, 0.05, 0.13, 0.08], [0.04, -0.03, 0.1, 0.1], [0.12, 0.07, 0.05, 0.035], [-0.12, -0.08, 0.04, 0.05]]) m.drop(1, [x, y + 0.034, z], s, [w, 0.012, d], 14)
}
/** What one eats soup out of. */
function deepDish(m: Metal, r: number, y: number, color: string, left: string) {
  m.hard(new T.LatheGeometry([[0, 0], [r * 0.5, 0], [r * 0.54, 0.03], [r * 0.86, 0.14], [r, 0.26], [r * 0.95, 0.275], [r * 0.8, 0.16], [0, 0.07]].map(([q, h]) => new T.Vector2(q, h)), 32).translate(0, y, 0), c(color), 40)
  m.hard(new T.CircleGeometry(r * 0.72, 28).rotateX(-Math.PI / 2).translate(0, y + 0.13, 0), c(left), null)
}
/** A glass: thick at the bottom, pale, with a ring where the juice was. */
function glass(m: Metal, r: number, high: number, tint: string, left: string) {
  m.hard(new T.LatheGeometry([[0, 0], [r * 0.82, 0], [r, high], [r * 0.92, high], [r * 0.78, 0.06], [0, 0.05]].map(([q, h]) => new T.Vector2(q, h)), 24), c(tint), 60)
  m.hard(new T.CylinderGeometry(r * 0.875, r * 0.835, 0.07, 24, 1, true).translate(0, 0.13, 0), c(left), null)
  m.hard(new T.CircleGeometry(r * 0.8, 24).rotateX(-Math.PI / 2).translate(0, 0.1, 0), c(left), null)
}
/** Along x, its handle to the right and its head at the left. spoon: or else a fork. */
function cutlery(m: Metal, spoon: boolean) {
  m.hose([[-0.1, 0.02, 0], [0.08, 0.035, 0], [0.3, 0.02, 0]], 0.014, STEEL, { sides: 8, steps: 12 })
  if (spoon) return void m.drop(1, [-0.17, 0.022, 0], STEEL, [0.085, 0.022, 0.052], 14)
  m.box([0.07, 0.016, 0.082], [-0.12, 0.02, 0], STEEL)
  for (const z of [-0.033, -0.011, 0.011, 0.033]) m.box([0.11, 0.014, 0.011], [-0.2, 0.024, z], STEEL)
}
/** Three plates, not quite on top of each other, a bowl on them and a fork. */
function plates(m: Metal) {
  dinner(m, 0.4, 0, '#f3ead6')
  m.put({ x: 0.03, y: 0.05, z: -0.02 }, () => dinner(m, 0.4, 0, '#7cc8ff'))
  m.put({ x: -0.02, y: 0.1, z: 0.02, turn: [0.03, 0.4, 0.02] }, () => dinner(m, 0.4, 0, '#f3ead6', '#c9472f'))
  m.put({ x: -0.1, y: 0.13, z: -0.08 }, () => deepDish(m, 0.22, 0, '#e8b23a', '#d9804a'))
  m.put({ x: 0.13, y: 0.155, z: 0.17, turn: [0, 0.5, 0.06] }, () => cutlery(m, false))
}
/** Two glasses and a mug. */
function glasses(m: Metal) {
  m.put({ x: -0.2, z: 0.02 }, () => glass(m, 0.125, 0.46, '#cfeaf2', '#f0a03c'))
  m.put({ x: 0.06, z: -0.2 }, () => glass(m, 0.115, 0.3, '#d8f0dd', '#f3ead6'))
  m.put({ x: 0.14, z: 0.12, turn: [0, 0.5, 0] }, () => mug('#e0503f')(m))
}
/** A bowl with the spoon still in it on a small plate, and a cup on its side, as it fell. */
function cereal(m: Metal) {
  dinner(m, 0.33, 0, '#35b8ae')
  m.put({ y: 0.035 }, () => { deepDish(m, 0.24, 0, '#f3ead6', '#fff6e2'); for (const [i, k] of ['#e0503f', '#e8b23a', '#7ac74f', '#e8b23a'].entries()) m.drop(0.03, [Math.sin(i * 2.1) * 0.1, 0.135, Math.cos(i * 2.1) * 0.09], c(k), [1, 0.5, 1], 9) })
  m.put({ x: 0.1, y: 0.23, z: -0.05, turn: [0, 0.6, 0.42] }, () => cutlery(m, true))
  m.put({ x: 0.38, y: 0.115, z: 0.25, turn: [0, 0.7, Math.PI / 2] }, () => glass(m, 0.115, 0.3, '#ff9fb4', '#ffd3dc'))
}
const mug = (color: string) => (m: Metal) => {
  const k = c(color)
  const cup = new T.LatheGeometry([[0, 0], [0.13, 0], [0.155, 0.03], [0.17, 0.2], [0.172, 0.37], [0.16, 0.385], [0.145, 0.37], [0.143, 0.3]].map(([r, y]) => new T.Vector2(r, y)), 26)
  m.hard(cup, k, 60)
  m.hard(new T.CircleGeometry(0.144, 24).rotateX(-Math.PI / 2).translate(0, 0.29, 0), c('#4a2c1c'), null)
  m.add(new T.TorusGeometry(0.098, 0.03, 9, 20, Math.PI * 1.16).rotateZ(-Math.PI * 0.58).translate(0.155, 0.2, 0), k)
  // what ran down, and dried there
  m.hard(new T.CylinderGeometry(0.1735, 0.1735, 0.05, 26, 1, true).translate(0, 0.33, 0), deep(k, 0.78), null)
  m.drop(0.028, [-0.09, 0.22, 0.147], c('#4a2c1c'), [1, 2.2, 0.5], 8)
}
type V = [x: number, y: number, z: number]
const line = (m: Metal, points: V[]) => m.ink(points)
/** Somewhere along a few corners, softly. */
const along = (points: [number, number][]) => { const way = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal'); return (t: number): [number, number] => { const p = way.getPoint(t); return [p.x, p.z] } }

/** Full, and full of things with corners. Tied with its own red ribbon, and a peel that didn't make it in. */
/** What the leaf blower lies on where nothing else is free: a crate of boards, two feet high. */
function crate(m: Metal) {
  const [WOOD, EDGE] = [c('#d9a463'), c('#b47c42')]
  m.box([2.6, 1.72, 1.4], [0, 0.98, 0], c('#8a5a30'))
  for (const y of [0.32, 0.8, 1.28, 1.72]) {
    for (const z of [-0.74, 0.74]) m.box([2.7, 0.36, 0.08], [0, y, z], WOOD)
    for (const x of [-1.32, 1.32]) m.box([0.08, 0.36, 1.4], [x, y, 0], WOOD)
  }
  for (const x of [-1.32, 1.32]) for (const z of [-0.76, 0.76]) m.box([0.2, 1.9, 0.14], [x, 0.95, z], EDGE)
  m.box([2.8, 0.1, 1.64], [0, 1.95, 0], WOOD)
}
function trash(m: Metal) {
  const bag = c('#474d5e')
  const [N, ROWS] = [66, 34]
  // what pushes from the inside: where around it, how high, how far, and how wide
  const pokes = [[0.5, 0.42, 0.13, 0.3], [1.9, 0.72, 0.1, 0.26], [3.1, 0.3, 0.14, 0.34], [4.2, 0.62, 0.13, 0.28], [5.4, 0.36, 0.1, 0.3], [2.5, 1.02, 0.07, 0.24], [5.9, 0.94, 0.08, 0.24]]
  const body = along([[0.56, 0], [0.83, 0.1], [0.9, 0.36], [0.82, 0.72], [0.62, 1.04], [0.36, 1.28], [0.15, 1.43], [0.1, 1.5]])
  const pleat = (a: number) => Math.cos(a * 9 + Math.sin(a * 2) * 0.9)
  const on = (a: number, v: number, off = 0): V => {
    const [r, y] = body(v)
    let k = r + off
    for (const [b, h, by, wide] of pokes) { const d = Math.atan2(Math.sin(a - b), Math.cos(a - b)) * 0.8; const w = Math.hypot(d, y - h) / wide; if (w < 1) k += by * (1 - w) }
    k += pleat(a) * 0.05 * Math.max(0, Math.min(1, (y - 0.55) / 0.5)) * Math.min(1, r / 0.2)
    // it has sagged to one side
    return [Math.sin(a) * k + 0.06 * y, y, Math.cos(a) * k * 0.94]
  }
  m.add(skinOf(N, ROWS, (u, v) => on(-u * Math.PI * 2, v)), bag)
  // folds, that run down from the knot between the bulges
  for (let i = 0; i < 9; i++) {
    // in a valley of the pleats
    let a = ((i + 0.5) / 9) * Math.PI * 2
    const low = 0.52 + ((i * 7) % 5) * 0.05
    line(m, Array.from({ length: 13 }, (_, j) => on(a + Math.sin(j * 0.5 + i) * 0.02, 0.97 - (0.97 - low) * (j / 12), 0.012)))
  }
  // where the light falls on it: two strokes, as a comic would
  for (const [a, from, to, wide] of [[0.95, 0.3, 0.6, 0.075], [1.16, 0.38, 0.52, 0.04], [3.75, 0.34, 0.55, 0.06], [5.0, 0.42, 0.6, 0.05]]) m.add(skinOf(3, 12, (u, v) => { const t = from + (to - from) * v; const w = wide * Math.sin(Math.PI * v); return on(a - (u - 0.5) * 2 * w, t, 0.014) }, false), c('#9aa4bb'))
  // the ribbon, its bow, and what is left of the bag above it
  m.add(new T.TorusGeometry(0.135, 0.05, 10, 22).rotateX(Math.PI / 2).translate(0.09, 1.5, 0), c('#ff5a4a'))
  for (const k of [-1, 1]) {
    m.add(new T.TorusGeometry(0.13, 0.032, 8, 20).scale(1.35, 0.8, 1).rotateZ(k * 0.5).translate(k * 0.17, 0.02, 0).rotateY(0.5).translate(0.13, 1.37, 0.2), c('#ff5a4a'))
    m.hose([[0.14, 1.47, -0.18], [0.14 + k * 0.1, 1.36, -0.3], [0.14 + k * 0.17, 1.2, -0.42]], 0.03, c('#ff5a4a'), { steps: 10 })
  }
  m.drop(0.062, [0.13, 1.43, -0.18], c('#e04434'))
  const frill = (off: number) => (u: number, v: number): V => { const a = -u * Math.PI * 2; const r = 0.115 + v * 0.26 + off + Math.cos(a * 6 + 0.6) * 0.075 * v; return [Math.sin(a) * r + 0.1, 1.5 + v * (0.34 + Math.sin(a * 3) * 0.05) - v * v * 0.05, Math.cos(a) * r] }
  m.add(skinOf(48, 6, frill(0)), bag).add(skinOf(48, 6, (u, v) => frill(-0.012)(1 - u, v)), deep(bag, 0.7))
  line(m, Array.from({ length: 49 }, (_, i) => frill(0)(i / 48, 1)))
  for (let i = 0; i < 6; i++) line(m, Array.from({ length: 5 }, (_, j) => frill(0.008)((i + 0.4) / 6, j / 4)))
  // the peel, over its shoulder
  const [peel, inside] = [c('#ffd23f'), c('#fff2c0')]
  const [px, py, pz] = on(0.35, 0.6, 0.05)
  for (const [i, a] of [0.2, 1.75, 3.3, 4.9].entries()) {
    const at = (t: number, side: number): V => {
      const [r, w] = [t * (0.46 + (i % 2) * 0.06), 0.105 * Math.sin(Math.PI * Math.min(0.97, 0.22 + t * 0.78))]
      const [x, z] = [px + Math.sin(a) * r + Math.cos(a) * w * side, pz + Math.cos(a) * r - Math.sin(a) * w * side]
      // lies on the bag, wherever that is
      const angle = Math.atan2(x - 0.06 * py, z / 0.94)
      const far = Math.hypot(x - 0.06 * py, z / 0.94)
      let y = 0.04
      for (let v = 0.98; v > 0.02; v -= 0.012) { const q = on(angle, v); if (Math.hypot(q[0] - 0.06 * q[1], q[2] / 0.94) >= far) { y = q[1]; break } }
      return [x, Math.max(0.04, y) + 0.05 + 0.05 * (1 - t) - Math.abs(side) * 0.02, z]
    }
    m.add(skinOf(4, 10, (u, v) => at(v, u * 2 - 1), false), i % 2 ? inside : peel).add(skinOf(4, 10, (u, v) => { const q = at(v, 1 - u * 2); return [q[0], q[1] - 0.025, q[2]] }, false), peel)
    line(m, [...Array.from({ length: 9 }, (_, j) => at(j / 8, -1)), ...Array.from({ length: 9 }, (_, j) => at(1 - j / 8, 1))])
  }
  m.hose([[px, py + 0.08, -pz], [px + 0.02, py + 0.18, -pz], [px + 0.07, py + 0.25, -pz]], 0.035, c('#8a6a2a'), { steps: 6 })
}

/** Everything that somebody has taken off this week, in the order in which they did. One can tell what each of them is. */
function laundry(m: Metal) {
  // how high the heap is, there
  const heap = (x: number, z: number) => {
    const r = Math.hypot(x / 1.02, z / 0.92)
    const dome = r >= 1 ? 0 : 0.66 * (1 - r ** 2.6) ** 1.1
    return dome + (dome > 0 ? Math.sin(x * 7 + z * 3) * Math.sin(z * 6 - x * 2) * 0.05 * Math.min(1, dome * 4) : 0)
  }
  /** A piece of cloth, let fall: between a left and a right edge, and so far above whatever else lies there. */
  const fall = (left: [number, number][], right: [number, number][], lift: number, color: string, { bands, wave = 0.018, turn = 0, at = [0, 0], n = 14, rows = 22 }: { bands?: [from: number, to: number, color: string][]; wave?: number; turn?: number; at?: [number, number]; n?: number; rows?: number } = {}) => {
    const [l, r, s, k] = [along(left), along(right), Math.sin(turn), Math.cos(turn)]
    const on = (u: number, v: number, off = 0): V => {
      const [a, b] = [l(v), r(v)]
      const [x, z] = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
      const [p, q] = [x * k + z * s + at[0], z * k - x * s + at[1]]
      return [p, heap(p, q) + lift + (Math.sin(u * 11 + v * 5) + Math.sin(v * 13 - u * 4)) * wave + off, q]
    }
    const skin = (from: number, to: number, off: number, paint: string) => m.add(skinOf(n, Math.max(2, Math.round(rows * (to - from))), (u, v) => on(u, from + (to - from) * v, off), false), c(paint))
    skin(0, 1, 0, color)
    for (const [from, to, paint] of bands ?? []) skin(from, to, 0.008, paint)
    // its thickness, all around
    const rim = [...Array.from({ length: rows }, (_, i): [number, number] => [0, i / rows]), ...Array.from({ length: n }, (_, i): [number, number] => [i / n, 1]), ...Array.from({ length: rows }, (_, i): [number, number] => [1, 1 - i / rows]), ...Array.from({ length: n }, (_, i): [number, number] => [1 - i / n, 0])]
    m.add(skinOf(rim.length, 1, (u, v) => { const [a, b] = rim[Math.round(u * rim.length) % rim.length]; const p = on(a, b); return [p[0], v ? p[1] : Math.max(0, p[1] - 0.09), p[2]] }), deep(c(color), 0.82))
    line(m, [...rim, rim[0]].map(([a, b]) => on(a, b, 0.012)))
    return { on, crease: (...way: [number, number][]) => line(m, way.flatMap(([u, v], i) => (i ? Array.from({ length: 6 }, (_, j): V => { const [a, b] = way[i - 1]; return on(a + (u - a) * ((j + 1) / 6), b + (v - b) * ((j + 1) / 6), 0.014) }) : [on(u, v, 0.014)]))) }
  }
  // the bottom of it, that nobody has seen since Tuesday
  m.add(skinOf(40, 12, (u, v) => { const a = -u * Math.PI * 2; const [x, z] = [Math.sin(a) * (1 - v) * 1.02, Math.cos(a) * (1 - v) * 0.92]; return [x, heap(x, z), z] }), c('#8b7fc7'))
  for (let i = 0; i < 11; i++) { const a = i * 0.571 + 0.2; line(m, Array.from({ length: 8 }, (_, j): V => { const r = 1 - (j / 7) * (0.3 + (i % 3) * 0.12); const b = a + Math.sin(j * 0.6 + i) * 0.07; const [x, z] = [Math.sin(b) * r * 1.02, Math.cos(b) * r * 0.92]; return [x, heap(x, z) + 0.012, z] })) }
  // a towel
  const towel = fall([[-0.36, -0.75], [-0.4, 0], [-0.34, 0.8]], [[0.34, -0.8], [0.36, 0], [0.4, 0.74]], 0.05, '#f6efe0', { turn: 1.05, at: [-0.42, -0.34], bands: [[0.08, 0.13, '#35b8ae'], [0.16, 0.19, '#35b8ae'], [0.81, 0.84, '#35b8ae'], [0.87, 0.92, '#35b8ae']] })
  towel.crease([0.3, 0.3], [0.36, 0.5], [0.3, 0.7])
  // jeans: one leg to the front, one leg wherever
  const denim = { wave: 0.022, at: [0.28, 0.02] as [number, number], turn: 0.5 }
  const right = fall([[0.0, -0.42], [0.02, 0], [0.12, 0.5], [0.2, 1.08]], [[0.36, -0.42], [0.4, 0], [0.45, 0.45], [0.5, 1.0]], 0.09, '#4a72b8', { ...denim, bands: [[0.93, 1, '#8fb0de']] })
  const leg = fall([[-0.36, -0.42], [-0.42, 0], [-0.62, 0.42], [-0.98, 0.78]], [[0.02, -0.42], [0.0, 0], [-0.2, 0.55], [-0.68, 1.02]], 0.1, '#4a72b8', { ...denim, bands: [[0.93, 1, '#8fb0de']] })
  fall([[-0.38, -0.5], [-0.37, -0.45], [-0.37, -0.4]], [[0.38, -0.5], [0.38, -0.45], [0.37, -0.4]], 0.125, '#3b5c98', { ...denim, rows: 3 })
  right.crease([0.5, 0.1], [0.5, 0.86]); leg.crease([0.25, 0.42], [0.7, 0.46]); leg.crease([0.35, 0.5], [0.8, 0.53]); right.crease([0.2, 0.36], [0.62, 0.42])
  // a shirt on top of all of it, face down, as one is on a Sunday
  const shirt = { at: [-0.16, 0.1] as [number, number], turn: -0.55, wave: 0.02 }
  fall([[-0.3, -0.42], [-0.52, -0.3], [-0.72, -0.1]], [[-0.3, -0.12], [-0.44, -0.04], [-0.58, 0.12]], 0.15, '#e0503f', { ...shirt, rows: 10, bands: [[0.86, 1, '#fff6e0']] })
  fall([[0.3, -0.12], [0.44, -0.02], [0.56, 0.16]], [[0.3, -0.42], [0.54, -0.28], [0.74, -0.04]], 0.15, '#e0503f', { ...shirt, rows: 10, bands: [[0.86, 1, '#fff6e0']] })
  const front = fall([[-0.3, -0.42], [-0.3, 0], [-0.34, 0.5]], [[0.3, -0.42], [0.31, 0], [0.32, 0.54]], 0.165, '#e0503f', { ...shirt, bands: [[0.36, 0.45, '#fff6e0'], [0.52, 0.61, '#fff6e0']] })
  fall([[-0.13, -0.44], [-0.09, -0.36], [-0.03, -0.32]], [[0.13, -0.44], [0.09, -0.36], [0.03, -0.32]], 0.18, '#9c2f28', { ...shirt, rows: 6, wave: 0 })
  front.crease([0.24, 0.98], [0.3, 0.7]); front.crease([0.7, 0.97], [0.64, 0.76])
  // the socks: one on the pile, one that got away. They are not a pair
  const sock = (way: V[], color: string, end: string) => {
    m.hose(way.map(([x, y, z]) => [x, y, -z]), 0.085, c(color), { sides: 12, steps: 20 })
    m.drop(0.09, [way.at(-1)![0], way.at(-1)![1], -way.at(-1)![2]], c(end), [1, 0.95, 1])
    m.drop(0.092, [way[0][0], way[0][1], -way[0][2]], c(end), [1, 0.95, 1])
  }
  sock([[-0.98, 0.09, 0.42], [-1.14, 0.09, 0.56], [-1.22, 0.09, 0.72], [-1.1, 0.09, 0.84], [-0.96, 0.09, 0.86]], '#fffdf5', '#3f8f63')
  const top = heap(0.36, -0.4) + 0.24
  sock([[0.2, heap(0.2, -0.52) + 0.2, -0.52], [0.36, top, -0.44], [0.52, heap(0.52, -0.36) + 0.22, -0.36], [0.64, heap(0.64, -0.2) + 0.2, -0.2]], '#ffc53d', '#8b5fc7')
}
function hubcap(m: Metal) {
  m.hard(new T.LatheGeometry([[0, 0.02], [0.7, 0.02], [0.74, 0.06], [0.7, 0.13], [0.6, 0.13], [0.52, 0.09], [0.3, 0.16], [0.2, 0.26], [0, 0.28]].map(([r, y]) => new T.Vector2(r, y)), 36), STEEL, 40)
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; m.hard(new T.CylinderGeometry(0.055, 0.055, 0.02, 12).scale(1.7, 1, 1).rotateZ(-0.2).translate(0.42, 0.135, 0).rotateY(a), DARK, null) }
  m.hard(new T.CylinderGeometry(0.1, 0.12, 0.05, 6).translate(0, 0.29, 0), ORANGE)
}
/** Its lights: one is red, and that is the whole problem. */
function router(m: Metal) {
  const white = c('#f6f0e2')
  m.add(loft([[0.03, 0.4, 0.25], [0.05, 0.47, 0.32], [0.15, 0.47, 0.32], [0.19, 0.42, 0.27]], { soft: 6, sides: 28 }), white)
  m.ink(hem([0.05, 0.47, 0.32], { soft: 6, sides: 28 }), hem([0.17, 0.445, 0.295], { soft: 6, sides: 28 }))
  for (const [x, z] of [[-0.3, -0.18], [0.3, -0.18], [-0.3, 0.18], [0.3, 0.18]]) m.drop(0.045, [x, 0.035, -z], DARK)
  for (let i = -3; i <= 3; i++) m.box([0.022, 0.012, 0.26], [i * 0.07, 0.192, -0.04], deep(white, 0.62))
  for (const k of [-1, 1]) m.put({ x: k * 0.37, y: 0.15, z: 0.28, turn: [0, 0, -k * 0.16] }, () => { m.hard(new T.CylinderGeometry(0.045, 0.045, 0.12, 12).translate(0, 0.02, 0), DARK, 40); m.hard(new T.CylinderGeometry(0.026, 0.036, 0.72, 10).translate(0, 0.42, 0), DARK, 40); m.drop(0.03, [0, 0.78, 0], DARK) })
  for (const [i, color] of ['#7dff62', '#ff4a3d', '#7dff62', '#5a5f70'].entries()) m.box([0.055, 0.045, 0.03], [-0.17 + i * 0.113, 0.105, 0.325], c(color))
  m.hose([[0.1, 0.1, -0.3], [0.12, 0.06, -0.46], [0.3, 0.03, -0.52], [0.44, 0.03, -0.4]], 0.022, c('#35b8ae'), { steps: 18 })
}
/** Somebody else eats out of this one. */
function bowl(m: Metal) {
  const teal = c('#35b8ae')
  m.hard(new T.LatheGeometry([[0.4, 0], [0.42, 0.02], [0.335, 0.2], [0.31, 0.225], [0.28, 0.2], [0.25, 0.1], [0, 0.09]].map(([r, y]) => new T.Vector2(r, y)), 32), teal, 40)
  // a bone on its side, for whoever can't read
  m.put({ y: 0.105, z: -0.392, turn: [0.42, 0, 0] }, () => { m.box([0.13, 0.04, 0.02], [0, 0, 0], CREAM); for (const k of [-1, 1]) for (const j of [-1, 1]) m.drop(0.03, [k * 0.075, j * 0.021, 0], CREAM, [1, 1, 0.5], 9) })
  for (let i = 0; i < 24; i++) { const [a, r] = [i * 2.4, Math.sqrt(i / 24) * 0.21]; m.drop(0.036, [Math.sin(a) * r, 0.135 - r * 0.08, Math.cos(a) * r], c(i % 3 ? '#a8693a' : '#c98a4e'), [1, 0.75, 1], 7) }
}
/** A hose of tin, in a coil. */
function hose(m: Metal) {
  const way = Array.from({ length: 44 }, (_, i): [number, number, number] => { const a = i * 0.36; return [Math.cos(a) * (0.62 - (i > 34 ? (i - 34) * -0.03 : 0)), 0.23 + i * 0.0145, Math.sin(a) * 0.62] })
  m.hose(way, 0.2, c('#c9d2da'), { sides: 14, steps: 150 })
  // its rings
  const line = new T.CatmullRomCurve3(way.map(([x, y, f]) => new T.Vector3(x, y, -f)))
  const { normals, binormals } = line.computeFrenetFrames(74)
  for (let i = 0; i <= 74; i++) { const p = line.getPointAt(i / 74); const g = new T.TorusGeometry(0.2, 0.024, 6, 14).applyMatrix4(new T.Matrix4().makeBasis(normals[i], binormals[i], line.getTangentAt(i / 74)).setPosition(p)); m.add(g, c('#9aa5b2')) }
  for (const v of [0, 1]) { const [p, d] = [line.getPointAt(v), line.getTangentAt(v)]; m.add(new T.CylinderGeometry(0.235, 0.235, 0.16, 18).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d)).translate(p.x, p.y, p.z), ORANGE) }
}
/** It squeaks when one looks at it. */
function board(m: Metal) {
  const top: [number, number][] = [[-2, -0.56], [-2, 0.56], [0.7, 0.6], [1.5, 0.46], [2.05, 0.2], [2.16, 0], [2.05, -0.2], [1.5, -0.46], [0.7, -0.6]]
  const plate = (grow: number, y: number, high: number, color: T.Color) => { const s = new T.Shape(swung(top.map(([a, b]) => [a * (1 + grow * 0.4), b * (1 + grow)]), 5).map(([a, b]) => new T.Vector2(b, a))); m.hard(new T.ExtrudeGeometry(s, { depth: high, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0), color, 60) }
  plate(0.05, 2.9, 0.07, STEEL)
  plate(0.07, 2.96, 0.11, c('#7ec4cf'))
  for (const [x, z] of [[-0.25, -1.3], [0.22, -0.9], [-0.2, -0.4], [0.26, 0.1], [-0.22, 0.6], [0.2, 1.1], [-0.05, 1.6], [0.02, -1.65]]) m.drop(0.075, [x, 3.07, z], c('#fff6e0'), [1, 0.12, 1], 10)
  for (const k of [-1, 1]) { m.rod([k * 0.2, 2.88, k * 1.15], [k * 0.2, 0.09, -k * 1.15], 0.05, SOFT); m.rod([-0.46, 0.08, -k * 1.15], [0.46, 0.08, -k * 1.15], 0.055, SOFT); for (const x of [-0.46, 0.46]) m.drop(0.085, [x, 0.08, -k * 1.15], DARK) }
  m.drop(0.07, [0, 1.48, 0], ORANGE)
  // the iron, on its heel
  m.put({ y: 3.08, z: 1.45, turn: [0, 0.3, 0] }, () => { m.cut([[-0.3, 0], [0.34, 0], [0.3, 0.1], [-0.28, 0.12]], 0.17, STEEL); m.cut([[-0.28, 0.1], [0.28, 0.1], [0.05, 0.26], [-0.26, 0.28]], 0.14, c('#d5402f')); m.hose([[0, 0.24, -0.22], [0, 0.44, -0.2], [0, 0.42, 0.06], [0, 0.24, 0.12]], 0.045, DARK, { steps: 14 }) })
}
/** A flashlight and two rings of pipe: what lies at the back of every garage. */
function odds(m: Metal) {
  m.put({ y: 0.19, x: 0.06, z: 0.02, turn: [0, 0.35, 0] }, () => {
    m.wheel([[0, -0.86], [0.24, -0.86], [0.28, -0.82], [0.28, -0.7], [0.17, -0.48], [0.155, -0.44], [0.155, 0.42], [0.17, 0.44], [0.17, 0.52], [0.13, 0.56], [0, 0.56]], c('#ffc53d'), [0, 0.09, 0], 24)
    m.wheel([[0, -0.875], [0.22, -0.875], [0.22, -0.84]], c('#fff8d8'), [0, 0.09, 0], 20)
    m.wheel([[0.285, -0.83], [0.295, -0.8], [0.295, -0.72], [0.27, -0.7]], DARK, [0, 0.09, 0], 24)
    for (const x of [-0.24, -0.1, 0.04, 0.18, 0.32]) m.wheel([[0.156, x - 0.03], [0.17, x - 0.02], [0.17, x + 0.02], [0.156, x + 0.03]], DARK, [0, 0.09, 0], 20)
    m.box([0.16, 0.05, 0.08], [-0.36, 0.26, 0], c('#d5402f'))
  })
  for (const [x, z, r] of [[0.5, 0.5, 0.2], [0.04, 0.58, 0.15]]) { m.add(new T.TorusGeometry(r, 0.07, 10, 26).rotateX(Math.PI / 2).translate(x, 0.07, z), STEEL); for (let i = 0; i < 6; i++) { const a = i * 1.047; m.box([0.05, 0.08, 0.07], [x + Math.cos(a) * (r + 0.055), 0.07, -(z + Math.sin(a) * (r + 0.055))], SOFT, [0, -a, 0]) } }
}
function chalk(m: Metal) {
  m.wheel([[0, -0.31], [0.05, -0.31], [0.08, -0.28], [0.092, 0.2], [0, 0.2]], c('#fffdf5'), [0, 0.1, 0], 14)
  m.wheel([[0.1, 0.02], [0.108, 0.04], [0.108, 0.3], [0.09, 0.32], [0, 0.32]], c('#35b8ae'), [0, 0.1, 0], 16)
  for (const [x, z, r] of [[-0.42, 0.06, 0.03], [-0.36, -0.09, 0.02], [-0.5, -0.02, 0.016]]) m.gem(r, [x, 0.02, z], c('#fffdf5'))
}
/** One leaf, flat, with its tip to the front: of a maple, or of something plainer. */
const MAPLE: [number, number][] = [[0, -0.5], [0.04, -0.2], [0.26, -0.26], [0.22, -0.1], [0.46, 0.1], [0.27, 0.12], [0.3, 0.32], [0.12, 0.24], [0, 0.56], [-0.12, 0.24], [-0.3, 0.32], [-0.27, 0.12], [-0.46, 0.1], [-0.22, -0.1], [-0.26, -0.26], [-0.04, -0.2]]
const PLAIN: [number, number][] = [[0, -0.52], [0.05, -0.36], [0.2, -0.16], [0.24, 0.06], [0.14, 0.32], [0, 0.54], [-0.14, 0.32], [-0.24, 0.06], [-0.2, -0.16], [-0.05, -0.36]]
/** Raked together once, by the wind. Nobody has counted them, but they are all there. */
function leaves(m: Metal) {
  let n = 41
  const roll = () => { n = (n * 16807) % 2147483647; return n / 2147483647 }
  const high = (r: number) => 0.62 * Math.max(0, 1 - (r / 1.32) ** 2) ** 0.8
  m.add(skinOf(22, 7, (u, v) => { const a = -u * Math.PI * 2; const r = (1 - v) * 1.2; return [Math.sin(a) * r, Math.max(0, high(r) - 0.05), Math.cos(a) * r] }), c('#8f4a20'))
  const paints = ['#e8a02c', '#d5522f', '#f0c040', '#c9702f', '#b5482a', '#dd7f2e', '#9a5a2a'].map(c)
  for (let i = 0; i < 120; i++) {
    const [a, r] = [i * 2.39996 + roll() * 0.5, Math.sqrt((i + 0.5) / 120) * (i > 104 ? 1.72 : 1.36)]
    const [size, turn, maple] = [0.34 + roll() * 0.2, roll() * 6.28, roll() < 0.55]
    // it lies on the slope, or nearly, and its two halves are folded a little
    const steep = Math.atan2(high(Math.max(0, r - 0.1)) - high(r + 0.1), 0.2) + (roll() - 0.5) * 0.7
    const at = new T.Matrix4().makeTranslation(Math.sin(a) * r, high(r) + 0.035 + roll() * 0.05, Math.cos(a) * r).multiply(new T.Matrix4().makeRotationY(a)).multiply(new T.Matrix4().makeRotationX(steep)).multiply(new T.Matrix4().makeRotationY(turn)).scale(new T.Vector3(size, size, size))
    const fold = 0.25 + roll() * 0.5
    const line_ = (maple ? MAPLE : PLAIN).map(([x, z]): V => { const p = new T.Vector3(x, Math.abs(x) * fold, -z).applyMatrix4(at); return [p.x, Math.max(0.02, p.y), p.z] })
    const mid = new T.Vector3(0, 0.02, 0).applyMatrix4(at)
    mid.y = Math.max(0.02, mid.y)
    const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(line_.flatMap((q, k) => [mid.x, mid.y, mid.z, ...q, ...line_[(k + 1) % line_.length]]), 3))
    g.computeVertexNormals()
    m.add(g, paints[Math.floor(roll() * paints.length)])
    // ink around every one of them, and from a few steps away there is nothing but ink
    if (i % 4 === 0) line(m, [...line_, line_[0]])
  }
}
/** By the name of the prop in chores.ts. */
export const WARE: Partial<Record<string, (m: Metal) => void>> = { blower, crate, rake, trash, laundry, hubcap, router, bowl, hose, board, odds, chalk, leaves, dish0: plates, dish1: glasses, dish2: cereal }
