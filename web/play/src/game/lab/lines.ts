/**
 * The three lines from the thin spots, each as what it is: the line out is strands that end on a reel, water is a glass pipe with a gauge and a spout, power is a thick cable on insulators with a
 * needle. They come down the wall into the cabinet next to the machine, and from there to the Still, where one is plugged in, one opened and one switched on. None of it is drawn like another.
 */
import * as T from 'three'
import type { Corner, Solid } from '@/engine/paint/solid'
import type { Point } from '@/rules/home/plan'
import { rect } from '@/rules/home/house'
import { THIN, type Thin } from '@/rules/story/taps'
import { board, lit } from '@/game/places/towns'
import { bar, thing } from '@/scene/space/surface'
import { box, type Pile } from '@/scene/kit/kit'
import { ease, paint, rad, run, tube } from './labkit'

/** In the colors that they have everywhere: what talks, what is wet, what is hot. */
export const LINES: Record<Thin, { color: string; name: string; /** What one does with it at the Still. */ act: string; done: string }> = {
  loud: { color: '#5cc8ff', name: 'The line out', act: 'E: plug in the line out', done: 'The line out. Plugged in' },
  wet: { color: '#5ce0b0', name: 'Water', act: 'E: open the water', done: 'Water. Open' },
  hot: { color: '#ff9a4a', name: 'Power', act: 'E: throw the switch. Power', done: 'Power. On' },
}
const [NAVY, INK, STEEL, GRAY, GOLD, CREAM, DARK, CLAY] = ['#3a4478', '#1d1a2e', '#aeb9c9', '#5f6a8a', '#e0a549', '#f1e6cf', '#5b6488', '#e9dfd0'].map(paint)
const color = (k: Thin) => paint(LINES[k].color)
/** From the front, a round thing on a wall. */
const disc = (q: Solid, x: number, y: number, z: number, r: number, d: number, c: T.Color) => q.add(new T.CylinderGeometry(r, r, d, 22).rotateX(Math.PI / 2).translate(x, y, z), c, 40)
const [HIGH, LOW, BACK] = [14.6, 6.65, -0.35]
const FIBER = [-0.24, -0.12, 0, 0.12, 0.24]

/** The cabinet on the wall, and what comes down to it. */
export function buildRack(paintwork: Pile, rack: T.Group, [x0, z0]: Point, turn: number) {
  const X: Record<Thin, number> = { loud: -1.25, wet: 0, hot: 1.25 }
  const both = (k: Thin, draw: (q: Solid, c: T.Color) => void) => { const [on, off] = [lit((q) => draw(q, color(k))), thing((q) => draw(q, DARK))]; rack.add(on, off); return { on, off } }
  paintwork.put((q) => {
    box(q, -1.9, 0, -0.7, 3.8, 2.6, 1.4, NAVY); box(q, -2.1, 2.6, -0.9, 4.2, 0.35, 1.8, GOLD); box(q, -1.9, 2.95, -0.7, 3.8, 3.4, 0.6, CREAM); box(q, -2.1, 6.35, -0.8, 4.2, 0.3, 1, GOLD)
    // the strands are held by combs, and end on a reel
    for (const y of [6.75, 9.4, 12, 14.6]) box(q, X.loud - 0.42, y, BACK - 0.14, 0.84, 0.16, 0.28, STEEL)
    disc(q, X.loud, 4.5, -0.02, 0.58, 0.1, GRAY); disc(q, X.loud, 4.5, 0.5, 0.2, 0.16, GOLD); bar(q, [X.loud, 4.5, -0.1], [X.loud, 4.5, 0.5], 0.2, STEEL)
    // the pipe has collars, a gauge, and a spout over a glass
    for (const y of [6.75, 10.4, 14.6]) q.add(new T.CylinderGeometry(0.42, 0.42, 0.22, 16).translate(X.wet, y, BACK), INK, 40)
    disc(q, X.wet, 5.12, -0.06, 0.4, 0.1, INK); disc(q, X.wet, 5.12, 0, 0.32, 0.06, CREAM)
    q.add(tube([[X.wet, 4.45, -0.1], [X.wet, 4.4, 0.36], [X.wet, 4.05, 0.42]], 0.12, 8), STEEL, 80)
    // the cable stands off the wall on insulators, as something does that nobody should touch
    q.add(new T.CylinderGeometry(0.17, 0.17, HIGH - LOW, 14).translate(X.hot, (HIGH + LOW) / 2, BACK), INK, 60)
    for (const y of [7.1, 9.6, 12.1, 14.5]) for (const [k, r] of [0.42, 0.34, 0.42].entries()) q.add(new T.CylinderGeometry(r, r, 0.13, 18).translate(X.hot, y + k * 0.16, BACK), CLAY, 40)
    box(q, X.hot - 0.5, 4.3, -0.1, 1, 1.1, 0.24, INK); box(q, X.hot - 0.41, 4.62, 0.12, 0.82, 0.68, 0.05, CREAM)
  }, x0, 0, z0, rad(-turn))

  const strands = both('loud', (q, c) => { for (const [i, u] of FIBER.entries()) q.add(tube([[X.loud + u, HIGH, BACK], [X.loud + u, 10.6, BACK + 0.05 * (i % 2)], [X.loud + u, LOW, BACK]], 0.045, 6), c, 90) })
  const pipe = both('wet', (q, c) => q.add(new T.CylinderGeometry(0.29, 0.29, 7.9, 16).translate(X.wet, 10.6, BACK), c, 90))
  // bands around the cable, which light up from the top down
  const bands = Array.from({ length: 6 }, (_, i) => both('hot', (q, c) => q.add(new T.CylinderGeometry(0.21, 0.21, 0.3, 14).translate(X.hot, 13.75 - i * 1.25, BACK), c, 60)))
  const words = FIBER.map((u) => { const o = lit((q) => q.add(new T.SphereGeometry(0.09, 8, 6).scale(1, 3.4, 1), paint('#eefaff'), 90)); o.position.x = X.loud + u; rack.add(o); return o })
  const drop = lit((q) => q.add(new T.SphereGeometry(0.4, 12, 9), color('wet').lerp(paint('#ffffff'), 0.6), 90))
  // what they have brought: turns on the reel, a glass that fills, a stone that grows
  const wound = lit((q) => { for (let i = 0; i < 4; i++) q.add(new T.TorusGeometry(0.24, 0.07, 6, 24).translate(0, 0, 0.09 + i * 0.1), color('loud'), 90) })
  wound.position.set(X.loud, 4.5, 0)
  const goo = lit((q) => q.add(new T.CylinderGeometry(0.33, 0.33, 1, 14).translate(0, 0.5, 0), color('wet'), 40))
  goo.position.set(X.wet, 2.96, 0.42)
  const stone = lit((q) => { q.add(new T.OctahedronGeometry(0.3).scale(0.8, 1.7, 0.8).translate(0, 0.45, 0), color('hot'), 10); q.add(new T.OctahedronGeometry(0.2).scale(0.8, 1.6, 0.8).rotateZ(-0.5).translate(0.26, 0.25, 0.05), color('hot'), 10) })
  stone.position.set(X.hot, 2.96, 0.36)
  const pointer = (x: number, y: number, z: number, l: number) => { const o = thing((q) => q.prism(rect(-0.03, -0.02, 0.06, 0.04), 0, l, paint('#c8463a'))); o.position.set(x, y, z); rack.add(o); return o }
  const [wetHand, hotHand] = [pointer(X.wet, 5.12, 0.05, 0.27), pointer(X.hot, 4.68, 0.19, 0.5)]
  rack.add(drop, wound, goo, stone)
  // what each of them is, as soon as it is there
  const names = THIN.map((k) => { const o = board(LINES[k].name, 0.42, '#1d1a2e', '#f1e6cf'); o.position.set(X[k], 5.98, 0.02); o.scale.multiplyScalar(0.8); rack.add(o); return { k, o } })
  return {
    /** Which lines are there, whether the lights are on, and how much each has brought, from 0 to 1. */
    tick(t: number, has: (k: Thin) => boolean, light: boolean, share: (k: Thin) => number) {
      const on = { loud: has('loud') && light, wet: has('wet') && light, hot: has('hot') && light }
      for (const { k, o } of names) o.visible = has(k)
      for (const [o, k] of [[strands, 'loud'], [pipe, 'wet']] as const) { o.on.visible = on[k]; o.off.visible = !on[k] }
      // somebody talks: short words, on one strand and then on another
      words.forEach((o, i) => { const k = (t * (0.7 + (i % 3) * 0.16) + i * 0.37) % 1.7; o.visible = on.loud && k < 1; o.position.set(o.position.x, HIGH - 0.4 - k * (HIGH - LOW - 0.8), BACK + 0.06) })
      drop.visible = on.wet
      drop.position.set(X.wet, 14.3 - ((t * 2.4) % 7.4), BACK)
      bands.forEach((b, i) => { b.on.visible = on.hot && (t * 1.6 - i * 0.12) % 1 < 0.72; b.off.visible = !b.on.visible })
      wetHand.rotation.z = has('wet') ? 0.5 + Math.sin(t * 1.3) * 0.12 : 2.2
      hotHand.rotation.z = has('hot') ? -0.45 + Math.sin(t * 31) * 0.03 : 0.75
      const n = { loud: share('loud'), wet: share('wet'), hot: share('hot') }
      wound.visible = n.loud > 0; wound.scale.set(0.95 + n.loud * 0.75, 0.95 + n.loud * 0.75, 1)
      goo.visible = n.wet > 0; goo.scale.y = 0.15 + n.wet * 0.8
      stone.visible = n.hot > 0; stone.scale.setScalar(0.45 + n.hot * 0.75)
    },
  }
}

/** Where they come out next to the Still, on the plan of the machine: a plug, a valve and a switch, in the order of the lines. */
export const HOOKS: Point[] = [[-15.4, 5.6], [-13.95, 5.6], [-12.5, 5.6]]
const EYE = 3.7
export function buildHooks(covered: Pile, hidden: T.Group, [sx, sz]: Point, done: (i: number) => boolean) {
  const way = (i: number, y = 1.5): Corner[] => { const [x, z] = HOOKS[i]; return [[x, y, z], [x, y, sz + 1.4], [sx - 1.6, y, sz + 1.4 - i * 0.5]] }
  const [a, b, c] = HOOKS
  const post = (q: Solid, [x, z]: Point, h: number) => box(q, x - 0.16, 0.55, z - 0.42, 0.32, h - 0.55, 0.3, GRAY)
  covered.put((q) => {
    // they come out of the wall, each through a collar
    for (const y of [6.4, 7.6, 8.8]) q.add(new T.CylinderGeometry(0.42, 0.42, 0.2, 18).rotateZ(Math.PI / 2).translate(-16.92, y, a[1]), INK, 40)
    // strands into the back of a panel with a socket; from there on along the floor
    for (const k of [-1, 0, 1]) q.add(tube([[-17.1, 6.4 + k * 0.14, a[1]], [-16.3, 6.2 + k * 0.14, a[1]], [a[0] + k * 0.12, 5.4, a[1]], [a[0] + k * 0.12, 4.5, a[1]]], 0.055, 6), color('loud'), 90)
    post(q, a, 3); box(q, a[0] - 0.55, 2.95, a[1] - 0.3, 1.1, 1.6, 0.5, NAVY); disc(q, a[0], EYE + 0.2, a[1] + 0.22, 0.3, 0.08, STEEL); disc(q, a[0], EYE + 0.2, a[1] + 0.25, 0.18, 0.08, INK)
    for (const k of [-1, 0, 1]) q.add(tube([[a[0] + k * 0.12, 3, a[1] - 0.1], [a[0] + k * 0.12, 0.75, a[1] - 0.1], [a[0] + 0.5, 0.65, sz + 2 + k * 0.12], [sx - 2.4, 0.65, sz + 1.6 + k * 0.12]], 0.055, 6), color('loud'), 90)
    // a pipe with a valve in it, and it is the only one
    run(q, [[-17.1, 7.6, b[1]], [b[0], 7.6, b[1]], ...way(1)], 0.2, color('wet'), INK)
    // a cable as thick as an arm, through a box with a switch
    const hot: Corner[] = [[-17.1, 8.8, c[1]], [c[0] - 0.6, 8.7, c[1]], [c[0], 8, c[1]], [c[0], 4.8, c[1]]]
    q.add(tube(hot, 0.17, 10), INK, 80)
    for (const y of [7.4, 6.6, 5.8]) q.add(new T.CylinderGeometry(0.21, 0.21, 0.22, 14).translate(c[0], y, c[1]), color('hot'), 60)
    post(q, c, 2.8); box(q, c[0] - 0.55, 2.7, c[1] - 0.3, 1.1, 2.2, 0.5, GRAY); box(q, c[0] - 0.42, 2.85, c[1] + 0.2, 0.84, 1.9, 0.05, CREAM)
    for (const k of [-1, 1]) { box(q, c[0] + k * 0.22 - 0.07, 4.2, c[1] + 0.25, 0.14, 0.34, 0.24, GOLD); box(q, c[0] + k * 0.22 - 0.07, 3, c[1] + 0.25, 0.14, 0.3, 0.24, GOLD) }
    q.add(tube([[c[0], 2.75, c[1] - 0.05], [c[0], 0.85, c[1] - 0.05], [c[0], 0.76, sz + 2.2], [sx - 1.2, 0.76, sz + 1.6]], 0.17, 10), INK, 80)
  })
  // the plug hangs on its cord, until it is in
  const plug = thing((q) => { q.add(new T.CylinderGeometry(0.2, 0.2, 0.55, 14).rotateX(Math.PI / 2).translate(0, 0, 0.3), color('loud'), 40); q.add(new T.CylinderGeometry(0.1, 0.1, 0.3, 10).rotateX(Math.PI / 2).translate(0, 0, -0.1), GOLD, 40); q.add(tube([[0, 0, 0.55], [0, -0.1, 0.85], [0.1, -0.7, 0.8], [0.3, -1, 0.35]], 0.07, 7), color('loud'), 90) })
  const wheel = thing((q) => { q.add(new T.TorusGeometry(0.55, 0.11, 8, 20), color('wet'), 60); for (let k = 0; k < 3; k++) { const at = k * 2.094; bar(q, [0, 0, 0], [Math.cos(at) * 0.54, Math.sin(at) * 0.54, 0], 0.11, color('wet')) } q.add(new T.SphereGeometry(0.17, 8, 6), GOLD, 90) })
  wheel.position.set(b[0], EYE, b[1] + 0.36)
  const lever = thing((q) => { for (const k of [-1, 1]) box(q, k * 0.22 - 0.05, 0, -0.05, 0.1, 1.25, 0.1, GOLD); box(q, -0.34, 1.2, -0.09, 0.68, 0.16, 0.18, GOLD); bar(q, [0, 1.3, 0], [0, 1.75, 0], 0.22, color('hot')) })
  lever.position.set(c[0], 3.14, c[1] + 0.38)
  const spark = lit((q) => { for (const [from, to] of [[[-0.12, 0.5], [0.1, 0.16]], [[0.1, 0.16], [-0.1, 0.1]], [[-0.1, 0.1], [0.12, -0.3]]] as const) bar(q, [from[0], from[1], 0], [to[0], to[1], 0], 0.08, paint('#fff0a8')) })
  spark.position.set(c[0], 4.4, c[1] + 0.62)
  hidden.add(plug, wheel, lever, spark)
  const now: number[] = HOOKS.map((_, i) => (done(i) ? 1 : 0))
  let flash = 0
  return {
    tick(dt: number) {
      const was = now[2]
      now.forEach((n, i) => (now[i] = ease(n, done(i) ? 1 : 0, i === 1 ? 3 : 9, dt)))
      const [p, w, l] = now
      plug.position.set(a[0] + (1 - p) * 0.05, EYE + 0.2 - (1 - p) * 0.95, a[1] + 0.36 + (1 - p) * 0.1)
      plug.rotation.x = (1 - p) * 1.1
      wheel.rotation.z = w * 5
      lever.rotation.x = (1 - l) * 1.25
      // it says so once, as it falls in
      if (was < 0.9 && l >= 0.9) flash = 0.35
      flash = Math.max(0, flash - dt)
      spark.visible = flash > 0
    },
  }
}
